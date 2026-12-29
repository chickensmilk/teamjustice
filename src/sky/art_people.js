// "Above the Clouds": the people and buildings of the cloud village, and Lord Mayhem with his minions, throne and fortress.
// Everything is drawn with the shared toolkit in cv.js, so it has the same soft, round, lit-from-the-top-left look.
// ART = { key: { w, h, frames, draw(c, f, w, h) } } in game units; people face right and stand on the bottom edge.
import { TAU, ball, box, limb, shape, stroke, gloss, glow, ground, eye, star, puff, within, at, linear, roundPaint, lighten, darken, rgba, rng } from './cv.js';

const CW = '#fdfaf3', CREAM = '#fff1cf', WALL = '#fff8e8'; // cloud white, warm cream, house walls
const GOLD = '#f5b82e', GOLD_L = '#ffdd77', GOLD_D = '#c4841a';
const ROSE = '#ff8fa6', INK = '#2a2a4a', SKY = '#6fb6f2';
const SKIN = '#e6b074', PB = '#241238', TUNIC = '#33205a', PUR = '#6a34c8', VIO = '#a03fe0', MAG = '#e62ad9', LILAC = '#e6bcff';
const HAIR = '#2b1650';

// ---------------------------------------------------------------- small helpers

/** Fill the current path with round shading and a thin edge (the same finish cv.js gives its own parts). */
function fin(c, col, x, y, w, h, o = {}) {
  c.fillStyle = o.paint || roundPaint(c, col, x, y, w, h, o);
  c.fill();
  if (o.line !== false) { c.lineWidth = o.lw ?? 0.5; c.lineJoin = 'round'; c.strokeStyle = typeof o.line === 'string' ? o.line : darken(col, 0.58); c.stroke(); }
}
/** Several overlapping balls painted as one soft lump (cloud bodies, hair, leaves). parts: [x, y, rx, ry]. */
function blob(c, parts, col, o = {}) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  c.beginPath();
  parts.forEach(([x, y, rx, ry = rx]) => { c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, TAU); x0 = Math.min(x0, x - rx); y0 = Math.min(y0, y - ry); x1 = Math.max(x1, x + rx); y1 = Math.max(y1, y + ry); });
  if (o.line !== false) { c.lineWidth = (o.lw ?? 0.5) * 2; c.lineJoin = 'round'; c.strokeStyle = typeof o.line === 'string' ? o.line : darken(col, 0.58); c.stroke(); }
  c.fillStyle = o.paint || roundPaint(c, col, x0, y0, x1 - x0, y1 - y0, o);
  c.fill();
}
/** A little golden sun: a ring of rays and a round middle. */
function sun(c, cx, cy, r, o = {}) {
  star(c, cx, cy, r, r * 0.62, o.n || 8, o.ray || GOLD, { round: 0.15, lw: o.lw ?? 0.35, rot: o.rot ?? -Math.PI / 2 });
  ball(c, cx, cy, r * 0.56, r * 0.56, o.col || GOLD_L, { lw: o.lw ?? 0.35, line: GOLD_D });
}
/** Paint for a round pillar: light down its left side, shade on the right. */
const cyl = (c, x, w, col) => linear(c, x, 0, x + w, 0, [[0, darken(col, 0.08)], [0.26, lighten(col, 0.55)], [0.68, col], [1, darken(col, 0.26)]]);
/** The same for dark stone, with a gentler light. */
const cylDark = (c, x, w, col) => linear(c, x, 0, x + w, 0, [[0, darken(col, 0.2)], [0.28, lighten(col, 0.24)], [0.66, col], [1, darken(col, 0.5)]]);
/** A skirt outline with a scalloped hem: from a narrow waist (cx +- half at yTop) down to n round scallops between x0 and x1 at yb. */
function skirtPath(c, cx, yTop, half, x0, x1, yb, n) {
  const d = yb - yTop, w = (x1 - x0) / n;
  c.beginPath(); c.moveTo(cx - half, yTop);
  c.bezierCurveTo(cx - half - 1.2, yTop + d * 0.45, x0 + 0.8, yb - d * 0.4, x0, yb);
  for (let i = 0; i < n; i++) c.arc(x0 + w * (i + 0.5), yb, w / 2, Math.PI, 0, true);
  c.bezierCurveTo(x1 - 0.8, yb - d * 0.4, cx + half + 1.2, yTop + d * 0.45, cx + half, yTop);
  c.closePath();
}
/** An arched opening (door or window): flat bottom, round top. */
function archPath(c, x, y, w, h) {
  c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath();
}

// ---------------------------------------------------------------- the cloudlings

/** A cloudling's face: two friendly eyes, rosy cheeks and a small smile. (x, y) is the point between the eyes. */
function cFace(c, x, y, o = {}) {
  const r = o.r ?? 1.5, dx = o.dx ?? 2.5, lx = o.lx ?? 0.4, ly = o.ly ?? 0;
  glow(c, x - dx - 1.4, y + 2.6, 2.2, ROSE, 0.85); glow(c, x + dx + 1.4, y + 2.6, 2.2, ROSE, 0.85);
  [-1, 1].forEach((k) => {
    const ex = x + k * dx;
    if (o.shut) stroke(c, [[ex - r, y - 0.2], [ex, y + r], [ex + r, y - 0.2]], INK, 0.5, { smooth: true });
    else eye(c, ex, y, r, lx, ly);
    if (o.lash) { // a darker upper lid with a little flick at the outer corner
      const lid = []; for (let a = 205; a <= 335; a += 26) lid.push([ex + Math.cos((a * Math.PI) / 180) * r, y + Math.sin((a * Math.PI) / 180) * r * 1.15]);
      stroke(c, lid, INK, 0.55, { smooth: true }); stroke(c, [k < 0 ? lid[0] : lid[lid.length - 1], [ex + k * r * 1.6, y - r * 0.95]], INK, 0.45);
    }
  });
  if (o.mouth === 'o') ball(c, x, y + 3.5, 0.8, 0.95, '#8a3f58', { flat: true, line: false });
  else if (o.mouth !== false) stroke(c, [[x - 1.6, y + 2.8], [x, y + 4.3], [x + 1.6, y + 2.8]], '#8a4a5e', 0.5, { smooth: true });
}
/**
 * One cloudling, standing with its feet at (cx, by). Drawn in its own units (about 27 tall), scaled by o.s.
 * o.head scales the head; o.lift raises everything but the feet; the callbacks add clothes:
 *   clothes (over the body), held (in the front hand), under/hat (behind/on the head, in head units), scarf.
 */
function cloudPerson(c, cx, by, o = {}) {
  const s = o.s ?? 1, col = o.col || CW, L = { lo: 0.2, lw: 0.5 / s };
  const aL = o.armL || [-6.6, -5.6], aR = o.armR || [6.5, -5.8];
  at(c, cx, by, 0, s, s, (c) => {
    ground(c, 0, -0.6, 7.5, 1.3, 0.2);
    if (o.tiptoe) { ball(c, -2.3, -2, 1.7, 1.9, GOLD, { lw: L.lw }); ball(c, 2.8, -2, 1.7, 1.9, GOLD, { lw: L.lw }); }
    else { ball(c, -2.5, -1.7, 2.3, 1.5, GOLD, { lw: L.lw }); ball(c, 3, -1.7, 2.3, 1.5, GOLD, { lw: L.lw }); }
    c.translate(0, -(o.lift || 0));
    limb(c, -4.4, -10.2, aL[0], aL[1], 1.5, 1.6, col, L);
    blob(c, [[0, -7.8, 5.4, 5.6], [-3.7, -3.9, 2.3], [0, -3.4, 2.5], [3.7, -3.9, 2.3]], col, L);
    if (o.clothes) o.clothes(c, L);
    limb(c, 4.4, -10.2, aR[0], aR[1], 1.5, 1.6, col, L);
    if (o.held) o.held(c, L);
    at(c, 0, -12.6, o.tilt || 0, o.head ?? 1, o.head ?? 1, (c) => {
      if (o.under) o.under(c, L);
      const parts = [[0, -5, 7.2, 6.2]];
      if (o.tuft !== false) parts.push(...(o.tuft || [[-3.2, -10, 2.5], [0.5, -11.1, 2.9], [3.9, -9.9, 2.3]]));
      blob(c, parts, col, L);
      gloss(c, -3, -8, 2.6, 1.4, 0.5);
      cFace(c, 1.5, -5.2, o.face || {});
      if (o.hat) o.hat(c, L);
    });
    if (o.scarf) o.scarf(c, L);
  });
}
const scarf = (col, tail = true) => (c, L) => {
  if (tail) limb(c, 3.3, -11.2, 4.7, -6.8, 1.3, 1.6, col, L);
  box(c, -5, -13.3, 10, 3, 1.5, col, L);
  stroke(c, [[-3.4, -12.3], [3.2, -12.3]], rgba(lighten(col, 0.5), 0.8), 0.5);
};
const sunButton = (c) => sun(c, 0.8, -7.2, 1.7);

