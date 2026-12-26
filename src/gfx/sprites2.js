// Art for the galaxy stages: new creatures, bosses, people, power shots, blocks, objects and the space-shooter scene.
import { PX, sheet, single, canvasTex, shade, mix, rng } from './px.js';
import { emblemPX } from './sprites.js';

const INK = '#141424';

// ---------- small drawing helpers ----------
/** Ellipse, but only the rows down to yMax (a dome). */
function dome(p, cx, cy, rx, ry, yMax, c) {
  for (let y = Math.floor(cy - ry); y <= Math.min(yMax, Math.ceil(cy + ry)); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) p.set(x, y, c);
    }
  }
  return p;
}
/** Tilted ellipse (a = angle in radians, clockwise on screen). */
function tell(p, cx, cy, rx, ry, a, c) {
  const co = Math.cos(a), si = Math.sin(a), R = Math.ceil(Math.max(rx, ry)) + 1;
  for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) {
    for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
      const dx = x - cx, dy = y - cy, u = (dx * co + dy * si) / rx, v = (-dx * si + dy * co) / ry;
      if (u * u + v * v <= 1) p.set(x, y, c);
    }
  }
  return p;
}
function qpt(a, b, c, t) {
  const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]];
}
/** A curved tube from a to c (bending towards b) that goes from radius r0 to r1. */
function curve(p, a, b, c, r0, r1, col, n = 28) {
  for (let i = 0; i <= n; i++) {
    const t = i / n, [x, y] = qpt(a, b, c, t), r = r0 + (r1 - r0) * t;
    if (r < 0.8) p.set(x, y, col); else p.ell(x, y, r, r, col);
  }
  return p;
}
function ring(p, cx, cy, ro, ri, c) {
  for (let y = Math.floor(cy - ro); y <= Math.ceil(cy + ro); y++) {
    for (let x = Math.floor(cx - ro); x <= Math.ceil(cx + ro); x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= ro && d >= ri) p.set(x, y, c);
    }
  }
  return p;
}
function star(p, cx, cy, ro, ri, c, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < 10; i++) { const r = i % 2 ? ri : ro, a = rot + (i * Math.PI) / 5; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return p.poly(pts, c);
}
/** Change painted pixels: fn(x, y, colour) returns a new colour, or undefined to leave it. */
function recolor(p, fn) {
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const c = p.get(x, y); if (!c) continue; const n = fn(x, y, c); if (n !== undefined) p.set(x, y, n); }
  return p;
}
function whiten(p, t) {
  const q = new PX(p.w, p.h);
  for (let i = 0; i < p.d.length; i++) if (p.d[i]) q.d[i] = mix(p.d[i], '#ffffff', t);
  return q;
}
function twinkle(p, x, y, c = '#ffffff') { p.rect(x - 1, y, 3, 1, c); p.rect(x, y - 1, 1, 3, c); return p; }

// ---------- creatures ----------
function bot(f) { // spaceship: a patrol robot on treads
  const p = new PX(22, 22), C = '#9aa3b8', S = '#6a7388', L = '#ccd3e2', D = '#3a4052';
  p.rect(8, 3, 1, 4, S); p.rect(7, 1, 3, 2, f ? '#ffe14d' : '#ff9a1f');
  p.rect(4, 7, 13, 10, C); p.rect(4, 7, 13, 1, L); p.rect(4, 8, 1, 8, L); p.rect(4, 15, 13, 2, S); p.rect(16, 8, 1, 9, S);
  p.rect(9, 9, 8, 4, D); p.rect(12, 10, 3, 2, '#ff3b3b'); p.set(12 + f, 10, '#ffd0d0');
  p.rect(17, 12 + f, 3, 2, S); p.set(19, 12 + f, L);
  p.set(6, 10, S); p.set(6, 12, S);
  p.rect(3, 17, 16, 4, D); p.rect(2, 18, 18, 2, D);
  for (let x = 4 + f; x < 18; x += 3) { p.set(x, 17, '#8a90a8'); p.set(x + 1, 20, '#8a90a8'); }
  [5, 11, 16].forEach((x) => { p.rect(x, 18, 2, 2, S); p.set(x + f, 18, L); });
  return p.outline(INK);
}
function drone(f) { // spaceship: a hovering security drone
  const p = new PX(22, 16), C = '#7c8aa5', S = '#56627f', L = '#b8c4e6';
  if (f) { p.rect(2, 2, 7, 1, '#e6ecfa'); p.rect(13, 2, 7, 1, '#e6ecfa'); } else { p.rect(4, 2, 3, 1, '#e6ecfa'); p.rect(15, 2, 3, 1, '#e6ecfa'); }
  p.rect(5, 3, 1, 3, S); p.rect(16, 3, 1, 3, S);
  p.ell(11, 8.5, 8, 3.5, C); p.ell(11, 10.5, 7, 1.5, S); p.ell(8, 6.5, 4, 1, L);
  p.rect(13, 7, 5, 3, INK); p.rect(14, 8, 2, 1, '#5ff0ff'); p.set(16, 8, '#ffffff');
  p.rect(10, 12, 2, 2, f ? '#ff3b3b' : '#7a1818'); if (f) { p.set(9, 13, '#ff9a9a'); p.set(12, 13, '#ff9a9a'); }
  p.set(5, 12, S); p.set(16, 12, S);
  return p.outline(INK);
}
function alien(f) { // spaceship: little green crew alien
  const p = new PX(18, 20), C = '#5ee04a', S = '#2fa02a', L = '#b0ff8a';
  p.line(6, 4, 4 + f, 2, S); p.line(11, 4, 13 + f, 2, S); p.set(4 + f, 1, '#ffe14d'); p.set(13 + f, 1, '#ffe14d');
  p.rect(6, 13, 6, 4, C); p.rect(6, 15, 6, 2, S); p.rect(4, 13 + f, 2, 3, C); p.rect(12, 14 - f, 2, 3, C);
  if (f) { p.rect(5, 17, 3, 2, S); p.rect(10, 17, 3, 2, S); } else { p.rect(4, 17, 3, 2, S); p.rect(11, 17, 3, 2, S); }
  p.ell(9, 8, 6.5, 5, C); p.ell(9, 11.5, 5, 1.5, S); p.ell(7, 4.5, 3, 1, L);
  p.ell(8, 8, 1.6, 2.3, INK); p.ell(13, 8, 1.6, 2.3, INK); p.set(8, 7, '#ffffff'); p.set(13, 7, '#ffffff');
  p.set(10, 11, INK); p.set(11, 11, INK);
  return p.outline('#12401a');
}
function mine(f) { // spaceship: spiky floating space mine
  const p = new PX(16, 16), C = '#565c74', S = '#3a3f55', L = '#9aa0b8';
  p.rect(7, 1, 2, 3, L); p.rect(7, 12, 2, 3, L); p.rect(1, 7, 3, 2, L); p.rect(12, 7, 3, 2, L);
  [[3, 3], [4, 4], [12, 3], [11, 4], [3, 12], [4, 11], [12, 12], [11, 11]].forEach(([x, y]) => p.set(x, y, L));
  p.ell(7.5, 7.5, 4.5, 4.5, C); p.ell(7.5, 9.5, 3.5, 2, S); p.ell(6, 5, 1.5, 1, L);
  p.rect(7, 7, 2, 2, f ? '#ff3b3b' : '#8a1818');
  if (f) { p.set(6, 7, '#ff9a9a'); p.set(9, 8, '#ff9a9a'); p.set(7, 6, '#ff9a9a'); p.set(8, 9, '#ff9a9a'); }
  return p.outline(INK);
}
function ladybug(f) { // forest planet
  const p = new PX(20, 14), R = '#e0322a', S = '#a81c1c', L = '#ff7a5a', H = '#2a2a3a';
  [4, 8, 12].forEach((x, i) => p.rect(x + ((i + f) % 2), 10, 1, 3, H));
  dome(p, 8.5, 10, 7.5, 7.5, 10, R); p.rect(2, 10, 14, 1, S); p.rect(3, 9, 12, 1, S); p.ell(6, 5, 2.5, 1, L);
  p.rect(5, 7, 2, 2, INK); p.rect(9, 5, 2, 2, INK); p.rect(11, 8, 2, 2, INK); p.set(3, 8, INK); p.set(13, 6, INK);
  p.ell(16, 8.5, 2.5, 2.5, H); p.set(17, 8, '#ffffff'); p.line(16, 5, 17, 3, H); p.line(18, 6, 19, 4, H);
  return p.outline(INK);
}
function shroom(f) { // forest planet: a walking mushroom
  const p = new PX(18, 18), C = '#9a4fe0', S = '#6a2ab0', L = '#d0a0ff', ST = '#f4ead8', SS = '#d0c0a4';
  p.rect(6, 9, 6, 7, ST); p.rect(10, 10, 2, 6, SS);
  if (f) { p.rect(4, 15, 4, 2, '#8a5a2b'); p.rect(10, 15, 4, 2, '#8a5a2b'); } else { p.rect(5, 15, 4, 2, '#8a5a2b'); p.rect(9, 15, 4, 2, '#8a5a2b'); }
  dome(p, 8.5, 9, 7.5, 7.5, 9, C); p.rect(2, 9, 14, 1, S); p.rect(1, 8, 16, 1, S);
  p.ell(5, 5, 1.5, 1.2, L); p.ell(11, 4, 1.6, 1.3, L); p.set(8, 7, L); p.set(14, 7, L); p.set(8, 2, L);
  p.rect(8, 11, 1, 2, INK); p.rect(11, 11, 1, 2, INK); p.set(9, 14, '#ff8ab0'); p.set(10, 14, '#ff8ab0');
  return p.outline('#2a1048');
}
function moth(f) { // forest planet: a glowing moth
  const p = new PX(22, 16), W = '#b8ffb0', G = '#eaffe0', D = '#5ed08a';
  if (f) {
    p.poly([[10, 7], [2, 8], [1, 13], [6, 14], [10, 10]], W); p.poly([[12, 7], [20, 8], [21, 13], [16, 14], [12, 10]], W);
    p.ell(5, 11, 1.5, 1.5, D); p.ell(17, 11, 1.5, 1.5, D); p.rect(6, 8, 3, 1, G); p.rect(14, 8, 3, 1, G);
  } else {
    p.poly([[10, 9], [3, 1], [1, 5], [4, 10], [10, 11]], W); p.poly([[12, 9], [19, 1], [21, 5], [18, 10], [12, 11]], W);
    p.ell(4.5, 5, 1.5, 1.5, D); p.ell(17.5, 5, 1.5, 1.5, D); p.rect(6, 7, 3, 1, G); p.rect(14, 7, 3, 1, G);
  }
  p.ell(11, 9, 1.5, 4, '#f6fff0'); p.rect(10, 10, 3, 1, D); p.rect(10, 12, 3, 1, D);
  p.line(10, 5, 8, 2, D); p.line(12, 5, 14, 2, D); p.set(10, 7, INK); p.set(12, 7, INK);
  return p.outline('#1f6a44');
}
function wolf(f) { // night forest
  const p = new PX(30, 20), C = '#4a4f5e', S = '#33374a', L = '#6c7284', CH = '#a8aebc';
  p.poly([[7, 9], [1, 5 + f], [1, 9 + f], [6, 12]], C); p.set(1, 6 + f, CH); p.set(2, 6 + f, CH);
  const lg = (x, dx) => { p.rect(x + dx, 12, 2, 6, S); p.rect(x + dx, 18, 3, 1, S); };
  if (f) { lg(7, -1); lg(10, 1); lg(17, -1); lg(20, 1); } else { lg(7, 1); lg(10, -1); lg(17, 1); lg(20, -1); }
  p.ell(13, 10, 8, 4, C); p.ell(13, 12.5, 7, 1.5, S); p.ell(11, 7.5, 6, 1.2, L);
  p.ell(20, 11, 3, 3.5, CH);
  p.ell(23, 7, 4, 3.5, C); p.poly([[24, 6], [28, 7], [28, 9], [24, 10]], C); p.rect(25, 9, 4, 1, CH); p.set(28, 7, INK);
  p.poly([[20, 5], [20, 1], [23, 4]], C); p.poly([[23, 4], [25, 1], [26, 5]], S);
  p.set(24, 6, '#ff9a1f'); p.set(25, 6, '#ffe14d'); p.line(23, 5, 25, 5, INK); p.set(27, 10, '#ffffff');
  return p.outline('#12141e');
}
function crab(f) { // island beach
  const p = new PX(20, 14), C = '#f08a24', S = '#c75f12', L = '#ffc35a';
  p.line(5, 9, 2 + f, 12, S); p.line(6, 10, 4 + f, 12, S); p.line(14, 9, 17 - f, 12, S); p.line(13, 10, 15 - f, 12, S);
  p.line(5, 7, 3, 5 - f, C); p.ell(2.5, 3.5 - f, 2, 1.8, C); p.set(2, 2 - f, INK);
  p.line(14, 7, 16, 4 + f, C); p.ell(16.5, 2.5 + f, 2, 1.8, C); p.set(17, 1 + f, INK);
  p.ell(9.5, 8, 6, 3.5, C); p.ell(9.5, 10, 5, 1.5, S); p.ell(8, 6, 3, 1, L);
  p.rect(7, 3, 1, 3, C); p.rect(11, 3, 1, 3, C); p.rect(6, 2, 2, 2, '#ffffff'); p.rect(11, 2, 2, 2, '#ffffff'); p.set(7, 3, INK); p.set(12, 3, INK);
  p.line(8, 9, 11, 9, INK);
  return p.outline('#5a2a06');
}
function gull(f) { // island beach
  const p = new PX(22, 16), W = '#ffffff', G = '#c8d4e6', D = '#3a4266';
  p.poly([[5, 9], [1, 8], [1, 11], [5, 11]], G);
  p.ell(11, 9.5, 6, 2.5, W); p.ell(11, 11, 5, 1, G);
  p.ell(17, 7.5, 2.5, 2.5, W); p.rect(19, 8, 3, 1, '#ffb02e'); p.set(20, 9, '#e0820f'); p.set(18, 7, INK);
  if (f) { p.poly([[8, 9], [5, 14], [9, 14], [13, 10]], G); p.rect(5, 13, 3, 2, D); }
  else { p.poly([[7, 9], [4, 2], [8, 3], [13, 9]], G); p.rect(4, 1, 3, 2, D); p.line(8, 8, 12, 8, W); }
  return p.outline('#2a3a5a');
}
function shadeGhost(f) { // night forest: a shadow creature
  const p = new PX(18, 22), C = '#2a1740', S = '#160a26', L = '#5a3690';
  dome(p, 8.5, 9, 7, 8, 9, C); p.rect(2, 9, 14, 9, C);
  for (let i = 0; i < 5; i++) p.rect(2 + i * 3, 18, 2, (i + f) % 2 ? 3 : 2, C);
  p.ell(8.5, 14, 5, 4, S); p.ell(5, 4, 2, 1, L); p.set(3, 7, L); p.set(3, 8, L);
  p.rect(7, 7, 3, 3, '#ffe14d'); p.rect(12, 7, 3, 3, '#ffe14d'); p.set(8, 8, '#ffffff'); p.set(13, 8, '#ffffff');
  p.set(7, 7, C); p.set(14, 7 + 2, C);
  p.rect(10, 12, 3, 1, '#0a0414'); if (f) p.set(11, 13, '#0a0414');
  return p.outline('#6a40b0');
}

