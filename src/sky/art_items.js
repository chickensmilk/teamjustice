// Smooth pictures of the small shared things the engine already knows by name: pick-ups, the hearts and badges
// of the top bar, the heroes' power shots, the villain's magic shots, what wraps a caught creature, and the pets.
// Every picture keeps the key, the frame size, the number of frames and the place inside the frame of its
// pixel-art original (src/gfx/sprites.js and sprites2.js), so positions and collisions still fit.
import { TAU, ball, box, limb, shape, stroke, gloss, glow, eye, star, within, linear, roundPaint, lighten, darken, rgba, mix } from './cv.js';

const INK = '#1b1b33';

// ---------------------------------------------------------------- small helpers
/** Fill the current path with round shading and give it its thin edge (the same recipe as cv.js). */
function paint(c, col, x, y, w, h, o = {}) {
  c.fillStyle = o.paint || roundPaint(c, col, x, y, w, h, o);
  c.fill(o.rule || 'nonzero');
  if (o.line !== false) { c.lineWidth = o.lw ?? 0.5; c.lineJoin = 'round'; c.strokeStyle = typeof o.line === 'string' ? o.line : darken(col, 0.58); c.stroke(); }
}
/** Add a rounded rectangle to the current path. */
function rr(c, x, y, w, h, r) {
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arcTo(x + w, y, x + w, y + r, r); c.lineTo(x + w, y + h - r); c.arcTo(x + w, y + h, x + w - r, y + h, r);
  c.lineTo(x + r, y + h); c.arcTo(x, y + h, x, y + h - r, r); c.lineTo(x, y + r); c.arcTo(x, y, x + r, y, r); c.closePath();
}
/** A line with a darker line under it, so it has an edge like the solid parts. */
function edged(c, pts, col, w, edge, o = {}) {
  stroke(c, pts, edge || darken(col, 0.58), w + (o.ew ?? 0.7), o);
  stroke(c, pts, col, w, o);
}
/** A four-point twinkle with pinched sides. */
function twinkle(c, cx, cy, r, col = '#ffffff', k = 0.2) {
  c.beginPath(); c.moveTo(cx, cy - r);
  c.quadraticCurveTo(cx + r * k, cy - r * k, cx + r, cy); c.quadraticCurveTo(cx + r * k, cy + r * k, cx, cy + r);
  c.quadraticCurveTo(cx - r * k, cy + r * k, cx - r, cy); c.quadraticCurveTo(cx - r * k, cy - r * k, cx, cy - r);
  c.closePath(); c.fillStyle = col; c.fill();
}
const poly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
const fillPoly = (c, pts, col) => { poly(c, pts); c.fillStyle = col; c.fill(); };

// ---------------------------------------------------------------- pick-ups and the top bar
function gem(c, f) {
  const T = 1.0, G = 5.2, B = 13.2, L = 0.7, R = 11.3, tl = 3.5, tr = 8.5; // table, girdle and tip heights; left, right
  const s = f ? 1.0 : 0, il = 4.1 + s, ir = 7.9 + s * 0.5; // the inner facets slide sideways as the jewel turns
  const out = [[tl, T], [tr, T], [R, G], [6, B], [L, G]];
  within(c, (k) => poly(k, out), () => {
    fillPoly(c, out, '#2f9be6');
    fillPoly(c, [[tl, T], [il, G], [L, G]], f ? '#7fdcff' : '#a6ecff');
    c.fillStyle = linear(c, 4, T, 8, G, [[0, '#e6fbff'], [1, '#8fe2ff']]); poly(c, [[tl, T], [tr, T], [ir, G], [il, G]]); c.fill();
    fillPoly(c, [[tr, T], [R, G], [ir, G]], f ? '#3f9fe8' : '#55b9f2');
    fillPoly(c, [[L, G], [il, G], [6, B]], f ? '#2f86dc' : '#3fa4ee');
    c.fillStyle = linear(c, 6, G, 6, B, [[0, '#a98bff'], [1, '#6a5cf0']]); poly(c, [[il, G], [ir, G], [6, B]]); c.fill();
    fillPoly(c, [[ir, G], [R, G], [6, B]], f ? '#2f7fd6' : '#2468c4');
    glow(c, 6, 6.6, 5.2, '#ffffff', 0.38); // the light inside
    c.lineWidth = 0.3; c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,0.55)';
    [[[tl, T], [il, G], [6, B]], [[tr, T], [ir, G], [6, B]], [[L, G], [R, G]]].forEach((l) => { c.beginPath(); l.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); });
  });
  poly(c, out); c.lineWidth = 0.55; c.lineJoin = 'round'; c.strokeStyle = '#12306a'; c.stroke();
  gloss(c, 5.2 + s, 2.6, 1.9, 0.8, 0.85, -0.2);
  twinkle(c, f ? 8.6 : 3.3, f ? 3.4 : 3.6, 1.5);
}

