// Scenery of THE GIANT UNIVERSE (stage `giant`): a giant's back garden seen from bug height.
// Everything here is made with the kit and is BIG: the robot (96 tall) is the size of a bug.
// Each maker returns a group standing on y = 0 at its own middle.

const GREENS = ['#4fae45', '#63c24f', '#7bd35c', '#3f9a3e'];
export const GRASS_H = [210, 270, 330, 390];

/** One blade of grass (a flat four-sided spike). i picks its height, c its green. */
export function blade(k, i, c, lean = 0, ry = 0) {
  const h = GRASS_H[i % 4];
  return k.grp({ rot: [lean, ry, lean * 0.6] }, k.cone(13, h, GREENS[c % 4], { seg: 4, at: [0, h / 2 - 4, 0], s: [1, 1, 0.34], rough: 0.8 }));
}

/** A dandelion as tall as a tree: yellow flower (puff: false) or a white clock of seeds (puff: true). */
export function dandelion(k, h = 420, puff = false) {
  const g = k.grp({}, k.cyl(7, 10, h, '#8fcf62', { at: [0, h / 2, 0], seg: 8 }));
  for (let i = 0; i < 5; i++) { const a = i * 1.257; g.add(k.cone(16, 150, '#4fae45', { seg: 4, at: [Math.sin(a) * 62, 12, Math.cos(a) * 62], rot: [Math.cos(a) * 1.25, 0, -Math.sin(a) * 1.25], s: [1, 1, 0.3] })); }
  if (puff) { g.add(k.ball(22, '#d8c8a0', { at: [0, h, 0], seg: 10 }), k.ball(78, '#ffffff', { at: [0, h, 0], opacity: 0.55, seg: 14, rough: 1 })); for (let i = 0; i < 14; i++) { const a = i * 2.4, e = 0.3 + (i % 5) * 0.28; g.add(k.ball(7, '#ffffff', { at: [Math.sin(a) * Math.sin(e) * 80, h + Math.cos(e) * 80, Math.cos(a) * Math.sin(e) * 80], seg: 6 })); } }
  else { g.add(k.cyl(30, 16, 26, '#5fa84a', { at: [0, h - 8, 0], seg: 12 }), k.cyl(88, 70, 22, '#ffd21f', { at: [0, h + 12, 0], seg: 18, rough: 0.9 }), k.cyl(56, 50, 20, '#ffb400', { at: [0, h + 26, 0], seg: 16, rough: 0.9 })); for (let i = 0; i < 16; i++) { const a = i * 0.3927; g.add(k.cone(14, 60, '#ffe04a', { seg: 4, at: [Math.sin(a) * 92, h + 10, Math.cos(a) * 92], rot: [Math.cos(a) * 1.45, 0, -Math.sin(a) * 1.45], s: [1, 1, 0.4] })); } }
  return g;
}

/** A clover: three round leaves on a stem. Its top (at height h, about 95 around) can be stood on. */
export function clover(k, h = 100, s = 1) {
  const g = k.grp({}, k.cyl(6 * s, 8 * s, h, '#6cc457', { at: [0, h / 2, 0], seg: 8 }));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; g.add(k.ball(58 * s, '#3fa64a', { at: [Math.sin(a) * 50 * s, h - 9 * s, Math.cos(a) * 50 * s], s: [1, 0.16, 1], seg: 14 }), k.ball(26 * s, '#7ad36a', { at: [Math.sin(a) * 44 * s, h - 3 * s, Math.cos(a) * 44 * s], s: [1, 0.12, 1], seg: 10 })); }
  return g;
}

