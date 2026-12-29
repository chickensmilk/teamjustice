// The Phoenix Jet in 3D: the jet itself (flying and parked), and everything that stands in its rooms:
// the pilot's seat, the GPS, the seven machines that break, Boulder's snack corner, bunks, doors and the alarm.
// Each model is the solid twin of a flat picture in ../sky/art_ship.js: same parts, same colours, same frames.
import { THREE, TAU, RAD, clamp, lerp, ease } from './kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---- colours (the same as the flat pictures) ---------------------------------------------------------------------
const RED = '#e5412d', ORG = '#ff8a1c', GOLD = '#ffc531', CREAM = '#ffeccb';
const STEEL = '#93a1bf', IRON = '#4b5573', DARK = '#252a45', GLASS = '#74d2ff', NAVY = '#143049';
const GREEN = '#3fc45a', BLUE = '#3f8cff', SIGNAL = '#e8433a';
const LEAF = '#4fb548', WOOD = '#b9793f';
const SNACK = ['#ffc928', '#e8433a', '#3fc45a', '#3f8cff', '#ff8a1c', '#a05cff', '#ff6fa8', '#35c9c0'];

// ---- joining a model into very few meshes ----------------------------------------------------------------------------
// Like the kit's bake(), but every plain part keeps its colour in its corners, so that all the toy-plastic parts of a
// model become ONE mesh, all the metal parts one more and all the shiny ones one more. Parts that glow are joined by
// material; see-through parts, painted parts and parts marked userData.live are left alone.
const TOY = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
const SHINY = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.14 });
const METAL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.6 });
// Feathers: toy plastic that also shines a little in its own colour (it is a fire bird), so that their shaded sides stay warm.
const FEATHER = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 });
FEATHER.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * 0.1;'); };
const M4 = new THREE.Matrix4();
// The stage is brightly lit and bright colours go pale in it, so the joined parts are painted a little deeper than
// the flat pictures; on the screen they come out as the same colours.
const DEEP = 1, deep = (v) => (DEEP === 1 ? v : Math.pow(v, DEEP));
function flipTris(g) {
  for (const at of Object.values(g.attributes)) {
    const a = at.array, n = at.itemSize;
    for (let i = 0; i < a.length; i += n * 3) for (let j = 0; j < n; j++) { const t = a[i + n + j]; a[i + n + j] = a[i + 2 * n + j]; a[i + 2 * n + j] = t; }
  }
}
function fuse(root, toy = TOY) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), by = new Map(), gone = [];
  const walk = (o, live) => {
    live = live || o.userData.live || o.userData.lamp;
    if (o.isMesh && !live && !o.material.map && !o.material.transparent) {
      const m = o.material, shines = m.emissive.getHex() !== 0 && m.emissiveIntensity > 0;
      const to = m.vertexColors ? m : shines ? m : m.metalness > 0.65 ? METAL : m.roughness < 0.2 ? SHINY : toy;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'color') g.deleteAttribute(n);
      if (!to.vertexColors) g.deleteAttribute('color');
      else if (!g.attributes.color) {
        const n = g.attributes.position.count, c = new Float32Array(n * 3), q = m.color, r = deep(q.r), gg = deep(q.g), b = deep(q.b);
        for (let i = 0; i < n; i++) { c[i * 3] = r; c[i * 3 + 1] = gg; c[i * 3 + 2] = b; }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      }
      M4.multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(M4);
      if (M4.determinant() < 0) flipTris(g);
      const key = to.uuid + (o.castShadow ? 'c' : 'n');
      if (!by.has(key)) by.set(key, { m: to, cast: o.castShadow, gs: [] });
      by.get(key).gs.push(g); gone.push(o);
    }
    o.children.forEach((c) => walk(c, live));
  };
  walk(root, false);
  gone.forEach((o) => { if (o.children.length === 0 && o.parent) o.parent.remove(o); else o.visible = false; });
  for (const { m, cast, gs } of by.values()) {
    const g = mergeGeometries(gs); gs.forEach((q) => q.dispose());
    if (!g) continue;
    const me = new THREE.Mesh(g, m); me.castShadow = cast; me.receiveShadow = true; me.userData.fused = true;
    root.add(me);
  }
  return root;
}
/** Paint a part from one colour at the bottom to another at the top (kept when the part is joined). */
function shade(mesh, bottom, top, axis = 'y') {
  const g = mesh.geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone(), p = g.attributes.position, n = p.count;
  const a = new THREE.Color(bottom), b = new THREE.Color(top), q = new THREE.Color(), c = new Float32Array(n * 3), i0 = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) { const v = p.array[i * 3 + i0]; lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (let i = 0; i < n; i++) { q.copy(a).lerp(b, (p.array[i * 3 + i0] - lo) / (hi - lo || 1)); c[i * 3] = deep(q.r); c[i * 3 + 1] = deep(q.g); c[i * 3 + 2] = deep(q.b); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  mesh.material = mesh.material.roughness < 0.2 ? SHINY : mesh.material.metalness > 0.65 ? METAL : TOY;
  return mesh;
}

// ---- outlines --------------------------------------------------------------------------------------------------
/** The outline of a leaf / feather / flame from (bx, by) to its tip (tx, ty), as in the flat pictures (y down). */
function leafPts(bx, by, tx, ty, wid, bend = 0, o = {}) {
  const dx = tx - bx, dy = ty - by, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  const mx = (bx + tx) / 2 + nx * bend, my = (by + ty) / 2 + ny * bend, N = o.n || 12, A = [], B = [], kk = o.peak ?? 0.62, base = o.base ?? 0;
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t, px = u * u * bx + 2 * u * t * mx + t * t * tx, py = u * u * by + 2 * u * t * my + t * t * ty;
    let gx = 2 * u * (mx - bx) + 2 * t * (tx - mx), gy = 2 * u * (my - by) + 2 * t * (ty - my); const gl = Math.hypot(gx, gy) || 1; gx /= gl; gy /= gl;
    const wv = wid * Math.max(base * (1 - t) * (1 - t), Math.pow(Math.sin(Math.PI * Math.pow(t, kk)), o.pw ?? 0.85));
    A.push([px - gy * wv, py + gx * wv]); B.unshift([px + gy * wv, py - gx * wv]);
  }
  return A.concat(B);
}
/** Drop points that sit on top of their neighbour (they upset the edge rounding). */
function clean(pts) {
  const out = [];
  for (const p of pts) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.02) out.push(p); }
  while (out.length > 3 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 0.02) out.pop();
  return out;
}
/** Round the corners of an outline. */
function rounded(pts, r, n = 4) {
  const out = [], L = pts.length;
  for (let i = 0; i < L; i++) {
    const p = pts[i], a = pts[(i + L - 1) % L], b = pts[(i + 1) % L];
    const da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]), d = Math.min(r, da / 2, db / 2);
    const p0 = [p[0] + (a[0] - p[0]) / da * d, p[1] + (a[1] - p[1]) / da * d], p1 = [p[0] + (b[0] - p[0]) / db * d, p[1] + (b[1] - p[1]) / db * d];
    for (let j = 0; j <= n; j++) { const t = j / n, u = 1 - t; out.push([u * u * p0[0] + 2 * u * t * p[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * p[1] + t * t * p1[1]]); }
  }
  return out;
}
/** Points along a curve "M x y C ... " made of cubic pieces: [[x0, y0], [c1x, c1y, c2x, c2y, x, y], ...]. */
function cubics(start, segs, n = 8) {
  const out = [start]; let [x0, y0] = start;
  for (const [a, b, c, d, x, y] of segs) {
    for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * u * x0 + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * x, u * u * u * y0 + 3 * u * u * t * b + 3 * u * t * t * d + t * t * t * y]); }
    x0 = x; y0 = y;
  }
  return out;
}
/** A round bar that changes its thickness along a bent line: pts [[x, y, r], ...] in the x-y plane; sz: how wide it is in z. */
function horn(k, pts, color, o = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal');
  const M = o.n || 14, N = o.seg || 16, sz = o.sz ?? 1, pos = [], idx = [];
  for (let i = 0; i <= M; i++) {
    const c = curve.getPoint(i / M), t = curve.getTangent(i / M), l = Math.hypot(t.x, t.y) || 1, nx = -t.y / l, ny = t.x / l, r = Math.max(0.02, c.z);
    for (let j = 0; j <= N; j++) { const a = (j / N) * TAU; pos.push(c.x + nx * r * Math.cos(a), c.y + ny * r * Math.cos(a), r * sz * Math.sin(a)); }
  }
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const me = new THREE.Mesh(g, k.mat(color, o)); me.castShadow = me.receiveShadow = true;
  return k.place(me, o);
}

