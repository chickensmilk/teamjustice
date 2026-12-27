// Dinosaurs for the prehistoric stage of Traveling Through Time. Everything is drawn in code at the
// sharper size (HPX: coordinates in game units, painted twice as fine). All animals face right and
// stand on the bottom row of their frame.
import { HPX, sheet, shade, mix, rng } from '../gfx/px.js';

const INK = '#141424';
const M = '#ffffff'; // colour used when drawing a mask

// ---------------------------------------------------------------- drawing helpers
/** A picture layer. `on(fn)` paints only on top of what is already there (never over ink). */
class Lay extends HPX {
  set(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    const i = y * this.w + x;
    if (this.clip && (!this.d[i] || this.d[i] === INK)) return this;
    this.d[i] = c;
    return this;
  }
  on(fn) { const was = this.clip; this.clip = true; fn(this); this.clip = was; return this; }
}

const tones = new Map();
/** Lighter (f > 1) or darker (f < 1) version of a colour. */
function sh(c, f) {
  const k = c + f;
  let v = tones.get(k);
  if (!v) { v = f > 1 ? mix(c, '#fff4d6', Math.min(1, f - 1)) : shade(c, f); tones.set(k, v); }
  return v;
}
/** Tilted ellipse in game units (a = angle of the rx axis, clockwise on screen). */
function tell(p, cx, cy, rx, ry, a, c) {
  cx *= 2; cy *= 2; rx *= 2; ry *= 2;
  const co = Math.cos(a), si = Math.sin(a), R = Math.ceil(Math.max(rx, ry)) + 1;
  for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) {
    for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
      const dx = x - cx, dy = y - cy, u = (dx * co + dy * si) / rx, v = (-dx * si + dy * co) / ry;
      if (u * u + v * v <= 1) p.set(x, y, c);
    }
  }
  return p;
}
/** Smooth path through [x, y, radius] points. */
function path(pts) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 2.5));
    for (let s = 0; s < n; s++) {
      const t = s / n, t2 = t * t, t3 = t2 * t;
      const cr = (k) => 0.5 * (2 * b[k] + (-a[k] + c[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t3);
      out.push([cr(0), cr(1), b[2] + (c[2] - b[2]) * t]);
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}
/** A soft tube along a path whose thickness follows the radii. */
function tube(p, pts, c) {
  for (const [x, y, r] of path(pts)) { if (r < 0.3) p.D(x, y, c); else p.E(x, y, r, r, c); }
  return p;
}
function rot(pts, ox, oy, a) {
  const co = Math.cos(a), si = Math.sin(a);
  return pts.map(([x, y]) => [ox + (x - ox) * co - (y - oy) * si, oy + (x - ox) * si + (y - oy) * co]);
}
/** Light from above: the top edge of every shape gets lighter bands, the underside darker ones. Bands are [pixels deep, factor]. */
function rim(p, tops, bots) {
  const s = p.d.slice(), w = p.w, h = p.h;
  const mt = tops.length ? tops[tops.length - 1][0] : 0, mb = bots.length ? bots[bots.length - 1][0] : 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x, c = s[i];
      if (!c || c === INK) continue;
      let f = 0, dt = 0;
      while (dt < mt && y - dt - 1 >= 0 && s[i - (dt + 1) * w]) dt++;
      if (dt < mt) { for (const [n, k] of tops) if (dt < n) { f = k; break; } }
      else {
        let db = 0;
        while (db < mb && y + db + 1 < h && s[i + (db + 1) * w]) db++;
        if (db < mb) for (const [n, k] of bots) if (db < n) { f = k; break; }
      }
      if (f) p.d[i] = sh(c, f);
    }
  }
  return p;
}
/** Colour the top (or bottom) part of every column: a back colour or a belly colour that follows the shape. */
function band(p, c, frac, max, fromTop, x0 = 0, x1 = 1e9) {
  const w = p.w, h = p.h;
  for (let x = Math.max(0, Math.round(x0 * 2)); x < Math.min(w, Math.round(x1 * 2)); x++) {
    let a, b;
    if (fromTop) { a = 0; while (a < h && !p.d[a * w + x]) a++; if (a >= h) continue; b = a; while (b + 1 < h && p.d[(b + 1) * w + x]) b++; }
    else { b = h - 1; while (b >= 0 && !p.d[b * w + x]) b--; if (b < 0) continue; a = b; while (a > 0 && p.d[(a - 1) * w + x]) a--; }
    const n = Math.round(Math.min(max * 2, (b - a + 1) * frac));
    for (let k = 0; k < n; k++) {
      const y = fromTop ? a + k : b - k;
      if (k === n - 1 && ((x + y) & 1)) continue; // ragged edge
      if (p.d[y * w + x] !== INK) p.d[y * w + x] = c;
    }
  }
  return p;
}
/** Lighten or darken whatever is already painted, wherever `draw` paints on a mask. */
function tint(p, f, draw) {
  const m = new Lay(p.lw, p.lh);
  draw(m);
  for (let i = 0; i < m.d.length; i++) if (m.d[i] && p.d[i] && p.d[i] !== INK) p.d[i] = sh(p.d[i], f);
  return p;
}
function mottle(p, rnd, n, f, r0, r1, x0, y0, x1, y1) {
  return tint(p, f, (m) => { for (let i = 0; i < n; i++) { const r = r0 + rnd() * (r1 - r0); m.E(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), r, r * (0.5 + rnd() * 0.4), M); } });
}
/** A scaly texture: small staggered marks. */
function scaly(p, step, f, len = 1) {
  const w = p.w, h = p.h, half = step >> 1;
  for (let y = 0; y < h; y += half) {
    const off = (y / half) & 1 ? half : 0;
    for (let x = off; x < w; x += step) for (let k = 0; k < len; k++) { const i = y * w + x + k; if (x + k < w && p.d[i] && p.d[i] !== INK) p.d[i] = sh(p.d[i], f); }
  }
  return p;
}
function topAt(p, x) { let y = 0; while (y < p.h && !p.d[y * p.w + x]) y++; return y < p.h ? y : -1; }
/** Dark stripes that hang down from the back. */
function stripes(p, rnd, x0, x1, step, len0, len1, wid, slant, f) {
  return tint(p, f, (m) => {
    for (let x = x0; x < x1; x += step * (0.75 + rnd() * 0.5)) {
      const t = topAt(p, Math.round(x * 2));
      if (t < 0) continue;
      const y = t / 2, len = len0 + rnd() * (len1 - len0), w2 = wid * (0.7 + rnd() * 0.6) / 2;
      m.P([[x - w2, y - 1], [x + w2, y - 1], [x + slant * len + w2 * 0.4, y + len * 0.6], [x + slant * len, y + len], [x + slant * len - w2 * 0.6, y + len * 0.55]], M);
    }
  });
}
/** Stack layers into one finished frame (offsets in game units). */
function frame(w, h, layers) {
  const out = new HPX(w, h);
  for (const l of layers) { if (!l) continue; if (Array.isArray(l)) out.stamp(l[0], Math.round(l[1] * 2), Math.round(l[2] * 2)); else out.stamp(l); }
  return out;
}
/** Where a walking foot is: [how far forward, how high], phase 0..1 (first half on the ground sliding back, second half swinging forward). */
function gait(ph, stride, lift) {
  ph = ((ph % 1) + 1) % 1;
  if (ph < 0.5) return [stride * (1 - 4 * ph), 0];
  const u = (ph - 0.5) * 2;
  return [stride * (-1 + 2 * u), Math.sin(Math.PI * u) * lift];
}
/** Knee (or elbow) of a two-bone leg from hip to foot. bend 1 = joint points forward, -1 = backward. */
function ik(hx, hy, fx, fy, a, b, bend) {
  let dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy);
  const far = a + b - 0.05;
  if (d > far) { dx *= far / d; dy *= far / d; d = far; }
  d = Math.max(d, Math.abs(a - b) + 0.05);
  const al = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))), ang = Math.atan2(dy, dx) - bend * al;
  return [hx + Math.cos(ang) * a, hy + Math.sin(ang) * a, hx + dx, hy + dy];
}
function lighter(p, t) { for (let i = 0; i < p.d.length; i++) if (p.d[i] && p.d[i] !== INK) p.d[i] = mix(p.d[i], '#ffffff', t); return p; }

// ---------------------------------------------------------------- helpers for moving parts
const TAU = Math.PI * 2;
/** Snap to a whole screen pixel (half a game unit): a part that bobs then keeps exactly the same shape. */
const snap = (v) => Math.round(v * 2) / 2;
const clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v));
/** A point part-way (u) along a limb from a to b, pushed v game units to its side. */
function along(ax, ay, bx, by, u, v = 0) {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1;
  return [ax + dx * u - (dy / d) * v, ay + dy * u + (dx / d) * v];
}
function botAt(p, x) { let y = p.h - 1; while (y >= 0 && !p.d[y * p.w + x]) y--; return y; }
/** Light from the left: the left edge of every shape gets lighter bands, the right edge darker ones. Bands are [pixels deep, factor]. */
function side(p, lefts, rights) {
  const s = p.d.slice(), w = p.w, h = p.h;
  const ml = lefts.length ? lefts[lefts.length - 1][0] : 0, mr = rights.length ? rights[rights.length - 1][0] : 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x, c = s[i];
      if (!c || c === INK) continue;
      let f = 0, dl = 0;
      while (dl < ml && x - dl - 1 >= 0 && s[i - dl - 1]) dl++;
      if (dl < ml) { for (const [n, k] of lefts) if (dl < n) { f = k; break; } }
      else {
        let dr = 0;
        while (dr < mr && x + dr + 1 < w && s[i + dr + 1]) dr++;
        if (dr < mr) for (const [n, k] of rights) if (dr < n) { f = k; break; }
      }
      if (f) p.d[i] = sh(c, f);
    }
  }
  return p;
}
/** Rub out the outline in the upper part of a layer, so a limb grows out of the body instead of sitting on it. */
function unink(p, yMax, ink = INK) {
  for (let y = 0; y < Math.min(p.h, Math.round(yMax * 2)); y++) for (let x = 0; x < p.w; x++) if (p.d[y * p.w + x] === ink) p.d[y * p.w + x] = null;
  return p;
}
/** The frames of one loop: fn(i) draws frame i of n. */
const cycle = (n, fn) => () => Array.from({ length: n }, (_, i) => fn(i));

// How many pictures each loop has. The walkers take a step with each foot over the loop, so every foot is
// seen leaving the ground, swinging forward and coming down again a little at a time.
const RAPTOR_N = 8, TRIKE_N = 8, ANKY_N = 8, PTERO_N = 6, BRONTO_N = 6, REX_N = 6;

