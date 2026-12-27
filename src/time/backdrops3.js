// Backdrops for the last stages of Traveling Through Time: the dark future, the Gremlin King's castle,
// his donut hall, and the Time World breaking apart. Same rules as backdrops2.js: drawn straight at the
// sharper size (`hd: true`), coordinates are game units (384 x 216) where half units are real pixels, and
// only fillStyle + fillRect are used.
import { BG } from '../gfx/tiles.js';
import { rng, shade, mix } from '../gfx/px.js';

const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
/** Snap to the half-unit grid so edges stay crisp. */
const S = (v) => Math.round(v * 2) / 2;
/** A filled oval made of thin rows, so the edge stays crisp. */
function oval(c, cx, cy, rx, ry, col) {
  ry = Math.max(0.5, S(ry)); cy = S(cy); c.fillStyle = col;
  for (let y = -ry; y < ry; y += 0.5) { const hw = rx * Math.sqrt(Math.max(0, 1 - ((y + 0.25) / ry) ** 2)); if (hw > 0.25) c.fillRect(S(cx - hw), cy + y, Math.round(hw * 4) / 2, 0.5); }
}
/** Draw three times so the picture carries on across the seam when it scrolls. */
const wrap = (w, fn) => { fn(0); fn(w); fn(-w); };
const mod = (x, w) => ((x % w) + w) % w;
/** The height of a wavy edge that repeats cleanly every w units (same recipe as backdrops2.js). */
function ridgeFn(w, base, amp, seed) {
  const r = rng(seed), ph = [r() * 6.28, r() * 6.28, r() * 6.28], k = [1 + Math.floor(r() * 2), 3 + Math.floor(r() * 2), 6 + Math.floor(r() * 3)];
  return (x) => { let v = 0; for (let i = 0; i < 3; i++) v += Math.sin((x / w) * 6.2832 * k[i] + ph[i]) / (i + 1); return Math.round((base - v * amp) * 2) / 2; };
}
/** A wavy edge; everything below it is filled. */
function ridge(c, w, h, base, amp, col, seed, cap) {
  const f = ridgeFn(w, base, amp, seed);
  for (let x = 0; x < w; x += 0.5) { const y = f(x); R(c, x, y, 0.5, h - y, col); if (cap) R(c, x, y, 0.5, 1.5, cap); }
}
/** A jagged line that repeats every w units: random heights joined by straight runs. */
function jag(w, seed, step, amp) {
  const r = rng(seed), n = Math.max(2, Math.round(w / step)), pts = [];
  for (let i = 0; i < n; i++) pts.push((r() - 0.5) * 2 * amp);
  return (x) => { const u = (mod(x, w) / w) * n, i = Math.floor(u) % n, f = u - Math.floor(u); return pts[i] * (1 - f) + pts[(i + 1) % n] * f; };
}
/** A straight stroke, drawn as rows or columns so see-through colours never double up. t..t1 = thickness. */
function seg(c, x0, y0, x1, y1, t, col, t1 = t) {
  c.fillStyle = col;
  const dx = x1 - x0, dy = y1 - y0;
  if (Math.abs(dy) >= Math.abs(dx)) {
    const n = Math.max(1, Math.round(Math.abs(dy) * 2)), sy = dy < 0 ? -0.5 : 0.5, top = S(y0) - (dy < 0 ? 0.5 : 0);
    for (let i = 0; i < n; i++) { const k = i / n, tt = Math.max(0.5, S(t + (t1 - t) * k)); c.fillRect(S(x0 + dx * k - tt / 2), top + i * sy, tt, 0.5); }
  } else {
    const n = Math.max(1, Math.round(Math.abs(dx) * 2)), sx = dx < 0 ? -0.5 : 0.5, left = S(x0) - (dx < 0 ? 0.5 : 0);
    for (let i = 0; i < n; i++) { const k = i / n, tt = Math.max(0.5, S(t + (t1 - t) * k)); c.fillRect(left + i * sx, S(y0 + dy * k - tt / 2), 0.5, tt); }
  }
}
/** A soft light: see-through ovals stacked up, brightest in the middle. rgb is 'r,g,b'. */
function glow(c, cx, cy, rx, ry, rgb, a, n = 6) { for (let i = 0; i < n; i++) { const k = 1 - i / n; oval(c, cx, cy, rx * k, ry * k, `rgba(${rgb},${a})`); } }
/** A hoop: an oval outline t units thick. */
function ring(c, cx, cy, r, t, col) {
  c.fillStyle = col; cx = S(cx); cy = S(cy);
  for (let y = -r; y < r; y += 0.5) {
    const m = y + 0.25, q = r - t, xo = S(Math.sqrt(Math.max(0, r * r - m * m))), xi = Math.abs(m) < q ? S(Math.sqrt(q * q - m * m)) : 0;
    if (xo <= 0) continue;
    if (xi <= 0) c.fillRect(cx - xo, cy + y, xo * 2, 0.5); else if (xo > xi) { c.fillRect(cx - xo, cy + y, xo - xi, 0.5); c.fillRect(cx + xi, cy + y, xo - xi, 0.5); }
  }
}
/** A pointed roof or shard; `lean` pushes the tip sideways so it looks crooked. */
function spire(c, cx, top, hw, hgt, col, lean = 0) {
  c.fillStyle = col;
  for (let y = 0; y < hgt; y += 0.5) { const k = (y + 0.5) / hgt, half = Math.max(0.25, hw * k); c.fillRect(S(cx + lean * (1 - k) ** 2 - half), top + y, Math.max(0.5, S(half * 2)), 0.5); }
}
/** Calls fn(y, left, right) for every half-unit row of a pointed-arch opening. */
function archRows(cx, spring, wd, bottom, fn) {
  for (let y = S(spring - wd * 0.866); y < bottom; y += 0.5) {
    const t = spring - y, hw = t > 0 ? Math.sqrt(Math.max(0, wd * wd - t * t)) - wd / 2 : wd / 2;
    if (hw >= 0.25) fn(y, S(cx - hw), S(cx + hw));
  }
}
/** How far a pointed arch has dropped at v (0 = the tip, 1 = where it meets the pillar), 0..1. */
const archDrop = (v) => 1 - Math.sqrt(Math.max(0, 1.22 * 1.22 - (Math.min(1, v) + 0.22) ** 2)) / 1.2;

