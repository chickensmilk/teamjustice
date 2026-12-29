// The first-person flights of Heroes of the Universes (launch, hyper2, titanflight): one engine for all three.
// You sit in the cockpit (the `cockpit` model rides on the camera); the world streams past; you steer inside a
// tunnel-shaped play area, shoot the nose blasters, dodge debris, say READY, pull the lever, ride hyperspace,
// and watch little films from outside.
//
//   export default { id, name, kind: 'flight', music, create: (app) => makeFlight(app, cfg) }
//   cfg = { look, seed, cockpit: 0 | 1, crew: [heroId x 7], sections: [...], setup(f), shots: {...}, cues: {...}, keep: [...], tick(f, dt), steps: [[name, async (f) => {...}], ...] }
//   a section: { name, len, speed, look, tunnel, guide, build(w) }   w.scatter / wall / gems / ring / hoops / decor / heart / add (see buildField)
//   steps run on the HOST only, in order (dev: ?ph=<name> starts at that step). In a step:
//     await f.fly(i)          fly section i to its end (a lost life goes back to its start: sections are the checkpoints)
//     f.cruise()              the ship steadies: no debris, no steering          await f.say(lines)   await f.wait(secs)
//     await f.ready()         everybody presses READY          await f.lever()   somebody holds the button: the lever goes over
//     await f.shot(name, secs)  a film shot from cfg.shots: { enter(f), update(f, t, dt), exit(f) }
//     f.cue(name, arg)        anything that changes what is seen: done here AND on every guest. Built in: look [look, secs],
//                             music, sfx, guide, toast [text, secs], banner [title, sub, secs], fade [k, secs, color]; cfg.cues adds more
//     f.done()
//
// Online: the HOST's first player flies; everybody else is a gunner with a crosshair of their own.
//   host → guests   { s: [x, y, dist, lever, gems, boost] } 12 a second (loose)   { d: [ids] } debris and gems that are gone   { c: [name, arg] } a cue
//   guest → host    { hit: id }   { rdy: playerIndex }   { pull: 1 } (loose, while holding)   { boost: 1 }   { wave: 1 }
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { k, clamp, lerp, ease, rng } from '../sky3d/kit.js';
import { gfx } from './gfx.js';
import { ui } from './ui.js';
import { input } from './input.js';
import { makeModel } from './world.js';
import { HEROES } from './heroes.js';
import { Chip } from '../audio/chip.js';

export const XR = 150, YR = 88;                      // the play area: half its width and height
const AHEAD = 2600, GAP = AHEAD + 800, SHIP_R = 8, LIGHTS = 7, CAP = 110, FIRE = 0.14, STOPPED = { stopped: true };
const DEV = !!(import.meta.env && import.meta.env.DEV);
const sfx = (n) => { try { Chip.sfx(n); } catch (e) { /* no such sound */ } };
const song = (n) => { try { Chip.play(n); } catch (e) { /* no such tune */ } };
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export { smooth };

// ------------------------------------------------------------------------------------------------ things in the way
function rockGeo(seed) {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, r = rng(seed), a = [r() * 9, r() * 9, r() * 9];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 0.8 + 0.2 * Math.sin(x * 3.1 + a[0]) * Math.cos(y * 2.7 + a[1]) + 0.13 * Math.sin(z * 4.3 + a[2] + x * 2); p.setXYZ(i, x * n, y * n * 0.86, z * n); }
  g.computeVertexNormals(); return g;
}
const rock = (seed, color, o = {}) => new THREE.Mesh(rockGeo(seed), k.mat(color, { flat: true, rough: 0.95, ...o }));
const cloud = (color, bolt, o = {}) => k.grp({}, k.puffs([[0, 0, 0, 0.72], [-0.62, -0.1, 0, 0.5], [0.62, -0.05, 0.1, 0.55], [0.1, 0.36, 0, 0.5], [-0.2, 0.1, 0.4, 0.45]], color, o),
  bolt ? k.slab([[-0.1, 0], [0.16, 0], [0.02, -0.36], [0.22, -0.36], [-0.16, -0.95], [-0.03, -0.5], [-0.22, -0.5]], 0.1, bolt, { at: [0, -0.5, 0.35], glow: 2.2 }) : null);
