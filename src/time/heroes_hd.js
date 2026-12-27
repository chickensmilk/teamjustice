// Team Justice and the Ancient League drawn with twice the detail, for Traveling Through Time.
// Same characters as src/gfx/heroes.js (big rounded-square head, smiley face looking right, the "T" on the
// suit, a chest emblem, one arm waving, a "topper" that shows the power) but every part is painted on the
// fine grid: round limbs with joints, five tones of each colour with the light from the top left, real eyes,
// gloves, boots, a belt buckle and a small symbol on the emblem.
// A frame is 24 x 30 game units (48 x 60 real pixels). The hero faces right and stands on the bottom row.
import './heroes2.js';
import { PX, HPX, sheet, shade, mix, double, bevel } from '../gfx/px.js';
import { HEROES, HERO_ORDER } from '../gfx/heroes.js';

const FW = 24, FH = 30;
const MG = 8; // spare fine pixels around a layer, so a part can hang over the frame edge while it is built
const INK = '#141424', WHITE = '#ffffff', TAU = Math.PI * 2, RAD = Math.PI / 180;
const RAINBOW = ['#ff4d4d', '#ff9a2e', '#ffe14d', '#4fd35a', '#3f8cff', '#a05cff'];
const FUR = '#8a5a2b', FURL = '#c79a5e', FURD = '#5a3a18', BONE = '#f4ecd8';

// ---------------------------------------------------------------- drawing tools
/** One layer of a frame. Shapes take game units; a fine pixel is painted when its centre is inside the shape. */
class Lay extends PX {
  constructor() { super(FW * 2 + MG * 2, FH * 2 + MG * 2); this.clip = false; }
  set(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    const i = y * this.w + x;
    if (this.clip && !this.d[i]) return this;
    this.d[i] = c;
    return this;
  }
  /** Paint only on top of what is already on the layer. */
  on(fn) { const was = this.clip; this.clip = true; fn(this); this.clip = was; return this; }
  fill(x0, y0, x1, y1, inside, c) {
    const a = Math.floor(x0 * 2) + MG - 1, b = Math.ceil(x1 * 2) + MG + 1, t = Math.floor(y0 * 2) + MG - 1, u = Math.ceil(y1 * 2) + MG + 1;
    for (let j = t; j <= u; j++) for (let i = a; i <= b; i++) if (inside((i - MG + 0.5) / 2, (j - MG + 0.5) / 2)) this.set(i, j, c);
    return this;
  }
  box(x, y, w, h, c) { return this.fill(x, y, x + w, y + h, (u, v) => u >= x && u < x + w && v >= y && v < y + h, c); }
  /** Box with round corners: rt for the top corners, rb for the bottom ones. */
  rr(x, y, w, h, rt, rb, c) {
    return this.fill(x, y, x + w, y + h, (u, v) => {
      if (u < x || u >= x + w || v < y || v >= y + h) return false;
      const r = v < y + h / 2 ? rt : rb;
      const dx = Math.max(x + r - u, u - (x + w - r), 0), dy = Math.max(y + r - v, v - (y + h - r), 0);
      return dx * dx + dy * dy <= r * r;
    }, c);
  }
  /** Ellipse, tilted by `a`. */
  el(cx, cy, rx, ry, c, a = 0) {
    const co = Math.cos(a), si = Math.sin(a), R = Math.max(rx, ry);
    return this.fill(cx - R, cy - R, cx + R, cy + R, (u, v) => { const dx = u - cx, dy = v - cy, p = (dx * co + dy * si) / rx, q = (-dx * si + dy * co) / ry; return p * p + q * q <= 1; }, c);
  }
  /** A round-ended limb from one point to another; the thickness goes from r0 to r1. */
  cap(x0, y0, x1, y1, r0, r1, c) {
    const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-6, R = Math.max(r0, r1);
    return this.fill(Math.min(x0, x1) - R, Math.min(y0, y1) - R, Math.max(x0, x1) + R, Math.max(y0, y1) + R, (u, v) => {
      const k = Math.max(0, Math.min(1, ((u - x0) * dx + (v - y0) * dy) / L2));
      return Math.hypot(u - x0 - dx * k, v - y0 - dy * k) <= r0 + (r1 - r0) * k;
    }, c);
  }
  pg(pts, c) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return this.fill(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (u, v) => {
      let ins = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > v) !== (yj > v) && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) ins = !ins;
      }
      return ins;
    }, c);
  }
  /** A line one fine pixel thin through the points. */
  ln(pts, c) {
    for (let i = 0; i + 1 < pts.length; i++) this.line(Math.floor(pts[i][0] * 2) + MG, Math.floor(pts[i][1] * 2) + MG, Math.floor(pts[i + 1][0] * 2) + MG, Math.floor(pts[i + 1][1] * 2) + MG, c);
    return this;
  }
  /** One fine pixel, counted in fine pixels from the corner of the frame. */
  f(x, y, c) { return this.set(x + MG, y + MG, c); }
  /** Rows of characters, placed in fine pixels. */
  g(rows, pal, x, y) { return this.grid(rows, pal, x + MG, y + MG); }
}

/** A string of limbs through [x, y, radius] points. */
function tube(L, pts, c) {
  for (let i = 0; i + 1 < pts.length; i++) L.cap(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], pts[i][2], pts[i + 1][2], c);
  return L;
}

/**
 * Light from the top left. Every painted pixel is given a tone by how near it is to an edge of its shape:
 * a bright rim (t, l) and a soft light band behind it (t2, l2) along the top and left; shade along the right
 * and the bottom (r, b) and deep shade along the very bottom (d). All in fine pixels. `tone(colour, z)` picks
 * the colour: z = 2 bright, 1 lighter, -1 shade, -2 deep shade.
 */
function relief(p, o, tone) {
  const s = p.d.slice(), w = p.w, h = p.h;
  const t = o.t || 0, l = o.l || 0, t2 = o.t2 || 0, l2 = o.l2 || 0, r = o.r || 0, b = o.b || 0, d = o.d || 0;
  const N = Math.max(t, l, t2, l2, r, b, d);
  const run = (x, y, dx, dy) => { let k = 0; for (;;) { x += dx; y += dy; if (k >= N || x < 0 || y < 0 || x >= w || y >= h || !s[y * w + x]) return k; k++; } };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = s[y * w + x];
      if (!c) continue;
      const dB = run(x, y, 0, 1), dR = run(x, y, 1, 0);
      let z = 0;
      if (dB < d) z = -2;
      else if (dB < b || dR < r || run(x, y, 1, 1) < Math.min(b, r) * 0.75) z = -1;
      else {
        const dT = run(x, y, 0, -1), dL = run(x, y, -1, 0);
        if (dT < t || dL < l) z = 2;
        else if (dT < t2 || dL < l2 || run(x, y, -1, -1) < Math.min(t2, l2) * 0.75) z = 1;
      }
      if (z) p.d[y * w + x] = tone(c, z);
    }
  }
  return p;
}
const HEAD_R = { t: 1, l: 1, t2: 3, l2: 3, r: 3, b: 4, d: 2 };
const BODY_R = { t: 1, l: 1, t2: 2, l2: 2, r: 2, b: 2 };
const LIMB_R = { t: 1, l: 1, r: 1, b: 1 };
const SOFT_R = { t: 1, l: 1, t2: 2, l2: 2, r: 2, b: 2 };

