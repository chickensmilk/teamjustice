// Ground tiles (16x16) and scrolling backdrops.
import { PX, rng, shade, mix, canvasTex } from './px.js';

export const TILE = 16;
// Tile ids. 0 is empty.
export const T = {
  EMPTY: 0, GRASS: 1, DIRT: 2, STONE: 3, HAY: 4, CHEESE_T: 5, CHEESE: 6, EGRASS: 7, EDIRT: 8, ZAP: 9, ICE: 10, MSTONE: 11,
  MAGMA: 12, DARK_T: 13, DARK: 14, SPIKE: 15, CLOUD: 16, PLANK: 17, RUNE: 18, METAL: 19, COBBLE: 20, CHEESE_P: 21, HUB_T: 22, HUB: 23,
};
export const TILE_COUNT = 24;
export const SOLID = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 18, 19, 20, 22, 23];
export const ONEWAY = [16, 17, 21];
export const THEMES = {
  grass: { top: T.GRASS, fill: T.DIRT }, cheese: { top: T.CHEESE_T, fill: T.CHEESE }, egrass: { top: T.EGRASS, fill: T.EDIRT },
  ice: { top: T.ICE, fill: T.MSTONE }, dark: { top: T.DARK_T, fill: T.DARK }, hub: { top: T.HUB_T, fill: T.HUB },
  stone: { top: T.STONE, fill: T.STONE }, hay: { top: T.HAY, fill: T.HAY }, metal: { top: T.METAL, fill: T.DIRT }, cobble: { top: T.COBBLE, fill: T.DIRT },
};

function speckle(p, r, base, cols, n) {
  p.rect(0, 0, 16, 16, base);
  for (let i = 0; i < n; i++) p.set(Math.floor(r() * 16), Math.floor(r() * 16), cols[Math.floor(r() * cols.length)]);
}
function topped(p, r, top, topL, topD, depth = 5) {
  for (let x = 0; x < 16; x++) {
    const d = depth + (r() < 0.4 ? 1 : 0) - (r() < 0.2 ? 1 : 0);
    p.rect(x, 0, 1, d, top); p.set(x, d, topD); p.set(x, 0, topL);
    if (r() < 0.3) p.set(x, 1, topL);
  }
}

