// The other leagues of Heroes of the Universes, as jointed toy figures like Team Justice (src/sky3d/models_heroes.js):
//   hero_<id>     the League of Niceness (sunny, bea, clink, hum, patch), the Ancient League of Niceness (ooma, kinno,
//                 magmara, amber: after their drawings in src/time/heroes_hd.js) and the Future League (pixel, byte,
//                 comet, grav, neon). Colours and powers come from ./heroes.js.
//   shot_<power>  what each of the new powers throws (12 x 12 x 12, its middle at y = 6, flying towards +z)
//   crowdhero     sixty different heroes for the crowd of ten universes (a.variant 0..59)
//   reporter      the TV news reporter          timemachine   the time machine of Traveling Through Time
// Everything FACES +z and stands on y = 0. update(s, dt): s.act, s.t, s.vx, s.vy (positive when falling), s.on.
//
// A hero here is drawn in far fewer pieces than game 3's: the figure's round parts are swapped for coarser ones
// (slim) and the still parts of every joint are joined into one painted mesh (pack).
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { figure } from '../sky3d/figure.js';
import { HEROES } from './heroes.js';
import { THREE, k, ease, clamp, lerp, mix, rng, TAU, RAD } from '../sky3d/kit.js';

// ---------------------------------------------------------------- shapes
const GEO = new Map();
/** A shape that is built once and shared by every copy of a model. */
const geo = (name, make) => { let g = GEO.get(name); if (!g) { g = make(); GEO.set(name, g); } return g; };
/** A mesh of any shape, with the kit's materials and its rules for shadows. */
function mesh(g, color, o = {}) {
  const m = new THREE.Mesh(g, k.mat(color, o));
  const lit = (o.glow ?? 0) < 1.5 && (o.opacity ?? 1) > 0.6;
  m.castShadow = o.shadow !== false && lit; m.receiveShadow = o.shadow !== false && lit;
  return k.place(m, o);
}
const V = (q) => new THREE.Vector3(q[0], q[1], q[2] || 0);
/** A thin ring lying in the x-y plane, made of few pieces. o.arc: part of a circle. o.n: pieces round, o.sides: round the tube. */
const ring = (R, r, color, o = {}) => mesh(geo(`ring${R}|${r}|${o.arc || 0}|${o.n || 14}|${o.sides || 6}`, () => new THREE.TorusGeometry(R, r, o.sides || 6, o.n || 14, o.arc || TAU)), color, o);
/** A bendy tube through points, made of few pieces (named, so that it is built once). */
const pipe = (name, pts, r, color, o = {}) => mesh(geo('pipe' + name, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), o.n || pts.length * 3, r, o.sides || 6, false)), color, o);
/** A box with round edges, made of few pieces (k.box's has 588 triangles, this one 108). */
const rb = (w, h, d, color, o = {}) => mesh(geo(`rbx${w}|${h}|${d}|${o.r ?? 0.3}|${o.seg || 1}`, () => new RoundedBoxGeometry(w, h, d, o.seg || 1, o.r ?? 0.3)), color, o);
/** A pill standing up, made of few pieces. */
const pill = (r, len, color, o = {}) => mesh(geo(`pill${r}|${len}`, () => new THREE.CapsuleGeometry(r, len, 2, 6)), color, o);
/** A drop: round at the bottom (y = 0), a point at the top (y = 1), 2 thick at its widest. */
const dropGeo = (seg = 8) => geo('drop' + seg, () => new THREE.LatheGeometry([[0.001, 0], [0.62, 0.05], [0.95, 0.17], [1, 0.3], [0.8, 0.52], [0.42, 0.77], [0.12, 0.94], [0.001, 1]].map((q) => new THREE.Vector2(q[0], q[1])), seg));
const drop = (w, h, color, o = {}) => mesh(dropGeo(o.seg), color, { ...o, s: [w, h, o.d ?? w] });
/** A four-point twinkle (with two short points front and back, so it is never flat). */
const twinkleGeo = () => geo('twinkle', () => {
  const gs = [[1, 0.24, 0.24], [0.24, 1, 0.24], [0.2, 0.2, 0.5]].map((s) => { const g = new THREE.OctahedronGeometry(1, 0); g.scale(s[0], s[1], s[2]); return g; });
  const g = mergeGeometries(gs); gs.forEach((q) => q.dispose()); return g;
});
const twinkle = (r, color, o = {}) => mesh(twinkleGeo(), color, { rough: 0.3, glow: 2.2, ...o, s: r });
/** A puffy heart facing +z: 2 wide, about 1.9 tall, 1.1 thick, its middle at the origin. */
const heartGeo = (n = 8, M = 6) => geo(`heart${n}|${M}`, () => {
  const bez = (p0, p1, p2, p3, t) => { const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; };
  const segs = [[[4.5, 2.5], [4.0, 0.2], [0.5, 0.1], [0.55, 3.0]], [[0.55, 3.0], [0.6, 5.0], [3.1, 6.2], [4.5, 7.6]], [[4.5, 7.6], [5.9, 6.2], [8.4, 5.0], [8.45, 3.0]], [[8.45, 3.0], [8.5, 0.1], [5.0, 0.2], [4.5, 2.5]]];
  const ringP = []; for (const q of segs) for (let i = 0; i < n; i++) { const [x, y] = bez(...q, i / n); ringP.push([x - 4.5, 4 - y]); }
  const N = ringP.length, cy = 0.5, T = 2.25, pos = [], idx = [], S = 1 / 3.95;
  for (let j = 0; j <= M; j++) { const b = (j / M - 0.5) * Math.PI, c = Math.pow(Math.max(0, Math.cos(b)), 0.72), z = Math.sin(b) * T; for (let i = 0; i < N; i++) { const dx = ringP[i][0], dy = ringP[i][1] - cy, a = Math.atan2(dy, dx), w = (1 - c * c) * 0.85; pos.push(lerp(dx, Math.cos(a) * 3.5, w) * c * S, (cy + lerp(dy, Math.sin(a) * 3.3, w) * c - 0.12) * S, z * S); } }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b2 = j * N + ((i + 1) % N), c = a + N, d = b2 + N; idx.push(a, b2, c, b2, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
});
const heart = (r, color, o = {}) => mesh(heartGeo(o.n, o.M), color, { ...o, s: [r, r, r * (o.fat ?? 1)] });
function starPts(n, ro, ri, rot = Math.PI / 2) { const p = []; for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, a = rot + (i * Math.PI) / n; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; }
/** A flat outline made `depth` thick with round edges, built once (see k.slab). */
const cut = (name, pts, depth, color, o = {}) => { const g = geo('cut' + name, () => k.slab(pts, depth, '#ffffff', o).geometry); return mesh(g, color, o); };
/** A leaf: 1 long (along +x from its stalk), 1 wide, 1 thick. */
const leafGeo = () => geo('leaf', () => {
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.45, -1.05, 1, 0); sh.quadraticCurveTo(0.45, 1.05, 0, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.05, bevelSegments: 1, curveSegments: 5 }); g.translate(0, 0, -0.25); return g;
});
/**
 * A band of the head's own skin, `grow` bigger: what is left of the head between lo and hi ([x, y, z] from the
 * middle of the head). Hair caps, headbands, crowns. size: the head's [w, h, d].
 */
function bandGeo(name, grow, lo, hi, size = [14, 10.8, 11.6], r = 4.2) {
  return geo('band' + name, () => {
    const g = new RoundedBoxGeometry(size[0] + grow * 2, size[1] + grow * 2, size[2] + grow * 2, 3, r + grow), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) q.setXYZ(i, clamp(q.getX(i), lo[0], hi[0]), clamp(q.getY(i), lo[1], hi[1]), clamp(q.getZ(i), lo[2], hi[2]));
    g.deleteAttribute('normal'); g.deleteAttribute('uv');
    const m = mergeVertices(g, 0.01), ix = m.index.array, keep = [];
    for (let i = 0; i < ix.length; i += 3) if (ix[i] !== ix[i + 1] && ix[i + 1] !== ix[i + 2] && ix[i] !== ix[i + 2]) keep.push(ix[i], ix[i + 1], ix[i + 2]);
    m.setIndex(keep); m.computeVertexNormals(); return m;
  });
}
/** Where the skin of a head is: a box hw x hh x hd with round corners, standing on y = 0. front(x, y), back(x, y), side(-1 or 1, z, y), top(x, z). */
function surface(hw = 14, hh = 10.8, hd = 11.6, r = Math.min(4.2, hh / 2 - 0.2)) {
  const f = (a, b, c, x, y) => { const dx = Math.max(Math.abs(x) - (a - r), 0), dy = Math.max(Math.abs(y) - (b - r), 0); return c - r + Math.sqrt(Math.max(0, r * r - dx * dx - dy * dy)); };
  return {
    front: (x, y) => [x, y, f(hw / 2, hh / 2, hd / 2, x, y - hh / 2)],
    back: (x, y) => [x, y, -f(hw / 2, hh / 2, hd / 2, x, y - hh / 2)],
    side: (sx, z, y) => [sx * f(hd / 2, hh / 2, hw / 2, z, y - hh / 2), y, z],
    top: (x, z) => [x, hh / 2 + f(hw / 2, hd / 2, hh / 2, x, z), z],
  };
}
const HEAD = surface();

// ---------------------------------------------------------------- see-through stuff with a bright edge (bubbles, glass)
class RimMat extends THREE.MeshStandardMaterial {
  constructor(p) { super(p); this.transparent = true; this.depthWrite = false; }
  onBeforeCompile(sh) {
    const [pw, mid, soft] = this.userData.rim || [2, 0.2, 0];
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', soft ? `
      float rimF = pow( saturate( abs( dot( normalize( normal ), normalize( vViewPosition ) ) ) ), ${pw.toFixed(2)} );
      outgoingLight = totalEmissiveRadiance;
      diffuseColor.a *= rimF;
      #include <opaque_fragment>` : `
      float rimF = pow( 1.0 - saturate( abs( dot( normalize( normal ), normalize( vViewPosition ) ) ) ), ${pw.toFixed(2)} );
      outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance * rimF;
      diffuseColor.a = max( diffuseColor.a * mix( ${mid.toFixed(3)}, 1.0, rimF ), saturate( dot( totalSpecular, vec3( 0.45 ) ) ) * opacity );
      #include <opaque_fragment>`);
  }
  customProgramCacheKey() { return 'unirim' + (this.userData.rim || []).join('_'); }
}
const RIMS = new Map();
/** Clear in the middle, solid and shining (in `rim`) at the edge. o.own: a material of its own, to fade. */
function rimMat(color, rim, o = {}) {
  const key = [color, rim, o.opacity ?? 0.6, o.mid ?? 0.2, o.pow ?? 2.2, o.glow ?? 0.7].join('|');
  if (!o.own && RIMS.has(key)) return RIMS.get(key);
  const m = new RimMat({ color, roughness: o.rough ?? 0.12, metalness: 0, emissive: rim, emissiveIntensity: o.glow ?? 0.7, opacity: o.opacity ?? 0.6 });
  m.userData.rim = [o.pow ?? 2.2, o.mid ?? 0.2, 0];
  if (!o.own) RIMS.set(key, m);
  return m;
}
/** A soft ball of light: brightest in the middle, nothing at its edge. */
function halo(r, color, o = {}) {
  const key = 'halo' + [color, o.opacity ?? 0.5, o.pow ?? 2, o.glow ?? 0.5].join('|');
  let mt = o.own ? null : RIMS.get(key);
  if (!mt) { mt = new RimMat({ color: '#000000', roughness: 1, metalness: 0, emissive: color, emissiveIntensity: o.glow ?? 0.5, opacity: o.opacity ?? 0.5 }); mt.userData.rim = [o.pow ?? 2, 0, 1]; mt.side = THREE.BackSide; if (!o.own) RIMS.set(key, mt); }
  const m = new THREE.Mesh(geo('haloball', () => new THREE.SphereGeometry(1, 16, 10)), mt);
  m.castShadow = false; m.receiveShadow = false; m.scale.setScalar(r); m.renderOrder = -1;
  if (o.at) m.position.set(o.at[0], o.at[1], o.at[2] || 0);
  return m;
}
/** A bubble: a clear ball with a bright rim. */
const bubbleGeo = (seg = 14) => geo('bub' + seg, () => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)));
function bubble(r, color, rim, o = {}) {
  const m = new THREE.Mesh(bubbleGeo(o.seg), rimMat(color, rim, o));
  m.castShadow = false; m.receiveShadow = false;
  return k.place(m, { ...o, s: o.s ? [r * o.s[0], r * o.s[1], r * o.s[2]] : r });
}
/** A colour that shines by itself and keeps its colour when it is bright. */
const hot = (color, glow, o = {}) => ({ ...o, mat: k.mat(k.darken(color, o.dark ?? 0.55), { rough: o.rough ?? 0.5, glow, glowColor: color, opacity: o.opacity, own: o.own, side: o.side }) });

// ---------------------------------------------------------------- joining: fewer, cheaper pieces
const TOY = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0 });
const M4 = new THREE.Matrix4();
/**
 * Join every still part under `root` into as few meshes as can be: all the plain coloured parts become ONE mesh
 * painted with their colours; shining, metal, glossy and flat-cut parts are joined by material (as k.bake does).
 * Parts that move by themselves stay out: mark them userData.live = true (see mov). all: join the glossy and the
 * metal parts into the painted mesh too (for crowds).
 */
function pack(root, all = false) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), by = new Map(), gone = [];
  const walk = (o) => {
    if (o !== root && (o.userData.live || o.userData.lamp)) return;
    if (o.isMesh && !o.isInstancedMesh && !o.material.map && !o.material.transparent && o.visible) {
      const mt = o.material, g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'color') g.deleteAttribute(n);
      M4.multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(M4);
      if (M4.determinant() < 0) for (const n of Object.keys(g.attributes)) { const a = g.attributes[n], w = a.itemSize, q = a.array; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < w; j++) { const t = q[(i + 1) * w + j]; q[(i + 1) * w + j] = q[(i + 2) * w + j]; q[(i + 2) * w + j] = t; } }
      const shines = mt.emissive && mt.emissive.r + mt.emissive.g + mt.emissive.b > 0.001 && mt.emissiveIntensity > 0;
      const plain = mt === TOY || (!mt.flatShading && mt.side === THREE.FrontSide && !shines && (all || (mt.metalness === 0 && mt.roughness >= 0.3)));
      if (plain) {
        if (!mt.vertexColors || !g.attributes.color) { const c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) { c[i] = mt.color.r; c[i + 1] = mt.color.g; c[i + 2] = mt.color.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
      } else if (g.attributes.color && !mt.vertexColors) g.deleteAttribute('color');
      const key = plain ? 'toy' : mt.uuid + (o.castShadow ? 'c' : 'n');
      if (!by.has(key)) by.set(key, { m: plain ? TOY : mt, cast: plain || o.castShadow, gs: [] });
      by.get(key).gs.push(g); gone.push(o);
    }
    o.children.slice().forEach(walk);
  };
  walk(root);
  gone.forEach((o) => { if (o.children.length === 0 && o.parent) o.parent.remove(o); else o.visible = false; });
  for (const { m, cast, gs } of by.values()) {
    const g = mergeGeometries(gs); gs.forEach((q) => q.dispose());
    if (!g) continue;
    const me = new THREE.Mesh(g, m); me.castShadow = cast; me.receiveShadow = true; me.userData.baked = true;
    root.add(me);
  }
  return root;
}
/** A part that moves by itself: its own still parts are joined, and it stays out of its parent's joining. */
const mov = (g, all) => { pack(g, all); g.userData.live = true; return g; };
/** Swap the round parts of a figure for coarser ones (nobody can tell at the size of a hero). lv 2: coarser still, for crowds. */
function slim(p, lv = 1) {
  const cs = lv > 1 ? [2, 8] : [3, 10];
  const capsule = (me) => { const q = me.geometry.parameters; me.geometry = geo(`cap${q.radius}|${q.height}|${cs}`, () => new THREE.CapsuleGeometry(q.radius, q.height, cs[0], cs[1])); };
  const rbox = (me, seg) => { const q = me.geometry.parameters; if (q && q.radius !== undefined) me.geometry = geo(`rb${q.width}|${q.height}|${q.depth}|${q.radius}|${seg}`, () => new RoundedBoxGeometry(q.width, q.height, q.depth, seg, q.radius)); };
  const ballS = (me, seg) => { const q = me.geometry.parameters; me.geometry = geo(`sb${q.radius}|${seg}`, () => new THREE.SphereGeometry(q.radius, seg, Math.max(5, Math.round(seg * 0.7)))); };
  for (const j of [p.armL, p.armR, p.foreL, p.foreR, p.legL, p.legR]) capsule(j.children[0]);
  rbox(p.legL.children[1], lv > 1 ? 1 : 2); rbox(p.legR.children[1], lv > 1 ? 1 : 2);
  rbox(p.torso, 2); rbox(p.upper.children[1], lv > 1 ? 1 : 2); rbox(p.upper.children[2], 1);
  p.upper.children[2].material = k.mat(p.colors.buckle, { rough: 0.32 }); // (the buckle is painted like the rest: one mesh less)
  if (lv > 1) rbox(p.headMesh, 2);
  ballS(p.handL, lv > 1 ? 10 : 12); ballS(p.handR, lv > 1 ? 10 : 12);
  p.eyes.forEach((e) => { ballS(e.children[0], lv > 1 ? 10 : 14); ballS(e.children[1], 6); });
  p.head.children.forEach((q) => { if (q.isMesh && q !== p.headMesh && q !== p.mouth) ballS(q, 8); }); // the rosy cheeks
  if (p.mouth) { const a = Math.PI * 0.72; p.mouth.geometry = geo('mouth' + lv, () => new THREE.TorusGeometry(1.9, 0.3, lv > 1 ? 4 : 6, lv > 1 ? 8 : 12, a)); }
}
/** Join the still parts of every joint of a figure (after it is dressed). */
function packFigure(p, all = false) {
  const [e0, e1] = p.eyes;
  if (e0 && e1) { const dx = e1.position.x - e0.position.x; e1.children.slice().forEach((q) => { q.position.x += dx; e0.add(q); }); } // both eyes blink as one mesh
  const joints = [p.legL, p.legR, p.foreL, p.foreR, p.armL, p.armR, ...p.eyes, p.head, p.upper];
  joints.forEach((j) => { j.userData.live = true; });
  joints.forEach((j) => pack(j, all));
}

