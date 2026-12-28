// Tiny pixel-art toolkit. All art in the game is drawn in code with this, so there are no image files.

export function hexToRgb(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex(r, g, b) {
  const h = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return '#' + h(r) + h(g) + h(b);
}
/** Multiply brightness (f < 1 darker, f > 1 lighter). */
export function shade(c, f) {
  const [r, g, b] = hexToRgb(c);
  return rgbToHex(r * f, g * f, b * f);
}
export function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
/** Small seeded random generator so art looks the same every run. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class PX {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.d = new Array(w * h).fill(null);
  }
  set(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    this.d[y * this.w + x] = c;
    return this;
  }
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    return this.d[y * this.w + x];
  }
  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    return this;
  }
  ell(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, c);
      }
    }
    return this;
  }
  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
    return this;
  }
  poly(pts, c) {
    const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) this.set(x, y, c);
      }
    }
    return this;
  }
  /** Paint from rows of characters; pal maps a character to a colour. '.' and ' ' are see-through. */
  grid(rows, pal, ox = 0, oy = 0) {
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        if (pal[ch]) this.set(ox + x, oy + y, pal[ch]);
      }
    });
    return this;
  }
  /** Add a 1px outline around everything drawn so far. */
  outline(c) {
    const add = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y)) continue;
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) add.push([x, y]);
      }
    }
    add.forEach(([x, y]) => this.set(x, y, c));
    return this;
  }
  /** Replace colour a with colour b. */
  swap(a, b) {
    for (let i = 0; i < this.d.length; i++) if (this.d[i] === a) this.d[i] = b;
    return this;
  }
  /** Copy another PX on top of this one. */
  stamp(o, ox = 0, oy = 0) {
    for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const c = o.get(x, y); if (c) this.set(ox + x, oy + y, c); }
    return this;
  }
  /** Write the picture into its own patch of a canvas in one go (replaces what was there). */
  put(ctx, ox = 0, oy = 0) {
    const img = ctx.createImageData(this.w, this.h), o = new Uint32Array(img.data.buffer), seen = {};
    for (let i = 0; i < this.d.length; i++) {
      const c = this.d[i];
      if (!c) continue;
      let v = seen[c];
      if (v === undefined) { const n = parseInt(c.slice(1), 16); v = seen[c] = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; }
      o[i] = v;
    }
    ctx.putImageData(img, ox, oy);
  }
  blit(ctx, ox = 0, oy = 0) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const c = this.d[y * this.w + x];
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }
}

// ---------------------------------------------------------------- sharper pictures
// The second game draws everything with twice as many pixels each way. A page asks for that by setting
// window.__TJ = { hd: 2 } before the game loads. Art drawn the old size is doubled and smoothed
// (corners rounded, a soft light edge and dark edge added); art drawn at the new size (`hd: true` on the
// picture) goes in as it is. The game still measures everything in the old units: a texture twice the size
// is told to Phaser as its old size, and the camera zooms in by two (see src/hd.js).
export const HD = { s: (typeof window !== 'undefined' && window.__TJ && window.__TJ.hd) || 1, smooth: !!(typeof window !== 'undefined' && window.__TJ && window.__TJ.smooth) };
// The third game is sharper still (hd: 4) and draws its own smooth pictures (src/sky). Pixel art made by this
// file never goes beyond twice the size: a texture may have any number of real pixels, Phaser only hears its size in game units.
const old = () => Math.min(HD.s, 2);

/** Double a picture, rounding the stair-steps (the "Scale2x" rule). */
export function double(src) {
  const w = src.w, h = src.h, out = new PX(w * 2, h * 2), d = out.d, W2 = w * 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const P = src.d[y * w + x], A = src.get(x, y - 1), B = src.get(x + 1, y), C = src.get(x - 1, y), D = src.get(x, y + 1);
      const i = y * 2 * W2 + x * 2;
      d[i] = C === A && C !== D && A !== B ? A : P;
      d[i + 1] = A === B && A !== C && B !== D ? B : P;
      d[i + W2] = D === C && D !== B && C !== A ? C : P;
      d[i + W2 + 1] = B === D && B !== A && D !== C ? D : P;
    }
  }
  return out;
}
const lum = (c) => { const [r, g, b] = hexToRgb(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
const tone = {};
const toned = (c, f) => tone[c + f] || (tone[c + f] = f > 1 ? mix(c, '#ffffff', f - 1) : shade(c, f));
/** Light from the top left: every patch of colour gets a lighter upper edge and a darker lower edge. */
export function bevel(p) {
  const w = p.w, h = p.h, src = p.d.slice();
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? null : src[y * w + x]);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = src[y * w + x];
      if (!c) continue;
      const l = lum(c);
      if (l < 0.16) continue; // outlines stay as they are
      const up = at(x, y - 1), left = at(x - 1, y), down = at(x, y + 1), right = at(x + 1, y);
      if ((down !== c && down !== null && lum(down) < l) || (right !== c && right !== null && lum(right) < l)) { if (l < 0.93) p.d[y * w + x] = toned(c, 0.86); }
      else if ((up !== c && up !== null) || (left !== c && left !== null)) p.d[y * w + x] = toned(c, 1.22);
    }
  }
  return p;
}
/** A picture ready for the screen: as drawn at normal size; doubled, smoothed and shaded for the sharper game. */
export function finish(px) { return HD.s === 1 || px.hd ? px : bevel(double(px)); }