function heartPath(c) {
  c.beginPath(); c.moveTo(4.5, 2.5);
  c.bezierCurveTo(4.0, 0.2, 0.5, 0.1, 0.55, 3.0); c.bezierCurveTo(0.6, 5.0, 3.1, 6.2, 4.5, 7.6);
  c.bezierCurveTo(5.9, 6.2, 8.4, 5.0, 8.45, 3.0); c.bezierCurveTo(8.5, 0.1, 5.0, 0.2, 4.5, 2.5); c.closePath();
}
function heart(c, f) {
  heartPath(c);
  if (f) { // empty: a dark hollow
    paint(c, '#3a3f58', 0.5, 0.3, 8, 7.3, { paint: linear(c, 0, 0.5, 0, 7.5, [[0, 'rgba(26,29,46,0.78)'], [1, 'rgba(70,76,104,0.7)']]), line: '#161828', lw: 0.6 });
    return;
  }
  paint(c, '#ff3b5c', 0.5, 0.3, 8, 7.3, { hi: 0.5, lo: 0.42, line: '#5a0f1f', lw: 0.55 });
  gloss(c, 2.6, 2.3, 1.5, 0.9, 0.9, -0.7);
  within(c, heartPath, () => glow(c, 6.4, 5.2, 2.4, '#ff9aa8', 0.35));
}

function emblem(c, f) {
  const on = !f, ring = on ? '#ffd23f' : '#666b80', disc = on ? '#2238b4' : '#262a40', blade = on ? '#ffffff' : '#8a8fa4', gold = on ? '#ffd84a' : '#70758a', edge = on ? '#0e1650' : '#14162a';
  ball(c, 8, 8, 7.6, 7.6, ring, on ? { hi: 0.55 } : { hi: 0.18, lo: 0.3 });
  ball(c, 8, 8, 5.8, 5.8, disc, { hi: on ? 0.34 : 0.1, lw: 0.4, line: on ? '#8a5a08' : '#30344a' });
  if (on) within(c, (k) => { k.beginPath(); k.arc(8, 8, 5.6, 0, TAU); k.closePath(); }, () => glow(c, 6.2, 5.6, 4.2, '#7f9cff', 0.4));
  // the check mark: a short gold stroke, and a long stroke that is a sword
  const d = Math.SQRT1_2, V = [6.0, 10.8], at = (t, n = 0) => [V[0] + d * t + d * n, V[1] - d * t + d * n];
  const check = [[3.5, 8.3], V, at(2.4)];
  stroke(c, check, edge, 2.0); stroke(c, [at(2.4, -1.9), at(2.4, 1.9)], edge, 1.5);
  const bl = [at(2.4, -0.85), at(8.0, -0.85), at(9.9), at(8.0, 0.85), at(2.4, 0.85)];
  poly(c, bl); c.lineWidth = 0.7; c.lineJoin = 'round'; c.strokeStyle = edge; c.stroke();
  c.fillStyle = on ? linear(c, ...at(5, -0.9), ...at(5, 0.9), [[0, '#ffffff'], [0.5, '#ffffff'], [0.52, '#c4d4f4'], [1, '#c4d4f4']]) : blade; c.fill();
  stroke(c, check, gold, 1.3); stroke(c, [at(2.4, -1.9), at(2.4, 1.9)], gold, 0.85);
  if (on) { gloss(c, 4.4, 3.6, 2.4, 1.0, 0.75, -0.75); twinkle(c, 12.9, 3.9, 1.3); }
}

function flag(c, f) {
  limb(c, 3, 27.4, 3, 3, 0.95, 0.95, '#c8ccd6', { paint: linear(c, 2, 0, 4, 0, [[0, '#f0f2f8'], [0.45, '#c8ccd6'], [1, '#7a8094']]), line: '#1a1f3a' });
  ball(c, 3, 1.8, 1.45, 1.45, '#ffd23f', { hi: 0.6 });
  if (f) { // reached: the team's blue flag flies at the top
    c.beginPath(); c.moveTo(3.9, 3.2); c.bezierCurveTo(8, 1.6, 11.5, 5.4, 17.2, 4.6); c.bezierCurveTo(13, 8.6, 9, 8.2, 3.9, 11.6); c.closePath();
    paint(c, '#2f5fe0', 4, 2, 13, 10, { paint: linear(c, 4, 0, 17, 3, [[0, '#2a52cc'], [0.3, '#5f8cff'], [0.6, '#2f5fe0'], [1, '#2444b4']]), line: '#141c50' });
    stroke(c, [[6.6, 6.5], [7.9, 8.0], [11.4, 4.9]], '#141c50', 1.5); stroke(c, [[7.9, 8.0], [11.4, 4.9]], '#ffffff', 0.8); stroke(c, [[6.6, 6.5], [7.9, 8.0]], '#ffd23f', 0.8);
    gloss(c, 7, 3.7, 2.2, 0.7, 0.5, 0.2);
  } else { // not reached yet: a small grey flag hangs low
    c.beginPath(); c.moveTo(3.9, 15.4); c.bezierCurveTo(8.2, 15.2, 10.8, 17.6, 10.4, 22); c.bezierCurveTo(8.6, 20.6, 6.4, 22.4, 3.9, 23.6); c.closePath();
    paint(c, '#8a8f9e', 4, 15, 7, 9, { paint: linear(c, 4, 0, 11, 0, [[0, '#7a7f8e'], [0.4, '#a8adba'], [1, '#6a6f7e']]), line: '#1a1f3a' });
  }
}