// ---------------------------------------------------------------- velociraptor (36 x 24)
const RAP = { rus: '#b25c28', sand: '#dba75e', cream: '#f6e6bd', dark: '#7a3a1a', tip: '#3a2318', skin: '#c7a660', claw: '#f3ecd4', eye: '#ffd640', mouth: '#8a2a34' };

function raptorLeg(hx, hy, ph, far) {
  const C = RAP, p = new Lay(36, 24), col = (c) => (far ? sh(c, 0.7) : c);
  const [dx, up] = gait(ph, 4.8, 3.6), s = Math.min(1, up / 2.4);        // s: 0 with the foot on the ground .. 1 swinging forward
  const tx = hx + 1 + dx, ty = 23 - up;                                   // ball of the foot
  const ax = tx - (1.4 + 1.4 * s), ay = ty - (3.6 - 1.4 * s);             // ankle
  const [kx, ky] = ik(hx, hy, ax, ay, 4.2, 4.8, 1);
  tube(p, [[hx, hy, 2.3], [kx, ky, 1.5]], col(C.rus));                    // feathered thigh
  p.P([[hx - 2.2, hy], [kx - 2.4, ky + 1.6], [kx - 0.6, ky + 0.4]], col(C.rus));   // feather tuft behind the knee
  tube(p, [[kx, ky, 1.1], [ax, ay, 0.6]], col(C.skin));
  tube(p, [[ax, ay, 0.6], [tx, ty, 0.6]], col(C.skin));
  const droop = 0.5 + 0.5 * s;
  p.P([[tx - 0.6, ty - 0.4], [tx + 1.6, ty - 0.2 + droop * 0.4], [tx + 3.2, ty + droop + 0.4], [tx - 0.6, ty + 1 - 0.4 * s]], col(C.skin));   // toes
  tint(p, 0.78, (m) => {   // the scaly bands of a bird's leg
    for (const [x0, y0, x1, y1, us] of [[kx, ky, ax, ay, [0.44, 0.66, 0.88]], [ax, ay, tx, ty, [0.4, 0.75]]]) {
      for (const u of us) { const [a, b] = along(x0, y0, x1, y1, u, -1.3), [c, d] = along(x0, y0, x1, y1, u, 1.3); m.L(a, b, c, d, M, 0.5); }
    }
  });
  rim(p, [[1, 1.16]], [[1, 0.8]]);
  p.on((q) => {
    q.L(hx - 1.4, hy + 1, kx - 1.4, ky + 0.6, col(C.dark), 0.5);                                  // feather shafts on the thigh
    const [fx, fy] = along(hx, hy, kx, ky, 0.5, -0.9), [gx, gy] = along(hx, hy, kx, ky, 0.95, -0.4);
    q.L(fx, fy, gx, gy, col(sh(C.rus, 1.2)), 0.5);
    q.D(kx - 2, ky + 1.5, col(C.cream));                                                          // pale tip of the tuft
    q.L(tx + 0.6, ty + 0.4, tx + 2.4, ty + 0.4 + droop * 0.5, col(sh(C.skin, 0.7)), 0.5);         // the gap between the two toes
  });
  p.outline(INK);
  p.D(tx + 3, ty + droop + 0.5, col(C.claw));                                                     // toe claw
  // the raised sickle claw: held high and clear while the foot is down, tucked small while the foot swings forward
  if (s < 0.5) {
    for (const [x, y] of [[0.5, -1], [0.5, -1.5], [1, -2], [1.5, -2], [2, -1.5]]) p.D(tx + x, ty + y, col(C.claw));
    for (const [x, y] of [[2.5, -1], [1, -1.5], [1.5, -1.5], [1, -2.5], [1.5, -2.5], [2, -2], [0, -2]]) p.D(tx + x, ty + y, INK);
  } else p.on((q) => { q.D(tx + 1, ty - 0.5, col(C.claw)); q.D(tx + 1.5, ty - 1, col(C.claw)); });
  return p;
}
/** A small feathered arm, folded back like a wing, with a clawed hand at the front. */
function raptorWing(sx, sy, ang, far) {
  const C = RAP, p = new Lay(36, 24), col = (c) => (far ? sh(c, 0.7) : c);
  const R = (pts) => rot(pts.map(([x, y]) => [sx + x, sy + y]), sx, sy, ang);
  const fan = [[1.2, -0.9], [1.7, 1.2], [0.4, 2.6], [-2, 2.7], [-4.4, 3.5], [-4, 2.3], [-6.2, 2.8], [-5.6, 1.5], [-7.6, 1.3], [-5.2, -0.1], [-2, -1.2]];
  const shrink = (k) => fan.map(([x, y]) => [0.8 + (x - 0.8) * k, 0.2 + (y - 0.2) * (k * 0.9)]);
  p.P(R(fan), col(C.tip));
  p.P(R(shrink(0.8)), col(C.cream));
  p.P(R(shrink(0.62)), col(C.rus));
  p.P(R(shrink(0.34)), col(sh(C.rus, 1.16)));
  const [[wx, wy], [cx, cy]] = R([[1, 2.2], [2.6, 3.4]]);
  p.L(wx, wy, cx, cy, col(C.skin), 0.6);
  p.outline(INK);
  p.D(cx + 0.5, cy + 0.5, col(C.claw)); p.D(cx + 0.5, cy, col(C.claw));
  return p;
}
/** Body, tail and head, drawn at rest height. w: how far the tail fan swings, j: how far the jaw hangs open. */
function raptorBody(w, j) {
  const C = RAP, p = new Lay(36, 24), b = 0, ty = w;
  // tail fan of feathers
  p.P([[7, 9 + ty], [4, 6.6 + ty], [1.6, 5.4 + ty], [2, 7 + ty], [0.2, 7.4 + ty], [1.4, 8.8 + ty], [0, 10 + ty], [1.4, 10.8 + ty], [0.4, 12.4 + ty], [2.2, 12.2 + ty], [2, 13.8 + ty], [4.4, 12.6 + ty], [7, 11 + ty]], C.rus);
  p.on((q) => {
    q.R(0, 0, 1.8, 24, C.tip); q.R(1.8, 0, 0.8, 24, C.cream);
    for (const [x, y] of [[1.6, 5.4], [0.2, 7.4], [0, 10], [0.4, 12.4], [2, 13.8]]) q.L(x + 1, y + ty + (10 - y) * 0.12, 6.4, 10 + ty, C.dark, 0.5);
  });
  // head crest
  p.P([[25.6, 4 + b], [21.6, 0.8 + b], [23.4, 3 + b], [20.6, 2.6 + b], [23, 4.4 + b], [21, 5.2 + b], [25, 6.2 + b]], C.rus);
  p.on((q) => { q.L(21.6, 0.8 + b, 22.6, 1.8 + b, C.tip, 0.5); q.L(20.6, 2.6 + b, 21.8, 3 + b, C.tip, 0.5); q.L(21, 5.2 + b, 22, 5.2 + b, C.tip, 0.5); });
  const fancy = p.d.slice();
  // body
  const body = new Lay(36, 24);
  tube(body, [[14.5, 11.6 + b, 2.4], [9.5, 10.5 + b + w * 0.5, 1.4], [5, 9.9 + ty, 0.8]], C.sand);
  tell(body, 16.5, 12.2 + b, 6.4, 3.9, -0.14, C.sand);
  body.E(14.4, 12 + b, 3.7, 3.5, C.sand); body.E(20, 11.6 + b, 3.3, 3.3, C.sand);
  for (const [x, y] of [[12, 8.6], [14.6, 8.2], [17.4, 7.8], [22.6, 7.4], [23.8, 5.6]]) body.P([[x, y + b + 1.6], [x - 1.6, y + b - 0.2], [x + 1.4, y + b + 0.8]], C.sand);   // ruffled feathers along the back
  body.P([[20, 14 + b], [22.6, 15.6 + b], [22.4, 13 + b]], C.sand);                                 // chest fluff
  tube(body, [[21, 10.8 + b, 2.7], [23.7, 8.2 + b, 1.9], [25.7, 5.8 + b, 1.6]], C.sand);
  body.P([[26, 6 + b], [33.8, 6.7 + b + j], [33.4, 7.5 + b + j], [26.4, 7.9 + b]], C.sand);         // lower jaw
  body.E(27.1, 5 + b, 2.4, 2.1, C.sand);
  body.P([[26.5, 3 + b], [30.5, 3.2 + b], [34.4, 4.7 + b], [34.8, 6 + b], [28, 6.6 + b]], C.sand);
  band(body, C.rus, 0.5, 4, true);
  band(body, C.cream, 0.34, 3, false);
  tint(body, 0.78, (m) => {
    for (const x of [7, 9.5, 12, 15, 18]) m.L(x, 8 + b, x - 1, 12 + b, M, 0.5);
    m.L(21.6, 8.4 + b, 20.8, 11 + b, M, 0.5); m.L(23.6, 6.6 + b, 22.8, 8.6 + b, M, 0.5);            // the same barring carries on up the neck
  });
  tint(body, 1.16, (m) => { for (const [x, y] of [[13, 11], [16, 10.4], [19, 10.2], [14.6, 12.4], [17.6, 12], [22.4, 10.2], [24.2, 7.8], [10.6, 10.4]]) { m.D(x, y + b, M); m.D(x + 0.5, y + 0.5 + b, M); } });   // feather flecks
  tint(body, 0.9, (m) => { for (const [x, y] of [[12.6, 14.4], [15, 15], [17.6, 15], [20.2, 14.4], [22.4, 12.4], [23.8, 10.4]]) { m.D(x, y + b, M); m.D(x - 0.5, y + 0.5 + b, M); } });   // soft down on the belly and throat
  rim(body, [[1, 1.16]], [[1, 0.82]]);
  body.P([[28.6, 6.3 + b], [33.6, 6.4 + b], [33.5, 6.6 + b + j], [28.6, 6.9 + b]], C.mouth);        // hungry open mouth
  for (const x of [30, 31.5, 33]) body.D(x, 6.3 + b, '#ffffff');
  body.R(28, 4 + b, 1, 1, C.eye); body.D(28.5, 4 + b, INK); body.D(28.5, 4.5 + b, INK);
  body.L(27.4, 3.4 + b, 29.2, 3.8 + b, C.dark, 0.5);
  body.D(33.5, 5 + b, C.dark);
  p.stamp(body);
  for (let i = 0; i < fancy.length; i++) if (fancy[i] && !body.d[i]) p.d[i] = fancy[i];
  return p.outline(INK);
}
function raptor(i) {
  const t = i / RAPTOR_N, ph = (i + 0.5) / RAPTOR_N, hx = 15.2;
  const b = snap(0.5 + 0.5 * Math.cos(2 * TAU * t)), hy = 14.2 + b;      // the body dips as each foot takes the weight
  return frame(36, 24, [
    raptorLeg(hx + 1, hy - 0.3, ph + 0.5, true),
    [raptorBody(-0.6 * Math.sin(TAU * t), 0.7 + 0.2 * Math.cos(2 * TAU * t)), 0, b],
    raptorLeg(hx, hy, ph, false),
    raptorWing(21.6, 11.4 + b, 0.22 * Math.cos(TAU * t), false),
  ]);
}

