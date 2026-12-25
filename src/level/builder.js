// Small helper for laying out long side-scrolling levels in code.
// Coordinates are in tiles. An entity's y is the row its feet stand on top of.
import { T, THEMES, SOLID } from '../gfx/tiles.js';

const TOP_TO_FILL = {}, FILL_TO_TOP = {};
for (const th of Object.values(THEMES)) if (th.top !== th.fill) { TOP_TO_FILL[th.top] = th.fill; }
for (const k of ['grass', 'cheese', 'egrass', 'ice', 'dark', 'hub', 'ship', 'moss', 'sand', 'jungle', 'night']) if (THEMES[k]) FILL_TO_TOP[THEMES[k].fill] = THEMES[k].top;

export class LevelBuilder {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.tiles = Array.from({ length: h }, () => new Array(w).fill(0));
    this.ents = []; this.zones = []; this.spawns = {}; this.pits = [];
  }
  set(x, y, t) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.tiles[y][x] = t; return this; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.tiles[y][x] : 0; }
  rect(x, y, w, h, t) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, t); return this; }
  /** Solid ground from column x0 up to (not including) x1, with its surface at row `top`, filled down to the bottom. */
  ground(x0, x1, top, theme = 'grass') {
    const th = THEMES[theme];
    for (let x = x0; x < x1; x++) { for (let y = top; y < this.h; y++) this.set(x, y, th.fill); this.set(x, top, th.top); }
    return this;
  }
  /** A bottomless pit: clears columns x0..x1 from row `top` down. Falling in costs a heart. */
  pit(x0, x1, top) {
    for (let x = x0; x < x1; x++) for (let y = top; y < this.h; y++) this.set(x, y, 0);
    this.pits.push({ x0, x1, y: top + 4 });
    return this;
  }
  /** A pool of magma (or another hazard tile) sunk one tile into the ground whose surface is at `top`. */
  pool(x0, x1, top, t = T.MAGMA) { for (let x = x0; x < x1; x++) this.set(x, top, t); return this; }
  /** Floating block of themed ground, `h` rows thick. */
  block(x, y, w, theme, h = 1) { const th = THEMES[theme]; for (let j = 0; j < h; j++) this.rect(x, y + j, w, 1, j === 0 ? th.top : th.fill); return this; }
  /** Thin platform you can jump up through. */
  plat(x, y, w, t = T.PLANK) { return this.rect(x, y, w, 1, t); }
  /** Replace the surface row with another tile (cobbles, zap strips, spikes...). */
  surface(x0, x1, y, t) { for (let x = x0; x < x1; x++) this.set(x, y, t); return this; }
  ent(type, x, y, props = {}) { this.ents.push({ type, x, y, ...props }); return this; }
  gems(...pts) { pts.forEach(([x, y]) => this.ent('gem', x, y)); return this; }
  /** A row of gems; `arc` lifts the middle to trace a jump. */
  gemRow(x, y, n, arc = 0) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; this.ent('gem', x + i, y - Math.round(Math.sin(t * Math.PI) * arc)); } return this; }
  spawn(name, x, y) { this.spawns[name] = { x, y }; return this; }
  zone(x0, x1, props) { this.zones.push({ x0, x1, ...props }); return this; }
  /** Fix up surfaces: buried surface tiles become filler, exposed filler becomes surface. */
  done() {
    const covers = new Set([...SOLID, T.MAGMA]);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const t = this.tiles[y][x], above = this.get(x, y - 1);
        if (TOP_TO_FILL[t] && covers.has(above) && above !== T.SPIKE) this.tiles[y][x] = TOP_TO_FILL[t];
        else if (FILL_TO_TOP[t] && y > 0 && !covers.has(above)) this.tiles[y][x] = FILL_TO_TOP[t];
      }
    }
    return { w: this.w, h: this.h, tiles: this.tiles, ents: this.ents, zones: this.zones, spawns: this.spawns, pits: this.pits };
  }
}
