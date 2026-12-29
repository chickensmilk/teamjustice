// Scenery for THE GATHERING (gather.js), made with the kit: the ten universes in the sky, the camps (tents, banners,
// parked ships, portals), the mountain-sized sheet over Electro's surprise, the boarding ramp, the training dummy,
// and the way a whole crowd of still heroes is joined into a few meshes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const X = Math.PI / 2, TAU = Math.PI * 2;
const STONE = '#ebe5f4', STEEL = '#dfe4f0', GLASS = '#9fe8ff';

/** The ten universes of the crowd (the same order as the crowd's variants: variant / 6), their colour and the look of their camp. */
export const UNI = [
  { name: 'THE SUN', col: '#ffb81c', acc: '#fff3c0' },
  { name: 'THE SEA', col: '#2f8cff', acc: '#c0f6ff' },
  { name: 'THE FOREST', col: '#4fae3a', acc: '#ffe36a' },
  { name: 'THE CRYSTAL CAVES', col: '#a05cff', acc: '#e8d8ff' },
  { name: 'THE ROBOT WORLD', col: '#8a96a8', acc: '#3fe0ff' },
  { name: 'CANDY LAND', col: '#ff8ac0', acc: '#fff6f0' },
  { name: 'THE ANIMAL KINGDOM', col: '#c8843a', acc: '#fff0d8' },
  { name: 'THE KINGDOM OF KNIGHTS', col: '#d04444', acc: '#d8dde6' },
  { name: 'OUTER SPACE', col: '#3a4aa8', acc: '#ffe36a' },
  { name: 'THE CLOUDS', col: '#bfe4ff', acc: '#6ab8ff' },
];

/** A universe hanging in the sky like a great paper lantern (for b.far). */
export function lantern(k, col, R) {
  const g = k.grp(), lite = k.lighten(col, 0.5), dark = k.darken(col, 0.5);
  g.add(k.ball(R, col, { glow: 1.0, seg: 26, shadow: false, own: true }), k.ball(R * 1.17, lite, { opacity: 0.2, glow: 0.9, seg: 20, shadow: false, own: true }));
  for (let i = 0; i < 3; i++) g.add(k.torus(R * 1.012, R * 0.028, dark, { rot: [0, i * 1.047, 0], shadow: false, own: true }));
  for (const y of [-0.45, 0, 0.45]) { const r = Math.sqrt(1 - y * y) * R * 1.015; g.add(k.torus(r, R * 0.03, lite, { rot: [X, 0, 0], at: [0, y * R, 0], glow: 1.3, shadow: false, own: true })); }
  g.add(k.cyl(R * 0.3, R * 0.44, R * 0.17, dark, { at: [0, R * 1.0, 0], shadow: false, own: true }), k.cyl(R * 0.44, R * 0.28, R * 0.15, dark, { at: [0, -R * 1.0, 0], shadow: false, own: true }),
    k.cyl(R * 0.02, R * 0.02, R * 1.5, '#fff6e0', { at: [0, R * 1.85, 0], glow: 0.8, shadow: false, own: true }), k.cyl(R * 0.03, R * 0.03, R * 0.6, lite, { at: [0, -R * 1.37, 0], glow: 0.8, shadow: false, own: true }),
    k.cone(R * 0.13, R * 0.34, col, { at: [0, -R * 1.82, 0], rot: [Math.PI, 0, 0], glow: 1.2, seg: 8, shadow: false, own: true }));
  g.traverse((o) => { if (o.isMesh) o.material.fog = false; }); // (it hangs far beyond the fog)
  return g;
}

