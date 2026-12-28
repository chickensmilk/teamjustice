// The nine Team Justice heroes for the third game, "Above the Clouds", and Polly's three animal shapes.
// Same characters as the first two games (big rounded-square head, smiley face looking right, the "T" of
// Team Justice on the chest, gloves and boots, a "topper" that shows the power) but drawn smooth and round,
// like little rubber toys, with the tools of cv.js. Nothing here is pixel art.
// A hero frame is 24 x 30 game units. The hero faces right, stands on the bottom edge and is centred on x = 12.
// The 17 frames are the same poses as in the second game (see POSES).
import { TAU, WHITE, ball, box, shape, stroke, gloss, glow, ground, eye, star, within, at, linear, roundPaint, lighten, darken, rgba, mix } from './cv.js';
import { HEROES, HERO_ORDER } from '../gfx/heroes.js';

const FW = 24, FH = 30, RAD = Math.PI / 180;
const RAINBOW = ['#ff4d4d', '#ff9a2e', '#ffe14d', '#4fd35a', '#3f8cff', '#a05cff'];
const SHADOW = '#12102e';

// ---------------------------------------------------------------- small drawing helpers
function rrPath(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arcTo(x + w, y, x + w, y + r, r); c.lineTo(x + w, y + h - r); c.arcTo(x + w, y + h, x + w - r, y + h, r);
  c.lineTo(x + r, y + h); c.arcTo(x, y + h, x, y + h - r, r); c.lineTo(x, y + r); c.arcTo(x, y, x + r, y, r); c.closePath();
}
/** See-through round shading (light at the top left, shade at the lower right) to lay over a part that is already painted, such as rainbow stripes. */
function sheen(c, x, y, w, h, hi = 0.4, lo = 0.36) {
  const r = Math.max(w, h);
  const g = c.createRadialGradient(x + w * 0.3, y + h * 0.26, r * 0.04, x + w * 0.42, y + h * 0.4, r * 0.86);
  g.addColorStop(0, `rgba(255,255,255,${hi})`); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(0.451, 'rgba(18,16,46,0)'); g.addColorStop(1, `rgba(18,16,46,${lo})`);
  return g;
}
/** Bands of colour with crisp edges, from (x0, y0) to (x1, y1). */
function bands(c, x0, y0, x1, y1, cols) {
  const stops = [];
  cols.forEach((col, i) => { stops.push([i / cols.length + (i ? 0.012 : 0), col], [(i + 1) / cols.length - (i < cols.length - 1 ? 0.012 : 0), col]); });
  return linear(c, x0, y0, x1, y1, stops);
}
/** A part painted with any paint (stripes...), then shaded round and given its thin edge. `path` traces it. */
function part(c, path, x, y, w, h, paint, line, o = {}) {
  path(c);
  c.fillStyle = paint; c.fill();
  c.fillStyle = sheen(c, x, y, w, h, o.hi, o.lo); c.fill();
  if (o.dim) { c.fillStyle = rgba(SHADOW, o.dim); c.fill(); }
  if (line) { c.lineWidth = o.lw ?? 0.5; c.lineJoin = 'round'; c.strokeStyle = line; c.stroke(); }
}
/** A bendy limb through points: r thick (radius), round at the ends and at the joints. o.paint: any paint instead of the colour; o.dim: darken it. */
function tube(c, pts, r, col, line, o = {}) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x = Math.min(...xs) - r, y = Math.min(...ys) - r, w = Math.max(...xs) - x + r, h = Math.max(...ys) - y + r;
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  if (pts.length === 2 && pts[0][0] === pts[1][0] && pts[0][1] === pts[1][1]) c.lineTo(pts[0][0] + 0.01, pts[0][1]);
  c.lineWidth = r * 2 + 0.5; c.strokeStyle = line; c.stroke();
  c.lineWidth = r * 2 - 0.5;
  if (o.paint) { c.strokeStyle = o.paint; c.stroke(); c.strokeStyle = sheen(c, x, y, w, h); c.stroke(); } else { c.strokeStyle = roundPaint(c, col, x, y, w, h); c.stroke(); }
  if (o.dim) { c.strokeStyle = rgba(SHADOW, o.dim); c.stroke(); }
}
/** A ribbon that changes thickness: pts are [x, y, radius] along its middle. */
function ribbon(c, pts, col, o = {}) {
  const L = [], R = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, r = pts[i][2];
    L.push([pts[i][0] - (dy / n) * r, pts[i][1] + (dx / n) * r]); R.push([pts[i][0] + (dy / n) * r, pts[i][1] - (dx / n) * r]);
  }
  shape(c, [...L, ...R.reverse()], col, { smooth: true, ...o });
}
/** A four-point twinkle. */
function sparkle(c, x, y, r, col = WHITE, line = null) {
  star(c, x, y, r, r * 0.3, 4, col, { round: 0.1, hi: 0, lo: 0, line: line || false, lw: 0.3 });
}
function flamePath(c, x, b, h, w, s, round) {
  c.beginPath(); c.moveTo(x - w, b);
  c.bezierCurveTo(x - w * 1.3, b - h * 0.4, x + s - w * 0.4, b - h * 0.6, x + s, b - h);
  c.bezierCurveTo(x + s + w * 0.15, b - h * 0.55, x + w * 1.3, b - h * 0.4, x + w, b);
  if (round) c.bezierCurveTo(x + w * 0.9, b + w * 1.1, x - w * 0.9, b + w * 1.1, x - w, b);
  c.closePath();
}
/** A tongue of fire standing on (x, b): h tall, w half as wide, its tip blown s to the side. round: a ball of fire under it. */
function flame(c, x, b, h, w, s = 0, round = false) {
  flamePath(c, x, b, h, w, s, round);
  c.fillStyle = linear(c, 0, b - h, 0, b + w, [[0, '#ff5a1c'], [0.5, '#ff8a1c'], [1, '#ffa62e']]); c.fill();
  c.lineWidth = 0.4; c.lineJoin = 'round'; c.strokeStyle = '#c2360e'; c.stroke();
  flamePath(c, x + s * 0.15, b + (round ? w * 0.1 : 0), h * 0.66, w * 0.66, s * 0.6, round);
  c.fillStyle = linear(c, 0, b - h * 0.66, 0, b, [[0, '#ffb02e'], [1, '#ffd84d']]); c.fill();
  flamePath(c, x + s * 0.2, b + (round ? w * 0.15 : 0), h * 0.36, w * 0.38, s * 0.3, round);
  c.fillStyle = '#fff3b0'; c.fill();
}
function leaf(c, x, y, len, wid, rot, col, line) {
  at(c, x, y, rot, 1, 1, () => {
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.45, -wid, len, 0); c.quadraticCurveTo(len * 0.45, wid, 0, 0); c.closePath();
    c.fillStyle = roundPaint(c, col, 0, -wid, len, wid * 2); c.fill();
    c.lineWidth = 0.4; c.lineJoin = 'round'; c.strokeStyle = line; c.stroke();
    stroke(c, [[len * 0.12, 0], [len * 0.8, 0]], line, 0.3);
  });
}
/** A lump of rock: an outline with cut corners, a light face on top and a crack. */
function rock(c, pts, crack) {
  shape(c, pts, '#9aa0a8', { round: 0.5, line: '#4a4f5c', hi: 0.5, lo: 0.42 });
  if (crack) stroke(c, crack, '#646a76', 0.35);
}