function sparkle(c) { glow(c, 3.5, 3.5, 3.4, '#ffffff', 0.5); twinkle(c, 3.5, 3.5, 3.4, '#ffffff', 0.16); glow(c, 3.5, 3.5, 1.4, '#ffffff', 0.9); }
function softDot(c, w) {
  const r = w / 2, g = c.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.7, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.beginPath(); c.arc(r, r, r, 0, TAU); c.fill();
}

function signpost(c) {
  box(c, 9.9, 11, 2.2, 12.8, 0.5, '#8a623a', { paint: linear(c, 9.9, 0, 12.1, 0, [[0, '#a87c4c'], [0.5, '#8a623a'], [1, '#5c3f22']]), line: '#3a2208' });
  box(c, 1.3, 1.3, 19.4, 11.4, 1.8, '#cf9040', { hi: 0.36, lo: 0.34, line: '#3a2208' });
  stroke(c, [[2.6, 2.5], [19.4, 2.5]], 'rgba(255,232,170,0.55)', 0.5);
  [[4, 4.6, 18], [4, 7.1, 14.6], [4, 9.6, 16.6]].forEach(([x, y, x2]) => stroke(c, [[x, y], [x2, y]], '#5a3a12', 0.85));
  [[3, 3], [19, 3], [3, 11], [19, 11]].forEach(([x, y]) => { c.fillStyle = '#6a4418'; c.beginPath(); c.arc(x, y, 0.4, 0, TAU); c.fill(); });
  gloss(c, 6, 3.6, 3.4, 1.0, 0.3, -0.1);
}

function key(c) {
  const C = '#8fe0ff', E = '#1f5a8a';
  c.beginPath(); rr(c, 5.1, 8.6, 1.9, 9.9, 0.7); rr(c, 6.2, 12.9, 3.9, 1.9, 0.6); rr(c, 6.2, 15.9, 2.9, 1.9, 0.6);
  c.lineWidth = 1.0; c.lineJoin = 'round'; c.strokeStyle = E; c.stroke();
  c.fillStyle = linear(c, 5, 0, 10, 0, [[0, '#d8f6ff'], [0.35, C], [1, '#4fa8dc']]); c.fill();
  c.beginPath(); c.arc(6, 5.2, 4.4, 0, TAU); c.moveTo(7.7, 5.2); c.arc(6, 5.2, 1.7, 0, TAU, true); c.closePath();
  paint(c, C, 1.6, 0.8, 8.8, 8.8, { rule: 'evenodd', hi: 0.6, lo: 0.36, line: E });
  gloss(c, 3.9, 3.0, 1.7, 0.8, 0.9, -0.75);
  twinkle(c, 9.4, 1.9, 1.4); twinkle(c, 2.2, 12.2, 1.0);
}

function crate(c) {
  const C = '#c08436', S = '#8a5318', L = '#e6aa52', E = '#3a2208';
  box(c, 0.3, 0.3, 15.4, 15.4, 1.5, C, { hi: 0.3, lo: 0.3, line: E });
  box(c, 2.5, 2.5, 11, 11, 0.7, S, { paint: linear(c, 2.5, 2.5, 13.5, 13.5, [[0, '#6e400f'], [0.35, '#9a6424'], [1, '#a8702a']]), line: '#4a2c0c', lw: 0.4 });
  within(c, (k) => { k.beginPath(); rr(k, 2.7, 2.7, 10.6, 10.6, 0.6); }, () => {
    [[6.2, 2.5, 6.2, 13.5], [9.8, 2.5, 9.8, 13.5]].forEach(([x0, y0, x1, y1]) => stroke(c, [[x0, y0], [x1, y1]], 'rgba(60,34,8,0.55)', 0.4));
    edged(c, [[2.5, 2.5], [13.5, 13.5]], C, 1.7, E, { ew: 0.6 }); edged(c, [[13.5, 2.5], [2.5, 13.5]], '#cc9040', 1.7, E, { ew: 0.6 });
    stroke(c, [[2.9, 2.2], [13.3, 12.6]], 'rgba(255,224,160,0.4)', 0.35);
  });
  stroke(c, [[1.8, 1.2], [14.2, 1.2]], rgba(L, 0.7), 0.5); stroke(c, [[1.2, 1.8], [1.2, 14.2]], rgba(L, 0.55), 0.5);
  [[1.4, 1.4], [14.6, 1.4], [1.4, 14.6], [14.6, 14.6]].forEach(([x, y]) => ball(c, x, y, 0.5, 0.5, '#6a4418', { line: false }));
}

