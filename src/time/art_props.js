// Props, furniture, machines, icons and power shots for "Team Justice: Traveling Through Time".
// Everything is drawn here in code with the fine-detail picture class (HPX): sizes and coordinates are in
// game units, painted on a grid twice as fine.
import { PX, HPX, sheet, single, shade, mix, rng } from '../gfx/px.js';

const INK = '#141424';
const WHITE = '#ffffff';
const TAU = Math.PI * 2;

// wood
const WD = '#a8753a', WS = '#7a4f22', WL = '#d09a55', WK = '#52341a', WH = '#e8bc7a';
// steel
const ST = '#59627e', STD = '#3a4259', STL = '#8c96b4', STH = '#c8d4e6';
// gold / brass
const GD = '#ffd23f', GDD = '#d9981d', GDL = '#fff3a0';
// neutral greys for things the game tints with a hero's colour (white = the pure hero colour)
const G = ['#ffffff', '#e2e2e2', '#c4c4c4', '#a0a0a0', '#767676', '#505050'];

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
function whiten(p, t) { return recolor(p, (x, y, c) => (c === INK ? undefined : mix(c, WHITE, t))); }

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
/** A rounded box drawn as a line t thick. */
function frame(p, x, y, w, h, r, t, c) {
  const q = new HPX(p.lw, p.lh);
  rrect(q, x, y, w, h, r, c); rrect(q, x + t, y + t, w - 2 * t, h - 2 * t, Math.max(0, r - t), null);
  p.stamp(q);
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
function ring(p, cx, cy, ro, ri, c) {
  const X = cx * 2, Y = cy * 2, RO = ro * 2, RI = ri * 2;
  for (let y = Math.floor(Y - RO); y <= Math.ceil(Y + RO); y++) {
    for (let x = Math.floor(X - RO); x <= Math.ceil(X + RO); x++) {
      const d = Math.hypot(x - X, y - Y);
      if (d <= RO && d >= RI) p.set(x, y, c);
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
/** A small metal rivet. */
function rivet(p, x, y, dark, light) { p.R(x, y, 1, 1, dark); p.D(x, y, light); return p; }

// ================================================================ village and the heroes' base
function shopstall() {
  const p = new HPX(64, 56);
  // inside of the stall, in the shade of the awning
  p.R(6, 16, 52, 22, '#3d3158'); p.R(6, 16, 52, 6, '#2c2244');
  // back shelf with little boxes and bottles
  p.R(8, 28, 48, 1.5, WS); p.R(8, 28, 48, 0.5, WD);
  [[10, '#ff6b6b', 3.5], [14.5, '#4fd35a', 2.5], [20, GD, 4], [40.5, '#5fc8f2', 3], [45, '#c77dff', 4.5], [50.5, '#ff9a2e', 3]].forEach(([x, c, h]) => {
    p.R(x, 28 - h, 3, h, c); p.R(x, 28 - h, 1, h, lighten(c, 1.4)); p.R(x + 2.5, 28 - h, 0.5, h, shade(c, 0.7));
  });
  // hanging lamp
  p.R(31.75, 16, 0.5, 5, STL);
  layer(p, (q) => { q.R(30.5, 20.5, 3, 1, STD); q.E(32, 23.4, 2.3, 2.3, '#ffe14d'); q.R(30.5, 25.4, 3, 0.75, STD); });
  p.E(31.5, 22.8, 1.1, 1.1, '#fffbe0');
  // posts
  [4, 57].forEach((x) => { p.R(x, 15, 3, 40, WD); p.R(x, 15, 1, 40, WL); p.R(x + 2.5, 15, 0.5, 40, WS); });
  // counter
  layer(p, (q) => {
    q.R(3, 40, 58, 15, WD);
    for (let x = 3; x < 61; x += 7.25) q.R(x, 40, 0.5, 15, WS);
    q.R(3, 40, 58, 1.5, WS); q.R(3, 53, 58, 2, WS);
    const g = rng(11);
    for (let i = 0; i < 22; i++) { const x = 4 + g() * 53, y = 42.5 + g() * 9.5; q.R(x, y, 1.5 + g() * 2.5, 0.5, i % 3 ? WS : WL); }
    for (let x = 3; x < 61; x += 7.25) q.R(x, 40, 0.5, 15, WS);
  }, 0);
  // a painted gear badge on the front
  layer(p, (q) => {
    for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; q.E(32 + Math.cos(a) * 4.4, 47 + Math.sin(a) * 4.4, 1, 1, GD); }
    q.E(32, 47, 4, 4, GD); q.E(32, 47, 2.6, 2.6, '#3fb8a8'); star(q, 32, 47, 2.2, 0.9, WHITE);
  });
  lit(p, 1.35, (q) => arc(q, 32, 47, 3.4, Math.PI, Math.PI * 1.5, WHITE, 0.5), [GD]);
  // counter top
  layer(p, (q) => { q.R(2, 37, 60, 3, WL); q.R(2, 37, 60, 1, WH); q.R(2, 39.5, 60, 0.5, WS); });
  // gadgets on the counter
  layer(p, (q) => { // toy robot
    q.R(10, 30.5, 7, 6.5, '#b8c4d8'); q.R(10, 30.5, 7, 1, '#e6ecfa'); q.R(15.5, 31.5, 1.5, 5.5, '#8a94ac');
    q.R(9, 31.5, 1, 4, '#8a94ac'); q.R(17, 31.5, 1, 4, '#8a94ac');
    q.R(11, 26, 5, 4.5, '#d0d8e8'); q.R(11, 26, 5, 1, WHITE); q.R(15, 27, 1, 3.5, '#a2aec6');
    q.R(13.25, 23.5, 0.5, 2.5, '#8a94ac'); q.E(13.5, 23.2, 0.9, 0.9, '#ff4d4d');
    q.R(12.5, 32.5, 2, 2, GD); q.D(12.5, 32.5, GDL);
  });
  p.R(12, 27.5, 1, 1, '#3fd8ff'); p.R(14, 27.5, 1, 1, '#3fd8ff'); p.R(12.5, 29.5, 2, 0.5, STD);
  layer(p, (q) => { // radio with an aerial
    rrect(q, 21, 31, 10, 6, 1, '#3fb8a8'); q.R(21.5, 31, 9, 1, '#7fe0d0'); q.R(21.5, 36, 9, 1, '#2a8a80');
    q.L(22.5, 31, 20.6, 25.6, STH, 0.5); q.E(20.6, 25.2, 0.7, 0.7, '#ff4d4d');
  });
  p.E(24.2, 34, 1.9, 1.9, '#1f6a64'); p.D(23.5, 33.5, '#7fe0d0'); p.D(24.5, 34.5, '#7fe0d0'); p.D(24.5, 33, '#7fe0d0'); p.D(23.5, 34.5, '#7fe0d0');
  p.E(28.5, 33, 1, 1, '#fff4dc'); p.D(28.5, 32.5, '#e0453a'); p.R(27.5, 35, 2.5, 0.5, GD);
  layer(p, (q) => { // glowing orb on a stand
    q.P([[36, 37], [40.5, 37], [39.5, 34], [37, 34]], STL); q.R(36.5, 36, 4, 1, ST);
    q.E(38.2, 31, 3.3, 3.3, '#3fc8f0');
  });
  p.E(38.2, 31, 2.2, 2.2, '#8feaff'); p.E(37.4, 30.2, 1, 1, WHITE);
  path(p, [[38.8, 29.6], [37.9, 31], [38.8, 31], [38, 32.6]], '#fff7a8', 0.5);
  layer(p, (q) => { // cog and wrench
    for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; q.E(47.5 + Math.cos(a) * 3.2, 33.6 + Math.sin(a) * 3.2, 0.8, 0.8, GD); }
    q.E(47.5, 33.6, 2.9, 2.9, GD); q.E(47.5, 33.6, 1.1, 1.1, '#3d3158');
    q.L(51.5, 36.3, 54.6, 30.2, STH, 1); q.E(54.9, 29.4, 1.6, 1.6, STH);
  });
  p.E(55.4, 28.6, 0.8, 0.8, '#3d3158'); lit(p, 1.4, (q) => q.E(46.6, 32.6, 1.4, 1.4, WHITE), [GD]);
  // awning: scallops first, then the sloping stripes
  const A = ['#e8463c', '#fff4dc'];
  layer(p, (q) => {
    for (let i = 0; i < 8; i++) q.E(1 + i * 7.75 + 3.875, 16, 3.6, 3.6, A[i % 2]);
    for (let i = 0; i < 8; i++) { const t0 = 7 + i * 6.25, b0 = 1 + i * 7.75; q.P([[t0, 2], [t0 + 6.25, 2], [b0 + 7.75, 16], [b0, 16]], A[i % 2]); }
    q.R(1, 15.5, 62, 1, WHITE);
    recolor(q, (x, y, c) => (y >= 31 && y < 33 ? shade(c === WHITE ? '#d8c8b0' : c, 0.78) : y >= 33 ? shade(c, 0.86) : y < 6 ? lighten(c, 1.25) : y >= 24 && y < 31 ? shade(c, 0.94) : undefined));
  });
  return fin(p);
}

function foodcart() {
  const p = new HPX(56, 48);
  // little umbrella
  p.R(26.25, 4, 1.5, 19, STH); p.R(27.25, 4, 0.5, 19, STL);
  const U = [GD, '#ff8a2e'];
  layer(p, (q) => {
    for (let i = 0; i < 6; i++) q.E(14 + i * 4.5 + 2.25, 11, 2.25, 1.6, shade(U[i % 2], 0.86));
    dome(q, 27.5, 11, 13.5, 8.5, 11, U[0]);
    inside(q, U[0], (m) => { for (let i = 1; i < 6; i += 2) m.P([[27.5, 1], [14 + i * 4.5, 12], [14 + (i + 1) * 4.5, 12]], U[1]); });
    lit(q, 1.35, (m) => m.E(22.5, 5.5, 4.5, 1.6, WHITE)); tone(q, 13, 9.5, 30, 1.5, 0.88);
    q.E(27.5, 2.3, 1.1, 1.1, '#e0453a');
  });
  // wheels
  [14, 37].forEach((cx) => {
    layer(p, (q) => { q.E(cx, 41, 5.5, 5.5, '#3a3f55'); q.E(cx, 41, 4, 4, STH); });
    for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + 0.3; p.L(cx, 41, cx + Math.cos(a) * 3.6, 41 + Math.sin(a) * 3.6, STL, 0.5); }
    p.E(cx, 41, 1.3, 1.3, GD); p.D(cx - 0.5, 40.5, GDL); lit(p, 1.5, (q) => arc(q, cx, 41, 5, Math.PI, Math.PI * 1.5, WHITE, 0.5), ['#3a3f55']);
  });
  // a leg and the push handle
  p.R(45, 38, 1.5, 9, ST); p.R(44, 46, 3.5, 1, STD);
  layer(p, (q) => { q.L(47, 28, 52.5, 21.5, STL, 1); q.L(51.5, 19.5, 54, 22.5, '#e0453a', 1.5); });
  // cart body
  layer(p, (q) => {
    rrect(q, 5, 25, 42, 14, 2, '#e8563a'); q.R(5, 29.5, 42, 2.5, '#fff4dc');
    tone(q, 5, 35.5, 42, 4, 0.8); tone(q, 6, 25, 40, 1, 1.35); tone(q, 44.5, 25, 2.5, 14, 0.85);
    for (let x = 9; x < 45; x += 6) q.R(x, 32.5, 0.5, 6, '#b83a26');
  });
  layer(p, (q) => q.E(26, 32, 4.5, 4.5, '#fff4dc'));
  p.P([[23.6, 30.6], [28.4, 30.6], [26, 35.2]], '#ffc74a'); p.R(23.4, 30, 5.2, 1, '#c98434'); p.E(25.4, 32, 0.6, 0.6, '#d83a2a'); p.E(26.7, 32.6, 0.6, 0.6, '#d83a2a');
  // counter top
  layer(p, (q) => { q.R(3, 22, 46, 3, WL); q.R(3, 22, 46, 1, WH); q.R(3, 24.5, 46, 0.5, WS); });
  // basket of apples
  const apple = (q, x, y, r, c) => { q.E(x, y, r, r, c); };
  layer(p, (q) => { apple(q, 16.5, 14.5, 3.1, '#e0322a'); });
  layer(p, (q) => { apple(q, 10.5, 16, 3, '#e83a30'); apple(q, 21.5, 16.5, 2.8, '#7ccf3a'); });
  [[16.5, 14.5, 3.1, '#e0322a'], [10.5, 16, 3, '#e83a30'], [21.5, 16.5, 2.8, '#7ccf3a']].forEach(([x, y, r, c]) => {
    lit(p, 0.78, (q) => { q.E(x, y, r, r, WHITE); q.E(x - 0.8, y - 0.8, r, r, null); }, [c]);
    p.E(x - 1.1, y - 1.2, 0.8, 0.6, lighten(c, 1.6)); p.R(x - 0.25, y - r - 0.8, 0.5, 1.5, WK); p.E(x + 1, y - r - 0.2, 1, 0.5, '#4fc23a');
  });
  layer(p, (q) => {
    q.P([[6.5, 17.5], [24.5, 17.5], [23, 22], [8, 22]], '#c98a48');
    for (let x = 8; x < 24; x += 2) q.R(x, 17.5, 0.5, 4.5, '#8a5a2b');
    q.R(6.5, 17.5, 18, 1, '#e0aa66'); q.R(7.5, 20, 16, 0.5, '#8a5a2b');
  });
  // a pizza propped up for show
  layer(p, (q) => { q.L(38, 21.5, 39.5, 17, WS, 0.5); q.L(45, 21.5, 43.5, 17, WS, 0.5); });
  layer(p, (q) => q.E(41.5, 16.2, 5.6, 5.6, '#d9983a'));
  p.E(41.5, 16.2, 4.5, 4.5, '#ffd966'); lit(p, 1.3, (q) => arc(q, 41.5, 16.2, 5.1, Math.PI * 0.9, Math.PI * 1.6, WHITE, 0.5), ['#d9983a']);
  [[40, 14.2], [43.4, 15], [41, 17.6], [43.6, 18.4], [38.8, 16.6]].forEach(([x, y]) => { p.E(x, y, 0.9, 0.9, '#d83a2a'); p.D(x - 0.5, y - 0.5, '#ff8a6a'); });
  p.L(41.5, 16.2, 37.6, 13.4, '#e0a83a', 0.5); p.L(41.5, 16.2, 46, 14, '#e0a83a', 0.5); p.L(41.5, 16.2, 41, 20.6, '#e0a83a', 0.5);
  [[39.5, 18.6], [42.2, 13.2], [44.6, 16.8]].forEach(([x, y]) => p.D(x, y, '#4fc23a'));
  // a cup of juice
  layer(p, (q) => { q.P([[30.5, 17.5], [34.5, 17.5], [34, 22], [31, 22]], '#bfe6ff'); q.R(31, 19, 3, 3, '#ff9a2e'); q.L(33.5, 18, 35, 14.5, '#e0453a', 0.5); });
  return fin(p);
}

/** The home-built time machine. f: 0 off, 1 humming, 2 bright flash. */
function tm(f) {
  const p = new HPX(72, 80), on = f > 0, fl = f === 2;
  const HI = '#f6fbff', BODY = '#d4e6f8', SH = '#a8c4e4', DP = '#7c9cca', DK = '#4a6494';
  const BR = '#d9a441', BRD = '#a06c1c', BRL = '#ffe08a';
  const ZAP = on ? '#2f8cff' : '#4a72bc', ZAPL = on ? '#a8e8ff' : '#86a6dc';
  const SKIN = [HI, BODY, SH, DP];

  // cables at the back
  tube(p, [12, 73], [7.5, 64], [15, 55.5], 0.6, 0.6, '#e0453a');
  tube(p, [61, 73], [66.5, 68], [63, 60], 0.6, 0.6, GD);

  // the pod: a tall capsule, lit from the left
  const cap = (q, dx, s, c) => { q.E(36 + dx, 32, 22 - s, 13 - s * 0.6, c); q.R(14 + dx + s, 32, 44.5 - 2 * s, 34, c); q.E(36 + dx, 66, 22 - s, 7.5 - s * 0.3, c); };
  cap(p, 0, 0, DP);
  inside(p, DP, (q) => cap(q, -2, 2, SH));
  inside(p, SH, (q) => cap(q, -5.5, 5, BODY));
  inside(p, BODY, (q) => { q.R(18.5, 26, 2, 40, HI); q.E(29, 23.5, 7, 1.6, HI); });
  inside(p, [SH, DP], (q) => q.R(57, 30, 1, 36, SH));
  // seams and rivets
  inside(p, SKIN, (q) => { q.R(10, 30, 52, 0.5, DK); q.R(10, 30.5, 52, 0.5, HI); q.R(10, 68.5, 52, 0.5, DK); });
  for (let x = 16.5; x < 57; x += 5) { rivet(p, x, 28, DP, HI); }
  // a mended patch and a strip of tape: this machine was built at home
  layer(p, (q) => { q.R(43.5, 22.5, 7.5, 5, '#d8c6a4'); q.R(43.5, 26.5, 7.5, 1, '#b8a482'); }, 1, DK);
  [[44, 23], [49.5, 23], [44, 26], [49.5, 26]].forEach(([x, y]) => p.R(x, y, 1, 1, '#8a7858'));
  p.L(17, 57.5, 20, 60.5, '#f0e2a8', 1); p.L(20, 57.5, 17, 60.5, '#f0e2a8', 1);

  // blue lightning trim: a band low on the pod and a bolt on each side
  inside(p, SKIN, (q) => q.R(10, 63.5, 52, 3.5, ZAP));
  inside(p, ZAP, (q) => { for (let x = 13; x < 60; x += 4) { q.L(x, 66, x + 2, 64.5, ZAPL, 0.5); q.L(x + 2, 64.5, x + 4, 66, ZAPL, 0.5); } });
  tone(p, 50, 63.5, 9, 3.5, 0.8); tone(p, 14, 63.5, 3, 3.5, 0.9);
  const bolt = (q, m) => {
    const X = (x) => (m ? 72 - x : x);
    q.P([[X(20), 34], [X(16.2), 43.5], [X(18.6), 43.5], [X(16.6), 52.5], [X(22), 41.5], [X(19.5), 41.5], [X(21.6), 34]], ZAP);
  };
  layer(p, (q) => { bolt(q, 0); bolt(q, 1); }, 1, DK);
  p.L(20.2, 35.5, 18.6, 40.5, ZAPL, 0.5); p.L(19.4, 44, 18.2, 48.5, ZAPL, 0.5);
  p.L(51.8, 35.5, 53.4, 40.5, ZAPL, 0.5); p.L(52.6, 44, 53.8, 48.5, ZAPL, 0.5);

  // round hatch with a window
  arc(p, 36, 41, 12.6, 0, TAU, DK, 0.5); arc(p, 36, 41, 12.1, Math.PI * 0.2, Math.PI * 0.8, HI, 0.5);
  layer(p, (q) => { q.R(21.5, 36, 3, 3, ST); q.R(21.5, 43.5, 3, 3, ST); }); p.R(22, 36.5, 1, 1, STL); p.R(22, 44, 1, 1, STL);
  layer(p, (q) => q.E(36, 41, 9.5, 9.5, BR));
  lit(p, 0.74, (q) => { q.E(36, 41, 9.5, 9.5, WHITE); q.E(35, 40, 9.3, 9.3, null); });
  arc(p, 36, 41, 8.8, Math.PI * 0.95, Math.PI * 1.6, BRL, 0.5);
  for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + 0.39; p.R(36 + Math.cos(a) * 8.2 - 0.5, 41 + Math.sin(a) * 8.2 - 0.5, 1, 1, BRD); p.D(36 + Math.cos(a) * 8.2 - 0.5, 41 + Math.sin(a) * 8.2 - 0.5, BRL); }
  const GL0 = fl ? '#d8fbff' : on ? '#1f9fe0' : '#1a2a52', GL1 = fl ? WHITE : on ? '#74e0ff' : '#2c4480';
  p.E(36, 41, 7.2, 7.2, INK); p.E(36, 41, 6.6, 6.6, GL0);
  if (on) {
    inside(p, GL0, (q) => { arc(q, 36, 41, 5, 0.2 + f, 2.5 + f, GL1, 1); arc(q, 36, 41, 5, 3.3 + f, 5.6 + f, GL1, 1); arc(q, 36, 41, 2.6, 1.6 + f, 3.9 + f, GL1, 1); arc(q, 36, 41, 2.6, 4.8 + f, 7 + f, GL1, 1); });
    p.E(36, 41, 1.3, 1.3, WHITE);
  } else {
    inside(p, GL0, (q) => { q.E(36, 41, 6.6, 6.6, GL1); q.E(37.6, 42.6, 6.8, 6.8, null); });
  }
  p.L(31.6, 39.2, 33.8, 37, WHITE, 0.5); p.L(32.6, 40.6, 35.6, 37.6, fl ? WHITE : on ? '#d8fbff' : '#5a78ae', 0.5);
  // hatch handle
  layer(p, (q) => { q.R(46.5, 39, 1.5, 4.5, STL); }); p.D(46.5, 39, WHITE);

  // control panel with buttons
  layer(p, (q) => rrect(q, 24, 54.5, 24, 8, 1, ST));
  p.R(24.5, 54.5, 23, 0.5, STL); p.R(25, 55.5, 22, 6, '#20263c');
  [['#ff4d4d', 27.6], ['#ffd23f', 31.2], ['#4dff88', 34.8]].forEach(([c, x], i) => {
    const litUp = fl || (on && i !== 1) || (!on && false), col = litUp ? c : shade(c, 0.45);
    p.E(x, 57.6, 1.4, 1.4, shade(c, 0.35)); p.E(x, 57.4, 1.2, 1.2, col); p.D(x - 0.5, 57, litUp ? WHITE : lighten(col, 1.4));
  });
  p.R(38, 56.5, 8, 1, ST); p.R(on ? 43.5 : 38.5, 56, 1.5, 2, STH); p.D(on ? 43.5 : 38.5, 56, WHITE);
  p.R(38, 59, 8, 2, on ? (fl ? WHITE : '#5fe0ff') : '#2a3a5e');
  if (on && !fl) path(p, [[38.5, 60.5], [40, 59.5], [41.5, 60.5], [43, 59.5], [44.5, 60.5], [45.5, 59.5]], '#0f5f8a', 0.5);
  for (let i = 0; i < 5; i++) p.R(26.5 + i * 2, 60, 1, 1, on && (i + f) % 2 ? '#7dff9a' : '#3a4a5e');

  // base platform
  layer(p, (q) => {
    q.P([[8.5, 78], [63.5, 78], [60.5, 71.5], [11.5, 71.5]], ST); q.R(11.5, 71.5, 49, 1, STL); q.R(8.5, 76.5, 55, 1.5, STD);
    q.R(10.5, 78, 7, 1, STD); q.R(54.5, 78, 7, 1, STD);
  });
  for (let x = 15; x < 56; x += 6) p.R(x, 73.8, 5, 1.5, on ? (fl ? WHITE : '#5fe0ff') : '#2a3a5e');
  rivet(p, 12, 75.5, STD, STL); rivet(p, 59, 75.5, STD, STL);

  // lightning jar strapped to the side
  layer(p, (q) => { q.R(57, 52, 3.5, 1.5, ST); rrect(q, 60, 47.5, 6.5, 13, 2, on ? '#d8f6ff' : '#b4cfe6'); q.R(60.5, 46, 5.5, 2, STD); });
  p.R(61, 46, 4.5, 0.5, STL); p.R(61, 50, 0.5, 8, WHITE);
  path(p, [[64.2, 49.5], [62.6, 53.5], [64, 53.5], [62.6, 58]], on ? (fl ? WHITE : '#ffb400') : '#6a80a8', on ? 1 : 0.5);

  // big clock on top
  layer(p, (q) => { q.R(33, 18.5, 6, 3.5, ST); q.R(31.5, 20.5, 9, 1.5, STD); });
  layer(p, (q) => q.E(36, 11, 9.5, 9.5, BR));
  lit(p, 0.74, (q) => { q.E(36, 11, 9.5, 9.5, WHITE); q.E(35, 10, 9.3, 9.3, null); });
  arc(p, 36, 11, 8.8, Math.PI * 0.95, Math.PI * 1.6, BRL, 0.5);
  p.E(36, 11, 7.6, 7.6, BRD); p.E(36, 11, 7, 7, fl ? WHITE : on ? '#fffbe4' : '#e6dfca');
  if (!fl) lit(p, 0.9, (q) => { q.E(36, 11, 7, 7, WHITE); q.E(35.2, 10.2, 7, 7, null); }, ['#fffbe4', '#e6dfca']);
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12, big = i % 3 === 0, r0 = big ? 4.8 : 5.6;
    p.L(36 + Math.cos(a) * r0, 11 + Math.sin(a) * r0, 36 + Math.cos(a) * 6.3, 11 + Math.sin(a) * 6.3, big ? INK : DK, big ? 1 : 0.5);
  }
  const ha = -2.2, ma = -Math.PI / 2 + (f === 1 ? 0.55 : f === 2 ? 1.1 : 0);
  p.L(36, 11, 36 + Math.cos(ha) * 3.2, 11 + Math.sin(ha) * 3.2, INK, 1);
  p.L(36, 11, 36 + Math.cos(ma) * 5, 11 + Math.sin(ma) * 5, on ? '#2f6cff' : STD, 0.5);
  p.E(36, 11, 1, 1, '#e0453a');

  // coil aerials
  [18.5, 53.5].forEach((cx) => {
    layer(p, (q) => {
      q.R(cx - 2.5, 23.5, 5, 2.5, ST); q.R(cx - 0.5, 8, 1, 16, STD);
      for (let y = 22; y >= 10.5; y -= 2.3) q.E(cx, y, 2.7, 1, '#e08a48');
      q.E(cx, 6.2, 2.4, 2.4, fl ? WHITE : on ? GD : STL);
    });
    for (let y = 22; y >= 10.5; y -= 2.3) { p.R(cx - 2, y - 0.5, 1.5, 0.5, '#ffc890'); p.R(cx + 0.5, y, 2, 0.5, '#a85a22'); }
    p.R(cx - 2, 23.5, 4, 0.5, STL);
    p.E(cx - 0.7, 5.4, 0.9, 0.9, on ? WHITE : STH);
  });

  if (fl) whiten(p, 0.28);
  fin(p);
  // sparks and glow go on last so they get no dark edge
  if (f === 1) {
    [18.5, 53.5].forEach((cx, i) => {
      const s = i ? -1 : 1;
      p.R(cx - 4.5, 6, 1, 0.5, '#fff7a8'); p.R(cx + 3.5, 6, 1, 0.5, '#fff7a8'); p.R(cx - 0.25, 1.5, 0.5, 1, '#fff7a8');
      path(p, [[cx + s * 3, 4.5], [cx + s * 5, 3], [cx + s * 5.5, 5], [cx + s * 7.5, 4]], '#7fd0ff', 0.5);
    });
  }
  if (fl) {
    const Z = (pts) => { path(p, pts, '#5fb8ff', 1); path(p, pts, WHITE, 0.5); };
    Z([[20.5, 5], [23, 2.5], [24.5, 5.5], [27, 3.5], [28.5, 6]]);
    Z([[51.5, 5], [49, 2.5], [47.5, 5.5], [45, 3.5], [43.5, 6]]);
    Z([[16, 6.5], [12.5, 8.5], [13.5, 11.5], [9.5, 14], [10.5, 17.5]]);
    Z([[56, 6.5], [59.5, 8.5], [58.5, 11.5], [62.5, 14], [61.5, 17.5]]);
    Z([[18.5, 3.5], [17.5, 1.5]]); Z([[53.5, 3.5], [54.5, 1.5]]);
    behind(p, (q) => { q.stamp(p); ol(q, '#bfeaff', 1); });
    glint(p, 6.5, 30, 2, WHITE); glint(p, 65.5, 26, 1.5, WHITE); glint(p, 5, 52, 1.5, '#bfeaff'); glint(p, 36, 41, 3, WHITE);
  }
  return p;
}