// ---------- bosses ----------
function alienBoss(f) { // the alien captain
  const p = new PX(36, 36), C = '#4fd03a', S = '#2a9024', L = '#a8ff80', SV = '#d0d8e8', SS = '#8a94ac', SD = '#5a6480', GD = '#f2c230';
  p.line(12, 6, 9 + f, 2, S); p.line(13, 6, 10 + f, 2, S); p.line(23, 6, 26 + f, 2, S); p.line(24, 6, 27 + f, 2, S);
  p.ell(9.5 + f, 2, 1.5, 1.5, '#ffe14d'); p.ell(26.5 + f, 2, 1.5, 1.5, '#ffe14d');
  p.rect(10, 32, 6, 3, SD); p.rect(20, 32, 6, 3, SD);
  p.poly([[10, 22], [26, 22], [29, 32], [7, 32]], SV); p.rect(7, 30, 23, 3, SS); p.rect(17, 23, 2, 10, GD);
  p.rect(3, 22 + f, 6, 4, SV); p.rect(27, 22 + f, 6, 4, SV); p.rect(3, 22 + f, 6, 1, GD); p.rect(27, 22 + f, 6, 1, GD);
  p.rect(2, 26 + f, 4, 3, C); p.rect(30, 26 + f, 4, 3, C);
  p.ell(18, 22, 10, 2.5, SS); p.ell(18, 21.5, 8, 1.5, SV);
  star(p, 23, 27, 2.6, 1.2, GD);
  p.ell(18, 12, 12, 9, C); p.ell(18, 17.5, 10, 3.5, S); p.ell(13, 5.5, 5, 1.6, L);
  p.ell(13, 12, 3.2, 3.6, INK); p.ell(23, 12, 3.2, 3.6, INK);
  p.poly([[8, 7], [17, 10], [17, 8], [9, 5]], C); p.poly([[28, 7], [19, 10], [19, 8], [27, 5]], C);
  p.line(9, 8, 16, 11, S); p.line(27, 8, 20, 11, S);
  p.set(14, 12, '#ffffff'); p.set(24, 12, '#ffffff'); p.set(13, 13, '#ff3b3b'); p.set(23, 13, '#ff3b3b');
  p.line(14, 18, 22, 18, INK); p.set(13, 19, INK); p.set(23, 19, INK); p.set(15, 19, '#ffffff'); p.set(21, 19, '#ffffff');
  return p.outline('#0c3012');
}
function lala(f) { // La La, the ladybug queen
  const p = new PX(40, 30), R = '#e0322a', S = '#a81c1c', L = '#ff7a5a', H = '#4a4668', HS = '#2e2a44';
  if (f) { p.ell(11, 4, 5, 2, '#d8f4ff'); p.ell(21, 3.5, 5, 2, '#f0fbff'); } else { p.ell(9, 6, 5, 2.5, '#d8f4ff'); p.ell(23, 5.5, 5, 2.5, '#f0fbff'); }
  [5, 12, 19, 25].forEach((x, i) => { const d = (i + f) % 2; p.rect(x + d, 24, 2, 5, HS); p.rect(x + d, 28, 3, 1, HS); });
  dome(p, 16, 25, 14.5, 18, 25, R);
  recolor(p, (x, y, c) => (c === R && y >= 22 ? S : undefined));
  p.ell(9, 13, 4, 2, L); p.set(6, 16, L);
  [[8, 19, 2.5], [15, 12, 2.5], [18, 20, 2.5], [24, 15, 2], [11, 23, 1.5], [25, 22, 1.5]].forEach(([x, y, r]) => p.ell(x, y, r, r, INK));
  p.ell(32.5, 18, 5.5, 6, H); p.ell(32.5, 22, 4.5, 2, HS);
  p.ell(34, 17, 2.2, 2.8, '#ffffff'); p.rect(34, 17, 2, 2, '#3f8cff'); p.set(35, 18, INK); p.set(34, 16, '#ffffff');
  p.line(32, 14, 31, 12, INK); p.line(34, 13, 34, 11, INK); p.line(36, 14, 37, 12, INK);
  p.set(36, 21, '#ff8ab0'); p.set(35, 22, '#ff8ab0'); p.set(31, 20, '#ff8ab0');
  p.rect(29, 9, 7, 2, '#f2c230'); p.set(29, 8, '#f2c230'); p.set(32, 8, '#f2c230'); p.set(32, 7, '#ffe98a'); p.set(35, 8, '#f2c230'); p.set(32, 10, '#e02a2a');
  p.line(37, 14, 38, 11 - f, HS);
  return p.outline(INK);
}
function shadowWolf(f) { // the Shadow Wolf
  const p = new PX(44, 34), C = '#170e26', S = '#0b0616', L = '#33205a', G = '#a03fe0';
  p.poly([[10, 15], [3, 7 + f], [2, 13], [4, 15 + f], [1, 20], [10, 21]], C);
  const lg = (x, near) => { p.rect(x, 20, 4, 12, near ? C : S); p.rect(x, 31, 5, 2, near ? C : S); if (near) p.rect(x, 22, 1, 9, L); };
  lg(9); lg(15, 1); lg(25); lg(31, 1);
  p.ell(20, 17, 13, 7, C); p.ell(17, 12.5, 9, 2, L);
  [[11, 11], [16, 9], [21, 9], [26, 10]].forEach(([x, y], i) => p.poly([[x - 2, y + 3], [x - 2 + ((i + f) % 2) * 3, y - 2], [x + 2, y + 3]], C));
  p.ell(30, 19, 4, 5, L);
  p.ell(34, 11, 6, 5.5, C); p.poly([[35, 9], [42, 11], [42, 14], [35, 16]], C);
  p.poly([[29, 8], [29, 1], [33, 7]], C); p.poly([[33, 7], [36, 1], [38, 8]], C);
  p.rect(34, 9, 5, 3, f ? '#f0b0ff' : '#d070ff'); p.rect(36, 10, 2, 1, '#ffffff'); p.line(33, 7, 39, 9, S); p.line(33, 8, 38, 9, S);
  p.line(37, 14, 42, 14, S); p.set(39, 15, '#ffffff'); p.set(41, 15, '#ffffff'); p.set(42, 11, G);
  p.outline(G);
  recolor(p, (x, y, c) => (c === G && y > 20 && (x + y + f) % 3 === 0 ? '#6a2aa8' : undefined));
  return p;
}

