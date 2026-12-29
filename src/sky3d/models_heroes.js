// The nine heroes of Team Justice as jointed toy figures (see figure.js), and Polly's three animal shapes.
// Each hero is the bare figure in their own colours plus what makes them THEM in the drawings of
// src/sky/art_heroes.js: the topper that shows the power, hair, mask, scarf, rocks... as real solid shapes.
// Drawn from the side in 2D, the heroes look right: what is in FRONT there (to the right) is at +z here.
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { figure } from './figure.js';
import { HEROES, HERO_ORDER } from '../gfx/heroes.js';
import { THREE, k, ease, clamp, mix, TAU, RAD } from './kit.js';

const RAINBOW = ['#ff4d4d', '#ff9a2e', '#ffe14d', '#4fd35a', '#3f8cff', '#a05cff'];
const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- shapes the kit does not have
const GEO = {};
const geo = (name, make) => GEO[name] || (GEO[name] = make());
/** A mesh of any geometry, with the kit's materials and its rules for shadows. */
function mesh(g, color, o = {}) {
  const m = new THREE.Mesh(g, k.mat(color, o));
  const lit = (o.glow ?? 0) < 1.5 && (o.opacity ?? 1) > 0.6;
  m.castShadow = o.shadow !== false && lit; m.receiveShadow = o.shadow !== false;
  return k.place(m, o);
}
/** A drop: round at the bottom (y = 0), a point at the top (y = 1), 1 thick at its widest. Flames and water. */
const dropGeo = () => geo('drop', () => new THREE.LatheGeometry([[0.001, 0], [0.5, 0.03], [0.86, 0.12], [1, 0.27], [0.9, 0.43], [0.62, 0.62], [0.32, 0.81], [0.11, 0.94], [0.001, 1]].map((p) => new THREE.Vector2(p[0], p[1])), 12));
const drop = (w, h, color, o = {}) => mesh(dropGeo(), color, { ...o, s: [w, h, o.d ?? w] });
/** A four-point twinkle (with two short points front and back, so it is never flat). */
const twinkleGeo = () => geo('twinkle', () => {
  const gs = [[1, 0.24, 0.24], [0.24, 1, 0.24], [0.2, 0.2, 0.5]].map((s) => { const g = new THREE.OctahedronGeometry(1, 0); g.scale(s[0], s[1], s[2]); return g; });
  const g = mergeGeometries(gs); gs.forEach((q) => q.dispose()); return g;
});
const twinkle = (r, color, o = {}) => mesh(twinkleGeo(), color, { rough: 0.3, glow: 2.2, ...o, s: r });

const QB = new THREE.Quaternion(), AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1);
/** Keep something held in a hand upright, whatever the arm is doing. */
function upright(g, p, arm, fore) {
  g.quaternion.setFromAxisAngle(AX, -fore.rotation.x).multiply(QB.setFromAxisAngle(AZ, -arm.rotation.z)).multiply(QB.setFromAxisAngle(AX, -arm.rotation.x - p.upper.rotation.x));
}
/** How the hero moves, smoothed: run 0..1, up (rising +, falling -), cast 0..1, idle 0..1, t. */
function motion() {
  const m = { run: 0, up: 0, cast: 0, idle: 1, t: 0 };
  m.step = (s, dt, f) => {
    m.t = (s.t || 0) + f.seed;
    m.run = ease(m.run, clamp(Math.abs(s.vx || 0) / 110, 0, 1.5), 9, dt);
    m.up = ease(m.up, clamp(-(s.vy || 0) / 200, -1.4, 1.4), 8, dt);
    m.cast = ease(m.cast, s.act === 'cast' ? 1 : s.act === 'charge' ? 0.7 : 0, s.act === 'cast' ? 20 : 6, dt);
    m.idle = ease(m.idle, s.act === 'idle' ? 1 : 0, 8, dt);
  };
  return m;
}

// ---------------------------------------------------------------- the heroes
const GLOVE = { electro: '#3f96ff', plant: '#b6f590', polly: '#ffffff', shine: '#fffbe0', boulder: '#d8b078' };
const BOOT = { electro: '#2f6fd8', icy: '#4f9cd6', shine: '#e89a1c', polly: '#6a3cc4' };
const BUCKLE = { shine: '#ffffff', icy: '#ffffff', electro: '#3f96ff' };

// Every hero: spec (more for figure()), and dress(p, d, m) which hangs the extras on the joints `p` and
// returns what moves them each frame: (s, dt) => {}   (m is the smoothed motion, already stepped).
const HERO = {};

