// The ships of Heroes of the Universes, and the biggest of them all: the JUSTICE TITAN.
//   starship   Team Justice's own spaceship (big, grey, not bright) after Electro's upgrade: blue lightning trim, new engines
//   niceship   the spaceship of the League of Niceness: round, pink, teal and cream, with hearts
//   titan      Electro's invention: one huge spaceship that turns into a giant robot (s.form 0 → 1)
//   cockpit    the inside of the starship (or, variant 1, the Titan's bridge) seen through the pilot's eyes
// Every ship here is built with its NOSE AT +z, its top at +y, standing on y = 0.
import { THREE, TAU, RAD, clamp, lerp, ease } from '../sky3d/kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ==================================================================================================================
// ONE SKIN FOR A WHOLE MODEL
// Every corner of every part carries its own colour, how metallic and how rough it is, how strongly it shines by
// itself and which of the model's eight light switches it listens to. So a moving piece is ONE mesh however many
// colours, metals and lamps it has, and a model can turn its lamps up and down (skin.userData.lit[n]) for nothing.
// ==================================================================================================================
const CH = { TRIM: 0, EYES: 1, HEART: 2, ENGINE: 3, WEAPON: 4, LEGS: 5, ARMS: 6, DOCK: 7 }, CHAN = CH;
function skin() {
  const lit = { value: [1, 1, 1, 1, 1, 1, 1, 1] };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  m.userData.lit = lit.value;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLit = lit;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 surf;\nvarying vec4 vSurf;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvSurf = surf;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSurf;\nuniform float uLit[8];')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor *= vSurf.y;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tmetalnessFactor *= vSurf.x;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vColor.rgb * vSurf.z * uLit[int(vSurf.w + 0.5)];');
  };
  m.customProgramCacheKey = () => 'tj-skin';
  return m;
}
const M4 = new THREE.Matrix4();
function flipTris(g) {
  for (const at of Object.values(g.attributes)) {
    const a = at.array, n = at.itemSize;
    for (let i = 0; i < a.length; i += n * 3) for (let j = 0; j < n; j++) { const t = a[i + n + j]; a[i + n + j] = a[i + 2 * n + j]; a[i + 2 * n + j] = t; }
  }
}
/**
 * Join every still, solid part under `root` into ONE mesh that wears `sk`. Parts made with the kit keep their colour,
 * metal, roughness and glow; part.userData.ch says which light switch a glowing part listens to (default 0).
 * Left alone: see-through parts, painted parts, and anything marked userData.live (or inside a group marked so).
 */
function fuse(root, sk) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), gs = [], gone = [];
  const walk = (o, live, ch) => {
    live = live || o.userData.live || o.userData.lamp; ch = o.userData.ch ?? ch;
    if (o.isMesh && !live && !o.isInstancedMesh && !o.material.map && !o.material.transparent) {
      const m = o.material, g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), n = g.attributes.position.count;
      for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && a !== 'color' && a !== 'surf') g.deleteAttribute(a);
      if (!g.attributes.normal) g.computeVertexNormals();
      const glow = m.emissive && m.emissive.getHex() !== 0 ? m.emissiveIntensity : 0;
      if (!g.attributes.color) {
        const c = new Float32Array(n * 3), q = glow ? m.emissive : m.color;
        for (let i = 0; i < n; i++) { c[i * 3] = q.r; c[i * 3 + 1] = q.g; c[i * 3 + 2] = q.b; }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      }
      if (!g.attributes.surf) {
        const c = new Float32Array(n * 4);
        for (let i = 0; i < n; i++) { c[i * 4] = m.metalness; c[i * 4 + 1] = m.roughness; c[i * 4 + 2] = glow; c[i * 4 + 3] = ch || 0; }
        g.setAttribute('surf', new THREE.BufferAttribute(c, 4));
      }
      M4.multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(M4);
      if (M4.determinant() < 0) flipTris(g);
      gs.push(g); gone.push(o);
    }
    o.children.forEach((c) => walk(c, live, ch));
  };
  walk(root, false, 0);
  gone.forEach((o) => { if (o.children.length === 0 && o.parent) o.parent.remove(o); else o.visible = false; });
  if (gs.length) {
    const g = mergeGeometries(gs); gs.forEach((q) => q.dispose());
    const me = new THREE.Mesh(g, sk); me.castShadow = me.receiveShadow = true; me.userData.fused = true;
    root.add(me);
  }
  return root;
}
/** Mark a glowing part (or a whole group) with the light switch it listens to. */
const on = (part, ch) => { part.userData.ch = ch; return part; };

// ---- shapes -----------------------------------------------------------------------------------------------------
// (the kit's rounded box and ring are very fine; a model of hundreds of parts wants them cheaper)
const GEOS = new Map();
const geoOf = (key, make) => { let g = GEOS.get(key); if (!g) { g = make(); GEOS.set(key, g); } return g; };
const meshOf = (k, g, color, o) => { const m = new THREE.Mesh(g, k.mat(color, o)); m.castShadow = o.shadow !== false && (o.glow ?? 0) < 1.5; m.receiveShadow = o.shadow !== false; return k.place(m, o); };
/** A box w wide, h tall, d deep; o.r rounds its edges (o.seg: how finely, default 1). */
function rb(k, w, h, d, color, o = {}) {
  const r = Math.min(o.r || 0, w / 2, h / 2, d / 2), n = o.seg || 1;
  return meshOf(k, geoOf(`b${w}|${h}|${d}|${r}|${n}`, () => (r > 0.01 ? new RoundedBoxGeometry(w, h, d, n, r) : new THREE.BoxGeometry(w, h, d))), color, o);
}
/** A ring lying in the x-y plane: R its radius, r how thick. o.arc: part of a circle. */
function ring(k, R, r, color, o = {}) { const a = o.arc || TAU, n = o.seg || 18; return meshOf(k, geoOf(`t${R}|${r}|${a}|${n}`, () => new THREE.TorusGeometry(R, r, 6, n, a)), color, o); }
const COLS = new Map();
const colOf = (c) => { let q = COLS.get(c); if (!q) { q = new THREE.Color(c); COLS.set(c, q); } return q; };
const LOFT = new THREE.MeshStandardMaterial({ vertexColors: true });
/**
 * A smooth body along z, from its tail to its nose. rings: [[z, half width, up, down, y], ...]: at each z the body is
 * that wide to each side and reaches `up` above and `down` below the height y. o.sq: 2 is round, 4 is nearly a box.
 * o.seg: corners around. o.sub: extra rings between the given ones. o.paint(p): the colour of the panel whose middle
 * is p = { x, y, z, u (0 top, 0.25 the +x side, 0.5 the belly), v (0 tail .. 1 nose), i, j }: a colour, or
 * [colour, metal, rough, glow, switch]. o.color, o.metal, o.rough: what unpainted panels get.
 */
function loft(k, rings, o = {}) {
  const N = o.seg || 20, sub = o.sub ?? 3, e = 2 / (o.sq || 2.4), n = rings.length;
  const sp = (c) => Math.sign(c) * Math.pow(Math.abs(c), e);
  const val = (i, q) => rings[i][q] || 0;
  const slope = (i, q) => {
    const a = i > 0 ? (val(i, q) - val(i - 1, q)) / (rings[i][0] - rings[i - 1][0]) : null, b = i < n - 1 ? (val(i + 1, q) - val(i, q)) / (rings[i + 1][0] - rings[i][0]) : null;
    if (a === null) return b; if (b === null) return a;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const R = [];
  for (let i = 0; i < n - 1; i++) {
    const h = rings[i + 1][0] - rings[i][0];
    for (let s = 0; s < sub; s++) {
      const t = s / sub, t2 = t * t, t3 = t2 * t, r = [rings[i][0] + h * t];
      for (let q = 1; q < 5; q++) { const v = (2 * t3 - 3 * t2 + 1) * val(i, q) + (t3 - 2 * t2 + t) * h * slope(i, q) + (-2 * t3 + 3 * t2) * val(i + 1, q) + (t3 - t2) * h * slope(i + 1, q); r.push(q < 4 ? Math.max(0, v) : v); }
      R.push(r);
    }
  }
  R.push([0, 1, 2, 3, 4].map((q) => val(n - 1, q)));
  const M = R.length - 1, P = [], Nn = [];
  for (let i = 0; i <= M; i++) for (let j = 0; j < N; j++) {
    const a = (j / N) * TAU, s = Math.sin(a), c = Math.cos(a), r = R[i];
    P.push([r[1] * sp(s), r[4] + (c >= 0 ? r[2] : r[3]) * sp(c), r[0]]); Nn.push([0, 0, 0]);
  }
  const id = (i, j) => i * N + (j % N), quads = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const addN = (a, b, c) => { A.fromArray(P[b]).sub(C.fromArray(P[a])); B.fromArray(P[c]).sub(C); A.cross(B); for (const q of [a, b, c]) { Nn[q][0] += A.x; Nn[q][1] += A.y; Nn[q][2] += A.z; } };
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const a = id(i, j), b = id(i, j + 1), c = id(i + 1, j + 1), d = id(i + 1, j); addN(a, d, b); addN(b, d, c); quads.push([a, d, b, b, d, c, i, j]); }
  for (const q of Nn) { const l = Math.hypot(q[0], q[1], q[2]) || 1; q[0] /= l; q[1] /= l; q[2] /= l; }
  const pos = [], nor = [], col = [], srf = [];
  const base = [o.color || '#ffffff', o.metal ?? 0.12, o.rough ?? 0.45, 0, 0];
  const put = (p, nn, s) => { const q = colOf(s[0]); pos.push(p[0], p[1], p[2]); nor.push(nn[0], nn[1], nn[2]); col.push(q.r, q.g, q.b); srf.push(s[1] ?? base[1], s[2] ?? base[2], s[3] || 0, s[4] || 0); };
  for (const q of quads) {
    const i = q[6], j = q[7], pa = P[q[0]], pc = P[q[4 + 1]];
    let s = base;
    if (o.paint) {
      const mid = P[id(i, j)], far = P[id(i + 1, j + 1)];
      const r = o.paint({ x: (mid[0] + far[0]) / 2, y: (mid[1] + far[1]) / 2, z: (mid[2] + far[2]) / 2, u: (j + 0.5) / N, v: (i + 0.5) / M, i, j });
      if (r) s = typeof r === 'string' ? [r] : r;
    }
    if (pa === pc) continue;
    for (let t = 0; t < 6; t++) put(P[q[t]], Nn[q[t]], s);
  }
  // lids on the two ends, where the body does not come to a point
  for (const [i, dir] of [[0, -1], [M, 1]]) {
    if (R[i][1] < 0.05 || o.cap === false) continue;
    const cz = [0, R[i][4] + (R[i][2] - R[i][3]) / 2, R[i][0]], nn = [0, 0, dir], s = o.capColor ? (typeof o.capColor === 'string' ? [o.capColor] : o.capColor) : base;
    for (let j = 0; j < N; j++) { const a = P[id(i, j)], b = P[id(i, j + 1)]; if (dir < 0) { put(cz, nn, s); put(a, nn, s); put(b, nn, s); } else { put(cz, nn, s); put(b, nn, s); put(a, nn, s); } }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('surf', new THREE.Float32BufferAttribute(srf, 4));
  const me = new THREE.Mesh(g, LOFT); me.castShadow = me.receiveShadow = true;
  return k.place(me, o);
}
/** How wide and tall a loft's rings are at z (straight between the rings): [half width, up, down, y]. */
function ringAt(rings, z) {
  let i = 0; while (i < rings.length - 2 && z > rings[i + 1][0]) i++;
  const t = clamp((z - rings[i][0]) / (rings[i + 1][0] - rings[i][0]), 0, 1);
  return [1, 2, 3, 4].map((q) => lerp(rings[i][q] || 0, rings[i + 1][q] || 0, t));
}
/** A flat plate lying down, from its outline seen from above: [[x, z], ...]; `thick` in y. */
const deck = (k, pts, thick, color, o = {}) => k.slab(pts, thick, color, { ...o, rot: [Math.PI / 2, 0, 0] });
/** A flat plate standing up along the ship, from its outline seen from the side: [[z, y], ...]; `thick` in x. */
const fin = (k, pts, thick, color, o = {}) => k.slab(pts, thick, color, { ...o, rot: [0, -Math.PI / 2, 0] });
/** The outline of a zig-zag lightning stripe from x = 0 to `len`, `w` thick, its teeth `amp` high. */
function zig(len, amp, teeth, w) {
  const top = [], bot = [];
  for (let i = 0; i <= teeth * 2; i++) { const x = (i / (teeth * 2)) * len, y = i === 0 || i === teeth * 2 ? 0 : (i % 2 ? amp : -amp); top.push([x, y + w / 2]); bot.unshift([x + w * 0.5 * (i % 2 ? -1 : 1) * (i > 0 && i < teeth * 2 ? 1 : 0), y - w / 2]); }
  return top.concat(bot);
}
/** The outline of a heart `w` wide, its point at the bottom, its middle at 0, 0. */
function heart(w, n = 20) {
  const pts = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * TAU, s = Math.sin(t); pts.push([(16 * s * s * s) / 32 * w, ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 32 + 0.08) * w]); }
  return pts;
}
/**
 * The Team Justice emblem, r big, facing +z: a golden ring round a blue disc, and on it the check mark whose long
 * stroke is a sword. o.ring, o.disc, o.blade, o.gold: other colours (the mirror twins wear it in theirs). o.glow: the disc shines.
 */
function emblem(k, r, o = {}) {
  const g = k.grp(o), u = r / 7.6, d = Math.SQRT1_2, V = [-2, -2.8], at = (t, n = 0) => [(V[0] + d * t + d * n) * u, (V[1] + d * t - d * n) * u];
  const gold = o.gold || '#ffd23f', GM = { rough: 0.3, metal: 0.3 }, th = o.thick || r * 0.16;
  g.add(k.cyl(r, r, th, o.ring || gold, { rot: [Math.PI / 2, 0, 0], seg: 28, ...GM }));
  g.add(on(k.cyl(r * 0.78, r * 0.78, th * 1.25, o.disc || '#1b2a8a', { rot: [Math.PI / 2, 0, 0], seg: 28, rough: 0.3, glow: o.glow || 0, glowColor: o.discGlow }), CH.HEART));
  const z = th * 0.62 + 0.02, bar = (a, b, w, col, zz = z) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); g.add(rb(k, L + w, w, th * 0.6, col, { r: w * 0.3, at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, zz], rot: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])], ...GM, shadow: false })); };
  bar([-4.5 * u, -0.3 * u], [V[0] * u, V[1] * u], 1.25 * u, gold); bar([V[0] * u, V[1] * u], at(2.4), 1.25 * u, gold); bar(at(2.4, -1.9), at(2.4, 1.9), 0.95 * u, gold, z + th * 0.1);
  g.add(k.slab([at(2.4, -0.85), at(8.0, -0.85), at(9.9), at(8.0, 0.85), at(2.4, 0.85)], th * 0.6, o.blade || '#ffffff', { bevel: 0.05 * u, at: [0, 0, z], rough: 0.25, metal: 0.2, shadow: false }));
  return g;
}

