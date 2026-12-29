// Planet BETA: Team Justice's home town, shared by the three stages that happen there (home, home2, ending).
// buildBeta(b, opt) makes the whole place (hills, sea, the base, the square, the park maze, the pond, the windmill hill,
// the launch field, Electro's hangar, the beach, the lighthouse, the radio tower) and returns where everything is.
// Each stage then adds its own things. Everything here is built from b.rnd(), so it is the same on every device.
//   opt.time: 'day' | 'evening' | 'festival'     opt.lift: the windmill lift already runs     opt.sails: the sails already turn
//   opt.screen: the big news screen stands in the square     opt.stage: the festival stage stands there instead
//   opt.ships: 1 (the starship on its pad) | 2 (and the League of Niceness' ship beside it)
import { MODELS } from '../models.js';
import { figure } from '../../sky3d/figure.js';
import { k, clamp, rng, TAU } from '../../sky3d/kit.js';
import { gfx } from '../gfx.js';

// ---------------------------------------------------------------- where things are ([x, z])
export const P = {
  HQ: [0, 330], PLAZA: [0, 190], SQ: [0, -560], WM: [-880, 120], POND: [760, -440], PARK: [-620, -600], LF: [760, 380],
  HANGAR: [-390, 330], TM: [420, 110], LIGHT: [1010, -960], RADIO: [330, 800], STAGE: [0, -752], PIER: [220, -940],
};
export const SEA = 0, TOWN = 20, MESA_H = 60, HEDGE = 56;
export const LOOKS = {
  day: { sky: ['#2f7fe8', '#9fd4ff', '#e8f7ff'], fog: ['#cfeaff', 1100, 4600], sun: { dir: [0.42, 0.8, -0.4], color: '#fff3d6', power: 2.8 }, amb: { sky: '#cfe6ff', ground: '#86a870', power: 1.05 }, rim: { color: '#ffe6b0', power: 0.8 }, shadow: 420 },
  evening: { sky: ['#2b2f80', '#ff9a6a', '#ffdca8'], fog: ['#f2ac8c', 900, 4200], sun: { dir: [-0.72, 0.34, -0.5], color: '#ffb070', power: 2.5 }, amb: { sky: '#b6a6e6', ground: '#80605a', power: 0.95 }, rim: { color: '#ff7ab0', power: 1.0 }, stars: 0.35, shadow: 420 },
  festival: { sky: ['#1f6fe0', '#8fd0ff', '#fff2d6'], fog: ['#d6eeff', 1200, 5000], sun: { dir: [0.3, 0.85, -0.42], color: '#fff6dc', power: 3.0 }, amb: { sky: '#d6eaff', ground: '#8fb078', power: 1.1 }, rim: { color: '#ffd0e8', power: 0.9 }, shadow: 420 },
};

// ---------------------------------------------------------------- the ground
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bump = (x, z, c, r0, r1) => 1 - sm(r0, r1, Math.hypot(x - c[0], z - c[1]));
const mixn = (a, b, t) => a + (b - a) * t;
/** How high the ground of Beta is at (x, z). */
export function H(x, z) {
  let y = TOWN + Math.sin(x * 0.0041 + 0.7) * Math.cos(z * 0.0037) * 8 + Math.sin(x * 0.011) * Math.sin(z * 0.013) * 2.5;
  y = mixn(y, TOWN, Math.max(1 - sm(0.8, 1.15, Math.hypot(x / 640, (z + 180) / 660)), 1 - sm(300, 430, Math.max(Math.abs(x - P.PARK[0]), Math.abs(z - P.PARK[1])))));   // the town and the park are flat
  y += sm(880, 1700, z) * 300 * (0.62 + 0.38 * Math.sin(x * 0.0031 + 1)) + sm(1240, 1900, -x) * 240 * (0.62 + 0.38 * Math.cos(z * 0.0034)); // far hills
  y += bump(x, z, P.WM, 190, 430) * 95 + bump(x, z, P.LF, 235, 520) * 60 + bump(x, z, P.RADIO, 40, 200) * 50;
  y = mixn(y, TOWN + 12, bump(x, z, P.TM, 85, 160));                                              // a level garden for the shed
  const s = Math.max(sm(-850, -1050, z), sm(1070, 1260, x));                                    // the beach and the shallow sea
  y = mixn(y, -8, s);
  y = mixn(y, -70, Math.max(sm(-1160, -1600, z), sm(1300, 1700, x)));                           // the deep sea
  y += bump(x, z, P.LIGHT, 50, 140) * 34;                                                       // the lighthouse rock
  y = mixn(y, -44, bump(x, z, P.POND, 190, 300));                                               // the pond
  return y;
}
const ROADS = [[0, 260, 0, -380], [0, -560, -340, -560], [0, -560, 470, -500], [0, 200, 420, 260], [420, 260, 640, 370], [0, 200, -330, 232], [0, 60, -420, 60], [-420, 60, -690, 120], [0, -560, 0, -900], [225, 232, 390, 140]];
const PLAZAS = [[0, 190, 190], [0, -560, 225], [760, 380, 215]];
function segD(x, z, a) { const dx = a[2] - a[0], dz = a[3] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }
export function roadD(x, z) { let d = 1e9; for (const r of ROADS) d = Math.min(d, segD(x, z, r) - 36); for (const p of PLAZAS) d = Math.min(d, Math.hypot(x - p[0], z - p[1]) - p[2]); return d; }
function groundColor(x, z, y, slope) {
  const n = Math.sin(x * 0.021) * Math.sin(z * 0.017) * 0.5 + 0.5, sand = Math.max(sm(-830, -900, z), sm(1050, 1110, x));
  if (Math.hypot(x - P.POND[0], z - P.POND[1]) < 300 && y < 6) return y < -6 ? '#c9b98a' : '#e6d6a0';
  if (y < -2) return '#d6c48c';
  if (sand > 0.5) return k.mix('#f3e2ae', '#ecd596', n);
  if (slope > 0.28) return k.mix('#a39a80', '#8d8672', n);
  const rd = roadD(x, z);
  if (rd < 0) return k.mix('#ecdcb8', '#e2cfa6', n);
  const g = k.mix(k.mix('#58bd56', '#86da66', n), '#a8e27a', clamp((y - 30) / 220, 0, 0.8));
  return rd < 26 ? k.mix('#e6d6ae', g, rd / 26) : sand > 0 ? k.mix(g, '#f3e2ae', sand * 2) : g;
}

