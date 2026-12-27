// Art for the last stages of "Team Justice: Traveling Through Time": the dark future under the Gremlin King,
// the hall of donuts, Time Terry and time breaking apart. Everything is drawn here in code with the
// fine-detail picture class (HPX): sizes and coordinates are in game units, painted on a grid twice as fine.
// Creatures face right and stand on the bottom row of their frame.
import { HPX, sheet, single, shade, mix, rng } from '../gfx/px.js';

const INK = '#141424';
const WHITE = '#ffffff';
const TAU = Math.PI * 2;

// wood
const WD = '#a8753a', WS = '#7a4f22', WL = '#d09a55', WK = '#52341a', WH = '#e8bc7a';
// steel
const ST = '#59627e', STD = '#3a4259', STL = '#8c96b4', STH = '#c8d4e6';
// gold / brass
const GD = '#ffd23f', GDD = '#d9981d', GDL = '#fff3a0', GDK = '#9a6410';
// the gremlin family: green skin, purple robes, bright purple trim, red eyes (the same as the little bad guy of old)
const SK = '#9ad06a', SKL = '#c8ee96', SKD = '#6ea648', SKK = '#44702c';
const RB = '#4b2f78', RBD = '#32204f', RBL = '#7050ac', RBK = '#20142f';
const TR = '#a03fe0', TRL = '#d79aff', TRD = '#6c24a6';
const EYE = '#ff3b3b', EYEL = '#ffc0b0', SOCK = '#2a1030';
const CAPE = '#7b2c9c', CAPED = '#531a70', CAPEL = '#a84cc8';
// dark stone of the king's empire
const DS = '#4a4468', DSL = '#6c6696', DSH = '#9a94c4', DSD = '#322d4c', DSK = '#211d36';

// ---------------------------------------------------------------- drawing helpers (all in game units)
const lighten = (c, f) => (f > 1 ? mix(c, WHITE, f - 1) : shade(c, f));

/** Thin dark edge around everything painted so far (n fine pixels thick). */
function ol(p, c = INK, n = 1) { for (let i = 0; i < n; i++) p.outline(c); return p; }

/** The outer outline of a finished picture: n fine pixels of ink, measured from the coloured parts. */
function fin(p, n = 2, c = INK) {
  const w = p.w, h = p.h;
  let front = p.d.map((v) => (v && v !== INK ? 1 : 0));
  for (let k = 0; k < n; k++) {
    const next = front.slice();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (front[i]) continue;
        if ((x > 0 && front[i - 1]) || (x < w - 1 && front[i + 1]) || (y > 0 && front[i - w]) || (y < h - 1 && front[i + w])) { next[i] = 1; if (!p.d[i]) p.d[i] = c; }
      }
    }
    front = next;
  }
  return p;
}

/** Draw a part on its own sheet, give it a thin dark edge, and lay it on top of the picture. */
function layer(p, draw, n = 1, c = INK) {
  const q = new HPX(p.lw, p.lh);
  draw(q);
  if (n) ol(q, c, n);
  p.stamp(q);
  return p;
}
/** Paint only on top of pixels that are one of the colours in `on`. */
function inside(p, on, draw) {
  const q = new HPX(p.lw, p.lh), set = Array.isArray(on) ? on : [on];
  draw(q);
  for (let i = 0; i < q.d.length; i++) if (q.d[i] && set.includes(p.d[i])) p.d[i] = q.d[i];
  return p;
}
/** Paint only on top of something already painted (never on ink, never on empty space). */
function onto(p, draw) {
  const q = new HPX(p.lw, p.lh);
  draw(q);
  for (let i = 0; i < q.d.length; i++) if (q.d[i] && p.d[i] && p.d[i] !== INK) p.d[i] = q.d[i];
  return p;
}
/** Paint only where nothing is painted yet. */
function behind(p, draw) {
  const q = new HPX(p.lw, p.lh);
  draw(q);
  for (let i = 0; i < q.d.length; i++) if (q.d[i] && !p.d[i]) p.d[i] = q.d[i];
  return p;
}
/** Lighten (f > 1) or darken (f < 1) what is already painted, inside the shape that `draw` paints. */
function lit(p, f, draw, only) {
  const q = new HPX(p.lw, p.lh);
  draw(q);
  for (let i = 0; i < q.d.length; i++) {
    const c = p.d[i];
    if (q.d[i] && c && c !== INK && (!only || only.includes(c))) p.d[i] = lighten(c, f);
  }
  return p;
}
const tone = (p, x, y, w, h, f, only) => lit(p, f, (q) => q.R(x, y, w, h, WHITE), only);
/** Change painted pixels: fn(x, y, colour) with x, y in fine pixels returns a new colour, or undefined to leave it. */
function recolor(p, fn) {
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const c = p.d[y * p.w + x]; if (!c) continue; const n = fn(x, y, c); if (n !== undefined) p.d[y * p.w + x] = n; }
  return p;
}
/** Round shading for one colour: a dark crescent lower right and a light patch upper left. */
function round(p, cx, cy, rx, ry, c, lo = 0.78, hi = 1.28) {
  lit(p, lo, (m) => { m.E(cx, cy, rx + 0.5, ry + 0.5, WHITE); m.E(cx - rx * 0.24, cy - ry * 0.26, rx, ry, null); }, [c]);
  lit(p, hi, (m) => m.E(cx - rx * 0.38, cy - ry * 0.42, rx * 0.42, ry * 0.3, WHITE), [c]);
  return p;
}
/** Give a shape a light upper-left edge and a dark lower-right edge. shape(m, dx, dy, c) paints it moved by dx, dy. */
function emboss(p, shape, only, d = 0.5, fl = 1.3, fd = 0.78) {
  lit(p, fd, (m) => { shape(m, 0, 0, WHITE); shape(m, -d, -d, null); }, only);
  lit(p, fl, (m) => { shape(m, 0, 0, WHITE); shape(m, d, d, null); }, only);
  return p;
}