// ---------------- Inferno: fire, orange. Hair of flames, and a little flame in his hand when he stands.
const FIRE = ['#f2420e', '#ffa51f', '#fff0a0'];
const FIRE_O = [{ glow: 0.75, glowColor: '#ff2a00', rough: 0.5 }, { glow: 1.5, glowColor: '#ff8a00', rough: 0.5 }, { glow: 2.2, glowColor: '#ffd050', rough: 0.5 }];
/** A tongue of fire: a drop whose tip is blown to one side (+x). */
const flameGeo = () => geo('flame', () => { const g = dropGeo().clone(), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); q.setX(i, q.getX(i) + 0.55 * y * y - 0.12 * Math.sin(y * Math.PI)); } g.computeVertexNormals(); return g; });
/** One tongue: red-orange, with a yellow belly and a pale heart that look out of it towards (dx, dz). */
function tongue(g, x, y, z, h, w, dx, dz, rot) {
  g.add(mesh(flameGeo(), FIRE[0], { ...FIRE_O[0], at: [x, y, z], rot, s: [w, h, w] }),
    mesh(flameGeo(), FIRE[1], { ...FIRE_O[1], at: [x + dx * w * 0.58, y + 0.1, z + dz * w * 0.58], rot, s: [w * 0.64, h * 0.64, w * 0.64] }),
    mesh(flameGeo(), FIRE[2], { ...FIRE_O[2], at: [x + dx * w * 1.0, y + 0.2, z + dz * w * 1.0], rot, s: [w * 0.36, h * 0.36, w * 0.36] }));
}
function flameTuft(list, seed) {
  // list: [x, z, height, half width, y]. The tongues stand in the top of the head and lean outwards a little.
  const g = k.grp(), r = k.rng(seed);
  for (const [x, z, h, w, y = -1.5] of list) {
    const n = Math.hypot(x, z + 0.6) || 1, dx = n < 0.8 ? 0 : x / n, dz = n < 0.8 ? 1 : (z + 0.6) / n;
    tongue(g, x, y, z, h, w * 1.12, dx, dz, [dz * 0.14, 1.2 + r() * 1.4, -dx * 0.14]); // (the tips are blown back, more or less)
  }
  return k.bake(g);
}
HERO.inferno = {
  dress(p, d, m) {
    const A = flameTuft([[-0.2, -0.7, 6.9, 2.2], [-5.2, -0.5, 3.5, 1.6], [5.2, -0.3, 3.7, 1.6], [-1.9, -3.5, 5.0, 1.8], [4.2, -3.1, 3.2, 1.5], [1.8, 2.5, 4.3, 1.6], [-3.5, 4.1, 2.6, 1.25, -1.9], [3.5, 4.1, 2.4, 1.25, -1.9]], 3);
    const B = flameTuft([[-3.0, -0.5, 5.3, 1.9], [3.0, -0.9, 5.7, 1.9], [1.9, -3.3, 4.5, 1.8], [-4.2, -3.1, 3.3, 1.5], [-1.7, 2.3, 3.9, 1.6], [0, 4.5, 2.9, 1.3, -1.9]], 8);
    const hair = k.grp({}, A, B), lamp = k.lamp('#ff9a2e', 0, 80, { at: [0, 4, 2] });
    p.top.add(hair, lamp);
    // the flame he holds: one for each hand (the hand nearer the camera carries it when he stands; the pointing hand when he casts)
    const hand = (fore) => { const q = k.grp(); tongue(q, 0, 0.8, 0, 3.8, 1.5, 0, 1, [0, 1.6, 0]); const g = k.grp({ at: [0, -3.0, 0] }, k.bake(q)); fore.add(g); g.visible = false; return g; };
    const fl = [hand(p.foreL), hand(p.foreR)], w = [0, 0];
    return (s, dt) => {
      const t = m.t, flare = 1 + m.cast * 0.55;
      A.scale.set(flare, flare * (1 + 0.1 * Math.sin(t * 13) + 0.05 * Math.sin(t * 29)), flare); B.scale.set(flare, flare * (1 + 0.1 * Math.sin(t * 11 + 2) + 0.05 * Math.sin(t * 23 + 1)), flare);
      A.rotation.z = 0.05 * Math.sin(t * 7); B.rotation.z = 0.05 * Math.sin(t * 9 + 1);
      hair.rotation.x = -clamp(m.run * 0.42 - m.up * 0.2, -0.25, 0.7); // the fire leans back when he runs and streams up when he falls
      hair.scale.y = 1 - clamp(m.up, -1, 1) * 0.12;
      lamp.userData.lamp.strength = m.cast * 1.1;
      const near = s.flip ? 1 : 0;
      for (let i = 0; i < 2; i++) {
        const idle = i === near ? m.idle : 0, arm = i ? p.armR : p.armL, fore = i ? p.foreR : p.foreL;
        w[i] = ease(w[i], idle, 10, dt);
        if (w[i] > 0.01) { // he holds his hand out, palm up
          arm.rotation.x = lerp(arm.rotation.x, -52 * RAD, w[i]); arm.rotation.z = lerp(arm.rotation.z, (i ? 1 : -1) * 26 * RAD, w[i]); fore.rotation.x = lerp(fore.rotation.x, -62 * RAD, w[i]);
        }
        const show = Math.max(w[i], i === 1 ? m.cast : 0), g = fl[i];
        g.visible = show > 0.03;
        if (g.visible) {
          upright(g, p, arm, fore);
          g.scale.set(show * (1 + m.cast * 0.5), show * (1 + 0.14 * Math.sin(t * 15) + m.cast * 0.5), show * (1 + m.cast * 0.5));
        }
      }
    };
  },
};

// ---------------- Water Girl: water, blue. A big drop on her head, bubbles in her skin, a wave of water hair behind.
HERO.water = {
  dress(p, d, m) {
    const S = surface(14, 10.8, 11.6), blue = d.speckle, wet = { rough: 0.13 };
    lashes(p);
    const dots = k.grp();
    [S.side(-1, -3.0, 2.6), S.side(1, -3.0, 2.6), S.side(-1, 2.8, 8.0), S.side(1, 2.8, 8.0), S.front(-4.7, 9.0), S.front(5.1, 1.9), S.back(2.6, 6.8), S.back(-3.2, 3.2), S.top(-4.4, 2.0), S.top(4.4, -2.6)]
      .forEach((q, i) => dots.add(k.ball(i % 3 ? 0.6 : 0.48, blue, { rough: 0.2, seg: 10, at: q })));
    p.head.add(k.bake(dots));
    // the drop, and two little drops that go round it
    const big = k.grp({ at: [0, -1.4, 0] }, drop(2.4, 6.7, blue, wet), k.ball(0.5, '#ffffff', { rough: 0.1, glow: 0.4, seg: 10, at: [-0.95, 2.0, 1.95], s: [1, 1.6, 0.5], shadow: false }));
    const ring = k.grp({ at: [0, 1.2, 0] }, k.bake(k.grp({}, drop(0.75, 2.0, d.light, { ...wet, at: [4.7, 0, 0] }), drop(0.55, 1.5, d.light, { ...wet, at: [-4.2, 1.2, 1.2] }))));
    p.top.add(big, ring);
    // the hair: three joints, so it can swing
    const hair = { rough: 0.13 };
    const j0 = k.grp({ at: [0, 9.4, -3.4] }, k.ball(1, d.light, { ...hair, s: [3.5, 2.5, 3.1], at: [0, -0.6, -1.5] }));
    const j1 = k.grp({ at: [0, -2.4, -2.9] }, k.ball(1, d.light, { ...hair, s: [3.2, 3.5, 2.4], at: [0, -1.6, 0] }));
    const j2 = k.grp({ at: [0, -3.4, -0.2] }, mesh(dropGeo(), d.light, { ...hair, s: [2.8, 9.0, 2.1], rot: [Math.PI, 0, 0], at: [0, 2.0, 0] }));
    j1.add(j2); j0.add(j1); p.head.add(j0);
    const a = [0, 0, 0];
    let spin = 0;
    return (s, dt) => {
      const t = m.t, back = clamp(m.run * 0.6 - m.up * 0.5, -0.1, 1.2);
      a[0] = ease(a[0], back, 11, dt); a[1] = ease(a[1], back, 6.5, dt); a[2] = ease(a[2], back, 4, dt);
      j0.rotation.x = a[0] * 0.25 + Math.sin(t * 2.5) * 0.025; j1.rotation.x = a[1] * 0.32 + Math.sin(t * 2.5 - 0.9) * 0.05; j2.rotation.x = a[2] * 0.42 + Math.sin(t * 2.5 - 1.8) * 0.1;
      j1.rotation.z = Math.sin(t * 1.7) * 0.04; j2.rotation.z = Math.sin(t * 1.7 - 1) * 0.08;
      const wob = Math.sin(t * 5.2) * 0.045, big1 = 1 + m.cast * 0.45;
      big.scale.set(big1 * (1 + wob), big1 * (1 - wob), big1 * (1 + wob)); big.rotation.x = -clamp(m.run * 0.22 - m.up * 0.15, -0.2, 0.4); big.rotation.z = Math.sin(t * 2.1) * 0.06;
      spin += dt * (1.3 + m.cast * 11); ring.rotation.y = spin; ring.position.y = 1.2 + Math.sin(t * 3) * 0.4; ring.scale.setScalar(1 + m.cast * 0.5);
    };
  },
};

