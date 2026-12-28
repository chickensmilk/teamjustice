// Pictures for the third game, "Above the Clouds": the Phoenix Jet, the things in the sky around it, the cockpit
// dashboard, the rooms inside the jet and the close-up pieces of the fix-it puzzles.
// Everything is drawn with the shared toolkit in cv.js, so it has the same soft, round, toy-like look.
//   ART   = { key: { w, h, frames, draw(c, f, w, h) } }      sizes in game units
//   ANIMS = { animKey: [textureKey, [frames], framesPerSecond, repeat] }
import { TAU, WHITE, ball, box, limb, shape, stroke, gloss, glow, ground, star, within, at, linear, roundPaint, lighten, darken, rgba, rng } from './cv.js';

// ---- colours -------------------------------------------------------------------------------------------------
const RED = '#e5412d', ORG = '#ff8a1c', GOLD = '#ffc531', CREAM = '#ffeccb', DEEP = '#b3261e';
const STEEL = '#93a1bf', IRON = '#4b5573', DARK = '#252a45', GLASS = '#74d2ff', NAVY = '#143049';
const GREEN = '#3fc45a', BLUE = '#3f8cff', YELLOW = '#ffc928', SIGNAL = '#e8433a';
const LEAF = '#4fb548', WOOD = '#b9793f', ICE = '#bfeaff', VIOLET = '#a05cff';

// ---- small shared parts --------------------------------------------------------------------------------------
/** Fill and edge the path that was just traced, shaded round inside the box (x, y, w, h). */
function fillPath(c, col, x, y, w, h, o = {}) {
  c.fillStyle = o.paint || roundPaint(c, col, x, y, w, h, o); c.fill();
  if (o.line !== false) { c.lineWidth = o.lw ?? 0.5; c.lineJoin = 'round'; c.strokeStyle = typeof o.line === 'string' ? o.line : darken(col, 0.58); c.stroke(); }
}
/** The points of a leaf / feather / flame outline from (bx, by) to its tip (tx, ty). bend bows it sideways. */
function leafPts(bx, by, tx, ty, wid, bend = 0, o = {}) {
  const dx = tx - bx, dy = ty - by, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  const mx = (bx + tx) / 2 + nx * bend, my = (by + ty) / 2 + ny * bend, N = o.n || 12, A = [], B = [], k = o.peak ?? 0.62, base = o.base ?? 0;
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t, px = u * u * bx + 2 * u * t * mx + t * t * tx, py = u * u * by + 2 * u * t * my + t * t * ty;
    let gx = 2 * u * (mx - bx) + 2 * t * (tx - mx), gy = 2 * u * (my - by) + 2 * t * (ty - my); const gl = Math.hypot(gx, gy) || 1; gx /= gl; gy /= gl;
    const wv = wid * Math.max(base * (1 - t) * (1 - t), Math.pow(Math.sin(Math.PI * Math.pow(t, k)), o.pw ?? 0.85));
    A.push([px - gy * wv, py + gx * wv]); B.unshift([px + gy * wv, py - gx * wv]);
  }
  return { pts: A.concat(B), mid: [mx, my] };
}
/** A feather-shaped panel: glossy, with a light quill line down the middle. */
function feather(c, bx, by, tx, ty, wid, bend, col, o = {}) {
  const { pts, mid } = leafPts(bx, by, tx, ty, wid, bend, o);
  shape(c, pts, col, o);
  if (o.quill !== false) {
    c.beginPath(); c.moveTo(bx + (tx - bx) * 0.12, by + (ty - by) * 0.12); c.quadraticCurveTo(mid[0], mid[1], bx + (tx - bx) * 0.9 + (mid[0] - (bx + tx) / 2) * 0.2, by + (ty - by) * 0.9 + (mid[1] - (by + ty) / 2) * 0.2);
    c.lineWidth = o.qw ?? Math.max(0.35, wid * 0.16); c.lineCap = 'round'; c.strokeStyle = rgba(typeof o.quill === 'string' ? o.quill : lighten(col, 0.55), 0.7); c.stroke();
  }
}
/** A flame: a fat soft tongue from its base to its tip, in three colours with a glow around it. */
function flame(c, bx, by, tx, ty, wid, o = {}) {
  const cols = o.cols || ['#ff7a1a', '#ffc531', '#fff6c8'], bend = o.bend || 0;
  if (o.glow !== false) glow(c, (bx + tx) / 2, (by + ty) / 2, Math.hypot(tx - bx, ty - by) * 0.75, cols[0], o.ga ?? 0.35);
  const lay = [[1, 1], [0.66, 0.78], [0.34, 0.5]];
  lay.forEach(([ws, ls], i) => {
    const { pts } = leafPts(bx, by, bx + (tx - bx) * ls, by + (ty - by) * ls, wid * ws, bend * ls, { peak: 0.5, base: 0.9, pw: 0.7 });
    c.beginPath(); pts.forEach((p, j) => (j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
    c.fillStyle = cols[i]; c.fill();
    if (i === 0 && o.line) { c.lineWidth = o.lw ?? 0.5; c.strokeStyle = o.line; c.lineJoin = 'round'; c.stroke(); }
  });
}
/** A soft light that fades out inside an oval (so that it never meets the edge of its frame). */
function glowE(c, cx, cy, rx, ry, col, a = 0.7) { c.save(); c.translate(cx, cy); c.scale(1, ry / rx); glow(c, 0, 0, rx, col, a); c.restore(); }
/** A four-pointed sparkle. */
function sparkle(c, x, y, r, col = WHITE, a = 1) {
  c.save(); c.globalAlpha = a; c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.28 : r, an = (i * Math.PI) / 4 - Math.PI / 2; c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
  c.closePath(); c.fill(); c.restore();
}
/** A pipe or cable through points: a dark edge, its colour and a strip of light along the top. */
function pipe(c, pts, r, col, o = {}) {
  stroke(c, pts, darken(col, 0.58), r * 2 + (o.lw ?? 0.5) * 2, o);
  stroke(c, pts, col, r * 2, o);
  if (r > 0.6) { c.save(); c.translate(-r * 0.3, -r * 0.35); stroke(c, pts, rgba(lighten(col, 0.6), 0.8), r * 0.55, o); c.restore(); }
}
/** A small round rivet or bolt head. */
function rivet(c, x, y, r = 0.7, col = STEEL) { ball(c, x, y, r, r, col, { lw: 0.3, hi: 0.6 }); }
/** A little status lamp. */
function lamp(c, x, y, r, col, on = true) {
  if (on) glow(c, x, y, r * 2.6, col, 0.55);
  ball(c, x, y, r, r, on ? col : darken(col, 0.55), { lw: 0.35, hi: on ? 0.7 : 0.25 });
  if (on) gloss(c, x - r * 0.3, y - r * 0.35, r * 0.5, r * 0.35, 0.9);
}
/** A dark glass screen with a soft reflection. */
function screen(c, x, y, w, h, r, col = NAVY, o = {}) {
  box(c, x, y, w, h, r, col, { paint: linear(c, 0, y, 0, y + h, [[0, lighten(col, 0.12)], [0.5, col], [1, darken(col, 0.35)]]), line: o.line ?? '#0a1420', lw: o.lw ?? 0.5 });
  within(c, (q) => { q.beginPath(); q.rect(x, y, w, h); q.closePath(); }, (q) => {
    q.fillStyle = 'rgba(255,255,255,0.09)'; q.beginPath(); q.moveTo(x + w * 0.06, y); q.lineTo(x + w * 0.34, y); q.lineTo(x + w * 0.2, y + h); q.lineTo(x - w * 0.08, y + h); q.closePath(); q.fill();
    q.beginPath(); q.moveTo(x + w * 0.4, y); q.lineTo(x + w * 0.46, y); q.lineTo(x + w * 0.32, y + h); q.lineTo(x + w * 0.26, y + h); q.closePath(); q.fill();
  });
}
/** A round gauge with a needle. */
function gauge(c, x, y, r, ang, o = {}) {
  ball(c, x, y, r, r, o.rim || STEEL, { lw: 0.4 });
  ball(c, x, y, r * 0.74, r * 0.74, o.face || CREAM, { lw: 0.3, hi: 0.2, lo: 0.15 });
  if (o.arc) { c.beginPath(); c.arc(x, y, r * 0.52, -Math.PI * 0.35, Math.PI * 0.1); c.lineWidth = r * 0.2; c.strokeStyle = o.arc; c.lineCap = 'butt'; c.stroke(); }
  stroke(c, [[x, y], [x + Math.cos(ang) * r * 0.6, y + Math.sin(ang) * r * 0.6]], o.needle || SIGNAL, Math.max(0.35, r * 0.16));
  c.fillStyle = DARK; c.beginPath(); c.arc(x, y, r * 0.16, 0, TAU); c.fill();
}
/** The Team Justice badge: a circle with a check mark. */
function badge(c, x, y, r) {
  ball(c, x, y, r, r, '#ffd23f', { lw: Math.max(0.35, r * 0.1) });
  ball(c, x, y, r * 0.78, r * 0.78, '#1b2a8a', { lw: 0.3, hi: 0.3 });
  stroke(c, [[x - r * 0.42, y + r * 0.02], [x - r * 0.12, y + r * 0.36]], '#ffd23f', r * 0.24);
  stroke(c, [[x - r * 0.12, y + r * 0.36], [x + r * 0.46, y - r * 0.38]], WHITE, r * 0.24);
}
/** A drop of water. */
function drop(c, x, y, r, col = '#6fc8ff', rot = 0) {
  at(c, x, y, rot, 1, 1, (q) => {
    q.beginPath(); q.moveTo(0, -r * 1.7); q.bezierCurveTo(r * 0.3, -r * 0.8, r, -r * 0.3, r, r * 0.2); q.arc(0, r * 0.2, r, 0, Math.PI); q.bezierCurveTo(-r, -r * 0.3, -r * 0.3, -r * 0.8, 0, -r * 1.7); q.closePath();
    fillPath(q, col, -r, -r * 1.7, r * 2, r * 2.9, { lw: 0.35 });
  });
}
/** A lumpy mass of soft balls (clouds, smoke): one outline round all of them, then every ball softly shaded. parts: [x, y, r]. */
function lumps(c, parts, col, o = {}) {
  if (o.line !== false) {
    c.beginPath(); parts.forEach(([x, y, r]) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); });
    c.lineWidth = (o.lw ?? 0.5) * 2; c.strokeStyle = typeof o.line === 'string' ? o.line : darken(col, 0.3); c.stroke();
  }
  parts.forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill(); });
  parts.forEach(([x, y, r]) => {
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x - r * 0.1, y - r * 0.1, r * 1.05);
    g.addColorStop(0, rgba(lighten(col, o.hi ?? 0.6), 1)); g.addColorStop(0.55, rgba(col, 1)); g.addColorStop(1, rgba(darken(col, o.lo ?? 0.2), 1));
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = g; c.fill();
  });
}
/** A wisp of smoke rising from (x, y). */
function smoke(c, x, y, s = 1, col = '#aab0c4') {
  c.save(); c.globalAlpha = 0.75;
  lumps(c, [[x, y, 1.6 * s], [x + 1.2 * s, y - 2.4 * s, 2 * s], [x - 0.6 * s, y - 5.2 * s, 2.5 * s], [x + 1.6 * s, y - 8 * s, 2.1 * s]], col, { line: false, hi: 0.5, lo: 0.25 });
  c.restore();
}