/** Lighten what is already painted inside an ellipse: a shiny spot. */
function gloss(L, cx, cy, rx, ry, a, f) {
  const m = new Lay();
  m.el(cx, cy, rx, ry, WHITE, a);
  for (let i = 0; i < m.d.length; i++) if (m.d[i] && L.d[i]) L.d[i] = mix(L.d[i], WHITE, f);
  return L;
}
/** Darken what is already painted wherever `draw` paints: a shadow that one part throws on another. */
function dim(L, f, draw) {
  const m = new Lay();
  draw(m);
  for (let i = 0; i < m.d.length; i++) if (m.d[i] && L.d[i]) L.d[i] = shade(L.d[i], f);
  return L;
}
/** Draw a part on its own layer, shade it, give it an edge, and lay it on `target`. `draw` may return a function that adds details after the shading. */
function piece(target, edge, draw, rel, tone) {
  const L = new Lay(), after = draw(L);
  if (rel) relief(L, rel, tone);
  if (typeof after === 'function') after(L);
  if (edge) L.outline(edge);
  target.stamp(L);
  return target;
}
/** Lean a layer: every row above the hips slides sideways a little more. */
function skew(L, k) {
  if (!k) return L;
  const out = new Lay(), hip = 48 + MG;
  for (let y = 0; y < L.h; y++) {
    const dx = Math.round(k * (hip - y));
    for (let x = 0; x < L.w; x++) { const c = L.d[y * L.w + x]; if (c) out.set(x + dx, y, c); }
  }
  return out;
}

// ---------------------------------------------------------------- colours
const OVER = {
  // her "light" colour is the glow of the magma, so the rock gets tones of its own
  magmara: { light: '#8c6870', glove: '#ff8a3a', cuff: '#ffb03a', buckle: '#ff8a3a', ink: '#ffb03a', blush: '#ff5a1c' },
  shine: { buckle: '#ffffff' },
  electro: { buckle: '#2f8cff' },
  icy: { buckle: '#ffffff' },
  amber: { buckle: '#fff3c0' },
};
const generic = new Map();
function soft(c, z) {
  if (!z) return c;
  const k = c + z;
  let v = generic.get(k);
  if (!v) { v = z === 2 ? mix(c, WHITE, 0.45) : z === 1 ? mix(c, WHITE, 0.2) : z === -1 ? shade(c, 0.78) : shade(c, 0.62); generic.set(k, v); }
  return v;
}
function palette(id, def) {
  const o = OVER[id] || {}, main = def.main, sh = def.shade, dk = def.dark, lt = o.light || def.light;
  const ramp = new Map();
  const reg = (c, a, b, d, e) => { ramp.set(c + 2, a); ramp.set(c + 1, b); ramp.set(c + -1, d); ramp.set(c + -2, e); };
  reg(main, lt, mix(main, lt, 0.4), sh, mix(sh, dk, 0.4));
  reg(sh, mix(sh, main, 0.85), mix(sh, main, 0.4), mix(sh, dk, 0.35), mix(sh, dk, 0.6));
  const tone = (c, z) => (z ? ramp.get(c + z) || soft(c, z) : c);
  const boot = o.boot || mix(sh, dk, 0.62);
  return { main, sh, dk, lt, tone, glove: o.glove || lt, gloveF: mix(o.glove || lt, sh, 0.45), boot, bootF: mix(boot, dk, 0.4), cuff: o.cuff || mix(sh, lt, 0.5), belt: mix(dk, sh, 0.12), buckle: o.buckle || '#ffd23f', blush: o.blush === null ? null : o.blush || mix(main, '#ff5068', 0.4), ink: o.ink || mix(dk, INK, 0.5) };
}

// ---------------------------------------------------------------- poses
const NSH = [16.6, 17.6], FSH = [7.4, 17.6]; // shoulders: near (in front) and far
const NHIP = [13.8, 23.7], FHIP = [10.2, 23.7];
const UA = 2.5, FA = 2.5, TH = 2.45; // upper arm, forearm, each half of a leg
const GROUND = 29.55; // where the sole of a boot rests (the dark edge under it is the bottom row)

/** A walking foot at phase 0..1: first half on the ground sliding back, second half swinging forward. [x from the hip, lift, toe pitch]. */
function gait(ph) {
  ph = ((ph % 1) + 1) % 1;
  const S = 3.1;
  if (ph < 0.5) { const u = ph * 2; return [S * (1 - 2 * u), 0, u < 0.2 ? -20 * (1 - u / 0.2) : u > 0.65 ? 34 * (u - 0.65) / 0.35 : 0]; }
  const u = (ph - 0.5) * 2;
  return [-S * Math.cos(Math.PI * u), Math.sin(Math.PI * u) * 1.7, 34 - 54 * u];
}
function walk(k) {
  const ph = k / 8, s = -Math.cos(ph * TAU), n = gait(ph), f = gait(ph + 0.5);
  const sw = (v) => ({ a: [30 * v, 30 * v + 14 + 12 * v] });
  return { by: 0.3 + 0.45 * Math.cos(2 * TAU * ph), lean: 0.4, armN: sw(s), armF: sw(-s), legN: [NHIP[0] + n[0], n[1], n[2]], legF: [FHIP[0] + f[0], f[1], f[2]], t: k % 2, tr: [-0.7, -0.3] };
}
const STAND = { legN: [14.3, 0, 0], legF: [9.7, 0, 0] };
// arms: a = [upper arm, forearm] in degrees (0 hangs down, 90 points forward, 180 points up, minus = backward);
// k stretches the arm; or e / h give the elbow and the hand outright. legs: [ankle x, lift, toe pitch, knee side].
const POSES = [
  { ...STAND, armN: { a: [122, 178], hand: 'open' }, armF: { a: [-6, -2] }, t: 0, item: true }, // 0 idle
  { ...STAND, by: 0.6, armN: { a: [116, 168], hand: 'open' }, armF: { a: [-9, -3] }, t: 1, item: true }, // 1 idle, breathing
  walk(0), walk(2), walk(4), walk(6), // 2-5 walk: stride, passing, stride, passing
  { by: -0.4, armN: { a: [150, 166], k: 1.3 }, armF: { a: [-150, -166], k: 1.3, over: true }, legN: [15.5, 1.5, 28], legF: [9.2, 1.2, 42], t: 0, tr: [-0.2, 1.0] }, // 6 jump
  { armN: { a: [142, 162], k: 1.25, hand: 'open' }, armF: { a: [-100, -124], hand: 'open' }, legN: [15.3, 0.5, 26], legF: [8.3, 0.9, 42], t: 1, tr: [-0.3, -2.0] }, // 7 fall
  { lean: 0.5, armN: { a: [84, 92], k: 0.92, hand: 'palm' }, armF: { a: [-48, -72] }, legN: [15.1, 0, 0], legF: [9.0, 0, 0], t: 0, tr: [-0.4, 0] }, // 8 use power
  { lean: -0.9, armN: { a: [138, 152], k: 1.2, hand: 'open' }, armF: { a: [-138, -152], k: 1.2, over: true, hand: 'open' }, legN: [15.7, 0.8, -16], legF: [8.5, 0.4, 30], t: 1, face: 'hurt', tr: [0.6, -0.8] }, // 9 hurt
  walk(1), walk(3), walk(5), walk(7), // 10-13 walk in-betweens
  { lean: 1.3, by: -0.4, armN: { a: [-10, 6] }, armF: { a: [-18, -4] }, legN: [12.9, 0, 62], legF: [10.7, 0.3, 66], straight: true, t: 0, tr: [-0.8, 0.6] }, // 14 fly
  { ...STAND, armN: { a: [152, 171], k: 1.4, hand: 'open' }, armF: { a: [-152, -171], k: 1.4, over: true, hand: 'open' }, t: 1, face: 'cheer' }, // 15 cheer
  { by: 1.4, armN: { e: [17.7, 20.4], h: [14.5, 19.6] }, armF: { e: [6.3, 20.4], h: [9.5, 19.6], over: true }, legN: [15.7, 0, 0], legF: [8.3, 0, 0, -1], t: 0, face: 'grit' }, // 16 charge
];