const PAINT = {
  [T.GRASS](p, r) { speckle(p, r, '#8a5a2b', ['#6f4520', '#a06a35', '#6f4520'], 40); topped(p, r, '#4fc23a', '#8ae65a', '#2f8f2a'); },
  [T.DIRT](p, r) { speckle(p, r, '#8a5a2b', ['#6f4520', '#a06a35', '#6f4520'], 44); p.rect(3, 9, 3, 2, '#a8a094'); p.set(11, 4, '#a8a094'); p.set(12, 4, '#a8a094'); },
  [T.STONE](p, r) {
    speckle(p, r, '#8d8f98', ['#7c7e88', '#a2a4ad'], 30);
    p.rect(0, 7, 16, 1, '#5f6170'); p.rect(0, 15, 16, 1, '#5f6170'); p.rect(7, 0, 1, 7, '#5f6170'); p.rect(3, 8, 1, 7, '#5f6170'); p.rect(12, 8, 1, 7, '#5f6170');
    p.rect(0, 0, 7, 1, '#b4b6c0'); p.rect(8, 0, 8, 1, '#b4b6c0'); p.rect(4, 8, 8, 1, '#b4b6c0'); p.set(2, 4, '#5f6170'); p.set(10, 12, '#5f6170');
  },
  [T.HAY](p, r) {
    p.rect(0, 0, 16, 16, '#e0a12b');
    for (let x = 0; x < 16; x++) { const c = ['#b97a16', '#f5c555', '#e0a12b', '#cf8f20'][Math.floor(r() * 4)]; p.rect(x, 0, 1, 16, c); }
    p.rect(0, 0, 16, 1, '#f5d070'); p.rect(0, 7, 16, 1, '#a86a10'); p.rect(0, 15, 16, 1, '#a86a10');
  },
  [T.CHEESE_T](p, r) { speckle(p, r, '#f2c230', ['#e6b422', '#ffd95a'], 20); p.ell(4, 9, 2, 1.5, '#c98f1a'); p.ell(12, 6, 1.5, 1.5, '#c98f1a'); p.ell(9, 13, 2, 1.5, '#c98f1a'); p.rect(0, 0, 16, 2, '#ffe680'); p.rect(0, 2, 16, 1, '#ffd24a'); },
  [T.CHEESE](p, r) { speckle(p, r, '#dda726', ['#c98f1a', '#eab93a'], 20); p.ell(5, 4, 2.5, 2, '#b07a12'); p.ell(12, 11, 2, 2, '#b07a12'); p.ell(3, 13, 1.5, 1, '#b07a12'); p.set(4, 3, '#8a5a08'); p.set(11, 10, '#8a5a08'); },
  [T.EGRASS](p, r) { speckle(p, r, '#0f5f6b', ['#0b4a58', '#157a84'], 34); topped(p, r, '#1fd6a0', '#9affdc', '#0fa07a'); p.line(2, 8, 4, 10, '#ffe84a'); p.line(4, 10, 3, 12, '#ffe84a'); p.line(11, 9, 13, 11, '#ffe84a'); },
  [T.EDIRT](p, r) { speckle(p, r, '#0f5f6b', ['#0b4a58', '#157a84'], 40); p.line(5, 3, 7, 6, '#1fd6a0'); p.line(7, 6, 6, 9, '#1fd6a0'); p.set(12, 12, '#1fd6a0'); },
  [T.ZAP](p, r) {
    p.rect(0, 0, 16, 16, '#101a3a'); p.rect(0, 0, 16, 3, '#ffe84a'); p.rect(0, 0, 16, 1, '#ffffff');
    for (let x = 0; x < 16; x += 4) { p.line(x, 3, x + 2, 7, '#ffe84a'); p.line(x + 2, 7, x + 1, 10, '#fff9c0'); p.line(x + 1, 10, x + 3, 14, '#ffe84a'); }
    p.rect(0, 15, 16, 1, '#060a1a');
  },
  [T.ICE](p, r) { speckle(p, r, '#5a5f8f', ['#4a4f7c', '#6c72a6', '#8a5fd0'], 34); p.rect(0, 0, 16, 5, '#9fe8ff'); p.rect(0, 0, 16, 1, '#ffffff'); p.rect(0, 5, 16, 1, '#5fb8e0'); p.line(3, 1, 6, 4, '#ffffff'); p.line(10, 1, 12, 3, '#e8faff'); for (let x = 1; x < 16; x += 5) p.rect(x, 6, 1, 1 + Math.floor(r() * 3), '#9fe8ff'); },
  [T.MSTONE](p, r) { speckle(p, r, '#5a5f8f', ['#4a4f7c', '#6c72a6', '#8a5fd0'], 40); p.rect(0, 7, 16, 1, '#3f4470'); p.rect(8, 0, 1, 7, '#3f4470'); p.rect(4, 8, 1, 8, '#3f4470'); p.set(12, 11, '#c08cff'); p.set(2, 3, '#c08cff'); },
  [T.MAGMA](p, r) {
    p.rect(0, 2, 16, 14, '#d93a12'); p.rect(0, 2, 16, 2, '#ffb02e'); p.rect(0, 1, 5, 1, '#ffe14d'); p.rect(9, 1, 4, 1, '#ffe14d');
    p.ell(4, 8, 2.5, 1.5, '#ff7a1c'); p.ell(11, 12, 3, 1.5, '#ff7a1c'); p.ell(12, 6, 1.5, 1, '#ffb02e'); p.set(4, 8, '#ffe14d'); p.set(11, 12, '#ffe14d'); p.rect(0, 14, 16, 2, '#8a1f08');
  },
  [T.DARK_T](p, r) { speckle(p, r, '#2a1b3d', ['#1f1430', '#3a2752'], 36); topped(p, r, '#5a3a8a', '#b04fd6', '#3a2460', 4); },
  [T.DARK](p, r) { speckle(p, r, '#2a1b3d', ['#1f1430', '#3a2752', '#1f1430'], 44); p.rect(2, 10, 4, 2, '#3a2752'); p.set(11, 5, '#b04fd6'); },
  [T.SPIKE](p) { for (let i = 0; i < 4; i++) { p.poly([[i * 4, 15], [i * 4 + 1.5, 5], [i * 4 + 3, 15]], '#c8ccd6'); p.line(i * 4 + 2, 6, i * 4 + 3, 15, '#7c8090'); p.set(i * 4 + 1, 5, '#ffffff'); } p.rect(0, 15, 16, 1, '#5a5f72'); },
  [T.CLOUD](p) { p.rect(0, 2, 16, 6, '#ffffff'); p.ell(4, 3, 4, 3, '#ffffff'); p.ell(11, 3, 5, 3, '#ffffff'); p.rect(0, 7, 16, 2, '#d8e8ff'); p.rect(1, 9, 14, 1, '#b8d0f2'); },
  [T.PLANK](p) { p.rect(0, 0, 16, 5, '#b9792a'); p.rect(0, 0, 16, 1, '#e0a14a'); p.rect(0, 4, 16, 1, '#7a4a12'); p.rect(7, 1, 1, 3, '#7a4a12'); p.set(2, 2, '#4a2a08'); p.set(13, 2, '#4a2a08'); },
  [T.RUNE](p, r) {
    speckle(p, r, '#2f5a8a', ['#244a78', '#3a6ea0'], 30); p.rect(0, 0, 16, 1, '#9fe8ff'); p.rect(0, 0, 1, 16, '#5fb8e0'); p.rect(15, 0, 1, 16, '#16304f'); p.rect(0, 15, 16, 1, '#16304f');
    p.line(8, 3, 4, 8, '#9fe8ff'); p.line(4, 8, 8, 12, '#9fe8ff'); p.line(8, 12, 12, 8, '#9fe8ff'); p.line(12, 8, 8, 3, '#9fe8ff'); p.rect(7, 7, 2, 2, '#ffffff');
  },
  [T.METAL](p) { p.rect(0, 0, 16, 16, '#7c8aa5'); p.rect(0, 0, 16, 2, '#b8c4e6'); p.rect(0, 14, 16, 2, '#56627f'); p.rect(7, 2, 1, 12, '#56627f'); [[2, 4], [12, 4], [2, 11], [12, 11]].forEach(([x, y]) => p.set(x, y, '#3a4266')); },
  [T.COBBLE](p, r) {
    speckle(p, r, '#8a5a2b', ['#6f4520', '#a06a35'], 30); p.rect(0, 0, 16, 6, '#a8a094');
    [[0, 0, 5], [5, 0, 6], [11, 0, 5]].forEach(([x, y, w]) => { p.rect(x, y, w, 1, '#d0c8bc'); p.rect(x + w - 1, y, 1, 3, '#7c7468'); });
    [[0, 3, 3], [3, 3, 6], [9, 3, 7]].forEach(([x, y, w]) => { p.rect(x, y, w, 1, '#c4bcb0'); p.rect(x + w - 1, y, 1, 3, '#7c7468'); }); p.rect(0, 6, 16, 1, '#6a6258');
  },
  [T.CHEESE_P](p) { p.rect(0, 0, 16, 6, '#f2c230'); p.rect(0, 0, 16, 1, '#ffe680'); p.rect(0, 5, 16, 1, '#b07a12'); p.ell(4, 3, 1.5, 1, '#c98f1a'); p.ell(11, 2, 1.5, 1, '#c98f1a'); },
  [T.HUB_T](p, r) { p.rect(0, 0, 16, 16, '#f2e8ff'); p.rect(0, 0, 16, 5, '#ffffff'); for (let x = 0; x < 16; x += 4) p.ell(x + 2, 1, 2.5, 2, '#ffffff'); p.rect(0, 6, 16, 1, '#e0c8ff'); [[3, 9], [11, 12], [7, 4]].forEach(([x, y]) => p.set(x, y, '#ffb0e8')); p.set(13, 8, '#9fe8ff'); },
  [T.HUB](p, r) { speckle(p, r, '#e6d4ff', ['#d8c0ff', '#f2e8ff', '#ffc8ee'], 26); },
};