// ---------- people and pets ----------
function alfred(f) { // Alfred the friendly robot
  const p = new PX(24, 30), C = '#4fc26a', S = '#2f8f4a', L = '#9af0a8', M = '#8a94ac', BR = '#8a5a2b';
  p.rect(10, 1, 3, 2, f ? '#ffe14d' : '#ffb02e'); p.rect(11, 3, 1, 1, M);
  p.rect(7, 22, 3, 4, M); p.rect(14, 22, 3, 4, M);
  p.rect(6, 26, 5, 3, BR); p.rect(13, 26, 5, 3, BR); p.rect(6, 26, 5, 1, '#b07a3f'); p.rect(13, 26, 5, 1, '#b07a3f');
  p.rect(3, 15, 2, 6, S); p.rect(3, 21, 2, 2, M);
  if (f) { p.rect(19, 13, 2, 4, S); p.rect(20, 10, 2, 3, S); p.rect(20, 8, 2, 2, M); } else { p.rect(19, 15, 2, 6, S); p.rect(19, 21, 2, 2, M); }
  p.rect(10, 13, 4, 1, M);
  p.rect(5, 14, 14, 8, C); p.rect(5, 14, 14, 1, L); p.rect(18, 15, 1, 7, S); p.rect(5, 21, 14, 1, S);
  p.rect(8, 16, 8, 4, '#e0f8e6'); p.set(9, 17, '#ff3b5c'); p.set(11, 17, '#ffe14d'); p.set(13, 17, '#5fd8ff'); p.rect(9, 18, 6, 1, S);
  p.rect(6, 4, 12, 9, C); p.rect(6, 4, 12, 1, L); p.rect(6, 5, 1, 7, L); p.rect(17, 5, 1, 8, S); p.rect(6, 12, 12, 1, S);
  p.rect(5, 7, 1, 3, M); p.rect(18, 7, 1, 3, M);
  p.rect(9, 6, 3, 3, '#ffe14d'); p.rect(14, 6, 3, 3, '#ffe14d'); p.set(10, 7, INK); p.set(15, 7, INK); p.set(9, 6, '#ffffff'); p.set(14, 6, '#ffffff');
  p.line(10, 11, 15, 11, INK); p.set(9, 10, INK); p.set(16, 10, INK);
  return p.outline('#12301a');
}
function reporter(f) { // TV news reporter
  const p = new PX(24, 30), SK = '#f2c49a', SKS = '#d9a070', H = '#5a3a1a', SU = '#2f4a8a', SUS = '#1f3266';
  p.rect(8, 21, 3, 6, SUS); p.rect(12, 21, 3, 6, SUS); p.rect(7, 27, 4, 2, '#2a1a12'); p.rect(12, 27, 4, 2, '#2a1a12');
  p.rect(6, 12, 11, 9, SU); p.rect(15, 13, 2, 8, SUS); p.rect(6, 20, 11, 1, SUS);
  p.rect(10, 12, 3, 3, '#ffffff'); p.set(11, 15, '#ffffff'); p.rect(11, 13, 1, 4, '#e02a2a');
  p.rect(4, 13, 2, 7, SU); p.rect(4, 20, 2, 2, SK);
  p.rect(17, 13, 2, 4, SU); p.line(18, 16, 20, 14 - f, SU); p.line(19, 16, 21, 14 - f, SU);
  p.rect(20, 12 - f, 2, 2, SK); p.rect(20, 9 - f, 1, 3, '#3a3f55'); p.rect(19, 6 - f, 3, 3, '#8a8f9a'); p.rect(19, 6 - f, 3, 1, '#d0d4dc');
  p.rect(10, 11, 3, 1, SKS);
  p.ell(11.5, 7, 4, 4.5, SK); dome(p, 11.5, 6, 4.6, 4.6, 4, H); p.rect(7, 5, 1, 3, H); p.rect(8, 5, 2, 1, H);
  p.set(12, 7, INK); p.set(14, 7, INK); if (f) p.rect(12, 9, 2, 2, '#8a3a2a'); else p.rect(12, 10, 2, 1, '#b0503a');
  return p.outline('#1a1220');
}
function villager(i) {
  const V = [
    { hair: '#6a3f1a', shirt: '#d9462a', pants: '#3f63d6', skin: '#f2c49a' },
    { hair: '#f2c230', shirt: '#3fae5a', pants: '#2f8f4a', skin: '#e8b088', long: true },
    { hair: '#d0d4dc', shirt: '#7a4fc0', pants: '#6a4a2a', skin: '#c98a5a', hat: true },
  ][i];
  const p = new PX(20, 26), SH = shade(V.shirt, 0.75);
  if (V.long) { p.poly([[5, 15], [14, 15], [16, 22], [3, 22]], V.pants); p.rect(7, 22, 2, 2, V.skin); p.rect(11, 22, 2, 2, V.skin); p.rect(3, 21, 14, 1, '#ffffff'); }
  else { p.rect(6, 17, 3, 6, V.pants); p.rect(11, 17, 3, 6, V.pants); }
  p.rect(5, 23, 4, 2, '#4a2a12'); p.rect(11, 23, 4, 2, '#4a2a12');
  p.rect(5, 10, 10, 7, V.shirt); p.rect(13, 11, 2, 6, SH); p.rect(5, 16, 10, 1, shade(V.shirt, 0.6));
  p.rect(3, 11, 2, 6, V.shirt); p.rect(15, 11, 2, 6, SH); p.rect(3, 17, 2, 2, V.skin); p.rect(15, 17, 2, 2, V.skin);
  if (i === 0) { p.rect(9, 10, 2, 2, V.skin); p.set(7, 13, '#ffe14d'); }
  if (i === 2) { p.rect(5, 10, 10, 1, '#f2c230'); }
  p.ell(10, 6, 4, 4, V.skin);
  if (V.long) { dome(p, 10, 5.5, 4.6, 4.2, 4, V.hair); p.rect(5, 4, 2, 9, V.hair); p.rect(13, 4, 2, 4, V.hair); p.set(7, 5, V.hair); }
  else if (V.hat) { p.rect(6, 8, 2, 2, V.hair); p.rect(8, 9, 5, 2, V.hair); p.rect(6, 5, 1, 3, V.hair); p.rect(4, 3, 13, 1, '#8a5a2b'); p.rect(6, 1, 8, 2, '#a8753a'); p.rect(6, 2, 8, 1, '#d9462a'); }
  else { dome(p, 10, 5.5, 4.6, 4.2, 3, V.hair); p.rect(6, 4, 1, 3, V.hair); p.set(8, 4, V.hair); }
  p.set(9, 6, INK); p.set(12, 6, INK); if (!V.hat) { p.set(10, 8, '#b0503a'); p.set(11, 8, '#b0503a'); }
  return p.outline('#2a1a12');
}
function pollybird(f) { // the rainbow bird
  const p = new PX(24, 20), RB = ['#ff4d4d', '#ff9a2e', '#ffe14d', '#4fd35a', '#3f8cff', '#a05cff'];
  [[9, RB[5]], [12, RB[4]], [15, RB[3]]].forEach(([y, c], i) => { p.line(8, 10 + i, 1, y, c); p.line(8, 11 + i, 1, y + 1, c); });
  p.ell(12, 11, 6, 4, '#000001');
  recolor(p, (x, y, c) => (c === '#000001' ? (x < 9 ? RB[4] : x < 11 ? RB[3] : x < 13 ? RB[2] : x < 16 ? RB[1] : RB[0]) : undefined));
  p.ell(18, 8, 3.5, 3.5, RB[0]); p.ell(18, 10, 2.5, 1.5, RB[1]);
  p.line(17, 4, 16, 2, RB[2]); p.line(18, 4, 18, 1, RB[1]); p.line(19, 4, 20, 2, RB[0]);
  p.poly([[21, 8], [23, 9], [21, 10]], '#ffb02e'); p.rect(19, 7, 2, 2, '#ffffff'); p.set(20, 8, INK);
  if (f) { p.poly([[9, 11], [7, 18], [12, 17], [15, 11]], RB[5]); p.poly([[10, 11], [9, 15], [12, 15], [14, 11]], RB[4]); p.poly([[11, 11], [10, 13], [12, 13], [13, 11]], RB[3]); }
  else { p.poly([[9, 10], [6, 1], [12, 3], [15, 10]], RB[5]); p.poly([[10, 10], [8, 4], [12, 5], [14, 10]], RB[4]); p.poly([[11, 10], [10, 7], [12, 7], [13, 10]], RB[3]); }
  return p.outline('#2a1a4a');
}

// ---------- power shots ----------
function boltshot(f) {
  const p = new PX(16, 8), pts = [[0, 2], [5, 5], [4, 3], [10, 6], [9, 3], [15, 4]].map(([x, y]) => [x, f ? 7 - y : y]);
  for (const [dy, c] of [[-1, '#1f5fe0'], [1, '#4fa8ff'], [0, '#ffffff']]) for (let i = 0; i < 5; i++) p.line(pts[i][0], pts[i][1] + dy, pts[i + 1][0], pts[i + 1][1] + dy, c);
  p.rect(13, pts[5][1] - 1, 3, 3, '#ffffff'); p.set(12, pts[5][1], '#ffffff');
  return p;
}
function seedshot() {
  const p = new PX(8, 8);
  p.ell(3.5, 4.5, 2.5, 2, '#4fc23a'); p.set(3, 4, '#a8f07a'); p.set(4, 6, '#2f8f2a'); p.set(5, 5, '#2f8f2a');
  p.set(5, 2, '#8ae65a'); p.set(6, 1, '#8ae65a');
  return p.outline('#1a4a1a');
}
function windshot(f) {
  const p = new PX(16, 14);
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, a = (f ? 1.6 : 0) + t * 10.5, r = 0.6 + t * 5.6;
    p.set(8 + Math.cos(a) * r * 1.2, 6.5 + Math.sin(a) * r, t < 0.3 ? '#ffffff' : t < 0.7 ? '#efe8ff' : '#d0c4f8');
  }
  p.rect(0, f ? 3 : 10, 3, 1, '#d0c4f8'); p.rect(1, f ? 11 : 2, 2, 1, '#efe8ff');
  return p;
}
function iceshot(f) {
  const p = new PX(10, 10), C = '#9fe8ff', D = '#5fb8e0', W = '#ffffff';
  if (f) {
    p.line(1, 1, 8, 8, C); p.line(8, 1, 1, 8, C); p.rect(4, 2, 2, 6, W); p.rect(2, 4, 6, 2, W);
    [[1, 1], [8, 1], [1, 8], [8, 8]].forEach(([x, y]) => p.set(x, y, D));
  } else {
    p.rect(4, 0, 2, 10, C); p.rect(0, 4, 10, 2, C); p.line(2, 2, 7, 7, W); p.line(7, 2, 2, 7, W);
    p.rect(4, 0, 2, 1, D); p.rect(4, 9, 2, 1, D); p.rect(0, 4, 1, 2, D); p.rect(9, 4, 1, 2, D);
  }
  p.rect(4, 4, 2, 2, W);
  return p;
}
function rockshot() {
  const p = new PX(10, 10);
  p.poly([[3, 1], [6, 1], [8, 3], [8, 6], [6, 8], [3, 8], [1, 6], [1, 3]], '#8a7a6a');
  p.rect(3, 2, 3, 1, '#b8a898'); p.set(2, 3, '#b8a898'); p.set(3, 3, '#b8a898'); p.rect(5, 7, 2, 1, '#5a4e44'); p.rect(7, 4, 1, 3, '#5a4e44'); p.set(6, 6, '#5a4e44'); p.set(4, 5, '#5a4e44');
  return p.outline('#2a221c');
}
function orb2(f) { // white and greys only: the game tints it
  const p = new PX(12, 12);
  p.ell(5.5, 5.5, 5.5, 5.5, '#9a9aa6'); p.ell(5.5, 5.5, 4, 4, '#d0d0da'); p.ell(5.5 - f, 5.5 - f, 2, 2, '#ffffff');
  if (f) { p.set(8, 8, '#f0f0f6'); p.set(2, 8, '#b8b8c4'); } else { p.set(8, 3, '#f0f0f6'); p.set(3, 9, '#b8b8c4'); }
  return p;
}
function leafBubble() { // a wreath: the middle stays empty
  const p = new PX(30, 30), c = 14.5;
  ring(p, c, c, 11.6, 9.8, '#2f8f2a');
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + 0.2, x = c + Math.cos(a) * 11.3, y = c + Math.sin(a) * 11.3;
    tell(p, x, y, 2.3, 1.3, a + 1.1, i % 2 ? '#4fc23a' : '#8ae65a');
  }
  [0.75, 2.85, 4.95].forEach((a) => { const x = c + Math.cos(a) * 10.8, y = c + Math.sin(a) * 10.8; p.set(x, y, '#ff8ad0'); p.set(x + 1, y, '#ffd0ec'); });
  p.ell(c, c, 8.6, 8.6, null);
  return p.outline('#1a4a1a');
}
function iceBlock() { // a see-through ice crystal frame
  const p = new PX(30, 30), C = '#9fe8ff', D = '#5fb8e0', W = '#f0fcff';
  for (let y = 3; y < 27; y++) for (let x = 3; x < 27; x++) if ((x + y) % 4 === 0 && y % 2 === 0) p.set(x, y, '#d8f6ff');
  p.rect(0, 0, 30, 2, C); p.rect(0, 28, 30, 2, C); p.rect(0, 0, 2, 30, C); p.rect(28, 0, 2, 30, C);
  p.rect(0, 0, 30, 1, W); p.rect(0, 0, 1, 30, W); p.rect(1, 29, 29, 1, D); p.rect(29, 1, 1, 29, D);
  [[0, 0], [29, 0], [0, 29], [29, 29]].forEach(([x, y]) => p.set(x, y, null));
  p.line(3, 8, 8, 3, W); p.line(3, 11, 11, 3, W); p.line(4, 13, 6, 11, '#d8f6ff');
  p.line(21, 26, 26, 21, C); p.set(25, 25, W);
  return p;
}