// ==================================================================================================================
// THE PHOENIX JET
// It is built in the space of its big picture: 208 wide, the wheels standing on the ground. P() turns a point of the
// drawing (x right, y down) into the model's own (x right from the middle, y up from the ground).
// ==================================================================================================================
const AX = 46;                                  // the height of the body's long axis in the drawing
const P = (X, Y) => [X - 104, 88 - Y];
const HULL = [[50, 0], [52, 1.7], [56, 3.7], [62, 5.6], [68.8, 7.2], [76, 8.7], [85, 10.2], [93.5, 11.7], [105, 13.3], [119, 14.4], [135, 15.2], [150, 15.6], [160, 15.3], [170, 14.2], [180, 12], [186, 9.4], [190, 6.6], [192.5, 3.9], [193.7, 1.9], [194.2, 0]];
/** How thick the body is at X (its radius), smoothly through the table above. */
function hullR(X) {
  const H = HULL, n = H.length;
  if (X <= H[0][0] || X >= H[n - 1][0]) return 0;
  let i = 0; while (X > H[i + 1][0]) i++;
  const sl = (j) => (H[j + 1][1] - H[j][1]) / (H[j + 1][0] - H[j][0]);
  const m0 = i === 0 ? sl(0) : (sl(i - 1) + sl(i)) / 2, m1 = i === n - 2 ? sl(i) : (sl(i) + sl(i + 1)) / 2;
  const h = H[i + 1][0] - H[i][0], t = (X - H[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return Math.max(0, (2 * t3 - 3 * t2 + 1) * H[i][1] + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * H[i + 1][1] + (t3 - t2) * h * m1);
}
const hullSlope = (X) => (hullR(X + 0.5) - hullR(X - 0.5));
/** How far the skin of the body is from its middle plane at a point of the drawing. */
const hullZ = (X, Y) => Math.sqrt(Math.max(0.6, hullR(X) ** 2 - (Y - AX) ** 2));

// The paint of the body: red back, cream belly under a golden line, a golden mask round the head.
let HULLTEX = null;
function hullTexture() {
  if (HULLTEX) return HULLTEX;
  const W = 512, H = 512, data = new Uint8Array(W * H * 4);
  const C = new THREE.Color();
  const hex = (s) => { C.set(s); C.setRGB(deep(C.r), deep(C.g), deep(C.b)); const h = C.getHex(THREE.SRGBColorSpace); return [h >> 16, (h >> 8) & 255, h & 255]; };
  const cRed = hex(RED), cRedHi = hex('#f0563a'), cCream = hex(CREAM), cCream2 = hex('#f3cf9c'), cGold = hex(GOLD), cGoldHi = hex('#ffe58a'), cMask0 = hex('#ff9a22');
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const sm = (v) => clamp(v, 0, 1);
  // the back edge of the mask: X for every Y between 28 and 53
  const maskX = (Y) => {
    if (Y < 28) return 152; if (Y > 53) return 999;
    let a = 0, b = 1;
    for (let i = 0; i < 18; i++) { const t = (a + b) / 2, u = 1 - t, y = u * u * u * 28 + 3 * u * u * t * 40 + 3 * u * t * t * 49 + t * t * t * 53; if (y < Y) a = t; else b = t; }
    const t = (a + b) / 2, u = 1 - t; return u * u * u * 152 + 3 * u * u * t * 158 + 3 * u * t * t * 166 + t * t * t * 180;
  };
  const MX = []; for (let i = 0; i <= 256; i++) MX.push(maskX(28 + (i / 256) * 25));
  for (let py = 0; py < H; py++) {
    const X = 50 + ((py + 0.5) / H) * 144.2, r = hullR(X), t = (X - 46) / 150, u = 1 - t;
    const sY = u * u * u * 49 + 3 * u * u * t * 55 + 3 * u * t * t * 54 + t * t * t * 49.5;
    for (let px = 0; px < W; px++) {
      const th = ((px + 0.5) / W) * TAU, Y = AX - r * Math.cos(th);
      let c = mixc(cRed, cRedHi, sm(1 - Math.abs(Y - 35) / 5) * 0.55);
      const mi = clamp((Y - 28) / 25, 0, 1) * 256, mx = Y > 53.4 ? 999 : MX[Math.round(mi)];
      const inMask = sm((X - mx) / 0.5 + 0.5);
      const belly = sm((Y - (sY + 1.1)) / 0.3 + 0.5), line = sm((Y - (sY - 1.1)) / 0.3 + 0.5);
      c = mixc(c, mixc(cGold, cGoldHi, sm(1 - Math.abs(Y - (sY - 0.6)) / 0.5) * 0.7), line);
      c = mixc(c, mixc(cCream, cCream2, sm((Y - sY - 2) / 9)), belly);
      if (inMask > 0) c = mixc(c, mixc(cMask0, cGold, sm(((X - 150) * 46 + (Y - 30) * 22) / (46 * 46 + 22 * 22))), inMask);
      const i = (py * W + px) * 4; data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
    }
  }
  const tx = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tx.colorSpace = THREE.SRGBColorSpace; tx.magFilter = THREE.LinearFilter; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.generateMipmaps = true; tx.anisotropy = 4;
  tx.wrapS = THREE.RepeatWrapping; tx.needsUpdate = true;
  return (HULLTEX = tx);
}
let HULLMAT = null, HULLGEO = null;
function hull() {
  if (!HULLGEO) {
    const M = 46, N = 32, pos = [], uv = [], idx = [];
    for (let i = 0; i <= M; i++) {
      const s = i / M, X = 50 + 144.2 * (s - 0.55 * Math.sin(TAU * s) / TAU), r = hullR(X);
      for (let j = 0; j <= N; j++) { const th = (j / N) * TAU; pos.push(X - 104, 88 - AX + r * Math.cos(th), r * Math.sin(th)); uv.push(j / N, (X - 50) / 144.2); }
    }
    for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = HULLGEO = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // (the seam: the first and the last corner of every ring are in the same place, so give them the same normal)
    const nm = g.attributes.normal;
    for (let i = 0; i <= M; i++) { const a = i * (N + 1), b = a + N, x = nm.getX(a) + nm.getX(b), y = nm.getY(a) + nm.getY(b), z = nm.getZ(a) + nm.getZ(b), l = Math.hypot(x, y, z) || 1; nm.setXYZ(a, x / l, y / l, z / l); nm.setXYZ(b, x / l, y / l, z / l); }
    HULLMAT = new THREE.MeshStandardMaterial({ map: hullTexture(), roughness: 0.36, metalness: 0.08 });
  }
  const me = new THREE.Mesh(HULLGEO, HULLMAT); me.castShadow = me.receiveShadow = true; me.userData.keep = true;
  return me;
}

/** A feather as a solid slab, from a root to a tip given in the drawing's own numbers; T turns them into model x, y. */
function plume(k, T, bx, by, tx, ty, wid, bend, col, depth, o = {}) {
  const pts = clean(leafPts(bx, by, tx, ty, wid, bend, o).map(T));
  return k.slab(pts, depth, col, { bevel: Math.min(0.5, depth * 0.38), rough: 0.42, ...o });
}
/** The light rib down the middle of a feather. */
function quill(k, T, bx, by, tx, ty, bend, w, col, depth) {
  const dx = tx - bx, dy = ty - by;
  return plume(k, T, bx + dx * 0.1, by + dy * 0.1, bx + dx * 0.9, by + dy * 0.9, w, bend * 0.8, col, depth, { peak: 0.5, pw: 0.5, n: 8, bevel: 0.2 });
}

/** One wing, flat in its own x-y plane with its shoulder at 0,0 (as the drawing shows it); returns { g, tips }. */
function wingOf(k, live) {
  const g = k.grp(), still = k.grp(), tips = [];
  const T = ([x, y]) => [x, -y];
  const cols = [RED, '#ee5329', '#f76b25', ORG, '#ffa726', GOLD];
  for (let i = 5; i >= 0; i--) { // the long feathers, swept back
    const t = 0.1 + i * 0.165, bx = -50 * t, by = -26 * t, a = (8 + i * 4.6) * RAD, len = 41 - i * 3.6, z = (2.5 - i) * 0.28;
    const Tb = ([x, y]) => [x - bx, -(y - by)];
    const f = k.grp({ at: [bx, -by, z] },
      plume(k, Tb, bx, by, bx - Math.cos(a) * len, by - Math.sin(a) * len, 7.6 - i * 0.5, -2.6, cols[i], 1.5, { peak: 0.7 }),
      quill(k, Tb, bx, by, bx - Math.cos(a) * len, by - Math.sin(a) * len, -2.6, 0.55, k.lighten(cols[i], 0.38), 2.3));
    if (i >= 3 && live) { fuse(f, FEATHER); f.userData.live = true; f.userData.ph = i * 1.3; tips.push(f); g.add(f); } else still.add(f);
  }
  for (const side of [1, -1]) for (let i = 4; i >= 0; i--) { // short golden feathers over their roots, on both faces
    const t = 0.16 + i * 0.18, bx = -50 * t, by = -26 * t, a = (14 + i * 4) * RAD, len = 17 - i * 1.2;
    still.add(plume(k, T, bx, by, bx - Math.cos(a) * len, by - Math.sin(a) * len, 4.4 - i * 0.25, -1.2, i % 2 ? '#ffd75e' : GOLD, 1, { peak: 0.7, at: [0, 0, side * 1.25], rough: 0.36 }));
  }
  // the golden arm the feathers grow from
  const L = Math.hypot(50, 26);
  still.add(k.cyl(1.7, 3.4, L, GOLD, { at: [-25, 13, 0], rot: [0, 0, Math.atan2(26, -50) - Math.PI / 2], rough: 0.3, metal: 0.25, seg: 14 }), k.ball(1.7, GOLD, { at: [-50, 26, 0], rough: 0.3, metal: 0.25, seg: 12 }));
  fuse(still, FEATHER); g.add(still);
  return { g, tips };
}

/**
 * The jet, in the space of its big picture. o.big: the parked one (five portholes, a door).
 * Returns { all, still (everything that never moves: join it when the model is finished), wings, plumes, crest }.
 */
function phoenix(k, o = {}) {
  const big = !!o.big, all = k.grp(), still = k.grp();
  all.add(still);
  const yc = 88 - AX;

  // ---- the tail: long flame feathers that wave
  const plumes = [];
  const tailPlume = (bx, by, tx, ty, bend, col, yaw = 0, len = 1) => {
    const Tb = ([x, y]) => [x - bx, -(y - by)], ex = bx + (tx - bx) * len, ey = by + (ty - by) * len;
    const g = k.grp({ at: [...P(bx, by), 0], rot: [0, yaw, 0] },
      plume(k, Tb, bx, by, ex, ey, 6.6, bend, col, 2.2, { peak: 0.55 }),
      plume(k, Tb, bx, by, bx + (ex - bx) * 0.86, by + (ey - by) * 0.86, 4, bend * 0.86, ORG, 3.2, { peak: 0.55 }),
      plume(k, Tb, bx, by, bx + (ex - bx) * 0.7, by + (ey - by) * 0.7, 1.9, bend * 0.7, GOLD, 4.2, { peak: 0.55 }));
    fuse(g, FEATHER); g.userData.live = !big; plumes.push(g); all.add(g);
  };
  tailPlume(58, 42, 9, 22, 7, RED); tailPlume(56, 45.5, 1.5, 38, 0, '#ea4a2c'); tailPlume(58, 49, 8, 55, -7, RED);
  tailPlume(58, 44, 12, 31, 3, '#ea4a2c', 0.5, 0.84); tailPlume(58, 44, 12, 31, 3, '#ea4a2c', -0.5, 0.84);
  tailPlume(58, 48, 10, 47, -3, RED, 0.36, 0.8); tailPlume(58, 48, 10, 47, -3, RED, -0.36, 0.8);

  // ---- the tail fin with the Team Justice badge on both sides
  still.add(k.slab(rounded([[62, 42], [51, 19], [61, 16.5], [90, 38], [88, 42]].map(([x, y]) => P(x, y)).reverse(), 2.2, 3), 2.8, RED, { bevel: 0.7, rough: 0.4 }));
  { const [x0, y0] = P(53.5, 20.5), [x1, y1] = P(62, 39), L = Math.hypot(x1 - x0, y1 - y0);
    still.add(k.cap(1, L - 2, GOLD, { at: [(x0 + x1) / 2, (y0 + y1) / 2, 0], rot: [0, 0, Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2], s: [1, 1, 1.75], rough: 0.3, metal: 0.25 })); }
  { const r = big ? 5.6 : 5.2, [bx, by] = P(68.5, 29.5);
    still.add(k.cyl(r, r, 3.8, '#ffd23f', { at: [bx, by, 0], rot: [Math.PI / 2, 0, 0], rough: 0.3, metal: 0.25, seg: 24 }), k.cyl(r * 0.78, r * 0.78, 4.4, '#1b2a8a', { at: [bx, by, 0], rot: [Math.PI / 2, 0, 0], rough: 0.3, seg: 24 }));
    for (const s of [1, -1]) { // the check mark (turned round on the far side, so that it reads from there too)
      const bar = (ax, ay, cx, cy, col) => { const L = Math.hypot(cx - ax, cy - ay) * r; still.add(k.box(L + r * 0.24, r * 0.24, 0.7, col, { r: 0.3, at: [bx + s * ((ax + cx) / 2) * r, by - ((ay + cy) / 2) * r, s * 2.3], rot: [0, 0, s * Math.atan2(-(cy - ay), cx - ax)], rough: 0.35 })); };
      bar(-0.42, 0.02, -0.12, 0.36, '#ffd23f'); bar(-0.12, 0.36, 0.46, -0.38, '#ffffff');
    } }

  // ---- two engines under the belly
  const engines = [];
  for (const s of [1, -1]) {
    const z = s * 6.6, y = 88 - 61.2;
    still.add(k.cyl(4.6, 5.6, 26, ORG, { at: [87 - 104, y, z], rot: [0, 0, -Math.PI / 2], rough: 0.38, seg: 18 }),
      k.cyl(5.9, 5.9, 8, IRON, { at: [70.5 - 104, y, z], rot: [0, 0, -Math.PI / 2], rough: 0.34, metal: 0.6, seg: 18 }),
      k.torus(5.3, 0.9, STEEL, { at: [66.6 - 104, y, z], rot: [0, Math.PI / 2, 0], rough: 0.3, metal: 0.7 }),
      k.cyl(4.7, 4.7, 0.6, '#1a1c30', { at: [67.4 - 104, y, z], rot: [0, 0, -Math.PI / 2], rough: 0.8, seg: 18 }),
      k.ball(4.5, GOLD, { at: [100 - 104, y, z], s: [1.75, 1, 1], rough: 0.3, metal: 0.25, seg: 16 }));
    engines.push([67 - 104, y, z]);
  }

  // ---- the body, and what is on its two sides
  all.add(hull());
  const side = k.grp();
  const ports = big ? [80, 91, 102, 113, 152] : [86, 99, 112, 152], pr = big ? 2.7 : 3;
  for (const X of ports) {
    const Y = 46.3 + (X - 118) * 0.012, z = hullZ(X, Y) - 0.25, by = Math.atan(-hullSlope(X));
    side.add(k.torus(pr + 0.35, 0.8, GOLD, { at: [X - 104, 88 - Y, z], rot: [0, by, 0], rough: 0.3, metal: 0.25 }),
      k.ball(pr, GLASS, { at: [X - 104, 88 - Y, z - 0.1], rot: [0, by, 0], s: [1, 1, 0.34], rough: 0.1, glow: 0.45, seg: 14 }));
  }
  // the cockpit window: the phoenix's eye
  { const eye = cubics([159, 44.5], [[160, 36.5, 174, 33.5, 185, 39.5], [181, 45.5, 168, 48, 159, 44.5]], 9).slice(0, -1);
    const hug = (m, off) => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, hullZ(p.getX(i) + 104, 88 - p.getY(i)) + off + p.getZ(i)); m.geometry.computeVertexNormals(); return m; };
    const grow = (pts, sx, sy) => pts.map(([x, y]) => [172 + (x - 172) * sx, 41 + (y - 41) * sy]);
    const lid = big ? 1.1 : 1.16;
    side.add(hug(k.slab(grow(eye, lid, lid + 0.14).map(([x, y]) => P(x, y)).reverse(), 1.6, '#5a1d0a', { bevel: 0.6, rough: 0.5 }), 0));
    side.add(hug(shade(k.slab(eye.map(([x, y]) => P(x, y)).reverse(), 1.5, GLASS, { bevel: 0.6, rough: 0.1 }), '#2f7fd0', '#d6f4ff'), 1.0));
    const [px, py] = P(174.5, 41), pz = hullZ(174.5, 41);
    side.add(k.ball(4.7, '#17325e', { at: [px, py, pz + 1.55], s: [1, 1.04, 0.3], rot: [0, 0.2, 0], rough: 0.12 }), k.ball(1.5, '#ffffff', { at: [px - 1.7, py + 1.8, pz + 2.6], s: [1, 1, 0.5], rough: 0.2, glow: 0.5, seg: 12 }));
  }
  // the golden shoulders the wings grow from
  side.add(k.ball(5, GOLD, { at: [140 - 104, 88 - 41, hullZ(140, 41) - 0.6], s: [1.5, 1, 0.8], rot: [0, 0, 0.5], rough: 0.3, metal: 0.25 }));
  still.add(side);
  const far = side.clone(); far.scale.z = -1; still.add(far);

  // ---- the head: beak and crest
  still.add(horn(k, [[183, 44, 7], [187, 44.15, 6.7], [193, 44.4, 6.1], [199, 45.3, 4.7], [203, 47.1, 2.9], [205.6, 49, 1.3], [206.6, 50.6, 0.15]].map(([x, y, r]) => [...P(x, y), r]), '#ffd23f', { sz: 1.12, rough: 0.3, n: 18 }));
  still.add(horn(k, [[180, 53.6, 4], [186, 53.1, 3.6], [192, 52.5, 2.4], [196, 52, 1.4], [199, 51.1, 0.15]].map(([x, y, r]) => [...P(x, y), r]), '#f2a01c', { sz: 1.5, rough: 0.34, n: 12 }));
  const crest = k.grp({ at: [...P(168, 33), 0] });
  [[164, 32.5, 147, 22, GOLD, -1.5], [168, 32, 152, 18.5, ORG, 0], [172, 32.4, 159, 17.5, RED, 1.5]].forEach(([bx, by, tx, ty, col, z]) => {
    const Tb = ([x, y]) => [x - 168, -(y - 33)];
    crest.add(plume(k, Tb, bx, by + 1.5, tx, ty, 2.9, 2.2, col, 1.8, { peak: 0.6, at: [0, 0, z] }));
  });
  fuse(crest, FEATHER); crest.userData.live = !big; all.add(crest);

  // ---- the wings: the near one comes towards us, the far one goes away
  const wings = [];
  for (const s of [1, -1]) {
    const w = wingOf(k, !big), mount = k.grp({ at: [138 - 104, 88 - 40, s * 12.8] });
    mount.scale.set(1.2, 1.2, s * 1.2); mount.add(w.g); mount.userData.live = !big;
    all.add(mount); wings.push(w);
  }
  return { all, still, wings, plumes, crest, engines, yc };
}

/** A flame with a round belly and a pointed tip, one unit long along -x from 0, half a unit... its width is 1 at the fattest. */
function flameGeo() {
  const pr = [[0, 0]];
  for (let i = 0; i <= 14; i++) { const t = i / 14; pr.push([Math.max(0.9 * (1 - t) * (1 - t), Math.pow(Math.sin(Math.PI * Math.sqrt(t)), 0.7)) || 0, t]); }
  pr[pr.length - 1][0] = 0;
  const g = new THREE.LatheGeometry(pr.map((p) => new THREE.Vector2(p[0], p[1])), 18);
  g.rotateZ(Math.PI / 2);
  return g;
}
let FLAME = null;

export const MODELS = {
  // ---------------------------------------------------------------- the jet in flight
  jet: {
    turn: 'none', z: 0,
    make(k) {
      const S = 0.442, J = phoenix(k), root = k.grp(), roll = k.grp({ at: [0, -2.5 + S * J.yc, 0] });
      J.all.position.y = -J.yc; const body = k.grp({ s: S }, J.all);
      roll.add(body); root.add(roll);
      fuse(J.still);
      // the fire of the two engines: three flames in each other, and the light they throw
      FLAME = FLAME || flameGeo();
      const fires = [];
      const mats = [k.mat('#000000', { glowColor: '#ff5a00', glow: 0.55, opacity: 0.8, own: true }), k.mat('#000000', { glowColor: '#ffb400', glow: 0.62, opacity: 0.92, own: true }), k.mat('#fff0b0', { glow: 2.4, own: true })];
      for (const [x, y, z] of J.engines) {
        const f = k.grp({ at: [x + 1, y, z] });
        [[5.4, 1], [3.6, 0.76], [1.9, 0.5]].forEach(([w, l], i) => { const m = new THREE.Mesh(FLAME, mats[i]); m.scale.set(l, w, w); m.renderOrder = 3 - i; m.userData.w = w; m.userData.l = l; f.add(m); });
        J.all.add(f); fires.push(f);
        J.all.add(k.cyl(4.5, 4.5, 0.5, '#ffb24a', { at: [x + 0.2, y, z], rot: [0, 0, -Math.PI / 2], glow: 2.2, seg: 18 }));
      }
      const lamp = k.lamp('#ff9a3c', 0.9, 70, { at: [J.engines[0][0] - 14, J.engines[0][1], 0] });
      J.all.add(lamp);
      // sparks that drift away behind the fire bird
      const NE = 9, embers = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), k.mat('#ffd35a', { glow: 2.2, own: true }), NE), EM = new THREE.Matrix4(), EQ = new THREE.Quaternion(), EV = new THREE.Vector3(), ES = new THREE.Vector3(), EE = new THREE.Euler();
      embers.castShadow = false; embers.receiveShadow = false; embers.frustumCulled = false; J.all.add(embers);
      let bank = 0, flap = 0;
      const wm = J.wings.map((w) => w.g);
      function update(s, dt) {
        const t = s.t || 0, v = clamp((s.vy || 0) / 190, -1, 1);
        bank = ease(bank, v * 0.55, 5, dt);
        roll.rotation.x = bank + 0.07 + Math.sin(t * 1.7) * 0.045;
        roll.rotation.z = Math.sin(t * 1.1 + 1) * 0.012;
        roll.position.z = Math.sin(t * 1.3) * 0.5;
        // the wings beat a little (more when it climbs or dives), the feathers at their tips flutter
        flap = ease(flap, 0.05 + Math.abs(v) * 0.06, 4, dt);
        const beat = Math.sin(t * 5.4);
        wm.forEach((g) => { g.rotation.x = WING + beat * flap; });
        for (const w of J.wings) for (const f of w.tips) f.rotation.z = Math.sin(t * 9 + f.userData.ph) * 0.035 - beat * flap * 0.5;
        J.plumes.forEach((p, i) => { p.rotation.z = Math.sin(t * 6.2 + i * 1.9) * 0.055 - bank * 0.12; p.rotation.x = Math.sin(t * 4.1 + i) * 0.05; });
        J.crest.rotation.z = Math.sin(t * 7.3) * 0.05 - 0.02;
        // the fire stretches and flickers
        const push = 1 + Math.abs(v) * 0.22;
        fires.forEach((f, i) => {
          const fl = 1 + 0.1 * Math.sin(t * 31 + i * 2) + 0.07 * Math.sin(t * 47 + i), wob = 1 + 0.06 * Math.sin(t * 39 + i * 3);
          f.children.forEach((m, j) => { const l = 42 * m.userData.l * push * (j === 0 ? fl : j === 1 ? 2 - fl : fl); m.scale.set(l, m.userData.w * wob, m.userData.w * wob); });
          f.rotation.z = Math.sin(t * 23 + i) * 0.02 + bank * 0.08;
        });
        for (let i = 0; i < NE; i++) {
          const p = (t * (0.55 + (i % 3) * 0.13) + i * 0.37) % 1, sc = (i % 2 ? 1.5 : 1.05) * Math.sin(Math.PI * Math.min(1, p * 1.15)) * (0.75 + 0.25 * Math.sin(t * 17 + i * 2.4));
          EV.set(-52 - p * 62, J.yc + ((i * 7) % 5 - 2) * 5.5 - 6 + Math.sin(p * 5 + i) * 4 + p * 7, ((i * 5) % 7 - 3) * 3.4);
          EE.set(t * 3 + i, t * 2.2, i); EQ.setFromEuler(EE); ES.setScalar(Math.max(0.001, sc));
          embers.setMatrixAt(i, EM.compose(EV, EQ, ES));
        }
        embers.instanceMatrix.needsUpdate = true;
        lamp.userData.lamp.strength = 0.9 * (0.86 + 0.14 * Math.sin(t * 31) + 0.08 * Math.sin(t * 13.7));
      }
      update({ t: 0, vy: 0 }, 1);
      return { root, update };
    },
  },
};
const WING = 0.42; // how far the wings lean out from straight up (radians)