// ---------------------------------------------------------------- what the heroes share
const AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1), QB = new THREE.Quaternion(), VA = new THREE.Vector3();
/** Keep something held in a hand upright, whatever the arm is doing. */
function upright(g, p, arm, fore) {
  g.quaternion.setFromAxisAngle(AX, -fore.rotation.x).multiply(QB.setFromAxisAngle(AZ, -arm.rotation.z)).multiply(QB.setFromAxisAngle(AX, -arm.rotation.x - p.upper.rotation.x));
}
/** How the hero moves, smoothed: run 0..1, up (rising +, falling -), cast 0..1, idle 0..1, still 0..1 (not going anywhere), t. */
function motion() {
  const m = { run: 0, up: 0, cast: 0, idle: 1, still: 1, t: 0, act: 'idle' };
  m.step = (s, dt, f) => {
    m.t = (s.t || 0) + f.seed; m.act = f.act;
    m.run = ease(m.run, clamp(Math.abs(s.vx || 0) / 110, 0, 1.5), 9, dt);
    m.up = ease(m.up, clamp(-(s.vy || 0) / 200, -1.4, 1.4), 8, dt);
    m.cast = ease(m.cast, s.act === 'cast' ? 1 : s.act === 'charge' ? 0.7 : 0, s.act === 'cast' ? 20 : 6, dt);
    m.idle = ease(m.idle, f.act === 'idle' ? 1 : 0, 8, dt);
    m.still = ease(m.still, f.act === 'idle' || f.act === 'cast' || f.act === 'charge' || f.act === 'sit' || f.act === 'cheer' ? 1 : 0, 8, dt);
  };
  return m;
}
/** Bend an arm towards a pose of its own: swing forward, spread sideways, bend the elbow (degrees), by `w` 0..1. side: 0 left (-x), 1 right. */
function armTo(p, side, swing, spread, bend, w) {
  const arm = side ? p.armR : p.armL, fore = side ? p.foreR : p.foreL;
  arm.rotation.x = lerp(arm.rotation.x, -swing * RAD, w); arm.rotation.z = lerp(arm.rotation.z, (side ? 1 : -1) * spread * RAD, w); fore.rotation.x = lerp(fore.rotation.x, -bend * RAD, w);
}
/** Eyelashes for the girls: two little flicks at the outer corner of each eye (they blink with it). */
function lashes(p) {
  const o = { rough: 0.25, shadow: false };
  p.eyes.forEach((e, i) => { const sx = i ? 1 : -1; e.add(pill(0.17, 0.8, p.colors.ink, { ...o, at: [sx * 1.0, 1.35, 0.2], rot: [0, 0, -sx * 0.75] }), pill(0.16, 0.7, p.colors.ink, { ...o, at: [sx * 1.4, 0.75, 0.1], rot: [0, 0, -sx * 1.2] })); });
}
/** The badge on the chest: a round plate with the sign of the league or of the hero on it. */
function badge(p, plate, sign, o = {}) {
  const z = 2.9 * (o.bulk || 1), g = k.grp({ at: [0, 4.4, z] });
  if (plate) g.add(o.hex ? k.cyl(2.3, 2.3, 0.5, plate, { seg: 6, rough: 0.35, rot: [Math.PI / 2, 0, 0], at: [0, 0, 0.1] }) : k.cyl(2.15, 2.15, 0.5, plate, { seg: 16, rough: 0.35, rot: [Math.PI / 2, 0, 0], at: [0, 0, 0.1] }));
  sign(g); p.upper.add(g);
  return g;
}
const heartSign = (col) => (g) => g.add(heart(1.32, col, { n: 6, M: 4, fat: 0.5, rough: 0.4, at: [0, -0.05, 0.4], shadow: false }));
/** The glowing trims of the Future League: a lit belt, a ring at each wrist and soles that light up. */
function trims(p, col, glow = 1.4, skipR = false) {
  const o = hot(col, glow, { shadow: false });
  p.upper.add(rb(9.25, 0.5, 6.45, col, { ...o, r: 0.2, at: [0, 0.75, 0] }));
  for (const f of skipR ? [p.foreL] : [p.foreL, p.foreR]) f.add(ring(1.5, 0.3, col, { ...o, n: 10, sides: 5, rot: [Math.PI / 2, 0, 0], at: [0, -1.55, 0] }));
  for (const l of [p.legL, p.legR]) l.add(rb(4.05, 0.42, 5.75, col, { ...o, r: 0.15, at: [0, -5.85, 0.95] }));
}
/** The sign of the Future League: a dark six-sided plate with a little lit diamond. */
const futureSign = (col) => (g) => g.add(mesh(geo('diamond', () => new THREE.OctahedronGeometry(1, 0)), col, { ...hot(col, 1.4, { shadow: false }), s: [1.15, 1.15, 0.4], at: [0, 0, 0.42] }));

// Every hero: spec(d) (more for figure()), girl (eyelashes), and dress(p, d, m, fig) which hangs the extras on the
// joints `p` and returns what moves them each frame: (s, dt) => {}   (m is the smoothed motion, already stepped).
const HERO = {};

// ================================================================ THE LEAGUE OF NICENESS
// ---------------- Sunny: kindness, pink. A big heart on her hairband that beats, and little hearts that float up.
HERO.sunny = {
  girl: true,
  spec: () => ({ glove: '#ffffff', boot: '#ffffff', buckle: '#ffffff', belt: '#c02c66' }),
  dress(p, d, m) {
    const HOT = '#ff2f6e';
    badge(p, '#ffffff', heartSign(HOT));
    p.head.add(mesh(bandGeo('hairband', 0.34, [-9, 1.4, -1.0], [9, 9, 1.0]), '#ffffff', { rough: 0.45, at: [0, 5.4, 0] }));
    const big = mov(k.grp({ at: [0, 2.85, 0.1] }, heart(3.0, HOT, { rough: 0.3, glow: 0.3, glowColor: '#ff1f5e', fat: 1.15 }), k.ball(0.5, '#ffffff', { seg: 8, glow: 0.5, s: [1.5, 0.8, 0.5], rot: [0, 0, 0.6], at: [-1.45, 1.0, 1.55], shadow: false })));
    p.top.add(big);
    const tails = [-1, 1].map((sx) => { // two bunches of hair, tied with white bobbles
      const j = mov(k.grp({ at: [sx * 7.2, 7.6, -0.4] }, k.ball(1.0, '#ffffff', { seg: 8, rough: 0.45 }), drop(1.3, 6.2, '#c02c66', { rough: 0.5, d: 1.25, rot: [0, 0, Math.PI], at: [sx * 0.75, 0.1, 0] })));
      p.head.add(j); return j;
    });
    const minis = [0, 1].map((i) => { const h = heart(1.05, '#ffd0e2', { n: 6, M: 4, ...hot('#ff9ac4', 1.1, { dark: 0.25 }), shadow: false }); h.userData.live = true; p.top.add(h); return h; });
    const lamp = k.lamp('#ff9ac4', 0, 60, { at: [0, 6, 17] }); p.upper.add(lamp);
    const sw = [0, 0];
    return (s, dt) => {
      const t = m.t, c = m.cast, b = Math.max(0, Math.sin(t * 4.6)) ** 6 + 0.55 * Math.max(0, Math.sin(t * 4.6 - 0.8)) ** 6; // her heart beats: lub-dub
      big.scale.setScalar(1 + b * 0.13 + c * 0.36); big.rotation.z = Math.sin(t * 1.7) * 0.07; big.rotation.y = Math.sin(t * 0.9) * 0.3; big.rotation.x = -clamp(m.run * 0.2, 0, 0.3);
      sw[0] = ease(sw[0], clamp(m.run * 0.5 - m.up * 0.6, -0.9, 0.9), 8, dt); sw[1] = ease(sw[1], clamp(-m.up, -1, 1), 6, dt);
      tails.forEach((j, i) => { const sx = i ? 1 : -1; j.rotation.x = sw[0] + Math.sin(t * 2.6 + i) * 0.05; j.rotation.z = sx * (0.3 + Math.max(0, sw[1]) * 0.9 + m.run * 0.12) + Math.sin(t * 2.1 + i * 2) * 0.05; });
      minis.forEach((h, i) => { // a little heart floats up on each side, one after the other
        const u = (t * 0.42 + i * 0.5) % 1, sx = i ? 1 : -1, on = Math.sin(Math.PI * Math.min(1, u * 1.15)) * (0.6 + 0.4 * m.still + c * 0.5);
        h.position.set(sx * (5.4 + Math.sin(u * 5 + i) * 0.6), 0.8 + u * 4.2, 0.6); h.scale.setScalar(Math.max(0.001, 1.05 * on)); h.rotation.z = sx * -0.3 + Math.sin(u * 6) * 0.2;
      });
      lamp.userData.lamp.strength = c * 0.8;
    };
  },
};

// ---------------- Bubble Bea: bubbles, teal. Her head is in a big soap bubble; she blows bubbles with her wand.
HERO.bea = {
  girl: true,
  spec: (d) => ({ glove: d.light, boot: d.shade, buckle: '#ffffff' }),
  dress(p, d, m) {
    const FOAM = '#e2fffa', RIM = '#58ecd8';
    badge(p, '#ffffff', heartSign(d.shade));
    p.upper.add(ring(4.5, 1.0, d.light, { rough: 0.4, n: 16, s: [1.04, 0.74, 1], rot: [Math.PI / 2, 0, 0], at: [0, 7.25, 0] })); // the collar the bubble sits on
    p.top.add(k.ball(1.5, FOAM, { seg: 10, rough: 0.35, at: [-1.3, 0.5, 0.5] }), k.ball(1.25, FOAM, { seg: 10, rough: 0.35, at: [1.1, 0.6, -0.3] }), k.ball(1.0, FOAM, { seg: 8, rough: 0.35, at: [0.1, 1.5, 0.3] })); // a tuft of foam for hair
    const helm = k.grp({ at: [0, 5.6, 0], s: [8.0, 8.4, 8.3] }, bubble(1, '#c8fbf3', RIM, { seg: 20, opacity: 0.62, mid: 0.07, pow: 2.0, glow: 0.55 }),
      ring(0.7, 0.05, '#ffffff', { arc: 0.34 * Math.PI, n: 8, sides: 5, glow: 0.8, rot: [0, 0, 0.58 * Math.PI], at: [0, 0, 0.72], shadow: false }),
      k.ball(0.062, '#ffffff', { seg: 6, glow: 0.8, at: [Math.cos(0.45 * Math.PI) * 0.7, Math.sin(0.45 * Math.PI) * 0.7, 0.72], shadow: false }),
      ring(0.78, 0.03, '#ffffff', { arc: 0.28 * Math.PI, n: 6, sides: 4, glow: 0.5, rot: [0, 0, -0.4 * Math.PI], at: [0, 0, 0.63], shadow: false }));
    helm.userData.live = true; p.head.add(helm);
    // the wand: a stick and a hoop with a film of soap
    const tip = k.grp({ at: [0, 5.9, 0] });
    const wand = k.grp({ at: [0, -3.0, 0], rot: [63 * RAD, 0.7, 0] }, k.cyl(0.4, 0.4, 4.6, '#ffd84d', { seg: 6, rough: 0.4, at: [0, 1.8, 0] }), ring(1.95, 0.42, '#ffd84d', { rough: 0.35, n: 14, at: [0, 5.9, 0] }),
      mesh(geo('film', () => new THREE.CircleGeometry(1.75, 14)), '#c8fbf3', { opacity: 0.38, glow: 0.35, glowColor: RIM, side: 2, rough: 0.1, at: [0, 5.9, 0], shadow: false }), tip);
    p.foreR.add(wand);
    const bubs = [0, 1, 2].map((i) => { const b = bubble(1, '#c8fbf3', RIM, { seg: 12, opacity: 0.66, mid: 0.16, pow: 1.8, glow: 0.6 }); b.userData.live = true; b.userData.from = new THREE.Vector3(8, 12, 6); b.userData.u = 1; p.all.add(b); return b; });
    let show = 0;
    return (s, dt) => {
      const t = m.t, c = m.cast, w = Math.sin(t * 5.2) * 0.012;
      helm.scale.set(8.0 * (1 + w), 8.4 * (1 - w), 8.3 * (1 + w)); helm.rotation.z = Math.sin(t * 1.3) * 0.05;
      for (const [arm, sx] of [[p.armL, -1], [p.armR, 1]]) arm.rotation.z += sx * clamp((-arm.rotation.x - 1.7) / 0.9, 0, 1) * 0.32; // her arms go up ROUND the bubble
      show = ease(show, m.still, 6, dt);
      bubs.forEach((b, i) => { // bubbles leave the hoop, wobble up and pop
        const u = (t * (0.36 + c * 0.5) + i / 3) % 1;
        if (u < b.userData.u) { tip.updateWorldMatrix(true, false); p.all.worldToLocal(tip.getWorldPosition(b.userData.from)); }
        b.userData.u = u;
        const r = (0.5 + u * (1.25 - i * 0.2)) * (u > 0.92 ? (1 - u) / 0.08 : 1) * Math.min(1, u * 8) * show, f = b.userData.from;
        b.position.set(f.x + Math.sin(u * 7 + i * 2) * 1.1 * u, f.y + u * (9 + i), f.z + u * 1.5); b.scale.set(r * (1 + w * 4), r * (1 - w * 4), r); b.visible = r > 0.02;
      });
    };
  },
};

// ---------------- Clink: magnets, red and silver. A horseshoe magnet stands on his head; a nut and a bolt hang in the air beside it.
const SILVER = '#d8dde6', STEEL = { rough: 0.3, metal: 0.55 };
const magnetPts = (Ro, Ri, cy, top) => { const q = []; for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; q.push([Math.cos(a) * Ro, cy + Math.sin(a) * Ro]); } q.push([Ro, top], [Ri, top]); for (let i = 10; i >= 0; i--) { const a = Math.PI + (i / 10) * Math.PI; q.push([Math.cos(a) * Ri, cy + Math.sin(a) * Ri]); } q.push([-Ri, top], [-Ro, top]); return q; };
HERO.clink = {
  spec: () => ({ glove: SILVER, boot: '#8c95a8', buckle: SILVER, belt: '#5a1218' }),
  dress(p, d, m) {
    badge(p, SILVER, heartSign(d.main));
    for (const sx of [-1, 1]) p.head.add(k.cyl(1.35, 1.35, 1.3, SILVER, { ...STEEL, seg: 6, rot: [0, 0, Math.PI / 2], at: [sx * 7.3, 5.3, 0] }), k.cyl(0.6, 0.6, 1.7, '#8c95a8', { ...STEEL, seg: 8, rot: [0, 0, Math.PI / 2], at: [sx * 7.4, 5.3, 0] })); // a bolt at each temple
    const mag = mov(k.grp({ rot: [0, 0.5, 0] }, cut('magnet', magnetPts(3.6, 1.7, 3.0, 4.7), 2.2, d.main, { bevel: 0.35, rough: 0.4 }),
      rb(2.05, 1.5, 2.3, SILVER, { ...STEEL, r: 0.3, at: [-2.65, 5.35, 0] }), rb(2.05, 1.5, 2.3, SILVER, { ...STEEL, r: 0.3, at: [2.65, 5.35, 0] })));
    const sp = [twinkle(1.2, '#e8f6ff', { glowColor: '#9ad6ff', at: [0, 5.6, 0] }), twinkle(0.9, '#e8f6ff', { glowColor: '#9ad6ff', at: [0, 4.6, 0.5] })];
    const nut = ring(0.78, 0.36, SILVER, { ...STEEL, n: 6, sides: 4 }), bolt = mov(k.grp({}, k.cyl(0.32, 0.32, 1.7, SILVER, { ...STEEL, seg: 6 }), k.cyl(0.68, 0.68, 0.55, SILVER, { ...STEEL, seg: 6, at: [0, 0.95, 0] })));
    nut.userData.live = true; sp.forEach((q) => { q.userData.live = true; });
    const top = k.grp({}, mag, nut, bolt, ...sp); top.rotation.y = 0.45; top.userData.live = true; p.top.add(top);
    return () => {
      const t = m.t, c = m.cast, pull = c * 2.5 + 0.25 * Math.sin(t * 9) * (1 - c);
      mag.rotation.z = Math.sin(t * 1.6) * 0.04 + c * Math.sin(t * 40) * 0.03; mag.scale.setScalar(1 + c * 0.14);
      nut.position.set(-6.1 + pull, 5.2 + Math.sin(t * 2.3) * 0.5 * (1 - c), 0.3); nut.rotation.set(t * 1.7, t * 1.1, 0);
      bolt.position.set(6.2 - pull, 4.6 + Math.sin(t * 2.3 + 2) * 0.5 * (1 - c), -0.3); bolt.rotation.set(0.4, 0, 1.2 + Math.sin(t * 1.9) * 0.5);
      sp.forEach((q, i) => { const on = Math.sin(t * (6.1 + i * 2.3) + i * 2) > 0.45 - c * 1.4; q.visible = on; if (on) { q.position.x = Math.sin(t * 23 + i * 3) * 1.6; q.scale.setScalar((1.2 - i * 0.3) * (0.7 + 0.3 * Math.sin(t * 41 + i)) * (1 + c * 0.7)); q.rotation.z = t * 3 + i; } });
    };
  },
};

// ---------------- Hum: sound, violet. Big headphones, a row of bars on top that jump to the beat, and rings of sound.
HERO.hum = {
  spec: (d) => ({ glove: d.light, buckle: d.emblem }),
  dress(p, d, m) {
    const DARKV = '#2a1c78', Y = d.emblem;
    badge(p, Y, heartSign(d.shade));
    p.head.add(mesh(bandGeo('phones', 0.78, [-9, 2.4, -1.25], [9, 9, 1.25]), DARKV, { rough: 0.5, at: [0, 5.4, 0] }));
    for (const sx of [-1, 1]) p.head.add(k.cyl(3.25, 3.25, 2.1, d.shade, { seg: 14, rough: 0.45, rot: [0, 0, Math.PI / 2], at: [sx * 8.0, 5.3, 0] }), k.cyl(3.5, 3.5, 0.9, DARKV, { seg: 14, rough: 0.6, rot: [0, 0, Math.PI / 2], at: [sx * 7.2, 5.3, 0] }),
      ring(1.9, 0.34, Y, { ...hot(Y, 1.2, { dark: 0.2 }), n: 12, sides: 5, rot: [0, Math.PI / 2, 0], at: [sx * 9.05, 5.3, 0], shadow: false }), k.ball(0.9, DARKV, { seg: 8, s: [0.5, 1, 1], at: [sx * 9.05, 5.3, 0] }));
    const bar = (x, h, col) => rb(1.05, h, 1.5, col, { ...hot(col, 1.15, { dark: 0.2 }), r: 0.3, at: [x, h / 2, 0], shadow: false });
    const A = mov(k.grp({ at: [0, 0.7, 0] }, bar(-3.4, 1.7, Y), bar(0, 3.0, Y), bar(3.4, 1.9, Y))), B = mov(k.grp({ at: [0, 0.7, 0] }, bar(-1.7, 2.5, '#7dffd0'), bar(1.7, 2.2, '#7dffd0')));
    p.top.add(A, B);
    const pairGeo = geo('humrings', () => { const a = new THREE.TorusGeometry(1, 0.075, 5, 18), b = a.clone(); a.rotateY(Math.PI / 2); b.rotateY(Math.PI / 2); a.translate(1, 0, 0); b.translate(-1, 0, 0); const g = mergeGeometries([a, b]); a.dispose(); b.dispose(); return g; });
    const rings = [0, 1].map(() => { const r = mesh(pairGeo, d.light, { glow: 1.1, glowColor: '#b49cff', opacity: 0.8, own: true, at: [0, 5.3, 0], shadow: false }); r.userData.live = true; p.head.add(r); return r; });
    return () => {
      const t = m.t, c = m.cast, beat = Math.abs(Math.sin(t * 5.4));
      A.scale.y = 0.45 + 0.75 * beat + c * 0.3; B.scale.y = 0.45 + 0.75 * Math.abs(Math.sin(t * 5.4 + 1.3)) + c * 0.3;
      p.head.rotation.x += (beat - 0.5) * 0.05 * m.idle; // he nods to his music
      rings.forEach((r, i) => { const u = (t * (0.7 + c * 1.6) + i * 0.5) % 1; r.scale.set(9.3 + u * 3.0, 1.5 + u * 2.7, 1.5 + u * 2.7); r.material.opacity = Math.sin(Math.PI * u) * (0.55 + c * 0.4); });
    };
  },
};