// ---------------- Electro: blue lightning. A bolt stands in his head; sparks jump round it.
const BOLT = [[1.4, 5.3], [5.0, 5.3], [2.5, 2.5], [4.6, 2.5], [-1.4, -2.3], [0.3, 1.1], [-2.1, 1.1]];
const boltGeo = () => geo('bolt', () => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(BOLT.map((q) => new THREE.Vector2(q[0], q[1]))), { depth: 0.9, bevelEnabled: true, bevelThickness: 0.32, bevelSize: 0.3, bevelSegments: 2 }); g.translate(0, 0, -0.45); return g; });
HERO.electro = {
  spec: () => ({ letter: '#ffffff' }),
  dress(p, d, m) {
    // (drawn from the side, so it stands front to back: its face is what you see when he walks past)
    const bolt = k.grp({ rot: [0, -Math.PI / 2, 0] }, mesh(boltGeo(), '#2a9cff', { rough: 0.3, glow: 0.45, glowColor: '#0078ff' }), mesh(boltGeo(), '#bfe6ff', { rough: 0.3, glow: 1.2, glowColor: '#7fc4ff', s: [0.5, 0.62, 1.22], at: [1.5 * 0.5, 2.0 * 0.38, 0] }));
    const sp = [twinkle(1.5, '#e8f6ff', { glowColor: '#9ad6ff', at: [2.4, 2.6, -4.2] }), twinkle(1.2, '#bfe4ff', { glowColor: '#58a8ff', at: [-2.8, 1.9, 5.4] }), twinkle(1.3, '#e8f6ff', { glowColor: '#9ad6ff', at: [-2.2, 4.6, 0.6] })];
    p.top.add(bolt, ...sp);
    let turn = 0.4;
    return (s, dt) => {
      const t = m.t, c = m.cast, big = 1.08 + c * 0.4 + 0.035 * Math.sin(t * 31);
      bolt.scale.set(big, big * (1 + 0.03 * Math.sin(t * 47)), big);
      turn = ease(turn, s.flip ? -0.4 : 0.4, 8, dt); bolt.rotation.y = -Math.PI / 2 + turn + Math.sin(t * 1.7) * 0.15; bolt.rotation.x = -clamp(m.run * 0.12, 0, 0.2); // (its flat side leans to the camera)
      sp.forEach((q, i) => { // each spark jumps on and off
        const on = Math.sin(t * (5.3 + i * 1.7) + i * 2.1) > 0.25 - c * 1.3;
        q.visible = on; if (on) { q.scale.setScalar((1.2 + i * -0.1) * (0.75 + 0.3 * Math.sin(t * 43 + i)) * (1 + c * 0.6)); q.rotation.z = t * 3 + i; }
      });
    };
  },
};

// ---------------- Plant Woman: plants, green. Two leaves and a pink flower grow from her head.
const leafGeo = () => geo('leaf', () => { // 1 long (along +x from 0), 2 wide, 1 thick
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.45, -1.05, 1, 0); sh.quadraticCurveTo(0.45, 1.05, 0, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.05, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -0.25); return g;
});
/** A leaf lying flat, growing along +x from its stalk: len long, wid half as wide, with its rib. */
function leafOf(len, wid, col, rib, thick = 0.7, roll = 0) {
  const g = k.grp({ rot: [roll, 0, 0] }, mesh(leafGeo(), col, { rough: 0.5, s: [len, wid, thick], rot: [-Math.PI / 2, 0, 0] }));
  if (rib) for (const up of [-1, 1]) g.add(k.cap(0.2, len * 0.66, rib, { rough: 0.5, rot: [0, 0, Math.PI / 2], at: [len * 0.47, up * thick * 0.5, 0], shadow: false }));
  return k.bake(k.grp({}, g));
}
HERO.plant = {
  dress(p, d, m) {
    lashes(p);
    const G = '#62d95e', GD = '#157a2c';
    const leaf = (turn, z) => { const tilt = leafOf(6.9, 2.5, G, GD, 0.8, 0.95), g = k.grp({ at: [0, -0.5, z], rot: [0, turn, 0] }, tilt); p.top.add(g); return tilt; };
    const front = leaf(-Math.PI / 2, 0.3), backLeaf = leaf(Math.PI / 2, -0.3);
    const petals = k.grp();
    for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5; petals.add(k.ball(1.25, '#ff7ab8', { rough: 0.5, seg: 12, s: [0.62, 1, 1], at: [0, Math.cos(a) * 1.5, Math.sin(a) * 1.5] })); }
    petals.add(k.ball(1.08, '#ffe14d', { rough: 0.4, seg: 12, s: [1.3, 1, 1] }));
    const flower = k.grp({ at: [0, 3.3, 0] }, k.bake(petals)), sprout = k.grp({}, k.cyl(0.42, 0.55, 3.6, '#2aa33e', { seg: 8, rough: 0.5, at: [0, 1.2, 0] }), flower);
    p.top.add(sprout);
    let spin = 0;
    return (s, dt) => {
      const t = m.t, c = m.cast, w = Math.sin(t * 2.4);
      front.rotation.z = clamp(0.5 + w * 0.07 + m.run * 0.3 + m.up * -0.35 + c * 0.35, -0.25, 1.25); // the wind lifts the front leaf and flattens the back one
      backLeaf.rotation.z = clamp(0.5 + Math.sin(t * 2.4 + 1.1) * 0.07 - m.run * 0.32 + m.up * -0.35 + c * 0.35, -0.25, 1.25);
      sprout.rotation.x = -clamp(m.run * 0.3 - m.up * 0.12, -0.2, 0.45) + Math.sin(t * 1.9) * 0.05; sprout.rotation.z = Math.sin(t * 1.3) * 0.05; sprout.rotation.y = Math.sin(t * 0.8) * 0.55; // (the flower looks about)
      spin = c > 0.02 ? spin + dt * c * 14 : ease(spin, Math.round(spin / TAU) * TAU, 8, dt);
      flower.rotation.x = Math.sin(t * 1.6) * 0.35 + spin; flower.scale.setScalar(1 + c * 0.5 + 0.03 * w);
    };
  },
};