// ---- fire -------------------------------------------------------------------------------------------------------
let FLAMEG = null;
/** An engine's fire pointing to -z from where it stands: fire.userData.set(length, t) every frame (length 0: out). */
function flame(k, w, colors, o = {}) {
  if (!FLAMEG) {
    const pr = [[0, 0]];
    for (let i = 0; i <= 12; i++) { const t = i / 12; pr.push([Math.max(0.9 * (1 - t) * (1 - t), Math.pow(Math.sin(Math.PI * Math.sqrt(t)), 0.7)) || 0, t]); }
    pr[pr.length - 1][0] = 0;
    FLAMEG = new THREE.LatheGeometry(pr.map((p) => new THREE.Vector2(p[0], p[1])), 14); FLAMEG.rotateX(-Math.PI / 2);
  }
  const g = k.grp(o), seed = (o.seed || 0) * 2.1;
  const shells = [[1, 1, colors[0], 0.55, 0.78], [0.5, 0.62, colors[1], 2.2, 1]].map(([ws, ls, c, glow, op], i) => {
    const m = new THREE.Mesh(FLAMEG, k.mat(i ? c : '#000000', { glowColor: c, glow, opacity: op })); m.castShadow = m.receiveShadow = false; m.renderOrder = 3 + i; m.userData.w = w * ws; m.userData.l = ls; g.add(m); return m;
  });
  g.userData.live = true; g.visible = false;
  g.userData.set = (len, t) => {
    g.visible = len > 0.02; if (!g.visible) return;
    const fl = 1 + 0.1 * Math.sin(t * 31 + seed) + 0.07 * Math.sin(t * 47 + seed * 2), wob = 1 + 0.06 * Math.sin(t * 39 + seed * 3), fat = Math.min(1, 0.45 + len / (w * 3));
    shells.forEach((m, i) => m.scale.set(m.userData.w * wob * fat, m.userData.w * wob * fat, len * m.userData.l * (i ? 2 - fl : fl)));
  };
  return g;
}

// ==================================================================================================================
// TEAM JUSTICE'S SPACESHIP, after Electro's upgrade                                        110 wide, 40 tall, 150 long
// The star cruiser of game 1: a long gunmetal wedge with its bridge on top, a tail fin and a keel pod with the hatch.
// New: lightning engines on the wing tips, blue lightning trim that glows, the emblem on the fin and the wings.
// ==================================================================================================================
const HULL_TJ = [[-64, 15, 6.5, 5.5, 15.5], [-56, 20, 8.5, 6.5, 15.5], [-30, 22, 9.5, 7, 15.5], [0, 20, 9.5, 7, 15.5], [30, 14.5, 7.5, 6, 15], [52, 9, 5, 4.5, 14.5], [66, 4.5, 2.8, 2.6, 14], [73, 1.6, 1.1, 1, 13.8], [75, 0, 0, 0, 13.8]];
const TJ = { top: '#7b8494', side: '#646c7a', belly: '#474d5a', lite: '#959eae', dark: '#2c3039', pit: '#1c1f27', bolt: '#2f86ff', glass: '#58b8cc', amber: '#c79a48', warm: '#ffd98a' };
/** A landing leg standing at 0, 0, 0 with its foot on the ground `len` below: folds away with leg.userData.set(0..1). */
function landingLeg(k, sk, len, c, o = {}) {
  const g = k.grp(o), MT = { rough: 0.4, metal: 0.6 };
  g.add(k.cyl(1.5, 1.5, len * 0.5, c.sleeve, { at: [0, -len * 0.25, 0], seg: 10, ...MT }), k.cyl(0.9, 0.9, len, c.rod, { at: [0, -len / 2, 0], seg: 8, rough: 0.3, metal: 0.7 }),
    rb(k, o.foot || 5, 1.1, (o.foot || 5) * 1.5, c.pad, { r: 0.5, at: [0, -len + 0.55, 0], ...MT }), k.cyl(0.5, 0.5, len * 0.75, c.sleeve, { at: [0, -len * 0.42, -len * 0.26], rot: [0.62, 0, 0], seg: 6, ...MT }));
  fuse(g, sk); g.userData.live = true;
  g.userData.set = (up) => { g.rotation.x = up * 1.5; g.scale.setScalar(1 - up * 0.55); g.visible = up < 0.985; };
  return g;
}
/**
 * The starship's parts in a group (not joined yet). o.lod: the small copy that rides on the Titan's back (no legs,
 * no ramp, fewer corners). Returns { g, still, legs, ramp, fires: [[x, y, z, width], ...], lampAt }.
 */
function starshipParts(k, sk, o = {}) {
  const lod = !!o.lod, c = { ...TJ, ...(o.colors || {}) }, CH = { ...CHAN, ...(o.ch || {}) }, g = k.grp(), still = k.grp(); g.add(still);
  const HM = { rough: 0.5, metal: 0.4 }, DM = { rough: 0.55, metal: 0.5 }, N = lod ? 16 : 36, bolt = (ch = CH.TRIM) => [c.bolt, 0.1, 0.3, 0.5, ch];
  // the hull: lighter on top, dark under, a line of lightning-blue light along each side and darker bands across
  still.add(loft(k, HULL_TJ, { seg: N, sub: lod ? 2 : 4, sq: 3.3, ...HM, paint: (p) => {
    const side = Math.abs(p.u - 0.5) < 0.3 && Math.abs(p.u - 0.5) > 0.2;
    if ((p.j === Math.round(N * 0.21) || p.j === N - 1 - Math.round(N * 0.21)) && p.v > 0.04 && p.v < 0.9) return bolt();
    const band = !lod && p.i % 6 === 5;
    if (p.v > 0.955) return c.dark;
    return Math.abs(p.u - 0.5) < 0.2 ? (band ? c.dark : c.belly) : side ? (band ? c.belly : c.side) : (band ? c.side : c.top);
  } }));
  // the wings, with the new lightning engines on their tips
  const fires = [[0, 15.5, -70, 4.6], [-11, 15, -69, 3.6], [11, 15, -69, 3.6], [-49.5, 15, -63, 3.9], [49.5, 15, -63, 3.9]];
  for (const s of [1, -1]) {
    still.add(deck(k, [[19, 12], [30, -6], [51, -40], [51, -57], [38, -59], [19, -57]].map(([x, z]) => [x * s, z]), 2.4, c.side, { at: [0, 14.6, 0], bevel: 0.7, ...HM }));
    still.add(deck(k, [[22, -2], [29, -12], [47, -41], [47, -45], [26, -22], [22, -22]].map(([x, z]) => [x * s, z]), 0.5, c.lite, { at: [0, 16, 0], bevel: 0.1, ...HM }));
    // the lightning painted along the wing: it glows
    still.add(deck(k, zig(26, 2.2, 3, 1.5), 0.5, c.bolt, { at: [s * 25, 16.15, -47], bevel: 0.1, glow: 1.5, s: [s, 1, 1], shadow: false }));
    if (!lod) still.add(emblem(k, 5.2, { at: [s * 33, 16.2, -31], rot: [-Math.PI / 2, 0, s > 0 ? 0 : 0], thick: 0.7 }));
    // the engine pod
    const x = s * 49.5, y = 15;
    still.add(k.cyl(4.3, 4.6, 26, c.top, { at: [x, y, -48], rot: [Math.PI / 2, 0, 0], seg: lod ? 10 : 18, ...HM }), k.ball(4.3, c.lite, { at: [x, y, -35], s: [1, 1, 1.7], seg: lod ? 10 : 16, ...HM }),
      k.cyl(4.9, 4.2, 4, c.dark, { at: [x, y, -62.5], rot: [Math.PI / 2, 0, 0], seg: lod ? 10 : 18, ...DM }), on(k.cyl(3.6, 3.6, 0.5, '#bfe6ff', { at: [x, y, -64.4], rot: [Math.PI / 2, 0, 0], seg: 14, glow: 2.2, shadow: false }), CH.ENGINE));
    for (const z of lod ? [-44, -54] : [-40, -46, -52, -58]) still.add(on(ring(k, 4.75, 0.55, c.bolt, { at: [x, y, z], glow: 1.6, shadow: false }), CH.ENGINE));
    if (!lod) still.add(rb(k, 1.2, 5, 9, c.belly, { r: 0.4, at: [x, y + 6, -52], ...HM }));
  }
  // three engines in the tail
  for (const [x, y, z, w] of fires.slice(0, 3)) {
    still.add(k.cyl(w + 0.9, w + 0.2, 7, c.dark, { at: [x, y, z + 3.4], rot: [Math.PI / 2, 0, 0], seg: lod ? 10 : 18, ...DM }), ring(k, w + 0.9, 0.6, c.lite, { at: [x, y, z + 0.2], rough: 0.3, metal: 0.7 }),
      on(k.cyl(w, w, 0.5, '#bfe6ff', { at: [x, y, z + 1.2], rot: [Math.PI / 2, 0, 0], seg: 14, glow: 2.2, shadow: false }), CH.ENGINE));
  }
  // the bridge: a cabin on the hull with a band of window right round its front
  still.add(loft(k, [[-4, 0, 0, 0, 23], [0, 6.5, 3.6, 2, 23.6], [8, 8.6, 6.2, 2, 23.8], [28, 8.2, 6.2, 2, 23.6], [38, 5.6, 4.2, 2, 22.4], [44, 0, 0, 0, 21]], { seg: lod ? 12 : 20, sub: lod ? 2 : 3, sq: 3, ...HM, color: c.side,
    paint: (p) => (p.y > 25.3 && p.y < 28.2 && p.z > 4 && Math.abs(p.u - 0.5) > 0.13 ? (p.j % 3 === 1 && !lod ? c.dark : [c.glass, 0.1, 0.15, 0.32, CH.TRIM]) : p.y > 28.2 ? c.top : c.side) }));
  // the tail fin with the emblem, and its mast
  still.add(fin(k, [[-63, 22], [-59, 38], [-48, 38], [-28, 23.5]], 2.2, c.side, { bevel: 0.7, ...HM }), fin(k, [[-58, 34.5], [-57.4, 37], [-48.6, 37], [-44, 33.5]], 2.5, c.lite, { bevel: 0.2, ...HM }));
  for (const s of [1, -1]) still.add(emblem(k, lod ? 5 : 4.4, { at: [s * 1.25, 29.3, -51.5], rot: [0, s * Math.PI / 2, 0], thick: 0.6 }));
  still.add(k.cyl(0.35, 0.5, 6, c.lite, { at: [0, 40.4, -56], seg: 6, rough: 0.3, metal: 0.7 }), on(k.ball(0.75, c.bolt, { at: [0, 43.5, -56], seg: 8, glow: 2.4, shadow: false }), CH.TRIM));
  // the keel pod under the belly, where the way in is
  still.add(loft(k, [[-26, 0, 0, 0, 9], [-20, 6, 0, 4, 9.5], [-8, 8.5, 0, 6.6, 9.5], [16, 8.5, 0, 6.6, 9.5], [23.5, 7.6, 0, 6.2, 9.4]], { seg: lod ? 10 : 16, sub: 2, sq: 3.4, ...HM, color: c.belly, capColor: c.dark }));
  if (!lod) {
    // a spine, two turrets, hatches, and little lights along the sides
    still.add(rb(k, 5, 1.6, 34, c.lite, { r: 0.7, at: [0, 24.6, -26], ...HM }), rb(k, 9, 1.2, 9, c.belly, { r: 0.5, at: [0, 24.8, -40], ...HM }));
    for (const s of [1, -1]) {
      still.add(k.cyl(2.8, 3.2, 2, c.dark, { at: [s * 11.5, 24.4, -14], seg: 12, ...DM }), k.ball(2.5, c.lite, { at: [s * 11.5, 25.3, -14], s: [1, 0.7, 1], seg: 12, ...HM }));
      for (const dx of [-0.8, 0.8]) still.add(k.cyl(0.4, 0.4, 7, c.dark, { at: [s * 11.5 + dx, 26.2, -9.5], rot: [Math.PI / 2 - 0.12, 0, 0], seg: 6, ...DM }));
      for (let i = 0; i < 6; i++) { const z = -44 + i * 9, r = ringAt(HULL_TJ, z); still.add(on(rb(k, 0.5, 1.3, 2.6, '#a8e6ff', { at: [s * (r[0] - 0.05), r[3] - 2.4, z], glow: 1.4, shadow: false }), CH.TRIM)); }
      still.add(deck(k, zig(30, 1.7, 4, 1.2), 0.5, c.bolt, { at: [s * 6.5, 23.35, 28], rot: [Math.PI / 2 + 0.12, 0, Math.PI / 2 * -1], bevel: 0.1, glow: 1.5, shadow: false, s: [1, s, 1] }));
    }
    // the doorway in the front of the pod: warm light, a frame, the word of a door
    still.add(rb(k, 12.6, 6.6, 1.4, c.amber, { r: 0.6, at: [0, 6.5, 23.4], rough: 0.4, metal: 0.5 }), on(rb(k, 10.4, 5.2, 0.8, c.warm, { r: 0.3, at: [0, 6.3, 23.9], glow: 1.5, shadow: false }), CH.DOCK));
    for (const s of [1, -1]) still.add(on(rb(k, 0.7, 6, 0.7, '#fff3c0', { at: [s * 6.9, 6.5, 24.1], glow: 2, shadow: false }), CH.DOCK));
  }
  // legs and ramp
  const legs = [], LC = { sleeve: c.belly, rod: c.lite, pad: c.dark };
  let ramp = null;
  if (!lod) {
    legs.push(landingLeg(k, sk, 8.4, LC, { at: [0, 9, 53], foot: 4.4 }));
    for (const s of [1, -1]) legs.push(landingLeg(k, sk, 8.4, LC, { at: [s * 25, 9, -40], foot: 5.5 }));
    legs.forEach((l) => g.add(l));
    // the ramp: hinged under the doorway, it comes down to the ground in front of the pod
    const L = 15, W = 10.4;
    ramp = k.grp({ at: [0, 3.5, 24.2] });
    ramp.add(rb(k, W, 0.9, L, c.side, { r: 0.3, at: [0, 0, L / 2], ...HM }), rb(k, W + 0.8, 1, 1.4, c.amber, { r: 0.3, at: [0, 0.1, L - 0.4], rough: 0.4, metal: 0.5 }));
    for (let i = 0; i < 6; i++) ramp.add(rb(k, W - 2.4, 0.4, 0.7, c.lite, { at: [0, 0.55, 1.6 + i * 2.3], ...HM }));
    for (const s of [1, -1]) {
      ramp.add(on(rb(k, 0.6, 0.5, L - 1, c.warm, { at: [s * (W / 2 - 0.5), 0.5, L / 2], glow: 2, shadow: false }), CH.DOCK));
      ramp.add(k.cyl(0.3, 0.3, L - 2, c.lite, { at: [s * (W / 2 + 0.2), 4.2, L / 2], rot: [Math.PI / 2, 0, 0], seg: 6, rough: 0.3, metal: 0.7 }));
      for (const f of [0.12, 0.5, 0.88]) ramp.add(k.cyl(0.28, 0.28, 4.2, c.lite, { at: [s * (W / 2 + 0.2), 2.1, L * f], seg: 6, rough: 0.3, metal: 0.7 }));
    }
    fuse(ramp, sk); ramp.userData.live = true; g.add(ramp);
  }
  return { g, still, legs, ramp, fires, rampDown: 0.215, lampAt: [0, 9, 42] };
}