/** A garden flower as tall as a tower. kind 0: tulip, 1: daisy, 2: bluebell. */
export function flower(k, h = 480, kind = 0, col = '#ff5a8a') {
  const g = k.grp({}, k.cyl(9, 13, h, '#58a84a', { at: [0, h / 2, 0], seg: 8 }));
  g.add(k.cone(26, 220, '#4a9a44', { seg: 4, at: [50, 96, 0], rot: [0, 0, -0.45], s: [1, 1, 0.3] }), k.cone(26, 190, '#5fb04f', { seg: 4, at: [-46, 84, 10], rot: [0, 0, 0.5], s: [1, 1, 0.3] }));
  if (kind === 0) { for (let i = 0; i < 5; i++) { const a = i * 1.257; g.add(k.ball(46, i % 2 ? col : k.lighten(col, 0.18), { at: [Math.sin(a) * 30, h + 46, Math.cos(a) * 30], s: [0.62, 1.25, 0.62], seg: 12 })); } }
  else if (kind === 1) { g.add(k.ball(40, '#ffcf2e', { at: [0, h + 6, 0], s: [1, 0.5, 1], seg: 14 })); for (let i = 0; i < 10; i++) { const a = i * 0.628; g.add(k.ball(34, col, { at: [Math.sin(a) * 74, h, Math.cos(a) * 74], s: [0.5, 0.14, 1.25], rot: [0, a, 0], seg: 10 })); } }
  else { for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; g.add(k.cone(40, 86, col, { seg: 10, at: [Math.sin(a) * 60, h - 30 - i * 26, Math.cos(a) * 60] }), k.ball(9, '#fff2a0', { at: [Math.sin(a) * 60, h - 78 - i * 26, Math.cos(a) * 60], seg: 6, glow: 0.6 })); } }
  return g;
}

/** A pebble like a boulder: r wide, hh tall. */
export function pebble(k, r = 100, hh = 120, col = '#b9b2a6') {
  return k.grp({}, k.ball(r, col, { at: [0, hh * 0.45, 0], s: [1, (hh * 0.62) / r, 0.92], seg: 14, rough: 0.95 }), k.ball(r * 0.55, k.lighten(col, 0.14), { at: [r * 0.22, hh * 0.72, r * 0.1], s: [1, 0.5, 0.9], seg: 10, rough: 0.95 }));
}

/** A paving stone like a plaza (its top is at y = h). */
export function paver(k, w, h, d, col) { return k.box(w, h, d, col, { at: [0, h / 2, 0], r: 6, rough: 0.95 }); }

/** A leaf boat (a platform: w wide and long, 12 thick, its top at y = 12). */
export function leaf(k, w = 170, col = '#6fc24a') {
  const pts = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = (w / 2) * (0.82 + 0.18 * Math.cos(a * 2)) * (Math.abs(Math.sin(a)) < 0.2 ? 1.12 : 1); pts.push([Math.cos(a) * r * 0.8, Math.sin(a) * r]); }
  const g = k.grp({}, k.slab(pts, 12, col, { round: true, rot: [-Math.PI / 2, 0, 0], at: [0, 6, 0], bevel: 3 }));
  g.add(k.box(5, 4, w * 0.94, '#3f8f36', { at: [0, 12.5, 0] }));
  for (let i = -2; i <= 2; i++) if (i) g.add(k.box(w * 0.5, 3, 4, '#4fa040', { at: [0, 12.4, i * w * 0.17], rot: [0, i > 0 ? 0.5 : -0.5, 0] }));
  g.add(k.cyl(4, 5, 46, '#5a9a3a', { at: [0, 16, -w * 0.56], rot: [1.2, 0, 0], seg: 6 }));
  return g;
}

/** The dripping garden tap: a pipe out of the ground with a spout over the puddle (towards +x). Returns { root, wheel, stream, drop }. */
export function tap(k) {
  const M = { metal: 0.85, rough: 0.32 }, B = '#c8a24a', root = k.grp({});
  root.add(k.cyl(34, 38, 400, '#9aa3ad', { at: [0, 200, 0], ...M }), k.cyl(46, 46, 30, '#7d8791', { at: [0, 15, 0], ...M }), k.ball(52, B, { at: [0, 410, 0], ...M }));
  root.add(k.tube([[0, 410, 0], [70, 430, 0], [150, 420, 0], [200, 360, 0], [205, 310, 0]], 26, B, { ...M, seg: 20 }), k.cyl(32, 30, 24, '#b08a3a', { at: [205, 304, 0], ...M }));
  root.add(k.cyl(14, 14, 90, B, { at: [0, 410, -70], rot: [Math.PI / 2, 0, 0], ...M }));
  const wheel = k.grp({ at: [0, 410, -118] }, k.torus(74, 13, '#e8413a', { rough: 0.4 }), k.box(150, 14, 12, '#e8413a', { rough: 0.4 }), k.box(14, 150, 12, '#e8413a', { rough: 0.4 }), k.ball(20, '#ffd84a', { metal: 0.6, rough: 0.3 }));
  const stream = k.cyl(13, 17, 330, '#9fdcff', { at: [205, 140, 0], opacity: 0.7, glow: 0.5, seg: 10 }); stream.visible = false;
  const drop = k.ball(15, '#9fdcff', { at: [205, 290, 0], s: [1, 1.35, 1], opacity: 0.8, glow: 0.5, seg: 10 });
  root.add(wheel, stream, drop);
  return { root, wheel, stream, drop };
}