// ---------------- Polly: rainbow all over, no ears; sparkles twinkle above her. She turns into animals.
const STRIPES = new Map();
/** A material of bands of colour, the first at the top of the "v" of a shape (see uvBy). */
function stripeMat(cols) {
  const key = cols.join();
  if (STRIPES.has(key)) return STRIPES.get(key);
  let m;
  if (typeof document === 'undefined') m = k.mat(cols[0], { rough: 0.46 });
  else {
    const cv = document.createElement('canvas'), n = cols.length, px = 32; cv.width = 4; cv.height = n * px;
    const c = cv.getContext('2d'); cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * px, 4, px); });
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
    m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.46, metalness: 0 });
  }
  STRIPES.set(key, m);
  return m;
}
/** Paint a shape with bands by where each point is: v = 0 at `lo`, 1 at `hi` along the axis (0 x, 1 y, 2 z). */
function uvBy(g, axis, lo, hi) {
  const q = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < q.count; i++) uv.setXY(i, 0.5, clamp(((axis === 0 ? q.getX(i) : axis === 1 ? q.getY(i) : q.getZ(i)) - lo) / (hi - lo), 0.004, 0.996));
  uv.needsUpdate = true;
  return g;
}
/** Give a part of the figure the bands: its shape is copied (the kit shares shapes between heroes). */
function band(part, name, cols, lo, hi) { part.geometry = geo(name, () => uvBy(part.geometry.clone(), 1, lo, hi)); part.material = stripeMat(cols); }
HERO.polly = {
  spec: () => ({ mats: { head: stripeMat(RAINBOW), suit: stripeMat(RAINBOW) } }),
  dress(p, d, m) {
    lashes(p);
    band(p.headMesh, 'pollyHead', RAINBOW, -5.4, 5.4); band(p.torso, 'pollyBody', RAINBOW, -2.0, 3.5);
    const ARM = [RAINBOW[0], RAINBOW[0], RAINBOW[1], RAINBOW[2]], LEG = [RAINBOW[3], RAINBOW[4], RAINBOW[5]];
    for (const [arm, fore, leg] of [[p.armL, p.foreL, p.legL], [p.armR, p.foreR, p.legR]]) { // red at the shoulder to yellow at the wrist; green at the hip to purple at the boot
      band(arm.children[0], 'pollyArm', ARM, -4.75, 2.2); band(fore.children[0], 'pollyFore', ARM, -2.05, 4.9); band(leg.children[0], 'pollyLeg', LEG, -1.0, 2.6);
    }
    const sp = [twinkle(2.2, '#ffffff', { glowColor: '#eadcff', at: [-1.6, 3.5, -3.4] }), twinkle(2.0, '#ffffff', { glowColor: '#eadcff', at: [1.8, 3.5, 3.6] }), twinkle(1.25, '#fff3a0', { glowColor: '#ffd84d', at: [3.6, 2.6, -2.6] }), twinkle(1.15, '#fff3a0', { glowColor: '#ffd84d', at: [-3.8, 2.9, 2.4] })];
    const ring = k.grp({}, ...sp); p.top.add(ring);
    let spin = 0;
    return (s, dt) => {
      const t = m.t, c = m.cast;
      spin += dt * (0.5 + c * 12); ring.rotation.y = spin; ring.position.y = Math.sin(t * 2) * 0.3 + c * 0.6;
      sp.forEach((q, i) => { const on = Math.max(0, Math.sin(t * 3.1 + i * Math.PI + (i > 1 ? 1.5 : 0))) ** 0.6; q.scale.setScalar((i < 2 ? 2.9 : 1.7) * Math.max(on, c, 0.25) * (1 + c * 0.35)); q.rotation.z = t * 1.5 + i; q.rotation.y = -spin; });
    };
  },
};

// ---------------- Gust: purple, with a RED MASK. A red scarf blows behind him and a curl of wind sits over his head.
const maskGeo = () => geo('mask', () => { // a band round the head: the head's own shape, a little bigger, cut off above and below
  const g = k.box(14.56, 11.36, 12.16, '#ffffff', { r: 4.48 }).geometry.clone(), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) q.setY(i, clamp(q.getY(i), -1.5, 2.9));
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  const out = mergeVertices(g, 0.01); out.computeVertexNormals(); return out;
});
const curlGeo = (name, pts, r) => geo(name, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2]))), pts.length * 4, r, 7, false));
HERO.gust = {
  dress(p, d, m) {
    const red = d.mask, wind = { rough: 0.4, glow: 0.45, glowColor: '#a678ff' }, WIND = '#e2d4ff';
    p.head.children.filter((q) => q.isMesh && q !== p.headMesh && q !== p.mouth).forEach((q) => p.head.remove(q)); // no rosy cheeks under a mask
    p.head.add(mesh(maskGeo(), red, { rough: 0.5, at: [0, 5.4, 0] }));
    p.mouth.position.y -= 1.0;
    p.eyes.forEach((e) => { // white eyes look out of the mask
      e.position.z += 0.3; e.position.y += 0.1;
      e.children[0].material = k.mat('#ffffff', { rough: 0.25 }); e.children[1].material = k.mat(p.colors.ink, { rough: 0.25 }); e.children[1].scale.set(1.75, 1.95, 0.9); e.children[1].position.set(0.12, -0.1, 0.4);
      e.add(k.ball(0.26, '#ffffff', { rough: 0.2, glow: 0.4, seg: 8, at: [0.42, 0.42, 0.82], shadow: false }));
    });
    // the scarf: round his neck, and two tails that fly
    const tw = 8.6, td = 5.8;
    p.upper.add(k.box(tw + 0.9, 2.1, td + 0.5, red, { rough: 0.55, r: 1.0, at: [0, 6.25, -0.15] }), k.ball(1.25, red, { rough: 0.55, seg: 12, at: [0, 6.2, -3.1] }));
    const tail = (col, x, y, droop) => {
      const js = [];
      let parent = p.upper;
      for (let i = 0; i < 3; i++) { const j = k.grp({ at: i ? [0, 0, -2.5] : [x, y, -3.3] }, k.box(0.55, 2.3 - i * 0.3, 3.0, col, { rough: 0.55, r: 0.26, at: [0, 0, -1.3] })); parent.add(j); parent = j; js.push(j); }
      return { js, droop, a: 0 };
    };
    const tails = [tail(red, 0.6, 6.7, 0), tail('#b81a24', -0.6, 5.7, 0.2)];
    // the curl of wind
    const C = [[0, 1.0, -5.6], [0, 1.0, -2.0], [0, 1.0, 1.9]];
    for (let a = 70; a >= -260; a -= 22) { const u = (90 - a) / 350, r = 2.3 - u * 1.45; C.push([u * 1.5, 3.3 - r * Math.sin(a * RAD), 2.1 + r * Math.cos(a * RAD)]); }
    const end = C[C.length - 1];
    const curl = k.grp({}, mesh(curlGeo('curl', C, 0.52), WIND, wind), k.ball(0.52, WIND, { ...wind, seg: 8, at: C[0] }), k.ball(0.52, WIND, { ...wind, seg: 8, at: end }));
    const P2 = [[-1.9, 3.9, -6.0], [-1.9, 3.9, -2.6], [-1.9, 4.8, -1.5]];
    const puff = k.grp({}, mesh(curlGeo('puff', P2, 0.4), WIND, wind), k.ball(0.4, WIND, { ...wind, seg: 8, at: P2[0] }), k.ball(0.4, WIND, { ...wind, seg: 8, at: P2[2] }));
    const windG = k.grp({}, k.bake(curl), k.bake(puff)); p.top.add(windG);
    let spin = 0;
    return (s, dt) => {
      const t = m.t, c = m.cast;
      for (const T of tails) {
        T.a = ease(T.a, clamp(-0.16 - T.droop + m.run * 0.3 - m.up * 0.55, -1.1, 0.7), 7, dt);
        T.js.forEach((j, i) => { j.rotation.x = (i ? T.a * 0.35 : T.a) + Math.sin(t * 5.1 - i * 0.9 + T.droop * 25) * 0.06 * (i + 1); j.rotation.y = Math.sin(t * (8 + m.run * 3) - i * 1.2 + T.droop * 45) * (0.1 + i * 0.12) * (0.7 + m.run * 0.5); });
      }
      spin = c > 0.02 ? spin + dt * c * 16 : ease(spin, Math.round(spin / TAU) * TAU, 8, dt); // he whips the wind round when he uses it
      windG.rotation.y = spin + Math.sin(t * 1.4) * 0.1; windG.position.y = Math.sin(t * 2.6) * 0.3 + c * 0.5; windG.scale.setScalar(1 + c * 0.3);
      windG.children[0].rotation.x = Math.sin(t * 2.1) * 0.06 - m.run * 0.08; windG.children[1].position.z = Math.sin(t * 2.6 + 1) * 0.8;
    };
  },
};