const VILLAGERS = [
  // 0: a young villager with a sky-blue scarf
  { scarf: scarf('#5aa4ea'), clothes: sunButton },
  // 1: a plum beret with a golden pin, and a golden scarf
  { tuft: [[-5.9, -7.6, 2.2], [6.1, -7.4, 2.1]], scarf: scarf(GOLD), face: { lx: 0.2 },
    hat: (c, L) => { ball(c, -0.6, -10.4, 7, 3.1, '#a2507e', { rot: -0.12, lw: L.lw }); ball(c, -1.2, -13.4, 0.9, 0.8, '#a2507e', { lw: L.lw }); sun(c, 4, -10.4, 1.5); gloss(c, -3, -11.6, 2.4, 1, 0.45); } },
  // 2: an elder: a little cloud beard, bushy brows, golden glasses and a walking stick
  { s: 0.95, tuft: [[-6, -7, 2.4], [6.2, -6.8, 2.3], [-4.6, -9.6, 1.8], [5, -9.6, 1.7]], face: { mouth: false, r: 1.3, lx: 0.3 }, armR: [6.8, -7.4],
    held: (c, L) => { stroke(c, [[7, -8.4], [7.8, -0.5]], GOLD_D, 1.2); stroke(c, [[7, -8.4], [7.8, -0.5]], GOLD, 0.7); ball(c, 7, -8.8, 1.3, 1.3, GOLD_L, { lw: L.lw }); ball(c, 6.8, -7.4, 1.6, 1.6, CW, L); },
    clothes: (c, L) => { box(c, -5.2, -12.6, 10.4, 4.4, 2, '#8fb8a6', L); sun(c, 0.6, -10.2, 1.3); },
    hat: (c, L) => {
      blob(c, [[1.5, -0.9, 2.4], [-0.9, -1.8, 2], [3.9, -1.7, 2], [1.5, 1.2, 1.9], [-0.2, 0.2, 1.7], [3.3, 0.3, 1.7]], CW, L); // beard
      blob(c, [[0.2, -2.5, 1.5, 0.9], [2.9, -2.5, 1.5, 0.9]], CW, { lo: 0.2, lw: L.lw * 0.7 }); // moustache
      blob(c, [[-1.2, -7.5, 1.7, 0.8]], CW, { lo: 0.2, lw: L.lw * 0.7 }); blob(c, [[4.2, -7.5, 1.7, 0.8]], CW, { lo: 0.2, lw: L.lw * 0.7 }); // brows
      c.lineWidth = 0.45; c.strokeStyle = GOLD_D; [-1, 4].forEach((x) => { c.beginPath(); c.arc(x, -5.2, 2, 0, TAU); c.stroke(); });
      stroke(c, [[1, -5.4], [2, -5.4]], GOLD_D, 0.45);
    } },
  // 3: a wide straw sun hat with a green ribbon, and a coral scarf
  { tuft: false, scarf: scarf('#f08a6c', false), face: { lash: true }, clothes: sunButton,
    hat: (c, L) => {
      box(c, -4.6, -13.6, 10, 5.4, 2.6, '#f2d584', L);
      ball(c, 0.4, -8.9, 9, 2.1, '#f2d584', { lw: L.lw, lo: 0.3 });
      within(c, (c) => { c.beginPath(); c.rect(-4.6, -14, 10, 5.2); }, (c) => box(c, -4.6, -10.6, 10, 2.4, 0.4, '#58b98a', { lw: L.lw }));
      gloss(c, -3.4, -9.3, 3, 0.7, 0.5, 0);
    } },
];
// The story calls picture 3 the old cloudling (see Boot3.js and levels.js), so the elder and the lady in the sun hat swap places.
[VILLAGERS[2], VILLAGERS[3]] = [VILLAGERS[3], VILLAGERS[2]];

function queen(c, f) {
  const sw = f ? 0.45 : 0, up = f ? -0.45 : 0, hm = f ? 0.35 : 0, L = { lo: 0.2 };
  ground(c, 15, 41, 13.5, 1.5, 0.2);
  // the gown: a wide cloud skirt with a scalloped hem, and a shorter cream layer over it
  skirtPath(c, 15 + sw * 0.6, 20.6 + up, 2.9, 3.2 - hm, 26.8 - hm, 39.3, 6);
  fin(c, CW, 3, 20, 24, 21, L);
  within(c, (c) => skirtPath(c, 15 + sw * 0.6, 20.6 + up, 2.9, 3.2 - hm, 26.8 - hm, 39.3, 6), (c) => {
    const w = 23.6 / 6;
    c.beginPath(); for (let i = 0; i < 6; i++) c.arc(3.2 - hm + w * (i + 0.5), 37.4, w / 2, Math.PI, 0, true);
    c.lineWidth = 0.8; c.strokeStyle = GOLD; c.stroke();
    stroke(c, [[10.6, 31], [8.6, 36.4]], rgba('#9d97c4', 0.35), 0.5); stroke(c, [[19.6, 31], [21.6, 36.4]], rgba('#9d97c4', 0.4), 0.5); stroke(c, [[15.2, 32], [15.2, 37]], rgba('#9d97c4', 0.3), 0.5);
  });
  skirtPath(c, 15 + sw * 0.8, 20.6 + up, 3, 7 - hm * 0.5, 23 - hm * 0.5, 30.6, 4);
  fin(c, CREAM, 7, 20, 16, 12, { lo: 0.16, line: GOLD_D, lw: 0.45 });
  [[11, 28.4], [15, 29.2], [19, 28.4]].forEach(([x, y]) => sun(c, x - hm * 0.5, y, 1.1, { n: 6, lw: 0.3 }));
  // everything above the waist sways and breathes a little
  c.save(); c.translate(sw, up);
  blob(c, [[9.7, 11.6, 2.8], [9.2, 14.8, 2.6], [9.8, 17.6, 2.1], [20.3, 11.6, 2.8], [20.8, 14.8, 2.6], [20.2, 17.6, 2.1], [15, 8.4, 6, 3.9]], '#fff3d2', L); // cloud hair
  limb(c, 12.2, 16.8, 10.9, 20.6, 1.5, 1.4, CW, L); limb(c, 10.9, 20.6, 14.2, 22.8, 1.4, 1.3, CW, L);
  box(c, 11.8, 15.2, 6.4, 6.6, 2.6, CW, L);
  box(c, 11.6, 20, 6.8, 1.8, 0.9, GOLD);
  stroke(c, [[12.6, 15.9], [15, 17.9], [17.4, 15.9]], GOLD_D, 0.5, { smooth: true }); sun(c, 15, 17.9, 1.3, { n: 6, lw: 0.3 });
  // the sceptre with its sun
  stroke(c, [[24.6, 15], [24.8, 38.6]], GOLD_D, 1.15); stroke(c, [[24.6, 15], [24.8, 38.6]], GOLD_L, 0.55);
  glow(c, 24.6, 13, 5, '#fff0a0', 0.5); sun(c, 24.6, 13, 2.9);
  limb(c, 17.8, 16.8, 20.6, 20.4, 1.5, 1.4, CW, L); limb(c, 20.6, 20.4, 24.4, 21.6, 1.4, 1.3, CW, L);
  ball(c, 24.7, 21.6, 1.5, 1.5, CW, L);
  // head, face and the sun-ray crown
  ball(c, 15, 11.5, 5.5, 5.1, CW, L); gloss(c, 12.6, 9.4, 2.2, 1.2, 0.5);
  cFace(c, 16.1, 11.5, { r: 1.3, dx: 2.2, lash: true, lx: 0.3 });
  const lens = [3.2, 4.6, 4, 5.4, 4, 4.6, 3.2];
  lens.forEach((len, i) => {
    const a = -Math.PI + 0.26 + ((Math.PI - 0.52) * i) / 6, ca = Math.cos(a), sa = Math.sin(a), r0 = 2.6, hw = 0.95;
    shape(c, [[15 + ca * r0 - sa * hw, 9 + sa * r0 + ca * hw], [15 + ca * (r0 + len), 9 + sa * (r0 + len)], [15 + ca * r0 + sa * hw, 9 + sa * r0 - ca * hw]], i % 2 ? GOLD_L : GOLD, { round: 0.2, lw: 0.4 });
  });
  const band = []; for (let a = 205; a <= 335; a += 13) band.push([15 + Math.cos((a * Math.PI) / 180) * 5.3, 11.4 + Math.sin((a * Math.PI) / 180) * 4.9]);
  stroke(c, band, GOLD_D, 1.9); stroke(c, band, GOLD, 1.2); stroke(c, band.map(([x, y]) => [x, y - 0.25]), GOLD_L, 0.4);
  ball(c, 15, 6.5, 1, 1, '#7cc8ff', { lw: 0.35 });
  c.restore();
}

// ---------------------------------------------------------------- Lord Mayhem and his minions