// ---------------------------------------------------------------- colours
const BULK = { boulder: 1.16 };
const GLOVE = { electro: '#3f96ff', plant: '#b6f590', polly: '#ffffff', shine: '#fffbe0', boulder: '#d8b078' };
const BOOT = { electro: '#2f6fd8', icy: '#4f9cd6', shine: '#e89a1c', polly: '#6a3cc4' };
const PALS = {};
function palette(id) {
  if (PALS[id]) return PALS[id];
  const d = HEROES[id], line = mix(d.dark, SHADOW, 0.25);
  const boot = BOOT[id] || mix(d.shade, d.dark, 0.55), glove = GLOVE[id] || d.light;
  return (PALS[id] = {
    id, def: d, main: d.main, far: mix(d.main, d.shade, 0.8), line, bulk: BULK[id] || 1,
    glove, gloveF: mix(glove, d.shade, 0.4), boot, bootF: mix(boot, d.dark, 0.35),
    belt: mix(d.dark, d.shade, 0.25), buckle: id === 'shine' || id === 'icy' ? '#ffffff' : id === 'electro' ? '#3f96ff' : '#ffd23f',
    emblem: d.emblem, letter: id === 'electro' ? '#ffffff' : mix(d.dark, d.shade, 0.15),
    ink: mix(d.dark, '#141424', 0.55), blush: mix(d.main, '#ff5068', 0.55), spark: id === 'boulder' ? '#ffd9a0' : id === 'polly' ? '#ffffff' : d.light,
    rainbow: !!d.stripes, girl: id === 'water' || id === 'plant' || id === 'polly',
  });
}

// ---------------------------------------------------------------- the skeleton and the poses
const SHY = 18.0, HIPY = 23.6, NHIPX = 13.9, FHIPX = 10.1; // shoulders and hips (the near side is the hero's front, on the right)
const UA = 2.8, FA = 2.7, TH = 2.3; // upper arm, forearm, each half of a leg
const ANKLE = 28.0, SOLE = 29.75; // an ankle standing on the ground, and where the sole rests
const HEAD = { x: 5, y: 6, w: 14, h: 10.8, r: 4.2 };

/** A walking foot at phase 0..1: first half on the ground sliding back, second half swinging forward. [x from the hip, lift, toe pitch]. */
function gait(ph) {
  ph = ((ph % 1) + 1) % 1;
  const S = 3.1;
  if (ph < 0.5) { const u = ph * 2; return [S * (1 - 2 * u), 0, u < 0.2 ? -20 * (1 - u / 0.2) : u > 0.65 ? (34 * (u - 0.65)) / 0.35 : 0]; }
  const u = (ph - 0.5) * 2;
  return [-S * Math.cos(Math.PI * u), Math.sin(Math.PI * u) * 1.7, 34 - 54 * u];
}
function walk(k) {
  const ph = k / 8, s = -Math.cos(ph * TAU), n = gait(ph), f = gait(ph + 0.5);
  const sw = (v) => ({ a: [32 * v, 32 * v + 16 + 12 * v] });
  return { by: 0.3 + 0.4 * Math.cos(2 * TAU * ph), lean: 0.05, armN: sw(s), armF: sw(-s), legN: [NHIPX + n[0], n[1], n[2]], legF: [FHIPX + f[0], f[1], f[2]], t: k % 2, tr: [-0.7, -0.3] };
}
const STAND = { legN: [14.4, 0, 0], legF: [9.6, 0, 0] };
// arms: a = [upper arm, forearm] in degrees (0 hangs down, 90 points forward, 180 points up, minus = backward);
// k stretches the arm; or e / h give the elbow and the hand outright. legs: [ankle x, lift, toe pitch, knee side].
// by: the body sinks this much; lean: the body tips forward (radians); tilt: the head tips; rot, dx, dy: the whole figure turns and moves.
const POSES = [
  { ...STAND, armN: { a: [112, 170], k: 1.1, hand: 'open' }, armF: { a: [-9, -3] }, t: 0, item: true }, // 0 idle
  { ...STAND, by: 0.5, armN: { a: [106, 150], k: 1.1, hand: 'open' }, armF: { a: [-12, -4] }, t: 1, item: true }, // 1 idle, breathing
  walk(0), walk(2), walk(4), walk(6), // 2-5 walk: stride, passing, stride, passing
  { by: -0.5, armN: { a: [128, 177], k: 1.4 }, armF: { a: [-128, -177], k: 1.4, over: true }, legN: [15.6, 2.0, 30], legF: [9.0, 1.4, 44], t: 0, tr: [-0.2, 1.0], air: true }, // 6 jump
  { armN: { a: [126, 162], k: 1.25, hand: 'open' }, armF: { a: [-102, -126], hand: 'open' }, legN: [15.4, 0.6, 26], legF: [8.2, 1.0, 42], t: 1, tr: [-0.3, -2.0], air: true }, // 7 fall
  { lean: 0.07, armN: { a: [84, 92], k: 0.84, hand: 'palm' }, armF: { a: [-48, -72] }, legN: [15.2, 0, 0], legF: [8.9, 0, 0], t: 0, tr: [-0.4, 0] }, // 8 use power
  { lean: -0.1, armN: { a: [134, 150], k: 1.2, hand: 'open' }, armF: { a: [-134, -150], k: 1.2, over: true, hand: 'open' }, legN: [15.8, 0.8, -16], legF: [8.4, 0.4, 30], t: 1, face: 'hurt', tr: [0.6, -0.8], air: true }, // 9 hurt
  walk(1), walk(3), walk(5), walk(7), // 10-13 walk in-betweens
  { rot: 0.48, dx: -2.2, dy: -0.6, tilt: -0.3, armN: { a: [158, 172], k: 1.25 }, armF: { a: [-22, -8] }, legN: [12.8, 1.7, 58], legF: [8.4, 1.0, 68], t: 0, tr: [-0.6, 1.2], air: true, free: true }, // 14 fly
  { ...STAND, by: -0.2, armN: { a: [128, 164], k: 1.3, hand: 'open' }, armF: { a: [-128, -164], k: 1.3, over: true, hand: 'open' }, t: 1, face: 'cheer' }, // 15 cheer
  { by: 1.4, armN: { e: [18.2, 20.8], h: [14.7, 19.7] }, armF: { e: [5.8, 20.8], h: [9.3, 19.7], over: true }, legN: [16.0, 0, 0], legF: [8.0, 0, 0, -1], t: 0, face: 'grit', power: true }, // 16 charge
];