function rrect(p, x, y, w, h, r, c) {
  const X = Math.round(x * 2), Y = Math.round(y * 2), Wd = Math.round(w * 2), Hd = Math.round(h * 2), R = r * 2;
  for (let j = 0; j < Hd; j++) {
    for (let i = 0; i < Wd; i++) {
      const dx = i < R ? R - i - 0.5 : i >= Wd - R ? i - (Wd - R) + 0.5 : 0, dy = j < R ? R - j - 0.5 : j >= Hd - R ? j - (Hd - R) + 0.5 : 0;
      if (dx * dx + dy * dy <= R * R) p.set(X + i, Y + j, c);
    }
  }
  return p;
}
/** Ellipse, but only the rows down to yMax. */
function dome(p, cx, cy, rx, ry, yMax, c) {
  const X = cx * 2, Y = cy * 2, RX = rx * 2, RY = ry * 2;
  for (let y = Math.floor(Y - RY); y < Math.min(yMax * 2, Math.ceil(Y + RY) + 1); y++) {
    for (let x = Math.floor(X - RX); x <= Math.ceil(X + RX); x++) {
      const dx = (x - X) / RX, dy = (y - Y) / RY;
      if (dx * dx + dy * dy <= 1) p.set(x, y, c);
    }
  }
  return p;
}
/** Tilted ellipse (a = angle in radians, clockwise on screen). */
function tell(p, cx, cy, rx, ry, a, c) {
  const co = Math.cos(a), si = Math.sin(a), X = cx * 2, Y = cy * 2, R = Math.ceil(Math.max(rx, ry) * 2) + 1;
  for (let y = Math.floor(Y - R); y <= Math.ceil(Y + R); y++) {
    for (let x = Math.floor(X - R); x <= Math.ceil(X + R); x++) {
      const dx = x - X, dy = y - Y, u = (dx * co + dy * si) / (rx * 2), v = (-dx * si + dy * co) / (ry * 2);
      if (u * u + v * v <= 1) p.set(x, y, c);
    }
  }
  return p;
}
/** Part of a circle (or oval) drawn as a line, from angle a0 to a1 (radians, clockwise on screen from "east"). */
function arc(p, cx, cy, r, a0, a1, c, t = 0.5, ry = r) {
  const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) * Math.max(r, ry) * 2));
  let px = cx + Math.cos(a0) * r, py = cy + Math.sin(a0) * ry;
  for (let i = 1; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * ry;
    p.L(px, py, x, y, c, t); px = x; py = y;
  }
  return p;
}
function star(p, cx, cy, ro, ri, c, rot = -Math.PI / 2, n = 5) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, a = rot + (i * Math.PI) / n; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return p.P(pts, c);
}
/** A curved tube from a to c (bending towards b) whose radius goes from r0 to r1. */
function tube(p, a, b, c, r0, r1, col) {
  const n = Math.ceil((Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1])) * 3);
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, x = u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], y = u * u * a[1] + 2 * u * t * b[1] + t * t * c[1], r = (r0 + (r1 - r0) * t) * 2;
    if (r < 0.8) p.set(x * 2, y * 2, col); else p.ell(x * 2, y * 2, r, r, col);
  }
  return p;
}
/** A line through several points. */
function path(p, pts, c, t = 0.5) { for (let i = 0; i + 1 < pts.length; i++) p.L(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c, t); return p; }
/** A little four-point twinkle with arms s game units long. */
function glint(p, x, y, s = 1, c = WHITE) { p.R(x - s, y, s * 2 + 0.5, 0.5, c); p.R(x, y - s, 0.5, s * 2 + 0.5, c); return p; }
/** n random fine dots of colour c inside a box, only on top of the colours in `on` (or on anything painted). */
function speck(p, seed, n, x, y, w, h, c, on) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const px = Math.floor((x + r() * w) * 2), py = Math.floor((y + r() * h) * 2), cur = p.get(px, py);
    if (cur && cur !== INK && (!on || on.includes(cur))) p.set(px, py, c);
  }
  return p;
}
/** A leaf-like shape from a to b: one side bends towards c1, the other towards c2. */
function lens(p, a, b, c1, c2, col) {
  const pts = [], q = (s, m, e, t) => [(1 - t) * (1 - t) * s[0] + 2 * (1 - t) * t * m[0] + t * t * e[0], (1 - t) * (1 - t) * s[1] + 2 * (1 - t) * t * m[1] + t * t * e[1]];
  for (let i = 0; i < 10; i++) pts.push(q(a, c1, b, i / 10));
  for (let i = 0; i < 10; i++) pts.push(q(b, c2, a, i / 10));
  return p.P(pts, col);
}
/** Turn points around (ox, oy) by angle a (clockwise on screen). */
function spin(pts, ox, oy, a) {
  const co = Math.cos(a), si = Math.sin(a);
  return pts.map(([x, y]) => [ox + (x - ox) * co - (y - oy) * si, oy + (x - ox) * si + (y - oy) * co]);
}
/** Move what is painted to the middle of the picture. */
function centre(p) {
  let x0 = p.w, y0 = p.h, x1 = -1, y1 = -1;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.d[y * p.w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return p;
  const dx = Math.round((p.w - 1 - x1 - x0) / 2), dy = Math.round((p.h - 1 - y1 - y0) / 2), src = p.d.slice();
  p.d.fill(null);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (src[y * p.w + x]) p.d[(y + dy) * p.w + x + dx] = src[y * p.w + x];
  return p;
}
/** Light from the upper left: lighten the edge pixels that face it and darken the ones that face away. n: how many fine pixels deep. */
function rimlight(p, n = 1, fl = 1.3, fd = 0.74, only) {
  const w = p.w, h = p.h, src = p.d.slice(), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? null : src[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = src[y * w + x];
    if (!c || c === INK || (only && !only.includes(c))) continue;
    let up = false, dn = false;
    for (let k = 1; k <= n; k++) { if (!at(x - k, y) || !at(x, y - k)) up = true; if (!at(x + k, y) || !at(x, y + k)) dn = true; }
    if (dn) p.d[y * w + x] = lighten(c, fd); else if (up) p.d[y * w + x] = lighten(c, fl);
  }
  return p;
}
/** A flame: a pointed tongue w wide and h tall standing on y = base, its tip leaning by `lean`. */
function tongue(p, cx, base, w, h, lean, c) {
  p.P([[cx - w, base], [cx - w * 0.95, base - h * 0.3], [cx - w * 0.45 + lean * 0.3, base - h * 0.62], [cx + lean, base - h], [cx + w * 0.5 + lean * 0.3, base - h * 0.58], [cx + w * 0.95, base - h * 0.28], [cx + w, base]], c);
  p.E(cx, base, w, w * 0.55, c);
  return p;
}
/** Slide every row of the picture sideways: fn(y in game units) gives how far, in game units. */
function shear(p, fn) {
  const w = p.w, src = p.d.slice();
  p.d.fill(null);
  for (let y = 0; y < p.h; y++) { const dx = Math.round(fn(y / 2) * 2); for (let x = 0; x < w; x++) { const c = src[y * w + x], nx = x + dx; if (c && nx >= 0 && nx < w) p.d[y * w + nx] = c; } }
  return p;
}
/** A little swirl: the eye of somebody who is dizzy. */
function swirl(p, cx, cy, r, c, bg) {
  p.E(cx, cy, r, r, bg);
  let px = cx, py = cy;
  for (let i = 1; i <= 26; i++) { const a = i * 0.5, k = (r - 0.3) * (i / 26), x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k; p.L(px, py, x, y, c, 0.5); px = x; py = y; }
  return p;
}

// ================================================================ the Gremlin King's soldiers
/** The king's foot soldier: a small gremlin in a dented spiked helmet with a spear. Six-step walk. */
function grem(f) {
  const p = new HPX(24, 24), a = (f / 6) * TAU;
  const bob = [0, -0.5, -1, 0, -0.5, -1][f];
  const SKN = '#86c46e', SKNL = '#b8e89a', SKND = '#5c9a50', SKNK = '#3a6e3a';
  const fx = 13 + Math.sin(a) * 3, fl = Math.max(0, Math.cos(a)) * 1.6;       // front foot
  const bx = 10 - Math.sin(a) * 3, bl = Math.max(0, -Math.cos(a)) * 1.6;        // back foot
  const hy = 12.6 + bob;                                                          // middle of the head
  // spear: held in the far hand, behind the body
  const sway = Math.sin(a) * 0.5;
  layer(p, (q) => { q.L(18.2 + sway * 0.5, 21.5, 19.6 + sway, 6.5 + bob, WD, 0.5); q.L(18.7 + sway * 0.5, 21.5, 20.1 + sway, 6.5 + bob, WL, 0.5); });
  layer(p, (q) => {
    const tx = 19.9 + sway, ty = 6.5 + bob;
    q.P([[tx - 1.6, ty], [tx + 0.2, ty - 4.6], [tx + 1.8, ty]], STH); q.P([[tx + 0.2, ty - 4.6], [tx + 1.8, ty], [tx + 0.2, ty]], STL);
    q.R(tx - 1.5, ty, 3.2, 1, TR);
  });
  // back leg and foot
  layer(p, (q) => { q.L(10.5, 19.5 + bob, bx, 22 - bl, SKNK, 1); q.E(bx + 0.6, 22.5 - bl, 1.7, 0.9, SKNK); });
  // far ear (in front of the helmet's far side)
  layer(p, (q) => { q.P([[16, hy - 2], [21.2, hy - 5 + Math.cos(a) * 0.5], [19, hy - 0.5], [16.5, hy + 1.5]], SKND); });
  // body: a ragged purple tunic with a belt
  layer(p, (q) => {
    q.P([[8.2, 16.5 + bob], [15.2, 16.5 + bob], [16.2, 21 + bob], [14.6, 20.2 + bob], [13.2, 21.4 + bob], [11.6, 20.2 + bob], [10, 21.4 + bob], [8.6, 20.2 + bob], [7.2, 21 + bob]], RB);
    tone(q, 13, 15, 5, 8, 0.8, [RB]); tone(q, 7, 16, 2, 6, 1.25, [RB]);
    q.R(8, 18.6 + bob, 8, 1, GDD); q.R(11.2, 18.4 + bob, 1.6, 1.4, GD);
  });
  // front leg and foot
  layer(p, (q) => { q.L(12.6, 19.8 + bob, fx, 22 - fl, SKN, 1); q.E(fx + 0.8, 22.5 - fl, 1.8, 0.9, SKN); q.D(fx + 1.5, 22 - fl, SKNL); });
  // head with the near ear
  layer(p, (q) => {
    q.E(12, hy, 5.4, 4.3, SKN);
    q.P([[7.6, hy - 2], [2.2, hy - 5.4 - Math.cos(a) * 0.5], [4.4, hy - 0.6], [7.4, hy + 1.8]], SKN);
    round(q, 12, hy, 5.4, 4.3, SKN);
    lit(q, 0.8, (m) => m.P([[7, hy - 1.4], [3.6, hy - 3.8], [5.2, hy - 0.8], [7.2, hy + 0.6]], WHITE), [SKN, SKNL]);
  });
  // face: glowing yellow eyes and a toothy grin
  p.E(11, hy + 0.2, 1.7, 1.6, SOCK); p.E(15.2, hy + 0.2, 1.5, 1.5, SOCK);
  p.E(11.1, hy + 0.3, 1.2, 1.1, '#ffe14d'); p.E(15.3, hy + 0.3, 1, 1, '#ffe14d'); p.D(10.5, hy - 0.2, WHITE); p.D(15, hy - 0.2, WHITE);
  p.R(9.4, hy + 2.3, 7.6, 1.4, SOCK); p.R(9.9, hy + 2.3, 6.6, 0.9, WHITE);
  [11.4, 13, 14.6].forEach((x) => p.R(x, hy + 2.3, 0.5, 0.9, '#b8b0c8'));
  p.P([[9.9, hy + 3.2], [10.9, hy + 3.2], [10.4, hy + 3.9]], WHITE); p.P([[15.3, hy + 3.2], [16.4, hy + 3.2], [15.9, hy + 3.9]], WHITE);
  p.D(16.5, hy + 1.5, SKND); p.D(8.5, hy + 1.5, SKNL);
  // helmet: a dented steel pot with a spike
  layer(p, (q) => {
    q.P([[11, hy - 5.6], [12.2, hy - 9], [13.4, hy - 5.6]], STH);
    dome(q, 12, hy - 1.6, 5.6, 4.6, hy - 1.6, STL);
    q.R(5.8, hy - 2.2, 12.6, 1.2, ST);
    lit(q, 0.76, (m) => { dome(m, 12, hy - 1.6, 5.6, 4.6, hy - 2.2, WHITE); dome(m, 10.8, hy - 2.2, 5.6, 4.6, hy - 2.2, null); }, [STL]);
    lit(q, 1.35, (m) => m.E(9.6, hy - 4.6, 1.8, 0.8, WHITE), [STL]);
    q.P([[14.2, hy - 5.2], [15.4, hy - 3.8], [13.8, hy - 3.4]], STD); q.L(13.6, hy - 3.2, 15, hy - 3.1, STH, 0.5);   // the dent
    q.R(5.8, hy - 2.2, 12.6, 0.5, STH); q.D(7, hy - 1.6, STD); q.D(12, hy - 1.6, STD); q.D(17, hy - 1.6, STD);
    q.P([[12.2, hy - 9], [13.4, hy - 5.6], [12.2, hy - 5.6]], STL);
  });
  // near arm, swinging
  const ax = 9.6 + Math.sin(a + Math.PI) * 1.8;
  layer(p, (q) => { q.L(9.8, 17.2 + bob, ax, 20 + bob, SKN, 1); q.E(ax, 20.2 + bob, 1.2, 1.2, SKNL); });
  // far hand on the spear
  layer(p, (q) => q.E(18.6 + sway * 0.6, 17.6 + bob, 1.2, 1.2, SKN));
  return fin(p);
}

/** A floating shadow ghost: smoky body, wavy tail, glowing eyes, jagged grin. */
function wisp(f) {
  const p = new HPX(24, 24), a = (f / 6) * TAU;
  const B = '#43337e', BD = '#2a1f56', BL = '#6a57c0', RIM = '#a590ff', GLOW = '#fff0a0';
  const b = Math.sin(a) * 1, cy = 9.5 + b;
  const tw = (k) => Math.sin(a + k) * 1.6;
  // smoke trailing behind
  // tail and body
  tube(p, [12, cy + 3], [12.5 + tw(0.6), cy + 8], [7 + tw(1.8), 21.6], 5.4, 0.8, B);
  p.E(12.4, cy, 6.6, 6.2, B);
  // little arms held up: boo!
  tube(p, [6.6, cy + 2], [4.2, cy + 1.6], [3.4, cy - 1.4 + tw(1) * 0.5], 1.5, 0.9, B);
  tube(p, [18.2, cy + 2], [20.6, cy + 1.6], [21.2, cy - 1.8 - tw(1) * 0.5], 1.5, 0.9, B);
  // shading: darker underneath and at the back, a light rim where the light catches the smoke
  lit(p, 0.74, (m) => { m.R(0, 0, 24, 24, WHITE); m.E(11.4, cy - 1, 6.4, 6.4, null); tube(m, [11.4, cy + 2], [11.6 + tw(0.6), cy + 7], [6.4 + tw(1.8), 20.6], 4.4, 0.4, null); }, [B]);
  lit(p, 1.32, (m) => { m.E(12.4, cy, 6.6, 6.2, WHITE); m.E(13.2, cy + 0.9, 6.6, 6.2, null); }, [B]);
  p.E(9.2, cy - 3.4, 1.6, 0.8, BL);
  // wavy edge of the tail
  [[10.4 + tw(0.9), cy + 9.5], [13.4 + tw(0.5), cy + 6.5]].forEach(([x, y]) => p.E(x, y, 1, 1, BD));
  // face
  const ex = 0.8;
  p.P([[8.6 + ex, cy - 2.6], [11.6 + ex, cy - 1.2], [11.4 + ex, cy + 0.6], [8.8 + ex, cy + 0.2]], GLOW);
  p.P([[16.6 + ex, cy - 2.6], [13.6 + ex, cy - 1.2], [13.8 + ex, cy + 0.6], [16.4 + ex, cy + 0.2]], GLOW);
  p.R(9.6 + ex, cy - 1.2, 1, 1, WHITE); p.R(14.6 + ex, cy - 1.2, 1, 1, WHITE);
  const my = cy + 2.4, open = f % 3 === 1 ? 0.5 : 0;
  p.P([[8.4 + ex, my], [9.8 + ex, my + 1.2], [11 + ex, my], [12.6 + ex, my + 1.2], [14.2 + ex, my], [15.4 + ex, my + 1.2], [16.8 + ex, my],
    [15.8 + ex, my + 2.6 + open], [14.2 + ex, my + 1.8 + open], [12.6 + ex, my + 3 + open], [11 + ex, my + 1.8 + open], [9.4 + ex, my + 2.6 + open]], GLOW);
  fin(p, 1, '#17112e');
  behind(p, (q) => { q.stamp(p); ol(q, RIM, 1); });
  // sparks of shadow
  p.D(20.5 + tw(0.3) * 0.5, 17.5 - b, RIM); p.D(2.5, 9 + b, RIM); p.D(16.5 + tw(2) * 0.4, 20.5, BL);
  [[3.4 + tw(3.2) * 0.6, 19 + b * 0.5, 0.8], [16.4 + tw(1.2) * 0.5, 22.4, 0.6]].forEach(([x, y, r]) => { p.E(x, y, r, r, BL); p.D(x - 0.25, y - 0.25, RIM); });
  return p;
}

/** A round dark blob on two tiny feet that is mostly mouth. It hops: squash, stretch, chomp. */
function chomp(f) {
  const p = new HPX(24, 24);
  const B = '#7a2a66', BL = '#b04a98', BD = '#541a48', MO = '#3a0c24', TG = '#ff7a9a', FT = '#ff9a2e';
  // [half width, half height, hop height, how far the mouth is open]
  const [rx, ry, hop, open] = [[9.6, 6.6, 0, 0.6], [7.6, 8.6, 1, 1.2], [8.2, 8, 3.5, 3.2], [8.4, 7.8, 4.5, 4.4], [7.8, 8.4, 2.5, 3.4], [9.8, 6.2, 0, 0]][f];
  const cx = 12, base = 22 - hop, cy = base - ry;
  // feet: on the ground when squashed, dangling in the air
  const air = hop > 0;
  layer(p, (q) => {
    q.E(8.4, (air ? base + 1.2 : 22.4), 2.2, 1.1, FT); q.E(15.4, (air ? base + 1.4 : 22.4), 2.4, 1.1, FT);
    q.R(7.6, base - 1, 1.2, air ? 2 : 3, FT); q.R(14.4, base - 1, 1.2, air ? 2 : 3, FT);
    lit(q, 1.3, (m) => { m.R(6.5, 0, 2, 24, WHITE); m.R(13.5, 0, 2, 24, WHITE); }, [FT]);
  });
  // body
  layer(p, (q) => {
    q.E(cx, cy, rx, ry, B);
    round(q, cx, cy, rx, ry, B, 0.72, 1.3);
    lit(q, 1.25, (m) => { m.E(cx, cy, rx, ry, WHITE); m.E(cx + 0.8, cy + 0.9, rx, ry, null); }, [B]);
  });
  // the mouth: it takes up most of the body
  const mw = rx - 1.4, mt = cy + ry * 0.05 - open * 0.45, mb = cy + ry * 0.38 + open * 0.55, mx = cx + 0.8;
  const th = Math.min(2.6, 1.4 + open * 0.2);
  p.P([[mx - mw, mt], [mx + mw, mt], [mx + mw - 0.6, mb], [mx - mw + 0.8, mb]], MO);
  if (open > 2) { p.E(mx, mb - 0.6, mw * 0.55, 1.4, TG); onto(p, (q) => q.E(mx - 1, mb - 1.2, mw * 0.25, 0.5, '#ffb0c4')); inside(p, [TG, '#ffb0c4'], (q) => q.R(0, mb, 24, 4, B)); }
  // big square teeth, top and bottom
  const n = 4, gap = 0.5, tw = (mw * 2 - gap * (n + 1)) / n;
  for (let i = 0; i < n; i++) {
    const x = mx - mw + gap + i * (tw + gap);
    p.R(x, mt, tw, th, WHITE); p.R(x + tw - 0.5, mt, 0.5, th, '#d0c8dc'); p.R(x, mt + th - 0.5, tw, 0.5, '#d0c8dc');
    if (i > 0 && i < n) { const bxx = x - tw / 2 - gap / 2, bw = tw; p.R(bxx, mb - th + 0.3, bw, th - 0.3, WHITE); p.R(bxx + bw - 0.5, mb - th + 0.3, 0.5, th - 0.3, '#d0c8dc'); p.R(bxx, mb - th + 0.3, bw, 0.5, '#f4f0fa'); }
  }
  // lips
  p.R(mx - mw - 0.5, mt - 0.5, mw * 2 + 1, 0.5, BD); p.R(mx - mw + 0.3, mb, mw * 2 - 0.9, 0.5, BD);
  // two little eyes under one big eyebrow
  const ey = Math.max(cy - ry + 2.4, mt - 2.6), exx = cx + 1;
  p.E(exx - 2.6, ey, 1.4, 1.3, '#fff6c0'); p.E(exx + 2.6, ey, 1.4, 1.3, '#fff6c0');
  p.R(exx - 2.6, ey - 0.4, 1, 1, INK); p.R(exx + 2.8, ey - 0.4, 1, 1, INK);
  p.L(exx - 5, ey - 2.4, exx + 1, ey - 1.2, INK, 1); p.L(exx + 1, ey - 1.2, exx + 4.8, ey - 2.2, INK, 1);
  return fin(p);
}

// ================================================================ the little bad guy and the king he became
/** The face they share. cx, cy: middle of the head; s: size; mood: 'bored', 'shut', 'smug', 'shock', 'dizzy', 'shout'. */
function gface(p, cx, cy, s, mood) {
  const ex = 2.9 * s, ey = cy - 0.3 * s, off = 0.5 * s;
  [-1, 1].forEach((d) => {
    const x = cx + off + d * ex;
    if (mood === 'dizzy') { swirl(p, x, ey, 1.9 * s, INK, WHITE); return; }
    if (mood === 'shock') { p.E(x, ey - 0.4 * s, 1.8 * s, 2 * s, WHITE); p.E(x + 0.3 * s, ey - 0.2 * s, 0.7 * s, 0.7 * s, EYE); return; }
    if (mood === 'shut') { p.E(x, ey, 1.7 * s, 1.4 * s, SKD); p.L(x - 1.4 * s, ey + 0.4 * s, x + 1.4 * s, ey + 0.4 * s, SOCK, 0.5); return; }
    p.E(x, ey, 1.7 * s, 1.5 * s, SOCK); p.E(x + 0.2 * s, ey + 0.1 * s, 1.15 * s, 1.05 * s, EYE);
    if (s > 1.2) { p.E(x + 0.5 * s, ey + 0.2 * s, 0.45 * s, 0.5 * s, SOCK); p.R(x - 0.5 * s, ey - 0.6 * s, 1, 1, WHITE); } else p.D(x - 0.4 * s, ey - 0.5 * s, EYEL);
    if (mood === 'bored') { p.R(x - 1.8 * s, ey - 1.6 * s, 3.6 * s, 1.5 * s, SKD); p.L(x - 1.7 * s, ey - 0.2 * s, x + 1.7 * s, ey - 0.2 * s, SOCK, 0.5); }
  });
  // eyebrows
  const bw = s >= 1.3 ? 1 : 0.5, bl = cx + off - ex, br = cx + off + ex;
  if (mood === 'smug') { p.L(bl - 2 * s, ey - 3 * s, bl + 1.6 * s, ey - 2.3 * s, SOCK, bw); p.L(br + 2 * s, ey - 2.4 * s, br - 1.6 * s, ey - 1.5 * s, SOCK, bw); }
  if (mood === 'shout') { p.L(bl - 2 * s, ey - 3 * s, bl + 1.8 * s, ey - 1.3 * s, SOCK, bw); p.L(br + 2 * s, ey - 3 * s, br - 1.8 * s, ey - 1.3 * s, SOCK, bw); }
  if (mood === 'shock' || mood === 'dizzy') { p.L(bl - 1.6 * s, ey - 3.2 * s, bl + 1 * s, ey - 3.6 * s, SOCK, 0.5); p.L(br + 1.6 * s, ey - 3.2 * s, br - 1 * s, ey - 3.6 * s, SOCK, 0.5); }
  // nose
  p.E(cx + off + 0.3 * s, cy + 1.3 * s, 0.9 * s, 0.6 * s, SKD);
  // mouth
  const mx = cx + off, my = cy + 2.5 * s;
  if (mood === 'bored' || mood === 'shut') {
    p.L(mx - 2 * s, my + 0.2 * s, mx + 2 * s, my, SOCK, 0.5); p.D(mx - 1.2 * s, my + 0.6 * s, WHITE); p.D(mx + 1.3 * s, my + 0.5 * s, WHITE);
  } else if (mood === 'smug') {
    const top = (k) => my - 0.5 * s - (k + 1) * 0.55 * s, bot = (k) => top(k) + (1 - k * k) * 1.5 * s + 0.5 * s;   // k from -1 (left) to 1 (right): a lopsided smirk
    const edge = []; for (let k = -1; k <= 1.001; k += 0.125) edge.push([mx + k * 3.9 * s, top(k)]);
    for (let k = 1; k >= -1.001; k -= 0.125) edge.push([mx + k * 3.9 * s, bot(k)]);
    p.P(edge, SOCK);
    const teeth = []; for (let k = -0.9; k <= 0.901; k += 0.15) teeth.push([mx + k * 3.9 * s, top(k) + 0.5]);
    for (let k = 0.9; k >= -0.901; k -= 0.15) teeth.push([mx + k * 3.9 * s, Math.min(bot(k) - 0.5, top(k) + 1.1 * s)]);
    p.P(teeth, WHITE);
    [-0.5, -0.17, 0.17, 0.5].forEach((k) => p.R(mx + k * 3.9 * s, top(k) + 0.5, 0.5, 0.9 * s, '#b8b0c8'));
    [-0.68, 0.7].forEach((k) => { const x = mx + k * 3.9 * s, y = top(k) + 1 * s; p.P([[x - 0.5 * s, y - 0.3], [x + 0.5 * s, y - 0.3], [x, y + 0.8 * s]], WHITE); });
  } else if (mood === 'shock') {
    p.E(mx, my + 0.4 * s, 1.3 * s, 1.5 * s, SOCK); p.E(mx, my + 1.1 * s, 0.8 * s, 0.6 * s, '#ff7a9a');
  } else if (mood === 'dizzy') {
    path(p, [[mx - 2.6 * s, my + 0.4 * s], [mx - 1.3 * s, my - 0.3 * s], [mx, my + 0.5 * s], [mx + 1.3 * s, my - 0.3 * s], [mx + 2.6 * s, my + 0.4 * s]], SOCK, 0.5);
    p.E(mx + 0.9 * s, my + 1.1 * s, 0.9 * s, 0.9 * s, '#ff7a9a');
  } else {
    p.E(mx, my + 0.4 * s, 3 * s, 2.2 * s, SOCK); p.E(mx, my + 1.6 * s, 1.8 * s, 0.9 * s, '#ff7a9a');
    p.R(mx - 2.2 * s, my - 1.4 * s, 4.4 * s, 0.9 * s, WHITE); p.P([[mx - 2.4 * s, my - 0.6 * s], [mx - 1.4 * s, my - 0.6 * s], [mx - 1.9 * s, my + 0.6 * s]], WHITE); p.P([[mx + 1.4 * s, my - 0.6 * s], [mx + 2.4 * s, my - 0.6 * s], [mx + 1.9 * s, my + 0.6 * s]], WHITE);
  }
  return p;
}
/** Head and big pointed ears. up: how far the ear tips are raised. */
function ghead(q, cx, cy, rx, ry, up = 0, ek = 1.15) {
  q.E(cx, cy, rx, ry, SK);
  const el = [[cx - rx + 1, cy - ry * 0.45], [cx - rx - ry * ek, cy - ry * 0.95 - up], [cx - rx - ry * 0.5, cy - ry * 0.05], [cx - rx + 0.8, cy + ry * 0.45]];
  const er = [[cx + rx - 1, cy - ry * 0.45], [cx + rx + ry * (ek - 0.14), cy - ry * 0.9 - up], [cx + rx + ry * 0.45, cy - ry * 0.05], [cx + rx - 0.8, cy + ry * 0.45]];
  q.P(el, SK); q.P(er, SK);
  round(q, cx, cy, rx, ry, SK);
  const inner = (pts) => pts.map(([x, y], i) => (i === 1 ? [x + (cx - x) * 0.25, y + (cy - y) * 0.25] : [x + (cx - x) * 0.12, y + (cy - y) * 0.1 + 0.2]));
  lit(q, 0.76, (m) => { m.P(inner(el), WHITE); m.P(inner(er), WHITE); m.E(cx, cy, rx, ry, null); }, [SK]);
  return q;
}

/** The small bored bad guy of the present. 0-1 idle, 2 shocked, 3 squashed flat. */
function gremlin(f) {
  const p = new HPX(24, 24);
  if (f === 3) {
    // a pancake with a face
    layer(p, (q) => { q.P([[0.8, 22.6], [3.6, 19], [7.6, 22.6]], RBD); q.R(1.8, 21, 5, 1, TR); q.R(1.8, 21, 5, 0.5, TRL); q.E(3.6, 18.6, 1, 1, '#ffe14d'); });
    layer(p, (q) => { q.E(13.5, 21.8, 9.4, 1.6, RB); q.R(12.8, 20, 1.5, 3.4, TR); tone(q, 16, 20, 8, 4, 0.8, [RB]); });
    layer(p, (q) => { q.E(5.4, 22.2, 1.1, 1, SK); q.E(21.8, 22.2, 1.1, 1, SK); });
    layer(p, (q) => {
      q.E(13.5, 19.8, 6.6, 2.6, SK); q.P([[7.6, 18.8], [3, 19.6], [7.6, 21.2]], SK); q.P([[19.4, 18.8], [23.4, 19.6], [19.4, 21.2]], SK);
      round(q, 13.5, 19.8, 6.6, 2.6, SK);
    });
    swirl(p, 11, 19.4, 1.7, INK, WHITE); swirl(p, 16.4, 19.4, 1.7, INK, WHITE);
    p.L(12.2, 21.6, 15, 21.6, SOCK, 0.5); p.E(14.6, 22.1, 0.8, 0.6, '#ff7a9a');
    fin(p);
    // seeing stars
    arc(p, 13.5, 14.4, 7, Math.PI * 1.05, Math.PI * 1.95, '#bfa8ff', 0.5, 2);
    star(p, 7, 13.6, 1.6, 0.7, GD); star(p, 13.6, 11.6, 1.9, 0.8, GDL); star(p, 20, 13.8, 1.6, 0.7, GD);
    return p;
  }
  const shock = f === 2, dy = f === 1 ? 0.5 : 0, hy = shock ? -1.2 : dy, cy = 13.4 + dy;
  // feet
  layer(p, (q) => { q.E(9.4, 22.4, 2.3, 1, RBK); q.E(14.8, 22.4, 2.5, 1, RBK); q.R(8, 21.8, 2, 0.5, RBD); q.R(13.6, 21.8, 2, 0.5, RBD); });
  // robe with the bright stripe down the front
  layer(p, (q) => {
    q.P([[8.4, 16.4 + dy], [15.6, 16.4 + dy], [18, 22], [6, 22]], RB);
    q.R(11.25, 16.4 + dy, 1.5, 5.6, TR); q.R(11.25, 16.4 + dy, 0.5, 5.6, TRL);
    lit(q, 0.78, (m) => m.P([[14.2, 16], [16, 16], [18.5, 22.5], [15.6, 22.5]], WHITE), [RB]);
    lit(q, 1.25, (m) => m.P([[8.2, 16], [9.6, 16], [7.6, 22.5], [5.5, 22.5]], WHITE), [RB]);
    q.R(6, 21.2, 12, 0.8, RBD);
  });
  // arms
  if (shock) {
    layer(p, (q) => { q.L(8.6, 17.4, 4.6, 16, RB, 1); q.L(15.4, 17.4, 19.6, 16, RB, 1); q.E(3.8, 15.4, 1.3, 1.3, SK); q.E(20.4, 15.4, 1.3, 1.3, SK); });
    p.D(3, 14, SK); p.D(4, 13.5, SK); p.D(20, 13.5, SK); p.D(21, 14, SK);
  } else {
    layer(p, (q) => { q.L(8.4, 17.4 + dy, 6.8, 20, RB, 1); q.L(15.6, 17.4 + dy, 17.2, 20, RB, 1); q.E(6.7, 20.6, 1.1, 1.1, SK); q.E(17.3, 20.6, 1.1, 1.1, SK); });
  }
  // head
  layer(p, (q) => ghead(q, 12, cy, 5.4, 4, shock ? 1.6 : f === 1 ? -0.8 : 0));
  gface(p, 12, cy + 0.4, 1, shock ? 'shock' : f === 1 ? 'shut' : 'bored');
  // pointy hat with a floppy tip
  layer(p, (q) => {
    const tip = shock ? [[7.2, 9.8 + hy], [11.6, 2.6 + hy], [16.8, 9.8 + hy]] : [[7.2, 9.8 + hy], [9.6, 4.4 + hy], [8.2, 1.6 + hy], [12.2, 3.4 + hy], [16.8, 9.8 + hy]];
    q.P(tip, RBD);
    lit(q, 1.5, (m) => m.P(shock ? [[7.2, 9.8 + hy], [11.6, 2.6 + hy], [11.2, 9.8 + hy]] : [[7.2, 9.8 + hy], [9.6, 4.4 + hy], [8.2, 1.6 + hy], [10.4, 3.4 + hy], [10.8, 9.8 + hy]], WHITE), [RBD]);
    q.R(6, 9 + hy, 12, 2, TR); q.R(6, 9 + hy, 12, 0.5, TRL); q.R(14.5, 9.5 + hy, 3.5, 1.5, TRD);
    const [tx, ty] = shock ? [11.6, 2.8 + hy] : [8, 1.6 + hy];
    q.E(tx, ty, 1.1, 1.1, '#ffe14d');
  });
  fin(p);
  if (shock) { p.L(2.5, 9, 1.2, 7.6, WHITE, 0.5); p.L(21.5, 9, 22.8, 7.6, WHITE, 0.5); p.D(19.5, 5, '#8fd8ff'); p.D(19.5, 5.5, '#8fd8ff'); p.D(4, 5.5, '#8fd8ff'); }
  if (f === 1) { p.D(19.5, 17, '#d8d0f0'); p.D(20.5, 16.5, '#d8d0f0'); p.D(21.5, 16.5, '#d8d0f0'); }   // a little sigh
  return p;
}

/** The king's crown, far too big for him. (cx, by): middle of the bottom edge; ang: tilt; g: where the gem glints. */
function crown(q, cx, by, ang, g = 0) {
  const T = (pts) => spin(pts.map(([x, y]) => [cx + x, by + y]), cx, by, ang);
  const one = (x, y) => T([[x, y]])[0];
  q.P(T([[-7.4, 0], [7.4, 0], [8, -4.2], [-8, -4.2]]), GD);
  for (let i = 0; i < 5; i++) {
    const x0 = -8 + i * 3.2, h = i === 2 ? 9.6 : i % 2 ? 7.4 : 8.6;
    q.P(T([[x0, -4], [x0 + 1.6, -h], [x0 + 3.2, -4]]), GD);
    q.P(T([[x0 + 1.6, -h], [x0 + 3.2, -4], [x0 + 1.6, -4]]), GDD);
    const [bx, bY] = one(x0 + 1.6, -h); q.E(bx, bY, 1, 1, i === 2 ? '#ff5aa8' : GDL);
  }
  q.P(T([[-7.4, 0], [7.4, 0], [7.5, -1.2], [-7.5, -1.2]]), GDD);
  q.P(T([[-8, -4.2], [8, -4.2], [7.9, -3.4], [-7.9, -3.4]]), GDL);
  q.P(T([[4.6, -1.2], [7.5, -1.2], [8, -4.2], [5, -3.4]]), GDD);
  // the dark gem
  const [gx, gy] = one(0, -2.3);
  q.E(gx, gy, 2.3, 2, GDK); q.E(gx, gy, 1.8, 1.5, '#2c1250'); q.E(gx - 0.3, gy - 0.3, 1, 0.8, '#6a2aa8');
  q.D(gx - 0.8 + g, gy - 0.8, '#ff9af0'); q.D(gx - 0.3 + g, gy - 0.8, WHITE);
  [-5, 5].forEach((x) => { const [sx, sy] = one(x, -2.3); q.E(sx, sy, 0.8, 0.8, '#e0304a'); q.D(sx - 0.5, sy - 0.5, '#ffb0a0'); });
  return q;
}

/** THE GREMLIN KING. 0-3 idle, 4 dizzy, 5 shouting with a fist up. */
function gking(f) {
  const p = new HPX(48, 56), dizzy = f === 4, shout = f === 5, idle = f < 4;
  const sw = idle ? [0, 0.7, 0, -0.7][f] : dizzy ? -1 : 1;          // the cape swaying
  const hb = idle ? [0, 0, 0.5, 0.5][f] : dizzy ? 1 : -0.5;         // head bob
  const X = 23, hcy = 23.5 + hb;
  // cape: we see its bright lining either side of him
  layer(p, (q) => {
    q.P([[15, 29], [31, 29], [36.6 + sw, 51], [35.5 + sw, 54], [32.6 + sw * 0.7, 52.4], [29.5, 54.4], [26, 52.6], [22.5, 54.4], [19, 52.6], [15.5 + sw * 0.7, 54.4], [12.6 + sw, 52.4], [10 + sw, 54], [9.6 + sw, 50]], CAPE);
    lit(q, 0.72, (m) => { [[12.5 + sw, 40, 13 + sw, 53], [33.6 + sw, 38, 34.6 + sw, 53], [31.5, 34, 32.5 + sw * 0.5, 52]].forEach(([x0, y0, x1, y1]) => m.L(x0, y0, x1, y1, WHITE, 1)); }, [CAPE]);
    lit(q, 1.3, (m) => { m.L(11 + sw, 44, 11 + sw, 52, WHITE, 0.5); m.L(35.4 + sw, 44, 35.8 + sw, 51, WHITE, 0.5); m.L(14, 33, 12.5 + sw * 0.5, 45, WHITE, 0.5); }, [CAPE]);
    onto(q, (m) => { path(m, [[9.6 + sw, 50.4], [10 + sw, 53.4], [12.6 + sw, 51.8], [15.5 + sw * 0.7, 53.8], [19, 52], [22.5, 53.8], [26, 52], [29.5, 53.8], [32.6 + sw * 0.7, 51.8], [35.5 + sw, 53.4], [36.6 + sw, 50.4]], GD, 0.5); });
  });
  // high collar
  layer(p, (q) => {
    q.P([[15.5, 30.5], [11.5, 16 + hb * 0.5], [17.5, 21.5], [22, 29]], CAPE); q.P([[30.5, 30.5], [34.5, 16.5 + hb * 0.5], [28.5, 21.5], [24, 29]], CAPE);
    lit(q, 0.74, (m) => { m.P([[17.5, 21.5], [22, 29], [19, 29.5], [16, 23]], WHITE); m.P([[28.5, 21.5], [24, 29], [27, 29.5], [30, 23]], WHITE); }, [CAPE]);
    onto(q, (m) => { m.L(15.5, 30.5, 11.5, 16 + hb * 0.5, GD, 0.5); m.L(30.5, 30.5, 34.5, 16.5 + hb * 0.5, GD, 0.5); });
  });
  // shoes: long and curly-toed
  layer(p, (q) => {
    q.P([[16, 53], [21, 53], [22.5, 54.8], [16, 54.8]], RBK); q.P([[25, 53], [30.5, 53], [34, 52], [33, 54.8], [25, 54.8]], RBK);
    q.R(16.5, 53, 4, 0.5, RBD); q.R(25.5, 53, 5, 0.5, RBD); q.E(34.2, 51.8, 0.9, 0.9, GD);
  });
  // robe
  layer(p, (q) => {
    const robe = (m, dx, dy, c) => m.P([[16.8 + dx, 29.6 + dy], [29.8 + dx, 29.6 + dy], [32.6 + dx, 53.4 + dy], [14.6 + dx, 53.4 + dy]], c);
    robe(q, 0, 0, RB);
    lit(q, 0.76, (m) => m.P([[26.6, 29], [30.2, 29], [33.2, 54], [27.6, 54]], WHITE), [RB]);
    lit(q, 1.28, (m) => m.P([[16.6, 29], [18.6, 29], [16.8, 54], [14, 54]], WHITE), [RB]);
    lit(q, 0.86, (m) => { m.L(19.6, 40, 18.6, 53, WHITE, 0.5); m.L(27, 40, 28.4, 53, WHITE, 0.5); }, [RB, lighten(RB, 0.76)]);
    q.R(22.4, 29.6, 2, 24, TR); q.R(22.4, 29.6, 0.5, 24, TRL); q.R(23.9, 29.6, 0.5, 24, TRD);
    onto(q, (m) => { m.R(14, 51, 20, 1.6, TR); m.R(14, 51, 20, 0.5, TRL); });
    // belt
    onto(q, (m) => { m.R(15, 38.4, 18, 2, GDD); m.R(15, 38.4, 18, 0.5, GD); });
    q.R(21.6, 37.8, 3.6, 3.2, GD); q.R(22.6, 38.8, 1.6, 1.2, RBK); q.R(21.6, 37.8, 3.6, 0.5, GDL);
  });
  // far arm
  if (shout) {
    layer(p, (q) => { q.P([[17, 30], [19.4, 32.6], [13.6, 22.6], [10.6, 23.6]], RB); q.P([[10.2, 23.8], [14, 22.6], [13.4, 20.6], [9.6, 21.8]], TR); lit(q, 1.25, (m) => m.L(11.4, 23.4, 16.6, 30, WHITE, 0.5), [RB]); });
    layer(p, (q) => { q.E(11.2, 18.8, 2.6, 2.6, SK); round(q, 11.2, 18.8, 2.6, 2.6, SK); q.L(9.4, 18.2, 13, 18.2, SKD, 0.5); q.L(9.4, 19.6, 13, 19.6, SKD, 0.5); });
  } else {
    layer(p, (q) => { q.P([[17, 30], [18.6, 33], [14.4, 39.4], [11.8, 37.6]], RB); q.P([[11.6, 37.2], [14.8, 39.6], [13.8, 41.2], [10.8, 38.8]], TR); lit(q, 1.25, (m) => m.L(16.4, 30.6, 12.4, 37.2, WHITE, 0.5), [RB]); });
    layer(p, (q) => { q.E(12.4 + (dizzy ? -0.6 : 0), 41 + (dizzy ? 1 : 0), 2, 2, SK); round(q, 12.4, 41, 2, 2, SK); });
  }
  // head
  layer(p, (q) => { ghead(q, X + 0.5, hcy, 7.4, 6, dizzy ? -1.5 : shout ? 1.2 : 0, 0.82); q.P([[X - 2.4, hcy + 5], [X + 3.4, hcy + 5], [X + 0.5, hcy + 7.4]], SK); lit(q, 0.8, (m) => m.P([[X + 0.5, hcy + 5.4], [X + 3.4, hcy + 5], [X + 0.5, hcy + 7.4]], WHITE), [SK]); });
  gface(p, X + 0.5, hcy + 0.9, 1.45, dizzy ? 'dizzy' : shout ? 'shout' : 'smug');
  // crown
  layer(p, (q) => (dizzy ? crown(q, X - 2.5, hcy - 3, -0.42, 0.5) : crown(q, X + 0.6, hcy - 4.2, shout ? 0.05 : -0.06 + (f === 1 ? 0.02 : f === 3 ? -0.02 : 0), idle ? [0, 0.5, 1, 0.5][f] : 0)));
  // sceptre
  const sx = dizzy ? 36 : 36.5, tilt = dizzy ? 0.22 : shout ? -0.1 : 0;
  const S = (pts) => spin(pts, sx, 36, tilt);
  layer(p, (q) => { q.P(S([[sx - 0.75, 16.6], [sx + 0.75, 16.6], [sx + 0.75, 54.6], [sx - 0.75, 54.6]]), GD); q.P(S([[sx + 0.25, 16.6], [sx + 0.75, 16.6], [sx + 0.75, 54.6], [sx + 0.25, 54.6]]), GDD); q.P(S([[sx - 1.4, 53], [sx + 1.4, 53], [sx + 1.4, 54.8], [sx - 1.4, 54.8]]), GDD); });
  layer(p, (q) => {
    const [ox, oy] = S([[sx, 12]])[0];
    q.P(S([[sx - 2.6, 17.4], [sx + 2.6, 17.4], [sx + 1.6, 15.4], [sx - 1.6, 15.4]]), GD);
    q.P(S([[sx - 2.8, 9], [sx - 2, 14.8], [sx - 2.8, 15.8], [sx - 3.4, 12]]), GD); q.P(S([[sx + 2.8, 9], [sx + 2, 14.8], [sx + 2.8, 15.8], [sx + 3.4, 12]]), GDD);
    q.E(ox, oy, 2.9, 2.9, '#3a1668'); round(q, ox, oy, 2.9, 2.9, '#3a1668', 0.7, 1.5);
    q.E(ox - 1, oy - 1.1, 1, 0.8, idle && f % 2 ? '#ff9af0' : '#c05ae8'); q.D(ox - 1.5, oy - 1.5, WHITE);
    q.P(S([[sx - 0.8, 9.4], [sx, 7.4], [sx + 0.8, 9.4]]), GDL);
  });
  // near arm and the hand on the sceptre
  const [hx, hY] = S([[sx, 34]])[0];
  layer(p, (q) => { q.P([[29.4, 30], [28.2, 33.4], [hx - 2.6, hY + 2.4], [hx - 1.6, hY - 1.6]], RB); q.P([[hx - 3.4, hY - 1.4], [hx - 1.4, hY - 2], [hx - 1, hY + 2.4], [hx - 3.2, hY + 3]], TR); lit(q, 0.78, (m) => m.L(28.6, 33.4, hx - 3, hY + 2.2, WHITE, 0.5), [RB]); lit(q, 1.25, (m) => m.L(29.8, 30.4, hx - 3, hY - 1.2, WHITE, 0.5), [RB]); });
  layer(p, (q) => { q.E(hx, hY, 2.1, 2.1, SK); round(q, hx, hY, 2.1, 2.1, SK); q.L(hx - 1.4, hY - 0.6, hx + 1.6, hY - 0.6, SKD, 0.5); q.L(hx - 1.4, hY + 0.7, hx + 1.6, hY + 0.7, SKD, 0.5); });
  fin(p);
  if (dizzy) {
    arc(p, X + 2, 9.6, 9, Math.PI * 1.02, Math.PI * 1.98, '#bfa8ff', 0.5, 2.6);
    star(p, X - 6.4, 8.6, 2.2, 0.9, GD); star(p, X + 2.4, 5.6, 2.6, 1.1, GDL); star(p, X + 10.6, 8.8, 2.2, 0.9, GD);
  }
  if (shout) { [[4.6, 13.4, 2.6, 11.6], [5.6, 20.6, 3, 21], [15.4, 13, 16.6, 10.8], [9.6, 12.2, 9, 9.6]].forEach(([x0, y0, x1, y1]) => p.L(x0, y0, x1, y1, WHITE, 0.5)); }
  return p;
}

// ================================================================ Time Terry
const TE = '#1f9390', TEL = '#52d0c2', TED = '#146670', TEK = '#0c4350';
const PU = '#7a3fc0', PUL = '#ac7cf0', PUD = '#52278c';
const FACE = '#f4d2aa', FACED = '#d8a67c', CREAM = '#fff4dc';
const MUS = '#f08a2a', MUSD = '#b8581a';

/** A tiny clock face (ha, ma: where the two hands point). */
function clockface(p, cx, cy, r, ha, ma, rimc = GDD) {
  p.E(cx, cy, r + 0.5, r + 0.5, rimc); p.E(cx, cy, r, r, CREAM);
  p.L(cx, cy, cx + Math.cos(ma) * r * 0.8, cy + Math.sin(ma) * r * 0.8, '#c2302a', 0.5);
  p.L(cx, cy, cx + Math.cos(ha) * r * 0.5, cy + Math.sin(ha) * r * 0.5, INK, 0.5);
  return p;
}

/** TIME TERRY, the time wizard. 0-3 idle (sand runs, robe sways), 4-5 casting. */
function terry(f) {
  const p = new HPX(32, 48), cast = f >= 4, k = f % 4;
  const X = 13, s = cast ? (f === 4 ? 1.2 : 1.8) : [0, 0.5, 0, -0.5][f];
  const lift = cast ? 1.5 : 0, SX = cast ? 24 : 24.5, hc = SX + 0.25, hy = 8.2 - lift;
  const SAND = cast ? '#fffbe0' : '#ffcf5a', GLS = cast ? '#e8fbff' : '#bfe6ff';
  // staff with the hourglass on top
  layer(p, (q) => { q.R(SX - 0.5, 13 - lift, 1.5, 34, WS); q.R(SX - 0.5, 13 - lift, 0.5, 34, WL); q.R(SX - 1, 19.5 - lift, 2.5, 1, GD); q.R(SX - 1, 45.5 - lift, 2.5, 1.5, GDD); });
  layer(p, (q) => {
    q.R(hc - 3.75, hy - 5.6, 7.5, 1.4, GD); q.R(hc - 3.75, hy + 4.2, 7.5, 1.4, GD); q.R(hc - 3.75, hy - 5.6, 7.5, 0.5, GDL); q.R(hc - 3.75, hy + 5.1, 7.5, 0.5, GDD);
    q.R(hc - 3.25, hy - 4.2, 0.75, 8.4, GDD); q.R(hc + 2.5, hy - 4.2, 0.75, 8.4, GDD);
    q.P([[hc - 2.4, hy - 4.2], [hc + 2.4, hy - 4.2], [hc + 0.4, hy], [hc - 0.4, hy]], GLS); q.P([[hc - 0.4, hy], [hc + 0.4, hy], [hc + 2.4, hy + 4.2], [hc - 2.4, hy + 4.2]], GLS);
    inside(q, [GLS], (m) => { m.R(hc - 3, hy - 2.8 + (k % 2) * 0.5, 6, 3, SAND); m.P([[hc - 2.6, hy + 4.4], [hc, hy + 2 - (k % 2) * 0.5], [hc + 2.6, hy + 4.4]], SAND); });
    for (let i = 0; i < 5; i++) if ((i + k) % 2 === 0) q.R(hc - 0.25, hy + i * 0.5, 0.5, 0.5, SAND);
    q.L(hc - 1.8, hy - 3.8, hc - 1, hy - 2.2, WHITE, 0.5); q.L(hc - 1.6, hy + 2.6, hc - 2, hy + 3.6, WHITE, 0.5);
  });
  // shoes with curly toes
  layer(p, (q) => {
    q.P([[X - 4.5, 45.2], [X - 0.5, 45.2], [X - 0.5, 46.8], [X - 4.5, 46.8]], '#2a2040'); q.P([[X + 0.5, 45.2], [X + 5, 45.2], [X + 7.6, 44.4], [X + 7.4, 46.8], [X + 0.5, 46.8]], '#2a2040');
    q.E(X + 7.8, 44, 0.8, 0.8, GD); q.R(X + 1, 45.2, 4, 0.5, '#4a3a70');
  });
  // back arm
  if (cast) {
    layer(p, (q) => { q.P([[X - 4.6, 23], [X - 2.4, 25], [X - 6.8, 17.8], [X - 8.8, 16.6]], TE); q.P([[X - 9.2, 17], [X - 6.6, 18.2], [X - 6, 16.8], [X - 8.6, 15.6]], PU); lit(q, 1.25, (m) => m.L(X - 4.6, 23.4, X - 8.4, 17.2, WHITE, 0.5), [TE]); });
    layer(p, (q) => { q.E(X - 8.4, 14.4, 1.5, 1.5, FACE); q.L(X - 9.4, 13.4, X - 10, 12.2, FACE, 0.5); q.L(X - 8.4, 13, X - 8.4, 11.6, FACE, 0.5); q.L(X - 7.4, 13.4, X - 6.8, 12.2, FACE, 0.5); });
  } else {
    const swing = [0, 0.6, 0, -0.6][k];
    layer(p, (q) => { q.P([[X - 4.4, 22.8], [X - 2.6, 24.2], [X - 5, 31.6], [X - 7.4, 30.8]], TE); q.P([[X - 7.6, 30.4], [X - 4.8, 31.4], [X - 5.2, 32.8], [X - 7.8, 31.8]], PU); lit(q, 1.25, (m) => m.L(X - 4.6, 23.4, X - 7, 30.6, WHITE, 0.5), [TE]); });
    p.L(X - 6.6, 33, X - 6.6 + swing, 36, GD, 0.5);
    layer(p, (q) => { clockface(q, X - 6.6 + swing * 1.3, 37.6, 1.3, -2.2, -0.4, GD); q.R(X - 7 + swing * 1.3, 35.4, 1, 0.8, GD); });
    layer(p, (q) => q.E(X - 6.5, 32.8, 1.3, 1.3, FACE));
  }
  // long coat, open down the front over a purple robe, with little clocks all over it
  layer(p, (q) => {
    const hl = X - 6.4 - s, hr = X + 7 + s;
    q.P([[X - 3.8, 22.4], [X + 4.4, 22.4], [hr, 45.6], [hl, 45.6]], TE);
    lit(q, 0.76, (m) => m.P([[X + 2.8, 22], [X + 4.6, 22], [hr + 0.5, 46], [hr - 3, 46]], WHITE), [TE]);
    lit(q, 1.28, (m) => m.P([[X - 4, 22], [X - 2.8, 22], [hl + 1.8, 46], [hl - 0.5, 46]], WHITE), [TE]);
    onto(q, (m) => { m.R(0, 43.2, 32, 1.2, GD); m.R(0, 44.4, 32, 0.5, GDD); });
    q.P([[X - 0.9, 23.4], [X + 1.5, 23.4], [X + 3.2 + s * 0.4, 45.6], [X - 2.6 - s * 0.4, 45.6]], PU);
    lit(q, 0.78, (m) => m.P([[X + 0.6, 23.4], [X + 1.5, 23.4], [X + 3.2 + s * 0.4, 45.6], [X + 1.4, 45.6]], WHITE), [PU]);
    q.L(X - 0.9, 23.4, X - 2.6 - s * 0.4, 45.6, TEL, 0.5); q.L(X + 1.5, 23.4, X + 3.2 + s * 0.4, 45.6, TEK, 0.5);
    [27.4, 31.4, 35.4, 39.4].forEach((y) => { q.R(X, y, 1, 1, GD); q.D(X, y, GDL); });
    [[X - 2.9, 27.8, -1, 1.2], [X - 4 - s * 0.3, 34.2, 2.4, -1.6], [X - 4.3 - s * 0.6, 40.2, 0.4, 3.2], [X + 4.3, 30.6, -2.6, 0.2], [X + 5.3 + s * 0.5, 38.6, 1.4, -2]].forEach(([x, y, ha, ma]) => clockface(q, x, y, 1, ha, ma, TEK));
  });
  // front arm, holding the staff
  if (cast) {
    layer(p, (q) => { q.P([[X + 3, 23.4], [X + 5, 25.4], [SX - 0.2, 20.6], [SX - 1.8, 17.6]], TE); q.P([[SX - 2.6, 19], [SX - 0.4, 22], [SX + 0.8, 20.6], [SX - 1.4, 17.6]], PU); lit(q, 0.78, (m) => m.L(X + 5, 25, SX - 0.6, 21, WHITE, 0.5), [TE]); });
    layer(p, (q) => q.E(hc, 18.8, 1.6, 1.6, FACE));
  } else {
    layer(p, (q) => { q.P([[X + 3.4, 22.6], [X + 5, 22.8], [SX - 0.6, 25.8], [SX - 0.8, 28.8], [X + 3.2, 26.4]], TE); q.P([[SX - 2.6, 25], [SX - 0.6, 25.8], [SX - 0.8, 28.8], [SX - 2.8, 28]], PU); lit(q, 0.78, (m) => m.L(X + 3.6, 26.2, SX - 2.8, 27.8, WHITE, 0.5), [TE]); });
    layer(p, (q) => q.E(hc, 27.2, 1.6, 1.6, FACE));
  }
  // collar
  layer(p, (q) => { q.P([[X - 4.2, 23.6], [X - 1.8, 20.4], [X + 0.3, 24]], PU); q.P([[X + 4.8, 23.6], [X + 2.6, 20.4], [X + 0.3, 24]], PUD); q.L(X - 4, 23.4, X - 1.8, 20.6, PUL, 0.5); });
  // head
  layer(p, (q) => {
    q.E(X + 0.5, 18.2, 3.7, 4, FACE); q.E(X - 3.1, 18.6, 0.9, 1.2, FACE);
    q.P([[X + 2.8, 17.6], [X + 6, 19.4], [X + 2.8, 20]], FACE);
    round(q, X + 0.5, 18.2, 3.7, 4, FACE, 0.86, 1.2); lit(q, 0.84, (m) => m.P([[X + 2.8, 19], [X + 6, 19.4], [X + 2.8, 20]], WHITE));
  });
  p.R(X - 1.4, 17.2, 1, 1, INK); p.L(X - 2.6, cast ? 15.2 : 15.8, X - 0.4, cast ? 15.4 : 16.2, MUSD, 0.5);
  clockface(p, X + 2.3, 17, 1.1, -2.4, 0.2, GD);
  [[X + 3.6, 18.2], [X + 4.4, 19.6], [X + 4.4, 21], [X + 3.8, 22.2]].forEach(([x, y]) => p.D(x, y, GD));
  if (cast) { p.R(X - 0.6, 21, 3, 1, INK); p.R(X - 0.4, 21, 2.6, 0.5, WHITE); }
  // curly moustache and a pointed little beard
  layer(p, (q) => {
    tube(q, [X + 1.4, 20.2], [X - 2, 21.6], [X - 4.4, 19.6], 0.7, 0.3, MUS); q.L(X - 4.4, 19.6, X - 4.8, 18.2, MUS, 0.5);
    tube(q, [X + 1.4, 20.2], [X + 5, 21.8], [X + 7.2, 19.8], 0.7, 0.3, MUS); q.L(X + 7.2, 19.8, X + 7.6, 18.4, MUS, 0.5);
    q.P([[X - 0.2, 22.2], [X + 1.8, 22.2], [X + 0.8, 24.4]], MUS);
    lit(q, 0.78, (m) => m.R(0, 21, 32, 4, WHITE));
  });
  // the hat: a little clock tower
  layer(p, (q) => {
    q.P([[X - 3.4, 13.4], [X + 4.4, 13.4], [X + 3.8, 5.6], [X - 2.8, 5.6]], PU);
    lit(q, 0.76, (m) => m.R(X + 2.4, 5, 3, 9, WHITE), [PU]); lit(q, 1.25, (m) => m.R(X - 3.5, 5, 1.4, 9, WHITE), [PU]);
    q.R(X - 3.4, 12, 7.8, 1.4, GD); q.R(X - 3.4, 12, 7.8, 0.5, GDL); q.R(X + 3, 12.5, 1.4, 0.9, GDD);
    q.R(X - 5.4, 13.4, 12, 1.5, PUD); q.R(X - 5.4, 13.4, 12, 0.5, PU);
    q.P([[X - 4.6, 5.8], [X + 0.5, 1.4], [X + 5.6, 5.8]], TE);
    lit(q, 1.3, (m) => m.P([[X - 4.6, 5.8], [X + 0.5, 1.4], [X - 0.4, 5.8]], WHITE), [TE]); lit(q, 0.78, (m) => m.P([[X + 2.4, 5.8], [X + 0.5, 1.4], [X + 5.6, 5.8]], WHITE), [TE]);
    q.R(X - 4.6, 5.3, 10.2, 0.5, TEK);
    clockface(q, X + 0.5, 8.9, 2.1, -0.9, -Math.PI / 2 + k * 0.5, GD);
    q.E(X + 0.5, 1.5, 0.9, 0.9, GD);
  });
  fin(p);
  if (cast) {
    // the hourglass blazes
    const R = f === 4 ? 6 : 7;
    behind(p, (q) => { q.R(hc - 3.75, hy - 5.6, 7.5, 11.2, WHITE); ol(q, '#fff7c0', f === 4 ? 2 : 3); ol(q, '#ffe98a', 1); ol(q, '#8feaff', f === 4 ? 1 : 2); });
    for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + (f === 5 ? TAU / 16 : 0), r0 = R + 0.5, r1 = R + (i % 2 ? 1.5 : 2.5); behind(p, (q) => q.L(hc + Math.cos(a) * r0 * 0.8, hy + Math.sin(a) * r0, hc + Math.cos(a) * r1 * 0.8, hy + Math.sin(a) * r1, i % 2 ? '#8feaff' : '#fff7c0', 0.5)); }
    glint(p, X - 9 + (f === 5 ? 1 : 0), 9.6 + (f === 5 ? -1 : 0), 1.5, '#8feaff'); p.D(X - 11, 14, WHITE); p.D(X - 6, 10.5 + (f === 5 ? 1 : 0), '#fff3a0'); glint(p, hc + (f === 5 ? -1 : 1), hy, 1, WHITE);
  }
  return p;
}