// ---------- blocks (16x16, stack cleanly) ----------
function forcefield(f) {
  const p = new PX(16, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let c = null;
    if (x === 0 || x === 15) c = '#2fb8e0'; else if (x === 1 || x === 14) c = '#e8ffff';
    else if ((x + y + f * 2) % 4 === 0) c = '#b8fbff';
    else if (y % 8 === (f ? 2 : 6)) c = '#7af0ff';
    else if ((x + y) % 2 === 0) c = '#2fc8e8';
    if (c) p.set(x, y, c);
  }
  return p;
}
function rockwall() {
  const p = new PX(16, 16), r = rng(606), C = '#857868', S = '#5e5348', L = '#a89a88', D = '#332c26';
  p.rect(0, 0, 16, 16, C);
  for (let i = 0; i < 34; i++) p.set(Math.floor(r() * 16), Math.floor(r() * 16), r() < 0.5 ? S : L);
  p.rect(0, 0, 1, 16, L); p.rect(15, 0, 1, 16, S); p.rect(14, 0, 1, 16, S);
  p.line(6, 0, 9, 4, D); p.line(9, 4, 5, 9, D); p.line(5, 9, 7, 12, D); p.line(7, 12, 6, 15, D);
  p.line(9, 4, 13, 6, D); p.line(5, 9, 2, 11, D);
  p.set(7, 1, L); p.set(10, 5, L); p.set(6, 10, L); p.set(8, 13, L);
  p.ell(11, 11, 2, 1.5, S); p.set(11, 10, L); p.ell(3, 4, 1.5, 1, S); p.set(3, 3, L);
  return p;
}
function fogwall(f) {
  const p = new PX(16, 16), cols = ['#aab2c4', '#c6ccda', '#e2e6ee', '#ffffff'], k = Math.PI / 8;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = Math.sin(y * k + x * 0.55 + f * 2.2) + Math.sin(y * k * 2 - x * 0.35 + f * 1.3) * 0.7 + Math.sin(x * 0.9 + f * 3) * 0.4;
    p.set(x, y, cols[v > 0.9 ? 3 : v > 0.1 ? 2 : v > -0.8 ? 1 : 0]);
  }
  return p;
}
function icewall() {
  const p = new PX(16, 16);
  p.rect(0, 0, 16, 16, '#8fdcf8'); p.rect(0, 0, 1, 16, '#f0fcff'); p.rect(1, 0, 1, 16, '#c8f2ff'); p.rect(15, 0, 1, 16, '#3f9ad0'); p.rect(14, 0, 1, 16, '#5fb8e0');
  for (let y = 0; y < 16; y++) for (let x = 2; x < 14; x++) { const k = (x - y + 32) % 16; if (k === 3 || k === 4) p.set(x, y, '#e0f8ff'); else if (k === 9) p.set(x, y, '#b4ecff'); }
  [[4, 10], [10, 3], [11, 13], [6, 5]].forEach(([x, y]) => p.set(x, y, '#5fb8e0'));
  return p;
}
function laserbar(f) {
  const p = new PX(16, 16);
  p.rect(5, 0, 6, 16, f ? '#ff3b3b' : '#d91e2a'); p.rect(6, 0, 4, 16, f ? '#ff8a8a' : '#ff5a5a'); p.rect(7, 0, 2, 16, f ? '#ffffff' : '#ffd8d8');
  for (let y = f ? 0 : 2; y < 16; y += 4) { p.set(6, y, '#ffd8d8'); p.set(9, y + 2, '#ffd8d8'); }
  return p;
}