// ---------------- Patch: fix-it, green with cream patches sewn on. A tool belt, a wrench, and a roll of tape for a hat.
/** A patch of cloth sewn on with big stitches, facing +z. */
function sewn(w, h, col, ink, o = {}) {
  const g = k.grp(o, rb(w, h, 0.4, col, { r: 0.18, rough: 0.6 })), st = (x, y, up) => g.add(k.box(up ? 0.22 : 0.8, up ? 0.8 : 0.22, 0.2, ink, { at: [x, y, 0.2], shadow: false }));
  const nx = Math.max(2, Math.round(w / 1.1)), ny = Math.max(2, Math.round(h / 1.1));
  for (let i = 0; i < nx; i++) { const x = -w / 2 + (i + 0.5) * (w / nx); st(x, h / 2 - 0.1, true); st(x, -h / 2 + 0.1, true); }
  for (let i = 0; i < ny; i++) { const y = -h / 2 + (i + 0.5) * (h / ny); st(-w / 2 + 0.1, y, false); st(w / 2 - 0.1, y, false); }
  return g;
}
HERO.patch = {
  spec: (d) => ({ glove: d.light, belt: '#8a5a2e', buckle: d.light, boot: '#6a4420' }),
  dress(p, d, m) {
    const CREAM = d.light, INK = '#3d2a14', LEATHER = '#a06a35', TAPE = '#f6e4a6';
    badge(p, CREAM, heartSign(d.shade));
    const f = HEAD.front(-3.9, 8.7), sd = HEAD.side(1, 0.8, 3.6), bk = HEAD.back(2.4, 6.6);
    p.head.add(sewn(3.3, 2.9, CREAM, INK, { at: [f[0], f[1], f[2] - 0.1], rot: [-0.3, -0.25, 0.2] }), sewn(2.7, 2.5, '#e8b46a', INK, { at: [sd[0] - 0.1, sd[1], sd[2]], rot: [0, Math.PI / 2, -0.15] }), sewn(3.0, 2.6, CREAM, INK, { at: [bk[0], bk[1], bk[2] + 0.1], rot: [0, Math.PI, 0.2] }));
    p.upper.add(sewn(2.5, 2.2, '#e8b46a', INK, { at: [-2.2, 2.6, 2.85], rot: [0, 0, -0.15] }), sewn(3.0, 2.6, CREAM, INK, { at: [1.2, 4.2, -2.85], rot: [0, Math.PI, 0.12] }));
    p.legL.add(sewn(2.1, 1.9, CREAM, INK, { at: [0, -2.3, 1.55], rot: [0, 0, 0.1] }));
    // the tool belt: two pouches, a screwdriver in one, a hammer hanging at the back
    for (const sx of [-1, 1]) p.upper.add(rb(2.1, 2.4, 1.3, LEATHER, { r: 0.35, rough: 0.6, at: [sx * 2.7, -0.2, 3.3] }), rb(2.25, 1.0, 1.45, '#c08a4c', { r: 0.3, rough: 0.6, at: [sx * 2.7, 0.75, 3.35] }));
    p.upper.add(k.cyl(0.45, 0.45, 1.7, '#ffd23f', { seg: 8, rough: 0.4, at: [2.7, 2.0, 3.45] }), k.cyl(0.16, 0.16, 1.2, SILVER, { ...STEEL, seg: 5, at: [2.7, 1.0, 3.45] }),
      k.cyl(0.3, 0.3, 3.8, '#c08a4c', { seg: 6, rough: 0.6, rot: [0, 0, 0.25], at: [-2.1, -0.9, -3.5] }), rb(2.3, 1.05, 1.05, SILVER, { ...STEEL, r: 0.2, rot: [0, 0, 0.25], at: [-2.6, 1.1, -3.5] }));
    // the roll of tape on his head, with its loose end
    const roll = k.grp({ rot: [Math.PI / 2, 0, 0] }, k.lathe([[1.3, -0.8], [2.45, -0.8], [2.62, -0.6], [2.62, 0.6], [2.45, 0.8], [1.3, 0.8], [1.3, -0.8]], TAPE, { seg: 16, rough: 0.5 }), k.lathe([[0.95, -0.87], [1.38, -0.87], [1.38, 0.87], [0.95, 0.87], [0.95, -0.87]], '#b98a50', { seg: 12, rough: 0.7 }));
    const end = mov(k.grp({ at: [-2.2, 0, 0] }, k.box(1.9, 0.16, 1.55, TAPE, { rough: 0.5, at: [-0.95, 0, 0] })));
    const loose = mov(k.grp({ at: [-0.2, 2.56, 0] }, k.box(2.3, 0.16, 1.55, TAPE, { rough: 0.5, at: [-1.1, 0, 0] })));
    loose.add(end);
    p.top.add(k.grp({ at: [0.5, 2.25, 0], rot: [0, 0.6, 0] }, roll, loose));
    // the wrench in his hand
    const wr = mov(k.grp({ at: [0, -3.0, 0], rot: [63 * RAD, 0.75, 0] }, rb(1.0, 5.0, 0.6, SILVER, { ...STEEL, r: 0.22, at: [0, 1.5, 0] }),
      ring(1.1, 0.52, SILVER, { ...STEEL, arc: 1.5 * Math.PI, n: 9, sides: 5, s: [1, 1, 0.62], rot: [0, 0, 0.75 * Math.PI], at: [0, 4.9, 0] }), ring(0.85, 0.4, SILVER, { ...STEEL, n: 9, sides: 5, s: [1, 1, 0.75], at: [0, -1.6, 0] })));
    p.foreR.add(wr);
    let spin = 0, wait = 2.5;
    return (s, dt) => {
      const t = m.t, flap = clamp(m.run * 0.5 - m.up * 0.5, -0.6, 0.9);
      loose.rotation.z = -0.25 - flap * 0.5 + Math.sin(t * 3.1) * 0.12; end.rotation.z = 0.5 - flap * 0.5 + Math.sin(t * 3.1 - 1.2) * 0.3;
      wait -= dt * m.idle; if (wait < 0) { wait = 3.5 + Math.random() * 2; spin = TAU; } // now and then he twirls his wrench
      spin = ease(spin, 0, 5, dt); wr.rotation.y = 0.75 + spin + m.cast * Math.sin(t * 24) * 0.5;
    };
  },
};

// ================================================================ THE ANCIENT LEAGUE OF NICENESS (after src/time/heroes_hd.js)
const FUR = '#8a5a2b', FURL = '#c79a5e', FURD = '#5e3a18', BONE = '#f4ecd8';
const TORSO = surface(8.6, 7.4, 5.8, 2.5); // (its y = 0 is at -0.2 of the body joint)
/** The furs of long ago: a wrap over one shoulder, and a skirt with a ragged hem and pale spots. */
function furWrap(p, tooth = true) {
  const sash = geo('sash', () => { // the body's own shape, a little bigger: what is left of it along a slanting band
    const g = new RoundedBoxGeometry(9.5, 7.9, 6.7, 2, 2.9), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const mid = 0.3 - 0.72 * q.getX(i); q.setY(i, mid + clamp(q.getY(i) - mid, -1.45, 1.45)); }
    g.deleteAttribute('normal'); g.deleteAttribute('uv');
    const m = mergeVertices(g, 0.01), ix = m.index.array, keep = [];
    for (let i = 0; i < ix.length; i += 3) if (ix[i] !== ix[i + 1] && ix[i + 1] !== ix[i + 2] && ix[i] !== ix[i + 2]) keep.push(ix[i], ix[i + 1], ix[i + 2]);
    m.setIndex(keep); m.computeVertexNormals(); return m;
  });
  const g = k.grp({}, mesh(sash, FUR, { rough: 0.8, at: [0, 3.5, 0] }), k.lathe([[4.45, 1.75], [5.0, 0.6], [5.5, -0.9], [5.8, -2.0], [4.2, -1.9]], FUR, { seg: 14, rough: 0.8, s: [1, 1, 0.76] }));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.26; g.add(k.cone(0.95, 1.5, FUR, { seg: 4, rough: 0.8, rot: [Math.PI, a, 0], at: [Math.cos(a) * 5.25, -2.55, Math.sin(a) * 5.25 * 0.76] })); }
  [[0.5, -0.3], [1.5, -1.2], [2.5, 0.2], [3.6, -0.9], [4.6, -0.1], [5.6, -1.3]].forEach(([a, y]) => { const r = 5.25 - y * 0.32; g.add(k.ball(0.55, FURL, { seg: 6, rough: 0.8, s: [1, 0.8, 1], at: [Math.cos(a) * r, y, Math.sin(a) * r * 0.76] })); });
  g.add(k.ball(0.5, FURL, { seg: 6, at: [-3.0, 5.6, 3.25] }), k.ball(0.45, FURL, { seg: 6, at: [2.6, 1.9, 3.3] }), k.ball(0.5, FURL, { seg: 6, at: [-2.2, 5.2, -3.3] }), k.ball(0.45, FURL, { seg: 6, at: [1.8, 2.6, -3.35] }));
  if (tooth) g.add(k.cone(0.5, 1.5, BONE, { seg: 5, rough: 0.4, rot: [Math.PI, 0, 0.5], at: [-1.6, 5.9, 3.5] })); // a tooth on a string
  p.upper.add(g);
}
const FURSPEC = { boot: FUR, belt: FURD, buckle: BONE };

// ---------------- Ooma: the leader, who calls the dinosaurs. A crown of three dinosaur feathers and a necklace of teeth.
function feather(col, h) {
  const w = 1.3, pts = [[-0.45, 0], [-1.0, 0.25 * h], [-1.08, 0.5 * h], [-0.8, 0.8 * h], [0, h], [0.8, 0.8 * h], [1.08, 0.5 * h], [1.0, 0.25 * h], [0.45, 0]].map(([x, y]) => [x * w, y]);
  return k.grp({}, cut('feather' + h, pts, 0.5, col, { bevel: 0.16, rough: 0.55 }), k.box(1.9 * w, h * 0.13, 0.62, mix(col, '#141424', 0.4), { at: [0, h * 0.66, 0] }), k.box(0.22, h * 0.86, 0.7, mix(col, '#ffffff', 0.65), { at: [0, h * 0.47, 0] }));
}
HERO.ooma = {
  girl: true,
  spec: () => ({ ...FURSPEC }),
  dress(p, d, m) {
    furWrap(p, false);
    badge(p, BONE, (g) => { const B = '#7a3a20', o = { seg: 6, rough: 0.5, shadow: false }; g.add(k.ball(0.85, B, { ...o, s: [1, 0.85, 0.4], at: [0, -0.6, 0.4] })); [[-1.0, 0.45, 0.3], [0, 0.95, 0], [1.0, 0.45, -0.3]].forEach(([x, y, r]) => g.add(k.ball(0.5, B, { ...o, s: [0.75, 1.15, 0.4], rot: [0, 0, r], at: [x, y, 0.4] }))); }); // a dinosaur's footprint
    p.upper.add(ring(4.7, 0.2, FURD, { n: 14, sides: 4, s: [1, 0.72, 1], rot: [Math.PI / 2 + 0.42, 0, 0], at: [0, 6.5, 0.5] }));
    for (const sx of [-1, 1]) p.upper.add(k.cone(0.48, 1.4, BONE, { seg: 5, rough: 0.4, rot: [Math.PI, 0, sx * 0.25], at: [sx * 2.3, 5.75, 3.3] }));
    p.head.add(mesh(bandGeo('ooma', 0.32, [-9, 2.5, -9], [9, 3.9, 9]), BONE, { rough: 0.5, at: [0, 5.4, 0] }));
    for (const x of [-3.5, 0, 3.5]) { const q = HEAD.front(x, 8.6); p.head.add(k.ball(0.5, '#7a3a20', { seg: 6, at: [q[0], q[1], q[2] + 0.3] })); }
    const fs = [['#e02a2a', 5.5, -3.5, 0.3], ['#2fb8a0', 6.5, 0, 0], ['#ffd23f', 5.5, 3.5, -0.3]].map(([col, h, x, lean]) => { const j = mov(k.grp({ at: [x, 8.5, 4.1], rot: [-0.1, 0, lean] }, feather(col, h))); j.userData.lean = lean; p.head.add(j); return j; });
    return () => {
      const t = m.t, c = m.cast, back = clamp(m.run * 0.35 - m.up * 0.3, -0.3, 0.6);
      fs.forEach((j, i) => { const l = j.userData.lean; j.rotation.z = l * (1 + c * 0.9) + Math.sin(t * 2.2 + i * 1.3) * 0.07 + (i === 1 ? Math.sin(t * 0.9) * 0.1 : 0) + c * Math.sin(t * 26 + i) * 0.06; j.rotation.x = -0.1 - back + Math.sin(t * 1.7 + i) * 0.04; j.scale.setScalar(1 + c * 0.2); });
    };
  },
};

// ---------------- Kinno: music. A wreath of leaves, and his little harp (a kinnor): he plays it and notes float up.
/** A music note, its round head at the origin. */
function note(col, o = {}) {
  return k.grp(o, k.ball(0.8, col, { ...o.m, seg: 8, s: [1.25, 0.9, 0.8], rot: [0, 0, 0.4], at: [-0.5, 0, 0] }), k.box(0.3, 2.7, 0.3, col, { ...o.m, at: [0.35, 1.35, 0] }),
    cut('noteflag', [[0, 0], [1.35, -0.75], [1.35, -1.6], [0.95, -1.05], [0, -0.7]], 0.34, col, { ...o.m, bevel: 0.08, at: [0.4, 2.7, 0] }));
}
HERO.kinno = {
  spec: () => ({ ...FURSPEC }),
  dress(p, d, m) {
    const WOOD = '#a06a35', WOODL = '#d29a55', STR = '#ffe9a8';
    furWrap(p);
    badge(p, d.emblem, (g) => g.add(note('#1f6a5c', { at: [0.1, -0.75, 0.42], s: [0.72, 0.72, 0.5], m: { rough: 0.5, shadow: false } })));
    // the wreath
    const leafG = geo('leaf8', () => new THREE.OctahedronGeometry(1, 0)), wreath = k.grp();
    const leaf = (at, yaw, i) => wreath.add(k.grp({ at, rot: [0, yaw, 0] }, mesh(leafG, i % 2 ? '#8ae65a' : '#4fc23a', { rough: 0.5, flat: true, s: [2.15, 1.05, 0.5], rot: [-0.45, 0, i % 2 ? 0.45 : -0.45], at: [0, 0, 0.3] })));
    let n = 0;
    for (const x of [-4.7, -1.6, 1.6, 4.7]) { leaf(HEAD.front(x, 8.7), 0, n++); leaf(HEAD.back(x, 8.7), Math.PI, n++); }
    for (const z of [-2.6, 2.6]) { leaf(HEAD.side(1, z, 8.7), Math.PI / 2, n++); leaf(HEAD.side(-1, z, 8.7), -Math.PI / 2, n++); }
    p.head.add(wreath);
    // the harp in his left hand
    const strings = [-1.1, -0.37, 0.37, 1.1].map((x) => k.box(0.15, 4.3, 0.15, STR, { ...hot(STR, 0.7, { dark: 0.15 }), at: [x, 4.5, 0], shadow: false }));
    const harp = k.grp({ at: [-0.9, 0.4, 1.0] }, rb(4.0, 2.2, 1.5, WOOD, { r: 0.5, rough: 0.55, at: [0, 1.5, 0] }), k.ball(0.55, '#5a3a18', { seg: 6, s: [1, 1, 0.3], at: [0, 1.5, 0.75] }),
      pipe('harpL', [[-1.6, 2.4, 0], [-2.2, 4.6, 0], [-1.6, 6.7, 0]], 0.4, WOOD, { n: 6, sides: 5, rough: 0.55 }), pipe('harpR', [[1.6, 2.4, 0], [2.2, 4.6, 0], [1.6, 6.7, 0]], 0.4, WOOD, { n: 6, sides: 5, rough: 0.55 }),
      pill(0.42, 3.7, WOODL, { rough: 0.55, rot: [0, 0, Math.PI / 2], at: [0, 6.8, 0] }), ...strings);
    const hold = mov(k.grp({ at: [0, -3.0, 0] }, harp)); p.foreL.add(hold);
    const tip = k.grp({ at: [-0.9, 7.8, 1.0] }); hold.add(tip);
    const nm = hot(STR, 1.3, { dark: 0.1, shadow: false });
    const notes = [0, 1].map((i) => { const q = mov(note(STR, { m: nm })); q.userData.from = new THREE.Vector3(-8, 16, 5); q.userData.u = 1; p.all.add(q); return q; });
    let w = 1;
    return (s, dt) => {
      const t = m.t, c = m.cast, a = m.act;
      w = ease(w, a === 'idle' || a === 'walk' || a === 'cast' || a === 'charge' || a === 'sit' ? 1 : 0, 10, dt);
      armTo(p, 0, 26 + c * 22, 22, 64 + c * 8, w); // he carries his harp in front of him
      armTo(p, 1, 60 + Math.sin(t * 17) * 12, -26, 84 + Math.sin(t * 17 + 1) * 10, c); // and plays it with the other hand
      upright(hold, p, p.armL, p.foreL);
      notes.forEach((q, i) => { // notes float up from the strings
        const u = (t * (0.3 + c * 0.55) + i * 0.5) % 1;
        if (u < q.userData.u) { tip.updateWorldMatrix(true, false); p.all.worldToLocal(tip.getWorldPosition(q.userData.from)); }
        q.userData.u = u;
        const f = q.userData.from, on = Math.sin(Math.PI * Math.min(1, u * 1.2)) * (0.25 + 0.75 * Math.max(m.idle, c));
        q.position.set(f.x + Math.sin(u * 6 + i * 2) * 1.3, f.y + u * 8, f.z + 0.5); q.rotation.z = Math.sin(u * 7 + i) * 0.35; q.scale.setScalar(Math.max(0.001, on)); q.visible = on > 0.02;
      });
    };
  },
};