// ================================================================ donuts and the hall of glass cases
const DOUGH = '#e9aa50', DOUGHD = '#b9752a', DOUGHK = '#5c3410';
const RAINBOW = ['#ff4d4d', '#ff9a2e', '#ffe14d', '#4fd35a', '#3f8cff', '#a05cff'];
const ICING = ['#ff8a1c', '#2f6fe8', '#bfe9ff', '#3fcf4a', '#ff4d4d', '#8a3fe0', '#a4dcff', '#ffe14d', '#6e3f1e', '#ff8ac0', '#ff8ac0'];
/** Where sprinkle number i of n sits on the ring. */
const ringAt = (cx, cy, i, n, a0 = 0.4) => { const a = a0 + (i * TAU) / n; return [cx + Math.cos(a) * 4.2, cy - 0.7 + Math.sin(a) * 3.3]; };

/** One donut, seen from the front and a little from above. kind: 0-8 the heroes in order, 9 plain pink, 10 pink with a bite. */
function donut(kind) {
  const p = new HPX(16, 16), cx = 8, cy = 7.8, IC = ICING[kind];
  // dough
  p.E(cx, cy + 0.7, 6.8, 6, DOUGH);
  lit(p, 0.8, (m) => { m.E(cx, cy + 0.7, 6.8, 6, WHITE); m.E(cx, cy - 0.5, 6.8, 5.7, null); }, [DOUGH]);
  lit(p, 1.25, (m) => { m.E(cx, cy + 0.7, 6.8, 6, WHITE); m.E(cx + 0.9, cy + 1.5, 6.8, 6, null); }, [DOUGH]);
  // icing with drips
  const ice = (m, c) => { m.E(cx, cy - 0.5, 6.2, 5.1, c); [[-4.2, 3.2, 1.2, 1.4], [-1.2, 4.5, 1.3, 1.3], [2.2, 4.3, 1.1, 1.5], [4.6, 2.7, 1, 1.2]].forEach(([dx, dy, rx, ry]) => m.E(cx + dx, cy + dy, rx, ry, c)); };
  onto(p, (m) => ice(m, IC));
  if (kind === 4) recolor(p, (x, y, c) => (c === IC ? RAINBOW[Math.floor((x + y * 0.6 + 40) / 4.2) % 6] : undefined));
  const tones = kind === 4 ? RAINBOW.slice() : [IC];
  lit(p, 0.84, (m) => { ice(m, WHITE); m.E(cx - 0.7, cy - 1.3, 6.2, 5.1, null); }, tones);
  lit(p, 1.22, (m) => { m.E(cx, cy - 0.5, 6.2, 5.1, WHITE); m.E(cx + 0.9, cy + 0.5, 6.2, 5.1, null); }, tones);
  // the hole
  p.E(cx, cy - 0.8, 2.3, 1.7, DOUGHD); p.E(cx, cy - 1.2, 1.9, 1.2, DOUGHK); p.R(cx - 1.5, cy + 0.2, 3, 0.5, DOUGH);
  // sprinkles
  const at = (i, n, a0) => ringAt(cx, cy, i, n, a0);
  if (kind === 0) { // little flames
    for (let i = 0; i < 6; i++) { const [x, y] = at(i, 6, 0.2); layer(p, (q) => { q.P([[x - 1, y + 0.6], [x, y - 1.8], [x + 1, y + 0.6]], '#e8301c'); q.E(x, y + 0.5, 1, 0.9, '#e8301c'); q.E(x, y + 0.7, 0.5, 0.6, '#ffe14d'); }, 0); }
  } else if (kind === 1) { // water drops
    for (let i = 0; i < 6; i++) { const [x, y] = at(i, 6, 0.2); p.P([[x - 0.9, y + 0.4], [x, y - 1.6], [x + 0.9, y + 0.4]], '#aee8ff'); p.E(x, y + 0.5, 0.9, 0.9, '#aee8ff'); p.D(x - 0.5, y + 0.2, WHITE); }
  } else if (kind === 2) { // lightning bolts
    for (let i = 0; i < 4; i++) { const [x, y] = at(i, 4, 0.55), k = 1.25; layer(p, (q) => { q.P([[x + 0.8 * k, y - 1.8 * k], [x - 1.2 * k, y + 0.3 * k], [x - 0.1 * k, y + 0.3 * k], [x - 0.8 * k, y + 1.8 * k], [x + 1.2 * k, y - 0.3 * k], [x + 0.1 * k, y - 0.3 * k]], '#ffd23f'); q.L(x + 0.6 * k, y - 1.4 * k, x - 0.7 * k, y, '#fffbd0', 0.5); }, 1, '#e08a14'); }
    p.D(cx - 0.5, cy + 3, '#ffd23f'); p.D(cx + 0.5, cy - 4.2, '#ffd23f');
  } else if (kind === 3) { // leaves and one pink flower
    for (let i = 0; i < 6; i++) {
      const [x, y] = at(i, 6, 0.2), a = 0.4 + (i * TAU) / 6 + 1.2, dx = Math.cos(a) * 1.8, dy = Math.sin(a) * 1.5;
      if (i === 4) continue;
      lens(p, [x - dx, y - dy], [x + dx, y + dy], [x - dy * 0.8, y + dx * 0.8], [x + dy * 0.8, y - dx * 0.8], i % 2 ? '#177a30' : '#c6f58a'); p.L(x - dx, y - dy, x + dx, y + dy, i % 2 ? '#3fae4a' : '#6fce5a', 0.5);
    }
    const [fx, fy] = at(4, 6, 0.2);
    for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5 - 1.57; p.E(fx + Math.cos(a) * 1.1, fy + Math.sin(a) * 1.1, 0.8, 0.8, '#ff7ab8'); }
    p.E(fx, fy, 0.6, 0.6, '#ffe14d'); p.D(fx - 1.5, fy - 1.5, '#ffc0dc');
  } else if (kind === 5) { // a white swirl and a red stripe
    onto(p, (m) => { m.L(cx - 7, cy + 0.2, cx + 7, cy - 3.4, '#e02a2a', 1); m.L(cx - 7, cy + 1.2, cx + 7, cy - 2.4, '#e02a2a', 1); });
    p.E(cx, cy - 0.8, 2.3, 1.7, DOUGHD); p.E(cx, cy - 1.2, 1.9, 1.2, DOUGHK); p.R(cx - 1.5, cy + 0.2, 3, 0.5, DOUGH);
    onto(p, (m) => { arc(m, cx, cy - 0.6, 4.3, -0.5, Math.PI * 1.45, WHITE, 1, 3.3); arc(m, cx - 2.6, cy - 2.6, 1.3, Math.PI * 0.6, Math.PI * 2.2, WHITE, 0.5, 1); });
  } else if (kind === 6) { // snowflakes
    for (let i = 0; i < 5; i++) {
      const [x, y] = at(i, 5, 0.5);
      layer(p, (q) => { for (let j = 0; j < 3; j++) { const a = (j * Math.PI) / 3 + 0.3; q.L(x - Math.cos(a) * 1.5, y - Math.sin(a) * 1.5, x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5, WHITE, 0.5); } }, 1, '#4a9ee0');
    }
  } else if (kind === 7) { // white star sparkles
    for (let i = 0; i < 5; i++) { const [x, y] = at(i, 5, 0.9); layer(p, (q) => star(q, x, y, 1.9, 0.7, WHITE, i * 0.5, 4), 1, '#e89a1c'); }
    p.D(cx - 5, cy + 0.5, WHITE); p.D(cx + 5.5, cy - 1, WHITE);
  } else if (kind === 8) { // grey rock candy
    for (let i = 0; i < 6; i++) {
      const [x, y] = at(i, 6, 0.3), w = i % 2 ? 1.5 : 1.2;
      layer(p, (q) => { q.P([[x - w, y + 0.4], [x - w * 0.4, y - 1.2], [x + w * 0.7, y - 0.9], [x + w, y + 0.6], [x, y + 1.2]], '#aeb4c2'); q.P([[x - w * 0.4, y - 1.2], [x + w * 0.7, y - 0.9], [x + 0.1, y - 0.1], [x - w * 0.7, y]], '#eef2f8'); q.P([[x + w * 0.7, y - 0.9], [x + w, y + 0.6], [x, y + 1.2], [x + 0.1, y - 0.1]], '#787e90'); }, 1, '#2e1808');
    }
  } else if (kind >= 9) { // rainbow sprinkles
    for (let i = 0; i < 12; i++) {
      const [x0, y0] = at(i, 12, 0.1), k = i % 2 ? 0.75 : 1.2, x = cx + (x0 - cx) * k * (i % 2 ? 1.25 : 0.9), y = cy - 0.7 + (y0 - cy + 0.7) * k * (i % 2 ? 1.25 : 0.9), a = i * 2.3;
      onto(p, (m) => m.L(x - Math.cos(a) * 0.8, y - Math.sin(a) * 0.8, x + Math.cos(a) * 0.8, y + Math.sin(a) * 0.8, [WHITE, '#3f8cff', '#ffe14d', '#4fd35a', '#a05cff', '#ff4d4d'][i % 6], 1));
    }
    p.E(cx, cy - 0.8, 2.3, 1.7, DOUGHD); p.E(cx, cy - 1.2, 1.9, 1.2, DOUGHK); p.R(cx - 1.5, cy + 0.2, 3, 0.5, DOUGH);
  }
  // glossy highlight
  onto(p, (m) => { arc(m, cx, cy - 0.5, 4.9, Math.PI * 1.08, Math.PI * 1.4, WHITE, 0.5, 4); m.D(cx - 1.5, cy - 4.4, WHITE); });
  if (kind === 10) { // somebody took a bite
    const bite = [[cx + 5, cy - 4.4, 3], [cx + 7, cy - 0.8, 2.6], [cx + 1.6, cy - 6.6, 2.3]];
    onto(p, (m) => bite.forEach(([x, y, r]) => m.E(x, y, r + 1, r + 1, '#ffe2a8')));
    onto(p, (m) => bite.forEach(([x, y, r]) => m.E(x, y, r + 0.5, r + 0.5, '#f4c070')));
    bite.forEach(([x, y, r]) => p.E(x, y, r, r, null));
  }
  return fin(p);
}