// ---------- objects ----------
function sprout(f) {
  const p = new PX(16, 12), C = '#4fc23a', L = '#8ae65a';
  p.rect(7, 4, 2, 6, '#3fae3a'); p.ell(4.5, 4, 2.5, 1.5, f ? L : C); p.ell(10.5, 3, 2.5, 1.5, C); p.set(4, 3, L); p.set(10, 2, L);
  p.ell(7.5, 11, 6.5, 2.5, '#6f4520'); p.rect(4, 9, 7, 1, '#8a5a2b'); p.set(3, 10, '#4a2e12'); p.set(11, 10, '#4a2e12');
  p.outline('#1a2a12');
  if (f) { twinkle(p, 13, 2); p.set(1, 1, '#fff3a0'); }
  return p;
}
function stem() { // vine that tiles vertically
  const p = new PX(8, 16);
  for (let y = 0; y < 16; y++) {
    const x = 3 + Math.round(Math.sin((y / 16) * Math.PI * 2) * 1.2);
    p.set(x - 1, y, '#8ae65a'); p.set(x, y, '#4fc23a'); p.set(x + 1, y, '#2f8f2a');
  }
  p.ell(6, 3, 1.5, 1, '#6fe04a'); p.set(7, 2, '#8ae65a'); p.ell(1.5, 11, 1.5, 1, '#6fe04a'); p.set(0, 10, '#8ae65a');
  return p;
}
function ufo(f) {
  const p = new PX(64, 32), C = '#b8c4e6', S = '#7c8aa5', D = '#56627f', L = '#e6ecfa';
  dome(p, 32, 14, 11, 11, 14, '#7fe0ff');
  p.ell(32, 12, 3.5, 3, '#5ee04a'); p.rect(29, 15, 7, 2, '#5ee04a'); p.set(31, 12, INK); p.set(34, 12, INK); p.set(30, 8, '#5ee04a'); p.set(35, 8, '#5ee04a'); p.set(31, 9, '#5ee04a'); p.set(34, 9, '#5ee04a');
  p.line(24, 10, 27, 6, '#ffffff'); p.line(25, 11, 26, 9, '#d8f6ff'); p.set(39, 6, '#d8f6ff');
  p.ell(32, 23, 16, 4.5, D); p.rect(26, 27, 12, 2, '#3a4266'); p.rect(28, 28, 8, 2, f ? '#9ff8ff' : '#5fd8f0');
  p.ell(32, 18.5, 30, 5.5, C); p.ell(32, 21, 27, 3, S); p.ell(32, 15.5, 22, 1.6, L);
  for (let i = 0; i < 8; i++) { const x = 7 + i * 7, y = 18 + Math.round(1.5 - Math.abs(i - 3.5) * 0.45); p.rect(x, y, 2, 2, (i + f) % 2 ? '#ffe14d' : '#ff5a3a'); p.set(x, y, (i + f) % 2 ? '#fffbd0' : '#ff9a7a'); }
  return p.outline(INK);
}
function cell(open) {
  const p = new PX(40, 34), M = '#56627f', L = '#8a9ab8', D = '#2a3050';
  if (!open) for (let x = 6; x <= 31; x += 5) {
    p.rect(x, 4, 3, 26, '#2fc8e8'); p.rect(x + 1, 4, 1, 26, '#e8ffff');
    for (let y = 6 + (x % 2) * 3; y < 30; y += 6) { p.set(x, y, '#b8fbff'); p.set(x + 2, y + 2, '#b8fbff'); }
  }
  p.rect(0, 0, 40, 4, M); p.rect(0, 0, 40, 1, L); p.rect(0, 3, 40, 1, D);
  p.rect(0, 30, 40, 4, M); p.rect(0, 30, 40, 1, L); p.rect(0, 33, 40, 1, D);
  p.rect(0, 4, 3, 26, M); p.rect(0, 4, 1, 26, L); p.rect(37, 4, 3, 26, M); p.rect(39, 4, 1, 26, D);
  for (let x = 6; x <= 31; x += 5) { p.rect(x, 1, 3, 2, open ? D : '#5ff0ff'); p.rect(x, 31, 3, 2, open ? D : '#5ff0ff'); }
  p.set(1, 2, '#ffe14d'); p.set(38, 2, open ? '#4fd35a' : '#ff3b3b');
  return p;
}
function pod() { // crashed escape pod
  const p = new PX(48, 36), C = '#d8dce8', S = '#9aa3b8', D = '#6a7388', A = 0.3;
  p.poly([[9, 11], [3, 4], [13, 9]], '#d9462a'); p.poly([[5, 20], [1, 27], [10, 23]], '#b03a22');
  tell(p, 4.5, 15, 2.5, 5, A, '#3a4266');
  tell(p, 23, 20, 19, 10, A, C);
  recolor(p, (x, y, c) => { if (c !== C) return undefined; const v = -(x - 23) * Math.sin(A) + (y - 20) * Math.cos(A); return v > 4.5 ? S : v < -6 ? '#f6f8fd' : undefined; });
  recolor(p, (x, y, c) => { if (c !== C && c !== S && c !== '#f6f8fd') return undefined; const u = (x - 23) * Math.cos(A) + (y - 20) * Math.sin(A); return u > -13 && u < -10 ? '#d9462a' : undefined; });
  // open hatch
  tell(p, 20, 15, 5.5, 3.5, A, '#1a1f3a'); tell(p, 20, 16, 4, 2, A, '#3a4266');
  p.poly([[15, 11], [12, 2], [20, 1], [22, 10]], S); p.poly([[16, 10], [14, 3], [19, 2], [21, 9]], C); p.rect(16, 5, 3, 3, '#7fe0ff'); p.set(16, 5, '#ffffff');
  // window
  p.ell(32, 21, 3.5, 3.5, '#3a4266'); p.ell(32, 21, 2.5, 2.5, '#7fe0ff'); p.set(31, 20, '#ffffff');
  // dent
  tell(p, 12, 22, 3.5, 2.2, A, D); p.line(9, 20, 12, 22, '#3a4052'); p.line(12, 22, 11, 25, '#3a4052'); p.line(12, 22, 15, 23, '#3a4052');
  p.set(26, 27, D); p.set(38, 22, D); p.set(26, 13, S);
  p.ell(36, 33, 11, 2.6, '#6f4520'); p.rect(28, 31, 5, 1, '#8a5a2b'); p.set(41, 31, '#8a5a2b'); p.set(44, 32, '#4a2e12');
  return p.outline(INK);
}
function portal(fr) { // 0 = off, 1 and 2 = swirling
  const p = new PX(32, 44), C = '#8d8f98', S = '#5f6170', L = '#b4b6c0', on = fr > 0;
  p.ell(15.5, 16, 14, 14, C); p.rect(2, 16, 28, 24, C);
  const inside = (x, y) => (x >= 7 && x <= 24 && y >= 17 && y <= 39) || (((x - 15.5) / 9) ** 2 + ((y - 17) / 10) ** 2 <= 1);
  // stone joints
  for (let y = 20; y < 40; y += 6) { p.rect(2, y, 5, 1, S); p.rect(25, y, 5, 1, S); }
  [[-1.25, 1], [-0.85, 1], [-0.45, 1], [0.45, 1], [0.85, 1], [1.25, 1]].forEach(([a]) => p.line(15.5 + Math.sin(a) * 9, 16 - Math.cos(a) * 10, 15.5 + Math.sin(a) * 14, 16 - Math.cos(a) * 14, S));
  p.rect(2, 16, 1, 24, L); p.rect(29, 16, 1, 24, S);
  for (let y = 0; y < 44; y++) for (let x = 0; x < 32; x++) {
    if (!inside(x, y)) continue;
    if (!on) { p.set(x, y, (x * 3 + y * 5) % 11 === 0 ? '#26263c' : '#15151f'); continue; }
    const dx = x - 15.5, dy = (y - 24) * 0.8, r = Math.hypot(dx, dy), v = Math.sin(Math.atan2(dy, dx) * 2 + r * 0.8 - (fr === 2 ? 1.6 : 0));
    p.set(x, y, r < 2 ? '#ffffff' : v > 0.55 ? '#f0fcff' : v > 0 ? '#9fe8ff' : v > -0.6 ? '#3f8cff' : '#1f3fb0');
  }
  // keystone and runes
  p.rect(13, 2, 6, 5, L); p.rect(13, 6, 6, 1, S); p.rect(15, 3, 2, 3, on ? '#9fe8ff' : '#3a3f55'); if (on) p.set(15, 3, '#ffffff');
  [[4, 23], [4, 29], [4, 35], [27, 23], [27, 29], [27, 35]].forEach(([x, y], i) => { p.set(x, y, on ? ((i + fr) % 2 ? '#9fe8ff' : '#ffffff') : S); p.set(x, y + 1, on ? '#5fb8e0' : S); });
  p.rect(0, 40, 32, 4, S); p.rect(0, 40, 32, 1, L); p.rect(0, 43, 32, 1, '#3f4150');
  return p.outline('#2a2c3a');
}
function sparkStar(f) { // glowing yellow (the old light star is blue)
  const p = new PX(16, 16);
  star(p, 7.5, 8.2, 7, 3.1, f ? '#ffe14d' : '#ffd23f'); star(p, 7.5, 8.2, 4.6, 2.1, f ? '#fffbd0' : '#fff3a0'); p.rect(7, 7, 2, 3, '#ffffff');
  p.outline(f ? '#ffb01f' : '#e0920f');
  if (f) { p.set(1, 2, '#fff3a0'); p.set(14, 2, '#fff3a0'); p.set(13, 14, '#fff3a0'); p.set(2, 13, '#ffffff'); } else { p.set(2, 13, '#ffe98a'); p.set(15, 9, '#ffe98a'); p.set(0, 6, '#ffffff'); }
  return p;
}
function towerStar(f) { // the dark tower's elevator stars: electric yellow-green
  const p = new PX(16, 16);
  star(p, 7.5, 8.2, 7, 3.1, '#a8e81a'); star(p, 7.5, 8.2, 4.6, 2.1, f ? '#f4ffb0' : '#d8ff5a'); p.rect(7, 7, 2, 3, f ? '#ffffff' : '#f4ffb0');
  p.outline('#356a08');
  if (f) { p.set(1, 2, '#f4ffb0'); p.set(14, 2, '#f4ffb0'); p.set(13, 14, '#f4ffb0'); } else { p.set(2, 13, '#d8ff5a'); p.set(15, 9, '#d8ff5a'); }
  return p;
}
function sparkSeed(f) {
  const p = new PX(14, 14);
  p.poly([[5, 6], [6.5, 2], [8, 6]], '#ffc83a'); p.ell(6.5, 8, 3.5, 3.6, '#ffc83a'); p.ell(7.5, 9.5, 2, 1.8, '#e0920f');
  p.rect(5, 6, 1, 3, '#fff3a0'); p.set(6, 5, '#fff3a0'); p.set(6, 3, '#fff3a0'); if (f) p.rect(5, 7, 2, 2, '#ffffff');
  p.outline('#8a4a00');
  const g = f ? [[1, 3], [12, 4], [2, 12], [11, 11]] : [[6, 0], [1, 8], [12, 8], [10, 2]];
  g.forEach(([x, y]) => p.set(x, y, '#ffe98a'));
  return p;
}
function sparkTree() { // small magical tree with glowing star fruit
  const p = new PX(48, 64), C = '#2fae8a', S = '#1c7a66', L = '#6fe0b8', T = '#8a5a34', TS = '#6a4022';
  p.poly([[20, 63], [22, 34], [26, 34], [28, 63]], T); p.poly([[25, 34], [26, 34], [28, 63], [25, 63]], TS);
  p.poly([[20, 63], [14, 63], [20, 55]], T); p.poly([[28, 63], [34, 63], [28, 55]], TS);
  curve(p, [23, 42], [18, 38], [14, 32], 1.4, 1, T); curve(p, [25, 44], [31, 38], [34, 30], 1.4, 1, TS);
  const blobs = [[24, 20, 15, 14], [12, 27, 9, 8], [36, 27, 9, 8], [16, 13, 9, 8], [32, 13, 9, 8], [24, 9, 8, 7]];
  blobs.forEach(([x, y, rx, ry]) => p.ell(x, y + 3, rx, ry, S));
  blobs.forEach(([x, y, rx, ry]) => p.ell(x, y, rx, ry, C));
  [[18, 8, 5, 2.5], [10, 23, 4, 2], [30, 9, 4, 2], [22, 16, 6, 2.5], [35, 23, 3, 1.5]].forEach(([x, y, rx, ry]) => p.ell(x, y, rx, ry, L));
  const r = rng(77);
  for (let i = 0; i < 26; i++) { const x = 6 + Math.floor(r() * 36), y = 6 + Math.floor(r() * 28); if (p.get(x, y) === C) p.set(x, y, r() < 0.5 ? S : L); }
  p.outline('#0e3a30');
  [[12, 26], [20, 12], [33, 14], [37, 28], [25, 25], [16, 34], [30, 33]].forEach(([x, y]) => {
    p.rect(x - 2, y, 5, 1, '#ffe14d'); p.rect(x, y - 2, 1, 5, '#ffe14d'); p.rect(x - 1, y - 1, 3, 3, '#ffe14d'); p.set(x, y, '#ffffff'); p.set(x - 1, y + 2, '#e0920f'); p.set(x + 1, y + 2, '#e0920f');
  });
  return p;
}
function bigTree() { // an enormous ancient tree
  const p = new PX(112, 144), r = rng(101), T = '#7a4e2c', TS = '#55341a', TL = '#9c6c42', C = '#2f9a4a', S = '#1c6a36', L = '#5fd06a', LL = '#a0f088';
  // branches reaching into the leaves
  curve(p, [48, 80], [34, 66], [24, 54], 5, 2, T); curve(p, [64, 80], [78, 66], [88, 54], 5, 2, TS); curve(p, [56, 78], [56, 60], [54, 44], 6, 3, T);
  // trunk and roots
  p.poly([[39, 143], [44, 108], [42, 72], [70, 72], [68, 108], [73, 143]], T);
  p.poly([[40, 143], [20, 143], [30, 136], [43, 118]], T); p.poly([[72, 143], [92, 143], [82, 136], [69, 118]], T);
  p.poly([[63, 72], [70, 72], [68, 108], [73, 143], [65, 143], [62, 108]], TS); p.poly([[72, 143], [92, 143], [82, 136], [71, 126]], TS);
  p.poly([[49, 143], [55, 130], [61, 143]], TS); p.line(22, 141, 30, 137, TL); p.line(30, 137, 42, 121, TL);
  for (let i = 0; i < 6; i++) {
    const x0 = 45 + i * 4, ph = r() * 6;
    for (let y = 74; y < 141; y++) { const x = x0 + Math.round(Math.sin(y / 9 + ph) * 1.3); if (r() < 0.86) p.set(x, y, i < 2 ? TL : TS); }
  }
  p.ell(51, 100, 4, 5.5, TS); p.ell(51, 100, 2.5, 4, '#2e1a0c'); p.ell(60, 120, 2.5, 3, TS); p.set(60, 120, '#2e1a0c'); p.set(60, 121, '#2e1a0c');
  // canopy
  const blobs = [[56, 42, 36, 30], [27, 52, 22, 20], [85, 52, 22, 20], [36, 26, 23, 19], [76, 26, 23, 19], [56, 17, 22, 14], [17, 64, 13, 11], [95, 64, 13, 11], [56, 64, 30, 14], [40, 68, 14, 10], [72, 68, 14, 10]];
  blobs.forEach(([x, y, rx, ry]) => p.ell(x, y + 4, rx, ry, S));
  blobs.forEach(([x, y, rx, ry]) => p.ell(x, y, rx, ry, C));
  for (let i = 0; i < 46; i++) {
    const x = 8 + r() * 96, y = 6 + r() * 68, rr = 3 + r() * 4;
    if (p.get(Math.round(x), Math.round(y)) !== C) continue;
    const up = r() < 0.6;
    for (let yy = Math.floor(y - rr * 0.6); yy <= y + rr * 0.6; yy++) for (let xx = Math.floor(x - rr); xx <= x + rr; xx++) {
      const dx = (xx - x) / rr, dy = (yy - y) / (rr * 0.6);
      if (dx * dx + dy * dy <= 1 && p.get(xx, yy) === C) p.set(xx, yy, up ? L : S);
    }
    if (up) { p.set(x - 1, y - 1, LL); p.set(x, y - 1, LL); }
  }
  [[30, 40], [70, 30], [88, 56], [48, 58], [20, 60]].forEach(([x, y]) => { p.set(x, y, '#ffd0ec'); p.set(x + 1, y, '#ff8ad0'); p.set(x, y + 1, '#ff8ad0'); });
  return p.outline('#12301a');
}
function safehouse() { // wooden cabin, door in the bottom middle
  const p = new PX(96, 72), W = '#a8703a', WS = '#7a4e24', WL = '#c8904e', DK = '#4a2a12', R = '#8a3a2a', RS = '#642618';
  p.rect(47, 2, 2, 14, '#c8ccd6'); p.poly([[49, 2], [61, 5], [49, 9]], '#2f5fe0'); p.set(52, 5, '#ffd23f'); p.set(53, 5, '#ffd23f'); p.set(47, 1, '#ffd23f'); p.set(48, 1, '#ffd23f');
  p.rect(70, 14, 8, 18, '#8a8f9a'); p.rect(69, 13, 10, 2, '#6a6f7a'); p.rect(76, 15, 2, 16, '#6a6f7a');
  p.rect(8, 36, 80, 36, W);
  for (let y = 36; y < 72; y += 6) { p.rect(8, y, 80, 1, WL); p.rect(8, y + 5, 80, 1, WS); }
  for (let y = 36; y < 72; y += 6) { p.rect(6, y, 5, 6, WS); p.rect(7, y + 1, 3, 4, WL); p.set(8, y + 3, WS); p.rect(85, y, 5, 6, WS); p.rect(86, y + 1, 3, 4, W); p.set(87, y + 3, WS); }
  p.poly([[1, 38], [48, 13], [95, 38]], R);
  for (let y = 18; y < 38; y += 5) { const hw = ((y - 13) * 47) / 25; p.line(48 - hw + 1, y, 48 + hw - 1, y, RS); }
  for (let y = 18; y < 38; y += 5) for (let x = 6 + ((y / 5) % 2) * 4; x < 92; x += 8) if (p.get(x, y + 2) === R) p.rect(x, y + 1, 1, 4, RS);
  p.line(1, 38, 48, 13, '#b05a40'); p.line(48, 13, 95, 38, RS); p.rect(1, 38, 94, 2, DK);
  // door
  p.rect(39, 44, 18, 28, DK); p.rect(41, 46, 14, 26, '#8a5a2b'); p.rect(41, 46, 14, 1, '#b07a3f'); p.rect(45, 47, 1, 25, '#6a4022'); p.rect(50, 47, 1, 25, '#6a4022'); p.rect(52, 59, 2, 2, '#f2c230');
  p.rect(43, 49, 10, 6, DK); p.rect(44, 50, 8, 4, '#ffe98a'); p.rect(47, 50, 2, 4, DK);
  // windows
  [[16, 46], [68, 46]].forEach(([x, y]) => { p.rect(x, y, 14, 14, DK); p.rect(x + 1, y + 1, 12, 12, '#ffe98a'); p.rect(x + 1, y + 1, 12, 3, '#fff7c8'); p.rect(x + 6, y + 1, 2, 12, DK); p.rect(x + 1, y + 6, 12, 2, DK); p.rect(x - 1, y + 14, 16, 2, WS); });
  // lantern beside the door
  p.rect(61, 42, 1, 4, DK); p.rect(59, 42, 3, 1, DK); p.rect(59, 46, 5, 1, DK); p.rect(59, 47, 5, 6, '#ffd23f'); p.rect(60, 48, 3, 4, '#fff7c8'); p.rect(59, 53, 5, 1, DK); p.set(59, 47, DK); p.set(63, 47, DK);
  p.rect(36, 70, 24, 2, '#8d8f98');
  return p.outline('#2a1a0a');
}
function bunkbed() {
  const p = new PX(40, 32), W = '#b9792a', WS = '#7a4a12', WL = '#e0a14a';
  p.rect(1, 2, 3, 29, W); p.rect(36, 2, 3, 29, W); p.rect(1, 2, 1, 29, WL); p.rect(38, 2, 1, 29, WS); p.rect(1, 1, 3, 1, WL); p.rect(36, 1, 3, 1, WL);
  [[6, '#3f63d6', '#2a45a0'], [21, '#d9462a', '#a02c18']].forEach(([y, c, s]) => {
    p.rect(4, y + 5, 32, 3, W); p.rect(4, y + 5, 32, 1, WL); p.rect(4, y + 7, 32, 1, WS);
    p.rect(4, y + 1, 32, 4, '#f4f4fa'); p.rect(13, y + 1, 23, 4, c); p.rect(13, y + 1, 2, 4, '#ffffff'); p.rect(15, y + 4, 21, 1, s);
    p.rect(5, y, 7, 3, '#ffffff'); p.rect(5, y + 2, 7, 1, '#d0d4e4');
    [[20, y + 2], [26, y + 3], [31, y + 2]].forEach(([x, yy]) => p.set(x, yy, '#ffe14d'));
  });
  p.rect(27, 12, 1, 15, WS); p.rect(33, 12, 1, 15, WS); for (let y = 15; y < 27; y += 4) p.rect(28, y, 5, 1, WL);
  return p.outline('#3a2208');
}
function palm() {
  const p = new PX(32, 48), T = '#b9792a', TS = '#7a4a12', TL = '#e0a14a', C = '#3fae3a', S = '#2a7a2a', L = '#8ae65a';
  for (let y = 46; y >= 14; y--) {
    const k = (46 - y) / 32, x = 11 + Math.round(Math.sin(k * 1.4) * 6);
    p.rect(x, y, 4, 1, T); p.set(x, y, TL); p.set(x + 3, y, TS); if ((46 - y) % 4 === 3) p.rect(x, y, 4, 1, TS);
  }
  p.rect(9, 45, 8, 2, TS);
  const top = [18.5, 13];
  [[[9, 2], [2, 9]], [[13, -3], [5, 2]], [[24, -3], [29, 3]], [[28, 4], [30, 13]], [[10, 9], [4, 19]], [[26, 11], [27, 21]]].forEach(([b, e], i) => {
    curve(p, top, [b[0], b[1] + 2], [e[0], e[1] + 1], 1.6, 0.9, S); curve(p, top, b, e, 1.6, 0.9, i % 2 ? C : '#4fc23a');
  });
  curve(p, top, [18, 3], [17, 1], 1.4, 0.9, L, 12);
  [[8, 6], [24, 4], [27, 9], [6, 14]].forEach(([x, y]) => p.set(x, y, L));
  p.ell(16.5, 15, 1.5, 1.5, '#6a3f1a'); p.ell(20, 16, 1.5, 1.5, '#6a3f1a'); p.set(16, 14, '#a8753a'); p.set(20, 15, '#a8753a');
  return p.outline('#1a3a12');
}
function bigShroom() { // giant alien mushroom
  const p = new PX(32, 40), C = '#1fb8a8', S = '#0f7a72', L = '#7ff0dc', ST = '#ece4f8', SS = '#b8a8d0';
  p.poly([[11, 38], [13, 18], [19, 18], [21, 38]], ST); p.poly([[17, 18], [19, 18], [21, 38], [17, 38]], SS);
  p.rect(9, 37, 14, 2, SS); p.rect(9, 37, 8, 1, ST); p.set(14, 26, SS); p.set(13, 31, SS);
  dome(p, 15.5, 20, 14.5, 17, 20, C); p.rect(2, 19, 28, 2, S);
  for (let x = 4; x < 28; x += 3) p.set(x, 20, '#b8fff0');
  p.ell(9, 8, 4, 1.8, L); p.set(5, 12, L);
  [[8, 14, 2], [16, 9, 2.4], [23, 14, 2], [14, 16, 1.2], [20, 6, 1.2], [26, 18, 1]].forEach(([x, y, r]) => { p.ell(x, y, r, r * 0.8, '#d8fff6'); p.set(x, y, '#ffffff'); });
  return p.outline('#083838');
}
function fern() {
  const p = new PX(16, 12), base = [8, 11];
  [[[2, 5], [0, 8], '#1f7a3a'], [[13, 5], [15, 8], '#1f7a3a'], [[3, 1], [2, 3], '#2f9a4a'], [[12, 1], [13, 3], '#2f9a4a'], [[8, 3], [8, 1], '#5fd06a']].forEach(([b, e, c]) => curve(p, base, b, e, 1.1, 0.5, c, 16));
  [[1, 7], [14, 7], [3, 3], [12, 3], [8, 2], [5, 6], [10, 6]].forEach(([x, y]) => p.set(x, y, '#a0f088'));
  p.rect(7, 10, 3, 2, '#1c6a36');
  return p;
}
function tv(f) { // big outdoor news screen
  const p = new PX(48, 40), B = '#2a2f40', BL = '#4a5068';
  p.rect(21, 29, 6, 7, '#56627f'); p.rect(25, 29, 2, 7, '#3a4266'); p.rect(12, 36, 24, 3, '#3a4266'); p.rect(12, 36, 24, 1, '#7c8aa5');
  p.rect(1, 1, 46, 28, B); p.rect(1, 1, 46, 1, BL); p.rect(1, 1, 1, 28, BL);
  p.rect(3, 3, 42, 24, '#1f4fa0'); p.rect(3, 3, 42, 7, '#2f6fd0');
  p.ell(34, 11, 5.5, 5.5, '#5fb8ff'); p.rect(31, 8, 3, 2, '#4fd35a'); p.rect(35, 11, 3, 3, '#4fd35a'); p.set(32, 13, '#4fd35a'); p.set(37, 8, '#4fd35a');
  p.rect(8, 14, 12, 5, '#3a3f55'); p.rect(13, 14, 2, 2, '#ffffff'); p.rect(13, 15, 1, 3, '#e02a2a');
  p.ell(13.5, 10, 3, 3.2, '#f2c49a'); p.rect(10, 6, 7, 2, '#5a3a1a'); p.set(10, 8, '#5a3a1a'); p.set(13, 10, INK); p.set(15, 10, INK);
  p.rect(3, 19, 42, 8, f ? '#ff5a5a' : '#d91e2a'); p.rect(3, 19, 42, 1, f ? '#ffd8d8' : '#ff6a6a'); p.rect(3, 26, 42, 1, f ? '#d91e2a' : '#8a1018');
  p.grid(['X...X.XXXX.X...X..XXX', 'XX..X.X....X...X.X...', 'X.X.X.XXX..X.X.X..XX.', 'X..XX.X....XX.XX....X', 'X...X.XXXX.X...X.XXX.'], { X: f ? '#fff7c8' : '#ffffff' }, 14, 21);
  p.rect(5, 21, 5, 4, f ? '#ffe14d' : '#ffffff'); p.rect(38, 21, 5, 4, f ? '#ffe14d' : '#ffffff');
  p.rect(40, 5, 3, 3, f ? '#ff3b3b' : '#7a1010');
  return p.outline(INK);
}
function tjShipSide() { // the heroes' star cruiser, parked, nose to the right: gunmetal greys with a dull teal glow
  const K = 1.5, p = new PX(384, 156), q = (v) => Math.round(v * K);
  const P = (pts, c) => p.poly(pts.map(([x, y]) => [q(x), q(y)]), c), R = (x, y, w, h, c) => p.rect(q(x), q(y), q(w), q(h), c);
  const H1 = '#6b7482', H2 = '#4a515e', H3 = '#8a93a3', D = '#2c3039', DD = '#23272f', TEAL = '#4f97a3', GLOW = '#9fd6dc', AMB = '#a8843c';
  // landing legs
  P([[58, 74], [63, 74], [57, 100], [52, 100]], H2); P([[176, 72], [181, 72], [189, 100], [184, 100]], H2);
  R(46, 100, 17, 3, D); R(179, 100, 17, 3, D);
  // engines
  R(6, 44, 22, 28, D); [46, 55, 64].forEach((y) => { R(0, y, 7, 6, DD); R(0, y + 1.5, 3, 3, GLOW); });
  // tail fin, mast and bridge
  P([[100, 38], [90, 8], [104, 8], [118, 37]], H2); R(96, 2, 1, 7, H3);
  P([[120, 37], [130, 20], [168, 20], [184, 37]], '#59616e'); R(134, 24, 34, 4, TEAL); R(134, 24, 34, 1, GLOW);
  // keel pod with the hatch
  P([[70, 75], [82, 88], [150, 88], [164, 73]], '#414854'); R(100, 78, 30, 8, D); R(100, 78, 30, 1, AMB);
  // hull: a long wedge
  P([[20, 52], [40, 40], [170, 36], [236, 50], [250, 58], [236, 66], [170, 74], [40, 76], [20, 66]], H1);
  recolor(p, (x, y, c) => (c === H1 && y >= q(61) ? H2 : undefined));
  p.line(q(40), q(41), q(170), q(37), H3); p.line(q(170), q(37), q(236), q(51), H3);
  [60, 86, 112, 138, 164, 190, 214].forEach((x) => { for (let y = 0; y < p.h; y++) { const c = p.get(q(x), y); if (c === H1) p.set(q(x), y, '#59616e'); else if (c === H2) p.set(q(x), y, '#3d434e'); } });
  for (let x = q(40); x < q(238); x++) { const c = p.get(x, q(58)); if (c === H1 || c === '#59616e') p.set(x, q(58), TEAL); }
  for (let x = 50; x <= 160; x += 9) R(x, 49, 2, 2, '#7fb7c0');
  R(206, 47, 16, 3, D); R(207, 47.6, 14, 1.4, TEAL);
  // turrets
  R(188, 42, 12, 3, D); p.line(q(200), q(43), q(214), q(41), D); R(196, 66, 16, 3, D); p.line(q(212), q(67), q(226), q(69), D);
  p.stamp(emblemPX(false), q(66), q(62));
  return p.outline('#16191f');
}
function consoleBox(f) { // a ship's machine: 0 = working, 1 = broken
  const p = new PX(24, 24);
  p.rect(3, 10, 18, 14, '#4a515e'); p.rect(3, 10, 18, 1, '#8a93a3'); p.rect(5, 2, 14, 9, '#2c3039'); p.rect(6, 3, 12, 7, f ? '#c0392b' : '#3f9fa8');
  if (f) { p.line(7, 4, 16, 8, '#ffb0a0'); p.line(16, 4, 7, 8, '#ffb0a0'); } else { p.rect(7, 4, 6, 1, '#b9eef2'); p.rect(7, 6, 9, 1, '#b9eef2'); p.rect(7, 8, 4, 1, '#b9eef2'); }
  [[6, '#a8843c'], [10, f ? '#ff5a5a' : '#6fe06a'], [14, '#8a93a3']].forEach(([x, c]) => p.rect(x, 14, 3, 2, c));
  p.rect(6, 19, 12, 1, '#2c3039');
  return p.outline('#16191f');
}
function powerCore(f) { // 0 and 1 = glowing, 2 = nearly empty
  const p = new PX(32, 56), low = f === 2, G1 = low ? '#8a3a2a' : f ? '#bff6ff' : '#7fe0ee', G2 = low ? '#5a2018' : '#3f9fb0';
  p.rect(4, 48, 24, 8, '#4a515e'); p.rect(4, 48, 24, 1, '#8a93a3'); p.rect(4, 0, 24, 6, '#4a515e'); p.rect(4, 5, 24, 1, '#2c3039');
  p.rect(8, 6, 16, 42, '#1a2630'); p.rect(8, 6, 2, 42, '#34485a'); p.rect(22, 6, 2, 42, '#101820');
  p.ell(16, 27, 6, low ? 6 : 9 + f, G2); p.ell(16, 27, 4, low ? 3 : 6 + f, G1); if (!low) p.ell(16, 27, 1.5, 3, '#ffffff');
  p.rect(13, 50, 6, 3, low ? '#ff5a5a' : '#6fe06a');
  return p.outline('#16191f');
}
function powerBox(f) { // the little box that powers the teleporter: 0 = empty, 1 = full
  const p = new PX(20, 20);
  p.rect(2, 4, 16, 16, '#4a515e'); p.rect(2, 4, 16, 1, '#8a93a3'); p.rect(8, 1, 4, 3, '#2c3039');
  p.rect(5, 7, 10, 9, f ? '#fff6c8' : '#101820'); if (!f) p.rect(9, 10, 2, 3, '#34485a');
  return p.outline('#16191f');
}
function darkTower() { // the giant tower on Planet Darkness
  const p = new PX(112, 224), S = '#241433', S2 = '#170b22', L = '#3a2250', WIN = '#c8962e', K = '#0a0414';
  p.rect(24, 30, 64, 194, S); p.rect(24, 30, 6, 194, L); p.rect(78, 30, 10, 194, S2);
  for (let i = 0; i < 5; i++) {
    const y = 44 + i * 36;
    p.rect(18, y + 26, 76, 4, S2); p.rect(18, y + 26, 76, 1, L);
    [36, 52, 68].forEach((x) => { p.rect(x, y, 7, 12, K); p.rect(x + 1, y + 1, 5, 10, WIN); p.rect(x + 3, y + 1, 1, 10, K); });
  }
  p.rect(16, 22, 80, 10, S); for (let x = 16; x < 96; x += 12) p.rect(x, 14, 7, 8, S);
  p.poly([[40, 14], [56, 0], [72, 14]], S2); p.rect(54, 4, 4, 4, '#9fe8ff');
  p.rect(48, 202, 16, 22, K); p.ell(56, 202, 8, 6, K);
  return p.outline(K);
}