// ---------------------------------------------------------------- the jet parked on the ground
MODELS.jetbig = {
  turn: 'mirror', z: -41.5,
  make(k) {
    const J = phoenix(k, { big: true }), root = J.all, st = J.still;
    J.wings.forEach((w) => { w.g.rotation.x = WING + 0.05; });
    // wheels: two under the engines, one under the head
    const wheel = (x, z, r, top) => {
      const y = r + 0.2;
      st.add(k.torus(r - 1.75, 1.75, '#2a2d44', { at: [x, y, z], rough: 0.7 }), k.cyl(r - 2, r - 2, 3, '#2a2d44', { at: [x, y, z], rot: [Math.PI / 2, 0, 0], rough: 0.7, seg: 16 }),
        k.cyl(r * 0.5, r * 0.5, 3.9, GOLD, { at: [x, y, z], rot: [Math.PI / 2, 0, 0], rough: 0.3, metal: 0.25, seg: 16 }), k.cyl(r * 0.17, r * 0.17, 4.5, IRON, { at: [x, y, z], rot: [Math.PI / 2, 0, 0], rough: 0.35, metal: 0.6, seg: 10 }));
      return y;
    };
    const leg = (x, z, top, y) => {
      st.add(k.cyl(1.3, 1.6, top - y, STEEL, { at: [x, (top + y) / 2, z], rough: 0.3, metal: 0.7, seg: 12 }), k.cyl(2.1, 2.1, 3, IRON, { at: [x, top - 1.2, z], rough: 0.35, metal: 0.6, seg: 12 }),
        k.cyl(0.8, 0.8, 7.6, IRON, { at: [x - 2.8, y + 8.5, z], rot: [0, 0, -0.64], rough: 0.35, metal: 0.6, seg: 8 }));
    };
    for (const z of [6.6, -6.6]) { const y = wheel(86 - 104, z, 6.2); leg(86 - 104, z, 23, y); }
    { const x = 170 - 104, y = wheel(x, 2.6, 5.2); wheel(x, -2.6, 5.2); leg(x, 0, 30, y); st.add(k.cyl(0.9, 0.9, 6, IRON, { at: [x, y, 0], rot: [Math.PI / 2, 0, 0], rough: 0.35, metal: 0.6, seg: 8 })); }
    // the way in: a lit doorway in the near side, and steps that come down towards us to the ground
    const DX = 26, ZD = 18, SILL = 27.5, TOP = 46.5, DW = 18.5, DH = TOP - SILL, door = k.grp({ at: [DX, 0, 0] });
    door.add(k.box(DW, DH + 3, 9, GOLD, { r: 2.2, at: [0, SILL + DH / 2 + 0.3, ZD - 7], rough: 0.32, metal: 0.25 }));
    for (const sx of [1, -1]) door.add(k.box(2, DH + 1, 3, CREAM, { r: 0.8, at: [sx * (DW / 2 - 1.6), SILL + DH / 2 + 0.2, ZD - 1], rough: 0.5 }));
    door.add(k.box(DW - 1.2, 2, 3, CREAM, { r: 0.8, at: [0, TOP - 0.4, ZD - 1], rough: 0.5 }));
    door.add(shade(k.box(DW - 4, DH - 1, 1, '#ffd98a', { at: [0, SILL + DH / 2 - 0.4, ZD - 2.1], rough: 0.7 }), '#ffcf7a', '#2a1008'));
    door.add(k.box(DW - 5, 5.5, 0.4, '#ffe6a8', { r: 0.6, at: [0, SILL + 3.2, ZD - 1.5], glow: 0.55 })); // (the light inside shines out at the bottom)
    door.add(k.box(DW + 0.5, 1.6, 5, STEEL, { r: 0.6, at: [0, SILL - 0.5, ZD + 0.9], rough: 0.3, metal: 0.7 }));
    const N = 9, RUN = 17.6, rise = SILL / N, run = RUN / N, len = Math.hypot(SILL, RUN), ang = Math.atan2(SILL, RUN);
    for (let i = 0; i < N; i++) door.add(k.box(13, 1.3, run + 1.4, '#f1d7a6', { r: 0.4, at: [0, SILL - (i + 1) * rise + 0.6, ZD + 2.2 + (i + 0.5) * run], rough: 0.55 }), k.box(13, 0.7, 0.5, '#c79a5e', { at: [0, SILL - (i + 1) * rise + 0.5, ZD + 2.2 + (i + 1) * run + 0.55], rough: 0.6 }));
    for (const sx of [1, -1]) {
      door.add(k.box(1.7, 3.4, len - 2.4, ORG, { r: 0.7, at: [sx * 7.3, SILL / 2 + 0.6, ZD + 2 + RUN / 2], rot: [ang, 0, 0], rough: 0.4 }));
      door.add(k.cyl(0.6, 0.6, len - 1, STEEL, { at: [sx * 7.3, SILL / 2 + 8.4, ZD + 2.4 + RUN / 2], rot: [ang - Math.PI / 2, 0, 0], rough: 0.3, metal: 0.7, seg: 8 }));
      for (const f of [0.14, 0.5, 0.86]) door.add(k.cyl(0.5, 0.5, 9, STEEL, { at: [sx * 7.3, SILL * (1 - f) + 4, ZD + 2.4 + RUN * f], rough: 0.3, metal: 0.7, seg: 8 }));
    }
    door.add(k.box(17.5, 0.8, 5, IRON, { r: 0.3, at: [0, 0.4, ZD + 2.4 + RUN + 1.2], rough: 0.5, metal: 0.6 }));
    st.add(door);
    root.add(k.lamp('#ffd9a0', 0.45, 55, { at: [DX, SILL + 4, ZD + 14] }));
    fuse(root);
    return { root };
  },
};

// ==================================================================================================================
// THE MACHINES IN THE HEROES' ROOMS
// One family: each stands on the same dark floor plate with a stripe in its hero's colour, has the same little
// status lamp (green: fine, red: broken) and the same red beacon that flashes when it breaks.
// Frame 0 of the picture is the working machine, frame 1 the broken one; both are built, one is shown.
// A machine's picture is 44 x 40: mp() turns a point of the drawing into the model's x, y.
// ==================================================================================================================
const mp = (X, Y, z = 0) => [X - 22, 40 - Y, z];
let OCTA = null, DOT = null, FIRE = null;
/** A handful of little things that fly about (sparks, drops, smoke): one mesh. put(i, x, y, z, size) every frame, then done(). */
function specks(k, n, color, o = {}) {
  OCTA = OCTA || new THREE.OctahedronGeometry(1, 0); DOT = DOT || new THREE.SphereGeometry(1, 8, 6);
  const mesh = new THREE.InstancedMesh(o.round ? DOT : OCTA, k.mat(color, o), n), M = new THREE.Matrix4();
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false; mesh.userData.live = true;
  const put = (i, x, y, z, s) => { s = Math.max(0.0001, s); M.makeScale(s, s * (o.tall || 1), s).setPosition(x, y, z); mesh.setMatrixAt(i, M); };
  for (let i = 0; i < n; i++) put(i, 0, 1, 0, 0);
  return { mesh, n, put, done() { mesh.instanceMatrix.needsUpdate = true; } };
}
/** A little fire: three flames in each other, standing up at x, y, z. Returns the group; flick(g, t, i) makes it dance. */
function fire(k, x, y, z, w, h) {
  FLAME = FLAME || flameGeo();
  FIRE = FIRE || [k.mat('#000000', { glowColor: '#ff5a08', glow: 0.46 }), k.mat('#000000', { glowColor: '#ffb81e', glow: 0.5 }), k.mat('#fff6c8', { glow: 1.3 })];
  const g = k.grp({ at: [x, y, z], rot: [0, 0, -Math.PI / 2] });
  [[1, 1, 0], [0.64, 0.76, 0.3], [0.32, 0.5, 0.6]].forEach(([ws, ls, dz], i) => { const m = new THREE.Mesh(FLAME, FIRE[i]); m.scale.set(h * ls, w * ws, w * ws * (0.15 + i * 0.05)); m.position.z = dz; m.userData.l = h * ls; m.userData.w = w * ws; g.add(m); });
  g.userData.live = true;
  return g;
}
function flick(g, t, i, power = 1) {
  const a = 1 + 0.13 * Math.sin(t * 17 + i * 2.1) + 0.08 * Math.sin(t * 29 + i * 1.3), b = 1 + 0.08 * Math.sin(t * 23 + i);
  g.children.forEach((m, j) => { m.scale.x = m.userData.l * (j === 1 ? 2 - a : a) * power; m.scale.y = m.userData.w * b * power; });
  g.rotation.z = -Math.PI / 2 + Math.sin(t * 9 + i * 2) * 0.07;
}
/** A round dial with a needle, facing the camera. Returns { g, needle }; turn the needle with needle.rotation.z. */
function dial(k, r, o = {}) {
  const g = k.grp(), needle = k.grp({ at: [0, 0, 1.25] }, k.box(r * 0.62, Math.max(0.4, r * 0.16), 0.3, o.needle || SIGNAL, { at: [r * 0.3, 0, 0], rough: 0.4 }));
  needle.userData.live = true;
  g.add(k.cyl(r, r, 1.6, o.rim || STEEL, { rot: [Math.PI / 2, 0, 0], rough: 0.3, metal: 0.7, seg: 20 }), k.cyl(r * 0.76, r * 0.76, 0.5, o.face || CREAM, { rot: [Math.PI / 2, 0, 0], at: [0, 0, 0.75], rough: 0.5, seg: 20 }),
    k.torus(r * 0.52, r * 0.1, o.arc || ORG, { arc: Math.PI * 0.45, rot: [0, 0, -Math.PI * 0.1], at: [0, 0, 1.02], rough: 0.5 }), k.ball(r * 0.18, DARK, { at: [0, 0, 1.3], seg: 10 }), needle);
  return { g, needle };
}
/** A row of points along a wavy line, for cables and vines: a tube through [x, y, z] points of the drawing. */
const hose = (k, pts, r, col, o = {}) => k.tube(pts.map(([X, Y, z]) => mp(X, Y, z || 0)), r, col, { rough: 0.45, seg: pts.length * 7, ...o });

function machine(k, a, hero, build) {
  const root = k.grp(), body = k.grp(), still = k.grp(), ok = k.grp(), bad = k.grp();
  root.add(body); body.add(still, ok, bad);
  still.add(k.box(42, 1.2, 21, '#3a4260', { r: 0.5, at: [0, 0.6, 0], rough: 0.5, metal: 0.5 }), k.box(36, 0.5, 0.7, hero, { r: 0.2, at: [0, 0.8, 10.35], rough: 0.4 }));
  const lampM = k.mat(GREEN, { glow: 1, rough: 0.2, own: true }), beaconM = k.mat('#ff2a1a', { glow: 1, rough: 0.2, own: true });
  const c = {
    still, ok, bad, body,
    /** the status lamp: a steel ring with a little dome in it */
    status(x, y, z, r = 1.25) {
      still.add(k.torus(r + 0.25, 0.42, STEEL, { at: [x, y, z], rough: 0.3, metal: 0.7 }));
      const d = k.ball(r, GREEN, { mat: lampM, at: [x, y, z + 0.1], s: [1, 1, 0.75], seg: 12, shadow: false }); d.userData.live = true; body.add(d);
    },
    /** the red beacon that only a broken machine shows */
    beacon(x, y, z) {
      bad.add(k.cyl(1.5, 1.9, 1.2, IRON, { at: [x, y + 0.6, z], rough: 0.35, metal: 0.6, seg: 12 }));
      const d = k.ball(1.7, '#ff2a1a', { mat: beaconM, at: [x, y + 1.5, z], s: [1, 1.15, 1], seg: 12, shadow: false }); d.userData.live = true; bad.add(d);
    },
  };
  const anim = build(c) || (() => {});
  fuse(still); fuse(ok); fuse(bad);
  const light = k.lamp(hero, 0.5, 50, { at: [0, 21, 13] }); root.add(light);
  let broken = null;
  const set = (b) => {
    broken = b; ok.visible = !b; bad.visible = b;
    lampM.color.set(b ? SIGNAL : GREEN); lampM.emissive.set(b ? '#ff2a1a' : GREEN);
    light.userData.lamp.color.set(b ? '#ff3a2a' : hero);
  };
  set((a.frame || 0) === 1);
  function update(s, dt) {
    const b = (s.frame || 0) === 1, t = s.t || 0;
    if (b !== broken) set(b);
    if (b) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 9), sh = (t * 0.7) % 1 < 0.28 ? 1 : 0; // every now and then it shudders
      lampM.emissiveIntensity = 0.2 + 0.75 * pulse; beaconM.emissiveIntensity = 0.12 + 1.15 * pulse * pulse;
      light.userData.lamp.strength = 0.18 + 0.5 * pulse * pulse;
      body.rotation.z = sh * Math.sin(t * 46) * 0.016; body.position.x = sh * Math.sin(t * 61) * 0.18; body.position.y = 0;
    } else {
      lampM.emissiveIntensity = 0.5 + 0.1 * Math.sin(t * 3);
      light.userData.lamp.strength = 0.5 + 0.05 * Math.sin(t * 5.3);
      body.rotation.z = 0; body.position.x = 0; body.position.y = Math.abs(Math.sin(t * 19)) * 0.07; // it hums
    }
    anim(s, dt, b, t);
  }
  update({ frame: a.frame || 0, t: 0 }, 0);
  return { root, update };
}

// ---------------------------------------------------------------- Inferno's engine: a boiler with a fire in it
MODELS.dev_engine = {
  make: (k, a) => machine(k, a, '#ff8a1c', (c) => {
    const { still, ok, bad, body } = c, cx = 1, cy = 16, zf = 9.9;
    for (const X of [12, 34]) still.add(k.box(6, 5.5, 13, IRON, { r: 1.2, at: [X - 22, 2.75, 0], rough: 0.4, metal: 0.6 }));
    still.add(k.ball(10, ORG, { s: [1.5, 1.36, 1.02], at: [cx, cy, 0], rough: 0.36 }));
    still.add(k.cyl(10.6, 10.6, 2.4, STEEL, { rot: [Math.PI / 2, 0, 0], at: [cx, cy, zf - 0.6], rough: 0.3, metal: 0.7, seg: 28 }), k.torus(9.9, 1.5, STEEL, { at: [cx, cy, zf + 0.6], rough: 0.28, metal: 0.7 }));
    for (let i = 0; i < 8; i++) { const an = (i / 8) * TAU + 0.39; still.add(k.ball(0.8, '#dfe6f2', { at: [cx + Math.cos(an) * 9.9, cy + Math.sin(an) * 9.9, zf + 1.9], rough: 0.3, metal: 0.6, seg: 8 })); }
    // the chimney, the pipe to the wall, the dial
    still.add(k.cyl(2.5, 2.7, 8, IRON, { at: [-8.2, 28.6, 0], rot: [0, 0, 0.32], rough: 0.4, metal: 0.6, seg: 14 }), k.box(7.4, 2.8, 6.4, STEEL, { r: 1.1, at: [-9, 33.8, 0], rough: 0.3, metal: 0.7 }));
    still.add(k.tube([[12, 13, 0], [19.6, 13, 0], [21, 13, -2.4], [21, 13, -9.6]], 2, STEEL, { rough: 0.3, metal: 0.7, seg: 18 }), k.torus(2.3, 0.7, IRON, { at: [16, 13, 0], rot: [0, Math.PI / 2, 0], rough: 0.4, metal: 0.6 }));
    const d = dial(k, 3.9, { arc: ORG }); d.g.position.set(15.4, 29.4, 4.6);
    still.add(d.g, k.tube([[10.5, 23.5, 3], [13.6, 26.4, 3.6], [15.4, 28, 3.8]], 0.9, STEEL, { rough: 0.3, metal: 0.7 }));
    // the status lamp on its own little post
    still.add(k.cyl(0.6, 0.6, 7, IRON, { at: [-15.2, 4.5, 6], rough: 0.4, metal: 0.6, seg: 8 }), k.box(4.2, 4.2, 2.6, IRON, { r: 0.9, at: [-15.2, 9.5, 6], rough: 0.4, metal: 0.6 }));
    c.status(-15.2, 9.5, 7.4);
    c.beacon(8.5, 28.4, 3);
    // working: the window is full of fire
    ok.add(shade(k.cyl(8.6, 8.6, 0.6, '#ff9a22', { rot: [Math.PI / 2, 0, 0], at: [cx, cy, zf + 0.1], seg: 28 }), '#ffd870', '#c8301c'));
    const glowM = k.mat('#000000', { glowColor: '#ff8a1c', glow: 0.5, own: true }), halo = k.cyl(8.5, 8.5, 0.3, '#000000', { mat: glowM, rot: [Math.PI / 2, 0, 0], at: [cx, cy, zf + 0.45], seg: 28 });
    halo.userData.live = true; ok.add(halo);
    const fl = [fire(k, cx - 4.6, cy - 7.6, zf + 0.7, 2.7, 11), fire(k, cx + 4.8, cy - 7.6, zf + 0.7, 2.6, 10.4), fire(k, cx + 0.2, cy - 8, zf + 0.9, 3.6, 15)];
    ok.add(...fl);
    const sp = specks(k, 4, '#ffd23f', { glow: 2 }); ok.add(sp.mesh);
    // broken: cold and dark, ash in the window, smoke out of the chimney
    bad.add(shade(k.cyl(8.6, 8.6, 0.6, '#252a45', { rot: [Math.PI / 2, 0, 0], at: [cx, cy, zf + 0.1], seg: 28 }), '#161a2e', '#39425f'));
    [[-4.6, -6.4, 2.4], [0.2, -7.2, 2.9], [4.8, -6.4, 2.3]].forEach(([x, y, r]) => bad.add(k.ball(r, '#565c76', { at: [cx + x, cy + y, zf + 0.4], s: [1, 0.8, 0.5], rough: 0.9, seg: 10 })));
    const sm = specks(k, 6, '#b4b9cc', { round: true, opacity: 0.72, rough: 1 }); bad.add(sm.mesh);
    body.add(k.ball(8.5, '#ffffff', { s: [1, 1, 0.16], at: [cx, cy, zf + 1], opacity: 0.1, rough: 0.05, shadow: false }));
    return (s, dt, b, t) => {
      d.needle.rotation.z = b ? -2.5 : 0.5 + Math.sin(t * 13) * 0.06 + Math.sin(t * 2.1) * 0.12;
      if (!b) {
        fl.forEach((f, i) => flick(f, t, i));
        glowM.emissiveIntensity = 0.42 + 0.14 * Math.sin(t * 11) + 0.08 * Math.sin(t * 27);
        for (let i = 0; i < sp.n; i++) { const p = (t * 0.8 + i * 0.27) % 1; sp.put(i, -9.6 + Math.sin(i * 4 + p * 5) * 2.4, 35.6 + p * 4.6, Math.cos(i * 3) * 1.5, 0.75 * Math.sin(Math.PI * p)); }
        sp.done();
      } else {
        for (let i = 0; i < sm.n; i++) { const p = (t * 0.32 + i / sm.n) % 1; sm.put(i, -9.4 + Math.sin(i * 2.4 + p * 3) * 1.6 + p * 2, 35.4 + p * 7.2, Math.cos(i * 1.7) * 1.2, (1.1 + p * 1.6) * Math.min(1, (1 - p) * 3)); }
        sm.done();
      }
    };
  }),
};

