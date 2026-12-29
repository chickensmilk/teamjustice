// The creatures of four of the six strange universes that the heroes cross inside their giant robot
// (the robot is 96 tall and 60 wide; everything here stands next to it):
//   the GIANT universe      ant, bee, snail, and the boss: a playful giant kitten
//   the OCEAN universe      crab, jelly, puffer, and the boss: the sea serpent ADMIRAL SOGGY
//   the DONUT universe      donutroll, sprinkler (+ shot_sprinkle), jellyblob, and the boss: THE GLAZE KING
//   the CLOCKWORK universe  cog, clockbat, windup, and the boss: TIME TERRY (+ shot_hand)
// Every creature FACES +z, stands on y = 0 and is driven by update(s, dt):
//   s.act   'idle' | 'walk' (s.vx: how fast) | 'fly' | 'attack' (it winds up while the act lasts; the strike plays when the act ends, or after 0.8 s) | 'hurt' | 'stun'
//           (+ each boss's own acts, listed above its model)
//   s.t     time in seconds      s.hit   any value: whenever it changes the creature flashes white for a moment
//   s.tint  a colour to wash it in (frozen blue...), or null
// FOES, at the bottom, has the game's numbers for each of them.
import { THREE, TAU, clamp, lerp, ease, rng, mat, grp, box, ball, cyl, cone, cap, torus, tube, lathe, slab, lamp } from '../sky3d/kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TOY = { rough: 0.5 }, SOFT = { rough: 0.85 }, SHINY = { rough: 0.22 }, BRASS = { rough: 0.34, metal: 0.55 };
const INK = '#2a2136';
const UP = new THREE.Vector3(0, 1, 0), XAXIS = new THREE.Vector3(1, 0, 0), ZAXIS = new THREE.Vector3(0, 0, 1);
const VA = new THREE.Vector3(), VB = new THREE.Vector3(), VC = new THREE.Vector3(), VD = new THREE.Vector3();
const WHITE = new THREE.Color(1, 1, 1), CA = new THREE.Color(), DUM = new THREE.Object3D();
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const pulse = (a, b, c, d, v) => sstep(a, b, v) * (1 - sstep(c, d, v));

// ---------------------------------------------------------------- joining, colouring, flashing
/**
 * Join every still mesh under `root` into ONE mesh per kind of surface: the colours go into the corners of the
 * triangles, so a part of many colours is drawn in one go. Parts that move by themselves stay out: fuse() them
 * first (a fused group is left alone afterwards) or mark them userData.live = true.
 * rough: a number puts every plain surface in one kind, with that roughness.
 * A mesh may carry userData.tone = (p, c) => { ... }: p is a corner in the mesh's own space, c its colour to change
 * (stripes, bellies, socks); userData.faces = true colours whole triangles (crisp edges).
 */
function fuse(root, rough) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), by = new Map(), gone = [];
  const walk = (o, top) => {
    if (!top && (o.userData.live || o.userData.lamp)) return;
    if (o.isMesh) {
      const m = o.material;
      if (o.isInstancedMesh || m.map || m.userData.keep) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'color') g.deleteAttribute(n);
      const P = g.attributes.position, n = P.count;
      if (!g.attributes.color) {
        const c = new Float32Array(n * 3), tone = o.userData.tone, faces = o.userData.faces;
        for (let i = 0; i < n; i++) {
          CA.copy(m.color);
          if (tone) {
            if (faces) { const j = i - (i % 3); VA.set((P.getX(j) + P.getX(j + 1) + P.getX(j + 2)) / 3, (P.getY(j) + P.getY(j + 1) + P.getY(j + 2)) / 3, (P.getZ(j) + P.getZ(j + 1) + P.getZ(j + 2)) / 3); } else VA.fromBufferAttribute(P, i);
            tone(VA, CA);
          }
          c[i * 3] = CA.r; c[i * 3 + 1] = CA.g; c[i * 3 + 2] = CA.b;
        }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      }
      g.applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld));
      const plain = m.metalness === 0 && m.emissive.getHex() === 0 && !m.transparent && !m.flatShading && m.side === THREE.FrontSide;
      const one = rough !== undefined && plain;
      const key = one ? 'plain' : [m.roughness, m.metalness, m.emissive.getHex(), m.emissiveIntensity, m.opacity, m.side, m.flatShading ? 1 : 0, o.castShadow ? 1 : 0].join('|');
      if (!by.has(key)) by.set(key, { m, plain, cast: one || o.castShadow, gs: [] });
      by.get(key).gs.push(g); gone.push(o);
    }
    for (const c of o.children) walk(c, false);
  };
  walk(root, true);
  for (const o of gone) if (o.parent) o.parent.remove(o);
  for (const { m, plain, cast, gs } of by.values()) {
    const g = mergeGeometries(gs); gs.forEach((q) => q.dispose());
    if (!g) continue;
    const nm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough !== undefined && plain ? rough : m.roughness, metalness: m.metalness, flatShading: m.flatShading, side: m.side });
    nm.emissive.copy(m.emissive); nm.emissiveIntensity = m.emissiveIntensity;
    if (m.transparent) { nm.transparent = true; nm.opacity = m.opacity; nm.depthWrite = m.depthWrite; }
    nm.userData.mine = true;
    const me = new THREE.Mesh(g, nm); me.castShadow = cast; me.receiveShadow = !m.transparent;
    root.add(me);
  }
  root.userData.live = true;
  return root;
}
/** A material that belongs to one creature and that its update() changes (a glow that flickers): fuse() leaves it alone. */
function glowm(color, glow, o = {}) { const m = mat(color, { rough: 0.35, ...o, glow, own: true }); m.userData.mine = true; m.userData.keep = true; return m; }
/**
 * Gives a finished creature materials of its own and returns paint(s, dt): it flashes white whenever s.hit changes
 * and washes the creature in s.tint.
 */
function skin(root) {
  const mats = [], seen = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    let m = o.material;
    if (!m.userData.mine) { let c = seen.get(m); if (!c) { c = m.clone(); c.userData = { ...m.userData, mine: true }; seen.set(m, c); } m = o.material = c; }
    if (mats.includes(m)) return;
    m.userData.c0 = m.color.clone(); m.userData.e0 = m.emissive.clone();
    if (m.emissive.getHex() === 0) m.emissiveIntensity = 0.42; // black: shows nothing until it flashes
    mats.push(m);
  });
  let last, fresh = true, fl = 0, tint = null, dirty = false;
  return (s, dt) => {
    if (fresh) { fresh = false; last = s.hit; } else if (s.hit !== last) { last = s.hit; fl = 1; }
    const tn = s.tint ?? null;
    if (fl <= 0 && tn === tint && !dirty) return;
    const a = Math.min(1, fl * 1.7);
    fl = Math.max(0, fl - dt / 0.17); tint = tn; dirty = a > 0;
    if (tn !== null) CA.set(tn);
    for (const m of mats) {
      m.color.copy(m.userData.c0); m.emissive.copy(m.userData.e0);
      if (tn !== null) { m.color.multiply(CA).lerp(CA, 0.3); m.emissive.multiply(CA); }
      if (a > 0) { m.emissive.lerp(WHITE, a); m.color.lerp(WHITE, a * 0.5); }
    }
  };
}
/** Keeps track of what a creature is doing: f.act, f.since (seconds since it began), f.prev (what it did before). */
function doing() {
  const f = { act: 'idle', since: 9, prev: 'idle' };
  return (s, dt) => { const a = s.act || 'idle'; if (a !== f.act) { f.prev = f.act; f.act = a; f.since = 0; } else f.since += dt; return f; };
}
/**
 * An attack, as the engine plays it: while s.act is 'attack' the creature winds up; the moment the act ends (the engine
 * lands the hit then) the strike plays by itself for half a second. If 'attack' is held longer than `auto` seconds the
 * strike comes anyway. Returns strike(d, dt) → [wind-up 0..1, strike 0..1].
 */
function striker(auto = 0.8) {
  let held = -1, rel = 9;
  return (d, dt) => {
    if (d.act === 'attack') {
      held = d.since; rel = 9;
      if (held < auto) return [sstep(0, 0.35, held), 0];
      const u = held - auto;
      return [1 - sstep(0, 0.1, u), sstep(0, 0.1, u) * (1 - 0.7 * sstep(0.3, 0.8, u))];
    }
    if (held >= 0) { rel = held < auto ? 0 : 9; held = -1; }
    if (rel < 0.6) { rel += dt; return [1 - sstep(0, 0.08, rel), sstep(0, 0.08, rel) * (1 - sstep(0.22, 0.5, rel))]; }
    return [0, 0];
  };
}
/** (for bosses' own acts) [wind-up 0..1, strike 0..1] for the time since the act began. The strike lands at `wind` seconds. */
function swing(t, wind = 0.4, len = 0.13, hold = 0.3) {
  if (t < wind) return [sstep(0, wind * 0.75, t), 0];
  return [1 - sstep(wind, wind + len, t), sstep(wind, wind + len, t) * (1 - (1 - hold) * sstep(wind + len + 0.18, wind + len + 0.75, t))];
}

// ---------------------------------------------------------------- faces
/**
 * Two eyes side by side, joined into one group (scale its y to blink). r: how big, dx: half the gap between them.
 * o.cross: how far the pupils lean towards each other (grumpy), o.ly: how far down they look, o.iris, o.tall, o.turn.
 */
function eyePair(r, dx, o = {}) {
  const g = grp(o), k = o.seg || 12;
  for (const sx of [-1, 1]) {
    const px = -sx * (o.cross ?? 0.25) * r * 0.42 + (o.lx ?? 0) * r * 0.42, py = (o.ly ?? -0.1) * r * 0.42;
    g.add(grp({ at: [sx * dx, 0, 0], rot: [0, sx * (o.turn ?? 0.25), 0] },
      ball(r, '#ffffff', { rough: 0.3, s: [1, o.tall ?? 1.15, 0.5], seg: k }),
      ball(r * (o.pupil ?? 0.58), o.iris || '#1b1b33', { rough: 0.3, s: [1, 1, 0.5], seg: 8, at: [px, py, r * 0.4] }),
      ball(r * 0.2, '#ffffff', { rough: 0.3, s: [1, 1, 0.5], seg: 6, at: [px - r * 0.2, py + r * 0.26, r * 0.66], shadow: false })));
  }
  return fuse(g, 0.3);
}
/** Eyes that blink now and then: returns blink(dt, shut, low). */
function blinker(g, low = 0.1) {
  let next = 1 + Math.random() * 3;
  return (dt, shut = false, open = 1) => {
    next -= dt;
    const sh = shut || next < 0.12;
    if (next <= 0) next = 2.2 + Math.random() * 3.5;
    g.scale.y = ease(g.scale.y, sh ? low : open, 30, dt);
  };
}
// cheap shapes for small things (the kit's rounded boxes and rings have many more triangles than a small thing needs)
const GEO = new Map();
const geo = (key, make) => { let g = GEO.get(key); if (!g) { g = make(); GEO.set(key, g); } return g; };
function part(g, color, o = {}) {
  const m = new THREE.Mesh(g, mat(color, o));
  m.castShadow = o.shadow !== false && (o.opacity ?? 1) > 0.6 && (o.glow ?? 0) < 1.5; m.receiveShadow = o.shadow !== false;
  if (o.at) m.position.set(o.at[0], o.at[1], o.at[2] || 0);
  if (o.rot) m.rotation.set(o.rot[0] || 0, o.rot[1] || 0, o.rot[2] || 0);
  if (o.s !== undefined) { if (typeof o.s === 'number') m.scale.setScalar(o.s); else m.scale.set(o.s[0], o.s[1], o.s[2] ?? 1); }
  return m;
}
/** A pill standing up (r thick, len between the round ends) with few triangles. o.seg: corners round it (default 6). */
const pill = (r, len, color, o = {}) => part(geo(`p${r}|${len}|${o.seg || 6}`, () => new THREE.CapsuleGeometry(r, len, 2, o.seg || 6)), color, o);
/** Part of a ring in the x-y plane with few triangles (smiles, frowns, hoops). o.arc in radians, o.seg, o.round. */
const arc = (R, r, color, o = {}) => part(geo(`a${R}|${r}|${o.arc || TAU}|${o.seg || 10}|${o.round || 5}`, () => new THREE.TorusGeometry(R, r, o.round || 5, o.seg || 10, o.arc || TAU)), color, o);
/** A box with softened edges and few triangles. */
function rbox(w, h, d, color, o = {}) {
  const r = Math.min(o.r ?? 1, w / 2, h / 2, d / 2);
  return part(geo(`r${w}|${h}|${d}|${r}`, () => new RoundedBoxGeometry(w, h, d, 1, r)), color, o);
}
/** A heavy slanting brow. */
const brow = (w, h, d, color, at, rot) => pill(Math.min(h, d) / 2, Math.max(0.1, w - Math.min(h, d)), color, { ...TOY, at, rot: [rot[0], rot[1], (rot[2] || 0) + Math.PI / 2], s: [h / Math.min(h, d), 1, d / Math.min(h, d)] });
/** A cone from the middle of its base p0 to its tip p1. */
function spike(p0, p1, r, color, o = {}) {
  const a = new THREE.Vector3(p0[0], p0[1], p0[2] || 0), b = new THREE.Vector3(p1[0], p1[1], p1[2] || 0), len = a.distanceTo(b);
  const m = part(geo(`k${r}|${len.toFixed(3)}|${o.seg || 8}`, () => new THREE.ConeGeometry(r, len, o.seg || 8)), color, o);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, b.sub(a).normalize());
  return m;
}
/** A straight rod from one point to another. */
function rod(p0, p1, r, color, o = {}) {
  const a = VA.set(p0[0], p0[1], p0[2] || 0).clone(), b = VB.set(p1[0], p1[1], p1[2] || 0).clone(), len = a.distanceTo(b);
  const m = o.round ? pill(r, len, color, { seg: 8, ...o }) : cyl(o.r1 ?? r, r, len, color, { seg: 8, ...o });
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, b.sub(a).normalize());
  return m;
}
function starPts(n, ro, ri, rot = Math.PI / 2) {
  const p = [];
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, a = rot + (i * Math.PI) / n; p.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return p;
}
/** The stars that go round a dizzy head: a ring of `n` little stars, radius R. Turn it in update(). */
function dizzyStars(R, size, n = 3, color = '#ffe14d') {
  const g = grp();
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.add(slab(starPts(5, size, size * 0.48), size * 0.5, color, { rough: 0.35, glow: 0.7, bevel: size * 0.1, at: [Math.sin(a) * R, 0, Math.cos(a) * R], rot: [0, a, 0], shadow: false })); }
  return fuse(g);
}

// ---------------------------------------------------------------- many of the same part, drawn in one go
function many(geo, material, n) {
  const m = new THREE.InstancedMesh(geo, material, n);
  m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.userData.live = true;
  for (let i = 0; i < n; i++) { DUM.position.set(0, 0, 0); DUM.quaternion.identity(); DUM.scale.setScalar(0.001); DUM.updateMatrix(); m.setMatrixAt(i, DUM.matrix); }
  return m;
}
/** Pills for legs and feelers: a pill of radius 1 whose straight part is L0 long. Put one between two points with seg(). */
function pills(n, color, o = {}, L0 = 5) {
  const m = many(new THREE.CapsuleGeometry(1, L0, o.capSeg || 2, o.seg || 6), mat(color, { ...o, own: true }), n);
  m.material.userData.mine = true; m.userData.L0 = L0;
  return m;
}
function seg(im, i, ax, ay, az, bx, by, bz, r) {
  VA.set(bx - ax, by - ay, bz - az);
  const len = VA.length() || 0.001;
  DUM.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  DUM.quaternion.setFromUnitVectors(UP, VA.divideScalar(len));
  DUM.scale.set(r, len / im.userData.L0, r);
  DUM.updateMatrix(); im.setMatrixAt(i, DUM.matrix);
}
/** Put copy i of a `many` at a place, turned and scaled. */
function put(im, i, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  DUM.position.set(x, y, z); DUM.rotation.set(rx, ry, rz); DUM.scale.set(sx, sy, sz);
  DUM.updateMatrix(); im.setMatrixAt(i, DUM.matrix);
}
const moved = (im) => { im.instanceMatrix.needsUpdate = true; };
/**
 * For a round thing that spins: says its bounds are the square that fits inside its circle, so that the box drawn
 * round it while it turns is never bigger than the thing itself. axis: the axis it spins about ('y' or 'z').
 */
function roundBounds(g, axis = 'z') {
  g.computeBoundingBox();
  const b = g.boundingBox, k = Math.SQRT1_2;
  if (axis === 'z') { b.min.x *= k; b.max.x *= k; b.min.y *= k; b.max.y *= k; } else { b.min.x *= k; b.max.x *= k; b.min.z *= k; b.max.z *= k; }
  return g;
}
/** The first joined mesh of a fused group (to change its glow in update()). */
const meshOf = (g) => g.children.find((c) => c.isMesh);
/** A jagged line of thin rods through points (a crackle of lightning). */
const zigzag = (pts, r, color, o = {}) => pts.slice(1).map((p, i) => rod(pts[i], p, r, color, { seg: 4, ...o }));
/** The joined shape of a group of kit parts, with its colours, to draw many times (see many()). */
function shapeOf(g, rough = 0.5) {
  fuse(g, rough);
  const me = g.children.find((c) => c.isMesh);
  return { geo: me.geometry, mat: me.material };
}

// ---------------------------------------------------------------- bendy tubes (tails, necks, legs), bent anew every frame
/** A smooth curve through points [[x, y, z], ...]: where it is at u (0..1), into `out` (an array of 3). */
function crom(pts, u, out) {
  const n = pts.length - 1, x = clamp(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i, t2 = t * t, t3 = t2 * t;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  for (let k = 0; k < 3; k++) out[k] = 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3);
  return out;
}
/**
 * A tube of n rings with m corners each. o.color(u, a, c): the colour at u along it (0..1) and angle a round it
 * (0 is its front, the side that faces +z when the tube stands up), written into c.
 * bend(pts, radius, ref, carried): lay it along the curve through pts; radius(u) how thick; ref: a direction that the
 * tube never runs along (it keeps the tube from twisting; default x: for things that bend in the y-z plane);
 * carried = true: ref is only where the first ring starts from (for tubes that may run any way: tails).
 */
function flexTube(n, m, o = {}) {
  const N = (n + 1) * m, pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 3), idx = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m), c = a + m, d = b + m; idx.push(a, b, c, b, d, c); }
  const base = new THREE.Color(o.base || '#ffffff');
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) {
    CA.copy(base);
    if (o.color) o.color(i / n, (j / m) * TAU, CA);
    col.set([CA.r, CA.g, CA.b], (i * m + j) * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? 0.5, metalness: o.metal ?? 0 });
  if (o.glow) { material.emissive = new THREE.Color(o.glowColor || '#ffffff'); material.emissiveIntensity = o.glow * 0.5; }
  if ((o.opacity ?? 1) < 1) { material.transparent = true; material.opacity = o.opacity; material.depthWrite = o.opacity > 0.75; }
  material.userData.mine = true; material.userData.keep = true;
  const mesh = new THREE.Mesh(g, material);
  mesh.castShadow = o.shadow !== false && (o.opacity ?? 1) > 0.6; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData.live = true;
  const P = new Float32Array((n + 1) * 3), F = new Float32Array((n + 1) * 9), q = [0, 0, 0], sn = [], cs = [];
  for (let j = 0; j < m; j++) { sn.push(Math.sin((j / m) * TAU)); cs.push(Math.cos((j / m) * TAU)); }
  const carry = new THREE.Vector3();
  function bend(pts, radius, ref = XAXIS, carried = false) {
    for (let i = 0; i <= n; i++) { crom(pts, i / n, q); P[i * 3] = q[0]; P[i * 3 + 1] = q[1]; P[i * 3 + 2] = q[2]; }
    let k = 0;
    carry.copy(ref);
    for (let i = 0; i <= n; i++) {
      const a = Math.max(0, i - 1) * 3, b = Math.min(n, i + 1) * 3;
      VA.set(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]).normalize(); // along
      VB.copy(carry).addScaledVector(VA, -carry.dot(VA)).normalize(); // sideways
      if (carried) carry.copy(VB); // (the sideways direction is handed on from ring to ring: the tube may run any way)
      VC.crossVectors(VB, VA); // front
      F.set([VA.x, VA.y, VA.z, VB.x, VB.y, VB.z, VC.x, VC.y, VC.z], i * 9);
      const r = typeof radius === 'number' ? radius : radius(i / n), x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      for (let j = 0; j < m; j++) {
        const nx = sn[j] * VB.x + cs[j] * VC.x, ny = sn[j] * VB.y + cs[j] * VC.y, nz = sn[j] * VB.z + cs[j] * VC.z;
        pos[k] = x + nx * r; pos[k + 1] = y + ny * r; pos[k + 2] = z + nz * r;
        nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz; k += 3;
      }
    }
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
  }
  /** Ring i after bend(): where it is (into VD), which way the tube runs (VA), its side (VB) and its front (VC). */
  const ring = (i) => { VD.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); VA.fromArray(F, i * 9); VB.fromArray(F, i * 9 + 3); VC.fromArray(F, i * 9 + 6); };
  return { mesh, bend, ring, n };
}