// ---------------- Magmara: magma. Dark rock with glowing cracks, and hair of flowing magma with a long lock down her back.
const MAG = ['#ff5a1c', '#ffb03a', '#ffe98a'];
HERO.magmara = {
  girl: true,
  spec: () => ({ glove: '#ff8a3a', buckle: '#ff8a3a', blush: '#ff5a1c', belt: '#2a161a' }),
  dress(p, d, m) {
    const A = { mat: k.mat('#ff5a14', { rough: 0.5, glow: 0.42, glowColor: '#ff3a00' }) }, B = { mat: k.mat('#ffa51f', { rough: 0.45, glow: 1.4, glowColor: '#ff8a00' }), shadow: false }, C = B, CR = B;
    const eye = B.mat;
    p.eyes.forEach((e) => { e.children[0].material = eye; e.children.slice(2).forEach((q) => { q.material = eye; }); }); p.mouth.material = eye;
        // the cracks
    let n = 0;
    const crack = (to, pts) => to.add(pipe('crack' + n++, pts, 0.21, MAG[0], { ...CR, n: (pts.length - 1) * 2, sides: 4 }));
    const F = (x, y) => { const q = HEAD.front(x, y); return [q[0], q[1], q[2] + 0.03]; }, T = (x, y) => { const q = TORSO.front(x, y + 0.2); return [q[0], q[1] - 0.2, q[2] + 0.03]; }, TB = (x, y) => { const q = TORSO.back(x, y + 0.2); return [q[0], q[1] - 0.2, q[2] - 0.03]; };
    crack(p.head, [F(-6.3, 5.6), F(-5.3, 4.6), F(-5.6, 3.3), F(-4.4, 2.2)]); crack(p.head, [F(6.2, 4.4), F(5.2, 3.4), F(5.5, 2.2)]);
    crack(p.head, [HEAD.side(1, 2.0, 6.6), HEAD.side(1, 0.6, 5.6), HEAD.side(1, 1.2, 4.2), HEAD.side(1, -0.4, 3.0)]); crack(p.head, [HEAD.side(-1, -1.0, 6.2), HEAD.side(-1, -2.2, 5.0), HEAD.side(-1, -1.6, 3.6)]);
    crack(p.head, [HEAD.back(2.6, 6.4), HEAD.back(1.4, 5.2), HEAD.back(2.2, 3.8), HEAD.back(1.0, 2.6)]);
    crack(p.upper, [T(-3.6, 6.4), T(-2.6, 5.5), T(-3.1, 4.2), T(-2.4, 3.2)]); crack(p.upper, [T(3.0, 3.6), T(2.3, 2.6), T(2.9, 1.6)]); crack(p.upper, [TB(-1.5, 6.0), TB(-0.4, 4.8), TB(-1.2, 3.4), TB(0.2, 2.2)]);
    // her sign: a little flame
    badge(p, null, (g) => g.add(drop(1.35, 3.3, MAG[0], { ...A, d: 0.55, at: [0, -1.6, 0.2], shadow: false }), drop(0.8, 2.0, MAG[1], { ...B, d: 0.45, at: [0, -1.3, 0.55] }), drop(0.4, 1.0, MAG[2], { ...C, d: 0.4, at: [0, -1.05, 0.8] })));
    // the hair: a cap of magma that drips down all round
    p.head.add(mesh(bandGeo('magma', 0.5, [-9, 2.9, -9], [9, 9, 9]), MAG[0], { ...A, at: [0, 5.4, 0] }));
    p.top.add(k.ball(1, MAG[1], { ...B, seg: 10, s: [4.6, 0.9, 3.4], at: [-0.4, 0.2, 0.3] }), k.ball(1, MAG[2], { ...C, seg: 8, s: [1.8, 0.5, 1.1], at: [-1.6, 0.75, 0.9] }), k.ball(1, MAG[2], { ...C, seg: 6, s: [0.8, 0.35, 0.6], at: [2.4, 0.6, -0.6] }));
    const sets = [k.grp({ at: [0, 8.5, 0] }), k.grp({ at: [0, 8.5, 0] })];
    const drip = (q, len, r, i) => { sets[i % 2].add(pill(r, len, MAG[0], { ...A, at: [q[0] * 1.03, -len / 2 + 0.2, q[2] * 1.03] })); };
    [[-5.9, 3.4, 0.95], [-4.2, 1.5, 0.9], [-2.4, 0.5, 0.85], [-0.4, 1.0, 0.8], [1.6, 0.5, 0.9], [3.6, 0.9, 0.85], [5.6, 2.6, 0.9]].forEach(([x, len, r], i) => drip(HEAD.front(x, 8.3), len, r, i));
    [[-4.6, 2.0, 0.9], [-1.8, 3.0, 0.85], [1.2, 1.6, 0.9], [4.4, 2.6, 0.9]].forEach(([x, len, r], i) => drip(HEAD.back(x, 8.3), len, r, i + 1));
    for (const sx of [-1, 1]) [[-3.0, 2.2, 0.9], [0.4, 3.2, 0.85], [3.2, 1.6, 0.8]].forEach(([z, len, r], i) => drip(HEAD.side(sx, z, 8.3), len, r, i + (sx > 0 ? 1 : 0)));
    sets.forEach((g) => { mov(g); p.head.add(g); });
    const j0 = mov(k.grp({ at: [0, 8.6, -4.6] }, k.ball(1, MAG[0], { ...A, seg: 10, s: [2.7, 2.3, 2.3], at: [0, -0.6, -1.3] })));
    const j1 = mov(k.grp({ at: [0, -2.0, -2.3] }, k.ball(1, MAG[0], { ...A, seg: 10, s: [2.3, 3.2, 1.9], at: [0, -1.7, 0] })));
    const j2 = mov(k.grp({ at: [0, -3.5, -0.1] }, drop(1.75, 6.4, MAG[0], { ...A, d: 1.5, rot: [Math.PI, 0, 0], at: [0, 1.4, 0] }), k.ball(0.62, MAG[2], { ...C, seg: 6, at: [0, -4.9, 0] })));
    j1.add(j2); j0.add(j1); p.head.add(j0);
    const lamp = k.lamp('#ff8a2e', 0, 60, { at: [0, 6, 17] }); p.upper.add(lamp);
    const a = [0, 0, 0];
    return (s, dt) => {
      const t = m.t, c = m.cast, back = clamp(m.run * 0.6 - m.up * 0.5, -0.1, 1.2), ooze = Math.sin(t * 1.9);
      sets[0].scale.y = 1 + ooze * 0.2 + c * 0.25; sets[1].scale.y = 1 - ooze * 0.2 + c * 0.25; // the magma creeps down, here and then there
      a[0] = ease(a[0], back, 11, dt); a[1] = ease(a[1], back, 6.5, dt); a[2] = ease(a[2], back, 4, dt);
      j0.rotation.x = a[0] * 0.25 + Math.sin(t * 2.2) * 0.02; j1.rotation.x = a[1] * 0.32 + Math.sin(t * 2.2 - 0.9) * 0.04; j2.rotation.x = a[2] * 0.42 + Math.sin(t * 2.2 - 1.8) * 0.08;
      j1.rotation.z = Math.sin(t * 1.5) * 0.04; j2.rotation.z = Math.sin(t * 1.5 - 1) * 0.07;
      lamp.userData.lamp.strength = c * 0.9;
    };
  },
};

// ---------------- Amber: amber. A big cut gem of amber on her head with a little bug inside, and sticky sap that runs down.
HERO.amber = {
  girl: true,
  spec: () => ({ ...FURSPEC, buckle: '#fff3c0' }),
  dress(p, d, m) {
    const GEM = '#ffb81c', SAP = { rough: 0.14, glow: 0.22, glowColor: '#ff9a10' };
    furWrap(p);
    badge(p, d.emblem, (g) => g.add(mesh(geo('gemsign', () => new THREE.LatheGeometry([[0.001, -1.25], [1.25, 0.2], [0.75, 1.0], [0.001, 1.0]].map((q) => new THREE.Vector2(q[0], q[1])), 6)), GEM, { flat: true, rough: 0.2, s: [1, 1, 0.4], at: [0, 0, 0.4], shadow: false })));
    p.top.add(k.cyl(1.9, 2.3, 0.9, '#c9780e', { seg: 10, rough: 0.35, metal: 0.4, at: [0, 0.1, 0] }),
      k.ball(1, GEM, { ...SAP, seg: 10, s: [2.9, 0.55, 2.5], at: [0.3, -0.1, 0.3] }), k.ball(1, GEM, { ...SAP, seg: 8, s: [0.95, 0.5, 1.5], at: [3.0, -0.75, 2.4], rot: [0.5, 0.4, 0] }));
    const f1 = HEAD.front(4.3, 9.0), f2 = HEAD.front(4.5, 7.5), b1 = HEAD.back(-3.4, 9.2);
    p.head.add(k.ball(1, GEM, { ...SAP, seg: 8, s: [0.85, 1.3, 0.5], at: f1 }), k.ball(1, GEM, { ...SAP, seg: 8, s: [0.6, 0.8, 0.45], at: f2 }), k.ball(1, GEM, { ...SAP, seg: 8, s: [0.9, 1.5, 0.5], at: b1 }));
    // the gem: cut like the one in her drawing, with the bug on its face (and on its back, as if you saw it right through)
    const stone = cut('ambergem', [[-3.2, 2.7], [-1.7, 5.3], [1.7, 5.3], [3.2, 2.7], [1.4, 0], [-1.4, 0]], 3.0, GEM, { bevel: 0.85, flat: true, rough: 0.1, mat: k.mat(GEM, { flat: true, rough: 0.1, glow: 0.3, glowColor: '#ff9a10', own: true }) });
    const gem = k.grp({ at: [0, 0.4, 0] }, stone, cut('ambertable', [[-1.9, 2.9], [-1.1, 4.5], [1.1, 4.5], [1.9, 2.9]], 0.3, '#ffe08a', { bevel: 0.05, rough: 0.15, glow: 0.3, glowColor: '#ffc04a', at: [0, 0, 1.45], shadow: false }));
    for (const sz of [-1, 1]) {
      const bug = k.grp({ at: [0.2, 1.9, sz * 1.5], rot: [0, 0, 0.5] }, k.ball(1, '#6a3a00', { seg: 6, s: [0.5, 0.85, 0.3] }), k.ball(0.34, '#6a3a00', { seg: 6, s: [1, 1, 0.6], at: [0, 1.0, 0] }));
      for (const sx of [-1, 1]) for (const y of [-0.45, 0.1, 0.65]) bug.add(k.box(0.85, 0.14, 0.2, '#6a3a00', { rot: [0, 0, sx * (y - 0.1) * 0.7], at: [sx * 0.75, y, 0] }));
      gem.add(bug);
    }
    mov(gem); p.top.add(gem);
    const sp = [twinkle(1.25, '#ffffff', { glowColor: '#fff3c0', at: [4.4, 4.2, 0.6] }), twinkle(1.0, '#ffffff', { glowColor: '#fff3c0', at: [-4.2, 2.6, -0.6] })];
    sp.forEach((q) => { q.userData.live = true; p.top.add(q); });
    const lamp = k.lamp('#ffc04a', 0, 60, { at: [0, 6, 17] }); p.upper.add(lamp);
    return () => {
      const t = m.t, c = m.cast;
      gem.rotation.y = Math.sin(t * 0.8) * 0.5; gem.position.y = 0.4 + Math.sin(t * 2.1) * 0.18 + c * 0.5; gem.scale.setScalar(1 + c * 0.22 + 0.02 * Math.sin(t * 4.2));
      stone.material.emissiveIntensity = (0.3 + 0.1 * Math.sin(t * 2.6) + c * 0.9) * 0.5;
      sp.forEach((q, i) => { const on = Math.max(0, Math.sin(t * 2.6 + i * Math.PI)) ** 0.7; q.scale.setScalar((i ? 1.0 : 1.25) * Math.max(on, c)); q.rotation.z = t + i; });
      lamp.userData.lamp.strength = c * 0.8;
    };
  },
};

// ================================================================ THE FUTURE LEAGUE
// ---------------- Pixel: pixels and holograms, cyan and magenta. Her corners are square blocks, and little blocks float off her head.
const PXHEART = [[-2.5, 3], [-0.5, 3], [-0.5, 2], [0.5, 2], [0.5, 3], [2.5, 3], [2.5, 2], [3.5, 2], [3.5, 0], [2.5, 0], [2.5, -1], [1.5, -1], [1.5, -2], [0.5, -2], [0.5, -3], [-0.5, -3], [-0.5, -2], [-1.5, -2], [-1.5, -1], [-2.5, -1], [-2.5, 0], [-3.5, 0], [-3.5, 2], [-2.5, 2]];
HERO.pixel = {
  spec: (d) => ({ glove: '#ffffff', buckle: d.emblem, belt: d.dark, boot: d.shade }),
  dress(p, d, m) {
    const MG = d.emblem, cube = (sz, col, at, o = {}) => k.box(sz, sz, sz, col, { ...o, at });
    badge(p, d.dark, futureSign(MG), { hex: true }); trims(p, MG);
    p.head.children.filter((q) => q.isMesh && q !== p.headMesh && q !== p.mouth).forEach((q) => p.head.remove(q)); // square rosy cheeks
    for (const sx of [-1, 1]) p.head.add(k.box(1.7, 1.15, 0.5, '#ff8fe0', { rough: 0.8, rot: [0, sx * 0.42, 0], at: [sx * 4.7, 3.9, 5.2], shadow: false }));
    for (const sx of [-1, 1]) p.head.add(cube(2.5, d.main, [sx * 5.85, 9.5, 0]), cube(1.4, d.main, [sx * 7.2, 7.9, 0.3]), cube(1.4, d.main, [sx * 4.2, 11.0, -0.3]), cube(1.3, d.main, [sx * 7.1, 1.2, 0]), cube(1.3, d.main, [sx * 5.9, 0.4, 0.4]));
    p.top.add(cube(1.6, d.light, [-1.7, 0.45, 0.5]), cube(1.8, d.light, [0.2, 0.7, -0.4]), cube(1.4, d.light, [1.9, 0.4, 0.4]));
    const pm = hot(MG, 1.4, { shadow: false }), wm = hot('#c0f6ff', 1.5, { dark: 0.15, shadow: false });
    const B = mov(k.grp({}, cube(1.25, MG, [-1.1, 2.7, 0.2], pm), cube(1.0, MG, [1.5, 2.3, -0.2], pm))), C = mov(k.grp({}, cube(0.85, '#fff', [0.4, 0, 0], wm), cube(0.6, '#fff', [-1.4, 0.7, 0.3], wm), cube(0.5, '#fff', [1.6, -0.3, 0.2], wm)));
    p.top.add(B, C);
    // a hologram heart over her open hand
    const holo = k.grp({ at: [0, -3.0, 0] }), hh = mov(k.grp({ at: [0, 3.4, 0] }, cut('pxheart', PXHEART, 1.6, MG, { ...pm, bevel: 0, s: [0.42, 0.42, 0.42] })));
    holo.add(hh); holo.userData.live = true; p.foreL.add(holo);
    let w = 0;
    return (s, dt) => {
      const t = m.t, c = m.cast, ts = Math.floor(t * 7) / 7; // (everything of hers moves in little jumps)
      B.position.y = Math.round(Math.sin(ts * 2.4) * 2) * 0.22 + c * 0.6; B.rotation.y = Math.floor(ts * 1.5) * (Math.PI / 2);
      const u = Math.floor(((t * 0.55) % 1) * 8) / 8; C.position.y = 3.9 + u * 2.2 + c * 0.6; C.scale.setScalar(1.1 - u * 0.85);
      w = ease(w, m.idle, 10, dt); armTo(p, 0, 52, 26, 62, w);
      holo.visible = w > 0.03;
      if (holo.visible) { upright(holo, p, p.armL, p.foreL); hh.rotation.y = Math.floor(ts * 3) * (Math.PI / 4); hh.position.y = 3.4 + Math.round(Math.sin(ts * 3) * 2) * 0.15; hh.scale.setScalar(w * (Math.floor(t * 9) % 7 === 0 ? 0.86 : 1)); }
    };
  },
};