// ---------------------------------------------------------------- Water Girl's tanks and pipes
MODELS.dev_water = {
  make: (k, a) => machine(k, a, '#3f8cff', (c) => {
    const { still, ok, bad, body } = c, brass = '#e0a23a', BR = { rough: 0.3, metal: 0.72 }, ST = { rough: 0.3, metal: 0.7 };
    still.add(k.box(40, 3.2, 17, IRON, { r: 1.2, at: [0, 2.2, 0], rough: 0.42, metal: 0.6 }));
    const tanks = [{ x: -11, top: 25.2, fill: [0.78, 0.26] }, { x: 10, top: 20.2, fill: [0.72, 0.2] }], waters = [];
    for (const T of tanks) {
      const H = T.top - 5.8;
      still.add(k.cyl(7.5, 7.5, 3.4, STEEL, { at: [T.x, 4.1, 0], ...ST, seg: 24 }), k.cyl(7.5, 7.5, 3.4, STEEL, { at: [T.x, T.top + 1.7, 0], ...ST, seg: 24 }));
      const g = new THREE.CylinderGeometry(5.9, 5.9, 1, 22); g.translate(0, 0.5, 0);
      const w = shade(new THREE.Mesh(g, k.mat(BLUE, { rough: 0.1 })), '#2068d0', '#62c8ff'); w.position.set(T.x, 5.8, 0); w.scale.y = H * T.fill[0]; w.userData.live = true; w.userData.H = H; w.userData.fill = T.fill;
      body.add(w); waters.push(w);
      body.add(k.cyl(6.5, 6.5, H, '#e6f7ff', { at: [T.x, 5.8 + H / 2, 0], opacity: 0.26, rough: 0.05, seg: 24, shadow: false }));
      still.add(k.box(1.1, H * 0.5, 0.4, '#ffffff', { r: 0.2, at: [T.x - 3.3, 5.8 + H * 0.55, 6.2], rough: 0.2 })); // a strip of light on the glass
    }
    // the brass pipe from tank to tank, its two joints, the red hand wheel
    still.add(k.cyl(1.7, 1.7, 4.6, brass, { at: [-11, 30.6, 0], ...BR, seg: 14 }), k.cyl(1.7, 1.7, 9.6, brass, { at: [10, 28.1, 0], ...BR, seg: 14 }), k.cyl(1.7, 1.7, 21, brass, { at: [-0.5, 32.5, 0], rot: [0, 0, Math.PI / 2], ...BR, seg: 14 }));
    for (const x of [-11, 10]) still.add(k.box(4.6, 4.6, 4.6, STEEL, { r: 1.2, at: [x, 32.5, 0], ...ST }));
    const wheel = k.grp({ at: [-0.5, 32.5, 2.6] }, k.torus(2.5, 0.7, SIGNAL, { rough: 0.35 }), k.box(4.6, 0.7, 0.6, SIGNAL, { rough: 0.35 }), k.box(0.7, 4.6, 0.6, SIGNAL, { rough: 0.35 }), k.cyl(1, 1, 1.4, DARK, { rot: [Math.PI / 2, 0, 0], seg: 10 }));
    fuse(wheel); wheel.userData.live = true; body.add(wheel);
    still.add(k.cyl(0.8, 0.8, 2.6, STEEL, { at: [-0.5, 32.5, 1.4], rot: [Math.PI / 2, 0, 0], ...ST, seg: 8 }));
    // the little pipe between the tanks with its dial
    still.add(k.cyl(0.9, 0.9, 9, brass, { at: [-0.5, 14.5, 0], rot: [0, 0, Math.PI / 2], ...BR, seg: 10 }));
    const d = dial(k, 4, { face: '#dcf5ff', arc: BLUE }); d.g.position.set(-0.5, 14.5, 1.6); still.add(d.g);
    still.add(k.box(4.4, 4.2, 3, IRON, { r: 0.9, at: [-0.5, 5.6, 6.6], rough: 0.42, metal: 0.6 }));
    c.status(-0.5, 6.1, 8.2);
    c.beacon(-0.5, 34.2, 0);
    // working: bubbles climb up the tanks
    const bub = specks(k, 10, '#e8f8ff', { round: true, rough: 0.1, glow: 0.25 }); ok.add(bub.mesh);
    // broken: water squirts out of the joints and lies on the floor
    bad.add(k.ball(1, '#6fc8ff', { s: [15.5, 0.3, 3.4], at: [0, 0.2, 11.4], rough: 0.08, seg: 24 }));
    const jets = [[-9.6, 34.4, 1.5, -0.63, 0.78, 6.4], [9.6, 34.4, 1.5, 0.73, 0.68, 7], [-4.6, 11.4, 4, 0.94, -0.2, 5.6]];
    const sq = specks(k, 18, '#8fd8ff', { round: true, rough: 0.1, glow: 0.3 }); bad.add(sq.mesh);
    return (s, dt, b, t) => {
      waters.forEach((w, i) => { const to = w.userData.H * w.userData.fill[b ? 1 : 0] * (1 + (b ? 0 : 0.012 * Math.sin(t * 2.2 + i * 2))); w.scale.y = dt > 0 ? ease(w.scale.y, to, 2.2, dt) : to; });
      d.needle.rotation.z = b ? -2.5 : 0.6 + Math.sin(t * 9) * 0.04 + Math.sin(t * 1.7) * 0.1;
      if (!b) {
        wheel.rotation.z = -t * 0.9;
        for (let i = 0; i < bub.n; i++) {
          const T = tanks[i % 2], w = waters[i % 2], p = (t * (0.3 + (i % 3) * 0.07) + i * 0.31) % 1, an = i * 2.4 + p * 3;
          bub.put(i, T.x + Math.sin(an) * 3.6, 6.4 + p * (w.scale.y - 1.2), 5.2 + Math.cos(an) * 1.2, (0.45 + (i % 3) * 0.2) * Math.min(1, (1 - p) * 6));
        }
        bub.done();
      } else {
        wheel.rotation.z = Math.sin(t * 30) * 0.05;
        for (let i = 0; i < sq.n; i++) {
          const [x, y, z, dx, dy, len] = jets[i % 3], p = (t * 1.5 + i * 0.173) % 1, f = ((i * 7) % 5 - 2) * 0.11, q = p * len * 1.7;
          sq.put(i, x + (dx - dy * f) * q, y + (dy + dx * f) * q - 7 * p * p, z + p * 2.4 + f * 3, 0.62 * (1 - p * 0.45));
        }
        sq.done();
      }
    };
  }),
};

// ---------------------------------------------------------------- Plant Woman's garden box under its lamp
/** A leaf as a thin slab: from a point of the drawing, pointing at angle `ang` (as in the drawing: y down). */
function leafOf(k, X, Y, ang, len, col, wid, z = 0, yaw = 0) {
  const T = ([x, y]) => [x - X, -(y - Y)];
  return k.grp({ at: mp(X, Y, z), rot: [0, yaw, 0] }, plume(k, T, X, Y, X + Math.cos(ang) * len, Y + Math.sin(ang) * len, wid ?? len * 0.3, len * 0.12, col, 0.7, { peak: 0.7, bevel: 0.25, n: 8 }));
}
function flowerOf(k, X, Y, r, col, mid, z) {
  const g = k.grp({ at: mp(X, Y, z) });
  for (let i = 0; i < 5; i++) { const an = (i / 5) * TAU + Math.PI / 2; g.add(k.ball(r * 0.52, col, { at: [Math.cos(an) * r * 0.62, Math.sin(an) * r * 0.62, 0], s: [1, 1, 0.5], rough: 0.5, seg: 10 })); }
  g.add(k.ball(r * 0.42, mid, { at: [0, 0, 0.35], s: [1, 1, 0.7], rough: 0.4, seg: 10 }));
  return g;
}
MODELS.dev_garden = {
  make: (k, a) => machine(k, a, '#3fcf4a', (c) => {
    const { still, ok, bad, body } = c, vine = '#2f8f3a', dk = '#23742f';
    for (const x of [-10.25, 10.25]) {
      still.add(k.box(18.5, 8.6, 12, WOOD, { r: 1.4, at: [x, 4.5, 0], rough: 0.7 }), k.box(19.8, 2.4, 13.2, k.lighten(WOOD, 0.18), { r: 1, at: [x, 8.6, 0], rough: 0.65 }), k.box(16.6, 0.8, 10, '#5a3a22', { r: 0.4, at: [x, 9.6, 0], rough: 0.95 }));
      for (const y of [3.2, 5.6]) still.add(k.box(17.4, 0.35, 0.3, k.darken(WOOD, 0.3), { at: [x, y, 6.05], rough: 0.8 }));
    }
    // the lamp that hangs over them
    still.add(k.box(30, 3.6, 8, STEEL, { r: 1.6, at: [0, 36.2, 0], rough: 0.3, metal: 0.7 }));
    for (const x of [-10, 10]) still.add(k.cyl(0.45, 0.45, 2.6, IRON, { at: [x, 38.9, 0], rough: 0.4, metal: 0.6, seg: 8 }));
    c.status(0, 36.3, 4.2, 1.1);
    c.beacon(11.5, 37.6, 2);
    // working: the lamp shines; carrots, a lettuce, a tomato plant and two flowers grow
    const shine = k.mat('#fff3b0', { glow: 1.1, own: true }), strip = k.box(26, 1.5, 6, '#fff3b0', { mat: shine, r: 0.6, at: [0, 34.4, 0], shadow: false }); strip.userData.live = true; ok.add(strip);
    { // the light falling from it
      const v = [], tA = [13, 33.7, 3], bA = [20.5, 10.4, 7.5], q = (sx, sz, p) => [p[0] * sx, p[1], p[2] * sz];
      const quad = (p0, p1, p2, p3) => v.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
      quad(q(-1, 1, tA), q(1, 1, tA), q(1, 1, bA), q(-1, 1, bA)); quad(q(1, -1, tA), q(-1, -1, tA), q(-1, -1, bA), q(1, -1, bA));
      quad(q(1, 1, tA), q(1, -1, tA), q(1, -1, bA), q(1, 1, bA)); quad(q(-1, -1, tA), q(-1, 1, tA), q(-1, 1, bA), q(-1, -1, bA));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
      const cone = new THREE.Mesh(g, k.mat('#000000', { glowColor: '#ffe98a', glow: 0.5, opacity: 0.1, side: 2 })); cone.castShadow = false; cone.receiveShadow = false; cone.userData.live = true; cone.renderOrder = 2; ok.add(cone);
    }
    const plants = k.grp({ at: [0, 9.6, 0] }), pl = k.grp({ at: [0, -9.6, 0] }); plants.add(pl);
    [6.4, 11.4].forEach((X, j) => {
      [-1.9, -1.57, -1.25].forEach((an, i) => pl.add(leafOf(k, X, 30.6, an, 5.2 + (i === 1 ? 1.2 : 0), i === 1 ? LEAF : '#6fca52', 1.1, j ? 2 : -1.5, (i - 1) * 0.5)));
      pl.add(k.ball(1.5, ORG, { at: mp(X, 30.5, j ? 2 : -1.5), s: [1, 0.8, 1], rough: 0.45, seg: 12 }));
    });
    [[15.2, 29.6, 1.9, 1], [17.3, 28.5, 2.3, -0.5], [19.1, 29.9, 1.7, 1.4], [17, 29.6, 1.9, 2.8]].forEach(([X, Y, r, z]) => pl.add(k.ball(r, '#8fdc5a', { at: mp(X, Y, z), rough: 0.6, seg: 12 })));
    pl.add(k.cyl(0.4, 0.4, 15.4, '#9a6a3a', { at: mp(28, 23.4, -1), rough: 0.7, seg: 8 }), hose(k, [[28, 31, 0], [27.2, 26, 0.6], [28.6, 21, 0], [27.6, 17, 0.4]], 0.45, vine));
    pl.add(leafOf(k, 28, 19.5, -2.6, 4, LEAF, 1.3, 0.5, 0.3), leafOf(k, 28, 22, -0.5, 4, '#6fca52', 1.3, 0.5, -0.3), leafOf(k, 28, 26, -2.8, 3.6, '#6fca52', 1.2, 0.5, 0.2));
    [[26.2, 23.6, 1.2], [30, 25.6, 1], [26.8, 28.2, 1.6]].forEach(([X, Y, z]) => pl.add(k.ball(1.6, '#e8433a', { at: mp(X, Y, z), rough: 0.15, seg: 12 })));
    pl.add(k.cyl(0.35, 0.35, 8.6, vine, { at: mp(34.6, 26.6, 1.5), seg: 8 }), k.cyl(0.35, 0.35, 6.2, vine, { at: mp(39, 27.9, -1), seg: 8 }), leafOf(k, 34.6, 28, -0.4, 2.8, LEAF, 0.9, 1.5), leafOf(k, 39, 29, -2.7, 2.6, LEAF, 0.9, -1));
    pl.add(flowerOf(k, 34.6, 21.8, 2.3, '#ff6fa8', '#ffd23f', 2), flowerOf(k, 39, 24.2, 2, '#a98bff', '#ffe14d', -0.5));
    fuse(plants); plants.userData.live = true; ok.add(plants);
    // broken: the lamp is out and wild vines climb all over it
    bad.add(k.box(26, 1.5, 6, '#6a6f82', { r: 0.6, at: [0, 34.4, 0], rough: 0.5 }));
    const wild = k.grp({ at: [0, 9, 0] }), wv = k.grp({ at: [0, -9, 0] }); wild.add(wv);
    const V = [[[6, 32], [1.5, 24], [11, 18], [4, 10], [13, 5], [24, 8.5], [21, 2.5]], [[30, 32], [39, 26], [30, 19], [41, 13], [33, 6.5], [27, 3]], [[14, 32], [22, 25], [15, 19], [26, 14], [35, 22], [41.5, 30], [38, 37.5]], [[9, 31], [12, 37.5], [18, 34], [21, 39]], [[26, 32], [23, 36], [29, 38.6]]];
    const zOf = (i, j) => (i < 3 ? Math.sin(j * 1.9 + i * 2.1) * 4.6 + (j > 2 ? 1.5 : 0) : 6.4 + Math.sin(j * 2 + i) * 0.8);
    V.forEach((pts, i) => wv.add(hose(k, pts.map(([X, Y], j) => [X, Y, zOf(i, j)]), i < 3 ? 1.25 : 0.95, i % 2 ? dk : vine)));
    [[1.5, 24, 3.3, 0, 1], [11, 18, -0.2, 0, 2], [4.6, 11, 2.6, 0, 3], [13, 5.4, -1.2, 0, 4], [23, 8, 0.9, 0, 5], [38.6, 26, 0.3, 1, 1], [30.6, 19.4, 2.9, 1, 2], [40.6, 13.4, -0.6, 1, 3], [33.4, 7, -2.3, 1, 4], [22, 25, -1.9, 2, 1], [26, 14.4, -0.9, 2, 3], [35, 22, 1.2, 2, 4], [41, 30, 0.1, 2, 5], [12.4, 37, 2.2, 3, 1], [18, 34.2, -0.9, 3, 2], [15.4, 19.4, 3.6, 2, 2], [29, 38.2, 0.4, 4, 2]]
      .forEach(([X, Y, an, vi, vj], i) => wv.add(leafOf(k, X, Y, an, 4.2 + (i % 3) * 0.7, i % 2 ? '#3fa33a' : '#5cc44a', 1.5, zOf(vi, vj) + 0.9, (i % 3 - 1) * 0.5)));
    [[20.6, 2.6, 1, 0, 6], [27, 3, -1, 1, 5], [38, 37.6, 1, 2, 6], [21, 39, -1, 3, 3]].forEach(([X, Y, dd, vi, vj]) => wv.add(k.torus(1.1, 0.24, '#7fd65a', { arc: TAU * 0.8, at: mp(X + dd * 1.1, Y, zOf(vi, vj)), rough: 0.5 })));
    wv.add(flowerOf(k, 19, 14.4, 1.7, '#c06cff', '#ffe14d', zOf(2, 2) + 1.6), flowerOf(k, 36.4, 16.6, 1.5, '#c06cff', '#ffe14d', zOf(1, 3) + 1.6), k.ball(1.4, '#e8433a', { at: mp(9.6, 26.4, 4), rough: 0.15, seg: 12 }));
    fuse(wild); wild.userData.live = true; bad.add(wild);
    return (s, dt, b, t) => {
      if (!b) { shine.emissiveIntensity = 1 + 0.12 * Math.sin(t * 2.4); plants.rotation.z = Math.sin(t * 1.5) * 0.022; plants.scale.y = 1 + Math.sin(t * 2.1) * 0.012; }
      else { wild.rotation.z = Math.sin(t * 2.2) * 0.02; const g = 1 + 0.025 * Math.sin(t * 3.1); wild.scale.set(g, 1 + 0.03 * Math.sin(t * 3.1 + 1), g); }
    };
  }),
};

