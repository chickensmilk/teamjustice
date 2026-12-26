// Ground tiles (16x16) and scrolling backdrops.
import { PX, rng, shade, mix, canvasTex } from './px.js';

export const TILE = 16;
// Tile ids. 0 is empty.
export const T = {
  EMPTY: 0, GRASS: 1, DIRT: 2, STONE: 3, HAY: 4, CHEESE_T: 5, CHEESE: 6, EGRASS: 7, EDIRT: 8, ZAP: 9, ICE: 10, MSTONE: 11,
  MAGMA: 12, DARK_T: 13, DARK: 14, SPIKE: 15, CLOUD: 16, PLANK: 17, RUNE: 18, METAL: 19, COBBLE: 20, CHEESE_P: 21, HUB_T: 22, HUB: 23,
  SHIP_T: 24, SHIP: 25, LASER: 26, GLASS: 27, MOSS_T: 28, MOSS: 29, BARK: 30, LEAF: 31, SAND_T: 32, SAND: 33, JUNGLE_T: 34, JUNGLE: 35,
  WATER: 36, NIGHT_T: 37, NIGHT: 38, PAD: 39, MOONP: 40,
};
export const TILE_COUNT = 41;
export const SOLID = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 18, 19, 20, 22, 23, 24, 25, 26, 28, 29, 30, 32, 33, 34, 35, 37, 38, 39];
export const ONEWAY = [16, 17, 21, 27, 31, 40];
export const THEMES = {
  grass: { top: T.GRASS, fill: T.DIRT }, cheese: { top: T.CHEESE_T, fill: T.CHEESE }, egrass: { top: T.EGRASS, fill: T.EDIRT },
  ice: { top: T.ICE, fill: T.MSTONE }, dark: { top: T.DARK_T, fill: T.DARK }, hub: { top: T.HUB_T, fill: T.HUB },
  stone: { top: T.STONE, fill: T.STONE }, hay: { top: T.HAY, fill: T.HAY }, metal: { top: T.METAL, fill: T.DIRT }, cobble: { top: T.COBBLE, fill: T.DIRT },
  ship: { top: T.SHIP_T, fill: T.SHIP }, moss: { top: T.MOSS_T, fill: T.MOSS }, bark: { top: T.BARK, fill: T.BARK }, sand: { top: T.SAND_T, fill: T.SAND },
  jungle: { top: T.JUNGLE_T, fill: T.JUNGLE }, night: { top: T.NIGHT_T, fill: T.NIGHT }, pad: { top: T.PAD, fill: T.SHIP },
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
  // ---- galaxy stages
  [T.SHIP_T](p) {
    p.rect(0, 0, 16, 16, '#8fa0b8'); p.rect(0, 0, 16, 1, '#d8fbff'); p.rect(0, 1, 16, 1, '#3fd6f0'); p.rect(0, 2, 16, 1, '#1a8aa8'); p.rect(0, 3, 16, 1, '#c4d0e2');
    p.rect(7, 4, 1, 12, '#6a7a94'); p.rect(8, 4, 1, 12, '#a8b6ca'); p.rect(0, 15, 16, 1, '#5f6e88'); p.rect(0, 9, 16, 1, '#7c8ca6');
    [[2, 6], [13, 6], [2, 12], [13, 12]].forEach(([x, y]) => { p.set(x, y, '#56627f'); p.set(x, y - 1, '#c4d0e2'); });
    p.set(3, 1, '#d8fbff'); p.set(11, 1, '#d8fbff');
  },
  [T.SHIP](p, r) {
    speckle(p, r, '#56627f', ['#505c78', '#5c6886'], 24);
    p.rect(0, 0, 16, 1, '#6e7c9c'); p.rect(0, 15, 16, 1, '#3a4460'); p.rect(0, 0, 1, 16, '#6e7c9c'); p.rect(15, 0, 1, 16, '#3a4460');
    p.rect(1, 7, 14, 1, '#3a4460'); p.rect(1, 8, 14, 1, '#66748f'); p.rect(9, 9, 1, 6, '#3a4460'); p.rect(5, 1, 1, 6, '#3a4460');
    [[2, 2], [13, 2], [2, 13], [13, 13], [7, 4], [11, 11]].forEach(([x, y]) => { p.set(x, y, '#9aa8c4'); p.set(x, y + 1, '#3a4460'); });
  },
  [T.LASER](p) { // top/bottom symmetric: it is used on floors and ceilings
    p.rect(0, 0, 16, 16, '#1a0f24');
    for (let x = 0; x < 16; x++) for (let y = 0; y < 8; y++) {
      let c = null; const v = x % 4 === 1;
      if (y === 0) c = '#ffd8e6'; else if (y === 1) c = '#ff5a8a'; else if (y === 2) c = '#8a1f4a';
      else if (v && y === 5) c = '#ffffff'; else if (v || y === 5) c = '#ff3b6a';
      else if (x % 4 === 0 || x % 4 === 2 || y === 4 || y === 6) c = '#4a1436';
      if (c) { p.set(x, y, c); p.set(x, 15 - y, c); }
    }
  },
  [T.GLASS](p) { p.rect(0, 0, 16, 5, '#5fd8f0'); p.rect(0, 0, 16, 1, '#e8fcff'); p.rect(0, 4, 16, 1, '#1f8ab0'); p.rect(0, 3, 16, 1, '#3fb8d8'); p.line(2, 3, 4, 1, '#c8f6ff'); p.line(9, 3, 11, 1, '#c8f6ff'); p.set(6, 2, '#c8f6ff'); p.set(14, 2, '#c8f6ff'); p.set(0, 4, '#e8fcff'); p.set(15, 4, '#e8fcff'); },
  [T.MOSS_T](p, r) {
    speckle(p, r, '#3a2a22', ['#2e2019', '#4a362a'], 36); topped(p, r, '#2f9a4a', '#6fd86a', '#1c6a36', 6);
    [[2, 2, '#ff8ad0'], [9, 3, '#ffe14d'], [13, 1, '#ff8ad0'], [6, 1, '#ffe14d']].forEach(([x, y, c]) => p.set(x, y, c));
    p.set(4, 4, '#1c6a36'); p.set(11, 4, '#1c6a36'); p.set(7, 9, '#2f9a4a'); p.set(12, 10, '#2f9a4a');
  },
  [T.MOSS](p, r) {
    speckle(p, r, '#3a2a22', ['#2e2019', '#4a362a', '#2e2019'], 44);
    p.line(0, 4, 5, 6, '#6a4a32'); p.line(5, 6, 8, 11, '#6a4a32'); p.line(8, 11, 15, 12, '#6a4a32'); p.line(5, 6, 10, 4, '#5a3e2a'); p.set(13, 6, '#57483e'); p.set(3, 12, '#57483e');
  },
  [T.BARK](p, r) {
    for (let x = 0; x < 16; x++) p.rect(x, 0, 1, 16, ['#7e502c', '#8a5a34', '#96643c', '#8a5a34'][Math.floor(r() * 4)]);
    [2, 7, 13].forEach((x0, i) => { for (let y = 0; y < 16; y++) p.set(x0 + Math.round(Math.sin((y / 16) * 6.2832 + i * 2) * 0.7), y, '#5a3618'); });
    [4, 10].forEach((x0, i) => { for (let y = 0; y < 16; y++) if ((y + i * 5) % 8 < 5) p.set(x0, y, '#a8744a'); });
    p.ell(10, 8, 2.6, 2, '#5a3618'); p.ell(10, 8, 1.5, 1, '#a8744a'); p.set(10, 8, '#5a3618');
  },
  [T.LEAF](p) {
    p.rect(0, 1, 16, 3, '#3fae4a'); p.rect(0, 3, 16, 2, '#7a4e2c'); p.rect(0, 3, 16, 1, '#9c6c42');
    [[1, 3], [6, 4], [12, 3]].forEach(([x, w]) => { p.rect(x, 0, w, 1, '#7fe06a'); p.rect(x, 1, w, 1, '#5fd06a'); });
    [0, 5, 10, 11, 15].forEach((x) => p.set(x, 1, '#2a8a3a'));
    [[2, 3], [3, 3], [8, 3], [13, 3], [14, 3], [2, 5], [7, 5], [8, 5], [13, 5]].forEach(([x, y]) => p.set(x, y, y === 5 ? '#2a8a3a' : '#3fae4a'));
    p.set(4, 2, '#ff8ad0');
  },
  [T.SAND_T](p, r) {
    speckle(p, r, '#ecd28e', ['#dcc07a', '#f6e0a4'], 30); p.rect(0, 0, 16, 3, '#f8e8b4'); p.rect(0, 0, 16, 1, '#fffbe0');
    for (let x = 0; x < 16; x++) if (r() < 0.5) p.set(x, 3, '#f8e8b4');
    [[3, 1], [10, 2], [14, 5], [6, 8]].forEach(([x, y]) => p.set(x, y, '#ffffff'));
  },
  [T.SAND](p, r) {
    speckle(p, r, '#e6cc88', ['#d4b870', '#f0dca0'], 40);
    p.ell(10.5, 9, 2.5, 2, '#ffd0d8'); p.rect(9, 8, 1, 3, '#f4a0b4'); p.rect(11, 8, 1, 3, '#f4a0b4'); p.set(10, 7, '#ffffff'); p.rect(9, 11, 4, 1, '#c8a860');
    p.rect(3, 4, 2, 1, '#a8a094'); p.set(3, 3, '#c8c0b4'); p.set(13, 14, '#a8a094');
  },
  [T.JUNGLE_T](p, r) {
    speckle(p, r, '#5a2a1e', ['#48201a', '#6e3626'], 36);
    for (let x = 0; x < 16; x++) { const d = 4 + (x % 3 === 0 ? 2 : 0) + (r() < 0.4 ? 1 : 0); p.rect(x, 0, 1, d, x % 2 ? '#1fae8a' : '#18987a'); p.set(x, d, '#0f6a56'); p.set(x, 0, '#7ff0cc'); if (x % 3 === 1) p.set(x, 1, '#7ff0cc'); }
  },
  [T.JUNGLE](p, r) { speckle(p, r, '#5a2a1e', ['#48201a', '#6e3626', '#48201a'], 44); p.rect(4, 10, 3, 2, '#7a4636'); p.set(4, 10, '#96604c'); p.set(12, 4, '#7a4636'); p.line(9, 0, 11, 3, '#1c7a66'); p.set(11, 4, '#1c7a66'); },
  [T.WATER](p) {
    p.rect(0, 2, 16, 14, '#1f5fc8'); p.rect(0, 2, 16, 2, '#4fa0f0'); p.rect(0, 1, 5, 1, '#ffffff'); p.rect(9, 1, 4, 1, '#ffffff'); p.set(5, 2, '#ffffff'); p.set(13, 2, '#ffffff'); p.set(8, 2, '#d0ecff');
    p.rect(2, 7, 4, 1, '#4fa0f0'); p.rect(10, 10, 4, 1, '#4fa0f0'); p.rect(5, 12, 3, 1, '#3a80e0'); p.set(12, 6, '#8fc8ff'); p.rect(0, 14, 16, 2, '#123a8a');
  },
  [T.NIGHT_T](p, r) {
    speckle(p, r, '#141c3a', ['#0e1430', '#1e2850'], 36); topped(p, r, '#4a48b8', '#9a98ff', '#2a2870', 4);
    [[3, 2, '#b8fff0'], [11, 1, '#ffe98a'], [7, 8, '#b8fff0']].forEach(([x, y, c]) => p.set(x, y, c));
  },
  [T.NIGHT](p, r) { speckle(p, r, '#141c3a', ['#0e1430', '#1e2850', '#0e1430'], 44); p.rect(3, 5, 3, 2, '#2a3668'); p.set(3, 5, '#3c4a84'); p.rect(11, 11, 2, 2, '#2a3668'); p.set(13, 3, '#5a58c8'); },
  [T.PAD](p) {
    p.rect(0, 0, 16, 16, '#c8ccd6'); p.rect(0, 5, 16, 1, '#f4f6fc'); p.rect(0, 15, 16, 1, '#8a8f9e'); p.rect(7, 6, 1, 9, '#9aa0b0'); p.rect(8, 6, 1, 9, '#e2e5ee');
    for (let y = 0; y < 4; y++) for (let x = 0; x < 16; x++) p.set(x, y, (x + y) % 8 < 4 ? '#ffd23f' : '#23263a');
    p.rect(0, 4, 16, 1, '#5a5f72'); [[2, 8], [13, 8], [2, 12], [13, 12]].forEach(([x, y]) => p.set(x, y, '#6a6f82'));
  },
  [T.MOONP](p) {
    p.rect(0, 0, 16, 1, '#ffffff'); p.rect(0, 1, 16, 2, '#dcecff'); p.rect(0, 3, 16, 1, '#a8c8ff');
    for (let x = 0; x < 16; x += 2) p.set(x, 4, '#7fa8f0');
    p.set(3, 1, '#ffffff'); p.set(4, 1, '#ffffff'); p.set(11, 2, '#ffffff'); p.set(7, 2, '#c4dcff'); p.set(14, 1, '#ffffff');
  },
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

// fillRect-only shapes, so backdrops stay crisp
function disc(ctx, cx, cy, r, col) {
  ctx.fillStyle = col;
  for (let y = -r; y <= r; y++) { const hw = Math.floor(Math.sqrt(r * r - y * y)); ctx.fillRect(cx - hw, cy + y, hw * 2 + 1, 1); }
}
function oval(ctx, cx, cy, rx, ry, col, top = -ry, bot = ry) {
  ctx.fillStyle = col;
  for (let y = top; y <= bot; y++) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2))); if (hw > 0) ctx.fillRect(cx - hw, cy + y, hw * 2, 1); }
}
function tri(ctx, x, top, hw, hgt, col) {
  ctx.fillStyle = col;
  for (let i = 0; i < hgt; i++) { const k = Math.max(1, Math.round((hw * (i + 1)) / hgt)); ctx.fillRect(x - k, top + i, k * 2, 1); }
}
/** Draw something three times so it carries on across the 384px seam. */
function wrap(w, fn) { fn(0); fn(w); fn(-w); }
function pine(ctx, x, base, hgt, col) {
  ctx.fillStyle = col; ctx.fillRect(x - 2, Math.round(base - hgt * 0.3), 4, Math.round(hgt * 0.3) + 2);
  for (let i = 0; i < 4; i++) tri(ctx, x, Math.round(base - hgt + i * hgt * 0.18), Math.round(hgt * (0.1 + i * 0.045)) + 3, Math.round(hgt * 0.34), col);
}
function palmSil(ctx, x, base, hgt, lean, col) {
  ctx.fillStyle = col;
  for (let i = 0; i <= hgt; i += 2) ctx.fillRect(x + Math.round(lean * (i / hgt) ** 2) - 2, base - i, i < 6 ? 6 : 4, 2);
  const tx = x + lean, ty = base - hgt;
  for (const [dx, up, dr] of [[-36, 10, 28], [-28, 17, 13], [-13, 19, 4], [13, 19, 4], [28, 17, 13], [36, 10, 28]]) {
    for (let i = 0; i <= 26; i++) {
      const t = i / 26, px = Math.round(tx + dx * t), py = Math.round(ty - up * Math.sin(t * 1.9) + dr * t * t);
      ctx.fillRect(px - 1, py, 3, 3); if (i % 2) ctx.fillRect(px, py + 2, 1, 3 + Math.round(4 * (1 - t)));
    }
  }
  ctx.fillRect(tx - 3, ty - 2, 7, 6);
}
function fernSil(ctx, x, base, s, col, tip) {
  for (let k = -2; k <= 2; k++) {
    for (let i = 0; i <= s; i += 2) {
      const t = i / s, px = Math.round(x + k * s * 0.5 * t), py = Math.round(base - s * t * (1 - Math.abs(k) * 0.2) + t * t * Math.abs(k) * s * 0.3);
      ctx.fillStyle = t > 0.7 ? tip : col; ctx.fillRect(px - 1, py, 3, 2);
    }
  }
}
function shroomSil(ctx, x, base, hgt, cw, col, cap, dot) {
  ctx.fillStyle = col; ctx.fillRect(x - (cw >> 3), base - hgt, cw >> 2, hgt);
  oval(ctx, x, base - hgt, cw >> 1, Math.round(cw / 3), cap, -Math.round(cw / 3), 0);
  ctx.fillStyle = dot; ctx.fillRect(x - (cw >> 2), base - hgt - (cw >> 2), Math.max(2, cw >> 3), Math.max(2, cw >> 4)); ctx.fillRect(x + (cw >> 3), base - hgt - (cw >> 3), Math.max(2, cw >> 4), 2);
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
  // ---- galaxy stages
  ship: { sky: ['#0b1a2c', '#0d2034', '#10263c', '#122c42', '#10263c', '#0d2034'], layers: [
    { f: 0.1, draw: (c, w, h) => { // far wall: panels, pipes, round windows
      for (let x = 0; x < w; x += 48) { c.fillStyle = '#081320'; c.fillRect(x, 0, 2, h); c.fillStyle = '#183a4e'; c.fillRect(x + 2, 0, 1, h); }
      c.fillStyle = '#1f4a5a'; c.fillRect(0, 20, w, 7); c.fillStyle = '#3a7a8a'; c.fillRect(0, 20, w, 1); c.fillStyle = '#0c2430'; c.fillRect(0, 26, w, 1);
      c.fillStyle = '#3a2a6a'; c.fillRect(0, 32, w, 3); c.fillStyle = '#5a4a9a'; c.fillRect(0, 32, w, 1);
      for (let x = 24; x < w; x += 96) { c.fillStyle = '#2f6a7a'; c.fillRect(x - 3, 18, 6, 11); c.fillStyle = '#5a4a9a'; c.fillRect(x + 45, 31, 4, 5); }
      const r = rng(91);
      for (let x = 48; x < w; x += 96) {
        disc(c, x, 86, 21, '#2f6a7a'); disc(c, x, 86, 19, '#16344a'); disc(c, x, 86, 16, '#04060f');
        for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = r() * 14; c.fillStyle = i % 3 ? '#ffffff' : '#ffe98a'; c.fillRect(Math.round(x + Math.cos(a) * d), Math.round(86 + Math.sin(a) * d), 1, 1); }
        c.fillStyle = '#6fc8d8'; c.fillRect(x - 10, 66, 12, 1); c.fillRect(x - 15, 69, 3, 1);
        c.fillStyle = '#5aa0b0'; [[-14, -14], [13, -14], [-14, 13], [13, 13]].forEach(([dx, dy]) => c.fillRect(x + dx, 86 + dy, 2, 2));
      }
      for (let x = 6; x < w; x += 24) { c.fillStyle = '#1fd6c0'; c.fillRect(x, 128, 12, 2); c.fillStyle = '#0f6a6a'; c.fillRect(x, 130, 12, 1); }
      c.fillStyle = '#081320'; c.fillRect(0, 140, w, 2); c.fillStyle = '#183a4e'; c.fillRect(0, 142, w, 1);
    } },
    { f: 0.4, draw: (c, w, h) => { // nearer pillars and consoles
      for (let x = 20; x < w; x += 128) {
        c.fillStyle = '#07101c'; c.fillRect(x, 0, 18, h); c.fillRect(x - 4, 0, 26, 8); c.fillStyle = '#16304a'; c.fillRect(x, 8, 2, h); c.fillRect(x - 4, 8, 26, 1);
        for (let y = 30; y < 150; y += 40) { c.fillStyle = '#1fd6c0'; c.fillRect(x + 7, y, 4, 6); c.fillStyle = '#b8fff0'; c.fillRect(x + 8, y + 1, 2, 2); }
        const cx = x + 62;
        c.fillStyle = '#07101c'; c.fillRect(cx, 152, 44, 64); c.fillRect(cx + 4, 145, 36, 7); c.fillStyle = '#16304a'; c.fillRect(cx, 152, 44, 1); c.fillRect(cx + 4, 145, 36, 1);
        c.fillStyle = '#0f6a6a'; c.fillRect(cx + 8, 147, 20, 4); c.fillStyle = '#1fd6c0'; c.fillRect(cx + 9, 148, 8, 1); c.fillRect(cx + 9, 150, 13, 1);
        c.fillStyle = '#ff5a5a'; c.fillRect(cx + 31, 148, 2, 2); c.fillStyle = '#ffe14d'; c.fillRect(cx + 35, 148, 2, 2);
      }
    } },
  ] },
  space: { sky: ['#03040e', '#04061a', '#050824', '#06092c', '#050824', '#04061a'], layers: [
    { f: 0.02, draw: (c, w, h) => { // soft purple nebula and faint stars
      const r = rng(95), cl = [[90, 70], [250, 130], [340, 40]];
      for (let i = 0; i < 54; i++) {
        const [cx, cy] = cl[i % 3], x = Math.round(cx + (r() - 0.5) * 130), y = Math.round(cy + (r() - 0.5) * 80), rad = 10 + Math.floor(r() * 20), col = r() < 0.3 ? 'rgba(200,80,190,0.035)' : 'rgba(110,60,200,0.04)';
        for (const dx of [0, w, -w]) for (const dy of [0, h, -h]) for (const k of [1, 0.8, 0.6, 0.4]) disc(c, x + dx, y + dy, Math.round(rad * k), col);
      }
      stars(c, w, h, 90, 96, ['#5a6a9a', '#8a8ac0', '#6a5a9a']);
    } },
    { f: 0.06, draw: (c, w, h) => {
      stars(c, w, h, 60, 97);
      const r = rng(98);
      for (let i = 0; i < 6; i++) { const x = 6 + Math.floor(r() * (w - 12)), y = 6 + Math.floor(r() * (h - 12)); c.fillStyle = '#bfe0ff'; c.fillRect(x - 2, y, 5, 1); c.fillRect(x, y - 2, 1, 5); c.fillStyle = '#ffffff'; c.fillRect(x, y, 1, 1); }
    } },
  ] },
  // inside the heroes' star cruiser: one long window wall looking out at space
  tjship: { sky: ['#03040e', '#04061a', '#050824', '#06092c', '#050824', '#04061a'], layers: [
    { f: 0.02, draw: (c, w, h) => stars(c, w, h, 130, 211) },
    { f: 0.5, draw: (c, w, h) => { // window frames
      for (let x = 0; x < w; x += 96) { c.fillStyle = '#23272f'; c.fillRect(x, 0, 7, h); c.fillStyle = '#4a515e'; c.fillRect(x, 0, 1, h); c.fillStyle = '#3f7f8a'; c.fillRect(x + 3, 0, 1, h); }
    } },
  ] },
  forest: { sky: ['#6fe0cc', '#84ead6', '#9af2de', '#b0f6e6', '#c8faee', '#defcf4'], layers: [
    { f: 0.12, draw: (c, w, h) => { // far giant mushrooms and round trees
      ridge(c, w, h, 160, 7, '#86dcc8', 71, 2);
      [[40, 86, 64], [150, 58, 44], [246, 100, 76], [336, 70, 52]].forEach(([x, hgt, cw]) => wrap(w, (dx) => shroomSil(c, x + dx, 162, hgt, cw, '#86dcc8', '#74d0bc', '#a8f0de')));
      [[98, 22], [198, 17], [294, 24]].forEach(([x, rad]) => wrap(w, (dx) => { c.fillStyle = '#86dcc8'; c.fillRect(x + dx - 2, 150 - rad, 4, rad + 14); disc(c, x + dx, 146 - rad, rad, '#7cd6c2'); disc(c, x + dx - (rad >> 1), 150 - rad, rad >> 1, '#86dcc8'); }));
    } },
    { f: 0.32, draw: (c, w, h) => {
      ridge(c, w, h, 178, 7, '#3fae94', 72, 2);
      [[20, 30, 15], [128, 38, 19], [222, 28, 14], [318, 36, 18]].forEach(([x, hgt, rad]) => wrap(w, (dx) => { c.fillStyle = '#3fae94'; c.fillRect(x + dx - 2, 180 - hgt, 5, hgt); disc(c, x + dx, 178 - hgt - rad + 6, rad, '#3fae94'); disc(c, x + dx - 5, 174 - hgt - rad + 2, rad >> 1, '#52c0a4'); }));
      [[72, 34, 38], [176, 24, 28], [270, 40, 44], [364, 22, 26]].forEach(([x, hgt, cw]) => wrap(w, (dx) => shroomSil(c, x + dx, 182, hgt, cw, '#3fae94', '#339a84', '#8ae6cc')));
    } },
    { f: 0.58, draw: (c, w, h) => { // ferns up close
      ridge(c, w, h, 194, 5, '#1f7a62', 73, 2);
      const r = rng(74);
      for (let i = 0; i < 12; i++) { const x = i * 32 + Math.floor(r() * 18), s = 14 + Math.floor(r() * 12); wrap(w, (dx) => fernSil(c, x + dx, 196, s, '#1f7a62', '#3fae8a')); }
    } },
  ] },
  tree: { sky: ['#5a3418', '#623a1c', '#6a4020', '#6e4424', '#663c1e', '#5a3418'], layers: [
    { f: 0.08, draw: (c, w, h) => { // wood wall: grain, growth rings, sap veins, window knots
      const r = rng(111);
      for (let x0 = 6; x0 < w; x0 += 12) {
        const ph = r() * 6; c.fillStyle = r() < 0.6 ? '#4a2a12' : '#80522a';
        for (let y = 0; y < h; y += 2) if (r() > 0.12) c.fillRect(x0 + Math.round(Math.sin(y / 22 + ph) * 2), y, 1, 2);
      }
      [[96, 100, 40], [306, 62, 32]].forEach(([cx, cy, R]) => {
        oval(c, cx, cy, Math.round(R * 1.2) + 3, R + 3, '#623a1c');
        for (let rad = 8; rad <= R; rad += 8) { c.fillStyle = rad % 16 ? '#4a2a12' : '#80522a'; for (let a = 0; a < 6.283; a += 0.5 / rad) c.fillRect(Math.round(cx + Math.cos(a) * rad * 1.2), Math.round(cy + Math.sin(a) * rad), 1, 1); }
        disc(c, cx, cy, 2, '#3a2210');
      });
      [44, 196, 352].forEach((x0, i) => {
        let x = x0;
        for (let y = 0; y < 172; y += 4) {
          x = Math.max(x0 - 9, Math.min(x0 + 9, x + Math.round((r() - 0.5) * 5)));
          c.fillStyle = 'rgba(255,176,46,0.2)'; c.fillRect(x - 2, y, 6, 4); c.fillStyle = '#ffb02e'; c.fillRect(x, y, 2, 4); if (((y >> 2) + i) % 3 === 0) { c.fillStyle = '#ffe9a0'; c.fillRect(x, y, 1, 4); }
        }
        disc(c, x + 1, 173, 3, '#ffb02e'); c.fillStyle = '#ffe9a0'; c.fillRect(x, 171, 1, 2);
      });
      [[150, 64, 11, 15], [246, 126, 8, 10]].forEach(([cx, cy, rx, ry]) => {
        oval(c, cx, cy, rx + 3, ry + 3, '#3a2210'); oval(c, cx, cy, rx, ry, '#8fe8d0'); oval(c, cx, cy, rx, ry, '#c8faee', -ry, -(ry >> 1));
        oval(c, cx - 3, cy + ry, rx - 2, ry >> 1, '#3fae94', -(ry >> 1), -1); c.fillStyle = '#5a3418'; c.fillRect(cx - rx - 4, cy + ry + 2, rx * 2 + 8, 2);
      });
    } },
    { f: 0.3, draw: (c, w, h) => { // inner roots, shelf mushrooms and hanging vines
      [[70, 12], [262, 16]].forEach(([x, bw]) => {
        for (let y = 0; y < h; y += 2) { const k = y / h, wd = bw + Math.round(k * k * 26) + Math.round((1 - k) ** 3 * 18); c.fillStyle = '#482a12'; c.fillRect(x - wd, y, wd * 2, 2); c.fillStyle = '#5c381c'; c.fillRect(x - wd, y, 2, 2); c.fillStyle = '#3a2210'; c.fillRect(x + wd - 2, y, 2, 2); }
        oval(c, x + bw + 6, 96, 10, 5, '#e09a44', -5, 0); oval(c, x + bw + 6, 96, 10, 5, '#fff0c0', -5, -4); oval(c, x - bw - 7, 126, 8, 4, '#e09a44', -4, 0);
      });
      const r = rng(112);
      for (let i = 0; i < 9; i++) {
        const x = Math.floor(r() * w), len = 20 + Math.floor(r() * 56);
        c.fillStyle = '#4a6a24'; c.fillRect(x, 0, 1, len); c.fillStyle = '#74a83a'; for (let y = 6; y < len; y += 8) c.fillRect(x + (y % 16 ? -2 : 1), y, 2, 2);
      }
    } },
  ] },
  beach: { sky: ['#d8508a', '#ea6680', '#f68070', '#ff9c66', '#ffb86a', '#ffd484'], layers: [
    { f: 0.02, draw: (c, w, h) => { // sun sinking into the sea
      disc(c, 192, 138, 36, 'rgba(255,240,170,0.22)'); disc(c, 192, 138, 28, '#ffe98a'); disc(c, 192, 138, 23, '#fff8d0');
      ['#7a4a9a', '#6a4296', '#5a3a8e', '#4a3284', '#3e2a78', '#34246a'].forEach((col, i) => { c.fillStyle = col; c.fillRect(0, 138 + i * 13, w, 14); });
      c.fillStyle = '#ffd484'; c.fillRect(0, 138, w, 1);
      const r = rng(121);
      for (let i = 0; i < 44; i++) { c.fillStyle = i % 3 ? '#9a6ab4' : '#c890c8'; c.fillRect(Math.floor(r() * w), 142 + Math.floor(r() * 56), 5 + Math.floor(r() * 9), 1); }
      for (let y = 140; y < 198; y += 3) { const hw = Math.round(27 - (y - 140) * 0.32), o = Math.round(r() * 8) - 4; c.fillStyle = y < 158 ? '#fff8d0' : '#ffc070'; c.fillRect(192 - hw + o, y, hw * 2 - Math.round(r() * 8), 1); }
    } },
    { f: 0.12, draw: (c, w, h) => { wrap(w, (dx) => { oval(c, 70 + dx, 139, 44, 11, '#8a3a72', -11, 0); oval(c, 312 + dx, 139, 62, 15, '#8a3a72', -15, 0); oval(c, 330 + dx, 139, 30, 22, '#8a3a72', -22, 0); }); } },
    { f: 0.45, draw: (c, w, h) => { // palm silhouettes
      ridge(c, w, h, 198, 4, '#3a1838', 123, 2);
      [[46, 92, 14], [176, 68, -10], [300, 106, 12]].forEach(([x, hgt, lean]) => wrap(w, (dx) => palmSil(c, x + dx, 200, hgt, lean, '#3a1838')));
    } },
  ] },
  jungle: { sky: ['#12382e', '#164236', '#1c4e3e', '#225a46', '#2a684e', '#327656'], layers: [
    { f: 0.1, draw: (c, w, h) => {
      for (const x of [60, 210, 330]) { c.fillStyle = 'rgba(200,255,190,0.06)'; for (let y = 0; y < 150; y += 2) c.fillRect(x + (y >> 2), y, 22, 2); }
      ridge(c, w, h, 118, 20, '#1c5a44', 81, 4);
      c.fillStyle = '#174c3a'; for (let x = 14; x < w; x += 46) c.fillRect(x + (x % 3) * 4, 112 + (x % 5) * 4, 5, 104);
    } },
    { f: 0.28, draw: (c, w, h) => { // trunks and hanging vines
      const r = rng(82), col = '#114636';
      [30, 196, 300].forEach((x) => { c.fillStyle = col; c.fillRect(x, 0, 12, h); c.fillRect(x - 14, 60, 14, 4); c.fillRect(x + 12, 92, 18, 4); c.fillStyle = '#185a44'; c.fillRect(x, 0, 2, h); });
      ridge(c, w, h, 162, 12, col, 83, 4);
      for (let i = 0; i < 9; i++) { const x = Math.floor(r() * w), rad = 16 + Math.floor(r() * 12); wrap(w, (dx) => oval(c, x + dx, 0, rad * 2, rad, col)); }
      for (let i = 0; i < 14; i++) {
        const x = Math.floor(r() * w), len = 30 + Math.floor(r() * 80);
        c.fillStyle = col; c.fillRect(x, 0, 2, len); c.fillStyle = '#1f6e50'; for (let y = 12; y < len; y += 10) c.fillRect(x + (y % 20 ? -2 : 2), y, 3, 2);
      }
    } },
    { f: 0.52, draw: (c, w, h) => { // big leaves up close
      const r = rng(84), col = '#08281e';
      ridge(c, w, h, 192, 5, col, 85, 2);
      for (let i = 0; i < 8; i++) {
        const x = 16 + i * 48 + Math.floor(r() * 16), hgt = 18 + Math.floor(r() * 22);
        wrap(w, (dx) => { c.fillStyle = col; c.fillRect(x + dx, 198 - hgt, 2, hgt); oval(c, x + dx + 9, 198 - hgt, 12, 5, col); oval(c, x + dx - 8, 204 - hgt, 10, 4, col); c.fillStyle = '#12402e'; c.fillRect(x + dx + 2, 198 - hgt, 14, 1); });
      }
      for (let i = 0; i < 5; i++) { const x = Math.floor(r() * w), rad = 10 + Math.floor(r() * 8); wrap(w, (dx) => oval(c, x + dx, 0, rad * 2, rad, col)); }
    } },
  ] },
  night: { sky: ['#050920', '#070d2a', '#0a1236', '#0e1842', '#121e4e', '#162458'], layers: [
    { f: 0.02, draw: (c, w, h) => { // stars and a big moon
      stars(c, w, 130, 90, 131);
      disc(c, 292, 50, 32, 'rgba(190,205,255,0.10)'); disc(c, 292, 50, 27, 'rgba(190,205,255,0.14)'); disc(c, 292, 50, 22, '#eef2ff');
      [[284, 44, 4], [301, 56, 5], [297, 37, 2], [282, 59, 3]].forEach(([x, y, r]) => disc(c, x, y, r, '#cfd6f2'));
    } },
    { f: 0.2, draw: (c, w, h) => {
      ridge(c, w, h, 170, 6, '#0a1030', 132, 2);
      const r = rng(133);
      for (let i = 0; i < 12; i++) { const x = i * 32 + Math.floor(r() * 16), hgt = 46 + Math.floor(r() * 46); wrap(w, (dx) => pine(c, x + dx, 174, hgt, '#0a1030')); }
    } },
    { f: 0.45, draw: (c, w, h) => { // black trees and fireflies
      ridge(c, w, h, 192, 5, '#03061a', 134, 2);
      const r = rng(135);
      for (let i = 0; i < 6; i++) { const x = i * 64 + Math.floor(r() * 30), hgt = 80 + Math.floor(r() * 60); wrap(w, (dx) => pine(c, x + dx, 198, hgt, '#03061a')); }
      for (let i = 0; i < 18; i++) {
        const x = 2 + Math.floor(r() * (w - 5)), y = 70 + Math.floor(r() * 100);
        c.fillStyle = 'rgba(232,255,138,0.22)'; c.fillRect(x - 1, y - 1, 3, 3); c.fillStyle = i % 4 ? '#e8ff8a' : '#ffffff'; c.fillRect(x, y, 1, 1);
      }
    } },
  ] },
  house: { sky: ['#7a5232', '#7e5636', '#825a3a', '#865e3c', '#8a6240', '#8e6644'], layers: [
    { f: 0, draw: (c, w, h) => { // plank walls, lanterns, a shelf and a window on the night
      const r = rng(141);
      for (let y = 0; y < h; y += 18) {
        c.fillStyle = '#5a3a20'; c.fillRect(0, y + 17, w, 1); for (let x = ((y / 18) % 2) * 48 + 28; x < w; x += 96) c.fillRect(x, y, 1, 17);
        c.fillStyle = '#9a7250'; c.fillRect(0, y, w, 1);
      }
      c.fillStyle = '#6e4a2c'; for (let i = 0; i < 70; i++) c.fillRect(Math.floor(r() * w), Math.floor(r() * h), 3 + Math.floor(r() * 6), 1);
      [0, 192].forEach((x) => { c.fillStyle = '#4a2e18'; c.fillRect(x, 0, 8, h); c.fillStyle = '#6a4424'; c.fillRect(x, 0, 2, h); });
      c.fillStyle = '#4a2e18'; c.fillRect(0, 0, w, 6); c.fillStyle = '#6a4424'; c.fillRect(0, 5, w, 1);
      // window
      c.fillStyle = '#3a2412'; c.fillRect(262, 52, 64, 54); c.fillStyle = '#0a1238'; c.fillRect(266, 56, 56, 46); c.fillStyle = '#121e50'; c.fillRect(266, 82, 56, 20);
      for (let i = 0; i < 16; i++) { c.fillStyle = i % 3 ? '#ffffff' : '#ffe98a'; c.fillRect(268 + Math.floor(r() * 52), 58 + Math.floor(r() * 24), 1, 1); }
      disc(c, 307, 68, 6, '#eef2ff'); disc(c, 310, 66, 5, '#0a1238');
      tri(c, 277, 82, 7, 20, '#03061a'); tri(c, 291, 88, 5, 14, '#03061a'); tri(c, 314, 90, 5, 12, '#03061a');
      c.fillStyle = '#3a2412'; c.fillRect(293, 56, 2, 46); c.fillRect(266, 78, 56, 2);
      c.fillStyle = '#c0503a'; c.fillRect(266, 56, 7, 34); c.fillRect(315, 56, 7, 34); c.fillStyle = '#8a3020'; c.fillRect(269, 56, 1, 34); c.fillRect(318, 56, 1, 34); c.fillRect(266, 88, 7, 2); c.fillRect(315, 88, 7, 2);
      c.fillStyle = '#6a4424'; c.fillRect(258, 106, 72, 4); c.fillStyle = '#4a2e18'; c.fillRect(258, 109, 72, 1);
      // shelf
      const cols = ['#b5442a', '#2f5fe0', '#3fcf4a', '#f2c230', '#8a3fe0'];
      for (let i = 0; i < 6; i++) { c.fillStyle = cols[(i * 2) % 5]; c.fillRect(46 + i * 6, 80 + (i % 3), 5, 16 - (i % 3)); c.fillStyle = '#ffffff'; c.fillRect(47 + i * 6, 84, 3, 1); }
      c.fillStyle = '#9fe8ff'; c.fillRect(92, 84, 10, 12); c.fillStyle = '#ffd23f'; c.fillRect(91, 82, 12, 2); c.fillStyle = '#ffffff'; c.fillRect(94, 86, 2, 6); c.fillStyle = '#ff8ad0'; c.fillRect(96, 91, 4, 4);
      c.fillStyle = '#b5442a'; c.fillRect(114, 88, 12, 8); c.fillStyle = '#8a3020'; c.fillRect(114, 94, 12, 2); c.fillStyle = '#3fae4a'; c.fillRect(119, 78, 3, 10); c.fillRect(113, 80, 6, 3); c.fillRect(122, 76, 6, 3); c.fillRect(116, 74, 3, 4);
      c.fillStyle = '#4a2e18'; c.fillRect(40, 96, 100, 4); c.fillRect(48, 100, 3, 8); c.fillRect(129, 100, 3, 8); c.fillStyle = '#6a4424'; c.fillRect(40, 96, 100, 1);
      // lanterns
      [168, 348].forEach((x) => {
        disc(c, x, 44, 30, 'rgba(255,214,120,0.10)'); disc(c, x, 44, 18, 'rgba(255,214,120,0.16)');
        c.fillStyle = '#3a2412'; c.fillRect(x, 6, 1, 28); c.fillRect(x - 5, 34, 11, 2); c.fillRect(x - 5, 52, 11, 2); c.fillRect(x - 5, 36, 1, 16); c.fillRect(x + 5, 36, 1, 16);
        c.fillStyle = '#ffd23f'; c.fillRect(x - 4, 36, 9, 16); c.fillStyle = '#fff7c8'; c.fillRect(x - 2, 40, 5, 8);
      });
      c.fillStyle = '#4a2e18'; c.fillRect(0, 172, w, 3);
    } },
  ] },
};

export function makeBackdrops(scene) {
  const W = 384, H = 216;
  for (const [key, spec] of Object.entries(BG)) {
    canvasTex(scene, 'bg_' + key + '_sky', W, H, (ctx) => bands(ctx, W, H, spec.sky));
    spec.layers.forEach((l, i) => canvasTex(scene, 'bg_' + key + '_' + i, W, H, (ctx) => l.draw(ctx, W, H), !!l.hd)); // hd: the layer draws its own fine detail
  }
}
export { shade, mix };
