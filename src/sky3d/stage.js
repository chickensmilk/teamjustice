// The 3D stage of Above the Clouds. The game itself still runs in Phaser, exactly as before (who stands where, what
// bumps into what, the story, the buttons); this draws it. A second canvas sits behind Phaser's see-through one:
//   - every picture in the Phaser scene that has a 3D model is drawn here instead (see mirror.js),
//   - the ground is built from the level's tiles (tiles3.js), and the sky, walls and far-away things come from an
//     "environment" for each backdrop (env_*.js),
//   - words, hearts, the talking box and sparkles stay in Phaser, on top.
// The camera looks straight at the side of the world, from a little above, so the plane the heroes walk in (z = 0)
// lines up with Phaser point for point; things nearer or further away slide past as the camera moves.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { k, ease, clamp } from './kit.js';
import { Mirror } from './mirror.js';
import { ENVS } from './envs.js';

export const VW = 384, VH = 216;
const FOV = 30, DIST = VH / 2 / Math.tan((FOV * Math.PI) / 360); // how far back the camera stands
const POOL = 6; // real lamps to lend out
const DIM = 0.35; // every light is this much weaker and the picture that much brighter: lit things look the same, and only what truly shines glows
const QKEY = 'team-justice-sky-quality';
const V = new THREE.Vector3();

const DEFAULT_ENV = { sky: ['#5fa8ff', '#bfe0ff', '#ffe9c8'], skyAt: 0.55, fog: null, sun: { dir: [-0.35, 0.8, 0.6], color: '#fff4dc', power: 2.6 }, amb: { sky: '#cfe4ff', ground: '#8a7a70', power: 1.0 }, rim: { color: '#bcd8ff', power: 0.8 } };
const look = (e) => ({ ...DEFAULT_ENV, ...e, sun: { ...DEFAULT_ENV.sun, ...(e.sun || {}) }, amb: { ...DEFAULT_ENV.amb, ...(e.amb || {}) }, rim: { ...DEFAULT_ENV.rim, ...(e.rim || {}) } });

const lerp = (a, b, t) => a + (b - a) * t;
/** A look part of the way from A to B (a storm rolling in). */
function mixLook(A, B, t) {
  return { sky: A.sky.map((c, i) => k.mix(c, B.sky[i], t)), skyAt: lerp(A.skyAt, B.skyAt, t),
    fog: A.fog && B.fog ? [k.mix(A.fog[0], B.fog[0], t), lerp(A.fog[1], B.fog[1], t), lerp(A.fog[2], B.fog[2], t)] : t < 0.5 ? A.fog : B.fog,
    sun: { dir: A.sun.dir.map((v, i) => lerp(v, B.sun.dir[i], t)), color: k.mix(A.sun.color, B.sun.color, t), power: lerp(A.sun.power, B.sun.power, t) },
    amb: { sky: k.mix(A.amb.sky, B.amb.sky, t), ground: k.mix(A.amb.ground, B.amb.ground, t), power: lerp(A.amb.power, B.amb.power, t) },
    rim: { color: k.mix(A.rim.color, B.rim.color, t), power: lerp(A.rim.power, B.rim.power, t) } };
}

class Stage {
  constructor() { this.world = null; this.ready = false; this.t = 0; this.flashes = []; }