// ---------- the space shooter ----------
function tjShip(f) { // same ship from above, nose up
  const p = new PX(24, 24), W = '#f4f6fc', WS = '#c0c8dc', B = '#2f5fe0', BS = '#1f3fa0', G = '#ffd23f';
  p.poly([[9, 9], [1, 17], [1, 19], [9, 17]], B); p.poly([[14, 9], [22, 17], [22, 19], [14, 17]], BS);
  p.rect(1, 14, 1, 6, G); p.rect(22, 14, 1, 6, G);
  p.poly([[11, 1], [12, 1], [15, 7], [15, 18], [8, 18], [8, 7]], W); p.rect(14, 8, 2, 11, WS); p.rect(8, 8, 1, 11, '#ffffff');
  p.rect(11, 1, 2, 2, B); p.rect(11, 3, 2, 1, G);
  p.ell(11.5, 8.5, 1.5, 2.5, '#7fe0ff'); p.set(11, 7, '#ffffff'); p.rect(8, 14, 8, 1, G);
  p.rect(9, 18, 2, 2, '#56627f'); p.rect(13, 18, 2, 2, '#56627f');
  p.outline('#1a1f3a');
  const n = f ? 3 : 2;
  [9, 13].forEach((x) => { p.rect(x, 20, 2, n, '#ff9a1f'); p.rect(x, 20, 2, n - 1, '#ffe14d'); p.set(x + f, 20 + n, '#ff5a1a'); });
  return p;
}
function blast(f) {
  const p = new PX(6, 10);
  p.rect(2, 0, 2, 9, '#ffffff'); p.rect(1, 2, 1, 6, '#ffe14d'); p.rect(4, 2, 1, 6, '#ffe14d'); p.rect(0, 4, 1, 3, '#ffb02e'); p.rect(5, 4, 1, 3, '#ffb02e');
  if (f) { p.rect(2, 9, 2, 1, '#ffb02e'); p.set(1, 1, '#ffe14d'); p.set(4, 1, '#ffe14d'); } else { p.set(1, 8, '#ffb02e'); p.set(4, 8, '#ffb02e'); }
  return p;
}
function voidling0(f) { // purple one-eyed jelly
  const p = new PX(16, 14), C = '#8a4fe0', S = '#5a2ab0', L = '#c8a0ff';
  for (let i = 0; i < 4; i++) p.rect(3 + i * 3, 8, 2, (i + f) % 2 ? 5 : 3, S);
  dome(p, 7.5, 7, 6, 6, 7, C); p.rect(2, 7, 12, 2, C); p.rect(2, 8, 12, 1, S); p.ell(4.5, 3, 1.5, 1, L);
  p.ell(7.5, 5, 2.6, 2.6, '#ffffff'); p.rect(7 + f, 5, 2, 2, INK); p.set(7 + f, 5, '#ff3bd0');
  return p.outline('#1f0a4a');
}
function voidling1(f) { // teal winged spike
  const p = new PX(16, 14), C = '#1fc8b0', S = '#0f8a8a', L = '#9affea';
  if (f) { p.poly([[6, 5], [1, 10], [2, 4]], S); p.poly([[9, 5], [14, 10], [13, 4]], S); p.set(1, 9, L); p.set(14, 9, L); }
  else { p.poly([[6, 6], [1, 1], [1, 7]], S); p.poly([[9, 6], [14, 1], [14, 7]], S); p.set(1, 2, L); p.set(14, 2, L); }
  p.poly([[5, 3], [10, 3], [8, 12], [7, 12]], C); p.rect(5, 2, 6, 2, C); p.set(5, 1, L); p.set(10, 1, L); p.rect(7, 1, 2, 1, C);
  p.rect(8, 5, 2, 6, S); p.set(9, 11, S); p.set(6, 3, L);
  p.rect(6, 4, 1, 2, '#ffe14d'); p.rect(9, 4, 1, 2, '#ffe14d');
  return p.outline('#06343a');
}
function voidling2(f) { // magenta crescent bug
  const p = new PX(16, 14), C = '#e62ad9', S = '#a01898', L = '#ffa0f6';
  p.ell(7.5, 6.5, 6.5, 5.5, C); p.ell(7.5, 8.5, 5.5, 3.5, S); p.ell(7.5, 11, 4, 4.4, null);
  p.ell(5, 3, 2, 1, L);
  p.rect(4, 4, 2, 2, '#ffffff'); p.rect(10, 4, 2, 2, '#ffffff'); p.set(5, 5, INK); p.set(10, 5, INK);
  if (f) { p.set(3, 12, L); p.set(12, 12, L); p.set(7, 7, L); p.set(8, 7, L); } else { p.set(2, 12, L); p.set(13, 12, L); p.set(6, 7, L); p.set(9, 7, L); }
  p.set(4, 1, S); p.set(11, 1, S);
  return p.outline('#4a0a4a');
}
function asteroid(i) {
  const p = new PX(16, 16), C = '#8a7f78', S = '#5a504a', L = '#b4aaa0';
  if (i) {
    p.poly([[2, 5], [6, 2], [12, 3], [14, 7], [13, 12], [8, 13], [3, 11], [1, 8]], C); p.poly([[8, 13], [13, 12], [14, 7], [12, 8], [10, 11]], S);
    p.line(3, 5, 6, 3, L); p.line(6, 3, 11, 4, L); p.ell(6, 7, 1.6, 1.3, S); p.set(5, 6, L); p.set(10, 6, S); p.set(4, 10, S);
  } else {
    p.poly([[4, 1], [10, 1], [14, 5], [14, 10], [10, 14], [5, 14], [1, 10], [1, 5]], C); p.poly([[10, 14], [14, 10], [14, 6], [12, 9], [9, 12], [5, 14]], S);
    p.line(4, 2, 9, 2, L); p.line(2, 5, 4, 2, L); p.ell(6, 6, 2, 1.6, S); p.set(5, 5, L); p.set(6, 5, L); p.ell(10, 9, 1.3, 1.1, S); p.set(9, 8, L); p.set(4, 11, S); p.set(11, 4, S);
  }
  return p.outline('#2a2420');
}
function betaMonster(fr) { // 0 = eye shut, 1 = eye open (the weak spot), 2 = hurt flash
  const p = new PX(112, 72), C = '#2e144e', S = '#170a2a', L = '#52288a', M = '#e62ad9', MH = '#ff9af4', K = '#0a0414';
  const tents = [[[28, 30], [10, 20], [5, 40]], [[30, 42], [10, 44], [8, 63]], [[38, 50], [26, 60], [19, 68]], [[49, 54], [47, 66], [40, 68]]];
  for (const side of [0, 1]) {
    const mx = (pt) => (side ? [111 - pt[0], pt[1]] : pt);
    tents.forEach(([a, b, c], i) => {
      const A = mx(a), B = mx(b), D = mx(c);
      curve(p, A, B, D, 5, 1.6, i % 2 ? S : C, 40);
      [0.3, 0.48, 0.66, 0.84].forEach((t) => { const [x, y] = qpt(A, B, D, t); p.set(x, y + 1, M); });
      const [ex, ey] = qpt(A, B, D, 1); p.set(ex, ey, MH);
    });
  }
  [[[40, 15], [35, 3], [47, 11]], [[51, 10], [55.5, 1], [60, 10]], [[64, 11], [76, 3], [71, 15]]].forEach((t) => { p.poly(t, C); p.set(t[1][0], t[1][1] + 1, M); p.set(t[1][0], t[1][1] + 2, M); });
  p.ell(55.5, 32, 30, 23, C); p.ell(55.5, 43, 27, 12, S); p.ell(43, 15, 13, 4, L);
  [[30, 26], [33, 38], [81, 27], [78, 39], [70, 14], [28, 33]].forEach(([x, y]) => { p.set(x, y, M); p.set(x + 1, y, MH); });
  // mouth
  p.rect(45, 48, 21, 3, K); p.set(44, 47, K); p.set(66, 47, K);
  for (let x = 46; x < 65; x += 4) { p.rect(x, 48, 2, 2, '#ffffff'); }
  // eye
  p.ell(55.5, 29, 19.5, 15, S);
  if (fr === 0) {
    p.ell(55.5, 29, 17.5, 13, L); p.ell(50, 22, 9, 3, '#6e3eae');
    for (let x = 39; x <= 72; x++) { const u = (x - 55.5) / 17.5, y = 29 + Math.round(6 * (1 - u * u)); p.set(x, y, K); p.set(x, y + 1, K); }
    [43, 49, 55, 61, 67].forEach((x) => { const u = (x - 55.5) / 17.5, y = 31 + Math.round(6 * (1 - u * u)); p.rect(x, y, 2, 3, M); });
  } else {
    p.ell(55.5, 29, 18.5, 14, MH); p.ell(55.5, 29, 17, 12.5, '#ffffff');
    recolor(p, (x, y, c) => (c === '#ffffff' && y > 36 && y < 42 && x > 38 && x < 73 ? '#ffd8f4' : undefined));
    p.ell(55.5, 29, 9.5, 10.5, M); p.ell(55.5, 29, 7, 8, MH); p.ell(55.5, 29, 4.5, 5.5, '#ffe14d'); p.ell(55.5, 29, 2.2, 7.5, K);
    p.ell(50.5, 23, 2.6, 2, '#ffffff'); p.set(60, 34, '#ffffff');
    p.line(40, 28, 44, 29, '#ff8ab0'); p.line(71, 30, 67, 29, '#ff8ab0'); p.line(45, 36, 47, 34, '#ff8ab0'); p.line(66, 22, 64, 24, '#ff8ab0');
  }
  p.outline('#8a36c8');
  return fr === 2 ? whiten(p, 0.86) : p;
}
function starbit(f) {
  const p = new PX(9, 9);
  p.grid(['....A....', '....A....', '...ABA...', 'AAABBBAAA', '.ABBWBBA.', '..ABBBA..', '..ABABA..', '.ABA.ABA.', '.AA...AA.'], { A: '#e0920f', B: f ? '#fff3a0' : '#ffd23f', W: '#ffffff' });
  return p;
}
function shieldRing() {
  const p = new PX(40, 40), c = 19.5;
  ring(p, c, c, 19.4, 16.2, '#5ff0ff');
  recolor(p, (x, y) => { const d = Math.hypot(x - c, y - c), a = Math.atan2(y - c, x - c); if (d < 17.2) return '#2fb8e0'; if (d > 18.6) return a > -2.7 && a < -1.5 ? '#ffffff' : '#b8fbff'; return a > -2.5 && a < -1.9 ? '#ffffff' : undefined; });
  p.set(31, 31, '#ffffff'); p.set(32, 30, '#ffffff');
  return p;
}

