// The small things: what the heroes pick up, what they shoot, the villain's magic, what wraps a caught creature,
// and the clouds, lightning and pops of the flying part. Each is the 3D toy of a flat picture of the same name
// (src/sky/art_items.js and art_ship.js): same shapes, same colours.
import { THREE, TAU, clamp, lerp } from './kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------------------------------------------------------------- helpers
const GEO = new Map();
/** A shape that is built once and used by every copy of a model. */
const G = (key, make) => { let g = GEO.get(key); if (!g) { g = make(); GEO.set(key, g); } return g; };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const hex = (n) => '#' + (n & 0xffffff).toString(16).padStart(6, '0');
const M4 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);

/** Join every mesh under `root` into one shape (whatever their materials are). */
function fuse(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), gs = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(M4.multiplyMatrices(inv, o.matrixWorld)); gs.push(g);
  });
  const g = mergeGeometries(gs); gs.forEach((q) => q.dispose());
  return g;
}
/** A mesh of a ready shape in a kit material. */
function meshOf(k, g, color, o = {}) {
  const m = new THREE.Mesh(g, k.mat(color, o)), lit = (o.glow ?? 0) < 1.5 && (o.opacity ?? 1) > 0.6;
  m.castShadow = o.shadow !== false && lit; m.receiveShadow = o.shadow !== false && lit;
  return k.place(m, o);
}
/** A smooth pipe through points [[x, y, z], ...]; `rad` is a number or (0..1 along it) => number. */
function pipeGeo(pts, rad, sides = 6) {
  const n = pts.length, P = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2] || 0)), pos = [], idx = [];
  const T = new THREE.Vector3(), N = new THREE.Vector3(0, 0, 1), B = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    T.subVectors(P[Math.min(i + 1, n - 1)], P[Math.max(i - 1, 0)]).normalize();
    if (i === 0 && Math.abs(T.z) > 0.9) N.set(0, 1, 0);
    N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
    const r = typeof rad === 'function' ? rad(i / (n - 1)) : rad;
    for (let j = 0; j < sides; j++) { const a = (j / sides) * TAU, c = Math.cos(a) * r, s = Math.sin(a) * r; pos.push(P[i].x + N.x * c + B.x * s, P[i].y + N.y * c + B.y * s, P[i].z + N.z * c + B.z * s); }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + ((j + 1) % sides), c = a + sides, d = b + sides; idx.push(a, b, c, b, d, c); }
  const c0 = pos.length / 3; pos.push(P[0].x, P[0].y, P[0].z, P[n - 1].x, P[n - 1].y, P[n - 1].z);
  for (let j = 0; j < sides; j++) { const j1 = (j + 1) % sides, e = (n - 1) * sides; idx.push(c0, j1, j, c0 + 1, e + j, e + j1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}
/** A jagged bolt: straight pieces from point to point with round knuckles (lightning must not be smooth). */
function zigGeo(pts, rad, sides = 5) {
  const gs = [], A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion();
  const r = (i) => (typeof rad === 'function' ? rad(i / (pts.length - 1)) : rad);
  for (let i = 0; i < pts.length; i++) {
    A.set(pts[i][0], pts[i][1], pts[i][2] || 0);
    const s = new THREE.SphereGeometry(r(i), sides + 1, 4); s.translate(A.x, A.y, A.z); gs.push(s);
    if (i === pts.length - 1) break;
    B.set(pts[i + 1][0], pts[i + 1][1], pts[i + 1][2] || 0); D.subVectors(B, A);
    const len = D.length(), c = new THREE.CylinderGeometry(r(i + 1), r(i), len, sides, 1, true);
    Q.setFromUnitVectors(UP, D.normalize()); c.applyQuaternion(Q); c.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); gs.push(c);
  }
  const g = mergeGeometries(gs.map((q) => { const t = q.toNonIndexed(); q.dispose(); return t; }));
  return g;
}
/** A drop lying on its side: round nose towards +x (radius R), a tail of length T towards -x. For flames and light bolts. */
function dropGeo(R, T, pw = 1.4, seg = 14) {
  const pts = [], n = 9;
  for (let i = 0; i <= n; i++) { const u = i / n; pts.push(new THREE.Vector2(Math.max(0.001, R * Math.pow(Math.sin((u * Math.PI) / 2), pw)), -T + T * u)); }
  for (let j = 1; j <= 6; j++) { const f = ((j / 6) * Math.PI) / 2; pts.push(new THREE.Vector2(Math.max(0.001, R * Math.cos(f)), R * Math.sin(f))); }
  const g = new THREE.LatheGeometry(pts, seg); g.rotateZ(-Math.PI / 2);
  return g;
}
/** A little four-point twinkle (unit size, facing the camera). */
function twinkle(k, r, o = {}) {
  const g = G('twinkle', () => { const sh = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + Math.PI / 2, q = i % 2 ? 0.2 : 1; if (i) sh.lineTo(Math.cos(a) * q, Math.sin(a) * q); else sh.moveTo(Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ShapeGeometry(sh); });
  const m = new THREE.Mesh(g, light(o.color || '#ffffff', o.glow ?? 1.6, { side: 2 }));
  m.castShadow = false; m.receiveShadow = false; m.scale.setScalar(r); m.userData.r = r;
  if (o.at) m.position.set(o.at[0], o.at[1], o.at[2] || 0);
  return m;
}
/** Paint a shape: fn(x, y, z, nx, ny, nz) => a colour for every corner. */
function paintGeo(g, fn) {
  const p = g.attributes.position, nn = g.attributes.normal, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { c.set(fn(p.getX(i), p.getY(i), p.getZ(i), nn ? nn.getX(i) : 0, nn ? nn.getY(i) : 1, nn ? nn.getZ(i) : 0)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/**
 * See-through stuff with a bright edge (bubbles, ice, magic): the middle is clear and the rim, where you look
 * along the surface, is the most solid and shines in the material's glow colour.
 * userData.rim = [how tight the rim is, how solid the middle is (0..1 of the rim)].
 */
class RimMat extends THREE.MeshStandardMaterial {
  constructor(p) { super(p); this.transparent = true; this.depthWrite = false; }
  onBeforeCompile(sh) {
    const [pw, mid, soft, unlit] = this.userData.rim || [2, 0.2, 0, 0];
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', soft ? `
      float rimF = pow( saturate( abs( dot( normalize( normal ), normalize( vViewPosition ) ) ) ), ${pw.toFixed(2)} );
      outgoingLight = totalEmissiveRadiance;
      diffuseColor.a *= rimF;
      #include <opaque_fragment>` : `
      float rimF = pow( 1.0 - saturate( abs( dot( normalize( normal ), normalize( vViewPosition ) ) ) ), ${pw.toFixed(2)} );
      outgoingLight = ${unlit ? 'totalEmissiveRadiance * mix( ' + unlit.toFixed(2) + ', 1.0, rimF )' : 'totalDiffuse + totalSpecular + totalEmissiveRadiance * rimF'};
      diffuseColor.a = max( diffuseColor.a * mix( ${mid.toFixed(3)}, 1.0, rimF ), saturate( dot( totalSpecular, vec3( 0.45 ) ) ) * opacity );
      #include <opaque_fragment>`);
  }
  customProgramCacheKey() { return 'rim' + (this.userData.rim || []).join('_'); }
}
function rimMat(color, rim, o = {}) {
  const m = new RimMat({ color, roughness: o.rough ?? 0.12, metalness: 0, emissive: rim, emissiveIntensity: o.glow ?? 1.4, opacity: o.opacity ?? 0.6 });
  m.userData.rim = [o.pow ?? 2.2, o.mid ?? 0.2, 0, o.unlit ?? 0];
  return m;
}
/** A soft ball of light: brightest in the middle, nothing at its edge. (Lamps sit in the MIDDLE of what shines, so they light the world and not their own model.) */
function halo(k, r, color, o = {}) {
  const mt = new RimMat({ color: '#000000', roughness: 1, metalness: 0, emissive: color, emissiveIntensity: o.glow ?? 1, opacity: o.opacity ?? 0.5 });
  mt.userData.rim = [o.pow ?? 2, 0, 1]; if (o.add) mt.blending = THREE.AdditiveBlending;
  const m = new THREE.Mesh(G('halo', () => new THREE.SphereGeometry(1, 20, 14)), mt);
  mt.side = THREE.BackSide; // (the far half of the ball: the glow shows round and behind the thing, not over it)
  m.castShadow = false; m.receiveShadow = false; m.scale.setScalar(r); m.renderOrder = -1;
  if (o.at) m.position.set(o.at[0], o.at[1], o.at[2] || 0);
  return m;
}
/**
 * Pure light: not lit by anything, it just has its colour, `power` times as bright.
 * (The stage shows shine about three times brighter than it is set, see DIM in stage.js: 0.35-0.5 is the colour as
 * painted, towards 1 it goes pale, from about 1.25 it blooms and is white-hot. So coloured bodies stay low and only
 * cores, sparkles and lightning are hot. These numbers are the real brightness: they are NOT halved like the kit's glow.)
 */
const LIGHTS = new Map();
function light(color, power = 1, o = {}) {
  const key = [color, power, o.opacity ?? 1, o.side ?? 0].join('|');
  if (!o.own && LIGHTS.has(key)) return LIGHTS.get(key);
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });
  if ((o.opacity ?? 1) < 1) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; }
  if (o.side === 2) m.side = THREE.DoubleSide; else if (o.side === 1) m.side = THREE.BackSide;
  if (!o.own) LIGHTS.set(key, m);
  return m;
}
/** A mesh of pure light from a ready shape. */
const lit = (g, color, power, o = {}) => { const m = noShadow(new THREE.Mesh(g, light(color, power, o))); if (o.at) m.position.set(o.at[0], o.at[1], o.at[2] || 0); return m; };
/** A material that shines in its own colour and takes little from the lights, so it keeps its colour when bright. */
const hot = (k, color, glow, o = {}) => k.mat(k.darken(color, o.dark ?? 0.6), { ...o, glow, glowColor: color });
const noShadow = (m) => { m.castShadow = false; m.receiveShadow = false; return m; };

// ---------------------------------------------------------------- pick-ups
let GEM_MAT = null;
function gemGeo() {
  return G('gem', () => {
    const g = new THREE.LatheGeometry([[0.001, 0.8], [5.3, 8.7], [3.1, 13.1], [0.001, 13.1]].map((p) => new THREE.Vector2(p[0], p[1])), 8).toNonIndexed();
    g.scale(1, 1, 0.64); g.computeVertexNormals();
    const tip = new THREE.Color('#6a5cf0'), mid = new THREE.Color('#2f9be6'), top = new THREE.Color('#c4f3ff'), c = new THREE.Color();
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 8.7) c.copy(tip).lerp(mid, (y - 0.8) / 7.9); else c.copy(mid).lerp(top, (y - 8.7) / 4.4); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  });
}
function heartGeo() {
  // the outline of the flat heart, blown up like a little cushion (round everywhere, no sharp rim)
  return G('heart', () => {
    const bez = (p0, p1, p2, p3, t) => { const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; };
    const segs = [[[4.5, 2.5], [4.0, 0.2], [0.5, 0.1], [0.55, 3.0]], [[0.55, 3.0], [0.6, 5.0], [3.1, 6.2], [4.5, 7.6]], [[4.5, 7.6], [5.9, 6.2], [8.4, 5.0], [8.45, 3.0]], [[8.45, 3.0], [8.5, 0.1], [5.0, 0.2], [4.5, 2.5]]];
    const ring = []; for (const q of segs) for (let i = 0; i < 14; i++) { const [x, y] = bez(...q, i / 14); ring.push([x - 4.5, 4 - y]); }
    const N = ring.length, M = 12, cx = 0, cy = 0.5, T = 2.25, pos = [], idx = [];
    for (let j = 0; j <= M; j++) { const b = (j / M - 0.5) * Math.PI, c = Math.pow(Math.max(0, Math.cos(b)), 0.72), z = Math.sin(b) * T; for (let i = 0; i < N; i++) { const dx = ring[i][0] - cx, dy = ring[i][1] - cy, a = Math.atan2(dy, dx), w = (1 - c * c) * 0.85; pos.push(cx + lerp(dx, Math.cos(a) * 3.5, w) * c, cy + lerp(dy, Math.sin(a) * 3.3, w) * c, z); } }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b2 = j * N + ((i + 1) % N), c = a + N, d = b2 + N; idx.push(a, c, b2, b2, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    return g;
  });
}

// ---------------------------------------------------------------- bubbles (the shot, the trap and the storm shield)
function shine(k, r, o = {}) {
  // the curved white shine of a soap bubble, top left, and a fainter one bottom right
  const z1 = r * 0.72, z2 = r * 0.63, t = r * 0.07 * (o.thick ?? 1);
  const a = 0.45 * Math.PI, hi = k.grp({},
    k.torus(r * 0.7, t, '#ffffff', { arc: 0.34 * Math.PI, rot: [0, 0, 0.58 * Math.PI], at: [0, 0, z1] }),
    k.ball(t * 1.25, '#ffffff', { at: [Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, z1], seg: 8 }));
  const m1 = noShadow(new THREE.Mesh(fuse(hi), k.mat('#ffffff', { glow: 0.8, opacity: 0.92, own: true })));
  const lo = k.torus(r * 0.78, t * 0.6, '#ffffff', { arc: 0.28 * Math.PI, rot: [0, 0, -0.4 * Math.PI], at: [0, 0, z2], glow: 0.6, opacity: 0.5, own: true });
  return [m1, noShadow(lo)];
}

// ---------------------------------------------------------------- magic orbs
const ORB = { col: '#c41ccc', glow: '#e62ad9', swirl: '#ff9af4', core: '#ffc4fb' };
function orbModel(k, a, tintable) {
  const cols = (t) => (t == null ? (tintable ? { col: '#8a3fe0', glow: '#a05cff', swirl: '#d6b4ff', core: '#f0e2ff' } : ORB) : { col: hex(t), glow: hex(t), swirl: k.lighten(hex(t), 0.55), core: k.lighten(hex(t), 0.82) });
  let tint = tintable ? a.tint ?? null : null, C = cols(tint);
  const root = k.grp(), g = k.grp({ at: [0, 6, 0] }); root.add(g);
  const shell = noShadow(new THREE.Mesh(G('orbshell', () => new THREE.SphereGeometry(4.3, 24, 16)), rimMat(C.col, C.glow, { opacity: 0.62, mid: 0.5, pow: 1.5, glow: 0.6, rough: 0.25 })));
  const core = k.ball(1.9, C.core, { glow: 1.5, own: true, seg: 12, shadow: false });
  const swM = k.mat(C.swirl, { glow: 0.9, own: true });
  const sw = k.grp({}, k.torus(2.95, 0.34, C.swirl, { arc: 1.9, mat: swM, shadow: false })), sw2 = k.grp({}, k.torus(3.25, 0.27, C.swirl, { arc: 1.46, mat: swM, shadow: false }));
  const tilt1 = k.grp({ rot: [0.75, 0, 0.3] }, sw), tilt2 = k.grp({ rot: [-0.5, 0.9, 0] }, sw2);
  const aura = halo(k, 5.8, C.glow, { opacity: 0.6, glow: 0.5, pow: 1.6 });
  const lamp = k.lamp(C.glow, 0.6, 50, { at: [0, 6, 0] });
  g.add(core, tilt1, tilt2, shell, aura); root.add(lamp);
  const paint = () => {
    C = cols(tint);
    shell.material.color.set(C.col); shell.material.emissive.set(C.glow); core.material.color.set(C.core); core.material.emissive.set(C.core);
    swM.color.set(C.swirl); swM.emissive.set(C.swirl); aura.material.emissive.set(C.glow); lamp.userData.lamp.color.set(C.glow);
  };
  return {
    root,
    update(s) {
      if (tintable && (s.tint ?? null) !== tint) { tint = s.tint ?? null; paint(); }
      const p = Math.sin(s.t * 10), q = Math.sin(s.t * 10 + 1.3);
      g.scale.setScalar(1 + p * 0.06); core.scale.setScalar(1 + q * 0.22);
      sw.rotation.z = s.t * 6.5; sw2.rotation.z = -s.t * 5.1; tilt1.rotation.x = 0.75 + Math.sin(s.t * 2.3) * 0.4;
      core.material.emissiveIntensity = 1.4 + q * 0.5; shell.material.emissiveIntensity = 0.6 + p * 0.15;
      lamp.userData.lamp.strength = 0.6 + p * 0.12;
    },
  };
}

// ---------------------------------------------------------------- clouds
/** A cloud from the lumps of its flat picture [[x, y, r], ...] (picture units, y down), given real depth. */
function cloudGeo(k, lumps, W, H, o = {}) {
  const R = k.rng(o.seed || 7), gs = [], seg = o.seg || 14;
  const add = (x, y, z, r) => { const n = r > 17 ? seg + 6 : seg, g = new THREE.SphereGeometry(r, n, Math.round(n * 0.72)); g.translate(x, y, z); gs.push(g); };
  let maxZ = 1;
  for (const [x2, y2, r] of lumps) {
    const x = x2 - W / 2, y = H - y2, z0 = (R() - 0.5) * r * 0.5, low = y2 > H * 0.74;
    add(x, y, z0, r);
    for (const sgn of [1, -1]) { const rr = r * (0.66 + R() * 0.14), z = z0 + sgn * r * (0.62 + R() * 0.2); add(x * 0.94 + (R() - 0.5) * r * 0.3, low ? y - (r - rr) : y + (R() - 0.35) * r * 0.25, z, rr); maxZ = Math.max(maxZ, Math.abs(z) + rr); }
  }
  for (const [x2, y2, r] of o.fill || []) add(x2 - W / 2, H - y2, 0, r); // the heart of the cloud: no holes to look through
  const g = mergeGeometries(gs); gs.forEach((q) => q.dispose());
  g.scale(1, 1, (o.depth || 30) / maxZ);
  const p = g.attributes.position, base = o.base ?? 0;
  if (base) for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < base) p.setY(i, base - (base - y) * 0.5); }
  // soften it: every ball's shading leans towards the shading of the cloud as a whole, so it reads as one soft thing
  const nn = g.attributes.normal, soft = o.soft ?? 0.55, V = new THREE.Vector3(), Wn = new THREE.Vector3(), dz = o.depth || 30;
  for (let i = 0; i < p.count; i++) {
    Wn.set(p.getX(i) / (W / 2), (p.getY(i) - H * 0.42) / (H / 2), p.getZ(i) / dz).normalize();
    V.set(nn.getX(i), nn.getY(i), nn.getZ(i)).lerp(Wn, soft).normalize(); nn.setXYZ(i, V.x, V.y, V.z);
  }
  const top = new THREE.Color(o.top || '#fff8ea'), bot = new THREE.Color(o.bottom || '#bccbee'), c = new THREE.Color(), col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const t = clamp(0.5 + 0.42 * nn.getY(i) + (p.getY(i) / H - 0.45) * 0.7, 0, 1); c.copy(bot).lerp(top, t); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // nearest triangles first: when the cloud goes see-through, only its front shows (not every ball inside it)
  const ix = g.index.array, n = ix.length / 3, order = new Array(n), zc = new Float32Array(n);
  for (let i = 0; i < n; i++) { order[i] = i; zc[i] = p.getZ(ix[i * 3]) + p.getZ(ix[i * 3 + 1]) + p.getZ(ix[i * 3 + 2]); }
  order.sort((a, b) => zc[b] - zc[a]);
  const out = new (ix.constructor)(ix.length);
  for (let i = 0; i < n; i++) { const s = order[i] * 3; out[i * 3] = ix[s]; out[i * 3 + 1] = ix[s + 1]; out[i * 3 + 2] = ix[s + 2]; }
  g.setIndex(new THREE.BufferAttribute(out, 1));
  return g;
}
const BIGCLOUD = [[42, 44, 22], [70, 31, 26], [100, 35, 24], [124, 50, 20], [22, 62, 18], [32, 72, 24], [62, 64, 30], [94, 66, 30], [126, 74, 21], [19, 88, 16], [45, 88, 20], [75, 89, 19.5], [105, 89, 19.5], [132, 88, 16]];
const STORM = [[10, 18, 6.8], [18, 12, 8.4], [28, 11, 7.8], [35, 17, 6.8], [14, 21.5, 6.6], [24, 20, 8.2], [33, 22, 6]];
const BOLT = [[4.6, 0.7], [8.7, 0.7], [5.9, 9.4], [8.7, 9.9], [2.7, 27.3], [4.5, 14.5], [1.4, 13.9]];