// ---------------- Byte: a robot kid, silver-blue. An aerial with a light on it, a screen for a face, and a gadget claw for a hand.
const rrPts = (w, h, r, n = 3) => { const q = []; for (const [cx, cy, a0] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * (Math.PI / 2); q.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return q; };
HERO.byte = {
  spec: (d) => ({ arm: '#7d8aa2', leg: '#7d8aa2', glove: d.light, boot: '#56627a', belt: d.dark, buckle: d.emblem }),
  dress(p, d, m) {
    const CY = d.emblem, DK = '#56627a', glowC = hot(CY, 1.4, { shadow: false });
    badge(p, d.dark, futureSign(CY), { hex: true }); trims(p, CY, 1.4, true);
    // his face is a screen
    p.head.add(cut('byteface', rrPts(11.6, 7.9, 2.6), 1.7, d.light, { bevel: 0.3, rough: 0.4, at: [0, 5.3, 5.05] }));
    p.eyes.forEach((e) => { e.position.z += 0.3; }); p.mouth.position.z += 0.3;
    p.head.children.forEach((q) => { if (q.isMesh && q !== p.headMesh && q !== p.mouth && q.geometry.type === 'SphereGeometry') q.position.z += 0.42; });
    for (const sx of [-1, 1]) {
      for (const y of [2.4, 8.2]) p.head.add(k.ball(0.36, DK, { seg: 6, at: [sx * 4.9, y, 5.85] }));
      p.head.add(k.cyl(1.55, 1.55, 1.2, DK, { seg: 8, rough: 0.4, rot: [0, 0, Math.PI / 2], at: [sx * 7.3, 5.3, 0] }), k.ball(0.8, CY, { ...glowC, seg: 6, s: [0.4, 1, 1], at: [sx * 7.95, 5.3, 0] }));
    }
    p.top.add(k.cyl(0.8, 1.1, 0.7, DK, { seg: 8, rough: 0.4, at: [0, 0.2, 0] }));
    const bulb = k.ball(0.9, CY, { seg: 8, at: [0, 3.9, 0], shadow: false, mat: k.mat(k.darken(CY, 0.3), { glow: 1.5, glowColor: CY, own: true }) });
    const ant = mov(k.grp({ at: [0, 0.4, 0] }, k.cyl(0.2, 0.24, 3.4, SILVER, { ...STEEL, seg: 5, at: [0, 1.7, 0] }), bulb)); p.top.add(ant);
    // the gadget arm: a cuff, a light, and a claw of two fingers
    p.foreR.remove(p.handR);
    p.foreR.add(k.cyl(2.0, 2.25, 2.5, DK, { seg: 10, rough: 0.4, at: [0, -1.9, 0] }), ring(2.15, 0.3, CY, { ...glowC, n: 12, sides: 5, rot: [Math.PI / 2, 0, 0], at: [0, -0.9, 0] }), k.ball(0.9, CY, { ...glowC, seg: 8, at: [0, -3.3, 0] }));
    const claw = [-1, 1].map((sx) => { const j = mov(k.grp({ at: [sx * 1.0, -3.0, 0] }, rb(0.85, 2.3, 1.6, SILVER, { ...STEEL, r: 0.3, at: [sx * 0.35, -1.1, 0] }), rb(1.0, 0.75, 1.6, SILVER, { ...STEEL, r: 0.3, at: [sx * -0.1, -2.15, 0] }))); p.foreR.add(j); return j; });
    let snap = 0, wait = 2, wob = 0, wobV = 0, lastY = 0;
    return (s, dt) => {
      const t = m.t, c = m.cast;
      wait -= dt; if (wait < 0) { wait = 2.6 + Math.random() * 2; snap = 1; }
      snap = Math.max(0, snap - dt * 1.6);
      const open = 0.12 + c * 0.55 + (snap > 0 ? Math.abs(Math.sin(snap * Math.PI * 2)) * 0.5 : 0);
      claw[0].rotation.z = -open; claw[1].rotation.z = open;
      const y = p.all.position.y; wobV += ((y - lastY) * -14 - wob * 90) * dt; wobV *= Math.exp(-4 * dt); wob += wobV * dt; lastY = y; // the aerial is springy
      ant.rotation.x = clamp(wob * 0.6 - m.run * 0.25 + m.up * 0.2, -0.7, 0.7); ant.rotation.z = Math.sin(t * 2.3) * 0.06;
      const blink = Math.sin(t * 6) > 0.2 || c > 0.3; bulb.material.emissiveIntensity = (blink ? 1.6 + c : 0.25) * 0.5; bulb.scale.setScalar(1 + c * 0.35);
    };
  },
};

// ---------------- Comet: stardust, cream and gold. A star on her brow and a comet's tail of hair that streams out behind her.
HERO.comet = {
  girl: true,
  spec: (d) => ({ glove: '#ffffff', boot: d.shade, buckle: d.emblem, belt: '#c98a1c' }),
  dress(p, d, m) {
    const OR = d.emblem;
    badge(p, d.dark, futureSign(OR), { hex: true }); trims(p, OR);
    p.top.add(cut('star5', starPts(5, 2.6, 1.2), 1.4, '#ffd23f', { ...hot('#ffc81c', 0.9, { dark: 0.15 }), bevel: 0.45, rot: [-0.22, 0, 0], at: [0, 1.6, 3.3] }));
    const T0 = hot('#fff3c4', 0.8, { dark: 0.1 }), T1 = hot('#ffc93a', 0.9, { dark: 0.15 }), T2 = hot('#ff922e', 1.0, { dark: 0.2 });
    const j0 = mov(k.grp({ at: [0, 0.2, -0.6] }, k.ball(1, '#fff', { ...T0, seg: 12, s: [4.3, 2.9, 3.9], at: [0, 0.9, -2.0] })));
    const j1 = mov(k.grp({ at: [0, 1.5, -3.6] }, k.ball(1, '#fff', { ...T1, seg: 10, s: [3.4, 2.4, 3.4], at: [0, 0.1, -1.8] }), drop(0.8, 4.6, '#fff', { ...T1, rot: [-Math.PI / 2, 0, 0.25], at: [-2.7, 0.5, 0.6] }), drop(0.7, 4.0, '#fff', { ...T1, rot: [-Math.PI / 2, 0, -0.25], at: [2.6, 0.9, 0.2] })));
    const j2 = mov(k.grp({ at: [0, 0.1, -3.0] }, drop(2.3, 5.6, '#fff', { ...T2, rot: [-Math.PI / 2, 0, 0], at: [0, 0, 0.9] })));
    const sp = [twinkle(1.4, '#ffffff', { glowColor: '#ffe9a8', at: [0.6, 0.9, -5.8] }), twinkle(1.1, '#ffffff', { glowColor: '#ffe9a8', at: [-1.5, -0.8, -4.2] })];
    sp.forEach((q) => { q.userData.live = true; j2.add(q); });
    j1.add(j2); j0.add(j1); p.top.add(j0);
    const lamp = k.lamp('#ffe08a', 0, 60, { at: [0, 6, 17] }); p.upper.add(lamp);
    const a = [0, 0, 0];
    return (s, dt) => {
      const t = m.t, c = m.cast, lift = clamp(0.15 - m.run * 0.2 - m.up * 0.4, -0.5, 0.6);
      a[0] = ease(a[0], lift, 11, dt); a[1] = ease(a[1], lift, 6.5, dt); a[2] = ease(a[2], lift, 4, dt);
      j0.rotation.x = a[0] * 0.9 + Math.sin(t * 2.6) * 0.03; j1.rotation.x = a[1] * 0.8 + Math.sin(t * 2.6 - 0.9) * 0.07; j2.rotation.x = a[2] * 0.8 + Math.sin(t * 2.6 - 1.8) * 0.12;
      j1.rotation.y = Math.sin(t * 1.7) * 0.1; j2.rotation.y = Math.sin(t * 1.7 - 1) * 0.18;
      j0.scale.setScalar(1 + c * 0.15);
      sp.forEach((q, i) => { const on = Math.max(0, Math.sin(t * 3.4 - i * 1.1)) ** 0.6; q.scale.setScalar((1.3 - i * 0.15) * Math.max(on, c * 0.9, 0.12)); q.rotation.z = t * 1.4 + i; });
      lamp.userData.lamp.strength = c * 0.8;
    };
  },
};

// ---------------- Grav: gravity, deep purple. Little moons go round his head, a tiny black hole floats over it, and he hovers when he stands.
HERO.grav = {
  spec: (d) => ({ glove: d.light, buckle: d.emblem, belt: d.dark }),
  dress(p, d, m) {
    const LI = d.light, lit = hot(LI, 1.4, { shadow: false });
    badge(p, d.dark, futureSign(LI), { hex: true }); trims(p, LI);
    const moons = k.grp();
    moons.add(k.ball(1.5, '#c9ced8', { seg: 10, rough: 0.7, at: [9, 0, 0] }));
    [[0.6, 0.9, 0.9, 0.5], [-0.5, -0.4, 1.3, 0.42], [0.9, -0.7, -0.6, 0.36]].forEach(([x, y, z, r]) => moons.add(k.ball(r, '#99a0b0', { seg: 6, s: [1, 1, 1], at: [9 + x, y, z] })));
    const a1 = 2.2, a2 = 4.3;
    moons.add(k.ball(1.15, '#b08cff', { seg: 10, at: [Math.cos(a1) * 9, 0, Math.sin(a1) * 9] }), ring(1.95, 0.17, '#ffe9a8', { n: 14, sides: 4, rot: [1.2, 0, 0.3], at: [Math.cos(a1) * 9, 0, Math.sin(a1) * 9] }),
      k.ball(0.8, '#ffe9a8', { seg: 8, glow: 0.5, at: [Math.cos(a2) * 9, 0, Math.sin(a2) * 9] }));
    mov(moons);
    const orbit = k.grp({ at: [0, 9.2, 0], rot: [-0.26, 0, 0.12] }, moons, ring(9, 0.1, LI, { glow: 0.9, opacity: 0.5, n: 30, sides: 4, rot: [Math.PI / 2, 0, 0], shadow: false }));
    orbit.userData.live = true; p.head.add(orbit);
    const disk = mov(k.grp({ rot: [Math.PI / 2 - 0.4, 0, 0.25] }, ring(1.95, 0.3, LI, { ...lit, n: 16, sides: 5, s: [1, 1, 0.5] }), k.ball(0.4, '#ffffff', { seg: 6, glow: 2.2, glowColor: '#e6d8ff', at: [1.95, 0, 0], shadow: false })));
    const hole = k.grp({ at: [0, 3.0, 0] }, k.ball(1.3, '#120828', { seg: 10, rough: 0.25 }), disk, halo(2.9, '#9a6cff', { glow: 0.5, opacity: 0.5 }));
    hole.userData.live = true; p.top.add(hole);
    let spin = 0, hov = 0;
    return (s, dt) => {
      const t = m.t, c = m.cast;
      spin += dt * (0.9 + c * 7); moons.rotation.y = spin; orbit.scale.setScalar(1 + c * 0.08);
      disk.rotation.z = 0.25; disk.rotateZ(0); disk.children.forEach((q) => { q.rotation.z = -spin * 3; });
      hole.position.y = 3.0 + Math.sin(t * 2.4) * 0.25 + c * 0.5; hole.scale.setScalar(1 + c * 0.3);
      hov = ease(hov, m.act === 'idle' || m.act === 'cast' || m.act === 'charge' || m.act === 'cheer' ? 1 : 0, 5, dt); // he floats a little off the ground
      p.all.position.y += hov * (1.2 + Math.sin(t * 2) * 0.35);
      p.legL.rotation.x += hov * (0.16 + Math.sin(t * 2) * 0.05); p.legR.rotation.x -= hov * (0.1 + Math.sin(t * 2 + 1) * 0.05);
    };
  },
};

// ---------------- Neon: lasers, magenta and mint. Her hair is a crest of neon tubes that flicker like a sign.
HERO.neon = {
  girl: true,
  spec: (d) => ({ glove: '#ffffff', boot: d.dark, belt: d.dark, buckle: d.emblem }),
  dress(p, d, m) {
    const MINT = d.emblem;
    badge(p, d.dark, futureSign(MINT), { hex: true }); trims(p, MINT);
    const mats = [k.mat(k.darken(MINT, 0.25), { rough: 0.4, glow: 1.7, glowColor: MINT, own: true }), k.mat(k.darken('#ff8ae6', 0.1), { rough: 0.4, glow: 1.7, glowColor: '#ff7ae0', own: true })];
    const hair = k.grp();
    [[-3.9, 0.0, 0], [-2.0, 0.9, 1], [0, 1.7, 0], [2.0, 0.9, 1], [3.9, 0.0, 0]].forEach(([x, h, mi], i) => {
      const q = HEAD.top(x, 4.3), y0 = q[1] - 10.8, pts = [[x, y0 - 0.2, 4.3], [x * 1.04, 1.5 + h, 3.0], [x * 1.1, 2.5 + h, 0.2], [x * 1.1, 1.7 + h * 0.8, -3.0], [x * 1.05, 2.9 + h * 0.7, -5.4]];
      hair.add(pipe('neon' + i, pts, 0.52, MINT, { mat: mats[mi], n: 10, sides: 5, shadow: false }), k.ball(0.52, MINT, { mat: mats[mi], seg: 6, at: pts[4], shadow: false }),
        k.cyl(0.72, 0.8, 0.6, d.dark, { seg: 6, rough: 0.5, at: [x, y0, 4.3], rot: [0.5, 0, 0] }));
    });
    p.top.add(hair);
    const tip = k.ball(0.7, MINT, { ...hot(MINT, 2.2, { dark: 0.2, shadow: false }), seg: 8, at: [0, -4.6, 0.6] }); tip.userData.live = true; p.foreR.add(tip);
    const lamp = k.lamp('#ff7ae0', 0, 60, { at: [0, 6, 17] }); p.upper.add(lamp);
    let fl = 0, which = 0, wait = 1.5;
    return (s, dt) => {
      const t = m.t, c = m.cast;
      wait -= dt; if (wait < 0) { wait = 1.2 + Math.random() * 2.8; fl = 0.32; which = Math.random() < 0.5 ? 0 : 1; } // now and then a tube flickers, like a sign
      fl = Math.max(0, fl - dt);
      mats.forEach((q, i) => { const dim = fl > 0 && which === i && Math.sin(fl * 70) > -0.2 ? 0.25 : 1; q.emissiveIntensity = (1.7 + 0.12 * Math.sin(t * 5 + i * 2) + c * 0.7) * dim * 0.5; });
      tip.scale.setScalar(Math.max(0.001, c * (1 + 0.2 * Math.sin(t * 40)))); tip.visible = c > 0.03;
      lamp.userData.lamp.strength = c * 0.8;
    };
  },
};

/** A toy figure in the colours `d`, dressed by `h` (see HERO). lv 2 and all: coarser and in fewer pieces, for crowds. */
function makeToy(d, h, lv = 1, all = false) {
  const m = motion();
  let anim = null;
  const spec = { main: d.main, shade: d.shade, dark: d.dark, light: d.light, emblem: d.emblem, badge: false, ...(h.spec ? h.spec(d) : {}) };
  spec.anim = (parts, s, dt, f) => { m.step(s, dt, f); if (anim) anim(s, dt, f); };
  const fig = figure(spec), p = fig.parts;
  slim(p, lv);
  if (h.girl) lashes(p);
  if (h.dress) anim = h.dress(p, d, m, fig) || null;
  packFigure(p, all);
  fig.update({ act: 'idle', t: 0 }, 1);
  return { root: fig.root, parts: p, update: fig.update };
}
const makeHero = (id) => makeToy(HEROES[id], HERO[id] || {});

// ================================================================ WHAT THE POWERS THROW
// Each is about 12 across with its middle 6 above the ground, and flies towards +z. They read s.t only.
/** A shot: build(g) hangs its parts on `g` (the middle of the shot) and returns what moves them: (t) => {}. */
function shot(col, build) {
  const root = k.grp(), g = k.grp({ at: [0, 6, 0] }), lamp = k.lamp(col, 0.7, 42, { at: [0, 7, 0] });
  root.add(g, lamp);
  const step = build(g);
  const update = (s) => { const t = (s && s.t) || 0; step(t); lamp.userData.lamp.strength = 0.7 + 0.1 * Math.sin(t * 23); };
  update({ t: 0 });
  return { root, update };
}
const BACK = [-Math.PI / 2, 0, 0]; // (turns a drop so that its point trails behind)
const SHOTS = {};

SHOTS.light = () => shot('#ffe94d', (g) => { // Shine: a little sun with rays that turn
  const rays = geo('lightrays2', () => {
    const gs = [], up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
    const add = (dir, len, w) => { const o = new THREE.OctahedronGeometry(1, 0); o.scale(w, len, w); o.translate(0, len * 0.62, 0); o.applyQuaternion(q.setFromUnitVectors(up, new THREE.Vector3(dir[0], dir[1], dir[2]).normalize())); gs.push(o); };
    for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) add(d, 2.25, 0.6);
    for (const d of [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0]]) add(d, 1.6, 0.45);
    add([0, 0, 1], 2.6, 0.75);
    return mergeGeometries(gs);
  });
  const star = mesh(rays, '#ffe94d', hot('#ffd91c', 1.7, { dark: 0.1, shadow: false })), core = k.ball(2.2, '#ffffff', { seg: 10, glow: 2.3, glowColor: '#fff6b0', shadow: false });
  const tail = [drop(1.6, 5.0, '#ffe94d', { ...hot('#ffe94d', 1.5, { dark: 0.1, shadow: false }), rot: BACK, at: [0, 0, -0.8] }), drop(0.9, 3.0, '#ffffff', { glow: 2.2, glowColor: '#fff6b0', rot: BACK, at: [0, 0, -1.2], shadow: false })];
  g.add(star, core, ...tail, halo(5.6, '#ffe94d', { glow: 0.5 }));
  return (t) => { star.rotation.z = t * 5; star.scale.setScalar(1 + 0.1 * Math.sin(t * 17)); core.scale.setScalar(1 + 0.08 * Math.sin(t * 23)); tail[0].scale.y = 5.0 * (1 + 0.14 * Math.sin(t * 31)); tail[0].position.x = Math.sin(t * 19) * 0.25; };
});

SHOTS.heart = () => shot('#ff6fa8', (g) => { // Sunny: a big kind heart that turns and beats
  const o = hot('#ff5a9c', 1.1, { dark: 0.12, shadow: false }), w = { seg: 6, glow: 1.6, shadow: false, s: [1.6, 1, 0.5], rot: [0, 0, 0.6] };
  const big = k.grp({}, heart(3.5, '#ff6fa8', o), k.ball(0.55, '#ffffff', { ...w, at: [-1.7, 1.5, 1.7] }), k.ball(0.55, '#ffffff', { ...w, at: [-1.7, 1.5, -1.7] }));
  const mo = hot('#ffc2dc', 1.5, { dark: 0.08, shadow: false }), minis = [0, 1, 2].map(() => heart(1, '#ffc2dc', mo));
  g.add(big, ...minis, halo(5.4, '#ff6fa8', { glow: 0.5 }));
  return (t) => {
    big.rotation.y = t * 4; big.scale.setScalar(1 + 0.13 * Math.max(0, Math.sin(t * 12)));
    minis.forEach((q, i) => { q.position.set(Math.sin(t * 6 + i * 2.1) * 2.2, Math.cos(t * 5 + i * 2.3) * 2.0, -3.2 - i * 1.0); q.scale.setScalar(1.0 - i * 0.22); q.rotation.z = Math.sin(t * 7 + i) * 0.4; });
  };
});

SHOTS.bubbles = () => shot('#2fc8b8', (g) => { // Bubble Bea: a cluster of wobbling bubbles
  const B = [[3.1, 0.3, 0, 1.2, 14], [1.9, -2.7, 1.9, -1.6, 12], [1.5, 2.9, -1.7, -2.2, 12], [1.1, 0.4, 3.3, -3.6, 10], [0.8, -1.4, -2.9, -4.4, 10]].map(([r, x, y, z, seg]) => {
    const b = k.grp({ at: [x, y, z] }, bubble(r, '#aef5ea', '#2fc8b8', { seg, opacity: 0.62, glow: 0.9 }), k.ball(r * 0.18, '#ffffff', { seg: 6, glow: 1.6, shadow: false, s: [1.7, 1, 1], rot: [0, 0, 0.6], at: [-r * 0.45, r * 0.5, r * 0.62] }));
    b.userData.at = [x, y, z]; g.add(b); return b;
  });
  return (t) => B.forEach((b, i) => { const a = b.userData.at, w = Math.sin(t * 8 + i * 2) * 0.07; b.position.set(a[0] + Math.sin(t * 3 + i * 1.7) * 0.5, a[1] + Math.cos(t * 3.6 + i * 2.3) * 0.5, a[2]); b.scale.set(1 + w, 1 - w, 1 + w); });
});