// ---------------------------------------------------------------- the dark future
/** A bank of heavy cloud: lumps with a faintly lit upper edge. */
function cloudBank(c, w, y, n, s, col, rim, seed) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = (i + r() * 0.8) * (w / n), yy = y + (r() - 0.5) * s * 0.5, m = 4 + Math.floor(r() * 3), parts = [];
    for (let j = 0; j < m; j++) parts.push([x + (j - m / 2) * s * 0.7 + r() * s * 0.3, yy - r() * s * 0.3, s * (0.6 + r() * 0.5), s * (0.24 + r() * 0.14)]);
    wrap(w, (d) => parts.forEach((p) => oval(c, p[0] + d, p[1] - 1, p[2] + 0.5, p[3], rim)));
    wrap(w, (d) => parts.forEach((p) => oval(c, p[0] + d, p[1], p[2], p[3], col)));
  }
}
/** The Gremlin King's castle, far away. Two ear-towers and two green windows: it looks a bit like him. */
function gremlinCastle(c, x, b, col) {
  const win = (wx, wy, ww, wh, core, rgb) => { glow(c, wx + ww / 2, wy + wh / 2, 4.5, 4.5, rgb, 0.07, 3); R(c, wx, wy, ww, wh, core); };
  R(c, x - 38, b - 13, 76, 18, col);
  for (let i = 0; i < 19; i += 2) R(c, x - 38 + i * 4, b - 15, 4, 2, col);
  // towers: [left edge, width, height, roof height, how far the tip leans]
  [[-36, 9, 31, 15, -2.5], [20, 7, 61, 21, 3], [31, 10, 25, 0, 0], [-22, 6, 23, 10, 1.5]].forEach(([dx, tw, th, rh, lean]) => {
    R(c, x + dx, b - th, tw, th, col);
    if (rh) { R(c, x + dx - 1, b - th - 1, tw + 2, 1.5, col); spire(c, x + dx + tw / 2, b - th - rh, tw / 2 + 1.5, rh, col, lean); }
    else { R(c, x + dx - 1, b - th - 1, tw + 2, 2, col); for (let i = 0; i < tw + 2; i += 4) R(c, x + dx - 1 + i, b - th - 3, 2, 2, col); }
  });
  // the keep, with a crooked roof and two pointy ears
  R(c, x - 10, b - 45, 20, 45, col); R(c, x - 11, b - 46, 22, 2, col);
  spire(c, x, b - 46 - 21, 8.5, 21, col, 3.5);
  spire(c, x - 9.5, b - 46 - 15, 3, 15, col, -5); spire(c, x + 9.5, b - 46 - 15, 3, 15, col, 5);
  R(c, x + 23.5, b - 61 - 21 - 6, 0.5, 7, col); R(c, x + 24, b - 61 - 21 - 6, 4, 1, '#5a2c80'); R(c, x + 24, b - 61 - 21 - 5, 3, 1, '#5a2c80'); R(c, x + 24, b - 61 - 21 - 4, 1.5, 0.5, '#5a2c80');
  // windows: green "eyes" on the keep, purple ones elsewhere, and the gate
  win(x - 6.5, b - 38, 3.5, 1.5, '#a6f070', '140,255,90'); R(c, x - 6.5, b - 38.5, 2, 0.5, '#a6f070');
  win(x + 3, b - 38, 3.5, 1.5, '#a6f070', '140,255,90'); R(c, x + 4.5, b - 38.5, 2, 0.5, '#a6f070');
  [[22.5, 52], [22.5, 40], [22.5, 24], [-32.5, 22], [-19.5, 15]].forEach(([dx, up]) => win(x + dx, b - up, 1.5, 2.5, '#c08cff', '170,100,255'));
  win(x + 35, b - 17, 1.5, 2, '#a6f070', '140,255,90');
  archRows(x, b - 5, 7, b + 2, (y, l, r) => R(c, l, y, r - l, 0.5, '#4d2c78'));
  for (let i = -2; i <= 2; i += 2) R(c, x + i - 0.5, b - 11, 0.5, 13, col);
}
/** One ruined house of the old village. kind 0 = roof with a hole, 1 = tall with a steep roof, 2 = roof gone. */
function ruin(c, x, base, wd, ht, kind, col, rim, lit, seed) {
  const r = rng(seed), cx = x + wd / 2, wt = base - ht, hollow = '#26142f';
  R(c, x, wt, wd, ht + 12, col);
  R(c, x + wd - 0.5, wt, 0.5, ht, rim);
  if (kind === 2) {
    for (let i = 0; i < wd; i += 2) { const up = S((i < 8 ? 12 - i * 1.2 : 0) + r() * 5); R(c, x + i, wt - up, 2, up, col); if (i < 2) R(c, x, wt - up, 0.5, up, rim); }
    R(c, x + wd - 5, wt - 13, 4, 13, col); R(c, x + wd - 5.5, wt - 14, 5, 1.5, col); R(c, x + wd - 1.5, wt - 13, 0.5, 13, rim);
  } else {
    const rh = S(wd * (kind === 1 ? 0.72 : 0.5)), hw = wd / 2 + 2.5, top = wt - rh, dir = r() < 0.5 ? 1 : -1, bite = 0.12 + r() * 0.1;
    for (let y = 0; y < rh; y += 0.5) {
      // the roof has fallen in on one side: everything past a stepped, slanting line is gone
      const k = S((hw * (y + 0.5)) / rh), l = cx - k, q = cx + k, cut = S(cx + dir * (-bite * wd + (y / rh) * hw * 1.65 + (Math.floor(y / 2) % 2 ? 1.5 : 0)));
      const a = dir > 0 ? l : Math.max(l, cut), e = dir > 0 ? Math.min(q, cut) : q;
      if (e > a) R(c, a, top + y, e - a, 0.5, col);
      if (e < q || a > l) { R(c, dir > 0 ? q - 1 : l, top + y, 1, 0.5, col); R(c, S(cx + dir * k * 0.5), top + y, 1, 0.5, col); if (Math.round(y * 2) % 8 === 0) R(c, cx, top + y, dir * k, 0.5, col); } // bare rafters
      else R(c, q - 0.5, top + y, 0.5, 0.5, rim);
    }
    const chx = x + (r() < 0.5 ? 3 : wd - 7), ry = S(top + (rh * Math.abs(chx + 2 - cx)) / hw);
    R(c, chx, ry - 6, 4, 9, col); R(c, chx + 0.5, ry - 9, 4, 3.5, col); R(c, chx, ry - 10, 5.5, 1, col); R(c, chx + 4, ry - 9, 0.5, 9, rim);
  }
  // empty windows with a board across, and a doorway
  const nw = wd > 28 ? 2 : 1;
  for (let i = 0; i < nw; i++) {
    const wx = S(x + 4 + i * (wd - 13)), wy = wt + 5;
    if (lit && i === 0) { glow(c, wx + 2.5, wy + 3, 8, 8, '130,255,90', 0.05, 4); R(c, wx, wy, 5, 6, '#6fae48'); R(c, wx + 1, wy + 1, 3, 4, '#a6e070'); }
    else R(c, wx, wy, 5, 6, hollow);
    R(c, wx + 2, wy, 0.5, 6, col); R(c, wx, wy + 2.5, 5, 0.5, col); seg(c, wx - 1, wy + 5, wx + 6, wy + 1.5, 1, col);
  }
  R(c, S(cx) - 2.5, base - 9, 5, 12, '#0b0611'); seg(c, S(cx) - 2.5, base - 9, S(cx) + 1, base, 1, col);
}
/** A leafless tree. */
function bareTree(c, x, base, hgt, col, seed) {
  const r = rng(seed);
  const grow = (x0, y0, ang, len, t, depth) => {
    const x1 = x0 + Math.cos(ang) * len, y1 = y0 - Math.sin(ang) * len;
    seg(c, x0, y0, x1, y1, t, col, Math.max(0.5, t * 0.6));
    if (depth <= 0) return;
    const n = r() < 0.45 ? 3 : 2;
    for (let i = 0; i < n; i++) grow(x1, y1, ang + (i - (n - 1) / 2) * 0.8 + (r() - 0.5) * 0.5, len * (0.55 + r() * 0.2), Math.max(0.5, t * 0.6), depth - 1);
  };
  R(c, S(x - hgt * 0.07), base - 2, Math.max(1.5, S(hgt * 0.14)), 6, col);
  grow(x, base, 1.5708 + (r() - 0.5) * 0.3, hgt * 0.4, Math.max(1.5, hgt * 0.09), 3);
}
/** A stretch of broken fence: leaning pickets, gaps, snapped rails. */
function fence(c, x, base, n, col, rim, seed) {
  const r = rng(seed), sp = 4.5;
  [6, 12].forEach((up) => { const br = x + (1 + Math.floor(r() * (n - 2))) * sp, drop = S(3 + r() * 3); seg(c, x - 1, base - up, br, base - up, 1, col); seg(c, br + 2, base - up + drop, x + n * sp, base - up, 1, col); });
  for (let i = 0; i < n; i++) {
    const gone = r() < 0.2, ph = S(15 + r() * 6), lean = (r() - 0.5) * (r() < 0.25 ? 10 : 2.5);
    if (gone) { R(c, x + i * sp, base - S(3 + r() * 3), 2, 6, col); continue; }
    for (let y = 0; y < ph; y += 0.5) {
      const px = S(x + i * sp + lean * (y / ph)), tip = ph - y, wd = tip <= 1 ? 1 : 2;
      R(c, px + (2 - wd) / 2, base - y - 0.5, wd, 0.5, col); if (wd === 2) R(c, px + 1.5, base - y - 0.5, 0.5, 0.5, rim);
    }
  }
}
/** A crooked street lamp with a sickly green light. */
function lamp(c, x, base, hgt, lean, col, rim) {
  const dir = lean >= 0 ? 1 : -1, tx = x + lean, ty = base - hgt, lx = tx + dir * 9, ly = ty + 3;
  glow(c, lx, ly + 3, 36, 30, '120,255,90', 0.02, 9);
  glow(c, lx, ly + 3, 10, 9, '190,255,130', 0.07, 4);
  for (let y = 0; y < hgt; y += 0.5) { const px = S(x + lean * (y / hgt) ** 1.6 - 0.75); R(c, px, base - y - 0.5, 1.5, 0.5, col); R(c, px + (dir > 0 ? 1 : 0), base - y - 0.5, 0.5, 0.5, rim); }
  R(c, x - 2.5, base - 5, 5, 8, col); R(c, x - 1.5, base - 8, 3, 3, col); R(c, x - 2.5, base - 5, 5, 0.5, rim);
  for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI; R(c, S(tx + dir * 4.5 * (1 - Math.cos(a)) - 0.75), S(ty - 4.5 * Math.sin(a) - 0.75), 1.5, 1.5, col); }
  R(c, lx - 0.5, ty, 0.5, 2, col); R(c, lx - 3.5, ly - 1, 7, 1.5, col); R(c, lx - 2, ly - 2, 4, 1, col);
  R(c, lx - 2.5, ly + 0.5, 5, 5.5, '#8fe65e'); R(c, lx - 1.5, ly + 1.5, 3, 3.5, '#e6ffc4');
  R(c, lx - 0.5, ly + 0.5, 0.5, 5.5, col); R(c, lx - 3, ly + 6, 6, 1, col); R(c, lx - 1, ly + 7, 2, 1, col);
}