function drawBeam(ctx, w, h) { // tractor beam: narrow at the top, wide at the bottom
  for (let y = 0; y < h; y++) {
    const hw = 6 + Math.round((y / (h - 1)) * 14), band = y % 20 < 3;
    ctx.fillStyle = band ? 'rgba(215,250,255,0.5)' : 'rgba(150,235,255,0.28)'; ctx.fillRect(w / 2 - hw, y, hw * 2, 1);
    ctx.fillStyle = 'rgba(235,255,255,0.22)'; ctx.fillRect(w / 2 - Math.round(hw * 0.45), y, Math.round(hw * 0.45) * 2, 1);
    ctx.fillStyle = 'rgba(235,255,255,0.55)'; ctx.fillRect(w / 2 - hw, y, 1, 1); ctx.fillRect(w / 2 + hw - 1, y, 1, 1);
  }
}
function drawBlackhole(ctx, w, h) {
  const c = w / 2, q = 2;
  for (let y = 0; y < h; y += q) for (let x = 0; x < w; x += q) {
    const dx = x + q / 2 - c, dy = y + q / 2 - c, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    let col = null;
    if (r < 19) col = '#000000';
    else if (r < 21) col = '#2a1238';
    else if (r < 24) col = '#fff6c8';
    else if (r < 27) col = Math.sin(a * 2 + 1) > 0.2 ? '#ffe14d' : '#ffb02e';
    else if (r < 30) col = '#ff7a1c';
    else if (r < 33) col = 'rgba(200,60,90,0.9)';
    else if (r < 62) {
      const v = Math.sin(a * 3 + r * 0.2), fade = (62 - r) / 29;
      const al = (v > 0.55 ? 0.9 : v > 0 ? 0.6 : v > -0.4 ? 0.28 : 0.08) * fade;
      col = `rgba(${v > 0.55 ? '196,140,255' : v > 0 ? '138,63,224' : '90,40,160'},${al.toFixed(2)})`;
    }
    if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, q, q); }
  }
}