SHOTS.magnet = () => shot('#ff6a5a', (g) => { // Clink: a horseshoe magnet, poles first, crackling
  const mag = pack(k.grp({ rot: [Math.PI / 2, 0, 0], at: [0, 0, -3.1] }, cut('magnet', magnetPts(3.6, 1.7, 3.0, 4.7), 2.2, '#d83a3a', { bevel: 0.35, rough: 0.4, glow: 0.35, glowColor: '#ff2a2a' }),
    rb(2.05, 1.5, 2.3, SILVER, { ...STEEL, r: 0.3, at: [-2.65, 5.35, 0] }), rb(2.05, 1.5, 2.3, SILVER, { ...STEEL, r: 0.3, at: [2.65, 5.35, 0] })));
  const am = { ...hot('#9ad6ff', 1.8, { dark: 0.1, shadow: false }), arc: Math.PI, n: 12, sides: 4, rot: [Math.PI / 2, 0, 0] };
  const arcs = [ring(2.65, 0.16, '#9ad6ff', { ...am, at: [0, 0, 3.0] }), ring(2.65, 0.13, '#9ad6ff', { ...am, at: [0, 0, 3.0] })];
  const sp = [-1, 1].map((sx) => twinkle(1.3, '#e8f6ff', { glowColor: '#9ad6ff', at: [sx * 2.65, 0, 3.4], shadow: false }));
  const spin = k.grp({}, mag, ...arcs, ...sp); g.add(spin, halo(5.2, '#ff5a4a', { glow: 0.35 }));
  return (t) => {
    spin.rotation.z = t * 6;
    arcs[0].scale.set(1, 1, 0.55 + 0.25 * Math.sin(t * 21)); arcs[1].scale.set(1, 1, 0.95 + 0.12 * Math.sin(t * 27 + 1)); arcs[1].visible = Math.sin(t * 37) > -0.5;
    sp.forEach((q, i) => { q.rotation.z = t * 9 + i; q.scale.setScalar(1.3 * (0.6 + 0.4 * Math.abs(Math.sin(t * 29 + i * 2)))); });
  };
});

SHOTS.sound = () => shot('#8a6cff', (g) => { // Hum: rings of sound that spread out behind a bright note
  const dish = geo('sounddish', () => { const q = new THREE.SphereGeometry(1, 18, 3, 0, TAU, 0.5, 0.45); q.rotateX(Math.PI / 2); return q; });
  const rings = [0, 1, 2].map(() => { const q = new THREE.Mesh(dish, k.mat('#c8b8ff', { rough: 0.4, glow: 1.5, glowColor: '#8a6cff', opacity: 0.9, side: 2, own: true })); q.castShadow = false; q.receiveShadow = false; g.add(q); return q; });
  const core = k.ball(1.5, '#ffe14d', { seg: 10, glow: 2.0, glowColor: '#ffd21c', at: [0, 0, 3.6], shadow: false });
  g.add(core, halo(3.2, '#ffe14d', { glow: 0.5, at: [0, 0, 3.6] }));
  return (t) => {
    rings.forEach((q, i) => { const u = (t * 1.5 + i / 3) % 1, sc = 2.0 + u * 4.4; q.scale.setScalar(sc); q.position.z = 3.2 - u * 6.2 - 0.75 * sc; q.material.opacity = 0.9 * Math.sin(Math.PI * u) ** 0.6; });
    core.scale.setScalar(1 + 0.16 * Math.sin(t * 26));
  };
});

SHOTS.patch = () => shot('#8fe05a', (g) => { // Patch: a wrench that tumbles end over end
  const wr = pack(k.grp({ rot: [0, Math.PI / 2, 0] }, rb(1.5, 6.4, 0.95, SILVER, { ...STEEL, r: 0.3, at: [0, -0.3, 0] }), rb(1.75, 2.2, 1.2, '#6fae4a', { r: 0.3, rough: 0.5, glow: 0.3, at: [0, -0.4, 0] }),
    ring(1.5, 0.7, SILVER, { ...STEEL, arc: 1.5 * Math.PI, n: 10, sides: 5, s: [1, 1, 0.62], rot: [0, 0, 0.75 * Math.PI], at: [0, 3.6, 0] }), ring(1.15, 0.52, SILVER, { ...STEEL, n: 10, sides: 5, s: [1, 1, 0.75], at: [0, -3.9, 0] })));
  const turn = k.grp({}, wr), tilt = k.grp({ rot: [0, 0.5, 0.3] }, turn);
  const sp = [0, 1, 2].map(() => twinkle(1.1, '#fffbe0', { glowColor: '#f0d9a0', shadow: false }));
  g.add(tilt, ...sp, halo(5.6, '#8fe05a', { glow: 0.5 }));
  return (t) => { turn.rotation.x = t * 9; sp.forEach((q, i) => { const a = t * 4 + i * 2.1; q.position.set(Math.cos(a) * 4.2, Math.sin(a) * 4.2, -1.5 - i * 1.2); q.rotation.z = t * 5 + i; q.scale.setScalar(1.1 * (0.55 + 0.45 * Math.sin(t * 11 + i * 2) ** 2)); }); };
});

SHOTS.charm = () => shot('#ff8a6a', (g) => { // Ooma: her call: a heart with her three feathers for a tail, and rings of sound in front
  const hrt = heart(2.6, '#ff7a6a', hot('#ff6a5a', 1.1, { dark: 0.12, shadow: false }));
  const tail = k.grp();
  ['#e02a2a', '#2fb8a0', '#ffd23f'].forEach((col, i) => tail.add(k.grp({ rot: [0, 0, (i / 3) * TAU] }, k.grp({ rot: [-Math.PI / 2 + 0.42, 0, 0], at: [0, 0.5, -1.2] }, feather(col, 3.6)))));
  pack(tail);
  const rings = [0, 1].map(() => { const q = ring(1, 0.1, '#fff3c0', { n: 22, sides: 4, mat: k.mat('#fff3c0', { glow: 1.7, glowColor: '#ffd9a0', opacity: 0.9, own: true }), shadow: false }); g.add(q); return q; });
  const body = k.grp({}, hrt, tail); g.add(body, halo(4.6, '#ff8a6a', { glow: 0.45 }));
  return (t) => {
    body.rotation.z = Math.sin(t * 6) * 0.25; hrt.scale.setScalar(2.6 * (1 + 0.12 * Math.max(0, Math.sin(t * 12)))); tail.rotation.z = t * 3;
    rings.forEach((q, i) => { const u = (t * 1.7 + i / 2) % 1; q.position.z = 2.2 + u * 3.4; q.scale.setScalar(1.6 + u * 3.2); q.material.opacity = 0.9 * (1 - u) ** 0.7; });
  };
});

SHOTS.music = () => shot('#5fe8cc', (g) => { // Kinno: a big note that rocks, and two little ones after it
  const big = k.grp({}, note('#5fe8cc', { at: [0.3, -2.3, 0], s: [1.9, 1.9, 2.8], m: hot('#3fd8ba', 1.2, { dark: 0.1, shadow: false }) }));
  const sm = hot('#ffe9a8', 1.5, { dark: 0.08, shadow: false }), small = [0, 1].map(() => note('#ffe9a8', { m: sm }));
  const sp = twinkle(1.2, '#ffffff', { glowColor: '#ffe9a8', shadow: false });
  g.add(big, ...small, sp, halo(5.2, '#5fe8cc', { glow: 0.45 }));
  return (t) => {
    big.rotation.y = Math.sin(t * 5) * 0.9; big.rotation.z = Math.sin(t * 7) * 0.22; big.scale.setScalar(1 + 0.07 * Math.sin(t * 14));
    small.forEach((q, i) => { q.position.set(Math.sin(t * 5 + i * 3) * 2.6, Math.cos(t * 4 + i * 2.5) * 1.8 - 0.8, -3.4 - i * 1.3); q.rotation.z = Math.sin(t * 8 + i * 2) * 0.5; q.scale.setScalar(0.9 - i * 0.2); });
    sp.position.set(Math.cos(t * 6) * 3.6, Math.sin(t * 6) * 3.6, 1); sp.rotation.z = t * 4; sp.scale.setScalar(1.2 * (0.5 + 0.5 * Math.sin(t * 13) ** 2));
  };
});

SHOTS.magma = () => shot('#ff7a2a', (g) => { // Magmara: a blob of magma with a dark crust, dripping behind
  const rock = k.grp({}, k.ball(2.8, '#ffa51f', { seg: 12, mat: k.mat('#ffa51f', { rough: 0.45, glow: 1.5, glowColor: '#ff8a00' }), shadow: false }));
  const lump = geo('crust', () => new THREE.DodecahedronGeometry(1, 0)), zz = new THREE.Vector3(0, 0, 1);
  [[1, 0.4, 0.5], [-0.8, 0.7, 0.3], [0.1, -1, 0.4], [-0.5, -0.3, -1], [0.7, 0.6, -0.8], [-0.2, 1, -0.5], [-1, -0.5, 0.6]].forEach((d, i) => {
    const v = new THREE.Vector3(d[0], d[1], d[2]).normalize(), q = mesh(lump, '#5a2414', { rough: 0.9, flat: true, s: [1.5 - (i % 3) * 0.2, 1.25, 0.5] });
    q.position.copy(v).multiplyScalar(2.6); q.quaternion.setFromUnitVectors(zz, v); rock.add(q);
  });
  pack(rock);
  const A = hot('#ff5a1c', 1.2, { dark: 0.15, shadow: false }), drips = [[1.7, 3.6, -1.6], [1.15, 2.4, -3.3], [0.75, 1.6, -4.5]].map(([w, h, z]) => drop(w, h, '#ff5a1c', { ...A, rot: BACK, at: [0, 0, z] }));
  g.add(rock, ...drips, halo(5.4, '#ff6a14', { glow: 0.5 }));
  return (t) => { rock.rotation.x = t * 3; rock.rotation.y = t * 2.2; drips.forEach((q, i) => { q.position.x = Math.sin(t * 9 + i * 1.4) * (0.3 + i * 0.35); q.position.y = Math.cos(t * 7 + i * 1.9) * (0.2 + i * 0.3); q.scale.y = [3.6, 2.4, 1.6][i] * (1 + 0.2 * Math.sin(t * 13 + i * 2)); }); };
});

SHOTS.amber = () => shot('#ffc04a', (g) => { // Amber: a drop of amber with a little bug caught in it
  const bug = k.grp({ at: [0, 0, 0.9], rot: [0.5, 0.4, 0.3] }, k.ball(1, '#5a3000', { seg: 6, s: [0.6, 0.6, 1.05] }), k.ball(0.45, '#5a3000', { seg: 6, at: [0, 0, 1.3] }));
  for (const z of [-0.5, 0.1, 0.7]) bug.add(k.box(2.3, 0.16, 0.16, '#5a3000', { rot: [0, z * 0.5, 0], at: [0, 0, z] }));
  pack(bug);
  const body = k.grp({}, bug, k.ball(0.6, '#fff3c0', { seg: 6, glow: 2.0, shadow: false, s: [1.6, 1, 1], rot: [0, 0, 0.6], at: [-1.2, 1.5, 2.2] }),
    drop(2.9, 8.2, '#ffb81c', { seg: 12, rough: 0.1, opacity: 0.7, glow: 0.85, glowColor: '#ff9a10', rot: BACK, at: [0, 0, 3.6], shadow: false }));
  const A = hot('#ffb81c', 1.2, { dark: 0.1, shadow: false }), bits = [drop(0.75, 1.9, '#ffb81c', { ...A, rot: BACK }), drop(0.55, 1.4, '#ffb81c', { ...A, rot: BACK })];
  const sp = twinkle(1.3, '#ffffff', { glowColor: '#fff3c0', shadow: false });
  g.add(body, ...bits, sp, halo(5.0, '#ffb81c', { glow: 0.4 }));
  return (t) => {
    body.rotation.z = t * 2.5; body.scale.set(1 + 0.05 * Math.sin(t * 15), 1 - 0.05 * Math.sin(t * 15), 1);
    bits.forEach((q, i) => q.position.set(Math.sin(t * 8 + i * 3) * 2.4, Math.cos(t * 6 + i * 2) * 2.2, -3.0 - i * 1.3));
    sp.position.set(2.6, 2.4, 2.0); sp.rotation.z = t * 3; sp.scale.setScalar(1.3 * Math.max(0.05, Math.sin(t * 9)));
  };
});

SHOTS.pixel = () => shot('#28d8ff', (g) => { // Pixel: a block of light that turns in little jumps, with pixels round it
  const C = hot('#28d8ff', 1.2, { dark: 0.15, shadow: false }), M = hot('#ff4dd2', 1.5, { dark: 0.15, shadow: false }), W = hot('#c0f6ff', 1.6, { dark: 0.05, shadow: false });
  const main = k.grp({}, k.box(4.3, 4.3, 4.3, '#28d8ff', C), k.box(2.2, 2.2, 4.5, '#fff', W), k.box(4.5, 2.2, 2.2, '#fff', W), k.box(2.2, 4.5, 2.2, '#fff', W));
  const orb = k.grp(); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; orb.add(k.box(1.2, 1.2, 1.2, '#ff4dd2', { ...M, at: [Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0.6] })); }
  const trail = [[2.3, -3.4], [1.5, -4.7], [0.9, -5.5]].map(([sz, z], i) => k.box(sz, sz, sz, '#28d8ff', { ...(i % 2 ? M : C), at: [0, 0, z] }));
  g.add(main, orb, ...trail, halo(5.4, '#28d8ff', { glow: 0.4 }));
  return (t) => {
    main.rotation.z = Math.floor(t * 7) * (Math.PI / 8); main.rotation.x = Math.floor(t * 3.5) * (Math.PI / 8); main.scale.setScalar(Math.floor(t * 14) % 5 === 0 ? 0.9 : 1);
    orb.rotation.z = -Math.floor(t * 10) * (TAU / 16);
    trail.forEach((q, i) => { q.position.x = (Math.floor(t * 9 + i * 1.7) % 3 - 1) * 0.7; q.position.y = (Math.floor(t * 7 + i * 2.3) % 3 - 1) * 0.7; });
  };
});

SHOTS.gadget = () => shot('#3fe0ff', (g) => { // Byte: a spinning cog with a light in its middle
  const pts = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, r = i % 4 < 2 ? 4.5 : 3.5; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const CY = hot('#3fe0ff', 1.6, { dark: 0.15, shadow: false });
  const cog = pack(k.grp({ rot: [Math.PI / 2, 0, 0] }, cut('cog', pts, 1.7, SILVER, { ...STEEL, bevel: 0.2 }), k.cyl(2.0, 2.0, 2.4, '#56627a', { seg: 12, rough: 0.4, rot: [Math.PI / 2, 0, 0] }),
    ring(2.75, 0.2, '#3fe0ff', { ...CY, n: 16, sides: 4, at: [0, 0, 0.9] }), ring(2.75, 0.2, '#3fe0ff', { ...CY, n: 16, sides: 4, at: [0, 0, -0.9] }),
    k.ball(1.35, '#3fe0ff', { ...CY, seg: 8, s: [1, 1, 0.6], at: [0, 0, 1.1] }), k.ball(1.35, '#3fe0ff', { ...CY, seg: 8, s: [1, 1, 0.6], at: [0, 0, -1.1] })));
  const spin = k.grp({}, cog), tilt = k.grp({}, spin);
  const sp = [0, 1].map(() => twinkle(1.1, '#e8fbff', { glowColor: '#3fe0ff', shadow: false }));
  g.add(tilt, ...sp, halo(5.4, '#3fe0ff', { glow: 0.4 }));
  return (t) => {
    spin.rotation.y = t * 11; tilt.rotation.x = 0.5 + Math.sin(t * 4) * 0.18; tilt.rotation.z = Math.sin(t * 3.1) * 0.25;
    sp.forEach((q, i) => { q.position.set(Math.sin(t * 13 + i * 3) * 2.6, Math.cos(t * 11 + i * 2) * 1.2, -4.6 - i * 0.8); q.rotation.z = t * 6; q.scale.setScalar(1.1 * Math.abs(Math.sin(t * 17 + i * 1.5))); });
  };
});

SHOTS.star = () => shot('#ffd86a', (g) => { // Comet: a shooting star with a tail of stardust
  const st = cut('star5', starPts(5, 2.6, 1.2), 1.4, '#ffd23f', { ...hot('#ffc81c', 1.2, { dark: 0.1, shadow: false }), bevel: 0.45, s: [1.55, 1.55, 1.7], at: [0, 0, 1.2] });
  const tail = [['#fff3c4', 1.9, 5.4, 0.2], ['#ffc93a', 1.25, 4.2, -0.9], ['#ff922e', 0.8, 3.2, -2.2]].map(([c, w, h, z], i) => drop(w, h, c, { ...hot(c, 1.1 + i * 0.2, { dark: 0.1, shadow: false }), rot: BACK, at: [0, 0, z] }));
  const sp = [0, 1, 2].map(() => twinkle(1.1, '#ffffff', { glowColor: '#ffe9a8', shadow: false }));
  g.add(st, ...tail, ...sp, halo(5.4, '#ffd86a', { glow: 0.45 }));
  return (t) => {
    st.rotation.z = t * 4; st.rotation.y = Math.sin(t * 5) * 0.6;
    tail.forEach((q, i) => { q.position.x = Math.sin(t * 10 + i * 1.3) * (0.2 + i * 0.5); q.position.y = Math.cos(t * 8 + i * 1.7) * (0.2 + i * 0.5); });
    sp.forEach((q, i) => { const u = (t * 1.6 + i / 3) % 1; q.position.set(Math.sin(i * 2.4 + t) * 2.6, Math.cos(i * 3.1 + t) * 2.4, -1 - u * 4.6); q.rotation.z = t * 3 + i; q.scale.setScalar(1.2 * Math.sin(Math.PI * u)); });
  };
});