function elevator(open) {
  const p = new HPX(32, 44);
  const FR = '#7c88a6', FRL = '#aab6d2', FRD = '#566080', DR = '#c4cede', DRL = '#eef2fa', DRS = '#98a4be';
  rrect(p, 1, 1, 30, 42, 2, FR); p.R(1, 41, 30, 2, FR);
  tone(p, 2, 1, 28, 1, 1.4); tone(p, 1, 2, 1, 40, 1.3); tone(p, 29.5, 2, 1.5, 41, 0.8);
  // floor indicator
  layer(p, (q) => rrect(q, 8, 3, 16, 5.5, 1, '#20263c'));
  p.P([[10.5, 6.8], [12, 4.4], [13.5, 6.8]], open ? '#4dff88' : '#35544a');
  for (let i = 0; i < 4; i++) p.R(15.5 + i * 2, 5.25, 1, 1, i === (open ? 0 : 2) ? GD : '#4a5270');
  // doorway
  p.R(5, 10, 22, 33, INK);
  if (!open) {
    [5.5, 16.25].forEach((x) => {
      p.R(x, 10.5, 10.25, 32.5, DR); p.R(x + 0.5, 10.5, 1, 32.5, DRL); p.R(x + 8.75, 10.5, 1.5, 32.5, DRS);
      frame(p, x + 2.5, 13.5, 5.5, 11, 0.5, 0.5, DRS); frame(p, x + 2.5, 27.5, 5.5, 12, 0.5, 0.5, DRS);
      p.R(x + 3, 14, 4.5, 0.5, DRL); p.R(x + 3, 28, 4.5, 0.5, DRL);
      p.R(x + 4.5, 15.5, 0.5, 7, DRL); p.R(x + 5.5, 16.5, 0.5, 4, DRL); p.R(x + 4.5, 30, 0.5, 7, DRL); p.R(x + 5.5, 31, 0.5, 4, DRL);
    });
    p.R(15.75, 10.5, 0.5, 32.5, INK);
  } else {
    p.R(5.5, 10.5, 21, 32.5, '#f4e8c0');
    p.R(5.5, 27, 21, 9, '#e0cf9c'); p.R(5.5, 26, 21, 1, '#b8904a'); p.R(5.5, 26, 21, 0.5, '#e0bc74');
    p.P([[5.5, 10.5], [9, 13.5], [9, 36], [5.5, 43]], '#d4c290'); p.P([[26.5, 10.5], [23, 13.5], [23, 36], [26.5, 43]], '#c8b684');
    p.P([[5.5, 43], [26.5, 43], [23, 36], [9, 36]], '#9a8ab0'); p.R(9, 36, 14, 0.5, '#6e6088'); p.L(12.5, 36.5, 11, 42.5, '#8474a0', 0.5); p.L(19.5, 36.5, 21, 42.5, '#8474a0', 0.5);
    p.P([[5.5, 10.5], [26.5, 10.5], [23, 13.5], [9, 13.5]], '#fff9dc'); p.R(11, 11.5, 10, 1, WHITE);
    p.R(5.5, 10.5, 2, 32.5, DR); p.R(7, 10.5, 0.5, 32.5, DRS); p.R(24.5, 10.5, 2, 32.5, DR); p.R(24.5, 10.5, 0.5, 32.5, DRL);
  }
  // call button and threshold
  p.R(27.75, 23.5, 2, 4.5, '#20263c'); p.R(28.25, 24.25, 1, 1, open ? '#4dff88' : '#ffb02e'); p.R(28.25, 26.25, 1, 1, '#4a5270');
  p.R(4, 42.5, 24, 0.5, FRD); p.R(3.5, 9, 25, 0.5, FRD); p.R(3.5, 8.5, 25, 0.5, FRL);
  return fin(p);
}

/** A bedroom door. All greys, so the game can tint it with a hero's colour. */
function roomdoor() {
  const p = new HPX(24, 36);
  p.R(1, 1, 22, 34, G[3]); p.R(1, 1, 22, 1, G[2]); p.R(1, 1, 1, 34, G[2]); p.R(22, 1, 1, 34, G[4]);
  p.R(3, 3, 18, 32, INK); p.R(3.5, 3.5, 17, 31.5, G[1]);
  p.R(3.5, 3.5, 17, 0.5, G[0]); p.R(3.5, 3.5, 0.5, 31.5, G[0]); p.R(20, 3.5, 0.5, 31.5, G[2]);
  const panel = (y, h) => { p.R(6, y, 12, h, G[2]); p.R(6, y, 12, 0.5, G[4]); p.R(6, y, 0.5, h, G[4]); p.R(6, y + h - 0.5, 12, 0.5, G[0]); p.R(17.5, y, 0.5, h, G[0]); p.R(7.5, y + 1.5, 9, h - 3, G[1]); };
  panel(12.5, 8.5); panel(25, 8.5);
  // nameplate
  layer(p, (q) => q.R(6.5, 6, 11, 4.5, G[0]));
  p.R(8, 7.25, 4, 0.5, G[5]); p.R(12.5, 7.25, 2, 0.5, G[5]); p.R(8, 8.75, 5.5, 0.5, G[4]); star(p, 15.9, 8.2, 1.5, 0.65, G[3]);
  // knob
  layer(p, (q) => q.E(18, 23, 1.2, 1.2, G[0])); p.D(18.5, 23.5, G[3]);
  return fin(p);
}

/** A bed from the side. The blanket (and everything else) is grey so the game can tint it. */
function bed() {
  const p = new HPX(44, 22);
  p.R(3.5, 18, 2, 3, G[4]); p.R(39, 18, 2, 3, G[4]);
  layer(p, (q) => { q.R(4, 15.5, 37, 3, G[3]); q.R(4, 15.5, 37, 0.5, G[2]); q.R(4, 18, 37, 0.5, G[4]); });
  layer(p, (q) => { rrect(q, 1.5, 3, 4, 16, 1.5, G[3]); q.R(2.25, 4.5, 1, 13, G[2]); q.R(4.5, 4, 0.5, 14.5, G[4]); });
  layer(p, (q) => { rrect(q, 39.5, 8.5, 3, 10.5, 1, G[3]); q.R(40, 9.5, 0.5, 8.5, G[2]); });
  layer(p, (q) => { q.R(5.5, 11.5, 34, 4, G[1]); q.R(5.5, 14.5, 34, 1, G[2]); });
  layer(p, (q) => { rrect(q, 6, 7, 10.5, 4.5, 2, G[0]); q.R(7.5, 10.5, 8, 0.5, G[1]); q.R(14.5, 8.5, 1, 2, G[1]); });
  layer(p, (q) => {
    rrect(q, 14.5, 8.5, 25, 9.5, 1.5, G[1]);
    for (let x = 16; x < 39; x += 3) q.E(x, 18, 1.5, 1, G[1]);
    q.R(14.5, 8.5, 4.5, 9, G[0]); q.R(19, 9, 0.5, 9, G[3]);
    q.R(19.5, 8.5, 19, 0.5, G[0]); q.R(19.5, 16, 20, 0.5, G[2]); q.R(19.5, 17, 20, 0.5, G[2]); tone(q, 37.5, 9, 2, 9, 0.9);
    star(q, 25, 12.6, 2.4, 1, G[0]); star(q, 32.5, 12.6, 2.4, 1, G[0]);
    q.D(28.5, 10.5, G[0]); q.D(29, 14.5, G[0]); q.D(36, 11, G[0]); q.D(21.5, 11, G[0]); q.D(22, 14.5, G[0]);
  });
  return fin(p);
}

function bench() {
  const p = new HPX(44, 26);
  // legs and the lower shelf
  [3, 38].forEach((x) => { p.R(x, 14.5, 3, 10.5, WD); p.R(x, 14.5, 1, 10.5, WL); p.R(x + 2.5, 14.5, 0.5, 10.5, WS); });
  p.R(6, 20.5, 32, 2, WD); p.R(6, 20.5, 32, 0.5, WL); p.R(6, 22, 32, 0.5, WS);
  layer(p, (q) => { rrect(q, 23, 16, 11, 4.5, 1, '#e0453a'); q.R(23, 17.5, 11, 0.5, '#a82a22'); q.R(23.5, 16, 10, 0.5, '#ff8a70'); q.R(27.5, 17, 2, 1.5, GD); q.R(26.5, 14.75, 4, 1.25, ST); });
  layer(p, (q) => { q.E(12, 18.6, 1.9, 1.9, STL); q.E(16.5, 19.3, 1.2, 1.2, GD); }); p.E(12, 18.6, 0.7, 0.7, WK); p.D(11, 17.5, WHITE);
  // top
  layer(p, (q) => { q.R(1, 11.5, 42, 3.5, WL); q.R(1, 11.5, 42, 1, WH); q.R(1, 14, 42, 1, WD); speck(q, 5, 30, 1, 12.5, 42, 1.5, WD, [WL]); });
  // vise
  layer(p, (q) => { q.R(2, 7, 2, 4.5, ST); q.R(6, 7, 2, 4.5, ST); q.R(2, 9, 9, 1, STL); q.R(10.5, 8, 1, 3, STD); q.R(1.5, 10.5, 7, 1, STD); });
  p.R(2, 7, 0.5, 4, STL); p.R(6, 7, 0.5, 4, STL);
  // hammer
  layer(p, (q) => { q.R(12.5, 10, 7.5, 1.5, WL); q.R(19, 8, 2.5, 3.5, STL); q.R(19, 8, 2.5, 0.5, STH); });
  // half-built gadget: a little robot head with its works showing
  layer(p, (q) => {
    q.L(26.5, 4, 24.8, 1.8, '#e0453a', 0.5); q.L(29, 3.2, 29.4, 1.2, GD, 0.5); q.L(31.5, 3.6, 33.6, 2, '#4fd35a', 0.5);
    dome(q, 29, 6.5, 5, 3.6, 6.5, '#d0d8e8'); q.R(24, 6.5, 10.5, 5, '#b8c4d8'); q.R(24, 6.5, 10.5, 0.5, STL);
  });
  p.R(24.5, 3.6, 2.5, 3, '#20263c'); p.R(25, 7.5, 4, 3.5, '#20263c');
  for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; p.D(27 + Math.cos(a) * 1.5, 9.2 + Math.sin(a) * 1.5, GD); } p.E(27, 9.2, 1.1, 1.1, GD); p.D(27, 9.2, WK);
  p.D(25, 4.5, '#e0453a'); p.D(26, 5, GD); p.D(25.5, 5.5, '#4fd35a');
  p.E(31.6, 8.6, 1.5, 1.5, INK); p.E(31.6, 8.6, 1.1, 1.1, '#3fd8ff'); p.D(31, 8, WHITE);
  lit(p, 1.3, (q) => q.E(30, 4.2, 2.4, 0.8, WHITE), ['#d0d8e8']); tone(p, 33, 7, 1.5, 4.5, 0.82);
  // a tin of screwdrivers
  layer(p, (q) => { q.R(37.5, 3, 1, 5, '#e0453a'); q.R(39.5, 2, 1, 6, GD); q.R(38.6, 4.5, 0.5, 3.5, STH); q.R(36.75, 7.5, 4.5, 4, '#6a9fd8'); q.R(36.75, 7.5, 4.5, 0.5, '#a8d0f4'); q.R(40.25, 8, 1, 3.5, '#4a7ab8'); });
  // nuts and bolts
  p.R(15, 11, 1, 0.5, STD); p.R(22, 10.75, 1, 0.75, STD); p.R(35, 11, 1, 0.5, GDD);
  fin(p);
  glint(p, 22.5, 3.5, 1, GDL); p.D(21, 5.5, GDL); p.D(23.5, 1.5, WHITE);
  return p;
}

function poster() {
  const p = new HPX(18, 22);
  p.R(1.5, 1.5, 15, 19.5, G[1]);
  p.R(1.5, 1.5, 15, 1.5, G[3]); p.R(1.5, 19.5, 15, 1.5, G[3]); p.R(1.5, 3, 15, 0.5, G[0]);
  for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10 + 0.3; p.L(9 + Math.cos(a) * 3.5, 10 + Math.sin(a) * 3.5, 9 + Math.cos(a) * 6.6, 10 + Math.sin(a) * 6.6, G[2], 0.5); }
  layer(p, (q) => star(q, 9, 10, 5.4, 2.3, G[0]));
  lit(p, 0.86, (q) => q.P([[9, 10], [9, 16], [15, 16], [15, 8]], WHITE), [G[0]]);
  p.R(4.5, 17.25, 9, 0.5, G[4]); p.R(6, 18.25, 6, 0.5, G[3]);
  p.P([[16.5, 21], [13.5, 21], [16.5, 18]], G[4]); p.L(13.5, 20.5, 16, 18, G[2], 0.5);
  p.E(3, 2.3, 0.6, 0.6, G[0]); p.E(15, 2.3, 0.6, 0.6, G[0]);
  return fin(p);
}