/** A forgotten toy car: 520 long (along z), 250 wide, its roof at y = 170. */
export function toyCar(k, col = '#f04a3a') {
  const g = k.grp({}, k.box(250, 92, 520, col, { at: [0, 84, 0], r: 26, rough: 0.35 }), k.box(214, 66, 250, k.lighten(col, 0.12), { at: [0, 137, -20], r: 24, rough: 0.35 }));
  g.add(k.box(218, 44, 150, '#bfe6ff', { at: [0, 136, 60], r: 10, rough: 0.15, metal: 0.3 }), k.box(222, 40, 120, '#bfe6ff', { at: [0, 136, -92], r: 10, rough: 0.15, metal: 0.3 }));
  for (const [x, z] of [[-128, 160], [128, 160], [-128, -160], [128, -160]]) g.add(k.cyl(58, 58, 44, '#2c2c34', { at: [x, 58, z], rot: [0, 0, Math.PI / 2], rough: 0.9 }), k.cyl(26, 26, 48, '#e8e8ee', { at: [x, 58, z], rot: [0, 0, Math.PI / 2], metal: 0.7, rough: 0.3 }));
  g.add(k.ball(22, '#fff6c0', { at: [-84, 92, 258], glow: 1.2, seg: 10 }), k.ball(22, '#fff6c0', { at: [84, 92, 258], glow: 1.2, seg: 10 }), k.box(190, 22, 20, '#d8dde6', { at: [0, 50, 262], r: 6, metal: 0.7, rough: 0.3 }));
  g.add(k.box(60, 8, 520, '#ffffff', { at: [0, 131, 0], rough: 0.4 }));
  return g;
}

/** A building block (a cube s big) with a letter-coloured face. */
export function block(k, s = 110, col = '#4a9cf0', w = s, d = s) {
  return k.grp({}, k.box(w, s, d, col, { at: [0, s / 2, 0], r: 9, rough: 0.5 }), k.box(w * 0.66, s * 0.66, d + 2, k.lighten(col, 0.42), { at: [0, s / 2, 0], r: 6, rough: 0.5 }), k.box(w + 2, s * 0.66, d * 0.66, k.lighten(col, 0.42), { at: [0, s / 2, 0], r: 6, rough: 0.5 }));
}

/** A crayon lying along z: len long, r thick, its middle at y = r. */
export function crayon(k, len = 360, r = 20, col = '#f25fa0') {
  const R = [Math.PI / 2, 0, 0];
  return k.grp({}, k.cyl(r, r, len - 60, col, { at: [0, r, -30], rot: R, seg: 14, rough: 0.45 }), k.cyl(r + 1.2, r + 1.2, (len - 60) * 0.56, k.lighten(col, 0.5), { at: [0, r, -30], rot: R, seg: 14, rough: 0.8 }), k.cone(r, 60, col, { at: [0, r, len / 2 - 30], rot: R, seg: 14, rough: 0.45 }), k.box(r * 1.5, 3, (len - 60) * 0.3, k.darken(col, 0.25), { at: [0, r * 2 + 0.6, -30] }));
}