function armPts(sh, spec) {
  if (spec.e) return { e: spec.e, h: spec.h };
  const k = spec.k || 1, a1 = spec.a[0] * RAD, a2 = spec.a[1] * RAD;
  const e = [sh[0] + UA * k * Math.sin(a1), sh[1] + UA * k * Math.cos(a1)];
  return { e, h: [e[0] + FA * k * Math.sin(a2), e[1] + FA * k * Math.cos(a2)] };
}
/** The knee of a leg from hip to ankle. side 1 bends it forward, -1 backward. */
function kneeOf(hx, hy, ax, ay, side) {
  const dx = ax - hx, dy = ay - hy, d = Math.hypot(dx, dy) || 1e-6;
  if (d >= TH * 2) return [(hx + ax) / 2, (hy + ay) / 2];
  const hgt = Math.sqrt(Math.max(0, TH * TH - (d * d) / 4));
  return [(hx + ax) / 2 + (side * hgt * dy) / d, (hy + ay) / 2 - (side * hgt * dx) / d];
}

// ---------------------------------------------------------------- limbs
function drawArm(c, o, spec, far) {
  const { pal } = o, sh = [12 + (far ? -1 : 1) * (4 * pal.bulk + (far ? 0.4 : 0.2)), SHY];
  const { e, h } = armPts(sh, spec), r = 1.3 * pal.bulk, glove = far ? pal.gloveF : pal.glove;
  const ux = h[0] - e[0], uy = h[1] - e[1], n = Math.hypot(ux, uy) || 1, dx = ux / n, dy = uy / n, ang = Math.atan2(dy, dx);
  const paint = pal.rainbow ? bands(c, sh[0], sh[1], h[0], h[1], [RAINBOW[0], RAINBOW[0], RAINBOW[1], RAINBOW[2]]) : null;
  tube(c, [sh, e, h], r, far ? pal.far : pal.main, pal.line, { paint, dim: far && paint ? 0.2 : 0 });
  const kind = spec.hand || 'fist', gr = 1.6 * pal.bulk, lo = { line: pal.line };
  if (kind === 'open') { // waving hand: fingers together, thumb out
    const side = far ? 1 : -1;
    ball(c, h[0] - dy * 1.25 * side + dx * 0.3, h[1] + dx * 1.25 * side + dy * 0.3, 0.75, 0.6, glove, { ...lo, rot: ang + side * 0.9 });
    ball(c, h[0] + dx * 0.5, h[1] + dy * 0.5, gr * 1.12, gr * 0.95, glove, { ...lo, rot: ang });
    stroke(c, [[h[0] + dx * 1.3, h[1] + dy * 1.3], [h[0] + dx * 2.0, h[1] + dy * 2.0]], darken(glove, 0.3), 0.3);
  } else if (kind === 'palm') { // the hand held up flat, palm forward
    ball(c, h[0] - dy * -1.5 + dx * 0.2, h[1] + dx * -1.5 + dy * 0.2, 0.65, 0.6, glove, lo);
    ball(c, h[0] + dx * 0.6, h[1] + dy * 0.6, gr * 0.8, gr * 1.2, glove, { ...lo, rot: ang });
  } else ball(c, h[0] + dx * 0.3, h[1] + dy * 0.3, gr, gr, glove, lo);
  ball(c, h[0] - dx * 1.25, h[1] - dy * 1.25, 0.62, r + 0.35, mix(glove, far ? pal.def.shade : pal.main, 0.3), { ...lo, rot: ang, lw: 0.4 }); // the cuff of the glove
  return { sh, e, h };
}

const BOOT_PTS = [[-1.75, -1.25], [1.5, -1.25], [1.75, 0.0], [3.1, 0.55], [3.45, 1.75], [-1.85, 1.75]];
function drawLeg(c, o, spec, far) {
  const { pal, P } = o, [ax, lift = 0, pitch = 0, side = 1] = spec, b = pal.bulk;
  const hx = 12 + ((far ? FHIPX : NHIPX) - 12) * b, hy = HIPY + (P.by || 0), rot = pitch * RAD;
  let ay = ANKLE - lift;
  if (!P.free) { // a tipped boot must not dig into the ground
    const low = Math.max(...BOOT_PTS.map(([x, y]) => x * Math.sin(rot) + y * Math.cos(rot)));
    ay = Math.min(ay, SOLE - low);
  }
  const k = kneeOf(hx, hy, ax, ay, side), boot = far ? pal.bootF : pal.boot;
  const paint = pal.rainbow ? bands(c, hx, hy, ax, ay, [RAINBOW[3], RAINBOW[4], RAINBOW[5]]) : null;
  tube(c, [[hx, hy], k, [ax, ay]], 1.5 * b, far ? pal.far : pal.main, pal.line, { paint, dim: far && paint ? 0.2 : 0 });
  at(c, ax, ay, rot, b > 1 ? 1.08 : 1, 1, () => {
    shape(c, BOOT_PTS, boot, { round: 0.85, line: pal.line, hi: 0.5 });
    stroke(c, [[-1.3, -0.55], [1.3, -0.55]], lighten(boot, 0.28), 0.4); // the rim of the boot
    stroke(c, [[-1.5, 1.45], [3.1, 1.45]], darken(boot, 0.45), 0.4); // the sole
  });
}

