// The village of Cloudhaven and the things that stand in it, as solid toys: the three cloud houses, Queen Cirra's
// palace, Lord Mayhem's storm fortress seen from the air, the golden tree, the street lamp, the fountain, the fence
// at the edge of the cloud, the stand of the Sun Stone, the signpost, the checkpoint flag and the wooden crate.
// Every model is a translation of its flat picture (src/sky/art_people.js and art_items.js): the same parts in the
// same places and colours. A picture's point (x, y) (y down) is the model's (x - w / 2, h - y).
import { THREE } from './kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;
const CW = '#fdfaf3', CREAM = '#fff1cf', WALL = '#fff8e8'; // cloud white, warm cream, house walls
const GOLD = '#f5b82e', GOLD_L = '#ffdd77', GOLD_D = '#c4841a';
const GM = { rough: 0.36, metal: 0.45 }; // golden metal (roofs, trim)
const PANE = { rough: 0.3, glow: 1.25, glowColor: '#ffc61f' }, PANE_C = '#ffdc66'; // a window with warm light behind it

// ---------------------------------------------------------------- helpers

const qb = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
const cb = (a, b, c, d, t) => (1 - t) ** 3 * a + 3 * (1 - t) * (1 - t) * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;

/** A mesh of a geometry made here, with the kit's material and shadow rules. */
function gmesh(k, g, color, o = {}) {
  const m = new THREE.Mesh(g, k.mat(color, o));
  const lit = (o.glow ?? 0) < 1.5 && (o.opacity ?? 1) > 0.6;
  m.castShadow = o.shadow !== false && lit; m.receiveShadow = o.shadow !== false;
  return k.place(m, o);
}
/** A surface from a rule: f(u, v) gives [x, y, z] for u and v from 0 to 1. Its outside is where (u grows) x (v grows) points. o.wrap: it closes round in u. */
function surfGeo(f, nu, nv, wrap) {
  const n1 = nu + 1, pos = new Float32Array(n1 * (nv + 1) * 3), idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.set(f(i / nu, j / nv), (j * n1 + i) * 3);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * n1 + i, b = a + 1, d = a + n1, c = d + 1; idx.push(a, b, d, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (wrap) { // the seam: both edges get the same normal
    const nm = g.attributes.normal;
    for (let j = 0; j <= nv; j++) {
      const a = j * n1, b = a + nu, x = nm.getX(a) + nm.getX(b), y = nm.getY(a) + nm.getY(b), z = nm.getZ(a) + nm.getZ(b), l = Math.hypot(x, y, z) || 1;
      nm.setXYZ(a, x / l, y / l, z / l); nm.setXYZ(b, x / l, y / l, z / l);
    }
  }
  return g;
}
const surf = (k, f, nu, nv, color, o = {}) => gmesh(k, surfGeo(f, nu, nv, o.wrap), color, o);

/** What a model made for itself alone (painted sheets, materials of its own) is thrown away with it. */
const tidy = (root, mats = []) => () => {
  root.traverse((o) => { if (o.isMesh && o.material.map) { o.material.map.dispose(); o.material.dispose(); } });
  mats.forEach((m) => m.dispose());
};

/** The outline of an arched opening: w wide, h tall, its foot on y = 0, round at the top. */
function archPts(w, h, n = 10) {
  const r = w / 2, p = [[-r, 0], [r, 0]];
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; p.push([Math.cos(a) * r, h - r + Math.sin(a) * r]); }
  return p;
}
/** An arched window: a golden frame with a lit pane. It faces +z, its foot at y = 0. */
function archWin(k, w, h, o = {}) {
  const g = k.grp(o);
  g.add(k.slab(archPts(w + 1.6, h + 0.8), o.deep ?? 1.2, o.frame || GOLD, { ...(o.fmat || GM), bevel: 0.3 }));
  g.add(k.slab(archPts(w, h - 0.4), 0.8, o.pane || PANE_C, { ...(o.lit || PANE), bevel: 0.2, at: [0, 0.4, (o.deep ?? 1.2) / 2 + 0.05] }));
  return g;
}
/** A round window with a golden ring and a cross. It faces +z, centred. */
function roundWin(k, r, o = {}) {
  const g = k.grp(o);
  g.add(k.cyl(r, r, 1.2, GOLD, { ...GM, rot: [Math.PI / 2, 0, 0], seg: 20 }));
  g.add(k.cyl(r * 0.72, r * 0.72, 0.6, PANE_C, { ...PANE, rot: [Math.PI / 2, 0, 0], at: [0, 0, 0.5], seg: 18 }));
  g.add(k.box(r * 1.5, 0.34, 0.3, GOLD_D, { ...GM, at: [0, 0, 0.82] }), k.box(0.34, r * 1.5, 0.3, GOLD_D, { ...GM, at: [0, 0, 0.82] }));
  return g;
}
/** A round door with a golden rim and a knob. It faces +z and stands on y = 0. */
function roundDoor(k, r, col, o = {}) {
  const g = k.grp(o), cy = r * 1.08;
  g.add(k.cyl(r, r, 1.6, GOLD, { ...GM, rot: [Math.PI / 2, 0, 0], s: [1, 1, 1.08], at: [0, cy, 0], seg: 24 }));
  g.add(k.cyl(r * 0.76, r * 0.76, 0.8, col, { rough: 0.5, rot: [Math.PI / 2, 0, 0], s: [1, 1, 1.1], at: [0, cy, 0.62], seg: 22 }));
  g.add(k.box(0.3, r * 1.56, 0.2, k.darken(col, 0.3), { at: [0, cy, 1.0] }));
  g.add(k.ball(0.62, GOLD_L, { ...GM, at: [r * 0.38, cy - r * 0.08, 1.15], seg: 10 }));
  return g;
}
/** Put a thing that faces +z on the wall of a round tower of radius R, at the angle `th` (0 = the front, + = to the right). */
function onRound(obj, R, th, y, cx = 0, cz = 0) { obj.position.set(cx + Math.sin(th) * R, y, cz + Math.cos(th) * R); obj.rotation.y = th; return obj; }
/** The outline of a star with n rays. */
function starPts(R, r, n, rot = Math.PI / 2) { const p = []; for (let i = 0; i < n * 2; i++) { const a = rot + (i / (n * 2)) * TAU, q = i % 2 ? r : R; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return p; }
/** A little golden sun: a ring of rays round a ball. o.cross: a second ring of rays across the first, so it is a sun from every side. */
function sun3(k, r, o = {}) {
  const g = k.grp(o), n = o.n || 8, ray = { ...GM, ...(o.rayLit || {}), bevel: 0.25 };
  g.add(k.slab(starPts(r, r * 0.62, n), o.thick ?? r * 0.3, o.ray || GOLD, ray));
  if (o.cross) g.add(k.slab(starPts(r, r * 0.62, n), o.thick ?? r * 0.3, o.ray || GOLD, { ...ray, rot: [0, Math.PI / 2, 0] }));
  g.add(k.ball(r * 0.56, o.col || GOLD_L, { ...GM, ...(o.lit || {}), s: o.cross ? 1 : [1, 1, 0.6], seg: 14 }));
  return g;
}
/** A roof turned on a lathe from a picture's curve: pts = [[radius, height], ...] from the eave to the tip, with a rolled edge under it. */
function roofLathe(k, pts, color, o = {}) {
  const lip = o.lip ?? 1, R = pts[0][0], y0 = pts[0][1];
  return k.lathe([[0, y0 - lip * 0.7], [R - lip * 1.2, y0 - lip * 0.7], [R - lip * 0.3, y0 - lip * 0.55], [R, y0 - lip * 0.1], ...pts], color, { ...GM, seg: 28, ...o });
}
/** Clouds round the foot of a building: a ring of soft lumps on an oval rx by rz, r big, their tops near `top`. */
function cloudRing(k, rx, rz, n, r, top, seed, o = {}) {
  const R = k.rng(seed), list = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + R() * 0.25, q = r * (0.8 + R() * 0.4), c = Math.cos(a), s = Math.sin(a);
    if (o.skip && o.skip(c * rx, s * rz)) continue;
    list.push([c * (rx - q), Math.max(q * 0.72, top - q) * (0.9 + R() * 0.1), s * (rz - q), q]);
  }
  (o.more || []).forEach((p) => list.push(p));
  return k.puffs(list, o.color || CW, { seg: 12, ...(o.mat || {}) });
}

// ---------------------------------------------------------------- the three cloud houses (46 x 42)