function rug() {
  const p = new HPX(40, 6);
  p.E(20, 3, 18.5, 2.3, G[2]);
  lit(p, 0.78, (m) => { m.E(20, 3, 18.5, 2.3, WHITE); m.E(20, 2.4, 18.5, 2.3, null); });
  arc(p, 20, 2.9, 16, 0, TAU, G[0], 0.5, 1.7); p.E(20, 2.9, 14, 1.2, G[1]);
  for (let x = 10; x <= 30; x += 5) p.P([[x - 1.5, 2.9], [x, 2.3], [x + 1.5, 2.9], [x, 3.5]], x === 20 ? G[0] : G[3]);
  return fin(p, 1);
}

function shelf() {
  const p = new HPX(30, 34);
  p.R(1, 1, 28, 32, WD); p.R(1, 1, 28, 1, WH); p.R(1, 1, 1, 32, WL); p.R(28, 1, 1, 32, WS); p.R(1, 31.5, 28, 1.5, WS);
  p.R(3, 3, 24, 28.5, '#4a2f14'); p.R(3, 3, 24, 1, '#35200c'); p.R(3, 13, 24, 1, '#35200c'); p.R(3, 23, 24, 1, '#35200c');
  p.R(3, 11.5, 24, 1.5, WL); p.R(3, 11.5, 24, 0.5, WH); p.R(3, 21.5, 24, 1.5, WL); p.R(3, 21.5, 24, 0.5, WH);
  // trophies
  layer(p, (q) => { q.R(5.25, 5, 1, 2, GD); q.R(11.25, 5, 1, 2, GD); q.P([[6, 4.5], [11.5, 4.5], [10.5, 8], [7.25, 8]], GD); q.R(8.25, 8, 1, 1.5, GDD); q.R(7, 9.5, 3.5, 2, '#8a5a2b'); });
  p.R(6.75, 5, 1, 2.5, GDL); p.R(10, 5, 0.5, 2.5, GDD); p.R(7.5, 10.2, 2.5, 0.5, GD);
  layer(p, (q) => { star(q, 17, 6.6, 3, 1.3, GD); q.R(16.5, 9, 1, 1, GDD); q.R(15, 10, 4, 1.5, STD); });
  p.L(15.6, 6, 17, 4.6, GDL, 0.5);
  layer(p, (q) => { q.E(23.6, 6.4, 2.3, 2.3, '#5fc8f2'); q.R(23.1, 8.5, 1, 1.5, STL); q.R(21.6, 10, 4, 1.5, STL); });
  p.E(22.8, 5.6, 1, 0.8, '#4fd35a'); p.E(24.4, 7.2, 0.8, 0.6, '#4fd35a'); p.D(22.5, 5, WHITE);
  // a row of books
  const BK = ['#e0453a', '#3f8cff', GD, '#4fd35a', '#a05cff', '#ff8a2e', '#3fb8a8', '#f06aa8'];
  let x = 3.5;
  [[2, 7.5, 0], [1.5, 6.5, 1], [2.5, 8, 2], [2, 7, 3], [1.5, 7.5, 4], [2, 6, 5], [2.5, 7.5, 6], [1.5, 6.5, 0]].forEach(([w, h, ci]) => {
    const c = BK[ci], y = 21.5 - h;
    p.R(x, y, w, h, c); p.R(x, y, 0.5, h, lighten(c, 1.35)); p.R(x + w - 0.5, y, 0.5, h, shade(c, 0.6)); p.R(x + 0.5, y + 1.5, w - 1, 0.5, lighten(c, 1.6)); p.R(x + 0.5, y + h - 2, w - 1, 0.5, shade(c, 0.75));
    x += w;
  });
  layer(p, (q) => q.P([[20, 21.5], [22, 21.5], [25.5, 15.5], [23.5, 14.6]], BK[7]), 0); p.L(22.5, 21, 25.5, 15.8, shade(BK[7], 0.6), 0.5); p.L(23.3, 16, 24.6, 16.6, lighten(BK[7], 1.6), 0.5);
  // bottom shelf: a pile of books, a toy rocket, a box
  [[4, 29.5, 8.5, '#3f8cff'], [4.5, 27.5, 7.5, '#ff8a2e'], [5, 25.8, 6.5, '#4fd35a']].forEach(([bx, by, bw, c]) => { p.R(bx, by, bw, 1.8, c); p.R(bx, by, bw, 0.5, lighten(c, 1.4)); p.R(bx + bw - 1.5, by + 0.5, 1.5, 1, '#fff4dc'); p.R(bx, by + 1.5, bw, 0.5, shade(c, 0.6)); });
  layer(p, (q) => { q.P([[16, 31.5], [16, 27.5], [17.25, 25], [18.5, 27.5], [18.5, 31.5]], '#f4f4fa'); q.P([[15, 31.5], [16, 29], [16, 31.5]], '#e0453a'); q.P([[19.5, 31.5], [18.5, 29], [18.5, 31.5]], '#e0453a'); });
  p.P([[16.25, 27.5], [17.25, 25.2], [18.25, 27.5]], '#e0453a'); p.E(17.25, 28.8, 0.7, 0.7, '#3fd8ff');
  layer(p, (q) => { q.R(21.5, 27, 5, 4.5, '#c98a48'); q.R(21.5, 27, 5, 1, '#e0aa66'); }); p.R(23.5, 27, 1, 4.5, '#fff4dc');
  return fin(p);
}

function lamp() {
  const p = new HPX(12, 30);
  layer(p, (q) => { q.R(5.5, 10, 1, 18, STL); q.E(6, 28, 4.2, 1, STD); q.R(3, 27.5, 6, 0.5, ST); });
  p.R(5.5, 10, 0.5, 17, STH); p.L(8.25, 10, 8.25, 13, STH, 0.5); p.E(8.25, 13.6, 0.6, 0.6, GD);
  layer(p, (q) => { q.P([[3.5, 2], [8.5, 2], [10.5, 10], [1.5, 10]], '#ffe59a'); });
  inside(p, '#ffe59a', (q) => { q.R(1, 6.5, 10, 4, '#fff6cc'); q.R(1, 9, 10, 1, WHITE); q.P([[8.5, 2], [10.5, 10], [9, 10], [7.5, 2]], '#f2c868'); });
  p.R(3.5, 2, 5, 0.5, '#d9a441'); p.R(1.5, 10, 9, 0.5, '#d9a441');
  return fin(p);
}

function plantpot() {
  const p = new HPX(14, 22);
  const L1 = '#3fae3a', L2 = '#8ada5e', L3 = '#2a8030';
  const leaf = (q, tip, c1, c2, col) => {
    lens(q, [7, 14], tip, c1, c2, col);
    lit(q, 0.78, (m) => lens(m, [7, 14], tip, [(7 + tip[0]) / 2, (14 + tip[1]) / 2], c2, WHITE));
    q.L(7, 13.6, tip[0], tip[1], L2, 0.5);
  };
  layer(p, (q) => leaf(q, [1.6, 8.4], [1.4, 12.6], [5.6, 9], L3), 1, '#16441e');
  layer(p, (q) => leaf(q, [12.6, 8], [8.6, 8.6], [12.6, 12.6], L3), 1, '#16441e');
  layer(p, (q) => leaf(q, [3.4, 2.6], [2.2, 8.6], [7, 7], L1), 1, '#16441e');
  layer(p, (q) => leaf(q, [11.2, 3], [7.2, 6.6], [11.8, 9], L1), 1, '#16441e');
  layer(p, (q) => leaf(q, [7.4, 1], [4.8, 7], [9.6, 7.4], '#58c448'), 1, '#16441e');
  layer(p, (q) => { q.P([[3.5, 15], [10.5, 15], [9.6, 21], [4.4, 21]], '#c8643a'); q.R(2.5, 13.5, 9, 2, '#e0804a'); });
  p.R(2.5, 13.5, 9, 0.5, '#ffa870'); p.R(3, 15.5, 8, 0.5, '#8a3c1c'); lit(p, 0.8, (q) => q.R(8.5, 15, 3, 6, WHITE), ['#c8643a']); p.R(4.6, 16.5, 0.5, 4, '#e0804a');
  return fin(p);
}

/** A sofa in greys (tintable). */
function sofa() {
  const p = new HPX(48, 22);
  p.R(5, 19, 2, 2, G[5]); p.R(41, 19, 2, 2, G[5]);
  layer(p, (q) => { rrect(q, 5, 2, 38, 14, 3, G[3]); q.R(7, 2, 34, 0.5, G[2]); });
  [7.5, 24.5].forEach((x) => layer(p, (q) => { rrect(q, x, 3.5, 16, 9.5, 2.5, G[1]); q.R(x + 2, 3.5, 12, 0.5, G[0]); tone(q, x, 11, 16, 2, 0.9); q.E(x + 8, 8, 0.6, 0.6, G[3]); }));
  layer(p, (q) => { q.R(6, 16, 36, 3.5, G[3]); q.R(6, 18.5, 36, 1, G[4]); });
  [7, 24.5].forEach((x) => layer(p, (q) => { rrect(q, x, 11.5, 16.5, 5, 1.5, G[0]); tone(q, x, 15, 16.5, 1.5, 0.86); }));
  [1.5, 40.5].forEach((x) => layer(p, (q) => { rrect(q, x, 7, 6, 12.5, 2.5, G[2]); q.R(x + 1.5, 7.5, 3, 0.5, G[0]); q.R(x + 1, 8, 1, 9, G[1]); tone(q, x + 4.5, 8, 1.5, 11.5, 0.86); }));
  layer(p, (q) => { q.P([[32.5, 7], [38, 5.8], [39.4, 11.2], [33.9, 12.4]], G[0]); });
  star(p, 36, 9.1, 1.7, 0.75, G[3]);
  return fin(p);
}

function chair() {
  const p = new HPX(14, 20);
  layer(p, (q) => { q.P([[1.5, 1.5], [3.5, 1.5], [4.2, 19], [2.2, 19]], WD); q.R(10, 12, 2, 7, WD); q.R(4, 15.5, 6.5, 1, WS); });
  p.L(2, 2, 2.7, 18.5, WL, 0.5); p.R(10, 12, 0.5, 7, WL);
  layer(p, (q) => { q.R(3.5, 3.5, 1.5, 1.5, WS); q.R(3.5, 6.5, 1.5, 1.5, WS); }, 0);
  layer(p, (q) => { q.R(2.5, 10.5, 10, 2, WL); q.R(2.5, 10.5, 10, 0.5, WH); q.R(2.5, 12, 10, 0.5, WS); });
  layer(p, (q) => { rrect(q, 4, 8.8, 8, 2, 1, '#e0453a'); q.R(5, 8.8, 6, 0.5, '#ff8a70'); });
  return fin(p);
}

function locker() {
  const p = new HPX(18, 36);
  const B = '#5f8fd0', BL = '#8fb8ee', BD = '#3f68a8', BK = '#2a4a80';
  p.R(2.5, 33.5, 2.5, 1.5, STD); p.R(13, 33.5, 2.5, 1.5, STD);
  layer(p, (q) => { q.R(1.5, 1, 15, 33, B); q.R(1.5, 1, 15, 1, BL); q.R(1.5, 1, 1, 33, BL); q.R(15.5, 2, 1, 32, BD); q.R(1.5, 33, 15, 1, BD); });
  // door
  p.R(3.5, 3.5, 11, 28.5, '#6c9cdc'); p.R(3.5, 3.5, 11, 0.5, BD); p.R(3.5, 3.5, 0.5, 28.5, BD); p.R(3.5, 31.5, 11, 0.5, BL); p.R(14, 3.5, 0.5, 28.5, BL);
  for (let i = 0; i < 4; i++) { p.R(5.5, 5.5 + i * 1.5, 7, 0.5, BK); p.R(5.5, 6 + i * 1.5, 7, 0.5, BL); }
  layer(p, (q) => q.R(5.5, 13, 7, 3, '#fff4dc')); p.R(6.5, 14, 3, 0.5, STD); p.R(6.5, 15, 4.5, 0.5, STL);
  layer(p, (q) => { q.R(12, 18.5, 1.5, 4.5, STH); }); p.D(12, 18.5, WHITE); p.R(12.25, 24.2, 1, 1, BK);
  layer(p, (q) => star(q, 7.5, 21.5, 2.6, 1.15, GD)); p.L(6.4, 21, 7.4, 19.8, GDL, 0.5);
  layer(p, (q) => { q.E(6.4, 27, 1.2, 1.2, '#ff6fa8'); q.E(8.2, 27, 1.2, 1.2, '#ff6fa8'); q.P([[5.2, 27.4], [9.4, 27.4], [7.3, 30]], '#ff6fa8'); }); p.D(6, 26.5, WHITE);
  p.L(11, 26.5, 12.5, 29.5, BL, 0.5); p.L(4.5, 9.5, 5, 11.5, '#86b2ea', 0.5);
  return fin(p);
}

function tableHQ() {
  const p = new HPX(110, 26);
  const T = '#2c3558', TL = '#4c5a8c', TD = '#1c2340', CY = '#5fe0ff';
  [20, 78].forEach((x) => {
    layer(p, (q) => { q.P([[x, 18.5], [x + 12, 18.5], [x + 10, 24], [x + 2, 24]], STD); q.R(x - 2, 23.5, 16, 1.5, ST); q.R(x - 2, 23.5, 16, 0.5, STL); });
    p.R(x + 5.5, 19.5, 1, 3.5, CY); p.L(x + 1.5, 19, x + 3, 23.5, ST, 0.5);
  });
  layer(p, (q) => { rrect(q, 1.5, 14.5, 107, 4, 1.5, T); q.R(3, 14.5, 104, 1, TL); q.R(3, 17.5, 104, 1, TD); });
  for (let x = 6; x < 105; x += 7) p.R(x, 16.5, 5, 0.5, x > 40 && x < 68 ? WHITE : CY);
  // things on the table
  layer(p, (q) => { q.P([[11, 14.5], [18, 14.5], [19.5, 11.5], [12.5, 11.5]], '#3a4470'); }); p.P([[12.2, 14], [17.6, 14], [18.6, 12], [13.2, 12]], CY); p.L(13.5, 13.5, 16, 12.5, WHITE, 0.5);
  layer(p, (q) => { q.R(27, 12, 3, 2.5, '#fff4dc'); q.R(30, 12.5, 1, 1.5, '#fff4dc'); }); p.R(27, 12, 3, 0.5, '#8a5a2b');
  layer(p, (q) => { q.R(36, 13.5, 7, 1, WHITE); q.R(37, 13, 7, 0.5, '#e6ecfa'); }, 1); p.R(37.5, 13.75, 4, 0.5, STL);
  layer(p, (q) => { q.R(70, 13.5, 6.5, 1, WHITE); }, 1); p.R(71, 13.75, 3, 0.5, STL);
  layer(p, (q) => { q.R(81, 11.5, 3, 3, '#e0453a'); q.R(84, 12.25, 1, 1.5, '#e0453a'); }); p.R(81, 11.5, 3, 0.5, '#ff8a70');
  layer(p, (q) => { q.P([[92, 14.5], [99, 14.5], [97.5, 11.5], [90.5, 11.5]], '#3a4470'); }); p.P([[92.4, 14], [97.8, 14], [96.8, 12], [91.4, 12]], '#7dff9a'); p.R(93, 13, 3, 0.5, '#1f8a4a');
  // holo projector
  layer(p, (q) => { q.P([[49.5, 14.5], [60.5, 14.5], [58.5, 12.5], [51.5, 12.5]], STL); q.R(52.5, 12, 5, 0.5, STH); });
  p.R(53, 12, 4, 0.5, WHITE); p.R(51, 13.5, 8, 0.5, ST);
  fin(p);
  // the glowing globe (no dark edge: it is made of light)
  for (let y = 10.5; y < 12; y += 0.5) for (let x = 52; x < 58; x += 0.5) if ((Math.round(x * 2) + Math.round(y * 2)) % 2 === 0 && Math.abs(x - 54.75) < 1.5 + (12 - y) * 1.6) p.D(x, y, '#8feaff');
  p.E(55, 6, 5.6, 5.6, '#2f9fe0'); p.E(55, 6, 5, 5, '#1f7fd0'); p.E(54, 5, 3.8, 3.8, '#2f9fe0');
  inside(p, ['#1f7fd0', '#2f9fe0'], (q) => {
    q.E(53, 4.5, 1.8, 1.4, '#7dffb8'); q.E(56.8, 6.5, 1.6, 2, '#7dffb8'); q.E(52.6, 8.2, 1.2, 0.8, '#7dffb8'); q.E(55.5, 2.6, 1.2, 0.6, '#7dffb8');
  });
  arc(p, 55, 6, 5.2, 0, TAU, '#9ff4ff', 0.5); arc(p, 55, 6, 2.4, 0, TAU, '#8feaff', 0.5, 5.2); p.R(49.8, 6, 10.5, 0.5, '#8feaff'); arc(p, 55, 6, 5, 0.5, 2.64, '#8feaff', 0.5, 2); arc(p, 55, 6, 5, 3.64, 5.78, '#8feaff', 0.5, 2);
  p.E(52.6, 3.4, 1, 0.7, WHITE);
  glint(p, 62.5, 2.5, 1, '#bff6ff'); p.D(47.5, 4, '#bff6ff'); p.D(62, 9.5, '#8feaff'); p.D(48, 9, '#8feaff');
  return p;
}

/** The big wall monitor. f 0: the team emblem; f 1: a red alert. */
function screen(f) {
  const p = new HPX(72, 44);
  layer(p, (q) => { q.R(29, 39.5, 14, 3, ST); q.R(29, 42, 14, 0.5, STD); });
  layer(p, (q) => { rrect(q, 1, 1, 70, 39, 2.5, STD); tone(q, 3, 1, 66, 1, 1.5); tone(q, 1, 3, 1, 34, 1.3); tone(q, 3, 38.5, 66, 1.5, 0.8); });
  p.R(3.5, 3.5, 65, 34, INK);
  [[6, 38.4], [8, 38.4], [10, 38.4]].forEach(([x, y]) => p.R(x, y, 1, 0.5, ST));
  p.R(65, 38.25, 2, 1, f ? '#ff4d4d' : '#4dff88');
  if (!f) {
    const BG = '#12205c', GR = '#1b2f7c', CY = '#5fe0ff';
    p.R(4, 4, 64, 33, BG); p.E(36, 20.5, 22, 15, '#172a70');
    for (let x = 12; x < 68; x += 8) p.R(x, 4, 0.5, 33, GR);
    for (let y = 8.5; y < 37; y += 8) p.R(4, y, 64, 0.5, GR);
    // team emblem: a circle with a check mark
    layer(p, (q) => q.E(36, 20.5, 12.5, 12.5, GD));
    p.E(36, 20.5, 10.6, 10.6, GDD); p.E(36, 20.5, 10, 10, '#1b2a8a'); p.E(33, 16.5, 5.5, 3.5, '#2a40b0');
    arc(p, 36, 20.5, 11.6, Math.PI * 0.95, Math.PI * 1.6, GDL, 1);
    layer(p, (q) => { q.L(30, 20.5, 34, 25, GD, 2); q.L(34, 25, 43.5, 13.5, WHITE, 2); });
    p.L(30, 20, 33.4, 23.8, GDL, 0.5); p.L(34.6, 26, 44, 14.6, '#c4d0f0', 0.5);
    // read-outs at the sides
    arc(p, 12.5, 11.5, 5, 0, TAU, CY, 0.5); arc(p, 12.5, 11.5, 2.5, 0, TAU, '#2f6fc0', 0.5); p.L(12.5, 11.5, 16, 8.5, '#7dff9a', 0.5); p.R(10.5, 12.5, 1, 1, '#ff6b6b'); p.R(14, 13.5, 1, 1, '#7dff9a');
    [[7, 5], [10, 8], [13, 3.5], [16, 6.5]].forEach(([x, h]) => { p.R(x, 34 - h, 2, h, CY); p.R(x, 34 - h, 2, 0.5, WHITE); });
    p.R(6, 34, 14, 0.5, '#2f6fc0');
    path(p, [[53, 12], [55, 9], [57, 13], [59, 8], [61, 12.5], [63, 10], [65.5, 11.5]], '#7dff9a', 0.5); p.R(53, 14.5, 13, 0.5, '#2f6fc0');
    [[10, CY], [7, '#3f8cff'], [12, CY], [5, '#ffd23f'], [9, '#3f8cff']].forEach(([w, c], i) => { p.R(53, 19 + i * 3, 1, 1, c); p.R(55, 19.25 + i * 3, w, 0.5, c); });
    lit(p, 1.12, (q) => q.P([[4, 4], [26, 4], [4, 26]], WHITE));
    for (let y = 4.5; y < 37; y += 1) tone(p, 4, y, 64, 0.5, 0.93);
  } else {
    p.R(4, 4, 64, 33, '#a80e1e'); p.E(36, 20.5, 30, 16.2, '#cc1c2c'); p.E(36, 20.5, 20, 12.5, '#ec3a3a'); p.E(36, 20.5, 12, 8, '#ff6a5a');
    for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12 + 0.26; p.L(36 + Math.cos(a) * 17, 20.5 + Math.sin(a) * 10, 36 + Math.cos(a) * 27, 20.5 + Math.sin(a) * 13, '#ffb0a0', 0.5); }
    // hazard stripes top and bottom
    [4, 33.5].forEach((y) => {
      p.R(4, y, 64, 3.5, GD);
      inside(p, GD, (q) => { for (let x = 0; x < 72; x += 6) q.P([[x, y + 3.5], [x + 3, y + 3.5], [x + 6, y], [x + 3, y]], '#2a0a12'); });
    });
    // warning sign
    layer(p, (q) => q.P([[36, 8.5], [48.5, 31], [23.5, 31]], GD), 2);
    p.P([[36, 11.5], [45.6, 29.4], [26.4, 29.4]], '#fff3a0'); p.P([[36, 13.5], [44, 28.6], [28, 28.6]], GD);
    p.P([[34.4, 16], [37.6, 16], [36.9, 24], [35.1, 24]], INK); p.E(36, 26.4, 1.3, 1.3, INK);
    [[9, 14], [9, 27], [63, 14], [63, 27]].forEach(([x, y]) => { p.E(x, y, 2.2, 2.2, '#ffe0d8'); p.E(x, y, 1.2, 1.2, WHITE); });
    for (let y = 4.5; y < 37; y += 1) tone(p, 4, y, 64, 0.5, 0.94);
  }
  return fin(p);
}

