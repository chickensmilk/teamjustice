// The world of game 3, "Above the Clouds": the ground tiles and the big pictures behind each level.
// Everything is drawn with curves and soft shading (see cv.js), lit from the top left, so that flat ground
// looks round and puffy. Sizes are in game units; the screen is 384 x 216.
//   ART.tiles  one strip of 41 ground tiles, 16 x 16 each (the slot numbers are fixed by the engine)
//   SKYBG      one backdrop per place: sky() paints the whole screen, every layer repeats sideways
import { ball, box, limb, shape, stroke, gloss, glow, star, linear, lighten, darken, rgba, mix, rng, within, at, TAU } from './cv.js';

const H = 216; // the screen is 384 x 216

// ---------------------------------------------------------------------------------------------- small helpers
const fillR = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const vgrad = (c, y0, y1, stops) => linear(c, 0, y0, 0, y1, stops);
const hgrad = (c, x0, x1, stops) => linear(c, x0, 0, x1, 0, stops);
/** Add a rounded box to the path that is being traced (clockwise, like arc). */
function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arcTo(x + w, y, x + w, y + r, r); c.lineTo(x + w, y + h - r); c.arcTo(x + w, y + h, x + w - r, y + h, r);
  c.lineTo(x + r, y + h); c.arcTo(x, y + h, x, y + h - r, r); c.lineTo(x, y + r); c.arcTo(x, y, x + r, y, r); c.closePath();
}
/** A plain filled outline through points (no edge). */
function poly(c, pts, col) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); c.fillStyle = col; c.fill(); }
/** Draw the same thing three times, one screen (or tile) apart, so whatever crosses the right edge comes back in on the left. */
function wrap(c, w, fn) { for (const dx of [-w, 0, w]) { c.save(); c.translate(dx, 0); fn(c); c.restore(); } }
/** A soft round light that can be squashed (rx, ry). */
function soft(c, cx, cy, rx, ry, col, a) { c.save(); c.translate(cx, cy); c.scale(1, ry / rx); glow(c, 0, 0, rx, col, a); c.restore(); }
/** A ball shaded with three colours, light at its top left, no edge. */
function lump(c, x, y, r, hi, mid, lo) {
  const g = c.createRadialGradient(x - r * 0.32, y - r * 0.42, r * 0.05, x - r * 0.1, y - r * 0.12, r * 1.08);
  g.addColorStop(0, hi); g.addColorStop(0.55, mid); g.addColorStop(1, lo);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
/** A spiral curl, for the faint swirls inside clouds. */
function swirl(c, x, y, r, col, a, w = 0.5, a0 = 0.4) {
  const pts = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14, ang = a0 + t * 5.2, rad = r * (1 - 0.8 * t); pts.push([x + Math.cos(ang) * rad, y + Math.sin(ang) * rad]); }
  stroke(c, pts, rgba(col, a), w);
}
/** A zigzag of lightning: a wide soft glow, a coloured middle and a white-hot core. */
function zig(c, pts, col, w, core = '#fbf2ff') {
  stroke(c, pts, rgba(col, 0.16), w * 6); stroke(c, pts, rgba(col, 0.55), w * 2.4);
  c.save(); c.lineJoin = 'miter'; stroke(c, pts, core, w); c.restore();
}
/** A lightning bolt that wanders downwards from (x, y), with one side branch. */
function bolt(c, x, y, len, seed, o = {}) {
  const r = rng(seed), n = o.n || 6, pts = [[x, y]], col = o.col || '#b778ff', w = o.w || 0.7;
  let px = x, py = y;
  for (let i = 1; i <= n; i++) { px += (r() - 0.5) * len * 0.3 + ((o.lean || 0) * len) / n; py += (len / n) * (0.7 + r() * 0.6); pts.push([px, py]); }
  zig(c, pts, col, w, o.core);
  const k = 2 + Math.floor(r() * 2), dir = r() < 0.5 ? -1 : 1, b = [pts[k]];
  let bx = pts[k][0], by = pts[k][1];
  for (let i = 0; i < 3; i++) { bx += dir * len * 0.1 * (0.6 + r()); by += len * 0.08 * (0.6 + r()); b.push([bx, by]); }
  zig(c, b, col, w * 0.6, o.core);
}

// ---------------------------------------------------------------------------------------------- clouds (backdrops)
/**
 * One soft cloud in the box (x, y, w, h): a dome of round lumps on a flattish bottom, light on top, shaded below.
 * o: top / bot colours, hi (the light on each lump) and hiA its strength, seed, n lumps, a (see-through), rim (edge light).
 */
function cloud(c, x, y, w, h, o = {}) {
  const top = o.top || '#ffffff', bot = o.bot || '#cfdcf2', hi = o.hi || '#ffffff', r = rng(o.seed || 1);
  const n = o.n || Math.max(3, Math.round(w / (h * 0.52))), L = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, p = Math.pow(Math.sin(Math.PI * t), 0.75), rad = h * (0.2 + 0.3 * p) * (0.85 + r() * 0.3);
    L.push([x + w * (0.06 + 0.88 * t) + (r() - 0.5) * (w / n) * 0.4, y + h - rad * 0.98, rad]);
  }
  for (let i = 0; i < n - 1; i++) { // a lower, smaller row in front gives the cloud its belly
    const t = (i + 1) / n, rad = h * (0.16 + r() * 0.1);
    L.push([x + w * (0.1 + 0.8 * t), y + h - rad * (0.75 + r() * 0.2), rad]);
  }
  const path = (c) => { c.beginPath(); for (const [px, py, rad] of L) { c.moveTo(px + rad, py); c.arc(px, py, rad, 0, TAU); } rr(c, x + h * 0.1, y + h * 0.62, w - h * 0.2, h * 0.38, h * 0.19); };
  c.save();
  if (o.a != null) c.globalAlpha = o.a;
  if (o.rim) { path(c); c.lineWidth = o.rimW || 1.2; c.lineJoin = 'round'; c.strokeStyle = o.rim; c.stroke(); }
  path(c); c.fillStyle = vgrad(c, y, y + h, [[0, top], [0.35, top], [1, bot]]); c.fill();
  within(c, path, () => {
    for (const [px, py, rad] of L) glow(c, px - rad * 0.25, py - rad * 0.32, rad * 1.05, hi, o.hiA ?? 0.8);
    c.fillStyle = vgrad(c, y + h * 0.6, y + h, [[0, rgba(o.under || bot, 0)], [1, rgba(o.under || bot, 0.85)]]); c.fillRect(x - h, y + h * 0.6, w + h * 2, h * 0.4);
  });
  c.restore();
}
/**
 * A whole row of cloud tops right across the screen (it wraps), filled downwards to o.to (the bottom of the screen
 * unless given). y is the highest the lumps reach, h their size.
 */
function bank(c, w, y, h, o = {}) {
  const top = o.top || '#ffffff', bot = o.bot || '#cfdcf2', hi = o.hi || '#ffffff', r = rng(o.seed || 1);
  const n = Math.max(4, Math.round(w / (o.step || h * 0.95))), L = [], to = o.to ?? H;
  for (let i = 0; i < n; i++) { const rad = h * (0.5 + r() * 0.6), cx = (i + 0.5 + (r() - 0.5) * 0.6) * (w / n), cy = y + rad + r() * h * (o.rough ?? 0.3); for (const dx of [-w, 0, w]) L.push([cx + dx, cy, rad]); }
  const path = (c) => { c.beginPath(); for (const [px, py, rad] of L) { c.moveTo(px + rad, py); c.arc(px, py, rad, 0, TAU); } c.rect(-2, y + h * 0.72, w + 4, to - y - h * 0.72); };
  c.save();
  if (o.a != null) c.globalAlpha = o.a;
  if (o.rim) { path(c); c.lineWidth = o.rimW || 1.2; c.lineJoin = 'round'; c.strokeStyle = o.rim; c.stroke(); }
  path(c); c.fillStyle = vgrad(c, y, y + h * (o.depth || 2.4), [[0, top], [0.25, top], [1, bot]]); c.fill();
  within(c, path, () => { for (const [px, py, rad] of L) glow(c, px - rad * 0.25, py - rad * 0.35, rad * 1.05, hi, o.hiA ?? 0.75); });
  c.restore();
}
/** The same row of clouds hanging down from the top of the screen (thunderheads): y is how low they reach. */
function ceilingBank(c, w, y, h, o = {}) { c.save(); c.translate(0, y); c.scale(1, -1); bank(c, w, 0, h, { ...o, to: y + 2 }); c.restore(); }
/** Rays of light fanning out from (cx, cy). */
function rays(c, cx, cy, R, n, col, a, seed) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * TAU + r() * 0.25, half = 0.035 + r() * 0.05, g = c.createRadialGradient(cx, cy, R * 0.06, cx, cy, R);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, ang - half, ang + half); c.closePath(); c.fill();
  }
}
/** A wavy line that repeats exactly every w units: base + waves [height, how many per screen, shift]. */
const wave = (w, base, terms) => (x) => base + terms.reduce((s, [a, k, p]) => s + a * Math.sin((x / w) * TAU * k + p), 0);
/** Rolling ground under the line f(x), light along its crest and darker towards the bottom. */
function hill(c, w, f, top, bot, o = {}) {
  const path = (c) => { c.beginPath(); c.moveTo(-2, H + 2); for (let x = -2; x <= w + 2; x += 2) c.lineTo(x, f(x)); c.lineTo(w + 2, H + 2); c.closePath(); };
  let hiY = H; for (let x = 0; x < w; x += 8) hiY = Math.min(hiY, f(x));
  path(c); c.fillStyle = vgrad(c, hiY, o.to || H, [[0, top], [1, bot]]); c.fill();
  within(c, path, () => {
    const pts = []; for (let x = -4; x <= w + 4; x += 4) pts.push([x, f(x) + (o.rimW || 2.4) * 0.5]);
    stroke(c, pts, rgba(o.rim || lighten(top, 0.5), o.rimA ?? 0.55), o.rimW || 2.4);
  });
}