function cloudhouse(k, a) {
  const f = a.frame | 0, X = (x) => x - 23, Y = (y) => 42 - y;
  const root = k.grp(), still = k.grp();
  root.add(still);
  let update = null;
  const wallO = { rough: 0.7 };
  if (f === 0) {
    // a round cottage under a golden dome
    const R = 12.5;
    still.add(k.cyl(R, R, 17.9, WALL, { ...wallO, at: [0, Y(34.9) + 8.95, 0], seg: 32 }));
    still.add(k.torus(R + 0.1, 0.7, CREAM, { rot: [Math.PI / 2, 0, 0], at: [0, Y(34.2), 0] }));
    const prof = [];
    for (let i = 0; i <= 12; i++) { const t = 1 - (i / 12) * 0.5; prof.push([Math.max(0, cb(7.6, 7.6, 38.4, 38.4, t) - 23), Y(cb(19.4, 3.6, 3.6, 19.4, t))]); }
    still.add(roofLathe(k, prof, GOLD, { seg: 32 }));
    [3, 7].forEach((i) => still.add(k.torus(prof[i][0] + 0.05, 0.32, GOLD_D, { ...GM, rot: [Math.PI / 2, 0, 0], at: [0, prof[i][1], 0] })));
    still.add(k.cyl(0.45, 0.6, 3.6, GOLD_D, { ...GM, at: [0, Y(6), 0], seg: 8 }), k.ball(1.5, GOLD_L, { ...GM, at: [0, Y(3.6), 0], seg: 14 }));
    still.add(onRound(roundDoor(k, 4.6, '#5aa4ea'), R - 0.15, Math.asin(X(19.2) / R), Y(34.6)));
    still.add(onRound(roundWin(k, 2.9), R - 0.1, Math.asin(X(30) / R), Y(26.4)));
    [1.75, 2.75, -2.1, -1.2].forEach((th) => still.add(onRound(roundWin(k, 2.6), R - 0.1, th, Y(26.4))));
  } else if (f === 1) {
    // a tall house with a pointed roof and a little side room
    const R = 8.6, r2 = 4.7, sx = X(33.9), sz = 2.4;
    still.add(k.cyl(R, R, 19.9, WALL, { ...wallO, at: [0, Y(34.9) + 9.95, 0], seg: 28 }));
    still.add(k.torus(R + 0.1, 0.6, CREAM, { rot: [Math.PI / 2, 0, 0], at: [0, Y(34.2), 0] }));
    const prof = [], prof2 = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; prof.push([qb(12.4, 3.4, 0, t), Y(qb(17.2, 12.6, 2.2, t))]); prof2.push([qb(6.3, 1.9, 0, t), Y(qb(25.6, 23, 16.6, t))]); }
    still.add(roofLathe(k, prof, GOLD));
    [2, 5].forEach((i) => still.add(k.torus(prof[i][0] + 0.05, 0.3, GOLD_D, { ...GM, rot: [Math.PI / 2, 0, 0], at: [0, prof[i][1], 0] })));
    still.add(k.ball(1.3, GOLD_L, { ...GM, at: [0, Y(2.6), 0], seg: 14 }));
    still.add(k.cyl(r2, r2, 10.4, WALL, { ...wallO, at: [sx, Y(34.9) + 5.2, sz], seg: 22 }));
    still.add(k.torus(r2 + 0.1, 0.5, CREAM, { rot: [Math.PI / 2, 0, 0], at: [sx, Y(34.2), sz] }));
    const side = roofLathe(k, prof2, GOLD, { lip: 0.7, seg: 22 }); side.position.set(sx, 0, sz); still.add(side);
    still.add(k.ball(0.8, GOLD_L, { ...GM, at: [sx, Y(16.5), sz], seg: 10 }));
    still.add(onRound(roundDoor(k, 4.1, '#e8798f'), R - 0.2, 0, Y(34.6)));
    still.add(onRound(roundWin(k, 2.5), R - 0.1, 0, Y(21.6)));
    [2.2, -2.2, Math.PI, -1.15].forEach((th) => still.add(onRound(roundWin(k, 2.3), R - 0.1, th, Y(th === Math.PI ? 27 : 21.6))));
    still.add(onRound(roundWin(k, 1.9), r2 - 0.1, 0.02, Y(30.2), sx, sz), onRound(roundWin(k, 1.7), r2 - 0.1, 1.6, Y(30.2), sx, sz));
    // a little weather vane on the tip
    const vane = k.grp({ at: [0, Y(2.6), 0] });
    vane.add(k.box(4.6, 0.36, 0.36, GOLD_D, { ...GM, at: [0, 1.5, 0] }), k.cone(0.75, 1.5, GOLD_L, { ...GM, rot: [0, 0, -Math.PI / 2], at: [2.8, 1.5, 0], seg: 8 }), k.box(1.5, 1.3, 0.3, GOLD_L, { ...GM, at: [-2.1, 1.5, 0] }));
    vane.userData.live = true; still.add(vane);
    update = (s) => { vane.rotation.y = 0.5 + Math.sin(s.t * 0.7) * 0.9 + Math.sin(s.t * 1.9) * 0.25; };
  } else {
    // a long house under a wavy roof, with a chimney puffing a tiny cloud
    still.add(k.box(30.8, 16.4, 21, WALL, { ...wallO, r: 2.6, at: [0, Y(34.9) + 8.2, 0] }));
    still.add(k.box(31.6, 1.4, 21.8, CREAM, { r: 0.7, at: [0, Y(34.3), 0] }));
    // the roof: its ridge follows the picture's wave, and it rolls down to the eaves at the front and the back
    const ridge = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; ridge.push([cb(4.6, 4.6, 12.6, 18.4, t), cb(20, 10.4, 6.6, 10.8, t)]); }
    for (let i = 1; i <= 12; i++) { const t = i / 12; ridge.push([cb(18.4, 22, 24.4, 31, t), cb(10.8, 13.4, 5.6, 5.6, t)]); }
    for (let i = 1; i <= 12; i++) { const t = i / 12; ridge.push([cb(31, 37.4, 41.4, 41.4, t), cb(5.6, 5.6, 11.6, 20, t)]); }
    const eave = Y(20.6), hw = 18.4, D = 13.6;
    const roof = surf(k, (u, v) => {
      const p = ridge[Math.round(u * 36)], x = X(p[0]), top = Math.max(0, Y(p[1]) - eave), e = Math.min(1, Math.abs(x) / hw);
      const d = D * Math.pow(1 - Math.pow(e, 5), 0.2), an = v * Math.PI;
      return [x, eave + top * Math.sin(an), d * Math.cos(an)];
    }, 36, 14, GOLD, GM);
    still.add(roof, k.box(35, 1.2, 25.6, GOLD, { ...GM, r: 0.6, at: [0, eave - 0.2, 0] }));
    // the scalloped edge all round the eaves
    const scal = (r) => { const p = []; for (let i = 0; i <= 12; i++) { const an = Math.PI + (i / 12) * Math.PI; p.push([Math.cos(an) * r, Math.sin(an) * r]); } return p; };
    for (let i = 0; i < 5; i++) [1, -1].forEach((q) => still.add(k.slab(scal(3.68), 1.6, GOLD, { ...GM, bevel: 0.5, at: [X(41.4 - 3.68 * (2 * i + 1)), eave + 0.2, q * (D - 1.0)] })));
    for (let i = -1; i <= 1; i++) [1, -1].forEach((q) => still.add(k.slab(scal(3.6), 1.6, GOLD, { ...GM, bevel: 0.5, rot: [0, Math.PI / 2, 0], at: [q * (hw - 1.0), eave + 0.2, i * 7.3] })));
    // roof lines
    still.add(k.tube(ridge.filter((p, i) => i % 3 === 0 && i > 2 && i < 34).map((p) => [X(p[0]), Y(p[1]) - 0.1, 0]), 0.36, GOLD_D, GM));
    // chimney
    const chx = X(13.9);
    still.add(k.box(4.6, 9, 4.6, WALL, { ...wallO, r: 1, at: [chx, Y(9.4) - 0.5, 0] }), k.box(6.2, 2.2, 6.2, GOLD, { ...GM, r: 0.9, at: [chx, Y(5.7), 0] }));
    const smoke = [k.puffs([[0, 0, 0, 1.5], [1.9, 0.6, 0.2, 1.2], [-0.6, 0.9, -0.8, 1.0]], CW, { seg: 10 }), k.puffs([[0, 0, 0, 1.2], [1.2, 0.5, 0.5, 0.9]], CW, { seg: 10 })];
    smoke.forEach((m) => { m.userData.live = true; m.castShadow = false; still.add(m); });
    update = (s) => smoke.forEach((m, i) => {
      const p = (s.t * 0.42 + i * 0.5) % 1, g = Math.sin(Math.min(1, p * 1.6) * Math.PI / 2) * (p > 0.8 ? (1 - p) / 0.2 : 1);
      m.position.set(chx + 0.4 + p * 1.6 + Math.sin(s.t * 1.3 + i * 2) * 0.3, Y(4.4) + p * 3.4, 0); m.scale.setScalar(0.25 + 0.75 * g);
    });
    still.add(k.grp({ at: [0, Y(34.6), 10.3] }, roundDoor(k, 4.3, '#58b98a')));
    [X(13.4), X(32.6)].forEach((x) => { still.add(roundWin(k, 2.6, { at: [x, Y(28), 10.5] }), roundWin(k, 2.6, { at: [x, Y(28), -10.5], rot: [0, Math.PI, 0] })); });
    still.add(roundWin(k, 2.6, { at: [0, Y(28), -10.5], rot: [0, Math.PI, 0] }));
    [1, -1].forEach((q) => still.add(roundWin(k, 2.6, { at: [q * 15.4, Y(28), 0], rot: [0, q * Math.PI / 2, 0] })));
  }
  // the cloud it sits on
  const fl = Y(34.6);
  const noDoor = (x, z) => z > 9 && Math.abs(x - (f === 0 ? X(19.2) : 0)) < 6;
  still.add(cloudRing(k, 21.5, 15.4, 15, 5, fl + 1.2, 11 + f * 7, { skip: noDoor, more: [[0, 3.6, 0, 6.5], [-9, 3.4, 0, 6], [9, 3.4, 0, 6], [f === 0 ? X(19.2) : 0, 2.2, 11.2, 4.2], [-13, 4.2, -9, 6.2], [12, 4.6, -9.5, 6.4], [0, 4, -10.6, 5.6]] }));
  k.bake(still);
  return { root, update };
}

// ---------------------------------------------------------------- Queen Cirra's palace (132 x 116)