// ---------------------------------------------------------------- the camps
export function tent(k, col, big) {
  const r = big ? 56 : 44, h = big ? 80 : 60, lite = k.lighten(col, 0.55), dark = k.darken(col, 0.45), g = k.grp();
  g.add(k.cone(r, h, col, { at: [0, h / 2, 0], seg: 10, rough: 0.85 }), k.cyl(r * 1.02, r * 1.04, 5, lite, { at: [0, 2.5, 0], seg: 10 }), k.cone(r * 0.43, h * 0.43, lite, { at: [0, h * 0.795, 0], seg: 10, rough: 0.85 }),
    k.box(r * 0.5, h * 0.44, 3, dark, { at: [0, h * 0.2, r * 0.79], rot: [-Math.atan2(r, h), 0, 0], r: 1.2 }), k.cyl(0.9, 0.9, 18, STONE, { at: [0, h + 7, 0], seg: 6 }), k.ball(3.2, lite, { at: [0, h + 17, 0], glow: 1.7, seg: 8 }));
  return g;
}
export function banner(k, col, acc) {
  const g = k.grp(), lite = k.lighten(col, 0.5);
  g.add(k.cyl(1.6, 2.1, 100, STONE, { at: [0, 50, 0], seg: 6, metal: 0.3 }), k.ball(3.6, acc, { at: [0, 102, 0], glow: 1.8, seg: 8 }), k.box(28, 52, 1.6, col, { at: [16, 68, 0] }), k.box(28, 6, 2.2, lite, { at: [16, 91, 0] }),
    k.box(28, 4, 2.2, lite, { at: [16, 44, 0] }), k.ball(7, acc, { at: [16, 68, 1.3], s: [1, 1, 0.22], glow: 0.9, seg: 10 }), k.ball(7, acc, { at: [16, 68, -1.3], s: [1, 1, 0.22], glow: 0.9, seg: 10 }));
  return g;
}
/** A tall spire with a shining tip: you can see a camp from far away. */
export function pylon(k, col, acc) {
  const g = k.grp();
  g.add(k.cyl(5, 11, 150, STONE, { at: [0, 75, 0], seg: 6, rough: 0.7 }), k.cyl(12, 14, 8, '#cfc6e2', { at: [0, 4, 0], seg: 6 }), k.torus(9, 1.6, col, { at: [0, 110, 0], rot: [X, 0, 0], glow: 1.4 }),
    k.torus(11, 1.6, col, { at: [0, 60, 0], rot: [X, 0, 0], glow: 1.4 }), k.cone(9, 30, col, { at: [0, 168, 0], seg: 6, glow: 1.5 }), k.ball(5, acc, { at: [0, 190, 0], glow: 2.2, seg: 8, shadow: false }));
  return g;
}
export function rug(k, col) {
  const g = k.grp();
  g.add(k.cyl(118, 118, 1.2, k.mix(col, '#efe8f6', 0.62), { at: [0, 0.6, 0], seg: 28, rough: 0.9 }), k.torus(112, 2, col, { at: [0, 1.2, 0], rot: [X, 0, 0], glow: 0.7 }),
    k.cyl(10, 13, 8, '#cfc6e2', { at: [0, 4, 0], seg: 8 }), k.cone(8, 26, col, { at: [0, 21, 0], seg: 5, glow: 1.6 }), k.cone(8, 12, col, { at: [0, 8, 0], rot: [Math.PI, 0, 0], seg: 5, glow: 1.6 }));
  return g;
}
/** A parked spaceship in a camp's colour: 0 a fat rocket, 1 a saucer, 2 a dart. */
export function campShip(k, col, acc, kind) {
  const g = k.grp(), lite = k.lighten(col, 0.5), dark = k.darken(col, 0.45), M = { rough: 0.35, metal: 0.3 };
  if (kind === 0) {
    g.add(k.cap(22, 50, STEEL, { at: [0, 62, 0], ...M }), k.cone(22.4, 34, col, { at: [0, 113, 0], seg: 18 }), k.cyl(22.8, 22.8, 9, col, { at: [0, 52, 0] }), k.cyl(22.8, 22.8, 3, lite, { at: [0, 92, 0] }),
      k.ball(9, GLASS, { at: [0, 76, 19.5], s: [1, 1, 0.5], glow: 0.5, rough: 0.1 }), k.torus(9.6, 1.7, acc, { at: [0, 76, 21], ...M }), k.cyl(13, 18, 14, dark, { at: [0, 17, 0], metal: 0.5, rough: 0.4 }),
      k.ball(2.4, acc, { at: [0, 132, 0], glow: 2, seg: 8 }));
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; g.add(k.slab([[0, 0], [28, 0], [8, 46], [0, 54]], 3.4, col, { at: [Math.sin(a) * 18, 0, Math.cos(a) * 18], rot: [0, a - X, 0] })); }
  } else if (kind === 1) {
    g.add(k.lathe([[0, 0], [30, 2], [54, 11], [58, 15], [52, 19], [26, 26], [0, 28]], STEEL, { at: [0, 20, 0], ...M }), k.torus(56, 2.4, col, { at: [0, 35, 0], rot: [X, 0, 0] }),
      k.ball(22, GLASS, { at: [0, 44, 0], s: [1, 0.72, 1], glow: 0.45, rough: 0.1 }), k.torus(21, 1.8, acc, { at: [0, 45, 0], rot: [X, 0, 0], ...M }), k.cyl(10, 16, 6, dark, { at: [0, 19, 0], metal: 0.5 }));
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.add(k.ball(3, i % 2 ? acc : lite, { at: [Math.sin(a) * 44, 28.5, Math.cos(a) * 44], glow: 1.8, seg: 8, shadow: false })); }
    for (let i = 0; i < 3; i++) { const a = i * 2.094; g.add(k.cyl(1.6, 1.6, 24, STEEL, { at: [Math.sin(a) * 34, 11, Math.cos(a) * 34], rot: [Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35], seg: 6, metal: 0.5 }), k.cyl(5, 5, 1.6, dark, { at: [Math.sin(a) * 38, 0.8, Math.cos(a) * 38], seg: 8 })); }
  } else {
    g.add(k.cap(16, 74, STEEL, { at: [0, 30, 0], rot: [X, 0, 0], ...M }), k.cone(15, 36, col, { at: [0, 30, 66], rot: [X, 0, 0], seg: 16 }), k.box(118, 3.4, 34, col, { at: [0, 27, -16], r: 1.4 }), k.box(118, 3.6, 7, lite, { at: [0, 27.2, -2], r: 1.4 }),
      k.box(3.4, 30, 26, col, { at: [0, 52, -40], r: 1.4 }), k.ball(11, GLASS, { at: [0, 43, 22], s: [0.9, 0.7, 1.6], glow: 0.45, rough: 0.1 }), k.cyl(16.6, 16.6, 6, acc, { at: [0, 30, 40], rot: [X, 0, 0], ...M }));
    for (const s of [-1, 1]) g.add(k.cyl(7, 8, 22, dark, { at: [s * 22, 28, -50], rot: [X, 0, 0], metal: 0.5 }), k.cyl(5.4, 5.4, 1, acc, { at: [s * 22, 28, -61.4], rot: [X, 0, 0], glow: 1.8, shadow: false }),
      k.box(5, 14, 60, dark, { at: [s * 26, 7, 4], r: 2 }), k.ball(3, acc, { at: [s * 58, 29, -16], glow: 1.8, seg: 8, shadow: false }));
  }
  return g;
}
/** An empty landing pad (somebody borrowed the ship). */
export function landingPad(k, col) {
  const g = k.grp();
  g.add(k.cyl(74, 78, 4, '#cfc6e2', { at: [0, 2, 0], seg: 24 }), k.torus(62, 2.4, col, { at: [0, 4.2, 0], rot: [X, 0, 0], glow: 1.2 }), k.box(70, 0.8, 9, col, { at: [0, 4.3, 0], glow: 0.8 }), k.box(9, 0.8, 70, col, { at: [0, 4.3, 0], glow: 0.8 }));
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; g.add(k.cyl(2, 2.6, 12, STONE, { at: [Math.sin(a) * 76, 6, Math.cos(a) * 76], seg: 6 }), k.ball(3, col, { at: [Math.sin(a) * 76, 14, Math.cos(a) * 76], glow: 2, seg: 8, shadow: false })); }
  return g;
}
/** The frame of a portal, standing up and facing +z. R: how big the hole is. */
export function portalFrame(k, col, R = 44) {
  const g = k.grp();
  g.add(k.torus(R, 5.2, STONE, { at: [0, R + 6, 0], rough: 0.5 }), k.torus(R + 0.4, 2.2, col, { at: [0, R + 6, 3.6], glow: 1.5 }), k.torus(R + 0.4, 2.2, col, { at: [0, R + 6, -3.6], glow: 1.5 }), k.box(R * 1.6, 8, 30, '#cfc6e2', { at: [0, 4, 0], r: 2 }));
  for (const s of [-1, 1]) g.add(k.cone(7, 24, col, { at: [s * R * 0.9, 20, 0], seg: 5, glow: 0.9 }));
  return g;
}
/** The swirl inside a portal: turn it about z. */
export function portalDisc(k, col, R = 44, dull = false) {
  const g = k.grp(), c = dull ? '#8a8496' : col;
  g.add(k.cyl(R - 3, R - 3, 1.2, c, { rot: [X, 0, 0], glow: dull ? 0.1 : 1.4, opacity: dull ? 0.45 : 0.6, seg: 26, shadow: false }));
  if (!dull) for (let i = 0; i < 3; i++) for (const z of [-1.4, 1.4]) g.add(k.torus((R - 8) * (0.36 + i * 0.27), 1.7, '#ffffff', { arc: 2.3, rot: [0, 0, i * 2.2], at: [0, 0, z], glow: 2.2, shadow: false }));
  return g;
}
export function crystal(k, col, h = 60) {
  const g = k.grp(), r = h * 0.2;
  g.add(k.cone(r, h, col, { at: [0, h / 2, 0], seg: 5, glow: 0.8, rough: 0.2 }), k.cone(r * 0.6, h * 0.6, k.lighten(col, 0.3), { at: [r * 0.9, h * 0.28, r * 0.3], rot: [0, 0, -0.35], seg: 5, glow: 0.8, rough: 0.2 }),
    k.cone(r * 0.5, h * 0.45, col, { at: [-r * 0.8, h * 0.2, -r * 0.4], rot: [0.2, 0, 0.4], seg: 5, glow: 0.8, rough: 0.2 }));
  return g;
}
export function tuft(k, col, s = 1) {
  const g = k.grp();
  for (let i = 0; i < 3; i++) g.add(k.cone(2.3 * s, (9 + i * 3) * s, col, { at: [(i - 1) * 3.4 * s, (4.5 + i * 1.5) * s, (i % 2) * 2.4 * s], rot: [0, 0, (1 - i) * 0.22], seg: 4, glow: 1.0, shadow: false }));
  return g;
}
export function rock(k, col, s = 1) { return k.grp({}, k.ball(12 * s, col, { at: [0, 6 * s, 0], s: [1.2, 0.75, 1], seg: 7, flat: true, rough: 0.9 }), k.ball(7 * s, k.darken(col, 0.08), { at: [11 * s, 3 * s, 5 * s], seg: 6, flat: true, rough: 0.9 })); }
/** A gate of the race: two posts and a shining arch. */
export function arch(k, col) {
  const g = k.grp();
  for (const s of [-1, 1]) g.add(k.cyl(3, 4.2, 46, STONE, { at: [s * 36, 23, 0], seg: 8 }), k.ball(4, col, { at: [s * 36, 48, 0], glow: 1.8, seg: 8 }));
  g.add(k.torus(36, 3, col, { arc: Math.PI, at: [0, 46, 0], glow: 1.6 }));
  return g;
}
export function luckyStar(k) {
  const pts = []; for (let i = 0; i < 10; i++) { const a = i * TAU / 10, r = i % 2 ? 4.6 : 10.5; pts.push([Math.sin(a) * r, Math.cos(a) * r]); }
  return k.grp({}, k.slab(pts, 3.2, '#ffe14d', { glow: 1.9, bevel: 0.8 }), k.ball(2, '#ffffff', { at: [0, 0, 2], glow: 2.4, seg: 8, shadow: false }));
}
/** A light that says "somebody here needs help": a tall beam and a bobbing mark. */
export function beacon(k, col) {
  return k.grp({}, k.cyl(5, 5, 460, col, { at: [0, 290, 0], glow: 1.6, opacity: 0.28, seg: 8, shadow: false }), k.cone(7, 14, '#fff3a0', { at: [0, 56, 0], rot: [Math.PI, 0, 0], glow: 2.4, seg: 4, shadow: false }));
}
/** The training dummy: a stuffed sack on a spring, dressed up as an inkling. It wobbles when it is hit. */
export function dummy(k) {
  const root = k.grp(), body = k.grp(), INK = '#6a3fc0';
  root.add(k.cyl(10, 12, 3, '#8a6a4a', { at: [0, 1.5, 0], seg: 10 }), k.cyl(2.2, 2.2, 8, '#d8dde6', { at: [0, 6, 0], seg: 6, metal: 0.6, rough: 0.3 }), body);
  body.position.y = 9;
  body.add(k.cap(8.5, 9, '#e8c98a', { at: [0, 13, 0], rough: 0.95 }), k.torus(8.7, 1.2, '#c0563a', { at: [0, 9, 0], rot: [X, 0, 0] }), k.box(30, 3, 3, '#a07a50', { at: [0, 16, 0], r: 1 }),
    k.ball(8, INK, { at: [0, 27, 0], s: [1, 0.85, 1], seg: 12, rough: 0.5 }), k.ball(2.2, '#ffffff', { at: [-3.2, 28, 6.6], seg: 8 }), k.ball(2.2, '#ffffff', { at: [3.2, 28, 6.6], seg: 8 }),
    k.ball(1, '#1a1030', { at: [-3, 28, 8.5], seg: 6 }), k.ball(1, '#1a1030', { at: [3, 28, 8.5], seg: 6 }), k.box(4.4, 1, 1, '#1a1030', { at: [-3.4, 31, 7.4], rot: [0, 0, -0.45] }), k.box(4.4, 1, 1, '#1a1030', { at: [3.4, 31, 7.4], rot: [0, 0, 0.45] }),
    k.ball(2.6, '#f0d9a0', { at: [-15, 16, 0], seg: 8 }), k.ball(2.6, '#f0d9a0', { at: [15, 16, 0], seg: 8 }));
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.6; body.add(k.cone(2.2, 9, INK, { at: [Math.sin(a) * 6, 33, Math.cos(a) * 6 - 1], rot: [Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7], seg: 6 })); }
  k.bake(body);
  let w = 0, last;
  return { root, update(s, dt = 0.016) {
    if (s.hit !== last) { if (last !== undefined) w = 1; last = s.hit; }
    if (s.act === 'hurt') w = Math.max(w, 0.7);
    w = Math.max(0, w - dt * 1.2);
    const t = s.t || 0; body.rotation.z = Math.sin(t * 17) * 0.5 * w + Math.sin(t * 1.3) * 0.03; body.rotation.x = Math.cos(t * 13) * 0.35 * w; body.scale.y = 1 - Math.abs(Math.sin(t * 17)) * 0.12 * w;
  } };
}