// ---- the Phoenix Jet -------------------------------------------------------------------------------------------
// Drawn once, in a space 208 wide where the wheels stand on y = 88. The small flying jet is the same drawing made smaller.
function fuselage(c) {
  c.beginPath(); c.moveTo(50, 46);
  c.bezierCurveTo(70, 35, 112, 30.5, 152, 30.5); c.bezierCurveTo(174, 30.5, 190, 36, 193, 45);
  c.bezierCurveTo(194, 52, 187, 57, 175, 59.5); c.bezierCurveTo(146, 64, 96, 62, 50, 46); c.closePath();
}
function wing(c, sx, sy, f, far, L) {
  const lift = f ? -1.6 : 0, tx = sx - 50, ty = sy - 26 + lift; // the far end of the wing's arm; the second frame lifts it a little
  const cols = far ? [DEEP, '#bb2c1f', '#c23a20', '#c94a20', '#cf5c22', '#d67024'] : [RED, '#ee5329', '#f76b25', ORG, '#ffa726', GOLD];
  for (let i = 5; i >= 0; i--) { // the long feathers, swept back
    const t = 0.1 + i * 0.165, bx = sx + (tx - sx) * t, by = sy + (ty - sy) * t, a = ((8 + i * 4.6 + (f ? 1.5 : 0)) * Math.PI) / 180, len = 41 - i * 3.6;
    feather(c, bx, by, bx - Math.cos(a) * len, by - Math.sin(a) * len, 7.6 - i * 0.5, -2.6, cols[i], { lw: L, peak: 0.7, hi: f && !far ? 0.5 : 0.34, qw: 0.7, quill: lighten(cols[i], 0.3) });
  }
  if (!far) for (let i = 4; i >= 0; i--) { // short golden feathers over their roots
    const t = 0.16 + i * 0.18, bx = sx + (tx - sx) * t, by = sy + (ty - sy) * t, a = ((14 + i * 4) * Math.PI) / 180, len = 17 - i * 1.2;
    feather(c, bx, by, bx - Math.cos(a) * len, by - Math.sin(a) * len, 4.4 - i * 0.25, -1.2, i % 2 ? '#ffd75e' : GOLD, { lw: L * 0.8, peak: 0.7 });
  }
  limb(c, sx, sy, tx, ty, far ? 2.6 : 3.4, far ? 1.3 : 1.7, far ? '#c4481e' : GOLD, { lw: L });
  if (far) return;
  ball(c, sx + 2, sy + 1, 7.5, 5, GOLD, { lw: L, rot: -0.5 }); gloss(c, sx - 0.5, sy - 1, 3.6, 1.6, 0.75, -0.5);
}
function jetDraw(c, f, big) {
  const L = big ? 0.6 : 1.1;
  // tail: three long flame-shaped feathers
  const sway = f ? 1.6 : 0;
  [[58, 42, 9, 22 - sway, 7], [56, 45.5, 1.5, 38 + sway * 0.4, 0], [58, 49, 8, 55 + sway, -7]].forEach(([bx, by, tx, ty, bend], i) => {
    feather(c, bx, by, tx, ty, 6.6, bend, i === 1 ? '#ea4a2c' : RED, { lw: L, peak: 0.55, quill: false });
    feather(c, bx, by, bx + (tx - bx) * 0.86, by + (ty - by) * 0.86, 4, bend * 0.86, f ? '#ffa02a' : ORG, { line: false, peak: 0.55, quill: false });
    feather(c, bx, by, bx + (tx - bx) * 0.7, by + (ty - by) * 0.7, 1.9, bend * 0.7, f ? '#ffe07a' : GOLD, { line: false, peak: 0.55, quill: false });
  });
  // the far wing, behind the body
  wing(c, 150, 38.5, f, true, L);
  // tail fin with the badge
  shape(c, [[62, 42], [51, 19], [61, 16.5], [90, 38], [88, 42]], RED, { round: 2.2, lw: L });
  stroke(c, [[53.5, 20.5], [62, 39]], GOLD, 2); stroke(c, [[53.5, 20.5], [62, 39]], lighten(GOLD, 0.5), 0.6);
  badge(c, 68.5, 29.5, big ? 5.6 : 5.2);
  // engine pod under the belly
  limb(c, 74, 61.5, 100, 60.5, 5.6, 4.6, ORG, { lw: L });
  box(c, 66.5, 56, 8, 11, 2.2, IRON, { lw: L }); ball(c, 67.6, 61.5, 2, 4.4, '#1a1c30', { lw: L * 0.6, flat: true });
  shape(c, [[99, 56.2], [108, 60.5], [99, 64.8]], GOLD, { round: 1.6, lw: L });
  gloss(c, 84, 58.4, 9, 1.3, 0.55, 0);
  // body
  fuselage(c); fillPath(c, RED, 50, 30, 144, 34, { lw: L, hi: 0.36 });
  within(c, fuselage, (q) => {
    q.beginPath(); q.moveTo(46, 49); q.bezierCurveTo(90, 55, 150, 54, 196, 49.5); q.lineTo(196, 70); q.lineTo(46, 70); q.closePath();
    q.fillStyle = linear(q, 0, 49, 0, 63, [[0, CREAM], [0.5, '#f7d9a8'], [1, '#d9a878']]); q.fill();
    q.beginPath(); q.moveTo(46, 49); q.bezierCurveTo(90, 55, 150, 54, 196, 49.5); q.lineWidth = 2.2; q.strokeStyle = GOLD; q.stroke();
    q.lineWidth = 0.5; q.strokeStyle = lighten(GOLD, 0.55); q.beginPath(); q.moveTo(46, 48.4); q.bezierCurveTo(90, 54.4, 150, 53.4, 196, 48.9); q.stroke();
    // golden mask round the eye, and a long shine down the back
    q.beginPath(); q.moveTo(152, 28); q.bezierCurveTo(158, 40, 166, 49, 180, 53); q.lineTo(200, 52); q.lineTo(200, 28); q.closePath();
    q.fillStyle = linear(q, 150, 30, 196, 52, [[0, '#ff9a22'], [1, GOLD]]); q.fill();
    if (big) { // the open doorway in the belly, lit from inside
      q.beginPath(); q.rect(126, 47, 18, 20); q.fillStyle = linear(q, 0, 47, 0, 62, [[0, '#5a2a14'], [1, '#ffd98a']]); q.fill();
      q.lineWidth = 1; q.strokeStyle = '#5a1d0a'; q.strokeRect(126, 47, 18, 20);
    }
    const g = q.createLinearGradient(0, 30, 0, 40); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.45, 'rgba(255,255,255,0.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    q.fillStyle = g; q.beginPath(); q.ellipse(118, 35, 52, 3.2, -0.05, 0, TAU); q.fill();
  });
  fuselage(c); c.lineWidth = L; c.strokeStyle = darken(RED, 0.58); c.stroke();
  // portholes
  (big ? [80, 91, 102, 113, 152] : [86, 99, 112, 152]).forEach((x) => {
    const r = big ? 2.7 : 3; ball(c, x, 46.3 + (x - 118) * 0.012, r + 0.9, r + 0.9, GOLD, { lw: L * 0.7 }); ball(c, x, 46.3 + (x - 118) * 0.012, r, r, GLASS, { lw: L * 0.5, hi: 0.7 });
  });
  // crest on the head
  [[164, 32.5, 147, 22, GOLD], [168, 32, 152, 18.5, ORG], [172, 32.4, 159, 17.5, RED]].forEach(([bx, by, tx, ty, col]) => feather(c, bx, by, tx, ty - (f ? 0.8 : 0), 2.9, 2.2, col, { lw: L, peak: 0.6, quill: false }));
  // beak
  c.beginPath(); c.moveTo(186, 49.5); c.quadraticCurveTo(196, 50.5, 199, 51); c.quadraticCurveTo(193, 56, 181, 57.2); c.closePath(); fillPath(c, '#f2a01c', 181, 49, 18, 8, { lw: L });
  c.beginPath(); c.moveTo(186.5, 37.5); c.bezierCurveTo(197, 37.5, 205, 42, 206.5, 50.5); c.bezierCurveTo(201, 49.5, 195, 50.5, 187, 50.8); c.bezierCurveTo(190.5, 46, 190.5, 42, 186.5, 37.5); c.closePath();
  fillPath(c, '#ffd23f', 186, 37, 21, 14, { lw: L, hi: 0.6 }); gloss(c, 195, 41.5, 4.5, 1.5, 0.75, 0.45);
  // the cockpit window: the phoenix's eye
  const eyePath = (q) => { q.beginPath(); q.moveTo(159, 44.5); q.bezierCurveTo(160, 36.5, 174, 33.5, 185, 39.5); q.bezierCurveTo(181, 45.5, 168, 48, 159, 44.5); q.closePath(); };
  eyePath(c); c.lineWidth = L * 2.6; c.strokeStyle = '#5a1d0a'; c.lineJoin = 'round'; c.stroke();
  eyePath(c); c.fillStyle = linear(c, 0, 35, 0, 47, [[0, '#d6f4ff'], [0.5, GLASS], [1, '#2f7fd0']]); c.fill();
  within(c, eyePath, (q) => {
    ball(q, 174.5, 41, 4.6, 4.9, '#17325e', { line: false, hi: 0.3 });
    q.fillStyle = 'rgba(255,255,255,0.5)'; q.beginPath(); q.moveTo(160, 36); q.lineTo(167, 34); q.lineTo(163.5, 48); q.lineTo(158, 48); q.closePath(); q.fill();
  });
  ball(c, 172.8, 39.2, 1.5, 1.5, WHITE, { line: false, flat: true });
  // the near wing
  wing(c, 138, 40, f, false, L);
}
function jetGear(c) {
  ground(c, 112, 87.2, 92, 3.2, 0.3);
  // boarding ramp from the doorway down to the ground
  shape(c, [[127, 61.5], [143, 61.5], [123, 87.5], [106, 87.5]], '#f1d7a6', { round: 0.8, lw: 0.6, hi: 0.3 });
  for (let i = 1; i < 7; i++) { const t = i / 7; stroke(c, [[127 - 21 * t + 1.2, 61.5 + 26 * t], [143 - 20 * t - 1.2, 61.5 + 26 * t]], '#c79a5e', 0.7); }
  stroke(c, [[143, 61.5], [123, 87.5]], ORG, 1.4); stroke(c, [[127, 61.5], [106, 87.5]], darken(ORG, 0.2), 1.2);
  limb(c, 140, 62, 132, 76, 0.7, 0.7, STEEL, { lw: 0.35 });
  // wheels
  [[86, 66, 6.2], [170, 59, 5.2]].forEach(([x, y, r]) => {
    limb(c, x, y, x, 88 - r, 1.6, 1.3, STEEL, { lw: 0.5 }); limb(c, x - 5, y + 3, x - 0.5, y + 9, 0.8, 0.8, IRON, { lw: 0.35 });
    ball(c, x, 88 - r - 0.2, r, r, '#2a2d44', { lw: 0.6, hi: 0.25 }); ball(c, x, 88 - r - 0.2, r * 0.5, r * 0.5, GOLD, { lw: 0.45 }); ball(c, x, 88 - r - 0.2, r * 0.16, r * 0.16, IRON, { line: false, flat: true });
  });
}


// ---- sky things ------------------------------------------------------------------------------------------------
const lumpPath = (parts) => (q) => { q.beginPath(); parts.forEach(([x, y, r]) => { q.moveTo(x + r, y); q.arc(x, y, r, 0, TAU); }); };
const BIGCLOUD = [[42, 44, 22], [70, 31, 26], [100, 35, 24], [124, 50, 20], [22, 62, 18], [32, 72, 24], [62, 64, 30], [94, 66, 30], [126, 74, 21], [19, 88, 16], [45, 88, 20], [75, 89, 19.5], [105, 89, 19.5], [132, 88, 16]];
const STORM = [[10, 18, 6.8], [18, 12, 8.4], [28, 11, 7.8], [35, 17, 6.8], [14, 21.5, 6.6], [24, 20, 8.2], [33, 22, 6]];
const BOLT = [[4.6, 0.7], [8.7, 0.7], [5.9, 9.4], [8.7, 9.9], [2.7, 27.3], [4.5, 14.5], [1.4, 13.9]];
function bolt(c, pts, col, o = {}) { shape(c, pts, col, { round: 0.25, lw: 0.4, ...o }); }

// ---- cockpit dashboard -------------------------------------------------------------------------------------------
/** A sunken well in a panel: dark inside, a shadow under its top edge and a line of light along its bottom edge. */
function well(c, x, y, w, h, r, col) {
  box(c, x - 0.6, y - 0.6, w + 1.2, h + 1.2, r + 0.6, lighten(col, 0.35), { line: false, flat: true });
  box(c, x, y, w, h, r, col, { paint: linear(c, 0, y, 0, y + h, [[0, darken(col, 0.62)], [0.3, darken(col, 0.42)], [1, darken(col, 0.3)]]), line: darken(col, 0.7), lw: 0.5 });
}
function toggle(c, x, y, up) {
  box(c, x - 1.6, y - 2.6, 3.2, 5.2, 1.4, IRON, { lw: 0.35 });
  limb(c, x, y, x, y + (up ? -2.6 : 2.6), 0.7, 0.95, STEEL, { lw: 0.3 });
}
function pushButton(c, f) {
  const on = f === 1, down = f === 2, col = f === 0 ? '#7f93b8' : on ? '#3fd865' : '#2fb354', dy = down ? 3 : 0;
  if (on) glowE(c, 30, 11, 30, 11, '#7dff9a', 0.75);
  box(c, 1, 3.5, 58, 18, 5.5, DARK, { lw: 0.5, hi: 0.2 });
  box(c, 3, 5.5 + dy * 0.6, 54, 14 - dy * 0.6, 5, darken(col, 0.42), { lw: 0.5, flat: true });
  box(c, 3, 2 + dy, 54, 13.4, 5, col, { lw: 0.5, hi: on ? 0.6 : 0.42, lo: 0.3 });
  box(c, 6, 4.2 + dy, 48, 9, 3.6, lighten(col, 0.14), { line: rgba(darken(col, 0.5), 0.35), lw: 0.35, hi: on ? 0.5 : 0.3, lo: 0.12 });
  gloss(c, 18, 5.6 + dy, 13, 1.7, on ? 0.9 : 0.6, 0);
  if (on) { gloss(c, 44, 11 + dy, 8, 2, 0.35, 0); sparkle(c, 50, 5.5, 2, WHITE, 0.9); }
}