// ---------------- Icy: ice, light blue. A crown of ice crystals; frost sparkles round it.
const crystalGeo = () => geo('crystal', () => new THREE.LatheGeometry([[0.001, 0], [0.74, 0], [1, 0.5], [0.001, 1]].map((q) => new THREE.Vector2(q[0], q[1])), 6));
HERO.icy = {
  dress(p, d, m) {
    const S = surface(14, 10.8, 11.6), ice = { rough: 0.1, metal: 0.12, flat: true }, crown = k.grp();
    const spike = (x, z, h, r, lean, y) => { const n = Math.hypot(x, z) || 1; crown.add(mesh(crystalGeo(), '#c9eeff', { ...ice, at: [x, y, z], s: [r, h, r], rot: [(z / n) * lean, 0, (-x / n) * lean] })); };
    spike(0, -0.2, 7.0, 2.0, 0, -1.4);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.63; spike(Math.sin(a) * 3.7, Math.cos(a) * 2.7 - 0.2, 5.6, 1.7, 0.4, -1.7); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; spike(Math.sin(a) * 5.7, Math.cos(a) * 4.3, 3.9, 1.35, 0.62, -2.3); }
    k.bake(crown); p.top.add(crown);
    const frost = k.grp();
    for (const sx of [-1, 1]) for (const [z, y, r] of [[-1.3, 4.3, 0.95], [1.5, 7.0, 0.8]]) frost.add(mesh(twinkleGeo(), '#ffffff', { rough: 0.3, at: S.side(sx, z, y), rot: [0, Math.PI / 2, 0], s: [r, r, 0.25], shadow: false }));
    frost.add(mesh(twinkleGeo(), '#ffffff', { rough: 0.3, at: S.back(2.2, 5.6), s: [0.9, 0.9, 0.25], shadow: false }));
    p.head.add(k.bake(frost));
    const sp = [twinkle(1.4, '#ffffff', { glowColor: '#bfe8ff', at: [1.5, 3.4, -6.6] }), twinkle(1.2, '#ffffff', { glowColor: '#bfe8ff', at: [-2.0, 2.6, 6.4] }), twinkle(1.1, '#ffffff', { glowColor: '#bfe8ff', at: [6.6, 3.8, 0.8] }), twinkle(1.1, '#ffffff', { glowColor: '#bfe8ff', at: [-6.6, 4.2, -1.0] })];
    p.top.add(...sp);
    return () => {
      const t = m.t, c = m.cast;
      crown.scale.set(1 + c * 0.16, 1 + c * 0.38, 1 + c * 0.16);
      sp.forEach((q, i) => { const on = Math.max(0, Math.sin(t * 2.7 + i * 1.9)) ** 0.7; q.scale.setScalar((1.4 - i * 0.08) * Math.max(on, c * (0.8 + 0.2 * Math.sin(t * 30 + i)))); q.rotation.z = t * 1.2 + i; });
    };
  },
};

// ---------------- Shine: light, yellow. She glows, with a halo over her head and rays of light all round it.
const UP = new THREE.Vector3(0, 1, 0), DIR = new THREE.Vector3();
HERO.shine = {
  spec: (d) => { const glowing = k.mat(d.main, { rough: 0.46, glow: 0.2, glowColor: '#ffd21f' }); return { mats: { head: glowing, suit: glowing } }; },
  dress(p, d, m) {
    const ray = { rough: 0.4, glow: 0.7, glowColor: '#ffe14d' }, sets = [k.grp(), k.grp()];
    const out = (dir) => { for (let t = 4; t < 10; t += 0.1) { const x = Math.max(Math.abs(dir.x * t) - 2.8, 0), y = Math.max(Math.abs(dir.y * t) - 1.2, 0), z = Math.max(Math.abs(dir.z * t) - 1.6, 0); if (Math.hypot(x, y, z) > 4.2) return t; } return 10; }; // where a line from the middle leaves the head
    const beam = (az, el, set) => { // a ray of light floating round the head: az round from the front, el up from level
      DIR.set(Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), Math.cos(az * RAD) * Math.cos(el * RAD));
      const len = set ? 4.3 : 5.8, c = k.cone(1.2, len, '#fff6b0', { ...ray, seg: 10 });
      c.quaternion.setFromUnitVectors(UP, DIR); c.position.copy(DIR).multiplyScalar(out(DIR) - 1.1 + len / 2);
      sets[set].add(c);
    };
    beam(0, 90, 1);
    for (let i = 0; i < 5; i++) beam(36 + i * 72, 48, i % 2);
    [62, 100, 140, 180, 220, 260, 298].forEach((az, i) => beam(az, 10, (i + 1) % 2));
    const rays = k.grp({ at: [0, 5.4, 0] }, k.bake(sets[0]), k.bake(sets[1])); p.head.add(rays);
    const halo = k.grp({ at: [0, 2.7, 0] }, k.torus(4.6, 0.62, '#ffe94d', { rough: 0.3, glow: 0.55, glowColor: '#ffd21f', rot: [Math.PI / 2, 0, 0] }));
    const sp = [twinkle(1.2, '#ffffff', { glowColor: '#fff3a0', at: [4.6, 4.0, 2.0] }), twinkle(1.0, '#ffffff', { glowColor: '#fff3a0', at: [-4.4, 3.6, -2.4] })];
    const lamp = k.lamp('#fff0a0', 0, 90, { at: [0, 2, 3] });
    p.top.add(halo, lamp, ...sp);
    return () => {
      const t = m.t, c = m.cast, w = Math.sin(t * 3.2) * 0.09, big = 1 + c * 0.38;
      sets[0].scale.setScalar(big * (1 + w)); sets[1].scale.setScalar(big * (1 - w)); // the long rays and the short ones swap, as in the drawing
      rays.rotation.y = Math.sin(t * 0.9) * 0.12;
      halo.position.y = 2.7 + Math.sin(t * 2.2) * 0.3 + c * 0.8; halo.rotation.x = Math.sin(t * 1.6) * 0.08 - clamp(m.run * 0.2, 0, 0.3); halo.rotation.z = Math.cos(t * 1.3) * 0.07; halo.scale.setScalar(1 + c * 0.3);
      sp.forEach((q, i) => { const on = Math.max(0, Math.sin(t * 3 + i * Math.PI)) ** 0.7; q.scale.setScalar((i ? 1.0 : 1.2) * Math.max(on, c)); q.rotation.z = t + i; });
      lamp.userData.lamp.strength = c * 1.2;
    };
  },
};