// ================================================================ the models
export const MODELS = {
  // ---------------------------------------------------------------- pick-ups
  gem: { z: 0, make(k) { // a cut jewel, always turning; one shape and one material for every gem in the game
    if (!GEM_MAT) GEM_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.14, metalness: 0.25, emissive: new THREE.Color('#2a78e0'), emissiveIntensity: 0.5 });
    const root = k.grp(), jewel = new THREE.Mesh(gemGeo(), GEM_MAT), tw = twinkle(k, 1.5, { at: [-2.9, 10.8, 3.6] });
    jewel.castShadow = true; root.add(jewel, tw);
    return { root, update(s) {
      jewel.rotation.y = s.t * 2.7; jewel.position.y = Math.sin(s.t * 3.1) * 0.3;
      tw.scale.setScalar(1.5 * (0.45 + 0.55 * Math.abs(Math.sin(s.t * 2.6)))); tw.rotation.z = s.t * 0.9;
    } };
  } },

  heart: { z: 0, make(k) { // a plump heart that sways and bobs
    const root = k.grp(), turn = k.grp({ at: [0, 3.95, 0] });
    const body = meshOf(k, heartGeo(), '#ff3b5c', { rough: 0.24, glow: 0.14, glowColor: '#ff2448' }); body.receiveShadow = false; // (too small for the shadow map: it would look blocky)
    turn.add(body, k.ball(1, '#ffffff', { s: [0.8, 0.4, 0.2], rot: [0.25, -0.5, 0.7], at: [-2.6, 1.45, 1.3], glow: 0.6, opacity: 0.9, seg: 10, shadow: false }));
    root.add(turn);
    return { root, update(s) { turn.rotation.y = Math.sin(s.t * 2.1) * 0.62; turn.rotation.z = Math.sin(s.t * 2.1 + 1.2) * 0.06; turn.position.y = 3.95 + Math.sin(s.t * 3.4) * 0.28; } };
  } },

  sunstone: { fade: true, make(k) { // THE SUN STONE: a golden jewel with a crown of rays, warm like a tiny sun
    const root = k.grp(), all = k.grp({ at: [0, 9, 0] }); root.add(all);
    // the jewel: an eight-sided cut stone with a bright table front and back
    const jg = G('sunjewel', () => {
      const g = new THREE.LatheGeometry([[0.001, -2.5], [3.3, -2.5], [5.2, 0], [3.3, 2.5], [0.001, 2.5]].map((p) => new THREE.Vector2(p[0], p[1])), 8, 0.39).toNonIndexed();
      g.rotateX(Math.PI / 2); g.computeVertexNormals();
      return paintGeo(g, (x, y) => (Math.hypot(x, y) < 3.6 ? '#fff2b0' : '#ffb400'));
    });
    const crown = new THREE.Mesh(jg, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.18, metalness: 0.3, emissive: new THREE.Color('#ffa200'), emissiveIntensity: 0.16 }));
    crown.castShadow = false;
    const tb = new THREE.Color('#ffe24a'), table = k.cyl(3.25, 3.25, 5.3, '#000', { seg: 8, rot: [Math.PI / 2, 0.39 + Math.PI / 8, 0], mat: light('#ffe24a', 1.1, { own: true }), shadow: false });
    const jewel = k.grp({}, crown, table);
    // the rays: long and short ones in turn, and little ones leaning forwards and backwards between them
    const rg = G('sunrays', () => {
      const grp = k.grp(), D = new THREE.Vector3(), put = (a, e, len, wid, off = 0) => {
        const c = k.cone(wid, len, '#ffffff', { seg: 4 }); c.scale.z = 0.62;
        D.set(Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)); c.quaternion.setFromUnitVectors(UP, D); c.position.copy(D).multiplyScalar(4.1 + off + len / 2); grp.add(c);
      };
      for (let i = 0; i < 8; i++) { put((i / 8) * TAU + Math.PI / 2, 0, i % 2 ? 2.9 : 3.9, 1.45); put(((i + 0.5) / 8) * TAU + Math.PI / 2, i % 2 ? 0.5 : -0.5, 2.2, 1.0, 0.7); }
      const g = fuse(grp);
      g.boundingBox = new THREE.Box3(new THREE.Vector3(-6.7, -6.7, -2), new THREE.Vector3(6.7, 6.7, 2)); // (it turns: a box round a wheel is too big when the wheel stands on a corner)
      return g;
    });
    const rays = noShadow(new THREE.Mesh(rg, k.mat('#f2a200', { glow: 0.3, glowColor: '#ffa000', flat: true, rough: 0.6, own: true })));
    const aura = halo(k, 9, '#ffb81c', { glow: 0.5, opacity: 0.75, pow: 1.8 });
    const t1 = twinkle(k, 2.2, { at: [3.4, 3.6, 4.6], own: true }), t2 = twinkle(k, 1.3, { at: [-4, -3.6, 4.6], own: true });
    const lamp = k.lamp('#ffd23f', 1.1, 90, { at: [0, 9, 0] });
    all.add(jewel, rays, aura, t1, t2); root.add(lamp);
    return { root, update(s) {
      const t = s.t, p = 0.5 + 0.5 * Math.sin(t * 5.2); // the slow beat of its light
      all.position.y = 9 + Math.sin(t * 2.1) * 0.3;
      jewel.rotation.y = Math.sin(t * 1.3) * 0.55; jewel.rotation.x = Math.sin(t * 0.9 + 1) * 0.3; jewel.rotation.z = t * 0.5;
      rays.rotation.z = -t * 0.7; rays.rotation.y = Math.sin(t * 1.1 + 2) * 0.35; rays.scale.setScalar(1 + p * 0.08);
      crown.material.emissiveIntensity = 0.12 + p * 0.14; table.material.color.copy(tb).multiplyScalar(1.3 + p * 0.7); rays.material.emissiveIntensity = 0.1 + p * 0.14;
      aura.scale.setScalar(8.6 + p * 0.4); aura.material.emissiveIntensity = 0.45 + p * 0.2;
      t1.scale.setScalar(2.2 * (0.35 + 0.65 * p)); t2.scale.setScalar(1.3 * (1 - 0.65 * p)); t1.rotation.z = t * 0.6; t2.rotation.z = -t * 0.6;
      lamp.userData.lamp.strength = 1.02 + p * 0.16;
    } };
  } },

  // ---------------------------------------------------------------- the heroes' powers
  fireball: { z: 2, make(k) { // Inferno: a ball of fire with a tail of flame that whips about
    const root = k.grp(), fl = k.grp({ at: [1.4, 5, 0] }); root.add(fl);
    const outer = noShadow(new THREE.Mesh(G('fire0', () => dropGeo(3.85, 6.5, 1.25)), rimMat('#000000', '#ff3608', { opacity: 0.94, mid: 0.16, pow: 1.5, glow: 0.44, rough: 1, unlit: 0.75 }))); outer.renderOrder = 2;
    const mid = noShadow(new THREE.Mesh(G('fire1', () => dropGeo(2.85, 4.4, 1.25)), rimMat('#000000', '#ffb40c', { opacity: 0.96, mid: 0.14, pow: 1.3, glow: 0.56, rough: 1, unlit: 0.85 }))); mid.renderOrder = 1; mid.position.x = 0.45;
    const core = lit(G('fire2', () => new THREE.SphereGeometry(1.95, 14, 10)), '#fff07a', 1.6, { at: [0.9, 0, 0] });
    const lm = light('#ffa51c', 0.5), l1 = k.ball(0.85, '#000', { mat: lm, seg: 8, shadow: false }), l2 = k.ball(0.5, '#000', { mat: lm, seg: 8, shadow: false });
    const aura = halo(k, 5.6, '#ff6a14', { opacity: 0.6, glow: 0.42, at: [0.3, 0, 0] });
    const lamp = k.lamp('#ff8a1c', 0.8, 60, { at: [1.6, 5, 0] });
    fl.add(core, mid, outer, aura); root.add(l1, l2, lamp);
    return { root, update(s) {
      const t = s.t, a = Math.sin(t * 44), b = Math.sin(t * 31 + 1), c = Math.sin(t * 57 + 2);
      outer.rotation.z = -a * 0.22; outer.scale.set(1 + b * 0.09, 1 - b * 0.05, 1 - b * 0.05);
      mid.rotation.z = a * 0.12 + c * 0.06; mid.scale.set(1 - b * 0.1, 1 + c * 0.05, 1);
      core.scale.setScalar(1 + c * 0.1);
      l1.position.set(-3.5 + b * 0.4, 5 - a * 2.7, 0.6); l2.position.set(-5.1 + c * 0.3, 5 - a * 3.2, -0.5);
      outer.material.emissiveIntensity = 0.44 + c * 0.08; lamp.userData.lamp.strength = 0.8 + c * 0.14;
    } };
  } },

  bubble: { z: 2, make(k) { // Water Girl: a wobbling soap bubble of water
    const root = k.grp(), g = k.grp({ at: [0, 6, 0] }); root.add(g);
    const shell = noShadow(new THREE.Mesh(G('bub5', () => new THREE.SphereGeometry(5.2, 28, 18)), rimMat('#8fdcff', '#38a4ee', { opacity: 0.66, mid: 0.2, pow: 1.8, glow: 0.7 })));
    g.add(shell, ...shine(k, 5.2, { thick: 0.8 }));
    return { root, update(s) { const w = Math.sin(s.t * 9) * 0.05, v = Math.sin(s.t * 6.3 + 1) * 0.03; g.scale.set(1 + w, 1 - w + v, 1 - v); g.rotation.z = Math.sin(s.t * 3) * 0.12; } };
  } },

  boltshot: { z: 2, make(k) { // Electro: a blue lightning bolt
    const P = [[0.9, 2.3, 0], [5.2, 5.5, 0.9], [4.3, 3.0, -0.7], [10.1, 6.0, 0.8], [9.2, 3.2, -0.6], [13.8, 4.0, 0]].map(([x, y, z]) => [x - 8, 4 - y, z]);
    const root = k.grp(), zig = k.grp({ at: [0, 4, 0] }); root.add(zig);
    // the far sides of two fatter bolts show round the white one: a blue edge, as in the picture, that never covers the white
    const outer = lit(G('bolt0', () => zigGeo(P, (t) => 0.85 + t * 0.45, 6)), '#1f5fe0', 0.42, { side: 1, own: true }), mid = lit(G('bolt3', () => zigGeo(P, (t) => 0.55 + t * 0.32, 6)), '#6fc4ff', 0.5, { side: 1, own: true });
    const inner = lit(G('bolt1', () => zigGeo(P, (t) => 0.3 + t * 0.25, 5)), '#e4f3ff', 1.6);
    const tip = lit(G('bolt2', () => new THREE.SphereGeometry(1.2, 12, 8)), '#ffffff', 2, { at: [5.8, 4, 0] }), star = twinkle(k, 2.1, { at: [5.8, 4, 1.4], glow: 2 });
    const lamp = k.lamp('#9fd4ff', 0.8, 60, { at: [5.8, 4, 0] });
    zig.add(inner, mid, outer); root.add(tip, star, lamp);
    return { root, update(s) {
      const n = Math.floor(s.t * 16), up = n % 2 ? -1 : 1;
      zig.scale.set(0.94 + hash(n) * 0.1, up * (0.85 + hash(n + 9) * 0.3), n % 3 ? 1 : -1); // it jumps from one zig-zag to another
      star.rotation.z = s.t * 9; star.scale.setScalar(2.1 * (0.7 + 0.3 * Math.sin(s.t * 40)));
      tip.scale.setScalar(0.9 + hash(n + 3) * 0.25); lamp.userData.lamp.strength = 0.7 + hash(n + 5) * 0.2;
    } };
  } },

  seedshot: { z: 2, make(k) { // Plant Woman: a seed with its little leaf, tumbling
    const root = k.grp(), sp = k.grp({ at: [0, 4, 0] }), E = '#1a4a1a'; root.add(sp);
    sp.add(k.ball(2.55, '#4fc23a', { s: [1.12, 0.9, 0.92], rot: [0, 0, 0.35], at: [-0.25, -0.75, 0], rough: 0.4, seg: 16 }),
      k.ball(0.55, '#b9f58a', { s: [1.5, 0.9, 0.5], rot: [0, 0, 0.5], at: [-1.2, 0.1, 2.0], seg: 8, shadow: false }),
      k.cyl(0.22, 0.28, 1.5, E, { rot: [0, 0, -0.65], at: [0.95, 0.95, 0], seg: 6 }),
      k.ball(1, '#8ae65a', { s: [1.6, 0.8, 0.42], rot: [0.3, 0, 0.75], at: [2.0, 2.05, 0], rough: 0.45, seg: 12 }),
      k.cyl(0.1, 0.1, 2.6, E, { rot: [0, 0, 0.75 - Math.PI / 2], at: [2.0, 2.05, 0.36], seg: 5, shadow: false }));
    k.bake(sp);
    let ang = 0;
    return { root, update(s, dt) { ang -= (s.vx < -5 ? -1 : 1) * dt * 10; sp.rotation.z = ang; sp.rotation.x = Math.sin(s.t * 5) * 0.35; } };
  } },

  windshot: { z: 2, make(k) { // Gust: a swirl of wind
    const arm = (a0, t0, t1, z0, wide) => { const pts = []; for (let i = 0; i <= 54; i++) { const t = lerp(t0, t1, i / 54), a = a0 + t * 9.6, r = 0.4 + t * 5.3; pts.push([Math.cos(a) * r, Math.sin(a) * r, z0 * (1 - t * 1.6)]); } return pipeGeo(pts, (u) => wide * (0.22 + 0.72 * Math.sin(Math.PI * Math.min(1, u * 1.1))), 6); };
    const root = k.grp(), sp = k.grp({ at: [0.5, 7, 0] }); root.add(sp);
    sp.add(meshOf(k, G('wind0', () => arm(0, 0, 1, 2.6, 1)), '#f4f0ff', { glow: 0.3, opacity: 0.74, rough: 0.3, shadow: false }),
      meshOf(k, G('wind1', () => arm(Math.PI, 0.1, 0.86, -2.2, 0.72)), '#c9bcf6', { glow: 0.25, opacity: 0.58, rough: 0.3, shadow: false }),
      k.ball(5.6, '#efe8ff', { opacity: 0.13, glow: 0.3, seg: 14, shadow: false, s: [1, 1, 0.6] }));
    const m = k.mat('#ffffff', { glow: 0.5, opacity: 0.75 });
    const s1 = k.cap(0.26, 1.6, '#fff', { mat: m, rot: [0, 0, Math.PI / 2], shadow: false }), s2 = k.cap(0.22, 1.2, '#fff', { mat: m, rot: [0, 0, Math.PI / 2], shadow: false });
    root.add(noShadow(s1), noShadow(s2));
    return { root, update(s) {
      sp.rotation.z = -s.t * 9.5; sp.rotation.y = Math.sin(s.t * 4) * 0.3; sp.rotation.x = Math.sin(s.t * 3.1 + 1) * 0.2;
      const f = Math.floor(s.t * 12) % 2;
      s1.position.set(-6.3, f ? 10.8 : 3.2, 0.5); s2.position.set(-5.9, f ? 2.6 : 11.4, -0.5);
    } };
  } },

  iceshot: { z: 2, make(k) { // Icy: a crystal of ice
    const root = k.grp(), sp = k.grp({ at: [0, 5, 0] }); root.add(sp);
    const spikes = (len, wid, dirs) => { const g = k.grp(), D = new THREE.Vector3(); for (const d of dirs) { const c = k.cone(wid, len, '#fff', { seg: 4 }); D.set(d[0], d[1], d[2]).normalize(); c.quaternion.setFromUnitVectors(UP, D); c.position.copy(D).multiplyScalar(len / 2 - 0.15); g.add(c); } return fuse(g); };
    const q = Math.SQRT1_2;
    const long = meshOf(k, G('ice0', () => spikes(4.75, 1.35, [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]])), '#a8ecff', { flat: true, rough: 0.12, metal: 0.15, glow: 0.2, glowColor: '#6fc8f4' });
    const short = meshOf(k, G('ice1', () => spikes(3.2, 1.25, [[q, q, 0], [-q, q, 0], [q, -q, 0], [-q, -q, 0], [q, 0, q], [-q, 0, q], [q, 0, -q], [-q, 0, -q], [0, q, q], [0, -q, q], [0, q, -q], [0, -q, -q]])), '#7fd0f4', { flat: true, rough: 0.12, metal: 0.15, glow: 0.18, glowColor: '#4fb0e8' });
    const core = k.ball(1.25, '#ffffff', { glow: 3.2, seg: 10, shadow: false }), star = twinkle(k, 2.2, { at: [0, 5, 4.9] });
    const lamp = k.lamp('#c8f4ff', 0.5, 45, { at: [0, 5, 0] });
    sp.add(long, short, core); root.add(star, lamp);
    return { root, update(s) { sp.rotation.z = s.t * 5; sp.rotation.y = s.t * 2.3; star.scale.setScalar(2.2 * (0.6 + 0.4 * Math.sin(s.t * 12))); } };
  } },

  rockshot: { z: 2, make(k) { // Boulder: a lump of rock (the game spins it)
    const g = G('rock', () => {
      const q = new THREE.IcosahedronGeometry(4.25, 1), p = q.attributes.position, C = '#8f7d6a';
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 0.86 + hash(Math.round(x * 7) + Math.round(y * 13) * 3.1 + Math.round(z * 5) * 7.7) * 0.26; p.setXYZ(i, x * f, y * f * 0.94, z * f * 0.9); }
      q.computeVertexNormals();
      const col = new Float32Array(p.count * 3), c = new THREE.Color();
      for (let i = 0; i < p.count; i += 3) { const h = hash(i * 0.37 + 2), up = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 12.75; c.set(h > 0.8 ? k.lighten(C, 0.3) : h < 0.22 ? k.darken(C, 0.28) : C).lerp(new THREE.Color(up > 0 ? '#b8a894' : '#5a4c40'), Math.abs(up) * 0.35); for (let j = 0; j < 3; j++) { col[(i + j) * 3] = c.r; col[(i + j) * 3 + 1] = c.g; col[(i + j) * 3 + 2] = c.b; } }
      q.setAttribute('color', new THREE.BufferAttribute(col, 3));
      return q;
    });
    const rock = new THREE.Mesh(g, G('rockmat', () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.88, metalness: 0 })));
    rock.castShadow = true; rock.receiveShadow = true; rock.position.set(0, 5, 0);
    return { root: k.grp({}, rock) };
  } },

  // ---------------------------------------------------------------- a villain's magic shots
  orb: { z: 0, make: (k, a) => orbModel(k, a, false) },
  orb2: { z: 0, make: (k, a) => orbModel(k, a, true) },

  // ---------------------------------------------------------------- what wraps a creature, and the boss's storm shield
  bubblebig: { z: 0, fade: true, make(k, a) {
    const R = 14.3, root = k.grp(), g = k.grp({ at: [0, 15, 0] }); root.add(g);
    const cols = (t) => (t == null ? { body: '#d2efff', rim: '#7fcfff', arc: '#ffffff' } : { body: k.lighten(hex(t), 0.08), rim: hex(t), arc: k.lighten(hex(t), 0.75) });
    let tint = a.tint ?? null, C = cols(tint);
    const shell = noShadow(new THREE.Mesh(G('bub14', () => new THREE.SphereGeometry(R, 40, 26)), rimMat(C.body, C.rim, { opacity: 0.6, mid: 0.16, pow: 2.4, glow: 0.6 })));
    // thin bands of soap film sliding round inside it
    const film = [0, 1, 2].map((i) => { const m = k.torus(R * 0.985, 0.16, '#ffffff', { arc: 1.5 + i * 0.5, opacity: 0.26, glow: 0.35, own: true, shadow: false }); const h = k.grp({ rot: [1.1 + i * 1.3, i * 2.1, 0] }, m); h.userData.m = m; g.add(h); return h; });
    // little lightning arcs that crawl over it when it is a storm shield
    const arcs = [0, 1, 2, 3, 4].map((i) => {
      const geo = G('arc' + i, () => { const pts = [], n = 8; for (let j = 0; j <= n; j++) { const u = j / n - 0.5, la = u * (0.75 + i * 0.12), lo = (hash(i * 17 + j * 3.3) - 0.5) * 0.3 * (j && j < n ? 1 : 0.3), rr = R * 1.012; pts.push([Math.sin(la) * Math.cos(lo) * rr, Math.sin(lo) * rr, Math.cos(la) * Math.cos(lo) * rr]); } return zigGeo(pts, (t) => 0.1 + 0.2 * Math.sin(Math.PI * t), 4); });
      const m = noShadow(new THREE.Mesh(geo, k.mat('#ffffff', { glow: 3.6, own: true }))); m.visible = false; m.userData.n = -1; g.add(m); return m;
    });
    g.add(shell, ...shine(k, R, { thick: 0.62 }));
    const paint = () => { C = cols(tint); shell.material.color.set(C.body); shell.material.emissive.set(C.rim); arcs.forEach((m) => { m.material.color.set(C.arc); m.material.emissive.set(C.arc); }); film.forEach((h) => { h.userData.m.material.color.set(C.arc); h.userData.m.material.emissive.set(C.arc); }); };
    paint();
    return { root, update(s) {
      if ((s.tint ?? null) !== tint) { tint = s.tint ?? null; paint(); }
      const t = s.t, storm = tint != null;
      film[0].rotation.y = t * 0.5; film[1].rotation.x = t * 0.37; film[2].rotation.z = -t * 0.44;
      shell.material.emissiveIntensity = storm ? 0.75 + Math.sin(t * 8) * 0.18 : 0.6 + Math.sin(t * 2.2) * 0.08;
      const n = Math.floor(t * 12);
      for (let i = 0; i < arcs.length; i++) {
        const m = arcs[i], on = storm && hash(n * 3.7 + i * 11.3) < 0.55;
        m.visible = on;
        if (on && m.userData.n !== n) { m.userData.n = n; m.rotation.set(hash(n + i * 3.1) * TAU, hash(n * 1.7 + i) * TAU, hash(n * 0.3 + i * 9.1) * TAU); }
      }
    } };
  } },

  leafbubble: { z: 0, fade: true, make(k) { // Plant Woman's: a ball of vines, leaves and flowers
    const E = '#3a9a30', LA = '#4fc23a', LB = '#8ae65a', root = k.grp(), g = k.grp({ at: [0, 15, 0] }); root.add(g);
    const hoop = (R, n, off) => {
      const h = k.grp({}, k.torus(R, 0.85, E, { rough: 0.55 }));
      for (let i = 0; i < n; i++) { const a = (i * TAU) / n + off, x = Math.cos(a) * (R + 0.7), y = Math.sin(a) * (R + 0.7); h.add(k.ball(1, i % 2 ? LA : LB, { s: [2.6, 1.3, 0.55], rot: [0.35 * (i % 2 ? 1 : -1), 0, a + 1.1], at: [x, y, i % 2 ? 0.5 : -0.5], rough: 0.5, seg: 10 })); }
      return h;
    };
    const front = hoop(10.7, 12, 0.2);
    [0.75, 2.85, 4.95].forEach((a) => { // three pink flowers
      const x = Math.cos(a) * 10.8, y = Math.sin(a) * 10.8;
      for (let i = 0; i < 5; i++) { const b = a + (i * TAU) / 5; front.add(k.ball(0.95, '#ff8ad0', { at: [x + Math.cos(b) * 1.05, y + Math.sin(b) * 1.05, 1.5], s: [1, 1, 0.6], rough: 0.4, seg: 8 })); }
      front.add(k.ball(0.75, '#ffe14d', { at: [x, y, 1.9], rough: 0.4, seg: 8 }));
    });
    const cage = k.grp();
    const h1 = hoop(10.1, 10, 0.5), h2 = hoop(10.1, 10, 0.9); h1.rotation.set(0.25, 1.05, 0); h2.rotation.set(-0.25, -1.05, 0);
    cage.add(h1, h2);
    k.bake(front); k.bake(cage); g.add(cage, front);
    return { root, update(s) { cage.rotation.y = s.t * 0.55; front.rotation.z = Math.sin(s.t * 1.4) * 0.07; const p = 1 + Math.sin(s.t * 2.4) * 0.015; g.scale.setScalar(p); } };
  } },

  iceblock: { z: 0, fade: true, make(k) { // Icy's: a see-through block of ice
    const root = k.grp(), D = 23, zf = D / 2;
    const block = noShadow(new THREE.Mesh(G('iceblock', () => k.box(29.2, 29.2, D, '#fff', { r: 3.2 }).geometry.clone()), rimMat('#bfeaff', '#e4f8ff', { opacity: 0.6, mid: 0.42, pow: 1.5, glow: 0.5, rough: 0.06 })));
    block.position.set(0, 15, 0);
    const inner = noShadow(new THREE.Mesh(G('iceinner', () => k.box(24.6, 24.6, D - 5, '#fff', { r: 1.8 }).geometry.clone()), k.mat('#58b2e0', { opacity: 0.2, side: 2, rough: 0.2, own: true })));
    inner.position.set(0, 15, 0); inner.material.side = THREE.BackSide;
    const line = (x0, y0, x1, y1, r) => k.cap(r, Math.hypot(x1 - x0, y1 - y0), '#fff', { rot: [0, 0, Math.atan2(-(y1 - y0), x1 - x0) - Math.PI / 2], at: [(x0 + x1) / 2 - 15, 30 - (y0 + y1) / 2, zf + 0.1] });
    const glint = noShadow(new THREE.Mesh(fuse(k.grp({}, line(4.6, 10.6, 10.6, 4.6, 0.55), line(4.8, 15, 15, 4.8, 0.36), line(5, 18.4, 7, 16.4, 0.26), line(3.2, 1.6, 26, 1.6, 0.25))), k.mat('#ffffff', { glow: 0.6, opacity: 0.86, own: true })));
    const glint2 = noShadow(new THREE.Mesh(fuse(k.grp({}, line(20.4, 25.4, 25.4, 20.4, 0.42))), k.mat('#ffffff', { glow: 0.5, opacity: 0.55, own: true })));
    const crack = noShadow(new THREE.Mesh(fuse(k.grp({}, line(21, 4.4, 22.6, 7, 0.2), line(22.6, 7, 21.8, 9.2, 0.2), line(22.6, 7, 24.6, 7.8, 0.2))), k.mat('#3f8fc8', { opacity: 0.6, own: true })));
    const t1 = twinkle(k, 1.6, { at: [9.4, 5.4, zf + 0.5], own: true }), t2 = twinkle(k, 1.1, { at: [-9.8, 5.8, zf + 0.5], own: true });
    root.add(inner, block, glint, glint2, crack, t1, t2);
    return { root, update(s) { t1.scale.setScalar(1.6 * (0.4 + 0.6 * Math.abs(Math.sin(s.t * 2.2)))); t2.scale.setScalar(1.1 * (0.4 + 0.6 * Math.abs(Math.cos(s.t * 2.2)))); } };
  } },

  // ---------------------------------------------------------------- the flying part
  bigcloud: { z: 0, fade: true, make(k) { // a big fluffy cloud
    const m = new THREE.Mesh(G('bigcloud', () => cloudGeo(k, BIGCLOUD, 150, 110, { depth: 35, seed: 11, base: 12, seg: 12, fill: [[70, 56, 36], [96, 58, 34], [48, 64, 30]] })), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, emissive: new THREE.Color('#dfe8ff'), emissiveIntensity: 0.07 }));
    m.castShadow = true; m.receiveShadow = true;
    const root = k.grp({}, m);
    return { root, update(s) { m.material.depthWrite = true; const p = Math.sin(s.t * 0.9) * 0.012; m.scale.set(1 + p, 1 - p, 1); } };
  } },

  stormcloud: { z: 0, make(k) { // a dark storm cloud: lightning flickers inside it now and then
    const m = new THREE.Mesh(G('stormcloud', () => cloudGeo(k, STORM, 44, 30, { depth: 11, seed: 5, top: '#3d2e72', bottom: '#7d52cc', soft: 0.45 })), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, emissive: new THREE.Color('#a66cff'), emissiveIntensity: 0.1 }));
    m.castShadow = true; m.receiveShadow = true;
    const P = [[13, 10], [19, 16], [16.5, 17.5], [24, 22], [22, 17.6], [26, 16.6], [30, 12]].map(([x, y]) => [x - 22, 30 - y, 10.4 - Math.abs(x - 22) * 0.12]);
    const bolt = lit(G('stormbolt', () => zigGeo(P, 0.38)), '#f4eaff', 1.8);
    const lamp = k.lamp('#c79bff', 0, 70, { at: [0, 13, 0] });
    const root = k.grp({}, m, bolt, lamp);
    let f = 0;
    return { root, update(s, dt) {
      const p = (s.t * 0.62) % 1, on = p < 0.05 || (p > 0.09 && p < 0.2) ? 1 : 0; // a quick double flash, then dark again
      f = on ? 1 : Math.max(0, f - dt * 7);
      m.material.emissiveIntensity = 0.05 + f * 0.24; bolt.visible = f > 0.35; lamp.userData.lamp.strength = f * 1.0;
      const b = Math.sin(s.t * 2.2) * 0.02; m.scale.set(1 + b, 1 - b, 1);
    } };
  } },

  zap: { z: 0, make(k) { // the lightning a storm cloud drops
    const pts = BOLT.map(([x, y]) => [x - 5, 28 - y]), mid = BOLT.map(([x, y]) => [(x - 5) * 0.5 + 0.15, 14 - (y - 14) * 0.78]);
    const root = k.grp(), g = k.grp();
    const outer = k.slab(pts, 3.2, '#000', { bevel: 0.7, mat: hot(k, '#8f4cf8', 0.3, { own: true, dark: 0.25, rough: 0.35 }), shadow: false }), inner = k.slab(mid, 4.2, '#000', { bevel: 0.5, mat: light('#f6eeff', 1.8), shadow: false });
    const lamp = k.lamp('#b98aff', 0.9, 60, { at: [0, 13, 0] });
    g.add(outer, inner); root.add(g, lamp);
    return { root, update(s) {
      const n = Math.floor(s.t * 14), f = n % 2;
      g.scale.x = f ? -1 : 1; g.rotation.y = (hash(n) - 0.5) * 0.7;
      outer.material.emissiveIntensity = f ? 0.5 : 0.3; lamp.userData.lamp.strength = f ? 1.0 : 0.8;
    } };
  } },

  beam: { z: 0, make(k) { // a shot of the jet's light blaster
    const root = k.grp(), g = k.grp({ at: [0, 4, 0] }); root.add(g);
    const outer = lit(G('beam0', () => dropGeo(2.5, 11.1, 0.8)), '#ff9a00', 0.42, { side: 1, own: true, at: [4.1, 0, 0] }); // (far sides only: an orange edge round the yellow, never over it)
    const mid = lit(G('beam1', () => dropGeo(1.75, 9.1, 0.8)), '#ffd21c', 0.44, { side: 1, own: true, at: [4.3, 0, 0] });
    const core = meshOf(k, G('beam2', () => dropGeo(0.95, 7.2, 0.8)), '#000', { mat: light('#fff6c0', 1.5), shadow: false, at: [4.6, 0, 0] });
    const sp = twinkle(k, 1.3, { color: '#fff3b0', at: [-2.8, 6.4, 1] }), lamp = k.lamp('#ffe08a', 0.7, 55, { at: [4.4, 4, 0] });
    g.add(core, mid, outer); root.add(sp, lamp);
    return { root, update(s) {
      const f = Math.floor(s.t * 14) % 2;
      outer.scale.x = f ? 0.86 : 1; mid.scale.x = f ? 0.9 : 1; outer.scale.y = outer.scale.z = f ? 1.06 : 1;
      sp.position.set(f ? -4.8 : -2.8, f ? 6.2 : 1.6, 1); sp.rotation.z = s.t * 6;
      lamp.userData.lamp.strength = f ? 0.76 : 0.64;
    } };
  } },

  puffpop: { z: 0, fade: true, make(k) { // POP: a puff bursts into a ring of little puffs that fly apart and shrink
    const R = k.rng(41), root = k.grp(), g = k.grp({ at: [0, 14, 0] }), col = '#f6f9ff'; root.add(g);
    const lump = k.puffs([[0, -1, 0, 7], [-5.5, -2, 1.5, 4.8], [5.5, -2, -1.5, 4.8], [-2, 3.5, 2.5, 4.6], [3, 3, -2.5, 3.8]], col, { seg: 12, shadow: false, own: true });
    const bits = [];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.3, q = 0.85 + R() * 0.3, m = k.ball(1, col, { seg: 10, rough: 0.95, shadow: false, own: true }); m.userData = { x: Math.cos(a) * q, y: Math.sin(a) * q * 0.92, z: (i % 2 ? 1 : -1) * (0.25 + R() * 0.3), r: 0.8 + R() * 0.4 }; bits.push(m); g.add(m); }
    const stars = [[0, 10.5], [10, 5], [-10, -6]].map(([x, y], i) => { const m = twinkle(k, 1.6 - i * 0.2, { own: true }); m.userData.x = x; m.userData.y = y; g.add(m); return m; });
    g.add(lump);
    let age = 0;
    return { root, update(s, dt) {
      age += dt;
      const u = clamp(age / 0.29, 0, 1), e = 1 - (1 - u) * (1 - u), op = 1 - u * u * 0.62;
      const ls = Math.max(0, 1 - u * 3.4); lump.visible = ls > 0.02; lump.scale.setScalar(Math.max(0.02, ls) * (1 + u * 1.2));
      for (const m of bits) { const d = m.userData, far = 2.5 + e * 9.3; m.position.set(d.x * far, d.y * far, d.z * far); m.scale.setScalar(Math.max(0.05, lerp(4.3, 1.4, u) * d.r * Math.min(1, u * 9))); m.material.transparent = true; m.material.opacity = op * (s.alpha ?? 1); }
      stars.forEach((m, i) => { const d = m.userData, far = 0.55 + e * 0.45; m.position.set(d.x * far, d.y * far, 3); m.scale.setScalar(Math.max(0.01, (1.6 - i * 0.2) * Math.sin(Math.PI * Math.min(1, u * 1.25)))); m.rotation.z = age * 5; });
    } };
  } },

  puff: { z: 0, fade: true, make(k) { // one soft puff of the jet's trail (the game moves it, swells it and fades it)
    return { root: k.grp({}, k.ball(3.8, '#ffffff', { at: [0, 4, 0], rough: 0.95, seg: 12, shadow: false, glow: 0.12, glowColor: '#e8eeff' })) };
  } },
};