// ---- inside the jet ----------------------------------------------------------------------------------------------
const rrect = (x, y, w, h, r) => (q) => { q.beginPath(); q.moveTo(x + r, y); q.lineTo(x + w - r, y); q.arcTo(x + w, y, x + w, y + r, r); q.lineTo(x + w, y + h - r); q.arcTo(x + w, y + h, x + w - r, y + h, r); q.lineTo(x + r, y + h); q.arcTo(x, y + h, x, y + h - r, r); q.lineTo(x, y + r); q.arcTo(x, y, x + r, y, r); q.closePath(); };
const floorShadow = (c, w = 44, h = 40) => ground(c, w / 2, h - 0.7, w * 0.46, 1.5, 0.25);
// snacks
function can(c, x, y, w, h, col) {
  box(c, x, y, w, h, w * 0.28, col, { lw: 0.35 });
  c.fillStyle = rgba(lighten(col, 0.65), 0.9); c.fillRect(x + 0.3, y + h * 0.38, w - 0.6, h * 0.22);
  ball(c, x + w / 2, y + 0.45, w * 0.4, 0.45, '#d5dcea', { lw: 0.25, flat: true });
}
function bag(c, x, y, w, h, col) {
  shape(c, [[x, y + h * 0.1], [x + w * 0.5, y], [x + w, y + h * 0.1], [x + w * 0.94, y + h], [x + w * 0.06, y + h]], col, { round: Math.min(w, h) * 0.18, lw: 0.35 });
  stroke(c, [[x + w * 0.14, y + h * 0.2], [x + w * 0.86, y + h * 0.2]], rgba(darken(col, 0.4), 0.7), 0.3);
  ball(c, x + w / 2, y + h * 0.6, w * 0.24, w * 0.24, lighten(col, 0.7), { line: false, flat: true });
}
function bar(c, x, y, w, h, col) {
  box(c, x, y, w, h, 0.6, col, { lw: 0.35 });
  c.fillStyle = rgba(lighten(col, 0.75), 0.9); c.fillRect(x + w * 0.3, y + 0.3, w * 0.4, h - 0.6);
}
function bottle(c, x, y, w, h, col) {
  box(c, x + w * 0.3, y, w * 0.4, h * 0.34, 0.4, lighten(col, 0.3), { lw: 0.3 });
  box(c, x, y + h * 0.22, w, h * 0.78, w * 0.3, col, { lw: 0.35 });
  box(c, x + w * 0.24, y - 0.3, w * 0.52, h * 0.12, 0.3, WHITE, { lw: 0.25, flat: true });
  c.fillStyle = rgba(WHITE, 0.85); c.fillRect(x + 0.3, y + h * 0.5, w - 0.6, h * 0.2);
}
function sweet(c, x, y, r, col, rot = 0) {
  at(c, x, y, rot, 1, 1, (q) => {
    shape(q, [[-r * 0.8, 0], [-r * 1.9, -r * 0.8], [-r * 1.9, r * 0.8]], lighten(col, 0.4), { round: 0.2, lw: 0.3 });
    shape(q, [[r * 0.8, 0], [r * 1.9, -r * 0.8], [r * 1.9, r * 0.8]], lighten(col, 0.4), { round: 0.2, lw: 0.3 });
    ball(q, 0, 0, r, r, col, { lw: 0.35 });
  });
}
const SNACK = ['#ffc928', '#e8433a', '#3fc45a', '#3f8cff', '#ff8a1c', '#a05cff', '#ff6fa8', '#35c9c0'];
const snack = (c, kind, x, y, w, h, col) => [bag, can, bar, bottle][kind % 4](c, x, y, w, h, col);

function spray(c, x, y, ang, len, n = 5) {
  for (let i = 0; i < n; i++) {
    const a = ang + (i - (n - 1) / 2) * 0.26, l = len * (0.72 + (i % 2) * 0.28), mx = x + Math.cos(a) * l * 0.55, my = y + Math.sin(a) * l * 0.55, ex = x + Math.cos(a + 0.1) * l, ey = y + Math.sin(a + 0.1) * l + l * 0.14;
    stroke(c, [[x, y], [mx, my], [ex, ey]], 'rgba(86,170,240,0.95)', 1, { smooth: true });
    stroke(c, [[x, y], [mx, my], [ex, ey]], 'rgba(235,250,255,0.95)', 0.4, { smooth: true });
    ball(c, ex, ey + 0.3, 0.65, 0.75, '#bfeaff', { lw: 0.25, line: '#3f86c9' });
  }
}
function iceLump(c, pts, a = 0.93) {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  c.save(); c.globalAlpha = a; shape(c, pts, '#c4ecff', { round: 1.4, hi: 0.85, lo: 0.34, line: '#4f8fc4' }); c.restore();
  const k = [cx - 1, cy - 1.2];
  pts.forEach((p, i) => { if (i % 2 === 0) stroke(c, [k, [k[0] + (p[0] - k[0]) * 0.8, k[1] + (p[1] - k[1]) * 0.8]], 'rgba(255,255,255,0.75)', 0.4); else stroke(c, [k, [k[0] + (p[0] - k[0]) * 0.7, k[1] + (p[1] - k[1]) * 0.7]], 'rgba(70,130,200,0.35)', 0.35); });
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  gloss(c, Math.min(...xs) + (cx - Math.min(...xs)) * 0.55, Math.min(...ys) + (cy - Math.min(...ys)) * 0.6, (cx - Math.min(...xs)) * 0.4, (cy - Math.min(...ys)) * 0.25, 0.9);
}
function snowflake(c, x, y, r, col, w = 0.6) {
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2, ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r, bx = x + Math.cos(a) * r * 0.58, by = y + Math.sin(a) * r * 0.58;
    stroke(c, [[x, y], [ex, ey]], col, w);
    [-0.9, 0.9].forEach((d) => stroke(c, [[bx, by], [bx + Math.cos(a + d) * r * 0.32, by + Math.sin(a + d) * r * 0.32]], col, w * 0.85));
  }
}
function leaf(c, x, y, ang, len, col, wid) { feather(c, x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len, wid ?? len * 0.3, len * 0.12, col, { lw: 0.35, peak: 0.7, qw: 0.3 }); }
function flower(c, x, y, r, col, mid = '#ffd23f') {
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - Math.PI / 2; ball(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.52, r * 0.52, col, { lw: 0.3 }); }
  ball(c, x, y, r * 0.42, r * 0.42, mid, { lw: 0.3 });
}
function planter(c, x, y, w, h) {
  box(c, x, y, w, h, 1.6, WOOD);
  for (let i = 1; i < 3; i++) stroke(c, [[x + 0.8, y + (h * i) / 3], [x + w - 0.8, y + (h * i) / 3]], rgba(darken(WOOD, 0.45), 0.6), 0.35);
  box(c, x - 0.6, y - 0.8, w + 1.2, 2.4, 1, lighten(WOOD, 0.18), { lw: 0.4 });
  ball(c, x + w / 2, y - 0.2, w / 2 - 1.2, 0.9, '#5a3a22', { lw: 0.3, flat: true });
}
function tank(c, x, y, w, h, empty, bubbles) {
  const p = rrect(x, y, w, h, 3), yl = y + h * empty;
  p(c); c.fillStyle = linear(c, x, 0, x + w, 0, [[0, '#b4dcf5'], [0.3, '#f3fcff'], [1, '#9cc8e6']]); c.fill();
  within(c, p, (q) => {
    q.fillStyle = linear(q, 0, yl, 0, y + h, [[0, '#5cc4ff'], [1, '#2577dc']]); q.fillRect(x, yl, w, y + h - yl);
    q.fillStyle = 'rgba(255,255,255,0.75)'; q.fillRect(x, yl, w, 0.6);
    if (bubbles) [[0.3, 0.3, 0.9], [0.62, 0.55, 0.7], [0.45, 0.78, 1], [0.72, 0.2, 0.6]].forEach(([u, v, r]) => { q.beginPath(); q.arc(x + w * u, yl + (y + h - yl) * v, r, 0, TAU); q.fillStyle = 'rgba(255,255,255,0.7)'; q.fill(); });
  });
  p(c); c.lineWidth = 0.5; c.strokeStyle = '#2f5f8c'; c.stroke();
  gloss(c, x + w * 0.26, y + h * 0.45, 1.1, h * 0.3, 0.7, 0);
  box(c, x - 1, y - 1.6, w + 2, 3.4, 1.4, STEEL); box(c, x - 1, y + h - 2.2, w + 2, 3.4, 1.4, STEEL);
}
function ventPlate(c, x, y, w, h) {
  box(c, x, y, w, h, 1, '#c5d9e6', { lw: 0.4 });
  for (let i = 1; i < 4; i++) stroke(c, [[x + 1, y + (h * i) / 4], [x + w - 1, y + (h * i) / 4]], '#5b7890', 0.45);
}