// ---------------------------------------------------------------------------------------------- the tiles
// Puffy ground comes in three flavours: the golden cloud of the village, the storm cloud of the fortress, and grass.
const CL = { body: '#fff2d8', mid: '#fff9ec', hi: '#ffffff', lo: '#f8dcb6', rim: '#ffc84a', rimHi: '#ffe7a3', swirl: '#e9b97c', under: '#edbd8b', glint: '#fff6e6' };
const ST = { body: '#2a1845', mid: '#48306f', hi: '#7b5cae', lo: '#1c1033', rim: '#a968f2', rimHi: '#dab6ff', swirl: '#0f071d', under: '#120a22', glint: '#5a3f8c' };
const GR = { body: '#4cbb50', mid: '#6ad85c', hi: '#c2f98a', lo: '#2c9744', rim: '#d2f77c', rimHi: '#f6ffc9', under: '#278a3f', glint: '#8fe56a' };
const EARTH = { body: '#a9693b', hi: '#cc9160', lo: '#7f4c29' };
const BUMPS = [[1.8, 5.5, 5.1], [7.5, 6.9, 5.6], [12.9, 5.3, 5.1]]; // the big lumps along the top of cloud ground: x, y, radius
const FRONT = [[4.7, 8.6, 2.7], [10.4, 9.2, 2.5], [15.3, 8.4, 2.4]]; // smaller lumps in front of them, lower down

/** The bumpy top of a cloud: a rim of light, round lumps, and a body colour that takes over lower down. Returns its outline. */
function cloudTop(c, P, bumps = BUMPS, bodyFrom = 6.5, front = FRONT) {
  const all = [];
  for (const dx of [-16, 0, 16]) for (const [x, y, r] of bumps) all.push([x + dx, y, r]);
  all.sort((a, b) => b[0] - a[0]); // right to left: each lump leans on the one to its right
  const union = (dy) => (c) => { c.beginPath(); for (const [x, y, r] of all) { c.moveTo(x + r, y + dy); c.arc(x, y + dy, r, 0, TAU); } if (bodyFrom != null) c.rect(-1, bodyFrom + dy, 18, 20); };
  union(0)(c); c.fillStyle = vgrad(c, 0, 6, [[0, P.rimHi], [0.4, P.rim], [1, P.rim]]); c.fill();
  within(c, union(0.75), () => {
    fillR(c, P.body, 0, 0, 16, 16);
    for (const [x, y, r] of all) lump(c, x, y + 0.75, r, P.hi, P.mid, P.lo);
    if (bodyFrom != null) {
      c.fillStyle = vgrad(c, 4.5, 9.5, [[0, rgba(P.body, 0)], [1, rgba(P.body, 0.8)]]); c.fillRect(0, 4.5, 16, 12);
      for (const dx of [16, 0, -16]) for (const [x, y, r] of [...front].reverse()) lump(c, x + dx, y, r, mix(P.hi, P.mid, 0.5), mix(P.mid, P.body, 0.5), mix(P.lo, P.body, 0.6));
      c.fillStyle = vgrad(c, 7.5, 13, [[0, rgba(P.body, 0)], [1, P.body]]); c.fillRect(0, 7.5, 16, 5.5); fillR(c, P.body, 0, 12.9, 16, 4);
    }
  });
  return union(0.75);
}
/** A puffy strip that hangs in the air or lies on something: lumps on top (tops) and smaller lumps underneath (bots). */
function puffStrip(c, P, tops, bots, fadeFrom = 3.2, fadeTo = 10) {
  const belly = (c) => { for (const dx of [-16, 0, 16]) for (const [x, y, r] of bots) { c.moveTo(x + dx + r, y); c.arc(x + dx, y, r, 0, TAU); } };
  c.beginPath(); belly(c); c.fillStyle = vgrad(c, fadeFrom + 2, fadeTo, [[0, P.body], [1, P.under]]); c.fill();
  const clip = cloudTop(c, P, tops, null);
  within(c, (c) => { clip(c); belly(c); }, () => { c.fillStyle = vgrad(c, fadeFrom, fadeTo, [[0, rgba(P.body, 0)], [0.45, rgba(P.body, 0.9)], [1, P.under]]); c.fillRect(0, fadeFrom, 16, fadeTo - fadeFrom + 1); });
  c.save(); c.beginPath(); belly(c); c.clip(); // the little lumps underneath catch some light too
  for (const [x, y, r] of bots) for (const dx of [-16, 0, 16]) glow(c, x + dx - r * 0.3, y + r * 0.25, r * 0.8, P.glint, 0.5);
  c.restore();
}
function cloudIn(c, P) {
  fillR(c, P.body, 0, 0, 16, 16);
  soft(c, 5, 5.6, 4.4, 3.6, P.hi, P === CL ? 0.7 : 0.14); soft(c, 11.3, 11, 3.9, 3.2, P.hi, P === CL ? 0.6 : 0.11);
  swirl(c, 5.2, 6.3, 2.7, P.swirl, P === CL ? 0.3 : 0.32, 0.5, 0.5); swirl(c, 11.4, 11.5, 2.1, P.swirl, P === CL ? 0.24 : 0.26, 0.45, 2.6);
  stroke(c, [[10.2, 3.2], [12, 2.5], [13.6, 3.3]], rgba(P.swirl, P === CL ? 0.2 : 0.22), 0.45, { smooth: true });
  stroke(c, [[2.4, 12.6], [4, 13.5], [5.8, 12.9]], rgba(P.swirl, P === CL ? 0.2 : 0.22), 0.45, { smooth: true });
}
const tCloudTop = (c) => { cloudTop(c, CL); };
const tCloudIn = (c) => cloudIn(c, CL);
const tStormTop = (c) => { cloudTop(c, ST); };
const tStormIn = (c) => cloudIn(c, ST);
const tCloudPlat = (c) => puffStrip(c, CL, [[2.2, 4.7, 4.3], [7.9, 4.3, 4.3], [13.3, 5.0, 4.1]], [[0.4, 6.3, 3.2], [5.6, 6.9, 3.1], [10.9, 6.4, 3.4]]);

function tZap(c) {
  const clip = cloudTop(c, { ...ST, rim: '#d9a2ff', rimHi: '#ffffff', mid: '#5a3a8c', hi: '#9c78d6' });
  within(c, clip, () => { c.fillStyle = vgrad(c, 0, 9, [[0, rgba('#c98bff', 0.6)], [1, rgba('#c98bff', 0)]]); c.fillRect(0, 0, 16, 9); });
  const V = '#b469ff';
  zig(c, [[1.6, 9.4], [3.3, 5.8], [2.3, 5.3], [4.2, 1.6]], V, 0.7);
  zig(c, [[7.0, 10.2], [8.6, 6.6], [7.6, 6.1], [9.7, 2.2]], V, 0.75);
  zig(c, [[12.2, 9.2], [13.6, 6.0], [12.7, 5.5], [14.6, 1.8]], V, 0.7);
  for (const [x, y, s] of [[6.2, 3.4, 1.3], [11.4, 4.2, 1.1]]) { glow(c, x, y, s * 1.6, '#e7c8ff', 0.8); star(c, x, y, s, s * 0.28, 4, '#ffffff', { line: false, flat: true, round: 0.05 }); }
}

function tSpikes(c) {
  glow(c, 8, 13.5, 10, '#9a4dff', 0.3);
  const crystal = (x0, x1, tx, ty, tone) => {
    const mid = tx + (x1 - x0) * 0.1, edge = '#2a0b52', lightF = lighten(tone, 0.45), darkF = darken(tone, 0.42);
    poly(c, [[x0, 16.5], [tx, ty], [mid, 16.5]], linear(c, x0, 16, tx, ty, [[0, tone], [1, lightF]]));
    poly(c, [[mid, 16.5], [tx, ty], [x1, 16.5]], linear(c, x1, 16, tx, ty, [[0, darkF], [1, tone]]));
    c.beginPath(); c.moveTo(x0, 16.5); c.lineTo(tx, ty); c.lineTo(x1, 16.5); c.lineWidth = 0.5; c.lineJoin = 'round'; c.strokeStyle = edge; c.stroke();
    stroke(c, [[tx, ty + 0.7], [mid, 16]], rgba('#ffffff', 0.45), 0.3);
    stroke(c, [[tx - (tx - x0) * 0.28, ty + (16 - ty) * 0.34], [tx - (tx - x0) * 0.5, ty + (16 - ty) * 0.62]], rgba('#ffffff', 0.7), 0.45);
  };
  crystal(0.3, 5.9, 2.7, 6.2, '#8f43ea');
  crystal(10.2, 15.7, 13.3, 4.8, '#8438dd');
  crystal(4.3, 11.7, 7.9, 0.9, '#a554ff');
  crystal(2.6, 6.6, 4.8, 10.6, '#b56cff');
  crystal(9.6, 13.2, 11.3, 9.8, '#b56cff');
  star(c, 7.9, 1.6, 1.3, 0.3, 4, '#ffffff', { line: false, flat: true, round: 0.05 });
}

