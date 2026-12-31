// The picture of Heroes of the Universes: one three.js canvas that fills the window.
// It owns the renderer, the lights, the sky and the glow; whatever is playing (a walking stage, a flight) puts its
// things into `gfx.root`, moves `gfx.camera`, tells it where to look after (`gfx.focus`) and calls nothing else:
// the app calls gfx.render(dt) once a frame.
//
// Units are the same as in game 3's models: a hero is 24 wide and 30 tall, y is UP.
// Brightness is calibrated exactly like game 3 (DIM, the kit's GLOW, the bloom threshold): see src/sky3d/stage.js.
//
//   gfx.open(look)            empty the world and set the look at once; returns gfx.root (a Group)
//   gfx.setLook(look, secs)   slide to another look (sky, fog, sun...). A look:
//        { sky: [top, horizon, bottom], fog: [color, near, far] | null, sun: { dir: [x, y, z], color, power, disc: 0..n },
//          amb: { sky, ground, power }, rim: { color, power }, stars: 0..1, shadow: how wide the sun's shadows reach (default 300) }
//   gfx.root                  the world.   gfx.backdrop: a group that stays around the camera (far planets, nebulas)
//   gfx.camera                a PerspectiveCamera: move it, set fov/near/far (then call updateProjectionMatrix)
//   gfx.focus                 a Vector3: the middle of what matters (the hero); shadows and lamps are spent around it
//   gfx.adoptLamps(obj) / gfx.dropLamps(obj)    k.lamp()s inside obj start / stop shining
//   gfx.flash(x, y, z, color, strength, reach, secs)   a short burst of light
//   gfx.burst(pos, { n, color | colors, speed, life, size, grav, up, dir: [x, y, z], spread, drag, glow })   sparks
//   gfx.shake(amount, secs)
//   gfx.portrait(key, o)      a small picture of a model's face, as a data URL (for the talking box)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { k, clamp } from '../sky3d/kit.js';
import { MODELS } from './models.js';

export const DIM = 0.35;
const BOOT = 'team-justice-uni-boot';
const POOL = 6, QKEY = 'team-justice-uni-quality', V = new THREE.Vector3(), MAXP = 2400;
const DEFAULT_LOOK = { sky: ['#3f86e8', '#bfe0ff', '#dfeeff'], fog: null, sun: { dir: [-0.35, 0.8, 0.5], color: '#fff4dc', power: 2.6, disc: 1 }, amb: { sky: '#cfe4ff', ground: '#8a7a70', power: 1.0 }, rim: { color: '#bcd8ff', power: 0.8 }, stars: 0, shadow: 300 };
export const fullLook = (e = {}) => ({ ...DEFAULT_LOOK, ...e, sun: { ...DEFAULT_LOOK.sun, ...(e.sun || {}) }, amb: { ...DEFAULT_LOOK.amb, ...(e.amb || {}) }, rim: { ...DEFAULT_LOOK.rim, ...(e.rim || {}) } });
const col = (s) => new THREE.Color(s);

function softDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

class Gfx {
  constructor() { this.ready = false; this.t = 0; this.flashes = []; this.lamps = new Set(); this.focus = new THREE.Vector3(); this.shakeT = 0; this.shakeA = 0; this.shakeS = 1; }