// ---------------------------------------------------------------- the sheet over the surprise
const lin = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i], t = (x - a[0]) / (b[0] - a[0]), e = t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * e; } return pts[pts.length - 1][1]; };
const SH_H = [[-668, 0], [-630, 64], [-540, 128], [-420, 190], [-290, 250], [-90, 254], [10, 214], [160, 204], [320, 176], [460, 156], [570, 128], [630, 70], [668, 0]];
const SH_W = [[-668, 70], [-580, 130], [-430, 205], [-300, 285], [-190, 290], [-110, 210], [0, 160], [220, 158], [400, 172], [570, 160], [668, 90]];
/** How high the sheet hangs at (x, z): the shape of something enormous underneath. */
export function sheetH(x, z) {
  const H = lin(SH_H, z), W = lin(SH_W, z), u = Math.abs(x) / W;
  if (u >= 1 || H <= 0) return 0;
  const y = H * Math.pow(1 - u * u, 0.62);
  return y + (Math.sin(x * 0.055 + z * 0.012) + Math.sin(z * 0.043 - x * 0.021)) * 5 * Math.min(1, y / 50);
}
export function sheet() {
  const W = 640, L = 1380, g = new THREE.PlaneGeometry(W, L, 32, 70); g.rotateX(-X);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), d = new THREE.Color('#b9a6d8');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = sheetH(x, z);
    p.setY(i, y + 0.9);
    const fold = 0.5 + 0.5 * Math.sin(x * 0.11 + z * 0.024) * Math.sin(z * 0.086 - x * 0.042), stripe = Math.sin(z * 0.052) > 0.72 || Math.abs(Math.abs(x) - 90) < 9;
    c.set(stripe ? '#ffd870' : '#f6f0e2').lerp(d, y > 2 ? 0.22 * fold : 0.3); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// ---------------------------------------------------------------- the boarding ramp (world coordinates: it leans on the Titan's east side)