const GOLD = ['#fff3b5', '#ffd95e', '#f2b02c', '#c88a17', '#8f5a0c']; // from shine to deep shadow
/** A gold bar right across the tile from y0 to y1. */
function goldBar(c, y0, y1) {
  c.fillStyle = vgrad(c, y0, y1, [[0, GOLD[0]], [0.22, GOLD[1]], [0.62, GOLD[2]], [1, GOLD[3]]]); c.fillRect(0, y0, 16, y1 - y0);
  fillR(c, rgba('#ffffff', 0.75), 0, y0 + 0.25, 16, 0.4); fillR(c, rgba(GOLD[4], 0.75), 0, y1 - 0.45, 16, 0.45);
}
function tGold(c) {
  c.beginPath(); rr(c, 0.25, 0.25, 15.5, 15.5, 2.2); c.fillStyle = GOLD[2]; c.fill();
  within(c, (c) => { c.beginPath(); rr(c, 0.25, 0.25, 15.5, 15.5, 2.2); }, () => {
    const i = 2.6;
    poly(c, [[0, 0], [16, 0], [16 - i, i], [i, i]], GOLD[0]); poly(c, [[0, 0], [i, i], [i, 16 - i], [0, 16]], GOLD[1]);
    poly(c, [[0, 16], [i, 16 - i], [16 - i, 16 - i], [16, 16]], GOLD[4]); poly(c, [[16, 0], [16, 16], [16 - i, 16 - i], [16 - i, i]], GOLD[3]);
  });
  c.beginPath(); rr(c, 2.5, 2.5, 11, 11, 1.2); c.fillStyle = linear(c, 2.5, 2.5, 13.5, 13.5, [[0, '#ffe58a'], [0.45, '#f7bd3a'], [1, '#dc971f']]); c.fill();
  within(c, (c) => { c.beginPath(); rr(c, 2.5, 2.5, 11, 11, 1.2); }, () => { // the marble veins
    stroke(c, [[2, 9.5], [5, 8.2], [7, 9.6], [10, 7.4], [14, 8.2]], rgba('#fff6c9', 0.7), 0.5, { smooth: true });
    stroke(c, [[6.2, 9.2], [7.4, 11.4], [9.6, 12.2], [11, 14]], rgba('#fff6c9', 0.5), 0.4, { smooth: true });
    stroke(c, [[3, 12.4], [5.4, 11.6], [6.6, 13.6]], rgba('#b97a14', 0.45), 0.4, { smooth: true });
    stroke(c, [[8, 2.6], [9.4, 4.6], [12.2, 5.2], [13.6, 4.2]], rgba('#b97a14', 0.4), 0.4, { smooth: true });
    gloss(c, 5.2, 4.9, 3.4, 1.7, 0.75);
  });
  c.beginPath(); rr(c, 0.25, 0.25, 15.5, 15.5, 2.2); c.lineWidth = 0.5; c.strokeStyle = '#7a4a0a'; c.stroke();
}
function tPlank(c) {
  c.fillStyle = vgrad(c, 4.6, 6.6, [[0, rgba('#7a4a0a', 0.35)], [1, rgba('#7a4a0a', 0)]]); c.fillRect(0, 4.6, 16, 2);
  goldBar(c, 0, 4.8);
  fillR(c, rgba(GOLD[4], 0.4), 0, 2.9, 16, 0.35); fillR(c, rgba('#fff8d0', 0.55), 0, 3.25, 16, 0.3); // an engraved groove
  for (const x of [4, 12]) { ball(c, x, 1.75, 0.95, 0.95, '#ffcf4a', { line: rgba(GOLD[4], 0.9), lw: 0.3, hi: 0.8 }); }
}
function tPalace(c) {
  fillR(c, CL.body, 0, 9, 16, 7);
  c.fillStyle = vgrad(c, 11, 15.6, [[0, rgba('#cf9a62', 0.6)], [1, rgba('#cf9a62', 0)]]); c.fillRect(0, 11, 16, 5);
  c.fillStyle = vgrad(c, 2.2, 10.4, [[0, '#ffffff'], [0.55, '#f8f1f6'], [1, '#dccfe2']]); c.fillRect(0, 2.2, 16, 8.2);
  c.fillStyle = hgrad(c, 0, 16, [[0, rgba('#ffffff', 0.5)], [0.5, rgba('#ffffff', 0)], [1, rgba('#b9a3c4', 0.22)]]); c.fillRect(0, 2.2, 16, 8.2);
  stroke(c, [[1.4, 7.6], [3.2, 6.2], [4.6, 7.2], [6.6, 5.4]], rgba('#d9b46a', 0.6), 0.4, { smooth: true }); // veins
  stroke(c, [[9.6, 4.8], [11.4, 6.6], [13, 6], [14.6, 8.2]], rgba('#d9b46a', 0.6), 0.4, { smooth: true });
  stroke(c, [[11.4, 6.6], [10.8, 8.6]], rgba('#bfa9cc', 0.6), 0.35);
  for (const x of [0, 8, 16]) { fillR(c, rgba('#a892b5', 0.75), x - 0.28, 2.4, 0.56, 8); fillR(c, rgba('#ffffff', 0.85), x + 0.28, 2.4, 0.4, 8); }
  goldBar(c, 9.8, 11.2);
  goldBar(c, 0, 2.6);
}

const HULL = { base: '#8a9cb8', hi: '#c9d6e6', lo: '#5d6d89', seam: '#3f4c66' };
/** A metal hull panel from y0 down to the bottom of the tile: a soft sheen, a seam on every shared edge. */
function hullPanel(c, y0, topSeam) {
  c.fillStyle = linear(c, 0, y0, 16, 16, [[0, lighten(HULL.base, 0.2)], [0.5, HULL.base], [1, darken(HULL.base, 0.14)]]); c.fillRect(0, y0, 16, 16 - y0);
  fillR(c, rgba('#ffffff', 0.4), 0.35, y0, 0.45, 16 - y0); fillR(c, rgba(HULL.lo, 0.5), 15.2, y0, 0.45, 16 - y0); fillR(c, rgba(HULL.lo, 0.5), 0, 15.2, 16, 0.45);
  fillR(c, HULL.seam, 0, y0, 0.35, 16 - y0); fillR(c, HULL.seam, 15.65, y0, 0.35, 16 - y0); fillR(c, HULL.seam, 0, 15.65, 16, 0.35);
  if (topSeam) { fillR(c, rgba('#ffffff', 0.4), 0, 0.35, 16, 0.45); fillR(c, HULL.seam, 0, 0, 16, 0.35); }
}
const rivet = (c, x, y) => ball(c, x, y, 0.75, 0.75, '#aebdd2', { line: rgba(HULL.seam, 0.85), lw: 0.3, hi: 0.75 });
function tHull(c) {
  hullPanel(c, 0, true);
  for (const [x, y] of [[2.6, 2.6], [13.4, 2.6], [2.6, 13.4], [13.4, 13.4]]) rivet(c, x, y);
}
function tDeck(c) {
  hullPanel(c, 6, false);
  for (const [x, y] of [[2.6, 13.4], [13.4, 13.4]]) rivet(c, x, y);
  c.fillStyle = vgrad(c, 7.2, 10.4, [[0, rgba('#2c3852', 0.55)], [1, rgba('#2c3852', 0)]]); c.fillRect(0, 7.2, 16, 3.2); // the shadow under the walkway
  c.fillStyle = vgrad(c, 3.2, 7.4, [[0, '#7083a1'], [0.5, '#64779a'], [1, '#48587a']]); c.fillRect(0, 3.2, 16, 4.2); // tread plate
  for (let i = 0; i < 4; i++) { const x = i * 4 + 2; stroke(c, [[x - 0.9, 5.9], [x + 0.9, 4.7]], rgba('#dbe6f4', 0.75), 0.5); stroke(c, [[x - 0.7, 6.3], [x + 1.1, 5.1]], rgba('#2c3852', 0.5), 0.35); }
  c.fillStyle = vgrad(c, 2.4, 3.6, [[0, '#f4f8fd'], [1, '#aebdd2']]); c.fillRect(0, 2.4, 16, 1.2); // bright lip
  c.fillStyle = vgrad(c, 0, 2.6, [[0, '#ffc266'], [0.35, '#ff9a2e'], [1, '#e2701a']]); c.fillRect(0, 0, 16, 2.6); // orange safety stripe
  fillR(c, rgba('#fff0c0', 0.85), 0, 0.2, 16, 0.4);
  within(c, (c) => { c.beginPath(); c.rect(0, 0.7, 16, 1.9); }, () => { for (let x = -2; x < 18; x += 4) poly(c, [[x, 2.7], [x + 1.6, 0.6], [x + 3, 0.6], [x + 1.4, 2.7]], rgba('#b9500f', 0.5)); });
  fillR(c, rgba('#8f3d08', 0.7), 0, 2.3, 16, 0.3);
}
function tGrate(c) {
  const steel = '#7f93b0';
  c.fillStyle = vgrad(c, 4.6, 6.2, [[0, rgba('#2c3852', 0.3)], [1, rgba('#2c3852', 0)]]); c.fillRect(0, 4.6, 16, 1.6);
  for (let x = -4; x < 20; x += 4) { stroke(c, [[x, 1.2], [x + 4, 4.2]], '#4e5f7d', 0.8); stroke(c, [[x + 4, 1.2], [x, 4.2]], steel, 0.8); stroke(c, [[x + 3.8, 1.1], [x - 0.2, 4.1]], rgba('#e6eef8', 0.5), 0.3); }
  c.fillStyle = vgrad(c, 3.7, 5, [[0, '#8fa2bd'], [1, '#4e5f7d']]); c.fillRect(0, 3.7, 16, 1.3); fillR(c, rgba('#2c3852', 0.6), 0, 4.75, 16, 0.25);
  c.fillStyle = vgrad(c, 0, 1.7, [[0, '#f4f8fd'], [0.4, '#b9c8dc'], [1, '#6f83a2']]); c.fillRect(0, 0, 16, 1.7); fillR(c, rgba('#2c3852', 0.5), 0, 1.5, 16, 0.25);
  for (const x of [2, 6, 10, 14]) { c.fillStyle = rgba('#2c3852', 0.55); c.beginPath(); c.arc(x, 0.85, 0.38, 0, TAU); c.fill(); }
}

const FB = { a: '#3d2766', b: '#342058', c: '#45306f', mortar: '#5b30ad', glow: '#a678f5' };
/** One fortress brick in the cell (x, y, w, h): the glowing mortar shows in the gap around it. */
function brick(c, x, y, w, h, tone) {
  c.beginPath(); rr(c, x + 0.4, y + 0.4, w - 0.8, h - 0.8, 1.1);
  c.fillStyle = vgrad(c, y, y + h, [[0, lighten(tone, 0.14)], [0.3, tone], [1, darken(tone, 0.34)]]); c.fill();
  fillR(c, rgba('#c9b3f5', 0.32), x + 1.5, y + 0.8, w - 3, 0.4);
  fillR(c, rgba('#0f071d', 0.35), x + 1.5, y + h - 1.2, w - 3, 0.4);
}
function fortBricks(c, top) {
  fillR(c, FB.mortar, 0, 0, 16, 16);
  fillR(c, rgba(FB.glow, 0.55), 0, 7.85, 16, 0.3); fillR(c, rgba(FB.glow, 0.55), 7.85, 8.2, 0.3, 7.6);
  if (top) brick(c, 0, -0.4, 16, 8.4, FB.c); else brick(c, 0, 0, 16, 8, FB.a);
  brick(c, -8, 8, 16, 8, FB.b); brick(c, 8, 8, 16, 8, FB.b);
  // the mortar glows a little onto the stone beside it
  c.fillStyle = vgrad(c, 6.2, 9.8, [[0, rgba(FB.glow, 0)], [0.5, rgba(FB.glow, 0.13)], [1, rgba(FB.glow, 0)]]); c.fillRect(0, 6.2, 16, 3.6);
  c.fillStyle = hgrad(c, 6.4, 9.6, [[0, rgba(FB.glow, 0)], [0.5, rgba(FB.glow, 0.13)], [1, rgba(FB.glow, 0)]]); c.fillRect(6.4, 8.4, 3.2, 7.2);
  // small marks so the stone does not look brand new
  fillR(c, rgba('#cdb8f7', 0.16), 3.6, 11.6, 1.6, 0.4);
}
function tFortBrick(c) { fortBricks(c, false); }
function tFortTop(c) {
  fortBricks(c, true);
  c.fillStyle = vgrad(c, 0, 2.6, [[0, '#9a82cf'], [0.35, '#7558ad'], [1, rgba('#7558ad', 0)]]); c.fillRect(0, 0, 16, 2.6); // the worn, lit top face
  fillR(c, rgba('#e3d4ff', 0.75), 0, 0, 16, 0.4);
  poly(c, [[11, 0], [12.8, 0], [12, 0.8]], rgba('#2a1848', 0.7)); // a chip
}