/** A round tower's golden hat: the picture's onion dome (rx wide, ry tall) with ribs, a spike and a ball. */
function onionDome(k, g, cx, y, cz, rx, ry, ribs) {
  const prof = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; prof.push([Math.max(0, cb(rx, rx * 1.16, rx * 0.5, 0, t)), y + cb(0, ry * 0.62, ry * 0.92, ry, t)]); }
  const d = roofLathe(k, prof, GOLD, { lip: 0 }); d.position.set(cx, 0, cz); g.add(d);
  for (let i = 0; i < ribs; i++) {
    const th = ((i + 0.5) / ribs) * TAU;
    g.add(k.tube(prof.filter((p, j) => j % 2 === 0).map((p) => [cx + Math.sin(th) * (p[0] + 0.05), p[1], cz + Math.cos(th) * (p[0] + 0.05)]), rx * 0.028 + 0.12, GOLD_D, { ...GM, seg: 12 }));
  }
}
function palace(k) {
  const X = (x) => x - 66, Y = (y) => 116 - y;
  const root = k.grp(), still = k.grp();
  root.add(still);
  const W = { rough: 0.7 }, FZ = 26, BASE = 5;
  const band = (w, h, d, x, y, z) => still.add(k.box(w, h, d, GOLD, { ...GM, r: Math.min(h, 2.4) / 2, at: [x, y, z] }));
  const beads = (x0, x1, n, y, z, r, alongZ) => { for (let i = 0; i < n; i++) { const p = x0 + ((x1 - x0) * i) / (n - 1); still.add(k.ball(r, GOLD_L, { ...GM, at: alongZ ? [z, y, p] : [p, y, z], seg: 10 })); } };
  const tower = (cx, cz, R, y0, y1) => still.add(k.cyl(R, R, y1 - y0, WALL, { ...W, at: [cx, (y0 + y1) / 2, cz], seg: 28 }));
  const ring = (cx, cz, R, y, h) => still.add(k.cyl(R, R, h, GOLD, { ...GM, at: [cx, y, cz], seg: 28 }));
  const twin = (cx, cz, R, th, w, h, y) => still.add(onRound(archWin(k, w, h, { deep: 2.4 }), R - 0.45, th, y, cx, cz));

  // the ground it stands on: a white foot, cream ledges beside the door, the rosy steps
  still.add(k.box(105, 4.8, 61, WALL, { ...W, r: 1.6, at: [0, 2, -1] }));
  [-1, 1].forEach((q) => still.add(k.box(33.5, 3.6, 5, CREAM, { r: 1.2, at: [q * 29.25, Y(110.4), FZ + 1.2] })));
  [[18, 6.4, 2.6], [21.6, 4.4, 4.6], [25.2, 2.4, 6.4]].forEach(([w, top, d]) => still.add(k.box(w, 2.6, d + 0.6, '#e8798f', { rough: 0.75, r: 0.7, at: [0, top - 1.3, FZ - 0.6 + (d + 0.6) / 2] })));

  // the main hall with its golden edge and a row of golden beads, and a lower hall behind it
  still.add(k.box(72, 49, 34, WALL, { ...W, r: 2, at: [0, BASE + 24.5, FZ - 17] }));
  band(75.2, 3.4, 37.2, 0, Y(61.9), FZ - 17);
  still.add(k.box(68, 1, 30, CREAM, { r: 0.4, at: [0, Y(60.5), FZ - 17] }));
  beads(X(33.1), X(98.9), 12, Y(59.4), FZ + 0.4, 1.5); beads(X(33.1), X(98.9), 12, Y(59.4), FZ - 34.4, 1.5);
  beads(FZ - 28.6, FZ - 5.4, 5, Y(59.4), -36.4, 1.5, true); beads(FZ - 28.6, FZ - 5.4, 5, Y(59.4), 36.4, 1.5, true);
  still.add(k.box(56, 37, 24, WALL, { ...W, r: 2, at: [0, BASE + 18.5, -20] }));
  band(58.6, 2.8, 26.6, 0, BASE + 37, -20);
  beads(-25, 25, 9, BASE + 39.4, -32.6, 1.3);
  [-18, -9, 0, 9, 18].forEach((x) => still.add(archWin(k, 4.6, 10, { at: [x, BASE + 14, -32], rot: [0, Math.PI, 0] })));
  [-1, 1].forEach((q) => { [-25, -15].forEach((z) => still.add(archWin(k, 4.4, 9, { at: [q * 28, BASE + 16, z], rot: [0, q * Math.PI / 2, 0] }))); });
  [-1, 1].forEach((q) => { still.add(archWin(k, 4.6, 10, { at: [q * 36, BASE + 30, FZ - 29], rot: [0, q * Math.PI / 2, 0] })); });

  // the tall towers at the back, with their domes
  [-1, 1].forEach((q) => {
    const cx = q * X(106.5 - 15), cz = -9, R = 6.5; // (the picture's x = 40.5 and its twin)
    tower(cx, cz, R, BASE, Y(37.6));
    [0, 1.9, -1.9, Math.PI].forEach((th) => twin(cx, cz, R, th * (th === Math.PI ? 1 : q === 1 ? 1 : -1), 4.4, 8, Y(53)));
    ring(cx, cz, 7.7, Y(37.8), 2.4);
    onionDome(k, still, cx, Y(37.2), cz, 7.6, 11, 6);
    still.add(k.cyl(0.4, 0.55, 6.4, GOLD_D, { ...GM, at: [cx, Y(23.4), cz], seg: 8 }), k.ball(1.6, GOLD_L, { ...GM, at: [cx, Y(19.6), cz], seg: 12 }));
  });

  // the great dome in the middle, with the sun on its spire
  const dz = FZ - 19;
  tower(0, dz, 15, Y(64), Y(45.4));
  [-0.55, 0, 0.55, 1.55, -1.55, 2.6, -2.6, Math.PI].forEach((th) => twin(0, dz, 15, th, 5.4, 8.6, Y(59)));
  ring(0, dz, 16.6, Y(45.8), 2.8);
  onionDome(k, still, 0, Y(45.2), dz, 17.4, 22, 10);
  still.add(k.cyl(2.8, 2.8, 5.6, WALL, { ...W, at: [0, Y(21.2), dz], seg: 16 }), k.cyl(3.8, 3.8, 1.8, GOLD, { ...GM, at: [0, Y(18.5), dz], seg: 16 }));
  still.add(k.cyl(0.5, 0.7, 7.4, GOLD_D, { ...GM, at: [0, Y(14), dz], seg: 8 }));
  const sun = sun3(k, 5, { n: 10, thick: 1.5, at: [0, Y(6.6), dz], lit: { glow: 1.3, glowColor: '#ffcf5a' } });
  sun.userData.live = true; still.add(sun);

  // the outer towers with pointed roofs and little flags
  const flags = [];
  [-1, 1].forEach((q) => {
    const cx = q * X(119.2), cz = FZ - 15, R = 7.2;
    tower(cx, cz, R, 1, Y(57.6));
    [[0, 4.8, 9, Y(75)], [0, 4.8, 8, Y(90)], [q * 1.7, 4.8, 9, Y(75)], [q * 1.7, 4.8, 8, Y(90)], [Math.PI, 4.8, 9, Y(75)]].forEach(([th, w, h, y]) => twin(cx, cz, R, th, w, h, y));
    ring(cx, cz, 8.4, Y(57.8), 2.4);
    const prof = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; prof.push([qb(9.8, 2.94, 0, t), Y(57) + qb(0, 9.6, 24, t)]); }
    const c = roofLathe(k, prof, GOLD, { lip: 1.6 }); c.position.set(cx, 0, cz); still.add(c);
    still.add(k.cyl(0.4, 0.5, 7, GOLD_D, { ...GM, at: [cx, Y(30), cz], seg: 8 }), k.ball(0.8, GOLD_L, { ...GM, at: [cx, Y(26.8), cz], seg: 10 }));
    const fl = k.grp({ at: [cx, Y(28.9), cz] }, k.slab([[0.2, 1.8], [5.9, 0.1], [0.2, -1.7]], 0.5, '#4f7fdc', { rough: 0.7, bevel: 0.2 }));
    fl.userData.live = true; still.add(fl); flags.push(fl);
  });

  // the low wings
  [-1, 1].forEach((q) => {
    const cx = q * X(106.4);
    still.add(k.box(17, 31, 22, WALL, { ...W, r: 1.6, at: [cx, BASE + 15.5, FZ - 15] }));
    band(18.6, 2.6, 23.8, cx, Y(79.7), FZ - 15);
    beads(cx - 4.6, cx + 4.6, 3, Y(77.6), FZ - 4.2, 1.3); beads(cx - 4.6, cx + 4.6, 3, Y(77.6), FZ - 25.8, 1.3);
    still.add(archWin(k, 6.4, 12, { at: [cx, Y(99), FZ - 4.2] }), archWin(k, 6.4, 12, { at: [cx, Y(99), FZ - 25.8], rot: [0, Math.PI, 0] }));
  });

  // the front of the hall: windows, pillars, the banners
  const banners = [];
  [-1, 1].forEach((q) => {
    const mx = (x) => q * -X(x); // (the picture draws the left half and mirrors it)
    still.add(archWin(k, 5, 10.4, { at: [mx(34.3), Y(82.4), FZ] }), archWin(k, 4.4, 8, { at: [mx(35.2), Y(104), FZ] }), archWin(k, 4.4, 7, { at: [mx(43.6), Y(105), FZ] }));
    still.add(k.cyl(2, 2, 35, WALL, { ...W, at: [mx(51.2), BASE + 17.5, FZ + 1.2], seg: 14 }));
    [Y(75.5), Y(108.7)].forEach((y) => still.add(k.cyl(3, 3, 2.2, GOLD, { ...GM, at: [mx(51.2), y, FZ + 1.2], seg: 14 })));
    const b = k.grp({ at: [mx(43.6), Y(68.6), FZ + 1.3] });
    b.add(k.cyl(0.65, 0.65, 10.8, GOLD_L, { ...GM, rot: [0, 0, Math.PI / 2], seg: 8 }));
    b.add(k.slab([[-4.2, 0], [4.2, 0], [4.2, -24.6], [0, -21.2], [-4.2, -24.6]], 0.7, '#4f7fdc', { rough: 0.8, bevel: 0.25, at: [0, -0.3, 0] }));
    b.add(k.box(6.6, 0.7, 0.3, GOLD, { ...GM, at: [0, -2.4, 0.4] }), sun3(k, 3, { at: [0, -12, 0.45], thick: 0.5 }));
    k.bake(b); b.userData.live = true; still.add(b); banners.push(b);
  });

  // the big arched doorway, glowing from inside, under a sun
  const fr = archPts(26.8, 37.4, 14), inn = archPts(22, 35, 14).reverse();
  still.add(k.slab([...fr, ...inn], 3.6, GOLD, { ...GM, bevel: 0.6, at: [0, BASE, FZ + 1.3] }));
  const door = k.decal(22.6, 35.6, (c, w, h) => {
    const r = w / 2; c.beginPath(); c.moveTo(0, h); c.lineTo(0, r); c.arc(r, r, r, Math.PI, 0); c.lineTo(w, h); c.closePath();
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8c4f24'); g.addColorStop(0.5, '#d98a36'); g.addColorStop(1, '#ffd77a'); c.fillStyle = g; c.fill();
    const l = c.createRadialGradient(r, h - 2, 1, r, h - 2, 17); l.addColorStop(0, 'rgba(255,246,206,0.95)'); l.addColorStop(1, 'rgba(255,243,192,0)'); c.save(); c.clip(); c.fillStyle = l; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(90,47,20,0.45)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(r, 0.6); c.lineTo(r, h); c.stroke();
    c.lineWidth = 0.35; [0.25, 0.75].forEach((u) => { c.beginPath(); c.moveTo(w * u, h * 0.2); c.lineTo(w * u, h); c.stroke(); });
    c.restore();
  }, { at: [0, BASE + 17.6, FZ + 0.25], glow: 0.4, px: 8 });
  root.add(door);
  [-1, 1].forEach((q) => still.add(k.ball(0.9, GOLD_L, { ...GM, at: [q * 1.6, BASE + 14, FZ + 0.7], seg: 10 })));
  still.add(sun3(k, 4.4, { n: 10, at: [0, Y(67.6), FZ + 0.9], thick: 1.2, lit: { glow: 0.8, glowColor: '#ffcf5a' } }));
  root.add(k.lamp('#ffd896', 0.8, 90, { at: [0, BASE + 30, FZ - 4] })); // (just inside the doorway: its light spills out over the steps and whoever stands there)

  // the clouds it rests on
  const cl = [], R = k.rng(4);
  for (let x = -54; x <= 54; x += 10.8) cl.push([x + R() * 3 - 1.5, 4 + R() * 1.5, -27 + R() * 2, 6 + R() * 1.6]);
  [-1, 1].forEach((q) => {
    for (let z = -18; z <= 2; z += 10) cl.push([q * (57 + R() * 1.5), 4.5 + R(), z, 6.5 + R() * 1.2]);
    cl.push([q * 59, 5.4, 11, 6.5], [q * 56.5, 5.2, 20.5, 7], [q * 47, 4.4, 24.5, 6.2], [q * 38.5, 3.4, 27.6, 5], [q * 30, 2.8, 29.4, 4.2], [q * 22.5, 2.3, 29.6, 3.5], [q * 16.6, 1.7, 30.2, 2.5]);
  });
  cl.push([-24, 2.4, 0, 7], [24, 2.4, 0, 7], [0, 2.4, -6, 7], [-44, 2.8, 2, 7], [44, 2.8, 2, 7], [0, 2, 16, 6.4]); // (its underside, for when it is seen from the air)
  still.add(k.puffs(cl, CW, { seg: 12 }));
  k.bake(still);
  const update = (s) => {
    sun.rotation.z = s.t * 0.45; sun.scale.setScalar(1 + Math.sin(s.t * 2.2) * 0.05);
    flags.forEach((f, i) => { f.rotation.y = Math.sin(s.t * 2.3 + i * 2) * 0.5 - 0.2; f.rotation.z = Math.sin(s.t * 5.1 + i) * 0.12; });
    banners.forEach((b, i) => { b.rotation.x = Math.sin(s.t * 1.3 + i * 1.7) * 0.05 + 0.02; b.rotation.z = Math.sin(s.t * 0.9 + i * 2.6) * 0.022; });
  };
  return { root, update, dispose: tidy(root) };
}