// ---------------- Boulder: earth, brown, bigger and heavier than the others. Grey rocks on his head and his shoulders.
const rockGeo = (seed) => geo('rock' + seed, () => {
  const g = new THREE.DodecahedronGeometry(1, 0), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), f = 1 + 0.2 * Math.sin(x * 5.1 + seed * 1.7) * Math.cos(y * 4.3 + z * 3.7 + seed); q.setXYZ(i, x * f, y * f, z * f); }
  g.computeVertexNormals(); return g;
});
const ROCK = '#9aa0a8';
const rock = (seed, s, at, rot = [0, 0, 0], col = ROCK) => mesh(rockGeo(seed), col, { rough: 0.9, flat: true, at, s, rot });
HERO.boulder = {
  spec: () => ({ bulk: 1.2, headSize: [14.8, 11.2, 12.2] }),
  dress(p, d, m, fig) {
    const S = surface(14.8, 11.2, 12.2), crack = mix(d.main, d.dark, 0.6), marks = k.grp();
    const line = (pts) => marks.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2])), false, 'catmullrom', 0.1), 10, 0.2, 5), crack, { rough: 0.8, shadow: false }));
    line([S.front(3.4, 10.0), S.front(4.3, 9.0), S.front(3.7, 8.2), S.front(4.5, 7.3)]);
    line([S.front(-5.6, 3.6), S.front(-4.8, 2.6), S.front(-5.2, 1.7)]);
    for (const sx of [-1, 1]) { line([S.side(sx, -3.6, 3.4), S.side(sx, -2.8, 2.4), S.side(sx, -3.1, 1.4)]); line([S.side(sx, 3.2, 9.4), S.side(sx, 2.4, 8.4)]); }
    line([S.back(-2.0, 8.6), S.back(-1.0, 7.4), S.back(-1.8, 6.4)]);
    p.head.add(k.bake(marks));
    const lumps = k.grp({}, rock(2, [4.2, 3.1, 3.6], [1.3, 1.1, 1.2], [0.2, 0.5, 0.1]), rock(5, [3.1, 2.4, 2.9], [-3.0, 0.5, -1.9], [0.1, 1.3, -0.2]), rock(7, [2.0, 1.6, 2.0], [3.4, 0.2, -3.0], [0.4, 0.2, 0.3]), rock(3, [1.5, 1.2, 1.5], [-4.0, 0.0, 2.6], [0.2, 2.2, 0.1]));
    k.bake(lumps); p.top.add(lumps);
    const tw = 8.6 * 1.2;
    const pads = [-1, 1].map((sx) => { const g = k.grp({ at: [sx * (tw / 2 + 1.7), 6.3, 0] }, rock(sx < 0 ? 5 : 2, [2.6, 2.0, 2.8], [0, 0, 0], [0.3, sx * 0.8, sx * -0.25])); p.upper.add(g); return g; });
    let hop = 0, vel = 0, was = 0;
    return (s, dt) => {
      const t = m.t, c = m.cast;
      // the rocks are loose: they jump when he lands and rattle when he uses his power
      if (fig.f.squash > was + 0.3) vel = 13;
      was = fig.f.squash;
      vel -= 60 * dt; hop += vel * dt; if (hop < 0) { hop = 0; vel = 0; }
      const lift = hop + c * (1.1 + 0.25 * Math.sin(t * 38));
      lumps.position.y = lift; lumps.rotation.y = c * Math.sin(t * 31) * 0.08; lumps.rotation.z = c * Math.sin(t * 27) * 0.05;
      pads.forEach((g, i) => { g.position.y = 6.3 + hop * 0.4 + c * (0.4 + 0.2 * Math.sin(t * 35 + i * 2)); g.rotation.z = c * Math.sin(t * 29 + i) * 0.1; });
    };
  },
};

// ---------------------------------------------------------------- things several heroes share
/** Where the skin of a head is: a box hw x hh x hd with round corners, standing on y = 0. front(x, y), back(x, y), side(-1 or 1, z, y), top(x, z). */
function surface(hw, hh, hd, r = Math.min(4.2, hh / 2 - 0.2)) {
  const f = (a, b, c, x, y) => { const dx = Math.max(Math.abs(x) - (a - r), 0), dy = Math.max(Math.abs(y) - (b - r), 0); return c - r + Math.sqrt(Math.max(0, r * r - dx * dx - dy * dy)); };
  return {
    front: (x, y) => [x, y, f(hw / 2, hh / 2, hd / 2, x, y - hh / 2)],
    back: (x, y) => [x, y, -f(hw / 2, hh / 2, hd / 2, x, y - hh / 2)],
    side: (sx, z, y) => [sx * f(hd / 2, hh / 2, hw / 2, z, y - hh / 2), y, z],
    top: (x, z) => [x, hh / 2 + f(hw / 2, hd / 2, hh / 2, x, z), z],
  };
}
/** Eyelashes for the girls: two little flicks at the outer corner of each eye (they blink with it). */
function lashes(p) {
  const ink = p.colors.ink;
  p.eyes.forEach((e, i) => {
    const sx = i ? 1 : -1;
    e.add(k.bake(k.grp({}, k.cap(0.17, 0.8, ink, { rough: 0.3, at: [sx * 1.0, 1.35, 0.2], rot: [0, 0, -sx * 0.75], shadow: false }), k.cap(0.16, 0.7, ink, { rough: 0.3, at: [sx * 1.4, 0.75, 0.1], rot: [0, 0, -sx * 1.2], shadow: false }))));
  });
}

function makeHero(id) {
  const d = HEROES[id], h = HERO[id] || {}, m = motion();
  let anim = null;
  const spec = { main: d.main, shade: d.shade, dark: d.dark, light: d.light, emblem: d.emblem, ...(h.spec ? h.spec(d) : {}) };
  if (GLOVE[id]) spec.glove = GLOVE[id];
  if (BOOT[id]) spec.boot = BOOT[id];
  if (BUCKLE[id]) spec.buckle = BUCKLE[id];
  spec.anim = (parts, s, dt, f) => { m.step(s, dt, f); if (anim) anim(s, dt, f); };
  const fig = figure(spec);
  if (h.dress) anim = h.dress(fig.parts, d, m, fig);
  fig.update({ act: 'idle', t: 0 }, 1);
  return fig;
}