// ---------------------------------------------------------------- the body
function drawBody(c, o) {
  const { pal, id } = o, w = 8 * pal.bulk, x = 12 - w / 2, y = 15.6, h = 9.2, r = 2.8;
  const path = (q) => rrPath(q, x, y, w, h, r);
  if (pal.rainbow) part(c, path, x, y, w, h, bands(c, 0, y + 0.8, 0, y + h - 2.2, RAINBOW), null);
  else box(c, x, y, w, h, r, pal.main, { line: false });
  within(c, path, () => {
    if (TOP[id].suit) TOP[id].suit(c, o);
    c.fillStyle = linear(c, 0, 16.6, 0, 19.0, [[0, rgba(SHADOW, 0.3)], [1, rgba(SHADOW, 0)]]); c.fillRect(x, y, w, 3.6); // the shadow of the head
    c.fillStyle = linear(c, x, 0, x + w, 0, [[0, lighten(pal.belt, 0.2)], [0.5, pal.belt], [1, darken(pal.belt, 0.3)]]); c.fillRect(x - 1, 22.3, w + 2, 1.3); // the belt
  });
  path(c); c.lineWidth = 0.5; c.lineJoin = 'round'; c.strokeStyle = pal.line; c.stroke();
  box(c, 11.3, 22.05, 2.0, 1.8, 0.55, pal.buckle, { line: pal.line, lw: 0.35 });
  // the badge of Team Justice: a "T" on a round shield
  ball(c, 12.3, 19.6, 2.0, 2.0, pal.emblem, { line: pal.line, lw: 0.4, hi: 0.6, lo: 0.25 });
  stroke(c, [[11.15, 18.75], [13.45, 18.75]], pal.letter, 0.75); stroke(c, [[12.3, 18.75], [12.3, 20.75]], pal.letter, 0.75);
}

// ---------------------------------------------------------------- the head and the face
const EX1 = 10.7, EX2 = 15.8, EY = 11.2, ER = 1.6;
function drawFace(c, o) {
  const { pal, P, def } = o, face = P.face || 'smile', ink = pal.ink, mask = !!def.mask, pen = mask ? WHITE : ink;
  const eyeO = mask ? { line: '#7a0f18' } : { line: mix(pal.line, '#141424', 0.4) };
  if (!mask) { glow(c, 8.6, 13.7, 1.5, pal.blush, 0.5); glow(c, 17.7, 13.7, 1.3, pal.blush, 0.5); }
  if (face === 'cheer') { // eyes squeezed shut with joy
    [EX1, EX2].forEach((x) => stroke(c, [[x - 1.4, EY + 0.6], [x, EY - 1.5], [x + 1.4, EY + 0.6]], pen, 0.65, { smooth: true }));
  } else if (face === 'hurt') { // eyes squeezed shut: > <
    stroke(c, [[EX1 - 1.1, EY - 1.2], [EX1 + 1.0, EY], [EX1 - 1.1, EY + 1.2]], pen, 0.65);
    stroke(c, [[EX2 + 1.1, EY - 1.2], [EX2 - 1.0, EY], [EX2 + 1.1, EY + 1.2]], pen, 0.65);
  } else {
    const grit = face === 'grit';
    eye(c, EX1, EY, ER, grit ? 0.6 : 0.5, grit ? 0.25 : 0.05, eyeO); eye(c, EX2, EY, ER, grit ? 0.6 : 0.5, grit ? 0.25 : 0.05, eyeO);
    if (pal.girl) [EX1, EX2].forEach((x) => { stroke(c, [[x + 1.05, EY - 1.35], [x + 1.75, EY - 1.95]], ink, 0.38); stroke(c, [[x + 1.45, EY - 0.8], [x + 2.1, EY - 1.15]], ink, 0.34); });
    if (grit) { const bc = mask ? '#7a0f18' : ink; stroke(c, [[EX1 - 1.7, EY - 2.5], [EX1 + 1.5, EY - 1.35]], bc, 0.7); stroke(c, [[EX2 + 1.7, EY - 2.5], [EX2 - 1.5, EY - 1.35]], bc, 0.7); }
  }
  const mx = (EX1 + EX2) / 2;
  if (face === 'cheer') {
    shape(c, [[mx - 2.5, 13.75], [mx + 2.5, 13.75], [mx + 1.7, 15.9], [mx - 1.7, 15.9]], '#7a1830', { round: 0.9, line: ink, lw: 0.4, hi: 0, lo: 0 });
    ball(c, mx, 15.6, 1.1, 0.55, '#ff7a8a', { line: false, hi: 0.2, lo: 0 });
  } else if (face === 'hurt') {
    ball(c, mx, 14.85, 1.25, 0.95, '#7a1830', { line: ink, lw: 0.4, hi: 0, lo: 0 });
  } else if (face === 'grit') {
    box(c, mx - 2.2, 13.85, 4.4, 1.6, 0.6, WHITE, { line: ink, lw: 0.4, hi: 0, lo: 0.1 });
    [-1.1, 0, 1.1].forEach((d) => stroke(c, [[mx + d, 13.95], [mx + d, 15.35]], ink, 0.28));
  } else stroke(c, [[mx - 2.2, 14.0], [mx - 1.2, 15.1], [mx + 1.2, 15.1], [mx + 2.2, 14.0]], ink, 0.6, { smooth: true });
}
function drawHead(c, o) {
  const { pal, id } = o, H = HEAD, path = (q) => rrPath(q, H.x, H.y, H.w, H.h, H.r);
  if (pal.rainbow) part(c, path, H.x, H.y, H.w, H.h, bands(c, 0, H.y, 0, H.y + H.h, RAINBOW), null, { hi: 0.5 });
  else box(c, H.x, H.y, H.w, H.h, H.r, pal.main, { line: false, hi: 0.5 });
  within(c, path, () => {
    // a little light bouncing back on the lower right, so the head looks round
    c.fillStyle = linear(c, 14, 12, 19.5, 17.5, [[0, rgba(pal.def.light, 0)], [0.8, rgba(pal.def.light, 0.22)], [1, rgba(pal.def.light, 0.05)]]); c.fillRect(H.x, H.y, H.w, H.h);
    if (TOP[id].marks) TOP[id].marks(c, o);
  });
  path(c); c.lineWidth = 0.5; c.lineJoin = 'round'; c.strokeStyle = pal.line; c.stroke();
  gloss(c, 8.5, 8.0, 2.7, 1.15, 0.75, -0.55);
  drawFace(c, o);
}