// ---------------------------------------------------------------- Electro's power core
MODELS.dev_power = {
  make: (k, a) => machine(k, a, '#59b8ff', (c) => {
    const { still, ok, bad, body } = c, redC = '#e04a3a', bluC = '#3f6fd9', GM = { rough: 0.3, metal: 0.25 };
    for (const x of [-16.5, 16.5]) still.add(k.box(8, 6.6, 9, IRON, { r: 1.6, at: [x, 3.7, 0], rough: 0.42, metal: 0.6 }), k.cyl(1.9, 1.9, 0.5, '#141628', { at: [x, 7, 0], rough: 0.8, seg: 14 }));
    still.add(k.box(24, 6.2, 12.5, IRON, { r: 2, at: [0, 3.7, 0], rough: 0.42, metal: 0.6 }));
    for (const x of [-9, 9]) still.add(k.ball(0.7, STEEL, { at: [x, 3.4, 6.3], rough: 0.3, metal: 0.7, seg: 8 }));
    c.status(0, 3.4, 6.5, 1.2);
    still.add(k.cyl(9, 9, 5, GOLD, { at: [0, 35.1, 0], ...GM, seg: 28 }), k.cyl(9, 9, 4.4, GOLD, { at: [0, 7.6, 0], ...GM, seg: 28 }), k.torus(9, 0.7, '#ffd86a', { at: [0, 33.2, 0], rot: [Math.PI / 2, 0, 0], ...GM }), k.torus(9, 0.7, '#ffd86a', { at: [0, 9.4, 0], rot: [Math.PI / 2, 0, 0], ...GM }));
    body.add(k.cyl(6.6, 6.6, 23.2, '#d9f0ff', { at: [0, 21.2, 0], opacity: 0.24, rough: 0.05, seg: 24, shadow: false }));
    c.beacon(0, 37.4, 0);
    // working: the cables are plugged in and lightning dances in the glass
    ok.add(hose(k, [[15, 5.5, 3], [6, 4.5, 4], [4.5, 18, 5], [5.5, 33.4, 0]], 1.1, redC), hose(k, [[29, 5.5, 3], [38, 4.5, 4], [39.5, 18, 5], [38.5, 33.4, 0]], 1.1, bluC));
    const coreM = k.mat('#8fd0ff', { glow: 0.55, own: true }), core = k.cyl(5.7, 5.7, 23, '#8fd0ff', { mat: coreM, at: [0, 21.2, 0], seg: 20, shadow: false }); core.userData.live = true; ok.add(core);
    const zig = [[22, 8.5], [19.2, 12.5], [24.6, 16], [19.6, 20.5], [24.2, 25], [21.4, 30]], bolts = [];
    for (const sx of [1, -1]) {
      const g = k.grp();
      for (let i = 0; i < zig.length - 1; i++) {
        const [x0, y0] = mp(22 + (zig[i][0] - 22) * sx, zig[i][1]), [x1, y1] = mp(22 + (zig[i + 1][0] - 22) * sx, zig[i + 1][1]), L = Math.hypot(x1 - x0, y1 - y0), r = Math.atan2(y1 - y0, x1 - x0);
        g.add(k.box(L + 1.6, 2.2, 0.8, '#3f8cff', { at: [(x0 + x1) / 2, (y0 + y1) / 2, 5.6], rot: [0, 0, r], glow: 0.7, shadow: false }), k.box(L + 0.6, 0.9, 1, '#ffffff', { at: [(x0 + x1) / 2, (y0 + y1) / 2, 5.8], rot: [0, 0, r], glow: 2.2, shadow: false }));
      }
      fuse(g); g.userData.live = true; ok.add(g); bolts.push(g);
    }
    // broken: dark glass, both cables hang loose, sparks fly from the empty socket
    bad.add(shade(k.cyl(5.9, 5.9, 23, '#2c3554', { at: [0, 21.2, 0], seg: 20 }), '#181d33', '#4a547c'));
    const loose = [];
    [[[15, 5.5, 3], [8, 5, 4.5], [7, 15, 6], [10.6, 23.6, 6.5]], [[29, 5.5, 3], [37.5, 5.5, 4.5], [39, 14, 6], [34.5, 20, 7], [36.2, 27, 6.5]]].forEach((pts, i) => {
      const [px, py] = mp(pts[0][0], pts[0][1]), e = pts[pts.length - 1], g = k.grp({ at: [px, py, 0] }), q = k.grp({ at: [-px, -py, 0] });
      q.add(hose(k, pts, 1.1, i ? bluC : redC), k.box(2.8, 3.8, 2.8, STEEL, { r: 0.8, at: mp(e[0] + 0.2, e[1] + 1.4, e[2]), rough: 0.3, metal: 0.7 }));
      g.add(q); fuse(g); g.userData.live = true; bad.add(g); loose.push(g);
    });
    const starM = k.mat('#ffe14d', { glow: 2, own: true }), star = k.ball(1.5, '#ffe14d', { mat: starM, at: mp(38.5, 31.6, 1), seg: 8, shadow: false }); star.userData.live = true; bad.add(star);
    const sp = specks(k, 7, '#fff3a0', { glow: 2.4 }); bad.add(sp.mesh);
    const flashM = k.mat('#9fd4ff', { glow: 1.5, own: true }), flash = k.cyl(5.5, 5.5, 22, '#9fd4ff', { mat: flashM, at: [0, 21.2, 0], seg: 16, shadow: false }); flash.userData.live = true; bad.add(flash);
    return (s, dt, b, t) => {
      if (!b) {
        const n = Math.floor(t * 11), flip = (n * 7 + (n >> 1)) % 3;
        bolts[0].visible = flip !== 1; bolts[1].visible = flip === 1;
        bolts.forEach((g, i) => { g.scale.x = 1 + 0.12 * Math.sin(t * 43 + i); });
        coreM.emissiveIntensity = 0.5 + 0.12 * Math.sin(t * 31) + 0.08 * Math.sin(t * 7);
      } else {
        loose.forEach((g, i) => { g.rotation.z = Math.sin(t * 2.6 + i * 2) * 0.1 * (i ? 1 : -1) + (i ? 0.03 : -0.03); });
        const zap = (t * 1.3) % 1; // a spark jumps, the glass flickers
        starM.emissiveIntensity = zap < 0.5 ? 1 + 2 * Math.abs(Math.sin(t * 40)) : 0.2; star.scale.setScalar(zap < 0.5 ? 0.8 + 0.5 * Math.abs(Math.sin(t * 33)) : 0.3);
        flash.visible = zap < 0.16 && Math.sin(t * 70) > 0; flashM.emissiveIntensity = 0.9;
        const [sx, sy] = mp(38.5, 31.6);
        for (let i = 0; i < sp.n; i++) { const p = (t * 1.3 + i * 0.07) % 1, an = i * 0.9 + 0.3, q = Math.min(1, p * 2.2); sp.put(i, sx + Math.cos(an) * q * 5, sy + Math.abs(Math.sin(an)) * q * 6 - 9 * q * q * 0.5 + 1, 1 + Math.sin(i * 2.2) * 2.5 * q, p < 0.5 ? 0.6 * (1 - q * 0.6) : 0); }
        sp.done();
      }
    };
  }),
};

// ---------------------------------------------------------------- Icy's freezer
let ICE = null;
/** A snowflake facing the camera, r big: three bars with little twigs. */
function snowflake(k, r, col, glow) {
  const g = k.grp(), o = { rough: 0.4, glow, shadow: false };
  for (let i = 0; i < 6; i++) {
    const arm = k.grp({ rot: [0, 0, (i * Math.PI) / 3] });
    arm.add(k.box(r, r * 0.17, 0.5, col, { at: [r / 2, 0, 0], ...o }));
    for (const d of [-0.9, 0.9]) arm.add(k.box(r * 0.34, r * 0.14, 0.5, col, { at: [r * 0.58 + Math.cos(d) * r * 0.16, Math.sin(d) * r * 0.16, 0], rot: [0, 0, d], ...o }));
    g.add(arm);
  }
  fuse(g); g.userData.live = true;
  return g;
}
/** A big lump of ice with flat sides. */
function iceLump(k, x, y, z, sx, sy, sz, turn) {
  ICE = ICE || new THREE.IcosahedronGeometry(1, 0);
  const m = new THREE.Mesh(ICE, k.mat('#c4ecff', { rough: 0.1 }));
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(turn, turn * 1.7, turn * 0.6);
  return shade(m, '#4f9fe6', '#d4f1ff');
}
MODELS.dev_ice = {
  make: (k, a) => machine(k, a, '#8fdcff', (c) => {
    const { still, ok, bad, body } = c, zf = 8, wx = -5.5, wy = 17.6;
    for (const x of [-11.3, 11.3]) still.add(k.box(5.4, 4, 12, IRON, { r: 1, at: [x, 2.4, 0], rough: 0.42, metal: 0.6 }));
    still.add(k.box(35, 30, 16, '#9fd2ee', { r: 4, at: [0, 18, 0], rough: 0.32 }), k.box(30, 23.6, 1.2, '#d6f0fc', { r: 0.6, at: [0, 17.6, zf - 0.2], rough: 0.4 }));
    still.add(k.torus(7.5, 1.15, STEEL, { at: [wx, wy, zf + 0.9], rough: 0.3, metal: 0.7 }), k.box(7.8, 12.4, 1, '#27304f', { r: 0.5, at: [9.5, 20.4, zf + 0.4], rough: 0.5 }));
    // snow on top, icicles under its rim
    [[7.2, 7.2, 2.6, 4], [11.6, 6.2, 3, 5], [16.6, 6.8, 2.8, 4.4], [22, 6, 3.2, 5], [27.6, 6.8, 2.8, 4.4], [32.6, 6.2, 3, 5], [37, 7.4, 2.5, 4], [9.6, 7, 2.8, -1.5], [16, 6.4, 3.1, -1], [23.4, 6.6, 3, -1.8], [30, 6.4, 3.1, -1], [35.4, 7, 2.6, -1.6], [12.6, 7, 2.6, -5.6], [21, 6.8, 2.8, -5.4], [29.4, 7, 2.6, -5.6]]
      .forEach(([X, Y, r, z]) => still.add(k.ball(r, '#f6fcff', { at: mp(X, Y - 0.6, z), rough: 0.75, seg: 12 })));
    [[9, 3.4], [14.2, 5], [20, 2.8], [26, 4.4], [31.4, 3], [36, 4.8]].forEach(([X, h]) => still.add(k.cone(1.15, h, '#e6f7ff', { at: [X - 22, 32.2 - h / 2, zf + 0.3], rot: [Math.PI, 0, 0], rough: 0.12, seg: 8 })));
    c.status(9.5, 9.8, zf + 0.5);
    c.beacon(-7.6, 35.2, 5.6);
    // working: the window glows blue, the snowflake turns, the cold runs down the grille
    const winM = k.mat('#2d74d6', { glow: 0.42, glowColor: '#3f9cff', rough: 0.2, own: true }), win = k.cyl(6.9, 6.9, 0.7, '#2d74d6', { mat: winM, rot: [Math.PI / 2, 0, 0], at: [wx, wy, zf + 0.5], seg: 26, shadow: false }); win.userData.live = true; ok.add(win);
    const flake = snowflake(k, 5, '#ffffff', 0.9); flake.position.set(wx, wy, zf + 1.1); ok.add(flake);
    const bars = [0, 1, 2, 3, 4].map((i) => { const m = k.box(5.4, 0.7, 0.5, '#8fd6ff', { mat: k.mat('#8fd6ff', { glow: 0.6, own: true }), at: [9.5, 24.6 - i * 2.1, zf + 1], shadow: false }); m.userData.live = true; ok.add(m); return m; });
    const tw = specks(k, 3, '#ffffff', { glow: 2.2 }); ok.add(tw.mesh);
    // broken: frozen solid. Three great lumps of ice sit on it, the window is dark
    bad.add(shade(k.cyl(6.9, 6.9, 0.7, '#2a3352', { rot: [Math.PI / 2, 0, 0], at: [wx, wy, zf + 0.5], seg: 26 }), '#1c2340', '#3d4870'));
    const dead = snowflake(k, 5, '#6f7ba0', 0); dead.position.set(wx, wy, zf + 1.1); dead.rotation.z = 0.2; bad.add(dead);
    for (let i = 0; i < 5; i++) bad.add(k.box(5.4, 0.7, 0.5, '#55618a', { at: [9.5, 24.6 - i * 2.1, zf + 1], rough: 0.5 }));
    const lumps = k.grp({}, iceLump(k, 10.4, 29.4, 5.4, 10.4, 9.2, 7.4, 0.5), iceLump(k, -11.6, 10.4, 7.6, 9, 9.4, 6.4, 1.3), iceLump(k, 8.2, 9.2, 9.4, 6.6, 6.6, 4.6, 2.2));
    bad.add(lumps);
    const mist = specks(k, 4, '#ffffff', { glow: 2.2 }); bad.add(mist.mesh);
    const glints = [[6, 34, 11.6], [-14.5, 15, 13.4], [9.6, 12, 13.6], [15.5, 27, 11]];
    const spots = [[14.6, 27.4, 8.7], [-12.6, 9, 8.7], [2.6, 10, 8.9]];
    return (s, dt, b, t) => {
      if (!b) {
        flake.rotation.z = -t * 0.7; flake.scale.setScalar(1 + 0.05 * Math.sin(t * 3));
        winM.emissiveIntensity = 0.42 + 0.1 * Math.sin(t * 2.6);
        bars.forEach((m, i) => { m.material.emissiveIntensity = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 5 - i * 1.1), 3); });
        for (let i = 0; i < tw.n; i++) { const p = (t * 0.6 + i * 0.37) % 1; tw.put(i, spots[i][0], spots[i][1], spots[i][2], 1.25 * Math.pow(Math.sin(Math.PI * p), 4)); }
        tw.done();
      } else {
        for (let i = 0; i < mist.n; i++) { const p = (t * 0.5 + i * 0.29) % 1; mist.put(i, glints[i][0], glints[i][1], glints[i][2], 1.2 * Math.pow(Math.sin(Math.PI * p), 4)); }
        mist.done();
      }
    };
  }),
};

// ---------------------------------------------------------------- Gust's wind machine
function ventPlate(k) {
  const g = k.grp(k.box(7, 6, 0.8, '#c5d9e6', { r: 0.4, rough: 0.4 }));
  for (let i = 1; i < 4; i++) g.add(k.box(5, 0.5, 0.4, '#5b7890', { at: [0, 3 - i * 1.5, 0.35], rough: 0.5 }));
  return g;
}
MODELS.dev_wind = {
  make: (k, a) => machine(k, a, '#8a3fe0', (c) => {
    const { still, ok, bad, body } = c, cy = 20.5, zf = 7, blade = '#7fd9ea';
    still.add(k.box(26, 4.6, 13, IRON, { r: 1.4, at: [0, 2.6, 0], rough: 0.42, metal: 0.6 }), k.box(38, 34, 14, '#9fbccf', { r: 4, at: [0, cy, 0], rough: 0.4 }));
    still.add(k.torus(14.1, 2.1, '#e6eff5', { at: [0, cy, zf + 0.3], rough: 0.28 }), shade(k.cyl(12.9, 12.9, 0.6, '#1e2a44', { rot: [Math.PI / 2, 0, 0], at: [0, cy, zf + 0.1], seg: 30 }), '#34456a', '#131a30'));
    for (let i = 0; i < 6; i++) { const an = (i / 6) * TAU + 0.52; still.add(k.ball(0.7, '#b9c7d6', { at: [Math.cos(an) * 14.2, cy + Math.sin(an) * 14.2, zf + 2.3], rough: 0.3, metal: 0.6, seg: 8 })); }
    for (const x of [-13.5, 13.5]) { const v = ventPlate(k); v.position.set(x, 8.5, zf + 0.3); still.add(v); }
    still.add(k.cyl(2.9, 2.9, 2, GOLD, { rot: [Math.PI / 2, 0, 0], at: [0, cy, zf + 2.1], rough: 0.3, metal: 0.3, seg: 18 }), k.ball(1, IRON, { at: [0, cy, zf + 3.1], s: [1, 1, 0.6], rough: 0.4, metal: 0.6, seg: 10 }));
    c.status(0, 2.5, 6.8, 1.15);
    c.beacon(0, 37.5, 0);
    // the fan: four blades with a twist in them
    const fan = k.grp({ at: [0, cy, zf + 0.9] });
    for (let i = 0; i < 4; i++) fan.add(k.grp({ rot: [0, 0, (i * Math.PI) / 2] }, k.ball(1, blade, { s: [5.3, 2.5, 0.5], at: [6.4, 1, 0], rot: [0.42, 0, 0.28], rough: 0.3, seg: 14 })));
    fuse(fan); fan.userData.live = true; body.add(fan);
    // working: it blows: a blur over the blades, white streaks going round, all four vents shut
    for (const x of [-13.5, 13.5]) { const v = ventPlate(k); v.position.set(x, 32.5, zf + 0.3); ok.add(v); }
    const blur = k.cyl(11.8, 11.8, 0.3, blade, { rot: [Math.PI / 2, 0, 0], at: [0, cy, zf + 1.6], opacity: 0.26, seg: 26, shadow: false }); blur.userData.live = true; ok.add(blur);
    const swirl = k.grp({ at: [0, cy, zf + 1.9] });
    [[4.6, 0.3], [7.6, 2.2], [10.2, 4.1]].forEach(([r, an]) => swirl.add(k.torus(r, 0.3, '#ffffff', { arc: 2.1, rot: [0, 0, -an - 2.1], glow: 0.5, shadow: false })));
    fuse(swirl); swirl.userData.live = true; ok.add(swirl);
    const gust = specks(k, 6, '#ffffff', { round: true, opacity: 0.55, glow: 0.35 }); ok.add(gust.mesh);
    // broken: the two top hatches are blown open and flap from one corner, the fan only twitches
    const flaps = [];
    for (const sx of [-1, 1]) {
      bad.add(k.box(7, 6, 0.5, '#1e2a44', { r: 0.4, at: [sx * 13.5, 32.5, zf + 0.1], rough: 0.7 }));
      const h = k.grp({ at: [sx * 17, 29.6, zf + 2.9] }), v = ventPlate(k); v.position.set(-sx * 3.5, -3, 0); h.add(v, k.ball(0.75, GOLD, { at: [-sx * 0.4, -0.3, 0.6], rough: 0.3, seg: 8 }));
      fuse(h); h.userData.live = true; h.userData.sx = sx; bad.add(h); flaps.push(h);
    }
    const puff = specks(k, 8, '#ffffff', { round: true, opacity: 0.55, glow: 0.35 }); bad.add(puff.mesh);
    let spin = 0;
    return (s, dt, b, t) => {
      if (!b) {
        spin -= dt * 15; fan.rotation.z = spin; swirl.rotation.z = -t * 7.5; blur.material.opacity = 0.24 + 0.05 * Math.sin(t * 9);
        for (let i = 0; i < gust.n; i++) { const p = (t * 0.9 + i / gust.n) % 1, an = i * 1.05 + p * 1.4, r = 15 + p * 5; gust.put(i, Math.cos(an) * r, cy + Math.sin(an) * r * 0.92, zf + 2 + p * 4, 0.7 * Math.sin(Math.PI * p)); }
        gust.done();
      } else {
        const kick = Math.max(0, Math.sin(t * 2.4)); // a gust comes, the fan jerks, the hatches fly up
        spin -= dt * (0.4 + kick * kick * 4); fan.rotation.z = spin + Math.sin(t * 31) * 0.03;
        flaps.forEach((h, i) => { h.rotation.z = -h.userData.sx * (0.36 + 0.1 * Math.sin(t * 5 + i)); h.rotation.x = -0.35 - kick * 0.75 - 0.08 * Math.sin(t * 17 + i * 2); });
        for (let i = 0; i < puff.n; i++) { const sx = i % 2 ? 1 : -1, p = (t * 1.1 + i * 0.29) % 1; puff.put(i, sx * (13.5 + p * 3 + Math.sin(i * 3) * 1.5), 32.5 + p * 5 + Math.sin(i * 2 + p * 6) * 0.8, zf + 0.5 + p * 7, (0.6 + p * 1.2) * (1 - p)); }
        puff.done();
      }
    };
  }),
};