function devEngine(c, f) {
  const on = !f;
  floorShadow(c);
  box(c, 9, 34.5, 6, 5.5, 1.2, IRON); box(c, 31, 34.5, 6, 5.5, 1.2, IRON);
  pipe(c, [[36, 27], [45, 27]], 2, STEEL);
  limb(c, 15, 14, 13, 8, 2.7, 2.5, IRON); box(c, 9.4, 4.8, 7.4, 2.8, 1.1, STEEL);
  ball(c, 23, 24, 15, 13.6, ORG); gloss(c, 15.5, 15.6, 6, 2.2, 0.65);
  ball(c, 23, 24, 11.3, 11.3, STEEL);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39; rivet(c, 23 + Math.cos(a) * 10, 24 + Math.sin(a) * 10, 0.7, '#dfe6f2'); }
  const win = (q) => { q.beginPath(); q.arc(23, 24, 8.5, 0, TAU); q.closePath(); };
  win(c);
  if (on) { const g = c.createRadialGradient(23, 29, 1, 23, 25, 10); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#ff9a22'); g.addColorStop(1, '#b3261e'); c.fillStyle = g; } else c.fillStyle = linear(c, 0, 15, 0, 33, [[0, '#39425f'], [1, '#161a2e']]);
  c.fill();
  within(c, win, (q) => {
    if (on) { flame(q, 18, 34, 17, 20.5, 3.6, { glow: false, bend: 1 }); flame(q, 28, 34, 29, 21, 3.4, { glow: false, bend: -1 }); flame(q, 23, 34.5, 23.4, 16.2, 4.6, { glow: false }); }
    else lumps(q, [[18, 31.8, 2.4], [23, 32.6, 2.9], [28, 31.8, 2.3]], '#565c76', { line: false, hi: 0.3 });
  });
  win(c); c.lineWidth = 0.6; c.strokeStyle = '#1a1c30'; c.stroke();
  gloss(c, 19.4, 19.2, 3.8, 1.7, on ? 0.6 : 0.4);
  if (on) { glowE(c, 23, 24, 15, 14, '#ffb02e', 0.3); sparkle(c, 12.6, 2.6, 1.3, '#ffd23f'); sparkle(c, 16.4, 1.8, 0.9, '#ff9a22'); }
  else { c.save(); c.globalAlpha = 0.8; lumps(c, [[12.8, 3.3, 1.3], [15.8, 2.9, 1.7], [19.4, 3, 1.9], [23, 3.6, 1.5], [26, 3, 1.1]], '#b4b9cc', { line: false, hi: 0.5, lo: 0.3 }); c.restore(); }
  gauge(c, 37.4, 10.6, 3.9, on ? -0.5 : 2.5, { arc: on ? ORG : STEEL });
  lamp(c, 7, 30.5, 1.25, on ? GREEN : SIGNAL);
}
function devPower(c, f) {
  const on = !f, zig = [[22, 8.5], [19.2, 12.5], [24.6, 16], [19.6, 20.5], [24.2, 25], [21.4, 30]], redC = '#e04a3a', bluC = '#3f6fd9';
  floorShadow(c);
  box(c, 1.5, 33, 8, 7, 1.6, IRON); box(c, 34.5, 33, 8, 7, 1.6, IRON);
  ball(c, 5.5, 33.6, 1.9, 0.9, '#141628', { line: false, flat: true }); ball(c, 38.5, 33.6, 1.9, 0.9, '#141628', { line: false, flat: true });
  if (on) glowE(c, 22, 19, 17, 19, '#59b8ff', 0.55);
  if (on) { pipe(c, [[15, 5.5], [6, 4.5], [4.5, 18], [5.5, 33.4]], 1.1, redC, { smooth: true }); pipe(c, [[29, 5.5], [38, 4.5], [39.5, 18], [38.5, 33.4]], 1.1, bluC, { smooth: true }); }
  else {
    pipe(c, [[15, 5.5], [8, 5], [7, 15], [10.6, 23.6]], 1.1, redC, { smooth: true }); box(c, 9.4, 23, 2.8, 3.8, 0.8, STEEL, { lw: 0.35 });
    pipe(c, [[29, 5.5], [37.5, 5.5], [39, 14], [34.5, 20], [36.2, 27]], 1.1, bluC, { smooth: true }); box(c, 34.8, 26.4, 2.8, 3.8, 0.8, STEEL, { lw: 0.35 });
    glow(c, 37, 31.2, 3.4, '#ffe14d', 0.8); star(c, 37, 31.2, 2.3, 0.9, 6, '#ffe14d', { lw: 0.3, round: 0.1 }); sparkle(c, 33.6, 30.2, 1, WHITE); sparkle(c, 40, 29.2, 0.9, WHITE);
  }
  box(c, 10, 33.4, 24, 6.6, 2, IRON); lamp(c, 22, 37, 1.15, on ? GREEN : SIGNAL); rivet(c, 13, 37, 0.6); rivet(c, 31, 37, 0.6);
  const tube = rrect(15.5, 6, 13, 27.5, 2.5);
  tube(c); c.fillStyle = linear(c, 15.5, 0, 28.5, 0, on ? [[0, '#4f9fe6'], [0.28, '#dcf5ff'], [0.7, '#8fd0ff'], [1, '#3a78d0']] : [[0, '#1e2540'], [0.3, '#4a547c'], [0.7, '#2c3554'], [1, '#181d33']]); c.fill();
  if (on) within(c, tube, (q) => {
    glowE(q, 22, 19, 6, 13, WHITE, 0.6);
    stroke(q, zig, '#3f8cff', 2.2); stroke(q, zig, WHITE, 0.8);
    stroke(q, [[25, 10], [26.4, 13.6], [24.8, 15]], '#eaf6ff', 0.45); stroke(q, [[19, 22], [17.6, 25.4], [19.4, 27.4]], '#eaf6ff', 0.45);
  });
  tube(c); c.lineWidth = 0.5; c.strokeStyle = on ? '#1d4a8a' : '#0e1224'; c.stroke();
  gloss(c, 18.4, 13, 1, 5.5, on ? 0.75 : 0.3, 0);
  box(c, 13, 2.4, 18, 5, 2, GOLD); box(c, 13, 30.6, 18, 4.4, 1.8, GOLD);
  if (on) { sparkle(c, 31.4, 10.5, 1.2, '#dff3ff'); sparkle(c, 12.4, 24, 1, '#dff3ff'); }
}
function devWater(c, f) {
  const on = !f, brass = '#e0a23a';
  floorShadow(c);
  if (!on) ball(c, 22, 38.9, 15, 1.4, '#6fc8ff', { lw: 0.3, line: '#3f86c9', hi: 0.6 });
  box(c, 2, 36.2, 40, 3.8, 1.4, IRON);
  pipe(c, [[11, 13], [11, 7.5], [32, 7.5], [32, 18]], 1.7, brass);
  pipe(c, [[17.5, 25.5], [25.5, 25.5]], 0.9, brass);
  tank(c, 4.5, 13, 13, 23.4, on ? 0.22 : 0.74, on); tank(c, 25.5, 18, 13, 18.4, on ? 0.28 : 0.8, on);
  box(c, 8.8, 5.4, 4.4, 4.4, 1.2, STEEL); box(c, 29.8, 5.4, 4.4, 4.4, 1.2, STEEL);
  ball(c, 21.5, 7.5, 2.8, 2.8, SIGNAL, { lw: 0.45 }); ball(c, 21.5, 7.5, 1, 1, DARK, { line: false, flat: true });
  gauge(c, 21.5, 25.5, 4, on ? -0.6 : 2.5, { face: '#dcf5ff', arc: BLUE });
  if (on) [[20.4, 19.6, 0.7], [22.8, 17.8, 0.95], [21.2, 15.4, 0.6]].forEach(([x, y, r]) => ball(c, x, y, r, r, '#bfeaff', { lw: 0.25, line: '#3f86c9', hi: 0.8 }));
  lamp(c, 21.5, 33, 1.15, on ? GREEN : SIGNAL);
  if (!on) { spray(c, 13, 6, -2.25, 6.4); spray(c, 31, 6, -0.75, 7); spray(c, 17.6, 29, 0.35, 5.6, 3); drop(c, 20, 35, 0.8); drop(c, 35.6, 12.6, 0.8); drop(c, 6, 10, 0.7); }
}
function devGarden(c, f) {
  const on = !f, vine = '#2f8f3a', dk = '#23742f';
  floorShadow(c);
  stroke(c, [[12, 0], [12, 2.6]], IRON, 0.8); stroke(c, [[32, 0], [32, 2.6]], IRON, 0.8);
  if (on) { c.beginPath(); c.moveTo(9, 5.6); c.lineTo(35, 5.6); c.lineTo(43, 30); c.lineTo(1, 30); c.closePath(); c.fillStyle = linear(c, 0, 5, 0, 30, [[0, 'rgba(255,236,150,0.6)'], [1, 'rgba(255,236,150,0)']]); c.fill(); }
  box(c, 7, 2, 30, 3.6, 1.7, STEEL); box(c, 9, 4.7, 26, 1.5, 0.7, on ? '#fff3b0' : '#6a6f82', { lw: 0.3, flat: true });
  if (on) glowE(c, 22, 6, 15, 3.4, '#fff3b0', 0.85);
  planter(c, 2.5, 31, 18.5, 9); planter(c, 23, 31, 18.5, 9);
  if (on) {
    [6.4, 11.4].forEach((x) => { [-1.9, -1.57, -1.25].forEach((a, i) => leaf(c, x, 30.6, a, 5.2 + (i === 1 ? 1.2 : 0), i === 1 ? LEAF : '#6fca52', 1.1)); ball(c, x, 30.7, 1.5, 1.1, ORG, { lw: 0.35 }); });
    lumps(c, [[15.2, 29.6, 1.9], [17.3, 28.5, 2.3], [19.1, 29.9, 1.7]], '#8fdc5a', { lw: 0.35, line: '#3f8f30', hi: 0.5, lo: 0.3 });
    stroke(c, [[28, 31], [28, 16]], '#9a6a3a', 0.7); stroke(c, [[28, 31], [27.2, 26], [28.6, 21], [27.6, 17]], vine, 0.8, { smooth: true });
    leaf(c, 28, 19.5, -2.6, 4, LEAF); leaf(c, 28, 22, -0.5, 4, '#6fca52'); leaf(c, 28, 26, -2.8, 3.6, '#6fca52');
    [[26.2, 23.6], [30, 25.6], [26.8, 28.2]].forEach(([x, y]) => { ball(c, x, y, 1.6, 1.5, '#e8433a', { lw: 0.35 }); gloss(c, x - 0.4, y - 0.5, 0.6, 0.4, 0.8); });
    stroke(c, [[34.6, 31], [34.6, 23]], vine, 0.7); stroke(c, [[39, 31], [39, 25.4]], vine, 0.7); leaf(c, 34.6, 28, -0.4, 2.8, LEAF); leaf(c, 39, 29, -2.7, 2.6, LEAF);
    flower(c, 34.6, 21.8, 2.3, '#ff6fa8'); flower(c, 39, 24.2, 2, '#a98bff', '#ffe14d');
  } else {
    const V = [[[6, 32], [1.5, 24], [11, 18], [4, 10], [13, 5], [24, 8.5], [21, 2.5]], [[30, 32], [39, 26], [30, 19], [41, 13], [33, 6.5], [27, 3]], [[14, 32], [22, 25], [15, 19], [26, 14], [35, 22], [41.5, 30], [38, 37.5]], [[9, 31], [12, 37.5], [18, 34], [21, 39]], [[26, 32], [23, 36], [29, 38.6]]];
    V.forEach((pts, i) => pipe(c, pts, i < 3 ? 1.25 : 0.95, i % 2 ? dk : vine, { smooth: true, lw: 0.4 }));
    [[1.5, 24, 3.3], [11, 18, -0.2], [4.6, 11, 2.6], [13, 5.4, -1.2], [23, 8, 0.9], [38.6, 26, 0.3], [30.6, 19.4, 2.9], [40.6, 13.4, -0.6], [33.4, 7, -2.3], [22, 25, -1.9], [26, 14.4, -0.9], [35, 22, 1.2], [41, 30, 0.1], [12.4, 37, 2.2], [18, 34.2, -0.9], [15.4, 19.4, 3.6], [29, 38.2, 0.4]].forEach(([x, y, a], i) => leaf(c, x, y, a, 4.2 + (i % 3) * 0.7, i % 2 ? '#3fa33a' : '#5cc44a'));
    [[20.6, 2.6, 1], [27, 3, -1], [38, 37.6, 1], [21, 39, -1]].forEach(([x, y, d]) => { c.beginPath(); c.arc(x + d * 1.1, y, 1.1, 0, TAU * 0.8); c.lineWidth = 0.45; c.strokeStyle = '#7fd65a'; c.lineCap = 'round'; c.stroke(); });
    flower(c, 19, 14.4, 1.7, '#c06cff', '#ffe14d'); flower(c, 36.4, 16.6, 1.5, '#c06cff', '#ffe14d'); ball(c, 9.6, 26.4, 1.4, 1.3, '#e8433a', { lw: 0.35 });
  }
}
function devWind(c, f) {
  const on = !f, cx = 22, cy = 19.5, blade = '#7fd9ea';
  floorShadow(c);
  box(c, 9, 35.4, 26, 4.6, 1.5, IRON);
  box(c, 3, 2.5, 38, 34, 5, '#9fbccf');
  [[5, 4.5], [32, 4.5], [5, 28.5], [32, 28.5]].forEach(([x, y], i) => { if (on || i > 1) ventPlate(c, x, y, 7, 6); else box(c, x, y, 7, 6, 1, '#1e2a44', { lw: 0.4, flat: true }); });
  ball(c, cx, cy, 15.6, 15.6, '#e6eff5'); gloss(c, 13.4, 9.6, 5, 1.8, 0.7);
  ball(c, cx, cy, 12.7, 12.7, '#1e2a44', { paint: linear(c, 0, 7, 0, 32, [[0, '#131a30'], [1, '#34456a']]), lw: 0.5 });
  const blades = (rot, a, edge) => { c.save(); c.globalAlpha = a; for (let i = 0; i < 4; i++) { const an = rot + (i * Math.PI) / 2; feather(c, cx + Math.cos(an) * 1.5, cy + Math.sin(an) * 1.5, cx + Math.cos(an) * 11.6, cy + Math.sin(an) * 11.6, 3.7, 2.6, blade, { lw: 0.4, line: edge, peak: 0.9, quill: false, base: 0.4 }); } c.restore(); };
  if (on) {
    c.save(); c.globalAlpha = 0.34; ball(c, cx, cy, 11.8, 11.8, blade, { line: false, flat: true }); c.restore();
    blades(0.2, 0.42, false); blades(0.2 + Math.PI / 4, 0.3, false);
    [[4.6, 0.3], [7.6, 2.2], [10.2, 4.1]].forEach(([r, a]) => { c.beginPath(); c.arc(cx, cy, r, a, a + 2.1); c.lineWidth = 0.7; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,0.8)'; c.stroke(); });
    [[35, 7, 41.5, 5.4], [36.5, 31, 42.6, 33.4]].forEach(([x0, y0, x1, y1]) => stroke(c, [[x0, y0], [(x0 + x1) / 2, y0 - 1.6], [x1, y1]], 'rgba(255,255,255,0.85)', 0.7, { smooth: true }));
  } else blades(0.5, 1);
  ball(c, cx, cy, 2.9, 2.9, GOLD, { lw: 0.45 }); rivet(c, cx, cy, 0.8, IRON);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.52; rivet(c, cx + Math.cos(a) * 14.2, cy + Math.sin(a) * 14.2, 0.6, '#b9c7d6'); }
  if (!on) {
    at(c, 5, 10.7, 0.32, 1, 1, (q) => ventPlate(q, 0, 0, 7, 6)); rivet(c, 5.4, 10.9, 0.6, GOLD);
    at(c, 39, 10.7, -0.42, 1, 1, (q) => ventPlate(q, -7, 0, 7, 6)); rivet(c, 38.6, 10.9, 0.6, GOLD);
  }
  lamp(c, 22, 37.7, 1.15, on ? GREEN : SIGNAL);
}
function devIce(c, f) {
  const on = !f;
  floorShadow(c);
  box(c, 8, 36, 5.4, 4, 1, IRON); box(c, 30.6, 36, 5.4, 4, 1, IRON);
  box(c, 4.5, 7, 35, 30, 4.5, '#9fd2ee'); box(c, 7, 10.6, 30, 23.6, 3, '#d6f0fc', { lw: 0.35, hi: 0.3, lo: 0.2 });
  ball(c, 16.5, 22.4, 8.2, 8.2, STEEL); ball(c, 16.5, 22.4, 6.8, 6.8, on ? '#2d74d6' : '#2a3352', { lw: 0.4 });
  if (on) glow(c, 16.5, 22.4, 6.4, '#9fe6ff', 0.6);
  snowflake(c, 16.5, 22.4, 5, on ? WHITE : '#6f7ba0');
  box(c, 27.6, 13.4, 7.8, 12.4, 1.5, '#27304f', { lw: 0.4, flat: true });
  for (let i = 0; i < 5; i++) stroke(c, [[28.8, 15.4 + i * 2.1], [34.2, 15.4 + i * 2.1]], on ? '#8fd6ff' : '#55618a', 0.6);
  lamp(c, 31.5, 30.2, 1.25, on ? GREEN : SIGNAL);
  [9, 14.2, 20, 26, 31.4, 36].forEach((x, i) => shape(c, [[x - 1.2, 8.2], [x + 1.2, 8.2], [x, 8.4 + [3.4, 5, 2.8, 4.4, 3, 4.8][i]]], '#e6f7ff', { round: 0.3, lw: 0.3, line: '#6fa6d4' }));
  lumps(c, [[7.2, 7.2, 2.6], [11.6, 6.2, 3], [16.6, 6.8, 2.8], [22, 6, 3.2], [27.6, 6.8, 2.8], [32.6, 6.2, 3], [37, 7.4, 2.5]], '#f6fcff', { lw: 0.35, line: '#7fb0d8', hi: 0.6, lo: 0.14 });
  if (on) { sparkle(c, 36.6, 12.6, 1.3, WHITE); sparkle(c, 9.4, 31, 1.1, WHITE); sparkle(c, 24.6, 30, 0.9, WHITE); }
  else {
    iceLump(c, [[24, 3.4], [33, 1.6], [41.4, 6], [42.6, 15], [36, 19.6], [27, 16.6], [22.6, 9.4]]);
    iceLump(c, [[1.6, 27], [6, 21], [14, 22.6], [18.6, 29], [16, 37.6], [5, 38.6]]);
    iceLump(c, [[23.6, 28], [29.6, 24.4], [36, 28.4], [34.4, 36], [26, 36.6]]);
  }
}
function devBlaster(c, f) {
  const on = !f, body = '#f4f7ff';
  floorShadow(c);
  ball(c, 38, 15.6, 5.7, 5.7, STEEL); ball(c, 38, 15.6, 4.3, 4.3, '#9fdcff', { paint: linear(c, 0, 11, 0, 20, [[0, '#6fc0ff'], [1, '#d9f3ff']]), lw: 0.4 }); gloss(c, 36.6, 13.8, 1.6, 0.9, 0.8);
  if (on) { c.beginPath(); c.moveTo(29.4, 11.4); c.lineTo(38.4, 13.4); c.lineTo(38.4, 17.8); c.lineTo(29.6, 20.4); c.closePath(); c.fillStyle = linear(c, 29, 0, 39, 0, [[0, 'rgba(255,240,150,0.75)'], [1, 'rgba(255,240,150,0.15)']]); c.fill(); }
  box(c, 7, 35, 20, 5, 1.6, IRON); limb(c, 17, 35, 17, 26.5, 2.8, 2.2, STEEL);
  at(c, 17.5, 18.6, -0.19, 1, 1, (q) => {
    box(q, -4.5, -8.6, 7, 2.6, 1, IRON, { lw: 0.4 });                        // sight on top
    ball(q, -10.8, 0, 3, 5.6, GOLD);                                          // back cap
    limb(q, -8.5, 0, 9, 0, 6.2, 4.7, body, { line: '#4b5573', lo: 0.3 }); gloss(q, -4, -3.4, 6.5, 1.3, 0.9, 0);
    [-3.4, 3.2].forEach((x, i) => box(q, x, -6 + i * 0.7, 2, 12 - i * 1.4, 0.9, GOLD, { lw: 0.4 }));
    ball(q, 10.4, 0, 3, 5.9, GOLD); ball(q, 11.2, 0, 2.3, 5, on ? '#fff6b8' : '#8c8f86', { lw: 0.4, hi: on ? 0.8 : 0.2 });
    if (!on) { [[11, -2.4, 1], [11.6, 0.8, 1.2], [10.9, 3, 0.8]].forEach(([x, y, r]) => { q.fillStyle = 'rgba(92,74,56,0.75)'; q.beginPath(); q.ellipse(x, y, r * 0.7, r, 0.3, 0, TAU); q.fill(); }); }
  });
  ball(c, 17, 24.6, 4, 4, GOLD); rivet(c, 17, 24.6, 1, IRON);
  if (on) { glow(c, 29.4, 16, 6.5, '#fff3a0', 0.85); sparkle(c, 29.6, 15.8, 3, WHITE); }
  lamp(c, 11, 37.5, 1.15, on ? GREEN : SIGNAL);
}