// ---------------------------------------------------------------- big four-legged walkers
/** A pillar leg with a flat foot. o: { a, b, r0, r1, r2, stride, lift, bend, fh, col, toe }. Returns where its joints ended up. */
function pillarLeg(p, hx, hy, ground, ph, o) {
  const [dx, up] = gait(ph, o.stride, o.lift);
  const [kx, ky, ex, ey] = ik(hx, hy, hx + (o.fx || 0) + dx, ground - o.fh - up, o.a, o.b, o.bend);
  tube(p, [[hx, hy, o.r0], [kx, ky, o.r1]], o.col);
  tube(p, [[kx, ky, o.r1], [ex, ey, o.r2]], o.col);
  const fw = o.r2 + (o.toe || 1), top = ey - 0.5, bot = ground - up;
  p.R(ex - o.r2, top, o.r2 + fw, bot - top, o.col);
  p.E(ex + fw - 1, bot - 1.2, 1.4, 1.2, o.col);
  return { hx, hy, kx, ky, ex, ey, bot, fw, o };
}
/** Skin that travels with a pillar leg: creases at the knee and above the foot, and a few lighter and darker scales on the thigh. */
function legSkin(p, g) {
  const { hx, hy, kx, ky, ex, ey, o } = g, k = o.bend;
  tint(p, 0.8, (m) => {
    m.L(kx - k * o.r1 * 0.9, ky - 0.9, kx + k * o.r1 * 0.3, ky + 0.1, M, 0.5);
    m.L(kx - k * o.r1 * 0.8, ky + 1, kx + k * o.r1 * 0.1, ky + 1.7, M, 0.5);
    m.L(ex - o.r2, ey - 1.4, ex + o.r2 * 0.5, ey - 1, M, 0.5);
    m.L(ex - o.r2, ey + 0.4, ex + o.r2 * 0.9, ey + 0.8, M, 0.5);
  });
  tint(p, 1.12, (m) => { for (const [u, v, r] of [[0.2, -1.6, 1.3], [0.62, 1.2, 1.1], [0.95, -1, 0.9]]) { const [x, y] = along(hx, hy, kx, ky, u, v * o.r0 / 5); m.E(x, y, r, r * 0.7, M); } });
  tint(p, 0.88, (m) => { for (const [u, v, r] of [[0.4, 1.9, 1.1], [0.75, -1.5, 1]]) { const [x, y] = along(hx, hy, kx, ky, u, v * o.r0 / 5); m.E(x, y, r, r * 0.7, M); } });
}
/** Toenails along the front of a pillar foot, each with a shadowed side. */
function nails(p, g, c, n = 3) {
  for (let i = 0; i < n; i++) { const x = g.ex + g.fw - 0.5 - i * 1.6; p.R(x, g.bot - 1.5, 1, 1.5, c); p.R(x + 0.5, g.bot - 1, 0.5, 1, sh(c, 0.82)); }
}

// ---------------------------------------------------------------- triceratops (80 x 48)
const TRI = { base: '#7a8250', dark: '#545a37', light: '#a1a76c', belly: '#d0c797', patch: '#a6663c', edge: '#d3be86', horn: '#f1e7c8', hornD: '#b9a67c', beak: '#dcbc6a', beakD: '#a8894a' };

function trikeLegs(ph, far, b) {
  const C = TRI, p = new Lay(80, 48), col = far ? sh(C.base, 0.68) : C.base, off = far ? 3.5 : 0;
  if (far) ph += 0.5;
  const o = { stride: 4.2, lift: 3, fh: 3, col, toe: 1.6 };
  const hind = pillarLeg(p, 21 + off, 30 + b, 48, ph, { ...o, a: 8.3, b: 8.3, r0: 5.4, r1: 3.7, r2: 3.2, bend: 1 });
  const fore = pillarLeg(p, 46 + off, 31 + b, 48, ph + 0.25, { ...o, a: 7.6, b: 7.6, r0: 4.3, r1: 3.4, r2: 3, bend: -1 });
  scaly(p, 4, 0.9);
  legSkin(p, hind); legSkin(p, fore);
  rim(p, [[1, 1.12]], [[2, 0.8]]);
  side(p, [[1, 1.1]], [[2, 0.88]]);
  const nail = far ? sh(C.horn, 0.7) : C.horn;
  nails(p, hind, nail); nails(p, fore, nail);
  p.outline(INK);
  return far ? p : unink(p, 31.5 + b);
}
/** Body and tail, drawn at rest height. w: how far the tail tip swings. */
function trikeBody(w) {
  const C = TRI, p = new Lay(80, 48), rnd = rng(71), b = 0;
  tube(p, [[1.5, 34.5 + b + w, 0.8], [6, 33 + b + w * 0.6, 2.4], [13, 29.8 + b + w * 0.15, 5.6], [22, 26 + b, 10]], C.base);
  tell(p, 33, 25 + b, 21.5, 12.5, -0.05, C.base);
  p.E(23.5, 26 + b, 12, 12, C.base);
  p.E(45, 26.5 + b, 11, 11.5, C.base);
  band(p, C.dark, 0.2, 4, true);
  band(p, C.belly, 0.3, 7, false);
  stripes(p, rnd, 6, 52, 6, 5, 9, 2.4, -0.25, 0.82);
  mottle(p, rnd, 26, 1.1, 0.8, 1.6, 6, 16, 52, 34);
  mottle(p, rnd, 16, 0.88, 0.8, 1.5, 6, 16, 52, 36);
  scaly(p, 4, 0.9);
  tint(p, 0.9, (m) => { for (let x = 8; x <= 46; x += 3.4) { const y = botAt(p, Math.round(x * 2)) / 2; m.L(x, y, x - 0.8, y - 3, M, 0.5); } });   // belly creases
  rim(p, [[2, 1.2], [4, 1.08]], [[2, 0.76], [5, 0.9]]);
  tint(p, 0.84, (m) => { m.L(40, 16 + b, 41.5, 33 + b, M, 0.5); m.L(27, 30 + b, 30.5, 36 + b, M, 0.5); });   // shoulder and thigh folds
  return p.outline(INK);
}
/** The head, drawn at rest height: [frill, far horn, face]. */
function trikeHead() {
  const C = TRI, n = 0, rnd = rng(9);
  // far brow horn
  const back = new Lay(80, 48);
  tube(back, [[61.6, 18.8 + n, 1.6], [66, 12.4 + n, 1.1], [71.4, 6.8 + n, 0.4]], C.hornD);
  back.outline(INK);
  const p = new Lay(80, 48), A = -1.92, co = Math.cos(A), si = Math.sin(A), fx = 57, fy = 15.6 + n;
  // frill with its edge of small bony bumps
  for (let t = -2.5; t <= 1.5; t += 0.31) { const u = Math.cos(t) * 13.6, v = Math.sin(t) * 9.4; p.E(fx + u * co - v * si, fy + u * si + v * co, 1.3, 1.3, C.edge); }
  tell(p, fx, fy, 13.5, 9.2, A, C.edge);
  tell(p, fx + 0.2, fy + 0.3, 12, 7.9, A, C.base);
  tell(p, fx - 0.6, fy - 1.8, 7.4, 4.6, A, C.patch);
  tell(p, fx - 0.6, fy - 1.8, 5, 2.6, A, sh(C.patch, 0.8));
  mottle(p, rnd, 10, 1.14, 0.6, 1.1, 46, 4, 66, 26);
  tint(p, 0.84, (m) => { for (let t = -2.2; t <= 1.2; t += 0.42) { const u = Math.cos(t), v = Math.sin(t); m.L(fx + (u * 8.5) * co - (v * 5.6) * si, fy + (u * 8.5) * si + (v * 5.6) * co, fx + (u * 11.8) * co - (v * 7.8) * si, fy + (u * 11.8) * si + (v * 7.8) * co, M, 0.5); } });
  rim(p, [[2, 1.14]], [[2, 0.82]]);
  // face
  const face = new Lay(80, 48);
  face.P([[55.5, 21 + n], [61, 17.6 + n], [68.5, 18.6 + n], [74, 21.6 + n], [77.2, 25.4 + n], [79.2, 29.6 + n], [78.6, 32 + n], [76.4, 30.2 + n], [73.5, 31.6 + n], [70.5, 34.2 + n], [64.5, 36 + n], [58.5, 35 + n], [55, 30 + n]], C.base);
  face.E(60.5, 29 + n, 5.6, 6.2, C.base);
  face.E(66, 22.4 + n, 4.5, 4, C.base);
  band(face, C.belly, 0.26, 4, false, 54, 72);
  face.on((q) => {   // beak
    q.P([[74.2, 20 + n], [80, 24 + n], [80, 34 + n], [77, 34 + n], [75, 29 + n], [74.6, 25 + n]], C.beak);
    q.P([[70.6, 32.4 + n], [74, 31 + n], [76, 30.4 + n], [76, 36 + n], [70, 36 + n]], C.beak);
    q.L(76.5, 26 + n, 79, 30 + n, C.beakD, 0.5);
  });
  mottle(face, rnd, 8, 1.12, 0.6, 1, 56, 20, 73, 34);
  scaly(face, 4, 0.9);
  rim(face, [[2, 1.18]], [[2, 0.8]]);
  face.L(76.2, 30.2 + n, 72.5, 31.6 + n, INK, 0.5); face.L(72.5, 31.6 + n, 68.6, 31.2 + n, INK, 0.5); face.D(68, 30.8 + n, INK);   // gentle smile
  face.E(60.4, 33.6 + n, 1.5, 1.2, C.edge);                              // cheek horn
  face.D(75.5, 25 + n, INK); face.D(76, 25 + n, INK);                    // nostril
  face.E(66.2, 23.6 + n, 2.3, 2.2, sh(C.base, 1.22));                    // eye
  face.E(66.3, 23.8 + n, 1.4, 1.5, INK);
  face.D(65.8, 23 + n, '#ffffff'); face.D(66.3, 23 + n, '#ffffff'); face.D(65.8, 23.5 + n, '#ffffff');
  face.L(63.8, 22 + n, 66.2, 21.2 + n, C.dark, 0.5); face.L(66.2, 21.2 + n, 68.4, 22 + n, C.dark, 0.5);   // calm eyelid
  tube(face, [[72.6, 22 + n, 1.5], [74.2, 19.4 + n, 0.9], [75.2, 16.6 + n, 0.3]], C.horn);                 // nose horn
  tube(face, [[64.5, 18.6 + n, 1.8], [70, 12.6 + n, 1.2], [76.4, 7.4 + n, 0.4]], C.horn);                  // brow horn
  tint(face, 0.8, (m) => { m.L(65, 19.8 + n, 70.4, 13.8 + n, M, 0.5); m.L(70.4, 13.8 + n, 76, 9 + n, M, 0.5); m.L(73.8, 21.6 + n, 75, 18.6 + n, M, 0.5); m.E(64.6, 19 + n, 1.6, 1, M); m.E(72.8, 22.2 + n, 1.2, 0.8, M); });
  face.outline(INK);
  p.outline(INK);
  return [p, back, face];
}
let trikeHeadParts;
function trike(i) {
  const t = i / TRIKE_N, ph = (i + 0.5) / TRIKE_N;
  const b = snap(0.5 - 0.5 * Math.cos(2 * TAU * t));          // a gentle bob, twice a stride
  const n = b + snap(0.5 * Math.sin(TAU * t));                // the heavy head nods a little behind the body
  trikeHeadParts = trikeHeadParts || trikeHead();
  return frame(80, 48, [trikeLegs(ph, true, b), [trikeBody(1.2 * Math.sin(TAU * t)), 0, b], trikeLegs(ph, false, b), ...trikeHeadParts.map((l) => [l, 0, n])]);
}