// ---------------------------------------------------------------- the heroes' power shots
function fireball(c, f) {
  const ty = f ? 6.6 : 3.4;
  glow(c, 7.4, 5, 5, '#ff8a1c', 0.55);
  c.beginPath(); c.moveTo(11.5, 5);
  c.bezierCurveTo(11.5, 7.6, 8.8, 9.2, 6.4, 8.4); c.bezierCurveTo(4.2, 7.8, 2.8, ty + (f ? 0.2 : 1.6), 0.5, ty);
  c.bezierCurveTo(2.8, ty - (f ? 1.6 : 0.2), 4.2, 2.2, 6.4, 1.6); c.bezierCurveTo(8.8, 0.8, 11.5, 2.4, 11.5, 5); c.closePath();
  const g = c.createRadialGradient(8.3, 5, 0.3, 7.4, 5, 5.4);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.2, '#fff6b0'); g.addColorStop(0.48, '#ffc62e'); g.addColorStop(0.78, '#ff7a1c'); g.addColorStop(1, '#ea4a1a');
  c.fillStyle = g; c.fill(); c.lineWidth = 0.35; c.lineJoin = 'round'; c.strokeStyle = '#b8300a'; c.stroke();
  // a second little lick of flame trailing behind
  const ly = f ? 2.5 : 7.7; ball(c, 2.6, ly, 0.75, 0.6, '#ffc02e', { line: '#d8501a', lw: 0.3, hi: 0.6, lo: 0.1 }); ball(c, 1.0, ly + (f ? -0.5 : 0.5), 0.4, 0.4, '#ff9a2e', { line: false });
  gloss(c, 8.6, 3.6, 1.6, 0.7, 0.7, -0.3);
}

/** A soap bubble: almost clear in the middle, a brighter film near the rim, a curved shine. */
function bubble(c, cx, cy, r, col, rim, sh = 1) {
  const g = c.createRadialGradient(cx - r * 0.2, cy - r * 0.2, r * 0.15, cx, cy, r);
  g.addColorStop(0, rgba(col, 0.06)); g.addColorStop(0.62, rgba(col, 0.2)); g.addColorStop(0.9, rgba(col, 0.6)); g.addColorStop(1, rgba(col, 0.9));
  c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fillStyle = g; c.fill();
  c.lineWidth = Math.max(0.35, r * 0.035); c.strokeStyle = rim; c.stroke();
  c.lineCap = 'round';
  c.beginPath(); c.arc(cx, cy, r * 0.7, Math.PI * 1.08, Math.PI * 1.42); c.lineWidth = r * 0.16 * sh; c.strokeStyle = 'rgba(255,255,255,0.92)'; c.stroke();
  c.beginPath(); c.arc(cx, cy, r * 0.7, Math.PI * 1.52, Math.PI * 1.58); c.stroke();
  c.beginPath(); c.arc(cx, cy, r * 0.78, Math.PI * 0.12, Math.PI * 0.4); c.lineWidth = r * 0.09 * sh; c.strokeStyle = 'rgba(255,255,255,0.5)'; c.stroke();
}

function boltshot(c, f) {
  const P = [[0.9, 2.3], [5.2, 5.5], [4.3, 3.0], [10.1, 6.0], [9.2, 3.2], [13.8, 4.0]].map(([x, y]) => [x, f ? 8 - y : y]), tip = P[5];
  stroke(c, P, 'rgba(79,168,255,0.35)', 3.0); stroke(c, P, '#1f5fe0', 1.9); stroke(c, P, '#6fc4ff', 1.15); stroke(c, P, '#ffffff', 0.5);
  glow(c, tip[0], tip[1], 2.2, '#bfe4ff', 0.9);
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(tip[0], tip[1], 1.15, 0, TAU); c.fill();
  twinkle(c, tip[0], tip[1], 2.0, '#ffffff', 0.14);
}

function seedshot(c) {
  stroke(c, [[4.6, 3.6], [5.4, 2.6]], '#1a4a1a', 0.8);
  ball(c, 6.1, 1.9, 1.5, 0.8, '#8ae65a', { rot: -0.75, line: '#1a4a1a', lw: 0.4 });
  ball(c, 3.8, 4.9, 2.9, 2.3, '#4fc23a', { rot: -0.35, line: '#1a4a1a', hi: 0.55 });
  gloss(c, 2.9, 3.9, 1.2, 0.6, 0.8, -0.5);
}

function windshot(c, f) {
  const a0 = f ? 1.6 : 0, N = 54, P = [];
  for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + t * 9.6, r = 0.4 + t * 5.2; P.push([8.6 + Math.cos(a) * r * 1.12, 7 + Math.sin(a) * r]); }
  const wd = (t) => 0.4 + 1.2 * Math.sin(Math.PI * Math.min(1, t * 1.1));
  glow(c, 8.6, 7, 6.5, '#efe8ff', 0.45);
  for (let i = 0; i < N; i++) stroke(c, [P[i], P[i + 1]], '#7c6cd0', wd(i / N) + 0.6);
  for (let i = 0; i < N; i++) stroke(c, [P[i], P[i + 1]], mix('#ffffff', '#d6ccfa', i / N), wd(i / N));
  const y1 = f ? 3.2 : 10.8, y2 = f ? 11.4 : 2.6;
  edged(c, [[0.8, y1], [2.6, y1]], '#e4dcff', 0.5, '#7c6cd0', { ew: 0.5 }); edged(c, [[1.4, y2], [2.8, y2]], '#ffffff', 0.45, '#7c6cd0', { ew: 0.5 });
}