// ---------------------------------------------------------------- Polly's animal shapes (rainbow, so you can tell it is her)
// Built like the figures: facing +z. Their bands run from the nose (red) to the tail (purple), as in the drawings.
const PLINE = '#3a1a5a', TOY = { rough: 0.46 };
const M4 = new THREE.Matrix4(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), Q4 = new THREE.Quaternion(), E3 = new THREE.Euler();
/** Several shapes joined into one: [geometry, [x, y, z], scale (a number or [x, y, z]), [rx, ry, rz]] each. */
function lump(list) {
  const gs = list.map(([g, at, sc = 1, rot = [0, 0, 0]]) => {
    const q = g.index ? g.toNonIndexed() : g.clone();
    M4.compose(V3.set(at[0], at[1], at[2]), Q4.setFromEuler(E3.set(rot[0], rot[1], rot[2])), typeof sc === 'number' ? S3.set(sc, sc, sc) : S3.set(sc[0], sc[1], sc[2]));
    q.applyMatrix4(M4);
    for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n);
    return q;
  });
  const out = mergeGeometries(gs); gs.forEach((q) => q.dispose()); return out;
}
const sphere = () => geo('sph', () => new THREE.SphereGeometry(1, 20, 14));
const rbox = (w, h, d, r) => k.box(w, h, d, '#ffffff', { r }).geometry;
const pill = (r, len) => k.cap(r, len, '#ffffff').geometry;
/** An eye on a round head: white, a dark middle and a glint, looking out along (nx, ny, nz). */
function eyeOn(at, n, r, iris = '#1b1b33') {
  const g = k.grp({ at }, k.ball(r, '#ffffff', { rough: 0.25, seg: 14, s: [1, 1.12, 0.5] }), k.ball(r * 0.62, iris, { rough: 0.25, seg: 12, s: [1, 1.1, 0.5], at: [0, 0, r * 0.3] }), k.ball(r * 0.22, '#ffffff', { rough: 0.2, glow: 0.4, seg: 8, at: [-r * 0.2, r * 0.3, r * 0.6], shadow: false }));
  g.quaternion.setFromUnitVectors(V3.set(0, 0, 1), S3.set(n[0], n[1], n[2]).normalize());
  return g;
}
/** Four legs that step in pairs, with white paws. Returns the joints [back left, back right, front left, front right]. */
function fourLegs(root, x, zs, top, r, len, cols) {
  const legs = [];
  zs.forEach((z, i) => [-1, 1].forEach((sx) => {
    const j = k.grp({ at: [sx * x, top, z] }, k.cap(r, len, cols[i], { ...TOY, at: [0, -(len / 2 + r) + 0.6, 0] }), k.ball(r + 0.5, '#ffffff', { ...TOY, seg: 14, s: [1, 0.62, 1.2], at: [0, -(len + r * 2) + 0.9, 0.45] }));
    root.add(j); legs.push(j);
  }));
  return legs;
}
/** The walk of a four-legged animal: runs when it moves, stands when it does not. Returns how much it is running (0..1) and the step. */
function trot(st, legs, s, dt, reach) {
  const go = Math.abs(s.vx || 0) > 12;
  st.a = ease(st.a, go ? 1 : 0, 10, dt);
  if (go) st.ph += dt * clamp(Math.abs(s.vx), 50, 220) * 0.19;
  const w = Math.sin(st.ph) * reach * st.a;
  legs[0].rotation.x = w; legs[3].rotation.x = w; legs[1].rotation.x = -w; legs[2].rotation.x = -w;
  return st;
}

function makeBird() {
  const root = k.grp(), body = k.grp({ at: [0, 0, 0] }); root.add(body);
  const still = k.grp();
  still.add(mesh(geo('birdBody', () => uvBy(lump([[sphere(), [0, 8.4, 0.2], [3.9, 4.3, 6.2]]]), 2, -6.5, 8.5)), '#ffffff', { mat: stripeMat(RAINBOW.slice(0, 5)) }),
    k.ball(1, '#fff0c4', { ...TOY, s: [3.25, 1.8, 4.3], at: [0, 5.3, 0.9] }), // her pale tummy
    k.ball(3.7, RAINBOW[0], { ...TOY, at: [0, 12, 6] }), k.ball(1, RAINBOW[1], { ...TOY, s: [3.5, 1.35, 3.1], at: [0, 9.8, 5.9] }),
    k.cone(1.5, 3.3, '#ffb02e', { rough: 0.4, seg: 12, rot: [Math.PI / 2, 0, 0], at: [0, 11.3, 10.3] }),
    eyeOn([-2.95, 12.8, 8.1], [-0.8, 0.2, 0.57], 1.2), eyeOn([2.95, 12.8, 8.1], [0.8, 0.2, 0.57], 1.2));
  [[RAINBOW[2], -0.5, 3.7, 4.9], [RAINBOW[1], 0.05, 4.7, 5.7], [RAINBOW[0], 0.55, 3.9, 6.5]].forEach(([col, lean, len, z]) => still.add(mesh(dropGeo(), col, { ...TOY, s: [0.85, len, 0.5], rot: [lean, 0, 0], at: [0, 14.9, z] }))); // the crest
  body.add(k.bake(still));
  // the tail: three feathers, one above the other
  const tail = k.grp({ at: [0, 8.7, -4.4] });
  [[RAINBOW[5], 0.4, 7.2, 0.5], [RAINBOW[4], 0.0, 7.7, 0], [RAINBOW[3], -0.42, 7.0, -0.5]].forEach(([col, up, len, x]) => tail.add(mesh(dropGeo(), col, { ...TOY, s: [1.35, len, 0.95], rot: [-Math.PI / 2 + up, 0, 0], at: [x, 0, 0] })));
  body.add(tail);
  // the wings: three feathers each, spread like a fan
  const wings = [-1, 1].map((sx) => {
    const w = k.grp();
    [[RAINBOW[5], 64, 8.6, 0], [RAINBOW[4], 42, 8.2, 0.25], [RAINBOW[3], 18, 6.6, 0.5]].forEach(([col, back, len, y]) => w.add(k.grp({ rot: [0, sx > 0 ? back * RAD : Math.PI - back * RAD, 0], at: [0, y, 0] }, mesh(leafGeo(), col, { ...TOY, s: [len, 2.3, 0.9], rot: [-Math.PI / 2, 0, 0] }))));
    const j = k.grp({ at: [sx * 2.9, 9.8, 0.4] }, k.bake(w)); body.add(j); return j;
  });
  return {
    root,
    update(s, dt) {
      const t = s.t || 0, f = Math.sin(t * 19), up = clamp((s.vy || 0) / 500, -0.3, 0.35);
      wings[0].rotation.z = -(0.3 + f * 1.0); wings[1].rotation.z = 0.3 + f * 1.0;
      body.position.y = -f * 0.4 + Math.sin(t * 2.3) * 0.35; body.rotation.x = ease(body.rotation.x, up + 0.05, 8, dt);
      tail.rotation.x = Math.cos(t * 19) * 0.12 - up * 0.5;
    },
  };
}