/** Crumbs and broken bits of donut, for when donuts go flying. */
function donutbit(f) {
  const p = new HPX(8, 8);
  const chunk = (ic, a0) => {
    const pts = [];
    for (let i = 0; i <= 6; i++) { const a = a0 + (i / 6) * 1.7; pts.push([4 + Math.cos(a) * 4.2, 4.6 + Math.sin(a) * 4]); }
    for (let i = 6; i >= 0; i--) { const a = a0 + (i / 6) * 1.7; pts.push([4 + Math.cos(a) * 1.5, 4.6 + Math.sin(a) * 1.4]); }
    p.P(pts, DOUGH);
    onto(p, (m) => { for (let i = 0; i <= 12; i++) { const a = a0 + (i / 12) * 1.7; m.E(4 + Math.cos(a) * 3, 3.9 + Math.sin(a) * 2.8, 1.5, 1.2, ic); } });
    lit(p, 1.3, (m) => { for (let i = 0; i <= 12; i++) { const a = a0 + (i / 12) * 1.7; m.E(4 + Math.cos(a) * 3.3, 3.4 + Math.sin(a) * 3, 0.6, 0.5, WHITE); } }, [ic]);
    lit(p, 0.8, (m) => m.R(0, 6, 8, 2, WHITE), [DOUGH]);
  };
  if (f === 0) { chunk('#ff8a1c', 3.4); p.D(3, 2.5, '#ffe14d'); }
  else if (f === 1) { chunk('#2f6fe8', 0.2); p.D(5.5, 5, '#aee8ff'); }
  else if (f === 2) { chunk('#ff8ac0', 1.8); p.D(3, 6, WHITE); p.D(4.5, 6.5, '#3f8cff'); }
  else if (f === 3) { [[2, 2.4, 1.2], [5.4, 3.4, 1.5], [3.2, 5.6, 1], [6, 6.2, 0.7]].forEach(([x, y, r]) => { p.E(x, y, r, r, DOUGH); p.D(x - 0.5, y - 0.5, '#f8d48a'); }); p.E(5.4, 3, 1, 0.7, '#3fcf4a'); }
  else if (f === 4) { chunk('#8a3fe0', 4.6); p.D(5, 2, WHITE); }
  else { [[2.4, 5, 1.4], [5.6, 2.6, 1.1], [5.6, 5.8, 0.8]].forEach(([x, y, r]) => { p.E(x, y, r, r, DOUGH); p.D(x - 0.5, y - 0.5, '#f8d48a'); }); p.E(2.4, 4.6, 1.2, 0.8, '#6e3f1e'); p.D(4, 2, '#ffe14d'); p.D(3.5, 7, '#ff4d4d'); }
  return fin(centre(p), 1);
}