  /** Call once, after the Phaser game is made. */
  init(game) {
    if (this.ready) return;
    this.game = game;
    let q = null; try { q = localStorage.getItem(QKEY); } catch (e) { /* no storage: fine */ }
    const touch = typeof navigator !== 'undefined' && (navigator.maxTouchPoints > 0) && Math.min(window.screen.width, window.screen.height) < 900;
    this.quality = q === 'best' || q === 'fast' ? q : touch ? 'fast' : 'best';
    const cv = this.canvas = document.createElement('canvas');
    cv.id = 'stage3d';
    Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', zIndex: '0', pointerEvents: 'none', display: 'none' });
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace;
    const sc = this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(r);
    sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.32 * DIM; pm.dispose();
    this.camera = new THREE.PerspectiveCamera(FOV, VW / VH, 40, 6000);
    this.camera.matrixAutoUpdate = true;
    // the lights: the sky all around, the sun (it throws the shadows), a light from behind for bright edges, and the lamps
    this.hemi = new THREE.HemisphereLight('#ffffff', '#888888', 1); sc.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight('#ffffff', 2.5);
    sun.castShadow = true;
    const s = sun.shadow; s.camera.left = -340; s.camera.right = 340; s.camera.top = 280; s.camera.bottom = -280; s.camera.near = 40; s.camera.far = 1700; s.bias = -0.0006; s.normalBias = 0.9; s.radius = 3;
    sc.add(sun, sun.target);
    this.rim = new THREE.DirectionalLight('#bcd8ff', 0.8); sc.add(this.rim, this.rim.target);
    this.pool = [];
    for (let i = 0; i < POOL; i++) { const l = new THREE.PointLight('#ffffff', 0, 80, 1); sc.add(l); this.pool.push(l); }
    // the sky behind everything: three colours, top to bottom
    const g = this.skyCv = document.createElement('canvas'); g.width = 4; g.height = 256;
    this.skyTex = new THREE.CanvasTexture(g); this.skyTex.colorSpace = THREE.SRGBColorSpace; sc.background = this.skyTex; sc.backgroundIntensity = DIM;
    this.cur = null; // the look right now (it slides towards the look of the place the heroes are in)
    this.applyQuality();
    game.events.on('postrender', () => this.frame());
    this.ready = true;
    window.__stage = this;
  }
  setQuality(q) { this.quality = q; try { localStorage.setItem(QKEY, q); } catch (e) { /* fine */ } this.applyQuality(); }
  applyQuality() {
    const best = this.quality === 'best', r = this.renderer;
    this.sun.shadow.mapSize.set(best ? 2048 : 1024, best ? 2048 : 1024);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    if (this.composer) { this.composer.dispose(); this.composer = null; }
    r.toneMapping = best ? THREE.NoToneMapping : THREE.NeutralToneMapping; r.toneMappingExposure = 1 / DIM; // (this one keeps toy colours as bright as they are painted)
    if (best) {
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
      const c = this.composer = new EffectComposer(r, rt);
      c.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(VW * 2, VH * 2), 0.3, 0.32, 1.2); // only what really shines blooms: a glow of 2.5 and up, sparkles, flames, lightning
      c.addPass(this.bloom);
      const out = new OutputPass(); c.addPass(out);
      r.toneMapping = THREE.NeutralToneMapping; // (the last pass reads this)
    }
    this.sizeKey = '';
  }

  /** A Phaser scene asks to be drawn in 3D. o.lift: how far above the middle the camera looks from. o.flat: the flying part. o.envs: () => [{ key, x0, x1 }]. */
  open(ps, o = {}) {
    if (!this.ready) return null;
    this.close();
    const w = this.world = { ps, o, root: new THREE.Group(), lamps: new Set(), envs: [], t: 0, lift: o.lift ?? 44 };
    this.scene.add(w.root);
    w.mirror = new Mirror(this, w);
    ps.events.once('shutdown', () => { if (this.world === w) this.close(); });
    ps.cameras.main.transparent = true;
    this.cur = null;
    return w;
  }
  close() {
    const w = this.world;
    if (!w) return;
    w.mirror.dispose();
    w.envs.forEach((e) => e.made && e.made.dispose && e.made.dispose());
    this.scene.remove(w.root);
    w.root.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    this.world = null; this.flashes = [];
    this.canvas.style.display = 'none';
  }
  /** The backdrops of the place: [{ key, x0, x1 }] in game units. Built once, when the scene knows its level. */
  setEnvs(list, a = {}) {
    const w = this.world;
    if (!w) return;
    for (const z of list) {
      const def = ENVS[z.key] || ENVS.plain, e = { key: z.key, x0: z.x0, x1: z.x1, def, look: look(def), look2: def.look2 ? look(def.look2) : null, made: null };
      try {
        e.made = def.make ? def.make(k, { x0: z.x0, x1: z.x1, floor: a.floor ?? -256, w: a.w ?? z.x1 - z.x0, h: a.h ?? 352, flat: !!w.o.flat, seed: (z.x0 | 0) + 7, ...a, ...z }) : null;
        if (e.made && e.made.root) { w.root.add(e.made.root); this.adoptLamps(e.made.root); }
      } catch (err) { console.error('backdrop failed: ' + z.key, err); }
      w.envs.push(e);
    }
  }
  adoptLamps(root) { const w = this.world; root.traverse((o) => { if (o.userData.lamp) w.lamps.add(o); }); }
  dropLamps(root) { const w = this.world; if (w) root.traverse((o) => { if (o.userData.lamp) w.lamps.delete(o); }); }
  /** A flash of light at a spot of the game world (Phaser's x and y). */
  flash(x, y, color = '#ffffff', strength = 1.2, reach = 70, secs = 0.3, z = 6) {
    if (this.flashes.length > 12) this.flashes.shift();
    this.flashes.push({ pos: new THREE.Vector3(x, -y, z), color: new THREE.Color(color), strength, reach, t: secs, secs });
  }

  // ------------------------------------------------------------ every frame, right after Phaser has drawn its own
  frame() {
    const w = this.world;
    if (!w || !w.ps.sys || !(w.ps.sys.isActive() || w.ps.sys.isPaused())) return;
    const ps = w.ps, loop = this.game.loop, still = ps.sys.isPaused();
    const dt = still ? 0 : Math.min(loop.delta / 1000, 0.05);
    this.t += dt; w.t += dt;
    this.fit();
    w.mirror.sync(dt);

    // the camera
    const pc = ps.cameras.main, S = pc.zoom || 1;
    pc.transparent = true; if (pc.backgroundColor.alpha) pc.backgroundColor.alpha = 0; // (Phaser paints nothing behind its pictures: this canvas shows through)
    const sh = pc.shakeEffect && pc.shakeEffect.isRunning ? pc.shakeEffect : null;
    const cx = pc.scrollX + VW / 2 + (sh ? sh._offsetX / S : 0), cy = -(pc.scrollY + VH / 2) + (sh ? -sh._offsetY / S : 0);
    const cam = this.camera, lift = w.lift, n = cam.near, f = cam.far;
    cam.position.set(cx, cy + lift, DIST); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld();
    cam.projectionMatrix.makePerspective((-VW / 2) * n / DIST, (VW / 2) * n / DIST, (VH / 2 - lift) * n / DIST, (-VH / 2 - lift) * n / DIST, n, f);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();

    // which backdrop are we in? Its look (sky, sun, fog) fades in
    const mid = pc.scrollX + VW / 2;
    const here = w.envs.find((e) => mid >= e.x0 && mid < e.x1) || w.envs[0];
    let L = here ? here.look : look({});
    const storm = w.o.storm ? clamp(w.o.storm(), 0, 1) : 0;
    if (here && here.look2 && storm > 0.002) L = mixLook(L, here.look2, storm); // (the flying part: the storm rolls in and out)
    this.blendLook(L, dt);
    const st = { camX: cx, camY: cy, t: w.t, dt, ps, alarm: !!ps.alarm || ps.mode === 'alarm', dist: ps.dist || 0, storm };
    for (const e of w.envs) if (e.made && e.made.update) { try { e.made.update(st, dt); } catch (err) { if (!e.bad) { e.bad = true; console.error('backdrop update failed: ' + e.key, err); } } }
    if (st.alarm) { // the whole place pulses red
      const p = 0.5 + 0.5 * Math.sin(w.t * 7);
      this.hemi.color.lerp(new THREE.Color('#ff4040'), 0.35 + 0.3 * p); this.sun.intensity *= 0.72;
    }

    // the sun follows the camera, so its shadows are always sharp where we look
    const c = this.cur, tx = Math.round(cx / 4) * 4, ty = Math.round(cy / 4) * 4;
    this.sun.target.position.set(tx, ty, -12); this.sun.position.set(tx + c.sunDir.x * 800, ty + c.sunDir.y * 800, -12 + c.sunDir.z * 800);
    this.rim.target.position.set(cx, cy, 0); this.rim.position.set(cx + 220, cy + 420, -520);
    this.lend(cx, cy, dt);

    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, cam);
    if (this.canvas.style.display === 'none') this.canvas.style.display = 'block';
  }
  /** Slide the sky, the fog and the lights towards the look `L`. */
  blendLook(L, dt) {
    const col = (s) => new THREE.Color(s);
    const T = { sky: L.sky.map(col), fog: L.fog ? col(L.fog[0]) : null, fogN: L.fog ? L.fog[1] : 3000, fogF: L.fog ? L.fog[2] : 9000,
      sun: col(L.sun.color), sunP: L.sun.power, skyAt: L.skyAt, sunDir: new THREE.Vector3(...L.sun.dir).normalize(), ambS: col(L.amb.sky), ambG: col(L.amb.ground), ambP: L.amb.power, rim: col(L.rim.color), rimP: L.rim.power };
    if (!T.fog) T.fog = T.sky[1].clone();
    let c = this.cur;
    const a = c ? 1 - Math.exp(-dt * 2.2) : 1;
    if (!c) c = this.cur = { sky: T.sky.map((q) => q.clone()), fog: T.fog.clone(), fogN: T.fogN, fogF: T.fogF, sun: T.sun.clone(), sunP: T.sunP, sunDir: T.sunDir.clone(), ambS: T.ambS.clone(), ambG: T.ambG.clone(), ambP: T.ambP, rim: T.rim.clone(), rimP: T.rimP, skyAt: T.skyAt, skyKey: '' };
    c.sky.forEach((q, i) => q.lerp(T.sky[i], a)); c.fog.lerp(T.fog, a); c.sun.lerp(T.sun, a); c.ambS.lerp(T.ambS, a); c.ambG.lerp(T.ambG, a); c.rim.lerp(T.rim, a);
    c.sunDir.lerp(T.sunDir, a).normalize();
    for (const n of ['fogN', 'fogF', 'sunP', 'ambP', 'rimP', 'skyAt']) c[n] += (T[n] - c[n]) * a;
    const key = c.sky.map((q) => q.getHexString()).join('') + c.skyAt.toFixed(2);
    if (key !== c.skyKey) {
      c.skyKey = key;
      const g = this.skyCv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, '#' + c.sky[0].getHexString(THREE.SRGBColorSpace)); gr.addColorStop(clamp(c.skyAt, 0.05, 0.95), '#' + c.sky[1].getHexString(THREE.SRGBColorSpace)); gr.addColorStop(1, '#' + c.sky[2].getHexString(THREE.SRGBColorSpace));
      g.fillStyle = gr; g.fillRect(0, 0, 4, 256); this.skyTex.needsUpdate = true;
    }
    if (!this.scene.fog) this.scene.fog = new THREE.Fog('#ffffff', 3000, 9000);
    this.scene.fog.color.copy(c.fog); this.scene.fog.near = DIST + c.fogN; this.scene.fog.far = DIST + c.fogF;
    this.sun.color.copy(c.sun); this.sun.intensity = c.sunP * DIM;
    this.hemi.color.copy(c.ambS); this.hemi.groundColor.copy(c.ambG); this.hemi.intensity = c.ambP * DIM;
    this.rim.color.copy(c.rim); this.rim.intensity = c.rimP * DIM;
  }
  /** Lend the real lamps to whatever shines nearest the middle of the screen. */
  lend(cx, cy, dt) {
    const w = this.world, cand = [];
    for (const o of w.lamps) {
      const d = o.userData.lamp;
      if (d.strength <= 0.01) continue;
      let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; }
      if (!vis) continue;
      o.getWorldPosition(V);
      const dx = Math.abs(V.x - cx), dy = Math.abs(V.y - cy);
      if (dx > VW * 0.75 + d.reach || dy > VH * 0.8 + d.reach) continue;
      cand.push({ x: V.x, y: V.y, z: V.z, color: d.color, strength: d.strength, reach: d.reach, score: d.strength * d.reach / (60 + dx + dy) });
    }
    this.flashes = this.flashes.filter((f) => (f.t -= dt) > 0);
    for (const f of this.flashes) { const a = f.t / f.secs; cand.push({ x: f.pos.x, y: f.pos.y, z: f.pos.z, color: f.color, strength: f.strength * a, reach: f.reach, score: 50 + f.strength }); }
    cand.sort((a, b) => b.score - a.score);
    this.pool.forEach((l, i) => {
      const q = cand[i];
      if (!q) { l.intensity = 0; return; }
      l.position.set(q.x, q.y, q.z); l.color.copy(q.color); l.distance = q.reach; l.intensity = q.strength * 3 * (q.reach / 3) * DIM;
    });
  }
  /** Keep this canvas exactly under Phaser's, whatever the size of the window or the way a phone is held. */
  fit() {
    const pc = this.game.canvas, cv = this.canvas;
    if (cv.parentNode !== pc.parentNode) { pc.parentNode.insertBefore(cv, pc); pc.style.position = 'relative'; pc.style.zIndex = '1'; pc.parentNode.style.background = '#0b1638'; if (getComputedStyle(pc.parentNode).position === 'static') pc.parentNode.style.position = 'relative'; }
    const cw = pc.clientWidth, ch = pc.clientHeight, key = [pc.offsetLeft, pc.offsetTop, cw, ch, this.quality].join(',');
    if (key === this.sizeKey || !cw) return;
    this.sizeKey = key;
    Object.assign(cv.style, { left: pc.offsetLeft + 'px', top: pc.offsetTop + 'px', width: cw + 'px', height: ch + 'px' });
    const best = this.quality === 'best', pr = clamp(window.devicePixelRatio || 1, 1, best ? 2 : 1.25);
    const sw = Math.min(Math.round(cw * pr), best ? 2304 : 1280), shh = Math.round(sw * ch / cw);
    this.renderer.setPixelRatio(1); this.renderer.setSize(sw, shh, false);
    if (this.composer) { this.composer.setPixelRatio(1); this.composer.setSize(sw, shh); }
  }
}

export const stage = new Stage();
export { ease };