SHOTS.gravity = () => shot('#9a6cff', (g) => { // Grav: a tiny black hole with a bright ring and two moons
  const L = hot('#b08cff', 1.6, { dark: 0.15, shadow: false });
  const disk = k.grp({}, ring(3.7, 0.55, '#b08cff', { ...L, n: 22, sides: 5, s: [1, 1, 0.35] }), ring(2.8, 0.3, '#ffffff', { glow: 2.1, glowColor: '#e6d8ff', n: 18, sides: 4, s: [1, 1, 0.3], shadow: false }), k.ball(0.6, '#ffffff', { seg: 6, glow: 2.3, glowColor: '#e6d8ff', at: [3.7, 0, 0], shadow: false }));
  const tilt = k.grp({ rot: [Math.PI / 2 - 0.5, 0, 0.3] }, disk);
  const moons = k.grp({ rot: [0.35, 0, -0.4] }, k.ball(0.85, '#c9ced8', { seg: 8, rough: 0.7, at: [5.0, 0, 0] }), k.ball(0.6, '#ffe9a8', { seg: 8, glow: 0.6, at: [-4.6, 0, 1.2] }));
  const hole = k.ball(2.3, '#120828', { seg: 14, rough: 0.25 });
  g.add(hole, tilt, moons, halo(5.6, '#9a6cff', { glow: 0.6, opacity: 0.6 }));
  return (t) => { disk.rotation.z = -t * 7; moons.rotation.y = t * 5; hole.scale.setScalar(1 + 0.06 * Math.sin(t * 9)); tilt.rotation.z = 0.3 + Math.sin(t * 2.2) * 0.2; };
});

SHOTS.laser = () => shot('#ff5ad8', (g) => { // Neon: a bolt of laser light with rings that slide along it
  const core = mesh(geo('lasercore', () => new THREE.CapsuleGeometry(0.85, 7.4, 3, 8)), '#ffffff', { glow: 2.4, glowColor: '#ffd0f6', rot: [Math.PI / 2, 0, 0], shadow: false });
  const shell = new THREE.Mesh(geo('lasershell', () => new THREE.CapsuleGeometry(1.75, 7.6, 3, 12)), rimMat('#ff3fd0', '#ff3fd0', { opacity: 0.8, mid: 0.35, pow: 1.6, glow: 1.3 }));
  shell.rotation.x = Math.PI / 2; shell.castShadow = false; shell.receiveShadow = false;
  const R = hot('#3fffd0', 1.8, { dark: 0.15, shadow: false }), rings = [0, 1, 2].map(() => ring(2.3, 0.24, '#3fffd0', { ...R, n: 16, sides: 4 }));
  const tip = twinkle(1.7, '#ffffff', { glowColor: '#3fffd0', at: [0, 0, 5.0], shadow: false });
  g.add(core, shell, ...rings, tip, halo(4.2, '#ff3fd0', { glow: 0.4, at: [0, 0, 1] }));
  return (t) => {
    rings.forEach((q, i) => { const u = (t * 2.2 + i / 3) % 1; q.position.z = 4.2 - u * 9; q.scale.setScalar(0.75 + u * 0.75); });
    tip.rotation.z = t * 8; tip.scale.setScalar(1.7 * (0.75 + 0.25 * Math.sin(t * 31))); core.scale.x = core.scale.z = 1 + 0.12 * Math.sin(t * 37);
  };
});

// ================================================================ THE CROWD: sixty heroes of ten universes
// a.variant 0..59: floor(variant / 6) is the universe (its own colours, its own kind of hat and extras), variant % 6 the member.
const oct = () => geo('oct', () => new THREE.OctahedronGeometry(1, 0));
const UNIVERSES = [
  { // 0 THE SUN: a crown of rays and a short cape
    cols: ['#ffb81c', '#ff8a1c', '#ffd23f', '#f26a1c', '#ffe36a', '#e89a10'], acc: '#fff3c0',
    sign: (g, c) => g.add(cut('star5', starPts(5, 2.6, 1.2), 1.4, c.acc, { bevel: 0.45, s: [0.55, 0.55, 0.3], at: [0, 0, 0.45], shadow: false })),
    dress(p, c, i) {
      const n = 6 + (i % 3);
      for (let j = 0; j < n; j++) p.top.add(k.grp({ rot: [0, (j / n) * TAU, 0] }, k.cone(0.95, 2.7 + (i % 2) * 0.6, '#ffd23f', { seg: 5, rough: 0.4, rot: [0, 0, -0.85], at: [3.3, 0.5, 0] })));
      p.top.add(k.ball(1.5, c.acc, { seg: 8, s: [1, 0.7, 1], at: [0, 0.6, 0] }));
      p.upper.add(rb(8.4, 6.6, 0.7, c.alt, { r: 0.3, rough: 0.6, rot: [0.16, 0, 0], at: [0, 3.4, -3.6] }));
    },
  },
  { // 1 THE SEA: a fin on the head and a collar of foam
    cols: ['#2f8cff', '#1fb8c8', '#3a6ae0', '#58c8f0', '#2aa0a0', '#5a7cff'], acc: '#c0f6ff',
    sign: (g, c) => g.add(drop(0.95, 2.4, c.acc, { d: 0.4, at: [0, -1.2, 0.3], shadow: false })),
    dress(p, c, i) {
      const sc = 1 + (i % 3) * 0.14;
      p.top.add(cut('fin', [[-3.0, -0.4], [-0.6, 2.4], [1.6, 4.2], [2.6, 4.0], [2.0, 2.0], [2.2, -0.4]], 1.1, c.alt, { bevel: 0.3, rot: [0, Math.PI / 2, 0], s: [sc, sc, 1] }));
      if (i % 2) for (const sx of [-1, 1]) p.head.add(k.cone(1.2, 3.0, c.alt, { seg: 5, rot: [0, 0, -sx * 1.2], at: [sx * 7.6, 6.2, -0.5], s: [1, 1, 0.5] }));
      p.upper.add(ring(4.5, 0.6, c.acc, { n: 12, sides: 5, s: [1, 0.74, 1], rot: [Math.PI / 2, 0, 0], at: [0, 6.7, 0] }));
    },
  },
  { // 2 THE FOREST: a sprout on the head and leaves on the shoulders
    cols: ['#4fae3a', '#7ac23a', '#2f8a4a', '#9acd4a', '#3fa070', '#5a9a2a'], acc: '#ffe36a',
    sign: (g, c) => g.add(mesh(oct(), c.acc, { s: [1.5, 0.75, 0.35], rot: [0, 0, 0.7], at: [0, 0, 0.4], shadow: false })),
    dress(p, c, i) {
      const n = 2 + (i % 2), LEAF = i % 3 === 2 ? '#c8e84a' : '#8ae65a';
      p.top.add(k.cyl(0.32, 0.42, 2.4, '#3a7a2a', { seg: 5, at: [0, 1.0, 0] }));
      for (let j = 0; j < n; j++) p.top.add(k.grp({ rot: [0, (j / n) * TAU + 0.4, 0], at: [0, 2.0, 0] }, mesh(oct(), LEAF, { s: [2.0, 0.4, 1.0], rot: [0, 0, 0.5], at: [1.7, 0.8, 0] })));
      if (i % 2 === 0) p.top.add(k.ball(0.9, c.acc, { seg: 6, at: [0, 2.7, 0] }));
      for (const a of [p.armL, p.armR]) a.add(mesh(oct(), LEAF, { s: [1.9, 0.5, 1.5], at: [0, 0.9, 0] }));
    },
  },
  { // 3 THE CRYSTAL CAVES: crystals on the head and the shoulders
    cols: ['#a05cff', '#d05ae0', '#7a5ce0', '#e06ac0', '#8a7aff', '#c040c0'], acc: '#e8d8ff',
    sign: (g, c) => g.add(mesh(oct(), c.acc, { s: [0.95, 1.4, 0.4], at: [0, 0, 0.42], shadow: false })),
    dress(p, c, i) {
      const X = { rough: 0.2 }, h = 2.4 + (i % 3) * 0.5;
      p.top.add(mesh(oct(), c.acc, { ...X, s: [1.2, h, 1.2], at: [0, h * 0.55, 0] }));
      for (const sx of [-1, 1]) p.top.add(mesh(oct(), c.alt, { ...X, s: [0.85, 1.9, 0.85], rot: [0, 0, -sx * 0.5], at: [sx * 2.5, 0.7, i % 2 ? 0.8 : -0.4] }));
      for (const a of [p.armL, p.armR]) a.add(mesh(oct(), c.acc, { ...X, s: [0.8, 1.5, 0.8], at: [0, 1.3, 0] }));
    },
  },
  { // 4 THE ROBOT WORLD: an aerial, bolts at the ears and a light on the chest
    cols: ['#8a96a8', '#a8b4c4', '#6f7c94', '#b8c0cc', '#7a8898', '#98a4b8'], accs: ['#ff5a4a', '#3fe0ff', '#ffd23f', '#7aff6a', '#ff7ae0', '#ffa53a'],
    sign: (g, c) => g.add(k.box(1.9, 1.9, 0.5, c.acc, { at: [0, 0, 0.4], shadow: false })),
    dress(p, c, i) {
      const two = i % 3 === 2;
      for (const x of two ? [-2.2, 2.2] : [0]) p.top.add(k.cyl(0.22, 0.26, 2.8, '#56627a', { seg: 5, at: [x, 1.4, 0] }), k.ball(0.8, c.acc, { seg: 6, at: [x, 3.1, 0] }));
      for (const sx of [-1, 1]) p.head.add(k.cyl(1.5, 1.5, 1.2, '#56627a', { seg: 8, rot: [0, 0, Math.PI / 2], at: [sx * 7.3, 5.3, 0] }));
      p.upper.add(rb(9.2, 0.6, 6.4, c.acc, { r: 0.2, at: [0, 0.75, 0] }));
    },
  },
  { // 5 CANDY LAND: a swirl of cream with a cherry, and a ruff
    cols: ['#ff8ac0', '#7ae0c8', '#ffc86a', '#c89aff', '#ff9a8a', '#8ad0ff'], acc: '#fff6f0',
    sign: (g, c) => g.add(heart(1.25, c.acc, { n: 6, M: 4, fat: 0.5, at: [0, -0.05, 0.4], shadow: false })),
    dress(p, c, i) {
      const sc = 1 + (i % 2) * 0.15;
      [[3.0, 0.5], [2.2, 1.6], [1.4, 2.5]].forEach(([r, y], j) => p.top.add(k.ball(r * sc, j === 1 && i % 3 === 0 ? c.alt : c.acc, { seg: 8, s: [1, 0.55, 1], at: [j * 0.25, y * sc, 0] })));
      p.top.add(k.ball(0.9, i % 2 ? '#7a4a2a' : '#e02a3a', { seg: 6, rough: 0.3, at: [0.6, 3.5 * sc, 0] }));
      p.upper.add(ring(4.4, 0.75, c.acc, { n: 10, sides: 5, s: [1, 0.74, 1], rot: [Math.PI / 2, 0, 0], at: [0, 6.7, 0] }));
    },
  },
  { // 6 THE ANIMAL KINGDOM: ears and a tail
    cols: ['#b8743a', '#e08a3a', '#8a5a3a', '#d0a060', '#a06a50', '#f0b070'], acc: '#fff0d8',
    sign: (g, c) => { const o = { seg: 6, shadow: false }; g.add(k.ball(0.8, c.acc, { ...o, s: [1, 0.85, 0.4], at: [0, -0.5, 0.4] })); for (const x of [-0.95, 0, 0.95]) g.add(k.ball(0.42, c.acc, { ...o, s: [1, 1, 0.4], at: [x, 0.55 + (x ? 0 : 0.35), 0.4] })); },
    dress(p, c, i) {
      const kind = i % 3;
      for (const sx of [-1, 1]) {
        if (kind === 0) p.head.add(k.ball(2.2, c.main, { seg: 8, s: [1, 1, 0.5], at: [sx * 5.0, 10.9, 0] }), k.ball(1.3, c.acc, { seg: 6, s: [1, 1, 0.4], at: [sx * 5.0, 10.9, 0.75] }));
        else if (kind === 1) p.head.add(k.cone(1.9, 3.6, c.main, { seg: 4, rot: [0, Math.PI / 4, -sx * 0.25], s: [1, 1, 0.6], at: [sx * 4.6, 11.6, 0] }), k.cone(1.0, 2.0, c.acc, { seg: 4, rot: [0, Math.PI / 4, -sx * 0.25], s: [1, 1, 0.5], at: [sx * 4.55, 11.3, 0.6] }));
        else p.head.add(pill(1.25, 4.4, c.main, { rot: [-0.15, 0, -sx * (0.2 + (i > 2 ? 0.5 : 0))], at: [sx * (3.6 + (i > 2 ? 1.6 : 0)), 12.6, -0.3] }), pill(0.6, 3.2, c.acc, { rot: [-0.15, 0, -sx * (0.2 + (i > 2 ? 0.5 : 0))], at: [sx * (3.6 + (i > 2 ? 1.6 : 0)), 12.5, 0.6] }));
      }
      p.upper.add(kind === 2 ? k.ball(1.6, c.acc, { seg: 8, at: [0, 0.8, -3.6] }) : pill(0.8, 3.6, c.main, { rot: [-0.9, 0, 0.3], at: [0.8, 1.8, -4.6] }));
      if (kind !== 2) p.upper.add(k.ball(1.0, i > 2 ? c.acc : c.alt, { seg: 6, at: [1.5, 3.2, -6.0] }));
    },
  },
  { // 7 THE KINGDOM OF KNIGHTS: a helmet with a crest, and a cape
    cols: ['#c83a3a', '#3a5ac8', '#2f9a5a', '#8a3ac8', '#c8902a', '#2a8a9a'], acc: '#d8dde6',
    sign: (g, c) => g.add(k.box(0.6, 2.2, 0.5, c.acc, { at: [0, 0, 0.4], shadow: false }), k.box(1.9, 0.6, 0.5, c.acc, { at: [0, 0.35, 0.4], shadow: false })),
    dress(p, c, i) {
      p.head.add(mesh(bandGeo('helm', 0.38, [-9, 2.7, -9], [9, 9, 9]), '#c4cbd8', { rough: 0.35, at: [0, 5.4, 0] }));
      const pts = []; for (let j = 0; j <= 8; j++) { const a = (j / 8) * Math.PI; pts.push([Math.cos(a) * 4.6, Math.sin(a) * (2.4 + (i % 3) * 0.7)]); }
      p.top.add(cut('crest' + (i % 3), pts, 1.3, c.alt, { bevel: 0.3, rot: [0, Math.PI / 2, 0], at: [0, 0.1, -0.6] }));
      p.upper.add(rb(8.6, 8.4, 0.7, c.alt, { r: 0.3, rough: 0.6, rot: [0.2, 0, 0], at: [0, 2.6, -3.8] }));
      if (i % 2) for (const a of [p.armL, p.armR]) a.add(k.ball(2.0, '#c4cbd8', { seg: 8, rough: 0.35, s: [1, 0.7, 1], at: [0, 0.7, 0] }));
    },
  },
  { // 8 OUTER SPACE: a ring round the head and a star on top
    cols: ['#2a3a7a', '#3a2a7a', '#1f4a7a', '#4a3a8a', '#2a2a5a', '#3a4a9a'], acc: '#ffe36a',
    sign: (g, c) => g.add(twinkle(1.5, c.acc, { glow: 0, rough: 0.4, at: [0, 0, 0.4], shadow: false })),
    dress(p, c, i) {
      const tilt = [0.3, -0.3, 0.15][i % 3];
      p.head.add(ring(8.3, 0.36, i % 2 ? c.acc : '#c8d8ff', { n: 20, sides: 4, rot: [Math.PI / 2 - 0.25, 0, tilt], at: [0, 7.4, 0] }), k.ball(0.9, i % 2 ? '#c8d8ff' : c.acc, { seg: 6, at: [8.3 * Math.cos(tilt), 7.4 + 8.3 * Math.sin(tilt), 0] }));
      p.top.add(twinkle(1.9 + (i % 3) * 0.3, c.acc, { glow: 0, rough: 0.4, at: [0, 2.2, 0] }));
      for (const [x, y] of [[-2.8, 2.4], [2.6, 5.6], [-1.4, 5.9]]) p.upper.add(k.ball(0.4, '#ffffff', { seg: 5, at: [x, y, TORSO.front(x, y + 0.2)[2]] }));
    },
  },
  { // 9 THE CLOUDS: a tuft of cloud and little wings
    cols: ['#f4f8ff', '#bfe4ff', '#e0ecff', '#a8d4f8', '#ffffff', '#cfe0f8'], acc: '#6ab8ff',
    sign: (g, c) => { for (const [x, y, r] of [[-0.8, -0.2, 0.8], [0.2, 0.2, 1.0], [1.0, -0.3, 0.7]]) g.add(k.ball(r, c.acc, { seg: 6, s: [1, 1, 0.4], at: [x, y, 0.4], shadow: false })); },
    dress(p, c, i) {
      const W = '#ffffff';
      [[-2.2, 0.7, 0, 2.0], [0.2, 1.4, 0.3, 2.5], [2.4, 0.6, -0.2, 1.8], [0.4, 0.5, -1.8, 1.9]].slice(0, 3 + (i % 2)).forEach(([x, y, z, r]) => p.top.add(k.ball(r, W, { seg: 8, at: [x, y, z] })));
      const sc = 1 + (i % 3) * 0.2;
      for (const sx of [-1, 1]) p.upper.add(drop(1.5 * sc, 5.0 * sc, i % 2 ? c.acc : W, { d: 0.5, rot: [0.15, 0, -sx * 1.15], at: [sx * 2.2, 4.4, -3.4] }), drop(1.1 * sc, 3.4 * sc, W, { d: 0.5, rot: [0.15, 0, -sx * 1.6], at: [sx * 2.4, 3.4, -3.5] }));
    },
  },
];
function makeCrowdHero(a = {}) {
  const v = ((Math.round(a.variant || 0) % 60) + 60) % 60, u = Math.floor(v / 6), i = v % 6, U = UNIVERSES[u];
  const main = U.cols[i], alt = U.cols[(i + 3) % 6], acc = U.accs ? U.accs[i] : U.acc, pale = u === 9;
  const d = { main, shade: k.darken(main, 0.24), dark: pale ? '#3a5a8a' : k.darken(main, 0.62), light: k.lighten(main, 0.5), emblem: acc };
  const c = { main, alt, acc };
  const h = {
    girl: i % 2 === 1,
    spec: () => ({ glove: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? acc : alt, boot: i % 2 ? k.darken(main, 0.45) : k.darken(alt, 0.3), belt: k.darken(main, 0.5), buckle: acc, ...(pale ? { ink: '#2a3a5a' } : {}) }),
    dress(p) { badge(p, k.darken(main, 0.55), (g) => U.sign(g, c)); U.dress(p, c, i); return null; },
  };
  return makeToy(d, h, 2, true);
}