/** A crackle of purple-black lightning from one point to another. */
function bolt(c, x0, y0, x1, y1, R, w = 0.45, col = LILAC) {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, pts = [[x0, y0]];
  for (let i = 1; i < 3; i++) { const j = (R() - 0.5) * len * 0.55; pts.push([x0 + (dx * i) / 3 + nx * j, y0 + (dy * i) / 3 + ny * j]); }
  pts.push([x1, y1]);
  stroke(c, pts, PB, w + 0.55); stroke(c, pts, col, w);
}
/** A ball of Lord Mayhem's power: a purplish-black heart, a purple glow and little lightning crackles all round. */
function darkOrb(c, x, y, r, seed, o = {}) {
  const R = rng(seed), n = o.n ?? 5, reach = o.reach ?? 1.9;
  glow(c, x, y, r * (o.g ?? 2.6), VIO, o.a ?? 0.55); glow(c, x, y, r * 1.7, MAG, 0.45);
  const a0 = R() * TAU;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU + R() * 0.6, len = r * reach * (0.75 + R() * 0.45);
    bolt(c, x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, x + Math.cos(a) * len, y + Math.sin(a) * len, R);
  }
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r);
  g.addColorStop(0, '#6b3aa8'); g.addColorStop(0.55, '#1c0d30'); g.addColorStop(1, '#8a2fe0');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.lineWidth = 0.45; c.strokeStyle = LILAC; c.stroke();
  gloss(c, x - r * 0.35, y - r * 0.4, r * 0.5, r * 0.3, 0.75);
}
const CROWN = [[-6.3, 2.3], [-7, -5.2], [-3.4, -1.8], [0, -6.4], [3.4, -1.8], [7, -5.2], [6.3, 2.3]];
function crown(c, x, y, rot) {
  at(c, x, y, rot, 1, 1, (c) => {
    shape(c, CROWN, GOLD, { round: 0.5 });
    stroke(c, [[-5.6, 1.2], [5.6, 1.2]], GOLD_D, 0.5); stroke(c, [[-5.8, -0.6], [5.8, -0.6]], rgba('#fff3b0', 0.8), 0.45);
    ball(c, 0, 0.2, 1.25, 1.25, '#ff4fb8', { lw: 0.35 }); ball(c, -3.9, 0.3, 0.7, 0.7, '#b77bff', { lw: 0.3 }); ball(c, 3.9, 0.3, 0.7, 0.7, '#b77bff', { lw: 0.3 });
    [[-7, -5.4], [0, -6.6], [7, -5.4]].forEach(([px, py]) => ball(c, px, py, 0.85, 0.85, GOLD_L, { lw: 0.3 }));
  });
}
const MAYHEM = [
  { bob: 0, tilt: 0, aL: [10.4, 29.4], aR: [33.6, 29.4], oL: [9.2, 25, 3.1], oR: [34.8, 25, 3.1], cape: 0, face: 'grin', crown: [24.4, 9.8, 0.26], legs: 0, seed: 11 },
  { bob: -0.7, tilt: 0, aL: [10.2, 28.6], aR: [33.8, 28.6], oL: [9, 24.4, 3.4], oR: [35, 24.4, 3.4], cape: 1, face: 'grin', crown: [24.4, 9.8, 0.26], legs: 1, seed: 47 },
  { bob: -0.3, tilt: 0.1, aL: [12.2, 32.6], aR: [34.4, 26], oL: [10.6, 34.6, 2], oR: [37.2, 24.8, 4], cape: 2, face: 'shout', crown: [24, 9.6, 0.34], legs: 2, seed: 83 },
  { bob: 0, tilt: -0.1, aL: [13.4, 35.4], aR: [30.8, 35.2], oL: null, oR: null, cape: 3, face: 'dizzy', crown: [30.6, 12.6, 0.95], legs: 3, seed: 5 },
];
const CAPES = [
  [[26.6, 25.6], [17.4, 25.6], [12.8, 30], [9.4, 36.5], [8, 42.6], [11.4, 39.8], [13.4, 44], [16.4, 40.4], [19, 44.4], [21.8, 40.6], [24.8, 43.2], [27, 38]],
  [[26.6, 25.6], [17.4, 25.6], [12.2, 29.6], [8.4, 35.5], [6.4, 41.2], [10.2, 39], [11.8, 43.4], [15.2, 40], [17.8, 44.6], [21, 41], [24.2, 43.8], [27, 38]],
  [[26.6, 25.6], [17.4, 25.4], [10.8, 27.6], [5.4, 31.6], [2.2, 37.4], [6.6, 36], [6.8, 41], [10.8, 38.2], [12.6, 43.2], [16.6, 39.6], [20.4, 43], [26, 38]],
  [[26.6, 25.6], [17.4, 25.6], [14, 30], [12.6, 37], [12, 44.4], [14.6, 42], [16.4, 45.6], [18.6, 42.4], [21, 45.6], [23.2, 42.2], [25.6, 44.6], [27, 38]],
];
const LEGS = [[[18.9, 43.4], [25.3, 43.2]], [[19.3, 43.2], [24.9, 43.4]], [[18, 43], [24.2, 43.6]], [[18.2, 43.4], [26, 43.2]]];
function mouthPath(c, pts) {
  c.beginPath(); c.moveTo(pts[0], pts[1]); c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); c.quadraticCurveTo(pts[6], pts[7], pts[8], pts[9]); c.quadraticCurveTo(pts[10], pts[11], pts[0], pts[1]); c.closePath();
}
function mayhem(c, f) {
  const p = MAYHEM[f] || MAYHEM[0], cape = CAPES[p.cape];
  glow(c, 22, 45, 10, VIO, 0.22);
  c.save(); c.translate(0, p.bob); c.translate(22, 38); c.rotate(p.tilt); c.translate(-22, -38);
  // the short cape, flying out behind him, and the points of his collar
  shape(c, cape, PUR, { round: 0.7, lo: 0.5 });
  stroke(c, [[cape[2][0] + 2.4, cape[2][1] + 1], [cape[4][0] + 3.4, cape[4][1] - 4.4]], rgba('#12102e', 0.3), 0.6);
  shape(c, [[16.4, 27.4], [12.4, 21.2], [18.8, 24.4]], VIO, { round: 0.5 }); shape(c, [[27.6, 27.4], [31.6, 21.2], [25.2, 24.4]], VIO, { round: 0.5 });
  // back arm and its power
  if (p.oL) darkOrb(c, p.oL[0], p.oL[1], p.oL[2], p.seed, { n: f === 2 ? 3 : 5 });
  limb(c, 17.6, 27.8, p.aL[0], p.aL[1], 1.9, 1.6, TUNIC); ball(c, p.aL[0], p.aL[1], 1.8, 1.8, SKIN, { lw: 0.4 });
  // legs and sneakers
  [[19.7, 36.4], [24.3, 36.4]].forEach(([hx, hy], i) => {
    const [fx, fy] = LEGS[p.legs][i];
    limb(c, hx, hy, fx, fy, 1.9, 1.5, PB, { hi: 0.3 });
    ball(c, fx + 0.9, fy + 2.3, 2.7, 1.75, VIO, { rot: i ? -0.08 : 0.08 });
    stroke(c, [[fx - 1.2, fy + 3.5], [fx + 3, fy + 3.5]], '#f1e4ff', 0.6); ball(c, fx + 2.5, fy + 2.5, 0.9, 0.9, '#f1e4ff', { lw: 0.3 });
  });
  // tunic
  box(c, 16.6, 24.4, 10.8, 13.4, 3.8, TUNIC, { hi: 0.32 });
  within(c, (c) => { c.beginPath(); c.rect(16.4, 24.4, 11.2, 13.6); }, (c) => {
    stroke(c, [[20.4, 27.4], [22.6, 29.4], [21, 30.2], [23.4, 32.4]], MAG, 0.8); // a zigzag badge
    stroke(c, [[17.6, 36.9], [26.4, 36.9]], VIO, 1);
  });
  box(c, 16.8, 33.1, 10.4, 1.7, 0.8, PB, { hi: 0.2 }); box(c, 20.8, 32.7, 2.6, 2.5, 0.6, GOLD, { lw: 0.35 });
  // head: little horns, pointed ears, messy hair, crooked crown
  shape(c, [[14.8, 18.4], [12, 17.2], [14.8, 21]], SKIN, { round: 0.4, lw: 0.4 }); shape(c, [[29.2, 18.4], [32, 17.2], [29.2, 21]], SKIN, { round: 0.4, lw: 0.4 });
  shape(c, [[13.6, 14.4], [10.8, 10.8], [11.2, 6.8], [15.8, 11.8]], GOLD, { round: 0.6 }); shape(c, [[30.4, 14.4], [33.2, 10.8], [32.8, 6.8], [28.2, 11.8]], GOLD, { round: 0.6 });
  box(c, 14.3, 11.6, 15.4, 13.4, 5.2, SKIN);
  shape(c, [[14, 17.2], [12.2, 13.4], [14.6, 13.6], [13.6, 9.4], [17, 11.4], [17.4, 7.6], [20.4, 10.6], [22.4, 7], [24.6, 10.6], [27.6, 8.2], [27.8, 11.6], [31.4, 11], [30, 14.2], [30.8, 17.2],
    [28.4, 14.6], [26.6, 16], [24.2, 13.8], [21.6, 16.2], [19.2, 13.8], [16.8, 15.8], [15.4, 14.4]], HAIR, { round: 0.45, hi: 0.3 });
  shape(c, [[22.4, 7.2], [24.4, 10.6], [23.6, 14], [21.6, 16.2], [20.6, 10.8]], MAG, { round: 0.4, lw: 0.35 });
  stroke(c, [[15.4, 11.6], [16.6, 13.2]], rgba('#b99bff', 0.5), 0.45); stroke(c, [[18.2, 9.6], [19, 11.6]], rgba('#b99bff', 0.5), 0.45);
  crown(c, ...p.crown);
  // face
  const brow = (pts) => stroke(c, pts, HAIR, 0.95);
  glow(c, 17.4, 21.6, 2, '#ff7a9a', 0.5); glow(c, 28.2, 21.6, 2, '#ff7a9a', 0.5);
  if (p.face === 'dizzy') {
    [19.9, 26.1].forEach((ex, i) => {
      ball(c, ex, 19.4, 2.1, 2.3, '#ffffff', { hi: 0, lo: 0.14, line: INK, lw: 0.35 });
      const sp = []; for (let t = 0; t <= 1.001; t += 0.05) { const a = t * TAU * 2 + i * 2, r = 0.2 + t * 1.45; sp.push([ex + Math.cos(a) * r, 19.4 + Math.sin(a) * r * 1.08]); }
      stroke(c, sp, INK, 0.42);
    });
    brow([[17.6, 17.2], [21.4, 16.2]]); brow([[24.6, 16.2], [28.4, 17.2]]);
    stroke(c, [[19.6, 23.2], [21.2, 22.4], [22.9, 23.6], [24.6, 22.4], [26.4, 23.3]], '#4a1436', 0.6, { smooth: true });
  } else {
    eye(c, 19.9, 19.3, 2.1, 0.45, 0.15, { iris: '#6a1fb4' }); eye(c, 26.1, 19.3, 2.1, 0.45, 0.15, { iris: '#6a1fb4' });
    if (p.face === 'shout') {
      const m = [19.6, 21.9, 23.4, 22.8, 27.4, 21.5, 27, 24.7, 23.2, 24.6, 20.2, 24.5];
      brow([[17.4, 16], [21.8, 17.5]]); brow([[24.2, 17.5], [28.6, 16]]);
      mouthPath(c, m); c.fillStyle = '#4a1436'; c.fill();
      within(c, (c) => mouthPath(c, m), (c) => { c.fillStyle = '#ffffff'; c.fillRect(19, 21, 9, 1.75); ball(c, 23.6, 25, 2, 1.2, '#ff7fa0', { flat: true, line: false }); });
      mouthPath(c, m); c.lineWidth = 0.45; c.lineJoin = 'round'; c.strokeStyle = '#3a1030'; c.stroke();
    } else {
      brow([[17.6, 16.3], [21.8, 17.4]]); brow([[24.4, 16.7], [28.4, 15.6]]);
      mouthPath(c, [19.8, 22.2, 23.6, 23.4, 27.6, 21.2, 26.8, 24.5, 23, 24.3, 20.4, 24.1]);
      c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 0.45; c.lineJoin = 'round'; c.strokeStyle = '#3a1030'; c.stroke();
    }
  }
  // front arm and its power
  limb(c, 26.4, 27.8, p.aR[0], p.aR[1], 1.9, 1.6, TUNIC); ball(c, p.aR[0], p.aR[1], 1.8, 1.8, SKIN, { lw: 0.4 });
  if (p.oR) darkOrb(c, p.oR[0], p.oR[1], p.oR[2], p.seed + 1, f === 2 ? { n: 7, reach: 1.3, a: 0.8, g: 1.7 } : {});
  c.restore();
  if (p.face === 'dizzy') {
    // stars going round his head, and the last wisps of fizzled power
    stroke(c, [[11.5, 6.4], [16, 4.2], [22, 3.6], [28, 4.4]], rgba('#ffe89a', 0.7), 0.45, { smooth: true });
    [[10.6, 7.4, 1.9, 0.3], [19.4, 3.6, 1.6, -0.2], [27.6, 5.6, 1.9, 0.5]].forEach(([x, y, r, rot]) => star(c, x, y, r, r * 0.48, 5, '#ffe14d', { rot: -Math.PI / 2 + rot, lw: 0.35, round: 0.2 }));
    [[12.8, 31.4, 1.5], [11.4, 28.6, 1.1], [33.6, 31.2, 1.4], [34.8, 28.4, 1]].forEach(([x, y, r]) => ball(c, x, y, r, r, '#b79bdc', { line: false, paint: rgba('#b79bdc', 0.6) }));
  }
}