/** What every landed-or-flying ship does each frame: legs and ramp fold away when it flies, the engines burn. */
function shipModel(k, P, sk, o = {}) {
  const root = P.g, lit = sk.userData.lit;
  fuse(P.still, sk);
  const fl = P.fires.map(([x, y, z, w], i) => { const f = flame(k, w, o.fire || ['#2f7bff', '#d8f4ff'], { at: [x, y, z], seed: i + 1 }); root.add(f); return f; });
  const door = k.lamp(o.doorLight || '#ffd9a0', 0.4, 46, { at: P.lampAt }), burn = k.lamp(o.fire ? o.fire[0] : '#5fb0ff', 0, 90, { at: [0, P.fires[0][1], P.fires[0][2] - 22] });
  root.add(door, burn);
  let up = 0, th = 0;
  function update(s = {}, dt = 0.016) {
    const fly = s.act === 'fly', t = s.t || 0;
    up = ease(up, fly ? 1 : 0, 3.2, dt);
    th = ease(th, fly ? clamp(s.thrust ?? 0.6, 0, 1) : 0, 5, dt);
    P.legs.forEach((l, i) => l.userData.set(clamp(up * 1.25 - i * 0.06, 0, 1)));
    if (P.ramp) { const a = clamp(up * 1.6, 0, 1); P.ramp.rotation.x = lerp(P.rampDown, -Math.PI / 2 - 0.1, a * a * (3 - 2 * a)); }
    fl.forEach((f, i) => f.userData.set(th * P.fires[i][3] * (4.2 + 2.6 * th), t));
    lit[CH.ENGINE] = 0.22 + 0.78 * th + 0.05 * Math.sin(t * 23) * th;
    lit[CH.TRIM] = 0.8 + 0.2 * Math.sin(t * 2.2) + (o.spark ? 0.25 * Math.max(0, Math.sin(t * 9.1) * Math.sin(t * 3.3)) : 0);
    lit[CH.DOCK] = 1 - up;
    door.userData.lamp.strength = 0.4 * (1 - up); burn.userData.lamp.strength = 0.85 * th * (0.9 + 0.1 * Math.sin(t * 31));
  }
  update({ act: 'idle', t: 0 }, 5);
  return { root, update };
}

// ==================================================================================================================
// THE SPACESHIP OF THE LEAGUE OF NICENESS                                                  100 wide, 44 tall, 140 long
// Round and friendly: a cream body with a pink back and a teal belly, a heart for a windscreen, heart windows,
// a heart for a tail, soft round wings with a little engine on each.
// ==================================================================================================================
const HULL_NICE = [[-60, 0, 0, 0, 21.5], [-56, 7.5, 6.5, 5, 21.5], [-42, 17.5, 12.5, 9, 21.3], [-12, 23.5, 16, 11.5, 21], [20, 22, 15, 11.5, 21], [44, 15, 10.5, 9, 20.4], [59, 7.5, 5.6, 5, 19.8], [66, 2.6, 2, 1.9, 19.5], [68, 0, 0, 0, 19.5]];
const NI = { cream: '#fff1d6', pink: '#ff6fa8', rose: '#ff9cc4', deep: '#d0447c', teal: '#2fc8b8', mint: '#aef5ea', sea: '#1a9488', glass: '#8fe9ff', gold: '#ffd76a', warm: '#fff0b8' };
function niceshipParts(k, sk, o = {}) {
  const lod = !!o.lod, c = { ...NI, ...(o.colors || {}) }, CH = { ...CHAN, ...(o.ch || {}) }, g = k.grp(), still = k.grp(); g.add(still);
  const PM = { rough: 0.38, metal: 0.05 }, N = lod ? 14 : 28;
  still.add(loft(k, HULL_NICE, { seg: N, sub: lod ? 2 : 4, sq: 2.15, ...PM, paint: (p) => {
    const d = Math.abs(p.u - 0.5);                                   // 0 under the belly, 0.5 on the back
    if (p.v > 0.9) return c.pink;
    if (d > 0.43) return p.i % 4 < 2 || lod ? c.pink : c.rose;       // the back: candy stripes
    if (d < 0.17) return c.teal;
    if (d < 0.2) return c.gold;
    return c.cream;
  } }));
  // the windscreen: a big heart lying on the nose
  const r1 = ringAt(HULL_NICE, 40);
  still.add(k.slab(heart(21), 2.2, c.deep, { at: [0, r1[3] + r1[1] * 0.93, 38.5], rot: [-1.06, 0, 0], bevel: 0.9, ...PM }),
    on(k.slab(heart(17.4), 2.6, c.glass, { at: [0, r1[3] + r1[1] * 0.93 + 0.5, 38.8], rot: [-1.06, 0, 0], bevel: 1, rough: 0.12, glow: 0.5 }), CH.TRIM),
    k.ball(1.5, '#ffffff', { at: [-4.4, r1[3] + r1[1] + 3.2, 37.6], s: [1.5, 0.5, 0.9], rot: [0, 0, 0.5], rough: 0.2, glow: 0.6, seg: 8, shadow: false }));
  // windows down the sides: heart, round, heart, round
  for (const s of [1, -1]) (lod ? [22, -16] : [26, 9, -8, -25]).forEach((z, i) => {
    const r = ringAt(HULL_NICE, z), x = s * (r[0] - 0.5), y = r[3] + 2.6, yaw = s * Math.PI / 2;
    if (i % 2 === 0) still.add(k.slab(heart(9.6), 1.6, c.pink, { at: [x, y, z], rot: [0, yaw, 0], bevel: 0.5, ...PM }), on(k.slab(heart(7.2), 2, c.glass, { at: [x + s * 0.3, y, z], rot: [0, yaw, 0], bevel: 0.5, rough: 0.12, glow: 0.7 }), CH.TRIM));
    else still.add(ring(k, 3.5, 0.9, c.pink, { at: [x + s * 0.3, y, z], rot: [0, yaw, 0], ...PM }), on(k.ball(3.3, c.glass, { at: [x, y, z], s: [0.35, 1, 1], seg: 12, rough: 0.12, glow: 0.7 }), CH.TRIM));
  });
  // the tail: a heart standing on the back
  still.add(fin(k, heart(19).map(([x, y]) => [x - 44, y + 36.6]), 3, c.pink, { bevel: 1.2, ...PM }), fin(k, heart(11).map(([x, y]) => [x - 44, y + 36.9]), 3.8, c.rose, { bevel: 0.8, ...PM }),
    rb(k, 3.4, 5, 9, c.deep, { r: 1.4, at: [0, 30.5, -44], ...PM }));
  // soft round wings, a little engine on each tip
  const fires = [[0, 21.4, -62, 5.2], [-42.5, 19, -31, 3.4], [42.5, 19, -31, 3.4]];
  for (const s of [1, -1]) {
    still.add(deck(k, [[20, 10], [34, 4], [45, -10], [46, -22], [38, -28], [20, -24]].map(([x, z]) => [x * s, z]), 3.4, c.cream, { at: [0, 19, 0], bevel: 1.5, round: true, ...PM }));
    still.add(deck(k, [[24, 2], [34, -3], [41, -13], [40, -20], [26, -17]].map(([x, z]) => [x * s, z]), 0.8, c.rose, { at: [0, 20.9, 0], bevel: 0.3, round: true, ...PM }));
    const x = s * 42.5;
    still.add(k.ball(5.6, c.teal, { at: [x, 19, -18], s: [1, 1, 2.1], seg: lod ? 10 : 18, ...PM }), k.cyl(5, 4.2, 5, c.pink, { at: [x, 19, -28.2], rot: [Math.PI / 2, 0, 0], seg: lod ? 10 : 18, ...PM }),
      ring(k, 5, 0.8, c.gold, { at: [x, 19, -25.6], rough: 0.3, metal: 0.3 }), on(k.cyl(3.5, 3.5, 0.5, '#fff0f6', { at: [x, 19, -30.5], rot: [Math.PI / 2, 0, 0], seg: 14, glow: 2.2, shadow: false }), CH.ENGINE));
    if (!lod) still.add(k.slab(heart(4.6), 1, c.pink, { at: [x, 24.4, -15], rot: [-Math.PI / 2, 0, 0], bevel: 0.3, ...PM }));
  }
  // the big engine in the tail: a soft bell with a golden rim
  still.add(k.cyl(7.6, 6.2, 7, c.pink, { at: [0, 21.4, -59.4], rot: [Math.PI / 2, 0, 0], seg: lod ? 12 : 20, ...PM }), ring(k, 6.4, 1, c.gold, { at: [0, 21.4, -62.6], rough: 0.3, metal: 0.3 }),
    on(k.cyl(5.5, 5.5, 0.5, '#fff0f6', { at: [0, 21.4, -62.2], rot: [Math.PI / 2, 0, 0], seg: 16, glow: 2.2, shadow: false }), CH.ENGINE));
  // a feeler with a little star-light on the nose
  still.add(k.tube([[0, 26.5, 52], [0, 31, 54], [0, 33.5, 58]], 0.4, c.gold, { rough: 0.3, metal: 0.3 }), on(k.ball(1.5, c.gold, { at: [0, 34, 58.6], seg: 10, glow: 2, shadow: false }), CH.TRIM));
  const legs = []; let ramp = null;
  if (!lod) {
    // the hatch under the belly, with its glowing doorway facing forward
    still.add(rb(k, 15, 7, 16, c.teal, { r: 3, at: [0, 9.6, 14], ...PM }), rb(k, 12.6, 6.4, 1.4, c.pink, { r: 1.4, at: [0, 8.4, 21.6], ...PM }), on(rb(k, 10, 4.6, 0.9, c.warm, { r: 1.2, at: [0, 8.2, 22.1], glow: 1.5, shadow: false }), CH.DOCK),
      on(k.slab(heart(3), 0.6, c.pink, { at: [0, 12.7, 22.3], bevel: 0.2, glow: 1.2, shadow: false }), CH.DOCK));
    const LC = { sleeve: c.rose, rod: c.cream, pad: c.pink };
    legs.push(landingLeg(k, sk, 8.6, LC, { at: [0, 9.2, 44], foot: 4.6 }));
    for (const s of [1, -1]) legs.push(landingLeg(k, sk, 9.4, LC, { at: [s * 15, 10, -30], foot: 5.4 }));
    legs.forEach((l) => g.add(l));
    const L = 17, W = 10;
    ramp = k.grp({ at: [0, 5.6, 22.4] });
    ramp.add(rb(k, W, 1, L, c.cream, { r: 0.45, at: [0, 0, L / 2], ...PM }), rb(k, W - 3, 0.5, L - 1, c.pink, { r: 0.2, at: [0, 0.4, L / 2], ...PM }), rb(k, W + 1, 1.2, 1.6, c.gold, { r: 0.5, at: [0, 0.1, L - 0.4], rough: 0.3, metal: 0.3 }));
    for (const s of [1, -1]) {
      ramp.add(on(rb(k, 0.7, 0.5, L - 1.4, c.warm, { at: [s * (W / 2 - 0.6), 0.55, L / 2], glow: 2, shadow: false }), CH.DOCK));
      ramp.add(k.tube([[s * (W / 2 + 0.2), 0.4, 1], [s * (W / 2 + 0.2), 4.6, 2.2], [s * (W / 2 + 0.2), 4.6, L - 2.4], [s * (W / 2 + 0.2), 0.4, L - 1.2]], 0.36, c.gold, { rough: 0.3, metal: 0.3, seg: 14 }));
    }
    fuse(ramp, sk); ramp.userData.live = true; g.add(ramp);
  }
  return { g, still, legs, ramp, fires, rampDown: 0.325, lampAt: [0, 10.5, 41] };
}

export const MODELS = {
  starship: { size: [110, 40, 150], make(k) { const sk = skin(); return shipModel(k, starshipParts(k, sk), sk, { spark: true }); } },
  niceship: { size: [100, 44, 140], make(k) { const sk = skin(); return shipModel(k, niceshipParts(k, sk), sk, { fire: ['#ff6fa8', '#fff3e0'], doorLight: '#ffe0c0' }); } },
};

// ==================================================================================================================
// THE FIREBIRD (game 3's Phoenix Jet), small: it rides on the back of the Titan's head
// A light copy of the jet: the red body with its cream belly and golden mask, the beak, the big eye, the crest,
// the flame-feather wings and tail. Nose at +z, about 26 long. Returns { g, wings: [left, right] }.
// ==================================================================================================================
const BIRD = [{ red: '#e5412d', org: '#ff8a1c', gold: '#ffc531', cream: '#ffeccb', glass: '#74d2ff', pupil: '#17325e', mid: '#f76b25' },
  { red: '#2c0a10', org: '#8a1420', gold: '#8fb82a', cream: '#34343e', glass: '#b6ff3a', pupil: '#0c1a00', mid: '#5a0e18' }];