// ================================================================ THE NEWS REPORTER (after reporter() in src/gfx/sprites2.js)
function makeReporter() {
  const SKIN = '#f2c49a', HAIR = '#5a3a1a', NAVY = '#2f4a8a';
  const d = { main: NAVY, shade: '#1f3266', dark: '#141f40', light: '#ffffff', emblem: '#ffffff' };
  const h = {
    spec: () => ({ head: SKIN, glove: SKIN, boot: '#2a1f1a', belt: '#1f3266', buckle: '#d8dde6', blush: '#f0947a', ink: '#2a1a10' }),
    dress(p, dd, m) {
      // brown hair: a cap, the back of the head, and a wave at the front
      p.head.add(mesh(bandGeo('rephair', 0.4, [-9, 3.1, -9], [9, 9, 9]), HAIR, { rough: 0.6, at: [0, 5.4, 0] }), mesh(bandGeo('rephairback', 0.4, [-9, -2.6, -9], [9, 3.3, -1.6]), HAIR, { rough: 0.6, at: [0, 5.4, 0] }));
      p.top.add(k.ball(1, HAIR, { seg: 8, rough: 0.6, s: [3.6, 1.3, 2.2], at: [-1.2, 0.1, 3.4] }), k.ball(1, HAIR, { seg: 8, rough: 0.6, s: [2.4, 1.1, 1.8], at: [2.6, 0.0, 3.2] }));
      // a white shirt and a red tie under the navy suit
      p.upper.add(cut('repshirt', [[-2.3, 7.0], [2.3, 7.0], [0, 3.0]], 1.0, '#ffffff', { bevel: 0.1, rot: [-0.2, 0, 0], at: [0, 0.2, 2.55] }),
        cut('reptie', [[-0.55, 6.3], [0.55, 6.3], [0.8, 3.9], [0, 3.0], [-0.8, 3.9]], 1.0, '#e02a2a', { bevel: 0.1, rot: [-0.2, 0, 0], at: [0, 0.25, 2.8] }),
        k.box(1.3, 0.9, 1.0, '#e02a2a', { rot: [-0.2, 0, 0], at: [0, 6.5, 2.3] }));
      for (const sx of [-1, 1]) p.upper.add(k.box(0.5, 4.4, 0.5, '#1f3266', { rot: [-0.2, 0, sx * 0.5], at: [sx * 1.6, 5.0, 2.75] })); // the lapels
      // the microphone in the right hand
      const mic = mov(k.grp({ at: [0, -3.0, 0.4] }, k.cyl(0.5, 0.5, 3.6, '#3a3f55', { seg: 8, rough: 0.5, at: [0, 1.2, 0] }), rb(1.7, 1.2, 1.7, '#ffd23f', { r: 0.25, at: [0, 2.6, 0] }), k.ball(1.25, '#8a8f9a', { seg: 10, rough: 0.7, at: [0, 4.2, 0] })));
      p.foreR.add(mic);
      // the mouth that opens when the reporter talks
      p.mouth.userData.live = true;
      const open = k.ball(1, '#5a1a1a', { seg: 8, rough: 0.5, s: [1.2, 0.8, 0.35], at: [0, 4.6, 5.62], shadow: false }); open.userData.live = true; open.visible = false; p.head.add(open);
      let talk = 0;
      return (s, dt) => {
        const t = m.t, on = s.act === 'cast' ? 1 : 0;
        talk = ease(talk, on, 12, dt);
        const w = m.act === 'idle' || m.act === 'cast' || m.act === 'walk' ? 1 : 0;
        armTo(p, 1, lerp(38, 74, talk), lerp(6, -16, talk), lerp(96, 118, talk), w); // the microphone, at the chest; up to the mouth to talk
        upright(mic, p, p.armR, p.foreR); mic.rotateX(-0.25 * talk);
        if (talk > 0.05) armTo(p, 0, 30 + Math.sin(t * 3.1) * 14, 14, 50 + Math.sin(t * 4.3) * 12, talk * w); // the other hand waves about
        const say = talk > 0.3; open.visible = say; p.mouth.visible = !say;
        if (say) open.scale.set(1.2 - 0.25 * Math.abs(Math.sin(t * 13)), 0.25 + 0.75 * Math.abs(Math.sin(t * 13) * Math.sin(t * 5.3 + 1)), 0.35);
        p.head.rotation.x += talk * Math.sin(t * 6.5) * 0.05; p.head.rotation.z += talk * Math.sin(t * 3.7) * 0.05;
      };
    },
  };
  return makeToy(d, h);
}

// ================================================================ THE TIME MACHINE (after tm() in src/time/art_props.js)
// A tall pale-blue pod on a steel platform: a round hatch with a glowing window at the front (+z), a brass clock on
// top, two copper aerials, a lightning jar at its side. s.on 0..1: how hard it whirs and glows.
function makeTimeMachine() {
  const HI = '#f6fbff', BODY = '#d4e6f8', SH = '#a8c4e4', DP = '#7c9cca', DK = '#4a6494', BR = '#d9a441', BRD = '#a06c1c', BRL = '#ffe08a', STEELC = '#8a94a8';
  const root = k.grp(), pod = k.grp(), still = k.grp();
  const zap = k.mat('#4a72bc', { rough: 0.4, glow: 1, glowColor: '#2f8cff', own: true }), win = k.mat('#1a2a52', { rough: 0.2, glow: 1, glowColor: '#74e0ff', own: true });
  const tipM = k.mat('#e08a48', { rough: 0.35, glow: 1, glowColor: '#ffd23f', own: true }), scr = k.mat('#2a6a8a', { rough: 0.3, glow: 1, glowColor: '#5fe0ff', own: true });
  const M = (mt) => ({ mat: mt, shadow: false }), BRASS = { rough: 0.3, metal: 0.5 }, around = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  // the platform, with a step at the front and strips of light
  still.add(k.cyl(24.5, 26, 3, STEELC, { seg: 28, rough: 0.4, metal: 0.3, at: [0, 1.5, 0] }), k.cyl(22.5, 24, 1.2, '#b8c4d8', { seg: 28, rough: 0.4, metal: 0.3, at: [0, 3.6, 0] }),
    rb(17, 2.2, 7, '#b8c4d8', { r: 0.6, rough: 0.4, metal: 0.3, at: [0, 1.1, 24.5] }), ring(25.4, 0.45, '#2f8cff', { ...M(zap), n: 40, sides: 4, rot: [Math.PI / 2, 0, 0], at: [0, 2.3, 0] }), k.box(13, 0.5, 0.5, '#2f8cff', { ...M(zap), at: [0, 1.3, 28.0] }));
  // the pod
  pod.add(k.lathe([[15.5, 4.2], [18.6, 8], [19.6, 15], [19.6, 35], [18.2, 42], [14.4, 47.5], [8, 51], [0.01, 52.4]], BODY, { seg: 28, rough: 0.35 }),
    k.lathe([[19.75, 9.6], [20.0, 10.4], [20.0, 13.6], [19.75, 14.4]], '#2f8cff', { ...M(zap), seg: 28 }), // the lightning band
    ring(19.7, 0.4, SH, { n: 28, sides: 4, rot: [Math.PI / 2, 0, 0], at: [0, 35, 0] }), ring(18.3, 0.4, SH, { n: 28, sides: 4, rot: [Math.PI / 2, 0, 0], at: [0, 42, 0] }), ring(16.2, 0.9, DP, { n: 28, sides: 5, rot: [Math.PI / 2, 0, 0], at: [0, 4.6, 0] }));
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.22; pod.add(k.ball(0.55, DP, { seg: 5, at: around(a, 19.75, 16.6) }), k.ball(0.5, DP, { seg: 5, at: around(a, 18.3, 43.4) })); } // rivets
  pod.add(k.ball(1, HI, { seg: 8, s: [1.4, 7, 0.4], at: around(-0.55, 19.5, 28), rot: [0, -0.55, 0] })); // a streak of shine
  // a bolt of lightning painted on each side
  const boltPts = [[1.4, 6], [-2.4, 0.4], [0.2, 0.6], [-1.6, -6], [2.6, 1.0], [0, 0.8]];
  for (const sx of [-1, 1]) pod.add(cut('tmbolt', boltPts, 0.8, '#2f8cff', { ...M(zap), bevel: 0.15, rot: [0, sx * Math.PI / 2, 0], at: [sx * 19.5, 27, 0] }));
  // the hatch: a brass ring round a window that glows, and its handle
  pod.add(k.cyl(11.2, 11.2, 4.4, SH, { seg: 24, rough: 0.35, rot: [Math.PI / 2, 0, 0], at: [0, 20, 17.6] }), ring(10.2, 1.25, BR, { ...BRASS, n: 28, sides: 6, at: [0, 20, 19.9] }),
    k.cyl(9.4, 9.4, 0.8, '#1a2a52', { ...M(win), seg: 24, rot: [Math.PI / 2, 0, 0], at: [0, 20, 19.6] }), rb(1.3, 4.6, 1.3, BRL, { ...BRASS, r: 0.4, at: [12.6, 20, 19.2] }));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; pod.add(k.ball(0.6, BRD, { seg: 5, at: [Math.cos(a) * 10.2, 20 + Math.sin(a) * 10.2, 21.0] })); }
  const swirl = k.grp({ at: [0, 20, 20.15] }, ring(6.4, 0.5, '#ffffff', { glow: 1.8, glowColor: '#74e0ff', arc: 1.6 * Math.PI, n: 16, sides: 4, shadow: false }), ring(3.4, 0.45, '#ffffff', { glow: 1.8, glowColor: '#74e0ff', arc: 1.4 * Math.PI, n: 12, sides: 4, rot: [0, 0, 2], shadow: false }), k.ball(1.1, '#ffffff', { seg: 6, glow: 2, glowColor: '#74e0ff', s: [1, 1, 0.3], shadow: false }));
  swirl.userData.live = true; pod.add(swirl);
  // the control panel, to the right of the hatch
  const pa = 1.02, panel = k.grp({ at: around(pa, 19.4, 25), rot: [0, pa, 0] }, rb(9.5, 8, 2.4, DP, { r: 0.6, rough: 0.4 }), k.box(5.6, 2.6, 0.5, '#2a6a8a', { ...M(scr), at: [-1.2, 1.9, 1.2] }), k.cyl(0.25, 0.25, 2.4, '#d8dde6', { seg: 5, rot: [0.5, 0, 0], at: [3.3, 2.4, 1.8] }), k.ball(0.7, '#e02a2a', { seg: 6, rough: 0.3, at: [3.3, 3.4, 2.4] }));
  ['#e02a2a', '#ffd23f', '#3fd86a'].forEach((c, i) => panel.add(k.ball(0.85, c, { seg: 6, rough: 0.3, glow: 0.6, s: [1, 1, 0.6], at: [-3 + i * 2.2, -1.9, 1.2] })));
  pod.add(panel);
  // the lightning jar strapped to the left side
  const ja = -1.05, jar = k.grp({ at: around(ja, 22.4, 22), rot: [0, ja, 0] }, k.cyl(3.2, 3.2, 1.2, BR, { ...BRASS, seg: 12, at: [0, 4.6, 0] }), k.cyl(3.2, 3.2, 1.2, BR, { ...BRASS, seg: 12, at: [0, -4.6, 0] }), k.box(7.4, 1.0, 4.0, BRD, { rough: 0.5, at: [0, 2.2, -2.2] }), k.box(7.4, 1.0, 4.0, BRD, { rough: 0.5, at: [0, -2.2, -2.2] }),
    cut('tmbolt', boltPts, 0.8, '#ffe36a', { glow: 1.6, glowColor: '#ffd21c', bevel: 0.15, s: [0.55, 0.6, 1], shadow: false }));
  const glass = new THREE.Mesh(geo('tmjar', () => new THREE.CylinderGeometry(3, 3, 8.2, 14, 1, true)), rimMat('#cfeaff', '#9ad6ff', { opacity: 0.55, mid: 0.25, pow: 1.8, glow: 0.5 })); glass.castShadow = false;
  jar.add(glass); pod.add(jar);
  // a mended patch and a cross of tape, round the back
  pod.add(rb(7.5, 6.4, 0.7, '#d8c6a4', { r: 0.3, rough: 0.7, at: around(2.3, 19.5, 30), rot: [0, 2.3, 0.12] }));
  for (const r of [0.7, -0.7]) pod.add(k.box(6.4, 1.3, 0.5, '#f6e4a6', { rough: 0.6, at: around(-2.4, 19.65, 24), rot: [0, -2.4, r] }));
  // cables at the back
  pod.add(pipe('tmcab1', [[-7, 4.5, -21], [-11, 13, -24.5], [-8, 24, -22.5], [-6, 30, -18.6]], 0.75, '#e02a2a', { n: 14, sides: 6, rough: 0.5 }), pipe('tmcab2', [[6, 4.5, -21.5], [9, 10, -25], [8.5, 19, -23.5], [5, 26, -18.9]], 0.75, '#ffd23f', { n: 14, sides: 6, rough: 0.5 }));
  // the brass clock on top
  pod.add(k.cyl(1.6, 2.6, 2.2, BRD, { ...BRASS, seg: 10, at: [0, 52.6, 0] }), k.cyl(6.2, 6.2, 2.6, BR, { ...BRASS, seg: 24, rot: [Math.PI / 2, 0, 0], at: [0, 58.6, 0] }), k.cyl(5.2, 5.2, 2.9, '#fff6dc', { seg: 24, rough: 0.4, rot: [Math.PI / 2, 0, 0], at: [0, 58.6, 0] }));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = 4.4; for (const z of [1.5, -1.5]) pod.add(k.box(0.4, i % 3 ? 0.6 : 1.1, 0.2, '#4a3a2a', { rot: [0, 0, a], at: [-Math.sin(a) * r, 58.6 + Math.cos(a) * r, z] })); }
  const hands = [1, -1].map((sz) => { // (a face on each side of the clock)
    const hr = mov(k.grp({ at: [0, 58.6, sz * 1.55] }, k.box(0.7, 2.8, 0.3, '#2a1f1a', { at: [0, 1.2, 0] }))), mn = mov(k.grp({ at: [0, 58.6, sz * 1.7] }, k.box(0.5, 4.2, 0.3, '#e02a2a', { at: [0, 1.9, 0] }), k.ball(0.6, BRD, { seg: 6 })));
    pod.add(hr, mn); return { hr, mn, sz };
  });
  // two copper coil aerials with ball tips
  const coil = (name) => { const q = []; for (let i = 0; i <= 28; i++) { const a = (i / 28) * TAU * 3.5; q.push([Math.cos(a) * 1.5, 1.2 + (i / 28) * 6.6, Math.sin(a) * 1.5]); } return pipe(name, q, 0.32, '#e08a48', { n: 56, sides: 4, rough: 0.35, metal: 0.4 }); };
  const tips = [-1, 1].map((sx) => {
    const tip = k.ball(1.25, '#e08a48', { ...M(tipM), seg: 8, at: [0, 9.6, 0] });
    pod.add(k.grp({ at: [sx * 11.5, 46.2, -1], rot: [0, 0, -sx * 0.32] }, k.cyl(0.4, 0.5, 9.2, DK, { seg: 6, at: [0, 4.4, 0] }), k.cyl(1.9, 2.3, 1.2, DK, { seg: 8, at: [0, 0.4, 0] }), coil('tmcoil'), tip));
    return tip;
  });
  const sparks = [0, 1, 2, 3].map((i) => { const q = twinkle(1.6, '#ffffff', { glowColor: i % 2 ? '#ffe36a' : '#74e0ff', shadow: false }); q.userData.live = true; q.visible = false; pod.add(q); return q; });
  pack(still); pack(pod);
  const lamp = k.lamp('#5fc8ff', 0, 72, { at: [0, 24, 34] });
  root.add(still, pod, lamp);
  const cOff = new THREE.Color('#4a72bc'), cOn = new THREE.Color('#2f8cff'), wOff = new THREE.Color('#1a2a52'), wOn = new THREE.Color('#1f9fe0'), tOff = new THREE.Color('#e08a48'), tOn = new THREE.Color('#ffd23f');
  let on = 0, minute = 0.9, spin = 0, time = 0;
  const update = (s = {}, dt = 0) => {
    const t = s.t ?? (time += dt), want = clamp(s.on ?? 0, 0, 1);
    on = dt > 0 ? ease(on, want, 6, dt) : want;
    const hum = 0.85 + 0.15 * Math.sin(t * 19);
    zap.color.copy(cOff).lerp(cOn, on); zap.emissiveIntensity = (0.12 + on * 1.5 * hum) * 0.5;
    win.color.copy(wOff).lerp(wOn, on); win.emissiveIntensity = (0.1 + on * 1.3 * hum) * 0.5;
    tipM.color.copy(tOff).lerp(tOn, on); tipM.emissiveIntensity = on * (1.3 + 0.5 * Math.sin(t * 27)) * 0.5;
    scr.emissiveIntensity = (0.5 + on * 1.0 + 0.1 * Math.sin(t * 3)) * 0.5;
    minute += dt * (0.25 + on * 9); spin += dt * (0.4 + on * 5);
    hands.forEach(({ hr, mn, sz }) => { mn.rotation.z = -minute * sz; hr.rotation.z = (-minute / 12 - 1) * sz; });
    swirl.rotation.z = -spin; swirl.visible = on > 0.03; swirl.scale.set(on, on, 1);
    pod.position.x = Math.sin(t * 61) * 0.12 * on; pod.rotation.z = Math.sin(t * 47) * 0.004 * on; pod.position.y = Math.abs(Math.sin(t * 38)) * 0.1 * on;
    sparks.forEach((q, i) => {
      const show = on > 0.35 && Math.sin(t * (9 + i * 2.7) + i * 2) > 0.55 - on * 0.5; q.visible = show;
      if (show) { const sx = i % 2 ? 1 : -1, a = Math.floor(t * 11 + i * 3) * 2.4; q.position.set(sx * 14.6 + Math.cos(a) * 2.6, 56 + Math.sin(a * 1.3) * 2.4, -1 + Math.sin(a * 0.7) * 2.2); q.rotation.z = a; q.scale.setScalar(1.6 * (0.5 + 0.5 * on)); }
    });
    lamp.userData.lamp.strength = on * 0.9 * hum;
  };
  update({ t: 0, on: 0 }, 0);
  return { root, update, parts: { pod, swirl } };
}

export const MODELS = {};
for (const id of Object.keys(HERO)) MODELS['hero_' + id] = { size: [24, 30, 14], make: () => makeHero(id) };
for (const name of Object.keys(SHOTS)) MODELS['shot_' + name] = { size: [12, 12, 12], make: () => SHOTS[name]() };
MODELS.crowdhero = { size: [24, 30, 14], make: (kk, a) => makeCrowdHero(a) };
MODELS.reporter = { size: [24, 30, 14], make: () => makeReporter() };
MODELS.timemachine = { size: [56, 64, 56], make: () => makeTimeMachine() };