function armPts(sh, spec) {
  if (spec.e) return { e: spec.e, h: spec.h };
  const k = spec.k || 1, a1 = spec.a[0] * RAD, a2 = spec.a[1] * RAD;
  const e = [sh[0] + UA * k * Math.sin(a1), sh[1] + UA * k * Math.cos(a1)];
  return { e, h: [e[0] + FA * k * Math.sin(a2), e[1] + FA * k * Math.cos(a2)] };
}
/** The knee of a leg from hip to ankle. side 1 bends it forward, -1 backward. */
function kneeOf(hx, hy, ax, ay, side) {
  const dx = ax - hx, dy = ay - hy, d = Math.hypot(dx, dy) || 1e-6;
  if (d >= TH * 2) return [(hx + ax) / 2, (hy + ay) / 2];
  const hgt = Math.sqrt(Math.max(0, TH * TH - (d * d) / 4));
  return [(hx + ax) / 2 + (side * hgt * dy) / d, (hy + ay) / 2 - (side * hgt * dx) / d];
}

// ---------------------------------------------------------------- limbs
function drawArm(spec, sh, far, pal) {
  const { e, h } = armPts(sh, spec), col = far ? pal.sh : pal.main, glove = far ? pal.gloveF : pal.glove;
  const L = new Lay();
  const ux = h[0] - e[0], uy = h[1] - e[1], n = Math.hypot(ux, uy) || 1, dx = ux / n, dy = uy / n;
  L.cap(sh[0], sh[1], e[0], e[1], 1.2, 1.05, col);
  L.cap(e[0], e[1], h[0], h[1], 1.05, 0.95, col);
  L.cap(h[0] - dx * 1.5, h[1] - dy * 1.5, h[0], h[1], 1.12, 1.05, glove); // the cuff of the glove
  const kind = spec.hand || 'fist';
  if (kind === 'palm') { // open hand, palm out
    L.rr(h[0] - 0.6, h[1] - 2.3, 2.0, 4.0, 0.9, 1.0, glove);
    L.cap(h[0] - 0.2, h[1] + 0.9, h[0] - 0.9, h[1] + 2.1, 0.55, 0.45, glove); // thumb
  } else if (kind === 'open') { // waving hand: fingers together, thumb out
    L.el(h[0] + dx * 0.5, h[1] + dy * 0.5, 1.3, 1.55, glove, Math.atan2(dx, -dy));
    L.cap(h[0], h[1], h[0] - dy * 1.5 * (far ? 1 : -1) + dx * 0.4, h[1] + dx * 1.5 * (far ? 1 : -1) + dy * 0.4, 0.55, 0.45, glove);
  } else L.el(h[0] + dx * 0.25, h[1] + dy * 0.25, 1.35, 1.3, glove);
  relief(L, LIMB_R, pal.tone);
  L.on((q) => { // the edge of the cuff
    const cx = h[0] - dx * 1.6, cy = h[1] - dy * 1.6;
    q.ln([[cx - dy * 1.2, cy + dx * 1.2], [cx + dy * 1.2, cy - dx * 1.2]], far ? mix(pal.sh, pal.dk, 0.5) : pal.sh);
    if (kind === 'open') { const fx = h[0] + dx * 1.3, fy = h[1] + dy * 1.3; q.ln([[fx, fy], [fx + dx * 0.7, fy + dy * 0.7]], pal.tone(glove, -1)); }
    if (kind === 'palm') [-1.3, -0.3, 0.7].forEach((y) => q.ln([[h[0] + 0.5, h[1] + y], [h[0] + 1.3, h[1] + y]], pal.tone(glove, -1))); // between the fingers
  });
  L.outline(pal.dk);
  return { L, e, h };
}

function drawLeg(spec, hip, far, pal, P, by) {
  const col = far ? pal.sh : pal.main, boot = far ? pal.bootF : pal.boot;
  const pitch = spec[2] * RAD, co = Math.cos(pitch), si = Math.sin(pitch);
  const rise = Math.max(0, 2.5 * si + 1.3 * (co - 1), -1.3 * si + 1.3 * (co - 1));
  const ax = spec[0], ay = GROUND - 1.3 - spec[1] - rise, hx = hip[0], hy = hip[1] + by;
  const kn = P.straight ? [(hx + ax) / 2, (hy + ay) / 2] : kneeOf(hx, hy, ax, ay, spec[3] || 1);
  const L = new Lay();
  L.cap(hx, hy, kn[0], kn[1], 1.5, 1.3, col);
  L.cap(kn[0], kn[1], ax, ay, 1.3, 1.1, col);
  const R = ([x, y]) => [ax + x * co - y * si, ay + x * si + y * co];
  L.pg([[-1.35, -1.0], [0.95, -1.0], [1.5, -0.35], [2.2, 0.05], [2.55, 0.6], [2.55, 1.3], [-1.35, 1.3]].map(R), boot);
  relief(L, LIMB_R, pal.tone);
  L.on((q) => {
    q.ln([R([-1.3, -0.85]), R([0.95, -0.85])], far ? mix(pal.cuff, pal.dk, 0.4) : pal.cuff); // the top of the boot
    q.ln([R([-1.3, 1.2]), R([2.5, 1.2])], mix(boot, pal.dk, 0.55)); // the sole
  });
  if (!far) { const g = R([1.5, 0.25]); gloss(L, g[0], g[1], 0.55, 0.3, pitch + 0.4, 0.3); }
  L.outline(pal.dk);
  return L;
}