function grumble(c, f) {
  const b = f ? -0.5 : 0, BODY = '#8061d6', FOOT = '#3d2470';
  ground(c, 12, 21.2, 8.5, 1.2, 0.24);
  const feet = f ? [[8.8, 20.2, 0], [16.2, 19.3, -0.35]] : [[8.2, 19.3, 0.35], [15.6, 20.2, 0]];
  feet.forEach(([x, y, r]) => ball(c, x, y, 2.7, 1.7, FOOT, { rot: r, hi: 0.3 }));
  glow(c, 13.6, 3.8 + b, 4, '#ffe14d', 0.5);
  star(c, 13.6, 3.6 + b, 2.3, 0.9, 4, '#ffe14d', { lw: 0.4, round: 0.15, rot: f ? 0.3 : -0.2 });
  blob(c, [[12, 14.4 + b, 7.8, 4.6], [6.4, 13.4 + b, 3.5], [9.2, 10.2 + b, 3.9], [14.4, 9.6 + b, 4.3], [18, 12.6 + b, 3.6]], BODY, { lo: 0.5, hi: 0.45 });
  gloss(c, 9, 8.6 + b, 2.4, 1.2, 0.45);
  eye(c, 11.2, 14 + b, 1.9, 0.5, 0.3); eye(c, 16.4, 14 + b, 1.9, 0.5, 0.3);
  stroke(c, [[8.8, 10.8 + b], [13, 12.7 + b]], '#2a1650', 1.1); stroke(c, [[19, 10.9 + b], [14.9, 12.7 + b]], '#2a1650', 1.1);
  stroke(c, [[12.2, 17.9 + b], [13.9, 16.9 + b], [15.7, 17.9 + b]], '#2a1650', 0.6, { smooth: true });
}

function zapbat(c, f) {
  const b = f ? -0.5 : 0.5, BODY = '#7440d6', WING = '#c66bff';
  glow(c, 12, 9.5, 9, VIO, 0.28);
  const up = [[9.4, 9.4], [5.6, 2.6], [4.8, 6], [1.4, 4.2], [3, 8], [1.2, 10.2], [4.4, 10.6], [5.2, 13], [8.8, 11.6]];
  const down = [[9.4, 8.6], [5, 7.6], [1.3, 10.6], [3.9, 11.4], [2.2, 15], [5.6, 13.4], [6.2, 16.6], [8.4, 13], [9.4, 12]];
  const wing = (f ? down : up).map(([x, y]) => [x, y + b]);
  shape(c, wing, WING, { round: 0.3, lo: 0.3 }); shape(c, wing.map(([x, y]) => [24 - x, y]), WING, { round: 0.3, lo: 0.45 });
  shape(c, [[8.2, 6.6 + b], [8, 2.2 + b], [11.4, 5 + b]], BODY, { round: 0.4 }); shape(c, [[15.8, 6.6 + b], [16, 2.2 + b], [12.6, 5 + b]], BODY, { round: 0.4 });
  ball(c, 12, 9.6 + b, 5, 4.8, BODY, { hi: 0.45 }); gloss(c, 9.8, 7 + b, 1.8, 1, 0.5);
  eye(c, 11, 9.2 + b, 1.65, 0.5, 0.1); eye(c, 14.8, 9.2 + b, 1.65, 0.5, 0.1);
  stroke(c, [[10.8, 12 + b], [12.9, 12.9 + b], [15, 12 + b]], '#2a1650', 0.5, { smooth: true });
  c.fillStyle = '#ffffff'; [[11.6, 12.5], [13.8, 12.6]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x, y + b); c.lineTo(x + 0.9, y + b); c.lineTo(x + 0.45, y + 1.1 + b); c.closePath(); c.fill(); });
  const R = rng(f ? 21 : 3);
  bolt(c, 12, 14.6 + b, 12 + (f ? -1.4 : 1.4), 17 + b * 0.4, R, 0.45, '#ffe14d');
}

/** One jagged crystal: pts[0] is its tip. Dark at the foot, lit on its left face. */
function crystal(c, pts, col = '#4b2a8a') {
  const ys = pts.map((q) => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), xs = pts.map((q) => q[0]), x0 = Math.min(...xs);
  shape(c, pts, col, { round: 0.25, paint: linear(c, 0, y0, 0, y1, [[0, lighten(col, 0.25)], [0.5, col], [1, '#1b0e30']]), line: '#140a24' });
  within(c, (c) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }, (c) => {
    c.fillStyle = linear(c, 0, y0, 0, y1, [[0, rgba('#e6bcff', 0.45)], [1, rgba('#e6bcff', 0.04)]]); c.fillRect(x0, y0, pts[0][0] - x0, y1 - y0);
    stroke(c, [[pts[0][0], y0 + 0.6], [pts[0][0] - 0.4, y1]], rgba('#f1dcff', 0.4), 0.35);
  });
}
function throne(c) {
  glow(c, 18, 20, 21, VIO, 0.4); ground(c, 18, 47, 16, 1.4, 0.25);
  crystal(c, [[3.6, 18], [6.8, 23], [7, 38], [1.6, 38], [1.4, 24]]); crystal(c, [[32.6, 16], [34.8, 22], [34.4, 38], [29.4, 38], [30, 21]]);
  crystal(c, [[9.4, 7], [13.6, 14], [13.4, 36], [6.2, 36], [5.8, 15]], '#59329e'); crystal(c, [[27, 5.4], [30.8, 13.6], [30, 36], [22.8, 36], [23.2, 12.6]], '#4b2a8a');
  crystal(c, [[18, 1.4], [23.4, 10], [22.6, 36], [13.6, 36], [12.8, 10.4]], '#6238ae');
  glow(c, 18, 3, 4, MAG, 0.5); glow(c, 9.4, 8, 3, MAG, 0.4); glow(c, 27, 6.4, 3, MAG, 0.4);
  // the seat: a padded back with a scribbled crown, a cushion, crystal arms
  box(c, 11, 15, 14, 16, 3.4, '#3a2260'); box(c, 12.4, 16.4, 11.2, 12.6, 2.6, '#b03fd0', { lo: 0.45 });
  at(c, 18, 22.4, -0.14, 0.62, 0.62, (c) => shape(c, CROWN, GOLD, { round: 0.5, lw: 0.6 }));
  box(c, 5.4, 33.6, 25.2, 13.6, 2.2, '#2e1a52', { hi: 0.3 });
  stroke(c, [[7.4, 39.4], [28.6, 39.4]], rgba(VIO, 0.8), 0.7); star(c, 18, 43.2, 2.2, 1, 5, MAG, { lw: 0.35 });
  box(c, 8, 29.6, 20, 5, 2.4, '#d24be0', { lo: 0.4 }); gloss(c, 12.4, 31, 3.4, 0.9, 0.45, 0);
  crystal(c, [[5.6, 24.4], [9.2, 28.4], [9.6, 38.4], [3.4, 38.4], [3.6, 28]], '#59329e'); crystal(c, [[30.4, 24.4], [32.6, 28], [32.8, 38.4], [26.6, 38.4], [27, 28.4]], '#4b2a8a');
  // a game controller left on the cushion
  at(c, 18.6, 29.4, -0.1, 1, 1, (c) => {
    blob(c, [[-2.7, 0.5, 1.9, 2.1], [2.7, 0.5, 1.9, 2.1], [0, -0.3, 3, 1.5]], '#e9e4f5', { lo: 0.3, lw: 0.4 });
    stroke(c, [[-3.5, -0.1], [-2, -0.1]], INK, 0.55); stroke(c, [[-2.75, -0.85], [-2.75, 0.65]], INK, 0.55);
    ball(c, 2.2, 0.3, 0.55, 0.55, '#ff5a6e', { flat: true, line: false }); ball(c, 3.3, -0.5, 0.55, 0.55, '#4fd08a', { flat: true, line: false });
  });
  // a pile of comic books on the floor
  [[28.6, 46, 9.6, 1.9, '#4fb6ff', 0.03], [28.2, 44.2, 9, 1.8, '#ffd23f', -0.06], [29, 42.4, 8.6, 1.8, '#ff6a5a', 0.08]].forEach(([x, y, w, h, col, rot]) => at(c, x, y, rot, 1, 1, (c) => {
    box(c, -w / 2, -h / 2, w, h, 0.5, col, { lw: 0.4 }); stroke(c, [[-w / 2 + 0.6, h / 2 - 0.45], [w / 2 - 0.6, h / 2 - 0.45]], '#ffffff', 0.4);
  }));
  at(c, 29.4, 40.4, -0.2, 1, 1, (c) => { box(c, -3.6, -1.1, 7.2, 2.2, 0.5, '#8fe06a', { lw: 0.4 }); star(c, 0, 0, 0.95, 0.45, 5, '#ffffff', { line: false, round: 0.1 }); });
}