// ---------------------------------------------------------------- Lord Mayhem's storm fortress, seen from the air (150 x 130)

function stormfort(k) {
  const X = (x) => x - 75, Y = (y) => 130 - y;
  const STONE = '#55389c', DARK = '#2a1650', ROOF = '#40267f', TRIM = '#7a58c8', LINE = '#44297f';
  const LIT = { rough: 0.35, glow: 2, glowColor: '#e23cf2' }, LIT_C = '#f7a8ff';
  const S = { rough: 0.78 }, RF = { rough: 0.45, metal: 0.15 };
  const root = k.grp(), still = k.grp();
  root.add(still);
  const teeth = (x0, x1, n, y, z, h, alongZ) => {
    const w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { const p = x0 + w * (i + 0.5); still.add(k.cone(w * 0.68, h, STONE, { ...S, flat: true, seg: 4, rot: [0, Math.PI / 4, 0], at: alongZ ? [z, y + h / 2 - 0.3, p] : [p, y + h / 2 - 0.3, z] })); }
  };
  // a tower leaning by `rot`, with a bent spike of a roof; wins: [x, height above the foot]
  const tower = (x, by, w, h, rot, rh, bend, wins, z, o = {}) => {
    const R = w / 2, down = o.down ?? 10, g = k.grp({ at: [X(x), Y(by), z], rot: [o.lean || 0, 0, -rot] });
    g.add(k.cyl(R, R, h + down, STONE, { ...S, at: [0, (h - down) / 2, 0], seg: 20 }));
    for (let y = h - 9; y > 2; y -= 9) g.add(k.torus(R + 0.05, 0.3, LINE, { ...S, rot: [Math.PI / 2, 0, 0], at: [0, y, 0] }));
    const win = (th, y) => g.add(onRound(archWin(k, 3.6, 6, { deep: 2, frame: DARK, fmat: S, pane: LIT_C, lit: LIT }), R - 0.4, th, y - 3));
    wins.forEach(([wx, wy]) => { win(Math.asin(wx / R), wy); win(Math.asin(wx / R) + 1.7, wy - 4); win(Math.asin(wx / R) - 1.9, wy - 2); });
    if (o.patch) g.add(onRound(k.grp({ rot: [0, 0, -0.3] }, k.box(4.8, 4, 1, '#8a6ad0', { ...S, r: 0.5 })), R - 0.05, Math.asin(o.patch[0] / R), o.patch[1]));
    g.add(k.cyl(R + 2.2, R + 0.6, 1.6, ROOF, { ...RF, at: [0, h - 0.2, 0], seg: 20 }));
    g.add(surf(k, (u, v) => {
      const xl = qb(-R - 2.2, -0.1 * w, bend * 2, v), xr = qb(R + 2.2, 0.34 * w, bend * 2, v), y = qb(h + 0.5, h + rh * 0.4, h + rh, v), r = Math.max(0.03, (xr - xl) / 2), an = u * TAU;
      return [(xl + xr) / 2 + Math.sin(an) * r, y, Math.cos(an) * r];
    }, 18, 10, ROOF, { ...RF, wrap: true }));
    still.add(g);
    return g;
  };

  // the thundercloud it sits on
  const back = [[X(20), Y(110), -14, 13], [X(38), Y(103), -21, 15], [X(60), Y(100), -25, 14], [X(86), Y(99), -25, 15], [X(110), Y(102), -21, 15], [X(131), Y(109), -14, 13],
    [-42, 13, 0, 15], [0, 11, -2, 17], [42, 13, 0, 15], [X(13), Y(114), 4, 10.5], [X(137), Y(114), 4, 10.5]];
  const front = [[X(28), Y(114), 19, 13], [X(50), Y(111), 25, 12], [X(75), Y(112.5), 27, 13.5], [X(99), Y(111), 25, 12], [X(122), Y(114), 19, 13], [X(38), 9, 30, 8.4], [X(62), 8.6, 33, 8.4], [X(88), 8.6, 33, 8.4], [X(112), 9, 30, 8.4]];
  const RC = k.rng(9), lumpy = (list) => list.flatMap((p) => [p, [p[0] + (RC() - 0.5) * p[3] * 1.5, p[1] + (0.25 + RC() * 0.45) * p[3], p[2] + (RC() - 0.2) * p[3] * 0.7, p[3] * (0.42 + RC() * 0.2)], [p[0] + (RC() - 0.5) * p[3] * 1.7, p[1] - RC() * 0.3 * p[3], p[2] + (0.3 + RC() * 0.5) * p[3], p[3] * (0.4 + RC() * 0.2)]]);
  still.add(k.puffs(lumpy(back), '#3b2a66', { seg: 14, rough: 0.9 }), k.puffs(lumpy(front), '#4a3780', { seg: 14, rough: 0.9 }));

  // the walls and the keep
  still.add(k.box(98, 34, 38, STONE, { ...S, r: 1.6, at: [0, Y(84) - 17, 0] }));
  teeth(-48, 48, 14, Y(84), 16.4, 4.6); teeth(-48, 48, 14, Y(84), -16.4, 4.6); teeth(-13, 13, 4, Y(84), -45.6, 4.6, true); teeth(-13, 13, 4, Y(84), 45.6, 4.6, true);
  const KZ = 24; // the keep's front
  still.add(k.box(42, 58, 30, STONE, { ...S, r: 2, at: [0, Y(60) - 29, KZ - 15] }));
  still.add(k.box(38, 1, 26, LINE, { ...S, at: [0, Y(60) + 0.1, KZ - 15] }));
  teeth(-21, 21, 6, Y(60), KZ - 3.4, 6); teeth(-21, 21, 6, Y(60), KZ - 26.6, 6); teeth(KZ - 23, KZ - 7, 2, Y(60), -17.6, 6, true); teeth(KZ - 23, KZ - 7, 2, Y(60), 17.6, 6, true);

  // towers at the back, at the sides and at the front corners
  const tA = tower(75, 66, 19, 30, -0.05, 23, 2.4, [[0, 20]], -15, { down: 26, lean: -0.04 });
  tower(22, 106, 13, 34, -0.12, 19, -2.6, [[0.4, 24]], -5, { lean: 0.05 });
  tower(129, 106, 12, 28, 0.15, 17, 2.8, [[-0.2, 19]], -5, { lean: -0.06 });
  tower(43, 106, 15, 56, 0.07, 24, 3, [[0.2, 44], [-0.4, 28]], 17, { patch: [2.6, 14], lean: 0.04 });
  const tE = tower(108, 106, 15, 48, -0.09, 22, -3.2, [[0, 37], [0.4, 22]], 17, { lean: 0.03 });

  // the zigzag flag on the tallest roof
  const flag = k.grp({ at: [4.8, 53, 0] });
  flag.add(k.slab([[0.3, 8.6], [12.4, 7.4], [9.6, 4.6], [12.6, 1.6], [0.3, 1]], 0.6, '#a03fe0', { rough: 0.7, bevel: 0.2 }));
  [0.42, -0.42].forEach((z) => flag.add(k.tube([[2.4, 6.4, z], [4.8, 3.2, z], [6.2, 6, z], [8.8, 3, z]], 0.42, '#ffe14d', { rough: 0.5, seg: 9 })));
  k.bake(flag); flag.userData.live = true;
  tA.add(k.cyl(0.4, 0.5, 11, TRIM, { ...S, at: [4.8, 53 + 4, 0], seg: 8 }), flag);
  // a lightning rod on another
  const spark = k.ball(1.1, '#fff3a0', { glow: 3, glowColor: '#ffe14d', own: true, seg: 10, at: [-6.4, 70 + 8.4, 0] });
  spark.userData.live = true;
  tE.add(k.cyl(0.28, 0.4, 8, '#cfc4ee', { rough: 0.3, metal: 0.8, at: [-6.4, 70 + 3.6, 0], seg: 8 }), k.ball(0.75, '#cfc4ee', { rough: 0.3, metal: 0.8, at: [-6.4, 70 + 7.8, 0], seg: 10 }), spark);

  // jagged crystals at both ends
  still.add(k.cone(4.3, 27, '#59329e', { rough: 0.3, flat: true, seg: 5, at: [X(8.6), 32.5, 4], rot: [0, 0.3, 0.07] }), k.cone(2.6, 15, '#6a3fb4', { rough: 0.3, flat: true, seg: 5, at: [X(13.5), 27, 11], rot: [0.2, 0, -0.2] }));
  still.add(k.cone(3.7, 25, '#4b2a8a', { rough: 0.3, flat: true, seg: 5, at: [X(142.3), 31, 4], rot: [0, 0.5, -0.06] }), k.cone(2.4, 14, '#59329e', { rough: 0.3, flat: true, seg: 5, at: [X(137), 27, 11], rot: [0.2, 0, 0.22] }));

  // the keep's two round windows, cross eyebrows and wide glowing gate make a goofy face
  const eyes = [], brows = [];
  [-1, 1].forEach((q) => {
    still.add(k.torus(3.9, 0.7, DARK, { ...S, at: [q * 9.6, Y(73), KZ + 0.1] }));
    const e = k.grp({ at: [q * 9.6, Y(73), KZ + 0.2] }, k.cyl(3.7, 3.7, 0.8, LIT_C, { ...LIT, rot: [Math.PI / 2, 0, 0], seg: 20 }));
    e.userData.live = true; still.add(e); eyes.push(e);
    const b = k.box(11.4, 2.3, 1.8, DARK, { ...S, r: 0.8, at: [q * 10.4, Y(67.4), KZ + 0.9], rot: [0, 0, q * 0.27] });
    b.userData.live = true; b.userData.q = q; still.add(b); brows.push(b);
  });
  const fr = archPts(23.6, 27.8, 12), inn = archPts(20, 26, 12).reverse();
  still.add(k.slab([...fr, ...inn], 2.6, DARK, { ...S, bevel: 0.5, at: [0, Y(109), KZ + 0.6] }));
  still.add(k.slab(archPts(20.4, 26.2, 12), 0.8, '#ffb4ff', { rough: 0.4, glow: 1.6, glowColor: '#d44cf0', bevel: 0.1, at: [0, Y(109), KZ + 0.2] }));
  [[-6, 23.6], [0, 25.6], [6, 23.6]].forEach(([x, h]) => still.add(k.box(1.2, h, 1, DARK, { ...S, at: [x, Y(109) + h / 2, KZ + 1] })));
  still.add(k.box(20, 1.2, 1, DARK, { ...S, at: [0, Y(93), KZ + 1.05] }));
  root.add(k.lamp('#c64cff', 1, 90, { at: [0, Y(86), KZ + 22] }));

  // a crooked pipe puffing a little purple cloud
  const pipe = k.grp({ at: [X(91), Y(60) - 1, KZ - 11], rot: [0, 0, -0.25] }, k.cyl(1.8, 1.8, 11, STONE, { ...S, at: [0, 4.5, 0], seg: 12 }), k.cyl(2.6, 2.6, 2.4, TRIM, { ...S, at: [0, 10.2, 0], seg: 12 }));
  still.add(pipe);
  const smoke = [k.puffs([[0, 0, 0, 2.6], [3.2, 2, 0.4, 2.2], [1.8, 5.2, -0.4, 1.6]], '#b79bdc', { seg: 10 }), k.puffs([[0, 0, 0, 2.1], [2.2, 1.4, 0.6, 1.5]], '#b79bdc', { seg: 10 })];
  smoke.forEach((m) => { m.userData.live = true; m.castShadow = false; still.add(m); });

  // lightning inside the front of the cloud
  const bolts = [[X(30), Y(113), 1, 35.8], [X(118), Y(112), -1, 35.8]].map(([x, y, q, z]) => {
    const b = k.slab([[1.6, 0], [-2.4, 6.4], [0.6, 6.6], [-1.4, 13], [4.2, 4.8], [1.4, 4.6], [4, 0]].map(([px, py]) => [q * (px - 1), -py]), 1.2, '#ffe14d', { glow: 2.2, glowColor: '#ffd21f', own: true, bevel: 0.3, at: [x + 1, y, z], s: 1.15 });
    b.userData.live = true; still.add(b); return b;
  });
  k.bake(still);

  const update = (s) => {
    const t = s.t;
    flag.rotation.y = Math.sin(t * 2.6) * 0.45 - 0.15; flag.rotation.x = Math.sin(t * 4.1) * 0.06;
    const bl = (t * 0.31) % 1, sq = bl > 0.94 ? Math.abs(Math.cos(((bl - 0.94) / 0.06) * Math.PI)) : 1; // the "eyes" blink now and then
    eyes.forEach((e) => { e.scale.y = Math.max(0.12, sq); });
    brows.forEach((b) => { const q = b.userData.q; b.rotation.z = q * (0.27 + Math.sin(t * 1.4) * 0.07); b.position.y = Y(67.4) + Math.sin(t * 1.4 + 0.6) * 0.5; });
    smoke.forEach((m, i) => {
      const p = (t * 0.3 + i * 0.5) % 1, g = Math.sin(Math.min(1, p * 1.6) * Math.PI / 2) * (p > 0.75 ? (1 - p) / 0.25 : 1);
      m.position.set(X(94.2) + p * 5 + Math.sin(t * 1.1 + i * 2) * 0.5, Y(49.4) + p * 9, KZ - 11); m.scale.setScalar(0.2 + 0.8 * g);
    });
    bolts.forEach((b, i) => { const f = Math.max(0, Math.sin(t * 2.3 + i * 2.4)) ** 6; b.material.emissiveIntensity = 0.7 + f * 3.4 + Math.sin(t * 31 + i) * 0.15; b.scale.setScalar(1.15 * (1 + f * 0.12)); });
    const f2 = Math.max(0, Math.sin(t * 1.7 + 1)) ** 10; spark.material.emissiveIntensity = 1 + f2 * 5; spark.scale.setScalar(0.55 + f2 * 1.1 + Math.sin(t * 23) * 0.06);
  };
  return { root, update, dispose: tidy(root, [spark.material, ...bolts.map((b) => b.material)]) };
}