// ---------------------------------------------------------------- emblems (fine pixels)
const EMB = {
  inferno: { rows: ['...k....', '..kyk...', '..kyyk..', '.kyyyyk.', 'kyywwyyk', 'kyywwyyk', '.kyyyyk.', '..kkkk..'], pal: { y: '#ffe14d', w: '#fff9d0' } },
  water: { rows: ['...kk...', '..kcck..', '..kcck..', '.kcccck.', 'kcwcccbk', 'kcwccbbk', '.kccbbk.', '..kkkk..'], pal: { c: '#c8f4ff', w: WHITE, b: '#7fd4ff' } },
  electro: { rows: ['....kkkk', '...kllk.', '..klbk..', '.klbbkkk', '.kkkbbbk', '...kbbk.', '..kbbk..', '.kbk....', '.kk.....'], pal: { b: '#2f8cff', l: '#9ad0ff' } },
  plant: { rows: ['.kk.kk.', 'kqpkqpk', 'kppyppk', '.kyyyk.', 'kqpypqk', 'kppkppk', '.kk.kk.'], pal: { p: '#ff7ab8', q: '#ffc0de', y: '#ffe14d' } },
  polly: { rows: ['....k....', '...kwk...', 'kkkkwkkkk', 'kwwwwwwwk', '.kwwwwwk.', '..kwwwk..', '.kwwkwwk.', '.kwk.kwk.', '.kk...kk.'], pal: { w: WHITE } },
  gust: { rows: ['..kkkk..', '.keeeek.', 'keesssek', 'keeseesk', 'ksssssek', 'keeeeeek', '.ksssek.', '..kkkk..'], pal: { e: '#e8dcff', s: '#6a2ec0' } },
  icy: { rows: ['...kkk...', '.kkbwbkk.', '.kwbwbwk.', 'kbbwwwbbk', 'kwwwwwwwk', 'kbbwwwbbk', '.kwbwbwk.', '.kkbwbkk.', '...kkk...'], pal: { b: '#3f8fd0', w: WHITE } },
  shine: { rows: ['...kkk...', '.kkowokk.', '.kwooowk.', 'koowwwook', 'kwowwwowk', 'koowwwook', '.kwooowk.', '.kkowokk.', '...kkk...'], pal: { o: '#f29a1c', w: WHITE } },
  boulder: { rows: ['..kkkk..', '.klllgk.', 'kllllggk', 'klllgggk', 'klggggdk', '.kgdddk.', '..kkkk..'], pal: { l: '#d4d8de', g: '#9aa0a8', d: '#6a7078' } },
  ooma: { rows: ['...kkk...', '.kkbbbkk.', '.kbpbpbk.', 'kbpbbbpbk', 'kbbbpbbbk', 'kbbpppbbk', '.kbpppbk.', '.kkbbbkk.', '...kkk...'], pal: { b: BONE, p: '#7a3a20' } },
  kinno: { rows: ['...kkk...', '.kkccckk.', '.kccnnck.', 'kcccncnck', 'kcccnccck', 'kcnnnccck', '.knnncck.', '.kkccckk.', '...kkk...'], pal: { c: '#ffe9a8', n: '#1f6a5c' } },
  magmara: { rows: ['...kk...', '..kook..', '..koak..', '.koaaok.', 'koayyaok', 'koayyaok', '.koaaok.', '..kkkk..'], pal: { o: '#ff5a1c', a: '#ffb03a', y: '#ffe98a' } },
  amber: { rows: ['..kkkk..', '.khhaak.', 'khhaaaak', 'khaaaadk', 'kaaaaddk', '.kaaddk.', '..kddk..', '...kk...'], pal: { h: '#fff3c0', a: '#ffb81c', d: '#c9780e' } },
};

// ---------------------------------------------------------------- the suit
/** Fur wrap over one shoulder and a fur skirt (the heroes of long ago). */
function furWrap(L) {
  L.on((q) => q.pg([[7.9, 15.3], [11.3, 15.3], [16.2, 20.3], [16.2, 21.6], [12.6, 21.6], [7.9, 17.4]], FUR));
  L.box(7.6, 21.2, 8.8, 3.4, FUR);
  for (let x = 7.6; x < 16.3; x += 1.47) L.pg([[x, 24.5], [x + 1.47, 24.5], [x + 0.73, 25.6]], FUR);
}
function furMarks(L) {
  L.on((q) => {
    [[9.2, 16.4], [11.0, 17.9], [13.2, 19.6], [14.8, 21.9], [9.0, 22.6], [11.6, 23.6], [13.6, 22.9], [10.2, 24.1], [15.2, 23.9]].forEach(([x, y]) => { q.box(x, y, 1, 0.5, FURL); q.box(x + 0.5, y + 0.5, 0.5, 0.5, FURL); });
    [[8.4, 21.9], [10.6, 22.4], [12.6, 23.9], [14.4, 23.2], [12.2, 18.4], [9.8, 15.9]].forEach(([x, y]) => q.box(x, y, 0.5, 1, FURD));
    q.ln([[8.0, 17.6], [12.6, 21.7]], FURD); // the shadow under the wrap
    q.ln([[7.7, 21.3], [16.3, 21.3]], FURD);
  });
}
const SUIT = { // extra clothes, painted before the shading
  ooma: furWrap, kinno: furWrap, amber: furWrap,
  polly(L) { L.on((q) => RAINBOW.forEach((c, i) => q.box(7, 15.4 + i * 1.1, 10, 1.1, c))); },
  gust(L, o) { L.on((q) => q.box(7, 15.4, 10, 2.0, o.def.mask)); }, // the scarf round his neck
};
const SUIT2 = { // details painted on top of the shading
  ooma(L) { // a tooth necklace: the emblem is its pendant
    furMarks(L);
    L.on((q) => {
      q.ln([[8.6, 16.6], [10.2, 17.7], [11.4, 18.2]], FURD); q.ln([[15.4, 16.6], [13.8, 17.7], [12.6, 18.2]], FURD);
      [[9.2, 17.2], [14.2, 17.2]].forEach(([x, y]) => { q.box(x, y, 1, 0.5, BONE); q.box(x, y + 0.5, 1, 0.5, BONE); q.box(x + 0.5 * (x < 12 ? 0 : 1), y + 1, 0.5, 0.5, '#d8cdb0'); });
    });
  },
  kinno: furMarks, amber: furMarks,
  magmara(L) { // glowing cracks in the rock
    L.on((q) => {
      q.ln([[8.6, 16.8], [9.6, 17.6], [9.2, 18.8], [10.0, 19.6]], '#ff5a1c'); q.ln([[14.8, 19.2], [14.0, 20.2], [14.6, 21.2]], '#ff5a1c'); q.ln([[13.6, 23.4], [14.6, 24.0]], '#ff5a1c');
      q.box(9.5, 17.5, 0.5, 0.5, '#ffb03a'); q.box(14.0, 20.0, 0.5, 0.5, '#ffb03a');
    });
  },
  gust(L, o) { L.on((q) => { q.box(7, 17.0, 10, 0.5, '#a81a22'); q.ln([[9.4, 16.2], [10.2, 16.8]], '#a81a22'); q.ln([[13.4, 16.3], [14.4, 16.8]], '#a81a22'); }); },
};

function drawBody(o) {
  const { id, def, pal } = o, L = new Lay(), furry = SUIT[id] === furWrap;
  L.rr(8, 15.4, 8, 9.1, 1.4, 2.2, pal.main);
  if (SUIT[id]) SUIT[id](L, o);
  relief(L, BODY_R, pal.tone);
  dim(L, 0.84, (m) => m.box(8, 16.4, 8, 1, WHITE)); // the shadow of the head
  if (!furry) { // the "T": belt and centre seam, with a buckle where they meet
    L.on((q) => {
      q.box(7, 22, 10, 1, pal.belt); q.box(11.5, 23, 1, 2, pal.belt);
      q.box(11, 22, 2, 1, pal.buckle); q.box(11.5, 22, 1, 0.5, pal.belt); q.box(11.5, 22.5, 1, 0.5, mix(pal.buckle, pal.dk, 0.45));
    });
  }
  if (SUIT2[id]) SUIT2[id](L, o);
  const B = skew(L, o.lean / 8.4), em = EMB[id], ex = Math.round((o.lean / 8.4) * 11); // the emblem leans with the chest but keeps its shape
  if (em) B.on((q) => q.g(em.rows, { k: pal.dk, ...em.pal }, 24 - Math.ceil(em.rows[0].length / 2) + ex, 37 - Math.floor(em.rows.length / 2)));
  else B.on((q) => { q.rr(10 + ex / 2, 17.2, 4, 3, 1, 1.4, def.emblem); });
  B.outline(pal.dk);
  return B;
}