export function makeTileset(scene) {
  canvasTex(scene, 'tiles', TILE * TILE_COUNT, TILE, (ctx) => {
    for (let i = 1; i < TILE_COUNT; i++) {
      const p = new PX(16, 16);
      PAINT[i](p, rng(i * 7919 + 13));
      p.blit(ctx, i * TILE, 0);
    }
  });
}

// ---------- Backdrops ----------
function bands(ctx, w, h, cols, y0 = 0, y1 = h) {
  const bh = Math.ceil((y1 - y0) / cols.length);
  cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, y0 + i * bh, w, bh + 1); });
}
/** A wavy horizon that repeats cleanly every w pixels. */
function ridge(ctx, w, h, base, amp, col, seed, step = 2, cap) {
  const r = rng(seed);
  const ph = [r() * 6.28, r() * 6.28, r() * 6.28];
  const k = [1 + Math.floor(r() * 2), 3 + Math.floor(r() * 2), 6 + Math.floor(r() * 3)];
  for (let x = 0; x < w; x += step) {
    let v = 0;
    for (let i = 0; i < 3; i++) v += Math.sin((x / w) * 6.2832 * k[i] + ph[i]) / (i + 1);
    const y = Math.round((base - v * amp) / step) * step;
    ctx.fillStyle = col; ctx.fillRect(x, y, step, h - y);
    if (cap) { ctx.fillStyle = cap; ctx.fillRect(x, y, step, Math.max(step, Math.round((base + amp * 0.2 - y) * 0.35))); }
  }
}
function stars(ctx, w, h, n, seed, cols = ['#ffffff', '#ffe98a', '#bfe0ff']) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) { ctx.fillStyle = cols[Math.floor(r() * cols.length)]; const s = r() < 0.15 ? 2 : 1; ctx.fillRect(Math.floor(r() * w), Math.floor(r() * h), s, s); }
}
function cloudBlobs(ctx, w, n, seed, col, yMin, yMax) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * w), y = yMin + Math.floor(r() * (yMax - yMin)), cw = 20 + Math.floor(r() * 30);
    ctx.fillStyle = col;
    for (const dx of [0, w, -w]) { ctx.fillRect(x + dx, y, cw, 6); ctx.fillRect(x + dx + 4, y - 4, cw - 10, 4); ctx.fillRect(x + dx + 8, y - 7, cw - 22, 3); }
  }
}