/** A glass case on a stone pedestal, holding one hero's donut on a cushion. */
function donutcase(kind) {
  const p = new HPX(24, 44);
  // pedestal
  layer(p, (q) => {
    q.R(4.5, 33, 15, 8.5, DS); q.R(2.5, 30.5, 19, 2.5, DSL); q.R(2.5, 40.5, 19, 2.5, DSL);
    q.R(2.5, 30.5, 19, 0.5, DSH); q.R(2.5, 32.5, 19, 0.5, DS); q.R(2.5, 40.5, 19, 0.5, DSH); q.R(2.5, 42.5, 19, 0.5, DSD);
    tone(q, 16.5, 33, 3, 8.5, 0.78, [DS]); tone(q, 4.5, 33, 1.5, 8.5, 1.25, [DS]); tone(q, 18.5, 30.5, 3, 2, 0.84, [DSL]); tone(q, 18.5, 41, 3, 1.5, 0.84, [DSL]);
    q.R(4.5, 33, 15, 0.5, DSD); q.L(6.5, 38.8, 8, 40, DSD, 0.5); q.L(15.6, 34.4, 16.8, 35.6, DSD, 0.5);
  });
  // brass name plate
  layer(p, (q) => { q.R(7.5, 34.6, 9, 3.6, GDD); q.R(7.5, 34.6, 9, 0.5, GD); q.R(7.5, 34.6, 0.5, 3.6, GD); q.R(8.6, 35.8, 4.6, 0.5, GDK); q.R(8.6, 36.8, 6.6, 0.5, GDK); q.D(15.5, 35, GDL); q.D(8, 37.5, GDK); });
  // the glass: a dark blue inside so the donut shows up anywhere
  const glass = (m, c, g = 0) => { rrect(m, 3.5 + g, 3 + g, 17 - 2 * g, 27.5 - g, 5 - g, c); };
  layer(p, (q) => {
    glass(q, '#cfeeff'); glass(q, '#27305c', 0.5);
    inside(q, ['#27305c'], (m) => { m.R(0, 3, 24, 9, '#303c72'); m.R(0, 3, 24, 4, '#3a4a88'); m.R(0, 26, 24, 5, '#1f2649'); });
    q.R(3.5, 29.5, 17, 1, '#9cc4e4');
  });
  // cushion
  layer(p, (q) => { rrect(q, 6, 26, 12, 3.8, 1.6, '#c2304e'); q.R(7.5, 26, 9, 0.5, '#ff7a90'); tone(q, 6, 28.4, 12, 1.4, 0.76, ['#c2304e']); q.E(6.2, 28.2, 0.8, 0.8, GD); q.E(17.8, 28.2, 0.8, 0.8, GD); });
  // the donut
  p.stamp(donut(kind), 8, 22);
  // reflections drawn over it
  const shine = (x0, y0, x1, y1, c) => { for (let t = 0; t <= 1; t += 0.02) { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; if ((Math.round(x * 2) + Math.round(y * 2)) % 2 === 0 || t < 0.3) p.D(x, y, c); } };
  shine(5, 14, 10, 4.5, WHITE); shine(5, 16.5, 11.6, 4.5, '#cfeeff'); shine(13.6, 28.5, 19.4, 17.5, '#9cc4e4');
  p.R(18.5, 7, 0.5, 5, '#9cc4e4'); p.R(4.5, 20, 0.5, 6, '#6f8fc0');
  // brass cap
  layer(p, (q) => { q.R(10, 1.6, 4, 1.6, GD); q.R(11, 0.8, 2, 1, GDL); q.R(13, 2, 1, 1.2, GDD); });
  return fin(p);
}

function booktable() {
  const p = new HPX(24, 24);
  // table
  [4, 18].forEach((x) => layer(p, (q) => { q.R(x, 15, 2, 8, WD); q.R(x, 15, 0.5, 8, WL); q.R(x + 1.5, 15, 0.5, 8, WS); }));
  layer(p, (q) => { q.R(5.5, 18.5, 13, 1.5, WS); q.R(5.5, 18.5, 13, 0.5, WD); }, 0);
  layer(p, (q) => { q.R(1.5, 12.6, 21, 2.6, WL); q.R(1.5, 12.6, 21, 0.8, WH); q.R(1.5, 14.6, 21, 0.6, WS); speck(q, 3, 14, 2, 13.4, 20, 1, WD, [WL]); });
  // the big open book
  layer(p, (q) => { q.P([[3.2, 12.4], [12, 13.2], [20.8, 12.4], [20.8, 6.4], [12, 8.2], [3.2, 6.4]], '#8a2a5a'); q.R(11.5, 8, 1, 5.2, '#5a1a3c'); });
  layer(p, (q) => {
    q.P([[4, 11.4], [11.8, 12.4], [11.8, 7.8], [4, 5.6]], CREAM); q.P([[20, 11.4], [12.2, 12.4], [12.2, 7.8], [20, 5.6]], CREAM);
    lit(q, 0.86, (m) => { m.P([[9.6, 12.2], [11.8, 12.4], [11.8, 7.8], [9.6, 7.2]], WHITE); m.P([[12.2, 12.4], [14, 12.2], [14, 7.3], [12.2, 7.8]], WHITE); }, [CREAM]);
    q.P([[4, 11.4], [11.8, 12.4], [11.8, 11.8], [4, 10.8]], '#d8c8a8'); q.P([[20, 11.4], [12.2, 12.4], [12.2, 11.8], [20, 10.8]], '#d8c8a8');
  }, 1, '#5a1a3c');
  // writing, and a picture of a donut
  for (let i = 0; i < 4; i++) { p.L(5, 7.2 + i * 1, 9.4, 8.4 + i * 1, '#8a84a0', 0.5); }
  p.L(14.6, 8.6, 19, 7.4, '#8a84a0', 0.5); p.L(14.6, 9.6, 17, 9, '#8a84a0', 0.5);
  p.E(17.4, 9.9, 1.5, 1.2, '#ff8ac0'); p.R(17, 9.6, 1, 0.5, CREAM);
  // ribbon bookmark
  layer(p, (q) => { q.R(12.6, 12.6, 1.2, 4, '#e0304a'); q.P([[12.6, 16.6], [13.8, 16.6], [13.8, 18], [13.2, 17.2], [12.6, 18]], '#e0304a'); q.R(12.6, 12.6, 0.5, 4, '#ff8a90'); }, 0);
  fin(p);
  glint(p, 20.5, 4, 1, GDL); p.D(3, 4.5, GDL);
  return p;
}

/** The donut delivery. 0 closed, 1 open and full, 2 open and empty. */
function donutbox(f) {
  const p = new HPX(32, 24);
  const PK = '#ff9ac8', PKL = '#ffc8e2', PKD = '#e0649c', PKK = '#b03c74', RIB = '#e0304a', RIBL = '#ff8a90';
  if (f > 0) {
    // lid flipped up at the back
    layer(p, (q) => { q.P([[3.5, 10.5], [28.5, 10.5], [26.5, 1.5], [5.5, 1.5]], PKL); q.P([[3.5, 10.5], [28.5, 10.5], [28.2, 9], [3.8, 9]], PK); q.R(14.75, 1.5, 2.5, 9, RIBL); q.L(6.5, 2.5, 9, 2.5, WHITE, 0.5); });
    // inside of the box
    p.R(3.5, 10, 25, 3, PKK);
    if (f === 1) {
      [[7, '#ff8a1c'], [12.4, '#bfe9ff'], [17.8, '#3fcf4a'], [23.2, '#8a3fe0']].forEach(([x, c], i) => {
        layer(p, (q) => { q.E(x + 1, 10.4, 3.2, 3.4, DOUGH); onto(q, (m) => { m.E(x + 1, 9.6, 3.2, 2.9, c); m.E(x - 0.6, 12, 0.8, 1, c); m.E(x + 2.4, 12.2, 0.8, 0.9, c); }); q.E(x + 1, 9.4, 1, 0.9, DOUGHK); lit(q, 1.4, (m) => arc(m, x + 1, 9.6, 2.4, Math.PI * 1.1, Math.PI * 1.5, WHITE, 0.5, 2.1), [c]); q.D(x + 2.5, 8.5 + (i % 2), i % 2 ? '#ffe14d' : WHITE); });
      });
    } else {
      p.R(3.5, 10, 25, 4.5, PKK); p.R(3.5, 10, 25, 1.2, PKD);
      [[7, 12.6, 0.9], [11.5, 13, 0.6], [18, 12.4, 1.1], [23.5, 13, 0.7], [14.5, 12.8, 0.6], [21, 12.2, 0.5]].forEach(([x, y, r]) => { p.E(x, y, r, r * 0.8, DOUGH); p.D(x - 0.5, y - 0.5, '#f8d48a'); });
      p.R(9.5, 12.4, 1, 0.5, '#ffe14d'); p.R(16, 13.2, 1, 0.5, '#8fd8ff'); p.R(25, 12.2, 0.5, 1, WHITE);
    }
  }
  // the box
  layer(p, (q) => {
    q.R(3.5, f === 2 ? 14 : f ? 12 : 9, 25, f === 2 ? 8.5 : f ? 10.5 : 13.5, PK);
    tone(q, 24.5, 8, 4, 15, 0.84, [PK]); tone(q, 3.5, 8, 1.5, 15, 1.3, [PK]); tone(q, 3.5, 20.5, 25, 2, 0.84, [PK, lighten(PK, 0.84), lighten(PK, 1.3)]);
    if (!f) { q.R(2.5, 8, 27, 3, PKL); q.R(2.5, 10.5, 27, 0.5, PKD); q.R(2.5, 8, 27, 0.5, WHITE); }
    else q.R(3.5, f === 2 ? 14 : 12, 25, 0.8, PKL);
    // a round label with a donut on it
    q.E(9.5, 17, 3.4, 3.4, WHITE); q.E(9.5, 17, 2.3, 2.3, '#ff6aa8'); q.E(9.5, 17, 0.8, 0.8, WHITE); q.D(8, 16, '#ffe14d'); q.D(10.5, 18, '#8fd8ff'); q.D(10.5, 15.5, '#ffe14d');
    for (let x = 20; x < 27; x += 2) q.R(x, 18, 1, 1, PKL);
    if (!f) { q.R(14.75, 8, 2.5, 14.5, RIB); q.R(14.75, 8, 0.5, 14.5, RIBL); q.R(3.5, 14.2, 25, 2, RIB); q.R(3.5, 14.2, 25, 0.5, RIBL); q.E(9.5, 17, 3.4, 3.4, WHITE); q.E(9.5, 17, 2.3, 2.3, '#ff6aa8'); q.E(9.5, 17, 0.8, 0.8, WHITE); }
  });
  if (!f) {
    // the bow
    layer(p, (q) => { q.P([[16, 7.6], [10.4, 3], [9.6, 8]], RIB); q.P([[16, 7.6], [21.6, 3], [22.4, 8]], RIB); q.P([[15, 8], [13, 12], [15.4, 11]], RIB); q.P([[17, 8], [19.4, 12], [17, 11]], RIB); lit(q, 1.4, (m) => { m.L(11, 4, 14.6, 7, WHITE, 0.5); m.L(21, 4, 17.6, 6.6, WHITE, 0.5); }, [RIB]); lit(q, 0.76, (m) => { m.P([[16, 7.6], [9.6, 8], [10, 6.6]], WHITE); m.P([[16, 7.6], [22.4, 8], [22, 6.6]], WHITE); }, [RIB]); });
    layer(p, (q) => { q.E(16, 7.6, 1.5, 1.4, RIB); q.D(15.5, 7, RIBL); });
  }
  fin(p);
  if (f === 2) { [[1.5, 22.5], [30, 23], [29.5, 21.5]].forEach(([x, y]) => p.R(x, y, 1, 0.5, DOUGH)); p.D(2.5, 23, '#ff8ac0'); }
  if (f === 1) { glint(p, 28.5, 4.5, 1, WHITE); p.D(3, 6, GDL); }
  return p;
}

/** A little shopping cart for the shop menu. 0 empty, 1 full. */
function cart(f) {
  const p = new HPX(16, 16), C = '#eaf4ff', CD = '#8fb0dc', CK = '#3f5f98';
  if (f) {
    layer(p, (q) => { q.E(7.4, 4.4, 1.9, 1.9, '#ff5a4a'); q.D(6.5, 3.5, '#ffc0b0'); q.R(7.2, 2, 0.5, 1, '#4fd35a'); });
    layer(p, (q) => { q.R(9.4, 2.4, 3, 4, '#ffd23f'); q.R(9.4, 2.4, 3, 0.5, GDL); q.R(10.4, 3.6, 1, 1, '#e0304a'); });
    layer(p, (q) => { q.P([[12.6, 6], [13.4, 2.6], [14.6, 6]], '#4fd35a'); q.D(13.5, 2, '#a8ee78'); });
  }
  layer(p, (q) => {
    q.L(1.2, 2.6, 3.4, 2.6, C, 1); q.L(3.4, 2.6, 5.4, 11, C, 1); q.L(5.4, 11.2, 13.2, 11.2, C, 1);
    q.P([[4.2, 5.4], [14.8, 5.4], [13.4, 10], [5.2, 10]], C);
    [7, 9.4, 11.8].forEach((x) => q.L(x, 6, x + (x - 9.4) * -0.12, 9.6, CD, 0.5)); q.R(5, 7.6, 9.2, 0.5, CD);
    q.R(4.2, 5.4, 10.6, 0.5, WHITE); lit(q, 0.84, (m) => m.P([[12.4, 5.4], [14.8, 5.4], [13.4, 10], [11.6, 10]], WHITE), [C]);
  }, 1, CK);
  [6.6, 12.2].forEach((x) => layer(p, (q) => { q.E(x, 13.4, 1.5, 1.5, GD); q.E(x, 13.4, 0.6, 0.6, GDK); q.D(x - 1, 12.5, GDL); }, 1, CK));
  return fin(p, 1);
}