// ================================================================ THE GIANT UNIVERSE
// ---------------------------------------------------------------- the ant: a garden ant as big as the robot's leg
function ant() {
  const RED = '#b5371f', DARK = '#6e1f14', LEG = '#4a1710';
  const root = grp(), all = grp(), body = grp(), head = grp({ at: [0, 19.5, 18] }), hs = grp();
  root.add(all); all.add(body, head); head.add(hs);
  const PZ = -22; // (it rears up about its hind feet)
  // three glossy lumps: a big striped behind, a small middle, and the head
  const gaster = ball(1, RED, { ...SHINY, seg: 16, s: [9.6, 14, 9.2], at: [0, 16, -20], rot: [Math.PI / 2 - 0.14, 0, 0] });
  gaster.userData.faces = true;
  gaster.userData.tone = (p, c) => { if ((p.y < -0.12 && p.y > -0.42) || p.y < -0.68) c.set(DARK); };
  body.add(gaster, ball(3.2, DARK, { ...SHINY, seg: 8, at: [0, 14.5, -5.5] }), ball(1, RED, { ...SHINY, seg: 12, s: [6.4, 6.6, 9.4], at: [0, 16, 3] }));
  fuse(body);
  hs.add(ball(1, RED, { ...SHINY, seg: 16, s: [10.4, 9.2, 9.6] }));
  for (const sx of [-1, 1]) hs.add(brow(6.6, 1.9, 2.2, LEG, [sx * 4.7, 5.6, 8], [-0.5, sx * 0.3, sx * 0.5]));
  hs.add(arc(2.6, 0.55, LEG, { arc: 1.9, rot: [0.45, 0, Math.PI / 2 - 0.95], at: [0, -5.6, 8] }));
  fuse(hs, 0.22);
  const eyes = eyePair(3.7, 4.7, { at: [0, 1.6, 8.25], turn: 0.34, ly: -0.2 });
  head.add(eyes);
  // the jaws: two curved pincers that open and snap (the whole pair is stretched sideways to open)
  const jaws = grp({ at: [0, -5.4, 7.2] });
  for (const sx of [-1, 1]) jaws.add(spike([sx * 4.6, 0.4, 0.5], [sx * 3.4, -1.6, 5.2], 1.8, '#ffe9c2', TOY), spike([sx * 3.5, -1.5, 4.6], [sx * 1.1, -2.2, 7.6], 1.25, '#ffe9c2', TOY));
  head.add(fuse(jaws));
  const feel = pills(4, LEG, SHINY, 6), legs = pills(12, LEG, SHINY, 5);
  head.add(feel); all.add(legs);
  // legs: hips under the middle lump, feet on the ground; [side, hip z, foot x, foot z, which three it walks with]
  const LEGS = [];
  for (const sx of [-1, 1]) [[9, 15.5, 17, 0], [3.5, 18.5, 2.5, 1], [-1.5, 16.5, -15, 0]].forEach(([hz, fx, fz, tri]) => LEGS.push({ sx, hz, fx, fz, ph: (tri + (sx > 0 ? 1 : 0)) % 2 ? Math.PI : 0 }));

  const blink = blinker(eyes), paint = skin(root), track = doing(), strike = striker();
  const f = { seed: Math.random() * 20, ph: Math.random() * 6, go: 0, st: 0, hurt: 0 };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, d = track(s, dt), v = Math.abs(s.vx || 0), walking = d.act === 'walk' && v > 4;
    f.go = ease(f.go, walking ? 1 : 0, 10, dt); f.ph += (4 + v * 0.11) * dt * f.go;
    f.st = ease(f.st, d.act === 'stun' ? 1 : 0, 8, dt); f.hurt = ease(f.hurt, d.act === 'hurt' ? 1 : 0, 16, dt);
    const [w, k] = strike(d, dt), calm = 1 - f.st;
    // the body: it bustles along, rears up to bite, sags when it is dizzy
    const bob = Math.sin(f.ph * 2) * 0.5 * f.go + Math.sin(t * 2.1) * 0.25 * (1 - f.go);
    const tip = -w * 0.36 + k * 0.16 + f.hurt * 0.1;
    all.position.set(Math.sin(t * 3.3) * 1.2 * f.st, bob - f.st * 3.2 - f.hurt * 2 + Math.sin(tip) * PZ, -w * 3 + k * 7 - f.hurt * 3 + (1 - Math.cos(tip)) * PZ);
    all.rotation.set(tip, Math.sin(f.ph) * 0.06 * f.go, Math.sin(t * 3.3 + 1) * 0.12 * f.st);
    all.scale.set(1 + f.hurt * 0.08, 1 - f.hurt * 0.12, 1);
    head.position.set(0, 19.5 + Math.sin(f.ph * 2 + 1) * 0.4 * f.go - f.st * 1.5, 18);
    head.rotation.set(0.1 - w * 0.25 + k * 0.3 + f.st * 0.3 + Math.sin(t * 1.3) * 0.04, Math.sin(t * 0.7) * 0.16 * calm * (1 - f.go * 0.6), Math.sin(t * 0.9 + 2) * 0.06 + Math.sin(t * 3.3) * 0.2 * f.st);
    jaws.scale.x = 1 + w * 0.75 - k * 0.3 + Math.max(0, Math.sin(t * 2.6)) * 0.12 * calm;
    // feelers: an elbow, then a whip that twitches
    for (let i = 0; i < 2; i++) {
      const sx = i ? 1 : -1, tw = Math.sin(t * 9 + i * 2.3) * Math.sin(t * 1.7 + i) * calm, dr = f.st + f.hurt;
      const ex = sx * (7.6 + tw * 0.8), ey = 14.2 - dr * 4 + w * 1.5, ez = 4.5 - dr * 5 - w * 3;
      seg(feel, i * 2, sx * 4.2, 7.2, 4.2, ex, ey, ez, 0.85);
      seg(feel, i * 2 + 1, ex, ey, ez, sx * (9.6 + tw * 2.2), 12 - dr * 9 + tw * 2.4 - k * 3, 14.5 - dr * 4 + k * 3, 0.7);
    }
    moved(feel);
    // legs: three and three; the front pair lifts when it rears up, they all splay when it is dizzy
    LEGS.forEach((L, i) => {
      const ph = f.ph + L.ph, lift = Math.max(0, Math.sin(ph)) * 4.2 * f.go, st = -Math.cos(ph) * 5 * f.go, front = L.hz > 6 ? 1 : 0;
      const hx = L.sx * 4.4, hy = 12.5 + all.position.y - tip * (L.hz - PZ) * 0.9, hz = L.hz + all.position.z;
      const fx = L.sx * (L.fx + f.st * 3 + f.hurt * 2), fy = 1.4 + lift + front * (w * 13 - k * 2), fz = L.fz + st + front * (w * 3 + k * 5);
      const kx = (hx + fx) / 2 + L.sx * 3.5, ky = Math.max(hy, fy) + 5.5 - f.st * 3, kz = (hz + fz) / 2;
      seg(legs, i * 2, hx, hy, hz, kx, ky, kz, 1.75); seg(legs, i * 2 + 1, kx, ky, kz, fx, fy, fz, 1.45);
    });
    moved(legs);
    blink(dt, f.hurt > 0.4, 1 - f.st * 0.55);
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the bee: a fat fuzzy bumblebee that flies and bumps
function bee() {
  const YEL = '#ffc21f', BLK = '#33261f', CREAM = '#fff3d6';
  const root = grp(), all = grp({ at: [0, 22, 0] }), body = grp();
  root.add(all); all.add(body);
  const tum = ball(1, YEL, { ...SOFT, seg: 18, s: [17, 22.5, 16], at: [0, 0, -6], rot: [Math.PI / 2, 0, 0] });
  tum.userData.faces = true;
  tum.userData.tone = (p, c) => { if ((p.y < 0.5 && p.y > 0.02) || (p.y < -0.42 && p.y > -0.8)) c.set(BLK); else if (p.y <= -0.8) c.set(CREAM); };
  body.add(tum, ball(1, YEL, { ...SOFT, seg: 16, s: [11.6, 11.2, 11.4], at: [0, 1.5, 16.5] }));
  for (let i = 0; i < 6; i++) { const a = -0.55 + (i / 5) * (Math.PI + 1.1); body.add(ball(4.3, CREAM, { ...SOFT, seg: 8, at: [Math.cos(a) * 11.5, 1.5 + Math.sin(a) * 11, 8.5] })); } // a fluffy collar
  body.add(spike([0, -1.5, -27], [0, -2.5, -33.5], 2.6, BLK, SOFT));
  for (const sx of [-1, 1]) {
    body.add(brow(7, 2, 2.3, BLK, [sx * 5, 8.4, 25.6], [-0.5, sx * 0.3, sx * 0.42]));
    body.add(ball(2.3, '#ff8fa6', { ...SOFT, seg: 6, s: [1, 0.62, 0.3], at: [sx * 7.6, -1.6, 25.3], rot: [0, sx * 0.6, 0] }));
    body.add(rod([sx * 3.4, 11, 20], [sx * 6.5, 18.5, 24.5], 0.8, BLK, { ...SOFT, round: true, seg: 5 }), ball(1.9, BLK, { ...SOFT, seg: 6, at: [sx * 6.8, 19.3, 25] }));
    for (const [z, x] of [[7, 6.5], [-1, 8], [-9, 7]]) body.add(rod([sx * x, -13.5, z], [sx * (x + 1.5), -19.5, z + 1.5], 1.35, BLK, { ...SOFT, round: true, seg: 5 }));
  }
  body.add(arc(2.5, 0.55, BLK, { arc: 1.9, seg: 8, rot: [0.3, 0, Math.PI / 2 - 0.95], at: [0, -4.6, 27.2] }));
  fuse(body, 0.85);
  const eyes = eyePair(4.3, 5, { at: [0, 3.6, 26.3], turn: 0.36, ly: -0.15 });
  all.add(eyes);
  // two see-through wings that whirr
  const wg = new THREE.SphereGeometry(1, 10, 6); wg.scale(9, 0.45, 6); wg.translate(8.4, 0, 0);
  const wings = many(wg, mat('#eef9ff', { rough: 0.15, opacity: 0.74, own: true }), 2);
  wings.material.userData.mine = true; wings.castShadow = false;
  all.add(wings);

  const blink = blinker(eyes), paint = skin(root), track = doing(), strike = striker();
  const f = { seed: Math.random() * 20, st: 0, hurt: 0, flap: Math.random() * 6 };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, d = track(s, dt), v = Math.abs(s.vx || 0);
    f.st = ease(f.st, d.act === 'stun' ? 1 : 0, 7, dt); f.hurt = ease(f.hurt, d.act === 'hurt' ? 1 : 0, 16, dt);
    const [w, k] = strike(d, dt), calm = 1 - f.st;
    f.flap += dt * (46 - f.st * 34);
    const fl = Math.sin(f.flap);
    // it hovers and bobs; to bump, it pulls back and up, then shoots forward head first; dizzy, it sits down and sways
    all.position.set(Math.sin(t * 1.3) * 1.5 * calm + Math.sin(t * 3) * 1.5 * f.st, 22 + (Math.sin(t * 3.1) * 1.6 - fl * 0.3) * calm - f.st * 4.5 + w * 3 - k * 2, -w * 7 + k * 10 - f.hurt * 4);
    all.rotation.set(0.1 + clamp(v / 400, 0, 0.3) - w * 0.42 + k * 0.5 + f.st * 0.2 - f.hurt * 0.35, Math.sin(t * 0.8) * 0.12 * calm, Math.sin(t * 2.3) * 0.07 + Math.sin(t * 3) * 0.2 * f.st + Math.sin(t * 38) * 0.12 * f.hurt);
    all.scale.set(1 + k * 0.1 + f.hurt * 0.08, 1 + k * 0.1 - f.hurt * 0.1, 1 - k * 0.16);
    for (let i = 0; i < 2; i++) put(wings, i, (i ? 1 : -1) * 5, 11.6, -4, 0.25, i ? -0.35 : Math.PI + 0.35, 0.26 + fl * 0.42 * (1 - f.st * 0.6) - f.st * 0.6 + w * 0.2);
    moved(wings);
    blink(dt, f.hurt > 0.4, 1 - f.st * 0.55);
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the snail: slow; it hides in its shell when it is hit
function snail() {
  const SHELL = '#b8478f', SHELL_D = '#93336f', SWIRL = '#ffd9a0', SKIN = '#f3c79b', LID = '#eab88a';
  const root = grp(), shellG = grp({ at: [0, 27, -7], s: [1.45, 1, 1] }), soft = grp({ at: [0, 7, -2] }), foot = grp(), neck = grp({ at: [0, -1, 18] });
  root.add(soft, shellG); soft.add(foot, neck);
  // the shell: one fat tube coiled up like a cinnamon roll, with a cream line that draws the spiral on both sides
  const TURNS = 2.15, sp = [];
  for (let i = 0; i <= 26; i++) { const q = i / 26, a = -1.05 - (1 - q) * TURNS * TAU, R = 0.6 + 9.9 * Math.pow(q, 1.15); sp.push([0, Math.sin(a) * R, Math.cos(a) * R]); }
  const shell = flexTube(40, 12, { rough: 0.3, color: (u, a, c) => { const side = Math.abs(Math.sin(a)); c.set(side > 0.9 ? SWIRL : (u * 13) % 1 < 0.3 ? SHELL_D : SHELL); } });
  shell.bend(sp, (u) => (2 + 6.8 * Math.pow(u, 0.9)) * Math.sqrt(clamp(u * 40, 0, 1) * clamp((1 - u) * 25, 0, 1)));
  shellG.add(shell.mesh);
  // the soft part: a long foot, a neck and a head, and two eyes on stalks
  foot.add(ball(1, SKIN, { ...TOY, seg: 14, s: [11, 5.8, 29], at: [0, -1.4, 0] }));
  fuse(foot);
  neck.add(rod([0, 0, 0], [0, 12.5, 7.5], 6.6, SKIN, { ...TOY, round: true }), ball(1, SKIN, { ...TOY, seg: 14, s: [8.8, 8.2, 9], at: [0, 14.6, 9.6] }));
  neck.add(arc(2.4, 0.6, '#8a4a3a', { arc: 1.9, seg: 8, rot: [0.35, 0, Math.PI / 2 - 0.95], at: [0, 9.3, 17.6] }));
  for (const sx of [-1, 1]) neck.add(ball(2.2, '#ff8fa6', { ...SOFT, seg: 6, s: [1, 0.62, 0.3], at: [sx * 5.6, 12.3, 16.3], rot: [0, sx * 0.6, 0] }));
  fuse(neck, 0.5);
  const stalks = [-1, 1].map((sx) => {
    const g = grp({ at: [sx * 3.8, 20.5, 10.5] });
    g.add(rod([0, 0, 0], [sx * 3.6, 12.5, 1.5], 1.8, SKIN, { ...TOY, round: true, seg: 6 }));
    const e = grp({ at: [sx * 4, 15.5, 2.4], rot: [0, sx * 0.12, 0] },
      ball(5.2, '#ffffff', { rough: 0.3, seg: 12 }), ball(3, '#1b1b33', { rough: 0.3, seg: 8, s: [1, 1, 0.5], at: [-sx * 0.9, -0.6, 4.3] }),
      ball(1.1, '#ffffff', { rough: 0.3, seg: 6, s: [1, 1, 0.5], at: [-sx * 0.9 - 1.1, 0.8, 5.2] }),
      part(geo('snaillid', () => new THREE.SphereGeometry(5.55, 12, 5, 0, TAU, 0, 1.2)), LID, { ...TOY, rot: [0.5, 0, -sx * 0.42] })); // a heavy lid: it looks cross
    g.add(e); neck.add(fuse(g, 0.4)); return g;
  });

  const paint = skin(root), track = doing(), strike = striker();
  const f = { seed: Math.random() * 20, ph: Math.random() * 6, go: 0, in: 0, eyeIn: 0 };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, d = track(s, dt), v = Math.abs(s.vx || 0), hide = d.act === 'stun' || (d.act === 'hurt' && d.since < 0.5);
    f.go = ease(f.go, d.act === 'walk' && v > 0.5 ? 1 : 0, 6, dt); f.ph += (1.6 + v * 0.1) * dt * f.go;
    f.in = ease(f.in, hide ? 1 : 0, hide ? 14 : 5, dt); f.eyeIn = ease(f.eyeIn, hide ? 1 : 0, hide ? 30 : 3.5, dt); // in fast; out slowly, the eyes last
    const [w, k] = strike(d, dt), out = 1 - f.in, rip = Math.sin(f.ph), br = Math.sin(t * 1.6);
    // the soft part shrinks into the mouth of the shell
    soft.scale.setScalar(Math.max(0.02, out)); soft.position.set(0, 7 * out + 6 * f.in, -2 - 4 * f.in); soft.visible = out > 0.04;
    foot.scale.set(1 - rip * 0.03 * f.go, 1 + br * 0.02, 1 + rip * 0.07 * f.go); foot.position.z = rip * 1.6 * f.go;
    neck.position.z = 18 + rip * 3 * f.go - w * 5 + k * 9;
    neck.rotation.set(Math.sin(t * 0.9) * 0.05 - w * 0.5 + k * 0.55 + rip * 0.05 * f.go, Math.sin(t * 0.6) * 0.14 * (1 - w), 0);
    neck.scale.setScalar(1 + br * 0.012);
    stalks.forEach((g, i) => {
      const sx = i ? 1 : -1;
      g.rotation.set(Math.sin(t * 1.3 + i * 1.7) * 0.12 - w * 0.5 + k * 0.9 + rip * 0.1 * f.go, 0, sx * Math.sin(t * 1.1 + i * 2.2) * 0.1 + sx * 0.08);
      g.scale.setScalar(Math.max(0.05, 1 - f.eyeIn * 0.9));
    });
    // the shell rides on its back; with the snail inside, it sits down on the ground and rocks
    const rock = Math.sin(t * 5.5) * Math.exp(-Math.min(d.since, 3) * 1.4) * f.in;
    shellG.position.set(0, 27 - f.in * 7.6 + br * 0.3 * out + Math.abs(rip) * 0.5 * f.go, -7 - rip * 1.2 * f.go + f.in * 3);
    shellG.rotation.set(-0.06 + rip * 0.05 * f.go + rock * 0.22 - f.in * 0.25 - w * 0.08 + k * 0.1, 0, rock * 0.1);
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the boss: a giant playful kitten who thinks the robot is a toy
// acts: 'idle' (sits), 'walk' (pads along on four legs), 'pounce' (crouches and wiggles for 0.9 s, leaps, lands:
// s.leap = 0 | 1 says by hand whether she is in the air), 'bat' or 'attack' (lifts a paw for 0.5 s, then swipes it across
// the ground in front of her), 'yarn' (sits up and plays with a ball of yarn, happy; s.yarn = false: without the ball),
// 'hurt', 'stun', 'defeated' (settles down and falls asleep, purring).
const KIT = { GINGER: '#f59a3a', STRIPE: '#d8701d', CREAM: '#fff5e2', PINK: '#ff9db2', NOSE: '#ff7790', BROWN: '#6a3413', GREEN: '#7fdc5a' };
// A pose: hip [x, y, z, pitch], chest [x, y, z, pitch], head [x, y, z, nod, turn, tilt], the four paws [x, y, z, pitch]
// (front left, front right, hind left, hind right; left is -x), four points of the tail after its root, [ears back, pupils].
// pitch 0: the spine stands up (she sits); 1.57: it lies along z (she stands).
const kp = (hip, chest, head, fl, fr, hl, hr, tail, misc) => [...hip, ...chest, ...head, ...fl, ...fr, ...hl, ...hr, ...tail.flat(), ...misc];
const KP = {
  sit: kp([0, 64, -48, 0], [0, 136, 6, 0.2], [0, 206, 34, 0, 0, 0], [-34, 0, 70, 0], [34, 0, 70, 0], [-76, 0, 30, 0], [76, 0, 30, 0], [[46, 14, -146], [104, 14, -112], [116, 15, -36], [102, 24, 34]], [0, 1]),
  stand: kp([0, 120, -70, 1.45], [0, 114, 46, 1.52], [0, 178, 116, 0.05, 0, 0], [-38, 0, 54, 0], [38, 0, 54, 0], [-48, 0, -76, 0], [48, 0, -76, 0], [[0, 212, -150], [4, 262, -136], [12, 292, -104], [22, 296, -70]], [0, 1]),
  crouch: kp([0, 132, -60, 1.12], [0, 72, 50, 1.78], [0, 98, 126, 0.1, 0, 0], [-48, 0, 116, 0], [48, 0, 116, 0], [-58, 0, -66, 0], [58, 0, -66, 0], [[0, 226, -128], [0, 270, -96], [0, 290, -54], [0, 284, -16]], [-0.3, 1.5]),
  leap: kp([0, 140, -72, 1.5], [0, 164, 52, 1.28], [0, 208, 132, -0.15, 0, 0], [-42, 156, 178, -1.1], [42, 150, 184, -1.1], [-46, 78, -168, 0.9], [46, 72, -160, 0.9], [[0, 172, -168], [0, 180, -212], [0, 192, -250], [0, 206, -280]], [0.4, 1.5]),
  land: kp([0, 110, -64, 1.3], [0, 70, 50, 1.74], [0, 104, 122, 0.25, 0, 0], [-44, 0, 128, 0], [44, 0, 128, 0], [-58, 0, -62, 0], [58, 0, -62, 0], [[0, 190, -150], [0, 240, -150], [0, 280, -120], [0, 296, -86]], [0, 1.4]),
  bat: kp([0, 64, -48, 0.06], [0, 128, 16, 0.42], [0, 192, 54, 0.3, 0, 0], [-36, 0, 72, 0], [34, 0, 70, 0], [-76, 0, 30, 0], [76, 0, 30, 0], [[-40, 40, -150], [-70, 100, -150], [-50, 160, -140], [-14, 196, -120]], [0, 1.3]),
  yarn: kp([0, 64, -48, -0.04], [0, 138, 2, 0.06], [0, 208, 30, 0.2, 0, 0.16], [-36, 104, 84, -1.3], [36, 104, 84, -1.3], [-76, 0, 34, 0], [76, 0, 34, 0], [[34, 64, -146], [58, 132, -146], [44, 192, -126], [14, 222, -100]], [0, 1.45]),
  hurt: kp([0, 64, -50, -0.1], [0, 136, -8, -0.12], [0, 204, 6, -0.32, 0, 0.1], [-44, 44, 62, -0.7], [44, 36, 66, -0.7], [-76, 0, 30, 0], [76, 0, 30, 0], [[10, 80, -140], [16, 150, -136], [14, 214, -122], [8, 262, -104]], [1, 0.6]),
  sleep: kp([0, 62, -52, 1.5], [10, 58, 34, 1.56], [24, 82, 96, 0.02, -0.16, 0.24], [-12, 0, 132, 0], [44, 0, 138, 0], [-72, 0, -34, 0], [72, 0, -30, 0], [[84, 15, -146], [128, 15, -64], [126, 15, 38], [86, 17, 112]], [0.25, 1]),
};
function kitten() {
  const { GINGER, STRIPE, CREAM, PINK, NOSE, BROWN, GREEN } = KIT;
  const root = grp(), all = grp(), hip = grp(), chest = grp(), mid = grp(), head = grp(), hs = grp();
  root.add(all); all.add(hip, mid, chest, head); head.add(hs);
  const cS = new THREE.Color(STRIPE), cC = new THREE.Color(CREAM);
  // fur: tabby stripes across the back, a cream belly and bib (p is a point of a ball of radius 1; +y towards the head, +z the belly)
  const fur = (bib) => (p, c) => {
    const back = sstep(0.25, -0.2, p.z), st = sstep(0.15, 0.6, Math.sin(p.y * 8.5 + 0.8 + Math.abs(p.x) * 1.4)) * back;
    c.lerp(cS, st * 0.95);
    c.lerp(cC, sstep(0.42, 0.72, p.z) * sstep(0.95, 0.55, Math.abs(p.x)) * bib);
  };
  const lump = (rx, ry, rz, bib, seg = 24) => { const b = ball(1, GINGER, { ...SOFT, seg, s: [rx, ry, rz] }); b.userData.tone = fur(bib); return b; };
  hip.add(lump(88, 68, 84, 1));
  for (const sx of [-1, 1]) { const h = ball(1, GINGER, { ...SOFT, seg: 16, s: [40, 54, 58], at: [sx * 60, -6, 12] }); h.userData.tone = fur(0); hip.add(h); }
  chest.add(lump(60, 78, 56, 1));
  mid.add(lump(72, 1, 68, 0.6, 20));
  fuse(hip); fuse(chest); fuse(mid);

  // the head
  const SK = [86, 72, 74], skz = (x, y) => SK[2] * Math.sqrt(Math.max(0.02, 1 - (x / SK[0]) ** 2 - (y / SK[1]) ** 2));
  const skull = ball(1, GINGER, { ...SOFT, seg: 28, s: SK });
  skull.userData.tone = (p, c) => { c.lerp(cS, sstep(0.2, 0.65, Math.sin(p.y * 7.5 + 1.2 + Math.abs(p.x) * 1.5)) * sstep(-0.2, -0.55, p.z) * 0.95); };
  hs.add(skull);
  // (the M on her forehead, and stripes on her cheeks)
  for (const [x, y, len, rz] of [[0, 54, 26, 0], [-21, 49, 22, 0.2], [21, 49, 22, -0.2]]) hs.add(pill(4.6, len, STRIPE, { ...SOFT, seg: 8, s: [1.4, 1, 0.6], at: [x, y, skz(x, y) - 1.5], rot: [-0.95, 0, rz] }));
  for (const sx of [-1, 1]) for (const [y, len] of [[8, 20], [-8, 16]]) hs.add(pill(4, len, STRIPE, { ...SOFT, seg: 8, s: [1, 1, 0.6], at: [sx * 76, y, skz(76, y) - 0.5], rot: [0, sx * 1.05, Math.PI / 2 + sx * 0.25 * Math.sign(y)] }));
  for (const sx of [-1, 1]) {
    hs.add(ball(1, CREAM, { ...SOFT, seg: 16, s: [24, 18.5, 16], at: [sx * 15.5, -23, 60] })); // muzzle
    hs.add(spike([sx * 58, -8, 8], [sx * 101, -25, 12], 21, GINGER, { ...SOFT, seg: 10 }), spike([sx * 52, -24, 10], [sx * 89, -51, 14], 18, GINGER, { ...SOFT, seg: 10 })); // cheek fluff
    hs.add(ball(1, PINK, { ...SOFT, seg: 10, s: [13, 8, 4], at: [sx * 58, -17, skz(58, -17) - 1], rot: [0, sx * 0.75, 0] }));
    for (const [dy, tip] of [[5, 14], [0, 0], [-5, -13]]) hs.add(rod([sx * 30, -21 + dy, 68], [sx * 98, -16 + tip, 54], 0.9, '#ffffff', { ...TOY, r1: 0.25, seg: 5 }));
    hs.add(arc(8, 1.9, BROWN, { arc: 2.7, seg: 10, at: [sx * 8, -22, 75.5], rot: [0.1, 0, Math.PI * 1.5 - 1.35] })); // the two curls of her mouth
  }
  hs.add(ball(1, CREAM, { ...SOFT, seg: 12, s: [15, 11, 12], at: [0, -39, 55] }), ball(1, NOSE, { ...TOY, seg: 12, s: [9.5, 6.6, 6], at: [0, -11.5, 73] }));
  fuse(hs, 0.85);
  const tongue = ball(1, '#ff7f9c', { ...TOY, seg: 10, s: [7, 6, 3.5], at: [0, -34, 71] });
  head.add(tongue);
  const ears = [-1, 1].map((sx) => {
    const g = grp({ at: [sx * 52, 50, -4] });
    g.add(cone(37, 54, GINGER, { ...SOFT, seg: 14, s: [1, 1, 0.6], at: [0, 20, 0] }), cone(26, 40, PINK, { ...SOFT, seg: 12, s: [1, 1, 0.5], at: [0, 17, 9] }));
    head.add(fuse(g, 0.85)); return g;
  });
  // huge green eyes; the pupils grow when she plays
  const eyes = [-1, 1].map((sx) => {
    const g = grp({ at: [sx * 33, 5, skz(33, 5) - 3], rot: [-0.04, sx * 0.3, 0] }), still = grp();
    still.add(ball(1, BROWN, { rough: 0.4, seg: 16, s: [25.5, 27, 7] }), ball(1, GREEN, { rough: 0.3, seg: 16, s: [22.5, 24, 8], at: [0, 0, 2.2] }),
      ball(1, '#ffffff', { rough: 0.3, seg: 8, s: [6.6, 6.6, 1.6], at: [-8.5, 10, 11.4] }), ball(1, '#ffffff', { rough: 0.3, seg: 6, s: [3.3, 3.3, 1.2], at: [8, -9.5, 11.2] }));
    const pupil = ball(1, '#17131f', { rough: 0.3, seg: 12, s: [12.5, 15.5, 5], at: [0, -0.5, 6.4] });
    g.add(fuse(still, 0.3), pupil); head.add(g); g.userData.pupil = pupil; return g;
  });
  const shut = [-1, 1].map((sx) => { const a = arc(17, 3.1, BROWN, { arc: 2.5, seg: 12, at: [sx * 33, 3, skz(33, 3) + 1.5], rot: [0, sx * 0.3, Math.PI / 2 - 1.25] }); a.visible = false; head.add(a); return a; });

  // legs: four bendy tubes with cream socks, and four paws (one shape, drawn four times) with pink pads underneath
  const cG = new THREE.Color(GINGER);
  const legs = [0, 1, 2, 3].map(() => { const L = flexTube(12, 12, { rough: 0.85, color: (u, a, c) => { c.copy(cG).lerp(cS, sstep(0.5, 0.9, Math.sin(u * 19 - 0.6)) * sstep(0.62, 0.45, u) * sstep(0.1, 0.25, u) * 0.9).lerp(cC, sstep(0.6, 0.82, u)); } }); all.add(L.mesh); return L; });
  const pawG = grp({}, ball(1, CREAM, { ...SOFT, seg: 14, s: [23, 16, 28], at: [0, 15, 3] }), ball(1, PINK, { ...TOY, seg: 8, s: [11, 4, 9.5], at: [0, 1.4, 2] }));
  for (const [x, z] of [[-13.5, 24], [0, 29], [13.5, 24]]) pawG.add(ball(9, CREAM, { ...SOFT, seg: 8, at: [x, 9.4, z] }), ball(1, PINK, { ...TOY, seg: 6, s: [4.6, 2.5, 4.6], at: [x * 0.86, 1.5, z - 4] }));
  const pawShape = shapeOf(pawG, 0.8), paws = many(pawShape.geo, pawShape.mat, 4);
  all.add(paws);
  const tail = flexTube(26, 10, { rough: 0.85, color: (u, a, c) => { c.copy(cG).lerp(cS, sstep(0.25, 0.6, Math.sin(u * 36)) * 0.95).lerp(cC, sstep(0.84, 0.9, u)); } });
  all.add(tail.mesh);

  // the ball of yarn she plays with, the stars of a dizzy spell and the z z z of her sleep
  const yarn = grp(), YB = '#35b6ee', YD = '#1f8fd0';
  yarn.add(ball(30, YB, { ...SOFT, seg: 20 }));
  for (const [rx, ry] of [[0.4, 0.2], [1.3, 0.9], [-0.6, 1.9], [1.9, -0.5]]) yarn.add(arc(30.4, 2.3, YD, { ...SOFT, seg: 22, rot: [rx, ry, 0] }));
  yarn.add(tube([[18, -22, 12], [34, -34, 20], [52, -30, 6], [66, -38, 18], [80, -34, 30]], 2.1, YB, { ...SOFT, seg: 14 }));
  fuse(yarn, 0.85); all.add(yarn);
  const stars = dizzyStars(64, 15); all.add(stars);
  const zg = slab([[-6, 7], [6, 7], [6, 4.4], [-1.8, -4.2], [6, -4.2], [6, -7], [-6, -7], [-6, -4.4], [1.8, 4.2], [-6, 4.2]], 2.4, '#ffffff', { rough: 0.5, glow: 0.35, bevel: 0.5, shadow: false });
  const zs = many(zg.geometry, mat('#ffffff', { rough: 0.5, glow: 0.35, own: true }), 3);
  zs.material.userData.mine = true; zs.castShadow = false; all.add(zs);

  const paint = skin(root), track = doing(), N = KP.sit.length, cur = KP.sit.slice(), W = new Float32Array(N), tp = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], lp = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const f = { seed: Math.random() * 20, ph: 0, go: 0, st: 0, lid: 0, pup: 1, ear: [0, 0], twitch: 2, tw: -1, blink: 2, sleep: 0, happy: 0, yarn: 0, puff: 0, look: 0 };
  const SH = [[-33, -2, 12], [33, -2, 12]], HJ = [[-56, -22, 16], [56, -22, 16]], TB = [0, -50, -58];
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, d = track(s, dt), act = d.act, v = Math.abs(s.vx || 0), since = d.since;
    const batting = act === 'bat' || act === 'attack', air = act === 'pounce' && (s.leap !== undefined ? !!s.leap : since > 0.9 && since < 1.5);
    const P = act === 'walk' ? KP.stand : act === 'pounce' ? (air ? KP.leap : since < 0.9 ? KP.crouch : KP.land) : batting ? KP.bat : act === 'yarn' ? KP.yarn : act === 'hurt' ? KP.hurt : act === 'defeated' ? KP.sleep : KP.sit;
    const q = 1 - Math.exp(-(act === 'hurt' ? 18 : air ? 14 : act === 'defeated' ? 3.2 : act === 'pounce' ? 9 : 7) * dt);
    for (let i = 0; i < N; i++) cur[i] += (P[i] - cur[i]) * q;
    W.set(cur);
    f.go = ease(f.go, act === 'walk' ? 1 : 0, 6, dt); f.ph += (2.2 + v * 0.03) * dt * f.go;
    f.st = ease(f.st, act === 'stun' ? 1 : 0, 6, dt); f.sleep = ease(f.sleep, act === 'defeated' && since > 1.1 ? 1 : 0, 4, dt);
    f.yarn = ease(f.yarn, act === 'yarn' ? 1 : 0, 6, dt); f.puff = ease(f.puff, act === 'hurt' ? 1 : 0, 14, dt);
    const br = Math.sin(t * (1.9 - f.sleep * 0.8)), calm = (1 - f.st) * (1 - f.sleep), purr = Math.sin(t * 46) * 0.5 * Math.max(f.sleep, f.yarn * 0.6);
    // ---- what moves on top of the pose
    // walking: the body sways, the paws step in pairs
    const sw = Math.sin(f.ph), cw = Math.cos(f.ph);
    W[1] += Math.abs(cw) * 5 * f.go; W[5] += Math.abs(sw) * 5 * f.go; W[0] += sw * 5 * f.go; W[4] -= sw * 4 * f.go; W[9] += Math.sin(f.ph * 2) * 3 * f.go;
    for (let i = 0; i < 4; i++) { const ph = f.ph + (i === 0 || i === 3 ? 0 : Math.PI), o = 14 + i * 4; W[o + 1] += Math.max(0, Math.sin(ph)) * 30 * f.go; W[o + 2] -= Math.cos(ph) * 34 * f.go; W[o + 3] += Math.max(0, Math.sin(ph)) * 0.5 * f.go; }
    // before a pounce her behind wiggles
    const wig = act === 'pounce' && since < 0.9 ? Math.sin(since * 21) * sstep(0.1, 0.4, since) : 0;
    W[0] += wig * 13; W[4] -= wig * 3; W[26] += wig * 5; W[30] -= wig * 5;
    // batting: the right paw goes up, then sweeps across the ground from her right to her left
    let lookX = 0;
    if (batting) {
      const up = pulse(0, 0.32, 0.5, 0.56, since), sweep = sstep(0.5, 0.78, since), back = sstep(1.0, 1.5, since), on = sstep(0, 0.2, since) * (1 - back);
      const a = lerp(-0.5, Math.PI + 0.35, sweep), gx = Math.cos(a) * 132, gz = 74 + Math.sin(a) * 112;
      W[18] = lerp(W[18], lerp(gx, 122, up), on); W[19] = lerp(W[19], up * 176 + Math.sin(sweep * Math.PI) * 6, on); W[20] = lerp(W[20], lerp(gz, 40, up), on); W[21] = lerp(0, -1.2, up) * on;
      W[4] += (W[18] - 34) * 0.1 * on; W[5] -= sstep(0.45, 0.6, since) * 14 * on; W[7] += sstep(0.45, 0.6, since) * 0.14 * on;
      lookX = clamp(W[18] / 132, -1, 1) * on; W[10] += -up * 0.25 + (1 - up) * 0.1 * on;
    }
    // with the yarn: her paws pat it in turn
    const pat = Math.sin(t * 7.5) * f.yarn;
    W[15] += Math.max(0, pat) * 16; W[19] += Math.max(0, -pat) * 16; W[14] += Math.max(0, pat) * 5; W[18] -= Math.max(0, -pat) * 5;
    W[13] += Math.sin(t * 1.6) * 0.07 * f.yarn; W[9] += Math.abs(pat) * 2.5;
    // dizzy: her head goes round
    W[11] += Math.sin(t * 3) * 0.16 * f.st; W[13] += Math.cos(t * 3) * 0.22 * f.st; W[8] += Math.sin(t * 3) * 6 * f.st;
    // ---- the body
    const squash = 1 + br * 0.012 * (1 + f.sleep * 1.5);
    hip.position.set(W[0], W[1] + purr, W[2]); hip.rotation.set(W[3], 0, wig * 0.14); hip.scale.set(squash, 1, squash);
    chest.position.set(W[4], W[5] + br * 0.8 + purr, W[6]); chest.rotation.set(W[7], 0, -wig * 0.05); chest.scale.set(squash, 1, 1 + br * 0.03);
    VA.set(W[4] - W[0], W[5] - W[1], W[6] - W[2]); const len = VA.length();
    mid.position.set((W[0] + W[4]) / 2, (W[1] + W[5]) / 2 + purr, (W[2] + W[6]) / 2); mid.quaternion.setFromUnitVectors(UP, VA.normalize()); mid.scale.set(squash, len * 0.5 + 30, squash);
    f.look = ease(f.look, lookX, 8, dt);
    head.position.set(W[8] + f.look * 14, W[9] + br * 1.2 + purr, W[10]);
    head.rotation.set(W[11] + Math.sin(t * 0.7) * 0.03 * calm, W[12] + f.look * 0.5 + (Math.sin(t * 0.43) * 0.16 + Math.sin(t * 0.9 + 1) * 0.06) * calm * (1 - f.go) * (batting ? 0 : 1), W[13] + Math.sin(t * 0.6 + 2) * 0.07 * calm);
    // ---- legs and paws
    hip.updateMatrix(); chest.updateMatrix();
    for (let i = 0; i < 4; i++) {
      const front = i < 2, sx = i % 2 ? 1 : -1, o = 14 + i * 4, J = front ? SH[i] : HJ[i - 2];
      VB.set(J[0], J[1], J[2]).applyMatrix4(front ? chest.matrix : hip.matrix);
      const px = W[o], py = W[o + 1], pz = W[o + 2], pitch = W[o + 3], wy = py + 24 * Math.cos(pitch) + 4 * Math.sin(pitch), wz = pz + 24 * Math.sin(pitch) - 4 * Math.cos(pitch);
      lp[0][0] = VB.x; lp[0][1] = VB.y; lp[0][2] = VB.z;
      lp[1][0] = (VB.x + px) / 2 + sx * (front ? 4 : 16); lp[1][1] = (VB.y + wy) / 2 + (front ? 0 : 8); lp[1][2] = (VB.z + wz) / 2 + (front ? -13 : 22);
      lp[2][0] = px; lp[2][1] = wy; lp[2][2] = wz;
      legs[i].bend(lp, front ? (u) => (25 - u * 7) * (0.55 + 0.45 * sstep(0, 0.22, u)) : (u) => 31 - u * 12);
      put(paws, i, px, py, pz, pitch, front ? 0 : sx * (0.28 - f.go * 0.28), 0);
    }
    moved(paws);
    // ---- the tail: it swishes; it lashes before a pounce; it stands on end when she is hurt
    VB.set(TB[0], TB[1], TB[2]).applyMatrix4(hip.matrix);
    tp[0][0] = VB.x; tp[0][1] = VB.y; tp[0][2] = VB.z;
    const lash = act === 'pounce' && !air ? 1 : 0, amp = (6 + f.yarn * 9 + lash * 16 + f.go * 6) * (1 - f.sleep * 0.93), sp = 2.1 + lash * 6 + f.yarn * 2.5;
    for (let j = 1; j < 5; j++) { const o = 30 + (j - 1) * 3, wv = Math.sin(t * sp - j * 0.8) * amp * j * 0.5; tp[j][0] = W[o] + wv; tp[j][1] = Math.max(13, W[o + 1] + (j === 4 ? Math.max(0, Math.sin(t * 1.3)) * 10 * calm : 0)); tp[j][2] = W[o + 2] + Math.cos(t * sp * 0.7 - j) * amp * 0.25 * j; }
    const fat = 1 + f.puff * 0.7;
    tail.bend(tp, (u) => (15 - u * 2.5) * fat * Math.sqrt(clamp((1 - u) * 9, 0, 1)), UP, true);
    // ---- ears: they twitch now and then, lie flat when she is hurt, prick up before a pounce
    f.twitch -= dt; if (f.twitch < 0) { f.twitch = 1.5 + Math.random() * 3.5; f.tw = 0; f.side = Math.random() < 0.5 ? 0 : 1; }
    if (f.tw >= 0) { f.tw += dt * 7; if (f.tw > Math.PI) f.tw = -1; }
    ears.forEach((e, i) => {
      const sx = i ? 1 : -1, back = W[42], tw = f.tw >= 0 && f.side === i ? Math.sin(f.tw) * 0.3 * calm : 0;
      f.ear[i] = ease(f.ear[i], back, 12, dt);
      e.rotation.set(-0.12 - f.ear[i] * 0.75 + tw * 0.4, 0, -sx * (0.34 + f.ear[i] * 0.55 + tw));
    });
    // ---- eyes: she blinks; they are squeezed shut when she is hurt, smiling arcs when she is happy or asleep
    f.blink -= dt; if (f.blink < -0.13) f.blink = 2 + Math.random() * 4;
    const happy = act === 'yarn' && Math.sin(t * 1.1) > 0.25, asleep = act === 'defeated' && since > 1.6, wince = act === 'hurt', closed = happy || asleep || wince;
    const lid = act === 'hurt' ? 1 : act === 'defeated' ? clamp(since / 1.5, 0, 1) * 0.9 : f.blink < 0 ? 1 : f.st * 0.5;
    f.lid = ease(f.lid, lid, 26, dt); f.pup = ease(f.pup, act === 'stun' ? 0.5 : W[43], 7, dt);
    eyes.forEach((e, i) => {
      e.visible = !closed; e.scale.y = Math.max(0.06, 1 - f.lid);
      e.userData.pupil.scale.set(12.5 * f.pup, 15.5 * Math.min(1.22, 0.55 + f.pup * 0.5), 5);
      e.userData.pupil.position.x = f.look * 5 + (act === 'stun' ? Math.sin(t * 3 + i) * 4 : 0);
      shut[i].visible = closed; shut[i].rotation.z = (asleep ? -Math.PI / 2 : wince ? (i ? Math.PI : 0) : Math.PI / 2) - 1.25; // asleep: u u   happy: n n   hurt: > <
    });
    tongue.visible = f.yarn > 0.5;
    // ---- the yarn, the stars, the z z z
    const showYarn = f.yarn * (s.yarn === false ? 0 : 1);
    yarn.visible = showYarn > 0.03; yarn.scale.setScalar(Math.max(0.01, showYarn));
    yarn.position.set(pat * 5, 96 + Math.abs(pat) * 5, 92); yarn.rotation.set(t * 1.3, 0, pat * 0.5);
    stars.visible = f.st > 0.3; stars.scale.setScalar(Math.max(0.01, f.st)); stars.position.set(head.position.x, head.position.y + 92 * f.st, head.position.z); stars.rotation.y = t * 3.2;
    zs.visible = f.sleep > 0.05;
    for (let i = 0; i < 3; i++) { const c = (t * 0.32 + i / 3) % 1; put(zs, i, head.position.x + (70 + c * 46 + Math.sin(c * 9) * 8) * f.sleep, head.position.y + (60 + c * 110) * f.sleep, head.position.z + 10, 0, 0, Math.sin(c * 6) * 0.25, (1.2 + c * 2.6) * Math.sin(c * Math.PI) * f.sleep + 0.001); }
    moved(zs);
    all.position.x = Math.sin(t * 40) * 3 * f.puff;
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ================================================================ THE OCEAN UNIVERSE
// ---------------------------------------------------------------- the crab: big and grumpy; it sidesteps and snaps
function crab() {
  const RED = '#f0553a', DARK = '#c2331f', CREAM = '#ffe6c8', TIP = '#ffd9b0';
  const root = grp(), all = grp(), shell = grp();
  root.add(all); all.add(shell);
  const dome = ball(1, RED, { ...TOY, seg: 18, s: [27, 13.5, 19.5], at: [0, 20, 0] });
  dome.userData.tone = (p, c) => { if (p.y < -0.25) c.set(CREAM); else if (p.y > 0.55 && Math.sin(p.x * 11) * Math.sin(p.z * 9 + 1) > 0.45) c.set(DARK); };
  shell.add(dome);
  for (const sx of [-1, 1]) {
    shell.add(rod([sx * 7.5, 29, 11], [sx * 8.5, 37.5, 13.5], 1.9, RED, { ...TOY, round: true, seg: 6 }));
    shell.add(brow(8.5, 2.3, 2.6, DARK, [sx * 8.4, 43.6, 16.4], [-0.3, sx * 0.2, sx * 0.5]));
    shell.add(ball(2.6, '#ff9fb0', { ...SOFT, seg: 6, s: [1, 0.6, 0.3], at: [sx * 13.5, 20.5, 17.2], rot: [0, sx * 0.6, 0] }));
  }
  shell.add(arc(4.2, 0.8, '#7a1c12', { arc: 1.7, seg: 8, rot: [0.2, 0, Math.PI / 2 - 0.85], at: [0, 15.2, 19.3] }));
  fuse(shell, 0.5);
  const eyes = eyePair(4.7, 8.4, { at: [0, 39.6, 14.6], turn: 0.2, ly: -0.25 });
  all.add(eyes);
  // two big claws: an arm, a hand with one fixed finger, and a thumb that snaps
  const claws = [-1, 1].map((sx) => {
    const g = grp({ at: [sx * 22, 19, 8] }), still = grp(), thumb = grp({ at: [sx * 17, 2, 14] });
    still.add(rod([0, 0, 0], [sx * 10, 1, 6], 3.2, RED, { ...TOY, round: true, seg: 6 }), ball(1, RED, { ...TOY, seg: 10, s: [9, 7.4, 9.6], at: [sx * 12.5, 2, 11.5] }), spike([sx * 8.5, 2, 15], [sx * 8.5, 2, 29], 4.7, TIP, { ...TOY, seg: 7 }));
    thumb.add(ball(4.7, RED, { ...TOY, seg: 8, at: [0, 0, 1] }), spike([0, 0, 2], [-sx * 2.5, 0, 14.5], 4.5, TIP, { ...TOY, seg: 7 }));
    g.add(fuse(still, 0.5), fuse(thumb, 0.5)); all.add(g); g.userData.thumb = thumb; return g;
  });
  const legs = pills(12, DARK, { ...TOY, seg: 5 }, 5);
  root.add(legs);
  const LEGS = [];
  for (const sx of [-1, 1]) [5, -3, -11].forEach((z, j) => LEGS.push({ sx, z, ph: (j + (sx > 0 ? 1 : 0)) % 2 ? Math.PI : 0 }));

  const blink = blinker(eyes), paint = skin(root), track = doing(), strike = striker();
  const f = { seed: Math.random() * 20, ph: Math.random() * 6, go: 0, st: 0, hurt: 0, dir: 1 };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, d = track(s, dt), v = Math.abs(s.vx || 0), walking = d.act === 'walk' && v > 4;
    if ((s.vx || 0) < -1) f.dir = -1; else if ((s.vx || 0) > 1) f.dir = 1;
    f.go = ease(f.go, walking ? 1 : 0, 10, dt); f.ph += (5 + v * 0.12) * dt * f.go;
    f.st = ease(f.st, d.act === 'stun' ? 1 : 0, 8, dt); f.hurt = ease(f.hurt, d.act === 'hurt' ? 1 : 0, 16, dt);
    const [w, k] = strike(d, dt), calm = 1 - f.st, snap2 = 0;
    // it scuttles sideways with its body rocking; it rears up to snap; dizzy, it sits flat on the sand
    const by = Math.abs(Math.sin(f.ph)) * 1.2 * f.go + Math.sin(t * 2.3) * 0.4 * calm - f.st * 7 - f.hurt * 3 + w * 3 - k * 2;
    all.position.set(Math.sin(t * 3.1) * 1.4 * f.st, by, -w * 3 + k * 5);
    all.rotation.set(-w * 0.3 + k * 0.22, 0, Math.sin(f.ph) * 0.07 * f.go * f.dir + Math.sin(t * 3.1 + 1) * 0.1 * f.st);
    all.scale.set(0.96 + f.hurt * 0.1, 0.96 - f.hurt * 0.16, 0.96);
    claws.forEach((g, i) => {
      const sx = i ? 1 : -1, clack = Math.max(0, Math.sin(t * 2.2 + i * 2.1)) ** 6;
      g.rotation.set(-1 - w * 0.45 + k * 1.15 - f.hurt * 0.25 + f.st * 1.3 + Math.sin(t * 1.7 + i) * 0.07 * calm, -sx * (k * 0.3 + f.hurt * 0.55 + 0.1), sx * (w * 0.2 - 0.12));
      g.userData.thumb.rotation.y = sx * (0.1 + (w * 0.9 + clack * 0.55 * calm * (1 - w) + snap2 * 0.75) * (1 - k * (1 - snap2)) + f.st * 0.2);
    });
    LEGS.forEach((L, i) => {
      const ph = f.ph + L.ph, lift = Math.max(0, Math.sin(ph)) * 3.6 * f.go, st = -Math.cos(ph) * 4.5 * f.go * f.dir, tuck = f.st * 7;
      const hx = L.sx * 19, hy = 15.5 + by, hz = L.z, fx = L.sx * (35.5 - tuck) + st, fy = 1.3 + lift, fz = L.z * 1.7 + 2;
      const kx = L.sx * (31 - tuck * 0.5) + st * 0.5, ky = 23 + by * 0.5 - f.st * 9, kz = (hz + fz) / 2;
      seg(legs, i * 2, hx, hy, hz, kx, ky, kz, 2.4); seg(legs, i * 2 + 1, kx, ky, kz, fx, fy, fz, 1.9);
    });
    moved(legs);
    blink(dt, f.hurt > 0.4, 1 - f.st * 0.6);
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the jellyfish: it drifts, glows and zaps
function jelly() {
  const PINK = '#ff7ad9', LIGHT = '#ffd0f4', ZAP = '#fff6a0';
  const root = grp(), all = grp({ at: [0, 50, 0] }), bell = grp(), bits = grp();
  root.add(all); all.add(bell, bits);
  bell.add(ball(1, PINK, { rough: 0.25, opacity: 0.84, glow: 0.5, seg: 16, s: [20, 17, 20], at: [0, 1, 0] }));
  fuse(bell);
  const bellMat = meshOf(bell).material;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39; bits.add(ball(4.6, LIGHT, { rough: 0.3, seg: 6, at: [Math.sin(a) * 17.4, -9.5, Math.cos(a) * 17.4] })); } // the frilly rim
  for (const [x, y, z, r] of [[-7, 15.2, 4, 3.4], [6, 16, -3, 4], [-2, 14.4, -9, 3], [11, 12.6, 6, 2.6]]) bits.add(ball(r, LIGHT, { rough: 0.3, seg: 6, s: [1, 0.4, 1], at: [x, y, z] }));
  for (const sx of [-1, 1]) {
    bits.add(brow(6, 1.7, 2, '#a02a86', [sx * 6.4, 8.6, 18], [-0.5, sx * 0.3, sx * 0.4]));
    bits.add(ball(2.3, '#ff5fa8', { ...SOFT, seg: 6, s: [1, 0.6, 0.3], at: [sx * 10.4, -1.6, 17.2], rot: [0, sx * 0.6, 0] }));
  }
  bits.add(arc(2.4, 0.6, '#a02a86', { arc: 2.2, seg: 8, rot: [0.1, 0, Math.PI * 1.5 - 1.1], at: [0, -2.2, 20.4] }));
  fuse(bits, 0.3);
  const eyes = eyePair(4.4, 6.2, { at: [0, 3.4, 18.6], turn: 0.32, seg: 10, ly: -0.1 });
  all.add(eyes);
  // five trailing tentacles, four pills each
  const NT = 5, NS = 4, tent = pills(NT * NS, LIGHT, { rough: 0.3, seg: 5, capSeg: 1, glow: 0.25 }, 3.6);
  root.add(tent);
  // the crackle of its zap: only there at the moment it strikes
  const zapMat = glowm(ZAP, 2.2), bolts = grp();
  for (let i = 0; i < NT; i++) { const a = (i / NT) * TAU + 0.3, c = Math.sin(a), q = Math.cos(a); bolts.add(...zigzag([[c * 10, -8, q * 10], [c * 17, -14, q * 15], [c * 13, -22, q * 16], [c * 21, -29, q * 21], [c * 17, -38, q * 19]], 0.8, ZAP, { mat: zapMat, shadow: false })); }
  bolts.traverse((o) => { if (o.isMesh) o.material = zapMat; });
  const boltGeo = mergeGeometries(bolts.children.map((m) => { m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix); }));
  roundBounds(boltGeo, 'y');
  const zap = new THREE.Mesh(boltGeo, zapMat); zap.visible = false; all.add(zap);

  const blink = blinker(eyes), paint = skin(root), track = doing(), strike = striker();
  const f = { seed: Math.random() * 20, st: 0, hurt: 0, drift: 0 };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, d = track(s, dt), v = clamp((s.vx || 0) / 120, -1, 1);
    f.st = ease(f.st, d.act === 'stun' ? 1 : 0, 6, dt); f.hurt = ease(f.hurt, d.act === 'hurt' ? 1 : 0, 16, dt); f.drift = ease(f.drift, Math.abs(v), 4, dt);
    const [w, k] = strike(d, dt), calm = 1 - f.st, zapping = k > 0.25;
    // the bell beats like a slow heart: it squeezes (and rises), then opens again
    const beat = Math.sin(t * 2.6), sq = (beat * 0.09 + 0.02) * calm - w * 0.2 + k * 0.22 - f.st * 0.3 - f.hurt * 0.15;
    all.position.set(Math.sin(t * 0.9) * 1.6 * calm, 50 + Math.sin(t * 2.6 - 1.2) * 2.2 * calm - f.st * 9 + w * 2, 0);
    all.rotation.set(f.drift * 0.25 + Math.sin(t * 1.1) * 0.05, 0, Math.sin(t * 0.8) * 0.07 * calm + Math.sin(t * 34) * 0.1 * f.hurt + (zapping ? Math.sin(t * 70) * 0.05 : 0));
    all.scale.set(1 - sq * 0.6, 1 + sq, 1 - sq * 0.6);
    bellMat.emissiveIntensity = (0.22 + beat * 0.06 + w * 0.5 + k * 0.7) * (1 - f.st * 0.85);
    zap.visible = zapping && Math.sin(t * 90) > -0.3; zap.rotation.y = Math.floor(t * 24) * 2.4; zapMat.emissiveIntensity = 1.1;
    // tentacles: they sway behind it, curl up before a zap, then shoot out straight
    for (let i = 0; i < NT; i++) {
      const a = (i / NT) * TAU + 0.3, c = Math.sin(a), q = Math.cos(a), spread = 1 + k * 0.7 - w * 0.35 - sq;
      let x = c * 11.5 * spread, y = all.position.y - 9, z = q * 11.5 * spread;
      for (let j = 0; j < NS; j++) {
        const u = (j + 1) / NS, sway = Math.sin(t * 2.4 - j * 1.1 + i * 1.3) * (1.2 + j * 1.1) * calm * (1 - k), len = (8.4 - w * 4.6 - k * 2.2 - f.st * 0.5) * (1 - j * 0.07);
        const out = (j % 2 ? -1.2 : 1.6) * (1 - k) + k * 6.5 + w * 2.5;
        const nx = x + c * (sway * 0.5 + out) + sway * q * 0.7, ny = y - len, nz = z + q * (sway * 0.5 + out) - sway * c * 0.7 - f.drift * 5 * u;
        seg(tent, i * NS + j, x + all.position.x, y, z, nx + all.position.x, ny, nz, 2.2 - j * 0.4);
        x = nx; y = ny; z = nz;
      }
    }
    moved(tent);
    blink(dt, f.hurt > 0.4 || f.st > 0.6, 1);
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the pufferfish: it hops out of the water and puffs up spiky
function puffer() {
  const YEL = '#ffd23a', ORANGE = '#f08a24', CREAM = '#fff6dc', LIP = '#ff8fa6';
  const root = grp(), all = grp({ at: [0, 25, 0] }), body = grp();
  root.add(all); all.add(body);
  const b = ball(1, YEL, { ...TOY, seg: 20, s: [23, 22, 24] });
  b.userData.tone = (p, c) => { if (p.y < -0.25) c.set(CREAM); else if (p.y > 0.25 && Math.sin(p.x * 8 + 1) * Math.sin(p.z * 8) > 0.5) c.set(ORANGE); };
  body.add(b);
  body.add(arc(3.1, 1.5, LIP, { ...TOY, seg: 10, at: [0, -3.5, 23.6], rot: [0.12, 0, 0] }));
  body.add(slab([[0, 0], [-3, 7], [-10, 9], [-13, 0]], 2.2, ORANGE, { ...TOY, bevel: 0.6, at: [0, 20.5, -1], rot: [0, -Math.PI / 2, 0] })); // the fin on its back
  for (const sx of [-1, 1]) {
    body.add(brow(8.4, 2.3, 2.6, ORANGE, [sx * 9, 13.2, 19.4], [-0.6, sx * 0.4, sx * 0.45]));
    body.add(ball(3, '#ff9fb0', { ...SOFT, seg: 6, s: [1, 0.6, 0.3], at: [sx * 14.4, -2.4, 18.6], rot: [0, sx * 0.7, 0] }));
  }
  fuse(body, 0.5);
  const eyes = eyePair(5.7, 9, { at: [0, 5.6, 20.3], turn: 0.42, ly: -0.1 });
  body.add(eyes);
  // spikes all over (not on its face): they come out when it puffs up
  const SP = [];
  for (let i = 0; i < 64; i++) { const y = 1 - (i + 0.5) / 32, r = Math.sqrt(1 - y * y), a = i * 2.39996; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (!(z > 0.45 && Math.abs(y) < 0.62 && Math.abs(x) < 0.75) && y > -0.9) SP.push([x, y, z]); }
  const sg = new THREE.ConeGeometry(1.7, 6.5, 5); sg.translate(0, 3.25, 0);
  const spikes = many(sg, mat('#fff1c4', { rough: 0.4, own: true }), SP.length);
  spikes.material.userData.mine = true; body.add(spikes);
  // fins: one each side, and the tail
  const fg = new THREE.SphereGeometry(1, 8, 5); fg.scale(6.5, 0.7, 4.5); fg.translate(6, 0, 0);
  const fins = many(fg, mat(ORANGE, { rough: 0.5, own: true }), 2); fins.material.userData.mine = true; body.add(fins);
  const tail = grp({ at: [0, 0, -22.5] }, slab([[0, 0], [9, 8.5], [11.5, 3], [8.5, 0], [11.5, -3], [9, -8.5]], 2, ORANGE, { ...TOY, bevel: 0.6, rot: [0, Math.PI / 2, 0] }));
  body.add(fuse(tail));

  const blink = blinker(eyes), paint = skin(root), track = doing(), strike = striker();
  const f = { seed: Math.random() * 20, puff: 0, pv: 0, st: 0, hurt: 0, last: -1, sq: 0 };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, d = track(s, dt), vy = s.vy || 0;
    // puffing up is a spring: it overshoots and wobbles ("boing")
    f.hold = d.act === 'attack' ? 0.7 : Math.max(0, (f.hold || 0) - dt);
    const want = f.hold > 0 ? 1 : 0;
    f.pv += ((want - f.puff) * 190 - f.pv * 13) * Math.min(dt, 0.033); f.puff += f.pv * Math.min(dt, 0.033);
    f.st = ease(f.st, d.act === 'stun' ? 1 : 0, 6, dt); f.hurt = ease(f.hurt, d.act === 'hurt' ? 1 : 0, 16, dt);
    const p = clamp(f.puff, -0.1, 1.25), size = 0.66 + 0.34 * p, calm = 1 - f.st;
    const hop = d.act === 'walk' && !vy ? Math.abs(Math.sin(t * 5.5)) : 0; // (if the game does not move it up and down, it bobs by itself)
    f.sq = ease(f.sq, clamp(-vy / 500, -0.25, 0.25) + (hop ? (hop - 0.5) * 0.16 : 0), 14, dt);
    all.position.set(Math.sin(t * 1.1) * 1.2 * calm, 22 * size + 1.5 + Math.sin(t * 2.5) * 1.2 * calm * (1 - hop) + hop * 6 + f.st * 2, 0);
    all.rotation.set(Math.sin(t * 1.7) * 0.06 + clamp(vy / 600, -0.4, 0.4), Math.sin(t * 0.8) * 0.15 * calm * (1 - p), Math.sin(t * 2.1) * 0.06 + f.st * 2.9 + Math.sin(t * 36) * 0.1 * f.hurt + Math.sin(t * 31) * 0.025 * want);
    body.scale.set(size * (1 - f.sq * 0.5 + f.hurt * 0.08), size * (1 + f.sq - f.hurt * 0.12), size * (1 - f.sq * 0.5));
    if (Math.abs(p - f.last) > 0.004) {
      f.last = p;
      const len = clamp(p, 0.02, 1.2);
      SP.forEach(([x, y, z], i) => { DUM.position.set(x * 22.2, y * 21.2, z * 23.2); DUM.quaternion.setFromUnitVectors(UP, VA.set(x, y, z)); DUM.scale.set(0.5 + len * 0.5, len, 0.5 + len * 0.5); DUM.updateMatrix(); spikes.setMatrixAt(i, DUM.matrix); });
      moved(spikes); spikes.visible = p > 0.03;
    }
    const flap = Math.sin(t * (9 - f.st * 6));
    for (let i = 0; i < 2; i++) put(fins, i, (i ? 1 : -1) * 21.5, -4, 2, 0, i ? -0.5 - flap * 0.5 : Math.PI + 0.5 + flap * 0.5, i ? -0.3 : 0.3);
    moved(fins);
    tail.rotation.y = Math.sin(t * (7 - f.st * 5)) * 0.5;
    eyes.scale.x = 1 + p * 0.12;
    blink(dt, f.hurt > 0.4 || f.st > 0.5, 1 + p * 0.12);
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the boss: ADMIRAL SOGGY, a long sea serpent in an admiral's hat
// He stands in the water (y = 0 is the surface): a neck and a head in front, his body in loops behind.
// acts: 'rise' (comes up out of the water, 1.2 s), 'idle', 'walk' (glides), 'spit' or 'attack' (rears back for 0.55 s, then
// lunges and spits a blast of water), 'dive' (goes under, 1 s; he stays under until 'rise'), 'hurt', 'stun',
// 'defeated' (his hat falls over his eyes).
// A pose: the neck's four points after its root as y, z pairs, then [head pitch, jaw open, eyelids, hat fallen].
const SP = {
  idle: [54, 70, 112, 76, 160, 96, 188, 110, 0.05, 0.04, 0.3, 0],
  back: [54, 62, 112, 50, 162, 46, 198, 58, -0.38, 0, 0.62, 0],
  strike: [52, 86, 102, 116, 140, 148, 152, 180, 0.42, 1, 0.1, 0],
  arch: [62, 92, 112, 130, 112, 176, 56, 198, 1.25, 0.1, 0.4, 0],
  under: [-34, 96, -60, 104, -84, 114, -98, 124, 0.7, 0, 0.5, 0],
  droop: [54, 76, 108, 96, 146, 122, 156, 142, 0.42, 0.06, 0.75, 1],
  hurt: [54, 62, 110, 46, 156, 40, 184, 46, -0.5, 0.55, 1, 0],
};
function serpent() {
  const TEAL = '#2fb39c', DEEP = '#1c8a7e', CREAM = '#ffeeb0', CREAM2 = '#f6d98a', CORAL = '#ff8a4a', NAVY = '#1d2c5a', GOLD = '#f5b82e', WHITE = '#fbfbf5';
  const root = grp(), all = grp(), head = grp(), hs = grp();
  root.add(all); all.add(head); head.add(hs);
  const cT = new THREE.Color(TEAL), cD = new THREE.Color(DEEP), cC = new THREE.Color(CREAM), cC2 = new THREE.Color(CREAM2);
  // scales: a cream belly with ridges down the front, sea-green with darker spots on the back
  const scales = (bands) => (u, a, c) => { const belly = Math.cos(a); if (belly > 0.5) c.copy(Math.floor(u * bands) % 2 ? cC : cC2); else c.copy(cT).lerp(cD, sstep(0.45, 0.8, Math.sin(u * bands * 2.2) * Math.sin(a * 3 + 1.5))); };
  const neck = flexTube(34, 16, { rough: 0.45, color: scales(22) });
  all.add(neck.mesh);
  const finG = slab([[-8, -1], [-5, 7], [0, 12.5], [5, 13.5], [8.5, 7], [9, -1]], 3.2, CORAL, { ...TOY, bevel: 1 }).geometry.clone(); finG.rotateY(-Math.PI / 2);
  const NF = 9, fins = many(finG, mat(CORAL, { rough: 0.5, own: true }), NF); fins.material.userData.mine = true; all.add(fins);
  const M4 = new THREE.Matrix4(), SC = new THREE.Vector3();
  const seat = (tubeObj, i, out, sc, m = M4) => { tubeObj.ring(i); VC.negate(); m.makeBasis(VB, VC, VA); m.scale(SC.setScalar(sc)); m.setPosition(VD.addScaledVector(VC, out)); return m; };
  // the loops of his body behind him, and the tip of his tail (they bob in the water)
  const loops = [
    { pts: [[0, -14, -30], [0, 20, -18], [0, 60, 13], [0, 20, 44], [0, -14, 56]], r: 27, n: 18, fins: [5, 8, 11, 14], bands: 14 },
    { pts: [[0, -14, -116], [0, 14, -108], [0, 42, -82], [0, 14, -56], [0, -14, -48]], r: 22, n: 16, fins: [5, 8, 11], bands: 12 },
    { pts: [[0, -14, -126], [0, 4, -132], [0, 36, -146], [0, 62, -150], [0, 78, -136]], r: 15, n: 14, fins: [], bands: 10, tail: true },
  ].map((L, li) => {
    const g = grp(), tb = flexTube(L.n, 12, { rough: 0.45, color: scales(L.bands) }), rad = (u) => L.tail ? L.r * (1 - u * 0.72) : L.r * (0.86 + 0.14 * Math.sin(u * Math.PI));
    tb.bend(L.pts, rad); g.add(tb.mesh);
    const st = grp();
    for (const i of L.fins) { const m = new THREE.Mesh(finG, mat(CORAL, TOY)); m.castShadow = true; m.matrixAutoUpdate = false; m.matrix.copy(seat(tb, i, rad(i / L.n) * 0.9, 1.25 - li * 0.2)); m.matrix.decompose(m.position, m.quaternion, m.scale); m.matrixAutoUpdate = true; st.add(m); }
    if (L.tail) st.add(slab([[0, 0], [-11, 7], [-13, 16], [-8, 26], [0, 18], [8, 26], [13, 16], [11, 7]], 3.4, CORAL, { ...TOY, bevel: 1, at: [0, 80, -134], rot: [0.75, Math.PI / 2, 0] }));
    if (st.children.length) g.add(fuse(st));
    all.add(g); return g;
  });
  const foam = grp();
  for (const [z, R] of [[90, 37], [50, 31], [-24, 31], [-52, 26], [-112, 26], [-128, 19]]) foam.add(arc(R, 3.6, '#ffffff', { rough: 0.6, seg: 14, at: [0, 1.2, z], rot: [Math.PI / 2, 0, 0], shadow: false }));
  root.add(fuse(foam));

  // ---- the head: a long snout, pop eyes under bushy white brows, a walrus moustache, fins for ears
  const under = (lim) => (p, c) => { c.lerp(cC, sstep(lim + 0.2, lim - 0.15, p.y)); };
  const skull = ball(1, TEAL, { ...TOY, seg: 24, s: [33, 27, 33] }); skull.userData.tone = under(-0.45);
  const snout = ball(1, TEAL, { ...TOY, seg: 20, s: [25, 16.5, 31], at: [0, -5, 30] }); snout.userData.tone = under(-0.5);
  hs.add(skull, snout, ball(1, '#7a2338', { rough: 0.6, seg: 10, s: [19, 6, 24], at: [0, -15, 30] }));
  for (const sx of [-1, 1]) {
    hs.add(ball(1, DEEP, { ...TOY, seg: 6, s: [3.2, 2, 4.2], at: [sx * 7.5, 8.6, 50], rot: [0.5, 0, sx * 0.3] })); // nostrils
    hs.add(ball(14.5, TEAL, { ...TOY, seg: 12, at: [sx * 16.5, 18, 13] }), ball(11.2, '#ffffff', { rough: 0.3, seg: 14, at: [sx * 16.8, 21, 18.5] }),
      ball(1, '#1b1b33', { rough: 0.3, seg: 10, s: [5.6, 6.2, 3], at: [sx * 15.6, 20.6, 28.2] }), ball(1, '#ffffff', { rough: 0.3, seg: 6, s: [1.9, 1.9, 1], at: [sx * 14, 23.2, 30.4] }));
    hs.add(ball(1, '#ff9fb0', { ...SOFT, seg: 8, s: [6, 3.6, 2.4], at: [sx * 25.5, -2, 24], rot: [0, sx * 0.95, 0] }));
  }
  fuse(hs, 0.45);
  // lids and brows come down together when he squints
  const lids = grp({ at: [0, 21, 18.5] });
  for (const sx of [-1, 1]) {
    lids.add(part(geo('soggylid', () => new THREE.SphereGeometry(11.9, 14, 6, 0, TAU, 0, 1.3)), TEAL, { ...TOY, at: [sx * 16.8, 0, 0], rot: [0, 0, -sx * 0.2] }));
    lids.add(pill(3.4, 13, WHITE, { ...SOFT, seg: 8, at: [sx * 17.5, 11.6, 6.5], rot: [0.2, 0, Math.PI / 2 - sx * 0.3] }), ball(4.2, WHITE, { ...SOFT, seg: 8, at: [sx * 26, 9.5, 5] }));
  }
  head.add(fuse(lids, 0.6));
  const jaw = grp({ at: [0, -13, 6] });
  const jb = ball(1, CREAM, { ...TOY, seg: 14, s: [21.5, 8, 28], at: [0, -5.5, 24] });
  jaw.add(jb, ball(1, '#ff8fa6', { ...TOY, seg: 8, s: [10, 3, 15], at: [0, 0.2, 26] }));
  head.add(fuse(jaw, 0.5));
  const mou = [-1, 1].map((sx) => {
    const g = grp({ at: [sx * 3, -1, 55] }), tb = flexTube(9, 8, { rough: 0.8, base: WHITE });
    tb.bend([[0, 0, 0], [sx * 14, -6, -4], [sx * 30, -13, -14], [sx * 41, -8, -24], [sx * 43, 3, -27]], (u) => 6.4 * (1 - u * 0.75) * Math.sqrt(clamp(u * 8 + 0.3, 0, 1)), ZAXIS);
    g.add(tb.mesh); head.add(g); return g;
  });
  const cheeks = [-1, 1].map((sx) => {
    const g = grp({ at: [sx * 30, 2, -4] }, slab([[0, -7], [10, -16], [21, -9], [27, 2], [21, 13], [10, 17], [0, 8]], 2.6, CORAL, { ...TOY, bevel: 0.6, rot: [0, sx > 0 ? 0.5 : Math.PI - 0.5, 0] }));
    head.add(fuse(g)); return g;
  });
  // the admiral's hat: worn side to side, navy with a gold edge and a gold cockade
  const hat = grp(), hatPts = [[-55, -4], [-52, 4], [-44, 12], [-32, 21], [-17, 29], [0, 33], [17, 29], [32, 21], [44, 12], [52, 4], [55, -4], [40, -9], [20, -6], [0, -5], [-20, -6], [-40, -9]];
  hat.add(slab(hatPts, 17, NAVY, { rough: 0.6, bevel: 2.5 }), slab(hatPts.map(([x, y]) => [x * 1.045, y * 1.07 + 0.6]), 7, GOLD, { ...BRASS, bevel: 1.5 }));
  hat.add(slab(starPts(8, 10, 5.4), 3, GOLD, { ...BRASS, bevel: 0.8, at: [0, 11, 9.5] }), ball(1, '#e2473d', { ...TOY, seg: 8, s: [4.6, 4.6, 2.2], at: [0, 11, 11.4] }), ball(1, WHITE, { ...TOY, seg: 6, s: [2, 2, 1.4], at: [0, 11, 13] }));
  head.add(fuse(hat));
  // his collar rides on the neck: navy with gold braid, epaulettes, three medals
  const collar = grp(), cs = grp();
  cs.add(arc(25, 7, NAVY, { rough: 0.6, seg: 18, round: 6, rot: [Math.PI / 2, 0, 0] }), arc(26.5, 2.2, GOLD, { ...BRASS, seg: 18, rot: [Math.PI / 2, 0, 0], at: [0, 6.5, 0] }), arc(26.5, 2.2, GOLD, { ...BRASS, seg: 18, rot: [Math.PI / 2, 0, 0], at: [0, -6.5, 0] }));
  for (const sx of [-1, 1]) {
    cs.add(cyl(12, 13, 4.4, GOLD, { ...BRASS, seg: 12, at: [sx * 31, 5, 0], rot: [0, 0, -sx * 0.35] }));
    for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 2.6; cs.add(pill(2, 6, GOLD, { ...BRASS, seg: 5, at: [sx * (33 + Math.cos(a) * 11), -1.5 - Math.cos(a) * 3.4, Math.sin(a) * 12] })); }
  }
  [['#e2473d', -11], ['#3f8cff', 0], ['#58b98a', 11]].forEach(([col, x], i) => {
    const z = Math.sqrt(31.5 * 31.5 - x * x);
    cs.add(rbox(6.4, 7, 2, col, { r: 0.8, at: [x, -9.5, z], rot: [0, x * 0.03, 0] }), cyl(4.2, 4.2, 1.8, GOLD, { ...BRASS, seg: 10, at: [x, -16, z + 0.4], rot: [Math.PI / 2, 0, 0] }));
  });
  collar.add(fuse(cs)); collar.matrixAutoUpdate = false; all.add(collar);
  // the blast of water (only while he spits), and the stars of a dizzy spell
  const jet = grp({ at: [0, -12, 52] });
  jet.add(spike([0, 0, 64], [0, 0, 0], 13, '#bfeaff', { rough: 0.2, opacity: 0.72, glow: 0.3, seg: 10 }), ball(13, '#e9f8ff', { rough: 0.2, opacity: 0.72, glow: 0.3, seg: 10, at: [0, 0, 66] }));
  for (const [x, y, z, r] of [[9, 7, 50, 4], [-11, 3, 60, 3.4], [4, -10, 44, 3], [-6, 11, 72, 3.6], [14, -4, 76, 2.6]]) jet.add(ball(r, '#e9f8ff', { rough: 0.2, opacity: 0.72, glow: 0.3, seg: 6, at: [x, y, z] }));
  fuse(jet); jet.visible = false; head.add(jet);
  const stars = dizzyStars(40, 10); all.add(stars);

  const paint = skin(root), track = doing(), N = SP.idle.length, cur = SP.under.slice(), W = new Float32Array(N), np = [[0, -12, 90], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const f = { seed: Math.random() * 20, st: 0, down: 0, blink: 2, lid: 0.3, puff: 0, first: true };
  const neckR = (u) => 31 - u * 9;
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, d = track(s, dt), act = d.act, since = d.since, spit = act === 'spit' || act === 'attack';
    if (f.first) { f.first = false; if (act !== 'rise') for (let i = 0; i < N; i++) cur[i] = SP.idle[i]; }
    const P = spit ? (since < 0.55 ? SP.back : since < 1.0 ? SP.strike : SP.idle) : act === 'dive' ? (since < 0.42 ? SP.arch : SP.under) : act === 'defeated' ? SP.droop : act === 'hurt' ? SP.hurt : SP.idle;
    const rate = spit ? (since < 0.55 ? 7 : since < 1.0 ? 20 : 5) : act === 'hurt' ? 16 : act === 'dive' ? 6.5 : act === 'rise' ? 4.2 : 5;
    const q = 1 - Math.exp(-rate * dt);
    for (let i = 0; i < N; i++) cur[i] += (P[i] - cur[i]) * q;
    W.set(cur);
    f.st = ease(f.st, act === 'stun' ? 1 : 0, 6, dt); f.down = ease(f.down, act === 'dive' && since > 0.3 ? 1 : 0, act === 'dive' ? 3.5 : 3, dt);
    f.puff = ease(f.puff, spit && since < 0.55 ? 1 : 0, 9, dt);
    const calm = 1 - f.st, sad = cur[11], glide = clamp(Math.abs(s.vx || 0) / 200, 0, 1);
    const wob = act === 'rise' ? Math.sin(since * 16) * Math.exp(-since * 2.2) * sstep(0.5, 0.9, since) : 0; // he shakes the water off
    // ---- the neck: it sways like weed in a current
    for (let j = 1; j < 5; j++) {
      const u = j / 4;
      np[j][0] = (Math.sin(t * 1.1 - j * 0.7) * 9 * calm * (1 - sad * 0.6) + Math.sin(t * 2.6 - j) * 12 * f.st + wob * 16) * u;
      np[j][1] = W[(j - 1) * 2] + Math.sin(t * 1.7 - j * 0.5) * 2.4 * u * calm;
      np[j][2] = W[(j - 1) * 2 + 1] + Math.cos(t * 0.9 - j * 0.6) * 5 * u * calm + Math.cos(t * 2.6 - j) * 8 * f.st * u + glide * 14 * u;
    }
    neck.bend(np, neckR);
    for (let i = 0; i < NF; i++) { const r = 3 + i * 3; fins.setMatrixAt(i, seat(neck, r, neckR(r / 34) * 0.9, 1.3 - i * 0.03)); }
    moved(fins);
    collar.matrix.copy(seat(neck, 27, 0, 1)); collar.matrix.multiply(M4.makeRotationX(-Math.PI / 2)); // (the ring was made lying flat)
    // ---- the head
    const hx = np[4][0], hy = np[4][1], hz = np[4][2];
    head.position.set(hx, hy + 16, hz + 6);
    head.rotation.set(W[8] + Math.sin(t * 1.3) * 0.05 * calm + Math.sin(t * 2.6) * 0.14 * f.st, (Math.sin(t * 0.6) * 0.2 + Math.sin(t * 0.23 + 1) * 0.12) * calm * (1 - sad) * (spit ? 0.2 : 1) + wob * 0.5, Math.sin(t * 1.1 - 2.8) * 0.06 * calm + Math.cos(t * 2.6) * 0.2 * f.st + wob * 0.3 - sad * 0.08);
    head.scale.set(1 + f.puff * 0.14, 1 + f.puff * 0.05, 1);
    jaw.rotation.x = W[9] * 0.6 + Math.max(0, Math.sin(t * 0.8)) * 0.03;
    f.blink -= dt; if (f.blink < -0.13) f.blink = 2 + Math.random() * 4;
    f.lid = ease(f.lid, Math.max(f.blink < 0 ? 1 : 0, W[10], f.st * 0.55), 22, dt);
    lids.rotation.x = -0.95 + f.lid * 1.5;
    mou.forEach((g, i) => { const sx = i ? 1 : -1; g.rotation.set(0, 0, sx * (Math.sin(t * 2.2 + i) * 0.05 * calm - sad * 0.3 - W[9] * 0.2 + f.puff * 0.2)); });
    cheeks.forEach((g, i) => { const sx = i ? 1 : -1; g.rotation.y = sx * (Math.sin(t * 3.1 + i * 0.6) * 0.18 - sad * 0.5 + f.puff * 0.4 + W[9] * 0.35); });
    // the hat: it hops when he is hit; in the end it tips down over his eyes
    const hop = act === 'hurt' ? Math.sin(Math.min(since, 0.4) / 0.4 * Math.PI) * 14 : 0;
    hat.position.set(sad * -1.5, 28 + hop - sad * 5.5, -3 + sad * 21); hat.rotation.set(-0.1 + sad * 0.92 + wob * 0.2, 0, 0.05 + Math.sin(t * 1.9) * 0.02 - sad * 0.07 + hop * 0.012);
    const jt = spit ? pulse(0.6, 0.68, 0.84, 1.0, since) : 0;
    jet.visible = jt > 0.02; jet.scale.set(0.6 + jt * 0.5, 0.6 + jt * 0.5, Math.max(0.01, jt) * (1 + Math.sin(t * 60) * 0.08));
    stars.visible = f.st > 0.3; stars.scale.setScalar(Math.max(0.01, f.st)); stars.position.set(hx, hy + 16 + 62 * f.st, hz); stars.rotation.y = t * 3.2;
    // ---- the loops bob one after the other; they sink when he dives
    loops.forEach((g, i) => { const dn = clamp(f.down * 1.4 - i * 0.12, 0, 1), up = act === 'rise' ? 1 - sstep(0.15 + i * 0.2, 0.75 + i * 0.2, since) : 0; g.position.y = Math.sin(t * 1.5 - 1 - i * 0.9) * 4.5 - Math.max(dn, up) * 96 - sad * 6; g.rotation.x = Math.sin(t * 1.5 - i * 0.9) * 0.03; });
    foam.scale.setScalar(1 + Math.sin(t * 2.4) * 0.04); foam.visible = f.down < 0.75;
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ================================================================ THE DONUT UNIVERSE
const DOUGH = '#e0a050', CRUMB = '#f7d593', ICING = '#ff8cc6', CANDY = ['#ffffff', '#ffe14d', '#5fd4ff', '#8be36a', '#ff6a4d', '#c79bff'];
const hash = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- the rolling donut: pink icing, sprinkles and a temper
// 'walk' = rolling (as fast as s.vx); 'attack' = it revs up on the spot, then lunges; 'stun' = flat on its back.
function donutroll() {
  const root = grp(), all = grp({ at: [0, 25, 0] }), wheel = grp(), face = grp();
  root.add(all); all.add(wheel, face);
  wheel.add(part(geo('dn-dough', () => new THREE.TorusGeometry(15.5, 9, 10, 24)), DOUGH, SOFT));
  wheel.add(part(geo('dn-icing', () => { const g = new THREE.TorusGeometry(15.5, 7.6, 8, 24); g.scale(1, 1, 0.8); g.translate(0, 0, 4.2); return g; }), ICING, TOY));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3, rr = 22.4 + (i % 2) * 1.2; wheel.add(ball(2.6 + (i % 3) * 0.5, ICING, { ...TOY, seg: 6, s: [1, 1, 0.7], at: [Math.cos(a) * rr, Math.sin(a) * rr, 5] })); } // drips
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + hash(i) * 0.3, dr = (hash(i * 3 + 1) - 0.5) * 9, rr = 15.5 + dr;
    wheel.add(pill(0.8, 2.6, CANDY[i % 6], { rough: 0.35, seg: 4, at: [Math.cos(a) * rr, Math.sin(a) * rr, 4.1 + 0.8 * Math.sqrt(57.7 - dr * dr)], rot: [0, 0, hash(i * 7) * 3.1] }));
  }
  fuse(wheel, 0.5); roundBounds(meshOf(wheel).geometry);
  // its face stays the right way up while the rest of it rolls
  const eyes = eyePair(5, 6, { at: [0, 15, 10.7], turn: 0.2, ly: -0.15 });
  const fb = grp();
  for (const sx of [-1, 1]) {
    fb.add(brow(8.6, 2.4, 2.6, '#7a3d12', [sx * 6.4, 21.6, 10.6], [-0.3, 0, sx * 0.5]));
    fb.add(spike([sx * 2.7, 8.2, 5.5], [sx * 2.7, 2.6, 6.6], 2, '#ffffff', { ...TOY, seg: 6 })); // two teeth in the hole
  }
  face.add(eyes, fuse(fb, 0.5));

  const blink = blinker(eyes), paint = skin(root), track = doing(), strike = striker();
  const f = { seed: Math.random() * 20, spin: 0, st: 0, hurt: 0, go: 0 };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, d = track(s, dt), v = d.act === 'walk' ? Math.abs(s.vx ?? 100) : 0;
    f.st = ease(f.st, d.act === 'stun' ? 1 : 0, 7, dt); f.hurt = ease(f.hurt, d.act === 'hurt' ? 1 : 0, 16, dt); f.go = ease(f.go, clamp(v / 100, 0, 3), 8, dt);
    const [w, k] = strike(d, dt), calm = 1 - f.st;
    f.spin += (v / 25 + w * 18 + k * 26) * dt * calm;
    wheel.rotation.z = -f.spin;
    const lean = lerp(clamp(f.go * 0.14, 0, 0.4) - w * 0.32 + k * 0.5 + Math.sin(t * 2.2) * 0.04, -1.42 + Math.sin(t * 3) * 0.04, f.st);
    const cy = 24.5 * Math.cos(lean) + 9 * Math.abs(Math.sin(lean)) + 0.5; // (so its rim stays on the floor as it tips)
    all.position.set(Math.sin(t * 38) * 1.3 * f.hurt, cy + (Math.abs(Math.sin(f.spin * 1.5)) * 2 * Math.min(1, f.go) + Math.sin(t * 2.6) * 0.5 + w * 1.5) * calm, k * 5 - w * 3);
    all.rotation.set(lean, Math.sin(t * 1.3) * 0.12 * calm, Math.sin(t * 2) * 0.05 * calm + Math.sin(t * 33) * 0.1 * f.hurt);
    all.scale.set(1 + f.hurt * 0.1, 1 - f.hurt * 0.14, 1);
    blink(dt, f.hurt > 0.4, 1 - f.st * 0.65);
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the sprinkler: a cupcake that is a turret (+ what it fires)
// It never walks. 'attack' = it squashes down and leans back to take aim, then springs up as it fires.
function sprinkler() {
  const CUP = '#58c7f5', FROST = '#fff2f8', PINKF = '#ffb7dc', RED = '#f0314e';
  const root = grp(), all = grp(), base = grp(), head = grp({ at: [0, 22, 0] }), hs = grp();
  root.add(all); all.add(base, head); head.add(hs);
  const cup = cyl(21, 15, 24, CUP, { ...TOY, seg: 16, at: [0, 12, 0] }); // a striped paper case
  cup.userData.faces = true; cup.userData.tone = (p, c) => { if (Math.floor(((Math.atan2(p.x, p.z) + Math.PI) / TAU) * 16 + 0.001) % 2) c.set('#eafaff'); };
  base.add(cup); fuse(base, 0.6);
  hs.add(ball(1, FROST, { ...SOFT, seg: 16, s: [22, 10.5, 22], at: [0, 5, 0] }));
  hs.add(ball(1, PINKF, { ...SOFT, seg: 16, s: [17, 9, 17], at: [0, 15, 0] }));
  hs.add(ball(1, FROST, { ...SOFT, seg: 12, s: [11.5, 7.5, 11.5], at: [0, 23.5, 0] }));
  hs.add(cone(6, 7, PINKF, { ...SOFT, seg: 10, at: [0, 30, 0] }));
  hs.add(ball(4.4, RED, { rough: 0.25, seg: 10, at: [0, 33.6, 0] }));
  hs.add(rod([0, 37, 0], [1.8, 41, 0], 0.5, '#3f7a2c', { seg: 4 }));
  for (let i = 0; i < 16; i++) {
    const top = i % 2, a = (i / 16) * TAU + 0.2, e = 0.3 + hash(i) * 0.6, [R, H, cy] = top ? [17, 9, 15] : [22, 10.5, 5];
    if (!top && Math.sin(a) > 0.15) continue; // (not on its face)
    hs.add(pill(0.75, 2.4, CANDY[(i % 5) + 1], { rough: 0.35, seg: 4, at: [Math.cos(a) * Math.cos(e) * R * 1.01, cy + Math.sin(e) * H * 1.01, Math.sin(a) * Math.cos(e) * R * 1.01], rot: [hash(i + 9) * 3, 0, hash(i + 5) * 3] }));
  }
  for (const sx of [-1, 1]) {
    hs.add(brow(8, 2.2, 2.4, '#b0457e', [sx * 7.4, 14.4, 19.6], [-0.5, sx * 0.3, sx * 0.5]));
    hs.add(ball(2.6, '#ff9fc0', { ...SOFT, seg: 6, s: [1, 0.6, 0.3], at: [sx * 14, 3.4, 16.6], rot: [0, sx * 0.7, 0] }));
  }
  fuse(hs, 0.7);
  const eyes = eyePair(4.6, 7.4, { at: [0, 8.2, 20.4], turn: 0.35, ly: -0.1 });
  const nozzle = cyl(2.5, 4.4, 8, '#c9d2e3', { rough: 0.3, metal: 0.6, seg: 8, rot: [Math.PI / 2, 0, 0], at: [0, 2.4, 23.5] }); // its mouth: a piping nozzle
  head.add(eyes, nozzle);

  const blink = blinker(eyes), paint = skin(root), track = doing(), strike = striker();
  const f = { seed: Math.random() * 20, st: 0, hurt: 0 };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, d = track(s, dt);
    f.st = ease(f.st, d.act === 'stun' ? 1 : 0, 6, dt); f.hurt = ease(f.hurt, d.act === 'hurt' ? 1 : 0, 16, dt);
    const [w, k] = strike(d, dt), calm = 1 - f.st, br = Math.sin(t * 2.4) * 0.03 * calm;
    head.scale.set(1 + w * 0.14 - k * 0.1 + f.hurt * 0.1 - br, 1 - w * 0.24 + k * 0.2 - f.hurt * 0.16 - f.st * 0.2 + br * 2, 1 + w * 0.14 - k * 0.1 - br);
    head.rotation.set(-w * 0.22 + k * 0.2 + f.st * 0.2, Math.sin(t * 0.7) * 0.2 * calm * (1 - w) * (1 - k), Math.sin(t * 1.9) * 0.04 * calm + f.st * (0.22 + Math.sin(t * 2.2) * 0.06) + Math.sin(t * 36) * 0.09 * f.hurt);
    nozzle.position.z = 23.5 + w * 1.5 - k * 5; nozzle.scale.setScalar(1 + w * 0.3);
    all.position.y = k * 3;
    all.scale.set(1 + f.hurt * 0.06, 1 - f.hurt * 0.08, 1 + f.hurt * 0.06);
    blink(dt, f.hurt > 0.4, 1 - f.st * 0.7);
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}
/** What the sprinkler fires: a little bundle of bright sprinkles, flying along +z and spinning. */
function shotSprinkle() {
  const root = grp(), g = grp({ at: [0, 6, 0] }); root.add(g);
  [['#ff5fa8', 0, 2.7, 0], ['#ffe14d', -2.5, -1.6, -2], ['#5fd4ff', 2.5, -1.6, 2]].forEach(([c, x, y, z]) => g.add(pill(2.2, 11, c, { rough: 0.3, glow: 0.7, glowColor: '#ffffff', seg: 6, at: [x, y, z], rot: [Math.PI / 2, 0, 0], shadow: false })));
  fuse(g);
  return { root, update(s = {}) { g.rotation.z = (s.t || 0) * 9; } };
}

// ---------------------------------------------------------------- the jelly blob: a wobbly see-through cube of lime jelly that hops
// The game moves it up and down (s.vy, s.onFloor); it stretches in the air and splats when it lands.
function jellyblob() {
  const LIME = '#8dff5a', DARK = '#2c7a1e';
  const root = grp(), all = grp(), wob = grp(), body = grp({ at: [0, 17, 0] }), bits = grp();
  root.add(all); all.add(wob); wob.add(body); wob.matrixAutoUpdate = false;
  body.add(bits);
  // the fruit set inside it, and its face
  bits.add(ball(4.6, '#f0314e', { rough: 0.3, seg: 8, at: [-7, -4, -3] }), ball(3.2, '#5b7cff', { rough: 0.3, seg: 8, at: [5, -9, 3] }), ball(5, '#ffab2e', { rough: 0.4, seg: 8, s: [1, 0.6, 1], at: [7, 5, -6], rot: [0.4, 0, 0.5] }));
  bits.add(arc(4, 1, DARK, { ...TOY, arc: Math.PI, seg: 8, at: [0, -9.6, 18.3] })); // a frown
  bits.add(pill(1.2, 5, '#ffffff', { rough: 0.2, seg: 4, at: [-11, 10, 18.2], rot: [0, 0, 0.7] })); // a shine
  for (const sx of [-1, 1]) bits.add(brow(7.6, 2, 2, DARK, [sx * 7.4, 10.4, 18.6], [0, 0, sx * 0.45]));
  fuse(bits, 0.4);
  const eyes = eyePair(5, 7.4, { at: [0, 2.6, 18.5], turn: 0.1, ly: -0.1 });
  body.add(eyes);
  body.add(part(new RoundedBoxGeometry(36, 32, 36, 3, 9), LIME, { rough: 0.12, opacity: 0.62, glow: 0.35 }));

  const blink = blinker(eyes), paint = skin(root), track = doing(), strike = striker();
  const f = { seed: Math.random() * 20, sq: 0, sv: 0, shx: 0, shv: 0, st: 0, hurt: 0, air: false };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, d = track(s, dt), vy = s.vy || 0, h = Math.min(dt, 0.033), air = s.onFloor === false;
    f.st = ease(f.st, d.act === 'stun' ? 1 : 0, 6, dt); f.hurt = ease(f.hurt, d.act === 'hurt' ? 1 : 0, 16, dt);
    const [w, k] = strike(d, dt), calm = 1 - f.st;
    if (f.air && !air) { f.sv -= 3.4; f.shv += (Math.random() - 0.5) * 3; } // splat
    f.air = air;
    const hop = d.act === 'walk' && !air && !vy ? Math.abs(Math.sin(t * 5)) : 0; // (if the game does not lift it, it bobs by itself)
    const want = (air ? clamp(Math.abs(vy) / 800, 0, 0.25) : 0) + (hop ? (hop - 0.45) * 0.24 : 0) - w * 0.3 + k * 0.25 - f.st * 0.4 - f.hurt * 0.2 + Math.sin(t * 2.7) * 0.03 * calm;
    f.sv += ((want - f.sq) * 240 - f.sv * 9) * h; f.sq += f.sv * h;
    const lean = Math.sin(t * 2.3) * 0.06 * calm + Math.sin(t * 34) * 0.12 * f.hurt;
    f.shv += ((lean - f.shx) * 200 - f.shv * 7) * h; f.shx += f.shv * h;
    const sy = clamp(1 + f.sq, 0.5, 1.5), sxz = 1 / Math.sqrt(sy);
    wob.matrix.set(sxz, clamp(f.shx, -0.3, 0.3), 0, 0, 0, sy, 0, 0, 0, k * 0.5 - w * 0.25 + Math.sin(t * 1.7) * 0.04 * calm, sxz, 0, 0, 0, 0, 1);
    wob.matrixWorldNeedsUpdate = true;
    all.position.y = hop * 6;
    blink(dt, f.hurt > 0.4, 1 - f.st * 0.65);
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the boss: THE GLAZE KING, a giant donut with a crown
// acts: 'idle', 'walk' (waddles on his little feet), 'attack' (hops up with his sceptre, then slams down),
// 'roll' (he spins like a wheel: move him yourself, s.vx sets how fast he turns), 'rain' (shakes his sceptre in the air
// and a fountain of sprinkles pours out of his crown), 'hurt', 'stun', 'defeated' (a bite is missing; he is embarrassed).
function glazeking() {
  const GLAZE = '#8a4fd8', DEEP = '#3d1c75', GOLD = '#ffc93c', CREAM = '#fff3d6', RED = '#f0314e';
  const R = 60, T = 33, GT = 28, CY = 100, BITE0 = -0.36, BITE = 0.72;
  const root = grp(), all = grp(), body = grp({ at: [0, CY, 0] }), wheel = grp(), whole = grp(), bitten = grp(), cuts = grp(), face = grp();
  root.add(all); all.add(body); body.add(wheel, face); wheel.add(whole, bitten, cuts);
  const front = (x, y) => { const dr = Math.hypot(x, y) - R; return Math.max(Math.sqrt(Math.max(0, T * T - dr * dr)), 12 + 0.86 * Math.sqrt(Math.max(0, GT * GT - dr * dr))); }; // how far forward his front is there
  const ring = (rt, arc, zs, zc, seg) => { const g = new THREE.TorusGeometry(R, rt, seg, Math.max(5, Math.round((40 * arc) / TAU)), arc); g.scale(1, 1, zs); g.translate(0, 0, zc); return g; };
  const on = (a) => ((((a - BITE0) % TAU) + TAU) % TAU < BITE ? bitten : whole);
  // most of him, and the piece that gets bitten off at the end
  for (const [g, a0, arc] of [[whole, BITE0 + BITE, TAU - BITE], [bitten, BITE0, BITE]]) {
    g.add(part(ring(T, arc, 1, 0, 14), DOUGH, { ...SOFT, rot: [0, 0, a0] }));
    g.add(part(ring(GT, arc, 0.86, 12, 12), GLAZE, { rough: 0.3, rot: [0, 0, a0] }));
  }
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * TAU + hash(i) * 0.1, dr = (hash(i * 3 + 1) - 0.5) * 42, rr = R + dr;
    on(a).add(pill(1.5, 6, CANDY[i % 6], { rough: 0.35, seg: 4, at: [Math.cos(a) * rr, Math.sin(a) * rr, 11.6 + 0.86 * Math.sqrt(GT * GT - dr * dr)], rot: [0, 0, hash(i * 7) * 3.1] }));
  }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2, rr = R + 27; on(a).add(ball(8 + (i % 3) * 2, GLAZE, { rough: 0.3, seg: 8, s: [1, 1, 0.6], at: [Math.cos(a) * rr, Math.sin(a) * rr, 16] })); }
  fuse(whole, 0.42); fuse(bitten, 0.42); roundBounds(meshOf(whole).geometry);
  for (const [a, dir] of [[BITE0, 1], [BITE0 + BITE, -1]]) { // where the bite was: you see the cake inside
    cuts.add(grp({ at: [Math.cos(a) * R, Math.sin(a) * R, 0], rot: [0, 0, a + Math.PI / 2] },
      part(geo('gk-cut', () => new THREE.CircleGeometry(T, 16)), CRUMB, { ...SOFT, side: 2, rot: [0, Math.PI / 2, 0], at: [dir * 0.2, 0, 0] }),
      part(geo('gk-cut2', () => new THREE.CircleGeometry(GT, 16)), GLAZE, { rough: 0.3, side: 2, rot: [0, Math.PI / 2, 0], s: [0.86, 1, 1], at: [-dir * 0.3, 0, 12] })));
  }
  fuse(cuts); cuts.visible = false;
  // his face
  const eyes = eyePair(15, 19, { at: [0, R + 4, front(0, R + 4) + 1.5], turn: 0.2, ly: -0.2, cross: 0.4, seg: 16 });
  const brows = [-1, 1].map((sx) => { const b = brow(32, 8, 8, DEEP, [sx * 21, R + 19, front(0, R + 4) + 10], [-0.2, 0, sx * 0.45]); b.userData.z0 = b.rotation.z; b.userData.sx = sx; return b; });
  const mo = grp(); // a twirly moustache of icing
  for (const sx of [-1, 1]) mo.add(tube([[0, 36], [sx * 16, 31], [sx * 32, 34], [sx * 43, 42], [sx * 46, 53], [sx * 38, 59], [sx * 31, 53], [sx * 36, 48]].map(([x, y], i) => [x, y, front(x, y) + (i > 4 ? 6 : 3)]), 5, CREAM, { rough: 0.4, seg: 30 }));
  mo.add(ball(7, CREAM, { rough: 0.4, seg: 10, s: [1.3, 0.9, 0.8], at: [0, 37, front(0, 37) + 3] }));
  fuse(mo, 0.4);
  const blush = grp();
  for (const sx of [-1, 1]) blush.add(ball(9, '#ff7fa6', { ...SOFT, seg: 8, s: [1, 0.6, 0.3], at: [sx * 42, R + 14, front(sx * 42, R + 14) + 0.5] }));
  blush.add(ball(5, '#8fd8ff', { rough: 0.2, seg: 8, s: [0.8, 1.3, 0.6], at: [-36, R + 24, front(-36, R + 24) + 3] })); // a drop of sweat
  fuse(blush, 0.6);
  face.add(eyes, ...brows, mo, blush);
  // his crown
  const crown = grp({ at: [0, R + T - 5, 0] });
  crown.add(cyl(27, 23, 14, GOLD, { rough: 0.3, seg: 14, at: [0, 7, 0] }));
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; crown.add(cone(7.5, 15, GOLD, { rough: 0.3, seg: 6, at: [Math.sin(a) * 23.5, 20, Math.cos(a) * 23.5] }), ball(3.4, i % 2 ? '#5fd4ff' : RED, { rough: 0.2, seg: 8, at: [Math.sin(a) * 23.5, 28.5, Math.cos(a) * 23.5] })); }
  crown.add(ball(4.6, RED, { rough: 0.2, seg: 8, s: [1, 1, 0.6], at: [0, 7, 25.4] }));
  fuse(crown, 0.3); body.add(crown);
  // two gloves that float beside him; one holds his candy-cane sceptre
  const glove = () => fuse(grp({}, ball(13, '#ffffff', { ...TOY, seg: 12 }), ball(6, '#ffffff', { ...TOY, seg: 8, at: [0, 8, 9] }), cyl(10, 11, 6, GLAZE, { ...TOY, seg: 10, at: [0, -12, 0] })), 0.5);
  const h1 = grp(), h2 = grp();
  const cane = tube([[0, -72, 0], [0, -20, 0], [0, 40, 0], [0, 64, 0], [4, 78, 0], [14, 86, 0], [25, 80, 0], [28, 68, 0]], 5, '#ffffff', { rough: 0.3, seg: 44 });
  cane.userData.tone = (p, c) => { if (Math.floor((p.y + p.x * 0.5 + 200) / 9) % 2) c.set(RED); };
  h1.add(fuse(grp({}, cane, ball(7, GOLD, { rough: 0.3, seg: 8, at: [0, -74, 0] }), ball(6, GOLD, { rough: 0.3, seg: 8, at: [28, 66, 0] })), 0.3), glove());
  h2.add(glove());
  body.add(h1, h2);
  const fg = new THREE.SphereGeometry(1, 10, 7); fg.scale(15, 8.5, 21);
  const feet = many(fg, mat('#5b2a8f', { rough: 0.5, own: true }), 2); feet.material.userData.mine = true; all.add(feet);
  // the rain of sprinkles
  const NR = 40, rain = many(new THREE.CapsuleGeometry(2.2, 9, 2, 5), mat('#ffffff', { rough: 0.35, own: true }), NR); rain.material.userData.mine = true; rain.castShadow = false;
  for (let i = 0; i < NR; i++) rain.setColorAt(i, CA.set(CANDY[i % 6]));
  all.add(rain);
  const stars = dizzyStars(46, 11, 4); all.add(stars);

  const blink = blinker(eyes), paint = skin(root), track = doing(), strike = striker();
  const f = { seed: Math.random() * 20, spin: 0, ph: 0, st: 0, hurt: 0, go: 0, roll: 0, rain: 0, lose: 0, parked: false };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, d = track(s, dt), a = d.act;
    f.st = ease(f.st, a === 'stun' ? 1 : 0, 6, dt); f.hurt = ease(f.hurt, a === 'hurt' ? 1 : 0, 14, dt); f.go = ease(f.go, a === 'walk' ? 1 : 0, 8, dt);
    f.roll = ease(f.roll, a === 'roll' ? 1 : 0, 6, dt); f.rain = ease(f.rain, a === 'rain' ? 1 : 0, 6, dt); f.lose = ease(f.lose, a === 'defeated' ? 1 : 0, 5, dt);
    const [w, k] = strike(d, dt), calm = (1 - f.st) * (1 - f.lose), sad = Math.max(f.lose, f.hurt, f.st * 0.6);
    // rolling: the ring turns under his face, and he comes back upright afterwards
    if (a === 'roll') f.spin += Math.max(6, Math.abs(s.vx ?? 0) / 93) * dt; else f.spin = ease(f.spin, Math.round(f.spin / TAU) * TAU, 6, dt);
    wheel.rotation.z = -f.spin;
    f.ph += dt * (3 + f.go * 5);
    const wad = Math.sin(f.ph) * f.go, shake = Math.sin(t * 31) * (f.hurt * 0.06 + f.rain * 0.025), sq = k * 0.16 + f.hurt * 0.08 + f.lose * 0.05 - w * 0.06;
    body.scale.set(1 + sq * 0.7, 1 - sq, 1);
    body.position.set(wad * 5 + shake * 40, CY - sq * (R + T) + Math.abs(Math.sin(f.ph)) * 5 * f.go + Math.abs(Math.sin(t * 9)) * 7 * f.roll + Math.sin(t * 1.8) * 2 * calm + w * 26 * (1 - k), 0);
    body.rotation.set(-w * 0.2 + k * 0.2 + f.roll * 0.08 + f.lose * 0.08, Math.sin(t * 0.8) * 0.1 * calm * (1 - f.roll), wad * 0.07 + shake + Math.sin(t * 2.4) * 0.09 * f.st - f.lose * 0.05);
    cuts.visible = f.lose > 0.35; bitten.visible = !cuts.visible;
    // his face: cross most of the time, sorry for himself when he is beaten
    brows.forEach((b) => { b.rotation.z = b.userData.z0 - b.userData.sx * sad * 0.85; b.position.y = R + 19 + sad * 7; });
    blush.scale.setScalar(Math.max(0.001, f.lose)); blush.visible = f.lose > 0.05;
    eyes.position.y = R + 4 - f.lose * 3;
    blink(dt, f.hurt > 0.4, 1 - Math.max(f.st * 0.6, f.lose * 0.35));
    crown.position.set(f.lose * 17, R + T - 5 + Math.abs(Math.sin(t * 9 + 1)) * 9 * f.roll + k * 5 - f.lose * 5 + f.rain * (2 + Math.sin(t * 20) * 1.5), 0);
    crown.rotation.set(0, Math.sin(t * 0.8) * 0.1 * calm, -f.lose * 0.5 + Math.sin(t * 2.4 + 1) * 0.12 * f.st + Math.sin(t * 8) * 0.06 * f.roll);
    // his hands
    const sw = Math.sin(f.ph), up = Math.max(w * (1 - k), f.rain), wave = Math.sin(t * 11) * f.rain;
    h1.position.set(-112 + up * 16 + f.lose * 6, -18 + Math.sin(t * 1.9) * 3 * calm + up * 62 + f.rain * 14 - k * 22 - f.lose * 34 - f.st * 16, 22 + sw * 8 * f.go + k * 26);
    h1.rotation.set(-w * 0.3 * (1 - k) + k * 1.15 + f.lose * 1.3 + f.st * 0.5, 0, wave * 0.3 - f.rain * 0.25 + Math.sin(t * 1.3) * 0.05 * calm);
    h2.position.set(108 - up * 14 - f.lose * 26, -8 + Math.sin(t * 1.9 + 2) * 3 * calm + up * 70 - k * 30 + f.lose * 92 - f.st * 20 - f.roll * 6, 24 - sw * 8 * f.go + k * 20 - f.lose * 24);
    h2.rotation.set(k * 0.8, 0, -up * 0.5 - wave * 0.35 - f.lose * 0.9 - f.st * 0.4);
    for (let i = 0; i < 2; i++) { const p = f.ph + i * Math.PI, tuck = 1 - f.roll; put(feet, i, (i ? 1 : -1) * 32, 8 + Math.max(0, Math.sin(p)) * 8 * f.go + w * 10 * (1 - k), 10 + Math.cos(p) * 10 * f.go, -Math.max(0, Math.sin(p)) * 0.4 * f.go, (i ? 1 : -1) * 0.25, 0, Math.max(0.001, tuck)); }
    moved(feet);
    if (f.rain > 0.02) {
      f.parked = false;
      for (let i = 0; i < NR; i++) {
        const u = (t * 0.85 + hash(i) * 7) % 1, ang = hash(i * 5 + 2) * TAU + Math.floor(t * 0.85 + hash(i) * 7) * 2.4, far = (30 + hash(i * 9 + 4) * 150) * u;
        put(rain, i, Math.sin(ang) * far, CY + R + T + 20 + 320 * u - 535 * u * u, Math.cos(ang) * far, u * 9 + i, ang, 1.2, f.rain * Math.min(1, u * 8, (1 - u) * 6));
      }
      moved(rain);
    } else if (!f.parked) { f.parked = true; for (let i = 0; i < NR; i++) put(rain, i, 0, CY, 0, 0, 0, 0, 0.001); moved(rain); }
    stars.visible = f.st > 0.3; stars.scale.setScalar(Math.max(0.01, f.st)); stars.position.set(body.position.x, 205 + 30 * f.st, 0); stars.rotation.y = t * 3.2;
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ================================================================ THE CLOCKWORK UNIVERSE
const gearPts = (n, ro, ri) => { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, da = TAU / n; for (const [k, r] of [[0, ri], [0.14, ro], [0.44, ro], [0.58, ri]]) p.push([Math.cos(a + da * k) * r, Math.sin(a + da * k) * r]); } return p; };
const circlePts = (r, n = 14) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r]);