// ---------------------------------------------------------------- the golden tree (30 x 44)

function goldtree(k) {
  const X = (x) => x - 15, Y = (y) => 44 - y;
  const LEAF = { rough: 0.5, metal: 0.22 };
  const root = k.grp(), still = k.grp();
  root.add(still);
  still.add(k.lathe([[0, 0.3], [4.2, 0.3], [3.6, 1.2], [2.6, 3.2], [2, 6], [1.75, 10], [1.55, 16], [1.45, 23]], CW, { rough: 0.75, seg: 14 }));
  [[0.4, 15.4, 0, -5.4, 22.8, 0], [0.6, 16, 0, 6.2, 23.2, 0], [0, 15, 0.4, 0.6, 22.6, 5], [0, 16.4, -0.4, -0.4, 23, -5]].forEach(([x0, y0, z0, x1, y1, z1]) => still.add(k.tube([[x0, y0, z0], [(x0 + x1) / 2, (y0 + y1) / 2 - 0.5, (z0 + z1) / 2], [x1, y1, z1]], 1.05, CW, { rough: 0.75, seg: 6 })));
  [[1.5, 13.4, 0.9], [-1.2, 8.8, 1.4], [0.4, 5.2, 2]].forEach(([x, y, z]) => still.add(k.ball(0.55, '#b9b5cc', { at: [x, y, z], s: [1.5, 0.6, 0.5], seg: 8 })));
  k.bake(still);
  // the crown: one big golden lump and a smaller one on each side, each swaying a little by itself
  const PIV = 22, crown = k.grp({ at: [0, PIV, 0] }), mid = k.grp();
  const lump = (list, col, o) => k.puffs(list.map(([x, y, z, r]) => [x, y - PIV, z, r]), col, { seg: 14, ...LEAF, ...o });
  mid.add(lump([[X(15), Y(13.2), 0, 9.4], [X(15), Y(19.6), 0, 6], [0.6, 30, 6, 6], [-0.6, 30.6, -6, 6.2], [0, 36.6, 0, 4.8]], GOLD));
  mid.add(lump([[X(15.4), Y(7.4) - 1.6, 4, 3.3], [X(13.6), Y(12.6), 8.6, 3.5], [X(11.4), Y(9), 5.4, 3.4]], '#ffe07a'));
  const R = k.rng(31), light = [], dark = [];
  for (let i = 0; i < 22; i++) {
    const an = R() * TAU, up = R() * 1.9 - 0.6, d = Math.cos(up) * 9.7, x = Math.cos(an) * d, y = 30.8 + Math.sin(up) * 9.3, z = Math.sin(an) * d * 0.95;
    (x - (y - 30.8) > 2 ? dark : light).push(k.ball(1.2, x - (y - 30.8) > 2 ? '#c98a18' : '#fff0a8', { ...LEAF, at: [x, y - PIV, z], s: [1, 0.55, 1], rot: [R() * 3, R() * 3, R() * 3], seg: 8 }));
  }
  mid.add(...light, ...dark);
  k.bake(mid);
  const left = lump([[X(7.8), Y(16.6), 0.6, 5.6], [X(10.2), Y(8.6), -0.6, 5.4], [X(6), Y(13), 2.6, 2.8]], GOLD);
  const right = lump([[X(22.2), Y(16.6), -0.6, 5.6], [X(19.6), Y(8.2), 0.8, 5.6], [X(24.4), Y(12.6), 2.4, 2.6]], GOLD);
  crown.add(mid, left, right); root.add(crown);
  // a leaf or two drifting down
  const leaves = [0, 1].map(() => { const l = k.ball(1.1, GOLD_L, { ...LEAF, s: [1, 0.3, 0.7], seg: 8 }); l.castShadow = false; root.add(l); return l; });
  const update = (s) => {
    const t = s.t;
    crown.rotation.z = Math.sin(t * 0.9) * 0.03 + Math.sin(t * 2.3) * 0.008; crown.rotation.x = Math.sin(t * 0.7 + 1) * 0.022;
    left.rotation.z = Math.sin(t * 1.3 + 0.6) * 0.035; left.position.y = Math.sin(t * 1.7) * 0.22;
    right.rotation.z = Math.sin(t * 1.2 + 2.4) * 0.035; right.position.y = Math.sin(t * 1.5 + 1.2) * 0.22;
    leaves.forEach((l, i) => {
      const p = (t * 0.16 + i * 0.53) % 1, x0 = i ? 9.5 : -8.5;
      l.position.set(x0 + Math.sin(p * 9 + i) * 2.2, 25 - p * 23.5, 5 + i * 2 + Math.cos(p * 7) * 1.5);
      l.rotation.set(p * 9, p * 5, Math.sin(p * 11) * 1.2); l.scale.set(1, 0.3, 0.7).multiplyScalar(Math.min(1, p * 8, (1 - p) * 8));
    });
  };
  return { root, update };
}