/** A tall glass of lemonade with a straw (300 tall, 110 around). */
export function lemonade(k) {
  return k.grp({}, k.cyl(108, 92, 220, '#ffe35a', { at: [0, 114, 0], opacity: 0.86, glow: 0.25, rough: 0.2 }), k.cyl(112, 96, 300, '#e8f6ff', { at: [0, 150, 0], opacity: 0.3, rough: 0.05, open: true, side: 2 }), k.cyl(96, 96, 8, '#d8eef8', { at: [0, 4, 0], opacity: 0.6 }),
    k.cyl(11, 11, 420, '#ff5a6a', { at: [36, 215, 0], rot: [0, 0, -0.2], seg: 8 }), k.cyl(11, 11, 90, '#ff5a6a', { at: [112, 420, 0], rot: [0, 0, -1.2], seg: 8 }),
    k.cyl(64, 64, 10, '#ffd21f', { at: [-104, 296, 0], rot: [0, 0, Math.PI / 2] }), k.cyl(52, 52, 12, '#fff3a0', { at: [-104, 296, 0], rot: [0, 0, Math.PI / 2] }),
    k.box(34, 34, 34, '#f4fbff', { at: [-30, 232, 26], rot: [0.4, 0.5, 0.2], opacity: 0.7, r: 5 }), k.box(34, 34, 34, '#f4fbff', { at: [34, 226, -30], rot: [0.2, 1.1, 0.5], opacity: 0.7, r: 5 }));
}

/** A giant's sneaker: about 900 long (toe towards +z), 360 wide, 430 tall. */
export function shoe(k, col = '#3d7be0') {
  const g = k.grp({}, k.box(360, 60, 900, '#f4f4f0', { at: [0, 30, 0], r: 28, rough: 0.8 }), k.box(340, 150, 560, col, { at: [0, 130, 150], r: 70, rough: 0.7 }), k.box(330, 330, 380, col, { at: [0, 225, -250], r: 60, rough: 0.7 }));
  g.add(k.ball(170, '#f4f4f0', { at: [0, 92, 370], s: [1, 0.62, 0.9], seg: 16, rough: 0.8 }), k.box(250, 60, 250, '#20242c', { at: [0, 390, -250], r: 26, rough: 0.9 }), k.box(150, 170, 300, '#ffffff', { at: [0, 212, 60], r: 30, rot: [-0.32, 0, 0], rough: 0.8 }));
  for (let i = 0; i < 4; i++) g.add(k.cyl(8, 8, 190, '#ffffff', { at: [0, 252 - i * 36, 4 + i * 62], rot: [0, 0, Math.PI / 2], seg: 6 }));
  g.add(k.tube([[60, 300, -40], [150, 250, -10], [190, 130, 40], [170, 62, 90]], 8, '#ffffff', { seg: 14 }), k.tube([[-60, 300, -40], [-140, 270, -90], [-200, 150, -70], [-190, 62, -20]], 8, '#ffffff', { seg: 14 }), k.box(364, 34, 220, k.lighten(col, 0.4), { at: [0, 122, -330], r: 10 }));
  return g;
}

/** A piece of the garden fence: n planks, each 360 wide (along x) and `h` tall, with two rails. */
export function fence(k, n = 4, h = 1700) {
  const g = k.grp({}), W = 360, cols = ['#d1a56c', '#c79a62', '#dbb078', '#bf9058'];
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (W + 16), hh = h - (i % 3) * 40; g.add(k.box(W, hh, 44, cols[(i * 7 + n) % 4], { at: [x, hh / 2, 0], r: 12, rough: 0.9 }), k.cone(190, 150, cols[(i * 7 + n) % 4], { seg: 4, at: [x, hh + 60, 0], rot: [0, Math.PI / 4, 0], s: [1.34, 1, 0.17], rough: 0.9 })); }
  g.add(k.box(n * (W + 16), 120, 50, '#a87c4c', { at: [0, h * 0.28, -46], rough: 0.9 }), k.box(n * (W + 16), 120, 50, '#a87c4c', { at: [0, h * 0.74, -46], rough: 0.9 }));
  return g;
}