/** The outline of a feather lying along +x from 0 to `len`, `wid` to each side at its fattest. */
function leaf(len, wid, n = 5) {
  const top = [], bot = [];
  for (let i = 0; i <= n; i++) { const t = i / n, w = wid * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.85); top.push([t * len, w]); if (i > 0 && i < n) bot.unshift([t * len, -w]); }
  return top.concat(bot);
}
const turn2 = (pts, a, dx = 0, dy = 0) => pts.map(([x, y]) => [dx + x * Math.cos(a) - y * Math.sin(a), dy + x * Math.sin(a) + y * Math.cos(a)]);
function firebird(k, sk, c) {
  const u = 0.125, Z = (X) => (X - 124) * u, Y = (y) => (46 - y) * u, g = k.grp(), still = k.grp(), FM = { rough: 0.42, metal: 0.05 }, GM = { rough: 0.3, metal: 0.3 };
  g.add(still);
  const H = [[50, 0], [54, 2.8], [62, 5.6], [76, 8.7], [93.5, 11.7], [119, 14.4], [150, 15.6], [170, 14.2], [186, 9.4], [192.5, 3.9], [194.2, 0]];
  still.add(loft(k, H.map(([X, r]) => [Z(X), r * u, r * u, r * u, 0]), { seg: 14, sub: 2, sq: 2, ...FM, paint: (p) => {
    const d = Math.abs(p.u - 0.5);
    if (d < 0.15) return c.cream; if (d < 0.2) return c.gold;
    return p.v > 0.74 ? (p.v > 0.86 ? c.gold : c.org) : c.red;
  } }));
  // beak, eyes, crest
  still.add(k.cone(6.6 * u, 17 * u, c.gold, { at: [0, -0.35, Z(199)], rot: [Math.PI / 2 + 0.24, 0, 0], seg: 10, ...GM }), k.cone(3.6 * u, 10 * u, '#f2a01c' === c.gold ? c.gold : c.org, { at: [0, -0.95, Z(190)], rot: [Math.PI / 2 + 0.1, 0, 0], seg: 8, ...GM }));
  for (const s of [1, -1]) {
    still.add(k.ball(1, c.glass, { at: [s * 1.5, Y(41.5), Z(171)], s: [0.5, 5.2 * u, 9.5 * u], rot: [0.12, 0, 0], seg: 10, rough: 0.1, glow: 0.35 }), k.ball(1, c.pupil, { at: [s * 1.72, Y(41.5), Z(173)], s: [0.4, 3.9 * u, 3.9 * u], seg: 10, rough: 0.12 }),
      k.ball(0.22, '#ffffff', { at: [s * 2.05, Y(39.6), Z(171.6)], seg: 6, glow: 1.2, shadow: false }), k.ball(1, c.gold, { at: [s * 1.6, Y(41), Z(140)], s: [0.5, 0.62, 0.95], seg: 8, ...GM }));
    // an engine under each side of the belly
    still.add(k.cyl(4.6 * u, 5.6 * u, 26 * u, c.org, { at: [s * 6.6 * u, Y(61.2), Z(87)], rot: [Math.PI / 2, 0, 0], seg: 10, ...FM }), k.ball(4.5 * u, c.gold, { at: [s * 6.6 * u, Y(61.2), Z(100)], s: [1, 1, 1.75], seg: 8, ...GM }),
      on(k.cyl(4.2 * u, 4.2 * u, 0.1, '#ffb24a', { at: [s * 6.6 * u, Y(61.2), Z(73.6)], rot: [Math.PI / 2, 0, 0], seg: 10, glow: 2, shadow: false }), CH.DOCK));
  }
  [[-21, 11, c.gold, -0.2], [-16, 14.5, c.org, 0], [-9, 15.5, c.red, 0.2]].forEach(([dz, dy, col, x]) => {
    const len = Math.hypot(dz, dy) * u; still.add(fin(k, turn2(leaf(len, 2.9 * u), Math.atan2(dy, dz), Z(168 + x * 20), Y(33.5)), 0.28, col, { bevel: 0, at: [x, 0, 0], ...FM }));
  });
  // the tail fin with its badge, and the long flame feathers of the tail
  still.add(fin(k, [[62, 42], [51, 19], [61, 16.5], [90, 38], [88, 42]].map(([X, y]) => [Z(X), Y(y)]), 0.36, c.red, { bevel: 0.08, ...FM }));
  for (const s of [1, -1]) still.add(k.cyl(5.4 * u, 5.4 * u, 0.1, c.gold, { at: [s * 0.2, Y(29.5), Z(68.5)], rot: [0, 0, Math.PI / 2], seg: 12, ...GM }), k.cyl(4.1 * u, 4.1 * u, 0.1, '#1b2a8a', { at: [s * 0.26, Y(29.5), Z(68.5)], rot: [0, 0, Math.PI / 2], seg: 12, rough: 0.3 }));
  [[0, 50, c.red, 0], [0.42, 42, c.mid, 0.02], [-0.42, 42, c.mid, 0.02], [0.2, 34, c.org, 0.1], [-0.2, 34, c.org, 0.1], [0, 26, c.gold, 0.16]].forEach(([yaw, len, col, y]) =>
    still.add(k.grp({ at: [0, Y(46) + y, Z(57)], rot: [0, Math.PI + yaw, 0] }, k.grp({ rot: [0, -Math.PI / 2, 0] }, deck(k, leaf(len * u, 6.4 * u), 0.3, col, { bevel: 0, ...FM })))));
  for (const [a, col] of [[0.5, c.red], [-0.42, c.mid]]) still.add(fin(k, turn2(leaf(40 * u, 5.4 * u), Math.PI - a, Z(57), Y(46)), 0.3, col, { bevel: 0, ...FM }));
  fuse(still, sk);
  // the wings: six flame feathers each, fanned out and back from a golden shoulder
  const cols = [c.red, c.red, c.mid, c.org, c.org, c.gold], wings = [];
  for (const s of [-1, 1]) {
    const w = k.grp({ at: [s * 1.7, Y(41), Z(140)] });
    for (let i = 0; i < 6; i++) {
      const a = (10 + i * 13) * RAD, len = (80 - i * 8) * u;
      w.add(k.grp({ at: [s * i * 0.08, -i * 0.07, -i * 0.28], rot: [0, s > 0 ? a : Math.PI - a, 0] }, deck(k, leaf(len, (8.4 - i * 0.4) * u), 0.3, cols[i], { bevel: 0, ...FM }),
        deck(k, leaf(len * 0.8, 1 * u, 3), 0.42, k.lighten(cols[i], 0.4), { bevel: 0, at: [len * 0.08, 0, 0], ...FM })));
    }
    w.add(k.cyl(1.2 * u, 2.6 * u, 44 * u, c.gold, { at: [s * 22 * u * Math.cos(0.1), 0.12, -22 * u * Math.sin(0.1) + 0.5], rot: [0, 0, Math.PI / 2], seg: 8, ...GM }));
    fuse(w, sk); w.userData.live = true; g.add(w); wings.push(w);
  }
  return { g, wings };
}

// ==================================================================================================================
// THE JUSTICE TITAN                                   as a robot 64 wide, 96 tall, 40 deep; as a ship about 183 long
// One model, two shapes. It is built standing up as the robot, in the robot's own space: feet on y = 0, facing +z.
// As a SHIP the robot lies face down and stretched out, flying head first: its legs trail behind (the engines are
// in its feet), its arms reach forward and meet in a point (the fists are the nose guns), its waist is pulled long,
// its head is drawn into its collar. So the ship's top is the robot's back: that is where the two other ships are
// docked, and the Firebird sits on the back of the head.
// s.form 0 → 1 plays the change, part after part:
//   0.00 - 0.24  the ship rears up on its foot engines until it stands on end
//   0.16 - 0.47  the legs swing in under it, turn about themselves, the shin ships slide up into the knees and lock
//   0.28 - 0.50  the flank plates swing down to the hips, the toes fold out, it lands
//   0.40 - 0.70  the arms sweep out sideways and down, turning as they go; the forearm ships lock into the elbows
//   0.60 - 0.80  the waist is drawn in on its pistons, the docked ships slide up the back, the wings fold down
//   0.70 - 0.90  the chest plates swing down over the chest and the emblem lights
//   0.80 - 1.00  the head rises out of the collar, its shutter opens, the eyes light, the Firebird spreads its wings
// ==================================================================================================================
const HERO9 = ['#ff8a1c', '#2f7bff', '#59b8ff', '#3fcf4a', '#ff4d4d', '#8a3fe0', '#a8e4ff', '#ffe94d', '#a8672a']; // inferno, water, electro, plant, polly, gust, icy, shine, boulder
const TPAL = [
  { white: '#eef2fb', shade: '#b9c4de', blue: '#2a56d8', navy: '#16297c', gold: '#ffd23f', dark: '#39415e', pit: '#161a2c', steel: '#9aa6c0', glass: '#7fd6ff', visor: '#0f2350', eye: '#a6f6ff', bolt: '#4fb4ff', warm: '#ffe9a8',
    fire: ['#2f7bff', '#d8f4ff'], lamp: '#7fc4ff', acc: HERO9, emblem: {}, star: null, nice: null },
  { white: '#2b2b36', shade: '#17171e', blue: '#8a1420', navy: '#4a0a12', gold: '#8fb82a', dark: '#101014', pit: '#07070a', steel: '#55555f', glass: '#b6ff3a', visor: '#12060a', eye: '#c4ff4a', bolt: '#9be02a', warm: '#c8ff6a',
    fire: ['#5fd020', '#eaffb0'], lamp: '#9be02a', acc: ['#8a1420', '#5c8a1a', '#9be02a', '#5a0e18', '#b01c2c', '#3d5a12', '#8a1420', '#9be02a', '#5a0e18'],
    emblem: { ring: '#8fb82a', disc: '#2c060c', blade: '#b8c0b0', gold: '#8fb82a', discGlow: '#9be02a' },
    star: { top: '#34343e', side: '#26262e', belly: '#18181e', lite: '#4a4a56', dark: '#0c0c10', pit: '#060608', bolt: '#9be02a', glass: '#b6ff3a' },
    nice: { cream: '#34343e', pink: '#8a1420', rose: '#5a0e18', deep: '#4a0a12', teal: '#5c8a1a', mint: '#9be02a', sea: '#3d5a12', glass: '#b6ff3a', gold: '#8fb82a', warm: '#c8ff6a' } },
];
const SHAPE = { // how fat each kind of limb ship is along its length (0 tail .. 1 nose)
  upper: [[0, 0.66], [0.1, 0.9], [0.34, 1], [0.64, 0.95], [0.86, 0.66], [0.96, 0.3], [1, 0]],
  fore: [[0, 0.62], [0.1, 0.88], [0.36, 1], [0.72, 1.05], [0.92, 1], [1, 0.84]],
  thigh: [[0, 0.7], [0.1, 0.92], [0.36, 1.04], [0.66, 0.96], [0.86, 0.68], [0.96, 0.32], [1, 0]],
  shin: [[0, 1.0], [0.14, 1.08], [0.4, 1], [0.68, 0.88], [0.88, 0.6], [0.97, 0.28], [1, 0]],
};
/** One of the eight small spaceships the arms and legs are made of: its tail (engine) at z = 0, nose at z = L, top at +y. */
function limbShip(k, pal, kind, L, w, h, accent, ch) {
  const g = k.grp(), AM = { rough: 0.4, metal: 0.15 }, GM = { rough: 0.28, metal: 0.35 };
  g.add(loft(k, SHAPE[kind].map(([t, f]) => [t * L, w * f, h * f, h * f * 0.94, 0]), { seg: 14, sub: 2, sq: 3.1, ...AM, capColor: [pal.pit, 0.4, 0.6], paint: (p) => {
    const top = Math.min(p.u, 1 - p.u);                      // 0 along its back .. 0.5 under its belly
    if (p.v < 0.08) return [pal.dark, 0.5, 0.5];
    if (p.v > 0.9 && kind !== 'fore') return [pal.gold, 0.35, 0.28];
    if (p.v > 0.5 && p.v < 0.59) return accent;
    if (top < 0.11 && p.v < 0.5) return pal.blue;
    return top > 0.36 ? pal.shade : pal.white;
  } }));
  // the pilot's window, two little wings, a back fin, the engine
  const cz = L * (kind === 'fore' ? 0.6 : 0.7), ch2 = h * (kind === 'fore' ? 1 : 0.86);
  g.add(k.ball(1, pal.glass, { at: [0, ch2 * 0.8, cz], s: [w * 0.56, h * 0.42, L * 0.13], seg: 10, rough: 0.1, metal: 0.2, glow: 0.3 }), k.ball(0.4, '#ffffff', { at: [-w * 0.2, ch2 * 0.8 + h * 0.33, cz + L * 0.03], seg: 6, glow: 1, shadow: false }),
    ring(k, 1, 0.16, pal.gold, { at: [0, ch2 * 0.8, cz], s: [w * 0.56, L * 0.13, 1], rot: [Math.PI / 2, 0, 0], seg: 14, ...GM }));
  for (const s of [1, -1]) {
    g.add(deck(k, [[w * 0.85, L * 0.42], [w + 2.7, L * 0.17], [w + 2.7, L * 0.05], [w * 0.85, L * 0.07]].map(([x, z]) => [x * s, z]), 0.9, accent, { at: [0, -h * 0.12, 0], bevel: 0.25, ...AM }));
    g.add(on(rb(k, 0.5, 1, L * 0.12, pal.bolt, { at: [s * w * 0.99, h * 0.2, L * 0.3], glow: 2, shadow: false }), ch));
  }
  g.add(fin(k, [[L * 0.05, h * 0.8], [L * 0.08, h + 2.5], [L * 0.2, h + 2.5], [L * 0.4, h * 0.8]], 0.9, pal.blue, { bevel: 0.25, ...AM }));
  const r = Math.min(w, h) * SHAPE[kind][0][1];
  g.add(k.cyl(r * 0.96, r * 0.8, 1.6, pal.dark, { at: [0, 0, -0.6], rot: [Math.PI / 2, 0, 0], seg: 12, rough: 0.5, metal: 0.5 }), ring(k, r * 0.92, 0.45, pal.gold, { at: [0, 0, -1.3], seg: 14, ...GM }),
    on(k.cyl(r * 0.7, r * 0.7, 0.2, pal.fire[1], { at: [0, 0, -1.45], rot: [Math.PI / 2, 0, 0], seg: 10, glow: 1.6, shadow: false }), ch));
  return g;
}