// ---------------------------------------------------------------- toppers: what shows the power
// back: behind everything; shF / shN: on the far / near shoulder; suit: on the chest (inside the body);
// marks: on the head (inside it); hair: on top of the head; fx: in front of everything (hand = the raised hand).
const TOP = {
  inferno: { // flame hair, and a flame in the waving hand
    back(c, o) {
      glow(c, 12, 5.5, 7.5, '#ff9a1f', 0.45);
      const s = -0.5 + o.tr[0] * 0.6;
      const fl = o.t ? [[6.6, 4.4, 1.5], [9.0, 6.6, 1.7], [11.4, 5.2, 1.7], [13.8, 7.2, 1.8], [16.0, 5.0, 1.6], [17.6, 3.6, 1.3]] : [[6.6, 3.6, 1.5], [8.8, 5.4, 1.7], [11.2, 7.3, 1.8], [13.6, 5.6, 1.7], [15.8, 6.4, 1.7], [17.6, 4.2, 1.3]];
      fl.forEach(([x, h, w], i) => flame(c, x, 9.2 + Math.abs(x - 12) * 0.22, h + Math.abs(x - 12) * 0.22, w, s * (0.6 + (i % 2) * 0.6)));
    },
    hair(c, o) { // a little fringe of fire on the forehead
      const s = -0.3 + o.tr[0] * 0.4;
      (o.t ? [[9.6, 2.0], [12.2, 2.9], [14.8, 2.2]] : [[9.6, 2.6], [12.2, 2.2], [14.8, 2.8]]).forEach(([x, h]) => flame(c, x, 6.9, h, 1.25, s, true));
    },
    fx(c, o, hand) {
      if (!o.P.item) return;
      glow(c, hand[0] + 0.3, hand[1] - 2.6, 3.6, '#ffb02e', 0.5);
      flame(c, hand[0] + 0.4, hand[1] - 1.9, 3.3 + o.t * 0.9, 1.35, o.t ? 0.4 : -0.3, true);
    },
  },
  water: { // a water-drop on top, and a wave of water hair flowing behind
    back(c, o) {
      const { t, def, tr } = o, L = '#1a56b8';
      ribbon(c, [[9.5, 7.2, 1.6], [6.2, 7.6, 2.3], [4.2, 10.4, 2.4], [3.9 + tr[0] * 0.4, 14.0 + tr[1] * 0.4, 2.1], [3.3 + tr[0] * 0.8 + t * 0.3, 17.2 + tr[1] * 0.8, 1.5], [2.2 + tr[0] * 1.2 + t * 0.7, 19.6 + tr[1] * 1.2 - t * 0.5, 0.7], [1.5 + tr[0] * 1.4 + t, 20.6 + tr[1] * 1.4 - t, 0.2]], def.light, { line: L, hi: 0.6, lo: 0.3 });
      stroke(c, [[5.2, 8.6], [3.4, 11.2], [3.2 + tr[0] * 0.4, 14.2 + tr[1] * 0.4]], rgba(WHITE, 0.75), 0.5, { smooth: true });
      stroke(c, [[4.9, 13.4], [4.3 + tr[0] * 0.6, 16.4 + tr[1] * 0.6], [3.4 + tr[0] * 0.9, 18.2 + tr[1] * 0.9]], rgba(def.speckle, 0.9), 0.45, { smooth: true });
    },
    marks(c, o) { [[8.0, 14.6, 0.55], [17.3, 8.6, 0.5], [13.4, 7.4, 0.4], [17.4, 15.2, 0.45]].forEach(([x, y, r]) => { ball(c, x, y, r, r, o.def.speckle, { line: false, hi: 0.7, lo: 0 }); }); },
    hair(c, o) {
      const { t, def } = o, x = 12, tip = 0.9, b = 5.2, r = 2.25, sx = t ? 0.5 : -0.1;
      c.beginPath(); c.moveTo(x + sx, tip);
      c.bezierCurveTo(x + sx + 0.3, tip + 1.6, x + r, b - r * 0.9, x + r, b); c.arc(x, b, r, 0, Math.PI);
      c.bezierCurveTo(x - r, b - r * 0.9, x + sx - 0.3, tip + 1.6, x + sx, tip); c.closePath();
      c.fillStyle = roundPaint(c, def.speckle, x - r, tip + 1, r * 2, b + r - tip - 1, { hi: 0.6, lo: 0.45 }); c.fill();
      c.lineWidth = 0.45; c.lineJoin = 'round'; c.strokeStyle = '#1a56b8'; c.stroke();
      gloss(c, x - 0.8, b - 0.5, 0.9, 0.5, 0.9, -1.0);
      const d = t ? [16.2, 3.2, 0.7] : [7.6, 3.6, 0.65];
      ball(c, d[0], d[1], d[2], d[2] * 1.15, def.light, { line: '#1a56b8', lw: 0.3, hi: 0.7 });
    },
  },
  electro: { // a blue lightning bolt
    back(c) { glow(c, 13, 4.5, 6, '#58a8ff', 0.4); },
    hair(c, o) {
      const { t } = o, pts = [[13.4, 0.7], [17.0, 0.7], [14.5, 3.5], [16.6, 3.5], [10.6, 8.3], [12.3, 4.9], [9.9, 4.9]];
      shape(c, pts, '#2f8cff', { line: '#123f9c', lw: 0.45, paint: linear(c, 11, 0.7, 14.5, 8.3, [[0, t ? '#c8ecff' : '#9ad6ff'], [0.45, t ? '#58a8ff' : '#3f96ff'], [1, '#1f6ae0']]) });
      stroke(c, [[14.2, 1.3], [12.0, 4.0]], rgba(WHITE, 0.85), 0.4);
      if (t) { sparkle(c, 7.8, 3.6, 1.4, '#e8f6ff', '#3f96ff'); sparkle(c, 18.6, 4.4, 1.0, '#9ad6ff', '#2f6fd8'); } else sparkle(c, 18.2, 2.8, 1.2, '#e8f6ff', '#3f96ff');
    },
  },
  plant: { // two leaves and a pink flower
    hair(c, o) {
      const { t } = o, G = '#62d95e', GD = '#157a2c', fx = 12 + (t ? 0.4 : -0.1), fy = 3.3;
      leaf(c, 11.8, 7.0, 6.6, 2.3, Math.PI + 0.5 + t * 0.07, G, GD);
      leaf(c, 12.2, 7.0, 6.6, 2.3, -0.5 - t * 0.07, G, GD);
      tube(c, [[12, 6.6], [fx, fy + 0.6]], 0.55, '#2aa33e', GD);
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5 + t * 0.3; ball(c, fx + Math.cos(a) * 1.45, fy + Math.sin(a) * 1.45, 1.15, 1.15, '#ff7ab8', { line: '#b8306e', lw: 0.35, hi: 0.55 }); }
      ball(c, fx, fy, 1.05, 1.05, '#ffe14d', { line: '#c48a10', lw: 0.35, hi: 0.6 });
    },
  },
  polly: { // no ears: rainbow all over, and sparkles that twinkle above her
    hair(c, o) {
      const { t } = o;
      sparkle(c, t ? 15.8 : 8.4, 3.0, t ? 2.3 : 1.9, WHITE, '#c9a0ff');
      sparkle(c, t ? 7.6 : 16.6, t ? 4.2 : 2.6, 1.1, '#fff3a0', '#e6a822');
      ball(c, t ? 11.6 : 12.6, 1.4, 0.4, 0.4, WHITE, { line: false, hi: 0, lo: 0 });
    },
  },
  gust: { // a red mask across his eyes, a red scarf blowing back and a curl of wind over his head
    back(c, o) {
      const { t, def, tr } = o, R = def.mask, L = '#6a0f18';
      ribbon(c, [[8.8, 17.9, 0.9], [6.4, 18.8, 1.15], [4.3 + tr[0], 19.6 - t * 0.9 + tr[1], 1.05], [2.4 + tr[0] * 1.5, 20.2 + t * 0.6 + tr[1] * 1.6, 0.5]], '#b81a24', { line: L, lw: 0.4 });
      ribbon(c, [[8.8, 17.1, 0.9], [6.2, 16.9, 1.2], [3.8 + tr[0], 16.6 + t * 0.9 + tr[1], 1.15], [1.6 + tr[0] * 1.5, 16.2 - t * 0.5 + tr[1] * 1.6, 0.55]], R, { line: L, lw: 0.4 });
    },
    suit(c, o) { c.fillStyle = o.def.mask; c.fillRect(6, 15.6, 12, 2.5); c.fillStyle = rgba('#6a0f18', 0.6); c.fillRect(6, 17.9, 12, 0.3); },
    marks(c, o) {
      const H = HEAD;
      c.beginPath(); c.moveTo(H.x - 1, 8.9); c.quadraticCurveTo(12, 8.2, H.x + H.w + 1, 8.9); c.lineTo(H.x + H.w + 1, 13.5); c.quadraticCurveTo(12, 14.1, H.x - 1, 13.5); c.closePath();
      c.fillStyle = roundPaint(c, o.def.mask, H.x, H.y, H.w, H.h, { hi: 0.45, lo: 0.4 }); c.fill();
      c.lineWidth = 0.35; c.strokeStyle = '#7a0f18'; c.stroke();
    },
    hair(c, o) {
      const { t, def } = o, pts = [[6.6 + t * 0.8, 5.0], [14.2, 5.0]];
      for (let a = 90; a >= -260; a -= 14) { const r = 2.0 - ((90 - a) / 350) * 1.25; pts.push([14.2 + r * Math.cos(a * RAD), 3.0 + r * Math.sin(a * RAD)]); }
      const wx = t ? 4.8 : 5.8, wy = t ? 2.6 : 2.2, puff2 = [[wx, wy], [wx + 3.4, wy], [wx + 4.2, wy - 0.8]];
      [[1.35, mix(def.main, def.dark, 0.25)], [0.85, def.light], [0.3, WHITE]].forEach(([w, col]) => { stroke(c, pts, col, w); stroke(c, puff2, col, w * 0.85); });
    },
  },
  icy: { // a crown of ice crystals
    back(c, o) {
      const L = '#3f86b8';
      const spike = (x, top, w, lean) => {
        const pts = [[x - w, 9.5], [x - w * 0.75 + lean * 0.6, top + 2.0], [x + lean, top], [x + w * 0.75 + lean * 0.6, top + 2.0], [x + w, 9.5]];
        shape(c, pts, '#b4e4fa', { line: L, lw: 0.4, paint: linear(c, x - w, top, x + w, 9.5, [[0, '#ffffff'], [0.5, '#c4ecff'], [1, '#7cc4ee']]) });
        shape(c, [[x + lean, top], [x + w * 0.75 + lean * 0.6, top + 2.0], [x + w, 9.5], [x + 0.25 + lean * 0.3, 9.5]], '#6fb8e6', { line: false, paint: rgba('#3f8fd0', 0.35) });
        stroke(c, [[x + lean - 0.1, top + 0.9], [x - w * 0.35 + lean * 0.5, top + 3.4]], rgba(WHITE, 0.9), 0.35);
      };
      spike(6.7, 4.0, 1.35, -0.9); spike(17.3, 4.0, 1.35, 0.9); spike(9.2, 2.3, 1.3, -0.4); spike(14.8, 2.3, 1.3, 0.4); spike(12, 0.7, 1.6, 0);
    },
    hair(c, o) { if (o.t) { sparkle(c, 4.2, 3.4, 1.3); sparkle(c, 19.6, 2.4, 1.0); } else sparkle(c, 19.2, 3.4, 1.2); },
    marks(c) { [[7.6, 14.2], [16.8, 8.2]].forEach(([x, y]) => { stroke(c, [[x - 0.7, y], [x + 0.7, y]], rgba(WHITE, 0.8), 0.3); stroke(c, [[x, y - 0.7], [x, y + 0.7]], rgba(WHITE, 0.8), 0.3); }); },
  },
  shine: { // glowing, with a halo and rays of light
    back(c, o) {
      const { t } = o, cx = 12, cy = 10.5;
      glow(c, 12, 14, 11.8, '#fff3a0', 0.6);
      for (let i = 0; i < 9; i++) {
        const a = (-180 + i * 22.5) * RAD, co = Math.cos(a), si = Math.sin(a), long = (i + t) % 2 === 0;
        const R = Math.min(long ? 11.6 : 9.6, si < -0.01 ? (cy - 0.5) / -si : 99, Math.abs(co) > 0.01 ? 11.4 / Math.abs(co) : 99), r0 = 6.0, w = 0.95;
        const p = [[cx + co * r0 + si * w, cy + si * r0 - co * w], [cx + co * R, cy + si * R], [cx + co * r0 - si * w, cy + si * r0 + co * w]];
        shape(c, p, '#fff3a0', { line: '#e0a41c', lw: 0.3, paint: linear(c, cx + co * r0, cy + si * r0, cx + co * R, cy + si * R, [[0, '#ffe14d'], [1, '#fffbd0']]) });
      }
    },
    hair(c, o) {
      const halo = (w, col) => { c.beginPath(); c.ellipse(12, 3.4, 4.7, 1.45, 0, 0, TAU); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
      halo(1.5, '#c98a10'); halo(0.95, '#ffe94d');
      c.save(); c.beginPath(); c.rect(0, 0, 24, 3.3); c.clip(); halo(0.95, '#fffbd0'); c.restore();
      if (o.t) sparkle(c, 16.4, 2.2, 1.0); else sparkle(c, 8.0, 2.4, 0.9);
    },
  },
  boulder: { // grey rocks on his head and shoulders
    marks(c, o) { [[[7.0, 13.6], [7.8, 14.6], [7.5, 15.6]], [[17.4, 8.6], [16.6, 9.6]], [[9.2, 7.4], [10.0, 8.0]]].forEach((p) => stroke(c, p, rgba(o.def.dark, 0.55), 0.35)); },
    hair(c) {
      rock(c, [[6.2, 7.3], [6.5, 4.6], [8.6, 3.5], [10.8, 4.4], [11.5, 7.0]], [[8.7, 3.9], [8.3, 5.3], [9.1, 6.4]]);
      rock(c, [[10.6, 7.0], [11.4, 3.4], [14.0, 2.0], [17.0, 3.0], [18.0, 7.2]], [[14.3, 2.5], [13.6, 4.4], [14.7, 5.5], [14.3, 6.6]]);
    },
    shF(c) { rock(c, [[3.9, 19.2], [4.2, 17.0], [6.0, 16.0], [7.9, 16.9], [8.2, 19.2]], [[6.1, 16.4], [5.8, 17.8]]); },
    shN(c) { rock(c, [[15.4, 19.3], [15.6, 17.0], [17.3, 16.0], [19.3, 16.9], [19.6, 19.3]], [[17.4, 16.4], [17.1, 17.8]]); },
  },
};