function windowBase() {
  const p = new HPX(28, 28);
  const F = '#f4ead8', FS = '#cdbf9f', FL = '#fffaf0';
  layer(p, (q) => { q.R(2.5, 1.5, 23, 22.5, F); q.R(2.5, 1.5, 23, 1, FL); q.R(2.5, 1.5, 1, 22, FL); q.R(24.5, 2.5, 1, 21.5, FS); });
  // sky
  p.R(4.5, 3.5, 19, 18.5, INK);
  ['#3f94f0', '#56a6f4', '#74baf8', '#96cefb', '#b8e0ff'].forEach((c, i) => p.R(5, 4 + i * 3.5, 18, 3.5, c));
  p.R(5, 21, 18, 0.5, '#b8e0ff');
  p.E(9, 22.5, 7, 3, '#6cc24a'); p.E(20, 23, 6, 2.6, '#58b03e');
  // cloud
  p.E(11, 10.4, 3.2, 1.8, WHITE); p.E(14.6, 9.4, 3, 2.4, WHITE); p.E(17.8, 10.8, 2.8, 1.6, WHITE); p.R(9, 11.5, 10.5, 1, '#d8ecff'); p.R(8.5, 12, 11, 0.5, '#b8e0ff');
  p.E(8, 16.6, 1.8, 0.9, WHITE); p.E(9.8, 16.2, 1.5, 1, WHITE);
  // bars
  p.R(13.5, 3.5, 1.5, 18.5, F); p.R(14.5, 3.5, 0.5, 18.5, FS); p.R(4.5, 12.5, 19, 1.5, F); p.R(4.5, 13.5, 19, 0.5, FS);
  p.R(4.5, 22, 19, 2, F); p.R(2.5, 3.5, 2, 20, F); p.R(2.5, 2.5, 1, 21, FL); p.R(23.5, 3.5, 2, 20.5, F); p.R(24.5, 2.5, 1, 21.5, FS); p.R(4.5, 3, 19, 0.5, FS); p.R(23, 3.5, 0.5, 18.5, FS);
  p.L(6, 8.5, 9, 5.5, WHITE, 0.5); p.L(6.5, 10.5, 8, 9, '#d8ecff', 0.5); p.L(16.5, 20, 18.5, 18, '#d8f0ff', 0.5);
  // sill
  layer(p, (q) => { q.R(1, 23.5, 26, 3, F); q.R(1, 23.5, 26, 1, FL); q.R(1, 25.5, 26, 1, FS); });
  return fin(p);
}

// ================================================================ HUD
/** A leaf-like shape from a to b: one side bends towards c1, the other towards c2. */
function lens(p, a, b, c1, c2, col) {
  const pts = [], q = (s, m, e, t) => [(1 - t) * (1 - t) * s[0] + 2 * (1 - t) * t * m[0] + t * t * e[0], (1 - t) * (1 - t) * s[1] + 2 * (1 - t) * t * m[1] + t * t * e[1]];
  for (let i = 0; i < 10; i++) pts.push(q(a, c1, b, i / 10));
  for (let i = 0; i < 10; i++) pts.push(q(b, c2, a, i / 10));
  return p.P(pts, col);
}
/** Give a shape a light upper-left edge and a dark lower-right edge. shape(m, dx, dy, c) paints it moved by dx, dy. */
function emboss(p, shape, only, d = 0.5, fl = 1.3, fd = 0.78) {
  lit(p, fd, (m) => { shape(m, 0, 0, WHITE); shape(m, -d, -d, null); }, only);
  lit(p, fl, (m) => { shape(m, 0, 0, WHITE); shape(m, d, d, null); }, only);
  return p;
}
const dropShape = (m, dx, dy, c) => { m.E(6 + dx, 7.5 + dy, 3.7, 3.7, c); m.P([[2.5 + dx, 6.4 + dy], [6 + dx, 0.6 + dy], [9.5 + dx, 6.4 + dy]], c); };

const ICONS = [
  function flame() {
    const p = new HPX(12, 12), R1 = '#f0421c', O1 = '#ff9a1f', Y1 = '#ffe14d';
    p.E(6, 7.7, 3.7, 3.6, R1); p.P([[2.5, 6.6], [5.2, 3.8], [6.4, 0.6], [8.6, 3.6], [9.6, 6.8]], R1);
    p.P([[2.4, 7.4], [2, 3.4], [4.4, 5.6]], R1); p.P([[9.6, 7], [10.2, 4], [8.4, 5.4]], R1);
    p.E(6, 8.5, 2.5, 2.6, O1); p.P([[3.7, 7.8], [6.2, 3.4], [8.3, 7.8]], O1);
    p.E(6, 9.2, 1.4, 1.7, Y1); p.P([[4.8, 8.8], [6, 6], [7.2, 8.8]], Y1); p.E(6, 9.8, 0.6, 0.8, WHITE);
    return fin(p, 1);
  },
  function water() {
    const p = new HPX(12, 12), B1 = '#2f9cf4';
    dropShape(p, 0, 0, B1);
    lit(p, 0.74, (m) => { dropShape(m, 0, 0, WHITE); dropShape(m, -1, -1, null); });
    arc(p, 6, 7.5, 2.5, Math.PI * 0.75, Math.PI * 1.2, '#bfe8ff', 0.5); p.E(4.7, 6, 0.6, 1, '#e8f8ff'); p.L(5.4, 3, 4.6, 4.4, '#8fd0ff', 0.5);
    return fin(p, 1);
  },
  function bolt() {
    const p = new HPX(12, 12), B = '#3f8cff';
    p.P([[7.6, 0.6], [2.4, 7], [5.4, 7], [3.8, 11.4], [9.8, 4.8], [6.8, 4.8], [8.8, 0.6]], B);
    lit(p, 0.76, (m) => m.P([[9.8, 4.8], [3.8, 11.4], [6.6, 6.4], [7.4, 4.9]], WHITE));
    p.L(7.5, 1.4, 3.6, 6.3, '#b8ecff', 0.5); p.L(5.8, 7.2, 5, 9.4, '#b8ecff', 0.5); p.L(7.8, 1.4, 5.2, 4.8, '#e8faff', 0.5);
    return fin(p, 1);
  },
  function leaf() {
    const p = new HPX(12, 12), GR = '#4fc23a';
    p.L(2.6, 9.4, 1, 11, WS, 1);
    lens(p, [2.2, 9.8], [10.8, 1.2], [2, 2], [10, 10], GR);
    lit(p, 0.76, (m) => lens(m, [2.2, 9.8], [10.8, 1.2], [6.5, 5.5], [10, 10], WHITE));
    p.L(2.6, 9.4, 10, 2, '#1f7a2a', 0.5);
    [[4.5, 7.5, 3.8, 5.2], [6.2, 5.8, 5.4, 3.4], [8, 4, 7.4, 2.2]].forEach(([x0, y0, x1, y1]) => p.L(x0, y0, x1, y1, '#a8ee78', 0.5));
    [[5, 7, 7.2, 8], [6.8, 5.2, 9, 6]].forEach(([x0, y0, x1, y1]) => p.L(x0, y0, x1, y1, '#1f7a2a', 0.5));
    return fin(p, 1);
  },
  function rainbow() {
    const p = new HPX(12, 12), RB = ['#ff4d4d', '#ff9a2e', '#ffe14d', '#4fd35a', '#3f8cff', '#a05cff'];
    for (let y = 0; y < 19; y++) for (let x = 0; x < 24; x++) { const d = Math.hypot(x + 0.5 - 12, y + 0.5 - 19) / 2, b = Math.floor((5.7 - d) / 0.75); if (b >= 0 && b < 6) p.set(x, y, RB[b]); }
    layer(p, (q) => { q.E(2.3, 9.6, 2, 1.5, WHITE); q.E(3.6, 10.2, 1.3, 1, WHITE); q.E(9.7, 9.6, 2, 1.5, WHITE); q.E(8.4, 10.2, 1.3, 1, WHITE); });
    p.R(1, 10.5, 3.5, 0.5, '#c4e0f8'); p.R(7.5, 10.5, 3.5, 0.5, '#c4e0f8');
    return fin(p, 1);
  },
  function wind() {
    const p = new HPX(12, 12), C = '#bfeeff';
    const curl = (q, c, t, d) => {
      q.L(1, 6.9 + d, 7.4, 6.9 + d, c, t); arc(q, 7.4, 4.6 + d, 2.3, Math.PI / 2, -Math.PI * 0.9, c, t);
      q.L(2.6, 9.3 + d, 8.6, 9.3 + d, c, t); arc(q, 8.6, 10.2 + d, 0.9, -Math.PI / 2, Math.PI * 0.6, c, t);
      q.L(1.6, 4.4 + d, 3.8, 4.4 + d, c, t);
    };
    curl(p, C, 1, 0); curl(p, WHITE, 0.5, -0.25);
    return fin(p, 1);
  },
  function snow() {
    const p = new HPX(12, 12), C = '#bfeaff';
    for (let k = 0; k < 6; k++) {
      const a = (k * TAU) / 6 + Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
      p.L(6, 6, 6 + c * 5, 6 + s * 5, C, 1);
      [-1, 1].forEach((d) => { const b = a + d * 0.9; p.L(6 + c * 3, 6 + s * 3, 6 + c * 3 + Math.cos(b) * 1.7, 6 + s * 3 + Math.sin(b) * 1.7, C, 0.5); });
    }
    for (let k = 0; k < 6; k++) { const a = (k * TAU) / 6 + Math.PI / 2; p.L(6, 6, 6 + Math.cos(a) * 4.8, 6 + Math.sin(a) * 4.8, WHITE, 0.5); }
    p.E(6, 6, 1.1, 1.1, WHITE); p.D(5.75, 5.75, '#8fd0ff');
    return fin(p, 1);
  },
  function sun() {
    const p = new HPX(12, 12);
    for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8, P = (r, d) => [6 + Math.cos(a + d) * r, 6 + Math.sin(a + d) * r]; p.P([P(3, -0.34), P(5.6, 0), P(3, 0.34)], '#ff9a1f'); }
    p.E(6, 6, 3.5, 3.5, GD); lit(p, 0.86, (m) => { m.E(6, 6, 3.5, 3.5, WHITE); m.E(5.4, 5.4, 3.3, 3.3, null); }, [GD]);
    p.E(5.2, 5.2, 1.7, 1.7, GDL); p.E(4.8, 4.8, 0.7, 0.7, WHITE);
    return fin(p, 1);
  },
  function rock() {
    const p = new HPX(12, 12), C = '#9a8f88';
    const pts = [[1, 9.4], [2, 5], [4.8, 1.8], [8.4, 2.2], [10.8, 5.6], [10.6, 9.6], [6.4, 11]];
    p.P(pts, C);
    p.P([[2, 5], [4.8, 1.8], [8.4, 2.2], [6.6, 5], [3.6, 5.8]], '#c6bcb4'); p.P([[4.8, 1.8], [8.4, 2.2], [6.8, 3.2]], '#e2dad2');
    p.P([[6.6, 5], [8.4, 2.2], [10.8, 5.6], [10.6, 9.6], [8, 8.2]], '#756a64'); p.P([[1, 9.4], [3.6, 5.8], [6.6, 5], [8, 8.2], [6.4, 11]], C);
    p.L(3.6, 5.8, 5.2, 8.6, '#5e544e', 0.5); p.L(5.2, 8.6, 4.6, 10.2, '#5e544e', 0.5); p.L(8, 8.2, 6.4, 11, '#5e544e', 0.5);
    p.D(3, 8, '#b8aea6'); p.D(7, 9.5, '#b8aea6'); p.D(9, 6, '#8a7f78');
    return fin(p, 1);
  },
  function note() {
    const p = new HPX(12, 12), N = '#b56cff';
    tell(p, 3.4, 9.3, 2.2, 1.7, -0.4, N); tell(p, 8.6, 8.1, 2.2, 1.7, -0.4, N);
    p.R(4.5, 2.6, 1, 6.8, N); p.R(9.7, 1.4, 1, 6.8, N); p.P([[4.5, 2.6], [10.7, 1.2], [10.7, 3.4], [4.5, 4.8]], N);
    lit(p, 0.74, (m) => { tell(m, 3.8, 9.8, 2, 1.3, -0.4, WHITE); tell(m, 9, 8.6, 2, 1.3, -0.4, WHITE); m.P([[4.5, 4], [10.7, 2.6], [10.7, 3.4], [4.5, 4.8]], WHITE); });
    p.E(2.8, 8.7, 0.8, 0.5, '#ecd8ff'); p.E(8, 7.5, 0.8, 0.5, '#ecd8ff'); p.L(5, 2.9, 10.2, 1.7, '#ecd8ff', 0.5);
    return fin(p, 1);
  },
  function magma() {
    const p = new HPX(12, 12), M = '#ff5a1f', CR = '#5a2218';
    dropShape(p, 0, 0, M);
    inside(p, M, (q) => { q.E(5.6, 7.2, 2.4, 2.7, '#ffa01f'); q.E(5.4, 7, 1.3, 1.7, '#ffe14d'); q.E(5.2, 6.6, 0.5, 0.8, WHITE); });
    inside(p, [M, '#ffa01f'], (q) => {
      q.P([[5.4, 11.4], [10, 9.6], [10, 6], [8.4, 7.4], [8, 9.4], [6, 10.2]], CR); q.P([[2, 6.4], [3.5, 5.6], [3.1, 8.4], [4.2, 10.2], [2.2, 9.6]], CR);
      q.P([[5.2, 1.6], [6.8, 1.6], [7.6, 4], [6.2, 3.2]], CR);
    });
    lit(p, 1.5, (m) => { m.L(8.6, 8.6, 9.6, 7.6, WHITE, 0.5); m.L(2.8, 8.8, 2.6, 7.4, WHITE, 0.5); }, [CR]);
    p.D(7.5, 6, '#ffe14d'); p.D(4, 4.5, '#ffe14d');
    return fin(p, 1);
  },
  function amber() {
    const p = new HPX(12, 12);
    p.P([[6, 0.6], [10.8, 3.3], [10.8, 8.7], [6, 11.4], [1.2, 8.7], [1.2, 3.3]], '#ffb22e');
    p.P([[6, 0.6], [1.2, 3.3], [3, 4.3], [6, 2.6]], '#fff0a8'); p.P([[6, 0.6], [10.8, 3.3], [9, 4.3], [6, 2.6]], '#ffd870');
    p.P([[1.2, 3.3], [1.2, 8.7], [3, 7.7], [3, 4.3]], '#ffc94a'); p.P([[10.8, 3.3], [10.8, 8.7], [9, 7.7], [9, 4.3]], '#e08a1a');
    p.P([[1.2, 8.7], [6, 11.4], [6, 9.4], [3, 7.7]], '#e8951f'); p.P([[6, 11.4], [10.8, 8.7], [9, 7.7], [6, 9.4]], '#c26f0c');
    p.P([[6, 2.6], [9, 4.3], [9, 7.7], [6, 9.4], [3, 7.7], [3, 4.3]], '#ffd15e');
    // a tiny bug caught inside
    [[4.8, 5.4, 4, 4.8], [4.8, 6.4, 3.8, 6.4], [4.9, 7.2, 4.1, 8], [7.2, 5.4, 8, 4.8], [7.2, 6.4, 8.2, 6.4], [7.1, 7.2, 7.9, 8]].forEach(([a, b, c, d]) => p.L(a, b, c, d, '#8a4a12', 0.5));
    p.E(6, 6.6, 1, 1.5, '#4a2808'); p.E(6, 4.8, 0.7, 0.6, '#4a2808'); p.D(5.5, 6, '#a86a2a');
    p.L(3.6, 4.6, 5, 3.8, WHITE, 0.5); p.D(2, 4, WHITE);
    return fin(p, 1);
  },
  function footprint() {
    const p = new HPX(12, 12), F = '#63c96a';
    [[2.6, 4.8, -0.5], [6, 3.2, 0], [9.4, 4.8, 0.5]].forEach(([x, y, t]) => {
      tell(p, x, y, 2.4, 1.3, -Math.PI / 2 + t, F);
      p.P([[x + Math.sin(t) * 3.4, y - Math.cos(t) * 3.4], [x + Math.sin(t) * 1.8 - Math.cos(t) * 0.8, y - Math.cos(t) * 1.8 - Math.sin(t) * 0.8], [x + Math.sin(t) * 1.8 + Math.cos(t) * 0.8, y - Math.cos(t) * 1.8 + Math.sin(t) * 0.8]], '#f4ffe0');
    });
    p.P([[3.4, 6.4], [8.6, 6.4], [8, 9], [4, 9]], F); p.E(6, 8.7, 2.7, 2.5, F);
    lit(p, 0.74, (m) => { m.E(6.5, 9.3, 2.3, 1.9, WHITE); m.E(5.6, 8.2, 2.3, 1.9, null); }, [F]);
    lit(p, 1.35, (m) => { m.E(5, 7.6, 1, 0.6, WHITE); m.E(5.6, 2.6, 0.4, 0.8, WHITE); m.E(2.4, 4.2, 0.4, 0.7, WHITE); m.E(9, 4.2, 0.4, 0.7, WHITE); }, [F]);
    return fin(p, 1);
  },
  function blaster() {
    const p = new HPX(12, 12), T = '#3fc8c0';
    layer(p, (q) => { q.P([[3.2, 7], [6.2, 7], [5.4, 11.3], [2.4, 11.3]], '#a05cff'); q.R(6.2, 7.4, 1.6, 0.5, STD); q.R(7.4, 7.4, 0.5, 1.6, STD); }, 0);
    p.R(2.8, 8, 0.5, 3, '#cfa8ff'); p.R(4.6, 8.4, 0.6, 2.9, '#6a34c0');
    layer(p, (q) => q.P([[2.6, 3.8], [5.6, 3.8], [4.6, 1.4], [2.8, 2]], '#ff5a5a'), 0);
    layer(p, (q) => { rrect(q, 0.8, 3.4, 8, 4.2, 2, T); }, 0);
    p.R(2, 3.7, 5.4, 0.5, '#b4f6f0'); lit(p, 0.78, (m) => m.R(0.8, 6.4, 8, 1.2, WHITE), [T]);
    layer(p, (q) => { q.R(8.4, 3.9, 1, 3.2, '#ff9a2e'); q.R(9.4, 4.4, 0.8, 2.2, GD); }, 0);
    p.E(10.6, 5.5, 1, 1, GDL); p.D(10.5, 5, WHITE);
    star(p, 4.6, 5.5, 1.6, 0.7, GD); p.D(4.5, 5.25, GDL);
    return fin(p, 1);
  },
  function translator() {
    const p = new HPX(12, 12), B = '#5f6fe0';
    p.R(1.8, 3.2, 0.5, 2.4, STL); p.E(2.05, 2.9, 0.6, 0.6, '#ff5a5a');
    rrect(p, 0.8, 5.2, 6.6, 6.2, 1.2, B); lit(p, 0.76, (m) => { m.R(5.9, 5.2, 1.5, 6.2, WHITE); m.R(0.8, 10.4, 6.6, 1, WHITE); }, [B]);
    p.R(1.6, 5.5, 4.4, 0.5, '#a8b4ff');
    p.R(1.8, 6.4, 4.2, 1.6, '#16203c'); path(p, [[2.2, 7.4], [2.8, 6.8], [3.4, 7.6], [4, 6.8], [4.6, 7.4], [5.4, 7]], '#7dffb8', 0.5);
    [0, 1, 2].forEach((i) => p.R(1.8, 8.6 + i * 0.75, 2.6, 0.5, '#2a3590')); p.E(5.4, 9.5, 0.7, 0.7, GD); p.D(5.25, 9.25, GDL);
    layer(p, (q) => { rrect(q, 5.2, 0.8, 6.2, 4, 1.4, WHITE); q.P([[6.4, 4.6], [8.2, 4.6], [6.6, 6.2]], WHITE); });
    [0, 1, 2].forEach((i) => p.R(6.5 + i * 1.5, 2.4, 0.9, 0.9, ['#ff5a5a', '#ffb02e', '#3f8cff'][i])); p.R(6, 4.3, 4.6, 0.5, '#d4e2f4');
    return fin(p, 1);
  },
  function woodShield() {
    const p = new HPX(12, 12), W = '#b9792a';
    p.E(6, 6, 5.4, 5.4, '#8a8f9a'); p.E(6, 6, 4.5, 4.5, W);
    inside(p, W, (q) => { [3.6, 5.2, 6.8, 8.4].forEach((x) => q.R(x - 0.25, 0, 0.5, 12, '#7a4a12')); q.R(0, 5.5, 12, 1, '#8a8f9a'); q.R(0, 6.5, 12, 0.5, '#5a5f6a'); });
    lit(p, 1.3, (m) => { m.E(6, 6, 4.5, 4.5, WHITE); m.E(6.6, 6.6, 4.5, 4.5, null); }, [W]);
    lit(p, 0.78, (m) => { m.E(6, 6, 4.5, 4.5, WHITE); m.E(5.2, 5.2, 4.5, 4.5, null); }, [W]);
    arc(p, 6, 6, 5, Math.PI * 0.9, Math.PI * 1.6, '#c8ccd6', 0.5); arc(p, 6, 6, 5, -0.1, Math.PI * 0.6, '#5a5f6a', 0.5);
    p.E(6, 6, 1.7, 1.7, '#5a5f6a'); p.E(6, 6, 1.4, 1.4, STH); p.E(5.6, 5.6, 0.6, 0.6, WHITE);
    [[6, 1.2], [6, 10.8], [1.2, 6], [10.8, 6]].forEach(([x, y]) => p.D(x - 0.25, y - 0.25, WHITE));
    return fin(p, 1);
  },
  function energyShield() {
    const p = new HPX(12, 12);
    const S = (m, k, c) => m.P([[6, 6 - 5.3 * k], [6 + 4.9 * k, 6 - 3.3 * k], [6 + 4.5 * k, 6 + 1.6 * k], [6, 6 + 5.4 * k], [6 - 4.5 * k, 6 + 1.6 * k], [6 - 4.9 * k, 6 - 3.3 * k]], c);
    S(p, 1, '#2f8cff'); S(p, 0.8, '#6fc8ff'); S(p, 0.56, '#2f8cff'); S(p, 0.42, '#b8ecff');
    lit(p, 0.8, (m) => m.R(6, 0, 6, 12, WHITE)); p.L(6, 1.2, 6, 10.8, '#e8faff', 0.5); p.L(2, 3.4, 10, 3.4, '#9fe4ff', 0.5);
    glint(p, 6, 5.6, 1.5, WHITE); p.D(2.5, 2.5, WHITE);
    return fin(p, 1, '#12348a');
  },
  function apple() {
    const p = new HPX(12, 12), R = '#e8322a';
    const A = (m, dx, dy, c) => { m.E(4.5 + dx, 7.2 + dy, 3.3, 3.8, c); m.E(7.5 + dx, 7.2 + dy, 3.3, 3.8, c); };
    A(p, 0, 0, R); lit(p, 0.74, (m) => { A(m, 0, 0, WHITE); A(m, -1, -1, null); });
    p.E(6, 4, 1.2, 0.6, '#a81c1c'); p.E(3.6, 5.8, 0.8, 1.3, '#ff9a8a'); p.D(3.25, 5, WHITE);
    p.L(6, 4.2, 6.4, 1.4, WK, 1);
    layer(p, (q) => lens(q, [6.6, 2.8], [10.4, 1.2], [8, 0.6], [9.4, 3.6], '#4fc23a'), 0); p.L(7, 2.6, 9.8, 1.6, '#a8ee78', 0.5);
    return fin(p, 1);
  },
  function pizza() {
    const p = new HPX(12, 12), CH = '#ffd04a';
    p.P([[1.4, 3], [10.6, 3], [6, 11.4]], CH); lit(p, 0.86, (m) => m.P([[10.6, 3], [6, 11.4], [7.2, 3]], WHITE), [CH]);
    [[4.3, 5], [7.5, 5.3], [5.9, 8]].forEach(([x, y]) => { p.E(x, y, 1.1, 1.1, '#d83a2a'); p.D(x - 0.5, y - 0.5, '#ff8a6a'); });
    p.D(6, 6.25, '#4fc23a'); p.D(5, 6.75, '#4fc23a'); p.D(7, 7.25, '#4fc23a'); p.D(6, 9.75, '#fff3a0'); p.D(3.25, 4, '#fff3a0'); p.D(8.75, 4.25, '#fff3a0');
    layer(p, (q) => rrect(q, 0.8, 0.8, 10.4, 2.8, 1.3, '#d9903a'), 0);
    p.R(2, 1.2, 8, 0.5, '#f6c070'); p.R(1.4, 3, 9.2, 0.5, '#a8621c');
    return fin(p, 1);
  },
  function padlock() {
    const p = new HPX(12, 12), B = '#ffc83a';
    ring(p, 6, 4.6, 3.3, 1.8, STH); p.R(2.7, 4.6, 1.5, 2, STH); p.R(7.8, 4.6, 1.5, 2, STH);
    lit(p, 0.74, (m) => m.R(6.4, 0, 6, 12, WHITE), [STH]); arc(p, 6, 4.6, 2.9, Math.PI, Math.PI * 1.5, WHITE, 0.5);
    layer(p, (q) => rrect(q, 1.6, 5.6, 8.8, 5.8, 1.2, B), 0);
    p.R(2.6, 5.9, 6.8, 0.5, GDL); lit(p, 0.78, (m) => { m.R(1.6, 10, 8.8, 1.4, WHITE); m.R(9.2, 5.6, 1.2, 5.8, WHITE); }, [B]);
    p.E(6, 7.8, 1, 1, '#4a2808'); p.P([[5.5, 7.8], [6.5, 7.8], [6.9, 10], [5.1, 10]], '#4a2808');
    return fin(p, 1);
  },
];