// ---------------------------------------------------------------- ankylosaurus (76 x 34)
const ANK = { base: '#857663', dark: '#5b4f43', plate: '#ab9d85', plateL: '#cdc0a4', belly: '#cdbfa0', spike: '#e8dfc4', spikeD: '#b3a587' };

function ankyLegs(ph, far, b) {
  const C = ANK, p = new Lay(76, 34), k = far ? 0.66 : 1, col = sh(C.base, k), off = far ? 3.5 : 0;
  if (far) ph += 0.5;
  const o = { a: 5.2, b: 5.2, r0: 4, r1: 3.1, r2: 2.8, stride: 3, lift: 2, fh: 2.5, col, toe: 1.4 };
  const hind = pillarLeg(p, 25 + off, 22 + b, 34, ph, { ...o, bend: 1 });
  const fore = pillarLeg(p, 51 + off, 22.5 + b, 34, ph + 0.25, { ...o, bend: -1, r0: 3.6 });
  scaly(p, 4, 0.88);
  legSkin(p, hind); legSkin(p, fore);
  p.on((q) => {   // bony studs down each leg
    for (const g of [hind, fore]) {
      for (const [u, v] of [[0.1, -1.4], [0.5, 1.3], [0.9, -0.9]]) { const [x, y] = along(g.hx, g.hy, g.kx, g.ky, u, v); q.E(x, y, 1.2, 0.9, sh(C.plate, k)); q.D(x - 0.5, y - 0.5, sh(C.plateL, k)); }
      const [x, y] = along(g.kx, g.ky, g.ex, g.ey, 0.55, 0.6); q.E(x, y, 1, 0.8, sh(C.plate, k)); q.D(x - 0.5, y - 0.5, sh(C.plateL, k));
    }
  });
  rim(p, [[1, 1.12]], [[2, 0.8]]);
  side(p, [[1, 1.1]], [[2, 0.88]]);
  const nail = far ? sh(C.spike, 0.7) : C.spike;
  nails(p, hind, nail); nails(p, fore, nail);
  return p.outline(INK);
}
/** Tail and club, drawn at rest height. sw: how far the club swings. */
function ankyTail(sw) {
  const C = ANK, p = new Lay(76, 34);
  tube(p, [[23, 16.5, 5.5], [16, 17 + sw * 0.4, 3], [9, 17.2 + sw, 2.1]], C.base);
  band(p, C.belly, 0.3, 2, false);
  tint(p, 0.82, (m) => { for (let x = 10.4; x < 21; x += 2.2) m.L(x, 8, x - 0.8, 28, M, 0.5); });           // rings of armour
  p.on((q) => { for (let x = 9.4; x < 20.5; x += 2.2) { const y = topAt(p, Math.round(x * 2)) / 2; q.E(x, y + 1, 1, 0.8, C.plate); q.D(x - 0.5, y + 0.5, C.plateL); } });
  rim(p, [[1, 1.14]], [[2, 0.8]]);
  const club = new Lay(76, 34), cy = 17.3 + sw;
  club.E(5, cy - 0.3, 3.6, 3.2, C.spike); club.E(7, cy + 0.4, 2.7, 2.7, C.spike); club.E(3.4, cy + 0.8, 2.8, 2.4, C.spike);
  tint(club, 0.9, (m) => { for (const [x, y] of [[3, -1], [6.4, -1.6], [4.4, 1.2], [7.6, 1.4], [2.4, 1.6]]) m.E(x, cy + y, 0.9, 0.7, M); });   // pitted bone
  rim(club, [[2, 1.1]], [[2, 0.76]]);
  side(club, [[1, 1.08]], [[1, 0.9]]);
  club.on((q) => { q.L(5.8, cy - 2.4, 5.2, cy + 2.6, C.spikeD, 0.5); q.D(2.5, cy - 0.5, C.spikeD); q.D(7.5, cy - 0.5, C.spikeD); });
  club.outline(INK);
  p.outline(INK);
  return [p, club];
}
/** The armoured body, drawn at rest height: a flat-topped loaf. */
function ankyShell() {
  const C = ANK, b = 0, q = new Lay(76, 34);
  q.R(22, 9.5 + b, 34, 12, C.dark);
  q.E(22.5, 17 + b, 7, 7.5, C.dark); q.E(55.5, 17.2 + b, 7, 7.7, C.dark);
  q.E(39, 19 + b, 22, 6.6, C.dark);
  band(q, C.base, 0.2, 2.6, false);
  band(q, C.belly, 0.12, 1.6, false);
  rim(q, [], [[2, 0.78]]);
  q.on((m) => {   // rows of bony plates
    for (let r = 0; r < 4; r++) {
      const y = 10.9 + b + r * 3, st = r % 2 ? 2.1 : 0;
      for (let x = 17 + st; x < 63; x += 4.2) {
        m.E(x, y, 1.9, 1.35, C.plate);
        m.R(x - 1.2, y - 1.3, 2, 0.5, C.plateL); m.D(x - 1.5, y - 0.6, C.plateL);
        m.R(x - 0.8, y + 0.8, 2.2, 0.5, sh(C.plate, 0.8));
      }
    }
  });
  for (let x = 23.2; x < 56; x += 4.2) q.R(x - 1.1, 9 + b, 2.6, 0.5, C.plateL);   // low keels along the flat back
  for (let x = 20.5; x < 59; x += 5.2) { q.P([[x - 1.5, 21.4 + b], [x + 1.7, 21.4 + b], [x - 0.6, 24.8 + b]], C.spike); q.L(x + 1, 21.8 + b, x - 0.4, 24.2 + b, C.spikeD, 0.5); }   // side spikes
  return q.outline(INK);
}
function ankyHead() {
  const C = ANK, p = new Lay(76, 34), n = 0, rnd = rng(5);
  p.P([[59, 13 + n], [57.4, 8.2 + n], [63, 12 + n]], C.spike);            // back horn
  p.P([[59.4, 21.4 + n], [57.2, 26 + n], [63.4, 23 + n]], C.spike);       // cheek horn
  p.P([[58, 13 + n], [64.6, 11.6 + n], [70.4, 13.6 + n], [74.6, 17.6 + n], [75.2, 21 + n], [73, 23.4 + n], [68, 24 + n], [60.6, 24 + n], [57, 20 + n]], C.base);
  p.E(63, 17.6 + n, 5.8, 5.8, C.base);
  band(p, C.belly, 0.24, 2.4, false, 60, 73);
  p.on((q) => {
    for (let i = 0; i < 22; i++) { const x = 59 + rnd() * 12, y = 12.6 + n + rnd() * 6.4; q.E(x, y, 1.1, 0.8, C.plate); q.D(x - 0.5, y - 0.5, C.plateL); }
    q.P([[72.4, 15 + n], [76, 17 + n], [76, 25 + n], [71, 25 + n], [73, 20.4 + n]], C.spikeD);   // beak
  });
  rim(p, [[1, 1.14]], [[2, 0.8]]);
  p.on((q) => { q.L(59.6, 14 + n, 61.4, 12.8 + n, C.spikeD, 0.5); q.L(59.8, 22.6 + n, 61.6, 22.4 + n, C.spikeD, 0.5); });
  p.E(67, 17.2 + n, 1.4, 1.4, INK); p.D(66.5, 16.5 + n, '#ffffff'); p.D(67, 16.5 + n, '#ffffff');
  p.L(65, 15.4 + n, 68.6, 15.2 + n, C.dark, 0.5);
  p.D(73, 17 + n, INK);
  p.L(74.6, 21.4 + n, 69.4, 21.8 + n, INK, 0.5); p.D(69, 21.5 + n, INK);
  return p.outline(INK);
}
let ankyParts;
function anky(i) {
  const t = i / ANKY_N, ph = (i + 0.5) / ANKY_N;
  const b = snap(0.5 - 0.5 * Math.cos(2 * TAU * t));
  const n = b + snap(0.5 * Math.sin(TAU * t));
  ankyParts = ankyParts || [ankyShell(), ankyHead()];
  const [tail, club] = ankyTail(-snap(1.5 * Math.sin(TAU * t)));
  return frame(76, 34, [ankyLegs(ph, true, b), [tail, 0, b], [club, 0, b], [ankyParts[0], 0, b], ankyLegs(ph, false, b), [ankyParts[1], 0, n]]);
}