/** Lord Mayhem's storm fortress, far away: crooked spiky towers on a thundercloud. */
function stormfort(c) {
  const STONE = '#55389c', EDGE = '#160b2a', ROOF = '#3a2170', CLOUD = '#3b2a66';
  const lit = (c, x, y, w, h) => {
    glow(c, x + w / 2, y + h / 2, w * 1.7, MAG, 0.6);
    archPath(c, x, y, w, h); c.fillStyle = linear(c, 0, y, 0, y + h, [[0, '#ffe0ff'], [1, '#e860ff']]); c.fill(); c.lineWidth = 0.5; c.strokeStyle = EDGE; c.stroke();
  };
  // a tower leaning by `rot`, with a bent spike of a roof; wins: [x, height above the foot]; o.flag adds the zigzag flag
  const tower = (x, by, w, h, rot, rh, bend, wins, o = {}) => at(c, x, by, rot, 1, 1, (c) => {
    box(c, -w / 2, -h, w, h + 5, 1.4, STONE, { paint: cylDark(c, -w / 2, w, STONE), line: EDGE });
    for (let y = -h + 9; y < -2; y += 9) stroke(c, [[-w / 2 + 1, y], [w / 2 - 1, y]], rgba('#12102e', 0.22), 0.5);
    wins.forEach(([wx, wy]) => lit(c, wx - 1.8, -wy - 3, 3.6, 6));
    if (o.patch) { at(c, o.patch[0], -o.patch[1], 0.3, 1, 1, (c) => { box(c, -2.4, -2, 4.8, 4, 0.6, '#8a6ad0', { lw: 0.4, line: EDGE }); [[-2.4, -1], [-2.4, 1], [2.4, -1], [2.4, 1]].forEach(([px, py]) => stroke(c, [[px - 0.8, py], [px + 0.8, py]], EDGE, 0.4)); }); }
    if (o.flag) {
      const fx = bend, fy = -h - rh;
      stroke(c, [[fx, fy + 1.5], [fx + 0.4, fy - 9]], EDGE, 1.1); stroke(c, [[fx, fy + 1.5], [fx + 0.4, fy - 9]], '#8a6ad0', 0.5);
      shape(c, [[fx + 0.6, fy - 8.6], [fx + 12.4, fy - 7.4], [fx + 9.6, fy - 4.6], [fx + 12.6, fy - 1.6], [fx + 0.6, fy - 1]], VIO, { round: 0.4, line: EDGE });
      stroke(c, [[fx + 2.4, fy - 6.4], [fx + 4.8, fy - 3.2], [fx + 6.2, fy - 6], [fx + 8.8, fy - 3]], '#ffe14d', 0.95);
    }
    c.beginPath(); c.moveTo(-w / 2 - 2.2, -h + 0.6); c.quadraticCurveTo(-w * 0.1, -h - rh * 0.42, bend, -h - rh); c.quadraticCurveTo(w * 0.34, -h - rh * 0.36, w / 2 + 2.2, -h + 0.6); c.quadraticCurveTo(0, -h + 3.4, -w / 2 - 2.2, -h + 0.6); c.closePath();
    fin(c, ROOF, 0, 0, 1, 1, { paint: linear(c, -w / 2 - 2, 0, w / 2 + 2, 0, [[0, '#5a3aa6'], [0.3, '#8058d0'], [0.7, ROOF], [1, '#1e0f3c']]), line: EDGE });
  });
  const teeth = (x0, x1, y, n, h) => { const w = (x1 - x0) / n; for (let i = 0; i < n; i++) shape(c, [[x0 + w * i + 0.3, y + 0.6], [x0 + w * (i + 0.5), y - h], [x0 + w * (i + 1) - 0.3, y + 0.6]], STONE, { round: 0.4, line: EDGE, paint: linear(c, x0 + w * i, 0, x0 + w * (i + 1), 0, [[0, lighten(STONE, 0.2)], [1, darken(STONE, 0.4)]]) }); };
  glow(c, 75, 66, 64, VIO, 0.32);
  // the thundercloud it sits on (its back half)
  blob(c, [[75, 113, 64, 15], [20, 110, 13], [38, 103, 15], [60, 100, 14], [86, 99, 15], [110, 102, 15], [131, 109, 13], [48, 119, 18, 9.5], [102, 119, 20, 9.5]], CLOUD, { hi: 0.3, lo: 0.6, line: EDGE });
  // towers at the back, then the walls and the keep in front
  tower(75, 66, 19, 30, -0.05, 23, 2.4, [[0, 20]], { flag: true });
  tower(22, 106, 13, 34, -0.12, 19, -2.6, [[0.4, 24]]);
  tower(129, 106, 12, 28, 0.15, 17, 2.8, [[-0.2, 19]]);
  crystal(c, [[8, 86], [12.6, 94], [12, 110], [5, 110], [4.6, 95]], '#59329e'); crystal(c, [[142, 90], [145.6, 97], [145, 112], [139, 112], [139.4, 97]], '#4b2a8a');
  box(c, 26, 84, 98, 24, 1.6, STONE, { paint: linear(c, 0, 84, 0, 108, [[0, lighten(STONE, 0.12)], [1, darken(STONE, 0.45)]]), line: EDGE });
  teeth(27, 123, 84, 14, 4.6);
  tower(43, 106, 15, 56, 0.07, 24, 3, [[0.2, 44], [-0.4, 28]], { patch: [2.6, 14] });
  tower(108, 106, 15, 48, -0.09, 22, -3.2, [[0, 37], [0.4, 22]]);
  box(c, 54, 60, 42, 48, 2, STONE, { paint: cylDark(c, 54, 42, STONE), line: EDGE });
  teeth(54, 96, 60, 6, 6);
  // the keep's two round windows and wide glowing gate make a goofy face
  [65.4, 84.6].forEach((x) => { glow(c, x, 73, 7, MAG, 0.6); ball(c, x, 73, 3.7, 3.7, '#f7a8ff', { line: EDGE, paint: linear(c, 0, 69, 0, 77, [[0, '#ffe6ff'], [1, '#e860ff']]) }); });
  stroke(c, [[59.6, 66.2], [69.6, 69]], EDGE, 2.2); stroke(c, [[90.4, 66.2], [80.4, 69]], EDGE, 2.2);
  stroke(c, [[59.6, 65.9], [69.6, 68.7]], '#7a58c8', 0.9); stroke(c, [[90.4, 65.9], [80.4, 68.7]], '#7a58c8', 0.9);
  glow(c, 75, 96, 15, MAG, 0.5);
  archPath(c, 65, 83, 20, 26); c.fillStyle = linear(c, 0, 83, 0, 108, [[0, '#ffd8ff'], [1, '#d44cf0']]); c.fill(); c.lineWidth = 0.6; c.strokeStyle = EDGE; c.stroke();
  within(c, (c) => archPath(c, 65, 83, 20, 26), (c) => { [69, 75, 81].forEach((x) => stroke(c, [[x, 83], [x, 110]], rgba('#2a1650', 0.75), 1.1)); stroke(c, [[64, 93], [86, 93]], rgba('#2a1650', 0.75), 1.1); });
  // a crooked pipe puffing a little purple cloud
  at(c, 91, 60, 0.25, 1, 1, (c) => { box(c, -1.8, -9, 3.6, 10, 0.8, STONE, { paint: cylDark(c, -1.8, 3.6, STONE), line: EDGE }); box(c, -2.6, -10.4, 5.2, 2.4, 0.9, '#7a58c8', { line: EDGE }); });
  blob(c, [[95.6, 45.4, 2.6], [98.8, 43.4, 2.2], [97.4, 40.2, 1.6]], '#b79bdc', { lo: 0.3, lw: 0.4, line: '#4a3478' });
  // the front of the thundercloud, with a flash of lightning inside it
  blob(c, [[28, 114, 13], [50, 111, 12], [75, 112.5, 13.5], [99, 111, 12], [122, 114, 13], [75, 121, 58, 8.4]], '#4a3780', { hi: 0.36, lo: 0.62, line: EDGE });
  gloss(c, 44, 104, 7, 2.6, 0.22, -0.2); gloss(c, 94, 103.6, 7, 2.6, 0.18, -0.2);
  [[30, 113], [118, 112]].forEach(([x, y], i) => {
    glow(c, x + 1, y + 6, 8, '#ffe14d', 0.4);
    shape(c, [[x + 1.6, y], [x - 2.4, y + 6.4], [x + 0.6, y + 6.6], [x - 1.4, y + 13], [x + 4.2, y + 4.8], [x + 1.4, y + 4.6], [x + 4, y]].map(([px, py]) => [i ? 2 * x - px + 2 : px, py]), '#ffe14d', { round: 0.2, lw: 0.4 });
  });
}

// ---------------------------------------------------------------- the village