function slot(hi) {
  const p = new HPX(18, 18), E1 = hi ? GD : '#7c88b4', E2 = hi ? GDL : '#b4bee0', E3 = hi ? GDD : '#4a5484';
  rrect(p, 1, 1, 16, 16, 3, E1);
  lit(p, 0.72, (m) => { rrect(m, 1, 1, 16, 16, 3, WHITE); rrect(m, 0.25, 0.25, 16, 16, 3, null); }, [E1]);
  frame(p, 1, 1, 16, 16, 3, 0.5, E2); inside(p, E2, (q) => { q.R(9, 14, 9, 4, E3); q.R(15, 6, 3, 12, E3); });
  rrect(p, 2.5, 2.5, 13, 13, 2, INK); rrect(p, 3, 3, 12, 12, 1.5, hi ? '#2a2540' : '#1a1f3a');
  inside(p, [hi ? '#2a2540' : '#1a1f3a'], (q) => { q.R(3, 3, 12, 1, hi ? '#1c1830' : '#10142a'); q.R(3, 3, 1, 12, hi ? '#1c1830' : '#10142a'); q.R(3.5, 14, 11, 0.5, hi ? '#4a3f5c' : '#2c3458'); });
  if (hi) { frame(p, 3, 3, 12, 12, 1.5, 0.5, '#fff3a0'); }
  fin(p);
  if (hi) { [[1.5, 1.5], [16, 1.5], [1.5, 16], [16, 16]].forEach(([x, y]) => p.D(x, y, WHITE)); }
  return p;
}

// ================================================================ the time world
/** A glowing arrow signpost. f: 0 purple (past), 1 green (present), 2 cyan (future), 3 grey (locked). */
function arrowsign(f) {
  const p = new HPX(40, 48);
  const [C, CL, CD, CK] = [['#a05cff', '#e2ccff', '#5a2aa8', '#2c1458'], ['#4fd35a', '#d0ffc4', '#1f8a3a', '#0c4420'], ['#3fd0f0', '#d0f8ff', '#1a7fa8', '#0c3a58'], ['#8a8f9a', '#b4b8c2', '#5a5f6a', '#34373f']][f];
  const live = f < 3, PS = live ? '#4a4478' : '#565864', PL = live ? '#6e68a8' : '#787a86', PD = live ? '#2c2850' : '#3a3c46';
  // stones at the foot
  layer(p, (q) => { q.E(9.5, 45, 3.5, 2, PS); q.E(19.5, 45.2, 3.8, 1.8, PS); });
  p.E(8.8, 44.4, 2, 0.8, PL); p.E(18.8, 44.6, 2.2, 0.7, PL);
  if (live) { layer(p, (q) => { q.P([[21, 44], [22.5, 39.5], [24, 44]], C); q.P([[6, 44], [7, 41], [8.4, 44]], C); }); p.L(22.4, 40.6, 21.8, 43.4, CL, 0.5); p.D(7, 42, CL); }
  // post
  layer(p, (q) => { q.P([[12.5, 20], [16.5, 20], [17.5, 46], [11.5, 46]], PS); q.E(14.5, 46, 4.5, 1.3, PS); });
  p.L(13, 21, 12.2, 45.5, PL, 0.5); lit(p, 0.72, (m) => m.P([[15.5, 20], [16.5, 20], [17.5, 46], [16, 46]], WHITE), [PS]);
  for (let y = 26; y < 44; y += 4.5) { p.L(12.6, y + 1.6, 16.6, y, live ? C : PD, 0.5); if (live) p.L(13.4, y + 0.6, 15, y, CL, 0.5); }
  p.L(14, 34.5, 15.5, 37, PD, 0.5);
  // crystal on top
  layer(p, (q) => q.P([[14.5, 0.8], [17.2, 4.4], [14.5, 6.5], [11.8, 4.4]], C));
  p.P([[14.5, 0.8], [11.8, 4.4], [14.5, 4.4]], CL); p.P([[14.5, 4.4], [17.2, 4.4], [14.5, 6.5]], CD); p.L(14.5, 1.2, 14.5, 6, live ? WHITE : CL, 0.5);
  // the arrow board
  const board = (m, dx, dy, c) => m.P([[2.5 + dx, 6 + dy], [26.5 + dx, 6 + dy], [26.5 + dx, 2.5 + dy], [38 + dx, 13 + dy], [26.5 + dx, 23.5 + dy], [26.5 + dx, 20 + dy], [2.5 + dx, 20 + dy], [5.5 + dx, 13 + dy]], c);
  layer(p, (q) => board(q, 0, 0, C));
  emboss(p, board, [C], 1, 1.5, 0.72);
  p.P([[6.2, 8], [28.4, 8], [28.4, 7], [34.6, 13], [28.4, 19], [28.4, 18], [6.2, 18], [8.4, 13]], CD);
  inside(p, CD, (q) => { q.R(0, 15.5, 40, 4, CK); for (let x = 0; x < 40; x += 1) q.D(x, 15 + (x % 2) * 0.5, CK); });
  p.L(7.2, 8.2, 28.2, 8.2, C, 0.5); p.L(28.6, 7.6, 34, 12.8, C, 0.5);
  if (live) {
    glint(p, 31.2, 13, 1, CL); p.D(9.5, 10, CL); p.D(10.5, 16.5, C); p.D(26.5, 10, CL); p.D(25, 16.5, C);
    path(p, [[3.6, 7], [26.9, 7], [27.4, 4.2]], WHITE, 0.5); p.L(28.4, 4.6, 36.6, 12.6, WHITE, 0.5);
  } else {
    path(p, [[20, 6.5], [21.5, 9], [20.5, 11], [22.5, 13.5]], CK, 0.5); path(p, [[11, 20], [12, 17.5], [11, 16]], CK, 0.5);
  }
  fin(p);
  if (live) {
    behind(p, (q) => { board(q, 0, 0, C); q.P([[14.5, 0.8], [17.2, 4.4], [14.5, 6.5], [11.8, 4.4]], C); ol(q, C, 3); recolor(q, (x, y, c) => ((x + y) % 2 ? null : CL)); });
    glint(p, 34.5, 26.5, 1.5, CL); glint(p, 5, 26, 1, CL); glint(p, 23.5, 31, 1, WHITE); p.D(28, 36, CL); p.D(6.5, 34, C); p.D(30, 29.5, C); p.D(21.5, 26, CL); p.D(8.5, 30.5, CL); p.D(26, 40.5, C);
  }
  return p;
}

/** A shimmering oval rift of swirling light, in whites and greys so the game can tint it. Three frames turn the swirl. */
function timegate(f) {
  const p = new HPX(40, 56), r = rng(900 + f * 31), CX = 40, CY = 56, RX = 33, RY = 49;
  const LV = ['#ffffff', '#e6e6e6', '#c8c8c8', '#a4a4a4', '#7c7c7c'];
  for (let y = 0; y < p.h; y++) {
    for (let x = 0; x < p.w; x++) {
      const dx = (x + 0.5 - CX) / RX, dy = (y + 0.5 - CY) / RY, a = Math.atan2(dy, dx);
      const edge = 1 + 0.022 * Math.sin(a * 6 + (f * TAU) / 3) + 0.014 * Math.sin(a * 11 - (f * TAU) / 3), d = Math.hypot(dx, dy) / edge;
      if (d > 1) continue;
      let c;
      if (d > 0.93) c = LV[3];
      else if (d > 0.85) c = LV[0];
      else {
        const s = Math.sin(3 * a + d * 13 - (f * TAU) / 3), s2 = Math.sin(6 * a - d * 9 + (f * TAU) / 3);
        const v = 0.44 + 0.34 * s + 0.06 * s2 + 0.6 * Math.pow(1 - d / 0.85, 1.5);
        c = v > 0.93 ? LV[0] : v > 0.72 ? LV[1] : v > 0.52 ? LV[2] : v > 0.32 ? LV[3] : LV[4];
      }
      p.d[y * p.w + x] = c;
    }
  }
  // twinkles inside the swirl
  for (let i = 0; i < 16; i++) {
    const a = r() * TAU, d = 0.25 + r() * 0.5, x = 20 + Math.cos(a) * d * 16.5, y = 28 + Math.sin(a) * d * 24.5;
    if (i < 5) glint(p, x, y, 1, WHITE); else p.R(x, y, 0.5, 0.5, WHITE);
  }
  ol(p, '#56565e', 1);
  // wisps and sparks escaping from the edge
  for (let i = 0; i < 10; i++) {
    const a = r() * TAU, x = 20 + Math.cos(a) * 18.6, y = 28 + Math.sin(a) * 26.6;
    if (x < 1 || x > 39 || y < 1 || y > 55 || p.get(Math.round(x * 2), Math.round(y * 2))) continue;
    if (i % 3 === 0) glint(p, x, y, 0.5, WHITE); else p.R(x, y, 0.5, 0.5, i % 2 ? LV[1] : LV[2]);
  }
  return p;
}

function hourglass() {
  const p = new HPX(20, 30);
  const BR = '#d9a441', BRD = '#a06c1c', BRL = '#ffe08a', GLS = '#cdeeff', SAND = '#ffd23f';
  // posts
  [4, 14.5].forEach((x) => { p.R(x, 4.5, 1.5, 21, BR); p.R(x, 4.5, 0.5, 21, BRL); p.R(x + 1, 4.5, 0.5, 21, BRD); p.R(x, 14.25, 1.5, 1.5, BRD); });
  // glass
  layer(p, (q) => {
    q.P([[6.2, 4.5], [13.8, 4.5], [13.8, 8], [10.8, 14.2], [9.2, 14.2], [6.2, 8]], GLS); q.R(9.25, 14, 1.5, 2, GLS);
    q.P([[9.2, 15.8], [10.8, 15.8], [13.8, 22], [13.8, 25.5], [6.2, 25.5], [6.2, 22]], GLS);
  }, 1, '#2a5a8a');
  // sand
  p.P([[7.2, 8.2], [12.8, 8.2], [10.4, 13.6], [9.6, 13.6]], SAND); p.P([[7.2, 8.2], [12.8, 8.2], [10, 9.4]], GLS); p.L(7.4, 8.4, 9.8, 9.6, GDL, 0.5);
  p.R(9.75, 13.6, 0.5, 8, SAND);
  p.P([[6.8, 25], [13.2, 25], [12, 22.6], [10, 20.8], [8, 22.6]], SAND); p.L(10, 21, 8, 22.8, GDL, 0.5);
  lit(p, 0.8, (m) => { m.P([[10.2, 9.4], [12.8, 8.2], [10.4, 13.6]], WHITE); m.P([[10.2, 21], [12, 22.6], [13.2, 25], [10.2, 25]], WHITE); }, [SAND]);
  p.D(8.5, 19, GDL); p.D(11, 18, SAND); p.D(9, 17, SAND); p.D(11.5, 20, GDL);
  p.L(7, 5.2, 7, 7.4, WHITE, 0.5); p.L(7.4, 8.6, 8.2, 10.2, WHITE, 0.5); p.L(7, 22.4, 7, 24.4, WHITE, 0.5); p.L(13, 5.2, 13, 7, '#9fd0f0', 0.5); p.L(13, 22.6, 13, 24.6, '#9fd0f0', 0.5);
  // caps
  [[1.5, 3], [25.5, 3.5]].forEach(([y, h]) => layer(p, (q) => { rrect(q, 2.5, y, 15, h, 1, BR); q.R(3.5, y, 13, 0.5, BRL); q.R(3, y + h - 1, 14, 1, BRD); }));
  layer(p, (q) => q.P([[10, 0.6], [11.6, 2.2], [10, 3.6], [8.4, 2.2]], '#a05cff')); p.P([[10, 0.8], [8.6, 2.2], [10, 2.2]], '#e2ccff');
  [5.5, 14].forEach((x) => { p.D(x, 2.5, BRL); p.D(x, 27, BRL); });
  fin(p);
  glint(p, 16.5, 9, 1, '#e2ccff'); p.D(3, 20, '#e2ccff'); p.D(17, 18, WHITE);
  return p;
}