// ---------------------------------------------------------------- the people of Beta (when the real models are not there)
const SKIN = ['#f4cda4', '#e3ad7c', '#c98d5c', '#93603f', '#f8dcc0', '#ad7449'], SHIRT = ['#4f9bff', '#ff7a59', '#58c46a', '#ffcf40', '#b57aff', '#ff8fc0', '#3fc8c0', '#e85a5a', '#f2f2f2'], PANTS = ['#3a4a7a', '#5a4638', '#2f6a5a', '#6a3a6a', '#44506a'], HAIRS = ['#3a2a20', '#6a4428', '#d8a848', '#1c1c28', '#b0563a', '#e8e4dc'];
function person(a = {}) {
  const v = a.variant | 0, rep = v === 99, r = rng(101 + v * 7919), pick = (l) => l[(r() * l.length) | 0];
  const skin = pick(SKIN), shirt = rep ? '#3a66d8' : pick(SHIRT), pants = rep ? '#2a3350' : pick(PANTS), hair = pick(HAIRS), style = rep ? 0 : (r() * 4) | 0;
  const fig = figure({ main: shirt, shade: k.darken(shirt, 0.25), dark: k.darken(shirt, 0.6), light: skin, head: skin, suit: shirt, arm: shirt, leg: pants, glove: skin, boot: k.darken(pants, 0.35), belt: k.darken(shirt, 0.25), buckle: k.lighten(shirt, 0.3), badge: false, ink: '#2a2030', blush: k.mix(skin, '#ff6a78', 0.4), tall: rep ? 1 : 0.88 + r() * 0.14 });
  const top = fig.parts.top;
  if (style === 3) top.add(k.cyl(9.5, 9.5, 1, shirt === '#f2f2f2' ? '#e85a5a' : k.darken(shirt, 0.2), { at: [0, 0.3, 0] }), k.cyl(6, 6.6, 4.4, k.darken(shirt, 0.2), { at: [0, 2.6, 0] }));
  else top.add(k.box(14.9, 4.6, 12.5, hair, { r: 2.1, at: [0, -1.2, -0.3] }), k.box(14.9, style === 1 ? 10 : 6, 3.2, hair, { r: 1.5, at: [0, style === 1 ? -6 : -4.4, -5] }));
  if (style === 2) top.add(k.ball(3.4, hair, { at: [0, 2.2, -1] }));
  if (rep) { fig.parts.upper.add(k.box(1.8, 4.6, 0.7, '#e84a4a', { at: [0, 4.6, 3.1] })); fig.parts.handR.add(k.cyl(0.7, 0.7, 5, '#2a2a34', { at: [0, 0.4, 2.2], rot: [1.25, 0, 0] }), k.ball(1.7, '#e84a4a', { at: [0, 1.2, 4.6] })); }
  return { root: fig.root, parts: fig.parts, update: rep ? (s, dt) => fig.update({ ...s, act: s.act === 'idle' ? 'cast' : s.act }, dt) : fig.update };
}
if (!MODELS.beta_person) MODELS.beta_person = { size: [24, 30, 14], make: (kk, a = {}) => person(a) };
if (!MODELS.beta_reporter) MODELS.beta_reporter = { size: [24, 30, 14], make: () => person({ variant: 99 }) };
/** The name of the model to use for the news reporter / for somebody of the town. */
export const repModel = () => (MODELS.reporter ? 'reporter' : 'beta_reporter');
export const has = (name) => !!MODELS[name];