// ---- the fix-it puzzle pieces ---------------------------------------------------------------------------------------
/** A tube lying on its side: light along the top, shade underneath. */
function cyl(c, x, y, w, h, col, r = 1.2) {
  box(c, x, y, w, h, r, col, { paint: linear(c, 0, y, 0, y + h, [[0, lighten(col, 0.25)], [0.22, lighten(col, 0.6)], [0.5, col], [1, darken(col, 0.42)]]), line: darken(col, 0.6) });
}
/** The four matching marks: 0 circle, 1 triangle, 2 square, 3 star. */
function symbol(c, k, x, y, r, col, line) {
  const o = { flat: true, lw: 0.5, line: line || false };
  if (k === 0) ball(c, x, y, r * 0.86, r * 0.86, col, o);
  else if (k === 1) shape(c, [[x, y - r], [x + r * 0.98, y + r * 0.72], [x - r * 0.98, y + r * 0.72]], col, { ...o, round: 0.4 });
  else if (k === 2) box(c, x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6, 0.5, col, o);
  else star(c, x, y + r * 0.06, r * 1.12, r * 0.5, 5, col, { ...o, round: 0.2 });
}
const PLUG = [SIGNAL, YELLOW, GREEN, BLUE];
const ICEROCK = [[4.6, 25], [3.4, 15], [8.6, 6.6], [17, 3.4], [25.4, 8.6], [27, 19.6], [22.4, 26.4], [10.4, 27]];