/** A canvas texture the game sees as w x h, however many pixels it really has (`s` real pixels to a game unit). */
export function texture(scene, key, w, h, s = old()) {
  const t = scene.textures.createCanvas(key, Math.round(w * s), Math.round(h * s));
  if (s !== 1) { const src = t.source[0]; src.width = w; src.height = h; t.frames.__BASE.setSize(w, h, 0, 0); }
  return t;
}
export function ready(t, w, h) {
  t.refresh();
  const gl = t.source[0].glTexture; if (gl && gl.width !== w) { gl.width = w; gl.height = h; }
  return t;
}

/** Register a row of equally sized frames as one Phaser texture with frames 0..n-1. */
export function sheet(scene, key, frames) {
  if (scene.textures.exists(key)) return scene.textures.get(key); // already drawn another way (the third game's smooth pictures)
  const s = old(), k = frames[0].hd ? s : 1, w = frames[0].w / k, h = frames[0].h / k; // size in game units
  const t = texture(scene, key, w * frames.length, h);
  const ctx = t.getContext();
  frames.forEach((f, i) => { if (s === 1) f.blit(ctx, i * w, 0); else finish(f).put(ctx, i * w * s, 0); t.add(i, 0, i * w, 0, w, h); });
  return ready(t, w * frames.length, h);
}
export function single(scene, key, px) { return sheet(scene, key, [px]); }

/**
 * Make a Phaser texture by drawing straight onto a canvas. In the sharper game the drawing is made at the
 * old size and then doubled and smoothed, unless `native` is set: then `draw` gets a canvas already scaled
 * up and can draw fine detail itself.
 */
export function canvasTex(scene, key, w, h, draw, native = false) {
  if (scene.textures.exists(key)) return scene.textures.get(key);
  const s = old(), t = texture(scene, key, w, h), ctx = t.getContext();
  if (s === 1) draw(ctx, w, h);
  else if (native) { ctx.save(); ctx.scale(s, s); draw(ctx, w, h); ctx.restore(); }
  else {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const small = c.getContext('2d'); draw(small, w, h);
    const a = new Uint32Array(small.getImageData(0, 0, w, h).data.buffer);
    const img = ctx.createImageData(w * 2, h * 2), o = new Uint32Array(img.data.buffer), W2 = w * 2;
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : a[y * w + x]);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const P = a[y * w + x], A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1), i = y * 2 * W2 + x * 2;
        o[i] = C === A && C !== D && A !== B ? A : P;
        o[i + 1] = A === B && A !== C && B !== D ? B : P;
        o[i + W2] = D === C && D !== B && C !== A ? C : P;
        o[i + W2 + 1] = B === D && B !== A && D !== C ? D : P;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  return ready(t, w, h);
}

/**
 * A picture drawn with twice the detail. Shapes are given in game units (halves allowed) and painted on a
 * grid twice as fine, so curves come out smoother. Only for the sharper game; `hd` tells sheet() not to double it.
 */
export class HPX extends PX {
  constructor(w, h) { super(w * 2, h * 2); this.hd = true; this.lw = w; this.lh = h; }
  R(x, y, w, h, c) { return this.rect(Math.round(x * 2), Math.round(y * 2), Math.round(w * 2), Math.round(h * 2), c); }
  E(cx, cy, rx, ry, c) { return this.ell(cx * 2, cy * 2, rx * 2, ry * 2, c); }
  P(pts, c) { return this.poly(pts.map(([x, y]) => [x * 2, y * 2]), c); }
  /** A line `t` game units thick. */
  L(x0, y0, x1, y1, c, t = 0.5) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2)), r = Math.max(0.5, t);
    for (let i = 0; i <= n; i++) { const k = i / n; if (r <= 0.5) this.set((x0 + (x1 - x0) * k) * 2, (y0 + (y1 - y0) * k) * 2, c); else this.ell((x0 + (x1 - x0) * k) * 2, (y0 + (y1 - y0) * k) * 2, r, r, c); }
    return this;
  }
  D(x, y, c) { return this.set(Math.round(x * 2), Math.round(y * 2), c); }
  /** Paste a picture drawn the old size (doubled and smoothed) at a spot given in game units. */
  S(px, x, y) { return this.stamp(px.hd ? px : bevel(double(px)), Math.round(x * 2), Math.round(y * 2)); }
}