/** The firework rocket standing in a flower pot. Returns { root (pot + soil), rocket (to lift off), fuse, spark }. */
export function rocketPot(k) {
  const pot = k.grp({}, k.lathe([[0, 0], [112, 0], [122, 14], [150, 168], [166, 172], [168, 196], [146, 198], [140, 180], [0, 178]], '#d9774a', { rough: 0.85, seg: 22 }), k.cyl(142, 140, 10, '#5a3d2a', { at: [0, 180, 0], rough: 1 }));
  const rocket = k.grp({ at: [0, 180, 0] });
  rocket.add(k.cyl(7, 7, 520, '#d8b070', { at: [34, 150, -34], seg: 6 }), k.cyl(58, 58, 360, '#ea3d4a', { at: [0, 330, 0], rough: 0.45 }), k.cone(74, 150, '#3a6ae8', { at: [0, 585, 0], rough: 0.4 }), k.cyl(60, 60, 34, '#ffd84a', { at: [0, 496, 0], rough: 0.35, metal: 0.4 }), k.cyl(60, 60, 34, '#ffd84a', { at: [0, 166, 0], rough: 0.35, metal: 0.4 }));
  for (let i = 0; i < 6; i++) { const a = i * 1.047; rocket.add(k.ball(15, '#fff6c8', { at: [Math.sin(a) * 58, 250 + (i % 3) * 80, Math.cos(a) * 58], s: [1, 1, 0.35], rot: [0, a, 0], glow: 0.9, seg: 8 })); }
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; rocket.add(k.box(8, 110, 70, '#3a6ae8', { at: [Math.sin(a) * 78, 190, Math.cos(a) * 78], rot: [0, a + Math.PI / 2, 0], r: 3 })); }
  const fuse = k.tube([[0, 330, -60], [0, 250, -120], [0, 205, -172], [0, 130, -182], [0, 60, -176], [0, 34, -200]], 6, '#f4ead0', { seg: 22, rough: 0.9 });
  const spark = k.ball(15, '#ffd84a', { at: [0, 34, -200], glow: 2.6, seg: 8 }); spark.visible = false;
  return { root: k.grp({}, pot, rocket, fuse, spark), rocket, fuse, spark };
}

/** The ball of yarn (34 big, rolling on y = 34). */
export function yarnBall(k) {
  const g = k.grp({}, k.ball(34, '#35b6ee', { seg: 16, rough: 0.9 }));
  for (const [rx, ry] of [[0.4, 0.2], [1.3, 0.9], [-0.6, 1.9], [1.9, -0.5], [0.9, 2.6]]) g.add(k.torus(34.4, 2.4, '#1f8fd0', { rot: [rx, ry, 0], rough: 0.9 }));
  return g;
}

/** The house far away: a wall with a window and a roof (for b.far). */
export function farHouse(k) {
  const g = k.grp({}, k.box(15000, 9000, 400, '#f3e2c4', { at: [0, 4500, 0], rough: 1, shadow: false }), k.box(16400, 900, 900, '#c9604a', { at: [0, 9300, 0], rough: 1, shadow: false }));
  g.add(k.box(4200, 3800, 200, '#ffffff', { at: [-1500, 5200, -260], rough: 1, shadow: false }), k.box(3700, 3300, 200, '#9fd4ff', { at: [-1500, 5200, -330], glow: 0.5, shadow: false }), k.box(160, 3300, 220, '#ffffff', { at: [-1500, 5200, -380], shadow: false }), k.box(3700, 160, 220, '#ffffff', { at: [-1500, 5200, -380], shadow: false }));
  g.add(k.box(4600, 300, 500, '#e8d8b8', { at: [-1500, 3200, -400], shadow: false }), k.box(2600, 6000, 200, '#8a5a3a', { at: [4300, 3000, -260], rough: 1, shadow: false }), k.ball(260, '#ffd84a', { at: [3400, 3000, -420], metal: 0.5, shadow: false }));
  return g;
}

/** A tree crown far away (for b.far). */
export function farTree(k) {
  return k.grp({}, k.cyl(700, 900, 9000, '#8a6a48', { at: [0, 4500, 0], shadow: false, rough: 1 }), k.puffs([[0, 9800, 0, 3400], [-2600, 8800, 300, 2500], [2700, 9000, -200, 2600], [900, 11800, 0, 2400], [-1500, 11200, 200, 2200]], '#6fb85a', { shadow: false }));
}