// ---------------------------------------------------------------- the street lamp (12 x 30)

function cloudlamp(k) {
  const Y = (y) => 30 - y;
  const root = k.grp(), still = k.grp();
  root.add(still);
  still.add(k.lathe([[0, 0.3], [2.9, 0.3], [3, 1], [2.9, 2.4], [2.2, 3.1], [1.1, 3.5], [0.8, 4.4]], GOLD, { ...GM, seg: 16 }));
  still.add(k.cyl(0.8, 0.8, 16.6, GOLD, { ...GM, at: [0, 11.8, 0], seg: 10 }));
  [[Y(26.2), 1.9, 1.1], [Y(17.6), 1.3, 0.8], [Y(10.6), 1.7, 1]].forEach(([y, rx, ry]) => still.add(k.ball(1, GOLD_L, { ...GM, at: [0, y, 0], s: [rx, ry, rx], seg: 12 })));
  // the light: a glowing ball in a little golden sun
  const cy = Y(6), dirs = [];
  for (let i = 0; i < 8; i++) { const an = (i / 8) * TAU; dirs.push([Math.cos(an), Math.sin(an), 0]); }
  const up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
  dirs.forEach(([x, y, z]) => {
    const c = k.cone(1.25, 2.6, GOLD, { ...GM, seg: 8, at: [x * 3.5, cy + y * 3.5, z * 3.5] });
    c.quaternion.setFromUnitVectors(up, v.set(x, y, z).normalize()); still.add(c);
  });
  k.bake(still);
  const bulb = k.ball(2.9, '#fff0a0', { rough: 0.3, glow: 1.7, glowColor: '#ffc61a', own: true, at: [0, cy, 0], seg: 18 });
  const lamp = k.lamp('#ffe2a0', 0.7, 60, { at: [0, cy, 0] });
  root.add(bulb, lamp);
  const update = (s) => {
    const p = 1 + Math.sin(s.t * 2.6) * 0.07 + Math.sin(s.t * 7.3) * 0.025;
    bulb.material.emissiveIntensity = 1.7 * p; lamp.userData.lamp.strength = 0.7 * p;
  };
  return { root, update, dispose: tidy(root, [bulb.material]) };
}

// ---------------------------------------------------------------- the village fountain (40 x 30)

const RAINBOW = ['#ff7a8a', '#ffb05a', '#ffe36a', '#8fe08a', '#6fc8ff', '#b79bff'];
function fountain(k) {
  const Y = (y) => 30 - y, WY = 8.3; // (WY: the level of the water)
  const root = k.grp(), still = k.grp();
  root.add(still);
  // the golden bowl on its foot, the stem and the cup at the top
  still.add(k.lathe([[0, 0.4], [7.4, 0.4], [7.5, 1], [7.4, 2.9], [6.4, 3.5], [8.8, 3.9], [13, 5.2], [15.4, 7], [16.2, 8.7], [16, 9.3], [15.3, 9.4], [14.8, 8.8], [13, 6.6], [9, 5], [0, 4.6]], GOLD, { ...GM, seg: 32 }));
  for (let i = 0; i < 10; i++) { const an = ((i + 0.5) / 10) * TAU; still.add(k.ball(1, GOLD_L, { ...GM, at: [Math.sin(an) * 13.2, 5.5, Math.cos(an) * 13.2], s: [1, 1, 1], seg: 8 })); }
  still.add(k.cyl(1.4, 1.5, 13, GOLD, { ...GM, at: [0, 11, 0], seg: 12 }), k.ball(1, GOLD_L, { ...GM, at: [0, Y(16.4), 0], s: [2.2, 1, 2.2], seg: 12 }));
  still.add(k.lathe([[0, 16.8], [1.5, 16.8], [3.2, 17.5], [4.8, 18.5], [5.2, 19.5], [4.9, 19.9], [4.4, 19.6], [3.6, 18.9], [0, 18.7]], GOLD, { ...GM, seg: 20 }));
  k.bake(still);
  // the water: a pool with the colours of the rainbow in it, rings that spread, and the water in the cup
  const pool = k.decal(29.6, 29.6, (c, w) => {
    const g = c.createLinearGradient(0, 0, w, 0); RAINBOW.forEach((col, i) => g.addColorStop(i / 5, k.lighten(col, 0.5)));
    c.fillStyle = g; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 0.1, 0, TAU); c.fill();
    const h = c.createRadialGradient(w / 2, w / 2, 1, w / 2, w / 2, w / 2); h.addColorStop(0, 'rgba(255,255,255,0.75)'); h.addColorStop(0.6, 'rgba(255,255,255,0.1)'); h.addColorStop(1, 'rgba(255,255,255,0.3)'); c.fillStyle = h; c.fill();
  }, { at: [0, WY, 0], rot: [-Math.PI / 2, 0, 0], rough: 0.12, px: 6 });
  pool.material.opacity = 0.82; pool.receiveShadow = true;
  const cup = k.cyl(4.2, 4.2, 0.3, '#b7e4ff', { rough: 0.1, opacity: 0.75, at: [0, 19.4, 0], seg: 18 });
  const rings = [0, 1, 2].map(() => k.torus(1, 0.035, '#ffffff', { rough: 0.2, opacity: 0.7, own: true, rot: [Math.PI / 2, 0, 0], at: [0, WY + 0.12, 0], shadow: false }));
  root.add(pool, cup, ...rings);
  // the jet in the middle, and the rainbow water arching out of it all round
  const jet = k.grp({ at: [0, 19.3, 0] }, k.cyl(0.55, 1.05, 2.6, '#eaf8ff', { rough: 0.1, opacity: 0.7, at: [0, 1.3, 0], seg: 10 }), k.ball(1.25, '#ffffff', { rough: 0.1, opacity: 0.8, at: [0, 2.6, 0], seg: 12 }));
  const arcs = k.grp({ at: [0, 0, 0] });
  const arc = (j, t) => [qb(0.5, (5.4 + j * 1.5) * 0.95, 5.4 + j * 1.5, t), qb(Y(8.6), Y(1.4 + j * 0.9), WY + 0.2, t)];
  RAINBOW.forEach((col, j) => {
    const gs = [0, 1].map((n) => {
      const an = ((j + n * 6) / 12) * TAU + (n ? 0.26 : 0), pts = [];
      for (let i = 0; i <= 8; i++) { const [r, y] = arc(j, i / 8); pts.push(new THREE.Vector3(Math.sin(an) * r, y, Math.cos(an) * r)); }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.62, 6);
    });
    const g = mergeGeometries(gs); gs.forEach((q) => q.dispose());
    arcs.add(gmesh(k, g, col, { rough: 0.15, opacity: 0.58, glow: 0.35 }));
  });
  const drops = RAINBOW.map((col, j) => { const d = k.ball(0.8, k.lighten(col, 0.55), { rough: 0.1, opacity: 0.9, seg: 8 }); arcs.add(d); return d; });
  root.add(jet, arcs);
  let pulse = 1;
  const update = (s, dt) => {
    const t = s.t;
    pulse = k.ease(pulse, s.frame ? 1.16 : 0.9, 9, dt);
    arcs.rotation.y = t * 0.45; arcs.scale.set(0.96 + (pulse - 1) * 0.5, 1, 0.96 + (pulse - 1) * 0.5);
    jet.scale.set(1.05 - (pulse - 1) * 0.6, pulse + Math.sin(t * 11) * 0.04, 1.05 - (pulse - 1) * 0.6);
    drops.forEach((d, j) => { const p = (t * 0.9 + j * 0.37) % 1, an = (j / 12) * TAU, [r, y] = arc(j, p); d.position.set(Math.sin(an) * r, y, Math.cos(an) * r); d.scale.setScalar(0.6 + 0.5 * Math.sin(p * Math.PI)); });
    rings.forEach((m, i) => { const p = (t * 0.45 + i / 3) % 1; m.scale.setScalar(3 + p * 11); m.material.opacity = 0.75 * (1 - p) * Math.min(1, p * 6); });
  };
  return { root, update, dispose: tidy(root, rings.map((m) => m.material)) };
}