// ---------------------------------------------------------------- the castle
/** A tall pointed window looking out at the dark sky. */
function gothicWindow(c, cx, spring, wd, bottom, seed, moon) {
  const r = rng(seed), top = spring - wd * 0.866, bar = '#17111f';
  archRows(cx, spring, wd + 8, bottom, (y, a, b) => R(c, a, y, b - a, 0.5, '#5b4f70'));
  archRows(cx, spring, wd + 6.5, bottom, (y, a, b) => R(c, a, y, b - a, 0.5, '#6f6288'));
  archRows(cx, spring, wd + 5, bottom, (y, a, b) => R(c, a, y, b - a, 0.5, '#4a3f5c'));
  archRows(cx, spring, wd + 2.5, bottom, (y, a, b) => R(c, a, y, b - a, 0.5, '#1d1628'));
  const clouds = []; for (let i = 0; i < 4; i++) clouds.push([cx + (r() - 0.5) * wd, top + 14 + i * 13 + r() * 6, 7 + r() * 7, 2 + r() * 1.5, i < 2 ? '#1c0d30' : '#3a1a4e']);
  const peaks = []; for (let i = 0; i < 5; i++) peaks.push([cx - wd / 2 + (i + r() * 0.8) * (wd / 5), bottom - 6 - r() * 12, 1 + r() * 1.5]);
  archRows(cx, spring, wd, bottom, (y, a, b) => {
    const k = (y - top) / (bottom - top);
    const clip = (x0, x1, col) => { const l = Math.max(a, S(x0)), q = Math.min(b, S(x1)); if (q > l) R(c, l, y, q - l, 0.5, col); };
    R(c, a, y, b - a, 0.5, mix('#2a1450', '#8a3c84', k ** 1.3));
    if (moon) { const dy = y + 0.25 - (top + 24); if (Math.abs(dy) < 5.5) { const hw = Math.sqrt(30.25 - dy * dy); clip(cx + 4 - hw, cx + 4 + hw, '#c0588c'); } }
    clouds.forEach(([ox, oy, rx, ry, col]) => { const dy = (y + 0.25 - oy) / ry; if (Math.abs(dy) < 1) { const hw = rx * Math.sqrt(1 - dy * dy); clip(ox - hw, ox + hw, col); } });
    peaks.forEach(([px, py, hw]) => { if (y >= py) clip(px - Math.min(3.5, hw * 0.3 + (y - py) * 0.5), px + Math.min(3.5, hw * 0.3 + (y - py) * 0.5), '#150a22'); });
    if (y >= bottom - 5) clip(cx - wd, cx + wd, '#150a22');
    clip(cx - 0.75, cx + 0.75, bar);
    if (Math.abs(y - spring) < 0.75 || Math.abs(y - (spring + bottom) / 2) < 0.75) R(c, a, y, b - a, 0.5, bar);
    R(c, a, y, 0.5, 0.5, '#0f0a16');
  });
  R(c, cx - wd / 2 - 6, bottom, wd + 12, 3, '#5b4f70'); R(c, cx - wd / 2 - 6, bottom, wd + 12, 0.5, '#8478a0'); R(c, cx - wd / 2 - 5, bottom + 3, wd + 10, 1.5, 'rgba(8,4,14,0.55)');
}
/** A wall torch burning with a purple flame, and its pool of light. */
function torch(c, x, y) {
  glow(c, x, y - 6, 58, 50, '170,90,255', 0.028, 9);
  glow(c, x, y - 6, 16, 14, '205,150,255', 0.05, 4);
  R(c, x - 0.5, y + 1, 1, 9, '#120d19'); R(c, x - 0.5, y + 9, 1, 1, '#4f4462'); R(c, x - 3.5, y - 1, 7, 2.5, '#120d19'); R(c, x - 2.5, y + 1.5, 5, 1.5, '#120d19'); R(c, x - 3.5, y - 1, 7, 0.5, '#6a5e80');
  oval(c, x, y - 5, 3, 4.5, '#7a3ee0'); spire(c, x, y - 15, 2.5, 7, '#7a3ee0', 2);
  oval(c, x, y - 4, 2, 3, '#b884ff'); spire(c, x, y - 10, 1.5, 4, '#b884ff', 1); oval(c, x, y - 3.5, 1, 1.5, '#f2e2ff');
}
/** A hanging chain: links seen face-on (a little loop) and edge-on (a bar) in turn. s = size. */
function chain(c, x, y0, len, col, lite, s = 1) {
  const side = Math.max(0.5, S(s / 2)), step = S(2.5 * s), lh = S(3.5 * s), up = S(0.5 * s);
  for (let y = y0, i = 0; y < y0 + len; y += step, i++) {
    if (i % 2) {
      R(c, x - s, y - up, 2 * s, side, col); R(c, x - s, y - up + lh - side, 2 * s, side, col);
      R(c, x - s, y - up, side, lh, lite); R(c, x + s - side, y - up, side, lh, col);
    } else { R(c, S(x - s / 2), y - up, S(s), lh, col); R(c, S(x - s / 2), y - up, 0.5, lh, lite); }
  }
}