// ---------------------------------------------------------------- the head and the face
const EYE = ['.lll.', 'swwws', 'swgps', 'swpps', 'swpps', 'swwws', '.sss.'];
const EYE_X = ['k...k', '.k.k.', '..k..', '.k.k.', 'k...k'];
const EYE_HAPPY = ['.kkk.', 'k...k', 'k...k'];
const FACES = {
  smile: { eye: EYE, ey: 18, mouth: ['k.......k', '.k.....k.', '..kkkkk..'], mx: 22, my: 26 },
  hurt: { eye: EYE_X, ey: 19, mouth: ['..kkkkk..', '.k.....k.', 'k.......k'], mx: 22, my: 26 },
  cheer: { eye: EYE_HAPPY, ey: 20, mouth: ['kkkkkkkkk', 'krrrrrrrk', '.krrtttk.', '..kkkkk..'], mx: 22, my: 25 },
  grit: { eye: EYE, ey: 18, mouth: ['kkkkkkkkk', 'kwkwkwkwk', '.kkkkkkk.'], mx: 22, my: 26, brows: true },
};
function drawFace(L, o) {
  const { def, pal } = o, F = FACES[o.P.face || 'smile'], k = pal.ink;
  const fp = { k, w: WHITE, p: INK, g: WHITE, r: '#8a1830', t: '#ff7a8a', l: pal.dk, s: pal.tone(pal.main, -2) };
  if (def.mask) { // Gust: a red mask with white eyes
    const M = def.mask;
    L.on((q) => { q.box(5, 8.5, 14, 4.5, M); q.box(5, 8.5, 14, 0.5, '#ff6a5a'); q.box(5, 12.5, 14, 0.5, '#a81a22'); q.box(17, 9, 2, 3.5, '#b82028'); });
    const eye = F === FACES.hurt ? ['w...w', '.w.w.', '..w..', '.w.w.', 'w...w'] : F === FACES.cheer ? ['.www.', 'w...w', 'w...w'] : F.brows ? ['.....', 'ww...', 'wwww.', '.wwww'] : ['.www.', 'wwwww', 'wwwww', '.www.'];
    const eyeR = F.brows ? ['.....', '...ww', '.wwww', 'wwww.'] : eye;
    const ey = F === FACES.hurt ? 19 : F === FACES.cheer ? 20 : 20;
    L.on((q) => { q.g(eye, fp, 20, ey); q.g(eyeR, fp, 29, ey); });
  } else {
    L.on((q) => { q.g(F.eye, fp, 20, F.ey); q.g(F.eye, fp, 29, F.ey); });
    if (F.brows) L.on((q) => { q.ln([[9.5, 8.5], [12.4, 9.4]], k); q.ln([[9.5, 9.0], [12.4, 9.9]], k); q.ln([[17.4, 8.5], [14.5, 9.4]], k); q.ln([[17.4, 9.0], [14.5, 9.9]], k); });
  }
  L.on((q) => q.g(F.mouth, fp, F.mx, F.my));
  if (!def.mask && pal.blush) L.on((q) => { q.g(['bb'], { b: pal.blush }, 17, 26); q.g(['bb'], { b: pal.blush }, 33, 26); });
}
const HEADX = { // marks on the head, painted on top of the shading
  water(L, o) { [[8.2, 7.4], [13.6, 7.0], [17.0, 8.6], [7.0, 12.8], [17.4, 13.8], [9.6, 14.6]].forEach(([x, y]) => L.on((q) => { q.box(x, y, 1, 1, o.def.speckle); q.box(x, y, 0.5, 0.5, '#d8f6ff'); })); },
  magmara(L) {
    L.on((q) => {
      q.ln([[6.2, 11.0], [7.4, 12.0], [7.0, 13.4], [8.2, 14.6]], '#ff5a1c'); q.ln([[17.8, 12.2], [16.8, 13.2], [17.2, 14.6]], '#ff5a1c'); q.ln([[11.6, 15.0], [12.6, 15.8]], '#ff5a1c');
      q.box(7.0, 12.0, 0.5, 0.5, '#ffb03a'); q.box(16.8, 13.2, 0.5, 0.5, '#ffb03a');
    });
  },
  boulder(L, o) { L.on((q) => { [[7.2, 13.2], [16.6, 14.2], [8.6, 8.2], [17.2, 9.6]].forEach(([x, y]) => q.box(x, y, 1, 0.5, o.pal.sh)); }); },
};
function drawHead(o) {
  const { id, def, pal } = o, L = new Lay();
  L.rr(5.5, 5.5, 13, 10.9, 3.3, 3.3, pal.main);
  if (def.stripes) L.on((q) => RAINBOW.forEach((c, i) => q.box(5, 5.5 + i * 1.82, 14, 1.9, c)));
  relief(L, HEAD_R, pal.tone);
  gloss(L, 8.7, 7.7, 1.7, 0.8, -0.45, 0.5);
  if (HEADX[id]) HEADX[id](L, o);
  drawFace(L, o);
  L.outline(pal.dk);
  return L;
}