// ---------------------------------------------------------------- the fence at the edge of the cloud (32 x 16)

function edgefence(k) {
  const Y = (y) => 16 - y, root = k.grp();
  [[Y(13.5), 0.95], [Y(5.5), 1.15]].forEach(([y, r]) => root.add(k.cyl(r, r, 32, GOLD, { ...GM, rot: [0, 0, Math.PI / 2], at: [0, y, 0], seg: 10 })));
  root.add(k.torus(2.7, 0.6, GOLD, { ...GM, at: [0, Y(9.4), 0] }));
  root.add(k.torus(2.7, 0.6, GOLD, { ...GM, arc: Math.PI, rot: [0, 0, Math.PI / 2], at: [16, Y(9.4), 0] }), k.torus(2.7, 0.6, GOLD, { ...GM, arc: Math.PI, rot: [0, 0, -Math.PI / 2], at: [-16, Y(9.4), 0] }));
  [-8, 8].forEach((x) => {
    root.add(k.cyl(1.6, 1.75, 13, GOLD, { ...GM, at: [x, 6.5, 0], seg: 14 }), k.cyl(2.3, 2.3, 1.5, GOLD_L, { ...GM, at: [x, Y(4.2), 0], seg: 14 }), k.ball(1.75, GOLD_L, { ...GM, at: [x, Y(2.4), 0], seg: 14 }));
    root.add(k.cyl(2.4, 2.6, 1.2, GOLD, { ...GM, at: [x, 0.6, 0], seg: 14 }));
  });
  k.bake(root);
  return { root };
}

// ---------------------------------------------------------------- the stand of the Sun Stone (30 x 30)

function suntable(k, a) {
  const Y = (y) => 30 - y, SY = Y(9.6); // (SY: where the middle of the stone is)
  const root = k.grp(), still = k.grp();
  root.add(still);
  still.add(k.lathe([[0, 0.4], [9, 0.4], [9.4, 0.9], [9.4, 3.3], [8.9, 3.9], [7, 4], [6.6, 4.4], [6.6, 6.2], [6.1, 6.8], [3.9, 6.9], [2.9, 8], [2.2, 9.8], [2.3, 11.4], [3, 12.6], [5.4, 13], [7.8, 13.5], [8.4, 14.2], [8.1, 14.8], [7.2, 14.6], [6.4, 14.1], [0, 13.9]], GOLD, { ...GM, seg: 28 }));
  still.add(k.cyl(6.5, 6.5, 0.3, k.darken(GOLD, 0.3), { ...GM, at: [0, 14.05, 0], seg: 24 }));
  for (let i = 0; i < 8; i++) { const an = (i / 8) * TAU; still.add(k.slab(starPts(1.5, 0.8, 8), 0.5, GOLD_D, { ...GM, bevel: 0.15, at: [Math.sin(an) * 9.4, 2.1, Math.cos(an) * 9.4], rot: [0, an, 0] })); }
  // the little claws that hold the stone
  for (let i = 0; i < 4; i++) { const an = (i / 4) * TAU + Math.PI / 2; still.add(k.cap(0.75, 2.6, GOLD_L, { ...GM, at: [Math.cos(an) * 4.9, 15.4, Math.sin(an) * 4.9], rot: [Math.sin(an) * 0.22, 0, -Math.cos(an) * 0.22] })); }
  k.bake(still);
  // the Sun Stone itself, its rays, the ring of light when it comes home, and its lamp
  const stone = k.grp({ at: [0, SY, 0] });
  const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(4.9, 1), k.mat('#ffc62a', { rough: 0.25, glow: 1.0, glowColor: '#ffc400', flat: true, own: true }));
  const core = k.ball(3.4, '#fffbe0', { glow: 3, glowColor: '#fff2b0', own: true, seg: 12 });
  const mkRays = (n, r0, r1, r2) => {
    const g = k.grp(), M = k.mat('#fff3b0', { glow: 2.6, glowColor: '#ffe27a', own: true });
    for (let i = 0; i < n; i++) { const an = (i / n) * TAU, len = (i % 2 ? r1 : r2) - r0; g.add(k.cone(0.55, len, '#fff3b0', { mat: M, seg: 6, at: [Math.cos(an) * (r0 + len / 2), Math.sin(an) * (r0 + len / 2), 0], rot: [0, 0, an - Math.PI / 2] })); }
    k.bake(g); g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    return g;
  };
  const rays = mkRays(12, 5.5, 7.2, 8.4), rays2 = mkRays(8, 5.5, 6.6, 7.6);
  rays2.rotation.x = Math.PI / 2;
  stone.add(gem, rays, rays2);
  const ring = k.torus(1, 0.05, '#ffe9a0', { glow: 3, glowColor: '#ffcf4a', opacity: 0.9, own: true, shadow: false, at: [0, SY, 0] });
  const lamp = k.lamp('#ffd76a', 0, 100, { at: [0, SY, 2] });
  root.add(stone, ring, lamp);
  gem.add(core); core.scale.setScalar(0.01); // (the bright heart only shows in the flash)
  let on = (a.frame | 0) === 1, T = on ? 99 : -1, spin = 0;
  const show = (dt, t) => {
    stone.visible = on; ring.visible = on && T < 1.1;
    if (!on) { lamp.userData.lamp.strength = 0; ring.scale.setScalar(1); stone.scale.setScalar(1); return; }
    T += dt;
    const pop = Math.exp(-T * 2.2), grow = T < 99 ? 1 - Math.exp(-T * 9) * Math.cos(T * 13) : 1; // it springs out, a little too big, and settles
    const beat = 1 + Math.sin(t * 3.1) * 0.05;
    stone.scale.setScalar(grow * (1 + pop * 0.35)); stone.position.y = SY + Math.sin(t * 1.6) * 0.45 + pop * 1.2;
    spin += dt * (0.5 + pop * 9);
    gem.rotation.y = spin * 0.8; rays.rotation.z = spin; rays2.rotation.z = -spin * 1.3;
    rays.scale.setScalar(beat * (1 + pop * 0.9)); rays2.scale.setScalar((2 - beat) * (1 + pop * 0.9));
    gem.material.emissiveIntensity = 1.0 * beat + pop * 3; core.scale.setScalar(0.01 + pop * 1.25);
    lamp.userData.lamp.strength = 1.2 * beat + pop * 1.6;
    if (ring.visible) { const p = T / 1.1; ring.scale.setScalar(3 + p * 22); ring.material.opacity = 0.9 * (1 - p); }
  };
  show(0, 0);
  const update = (s, dt) => {
    const now = (s.frame | 0) === 1;
    if (now !== on) { on = now; T = 0; spin = 0; }
    show(dt, s.t);
  };
  return { root, update, dispose: tidy(root, [gem.material, core.material, ring.material, rays.children[0].material, rays2.children[0].material]) };
}

// ---------------------------------------------------------------- the signpost (22 x 24)