export const RAMP = { x0: 398, x1: 134, xIn: 94, top: 66, z: 40, w: 132, steps: 11 };
export const rampY = (x) => Math.max(0, Math.min(RAMP.top, RAMP.top * (RAMP.x0 - x) / (RAMP.x0 - RAMP.x1)));
export function ramp(k) {
  const R = RAMP, g = k.grp(), len = Math.hypot(R.x0 - R.x1, R.top), a = -Math.atan2(R.top, R.x0 - R.x1), mx = (R.x0 + R.x1) / 2, M = { rough: 0.4, metal: 0.25 };
  g.add(k.box(len + 6, 5, R.w, '#eef2fb', { at: [mx, R.top / 2 + 0.6, R.z], rot: [0, 0, a], r: 1.5, ...M }), k.box(R.x1 - R.xIn + 8, 5, R.w, '#eef2fb', { at: [(R.x1 + R.xIn) / 2 - 2, R.top - 2.4, R.z], r: 1.5, ...M }),
    k.box(len, 1.2, 22, '#2a56d8', { at: [mx, R.top / 2 + 3.4, R.z], rot: [0, 0, a] }));
  for (const s of [-1, 1]) {
    g.add(k.box(len + 6, 3, 4, '#7fe0ff', { at: [mx, R.top / 2 + 4.2, R.z + s * (R.w / 2 - 3)], rot: [0, 0, a], glow: 1.8, shadow: false }), k.box(len + 6, 7, 5, '#ffd23f', { at: [mx, R.top / 2 + 1, R.z + s * (R.w / 2 + 1)], rot: [0, 0, a], ...M }));
    for (const q of [0.3, 0.62, 0.94]) { const x = R.x0 + (R.x1 - R.x0) * q; g.add(k.cyl(4, 5, rampY(x), '#b9c4de', { at: [x, rampY(x) / 2 - 2, R.z + s * (R.w / 2 - 12)], seg: 8, ...M })); }
    g.add(k.box(7, 84, 9, '#ffd23f', { at: [R.xIn + 3, R.top + 42, R.z + s * 50], r: 2, ...M }));
  }
  g.add(k.box(7, 9, 109, '#ffd23f', { at: [R.xIn + 3, R.top + 86, R.z], r: 2, ...M }), k.box(3, 80, 92, '#bff4ff', { at: [R.xIn + 1, R.top + 41, R.z], glow: 1.7, shadow: false }));
  return g;
}