// ---------------------------------------------------------------- toppers: what shows the power
function flames(target, list, ball) {
  const L = new Lay();
  const tongue = (x, base, h, w, c) => L.pg([[x - w, base], [x - w * 0.95, base - h * 0.42], [x - 0.5 - h * 0.1, base - h], [x + w * 0.75, base - h * 0.5], [x + w, base]], c);
  list.forEach(([x, b, h, w]) => { tongue(x, b, h, w, '#ff8a1c'); if (ball) L.el(x, b, w, w * 0.8, '#ff8a1c'); });
  list.forEach(([x, b, h, w]) => { tongue(x + 0.1, b, h * 0.66, w * 0.68, '#ffc02e'); if (ball) L.el(x, b + 0.1, w * 0.68, w * 0.55, '#ffc02e'); });
  list.forEach(([x, b, h, w]) => { tongue(x + 0.15, b, h * 0.36, w * 0.42, '#fff0a0'); if (ball) L.el(x, b + 0.15, w * 0.4, w * 0.32, '#fff0a0'); });
  L.outline('#c93a12');
  target.stamp(L);
}
/** A four-point twinkle. */
function sparkle(L, x, y, r, c = WHITE) {
  const s = r * 0.22;
  L.pg([[x, y - r], [x + s, y - s], [x + r, y], [x + s, y + s], [x, y + r], [x - s, y + s], [x - r, y], [x - s, y - s]], c);
  L.box(x - 0.25, y - r, 0.5, r * 2, c); L.box(x - r, y - 0.25, r * 2, 0.5, c);
  return L;
}
const TOP = {
  inferno(o) { // flame hair, and a flame in the waving hand
    const hs = o.t ? [[7.3, 3.6], [9.2, 3.2], [11.0, 5.2], [12.9, 3.9], [14.8, 5.0], [16.6, 2.6]] : [[7.3, 2.8], [9.2, 4.6], [11.0, 3.4], [12.9, 5.4], [14.8, 3.8], [16.6, 3.2]];
    flames(o.hair, hs.map(([x, h]) => [x, 6.8, h, 1.3]));
    if (o.hand) flames(o.fx, [[o.hand[0] + 0.2, o.hand[1] - 1.3, 3.2 + o.t * 0.9, 1.3]], true);
  },
  water(o) { // a crest of water, and a wave of water hair flowing behind
    const { t, def, tr } = o, W = def.speckle, WL = '#d8f6ff';
    piece(o.back, def.dark, (L) => {
      tube(L, [[7.8, 6.6, 1.4], [5.2, 8.4, 1.8], [4.0, 11.4, 1.8], [3.5 + tr[0] * 0.5, 14.2 + tr[1] * 0.5, 1.5], [2.6 + tr[0] + t * 0.5, 16.6 + tr[1], 0.9], [1.6 + tr[0] * 1.3 + t, 17.6 + tr[1] * 1.3 - t * 0.8, 0.4]], def.light);
      return (q) => q.on((m) => { tube(m, [[6.0, 7.8, 0.3], [4.2, 10.0, 0.4], [3.4, 12.6, 0.3]], WL); tube(m, [[5.4, 12.2, 0.4], [4.6 + tr[0] * 0.5, 15.0 + tr[1] * 0.5, 0.4]], W); });
    }, LIMB_R, soft);
    piece(o.hair, def.dark, (L) => {
      L.el(12, 4.7, 2.5, 2.0, def.main); L.pg([[9.8, 4.2], [12.3 + t * 0.6, 1.0], [14.3, 4.2]], def.main);
      L.on((q) => { q.el(11.6, 4.4, 2.3, 1.9, W); q.pg([[9.8, 4.2], [12.1 + t * 0.6, 1.0], [13.6, 4.2]], W); q.el(11.0, 4.3, 0.7, 1.0, WL, 0.3); });
      if (t) L.el(15.7, 2.4, 0.7, 0.8, W);
    });
  },
  electro(o) { // a blue lightning bolt
    const { t, def } = o, B = t ? '#58a8ff' : '#2f8cff';
    piece(o.hair, def.dark, (L) => { L.pg([[13.3, 1.0], [16.3, 1.0], [14.0, 3.4], [15.9, 3.4], [11.0, 7.6], [12.3, 4.7], [10.2, 4.7]], B); }, LIMB_R, soft);
    if (t) piece(o.hair, null, (L) => { sparkle(L, 8.2, 3.4, 1.3, '#e8f6ff'); sparkle(L, 18.2, 2.6, 1.0, '#58a8ff'); });
    else piece(o.hair, null, (L) => { sparkle(L, 17.6, 4.2, 0.9, '#e8f6ff'); });
  },
  plant(o) { // two leaves and a pink flower
    const { t, def } = o, G = '#6fe06a', GD = '#1f9a37';
    piece(o.hair, def.dark, (L) => { L.el(8.5, 4.6, 3.0, 1.45, G, 0.38); return (q) => q.on((m) => m.ln([[6.2, 3.7], [10.8, 5.6]], GD)); }, SOFT_R, soft);
    piece(o.hair, def.dark, (L) => { L.el(15.5, 4.6, 3.0, 1.45, G, -0.38); return (q) => q.on((m) => m.ln([[17.8, 3.7], [13.2, 5.6]], GD)); }, SOFT_R, soft);
    piece(o.hair, def.dark, (L) => {
      const fx = 12 + (t ? 0.4 : -0.1), fy = 3.4;
      L.cap(12, 6.2, fx, fy, 0.55, 0.5, GD);
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5 + t * 0.3; L.el(fx + Math.cos(a) * 1.2, fy + Math.sin(a) * 1.2, 0.9, 0.9, '#ff7ab8'); }
      L.on((q) => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5 + t * 0.3; q.el(fx + Math.cos(a) * 1.4 - 0.25, fy + Math.sin(a) * 1.4 - 0.25, 0.45, 0.45, '#ffc0de'); } });
      L.el(fx, fy, 0.8, 0.8, '#ffe14d'); L.on((q) => q.box(fx - 0.5, fy - 0.5, 0.5, 0.5, '#fff7c0'));
    });
  },
  polly(o) { // no ears: rainbow all over, and a sparkle that twinkles above her
    const { t } = o;
    piece(o.hair, null, (L) => { sparkle(L, t ? 15.6 : 8.6, 3.0, t ? 2.1 : 1.7); sparkle(L, t ? 7.6 : 16.6, t ? 4.2 : 2.4, 0.9, '#fff3a0'); });
  },
  gust(o) { // a curl of wind over his head and a red scarf blowing back
    const { t, def, tr } = o, R = def.mask;
    piece(o.back, def.dark, (L) => {
      tube(L, [[8.8, 17.4, 0.9], [6.4, 18.4, 1.1], [4.4 + tr[0], 19.2 - t * 0.9 + tr[1], 1.0], [2.6 + tr[0] * 1.5, 19.8 + t * 0.6 + tr[1] * 1.6, 0.55]], '#c22028');
    }, LIMB_R, soft);
    piece(o.back, def.dark, (L) => {
      tube(L, [[8.8, 16.7, 0.9], [6.2, 16.5, 1.15], [3.8 + tr[0], 16.2 + t * 0.9 + tr[1], 1.1], [1.7 + tr[0] * 1.5, 15.9 - t * 0.5 + tr[1] * 1.6, 0.6]], R);
      L.el(8.4, 16.9, 1.1, 1.0, R); // the knot
    }, LIMB_R, soft);
    piece(o.hair, def.dark, (L) => {
      const pts = [[7.2 + t * 0.6, 4.8], [14.2, 4.8]];
      for (let a = 90; a >= -250; a -= 20) { const r = 1.75 - ((90 - a) / 340) * 1.05; pts.push([14.2 + r * Math.cos(a * RAD), 3.05 + r * Math.sin(a * RAD)]); }
      for (let i = 0; i + 1 < pts.length; i++) L.cap(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 0.42, 0.42, def.light);
      const wx = t ? 5.6 : 6.6, wy = t ? 2.6 : 2.2;
      L.cap(wx, wy, wx + 3.2, wy, 0.38, 0.38, def.light); L.cap(wx + 3.2, wy, wx + 3.9, wy - 0.7, 0.38, 0.38, def.light);
      return (q) => q.on((m) => { m.ln([[7.4 + t * 0.6, 4.6], [14.2, 4.6]], WHITE); m.ln([[wx, wy - 0.2], [wx + 3.0, wy - 0.2]], WHITE); });
    });
  },
  icy(o) { // a crown of ice crystals
    const { t, def } = o, A = '#f4fdff', B = '#b4e4fa', C = '#7cc4ee';
    const spike = (x, top, w) => piece(o.hair, def.dark, (L) => {
      L.pg([[x - w, 6.4], [x - w * 0.55, top + 1.6], [x, top], [x + w * 0.55, top + 1.6], [x + w, 6.4]], B);
      L.on((q) => { q.pg([[x - w, 6.4], [x - w * 0.55, top + 1.6], [x, top], [x - 0.1, 6.4]], A); q.pg([[x + 0.45, top + 0.8], [x + w * 0.55, top + 1.6], [x + w, 6.4], [x + 0.45, 6.4]], C); });
    });
    spike(8.3, 2.9, 1.25); spike(15.7, 2.9, 1.25); spike(10.1, 2.0, 1.0); spike(13.9, 2.0, 1.0); spike(12, 0.9, 1.35);
    piece(o.hair, def.dark, (L) => { L.rr(6.8, 5.4, 10.4, 1.4, 0.6, 0.6, B); L.on((q) => { q.box(6.8, 5.4, 10.4, 0.5, A); [8.3, 12, 15.7].forEach((x) => q.box(x - 0.5, 5.9, 1, 0.5, '#58b0e8')); }); });
    piece(o.hair, null, (L) => { if (t) { sparkle(L, 5.0, 3.6, 1.2); sparkle(L, 18.8, 5.4, 0.9); } else sparkle(L, 18.2, 2.6, 1.0); });
  },
  shine(o) { // a halo and rays of light
    const { t, def } = o;
    piece(o.hair, null, (L) => {
      const rays = t ? [[-155, 1.5], [-90, 0.9], [-25, 1.5]] : [[-172, 1.3], [-128, 1.2], [-52, 1.2], [-8, 1.3]];
      rays.forEach(([a, len]) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); L.cap(12 + c * 6.2, 3.3 + s * 2.1, 12 + c * (6.2 + len), 3.3 + s * (2.1 + len * 0.55), 0.35, 0.25, t ? WHITE : '#fff3a0'); });
    });
    piece(o.hair, def.dark, (L) => {
      L.el(12, 3.3, 4.9, 1.65, '#ffe94d'); L.el(12, 3.3, 3.3, 0.6, null);
      return (q) => q.on((m) => { m.fill(0, 0, 24, 3.2, (u, v) => v < 3.2, '#fffbd0'); m.el(9.2, 2.3, 1.4, 0.4, WHITE, -0.2); });
    });
  },
  boulder(o) { // grey rocks on his head and shoulders
    const { def } = o, G = '#9aa0a8';
    const rock = (target, pts, crack) => piece(target, def.dark, (L) => { L.pg(pts, G); return (q) => q.on((m) => m.ln(crack, '#6a7078')); }, SOFT_R, soft);
    rock(o.hair, [[6.5, 6.5], [6.9, 4.5], [8.6, 3.6], [10.4, 4.3], [11.2, 6.5]], [[8.8, 3.9], [8.4, 5.2], [9.2, 6.2]]);
    rock(o.hair, [[10.9, 6.6], [11.6, 3.5], [13.9, 2.3], [16.5, 3.1], [17.6, 6.6]], [[14.2, 2.6], [13.6, 4.4], [14.6, 5.4], [14.2, 6.4]]);
    rock(o.shF, [[5.2, 18.3], [5.5, 16.4], [7.1, 15.6], [8.6, 16.5], [8.8, 18.3]], [[7.2, 15.9], [6.9, 17.2]]);
    rock(o.shN, [[15.2, 18.3], [15.4, 16.5], [16.9, 15.6], [18.5, 16.4], [18.8, 18.3]], [[17.0, 15.9], [16.7, 17.2]]);
  },
  ooma(o) { // a crown of three dinosaur feathers
    const { t, def } = o;
    const feather = (x, c, h, a) => piece(o.hair, def.dark, (L) => {
      const R = ([u, v]) => [x + u * Math.cos(a) + v * Math.sin(a), 6.3 + u * Math.sin(a) - v * Math.cos(a)]; // u across the feather, v along it
      L.pg([[-0.4, 0], [-1.05, h * 0.45], [-0.8, h * 0.8], [0, h], [0.8, h * 0.8], [1.05, h * 0.45], [0.4, 0]].map(R), c);
      return (q) => q.on((m) => { m.pg([[-1.1, h * 0.6], [1.1, h * 0.6], [0.9, h * 0.76], [-0.9, h * 0.76]].map(R), mix(c, INK, 0.38)); m.ln([R([0, 0.3]), R([0, h * 0.94])], mix(c, WHITE, 0.65)); });
    }, LIMB_R, soft);
    feather(8.5, '#e02a2a', 4.9, -0.32); feather(15.5, '#ffd23f', 4.9, 0.32); feather(12, '#2fb8a0', 5.4, t ? 0.1 : -0.06);
    piece(o.hair, def.dark, (L) => { L.rr(6.3, 5.3, 11.4, 1.5, 0.6, 0.6, BONE); L.on((q) => { q.box(6.3, 6.3, 11.4, 0.5, '#d8cdb0'); [8.6, 12, 15.4].forEach((x) => q.box(x - 0.5, 5.8, 1, 0.5, '#7a3a20')); }); });
  },
  kinno(o) { // a wreath of leaves, and a small harp in the raised hand
    const { t, def } = o, G = '#4fc23a', GL = '#9aee6a';
    [[6.6, 6.0, -0.5], [8.4, 5.3, 0.45], [10.3, 5.6, -0.4], [12.1, 5.1, 0.4], [13.9, 5.6, -0.4], [15.7, 5.2, 0.45], [17.4, 6.0, 0.6]].forEach(([x, y, a]) => piece(o.hair, def.dark, (L) => { L.el(x, y, 1.25, 0.7, G, a); L.on((q) => q.el(x - 0.2, y - 0.2, 0.6, 0.3, GL, a)); }));
    if (o.hand) { // the harp: a sound box, two curved arms, a bar across the top and four strings
      const cx = Math.min(o.hand[0] + 1.5, 20.7 - o.lean), hy = o.hand[1], W = '#a06a35', WL = '#d29a55';
      piece(o.held, def.dark, (L) => {
        L.rr(cx - 2.2, hy - 3.5, 4.4, 2.7, 0.9, 1.2, W);
        tube(L, [[cx - 1.7, hy - 3.2, 0.5], [cx - 2.25, hy - 5.6, 0.5], [cx - 1.7, hy - 8.0, 0.45]], W); tube(L, [[cx + 1.7, hy - 3.2, 0.5], [cx + 2.25, hy - 5.6, 0.5], [cx + 1.7, hy - 8.0, 0.45]], W);
        L.cap(cx - 2.3, hy - 8.2, cx + 2.3, hy - 8.2, 0.5, 0.5, WL);
        return (q) => { [-1.25, -0.5, 0.25, 1.0].forEach((dx, i) => q.box(cx + dx, hy - 7.7, 0.5, 4.3, i === 1 + t ? WHITE : '#ffe9a8')); q.on((m) => { m.box(cx - 1.6, hy - 3.4, 3.2, 0.5, WL); m.el(cx, hy - 2.0, 0.5, 0.5, '#5a3a18'); }); };
      }, LIMB_R, soft);
    } else if (t) piece(o.hair, def.dark, (L) => L.g(['..nnn', '..n.n', '..n..', '..n..', 'nnn..', 'nnn..'], { n: '#ffe9a8' }, 38, 5)); // a note floats up
  },
  magmara(o) { // hair of flowing magma
    const { t, def, tr } = o, A = '#ff5a1c', B = '#ffb03a', C = '#ffe98a', E = '#9a2408';
    const hot = (c, z) => (z > 0 ? B : z === -1 ? '#e03c10' : '#c22c0c');
    piece(o.back, E, (L) => { // a long lock down her back
      tube(L, [[6.8, 6.4, 1.3], [4.6, 8.6, 1.5], [3.8, 11.6, 1.4], [3.5 + tr[0] * 0.5, 14.2 + tr[1] * 0.5 + t * 0.5, 1.1], [3.2 + tr[0], 16.4 + tr[1] + t, 0.7]], A);
      return (q) => q.on((m) => { tube(m, [[5.4, 7.8, 0.3], [4.2, 9.8, 0.3], [3.7, 12.2, 0.25]], C); m.el(3.2 + tr[0], 16.5 + tr[1] + t, 0.45, 0.5, C); });
    }, LIMB_R, hot);
    piece(o.hair, E, (L) => {
      L.rr(5.2, 3.4, 13.6, 4.0, 2.8, 1.0, A);
      const drips = t ? [[6.3, 10.4, 0.95], [8.3, 8.4, 0.9], [10.3, 7.6, 0.85], [12.4, 8.0, 0.8], [14.6, 7.5, 0.9], [16.6, 7.9, 0.85], [17.8, 9.6, 0.75]] : [[6.3, 9.8, 0.95], [8.3, 8.0, 0.9], [10.3, 8.0, 0.85], [12.4, 7.5, 0.8], [14.6, 8.0, 0.9], [16.6, 7.6, 0.85], [17.8, 9.0, 0.75]];
      drips.forEach(([x, y, r]) => L.cap(x, 6.6, x, y, r, r * 0.8, A));
      return (q) => q.on((m) => {
        m.rr(6.4, 3.9, 10.8, 1.5, 1.4, 0.6, B); m.el(9.4, 4.4, 2.0, 0.45, C, -0.1); m.el(14.6, 4.5, 1.0, 0.3, C);
        drips.forEach(([x, y], i) => { m.box(x - 0.5, 5.6, 0.5, y - 6.0, B); if (i % 2 === (t ? 1 : 0)) m.box(x - 0.25, y - 0.4, 0.5, 0.5, C); });
      });
    }, { r: 1, b: 1 }, hot);
  },
  amber(o) { // a big cut amber gem with a little bug inside
    const { t, def } = o, H = '#fff3c0';
    piece(o.hair, def.dark, (L) => { L.rr(10.1, 6.0, 3.8, 1.0, 0.4, 0.4, '#c9780e'); L.on((q) => q.box(10.1, 6.0, 3.8, 0.5, '#ffd45a')); });
    piece(o.hair, def.dark, (L) => {
      L.pg([[8.9, 3.8], [10.4, 1.2], [13.6, 1.2], [15.1, 3.8], [13.3, 6.4], [10.7, 6.4]], '#ffb81c');
      L.on((q) => {
        q.pg([[8.9, 3.8], [10.7, 4.2], [13.3, 4.2], [15.1, 3.8], [13.3, 6.4], [10.7, 6.4]], '#e0900f'); // the lower faces
        q.pg([[12.0, 4.2], [13.3, 4.2], [15.1, 3.8], [13.3, 6.4], [12.0, 6.4]], '#c9780e');
        q.pg([[10.4, 1.2], [13.6, 1.2], [13.1, 2.4], [10.9, 2.4]], '#ffe08a'); // the flat top
        q.pg([[8.9, 3.8], [10.4, 1.2], [10.9, 2.4], [10.7, 4.2]], '#ffd45a'); q.pg([[13.6, 1.2], [15.1, 3.8], [13.3, 4.2], [13.1, 2.4]], '#f0a418');
        q.ln([[9.6, 3.4], [10.5, 1.8]], H); q.box(11, 1.5, 1, 0.5, WHITE);
        q.g(['b..b', '.bb.', 'b..b'], { b: '#8a4a00' }, 22, 5); // the bug
      });
    });
    piece(o.hair, null, (L) => { if (t) { sparkle(L, 7.2, 2.6, 1.3, H); sparkle(L, 16.9, 1.9, 1.0); } else sparkle(L, 16.6, 2.4, 1.1, H); });
  },
};