// ---- pictures ------------------------------------------------------------------------------------------------
export const ART = {
  jet: { w: 92, h: 40, frames: 2, draw(c, f) {
    c.save(); c.translate(0, 3.6); c.scale(0.442, 0.442);
    // the engine flame, behind everything
    const len = f ? 46 : 38;
    glowE(c, 46, 62, 34, 17, '#ff8a1c', 0.5);
    flame(c, 67, 61.5, 67 - len, 62.5 + (f ? -1 : 1), 5.6, { glow: false });
    jetDraw(c, f, false);
    // feather shimmer
    if (f) { sparkle(c, 108, 24, 4.2, '#fff6c8', 0.95); sparkle(c, 30, 31, 3.2, '#fff6c8', 0.85); } else { sparkle(c, 96, 16, 3.6, '#fff6c8', 0.9); sparkle(c, 22, 45, 3, '#fff6c8', 0.8); }
    c.restore();
  } },
  jetbig: { w: 208, h: 88, frames: 1, draw(c) { jetGear(c); jetDraw(c, 0, true); } },

  // ---- in the sky ----
  bigcloud: { w: 150, h: 110, frames: 1, draw(c) {
    const col = '#f3f7ff';
    glowE(c, 72, 34, 60, 33, '#ffd76a', 0.6);
    lumps(c, BIGCLOUD, col, { lw: 0.6, line: '#9fb4dc', hi: 0.8, lo: 0.16 });
    within(c, lumpPath(BIGCLOUD), (q) => {
      q.fillStyle = linear(q, 0, 0, 0, 62, [[0, 'rgba(255,214,110,0.6)'], [0.5, 'rgba(255,226,150,0.22)'], [1, 'rgba(255,226,150,0)']]); q.fillRect(0, 0, 150, 62);
      q.fillStyle = linear(q, 0, 70, 0, 110, [[0, 'rgba(120,150,210,0)'], [1, 'rgba(120,150,210,0.3)']]); q.fillRect(0, 70, 150, 40);
    });
    [[58, 20, 9, 3.4], [92, 23, 8, 3], [34, 34, 7, 2.6], [50, 46, 10, 3.2], [86, 48, 10, 3.2]].forEach(([x, y, rx, ry]) => gloss(c, x, y, rx, ry, 0.75, -0.3));
  } },
  stormcloud: { w: 44, h: 30, frames: 2, draw(c, f) {
    const col = f ? '#4d3a86' : '#3f2f70';
    glowE(c, 22, 15, 22, 15, VIOLET, f ? 1 : 0.8);
    lumps(c, STORM, col, { line: '#1a1234', hi: f ? 0.42 : 0.3, lo: 0.5 });
    within(c, lumpPath(STORM), (q) => {
      q.fillStyle = linear(q, 0, 14, 0, 29, [[0, 'rgba(176,108,255,0)'], [1, `rgba(190,120,255,${f ? 0.6 : 0.42})`]]); q.fillRect(0, 14, 44, 16);
      if (f) {
        glow(q, 22, 17, 13, '#e9d4ff', 0.75);
        stroke(q, [[13, 10], [19, 16], [16.5, 17.5], [24, 22], [22, 17.6], [26, 16.6], [30, 12]], '#c79bff', 1.5);
        stroke(q, [[13, 10], [19, 16], [16.5, 17.5], [24, 22], [22, 17.6], [26, 16.6], [30, 12]], WHITE, 0.6);
      }
    });
    gloss(c, 16.5, 8.5, 4, 1.6, f ? 0.5 : 0.3, -0.3); gloss(c, 27, 7.5, 3.4, 1.4, f ? 0.45 : 0.25, -0.3);
  } },
  zap: { w: 10, h: 28, frames: 2, draw(c, f) {
    const pts = f ? BOLT.map(([x, y]) => [10 - x, y]) : BOLT, mid = (k) => pts.map(([x, y]) => [5 + (x - 5) * k + (f ? -0.15 : 0.15), 14 + (y - 14) * (k + 0.28)]);
    glowE(c, 5, 14, 5, 14, VIOLET, f ? 0.8 : 0.55);
    bolt(c, pts, f ? '#b98aff' : '#9a5cf5', { line: '#3a1a7a', hi: 0.5 });
    bolt(c, mid(0.5), f ? WHITE : '#ecdcff', { line: false, flat: true });
  } },
  beam: { w: 16, h: 8, frames: 2, draw(c, f) {
    const x0 = f ? 2.6 : 1;
    glowE(c, 9.5, 4, 6.5, 4, '#ffd23f', 0.7);
    [[2.7, '#ff9d1c'], [1.9, '#ffd23f'], [1, '#fffbe0']].forEach(([wd, col], i) => {
      const { pts } = leafPts(14.6 - i * 0.5, 4, x0 + i * 2.2, 4, wd, 0, { peak: 0.42, base: 0.9, pw: 0.6 });
      c.beginPath(); pts.forEach((p, j) => (j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fillStyle = col; c.fill();
      if (!i) { c.lineWidth = 0.4; c.strokeStyle = '#b85a08'; c.stroke(); }
    });
    sparkle(c, f ? 3.2 : 5.2, f ? 1.8 : 6.4, 1.3, '#fff3b0', 0.9);
  } },
  puffpop: { w: 28, h: 28, frames: 4, draw(c, f) {
    const r = rng(41), col = '#f6f9ff';
    c.save(); c.globalAlpha = [1, 0.95, 0.7, 0.38][f];
    if (f === 0) lumps(c, [[14, 15, 7], [8.5, 16, 4.8], [19.5, 16, 4.8], [12, 10.5, 4.6], [17, 11, 3.8]], col, { line: '#9fb4dc', hi: 0.8, lo: 0.18 });
    else {
      const ring = [0, 6.6, 9.6, 11.6][f], pr = [0, 4, 2.9, 1.7][f], parts = [];
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.3, k = 0.85 + r() * 0.3; parts.push([14 + Math.cos(a) * ring * k, 14 + Math.sin(a) * ring * k * 0.92, pr * (0.8 + r() * 0.4)]); }
      if (f === 1) parts.push([14, 14, 3.4]);
      parts.forEach((p) => lumps(c, [p], col, { line: '#9fb4dc', lw: 0.35, hi: 0.8, lo: 0.18 }));
      if (f < 3) [[14, 3.5], [24, 9], [4, 20]].forEach(([x, y], i) => sparkle(c, 14 + (x - 14) * (f === 1 ? 0.75 : 1), 14 + (y - 14) * (f === 1 ? 0.75 : 1), 1.6 - i * 0.2, WHITE, 0.9));
    }
    c.restore();
  } },

  // ---- the cockpit dashboard ----
  dashpanel: { w: 384, h: 40, frames: 1, draw(c) {
    const top = (q) => { q.moveTo(0, 7); q.quadraticCurveTo(192, -3, 384, 7); };
    const panel = (q) => { q.beginPath(); top(q); q.lineTo(384, 41); q.lineTo(0, 41); q.closePath(); };
    panel(c); c.fillStyle = linear(c, 0, 0, 0, 40, [[0, '#ffb04a'], [0.35, ORG], [1, '#d9621a']]); c.fill();
    within(c, panel, (q) => {
      // soft light across the metal, a darker foot, and the cream trim that follows the curved top edge
      const g = q.createLinearGradient(0, 0, 384, 0); [[0, 0], [0.18, 0.16], [0.3, 0], [0.62, 0], [0.74, 0.14], [0.9, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`));
      q.fillStyle = g; q.fillRect(0, 0, 384, 40);
      q.fillStyle = linear(q, 0, 35.5, 0, 40, [[0, '#a8431a'], [1, '#7c2c14']]); q.fillRect(0, 36.5, 384, 4);
      q.fillStyle = 'rgba(255,220,170,0.5)'; q.fillRect(0, 36.1, 384, 0.4);
      q.beginPath(); top(q); q.lineWidth = 9; q.strokeStyle = CREAM; q.stroke();
      q.beginPath(); q.moveTo(0, 11.6); q.quadraticCurveTo(192, 1.6, 384, 11.6); q.lineWidth = 0.5; q.strokeStyle = '#a8591c'; q.stroke();
      q.beginPath(); q.moveTo(0, 8.2); q.quadraticCurveTo(192, -1.8, 384, 8.2); q.lineWidth = 0.9; q.strokeStyle = 'rgba(255,255,255,0.8)'; q.stroke();
    });
    c.beginPath(); top(c); c.lineWidth = 0.8; c.strokeStyle = '#7a3a12'; c.stroke();
    // the wells the game fills: the autopilot button, the alarm lamp, the message screen and the route strip
    well(c, 11, 11, 62, 24, 6, '#c9601c');
    ball(c, 92, 22, 13.6, 13.6, CREAM, { lw: 0.5, hi: 0.3, lo: 0.3 }); ball(c, 92, 22, 12.3, 12.3, '#3a2a2a', { paint: linear(c, 0, 10, 0, 34, [[0, '#241a1e'], [1, '#5a4038']]), line: '#1c1216', lw: 0.5 });
    box(c, 111.6, 6.6, 160.8, 30.8, 5, CREAM, { lw: 0.5, hi: 0.25, lo: 0.3 }); screen(c, 114, 9, 156, 26, 3.2, '#0f3a40');
    box(c, 277.8, 9.8, 98.4, 24.4, 4.6, CREAM, { lw: 0.5, hi: 0.25, lo: 0.3 }); screen(c, 280, 12, 94, 20, 2.8, '#0f3a40');
    // decoration in the gaps: little dials, switches, lamps and rivets
    gauge(c, 5.6, 17.5, 3.6, -2.2, { arc: GREEN }); toggle(c, 5.6, 28.5, true);
    toggle(c, 76.6, 17, true); toggle(c, 76.6, 28.5, false);
    gauge(c, 107.6, 15.5, 2.9, -0.7, { arc: SIGNAL }); lamp(c, 107.6, 24, 1.1, YELLOW); lamp(c, 107.6, 29.5, 1.1, GREEN);
    gauge(c, 274.6, 15, 2.6, -1.9, { arc: BLUE }); toggle(c, 274.6, 26.5, false);
    lamp(c, 379.6, 15, 1.1, GREEN); lamp(c, 379.6, 21, 1.1, YELLOW); lamp(c, 379.6, 27, 1.1, BLUE);
    for (let x = 18; x < 384; x += 29) { const t = x / 384, y = (1 - t) * (1 - t) * 7 + 2 * t * (1 - t) * -3 + t * t * 7; rivet(c, x, y + 2.4, 0.75, '#e8c58a'); }
  } },
  autobtn: { w: 60, h: 22, frames: 3, draw(c, f) { pushButton(c, f); } },
  alarm: { w: 24, h: 24, frames: 2, draw(c, f) {
    if (f) { glow(c, 12, 12, 12, '#ff5a3c', 0.85); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39; stroke(c, [[12 + Math.cos(a) * 9.6, 12 + Math.sin(a) * 9.6], [12 + Math.cos(a) * 11.4, 12 + Math.sin(a) * 11.4]], 'rgba(255,214,150,0.9)', 0.7); } }
    ball(c, 12, 12, 9, 9, STEEL, { lw: 0.5 }); ball(c, 12, 12, 7.7, 7.7, DARK, { lw: 0.4, flat: true });
    ball(c, 12, 12, 7.1, 7.1, f ? '#ff3626' : '#7e2026', { lw: 0.45, hi: f ? 0.75 : 0.3, lo: f ? 0.2 : 0.45, line: f ? '#8a1208' : '#3a0c12' });
    if (f) glow(c, 11.4, 11.4, 5.2, '#fff0c0', 0.9);
    ball(c, 12, 12, 2.3, 2.3, f ? '#fff6dc' : '#55141a', { line: false, hi: 0.2, lo: f ? 0 : 0.2 });
    gloss(c, 9.2, 8.6, 3.2, 1.7, f ? 0.95 : 0.5);
    c.beginPath(); c.arc(12, 12, 5.4, 0.5, 1.9); c.lineWidth = 0.6; c.lineCap = 'round'; c.strokeStyle = f ? 'rgba(255,220,180,0.7)' : 'rgba(255,150,150,0.25)'; c.stroke();
  } },
  // ---- inside the jet ----
  pilotseat: { w: 56, h: 44, frames: 2, draw(c, f) {
    const seat = '#4a78d8';
    ground(c, 28, 43.3, 26, 1.5, 0.22);
    // the windscreen: glass and its curved frame
    const glassP = (q) => { q.beginPath(); q.moveTo(24, 2.6); q.bezierCurveTo(40, 1.2, 52, 8, 53.6, 25); q.lineTo(33, 28); q.closePath(); };
    glassP(c); c.fillStyle = linear(c, 24, 2, 54, 26, [[0, 'rgba(200,238,255,0.55)'], [1, 'rgba(120,200,255,0.22)']]); c.fill();
    within(c, glassP, (q) => { q.fillStyle = 'rgba(255,255,255,0.4)'; q.beginPath(); q.moveTo(35, 1); q.lineTo(40, 2); q.lineTo(36.5, 28); q.lineTo(32.5, 28); q.closePath(); q.fill(); q.beginPath(); q.moveTo(42.5, 3); q.lineTo(44.5, 4); q.lineTo(41, 27); q.lineTo(39.6, 27); q.closePath(); q.fill(); });
    pipe(c, [[21, 3], [41, 1.6], [52.4, 9], [53.6, 25.6]], 1.3, ORG, { smooth: true });
    // the console
    shape(c, [[36, 28], [55.2, 25], [55.2, 43.8], [37.6, 43.8]], ORG, { round: 1.6 });
    shape(c, [[31.4, 27.6], [54.8, 22.6], [55.4, 26.2], [35.4, 31]], CREAM, { round: 1.1 });
    limb(c, 43.6, 24.6, 42.2, 18.6, 0.65, 0.65, STEEL, { lw: 0.35 }); ball(c, 42.2, 18.2, 1.5, 1.5, RED, { lw: 0.4 });
    limb(c, 48.6, 23.6, 49.6, 18, 0.65, 0.65, STEEL, { lw: 0.35 }); ball(c, 49.6, 17.6, 1.5, 1.5, GOLD, { lw: 0.4 });
    screen(c, 39.4, 31.2, 6.8, 4.8, 1, '#0f3a40', { lw: 0.4 }); stroke(c, [[40.4, 34.4], [41.8, 33], [43, 34], [45.2, 32.4]], '#7dff9a', 0.4);
    screen(c, 47.4, 30.2, 6, 4.8, 1, '#0f3a40', { lw: 0.4 }); ball(c, 50.4, 32.6, 1.3, 1.3, '#49e0d0', { line: false, flat: true }); ball(c, 50.4, 32.6, 0.7, 0.7, '#0f3a40', { line: false, flat: true });
    lamp(c, 40.6, 39, 0.9, YELLOW); lamp(c, 43.4, 39, 0.9, BLUE);
    ball(c, 49.8, 39, 2.6, 2.6, CREAM, { lw: 0.4 }); lamp(c, 49.8, 39, 1.8, '#3fe06a', f === 1);
    limb(c, 35.4, 28.6, 29.8, 26, 1.1, 0.9, IRON, { lw: 0.4 });
    c.beginPath(); c.ellipse(28.8, 25.4, 1.9, 4.8, 0.3, 0, TAU); c.lineWidth = 1.9; c.strokeStyle = DARK; c.stroke(); c.lineWidth = 0.5; c.strokeStyle = '#7b86ad'; c.beginPath(); c.ellipse(28.5, 25.2, 1.9, 4.8, 0.3, 3.3, 5); c.stroke();
    // the pilot's chair, facing right
    box(c, 9, 41.2, 14, 2.6, 1.3, IRON); limb(c, 16, 41.2, 16, 36, 1.7, 1.7, STEEL);
    shape(c, [[4, 10.4], [11.4, 8.8], [14.4, 33], [6.4, 34.8]], seat, { round: 2.8 });
    stroke(c, [[7, 14], [9.2, 30]], rgba(lighten(seat, 0.5), 0.6), 0.6);
    ball(c, 7.4, 8.4, 4.2, 3.5, lighten(seat, 0.12), { rot: -0.15 }); gloss(c, 6, 6.8, 2, 1, 0.6);
    box(c, 6.2, 30.4, 19.6, 6.4, 3, seat); gloss(c, 13, 32, 5, 1, 0.5, 0);
    limb(c, 18.2, 26.4, 18.2, 31, 0.7, 0.7, STEEL, { lw: 0.35 }); limb(c, 10.4, 25.6, 21, 25.6, 1.4, 1.4, GOLD);
  } },
  gps: { w: 26, h: 34, frames: 2, draw(c, f) {
    ground(c, 13, 33.3, 10, 1.2, 0.22);
    box(c, 6, 31, 14, 3, 1.4, IRON); limb(c, 13, 31, 13, 20.6, 1.5, 1.2, STEEL);
    box(c, 1, 1.5, 24, 19.6, 3.4, ORG); box(c, 2.4, 2.9, 21.2, 16.8, 2.4, CREAM, { lw: 0.35 });
    screen(c, 3.4, 3.9, 19.2, 14.8, 1.8, '#0f3a40', { lw: 0.4 });
    glowE(c, 13, 11.3, 9.4, 7.2, '#49e0d0', 0.3);
    c.lineWidth = 0.22; c.strokeStyle = 'rgba(120,230,220,0.2)'; c.beginPath();
    for (let x = 6.6; x < 22; x += 3.2) { c.moveTo(x, 4.4); c.lineTo(x, 18.2); } for (let y = 7; y < 18; y += 3.2) { c.moveTo(3.9, y); c.lineTo(22.1, y); } c.stroke();
    const P = (t) => [7.6 + 11 * t, 14.4 - 6.6 * t - Math.sin(t * Math.PI) * 2.4];
    for (let i = 1; i < 7; i++) { const [x, y] = P(i / 7.4); c.fillStyle = '#ffe98a'; c.beginPath(); c.arc(x, y, 0.5, 0, TAU); c.fill(); }
    lumps(c, [[5.6, 15.2, 1.25], [7.2, 14.4, 1.6], [8.8, 15.3, 1.15]], WHITE, { lw: 0.3, line: '#5fa8c8', hi: 0.4, lo: 0.2 });
    glow(c, 19.4, 8.6, 3.6, VIOLET, 0.6);
    box(c, 18, 6.4, 2.8, 6.4, 0.4, '#3b2a63', { lw: 0.3, line: '#c79bff' }); [17.6, 19, 20.4].forEach((x) => box(c, x, 5.2, 0.9, 1.5, 0.2, '#3b2a63', { lw: 0.25, line: '#c79bff' }));
    const [hx, hy] = P(0.4);
    if (f) { glow(c, hx, hy, 3.6, '#ff6b5a', 0.8); c.beginPath(); c.arc(hx, hy, 2.3, 0, TAU); c.lineWidth = 0.4; c.strokeStyle = '#ffb3a8'; c.stroke(); }
    ball(c, hx, hy, f ? 1.3 : 1, f ? 1.3 : 1, f ? '#ff5a4a' : '#c9463c', { lw: 0.3, line: WHITE, hi: 0.6 });
    gloss(c, 6.4, 6, 3, 1.2, 0.35);
  } },
  shipdoor: { w: 22, h: 34, frames: 1, draw(c) {
    const arch = (q, x, y, w, r) => { q.moveTo(x, 35); q.lineTo(x, y + r); q.arcTo(x, y, x + r, y, r); q.lineTo(x + w - r, y); q.arcTo(x + w, y, x + w, y + r, r); q.lineTo(x + w, 35); q.closePath(); };
    c.beginPath(); arch(c, 0.8, 0.8, 20.4, 7.4); arch(c, 4.6, 4.6, 12.8, 4.4);
    c.fillStyle = linear(c, 0, 0, 22, 0, [[0, '#ffa63c'], [0.2, ORG], [0.8, '#f07a14'], [1, '#c9591a']]); c.fill('evenodd');
    c.lineWidth = 0.5; c.strokeStyle = darken(ORG, 0.58); c.lineJoin = 'round'; c.stroke();
    c.beginPath(); arch(c, 2.2, 2.2, 17.6, 6.2); c.lineWidth = 0.7; c.strokeStyle = 'rgba(255,236,203,0.9)'; c.stroke();
    c.beginPath(); arch(c, 3.7, 3.7, 14.6, 5); c.lineWidth = 0.45; c.strokeStyle = rgba(darken(ORG, 0.5), 0.6); c.stroke();
    [10, 17, 24, 31].forEach((y) => { rivet(c, 2.75, y, 0.55, '#ffe2b0'); rivet(c, 19.25, y, 0.55, '#ffe2b0'); });
    box(c, 8.4, 1.4, 5.2, 2.6, 1.1, CREAM, { lw: 0.35 }); lamp(c, 11, 2.7, 0.8, GREEN);
    box(c, 0.6, 32.6, 4.4, 1.6, 0.5, STEEL, { lw: 0.35 }); box(c, 17, 32.6, 4.4, 1.6, 0.5, STEEL, { lw: 0.35 });
  } },
  dev_engine: { w: 44, h: 40, frames: 2, draw: devEngine },
  dev_power: { w: 44, h: 40, frames: 2, draw: devPower },
  dev_water: { w: 44, h: 40, frames: 2, draw: devWater },
  dev_garden: { w: 44, h: 40, frames: 2, draw: devGarden },
  dev_wind: { w: 44, h: 40, frames: 2, draw: devWind },
  dev_ice: { w: 44, h: 40, frames: 2, draw: devIce },
  dev_blaster: { w: 44, h: 40, frames: 2, draw: devBlaster },
  vending: { w: 30, h: 44, frames: 2, draw(c, f) {
    const body = '#e04a3a';
    ground(c, 15, 43.3, 14, 1.3, 0.25);
    box(c, 3.5, 41, 4, 3, 0.8, DARK); box(c, 22.5, 41, 4, 3, 0.8, DARK);
    box(c, 1.5, 1, 27, 41.4, 3, body);
    box(c, 3.2, 2.4, 23.6, 3.4, 1.6, CREAM, { lw: 0.35 }); ['#ffc928', '#3fc45a', '#3f8cff', '#ff6fa8'].forEach((col, i) => ball(c, 10.2 + i * 3.2, 4.1, 0.85, 0.85, col, { lw: 0.25 }));
    const win = rrect(3.4, 7.2, 16.6, 25.8, 1.6);
    win(c); c.fillStyle = linear(c, 0, 7, 0, 33, f ? [[0, '#dfe9f2'], [1, '#aebfd0']] : [[0, '#f5fcff'], [1, '#cfe6f5']]); c.fill();
    within(c, win, (q) => {
      [13.3, 19.6, 25.9, 32.2].forEach((y, r) => {
        if (!f) for (let i = 0; i < 4; i++) snack(q, r, 4.5 + i * 3.85, y - 5, 3.2, 5, SNACK[(i * 3 + r * 5) % 8]);
        box(q, 3, y, 17.4, 1, 0.3, STEEL, { lw: 0.25 });
        if (f) { q.fillStyle = 'rgba(60,80,110,0.16)'; q.fillRect(3.4, y - 5.3, 16.6, 1.6); }
      });
      q.fillStyle = 'rgba(255,255,255,0.28)'; q.beginPath(); q.moveTo(5, 7); q.lineTo(9.6, 7); q.lineTo(5.4, 33); q.lineTo(3, 33); q.closePath(); q.fill();
    });
    win(c); c.lineWidth = 0.6; c.strokeStyle = '#5a1d14'; c.stroke();
    box(c, 21.4, 7.2, 5.8, 25.8, 1.4, '#bb3328', { lw: 0.35 });
    box(c, 22.9, 9.2, 2.8, 3.8, 0.6, STEEL, { lw: 0.3 }); stroke(c, [[24.3, 10.2], [24.3, 12]], DARK, 0.5);
    for (let i = 0; i < 6; i++) ball(c, 23.3 + (i % 2) * 2, 15.6 + Math.floor(i / 2) * 2.2, 0.7, 0.7, CREAM, { lw: 0.25 });
    lamp(c, 24.3, 24.6, 1, f ? SIGNAL : GREEN);
    box(c, 22.7, 27.8, 3.2, 3.4, 0.8, DARK, { lw: 0.3, flat: true });
    box(c, 4.4, 34.8, 15.6, 5.4, 1.6, DARK, { lw: 0.4 }); box(c, 5.6, 35.8, 13.2, 2.6, 1, '#465078', { lw: 0.3 }); gloss(c, 9, 36.6, 3, 0.6, 0.5, 0);
    gloss(c, 6, 2.2, 3, 0.8, 0.5, 0);
  } },
  cabinet: { w: 34, h: 44, frames: 2, draw(c, f) {
    const door = '#cf8d4e', dk = darken(WOOD, 0.35), r = rng(77);
    ground(c, 17, 43.3, 16, 1.3, 0.25);
    box(c, 6, 41, 3.6, 3, 0.8, dk); box(c, 24.4, 41, 3.6, 3, 0.8, dk);
    if (!f) {
      box(c, 4, 2.4, 26, 39.4, 2.4, WOOD);
      box(c, 15.2, 5.2, 3.6, 34.4, 1, '#3a2414', { lw: 0.3, flat: true });
      bag(c, 15.4, 17.4, 3.4, 4.4, '#ffc928'); bar(c, 15.8, 25, 2.6, 4, '#3f8cff'); ball(c, 17, 13.6, 1.3, 1.3, '#ff6fa8', { lw: 0.3 });
      c.beginPath(); c.moveTo(5.2, 5.4); c.lineTo(16.8, 5.4); c.quadraticCurveTo(14.4, 22.4, 16.8, 39.4); c.lineTo(5.2, 39.4); c.quadraticCurveTo(3.4, 22.4, 5.2, 5.4); c.closePath(); fillPath(c, door, 4, 5.4, 13, 34, { hi: 0.55 });
      c.beginPath(); c.moveTo(28.8, 5.4); c.lineTo(17.2, 5.4); c.quadraticCurveTo(19.6, 22.4, 17.2, 39.4); c.lineTo(28.8, 39.4); c.quadraticCurveTo(30.6, 22.4, 28.8, 5.4); c.closePath(); fillPath(c, door, 17, 5.4, 13, 34, { hi: 0.5 });
      [[6.8, 7.2, 7.2], [20.2, 7.2, 7.2]].forEach(([x, y, w]) => { box(c, x, y, w, 30.4, 2, lighten(door, 0.1), { lw: 0.35, line: rgba(dk, 0.7), hi: 0.5, lo: 0.2 }); gloss(c, x + 2.6, y + 8, 1.6, 6, 0.45, 0); });
      ball(c, 13.4, 22.4, 1.2, 1.2, GOLD, { lw: 0.4 }); ball(c, 20.6, 22.4, 1.2, 1.2, GOLD, { lw: 0.4 });
      stroke(c, [[13.6, 22.4], [20.4, 22.4]], '#7a4a22', 0.6);
      box(c, 3, 1, 28, 3.2, 1.4, lighten(WOOD, 0.15));
      [[1.8, 14, 0.6, 12.6], [1.4, 20, 0, 19.4], [32.2, 14, 33.4, 12.6], [32.6, 20, 34, 19.4]].forEach(([a, b, d, e]) => stroke(c, [[a, b], [d, e]], 'rgba(60,40,30,0.55)', 0.4));
    } else {
      shape(c, [[5.6, 3.2], [0.8, 1.4], [0.8, 42.8], [5.6, 41.2]], door, { round: 0.6, hi: 0.5 }); shape(c, [[28.4, 3.2], [33.2, 1.4], [33.2, 42.8], [28.4, 41.2]], darken(door, 0.12), { round: 0.6 });
      box(c, 4.6, 2.4, 24.8, 39.4, 2.2, WOOD); box(c, 6.4, 4.4, 21.2, 36.2, 1.2, '#4a2f1c', { paint: linear(c, 0, 4, 0, 40, [[0, '#2c1a10'], [1, '#5c3c24']]), lw: 0.4 });
      [[4.4, 15.6], [16.6, 28], [29, 40.6]].forEach(([y0, y1], k) => {
        for (let i = 0; i < 6; i++) { const h = (y1 - y0) * (0.72 + r() * 0.24), x = 6.6 + i * 3.5; snack(c, Math.floor(r() * 4), x, y1 - h, 3.4, h, SNACK[Math.floor(r() * 8)]); }
        for (let i = 0; i < 5; i++) { const h = (y1 - y0) * (0.4 + r() * 0.16), x = 8 + i * 4; at(c, x + 1.7, y1 - h / 2 + 0.4, (r() - 0.5) * 0.7, 1, 1, (q) => snack(q, k + i + 1, -1.7, -h / 2, 3.4, h, SNACK[(i * 3 + k * 2 + 1) % 8])); }
        if (k < 2) box(c, 6.4, y1, 21.2, 1, 0.3, WOOD, { lw: 0.3 });
      });
      box(c, 3.6, 1, 26.8, 3.2, 1.4, lighten(WOOD, 0.15));
      // snacks bursting out and falling to the floor
      at(c, 4.6, 33, -0.5, 1, 1, (q) => bag(q, -2.2, -2.8, 4.4, 5.6, '#3fc45a')); at(c, 29.4, 21.6, 0.45, 1, 1, (q) => bag(q, -2.2, -2.8, 4.4, 5.6, '#ff8a1c'));
      at(c, 28.6, 9.4, 0.9, 1, 1, (q) => bar(q, -1.4, -3, 2.8, 6, '#a05cff')); at(c, 5, 11.6, -0.7, 1, 1, (q) => bottle(q, -1.5, -3, 3, 6, '#35c9c0'));
      at(c, 25.4, 41.6, 1.5708, 1, 1, (q) => can(q, -1.7, -2.6, 3.4, 5.2, '#e8433a')); at(c, 12.4, 41.2, -1.4, 1, 1, (q) => can(q, -1.7, -2.6, 3.4, 5.2, '#3f8cff'));
      sweet(c, 18.6, 42.2, 1.15, '#ff6fa8', 0.4); sweet(c, 5.6, 42.3, 1.05, '#ffc928', -0.3); sweet(c, 30.4, 42.3, 1.05, '#35c9c0', 0.2); sweet(c, 17, 37.4, 1.1, '#e8433a', -0.5);
    }
  } },
  bunk: { w: 34, h: 22, frames: 1, draw(c) {
    const frame = '#f07a14', blanket = '#5b78e0';
    ground(c, 17, 21.4, 16, 1.1, 0.22);
    box(c, 2.8, 16.6, 2.8, 5.4, 0.8, darken(frame, 0.3)); box(c, 28.6, 16.6, 2.8, 5.4, 0.8, darken(frame, 0.3));
    box(c, 0.8, 2.4, 3.8, 17.2, 1.7, frame); box(c, 29.8, 7.4, 3.4, 12.2, 1.6, frame);
    box(c, 2.6, 13.8, 29, 4.8, 1.6, darken(frame, 0.08));
    box(c, 3.6, 9.6, 27, 5.6, 2.4, '#fff8ea', { lo: 0.2 });
    ball(c, 8.6, 8.4, 4.8, 2.6, WHITE, { lo: 0.16, line: '#9aa3c4' }); gloss(c, 7, 7.4, 2.2, 0.8, 0.7, 0);
    shape(c, [[13.4, 8], [30.4, 8.4], [30.8, 15.8], [12.8, 15.8]], blanket, { round: 1.8 });
    box(c, 12.4, 7.8, 4.2, 8.2, 1.7, '#d6e2ff', { lw: 0.4 });
    star(c, 21.4, 12, 1.7, 0.75, 5, '#ffe14d', { lw: 0.3, round: 0.15 }); star(c, 27, 11, 1.2, 0.55, 5, '#ffe14d', { lw: 0.3, round: 0.1 });
    ball(c, 24.4, 13.8, 0.7, 0.7, '#ff9db8', { line: false, flat: true }); ball(c, 18.6, 10, 0.6, 0.6, '#9fe6ff', { line: false, flat: true });
    gloss(c, 20, 9.2, 5, 0.7, 0.4, 0);
  } },
  beanbag: { w: 22, h: 16, frames: 1, draw(c) {
    const col = '#93796a';
    ground(c, 11, 15.3, 10.6, 1, 0.25);
    c.beginPath(); c.moveTo(1.2, 12.6); c.bezierCurveTo(0, 6.6, 3.4, 2.6, 7.4, 2.6); c.bezierCurveTo(9.4, 2.7, 9.8, 4, 11.4, 4); c.bezierCurveTo(13, 4, 13.4, 1.8, 16, 1.8); c.bezierCurveTo(19.6, 1.6, 22.2, 7, 20.9, 12.4); c.bezierCurveTo(20.4, 15, 16.5, 15.6, 11, 15.6); c.bezierCurveTo(5.4, 15.6, 1.7, 15, 1.2, 12.6); c.closePath();
    fillPath(c, col, 0.6, 1.4, 21, 14.4, { hi: 0.5, lo: 0.42 });
    stroke(c, [[11.4, 4.6], [10.6, 9.4], [11.2, 15.2]], rgba(darken(col, 0.5), 0.55), 0.45, { smooth: true });
    stroke(c, [[5.4, 3.6], [4, 8.6], [5, 14.6]], rgba(darken(col, 0.5), 0.4), 0.4, { smooth: true }); stroke(c, [[17.6, 3], [18.8, 8.4], [17.6, 14.6]], rgba(darken(col, 0.5), 0.4), 0.4, { smooth: true });
    gloss(c, 5.6, 5, 2.6, 1.3, 0.45); gloss(c, 15.4, 4.2, 2.2, 1.1, 0.35);
    ball(c, 11.3, 4.5, 0.7, 0.7, darken(col, 0.4), { lw: 0.25 });
  } },
  sunstone: { w: 18, h: 18, frames: 2, draw(c, f) {
    glow(c, 9, 9, 9, '#ffd23f', f ? 1 : 0.6);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - Math.PI / 2, tip = (i % 2 ? 7 : 8) + (f ? 0.8 : 0), k = Math.cos(a), s = Math.sin(a); shape(c, [[9 + k * 4.4 - s * 1.4, 9 + s * 4.4 + k * 1.4], [9 + k * tip, 9 + s * tip], [9 + k * 4.4 + s * 1.4, 9 + s * 4.4 - k * 1.4]], f ? '#ffc02e' : '#ffa51e', { round: 0.3, lw: 0.4 }); }
    ball(c, 9, 9, 5.2, 5.2, f ? '#ffd23f' : '#ffc02a', { hi: 0.6, lw: 0.5 });
    const oct = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39; oct.push([9 + Math.cos(a) * 3.3, 9 + Math.sin(a) * 3.3]); }
    shape(c, oct, f ? '#fff0a8' : '#ffe07a', { lw: 0.3, line: rgba('#b86a08', 0.6), hi: 0.7, lo: 0.25 });
    oct.forEach(([x, y]) => stroke(c, [[x, y], [9 + (x - 9) * 1.5, 9 + (y - 9) * 1.5]], rgba('#b86a08', 0.45), 0.3));
    gloss(c, 7.6, 7.4, 2, 1.2, 0.95);
    if (f) { sparkle(c, 12.4, 5.4, 2.4, WHITE); sparkle(c, 5, 12.6, 1.3, WHITE, 0.9); } else sparkle(c, 12.2, 5.8, 1.3, WHITE, 0.85);
  } },
  // ---- the fix-it puzzle pieces ----
  fx_burner: { w: 30, h: 30, frames: 2, draw(c, f) {
    if (f) glowE(c, 15, 11, 14, 11, '#ff9a22', 0.6);
    pipe(c, [[-1, 27.2], [8, 27.2]], 1.3, '#e0a23a');
    box(c, 5, 25, 20, 4.4, 1.6, IRON);
    shape(c, [[8.2, 25.6], [21.8, 25.6], [19.6, 15.4], [10.4, 15.4]], STEEL, { round: 1 });
    [18.4, 21.6].forEach((y) => stroke(c, [[9.6 - (y - 21) * 0.2, y], [20.4 + (y - 21) * 0.2, y]], rgba(darken(STEEL, 0.5), 0.6), 0.45));
    box(c, 9, 12.4, 12, 4.2, 1.8, f ? '#ffb24a' : '#b3bfd8'); ball(c, 15, 13, 4.9, 1.2, f ? '#fff3b0' : '#1a1c30', { lw: 0.35, flat: true });
    [11, 13, 15, 17, 19].forEach((x) => ball(c, x, 15.2, 0.5, 0.5, f ? '#fff3b0' : '#1a1c30', { line: false, flat: true }));
    if (f) { flame(c, 11, 13.6, 9.4, 6.6, 2, { glow: false }); flame(c, 19, 13.6, 20.6, 6.6, 2, { glow: false }); flame(c, 15, 14, 15, 1.2, 5, { glow: false, line: '#c8401f', lw: 0.4 }); sparkle(c, 6.4, 5.4, 1.5, '#ffe98a'); sparkle(c, 24, 8.4, 1.2, '#ffe98a'); }
    else { smoke(c, 15, 10.6, 0.72, '#aeb6cc'); gloss(c, 11.6, 13.4, 1.6, 0.6, 0.5, 0); }
  } },
  fx_pipe: { w: 30, h: 30, frames: 2, draw(c, f) {
    const brass = '#e0a23a', bolts = (q, x, y) => [[x + 1.9, y + 2.2], [x + 7.1, y + 2.2], [x + 1.9, y + 13.8], [x + 7.1, y + 13.8]].forEach(([bx, by]) => rivet(q, bx, by, 1, '#eef2f8'));
    if (f) {
      cyl(c, -2, 13, 34, 10, brass);
      cyl(c, 10.5, 10, 9, 16, STEEL, 1.6); bolts(c, 10.5, 10); cyl(c, 13.2, 9, 3.6, 18, '#b7c2d8', 1);
      sparkle(c, 22.6, 8, 3.4, WHITE); sparkle(c, 6.4, 9.6, 1.6, WHITE, 0.9); gloss(c, 5, 15, 3.4, 0.9, 0.8, 0);
    } else {
      box(c, 12, 14.6, 6, 8, 0.4, '#1a1c30', { line: false, flat: true });
      cyl(c, -2, 13, 15.4, 10, brass); cyl(c, 16.6, 14.6, 15.4, 10, brass);
      at(c, 21.4, 19.4, 0.16, 1, 1, (q) => { cyl(q, -4.5, -8, 9, 16, STEEL, 1.6); bolts(q, -4.5, -8); });
      spray(c, 15, 13.4, -1.57, 11.4, 7); spray(c, 15, 23.4, 1.57, 4.6, 3);
      drop(c, 5.4, 6.6, 1.1, '#6fc8ff', -0.3); drop(c, 25, 5.6, 1, '#6fc8ff', 0.3); drop(c, 8.6, 27.4, 0.9);
    }
  } },
  fx_vine: { w: 30, h: 30, frames: 2, draw(c, f) {
    if (f) {
      pipe(c, [[15.6, 31], [15.4, 22], [14.6, 11]], 2, '#3fa33a', { smooth: true });
      ball(c, 14.6, 10.8, 2.05, 0.9, '#c9eaa0', { lw: 0.4, line: '#23742f', flat: true });
      leaf(c, 15.6, 19.6, -0.55, 8.4, '#5cc44a', 2.9);
      sparkle(c, 8.6, 9, 2.4, WHITE); sparkle(c, 22.4, 6, 1.4, WHITE, 0.9);
    } else {
      c.translate(15, 15); c.scale(0.86, 0.86); c.translate(-15, -15.6);
      pipe(c, [[27, 28], [22, 20], [12, 24.6], [4.6, 16], [9, 6], [17.4, 9], [19, 16.6], [10, 27.6]], 1.6, '#23742f', { smooth: true });
      pipe(c, [[3, 27.6], [6, 18], [14, 22], [22, 14], [14, 7], [7.4, 12], [12, 19], [21, 22.6], [27, 15], [24, 6], [17, 3]], 1.8, '#2f8f3a', { smooth: true });
      [[6, 18, 3.4], [22, 14, -0.3], [9, 6.4, -2.2], [17.4, 9, -0.9], [24.6, 7, 0.2], [21, 22.6, 1.2], [12, 24.6, 2.3], [26.4, 16, 0.9], [4.6, 15.6, -2.9]].forEach(([x, y, a], i) => leaf(c, x, y, a, 5 + (i % 3) * 0.8, i % 2 ? '#3fa33a' : '#5cc44a'));
      [[17, 3, 1], [3, 27.6, -1], [10, 27.6, 1]].forEach(([x, y, d]) => { c.beginPath(); c.arc(x + d * 1.3, y, 1.3, 0, TAU * 0.8); c.lineWidth = 0.5; c.strokeStyle = '#7fd65a'; c.lineCap = 'round'; c.stroke(); });
    }
  } },
  fx_ice: { w: 30, h: 30, frames: 3, draw(c, f) {
    if (f === 2) {
      ball(c, 15, 24.4, 10, 2.6, '#8fd6ff', { lw: 0.4, line: '#3f86c9', hi: 0.7, lo: 0.3 }); gloss(c, 11.4, 23.6, 3.4, 0.7, 0.9, 0);
      drop(c, 22.4, 16.4, 1.1); drop(c, 9.4, 18.4, 0.9); sparkle(c, 15.6, 12.6, 1.8, WHITE, 0.9);
      return;
    }
    ground(c, 15, 27.2, 12, 1.5, 0.2);
    iceLump(c, ICEROCK, 0.95);
    if (f === 1) {
      const A = [[16.4, 3.8], [14, 9.6], [17.6, 13], [13.6, 18], [16.6, 21.4], [14.6, 26.6]], B = [[17.6, 13], [22.6, 14.6], [26, 13.4]], C = [[13.6, 18], [8.6, 18.6], [4.6, 21.6]];
      [A, B, C].forEach((p) => { stroke(c, p, WHITE, 1.3); stroke(c, p, '#2f6fb4', 0.55); });
      shape(c, [[26.6, 4.6], [28.8, 6], [27, 7.6]], '#d6f3ff', { round: 0.2, lw: 0.3, line: '#4f8fc4' }); shape(c, [[2, 8.4], [4.2, 7.4], [3.8, 10]], '#d6f3ff', { round: 0.2, lw: 0.3, line: '#4f8fc4' });
    }
  } },
  fx_lens: { w: 30, h: 30, frames: 2, draw(c, f) {
    if (f) glow(c, 15, 15, 15, '#fff3a0', 0.6);
    ball(c, 15, 15, 13, 13, GOLD); ball(c, 15, 15, 10.5, 10.5, IRON, { lw: 0.4, flat: true });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.26; rivet(c, 15 + Math.cos(a) * 11.7, 15 + Math.sin(a) * 11.7, 0.7, '#fff0b8'); }
    ball(c, 15, 15, 9.7, 9.7, f ? '#a8e4ff' : '#98a3a2', { hi: f ? 0.85 : 0.22, lo: f ? 0.3 : 0.4 });
    if (f) {
      c.beginPath(); c.arc(15, 15, 7.6, 0.4, 1.9); c.lineWidth = 0.8; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,0.7)'; c.stroke();
      gloss(c, 11.4, 10.6, 4.6, 2.4, 0.95); sparkle(c, 19.6, 10.4, 3.4, WHITE); sparkle(c, 10.6, 19.6, 1.8, WHITE, 0.9); sparkle(c, 25.6, 4.6, 1.5, WHITE, 0.9);
    } else {
      within(c, (q) => { q.beginPath(); q.arc(15, 15, 9.5, 0, TAU); q.closePath(); }, (q) => {
        [[11, 11.4, 3.4, 2.2, 0.5], [18.6, 13.4, 2.6, 3.6, -0.4], [13.4, 19.4, 3.8, 2.2, -0.2], [20.4, 20.4, 2.2, 1.7, 0.6], [16, 8, 2.2, 1.2, 0.1]].forEach(([x, y, rx, ry, rot]) => { q.fillStyle = 'rgba(92,74,56,0.62)'; q.beginPath(); q.ellipse(x, y, rx, ry, rot, 0, TAU); q.fill(); });
        [3.2, 4.6, 6].forEach((r) => { q.beginPath(); q.arc(19, 18, r, 3.4, 5.4); q.lineWidth = 0.4; q.strokeStyle = 'rgba(60,50,44,0.5)'; q.stroke(); });
      });
      gloss(c, 11, 10, 3, 1.4, 0.25);
    }
  } },
  fx_hatch: { w: 30, h: 30, frames: 2, draw(c, f) {
    const plate = (q, x, y) => { box(q, x, y, 17, 14, 1.6, '#c5d9e6'); for (let i = 1; i < 5; i++) { stroke(q, [[x + 2, y + i * 2.8], [x + 15, y + i * 2.8]], '#4f6c86', 0.9); stroke(q, [[x + 2, y + i * 2.8 + 0.5], [x + 15, y + i * 2.8 + 0.5]], 'rgba(255,255,255,0.7)', 0.3); } };
    box(c, 2.4, 2.4, 25.2, 21.2, 3.4, '#9fbccf'); [[4.4, 4.4], [25.6, 4.4], [4.4, 21.6], [25.6, 21.6]].forEach(([x, y]) => rivet(c, x, y, 0.65, '#dfeaf2'));
    if (f) {
      plate(c, 6.5, 6);
      box(c, 3.4, 10.6, 5.2, 4.8, 1.2, GOLD, { lw: 0.45 }); ball(c, 6, 13, 1, 1, IRON, { lw: 0.3 });
      rivet(c, 23.4, 7.6, 0.9, GOLD); rivet(c, 23.4, 18.4, 0.9, GOLD);
      lamp(c, 15, 26.6, 1.3, GREEN); sparkle(c, 24.6, 3.6, 2.2, WHITE);
    } else {
      box(c, 6.5, 6, 17, 14, 1.6, '#1e2a44', { paint: linear(c, 0, 6, 0, 20, [[0, '#101628'], [1, '#34456a']]), lw: 0.5 });
      [[10, 16], [15, 12.6], [20, 16.4]].forEach(([x, y]) => stroke(c, [[x - 2, y], [x + 2, y - 1.4]], 'rgba(127,217,234,0.5)', 0.8));
      at(c, 23.4, 6.4, -0.42, 1, 1, (q) => plate(q, -17, 0)); rivet(c, 23.4, 6.6, 1, GOLD);
      box(c, 3.4, 10.6, 5.2, 4.8, 1.2, GOLD, { lw: 0.45 }); at(c, 6, 13, 0.9, 1, 1, (q) => box(q, -0.7, -0.6, 4.2, 1.3, 0.6, IRON, { lw: 0.3 }));
      lamp(c, 15, 27.4, 1.2, SIGNAL);
    }
  } },
  fx_plug: { w: 30, h: 30, frames: 4, draw(c, f) {
    const col = PLUG[f];
    pipe(c, [[15, 21], [15, 25], [10.6, 27.6], [12, 31.4]], 1.5, '#3a4160', { smooth: true });
    box(c, 10, 0.8, 2.6, 5.4, 0.9, '#d5dcea'); box(c, 17.4, 0.8, 2.6, 5.4, 0.9, '#d5dcea');
    box(c, 12, 19.4, 6, 4.4, 1.4, darken(col, 0.3));
    box(c, 5.6, 4.6, 18.8, 16.2, 4.6, col); gloss(c, 10.4, 6.8, 4.4, 1.2, 0.75, 0);
    symbol(c, f, 15, 12.8, 4.6, WHITE, darken(col, 0.6));
  } },
  fx_socket: { w: 30, h: 30, frames: 8, draw(c, f) {
    const k = f % 4, col = PLUG[k], inn = f > 3;
    box(c, 2.4, 2.4, 25.2, 25.2, 5, '#e3e9f3'); [[5.4, 5.4], [24.6, 5.4], [5.4, 24.6], [24.6, 24.6]].forEach(([x, y]) => rivet(c, x, y, 0.75, '#aab6cc'));
    if (inn) glow(c, 15, 15, 14.5, lighten(col, 0.25), 0.8);
    ball(c, 15, 15, 10, 10, col);
    if (!inn) {
      ball(c, 15, 15, 7.6, 7.6, '#1c2238', { paint: linear(c, 0, 7, 0, 23, [[0, '#0e1222'], [1, '#353d5e']]), lw: 0.5 });
      symbol(c, k, 15, 15, 4.4, lighten(col, 0.2), '#0a0d1a');
      box(c, 11.4, 21.2, 1.4, 0.9, 0.3, '#0a0d1a', { line: false, flat: true }); box(c, 17.2, 21.2, 1.4, 0.9, 0.3, '#0a0d1a', { line: false, flat: true });
    } else {
      pipe(c, [[15, 21], [15, 26], [12.6, 31.4]], 1.5, '#3a4160', { smooth: true });
      box(c, 7, 6.6, 16, 15.6, 4.4, col, { hi: 0.6 }); gloss(c, 11, 8.6, 3.8, 1.1, 0.8, 0);
      glow(c, 15, 14.4, 6.5, WHITE, 0.7); symbol(c, k, 15, 14.4, 4.4, WHITE, darken(col, 0.6));
      sparkle(c, 23.4, 5.6, 2.4, WHITE);
    }
  } },
};

export const ANIMS = {
  jet_fly: ['jet', [0, 1], 10, -1],
  stormcloud_idle: ['stormcloud', [0, 1], 5, -1],
  zap_flick: ['zap', [0, 1], 14, -1],
  beam_fly: ['beam', [0, 1], 14, -1],
  puffpop_go: ['puffpop', [0, 1, 2, 3], 14, 0],
  alarm_flash: ['alarm', [0, 1], 6, -1],
  gps_blink: ['gps', [0, 1], 2, -1],
  sunstone_glow: ['sunstone', [0, 1], 4, -1],
};