/** kind → { hp (0: cannot be hit: gems, rings, scenery), spin, cols (sparks), make() → a model about 1 unit in radius } */
const KINDS = {
  rock: { hp: 2, spin: 0.5, cols: ['#c9b9a8', '#8d8279', '#ffd9a0'], make: () => rock(11, '#8d8279') },
  rock2: { hp: 3, spin: 0.35, cols: ['#c9b9a8', '#7fe9ff', '#ffffff'], make: () => k.grp({}, rock(23, '#6f6a7c'), k.cone(0.3, 0.9, '#7fe9ff', { at: [0.3, 0.7, 0.2], rot: [0.3, 0, -0.4], glow: 1.8, seg: 5 }), k.cone(0.22, 0.7, '#7fe9ff', { at: [-0.5, 0.4, 0.4], rot: [0.6, 0, 0.7], glow: 1.8, seg: 5 })) },
  meteor: { hp: 1, spin: 0, cols: ['#ffd060', '#ff7a2a', '#ffffff'], make: () => k.grp({}, rock(5, '#ff8a3a', { glow: 0.7 }), k.cone(0.75, 3, '#ffd060', { at: [0, 0, -1.9], rot: [-Math.PI / 2, 0, 0], glow: 1.8, opacity: 0.55, seg: 10 })) },
  junk: { hp: 2, spin: 0.7, cols: ['#ffd76a', '#9fc0ff', '#ffffff'], make: () => k.grp({ s: 0.5 }, k.box(0.9, 0.9, 1.3, '#c9a24a', { metal: 0.6, rough: 0.4, r: 0.1 }), k.box(1.7, 0.06, 0.8, '#2f5fd0', { at: [-1.4, 0, 0], glow: 0.3 }), k.box(1.7, 0.06, 0.8, '#2f5fd0', { at: [1.4, 0, 0], glow: 0.3 }),
    k.cone(0.5, 0.45, '#d8dde6', { at: [0, 0.7, 0], rot: [Math.PI, 0, 0] }), k.ball(0.16, '#ff4040', { at: [0, 0, 0.75], glow: 2.2, seg: 8 })) },
  cloud: { hp: 2, spin: 0, cols: ['#ffffff', '#ffe14d', '#9aa2c8'], make: () => cloud('#59607e', '#ffe14d') },
  storm: { hp: 3, spin: 0, cols: ['#c9a0ff', '#7ffcff', '#ffffff'], make: () => cloud('#6a3ad0', '#7ffcff', { glow: 0.35 }) },
  ink: { hp: 1, spin: 0.6, cols: ['#6a3ad0', '#3fffd0', '#c9a0ff'], make: () => k.grp({}, k.ball(1, '#2a1466', { rough: 0.22, seg: 14 }), ...[[0.6, 0.5, 0.62], [-0.7, 0.2, 0.68], [0.1, -0.75, 0.65], [-0.3, 0.8, -0.5], [0.8, -0.2, -0.56]].map((p) => k.ball(0.2, '#3fffd0', { at: p, glow: 2, seg: 8 }))) },
  inkling: { hp: 1, spin: 0, cols: ['#c9a0ff', '#ffffff', '#3fffd0'], make: () => k.grp({}, k.ball(0.8, '#7a48e0', { s: [1, 1.1, 1], seg: 14, rough: 0.35 }), k.ball(0.4, '#ffffff', { at: [0, 0.1, 0.6], glow: 0.7, seg: 10 }), k.ball(0.19, '#1a0a3a', { at: [0, 0.1, 0.93], seg: 8 }),
    ...[-0.45, -0.15, 0.15, 0.45].map((x) => k.cone(0.16, 0.9, '#4a2aa0', { at: [x, -1.05, 0], rot: [Math.PI, 0, 0], seg: 6 }))) },
  candy: { hp: 2, spin: 0.8, cols: ['#ff7ab8', '#ffffff', '#a8f0e0'], make: () => k.grp({}, k.ball(1, '#ff7ab8', { seg: 14, rough: 0.3 }), k.torus(0.97, 0.14, '#ffffff', { rot: [Math.PI / 2, 0, 0.4] }), k.torus(0.97, 0.14, '#fff0b0', { rot: [0.5, 0.9, 0] })) },
  gem: { hp: 0, spin: 2.2, r: 5, cols: ['#ffd23f', '#fff3a6'], make: () => new THREE.Mesh(new THREE.OctahedronGeometry(1).scale(0.75, 1.1, 0.75), k.mat('#ffd23f', { glow: 1.5, flat: true, rough: 0.25 })) },
  heart: { hp: 0, spin: 1.4, r: 9, cols: ['#ff4466', '#ffffff'], make: () => k.grp({}, k.ball(0.55, '#ff4466', { at: [-0.42, 0.3, 0], glow: 1.2, seg: 12 }), k.ball(0.55, '#ff4466', { at: [0.42, 0.3, 0], glow: 1.2, seg: 12 }), k.cone(0.92, 1.25, '#ff4466', { at: [0, -0.5, 0], rot: [Math.PI, 0, 0], glow: 1.2, seg: 12 })) },
  ring: { hp: 0, spin: 0, cols: ['#7fe9ff', '#ffffff'], make: () => k.torus(1, 0.05, '#7fe9ff', { glow: 2.4 }) },
  cloudW: { hp: 0, spin: 0, cols: ['#ffffff'], make: () => cloud('#ffffff', null) },
  cloudP: { hp: 0, spin: 0, cols: ['#ffffff'], make: () => cloud('#ffc0e0', null, { glow: 0.15 }) },
};

/** One model drawn many times: a few InstancedMeshes (one for each material). */
function swarmOf(model, cap) {
  const holder = new THREE.Group(); holder.add(model); holder.updateMatrixWorld(true);
  const by = new Map(), ms = [];
  holder.traverse((o) => { if (!o.isMesh) return; let g = o.geometry.clone().applyMatrix4(o.matrixWorld); if (g.index) g = g.toNonIndexed(); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(g); });
  for (const [mat, gs] of by) { const im = new THREE.InstancedMesh(gs.length > 1 ? mergeGeometries(gs) : gs[0], mat, cap); im.count = 0; im.frustumCulled = false; im.castShadow = im.receiveShadow = false; ms.push(im); }
  return { ms, n: 0 };
}