// ---------------------------------------------------------------- Shine's light blaster
MODELS.dev_blaster = {
  make: (k, a) => machine(k, a, '#ffe94d', (c) => {
    const { still, ok, bad, body } = c, white = '#f4f7ff', GM = { rough: 0.28, metal: 0.3 }, X = Math.PI / 2;
    still.add(k.box(20, 4.6, 11, IRON, { r: 1.6, at: [-5, 2.6, 0], rough: 0.42, metal: 0.6 }), k.cyl(2.2, 2.8, 9.5, STEEL, { at: [-5, 9.6, 0], rough: 0.3, metal: 0.7, seg: 16 }));
    still.add(k.ball(4.1, GOLD, { at: [-5, 15.4, 0], s: [1, 1, 1.62], ...GM }), k.ball(1, IRON, { at: [-5, 15.4, 6.5], s: [1, 1, 0.5], rough: 0.4, metal: 0.6, seg: 10 }));
    c.status(-11, 2.6, 5.9, 1.15);
    c.beacon(-10.6, 4.9, 0);
    // the round mirror the light is thrown at, on its own thin post
    const mx = 16, my = 24.4, mir = k.grp({ at: [mx, my, 0], rot: [0, -0.62, 0] });
    still.add(k.box(5.4, 1.8, 5.4, IRON, { r: 0.8, at: [mx, 2, 0], rough: 0.42, metal: 0.6 }), k.cyl(0.75, 0.9, 16, STEEL, { at: [mx, 10.6, 0], rough: 0.3, metal: 0.7, seg: 10 }));
    mir.add(k.torus(5, 1, STEEL, { rough: 0.3, metal: 0.7 }), shade(k.cyl(4.6, 4.6, 0.7, '#9fdcff', { rot: [X, 0, 0], rough: 0.1, seg: 24 }), '#d9f3ff', '#6fc0ff'), k.ball(1, '#ffffff', { s: [1.6, 0.8, 0.2], at: [-1.5, 1.9, 0.5], rot: [0, 0, 0.5], rough: 0.2, seg: 10 }));
    still.add(mir);
    // the barrel: it leans up, on a group of its own so that it can nod
    const gun = k.grp({ at: [-4.5, 21.4, 0] }), gs = k.grp(), gOk = k.grp(), gBad = k.grp();
    gs.add(k.cyl(4.7, 6.2, 17.5, white, { rot: [0, 0, -X], at: [0.25, 0, 0], rough: 0.24, seg: 26 }), k.ball(1, GOLD, { s: [3.2, 6.1, 6.1], at: [-8.6, 0, 0], ...GM }));
    gs.add(k.cyl(5.9, 6.1, 2, GOLD, { rot: [0, 0, -X], at: [-2.4, 0, 0], ...GM, seg: 26 }), k.cyl(5.3, 5.5, 1.9, GOLD, { rot: [0, 0, -X], at: [4.2, 0, 0], ...GM, seg: 26 }), k.cyl(5.5, 5.1, 3, GOLD, { rot: [0, 0, -X], at: [10, 0, 0], ...GM, seg: 26 }));
    gs.add(k.box(7, 2.4, 2.6, IRON, { r: 0.9, at: [-1, 7.4, 0], rough: 0.42, metal: 0.6 }), k.box(1.4, 2, 1.4, IRON, { at: [-1, 5.8, 0], rough: 0.42, metal: 0.6 }));
    fuse(gs);
    const lensM = k.mat('#fff6b8', { glow: 0.85, glowColor: '#fff0a0', rough: 0.15, own: true });
    gOk.add(k.ball(1, '#fff6b8', { mat: lensM, s: [1.5, 4.7, 4.7], at: [11.1, 0, 0], shadow: false }));
    const beamM = k.mat('#000000', { glowColor: '#ffe97a', glow: 0.5, opacity: 0.42, own: true }), beam = k.cyl(3.3, 4.4, 8.4, '#000000', { mat: beamM, rot: [0, 0, -X], at: [16.3, -0.4, 0], seg: 20, open: true, shadow: false }); beam.renderOrder = 2; gOk.add(beam);
    const star = k.grp({ at: [12.6, 0, 5.2] }, k.box(7, 0.8, 0.5, '#ffffff', { glow: 2.2, shadow: false }), k.box(0.8, 7, 0.5, '#ffffff', { glow: 2.2, shadow: false }), k.box(3.4, 0.6, 0.5, '#ffffff', { glow: 2.2, rot: [0, 0, 0.785], shadow: false }), k.box(3.4, 0.6, 0.5, '#ffffff', { glow: 2.2, rot: [0, 0, -0.785], shadow: false }));
    fuse(star); gOk.add(star);
    gBad.add(k.ball(1, '#8c8f86', { s: [1.5, 4.7, 4.7], at: [11.1, 0, 0], rough: 0.8 }));
    [[12.3, 2.3, 1.8, 1], [12.4, -1, 2.6, 1.3], [12.2, -2.9, -0.4, 0.9], [12.3, 0.6, -2.4, 1.1]].forEach(([x, y, z, r]) => gBad.add(k.ball(r, '#5c4a38', { s: [0.3, 1, 0.8], at: [x, y, z], rough: 0.95, seg: 8 })));
    fuse(gBad);
    gun.add(gs, gOk, gBad); gun.userData.live = true; body.add(gun);
    // working: the mirror shines back
    const mirM = k.mat('#000000', { glowColor: '#fff3a0', glow: 0.5, opacity: 0.5, own: true }), shineOn = k.cyl(4.4, 4.4, 0.3, '#000000', { mat: mirM, rot: [X, 0, 0], at: [0, 0, 0.55], seg: 24, shadow: false });
    const mOk = k.grp({ at: [mx, my, 0], rot: [0, -0.62, 0] }, shineOn); mOk.userData.live = true; ok.add(mOk);
    // broken: smudges on the mirror too, a little smoke from the dirty lens
    const mBad = k.grp({ at: [mx, my, 0], rot: [0, -0.62, 0] });
    [[-1.4, 1.2, 1.5], [1.3, -0.6, 1.8], [-0.6, -2.2, 1.1], [2, 2, 1]].forEach(([x, y, r]) => mBad.add(k.ball(r, '#6a5a48', { s: [1, 0.8, 0.2], at: [x, y, 0.5], rough: 0.95, seg: 8 })));
    mBad.add(k.cyl(4.5, 4.5, 0.3, '#3a4a66', { rot: [X, 0, 0], at: [0, 0, 0.42], opacity: 0.5, seg: 24, shadow: false }));
    bad.add(mBad);
    const sm = specks(k, 5, '#8f8a84', { round: true, opacity: 0.6, rough: 1 }); bad.add(sm.mesh);
    let lean = null;
    return (s, dt, b, t) => {
      gOk.visible = !b; gBad.visible = b;
      const to = b ? -0.1 : 0.19;
      lean = lean === null || dt <= 0 ? to : ease(lean, to, 3, dt);
      gun.rotation.z = lean + (b ? Math.sin(t * 2.3) * 0.02 : Math.sin(t * 1.6) * 0.012);
      if (!b) {
        const p = 0.5 + 0.5 * Math.sin(t * 4.2);
        lensM.emissiveIntensity = 0.75 + 0.3 * p; beamM.opacity = 0.34 + 0.14 * p; mirM.opacity = 0.35 + 0.25 * p;
        star.rotation.z = t * 0.9; star.scale.setScalar(0.8 + 0.3 * p);
      } else {
        const tip = [-4.5 + 12.5 * Math.cos(lean), 21.4 + 12.5 * Math.sin(lean)];
        for (let i = 0; i < sm.n; i++) { const p = (t * 0.3 + i / sm.n) % 1; sm.put(i, tip[0] + p * 1.5 + Math.sin(i * 2.6 + p * 4) * 1.2, tip[1] + 3 + p * 9, Math.cos(i * 1.8) * 1.6, (0.8 + p * 1.5) * Math.min(1, p * 6, (1 - p) * 3)); }
        sm.done();
      }
    };
  }),
};

// ==================================================================================================================
// FURNITURE AND FITTINGS INSIDE THE JET
// ==================================================================================================================
const QUARTER = Math.PI / 2;
/** For a thing with two pictures: `off` is shown for picture 0, `on` for picture 1. Returns set(frame) → true when it changed. */
function twoFrames(off, on) {
  let cur = -1;
  return (f) => { f = f ? 1 : 0; if (f === cur) return false; cur = f; if (off) off.visible = !f; if (on) on.visible = !!f; return true; };
}
/** The outline of a doorway: up the left side, round over the top, down the right side. hw: half its width. */
function archPts(hw, top, r, y0 = 0, n = 8) {
  const p = [[-hw, y0]];
  for (let i = 0; i <= n; i++) { const an = Math.PI - (i / n) * QUARTER; p.push([-hw + r + Math.cos(an) * r, top - r + Math.sin(an) * r]); }
  for (let i = 0; i <= n; i++) { const an = QUARTER - (i / n) * QUARTER; p.push([hw - r + Math.cos(an) * r, top - r + Math.sin(an) * r]); }
  p.push([hw, y0]);
  return p;
}
const starPts = (R, r, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const an = QUARTER + (i / (n * 2)) * TAU, q = i % 2 ? r : R; return [Math.cos(an) * q, Math.sin(an) * q]; });
/** A snack standing on its bottom: 0 a bag, 1 a can, 2 a bar, 3 a bottle (as in the flat pictures). */
function snack(k, kind, w, h, col) {
  const g = k.grp(), R = { rough: 0.3 };
  kind = ((kind % 4) + 4) % 4;
  if (kind === 0) g.add(k.box(w, h, w * 0.6, col, { r: w * 0.22, at: [0, h / 2, 0], ...R }), k.ball(w * 0.25, k.lighten(col, 0.7), { s: [1, 1, 0.3], at: [0, h * 0.42, w * 0.3], seg: 8 }), k.box(w * 0.8, h * 0.07, w * 0.5, k.darken(col, 0.3), { at: [0, h * 0.86, 0], rough: 0.5 }));
  else if (kind === 1) g.add(k.cyl(w / 2, w / 2, h, col, { at: [0, h / 2, 0], seg: 12, ...R }), k.cyl(w / 2 + 0.06, w / 2 + 0.06, h * 0.22, k.lighten(col, 0.65), { at: [0, h * 0.5, 0], seg: 12, ...R }), k.cyl(w * 0.4, w * 0.4, 0.2, '#d5dcea', { at: [0, h + 0.05, 0], seg: 12, rough: 0.3, metal: 0.6 }));
  else if (kind === 2) g.add(k.box(w, h, w * 0.4, col, { at: [0, h / 2, 0], ...R }), k.box(w * 0.4, h * 1.01, w * 0.42, k.lighten(col, 0.75), { at: [0, h / 2, 0], ...R }));
  else g.add(k.cyl(w / 2, w / 2, h * 0.72, col, { at: [0, h * 0.36, 0], seg: 12, ...R }), k.cyl(w / 2 + 0.06, w / 2 + 0.06, h * 0.2, '#ffffff', { at: [0, h * 0.4, 0], seg: 12, ...R }), k.cyl(w * 0.2, w * 0.36, h * 0.2, k.lighten(col, 0.3), { at: [0, h * 0.82, 0], seg: 10, ...R }), k.cyl(w * 0.26, w * 0.26, h * 0.1, '#ffffff', { at: [0, h * 0.96, 0], seg: 10, ...R }));
  return g;
}
/** A wrapped sweet lying down. */
function sweet(k, r, col) {
  const lt = k.lighten(col, 0.4);
  return k.grp({}, k.ball(r, col, { rough: 0.25, seg: 10 }), k.cone(r * 0.8, r * 1.1, lt, { at: [-r * 1.35, 0, 0], rot: [0, 0, -QUARTER], seg: 8, rough: 0.4 }), k.cone(r * 0.8, r * 1.1, lt, { at: [r * 1.35, 0, 0], rot: [0, 0, QUARTER], seg: 8, rough: 0.4 }));
}

// ---------------------------------------------------------------- the alarm lamp: hangs from the ceiling of every room
MODELS.alarm = {
  make(k, a) {
    const root = k.grp(), still = k.grp(), on = k.grp(), cy = 12, SM = { rough: 0.3, metal: 0.7 };
    still.add(k.box(13, 1.3, 9, IRON, { r: 0.6, at: [0, 23.35, -1], rough: 0.42, metal: 0.6 }), k.box(6.4, 3.4, 5, STEEL, { r: 1, at: [0, 21.3, -1.4], ...SM }));
    still.add(k.cyl(9, 9, 5.4, STEEL, { rot: [QUARTER, 0, 0], at: [0, cy, -1.2], seg: 30, ...SM }), k.torus(8.4, 1, STEEL, { at: [0, cy, 1.5], ...SM }), k.cyl(7.8, 7.8, 0.5, DARK, { rot: [QUARTER, 0, 0], at: [0, cy, 1.5], seg: 30, rough: 0.5 }));
    fuse(still);
    const domeM = k.mat('#7e2026', { rough: 0.1, own: true }), coreM = k.mat('#55141a', { rough: 0.2, own: true });
    domeM.emissive = new THREE.Color('#ff1e0a'); domeM.emissiveIntensity = 0; coreM.emissive = new THREE.Color('#fff0c8'); coreM.emissiveIntensity = 0;
    const dome = k.ball(7.1, '#7e2026', { mat: domeM, s: [1, 1, 0.62], at: [0, cy, 1.7], seg: 28 }), core = k.ball(2.4, '#55141a', { mat: coreM, s: [1, 1, 0.5], at: [0, cy, 5.4], seg: 14, shadow: false });
    const shine = k.ball(1, '#ffffff', { s: [3, 1.5, 0.35], at: [-2.8, cy + 3.5, 5.15], rot: [0, 0, 0.6], opacity: 0.5, rough: 0.1, seg: 10, shadow: false });
    for (let i = 0; i < 8; i++) { const an = (i / 8) * TAU + 0.39; on.add(k.box(1.9, 0.75, 0.6, '#ffd696', { at: [Math.cos(an) * 10.5, Math.sin(an) * 10.5, 0], rot: [0, 0, an], glow: 1.6, shadow: false })); }
    fuse(on); on.position.set(0, cy, 1.2);
    const light = k.lamp('#ff3a2a', 0, 70, { at: [0, cy, 9] });
    root.add(still, dome, core, shine, on, light);
    const flip = twoFrames(null, on);
    let lit = 0;
    function update(s, dt) {
      const f = (s.frame || 0) === 1, t = s.t || 0;
      if (flip(f)) { domeM.color.set(f ? '#a00e06' : '#7e2026'); coreM.color.set(f ? '#fff6dc' : '#55141a'); }
      lit = dt > 0 ? ease(lit, f ? 1 : 0, 30, dt) : f ? 1 : 0; // (the picture swaps six times a second: soften it a little)
      domeM.emissiveIntensity = 0.36 * lit; coreM.emissiveIntensity = 1.6 * lit; light.userData.lamp.strength = lit;
      on.rotation.z = t * 1.2; on.scale.setScalar(1 + 0.05 * Math.sin(t * 20));
    }
    update({ frame: a.frame || 0, t: 0 }, 0);
    return { root, update };
  },
};