// ---------------------------------------------------------------- pictures
/** Team Justice's emblem: a round badge with a check mark whose long right stroke is a sword. */
export function emblem(size, o = {}) {
  return k.decal(size, size, (c, w) => {
    const r = w / 2; c.translate(r, r);
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(0, 0, r * 0.98, 0, 7); c.fill();
    c.fillStyle = '#17409e'; c.beginPath(); c.arc(0, 0, r * 0.85, 0, 7); c.fill();
    c.fillStyle = '#2a63d8'; c.beginPath(); c.arc(0, 0, r * 0.74, 0, 7); c.fill();
    c.lineCap = 'round'; c.strokeStyle = '#ffffff'; c.lineWidth = r * 0.17;
    c.beginPath(); c.moveTo(-r * 0.5, -r * 0.02); c.lineTo(-r * 0.17, r * 0.36); c.stroke();          // the short stroke
    c.translate(-r * 0.17, r * 0.36); c.rotate(Math.atan2(-0.9, 0.66));                                // the long stroke: a sword
    const L = r * 1.1;
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(L * 0.2, -r * 0.085); c.lineTo(L * 0.86, -r * 0.085); c.lineTo(L, 0); c.lineTo(L * 0.86, r * 0.085); c.lineTo(L * 0.2, r * 0.085); c.fill();
    c.fillStyle = '#bfe0ff'; c.fillRect(L * 0.22, -r * 0.018, L * 0.66, r * 0.036);
    c.fillStyle = '#ffd23f'; c.fillRect(L * 0.17, -r * 0.22, r * 0.08, r * 0.44); c.fillRect(-r * 0.01, -r * 0.05, L * 0.18, r * 0.1); c.beginPath(); c.arc(-r * 0.02, 0, r * 0.085, 0, 7); c.fill();
  }, { px: Math.max(3, Math.min(12, 512 / size)), ...o });
}
/** A board with words on it. */
export function board(text, w, h, bg, fg, o = {}) {
  return k.decal(w, h, (c, W, HH) => {
    c.fillStyle = bg; const r = HH * 0.22; c.beginPath(); c.moveTo(r, 0); c.arcTo(W, 0, W, HH, r); c.arcTo(W, HH, 0, HH, r); c.arcTo(0, HH, 0, 0, r); c.arcTo(0, 0, W, 0, r); c.fill();
    c.fillStyle = fg; c.font = `bold ${HH * 0.62}px Verdana, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, HH * 0.54, W * 0.9);
  }, { px: Math.max(2, Math.min(10, 512 / w)), ...o });
}

// ---------------------------------------------------------------- things made of shapes (each stands on y = 0)
const WALLS = ['#fff4dc', '#ffe1c2', '#dff0ff', '#ffe9a8', '#e6f6d8', '#ffd9e2', '#f2e6ff'], ROOFS = ['#e8604a', '#3f8cff', '#f2a03a', '#4fb878', '#b06ad8', '#e84a7a', '#2fb0b8'];
function tree(r, kind) {
  const s = 0.85 + r() * 0.6;
  if (kind === 'pine') { const c = k.mix('#2f9a5a', '#3fb070', r()); return k.grp({ s }, k.cyl(3, 4, 18, '#8a5a3a', { at: [0, 9, 0], seg: 8 }), k.cone(20, 30, c, { at: [0, 28, 0], seg: 9 }), k.cone(15, 26, k.lighten(c, 0.1), { at: [0, 44, 0], seg: 9 }), k.cone(9, 20, k.lighten(c, 0.2), { at: [0, 58, 0], seg: 9 })); }
  if (kind === 'palm') { const g = k.grp({ s }, k.cyl(2.6, 3.6, 44, '#b08a5a', { at: [3, 22, 0], rot: [0, 0, -0.14], seg: 8 }), k.ball(3.4, '#8a5a3a', { at: [6, 44, 0] })); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.add(k.ball(13, i % 2 ? '#3fb060' : '#56c870', { at: [6 + Math.cos(a) * 12, 42.5, Math.sin(a) * 12], s: [1, 0.16, 0.36], rot: [0, -a, -0.38], seg: 10 })); } return g; }
  const c = k.mix('#3fae52', '#7fd45a', r()), blossom = kind === 'blossom';
  return k.grp({ s }, k.cyl(3.2, 4.4, 24, '#9a6a44', { at: [0, 12, 0], seg: 8 }), k.ball(19, blossom ? '#ffb0d0' : c, { at: [0, 38, 0], s: [1, 0.86, 1], seg: 12 }), k.ball(13, blossom ? '#ffc8e0' : k.lighten(c, 0.12), { at: [11, 46, 5], seg: 10 }), k.ball(12, blossom ? '#ff9cc4' : k.darken(c, 0.08), { at: [-10, 44, -6], seg: 10 }));
}
function house(r, o = {}) {
  const w = o.w || 84 + ((r() * 3) | 0) * 12, d = o.d || 72, h = o.h || 46 + ((r() * 3) | 0) * 10, wall = o.wall || WALLS[(r() * WALLS.length) | 0], roof = o.roof || ROOFS[(r() * ROOFS.length) | 0], rh = 30, lit = o.lit;
  const win = (x, y, z, ry = 0) => k.grp({ at: [x, y, z], rot: [0, ry, 0] }, k.box(15, 15, 1.6, '#ffffff', { r: 0.6 }), k.box(11.5, 11.5, 2, lit ? '#ffd98a' : '#8fd0ff', { glow: lit ? 1.9 : 0.25, rough: 0.2, at: [0, 0, 0.3] }));
  const g = k.grp({}, k.box(w, h, d, wall, { at: [0, h / 2, 0], r: 2 }), k.box(w + 3, 4, d + 3, k.darken(wall, 0.12), { at: [0, 2, 0] }),
    k.slab([[-w / 2 - 7, 0], [w / 2 + 7, 0], [0, rh]], d + 12, roof, { at: [0, h, 0], bevel: 1.2 }),
    k.box(20, 30, 2, k.darken(roof, 0.25), { at: [(o.shop ? -w / 4 : 0), 15, d / 2 + 0.6], r: 1 }), k.ball(1.3, '#ffd23f', { at: [(o.shop ? -w / 4 : 0) + 6, 15, d / 2 + 2] }),
    k.box(10, 22, 10, k.darken(wall, 0.18), { at: [w / 4, h + rh * 0.62, -d / 5] }));
  if (o.shop) {
    g.add(k.box(w * 0.42, 22, 1.6, '#ffffff', { at: [w / 5, 22, d / 2 + 0.3], r: 0.6 }), k.box(w * 0.42 - 4, 18, 2, lit ? '#ffe2a0' : '#a8dcff', { glow: lit ? 1.7 : 0.25, rough: 0.2, at: [w / 5, 22, d / 2 + 0.6] }));
    for (let i = 0; i < 6; i++) g.add(k.box(w / 6, 2, 22, i % 2 ? '#ffffff' : roof, { at: [-w / 2 + w / 12 + (i * w) / 6, 38, d / 2 + 9], rot: [0.35, 0, 0] }));
    if (o.sign) g.add(board(o.sign, Math.min(w - 10, 70), 13, k.darken(roof, 0.3), '#ffffff', { at: [0, h - 1, d / 2 + 1.2] }));
  } else g.add(win(-w / 3.2, 26, d / 2 + 0.2), win(w / 3.2, 26, d / 2 + 0.2));
  if (h > 60) g.add(win(-w / 3.2, h - 18, d / 2 + 0.2), win(w / 3.2, h - 18, d / 2 + 0.2), win(0, h - 18, d / 2 + 0.2));
  g.add(win(w / 2 + 0.2, 26, 0, Math.PI / 2), win(-w / 2 - 0.2, 26, 0, -Math.PI / 2));
  g.userData.size = [w, h, d];
  return g;
}
const lampPost = (lit) => k.grp({}, k.cyl(1.6, 2.4, 44, '#3a466a', { at: [0, 22, 0], seg: 8 }), k.cyl(4, 2, 3, '#3a466a', { at: [0, 45, 0], seg: 8 }), k.ball(5, '#fff0c0', { at: [0, 50, 0], glow: lit ? 3 : 0.5, seg: 10 }));
const bench = () => k.grp({}, k.box(34, 2.4, 11, '#b07a4a', { at: [0, 9, 0], r: 0.8 }), k.box(34, 9, 2, '#b07a4a', { at: [0, 16, -5], r: 0.8 }), k.box(2.4, 9, 10, '#4a4a5a', { at: [-13, 4.5, 0] }), k.box(2.4, 9, 10, '#4a4a5a', { at: [13, 4.5, 0] }));
const bush = (r) => k.ball(10 + r() * 6, k.mix('#3fae52', '#7fd45a', r()), { s: [1.2, 0.75, 1], at: [0, 6, 0], seg: 10 });
const rock = (r, s = 1) => k.ball(12 * s, k.mix('#a39a80', '#c2b8a0', r()), { s: [1 + r() * 0.5, 0.6 + r() * 0.4, 1 + r() * 0.4], at: [0, 4 * s, 0], seg: 7, flat: true, rough: 0.95 });
function flowers(r, n = 7, R = 16) { const g = k.grp({}), cols = ['#ff6fa8', '#ffe14d', '#ffffff', '#ff8a3a', '#b57aff']; for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R; g.add(k.cyl(0.5, 0.5, 6, '#3fa84a', { at: [Math.cos(a) * d, 3, Math.sin(a) * d], seg: 5 }), k.ball(2.4, cols[(r() * cols.length) | 0], { at: [Math.cos(a) * d, 7, Math.sin(a) * d], seg: 7, s: [1, 0.7, 1] })); } return g; }
function fountain() {
  return k.grp({}, k.cyl(62, 66, 12, '#e6dcc6', { at: [0, 6, 0], seg: 28 }), k.cyl(55, 55, 2, '#58c0ff', { at: [0, 11.4, 0], seg: 28, rough: 0.1, glow: 0.3 }), k.cyl(9, 13, 34, '#f2ead6', { at: [0, 24, 0], seg: 12 }),
    k.cyl(30, 12, 7, '#e6dcc6', { at: [0, 42, 0], seg: 20 }), k.cyl(26, 26, 1.4, '#7fd0ff', { at: [0, 45.4, 0], seg: 20, rough: 0.1, glow: 0.3 }), k.cyl(4, 6, 16, '#f2ead6', { at: [0, 52, 0], seg: 10 }), k.ball(6.5, '#ffd23f', { at: [0, 63, 0], metal: 0.6, rough: 0.3 }));
}
function umbrella(c) { const g = k.grp({}, k.cyl(0.9, 0.9, 34, '#ffffff', { at: [0, 17, 0], seg: 6 })); g.add(k.cone(24, 9, c, { at: [0, 36, 0], seg: 8 }), k.cone(12, 9.6, '#ffffff', { at: [0, 36.4, 0], seg: 8 }), k.box(30, 1, 14, k.lighten(c, 0.3), { at: [16, 0.6, 14] })); return g; }
function van() {
  const wheel = (x, z) => k.cyl(7, 7, 5, '#2a2a34', { at: [x, 7, z], rot: [0, 0, Math.PI / 2], seg: 14 });
  return k.grp({}, k.box(44, 34, 78, '#ffffff', { at: [0, 26, -6], r: 4 }), k.box(42, 22, 24, '#ffffff', { at: [0, 20, 43], r: 4 }), k.box(38, 12, 2, '#5ab8ff', { at: [0, 26, 55], rough: 0.15, glow: 0.2 }), k.box(45, 8, 79, '#2a63d8', { at: [0, 22, -6] }),
    wheel(-21, 36), wheel(21, 36), wheel(-21, -28), wheel(21, -28), k.cyl(1.4, 1.4, 16, '#8a94a8', { at: [0, 50, -20], seg: 6 }), k.cyl(13, 3, 6, '#e6ecf6', { at: [0, 60, -20], rot: [0.7, 0, 0], seg: 14 }), k.ball(2, '#ff4d4d', { at: [0, 63, -17], glow: 2 }),
    board('BETA NEWS', 60, 12, '#e8404a', '#ffffff', { at: [22.6, 32, -6], rot: [0, Math.PI / 2, 0] }), board('BETA NEWS', 60, 12, '#e8404a', '#ffffff', { at: [-22.6, 32, -6], rot: [0, -Math.PI / 2, 0] }));
}
function mill() { // the windmill without its sails: 150 tall, the sails' hub at [0, 118, 34]
  return k.grp({}, k.cyl(26, 40, 110, '#fff1d6', { at: [0, 55, 0], seg: 10 }), k.cyl(41, 43, 8, '#b8a888', { at: [0, 4, 0], seg: 10 }), k.cone(33, 38, '#e8604a', { at: [0, 129, 0], seg: 10 }), k.box(16, 26, 3, '#8a5a3a', { at: [0, 13, 39], r: 1 }),
    k.box(12, 12, 3, '#8fd0ff', { at: [0, 66, 30], rough: 0.2 }), k.cyl(3.4, 3.4, 16, '#6a4a34', { at: [0, 118, 30], rot: [Math.PI / 2, 0, 0], seg: 8 }));
}
function sails() { const g = k.grp({}); for (let i = 0; i < 4; i++) g.add(k.grp({ rot: [0, 0, (i / 4) * TAU] }, k.box(3, 74, 2, '#6a4a34', { at: [0, 37, 0] }), k.box(20, 54, 1.4, '#fff8e6', { at: [9, 46, 0.6] }))); g.add(k.ball(6, '#ffd23f', { metal: 0.5, rough: 0.3 })); return g; }
function lighthouse(lit) {
  const g = k.grp({}); const cols = ['#ffffff', '#e8404a', '#ffffff', '#e8404a', '#ffffff'];
  for (let i = 0; i < 5; i++) g.add(k.cyl(22 - i * 2.2 - 2.2, 22 - i * 2.2, 30, cols[i], { at: [0, 15 + i * 30, 0], seg: 14 }));
  g.add(k.cyl(17, 17, 3, '#3a466a', { at: [0, 151, 0], seg: 14 }), k.cyl(9, 9, 18, '#fff3b0', { at: [0, 161, 0], seg: 12, glow: lit ? 3 : 1.6 }), k.cone(14, 16, '#e8404a', { at: [0, 178, 0], seg: 12 }));
  return g;
}
function radioTower() {
  const g = k.grp({}); const HH = 190;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(k.box(3, HH + 2, 3, '#e8404a', { at: [sx * 9, HH / 2, sz * 9], rot: [sz * 0.085, 0, -sx * 0.085] }));
  for (let i = 1; i < 7; i++) { const y = (i / 7) * HH, w = 34 * (1 - i / 7.6); g.add(k.box(w, 2, 2, '#ffffff', { at: [0, y, w / 2] }), k.box(w, 2, 2, '#ffffff', { at: [0, y, -w / 2] }), k.box(2, 2, w, '#ffffff', { at: [w / 2, y, 0] }), k.box(2, 2, w, '#ffffff', { at: [-w / 2, y, 0] })); }
  g.add(k.cyl(1, 1, 30, '#c8d0e0', { at: [0, HH + 14, 0], seg: 6 }), k.cyl(11, 2, 5, '#e6ecf6', { at: [8, HH * 0.72, 0], rot: [0, 0, -1.2], seg: 12 }));
  return g;
}
/** A power cell for the starship (an item). */
export function cellModel() { return k.grp({}, k.cyl(6, 6, 16, '#3fe0ff', { glow: 2.4, seg: 12, opacity: 0.9 }), k.cyl(7, 7, 3, '#ffd23f', { at: [0, 9, 0], metal: 0.6, rough: 0.3, seg: 12 }), k.cyl(7, 7, 3, '#ffd23f', { at: [0, -9, 0], metal: 0.6, rough: 0.3, seg: 12 }), k.cyl(2.4, 2.4, 3, '#d8dde6', { at: [0, 11.6, 0], seg: 8 })); }
/** A time crystal (an item). */
export function crystalModel() { return k.grp({}, k.cone(7, 13, '#b08cff', { at: [0, 6.5, 0], seg: 6, glow: 2.2, flat: true }), k.cone(7, 13, '#d0b8ff', { at: [0, -6.5, 0], seg: 6, glow: 2.2, flat: true, rot: [Math.PI, 0, 0] }), k.torus(11, 0.7, '#ffe14d', { rot: [Math.PI / 2, 0, 0], glow: 2 })); }
/** A festival star (an item). */
export function starModel() { const pts = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 4.6 : 11, a = Math.PI / 2 + (i * Math.PI) / 5; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } return k.grp({}, k.slab(pts, 4, '#ffe14d', { glow: 2.2, bevel: 1 })); }
/** The time machine, when its real model is not there yet: a brass ring gate with a seat. */
function timeMachine() {
  return k.grp({}, k.cyl(30, 34, 6, '#6a5a8a', { at: [0, 3, 0], seg: 16 }), k.torus(30, 3.4, '#ffcf5a', { at: [0, 38, 0], metal: 0.7, rough: 0.3 }), k.torus(22, 1.6, '#b08cff', { at: [0, 38, 0], glow: 2.2 }), k.box(18, 12, 16, '#e84a7a', { at: [0, 12, -4], r: 3 }), k.box(18, 22, 4, '#e84a7a', { at: [0, 22, -11], r: 2 }),
    k.cyl(1.2, 1.2, 14, '#d8dde6', { at: [10, 20, 6], seg: 6, rot: [0.5, 0, 0] }), k.ball(2.6, '#ff4d4d', { at: [10, 26.5, 9.6] }), k.ball(5, '#b08cff', { at: [0, 72, 0], glow: 2.6 }), k.cyl(1, 1, 6, '#ffcf5a', { at: [0, 69, 0], seg: 6 }));
}
/** A rock with a flat grassy top that you can stand on: from y0 up to y1. */
export function mesa(b, x, z, r, y0, y1, o = {}) {
  const h = y1 - y0;
  b.prop(k.grp({}, k.cyl(r, r * 1.1, h, o.rock || '#a89a7c', { at: [0, h / 2, 0], seg: 20, flat: true, rough: 0.95 }), k.cyl(r + 1.5, r + 1.5, 3, o.top || '#6fcf62', { at: [0, h - 1.4, 0], seg: 20 })), { at: [x, y0, z] });
  return b.solid(null, { at: [x, y0, z], size: [1, h, 1], r, id: o.id });
}

// ---------------------------------------------------------------- the town
export function buildBeta(b, opt = {}) {
  const r = b.rnd, lit = opt.time === 'evening', fest = opt.time === 'festival', B = (b.beta = { sailV: opt.sails ? 1 : 0, sailT: opt.sails ? 1 : 0, hammer: !!opt.hammer, fireworks: fest });
  const at = (x, z, dy = 0) => [x, H(x, z) + dy, z];
  b.terrain({ size: [5200, 5200], center: [0, 0], seg: 190, h: H, color: groundColor });
  b.water(SEA, { color: lit ? '#3a6fc8' : '#2f9be8', opacity: 0.8, deadly: true });
  b.bounds = [-1290, -1120, 1200, 905]; b.killY = -200;

  // ---- the sky: a ringed planet, a moon, clouds
  b.far(k.grp({}, k.ball(900, '#ffcf8a', { rough: 0.9 }), k.torus(1500, 70, '#ffe6b8', { rot: [1.25, 0.3, 0], opacity: 0.7 }), k.torus(1280, 40, '#ffb070', { rot: [1.25, 0.3, 0], opacity: 0.6 })), { at: [-7000, 5200, 11000] });
  b.far(k.ball(420, '#dfe8ff', { rough: 1, glow: lit ? 0.6 : 0.2 }), { at: [6500, 6000, 9000] });
  b.far(k.ball(260, '#ffb0d0', { rough: 1, glow: 0.2 }), { at: [9000, 3600, -6000] });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + r(), d = 5200 + r() * 2600, s = 220 + r() * 200; b.far(k.puffs([[0, 0, 0, s], [s * 0.9, -s * 0.2, 0, s * 0.7], [-s * 0.9, -s * 0.15, 0, s * 0.75], [s * 0.3, s * 0.4, 0, s * 0.6]], lit ? '#ffd0c0' : '#ffffff', { glow: 0.25 }), { at: [Math.cos(a) * d, 1300 + r() * 1400, Math.sin(a) * d] }); }

  // ---- Team Justice Base (its front looks south, to -z)
  const [hx, hz] = P.HQ, hy = H(hx, hz), white = '#f6f8ff', blue = '#2a63d8', gold = '#ffd23f';
  const hq = k.grp({}, k.box(280, 90, 150, white, { at: [0, 45, 0], r: 4 }), k.box(286, 8, 156, blue, { at: [0, 92, 0], r: 2 }), k.box(292, 6, 160, '#c8d4ee', { at: [0, 3, 0] }),
    k.box(96, 170, 110, white, { at: [0, 85, 0], r: 4 }), k.box(102, 8, 116, gold, { at: [0, 172, 0], r: 2, metal: 0.5, rough: 0.35 }), k.ball(44, '#6fc0ff', { at: [0, 174, 0], s: [1, 0.7, 1], rough: 0.15, glow: 0.35 }), k.cyl(1.4, 1.4, 50, '#c8d0e0', { at: [0, 228, 0], seg: 6 }), k.ball(4, '#ff4d4d', { at: [0, 254, 0], glow: 2.4 }),
    k.box(60, 56, 6, gold, { at: [0, 28, -76], r: 2, metal: 0.5, rough: 0.35 }), k.box(50, 50, 7, '#17409e', { at: [0, 25, -76.5], r: 1 }), k.box(2, 50, 8, gold, { at: [0, 25, -77] }),
    k.box(120, 4, 40, '#dfe6f6', { at: [0, 2, -92] }), k.box(96, 4, 26, '#eef2fc', { at: [0, 5, -86] }),
    k.cyl(46, 46, 60, white, { at: [-150, 30, -40], seg: 16 }), k.cone(50, 34, blue, { at: [-150, 77, -40], seg: 16 }), k.cyl(46, 46, 60, white, { at: [150, 30, -40], seg: 16 }), k.cone(50, 34, blue, { at: [150, 77, -40], seg: 16 }));
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) hq.add(k.box(22, 18, 2, lit ? '#ffd98a' : '#8fd0ff', { at: [sx * (64 + i * 30), 28 + j * 34, -75.6], glow: lit ? 1.9 : 0.3, rough: 0.2, r: 1 }));
  for (let j = 0; j < 2; j++) hq.add(k.box(40, 12, 2, lit ? '#ffd98a' : '#8fd0ff', { at: [0, 74 + j * 20, -55.6], glow: lit ? 1.9 : 0.3, rough: 0.2, r: 1 }));
  hq.add(emblem(64, { at: [0, 134, -56.2], rot: [0, Math.PI, 0], glow: 0.5 }), board('TEAM JUSTICE', 150, 16, '#17409e', '#ffd23f', { at: [0, 100, -76.4], rot: [0, Math.PI, 0] }));
  for (const sx of [-1, 1]) hq.add(k.cyl(1.2, 1.2, 70, '#c8d0e0', { at: [sx * 108, 35, -104], seg: 6 }), k.box(26, 16, 1, sx < 0 ? '#ff8a1c' : '#3f8cff', { at: [sx * 108 + 13.6, 61, -104] }), k.box(8, 12, 12, '#dfe6f6', { at: [sx * 108, 3, -104] }));
  b.prop(hq, { at: [hx, hy, hz] });
  b.solid(null, { at: [hx, hy, hz], size: [280, 94, 150] }); b.solid(null, { at: [hx, hy, hz], size: [96, 174, 110] });
  b.solid(null, { at: [hx - 150, hy, hz - 40], size: [1, 62, 1], r: 46 }); b.solid(null, { at: [hx + 150, hy, hz - 40], size: [1, 62, 1], r: 46 });
  b.gemLine([hx - 110, hy + 108, hz + 30], [hx - 60, hy + 108, hz + 30], 3); b.gemLine([hx + 60, hy + 108, hz + 30], [hx + 110, hy + 108, hz + 30], 3);

  // ---- Electro's workshop hangar
  const [gx, gz] = P.HANGAR, gy = H(gx, gz), hang = k.grp({}, k.cyl(95, 95, 170, '#c8d4e6', { rot: [Math.PI / 2, 0, 0], seg: 22, metal: 0.4, rough: 0.5 }), k.cyl(97, 97, 8, '#ffd23f', { rot: [Math.PI / 2, 0, 0], at: [0, 0, -84], seg: 22 }), k.cyl(97, 97, 8, '#6a7890', { rot: [Math.PI / 2, 0, 0], at: [0, 0, 84], seg: 22 }),
    k.box(8, 30, 8, '#6a7890', { at: [60, 96, 30] }), k.cone(9, 10, '#3a466a', { at: [60, 114, 30], seg: 8 }), board("ELECTRO'S WORKSHOP", 120, 14, '#17409e', '#ffe14d', { at: [0, 82, -89], rot: [0, Math.PI, 0] }),
    k.slab([[-6, 14], [3, 14], [-1, 3], [6, 3], [-5, -14], [-2, -2], [-8, -2]], 2, '#ffe14d', { at: [0, 62, -89.6], glow: lit ? 2.2 : 0.8 }));
  b.prop(hang, { at: [gx, gy, gz] });
  b.solid(null, { at: [gx, gy, gz], size: [186, 80, 172] });
  const door = (sx) => b.add(k.grp({}, k.box(59, 50, 5, '#8a98b4', { at: [0, 25, 0], r: 1, metal: 0.4, rough: 0.5 }), k.box(40, 4, 6, '#ffd23f', { at: [0, 30, 0] }), k.box(12, 12, 6, lit || opt.hammer ? '#ffe9a0' : '#5a6a8a', { at: [sx * -10, 40, 0], glow: lit || opt.hammer ? 2.2 : 0 })), { at: [gx + sx * 30, gy, gz - 90], name: sx < 0 ? 'hdoorL' : 'hdoorR' });
  door(-1); door(1);
  B.hangarDoor = [gx, gy, gz - 96];
  if (opt.hammer) b.lamp('#ffe9a0', 1.2, 150, [gx, gy + 40, gz - 110]);

  // ---- the launch field on its hill
  const [lx, lz] = P.LF, ly = H(lx, lz);
  b.prop(k.grp({}, k.cyl(176, 180, 5, '#c2c8d6', { at: [0, 2.5, 0], seg: 36 }), k.torus(150, 3, '#ffd23f', { at: [0, 5.3, 0], rot: [Math.PI / 2, 0, 0], glow: lit ? 1.6 : 0.4 }), k.torus(84, 2.4, '#ffffff', { at: [0, 5.3, 0], rot: [Math.PI / 2, 0, 0] })), { at: [lx, ly, lz] });
  b.solid(null, { at: [lx, ly, lz], size: [1, 5, 1], r: 178 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.prop(k.grp({}, k.cyl(3, 4, 5, '#3a466a', { at: [0, 2.5, 0], seg: 8 }), k.ball(3, i % 2 ? '#ff5a5a' : '#5ae0ff', { at: [0, 6, 0], glow: 2.6, seg: 8 })), { at: [lx + Math.cos(a) * 164, ly + 5, lz + Math.sin(a) * 164] }); }
  b.prop(k.grp({}, k.box(30, 150, 30, '#e8404a', { at: [0, 75, 0] }), k.box(34, 6, 34, '#ffffff', { at: [0, 40, 0] }), k.box(34, 6, 34, '#ffffff', { at: [0, 90, 0] }), k.box(34, 6, 34, '#ffffff', { at: [0, 140, 0] }), k.box(70, 5, 16, '#8a94a8', { at: [-40, 96, 0] }), k.ball(5, '#ff4d4d', { at: [0, 156, 0], glow: 2.6 })), { at: [lx + 150, ly, lz + 120], solid: [30, 150, 30] });
  for (const [ox, oz] of [[120, -150], [165, -110]]) b.prop(k.grp({}, k.cyl(22, 22, 50, '#f2f4fa', { at: [0, 25, 0], seg: 14 }), k.ball(22, '#f2f4fa', { at: [0, 50, 0], s: [1, 0.5, 1], seg: 14 }), k.box(46, 6, 6, '#2a63d8', { at: [0, 30, 0] })), { at: [lx + ox, ly, lz + oz], solid: 22 });
  B.ship = [lx + 30, ly + 5, lz]; B.shipYaw = -Math.PI / 2; B.console = [lx - 150, ly + 5, lz + 78];
  if (opt.ships) { b.model('starship', { at: B.ship, ry: B.shipYaw, s: 2.3, id: 'ship' }); b.solid(null, { at: [B.ship[0] + 30, B.ship[1], B.ship[2]], size: [270, 84, 120] }); }
  if (opt.ships > 1) { b.model('niceship', { at: [lx - 250, H(lx - 250, lz + 260), lz + 260], ry: -2.2, s: 2.1, id: 'ship2' }); b.solid(null, { at: [lx - 250, H(lx - 250, lz + 260), lz + 260], size: [1, 80, 1], r: 90 }); }
  b.prop(k.grp({}, k.box(30, 22, 16, '#3a466a', { at: [0, 11, 0], r: 2 }), k.box(26, 14, 2, '#3fe0ff', { at: [0, 25, -3], rot: [-0.5, 0, 0], glow: 2 }), k.cyl(3, 3, 6, '#ffd23f', { at: [-9, 24, 6], seg: 8 }), k.cyl(3, 3, 6, '#ffd23f', { at: [0, 24, 6], seg: 8 }), k.cyl(3, 3, 6, '#ffd23f', { at: [9, 24, 6], seg: 8 })), { at: B.console, ry: Math.PI / 2, solid: [16, 22, 30] });

  // ---- the town square: the fountain, and the news screen or the festival stage
  const [sx0, sz0] = P.SQ;
  b.prop(fountain(), { at: at(sx0, sz0) }); b.solid(null, { at: at(sx0, sz0), size: [1, 12, 1], r: 64 }); b.solid(null, { at: at(sx0, sz0), size: [1, 46, 1], r: 14 });
  let fT = 0; b.tick((t, dt) => { fT -= dt; if (fT > 0) return; fT = 0.07; const c = gfx.camera.position; if (Math.abs(c.x - sx0) + Math.abs(c.z - sz0) > 900) return; gfx.burst({ x: sx0, y: TOWN + 66, z: sz0 }, { n: 2, colors: ['#bfeaff', '#ffffff'], speed: 46, dir: [0, 1, 0], spread: 0.55, life: 0.8, size: 3, grav: 170 }); });
  const [tx, tz] = P.STAGE;
  if (opt.screen) {
    b.prop(k.grp({}, k.box(170, 96, 10, '#2a3350', { at: [0, 78, 0], r: 3 }), k.box(10, 34, 10, '#3a466a', { at: [-60, 15, 0] }), k.box(10, 34, 10, '#3a466a', { at: [60, 15, 0] }), k.box(150, 6, 30, '#3a466a', { at: [0, 3, 0] })), { at: at(tx, tz), solid: [170, 126, 12] });
    b.add(board('BETA NEWS', 156, 84, '#17409e', '#ffffff', { glow: 1.2 }), { at: at(tx, tz + 5.6, 78), name: 'screenA' });
    const eye = b.add(k.decal(156, 84, (c, W, HH) => { c.fillStyle = '#1a0c30'; c.fillRect(0, 0, W, HH); c.fillStyle = '#f4ecff'; c.beginPath(); c.ellipse(W / 2, HH / 2, W * 0.42, HH * 0.36, 0, 0, 7); c.fill(); c.fillStyle = '#a03ad8'; c.beginPath(); c.arc(W / 2, HH / 2, HH * 0.3, 0, 7); c.fill(); c.fillStyle = '#12061e'; c.beginPath(); c.ellipse(W / 2, HH / 2, HH * 0.09, HH * 0.24, 0, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(W / 2 + HH * 0.12, HH / 2 - HH * 0.12, HH * 0.05, 0, 7); c.fill(); c.fillStyle = '#ffe14d'; c.font = `bold ${HH * 0.13}px Verdana`; c.textAlign = 'center'; c.fillText('OCTAVIA IS COMING!', W / 2, HH * 0.95); }, { px: 4, glow: 1.3 }), { at: at(tx, tz + 5.8, 78), name: 'screenB' });
    eye.visible = false;
    b.prop(van(), { at: at(tx + 150, tz + 40), ry: -0.5 }); for (const s of [-1, 1]) b.solid(null, { at: at(tx + 150 + Math.sin(-0.5) * 30 * s, tz + 40 + Math.cos(-0.5) * 30 * s), size: [1, 60, 1], r: 26 });
  }
  if (opt.stage) {
    b.prop(k.grp({}, k.box(260, 14, 96, '#b07a4a', { at: [0, 7, 0], r: 1 }), k.box(264, 4, 100, '#e8404a', { at: [0, 15, 0] }), k.box(260, 110, 6, '#17409e', { at: [0, 70, -46] }), k.box(8, 124, 8, '#ffd23f', { at: [-130, 62, -46] }), k.box(8, 124, 8, '#ffd23f', { at: [130, 62, -46] }), k.box(276, 8, 10, '#ffd23f', { at: [0, 128, -46] })), { at: at(tx, tz) });
    b.solid(null, { at: at(tx, tz), size: [260, 17, 96] }); b.solid(null, { at: at(tx, tz - 46), size: [260, 126, 8] });
    b.box(120, 6, 16, '#c89060', { at: at(tx, tz + 56) }); b.box(120, 12, 12, '#c89060', { at: at(tx, tz + 50) });
    b.add(emblem(84, { glow: 0.6 }), { at: at(tx, tz - 42.6, 76) });
    b.add(board('WELCOME HOME, HEROES!', 230, 20, '#ffd23f', '#17409e', { glow: 0.5 }), { at: at(tx, tz - 40, 134) });
  }
  B.stageTop = TOWN + 17;

  // ---- houses and shops
  const houses = [], addHouse = (x, z, ry, o = {}) => { const g = house(r, { lit, ...o }), sz = g.userData.size, y = H(x, z), q = sz[0] / 2 - sz[2] / 2; b.prop(g, { at: [x, y, z], ry }); for (const s of [-1, 0, 1]) b.solid(null, { at: [x + Math.cos(ry) * q * s, y, z - Math.sin(ry) * q * s], size: [1, sz[1] + 18, 1], r: sz[2] / 2 }); houses.push([x, z]); };
  const SHOPS = ['BAKERY', 'TOYS', 'BOOKS', 'ICE CREAM', 'CAPES', 'FRUIT', 'PETS', 'MUSIC'];
  [20, 48, 132, 160, 200, 228, 312, 340].forEach((deg, i) => { const a = (deg * Math.PI) / 180, x = sx0 + Math.cos(a) * 305, z = sz0 + Math.sin(a) * 305; if (Math.abs(x - tx) < 190 && z < sz0 - 150) return; addHouse(x, z, Math.atan2(sx0 - x, sz0 - z), { shop: true, sign: SHOPS[i], h: 46 + (i % 3) * 10 }); });
  for (const s of [-1, 1]) [-190, -50, 90].forEach((z, i) => addHouse(s * 262, z, s < 0 ? Math.PI / 2 : -Math.PI / 2, { shop: i === 1, sign: s < 0 ? 'CAFE' : 'MAPS' }));
  for (const [x, z, ry] of [[-330, -760, 0.6], [330, -790, -0.5], [470, -250, -1.2], [-470, -130, 1.3], [610, 50, -2.2], [-560, -250, 1.2], [480, -660, -0.8], [300, 520, 3.1], [-600, 520, 2.4]]) addHouse(x, z, ry);
  B.houses = houses;

  // ---- the garden shed with the time machine
  const [mx, mz] = P.TM;
  b.prop(k.grp({}, k.box(4, 84, 4, '#9a6a44', { at: [-44, 42, -40] }), k.box(4, 84, 4, '#9a6a44', { at: [44, 42, -40] }), k.box(4, 84, 4, '#9a6a44', { at: [-44, 42, 40] }), k.box(4, 84, 4, '#9a6a44', { at: [44, 42, 40] }), k.slab([[-56, 0], [56, 0], [0, 26]], 100, '#4fb878', { at: [0, 84, 0], bevel: 1 }), k.box(88, 26, 3, '#c89060', { at: [0, 13, -41] }), board('GARDEN SHED', 60, 11, '#8a5a3a', '#fff4dc', { at: [0, 90, 51] })), { at: at(mx, mz) });
  b.solid(null, { at: at(mx, mz - 41), size: [88, 26, 4] });
  if (opt.timeMachine) { if (has('timemachine')) b.model('timemachine', { at: at(mx, mz), ry: 0, id: 'tm' }); else { b.add(timeMachine(), { at: at(mx, mz), name: 'tm' }); } b.solid(null, { at: at(mx, mz), size: [1, has('timemachine') ? 62 : 8, 1], r: 27 }); }
  else b.prop(k.grp({}, k.box(30, 20, 20, '#c89060', { at: [0, 10, 0] }), k.box(20, 14, 16, '#e8c080', { at: [26, 7, 6] }), k.cyl(8, 8, 18, '#e8604a', { at: [-28, 9, 4], seg: 10 })), { at: at(mx, mz - 10), solid: [80, 20, 22] });

  // ---- the windmill hill: a rock on top, a lift up its side, the mill and its sails
  const [wx, wz] = P.WM, wy = H(wx, wz), top = wy + MESA_H;
  mesa(b, wx, wz, 150, wy - 6, top);
  b.prop(mill(), { at: [wx - 70, top, wz + 20], ry: Math.PI / 2 }); b.solid(null, { at: [wx - 70, top, wz + 20], size: [1, 120, 1], r: 38 });
  const sl = b.add(sails(), { at: [wx - 70 + 37, top + 118, wz + 20], rot: [0, Math.PI / 2, 0] });
  b.tick((t, dt) => { B.sailV += (B.sailT - B.sailV) * Math.min(1, dt * 1.5); sl.rotation.z += dt * B.sailV * 1.1; });
  B.liftAt = [wx + 186, H(wx + 186, wz) - 2, wz];
  b.platform({ at: B.liftAt, to: [wx + 186, top - 8, wz], size: [64, 8, 64], color: '#e8c080', secs: 3.2, wait: 1.6, id: 'lift', moving: !!opt.lift });
  for (const dz of [-34, 34]) b.prop(k.grp({}, k.box(5, MESA_H + 70, 5, '#8a5a3a', { at: [0, (MESA_H + 70) / 2, 0] }), k.ball(4, '#ffd23f', { at: [0, MESA_H + 72, 0] })), { at: [wx + 222, H(wx + 222, wz + dz) - 4, wz + dz] });
  B.mesaTop = top; B.vane = [wx + 250, H(wx + 250, wz + 70), wz + 70];

  // ---- the pond: an island, lily pads (one drifts)
  const [px, pz] = P.POND; B.island = SEA + 12;
  mesa(b, px, pz, 84, -46, B.island, { rock: '#b8a888' });
  b.prop(tree(r, 'blossom'), { at: [px - 40, B.island, pz + 44], solid: 5 });
  const pad = () => k.grp({}, k.cyl(26, 24, 5, '#4fb85a', { at: [0, 2.5, 0], seg: 14 }), k.cyl(21, 21, 1, '#7fdc6a', { at: [0, 5.2, 0], seg: 14 }), k.ball(4, '#ff9cc4', { at: [12, 7, -8], s: [1, 0.6, 1], seg: 8 }));
  B.pads = [[-248, 30], [-196, -22], [-150, 26]].map(([ox, oz]) => [px + ox, pz + oz]);
  for (const [x, z] of [B.pads[0], B.pads[2]]) { b.prop(pad(), { at: [x, SEA - 2, z] }); b.solid(null, { at: [x, SEA - 2, z], size: [1, 5.4, 1], r: 26 }); }
  b.platform({ at: [B.pads[1][0], SEA - 2, B.pads[1][1] - 24], to: [B.pads[1][0], SEA - 2, B.pads[1][1] + 24], size: [46, 5.4, 46], secs: 2.6, wait: 0.8, obj: pad(), id: 'pad' });
  for (const [ox, oz] of [[140, 150], [60, -170], [-60, 160]]) b.prop(pad(), { at: [px + ox, SEA - 3.5, pz + oz], ry: ox });
  b.prop(k.grp({}, k.box(60, 4, 26, '#b07a4a', { at: [0, 2, 0] }), k.box(4, 20, 4, '#8a5a3a', { at: [-26, -6, 10] }), k.box(4, 20, 4, '#8a5a3a', { at: [26, -6, 10] })), { at: [px - 40, SEA + 4, pz + 268], solid: [60, 4, 26] }); // a little dock
  B.dock = [px - 40, SEA + 8, pz + 268]; B.pondShore = [px - 310, H(px - 310, pz + 40), pz + 40];

  // ---- the park: a hedge maze (one lane round a room in the middle)
  const [kx, kz] = P.PARK, ky = TOWN, hedge = (x0, z0, x1, z1) => { const w = Math.abs(x1 - x0) + 18, d = Math.abs(z1 - z0) + 18, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; b.prop(k.grp({}, k.box(w, HEDGE, d, '#3f9a4a', { at: [0, HEDGE / 2, 0], r: 6 }), k.box(w + 2, 8, d + 2, '#58b85a', { at: [0, HEDGE - 2, 0], r: 4 })), { at: [kx + cx, ky, kz + cz] }); b.solid(null, { at: [kx + cx, ky, kz + cz], size: [w, HEDGE, d] }); };
  const O = 240, I = 130;
  hedge(-O, -O, O, -O); hedge(-O, -O, -O, O); hedge(-O, O, O, O); hedge(O, -O, O, 130);          // the outer wall (its door: the north end of the east side)
  hedge(-I, -I, I, -I); hedge(-I, -I, -I, I); hedge(I, -I, I, I); hedge(-I, I, -40, I); hedge(40, I, I, I); // the room (its door: the middle of the north side)
  hedge(I, I, I, O);                                                                             // the lane is shut to the left of the way in
  B.mazeIn = [kx + O + 40, ky, kz + 185]; B.mazeGate1 = [kx, ky, kz - 185]; B.mazeGate2 = [kx, ky, kz + I]; B.mazeMid = [kx, ky, kz];
  b.prop(k.grp({}, k.box(6, 70, 6, '#8a5a3a', { at: [0, 35, -52] }), k.box(6, 70, 6, '#8a5a3a', { at: [0, 35, 52] }), k.box(8, 12, 116, '#e8604a', { at: [0, 74, 0], r: 2 }), board('THE PARK MAZE', 96, 11, '#fff4dc', '#3f7a3a', { at: [4.2, 74, 0], rot: [0, Math.PI / 2, 0] })), { at: [kx + O + 4, ky, kz + 185] });
  b.gemLine([kx + 185, kz + 120], [kx + 185, kz - 150], 6); b.gemLine([kx + 130, kz - 185], [kx - 150, kz - 185], 6); b.gemLine([kx - 185, kz - 120], [kx - 185, kz + 150], 6); b.gemLine([kx - 120, kz + 185], [kx + 90, kz + 185], 5);
  // a playground and benches beside it
  b.prop(k.grp({}, k.box(4, 44, 4, '#e8404a', { at: [-22, 22, 0] }), k.box(4, 44, 4, '#e8404a', { at: [22, 22, 0] }), k.box(52, 4, 4, '#e8404a', { at: [0, 44, 0] }), k.box(1, 30, 1, '#c8d0e0', { at: [-8, 28, 0] }), k.box(1, 30, 1, '#c8d0e0', { at: [8, 28, 0] }), k.box(20, 2, 8, '#3f8cff', { at: [0, 13, 0] })), { at: at(kx + 330, kz - 190), ry: 0.4 });
  b.prop(k.grp({}, k.box(30, 40, 30, '#ffcf40', { at: [0, 20, 0], r: 2 }), k.box(16, 3, 70, '#3f8cff', { at: [0, 20, 44], rot: [0.5, 0, 0] }), k.cone(24, 18, '#e8404a', { at: [0, 50, 0], seg: 4, rot: [0, Math.PI / 4, 0] })), { at: at(kx + 330, kz - 290), ry: -0.3, solid: 17 });

  // ---- the beach: umbrellas, a pier with a boat, palms, the lighthouse; the radio tower on its hill
  for (let i = 0; i < 9; i++) { const x = -900 + i * 215 + r() * 60, z = -905 - r() * 40; if (Math.abs(x - P.PIER[0]) < 80 || Math.abs(x) < 70) continue; b.prop(umbrella(ROOFS[i % ROOFS.length]), { at: at(x, z), ry: r() * 6 }); }
  for (let i = 0; i < 14; i++) { const x = -1100 + i * 160 + r() * 70, z = -865 - r() * 30; if (Math.abs(x) < 80) continue; b.prop(tree(r, 'palm'), { at: at(x, z), ry: r() * 6, solid: 4 }); }
  const [ix, iz] = P.PIER;
  for (let i = 0; i < 5; i++) b.prop(k.grp({}, k.box(46, 4, 44, i % 2 ? '#b07a4a' : '#c08a58', { at: [0, 0, 0] }), k.box(5, 30, 5, '#8a5a3a', { at: [-19, -15, 16] }), k.box(5, 30, 5, '#8a5a3a', { at: [19, -15, 16] })), { at: [ix, 8, iz - i * 44] });
  b.solid(null, { at: [ix, 4, iz - 88], size: [46, 6, 220] });
  b.prop(k.grp({}, k.ball(30, '#e8404a', { s: [0.5, 0.4, 1.3], at: [0, 2, 0], seg: 12 }), k.box(24, 3, 50, '#fff4dc', { at: [0, 8, 0] }), k.cyl(1.2, 1.2, 50, '#8a5a3a', { at: [0, 32, 4], seg: 6 }), k.slab([[0, 0], [22, 0], [0, 40]], 1, '#ffffff', { at: [1, 12, 4], rot: [0, Math.PI / 2, 0] })), { at: [ix + 62, SEA - 1, iz - 150], ry: 0.3 });
  b.gemLine([ix, 24, iz - 20], [ix, 24, iz - 170], 6);
  const [qx, qz] = P.LIGHT; b.prop(lighthouse(lit), { at: at(qx, qz, -2), solid: 22 });
  const beam = b.add(k.grp({}, k.cone(26, 300, '#fff3b0', { rot: [Math.PI / 2, 0, 0], at: [0, 0, -150], opacity: lit ? 0.22 : 0.08, glow: 1.2, seg: 10 })), { at: at(qx, qz, 159) });
  b.tick((t) => { beam.rotation.y = t * 0.8; });
  if (lit) b.lamp('#fff3b0', 1.5, 300, at(qx, qz, 165));
  const [rx, rz] = P.RADIO; b.prop(radioTower(), { at: at(rx, rz, -2), solid: 12 });
  const blink = b.add(k.ball(5, '#ff3030', { glow: 3, own: true }), { at: at(rx, rz, 218) });
  b.tick((t) => { blink.visible = Math.sin(t * 3) > 0; });

  // ---- lamp posts, benches, flowers along the streets and round the square
  let lamps = 0;
  const post = (x, z) => { b.prop(lampPost(lit), { at: at(x, z), solid: 2.5 }); if (lit && lamps++ < 12) b.lamp('#ffd9a0', 1.1, 150, at(x, z, 50)); };
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39; post(sx0 + Math.cos(a) * 236, sz0 + Math.sin(a) * 236); }
  for (const z of [180, -165]) for (const s of [-1, 1]) post(s * 150, z);
  for (const [x, z] of [[-200, 228], [200, 240], [468, 326], [-330, 270], [585, 290], [-360, -520], [300, -520], [0, -800]]) post(x, z);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.9; b.prop(bench(), { at: at(sx0 + Math.cos(a) * 118, sz0 + Math.sin(a) * 118), ry: Math.atan2(-Math.cos(a), -Math.sin(a)) }); }
  for (let i = 0; i < 46; i++) { const x = -1150 + r() * 2250, z = -820 + r() * 1650; if (roadD(x, z) < 8 || H(x, z) < 12 || tooClose(x, z, 30)) continue; b.prop(flowers(r), { at: at(x, z) }); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.prop(flowers(r, 6, 9), { at: at(sx0 + Math.cos(a) * 82, sz0 + Math.sin(a) * 82) }); }

  // ---- trees, bushes and rocks wherever there is room
  function tooClose(x, z, m = 0) {
    if (Math.hypot(x - px, z - pz) < 320 + m || Math.hypot(x - wx, z - wz) < 240 + m || Math.hypot(x - lx, z - lz) < 250 + m) return true;
    if (Math.abs(x - kx) < 290 + m && Math.abs(z - kz) < 290 + m) return true;
    if (Math.abs(x - hx) < 230 + m && Math.abs(z - hz) < 150 + m) return true;
    if (Math.abs(x - gx) < 130 + m && Math.abs(z - gz) < 150 + m) return true;
    if (Math.abs(x - mx) < 80 + m && Math.abs(z - mz) < 80 + m) return true;
    if (Math.abs(x) < 190 + m && z < 260 && z > -400) return true;                               // the main street stays clear
    if (Math.abs(x - tx) < 190 + m && Math.abs(z - tz) < 110 + m) return true;
    for (const h of houses) if (Math.abs(x - h[0]) < 82 + m && Math.abs(z - h[1]) < 82 + m) return true;
    return false;
  }
  let n = 0;
  for (let i = 0; i < 700 && n < 150; i++) {
    const x = -1500 + r() * 2900, z = -840 + r() * 2050, y = H(x, z);
    if (y < 14 || roadD(x, z) < 34 || tooClose(x, z)) continue;
    const out = z > 900 || x < -1290, q = r();
    b.prop(tree(r, y > 90 || out ? 'pine' : q < 0.18 ? 'blossom' : q < 0.4 ? 'pine' : 'round'), { at: [x, y - 1, z], ry: r() * 6, solid: out ? undefined : 5 }); n++;
  }
  for (let i = 0; i < 60; i++) { const x = -1250 + r() * 2400, z = -1000 + r() * 1850, y = H(x, z); if (y < 2 || roadD(x, z) < 20 || tooClose(x, z)) continue; b.prop(i % 3 ? bush(r) : rock(r, 0.6 + r()), { at: [x, y - 1, z], ry: r() * 6 }); }
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; b.prop(rock(r, 1.2 + r()), { at: at(qx + Math.cos(a) * (60 + r() * 60), qz + Math.sin(a) * (60 + r() * 50), -3), ry: r() * 6 }); }

  // ---- gems that show the ways
  b.gemLine([0, -330], [0, -400], 3); b.gemLine([-60, -560], [-320, -560], 7); b.gemLine([70, -552], [440, -505], 8); b.gemLine([60, 205], [400, 255], 7); b.gemLine([440, 268], [600, 350], 4);
  b.gemLine([-60, 60], [-400, 60], 7); b.gemLine([-440, 64], [-660, 112], 5); b.gemLine([0, -640], [0, -860], 5); b.gemLine([-60, 205], [-300, 228], 5);
  return B;
}

/** Things the stories of Beta do to the world on every device: use with sc.custom(name, ...args). Put them in the stage's `cmds`. */
export const betaCmds = {
  sails(w, on) { w.beta.sailT = on ? 1 : 0; },
  hammer(w, on) { w.beta.hammer = on; },
  /** An item appears: kind 'cell' | 'crystal' | 'star'. */
  item(w, id, kind, x, y, z) { if (w.ids.get(id)) return; w.item(id, kind === 'cell' ? cellModel() : kind === 'crystal' ? crystalModel() : starModel(), { at: [x, y, z], r: 24 }); gfx.burst({ x, y, z }, { n: 26, colors: ['#ffffff', '#ffe14d', '#7fe0ff'], speed: 90, life: 0.7, size: 5 }); gfx.flash(x, y, z, '#ffffff', 2, 160, 0.4); },
};

// ---------------------------------------------------------------- helpers for the stories
/** Wait for an event, or until `skip` (a promise) is over, whichever comes first. */
export const either = (sc, ev, skip) => Promise.race([sc.event(ev), skip]);
/** A fight: the guide points at a bad guy of the group until they are all beaten. */
export async function fight(sc, group, text) {
  while (sc.foes(group) > 0) {
    const f = sc.w.foes.find((q) => !q.dead && q.group === group), n = sc.foes(group);
    sc.guide(text + ' (' + n + ')', f.id);
    await sc.until(() => sc.foes(group) !== n);
  }
}