function makeDog() {
  const root = k.grp(), body = k.grp(); root.add(body);
  const still = k.grp();
  still.add(mesh(geo('dogBody', () => uvBy(lump([[rbox(7.8, 8.8, 16.6, 3.7), [0, 9.8, -1.5]], [sphere(), [0, 13.7, 7.2], [4.4, 4.2, 4.5]], [rbox(4.9, 4.3, 6.2, 1.9), [0, 11.0, 10.5]]]), 2, -12.5, 13)), '#ffffff', { mat: stripeMat(RAINBOW) }),
    k.ball(1, '#2a1a3a', { rough: 0.25, seg: 12, s: [1.15, 0.85, 0.85], at: [0, 12.7, 13.5] }),
    k.torus(1.05, 0.2, PLINE, { arc: Math.PI * 0.7, rough: 0.4, rot: [0, 0, -Math.PI / 2 - Math.PI * 0.35], at: [0, 11.3, 13.5], shadow: false }),
    eyeOn([-3.63, 14.6, 9.6], [-0.83, 0.2, 0.52], 1.25), eyeOn([3.63, 14.6, 9.6], [0.83, 0.2, 0.52], 1.25));
  body.add(k.bake(still));
  const ears = [-1, 1].map((sx) => { const j = k.grp({ at: [sx * 3.7, 16.4, 5.8] }, k.ball(1, RAINBOW[5], { ...TOY, s: [0.8, 3.5, 1.9], at: [sx * 0.7, -2.8, 0], rot: [0, 0, sx * 0.14] })); body.add(j); return j; });
  const tail = k.grp({ at: [0, 11.8, -9.2] }, k.cap(1.1, 4.6, RAINBOW[5], { ...TOY, at: [0, 2.6, -1.0], rot: [-0.38, 0, 0] })); body.add(tail);
  const legs = fourLegs(root, 2.4, [-6.4, 2.4], 7.6, 1.5, 3.9, [RAINBOW[4], RAINBOW[2]]), st = { a: 0, ph: 0 };
  return {
    root,
    update(s, dt) {
      const t = s.t || 0;
      trot(st, legs, s, dt, 0.62);
      body.position.y = st.a * Math.abs(Math.cos(st.ph)) * 0.55 + (1 - st.a) * Math.sin(t * 2.4) * 0.12; body.rotation.x = st.a * Math.sin(st.ph * 2) * 0.03;
      tail.rotation.z = Math.sin(t * 15) * 0.5; tail.rotation.x = -st.a * 0.35; // she wags it
      const flop = st.a * (0.45 + 0.2 * Math.sin(st.ph * 2)) + clamp((s.vy || 0) / 300, -0.3, 0.8);
      ears[0].rotation.z = -flop - 0.04 * Math.sin(t * 2); ears[1].rotation.z = flop + 0.04 * Math.sin(t * 2); ears[0].rotation.x = ears[1].rotation.x = -st.a * 0.3;
    },
  };
}

function makeCat() {
  const root = k.grp(), body = k.grp(); root.add(body);
  const still = k.grp(), ink = { rough: 0.4, shadow: false };
  still.add(mesh(geo('catBody', () => uvBy(lump([[rbox(6.6, 7.0, 14.4, 3.2), [0, 8.1, -1.2]], [sphere(), [0, 12.3, 6.4], [4.6, 4.0, 4.3]],
    [new THREE.ConeGeometry(1.9, 3.9, 12), [-2.8, 16.3, 6.1], [1, 1, 0.62], [0, 0, 0.26]], [new THREE.ConeGeometry(1.9, 3.9, 12), [2.8, 16.3, 6.1], [1, 1, 0.62], [0, 0, -0.26]]]), 2, -11, 11)), '#ffffff', { mat: stripeMat(RAINBOW) }),
    k.cone(1.15, 2.6, '#ffb0c8', { ...TOY, seg: 10, s: [1, 1, 0.5], rot: [0, 0, 0.26], at: [-2.75, 16.0, 6.75] }), k.cone(1.15, 2.6, '#ffb0c8', { ...TOY, seg: 10, s: [1, 1, 0.5], rot: [0, 0, -0.26], at: [2.75, 16.0, 6.75] }),
    eyeOn([-1.95, 12.8, 10.25], [-0.4, 0.13, 0.9], 1.3, '#176a26'), eyeOn([1.95, 12.8, 10.25], [0.4, 0.13, 0.9], 1.3, '#176a26'),
    k.ball(0.6, '#ff9ab0', { rough: 0.35, seg: 10, s: [1.25, 0.8, 0.7], at: [0, 11.25, 10.6] }),
    k.torus(0.5, 0.14, PLINE, { ...ink, arc: Math.PI, rot: [0, 0, Math.PI], at: [-0.5, 10.75, 10.45] }), k.torus(0.5, 0.14, PLINE, { ...ink, arc: Math.PI, rot: [0, 0, Math.PI], at: [0.5, 10.75, 10.45] }));
  for (const sx of [-1, 1]) for (const up of [-1, 1]) still.add(k.cap(0.11, 2.6, '#ffffff', { rough: 0.4, shadow: false, rot: [0, sx * -0.35, Math.PI / 2 + sx * up * 0.16], at: [sx * 4.3, 11.3 + up * 0.4, 8.6] })); // whiskers
  body.add(k.bake(still));
  const bend = (name, pts, r) => k.grp({}, mesh(curlGeo(name, pts, r), RAINBOW[5], TOY), k.ball(r, RAINBOW[5], { ...TOY, seg: 10, at: pts[0] }), k.ball(r, RAINBOW[5], { ...TOY, seg: 10, at: pts[pts.length - 1] }));
  const tip = k.grp({ at: [0, 4.6, -2.2] }, k.bake(bend('catTip', [[0, 0, 0], [0, 1.7, 0.05], [0, 3.2, 0.6], [0, 4.2, 1.6]], 0.92)));
  const tail = k.grp({ at: [0, 8.8, -7.4] }, k.bake(bend('catTail', [[0, -0.4, 0.6], [0, 1.2, -1.0], [0, 3.0, -1.9], [0, 4.6, -2.2]], 0.95)), tip); body.add(tail);
  const legs = fourLegs(root, 2.05, [-5.6, 1.8], 6.6, 1.25, 3.4, [RAINBOW[4], RAINBOW[2]]), st = { a: 0, ph: 0 };
  return {
    root,
    update(s, dt) {
      const t = s.t || 0;
      trot(st, legs, s, dt, 0.6);
      body.position.y = st.a * Math.abs(Math.cos(st.ph)) * 0.45 + (1 - st.a) * Math.sin(t * 2.1) * 0.1;
      tail.rotation.x = Math.sin(t * 1.8) * 0.12 - st.a * 0.45; tail.rotation.z = Math.sin(t * 1.3) * 0.16;
      tip.rotation.x = Math.sin(t * 1.8 - 1) * 0.3 - st.a * 0.3; // the tip of her tail curls
    },
  };
}

export const MODELS = {};
for (const id of HERO_ORDER) MODELS['hero_' + id] = { turn: 'yaw', make: () => makeHero(id) };
MODELS.pollybird = { turn: 'yaw', yaw: 1.3, make: makeBird };
MODELS.pollydog = { turn: 'yaw', yaw: 1.3, make: makeDog };
MODELS.pollycat = { turn: 'yaw', yaw: 1.3, make: makeCat };