// ---------------------------------------------------------------- putting a frame together
function drawFrame(id, def, f) {
  const P = POSES[f], pal = palette(id, def), out = new HPX(FW, FH);
  const by = P.by || 0, lean = P.lean || 0, t = P.t;
  const put = (L, dx = 0, dy = 0) => out.stamp(L, Math.round(dx * 2) - MG, Math.round(dy * 2) - MG);
  const ax = lean * 0.76, hx = lean; // how far the shoulders and the head lean
  const o = { id, def, pal, P, t, lean, tr: P.tr || [0, 0], back: new Lay(), hair: new Lay(), held: new Lay(), fx: new Lay(), shF: new Lay(), shN: new Lay(), hand: null };

  const near = drawArm(P.armN, NSH, false, pal), far = drawArm(P.armF, FSH, true, pal);
  if (P.item) o.hand = [near.h[0] + ax - hx, near.h[1]]; // where the raised hand is, measured the way the head layers are
  if (TOP[id]) TOP[id](o);
  else if (def.topper) { // a hero this file does not know: use the simple topper it brought, doubled
    const old = new PX(FW, FH);
    def.topper(old, 0, t, { armF: P.item ? 'wave' : 'down' }, def);
    old.outline(def.dark);
    o.hair.stamp(bevel(double(old)), MG, MG);
  }

  put(o.back, hx, by);
  if (!P.armF.over) put(far.L, ax, by);
  put(o.shF, ax, by);
  put(drawLeg(P.legF, FHIP, true, pal, P, by));
  put(drawLeg(P.legN, NHIP, false, pal, P, by));
  put(drawBody(o), 0, by);
  put(drawHead(o), hx, by);
  put(o.hair, hx, by);
  if (P.armF.over) put(far.L, ax, by);
  put(o.held, hx, by);
  put(near.L, ax, by);
  put(o.shN, ax, by);
  put(o.fx, hx, by);
  return out;
}

