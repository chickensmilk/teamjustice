// Smooth art for the third game, "Above the Clouds". Nothing here is pixel art: every picture is drawn with
// real curves and soft shading, so flat shapes look round, like little clay or rubber toys ("2D that looks 3D").
// All sizes are in game units. When a draw() function is called the canvas is already scaled up (four real
// pixels to a unit), moved to the frame's top-left corner and clipped to the frame.
// The light always comes from the top left.
// This file must stay free of Phaser and of the page (no `document`, no `window`), so that the pictures can
// also be drawn by a script outside the game.
import { mix, rng } from '../gfx/px.js';

export const TAU = Math.PI * 2;
export const WHITE = '#ffffff';
export const lighten = (col, t) => mix(col, '#ffffff', t);
export const darken = (col, t) => mix(col, '#12102e', t); // shadows lean towards blue-violet, never plain black
export const rgba = (col, a) => { const n = parseInt(col.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
export { mix, rng };

const LINE = 0.5; // the thin dark edge around a part, in game units

/** A straight colour blend: stops are [position 0..1, colour] pairs. */
export function linear(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([p, col]) => g.addColorStop(p, col));
  return g;
}
/**
 * The paint that makes a part look round: light near its top left, its own colour in the middle, shade at the
 * lower right. (x, y, w, h) is the box around the part. o.hi and o.lo set how strong the light and the shade are;
 * o.flat paints the plain colour.
 */
export function roundPaint(c, col, x, y, w, h, o = {}) {
  if (o.flat) return col;
  const hi = o.hi ?? 0.42, lo = o.lo ?? 0.38, r = Math.max(w, h);
  const g = c.createRadialGradient(x + w * 0.3, y + h * 0.26, r * 0.04, x + w * 0.42, y + h * 0.4, r * 0.86);
  g.addColorStop(0, lighten(col, hi)); g.addColorStop(0.45, col); g.addColorStop(1, darken(col, lo));
  return g;
}
/** Fill the current path with round shading and give it its thin edge. o.line: false for no edge, or a colour; o.lw: its width. */
function paint(c, col, x, y, w, h, o = {}) {
  c.fillStyle = o.paint || roundPaint(c, col, x, y, w, h, o);
  c.fill();
  if (o.line !== false) { c.lineWidth = o.lw ?? LINE; c.lineJoin = 'round'; c.strokeStyle = typeof o.line === 'string' ? o.line : darken(col, 0.58); c.stroke(); }
}

/** A ball or an egg (o.rot turns it, in radians). */
export function ball(c, cx, cy, rx, ry, col, o = {}) {
  c.beginPath(); c.ellipse(cx, cy, rx, ry, o.rot || 0, 0, TAU);
  paint(c, col, cx - rx, cy - ry, rx * 2, ry * 2, o);
}
/** A box with rounded corners (r is the corner radius). */
export function box(c, x, y, w, h, r, col, o = {}) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arcTo(x + w, y, x + w, y + r, r); c.lineTo(x + w, y + h - r); c.arcTo(x + w, y + h, x + w - r, y + h, r);
  c.lineTo(x + r, y + h); c.arcTo(x, y + h, x, y + h - r, r); c.lineTo(x, y + r); c.arcTo(x, y, x + r, y, r); c.closePath();
  paint(c, col, x, y, w, h, o);
}
/** An arm, a leg, a pipe: a sausage from (x0, y0) to (x1, y1) that is r0 thick at the start and r1 at the end (radii). */
export function limb(c, x0, y0, x1, y1, r0, r1, col, o = {}) {
  const a = Math.atan2(y1 - y0, x1 - x0), s = Math.sin(a), k = Math.cos(a);
  c.beginPath();
  c.arc(x0, y0, r0, a + Math.PI / 2, a - Math.PI / 2); c.lineTo(x1 + s * r1, y1 - k * r1);
  c.arc(x1, y1, r1, a - Math.PI / 2, a + Math.PI / 2); c.closePath();
  const R = Math.max(r0, r1);
  paint(c, col, Math.min(x0, x1) - R, Math.min(y0, y1) - R, Math.abs(x1 - x0) + R * 2, Math.abs(y1 - y0) + R * 2, o);
}
/** Trace a closed outline through points. o.round rounds every corner by that radius; o.smooth makes one flowing curve. */
export function trace(c, pts, o = {}) {
  const n = pts.length;
  c.beginPath();
  if (o.smooth) {
    const m = (i) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
    c.moveTo(...m(n - 1));
    for (let i = 0; i < n; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], ...m(i));
  } else if (o.round) {
    const m0 = [(pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2];
    c.moveTo(...m0);
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; c.arcTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, o.round); }
  } else { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n; i++) c.lineTo(pts[i][0], pts[i][1]); }
  c.closePath();
}
/** Any closed shape, shaded round. pts: [[x, y], ...]. See trace() for o.round and o.smooth. */
export function shape(c, pts, col, o = {}) {
  trace(c, pts, o);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys);
  paint(c, col, x, y, Math.max(...xs) - x, Math.max(...ys) - y, o);
}
/** A line through points, w units thick, with round ends. o.smooth bends it into one curve. */
export function stroke(c, pts, col, w = 0.6, o = {}) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  if (o.smooth && pts.length > 2) {
    for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], last = i === pts.length - 2; c.quadraticCurveTo(p[0], p[1], last ? q[0] : (p[0] + q[0]) / 2, last ? q[1] : (p[1] + q[1]) / 2); }
  } else for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.stroke();
}
/** The wet white shine on something glossy: a small soft oval, usually near the top left of a part. */
export function gloss(c, cx, cy, rx, ry, a = 0.6, rot = -0.6) {
  const g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
  g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(1, ry / rx); c.translate(-cx, -cy);
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, rx, 0, TAU); c.fill(); c.restore();
}
/** A soft light that fades out to nothing (fire, magic, lamps, eyes that glow). */
export function glow(c, cx, cy, r, col, a = 0.7) {
  const g = c.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
}
/** The soft dark patch under something that stands or hovers. */
export function ground(c, cx, cy, rx, ry, a = 0.22) {
  c.save(); c.translate(cx, cy); c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(16,16,42,${a})`); g.addColorStop(1, 'rgba(16,16,42,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
}
/** A friendly cartoon eye: a white ball, a dark pupil looking along (lx, ly) (each -1..1) and a spark of light. */
export function eye(c, cx, cy, r, lx = 0.35, ly = 0, o = {}) {
  ball(c, cx, cy, r, r * (o.tall ?? 1.15), o.white || '#ffffff', { hi: 0, lo: 0.16, line: o.line ?? '#2a2a4a', lw: 0.35 });
  const px = cx + lx * r * 0.42, py = cy + ly * r * 0.42, pr = r * (o.pupil ?? 0.56);
  c.fillStyle = o.iris || '#1b1b33'; c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px - pr * 0.35, py - pr * 0.4, pr * 0.34, 0, TAU); c.fill();
}
/** A star with n points. */
export function star(c, cx, cy, ro, ri, n, col, o = {}) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, a = (o.rot ?? -Math.PI / 2) + (i * Math.PI) / n; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  shape(c, pts, col, { round: o.round ?? 0.4, ...o });
}
/** A fluffy cloud lump: a row of overlapping balls sitting on a flat bottom. Good for clouds, bushes, smoke, wool. */
export function puff(c, x, y, w, h, col, o = {}) {
  const n = o.n || Math.max(3, Math.round(w / (h * 0.7))), r = rng(o.seed || 7), step = w / n, parts = [];
  for (let i = 0; i < n; i++) { const rr = h * (0.42 + r() * 0.2) * (i === 0 || i === n - 1 ? 0.8 : 1); parts.push([x + step * (i + 0.5), y + h - rr * 0.9, rr]); }
  c.save();
  c.beginPath(); parts.forEach(([px, py, rr]) => { c.moveTo(px + rr, py); c.arc(px, py, rr, 0, TAU); }); c.rect(x + h * 0.25, y + h * 0.55, w - h * 0.5, h * 0.45);
  if (o.line !== false) { c.lineWidth = (o.lw ?? LINE) * 2; c.strokeStyle = typeof o.line === 'string' ? o.line : darken(col, 0.3); c.lineJoin = 'round'; c.stroke(); }
  c.fillStyle = o.paint || linear(c, 0, y, 0, y + h, [[0, lighten(col, o.hi ?? 0.5)], [0.55, col], [1, darken(col, o.lo ?? 0.22)]]);
  c.fill(); c.restore();
}
/** Draw only inside a shape: `path` traces it (beginPath ... closePath), `draw` paints. */
export function within(c, path, draw) { c.save(); path(c); c.clip(); draw(c); c.restore(); }
/** Draw something turned and moved: at (x, y), rotated by `rot`, scaled by sx, sy (sx = -1 mirrors it). */
export function at(c, x, y, rot, sx, sy, draw) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (sx !== 1 || sy !== 1) c.scale(sx ?? 1, sy ?? sx ?? 1); draw(c); c.restore(); }
