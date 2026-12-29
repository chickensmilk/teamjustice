// The bad guys of Heroes of the Universes (first half), as 3D toys:
//   Octavia's minions, who fell through the rip in space with the heroes: inkling, inkbat, inkbrute, inkspitter (+ shot_ink)
//   the prehistoric stage: raptor, trex          the future city: drone (+ shot_laserbad)
//   the Universe of Evil (they stand next to the heroes' giant robot): evilknight, evilbat, eviltower (+ shot_dark),
//   evilcrawler, and its boss EMPEROR GRIM: overlord          the Mirror Universe: mirrorling, mirrorbat
// Every creature stands on y = 0, is centred on x = 0 and z = 0 and FACES +z. The game's numbers for each are in FOES (at the end).
//
// update(s, dt) of every creature reads:
//   s.act   'idle' | 'walk' (s.vx sets the pace; fast = it leans into a dash) | 'attack' (plays once: a wind-up, then the
//           strike `wind` seconds after the act began, see FOES; 'cast' means the same) | 'charge' (holds the wind-up for as
//           long as it lasts) | 'hurt' | 'stun' (dizzy, with stars; frozen stiff if s.tint is set) | 'fly' (flyers)
//           the overlord also: 'slam', 'summon', 'defeated' (see FOES.overlord)
//   s.atk   (optional) any value: when it changes during 'attack', the attack starts again
//   s.t     the time        s.hit   any value: the creature flashes white whenever it changes        s.tint  a colour wash, or null
import { THREE, TAU, clamp, lerp, ease, mat, grp, box, ball, cyl, cone, cap, slab, lamp } from '../sky3d/kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TOY = { rough: 0.5 }, GLOSS = { rough: 0.3 };
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), FWD = new THREE.Vector3(0, 0, 1), VA = new THREE.Vector3(), VB = new THREE.Vector3();
const WHITE = new THREE.Color('#ffffff'), CA = new THREE.Color(), TINT = new THREE.Color();
const rgb = (c) => { CA.set(c); return [CA.r, CA.g, CA.b]; };
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const yxz = (g) => { g.rotation.order = 'YXZ'; return g; };
/** A material that belongs to one creature only, so that update() may change how brightly it glows. */
function own(color, o = {}) { const m = mat(color, { ...o, own: true }); m.userData.own = true; return m; }

// ---------------------------------------------------------------- painting and joining
/** Paint a part with a colour that runs from `lo` (at a) to `hi` (at b) along an axis of its own shape (0 x, 1 y, 2 z). */
function grad(mesh, lo, hi, a, b, axis = 1) {
  const g = mesh.geometry.clone(), p = g.attributes.position.array, n = p.length / 3, col = new Float32Array(n * 3), A = rgb(lo), B = rgb(hi);
  for (let i = 0; i < n; i++) { const t = sstep(a, b, p[i * 3 + axis]); for (let j = 0; j < 3; j++) col[i * 3 + j] = A[j] + (B[j] - A[j]) * t; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); mesh.geometry = g;
  return mesh;
}
/** Paint a part in bands that melt into each other: stops = [[where, colour], ...] along an axis of its own shape. */
function stops(mesh, list, axis = 1) {
  const g = mesh.geometry.clone(), p = g.attributes.position.array, n = p.length / 3, col = new Float32Array(n * 3), L = list.map(([at, c]) => [at, rgb(c)]);
  for (let i = 0; i < n; i++) {
    const v = p[i * 3 + axis]; let k = 0;
    while (k < L.length - 2 && v > L[k + 1][0]) k++;
    const t = sstep(L[k][0], L[k + 1][0], v);
    for (let j = 0; j < 3; j++) col[i * 3 + j] = L[k][1][j] + (L[k + 1][1][j] - L[k][1][j]) * t;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); mesh.geometry = g;
  return mesh;
}
/**
 * The paint box of ONE creature. Its parts are joined into very few meshes: every still part of a group becomes one
 * mesh whatever its colours (the colours are painted on the corners), plus one for each kind of glow.
 * All those meshes share the creature's own few materials, which is what lets it flash white and take a tint cheaply.
 */
function skin() {
  const C = { paints: new Map(), glows: new Map(), mats: [], fl: 0, hit: undefined, lastFl: 0, lastTint: null, starG: null };
  const reg = (m, glows) => { m.userData.c0 = m.color.clone(); m.userData.e0 = m.emissive.clone(); m.userData.glows = glows; C.mats.push(m); return m; };
  /** Join the still parts under `root` (parts marked userData.live, and whatever is in them, are left alone). */
  C.fuse = (root) => {
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), by = new Map(), gone = [];
    const walk = (o, live) => {
      live = live || o.userData.live || !!o.userData.lamp;
      if (o.isMesh && !live && !o.userData.fused && !o.material.map && !o.material.transparent) {
        const m = o.material, glows = m.emissiveIntensity > 0 && m.emissive.r + m.emissive.g + m.emissive.b > 0;
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && (n !== 'color' || glows)) g.deleteAttribute(n);
        M.multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(M);
        if (M.determinant() < 0) { // a mirrored part: turn its triangles the right way round again
          for (const n of Object.keys(g.attributes)) { const a = g.attributes[n], s = a.itemSize, d = a.array; for (let i = 0; i < d.length; i += s * 3) for (let j = 0; j < s; j++) { const q = d[i + s + j]; d[i + s + j] = d[i + s * 2 + j]; d[i + s * 2 + j] = q; } }
        }
        if (!glows && !g.attributes.color) {
          const n = g.attributes.position.count, col = new Float32Array(n * 3), c = m.color;
          for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
          g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        }
        const key = (glows ? 'g' + m.uuid : 'p' + [m.roughness, m.metalness, m.flatShading ? 1 : 0, m.side].join('|')) + (o.castShadow ? 'c' : 'n');
        if (!by.has(key)) by.set(key, { m, glows, cast: o.castShadow, gs: [] });
        by.get(key).gs.push(g); gone.push(o);
      }
      for (const c of o.children) walk(c, live);
    };
    walk(root, false);
    for (const o of gone) { if (o.children.length === 0 && o.parent) o.parent.remove(o); else o.visible = false; }
    for (const { m, glows, cast, gs } of by.values()) {
      const g = mergeGeometries(gs); gs.forEach((q) => q.dispose());
      if (!g) continue;
      let use;
      if (glows) { use = C.glows.get(m.uuid); if (!use) { use = reg(m.userData.own ? m : m.clone(), true); C.glows.set(m.uuid, use); } }
      else {
        const pk = [m.roughness, m.metalness, m.flatShading ? 1 : 0, m.side].join('|');
        use = C.paints.get(pk);
        if (!use) { use = reg(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: m.roughness, metalness: m.metalness, flatShading: m.flatShading, side: m.side }), false); C.paints.set(pk, use); }
      }
      const me = new THREE.Mesh(g, use); me.castShadow = cast; me.receiveShadow = true; me.userData.fused = true;
      root.add(me);
    }
    return root;
  };
  /** A part that moves by itself: a group of things, joined, that the rest of the model leaves alone. */
  C.part = (o, ...kids) => { const g = C.fuse(o && o.isObject3D ? o : grp(o, ...kids)); g.userData.live = true; return g; };
  /** The flash of a hit and the colour wash: call at the end of update(). */
  C.apply = (s, dt) => {
    if (s.hit !== undefined) { if (C.hit !== undefined && s.hit !== C.hit) C.fl = 1; C.hit = s.hit; }
    C.fl = Math.max(0, C.fl - dt / 0.16);
    const tint = s.tint ?? null;
    if (C.fl === C.lastFl && tint === C.lastTint) return;
    C.lastFl = C.fl; C.lastTint = tint;
    TINT.set(tint === null ? 0xffffff : tint);
    const fl = Math.min(1, C.fl * 1.6);
    for (const m of C.mats) {
      m.color.copy(m.userData.c0).multiply(TINT); if (tint !== null) m.color.lerp(TINT, 0.3);
      m.emissive.copy(m.userData.e0).multiply(TINT);
      if (m.userData.glows) m.emissive.lerp(WHITE, fl); else { const e = (0.36 * fl) / Math.max(0.05, m.emissiveIntensity); m.emissive.r += e; m.emissive.g += e; m.emissive.b += e; }
    }
  };
  /** The stars that go round a dizzy head: made the first time they are needed. `on` 0..1. */
  C.stars = (parent, y, r, on, t, z = 0) => {
    if (!C.starG) { if (on < 0.05) return; C.starG = new THREE.Mesh(starRing(), mat('#ffe14d', { rough: 0.3, glow: 1.3 })); C.starG.castShadow = false; C.starG.userData.live = true; parent.add(C.starG); }
    const g = C.starG; g.visible = on > 0.05;
    if (!g.visible) return;
    g.position.set(0, y, z); g.rotation.set(0.18, t * 3.6, 0); g.scale.setScalar(r * Math.max(0.01, on));
  };
  return C;
}
let STARS = null;
/** Three little stars on a thin ring of radius 1 (one shape, shared by everybody who is ever dizzy). */
function starRing() {
  if (STARS) return STARS;
  const gs = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU, pts = [];
    for (let j = 0; j < 10; j++) { const r = j % 2 ? 0.14 : 0.34, q = Math.PI / 2 + (j * Math.PI) / 5; pts.push(new THREE.Vector2(Math.cos(q) * r, Math.sin(q) * r)); }
    for (const turn of [0, Math.PI / 2]) {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.08, bevelEnabled: false }).toNonIndexed();
      g.translate(0, 0, -0.04); g.rotateY(a + turn); g.translate(Math.sin(a), 0, Math.cos(a)); g.deleteAttribute('uv'); gs.push(g);
    }
  }
  const ring = new THREE.TorusGeometry(1, 0.025, 4, 24).toNonIndexed(); ring.rotateX(Math.PI / 2); ring.deleteAttribute('uv'); gs.push(ring);
  STARS = mergeGeometries(gs);
  return STARS;
}

// ---------------------------------------------------------------- shapes the kit does not have
/**
 * A bendy limb through points [[x, y, z], ...] whose thickness changes along it: radii = [r at the start, ..., r at the end].
 * o.seg: sides (8). o.steps: rings. o.up: [x, y, z] which way its "top" faces (needed for the next three):
 * o.flat: [across the top, sideways] squash of its section (a flipper). o.under: the colour of its underside.
 * o.tip: the colour it turns into towards its end (o.tipAt: from where, 0..1).
 */
function taper(pts, radii, color, o = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2] || 0)));
  const steps = o.steps || (pts.length - 1) * 3, n = o.seg || 8, fr = curve.computeFrenetFrames(steps, false);
  const pos = [], idx = [], col = [], flat = o.flat || [1, 1], base = rgb(color), under = o.under ? rgb(o.under) : null, tip = o.tip ? rgb(o.tip) : null, tipAt = o.tipAt ?? 0.5;
  const R = (u) => { const x = u * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(x)); return lerp(radii[i], radii[i + 1], x - i); };
  const N = new THREE.Vector3(), B = new THREE.Vector3(), up = o.up ? new THREE.Vector3(...o.up) : null, P = new THREE.Vector3();
  const push = (x, y, z, u, low) => {
    pos.push(x, y, z);
    const k = tip ? sstep(tipAt, 1, u) : 0;
    for (let j = 0; j < 3; j++) { let c = base[j]; if (under) c = lerp(c, under[j], low); if (tip) c = lerp(c, tip[j], k); col.push(c); }
  };
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, T = fr.tangents[i], r = R(u);
    curve.getPointAt(u, P);
    if (up) { N.copy(up).addScaledVector(T, -up.dot(T)).normalize(); B.crossVectors(T, N); } else { N.copy(fr.normals[i]); B.copy(fr.binormals[i]); }
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU, cx = Math.cos(a) * r * flat[0], sy = Math.sin(a) * r * flat[1];
      push(P.x + N.x * cx + B.x * sy, P.y + N.y * cx + B.y * sy, P.z + N.z * cx + B.z * sy, u, sstep(0.1, -0.5, Math.cos(a)));
    }
    if (i < steps) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n; idx.push(a, b, c, b, d, c); }
  }
  // round off both ends
  const ends = [[0, -1, o.capA ?? 0.6], [steps, 1, o.capB ?? 0.6]];
  for (const [i, dir, bulge] of ends) {
    const u = i / steps, T = fr.tangents[i], r = R(u) * bulge * Math.min(flat[0], flat[1]);
    curve.getPointAt(u, P);
    const c = pos.length / 3; push(P.x + T.x * r * dir, P.y + T.y * r * dir, P.z + T.z * r * dir, u, 0.5);
    for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n); if (dir < 0) idx.push(c, b, a); else idx.push(c, a, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(color, o)); m.castShadow = o.shadow !== false; m.receiveShadow = true;
  if (o.at) m.position.set(o.at[0], o.at[1], o.at[2] || 0);
  if (o.rot) m.rotation.set(o.rot[0] || 0, o.rot[1] || 0, o.rot[2] || 0);
  if (o.s !== undefined) { if (typeof o.s === 'number') m.scale.setScalar(o.s); else m.scale.set(o.s[0], o.s[1], o.s[2] ?? 1); }
  return m;
}
/** Any three.js shape as a part of the kit's kind. */
function solid(geo, color, o = {}) {
  const m = new THREE.Mesh(geo, mat(color, o)); m.castShadow = o.shadow !== false; m.receiveShadow = true;
  if (o.at) m.position.set(o.at[0], o.at[1], o.at[2] || 0);
  if (o.rot) m.rotation.set(o.rot[0] || 0, o.rot[1] || 0, o.rot[2] || 0);
  if (o.s !== undefined) { if (typeof o.s === 'number') m.scale.setScalar(o.s); else m.scale.set(o.s[0], o.s[1], o.s[2] ?? 1); }
  return m;
}
/** The top of a ball, down to `ang` from its pole (an eyelid, a helmet, a shell). */
const dome = (r, ang, color, o = {}) => solid(new THREE.SphereGeometry(r, o.seg || 12, o.rings || 5, 0, TAU, 0, ang), color, o);
/** A thin bent line (a frown, a smile): part of a ring of radius R in the x-y plane, starting at angle 0. */
const arc = (R, r, a, color, o = {}) => solid(new THREE.TorusGeometry(R, r, 5, o.seg || 9, a), color, o);
/** A crystal: a ball with very few sides. */
const gem = (r, color, o = {}) => solid(new THREE.OctahedronGeometry(r, o.detail || 0), color, { flat: true, ...o });
/** A straight pill from one point to another. */
function limb(p0, p1, r, color, o = {}) {
  const a = new THREE.Vector3(p0[0], p0[1], p0[2] || 0), b = new THREE.Vector3(p1[0], p1[1], p1[2] || 0);
  const m = cap(r, a.distanceTo(b), color, o);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, b.sub(a).normalize());
  return m;
}
/** A straight rod (or spike, with r1 = 0.01) from one point to another. */
function rod(p0, p1, r, color, o = {}) {
  const a = new THREE.Vector3(p0[0], p0[1], p0[2] || 0), b = new THREE.Vector3(p1[0], p1[1], p1[2] || 0);
  const m = cyl(o.r1 ?? r, r, a.distanceTo(b), color, { seg: 8, ...o });
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, b.sub(a).normalize());
  return m;
}
/** A spike standing on a surface at p, pointing along dir. */
function spike(p, dir, r, h, color, o = {}) {
  const m = cone(r, h, color, { seg: 8, ...o });
  VA.set(dir[0], dir[1], dir[2] || 0).normalize();
  m.quaternion.setFromUnitVectors(UP, VA); m.position.set(p[0] + VA.x * h * 0.45, p[1] + VA.y * h * 0.45, (p[2] || 0) + VA.z * h * 0.45);
  return m;
}
/** A flat round spot lying on a ball-shaped body (centre c, radii R), at the angle `a` round it (0 = front) and `e` up it. */
let SPOT = null;
/** A low round bump of radius 1 that faces +z: a spot, the coloured part of an eye. */
function bump(r, color, o = {}) {
  if (!SPOT) { SPOT = new THREE.SphereGeometry(1 / Math.sin(0.95), 10, 2, 0, TAU, 0, 0.95); SPOT.rotateX(Math.PI / 2); SPOT.translate(0, 0, -Math.cos(0.95) / Math.sin(0.95)); }
  return solid(SPOT, color, { ...o, s: [r * (o.sx ?? 1), r, r * (o.thick ?? 1)] });
}
function spotOn(c, R, a, e, r, color, o = {}) {
  const d = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  const m = bump(r, color, { shadow: false, ...o, thick: o.thick ?? 0.6 });
  m.position.set(c[0] + R[0] * d[0], c[1] + R[1] * d[1], c[2] + R[2] * d[2]);
  m.quaternion.setFromUnitVectors(FWD, VA.set(d[0] / R[0], d[1] / R[1], d[2] / R[2]).normalize());
  return m;
}
/** A round eye looking along +z: turn it to look about, squash its y to blink. o.iris, o.pupil, o.slit (a reptile's). */
function eyeParts(r, o = {}) {
  return [ball(r, o.white || '#ffffff', { ...GLOSS, seg: o.seg || 14 }),
    bump(r * 0.66, o.iris || '#2fe6cc', { ...GLOSS, thick: 0.75, at: [0, 0, r * 0.82] }),
    bump(r * (o.slit ? 0.5 : 0.38), o.pupil || '#150a2e', { ...GLOSS, thick: 0.6, sx: o.slit ? 0.36 : 1, at: [0, 0, r * 1.03] }),
    ball(r * 0.17, '#ffffff', { ...GLOSS, seg: 6, at: [-r * 0.24, r * 0.28, r * 1.08] })];
}
/** Point a limb that was built hanging down (along -y) towards a direction. */
function aim(g, x, y, z) { g.quaternion.setFromUnitVectors(DOWN, VA.set(x, y, z).normalize()); }

// ---------------------------------------------------------------- what a creature is doing
const KNOWN = { idle: 1, walk: 1, attack: 1, hurt: 1, stun: 1, fly: 1, charge: 1 };
/** Keeps track of the act, how long it has lasted, and how much of each act is in the pose right now (f.w). */
function mind(more) {
  const f = { act: 'idle', since: 9, atk: undefined, seed: Math.random() * 20, t: 0, ph: Math.random() * 6, blink: 1 + Math.random() * 3, shut: 0, w: { idle: 1, walk: 0, attack: 0, hurt: 0, stun: 0, fly: 0, charge: 0 } };
  if (more) for (const n of more) f.w[n] = 0;
  f.step = (s, dt) => {
    const a = s.act === 'cast' ? 'attack' : s.act, act = f.w[a] !== undefined ? a : 'idle';
    if (act !== f.act || (act === 'attack' && s.atk !== f.atk)) { f.act = act; f.since = 0; } else f.since += dt;
    f.atk = s.atk;
    for (const n in f.w) f.w[n] = ease(f.w[n], n === act ? 1 : 0, n === 'hurt' || act === 'hurt' ? 24 : 12, dt);
    f.t = (s.t || 0) + f.seed;
    // blinking: f.shut runs to 1 for a moment now and then
    f.blink -= dt; if (f.blink <= 0) f.blink = 2 + Math.random() * 3.5;
    f.shut = ease(f.shut, f.blink < 0.12 ? 1 : 0, 30, dt);
    return act;
  };
  return f;
}
const SW = { wind: 0, hit: 0 };
/** An attack, `t` seconds in: SW.wind rises to 1 while it winds up (W seconds), then SW.hit snaps to 1 and dies away by T. */
function swing(t, W, T, hold = 0.12) {
  if (t < W) { const p = 1 - t / W; SW.wind = 1 - p * p; SW.hit = 0; }
  else if (t < T) { const q = t - W, a = Math.min(1, q / 0.06); SW.wind = 1 - a; SW.hit = a * (1 - sstep(0, 1, (q - 0.06 - hold) / Math.max(0.01, T - W - 0.06 - hold))); }
  else { SW.wind = 0; SW.hit = 0; }
  return SW;
}
void KNOWN;