// ---------------------------------------------------------------- pteranodon (44 x 28)
const PTE = { body: '#c6965c', belly: '#efdcae', wing: '#b8745a', wingL: '#d79c74', wingD: '#8a4e3e', bone: '#7a4632', crest: '#dc5a3a', crestL: '#f2c44c', beak: '#efc95e', beakD: '#b98a34' };
// wrist, wing tip, and the middle of the trailing edge, for wings up / level / down
const FLAP = [[[19.8, 6.8], [6.6, 0.8], [12.4, 9.6]], [[24.6, 10.6], [5, 8], [13, 12.4]], [[22.6, 21.6], [8.6, 27.2], [13.6, 20.6]]];
/** Where wing point k is for a flap position a: 1 = wings up .. -1 = wings down. The level pose sits nearer the top, so equal steps of a are equal steps of the wing's angle. */
function flapAt(k, a) {
  const u = FLAP[0][k], m = FLAP[1][k], d = FLAP[2][k], c = 0.52;
  const [B, s] = a >= c ? [u, (a - c) / (1 - c)] : [d, (c - a) / (1 + c)];
  return [m[0] + (B[0] - m[0]) * s, m[1] + (B[1] - m[1]) * s];
}
// The six pictures of one wing beat: [arm, wing tip, how far the wing is tucked in]. Down the stroke the tip trails
// a little above the arm; on the way back up it trails below and the wing is pulled in. No picture is taken as the
// wing passes dead level, where a wing seen from the side is only a thin line.
const BEAT = [[1, 1, 0], [0.5, 0.62, 0], [-0.62, -0.5, 0], [-1, -1, 0], [-0.62, -0.76, 0.18], [0.5, 0.34, 0.1]];
/** One skin wing. a: where the arm is (1 up .. -1 down), aT: where the tip is, fold: how far it is tucked in, b: how high the body is riding. */
function pteroWing(a, aT, fold, b, far) {
  const C = PTE, p = new Lay(44, 28), col = (c) => (far ? sh(c, 0.72) : c), o = far ? [3, -0.6] : [0, 0];
  const S = [21.6 + o[0] * 0.5, 14.4 + b], Hp = [15.6 + o[0] * 0.5, 16.6 + b];
  const k = clamp(2.5 * a + 1.25);                                       // which way the wing cups (1 while it is up or level, -1 at the bottom)
  const at = (j, v) => { const [x, y] = flapAt(j, v); return [x + o[0], y + o[1] + b * 0.4]; };
  const W = at(0, a), Q = at(2, (a + aT) / 2);
  let T = at(1, aT);
  T = [T[0] + (W[0] - T[0]) * fold, T[1] + (W[1] - T[1]) * fold];
  const lead = [(W[0] + T[0]) / 2, (W[1] + T[1]) / 2 - 0.8 * k];         // the leading edge bows a little
  const trail = [(T[0] + Q[0]) / 2 + 1.2, (T[1] + Q[1]) / 2 + 0.6 * k];  // the trailing edge is scooped
  const mid = (A, B, u) => [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u];
  p.P([[S[0] + 0.6, S[1] - 1.2], W, lead, T, trail, Q, Hp, [S[0], S[1] + 1.4]], col(C.wing));
  p.on((q) => {
    q.P([T, trail, Q, Hp, mid(Hp, S, 0.35), mid(Q, W, 0.3), mid(trail, lead, 0.3)], col(sh(C.wing, 0.86)));   // the thin trailing part of the skin is darker
    q.P([S, W, lead, T, [(W[0] + T[0]) / 2 + 0.6, (W[1] + T[1]) / 2 + 2.2 * k]], col(C.wingL));
    for (const u of [0.25, 0.5, 0.75]) q.L(W[0] + (T[0] - W[0]) * u, W[1] + (T[1] - W[1]) * u, Hp[0] + (Q[0] - Hp[0]) * u * 1.15, Hp[1] + (Q[1] - Hp[1]) * u * 1.15, col(C.wingD), 0.5);
  });
  tint(p, 1.1, (m) => {   // fine stiffening fibres in the skin, between the folds
    for (const u of [0.12, 0.38, 0.62, 0.88]) { const A = mid(W, T, u), B = [Hp[0] + (Q[0] - Hp[0]) * u * 1.15, Hp[1] + (Q[1] - Hp[1]) * u * 1.15], A2 = mid(A, B, 0.45); m.L(A2[0], A2[1], B[0], B[1], M, 0.5); }
  });
  scaly(p, 4, 0.93);
  rim(p, [[1, 1.12]], [[1, 0.82]]);
  tube(p, [[S[0], S[1], 1.1], [W[0], W[1], 0.8]], col(C.bone));
  tube(p, [[W[0], W[1], 0.8], [lead[0], lead[1], 0.6], [T[0], T[1], 0.3]], col(C.bone));
  tint(p, 1.3, (m) => { m.L(S[0] - 0.2, S[1] - 0.6, W[0] - 0.4, W[1] - 0.4, M, 0.5); m.L(W[0] - 0.4, W[1] - 0.4, lead[0], lead[1] - 0.3, M, 0.5); });   // light along the top of the arm bones
  for (const [dx, dy] of [[1.8, -1.2], [2.2, -0.2], [1.6, 0.8]]) p.L(W[0], W[1], W[0] + dx, W[1] + dy * k, col(C.bone), 0.5);   // the three small fingers
  return p.outline(INK);
}
/** Body, legs, neck and head, drawn at rest height. */
function pteroBody() {
  const C = PTE, p = new Lay(44, 28), b = 0;
  p.P([[30, 10 + b], [32.4, 8.4 + b], [28, 5.4 + b], [22.4, 3 + b], [25.6, 7.2 + b]], C.crest);            // head crest
  p.on((q) => {
    q.P([[30.5, 10 + b], [32.6, 8.4 + b], [29, 6 + b], [27.6, 8 + b]], C.crestL);
    q.L(23.4, 3.6 + b, 28, 8 + b, sh(C.crest, 0.8), 0.5);
    q.L(24.4, 3.8 + b, 28.2, 5.6 + b, sh(C.crest, 1.2), 0.5); q.L(26.4, 7 + b, 28.4, 8.6 + b, sh(C.crest, 0.8), 0.5);
  });
  const far = new Lay(44, 28);                                                                               // the far leg, trailing just behind the near one
  tube(far, [[16.6, 16.2 + b, 1.2], [13, 17.6 + b, 0.7], [10.6, 17.8 + b, 0.5]], sh(C.body, 0.72));
  far.L(10.6, 17.8 + b, 9.2, 17.2 + b, sh(C.body, 0.72), 0.5);
  far.outline(INK);
  const q = new Lay(44, 28);
  tube(q, [[16.4, 17 + b, 1.4], [12.6, 18.6 + b, 0.8], [10, 19 + b, 0.6]], C.body);                          // trailing legs
  q.L(10, 19 + b, 8.6, 18.4 + b, C.body, 0.5); q.L(10, 19 + b, 8.6, 19.6 + b, C.body, 0.5);
  tell(q, 20.4, 16 + b, 5.6, 2.9, -0.12, C.body);
  tube(q, [[24.4, 15 + b, 2.2], [27.6, 13 + b, 1.6], [30, 11.2 + b, 1.5]], C.body);
  q.E(31, 10.6 + b, 2.4, 2, C.body);
  band(q, C.belly, 0.4, 2.4, false, 14, 32);
  tint(q, 0.86, (m) => { for (const [x, y] of [[17.4, 14.8], [19.8, 14.2], [22.2, 13.8], [24.6, 13.2], [26.8, 12], [28.8, 10.6], [18.6, 16.2], [21.4, 15.6], [24, 15]]) { m.D(x, y + b, M); m.D(x - 0.5, y + 0.5 + b, M); } });   // short fuzz
  tint(q, 0.84, (m) => { m.L(12.4, 18.2 + b, 12.8, 19.2 + b, M, 0.5); m.L(14.4, 17.4 + b, 14.8, 18.6 + b, M, 0.5); });   // leg creases
  q.P([[31.4, 8.8 + b], [36, 9.5 + b], [43.7, 12.3 + b], [36, 12.7 + b], [31, 12.6 + b]], C.beak);         // long toothless beak
  rim(q, [[1, 1.14]], [[1, 0.82]]);
  q.L(33, 11.4 + b, 43, 12.3 + b, C.beakD, 0.5);
  q.L(34.4, 12 + b, 40, 12.4 + b, sh(C.beak, 0.88), 0.5);
  q.E(32.2, 10.4 + b, 0.8, 0.8, INK); q.D(32, 10 + b, '#ffffff');
  q.D(36.5, 10.5 + b, C.beakD);
  far.stamp(p.stamp(q).outline(INK));
  return far;
}
let pteroParts;
function ptero(i) {
  const t = i / PTERO_N, b = snap(Math.cos(TAU * t));                   // the body sinks as the wings go up and is lifted as they beat down
  pteroParts = pteroParts || pteroBody();
  const [a, aT, fold] = BEAT[i];
  return frame(44, 28, [pteroWing(a, aT, fold, b, true), [pteroParts, 0, b], pteroWing(a, aT, fold, b, false)]);
}

// ---------------------------------------------------------------- brontosaurus, far away (200 x 140)
const BRO = { base: '#8a9f98', dark: '#6f8782', light: '#a9b8ad', belly: '#bcc4b2', line: '#4f6664', leaf: '#6f9a62' };