export function makeSpriteTextures2(scene) {
  const two = (key, fn) => sheet(scene, key, [fn(0), fn(1)]);
  // creatures
  [['bot', bot], ['drone', drone], ['alien', alien], ['mine', mine], ['ladybug', ladybug], ['shroom', shroom], ['moth', moth], ['wolf', wolf], ['crab', crab], ['gull', gull], ['shade', shadeGhost]].forEach(([k, fn]) => two(k, fn));
  // bosses
  two('alienboss', alienBoss); two('lala', lala); two('shadowwolf', shadowWolf);
  // people and pets
  two('alfred', alfred); two('reporter', reporter); two('pollybird', pollybird);
  sheet(scene, 'villager', [villager(0), villager(1), villager(2)]);
  // power shots
  two('boltshot', boltshot); two('windshot', windshot); two('iceshot', iceshot); two('orb2', orb2);
  single(scene, 'seedshot', seedshot()); single(scene, 'rockshot', rockshot());
  single(scene, 'leafbubble', leafBubble()); single(scene, 'iceblock', iceBlock());
  // blocks
  two('forcefield', forcefield); two('fogwall', fogwall); two('laserbar', laserbar);
  single(scene, 'rockwall', rockwall()); single(scene, 'icewall', icewall());
  // objects
  two('sprout', sprout); two('ufo', ufo); two('sparkstar', sparkStar); two('towerstar', towerStar); two('sparkseed', sparkSeed); two('tv', tv);
  sheet(scene, 'cell', [cell(false), cell(true)]);
  sheet(scene, 'portal', [portal(0), portal(1), portal(2)]);
  single(scene, 'stem', stem()); single(scene, 'pod', pod()); single(scene, 'sparktree', sparkTree()); single(scene, 'bigtree', bigTree());
  single(scene, 'safehouse', safehouse()); single(scene, 'bunkbed', bunkbed()); single(scene, 'palm', palm()); single(scene, 'bigshroom', bigShroom());
  single(scene, 'fern', fern()); single(scene, 'tjship_side', tjShipSide()); single(scene, 'darktower', darkTower());
  sheet(scene, 'console', [consoleBox(0), consoleBox(1)]); sheet(scene, 'core', [powerCore(0), powerCore(1), powerCore(2)]); sheet(scene, 'powerbox', [powerBox(0), powerBox(1)]);
  canvasTex(scene, 'beam', 40, 120, drawBeam);
  // space shooter
  two('tjship', tjShip); two('blast', blast); two('voidling0', voidling0); two('voidling1', voidling1); two('voidling2', voidling2); two('starbit', starbit);
  sheet(scene, 'asteroid', [asteroid(0), asteroid(1)]);
  sheet(scene, 'betamonster', [betaMonster(0), betaMonster(1), betaMonster(2)]);
  single(scene, 'shieldring', shieldRing());
  canvasTex(scene, 'blackhole', 128, 128, drawBlackhole);

  const a = (key, tex, rate, fr = [0, 1]) => scene.anims.create({ key, frames: fr.map((frame) => ({ key: tex, frame })), frameRate: rate, repeat: -1 });
  a('bot_walk', 'bot', 6); a('drone_fly', 'drone', 10); a('alien_walk', 'alien', 7); a('mine_fly', 'mine', 4); a('ladybug_walk', 'ladybug', 8);
  a('shroom_walk', 'shroom', 5); a('moth_fly', 'moth', 10); a('wolf_walk', 'wolf', 9); a('crab_walk', 'crab', 8); a('gull_fly', 'gull', 7); a('shade_walk', 'shade', 5);
  a('alienboss_idle', 'alienboss', 5); a('lala_idle', 'lala', 10); a('shadowwolf_idle', 'shadowwolf', 5);
  a('alfred_idle', 'alfred', 3); a('reporter_idle', 'reporter', 3); a('pollybird_fly', 'pollybird', 12);
  a('boltshot_fly', 'boltshot', 16); a('windshot_fly', 'windshot', 12); a('iceshot_fly', 'iceshot', 10); a('orb2_fly', 'orb2', 12);
  a('forcefield_hum', 'forcefield', 10); a('fogwall_swirl', 'fogwall', 4); a('laserbar_hum', 'laserbar', 12);
  a('sprout_glow', 'sprout', 4); a('ufo_fly', 'ufo', 6); a('portal_spin', 'portal', 8, [1, 2]);
  a('sparkstar_glow', 'sparkstar', 6); a('towerstar_glow', 'towerstar', 6); a('sparkseed_glow', 'sparkseed', 5); a('tv_news', 'tv', 3);
  a('tjship_fly', 'tjship', 12); a('blast_fly', 'blast', 14); a('core_glow', 'core', 4);
  a('voidling0_fly', 'voidling0', 6); a('voidling1_fly', 'voidling1', 6); a('voidling2_fly', 'voidling2', 6); a('starbit_glow', 'starbit', 8);
}