function iceshot(c, f) {
  const rot = f ? Math.PI / 4 : 0, E = '#3f8fc8';
  glow(c, 5, 5, 5, '#c8f4ff', 0.6);
  star(c, 5, 5, 3.1, 1.25, 4, '#7fd0f4', { rot: rot + Math.PI / 4, round: 0.12, line: E, lw: 0.35, hi: 0.3 });
  star(c, 5, 5, 4.7, 1.35, 4, '#a8ecff', { rot, round: 0.12, line: E, lw: 0.35, hi: 0.7, lo: 0.2 });
  glow(c, 5, 5, 2.0, '#ffffff', 0.95);
  twinkle(c, 5, 5, 2.2, '#ffffff', 0.25);
}

function rockshot(c) {
  const C = '#8f7d6a';
  shape(c, [[3.2, 0.9], [6.7, 0.8], [9.1, 3.1], [9.1, 6.5], [6.8, 9.1], [3.3, 9.1], [0.9, 6.6], [0.9, 3.2]], C, { round: 1.3, line: '#2a221c', hi: 0.3, lo: 0.5 });
  shape(c, [[2.6, 2.2], [5.6, 1.7], [6.4, 3.6], [3.4, 5.0], [1.9, 4.0]], lighten(C, 0.34), { round: 0.6, line: false, flat: true });
  shape(c, [[6.2, 6.0], [8.2, 5.2], [7.6, 7.2], [6.0, 8.2]], darken(C, 0.3), { round: 0.4, line: false, flat: true });
  stroke(c, [[3.4, 5.0], [4.6, 6.6], [4.0, 8.0]], 'rgba(42,34,28,0.6)', 0.35);
  gloss(c, 3.6, 2.9, 1.4, 0.7, 0.45, -0.4);
}

// ---------------------------------------------------------------- a villain's magic shots
function orb(c, f, K) {
  glow(c, 6, 6, 6, K.glow, 0.6);
  ball(c, 6, 6, 4.3, 4.3, K.col, { line: K.edge, lw: 0.4, hi: 0.3, lo: 0.5 });
  within(c, (k) => { k.beginPath(); k.arc(6, 6, 4.1, 0, TAU); k.closePath(); }, () => {
    const a = f ? 2.2 : 0.4; c.lineCap = 'round'; c.strokeStyle = K.swirl;
    c.lineWidth = 0.7; c.beginPath(); c.arc(6, 6, 2.9, a, a + 1.9); c.stroke();
    c.lineWidth = 0.55; c.beginPath(); c.arc(6, 6, 2.9, a + 3.14, a + 4.6); c.stroke();
    glow(c, 6 - f * 0.9, 6 - f * 0.9, 2.9, K.core, 1);
    glow(c, 6 - f * 0.9, 6 - f * 0.9, 1.4, '#ffffff', 0.95);
  });
  gloss(c, 4.4, 3.9, 1.5, 0.7, 0.6, -0.7);
}
const ORB = { glow: '#e62ad9', col: '#c41ccc', edge: '#4a0c70', swirl: '#ff9af4', core: '#ffc4fb' };
const ORB2 = { glow: '#ffffff', col: '#c2c2ce', edge: '#74748a', swirl: '#f4f4fa', core: '#ffffff' }; // white and greys only: the game tints it

// ---------------------------------------------------------------- what wraps a caught creature
function leafbubble(c) { // a wreath: the middle stays empty
  const cx = 15, cy = 15, E = '#1a4a1a';
  c.beginPath(); c.arc(cx, cy, 10.7, 0, TAU); c.lineWidth = 2.5; c.strokeStyle = E; c.stroke();
  c.lineWidth = 1.7; c.strokeStyle = '#3a9a30'; c.stroke();
  c.beginPath(); c.arc(cx, cy, 11.0, Math.PI * 0.95, Math.PI * 1.6); c.lineWidth = 0.5; c.strokeStyle = 'rgba(190,255,150,0.75)'; c.lineCap = 'round'; c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + 0.2, x = cx + Math.cos(a) * 11.4, y = cy + Math.sin(a) * 11.4, r = a + 1.1;
    ball(c, x, y, 2.6, 1.35, i % 2 ? '#4fc23a' : '#8ae65a', { rot: r, line: E, lw: 0.4, hi: 0.5 });
    stroke(c, [[x - Math.cos(r) * 1.6, y - Math.sin(r) * 1.6], [x + Math.cos(r) * 1.6, y + Math.sin(r) * 1.6]], 'rgba(26,74,26,0.5)', 0.3);
  }
  [0.75, 2.85, 4.95].forEach((a) => {
    const x = cx + Math.cos(a) * 10.8, y = cy + Math.sin(a) * 10.8;
    for (let k = 0; k < 5; k++) { const b = a + (k * TAU) / 5; ball(c, x + Math.cos(b) * 0.95, y + Math.sin(b) * 0.95, 0.85, 0.85, '#ff8ad0', { line: '#8a2a66', lw: 0.3, hi: 0.5 }); }
    ball(c, x, y, 0.65, 0.65, '#ffe14d', { line: false });
  });
}