/** A big cracked clock face floating in the time world, with pieces drifting off it. */
function clockruin() {
  const p = new HPX(48, 60), cx = 24, cy = 22.5;
  const S = '#b8b0da', SL = '#dcd6f4', SD = '#8e84b8', SK = '#4e4478', RIM = '#6c60a4', GOLD = '#e8c05a';
  p.E(cx, cy, 21, 21, RIM); p.E(cx, cy, 19, 19, GOLD); p.E(cx, cy, 18.2, 18.2, S);
  lit(p, 1.3, (m) => { m.E(cx, cy, 21, 21, WHITE); m.E(cx + 1.2, cy + 1.2, 20.8, 20.8, null); }, [RIM]);
  lit(p, 0.74, (m) => { m.E(cx, cy, 21, 21, WHITE); m.E(cx - 1.2, cy - 1.2, 20.8, 20.8, null); }, [RIM]);
  lit(p, 0.86, (m) => { m.E(cx, cy, 18.2, 18.2, WHITE); m.E(cx - 2, cy - 2, 17.6, 17.6, null); }, [S]);
  lit(p, 1.2, (m) => { m.E(cx, cy, 18.2, 18.2, WHITE); m.E(cx + 2.5, cy + 2.5, 18, 18, null); }, [S]);
  arc(p, cx, cy, 12.4, 0, TAU, SD, 0.5); arc(p, cx, cy, 18.6, Math.PI * 0.9, Math.PI * 1.7, '#fff0b0', 0.5);
  speck(p, 41, 90, 6, 4, 36, 36, SD, [S]); speck(p, 42, 60, 6, 4, 36, 36, SL, [S]);
  // hour marks, in the old roman way: one, two or three strokes with little caps
  [3, 1, 2, 3, 2, 1, 2, 1, 2, 3, 1, 2].forEach((n, i) => {
    const a = (i * TAU) / 12 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), w = (n - 1) * 0.75 + 0.7;
    for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * 1.5; p.L(cx + c * 13.6 - s * o, cy + s * 13.6 + c * o, cx + c * 16.6 - s * o, cy + s * 16.6 + c * o, SK, n === 3 ? 1 : 0.5); }
    [13.4, 16.8].forEach((rr) => p.L(cx + c * rr - s * w, cy + s * rr + c * w, cx + c * rr + s * w, cy + s * rr - c * w, SK, 0.5));
  });
  // hands
  layer(p, (q) => { q.L(cx, cy, cx - 6.5, cy - 6, SK, 1.5); q.L(cx, cy, cx + 6.6, cy - 9, SK, 1); q.E(cx, cy, 2.2, 2.2, GOLD); }, 0);
  p.L(cx + 8, cy - 11, cx + 9.4, cy - 13, SK, 1); p.E(cx - 0.6, cy - 0.6, 0.8, 0.8, '#fff0b0'); p.E(cx, cy, 0.5, 0.5, SK);
  // the piece that broke away, lower right
  p.P([[30.5, 30.5], [34, 28.6], [36.5, 31], [40, 28], [43, 29], [47.5, 26], [47.5, 47], [27, 47], [29, 43], [27.4, 39.6], [31, 37], [29.4, 33.6]], null);
  // cracks, with light leaking out of them
  const crack = (pts) => { path(p, pts.map(([x, y]) => [x + 0.5, y + 0.5]), '#bff4ff', 0.5); path(p, pts, SK, 0.5); };
  crack([[30.4, 30.6], [28, 28.4], [28.8, 26], [26.4, 24.6]]); crack([[9.4, 8.6], [12.4, 11.6], [12, 14.6], [15.4, 17], [15, 19.5]]);
  crack([[43.6, 19.6], [40, 19], [38.4, 21], [36, 20.4]]); crack([[12, 14.6], [9.6, 16]]); crack([[14, 36], [16.5, 33.5], [16, 31]]);
  fin(p);
  // drifting pieces
  const piece = (pts, mark) => {
    layer(p, (q) => {
      q.P(pts, S);
      emboss(q, (m, dx, dy, c) => m.P(pts.map(([x, y]) => [x + dx, y + dy]), c), [S], 0.75, 1.25, 0.76);
      if (mark) { q.L(mark[0], mark[1], mark[2], mark[3], SK, 0.5); q.L(mark[0] + 1.3, mark[1] + 0.6, mark[2] + 1.3, mark[3] + 0.6, SK, 0.5); }
    }, 2);
  };
  piece([[33, 36.5], [37, 33.6], [39.6, 36], [43.5, 34], [45, 39], [41, 44.6], [35.6, 42.4], [32.4, 40]], [40.4, 37, 42.2, 40.4]);
  piece([[27.5, 47], [31.5, 45.6], [34, 48.4], [31.4, 52], [28, 51]]);
  piece([[39.5, 49], [43, 48], [44.6, 51], [42, 53.6], [39.6, 52.4]]);
  piece([[19.5, 49.6], [22.4, 48.6], [23.6, 51], [21, 52.6]]);
  piece([[33.5, 54.6], [36, 54], [37, 56.4], [34.6, 57.4]]);
  piece([[11, 45.6], [13.6, 44.6], [14.6, 47], [12.4, 48.4]]);
  [[26, 43.5], [37, 46.4], [25.5, 54.5], [16.5, 51.5], [46, 46], [30, 57.5], [8, 42.5]].forEach(([x, y], i) => (i % 3 ? p.D(x, y, '#bff4ff') : glint(p, x, y, 1, '#bff4ff')));
  return p;
}

// ================================================================ the prehistoric past
/** A flame: a pointed tongue w wide and h tall standing on y = base, its tip leaning by `lean`. */
function tongue(p, cx, base, w, h, lean, c) {
  p.P([[cx - w, base], [cx - w * 0.95, base - h * 0.3], [cx - w * 0.45 + lean * 0.3, base - h * 0.62], [cx + lean, base - h], [cx + w * 0.5 + lean * 0.3, base - h * 0.58], [cx + w * 0.95, base - h * 0.28], [cx + w, base]], c);
  p.E(cx, base, w, w * 0.55, c);
  return p;
}
/** A feathery frond from a to c (bending towards b) with leaflets `len` long. */
function frond(p, a, b, c, len, col, rib) {
  const n = Math.ceil((Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1])) / 1.2), lo = shade(col, 0.8);
  let prev = a;
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t, x = u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], y = u * u * a[1] + 2 * u * t * b[1] + t * t * c[1];
    const dx = x - prev[0], dy = y - prev[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, L = len * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95)));
    [-1, 1].forEach((s) => {
      const ex = x + (nx * s * 0.85 + (dx / d) * 0.5) * L, ey = y + (ny * s * 0.85 + (dy / d) * 0.5) * L;
      p.L(x, y, ex, ey, ey > y ? lo : col, 1);
    });
    prev = [x, y];
  }
  tube(p, a, b, c, 0.25, 0.1, rib);
  return p;
}

function cavemouth() {
  const p = new HPX(96, 72), r = rng(606);
  const sil = [[1, 71], [2, 60], [5.5, 50], [4.5, 41], [9, 31], [15, 23], [21, 19], [25, 11], [33, 6.5], [43, 3], [54, 2], [62, 4.5], [70, 9], [76, 16], [83, 20.5], [88, 30], [91.5, 40], [90, 50], [94, 60], [95, 71]];
  const ROCK = ['#8c8078', '#9c9086', '#7c706a'], EDGE = '#54483e';
  p.P(sil, ROCK[0]);
  // a pile of boulders, back to front
  for (let y = 6; y < 76; y += 8) {
    for (let x = -3 + ((y * 7) % 9); x < 100; x += 10.5) {
      const bx = x + r() * 5 - 2.5, by = y + r() * 4 - 2, rx = 6.2 + r() * 3.4, ry = 4.8 + r() * 2.2, col = ROCK[Math.floor(r() * 3)];
      layer(p, (q) => {
        q.E(bx, by, rx, ry, col);
        lit(q, 1.26, (m) => { m.E(bx, by, rx, ry, WHITE); m.E(bx + 1.3, by + 1.6, rx, ry, null); });
        lit(q, 0.74, (m) => { m.E(bx, by, rx, ry, WHITE); m.E(bx - 1.5, by - 1.7, rx, ry, null); });
      }, 1, EDGE);
    }
  }
  speck(p, 61, 420, 0, 0, 96, 72, '#6a5e58', ROCK); speck(p, 62, 300, 0, 0, 96, 72, '#b6aaa0', ROCK);
  [[[12, 44], [14.5, 48], [13.5, 52], [16, 56]], [[78, 30], [80.5, 34], [79.5, 37]], [[72, 58], [75, 61], [74, 65], [77, 68]], [[20, 28], [23, 30.5], [22.5, 34]]].forEach((c) => path(p, c, EDGE, 0.5));
  // keep the hill's shape
  const mask = new HPX(96, 72); mask.P(sil, WHITE);
  for (let i = 0; i < p.d.length; i++) if (!mask.d[i]) p.d[i] = null;
  // stones around the way in
  const hole = [[29, 71], [28.5, 54], [31, 42], [36.5, 33], [44.5, 28], [53, 28.5], [60.5, 33.5], [65, 42.5], [67.5, 55], [67, 71]];
  for (let i = 0; i + 1 < hole.length; i++) {
    const [x0, y0] = hole[i], [x1, y1] = hole[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 6.5));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, ox = (x - 48) * 0.07, oy = (y - 56) * 0.07, rx = 3.6 + r() * 1.2, ry = 3 + r();
      layer(p, (q) => {
        q.E(x + ox, y + oy, rx, ry, '#aca092');
        lit(q, 1.3, (m) => { m.E(x + ox, y + oy, rx, ry, WHITE); m.E(x + ox + 1, y + oy + 1.2, rx, ry, null); });
        lit(q, 0.72, (m) => { m.E(x + ox, y + oy, rx, ry, WHITE); m.E(x + ox - 1.1, y + oy - 1.2, rx, ry, null); });
      }, 1, EDGE);
    }
  }
  // the dark inside
  const inner = (k) => hole.map(([x, y]) => [48 + (x - 48) * k, 71 - (71 - y) * k]);
  p.P(hole, '#3a2e3a'); p.P(inner(0.93), '#241a2a'); p.P(inner(0.84), '#150e1c'); p.P(inner(0.7), '#0a0610');
  p.P([[29, 71], [67, 71], [62.5, 66.5], [33.5, 66.5]], '#2c2026'); p.P([[35, 71], [61, 71], [57.5, 68.5], [38.5, 68.5]], '#1c141c');
  // teeth of rock hanging in the doorway
  [[38, 33.5, 2, 5], [43.5, 29.5, 2.4, 7], [49.5, 28.5, 1.8, 4.5], [54.5, 29.5, 2.4, 6.5], [60, 34, 1.8, 4.5]].forEach(([x, y, w, h]) => {
    p.P([[x - w, y], [x + w, y], [x + 0.3, y + h]], '#6e625c'); p.P([[x - w, y], [x - w * 0.2, y], [x + 0.2, y + h * 0.85]], '#948a80');
  });
  // paint marks beside the door
  arc(p, 18.5, 52, 2.6, 0, TAU * 0.9, '#c8642a', 0.5); arc(p, 18.5, 52, 1.2, 1, TAU * 0.8 + 1, '#c8642a', 0.5); p.D(18.5, 52, '#e0a03a');
  layer(p, (q) => star(q, 77, 47, 2.8, 1.2, '#e0a03a'), 0); p.L(75, 52, 79, 52, '#c8642a', 0.5); p.L(75.5, 53.5, 78.5, 53.5, '#c8642a', 0.5);
  // moss lying along the top of the hill, and a few hanging vines
  const topOf = (x) => { for (let y = 0; y < p.h; y++) if (mask.get(x, y)) return y; return -1; };
  for (let x = 40; x < 166; x++) {
    const ty = topOf(x), dep = Math.round(5.5 + 3 * Math.sin(x / 6.3) + 2.4 * Math.sin(x / 2.9 + 1));
    if (ty < 0 || dep < 3) continue;
    for (let k = 0; k < dep; k++) p.set(x, ty + k, k < 2 ? '#98dc68' : k >= dep - 1 ? '#2c6a2a' : k >= dep - 3 ? '#3f8a30' : (x * 7 + k * 13) % 5 === 0 ? '#74c450' : '#58a83a');
  }
  [[30, 9, 7], [39.5, 5.5, 5], [57, 4, 8.5], [66.5, 8.5, 5.5], [73.5, 14.5, 4]].forEach(([x, y, len], i) => {
    layer(p, (q) => {
      for (let k = 0; k <= len * 2; k++) q.D(x + Math.sin(k / 3 + i) * 0.6, y + k / 2, '#3f8a30');
      for (let k = 1.5; k < len; k += 2) q.E(x + Math.sin(k * 0.66 + i) * 0.6 + (Math.round(k) % 2 ? 0.9 : -0.9), y + k, 0.8, 0.6, '#6cbc4c');
      q.E(x + Math.sin(len * 0.66 + i) * 0.6, y + len + 0.4, 0.8, 0.8, '#6cbc4c');
    }, 1, '#1f4a1c');
  });
  return fin(p);
}

function campfire(f) {
  const p = new HPX(24, 24);
  // flames
  const fl = (q, c, k, dy) => {
    tongue(q, 12, 19.5, 5.4 * k, (f ? 14.5 : 16) * k + dy, f ? 1.6 : -1.4, c);
    tongue(q, 7.6, 19.5, 2.6 * k, (f ? 10 : 7.5) * k, f ? -1 : 0.8, c);
    tongue(q, 16.6, 19.5, 2.6 * k, (f ? 7 : 10.5) * k, f ? -0.8 : 1.2, c);
  };
  layer(p, (q) => fl(q, '#f0421c', 1, 0), 1, '#7a1408');
  fl(p, '#ff8a1f', 0.74, 0); fl(p, '#ffd23f', 0.48, 0); tongue(p, 12, 19.5, 1.6, 4.5, f ? 0.4 : -0.4, '#fff7c8');
  // logs
  layer(p, (q) => { q.L(5, 21.2, 18.4, 17, WD, 2.4); q.E(18.6, 17, 1.3, 1.3, WH); });
  p.L(5.4, 20.6, 16.6, 17, WL, 0.5); p.L(7, 21.6, 15, 19, WK, 0.5); p.D(18.5, 17, WS);
  layer(p, (q) => { q.L(19, 21.2, 5.6, 17, WS, 2.4); q.E(5.4, 17, 1.3, 1.3, WH); });
  p.L(18.4, 20.4, 7.6, 17, WD, 0.5); p.L(16, 21.4, 10, 19.6, WK, 0.5); p.D(5.25, 17, WS);
  p.E(12, 19.4, 2, 0.9, '#ff8a1f'); p.E(12, 19.2, 1, 0.5, '#ffe14d');
  // ring of stones
  [[3.4, 21.6, 2.3, 1.5], [8, 22.4, 2.3, 1.3], [12.6, 22.6, 2.4, 1.3], [17, 22.4, 2.2, 1.3], [20.8, 21.6, 2.2, 1.5]].forEach(([x, y, rx, ry], i) => {
    layer(p, (q) => q.E(x, y, rx, ry, i % 2 ? '#9a8f88' : '#857a74'));
    p.E(x - 0.5, y - 0.5, rx * 0.55, ry * 0.4, '#c2b8b0');
  });
  fin(p);
  (f ? [[6, 6.5], [15.5, 3], [19, 9]] : [[8.5, 4], [17, 5.5], [4.5, 10]]).forEach(([x, y], i) => p.R(x, y, 0.5, 0.5, i ? '#ffd23f' : '#fff7c8'));
  return p;
}

function drumset() {
  const p = new HPX(20, 18);
  const HIDE = '#f0dcb0', HD2 = '#cdb288', ROPE = '#f6e6c0';
  // small drum behind
  layer(p, (q) => { q.P([[12.4, 9.6], [18.6, 9.6], [18, 16.5], [13, 16.5]], '#b06a3a'); q.E(15.5, 16.5, 2.5, 0.6, '#b06a3a'); });
  for (let x = 12.8; x < 18; x += 1.6) { p.L(x, 10.6, x + 0.8, 13.4, ROPE, 0.5); p.L(x + 0.8, 13.4, x + 1.6, 10.6, ROPE, 0.5); }
  lit(p, 0.76, (m) => m.R(16.8, 9.6, 2, 8, WHITE), ['#b06a3a']); p.R(13.2, 14.5, 4.8, 0.5, '#7a4420');
  layer(p, (q) => q.E(15.5, 9.6, 3.2, 1.2, HIDE)); p.E(15.5, 9.6, 2.2, 0.6, '#fff4d8'); p.R(13, 10.2, 5, 0.5, HD2);
  // big drum
  layer(p, (q) => { q.P([[2, 6.6], [12, 6.6], [11.2, 16.5], [2.8, 16.5]], WD); q.E(7, 16.5, 4.2, 0.7, WD); });
  lit(p, 1.25, (m) => m.R(2.4, 6.6, 1.6, 10.5, WHITE), [WD]); lit(p, 0.74, (m) => m.R(9.4, 6.6, 3, 10.5, WHITE), [WD]);
  for (let x = 2.6; x < 11; x += 2.1) { p.L(x, 8, x + 1.05, 12.6, ROPE, 0.5); p.L(x + 1.05, 12.6, x + 2.1, 8, ROPE, 0.5); }
  p.R(2.6, 13, 8.8, 1, '#c8642a'); p.R(2.6, 13, 8.8, 0.5, '#e8904a'); p.R(3, 15, 8, 0.5, WS);
  layer(p, (q) => q.E(7, 6.6, 5.2, 1.9, HIDE)); p.E(7, 6.5, 3.8, 1.1, '#fff4d8'); p.E(6.4, 6.3, 1.6, 0.5, WHITE); arc(p, 7, 6.6, 5, 0.2, Math.PI - 0.2, HD2, 0.5, 1.7);
  // drumsticks
  layer(p, (q) => { q.L(3.4, 2.4, 8.4, 6, WH, 0.5); q.E(3.2, 2.2, 1, 1, '#fff4dc'); q.L(13.2, 2, 8.8, 6, WH, 0.5); q.E(13.4, 1.8, 1, 1, '#fff4dc'); });
  return fin(p);
}

/** An ancient wooden lyre. */
function kinnor() {
  const p = new HPX(16, 22);
  const WA = '#b9792a', WB = '#8a5418', WC = '#e0a85a';
  // strings (behind the arms)
  for (let i = 0; i < 6; i++) p.L(4.2 + i * 1.5, 3.2 - i * 0.12, 5.4 + i * 1.05, 14.6, i % 2 ? '#fff4dc' : '#e8d8a8', 0.5);
  // arms
  layer(p, (q) => { tube(q, [4.4, 15], [1.6, 9.5], [2.8, 2.6], 0.9, 0.7, WA); tube(q, [11.6, 15], [14.8, 9.5], [13.4, 2], 0.9, 0.7, WA); });
  tube(p, [4, 14.6], [1.4, 9.5], [2.5, 3], 0.2, 0.2, WC); tube(p, [12.2, 14.6], [15, 9.5], [13.8, 2.6], 0.2, 0.2, WB);
  // crossbar
  layer(p, (q) => { q.L(1.6, 3.4, 14.4, 2.2, WA, 1); q.E(1.5, 3.4, 0.9, 0.9, WB); q.E(14.5, 2.2, 0.9, 0.9, WB); });
  p.L(2.4, 3.1, 13.6, 2, WC, 0.5); for (let i = 0; i < 6; i++) p.D(4.2 + i * 1.5 - 0.25, 2.6 - i * 0.12, '#fff4dc');
  // sound box
  layer(p, (q) => { q.P([[3.2, 14.5], [12.8, 14.5], [12, 19.5], [4, 19.5]], WA); q.E(8, 19.4, 4, 1.2, WA); q.R(3.4, 14, 9.2, 1, WC); });
  lit(p, 0.76, (m) => m.R(10.4, 15, 3, 6, WHITE), [WA]); lit(p, 1.25, (m) => m.R(3.4, 15, 1.2, 5, WHITE), [WA]);
  p.E(8, 17.4, 1.5, 1.2, '#3a2208'); p.R(4.6, 15.25, 6.8, 0.5, WB); [5.2, 6.6, 9.4, 10.8].forEach((x) => p.D(x, 16.5, '#e8553a')); p.D(6, 18.5, GD); p.D(10, 18.5, GD);
  return fin(p);
}