const cache = new Map();
/** The 17 frames of one hero, each an HPX(24, 30). See the list of poses above. */
export function heroFrames(id) {
  let fr = cache.get(id);
  if (!fr) { const def = HEROES[id]; fr = POSES.map((_, f) => drawFrame(id, def, f)); cache.set(id, fr); }
  return fr;
}

/** Make the texture 'hero_<id>' and the animations of every hero (replaces the simpler pictures if they are already there). */
export function makeHeroTexturesHD(scene) {
  for (const id of HERO_ORDER) {
    const key = 'hero_' + id;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    sheet(scene, key, heroFrames(id));
    const f = (...n) => n.map((i) => ({ key, frame: i }));
    const anim = (name, frames, frameRate, repeat) => { const k = id + '_' + name; if (scene.anims.exists(k)) scene.anims.remove(k); scene.anims.create({ key: k, frames, frameRate, repeat }); };
    anim('idle', f(0, 1), 3, -1);
    anim('walk', f(2, 10, 3, 11, 4, 12, 5, 13), 14, -1);
    anim('jump', f(6), 1, 0);
    anim('fall', f(7), 1, 0);
    anim('cast', f(8), 1, 0);
    anim('hurt', f(9), 1, 0);
    anim('fly', f(14), 1, 0);
    anim('cheer', f(15, 0), 4, -1);
    anim('charge', f(16), 1, 0);
  }
}