/** A round door with a golden rim, standing on y = by. */
function roundDoor(c, cx, by, r, col = '#5aa4ea') {
  ball(c, cx, by - r * 1.08, r, r * 1.08, GOLD);
  ball(c, cx, by - r * 1.08, r * 0.76, r * 0.84, col, { lw: 0.4 });
  stroke(c, [[cx, by - r * 1.9], [cx, by - r * 0.26]], rgba('#12102e', 0.25), 0.4);
  ball(c, cx + r * 0.38, by - r, 0.6, 0.6, GOLD_L, { lw: 0.3 });
}
function roundWindow(c, cx, cy, r) {
  ball(c, cx, cy, r, r, GOLD); ball(c, cx, cy, r * 0.7, r * 0.7, '#bfe6ff', { lw: 0.35, paint: linear(c, 0, cy - r, 0, cy + r, [[0, '#e9f8ff'], [1, '#86c4f2']]) });
  stroke(c, [[cx - r * 0.7, cy], [cx + r * 0.7, cy]], GOLD_D, 0.4); stroke(c, [[cx, cy - r * 0.7], [cx, cy + r * 0.7]], GOLD_D, 0.4);
}
function roofLines(c, pathFn, rows) {
  within(c, pathFn, (c) => rows.forEach((pts) => stroke(c, pts, rgba(GOLD_D, 0.55), 0.45, { smooth: true })));
}
function cloudhouse(c, f) {
  const wall = (x, y, w, h) => box(c, x, y, w, h, 2.6, WALL, { lo: 0.24 });
  puff(c, 1.5, 29.5, 43, 12, CW, { seed: 11 + f * 7, lo: 0.2 });
  if (f === 0) {
    // a wide cottage under a golden dome
    wall(10.5, 17, 25, 17.5);
    const dome = (c) => { c.beginPath(); c.moveTo(7.6, 19.4); c.bezierCurveTo(7.6, 3.6, 38.4, 3.6, 38.4, 19.4); c.quadraticCurveTo(23, 22.4, 7.6, 19.4); c.closePath(); };
    dome(c); fin(c, GOLD, 7.6, 6, 30.8, 15, { hi: 0.5 });
    roofLines(c, dome, [[[8, 15], [23, 18.4], [38, 15]], [[11, 10.6], [23, 13.6], [35, 10.6]]]);
    gloss(c, 15.4, 10.6, 5, 2.2, 0.55);
    stroke(c, [[23, 7.8], [23, 4.4]], GOLD_D, 0.8); ball(c, 23, 3.6, 1.5, 1.5, GOLD_L);
    roundDoor(c, 19.2, 34.6, 4.6); roundWindow(c, 30, 26.4, 2.9);
  } else if (f === 1) {
    // a tall house with a pointed roof and a little side room
    wall(29.2, 24.4, 9.4, 10);
    const cone2 = (c) => { c.beginPath(); c.moveTo(27.6, 25.6); c.quadraticCurveTo(32, 23, 33.9, 16.6); c.quadraticCurveTo(35.8, 23, 40.2, 25.6); c.quadraticCurveTo(33.9, 27, 27.6, 25.6); c.closePath(); };
    cone2(c); fin(c, GOLD, 27.6, 16.6, 12.6, 9.6, { hi: 0.5 });
    roundWindow(c, 34, 30.2, 1.9);
    wall(14.4, 15, 17.2, 19.6);
    const cone = (c) => { c.beginPath(); c.moveTo(10.6, 17.2); c.quadraticCurveTo(19.6, 12.6, 23, 2.2); c.quadraticCurveTo(26.4, 12.6, 35.4, 17.2); c.quadraticCurveTo(23, 20, 10.6, 17.2); c.closePath(); };
    cone(c); fin(c, GOLD, 10.6, 2.2, 24.8, 16.4, { hi: 0.5 });
    roofLines(c, cone, [[[12, 13.6], [23, 16.2], [34, 13.6]], [[16, 9], [23, 11], [30, 9]]]);
    gloss(c, 19.4, 11.4, 1.6, 3.2, 0.35, 0.5);
    ball(c, 23, 2.6, 1.3, 1.3, GOLD_L);
    roundWindow(c, 23, 21.6, 2.5); roundDoor(c, 23, 34.6, 4.1, '#e8798f');
  } else {
    // a long house under a wavy roof, with a chimney puffing a tiny cloud
    box(c, 11.6, 5.4, 4.6, 8, 1, WALL, { lo: 0.24 }); box(c, 10.8, 4.6, 6.2, 2.2, 1, GOLD);
    blob(c, [[14.6, 2.6, 1.5], [16.6, 2, 1.2]], CW, { lo: 0.15, lw: 0.35 });
    wall(7.6, 18.6, 30.8, 16);
    const wave = (c) => {
      c.beginPath(); c.moveTo(4.6, 20); c.bezierCurveTo(4.6, 10.4, 12.6, 6.6, 18.4, 10.8); c.bezierCurveTo(22, 13.4, 24.4, 5.6, 31, 5.6); c.bezierCurveTo(37.4, 5.6, 41.4, 11.6, 41.4, 20);
      for (let i = 0; i < 5; i++) c.arc(41.4 - 3.68 * (2 * i + 1), 20, 3.68, 0, Math.PI, false);
      c.closePath();
    };
    wave(c); fin(c, GOLD, 4.6, 5.6, 36.8, 18, { hi: 0.5 });
    roofLines(c, wave, [[[5, 17], [12, 13.6], [18.6, 16.6], [26, 12.4], [34, 12], [41, 16.6]]]);
    gloss(c, 11.4, 11.2, 3.6, 1.6, 0.5); gloss(c, 28.6, 8.6, 4, 1.5, 0.45, -0.2);
    roundWindow(c, 13.4, 28, 2.6); roundDoor(c, 23, 34.6, 4.3, '#58b98a'); roundWindow(c, 32.6, 28, 2.6);
  }
  // the front of the cloud it sits on
  puff(c, 3, 33.6, 19, 8, CW, { seed: 5 + f, lo: 0.14, line: false }); puff(c, 23, 34.2, 20, 7.4, CW, { seed: 9 + f, lo: 0.14, line: false });
}

function palace(c) {
  const cx = 66;
  const mirror = (draw) => { draw(c); c.save(); c.translate(cx * 2, 0); c.scale(-1, 1); draw(c); c.restore(); };
  const tower = (c, x, y, w, h) => box(c, x, y, w, h, 1.4, WALL, { paint: cyl(c, x, w, WALL) });
  const band = (c, x, y, w, h = 2.4) => box(c, x, y, w, h, h / 2, GOLD, { paint: linear(c, 0, y, 0, y + h, [[0, GOLD_L], [0.55, GOLD], [1, GOLD_D]]) });
  const dome = (c, x, by, rx, ry) => {
    c.beginPath(); c.moveTo(x - rx, by); c.bezierCurveTo(x - rx * 1.16, by - ry * 0.62, x - rx * 0.5, by - ry * 0.92, x, by - ry); c.bezierCurveTo(x + rx * 0.5, by - ry * 0.92, x + rx * 1.16, by - ry * 0.62, x + rx, by); c.closePath();
    fin(c, GOLD, x - rx, by - ry, rx * 2, ry * 1.5, { hi: 0.55 });
    within(c, (c) => { c.beginPath(); c.rect(x - rx * 1.2, by - ry, rx * 2.4, ry); }, (c) => [-0.5, 0, 0.5].forEach((k) => stroke(c, [[x + k * rx * 0.3, by - ry * 0.98], [x + k * rx * 1.25, by - ry * 0.5], [x + k * rx * 1.1, by]], rgba(GOLD_D, 0.5), 0.45, { smooth: true })));
    gloss(c, x - rx * 0.42, by - ry * 0.58, rx * 0.3, ry * 0.2, 0.6);
  };
  const cone = (c, x, by, hw, h) => {
    c.beginPath(); c.moveTo(x - hw, by); c.quadraticCurveTo(x - hw * 0.3, by - h * 0.4, x, by - h); c.quadraticCurveTo(x + hw * 0.3, by - h * 0.4, x + hw, by); c.quadraticCurveTo(x, by + 2.4, x - hw, by); c.closePath();
    fin(c, GOLD, x - hw, by - h, hw * 2, h, { hi: 0.55 });
    gloss(c, x - hw * 0.28, by - h * 0.4, hw * 0.2, h * 0.2, 0.5, 0.4);
  };
  const win = (c, x, y, w, h) => {
    archPath(c, x - 0.7, y - 0.7, w + 1.4, h + 1.4); fin(c, GOLD, x, y, w, h, { lw: 0.4 });
    archPath(c, x, y, w, h); fin(c, SKY, x, y, w, h, { lw: 0.35, line: GOLD_D, paint: linear(c, 0, y, 0, y + h, [[0, '#eaf8ff'], [1, '#79bdf0']]) });
  };
  const banner = (c, x, y, w, h) => {
    stroke(c, [[x - 1.2, y], [x + w + 1.2, y]], GOLD_D, 1.3); stroke(c, [[x - 1.2, y], [x + w + 1.2, y]], GOLD_L, 0.6);
    shape(c, [[x, y + 0.4], [x + w, y + 0.4], [x + w, y + h], [x + w / 2, y + h - 3.4], [x, y + h]], '#4f7fdc', { round: 0.3, lo: 0.3 });
    stroke(c, [[x + 1, y + 2.2], [x + w - 1, y + 2.2]], GOLD, 0.7);
    sun(c, x + w / 2, y + h * 0.48, w * 0.36);
  };
  glow(c, cx, 60, 62, '#fff2b8', 0.35);
  // the tall towers at the back, with their domes
  mirror((c) => {
    tower(c, 34, 38, 13, 50); win(c, 38.3, 45, 4.4, 8);
    band(c, 32.8, 36.6, 15.4); dome(c, 40.5, 37, 7.6, 11);
    stroke(c, [[40.5, 26.4], [40.5, 20.6]], GOLD_D, 0.9); ball(c, 40.5, 19.6, 1.6, 1.6, GOLD_L);
  });
  // the great dome in the middle with the sun on its spire
  tower(c, 51, 46, 30, 18);
  [55.5, 63.3, 71.1].forEach((x) => win(c, x, 50.4, 5.4, 8.6));
  band(c, 49.4, 44.4, 33.2, 2.8); dome(c, cx, 45, 17.4, 22);
  box(c, 63.2, 18.6, 5.6, 5.4, 1, WALL, { paint: cyl(c, 63.2, 5.6, WALL) }); band(c, 62.2, 17.6, 7.6, 1.8);
  stroke(c, [[cx, 17.6], [cx, 10.4]], GOLD_D, 1); glow(c, cx, 6.6, 9, '#fff0a0', 0.6); sun(c, cx, 6.6, 5, { n: 10 });
  // the outer towers with pointed roofs and little flags
  mirror((c) => {
    tower(c, 5.6, 58, 14.4, 53); win(c, 10.4, 66, 4.8, 9); win(c, 10.4, 82, 4.8, 8);
    band(c, 4.4, 56.6, 16.8); cone(c, 12.8, 57, 9.8, 24);
    stroke(c, [[12.8, 33.6], [12.8, 27]], GOLD_D, 0.8); shape(c, [[13, 27.2], [18.6, 28.8], [13, 30.6]], '#4f7fdc', { round: 0.3, lw: 0.4 });
  });
  // the low wings and the main hall
  mirror((c) => {
    box(c, 17.6, 80, 16, 31, 1.4, WALL, { lo: 0.26 }); band(c, 16.4, 78.4, 18, 2.6);
    [19.6, 24.2, 28.8].forEach((x) => ball(c, x + 1.4, 77.6, 1.3, 1.3, GOLD_L, { lw: 0.35 }));
    win(c, 22.2, 87, 6.4, 12);
  });
  box(c, 30, 62, 72, 49, 2, WALL, { lo: 0.26 }); band(c, 28.4, 60.2, 75.2, 3.4);
  for (let x = 32.5; x < 100; x += 6.1) ball(c, x + 0.6, 59.4, 1.5, 1.5, GOLD_L, { lw: 0.35 });
  mirror((c) => {
    win(c, 31.8, 72, 5, 10.4); banner(c, 39.4, 68.6, 8.4, 25);
    box(c, 49.2, 76, 4, 35, 1.2, WALL, { paint: cyl(c, 49.2, 4, WALL) }); band(c, 48.2, 74.4, 6, 2.2); band(c, 48.2, 107.6, 6, 2.2);
    win(c, 33, 96, 4.4, 8); win(c, 41.4, 98, 4.4, 7);
  });
  // the big arched doorway, glowing from inside, under a sun
  archPath(c, 52.6, 73.6, 26.8, 37.4); fin(c, GOLD, 52.6, 73.6, 26.8, 37.4, { hi: 0.5 });
  archPath(c, 55, 76, 22, 35); fin(c, '#b06a2a', 55, 76, 22, 35, { line: GOLD_D, lw: 0.5, paint: linear(c, 0, 76, 0, 111, [[0, '#8c4f24'], [0.55, '#d98a36'], [1, '#ffd77a']]) });
  within(c, (c) => archPath(c, 55, 76, 22, 35), (c) => { glow(c, cx, 108, 15, '#fff3c0', 0.9); stroke(c, [[cx, 77], [cx, 111]], rgba('#5a2f14', 0.3), 0.5); });
  glow(c, cx, 67.6, 8, '#fff0a0', 0.5); sun(c, cx, 67.6, 4.4, { n: 10 });
  // steps and the clouds the palace rests on
  shape(c, [[57.6, 109.6], [74.4, 109.6], [78.6, 116.6], [53.4, 116.6]], '#e8798f', { round: 0.3, lo: 0.25, line: false });
  box(c, 22, 108.6, 31.5, 3.6, 1.2, CREAM, { lo: 0.2 }); box(c, 78.5, 108.6, 31.5, 3.6, 1.2, CREAM, { lo: 0.2 });
  box(c, 14, 111.6, 38.6, 5.4, 1.2, WALL, { lo: 0.22 }); box(c, 79.4, 111.6, 38.6, 5.4, 1.2, WALL, { lo: 0.22 });
  stroke(c, [[54.4, 112.2], [77.6, 112.2]], rgba('#9a3a52', 0.35), 0.45);
  stroke(c, [[57.2, 109.8], [53.2, 116.4]], GOLD, 0.7); stroke(c, [[74.8, 109.8], [78.8, 116.4]], GOLD, 0.7);
  puff(c, 0.8, 104, 27, 12.4, CW, { seed: 4, lo: 0.16 }); puff(c, 104.2, 104, 27, 12.4, CW, { seed: 8, lo: 0.16 });
  puff(c, 20, 109.6, 22, 7, CW, { seed: 3, lo: 0.12, line: false }); puff(c, 90, 109.6, 22, 7, CW, { seed: 6, lo: 0.12, line: false });
}