// ================================================================ the dark future: the village under the Gremlin King
/** Lines between stones: courses `ch` tall, stones `bw` wide, painted only on the colours in `on`. */
function bricks(p, x, y, w, h, bw, ch, c, on) {
  inside(p, on, (m) => {
    for (let j = 0; j * ch < h; j++) {
      m.R(x, y + j * ch, w, 0.5, c);
      for (let i = (j % 2) * (bw / 2); i < w; i += bw) m.R(x + i, y + j * ch, 0.5, ch, c);
    }
  });
  return p;
}
/** The yellow gremlin-face crest of the king's empire. s: size. */
function crest(p, cx, cy, s, c = GD, dark = RBK) {
  p.E(cx, cy, 2.6 * s, 2.2 * s, c);
  p.P([[cx - 2 * s, cy - 1.2 * s], [cx - 4.6 * s, cy - 2.4 * s], [cx - 2.2 * s, cy + 0.8 * s]], c); p.P([[cx + 2 * s, cy - 1.2 * s], [cx + 4.6 * s, cy - 2.4 * s], [cx + 2.2 * s, cy + 0.8 * s]], c);
  p.P([[cx - 2 * s, cy - 1.6 * s], [cx - 1.2 * s, cy - 3.4 * s], [cx - 0.4 * s, cy - 2.2 * s], [cx, cy - 3.8 * s], [cx + 0.4 * s, cy - 2.2 * s], [cx + 1.2 * s, cy - 3.4 * s], [cx + 2 * s, cy - 1.6 * s]], c);
  p.P([[cx - 1.8 * s, cy - 0.8 * s], [cx - 0.5 * s, cy - 0.2 * s], [cx - 1.6 * s, cy + 0.2 * s]], dark); p.P([[cx + 1.8 * s, cy - 0.8 * s], [cx + 0.5 * s, cy - 0.2 * s], [cx + 1.6 * s, cy + 0.2 * s]], dark);
  p.P([[cx - 1.5 * s, cy + 0.8 * s], [cx + 1.5 * s, cy + 0.8 * s], [cx, cy + 1.7 * s]], dark);
  return p;
}

function throne() {
  const p = new HPX(48, 64);
  // tall jagged back
  const back = [[9, 61], [9, 23], [5.5, 11], [11.5, 17], [14, 5], [19, 13.5], [24, 1.5], [29, 13.5], [34, 5], [36.5, 17], [42.5, 11], [39, 23], [39, 61]];
  layer(p, (q) => {
    q.P(back, DS);
    lit(q, 0.76, (m) => m.P([[30, 13], [34, 5], [36.5, 17], [42.5, 11], [39, 23], [39, 61], [33, 61], [33, 22]], WHITE), [DS]);
    lit(q, 1.25, (m) => m.P([[9, 61], [9, 23], [5.5, 11], [11.5, 17], [14, 5], [15.4, 8], [12.6, 20], [11.6, 61]], WHITE), [DS]);
    lit(q, 1.25, (m) => { m.P([[24, 1.5], [19, 13.5], [20.6, 13.5], [24, 5]], WHITE); m.P([[34, 5], [29, 13.5], [30.4, 13.5], [33.4, 8]], WHITE); }, [DS]);
    [[13, 24, 14.6, 28, 13.4, 31], [35.4, 30, 34, 34, 35.6, 37], [26.6, 6, 25.4, 9, 26.4, 11]].forEach(([a, b, c, d, e, g]) => path(q, [[a, b], [c, d], [e, g]], DSK, 0.5));
  });
  // the face carved at the top
  layer(p, (q) => {
    q.E(24, 20.5, 5.6, 4.6, DSL); q.P([[19.4, 18.6], [13, 15], [16, 20], [19.4, 22.4]], DSL); q.P([[28.6, 18.6], [35, 15], [32, 20], [28.6, 22.4]], DSL);
    round(q, 24, 20.5, 5.6, 4.6, DSL, 0.76, 1.3);
    lit(q, 0.76, (m) => { m.P([[28.6, 20], [35, 15], [32, 20], [28.6, 22.4]], WHITE); m.P([[19.4, 20.4], [16, 20], [19.4, 22.4]], WHITE); }, [DSL]);
  }, 1, DSK);
  [21.6, 26.6].forEach((x) => { p.E(x, 20, 1.5, 1.2, DSK); p.E(x, 20, 0.9, 0.7, '#e85aff'); p.D(x - 0.5, 19.5, WHITE); });
  p.L(19.8, 17.8, 22.6, 18.8, DSK, 0.5); p.L(28.4, 17.8, 25.6, 18.8, DSK, 0.5);
  path(p, [[20.6, 22.4], [22, 23.4], [24, 23.7], [26, 23.4], [27.4, 22.4]], DSK, 0.5); p.P([[21.6, 23.2], [22.8, 23.6], [22.2, 24.6]], DSH); p.P([[25.2, 23.6], [26.4, 23.2], [25.8, 24.6]], DSH); p.E(24, 21.6, 0.8, 0.5, DS);
  // little stone crown on the carving
  layer(p, (q) => { q.P([[19.6, 16.6], [19, 12.6], [21.2, 14.6], [22.4, 12], [24, 14.4], [25.6, 12], [26.8, 14.6], [29, 12.6], [28.4, 16.6]], GDD); q.R(19.8, 15.6, 8.4, 1, GDK); q.L(19.4, 13.4, 20, 16, GD, 0.5); q.D(24, 15, '#e85aff'); }, 1, DSK);
  // back cushion
  layer(p, (q) => {
    rrect(q, 14.5, 27.5, 19, 16.5, 2.5, CAPE);
    lit(q, 0.76, (m) => { rrect(m, 14.5, 27.5, 19, 16.5, 2.5, WHITE); rrect(m, 13.5, 26.5, 19, 16.5, 2.5, null); }, [CAPE]);
    lit(q, 1.3, (m) => { rrect(m, 14.5, 27.5, 19, 16.5, 2.5, WHITE); rrect(m, 15.5, 28.5, 19, 16.5, 2.5, null); }, [CAPE]);
    [[19, 31.5], [24, 31.5], [29, 31.5], [21.5, 35.5], [26.5, 35.5], [19, 39.5], [24, 39.5], [29, 39.5]].forEach(([x, y]) => { q.R(x - 0.5, y - 0.5, 1, 1, GD); q.D(x - 0.5, y - 0.5, GDL); q.L(x - 1.6, y + 1.4, x - 0.6, y + 0.6, CAPED, 0.5); q.L(x + 1.6, y + 1.4, x + 0.6, y + 0.6, CAPED, 0.5); });
  });
  // seat block and base
  layer(p, (q) => {
    q.R(11, 47.5, 26, 13.5, DS); q.R(5, 59.5, 38, 3, DSL); q.R(5, 59.5, 38, 0.5, DSH); q.R(5, 61.8, 38, 0.7, DSD);
    tone(q, 31, 47.5, 6, 12, 0.78, [DS]); tone(q, 11, 47.5, 2, 12, 1.22, [DS]); tone(q, 36, 59.5, 7, 3, 0.84, [DSL]);
    q.P([[17, 58], [24, 50.5], [31, 58]], DSD); q.P([[19.6, 58], [24, 53.2], [28.4, 58]], DS);
    q.R(11, 47.5, 26, 0.5, DSK);
  });
  crest(p, 24, 56.6, 0.55, GDD, DSK);
  // seat cushion
  layer(p, (q) => { rrect(q, 11.5, 43.5, 25, 5, 2, CAPEL); q.R(13.5, 43.5, 21, 0.5, '#d48af0'); tone(q, 11.5, 46.6, 25, 2, 0.76, [CAPEL]); tone(q, 33, 43.5, 4, 5, 0.86, [CAPEL]); q.E(12, 47.4, 0.9, 0.9, GD); q.E(36, 47.4, 0.9, 0.9, GD); });
  // arm rests with claw ends
  [[5.5, 1], [35.5, -1]].forEach(([x, d]) => layer(p, (q) => {
    q.R(x + 1, 43, 5, 17, DS); q.R(x, 38.5, 7, 5, DSL); q.R(x, 38.5, 7, 0.8, DSH); q.R(x, 42.6, 7, 0.9, DSD);
    tone(q, x + 4.5, 43.5, 1.5, 16.5, 0.78, [DS]); tone(q, x + 1, 43.5, 1, 16.5, 1.22, [DS]);
    [1, 3, 5].forEach((k) => q.P([[x + k - 0.6, 38.5], [x + k + 0.2, 35.8], [x + k + 1, 38.5]], DSH));
    q.E(x + 3.5, 50, 1.3, 1.3, '#e85aff'); q.D(x + 3, 49.5, WHITE); q.R(x + 1, 55.5, 5, 0.5, DSK);
    void d;
  }));
  return fin(p);
}

function darkbanner(f) {
  const p = new HPX(16, 40);
  const cloth = new HPX(16, 40);
  cloth.P([[3, 3], [13, 3], [13, 37], [8, 32.5], [3, 37]], RB);
  onto(cloth, (m) => { m.R(3, 3, 1, 36, TR); m.R(12, 3, 1, 36, TR); m.L(3.4, 36, 8, 31.6, TR, 1); m.L(12.6, 36, 8, 31.6, TR, 1); m.R(3, 5.5, 10, 1, TR); });
  crest(cloth, 8, 17.5, 1.05);
  onto(cloth, (m) => { m.R(5.5, 24.5, 5, 0.5, GD); m.R(6.5, 26, 3, 0.5, GD); star(m, 8, 10.2, 1.3, 0.55, GD); });
  // folds: bands of light and shade that move as it waves
  const ph = f ? 1.6 : 0;
  recolor(cloth, (x, y, c) => { const k = Math.sin(x * 0.55 + y * 0.09 + ph); return k > 0.55 ? lighten(c, 1.22) : k < -0.6 ? lighten(c, 0.78) : undefined; });
  shear(cloth, (y) => (y < 5 ? 0 : Math.sin((y - 5) * 0.2 + ph * 1.2) * 0.9 * ((y - 5) / 32) + (f ? 0.3 : -0.3) * ((y - 5) / 32)));
  ol(cloth, INK, 1);
  p.stamp(cloth);
  // the rod it hangs from
  layer(p, (q) => { q.R(1.5, 1.6, 13, 1.6, GDD); q.R(1.5, 1.6, 13, 0.5, GD); q.E(1.6, 2.4, 1.1, 1.1, GD); q.E(14.4, 2.4, 1.1, 1.1, GD); q.D(1, 2, GDL); q.D(14, 2, GDL); });
  return fin(p);
}

function darktorch(f) {
  const p = new HPX(12, 28);
  const lean = [-0.8, 0.5, 1, -0.3][f], h = [10.5, 11.5, 10, 12][f];
  // flame: purple outside, sickly green inside
  layer(p, (q) => { tongue(q, 6, 13, 3.3, h, lean, TR); if (f % 2) tongue(q, 3.6, 12.6, 1.2, 4, -0.6, TR); else tongue(q, 8.4, 12.6, 1.2, 4.6, 0.6, TR); }, 1, '#3c0c6a');
  tongue(p, 6, 13, 2.5, h * 0.76, lean * 0.7, '#d070ff'); tongue(p, 6, 13.2, 1.7, h * 0.54, lean * 0.5, '#7dff9a'); tongue(p, 6, 13.2, 0.9, h * 0.3, lean * 0.3, '#eaffd8');
  // iron back plate on the wall, and the arm that holds the cup
  layer(p, (q) => {
    q.P([[3.4, 15.5], [8.6, 15.5], [8.6, 23.5], [6, 26.6], [3.4, 23.5]], STD); q.R(3.4, 15.5, 0.6, 8, ST); q.R(7.8, 16, 0.8, 7.5, '#2a3044');
    q.R(4.2, 21.4, 1, 1, STL); q.R(6.8, 21.4, 1, 1, STL); q.R(5.5, 24, 1, 1, STL);
    q.R(5.25, 16.4, 1.5, 3.6, ST); q.R(5.25, 16.4, 0.5, 3.6, STL);
  });
  layer(p, (q) => {
    q.P([[2.2, 12.6], [9.8, 12.6], [8.6, 16.6], [3.4, 16.6]], ST); q.R(2.2, 12.6, 7.6, 0.8, STL); tone(q, 7, 13.4, 3, 3.4, 0.76, [ST]);
    [3, 5.5, 8].forEach((x) => q.P([[x - 0.6, 12.6], [x + 0.2, 11], [x + 1, 12.6]], STL));
    q.L(3.6, 14.6, 4, 16.2, STL, 0.5);
  });
  fin(p);
  [[2.5, 3.5], [9.5, 5], [8, 1.5], [3.5, 6.5]].forEach(([x, y], i) => { if ((i + f) % 2 === 0) p.R(x, y - f * 0.5, 0.5, 0.5, i % 2 ? '#7dff9a' : '#d070ff'); });
  return p;
}

/** A stone statue of the Gremlin King showing off his muscles, on a plinth. */
function kingstatue() {
  const p = new HPX(32, 60);
  const S = '#8f8baa', SL = '#b6b2d0', SH = '#dedbf0', SD = '#67637f', SK2 = '#47435c';
  const body = new HPX(32, 60);
  // cape
  body.P([[10.5, 25.5], [21, 25.5], [27.5, 43], [24, 46.5], [20, 44.5], [16, 46.5], [12, 44.5], [7.5, 46.5], [6.5, 42]], SD);
  // legs: one foot proudly up on a rock
  body.E(22.4, 45.4, 4, 2.2, SD);
  body.P([[12, 37], [15.6, 37], [15.2, 46.5], [11, 46.5], [11.6, 44]], S); body.P([[16.6, 37], [20.4, 37], [23.6, 41.4], [25.6, 42.8], [25, 44], [21, 43.6], [18.6, 40.6]], S);
  // chest puffed out
  body.P([[11, 26.5], [21, 26.5], [20.2, 38], [12, 38]], S); body.E(16, 29.4, 5.4, 3.8, S);
  // one fist on the hip, the other arm flexing
  body.P([[11.6, 27], [6.4, 31.4], [10.4, 35.6], [12.4, 34], [9.8, 31.4], [12.6, 29.4]], S); body.E(11.8, 35, 1.7, 1.6, S);
  body.P([[20, 26.8], [27, 26], [27.6, 16.4], [24.6, 16.2], [24.4, 22.4], [20, 24.2]], S); body.E(26.4, 22.6, 2.8, 3.2, S); body.E(26, 14.4, 2.5, 2.4, S);
  // head, ears, crown
  body.E(16, 20.4, 4.8, 4, S); body.P([[12, 18.6], [6.6, 15.6], [9.2, 20], [12, 22]], S); body.P([[20, 18.6], [23.4, 16.4], [22.6, 20], [20, 22]], S);
  body.P([[16, 23.6], [18, 24.2], [16.6, 25.8]], S);
  body.P([[10.8, 17.4], [10.2, 10.4], [12.8, 14], [14, 9.4], [16, 13.6], [18, 9.4], [19.2, 14], [21.8, 10.4], [21.2, 17.4]], SL);
  rimlight(body, 2, 1.28, 0.74);
  onto(body, (m) => {
    m.R(10.8, 16, 10.4, 0.5, SD); m.E(16, 15, 1, 0.9, SK2);
    m.P([[13, 19.4], [15.2, 20], [13.4, 20.8]], SK2); m.P([[19.4, 19.4], [17.2, 20], [19, 20.8]], SK2); m.L(12.6, 18.6, 15.2, 19.3, SK2, 0.5); m.L(19.8, 18.6, 17.2, 19.3, SK2, 0.5);
    m.P([[13.4, 21.8], [19, 21.4], [18, 23], [14.4, 23.2]], SK2); m.R(14.2, 21.9, 4, 0.6, SH);
    m.L(13.4, 30.4, 15.6, 31, SD, 0.5); m.L(18.6, 30.4, 16.4, 31, SD, 0.5); m.L(16, 30, 16, 36, SD, 0.5); m.R(12, 36, 8.4, 1, SD); m.R(15.2, 35.6, 1.8, 1.8, SL);
    m.L(25, 20.6, 27, 20.4, SH, 0.5); m.L(24.6, 13.6, 27.4, 13.6, SD, 0.5); m.L(24.6, 15, 27.4, 15, SD, 0.5); m.L(14, 38, 14, 46, SD, 0.5); m.L(8.6, 34, 9.2, 44.6, SK2, 0.5); m.L(23.6, 33, 25.6, 42, SK2, 0.5);
    path(m, [[13, 40.5], [14.4, 42.4], [13.6, 44]], SK2, 0.5); path(m, [[18.6, 27.4], [19.6, 29], [18.8, 30.4]], SK2, 0.5);
  });
  ol(body, INK, 1);
  // plinth
  layer(p, (q) => {
    q.R(5.5, 49, 21, 8.5, S); q.R(3.5, 46.5, 25, 2.8, SL); q.R(3, 56.5, 26, 2.5, SL);
    q.R(3.5, 46.5, 25, 0.5, SH); q.R(3.5, 48.8, 25, 0.5, SD); q.R(3, 56.5, 26, 0.5, SH); q.R(3, 58.5, 26, 0.5, SD);
    tone(q, 22.5, 49.3, 4, 7.2, 0.76, [S]); tone(q, 5.5, 49.3, 1.5, 7.2, 1.22, [S]); tone(q, 24.5, 46.5, 4, 2.3, 0.86, [SL]); tone(q, 25, 57, 4, 1.5, 0.86, [SL]);
    path(q, [[7.6, 49.4], [8.6, 51.6], [7.8, 53.4]], SK2, 0.5); path(q, [[22.6, 53], [21.4, 55], [22, 56.4]], SK2, 0.5);
  });
  layer(p, (q) => { q.R(10, 50.6, 12, 4.4, GDD); q.R(10, 50.6, 12, 0.5, GD); q.R(11.4, 52, 6, 0.5, GDK); q.R(11.4, 53.2, 9, 0.5, GDK); q.D(21, 51, GDL); });
  p.stamp(body);
  // moss, and a sparkle where the stone crown was polished
  [[4.4, 46.4], [6, 46.2], [26.6, 56.4], [20.6, 46.2], [12.4, 37.6], [7.2, 42.6]].forEach(([x, y], i) => { p.R(x, y, 1.5, 0.6, '#5e8a4e'); if (i % 2) p.D(x + 0.5, y - 0.4, '#86b46a'); });
  fin(p);
  glint(p, 14, 8.2, 1, WHITE);
  return p;
}