// ---------------------------------------------------------------- putting a frame together
function drawHero(c, id, f) {
  const P = POSES[f], pal = palette(id), T = TOP[id];
  const by = P.by || 0, lean = P.lean || 0, tilt = P.tilt || 0;
  const o = { id, def: pal.def, pal, P, t: P.t, tr: P.tr || [0, 0] };
  if (!P.air) ground(c, 12.4, 29.3, 7.6, 0.7, 0.3);
  c.save();
  if (P.rot) { c.translate(12 + (P.dx || 0), 22 + (P.dy || 0)); c.rotate(P.rot); c.translate(-12, -22); }
  const up = (fn) => { c.save(); c.translate(12, 24 + by); c.rotate(lean); c.translate(-12, -24); fn(); c.restore(); }; // what moves with the chest
  const hd = (fn) => up(() => { c.save(); c.translate(12, 16.5); c.rotate(tilt); c.translate(-12, -16.5); fn(); c.restore(); }); // what moves with the head
  if (T.back) hd(() => T.back(c, o));
  if (!P.armF.over) up(() => drawArm(c, o, P.armF, true));
  if (T.shF) up(() => T.shF(c, o));
  drawLeg(c, o, P.legF, true);
  drawLeg(c, o, P.legN, false);
  up(() => drawBody(c, o));
  hd(() => { drawHead(c, o); if (T.hair) T.hair(c, o); });
  if (P.armF.over) up(() => drawArm(c, o, P.armF, true));
  up(() => {
    if (P.power) { glow(c, 12, 19.6, 5.5, pal.spark, 0.85); }
    const arm = drawArm(c, o, P.armN, false);
    if (T.shN) T.shN(c, o);
    if (T.fx) T.fx(c, o, arm.h);
    if (P.power) { glow(c, 12, 19.4, 2.6, WHITE, 0.9); sparkle(c, 12, 19.4, 2.4, WHITE, pal.id === 'polly' ? '#c9a0ff' : pal.def.shade); }
  });
  c.restore();
}