/** The cloud island the village stands on, seen from the air. Its level top is 14 units below the top of the frame. */
function cloudbank(c) {
  const TOP = 14, R = rng(42), low = [], mid = [];
  for (let x = 17; x <= 183; x += 13.8) { const r = 11 + R() * 4.6; low.push([x + (R() - 0.5) * 3, Math.min(58.6 - r, 39 + R() * 7), r]); }
  for (let x = 20; x <= 180; x += 20) { const r = 8 + R() * 3; mid.push([x + (R() - 0.5) * 6, 31 + R() * 4, r]); }
  const ends = [[9.6, 36, 8.6], [190.4, 36, 8.6], [9, 24.4, 7.4], [191, 24.4, 7.4]];
  const path = (c) => {
    c.beginPath(); c.moveTo(12, TOP); c.lineTo(188, TOP); c.arcTo(196, TOP, 196, TOP + 8, 8); c.lineTo(196, 41); c.lineTo(4, 41); c.lineTo(4, TOP + 8); c.arcTo(4, TOP, 12, TOP, 8); c.closePath();
    [...low, ...ends].forEach(([x, y, r]) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); });
  };
  path(c); c.lineWidth = 1; c.lineJoin = 'round'; c.strokeStyle = darken(CW, 0.34); c.stroke();
  c.fillStyle = linear(c, 0, TOP, 0, 59, [[0, '#fff7dc'], [0.3, '#fffdf7'], [0.7, '#eeeaf6'], [1, '#c9c1e3']]); c.fill();
  within(c, path, (c) => {
    // each lump is white on top and shaded underneath, so the ones in front stand out softly from those behind
    const lump = ([x, y, r], lo) => ball(c, x, y, r, r, CW, { paint: linear(c, 0, y - r, 0, y + r, [[0, '#fffdf7'], [0.4, '#f8f4f9'], [1, lo]]), line: false });
    low.forEach((p, i) => { if (i % 2 === 0) lump(p, '#b9b0da'); }); low.forEach((p, i) => { if (i % 2) lump(p, '#c4bbe1'); });
    ends.slice(0, 2).forEach((p) => lump(p, '#cfc7e6'));
    mid.forEach((p) => lump(p, '#e6e0f2'));
    // the soft golden light along the top
    c.fillStyle = linear(c, 0, TOP, 0, TOP + 15, [[0, rgba('#ffd35c', 0.8)], [0.35, rgba('#ffe08a', 0.4)], [1, rgba('#ffe9a8', 0)]]); c.fillRect(0, TOP, 200, 15);
    stroke(c, [[4, TOP + 0.9], [196, TOP + 0.9]], rgba('#fff8d6', 0.95), 0.8);
  });
}

function goldtree(c) {
  ground(c, 15, 42.8, 10, 1.4, 0.2);
  limb(c, 15.4, 28.6, 9.6, 21.4, 1.3, 0.9, CW, { lo: 0.26 }); limb(c, 15.6, 28, 21.2, 21, 1.3, 0.9, CW, { lo: 0.26 });
  c.beginPath(); c.moveTo(11.4, 43); c.quadraticCurveTo(13.6, 41, 13.8, 34); c.lineTo(14.2, 22); c.lineTo(17, 22); c.lineTo(17.2, 34); c.quadraticCurveTo(17.4, 41, 19.6, 43); c.closePath();
  fin(c, CW, 11.4, 22, 8.2, 21, { paint: cyl(c, 12.6, 6, CW) });
  [[14.2, 30.4, 15.8, 30.8], [15.4, 35.4, 17, 35], [14, 38.6, 15.4, 39]].forEach(([a, b, d, e]) => stroke(c, [[a, b], [d, e]], rgba('#8a86a6', 0.7), 0.45));
  blob(c, [[15, 13.2, 9.4], [7.8, 16.6, 5.6], [22.2, 16.6, 5.6], [10.2, 8.6, 5.4], [19.6, 8.2, 5.6], [15, 19.6, 6]], GOLD, { hi: 0.5, lo: 0.42 });
  blob(c, [[10.6, 9, 3.6], [15.4, 7.4, 3.2], [8.4, 14.4, 3], [13.6, 12.6, 3.4]], GOLD_L, { line: false, paint: rgba('#fff0a8', 0.55) });
  const R = rng(31);
  for (let i = 0; i < 16; i++) {
    const a = R() * TAU, d = Math.sqrt(R()) * 8.6, x = 15 + Math.cos(a) * d * 1.2, y = 13.6 + Math.sin(a) * d;
    ball(c, x, y, 1.15, 0.7, GOLD, { rot: R() * 3, line: false, paint: rgba(x + y > 30 ? '#b8760f' : '#fff6c8', 0.6) });
  }
  gloss(c, 10.4, 8, 3.4, 1.8, 0.5);
}

function cloudlamp(c) {
  ground(c, 6, 29, 4.6, 0.9, 0.2);
  box(c, 5.2, 10, 1.6, 18, 0.7, GOLD, { paint: cyl(c, 5.2, 1.6, GOLD), lw: 0.4 });
  box(c, 3.2, 26.6, 5.6, 2.8, 1.1, GOLD); ball(c, 6, 26.2, 1.9, 1.1, GOLD_L, { lw: 0.4 });
  ball(c, 6, 17.6, 1.3, 0.8, GOLD_L, { lw: 0.35 }); ball(c, 6, 10.6, 1.7, 1, GOLD_L, { lw: 0.4 });
  glow(c, 6, 6, 6, '#fff0a0', 0.75);
  star(c, 6, 6, 4.7, 3, 8, GOLD, { round: 0.15, lw: 0.4 });
  const g = c.createRadialGradient(5.2, 5.2, 0.2, 6, 6, 3);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#fff3a8'); g.addColorStop(1, '#ffc94a');
  ball(c, 6, 6, 2.9, 2.9, GOLD_L, { paint: g, line: GOLD_D, lw: 0.4 });
  gloss(c, 5, 4.9, 1.1, 0.7, 0.8);
}