function signpost(k) {
  const X = (x) => x - 11, Y = (y) => 24 - y, root = k.grp();
  root.add(k.box(2.4, 13.6, 2.6, '#8a623a', { rough: 0.8, r: 0.5, at: [0, 6.8, -1] }));
  root.add(k.box(19.4, 11.4, 2.6, '#cf9040', { rough: 0.75, r: 1.3, at: [0, Y(7), 1] }));
  root.add(k.box(17.4, 0.5, 0.2, '#e8b565', { rough: 0.75, at: [0, Y(2.5), 2.28] }));
  [[4, 4.6, 18], [4, 7.1, 14.6], [4, 9.6, 16.6]].forEach(([x, y, x2]) => root.add(k.box(x2 - x, 0.9, 0.3, '#5a3a12', { rough: 0.8, r: 0.15, at: [X((x + x2) / 2), Y(y), 2.3] })));
  [[3, 3], [19, 3], [3, 11], [19, 11]].forEach(([x, y]) => root.add(k.ball(0.5, '#6a4418', { rough: 0.5, metal: 0.4, at: [X(x), Y(y), 2.3], seg: 8 })));
  k.bake(root);
  return { root };
}

// ---------------------------------------------------------------- the checkpoint flag (18 x 28)

/** A piece of cloth painted like the picture, hanging from its top left corner; wave(t, amp, speed, len) makes it blow. */
function cloth(k, w, h, draw, nx, ny) {
  const q = k.decal(w, h, draw, { px: 16, rough: 0.8 });
  q.geometry.dispose(); q.geometry = new THREE.PlaneGeometry(w, h, nx, ny); q.geometry.translate(w / 2, -h / 2, 0);
  q.castShadow = true;
  const p = q.geometry.attributes.position, base = p.array.slice();
  q.userData.wave = (t, amp, speed, len) => {
    for (let i = 0; i < p.count; i++) { const u = base[i * 3] / w; p.setZ(i, Math.sin(u * len - t * speed + base[i * 3 + 1] * 0.18) * amp * (0.15 + u) * Math.min(1, u * 5)); }
    p.needsUpdate = true; q.geometry.computeVertexNormals();
  };
  return q;
}
function flag(k, a) {
  const X = (x) => x - 9, Y = (y) => 28 - y, root = k.grp(), still = k.grp();
  root.add(still);
  still.add(k.cyl(0.95, 0.95, 24.6, '#c8ccd6', { rough: 0.35, metal: 0.7, at: [X(3), 12.7, 0], seg: 12 }));
  still.add(k.cyl(1.9, 2.3, 1, '#9aa0b2', { rough: 0.4, metal: 0.6, at: [X(3), 0.5, 0], seg: 14 }));
  k.bake(still);
  const knob = k.ball(1.45, '#ffd23f', { rough: 0.3, metal: 0.5, own: true, at: [X(3), Y(1.8), 0], seg: 14 });
  knob.material.emissive.set('#ffb41f');
  // reached: the team's blue flag flies at the top
  const blue = cloth(k, 13.6, 9.6, (c) => {
    c.translate(-3.8, -2.4);
    c.beginPath(); c.moveTo(3.9, 3.2); c.bezierCurveTo(8, 1.6, 11.5, 5.4, 17.2, 4.6); c.bezierCurveTo(13, 8.6, 9, 8.2, 3.9, 11.6); c.closePath();
    const g = c.createLinearGradient(4, 0, 17, 3); g.addColorStop(0, '#2a52cc'); g.addColorStop(0.3, '#5f8cff'); g.addColorStop(0.6, '#2f5fe0'); g.addColorStop(1, '#2444b4'); c.fillStyle = g; c.fill();
    c.lineCap = 'round'; c.lineJoin = 'round';
    const line = (pts, col, w) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
    line([[6.6, 6.5], [7.9, 8.0], [11.4, 4.9]], '#141c50', 1.6); line([[7.9, 8.0], [11.4, 4.9]], '#ffffff', 0.85); line([[6.6, 6.5], [7.9, 8.0]], '#ffd23f', 0.85);
  }, 12, 4);
  // not reached yet: a small grey flag hangs low
  const grey = cloth(k, 7, 9.2, (c) => {
    c.translate(-3.8, -14.9);
    c.beginPath(); c.moveTo(3.9, 15.4); c.bezierCurveTo(8.2, 15.2, 10.8, 17.6, 10.4, 22); c.bezierCurveTo(8.6, 20.6, 6.4, 22.4, 3.9, 23.6); c.closePath();
    const g = c.createLinearGradient(4, 0, 11, 0); g.addColorStop(0, '#7a7f8e'); g.addColorStop(0.4, '#a8adba'); g.addColorStop(1, '#6a6f7e'); c.fillStyle = g; c.fill();
  }, 6, 4);
  const px = X(3.8), top = Y(2.4), low = Y(14.9);
  blue.position.set(px, top, 0); grey.position.set(px, low, 0);
  root.add(knob, blue, grey);
  let r = (a.frame | 0) === 1 ? 1 : 0, pop = 0, was = r > 0.5;
  const update = (s, dt) => {
    const on = (s.frame | 0) === 1, t = s.t;
    if (on && !was) pop = 1;
    was = on; pop = Math.max(0, pop - dt * 1.4);
    r = k.ease(r, on ? 1 : 0, 7, dt);
    const out = on ? 1 + Math.sin(Math.min(1, r) * Math.PI) * 0.18 : 1; // it unrolls with a little snap
    blue.visible = r > 0.02; grey.visible = r < 0.98;
    blue.scale.set(Math.max(0.02, r * out), 0.5 + 0.5 * r, 1); blue.position.y = low + (top - low) * r;
    grey.scale.set(1 - r * 0.9, 1 - r * 0.9, 1); grey.position.y = low + (top - low) * r * 0.6;
    if (blue.visible) blue.userData.wave(t, 1.25 + pop * 1.2, 6.5, 5.2);
    if (grey.visible) grey.userData.wave(t, 0.35, 1.8, 2.6);
    knob.material.emissiveIntensity = r * (0.45 + Math.sin(t * 3) * 0.12) + pop * 2.4; knob.scale.setScalar(1 + pop * 0.45);
  };
  update({ frame: a.frame | 0, t: 0 }, 0);
  return { root, update, dispose: tidy(root, [knob.material]) };
}

// ---------------------------------------------------------------- the wooden crate (16 x 16, and 16 deep)

function crate(k, a) {
  const C = '#c08436', S = '#8a5318', B2 = '#cc9040';
  const root = k.grp({ at: [0, 8, 0] });
  const MC = k.mat(C, { rough: 0.8, own: true }), MS = k.mat(S, { rough: 0.85, own: true }), MB = k.mat(B2, { rough: 0.8, own: true });
  const mats = [MC, MS, MB];
  // (a box with softened edges, made of few triangles: there can be many crates on the screen)
  const rb = (w, h, d, r, m, at, rz = 0) => { const q = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 1, r), m); q.castShadow = q.receiveShadow = true; q.position.set(at[0], at[1], at[2]); q.rotation.z = rz; return q; };
  root.add(k.box(14.4, 14.4, 14.4, S, { mat: MS }));
  // the twelve beams of its frame
  const e = 8 - 1.3;
  [-1, 1].forEach((p) => [-1, 1].forEach((q) => {
    root.add(rb(16, 2.6, 2.6, 0.6, MC, [0, p * e, q * e]), rb(2.6, 16, 2.6, 0.6, MC, [p * e, 0, q * e]), rb(2.6, 2.6, 16, 0.6, MC, [p * e, q * e, 0]));
  }));
  // on each side: the lines between its planks and two crossed boards; on top: planks
  const face = (ry, rx, cross) => {
    const g = k.grp({ rot: [rx, ry, 0] });
    [-1.8, 1.8].forEach((x) => g.add(k.box(0.4, 11.2, 0.3, '#5a3410', { rough: 0.9, at: [x, 0, 7.2] })));
    if (cross) g.add(rb(15.6, 1.8, 0.9, 0.3, MC, [0, 0, 7.25], Math.PI / 4), rb(15.6, 1.8, 0.9, 0.3, MB, [0, 0, 7.5], -Math.PI / 4));
    [-1, 1].forEach((p) => [-1, 1].forEach((q) => g.add(k.ball(0.45, '#6a4418', { rough: 0.5, metal: 0.4, at: [p * 6.6, q * 6.6, 7.7], seg: 6 }))));
    root.add(g);
  };
  [0, 1, 2, 3].forEach((i) => face((i * Math.PI) / 2, 0, true));
  face(0, -Math.PI / 2, false);
  k.bake(root);
  mats.forEach((m) => m.emissive.set('#ff9a00'));
  let heat = a.tint != null ? 1 : 0;
  const glow = (t) => { const v = heat * (0.5 + Math.sin(t * 17) * 0.12 + Math.sin(t * 7.3) * 0.08); mats.forEach((m) => { m.emissiveIntensity = v; }); };
  glow(0);
  const update = (s, dt) => {
    const want = s.tint != null ? 1 : 0;
    if (heat === want && !want) return;
    heat = k.ease(heat, want, 10, dt); if (Math.abs(heat - want) < 0.01) heat = want;
    glow(s.t);
  };
  return { root, update, dispose: tidy(root, mats) };
}

export const MODELS = {
  stormfort: { z: 0, make: stormfort },
  goldtree: { make: goldtree },
  cloudlamp: { make: cloudlamp },
  fountain: { z: (obj, flat) => (flat ? 0 : -24), make: fountain },
  edgefence: { make: edgefence },
  suntable: { make: suntable },
  signpost: { make: signpost },
  flag: { make: flag },
  crate: { z: 0, make: crate },
  palace: { z: (obj, flat) => (flat ? 0 : -58), make: palace },

  cloudhouse: { z: (obj, flat) => (flat ? 0 : -22), make: cloudhouse },
};