// ---------------------------------------------------------------- the crumbling Time World
/** A torn ribbon of some other time showing through the sky. paint(x on screen, top, bottom, x along the ribbon). */
function timeStrip(c, w, x0, x1, y0, y1, thick, seed, paint) {
  const jt = jag(w, seed, 8, 3.5), jb = jag(w, seed + 1, 6, 3.5);
  for (let x = x0; x < x1; x += 0.5) {
    const k = (x - x0) / (x1 - x0), env = Math.sin(k * Math.PI) ** 0.5, half = (thick / 2) * env;
    if (half < 1) continue;
    const yc = y0 + (y1 - y0) * k, top = S(yc - half + jt(x) * env), bot = S(yc + half + jb(x) * env), xx = mod(x, w);
    paint(xx, top, bot, x - x0);
    R(c, xx, top - 3, 0.5, 1.5, 'rgba(255,90,230,0.28)'); R(c, xx, top - 1.5, 0.5, 1, 'rgba(120,250,255,0.75)'); R(c, xx, top - 0.5, 0.5, 1, '#ffffff');
    R(c, xx, bot - 0.5, 0.5, 1, '#ffffff'); R(c, xx, bot + 0.5, 0.5, 1, 'rgba(120,250,255,0.75)'); R(c, xx, bot + 1.5, 0.5, 1.5, 'rgba(255,90,230,0.28)');
  }
}
/** A clock face shattered by three straight cracks; the pieces drift outwards, hands and all. */
function brokenClock(c, cx, cy, rad, seed) {
  const r = rng(seed), TAU = 6.2832, a0 = r() * 3.14, lines = [], hands = [[-1.5708, 0.64], [0.35, 0.44]];
  for (let i = 0; i < 3; i++) { const a = a0 + i * 1.05 + (r() - 0.5) * 0.5; lines.push([(r() - 0.5) * rad * 0.7, (r() - 0.5) * rad * 0.7, Math.cos(a), Math.sin(a)]); }
  // what the whole clock looks like at a point: 0 nothing, 1 rim, 2 face, 3 marks and hands, 4 a glowing broken edge
  const pic = (px, py) => {
    const rr = Math.hypot(px, py); if (rr > rad) return 0;
    if (lines.some(([lx, ly, nx, ny]) => Math.abs((px - lx) * nx + (py - ly) * ny) < 0.55)) return 4;
    if (rr > rad - 2) return 1;
    for (let t = 0; t < 12; t++) { const a = (t / 12) * TAU, s = t % 3 ? 0.5 : 1; if (Math.abs(px - Math.cos(a) * (rad - 4.5)) < s && Math.abs(py - Math.sin(a) * (rad - 4.5)) < s) return 3; }
    for (const [a, len] of hands) { const ux = Math.cos(a), uy = Math.sin(a), along = px * ux + py * uy; if (along > -1 && along < rad * len && Math.abs(px * uy - py * ux) < 0.75) return 3; }
    return 2;
  };
  const n = Math.round(rad * 4), ids = [], kinds = [], mid = {};
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const px = -rad + i * 0.5 + 0.25, py = -rad + j * 0.5 + 0.25, k = pic(px, py); let id = 0;
    lines.forEach(([lx, ly, nx, ny], q) => { if ((px - lx) * nx + (py - ly) * ny > 0) id |= 1 << q; });
    ids.push(id); kinds.push(k);
    if (k) { const m = mid[id] || (mid[id] = [0, 0, 0]); m[0] += px; m[1] += py; m[2]++; }
  }
  const cols = [null, 'rgba(255,240,200,0.62)', 'rgba(132,112,214,0.45)', 'rgba(255,244,214,0.95)', 'rgba(205,255,255,0.95)'];
  Object.keys(mid).forEach((key) => {
    const id = +key, m = mid[id], mx = m[0] / m[2], my = m[1] / m[2], d = Math.hypot(mx, my) || 1, push = rad * (0.22 + r() * 0.3);
    const ox = cx - rad + S((mx / d) * push + (r() - 0.5) * 3), oy = cy - rad + S((my / d) * push + (r() - 0.5) * 3);
    for (let j = 0; j < n; j++) {
      let run = 0, start = 0;
      for (let i = 0; i <= n; i++) {
        const k = i < n && ids[j * n + i] === id ? kinds[j * n + i] : 0;
        if (k !== run) { if (run) R(c, ox + start * 0.5, oy + j * 0.5, (i - start) * 0.5, 0.5, cols[run]); run = k; start = i; }
      }
    }
  });
  // small splinters flying off
  for (let i = 0; i < 9; i++) { const a = r() * TAU, d = rad * (1.4 + r() * 0.7), s = 1 + r() * 2; spire(c, S(cx + Math.cos(a) * d), S(cy + Math.sin(a) * d), s * 0.6, S(s * 1.6), r() < 0.5 ? 'rgba(255,240,200,0.5)' : 'rgba(190,250,255,0.7)', (r() - 0.5) * 3); }
}
/** The points of a jagged crack. Angles are screen angles (0 = right, 1.57 = straight down). */
function crackPath(seed, x, y, ang, len, step, wob) {
  const r = rng(seed), pts = [[S(x), S(y)]];
  for (let d = 0; d < len;) { const a = ang + (r() - 0.5) * wob, s = step * (0.6 + r() * 0.8); x += Math.cos(a) * s; y += Math.sin(a) * s; d += s; pts.push([S(x), S(y)]); }
  return pts;
}
/** A glowing rift along a crack: white-hot core, cyan edge, magenta haze. Widest in the middle. */
function rift(c, pts, t, dx = 0) {
  const n = pts.length - 1, th = (i) => Math.sin((i / n) * Math.PI) ** 0.6;
  [[7, 'rgba(255,70,220,0.08)'], [4, 'rgba(255,110,235,0.20)'], [1.5, 'rgba(120,245,255,0.85)'], [0, '#ffffff']].forEach(([grow, col]) => {
    for (let i = 0; i < n; i++) seg(c, pts[i][0] + dx, pts[i][1], pts[i + 1][0] + dx, pts[i + 1][1], 0.5 + (t + grow) * th(i) + grow * 0.25, col, 0.5 + (t + grow) * th(i + 1) + grow * 0.25);
  });
}
/** A crack with side branches, carried across the seam. */
function riftTree(c, w, seed, x, y, ang, len, t) {
  const r = rng(seed + 7), main = crackPath(seed, x, y, ang, len, 9, 1.5), all = [[main, t]];
  [0.3, 0.52, 0.74].forEach((k, i) => { const p = main[Math.round(k * (main.length - 1))], side = (i % 2 ? -1 : 1) * (0.7 + r() * 0.5); all.push([crackPath(seed + 20 + i, p[0], p[1], ang + side, len * (0.25 + r() * 0.2), 6, 1.3), Math.max(0.5, t * 0.4)]); });
  wrap(w, (d) => all.forEach(([pts, tt]) => rift(c, pts, tt, d)));
}
/** The top edge of a floating chunk at x. spec = [x0, x1, lift, tilt, depth]. */
const chunkTop = (top, [x0, x1, lift, tilt], x) => S(top(x) + lift + tilt * (((x - x0) / (x1 - x0)) * 2 - 1));
/** A piece of broken hillside floating free: the old skyline on top, a torn underside. */
function chunk(c, w, top, spec, col, cap, seed) {
  const [x0, x1, , , depth] = spec, j = jag(w, seed, 4, 1), j2 = jag(w, seed + 1, 13, 1), under = shade(col, 0.74), band = mix(col, cap, 0.28);
  for (let x = x0; x < x1; x += 0.5) {
    const t = (x - x0 + 0.25) / (x1 - x0), xx = mod(x, w), y = chunkTop(top, spec, x);
    const th = Math.max(2, depth * Math.sin(t * Math.PI) ** 0.42 * (0.78 + 0.22 * j(x)) + depth * 0.3 * j2(x) * Math.sin(t * Math.PI)), b = S(y + th);
    R(c, xx, y, 0.5, b - y, col);
    if (th > 9) { R(c, xx, y + 4.5, 0.5, 0.5, band); R(c, xx, S(y + th * 0.55), 0.5, 0.5, under); }
    R(c, xx, Math.max(y + 1.5, b - 2.5), 0.5, Math.min(2.5, b - y - 1.5), under);
    R(c, xx, y, 0.5, 1.5, cap);
  }
  R(c, mod(x0, w), chunkTop(top, spec, x0), 0.5, 3, cap); R(c, mod(x1 - 0.5, w), chunkTop(top, spec, x1 - 0.5), 0.5, 3, cap);
}
/** Loose rocks drifting up between the chunks. */
function debris(c, w, n, y0, y1, col, cap, seed) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = S(r() * w), y = S(y0 + r() * (y1 - y0)), s = S(1 + r() * 3), hgt = S(1 + r() * 2), streak = r() < 0.5;
    wrap(w, (d) => { if (streak) R(c, S(x + d + s / 2 - 0.25), y + hgt, 0.5, 5, 'rgba(230,200,255,0.22)'); R(c, x + d, y, s, hgt, col); R(c, x + d + 0.5, y + hgt, Math.max(0.5, s - 1), 0.5, col); R(c, x + d, y, s, 0.5, cap); });
  }
}
/** A clock-flower from the Time World, knocked crooked. */
function clockFlower(c, x, y, s, lean, col, face) {
  seg(c, x, y + 4, x + lean, y - s, 2, col);
  oval(c, x + lean, y - s, s * 0.5, s * 0.5, col); oval(c, x + lean, y - s, s * 0.5 - 1.5, s * 0.5 - 1.5, face);
  R(c, S(x + lean) - 0.5, S(y - s) - S(s * 0.3), 0.5, S(s * 0.3), col); R(c, S(x + lean), S(y - s) - 0.5, S(s * 0.22), 0.5, col);
}