/** Soft pebbles in the earth: [x, y, rx, ry, light or dark]. */
function pebbles(c, list) {
  for (const [x, y, rx, ry, lightOne] of list) {
    soft(c, x + 0.3, y + 0.5, rx * 1.3, ry * 1.3, '#4f2c14', 0.3);
    ball(c, x, y, rx, ry, lightOne ? '#c08a5a' : '#935d36', { line: false, hi: 0.45, lo: 0.3, rot: -0.2 });
  }
}
function tEarth(c) {
  fillR(c, EARTH.body, 0, 0, 16, 16);
  soft(c, 6, 9.4, 5, 3.4, EARTH.hi, 0.35); soft(c, 11.6, 3.8, 3.4, 2.4, EARTH.lo, 0.3);
  pebbles(c, [[4.2, 4.4, 1.8, 1.3, true], [12, 11.2, 1.3, 1, false]]);
  for (const [x, y] of [[9.6, 3], [1.8, 9.4], [7.4, 13.2]]) { c.fillStyle = rgba(EARTH.lo, 0.6); c.beginPath(); c.arc(x, y, 0.42, 0, TAU); c.fill(); }
  stroke(c, [[8.4, 8.2], [10, 8.8], [11.6, 8.3]], rgba(EARTH.lo, 0.35), 0.4, { smooth: true });
}
function tMeadow(c) {
  fillR(c, EARTH.body, 0, 4, 16, 12);
  pebbles(c, [[11.6, 13, 1.3, 1, true]]);
  c.fillStyle = vgrad(c, 6, 12, [[0, rgba('#4f2c14', 0.6)], [1, rgba('#4f2c14', 0)]]); c.fillRect(0, 6, 16, 6); // the grass shades the earth under it
  puffStrip(c, GR, [[1.9, 4.2, 4.0], [7.2, 3.7, 3.7], [12.6, 4.4, 4.2]], [[0.6, 6.4, 2.6], [4.9, 7.2, 2.3], [9.0, 6.3, 2.7], [13.1, 7.1, 2.4]], 3.8, 9.6);
  for (const [x, y] of [[2.4, 3.6], [8.2, 3.0], [13.4, 3.8]]) { stroke(c, [[x, y + 1.6], [x + 0.3, y]], rgba('#e6ffb0', 0.6), 0.35); stroke(c, [[x + 0.9, y + 1.8], [x + 1.5, y + 0.5]], rgba('#1f7a3a', 0.45), 0.35); } // blades
  const flower = (x, y, col, mid) => { c.fillStyle = col; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU - 0.3; c.beginPath(); c.arc(x + Math.cos(a) * 0.72, y + Math.sin(a) * 0.72, 0.55, 0, TAU); c.fill(); } c.fillStyle = mid; c.beginPath(); c.arc(x, y, 0.5, 0, TAU); c.fill(); };
  flower(4.9, 5.6, '#ffffff', '#ffc93f'); flower(11.3, 4.9, '#ffb3d6', '#fff2a0');
}
function tPlain(c) {
  box(c, 0.4, 0.4, 15.2, 15.2, 3, '#8ea4c2', { line: '#566a8a', hi: 0.5, lo: 0.3 });
  c.beginPath(); rr(c, 2.6, 2.6, 10.8, 10.8, 2); c.lineWidth = 0.5; c.strokeStyle = rgba('#ffffff', 0.35); c.stroke();
  gloss(c, 5, 4.6, 3, 1.4, 0.55);
}

const TILE = { 1: tCloudTop, 2: tCloudIn, 3: tGold, 9: tZap, 13: tStormTop, 14: tStormIn, 15: tSpikes, 16: tCloudPlat, 17: tPlank, 20: tPalace, 22: tDeck, 23: tHull, 24: tFortTop, 25: tFortBrick, 27: tGrate, 28: tMeadow, 29: tEarth };

export const ART = {
  tiles: { w: 16, h: 16, frames: 41, draw(c, f) {
    if (!f) return; // slot 0 is empty air
    c.save(); c.beginPath(); c.rect(0, 0, 16, 16); c.clip();
    (TILE[f] || tPlain)(c);
    c.restore();
  } },
};

// ---------------------------------------------------------------------------------------------- backdrop parts
/** A tiny far-away building of the cloud village: white walls, golden roof. (x, y) is the middle of its foot. */
function skyHouse(c, x, y, s, kind) {
  const wall = (x0, y0, w, h) => { c.fillStyle = hgrad(c, x0, x0 + w, [[0, '#fffaf0'], [0.55, '#fdebd0'], [1, '#eec79c']]); c.fillRect(x0, y0, w, h); };
  const roofPaint = (x0, x1) => hgrad(c, x0, x1, [[0, '#ffe79a'], [0.45, '#f6b83e'], [1, '#d08a22']]);
  const win = (wx, wy, w, h) => { c.beginPath(); rr(c, wx, wy, w, h, w / 2); c.fillStyle = '#e88f38'; c.fill(); };
  const cone = (cx, by, hw, hh) => { poly(c, [[cx - hw, by], [cx, by - hh], [cx + hw, by]], roofPaint(cx - hw, cx + hw)); c.fillStyle = '#fff3c0'; c.beginPath(); c.arc(cx, by - hh, 0.7, 0, TAU); c.fill(); };
  const dome = (cx, by, rx, ry) => { c.beginPath(); c.ellipse(cx, by, rx, ry, 0, Math.PI, TAU); c.closePath(); c.fillStyle = roofPaint(cx - rx, cx + rx); c.fill(); c.fillStyle = '#fff3c0'; c.beginPath(); c.arc(cx, by - ry - 0.5, 0.7, 0, TAU); c.fill(); };
  at(c, x, y, 0, s, s, () => {
    if (kind === 'tower') { wall(-2.2, -15, 4.4, 15); cone(0, -15, 3.3, 7); win(-0.8, -12, 1.6, 2.8); win(-0.8, -6, 1.6, 2.8); }
    else if (kind === 'house') { wall(-4.5, -6, 9, 6); dome(0, -6, 5.4, 4.2); win(-1, -3.6, 2, 3.6); win(-3.6, -4.4, 1.3, 1.8); win(2.3, -4.4, 1.3, 1.8); }
    else { // the palace: a hall with a big dome and two towers
      wall(-11, -13, 3.6, 13); cone(-9.2, -13, 2.8, 6); wall(7.4, -16, 3.6, 16); cone(9.2, -16, 2.8, 6.5);
      wall(-8, -8, 16, 8); dome(0, -8, 6.5, 6); wall(-1.6, -19, 3.2, 6); cone(0, -19, 2.4, 5);
      for (const wx of [-5.6, -2.6, 1.4, 4.4]) win(wx, -5.6, 1.3, 2.6);
      win(-9.8, -10, 1.2, 2.2); win(8.6, -12, 1.2, 2.2);
    }
  });
}
/** A round tree: a short trunk and three soft balls of leaves. */
function tree(c, x, y, s, col) {
  limb(c, x, y, x, y - 5 * s, 1.1 * s, 0.8 * s, '#8a5a34', { line: false });
  ball(c, x - 2.6 * s, y - 7 * s, 3.4 * s, 3.2 * s, darken(col, 0.12), { line: false, lo: 0.3 });
  ball(c, x + 2.8 * s, y - 7.4 * s, 3.2 * s, 3 * s, darken(col, 0.06), { line: false, lo: 0.3 });
  ball(c, x, y - 10 * s, 4.2 * s, 4 * s, col, { line: false, hi: 0.5, lo: 0.3 });
}
/** A little cottage for the happy village on Lumina. */
function cottage(c, x, y, s, roof, seed) {
  at(c, x, y, 0, s, s, () => {
    c.fillStyle = hgrad(c, -5, 5, [[0, '#fff8ea'], [0.6, '#f6e3c4'], [1, '#d9bd96']]); c.fillRect(-5, -6.5, 10, 7);
    fillR(c, darken(roof, 0.25), 2.6, -11.4, 1.6, 3);
    shape(c, [[-6.6, -6], [0, -12.4], [6.6, -6]], roof, { line: false, round: 0.8, hi: 0.4, lo: 0.3 });
    c.beginPath(); rr(c, -1.2, -4, 2.4, 4.6, 1.1); c.fillStyle = '#9a5a34'; c.fill();
    for (const wx of [-3.9, 2.3]) { c.beginPath(); rr(c, wx, -5, 1.7, 1.9, 0.4); c.fillStyle = seed % 2 ? '#ffe17a' : '#9fd8ff'; c.fill(); }
  });
}