const RAINBOW = ['#ff7a8a', '#ffb05a', '#ffe36a', '#8fe08a', '#6fc8ff', '#b79bff'];
function fountain(c, f) {
  ground(c, 20, 29, 17, 1.4, 0.2);
  // the bowl's far rim and the pool of mist
  ball(c, 20, 21.4, 16.2, 2.9, darken(GOLD, 0.22)); ball(c, 20, 21.7, 14.6, 2.1, '#eef8ff', { line: false, paint: linear(c, 5, 0, 35, 0, RAINBOW.map((col, i) => [i / 5, lighten(col, 0.55)])) });
  // the rainbow mist, arching out of the top
  glow(c, 20, 9, 8, '#ffffff', 0.5);
  c.save(); c.lineCap = 'round';
  [-1, 1].forEach((k) => RAINBOW.forEach((col, i) => {
    const j = f ? 5 - i : i, reach = 5.4 + j * 1.5 + (f ? 0.35 : 0);
    c.beginPath(); c.moveTo(20 + k * 0.6, 8.6); c.quadraticCurveTo(20 + k * reach * 0.95, 1.4 + j * 0.9, 20 + k * reach, 21);
    c.lineWidth = 1.5; c.strokeStyle = rgba(col, f ? 0.62 : 0.5); c.stroke();
  }));
  c.restore();
  glow(c, 9.4, 20.6, 5, '#ffffff', 0.55); glow(c, 30.6, 20.6, 5, '#ffffff', 0.55);
  const R = rng(f ? 77 : 12);
  for (let i = 0; i < 9; i++) { const x = 5 + R() * 30, y = 3 + R() * 16, r = 0.35 + R() * 0.4; star(c, x, y, r * 2.2, r * 0.6, 4, '#ffffff', { line: false, flat: true, round: 0.05 }); }
  // the golden stem and top cup
  box(c, 18.6, 11, 2.8, 11.4, 1, GOLD, { paint: cyl(c, 18.6, 2.8, GOLD), lw: 0.4 });
  ball(c, 20, 11.4, 5.2, 1.7, GOLD); ball(c, 20, 10.9, 3.9, 0.9, lighten(RAINBOW[4], 0.5), { lw: 0.3, line: GOLD_D });
  ball(c, 20, 16.4, 2.2, 1, GOLD_L, { lw: 0.35 });
  // the front of the bowl and its foot
  box(c, 12.6, 26.4, 14.8, 3.2, 1.3, GOLD);
  c.beginPath(); c.moveTo(3.8, 21.4); c.quadraticCurveTo(4.6, 27.6, 13.6, 27.8); c.lineTo(26.4, 27.8); c.quadraticCurveTo(35.4, 27.6, 36.2, 21.4); c.quadraticCurveTo(20, 26.2, 3.8, 21.4); c.closePath();
  fin(c, GOLD, 3.8, 20, 32.4, 8, { hi: 0.5 });
  gloss(c, 10.6, 24.4, 3.4, 0.9, 0.55, 0.2);
  [13, 20, 27].forEach((x) => sun(c, x, 25.9, 1.1, { n: 6, lw: 0.3, ray: GOLD_D, col: GOLD_L }));
}

function edgefence(c) {
  const rail = (y, h) => {
    c.fillStyle = linear(c, 0, y, 0, y + h, [[0, GOLD_L], [0.5, GOLD], [1, GOLD_D]]); c.fillRect(-1, y, 34, h);
    c.fillStyle = darken(GOLD, 0.58); c.fillRect(-1, y - 0.25, 34, 0.5); c.fillRect(-1, y + h - 0.25, 34, 0.5);
  };
  // rings between the posts (the ones on the edges are cut in half, so the fence joins up when it repeats)
  [0, 16, 32].forEach((x) => { c.beginPath(); c.arc(x, 9.4, 2.7, 0, TAU); c.lineWidth = 1.7; c.strokeStyle = darken(GOLD, 0.58); c.stroke(); c.lineWidth = 0.9; c.strokeStyle = GOLD; c.stroke(); });
  rail(12.6, 1.8); rail(4.4, 2.2);
  [8, 24].forEach((x) => {
    box(c, x - 1.6, 3, 3.2, 13.6, 1, GOLD, { paint: cyl(c, x - 1.6, 3.2, GOLD) });
    box(c, x - 2.2, 3.4, 4.4, 1.6, 0.8, GOLD_L, { lw: 0.4 }); ball(c, x, 2.4, 1.7, 1.7, GOLD_L);
  });
}

function suntable(c, f) {
  ground(c, 15, 29, 11, 1.3, 0.2);
  if (f) glow(c, 15, 9.6, 12, '#fff0a0', 0.75);
  box(c, 5.6, 26, 18.8, 3.6, 1.3, GOLD); box(c, 8.4, 23.2, 13.2, 3.4, 1.3, GOLD);
  c.beginPath(); c.moveTo(11.2, 23.6); c.quadraticCurveTo(13.8, 20.2, 12.4, 16.6); c.lineTo(17.6, 16.6); c.quadraticCurveTo(16.2, 20.2, 18.8, 23.6); c.closePath();
  fin(c, GOLD, 11.2, 16.6, 7.6, 7, { paint: cyl(c, 11.6, 6.8, GOLD) });
  star(c, 15, 27.8, 1.5, 0.8, 8, GOLD_D, { line: false, flat: true, round: 0.1 });
  ball(c, 15, 16.2, 8.4, 2.4, GOLD); ball(c, 15, 15.8, 6.6, 1.5, darken(GOLD, 0.3), { lw: 0.35 });
  if (f) {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r0 = 5.4, r1 = i % 2 ? 7 : 8; stroke(c, [[15 + Math.cos(a) * r0, 9.6 + Math.sin(a) * r0], [15 + Math.cos(a) * r1, 9.6 + Math.sin(a) * r1]], rgba('#fff3b0', 0.85), 0.7); }
    const g = c.createRadialGradient(13.4, 7.8, 0.3, 15, 9.6, 5);
    g.addColorStop(0, '#fffbe0'); g.addColorStop(0.45, '#ffd84a'); g.addColorStop(1, '#f09a1c');
    ball(c, 15, 9.6, 4.9, 4.9, GOLD, { paint: g, line: GOLD_D });
    star(c, 15, 9.6, 2.6, 1.5, 8, '#fff0a0', { line: false, round: 0.1, paint: rgba('#fff6c8', 0.55) });
    gloss(c, 13.2, 7.6, 1.9, 1.1, 0.85);
  }
  // the little claws that hold the stone
  [[10.4, 15.6, 9.8, 12.8], [19.6, 15.6, 20.2, 12.8]].forEach(([a, b, d, e]) => limb(c, a, b, d, e, 0.9, 0.6, GOLD_L, { lw: 0.4 }));
  c.beginPath(); c.ellipse(15, 16.2, 8.4, 2.4, 0, 0.12, Math.PI - 0.12); c.lineWidth = 0.5; c.strokeStyle = darken(GOLD, 0.58); c.stroke();
}

// ---------------------------------------------------------------- the list of pictures

export const ART = {
  queen: { w: 30, h: 42, frames: 2, draw: (c, f) => queen(c, f) },
  cloudling: { w: 22, h: 28, frames: 4, draw: (c, f) => cloudPerson(c, 11, 28, VILLAGERS[f] || VILLAGERS[0]) },
  cloudkid: { w: 16, h: 20, frames: 2, draw: (c, f) => cloudPerson(c, 8, 20, {
    s: 0.6, head: 1.25, tuft: [[0.4, -10.4, 2.7], [2.8, -12, 1.7]], face: { r: 1.75, dx: 2.6, ly: -0.45, lx: 0.3, mouth: f ? 'o' : undefined },
    scarf: scarf('#5aa4ea', false), clothes: (c) => star(c, 0.6, -6.8, 2.1, 1, 5, GOLD, { lw: 0.6 }),
    ...(f ? { lift: 1.5, tiptoe: true, armL: [-7.2, -9.4], armR: [7.2, -9.8] } : {}),
  }) },
  cloudmom: { w: 22, h: 30, frames: 1, draw: (c) => cloudPerson(c, 11, 30, {
    s: 1.02, tuft: [[-3.6, -9.6, 2.4], [3.8, -9.6, 2.3], [0.3, -12, 3.1]], face: { lash: true, lx: 0.3 }, armR: [5.4, -6.4],
    clothes: (c, L) => {
      shape(c, [[-6.6, -12.6], [6.6, -12.6], [7.6, -7.4], [0.6, -4], [-7.6, -7.4]], '#ee9bb5', { round: 1.6, lw: L.lw, lo: 0.3 });
      stroke(c, [[-6.6, -7.6], [0.6, -4.9], [6.6, -7.6]], GOLD, 0.6); sun(c, 0.5, -10.4, 1.5);
    },
  }) },
  mayhem: { w: 44, h: 48, frames: 4, draw: (c, f) => mayhem(c, f) },
  grumble: { w: 24, h: 22, frames: 2, draw: (c, f) => grumble(c, f) },
  zapbat: { w: 24, h: 18, frames: 2, draw: (c, f) => zapbat(c, f) },
  mayhemthrone: { w: 36, h: 48, frames: 1, draw: (c) => throne(c) },
  stormfort: { w: 150, h: 130, frames: 1, draw: (c) => stormfort(c) },
  cloudhouse: { w: 46, h: 42, frames: 3, draw: (c, f) => cloudhouse(c, f) },
  palace: { w: 132, h: 116, frames: 1, draw: (c) => palace(c) },
  cloudbank: { w: 200, h: 60, frames: 1, draw: (c) => cloudbank(c) },
  goldtree: { w: 30, h: 44, frames: 1, draw: (c) => goldtree(c) },
  cloudlamp: { w: 12, h: 30, frames: 1, draw: (c) => cloudlamp(c) },
  fountain: { w: 40, h: 30, frames: 2, draw: (c, f) => fountain(c, f) },
  edgefence: { w: 32, h: 16, frames: 1, draw: (c) => edgefence(c) },
  suntable: { w: 30, h: 30, frames: 2, draw: (c, f) => suntable(c, f) },
};

export const ANIMS = {
  queen_idle: ['queen', [0, 1], 2, -1],
  cloudkid_idle: ['cloudkid', [0, 1], 3, -1],
  mayhem_idle: ['mayhem', [0, 1], 4, -1],
  mayhem_cast: ['mayhem', [2], 1, 0],
  mayhem_dizzy: ['mayhem', [3], 1, 0],
  grumble_walk: ['grumble', [0, 1], 6, -1],
  zapbat_fly: ['zapbat', [0, 1], 8, -1],
  fountain_flow: ['fountain', [0, 1], 4, -1],
};