/** Lays out every section's debris, the same on every device. Returns the pieces sorted by how far along they are. */
function buildField(sections, seed) {
  const items = []; let z = 0;
  sections.forEach((sec, si) => {
    sec.i = si; sec.z0 = z; sec.z1 = z + sec.len; sec.first = items.length;
    const rnd = rng(seed * 131 + si * 977 + 5), ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28], amp = sec.wind ?? 1, q = 500 / sec.speed, list = [];
    /** The safe way through, at d units into the section: the gems follow it, the debris keeps off it. */
    const path = (d) => { const a = Math.min(1, d / 1400) * amp, e = d * q; return [XR * 0.72 * a * (0.62 * Math.sin(e * 0.00125 + ph[0]) + 0.38 * Math.sin(e * 0.0031 + ph[1])), YR * 0.62 * a * (0.6 * Math.sin(e * 0.0016 + ph[2]) + 0.4 * Math.sin(e * 0.0037 + ph[3]))]; };
    const add = (kind, d, x, y, r, o = {}) => { const K = KINDS[kind]; list.push({ kind, z: sec.z0 + d, x, y, r: r || K.r || 16, vx: o.vx || 0, vy: o.vy || 0, ph: rnd() * 6.28, solid: K.hp > 0 && o.solid !== false, hp: K.hp, sec: si }); };
    const pick = (kinds) => kinds[(rnd() * kinds.length) | 0];
    const w = {
      rnd, path, add, len: sec.len,
      /** Debris here and there between d0 and d1, one about every `every` units. o: { clear, r: [min, max], drift } */
      scatter(d0, d1, every, kinds, o = {}) {
        const clear = o.clear ?? 56, r0 = o.r ? o.r[0] : 14, r1 = o.r ? o.r[1] : 26, dr = o.drift || 0;
        for (let d = d0; d < d1; d += every * (0.6 + rnd() * 0.8)) {
          const r = r0 + rnd() * (r1 - r0), [px, py] = path(d); let x = (rnd() * 2 - 1) * (XR + 20), y = (rnd() * 2 - 1) * (YR + 20);
          const dx = x - px, dy = y - py, l = Math.hypot(dx, dy) || 1, need = clear + r;
          if (l < need) { x = px + (dx / l) * need; y = py + (dy / l) * need; }
          add(pick(kinds), d, x, y, r, { vx: (rnd() * 2 - 1) * dr, vy: (rnd() * 2 - 1) * dr * 0.6 });
        }
      },
      /** A wall of debris across the whole way with one hole in it, on the safe path. */
      wall(d, kinds, o = {}) {
        const hole = o.hole ?? 68, step = o.step ?? 64, [px, py] = path(d);
        for (let x = -XR; x <= XR + 1; x += step) for (let y = -YR; y <= YR + 1; y += step) { const jx = x + (rnd() - 0.5) * 18, jy = y + (rnd() - 0.5) * 18; if (Math.hypot(jx - px, jy - py) >= hole) add(pick(kinds), d + (rnd() - 0.5) * 60, jx, jy, step * 0.36 + rnd() * 5); }
      },
      /** A line of gems along the safe path. */
      gems(d0, d1, every = 110) { for (let d = d0; d < d1; d += every) { const [px, py] = path(d); add('gem', d, px, py); } },
      /** A ring of gems round the safe path: fly through the middle and you get them all. */
      ring(d, n = 8, rad = 24) { const [px, py] = path(d); for (let i = 0; i < n; i++) add('gem', d, px + Math.cos((i / n) * 6.283) * rad, py + Math.sin((i / n) * 6.283) * rad); },
      /** Glowing hoops on the safe path with gems between them (hyperspace). */
      hoops(d0, d1, every = 620) { for (let d = d0; d < d1; d += every) { const [px, py] = path(d); add('ring', d, px, py, 46); for (let j = 1; j < 4; j++) { const [gx, gy] = path(d + (j * every) / 4); add('gem', d + (j * every) / 4, gx, gy); } } },
      /** Scenery out of reach, round the play area. o: { rr: [near, far], r: [min, max], drift } */
      decor(d0, d1, every, kinds, o = {}) {
        const rr = o.rr || [260, 900], r0 = o.r ? o.r[0] : 20, r1 = o.r ? o.r[1] : 70;
        for (let d = d0; d < d1; d += every * (0.6 + rnd() * 0.8)) { const a = rnd() * 6.283, R = rr[0] + rnd() * (rr[1] - rr[0]); add(pick(kinds), d, Math.cos(a) * R * 1.25, Math.sin(a) * R * (o.flat ? 0.45 : 0.9), r0 + rnd() * (r1 - r0), { solid: false }); }
      },
      heart(d) { const [px, py] = path(d); add('heart', d, px, py); },
    };
    sec.build(w);
    list.sort((a, b) => a.z - b.z); for (const it of list) items.push(it);
    sec.end = items.length; z = sec.z1 + GAP;
  });
  return items;
}

/** A planet for the sky: a painted ball with a soft glow round it. colors: [sea, land, land2, cloud], o: { seed, bands, glow } */
export function planet(r, colors, o = {}) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d'), rnd = rng(o.seed || 3);
  g.fillStyle = colors[0]; g.fillRect(0, 0, 512, 256);
  if (o.bands) for (let i = 0; i < 9; i++) { g.fillStyle = colors[1 + (i % 2)]; g.globalAlpha = 0.85; g.fillRect(0, 18 + i * 26 + rnd() * 8, 512, 9 + rnd() * 9); }
  else for (let i = 0; i < 46; i++) { g.fillStyle = colors[1 + (i % 2)]; g.globalAlpha = 0.9; const x = rnd() * 512, y = 40 + rnd() * 176, w = 14 + rnd() * 46, h = 8 + rnd() * 24; for (const dx of [-512, 0, 512]) { g.beginPath(); g.ellipse(x + dx, y, w, h, rnd() * 3, 0, 6.283); g.fill(); } }
  g.fillStyle = colors[3] || '#ffffff';
  for (let i = 0; i < 40; i++) { g.globalAlpha = 0.5; const x = rnd() * 512, y = rnd() * 256; for (const dx of [-512, 0, 512]) { g.beginPath(); g.ellipse(x + dx, y, 20 + rnd() * 40, 3 + rnd() * 5, 0, 0, 6.283); g.fill(); } }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, fog: false }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(r * 1.045, 32, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(o.glow || '#9ad0ff').multiplyScalar(0.3), transparent: true, opacity: 0.35, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const grp = new THREE.Group(); grp.add(ball, halo); grp.userData.tex = tex; grp.userData.ball = ball;
  return grp;
}