// ---------------------------------------------------------------- the cog: a grumpy gear on two stubby legs
// Its teeth tick round its face like a clock; 'attack' = it winds itself backwards, then lunges; 'stun' = it sits down, stopped.
function cog() {
  const BR = '#e0a53a', BRD = '#b87a22', STEEL = '#8291b3', DIALC = '#fff0cf', BOOT = '#4a3324';
  const root = grp(), all = grp({ at: [0, 31, 0] }), hub = grp();
  root.add(all);
  const gear = slab(gearPts(10, 25, 20), 9, BR, { ...BRASS, bevel: 1, holes: [circlePts(11.5)] });
  const small = slab(gearPts(7, 9, 6.4), 5, BRD, { ...BRASS, bevel: 0.8, holes: [circlePts(2.4, 8)], at: [16.5, 18.5, -7.5] });
  roundBounds(gear.geometry); roundBounds(small.geometry);
  hub.add(cyl(12.5, 12.5, 12, STEEL, { ...TOY, seg: 16, rot: [Math.PI / 2, 0, 0] }), cyl(10.6, 10.6, 1, DIALC, { ...TOY, seg: 16, rot: [Math.PI / 2, 0, 0], at: [0, 0, 6.1] }));
  hub.add(arc(3.3, 0.8, INK, { ...TOY, arc: Math.PI, seg: 8, at: [0, -7.4, 6.9] }));
  for (const sx of [-1, 1]) hub.add(brow(6.4, 1.7, 1.6, INK, [sx * 4.6, 6.6, 7.4], [0, 0, sx * 0.5]), ball(1.2, BRD, { ...TOY, seg: 6, at: [sx * 9, -5.5, 6.4] }));
  fuse(hub, 0.45);
  const eyes = eyePair(3.9, 4.5, { at: [0, 1.2, 7.3], turn: 0.1, ly: -0.1, seg: 10 });
  hub.add(eyes);
  all.add(gear, small, hub);
  const legs = pills(2, STEEL, { rough: 0.45, seg: 6 }, 4); root.add(legs);
  const bg = new THREE.SphereGeometry(1, 8, 6); bg.scale(4.6, 3.6, 6.4);
  const boots = many(bg, mat(BOOT, { rough: 0.6, own: true }), 2); boots.material.userData.mine = true; root.add(boots);

  const blink = blinker(eyes), paint = skin(root), track = doing(), strike = striker();
  const f = { seed: Math.random() * 20, ph: 0, roll: 0, tk: 0, st: 0, hurt: 0, go: 0 };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, d = track(s, dt), v = d.act === 'walk' ? Math.abs(s.vx ?? 95) : 0;
    f.st = ease(f.st, d.act === 'stun' ? 1 : 0, 7, dt); f.hurt = ease(f.hurt, d.act === 'hurt' ? 1 : 0, 16, dt); f.go = ease(f.go, v > 1 ? 1 : 0, 9, dt);
    const [w, k] = strike(d, dt), calm = 1 - f.st;
    f.ph += (dt * v) / 11; f.roll += (v / 25 - w * 12 + k * 30) * dt * calm; f.tk += dt * 2 * calm;
    const tick = (Math.floor(f.tk) + sstep(0, 0.22, f.tk % 1)) * (TAU / 20); // the teeth go round in ticks
    gear.rotation.z = -(f.roll + tick); small.rotation.z = (f.roll + tick) * (10 / 7) + 0.2;
    const sit = f.st * 6, step = Math.abs(Math.sin(f.ph)) * 1.6 * f.go;
    all.position.set(Math.sin(t * 38) * 1.2 * f.hurt, 31 + step - sit + Math.sin(t * 2.2) * 0.4 * calm + w * 1.5, k * 6 - w * 3.5);
    all.rotation.set(f.go * 0.08 - w * 0.25 + k * 0.35, Math.sin(t * 0.9) * 0.1 * calm, Math.sin(f.ph) * 0.07 * f.go + f.st * 0.22 + Math.sin(t * 33) * 0.09 * f.hurt);
    all.scale.set(1 + f.hurt * 0.08, 1 - f.hurt * 0.1, 1);
    for (let i = 0; i < 2; i++) {
      const sx = i ? 1 : -1, p = f.ph + i * Math.PI, lift = Math.max(0, Math.sin(p)) * 4.5 * f.go, fz = Math.cos(p) * 6 * f.go + f.st * 9 + 3;
      seg(legs, i, sx * 8, all.position.y - 16, -4, sx * (8 + f.st * 3), 4.5 + lift, fz - 2, 2.2);
      put(boots, i, sx * (8 + f.st * 3), 3.6 + lift, fz, -f.st * 0.5, sx * (0.15 + f.st * 0.4), 0);
    }
    moved(legs); moved(boots);
    blink(dt, f.hurt > 0.4, 1 - f.st * 0.7);
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the clock bat: a flying pocket watch with wings of clock hands
// 'fly' (and 'idle', 'walk') = flapping; 'attack' = wings up high, then it swoops forward; 'stun' = wings hang, it swings like a pendulum.
function clockbat() {
  const GOLD = '#f2b632', GOLDD = '#c98a1c', DIALC = '#fff3d8', HAND = '#2f2a4a';
  const root = grp(), all = grp({ at: [0, 20, 0] }), body = grp();
  root.add(all); all.add(body);
  body.add(cyl(13, 13, 8, GOLD, { rough: 0.3, seg: 18, rot: [Math.PI / 2, 0, 0] }), cyl(10.8, 10.8, 1, DIALC, { ...TOY, seg: 18, rot: [Math.PI / 2, 0, 0], at: [0, 0, 4.1] }));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; body.add(box(i % 3 ? 0.7 : 1.2, i % 3 ? 1.6 : 2.6, 0.5, HAND, { ...TOY, at: [Math.sin(a) * 9.1, Math.cos(a) * 9.1, 4.6], rot: [0, 0, -a] })); }
  body.add(cyl(2.6, 2.6, 4, GOLDD, { rough: 0.3, seg: 8, at: [0, 14.6, 0] }), arc(3, 0.9, GOLDD, { rough: 0.3, seg: 10, at: [0, 18.6, 0] })); // the winder and its ring
  body.add(arc(2.7, 0.7, HAND, { ...TOY, arc: Math.PI, seg: 8, at: [0, -6.6, 4.8] }));
  for (const sx of [-1, 1]) body.add(brow(7, 1.5, 1.2, HAND, [sx * 4.5, 6.8, 5.2], [0, 0, sx * 0.5]));
  fuse(body, 0.35);
  const eyes = eyePair(3.6, 4.3, { at: [0, 1.6, 5], turn: 0.1, ly: -0.1, seg: 10 });
  body.add(eyes);
  // each wing is three clock hands, fanned out
  const hand = (L) => [[0, -1.1], [L * 0.55, -1.1], [L * 0.6, -2.7], [L, 0], [L * 0.6, 2.7], [L * 0.55, 1.1], [0, 1.1]];
  const wings = [-1, 1].map((sx) => {
    const g = grp({ at: [sx * 11, 2, -1.5] });
    [[20, 0.5], [18, 0.02], [14, -0.46]].forEach(([L, a]) => g.add(slab(hand(L), 1.4, HAND, { ...TOY, bevel: 0.3, rot: [0, 0, sx > 0 ? a : Math.PI - a] })));
    g.add(ball(2.6, GOLDD, { rough: 0.3, seg: 6 }));
    all.add(fuse(g, 0.4));
    return g;
  });
  const chain = many(new THREE.SphereGeometry(1.4, 6, 4), mat(GOLDD, { rough: 0.3, own: true }), 3); chain.material.userData.mine = true; all.add(chain);

  const blink = blinker(eyes), paint = skin(root), track = doing(), strike = striker();
  const f = { seed: Math.random() * 20, fl: 0, st: 0, hurt: 0, lag: 0 };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, d = track(s, dt), v = clamp((s.vx || 0) / 140, 0, 1);
    f.st = ease(f.st, d.act === 'stun' ? 1 : 0, 6, dt); f.hurt = ease(f.hurt, d.act === 'hurt' ? 1 : 0, 16, dt);
    const [w, k] = strike(d, dt), calm = 1 - f.st;
    f.fl += dt * (13 + v * 5) * calm * (1 - w);
    const swing = Math.sin(t * 2.3) * 0.32 * f.st, flap = lerp(Math.sin(f.fl) * 0.6 + 0.1, 0.85, w) * (1 - k) - k * 0.5 - f.st * 1.0 + Math.sin(t * 30) * 0.2 * f.hurt;
    all.position.set(Math.sin(t * 36) * 1.2 * f.hurt, 20 + Math.sin(f.fl + 1.4) * 1.3 * calm + w * 2.5 - k * 2 - f.st * 2, k * 8 - w * 4);
    all.rotation.set(v * 0.25 - w * 0.4 + k * 0.6 + Math.sin(t * 1.3) * 0.05, Math.sin(t * 0.9) * 0.12 * calm, swing + Math.sin(t * 33) * 0.1 * f.hurt);
    wings[0].rotation.set(0, -k * 0.5 + w * 0.2, -flap); wings[1].rotation.set(0, k * 0.5 - w * 0.2, flap);
    f.lag = ease(f.lag, all.rotation.z * 1.5 + Math.sin(t * 2.9) * 0.2, 5, dt);
    for (let i = 0; i < 3; i++) put(chain, i, Math.sin(f.lag) * (i + 1) * 2.4 * -1, -13.4 - i * 2.5, -2 - v * (i + 1) * 1.5);
    moved(chain);
    blink(dt, f.hurt > 0.4 || f.st > 0.6, 1);
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the wind-up soldier: a tin toy with a big key in its back
// 'walk' = a stiff toy march; 'attack' = it lifts a boot and its arms, then stamps; 'stun' = wound down: slumped
// forward with its key stopped (the key spins fast for a moment when it wakes).
function windup() {
  const RED = '#e23a3a', BLUE = '#2b4fa8', BLACK = '#23202e', SKIN = '#ffd9b0', GOLD = '#f5c542', WHITE = '#f6f3ea';
  const root = grp(), all = grp(), upper = grp({ at: [0, 27, 0] }), top = grp();
  root.add(all); all.add(upper); upper.add(top);
  top.add(rbox(22, 26, 14, RED, { r: 3, at: [0, 13, 0] }), rbox(23, 3.4, 15, WHITE, { r: 1, at: [0, 3.4, 0] }), box(4.6, 4.6, 1.5, GOLD, { ...TOY, at: [0, 3.4, 7.4] }));
  for (const sx of [-1, 1]) {
    top.add(box(3, 27, 1.2, WHITE, { ...TOY, at: [0, 14.5, 7], rot: [0, 0, sx * 0.62] })); // crossed straps
    top.add(ball(4.6, GOLD, { ...TOY, seg: 8, s: [1.2, 0.6, 1], at: [sx * 11.5, 26, 0] })); // epaulettes
    top.add(ball(2.2, '#ff8f8f', { ...SOFT, seg: 6, s: [1, 1, 0.4], at: [sx * 5.6, 33.4, 7] }));
    top.add(pill(1.1, 3.4, BLACK, { ...TOY, seg: 6, at: [sx * 2.9, 32, 8.7], rot: [0, 0, Math.PI / 2 + sx * 0.4] })); // moustache
    top.add(brow(4.8, 1.3, 1.4, BLACK, [sx * 4, 40, 7.6], [0, 0, sx * 0.45]));
  }
  top.add(cyl(3.4, 3.4, 4, SKIN, { ...TOY, seg: 8, at: [0, 27.5, 0] }), ball(9, SKIN, { ...TOY, seg: 14, at: [0, 36, 0] }), ball(1.5, '#ffb98c', { ...TOY, seg: 6, at: [0, 34.6, 9] }));
  top.add(cyl(8.6, 8.2, 12, BLACK, { ...TOY, seg: 14, at: [0, 48, 0] }), cyl(10.6, 10.6, 1.2, BLACK, { ...TOY, seg: 14, at: [0, 42.4, 2.6] }), box(5, 5, 1, GOLD, { ...TOY, at: [0, 48, 8.4] }), ball(3, RED, { ...TOY, seg: 8, s: [0.8, 1.3, 0.8], at: [0, 56.4, 0] }));
  fuse(top, 0.5);
  const eyes = eyePair(2.9, 3.6, { at: [0, 37, 8], turn: 0.25, ly: -0.1, seg: 10 });
  top.add(eyes);
  const arms = [-1, 1].map((sx) => { const g = grp({ at: [sx * 13.4, 24, 0] }, pill(2.7, 12, RED, { ...TOY, seg: 6, at: [0, -7.5, 0] }), cyl(3.1, 3.1, 2.4, GOLD, { ...TOY, seg: 8, at: [0, -14.4, 0] }), ball(3.3, WHITE, { ...TOY, seg: 8, at: [0, -17.6, 0] })); upper.add(fuse(g, 0.5)); return g; });
  const legs = [-1, 1].map((sx) => { const g = grp({ at: [sx * 5.4, 28, 0] }, pill(3.3, 13, BLUE, { ...TOY, seg: 8, at: [0, -11, 0] }), rbox(7.6, 8, 12.5, BLACK, { r: 2.4, at: [0, -24, 2] })); all.add(fuse(g, 0.5)); return g; });
  // the key in its back
  const key = grp({ at: [0, 14, -7] }, rod([0, 0, 0], [0, 0, -7], 1.4, GOLD, { ...BRASS, seg: 6 }));
  for (const sx of [-1, 1]) key.add(arc(4.6, 1.5, GOLD, { ...BRASS, seg: 10, at: [sx * 5.2, 0, -8.4] }));
  upper.add(fuse(key));

  const blink = blinker(eyes), paint = skin(root), track = doing(), strike = striker();
  const f = { seed: Math.random() * 20, ph: 0, key: 0, st: 0, hurt: 0, go: 0, look: 0, rew: 0 };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, d = track(s, dt), v = d.act === 'walk' ? Math.abs(s.vx ?? 80) : 0;
    if (d.prev === 'stun' && d.act !== 'stun' && d.since < 0.05) f.rew = 1; // it is wound up again
    f.rew = Math.max(0, f.rew - dt * 1.4);
    f.st = ease(f.st, d.act === 'stun' ? 1 : 0, 5, dt); f.hurt = ease(f.hurt, d.act === 'hurt' ? 1 : 0, 16, dt); f.go = ease(f.go, v > 1 ? 1 : 0, 10, dt);
    const [w, k] = strike(d, dt), calm = 1 - f.st;
    f.ph += (dt * v) / 9; f.key += dt * (2.4 + f.go * 5 + w * 9 + f.rew * 22) * (d.act === 'stun' ? 0 : 1);
    key.rotation.z = f.key;
    const sw = Math.sin(f.ph) * 0.75 * f.go, slump = f.st * 0.95;
    f.look = ease(f.look, Math.round(Math.sin(t * 0.8) * 2) * 0.16 * calm * (1 - f.go), 10, dt); // it looks about in little clicks
    all.position.set(Math.sin(t * 38) * 1.2 * f.hurt, Math.abs(Math.sin(f.ph)) * 1.3 * f.go - k * 1.5, -f.hurt * 3);
    all.rotation.set(-f.hurt * 0.14, 0, Math.sin(f.ph) * 0.07 * f.go + Math.sin(t * 33) * 0.06 * f.hurt);
    all.scale.set(1 + k * 0.06, 1 - k * 0.08, 1 + k * 0.06);
    upper.rotation.set(slump - w * 0.16 + k * 0.28 + f.go * 0.05, f.look, Math.sin(t * 1.5) * 0.02 * calm);
    legs[0].rotation.x = -sw - w * 1.2 * (1 - k); legs[1].rotation.x = sw;
    legs[0].position.y = 28 + w * 2 * (1 - k);
    arms[0].rotation.set(sw * 0.9 - w * 2.5 * (1 - k * 0.7) - slump * 0.9, 0, -0.06 - f.st * 0.1);
    arms[1].rotation.set(-sw * 0.9 - w * 2.5 * (1 - k * 0.7) - slump * 0.9, 0, 0.06 + f.st * 0.1);
    blink(dt, f.hurt > 0.4 || f.st > 0.5, 1);
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the boss: TIME TERRY, the time creature, in 3D
// He floats: his tail of smoke touches the floor. A cracked clock for a head, horns, an hourglass in his chest.
// acts: 'idle' (a little broken clock turns above his claws), 'walk' (glides), 'cast' or 'attack' (arms up, claws glow,
// the clock blazes; in 'cast' his right arm throws 0.45 s after it starts: send the shot_hand then), 'fold' (arms wide,
// the clock face spins fast), 'hurt', 'stun', 'defeated' (his clock stops, then with a tick he shrinks to pocket size).
const TT = { TE: '#1f9390', TEL: '#52d0c2', TED: '#146670', TEK: '#0c4350', TEG: '#c4fff2', SH: '#3a2c66', SHD: '#261c4a', DIAL: '#101828', HORN: '#6a46b0', HORND: '#44287c', EYE: '#ff2e4e', CLAW: '#e4dcf8', CAPE: '#531a70' };
function terry() {
  const { TE, TEL, TED, TEK, TEG, SH, SHD, DIAL, HORN, HORND, EYE, CLAW, CAPE } = TT;
  const root = grp(), all = grp(), bodyG = grp({ at: [0, 122, 0] }), head = grp({ at: [0, 58, 6] });
  root.add(all); all.add(bodyG);
  // his cloak, ragged at the hem
  const cloak = grp({ at: [0, 30, -17] }, slab([[-30, 0], [30, 0], [52, -70], [40, -92], [29, -76], [17, -98], [5, -80], [-7, -100], [-19, -78], [-33, -94], [-52, -70]], 3, CAPE, { rough: 0.8, bevel: 0.8 }));
  for (const sx of [-1, 1]) cloak.add(spike([sx * 20, -4, 4], [sx * 36, 30, -2], 10, CAPE, { rough: 0.8, seg: 6 }));
  bodyG.add(fuse(cloak));
  // his body
  const ts = grp();
  const chest = ball(1, TE, { ...TOY, seg: 20, s: [36, 40, 27] });
  chest.userData.tone = (p, c) => { if (p.y < -0.5) c.set(SH); else if (p.z > 0.4 && Math.abs(p.x) < 0.66) c.set(TEL); };
  ts.add(chest);
  for (const sx of [-1, 1]) ts.add(ball(13, TED, { ...TOY, seg: 12, at: [sx * 33, 26, 0] }));
  ts.add(arc(30, 3.4, TEK, { ...TOY, seg: 22, round: 6, rot: [Math.PI / 2, 0, 0], s: [1, 0.75, 1], at: [0, -22, 0] })); // a spiked band
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.35, c = Math.sin(a), q = Math.cos(a); ts.add(spike([c * 31, -22, q * 23], [c * 40, -21, q * 30], 2.8, '#aab9d6', { ...TOY, seg: 6 })); }
  for (const y of [13.5, -13.5]) ts.add(rbox(22, 3.4, 6, TEK, { r: 1, at: [0, y + 2, 26.5] })); // the frame of his hourglass
  for (const sx of [-1, 1]) ts.add(rod([sx * 9.5, -11, 27], [sx * 9.5, 15, 27], 0.9, TEK, { seg: 5 }));
  bodyG.add(fuse(ts, 0.5));
  const sandM = glowm(TEG, 1.2);
  bodyG.add(cone(8.4, 12.5, TEG, { mat: sandM, seg: 10, at: [0, 8.4, 27], rot: [Math.PI, 0, 0], shadow: false }), cone(8.4, 12.5, TEG, { mat: sandM, seg: 10, at: [0, -4.4, 27], shadow: false }));
  // his head: a cracked clock with horns
  const hs = grp();
  hs.add(cyl(34, 34, 16, TED, { ...TOY, seg: 28, rot: [Math.PI / 2, 0, 0] }), part(geo('tt-rim', () => new THREE.TorusGeometry(33, 4, 6, 28)), TE, { ...TOY, at: [0, 0, 8] }), cyl(30.5, 30.5, 1, DIAL, { rough: 0.35, seg: 28, rot: [Math.PI / 2, 0, 0], at: [0, 0, 8.4] }));
  for (const sx of [-1, 1]) hs.add(spike([sx * 22, 22, 0], [sx * 42, 42, 0], 9.5, HORN, { ...TOY, seg: 8 }), spike([sx * 38.5, 37, 0], [sx * 39, 57, 0], 6, HORND, { ...TOY, seg: 8 }));
  head.add(fuse(hs, 0.5));
  const lit = (g) => { fuse(g); const m = meshOf(g).material; m.userData.g0 = m.emissiveIntensity; return m; };
  const ticks = grp({ at: [0, 0, 9.2] });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ticks.add(box(i % 3 ? 1.6 : 2.6, i % 3 ? 4.5 : 7, 0.8, TEG, { glow: 1.5, at: [Math.sin(a) * 25.5, Math.cos(a) * 25.5, 0], rot: [0, 0, -a], shadow: false })); }
  const grin = grp({ at: [0, 0, 9.3] });
  grin.add(slab([[-18, -9], [-12, -13.5], [-8, -10], [-4, -15], [0, -11], [4, -15], [8, -10], [12, -13.5], [18, -9], [13, -18], [8, -16], [4, -20.5], [0, -17], [-4, -20.5], [-8, -16], [-13, -18]], 1, TEG, { glow: 1.5, bevel: 0.2, shadow: false }));
  grin.add(...zigzag([[8, 28], [13, 21], [9, 16], [15, 10], [12, 5]], 0.7, TEG, { glow: 1.5, shadow: false })); // the crack in the glass
  const eyesG = grp({ at: [0, 8, 9.3] });
  for (const sx of [-1, 1]) eyesG.add(slab([[sx * 4, -2], [sx * 20, 8], [sx * 21.5, 1], [sx * 8, -6.5]], 1, EYE, { glow: 1.1, bevel: 0.2, shadow: false }));
  const tickM = lit(ticks), grinM = lit(grin), eyeM = lit(eyesG);
  const handM = glowm(TEL, 0.9);
  const hourH = slab([[-1.3, -2], [1.3, -2], [1.3, 6], [2.6, 6.5], [0, 10.5], [-2.6, 6.5], [-1.3, 6]], 1, TEL, { mat: handM, bevel: 0.2, at: [0, 0, 10.2], shadow: false });
  const minH = slab([[-1, -2.5], [1, -2.5], [1, 9.5], [2.2, 10], [0, 14.5], [-2.2, 10], [-1, 9.5]], 1, TEL, { mat: handM, bevel: 0.2, at: [0, 0, 11], shadow: false });
  head.add(ticks, grin, eyesG, hourH, minH);
  bodyG.add(head);
  // arms of smoke that end in claws
  const AREF = new THREE.Vector3(0.35, 0.5, -0.8).normalize(), cS = new THREE.Color(SH), cD = new THREE.Color(SHD);
  const arms = [0, 1].map(() => { const a = flexTube(10, 8, { rough: 0.75, color: (u, an, c) => c.copy(cD).lerp(cS, u) }); bodyG.add(a.mesh); return a; });
  const clawMs = [];
  const hands = [1, -1].map((sx) => {
    const g = grp(), cl = grp();
    g.add(fuse(grp({}, ball(9.5, SH, { rough: 0.75, seg: 10 }), arc(8.6, 2.4, TEK, { ...TOY, seg: 12, rot: [Math.PI / 2, 0, 0], at: [0, -5, 0] })), 0.7));
    for (const dx of [-1, 0, 1]) cl.add(spike([dx * 5.5, 4, 2], [dx * 9.5, 19, 6], 2.9, CLAW, { rough: 0.3, glow: 0.5, seg: 6, shadow: false }));
    clawMs.push(lit(cl)); g.add(cl); bodyG.add(g);
    return g;
  });
  // the little broken clock that turns above his claws
  const prop = grp({ at: [0, -8, 42] });
  prop.add(cyl(8, 8, 2.6, TED, { ...TOY, seg: 14, rot: [Math.PI / 2, 0, 0] }), cyl(6.6, 6.6, 0.6, DIAL, { rough: 0.35, seg: 14, rot: [Math.PI / 2, 0, 0], at: [0, 0, 1.4] }), cyl(6.6, 6.6, 0.6, DIAL, { rough: 0.35, seg: 14, rot: [Math.PI / 2, 0, 0], at: [0, 0, -1.4] }));
  for (const z of [1.9, -1.9]) prop.add(box(1, 5, 0.5, TEG, { glow: 1.4, at: [0, 2, z], shadow: false }), box(3.6, 1, 0.5, TEG, { glow: 1.4, at: [1.6, 0, z], shadow: false }));
  fuse(prop); bodyG.add(prop);
  // his tail of smoke, down to the floor
  const tail = flexTube(18, 10, { rough: 0.8, color: (u, an, c) => c.copy(cS).lerp(cD, u * 0.7) }); all.add(tail.mesh);
  const NP = 8, puffs = many(new THREE.SphereGeometry(1, 7, 5), mat(SH, { rough: 0.85, opacity: 0.7, own: true }), NP); puffs.material.userData.mine = true; puffs.castShadow = false; all.add(puffs);
  const stars = dizzyStars(44, 10, 4); all.add(stars);
  const L = lamp(TEG, 0.5, 150, { at: [0, 182, 80] }); all.add(L);

  const paint = skin(root), track = doing(), strike = striker();
  const f = { seed: Math.random() * 20, tt: 0, st: 0, hurt: 0, go: 0, up: 0, wide: 0, lose: 0, sc: 1, hm: 0, glow: 0.6, kick: 0, ticked: false };
  // arm poses for his left arm (the right one is mirrored): elbow x, y, z, hand x, y, z
  const P = { idle: [42, -4, 14, 17, -15, 40], up: [50, 30, 4, 40, 60, 10], thr: [36, 18, 30, 14, 16, 64], wide: [52, 20, 0, 63, 32, 6], droop: [44, -10, 4, 46, -44, 8], hurt: [52, 20, -6, 58, 46, -4] }, pose = new Float32Array(6);
  function arm(i, wts, t) {
    const sx = i ? -1 : 1;
    let sum = 0; pose.fill(0);
    for (const k in wts) { const w = wts[k]; if (w > 0) { sum += w; for (let j = 0; j < 6; j++) pose[j] += P[k][j] * w; } }
    const rest = Math.max(0, 1 - sum), tot = sum + rest;
    for (let j = 0; j < 6; j++) pose[j] = (pose[j] + P.idle[j] * rest) / tot;
    const sway = Math.sin(t * 1.7 + i * 2) * 2;
    arms[i].bend([[sx * 35, 27, 0], [sx * pose[0], pose[1] + sway, pose[2]], [sx * pose[3], pose[4] + sway * 1.5, pose[5]]], (u) => lerp(10.5, 6.5, u), AREF, true);
    arms[i].ring(arms[i].n);
    hands[i].position.copy(VD); hands[i].quaternion.setFromUnitVectors(UP, VA);
  }
  function update(s = {}, dt = 0.016) {
    const d = track(s, dt), a = d.act, lost = a === 'defeated';
    if (!(lost && d.since < 0.75)) f.tt += dt * (lost ? 0.25 : 1); // (when he is beaten, time stops for him)
    const t = (s.t || 0) * 0 + f.tt + f.seed;
    f.st = ease(f.st, a === 'stun' ? 1 : 0, 6, dt); f.hurt = ease(f.hurt, a === 'hurt' ? 1 : 0, 14, dt); f.go = ease(f.go, a === 'walk' ? 1 : 0, 6, dt);
    f.up = ease(f.up, a === 'cast' || a === 'attack' ? 1 : 0, 9, dt); f.wide = ease(f.wide, a === 'fold' ? 1 : 0, 7, dt); f.lose = ease(f.lose, lost ? 1 : 0, 5, dt);
    const [w, k] = a === 'cast' ? swing(d.since, 0.45, 0.13, 0.1) : strike(d, dt), calm = (1 - f.st) * (1 - f.lose);
    // "tick": the moment his clock stops for good
    if (lost && d.since >= 0.55 && !f.ticked) { f.ticked = true; f.kick = 1; f.hm += TAU / 60; }
    if (!lost) f.ticked = false;
    f.kick = Math.max(0, f.kick - dt * 5);
    f.sc = ease(f.sc, lost && d.since > 0.75 ? 0.14 : 1, lost ? 7 : 4, dt);
    all.scale.setScalar(f.sc);
    const bob = Math.sin(t * 1.6) * 4 * calm;
    bodyG.position.set(Math.sin(t * 0.7) * 3 * calm + Math.sin(t * 36) * 2.5 * f.hurt, 122 + bob + f.wide * 6 - f.st * 8 - f.lose * 10 + w * 3, -f.hurt * 9 - w * 5 + k * 8);
    bodyG.rotation.set(f.go * 0.2 - w * 0.14 + k * 0.2 - f.wide * 0.12 - f.hurt * 0.3 + f.st * 0.2 + f.lose * 0.15, Math.sin(t * 0.5) * 0.08 * calm - k * 0.25, Math.sin(t * 0.9) * 0.03 + Math.sin(t * 2.2) * 0.07 * f.st);
    head.rotation.set(Math.sin(t * 1.1) * 0.05 * calm + f.st * 0.25 + f.lose * 0.3 - f.wide * 0.1, Math.sin(t * 0.6) * 0.12 * calm, Math.sin(t * 2.2 + 1) * 0.16 * f.st + Math.sin(t * 40) * 0.07 * f.hurt + f.kick * 0.22);
    // the clock: its hands tick, whirl when he casts, spin when he folds time, swing loose when he is dizzy
    if (!lost) f.hm += dt * (f.up * 7 + f.wide * 32 + f.hurt * 20);
    const sec = Math.floor(t) + sstep(0, 0.18, t % 1), ang = sec * (TAU / 12) * calm + f.hm + Math.sin(t * 3) * 0.6 * f.st;
    minH.rotation.z = -ang; hourH.rotation.z = -ang / 12 - 0.9;
    ticks.rotation.z = -f.hm * 0.35;
    f.glow = ease(f.glow, lost ? 0.1 : a === 'stun' ? 0.3 : 0.62 + f.up * 0.5 + k * 0.5 + f.wide * (0.75 + Math.sin(t * 14) * 0.2) + Math.sin(t * 2.6) * 0.08, 8, dt);
    const fl = a === 'stun' && Math.sin(t * 23) > 0.6 ? 0.4 : 1, gl = f.glow * fl;
    tickM.emissiveIntensity = tickM.userData.g0 * gl; grinM.emissiveIntensity = grinM.userData.g0 * gl; eyeM.emissiveIntensity = eyeM.userData.g0 * Math.min(1.25, gl * 1.3);
    handM.emissiveIntensity = 0.45 * gl + 0.1; sandM.emissiveIntensity = 0.6 * gl * (1 + Math.sin(t * 3.1) * 0.15);
    clawMs.forEach((m) => { m.emissiveIntensity = m.userData.g0 * (0.3 + (f.up + f.wide) * 2.4 + k); });
    L.userData.lamp.strength = clamp(gl * 0.7, 0, 1);
    eyesG.scale.y = 1 - f.hurt * 0.6 - f.st * 0.5 - f.lose * 0.55 + f.up * 0.1;
    // arms
    const droop = Math.max(f.st, f.lose), up = Math.max(f.up, w) * (1 - droop);
    arm(0, { up: up * (1 - k), thr: k * (1 - droop), wide: f.wide, droop, hurt: f.hurt }, t);
    arm(1, { up, wide: f.wide, droop, hurt: f.hurt }, t);
    const show = clamp(1 - (f.up + f.wide + droop + f.hurt + f.go * 0) * 3, 0, 1);
    prop.visible = show > 0.02; prop.scale.setScalar(Math.max(0.01, show)); prop.position.y = -6 + Math.sin(t * 2.3) * 2.5; prop.rotation.set(Math.sin(t * 1.3) * 0.2, t * 2.6, 0.3);
    cloak.rotation.x = 0.1 + Math.sin(t * 1.4) * 0.05 + f.go * 0.3 + f.wide * 0.25 - f.st * 0.05; cloak.scale.x = 1 + f.wide * 0.18;
    // the tail hangs from him and trails behind when he moves
    const bx = bodyG.position.x, by = bodyG.position.y, bz = bodyG.position.z, back = f.go * 26 + f.hurt * -8, curl = 1 - f.lose * 0.5;
    tail.bend([[bx, by - 18, bz], [bx + Math.sin(t * 1.3) * 7, by * 0.62, bz - 8 - back * 0.5], [bx * 0.5 + Math.sin(t * 1.3 + 1.2) * 13 * curl, by * 0.36, -15 - back], [Math.sin(t * 1.3 + 2.5) * 11 * curl, by * 0.15, -9 - back * 0.8], [Math.sin(t * 1.3 + 3.6) * 5, 2.6, 2 - back * 0.5]], (u) => lerp(27, 2.4, Math.pow(u, 0.75)), XAXIS);
    for (let i = 0; i < NP; i++) {
      const u = ((t * 0.16 + i / NP) % 1), ri = Math.round(4 + u * 13), th = t * 1.5 + i * 2.4, rr = lerp(27, 4, Math.pow(ri / 18, 0.75)) * 0.95;
      tail.ring(ri);
      put(puffs, i, VD.x + (VB.x * Math.cos(th) + VC.x * Math.sin(th)) * rr, VD.y + (VB.y * Math.cos(th) + VC.y * Math.sin(th)) * rr, VD.z + (VB.z * Math.cos(th) + VC.z * Math.sin(th)) * rr, 0, 0, 0, (5 + (i % 3) * 2) * Math.sin(u * Math.PI));
    }
    moved(puffs);
    stars.visible = f.st > 0.3; stars.scale.setScalar(Math.max(0.01, f.st)); stars.position.set(bx, 204 + 34 * f.st, bz + 6); stars.rotation.y = t * 3.2;
    paint(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}
/** What Time Terry throws: a glowing clock hand, flying point first along +z and spinning. */
function shotHand() {
  const root = grp(), g = grp({ at: [0, 4, 0] }); root.add(g);
  const pts = [[-1.1, -20], [1.1, -20], [1.1, 4], [3.4, 6], [0, 20], [-3.4, 6], [-1.1, 4]];
  for (const r of [0, Math.PI / 2]) g.add(grp({ rot: [0, 0, r] }, slab(pts, 1.6, TT.TEG, { rough: 0.3, glow: 1.6, bevel: 0.4, rot: [Math.PI / 2, 0, 0], shadow: false })));
  fuse(g);
  return { root, update(s = {}) { g.rotation.z = (s.t || 0) * 16; } };
}

export const MODELS = {
  ant: { size: [40, 36, 70], make: () => ant() },
  bee: { size: [50, 44, 60], make: () => bee() },
  snail: { size: [34, 50, 70], make: () => snail() },
  kitten: { size: [260, 300, 320], make: () => kitten() },
  crab: { size: [80, 44, 50], make: () => crab() },
  jelly: { size: [44, 70, 44], make: () => jelly() },
  puffer: { size: [50, 50, 56], make: () => puffer() },
  serpent: { size: [120, 260, 300], make: () => serpent() },
  donutroll: { size: [50, 50, 20], make: () => donutroll() },
  sprinkler: { size: [50, 60, 50], make: () => sprinkler() },
  shot_sprinkle: { size: [12, 12, 20], make: () => shotSprinkle() },
  jellyblob: { size: [44, 40, 44], make: () => jellyblob() },
  glazeking: { size: [220, 220, 90], make: () => glazeking() },
  cog: { size: [50, 56, 24], make: () => cog() },
  clockbat: { size: [60, 40, 24], make: () => clockbat() },
  windup: { size: [44, 84, 40], make: () => windup() },
  terry: { size: [150, 220, 110], make: () => terry() },
  shot_hand: { size: [8, 8, 40], make: () => shotHand() },
};
// The game's numbers for each of them. r: how wide it is to bump into, h: how tall, hp: hits (the robot's blaster does 2,
// its missiles 6), speed: units a second (the robot walks at 170), cool: seconds between attacks, sight: how far it sees.
export const FOES = {
  // the giant universe
  ant: { model: 'ant', robot: true, r: 22, h: 34, hp: 3, speed: 110, move: 'walk', attack: 'touch', sight: 700, stomp: true, gems: 1 },
  bee: { model: 'bee', robot: true, r: 24, h: 42, hp: 2, speed: 130, move: 'fly', flyH: 110, attack: 'touch', sight: 800, stomp: true, gems: 1 },
  snail: { model: 'snail', robot: true, r: 22, h: 46, hp: 6, speed: 40, move: 'walk', attack: 'touch', sight: 500, stomp: true, gems: 2 },
  kitten: { model: 'kitten', robot: true, boss: true, r: 120, h: 280, hp: 60, speed: 120, move: 'walk', attack: 'slam', cool: 3, sight: 2400, stomp: false, gems: 30 },
  // the ocean universe
  crab: { model: 'crab', robot: true, r: 34, h: 40, hp: 4, speed: 100, move: 'charge', attack: 'touch', cool: 2.6, sight: 650, stomp: true, gems: 2 },
  jelly: { model: 'jelly', robot: true, r: 20, h: 66, hp: 2, speed: 70, move: 'fly', flyH: 70, attack: 'slam', cool: 2.5, sight: 600, stomp: false, gems: 1 },
  puffer: { model: 'puffer', robot: true, r: 22, h: 44, hp: 4, speed: 90, move: 'hop', attack: 'slam', cool: 2.4, sight: 600, stomp: false, gems: 2 },
  serpent: { model: 'serpent', robot: true, boss: true, r: 60, h: 240, hp: 70, speed: 0, move: 'still', attack: 'shoot', shot: { speed: 420, r: 14, color: '#bfeaff' }, cool: 2.2, sight: 2600, stomp: false, gems: 30 },
  // the donut universe
  donutroll: { model: 'donutroll', robot: true, r: 24, h: 48, hp: 3, speed: 100, move: 'charge', attack: 'touch', cool: 2.5, sight: 700, stomp: true, gems: 1 },
  sprinkler: { model: 'sprinkler', robot: true, r: 26, h: 58, hp: 4, speed: 0, move: 'still', attack: 'shoot', shot: { model: 'shot_sprinkle', speed: 380, r: 8 }, cool: 2.4, sight: 900, stomp: false, gems: 2 },
  jellyblob: { model: 'jellyblob', robot: true, r: 22, h: 38, hp: 4, speed: 80, move: 'hop', attack: 'touch', sight: 600, stomp: true, gems: 1 },
  glazeking: { model: 'glazeking', robot: true, boss: true, r: 100, h: 210, hp: 80, speed: 90, move: 'walk', attack: 'slam', cool: 3, sight: 2600, stomp: false, gems: 40 },
  // the clockwork universe
  cog: { model: 'cog', robot: true, r: 24, h: 54, hp: 4, speed: 95, move: 'walk', attack: 'touch', sight: 650, stomp: true, gems: 1 },
  clockbat: { model: 'clockbat', robot: true, r: 26, h: 38, hp: 2, speed: 140, move: 'fly', flyH: 100, attack: 'touch', sight: 800, stomp: true, gems: 1 },
  windup: { model: 'windup', robot: true, r: 22, h: 82, hp: 6, speed: 80, move: 'walk', attack: 'slam', cool: 2.6, sight: 650, stomp: true, gems: 2 },
  terry: { model: 'terry', robot: true, boss: true, r: 70, h: 215, hp: 90, speed: 80, move: 'walk', attack: 'shoot', shot: { model: 'shot_hand', speed: 440, r: 10 }, cool: 1.8, sight: 2800, stomp: false, gems: 50 },
};