export const BG = {
  village: { sky: ['#4aa6ff', '#5fb7ff', '#7cc8ff', '#9fdcff', '#c4ecff', '#e2f6ff'], layers: [
    { f: 0.08, draw: (c, w, h) => cloudBlobs(c, w, 7, 5, '#ffffff', 22, 80) },
    { f: 0.2, draw: (c, w, h) => ridge(c, w, h, 128, 26, '#7fa3c9', 11, 2, '#f2f8ff') },
    { f: 0.4, draw: (c, w, h) => ridge(c, w, h, 162, 14, '#5fa85a', 12) },
    { f: 0.65, draw: (c, w, h) => { ridge(c, w, h, 188, 9, '#3f8f3f', 13); const r = rng(4); for (let i = 0; i < 9; i++) { const x = Math.floor(r() * w), y = 176 + Math.floor(r() * 8); c.fillStyle = '#2a6a2e'; c.fillRect(x, y, 10, 12); c.fillRect(x + 2, y - 5, 6, 5); c.fillStyle = '#5a3a1a'; c.fillRect(x + 4, y + 12, 2, 6); } } },
  ] },
  canyon: { sky: ['#0f1a8c', '#0f1a8c', '#14219c', '#1a2bb0', '#2238c4', '#2a44d6'], layers: [
    { f: 0.03, draw: (c, w, h) => { c.fillStyle = '#ffe14d'; c.fillRect(40, 24, 28, 28); c.fillRect(34, 30, 40, 16); c.fillRect(46, 18, 16, 40); c.fillStyle = '#fff3a0'; c.fillRect(46, 30, 16, 16); [[22, 36], [84, 36], [52, 6], [52, 66], [30, 16], [78, 16], [30, 58], [78, 58]].forEach(([x, y]) => { c.fillStyle = '#ffe14d'; c.fillRect(x, y, 4, 4); }); } },
    { f: 0.2, draw: (c, w, h) => { ridge(c, w, h, 120, 30, '#c9651f', 21, 8); c.fillStyle = '#e88a3a'; for (let x = 0; x < w; x += 24) c.fillRect(x, 150, 16, 2); } },
    { f: 0.45, draw: (c, w, h) => { ridge(c, w, h, 168, 22, '#8a3f12', 22, 8); c.fillStyle = '#6a2e0a'; for (let x = 6; x < w; x += 30) c.fillRect(x, 196, 20, 2); } },
  ] },
  plains: { sky: ['#2be0d6', '#22c4dc', '#1fa8d6', '#1b8fd0', '#1f7ac8', '#2be0d6', '#1fa8d6', '#1b8fd0'], layers: [
    { f: 0.1, draw: (c, w, h) => { const r = rng(31); c.fillStyle = '#fff9c0'; for (let i = 0; i < 5; i++) { let x = Math.floor(r() * w), y = 10 + Math.floor(r() * 40); for (let s = 0; s < 5; s++) { c.fillRect(x, y, 2, 8); x += s % 2 ? -6 : 8; y += 8; c.fillRect(Math.min(x, x + (s % 2 ? 6 : -8)), y, 8, 2); } } } },
    { f: 0.25, draw: (c, w, h) => ridge(c, w, h, 150, 18, '#0f6f8f', 32, 4) },
    { f: 0.5, draw: (c, w, h) => { ridge(c, w, h, 182, 10, '#0b5560', 33, 4); c.fillStyle = '#1fd6a0'; for (let x = 0; x < w; x += 12) c.fillRect(x, 200 + ((x / 12) % 2) * 4, 6, 2); } },
  ] },
  mountain: { sky: ['#0a1038', '#0d1440', '#121b52', '#18246a', '#203080', '#2a3e98'], layers: [
    { f: 0.02, draw: (c, w, h) => stars(c, w, 120, 70, 41) },
    { f: 0.18, draw: (c, w, h) => ridge(c, w, h, 110, 44, '#5f79b5', 42, 2, '#ffffff') },
    { f: 0.4, draw: (c, w, h) => ridge(c, w, h, 160, 30, '#33457f', 43, 2, '#cfe0ff') },
  ] },
  mischief: { sky: ['#12071f', '#1a0b2e', '#260f40', '#341250', '#4a1257', '#6a1a5a'], layers: [
    { f: 0.02, draw: (c, w, h) => { stars(c, w, 90, 40, 51, ['#e8b0ff', '#ffffff']); c.fillStyle = '#f2e8ff'; c.fillRect(300, 20, 22, 22); c.fillRect(296, 24, 30, 14); c.fillRect(304, 16, 14, 30); c.fillStyle = '#12071f'; c.fillRect(308, 16, 18, 22); } },
    { f: 0.18, draw: (c, w, h) => { ridge(c, w, h, 130, 26, '#2a0f3a', 52, 4); c.fillStyle = '#2a0f3a'; c.beginPath(); c.moveTo(150, 216); c.lineTo(196, 70); c.lineTo(216, 70); c.lineTo(262, 216); c.fill(); c.fillStyle = '#e62ad9'; c.fillRect(196, 68, 20, 4); c.fillRect(202, 72, 4, 30); c.fillRect(210, 72, 2, 18); c.fillStyle = '#ffb0f8'; c.fillRect(200, 66, 12, 2); } },
    { f: 0.45, draw: (c, w, h) => { ridge(c, w, h, 176, 20, '#150821', 53, 4); const r = rng(54); c.fillStyle = '#150821'; for (let i = 0; i < 10; i++) { const x = Math.floor(r() * w), hh = 20 + Math.floor(r() * 40); c.fillRect(x, 190 - hh, 4, hh); c.fillRect(x + 1, 186 - hh, 2, 4); } } },
  ] },
  room: { sky: ['#5a3a22', '#5a3a22', '#5f3e25', '#644228', '#69462b', '#6e4a2e'], layers: [
    { f: 0, draw: (c, w, h) => {
      c.fillStyle = '#4a2f1a'; for (let x = 0; x < w; x += 24) c.fillRect(x, 0, 1, h);
      c.fillStyle = '#3a2412'; c.fillRect(0, 150, w, 3);
      // window
      c.fillStyle = '#3a2412'; c.fillRect(250, 60, 56, 50); c.fillStyle = '#7cc8ff'; c.fillRect(254, 64, 48, 42); c.fillStyle = '#c4ecff'; c.fillRect(254, 64, 48, 12);
      c.fillStyle = '#3a2412'; c.fillRect(277, 64, 2, 42); c.fillRect(254, 84, 48, 2);
      // bookshelf
      c.fillStyle = '#3a2412'; c.fillRect(60, 70, 64, 80); c.fillStyle = '#7a5a3a'; c.fillRect(63, 73, 58, 22); c.fillRect(63, 98, 58, 22); c.fillRect(63, 123, 58, 24);
      const cols = ['#b5442a', '#2f5fe0', '#3fcf4a', '#f2c230', '#8a3fe0'];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { c.fillStyle = cols[(i + r * 2) % 5]; c.fillRect(65 + i * 6, 77 + r * 25, 5, 18); }
      // table under the diary
      c.fillStyle = '#3a2412'; c.fillRect(176, 160, 48, 4); c.fillRect(180, 164, 4, 16); c.fillRect(216, 164, 4, 16);
    } },
  ] },
  magic: { sky: ['#2a1a6b', '#3f2590', '#5a34b8', '#7a4fe0', '#a468f0', '#d07ee8', '#f29ad8', '#ffc0e0'], layers: [
    { f: 0.03, draw: (c, w, h) => { stars(c, w, 150, 110, 61, ['#ffffff', '#ffe98a', '#ffb0e8', '#9fe8ff']); const rb = ['#ff6a6a', '#ffb04d', '#ffe86a', '#7fe08a', '#6aa8ff', '#b88aff']; rb.forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(192, 230, 170 - i * 3, Math.PI, 0); c.stroke(); }); } },
    { f: 0.2, draw: (c, w, h) => cloudBlobs(c, w, 9, 62, '#ffd8f2', 120, 170) },
    { f: 0.45, draw: (c, w, h) => { cloudBlobs(c, w, 10, 63, '#ffffff', 170, 206); c.fillStyle = '#ffffff'; c.fillRect(0, 204, w, 12); } },
  ] },
};

export function makeBackdrops(scene) {
  const W = 384, H = 216;
  for (const [key, spec] of Object.entries(BG)) {
    canvasTex(scene, 'bg_' + key + '_sky', W, H, (ctx) => bands(ctx, W, H, spec.sky));
    spec.layers.forEach((l, i) => canvasTex(scene, 'bg_' + key + '_' + i, W, H, (ctx) => l.draw(ctx, W, H)));
  }
}
export { shade, mix };