Object.assign(BG, {
  // the heroes' own village, years from now, under the Gremlin King: everything dark, his castle on the hill
  darkfuture: { sky: ['#07040e', '#0a0613', '#0e0819', '#120a1f', '#170c25', '#1c0e2b', '#221031', '#291336', '#30153a', '#37173d', '#3e193f', '#431b40', '#3d193c', '#351636'], layers: [
    { f: 0.03, hd: true, draw: (c, w, h) => {
      const r = rng(500);
      for (let i = 0; i < 30; i++) R(c, S(r() * w), S(r() * 80), 0.5, 0.5, r() < 0.5 ? '#5d4874' : '#3f2d56');
      const mx = 146, my = 52;
      glow(c, mx, my, 70, 54, '175,50,110', 0.03, 8);
      oval(c, mx, my, 19, 19, '#74295a'); oval(c, mx - 1.5, my - 1.5, 16.5, 16.5, '#8a3767');
      oval(c, mx - 7, my - 5, 4, 3, '#782c5c'); oval(c, mx + 5, my + 5, 5, 3.5, '#6c2654'); oval(c, mx + 3, my - 9, 2.5, 2, '#782c5c');
      cloudBank(c, w, 96, 5, 15, '#2a1434', '#3d1a42', 503);
      cloudBank(c, w, 50, 4, 24, '#160c21', '#2c1536', 502);
      cloudBank(c, w, 8, 5, 34, '#0b0612', '#190e24', 501);
      glow(c, mx, my, 44, 34, '175,50,110', 0.018, 5);
    } },
    { f: 0.09, hd: true, draw: (c, w, h) => {
      ridge(c, w, h, 146, 9, '#2f1739', 510);
      const hx = 118, hill = '#241131';
      wrap(w, (d) => gremlinCastle(c, hx + d, 110, '#1a0c25'));
      wrap(w, (d) => { oval(c, hx + d, 155, 90, 46, hill); oval(c, hx + d - 60, 166, 70, 30, hill); });
      ridge(c, w, h, 160, 6, hill, 511);
      // a winding road of tiny lights down the hill
      for (let i = 0; i < 10; i++) { const k = i / 9, px = S(hx + Math.sin(k * 5) * 12 + k * 22), py = S(116 + k * 38); R(c, px, py, 0.5, 0.5, i % 3 ? '#7a5aa8' : '#8fd060'); }
    } },
    { f: 0.24, hd: true, draw: (c, w, h) => {
      const col = '#130a1b', rim = '#2e1839';
      [[4, 30, 22, 0], [56, 22, 30, 1], [108, 36, 20, 2], [172, 24, 27, 0], [214, 34, 23, 0], [274, 24, 33, 1], [326, 32, 19, 2]]
        .forEach(([x, wd, ht, kind], i) => wrap(w, (d) => ruin(c, x + d, 172, wd, ht, kind, col, rim, i === 4, 530 + i)));
      [[45, 36], [96, 26], [158, 42], [258, 30], [312, 38], [370, 28]].forEach(([x, s], i) => wrap(w, (d) => bareTree(c, x + d, 172, s, col, 540 + i)));
      ridge(c, w, h, 170, 3, col, 520, '#1f1029');
    } },
    { f: 0.5, hd: true, draw: (c, w, h) => {
      const col = '#07040b', rim = '#24152f';
      [[72, 60, 5], [262, 68, -6]].forEach(([x, hg, lean]) => wrap(w, (d) => lamp(c, x + d, 178, hg, lean, col, rim)));
      [[2, 12], [100, 15], [184, 13], [288, 9], [338, 9]].forEach(([x, n], i) => wrap(w, (d) => fence(c, x + d, 178, n, col, rim, 560 + i)));
      ridge(c, w, h, 177, 2, col, 550, '#1a0f22');
      const r = rng(570);
      for (let i = 0; i < 34; i++) { const x = S(r() * w), s = 2 + r() * 3; wrap(w, (d) => { seg(c, x + d, 178, x + d - 1.5, 178 - s, 0.5, col); seg(c, x + d + 1, 178, x + d + 2, 177 - s, 0.5, col); }); }
      for (let i = 0; i < 70; i++) R(c, S(r() * w), S(16 + r() * 156), 0.5, 0.5, r() < 0.5 ? '#4a3a58' : '#6d5a7c');
      for (let i = 0; i < 26; i++) {
        const x = S(r() * w), y = S(36 + r() * 130), big = r() < 0.4, hot = ['#ff8a3a', '#ffb24e', '#ffd98a'][Math.floor(r() * 3)];
        wrap(w, (d) => { R(c, x + d - 1, y - 1, big ? 3 : 2.5, big ? 3 : 2.5, 'rgba(255,120,50,0.13)'); R(c, x + d, y, big ? 1 : 0.5, big ? 1 : 0.5, hot); if (big) { R(c, x + d - 0.5, y + 1, 0.5, 0.5, 'rgba(255,140,60,0.6)'); R(c, x + d - 1, y + 1.5, 0.5, 0.5, 'rgba(255,140,60,0.3)'); } });
      }
    } },
  ] },

  // inside the Gremlin King's castle: big stone blocks, pointed windows, purple torchlight
  castlein: { sky: ['#1b1524', '#1e1828', '#211a2c', '#211a2c', '#1e1828', '#1b1524'], layers: [
    { f: 0.12, hd: true, draw: (c, w, h) => {
      const r = rng(600), BW = 32, BH = 16;
      R(c, 0, 0, w, h, '#17111f');
      for (let row = 0; row * BH < h; row++) {
        const y = row * BH, off = row % 2 ? BW / 2 : 0, dim = 1 - (Math.abs(y + 8 - 92) / 110) * 0.3;
        for (let i = 0; i < w / BW; i++) {
          const x = i * BW + off, base = shade(mix('#342b42', '#41374f', r()), dim), lite = shade(base, 1.2), dark = shade(base, 0.72);
          const pits = [0, 1, 2].map(() => [1 + Math.floor(r() * 27), 2 + Math.floor(r() * 11), r() < 0.3 ? 2 : 1]);
          const crack = r() < 0.18 ? [5 + Math.floor(r() * 20), r() < 0.5 ? 1 : -1] : null;
          wrap(w, (d) => {
            R(c, x + d + 0.5, y + 0.5, BW - 1, BH - 1, base); R(c, x + d + 0.5, y + 0.5, BW - 1, 0.5, lite); R(c, x + d + 0.5, y + 0.5, 0.5, BH - 1, lite);
            R(c, x + d + 0.5, y + BH - 1, BW - 1, 0.5, dark); R(c, x + d + BW - 1, y + 0.5, 0.5, BH - 1, dark);
            pits.forEach(([px, py, s]) => R(c, x + d + px, y + py, s, 0.5, dark));
            if (crack) { seg(c, x + d + crack[0], y + 1, x + d + crack[0] + 2 * crack[1], y + 6, 0.5, dark); seg(c, x + d + crack[0] + 2 * crack[1], y + 6, x + d + crack[0] + crack[1], y + 11, 0.5, dark); }
          });
        }
      }
      // a ledge low on the wall, darker stone underneath
      R(c, 0, 148, w, 4, '#51465f'); R(c, 0, 148, w, 0.5, '#7b6f92'); R(c, 0, 151.5, w, 0.5, '#2b2336'); R(c, 0, 152, w, 2, 'rgba(8,4,14,0.45)');
      R(c, 0, 154, w, h - 154, 'rgba(10,6,16,0.32)');
      for (let y = 0; y < 26; y += 0.5) R(c, 0, y, w, 0.5, `rgba(8,4,14,${(0.5 * (1 - y / 26)).toFixed(3)})`);
      [64, 192, 320].forEach((x, i) => {
        wrap(w, (d) => { for (let y = 60; y < 200; y += 0.5) R(c, S(x + d - 13 + (y - 60) * 0.42), y, 26, 0.5, `rgba(190,130,255,${(0.075 * (1 - (y - 60) / 140)).toFixed(3)})`); });
        gothicWindow(c, x, 74, 26, 128, 610 + i, i === 1);
      });
      [0, 128, 256].forEach((x) => wrap(w, (d) => torch(c, x + d, 102)));
    } },
    { f: 0.26, hd: true, draw: (c, w, h) => {
      const col = '#251d31', lite = '#3d314d', dark = '#17111f', SP = 96, PW = 16, spring = 52, apex = 4;
      for (let x = 0; x < w; x += 0.5) {
        const u = mod(x + 0.25 - 48, SP), y = S(apex + (spring - apex) * archDrop(Math.abs(u - SP / 2) / (SP / 2 - PW / 2)));
        R(c, x, 0, 0.5, y, col); R(c, x, Math.max(0, y - 2), 0.5, 2, lite); R(c, x, Math.max(0, y - 3), 0.5, 0.5, dark); R(c, x, Math.max(0, y - 0.5), 0.5, 0.5, dark);
      }
      for (let px = 48; px < w; px += SP) {
        R(c, px - PW / 2, spring, PW, h - spring, col); R(c, px - PW / 2, spring, 2, h - spring, lite); R(c, px - PW / 2 + 2, spring, 1, h - spring, mix(col, lite, 0.45)); R(c, px + PW / 2 - 4, spring, 4, h - spring, dark); R(c, px + PW / 2 - 5.5, spring, 1.5, h - spring, mix(col, dark, 0.5));
        for (let y = spring + 30; y < h; y += 30) { R(c, px - PW / 2, y, PW, 0.5, dark); R(c, px - PW / 2, y + 0.5, PW, 0.5, lite); }
        R(c, px - PW / 2 - 2, spring - 3, PW + 4, 3, col); R(c, px - PW / 2 - 3, spring - 6, PW + 6, 3, col); R(c, px - PW / 2 - 3, spring - 6, PW + 6, 0.5, lite); R(c, px - PW / 2 - 2, spring - 0.5, PW + 4, 0.5, dark); R(c, px - PW / 2 - 3, spring - 6, 0.5, 3, lite);
        R(c, px - PW / 2 - 2, 166, PW + 4, 4, col); R(c, px - PW / 2 - 2, 166, PW + 4, 0.5, lite); R(c, px - PW / 2 - 4, 170, PW + 8, h - 170, col); R(c, px - PW / 2 - 4, 170, PW + 8, 0.5, lite);
      }
      // the Gremlin King's banners: purple with a green crown
      [48, 240].forEach((px) => {
        R(c, px - 7, 64, 14, 1.5, '#6a5e80');
        for (let x = -5.5; x < 5.5; x += 0.5) { const len = 36 - Math.abs(mod(x + 5.5, 3.5) - 1.75) * 2.4; R(c, px + x, 65.5, 0.5, S(len), Math.abs(x + 0.25) > 4.5 ? '#3a1250' : '#56207a'); }
        R(c, px - 5.5, 65.5, 11, 1, '#3a1250');
        R(c, px - 3.5, 80, 7, 2.5, '#8fe65e'); R(c, px - 3.5, 77, 1.5, 3, '#8fe65e'); R(c, px - 1, 75.5, 2, 4.5, '#8fe65e'); R(c, px + 2, 77, 1.5, 3, '#8fe65e'); R(c, px - 3.5, 82, 7, 0.5, '#5aa838');
        R(c, px - 2, 87, 1.5, 1.5, '#8fe65e'); R(c, px + 0.5, 87, 1.5, 1.5, '#8fe65e');
      });
      // chains hanging from the points of the arches
      [[96, 46, 0], [192, 30, 1], [288, 62, 0], [0, 38, 1]].forEach(([x, len, end]) => wrap(w, (d) => {
        chain(c, x + d, apex - 2, len + 2, '#5d5270', '#8a7ea0');
        const y = apex + len;
        if (end) { glow(c, x + d, y + 5, 20, 18, '170,90,255', 0.03, 5); R(c, x + d - 3, y, 6, 1, '#120d19'); R(c, x + d - 2.5, y + 1, 5, 7, '#7a3ee0'); R(c, x + d - 1.5, y + 2.5, 3, 4, '#c79cff'); R(c, x + d - 0.5, y + 4, 1, 2, '#f2e2ff'); [-2.5, 2].forEach((o) => R(c, x + d + o, y + 1, 0.5, 7, '#120d19')); R(c, x + d - 3, y + 8, 6, 1, '#120d19'); R(c, x + d - 1, y + 9, 2, 1, '#120d19'); }
        else { ring(c, x + d, y + 3.5, 3.5, 1, '#5d5270'); R(c, x + d - 3.5, y + 2, 0.5, 2.5, '#8a7ea0'); }
      }));
    } },
    { f: 0.55, hd: true, draw: (c, w, h) => {
      const col = '#0a0710', lite = '#211a2c', SP = 192, PW = 30, spring = 70, apex = -38;
      for (let x = 0; x < w; x += 0.5) {
        const u = mod(x + 0.25 - 96, SP), y = S(apex + (spring - apex) * archDrop(Math.abs(u - SP / 2) / (SP / 2 - PW / 2)));
        if (y > 0) { R(c, x, 0, 0.5, y, col); R(c, x, Math.max(0, y - 1), 0.5, 1, lite); }
      }
      for (let px = 96; px < w; px += SP) {
        R(c, px - PW / 2, spring, PW, h - spring, col); R(c, px - PW / 2, spring, 1, h - spring, lite); R(c, px + PW / 2 - 0.5, spring, 0.5, h - spring, '#17111f');
        R(c, px - PW / 2 - 3, spring - 4, PW + 6, 4, col); R(c, px - PW / 2 - 5, spring - 8, PW + 10, 4, col); R(c, px - PW / 2 - 5, spring - 8, PW + 10, 0.5, lite); R(c, px - PW / 2 - 5, spring - 8, 0.5, 4, lite);
        for (let y = spring + 34; y < 170; y += 34) R(c, px - PW / 2, y, PW, 0.5, lite);
        R(c, px - PW / 2 - 3, 168, PW + 6, 4, col); R(c, px - PW / 2 - 3, 168, PW + 6, 0.5, lite); R(c, px - PW / 2 - 6, 172, PW + 12, h - 172, col); R(c, px - PW / 2 - 6, 172, PW + 12, 0.5, lite);
      }
      [[26, 50], [206, 32], [352, 22]].forEach(([x, len]) => { chain(c, x, -2, len, col, lite, 1.5); ring(c, x, len + 3.5, 5, 1.5, col); R(c, x - 5, len + 2, 0.5, 3, lite); });
    } },
  ] },

  // the Gremlin King's donut hall: a strangely tidy museum, gold spotlights, velvet ropes
  donuthall: { sky: ['#241730', '#281a35', '#2b1c38', '#2b1c38', '#231831', '#1c1626'], layers: [
    { f: 0.1, hd: true, draw: (c, w, h) => {
      const base = '#2b1b38';
      R(c, 0, 0, w, h, base);
      // wallpaper: rows of donuts, each with icing that drips and a few sprinkles
      const dough = '#35223e', icing = '#46314f', sprinkle = '#6c5282';
      for (let row = 0; row < 6; row++) for (let i = 0; i < 12; i++) {
        const x = i * 32 + (row % 2 ? 16 : 0), y = 23 + row * 19;
        wrap(w, (d) => {
          oval(c, x + d, y + 0.5, 7.5, 6.5, dough); oval(c, x + d, y - 0.5, 7, 5, icing);
          [[-4.5, 3], [-1, 4.5], [3, 3.5], [5.5, 2]].forEach(([ox, oy]) => oval(c, x + d + ox, y + oy, 1.5, 1.5, icing));
          oval(c, x + d, y - 0.5, 2.5, 2, base); R(c, x + d - 2, y + 1.5, 4, 0.5, dough);
          [[-5, -2, 1], [-2.5, -4, 0], [1.5, -4, 1], [4.5, -2, 0], [-4.5, 1, 0], [4, 1, 1], [0, 2.5, 1]].forEach(([ox, oy, flat]) => R(c, x + d + ox, y + oy, flat ? 1.5 : 0.5, flat ? 0.5 : 1.5, sprinkle));
          R(c, x + d + 15.5, y - 0.5, 1, 1, '#412d4c'); R(c, x + d + 15.5, y + 9, 1, 1, '#38253f');
        });
      }
      for (let y = 0; y < 44; y += 0.5) R(c, 0, y, w, 0.5, `rgba(10,5,16,${(0.5 * (1 - y / 44)).toFixed(3)})`);
      // gold rail, then polished dark marble panels
      R(c, 0, 130, w, 3, '#b08a34'); R(c, 0, 130, w, 0.5, '#f0d680'); R(c, 0, 132.5, w, 0.5, '#7a5c1c'); R(c, 0, 133, w, h - 133, '#1c1626'); R(c, 0, 133, w, 1.5, '#110d18');
      const r = rng(700);
      for (let i = 0; i < 26; i++) {
        let x = r() * w, y = 136 + r() * 76; const pts = [[S(x), S(y)]], dir = r() < 0.5 ? 1 : -1, n = 3 + Math.floor(r() * 4), col = r() < 0.35 ? '#4a4060' : '#30283f';
        for (let k = 0; k < n; k++) { x += dir * (3 + r() * 7); y += (r() - 0.35) * 7; pts.push([S(x), S(y)]); }
        wrap(w, (d) => { for (let k = 0; k < n; k++) seg(c, pts[k][0] + d, pts[k][1], pts[k + 1][0] + d, pts[k + 1][1], 0.5, col); });
      }
      for (let x = 0; x < w; x += 64) {
        R(c, x + 6, 140, 52, 0.5, '#0f0b15'); R(c, x + 6, 140, 0.5, 60, '#0f0b15'); R(c, x + 57.5, 140, 0.5, 60, '#3a3049'); R(c, x + 6.5, 140.5, 51, 0.5, '#3a3049'); R(c, x + 6.5, 140.5, 0.5, 60, '#3a3049');
        for (let k = 0; k < 14; k++) R(c, x + 14 + k * 1.5, 143 + k * 2.5, 6, 0.5, 'rgba(255,255,255,0.035)');
      }
      R(c, 0, 0, w, 7, '#17111f'); R(c, 0, 7, w, 1.5, '#a8842e'); R(c, 0, 7, w, 0.5, '#e8cc70');
    } },
    { f: 0.2, hd: true, draw: (c, w, h) => {
      const m = '#4a3e5e', gold = '#c89a3a', glite = '#ffe9a0', gdark = '#8a6a20';
      R(c, 0, 0, w, 13, '#221a2d'); R(c, 0, 12, w, 1.5, gold); R(c, 0, 12, w, 0.5, glite); R(c, 0, 13.5, w, 0.5, gdark);
      for (let x = 0; x < w; x += 4) { R(c, x + 0.5, 14, 2.5, 2.5, '#3a2f4a'); R(c, x + 0.5, 14, 2.5, 0.5, '#54476a'); }
      for (let px = 64; px < w; px += 128) {
        const l = px - 10;
        R(c, l, 28, 20, 142, m);
        for (let i = 0; i < 5; i++) { R(c, l + 1.5 + i * 4, 28, 1.5, 142, '#34294a'); R(c, l + 3 + i * 4, 28, 0.5, 142, '#685a82'); }
        R(c, l, 28, 3, 142, 'rgba(255,255,255,0.10)'); R(c, l + 14, 28, 6, 142, 'rgba(8,4,14,0.30)'); R(c, l + 18, 28, 2, 142, 'rgba(8,4,14,0.30)');
        // gold capital with two scrolls, gold foot
        R(c, l - 3, 18, 26, 3, gold); R(c, l - 3, 18, 26, 0.5, glite); R(c, l - 1, 21, 22, 4, gold); R(c, l - 1, 24.5, 22, 0.5, gdark); R(c, l, 25, 20, 3, gold); R(c, l, 27.5, 20, 0.5, gdark);
        [-3, 23].forEach((o) => { oval(c, l + o, 23.5, 3.5, 3.5, gold); oval(c, l + o, 23.5, 2, 2, gdark); oval(c, l + o, 23.5, 1, 1, glite); });
        R(c, l - 1, 166, 22, 2, gold); R(c, l - 1, 166, 22, 0.5, glite); R(c, l - 2, 168, 24, 2.5, gold); R(c, l - 2, 170, 24, 0.5, gdark);
        R(c, l - 4, 170.5, 28, h - 170.5, '#2a2136'); R(c, l - 4, 170.5, 28, 0.5, '#54476a');
      }
    } },
    { f: 0.34, hd: true, draw: (c, w, h) => {
      const r = rng(720);
      for (let px = 48; px < w; px += 96) {
        for (let y = 13; y < 184; y += 0.5) {
          const k = (y - 13) / 171, hw = 3 + k * 27, a = 0.21 * (1 - k * 0.62);
          [[1, 0.34], [0.72, 0.33], [0.42, 0.33]].forEach(([s, q]) => R(c, S(px - hw * s), y, S(hw * s) * 2, 0.5, `rgba(255,214,130,${(a * q).toFixed(4)})`));
        }
        oval(c, px, 180, 31, 5, 'rgba(255,224,150,0.14)'); oval(c, px, 180, 20, 3, 'rgba(255,236,180,0.16)');
        for (let i = 0; i < 12; i++) { const k = 0.1 + r() * 0.85, x = px + (r() - 0.5) * 2 * (3 + k * 24), y = 13 + k * 160; R(c, S(x), S(y), 0.5, 0.5, 'rgba(255,244,200,0.55)'); }
        R(c, px - 0.5, 0, 1, 6, '#0f0b15'); R(c, px - 3.5, 5, 7, 6, '#2a2234'); R(c, px - 3.5, 5, 1, 6, '#463c58'); R(c, px - 4, 10.5, 8, 1.5, '#d8b04a'); R(c, px - 4, 10.5, 8, 0.5, '#fff0b0'); R(c, px - 3, 12, 6, 1, '#fff6cc');
      }
      R(c, 0, 0, w, 2, '#0f0b15');
    } },
    { f: 0.5, hd: true, draw: (c, w, h) => {
      const gold = '#c89a3a', glite = '#ffe9a0', gdark = '#8a6a20', SP = 64, top = 154;
      // velvet ropes sagging between the posts
      for (let x = 0; x < w; x += 0.5) {
        const u = mod(x + 0.25 - 32, SP), y = S(top + 3 + 9 * (1 - ((u - SP / 2) / (SP / 2)) ** 2));
        R(c, x, y, 0.5, 3, '#a2183a'); R(c, x, y, 0.5, 1, '#de4868'); R(c, x, y + 2.5, 0.5, 0.5, '#640a20');
        if (Math.floor(u * 2) % 7 === 0) R(c, x, y + 1, 0.5, 1.5, '#7c1030');
      }
      for (let px = 32; px < w; px += SP) {
        R(c, px - 1, top, 2, 28, gold); R(c, px - 1, top, 0.5, 28, glite); R(c, px + 0.5, top, 0.5, 28, gdark);
        R(c, px - 2.5, top + 1.5, 5, 1.5, gold); R(c, px - 2.5, top + 1.5, 5, 0.5, glite); R(c, px - 3, top + 3, 1.5, 3.5, gdark); R(c, px + 1.5, top + 3, 1.5, 3.5, gdark);
        oval(c, px, top - 2, 3, 3, gold); oval(c, px - 0.5, top - 2.5, 2, 2, '#e8c05a'); R(c, px - 1.5, top - 4, 1, 1, '#fff6cc');
        oval(c, px, 179, 7, 2.5, gdark); oval(c, px, 178.5, 6.5, 2, gold); R(c, px - 4, 177, 5, 0.5, glite);
      }
    } },
  ] },

  // the Time World coming apart: cracks in the sky, shattered clocks, the hills in floating pieces
  crumble: { sky: ['#1a1450', '#201860', '#261c6e', '#2e2280', '#4a35ac', '#35278e', '#3f2e9e', '#6a48c4', '#5a3fb8', '#7d54ce', '#9060d6', '#b87ee0', '#a46fdc', '#cc8fe4', '#e0a0e8', '#f2c4f0'], layers: [
    { f: 0.04, hd: true, draw: (c, w, h) => {
      const r = rng(340);
      for (let i = 0; i < 90; i++) R(c, Math.round(r() * w * 2) / 2, Math.round(r() * 150 * 2) / 2, r() < 0.2 ? 1 : 0.5, r() < 0.2 ? 1 : 0.5, ['#ffffff', '#ffe98a', '#bfe0ff'][Math.floor(r() * 3)]);
      // a ribbon of the prehistoric forest...
      const GX = 106, GL = 134;
      timeStrip(c, w, GX, GX + GL, 98, 74, 30, 800, (x, top, bot, u) => {
        const hg = bot - top; ['#c9efcd', '#addfb8', '#92d1a5', '#78c292'].forEach((col, i) => R(c, x, S(top + (hg * i) / 4), 0.5, S(top + (hg * (i + 1)) / 4) - S(top + (hg * i) / 4), col));
        const t = mod(u, 27); if (t < 5) R(c, x, top, 0.5, hg, t < 1 ? '#74b08f' : '#5f9f7c'); else if (mod(u + 11, 41) < 3) R(c, x, top, 0.5, hg, '#86bf9d');
        R(c, x, bot - S(hg * 0.26 + Math.sin(u * 0.4) * 1.2), 0.5, S(hg * 0.26 + Math.sin(u * 0.4) * 1.2), '#4a8a66');
      });
      { const x = GX + 70, y = 86 + 2; oval(c, x, y, 6.5, 3.5, '#3a7556'); seg(c, x + 4, y - 1, x + 9.5, y - 8, 2, '#3a7556', 1.5); R(c, x + 8.5, y - 9.5, 4, 2, '#3a7556'); seg(c, x - 5, y, x - 12, y + 2.5, 2, '#3a7556', 0.5); R(c, x - 4, y + 2, 2, 5, '#3a7556'); R(c, x + 2, y + 2, 2, 5, '#3a7556'); }
      // ...and a ribbon of the dark future
      const DX = 290, DL = 180;
      timeStrip(c, w, DX, DX + DL, 130, 110, 28, 810, (x, top, bot, u) => {
        const hg = bot - top; ['#0b0614', '#180c26', '#2a1337', '#3f193f'].forEach((col, i) => R(c, x, S(top + (hg * i) / 4), 0.5, S(top + (hg * (i + 1)) / 4) - S(top + (hg * i) / 4), col));
        const sk = hg * 0.24 + (mod(u, 13) < 6 ? 2 : 0) + (mod(u, 31) < 2.5 ? 6 : 0) + Math.abs(mod(u, 9) - 4.5) * 0.5; R(c, x, bot - S(sk), 0.5, S(sk), '#0a0510');
      });
      wrap(w, (d) => { const x = DX + 64 + d, y = 121; R(c, x - 5, y - 6, 10, 12, '#0a0510'); spire(c, x, y - 15, 4.5, 9, '#0a0510', 1.5); spire(c, x - 5, y - 12, 1.5, 6, '#0a0510', -2); spire(c, x + 5, y - 12, 1.5, 6, '#0a0510', 2); R(c, x - 3, y - 3, 2, 1, '#a6f070'); R(c, x + 1, y - 3, 2, 1, '#a6f070'); oval(c, x + 34, y - 7, 4, 4, '#8a3767'); });
      [[70, 54, 22], [250, 40, 16], [340, 86, 12]].forEach(([x, y, rad], i) => wrap(w, (d) => brokenClock(c, x + d, y, rad, 820 + i)));
    } },
    { f: 0.1, hd: true, draw: (c, w, h) => {
      riftTree(c, w, 830, 168, -6, 1.42, 128, 5);
      riftTree(c, w, 840, 338, 14, 0.62, 112, 3.5);
      riftTree(c, w, 850, 24, 128, -0.7, 62, 2.5);
      riftTree(c, w, 860, 268, 92, 2.2, 54, 2);
      const r = rng(870);
      for (let i = 0; i < 26; i++) { const x = S(r() * w), y = S(r() * 140), s = 0.8 + r() * 1.8, col = ['rgba(200,250,255,0.75)', 'rgba(255,255,255,0.9)', 'rgba(255,150,240,0.6)'][Math.floor(r() * 3)], lean = (r() - 0.5) * 4; wrap(w, (d) => spire(c, x + d, y, s, S(s * 2.2), col, lean)); }
    } },
    { f: 0.22, hd: true, draw: (c, w, h) => {
      const top = ridgeFn(w, 150, 16, 341), col = '#5a3fa8', cap = '#c8a0ff';
      [[2, 54, -4, 3, 34], [62, 122, 9, -4, 42], [132, 152, -22, 3, 14], [160, 238, 2, -2, 48], [248, 300, -15, 5, 30], [314, 378, 7, -3, 40]]
        .forEach((spec, i) => chunk(c, w, top, spec, col, cap, 880 + i * 3));
      debris(c, w, 22, 112, 196, col, cap, 890);
    } },
    { f: 0.46, hd: true, draw: (c, w, h) => {
      const top = ridgeFn(w, 158, 6, 342), col = '#3f2a86', cap = '#9a78e8', stem = '#2e1f6a', face = '#7a5fd0';
      // a white-hot glow coming up from underneath
      for (let y = 150; y < h; y += 0.5) R(c, 0, y, w, 0.5, `rgba(255,214,255,${(0.5 * ((y - 150) / 66) ** 2).toFixed(3)})`);
      const r = rng(900);
      for (let i = 0; i < 22; i++) { const x = S(r() * w), len = S(10 + r() * 40); R(c, x, h - len, 0.5, len, 'rgba(170,250,255,0.4)'); }
      const specs = [[8, 88, -6, 4, 26], [104, 150, -28, -5, 18], [166, 252, 0, 2, 30], [266, 308, -22, 6, 17], [320, 380, -8, -3, 24]];
      // one piece has turned prehistoric and one has turned into the dark future
      const look = [[col, cap], ['#2f6248', '#5aa874'], [col, cap], ['#150a1e', '#3a2148'], [col, cap]];
      specs.forEach((spec, i) => chunk(c, w, top, spec, look[i][0], look[i][1], 910 + i * 3));
      [[22, 12, 3], [52, 16, -4], [76, 9, 2], [182, 14, -3], [214, 10, 4], [240, 15, 2], [334, 12, -4], [364, 9, 3]].forEach(([x, s, lean]) => { const sp = specs.find((q) => x >= q[0] && x < q[1]); clockFlower(c, x, chunkTop(top, sp, x), s, lean, stem, face); });
      { const x = 126, y = chunkTop(top, specs[1], 126); [-1, 1].forEach((d) => { for (let i = 0; i < 12; i++) { const t = i / 12; R(c, x + d * i, S(y - Math.sin(t * 3.14) * 6 + t * 3) - 1, 1, S(1 + (1 - t) * 2.5), '#2a5a40'); } }); R(c, x - 0.5, y - 6, 1, 6, '#2a5a40'); seg(c, 140, chunkTop(top, specs[1], 140) + 1, 138, chunkTop(top, specs[1], 140) - 12, 2.5, '#25523a', 1.5); oval(c, 138, chunkTop(top, specs[1], 140) - 13, 5, 3, '#3a7a54'); }
      { const x = 286, y = chunkTop(top, specs[3], 286); lamp(c, x, y + 1, 26, 3, '#07040b', '#24152f'); }
      debris(c, w, 16, 96, 170, col, cap, 930);
      clockFlower(c, 156, 118, 8, -5, stem, face); R(c, 155.5, 122, 0.5, 4, stem); R(c, 157, 122, 0.5, 3, stem);
      for (let i = 0; i < 18; i++) { const x = S(r() * w), y = S(20 + r() * 140), s = r() < 0.3 ? 2 : 1; wrap(w, (d) => { R(c, x + d - s, y, s * 2 + 0.5, 0.5, 'rgba(255,255,255,0.9)'); R(c, x + d, y - s, 0.5, s * 2 + 0.5, 'rgba(255,255,255,0.9)'); R(c, x + d - 0.5, y - 0.5, 1.5, 1.5, 'rgba(160,250,255,0.5)'); }); }
    } },
  ] },
});