function iceblock(c) { // a see-through block of ice
  const E = '#3f8fc8';
  c.beginPath(); rr(c, 0.4, 0.4, 29.2, 29.2, 3.2);
  c.fillStyle = linear(c, 0, 0, 30, 30, [[0, 'rgba(232,250,255,0.42)'], [0.5, 'rgba(170,230,255,0.22)'], [1, 'rgba(120,200,240,0.4)']]); c.fill();
  c.beginPath(); rr(c, 0.4, 0.4, 29.2, 29.2, 3.2); rr(c, 2.7, 2.7, 24.6, 24.6, 1.8);
  c.fillStyle = linear(c, 0, 0, 30, 30, [[0, '#f4fdff'], [0.45, '#a6e8ff'], [1, '#58b2e0']]); c.fill('evenodd');
  c.beginPath(); rr(c, 2.7, 2.7, 24.6, 24.6, 1.8); c.lineWidth = 0.35; c.strokeStyle = 'rgba(63,143,200,0.7)'; c.stroke();
  c.beginPath(); rr(c, 0.4, 0.4, 29.2, 29.2, 3.2); c.lineWidth = 0.5; c.strokeStyle = E; c.stroke();
  stroke(c, [[3.2, 1.5], [26, 1.5]], 'rgba(255,255,255,0.85)', 0.5); stroke(c, [[1.5, 3.2], [1.5, 26]], 'rgba(255,255,255,0.7)', 0.5);
  stroke(c, [[4.6, 10.6], [10.6, 4.6]], 'rgba(255,255,255,0.9)', 1.1); stroke(c, [[4.8, 15], [15, 4.8]], 'rgba(255,255,255,0.75)', 0.7); stroke(c, [[5, 18.4], [7, 16.4]], 'rgba(255,255,255,0.6)', 0.5);
  stroke(c, [[20.4, 25.4], [25.4, 20.4]], 'rgba(255,255,255,0.55)', 0.8);
  stroke(c, [[21, 4.4], [22.6, 7], [21.8, 9.2]], 'rgba(63,143,200,0.45)', 0.35); stroke(c, [[22.6, 7], [24.6, 7.8]], 'rgba(63,143,200,0.45)', 0.35);
  twinkle(c, 24.4, 24.6, 1.5); twinkle(c, 5.2, 24.2, 1.0, 'rgba(255,255,255,0.8)');
}

function stem(c) { // a piece of vine that repeats up and down; the game draws it twice as tall, so it is drawn squashed here
  c.save(); c.scale(1, 0.5);
  const P = []; for (let y = -3; y <= 35; y += 1) P.push([3.7 + Math.sin((y / 32) * TAU) * 1.2, y]);
  const leaf = (x, y, r, col) => { ball(c, x, y, 2.4, 1.3, col, { rot: r, line: '#1a4a1a', lw: 0.4, hi: 0.5 }); stroke(c, [[x - Math.cos(r) * 1.6, y - Math.sin(r) * 1.6], [x + Math.cos(r) * 1.6, y + Math.sin(r) * 1.6]], 'rgba(26,74,26,0.45)', 0.3); };
  leaf(5.8, 4.4, -1.0, '#7fe04a'); leaf(2.1, 20.4, 1.0 + Math.PI, '#6fd84a');
  stroke(c, P, '#1a4a1a', 2.7); stroke(c, P, '#44b838', 2.0);
  stroke(c, P.map(([x, y]) => [x + 0.45, y]), '#2f8f2a', 0.8); stroke(c, P.map(([x, y]) => [x - 0.5, y]), '#a4f078', 0.6);
  c.restore();
}