function stonetable() {
  const p = new HPX(44, 18);
  const S = '#a39a94', SL = '#c8c0b8', SD = '#7c736e', E = '#4e4640';
  // legs
  [[9, 13.5, 4.6, 3.6], [34.5, 13.5, 4.6, 3.6]].forEach(([x, y, rx, ry]) => {
    layer(p, (q) => { q.E(x, y, rx, ry, SD); q.R(x - rx, y, rx * 2 + 0.5, 3.5, SD); }, 1, E);
    p.E(x - 1.2, y - 1, rx * 0.5, ry * 0.4, S); p.L(x + 1, y - 1, x + 2, y + 2, E, 0.5);
  });
  // slab
  const slab = (m, dx, dy, c) => m.P([[1.5 + dx, 8 + dy], [4 + dx, 5.8 + dy], [21 + dx, 5.2 + dy], [40 + dx, 5.6 + dy], [42.5 + dx, 7.6 + dy], [42 + dx, 10.6 + dy], [30 + dx, 11.4 + dy], [12 + dx, 11.2 + dy], [2.4 + dx, 10.6 + dy]], c);
  layer(p, (q) => { slab(q, 0, 0, S); emboss(q, slab, [S], 1, 1.28, 0.76); }, 1, E);
  speck(p, 81, 40, 2, 6, 40, 5, SD, [S]); p.L(17, 6.4, 18.6, 8.4, E, 0.5); p.L(18.6, 8.4, 18, 10.6, E, 0.5); p.L(33, 8, 36, 9.4, SD, 0.5);
  // a bowl of berries
  layer(p, (q) => { q.E(8.2, 3, 1.1, 1.1, '#e0322a'); q.E(10, 2.4, 1.2, 1.2, '#b23ad0'); q.E(11.8, 3, 1.1, 1.1, '#e0322a'); q.E(9.4, 3.4, 1, 1, '#b23ad0'); });
  p.D(9.5, 2, WHITE); p.D(7.75, 2.5, '#ff9a8a');
  layer(p, (q) => { dome(q, 10, 3.4, 4, 3, 99, '#c8643a'); q.R(5.5, 3.4, 9.5, 3.5, null); dome(q, 10, 3.6, 3.6, 2.6, 99, null); q.P([[6.2, 3.6], [13.8, 3.6], [12.4, 6], [7.6, 6]], '#c8643a'); q.E(10, 6, 2.4, 0.5, '#c8643a'); });
  p.R(6.4, 3.6, 7.2, 0.5, '#f0a070'); p.L(7.4, 4.8, 8.2, 5.8, '#fff0d8', 0.5); p.L(9.4, 4.8, 10.2, 5.8, '#fff0d8', 0.5); p.L(11.4, 4.8, 12.2, 5.8, '#fff0d8', 0.5);
  // a stone knife and a gourd cup
  layer(p, (q) => { q.P([[19.5, 5.2], [26, 3.8], [27.4, 4.6], [26, 5.4]], '#d8d2cc'); q.R(17.4, 4.6, 2.6, 1, WD); });
  p.L(20.4, 5, 25.6, 4.2, WHITE, 0.5); p.D(18, 4.75, ROPEC); p.D(19, 4.75, ROPEC);
  layer(p, (q) => { q.E(33.6, 3.6, 2.2, 2.2, '#e0b04a'); q.R(32.8, 0.8, 1.6, 1.6, '#e0b04a'); }); p.E(32.8, 3, 0.8, 1, '#fff0a8'); p.R(31.6, 5.3, 4, 0.5, '#a87a1c');
  return fin(p);
}
const ROPEC = '#f6e6c0';

function furbed() {
  const p = new HPX(40, 14);
  const F = '#8a5a34', FL = '#b07c4c', FD = '#5e3a20', PELT = '#e0c494';
  // straw underneath
  for (let x = 1.5; x < 38.5; x += 1.5) p.L(x, 12.8, x + ((x * 7) % 3) - 1, 10.6, (x * 2) % 3 < 1 ? '#e8c860' : '#c8a040', 0.5);
  p.R(1.5, 12, 37, 1, '#c8a040');
  // big fur
  layer(p, (q) => {
    rrect(q, 2, 4.6, 36, 7, 3, F);
    for (let x = 3.5; x < 37; x += 2.4) q.P([[x - 1.3, 11], [x + 1.3, 11], [x + 0.3, 12.6]], F);
  }, 1, '#2e1a0c');
  lit(p, 1.22, (m) => m.R(4, 4.6, 32, 1.5, WHITE), [F]); lit(p, 0.8, (m) => m.R(2, 9.6, 36, 3, WHITE), [F]);
  const r = rng(77);
  for (let i = 0; i < 70; i++) { const x = 3 + r() * 34, y = 5.5 + r() * 5; p.L(x, y, x + 0.4, y + 0.9, r() < 0.5 ? FL : FD, 0.5); }
  // a spotted pelt thrown on top
  layer(p, (q) => {
    q.P([[19, 4], [36, 3.4], [38.4, 6], [37, 9.6], [30, 10.2], [22, 9.6], [18.4, 7]], PELT);
    for (let x = 20; x < 37; x += 2.2) q.P([[x - 1.1, 9.4], [x + 1.1, 9.4], [x + 0.2, 10.8]], PELT);
  }, 1, '#2e1a0c');
  [[22, 6, 1.2, 0.8], [26, 5, 1, 0.7], [29.4, 7.4, 1.3, 0.8], [33.4, 5.6, 1.1, 0.8], [35.6, 8, 0.9, 0.6], [24.4, 8.4, 0.9, 0.6]].forEach(([x, y, rx, ry]) => p.E(x, y, rx, ry, '#a8703a'));
  lit(p, 1.3, (m) => m.P([[19.4, 4.2], [36, 3.6], [36.4, 4.6], [19.4, 5.2]], WHITE), [PELT]); lit(p, 0.82, (m) => m.R(18, 8.6, 21, 2.5, WHITE), [PELT]);
  // rolled-up fur for a pillow
  layer(p, (q) => q.E(7, 5.4, 5, 3.4, FL), 1, '#2e1a0c');
  arc(p, 7, 5.4, 3.2, 0.4, TAU * 0.8, FD, 0.5, 2); arc(p, 7, 5.4, 1.5, 2, TAU + 0.6, FD, 0.5, 0.9); p.E(5.4, 3.8, 2, 0.7, '#d0a070'); lit(p, 0.8, (m) => m.R(2, 7.2, 10, 2, WHITE), [FL]);
  return fin(p);
}

/** A cave painting: little hero figures and a dinosaur, in ochre. Nothing behind it. */
function cavepaint() {
  const p = new HPX(48, 28), r = rng(321);
  const RED = '#c2562a', YEL = '#e0a03a', DRK = '#8a3418', CHK = '#f0e4d0';
  // sun spiral
  arc(p, 24, 5, 3.4, 0, TAU, YEL, 0.5); arc(p, 24, 5, 1.8, 0.6, TAU, YEL, 0.5); p.E(24, 5, 0.7, 0.7, YEL);
  for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + 0.2; p.L(24 + Math.cos(a) * 4.6, 5 + Math.sin(a) * 4.6, 24 + Math.cos(a) * 6, 5 + Math.sin(a) * 6, YEL, 0.5); }
  // three little heroes
  const hero = (x, c, up) => {
    p.E(x, 9.6, 1.7, 1.7, c); p.L(x, 11, x, 17, c, 1); p.L(x, 17, x - 2, 22, c, 1); p.L(x, 17, x + 2, 22, c, 1);
    p.L(x, 12.6, x - 3, up ? 9.6 : 14.6, c, 1); p.L(x, 12.6, x + 3, up ? 9.6 : 11, c, 1);
  };
  hero(5.5, DRK, true); hero(12.5, RED, false); hero(19, DRK, true);
  star(p, 9, 6.4, 2.2, 0.9, YEL); // a star held up high
  path(p, [[15.6, 10.6], [17, 8], [15.8, 8], [17.2, 5]], YEL, 0.5); // a lightning bolt
  p.L(1.6, 10, 2.4, 5.6, RED, 0.5); p.L(22.4, 9.6, 21.6, 6.4, RED, 0.5); // a staff and a torch
  // the dinosaur
  p.E(34.5, 15.5, 7, 4.2, RED);
  tube(p, [39.5, 13.5], [42.5, 10], [43.6, 5.6], 1.5, 0.9, RED); p.E(44.6, 4.8, 2, 1.3, RED); p.D(45.25, 4.25, CHK);
  tube(p, [28.5, 15.5], [24.5, 16.5], [21.6, 21], 1.6, 0.3, RED);
  [[30.6, 18, 30, 23.6], [33.4, 19, 33.4, 23.6], [36.6, 19, 36.8, 23.6], [39.2, 18, 40, 23.6]].forEach(([a, b, c, d]) => p.L(a, b, c, d, RED, 1.5));
  [[30.5, 12], [33, 11], [35.6, 11], [38, 12]].forEach(([x, y]) => p.P([[x - 1, y + 1], [x, y - 1.2], [x + 1, y + 1]], DRK));
  [[31, 15], [33.5, 16.4], [36, 15], [38.4, 16.2]].forEach(([x, y]) => p.E(x, y, 0.7, 0.7, YEL));
  // ground and hand prints
  for (let x = 2; x < 46; x += 3.2) p.R(x, 25.2 + ((x * 3) % 2) * 0.5, 2, 0.5, DRK);
  [[26, 11.5], [46, 12]].forEach(([x, y]) => { p.E(x, y, 0.9, 1, CHK); for (let k = -1; k <= 1; k++) p.L(x + k * 0.7, y - 0.6, x + k * 1, y - 2, CHK, 0.5); });
  // worn and chalky: knock out a few specks
  for (let i = 0; i < p.d.length; i++) if (p.d[i] && r() < 0.1) p.d[i] = null;
  return p;
}

function torch(f) {
  const p = new HPX(8, 24);
  layer(p, (q) => tongue(q, 4, 8.4, 2.5, f ? 6.2 : 7, f ? 0.8 : -0.7, '#f0421c'), 1, '#7a1408');
  tongue(p, 4, 8.4, 1.8, f ? 4.6 : 5.2, f ? 0.5 : -0.4, '#ff8a1f'); tongue(p, 4, 8.6, 1.1, f ? 3.2 : 2.8, f ? 0.2 : -0.2, '#ffd23f'); p.E(4, 8.4, 0.6, 0.6, '#fff7c8');
  layer(p, (q) => { q.P([[3.2, 11], [4.8, 11], [4.6, 23], [3.6, 23]], WD); });
  p.R(3.25, 11, 0.5, 12, WL); p.R(4.25, 11.5, 0.5, 11.5, WS);
  layer(p, (q) => { q.P([[2, 8.6], [6, 8.6], [5.4, 11.6], [2.6, 11.6]], '#6a4a2a'); });
  p.R(2.4, 9.4, 3.2, 0.5, '#a88a5a'); p.R(2.6, 10.6, 2.8, 0.5, '#a88a5a'); p.R(2.2, 8.6, 3.6, 0.5, '#3a2410');
  fin(p);
  p.R(f ? 5.5 : 2, f ? 2 : 1.5, 0.5, 0.5, '#ffd23f');
  return p;
}

function nest() {
  const p = new HPX(36, 16), r = rng(555);
  const T = '#9a6a3a', TL = '#c8965a', TD = '#6a4420';
  // back rim and the hollow
  layer(p, (q) => q.E(18, 9, 16, 5.6, T), 1, '#2e1a0c');
  p.E(18, 8, 13.4, 3, '#3e2812');
  // eggs
  [[11.4, 6.2, 3, 3.9, '#f6ecd0', '#b89a6a'], [24.6, 6.4, 3, 3.8, '#f6ecd0', '#b89a6a'], [18, 5.4, 3.3, 4.2, '#c4ecdc', '#5a9a8a']].forEach(([x, y, rx, ry, c, sp]) => {
    layer(p, (q) => {
      q.E(x, y, rx, ry, c);
      lit(q, 0.84, (m) => { m.E(x, y, rx, ry, WHITE); m.E(x - 0.9, y - 0.9, rx, ry, null); });
      q.E(x - 1, y - 1.6, 0.8, 1.1, WHITE);
      [[-1.4, 0.4], [0.6, -1.2], [1.2, 1], [-0.2, 1.8], [1.6, -0.2], [-0.6, -0.6]].forEach(([dx, dy]) => q.D(x + dx, y + dy, sp));
    });
  });
  // front of the nest, woven from twigs
  layer(p, (q) => { q.E(18, 10, 16, 5, T); q.R(0, 0, 36, 8.6, null); for (let x = 3; x < 34; x += 2.6) q.E(x, 8.8, 1.5, 0.9, T); }, 1, '#2e1a0c');
  for (let i = 0; i < 70; i++) {
    const x = 2 + r() * 30, y = 5 + r() * 9.5, len = 2.5 + r() * 3.5, c = [TL, TD, TL, '#b8844a'][i % 4];
    inside(p, [T, TL, TD, '#b8844a'], (q) => q.L(x, y, x + len, y + (r() - 0.5) * 2.2, c, 0.5));
  }
  lit(p, 0.8, (m) => m.R(0, 12.5, 36, 3, WHITE), [T, TL, TD, '#b8844a']);
  layer(p, (q) => { q.L(2.4, 8.4, 0.8, 6.4, T, 0.5); q.L(33.6, 8.4, 35.2, 6.6, T, 0.5); q.L(5, 13.2, 2.6, 14.4, T, 0.5); q.L(31, 13.4, 33.6, 14.4, T, 0.5); }, 0);
  return fin(p);
}

const LEAF = ['#2f8a34', '#46a83c', '#63c44a', '#8ada5e'], LEAFE = '#16441e';
function cycad() {
  const p = new HPX(40, 44);
  // fronds behind
  [[[20, 26], [10, 15.5], [4.2, 28.6]], [[20, 26], [30, 15.5], [35.8, 28.6]], [[20, 26], [13.4, 13], [8.6, 8]], [[20, 26], [26.6, 13], [31.4, 8]]].forEach(([a, b, c]) => layer(p, (q) => frond(q, a, b, c, 3.3, LEAF[0], '#1f6a2a'), 1, LEAFE));
  // trunk
  const TR = '#8a5a34';
  layer(p, (q) => { q.P([[15.4, 43], [24.6, 43], [23.6, 28], [16.4, 28]], TR); q.E(20, 28, 3.7, 2.4, TR); q.E(20, 42.6, 5, 1, TR); }, 1, '#2e1a0c');
  inside(p, TR, (q) => { for (let k = -8; k < 12; k++) { q.L(12 + k * 2.6, 26, 12 + k * 2.6 + 9, 44, '#5e3a20', 0.5); q.L(28 - k * 2.6, 26, 28 - k * 2.6 - 9, 44, '#5e3a20', 0.5); } });
  lit(p, 1.3, (m) => m.R(16, 26, 2.2, 18, WHITE), [TR]); lit(p, 0.74, (m) => m.R(22, 26, 3.5, 18, WHITE), [TR, '#5e3a20']);
  // fronds in front
  [[[20, 26], [9.6, 17], [4.4, 19.4]], [[20, 26], [30.4, 17], [35.6, 19.4]], [[20, 26], [17, 12], [14, 4.6]], [[20, 26], [23, 12], [26, 4.6]]].forEach(([a, b, c]) => layer(p, (q) => frond(q, a, b, c, 3.4, LEAF[1], '#8ada5e'), 1, LEAFE));
  layer(p, (q) => frond(q, [20, 26], [20, 15], [20, 6.5], 2.8, LEAF[2], '#b8f08a'), 1, LEAFE);
  // the cone in the middle
  layer(p, (q) => q.E(20, 24.4, 2.4, 3.6, '#e0a03a'), 1, '#5a3408');
  [[19.4, 22.4], [20.6, 23.6], [19.2, 24.8], [20.8, 26], [20, 21.4]].forEach(([x, y]) => p.D(x, y, '#a8621c')); p.L(19, 22, 19, 25.5, '#ffd88a', 0.5);
  return fin(p);
}

function treefern() {
  const p = new HPX(36, 60);
  const TR = '#5e3d27';
  // fronds behind
  [[[18.6, 19], [8.6, 9.6], [4, 16.4]], [[18.6, 19], [28.4, 9.6], [32.4, 16.6]], [[18.6, 19], [14, 7], [9, 4.6]], [[18.6, 19], [23.5, 7], [28.4, 4.6]]].forEach(([a, b, c]) => layer(p, (q) => frond(q, a, b, c, 3, LEAF[0], '#1f6a2a'), 1, LEAFE));
  // trunk: tall, thin and shaggy
  layer(p, (q) => { tube(q, [17, 58], [15.6, 40], [18.6, 19.5], 2.3, 1.5, TR); q.E(17, 58.2, 3.4, 0.9, TR); }, 1, '#22140a');
  inside(p, TR, (q) => { for (let y = 20; y < 59; y += 1.6) { q.L(12, y + 1.4, 17.4, y, '#3e2616', 0.5); q.L(17.4, y, 23, y + 1.4, '#3e2616', 0.5); } });
  lit(p, 1.35, (m) => tube(m, [15.8, 58], [14.4, 40], [17.6, 19.5], 0.6, 0.4, WHITE), [TR]); lit(p, 0.72, (m) => tube(m, [18.6, 58], [17.2, 40], [19.8, 19.5], 0.7, 0.4, WHITE), [TR, '#3e2616']);
  [[15.4, 30], [18.2, 38], [15, 46], [18, 52]].forEach(([x, y]) => p.L(x, y, x + (x > 16.5 ? 1.6 : -1.6), y + 1.4, '#7a5234', 0.5));
  // fronds in front, drooping
  [[[18.6, 19], [6.6, 10.6], [4, 29.4]], [[18.6, 19], [30.4, 10.6], [32.4, 30]], [[18.6, 19], [10.5, 8], [7.4, 21.4]], [[18.6, 19], [27, 8], [29.6, 22]]].forEach(([a, b, c]) => layer(p, (q) => frond(q, a, b, c, 3.2, LEAF[1], '#8ada5e'), 1, LEAFE));
  [[[18.6, 19], [16.4, 9], [13.4, 5.6]], [[18.6, 19], [21, 9], [23.8, 5.4]]].forEach(([a, b, c]) => layer(p, (q) => frond(q, a, b, c, 2.6, LEAF[2], '#b8f08a'), 1, LEAFE));
  // a young curled frond
  layer(p, (q) => { tube(q, [18.4, 19], [18, 15.5], [18.6, 13], 0.45, 0.35, '#b8f08a'); arc(q, 17.5, 13, 1.1, 0, -TAU * 0.7, '#b8f08a', 1); }, 1, LEAFE);
  layer(p, (q) => q.E(18.6, 19.6, 2.4, 1.6, '#7a5234'), 1, '#22140a'); p.E(18, 19.2, 1, 0.5, '#a87848');
  return fin(p);
}

function mossrock() {
  const p = new HPX(30, 18);
  const S = '#8f8a90', SL = '#b6b2b8', SD = '#66616a', E = '#3a363e';
  const rock = (m, dx, dy, c) => m.P([[1.5 + dx, 17 + dy], [2 + dx, 11 + dy], [5 + dx, 6 + dy], [10 + dx, 3.4 + dy], [18 + dx, 2.6 + dy], [24 + dx, 5 + dy], [27.6 + dx, 10 + dy], [28.5 + dx, 17 + dy]], c);
  layer(p, (q) => { rock(q, 0, 0, S); emboss(q, rock, [S], 1.5, 1.25, 0.74); }, 1, E);
  p.P([[13, 9], [20, 8], [23.6, 12], [19, 16.6], [12, 15]], SD); p.P([[13, 9], [20, 8], [18, 11], [13.6, 11.6]], S); p.P([[4.6, 12], [9.4, 10], [11, 15], [6, 16.6]], SL);
  path(p, [[11, 15], [12, 17]], E, 0.5); path(p, [[23.6, 12], [25.4, 14.6], [24.6, 17]], E, 0.5); path(p, [[9.4, 10], [13, 9]], E, 0.5);
  speck(p, 91, 50, 2, 6, 26, 11, SD, [S]); speck(p, 92, 30, 2, 6, 26, 11, SL, [S]);
  // moss on top
  const M = '#58a83a';
  layer(p, (q) => {
    q.P([[4.4, 7.6], [9.6, 3.6], [18, 2.4], [24.4, 5], [26.4, 8], [22.6, 7.2], [20.4, 9.6], [17.4, 7.4], [13.6, 9.2], [10.4, 7], [7.6, 10], [6, 8]], M);
    [[7.4, 9.6], [13.6, 9], [20.4, 9.4], [25.6, 8]].forEach(([x, y]) => q.E(x, y, 1.1, 1.2, M));
  }, 1, '#1f4a1c');
  lit(p, 1.35, (m) => m.P([[6, 6.6], [10, 3.8], [18, 2.6], [23.6, 4.8], [18, 4.2], [10.6, 5.2]], WHITE), [M]); speck(p, 93, 26, 5, 3, 21, 6, '#3f8a30', [M]); speck(p, 94, 14, 5, 3, 21, 4, '#a8ee78', [M, '#84c860']);
  // a sprig of fern and a little flower
  layer(p, (q) => { frond(q, [21.6, 5.6], [23, 2.6], [26, 1.4], 1.3, LEAF[2], '#b8f08a'); frond(q, [21.4, 5.6], [20.6, 2.6], [18.6, 1.2], 1.2, LEAF[1], '#8ada5e'); }, 1, LEAFE);
  layer(p, (q) => { q.L(11, 4.4, 11, 2.2, '#3f8a30', 0.5); q.E(11, 1.6, 1, 1, '#ffd0ec'); }); p.D(10.75, 1.25, GD);
  return fin(p);
}