// ---------------------------------------------------------------- a crowd of still heroes, joined
const CROWD_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 });
/**
 * Every mesh of a posed figure as painted shapes in the world (the figure's joints stay apart in the kit's own
 * joining, and its painted colours would be lost there; here everything becomes one shape with its colours).
 */
export function frozen(root, out) {
  root.updateMatrixWorld(true);
  const walk = (o) => {
    if (!o.visible) return;
    if (o.isMesh && !o.material.map && !o.material.transparent) {
      const mt = o.material, g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'color') g.deleteAttribute(n);
      g.applyMatrix4(o.matrixWorld);
      if (o.matrixWorld.determinant() < 0) for (const n of Object.keys(g.attributes)) { const a = g.attributes[n], w = a.itemSize, q = a.array; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < w; j++) { const t = q[(i + 1) * w + j]; q[(i + 1) * w + j] = q[(i + 2) * w + j]; q[(i + 2) * w + j] = t; } }
      if (!mt.vertexColors || !g.attributes.color) { const c = new Float32Array(g.attributes.position.count * 3), e = mt.emissive && mt.emissiveIntensity > 0.2 ? 0.5 : 0; for (let i = 0; i < c.length; i += 3) { c[i] = mt.color.r + (mt.emissive ? mt.emissive.r * e : 0); c[i + 1] = mt.color.g + (mt.emissive ? mt.emissive.g * e : 0); c[i + 2] = mt.color.b + (mt.emissive ? mt.emissive.b * e : 0); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
      else if (g.attributes.color.itemSize !== 3) { const s = g.attributes.color, c = new Float32Array(s.count * 3); for (let i = 0; i < s.count; i++) { c[i * 3] = s.getX(i); c[i * 3 + 1] = s.getY(i); c[i * 3 + 2] = s.getZ(i); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
      if (!g.attributes.normal) g.computeVertexNormals();
      out.push(g);
    }
    o.children.forEach(walk);
  };
  walk(root);
}
/** One mesh out of the shapes that frozen() collected. */
export function crowdMesh(list) {
  if (!list.length) return null;
  const g = mergeGeometries(list); list.forEach((q) => q.dispose());
  if (!g) return null;
  const m = new THREE.Mesh(g, CROWD_MAT); m.castShadow = true; m.receiveShadow = true;
  return m;
}
const paint = (g, col) => { const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const FM = new THREE.Matrix4(), FQ = new THREE.Quaternion(), FP = new THREE.Vector3(), FS = new THREE.Vector3(), UPY = new THREE.Vector3(0, 1, 0);
/** A hero of the crowd for far away (the terraces): a few plain shapes in the hero's colours, added to the shapes of frozen(). */
export function farHero(out, x, y, z, ry, main, alt, acc, cheer, s = 1) {
  FM.compose(FP.set(x, y, z), FQ.setFromAxisAngle(UPY, ry), FS.set(s, s, s));
  const part = (g0, col, px, py, pz, rz = 0) => { const g = g0.toNonIndexed(); g0.dispose(); if (rz) g.rotateZ(rz); g.translate(px, py, pz); g.applyMatrix4(FM); g.deleteAttribute('uv'); out.push(paint(g, col)); };
  part(new THREE.CylinderGeometry(4.4, 5.4, 12, 6), main, 0, 12, 0);
  part(new THREE.SphereGeometry(6.6, 7, 5), main, 0, 23, 0);
  part(new THREE.BoxGeometry(8.4, 6, 4), alt, 0, 3, 0);
  part(new THREE.ConeGeometry(3.2, 6, 5), acc, 0, 31.5, 0);
  for (const q of [-1, 1]) part(new THREE.BoxGeometry(2.6, 9, 2.6), alt, q * (cheer ? 7.4 : 6.6), cheer ? 21 : 12.5, 0, q * (cheer ? -0.5 : 0.22));
}