// ================================================================ OCTAVIA'S MINIONS
const INK = { body: '#7446e0', top: '#9163f5', low: '#3b2099', dark: '#1e1048', lid: '#5530b8', teal: '#2fe6cc', tealD: '#149c92', tooth: '#fff6e0' };

/** A tentacle leg in its own space: it starts at 0 and reaches forward (+z) and down to the floor, curling up at the tip. */
function inkLeg(len, drop, r, o = {}) {
  return taper([[0, 0, 0], [0, -drop * 0.62, len * 0.26], [0, -drop + r * 0.35, len * 0.62], [0, -drop + r * 0.75, len]], [r, r * 0.86, r * 0.62, r * 0.36], INK.body,
    { ...TOY, up: [0, 0.3, 1], under: INK.teal, tip: INK.tealD, tipAt: 0.55, steps: 7, seg: 8, ...o });
}

function inkling() {
  const C = skin(), root = grp(), all = grp(), body = grp();
  root.add(all); all.add(body);
  const c = [0, 9.4, 0], R = [7.7, 6.6, 7.3];
  body.add(grad(ball(1, INK.body, { ...TOY, seg: 18, s: R, at: c }), INK.low, INK.top, -0.8, 0.75));
  // a curl of ink on top
  body.add(taper([[0, 15.2, -0.4], [0.2, 17.4, -0.9], [1.5, 18.9, -1.3], [3.2, 18.5, -1.5], [3.3, 17.1, -1.3]], [1.9, 1.5, 1.1, 0.8, 0.5], INK.top, { ...TOY, tip: INK.teal, tipAt: 0.35, steps: 9 }));
  // the lid that makes it look unimpressed, a small frown and one tooth
  body.add(dome(4.3, 0.84, INK.lid, { ...TOY, at: [0, 11, 4.4], rot: [0.3, 0, 0.1] }));
  body.add(arc(2.1, 0.4, 1.7, INK.dark, { ...TOY, at: [0, 4.3, 5.5], rot: [0.55, 0, Math.PI / 2 - 0.85] }));
  body.add(cone(0.66, 1.6, INK.tooth, { ...TOY, seg: 6, at: [1.55, 6.25, 6.25], rot: [0.3, 0, 0] }));
  // glowing spots
  const spotMat = own(INK.teal, { rough: 0.35, glow: 1.5 });
  for (const [a, e, r] of [[1.25, 0.25, 1.35], [1.85, -0.12, 0.85], [2.5, 0.42, 1.1], [-1.35, 0.1, 1.2], [-2.1, 0.5, 0.8], [-2.75, 0.02, 1.25], [3.14, 0.85, 0.9]]) body.add(spotOn(c, R, a, e, r, INK.teal, { mat: spotMat }));
  C.fuse(body);
  const eye = C.part({ at: [0, 11, 4.4] }, eyeParts(3.6));
  all.add(eye);
  // three stubby legs: two in front, one behind
  const legs = [[-0.95, 4.4], [0.95, 4.4], [Math.PI, 4.2]].map(([a, d]) => {
    const g = yxz(C.part({ at: [Math.sin(a) * d, 4.3, Math.cos(a) * d * 0.9], rot: [0, a, 0] }, inkLeg(5.2, 4.1, 2.3)));
    all.add(g); return g;
  });

  const f = mind();
  function update(s = {}, dt = 0.016) {
    const act = f.step(s, dt), w = f.w, t = f.t, v = Math.abs(s.vx || 0);
    if (act === 'stun' && s.tint != null) { C.stars(root, 22, 7, 0, t); C.apply(s, dt); return; } // frozen stiff
    const sw = swing(act === 'attack' ? f.since : 9, 0.28, 0.66), wind = Math.min(1, sw.wind * w.attack + w.charge), hit = sw.hit * w.attack;
    const rush = clamp((v - 70) / 60, 0, 1) * w.walk;
    f.ph += (5 + Math.max(v, 30) * 0.12) * dt * w.walk;
    const sn = Math.sin(f.ph), cs = Math.cos(f.ph), br = Math.sin(t * 2.6), dz = w.stun, shake = Math.sin(t * 47) * (w.hurt + w.charge * 0.4);
    // the body: waddles from side to side, squashes before a pounce and stretches into it
    const sy = 1 + br * 0.03 * w.idle + Math.abs(sn) * 0.07 * w.walk - wind * 0.26 + hit * 0.2 - w.hurt * 0.26 - dz * 0.06;
    const sx = 1 / Math.sqrt(Math.max(0.4, sy));
    all.scale.set(sx, sy, sx);
    all.position.set(shake * 0.6, Math.abs(sn) * 1.1 * w.walk + hit * 2.2, hit * 4.5 - wind * 1.6 - w.hurt * 1.5);
    all.rotation.set(-wind * 0.3 + hit * 0.5 - w.hurt * 0.4 + rush * 0.25 + Math.sin(t * 2.2) * 0.14 * dz, 0, sn * 0.17 * w.walk + Math.sin(t * 3.1) * 0.2 * dz);
    // legs: the front two step in turn, the back one pushes
    for (let i = 0; i < 3; i++) {
      const k = i === 0 ? sn : i === 1 ? -sn : cs, lift = Math.max(0, k);
      legs[i].rotation.x = (-lift * 0.75 + (i < 2 ? (i ? 1 : -1) * cs * 0.25 : 0)) * w.walk - hit * (i < 2 ? 0.9 : -0.7) + wind * 0.25 - w.hurt * 0.6 + br * 0.03;
    }
    // the eye looks about, pops wide when it pounces, squeezes shut when it is hit
    const wide = 1 + hit * 0.1 + wind * 0.04;
    eye.rotation.set(Math.sin(t * 0.9) * 0.1 * w.idle - 0.05 + dz * Math.sin(t * 5) * 0.3, Math.sin(t * 0.6) * 0.32 * w.idle + dz * Math.cos(t * 5) * 0.3, 0);
    eye.scale.set(wide, wide * Math.max(0.1, 1 - f.shut * 0.9 * (1 - w.attack) - w.hurt * 0.88 - dz * 0.35), wide);
    spotMat.emissiveIntensity = 0.75 + Math.sin(t * 3.4) * 0.22 + wind * 0.5 + hit * 0.4 - dz * 0.4;
    C.stars(root, 22, 7, dz, t);
    C.apply(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the inkbat: an inkling that flies on two flappy tentacles
function inkbat() {
  const C = skin(), root = grp(), all = grp({ at: [0, 9.6, 0] }), body = grp();
  root.add(all); all.add(body);
  const c = [0, 0, 0], R = [5.5, 5, 5.3];
  body.add(grad(ball(1, INK.body, { ...TOY, seg: 16, s: R }), INK.low, INK.top, -0.8, 0.75));
  for (const sx of [-1, 1]) body.add(taper([[sx * 2.4, 3.6, 0], [sx * 3.7, 5.8, -0.3], [sx * 3.4, 7.5, -0.9]], [1.6, 1.05, 0.4], INK.top, { ...TOY, tip: INK.teal, tipAt: 0.3, steps: 5, seg: 6 }));
  body.add(taper([[0, -3.8, -1.4], [0, -6.4, -2.8], [0, -8.3, -1.9], [0, -7.9, -0.3]], [1.8, 1.25, 0.85, 0.45], INK.body, { ...TOY, tip: INK.tealD, tipAt: 0.3, steps: 7, seg: 6 }));
  body.add(dome(3.6, 0.84, INK.lid, { ...TOY, at: [0, 0.9, 3], rot: [0.3, 0, -0.08] }));
  body.add(arc(1.7, 0.32, 1.7, INK.dark, { ...TOY, seg: 7, at: [0, -3.9, 3.5], rot: [0.6, 0, Math.PI / 2 - 0.85] }));
  for (const sx of [-1, 1]) body.add(cone(0.5, 1.5, INK.tooth, { ...TOY, seg: 6, at: [sx * 1.2, -3.1, 4.4], rot: [Math.PI - 0.3, 0, 0] }));
  const spotMat = own(INK.teal, { rough: 0.35, glow: 1.5 });
  for (const [a, e, r] of [[1.5, 0.5, 0.95], [2.4, 0, 0.9], [-1.6, 0.45, 0.9], [-2.5, -0.1, 0.8], [3.14, 0.8, 0.85]]) body.add(spotOn(c, R, a, e, r, INK.teal, { mat: spotMat }));
  C.fuse(body);
  const eye = C.part({ at: [0, 0.9, 3] }, eyeParts(3));
  all.add(eye);
  // the wings: a tentacle arm in two parts, so that it whips, with a skin of teal stretched under it
  const wings = [-1, 1].map((sx) => {
    const X = (pts) => pts.map(([x, y]) => [x * sx, y]), web = (pts) => grad(slab(X(pts), 0.5, INK.teal, { ...TOY, bevel: 0 }), INK.tealD, INK.teal, -4.5, -0.5);
    const outer = C.part({ at: [sx * 4.6, 0.6, 0] }, grp({ rot: [-0.75, 0, 0] },
      taper([[0, 0, 0], [sx * 3, 0.9, 0], [sx * 5.7, -0.3, 0]], [1.15, 0.85, 0.35], INK.body, { ...TOY, tip: INK.teal, tipAt: 0.5, steps: 5, seg: 6 }),
      web([[0, 0.2], [3, 0.9], [5.6, -0.3], [4.5, -2.4], [3.3, -1.9], [2.1, -4.3], [0, -4.6]])));
    const inner = C.part({ at: [sx * 4, 1.6, -0.2] }, grp({ rot: [-0.75, 0, 0] },
      taper([[-sx * 1, -0.3, 0], [sx * 2.3, 0.6, 0], [sx * 4.6, 0.6, 0]], [1.5, 1.3, 1.15], INK.body, { ...TOY, steps: 4, seg: 6 }),
      web([[0, 0.2], [4.6, 0.6], [4.6, -4.6], [3.1, -3.5], [1.7, -4.9], [0.4, -3.1]])));
    inner.add(outer); all.add(inner);
    return { inner, outer, sx };
  });

  const f = mind();
  function update(s = {}, dt = 0.016) {
    const act = f.step(s, dt), w = f.w, t = f.t, v = Math.abs(s.vx || 0);
    if (act === 'stun' && s.tint != null) { C.stars(root, 20, 7, 0, t); C.apply(s, dt); return; }
    const sw = swing(act === 'attack' ? f.since : 9, 0.3, 0.7), wind = Math.min(1, sw.wind * w.attack + w.charge), hit = sw.hit * w.attack, dz = w.stun;
    const rush = clamp(v / 90, 0, 1) * (1 - w.attack);
    f.ph += (15 + rush * 6 - dz * 9 + wind * 8) * dt;
    const fl = Math.sin(f.ph), fl2 = Math.sin(f.ph - 1.1), shake = Math.sin(t * 47) * (w.hurt + w.charge * 0.4);
    for (const g of wings) {
      const up = 0.05 + fl * 0.62 + wind * 0.75 - hit * 0.2 - w.hurt * 0.9 - dz * 0.5;
      g.inner.rotation.set(0, g.sx * (hit * 0.9 + rush * 0.2), g.sx * up);
      g.outer.rotation.z = g.sx * (0.05 + fl2 * 0.62 + wind * 0.3 - w.hurt * 0.5 - dz * 0.4);
    }
    const sy = 1 - wind * 0.16 + hit * 0.16 - w.hurt * 0.2, sx = 1 / Math.sqrt(sy);
    all.scale.set(sx, sy, sx);
    all.position.set(shake * 0.6 + Math.sin(t * 2.3) * 1.5 * dz, 9.6 - fl * 0.6 + Math.sin(t * 2.7) * 0.5 + wind * 1.6 - hit * 2 - dz * 1.5, hit * 4 - wind * 1.5 - w.hurt * 1.5);
    all.rotation.set(0.08 + rush * 0.3 - wind * 0.4 + hit * 0.6 - w.hurt * 0.5, w.hurt * Math.sin(t * 20) * 0.5, Math.sin(t * 2.1) * 0.07 + Math.sin(t * 3.1) * 0.25 * dz);
    const wide = 1 + hit * 0.1 + wind * 0.04;
    eye.rotation.set(Math.sin(t * 0.9) * 0.1 - 0.02 + dz * Math.sin(t * 5) * 0.3, Math.sin(t * 0.7) * 0.3 * (1 - w.attack) + dz * Math.cos(t * 5) * 0.3, 0);
    eye.scale.set(wide, wide * Math.max(0.1, 1 - f.shut * 0.9 * (1 - w.attack) - w.hurt * 0.88 - dz * 0.35), wide);
    spotMat.emissiveIntensity = 0.75 + Math.sin(t * 3.4) * 0.22 + wind * 0.5 + hit * 0.4 - dz * 0.4;
    C.stars(root, 20, 7, dz, t);
    C.apply(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the inkbrute: big, tough, and it slams its arms down
function inkbrute() {
  const C = skin(), root = grp(), all = grp(), up = grp({ at: [0, 12, 0] }), body = grp({ at: [0, -12, 0] });
  root.add(all); all.add(up); up.add(body);
  const cB = [0, 17, 0], RB = [14, 12, 12], cS = [0, 28, 0.5], RS = [17, 11, 13];
  body.add(grad(ball(1, INK.body, { ...TOY, seg: 20, s: RB, at: cB }), INK.low, INK.body, -0.7, 0.9));
  body.add(grad(ball(1, INK.body, { ...TOY, seg: 20, s: RS, at: cS }), INK.body, INK.top, -0.7, 0.7));
  // a crest of three curls
  for (const [x, h, k] of [[-6, 4.6, -1], [0, 6.4, 1], [6, 4.6, 1]]) body.add(taper([[x, 37.4 - Math.abs(x) * 0.25, -1], [x + k * 0.3, 37.6 + h * 0.6, -1.6], [x + k * 1.8, 37.8 + h, -2], [x + k * 3.4, 37.3 + h * 0.75, -2.1]], [2.6, 2, 1.4, 0.7], INK.top, { ...TOY, tip: INK.teal, tipAt: 0.3, steps: 7, seg: 7 }));
  body.add(ball(1, INK.dark, { ...TOY, seg: 12, s: [7.4, 3.2, 2], at: [0, 23, 11.6] })); // the inside of the mouth
  body.add(dome(6.3, 0.78, INK.lid, { ...TOY, seg: 14, at: [0, 29.6, 10], rot: [0.32, 0, 0] }));
  const spotMat = own(INK.teal, { rough: 0.35, glow: 1.5 });
  for (const [a, e, r] of [[1.2, 0.55, 2.4], [1.9, 0.1, 1.6], [2.6, 0.6, 2], [-1.25, 0.5, 2.2], [-2, 0.7, 1.5], [-2.65, 0.15, 2.1], [3.14, 0.35, 2.5]]) body.add(spotOn(cS, RS, a, e, r, INK.teal, { mat: spotMat }));
  for (const [a, e, r] of [[2.3, -0.1, 1.9], [-2.4, 0.05, 1.7], [3.14, -0.3, 1.5]]) body.add(spotOn(cB, RB, a, e, r, INK.teal, { mat: spotMat }));
  body.add(yxz(grp({ at: [0, 9, -6.5], rot: [0, Math.PI, 0] }, inkLeg(9, 8.7, 4.4))));
  C.fuse(body);
  const eye = C.part({ at: [0, 29.6, 10] }, eyeParts(5.3, { seg: 16 }));
  // the heavy brow: two thick bars that meet in a V
  const brow = C.part({ at: [0, 34.2, 13.6] },
    box(10, 3.6, 5, '#2c1672', { ...TOY, r: 1.7, at: [-4.3, 0.6, 0], rot: [0.25, -0.2, -0.36] }), box(10, 3.6, 5, '#2c1672', { ...TOY, r: 1.7, at: [4.3, 0.6, 0], rot: [0.25, 0.2, 0.36] }));
  // the jaw sticks out, with two blunt teeth
  const jaw = C.part({ at: [0, 22.4, 6] },
    grad(ball(1, INK.lid, { ...TOY, seg: 14, s: [9.6, 4.4, 7], at: [0, -1.6, 3.6] }), INK.low, INK.lid, -0.6, 0.6),
    cone(1.5, 3.6, INK.tooth, { ...TOY, seg: 8, at: [-4.7, 2.3, 8.3], rot: [0.1, 0, 0.08] }), cone(1.5, 3.6, INK.tooth, { ...TOY, seg: 8, at: [4.7, 2.3, 8.3], rot: [0.1, 0, -0.08] }));
  body.add(eye, brow, jaw);
  // the arms: thick tentacles that end in club fists
  const arms = [-1, 1].map((sx) => {
    const fore = C.part({ at: [sx * 2.6, -11, 1] },
      taper([[0, 0, 0], [0, -5, 0.5], [0, -10.4, 1.2]], [4.1, 4.7, 6.3], INK.body, { ...TOY, tip: INK.low, tipAt: 0.15, steps: 8, seg: 12, capB: 0.85 }),
      spotOn([0, -10.4, 1.2], [6.3, 6.3, 6.3], sx * 1.57, 0.2, 1.7, INK.teal, { mat: spotMat }), spotOn([0, -10.4, 1.2], [6.3, 6.3, 6.3], sx * 0.7, -0.6, 1.3, INK.teal, { mat: spotMat }));
    const g = C.part({ at: [sx * 15.6, 30.2, 0.5] }, taper([[-sx * 3, 1, 0], [sx * 1.2, -4.6, 0.3], [sx * 2.6, -11, 1]], [5.2, 5.2, 4.3], INK.body, { ...TOY, steps: 8, seg: 12 }),
      spotOn([sx * 0.6, -3, 0.2], [5.4, 5.4, 5.4], sx * 1.4, 0.4, 1.6, INK.teal, { mat: spotMat }));
    g.add(fore); body.add(g);
    return { g, fore, sx };
  });
  const legs = [-1, 1].map((sx) => { const g = yxz(C.part({ at: [sx * 7.4, 9, 2.4], rot: [0, sx * 0.5, 0] }, inkLeg(9, 8.7, 4.6))); all.add(g); return g; });

  const f = mind();
  function update(s = {}, dt = 0.016) {
    const act = f.step(s, dt), w = f.w, t = f.t, v = Math.abs(s.vx || 0);
    if (act === 'stun' && s.tint != null) { C.stars(root, 50, 13, 0, t); C.apply(s, dt); return; }
    const sw = swing(act === 'attack' ? f.since : 9, 0.5, 1.15, 0.22), wind = Math.min(1, sw.wind * w.attack + w.charge), hit = sw.hit * w.attack, dz = w.stun;
    f.ph += (3.2 + Math.max(v, 30) * 0.07) * dt * w.walk;
    const sn = Math.sin(f.ph), cs = Math.cos(f.ph), br = Math.sin(t * 1.9), shake = Math.sin(t * 43) * (w.hurt + w.charge * 0.5 + hit * 0.4);
    const sy = 1 + br * 0.02 + wind * 0.07 - hit * 0.14 - w.hurt * 0.1 + Math.abs(cs) * 0.03 * w.walk, sx = 1 / Math.sqrt(sy);
    all.scale.set(sx, sy, sx);
    all.position.set(shake * 0.8 + Math.sin(t * 2) * 1.2 * dz, Math.abs(cs) * 1.3 * w.walk, -w.hurt * 2.5 + hit * 2);
    all.rotation.z = sn * 0.07 * w.walk + Math.sin(t * 2.6) * 0.09 * dz;
    up.rotation.set(0.06 * w.walk - wind * 0.3 + hit * 0.5 - w.hurt * 0.35 + br * 0.015 + Math.sin(t * 2) * 0.08 * dz, sn * 0.1 * w.walk, 0);
    for (const a of arms) {
      const k = a.sx * sn;
      const swingF = -k * 0.55 * w.walk + wind * 2.75 + hit * 1.0 - w.hurt * 0.5 + br * 0.04 + dz * 0.12;
      a.g.rotation.set(-swingF, 0, a.sx * (0.1 + br * 0.03 + wind * 0.22 + hit * 0.12 + w.hurt * 0.75 + dz * 0.15));
      a.fore.rotation.x = -(0.2 + Math.max(0, -k) * 0.4 * w.walk + wind * 0.55 - hit * 0.15 + w.hurt * 0.5);
    }
    for (let i = 0; i < 2; i++) { const k = i ? -sn : sn; legs[i].rotation.x = (-Math.max(0, k) * 0.7 + (i ? 1 : -1) * cs * 0.2) * w.walk + wind * 0.12 - hit * 0.25; }
    brow.position.y = 34.2 - wind * 1 - hit * 0.6 + w.hurt * 1.6 + dz * 1.2 + Math.sin(t * 0.8) * 0.2;
    brow.rotation.x = wind * 0.12 + hit * 0.1;
    jaw.rotation.x = Math.max(0, wind * 0.3 + hit * 0.5 + w.hurt * 0.4 + dz * 0.25 + br * 0.02);
    const wide = 1 + hit * 0.1;
    eye.rotation.set(Math.sin(t * 0.7) * 0.06 + dz * Math.sin(t * 5) * 0.3 + hit * 0.25, Math.sin(t * 0.5) * 0.3 * w.idle + dz * Math.cos(t * 5) * 0.3, 0);
    eye.scale.set(wide, wide * Math.max(0.1, 1 - f.shut * 0.9 * (1 - w.attack) - w.hurt * 0.88 - dz * 0.35), wide);
    spotMat.emissiveIntensity = 0.75 + Math.sin(t * 2.8) * 0.2 + wind * 0.6 + hit * 0.4 - dz * 0.4;
    C.stars(root, 50, 13, dz, t);
    C.apply(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the inkspitter: sits still and spits ink from a mouth on a stalk
function inkspitter() {
  const C = skin(), root = grp(), all = grp(), body = grp();
  root.add(all); all.add(body);
  const c = [0, 6.5, 0], R = [8.6, 6.3, 8.4];
  body.add(grad(ball(1, INK.body, { ...TOY, seg: 18, s: R, at: c }), INK.low, INK.top, -0.8, 0.75));
  for (const a of [-0.85, 0.85, -2.3, 2.3]) body.add(yxz(grp({ at: [Math.sin(a) * 5.4, 3.5, Math.cos(a) * 5.2], rot: [0, a, 0] }, inkLeg(5.6, 3.3, 2.2))));
  body.add(dome(3.7, 0.84, INK.lid, { ...TOY, at: [0, 7.6, 5.7], rot: [0.3, 0, 0.1] }));
  const spotMat = own(INK.teal, { rough: 0.35, glow: 1.5 });
  for (const [a, e, r] of [[1.3, 0.3, 1.3], [2.1, 0.05, 0.9], [2.7, 0.5, 1.15], [-1.4, 0.2, 1.2], [-2.2, 0.55, 0.85], [-2.8, 0, 1.2]]) body.add(spotOn(c, R, a, e, r, INK.teal, { mat: spotMat }));
  C.fuse(body);
  const eye = C.part({ at: [0, 7.6, 5.7] }, eyeParts(3.1));
  all.add(eye);
  // the stalk, and the head on it: a bulb with a puckered mouth
  const neck = C.part({ at: [0, 11.6, -0.8] }, taper([[0, -1, 0], [0, 3, -0.9], [0, 6.4, -0.8], [0, 9.4, 0.4]], [3.2, 2.2, 1.9, 2.1], INK.body, { ...TOY, tip: INK.top, steps: 8, seg: 8 }));
  const head = C.part({ at: [0, 9.4, 0.4] },
    grad(ball(1, INK.body, { ...TOY, seg: 14, s: [3.7, 3.5, 3.9], at: [0, 1.5, 0.6] }), INK.body, INK.top, -0.6, 0.7),
    cyl(2.7, 2.1, 2.6, INK.lid, { ...TOY, seg: 12, at: [0, 1.5, 4.5], rot: [Math.PI / 2, 0, 0] }),
    solid(new THREE.TorusGeometry(2.3, 1, 6, 14), INK.teal, { ...TOY, at: [0, 1.5, 5.7] }),
    ball(2, INK.dark, { ...TOY, seg: 10, s: [1, 1, 0.3], at: [0, 1.5, 5.5] }),
    spotOn([0, 1.5, 0.6], [3.7, 3.5, 3.9], 1.4, 0.5, 0.9, INK.teal, { mat: spotMat }), spotOn([0, 1.5, 0.6], [3.7, 3.5, 3.9], -1.5, 0.4, 0.8, INK.teal, { mat: spotMat }), spotOn([0, 1.5, 0.6], [3.7, 3.5, 3.9], 3, 0.6, 0.9, INK.teal, { mat: spotMat }));
  const muzzle = grp({ at: [0, 1.5, 6.6] });
  head.add(muzzle); neck.add(head); all.add(neck);

  const f = mind();
  function update(s = {}, dt = 0.016) {
    const act = f.step(s, dt), w = f.w, t = f.t;
    if (act === 'stun' && s.tint != null) { C.stars(root, 31, 8, 0, t); C.apply(s, dt); return; }
    const sw = swing(act === 'attack' ? f.since : 9, 0.45, 0.95), wind = Math.min(1, sw.wind * w.attack + w.charge), hit = sw.hit * w.attack, dz = w.stun;
    const br = Math.sin(t * 2.2), shake = Math.sin(t * 47) * (w.hurt + w.charge * 0.4 + wind * 0.15);
    const sy = 1 + br * 0.03 - wind * 0.16 + hit * 0.12 - w.hurt * 0.2, sx = 1 / Math.sqrt(sy);
    all.scale.set(sx, sy, sx); all.position.x = shake * 0.5;
    const calm = 1 - w.attack - w.hurt;
    const nx = Math.sin(t * 1.3) * 0.16 * calm - wind * 0.7 + hit * 0.6 - w.hurt * 0.6 + dz * (0.5 + Math.sin(t * 2.4) * 0.2);
    neck.rotation.set(nx, 0, Math.cos(t * 1.1) * 0.2 * calm + dz * Math.cos(t * 2.4) * 0.35);
    head.rotation.set(-0.1 + Math.sin(t * 1.3 + 1) * 0.1 - nx * 0.85 * (w.attack + w.charge) - wind * 0.12 + w.hurt * 0.5 + dz * 0.5, Math.sin(t * 0.8) * 0.25 * calm, 0);
    const puff = 1 + wind * 0.42 + Math.sin(t * 5) * 0.03, sq = 1 + hit * 0.35;
    head.scale.set(puff / Math.sqrt(sq), puff / Math.sqrt(sq), puff * sq * (1 - wind * 0.12));
    const wide = 1 + wind * 0.1;
    eye.rotation.set(Math.sin(t * 0.9) * 0.1 - 0.1 * wind + dz * Math.sin(t * 5) * 0.3, Math.sin(t * 0.6) * 0.3 * w.idle + dz * Math.cos(t * 5) * 0.3, 0);
    eye.scale.set(wide, wide * Math.max(0.1, 1 - f.shut * 0.9 * (1 - w.attack) - w.hurt * 0.88 - dz * 0.35 - hit * 0.3), wide);
    spotMat.emissiveIntensity = 0.75 + Math.sin(t * 3.4) * 0.22 + wind * 0.7 - dz * 0.4;
    C.stars(root, 31, 8, dz, t);
    C.apply(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update, parts: { muzzle } };
}
/** What it spits: a wobbling ball of ink with drops flying after it. It flies towards +z. */
function shotInk() {
  const C = skin(), root = grp(), g = grp({ at: [0, 5, 0] });
  root.add(g);
  const spotMat = own(INK.teal, { rough: 0.3, glow: 1.6 });
  g.add(grad(ball(3.5, INK.body, { ...GLOSS, seg: 14, at: [0, 0, 1] }), INK.dark, INK.body, -3, 3.2),
    ball(1.7, INK.low, { ...GLOSS, seg: 10, at: [0.5, 0.7, -2.6] }), ball(1, INK.low, { ...GLOSS, seg: 8, at: [-0.6, -0.5, -4] }),
    spotOn([0, 0, 1], [3.5, 3.5, 3.5], 0.7, 0.5, 1.1, INK.teal, { mat: spotMat }), spotOn([0, 0, 1], [3.5, 3.5, 3.5], -1.2, -0.3, 0.8, INK.teal, { mat: spotMat }), spotOn([0, 0, 1], [3.5, 3.5, 3.5], 2.6, 0.2, 0.9, INK.teal, { mat: spotMat }));
  C.fuse(g);
  const seed = Math.random() * 9;
  function update(s = {}) {
    const t = (s.t || 0) + seed, a = Math.sin(t * 15), b = Math.cos(t * 11);
    g.scale.set(1 + a * 0.13, 1 - a * 0.13, 1 + b * 0.1); g.rotation.z = t * 3;
    spotMat.emissiveIntensity = 0.8 + Math.sin(t * 9) * 0.2;
  }
  update({ t: 0 });
  return { root, update };
}

// ================================================================ THE PREHISTORIC STAGE
const FE = { rough: 0.78 }; // feathers and scales: soft, not shiny
const RAP = { body: '#cc6630', back: '#8a3a1c', belly: '#f6e3b4', feather: '#28a6bd', featherD: '#154c6c', eye: '#ffd23f', claw: '#f6eed8', dark: '#3a1c12' };

/** A feather: a flat leaf lying along +y of its own space (root at 0). */
const feather = (len, w, color, tipColor, o = {}) => grad(slab([[0, 0], [w * 0.5, len * 0.3], [w * 0.4, len * 0.75], [0, len], [-w * 0.4, len * 0.75], [-w * 0.5, len * 0.3]], o.thick || 0.5, color, { ...FE, bevel: 0, ...o }), color, tipColor, len * 0.35, len);

// ---------------------------------------------------------------- the raptor: small, feathered, quick. It is LONG ALONG Z (it faces +z): 16 wide, 44 long
function raptor() {
  const C = skin(), root = grp(), all = grp(), hip = grp({ at: [0, 13.5, -2.5] }), body = grp({ at: [0, -13.5, 2.5] });
  root.add(all); all.add(hip); hip.add(body);
  // held level: the body, the stiff tail with its bands and its fan of feathers, the folded feathered arms
  body.add(stops(ball(1, RAP.body, { ...FE, seg: 14, s: [4.4, 5, 9.2], at: [0, 14, 0.5], rot: [-0.1, 0, 0] }), [[-0.85, RAP.belly], [-0.3, RAP.body], [0.4, RAP.body], [0.95, RAP.back]]));
  body.add(taper([[0, 14.2, -6], [0, 14.8, -11.5], [0, 15.2, -16.5], [0, 15.4, -20]], [3.5, 2.5, 1.6, 0.8], RAP.body, { ...FE, steps: 8, seg: 8, up: [0, 1, 0], under: RAP.belly }));
  for (const [z, r] of [[-10.5, 2.75], [-13.5, 2.25], [-16.5, 1.75]]) body.add(cyl(r, r + 0.18, 1.3, RAP.back, { ...FE, seg: 8, open: true, at: [0, 14.75 + (z + 10.5) * -0.07, z], rot: [Math.PI / 2, 0, 0] }));
  for (const a of [-0.55, 0, 0.55]) body.add(grp({ at: [0, 15.5, -18], rot: [0, a, 0] }, grp({ rot: [-Math.PI / 2 + 0.12, 0, 0] }, feather(a ? 4 : 4.6, 2.6, RAP.feather, RAP.featherD))));
  for (const sx of [-1, 1]) {
    const wing = grad(slab([[-1, 0.6], [1.5, 1.7], [6, 0.9], [8.6, -1.1], [6.4, -1.2], [6.6, -2.6], [4.4, -2.2], [4.2, -3.3], [2.2, -2.6], [1.4, -3.2], [-0.6, -1.4]], 0.9, RAP.feather, { ...FE, bevel: 0.25 }), RAP.featherD, RAP.feather, -3, -0.6);
    body.add(grp({ at: [sx * 4.3, 15.4, 5.6], rot: [0, 0, sx * 0.16] }, grp({ rot: [0, Math.PI / 2, 0] }, wing)));
    for (const dz of [0, 0.9]) body.add(cone(0.34, 1.5, RAP.claw, { ...FE, seg: 5, at: [sx * 4.5, 14.2 - dz * 0.3, 6.6 + dz], rot: [2, 0, 0] }));
  }
  for (const [z, h] of [[4.5, 2.2], [1.5, 2.6], [-1.5, 2.4], [-4.5, 2]]) body.add(cone(1.1, h, RAP.back, { ...FE, seg: 5, s: [0.6, 1, 1], at: [0, 18.6 + (z > 3 ? 0.2 : 0), z], rot: [-0.7, 0, 0] })); // fuzz along the back
  C.fuse(body);
  // the neck and the head
  const front = C.part({ at: [0, 15.5, 7.5] },
    taper([[0, -1.2, -2], [0, 2, 1.4], [0, 4.6, 2.2], [0, 6.2, 3.8]], [3.7, 2.7, 2.15, 2.2], RAP.body, { ...FE, steps: 8, seg: 8, up: [0, 0, -1], under: RAP.belly }),
    cone(1, 2.4, RAP.back, { ...FE, seg: 5, s: [0.6, 1, 1], at: [0, 3.6, -0.4], rot: [-1, 0, 0] }), cone(1, 2.2, RAP.back, { ...FE, seg: 5, s: [0.6, 1, 1], at: [0, 1.2, -1.2], rot: [-0.9, 0, 0] }));
  const head = C.part({ at: [0, 6.2, 3.8] },
    stops(ball(1, RAP.body, { ...FE, seg: 12, s: [2.7, 2.5, 3.3], at: [0, 0.8, 1.2] }), [[-0.9, RAP.belly], [-0.2, RAP.body], [0.5, RAP.body], [1, RAP.back]]),
    taper([[0, 0.9, 2.2], [0, 0.65, 5.6], [0, 0.3, 8.6]], [2.25, 1.85, 1.2], RAP.body, { ...FE, steps: 5, seg: 8, up: [0, 1, 0], flat: [0.72, 1], under: RAP.belly }),
    ...[-1, 1].flatMap((sx) => [
      grp({ at: [sx * 1.95, 1.5, 2.3], rot: [0, sx * 1.05, 0] }, ball(1.15, RAP.eye, { ...FE, seg: 8 }), bump(0.62, '#1c0c06', { ...FE, sx: 0.42, thick: 0.5, at: [0, 0, 1.1] }), ball(0.22, '#ffffff', { ...FE, seg: 6, at: [-0.3, 0.4, 1.05] })),
      box(2.3, 0.6, 1.1, RAP.dark, { ...FE, at: [sx * 2.2, 2.55, 2.75], rot: [0.55, sx * 1.05, 0] }),
      ...[4.4, 5.8, 7.2].map((z) => cone(0.26, 0.9, RAP.claw, { ...FE, seg: 4, at: [sx * (1.35 - (z - 4.4) * 0.16), -0.15 - (z - 4.4) * 0.08, z], rot: [Math.PI, 0, 0] })),
    ]),
    // the crest of feathers
    ...[[-0.5, 4.4], [-0.95, 5.2], [-1.4, 4.2]].map(([a, len]) => grp({ at: [0, 2.9, 0.4], rot: [a, 0, 0] }, grp({ rot: [0, Math.PI / 2, 0] }, feather(len, 1.7, RAP.feather, RAP.featherD, { thick: 0.7 })))));
  const jaw = C.part({ at: [0, -0.35, 0.8] }, taper([[0, -0.5, 0.4], [0, -0.95, 4.4], [0, -0.75, 7.5]], [1.9, 1.5, 0.85], RAP.belly, { ...FE, steps: 4, seg: 8, up: [0, 1, 0], flat: [0.5, 1.1] }));
  head.add(jaw); front.add(head); body.add(front);
  // bird legs: a feathered thigh, then shin and foot in one piece, with the sickle claw held up off the ground
  const legs = [-1, 1].map((sx) => {
    const low = C.part({ at: [0, -5.5, 2.5] },
      taper([[0, 0.3, 0.2], [0, -4.4, -2.9], [0, -7.3, -1.5]], [1.5, 0.85, 0.8], RAP.back, { ...FE, steps: 6, seg: 6 }),
      taper([[0, -7.3, -1.6], [sx * 0.9, -7.75, 2.4]], [0.85, 0.5], RAP.back, { ...FE, steps: 2, seg: 6 }), taper([[0, -7.3, -1.6], [sx * -0.2, -7.75, 2.7]], [0.85, 0.5], RAP.back, { ...FE, steps: 2, seg: 6 }),
      taper([[-sx * 0.9, -7.3, -1.2], [-sx * 1.1, -6.1, 0.3], [-sx * 1.1, -6.3, 1.9]], [0.75, 0.6, 0.1], RAP.claw, { ...FE, steps: 5, seg: 6 }));
    const g = C.part({ at: [sx * 3.1, 13.5, -2.5] }, taper([[0, 1, -0.6], [0, -2.6, 1.3], [0, -5.5, 2.5]], [3.1, 2.5, 1.5], RAP.body, { ...FE, steps: 5, seg: 8 }));
    g.add(low); all.add(g);
    return { g, low };
  });

  const f = mind();
  function update(s = {}, dt = 0.016) {
    const act = f.step(s, dt), w = f.w, t = f.t, v = Math.abs(s.vx || 0);
    if (act === 'stun' && s.tint != null) { C.stars(root, 30, 7, 0, t, 13); C.apply(s, dt); return; }
    const sw = swing(act === 'attack' ? f.since : 9, 0.25, 0.62), wind = Math.min(1, sw.wind * w.attack + w.charge), hit = sw.hit * w.attack, dz = w.stun;
    const rush = clamp((v - 80) / 80, 0, 1) * w.walk;
    f.ph += (7 + Math.max(v, 40) * 0.085) * dt * w.walk;
    const sn = Math.sin(f.ph), cs = Math.cos(f.ph), br = Math.sin(t * 2.4), shake = Math.sin(t * 47) * (w.hurt + w.charge * 0.4);
    all.position.set(shake * 0.5, Math.abs(cs) * 1.1 * w.walk - wind * 2.2 - w.hurt * 1 - dz * 1, hit * 5 - wind * 2 - w.hurt * 2);
    // the body tips about the hips: nose down to run and to pounce; the tail swings the other way
    const pitch = (0.06 + rush * 0.1) * w.walk - wind * 0.16 + hit * 0.26 - w.hurt * 0.3 + dz * 0.12 + br * 0.012;
    hip.rotation.set(pitch, sn * 0.09 * w.walk + Math.sin(t * 1.1) * 0.06 * w.idle + Math.sin(t * 2.2) * 0.1 * dz, cs * 0.05 * w.walk + Math.sin(t * 2.6) * 0.06 * dz);
    for (let i = 0; i < 2; i++) {
      const k = i ? -1 : 1, a = k * sn, lift = Math.max(0, k * cs);
      legs[i].g.rotation.x = (-a * 0.75 - 0.1) * w.walk + wind * 0.5 - hit * 0.5 + w.hurt * 0.2;
      legs[i].low.rotation.x = (0.25 + lift * 1.0) * w.walk - wind * 0.75 + hit * 0.35 + dz * 0.1;
    }
    // the head stays level while the body tips, looks about when it stands, snaps forward to bite
    const calm = w.idle;
    front.rotation.set(-pitch * 0.8 + Math.sin(f.ph * 2) * 0.05 * w.walk - wind * 0.4 + hit * 0.55 - w.hurt * 0.5 + dz * (0.45 + Math.sin(t * 2.2) * 0.12) + br * 0.02, Math.sin(t * 0.7) * 0.3 * calm, 0);
    head.rotation.set(wind * 0.25 - hit * 0.3 + dz * 0.2 + Math.sin(t * 1.9) * 0.04 * calm, Math.sin(t * 0.7 + 0.6) * 0.35 * calm + Math.sin(t * 5) * 0.1 * dz, Math.sin(t * 0.9) * 0.12 * calm + dz * 0.3);
    const hiss = Math.max(0, Math.sin(t * 0.9 + 1) - 0.8) * 2.5 * calm;
    jaw.rotation.x = hit * 0.75 + w.hurt * 0.55 + dz * 0.3 + hiss + 0.03;
    C.stars(root, 30, 7, dz, t, 13);
    C.apply(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the T. rex: back held level, tiny two-fingered arms, feathery fuzz on its neck and back.
// It never roars: it HISSES, like a crocodile (its attack is a lunging bite that ends in a long open-mouthed hiss). 40 wide, 110 long (along z).
const REX = { body: '#62a14a', back: '#3b7437', belly: '#f1e4a8', fuzz: '#b9552a', fuzzL: '#ec9a48', eye: '#ffb82e', tooth: '#fff8e6', mouth: '#8c3048', tongue: '#ec7b92', claw: '#3a3226', dark: '#2c5a2c' };
const SK = { rough: 0.7 };
const REXBAND = [[-0.85, REX.belly], [-0.3, REX.body], [0.35, REX.body], [0.9, REX.back]];
/** A tuft of feathery fuzz standing on p, leaning back. */
const tuft = (p, r, h, lean = -0.8, o = {}) => grad(cone(r, h, REX.fuzz, { ...SK, seg: 6, s: [0.7, 1, 1], at: [p[0], p[1] + h * 0.3, p[2] - h * 0.25], rot: [lean, 0, 0], ...o }), REX.fuzz, REX.fuzzL, -h * 0.2, h * 0.5);
/** A dark stripe over a round back: part of a ring across the body at c, as wide as the body there. */
const stripe = (c, rx, ry, w, a = 2.5) => solid(new THREE.CylinderGeometry(1, 1, 1, 12, 1, true, Math.PI - a / 2, a), REX.dark, { ...SK, at: c, rot: [Math.PI / 2, 0, 0], s: [rx, w, ry] });

function trex() {
  const C = skin(), root = grp(), all = grp(), hip = grp({ at: [0, 40, -8] }), body = grp({ at: [0, -40, 8] });
  root.add(all); all.add(hip); hip.add(body);
  body.add(stops(ball(1, REX.body, { ...SK, seg: 20, s: [14, 16, 25], at: [0, 43, -1], rot: [-0.08, 0, 0] }), REXBAND));
  body.add(stops(ball(1, REX.body, { ...SK, seg: 16, s: [13.5, 14.5, 15], at: [0, 41.5, -13] }), REXBAND));
  const topY = (z) => 43 + 16 * Math.sqrt(Math.max(0.05, 1 - ((z + 1) / 25) ** 2)) + (z + 1) * 0.08;
  for (const z of [10, 0, -10]) { const k = Math.sqrt(1 - ((z + 1) / 25) ** 2); body.add(stripe([0, 43 + (z + 1) * 0.08, z], 14 * k + 0.3, 16 * k + 0.3, 4.4)); }
  // the fuzz: a soft saddle of feathers along the back, with tufts standing out of it
  body.add(grad(ball(1, REX.fuzz, { ...SK, seg: 12, s: [8, 4, 21], at: [0, 55.6, -3], rot: [-0.08, 0, 0] }), REX.fuzz, REX.fuzzL, 0, 1));
  for (let i = 0; i < 9; i++) { const z = 16 - i * 4.6; body.add(tuft([0, topY(z) - 1, z], 3.2, 6.5 - Math.abs(i - 3) * 0.35)); if (i % 2) for (const sx of [-1, 1]) body.add(tuft([sx * 4.6, topY(z) - 2.4, z + 2], 2.4, 4.4)); }
  C.fuse(body);
  // the tail, in two parts, held straight out
  const tailB = C.part({ at: [0, 42, -22] }, taper([[0, 0, 6], [0, 0.5, -8], [0, 1, -17]], [12.5, 9.6, 7.3], REX.body, { ...SK, steps: 6, seg: 12, up: [0, 1, 0], under: REX.belly }),
    stripe([0, 0.4, -5], 10.3, 10.3, 3.8), stripe([0, 0.8, -13], 8.5, 8.5, 3.4), tuft([0, 9.8, -2], 2.8, 5), tuft([0, 8.4, -9], 2.4, 4));
  const tailT = C.part({ at: [0, 1, -17] }, taper([[0, 0, 1.5], [0, 0.6, -8], [0, 1, -15.5]], [7.4, 4.7, 1.7], REX.body, { ...SK, steps: 6, seg: 10, up: [0, 1, 0], under: REX.belly, capB: 1 }),
    stripe([0, 0.3, -4], 6.25, 6.25, 3), stripe([0, 0.7, -10], 4.1, 4.1, 2.6));
  tailB.add(tailT); body.add(tailB);
  // the neck, with its mane
  const front = C.part({ at: [0, 47, 15] }, taper([[0, -3, -7], [0, 4, 5], [0, 9, 11]], [14, 11.6, 10.2], REX.body, { ...SK, steps: 6, seg: 12, up: [0, 0.8, -0.6], under: REX.belly }),
    grad(ball(1, REX.fuzz, { ...SK, seg: 10, s: [6.5, 3.4, 10], at: [0, 13, -1], rot: [-0.75, 0, 0] }), REX.fuzz, REX.fuzzL, 0, 1),
    tuft([0, 18.5, 4.5], 3, 6, -0.5), tuft([0, 15.5, 0], 3.2, 6.5, -0.6), tuft([0, 12, -4.5], 3.2, 6.5, -0.7), tuft([4, 14.5, 2], 2.3, 4.2, -0.6), tuft([-4, 14.5, 2], 2.3, 4.2, -0.6));
  // the head: a big boxy skull and snout, heavy brows, a row of teeth
  const head = C.part({ at: [0, 9, 11] },
    stops(box(18, 15, 17, REX.body, { ...SK, r: 5.5, at: [0, 3, 5] }), [[-2, REX.body], [7, REX.back]]),
    stops(box(14.5, 10, 17, REX.body, { ...SK, r: 4, at: [0, 2, 18.6] }), [[-1, REX.body], [5, REX.back]]),
    box(11.5, 1, 16, REX.mouth, { ...SK, at: [0, -2.7, 18] }),
    ...[-1, 1].flatMap((sx) => [
      box(7.4, 3.4, 9, REX.dark, { ...SK, r: 1.6, at: [sx * 6.3, 10.3, 9.5], rot: [0.22, sx * 0.25, sx * 0.3] }),
      bump(1.1, REX.dark, { ...SK, thick: 0.5, at: [sx * 3.2, 6.9, 25], rot: [-1.2, 0, 0] }),
      ...[11.5, 15, 18.5, 22, 25].map((z, i) => cone(1.05, 3 - (i % 2) * 0.6, REX.tooth, { ...SK, seg: 6, at: [sx * (6.3 - (z > 23 ? 0.9 : 0)), -3.9, z], rot: [Math.PI, 0, 0] })),
    ]),
    cone(1, 2.6, REX.tooth, { ...SK, seg: 6, at: [-2.6, -3.8, 26.6], rot: [Math.PI, 0, 0] }), cone(1, 2.6, REX.tooth, { ...SK, seg: 6, at: [2.6, -3.8, 26.6], rot: [Math.PI, 0, 0] }));
  const eyes = C.part({ at: [0, 6.8, 9.5] }, ...[-1, 1].map((sx) => grp({ at: [sx * 8.1, 0, 0], rot: [0, sx * 0.95, 0] }, eyeParts(2.5, { iris: REX.eye, pupil: '#1c0c06', slit: true, seg: 12 }))));
  const jaw = C.part({ at: [0, -2.4, 4] },
    stops(box(13.4, 5.6, 23, REX.body, { ...SK, r: 2.7, at: [0, -3, 10] }), [[-2.6, REX.belly], [1, REX.body]]),
    box(10.6, 0.8, 19, REX.mouth, { ...SK, at: [0, -0.4, 10.5] }), ball(1, REX.tongue, { ...SK, seg: 10, s: [3.6, 1.3, 8], at: [0, -0.1, 11] }),
    ...[-1, 1].flatMap((sx) => [9, 13, 17, 20.5].map((z, i) => cone(0.95, 2.6 - (i % 2) * 0.5, REX.tooth, { ...SK, seg: 6, at: [sx * 5.5, 0.6, z] }))));
  head.add(eyes, jaw); front.add(head); body.add(front);
  // the tiny arms: two fingers each
  const arms = C.part({ at: [0, 36.5, 19] }, ...[-1, 1].flatMap((sx) => [
    taper([[sx * 8.4, 2.4, -2.5], [sx * 10.6, -3.6, 1.5]], [3.2, 2.3], REX.body, { ...SK, steps: 3, seg: 8 }),
    taper([[sx * 10.6, -3.6, 1.5], [sx * 9.8, -4.6, 7]], [2.3, 1.7], REX.body, { ...SK, steps: 3, seg: 8 }),
    cone(0.8, 2.6, REX.claw, { ...SK, seg: 6, at: [sx * 10.4, -5, 8.4], rot: [1.9, 0, 0] }), cone(0.8, 2.6, REX.claw, { ...SK, seg: 6, at: [sx * 8.8, -5, 8.4], rot: [1.9, 0, 0] })]));
  body.add(arms);
  // the legs: a great drumstick, then shin and three-toed foot in one piece
  const legs = [-1, 1].map((sx) => {
    const low = C.part({ at: [0, -17, 6] },
      taper([[0, 1.5, 0.5], [0, -12.5, -7], [0, -19.6, -4.5]], [6.7, 4.4, 4.5], REX.body, { ...SK, steps: 7, seg: 10, tip: REX.back, tipAt: 0.3 }),
      ...[-1, 0, 1].flatMap((i) => [taper([[i * 1.4, -19.6, -4.5], [i * 4.6, -21, 6.6 - Math.abs(i) * 1.6]], [3.7, 2.4], REX.back, { ...SK, steps: 2, seg: 8, capB: 0.4 }),
        cone(1.7, 4, REX.claw, { ...SK, seg: 6, at: [i * 5, -21.4, 8.6 - Math.abs(i) * 1.6], rot: [1.75, 0, -i * 0.25] })]));
    const g = C.part({ at: [sx * 10.6, 40, -8] }, stops(taper([[0, 2, -2.5], [0, -8, 3], [0, -17, 6]], [9.6, 9.4, 6.8], REX.body, { ...SK, steps: 8, seg: 14, up: [0, 0, 1], flat: [1.2, 0.82] }), [[-17, REX.body], [0, REX.body], [8, REX.back]]));
    g.add(low); all.add(g);
    return { g, low };
  });

  const f = mind();
  function update(s = {}, dt = 0.016) {
    const act = f.step(s, dt), w = f.w, t = f.t, v = Math.abs(s.vx || 0);
    if (act === 'stun' && s.tint != null) { C.stars(root, 80, 16, 0, t, 34); C.apply(s, dt); return; }
    const sw = swing(act === 'attack' ? f.since : 9, 0.55, 1.4, 0.42), wind = Math.min(1, sw.wind * w.attack + w.charge), hit = sw.hit * w.attack, dz = w.stun;
    f.ph += (2.4 + Math.max(v, 30) * 0.045) * dt * w.walk;
    const sn = Math.sin(f.ph), cs = Math.cos(f.ph), br = Math.sin(t * 1.5), shake = Math.sin(t * 43) * (w.hurt + w.charge * 0.5), hiss = Math.sin(t * 38) * hit;
    all.position.set(shake * 1, Math.abs(cs) * 2.6 * w.walk - wind * 4 - w.hurt * 1.5 - dz * 2, hit * 9 - wind * 4 - w.hurt * 4);
    const pitch = 0.03 * w.walk - wind * 0.13 + hit * 0.2 - w.hurt * 0.2 + dz * 0.08 + br * 0.008;
    hip.rotation.set(pitch, sn * 0.06 * w.walk + Math.sin(t * 0.7) * 0.03 * w.idle, cs * 0.035 * w.walk + Math.sin(t * 2.1) * 0.03 * dz);
    for (let i = 0; i < 2; i++) {
      const k = i ? -1 : 1, a = k * sn, lift = Math.max(0, k * cs);
      legs[i].g.rotation.x = (-a * 0.5 - 0.05) * w.walk + wind * 0.3 - hit * 0.32 + w.hurt * 0.1;
      legs[i].low.rotation.x = (0.12 + lift * 0.75) * w.walk - wind * 0.42 + hit * 0.2;
    }
    const calm = w.idle + w.walk * 0.4;
    front.rotation.set(-pitch * 0.8 + Math.sin(f.ph * 2 + 0.5) * 0.03 * w.walk - wind * 0.36 + hit * 0.2 - w.hurt * 0.4 + dz * (0.42 + Math.sin(t * 1.8) * 0.08) + br * 0.015, Math.sin(t * 0.6) * 0.2 * calm + Math.sin(t * 1.8 + 1) * 0.12 * dz, 0);
    head.rotation.set(wind * 0.3 - hit * 0.12 + dz * 0.2 + Math.sin(t * 1.1) * 0.03 * calm, Math.sin(t * 0.6 + 0.7) * 0.22 * calm, Math.sin(t * 0.8) * 0.05 * calm + hiss * 0.03 + dz * 0.22);
    jaw.rotation.x = 0.04 + Math.max(0, br) * 0.05 * calm + hit * (0.62 + hiss * 0.03) + w.hurt * 0.5 + dz * 0.32;
    tailB.rotation.set(-pitch * 0.5 - hit * 0.22 + wind * 0.1 + w.hurt * 0.2 - dz * 0.14, -sn * 0.14 * w.walk + Math.sin(t * 0.9) * 0.09 * (1 - w.walk), 0);
    tailT.rotation.set(-hit * 0.2 - dz * 0.12, -Math.sin(f.ph - 0.9) * 0.2 * w.walk + Math.sin(t * 0.9 - 0.8) * 0.14 * (1 - w.walk), 0);
    arms.rotation.x = Math.sin(t * 3.1) * 0.1 + Math.sin(t * 9) * 0.12 * (wind + hit) - hit * 0.5 + w.hurt * 0.6 - sn * 0.12 * w.walk;
    eyes.scale.y = Math.max(0.1, 1 - f.shut * 0.9 * (1 - w.attack) - w.hurt * 0.88 - dz * 0.4);
    C.stars(root, 78, 16, dz, t, 40);
    C.apply(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ================================================================ THE FUTURE CITY
const DR = { shell: '#eef2f8', shade: '#9aa7ba', dark: '#262d3c', red: '#ff1a0c', warn: '#ffb400', blue: '#3fd0ff' };
const DM = { rough: 0.4, metal: 0.25 };
/** A box with rounded edges and few triangles (the kit's is three times as fine). */
function rbox(w, h, d, r, color, o = {}) {
  const m = solid(new RoundedBoxGeometry(w, h, d, o.seg || 2, Math.min(r, w / 2, h / 2, d / 2)), color, o);
  return m;
}

// ---------------------------------------------------------------- the drone: a security robot gone rogue. It hovers, and shoots with both arms
function drone() {
  const C = skin(), root = grp(), all = grp({ at: [0, 9.6, 0] }), body = grp();
  root.add(all); all.add(body);
  body.add(stops(ball(1, DR.shell, { ...DM, seg: 18, s: [8.4, 6.2, 8.4] }), [[-0.9, DR.shade], [-0.1, DR.shell]]));
  body.add(ball(1, DR.dark, { ...DM, seg: 14, s: [6.6, 3.2, 3], at: [0, 0.7, 6.1] })); // the dark visor
  body.add(solid(new THREE.TorusGeometry(8.25, 0.6, 5, 20), DR.warn, { ...DM, at: [0, -1.6, -0.4], rot: [Math.PI / 2 - 0.16, 0, 0] })); // a warning stripe round its waist
  body.add(dome(4.4, 1.1, DR.dark, { ...DM, seg: 12, at: [0, 2.5, -0.6] }));
  body.add(rod([1.6, 6, -1.4], [2.3, 7.7, -2], 0.28, DR.dark, { ...DM, seg: 5 }));
  body.add(cyl(3, 4.4, 1.9, DR.dark, { ...DM, seg: 14, at: [0, -6.3, 0] }));
  for (const sx of [-1, 1]) body.add(ball(2.1, DR.dark, { ...DM, seg: 10, at: [sx * 8.3, -0.8, 0] }));
  C.fuse(body);
  const eyeMat = own(DR.red, { rough: 0.25, glow: 1.4 }), jetMat = own(DR.blue, { rough: 0.3, glow: 1.8 }), tipMat = own(DR.red, { rough: 0.3, glow: 1.2 });
  const eye = C.part({ at: [0, 0.7, 8] }, ball(2.1, DR.red, { mat: eyeMat, seg: 12, s: [1, 1, 0.7], shadow: false }));
  const brow = C.part({ at: [0, 3.1, 7.1] }, rbox(5.6, 1.9, 2.4, 0.6, DR.dark, { ...DM, seg: 1, at: [-2.5, 0.4, 0], rot: [0.45, -0.3, -0.36] }), rbox(5.6, 1.9, 2.4, 0.6, DR.dark, { ...DM, seg: 1, at: [2.5, 0.4, 0], rot: [0.45, 0.3, 0.36] }));
  const light = C.part({ at: [2.35, 7.9, -2] }, ball(0.8, DR.red, { mat: tipMat, seg: 8, shadow: false }));
  const jet = C.part({ at: [0, -7.3, 0] }, cyl(2.5, 3.3, 0.7, DR.blue, { mat: jetMat, seg: 12, shadow: false }));
  all.add(eye, brow, light, jet);
  const muzzles = [];
  const arms = [-1, 1].map((sx) => {
    const g = C.part({ at: [sx * 9.6, -0.8, 0] }, cyl(1.25, 1.5, 6.4, DR.shade, { ...DM, seg: 10, at: [0, 0, 3], rot: [Math.PI / 2, 0, 0] }), cyl(1.75, 1.75, 1.5, DR.dark, { ...DM, seg: 10, at: [0, 0, 5.4], rot: [Math.PI / 2, 0, 0] }),
      cyl(0.8, 0.8, 0.5, '#c0261c', { ...DM, seg: 8, at: [0, 0, 6.3], rot: [Math.PI / 2, 0, 0] }), rbox(1.2, 2.6, 3, 0.4, DR.dark, { ...DM, seg: 1, at: [0, 1.5, 1.2] }));
    const mz = grp({ at: [0, 0, 6.8] }); g.add(mz); muzzles.push(mz);
    all.add(g); return g;
  });

  const f = mind();
  function update(s = {}, dt = 0.016) {
    const act = f.step(s, dt), w = f.w, t = f.t, v = Math.abs(s.vx || 0);
    if (act === 'stun' && s.tint != null) { C.stars(root, 21, 7, 0, t); C.apply(s, dt); return; }
    const sw = swing(act === 'attack' ? f.since : 9, 0.3, 0.62), wind = Math.min(1, sw.wind * w.attack + w.charge), hit = sw.hit * w.attack, dz = w.stun;
    const rush = clamp(v / 100, 0, 1) * (1 - w.attack), shake = Math.sin(t * 53) * (w.hurt + w.charge * 0.4), hov = Math.sin(t * 3.1);
    all.position.set(shake * 0.6 + Math.sin(t * 2) * 1.2 * dz, 9.6 + hov * 0.7 * (1 - dz * 0.5) - dz * 2.2 + wind * 0.6, -hit * 1.6 - w.hurt * 1.5);
    all.rotation.set(rush * 0.3 - wind * 0.12 - hit * 0.2 - w.hurt * 0.35 + dz * 0.25, w.hurt * Math.sin(t * 24) * 0.5, Math.sin(t * 1.7) * 0.05 + Math.sin(t * 2.6) * 0.22 * dz);
    // the eye scans from side to side, glares when it aims, flickers when it is dizzy
    eye.position.x = Math.sin(t * 0.9) * 1.9 * (1 - w.attack - w.charge) * (1 - dz);
    eye.scale.setScalar(1 + wind * 0.25 + hit * 0.1 - w.hurt * 0.3);
    eyeMat.emissiveIntensity = (1 + Math.sin(t * 5) * 0.08 + wind * 0.35) * (1 - dz * (0.6 + Math.sin(t * 31) * 0.3)) * (1 - w.hurt * 0.5 * (Math.sin(t * 60) > 0 ? 1 : 0));
    brow.position.y = 3.1 - wind * 0.7 - hit * 0.4 + w.hurt * 1 + dz * 0.9;
    for (let i = 0; i < 2; i++) {
      const a = arms[i], sx = i ? 1 : -1;
      a.position.z = -hit * 1.8 + wind * 0.5;
      a.rotation.set(Math.sin(t * 1.3 + i * 2) * 0.12 * (1 - w.attack) + dz * 1.1 - w.hurt * 0.7, -sx * (0.12 * (wind + hit)), 0);
    }
    tipMat.emissiveIntensity = (Math.sin(t * 6) > 0.3 ? 0.9 : 0.15) + wind * 0.5 + hit * 0.5;
    jetMat.emissiveIntensity = (0.9 + Math.sin(t * 40) * 0.12 + rush * 0.3) * (1 - dz * 0.6);
    jet.scale.setScalar(1 + Math.sin(t * 34) * 0.06 - dz * 0.3);
    C.stars(root, 21, 7, dz, t);
    C.apply(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update, parts: { muzzle: muzzles[0], muzzles } };
}
/** The drone's shot: a red bolt, flying towards +z. */
function shotLaserBad() {
  const root = grp(), g = grp({ at: [0, 3, 0] });
  root.add(g);
  const coreMat = own('#ffe2da', { rough: 0.3, glow: 2.4, glowColor: '#ff8a70' });
  g.add(cap(0.95, 8, '#ffe2da', { mat: coreMat, rot: [Math.PI / 2, 0, 0], at: [0, 0, 0.6], shadow: false }),
    cap(2, 8.6, DR.red, { rough: 0.4, glow: 1.5, opacity: 0.5, rot: [Math.PI / 2, 0, 0], at: [0, 0, 0.6], shadow: false }),
    cone(1.6, 4, DR.red, { rough: 0.4, glow: 1.5, opacity: 0.5, seg: 10, rot: [-Math.PI / 2, 0, 0], at: [0, 0, -5.4], shadow: false }));
  const seed = Math.random() * 9;
  function update(s = {}) { const t = (s.t || 0) + seed, p = Math.sin(t * 40); g.scale.set(1 + p * 0.1, 1 + p * 0.1, 1 - p * 0.04); coreMat.emissiveIntensity = 1.2 + p * 0.15; }
  update({ t: 0 });
  return { root, update };
}

// ================================================================ THE UNIVERSE OF EVIL (these stand next to the heroes' giant robot, which is 96 tall)
const EV = { armor: '#514a6e', armorL: '#756d96', armorD: '#2c2739', trim: '#c0242f', bone: '#efe4c8', gold: '#d0a53c', red: '#ff2414', hole: '#0e0b14', wood: '#6a4636', purple: '#9a3df0' };
const EM = { rough: 0.45, metal: 0.3 };
const EBAND = [[-1, EV.armorD], [0.1, EV.armor], [1, EV.armorL]];

/** The jagged club: it stands along +y of its own space, held at 0. */
function evilClub(len, r) {
  const g = grp({}, cyl(r * 0.3, r * 0.3, len * 0.44, EV.armorD, { ...EM, seg: 8, at: [0, len * 0.06, 0] }), ball(r * 0.42, EV.gold, { ...EM, seg: 8, at: [0, -len * 0.16, 0] }),
    cyl(r, r * 0.6, len * 0.62, EV.wood, { ...EM, seg: 10, at: [0, len * 0.59, 0] }), dome(r, Math.PI / 2, EV.wood, { ...EM, seg: 10, rings: 3, at: [0, len * 0.9, 0], s: [1, 0.5, 1] }),
    cyl(r * 0.82, r * 0.78, len * 0.05, EV.gold, { ...EM, seg: 10, at: [0, len * 0.5, 0] }), cyl(r * 1.04, r * 1.02, len * 0.05, EV.gold, { ...EM, seg: 10, at: [0, len * 0.82, 0] }),
    spike([0, len * 0.93, 0], [0, 1, 0], r * 0.36, r * 1.1, EV.bone, { ...EM, seg: 6 }));
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + row * 0.63, y = len * (0.58 + row * 0.1), rr = r * (0.7 + row * 0.11);
    g.add(spike([Math.sin(a) * rr, y, Math.cos(a) * rr], [Math.sin(a), 0.25, Math.cos(a)], r * 0.3, r * 0.95, EV.bone, { ...EM, seg: 5 }));
  }
  return g;
}

// ---------------------------------------------------------------- the evil knight: a hulking soldier in dark armour, with a jagged club
function evilknight() {
  const C = skin(), root = grp(), all = grp(), up = grp({ at: [0, 30, 0] }), torso = grp(), low = grp();
  root.add(all); all.add(low, up); up.add(torso);
  low.add(rbox(27, 11, 18, 4, EV.armorD, { ...EM, at: [0, 27, 0] }), cyl(13.6, 13.6, 2.4, EV.gold, { ...EM, seg: 14, at: [0, 31, 0], s: [1, 1, 0.68] }),
    slab([[-5.5, 4], [5.5, 4], [5.5, -7], [0, -11.5], [-5.5, -7]], 1.4, EV.trim, { ...EM, bevel: 0.3, at: [0, 24, 9.4], rot: [-0.06, 0, 0] }), gem(2.2, EV.gold, { ...EM, at: [0, 24.5, 10.6], s: [1, 1.3, 0.5] }));
  C.fuse(low);
  // the chest: a great barrel with a breastplate and a glowing red stone, spiked shoulders
  const glowMat = own(EV.red, { rough: 0.3, glow: 1.1 });
  torso.add(stops(ball(1, EV.armor, { ...EM, seg: 18, s: [20, 15.5, 13.5], at: [0, 15, 0] }), EBAND),
    rbox(22, 15, 5, 2.4, EV.armorL, { ...EM, at: [0, 15.5, 11], rot: [-0.1, 0, 0] }), gem(3.6, EV.red, { mat: glowMat, at: [0, 16.2, 13.6], s: [1, 1.25, 0.5], shadow: false }),
    slab([[-9, 5.5], [-6.5, 5.5], [0, -3], [6.5, 5.5], [9, 5.5], [0, -6.5]], 1, EV.gold, { ...EM, bevel: 0.2, at: [0, 15.5, 13.6], rot: [-0.1, 0, 0] }),
    solid(new THREE.TorusGeometry(8.6, 2, 6, 14), EV.gold, { ...EM, at: [0, 28, 1.5], rot: [Math.PI / 2, 0, 0] }));
  for (const sx of [-1, 1]) {
    torso.add(stops(ball(1, EV.armorL, { ...EM, seg: 14, s: [10.4, 8.6, 10.8], at: [sx * 19.5, 24, 0] }), [[-1, EV.armor], [0.6, EV.armorL]]));
    torso.add(spike([sx * 21, 30.5, 0], [sx * 0.45, 1, 0], 3, 11, EV.bone, EM), spike([sx * 25.5, 27, 4.5], [sx * 1, 0.7, 0.5], 2.4, 8, EV.bone, EM), spike([sx * 25.5, 27, -4.5], [sx * 1, 0.7, -0.5], 2.4, 8, EV.bone, EM));
  }
  C.fuse(torso);
  // the helmet, sunk between the shoulders: a dark slit with two red eyes, horns, a crest
  const eyeMat = own(EV.red, { rough: 0.3, glow: 1.3 });
  const head = C.part({ at: [0, 28.5, 3] },
    stops(rbox(15.5, 13.5, 15.5, 4.6, EV.armor, { ...EM, at: [0, 6.6, 0] }), [[-6, EV.armorD], [6, EV.armor]]),
    rbox(12.6, 3.8, 3, 1, EV.hole, { ...EM, seg: 1, at: [0, 7.6, 6.7] }), rbox(9, 5, 4, 1.6, EV.armorL, { ...EM, seg: 1, at: [0, 2.6, 6.6], rot: [0.25, 0, 0] }),
    box(3.6, 1.5, 1.2, EV.red, { mat: eyeMat, at: [-3.1, 7.5, 8], rot: [0, 0, -0.3], shadow: false }), box(3.6, 1.5, 1.2, EV.red, { mat: eyeMat, at: [3.1, 7.5, 8], rot: [0, 0, 0.3], shadow: false }),
    grp({ at: [0, 12.6, -0.5], rot: [0, Math.PI / 2, 0] }, slab([[-7, 0], [-4.5, 4.5], [0, 5.6], [5, 4], [7.5, 0]], 1.8, EV.trim, { ...EM, bevel: 0.4 })),
    ...[-1, 1].map((sx) => taper([[sx * 6.6, 8.6, 0], [sx * 11, 10.4, 0.4], [sx * 12.6, 14.5, 1], [sx * 11.6, 18, 1.4]], [2.7, 2.3, 1.5, 0.3], EV.bone, { ...EM, steps: 7, seg: 7 })));
  torso.add(head);
  // arms: the right one (at +x) carries the club
  const arms = [-1, 1].map((sx) => {
    const fore = C.part({ at: [0, -13, 0] }, taper([[0, 1, 0], [0, -6, 0], [0, -12, 0]], [5, 6.2, 6.8], EV.armorL, { ...EM, steps: 4, seg: 10 }), cyl(7.3, 7.3, 2, EV.gold, { ...EM, seg: 10, at: [0, -11, 0] }),
      ball(1, EV.armorD, { ...EM, seg: 12, s: [6.6, 6, 7.2], at: [0, -15.6, 0.5] }), ...[-1, 0, 1].map((i) => spike([i * 3.4, -17.5, 6], [i * 0.2, -0.45, 1], 1.5, 4.4, EV.bone, { ...EM, seg: 5 })));
    const g = C.part({ at: [sx * 21, 21, 0] }, limb([0, 0, 0], [0, -11, 0], 5.6, EV.armor, EM), ball(5.6, EV.armorL, { ...EM, seg: 10, at: [0, -13, -0.5] }));
    g.add(fore); torso.add(g);
    return { g, fore, sx };
  });
  const club = C.part({ at: [0, -15.6, 0.5] }, evilClub(36, 6));
  arms[1].fore.add(club);
  const legs = [-1, 1].map((sx) => {
    const g = C.part({ at: [sx * 9, 26, 0] }, rbox(11.5, 15, 13, 3.5, EV.armor, { ...EM, at: [0, -8, 0] }), ball(5, EV.armorL, { ...EM, seg: 10, at: [0, -9.5, 5.6] }), spike([0, -9.5, 9.6], [0, 0.3, 1], 1.8, 5.5, EV.bone, { ...EM, seg: 6 }),
      stops(rbox(13.5, 10.4, 19.5, 3.5, EV.armorD, { ...EM, at: [0, -20.8, 2.6] }), [[-5, EV.armorD], [5, EV.armor]]), cyl(7, 7, 1.6, EV.gold, { ...EM, seg: 10, at: [0, -15.4, 0], s: [1, 1, 0.95] }));
    all.add(g); return g;
  });

  const f = mind();
  function update(s = {}, dt = 0.016) {
    const act = f.step(s, dt), w = f.w, t = f.t, v = Math.abs(s.vx || 0);
    if (act === 'stun' && s.tint != null) { C.stars(root, 88, 20, 0, t); C.apply(s, dt); return; }
    const sw = swing(act === 'attack' ? f.since : 9, 0.55, 1.25, 0.25), wind = Math.min(1, sw.wind * w.attack + w.charge), hit = sw.hit * w.attack, dz = w.stun;
    f.ph += (2.6 + Math.max(v, 40) * 0.032) * dt * w.walk;
    const sn = Math.sin(f.ph), cs = Math.cos(f.ph), br = Math.sin(t * 1.7), shake = Math.sin(t * 43) * (w.hurt + w.charge * 0.5 + hit * 0.3);
    all.position.set(shake * 1, Math.abs(cs) * 1.6 * w.walk - hit * 3.5 - dz * 1.5, hit * 3 - w.hurt * 3);
    up.rotation.set(0.04 * w.walk - wind * 0.28 + hit * 0.48 - w.hurt * 0.3 + dz * (0.22 + Math.sin(t * 1.9) * 0.06) + br * 0.012, sn * 0.12 * w.walk - wind * 0.3 + hit * 0.15, -sn * 0.04 * w.walk + Math.sin(t * 2.3) * 0.05 * dz);
    up.scale.setScalar(1 + br * 0.012);
    for (let i = 0; i < 2; i++) { const k = i ? -1 : 1; legs[i].rotation.x = -k * sn * 0.5 * w.walk + hit * (i ? -0.5 : 0.35) - wind * (i ? 0.1 : -0.15); legs[i].position.y = 26 + Math.max(0, k * cs) * 2.6 * w.walk - hit * 3; }
    const calm = 1 - w.attack - w.hurt;
    head.rotation.set(-up.rotation.x * 0.6 + w.hurt * -0.3 + dz * 0.3 + hit * 0.1, Math.sin(t * 0.6) * 0.3 * calm * (1 - dz) + Math.sin(t * 3) * 0.2 * dz, dz * 0.25 + Math.sin(t * 0.9) * 0.03);
    // the left arm swings; the right one lifts the club over his head and brings it down
    const L = arms[0], Rr = arms[1];
    L.g.rotation.set(-(sn * 0.45 * w.walk - wind * 0.5 + hit * 0.7 - w.hurt * 0.6 + br * 0.03), 0, -(0.14 + wind * 0.3 + w.hurt * 0.7 + dz * 0.1));
    L.fore.rotation.x = -(0.3 + Math.max(0, sn) * 0.3 * w.walk + wind * 0.5 + w.hurt * 0.3);
    Rr.g.rotation.set(-(0.12 - sn * 0.22 * w.walk + wind * 2.85 + hit * 0.3 - w.hurt * 0.3 + br * 0.03), 0, 0.14 + wind * 0.1 + w.hurt * 0.5 + dz * 0.1);
    Rr.fore.rotation.x = -(0.55 * (1 - hit) + wind * 0.4 - dz * 0.35);
    club.rotation.set(1.0 + wind * 0.65 + hit * 1.95 + dz * 1.2 + Math.sin(t * 1.7 + 1) * 0.03, 0, 0);
    eyeMat.emissiveIntensity = (1 + Math.sin(t * 4) * 0.12 + wind * 0.4) * (1 - dz * 0.7) * (w.hurt > 0.3 && Math.sin(t * 60) > 0 ? 0.3 : 1);
    glowMat.emissiveIntensity = 0.75 + Math.sin(t * 2.2) * 0.2 + wind * 0.5;
    C.stars(root, 88, 20, dz, t);
    C.apply(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the evil bat: a flying gargoyle-machine, all spikes and jagged wings
function evilbat() {
  const C = skin(), root = grp(), all = grp({ at: [0, 17, 0] }), body = grp();
  root.add(all); all.add(body);
  body.add(stops(ball(1, EV.armor, { ...EM, seg: 16, s: [10.5, 9.5, 14], at: [0, 0, -1] }), EBAND));
  body.add(stops(rbox(15, 11, 12, 4, EV.armor, { ...EM, at: [0, 1, 11] }), [[-5, EV.armorD], [5, EV.armor]]), rbox(13, 3.6, 3, 1, EV.hole, { ...EM, seg: 1, at: [0, 2.6, 16.2] }));
  for (const sx of [-1, 1]) {
    body.add(taper([[sx * 5.5, 5.5, 9], [sx * 9.5, 10, 7], [sx * 10.5, 15, 3.5]], [2.8, 2, 0.3], EV.bone, { ...EM, steps: 6, seg: 7 })); // horns
    body.add(taper([[sx * 4, -8, 2], [sx * 5, -12.5, 4], [sx * 5, -14.5, 7.5]], [2, 1.5, 0.3], EV.bone, { ...EM, steps: 5, seg: 6 })); // talons
    body.add(spike([sx * 9.5, 4, -2], [sx, 0.5, -0.2], 2.2, 7, EV.bone, EM));
  }
  for (const [z, h] of [[4, 6], [-3, 7.5], [-10, 6]]) body.add(spike([0, 9 - Math.abs(z + 3) * 0.12, z], [0, 1, -0.35], 2.4, h, EV.bone, EM));
  body.add(taper([[0, 0, -13], [0, 1.5, -19], [0, 0.5, -24]], [4.5, 2.6, 1.6], EV.armorD, { ...EM, steps: 5, seg: 8 }), spike([0, 0.4, -24], [0, -0.1, -1], 2.6, 7.5, EV.bone, EM));
  body.add(cyl(4.4, 5.4, 3, EV.armorD, { ...EM, seg: 12, at: [0, -9.6, -3] }), solid(new THREE.TorusGeometry(10.6, 1.1, 5, 16), EV.gold, { ...EM, at: [0, 0, 4.6], s: [1, 0.9, 1] }));
  C.fuse(body);
  const eyeMat = own(EV.red, { rough: 0.3, glow: 1.3 }), jetMat = own(EV.purple, { rough: 0.3, glow: 1.5 });
  const eyes = C.part({ at: [0, 2.7, 17.4] }, box(4, 1.7, 1.2, EV.red, { mat: eyeMat, at: [-3.2, 0, 0], rot: [0, 0, -0.3], shadow: false }), box(4, 1.7, 1.2, EV.red, { mat: eyeMat, at: [3.2, 0, 0], rot: [0, 0, 0.3], shadow: false }));
  const jet = C.part({ at: [0, -11.4, -3] }, cyl(3.6, 4.6, 0.9, EV.purple, { mat: jetMat, seg: 12, shadow: false }));
  const jaw = C.part({ at: [0, -2.6, 8] }, stops(rbox(13.6, 5, 11, 2.2, EV.armorD, { ...EM, at: [0, -2, 5] }), [[-2.5, EV.armorD], [2.5, EV.armor]]),
    ...[-4.5, -1.5, 1.5, 4.5].map((x, i) => cone(1.1, 3.4 - (i % 3 ? 0.8 : 0), EV.bone, { ...EM, seg: 6, at: [x, 1.6, 9.6] })));
  all.add(eyes, jet, jaw);
  const wings = [-1, 1].map((sx) => {
    const X = (pts) => pts.map(([x, y]) => [x * sx, y]), W = { ...EM, bevel: 0.5 };
    const outer = C.part({ at: [sx * 13, 0.5, 0] }, grp({ rot: [-0.6, 0, 0] },
      stops(slab(X([[0, 4.5], [7, 6.5], [15.5, 1.5], [11, -0.5], [12.5, -6], [7, -3.5], [4.5, -10], [0, -8]]), 1.8, EV.armor, W), [[-10, EV.armorD], [5, EV.armor]]),
      rod([0, 4, 1.2], [sx * 15, 1.6, 1.2], 1.3, EV.bone, { ...EM, r1: 0.3 }), spike([sx * 7, 6, 0.6], [sx * 0.3, 1, 0], 1.6, 5, EV.bone, EM)));
    const inner = C.part({ at: [sx * 9, 3, -2] }, grp({ rot: [-0.6, 0, 0] },
      stops(slab(X([[-2, 3.5], [13, 5], [13, -8], [9, -5.5], [6.5, -11], [3, -6.5], [-1, -8]]), 2, EV.armorL, W), [[-11, EV.armor], [4, EV.armorL]]),
      rod([-2, 3.2, 1.3], [sx * 13, 4.6, 1.3], 1.6, EV.bone, EM), ball(2.4, EV.gold, { ...EM, seg: 8, at: [sx * 13, 4.6, 1] }), spike([sx * 13, 5.5, 0.6], [sx * 0.2, 1, 0], 2, 7, EV.bone, EM)));
    inner.add(outer); all.add(inner);
    return { inner, outer, sx };
  });

  const f = mind();
  function update(s = {}, dt = 0.016) {
    const act = f.step(s, dt), w = f.w, t = f.t, v = Math.abs(s.vx || 0);
    if (act === 'stun' && s.tint != null) { C.stars(root, 40, 16, 0, t); C.apply(s, dt); return; }
    const sw = swing(act === 'attack' ? f.since : 9, 0.4, 0.9, 0.2), wind = Math.min(1, sw.wind * w.attack + w.charge), hit = sw.hit * w.attack, dz = w.stun;
    const rush = clamp(v / 140, 0, 1) * (1 - w.attack);
    f.ph += (6.5 + rush * 3 - dz * 3.5 + wind * 5) * dt;
    const fl = Math.sin(f.ph), fl2 = Math.sin(f.ph - 1), shake = Math.sin(t * 47) * (w.hurt + w.charge * 0.4);
    for (const g of wings) {
      g.inner.rotation.set(0, g.sx * (hit * 0.8 + rush * 0.2), g.sx * (0.1 + fl * 0.42 + wind * 0.6 - hit * 0.1 - w.hurt * 0.7 - dz * 0.45));
      g.outer.rotation.z = g.sx * (-0.05 + fl2 * 0.5 + wind * 0.3 - w.hurt * 0.4 - dz * 0.35);
    }
    all.position.set(shake * 1 + Math.sin(t * 2) * 2.5 * dz, 17 - fl * 1.2 + Math.sin(t * 1.9) * 0.8 + wind * 2.5 - hit * 3 - dz * 3, hit * 8 - wind * 3 - w.hurt * 3);
    all.rotation.set(0.05 + rush * 0.25 - wind * 0.4 + hit * 0.5 - w.hurt * 0.45 + dz * 0.2, w.hurt * Math.sin(t * 20) * 0.3, Math.sin(t * 1.6) * 0.05 + Math.sin(t * 2.7) * 0.2 * dz);
    jaw.rotation.x = 0.08 + Math.max(0, Math.sin(t * 1.3)) * 0.1 + wind * 0.15 + hit * 0.6 + w.hurt * 0.4 + dz * 0.4;
    eyes.scale.y = Math.max(0.15, 1 - f.shut * 0.8 * (1 - w.attack) - w.hurt * 0.7 - dz * 0.5);
    eyeMat.emissiveIntensity = (0.65 + Math.sin(t * 4) * 0.08 + wind * 0.3) * (1 - dz * 0.6);
    jetMat.emissiveIntensity = (0.75 + Math.sin(t * 37) * 0.1 + rush * 0.3) * (1 - dz * 0.6);
    jet.scale.setScalar(1 + Math.sin(t * 31) * 0.06);
    C.stars(root, 40, 16, dz, t);
    C.apply(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the evil tower: a turret with a scowling face; its mouth is the cannon
function eviltower() {
  const C = skin(), root = grp(), base = grp(), top = grp({ at: [0, 60, 0] });
  root.add(base, top);
  base.add(stops(solid(new THREE.LatheGeometry([[0.01, 0], [23, 0], [24, 3], [22, 10], [16, 17], [14, 30], [13.5, 50], [15.5, 58], [17, 61], [0.01, 61]].map((p) => new THREE.Vector2(p[0], p[1])), 10), EV.armor, EM), [[0, EV.armorD], [20, EV.armor], [61, EV.armorL]]));
  for (const y of [11, 31, 52]) { const r = y === 11 ? 21.6 : y === 31 ? 14.3 : 14.2; base.add(cyl(r, r + (y === 11 ? 0.6 : 0), 3, EV.gold, { ...EM, seg: 10, at: [0, y, 0] })); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.63; base.add(spike([Math.sin(a) * 21, 8, Math.cos(a) * 21], [Math.sin(a), 0.55, Math.cos(a)], 3, 10, EV.bone, EM)); }
  base.add(slab([[-6, 8], [6, 8], [6, -8], [0, -13], [-6, -8]], 1.4, EV.trim, { ...EM, bevel: 0.3, at: [0, 41, 14.6], rot: [-0.02, 0, 0] }), gem(2.6, EV.gold, { ...EM, at: [0, 42, 15.6], s: [1, 1.3, 0.5] }));
  C.fuse(base);
  // the head
  const eyeMat = own(EV.red, { rough: 0.3, glow: 1.3 }), fireMat = own(EV.purple, { rough: 0.3, glow: 1.2 });
  const head = grp();
  head.add(stops(rbox(40, 34, 38, 9, EV.armor, { ...EM, seg: 3, at: [0, 19, 0] }), [[-17, EV.armorD], [0, EV.armor], [17, EV.armorL]]),
    cyl(21, 21, 4, EV.gold, { ...EM, seg: 14, at: [0, 3.5, 0], s: [1, 1, 0.95] }),
    cyl(9.6, 9.6, 5, EV.hole, { ...EM, seg: 14, at: [0, 11.5, 17], rot: [Math.PI / 2, 0, 0] }), solid(new THREE.TorusGeometry(10, 2.2, 6, 16), EV.gold, { ...EM, at: [0, 11.5, 19.4] }),
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (i / 7) * TAU; return spike([Math.sin(a) * 9, 11.5 + Math.cos(a) * 9, 20], [-Math.sin(a), -Math.cos(a), 0.25], 1.9, 5.5, EV.bone, { ...EM, seg: 6 }); }),
    rbox(13, 7.4, 3, 1.2, EV.hole, { ...EM, seg: 1, at: [-9.3, 27.6, 18.4], rot: [0, 0, -0.3] }), rbox(13, 7.4, 3, 1.2, EV.hole, { ...EM, seg: 1, at: [9.3, 27.6, 18.4], rot: [0, 0, 0.3] }));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.52; head.add(spike([Math.sin(a) * 14, 35, Math.cos(a) * 13], [Math.sin(a) * 0.3, 1, Math.cos(a) * 0.3], 4, 13, EV.bone, EM)); }
  for (const sx of [-1, 1]) head.add(taper([[sx * 18, 22, 0], [sx * 24, 24, 0], [sx * 25.5, 32, 0], [sx * 23, 39, 0]], [4.6, 3.8, 2.6, 0.4], EV.bone, { ...EM, steps: 7, seg: 8 }));
  C.fuse(head); top.add(head);
  const eyes = C.part({ at: [0, 27.6, 19.6] }, box(9.4, 4, 1.6, EV.red, { mat: eyeMat, at: [-9.3, 0, 0], rot: [0, 0, -0.3], shadow: false }), box(9.4, 4, 1.6, EV.red, { mat: eyeMat, at: [9.3, 0, 0], rot: [0, 0, 0.3], shadow: false }));
  const brow = C.part({ at: [0, 33.6, 19.6] }, rbox(17, 5.4, 6, 2, EV.armorD, { ...EM, at: [-9, 0.6, 0], rot: [0.15, 0, -0.34] }), rbox(17, 5.4, 6, 2, EV.armorD, { ...EM, at: [9, 0.6, 0], rot: [0.15, 0, 0.34] }));
  const fire = C.part({ at: [0, 11.5, 17.6] }, ball(1, EV.purple, { mat: fireMat, seg: 12, s: [7.6, 7.6, 2.4], shadow: false }));
  const muzzle = grp({ at: [0, 11.5, 22] }), glow = lamp('#a44dff', 0.45, 84, { at: [0, 11.5, 34] });
  top.add(eyes, brow, fire, muzzle, glow);

  const f = mind();
  function update(s = {}, dt = 0.016) {
    const act = f.step(s, dt), w = f.w, t = f.t;
    if (act === 'stun' && s.tint != null) { C.stars(root, 116, 20, 0, t); C.apply(s, dt); return; }
    const sw = swing(act === 'attack' ? f.since : 9, 0.6, 1.2, 0.15), wind = Math.min(1, sw.wind * w.attack + w.charge), hit = sw.hit * w.attack, dz = w.stun;
    const br = Math.sin(t * 1.6), shake = Math.sin(t * 47) * (w.hurt + w.charge * 0.4 + wind * 0.12), calm = (1 - w.attack - w.charge - w.hurt) * (1 - dz);
    const sy = 1 + br * 0.012 - wind * 0.13 + hit * 0.1 - w.hurt * 0.08, sx = 1 / Math.sqrt(sy);
    top.scale.set(sx, sy, sx);
    top.position.set(shake * 1.2, 60 - wind * 1.5, -hit * 3.5 - w.hurt * 1.5);
    top.rotation.set(-wind * 0.1 - hit * 0.12 - w.hurt * 0.14 + dz * 0.1, Math.sin(t * 0.5) * 0.3 * calm, Math.sin(t * 2.2) * 0.07 * dz + dz * 0.1);
    brow.position.y = 33.6 - wind * 2.4 - hit * 1.2 + w.hurt * 3 + dz * 3 + Math.sin(t * 0.9) * 0.4;
    eyes.scale.y = Math.max(0.15, 1 - f.shut * 0.85 * (1 - w.attack) - w.hurt * 0.75 - dz * 0.5);
    eyeMat.emissiveIntensity = (0.65 + Math.sin(t * 3) * 0.08 + wind * 0.3) * (1 - dz * 0.65);
    const charge = 0.45 + Math.sin(t * 2.6) * 0.12 + wind * 0.8 + hit * 0.5 - dz * 0.3;
    fireMat.emissiveIntensity = charge; fire.scale.setScalar(0.8 + wind * 0.3 + hit * 0.25);
    glow.userData.lamp.strength = 0.2 + wind * 0.5 + hit * 0.4;
    C.stars(root, 116, 20, dz, t);
    C.apply(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update, parts: { muzzle } };
}
/** What the tower shoots: a purple-black fireball with a red heart. It flies towards +z. */
function shotDark() {
  const root = grp(), g = grp({ at: [0, 8, 0] }), flames = grp();
  root.add(g); g.add(flames);
  const coreMat = own('#ff3a20', { rough: 0.3, glow: 1.8 });
  g.add(ball(3.1, '#ff3a20', { mat: coreMat, seg: 12, at: [0, 0, 1], shadow: false }), ball(5.3, '#2a0f4a', { rough: 0.4, glow: 0.7, glowColor: '#7a2ad6', opacity: 0.6, seg: 16, at: [0, 0, 1], shadow: false }));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; flames.add(cone(2.3, 7.5, '#3b1466', { rough: 0.5, glow: 0.9, glowColor: '#8a3ad6', seg: 7, at: [Math.sin(a) * 2.6, Math.cos(a) * 2.6, -3.2], rot: [-Math.PI / 2 + Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25], shadow: false })); }
  flames.add(cone(2.6, 6, '#3b1466', { rough: 0.5, glow: 0.9, glowColor: '#8a3ad6', seg: 7, at: [0, 0, -4.6], rot: [-Math.PI / 2, 0, 0], shadow: false }));
  const seed = Math.random() * 9;
  function update(s = {}) {
    const t = (s.t || 0) + seed, p = Math.sin(t * 23);
    flames.rotation.z = t * 5; flames.scale.set(1 + p * 0.08, 1 + p * 0.08, 1 + Math.sin(t * 17) * 0.18);
    coreMat.emissiveIntensity = 0.9 + Math.sin(t * 13) * 0.2; g.scale.setScalar(1 + Math.sin(t * 9) * 0.04);
  }
  update({ t: 0 });
  return { root, update };
}

// ---------------------------------------------------------------- the evil crawler: a low, spiky tank-beetle on six legs that charges. 70 wide, 90 long (along z)
function evilcrawler() {
  const C = skin(), root = grp(), all = grp(), body = grp();
  root.add(all); all.add(body);
  body.add(rbox(38, 9, 66, 4, EV.armorD, { ...EM, at: [0, 10.5, -4] }));
  const plates = [[14, [25, 13.5, 19]], [-6, [29, 17, 22]], [-28, [25, 13.5, 19]]];
  for (const [z, R] of plates) {
    body.add(stops(dome(1, Math.PI / 2, EV.armor, { ...EM, seg: 16, rings: 6, s: R, at: [0, 10, z] }), [[0, EV.armorD], [0.3, EV.armor], [1, EV.armorL]]));
    for (const [a, e, h] of [[0, 1.25, 9], [0.9, 0.75, 8], [-0.9, 0.75, 8], [2.3, 0.8, 7], [-2.3, 0.8, 7]]) {
      const d = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
      body.add(spike([d[0] * R[0], 10 + d[1] * R[1], z + d[2] * R[2]], [d[0] / R[0], d[1] / R[1] + 0.02, d[2] / R[2] - 0.012], 3, h, EV.bone, EM));
    }
  }
  body.add(solid(new THREE.TorusGeometry(1, 0.05, 5, 16, Math.PI), EV.gold, { ...EM, at: [0, 10, 4.5], s: [26.2, 15.6, 26] }), solid(new THREE.TorusGeometry(1, 0.05, 5, 16, Math.PI), EV.gold, { ...EM, at: [0, 10, -17.5], s: [26.4, 15.6, 26] }));
  for (const sx of [-1, 1]) body.add(cyl(3, 3.6, 9, EV.armorD, { ...EM, seg: 10, at: [sx * 7, 15, -44], rot: [Math.PI / 2 - 0.25, 0, 0] }));
  C.fuse(body);
  const eyeMat = own(EV.red, { rough: 0.3, glow: 1.3 }), jetMat = own(EV.purple, { rough: 0.3, glow: 1.5 });
  const jets = C.part({ at: [0, 16.1, -48.4] }, ...[-1, 1].map((sx) => cyl(2.6, 2.6, 0.8, EV.purple, { mat: jetMat, seg: 10, at: [sx * 7, 0, 0], rot: [Math.PI / 2 - 0.25, 0, 0], shadow: false })));
  all.add(jets);
  // the head: a wedge with a ram horn, two red eyes, and pincers
  const head = C.part({ at: [0, 12, 27] },
    stops(rbox(25, 12.5, 15, 4.4, EV.armor, { ...EM, at: [0, 0.4, 5.5] }), [[-6, EV.armorD], [6, EV.armor]]), rbox(19, 3.6, 3, 1, EV.hole, { ...EM, seg: 1, at: [0, 1.6, 12.2] }),
    spike([0, 5, 9], [0, 0.75, 1], 4.4, 16, EV.bone, EM), rbox(27, 4, 9, 1.6, EV.armorL, { ...EM, seg: 1, at: [0, 5.4, 4], rot: [0.2, 0, 0] }));
  const eyes = C.part({ at: [0, 1.7, 13.4] }, box(5, 1.9, 1.2, EV.red, { mat: eyeMat, at: [-5, 0, 0], rot: [0, 0, -0.3], shadow: false }), box(5, 1.9, 1.2, EV.red, { mat: eyeMat, at: [5, 0, 0], rot: [0, 0, 0.3], shadow: false }));
  const jawsP = [-1, 1].map((sx) => { const g = C.part({ at: [sx * 8, -3.6, 10] }, taper([[0, 0, 0], [sx * 3.5, -0.6, 5.5], [sx * 1.5, -1, 11], [-sx * 3.5, -1, 13]], [3.2, 2.9, 2, 0.4], EV.bone, { ...EM, steps: 7, seg: 8 })); head.add(g); return g; });
  head.add(eyes); all.add(head);
  // six legs: out, up, and down to the floor
  const legs = [];
  for (const sx of [-1, 1]) for (const [i, z] of [[0, 20], [1, -4], [2, -28]]) {
    const g = C.part({ at: [sx * 17, 11, z] }, taper([[0, 0, 0], [sx * 8.5, 7, 0], [sx * 14.5, 0, 0], [sx * 16.5, -10.4, 0]], [3.6, 3.2, 2.6, 1], EV.armorD, { ...EM, steps: 8, seg: 8, tip: EV.bone, tipAt: 0.75 }),
      ball(3.5, EV.armorL, { ...EM, seg: 8, at: [sx * 8.5, 7, 0] }), spike([sx * 9, 9.5, 0], [sx * 0.5, 1, 0], 1.6, 5, EV.bone, { ...EM, seg: 6 }));
    all.add(g); legs.push({ g, sx, k: (i + (sx > 0 ? 1 : 0)) % 2 ? 1 : -1 });
  }

  const f = mind();
  function update(s = {}, dt = 0.016) {
    const act = f.step(s, dt), w = f.w, t = f.t, v = Math.abs(s.vx || 0);
    if (act === 'stun' && s.tint != null) { C.stars(root, 46, 18, 0, t, 20); C.apply(s, dt); return; }
    const sw = swing(act === 'attack' ? f.since : 9, 0.5, 1.0, 0.15), wind = Math.min(1, sw.wind * w.attack + w.charge), hit = sw.hit * w.attack, dz = w.stun;
    const rush = clamp((v - 120) / 150, 0, 1) * w.walk;
    f.ph += (5 + Math.max(v, 40) * 0.05) * dt * w.walk + wind * 22 * dt;
    const sn = Math.sin(f.ph), cs = Math.cos(f.ph), br = Math.sin(t * 2), shake = Math.sin(t * 47) * (w.hurt + w.charge * 0.6 + wind * 0.3), go = Math.max(w.walk, wind * 0.6);
    all.position.set(shake * 1, Math.abs(sn) * 0.8 * w.walk + br * 0.3 - dz * 2 - w.hurt * 1, hit * 12 - wind * 7 - w.hurt * 5);
    all.rotation.set(wind * 0.1 - hit * 0.07 + rush * 0.05 - w.hurt * 0.12, 0, sn * 0.02 * w.walk + Math.sin(t * 2.4) * 0.05 * dz);
    for (const L of legs) {
      const k = L.k, lift = Math.max(0, k * cs);
      L.g.rotation.set(0, L.sx * k * sn * 0.4 * go, L.sx * (lift * 0.35 * go + dz * 0.3 - w.hurt * 0.2));
    }
    head.rotation.set(0.05 + wind * 0.3 - hit * 0.4 + rush * 0.12 - w.hurt * 0.3 + dz * 0.3 + br * 0.02, Math.sin(t * 0.7) * 0.2 * w.idle + Math.sin(t * 3) * 0.12 * dz, 0);
    const open = 0.15 + Math.max(0, Math.sin(t * 2.3)) * 0.2 * (w.idle + w.walk) + wind * 0.7 - hit * 0.45 + w.hurt * 0.4 + dz * 0.5;
    jawsP[0].rotation.y = -open; jawsP[1].rotation.y = open;
    eyes.scale.y = Math.max(0.15, 1 - f.shut * 0.8 * (1 - w.attack) - w.hurt * 0.7 - dz * 0.5);
    eyeMat.emissiveIntensity = (0.65 + Math.sin(t * 4) * 0.08 + wind * 0.35) * (1 - dz * 0.6);
    jetMat.emissiveIntensity = (0.5 + Math.sin(t * 37) * 0.1 + rush * 0.5 + wind * 0.5 + w.walk * 0.2) * (1 - dz * 0.6);
    C.stars(root, 46, 18, dz, t, 20);
    C.apply(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- EMPEROR GRIM, the boss of the Universe of Evil: a towering suit of armour
// with a horned crown-helmet, a cape of shadow and a huge hammer. (Beaten, the helmet pops off: a tiny grumpy fellow was driving it.)
// Extra acts: 'slam' (hammer down: it lands `slamWind` seconds in), 'summon' (arms up, for as long as it lasts), 'defeated'.
/** His cape: a sheet that is bent anew every frame. In the space of his upper body. */
function shadowCape() {
  const NU = 9, NV = 8, pos = new Float32Array(NU * NV * 3), col = new Float32Array(NU * NV * 3), idx = [], A = rgb('#1a1030'), B = rgb('#6a2fb8');
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const q = (j * NU + i) * 3, k = Math.pow(j / (NV - 1), 2.2); for (let c = 0; c < 3; c++) col[q + c] = A[c] + (B[c] - A[c]) * k; }
  for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NU - 1; i++) { const a = j * NU + i, b = a + 1, c = a + NU, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData.live = true;
  function shape(t, out) {
    let k = 0;
    for (let j = 0; j < NV; j++) {
      const v = j / (NV - 1), w = lerp(78, 112, Math.pow(v, 0.8)), L = 118 * v;
      for (let i = 0; i < NU; i++) {
        const c = (i / (NU - 1)) * 2 - 1, a = out * (0.25 + 0.75 * v) + Math.sin(t * 2.6 - v * 3.2 + c * 1.4) * 0.07 * v * (0.5 + out);
        let y = 64 - L * Math.cos(a);
        if (j === NV - 1) y += i % 2 ? 7 : -5; // the ragged hem
        pos[k++] = (c * w) / 2 + Math.sin(t * 2.1 + v * 4 + c * 2) * 1.6 * v;
        pos[k++] = y;
        pos[k++] = -21 - (1 - c * c) * 9 * (1 - 0.3 * v) - L * Math.sin(a);
      }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  }
  shape(0, 0.12);
  return { mesh, shape };
}
/** The tiny grumpy fellow inside: arms crossed, a crown far too small. About 17 tall, standing on 0. */
function tinyGrim() {
  const SKIN = '#cfe6a8', PJ = '#6a48c0', INKY = '#2a1a40';
  return [cap(3.3, 2.6, PJ, { ...TOY, at: [0, 4.6, 0] }), ball(1.7, INKY, { ...TOY, seg: 8, s: [1, 0.7, 1.4], at: [-1.8, 0.9, 0.6] }), ball(1.7, INKY, { ...TOY, seg: 8, s: [1, 0.7, 1.4], at: [1.8, 0.9, 0.6] }),
    ball(5.6, SKIN, { ...TOY, seg: 14, s: [1.08, 0.95, 1], at: [0, 11.6, 0] }),
    ...[-1, 1].flatMap((sx) => [ball(1.35, '#ffffff', { ...TOY, seg: 8, s: [1, 1.1, 0.6], at: [sx * 2.1, 12, 4.8] }), bump(0.7, INKY, { ...TOY, thick: 0.6, at: [sx * 1.9, 11.8, 5.5] }),
      box(3.4, 1, 1.2, INKY, { ...TOY, at: [sx * 2.2, 13.9, 5.2], rot: [0, 0, sx * 0.45] }), ball(1.5, SKIN, { ...TOY, seg: 8, s: [0.6, 1, 0.8], at: [sx * 6, 11.6, 0] })]),
    arc(1.7, 0.36, 1.8, INKY, { ...TOY, seg: 7, at: [0, 7.9, 5.1], rot: [0.2, 0, Math.PI / 2 - 0.9] }),
    limb([-3.6, 6.4, 1.6], [2.2, 5.2, 3.6], 1.25, PJ, TOY), limb([3.6, 6.4, 1.6], [-2.2, 5.6, 3.9], 1.25, PJ, TOY),
    cyl(2.5, 2.2, 1.5, EV.gold, { ...TOY, seg: 8, at: [0.6, 17, 0], rot: [0, 0, -0.15] }), ...[0, 1, 2, 3].map((i) => cone(0.8, 1.9, EV.gold, { ...TOY, seg: 5, at: [0.6 + Math.sin(i * 1.57) * 1.9 + 0.2, 18.5, Math.cos(i * 1.57) * 1.9], rot: [0, 0, -0.15] }))];
}
function overlord() {
  const C = skin(), root = grp(), all = grp(), up = grp({ at: [0, 78, 0] }), torso = grp(), low = grp();
  root.add(all); all.add(low, up); up.add(torso);
  low.add(rbox(64, 24, 42, 9, EV.armorD, { ...EM, at: [0, 68, 0] }), cyl(33, 33, 6, EV.gold, { ...EM, seg: 16, at: [0, 78, 0], s: [1, 1, 0.66] }),
    slab([[-13, 10], [13, 10], [13, -20], [0, -32], [-13, -20]], 3, EV.trim, { ...EM, bevel: 0.6, at: [0, 60, 22.5], rot: [-0.05, 0, 0] }), gem(5.5, EV.gold, { ...EM, at: [0, 60, 25], s: [1, 1.3, 0.5] }),
    ...[-1, 1].map((sx) => rbox(20, 30, 30, 5, EV.armor, { ...EM, at: [sx * 30, 60, 0], rot: [0, 0, sx * 0.14] })));
  C.fuse(low);
  const coreMat = own(EV.red, { rough: 0.3, glow: 1.1 }), eyeMat = own(EV.red, { rough: 0.3, glow: 1.3 }), runeMat = own(EV.purple, { rough: 0.3, glow: 1.2 });
  torso.add(stops(ball(1, EV.armor, { ...EM, seg: 20, s: [45, 36, 30], at: [0, 36, 0] }), EBAND),
    rbox(52, 34, 10, 5, EV.armorL, { ...EM, at: [0, 38, 25], rot: [-0.1, 0, 0] }), gem(8.5, EV.red, { mat: coreMat, at: [0, 40, 30.5], s: [1, 1.25, 0.5], shadow: false }),
    slab([[-21, 13], [-15, 13], [0, -7], [15, 13], [21, 13], [0, -15]], 2.2, EV.gold, { ...EM, bevel: 0.4, at: [0, 37, 31], rot: [-0.1, 0, 0] }),
    solid(new THREE.TorusGeometry(20, 4.6, 6, 16), EV.gold, { ...EM, at: [0, 66, 3], rot: [Math.PI / 2, 0, 0] }), cyl(17, 17, 3, EV.hole, { ...EM, seg: 14, at: [0, 67.5, 3] }));
  for (const sx of [-1, 1]) {
    torso.add(stops(ball(1, EV.armorL, { ...EM, seg: 16, s: [23, 19, 25], at: [sx * 42, 56, 0] }), [[-1, EV.armor], [0.6, EV.armorL]]), solid(new THREE.TorusGeometry(1, 0.06, 5, 14, Math.PI), EV.gold, { ...EM, at: [sx * 42, 56, 0], s: [23.6, 19.6, 30] }));
    torso.add(spike([sx * 45, 71, 0], [sx * 0.4, 1, 0], 6.5, 24, EV.bone, EM), spike([sx * 57, 62, 11], [sx, 0.7, 0.5], 5, 17, EV.bone, EM), spike([sx * 57, 62, -11], [sx, 0.7, -0.5], 5, 17, EV.bone, EM));
  }
  C.fuse(torso);
  const cape = shadowCape(); up.add(cape.mesh);
  const core = lamp('#ff4a36', 0.5, 150, { at: [0, 40, 62] }); up.add(core);
  // the crown-helmet
  const head = C.part({ at: [0, 68, 4] },
    stops(rbox(36, 31, 36, 10, EV.armor, { ...EM, seg: 3, at: [0, 16, 0] }), [[-15, EV.armorD], [15, EV.armor]]),
    rbox(29, 8, 6, 2, EV.hole, { ...EM, seg: 1, at: [0, 18, 16] }), rbox(20, 11, 8, 3.5, EV.armorL, { ...EM, at: [0, 6.5, 15.5], rot: [0.25, 0, 0] }),
    ...[-3, -1, 1, 3].map((i) => box(1.6, 7, 1.5, EV.hole, { ...EM, at: [i * 2.3, 6.6, 20], rot: [0.25, 0, 0] })),
    box(8.4, 3.4, 2.4, EV.red, { mat: eyeMat, at: [-7.4, 18, 18.6], rot: [0, 0, -0.3], shadow: false }), box(8.4, 3.4, 2.4, EV.red, { mat: eyeMat, at: [7.4, 18, 18.6], rot: [0, 0, 0.3], shadow: false }),
    cyl(18.8, 19.2, 6, EV.gold, { ...EM, seg: 16, at: [0, 29, 0] }),
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = ((i - 3) / 7) * TAU; return spike([Math.sin(a) * 17, 31, Math.cos(a) * 17], [Math.sin(a) * 0.2, 1, Math.cos(a) * 0.2], 4.4, i === 3 ? 19 : 13, EV.gold, { ...EM, seg: 6 }); }),
    gem(3.2, EV.red, { mat: coreMat, at: [0, 29.5, 19.4], s: [1, 1.2, 0.6], shadow: false }),
    ...[-1, 1].map((sx) => taper([[sx * 15, 20, 0], [sx * 29, 23, 1], [sx * 37, 36, 2], [sx * 33, 52, 3]], [7, 6.2, 4.4, 0.5], EV.bone, { ...EM, steps: 9, seg: 9 })));
  up.add(head);
  const tiny = C.part({ at: [0, 60, 4], s: 1.5 }, tinyGrim()); tiny.visible = false; up.add(tiny);
  // arms; the right one (at +x) carries the hammer
  const arms = [-1, 1].map((sx) => {
    const fore = C.part({ at: [0, -30, 0] }, taper([[0, 2, 0], [0, -14, 0], [0, -28, 0]], [11, 14, 15.5], EV.armorL, { ...EM, steps: 4, seg: 12 }), cyl(16.6, 16.6, 4.5, EV.gold, { ...EM, seg: 12, at: [0, -25, 0] }),
      ball(1, EV.armorD, { ...EM, seg: 14, s: [15, 13.5, 16.5], at: [0, -36, 1] }), ...[-1, 0, 1].map((i) => spike([i * 8, -40, 13.5], [i * 0.2, -0.45, 1], 3.4, 10, EV.bone, { ...EM, seg: 6 })));
    const g = C.part({ at: [sx * 46, 48, 0] }, limb([0, 0, 0], [0, -24, 0], 12.5, EV.armor, EM), ball(12.5, EV.armorL, { ...EM, seg: 12, at: [0, -30, -1] }));
    g.add(fore); torso.add(g);
    return { g, fore, sx };
  });
  const hammer = C.part({ at: [0, -36, 1] },
    cyl(3.6, 3.6, 126, EV.armorD, { ...EM, seg: 8, at: [0, 15, 0] }), spike([0, -48, 0], [0, -1, 0], 4, 10, EV.bone, EM),
    ...[-20, 20, 56].map((y) => cyl(5, 5, 4, EV.gold, { ...EM, seg: 8, at: [0, y, 0] })),
    stops(rbox(36, 30, 58, 7, EV.armor, { ...EM, seg: 3, at: [0, 86, 0] }), [[-15, EV.armorD], [15, EV.armorL]]),
    rbox(39, 33, 7, 2.5, EV.gold, { ...EM, seg: 1, at: [0, 86, 24] }), rbox(39, 33, 7, 2.5, EV.gold, { ...EM, seg: 1, at: [0, 86, -24] }),
    gem(6.5, EV.purple, { mat: runeMat, at: [18.4, 86, 0], s: [0.4, 1.3, 1], shadow: false }), gem(6.5, EV.purple, { mat: runeMat, at: [-18.4, 86, 0], s: [0.4, 1.3, 1], shadow: false }),
    ...[-14, 0, 14].map((z) => spike([0, 100, z], [0, 1, 0], 4.6, 13, EV.bone, EM)));
  arms[1].fore.add(hammer);
  const legs = [-1, 1].map((sx) => {
    const g = C.part({ at: [sx * 20, 66, 0] }, rbox(26, 34, 29, 8, EV.armor, { ...EM, at: [0, -17, 0] }), ball(11.5, EV.armorL, { ...EM, seg: 12, at: [0, -24, 12.5] }), spike([0, -24, 22], [0, 0.3, 1], 4.4, 13, EV.bone, EM),
      stops(rbox(31, 27, 42, 8, EV.armorD, { ...EM, at: [0, -52, 5.5] }), [[-13, EV.armorD], [13, EV.armor]]), cyl(16.5, 16.5, 4, EV.gold, { ...EM, seg: 12, at: [0, -38, 0], s: [1, 1, 0.95] }));
    all.add(g); return g;
  });

  const f = mind(['slam', 'summon', 'defeated']);
  const P = { sw: 0, bend: 0, c: 0 };
  function update(s = {}, dt = 0.016) {
    const act = f.step(s, dt), w = f.w, t = f.t, v = Math.abs(s.vx || 0);
    if (act === 'stun' && s.tint != null) { C.stars(root, 216, 44, 0, t); C.apply(s, dt); return; }
    let sw = swing(act === 'attack' ? f.since : 9, 0.7, 1.6, 0.3); let wind = sw.wind * w.attack, hit = sw.hit * w.attack;
    sw = swing(act === 'slam' ? f.since : 9, 0.8, 1.9, 0.4); wind = Math.min(1, wind + sw.wind * w.slam + w.charge); hit = Math.min(1, hit + sw.hit * w.slam);
    const dz = w.stun, sm = w.summon, df = w.defeated, dt2 = act === 'defeated' ? f.since : 0, live = 1 - df;
    f.ph += (1.9 + Math.max(v, 30) * 0.022) * dt * w.walk;
    const sn = Math.sin(f.ph), cs = Math.cos(f.ph), br = Math.sin(t * 1.3), shake = Math.sin(t * 41) * (w.hurt + w.charge * 0.5 + hit * 0.3 + (dt2 > 0 && dt2 < 0.5 ? 1 : 0));
    all.position.set(shake * 1.6, Math.abs(cs) * 3 * w.walk - hit * 6 - dz * 3 - df * 4, hit * 5 - w.hurt * 6);
    const lean = 0.03 * w.walk - wind * 0.2 + hit * 0.55 - w.hurt * 0.25 - sm * 0.14 + dz * (0.2 + Math.sin(t * 1.7) * 0.05) + df * 0.14 + br * 0.01 * live;
    up.rotation.set(lean, sn * 0.1 * w.walk - wind * 0.25 + hit * 0.1, -sn * 0.03 * w.walk + Math.sin(t * 2.1) * 0.04 * dz);
    up.scale.setScalar(1 + br * 0.008 * live);
    for (let i = 0; i < 2; i++) { const k = i ? -1 : 1; legs[i].rotation.x = -k * sn * 0.42 * w.walk + hit * (i ? -0.4 : 0.3); legs[i].position.y = 66 + Math.max(0, k * cs) * 5 * w.walk - hit * 5 - df * 3; }
    // the hammer arm: P.sw the shoulder, P.bend the elbow, P.c the hammer's angle in the fist (it stands upright when c = sw + bend - lean)
    P.sw = 0.1 - sn * 0.12 * w.walk + wind * 2.6 + hit * 0.1 + sm * 2.5 - w.hurt * 0.3 - df * 0.05;
    P.bend = 0.35 * (1 - hit) * live + wind * 0.25 - sm * 0.15 - dz * 0.2;
    P.c = P.sw + P.bend - lean - 0.5 * clamp(1 - wind * 2 - hit * 2 - sm - df - dz, 0, 1) + wind * -1.0 + hit * 2.25 + dz * (0.5 + Math.sin(t * 1.7) * 0.1) + df * sstep(0.1, 0.7, dt2) * 2 + Math.sin(t * 1.3 + 1) * 0.015;
    const Rr = arms[1], L = arms[0];
    Rr.g.rotation.set(-P.sw, 0, 0.1 + wind * 0.08 + w.hurt * 0.4 + sm * 0.25); Rr.fore.rotation.x = -P.bend; hammer.rotation.x = P.c;
    L.g.rotation.set(-(sn * 0.35 * w.walk - wind * 0.45 + hit * 0.75 + sm * 2.7 - w.hurt * 0.5 + br * 0.02), 0, -(0.1 + wind * 0.25 + w.hurt * 0.6 + sm * 0.4 + dz * 0.1));
    L.fore.rotation.x = -(0.25 * live + Math.max(0, sn) * 0.25 * w.walk + wind * 0.5 + w.hurt * 0.3 + sm * 0.2 + Math.sin(t * 7) * 0.08 * sm);
    cape.shape(t, 0.12 + w.walk * 0.18 + wind * 0.15 + hit * 0.45 + sm * 0.5 + Math.sin(t * 5) * 0.04 * sm - df * 0.08);
    // the helmet: looks about; beaten, it pops off, tumbles and lands on the ground beside him
    if (df > 0.01 && dt2 > 0.5) {
      const q = clamp((dt2 - 0.5) / 1.0, 0, 1), up2 = Math.sin(q * Math.PI) * 70, bounce = q >= 1 ? Math.abs(Math.sin((dt2 - 1.5) * 9)) * 6 * Math.exp(-(dt2 - 1.5) * 4) : 0;
      head.position.set(lerp(0, -52, q), lerp(68, -60, q * q) + up2 + bounce, lerp(4, 46, q));
      head.rotation.set(q * 0.5, q * 1.2, q * (TAU + 1.75));
    } else {
      head.position.set(0, 68 + (dt2 > 0.3 ? Math.sin(t * 50) * 1.5 : 0), 4);
      head.rotation.set(-lean * 0.6 - sm * 0.2 - w.hurt * 0.25 + dz * 0.25, Math.sin(t * 0.5) * 0.28 * w.idle + Math.sin(t * 2.6) * 0.18 * dz, dz * 0.2);
    }
    // the tiny fellow pops up out of the collar and stamps about
    tiny.visible = dt2 > 0.75;
    if (tiny.visible) {
      const q = clamp((dt2 - 0.75) / 0.3, 0, 1), st = Math.abs(Math.sin(t * 9)), k = 1.5 * (1 + (1 - q) * 0.3 * Math.sin(q * 9));
      tiny.position.set(Math.sin(t * 2.2) * 3, lerp(52, 70, q) + st * 2.4 * q, 4);
      tiny.scale.set(k * (1 + (1 - st) * 0.08), k * (1 - (1 - st) * 0.12), k); tiny.rotation.set(0, Math.sin(t * 2.2) * 0.5, Math.sin(t * 18) * 0.06);
    }
    const dark = 1 - Math.min(1, df * sstep(0.2, 0.6, dt2)) * 0.97;
    eyeMat.emissiveIntensity = (0.5 + Math.sin(t * 3.3) * 0.06 + wind * 0.25 + sm * 0.3) * (1 - dz * 0.65) * dark * (w.hurt > 0.3 && Math.sin(t * 60) > 0 ? 0.3 : 1);
    coreMat.emissiveIntensity = (0.42 + Math.sin(t * 2) * 0.08 + wind * 0.25 + sm * (0.35 + Math.sin(t * 11) * 0.1)) * (1 - dz * 0.5) * dark;
    runeMat.emissiveIntensity = (0.6 + Math.sin(t * 2.7) * 0.15 + wind * 0.5 + hit * 0.5 + sm * 0.5) * dark;
    core.userData.lamp.strength = (0.16 + wind * 0.2 + sm * 0.4) * dark;
    C.stars(root, 216, 44, dz * live, t);
    C.apply(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update, parts: { hammer, head } };
}

// ================================================================ THE MIRROR UNIVERSE
const MIR = { rough: 0.05, metal: 1, flat: true }, MC = { glass: '#bfeee6', light: '#e6fffa', deep: '#7fc9c4', ink: '#12343c', glint: '#d9fff8' };
/** A mean face for a mirror: two slanting eyes that glow, and a jagged mouth. Faces +z, about 2 wide for k = 1. */
function mirrorFace(k, eyeMat, rimMat) {
  const E = [[-1.9, 0.9], [1.9, -0.1], [1.5, -1.2], [-1.6, -0.6]], out = [];
  for (const sx of [-1, 1]) {
    out.push(slab(E.map(([x, y]) => [x * sx * k, y * k]), 0.6 * k, MC.ink, { rough: 0.4, bevel: 0, at: [sx * 2.9 * k, 0, 0] }));
    out.push(slab(E.map(([x, y]) => [x * sx * k * 1.3, (y + 0.25) * k * 1.6 - 0.25 * k]), 0.3 * k, MC.light, { mat: rimMat, bevel: 0, at: [sx * 2.9 * k, 0, -0.1 * k], shadow: false }));
    out.push(ball(0.62 * k, MC.glint, { mat: eyeMat, seg: 8, s: [1, 1, 0.5], at: [sx * 2.5 * k, -0.25 * k, 0.4 * k], shadow: false }));
  }
  const zig = (g, h) => { const a = []; for (let i = 0; i <= 6; i++) a.push([(i - 3) * 1.25 * k * g, (i % 2 ? -0.9 : 0) * k - 4.6 * k + h * k]); return [...a, ...a.slice().reverse().map(([x, y]) => [x, y - (1.1 + h * 2) * k])]; };
  out.push(slab(zig(1, 0), 0.6 * k, MC.ink, { rough: 0.4, bevel: 0 }), slab(zig(1.12, 0.4), 0.3 * k, MC.light, { mat: rimMat, bevel: 0, at: [0, 0, -0.1 * k], shadow: false }));
  return out;
}
// ---------------------------------------------------------------- the mirrorling: a jagged shard of mirror that walks, with a mean face in it
function mirrorling() {
  const C = skin(), root = grp(), all = grp(), body = grp();
  root.add(all); all.add(body);
  const eyeMat = own(MC.glint, { rough: 0.3, glow: 1.4 }), edgeMat = own(MC.light, { rough: 0.3, glow: 0.7 });
  body.add(stops(slab([[-3, 58], [4, 49], [9, 52], [13, 38], [9.5, 30], [15, 21], [9, 10], [2, 14], [-6, 9], [-13, 19], [-9, 29], [-14, 41], [-8, 47]], 10, MC.glass, { ...MIR, bevel: 3.2 }), [[8, MC.deep], [34, MC.glass], [58, MC.light]]));
  body.add(gem(5, MC.light, { ...MIR, at: [-11, 49, -2], s: [0.7, 1.5, 0.6], rot: [0, 0, 0.5] }), gem(4, MC.deep, { ...MIR, at: [14, 30, -2.5], s: [0.8, 1.6, 0.6], rot: [0, 0, -0.5] }));
  body.add(grp({ at: [0, 37, 5.2] }, mirrorFace(1.65, eyeMat, edgeMat)));
  for (const [a, b] of [[[4, 49, 5.3], [9, 52, 5.3]], [[13, 38, 5.3], [9.5, 30, 5.3]], [[-14, 41, 5.3], [-8, 47, 5.3]], [[-13, 19, 5.3], [-9, 29, 5.3]]]) body.add(rod(a, b, 0.35, MC.light, { mat: edgeMat, seg: 4, shadow: false })); // glints on its edges
  C.fuse(body);
  const arms = [-1, 1].map((sx) => { const g = C.part({ at: [sx * 15.5, 30, 1] }, gem(4.2, MC.glass, { ...MIR, s: [0.75, 2.5, 0.6], at: [0, -6, 0] }), gem(2.4, MC.light, { ...MIR, s: [0.7, 1.6, 0.6], at: [sx * 2.5, 2, 0], rot: [0, 0, -sx * 0.6] })); all.add(g); return g; });
  const legs = [-1, 1].map((sx) => { const g = C.part({ at: [sx * 5, 13, 0] }, solid(new THREE.ConeGeometry(3.6, 13.4, 4), MC.deep, { ...MIR, at: [0, -6.5, 0], rot: [Math.PI, 0.78, 0], s: [1, 1, 0.8] })); all.add(g); return g; });

  const f = mind();
  function update(s = {}, dt = 0.016) {
    const act = f.step(s, dt), w = f.w, t = f.t, v = Math.abs(s.vx || 0);
    if (act === 'stun' && s.tint != null) { C.stars(root, 66, 13, 0, t); C.apply(s, dt); return; }
    const sw = swing(act === 'attack' ? f.since : 9, 0.35, 0.8), wind = Math.min(1, sw.wind * w.attack + w.charge), hit = sw.hit * w.attack, dz = w.stun;
    f.ph += (5 + Math.max(v, 30) * 0.07) * dt * w.walk;
    const sn = Math.sin(f.ph), cs = Math.cos(f.ph), br = Math.sin(t * 2.2), shake = Math.sin(t * 47) * (w.hurt + w.charge * 0.4);
    all.position.set(shake * 0.8, Math.abs(sn) * 1.6 * w.walk + br * 0.3, hit * 6 - wind * 2.5 - w.hurt * 3);
    all.rotation.set(-wind * 0.22 + hit * 0.34 - w.hurt * 0.3 + dz * 0.1, Math.sin(t * 0.8) * 0.12 * w.idle, sn * 0.13 * w.walk + Math.sin(t * 2.4) * 0.16 * dz);
    for (let i = 0; i < 2; i++) {
      const k = i ? -1 : 1, sx = i ? 1 : -1;
      legs[i].rotation.x = -k * sn * 0.6 * w.walk + wind * 0.2 - hit * 0.3; legs[i].position.y = 13 + Math.max(0, k * cs) * 2.4 * w.walk;
      arms[i].position.set(sx * (15.5 + w.hurt * 6 + br * 0.4), 30 + Math.sin(t * 2.2 + i * 2) * 1.2 + wind * 4 - dz * 5, 1 - wind * 4 + hit * 13);
      arms[i].rotation.set(-wind * 0.5 - hit * 1.5 + k * sn * 0.4 * w.walk, 0, sx * (0.12 + w.hurt * 0.6 + dz * 0.3) + Math.sin(t * 1.4 + i) * 0.06);
    }
    eyeMat.emissiveIntensity = (0.7 + Math.sin(t * 3) * 0.1 + wind * 0.4 + hit * 0.3) * (1 - dz * 0.7) * (f.shut > 0.5 || w.hurt > 0.4 ? 0.15 : 1);
    edgeMat.emissiveIntensity = 0.35 + Math.max(0, Math.sin(t * 1.7 + all.rotation.z * 9)) * 0.5;
    C.stars(root, 66, 13, dz, t);
    C.apply(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}
// ---------------------------------------------------------------- the mirrorbat: a flying, spinning diamond of mirror with a face (on both sides)
function mirrorbat() {
  const C = skin(), root = grp(), all = grp({ at: [0, 22, 0] }), body = grp();
  root.add(all); all.add(body);
  const eyeMat = own(MC.glint, { rough: 0.3, glow: 1.4 }), edgeMat = own(MC.light, { rough: 0.3, glow: 0.7 });
  body.add(stops(slab([[0, 19], [11.5, 1], [0, -19], [-11.5, 1]], 9, MC.glass, { ...MIR, bevel: 3.4 }), [[-19, MC.deep], [0, MC.glass], [19, MC.light]]));
  body.add(grp({ at: [0, 4.5, 4.7] }, mirrorFace(1.25, eyeMat, edgeMat)), grp({ at: [0, 4.5, -4.7], rot: [0, Math.PI, 0] }, mirrorFace(1.25, eyeMat, edgeMat)));
  for (const z of [4.8, -4.8]) body.add(rod([0, 19, z], [11.5, 1, z], 0.32, MC.light, { mat: edgeMat, seg: 4, shadow: false }), rod([-11.5, 1, z], [0, -19, z], 0.32, MC.light, { mat: edgeMat, seg: 4, shadow: false }));
  C.fuse(body);
  const wings = [-1, 1].map((sx) => {
    const X = (pts) => pts.map(([x, y]) => [x * sx, y]);
    const g = C.part({ at: [sx * 11, 3, 0] }, slab(X([[0, 2.5], [10.5, 7], [6, 0.5], [0, -2]]), 2, MC.light, { ...MIR, bevel: 0.7, at: [sx * 1, 1, 0] }), slab(X([[0, 1.5], [8, -5.5], [3, -4.5], [0, -2.5]]), 2, MC.deep, { ...MIR, bevel: 0.7, at: [sx * 1, -2.5, 0] }));
    all.add(g); return g;
  });

  const f = mind();
  f.spin = 0; f.next = 2;
  function update(s = {}, dt = 0.016) {
    const act = f.step(s, dt), w = f.w, t = f.t, v = Math.abs(s.vx || 0);
    if (act === 'stun' && s.tint != null) { C.stars(root, 48, 12, 0, t); C.apply(s, dt); return; }
    const sw = swing(act === 'attack' ? f.since : 9, 0.4, 0.85), wind = Math.min(1, sw.wind * w.attack + w.charge), hit = sw.hit * w.attack, dz = w.stun;
    // it turns right round every few seconds, and whirls while it winds up
    f.next -= dt; if (f.next <= 0) f.next = 2.4 + Math.random() * 2;
    const twirl = f.next < 0.5 ? sstep(0.5, 0, f.next) * TAU : 0;
    f.spin += wind * 30 * dt * (act === 'charge' || (act === 'attack' && f.since < 0.4) ? 1 : 0);
    if (wind < 0.02) f.spin = ease(f.spin, Math.round(f.spin / Math.PI) * Math.PI, 14, dt);
    const fl = Math.sin(t * 9), rush = clamp(v / 100, 0, 1) * (1 - w.attack), shake = Math.sin(t * 47) * (w.hurt + w.charge * 0.3);
    all.position.set(shake * 0.8 + Math.sin(t * 2) * 2 * dz, 22 + Math.sin(t * 2.5) * 1.3 - dz * 3 - hit * 2, hit * 7 - wind * 2 - w.hurt * 3);
    all.rotation.set(rush * 0.25 + hit * 0.35 - w.hurt * 0.4, (twirl * (1 - w.attack - w.charge) + Math.sin(t * 1.3) * 0.25 * w.idle) * (1 - dz) + f.spin + w.hurt * Math.sin(t * 22) * 0.6, Math.sin(t * 1.9) * 0.1 + Math.sin(t * 2.6) * 0.3 * dz);
    for (let i = 0; i < 2; i++) { const sx = i ? 1 : -1; wings[i].rotation.set(0, 0, sx * (fl * 0.5 * (1 - dz * 0.7) + wind * 0.7 - hit * 0.5 - dz * 0.6)); wings[i].position.x = sx * (11 + w.hurt * 5); }
    eyeMat.emissiveIntensity = (0.7 + Math.sin(t * 3) * 0.1 + wind * 0.4 + hit * 0.3) * (1 - dz * 0.7) * (f.shut > 0.5 || w.hurt > 0.4 ? 0.15 : 1);
    edgeMat.emissiveIntensity = 0.35 + Math.max(0, Math.sin(t * 2.3)) * 0.5;
    C.stars(root, 48, 12, dz, t);
    C.apply(s, dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

export const MODELS = {
  inkling: { size: [20, 20, 20], make: () => inkling() },
  inkbat: { size: [28, 20, 18], make: () => inkbat() },
  inkbrute: { size: [50, 46, 40], make: () => inkbrute() },
  inkspitter: { size: [22, 30, 22], make: () => inkspitter() },
  shot_ink: { size: [10, 10, 10], make: () => shotInk() },
  raptor: { size: [16, 28, 44], make: () => raptor() }, // long along z: it faces +z
  trex: { size: [40, 70, 110], make: () => trex() }, // long along z: it faces +z
  drone: { size: [24, 18, 24], make: () => drone() },
  shot_laserbad: { size: [6, 6, 16], make: () => shotLaserBad() },
  evilknight: { size: [68, 80, 50], make: () => evilknight() },
  evilbat: { size: [76, 40, 50], make: () => evilbat() },
  eviltower: { size: [60, 110, 56], make: () => eviltower() },
  shot_dark: { size: [16, 16, 16], make: () => shotDark() },
  evilcrawler: { size: [70, 38, 100], make: () => evilcrawler() }, // long along z: it faces +z
  overlord: { size: [140, 200, 100], make: () => overlord() }, // EMPEROR GRIM. Acts of its own: 'slam', 'summon', 'defeated'
  mirrorling: { size: [40, 60, 24], make: () => mirrorling() },
  mirrorbat: { size: [44, 44, 20], make: () => mirrorbat() },
};
// ---------------------------------------------------------------- the game's numbers
// r: how wide it is to bump into, h: how tall. hp: hits it takes (a hero's shot does 1, the robot's blaster 2). speed: units a second.
// move: 'walk' | 'hop' | 'fly' (flyH: how high it hovers) | 'still' | 'charge' (walks, winds up, then dashes at `dash`).
// attack: 'touch' | 'shoot' (shot) | 'slam' (hits the ground within `reach`). cool: seconds between attacks. sight: how far it notices you.
// wind: seconds from the start of the 'attack' act to the moment it strikes or the shot leaves; swing: how long the whole attack lasts.
// The shooters' models give parts.muzzle (an Object3D: where the shot comes out).
export const FOES = {
  inkling: { model: 'inkling', r: 9, h: 18, hp: 2, speed: 48, move: 'walk', attack: 'touch', cool: 1.2, sight: 240, stomp: true, gems: 1, wind: 0.28, swing: 0.66 },
  inkbat: { model: 'inkbat', r: 11, h: 16, hp: 1, speed: 60, move: 'fly', flyH: 44, attack: 'touch', cool: 1.4, sight: 280, stomp: true, gems: 1, wind: 0.3, swing: 0.7 },
  inkbrute: { model: 'inkbrute', r: 20, h: 44, hp: 5, speed: 34, move: 'walk', attack: 'slam', reach: 36, cool: 2.6, sight: 260, stomp: false, gems: 4, wind: 0.5, swing: 1.15 },
  inkspitter: { model: 'inkspitter', r: 10, h: 28, hp: 2, speed: 0, move: 'still', attack: 'shoot', shot: { model: 'shot_ink', speed: 150, r: 5 }, cool: 2.2, sight: 320, stomp: true, gems: 2, wind: 0.45, swing: 0.95 },
  raptor: { model: 'raptor', r: 9, h: 24, hp: 2, speed: 80, move: 'charge', dash: 200, attack: 'touch', cool: 1.8, sight: 300, stomp: true, gems: 1, wind: 0.25, swing: 0.62 },
  trex: { model: 'trex', r: 22, h: 66, hp: 10, speed: 55, move: 'walk', attack: 'slam', reach: 60, cool: 3, sight: 380, stomp: false, gems: 10, wind: 0.55, swing: 1.4 },
  drone: { model: 'drone', r: 11, h: 16, hp: 2, speed: 55, move: 'fly', flyH: 40, attack: 'shoot', shot: { model: 'shot_laserbad', speed: 230, r: 4 }, cool: 1.8, sight: 340, stomp: true, gems: 2, wind: 0.3, swing: 0.62 },
  evilknight: { model: 'evilknight', robot: true, r: 26, h: 76, hp: 6, speed: 70, move: 'walk', attack: 'slam', reach: 62, cool: 2.4, sight: 520, stomp: false, gems: 4, wind: 0.55, swing: 1.25 },
  evilbat: { model: 'evilbat', robot: true, r: 24, h: 30, hp: 4, speed: 120, move: 'fly', flyH: 110, attack: 'touch', cool: 1.6, sight: 600, stomp: true, gems: 3, wind: 0.4, swing: 0.9 },
  eviltower: { model: 'eviltower', robot: true, r: 24, h: 104, hp: 8, speed: 0, move: 'still', attack: 'shoot', shot: { model: 'shot_dark', speed: 260, r: 8 }, cool: 2.6, sight: 700, stomp: false, gems: 6, wind: 0.6, swing: 1.2 },
  evilcrawler: { model: 'evilcrawler', robot: true, r: 34, h: 32, hp: 6, speed: 90, move: 'charge', dash: 300, attack: 'touch', cool: 2.8, sight: 560, stomp: true, gems: 4, wind: 0.5, swing: 1 },
  // EMPEROR GRIM. 'attack' and 'slam' both bring the hammer down ('slam' is the big one: it lands slamWind seconds in, and hits within `reach` in front);
  // 'summon' holds his arms up for as long as the act lasts; 'defeated' takes about 2 seconds, then the tiny fellow keeps stamping.
  overlord: { model: 'overlord', boss: true, robot: true, r: 56, h: 196, hp: 60, speed: 55, move: 'walk', attack: 'slam', reach: 150, shot: { model: 'shot_dark', speed: 300, r: 8 }, cool: 3.2, sight: 3000, stomp: false, gems: 40, wind: 0.7, swing: 1.6, slamWind: 0.8, slamSwing: 1.9 },
  mirrorling: { model: 'mirrorling', r: 15, h: 56, hp: 3, speed: 60, move: 'walk', attack: 'touch', cool: 1.4, sight: 300, stomp: true, gems: 2, wind: 0.35, swing: 0.8 },
  mirrorbat: { model: 'mirrorbat', r: 16, h: 40, hp: 2, speed: 80, move: 'fly', flyH: 56, attack: 'touch', cool: 1.5, sight: 340, stomp: true, gems: 2, wind: 0.4, swing: 0.85 },
};