/** The foot of a giant ancient tree. The top edge is simply cut off: the tree carries on above the screen. */
function gianttrunk() {
  const p = new HPX(64, 200), W = p.w, H = p.h, r = rng(4242), N = 9;
  const PAL = ['#2a1810', '#422818', '#5a3a25', '#724d30', '#8c623c', '#a87c4c', '#c2985e'];
  const ease = (y) => { const t = Math.max(0, (y - 236) / (H - 236)); return t * t * (0.55 + 0.45 * t); };
  const Lx = (y) => 29 - ease(y) * 26 + Math.sin(y / 41) * 1.6, Rx = (y) => 98 + ease(y) * 27 + Math.sin(y / 33 + 2) * 1.6;
  const offs = [], plate = [];
  for (let k = 0; k <= N; k++) { offs.push(r() * 60); plate.push(17 + r() * 15); }
  for (let y = 0; y < H; y++) {
    const L = Lx(y), R = Rx(y), wd = R - L, t = ease(y);
    for (let x = Math.ceil(L); x <= Math.floor(R); x++) {
      const u = (x - L) / wd;
      let best = 99, kk = 0;
      for (let k = 1; k < N; k++) {
        const uk = k / N + 0.017 * Math.sin(y / 27 + k * 1.9) + 0.01 * Math.sin(y / 11 + k * 0.7), d = (u - uk) * wd;
        if (Math.abs(d) < Math.abs(best)) { best = d; kk = k; }
      }
      const ad = Math.abs(best), gap = 0.8 + (kk % 2 ? t * 6 : t * 1.2), ri = Math.min(N, Math.floor(u * N));
      let l = 0.6 + 0.52 * Math.cos((u - 0.34) * 2.5), idx;
      if (ad < gap) idx = ad < gap * 0.55 || t < 0.05 ? 0 : 1;
      else {
        if (best < 0 && ad < gap + 1.6) l -= 0.2; else if (best > 0 && ad < gap + 1.6) l += 0.2;
        const ph = (y + x * 0.35 + offs[ri]) % plate[ri];
        if (ph < 1.3) l -= 0.34; else if (ph < 2.6) l += 0.1;
        if (x - L < 2.5 || R - x < 2.5) l -= 0.16;
        l += (r() - 0.5) * 0.12;
        idx = Math.max(1, Math.min(6, Math.round(l * 5.2 - 0.4)));
      }
      p.d[y * W + x] = PAL[idx];
    }
  }
  const BARK = PAL.slice();
  // a hollow knot and a smaller one
  [[36, 86, 4.2, 6.4], [25.5, 137, 2.2, 3.2]].forEach(([x, y, rx, ry]) => {
    inside(p, BARK, (q) => { q.E(x, y, rx + 2.4, ry + 2.6, PAL[2]); q.E(x - 0.4, y - 0.4, rx + 1.6, ry + 1.8, PAL[5]); q.E(x, y, rx + 0.8, ry + 1, PAL[3]); q.E(x, y, rx, ry, '#170c08'); });
    inside(p, ['#170c08'], (q) => { q.E(x + 0.8, y + 1.2, rx * 0.7, ry * 0.7, '#0c0604'); });
    arc(p, x, y, rx + 2.8, 0.6, 2.6, PAL[1], 0.5, ry + 3); arc(p, x, y, rx + 2.8, 3.6, 5.6, PAL[6], 0.5, ry + 3);
  });
  // moss, thickest on the lit side and on the roots
  const MOSS = ['#2c6a2a', '#4a983a', '#6cbc4c', '#98dc68'];
  [[17, 38, 4, 11], [15.6, 96, 3.4, 14], [21.5, 150, 5, 8], [9, 176, 5.5, 6], [47, 168, 4, 7], [56, 186, 5, 6], [44.5, 58, 2.6, 6], [20.5, 11, 3.6, 8], [26.5, 176, 3, 6], [31, 60, 2, 4]].forEach(([mx, my, rx, ry], bi) => {
    const m = new HPX(64, 200);
    for (let y = Math.floor((my - ry - 2) * 2); y <= (my + ry + 2) * 2; y++) {
      for (let x = Math.floor((mx - rx - 2) * 2); x <= (mx + rx + 2) * 2; x++) {
        const dx = (x / 2 - mx) / rx, dy = (y / 2 - my) / ry, a = Math.atan2(dy, dx);
        const rag = 0.1 * Math.sin(a * 3 + bi) + 0.07 * Math.sin(a * 7 + bi * 2) + 0.1 * Math.sin(y / 2.3 + bi) * Math.sin(x / 1.7);
        if (Math.hypot(dx, dy) < 0.92 + rag && BARK.includes(p.get(x, y)) && p.get(x, y) !== PAL[0]) m.set(x, y, MOSS[1]);
      }
    }
    for (let i = 0; i < m.d.length; i++) {
      if (!m.d[i]) continue;
      const up = m.d[i - m.w], dn = m.d[i + m.w], rt = m.d[i + 1];
      p.d[i] = !up ? MOSS[3] : !dn || !rt ? MOSS[0] : r() < 0.16 ? MOSS[2] : r() < 0.1 ? MOSS[0] : MOSS[1];
    }
  });
  // a vine climbing up, with leaves
  const vx = (y) => 41.5 + 3.2 * Math.sin(y / 13) + (y - 150) * 0.03;
  for (let y = 108; y < 199; y += 0.5) { p.D(vx(y), y, '#3f8a30'); p.D(vx(y) + 0.5, y, '#2c6a2a'); }
  for (let y = 112; y < 196; y += 9) {
    const s = (y / 9) % 2 < 1 ? -1 : 1, x = vx(y);
    layer(p, (q) => lens(q, [x, y], [x + s * 4.4, y - 2.6], [x + s * 1.4, y - 3.4], [x + s * 3.4, y + 0.6], '#63c44a'), 1, '#16441e'); p.L(x + s * 0.8, y - 0.6, x + s * 3.6, y - 2.2, '#b8f08a', 0.5);
  }
  // shelf mushrooms on the shady side
  [[50.5, 108, 4], [52, 113, 3], [49, 117.5, 2.4], [13.5, 68, 3]].forEach(([x, y, w]) => {
    layer(p, (q) => { dome(q, x, y, w, 2, y, '#e8a868'); q.R(x - w, y, w * 2 + 0.5, 0.75, '#fff0d0'); }, 1, '#4a2410');
    p.E(x - w * 0.3, y - 1.1, w * 0.5, 0.5, '#ffd0a0');
  });
  return fin(p);
}

// ================================================================ power shots and effects
function noteshot(f) {
  const p = new HPX(12, 12), C = '#e070ff', dy = f ? -0.5 : 0.5;
  tell(p, 4.6, 8.4 + dy, 2.3, 1.8, -0.4, C); p.R(6, 2.6 + dy, 1, 6.2, C);
  p.P([[6, 2.6 + dy], [9.6, 4.2 + dy], [9.6, 6.8 + dy], [8.6, 5.6 + dy], [7, 4.8 + dy]], C);
  tell(p, 4.4, 8.2 + dy, 1.3, 0.9, -0.4, WHITE); p.R(6.25, 3.2 + dy, 0.5, 4.6, '#ffe0ff'); p.L(7, 3.6 + dy, 9, 4.8 + dy, '#ffe0ff', 0.5);
  ol(p, '#7a1ab8', 1);
  behind(p, (q) => { q.stamp(p); ol(q, '#ffb8ff', 1); recolor(q, (x, y) => ((x + y + f) % 2 ? null : undefined)); });
  (f ? [[1.5, 3], [10.5, 9.5]] : [[10.5, 1.5], [1.5, 5.5]]).forEach(([x, y]) => glint(p, x, y, 0.5, WHITE));
  return p;
}
function magmashot(f) {
  const p = new HPX(12, 12), M = '#ff5a1f';
  p.E(7, 6, f ? 3.6 : 3.9, f ? 3.6 : 3.2, M); p.E(3.4, f ? 5.4 : 6.6, 1.7, 1.3, M); p.E(1.5, f ? 7 : 5.2, 0.8, 0.7, M); p.P([[3, 5], [6, 3.6], [6, 8.6], [3, 7.4]], M);
  inside(p, M, (q) => { q.E(7.2, 5.8, 2.5, 2.3, '#ff9a1f'); q.E(7.6, 5.6, 1.5, 1.4, '#ffe14d'); q.E(8, 5.2, 0.6, 0.6, WHITE); });
  inside(p, [M, '#ff9a1f'], (q) => { q.P([[5.4, 8.4], [8.6, 9.6], [10.4, 7.6], [9, 8], [7, 7.8]], '#6a2414'); q.P([[4.6, 3.8], [6.4, 2.6], [8, 2.8], [6.2, 3.8]], '#6a2414'); q.E(3, f ? 5.6 : 6.8, 0.8, 0.5, '#6a2414'); });
  ol(p, '#5a1408', 1);
  p.R(f ? 0.5 : 1, f ? 4 : 8.5, 0.5, 0.5, '#ffb02e'); p.R(f ? 4.5 : 3.5, f ? 10 : 2.5, 0.5, 0.5, '#ffe14d');
  return p;
}
function ambershot() {
  const p = new HPX(10, 10), A = '#ffb22e';
  const dr = (m, dx, dy, c) => { m.E(5 + dx, 6 + dy, 3, 3, c); m.P([[2.3 + dx, 5 + dy], [5 + dx, 0.8 + dy], [7.7 + dx, 5 + dy]], c); };
  dr(p, 0, 0, A); lit(p, 0.78, (m) => { dr(m, 0, 0, WHITE); dr(m, -0.9, -0.9, null); });
  p.E(5, 6.2, 1.4, 1.5, '#ffd15e'); p.E(3.9, 5, 0.6, 1, '#fff0a8'); p.D(3.5, 4.25, WHITE); p.D(5.5, 7, '#8a4a12');
  ol(p, '#7a4208', 1);
  return p;
}
function starshot(f) {
  const p = new HPX(12, 12), rot = -Math.PI / 2 + (f ? Math.PI / 5 : 0);
  star(p, 6, 6, 5, 2.3, GD, rot); lit(p, 0.8, (m) => m.R(6, 0, 6, 12, WHITE), [GD]);
  star(p, 6, 6, 3, 1.4, GDL, rot); p.E(6, 6, 0.9, 0.9, WHITE);
  ol(p, '#8a5a08', 1);
  (f ? [[1, 1.5], [10.5, 10.5]] : [[10.5, 1.5], [1, 10.5]]).forEach(([x, y]) => glint(p, x, y, 0.5, WHITE));
  return p;
}
function charmshot(f) {
  const p = new HPX(12, 12), H = '#ff6fa8', k = f ? 1.12 : 1;
  const heart = (m, dx, dy, c) => { m.E(6 - 1.35 * k + dx, 5.4 + dy, 1.5 * k, 1.5 * k, c); m.E(6 + 1.35 * k + dx, 5.4 + dy, 1.5 * k, 1.5 * k, c); m.P([[6 - 2.8 * k + dx, 5.8 + dy], [6 + 2.8 * k + dx, 5.8 + dy], [6 + dx, 5.8 + 3.3 * k + dy]], c); };
  heart(p, 0, 0, H); lit(p, 0.78, (m) => { heart(m, 0, 0, WHITE); heart(m, -0.6, -0.6, null); });
  p.E(4.8, 4.8, 0.7, 0.5, '#ffd0e4'); p.D(4.25, 4.5, WHITE);
  ol(p, '#8a1a48', 1);
  // the sound ring
  const R = f ? 5.4 : 4.6, c = f ? '#ffd0e4' : '#ff9ac4';
  arc(p, 6, 6.2, R, -0.75, 0.75, c, 0.5); arc(p, 6, 6.2, R, Math.PI - 0.75, Math.PI + 0.75, c, 0.5);
  if (f) { arc(p, 6, 6.2, 4.2, -0.5, 0.5, '#ff9ac4', 0.5); arc(p, 6, 6.2, 4.2, Math.PI - 0.5, Math.PI + 0.5, '#ff9ac4', 0.5); }
  return p;
}
/** A golden amber crystal frame: the middle is empty so the creature caught inside shows through. */
function amberblock() {
  const p = new HPX(28, 28);
  const O = [[7, 1.5], [21, 1.5], [26.5, 7], [26.5, 21], [21, 26.5], [7, 26.5], [1.5, 21], [1.5, 7]], I = [[9, 6], [19, 6], [22, 9], [22, 19], [19, 22], [9, 22], [6, 19], [6, 9]];
  const FC = ['#fff0a8', '#ffd870', '#e89a22', '#d98a1d', '#c26f0c', '#e08a1a', '#ffc94a', '#ffe08a'];
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; p.P([O[i], O[j], I[j], I[i]], FC[i]); }
  // crystal points
  layer(p, (q) => { q.P([[3, 6], [1, 1], [6.6, 2.6]], '#ffe08a'); q.P([[25, 22], [27, 27], [21.4, 25.4]], '#d98a1d'); q.P([[22.4, 2.4], [26.4, 1.4], [25.6, 5.6]], '#ffc94a'); }, 0);
  p.L(1.6, 1.6, 4.6, 4.2, WHITE, 0.5); p.L(26, 26.2, 23.6, 23.8, '#a85a08', 0.5);
  // light on the edges
  path(p, [[7.4, 2.2], [20.6, 2.2]], WHITE, 0.5); path(p, [[2.2, 7.4], [2.2, 20.4]], '#fff8d0', 0.5); path(p, [[7, 2.4], [2.4, 7]], WHITE, 0.5);
  path(p, [[9.4, 21.6], [18.8, 21.6], [21.6, 18.8], [21.6, 9.4]], '#ffe08a', 0.5);
  p.L(4, 12, 4.6, 17, '#fff8d0', 0.5); p.L(11, 3.6, 16, 4.2, '#fff8d0', 0.5); p.L(24, 11, 23.4, 16, '#c26f0c', 0.5); p.L(12, 24, 17, 24.4, '#a85a08', 0.5);
  fin(p, 2, '#7a4208');
  // a sheen across the see-through middle
  p.L(8.5, 12, 12, 8.5, '#fff0a8', 0.5); p.L(8.5, 14.5, 14.5, 8.5, '#fff0a8', 0.5); p.L(17.5, 19.5, 19.5, 17.5, '#ffd870', 0.5);
  glint(p, 5.5, 5, 1, WHITE);
  return p;
}
/** A sleepy bubble: Zs at the top, an open ring below so the sleeping creature shows through. */
function zzz() {
  const p = new HPX(24, 24);
  ring(p, 11, 14, 9.4, 8.4, '#bfe6ff');
  lit(p, 0.8, (m) => { m.E(11, 14, 9.6, 9.6, WHITE); m.E(9.6, 12.6, 9.6, 9.6, null); });
  arc(p, 11, 14, 9, Math.PI * 0.95, Math.PI * 1.45, WHITE, 0.5);
  fin(p, 1, '#2a5a9a');
  p.L(4.6, 11, 7, 7.6, '#e8f8ff', 0.5); p.L(4.2, 13.4, 4.6, 12.2, '#e8f8ff', 0.5);
  const Z = (q, x, y, s, t) => { q.R(x, y, s, t, WHITE); q.R(x, y + s - t, s, t, WHITE); q.P([[x + s - t * 1.4, y + t], [x + s - 0.5, y + t], [x + t * 1.4 - 0.5, y + s - t], [x, y + s - t]], WHITE); };
  layer(p, (q) => Z(q, 7.5, 6.5, 3, 0.75), 1, '#2a5a9a');
  layer(p, (q) => Z(q, 11.5, 3.5, 4, 1), 2, '#2a5a9a');
  layer(p, (q) => { Z(q, 16.5, 1, 6, 1.5); lit(q, 0.86, (m) => m.R(16.5, 5.5, 6, 1.5, WHITE)); }, 2, '#2a5a9a');
  return p;
}

// ================================================================ registry
/** Every texture this file makes: key -> a function that returns its frames. */
export const PROP_FRAMES = {
  shopstall: () => [shopstall()],
  foodcart: () => [foodcart()],
  tm: () => [tm(0), tm(1), tm(2)],
  elevator: () => [elevator(false), elevator(true)],
  roomdoor: () => [roomdoor()],
  bed: () => [bed()],
  bench: () => [bench()],
  poster: () => [poster()],
  rug: () => [rug()],
  shelf: () => [shelf()],
  lamp: () => [lamp()],
  plantpot: () => [plantpot()],
  sofa: () => [sofa()],
  chair: () => [chair()],
  locker: () => [locker()],
  table_hq: () => [tableHQ()],
  screen: () => [screen(0), screen(1)],
  window_base: () => [windowBase()],
  icons: () => ICONS.map((fn) => fn()),
  slot: () => [slot(false), slot(true)],
  arrowsign: () => [arrowsign(0), arrowsign(1), arrowsign(2), arrowsign(3)],
  timegate: () => [timegate(0), timegate(1), timegate(2)],
  hourglass: () => [hourglass()],
  clockruin: () => [clockruin()],
  cavemouth: () => [cavemouth()],
  campfire: () => [campfire(0), campfire(1)],
  drumset: () => [drumset()],
  kinnor: () => [kinnor()],
  stonetable: () => [stonetable()],
  furbed: () => [furbed()],
  cavepaint: () => [cavepaint()],
  torch: () => [torch(0), torch(1)],
  nest: () => [nest()],
  cycad: () => [cycad()],
  treefern: () => [treefern()],
  mossrock: () => [mossrock()],
  gianttrunk: () => [gianttrunk()],
  noteshot: () => [noteshot(0), noteshot(1)],
  magmashot: () => [magmashot(0), magmashot(1)],
  ambershot: () => [ambershot()],
  starshot: () => [starshot(0), starshot(1)],
  charmshot: () => [charmshot(0), charmshot(1)],
  amberblock: () => [amberblock()],
  zzz: () => [zzz()],

};

/** Animations: name -> [texture key, frames, frames per second]. */
const PROP_ANIMS = {
  tm_hum: ['tm', [1, 0], 4],
  screen_alert: ['screen', [0, 1], 3],
  timegate_spin: ['timegate', [0, 1, 2], 8],
  campfire_burn: ['campfire', [0, 1], 8],
  torch_burn: ['torch', [0, 1], 8],
  noteshot_fly: ['noteshot', [0, 1], 10],
  magmashot_fly: ['magmashot', [0, 1], 10],
  starshot_fly: ['starshot', [0, 1], 10],
  charmshot_fly: ['charmshot', [0, 1], 10],

};

/** Register every texture in PROP_FRAMES with Phaser and create the animations. */
export function makePropArt(scene) {
  Object.keys(PROP_FRAMES).forEach((key) => {
    const frames = PROP_FRAMES[key]();
    if (frames.length === 1) single(scene, key, frames[0]); else sheet(scene, key, frames);
  });
  Object.keys(PROP_ANIMS).forEach((name) => {
    const [tex, frames, rate] = PROP_ANIMS[name];
    if (scene.anims.exists && scene.anims.exists(name)) return;
    scene.anims.create({ key: name, frames: frames.map((frame) => ({ key: tex, frame })), frameRate: rate, repeat: -1 });
  });
}