const D = (a) => a * RAD, sm = (f, a, b) => { const t = clamp((f - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TT = { HIPX: 10.5, THIGH: 22, SHIN: 27, KX: 10, CHY: 8, SX: 44, SHX: 24.5, SHY: 18.5, UP: 18, EX: 12, FORE: 25.2, NECK: 24, GZ: 16, ZC: 91 };
// What each joint does in every pose, in degrees. Arms: [swing forward, spread sideways, bend the elbow]
// (swing 0 hangs down, 90 points forward, 180 straight up). Legs: [swing forward, spread, bend the knee].
// tilt: the whole robot tips forward from the hips. lean and twist: the chest. nod: the head. toe: 1 folds the toes away.
const TPOSE = {
  idle: { tilt: 0, lean: 0, twist: 0, nod: 0, aL: [4, 9, 14], aR: [4, 9, 14], lL: [0, 3.5, 0], lR: [0, 3.5, 0], toe: 0 },
  walk: { tilt: 2, lean: 4, twist: 0, nod: 0, aL: [6, 9, 26], aR: [6, 9, 26], lL: [0, 3, 0], lR: [0, 3, 0], toe: 0 },
  jump: { tilt: -3, lean: -4, twist: 0, nod: -8, aL: [-24, 28, 36], aR: [-24, 28, 36], lL: [28, 5, 56], lR: [-6, 5, 30], toe: 0.6 },
  fall: { tilt: 4, lean: 4, twist: 0, nod: 6, aL: [34, 60, 26], aR: [34, 60, 26], lL: [-10, 12, 22], lR: [16, 12, 32], toe: 0.3 },
  cast: { tilt: 0, lean: 5, twist: 0, nod: 0, aL: [88, 3, 4], aR: [88, 3, 4], lL: [13, 8, 15], lR: [-13, 8, 10], toe: 0 },
  hurt: { tilt: -6, lean: -12, twist: 8, nod: -14, aL: [-28, 34, 40], aR: [-18, 40, 48], lL: [14, 6, 12], lR: [-10, 6, 8], toe: 0 },
  cheer: { tilt: 0, lean: -4, twist: 0, nod: -10, aL: [170, 26, 12], aR: [170, 26, 12], lL: [0, 6, 0], lR: [0, 6, 0], toe: 0 },
  fly: { tilt: 60, lean: 4, twist: 0, nod: -36, aL: [-28, 18, 12], aR: [152, 5, 0], lL: [-4, 4, 6], lR: [-12, 5, 16], toe: 0.9 },
  charge: { tilt: 0, lean: 9, twist: 0, nod: 5, aL: [36, 24, 82], aR: [36, 24, 82], lL: [12, 13, 30], lR: [-15, 13, 27], toe: 0 },
  punchL: { tilt: 1, lean: 9, twist: -30, nod: 0, aL: [90, 0, 2], aR: [-20, 14, 86], lL: [-14, 7, 10], lR: [15, 7, 18], toe: 0 },
  punchR: { tilt: 1, lean: 9, twist: 30, nod: 0, aL: [-20, 14, 86], aR: [90, 0, 2], lL: [15, 7, 18], lR: [-14, 7, 10], toe: 0 },
  windL: { tilt: -1, lean: -3, twist: 26, nod: 0, aL: [-34, 16, 112], aR: [30, 12, 50], lL: [8, 7, 8], lR: [-8, 7, 12], toe: 0 },
  windR: { tilt: -1, lean: -3, twist: -26, nod: 0, aL: [30, 12, 50], aR: [-34, 16, 112], lL: [-8, 7, 12], lR: [8, 7, 8], toe: 0 },
  stompUp: { tilt: -2, lean: -6, twist: 0, nod: -4, aL: [-20, 30, 40], aR: [-20, 30, 40], lL: [0, 5, 0], lR: [62, 6, 86], toe: 0 },
  stomp: { tilt: 2, lean: 10, twist: 0, nod: 6, aL: [16, 22, 46], aR: [16, 22, 46], lL: [-6, 7, 14], lR: [16, 7, 20], toe: 0 },
};
const AIR = { jump: 1, fall: 1, fly: 1 };

function titan(k, a = {}) {
  const evil = a.variant === 1, pal = TPAL[evil ? 1 : 0], sk = skin(), lit = sk.userData.lit;
  const AM = { rough: 0.4, metal: 0.15 }, GM = { rough: 0.28, metal: 0.35 }, SM = { rough: 0.34, metal: 0.7 }, DM = { rough: 0.5, metal: 0.5 }, X = Math.PI / 2;
  const root = k.grp(), rig = k.grp(), body = k.grp();
  root.add(rig); rig.add(body);
  const glowBar = (w, h, d, ch, o = {}) => on(rb(k, w, h, d, o.color || pal.bolt, { glow: 2, shadow: false, ...o }), ch);
  const anchor = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };

  // ---------------------------------------------------------------- the hips
  const pelvis = k.grp();
  pelvis.add(rb(k, 27, 9, 15, pal.white, { r: 3.4, seg: 2, at: [0, 1.5, 0], ...AM }), rb(k, 28, 2.4, 15.8, pal.gold, { r: 1, at: [0, 5, 0], ...GM }), rb(k, 9.5, 9.5, 5, pal.blue, { r: 2, at: [0, -1.2, 6.6], ...AM }),
    rb(k, 6, 3, 1.2, pal.gold, { r: 0.6, at: [0, -3.4, 9], ...GM }), rb(k, 12, 7, 4, pal.shade, { r: 1.6, at: [0, 0.5, -7], ...AM }), k.cyl(3, 3.6, 3, pal.dark, { at: [0, -4.2, 0], seg: 12, ...DM }),
    on(k.cyl(2.5, 2.5, 0.2, pal.fire[1], { at: [0, -5.75, 0], seg: 10, glow: 2, shadow: false }), CH.ENGINE));
  for (const s of [1, -1]) pelvis.add(k.ball(5, pal.steel, { at: [s * TT.HIPX, 0, 0], seg: 12, ...SM }), glowBar(5, 0.9, 0.6, CH.LEGS, { at: [s * 9, 2.2, 7.6] }), rb(k, 3, 4, 16.4, pal.blue, { r: 1, at: [s * 13.4, 2, 0], ...AM }));
  { const e = emblem(k, 2.7, { ...pal.emblem, at: [0, 5, 8.1], thick: 0.7 }); pelvis.add(e); }
  fuse(pelvis, sk); body.add(pelvis);

  // the waist: ribs on a keel between two pistons. It is 4 long in the robot and pulled out to 48 in the ship.
  const spine = k.grp({ at: [0, 6, 0] });
  spine.add(rb(k, 9, 4, 7.6, pal.pit, { at: [0, 2, 0], rough: 0.6, metal: 0.4 }));
  for (let i = 0; i < 4; i++) spine.add(rb(k, 15.5, 0.5, 11.5, i % 2 ? pal.steel : pal.dark, { r: 0.2, at: [0, 0.5 + i, 0], ...SM }));
  for (const s of [1, -1]) spine.add(k.cyl(1.25, 1.25, 4, pal.gold, { at: [s * 9.6, 2, -1.5], seg: 8, ...GM }), k.cyl(0.9, 0.9, 4, pal.steel, { at: [s * 6, 2, 5.6], seg: 8, ...SM }));
  fuse(spine, sk); body.add(spine);

  // the flank plates: hip armour on the robot, the ship's sides when they are swung up along the waist
  const skirts = [-1, 1].map((s) => {
    const g = k.grp({ at: [s * 15.6, 5, 0] });
    g.add(rb(k, 3.6, 21, 14, pal.white, { r: 1.4, at: [s * 1.6, -10.4, 0], ...AM }), rb(k, 1, 13, 10, pal.blue, { r: 0.4, at: [s * 3.3, -9, 0], ...AM }), rb(k, 4, 2.4, 14.4, pal.gold, { r: 0.8, at: [s * 1.6, -20, 0], ...GM }),
      glowBar(0.5, 7, 1, CH.TRIM, { at: [s * 3.9, -9, 0] }), k.cyl(2, 2, 4, pal.steel, { at: [s * 1.2, 0, 0], rot: [0, 0, X], seg: 10, ...SM }));
    g.add(deck(k, [[3, -4], [9.5, -8], [9.5, -11], [3, -11.5]].map(([x, z]) => [x * s, z]), 0.9, pal.blue, { at: [0, -15.5, 0], bevel: 0.25, rot: [X, 0, 0], ...AM }));
    fuse(g, sk); body.add(g); return g;
  });

  // ---------------------------------------------------------------- the chest
  const chest = k.grp({ at: [0, TT.CHY, 0] }), chestStill = k.grp();
  body.add(chest); chest.add(chestStill);
  // (the loft runs up the chest: its `up` is the back, its `down` the front)
  chestStill.add(loft(k, [[2, 11.5, 7.5, 8, 0], [5, 14, 8.6, 9.6, 0], [12, 18.2, 9.8, 11.2, 0], [19, 19.2, 9.8, 11, 0], [23, 15, 8, 8, 0]], { seg: 24, sub: 3, sq: 3.6, ...AM, rot: [-X, 0, 0], capColor: pal.blue, paint: (p) => {
    const front = Math.abs(p.u - 0.5) < 0.21, back = Math.min(p.u, 1 - p.u) < 0.2, y = p.z;
    if (front) return y > 6.4 ? [pal.navy, 0.3, 0.45] : pal.white;
    if (back) return y > 20.5 ? pal.blue : pal.shade;
    return y > 15.5 ? pal.blue : y > 14.2 ? [pal.gold, 0.35, 0.28] : pal.white;
  } }));
  chestStill.add(ring(k, 5.4, 1.5, pal.gold, { at: [0, 23.1, 0], rot: [X, 0, 0], seg: 20, ...GM }), k.cyl(4.2, 4.6, 2.4, pal.dark, { at: [0, 23.6, 0], seg: 14, ...DM }));
  for (const s of [1, -1]) {
    chestStill.add(k.cyl(5.4, 5.4, 6.5, pal.dark, { at: [s * 19.6, TT.SHY, 0], rot: [0, 0, X], seg: 14, ...DM }), ring(k, 5.6, 0.8, pal.gold, { at: [s * 17.2, TT.SHY, 0], rot: [0, X, 0], seg: 16, ...GM }));
    // what is under the chest plates: a dark frame with lines of light
    chestStill.add(rb(k, 9, 9, 1, pal.pit, { r: 0.5, at: [s * 10.6, 14.6, 10.6], rough: 0.6, metal: 0.4 }));
    for (let i = 0; i < 3; i++) chestStill.add(glowBar(6.4, 0.7, 0.5, CH.HEART, { at: [s * 10.6, 12.4 + i * 2.2, 11.1] }));
    // the stomach: slats of light each side of the buckle, and Electro's lightning down each flank
    for (let i = 0; i < 2; i++) chestStill.add(glowBar(4.6, 0.9, 0.6, CH.TRIM, { at: [s * 6.4, 3.4 + i * 1.7, 9 + i * 0.5] }));
    chestStill.add(k.slab(zig(13, 1.5, 3, 1.1), 0.6, pal.bolt, { at: [s * (15.4 + 0.2), 5, 1.5], rot: [0, s * X, X], bevel: 0.1, glow: 1.8, shadow: false }));
    // the rails the two ships slide on, and their clamps
    for (const dx of [-5, 5]) chestStill.add(rb(k, 1.1, 21, 1.6, pal.gold, { r: 0.4, at: [s * (9.6 + dx), 11.5, -10.4 + (Math.abs(9.6 + dx) > 12 ? 0.6 : 0)], ...GM }));
    chestStill.add(on(rb(k, 3, 1.2, 1.2, pal.warm, { at: [s * 9.6, 1.6, -9.4], glow: 2, shadow: false }), CH.DOCK));
  }
  chestStill.add(rb(k, 5, 22, 3, pal.shade, { r: 1, at: [0, 11, -9.2], ...AM }));
  const heart = emblem(k, 6.2, { ...pal.emblem, at: [0, 10.5, 11.4], thick: 1.5, glow: 1.3, discGlow: pal.emblem.discGlow || '#3f6cff' });
  chestStill.add(heart, rb(k, 7.5, 3.6, 1.6, pal.white, { r: 0.7, at: [0, 2.9, 8.2], ...AM }), rb(k, 3.4, 2.2, 1, pal.gold, { r: 0.5, at: [0, 2.9, 9.1], ...GM }));
  fuse(chestStill, sk);

  // the two chest plates: hinged along the top of the chest. In the ship they lie open, pointing forward, as its fore deck.
  const plates = [-1, 1].map((s) => {
    const g = k.grp({ at: [0, 21.6, 10.2] }), F = (pts) => pts.map(([x, y]) => [x * s, y - 21.6]);
    g.add(k.slab(F([[0.5, 21.6], [14, 21.6], [18.6, 17.6], [18.2, 9], [13.2, 5.4], [8.4, 5.4], [7.4, 12.6], [0.5, 17.8]]), 2.4, pal.white, { at: [0, 0, 2.2], bevel: 0.8, ...AM }));
    g.add(k.slab(F([[0.5, 18.6], [7.9, 13], [8.9, 5.6], [10.6, 5.6], [9.5, 13.9], [0.5, 20.6]]), 3, pal.gold, { at: [0, 0, 2.2], bevel: 0.5, ...GM }));
    g.add(k.slab(F([[11.5, 19.8], [15.2, 19.8], [17, 17.2], [16.8, 12], [11.5, 14]]), 2.9, pal.blue, { at: [0, 0, 2.2], bevel: 0.4, ...AM }));
    g.add(on(k.slab(zig(8, 1.1, 2, 0.9), 0.5, pal.bolt, { at: [s * 12, 9.6 - 21.6, 3.6], rot: [0, 0, s > 0 ? 0.5 : Math.PI - 0.5], bevel: 0.1, glow: 1.8, shadow: false }), CH.TRIM));
    g.add(k.cyl(1.1, 1.1, 12, pal.steel, { at: [s * 8, 0, 0.6], rot: [0, 0, X], seg: 8, ...SM }));
    fuse(g, sk); chest.add(g); return g;
  });

  // the wings on its back: spread wide in the ship, folded down behind the arms in the robot
  const wings = [-1, 1].map((s) => {
    const g = k.grp({ at: [s * 13, 19, -11.1] });
    g.add(k.slab([[0, -4.5], [0, 4.5], [10, 5.6], [24, 2.2], [25.5, -1.6], [14, -5.6]].map(([x, y]) => [x * s, y]), 1.5, pal.blue, { bevel: 0.5, ...AM }));
    g.add(k.slab([[1, 2.6], [10, 3.8], [23.6, 1.2], [23.8, 2.6], [10, 6.2], [1, 5]].map(([x, y]) => [x * s, y]), 1.9, pal.gold, { bevel: 0.3, ...GM }));
    g.add(k.slab([[19, -3.8], [25.2, -1.2], [24.6, 2], [18, 3]].map(([x, y]) => [x * s, y]), 1.8, pal.white, { bevel: 0.3, ...AM }));
    for (const z of [-0.9, 0.9]) g.add(on(k.slab(zig(11, 1.2, 2, 1), 0.3, pal.bolt, { at: [s * 4.5, -1.4, z], rot: [0, 0, s > 0 ? 0 : Math.PI], bevel: 0.05, glow: 1.8, shadow: false }), CH.TRIM));
    g.add(k.cyl(2.2, 2.2, 2.6, pal.steel, { rot: [X, 0, 0], seg: 10, ...SM }));
    fuse(g, sk); chest.add(g); return g;
  });

  // ---------------------------------------------------------------- the two ships on its back, the missile launchers
  const DS = 0.165, dockCh = { ENGINE: CH.DOCK, DOCK: CH.DOCK };
  const docks = [-1, 1].map((s) => {
    const seat = k.grp({ at: [s * 9.6, 13, -11.6] }), ship = k.grp(), P = s < 0 ? starshipParts(k, sk, { lod: true, colors: pal.star, ch: dockCh }) : niceshipParts(k, sk, { lod: true, colors: pal.nice, ch: dockCh });
    const fire = flame(k, 26, s < 0 ? (evil ? pal.fire : ['#2f7bff', '#d8f4ff']) : (evil ? pal.fire : ['#ff6fa8', '#fff3e0']), { at: [0, P.fires[0][1], P.fires[0][2]], seed: s + 3 });
    const inner = k.grp({ s: s < 0 ? DS : DS * 1.08, rot: [-X, 0, 0], at: [0, s < 0 ? -0.4 : 0, s < 0 ? 0 : 1.2] }, P.g);
    fuse(P.g, sk); P.g.add(fire); ship.add(inner); seat.add(ship); chest.add(seat);
    return { seat, ship, fire, anchor: anchor(seat, 0, 0, -4) };
  });

  // ---------------------------------------------------------------- the head
  const head = k.grp({ at: [0, TT.NECK, 0] }), headStill = k.grp();
  chest.add(head); head.add(headStill);
  headStill.add(k.cyl(3.3, 3.6, 5, pal.dark, { at: [0, -1.4, 0], seg: 12, ...DM }), rb(k, 15, 11.5, 14, pal.white, { r: 4.6, seg: 3, at: [0, 6.2, 0], ...AM }),
    rb(k, 11.8, 5.2, 2, pal.visor, { r: 1.9, seg: 2, at: [0, 6.7, 6.2], rough: 0.12, metal: 0.3 }), rb(k, 12.8, 1.5, 2.6, pal.blue, { r: 0.6, at: [0, 9.9, 6.2], ...AM }),
    k.slab([[-4.2, 0.4], [0, -1.5], [4.2, 0.4], [3.1, 2.5], [0, 0.9], [-3.1, 2.5]], 1.2, pal.gold, { at: [0, 10.3, 7.3], bevel: 0.3, ...GM }), on(k.ball(0.85, pal.bolt, { at: [0, 11, 7.7], s: [1, 1, 0.6], seg: 8, glow: 2, shadow: false }), CH.EYES),
    rb(k, 8, 3.2, 2, pal.white, { r: 1, at: [0, 2.9, 6.1], ...AM }), rb(k, 4.4, 1.2, 12.4, pal.blue, { r: 0.5, at: [0, 11.8, 0.4], ...AM }), rb(k, 9, 2.2, 2.6, pal.gold, { r: 0.9, at: [0, 1.2, 5.6], ...GM }));
  { const arc = Math.PI * 0.62; headStill.add(on(ring(k, evil ? 2.6 : 2.3, 0.3, pal.eye, { arc, seg: 10, at: [0, evil ? 0.6 : 4.7, 7.15], rot: [0, 0, (evil ? X : -X) - arc / 2], glow: 2, shadow: false }), CH.EYES)); }
  for (const s of [1, -1]) {
    headStill.add(rb(k, 2.2, 5.6, 4.4, pal.blue, { r: 0.9, at: [s * 6.7, 4.4, 4.2], ...AM }), k.cyl(2.8, 2.8, 1.8, pal.gold, { at: [s * 7.7, 6.6, 0], rot: [0, 0, X], seg: 12, ...GM }),
      k.cyl(1.5, 1.5, 2.4, pal.blue, { at: [s * 7.9, 6.6, 0], rot: [0, 0, X], seg: 10, ...AM }),
      fin(k, [[1.2, 0], [-1.2, 0], [-4.2, 6.6], [-2.6, 6.8]], 0.8, pal.white, { at: [s * 8.6, 7.6, 0], bevel: 0.2, ...AM }), fin(k, [[-3.5, 5.2], [-4.2, 6.6], [-2.6, 6.8], [-2.1, 5.4]], 1, pal.acc[2], { at: [s * 8.6, 7.6, 0], bevel: 0.2, ...AM }));
  }
  fuse(headStill, sk);
  // the eyes: big, round and kind (the mirror twin's are narrow and slanted under heavy brows); they blink
  const eyes = k.grp({ at: [0, 6.7, 7.25] });
  for (const s of [1, -1]) {
    eyes.add(on(k.ball(1, pal.eye, { at: [s * 2.9, 0, 0], s: evil ? [1.9, 0.95, 0.3] : [1.45, 1.85, 0.3], rot: [0, 0, s * (evil ? 0.42 : -0.1)], seg: 12, glow: 2.4, shadow: false }), CH.EYES));
    if (!evil) eyes.add(on(k.ball(0.42, '#ffffff', { at: [s * 2.9 - 0.45, 0.7, 0.3], seg: 6, glow: 3, shadow: false }), CH.EYES));
    else eyes.add(rb(k, 4.6, 1.5, 1, pal.white, { r: 0.3, at: [s * 2.8, 1.5, 0.35], rot: [0, 0, s * 0.42], ...AM }));
  }
  fuse(eyes, sk); head.add(eyes);
  const shutter = k.grp({ at: [0, 9.3, 7.5] });
  shutter.add(rb(k, 12, 5.4, 0.8, pal.white, { r: 0.3, at: [0, -2.7, 0], ...AM }), rb(k, 12.2, 1, 1, pal.blue, { r: 0.3, at: [0, -4.4, 0], ...AM }), rb(k, 12.2, 0.6, 1, pal.blue, { r: 0.2, at: [0, -2.4, 0], ...AM }));
  fuse(shutter, sk); head.add(shutter);
  // the Firebird, on the back of the head: nose up when the robot stands, nose forward when the ship flies
  const birdSeat = anchor(head, 0, 6, -7.4), bird = k.grp({ at: [0, 5.4, -10.1], rot: [-X, 0, 0] }), FB = firebird(k, sk, BIRD[evil ? 1 : 0]);
  headStill.add; bird.add(FB.g); head.add(bird);
  { const c = k.grp(); c.add(rb(k, 5.5, 9, 2.4, pal.dark, { r: 0.8, at: [0, 5, -7.4], ...DM }), on(rb(k, 0.6, 6, 0.6, pal.warm, { at: [3, 5, -8.4], glow: 2, shadow: false }), CH.DOCK), on(rb(k, 0.6, 6, 0.6, pal.warm, { at: [-3, 5, -8.4], glow: 2, shadow: false }), CH.DOCK)); fuse(c, sk); head.add(c); }
  const birdFire = flame(k, 2.6, evil ? pal.fire : ['#ff5a00', '#fff0b0'], { at: [0, -1.9, -6.4], seed: 9 }); FB.g.add(birdFire);

  // ---------------------------------------------------------------- arms: an upper-arm ship and a forearm ship each
  const arm = (s, accU, accF) => {
    const sh = k.grp({ at: [s * TT.SHX, TT.SHY, 0] }); sh.rotation.order = 'ZXY';
    const up = limbShip(k, pal, 'upper', 20, 5, 5.4, accU, CH.ARMS); up.rotation.x = X; up.position.y = 1;
    sh.add(up, k.ball(7, pal.white, { at: [0, 0.6, 0], s: [1, 0.9, 1], seg: 16, ...AM }), k.ball(5.6, pal.blue, { at: [0, 2.6, 0], s: [1, 0.72, 1], seg: 14, ...AM }), ring(k, 6.9, 0.9, pal.gold, { at: [0, -1.4, 0], rot: [X, 0, 0], seg: 20, ...GM }));
    for (const q of [0, 1, 2, 3]) sh.add(on(k.ball(0.9, pal.bolt, { at: [Math.cos(q * X + X / 2) * 6.6, 0.4, Math.sin(q * X + X / 2) * 6.6], seg: 6, glow: 2.2, shadow: false }), CH.ARMS));
    for (const q of [1, -1]) sh.add(k.cyl(1.15, 1.15, 9, pal.steel, { at: [q * 5.7, -13, -1.2], seg: 8, ...SM }));
    sh.add(ring(k, 4.6, 0.9, pal.gold, { at: [0, -17.4, 0], rot: [X, 0, 0], seg: 16, ...GM }));
    fuse(sh, sk);
    const el = k.grp({ at: [0, -TT.UP, 0] }), fore = limbShip(k, pal, 'fore', 21, 5.6, 6, accF, CH.ARMS); fore.rotation.x = X; fore.position.y = 1.5;
    el.add(fore, k.ball(3.5, pal.steel, { seg: 10, ...SM }), k.cyl(1.3, 1.3, 13, pal.steel, { at: [0, 6.5, 0], seg: 8, ...SM }));
    for (const q of [1, -1]) el.add(k.cyl(0.7, 0.7, 11, pal.gold, { at: [q * 5.7, 2.5, -1.2], seg: 6, ...GM }), rb(k, 2.4, 2.4, 2.4, pal.dark, { r: 0.6, at: [q * 5.2, -2.6, -1.2], ...DM }));
    // the fist: the forearm ship's nose is a blaster
    el.add(rb(k, 10.6, 4.6, 11.2, pal.blue, { r: 1.8, seg: 2, at: [0, -20.4, 0], ...AM }), rb(k, 11, 1.5, 11.6, pal.gold, { r: 0.6, at: [0, -18.6, 0], ...GM }), k.cyl(2.7, 3.1, 3.2, pal.dark, { at: [0, -23.4, 0], seg: 12, ...DM }),
      ring(k, 2.7, 0.6, pal.gold, { at: [0, -24.8, 0], rot: [X, 0, 0], seg: 14, ...GM }), on(k.cyl(2, 2, 0.3, pal.eye, { at: [0, -24.9, 0], seg: 10, glow: 2.4, shadow: false }), CH.WEAPON));
    for (const q of [1, -1]) el.add(k.cyl(0.9, 1.1, 2.6, pal.steel, { at: [q * 3.7, -23.2, 0], seg: 8, ...SM }), on(k.ball(0.75, pal.bolt, { at: [q * 3.7, -24.5, 0], seg: 6, glow: 2.2, shadow: false }), CH.WEAPON),
      rb(k, 1.6, 2, 8, pal.white, { r: 0.6, at: [0, -22.9, 0], rot: [0, q > 0 ? 0 : X, 0], ...AM }));
    fuse(el, sk); sh.add(el); chest.add(sh);
    const flash = flame(k, 3.4, evil ? pal.fire : ['#3f9cff', '#ffffff'], { at: [0, -25, 0], rot: [-X, 0, 0], seed: s + 5 }); el.add(flash);
    const lamp = k.lamp(pal.lamp, 0, 54, { at: [0, -TT.FORE - 9.5, 0] }); el.add(lamp);
    return { sh, el, hand: anchor(el, 0, -TT.FORE, 0), flash, lamp, s };
  };
  const armL = arm(-1, pal.acc[1], pal.acc[6]), armR = arm(1, pal.acc[0], pal.acc[7]);

  // ---------------------------------------------------------------- legs: a thigh ship and a shin ship each, engines in the feet
  const leg = (s, accT, accS) => {
    const hip = k.grp({ at: [s * TT.HIPX, 0, 0] }); hip.rotation.order = 'ZXY';
    const th = limbShip(k, pal, 'thigh', 24, 5.8, 6.2, accT, CH.LEGS); th.rotation.order = 'YXZ'; th.rotation.set(-X, Math.PI, 0); th.position.y = -23;
    hip.add(th, ring(k, 5.4, 1, pal.gold, { at: [0, -21.6, 0], rot: [X, 0, 0], seg: 16, ...GM }));
    for (const q of [1, -1]) hip.add(k.cyl(1.25, 1.25, 11, pal.steel, { at: [q * 6.6, -15.5, -1.2], seg: 8, ...SM }));
    fuse(hip, sk);
    const kn = k.grp({ at: [0, -TT.THIGH, 0] }), shin = limbShip(k, pal, 'shin', 25, 6.4, 6.8, accS, CH.LEGS); shin.rotation.order = 'YXZ'; shin.rotation.set(-X, Math.PI, 0); shin.position.y = -22;
    kn.add(shin, k.cyl(1.4, 1.4, 14, pal.steel, { at: [0, 7, 0], seg: 8, ...SM }), rb(k, 9, 5, 3, pal.blue, { r: 1.2, at: [0, -1.5, 5.6], ...AM }), rb(k, 5, 2.4, 1, pal.gold, { r: 0.5, at: [0, -1, 7.2], ...GM }));
    for (const q of [1, -1]) kn.add(k.cyl(0.75, 0.75, 12, pal.gold, { at: [q * 6.6, 2, -1.2], seg: 6, ...GM }), rb(k, 2.6, 2.6, 2.6, pal.dark, { r: 0.6, at: [q * 6, -4.4, -1.2], ...DM }));
    // the boot: the shin ship's engine is in it
    kn.add(rb(k, 13.4, 5.6, 15.5, pal.white, { r: 1.7, seg: 2, at: [0, -24.2, 0.2], ...AM }), rb(k, 12.8, 1, 15, pal.dark, { r: 0.3, at: [0, -26.5, 0.2], ...DM }), ring(k, 7.1, 0.9, pal.gold, { at: [0, -21, 0], rot: [X, 0, 0], seg: 18, ...GM }),
      rb(k, 9.4, 4.6, 4.4, pal.blue, { r: 1.2, at: [0, -24.4, -8.4], ...AM }), k.cyl(2.3, 2.7, 3, pal.dark, { at: [0, -24.2, -10.6], rot: [X, 0, 0], seg: 10, ...DM }),
      on(k.cyl(1.9, 1.9, 0.2, pal.fire[1], { at: [0, -24.2, -12.15], rot: [X, 0, 0], seg: 10, glow: 2.2, shadow: false }), CH.ENGINE), k.cyl(4.2, 4.6, 0.8, pal.pit, { at: [0, -26.7, -1], seg: 14, rough: 0.6, metal: 0.4 }),
      on(k.cyl(3.4, 3.4, 0.2, pal.fire[1], { at: [0, -27.06, -1], seg: 12, glow: 2.2, shadow: false }), CH.ENGINE));
    for (const q of [1, -1]) kn.add(glowBar(0.5, 1.2, 6, CH.ENGINE, { at: [q * 6.75, -24.2, -1], color: pal.fire[1] }));
    fuse(kn, sk); hip.add(kn); body.add(hip);
    const toe = k.grp({ at: [0, -24, 7.8] });
    toe.add(rb(k, 12.4, 4.8, 7.8, pal.white, { r: 1.6, seg: 2, at: [0, -0.5, 3.6], ...AM }), rb(k, 12.8, 2.4, 3, pal.gold, { r: 0.9, at: [0, -1.7, 6.6], ...GM }), rb(k, 5, 1, 5, pal.blue, { r: 0.3, at: [0, 1.7, 3], ...AM }));
    fuse(toe, sk); kn.add(toe);
    const fire = flame(k, 4.4, pal.fire, { at: [0, -27, -1], rot: [-X, 0, 0], seed: s + 1 }); kn.add(fire);
    const lamp = k.lamp(pal.fire[0], 0, 84, { at: [0, -42, -1] }); kn.add(lamp);
    return { hip, kn, toe, fire, lamp, foot: anchor(kn, 0, -27, 1), s };
  };
  const legL = leg(-1, pal.acc[5], pal.acc[4]), legR = leg(1, pal.acc[3], pal.acc[8]);

  // ---------------------------------------------------------------- landing struts (the ship, standing)
  const struts = [];
  const strut = (parent, x, y, z, rot) => {
    const g = k.grp({ at: [x, y, z], rot }), m = k.grp();
    m.add(k.cyl(0.9, 0.9, 1, pal.steel, { at: [0, -0.5, 0], seg: 8, ...SM }), k.cyl(1.6, 1.6, 0.4, pal.dark, { at: [0, -0.2, 0], seg: 8, ...DM }), rb(k, 6, 0.07, 8, pal.dark, { at: [0, -0.965, 0], ...DM }));
    fuse(m, sk); g.add(m); parent.add(g); m.visible = false; struts.push({ g, m, len: 6 });
  };
  for (const A of [armL, armR]) strut(A.el, 0, -12, -5, [X, 0, 0]);
  for (const L of [legL, legR]) strut(L.kn, 0, -13, -6, [X, 0, 0]);
  for (const s of [1, -1]) strut(chest, s * 12, 7, 10, [-X, 0, 0]);
  const heartLamp = k.lamp(evil ? pal.lamp : '#6f9cff', 0.4, 72, { at: [0, 10.5, 25] }); chest.add(heartLamp);

  // ---------------------------------------------------------------- moving it
  const cur = JSON.parse(JSON.stringify(TPOSE.idle)); cur.dy = 0; cur.roll = 0;
  const f = { act: 'idle', ta: 0, ph: 0, kick: 0, fire: undefined, hit: undefined, flash: 0, chg: 0, mis: 0, bird: 0, blink: 3, strut: 1, thrust: 0, form: 1, squash: 0, seed: Math.random() * 10 };
  const M1 = new THREE.Matrix4(), V = new THREE.Vector3(), SOLE = [[-6.4, -27.1, -10], [6.4, -27.1, -10], [-6.4, -27.1, 15.2], [6.4, -27.1, 15.2]];
  const mix3 = (to, from, t) => { for (let i = 0; i < 3; i++) to[i] += (from[i] - to[i]) * t; };
  /** How far below the hips the lower foot reaches, as the legs are bent now. */
  function reach() {
    let low = 0;
    for (const L of [legL, legR]) {
      L.hip.updateMatrix(); L.kn.updateMatrix(); M1.multiplyMatrices(L.hip.matrix, L.kn.matrix);
      for (const p of SOLE) { V.set(p[0], p[1], p[2] > 0 ? p[2] - 7 * cur.toe : p[2]).applyMatrix4(M1); low = Math.min(low, V.y * Math.cos(body.rotation.x) - V.z * Math.sin(body.rotation.x)); }
    }
    return -low;
  }
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, form = clamp(s.form ?? 1, 0, 1), robot = sm(form, 0.9, 1);
    let act = TPOSE[s.act] || AIR[s.act] ? s.act : 'idle';
    if (act !== f.act) { f.act = act; f.ta = 0; } else f.ta += dt;
    // ---- which pose
    let P = TPOSE[act], rate = 9;
    if (act === 'punchL' || act === 'punchR') { if (f.ta < 0.16) P = TPOSE[act === 'punchL' ? 'windL' : 'windR']; rate = f.ta < 0.16 ? 16 : 24; }
    if (act === 'stomp') { if (f.ta < 0.42) P = TPOSE.stompUp; rate = f.ta < 0.42 ? 9 : 26; }
    const tg = { tilt: P.tilt, lean: P.lean, twist: P.twist, nod: P.nod, aL: P.aL.slice(), aR: P.aR.slice(), lL: P.lL.slice(), lR: P.lR.slice(), toe: P.toe, dy: 0, roll: 0 };
    if (act === 'walk') {
      f.ph += clamp(Math.abs(s.vx || 0) * 0.05, 2.6, 7.5) * dt;
      const w = Math.sin(f.ph), c = Math.cos(f.ph);
      tg.lL[0] = 25 * w; tg.lR[0] = -25 * w; tg.lL[2] = 40 * Math.max(0, c); tg.lR[2] = 40 * Math.max(0, -c);
      tg.aL[0] = 6 - 20 * w; tg.aR[0] = 6 + 20 * w; tg.twist = 6 * w; tg.roll = 2.2 * c; rate = 14;
    } else if (act === 'idle') {
      const b = Math.sin(t * 1.5);
      tg.dy = b * 0.3; tg.aL[1] += b * 1.2; tg.aR[1] += b * 1.2; tg.nod = Math.sin(t * 0.7) * 2; tg.lean = b * 0.6;
    } else if (act === 'cheer') { tg.dy = -Math.abs(Math.sin(t * 4.2)) * 1.6; tg.aL[1] += Math.sin(t * 8.4) * 9; tg.aR[1] -= Math.sin(t * 8.4) * 9; tg.lL[2] = tg.lR[2] = Math.abs(Math.sin(t * 4.2)) * 12; }
    else if (act === 'hurt') { tg.aL[0] += Math.sin(t * 26) * 10; tg.aR[0] -= Math.sin(t * 26) * 10; tg.roll = Math.sin(t * 31) * 1.5; }
    else if (act === 'charge') { tg.dy = -f.chg * 0.6; tg.aL[1] += f.chg * 6; tg.aR[1] += f.chg * 6; }
    else if (act === 'fly') { tg.tilt += Math.sin(t * 1.3) * 2; tg.lL[0] += Math.sin(t * 2.1) * 3; tg.lR[0] -= Math.sin(t * 2.1) * 3; }
    if (act === 'cast' || act === 'charge' || act === 'punchL' || act === 'punchR') {
      const up = clamp(s.aimPitch || 0, -0.9, 0.9) / RAD;
      if (act !== 'punchR' && act !== 'charge') tg.aL[0] += up; if (act !== 'punchL' && act !== 'charge') tg.aR[0] += up;
    }
    tg.twist += clamp(s.aimYaw || 0, -1.1, 1.1) / RAD;
    // (firing: the arms kick back)
    if (s.fire !== f.fire) { if (f.fire !== undefined && s.fire) f.kick = 1; f.fire = s.fire; }
    if (s.hit !== f.hit) { if (f.hit !== undefined && s.hit) f.flash = 1; f.hit = s.hit; }
    f.kick = Math.max(0, f.kick - dt * 4.5); f.flash = Math.max(0, f.flash - dt * 4);
    if (act === 'cast') { const kk = f.kick * f.kick; tg.aL[2] += 34 * kk; tg.aR[2] += 34 * kk; tg.aL[0] -= 7 * kk; tg.aR[0] -= 7 * kk; tg.lean -= 5 * kk; rate = 22; }
    if (f.squash > 0) f.squash = Math.max(0, f.squash - dt * 5);
    if (act === 'stomp' && f.ta >= 0.42 && f.ta - dt < 0.42) f.squash = 1;
    const q = 1 - Math.exp(-rate * dt);
    for (const n of ['tilt', 'lean', 'twist', 'nod', 'toe', 'dy', 'roll']) cur[n] += (tg[n] - cur[n]) * q;
    for (const n of ['aL', 'aR', 'lL', 'lR']) mix3(cur[n], tg[n], q);

    // ---- how far each part of the change has come
    const wRear = sm(form, 0, 0.24), wLeg = sm(form, 0.16, 0.42), wKnee = sm(form, 0.36, 0.47), wSkirt = sm(form, 0.28, 0.46), wToe = sm(form, 0.38, 0.5), wArm = sm(form, 0.4, 0.66), wElbow = sm(form, 0.6, 0.7),
      wWaist = sm(form, 0.6, 0.78), wDock = sm(form, 0.64, 0.8), wWing = sm(form, 0.62, 0.8), wPlate = sm(form, 0.7, 0.86), wHeart = sm(form, 0.84, 0.9), wHead = sm(form, 0.8, 0.93), wShut = sm(form, 0.88, 0.96), wEyes = sm(form, 0.93, 1), wBird = sm(form, 0.86, 0.98),
      wPose = sm(form, 0.55, 0.95);
    const th = (Math.PI / 2) * (1 - wRear), moving = form > 0.004 && form < 0.996;
    // legs
    for (const L of [legL, legR]) {
      const c = L === legL ? cur.lL : cur.lR;
      L.hip.rotation.set(-D(lerp(-6, c[0], wLeg)), D(L.s * 180 * (1 - wLeg)), L.s * D(lerp(8, c[1], wLeg)));
      L.kn.rotation.x = D(c[2] * wLeg); L.kn.position.y = -TT.THIGH - TT.KX * (1 - wKnee);
      L.toe.rotation.x = -1.72 * Math.max(1 - wToe, cur.toe * 0.55);
    }
    // arms
    for (const A of [armL, armR]) {
      const c = A === armL ? cur.aL : cur.aR;
      A.sh.rotation.set(-D(c[0] * wArm), D(A.s * 180 * (1 - wArm)), A.s * D(lerp(197, c[1], wArm)));
      A.el.rotation.x = -D(c[2] * wArm); A.el.position.y = -TT.UP - TT.EX * (1 - wElbow);
    }
    // body
    const ext = TT.SX * (1 - wWaist);
    spine.scale.y = (4 + ext) / 4;
    chest.position.y = TT.CHY + ext; chest.rotation.set(D(cur.lean * wPose), D(cur.twist * wPose), 0);
    skirts.forEach((g) => { g.rotation.x = Math.PI * (1 - wSkirt); });
    plates.forEach((g) => { g.rotation.x = -(Math.PI - 0.06) * (1 - wPlate); });
    wings.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * D(lerp(-17, -52, wWing)); });
    head.position.y = TT.NECK - 8.5 * (1 - wHead); head.rotation.set(D(cur.nod * wPose), D(clamp(s.aimYaw || 0, -1, 1) * 20 * wPose), 0);
    shutter.scale.y = Math.max(0.02, 1 - wShut); shutter.visible = wShut < 0.99;
    f.blink -= dt; if (f.blink <= 0) f.blink = 2.5 + Math.random() * 4;
    eyes.scale.y = ease(eyes.scale.y, (f.blink < 0.12 || act === 'hurt') && !evil ? 0.12 : 1, 30, dt);
    eyes.visible = wShut > 0.2;
    // standing: the hips ride as high as the lower foot needs
    body.rotation.set(D(cur.tilt * wPose), 0, D(cur.roll * wPose));
    const nominal = TT.THIGH + TT.SHIN + TT.KX * (1 - wKnee), air = AIR[act];
    body.position.y = lerp(nominal, air ? nominal : reach(), robot) + (cur.dy - f.squash * 1.6) * robot;
    body.position.x = act === 'charge' ? Math.sin(t * 57) * 0.22 * f.chg : 0;
    // the whole thing: lying flat as a ship, standing as a robot; it lifts off a little while it turns
    const hover = Math.sin(Math.PI * clamp(form / 0.5, 0, 1)) * 15;
    rig.rotation.x = th; rig.position.set(0, TT.GZ * Math.sin(th) + hover, -lerp(TT.ZC, 60, wRear) * Math.sin(th));

    // ---- the two ships on the back
    const mTo = clamp(s.missile || 0, 0, 1); f.mis = mTo >= f.mis ? mTo : ease(f.mis, mTo, 5, dt);
    docks.forEach((d, i) => {
      const m = clamp(f.mis * 1.06 - i * 0.06, 0, 1), go = clamp((m - 0.3) / 0.7, 0, 1);
      d.seat.position.y = 13 - 16 * (1 - wDock);
      d.ship.position.set(0, 7 * sm(m, 0, 0.3) + 320 * go * go, -2.5 * sm(m, 0, 0.3) + 70 * go * go);
      d.ship.rotation.x = 0.45 * go; d.ship.visible = m < 0.985;
      d.fire.userData.set(m > 0.02 && d.ship.visible ? 30 + 130 * sm(m, 0, 0.5) : 0, t);
    });
    // ---- the Firebird
    f.bird = ease(f.bird, s.bird ? 1 : 0, s.bird ? 2.2 : 3.5, dt);
    const fb = f.bird, away = fb * fb;
    bird.position.set(0, 5.4 + 2 * sm(fb, 0, 0.2) + 260 * away, -10.1 - 3 * sm(fb, 0, 0.25) + 50 * away); bird.rotation.x = -X + 0.5 * away; bird.visible = fb < 0.97;
    const flap = fb > 0.02 ? Math.sin(t * 16) * 0.35 : Math.sin(t * 2.2) * 0.04;
    FB.wings.forEach((w, i) => { const sgn = i ? 1 : -1; w.rotation.y = sgn * (0.95 * (1 - wBird)); w.rotation.z = sgn * (0.3 + flap); });
    birdFire.userData.set(fb > 0.03 && bird.visible ? 2 + 7 * fb : 0, t);

    // ---- fire, lamps and lights
    const shipFly = form < 0.02 && act === 'fly', rearing = moving ? sm(form, 0, 0.06) * (1 - sm(form, 0.44, 0.56)) : 0;
    const want = Math.max(shipFly ? clamp(s.thrust ?? 0.75, 0, 1) : 0, rearing, robot * (act === 'fly' ? 0.85 : act === 'jump' ? 0.55 : act === 'fall' ? 0.18 : 0));
    f.thrust = ease(f.thrust, want, 6, dt);
    for (const L of [legL, legR]) { L.fire.userData.set(f.thrust * (form < 0.5 ? 46 : 24), t + L.s); L.lamp.userData.lamp.strength = 0.9 * f.thrust * (0.9 + 0.1 * Math.sin(t * 31)); }
    f.chg = act === 'charge' && robot > 0.5 ? Math.min(1, f.chg + dt * 0.8) : Math.max(0, f.chg - dt * 3);
    const kk = act === 'cast' ? f.kick : 0;
    for (const A of [armL, armR]) { A.flash.userData.set(kk > 0.35 ? 12 * kk : 0, t + A.s); A.lamp.userData.lamp.strength = Math.min(1, kk * 0.9 + f.chg * 0.8); }
    const lock = (at) => { const d = (form - at) / 0.05; return moving ? Math.exp(-d * d * 2) * (d > -0.6 ? 1 : 0) : 0; };   // a flash when something locks home
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4), hurtF = act === 'hurt' ? 0.45 + 0.55 * Math.abs(Math.sin(t * 23)) : 1;
    lit[CH.TRIM] = (0.55 + 0.25 * robot + 0.12 * pulse + 0.9 * f.chg) * hurtF;
    lit[CH.EYES] = wEyes * (1 + 0.5 * f.chg + 0.6 * lock(0.97)) * hurtF;
    lit[CH.HEART] = wHeart * (0.75 + 0.25 * pulse + 1.3 * f.chg + 1.4 * lock(0.88)) * hurtF;
    lit[CH.ENGINE] = 0.18 + 1.1 * f.thrust + 0.06 * Math.sin(t * 27) * f.thrust;
    lit[CH.WEAPON] = 0.28 + 1.9 * f.chg * (0.85 + 0.15 * Math.sin(t * 40)) + 1.6 * kk + 0.5 * (act === 'cast' ? 1 : 0);
    lit[CH.LEGS] = 0.12 + 0.88 * sm(form, 0.45, 0.5) + 1.8 * lock(0.48) + 0.6 * f.chg;
    lit[CH.ARMS] = 0.12 + 0.88 * sm(form, 0.68, 0.73) + 1.8 * lock(0.71) + 0.6 * f.chg;
    lit[CH.DOCK] = 0.35 + 0.65 * sm(form, 0.78, 0.84) + 1.5 * lock(0.8) + (f.mis > 0.02 && f.mis < 0.98 ? 1.2 : 0) + fb * 0.8;
    heartLamp.userData.lamp.strength = 0.4 * wHeart * (0.8 + 0.2 * pulse + f.chg);
    sk.emissive.setScalar(f.flash * 0.3);
    // ---- the landing struts come out when the ship stands
    f.strut = ease(f.strut, form < 0.02 && act !== 'fly' ? 1 : 0, 5, dt);
    for (const st of struts) { st.m.visible = f.strut > 0.03; st.m.scale.set(1, Math.max(0.05, st.len * f.strut), 1); }
    f.form = form;
  }
  // measure the struts: stand the ship on the ground once and see how far each has to reach
  update({ act: 'idle', form: 0, t: 0 }, 5); root.updateMatrixWorld(true);
  for (const st of struts) st.len = Math.max(1, st.g.getWorldPosition(V).y);
  update({ act: 'idle', form: a.form ?? 1, t: 0 }, 5); update({ act: 'idle', form: a.form ?? 1, t: 0 }, 5);
  return { root, update, parts: { handL: armL.hand, handR: armR.hand, footL: legL.foot, footR: legR.foot, dockL: docks[0].anchor, dockR: docks[1].anchor, shipL: docks[0].ship, shipR: docks[1].ship, head, birdSeat, bird, chest: anchor(chest, 0, 10.5, 12.5), body, rig } };
}
// (the robot is 64 wide at the shoulders; its hanging arms, with the little wings of the forearm ships, make it 80)
MODELS.titan = { size: [80, 96, 40], make: titan };