// ---------------------------------------------------------------- the pets
function dragon(c, f) { // Inferno's little dragon. Frame 0: wings up. Frame 1: wings swept down.
  const C = '#f58c22', S = '#cc6212', L = '#ffd27a', E = '#5a2a06';
  const wing = (dx, dy, col) => { // hinged at the shoulder: it folds back over the tail on the down beat
    c.save(); c.translate(10.2 + dx, 9.7 + dy); if (f) { c.rotate(-0.95); c.scale(0.86, 0.86); } c.translate(-10.2, -9.7);
    c.beginPath(); c.moveTo(12.0, 9.5); c.bezierCurveTo(12.0, 6.0, 9.8, 2.6, 6.8, 1.3);
    c.quadraticCurveTo(8.0, 3.4, 6.4, 5.0); c.quadraticCurveTo(8.0, 5.8, 7.2, 7.6); c.quadraticCurveTo(8.6, 8.0, 8.8, 9.8); c.closePath();
    paint(c, col, 6.4, 1.3, 5.6, 8.5, { line: E });
    stroke(c, [[11.2, 8.6], [10.2, 5.4], [7.4, 2.2]], 'rgba(90,42,6,0.4)', 0.35, { smooth: true }); stroke(c, [[10.6, 8.8], [8.8, 6.6], [7.0, 5.2]], 'rgba(90,42,6,0.3)', 0.3, { smooth: true });
    c.restore();
  };
  wing(2.2, 0.3, '#d9781c'); // the far wing
  // tail, curling up, with a little arrow tip
  const ty = f ? 12.4 : 10.6;
  limb(c, 6.6, 12.6, 2.6, ty + 0.9, 1.9, 0.8, C, { line: E });
  shape(c, [[3.1, ty + 1.6], [0.5, ty - 0.2], [3.3, ty - 0.8]], '#ffc23a', { round: 0.5, line: E, lw: 0.4 });
  limb(c, 14.0, 10.6, 17.2, 8.0, 2.3, 2.1, C, { line: E }); // neck
  ball(c, 10.6, 11.7, 5.5, 3.9, C, { line: E });
  within(c, (k) => { k.beginPath(); k.ellipse(10.6, 11.7, 5.3, 3.7, 0, 0, TAU); k.closePath(); }, () => ball(c, 11.6, 14.4, 4.6, 2.2, L, { line: false, hi: 0.3, lo: 0.1 }));
  [[8.0, 8.4], [12.8, 13.4]].forEach(([x0, x1]) => { limb(c, x0, 14.4, x1, 16.5, 1.25, 1.0, C, { line: E }); ball(c, x1 + 0.5, 16.9, 1.5, 0.85, C, { line: E }); });
  // horns and head
  shape(c, [[16.4, 4.4], [15.4, 0.9], [18.2, 3.4]], '#ffe6a8', { round: 0.4, line: E, lw: 0.4 });
  ball(c, 21.2, 7.6, 2.5, 2.0, C, { line: E });
  ball(c, 18.4, 6.3, 3.9, 3.5, C, { line: E });
  within(c, (k) => { k.beginPath(); k.rect(19.2, 5.4, 4, 4.2); }, () => ball(c, 21.2, 7.6, 2.3, 1.8, C, { line: false, hi: 0.2, lo: 0.3 })); // the snout joins the head
  gloss(c, 17.2, 4.5, 1.6, 0.8, 0.5, -0.6);
  eye(c, 19.5, 5.7, 1.3, 0.45, 0.1, { line: E });
  c.fillStyle = E; c.beginPath(); c.arc(22.8, 6.9, 0.35, 0, TAU); c.fill();
  stroke(c, [[19.9, 8.6], [21.4, 9.1], [22.9, 8.5]], E, 0.4, { smooth: true });
  wing(0, 0, '#ffb23c'); // the near wing
}

function axolotl(c, f) { // Water Girl's axolotl: blue, with pink feathery gills
  const C = '#4a70e6', S = '#2f4cb4', L = '#9fb8ff', P = '#ff7ab8', E = '#101a50', PE = '#7a1f52';
  // tail fin
  const ty = f ? 7.2 : 8.6;
  shape(c, [[8.4, 5.6], [4.4, 5.6], [0.6, ty], [4.2, 10.6], [8.4, 11.0]], S, { smooth: true, line: E });
  stroke(c, [[2.4, ty + 0.2], [7, 8.4]], 'rgba(159,184,255,0.6)', 0.4);
  // far legs
  limb(c, 8.6, 10.6, 8.0 + f * 1.4, 12.7, 1.0, 0.8, S, { line: E }); limb(c, 14.6, 10.6, 15.4 - f * 1.4, 12.7, 1.0, 0.8, S, { line: E });
  // gills behind the head
  [[13.6, 2.6], [15.9, 1.2], [18.6, 0.9]].forEach(([x, y], i) => limb(c, 17.2 + i * 0.5, 5.4, x + (f ? 0.5 : -0.2), y + (f && i === 0 ? 0.5 : 0), 0.85, 0.5, P, { line: PE, lw: 0.4 }));
  ball(c, 11.6, 8.5, 6.7, 3.1, C, { line: E });
  within(c, (k) => { k.beginPath(); k.ellipse(11.6, 8.5, 6.5, 2.9, 0, 0, TAU); k.closePath(); }, () => ball(c, 11.6, 10.9, 6, 1.6, L, { line: false, hi: 0.2, lo: 0.1 }));
  // near legs
  limb(c, 7.4, 10.8, 7.9 - f * 1.4, 12.9, 1.05, 0.85, C, { line: E }); limb(c, 13.4, 10.8, 13.0 + f * 1.6, 12.9, 1.05, 0.85, C, { line: E });
  ball(c, 19.7, 7.6, 4.8, 3.8, C, { line: E });
  gloss(c, 18.0, 5.6, 2.0, 0.9, 0.5, -0.4);
  glow(c, 19.4, 9.3, 1.4, P, 0.65);
  [[21.6, 3.9], [23.4, 4.9]].forEach(([x, y]) => limb(c, x, y + 0.6, x + 1.5, y - 1.4 + f * 0.7, 0.6, 0.4, P, { line: PE, lw: 0.35 }));
  eye(c, 21.3, 6.7, 1.3, 0.45, 0.1, { line: E });
  stroke(c, [[21.4, 9.5], [22.9, 10.0], [24.0, 9.2]], E, 0.4, { smooth: true });
}