// hangar pieces
function hangarWindow(c, cx, k) {
  const w = 76, x = cx - w / 2, y0 = 26, y1 = 128, r = w / 2;
  const arch = (c, g) => { c.beginPath(); c.moveTo(x - g, y1 + g); c.lineTo(x - g, y0 + r); c.arc(cx, y0 + r, r + g, Math.PI, 0); c.lineTo(x + w + g, y1 + g); c.closePath(); };
  arch(c, 5); c.fillStyle = hgrad(c, x - 5, x + w + 5, [[0, '#f6f9fd'], [0.5, '#d5dfec'], [1, '#93a5c0']]); c.fill();
  arch(c, 5); c.lineWidth = 0.7; c.strokeStyle = rgba('#3f4c66', 0.55); c.stroke();
  within(c, (c) => arch(c, 0), () => {
    c.fillStyle = vgrad(c, y0, y1, [[0, '#3f97f2'], [0.6, '#8fcdff'], [1, '#d9f1ff']]); c.fillRect(x, y0, w, y1 - y0);
    const r2 = rng(40 + k);
    cloud(c, x + 6 + r2() * 20, 50 + r2() * 14, 34, 12, { seed: 3 + k, bot: '#cfe3f7' });
    cloud(c, x + 30 + r2() * 20, 88 + r2() * 12, 44, 14, { seed: 9 + k, bot: '#cfe3f7' });
    poly(c, [[x + 8, y1], [x + 36, y0], [x + 50, y0], [x + 22, y1]], rgba('#ffffff', 0.16)); poly(c, [[x + 30, y1], [x + 58, y0], [x + 63, y0], [x + 35, y1]], rgba('#ffffff', 0.12));
    c.fillStyle = vgrad(c, y0, y0 + 12, [[0, rgba('#1b2d55', 0.35)], [1, rgba('#1b2d55', 0)]]); c.fillRect(x, y0, w, 12);
  });
  arch(c, 0); c.lineWidth = 0.8; c.strokeStyle = rgba('#3f4c66', 0.7); c.stroke();
  for (const [bx, by, bw, bh] of [[cx - 1.5, y0, 3, y1 - y0], [x, y0 + r - 1.5, w, 3], [x, 97, w, 3]]) { c.fillStyle = bw > bh ? vgrad(c, by, by + bh, [[0, '#f6f9fd'], [1, '#9cadc6']]) : hgrad(c, bx, bx + bw, [[0, '#f6f9fd'], [1, '#9cadc6']]); c.fillRect(bx, by, bw, bh); }
  c.beginPath(); rr(c, x - 9, y1 + 3, w + 18, 6, 2); c.fillStyle = vgrad(c, y1 + 3, y1 + 9, [[0, '#ffffff'], [1, '#8fa2bf']]); c.fill(); c.lineWidth = 0.5; c.strokeStyle = rgba('#3f4c66', 0.5); c.stroke();
}
function toolRack(c, cx, k) {
  const x = cx - 19, y = 86;
  c.beginPath(); rr(c, x, y, 38, 40, 3); c.fillStyle = vgrad(c, y, y + 40, [[0, '#a9b9cf'], [1, '#8497b3']]); c.fill(); c.lineWidth = 0.6; c.strokeStyle = rgba('#3f4c66', 0.6); c.stroke();
  c.beginPath(); rr(c, x + 2, y + 2, 34, 36, 2); c.fillStyle = vgrad(c, y, y + 40, [[0, '#dfe8f3'], [1, '#c2cfe0']]); c.fill();
  for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { c.fillStyle = rgba('#5d6d89', 0.35); c.beginPath(); c.arc(x + 6 + i * 5.2, y + 6 + j * 7, 0.45, 0, TAU); c.fill(); }
  const o = { line: rgba('#2c3852', 0.75), lw: 0.4 };
  // spanner
  limb(c, x + 9, y + 31, x + 9, y + 13, 1.3, 1.3, '#9fb0c8', o); ball(c, x + 9, y + 10.5, 3, 3, '#9fb0c8', o); c.fillStyle = '#d2dceb'; c.beginPath(); c.arc(x + 9, y + 9.6, 1.5, 0, TAU); c.fill(); fillR(c, '#d2dceb', x + 8.1, y + 6.5, 1.8, 3);
  // hammer
  limb(c, x + 19, y + 32, x + 19, y + 13, 1.2, 1.2, '#f08a2c', o); box(c, x + 14.5, y + 8, 9.5, 5, 1.4, '#6f83a2', o);
  // screwdriver
  limb(c, x + 29, y + 20, x + 29, y + 9, 0.6, 0.5, '#c2cfe0', o); limb(c, x + 29, y + 31, x + 29, y + 22, 1.7, 1.5, k % 2 ? '#3f8cff' : '#e2483d', o);
  star(c, cx, y - 9, 5, 2.2, 5, '#ffc93f', { line: rgba('#8a5410', 0.7), lw: 0.5 });
}
function girder(c, x) {
  c.fillStyle = hgrad(c, x - 7, x + 7, [[0, '#a9bbd3'], [0.18, '#c7d5e6'], [0.22, '#5f7391'], [0.78, '#526583'], [0.82, '#7e93b2'], [1, '#465875']]); c.fillRect(x - 7, 22, 14, H - 22);
  for (let y = 30; y < H; y += 20) { stroke(c, [[x - 3.6, y], [x + 3.6, y + 10]], rgba('#2c3852', 0.4), 0.8); stroke(c, [[x + 3.6, y + 10], [x - 3.6, y + 20]], rgba('#2c3852', 0.4), 0.8); stroke(c, [[x - 3.6, y + 0.8], [x + 3.6, y + 10.8]], rgba('#b9c8dc', 0.5), 0.35); }
  fillR(c, rgba('#2c3852', 0.6), x - 7.2, 22, 0.5, H - 22); fillR(c, rgba('#2c3852', 0.6), x + 6.7, 22, 0.5, H - 22);
  box(c, x - 10, 20, 20, 7, 1.5, '#7388a8', { line: rgba('#2c3852', 0.7), lw: 0.5 });
  for (const bx of [-6.5, 6.5]) ball(c, x + bx, 23.5, 1, 1, '#c2cfe0', { line: rgba('#2c3852', 0.7), lw: 0.3 });
}
function hangLamp(c, x) {
  const g = c.createLinearGradient(0, 50, 0, 140); g.addColorStop(0, rgba('#fff3c4', 0.3)); g.addColorStop(1, rgba('#fff3c4', 0));
  poly(c, [[x - 8, 50], [x + 8, 50], [x + 40, 140], [x - 40, 140]], g);
  stroke(c, [[x, 22], [x, 40]], '#3f4c66', 0.8);
  glow(c, x, 51, 14, '#fff3c4', 0.9);
  ball(c, x, 51, 4, 2.6, '#fffbe6', { line: false, lo: 0.1 });
  c.beginPath(); c.moveTo(x - 10, 50); c.quadraticCurveTo(x - 9, 39, x, 38.5); c.quadraticCurveTo(x + 9, 39, x + 10, 50); c.closePath();
  c.fillStyle = hgrad(c, x - 10, x + 10, [[0, '#ffc266'], [0.35, '#f7922e'], [1, '#b9560f']]); c.fill(); c.lineWidth = 0.5; c.strokeStyle = rgba('#5a2a08', 0.7); c.stroke();
  box(c, x - 2, 36.5, 4, 3, 1, '#5f7391', { line: rgba('#2c3852', 0.7), lw: 0.4 });
}

// jet pieces
function porthole(c, x, y, r, k) {
  ball(c, x, y, r + 4, r + 4, '#f0a04a', { line: rgba('#6e3c12', 0.7), lw: 0.6, hi: 0.5 });
  ball(c, x, y, r + 1.3, r + 1.3, '#9a5a22', { line: false, flat: true });
  within(c, (c) => { c.beginPath(); c.arc(x, y, r, 0, TAU); }, () => {
    c.fillStyle = vgrad(c, y - r, y + r, [[0, '#3f97f2'], [0.6, '#8fcdff'], [1, '#e2f4ff']]); c.fillRect(x - r, y - r, r * 2, r * 2);
    cloud(c, x - r + (k % 3) * 3, y + 1 + (k % 2) * 3, 17, 6.5, { seed: 20 + k, bot: '#cfe3f7' });
    cloud(c, x - 1 - (k % 2) * 5, y - 8, 12, 4.5, { seed: 30 + k, bot: '#cfe3f7' });
    c.lineWidth = 2.2; c.strokeStyle = rgba('#1b2d55', 0.28); c.beginPath(); c.arc(x + 0.8, y + 1, r, Math.PI * 0.95, Math.PI * 1.75); c.stroke(); // the thick rim shades the glass
    c.lineWidth = 1.4; c.strokeStyle = rgba('#ffffff', 0.6); c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r - 2.6, Math.PI * 1.08, Math.PI * 1.42); c.stroke();
  });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39; ball(c, x + Math.cos(a) * (r + 2.7), y + Math.sin(a) * (r + 2.7), 0.7, 0.7, '#ffd08a', { line: rgba('#6e3c12', 0.7), lw: 0.25 }); }
}
function jetRib(c, x) {
  c.beginPath(); c.moveTo(x - 10, 12); c.quadraticCurveTo(x - 4, 15, x - 4, 36); c.lineTo(x - 4, H); c.lineTo(x + 4, H); c.lineTo(x + 4, 36); c.quadraticCurveTo(x + 4, 15, x + 10, 12); c.closePath();
  c.fillStyle = hgrad(c, x - 5, x + 5, [[0, '#f3b871'], [0.3, '#ffe3b5'], [0.6, '#f2b56c'], [1, '#c98445']]); c.fill();
  c.lineWidth = 0.5; c.strokeStyle = rgba('#6e3c12', 0.45); c.stroke();
  for (let y = 44; y < H; y += 24) { c.fillStyle = rgba('#6e3c12', 0.35); c.beginPath(); c.arc(x, y, 0.8, 0, TAU); c.fill(); c.fillStyle = rgba('#fff3da', 0.7); c.beginPath(); c.arc(x - 0.25, y - 0.25, 0.4, 0, TAU); c.fill(); }
  glow(c, x, 25, 11, '#fff3c4', 0.75);
  ball(c, x, 25, 2.3, 2.3, '#fffbe0', { line: rgba('#a8641c', 0.8), lw: 0.4, lo: 0.12 });
}