  init(canvas) {
    if (this.ready) return;
    let q = null; try { q = localStorage.getItem(QKEY); } catch (e) { /* no storage */ }
    // Tablets and phones (an iPad says it is a Mac, but it has a touch screen) close a page that uses too much memory:
    // they start with the light picture. If the last start never got going at all, this one uses the lightest.
    const tab = this.tablet = navigator.maxTouchPoints > 1 && (navigator.platform === 'MacIntel' || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) || /iPad|iPhone|Android/i.test(navigator.userAgent);
    let fell = false; try { fell = tab && localStorage.getItem(BOOT) === '1'; if (tab) localStorage.setItem(BOOT, '1'); } catch (e) { /* no storage */ }
    const ok = () => { try { localStorage.removeItem(BOOT); } catch (e) { /* fine */ } };
    if (tab) { window.addEventListener('pagehide', ok); document.addEventListener('visibilitychange', () => { if (document.hidden) ok(); }); }
    this.lite = fell; this.bootOk = ok;
    this.quality = fell ? 'fast' : q === 'best' || q === 'fast' ? q : tab ? 'fast' : 'best';
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !fell, powerPreference: 'high-performance' });
    canvas.addEventListener('webglcontextlost', (e) => { // the device took the graphics chip away: start again, lighter
      e.preventDefault(); if (this.lost) return; this.lost = true;
      try { if (tab) localStorage.setItem(BOOT, '1'); } catch (err) { /* fine */ }
      const l = document.getElementById('loading'); if (l) { l.style.display = 'flex'; l.style.zIndex = 99; l.style.background = '#060818'; l.style.pointerEvents = 'auto'; l.textContent = 'THE PICTURE GOT LOST. TAP HERE TO GO ON.'; l.onclick = () => location.reload(); }
    });
    r.shadowMap.enabled = !fell; r.shadowMap.type = THREE.PCFShadowMap; r.outputColorSpace = THREE.SRGBColorSpace;
    const sc = this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(r);
    sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.32 * DIM; pm.dispose();
    this.camera = new THREE.PerspectiveCamera(50, 16 / 9, 4, 30000);
    this.hemi = new THREE.HemisphereLight('#ffffff', '#888888', 1); sc.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight('#ffffff', 2.5);
    sun.castShadow = true; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.9; sun.shadow.radius = 3;
    sc.add(sun, sun.target);
    this.rim = new THREE.DirectionalLight('#bcd8ff', 0.8); sc.add(this.rim, this.rim.target);
    this.pool = [];
    for (let i = 0; i < POOL; i++) { const l = new THREE.PointLight('#ffffff', 0, 80, 1); sc.add(l); this.pool.push(l); }
    sc.fog = new THREE.Fog('#ffffff', 3000, 9000);

    // the sky: a ball around the camera, painted top to bottom; the stars; the sun's disc and its halo
    const sg = new THREE.SphereGeometry(100, 32, 24);
    sg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sg.attributes.position.count * 3), 3));
    this.sky = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthTest: false, depthWrite: false }));
    this.sky.renderOrder = -1000; this.sky.frustumCulled = false; sc.add(this.sky);
    const N = 1600, sp = new Float32Array(N * 3), rnd = k.rng(77);
    for (let i = 0; i < N; i++) { const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u); sp[i * 3] = Math.cos(a) * s * 95; sp[i * 3 + 1] = u * 95; sp[i * 3 + 2] = Math.sin(a) * s * 95; }
    const stg = new THREE.BufferGeometry(); stg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.dot = softDot();
    this.stars = new THREE.Points(stg, new THREE.PointsMaterial({ color: col('#ffffff').multiplyScalar(1.3), size: 2.2, sizeAttenuation: false, map: this.dot, transparent: false, depthTest: false, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    this.stars.renderOrder = -999; this.stars.frustumCulled = false; sc.add(this.stars);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, fog: false, transparent: true }));
    this.disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, depthTest: false, depthWrite: false, fog: false, transparent: true }));
    this.halo.renderOrder = -998; this.disc.renderOrder = -997; sc.add(this.halo, this.disc);

    this.backdrop = new THREE.Group(); sc.add(this.backdrop);
    this.root = new THREE.Group(); sc.add(this.root);
    this.initSparks();
    this.cur = null; this.goal = fullLook(); this.lookRate = 2.2;
    this.applyQuality();
    this.ready = true; window.__gfx = this;
  }
  setQuality(q) { this.quality = q; try { localStorage.setItem(QKEY, q); } catch (e) { /* fine */ } this.applyQuality(); }
  applyQuality() {
    const best = this.quality === 'best', r = this.renderer;
    this.sun.shadow.mapSize.set(best ? (this.tablet ? 2048 : 4096) : 1024, best ? (this.tablet ? 2048 : 4096) : 1024);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    if (this.composer) { this.composer.dispose(); this.composer = null; }
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1 / DIM;
    if (best) {
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
      const c = this.composer = new EffectComposer(r, rt);
      c.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(768, 432), 0.3, 0.32, 1.2);
      c.addPass(this.bloom); c.addPass(new OutputPass());
    }
    this.sizeKey = '';
  }

  // ------------------------------------------------------------ the world
  open(look) {
    this.clear();
    this.goal = fullLook(look); this.cur = null; this.blendLook(1);
    this.camera.fov = 50; this.camera.near = 4; this.camera.far = 30000; this.camera.updateProjectionMatrix();
    return this.root;
  }
  clear() {
    for (const g of [this.root, this.backdrop]) {
      g.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); } });
      g.clear();
    }
    this.lamps.clear(); this.flashes = []; this.pn = 0; this.shakeT = 0;
    for (let i = 0; i < MAXP; i++) this.pl[i] = 0;
  }
  setLook(look, secs = 1.2) { this.goal = fullLook(look); this.lookRate = secs <= 0 ? 1e6 : 2.6 / secs; if (secs <= 0) { this.cur = null; this.blendLook(1); } }
  adoptLamps(root) { root.traverse((o) => { if (o.userData.lamp) this.lamps.add(o); }); }
  dropLamps(root) { root.traverse((o) => { if (o.userData.lamp) this.lamps.delete(o); }); }
  flash(x, y, z, color = '#ffffff', strength = 1.2, reach = 90, secs = 0.3) {
    if (this.flashes.length > 12) this.flashes.shift();
    this.flashes.push({ pos: new THREE.Vector3(x, y, z), color: col(color), strength, reach, t: secs, secs });
  }
  shake(amount = 3, secs = 0.3) { if (amount >= this.shakeA || this.shakeT <= 0) { this.shakeA = amount; this.shakeT = secs; this.shakeS = secs; } }

  // ------------------------------------------------------------ sparks: little glowing dots that fly and fade
  initSparks() {
    const g = this.pg = new THREE.BufferGeometry();
    this.pp = new Float32Array(MAXP * 3); this.pc = new Float32Array(MAXP * 4); this.ps = new Float32Array(MAXP);
    this.pv = new Float32Array(MAXP * 3); this.pl = new Float32Array(MAXP); this.pL = new Float32Array(MAXP); this.pg0 = new Float32Array(MAXP * 3); this.pz = new Float32Array(MAXP); this.pn = 0; this.pi = 0;
    g.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.pc, 4)); g.setAttribute('size', new THREE.BufferAttribute(this.ps, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { map: { value: this.dot }, scale: { value: 600 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float size; attribute vec4 color; varying vec4 vC; uniform float scale; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * scale / max(1.0, -mv.z); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D map; varying vec4 vC; void main(){ float a = texture2D(map, gl_PointCoord).a * vC.a; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb * a, a); }',
    });
    this.sparks = new THREE.Points(g, m); this.sparks.frustumCulled = false; this.sparks.renderOrder = 50; this.scene.add(this.sparks);
  }
  burst(pos, o = {}) {
    const n = o.n ?? 12, cols = (o.colors || [o.color || '#ffffff']).map(col), sp = o.speed ?? 60, life = o.life ?? 0.6, size = o.size ?? 3, glow = (o.glow ?? 1.6) * DIM * 2;
    const d = o.dir ? V.set(o.dir[0], o.dir[1], o.dir[2]).normalize().clone() : null, spread = o.spread ?? 1, x = pos.x ?? pos[0], y = pos.y ?? pos[1], z = pos.z ?? pos[2];
    for (let j = 0; j < n; j++) {
      const i = this.pi; this.pi = (this.pi + 1) % MAXP;
      let vx = Math.random() * 2 - 1, vy = Math.random() * 2 - 1, vz = Math.random() * 2 - 1; const l = Math.hypot(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l;
      if (d) { vx = d.x + vx * spread; vy = d.y + vy * spread; vz = d.z + vz * spread; }
      const s = sp * (0.45 + Math.random() * 0.75), c = cols[(Math.random() * cols.length) | 0], r = o.r ?? 0;
      this.pp[i * 3] = x + vx * r; this.pp[i * 3 + 1] = y + vy * r; this.pp[i * 3 + 2] = z + vz * r;
      this.pv[i * 3] = vx * s; this.pv[i * 3 + 1] = vy * s + (o.up ?? 0); this.pv[i * 3 + 2] = vz * s;
      this.pc[i * 4] = c.r * glow; this.pc[i * 4 + 1] = c.g * glow; this.pc[i * 4 + 2] = c.b * glow; this.pc[i * 4 + 3] = 1;
      this.pz[i] = size * (0.6 + Math.random() * 0.8); this.ps[i] = this.pz[i];
      this.pl[i] = this.pL[i] = life * (0.6 + Math.random() * 0.7); this.pg0[i * 3] = o.grav ?? 0; this.pg0[i * 3 + 1] = o.drag ?? 1.2; this.pg0[i * 3 + 2] = o.grow ?? 0;
    }
  }
  tickSparks(dt) {
    let live = 0;
    for (let i = 0; i < MAXP; i++) {
      if (this.pl[i] <= 0) { if (this.ps[i] !== 0) this.ps[i] = 0; continue; }
      live++;
      this.pl[i] -= dt;
      const a = Math.max(0, this.pl[i] / this.pL[i]), dr = Math.exp(-this.pg0[i * 3 + 1] * dt);
      this.pv[i * 3] *= dr; this.pv[i * 3 + 1] = this.pv[i * 3 + 1] * dr - this.pg0[i * 3] * dt; this.pv[i * 3 + 2] *= dr;
      this.pp[i * 3] += this.pv[i * 3] * dt; this.pp[i * 3 + 1] += this.pv[i * 3 + 1] * dt; this.pp[i * 3 + 2] += this.pv[i * 3 + 2] * dt;
      this.pc[i * 4 + 3] = a; this.ps[i] = this.pz[i] * (1 + this.pg0[i * 3 + 2] * (1 - a)) * (0.35 + 0.65 * a);
    }
    this.sparks.visible = live > 0;
    if (live || this.pdirty) { this.pg.attributes.position.needsUpdate = true; this.pg.attributes.color.needsUpdate = true; this.pg.attributes.size.needsUpdate = true; }
    this.pdirty = live > 0;
  }

  // ------------------------------------------------------------ every frame
  render(dt) {
    if (!this.ready) return;
    this.t += dt; this.fit();
    this.blendLook(1 - Math.exp(-dt * this.lookRate));
    this.tickSparks(dt);
    const cam = this.camera, c = this.cur, f = this.focus;
    let sx = 0, sy = 0;
    if (this.shakeT > 0) { this.shakeT -= dt; const a = this.shakeA * Math.max(0, this.shakeT / this.shakeS); sx = (Math.random() - 0.5) * 2 * a; sy = (Math.random() - 0.5) * 2 * a; cam.position.x += sx; cam.position.y += sy; }
    cam.updateMatrixWorld();
    // the sky and everything far away stays around the camera
    this.sky.position.copy(cam.position); this.stars.position.copy(cam.position); this.backdrop.position.copy(cam.position);
    const far = cam.far * 0.8;
    this.disc.position.copy(cam.position).addScaledVector(c.sunDir, far); this.halo.position.copy(this.disc.position);
    const ds = far * 0.05 * c.disc; this.disc.scale.set(ds, ds, 1); this.halo.scale.set(ds * 7, ds * 7, 1);
    this.disc.visible = this.halo.visible = c.disc > 0.01;
    // the sun's shadows follow what matters
    const span = c.shadow, snap = span / 64, tx = Math.round(f.x / snap) * snap, ty = Math.round(f.y / snap) * snap, tz = Math.round(f.z / snap) * snap, s = this.sun.shadow.camera;
    if (s.right !== span) { s.left = -span; s.right = span; s.top = span; s.bottom = -span; s.near = 10; s.far = span * 8; s.updateProjectionMatrix(); this.sun.shadow.normalBias = 0.9 * span / 300; }
    this.sun.target.position.set(tx, ty, tz); this.sun.position.set(tx + c.sunDir.x * span * 4, ty + c.sunDir.y * span * 4, tz + c.sunDir.z * span * 4);
    cam.getWorldDirection(V);
    this.rim.target.position.copy(f); this.rim.position.set(f.x + V.x * 500 + 200, f.y + 420, f.z + V.z * 500);
    this.lend(dt);
    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, cam);
    if (sx || sy) { cam.position.x -= sx; cam.position.y -= sy; }
  }
  blendLook(a) {
    const L = this.goal;
    const T = { sky: L.sky.map(col), fog: L.fog ? col(L.fog[0]) : col(L.sky[1]), fogN: L.fog ? L.fog[1] : 20000, fogF: L.fog ? L.fog[2] : 60000, sun: col(L.sun.color), sunP: L.sun.power, disc: L.sun.disc ?? 1,
      sunDir: new THREE.Vector3(...L.sun.dir).normalize(), ambS: col(L.amb.sky), ambG: col(L.amb.ground), ambP: L.amb.power, rim: col(L.rim.color), rimP: L.rim.power, stars: L.stars || 0, shadow: L.shadow || 300 };
    let c = this.cur;
    if (!c) { c = this.cur = { ...T, sky: T.sky.map((q) => q.clone()), fog: T.fog.clone(), sun: T.sun.clone(), sunDir: T.sunDir.clone(), ambS: T.ambS.clone(), ambG: T.ambG.clone(), rim: T.rim.clone(), skyKey: '' }; a = 1; }
    c.sky.forEach((q, i) => q.lerp(T.sky[i], a)); c.fog.lerp(T.fog, a); c.sun.lerp(T.sun, a); c.ambS.lerp(T.ambS, a); c.ambG.lerp(T.ambG, a); c.rim.lerp(T.rim, a);
    c.sunDir.lerp(T.sunDir, a).normalize();
    for (const n of ['fogN', 'fogF', 'sunP', 'ambP', 'rimP', 'stars', 'disc']) c[n] += (T[n] - c[n]) * a;
    c.shadow = T.shadow;
    const key = c.sky.map((q) => q.getHexString()).join('');
    if (key !== c.skyKey) {
      c.skyKey = key;
      const g = this.sky.geometry, p = g.attributes.position, cl = g.attributes.color, q = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) / 100;
        if (y >= 0) q.copy(c.sky[1]).lerp(c.sky[0], Math.pow(y, 0.55)); else q.copy(c.sky[1]).lerp(c.sky[2], Math.pow(-y, 0.4));
        cl.setXYZ(i, q.r * DIM, q.g * DIM, q.b * DIM);
      }
      cl.needsUpdate = true;
    }
    this.scene.fog.color.copy(c.fog); this.scene.fog.near = c.fogN; this.scene.fog.far = c.fogF;
    this.sun.color.copy(c.sun); this.sun.intensity = c.sunP * DIM;
    this.hemi.color.copy(c.ambS); this.hemi.groundColor.copy(c.ambG); this.hemi.intensity = c.ambP * DIM;
    this.rim.color.copy(c.rim); this.rim.intensity = c.rimP * DIM;
    this.stars.material.opacity = c.stars; this.stars.visible = c.stars > 0.01;
    this.halo.material.color.copy(c.sun).multiplyScalar(0.15 * Math.min(1.5, c.disc)); this.disc.material.color.copy(c.sun).multiplyScalar(1.25);
  }
  lend(dt) {
    const cand = [], f = this.focus;
    for (const o of this.lamps) {
      const d = o.userData.lamp;
      if (d.strength <= 0.01) continue;
      let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; }
      if (!vis) continue;
      o.getWorldPosition(V);
      const dist = V.distanceTo(f);
      if (dist > 520 + d.reach * 2) continue;
      cand.push({ x: V.x, y: V.y, z: V.z, color: d.color, strength: d.strength, reach: d.reach, score: d.strength * d.reach / (60 + dist) });
    }
    this.flashes = this.flashes.filter((q) => (q.t -= dt) > 0);
    for (const q of this.flashes) { const a = q.t / q.secs; cand.push({ x: q.pos.x, y: q.pos.y, z: q.pos.z, color: q.color, strength: q.strength * a, reach: q.reach, score: 50 + q.strength }); }
    cand.sort((a, b) => b.score - a.score);
    this.pool.forEach((l, i) => {
      const q = cand[i];
      if (!q) { l.intensity = 0; return; }
      l.position.set(q.x, q.y, q.z); l.color.copy(q.color); l.distance = q.reach; l.intensity = q.strength * 3 * (q.reach / 3) * DIM;
    });
  }
  fit() {
    const cv = this.canvas, cw = cv.clientWidth, ch = cv.clientHeight, key = [cw, ch, this.quality].join(',');
    if (key === this.sizeKey || !cw || !ch) return;
    this.sizeKey = key;
    const best = this.quality === 'best', pr = this.lite ? 1 : clamp(window.devicePixelRatio || 1, 1, best ? 2 : 1.25);
    const sw = Math.min(Math.round(cw * pr), best ? (this.tablet ? 1600 : 2560) : this.lite ? 960 : 1280), sh = Math.round(sw * ch / cw);
    this.renderer.setPixelRatio(1); this.renderer.setSize(sw, sh, false);
    if (this.composer) { this.composer.setPixelRatio(1); this.composer.setSize(sw, sh); }
    this.camera.aspect = cw / ch; this.camera.updateProjectionMatrix();
    this.pg && (this.sparks.material.uniforms.scale.value = sh * 0.9);
    this.w = cw; this.h = ch;
  }

  // ------------------------------------------------------------ faces for the talking box
  portrait(key, o = {}) {
    const id = key + '|' + (o.frame || 0);
    this.faces = this.faces || new Map();
    if (this.faces.has(id)) return this.faces.get(id);
    let url = '';
    try {
      if (!this.pr) {
        const cv = document.createElement('canvas'); cv.width = cv.height = 192;
        this.pr = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
        this.pr.toneMapping = THREE.NeutralToneMapping; this.pr.toneMappingExposure = 1 / DIM; this.pr.outputColorSpace = THREE.SRGBColorSpace; this.pr.setSize(192, 192, false);
        const s = this.psc = new THREE.Scene(); s.environment = this.scene.environment; s.environmentIntensity = 0.32 * DIM;
        s.add(new THREE.HemisphereLight('#dfeaff', '#8a7a70', 1.1 * DIM));
        const d = new THREE.DirectionalLight('#fff4dc', 2.4 * DIM); d.position.set(-40, 80, 100); s.add(d);
        this.pcam = new THREE.PerspectiveCamera(24, 1, 1, 5000);
      }
      const def = MODELS[key];
      if (def) {
        const m = def.make(k, { key, w: def.size ? def.size[0] : 24, h: def.size ? def.size[1] : 30, frame: o.frame || 0, tint: null, obj: null, scene: null });
        if (m.update) m.update({ act: 'idle', t: 0.4, vx: 0, vy: 0, onFloor: true, frame: o.frame || 0 }, 0.3);
        const g = new THREE.Group(); g.add(m.root); g.rotation.y = 0.32; this.psc.add(g); g.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(g), size = b.getSize(new THREE.Vector3()), top = b.max.y;
        const part = o.whole ? size.y : Math.min(size.y, Math.max(size.y * 0.62, Math.min(size.x, size.y) * 0.9)), cy = top - part / 2 + (o.whole ? 0 : part * 0.04), span = Math.max(part, size.x * (o.whole ? 1 : 0.8)) * 1.12;
        const dist = span / 2 / Math.tan((12 * Math.PI) / 180);
        this.pcam.position.set(0, cy + dist * 0.06, dist + b.max.z); this.pcam.lookAt(0, cy, 0);
        this.pr.render(this.psc, this.pcam);
        url = this.pr.domElement.toDataURL('image/png');
        this.psc.remove(g);
      }
    } catch (e) { console.error('portrait failed: ' + key, e); }
    this.faces.set(id, url);
    if (this.tablet && this.pr) { clearTimeout(this.prT); this.prT = setTimeout(() => { const r = this.pr; this.pr = null; if (r) { r.dispose(); r.forceContextLoss(); } }, 2500); } // the second picture maker gives its memory back
    return url;
  }
}

export const gfx = new Gfx();
