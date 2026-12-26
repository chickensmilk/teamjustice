// Backdrops for Traveling Through Time. These are drawn straight at the sharper size (`hd: true`):
// coordinates are still game units (384 x 216), but half units are real pixels.
import { BG } from '../gfx/tiles.js';
import { rng, shade, mix } from '../gfx/px.js';

const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
/** A filled oval made of thin rows, so the edge stays crisp. */
function oval(c, cx, cy, rx, ry, col) {
  c.fillStyle = col;
  for (let y = -ry; y <= ry; y += 0.5) { const hw = rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)); if (hw > 0.25) c.fillRect(Math.round((cx - hw) * 2) / 2, cy + y, Math.round(hw * 4) / 2, 0.5); }
}
/** Draw three times so the picture carries on across the seam when it scrolls. */
const wrap = (w, fn) => { fn(0); fn(w); fn(-w); };
/** A wavy edge that repeats cleanly every w units; everything below it is filled. */
function ridge(c, w, h, base, amp, col, seed, cap) {
  const r = rng(seed), ph = [r() * 6.28, r() * 6.28, r() * 6.28], k = [1 + Math.floor(r() * 2), 3 + Math.floor(r() * 2), 6 + Math.floor(r() * 3)];
  for (let x = 0; x < w; x += 0.5) {
    let v = 0;
    for (let i = 0; i < 3; i++) v += Math.sin((x / w) * 6.2832 * k[i] + ph[i]) / (i + 1);
    const y = Math.round((base - v * amp) * 2) / 2;
    R(c, x, y, 0.5, h - y, col);
    if (cap) R(c, x, y, 0.5, 1.5, cap);
  }
}
/** A giant tree trunk with bark lines and a mossy side. */
function trunk(c, x, w, h, col, seed) {
  const r = rng(seed), dark = shade(col, 0.78), lite = mix(col, '#9ad27a', 0.25);
  R(c, x, 0, w, h, col); R(c, x, 0, Math.max(1, w * 0.16), h, lite); R(c, x + w * 0.8, 0, w * 0.2, h, dark);
  for (let i = 0; i < w * 1.6; i++) { const bx = x + 1 + r() * (w - 2), by = r() * h; R(c, Math.round(bx * 2) / 2, Math.round(by), 0.5, 6 + r() * 16, dark); }
  for (let i = 0; i < 5; i++) oval(c, x + r() * w, r() * h, 2 + r() * 3, 1.5, lite);
  // roots flaring out at the bottom
  for (let i = 0; i < 14; i++) { R(c, x - i * 0.9, h - 14 + i, i * 0.9, 1.5, col); R(c, x + w, h - 14 + i, i * 0.9, 1.5, dark); }
}
function frond(c, x, y, len, dir, col) {
  for (let i = 0; i < len; i++) { const t = i / len; R(c, x + dir * i, y - Math.sin(t * 3.14) * len * 0.45 + t * len * 0.3, 1, 1 + (1 - t) * 3, col); }
}
function fernClump(c, x, base, s, col) { [-1, 1].forEach((d) => { frond(c, x, base, s, d, col); frond(c, x, base - 2, s * 0.7, d, col); }); R(c, x - 0.5, base - s * 0.5, 1, s * 0.5, col); }