// fortress pieces
function fortWindow(c, x, y0, y1, w) {
  const path = (c, g) => { c.beginPath(); c.moveTo(x - w / 2 - g, y1 + g); c.lineTo(x - w / 2 - g, y0 + w); c.quadraticCurveTo(x - w / 2 - g, y0 + w * 0.3, x, y0 - g * 1.5); c.quadraticCurveTo(x + w / 2 + g, y0 + w * 0.3, x + w / 2 + g, y0 + w); c.lineTo(x + w / 2 + g, y1 + g); c.closePath(); };
  soft(c, x, (y0 + y1) / 2, 36, 52, '#8f45f0', 0.34);
  path(c, 2.4); c.fillStyle = hgrad(c, x - w, x + w, [[0, '#4b3378'], [1, '#150a26']]); c.fill();
  path(c, 0); c.fillStyle = vgrad(c, y0, y1, [[0, '#f0d9ff'], [0.35, '#c58cff'], [1, '#6a2bc4']]); c.fill();
  within(c, (c) => path(c, 0), () => {
    soft(c, x, y0 + (y1 - y0) * 0.3, w * 0.7, (y1 - y0) * 0.4, '#ffffff', 0.5);
    fillR(c, '#1b0f30', x - 0.6, y0, 1.2, y1 - y0); for (let y = y0 + w + 4; y < y1; y += 13) fillR(c, '#1b0f30', x - w, y, w * 2, 1.2);
  });
  box(c, x - w / 2 - 5, y1 + 2, w + 10, 4, 1.2, '#3a2562', { line: '#150a26', lw: 0.5 });
}
function banner(c, x, y) {
  const w = 24, l = 58;
  limb(c, x - 16, y, x + 16, y, 1.3, 1.3, '#57407f', { line: '#150a26', lw: 0.5 });
  for (const s of [-16, 16]) ball(c, x + s, y, 2.2, 2.2, '#a968f2', { line: '#150a26', lw: 0.5 });
  const pts = [[x - w / 2, y + 1], [x + w / 2, y + 1], [x + w / 2, y + l], [x, y + l - 10], [x - w / 2, y + l]];
  const cloth = (c) => { c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); };
  cloth(c); c.fillStyle = hgrad(c, x - w / 2, x + w / 2, [[0, '#3a1d6b'], [0.3, '#2a1250'], [0.62, '#3a1d6b'], [1, '#1c0b38']]); c.fill();
  c.lineWidth = 0.6; c.lineJoin = 'round'; c.strokeStyle = '#0f071d'; c.stroke();
  within(c, cloth, () => {
    c.lineWidth = 3; c.strokeStyle = '#8f45f0'; c.lineJoin = 'miter'; cloth(c); c.stroke();
    c.fillStyle = vgrad(c, y, y + 8, [[0, rgba('#000000', 0.45)], [1, rgba('#000000', 0)]]); c.fillRect(x - w / 2, y, w, 8);
  });
  // the jagged M of Lord Mayhem
  const m = [[x - 7, y + 33], [x - 6.2, y + 12], [x - 2.2, y + 23], [x, y + 16.5], [x + 2.2, y + 23], [x + 6.2, y + 12], [x + 7, y + 33]];
  const letter = (c) => { c.beginPath(); m.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); };
  glow(c, x, y + 23, 14, '#b778ff', 0.4);
  c.save(); c.lineJoin = 'miter'; c.miterLimit = 8; c.lineCap = 'butt';
  letter(c); c.lineWidth = 3.2; c.strokeStyle = '#0f071d'; c.stroke();
  letter(c); c.lineWidth = 2; c.strokeStyle = '#d7a6ff'; c.stroke();
  c.restore();
}
function pillar(c, x) {
  c.fillStyle = hgrad(c, x - 11, x + 11, [[0, '#33204f'], [0.3, '#5b4288'], [0.55, '#44306c'], [1, '#160b28']]); c.fillRect(x - 11, 20, 22, H - 20);
  for (const fx of [-6, 0, 6]) fillR(c, rgba('#0f071d', 0.28), x + fx - 0.5, 22, 1, H - 22); // flutes
  fillR(c, rgba('#0f071d', 0.7), x - 11.3, 20, 0.6, H - 20); fillR(c, rgba('#0f071d', 0.7), x + 10.7, 20, 0.6, H - 20);
  box(c, x - 14, 10, 28, 11, 2, '#4b3378', { line: '#0f071d', lw: 0.6 }); box(c, x - 17, 0, 34, 11, 2, '#57407f', { line: '#0f071d', lw: 0.6 });
  box(c, x - 14, 198, 28, 10, 2, '#3a2562', { line: '#0f071d', lw: 0.6 }); box(c, x - 17, 206, 34, 12, 2, '#33204f', { line: '#0f071d', lw: 0.6 });
  // the torch
  glow(c, x, 84, 34, '#a458ff', 0.5);
  limb(c, x, 108, x, 96, 1.4, 1.8, '#1c1030', { line: '#0f071d', lw: 0.4 });
  shape(c, [[x - 5, 91], [x + 5, 91], [x + 3, 97.5], [x - 3, 97.5]], '#4b3378', { line: '#0f071d', lw: 0.5, round: 0.8 });
  shape(c, [[x - 4.4, 91.5], [x - 4.6, 85], [x - 1.6, 87.6], [x + 0.4, 76], [x + 2.4, 85.6], [x + 4.6, 83], [x + 4.4, 91.5]], '#9a4dff', { line: false, smooth: true, hi: 0.3, lo: 0.2 });
  shape(c, [[x - 2.4, 91.5], [x - 2.2, 87.6], [x + 0.2, 81.4], [x + 2.2, 87.6], [x + 2.4, 91.5]], '#e6c4ff', { line: false, smooth: true, flat: true });
  ball(c, x, 89.4, 1.3, 1.9, '#ffffff', { line: false, flat: true });
}
/** The far shape of Lord Mayhem's storm fortress, standing on (x, y). */
function farFortress(c, x, y) {
  const dark = '#170c2b', lit = '#35215c';
  const paint = (x0, x1) => hgrad(c, x0, x1, [[0, lit], [0.35, '#231340'], [1, dark]]);
  const tower = (tx, w, h, spire) => {
    c.fillStyle = paint(tx - w / 2, tx + w / 2); c.fillRect(tx - w / 2, y - h, w, h);
    c.fillRect(tx - w / 2 - 1.5, y - h - 3, w + 3, 4); // the collar under the roof
    poly(c, [[tx - w / 2 - 2, y - h - 3], [tx, y - h - 3 - spire], [tx + w / 2 + 2, y - h - 3]], paint(tx - w / 2 - 2, tx + w / 2 + 2));
    poly(c, [[tx - w / 2 - 1.5, y - h + 1], [tx - w / 2 - 6, y - h - 5], [tx - w / 2 - 1.5, y - h - 3]], dark); poly(c, [[tx + w / 2 + 1.5, y - h + 1], [tx + w / 2 + 6, y - h - 5], [tx + w / 2 + 1.5, y - h - 3]], dark); // horns
  };
  tower(x - 44, 9, 36, 20); tower(x + 46, 10, 44, 22); tower(x - 24, 12, 58, 26); tower(x + 24, 11, 52, 24);
  c.fillStyle = paint(x - 52, x + 54); c.fillRect(x - 52, y - 26, 106, 26);
  for (let i = 0; i < 13; i++) poly(c, [[x - 52 + i * 8.2, y - 26], [x - 49 + i * 8.2, y - 32], [x - 46 + i * 8.2, y - 26]], i % 2 ? dark : lit); // a row of teeth
  tower(x, 20, 76, 34);
  c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x - 6, y - 12); c.quadraticCurveTo(x, y - 21, x + 6, y - 12); c.lineTo(x + 6, y); c.closePath(); c.fillStyle = '#0c0518'; c.fill(); // the gate
  for (const [wx, wy, s] of [[0, -62, 1.5], [0, -46, 1.2], [-24, -44, 1.1], [24, -40, 1.1], [-44, -26, 1], [46, -32, 1], [-14, -16, 0.9], [15, -16, 0.9], [-34, -14, 0.9], [36, -14, 0.9]]) {
    glow(c, x + wx, y + wy, 5 * s, '#b778ff', 0.55); c.beginPath(); rr(c, x + wx - 0.9 * s, y + wy - 1.8 * s, 1.8 * s, 3.6 * s, 0.9 * s); c.fillStyle = '#e2c0ff'; c.fill();
  }
}

// ---------------------------------------------------------------------------------------------- the backdrops
const GOLDEN = { top: '#fff6dc', bot: '#f9c58f', hi: '#ffffff' };
const DARKC = { top: '#4a3470', bot: '#1c1130', hi: '#7c5cb4', hiA: 0.45 };