function lightstar(c, f) {
  const C = f ? '#5fa8ff' : '#3f7bff';
  glow(c, 8, 7.4, 7, '#9fd0ff', f ? 0.6 : 0.3);
  star(c, 8, 7.5, 7.2, 4.0, 5, C, { round: 1.1, line: '#1a3fb4', hi: 0.5, lo: 0.3 });
  within(c, (k) => { k.beginPath(); k.arc(8, 7.8, 4.4, 0, TAU); k.closePath(); }, () => glow(c, 8, 7.4, f ? 4.6 : 3.6, '#ffffff', f ? 0.85 : 0.6));
  [6.3, 9.7].forEach((x) => { c.fillStyle = '#14246a'; c.beginPath(); c.ellipse(x, 7.0, 0.75, 1.05, 0, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x - 0.2, 6.6, 0.32, 0, TAU); c.fill(); });
  stroke(c, [[7.0, 9.1], [8, 9.7], [9.0, 9.1]], '#14246a', 0.4, { smooth: true });
  gloss(c, 6.6, 3.4, 1.3, 0.6, 0.7, -0.9);
  if (f) { twinkle(c, 13.6, 2.2, 1.4); twinkle(c, 2.2, 11.4, 1.0); }
}

// ---------------------------------------------------------------- the list the game reads
export const ART = {
  gem: { w: 12, h: 14, frames: 2, draw: gem },
  heart: { w: 9, h: 8, frames: 2, draw: heart }, // 0 full, 1 empty
  emblem: { w: 16, h: 16, frames: 2, draw: emblem }, // 0 on, 1 used up
  flag: { w: 18, h: 28, frames: 2, draw: flag }, // 0 not reached, 1 reached
  sparkle: { w: 7, h: 7, frames: 1, draw: sparkle }, // white: the game tints it
  px: { w: 2, h: 2, frames: 1, draw: (c) => softDot(c, 2) }, // white: the game tints it
  puff: { w: 8, h: 8, frames: 1, draw: (c) => { ball(c, 4, 4, 3.8, 3.8, '#ffffff', { line: false, hi: 0, lo: 0.1 }); } },
  signpost: { w: 22, h: 24, frames: 1, draw: signpost },
  key: { w: 12, h: 20, frames: 1, draw: key },
  crate: { w: 16, h: 16, frames: 1, draw: crate },
  fireball: { w: 12, h: 10, frames: 2, draw: fireball },
  bubble: { w: 12, h: 12, frames: 1, draw: (c) => bubble(c, 6, 6, 5.2, '#8fdcff', '#2f8fc8') },
  boltshot: { w: 16, h: 8, frames: 2, draw: boltshot },
  seedshot: { w: 8, h: 8, frames: 1, draw: seedshot },
  windshot: { w: 16, h: 14, frames: 2, draw: windshot },
  iceshot: { w: 10, h: 10, frames: 2, draw: iceshot },
  rockshot: { w: 10, h: 10, frames: 1, draw: rockshot },
  orb: { w: 12, h: 12, frames: 2, draw: (c, f) => orb(c, f, ORB) },
  orb2: { w: 12, h: 12, frames: 2, draw: (c, f) => orb(c, f, ORB2) },
  bubblebig: { w: 30, h: 30, frames: 1, draw: (c) => bubble(c, 15, 15, 14.3, '#eef9ff', 'rgba(150,196,226,0.85)', 0.6) }, // white-ish: the game tints it
  leafbubble: { w: 30, h: 30, frames: 1, draw: leafbubble },
  iceblock: { w: 30, h: 30, frames: 1, draw: iceblock },
  stem: { w: 8, h: 16, frames: 1, draw: stem },
  dragon: { w: 24, h: 18, frames: 2, draw: dragon },
  axolotl: { w: 26, h: 14, frames: 2, draw: axolotl },
  lightstar: { w: 16, h: 14, frames: 2, draw: lightstar },
};

export const ANIMS = {
  gem_spin: ['gem', [0, 1], 4, -1],
  fireball_fly: ['fireball', [0, 1], 14, -1],
  boltshot_fly: ['boltshot', [0, 1], 16, -1],
  windshot_fly: ['windshot', [0, 1], 12, -1],
  iceshot_fly: ['iceshot', [0, 1], 10, -1],
  orb_fly: ['orb', [0, 1], 12, -1],
  orb2_fly: ['orb2', [0, 1], 12, -1],
  dragon_fly: ['dragon', [0, 1], 6, -1],
  axolotl_walk: ['axolotl', [0, 1], 5, -1],
  lightstar_glow: ['lightstar', [0, 1], 5, -1],
};