Object.assign(BG, {
  // inside the Team Justice base: clean panels, a stripe in the team colours, soft lights
  tbase: { sky: ['#c9d6e6', '#c4d2e3', '#bfcee0', '#bacadd', '#b5c6da', '#b0c2d7'], layers: [
    { f: 0.5, hd: true, draw: (c, w, h) => {
      for (let x = 0; x < w; x += 48) { R(c, x, 0, 0.5, h, '#9fb2c8'); R(c, x + 0.5, 0, 0.5, h, '#dbe6f2'); R(c, x + 6, 20, 36, 0.5, '#a9bbd0'); R(c, x + 6, 150, 36, 0.5, '#a9bbd0'); }
      R(c, 0, 96, w, 9, '#2f5fe0'); R(c, 0, 96, w, 1, '#7fa8ff'); R(c, 0, 104.5, w, 0.5, '#1f3f9a'); R(c, 0, 106, w, 2, '#ffd23f');
      for (let x = 24; x < w; x += 96) { oval(c, x, 40, 9, 2.5, '#ffffff'); oval(c, x, 41, 13, 4, 'rgba(255,255,255,0.25)'); }
    } },
  ] },
  // the deep forest of the past: mist, layer after layer of enormous trunks, ferns underneath
  dino: { sky: ['#bfe8c8', '#aee0bb', '#9cd6ac', '#8acb9d', '#78bf8e', '#66b27f'], layers: [
    { f: 0.06, hd: true, draw: (c, w, h) => {
      for (const x of [40, 170, 290]) for (let y = 0; y < 170; y += 1) R(c, x + y * 0.3, y, 26, 1, 'rgba(255,255,220,0.05)'); // sunbeams
      [[20, 22], [118, 30], [226, 24], [322, 34]].forEach(([x, tw], i) => wrap(w, (d) => trunk(c, x + d, tw, h, '#7fb890', 300 + i)));
      ridge(c, w, h, 150, 10, '#74b086', 301);
    } },
    { f: 0.18, hd: true, draw: (c, w, h) => {
      [[70, 40], [200, 34], [300, 46]].forEach(([x, tw], i) => wrap(w, (d) => trunk(c, x + d, tw, h, '#4f8f6a', 310 + i)));
      const r = rng(311);
      for (let i = 0; i < 12; i++) { const x = r() * w, y = r() * 60; wrap(w, (d) => oval(c, x + d, y, 26 + r() * 20, 9 + r() * 6, '#447f5d')); }
      ridge(c, w, h, 168, 8, '#447f5d', 312);
    } },
    { f: 0.36, hd: true, draw: (c, w, h) => {
      [[0, 56], [150, 62]].forEach(([x, tw], i) => wrap(w, (d) => trunk(c, x + d, tw, h, '#2f6248', 320 + i)));
      const r = rng(321);
      for (let i = 0; i < 9; i++) { const x = r() * w; wrap(w, (d) => fernClump(c, x + d, 196, 16 + r() * 10, '#2a5a40')); }
      ridge(c, w, h, 192, 5, '#25523a', 322, '#3a7a54');
      for (let i = 0; i < 8; i++) { const x = r() * w, len = 20 + r() * 50; wrap(w, (d) => { R(c, x + d, 0, 1, len, '#25523a'); oval(c, x + d, len, 2.5, 1.5, '#3a7a54'); }); } // hanging vines
    } },
  ] },
  // inside the ancient heroes' cave: warm rock, firelight, stalactites
  cavein: { sky: ['#3a2418', '#40281a', '#462c1c', '#4c301e', '#523420', '#583822'], layers: [
    { f: 0.2, hd: true, draw: (c, w, h) => {
      const r = rng(330);
      for (let i = 0; i < 60; i++) oval(c, r() * w, r() * h, 6 + r() * 16, 3 + r() * 7, r() < 0.5 ? '#4a2e1c' : '#5e3c26');
      for (let i = 0; i < 26; i++) { const x = r() * w, len = 8 + r() * 26, tw = 3 + r() * 5; wrap(w, (d) => { for (let y = 0; y < len; y += 0.5) R(c, x + d - (tw * (1 - y / len)) / 2, y, tw * (1 - y / len), 0.5, '#2e1c12'); }); }
      oval(c, 192, 216, 190, 60, 'rgba(255,170,70,0.10)'); oval(c, 192, 216, 120, 36, 'rgba(255,190,90,0.10)');
    } },
    { f: 0.5, hd: true, draw: (c, w, h) => { ridge(c, w, h, 196, 6, '#2a1810', 331, '#6a4630'); } },
  ] },
  // the Time World: a twilight place where clocks drift like clouds
  timeworld: { sky: ['#1a1450', '#261c6e', '#35278e', '#4a35ac', '#6a48c4', '#9060d6', '#b87ee0', '#e0a0e8'], layers: [
    { f: 0.05, hd: true, draw: (c, w, h) => {
      const r = rng(340);
      for (let i = 0; i < 90; i++) R(c, Math.round(r() * w * 2) / 2, Math.round(r() * 150 * 2) / 2, r() < 0.2 ? 1 : 0.5, r() < 0.2 ? 1 : 0.5, ['#ffffff', '#ffe98a', '#bfe0ff'][Math.floor(r() * 3)]);
      // far-off clock faces
      [[70, 54, 22], [250, 40, 16], [340, 86, 12]].forEach(([x, y, rad]) => wrap(w, (d) => {
        oval(c, x + d, y, rad, rad, 'rgba(255,240,200,0.20)'); oval(c, x + d, y, rad - 2, rad - 2, 'rgba(60,40,140,0.55)');
        for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.2832; R(c, x + d + Math.cos(a) * (rad - 4) - 0.5, y + Math.sin(a) * (rad - 4) - 0.5, 1, 1, 'rgba(255,240,200,0.6)'); }
        R(c, x + d - 0.5, y - rad * 0.6, 1, rad * 0.6, 'rgba(255,240,200,0.6)'); R(c, x + d, y - 0.5, rad * 0.45, 1, 'rgba(255,240,200,0.6)');
      }));
    } },
    { f: 0.2, hd: true, draw: (c, w, h) => { ridge(c, w, h, 150, 16, '#5a3fa8', 341, '#c8a0ff'); } },
    { f: 0.45, hd: true, draw: (c, w, h) => {
      ridge(c, w, h, 184, 8, '#3f2a86', 342, '#9a78e8');
      const r = rng(343);
      for (let i = 0; i < 7; i++) { const x = r() * w, s = 8 + r() * 10; wrap(w, (d) => { R(c, x + d - 1, 184 - s, 2, s + 8, '#2e1f6a'); oval(c, x + d, 184 - s, s * 0.5, s * 0.5, '#2e1f6a'); oval(c, x + d, 184 - s, s * 0.5 - 1.5, s * 0.5 - 1.5, '#7a5fd0'); }); } // clock-flowers
    } },
  ] },
});