export const SKYBG = {
  // ------------------------------------------------------------------ inside the Team Justice hangar
  hangar: {
    color: '#b4c3d8',
    sky(c, w, h) {
      c.fillStyle = vgrad(c, 0, h, [[0, '#8fa5c2'], [0.16, '#c3d2e4'], [0.55, '#dde7f2'], [0.72, '#d3deeb'], [1, '#b4c3d8']]); c.fillRect(0, 0, w, h);
      soft(c, w * 0.5, 96, 230, 90, '#ffffff', 0.35);
    },
    layers: [
      { f: 0.2, draw(c, w) { // the far wall: three big windows, tool racks between them
        for (let x = 0; x <= w; x += 32) { fillR(c, rgba('#5d6d89', 0.22), x - 0.3, 0, 0.6, 150); fillR(c, rgba('#ffffff', 0.5), x + 0.3, 0, 0.5, 150); }
        fillR(c, rgba('#5d6d89', 0.2), 0, 14, w, 0.6);
        c.fillStyle = vgrad(c, 150, 157, [[0, '#ffb04f'], [0.5, '#f7922e'], [1, '#cf6a17']]); c.fillRect(0, 150, w, 7); fillR(c, rgba('#fff0c0', 0.8), 0, 150.4, w, 0.6); fillR(c, rgba('#3f4c66', 0.5), 0, 157, w, 0.6);
        c.fillStyle = vgrad(c, 157.6, 216, [[0, '#a9b9d0'], [0.3, '#b9c7da'], [1, '#aebdd2']]); c.fillRect(0, 157.6, w, 60);
        wrap(c, w, () => { for (let k = 0; k < 3; k++) { hangarWindow(c, 64 + k * 128, k); toolRack(c, 128 + k * 128, k); } });
      } },
      { f: 0.5, draw(c, w) { // nearer: roof truss, pipes, two girders and two hanging lamps
        wrap(c, w, () => {
          for (let x = 0; x < w; x += 24) { stroke(c, [[x, 20], [x + 12, 8], [x + 24, 20]], '#5f7391', 2); stroke(c, [[x + 0.6, 19.2], [x + 12, 7.6]], rgba('#c7d5e6', 0.6), 0.5); }
        });
        c.fillStyle = vgrad(c, 3, 8, [[0, '#b4c4d9'], [0.4, '#7388a8'], [1, '#465875']]); c.fillRect(0, 3, w, 5); fillR(c, rgba('#2c3852', 0.6), 0, 7.6, w, 0.5);
        c.fillStyle = vgrad(c, 19, 24, [[0, '#b4c4d9'], [0.4, '#7388a8'], [1, '#465875']]); c.fillRect(0, 19, w, 5); fillR(c, rgba('#2c3852', 0.6), 0, 23.6, w, 0.5);
        c.fillStyle = vgrad(c, 27, 31.5, [[0, '#ffd08a'], [0.4, '#f7922e'], [1, '#a84f10']]); c.fillRect(0, 27, w, 4.5); // an orange pipe
        c.fillStyle = vgrad(c, 33, 36, [[0, '#d9f3ee'], [0.4, '#58b8a8'], [1, '#2b6f69']]); c.fillRect(0, 33, w, 3); // a thin green one
        for (let x = 24; x < w; x += 48) { box(c, x - 2, 26.2, 4, 6.1, 1, '#ffb04f', { line: rgba('#5a2a08', 0.7), lw: 0.4 }); box(c, x + 22, 32.4, 3, 4.2, 0.8, '#7fd0c2', { line: rgba('#12403c', 0.7), lw: 0.4 }); }
        wrap(c, w, () => { hangLamp(c, 136); hangLamp(c, 328); girder(c, 40); girder(c, 232); });
      } },
    ],
  },
  // ------------------------------------------------------------------ inside the phoenix jet
  jet: {
    color: '#e8c08c',
    sky(c, w, h) { c.fillStyle = vgrad(c, 0, h, [[0, '#eebf82'], [0.1, '#f9dfb4'], [0.45, '#fcebcd'], [0.8, '#f4d9ae'], [1, '#e8c08c']]); c.fillRect(0, 0, w, h); },
    layers: [
      { f: 1, draw(c, w, h) {
        for (let i = 0; i < 8; i++) { // every bay between two ribs is a slightly curved, padded panel
          const x = i * 48;
          c.fillStyle = hgrad(c, x, x + 48, [[0, rgba('#a8641c', 0.14)], [0.14, rgba('#ffffff', 0.3)], [0.5, rgba('#ffffff', 0)], [0.9, rgba('#a8641c', 0.1)], [1, rgba('#a8641c', 0.22)]]); c.fillRect(x, 12, 48, h - 12);
        }
        fillR(c, rgba('#a8641c', 0.22), 0, 152, w, 0.5); fillR(c, rgba('#ffffff', 0.5), 0, 152.5, w, 0.5);
        c.fillStyle = vgrad(c, 112, 121, [[0, '#ffc477'], [0.3, '#f7953a'], [1, '#d06f1c']]); c.fillRect(0, 112, w, 9); // the orange belt
        fillR(c, rgba('#fff0c0', 0.8), 0, 112.5, w, 0.6); fillR(c, rgba('#6e3c12', 0.5), 0, 121, w, 0.5);
        c.fillStyle = vgrad(c, 121.5, 126, [[0, rgba('#a8641c', 0.25)], [1, rgba('#a8641c', 0)]]); c.fillRect(0, 121.5, w, 4.5);
        for (let i = 0; i < 8; i++) {
          const x = i * 48 + 24;
          if (i % 2 === 0) porthole(c, x, 66, 13, i);
          else { // a small locker door between the windows
            c.beginPath(); rr(c, x - 12, 54, 24, 22, 4); c.fillStyle = vgrad(c, 54, 76, [[0, '#fff1d6'], [1, '#f1d2a2']]); c.fill(); c.lineWidth = 0.6; c.strokeStyle = rgba('#a8641c', 0.45); c.stroke();
            c.beginPath(); rr(c, x - 4, 63.5, 8, 3, 1.5); c.fillStyle = '#f7953a'; c.fill(); c.lineWidth = 0.4; c.strokeStyle = rgba('#6e3c12', 0.6); c.stroke();
          }
        }
        c.fillStyle = vgrad(c, 12, 22, [[0, rgba('#8a4f1c', 0.3)], [1, rgba('#8a4f1c', 0)]]); c.fillRect(0, 12, w, 10);
        c.fillStyle = vgrad(c, 0, 12.5, [[0, '#c4651b'], [0.45, '#f7953a'], [0.7, '#ffc477'], [1, '#d87a26']]); c.fillRect(0, 0, w, 12.5); fillR(c, rgba('#6e3c12', 0.6), 0, 12.3, w, 0.5);
        for (let i = 0; i <= 8; i++) jetRib(c, i * 48);
      } },
    ],
  },
  // ------------------------------------------------------------------ the golden cloud village
  clouds: {
    color: '#efa97a',
    sky(c, w, h) {
      c.fillStyle = vgrad(c, 0, h, [[0, '#ffc66e'], [0.3, '#ffdc9c'], [0.62, '#ffeac4'], [1, '#ffd9a6']]); c.fillRect(0, 0, w, h);
      rays(c, 286, 56, 330, 14, '#fff8dc', 0.42, 5);
      glow(c, 286, 56, 150, '#fff6d2', 0.85); glow(c, 286, 56, 64, '#ffffff', 0.95); glow(c, 286, 56, 26, '#ffffff', 1);
    },
    layers: [
      { f: 0.08, draw(c, w) { // far golden banks of cloud
        bank(c, w, 112, 13, { top: '#ffe0a8', bot: '#ffc27e', hi: '#fff3d6', seed: 11, hiA: 0.6, depth: 2 });
        bank(c, w, 127, 16, { top: '#ffedc6', bot: '#fcc68c', hi: '#ffffff', seed: 23, hiA: 0.6, depth: 2.2 });
      } },
      { f: 0.25, draw(c, w) { // middle clouds, some with tiny houses and towers of the village
        wrap(c, w, () => {
          const G = { ...GOLDEN, rim: '#ffd98a', rimW: 0.9 };
          skyHouse(c, 62, 93, 1, 'palace');
          cloud(c, 22, 88, 84, 27, { ...G, seed: 4 });
          skyHouse(c, 166, 122, 0.9, 'tower'); skyHouse(c, 181, 123, 0.9, 'house');
          cloud(c, 146, 119, 62, 20, { ...G, seed: 8 });
          skyHouse(c, 258, 110, 1, 'house'); skyHouse(c, 274, 108, 1, 'tower'); skyHouse(c, 291, 111, 0.9, 'house');
          cloud(c, 236, 106, 82, 25, { ...G, seed: 15 });
          skyHouse(c, 362, 131, 0.8, 'tower');
          cloud(c, 338, 128, 56, 18, { ...G, seed: 21 });
          cloud(c, 108, 52, 46, 13, { ...GOLDEN, seed: 31, a: 0.85 }); cloud(c, 336, 74, 40, 12, { ...GOLDEN, seed: 37, a: 0.85 });
        });
        bank(c, w, 148, 17, { top: '#fff0d4', bot: '#f9c594', seed: 41, depth: 2.2, hiA: 0.7 });
      } },
      { f: 0.5, draw(c, w) { // near cloud tops along the bottom, soft and calm
        bank(c, w, 170, 20, { top: '#ffe2be', bot: '#f4b686', hi: '#fff4e2', seed: 52, depth: 1.8, hiA: 0.55 });
        bank(c, w, 190, 22, { top: '#ffd8ae', bot: '#efa97a', hi: '#ffeeda', seed: 67, depth: 1.4, hiA: 0.45 });
      } },
    ],
  },
  // ------------------------------------------------------------------ outside Lord Mayhem's fortress
  storm: {
    color: '#35245c',
    sky(c, w, h) {
      c.fillStyle = vgrad(c, 0, h, [[0, '#130a25'], [0.4, '#2a174d'], [0.7, '#4f2c7c'], [1, '#2c1850']]); c.fillRect(0, 0, w, h);
      soft(c, 250, 128, 190, 80, '#9a55e6', 0.4);
      glow(c, 78, 56, 60, '#a565f5', 0.35); bolt(c, 84, 40, 78, 7, { w: 0.7 });
      glow(c, 338, 50, 46, '#a565f5', 0.3); bolt(c, 344, 36, 58, 19, { w: 0.55, lean: -0.2 });
    },
    layers: [
      { f: 0.15, draw(c, w) { // heavy thunderheads, and far away the spiky fortress on its dark cloud
        ceilingBank(c, w, 52, 26, { top: '#3d2a63', bot: '#150b28', hi: '#6a4d9e', hiA: 0.4, seed: 3, depth: 2, rough: 0.6 });
        wrap(c, w, () => {
          bolt(c, 196, 44, 46, 31, { w: 0.5, lean: 0.15 });
          farFortress(c, 250, 150);
          cloud(c, 168, 136, 170, 34, { top: '#3d2a63', bot: '#1a0f2e', hi: '#6a4d9e', hiA: 0.4, seed: 5 });
          cloud(c, 30, 122, 90, 24, { top: '#3d2a63', bot: '#1a0f2e', hi: '#6a4d9e', hiA: 0.35, seed: 12, a: 0.9 });
        });
        bank(c, w, 160, 18, { top: '#5d4690', bot: '#49357a', hi: '#7f66b8', hiA: 0.35, seed: 9, depth: 2 });
      } },
      { f: 0.45, draw(c, w) { // nearer dark clouds
        ceilingBank(c, w, 28, 22, { top: '#2a1a48', bot: '#0f071d', hi: '#57407f', hiA: 0.35, seed: 14, depth: 1.6, rough: 0.6 });
        wrap(c, w, () => {
          cloud(c, 96, 78, 74, 22, { ...DARKC, seed: 17, rim: '#7a55b8', rimW: 0.8 });
          cloud(c, 318, 96, 86, 26, { ...DARKC, seed: 25, rim: '#7a55b8', rimW: 0.8 });
        });
        bank(c, w, 178, 22, { top: '#4a3678', bot: '#35245c', hi: '#6f58a8', hiA: 0.35, seed: 33, depth: 1.6 });
      } },
    ],
  },
  // ------------------------------------------------------------------ inside the fortress
  fort: {
    color: '#1c1030',
    sky(c, w, h) { c.fillStyle = vgrad(c, 0, h, [[0, '#1a0f2e'], [1, '#1c1030']]); c.fillRect(0, 0, w, h); },
    layers: [
      { f: 0.6, draw(c, w, h) {
        fillR(c, '#4f2c96', 0, 0, w, h); // the mortar
        const r = rng(77), tones = ['#35215a', '#2e1c50', '#3b2664', '#31205a'];
        for (let row = 0; row < 18; row++) for (let i = -1; i < 16; i++) {
          const x = i * 24 + (row % 2) * 12, y = row * 12, tone = tones[Math.floor(r() * tones.length)];
          c.beginPath(); rr(c, x + 0.5, y + 0.5, 23, 11, 1.6); c.fillStyle = vgrad(c, y, y + 12, [[0, lighten(tone, 0.1)], [0.3, tone], [1, darken(tone, 0.32)]]); c.fill();
          fillR(c, rgba('#b9a0ee', 0.2), x + 2.4, y + 1.1, 19, 0.5);
        }
        c.fillStyle = vgrad(c, 0, h, [[0, rgba('#0c0518', 0.55)], [0.25, rgba('#0c0518', 0.2)], [0.62, rgba('#0c0518', 0.2)], [1, rgba('#0c0518', 0.62)]]); c.fillRect(0, 0, w, h);
        wrap(c, w, () => {
          for (const x0 of [0, 192]) {
            fortWindow(c, x0 + 48, 40, 100, 13); fortWindow(c, x0 + 144, 40, 100, 13);
            banner(c, x0 + 96, 30);
            pillar(c, x0);
          }
        });
      } },
    ],
  },
  // ------------------------------------------------------------------ the happy planet below
  lumina: {
    color: '#dff3ff',
    sky(c, w, h) {
      c.fillStyle = vgrad(c, 0, h, [[0, '#2f8ff0'], [0.4, '#7cc4ff'], [0.75, '#cfeeff'], [1, '#dff3ff']]); c.fillRect(0, 0, w, h);
      rays(c, 72, 40, 200, 12, '#ffffff', 0.16, 9);
      glow(c, 72, 40, 80, '#fff8d0', 0.8); ball(c, 72, 40, 14, 14, '#fff2a0', { line: false, hi: 0.7, lo: 0.08 });
    },
    layers: [
      { f: 0.1, draw(c, w) {
        wrap(c, w, () => {
          const B = { bot: '#c5dcf5' };
          cloud(c, 130, 28, 78, 24, { ...B, seed: 3 }); cloud(c, 262, 60, 62, 19, { ...B, seed: 7 }); cloud(c, 340, 22, 70, 21, { ...B, seed: 12 });
          cloud(c, 20, 82, 50, 15, { ...B, seed: 18, a: 0.9 }); cloud(c, 196, 96, 44, 13, { ...B, seed: 22, a: 0.9 });
        });
      } },
      { f: 0.25, draw(c, w) { // far rolling hills
        hill(c, w, wave(w, 108, [[9, 2, 0.6], [4, 5, 2.1]]), '#9fe0b4', '#7fcf9c', { rimA: 0.5 });
        hill(c, w, wave(w, 123, [[8, 3, 3.4], [3, 7, 0.4]]), '#84d68e', '#5fbf73', { rimA: 0.45 });
      } },
      { f: 0.5, draw(c, w) { // nearer hills with trees, flowers and a little village
        const f1 = wave(w, 143, [[7, 2, 1.9], [3, 4, 0.3]]), f2 = wave(w, 166, [[5, 3, 0.2], [2, 6, 1.4]]);
        wrap(c, w, () => {
          for (const [x, s, col] of [[36, 1.1, '#3fae4f'], [52, 0.85, '#4bbb58'], [150, 1, '#3fae4f'], [322, 1.1, '#45b455'], [338, 0.8, '#4bbb58']]) tree(c, x, f1(x) + 2, s, col);
          cottage(c, 216, f1(216) + 1.5, 1.05, '#e8573f', 1); cottage(c, 234, f1(234) + 1.5, 1.2, '#f0863a', 2); cottage(c, 254, f1(254) + 1.5, 1, '#e8573f', 3); cottage(c, 272, f1(272) + 1.5, 0.9, '#4f8fe0', 4);
          tree(c, 198, f1(198) + 2, 0.9, '#45b455'); tree(c, 288, f1(288) + 2, 1, '#3fae4f');
        });
        hill(c, w, f1, '#63cc62', '#3fa94f', { rim: '#c9f59a', rimA: 0.6 });
        wrap(c, w, () => { for (const [x, s] of [[96, 1.2], [118, 0.9], [300, 1.1]]) tree(c, x, f2(x) + 2, s, '#34a046'); });
        hill(c, w, f2, '#52bf55', '#37a04a', { rim: '#b9ef8a', rimA: 0.55 });
        const r = rng(8), cols = ['#ffffff', '#ffe14d', '#ff9fc8', '#ffffff', '#ffb04f'];
        for (let i = 0; i < 34; i++) { // flowers scattered on the grass
          const x = r() * w, lo = f1(x) + 4, y = lo + r() * (H - lo - 4), col = cols[Math.floor(r() * cols.length)], s = 0.75 + r() * 0.5;
          wrap(c, w, () => { c.fillStyle = rgba(col, 0.9); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; c.beginPath(); c.arc(x + Math.cos(a) * s * 0.8, y + Math.sin(a) * s * 0.8, s * 0.62, 0, TAU); c.fill(); } c.fillStyle = col === '#ffe14d' ? '#f08a2c' : '#ffd23f'; c.beginPath(); c.arc(x, y, s * 0.55, 0, TAU); c.fill(); });
        }
      } },
    ],
  },
  // ------------------------------------------------------------------ the open sky, seen from the jet
  flysky: {
    color: '#ffd486',
    sky(c, w, h) {
      c.fillStyle = vgrad(c, 0, h, [[0, '#1b4fc0'], [0.34, '#4c97ee'], [0.62, '#a6d6fb'], [0.84, '#ffe8b4'], [1, '#ffd486']]); c.fillRect(0, 0, w, h);
      soft(c, w * 0.62, h + 10, 260, 90, '#fff3c4', 0.7);
    },
    layers: [
      { f: 0.1, draw(c, w) { // tiny far clouds near the golden horizon
        const r = rng(4), list = [];
        for (let i = 0; i < 15; i++) { const cw = 16 + r() * 16; list.push([r() * w, 118 + r() * 74, cw, 60 + i]); }
        wrap(c, w, () => { for (const [x, y, cw, s] of list) cloud(c, x, y, cw, cw * 0.3, { top: '#fff9ea', bot: '#f9cf96', seed: s, a: 0.82, n: 4 }); });
      } },
      { f: 0.3, draw(c, w) {
        wrap(c, w, () => {
          for (const [x, y, cw, ch, s] of [[16, 34, 62, 19, 2], [150, 70, 78, 23, 6], [262, 22, 54, 16, 9], [322, 108, 70, 21, 13], [84, 142, 66, 19, 17], [214, 166, 58, 16, 24]]) cloud(c, x, y, cw, ch, { bot: mix('#b5cff3', '#f7cd97', Math.min(1, y / 170)), seed: s });
        });
      } },
      { f: 0.7, draw(c, w) { // a few big soft clouds close by
        wrap(c, w, () => {
          cloud(c, 30, 132, 150, 44, { bot: '#f3d2a8', seed: 5, a: 0.94 });
          cloud(c, 206, 26, 132, 38, { bot: '#bcd5f6', seed: 11, a: 0.94 });
          cloud(c, 300, 158, 140, 40, { bot: '#f5cf9e', seed: 19, a: 0.94 });
        });
      } },
    ],
  },
  // ------------------------------------------------------------------ the sky turning stormy near the fortress
  flystorm: {
    color: '#6f6088',
    sky(c, w, h) {
      c.fillStyle = vgrad(c, 0, h, [[0, '#1d1533'], [0.4, '#3d3160'], [0.75, '#62527f'], [1, '#6f6088']]); c.fillRect(0, 0, w, h);
      soft(c, w * 0.35, h * 0.7, 220, 90, '#9a7fd0', 0.3);
    },
    layers: [
      { f: 0.1, draw(c, w) { // far clouds, with lightning flickering between them
        const r = rng(14), list = [];
        for (let i = 0; i < 13; i++) { const cw = 22 + r() * 26; list.push([r() * w, 20 + r() * 170, cw, 80 + i]); }
        wrap(c, w, () => {
          glow(c, 96, 60, 50, '#b48cff', 0.35); bolt(c, 100, 44, 70, 3, { w: 0.6 });
          glow(c, 290, 96, 44, '#b48cff', 0.3); bolt(c, 286, 84, 56, 23, { w: 0.5, lean: 0.25 });
          for (const [x, y, cw, s] of list) cloud(c, x, y, cw, cw * 0.32, { top: '#75679a', bot: '#463a66', hi: '#9d8fc2', hiA: 0.5, seed: s, a: 0.85, n: 4 });
        });
      } },
      { f: 0.3, draw(c, w) {
        wrap(c, w, () => {
          for (const [x, y, cw, ch, s] of [[24, 40, 74, 22, 2], [160, 84, 86, 25, 6], [276, 30, 60, 18, 9], [330, 124, 76, 22, 13], [70, 150, 70, 20, 17], [222, 172, 62, 17, 24]]) cloud(c, x, y, cw, ch, { top: '#5a4a80', bot: '#2c2147', hi: '#8b78b8', hiA: 0.5, seed: s });
        });
      } },
      { f: 0.7, draw(c, w) { // big dark clouds close by, edged with violet light
        wrap(c, w, () => {
          const D = { top: '#43345f', bot: '#1a122c', hi: '#7560a4', hiA: 0.45, rim: '#9a78e0', rimW: 1, a: 0.96 };
          cloud(c, 36, 128, 156, 46, { ...D, seed: 5 }); cloud(c, 210, 22, 136, 40, { ...D, seed: 11 }); cloud(c, 304, 160, 140, 40, { ...D, seed: 19 });
        });
      } },
    ],
  },
};