// ---------------------------------------------------------------- Polly's animal shapes (rainbow, so you can tell it is her)
const TAIL_TO_HEAD = ['#a05cff', '#3f8cff', '#4fd35a', '#ffe14d', '#ff9a2e', '#ff4d4d'];
const PLINE = '#3a1a5a';
const ell = (x, y, rx, ry, rot = 0) => (q) => { q.beginPath(); q.ellipse(x, y, rx, ry, rot, 0, TAU); };

function pollyBird(c, f) {
  const rb = bands(c, 5.5, 0, 20.5, 0, TAIL_TO_HEAD.slice(1));
  // tail feathers
  [[15.4 + f * 0.8, RAINBOW[3]], [12.4 + f * 0.4, RAINBOW[4]], [9.6, RAINBOW[5]]].forEach(([y, col]) => ribbon(c, [[8.5, 11.5, 0.8], [5.4, (y + 11.5) / 2, 1.15], [2.6, y, 1.0], [1.0, y + 0.5, 0.3]], col, { line: PLINE, lw: 0.4 }));
  // body, then head
  part(c, ell(12.2, 11.6, 6.2, 4.3, -0.08), 6, 7.3, 12.4, 8.6, rb, PLINE);
  ball(c, 12.8, 13.8, 3.6, 1.5, '#fff3c0', { line: false, paint: rgba('#fff7d8', 0.4) });
  // crest
  [[16.4, 2.6, RAINBOW[2]], [18.2, 1.0, RAINBOW[1]], [20.2, 2.4, RAINBOW[0]]].forEach(([x, y, col]) => ribbon(c, [[18.0, 5.6, 0.55], [(x + 18) / 2, (y + 5.6) / 2, 0.85], [x, y, 0.35]], col, { line: PLINE, lw: 0.35 }));
  shape(c, [[20.6, 7.3], [23.6, 8.9], [20.6, 10.5]], '#ffb02e', { round: 0.5, line: '#8a4a08', lw: 0.4 });
  ball(c, 18.0, 8.0, 3.7, 3.7, RAINBOW[0], { line: PLINE, hi: 0.5 });
  gloss(c, 16.6, 6.2, 1.5, 0.7, 0.7, -0.5);
  ball(c, 18.4, 10.4, 2.0, 0.9, RAINBOW[1], { line: false, paint: rgba(RAINBOW[1], 0.75) });
  eye(c, 19.3, 7.5, 1.35, 0.5, 0, { line: PLINE });
  // the wing: three feathers, up in frame 0 and down in frame 1
  const fan = f ? [[124, 8.2], [104, 7.4], [82, 6.0]] : [[-126, 9.6], [-104, 8.8], [-80, 7.0]];
  [RAINBOW[5], RAINBOW[4], RAINBOW[3]].forEach((col, i) => leaf(c, 10.6 + i * 0.9, 10.9, fan[i][1], 3.1, fan[i][0] * RAD, col, PLINE));
}