function ruinhouse() {
  const p = new HPX(64, 64);
  const W = '#a39686', WSH = '#7f7468', WL2 = '#c3b7a4', WK2 = '#5c5249', RF = '#6f4b3e', RFD = '#4e342c', RFL = '#93685a', BM = '#4a3528', BML = '#6e5140', IN = '#1e1a2c';
  const PL = '#9a7a52', PLL = '#c09c6c', PLD = '#6e5536';
  // the dark inside of the roof, with broken rafters showing
  layer(p, (q) => {
    q.P([[1, 33], [32, 8.5], [63, 33]], IN);
    [[39, 14.4, 43.5, 31], [45.5, 19.4, 49, 31], [51.5, 24.2, 54, 31]].forEach(([a, b, c, d]) => q.L(a, b, c, d, BM, 1));
    q.L(36, 24.6, 58, 27.6, BML, 1);
  });
  // chimney: cracked and leaning
  layer(p, (q) => {
    q.P([[12.2, 23], [13.4, 10], [15.4, 8.6], [16.4, 10.6], [18.4, 9], [20.4, 10.4], [20.2, 20], [12.2, 26]], '#8a8798');
    tone(q, 17.6, 8, 3, 18, 0.76, ['#8a8798']); bricks(q, 12, 9, 9, 17, 4, 2, '#5c596c', ['#8a8798', lighten('#8a8798', 0.76)]);
  });
  // what is left of the roof
  layer(p, (q) => {
    q.P([[0.5, 33], [32, 8], [38, 12.6], [36.4, 17.4], [41, 16.6], [40, 22.6], [45.6, 21.4], [45.6, 27], [50.6, 26], [51.6, 33]], RF);
    q.P([[55.6, 27.6], [63.5, 33], [54, 33]], RF);
    inside(q, [RF], (m) => { for (let y = 12; y < 33; y += 3.5) m.R(0, y, 64, 0.5, RFD); for (let y = 12, j = 0; y < 33; y += 3.5, j++) for (let x = (j % 2) * 2.5; x < 64; x += 5) m.R(x, y, 0.5, 3.5, RFD); });
    lit(q, 1.3, (m) => { m.L(0.5, 33, 32, 8.5, WHITE, 1); }, [RF]);
    lit(q, 0.78, (m) => m.P([[32, 8], [38, 12.6], [36.4, 17.4], [41, 16.6], [40, 22.6], [45.6, 21.4], [45.6, 27], [50.6, 26], [51.6, 33], [44, 33]], WHITE), [RF]);
    [[8, 29.5, 4], [21, 22.5, 3.5], [29.5, 15.5, 3]].forEach(([x, y, w]) => q.R(x, y, w, 3, RFL));
    q.R(14.5, 26, 4.5, 3, IN); q.R(25, 26, 0.5, 3.5, RFD);
  });
  // walls
  layer(p, (q) => {
    q.R(4, 32.5, 56, 30.5, W);
    tone(q, 53, 32.5, 7, 30.5, 0.8, [W]); tone(q, 4, 57, 56, 6, 0.86, [W, lighten(W, 0.8)]); tone(q, 4, 34.5, 49, 1.5, 0.84, [W]);
    // plaster fallen away: bricks underneath
    [[44, 53, 12, 8], [5.5, 36, 5.5, 6], [29, 56, 6, 5]].forEach(([x, y, w, h]) => { rrect(q, x, y, w, h, 1.5, '#8a5648'); bricks(q, x, y, w, h, 4, 2, '#5a342c', ['#8a5648']); });
    // cracks
    path(q, [[33, 33], [31.6, 37.5], [33.6, 41], [32, 45], [33.4, 48.5]], WK2, 0.5); path(q, [[33.6, 41], [36, 42.4]], WK2, 0.5); path(q, [[52, 34], [53.6, 38], [52.6, 41]], WK2, 0.5); path(q, [[6.5, 50], [8, 53.5], [6.8, 57]], WK2, 0.5);
    speck(q, 9, 40, 4, 33, 56, 30, WL2, [W]); speck(q, 12, 30, 4, 33, 56, 30, WSH, [W]);
    // timber frame
    q.R(4, 32.5, 56, 2, BM); q.R(4, 32.5, 2, 30.5, BM); q.R(58, 32.5, 2, 30.5, BM); q.R(4, 32.5, 56, 0.5, BML); q.R(4, 32.5, 0.5, 30.5, BML);
  });
  // door, nailed shut
  layer(p, (q) => {
    q.R(10, 39, 16, 24, BM); q.R(11.5, 40.5, 13, 22.5, '#5f4632');
    [14.5, 18, 21.5].forEach((x) => q.R(x, 40.5, 0.5, 22.5, BM)); q.R(11.5, 40.5, 13, 0.5, '#3a281c'); q.R(21.6, 52, 1.4, 1.4, GDK);
  });
  const plank = (pts, scribble) => layer(p, (q) => {
    q.P(pts, PL);
    lit(q, 1.25, (m) => m.L(pts[0][0], pts[0][1] + 0.3, pts[1][0], pts[1][1] + 0.3, WHITE, 0.5), [PL]); lit(q, 0.76, (m) => m.L(pts[3][0], pts[3][1] - 0.3, pts[2][0], pts[2][1] - 0.3, WHITE, 0.5), [PL]);
    [0, 1].forEach((i) => { const a = pts[i ? 1 : 0], b = pts[i ? 2 : 3]; q.R((a[0] + b[0]) / 2 + (i ? -1.6 : 1), (a[1] + b[1]) / 2 - 0.25, 0.6, 0.6, '#2e2620'); });
    if (scribble) scribble(q);
  });
  plank([[8, 56.4], [27.6, 53.6], [28, 56.4], [8.4, 59.2]]);
  // the KEEP OUT plank: red paint, too messy to read
  plank([[6.5, 44.2], [29.4, 45.8], [29.2, 51.6], [6.3, 50]], (q) => {
    const R = '#c8322c', FONT = { K: '101101110101101', E: '111100110100111', P: '111101111100100', O: '111101101101111', U: '101101101101111', T: '111010010010010' };
    'KEEP OUT'.split('').forEach((ch, i) => {
      const g = FONT[ch], x0 = 9.5 + i * 2.25, y0 = 46.6 + (x0 - 9.5) * 0.07;
      if (g) for (let k = 0; k < 15; k++) if (g[k] === '1') q.R(x0 + (k % 3) * 0.5, y0 + Math.floor(k / 3) * 0.5 + (ch === 'P' && i === 3 ? 0.5 : 0), 0.5, 0.5, R);
    });
    q.L(27.6, 49.6, 27.8, 50.8, R, 0.5); q.L(8, 48.4, 8.2, 49.4, R, 0.5);
  });
  // window with boards across it
  layer(p, (q) => { q.R(38, 38, 13, 13, BM); q.R(39.5, 39.5, 10, 10, IN); q.P([[39.5, 49.5], [39.5, 45], [42, 47.5], [43, 44.6], [45.4, 49.5]], '#5a78a8'); q.L(40, 45.6, 41.6, 47.4, '#a8c8e8', 0.5); q.R(37, 50.5, 15, 1.5, BML); });
  plank([[36.4, 40.4], [52, 42.6], [51.8, 45.6], [36.2, 43.4]]); plank([[36.6, 48.6], [52.4, 45.4], [52.6, 48.2], [36.8, 51.4]]);
  // dead weeds
  [[5.5, 63, -1], [29.5, 63, 1], [35.5, 63, -1], [56.5, 63, 1]].forEach(([x, y, d]) => { p.L(x, y, x + d * 1.4, y - 4, '#5a6a44', 0.5); p.L(x, y, x - d * 1.2, y - 3, '#46543a', 0.5); p.L(x, y, x + d * 0.2, y - 5, '#6e8052', 0.5); });
  fin(p);
  // a cobweb under the eaves
  [[5, 36.5, 9.5, 36.5], [5, 36.5, 5, 41], [5, 36.5, 8.4, 39.8]].forEach(([a, b, c, d]) => p.L(a, b, c, d, '#d8d4e4', 0.5)); arc(p, 5, 36.5, 2.4, 0, Math.PI / 2, '#d8d4e4', 0.5); arc(p, 5, 36.5, 4, 0, Math.PI / 2, '#b8b4c8', 0.5);
  return p;
}

function deadtree() {
  const p = new HPX(40, 64);
  const B = '#5b4a5c', BL = '#8a768a', BD = '#3c2f40';
  const limb = (a, b, c, r0, r1) => tube(p, a, b, c, r0, r1, B);
  // roots
  limb([18, 59], [12, 60], [6.5, 62.6], 1.9, 0.6); limb([22, 59], [28, 60], [33.5, 62.6], 1.9, 0.6); limb([20, 60], [20.6, 61.6], [22.6, 62.8], 1.6, 0.7);
  // twisted trunk
  limb([20, 62], [14.5, 49], [20.5, 36], 4.4, 3.2); limb([20.5, 36], [25.6, 27], [20.5, 18.5], 3.2, 1.8); limb([20.5, 18.5], [17.4, 11], [21, 3.4], 1.8, 0.4);
  // branches
  limb([18.6, 41], [10, 38], [5.6, 27.6], 2, 0.5); limb([9.6, 35], [5, 35.6], [2.4, 32], 1, 0.3); limb([7, 30], [8.6, 26], [7.6, 22.6], 0.8, 0.3);
  limb([22.6, 33], [31.6, 30], [35, 18.4], 2, 0.5); limb([31.4, 28], [36, 27.6], [38, 23.6], 1, 0.3); limb([34, 22.6], [31.6, 19], [32.4, 15], 0.8, 0.3);
  limb([21.6, 23], [27.6, 17.6], [28.4, 9], 1.3, 0.3); limb([27.6, 14.6], [30.6, 12.6], [31.6, 9.6], 0.7, 0.3);
  limb([19.6, 21], [13.4, 17.6], [11.4, 9.6], 1.2, 0.3); limb([13, 15.6], [9.6, 14.6], [8.6, 11.6], 0.7, 0.3); limb([19.4, 9.6], [16.6, 7.6], [16, 4.6], 0.6, 0.3);
  rimlight(p, 2, 1.3, 0.72);
  // bark: long twisting lines, a broken stump, a hollow
  onto(p, (m) => {
    path(m, [[18, 60], [15.4, 50], [18.6, 40], [21.6, 33], [22.6, 26], [20.6, 19]], BD, 0.5); path(m, [[21.6, 60.4], [18.6, 51], [21, 43], [23.4, 36]], BD, 0.5);
    path(m, [[16.4, 56], [15, 52]], BL, 0.5); path(m, [[19.6, 47], [21.6, 41]], BL, 0.5); path(m, [[22.4, 30], [22, 25]], BL, 0.5);
    m.E(18.6, 48.6, 2.3, 3, '#1c1424'); m.E(18.2, 48.2, 2.3, 3, BD); m.E(18.6, 48.8, 1.8, 2.5, '#1c1424');
  });
  // somebody is hiding in the hollow
  p.R(17.4, 48.4, 1, 1, '#ffe14d'); p.R(19, 48.4, 1, 1, '#ffe14d');
  fin(p);
  // two last leaves
  p.E(36.6, 19.6, 1, 0.7, '#9a6a3a'); p.E(3.6, 29.6, 0.9, 0.6, '#8a5a34');
  return p;
}

/** The way into the king's castle: two towers and a portcullis arch glowing purple inside. */
function darkgate() {
  const p = new HPX(64, 80);
  const tower = (x) => {
    layer(p, (q) => {
      q.R(x, 20, 17, 59, DS);
      tone(q, x + 12, 20, 5, 59, 0.76, [DS]); tone(q, x, 20, 2.5, 59, 1.22, [DS]);
      bricks(q, x, 20, 17, 59, 5.5, 3, DSD, [DS, lighten(DS, 0.76), lighten(DS, 1.22)]);
      // battlements
      q.R(x - 1.5, 16, 20, 4.6, DSL); [0, 1, 2, 3].forEach((i) => q.R(x - 1.5 + i * 5.5, 12.4, 3.5, 4, DSL));
      q.R(x - 1.5, 16, 20, 0.6, DSH); [0, 1, 2, 3].forEach((i) => q.R(x - 1.5 + i * 5.5, 12.4, 3.5, 0.6, DSH)); q.R(x - 1.5, 20, 20, 0.6, DSK);
      tone(q, x + 14.5, 12, 4, 9, 0.8, [DSL]);
      q.R(x - 1, 76.5, 19, 2.5, DSL); q.R(x - 1, 76.5, 19, 0.5, DSH);
      // a glowing slit window
      rrect(q, x + 7, 30, 3.4, 9, 1.6, DSK); rrect(q, x + 7.6, 30.8, 2.2, 7.6, 1.1, TR); q.R(x + 8.2, 32, 1, 5, '#e8a0ff');
      rrect(q, x + 7, 52, 3.4, 9, 1.6, DSK); rrect(q, x + 7.6, 52.8, 2.2, 7.6, 1.1, TRD);
    });
    // pointed roof and flag
    layer(p, (q) => {
      q.P([[x + 0.5, 12.6], [x + 8.5, 1.6], [x + 16.5, 12.6]], RB);
      lit(q, 1.3, (m) => m.P([[x + 0.5, 12.6], [x + 8.5, 1.6], [x + 6.5, 12.6]], WHITE), [RB]); lit(q, 0.74, (m) => m.P([[x + 11.5, 12.6], [x + 8.5, 1.6], [x + 16.5, 12.6]], WHITE), [RB]);
      q.R(x + 0.5, 11.8, 16, 0.8, TR);
    });
  };
  tower(2.5); tower(44.5);
  // wall between the towers
  layer(p, (q) => {
    q.R(19.5, 29, 25, 50, DS); bricks(q, 19.5, 29, 25, 50, 5.5, 3, DSD, [DS]);
    q.R(19.5, 25, 25, 4.6, DSL); [0, 1, 2, 3].forEach((i) => q.R(20.6 + i * 6.2, 21.4, 4, 4, DSL)); q.R(19.5, 25, 25, 0.6, DSH); [0, 1, 2, 3].forEach((i) => q.R(20.6 + i * 6.2, 21.4, 4, 0.6, DSH)); q.R(19.5, 29.2, 25, 0.6, DSK);
  });
  // the arch
  layer(p, (q) => {
    rrect(q, 21.5, 37, 21, 44, 10.5, DSL); q.R(21.5, 70, 21, 9, DSL);
    lit(q, 1.25, (m) => { rrect(m, 21.5, 37, 21, 44, 10.5, WHITE); rrect(m, 22.4, 37.9, 21, 44, 10.5, null); }, [DSL]);
    for (let i = 0; i < 9; i++) { const a = Math.PI + (i * Math.PI) / 8; q.L(32 + Math.cos(a) * 8.6, 47.5 + Math.sin(a) * 8.6, 32 + Math.cos(a) * 10.4, 47.5 + Math.sin(a) * 10.4, DSD, 0.5); }
    [52, 57, 62, 67, 72].forEach((y) => { q.R(21.5, y, 2.4, 0.5, DSD); q.R(40.1, y, 2.4, 0.5, DSD); });
  });
  // purple glow inside
  const hole = (m, c, g = 0) => { rrect(m, 24 + g, 39.5 + g, 16 - 2 * g, 44, 8 - g, c); };
  hole(p, INK); hole(p, '#3d1470', 0.5);
  inside(p, ['#3d1470'], (m) => { hole(m, '#5e1f9c', 1.5); m.E(32, 62, 6, 15, '#8a35d0'); m.E(32, 66, 4.2, 11, '#b860f0'); m.E(32, 70, 2.6, 7.5, '#e6a8ff'); m.E(32, 74, 1.4, 4, '#fbe8ff'); });
  p.R(24.5, 78.5, 15, 0.5, '#8a35d0');
  // portcullis: half raised
  for (let x = 26; x < 40; x += 3.4) { p.R(x, 40, 1.2, 21.5, DSK); p.R(x, 40, 0.5, 21.5, '#3c3654'); p.P([[x, 61.5], [x + 1.2, 61.5], [x + 0.6, 63.6]], DSK); }
  inside(p, ['#3d1470', '#5e1f9c', '#8a35d0', '#b860f0', '#e6a8ff', '#fbe8ff', DSK, '#3c3654'], (m) => { [44.5, 50, 55.5].forEach((y) => { m.R(24, y, 16, 1.2, DSK); m.R(24, y, 16, 0.5, '#3c3654'); }); });
  // the king's crest over the door
  layer(p, (q) => { q.E(32, 33, 4.4, 3.6, RBD); }, 1, DSK); crest(p, 32, 33.4, 0.72);
  fin(p);
  // flags
  [[11, 1], [53, -1]].forEach(([x, d]) => { p.R(x - 0.25, 0, 0.5, 2, STH); p.P([[x, 0], [x + d * 4.5, 1.2], [x, 2.4]], TR); p.L(x, 0, x + d * 3.6, 1, TRL, 0.5); });
  return p;
}

function streetlamp(f) {
  const p = new HPX(12, 44);
  const G1 = f ? '#7ea83c' : '#c8ff6a', G2 = f ? '#a8c860' : '#f2ffc8';
  // crooked post
  layer(p, (q) => {
    tube(q, [5.4, 41], [4.2, 28], [6, 19], 0.9, 0.8, STD); tube(q, [6, 19], [7.6, 13.6], [6.4, 10.4], 0.8, 0.7, STD);
    q.P([[2.6, 42.6], [8.4, 42.6], [7, 38.6], [4, 38.6]], STD); q.R(2, 42, 7, 1, ST); q.R(4.2, 35, 2.4, 1, ST); q.R(4.6, 22, 2.4, 1, ST);
  });
  onto(p, (m) => { path(m, [[5, 40], [4.2, 28], [5.6, 19], [7, 13.6], [6, 10.6]], STL, 0.5); m.R(2, 42, 7, 0.5, STL); });
  // lantern
  layer(p, (q) => {
    q.P([[3.2, 4.6], [9.6, 4.6], [8.6, 10.4], [4.2, 10.4]], G1);
    inside(q, [G1], (m) => { m.E(6.4, 7.6, 1.6, 2, G2); });
    q.R(6.15, 4.6, 0.5, 5.8, STD); q.R(3.2, 4.6, 0.5, 1, STD);
    q.P([[2.2, 4.6], [10.6, 4.6], [8.4, 2.4], [4.4, 2.4]], STD); q.R(2.2, 4.1, 8.4, 0.5, ST); q.R(5.6, 1.2, 1.6, 1.4, STD); q.L(4.6, 2.6, 3, 4, STL, 0.5);
    q.R(3.6, 10.4, 5.6, 0.8, STD);
  });
  if (f) { p.L(4.4, 5.4, 5.6, 7.4, '#4a6424', 0.5); p.L(5.6, 7.4, 4.8, 9.6, '#4a6424', 0.5); }   // the glass is cracked
  fin(p);
  if (!f) {
    behind(p, (q) => { for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) { const d = Math.hypot(x - 12.8, y - 15.4); if (d < 11 && (x + y) % 2 === 0 && (d < 8.5 || (x - y) % 4 === 0)) q.set(x, y, d < 8.5 ? '#8fc04a' : '#5c8a34'); } });
  } else p.D(9.5, 12.5, '#c8ff6a');
  return p;
}