// ==================================================================================================================
// THE COCKPIT, seen through the pilot's eyes                                                (variant 1: the Titan's bridge)
// It is NOT a thing that stands on y = 0: it is built AROUND the camera, which sits at 0, 0, 0 and looks towards -z
// with a 60 degree field of view (so the check tool may call it too low: that is as it should be).
// The middle of the picture stays clear: nothing but two thin struts comes nearer the middle than 0.675 to the side
// and 0.31 up or down (measured at z = -1). Below that line is the dashboard, above it the roof beam.
//   s.lever 0..1    the HYPERSPACE lever, at the right of the dashboard: 0 pulled back, 1 pushed fully forward
//   s.ready         up to seven lamps: true (green) or a colour ('#ff8a1c' / 0xff8a1c) lights one, false puts it out
//   s.alarm 0..1    the red alarm light on the roof beam        s.t
// parts: lever (the handle), screen (the middle of the main screen), lamps (the seven READY lamps)
// ==================================================================================================================
const CPAL = [
  { wall: '#4c5361', lite: '#727b8a', dark: '#2c3039', pit: '#14171e', trim: '#8d96a6', glow: '#4fb4ff', warm: '#ffc45a', seat: '#39415e', handle: '#e8433a', screen: '#0b2038', ink: '#7fe0ff', name: 'TEAM JUSTICE' },
  { wall: '#dfe5f2', lite: '#f4f7fd', dark: '#2a56d8', pit: '#16297c', trim: '#ffd23f', glow: '#7fd6ff', warm: '#ffd23f', seat: '#2a56d8', handle: '#e8433a', screen: '#0d1c52', ink: '#9ff4ff', name: 'JUSTICE TITAN' },
];
const paintOf = (c) => (typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c);
function cockpit(k, a = {}) {
  const big = a.variant === 1, c = CPAL[big ? 1 : 0], sk = skin(), lit = sk.userData.lit, root = k.grp(), still = k.grp();
  const SW = big ? 76 : 60, PX = big ? 44 : 35.5, X = Math.PI / 2, WM = { rough: 0.55, metal: 0.3 }, TM = big ? { rough: 0.28, metal: 0.35 } : { rough: 0.35, metal: 0.6 }, DM = { rough: 0.5, metal: 0.4 };
  root.add(still);
  // ---- the frame of the windscreen: roof beam, corner posts, two thin struts
  still.add(rb(k, SW * 2 + 4, 3.4, 5, c.wall, { r: 1, at: [0, 17.4, -46.5], ...WM }), rb(k, SW * 2, 0.7, 5.4, c.trim, { r: 0.2, at: [0, 15.5, -46.3], ...TM }));
  for (const s of [1, -1]) {
    still.add(rb(k, 3, 34, 3.4, c.wall, { r: 1, at: [s * PX, 1, -46.5], rot: [0, 0, s * 0.04], ...WM }), rb(k, 0.8, 30, 3.8, c.trim, { r: 0.2, at: [s * (PX - 1.4), 1, -46.3], rot: [0, 0, s * 0.04], ...TM }));
    still.add(k.cyl(0.36, 0.36, 31, c.trim, { at: [s * (big ? 16 : 12), 0.6, -46.4], seg: 6, ...TM }));
    // the side of the room: a low wall with a console, a post, a rail under the roof
    still.add(rb(k, 2.4, 21, 72, c.wall, { r: 0.6, at: [s * SW, -19.5, -11], ...WM }), rb(k, 2.4, 3, 72, c.wall, { r: 0.6, at: [s * SW, 17.5, -11], ...WM }), rb(k, 3, 34, 3.2, c.wall, { r: 1, at: [s * SW, 1, -46.5], ...WM }), rb(k, 3, 34, 3, c.wall, { r: 1, at: [s * SW, 1, -16], ...WM }));
    still.add(rb(k, SW - PX - 1, 13, 40, c.lite, { r: 1.6, at: [s * (PX + SW + 1) / 2, -21, -27], ...WM }), rb(k, SW - PX - 3, 0.6, 37, c.dark, { r: 0.2, at: [s * (PX + SW + 1) / 2, -14.3, -27], ...DM }));
    for (let i = 0; i < 5; i++) still.add(on(rb(k, 1.6, 0.5, 1.6, i % 2 ? c.warm : c.glow, { r: 0.3, at: [s * (PX + 5 + i * 3), -13.9, -42], glow: 1.6, shadow: false }), CH.TRIM));
    still.add(on(rb(k, 0.5, 0.8, 60, c.glow, { at: [s * (SW - 1.4), -8.6, -15], glow: 1.4, shadow: false }), CH.TRIM));
    // the top of a pilot's chair in each bottom corner
    still.add(rb(k, 10.5, 14, 3, c.seat, { r: 2.4, seg: 2, at: [s * 21, -17.4, -22], rot: [-0.12, 0, 0], ...WM }), rb(k, 6, 2.6, 3.6, c.trim, { r: 1.2, at: [s * 21, -12.3, -21.5], rot: [-0.12, 0, 0], ...TM }),
      rb(k, 11, 0.9, 3.4, c.pit, { r: 0.4, at: [s * 21, -14.8, -21.8], rot: [-0.12, 0, 0], ...DM }));
  }
  // roof and floor, the strip of light and the switches over the pilots' heads
  still.add(rb(k, SW * 2, 2, 72, c.wall, { at: [0, 20, -11], ...WM }), rb(k, SW * 2, 2, 72, c.dark, { at: [0, -30.5, -11], ...DM }), rb(k, 30, 1.6, 12, c.lite, { r: 0.6, at: [0, 18.4, -39], ...WM }),
    on(rb(k, 5, 0.5, 30, '#fff3d0', { at: [0, 18.9, -20], glow: 1.2, shadow: false }), CH.TRIM));
  for (let i = 0; i < 9; i++) if (i !== 4) still.add(on(rb(k, 1.3, 0.6, 1.3, i % 3 ? c.glow : c.warm, { r: 0.2, at: [-12 + i * 3, 17.5, -41], glow: 1.5, shadow: false }), CH.TRIM));
  if (big) for (const s of [1, -1]) still.add(emblem(k, 3, { at: [s * 30, 17.4, -43.8], thick: 0.5 }));

  // ---- the dashboard: a wall of instruments leaning back, its top edge just under the clear middle
  const dash = k.grp({ at: [0, -15.1, -46], rot: [-0.3217, 0, 0] });      // in here: x across, y down the face from 0, z out of it
  dash.add(rb(k, PX * 2 + 2, 14, 3, c.wall, { r: 0.8, at: [0, -7, -1.5], ...WM }), rb(k, PX * 2 + 3, 1.3, 5, c.dark, { r: 0.5, at: [0, 0.05, 0.4], ...DM }), rb(k, PX * 2, 0.5, 5.2, c.trim, { r: 0.2, at: [0, -0.75, 0.5], ...TM }),
    rb(k, 25.6, 9.2, 1, c.pit, { r: 0.8, at: [0, -5.8, 0.2], ...DM }), rb(k, 26.4, 0.6, 1.4, c.trim, { r: 0.2, at: [0, -10.7, 0.2], ...TM }));
  const LX = (i) => -35.6 + i * 3.5;
  for (let i = 0; i < 7; i++) dash.add(ring(k, 1.42, 0.3, c.trim, { at: [LX(i), -4, 0.3], seg: 14, ...TM }), rb(k, 2.2, 1.1, 0.8, i % 2 ? c.dark : c.lite, { r: 0.3, at: [LX(i), -9.7, 0.2], ...WM }));
  dash.add(rb(k, 26.5, 7.4, 0.6, c.dark, { r: 0.6, at: [-25.1, -5.2, 0], ...DM }));
  // dials and buttons to the right of the screen, and the label plate's frame over the lever
  const needles = [];
  for (const [x, y, r] of [[31.4, -6.8, 2.6], [26.2, -8.4, 1.8], [-4, -11.9, 0.01]].slice(0, 2)) {
    dash.add(k.cyl(r, r, 0.8, c.trim, { at: [x, y, 0.2], rot: [X, 0, 0], seg: 16, ...TM }), k.cyl(r * 0.8, r * 0.8, 0.3, '#f4ecd8', { at: [x, y, 0.62], rot: [X, 0, 0], seg: 16, rough: 0.5 }));
    const n = k.grp({ at: [x, y, 0.85] }, rb(k, r * 0.7, 0.3, 0.2, '#e8433a', { at: [r * 0.3, 0, 0], rough: 0.4 })); fuse(n, sk); n.userData.live = true; dash.add(n); needles.push(n);
  }
  dash.add(rb(k, 10.8, 3.1, 0.8, c.trim, { r: 0.5, at: [28.7, -1.95, 0.2], ...TM }));
  for (let i = 0; i < 4; i++) dash.add(on(rb(k, 1.5, 1, 0.7, ['#3fe07a', c.warm, c.glow, '#ff6fa8'][i], { r: 0.3, at: [25.6 + i * 2.4, -11.8, 0.3], glow: 1.5, shadow: false }), CH.TRIM));
  still.add(dash, rb(k, PX * 2 + 2, 2, 26, c.lite, { r: 0.6, at: [0, -28.2, -30], ...WM }));
  // the lever's stand, with its slotted track
  still.add(rb(k, 7.8, 10, 12.6, c.lite, { r: 1.4, at: [20, -25.8, -39.4], ...WM }), rb(k, 5.2, 0.7, 10.6, c.dark, { r: 0.3, at: [20, -20.6, -39.6], ...DM }), rb(k, 1.3, 0.5, 8.8, c.pit, { at: [20, -20.35, -39.6], rough: 0.8 }),
    rb(k, 5.6, 0.4, 0.7, c.trim, { at: [20, -20.4, -44.4], ...TM }), rb(k, 5.6, 0.4, 0.7, c.trim, { at: [20, -20.4, -34.8], ...TM }));

  // ---- the pictures: the main screen, the two side screens, the words
  const F = '700 ', face = (w, h, draw, o) => { const d = k.decal(w, h, draw, { px: 20, glow: 1.3, ...o }); d.userData.live = true; return d; };
  const mainScr = face(24.6, 8.2, (g, w, h) => {
    g.fillStyle = c.screen; g.fillRect(0, 0, w, h); g.strokeStyle = c.ink; g.globalAlpha = 0.28; g.lineWidth = 0.05;
    for (let x = 1; x < w; x += 1.2) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 1; y < h; y += 1.2) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.globalAlpha = 1; g.lineWidth = 0.12;
    for (const r of [1.2, 2.4, 3.6]) { g.beginPath(); g.arc(4.6, h / 2, r, 0, TAU); g.stroke(); }
    g.fillStyle = '#ffffff'; const rnd = k.rng(big ? 5 : 9); for (let i = 0; i < 26; i++) g.fillRect(9 + rnd() * 15, 0.5 + rnd() * 4.6, 0.12, 0.12);
    g.fillStyle = c.ink; g.font = F + '1.25px system-ui'; g.textBaseline = 'middle'; g.fillText(c.name, 9.4, 6.3);
    g.fillStyle = c.warm; g.beginPath(); g.moveTo(4.6, h / 2 - 0.7); g.lineTo(5.2, h / 2 + 0.6); g.lineTo(4, h / 2 + 0.6); g.fill();
    g.strokeStyle = c.warm; g.beginPath(); g.moveTo(10, 4.4); g.bezierCurveTo(14, 1, 18, 5, 23.6, 1.4); g.stroke();
  }, { at: [0, -5.8, 0.76] });
  const sweep = k.grp({ at: [4.6 - 12.3, -5.8, 0.82] }, on(rb(k, 3.6, 0.14, 0.06, c.ink, { at: [1.8, 0, 0], glow: 2.4, shadow: false }), CH.EYES)); fuse(sweep, sk); sweep.userData.live = true;
  const word = (w, h, text, col, bg, o) => face(w, h, (g) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = col; g.font = F + h * 0.62 + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h * 0.54, w * 0.92); }, o);
  const label = word(10, 2.3, 'HYPERSPACE', '#2a1400', c.warm, { at: [28.7, -1.95, 0.65], glow: 1.5 });
  dash.add(mainScr, sweep, label, word(13, 1.5, 'READY', c.ink, null, { at: [-25.1, -7.2, 0.35], glow: 1.2 }));
  for (const s of [1, -1]) root.add(face(SW - PX - 6, 12, (g, w, h) => {
    g.fillStyle = c.screen; g.fillRect(0, 0, w, h); const rnd = k.rng(s + 4);
    for (let i = 0; i < 9; i++) { const bh = 1 + rnd() * (h - 3); g.fillStyle = i % 3 ? c.ink : c.warm; g.fillRect(0.8 + i * (w - 1.6) / 9, h - 0.8 - bh, (w - 1.6) / 9 - 0.3, bh); }
  }, { at: [s * (PX + SW + 1) / 2, -13.95, -30], rot: [-X, 0, 0], glow: 1 }));
  // ---- the seven READY lamps and the alarm
  const lamps = [], lampM = [];
  for (let i = 0; i < 7; i++) { const m = k.mat('#3fe07a', { glow: 1, rough: 0.25, own: true }), d = k.ball(1.2, '#3fe07a', { mat: m, at: [LX(i), -4, 0.35], s: [1, 1, 0.6], seg: 12, shadow: false }); d.userData.live = true; dash.add(d); lamps.push(d); lampM.push(m); }
  const alarmM = k.mat('#ff2a1a', { glow: 1, rough: 0.25, own: true }), alarm = k.grp({ at: [0, 17.3, -43.7] });
  alarm.add(rb(k, 8, 1.9, 1, '#ff2a1a', { mat: alarmM, r: 0.7, seg: 2, shadow: false }), rb(k, 7, 0.6, 0.6, '#ff2a1a', { mat: alarmM, at: [-9.5, 0, -0.1], shadow: false }), rb(k, 7, 0.6, 0.6, '#ff2a1a', { mat: alarmM, at: [9.5, 0, -0.1], shadow: false }));
  alarmM.color.set('#6a1410'); still.add(rb(k, 9.2, 3, 0.8, c.trim, { r: 0.8, at: [0, 17.3, -44.2], ...TM }));
  root.add(alarm);
  fuse(still, sk); sk.emissive.setScalar(0.035);
  // ---- THE HYPERSPACE LEVER: a chunky handle on a stem that rides along the slot
  const lever = k.grp({ at: [20, -20.6, -37.2] }), handle = new THREE.Object3D(); handle.position.set(0, 4.3, 0);
  lever.add(rb(k, 1.5, 4.4, 1.5, c.trim, { r: 0.4, at: [0, 2, 0], ...TM }), rb(k, 3, 1, 3, c.dark, { r: 0.4, at: [0, 0.2, 0], ...DM }), k.cap(1.3, 5, c.handle, { at: [0, 4.3, 0], rot: [0, 0, X], rough: 0.35 }),
    ring(k, 1.36, 0.3, c.warm, { at: [-2.2, 4.3, 0], rot: [0, X, 0], seg: 12, rough: 0.28, metal: 0.35 }), ring(k, 1.36, 0.3, c.warm, { at: [2.2, 4.3, 0], rot: [0, X, 0], seg: 12, rough: 0.28, metal: 0.35 }),
    on(k.cyl(1.36, 1.36, 1.2, c.warm, { at: [0, 4.3, 0], rot: [0, 0, X], seg: 12, glow: 1.8, shadow: false }), CH.WEAPON));
  fuse(lever, sk); lever.add(handle); root.add(lever);
  const ticks = [0, 1, 2, 3, 4, 5].map((i) => { const m = k.mat(c.warm, { glow: 1, own: true }), b = rb(k, 0.8, 0.3, 0.7, c.warm, { mat: m, at: [17.8, -20.2, -36.6 - i * 1.25], shadow: false }); root.add(b); return m; });
  const light = k.lamp(big ? '#fff0d0' : '#cfe0ff', 0.55, 62, { at: [0, 5, -22] }), red = k.lamp('#ff3a2a', 0, 70, { at: [0, 3, -34] });
  root.add(light, red);
  const screen = new THREE.Object3D(); screen.position.set(0, -5.8, 0.8); dash.add(screen);
  let lv = 0;
  function update(s = {}, dt = 0.016) {
    const t = s.t || 0, to = clamp(s.lever || 0, 0, 1), al = clamp(s.alarm || 0, 0, 1), rd = s.ready || [];
    lv = ease(lv, to, 14, dt);
    lever.position.z = lerp(-37.2, -42, lv); lever.rotation.x = lerp(0.35, -0.35, lv);
    ticks.forEach((m, i) => { m.emissiveIntensity = lv * 5.6 > i ? 1.1 : 0.12; });
    lampM.forEach((m, i) => {
      const r = rd[i];
      if (r) { const col = r === true ? '#3fe07a' : paintOf(r); m.color.set(col); m.emissive.set(col); m.emissiveIntensity = 1.05 + 0.12 * Math.sin(t * 5 + i); } else { m.color.set('#2a3040'); m.emissive.set('#2a3040'); m.emissiveIntensity = 0.1; }
    });
    const blink = al * (0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 9), 2));
    alarmM.emissiveIntensity = 0.06 + 1.2 * blink; red.userData.lamp.strength = 0.7 * blink;
    label.material.emissiveIntensity = 0.5 * (0.8 + 0.5 * Math.sin(t * 3) * (1 - lv) + 0.6 * lv);
    sweep.rotation.z = -t * 1.6;
    needles.forEach((n, i) => { n.rotation.z = 2.4 - (0.6 + i * 0.5 + lv * 1.4) + Math.sin(t * (3 + i * 2)) * 0.06; });
    lit[CH.TRIM] = 0.85 + 0.15 * Math.sin(t * 2.1); lit[CH.WEAPON] = 0.5 + 0.5 * Math.sin(t * 4) * (1 - lv) + lv;
  }
  update({ t: 0 }, 1);
  return { root, update, parts: { lever: handle, screen, lamps, leverBase: lever } };
}
MODELS.cockpit = { size: [160, 90, 120], make: cockpit };