function brontoLegs(far) {
  const C = BRO, p = new Lay(200, 140), col = far ? sh(C.base, 0.8) : C.base, off = far ? 15 : 0;
  const legs = [[66, 12, 1], [118, 10, -1]];   // x, thickness, which way the middle joint bulges
  for (const [x, r, k] of legs) {
    tube(p, [[x + off, 90, r + 2.5], [x + off + k * 2.5, 112, r - 0.5], [x + off + k * 0.5, 126, r - 2.6], [x + off, 133, r - 2]], col);
    p.R(x + off - r + 2.5, 131, r * 2 - 3.5, 9, col);
    p.E(x + off + r - 1.8, 137.4, 2.6, 2.6, col); p.E(x + off - r + 3, 137.6, 2, 2.4, col);
  }
  scaly(p, 6, 0.94);
  tint(p, 0.9, (m) => { for (const [x, , k] of legs) for (const y of [104, 107, 110, 122, 125, 128, 132]) m.L(x + off - 9 + k * 2, y, x + off + 9 + k * 2, y + 1.4, M, 0.5); });   // knee and ankle wrinkles
  tint(p, 1.07, (m) => { for (const [x, r] of legs) for (const [dx, y, s] of [[-3, 97, 3.4], [4, 116, 2.6], [-2, 120, 2], [2, 101, 2.2]]) m.E(x + off + dx * r / 12, y, s, s * 0.7, M); });
  tint(p, 0.93, (m) => { for (const [x, r] of legs) for (const [dx, y, s] of [[5, 94, 2.8], [-4, 108, 2.4], [1, 129, 2]]) m.E(x + off + dx * r / 12, y, s, s * 0.7, M); });
  rim(p, [[2, 1.1]], [[3, 0.84]]);
  side(p, [[2, 1.08]], [[3, 0.9]]);
  const nail = far ? sh(C.belly, 0.8) : C.belly;
  for (const [x, r] of legs) for (let i = 0; i < 3; i++) { p.R(x + off + r - 1.4 - i * 3.4, 137, 2, 3, nail); p.R(x + off + r - 0.4 - i * 3.4, 138, 1, 2, sh(nail, 0.84)); }
  p.outline(C.line);
  return far ? p : unink(p, 97, C.line);
}
/** Body, tail, neck and head for frame i of the chewing loop: [body, mouthful of leaves]. */
function brontoBody(i) {
  const C = BRO, p = new Lay(200, 140), rnd = rng(33), t = i / BRONTO_N, u = TAU * (t + 1 / 12);
  const sw = 1.5 * Math.sin(u - 1.3);                                    // slow swing of the tail
  const nx = snap(Math.sin(u)), ny = snap(0.5 * Math.cos(u));            // the head drifts in a small circle as the long neck sways
  const jaw = 0.6 * (1 - Math.cos(TAU * t)), blink = i === 4;
  tube(p, [[3, 97 + sw, 1.2], [20, 93 + sw * 0.6, 4], [40, 87 + sw * 0.15, 9.5], [60, 80, 18]], C.base);
  tell(p, 92, 79, 45, 27, -0.04, C.base);
  p.E(70, 80, 24, 25, C.base); p.E(116, 78, 22, 24, C.base);
  tube(p, [[120, 72, 19], [140 + nx * 0.25, 57 + ny * 0.25, 12.5], [154 + nx * 0.5, 39 + ny * 0.5, 8.6], [166 + nx * 0.75, 24 + ny * 0.75, 6.6], [177 + nx, 15.4 + ny, 5.6], [181 + nx, 13.6 + ny, 5.2]], C.base);
  p.E(184 + nx, 12.4 + ny, 7.4, 4.9, C.base);
  p.E(190 + nx, 14.4 + ny, 5.6, 3.9, C.base);
  p.E(189 + nx, 15.4 + ny + jaw, 4.6, 3, C.base);                        // the lower jaw, working up and down
  band(p, C.dark, 0.18, 6, true);
  band(p, C.belly, 0.3, 14, false);
  stripes(p, rnd, 10, 170, 9, 5, 12, 4, -0.2, 0.92);
  mottle(p, rnd, 40, 1.07, 1.5, 4, 30, 55, 135, 100);
  mottle(p, rnd, 26, 0.93, 1.5, 3.5, 30, 55, 135, 104);
  scaly(p, 6, 0.95);
  tint(p, 0.93, (m) => { for (let x = 30; x <= 132; x += 6.5) { const y = botAt(p, Math.round(x * 2)) / 2; m.L(x, y, x - 1.6, y - Math.min(7, (x - 14) * 0.2), M, 0.5); } });   // belly creases
  rim(p, [[3, 1.16], [7, 1.07]], [[3, 0.8], [8, 0.9]]);
  tint(p, 0.88, (m) => {   // neck and shoulder folds
    for (const [x, y, k] of [[134, 64, 0.18], [142, 55, 0.3], [149, 46, 0.42], [155, 38, 0.55], [161, 30, 0.68]]) m.L(x - 6 + nx * k, y - 4 + ny * k, x + 5 + nx * k, y + 6 + ny * k, M, 0.5);
    m.L(104, 62, 110, 98, M, 0.5); m.L(76, 70, 82, 100, M, 0.5);
  });
  // face
  p.L(189 + nx, 16.6 + ny + jaw * 0.3, 195 + nx, 16.2 + ny + jaw, C.line, 0.5);
  if (blink) p.L(185.4 + nx, 12 + ny, 187.4 + nx, 12 + ny, C.line, 0.5);
  else { p.E(186.4 + nx, 11.6 + ny, 1.2, 1.2, C.line); p.D(186 + nx, 11 + ny, '#e8efe6'); }
  p.D(193.5 + nx, 12.5 + ny, C.line);
  p.outline(C.line);
  // a mouthful of leaves
  const lf = new Lay(200, 140), lx = nx, ly = ny + snap(jaw);
  lf.E(195.5 + lx, 18.4 + ly, 2.4, 1.6, C.leaf); lf.E(193.4 + lx, 20.2 + ly, 1.8, 1.4, sh(C.leaf, 0.86)); lf.E(197 + lx, 20.8 + ly, 1.6, 1.2, sh(C.leaf, 1.12));
  lf.outline(C.line);
  return [p, lf];
}
let brontoLegParts;
function bronto(i) {
  brontoLegParts = brontoLegParts || [brontoLegs(true), brontoLegs(false)];
  return frame(200, 140, [brontoLegParts[0], ...brontoBody(i), brontoLegParts[1]]);
}

// ---------------------------------------------------------------- THE BOSS: tyrannosaurus rex
/** Where the head joins the body: `neck` is inside the body frame, `pivot` inside the head frame (game units). */
export const TREX = { neck: { x: 204, y: 43 }, pivot: { x: 24, y: 30 } };
const NECK_R = 19, JOIN_R = 23;
const REX = { base: '#5b5f37', dark: '#414527', deep: '#2b2e1c', light: '#7d8350', belly: '#b7ac7c', bellyD: '#8d8a5c', claw: '#4a4238', clawL: '#9a907c', tooth: '#f4eed6', toothD: '#b9b094', mouth: '#5e1c2c', mouthL: '#8a3040', tongue: '#d9727e', eye: '#f2b52e', fuzz: '#2a2418', fuzzL: '#8d7c4c' };

/**
 * Torso, tail and neck. br: how full the chest is (0 breathed out .. 1 breathed in), sw: how far the tail tip has swung.
 * Neither moves the neck, so the head always meets the body in the same place. `ext` carries the neck on past the
 * join (used to paint the piece of neck that travels with the head).
 */