/** "ALL HAIL THE KING!": a poster for a wall. Somebody has drawn on it. */
function posterKing() {
  const p = new HPX(16, 20);
  const PA = '#e8dcc0', PAD = '#c4b596';
  p.P([[1.5, 1.5], [14.5, 1.5], [14.5, 16], [12, 18.5], [1.5, 18.5]], PA);
  inside(p, [PA], (m) => { m.R(2.5, 2.5, 11, 11.5, TRD); for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10; m.P([[8, 8.6], [8 + Math.cos(a) * 9, 8.6 + Math.sin(a) * 9], [8 + Math.cos(a + 0.3) * 9, 8.6 + Math.sin(a + 0.3) * 9]], TR); } });
  inside(p, [TR, TRD], (m) => m.R(0, 14, 16, 5, PA));
  // the king's face
  layer(p, (q) => {
    q.E(8, 9.4, 3.4, 2.9, SK); q.P([[5, 8.2], [1.8, 6.4], [3.6, 9.2], [5, 10.6]], SK); q.P([[11, 8.2], [14.2, 6.4], [12.4, 9.2], [11, 10.6]], SK);
    round(q, 8, 9.4, 3.4, 2.9, SK);
    q.P([[4.4, 7.6], [3.8, 3.2], [5.8, 5.4], [6.8, 2.8], [8, 5.2], [9.2, 2.8], [10.2, 5.4], [12.2, 3.2], [11.6, 7.6]], GD); q.R(4.5, 6.6, 7, 1, GDD); q.L(4.2, 4, 4.8, 7, GDL, 0.5); q.R(7.5, 6.1, 1, 1, '#3a1668');
  });
  p.R(6, 8.6, 1.2, 1, EYE); p.R(8.9, 8.6, 1.2, 1, EYE); p.L(5.4, 7.9, 7.2, 8.4, SOCK, 0.5); p.L(10.6, 7.9, 8.8, 8.4, SOCK, 0.5);
  p.R(6.2, 10.6, 3.6, 0.9, SOCK); p.R(6.6, 10.6, 2.8, 0.5, WHITE);
  // somebody drew a curly moustache on him
  path(p, [[7.9, 10.1], [6.4, 10.4], [5.2, 9.9], [4.9, 9.2]], INK, 0.5); path(p, [[8.1, 10.1], [9.6, 10.4], [10.8, 9.9], [11.1, 9.2]], INK, 0.5);
  // words nobody needs to read, a torn corner, two nails
  p.R(3, 15, 10, 1, RBD); p.R(4, 16.8, 6.6, 0.5, PAD); p.P([[14.5, 16], [12, 18.5], [12, 16]], PAD);
  [3.4, 5, 6.6, 8.2, 9.8, 11.4].forEach((x) => p.R(x, 15.25, 1, 0.5, GD));
  p.D(2, 2, STH); p.D(13.5, 2, STH);
  return fin(p);
}

/** A barrel. 1: somebody frightened is hiding in it. */
function barrel(f) {
  const p = new HPX(16, 20);
  const body = (m, c) => { m.P([[3.4, 5.5], [12.6, 5.5], [13.8, 9], [13.8, 15], [12.6, 18.6], [3.4, 18.6], [2.2, 15], [2.2, 9]], c); };
  layer(p, (q) => {
    body(q, WD);
    inside(q, [WD], (m) => { [4.6, 6.8, 9.2, 11.4].forEach((x) => m.R(x, 5, 0.5, 14, WS)); m.R(2, 5, 2.4, 14, WL); m.R(11.6, 5, 3, 14, WS); m.R(3, 5.5, 1, 13, WH); });
    inside(q, [WD, WS, WL, WH], (m) => { [7.4, 15.4].forEach((y) => { m.R(1, y, 14, 1.6, ST); m.R(1, y, 14, 0.5, STL); m.R(11.6, y, 3, 1.6, STD); }); });
    q.D(4, 8, STH); q.D(4, 16, STH); q.D(11, 8, STH); q.D(11, 16, STH);
  });
  if (f) {
    // the lid is lifted: two frightened eyes in the dark
    p.R(3.6, 3, 8.8, 2.6, '#16101e');
    [6, 10].forEach((x) => { p.E(x, 4.2, 1.2, 1.1, WHITE); p.R(x - 0.2, 4, 0.8, 0.8, INK); });
    layer(p, (q) => { q.P([[2.6, 2.4], [13.2, 0.9], [13.6, 2.3], [3, 3.8]], WL); q.L(2.8, 2.6, 13.2, 1.1, WH, 0.5); q.L(3, 3.6, 13.6, 2.1, WS, 0.5); q.E(8, 1.6, 0.9, 0.6, ST); });
  } else {
    layer(p, (q) => { q.E(8, 5.2, 5.4, 1.4, WL); q.E(8, 5, 4.6, 0.9, WD); q.L(5, 5, 11, 5, WS, 0.5); q.E(8, 4.2, 0.9, 0.6, ST); });
  }
  fin(p);
  if (f) { p.D(14.5, 4.5, '#8fd8ff'); p.D(14.5, 5, '#8fd8ff'); p.D(1, 3.5, '#8fd8ff'); }
  return p;
}

// ================================================================ time breaking apart
/** A jagged line down the page that joins up with itself, so the picture can be stacked: n corners, each pushed sideways by up to `amp`. */
function jag(seed, n, H, amp, wob, f) {
  const r = rng(seed), j = rng(seed * 31 + f * 977 + 5), pts = [];
  for (let i = 0; i < n; i++) pts.push([(i % 2 ? 1 : -1) * (0.35 + r() * 0.65) * amp + (j() - 0.5) * wob, ((i + 0.5 + (r() - 0.5) * 0.5) / n) * H]);
  return (y) => {
    let a = pts[n - 1], ay = a[1] - H;
    for (let i = 0; i <= n; i++) { const b = pts[i % n], by = b[1] + (i === n ? H : 0); if (y <= by) return a[0] + ((b[0] - a[0]) * (y - ay)) / (by - ay || 1); a = b; ay = by; }
    return a[0];
  };
}
/** A tall tear in time: black in the middle, crackling at the edges. It stacks top to bottom. */
function rift(f) {
  const p = new HPX(48, 120), H = 120;
  const L = jag(11, 13, H, 3.6, 2.2, f), Rr = jag(23, 15, H, 4.4, 2.6, f);
  const CY = '#5ff2ff', MG = '#ff4fe0', VI = '#8a2be0', DK = '#1d0b3c', VOID = '#07040f';
  const first = f % 2 ? MG : CY, second = f % 2 ? CY : MG;
  for (let y = 0; y < p.h; y++) {
    const xl = Math.round((12.5 + L(y / 2)) * 2), xr = Math.round((33.5 + Rr(y / 2)) * 2);
    for (let x = 0; x < p.w; x++) {
      const d = x < xl ? xl - x : x > xr ? x - xr : -Math.min(x - xl, xr - x);   // fine pixels outside (+) or inside (-) the tear
      let c = null;
      if (d <= -5) c = VOID; else if (d <= -2) c = (x + y) % 2 ? VOID : DK; else if (d <= 0) c = DK;
      else if (d <= 2) c = WHITE; else if (d <= 5) c = first; else if (d <= 8) c = second; else if (d <= 10) c = (x + y) % 2 ? VI : null; else if (d <= 12) c = (x + y) % 4 === 0 ? VI : null;
      if (c) p.d[y * p.w + x] = c;
    }
  }
  // far-off stars and a ghost of a clock inside the dark
  const g = rng(5);
  inside(p, [VOID], (m) => {
    for (let i = 0; i < 26; i++) { const x = 13 + g() * 21, y = g() * H, tw = (i + f) % 4 === 0; m.D(x, y, tw ? WHITE : i % 3 ? '#4a2a8a' : '#2a6a9a'); if (tw) { m.D(x - 0.5, y, CY); m.D(x + 0.5, y, CY); m.D(x, y - 0.5, CY); m.D(x, y + 0.5, CY); } }
    [[23, 30, 5.5], [22, 88, 4.5]].forEach(([x, y, r], k) => { arc(m, x, y, r, 0, TAU, '#2c1458', 0.5); const a = f * 0.8 + k * 2; m.L(x, y, x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, '#3a1c70', 0.5); m.L(x, y, x + Math.cos(a * 3) * r * 0.5, y + Math.sin(a * 3) * r * 0.5, '#3a1c70', 0.5); });
  });
  // crackles jumping out of both edges
  const z = rng(300 + f * 13);
  for (let i = 0; i < 16; i++) {
    const right = i % 2 === 0, y0 = ((i + z()) / 16) * H, len = 3 + z() * (right ? 6.5 : 4), dir = right ? 1 : -1;
    let x = (right ? 33.5 + Rr(y0) : 12.5 + L(y0)) + dir * 0.5, y = y0;
    const pts = [[x, y]];
    for (let k = 0; k < 4; k++) { x += (dir * len) / 4; y += (z() - 0.5) * 3.4; pts.push([Math.max(0.5, Math.min(47, x)), Math.max(0.5, Math.min(H - 0.5, y))]); }
    path(p, pts, i % 3 === 0 ? MG : CY, 0.5); path(p, pts.slice(0, 3), WHITE, 0.5);
    if (i % 4 === 1) { const [ex, ey] = pts[4]; p.D(ex + dir, ey - 1, WHITE); p.D(ex + dir * 1.5, ey + 1, CY); }
  }
  return p;
}

/** A broken piece of clock tumbling through the air: half a clock face with its hand still on, and a splinter of glass. */
function timeshard(f) {
  const p = new HPX(16, 16), a = (f / 4) * TAU + 0.5;
  const T = (pts) => spin(pts.map(([x, y]) => [8 + x * 0.86, 8.2 + (y - 0.6) * 0.86]), 8, 8.2, a);
  const half = (r, jagged) => {
    const pts = [];
    for (let i = 0; i <= 12; i++) { const t = Math.PI + (i / 12) * Math.PI; pts.push([Math.cos(t) * r, 2 + Math.sin(t) * r]); }
    if (jagged) [[4.4, 3.2], [2.6, 1.6], [1, 3.4], [-1, 1.8], [-2.8, 3.6], [-4.6, 2.2]].forEach((q) => pts.push(q));
    return T(pts);
  };
  layer(p, (q) => {
    q.P(half(6.4, true), GD);
    inside(q, [GD], (m) => m.P(half(4.9, true), '#fff4dc'));
    // the broken edge shows the brass works
    inside(q, [GD, '#fff4dc'], (m) => m.P(T([[-6.4, 2], [6.4, 2], [4.4, 3.2], [2.6, 1.6], [1, 3.4], [-1, 1.8], [-2.8, 3.6], [-4.6, 2.2]]), GDD));
    [0.5, 1, 1.5, 2, 2.5].forEach((k, i) => { const t = Math.PI + (k / 3) * Math.PI, [[x0, y0], [x1, y1]] = T([[Math.cos(t) * 3.4, 2 + Math.sin(t) * 3.4], [Math.cos(t) * 4.5, 2 + Math.sin(t) * 4.5]]); q.L(x0, y0, x1, y1, i === 2 ? '#c2302a' : INK, 0.5); });
    const [[c0, c1], [h0, h1], [m0, m1]] = T([[0, 1.4], [-2.6, -1.6], [1.4, -3]]);
    q.L(c0, c1, h0, h1, INK, 1); q.L(c0, c1, m0, m1, INK, 0.5); q.E(c0, c1, 0.8, 0.8, '#c2302a');
  });
  rimlight(p, 1, 1.3, 0.78, [GD]);
  // a splinter of glass coming away
  layer(p, (q) => { q.P(T([[2.4, 3.6], [5.4, 4.2], [3.4, 5.6]]), '#bfe6ff'); const [[x0, y0], [x1, y1]] = T([[3, 4], [4.6, 4.4]]); q.L(x0, y0, x1, y1, WHITE, 0.5); }, 1, '#3f6fa8');
  fin(p, 1);
  const [gx, gy] = T([[-5, 4.6]])[0]; glint(p, Math.max(1.5, Math.min(14, gx)), Math.max(1.5, Math.min(14, gy)), 1, f % 2 ? '#5ff2ff' : WHITE);
  return p;
}

/** A big crescent wave of energy, facing right. White and light greys only: the game tints it with the heroes' colours. */
function wavefx(f) {
  const p = new HPX(48, 96), W2 = p.w, H2 = p.h;
  const GR = ['#ffffff', '#f2f2f2', '#dedede', '#c8c8c8', '#b0b0b0'];
  const rip = (y) => Math.sin(y * 0.11 + f * 1.57) * 0.7 + Math.sin(y * 0.047 - f * 1.57) * 0.5;     // the front edge ripples
  for (let y = 0; y < H2; y++) {
    const v = (y - 96) / 92;                     // -1 at the top tip, 1 at the bottom tip
    if (Math.abs(v) >= 1) continue;
    const k = Math.sqrt(1 - v * v), xo = 6 + 84 * k + rip(y), thick = 36 * Math.pow(k, 1.6) + 2, xi = xo - thick;
    for (let x = Math.max(0, Math.floor(xi)); x < Math.min(W2, xo); x++) {
      const t = (xo - x) / thick;                // 0 at the front edge, 1 at the back
      let c;
      if (t < 0.16) c = GR[0]; else if (t < 0.34) c = GR[1]; else if (t < 0.56) c = GR[2]; else if (t < 0.78) c = GR[3]; else c = GR[4];
      // soft joins between the bands, and a feathered back edge
      const b = t < 0.16 ? (0.16 - t) : t < 0.34 ? Math.min(t - 0.16, 0.34 - t) : t < 0.56 ? Math.min(t - 0.34, 0.56 - t) : t < 0.78 ? Math.min(t - 0.56, 0.78 - t) : 1;
      if (b * thick < 1.2 && (x + y) % 2 === 0 && t > 0.1) c = GR[Math.min(4, GR.indexOf(c) + (t < 0.2 ? 1 : (x % 4 < 2 ? 1 : -1)))] || c;
      if (t > 0.86 && (x + y) % 2) continue;
      if (t > 0.94 && (x + y) % 4 !== 0) continue;
      p.d[y * W2 + x] = c;
    }
  }
  // inner streaks that slide along the wave
  onto(p, (m) => {
    for (let i = 0; i < 7; i++) {
      const y0 = ((i * 13.7 + f * 6.5) % 80) + 8, len = 9 + (i % 3) * 4, off = 0.3 + (i % 4) * 0.13;
      for (let y = y0; y < y0 + len; y += 0.5) {
        const v = (y * 2 - 96) / 92; if (Math.abs(v) >= 1) continue;
        const k = Math.sqrt(1 - v * v), xo = (6 + 84 * k + rip(y * 2)) / 2, thick = (36 * Math.pow(k, 1.6) + 2) / 2;
        m.D(xo - thick * off, y, i % 2 ? GR[0] : GR[1]); if (i % 3 === 0) m.D(xo - thick * off - 0.5, y, GR[1]);
      }
    }
  });
  // spray thrown off the tips and a few sparks out in front
  const z = rng(40 + f);
  for (let i = 0; i < 10; i++) {
    const v = (i < 5 ? -1 : 1) * (0.72 + z() * 0.26), y = 48 + v * 46, k = Math.sqrt(1 - v * v), x = 3 + 42 * k - 18 * Math.pow(k, 1.6) - 2 - z() * 5;
    if (x > 0.5) { p.D(x, y, GR[i % 3]); if (i % 2) p.D(x + 0.5, y, GR[1]); }
  }
  [[46, 28], [46.5, 52], [45.5, 72]].forEach(([x, y], i) => { if ((i + f) % 2 === 0) glint(p, x - (f % 2), y + f * 2 - 3, 1, GR[0]); else p.D(x, y + f, GR[1]); });
  return p;
}

// ================================================================ registry
/** Every texture this file makes: key -> a function that returns its frames. */
export const FUTURE_FRAMES = {
  grem: () => [0, 1, 2, 3, 4, 5].map(grem),
  wisp: () => [0, 1, 2, 3, 4, 5].map(wisp),
  chomp: () => [0, 1, 2, 3, 4, 5].map(chomp),
  gking: () => [0, 1, 2, 3, 4, 5].map(gking),
  gremlin: () => [0, 1, 2, 3].map(gremlin),
  terry: () => [0, 1, 2, 3, 4, 5].map(terry),
  donut: () => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(donut),
  donutbit: () => [0, 1, 2, 3, 4, 5].map(donutbit),
  donutcase: () => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(donutcase),
  booktable: () => [booktable()],
  donutbox: () => [0, 1, 2].map(donutbox),
  cart: () => [cart(0), cart(1)],
  throne: () => [throne()],
  darkbanner: () => [darkbanner(0), darkbanner(1)],
  darktorch: () => [0, 1, 2, 3].map(darktorch),
  kingstatue: () => [kingstatue()],
  ruinhouse: () => [ruinhouse()],
  deadtree: () => [deadtree()],
  darkgate: () => [darkgate()],
  streetlamp: () => [streetlamp(0), streetlamp(1)],
  poster_king: () => [posterKing()],
  barrel: () => [barrel(0), barrel(1)],
  rift: () => [0, 1, 2, 3].map(rift),
  timeshard: () => [0, 1, 2, 3].map(timeshard),
  wavefx: () => [0, 1, 2, 3].map(wavefx),
};

/** Animations: name -> [texture key, frames, frames per second]. */
const FUTURE_ANIMS = {
  grem_walk: ['grem', [0, 1, 2, 3, 4, 5], 10],
  wisp_fly: ['wisp', [0, 1, 2, 3, 4, 5], 8],
  chomp_walk: ['chomp', [0, 1, 2, 3, 4, 5], 9],
  gking_idle: ['gking', [0, 1, 2, 3], 5],
  gremlin_idle: ['gremlin', [0, 1], 3],
  terry_idle: ['terry', [0, 1, 2, 3], 5],
  terry_cast: ['terry', [4, 5], 8],
  darkbanner_wave: ['darkbanner', [0, 1], 3],
  darktorch_burn: ['darktorch', [0, 1, 2, 3], 8],
  streetlamp_flicker: ['streetlamp', [0, 1], 4],
  rift_pulse: ['rift', [0, 1, 2, 3], 8],
  timeshard_spin: ['timeshard', [0, 1, 2, 3], 10],
  wavefx_fly: ['wavefx', [0, 1, 2, 3], 14],
};

/** Register every texture in FUTURE_FRAMES with Phaser and create the animations. */
export function makeFutureArt(scene) {
  Object.keys(FUTURE_FRAMES).forEach((key) => {
    const frames = FUTURE_FRAMES[key]();
    if (frames.length === 1) single(scene, key, frames[0]); else sheet(scene, key, frames);
  });
  Object.keys(FUTURE_ANIMS).forEach((name) => {
    const [tex, frames, rate] = FUTURE_ANIMS[name];
    if (scene.anims.exists && scene.anims.exists(name)) return;
    scene.anims.create({ key: name, frames: frames.map((frame) => ({ key: tex, frame })), frameRate: rate, repeat: -1 });
  });
}