// ---------------------------------------------------------------- the doorway between two rooms (and the hatch to outside)
MODELS.shipdoor = {
  make(k, a) {
    const root = k.grp(), still = k.grp(), hatch = k.grp(), D = 9;
    const outer = archPts(10.2, 33.2, 7.4), inner = archPts(6.4, 29.4, 4.4).reverse();
    still.add(shade(k.slab(outer.concat(inner), D, ORG, { bevel: 0.7, rough: 0.4 }), '#ffa63c', '#cf5f18', 'x'));
    const line = (hw, top, r, rad, col, z, o = {}) => k.tube(archPts(hw, top, r, 0.9, 6).map(([x, y]) => [x, y, z]), rad, col, { seg: 60, rough: 0.4, ...o });
    still.add(line(8.75, 31.75, 6.1, 0.5, CREAM, D / 2 + 0.05), line(8.75, 31.75, 6.1, 0.5, CREAM, -D / 2 - 0.05));
    for (const y of [24, 17, 10, 3.4]) for (const x of [-8.3, 8.3]) still.add(k.ball(0.75, '#ffe2b0', { at: [x, y, D / 2 + 0.3], rough: 0.3, metal: 0.4, seg: 8 }));
    still.add(k.box(5.6, 2.8, 2, CREAM, { r: 0.9, at: [0, 31.3, D / 2 + 0.5], rough: 0.4 }));
    for (const x of [-8.3, 8.3]) still.add(k.box(4.6, 1.7, D + 1.6, STEEL, { r: 0.5, at: [x, 0.85, 0], rough: 0.3, metal: 0.7 }));
    still.add(k.box(12.4, 0.5, D - 1, STEEL, { at: [0, 0.25, 0], rough: 0.35, metal: 0.7 }));
    fuse(still);
    const bulbM = k.mat(GREEN, { glow: 1, rough: 0.2, own: true }), bulb = k.ball(1, GREEN, { mat: bulbM, s: [1, 1, 0.7], at: [0, 31.3, D / 2 + 1.5], seg: 12, shadow: false });
    // the hatch to outside: daylight in the doorway, a ring of light round it, and a lamp of that colour
    const skyM = k.mat('#000000', { glowColor: '#9fe8ff', glow: 1, opacity: 0.5, own: true, side: 2 }), rimM = k.mat('#ffffff', { glowColor: '#9fe8ff', glow: 1.6, own: true });
    const pane = k.slab(archPts(6.5, 29.5, 4.5), 0.3, '#000000', { mat: skyM, bevel: 0.05, at: [0, 0, -D / 2 + 1.2], shadow: false }); pane.renderOrder = 1;
    hatch.add(pane, line(6.15, 29.15, 4.2, 0.4, '#ffffff', 0, { mat: rimM, shadow: false }));
    const light = k.lamp('#9fe8ff', 0, 50, { at: [0, 17, D / 2 + 5] });
    root.add(still, bulb, hatch, light);
    let cur;
    const tint = (v) => {
      v = v === undefined || v === null || v === 0xffffff ? null : v;
      if (v === cur) return; cur = v;
      hatch.visible = v !== null; light.userData.lamp.strength = v !== null ? 0.5 : 0;
      if (v !== null) { for (const m of [skyM, rimM, bulbM]) m.emissive.set(v); bulbM.color.set(v); light.userData.lamp.color.set(v); }
      else { bulbM.color.set(GREEN); bulbM.emissive.set(GREEN); }
    };
    function update(s, dt) {
      tint(s.tint);
      const t = s.t || 0;
      bulbM.emissiveIntensity = 0.5 + 0.12 * Math.sin(t * 2.4);
      if (cur !== null) { skyM.opacity = 0.42 + 0.1 * Math.sin(t * 1.7); rimM.emissiveIntensity = 0.7 + 0.2 * Math.sin(t * 1.7 + 1); light.userData.lamp.strength = 0.5 + 0.06 * Math.sin(t * 1.7); }
    }
    update({ tint: a.tint, t: 0 }, 0);
    return { root, update };
  },
};

// ---------------------------------------------------------------- a hero's bed
MODELS.bunk = {
  make(k, a) {
    const root = k.grp(), frame = '#f07a14', dk = k.darken('#f07a14', 0.3), blanket = '#5b78e0', D = 18, star = (r, x, y, z, rot) => k.slab(starPts(r, r * 0.45), 0.5, '#ffe14d', { bevel: 0.15, at: [x, y, z], rot, rough: 0.4 });
    for (const x of [-12.8, 13]) for (const z of [-6.6, 6.6]) root.add(k.box(2.8, 5.4, 2.8, dk, { r: 0.7, at: [x, 2.7, z], rough: 0.5 }));
    root.add(k.box(3.8, 17.2, D, frame, { r: 1.6, at: [-14.3, 11, 0], rough: 0.4 }), k.box(3.4, 12.2, D, frame, { r: 1.5, at: [14.5, 8.5, 0], rough: 0.4 }), k.box(29, 4.8, D - 0.6, k.darken(frame, 0.08), { r: 1.5, at: [0.1, 5.8, 0], rough: 0.4 }));
    root.add(k.box(26.6, 5.6, D - 1.6, '#fff8ea', { r: 2.3, at: [0.1, 9.6, 0], rough: 0.8 }), k.ball(1, '#ffffff', { s: [4.8, 2.7, 6.6], at: [-8.2, 13.3, 0], rough: 0.85 }));
    root.add(k.box(18, 7.6, D - 0.9, blanket, { r: 1.9, at: [5, 10.1, 0], rough: 0.75 }), k.box(4.4, 8.2, D - 0.7, '#d6e2ff', { r: 1.7, at: [-7.4, 10.1, 0], rough: 0.75 }));
    const zf = (D - 0.9) / 2 + 0.1;
    root.add(star(1.7, -0.6, 10, zf, [0, 0, 0.2]), star(1.2, 5, 11, zf, [0, 0, -0.3]), star(1.5, 9, 9, zf, [0, 0, 0.5]), star(1.6, 2, 14, 3.4, [-QUARTER, 0, 0.3]), star(1.2, 9.6, 14, -1.6, [-QUARTER, 0, -0.4]), star(1.3, 5.6, 14, -5.6, [-QUARTER, 0, 0.9]));
    root.add(k.ball(0.7, '#ff9db8', { s: [1, 1, 0.4], at: [2.4, 8.2, zf], seg: 8 }), k.ball(0.6, '#9fe6ff', { s: [1, 1, 0.4], at: [-3.4, 12, zf], seg: 8 }), k.ball(0.7, '#ff9db8', { s: [1, 0.4, 1], at: [6.4, 13.95, 1.4], seg: 8 }), k.ball(0.6, '#9fe6ff', { s: [1, 0.4, 1], at: [0, 13.95, -3], seg: 8 }));
    fuse(root);
    return { root };
  },
};

// ---------------------------------------------------------------- Boulder's beanbag
MODELS.beanbag = {
  make(k, a) {
    const root = k.grp(), col = '#93796a', lump = (sx, sy, sz, x, y, z) => shade(k.ball(1, col, { s: [sx, sy, sz], at: [x, y, z], rough: 0.85, seg: 22 }), '#6c574b', '#b39683');
    root.add(lump(10.3, 5.2, 8.6, 0, 5.2, 0), lump(6, 6.5, 7.2, -4.4, 7, -0.6), lump(6, 7, 7.2, 4.6, 7.4, -0.6), lump(7.6, 4.4, 5, 0, 4.6, 4.4));
    root.add(k.ball(0.75, '#57463c', { at: [0.2, 10.9, 3], s: [1, 0.7, 1], rough: 0.5, seg: 10 }));
    // the seams of the cloth: lines that lie on the lumps, found by looking outwards from the middle
    const L = [[10.3, 5.2, 8.6, 0, 5.2, 0], [6, 6.5, 7.2, -4.4, 7, -0.6], [6, 7, 7.2, 4.6, 7.4, -0.6], [7.6, 4.4, 5, 0, 4.6, 4.4]];
    const skin = (o, d) => {
      let far = 0;
      for (const [sx, sy, sz, x, y, z] of L) {
        const px = (o[0] - x) / sx, py = (o[1] - y) / sy, pz = (o[2] - z) / sz, qx = d[0] / sx, qy = d[1] / sy, qz = d[2] / sz;
        const A = qx * qx + qy * qy + qz * qz, B = 2 * (px * qx + py * qy + pz * qz), C = px * px + py * py + pz * pz - 1, disc = B * B - 4 * A * C;
        if (disc >= 0) far = Math.max(far, (-B + Math.sqrt(disc)) / (2 * A));
      }
      return [o[0] + d[0] * (far + 0.08), o[1] + d[1] * (far + 0.08), o[2] + d[2] * (far + 0.08)];
    };
    const seam = (xc, lean) => { const pts = []; for (let i = 0; i <= 12; i++) { const f = 1.75 - (i / 12) * 2.05; pts.push(skin([xc, 4.4, 0], [lean * Math.sin(f), Math.sin(f), Math.cos(f)])); } return k.tube(pts, 0.17, '#6a564a', { rough: 0.9, seg: 36 }); };
    root.add(seam(0.2, 0), seam(-5.8, -0.16), seam(6.2, 0.16));
    fuse(root, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }));
    return { root };
  },
};

// ---------------------------------------------------------------- the GPS: a screen on a stand that shows the way
MODELS.gps = {
  make(k, a) {
    const root = k.grp(), still = k.grp(), on = k.grp(), sy = 22.7, zs = 3.1;
    still.add(k.box(14, 3, 9, IRON, { r: 1.3, at: [0, 1.5, 0], rough: 0.42, metal: 0.6 }), k.cyl(1.2, 1.6, 11, STEEL, { at: [0, 8.4, 0], rough: 0.3, metal: 0.7, seg: 14 }));
    still.add(k.box(24, 19.6, 5.6, ORG, { r: 2.6, at: [0, sy, 0], rough: 0.36 }), k.box(15, 11.5, 4, '#d96a10', { r: 1.8, at: [0, sy - 0.4, -3.6], rough: 0.4 }), k.box(21.2, 16.8, 0.8, CREAM, { r: 0.4, at: [0, sy, 2.6], rough: 0.4 }));
    fuse(still);
    // the map on the screen: a cloud where we are, a dotted way, the storm fortress at the end of it
    const way = (t) => [7.6 + 11 * t, 14.4 - 6.6 * t - Math.sin(t * Math.PI) * 2.4];
    const screen = k.decal(19.2, 14.8, (c, w, h) => {
      const ox = 3.4, oy = 3.9, r = 1.7;
      c.beginPath(); c.moveTo(r, 0); c.lineTo(w - r, 0); c.arcTo(w, 0, w, r, r); c.lineTo(w, h - r); c.arcTo(w, h, w - r, h, r); c.lineTo(r, h); c.arcTo(0, h, 0, h - r, r); c.lineTo(0, r); c.arcTo(0, 0, r, 0, r); c.closePath();
      c.fillStyle = '#0f3a40'; c.fill(); c.save(); c.clip();
      const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, 9.6); g.addColorStop(0, 'rgba(73,224,208,0.42)'); g.addColorStop(1, 'rgba(73,224,208,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.lineWidth = 0.22; c.strokeStyle = 'rgba(120,230,220,0.32)'; c.beginPath();
      for (let x = 6.6; x < 22; x += 3.2) { c.moveTo(x - ox, 0); c.lineTo(x - ox, h); } for (let y = 7; y < 18; y += 3.2) { c.moveTo(0, y - oy); c.lineTo(w, y - oy); } c.stroke();
      c.fillStyle = '#ffe98a'; for (let i = 1; i < 7; i++) { const [x, y] = way(i / 7.4); c.beginPath(); c.arc(x - ox, y - oy, 0.55, 0, 7); c.fill(); }
      c.fillStyle = '#ffffff'; c.strokeStyle = '#5fa8c8'; c.lineWidth = 0.3; [[5.6, 15.2, 1.25], [8.8, 15.3, 1.15], [7.2, 14.4, 1.6]].forEach(([x, y, q]) => { c.beginPath(); c.arc(x - ox, y - oy, q, 0, 7); c.fill(); });
      const v = c.createRadialGradient(19.4 - ox, 8.6 - oy, 0, 19.4 - ox, 8.6 - oy, 3.8); v.addColorStop(0, 'rgba(160,92,255,0.6)'); v.addColorStop(1, 'rgba(160,92,255,0)'); c.fillStyle = v; c.fillRect(0, 0, w, h);
      c.fillStyle = '#3b2a63'; c.strokeStyle = '#c79bff'; c.lineWidth = 0.3;
      [[18, 6.4, 2.8, 6.4], [17.6, 5.2, 0.9, 1.5], [19, 5.2, 0.9, 1.5], [20.4, 5.2, 0.9, 1.5]].forEach(([x, y, ww, hh]) => { c.fillRect(x - ox, y - oy, ww, hh); c.strokeRect(x - ox, y - oy, ww, hh); });
      c.restore();
    }, { px: 16, glow: 0.62, rough: 0.2, at: [0, sy, zs] });
    // where the jet is: a red dot on the way; on the second picture it is big and has a ring round it
    const [hx, hy] = way(0.4), dotM = k.mat('#c9463c', { rough: 0.25, own: true }); dotM.emissive = new THREE.Color('#ff4a36'); dotM.emissiveIntensity = 0.2;
    const dot = k.ball(1, '#c9463c', { mat: dotM, s: [1, 1, 0.5], at: [hx - 13, 34 - hy, zs + 0.1], seg: 12, shadow: false });
    const ringM = k.mat('#ffb3a8', { glow: 1.4, own: true, opacity: 0.99 }), ring = k.torus(2.3, 0.22, '#ffb3a8', { mat: ringM, at: [hx - 13, 34 - hy, zs + 0.2], shadow: false });
    on.add(ring);
    const glass = k.box(19.2, 14.8, 0.3, '#ffffff', { r: 0.1, at: [0, sy, zs + 0.5], opacity: 0.1, rough: 0.03, shadow: false });
    root.add(still, screen, dot, on, glass);
    const flip = twoFrames(null, on);
    let big = 0;
    function update(s, dt) {
      const f = (s.frame || 0) === 1, t = s.t || 0;
      flip(f);
      big = dt > 0 ? ease(big, f ? 1 : 0, 14, dt) : f ? 1 : 0;
      dot.scale.set(1 + 0.45 * big, 1 + 0.45 * big, 0.5); dotM.emissiveIntensity = 0.2 + 0.5 * big;
      const p = (t * 1.6) % 1; ring.scale.setScalar(0.7 + 0.6 * p); ringM.opacity = 0.95 * (1 - p * 0.7);
      screen.material.emissiveIntensity = 0.31 + 0.025 * Math.sin(t * 9) + 0.03 * big;
    }
    update({ frame: a.frame || 0, t: 0 }, 0);
    return { root, update };
  },
};

// ---------------------------------------------------------------- the pilot's seat, the wheel, the dashboard and the windscreen
MODELS.pilotseat = {
  make(k, a) {
    const root = k.grp(), still = k.grp(), seat = '#4a78d8', SM = { rough: 0.3, metal: 0.7 }, ZW = 9.2, zf = 9.2;
    // the chair, facing right
    still.add(k.cyl(6.6, 7.2, 1.6, IRON, { at: [-12, 0.8, 0], rough: 0.42, metal: 0.6, seg: 22 }), k.cyl(1.6, 1.8, 5.8, STEEL, { at: [-12, 4.4, 0], ...SM, seg: 14 }));
    still.add(k.box(19.6, 6.4, 15, seat, { r: 2.9, at: [-12, 10.4, 0], rough: 0.5 }), k.box(7.8, 26, 14, seat, { r: 2.8, at: [-19, 22.4, 0], rot: [0, 0, 0.11], rough: 0.5 }));
    still.add(k.ball(1, k.lighten(seat, 0.12), { s: [4.2, 3.5, 5.4], at: [-20.7, 35.6, 0], rot: [0, 0, 0.15], rough: 0.5 }), k.box(0.8, 17, 9, k.lighten(seat, 0.16), { r: 0.4, at: [-15.4, 22.6, 0], rot: [0, 0, 0.11], rough: 0.5 }));
    for (const z of [-7.4, 7.4]) still.add(k.box(11, 2.7, 2.7, GOLD, { r: 1.3, at: [-12.2, 18.4, z], rough: 0.3, metal: 0.3 }), k.cyl(0.7, 0.7, 4.4, STEEL, { at: [-9.8, 15.4, z], ...SM, seg: 8 }));
    // the dashboard: an orange block with a sloping cream top
    still.add(shade(k.slab([[9.6, 0.2], [27.2, 0.2], [27.2, 19], [8, 16]], 18, ORG, { bevel: 0.8, rough: 0.4 }), '#d96a10', '#ff9a30'), k.slab([[3.4, 16.4], [7.4, 13], [27.4, 17.8], [26.8, 21.4]], 19.6, CREAM, { bevel: 0.7, rough: 0.4 }));
    still.add(k.tube([[15.6, 19.4, 4], [14.2, 25.4, 4]], 0.65, STEEL, { ...SM, seg: 4 }), k.ball(1.6, RED, { at: [14.2, 25.6, 4], rough: 0.2, seg: 14 }), k.tube([[20.6, 20.4, -2], [21.6, 26, -2]], 0.65, STEEL, { ...SM, seg: 4 }), k.ball(1.6, GOLD, { at: [21.6, 26.2, -2], rough: 0.2, seg: 14 }));
    still.add(k.box(7.6, 5.6, 0.6, '#0f3a40', { r: 0.3, at: [14.8, 10.4, zf], rough: 0.25 }), k.box(6.8, 5.6, 0.6, '#0f3a40', { r: 0.3, at: [22.4, 11.4, zf], rough: 0.25 }), k.cyl(2.7, 2.7, 0.9, CREAM, { rot: [QUARTER, 0, 0], at: [21.8, 5, zf], seg: 20, rough: 0.4 }));
    // the wheel on its column
    still.add(k.tube([[7.6, 15.2, 0], [1.6, 18.1, 0]], 1, IRON, { rough: 0.42, metal: 0.6, seg: 4 }));
    const wheel = k.grp({ at: [0.8, 18.6, 0], rot: [0, 0, -0.435] }, k.torus(4.7, 0.85, DARK, { rot: [0, QUARTER, 0], rough: 0.35 }), k.box(0.7, 9, 0.8, DARK, { rough: 0.4 }), k.box(0.7, 0.8, 9, DARK, { rough: 0.4 }), k.ball(1.2, IRON, { rough: 0.4, metal: 0.6, seg: 10 }));
    still.add(wheel);
    // the windscreen: two orange hoops with glass between them
    const arc = [[-7, 41], [13, 42.4], [24.4, 35], [25.6, 18.6]];
    for (const z of [-ZW, ZW]) still.add(k.tube(arc.map(([x, y]) => [x, y, z]), 1.25, ORG, { rough: 0.35, seg: 40 }));
    still.add(k.cyl(1.1, 1.1, ZW * 2, ORG, { rot: [QUARTER, 0, 0], at: [-7, 41, 0], rough: 0.35, seg: 12 }), k.cyl(1.1, 1.1, ZW * 2, ORG, { rot: [QUARTER, 0, 0], at: [20.4, 38.6, 0], rough: 0.35, seg: 12 }));
    fuse(still); root.add(still);
    const curve = new THREE.CatmullRomCurve3(arc.map(([x, y]) => new THREE.Vector3(x, y, 0))), cp = curve.getPoints(24), v = [];
    for (let i = 0; i < cp.length - 1; i++) { const p = cp[i], q = cp[i + 1]; v.push(p.x, p.y, ZW, q.x, q.y, ZW, q.x, q.y, -ZW, p.x, p.y, ZW, q.x, q.y, -ZW, p.x, p.y, -ZW); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); gg.computeVertexNormals();
    const glassM = k.mat('#bfe6ff', { opacity: 0.22, rough: 0.05, side: 2 }), front = new THREE.Mesh(gg, glassM); front.castShadow = false; front.receiveShadow = false; root.add(front);
    const pane = clean(cp.map((p) => [p.x, p.y]).concat([[5, 16.6]]));
    for (const z of [-ZW, ZW]) root.add(k.slab(pane, 0.3, '#bfe6ff', { mat: glassM, bevel: 0.05, at: [0, 0, z], shadow: false }));
    for (const q of [[[7.5, 41.4], [11.6, 41.7], [8.5, 17], [4.9, 16.8]], [[14.5, 40.8], [16.5, 40], [13, 17.8], [11.6, 17.6]]]) root.add(k.slab(q, 0.2, '#ffffff', { bevel: 0.03, at: [0, 0, ZW + 0.3], opacity: 0.3, rough: 0.05, shadow: false }));
    // what is lit on the dashboard
    const lineM = k.mat('#7dff9a', { glow: 1.2, own: true }), zig = k.tube([[12.2, 9.4, zf + 0.4], [13.8, 11.2, zf + 0.4], [15, 9.9, zf + 0.4], [17.3, 11.7, zf + 0.4]], 0.24, '#7dff9a', { mat: lineM, seg: 24, shadow: false });
    const dial2 = k.torus(1.05, 0.34, '#49e0d0', { at: [22.4, 11.4, zf + 0.4], glow: 1.1, shadow: false });
    const tiny = [['#ffc928', 12.6], ['#3f8cff', 15.4]].map(([c, x]) => k.ball(0.95, c, { at: [x, 5, zf + 0.2], s: [1, 1, 0.7], glow: 0.7, rough: 0.2, seg: 10, shadow: false }));
    const bigM = k.mat('#2c6e40', { rough: 0.15, own: true }); bigM.emissive = new THREE.Color('#3fe06a'); bigM.emissiveIntensity = 0;
    const big = k.ball(1.9, '#2c6e40', { mat: bigM, s: [1, 1, 0.7], at: [21.8, 5, zf + 0.5], seg: 16, shadow: false });
    root.add(zig, dial2, ...tiny, big);
    let cur = -1, lit = 0;
    function update(s, dt) {
      const f = (s.frame || 0) === 1 ? 1 : 0, t = s.t || 0;
      if (f !== cur) { cur = f; bigM.color.set(f ? '#3fe06a' : '#2c6e40'); }
      lit = dt > 0 ? ease(lit, f, 10, dt) : f;
      bigM.emissiveIntensity = lit * (0.55 + 0.15 * Math.sin(t * 5)); big.scale.set(1 + 0.08 * lit, 1 + 0.08 * lit, 0.7);
      lineM.emissiveIntensity = 0.5 + 0.2 * Math.sin(t * 6);
    }
    update({ frame: a.frame || 0, t: 0 }, 0);
    return { root, update };
  },
};