function rexTorso(br, sw, ext) {
  const C = REX, p = new Lay(240, 176), rnd = rng(65);
  tube(p, [[3, 60 + sw, 1.4], [26, 60.5 + sw * 0.6, 7], [52, 62.5 + sw * 0.2, 13], [80, 65.5, 20], [102, 69, 26]], C.base);
  p.E(112, 72, 30, 27, C.base);
  tell(p, 144, 76 + br * 0.6, 44, 29 + br * 1.2, -0.03, C.base);
  p.E(170, 76 + br * 0.5, 22, 25.5 + br, C.base);
  tube(p, [[168, 68, 26], [186, 56, 22], [198, 47, NECK_R + 0.5], [TREX.neck.x, TREX.neck.y, NECK_R]], C.base);
  if (ext) tube(p, [[TREX.neck.x, TREX.neck.y, NECK_R], [TREX.neck.x + 15, TREX.neck.y - 10, NECK_R]], C.base);
  band(p, C.dark, 0.26, 12, true);
  band(p, C.bellyD, 0.36, 18, false);
  band(p, C.belly, 0.26, 13, false);
  stripes(p, rnd, 8, 200, 11, 10, 20, 5, -0.22, 0.74);
  mottle(p, rnd, 70, 1.1, 1.2, 3.2, 20, 50, 215, 96);
  mottle(p, rnd, 60, 0.86, 1.2, 3, 20, 44, 215, 100);
  scaly(p, 6, 0.9, 2);
  tint(p, 0.88, (m) => {   // broad belly scales, from the tail to the chest
    for (let x = 30; x <= 180; x += 4.5) { const y = botAt(p, Math.round(x * 2)) / 2, len = Math.min(8, (x - 10) * 0.16); m.L(x, y, x - len * 0.3, y - len, M, 0.5); }
  });
  rim(p, [[3, 1.24], [8, 1.1]], [[4, 0.72], [10, 0.87]]);
  tint(p, 0.8, (m) => {   // skin folds: shoulder, belly, tail base
    m.L(176, 60, 186, 96, M, 0.5); m.L(166, 52, 172, 70, M, 0.5); m.L(98, 50, 92, 86, M, 0.5);
    for (const x of [120, 132, 144, 156]) m.L(x, 98, x + 5, 104 + br, M, 0.5);
    for (const [x, y] of [[188, 40], [196, 34]]) m.L(x, y, x + 9, y + 26, M, 0.5);
  });
  p.outline(INK);
  // a thin fuzz of short bristles down the back of the neck and the spine
  for (let x = 150; x < (ext ? 232 : 214) * 2; x += 1 + Math.floor(rnd() * (x > 330 ? 2.4 : 4))) {
    const t = topAt(p, x);
    if (t < 0 || t > 150) continue;
    const len = 2 + rnd() * (x > 330 ? 5 : 3), light = rnd() < 0.28;
    for (let k = 0; k < len; k++) p.set(x - k * 0.55, t - k, light && k > len - 3 ? C.fuzzL : C.fuzz);
  }
  return p;
}
function rexLeg(hip, knee, ankle, toe, far) {
  const C = REX, col = (c) => (far ? sh(c, 0.66) : c), rnd = rng(far ? 3 : 4), out = new Lay(240, 176);
  const [hx, hy] = hip, [kx, ky] = knee, [ax, ay] = ankle, [tx, ty] = toe;
  const digit = (pts, k) => {
    const t = new Lay(240, 176), [ex, ey, er] = pts[pts.length - 1];
    tube(t, pts, col(sh(C.base, k)));
    scaly(t, 4, 0.88);
    tint(t, 1.14, (m) => { for (let i = 1; i < 5; i++) { const u = i / 5, x = pts[0][0] + (ex - pts[0][0]) * u, y = pts[0][1] + (ey - pts[0][1]) * u; m.L(x, y - 5, x + 1.6, y - 0.5, M, 0.5); } });
    rim(t, [[2, 1.18]], [[2, 0.74]]);
    t.P([[ex - 1, ey - er], [ex + 3.6, ey - er * 0.5], [ex + 6.6, ey + er * 0.4], [ex + 8, 176], [ex + 4.4, ey + er * 0.7], [ex - 1, ey + er]], col(C.claw));   // claw
    t.L(ex, ey - er + 0.5, ex + 5, ey - 0.4, col(C.clawL), 0.5);
    out.stamp(t.outline(INK));
  };
  digit([[tx + 2, ty - 3, 5], [tx + 15, ty + 0.4, 4], [tx + 25, 172.6, 3]], 0.84);                 // far toe
  // thigh, shin and the long foot bones
  const p = new Lay(240, 176);
  tube(p, [[hx - 3, hy - 2, 25], [(hx + kx) / 2 - 3, (hy + ky) / 2 - 2, 19.5], [kx, ky, 11]], col(C.base));
  p.E(hx + 10, hy - 6, 20, 20, col(C.base));
  p.E(kx + 1, ky + 1, 9.6, 9.6, col(C.base));                                                    // knee
  tube(p, [[kx - 2, ky + 2, 12.5], [(kx + ax) / 2 - 3.5, (ky + ay) / 2 - 2, 11.5], [ax, ay, 6.6]], col(C.base));   // shin with its calf
  p.E(ax - 0.6, ay + 0.6, 7, 7, col(C.base));                                                    // ankle
  tube(p, [[ax, ay, 6.4], [(ax + tx) / 2 + 0.6, (ay + ty) / 2, 5.8], [tx, ty, 6.4]], col(C.base));
  stripes(p, rnd, hx - 24, hx + 30, 9, 8, 16, 4.5, -0.1, 0.76);
  mottle(p, rnd, 30, 1.1, 1.2, 2.6, hx - 22, hy - 16, kx + 12, 170);
  mottle(p, rnd, 26, 0.86, 1.2, 2.6, hx - 22, hy - 16, kx + 12, 170);
  scaly(p, 6, 0.9, 2);
  tint(p, 1.13, (m) => { for (let i = 0; i < 7; i++) { const u = i / 7, x = ax + (tx - ax) * u, y = ay + (ty - ay) * u; m.L(x + 0.5, y - 1, x + 6.5, y + 1.6, M, 0.5); } });   // big scutes down the front of the foot
  tint(p, 1.1, (m) => { for (let i = 1; i < 7; i++) { const [x, y] = along(kx, ky, ax, ay, i / 7, -7.5 + i * 0.5); m.L(x, y - 1.2, x + 4, y + 1.2, M, 0.5); } });               // and smaller ones down the shin
  rim(p, [[3, 1.16], [7, 1.07]], [[3, 0.72], [8, 0.87]]);
  tint(p, 0.88, (m) => { m.P([[hx - 31, hy - 8], [hx - 19, hy - 4], [kx - 5, ky + 3], [kx - 15, ky + 11]], M); m.P([[kx - 15, ky + 8], [kx - 8, ky + 8], [ax - 1, ay - 2], [ax - 8, ay + 2]], M); });   // shadowed back of the leg
  tint(p, 1.07, (m) => m.E(hx + 12, hy + 4, 13, 9, M));
  tint(p, 0.78, (m) => { m.L(kx - 12, ky - 2, kx - 2, ky + 8, M, 0.5); m.L(kx - 16, ky + 4, kx - 9, ky + 13, M, 0.5); m.L(ax - 5, ay - 4, ax + 4, ay + 2, M, 0.5); m.L(ax - 6, ay - 0.5, ax + 3, ay + 5, M, 0.5); });
  p.outline(INK);
  unink(p, hy - 3);
  out.stamp(p);
  digit([[tx, ty, 5.6], [tx + 12, ty + 3, 4.5], [tx + 22, 172.2, 3.4]], 1);                       // middle toe
  digit([[tx - 2.5, ty + 2, 5], [tx + 7, 172.2, 4], [tx + 15, 172.8, 3]], 1.08);                  // near toe
  const hal = new Lay(240, 176);                                                                  // small back toe
  tube(hal, [[tx - 4, ty + 0.5, 2.6], [tx - 8, ty + 3.6, 1.8]], col(C.base));
  hal.P([[tx - 8.5, ty + 2.2], [tx - 11.4, ty + 6.4], [tx - 7, ty + 5]], col(C.claw));
  out.stamp(hal.outline(INK));
  return out;
}
/** A small two-fingered arm. curl (0..1) lifts the forearm a little: a twitch. */
function rexArm(sx, sy, far, curl = 0) {
  const C = REX, p = new Lay(240, 176), col = (c) => (far ? sh(c, 0.66) : c);
  const ex = sx - 3.5, ey = sy + 10, R = (pts) => rot(pts.map(([x, y]) => [ex + x, ey + y]), ex, ey, -0.34 * curl);
  const [[wx, wy], [ax, ay], [bx, by], [cx, cy]] = R([[8, 5.5], [12, 4.9], [8, 6.1], [11, 8.9]]);
  tube(p, [[sx, sy, 4.6], [ex, ey, 3.3]], col(C.base));
  tube(p, [[ex, ey, 3.3], [wx, wy, 2.3]], col(C.base));
  tube(p, [[wx, wy, 2], [ax, ay, 1.1]], col(C.base));
  tube(p, [[bx, by, 2], [cx, cy, 1.1]], col(C.base));
  band(p, col(C.bellyD), 0.25, 1.5, false);
  scaly(p, 4, 0.9);
  tint(p, 0.78, (m) => { for (const u of [0.3, 0.62]) { const [x0, y0] = along(sx, sy, ex, ey, u, -4.5), [x1, y1] = along(sx, sy, ex, ey, u + 0.14, 1); m.L(x0, y0, x1, y1, M, 0.8); } });   // the back's dark bars carry on down the arm
  tint(p, 0.8, (m) => m.L(ex - 2.6, ey - 1.4, ex + 1.6, ey + 2.4, M, 0.5));                                                                                                             // elbow crease
  rim(p, [[2, 1.18]], [[2, 0.76]]);
  p.P(R([[12, 3.7], [14.8, 6.3], [12, 5.9]]), col(C.claw));
  p.P(R([[11, 7.9], [13.2, 11.1], [10.2, 9.9]]), col(C.claw));
  p.outline(INK);
  return unink(p, sy - 1);
}
let rexLegParts;
function rexBody(i) {
  const t = i / REX_N, br = 0.5 - 0.5 * Math.cos(TAU * t), arm = snap(br * 0.5);
  rexLegParts = rexLegParts || [rexLeg([126, 84], [166, 114], [150, 148], [161, 168], true), rexLeg([113, 84], [147, 120], [125, 151], [137, 168], false)];
  return frame(240, 176, [
    rexLegParts[0],
    rexArm(188, 91 + arm, true, [0.3, 0.8, 0.3, 0, 0, 0][i]),
    rexTorso(br, 1.6 * Math.sin(TAU * (t + 1 / 12)), false),
    rexLegParts[1],
    rexArm(181, 93 + arm, false, [0, 0, 0, 0.5, 1, 0.4][i]),
  ]);
}