/** Four legs that step: returns a function that draws the two near legs (call it after the body). */
function fourLegs(c, f, xs, top, foot, r, paint) {
  const leg = (x, sw, dim) => {
    const fx = x + sw;
    tube(c, [[x, top], [fx, foot - r * 0.5]], r, '#000000', PLINE, { paint, dim });
    ball(c, fx + 0.5, foot - r * 0.55, r + 0.55, r * 0.75, WHITE, { line: PLINE, lw: 0.4, hi: 0, lo: dim ? 0.5 : 0.22 });
  };
  const s = f ? 1 : -1;
  leg(xs[0] + 1.2, -1.5 * s, 0.25); leg(xs[1] + 1.2, 1.5 * s, 0.25);
  return () => { leg(xs[0], 1.5 * s, 0); leg(xs[1], -1.5 * s, 0); };
}

function pollyDog(c, f) {
  const rb = bands(c, 1.5, 0, 27, 0, TAIL_TO_HEAD);
  ground(c, 14, 19.3, 11, 0.6, 0.28);
  tube(c, [[5.6, 8.8], [3.6, 6.2], [2.6, 3.0 + f * 1.8]], 1.1, '#000000', PLINE, { paint: rb }); // tail, wagging
  const near = fourLegs(c, f, [7.6, 16.4], 12.6, 19.5, 1.45, rb);
  part(c, (q) => rrPath(q, 4.2, 5.8, 16.6, 8.8, 4.2), 4.2, 5.8, 16.6, 8.8, rb, PLINE);
  near();
  // head: snout, then the skull, then a floppy ear
  part(c, (q) => rrPath(q, 21.6, 6.8, 6.0, 4.3, 2.0), 21.6, 6.8, 6.0, 4.3, RAINBOW[0], PLINE, { hi: 0.45 });
  part(c, ell(21.2, 6.3, 4.5, 4.2), 16.7, 2.1, 9, 8.4, bands(c, 16.7, 0, 27, 0, [RAINBOW[1], RAINBOW[0], RAINBOW[0]]), PLINE, { hi: 0.5 });
  gloss(c, 19.8, 3.9, 1.7, 0.75, 0.7, -0.5);
  ball(c, 26.9, 7.6, 0.85, 0.7, '#2a1a3a', { line: false, hi: 0.5, lo: 0 });
  stroke(c, [[23.6, 9.5], [25.0, 10.3], [26.6, 9.6]], PLINE, 0.4, { smooth: true });
  eye(c, 22.9, 5.5, 1.3, 0.5, 0, { line: PLINE });
  shape(c, [[17.8, 2.6], [20.6, 2.0], [20.6, 5.8], [19.2, 9.0], [17.2, 7.8]], RAINBOW[5], { round: 1.1, line: PLINE, lw: 0.45, hi: 0.5 });
}

function pollyCat(c, f) {
  const rb = bands(c, 1, 0, 23, 0, TAIL_TO_HEAD);
  ground(c, 12, 19.3, 9.5, 0.6, 0.28);
  tube(c, [[4.8, 11.6], [2.7, 9.4], [2.3, 5.8], [3.2 + f * 1.3, 2.8]], 0.95, '#000000', PLINE, { paint: rb }); // tail, curling
  const near = fourLegs(c, f, [6.4, 13.8], 13.6, 19.5, 1.2, rb);
  part(c, (q) => rrPath(q, 3.6, 8.4, 14.4, 7.0, 3.4), 3.6, 8.4, 14.4, 7.0, rb, PLINE);
  near();
  // ears behind the head
  [[14.4, 5.6, 14.6, 1.0, 17.8, 3.6], [19.4, 3.6, 22.6, 0.9, 22.8, 5.6]].forEach(([x0, y0, x1, y1, x2, y2], i) => {
    shape(c, [[x0, y0], [x1, y1], [x2, y2]], RAINBOW[i ? 0 : 1], { round: 0.5, line: PLINE, lw: 0.45 });
    shape(c, [[x0 + 1.0, y0 - 0.6], [x1 + (i ? -0.6 : 0.6), y1 + 1.5], [x2 - 1.0, y2 - 0.2]], '#ffb0c8', { round: 0.3, line: false, hi: 0.2, lo: 0 });
  });
  part(c, ell(18.4, 7.7, 4.6, 4.0), 13.8, 3.7, 9.2, 8, bands(c, 13.8, 0, 23.5, 0, [RAINBOW[1], RAINBOW[0], RAINBOW[0]]), PLINE, { hi: 0.5 });
  gloss(c, 16.4, 5.4, 1.7, 0.75, 0.7, -0.5);
  [17.2, 21.0].forEach((x) => eye(c, x, 7.3, 1.25, 0.45, 0, { line: PLINE, iris: '#176a26', pupil: 0.62 }));
  shape(c, [[18.6, 9.0], [19.8, 9.0], [19.2, 9.8]], '#ff9ab0', { round: 0.25, line: '#8a2040', lw: 0.25, hi: 0.3, lo: 0 });
  stroke(c, [[18.1, 10.0], [18.65, 10.6], [19.2, 10.0], [19.75, 10.6], [20.3, 10.0]], PLINE, 0.32, { smooth: true });
  [[16.2, 9.4, 13.4, 8.9], [16.2, 10.1, 13.6, 10.7], [22.0, 9.4, 23.7, 9.0], [22.0, 10.1, 23.6, 10.6]].forEach(([x0, y0, x1, y1]) => stroke(c, [[x0, y0], [x1, y1]], rgba(WHITE, 0.92), 0.25));
}

// ---------------------------------------------------------------- the pictures
export const ART = {};
for (const id of HERO_ORDER) ART['hero_' + id] = { w: FW, h: FH, frames: POSES.length, draw: (c, f) => drawHero(c, id, f) };
ART.pollybird = { w: 24, h: 20, frames: 2, draw: (c, f) => pollyBird(c, f) };
ART.pollydog = { w: 28, h: 20, frames: 2, draw: (c, f) => pollyDog(c, f) };
ART.pollycat = { w: 24, h: 20, frames: 2, draw: (c, f) => pollyCat(c, f) };