// ---------------------------------------------------------------- Boulder's vending machine (picture 1: somebody emptied it)
MODELS.vending = {
  make(k, a) {
    const root = k.grp(), still = k.grp(), full = k.grp(), empty = k.grp(), body = '#e04a3a', zf = 7.5;
    const rect = (x0, y0, x1, y1, r) => rounded([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, 4);
    for (const x of [-9.5, 9.5]) still.add(k.box(4, 3, 12, DARK, { r: 0.8, at: [x, 1.5, 0], rough: 0.5 }));
    still.add(k.box(27, 41.4, 9.4, body, { r: 2, at: [0, 22.3, -2.8], rough: 0.36 }));
    still.add(k.slab(rect(-13.5, 1.6, 13.5, 43, 3), 6, body, { bevel: 0.9, rough: 0.36, holes: [rect(-11.6, 11, 5, 36.8, 1.6).reverse()], at: [0, 0, zf - 3] }));
    // the sign on top with its four little lights, the panel with the coin slot and the buttons, the tray at the bottom
    still.add(k.box(23.6, 3.4, 0.9, CREAM, { r: 0.45, at: [0, 39.9, zf + 0.2], rough: 0.4 }), k.box(5.8, 25.8, 0.9, '#bb3328', { r: 0.45, at: [9.3, 23.9, zf + 0.2], rough: 0.4 }));
    still.add(k.box(2.8, 3.8, 0.7, STEEL, { r: 0.3, at: [9.3, 32.9, zf + 0.7], rough: 0.3, metal: 0.7 }), k.box(0.5, 1.9, 0.3, DARK, { at: [9.3, 32.9, zf + 1.1] }), k.box(3.2, 3.4, 0.5, DARK, { r: 0.25, at: [9.3, 14.5, zf + 0.6], rough: 0.5 }));
    for (let i = 0; i < 6; i++) still.add(k.ball(0.75, CREAM, { at: [8.3 + (i % 2) * 2, 28.4 - Math.floor(i / 2) * 2.2, zf + 0.7], s: [1, 1, 0.7], rough: 0.3, seg: 8 }));
    still.add(k.box(15.6, 5.4, 1, DARK, { r: 0.5, at: [-2.8, 6.5, zf + 0.2], rough: 0.45 }), k.box(13.2, 2.6, 0.6, '#465078', { r: 0.3, at: [-2.8, 6.9, zf + 0.65], rot: [0.2, 0, 0], rough: 0.3 }));
    // the shelves behind the glass
    [30.7, 24.4, 18.1, 11.8].forEach((y) => still.add(k.box(17, 1, 5.4, STEEL, { at: [-3.3, y - 0.5, 4.1], rough: 0.3, metal: 0.7 })));
    fuse(still);
    full.add(shade(k.box(16.8, 26, 0.4, '#f5fcff', { at: [-3.3, 23.9, 1.9] }), '#cfe6f5', '#f5fcff'));
    [30.7, 24.4, 18.1, 11.8].forEach((y, r) => { for (let i = 0; i < 4; i++) { const sn = snack(k, r, 3.2, 4.9, SNACK[(i * 3 + r * 5) % 8]); sn.position.set(-8.9 + i * 3.85, y, 4.6); full.add(sn); } });
    fuse(full);
    empty.add(shade(k.box(16.8, 26, 0.4, '#dfe9f2', { at: [-3.3, 23.9, 1.9] }), '#9fb0c2', '#d5dfe9'));
    fuse(empty);
    const glass = k.box(16.6, 25.8, 0.3, '#eaf8ff', { at: [-3.3, 23.9, zf - 0.6], opacity: 0.16, rough: 0.03, shadow: false });
    const streak = k.slab([[-10.2, 36.6], [-6.2, 36.6], [-9.8, 11.2], [-11.4, 11.2]], 0.15, '#ffffff', { bevel: 0.02, at: [0, 0, zf - 0.3], opacity: 0.3, rough: 0.05, shadow: false });
    const lampM = k.mat(GREEN, { glow: 1, rough: 0.2, own: true }), lampB = k.ball(1.05, GREEN, { mat: lampM, at: [9.3, 19.4, zf + 0.6], s: [1, 1, 0.7], seg: 12, shadow: false });
    const dots = ['#ffc928', '#3fc45a', '#3f8cff', '#ff6fa8'].map((c, i) => k.ball(0.9, c, { mat: k.mat(c, { glow: 0.6, rough: 0.2, own: true }), at: [-4.8 + i * 3.2, 39.9, zf + 0.7], s: [1, 1, 0.7], seg: 10, shadow: false }));
    root.add(still, full, empty, glass, streak, lampB, ...dots);
    const flip = twoFrames(full, empty);
    function update(s, dt) {
      const f = (s.frame || 0) === 1, t = s.t || 0;
      if (flip(f)) { lampM.color.set(f ? SIGNAL : GREEN); lampM.emissive.set(f ? '#ff2a1a' : GREEN); }
      lampM.emissiveIntensity = f ? 0.15 + 0.7 * (Math.sin(t * 6) > 0 ? 1 : 0) : 0.5;
      dots.forEach((d, i) => { d.material.emissiveIntensity = f ? 0.03 : 0.12 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 4 - i * 1.5), 2); }); // the lights run along the sign while there is something to sell
    }
    update({ frame: a.frame || 0, t: 0 }, 0);
    return { root, update };
  },
};

// ---------------------------------------------------------------- Boulder's cupboard (picture 0: it will not quite shut; picture 1: open, and full of snacks)
MODELS.cabinet = {
  make(k, a) {
    const root = k.grp(), still = k.grp(), shut = k.grp(), open = k.grp(), door = '#cf8d4e', dk = k.darken(WOOD, 0.35), r = k.rng(77);
    const zb = -11.5, zf = 1.5, zm = (zb + zf) / 2, D = zf - zb, W = { rough: 0.6 };
    for (const x of [-9.2, 9.2]) still.add(k.box(3.6, 3, D - 3, dk, { r: 0.8, at: [x, 1.5, zm], ...W }));
    // the carcass: a back, two sides, a bottom, a top, dark inside; a lighter board on top
    still.add(k.box(26, 39.4, 1.2, '#4a2f1c', { at: [0, 21.9, zb + 0.6], ...W }), k.box(26, 1.6, D, WOOD, { at: [0, 3, zm], ...W }), k.box(26, 1.6, D, WOOD, { at: [0, 40.8, zm], ...W }));
    for (const x of [-12.1, 12.1]) still.add(k.box(1.8, 39.4, D, WOOD, { r: 0.5, at: [x, 21.9, zm], ...W }));
    still.add(k.box(28, 3.2, D + 1.6, k.lighten(WOOD, 0.15), { r: 1.2, at: [0, 41.6, zm], ...W }));
    for (const y of [16, 28.4]) still.add(k.box(22.6, 1, D - 1.6, WOOD, { at: [0, y - 0.5, zm - 0.2], ...W }));
    // snacks on all three shelves, a row standing at the back and a row leaning in front of it
    [[28.4, 39.6], [16, 27.4], [3.8, 15]].forEach(([y0, y1], row) => {
      for (let i = 0; i < 6; i++) { const h = (y1 - y0) * (0.72 + r() * 0.24), sn = snack(k, Math.floor(r() * 4), 3.3, h, SNACK[Math.floor(r() * 8)]); sn.position.set(-8.7 + i * 3.5, y0, zm - 2.6); still.add(sn); }
      for (let i = 0; i < 5; i++) { const h = (y1 - y0) * (0.4 + r() * 0.16), sn = snack(k, row + i + 1, 3.3, h, SNACK[(i * 3 + row * 2 + 1) % 8]); sn.position.set(-7.3 + i * 4, y0, zm + 2.2); sn.rotation.z = (r() - 0.5) * 0.7; sn.rotation.y = (r() - 0.5) * 0.8; still.add(sn); }
    });
    fuse(still);
    // a door: hung on its outer edge, with a raised panel and a knob. sx: -1 the left one, 1 the right one
    const mkDoor = (sx) => {
      const g = k.grp({ at: [sx * 12.6, 0, zf + 0.7] });
      g.add(k.box(12.2, 35.4, 1.3, door, { r: 0.6, at: [-sx * 6.1, 21.9, 0], rough: 0.5 }), k.box(7.4, 30.4, 1, k.lighten(door, 0.1), { r: 0.5, at: [-sx * 6.3, 21.9, 0.6], rough: 0.45 }), k.ball(1.25, GOLD, { at: [-sx * 10.6, 21.6, 1.3], rough: 0.25, metal: 0.4, seg: 12 }));
      fuse(g); g.userData.live = true; g.userData.sx = sx;
      return g;
    };
    // shut: the doors are pushed apart by what is behind them; a string holds the knobs together; snacks peek through the gap
    const shutDoors = [mkDoor(-1), mkDoor(1)], cord = k.cyl(0.22, 0.22, 4.4, '#7a4a22', { rot: [0, 0, QUARTER], at: [0, 21.6, zf + 3.6], rough: 0.8, seg: 6 });
    const peek = k.grp({ at: [0, 0, zf + 0.6] });
    [[0, 3.4, 4.6, '#ffc928', 17.6, -0.1], [2, 2.6, 4.2, '#3f8cff', 10.6, 0.12], [1, 2.8, 4.4, '#e8433a', 29, 0.2]].forEach(([kind, w, h, c, y, rot]) => { const sn = snack(k, kind, w, h, c); sn.position.set(0, y, 0); sn.rotation.z = rot; peek.add(sn); });
    peek.add(k.ball(1.4, '#ff6fa8', { at: [0.1, 25.6, 0.4], rough: 0.25, seg: 12 }), k.ball(1.2, '#35c9c0', { at: [-0.1, 35, 0.2], rough: 0.25, seg: 12 }));
    fuse(peek); peek.userData.live = true;
    shut.add(...shutDoors, cord, peek);
    // open: the doors stand wide, snacks hang out over the edges and lie on the floor
    const openDoors = [mkDoor(-1), mkDoor(1)]; openDoors.forEach((d) => { d.rotation.y = d.userData.sx * 1.92; });
    const mess = k.grp();
    const put = (g, x, y, z, rx, ry, rz) => { g.position.set(x, y, z); g.rotation.set(rx, ry, rz); mess.add(g); return g; };
    put(snack(k, 0, 4.4, 5.6, '#3fc45a'), -11.4, 9.4, zf + 2.4, 0.5, 0.3, 0.5);
    put(snack(k, 0, 4.4, 5.6, '#ff8a1c'), 10.6, 20.4, zf + 1.6, 0.6, -0.2, -0.45);
    put(snack(k, 2, 2.8, 6, '#a05cff'), 9.6, 31.6, zf + 1.4, 0.5, 0, -0.9);
    put(snack(k, 3, 3, 6, '#35c9c0'), -10.6, 29.6, zf + 1.6, 0.6, 0, 0.7);
    put(snack(k, 1, 3.4, 5.2, '#e8433a'), 5.8, 1.7, zf + 6.4, 0, 0.4, QUARTER);
    put(snack(k, 1, 3.4, 5.2, '#3f8cff'), -7, 1.7, zf + 4.6, 0, -0.5, QUARTER);
    put(snack(k, 3, 3, 6, '#ff6fa8'), 1.2, 1.5, zf + 3.4, 0, 1.1, QUARTER);
    put(sweet(k, 1.15, '#ff6fa8'), 1.6, 1.15, zf + 8.6, 0, 0.5, 0); put(sweet(k, 1.05, '#ffc928'), -11.4, 1.05, zf + 7, 0, -0.4, 0); put(sweet(k, 1.05, '#35c9c0'), 12.4, 1.05, zf + 4.4, 0, 0.3, 0); put(sweet(k, 1.1, '#e8433a'), -3.2, 1.1, zf + 9.4, 0, 1.2, 0);
    fuse(mess);
    // ...and every now and then another one tumbles out
    const fallers = [snack(k, 1, 3.2, 4.8, '#ffc928'), sweet(k, 1.2, '#a05cff'), snack(k, 0, 3.6, 4.6, '#3f8cff')].map((g, i) => { const h = k.grp({}, g); g.position.y = -2; fuse(h); h.userData.live = true; h.userData.i = i; open.add(h); return h; });
    open.add(...openDoors, mess);
    root.add(still, shut, open);
    const flip = twoFrames(shut, open);
    function update(s, dt) {
      const f = (s.frame || 0) === 1, t = s.t || 0;
      flip(f);
      if (!f) {
        const push = Math.pow(Math.max(0, Math.sin(t * 1.9)), 6), rattle = push * Math.sin(t * 38) * 0.035; // it swells, rattles, and settles again
        shutDoors.forEach((d) => { d.rotation.y = d.userData.sx * (0.2 + 0.07 * push + rattle); });
        cord.scale.y = 1 + 0.1 * push; peek.position.z = zf + 0.6 + 0.9 * push; peek.rotation.z = rattle * 0.6;
      } else {
        fallers.forEach((h) => {
          const i = h.userData.i, p = ((t + i * 1.37) % 4.1) / 4.1, x0 = [-4, 5, 0.5][i], y0 = [30, 18, 30][i], fall = Math.min(1, p / 0.2), rest = p < 0.2 ? 0 : (p - 0.2) / 0.8;
          const y = Math.max(1.6, y0 - (y0 - 1.6) * fall * fall) + (p >= 0.2 && p < 0.3 ? Math.sin(((p - 0.2) / 0.1) * Math.PI) * 2.2 : 0);
          h.position.set(x0 + fall * [2.5, -2, 1.5][i], y, zf + 1.5 + fall * (5 + i * 1.6));
          h.rotation.set(fall * 2.2 + i, 0.4 * i, fall * (i % 2 ? -3.4 : 3.4) + (p >= 0.2 ? QUARTER : 0));
          h.scale.setScalar(p < 0.04 ? p / 0.04 : rest > 0.8 ? Math.max(0.001, (1 - rest) / 0.2) : 1);
        });
      }
    }
    update({ frame: a.frame || 0, t: 0 }, 0);
    return { root, update };
  },
};