function yAt(line, x) {
  for (let i = 0; i < line.length - 1; i++) {
    const [x1, y1] = line[i], [x2, y2] = line[i + 1];
    if ((x - x1) * (x - x2) <= 0 && x1 !== x2) return y1 + ((x - x1) / (x2 - x1)) * (y2 - y1);
  }
  const a = line[0], b = line[line.length - 1];
  return Math.abs(x - a[0]) < Math.abs(x - b[0]) ? a[1] : b[1];
}
/** The head. kind: 0 mouth closed, 1 hissing, 2 asleep, 3 hurt. */
function rexHead(kind, torso) {
  const C = REX, W = 120, H = 80, J = [34, 43], rnd = rng(77);
  const open = kind === 1 ? 0.42 : kind === 3 ? 0.085 : 0;
  const rj = (pts) => rot(pts, J[0], J[1], open);
  const lip = [[112.4, 34.4], [106, 36.4], [96, 37.4], [86, 37.6], [76, 37], [66, 36.6], [56, 37.6], [48, 39.4], [42, 41.6]];   // edge of the upper lip, front to back
  const gum = [[111.4, 34.8], [106, 35], [96, 36], [86, 36.2], [76, 35.6], [66, 35.2], [56, 36.2], [46, 38.2]];                 // top of the lower jaw before it swings
  const lipY = (x) => yAt(lip, x), gumY = (x) => yAt(gum, x);

  // ---- lower jaw
  const jaw = new Lay(W, H);
  jaw.P(rj([[28, 41], ...gum.slice().reverse(), [114, 38.6], [113.6, 44], [109.4, 48], [100, 49.6], [84, 50.2], [66, 52.2], [52, 55], [42, 56.8], [34, 55.2], [29, 49]]), C.light);
  { const [[a, b], [c, d]] = rj([[108.6, 42.6], [38.5, 48.6]]); jaw.E(a, b, 4, 4.4, C.light); jaw.E(c, d, 9, 7.6, C.light); }
  band(jaw, C.bellyD, 0.62, 10, false);
  band(jaw, C.belly, 0.4, 7, false);
  mottle(jaw, rnd, 26, 0.86, 0.8, 1.8, 30, 36, 112, 78);
  scaly(jaw, 6, 0.9, 2);
  rim(jaw, [[2, 1.1]], [[3, 0.72], [6, 0.87]]);
  tint(jaw, 0.78, (m) => {
    for (let x = 50; x < 112; x += 2.6) { const [[a, b], [c, d]] = rj([[x, gumY(x) + 2], [x, gumY(x) + 3.8]]); m.L(a, b, c, d, M, 0.5); }      // lip scales
    for (let i = 0; i < gum.length - 1; i++) { const [[a, b], [c, d]] = rj([[gum[i][0], gum[i][1] + 4.2], [gum[i + 1][0], gum[i + 1][1] + 4.2]]); m.L(a, b, c, d, M, 0.5); }
    const [[a, b], [c, d], [e, g]] = rj([[44, 44], [50, 52], [47, 47]]); m.L(a, b, e, g, M, 0.5); m.L(e, g, c, d, M, 0.5);
  });
  jaw.outline(INK);

  // ---- the skull and upper jaw
  const sk = new Lay(W, H);
  sk.P([[20.4, 24], [21, 13.5], [25, 8.6], [33, 6.2], [41, 5.6], [44.6, 3.8], [50, 3.4], [53.4, 5.4], [57, 4.8], [61, 6.2], [70, 8.4], [82, 10.6], [93, 11.6], [101, 11.8], [108, 12.6], [112.6, 15.4], [115, 20], [115.6, 27], [114.8, 32], ...lip, [38, 45.6], [32, 44.6], [25.4, 39], [21.4, 31]], C.base);
  sk.E(47.4, 6.8, 5.6, 3.8, C.base);          // bony brow
  sk.E(57, 6.8, 3.2, 2.6, C.base);            // bump in front of the eye
  sk.E(28.6, 26, 8.4, 12, C.base);            // jaw muscle
  sk.E(34.6, 40.6, 5.4, 5, C.base);
  for (let x = 66; x < 106; x += 4.2) sk.E(x, 7.6 + (x - 62) * 0.098, 1.7, 1.1, C.base);   // rough ridge along the snout
  band(sk, C.dark, 0.2, 5, true);
  band(sk, C.light, 0.2, 5, false, 41, 116);
  stripes(sk, rnd, 24, 106, 9.5, 7, 13, 4.2, -0.2, 0.74);
  mottle(sk, rnd, 34, 1.1, 0.8, 2.2, 22, 8, 112, 36);
  mottle(sk, rnd, 30, 0.86, 0.8, 2, 22, 8, 112, 38);
  scaly(sk, 6, 0.9, 2);
  tint(sk, 0.84, (m) => { m.P([[57, 12], [70, 13], [84, 18.6], [80, 26.4], [63, 26], [56, 19.6]], M); });          // hollow in front of the eye
  tint(sk, 1.07, (m) => { m.P([[24, 15], [38, 11.6], [42.6, 21], [42, 34], [35, 41], [26, 35], [22.6, 24]], M); });    // cheek
  rim(sk, [[2, 1.26], [5, 1.1]], [[2, 0.74], [5, 0.88]]);
  tint(sk, 1.18, (m) => { for (let x = 64; x < 108; x += 3.4) m.E(x + rnd(), 10 + (x - 64) * 0.09 + rnd(), 1.1, 0.8, M); });
  tint(sk, 0.76, (m) => {
    for (let x = 44; x < 113; x += 2.6) m.L(x, lipY(x) - 3, x, lipY(x) - 1, M, 0.5);                               // lip scales
    for (let i = 0; i < lip.length - 1; i++) m.L(lip[i][0], lip[i][1] - 3.4, lip[i + 1][0], lip[i + 1][1] - 3.4, M, 0.5);
    m.L(46, 20.4, 44, 30, M, 0.5); m.L(44, 30, 39.6, 40, M, 0.5);                                                  // cheek bone, down to the corner of the mouth
    m.L(24, 14, 22, 28, M, 0.5); m.L(40.6, 8, 42.4, 12.6, M, 0.5);
    m.L(57, 19, 62, 25.4, M, 0.5); m.L(84, 18.6, 100, 21, M, 0.5); m.L(100, 21, 105, 19.4, M, 0.5);
  });
  sk.E(108.6, 19.6, 2.3, 1.4, C.deep); sk.L(106.6, 21.4, 110.6, 21.4, sh(C.base, 1.34), 0.5);     // nostril
  sk.E(30, 19.4, 1.1, 1.7, C.deep);                                                          // ear
  // a small eye under the brow
  const brow = sh(C.base, 1.36);
  if (kind === 0 || kind === 1) {
    sk.E(50, 14.6, 5.2, 4.2, C.deep);
    sk.E(50.4, 15, 2.7, 2.4, C.eye); sk.E(50.4, 15.4, 2.2, 1.5, sh(C.eye, 0.82));
    sk.R(50, 13, 1, 4, INK); sk.D(49.5, 13.5, '#ffffff'); sk.D(49, 13.5, '#ffffff');
    tube(sk, [[43, 8.8, 1.7], [50, 10.6, 2], [57, 13.4, 1.4]], brow);                       // heavy brow slanting down: a mean look
    sk.L(43.6, 10.8, 57.4, 14.8, INK, 0.5); sk.L(44, 11.2, 57.4, 15.2, INK, 0.5); sk.L(47, 12.4, 55, 14.8, INK, 0.5);
  } else if (kind === 2) {
    tube(sk, [[43.2, 9.2, 1.6], [50, 10.2, 1.9], [57, 12.2, 1.3]], brow);                   // relaxed brow
    sk.E(50, 14.6, 5, 3.4, sh(C.base, 0.86));
    const lid = [[45.4, 14.4], [47.4, 15.8], [50, 16.3], [52.6, 15.8], [54.6, 14.4]];
    for (let i = 0; i < lid.length - 1; i++) for (const k of [0, 0.5]) sk.L(lid[i][0], lid[i][1] + k, lid[i + 1][0], lid[i + 1][1] + k, INK, 0.5);   // closed, peaceful
  } else {
    tube(sk, [[43, 9, 1.7], [50, 11.4, 2], [57, 12.6, 1.4]], brow);
    sk.E(50, 14.6, 5, 3.8, sh(C.base, 0.84));
    for (const k of [0, 0.5]) { sk.L(46, 12.4 + k, 53.6, 15 + k, INK, 0.5); sk.L(53.6, 15 + k, 46, 17.6 + k, INK, 0.5); }   // squeezed shut
  }
  sk.outline(INK);

  // ---- teeth
  const teeth = new Lay(W, H), tr = rng(12);
  const up = (x, w, len, c = C.tooth) => teeth.P([[x - w, lipY(x) - 1.5], [x + w, lipY(x) - 1.5], [x - 0.5, lipY(x) + len]], c);
  const down = (x, w, len, c = C.tooth) => teeth.P(rj([[x - w, gumY(x) + 1.5], [x + w, gumY(x) + 1.5], [x + 0.4, gumY(x) - len]]), c);
  if (kind === 1) {
    for (let x = 110; x > 50; x -= 4.6 + tr() * 1.6) { const big = 1 - Math.abs(x - 88) / 46; up(x, 1.5 + big * 0.5, 2.6 + big * 4.4 + tr() * 1.4); }
    for (let x = 108; x > 54; x -= 4.4 + tr() * 1.6) { const big = 1 - Math.abs(x - 90) / 44; down(x, 1.4, 2 + big * 3 + tr()); }
  } else if (kind !== 2) {
    for (let x = 108; x > 54; x -= 5 + tr() * 3) { const big = 1 - Math.abs(x - 88) / 46; up(x, 1.2, (kind === 3 ? 2.6 : 1.6) + big * 1.4 + tr()); }
  }
  rim(teeth, [], [[1, 0.84]]);
  teeth.outline(INK);

  // ---- inside of the mouth: the far gums and teeth, the throat and the tongue
  let inside = null;
  if (open > 0) {
    inside = new Lay(W, H);
    const deep = sh(C.mouth, 0.66);
    if (kind === 1) {
      inside.P([[37, 43], [72, lipY(72)], [68, 46], ...rj([[72, gumY(72)]])], deep);                                                    // throat
      inside.P([...lip.map(([x, y]) => [x - 0.5, y - 1]), ...lip.slice().reverse().map(([x, y]) => [x - 1.5, y + 2.6 + (112 - x) * 0.07])], C.mouthL);   // roof of the mouth
      inside.P(rj([...gum.map(([x, y]) => [x - 1, y + 1.5]), ...gum.slice().reverse().map(([x, y]) => [x - 2, y - 2.4 - (112 - x) * 0.06])]), C.mouth);   // far gum
      const ft = rng(5);
      for (let x = 106; x > 62; x -= 5 + ft() * 2) { const y = lipY(x) + 2.4 + (112 - x) * 0.07; inside.P([[x - 2.2, y], [x, y], [x - 1.4, y + 2.6]], C.toothD); }
      for (let x = 104; x > 64; x -= 5 + ft() * 2) { const y = gumY(x) - 2.2 - (112 - x) * 0.06; inside.P(rj([[x - 2.6, y], [x - 0.4, y], [x - 1.2, y - 2.4]]), C.toothD); }
      const tg = rj([[50, 40.6], [66, 35.2], [82, 32.6], [95, 30.4]]);
      tube(inside, [[tg[0][0], tg[0][1], 3.4], [tg[1][0], tg[1][1], 3.8], [tg[2][0], tg[2][1], 3], [tg[3][0], tg[3][1], 1.5]], C.tongue);
      tint(inside, 1.3, (m) => tube(m, [[tg[1][0], tg[1][1] - 1.8, 1], [tg[2][0], tg[2][1] - 1.5, 0.8], [tg[3][0], tg[3][1] - 0.6, 0.4]], M));
      tint(inside, 0.8, (m) => { m.L(tg[1][0] + 2, tg[1][1] + 0.4, tg[3][0] - 2, tg[3][1] + 0.6, M, 0.5); tube(m, [[tg[0][0], tg[0][1] + 2, 2], [tg[1][0], tg[1][1] + 2.6, 1.2]], M); });
    } else {
      inside.P([[38, 42], ...lip.slice().reverse().map(([x, y]) => [x, y - 1]), ...rj(gum.map(([x, y]) => [x, y + 1]))], C.mouth);
    }
    inside.outline(INK);
  }

  if (kind === 3) { lighter(jaw, 0.3); lighter(sk, 0.3); }

  // ---- the piece of neck that turns with the head: the same pixels as the body underneath
  const out = new HPX(W, H), ox = (TREX.neck.x - TREX.pivot.x) * 2, oy = (TREX.neck.y - TREX.pivot.y) * 2, R2 = JOIN_R * JOIN_R * 4;
  for (let y = 0; y < H * 2; y++) for (let x = 0; x < W * 2; x++) {
    const dx = x - TREX.pivot.x * 2, dy = y - TREX.pivot.y * 2;
    if (dx * dx + dy * dy > R2) continue;
    const c = torso.get(x + ox, y + oy);
    if (c) out.d[y * W * 2 + x] = c;
  }
  for (const l of kind === 1 ? [inside, teeth, jaw, sk] : [inside, jaw, teeth, sk]) if (l) out.stamp(l);
  return out;
}

// ---------------------------------------------------------------- the list of pictures
export const DINO_FRAMES = {
  raptor: cycle(RAPTOR_N, raptor),
  trike: cycle(TRIKE_N, trike),
  anky: cycle(ANKY_N, anky),
  ptero: cycle(PTERO_N, ptero),
  bronto: cycle(BRONTO_N, bronto),
  trex_body: cycle(REX_N, rexBody),
  trex_head: () => { const neck = rexTorso(0, 0, true); return [0, 1, 2, 3].map((k) => rexHead(k, neck)); },
};

export function makeDinoArt(scene) {
  for (const key of Object.keys(DINO_FRAMES)) sheet(scene, key, DINO_FRAMES[key]());
  const a = (key, tex, n, rate, more = {}) => scene.anims.create({ key, frames: Array.from({ length: n }, (_, frame) => ({ key: tex, frame })), frameRate: rate, repeat: -1, ...more });
  a('raptor_walk', 'raptor', RAPTOR_N, 14);
  a('trike_walk', 'trike', TRIKE_N, 9);
  a('anky_walk', 'anky', ANKY_N, 8);
  a('ptero_fly', 'ptero', PTERO_N, 9);
  a('bronto_chew', 'bronto', BRONTO_N, 5);
  a('trex_breathe', 'trex_body', REX_N, 5);
}