function tunnelTex() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512;
  const g = cv.getContext('2d'), rnd = rng(41), cols = ['#9ad8ff', '#ffffff', '#c9a0ff', '#7fffe0', '#5a8cff'];
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 90; i++) { const x = rnd() * 256, y = rnd() * 512, len = 60 + rnd() * 260, wd = 1 + rnd() * 3.5; g.fillStyle = cols[(rnd() * cols.length) | 0]; g.globalAlpha = 0.25 + rnd() * 0.75; for (const dy of [-512, 0, 512]) g.fillRect(x, y + dy, wd, len); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1.5); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ------------------------------------------------------------------------------------------------ the flight
export function makeFlight(app, cfg) {
  const net = app.net, cam = gfx.camera, host = app.host, G = app.G;
  const root = gfx.open(cfg.look);
  cam.near = 2; cam.far = 60000; cam.fov = 60; cam.updateProjectionMatrix();
  const sections = cfg.sections, items = buildField(sections, cfg.seed || 7), N = items.length;
  const dead = new Uint8Array(N), seen = new Uint8Array(N), hp = new Int8Array(N);
  for (let i = 0; i < N; i++) hp[i] = items[i].hp;
  const V = new THREE.Vector3(), V2 = new THREE.Vector3(), Q = new THREE.Quaternion(), QI = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4(), S = new THREE.Vector3();

  // the debris, drawn in swarms
  const field = new THREE.Group(); root.add(field);
  const swarms = {};
  for (const it of items) if (!swarms[it.kind]) { const s = swarms[it.kind] = swarmOf(KINDS[it.kind].make(), CAP); s.ms.forEach((m) => field.add(m)); }
  // the cockpit rides on the camera
  const rig = new THREE.Group(); root.add(rig);
  const pit = makeModel('cockpit', { variant: cfg.cockpit || 0 }), pitS = { t: 0, lever: 0, ready: new Array(LIGHTS).fill(false), alarm: 0 };
  pit.root.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  rig.add(pit.root); gfx.adoptLamps(rig);
  // the second player's crosshair, the blaster bolts, the shield, the team wave
  const cross2 = k.torus(1.1, 0.14, '#7fffd0', { glow: 2.4, shadow: false }); cross2.material = cross2.material.clone(); cross2.material.depthTest = false; cross2.renderOrder = 40; cross2.visible = false; rig.add(cross2);
  const boltM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#9fe8ff').multiplyScalar(1.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const bolts = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1), boltM); m.visible = false; rig.add(m); bolts.push({ m, t: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), id: -1 }); }
  const shieldM = new THREE.MeshBasicMaterial({ color: '#7fe9ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false });
  const shield = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 48), shieldM); shield.position.z = -30; shield.renderOrder = 41; rig.add(shield);
  const tintM = new THREE.MeshBasicMaterial({ color: '#ff3020', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false });
  const tint = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), tintM); tint.position.z = -28; tint.renderOrder = 42; rig.add(tint);
  const waveM = new THREE.MeshBasicMaterial({ color: '#fff3a6', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const waveRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 40), waveM); waveRing.visible = false; root.add(waveRing);
  // speed lines, and the tunnel of light
  const NS = 120, sp = new Float32Array(NS * 6), sc = new Float32Array(NS * 6), sd = new Float32Array(NS * 3), air = new THREE.Group(); root.add(air);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const lineM = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const lines = new THREE.LineSegments(sg, lineM); lines.frustumCulled = false; air.add(lines);
  const PAL = { plain: ['#ffffff', '#cfe4ff'].map((c) => new THREE.Color(c)), hyper: ['#9ad8ff', '#ffffff', '#c9a0ff', '#7fffe0'].map((c) => new THREE.Color(c)), warp: ['#ff5a8a', '#ffe14d', '#5affc0', '#5a9cff', '#ff9a2e', '#c9a0ff'].map((c) => new THREE.Color(c)) };
  const putStreak = (i, any) => { const a = Math.random() * 6.283, r = 60 + Math.random() * Math.random() * 640, c = PAL[f.warp ? 'warp' : f.tunGoal ? 'hyper' : 'plain']; sd[i * 3] = Math.cos(a) * r * 1.3; sd[i * 3 + 1] = Math.sin(a) * r; sd[i * 3 + 2] = any ? -Math.random() * 1900 : -1900 - Math.random() * 100; const q = c[(Math.random() * c.length) | 0]; for (let j = 0; j < 2; j++) { sc[i * 6 + j * 3] = q.r * (j ? 0.1 : 1); sc[i * 6 + j * 3 + 1] = q.g * (j ? 0.1 : 1); sc[i * 6 + j * 3 + 2] = q.b * (j ? 0.1 : 1); } };
  const tex = tunnelTex();
  const tunM = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(330, 70, 6400, 28, 1, true), tunM); tunnel.rotation.x = Math.PI / 2; tunnel.position.z = -3100; tunnel.frustumCulled = false; tunnel.renderOrder = -5; air.add(tunnel);
  const glowM = new THREE.SpriteMaterial({ map: gfx.dot, color: '#bfe4ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const glow = new THREE.Sprite(glowM); glow.position.z = -5200; glow.scale.setScalar(1500); air.add(glow);

  const aims = [0, 1].map(() => ({ x: 0, y: 0.05, px: 0, py: 0, ptr: false, fireT: 0, wv: 0 }));
  const waiters = [], actors = [], deadOut = [], readyKeys = new Set(), hist = {};
  const crew = cfg.crew || ['inferno', 'water', 'electro', 'plant', 'gust', 'icy', 'shine'];
  let lo = 0, hi = 0, started = false, netT = 0, pullT = 0, lastBoom = -1, hudT = 0, remotePull = -9, netDist = 0, netAt = 0, shot = null, tricks = false;

  const f = {
    app, root, rig, field, air, k, THREE, cfg, host, items, sections, actors,
    t: 0, dist: 0, speed: 500, vis: 0, mode: 'cruise', secI: -1, shotT: 0, shotName: null, over: false, gone: false,
    ship: { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 }, roll: 0, spin: 0, spinA: 0,
    boostT: 0, boostCool: 0, waveCool: 0, mercy: 0, hitFlash: 0, alarm: 0, lev: 0, pulled: false, ask: null, askT: 0, lights: pitS.ready,
    tun: 0, tunGoal: 0, warp: 0, cruiseSpeed: 220, waveT: 9, pit, pitS,

    // ---------------------------------------------------------------- for the stage files
    /** A model in the films: f.actor('starship', { at, s, ry, act, vis }) → { g, m, st }. */
    actor(name, o = {}) {
      const m = makeModel(name, o), g = new THREE.Group(); g.add(m.root);
      if (o.at) g.position.set(o.at[0], o.at[1], o.at[2]); if (o.s) g.scale.setScalar(o.s); if (o.ry) g.rotation.y = o.ry;
      g.visible = o.vis !== false; g.traverse((q) => { if (q.isMesh) q.castShadow = false; });
      (o.parent || root).add(g); gfx.adoptLamps(g);
      const a = { g, m, st: { act: o.act || 'idle', t: 0, vx: 0, vy: 0, onFloor: true, ...(o.state || {}) } }; actors.push(a); return a;
    },
    /** Where the film camera is and what it looks at. */
    cam(px, py, pz, tx, ty, tz, fov = 50) { cam.position.set(px, py, pz); cam.up.set(0, 1, 0); cam.lookAt(tx, ty, tz); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } gfx.focus.set(tx, ty, tz); },
    check() { if (f.gone) throw STOPPED; },
    until(fn) { return new Promise((res, rej) => waiters.push({ fn, res, rej })).then(() => f.check()); },
    wait(secs) { const at = f.t + secs; return f.until(() => f.t >= at); },
    async say(lines) { await app.say(lines); f.check(); },
    cue(name, arg) { if (!host) return; if (net.active) app.send({ c: [name, arg === undefined ? null : arg] }); apply(name, arg); },
    cruise() { f.cue('cruise'); },
    async fly(i) { f.cue('sec', [i, 0]); await f.until(() => f.mode === 'fly' && f.secI === i && f.dist >= sections[i].z1); },
    async shot(name, secs) { f.cue('shot', name); if (secs) await f.wait(secs); },
    async ready() {
      f.cue('ask', 'ready');
      await f.until(() => allReady());
      for (let i = 0; i < LIGHTS; i++) if (!f.lights[i]) { await f.wait(0.26); f.cue('rdy', i); }
      await f.wait(0.6); f.cue('ask', null);
    },
    async lever() { f.cue('ask', 'lever'); await f.until(() => f.lev >= 1); f.cue('lev'); await f.wait(0.8); f.cue('ask', null); },
    done() { f.cue('guide', null); app.stageDone(); },
  };

  // ------------------------------------------------------------------ cues: what changes on every device
  const seats = () => (net.active ? net.roster.map((e) => ({ seat: e.seat, players: e.players || 1 })) : [{ seat: 0, players: input.players }]);
  const allReady = () => seats().every((e) => { for (let i = 0; i < e.players; i++) if (!readyKeys.has(e.seat * 2 + i)) return false; return true; });
  const markReady = (seat, pi) => { const key = seat * 2 + pi; if (f.ask !== 'ready' || readyKeys.has(key) || readyKeys.size >= LIGHTS) return; readyKeys.add(key); f.cue('rdy', readyKeys.size - 1); };
  const seek = () => { lo = 0; while (lo < N && items[lo].z < f.dist - 60) lo++; hi = lo; };
  const leaveShot = () => { if (shot && shot.exit) shot.exit(f); shot = null; f.shotName = null; rig.visible = true; field.visible = true; air.visible = true; cam.up.set(0, 1, 0); };
  const CUES = {
    sec([i, again]) {
      const sec = sections[i]; leaveShot(); field.visible = true;
      f.secI = i; f.mode = 'fly'; f.dist = sec.z0; f.speed = sec.speed; f.tunGoal = sec.tunnel ? 1 : 0; netDist = f.dist; netAt = f.t;
      dead.fill(0, sec.first, sec.end); seen.fill(0, sec.first, sec.end); for (let j = sec.first; j < sec.end; j++) hp[j] = items[j].hp;
      lo = hi = sec.first; f.ship.x = f.ship.y = f.ship.tx = f.ship.ty = 0; f.mercy = 1.5;
      if (sec.look) gfx.setLook(sec.look, again ? 0.3 : 2.5);
      if (!again && sec.name) ui.banner(sec.name, '', 2.2);
      const n = input.names(0); ui.guide(sec.guide ? sec.guide.replace('{move}', input.device(0) === 'touch' ? 'YOUR FINGER' : n.move + (input.players === 1 ? ' or THE MOUSE' : '')).replace('{fire}', input.device(0) === 'touch' ? 'FIRE' : n.power) : null);
      input.setMode('flight'); input.setGo(null); sfx(sec.tunnel ? 'u_hyper' : 'u_jet');
    },
    cruise() { leaveShot(); if (f.mode !== 'fly') field.visible = false; f.mode = 'cruise'; f.tunGoal = 0; f.ship.tx = f.ship.ty = 0; ui.guide(null); },
    shot(name) { leaveShot(); f.mode = 'film'; f.shotName = name; f.shotT = 0; shot = (cfg.shots || {})[name] || null; rig.visible = false; field.visible = false; air.visible = !!(shot && shot.air); ui.guide(null); ui.cross(0, 0, false); cross2.visible = false; if (shot && shot.enter) shot.enter(f); },
    ask(kind) {
      f.ask = kind; f.askT = f.t; f.pulled = false;
      if (kind === 'ready') { f.lights.fill(false); readyKeys.clear(); }
      if (kind === 'lever') f.lev = 0;
      const n = input.names(0), b = input.device(0) === 'touch' ? 'THE BUTTON' : n.jump + (input.players === 2 ? ' or ' + input.names(1).jump : '');
      input.setMode(kind ? 'lever' : 'flight'); input.setGo(kind === 'ready' ? 'READY' : kind === 'lever' ? 'PULL' : null);
      ui.guide(kind === 'ready' ? 'EVERYBODY READY?  PRESS ' + b + '!' : kind === 'lever' ? 'PULL THE LEVER!  HOLD ' + b : null);
    },
    rdy(i) { f.lights[i] = true; sfx('u_ready'); const h = HEROES[crew[i % crew.length]]; ui.toast((h ? h.name : 'HERO') + ':  READY!', 1.3); },
    lev() { f.lev = 1; f.pulled = true; sfx('u_lever'); gfx.shake(4, 0.5); ui.guide(null); },
    ouch() { gfx.shake(7, 0.55); sfx('u_debris_hit'); f.hitFlash = 1; f.alarm = Math.max(f.alarm, 0.9); f.mercy = 1.5; },
    boost() { f.boostT = 3; f.boostCool = 5; tricks = true; sfx('u_jet'); sfx('u_charge'); ui.toast('BOOST!', 1.2); },
    wave() { f.waveCool = 5; f.waveT = 0; tricks = true; sfx('u_wave'); gfx.shake(5, 0.5); ui.toast('TEAM WAVE!', 1.4); },
    look([look, secs]) { gfx.setLook(look, secs ?? 1.5); },
    music(n) { song(n); }, sfx(n) { sfx(n); }, guide(tx) { ui.guide(tx); }, toast([tx, secs]) { ui.toast(tx, secs || 2.5); }, banner([a, b, secs]) { ui.banner(a, b || '', secs || 3); },
    fade([kk, secs, color]) { ui.fade(kk, secs, color); }, shake([a, secs]) { gfx.shake(a, secs); },
  };
  const KEEP = { look: 1, music: 1, guide: 1, ...Object.fromEntries((cfg.keep || []).map((n) => [n, 1])) }, MODE = { sec: 1, cruise: 1, shot: 1 };
  function apply(name, arg) {
    if (f.gone) return;
    if (MODE[name]) hist.mode = [name, name === 'sec' ? [arg[0], 1] : arg]; else if (name === 'ask') hist.ask = arg; else if (KEEP[name]) hist[name] = arg;
    const fn = CUES[name] || (cfg.cues || {})[name];
    if (fn) fn.call(CUES, arg, f); else if (DEV) console.error('flight: no such cue ' + name);
  }
  f.apply = apply;

  // ------------------------------------------------------------------ debris: hits, shots, gone
  const posOf = (it, out) => { const rel = it.z - f.dist; return out.set(it.x + it.vx * rel * 0.001, it.y + it.vy * rel * 0.001, -rel); };
  function boom(id, small) {
    const it = items[id], K = KINDS[it.kind]; posOf(it, V);
    if (it.kind === 'gem' || it.kind === 'ring' || it.kind === 'heart') { sfx(it.kind === 'heart' ? 'u_heart' : 'u_gem'); return; }
    if (V.z > 60 || V.z < -AHEAD) return;
    gfx.burst(V, { n: small ? 5 : 16, colors: K.cols, speed: small ? 60 : 40 + it.r * 5, life: 0.55, size: Math.max(3, it.r * 0.4), drag: 1.5 });
    if (!small && f.t - lastBoom > 0.07) { lastBoom = f.t; sfx('u_explode'); }
    if (small) sfx('u_enemy_hit');
  }
  function kill(id, reward) { if (dead[id]) return; dead[id] = 1; deadOut.push(id); boom(id); if (reward && items[id].solid) G.gems += 1; }
  function damage(id, n) { if (id < 0 || id >= N || dead[id] || !items[id].solid) return; hp[id] -= n; if (hp[id] <= 0) kill(id, true); else boom(id, true); }
  function hurt(id) {
    kill(id, f.boostT > 0);
    if (f.mercy > 0 || f.boostT > 0 || f.over) return;
    f.cue('ouch');
    const r = app.loseHeart(1);
    if (r === 'life') { f.cue('toast', ['BACK TO THE CHECKPOINT!', 2.5]); f.cue('sec', [f.secI, 1]); } else if (r === 'over') f.over = true;
  }
  /** The piece of debris nearest the crosshair at (ax, ay) on the picture, or -1. Leaves where it is (as the cockpit sees it) in V2. */
  function target(ax, ay, tol) {
    const th = Math.tan((cam.fov * Math.PI) / 360), asp = cam.aspect; let best = -1, bs = 1e9;
    for (let i = lo; i < hi; i++) {
      const it = items[i]; if (dead[i] || !it.solid) continue;
      posOf(it, V).sub(cam.position).applyQuaternion(QI); const dz = -V.z; if (dz < 50 || dz > 2300) continue;
      const nx = V.x / (dz * th * asp), ny = V.y / (dz * th), ar = it.r / (dz * th), d = Math.hypot((nx - ax) * asp, ny - ay) - ar * 1.2;
      if (d < tol && d + dz * 0.00004 < bs) { bs = d + dz * 0.00004; best = i; V2.copy(V); }
    }
    return best;
  }
  function shoot(a, tol) {
    const id = target(a.x, a.y, tol), th = Math.tan((cam.fov * Math.PI) / 360);
    if (id < 0) V2.set(a.x * th * cam.aspect * 1500, a.y * th * 1500, -1500);
    let n = 0;
    for (const b of bolts) { if (b.t > 0) continue; b.t = 0.11; b.a.set(n ? 15 : -15, -17, -52); b.b.copy(V2); b.id = n ? -1 : id; b.m.visible = true; if (++n === 2) break; }
    sfx('u_blaster');
    if (id >= 0) { if (host) damage(id, 1); else app.send({ hit: id }); }
  }
  function tryBoost() { if (host) { if (f.mode === 'fly' && f.boostCool <= 0) f.cue('boost'); } else app.send({ boost: 1 }); }
  function tryWave() {
    if (!host) { app.send({ wave: 1 }); return; }
    if (f.mode !== 'fly' || f.waveCool > 0) return;
    f.cue('wave');
    for (let i = lo; i < hi; i++) if (!dead[i] && items[i].solid && items[i].z - f.dist > -20) kill(i, true);
  }

  // ------------------------------------------------------------------ the story (host only)
  async function run() {
    let from = 0; const ph = DEV ? new URLSearchParams(location.search).get('ph') : null;
    if (ph) from = Math.max(0, cfg.steps.findIndex((s) => s[0] === ph));
    try { for (let i = from; i < cfg.steps.length; i++) { f.step = cfg.steps[i][0]; await cfg.steps[i][1](f); f.check(); } } catch (e) { if (e !== STOPPED) console.error('the flight story stopped', e); }
  }

  // ------------------------------------------------------------------ every frame
  f.update = (dt) => {
    if (f.gone) return;
    if (host && !started) { started = true; run(); }
    f.t += dt; const t = f.t, sh = f.ship, cockpit = f.mode !== 'film', flying = f.mode === 'fly' && !f.over, talking = ui.talking;
    for (let i = waiters.length - 1; i >= 0; i--) { let ok = false; try { ok = waiters[i].fn(); } catch (e) { ok = true; } if (ok) waiters.splice(i, 1)[0].res(); }

    // ---- the players at this device
    let pull = false, show2 = false;
    for (let i = 0; i < input.players; i++) {
      const p = input.pads[i], a = aims[i], pilot = host && i === 0, any = p.jumpJust || p.goJust || p.fireJust;
      if (p.pointer && (p.aimX !== a.px || p.aimY !== a.py)) a.ptr = true; a.px = p.aimX; a.py = p.aimY;
      if (p.mx || p.mz) a.ptr = false;
      if (f.ask && !talking && t - f.askT > 0.3) {
        if (f.ask === 'ready' && any) { if (host) markReady(net.active ? net.me : 0, i); else app.send({ rdy: i }); }
        if (f.ask === 'lever' && (p.jump || p.go || p.power || p.fire)) pull = true;
      }
      if (!flying || talking) { a.wv = 0; continue; }
      if (pilot) {
        if (a.ptr && p.pointer) { sh.tx = clamp(p.aimX * 1.2, -1, 1) * XR; sh.ty = clamp(p.aimY * 1.25, -1, 1) * YR; a.x = p.aimX; a.y = p.aimY; } else { sh.tx = clamp(sh.tx + p.mx * 260 * dt, -XR, XR); sh.ty = clamp(sh.ty + p.mz * 200 * dt, -YR, YR); a.x = ease(a.x, p.mx * 0.14, 8, dt); a.y = ease(a.y, 0.04 + p.mz * 0.12, 8, dt); }
      } else if (a.ptr && p.pointer) { a.x = p.aimX; a.y = p.aimY; } else { a.x = clamp(a.x + p.mx * 1.3 * dt, -0.95, 0.95); a.y = clamp(a.y + p.mz * 1.3 * dt, -0.6, 0.9); }
      if (p.jump && p.power && (p.jumpJust || p.powerJust)) tryBoost();
      if (p.swap && p.power) { a.wv += dt; if (a.wv > 0.12 && a.wv < 9) { a.wv = 9; tryWave(); } } else a.wv = 0;
      a.fireT -= dt;
      if ((p.fire || p.power) && !p.swap && a.fireT <= 0) { a.fireT = FIRE; cam.getWorldQuaternion(QI).invert(); shoot(a, pilot && !a.ptr ? 0.2 : 0.085); }
      if (i === 0) ui.cross(a.x, a.y, true, pilot ? '#ffffff' : '#7fffd0'); else { show2 = true; const th = Math.tan((cam.fov * Math.PI) / 360) * 40; cross2.position.set(a.x * th * cam.aspect, a.y * th, -40); }
    }
    if (!flying || talking) ui.cross(0, 0, false);
    cross2.visible = show2 && cockpit;

    // ---- the lever
    if (f.ask === 'lever' && !f.pulled) {
      if (host) { if (pull || t - remotePull < 0.3) f.lev = Math.min(1, f.lev + dt / 1.0); else f.lev = Math.max(0, f.lev - dt * 0.7); } else if (pull && (pullT -= dt) <= 0) { pullT = 0.1; app.send({ pull: 1 }, true); }
    }

    // ---- flying on
    const mul = f.boostT > 0 ? 1.7 : 1;
    if (flying) {
      f.dist += f.speed * mul * dt;
      if (!host) f.dist += (netDist + (t - netAt) * f.speed - f.dist) * Math.min(1, dt * 4);
    }
    if (host && !flying) { sh.tx = 0; sh.ty = 0; }
    const ox = sh.x, oy = sh.y;
    sh.x = ease(sh.x, sh.tx, flying ? 6 : 2, dt); sh.y = ease(sh.y, sh.ty, flying ? 6 : 2, dt);
    sh.vx = ease(sh.vx, (sh.x - ox) / dt, 10, dt); sh.vy = ease(sh.vy, (sh.y - oy) / dt, 10, dt);
    f.boostT = Math.max(0, f.boostT - dt); f.boostCool = Math.max(0, f.boostCool - dt); f.waveCool = Math.max(0, f.waveCool - dt); f.mercy = Math.max(0, f.mercy - dt);
    f.hitFlash = Math.max(0, f.hitFlash - dt * 2.2); f.alarm = Math.max(f.warp ? 1 : 0, f.alarm - dt * 0.9);

    // ---- what is in sight; what we fly into (host)
    while (lo < N && items[lo].z < f.dist - 60) lo++;
    if (hi < lo) hi = lo;
    while (hi < N && items[hi].z < f.dist + AHEAD) hi++;
    for (const key in swarms) swarms[key].n = 0;
    if (cockpit) for (let i = lo; i < hi; i++) {
      if (dead[i]) continue;
      const it = items[i], rel = it.z - f.dist, K = KINDS[it.kind], x = it.x + it.vx * rel * 0.001, y = it.y + it.vy * rel * 0.001;
      if (host && flying && rel <= 12 && !seen[i]) {
        seen[i] = 1; const d = Math.hypot(x - sh.x, y - sh.y);
        if (it.solid) { if (d < it.r * 0.78 + SHIP_R) { hurt(i); continue; } } else if (it.kind === 'gem') { if (d < 31) { dead[i] = 1; deadOut.push(i); G.gems += 1; sfx('u_gem'); continue; } } else if (it.kind === 'ring') { if (d < it.r) { dead[i] = 1; deadOut.push(i); G.gems += 3; sfx('u_checkpoint'); continue; } } else if (it.kind === 'heart' && d < 36) { dead[i] = 1; deadOut.push(i); if (G.hearts < 3) { G.hearts += 1; if (net.active) net.send('hud', [G.hearts, G.lives, G.gems]); } sfx('u_heart'); continue; }
      }
      const s = swarms[it.kind]; if (s.n >= CAP) continue;
      const sc2 = it.r * clamp((AHEAD - rel) / 260, 0.01, 1);
      E.set(K.spin ? it.ph + t * K.spin : 0, K.spin ? it.ph * 1.7 + t * K.spin * 0.7 : it.kind === 'inkling' ? Math.sin(t * 3 + it.ph) * 0.3 : 0, K.spin ? 0 : Math.sin(t * 1.3 + it.ph) * 0.08); Q.setFromEuler(E);
      M.compose(V.set(x, y + (it.kind === 'inkling' ? Math.sin(t * 4 + it.ph) * 4 : 0), -rel), Q, S.setScalar(sc2));
      for (const m of s.ms) m.setMatrixAt(s.n, M); s.n++;
    }
    for (const key in swarms) { const s = swarms[key]; for (const m of s.ms) { m.count = s.n; m.instanceMatrix.needsUpdate = true; } }

    // ---- the camera, the cockpit, the films
    for (const a of actors) if (a.g.visible) { a.st.t += dt; if (a.m.update) a.m.update(a.st, dt); }
    f.spinA += f.spin * dt;
    if (cockpit) {
      f.roll = ease(f.roll, clamp(-sh.vx * 0.0024, -0.5, 0.5), 6, dt);
      cam.position.set(sh.x, sh.y, 0); cam.rotation.set(clamp(sh.vy * 0.0011, -0.2, 0.2), clamp(-sh.vx * 0.001, -0.2, 0.2), f.roll + f.spinA, 'YXZ');
      const fov = 60 + (f.boostT > 0 ? 9 : 0) + f.tun * 8; if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = ease(cam.fov, fov, 5, dt); cam.updateProjectionMatrix(); }
      gfx.focus.copy(cam.position);
      if (flying) gfx.shake(0.1 + (f.boostT > 0 ? 0.5 : 0) + f.tun * 0.25, 0.12);
    } else { f.shotT += dt; if (shot && shot.update) shot.update(f, f.shotT, dt); }
    if (cfg.tick) cfg.tick(f, dt);
    rig.position.copy(cam.position); rig.quaternion.copy(cam.quaternion);
    pit.root.position.set(clamp(-sh.vx * 0.006, -1.5, 1.5), clamp(-sh.vy * 0.006, -1, 1), 0);
    pitS.t = t; pitS.lever = f.pulled ? 1 : f.lev; pitS.alarm = f.alarm; pit.update(pitS, dt);
    // bolts
    for (const b of bolts) if (b.t > 0) {
      b.t -= dt; const q = 1 - Math.max(0, b.t) / 0.11;
      b.m.position.lerpVectors(b.a, b.b, q); b.m.lookAt(V.copy(b.b).applyMatrix4(rig.matrixWorld)); b.m.scale.set(1.2, 1.2, 26 + b.a.distanceTo(b.b) * 0.05);
      if (b.t <= 0) b.m.visible = false;
    }
    // the shield (boost: blue; just hit: red), the red flash, the team wave
    const th = Math.tan((cam.fov * Math.PI) / 360) * 30; shield.scale.set(th * cam.aspect * 0.985, th * 0.975, 1);
    shieldM.color.set(f.boostT > 0 ? '#7fe9ff' : '#ff6a5a'); shieldM.opacity = f.boostT > 0 ? 0.6 + 0.3 * Math.sin(t * 20) : f.mercy > 0 && flying ? 0.35 * (0.5 + 0.5 * Math.sin(t * 24)) : 0;
    tintM.opacity = f.hitFlash * 0.35;
    if (f.waveT < 0.8) { f.waveT += dt; waveRing.visible = true; waveRing.position.set(sh.x, sh.y, -60 - f.waveT * 2600); waveRing.scale.setScalar(40 + f.waveT * 420); waveM.opacity = 0.9 * (1 - f.waveT / 0.8); } else waveRing.visible = false;
    // speed lines and the tunnel
    air.position.set(cam.position.x, cam.position.y, cockpit ? 0 : cam.position.z);
    f.tun = ease(f.tun, f.tunGoal, 2.5, dt);
    f.vis = ease(f.vis, (flying ? f.speed * mul : f.cruiseSpeed) * (1 + f.tun * 3.2) * (f.warp ? 3 : 1), 3, dt);
    const len = clamp(f.vis * 0.035 * (1 + f.tun * 14), 4, 1300), step = f.vis * dt;
    for (let i = 0; i < NS; i++) { let z = sd[i * 3 + 2] + step; if (z > 40) { putStreak(i, false); z = sd[i * 3 + 2]; } sd[i * 3 + 2] = z; const x = sd[i * 3], y = sd[i * 3 + 1]; sp[i * 6] = x; sp[i * 6 + 1] = y; sp[i * 6 + 2] = z; sp[i * 6 + 3] = x; sp[i * 6 + 4] = y; sp[i * 6 + 5] = z - len; }
    sg.attributes.position.needsUpdate = true; sg.attributes.color.needsUpdate = true;
    lineM.opacity = ease(lineM.opacity, f.tun > 0.3 || f.warp ? 0.95 : cfg.lines ?? 0.4, 3, dt);
    const tv = Math.max(f.tun, f.warp);
    tunnel.visible = glow.visible = tv > 0.01; tunM.opacity = tv * 0.55; glowM.opacity = tv * 0.6; tex.offset.y = (tex.offset.y + dt * (f.warp ? 2.6 : 1.5)) % 1; tunnel.rotation.y = t * (f.warp ? 1.4 : 0.15);
    if (f.warp) tunM.color.setHSL((t * 0.6) % 1, 0.9, 0.6); else tunM.color.set('#ffffff');

    // ---- online, and the hearts
    if (net.active && host && (netT -= dt) <= 0) {
      netT = 1 / 12;
      app.send({ s: [Math.round(sh.x * 10) / 10, Math.round(sh.y * 10) / 10, Math.round(f.dist), Math.round(f.lev * 100), G.gems, f.boostT > 0 ? 1 : 0] }, true);
      if (deadOut.length) app.send({ d: deadOut.splice(0) });
    } else if (!net.active) deadOut.length = 0;
    if ((hudT -= dt) <= 0) { hudT = 0.15; app.hud(tricks ? { wave: 1 - f.waveCool / 5, jets: [f.boostT > 0 ? f.boostT / 3 : 1 - f.boostCool / 5] } : {}); }
  };

  f.onNet = (d, from) => {
    if (f.gone || !d) return;
    if (host) {
      if (d.hit !== undefined) damage(d.hit | 0, 1);
      if (d.rdy !== undefined) markReady(from, d.rdy ? 1 : 0);
      if (d.pull) remotePull = f.t;
      if (d.boost) tryBoost();
      if (d.wave) tryWave();
      return;
    }
    if (d.c) apply(d.c[0], d.c[1]);
    if (d.s) { const s = d.s; f.ship.tx = s[0]; f.ship.ty = s[1]; if (Math.abs(s[2] - f.dist) > 1500) { f.dist = s[2]; seek(); } netDist = s[2]; netAt = f.t; if (!f.pulled) f.lev = s[3] / 100; G.gems = s[4]; }
    if (d.d) for (const id of d.d) if (id >= 0 && id < N && !dead[id]) { dead[id] = 1; boom(id); }
  };
  f.catchUp = () => {
    const sec = sections[f.secI], gone = [];
    if (sec && f.mode === 'fly') for (let i = sec.first; i < sec.end; i++) if (dead[i]) gone.push(i);
    return { hist, dist: f.dist, gone, lights: f.lights.slice(), lev: f.lev, shotT: f.shotT };
  };
  f.applyCatchUp = (c) => {
    if (!c || !c.hist) return;
    for (const n of Object.keys(c.hist)) if (n !== 'mode' && n !== 'ask' && n !== 'guide') apply(n, c.hist[n]);
    if (c.hist.mode) apply(c.hist.mode[0], c.hist.mode[1]);
    if (c.hist.ask) apply('ask', c.hist.ask);
    if (c.hist.guide && !c.hist.ask && f.mode !== 'fly') apply('guide', c.hist.guide);
    f.dist = c.dist; seek(); netDist = c.dist; netAt = f.t; f.shotT = c.shotT || 0; f.lev = c.lev || 0;
    (c.lights || []).forEach((v, i) => { f.lights[i] = v; });
    for (const id of c.gone || []) dead[id] = 1;
  };
  f.dispose = () => {
    f.gone = true;
    for (const w of waiters.splice(0)) w.rej(STOPPED);
    ui.cross(0, 0, false); ui.guide(null); input.setGo(null);
    tex.dispose(); for (const a of actors) if (a.g.userData.tex) a.g.userData.tex.dispose();
    gfx.stars.material.depthTest = false; gfx.stars.scale.setScalar(1);
    cam.up.set(0, 1, 0); cam.rotation.set(0, 0, 0); gfx.clear();
  };

  // (gfx draws its stars over everything: here they go far away and behind things, and come back when the flight ends)
  gfx.stars.material.depthTest = true; gfx.stars.scale.setScalar(400);
  for (let i = 0; i < NS; i++) putStreak(i, true);
  if (cfg.setup) cfg.setup(f);
  input.setMode('flight'); input.setGo(null);
  cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0);
  if (DEV) window.__flight = f;
  return f;
}
