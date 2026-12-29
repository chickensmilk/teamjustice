// The people of "Above the Clouds" as 3D toys: Queen Cirra and the cloud folk of Cloudhaven, Lord Mayhem,
// his grumbles and zapbats, and his throne. Each is a translation of its drawing in src/sky/art_people.js
// (same shapes, same colours). People and creatures are built FACING +z; the stage turns them round.
// Their faces turn a little towards the player by themselves (faceTurn), as the drawings show them three-quarters on.
import { THREE, TAU, clamp, lerp, ease, rng, mat, grp, box, ball, cyl, cone, cap, torus, tube, lathe, slab, puffs, decal, lamp, bake } from './kit.js';

const CW = '#fdfaf3', CREAM = '#fff1cf', GOLD = '#f5b82e', GOLD_L = '#ffdd77', GOLD_D = '#c4841a', ROSE = '#ff8fa6', INK = '#2a2a4a';
const SKIN = '#e6b074', PB = '#241238', TUNIC = '#33205a', PUR = '#6a34c8', VIO = '#a03fe0', MAG = '#e62ad9', LILAC = '#e6bcff', HAIR = '#2b1650';
const ZAP = '#ffe14d';
const CLOUD = { rough: 0.88 }, TOY = { rough: 0.5 }, METAL = { rough: 0.32, metal: 0.6 }, GLOSS = { rough: 0.25 };

// ---------------------------------------------------------------- small helpers
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), VA = new THREE.Vector3();
/** A material that belongs to one model only, so that update() may change its glow or colour. */
function own(color, o = {}) { const m = mat(color, { ...o, own: true }); m.userData.own = true; return m; }
/** A straight rod from one point to another (staffs, zigzags of lightning). */
function rod(p0, p1, r, color, o = {}) {
  const a = new THREE.Vector3(p0[0], p0[1], p0[2] || 0), b = new THREE.Vector3(p1[0], p1[1], p1[2] || 0), len = a.distanceTo(b);
  const m = cyl(o.r1 ?? r, r, len, color, { seg: 6, ...o });
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, b.sub(a).normalize());
  return m;
}
/** A jagged line of rods through points (a crackle of lightning). */
const zigzag = (pts, r, color, o = {}) => pts.slice(1).map((p, i) => rod(pts[i], p, r, color, o));
function starPts(n, ro, ri, rot = Math.PI / 2) {
  const p = [];
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, a = rot + (i * Math.PI) / n; p.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return p;
}
/** A star with n points, `depth` thick, facing +z. */
const star = (n, ro, ri, depth, color, o = {}) => slab(starPts(n, ro, ri, o.turn ?? Math.PI / 2), depth, color, { bevel: Math.min(0.22, depth / 3), ...o });
/** A sparkle with points up, down and all round, so that it is a star from every side. */
function sparkle(r, m, flat = 0.8) {
  const g = grp(), o = { mat: m, seg: 4, shadow: false };
  for (const [rx, rz, len] of [[0, 0, r], [Math.PI, 0, r], [0, Math.PI / 2, r * flat], [0, -Math.PI / 2, r * flat], [Math.PI / 2, 0, r * flat], [-Math.PI / 2, 0, r * flat]]) g.add(grp({ rot: [rx, 0, rz] }, cone(r * 0.36, len, ZAP, { ...o, at: [0, len / 2, 0] })));
  return bake(g);
}
/** The little golden sun the cloud people wear: a ring of rays and a round middle. */
function sunBadge(r, o = {}, n = 8) {
  return grp(o, star(n, r, r * 0.6, r * 0.34, GOLD, METAL), ball(r * 0.56, GOLD_L, { rough: 0.3, metal: 0.3, s: [1, 1, 0.55], at: [0, 0, r * 0.1] }));
}
/** A flat outline drawn with lines and curves (fn gets a THREE.Shape), made `depth` thick, facing +z. */
function cut(fn, depth, color, o = {}) {
  const sh = new THREE.Shape(); fn(sh);
  const b = o.bevel ?? 0.12, g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.02, depth - b * 2), bevelEnabled: b > 0.01, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, 0, -(depth - b * 2) / 2);
  const m = new THREE.Mesh(g, mat(color, o)); m.castShadow = o.shadow !== false; m.receiveShadow = true;
  if (o.at) m.position.set(o.at[0], o.at[1], o.at[2] || 0);
  if (o.rot) m.rotation.set(o.rot[0] || 0, o.rot[1] || 0, o.rot[2] || 0);
  return m;
}
/** A white eye with a pupil, facing +z. Returns the group (scale its y to blink) with .look, the pupil. */
function eyeball(r, o = {}) {
  const look = grp({ at: [(o.lx ?? 0.3) * r * 0.42, (o.ly ?? -0.1) * r * 0.42, r * 0.4] },
    ball(r * 0.58, o.iris || '#1b1b33', { ...GLOSS, s: [1, 1, 0.5], seg: 14 }),
    ball(r * 0.2, '#ffffff', { rough: 0.2, glow: 0.5, s: [1, 1, 0.5], at: [-r * 0.2, r * 0.24, r * 0.24], seg: 8, shadow: false }));
  const g = grp(o, ball(r, '#ffffff', { rough: 0.3, s: [1, 1.15, 0.5], seg: 16 }), look);
  g.userData.look = look;
  return g;
}
/** Eyes that blink now and then: returns blink(dt, shut). */
function blinker(eyes, low = 0.12) {
  let next = 1.2 + Math.random() * 3;
  return (dt, shut = false) => {
    next -= dt;
    const sh = shut || next < 0.12;
    if (next <= 0) next = 2.2 + Math.random() * 3.5;
    for (const e of eyes) e.scale.y = ease(e.scale.y, sh ? low : 1, 30, dt);
  };
}
/** Lets a creature be shown in a colour (frozen blue...), as its picture is tinted. Returns set(tint or null). */
function tinter(root) {
  let list = null, last = null;
  const T = new THREE.Color();
  return (tint) => {
    tint = tint ?? null;
    if (tint === last) return;
    last = tint;
    if (!list) { // the first time only: give the model materials of its own
      list = [];
      const seen = new Map();
      root.traverse((o) => {
        if (!o.isMesh) return;
        let m = o.material;
        if (!m.userData.own && !m.map) { let c = seen.get(m); if (!c) { c = m.clone(); seen.set(m, c); } o.material = m = c; }
        if (!list.includes(m)) { m.userData.c0 = m.color.clone(); m.userData.e0 = m.emissive.clone(); list.push(m); }
      });
    }
    T.set(tint === null ? 0xffffff : tint);
    for (const m of list) {
      m.color.copy(m.userData.c0).multiply(T); m.emissive.copy(m.userData.e0).multiply(T);
      if (tint !== null) m.color.lerp(T, 0.3);
    }
  };
}

/** Point a limb that was built hanging down (along -y) towards a direction. */
function aim(g, x, y, z) { g.quaternion.setFromUnitVectors(DOWN, VA.set(x, y, z).normalize()); }
/** A pill from one point to another (arms, tails). */
function limb(p0, p1, r, color, o = {}) {
  const a = new THREE.Vector3(p0[0], p0[1], p0[2] || 0), b = new THREE.Vector3(p1[0], p1[1], p1[2] || 0);
  const m = cap(r, a.distanceTo(b), color, o);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, b.sub(a).normalize());
  return m;
}
/** While its owner walks sideways, a face turns a little towards the player (as the drawings do): the angle to turn it by. */
const faceTurn = (s, by) => (s.flip ? 1 : -1) * by;

// ---------------------------------------------------------------- the grumble: a grumpy little storm cloud with feet
function grumble() {
  const BODY = '#8061d6', FOOT = '#3d2470', DARK = '#2a1650', soft = { rough: 0.8 };
  const root = grp(), all = grp(), body = grp(), face = grp({ at: [0, 7.7, 0] });
  root.add(all); all.add(body, face);
  // the cloud: a wide lump with four bumps on top, as in the drawing, and more behind so that it is round all the way
  body.add(ball(1, BODY, { ...soft, s: [7.5, 4.8, 6.3], at: [0, 7.7, 0] }),
    puffs([[-5.5, 8.7, 0.3, 3.5], [-2.7, 11.8, 0.6, 3.9], [2.4, 12.3, 0.4, 4.3], [6, 9.4, 0.2, 3.6], [-3.4, 10.6, -3, 3.6], [1.6, 11.4, -3.4, 3.9], [5, 8.6, -3, 3.2], [-0.4, 8, -3.8, 4.2]], BODY, soft));
  bake(body);
  // the grumpy face: two eyes under heavy slanting brows, and a frown
  const eyes = [-1, 1].map((sx) => eyeball(1.9, { at: [sx * 2.7, 0.6, 5.75], rot: [0, sx * 0.25, 0], lx: 0, ly: -0.25 }));
  eyes.forEach((e) => { e.userData.live = true; });
  face.add(...eyes);
  for (const sx of [-1, 1]) face.add(box(4.9, 1.25, 1.3, DARK, { r: 0.5, at: [sx * 3.1, 2.85, 5.75], rot: [-0.25, sx * 0.25, sx * 0.44] }));
  const a = 1.9;
  face.add(torus(1.9, 0.36, DARK, { arc: a, rot: [0.35, 0, Math.PI / 2 - a / 2], at: [0, -4.5, 5.15], shadow: false }));
  bake(face);
  // the spark of lightning over its head, and two crackles that jump out of the cloud now and then
  const sparkMat = own(ZAP, { rough: 0.3, glow: 1.2 });
  const spark = grp({ at: [0.9, 18.6, 0] }, sparkle(2.4, sparkMat));
  const zapMat = own(ZAP, { rough: 0.3, glow: 1.8 });
  const zaps = [[[-7.2, 9.6, 2], [-9.2, 8.4, 3.6], [-8.4, 6.9, 1.6], [-10.2, 5.2, 3.2]], [[7.2, 8.6, 2], [9.4, 7.8, 3.6], [8.6, 6.1, 1.6], [10.4, 4.6, 3.2]]].map((pts) => {
    const g = grp({}, zigzag(pts, 0.34, ZAP, { mat: zapMat, shadow: false })); bake(g); g.visible = false; return g;
  });
  all.add(spark, ...zaps);
  // stompy feet
  const feet = [-3.7, 3.7].map((x) => ball(2.7, FOOT, { ...TOY, s: [1, 0.64, 1.38], at: [x, 1.75, 0.9] }));
  root.add(...feet);

  const blink = blinker(eyes), tint = tinter(root);
  const f = { ph: Math.random() * 6, go: 0, zap: 0.5 + Math.random(), on: 0, side: 0, seed: Math.random() * 9 };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, v = Math.abs(s.vx || 0), walking = v > 5; // it only stomps when it really moves
    f.go = ease(f.go, walking ? 1 : 0, 10, dt);
    f.ph += (5 + Math.max(v, 24) * 0.14) * dt * f.go;
    const rush = clamp((v - 50) / 40, 0, 1), sw = Math.sin(f.ph), cw = Math.cos(f.ph);
    // the feet really step: up and forward, down and back
    for (let i = 0; i < 2; i++) {
      const k = i ? -1 : 1, ft = feet[i];
      ft.position.y = 1.75 + Math.max(0, k * sw) * 2.4 * f.go;
      ft.position.z = 0.9 + k * cw * 2.5 * f.go;
      ft.rotation.x = -k * cw * 0.4 * f.go * clamp(k * sw * 2, 0, 1);
    }
    const stomp = Math.abs(cw);
    all.position.y = (stomp * 0.9 - 0.2) * f.go + Math.sin(t * 2.4) * 0.25 * (1 - f.go);
    all.rotation.z = sw * 0.07 * f.go;
    all.rotation.x = rush * 0.2 + 0.03 * f.go;
    const sq = 1 + (0.5 - stomp) * 0.06 * f.go + Math.sin(t * 2.4) * 0.015;
    all.scale.set(2 - sq, sq, 2 - sq);
    face.rotation.y = ease(face.rotation.y, faceTurn(s, 0.42), 8, dt);
    // lightning: the spark flickers all the time, the crackles flash
    const fl = Math.sin(t * 31) * Math.sin(t * 17.3);
    sparkMat.emissiveIntensity = 1.1 + fl * 0.6 + rush * 0.8;
    spark.rotation.y = t * 2.2; spark.rotation.z = Math.sin(t * 9) * 0.2; spark.scale.setScalar(1 + fl * 0.14 + rush * 0.2);
    spark.position.y = 18.6 + Math.sin(t * 5) * 0.35;
    f.zap -= dt * (1 + rush * 2);
    if (f.zap <= 0) { f.zap = 0.5 + Math.random() * 1.4; f.on = 0.1; f.side = Math.random() < 0.5 ? 0 : 1; }
    f.on -= dt;
    zaps[0].visible = f.on > 0 && f.side === 0; zaps[1].visible = f.on > 0 && f.side === 1;
    blink(dt);
    tint(s.tint);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the zapbat: a flying storm bat
function zapbat() {
  const BODY = '#7440d6', WING = '#c66bff', DARK = '#2a1650';
  const root = grp(), all = grp({ at: [0, 8.4, 0] }), body = grp(), face = grp();
  root.add(all); all.add(body, face);
  body.add(ball(5, BODY, { ...TOY, s: [1, 0.96, 0.94] }));
  for (const sx of [-1, 1]) body.add(cone(1.9, 4.8, BODY, { ...TOY, at: [sx * 3, 5.2, -0.2], rot: [-0.1, 0, -sx * 0.22] }));
  bake(body);
  const eyes = [-1, 1].map((sx) => eyeball(1.7, { at: [sx * 2, 0.5, 4.15], rot: [-0.05, sx * 0.3, 0], lx: 0, ly: 0.1 }));
  eyes.forEach((e) => { e.userData.live = true; });
  face.add(...eyes);
  // a toothy little smile: two fangs
  const a = 1.5;
  face.add(torus(2.1, 0.29, DARK, { arc: a, rot: [0.5, 0, -Math.PI / 2 - a / 2], at: [0, -0.75, 4.1], shadow: false }));
  for (const sx of [-1, 1]) face.add(cone(0.5, 1.3, '#ffffff', { rough: 0.3, seg: 8, at: [sx * 1.05, -3.25, 3.9], rot: [Math.PI + 0.45, 0, 0], shadow: false }));
  bake(face);
  // wings: scalloped like the drawing, hinged at the shoulders; the sheet is tilted so that it shows from the front and from the side
  const outline = [[0, 1.5], [-3.2, 3.3], [-4, 5.6], [-5.2, 3.4], [-9.4, 3.2], [-7.2, 0.6], [-8.6, -2.4], [-5.4, -1.1], [-5.6, -4.6], [-2.6, -2], [0, -2.4]];
  const wings = [-1, 1].map((sx) => {
    const sheet = grp({ rot: [1.3, 0, 0] }, slab(outline.map(([x, y]) => [x * -sx, y]), 0.9, WING, { ...TOY, bevel: 0.3 }), rod([0, 1.2, 0.35], [sx * 8.8, 3, 0.35], 0.55, BODY, { ...TOY, r1: 0.3 }));
    const g = grp({ at: [sx * 3.2, 1.9, 0.6], s: 0.95 }, sheet); bake(g); return g;
  });
  all.add(...wings);
  // a spark of lightning under it
  const zapMat = own(ZAP, { rough: 0.3, glow: 1.6 });
  const zap = grp({ at: [0, -4.6, 0.4] }, zigzag([[0, 0.5, 0], [0.8, -0.5, 0.7], [-0.5, -1, -0.5], [0.4, -2.3, 0.4]], 0.36, ZAP, { mat: zapMat, shadow: false }));
  bake(zap); all.add(zap);

  const blink = blinker(eyes), tint = tinter(root), f = { seed: Math.random() * 9 };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, w = Math.sin(t * 19), dive = clamp((s.vy || 0) / 120, -1, 1);
    for (let i = 0; i < 2; i++) { const sx = i ? 1 : -1; wings[i].rotation.set(0, sx * 0.15, sx * (0.08 + w * 0.87)); }
    all.position.y = 8.4 - w * 0.55 + Math.sin(t * 3.1) * 0.5;
    all.rotation.x = 0.1 + dive * 0.35; all.rotation.z = Math.sin(t * 2.3) * 0.08;
    face.rotation.y = ease(face.rotation.y, faceTurn(s, 0.68), 8, dt);
    const fl = Math.sin(t * 37) * Math.sin(t * 23);
    zapMat.emissiveIntensity = 1.5 + fl * 0.9; zap.scale.x = fl > 0 ? 1 : -1; zap.visible = Math.sin(t * 11) > -0.5;
    blink(dt);
    tint(s.tint);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- the cloud people of Cloudhaven
/**
 * A cloudling's face on a round head: two friendly eyes, rosy cheeks and a small smile.
 * head: the group that moves (the eyes go there, to blink). still: the group that gets baked. o.c: the middle of the
 * head [x, y], o.rad: its three radii, o.y: the height of the eyes, o.r: eye size, o.dx: half the distance between them.
 */
function cloudFace(head, still, o = {}) {
  const r = o.r ?? 1.5, dx = o.dx ?? 2.5, [cx, cy] = o.c, [rx, ry, rz] = o.rad, y = o.y, k = o.k ?? 1;
  const hz = (px, py) => rz * Math.sqrt(Math.max(0.05, 1 - ((px - cx) / rx) ** 2 - ((py - cy) / ry) ** 2));
  const eyes = [];
  for (const sx of [-1, 1]) {
    const x = sx * dx, z = hz(x, y);
    const e = grp({ at: [x, y, z - 0.12], rot: [0, sx * 0.3, 0] },
      ball(r * 0.76, INK, { ...GLOSS, s: [0.86, 1.14, 0.5], seg: 14 }),
      ball(r * 0.25, '#ffffff', { rough: 0.2, glow: 0.5, at: [r * 0.2, r * (0.32 - (o.ly || 0) * 0.5), r * 0.36], seg: 8, shadow: false }));
    eyes.push(e); head.add(e);
    const chx = sx * (dx + 1.6 * k), chy = y - 2.7 * k;
    still.add(ball(1.6 * k, ROSE, { rough: 0.9, s: [1, 0.62, 0.3], at: [chx, chy, hz(chx, chy) - 0.12], rot: [0.2, sx * 0.55, 0], shadow: false }));
    if (o.lash) { // a darker upper lid with a little flick at the outer corner
      const a = 1.9;
      still.add(torus(r * 0.92, 0.13, INK, { arc: a, rot: [0, sx * 0.3, Math.PI / 2 - a / 2 - sx * 0.12], at: [x, y + 0.1, z + 0.1], shadow: false }),
        rod([x + sx * r * 0.72, y + r * 0.6, z - 0.1], [x + sx * r * 1.3, y + r * 0.78, z - 0.5], 0.12, INK, { shadow: false }));
    }
  }
  const a = Math.PI * 0.72, my = y - 2.75 * k;
  let smile = null, oh = null;
  if (o.mouth !== false) smile = torus(1.55 * k, 0.27, '#8a4a5e', { arc: a, rot: [0.42, 0, -Math.PI / 2 - a / 2], at: [0, my, hz(0, my - 1.1) + 0.3], shadow: false });
  if (o.mouth === 'both') { // (the little boy says "oh!" when he bounces)
    oh = ball(1, '#8a3f58', { rough: 0.4, s: [0.9, 1.1, 0.4], at: [0, y - 3.5 * k, hz(0, y - 3.5 * k) + 0.05], shadow: false });
    oh.visible = false; head.add(smile, oh);
  } else if (smile) still.add(smile);
  return { eyes, smile, oh, hz };
}
/** A scarf round the neck; tail: one end hangs down the front. */
function scarfOn(body, col, tail) {
  body.add(torus(3.75, 1.5, col, { rough: 0.78, rot: [Math.PI / 2, 0, 0], at: [0, 11.8, 0] }));
  if (tail) body.add(cap(0.85, 3.3, col, { rough: 0.78, s: [1.3, 1, 0.75], at: [3.2, 8.9, 4.75], rot: [0.28, 0, 0.3] }));
}
/** A little cape round the shoulders, out of a profile [[radius, y], ...] (bottom up). */
const capelet = (body, col, prof) => body.add(lathe(prof, col, { rough: 0.8, seg: 24, side: 2 }));

/**
 * One of the cloud folk: a round cloud body on two golden feet, a big cloud head, stubby arms. Built in its
 * drawing's own units (about 27 tall) and scaled by o.s. o.head: head size. o.tuft: the puffs on its head.
 * o.clothes(body, root), o.hat(headStill): add what it wears. o.pose(P, t, s, dt): changes the pose each frame.
 */
function cloudFolk(o = {}) {
  const root = grp(), all = grp(), body = grp(), head = grp({ at: [0, 12.6, 0], s: o.head ?? 1 }), hs = grp();
  root.scale.setScalar(o.s ?? 1);
  const feet = [-2.6, 2.7].map((x) => ball(2.3, GOLD, { ...TOY, s: [1, 0.66, 1.3], at: [x, 1.5, 0.9] }));
  root.add(...feet, all); all.add(body, head); head.add(hs);
  body.add(ball(5.5, CW, { ...CLOUD, at: [0, 7.8, 0] }));
  const ring = [];
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.2; ring.push([Math.sin(a) * 3.5, 3.8, Math.cos(a) * 3.3, 2.4]); }
  body.add(puffs(ring, CW, CLOUD));
  if (o.scarf) scarfOn(body, o.scarf[0], o.scarf[1]);
  if (o.clothes) o.clothes(body, root);
  const arms = [-1, 1].map((sx) => {
    const g = grp({ at: [sx * 4.3, 10.3, 0.3] }, cap(1.5, 3.6, CW, { ...CLOUD, at: [0, -1.9, 0] }), ball(1.85, CW, { ...CLOUD, seg: 14, at: [0, -4.8, 0] }));
    all.add(bake(g)); return g;
  });
  hs.add(ball(6.4, CW, { ...CLOUD, s: [1.125, 0.97, 1], at: [0, 5, 0] }));
  const tuft = o.tuft === undefined ? [[-3.6, 10, 0, 2.5], [0.1, 11.1, 0.5, 2.9], [3.5, 9.9, 0, 2.3], [0, 9.6, -2.6, 2.6]] : o.tuft;
  if (tuft) hs.add(puffs(tuft, CW, CLOUD));
  const face = cloudFace(head, hs, { c: [0, 5], rad: [7.2, 6.2, 6.4], y: 5.2, ...(o.face || {}) });
  if (o.hat) o.hat(hs, face.hz);
  bake(body); bake(hs);

  const blink = blinker(face.eyes), sp = o.speed ?? 1;
  const f = { seed: Math.random() * 20, wave: 3 + Math.random() * 5 };
  const P = { lift: 0, tip: 0, armL: 0.45, armR: 0.45, fwdL: -0.1, fwdR: -0.1, lookX: 0, lookY: 0, oh: false };
  const rest = o.arms || [0.45, 0.45];
  function update(s = {}, dt = 0.016) {
    const t = ((s.t || 0) + f.seed) * sp, b = Math.sin(t * 2.3);
    P.lift = 0; P.tip = 0; P.armL = rest[0] + b * 0.05; P.armR = rest[1] + b * 0.05; P.fwdL = -0.1 + Math.sin(t * 1.1) * 0.1; P.fwdR = (o.fwdR ?? -0.1) - Math.sin(t * 1.1) * 0.1 * (o.still ? 0 : 1);
    P.lookX = 0; P.lookY = 0; P.oh = false;
    if (o.waves !== false) { // now and then a little wave with the arm nearest the player
      f.wave -= dt * sp;
      if (f.wave < -1.4) f.wave = 4 + Math.random() * 5;
      if (f.wave < 0) { const w = Math.sin((-f.wave / 1.4) * Math.PI), near = s.flip ? 'armR' : 'armL'; P[near] = lerp(P[near], 2.35, w) + Math.sin(t * 13) * 0.28 * w; }
    }
    if (o.pose) o.pose(P, t, s, dt);
    all.position.y = P.lift + b * 0.2;
    all.scale.set(1 - b * 0.012, 1 + b * 0.02, 1 - b * 0.012);
    head.rotation.set(P.lookX + Math.sin(t * 0.5) * 0.04, P.lookY + Math.sin(t * 0.61) * 0.2 + Math.sin(t * 0.27 + 1.3) * 0.13 + faceTurn(s, 0.14), Math.sin(t * 0.83 + 2) * 0.05);
    head.position.y = 12.6 + Math.sin(t * 2.3 - 0.6) * 0.14;
    arms[0].rotation.set(P.fwdL, 0, -P.armL); arms[1].rotation.set(P.fwdR, 0, P.armR);
    for (const ft of feet) { ft.scale.set(lerp(1, 0.76, P.tip), lerp(0.66, 0.86, P.tip), lerp(1.3, 0.92, P.tip)); ft.position.y = lerp(1.5, 1.95, P.tip); }
    if (face.oh) { face.oh.visible = P.oh; face.smile.visible = !P.oh; }
    blink(dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

const sunButton = (body) => body.add(sunBadge(1.75, { at: [0, 7.3, 5.55] }));
/** The four villagers of the "cloudling" picture, as its drawing lists them. */
const VILLAGERS = [
  // a young villager with a sky-blue scarf and a sun button
  () => cloudFolk({ scarf: ['#5aa4ea', true], clothes: sunButton }),
  // a plum beret with a golden pin, and a golden scarf
  () => cloudFolk({
    tuft: [[-6.2, 7.5, -0.4, 2.2], [6.2, 7.4, -0.4, 2.1], [0, 7.6, -5.2, 2.6]], scarf: [GOLD, true],
    hat: (h) => h.add(grp({ at: [-0.5, 10.3, -0.3], rot: [0.08, 0, 0.12] },
      ball(1, '#a2507e', { rough: 0.85, s: [7, 3.1, 6.6] }), ball(0.95, '#a2507e', { rough: 0.85, at: [-0.5, 3.1, 0] }),
      sunBadge(1.5, { at: [4.4, 0.4, 5.0], rot: [-0.1, 0.72, 0] }))),
  }),
  // the elder: a little cloud beard, bushy brows, golden glasses and a walking stick
  () => cloudFolk({
    s: 0.95, speed: 0.7, waves: false, still: true, arms: [0.45, 0.74], fwdR: -0.32,
    tuft: [[-6.1, 6.9, 0, 2.4], [6.1, 6.9, 0, 2.3], [-4.8, 9.6, -0.6, 1.8], [4.8, 9.6, -0.6, 1.7], [0, 7.4, -5.4, 2.5]],
    face: { mouth: false, r: 1.3 },
    clothes: (body, root) => {
      capelet(body, '#8fb8a6', [[5.2, 7.9], [6, 8.1], [5.9, 9.2], [5.3, 10.9], [4.2, 12.4], [3.1, 13.2], [2.3, 13.2]]);
      body.add(sunBadge(1.35, { at: [0, 10.2, 5.75], rot: [-0.4, 0, 0] }));
      root.add(bake(grp({}, rod([7.5, 9.1, 1.7], [8.1, 0.3, 2.3], 0.6, GOLD, { ...METAL, r1: 0.5 }), ball(1.3, GOLD_L, { ...METAL, at: [7.5, 9.5, 1.7] }))));
    },
    hat: (h, hz) => {
      h.add(puffs([[0, 0.9, 4.5, 2.4], [-2.4, 1.8, 4.3, 2], [2.4, 1.7, 4.3, 2], [0, -1.2, 3.6, 1.9], [-1.7, -0.2, 4, 1.7], [1.8, -0.3, 4, 1.7]], CW, CLOUD)); // beard
      for (const sx of [-1, 1]) {
        h.add(ball(1, CW, { ...CLOUD, s: [1.5, 0.9, 0.9], at: [sx * 1.35, 2.6, hz(1.35, 2.6) + 0.35], rot: [0, 0, -sx * 0.15] })); // moustache
        h.add(ball(1, CW, { ...CLOUD, s: [1.75, 0.8, 0.8], at: [sx * 2.7, 7.5, hz(2.7, 7.5) + 0.1], rot: [0, sx * 0.35, -sx * 0.18] })); // brows
        h.add(torus(2, 0.24, GOLD, { ...METAL, at: [sx * 2.5, 5.2, hz(2.5, 5.2) + 0.85], rot: [0, sx * 0.3, 0], shadow: false })); // glasses
      }
      h.add(rod([-0.7, 5.5, 6.95], [0.7, 5.5, 6.95], 0.22, GOLD, { ...METAL, shadow: false }));
    },
  }),
  // a wide straw sun hat with a green ribbon, and a coral scarf
  () => cloudFolk({
    tuft: false, scarf: ['#f08a6c', false], face: { lash: true }, clothes: sunButton,
    hat: (h) => h.add(grp({ at: [0.2, 0, -0.2], rot: [-0.1, 0, 0.05] },
      cyl(4.7, 5, 4, '#f2d584', { rough: 0.9, at: [0, 10.4, 0] }), ball(4.7, '#f2d584', { rough: 0.9, s: [1, 0.42, 1], at: [0, 12.3, 0] }),
      cyl(5.1, 5.25, 2.1, '#58b98a', { rough: 0.7, at: [0, 9.6, 0] }),
      cyl(8.7, 9.1, 0.8, '#f2d584', { rough: 0.9, at: [0, 8.6, 0] }), torus(8.9, 0.42, '#f2d584', { rough: 0.9, rot: [Math.PI / 2, 0, 0], at: [0, 8.5, 0] }))),
  }),
];
/** Which villager each frame of the picture shows. The game calls frame 3 "the old cloudling", so the elder stands there. */
const VILLAGER_OF_FRAME = [0, 1, 3, 2];
function cloudling(a) {
  const root = grp(), made = [];
  let cur = -1, now = null;
  const show = (frame) => {
    const i = VILLAGER_OF_FRAME[clamp(Math.round(frame) || 0, 0, 3)];
    if (i === cur) return;
    if (now) root.remove(now.root);
    now = made[i] || (made[i] = VILLAGERS[i]()); cur = i;
    root.add(now.root);
  };
  show(a.frame);
  return {
    root,
    update(s, dt) { if (s && s.frame !== undefined) show(s.frame); now.update(s, dt); },
    dispose() { for (const m of made) if (m && m !== now) m.root.traverse((q) => { if (q.isMesh) q.geometry.dispose(); }); },
  };
}
/** The little boy who keeps asking "Mama, what's down there?": small, curious, bouncy. */
function cloudkid() {
  const f = { up: 0 };
  return cloudFolk({
    s: 0.6, head: 1.25, waves: false, tuft: [[0, 10.4, 0, 2.7], [2.4, 12, 0.3, 1.7], [-0.4, 9.4, -2.6, 2.4]],
    face: { r: 1.75, dx: 2.6, ly: -0.45, mouth: 'both' }, scarf: ['#5aa4ea', false],
    clothes: (body) => body.add(star(5, 2.1, 1, 0.8, GOLD, { ...METAL, at: [0, 6.9, 5.6], rot: [0.1, 0, 0] })),
    pose: (P, t, s, dt) => { // every little while he bounces up on tiptoe with his arms out and says "oh!"
      const c = (t * 0.62) % 1, hop = c < 0.5 ? 1 : 0, p = clamp(c / 0.5, 0, 1);
      f.up = ease(f.up, hop, 13, dt);
      P.lift = f.up * 1.5 + (hop ? Math.abs(Math.sin(p * Math.PI * 2)) * 1 : 0);
      P.tip = f.up; P.armL = lerp(0.45, 1.75, f.up) + Math.sin(t * 15) * 0.14 * f.up; P.armR = lerp(0.45, 1.75, f.up) - Math.sin(t * 15) * 0.14 * f.up;
      P.lookX = -0.2 - f.up * 0.08; P.oh = f.up > 0.5;
    },
  });
}
/** His mother: a pink shawl with a golden edge and a sun brooch, her hair in a bun. */
function cloudmom() {
  return cloudFolk({
    s: 1.02, speed: 0.85, arms: [0.45, 0.3], tuft: [[-3.7, 9.6, 0, 2.4], [3.7, 9.6, 0, 2.3], [0.2, 12, -0.3, 3.1], [0, 9, -3, 2.8]], face: { lash: true },
    clothes: (body) => {
      capelet(body, '#ee9bb5', [[6.2, 7], [7, 7.3], [6.9, 8.4], [6, 10.6], [4.6, 12.3], [3.2, 13.2], [2.3, 13.2]]);
      body.add(torus(7, 0.32, GOLD, { ...METAL, rot: [Math.PI / 2, 0, 0], at: [0, 7.3, 0] }));
      body.add(cone(4.5, 4.8, '#ee9bb5', { rough: 0.8, seg: 20, s: [1, 1, 0.44], at: [0, 5.5, 4.55], rot: [Math.PI + 0.12, 0, 0] })); // the point of the shawl, down her front
      body.add(rod([-4.3, 7.75, 5], [0, 3.2, 5.05], 0.3, GOLD, METAL), rod([4.3, 7.75, 5], [0, 3.2, 5.05], 0.3, GOLD, METAL));
      body.add(sunBadge(1.5, { at: [0, 10.5, 6.25], rot: [-0.45, 0, 0] }));
    },
  });
}

// ---------------------------------------------------------------- Queen Cirra
function queen() {
  const HAIRC = '#fff3d2';
  const root = grp(), skirt = grp({ at: [0, 21.4, 0] }), sk = grp({ at: [0, -21.4, 0] }), up = grp({ at: [0, 21.2, 0] }), us = grp();
  const head = grp({ at: [0, 5.4, 0] }), hs = grp();
  root.add(skirt, up); skirt.add(sk); up.add(us, head); head.add(hs);
  // the gown: a wide cloud skirt with a scalloped hem, a golden line, and a shorter cream layer over it
  sk.add(lathe([[0.01, 1.3], [9.4, 1.3], [11.2, 2.5], [11.5, 4], [11, 6], [9.7, 9], [7.4, 13], [4.8, 17], [3.3, 20.2], [2.9, 21.6], [0.01, 21.8]], CW, { ...CLOUD, seg: 28 }));
  const hem = [], hem2 = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; hem.push([Math.sin(a) * 10.5, 2.35, Math.cos(a) * 10.5, 2.2]); }
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * TAU; hem2.push([Math.sin(a) * 7.6, 11.3, Math.cos(a) * 7.6, 1.8]); }
  sk.add(puffs(hem, CW, CLOUD), torus(11.6, 0.34, GOLD, { ...METAL, rot: [Math.PI / 2, 0, 0], at: [0, 4.9, 0] }));
  sk.add(lathe([[7.6, 10.7], [8.4, 11.4], [8.3, 12.6], [7, 14.8], [5, 17.8], [3.6, 20.5], [3.15, 21.75], [0.01, 21.95]], CREAM, { rough: 0.8, seg: 28 }), puffs(hem2, CREAM, { rough: 0.8 }),
    torus(8.5, 0.24, GOLD_D, { rough: 0.5, rot: [Math.PI / 2, 0, 0], at: [0, 12.2, 0] }));
  for (const a of [-0.5, 0, 0.5]) sk.add(grp({ rot: [0, a, 0] }, sunBadge(1.15, { at: [0, a ? 13.4 : 12.9, a ? 8.05 : 8.35], rot: [-0.52, 0, 0] }, 6)));
  skirt.scale.z = 0.88;
  bake(skirt);
  // above the waist: bodice, golden belt, a sun on a chain
  us.add(box(6.4, 6.8, 4.9, CW, { ...CLOUD, r: 2.4, at: [0, 2.6, 0] }), box(7, 1.8, 5.4, GOLD, { ...METAL, r: 0.8, at: [0, 0, 0] }));
  us.add(rod([-2.4, 5, 2.25], [0, 3.1, 2.6], 0.22, GOLD_D, { shadow: false }), rod([2.4, 5, 2.25], [0, 3.1, 2.6], 0.22, GOLD_D, { shadow: false }), sunBadge(1.3, { at: [0, 2.95, 2.7] }, 6));
  // the arm that holds the sceptre, and the sceptre with its sun
  us.add(limb([2.9, 4.3, 0], [5.6, 0.6, 1.4], 1.45, CW, CLOUD), limb([5.6, 0.6, 1.4], [9.3, -0.7, 3], 1.4, CW, CLOUD), ball(1.6, CW, { ...CLOUD, at: [9.5, -0.7, 3.1] }));
  us.add(rod([9.75, -17.4, 3.3], [9.4, 6.6, 3], 0.55, GOLD, { ...METAL, r1: 0.5 }), ball(0.9, GOLD_D, { ...METAL, at: [9.4, 5.6, 3] }));
  const sunMat = own(GOLD_L, { rough: 0.3, glow: 0.6, glowColor: '#ffd75a' });
  const sun = grp({ at: [9.4, 8.2, 3] }, star(8, 3, 1.85, 0.9, GOLD, METAL), star(8, 3, 1.85, 0.9, GOLD, { ...METAL, rot: [0, Math.PI / 2, 0] }), ball(1.75, GOLD_L, { mat: sunMat, shadow: false }));
  bake(sun);
  const glowLamp = lamp('#ffe9a0', 0.5, 45, { at: [9.4, 8.2, 5] });
  up.add(sun, glowLamp);
  // her other arm rests on her gown, and now and then gives a small royal wave
  us.add(limb([-2.9, 4.3, 0], [-4.4, 0.7, 1.3], 1.45, CW, CLOUD));
  const fore = grp({ at: [-4.4, 0.7, 1.3] }, cap(1.4, 3.6, CW, { ...CLOUD, at: [0, -1.8, 0] }), ball(1.55, CW, { ...CLOUD, at: [0, -3.9, 0] }));
  bake(fore); up.add(fore);
  bake(us);
  // head (in the head group, whose origin is the neck), cloud hair, face
  hs.add(ball(5.3, CW, { ...CLOUD, s: [1.04, 0.96, 1], at: [0, 3.9, 0] }));
  hs.add(puffs([[-5.2, 4, -0.7, 2.8], [5.2, 4, -0.7, 2.8], [-5.8, 0.9, -0.5, 2.6], [5.8, 0.9, -0.5, 2.6], [-5.2, -1.9, -0.3, 2.1], [5.2, -1.9, -0.3, 2.1],
    [0, 6.7, -1.9, 3.8], [-3.3, 6.2, -1.6, 3.1], [3.3, 6.2, -1.6, 3.1], [0, 4, -3.7, 4.3], [0, 0.4, -3.4, 3.3], [-3.2, 1.6, -3, 2.9], [3.2, 1.6, -3, 2.9]], HAIRC, CLOUD));
  const face = cloudFace(head, hs, { c: [0, 3.9], rad: [5.5, 5.1, 5.3], y: 3.9, r: 1.3, dx: 2.2, k: 0.82, lash: true });
  // the sun-ray crown: a golden band over her head, a fan of rays behind it, a blue jewel in front
  const a = 2.27;
  hs.add(torus(5.5, 0.62, GOLD, { ...METAL, arc: a, rot: [-0.12, 0, Math.PI / 2 - a / 2], at: [0, 4, 1.3] }));
  [3.2, 4.6, 4, 5.4, 4, 4.6, 3.2].forEach((len, i) => {
    const ang = 0.26 + ((Math.PI - 0.52) * i) / 6, r0 = 2.6;
    hs.add(grp({ at: [0, 6.6, -0.5], rot: [0, 0, ang - Math.PI / 2] }, slab([[-1.05, r0], [0, r0 + len], [1.05, r0]], 1, i % 2 ? GOLD_L : GOLD, { ...METAL, bevel: 0.25 })));
  });
  hs.add(ball(1.05, '#7cc8ff', { rough: 0.15, metal: 0.2, glow: 0.35, at: [0, 9.55, 1.85] }));
  bake(hs);

  const blink = blinker(face.eyes), f = { seed: Math.random() * 20, w: 0 };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed, b = Math.sin(t * 1.9), sw = Math.sin(t * 0.9);
    // everything above the waist sways and breathes a little; the gown swings the other way
    up.position.y = 21.2 + b * 0.24; up.rotation.z = sw * 0.035; up.rotation.x = Math.sin(t * 0.7 + 1) * 0.02;
    up.scale.set(1 + b * 0.012, 1, 1 + b * 0.02);
    skirt.rotation.z = -Math.sin(t * 0.9 - 0.7) * 0.024; skirt.rotation.x = Math.sin(t * 0.63) * 0.014;
    skirt.scale.x = 1 - b * 0.008;
    head.rotation.set(Math.sin(t * 0.5) * 0.04, Math.sin(t * 0.37) * 0.17 + faceTurn(s, 0.12), Math.sin(t * 0.6 + 1) * 0.05 - sw * 0.02);
    // the royal wave
    const c = (t % 8) / 8, w = c > 0.72 ? Math.sin(((c - 0.72) / 0.28) * Math.PI) : 0;
    f.w = ease(f.w, w, 8, dt);
    aim(fore, lerp(0.82, -0.9, f.w) + Math.sin(t * 7) * 0.2 * f.w, lerp(-0.52, 0.3, f.w), lerp(0.42, 0.5, f.w));
    // the sun on the sceptre turns slowly and glows
    sun.rotation.y = t * 0.7; sunMat.emissiveIntensity = 0.6 + Math.sin(t * 2.4) * 0.25;
    glowLamp.userData.lamp.strength = 0.5 + Math.sin(t * 2.4) * 0.12;
    blink(dt);
  }
  update({ t: 0 }, 0.016);
  return { root, update };
}

// ---------------------------------------------------------------- Lord Mayhem
/** A ball of his power: a purplish-black heart, a purple glow and little lightning crackles all round. Radius 1: scale it. */
function darkOrb(seed) {
  const R = rng(seed), g = grp(), bolts = grp();
  const coreMat = own('#1c0d30', { rough: 0.16, glow: 0.2, glowColor: '#7b3ad6' });
  const shellMat = own('#8a2fe0', { rough: 1, glow: 0.8, opacity: 0.34 });
  const boltMat = own(LILAC, { rough: 0.3, glow: 2 });
  g.add(ball(1, '#1c0d30', { mat: coreMat }), ball(1.3, '#8a2fe0', { mat: shellMat, seg: 16, shadow: false }));
  for (let i = 0; i < 6; i++) {
    const th = R() * TAU, ph = Math.acos(R() * 2 - 1), d = [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)];
    const pts = [0.85, 1.25, 1.62, 2].map((r, j) => d.map((q) => q * r + (j % 3 ? (R() - 0.5) * 0.55 : 0)));
    bolts.add(...zigzag(pts, 0.085, LILAC, { mat: boltMat, shadow: false }));
  }
  bake(bolts); g.add(bolts);
  return { g, bolts, coreMat, shellMat };
}
/** His short cape: a sheet of cloth that is bent anew every frame, so that it can fly out behind him and flutter. */
function capeSheet() {
  const NU = 9, NV = 7, pos = new Float32Array(NU * NV * 3), idx = [];
  for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NU - 1; i++) { const a = j * NU + i, b = a + 1, c = a + NU, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, mat(PUR, { rough: 0.7, side: 2 }));
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  /** out: how far it flies out behind him (0 hangs straight down, 1 streams out). */
  function shape(t, out) {
    let k = 0;
    for (let j = 0; j < NV; j++) {
      const v = j / (NV - 1), w = lerp(10.6, 19, Math.pow(v, 0.8)), L = 16.5 * v;
      for (let i = 0; i < NU; i++) {
        const c = (i / (NU - 1)) * 2 - 1, a = out * (0.3 + 0.7 * v) + Math.sin(t * 5.2 - v * 3.4 + c * 1.3) * 0.15 * v * (0.3 + out);
        let y = 22.7 - L * Math.cos(a);
        if (j === NV - 1) y += i % 2 ? 1.8 : -1.3; // the ragged hem
        pos[k++] = (c * w) / 2 + Math.sin(t * 4.1 + v * 5 + c * 2) * 0.35 * v;
        pos[k++] = y;
        pos[k++] = -2.7 - (1 - c * c) * 1.5 * (1 - 0.4 * v) - L * Math.sin(a);
      }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  }
  shape(0, 0.5);
  return { mesh, shape };
}
// Where everything is in each of his poses. h: where a hand reaches to; o: where its orb floats (from the hand) and how big;
// lg: legs swing; cr: the crown; b: the brows; cape: how far it flies out.
const MP = {
  idle: { hLx: -11.2, hLy: 18.9, hLz: 2.6, hRx: 11.2, hRy: 18.9, hRz: 2.6, oLx: -1.3, oLy: 4.6, oLz: 0.3, oLs: 3.1, oRx: 1.3, oRy: 4.6, oRz: 0.3, oRs: 3.1, lean: 0, twist: 0, lgL: 0.16, lgR: -0.2, splay: 0.1, crX: 2.4, crY: 13, crR: -0.26, cape: 0.5, bL: -0.26, bLy: 8.2, bR: 0.27, bRy: 8.9, nod: 0, y: 1.4 },
  wind: { hLx: -8, hLy: 19, hLz: 6, hRx: 9.6, hRy: 27.5, hRz: -4.5, oLx: -1, oLy: 2.4, oLz: 1.4, oLs: 1.6, oRx: 0.8, oRy: 3.8, oRz: -0.8, oRs: 3.7, lean: -0.14, twist: 0.32, lgL: -0.3, lgR: 0.1, splay: 0.12, crX: 2.2, crY: 13.1, crR: -0.3, cape: 0.3, bL: -0.33, bLy: 8, bR: 0.33, bRy: 8, nod: 0.05, y: 2.2 },
  cast: { hLx: -9.6, hLy: 15, hLz: -3.8, hRx: 6.6, hRy: 21.6, hRz: 9.6, oLx: -1.4, oLy: -1.8, oLz: -0.8, oLs: 1.9, oRx: 0.5, oRy: 0.9, oRz: 4.8, oRs: 4.1, lean: 0.25, twist: -0.3, lgL: 0.5, lgR: 0.28, splay: 0.14, crX: 2, crY: 13.2, crR: -0.34, cape: 0.92, bL: -0.33, bLy: 8, bR: 0.33, bRy: 8, nod: -0.14, y: 1.8 },
  dizzy: { hLx: -8.6, hLy: 12.9, hLz: 0.9, hRx: 8.6, hRy: 13.1, hRz: 0.9, oLx: -1, oLy: 3, oLz: 0, oLs: 0, oRx: 1, oRy: 3, oRz: 0, oRs: 0, lean: 0.1, twist: 0, lgL: 0.05, lgR: -0.05, splay: 0.24, crX: 8.3, crY: 10.6, crR: -0.95, cape: 0.06, bL: 0.26, bLy: 8, bR: -0.26, bRy: 8, nod: 0.16, y: 0.5 },
};
const MK = Object.keys(MP.idle), SHX = 4.9, SHY = 20.5, ARM = 7.4;
/** The same pose with left and right changed over: he throws with the arm that is nearest the player. */
const mirrored = (P) => ({ ...P, hLx: -P.hRx, hLy: P.hRy, hLz: P.hRz, hRx: -P.hLx, hRy: P.hLy, hRz: P.hLz, oLx: -P.oRx, oLy: P.oRy, oLz: P.oRz, oLs: P.oRs, oRx: -P.oLx, oRy: P.oLy, oRz: P.oLz, oRs: P.oLs, twist: -P.twist, lgL: P.lgR, lgR: P.lgL });
const MPM = { wind: mirrored(MP.wind), cast: mirrored(MP.cast) };

function mayhem() {
  const root = grp(), all = grp(), upper = grp({ at: [0, 11.8, 0] }), u = grp({ at: [0, -11.8, 0] }), body = grp(), head = grp({ at: [0, 23.2, 0] }), hs = grp();
  root.add(all); all.add(upper); upper.add(u); u.add(body, head); head.add(hs);
  // tunic with its zigzag badge, belt and buckle, and the points of his collar
  body.add(box(10.8, 13.4, 7.6, TUNIC, { ...TOY, r: 3.6, at: [0, 16.9, 0] }),
    box(11.2, 1.7, 8, PB, { ...TOY, r: 0.8, at: [0, 14.05, 0] }), box(2.6, 2.5, 1, GOLD, { ...METAL, r: 0.5, at: [0, 14.05, 3.85] }),
    box(9, 0.95, 5.9, VIO, { ...TOY, r: 0.45, at: [0, 11.15, 0] }));
  body.add(...zigzag([[-1.6, 20.7, 3.95], [0.7, 18.7, 4.05], [-0.9, 17.9, 4.05], [1.5, 15.7, 3.95]], 0.45, MAG, { rough: 0.4, glow: 0.7, shadow: false }));
  for (const sx of [-1, 1]) body.add(cone(2.2, 7, VIO, { ...TOY, seg: 12, s: [1, 1, 0.5], at: [sx * 7, 24.4, -0.6], rot: [0, 0, -sx * 0.84] }));
  bake(body);
  // legs and sneakers: they dangle, he never walks
  const legs = [-1, 1].map((sx) => {
    const g = grp({ at: [sx * 2.3, 11.8, 0] }, cap(1.75, 5.4, PB, { ...TOY, at: [0, -3.6, 0] }),
      ball(1, VIO, { ...TOY, s: [2.6, 1.9, 3.6], at: [0, -9.2, 1] }), box(4.7, 1.1, 6.7, '#f1e4ff', { ...TOY, r: 0.55, at: [0, -10.3, 1] }), ball(1.1, '#f1e4ff', { ...TOY, s: [1.7, 1, 1], at: [0, -9.55, 3.95] }));
    all.add(bake(g)); return g;
  });
  // arms: built hanging down, aimed at where each hand should be
  const arms = [-1, 1].map((sx) => {
    const g = grp({ at: [sx * SHX, SHY, 0] }, cap(1.85, 4.3, TUNIC, { ...TOY, at: [0, -3.05, 0] }), ball(1.9, SKIN, { ...TOY, at: [0, -ARM, 0] }));
    u.add(bake(g)); return g;
  });
  const cape = capeSheet(); u.add(cape.mesh);
  const orbs = [darkOrb(11), darkOrb(12)];
  orbs.forEach((o) => u.add(o.g));
  const glow = lamp('#9a4dff', 0.8, 80, { at: [0, 21, 9] });
  u.add(glow);

  // head: pointed ears, little golden horns, rosy cheeks
  hs.add(box(15.4, 13.4, 12.6, SKIN, { ...TOY, r: 4.6, at: [0, 6.5, 0] }));
  for (const sx of [-1, 1]) {
    hs.add(cone(1.35, 4, SKIN, { ...TOY, seg: 10, s: [1, 1, 0.6], at: [sx * 8.7, 6.6, 0], rot: [0, 0, -sx * 1.2] }));
    hs.add(cyl(1.25, 1.8, 3.4, GOLD, { ...METAL, at: [sx * 7.6, 13.2, 0], rot: [0, 0, -sx * 0.67] }), ball(1.25, GOLD, { ...METAL, seg: 12, at: [sx * 8.68, 14.5, 0] }), cone(1.25, 4.4, GOLD, { ...METAL, at: [sx * 8.48, 16.65, 0], rot: [0, 0, sx * 0.1] }));
    hs.add(ball(1.7, '#ff7a9a', { rough: 0.9, s: [1, 0.62, 0.3], at: [sx * 5.3, 3.2, 5.8], rot: [0.15, sx * 0.4, 0], shadow: false }));
  }
  // messy hair: spikes every way, a fringe, and one magenta streak
  const spike = (x, y, z, rz, rx, h, r, col = HAIR, flat = 1) => grp({ at: [x, y, z], rot: [rx, 0, rz] }, cone(r, h, col, { ...TOY, seg: 10, s: [1, 1, flat], at: [0, h / 2 - 0.3, 0] }));
  hs.add(ball(1, HAIR, { ...TOY, s: [7.9, 4.3, 6.7], at: [0, 10.7, -0.5] }),
    spike(-6.6, 12.2, 0.6, 0.8, 0.1, 5, 2), spike(-3.9, 13.8, 1.6, 0.32, 0.25, 5.2, 2.1), spike(0.2, 14.3, 2.6, -0.06, 0.45, 5.2, 2, MAG), spike(4.2, 13.8, 1.4, -0.36, 0.2, 4.6, 2.1), spike(6.8, 12, 0.4, -0.85, 0.1, 4.4, 1.9),
    spike(-3.4, 13.2, -3.2, 0.3, -0.55, 4.6, 2.1), spike(2.8, 13.2, -3.4, -0.25, -0.6, 4.6, 2.1), spike(0, 11.4, -5.6, 0, -1.15, 4.4, 2.2), spike(-5.8, 10.6, -3.6, 0.7, -0.7, 4, 1.9), spike(5.8, 10.6, -3.6, -0.7, -0.7, 4, 1.9),
    spike(-5, 12.5, 4.5, Math.PI + 0.12, -0.5, 4, 2.2, HAIR, 0.6), spike(-0.4, 12.7, 4.6, Math.PI, -0.5, 4.3, 2.1, MAG, 0.6), spike(4.6, 12.5, 4.5, Math.PI - 0.12, -0.5, 4, 2.2, HAIR, 0.6),
    spike(-7.5, 10.6, 1.4, Math.PI - 0.16, 0, 3.8, 1.4), spike(7.5, 10.6, 1.4, Math.PI + 0.16, 0, 3.8, 1.4));
  bake(hs);
  // eyes (they blink; when he is dizzy they turn into spinning spirals)
  const eyes = [-1, 1].map((sx) => {
    const iris = grp({ at: [0, -0.12, 0.98] }, ball(1.2, '#6a1fb4', { ...GLOSS, s: [1, 1, 0.4], seg: 14 }), ball(0.42, '#ffffff', { rough: 0.2, glow: 0.5, s: [1, 1, 0.5], at: [-0.42, 0.5, 0.42], seg: 8, shadow: false }));
    const e = grp({ at: [sx * 3.1, 5.5, 6.05] }, ball(2.1, '#ffffff', { rough: 0.3, s: [1, 1.15, 0.5], seg: 16 }), iris);
    e.userData.iris = iris; head.add(e); return e;
  });
  const spirals = [-1, 1].map((sx) => {
    const d = decal(4.2, 4.2, (c, w, h) => {
      c.strokeStyle = INK; c.lineWidth = 0.42; c.lineCap = 'round'; c.beginPath();
      for (let q = 0; q <= 1.001; q += 0.02) { const a = q * TAU * 2.25, r = 0.15 + q * 1.55, x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r; if (q === 0) c.moveTo(x, y); else c.lineTo(x, y); }
      c.stroke();
    }, { px: 24, at: [sx * 3.1, 5.5, 7.16] });
    d.visible = false; head.add(d); return d;
  });
  const brows = [-1, 1].map((sx) => { const b = box(4.8, 1.1, 1.2, HAIR, { ...TOY, r: 0.5, at: [sx * 3.2, 8.3, 6.55] }); head.add(b); return b; });
  // three mouths: a cocky grin, a shout, and a wobbly line
  const mouth = grp({ at: [-0.3, 1.9, 5.8], rot: [0.22, 0, 0] });
  const grinPath = (sh) => { sh.moveTo(-3.2, 0.6); sh.quadraticCurveTo(0.6, -0.6, 4.6, 1.6); sh.quadraticCurveTo(3.8, -1.7, 0, -1.5); sh.quadraticCurveTo(-2.6, -1.3, -3.2, 0.6); };
  const lip = cut(grinPath, 0.5, '#3a1030', { rough: 0.5, shadow: false }); lip.scale.set(1.15, 1.3, 1); lip.position.set(-0.1, 0.03, -0.05);
  const grin = bake(grp({}, lip, cut(grinPath, 0.7, '#ffffff', { rough: 0.3, at: [0, 0, 0.2], shadow: false })));
  const shout = bake(grp({}, cut((sh) => { sh.moveTo(-3.4, 1); sh.quadraticCurveTo(0.4, 0.1, 4.4, 1.4); sh.quadraticCurveTo(4.3, -2.8, 0.3, -2.9); sh.quadraticCurveTo(-3.3, -2.7, -3.4, 1); }, 0.5, '#4a1436', { rough: 0.35, shadow: false }),
    cut((sh) => { sh.moveTo(-3, 0.8); sh.quadraticCurveTo(0.4, 0, 4, 1.15); sh.lineTo(3.95, 0.1); sh.quadraticCurveTo(0.4, -0.95, -2.95, -0.15); sh.lineTo(-3, 0.8); }, 0.5, '#ffffff', { rough: 0.3, at: [0, 0, 0.22], shadow: false }),
    ball(1, '#ff7fa0', { rough: 0.5, s: [1.9, 0.95, 0.45], at: [0.4, -2, 0.15], shadow: false })));
  const woozy = bake(grp({}, tube([[-3.2, -0.5, 0.2], [-1.6, 0.4, 0.2], [0.1, -0.8, 0.2], [1.8, 0.4, 0.2], [3.6, -0.4, 0.2]], 0.34, '#4a1436', { rough: 0.4, shadow: false })));
  shout.visible = false; woozy.visible = false;
  mouth.add(grin, shout, woozy); head.add(mouth);
  // the crooked crown
  const crown = grp({ at: [2.4, 13, 0.3], rot: [0, 0, -0.26] });
  crown.add(lathe([[4.5, 0], [5.4, 0], [5.7, 2.8], [4.8, 2.8], [4.5, 0]], GOLD, { ...METAL, seg: 24 }));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    crown.add(grp({ at: [Math.sin(a) * 5.25, 2.6, Math.cos(a) * 5.25], rot: [0, a, 0] }, cone(1.4, 3.6, GOLD, { ...METAL, seg: 10, at: [0, 1.7, 0.15], rot: [0.2, 0, 0] }), ball(0.75, GOLD_L, { ...METAL, seg: 10, at: [0, 3.7, 0.55] })));
  }
  crown.add(ball(1.2, '#ff4fb8', { rough: 0.2, glow: 0.3, seg: 12, at: [0, 1.4, 5.6] }), ball(0.75, '#b77bff', { rough: 0.2, seg: 10, at: [-3.6, 1.4, 4.3] }), ball(0.75, '#b77bff', { rough: 0.2, seg: 10, at: [3.6, 1.4, 4.3] }));
  head.add(bake(crown));
  // for when he is dizzy: stars going round his head, and the last wisps of fizzled power
  const stars = grp({ at: [0, 44.5, 0], rot: [0.2, 0, 0] }), spin = grp();
  const starMat = own(ZAP, { rough: 0.3, glow: 0.9 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU;
    spin.add(grp({ at: [Math.sin(a) * 8.5, 0, Math.cos(a) * 8.5], rot: [0, a, 0] }, star(5, 1.9, 0.92, 0.8, ZAP, { mat: starMat, shadow: false }), star(5, 1.9, 0.92, 0.8, ZAP, { mat: starMat, shadow: false, rot: [0, Math.PI / 2, 0] })));
  }
  spin.add(torus(8.5, 0.13, '#ffe89a', { rough: 0.4, glow: 0.6, rot: [Math.PI / 2, 0, 0], shadow: false }));
  bake(spin); stars.add(spin); stars.visible = false;
  const wisps = [-1, 1].map((sx) => { const w = puffs([[0, 0, 0, 1.2], [sx * 0.9, 1.5, 0.3, 0.85], [-sx * 0.5, 2.6, -0.2, 0.6]], '#b79bdc', { opacity: 0.55, rough: 0.9, seg: 10, shadow: false }); w.visible = false; return w; });
  all.add(stars, ...wisps);
  // the storm wind that he floats on
  const swirl = grp({ at: [0, 0.8, 0] });
  swirl.add(torus(5.4, 0.3, VIO, { arc: 2.3, rough: 0.4, glow: 1.3, rot: [Math.PI / 2, 0, 0], shadow: false }), torus(3.6, 0.26, MAG, { arc: 2, rough: 0.4, glow: 1.2, rot: [Math.PI / 2, 0, 2.6], at: [0, 0.5, 0], shadow: false }),
    torus(6.6, 0.22, LILAC, { arc: 1.4, rough: 0.4, glow: 1.2, rot: [Math.PI / 2, 0, 4.4], at: [0, -0.3, 0], shadow: false }));
  root.add(bake(swirl));

  const blink = blinker(eyes), tint = tinter(root), cur = { ...MP.idle };
  const f = { seed: Math.random() * 20, st: 'idle', since: 9, dz: 0, cr: 0, look: 0, hy: 0 };
  function update(s = {}, dt = 0.016) {
    const t = (s.t || 0) + f.seed;
    const st = s.act === 'cast' || s.act === 'dizzy' ? s.act : s.frame === 2 ? 'cast' : s.frame === 3 ? 'dizzy' : 'idle';
    if (st !== f.st) { f.st = st; f.since = 0; } else f.since += dt;
    // slide towards the pose: a throw starts with a quick wind-up (arm back and high), then the arm shoots forward
    const near = s.flip ? 1 : 0, T = near ? MP : MPM; // (facing right, his left arm is the one nearest the player)
    const P = st === 'cast' ? (f.since < 0.14 ? T.wind : T.cast) : MP[st], q = 1 - Math.exp(-(st === 'cast' ? 24 : 11) * dt);
    for (const n of MK) cur[n] += (P[n] - cur[n]) * q;
    f.dz = ease(f.dz, st === 'dizzy' ? 1 : 0, 8, dt);
    const dz = f.dz, calm = 1 - dz, hov = Math.sin(t * 2.2), fast = clamp(Math.abs(s.vx || 0) / 160, 0, 1) * calm; // (floating along: he leans into it)
    // he hovers; dizzy, he sinks and wobbles about
    all.position.set(Math.sin(t * 2.6) * 1.3 * dz, cur.y + hov * (0.9 - dz * 0.5), 0);
    all.rotation.z = Math.sin(t * 2.6 + 0.8) * 0.12 * dz;
    upper.rotation.set(cur.lean + Math.sin(t * 2.2 + 1) * 0.03 + fast * 0.13, cur.twist, 0);
    legs[0].rotation.set(cur.lgL + Math.sin(t * 2.2 + 0.5) * 0.1 + fast * 0.3, 0, -cur.splay); legs[1].rotation.set(cur.lgR + Math.sin(t * 2.2 + 2) * 0.1 + fast * 0.3, 0, cur.splay);
    // arms, and the orbs of power over his hands
    f.cr -= dt;
    const crackle = f.cr <= 0;
    if (crackle) f.cr = 0.05 + Math.random() * 0.07;
    for (let i = 0; i < 2; i++) {
      const L = i === 0, sx = L ? -1 : 1, o = orbs[i], bob = Math.sin(t * 3 + i * 2.6) * 0.5 * calm;
      aim(arms[i], (L ? cur.hLx : cur.hRx) - sx * SHX, (L ? cur.hLy : cur.hRy) + bob * 0.5 - SHY, L ? cur.hLz : cur.hRz);
      const size = (L ? cur.oLs : cur.oRs) * (1 + Math.sin(t * 4.1 + i) * 0.06);
      o.g.visible = size > 0.2;
      o.g.position.set(sx * SHX + VA.x * ARM + (L ? cur.oLx : cur.oRx), SHY + VA.y * ARM + (L ? cur.oLy : cur.oRy) + bob, VA.z * ARM + (L ? cur.oLz : cur.oRz));
      o.g.scale.setScalar(Math.max(size, 0.01));
      if (crackle) o.bolts.rotation.set(Math.random() * TAU, Math.random() * TAU, Math.random() * TAU);
      o.shellMat.emissiveIntensity = 0.8 + Math.sin(t * 9 + i * 2) * 0.2 + (st === 'cast' && i === near ? 0.7 : 0);
    }
    cape.shape(t, cur.cape + Math.sin(t * 1.7) * 0.06 * calm + fast * 0.3);
    // head: cocky tilt; in a throw he looks where he throws; dizzy, it rolls round and round
    f.hy = ease(f.hy, st === 'idle' ? faceTurn(s, 0.1) : faceTurn(s, 0.32) - cur.twist, 9, dt);
    head.rotation.set(cur.nod + Math.cos(t * 3.1) * 0.1 * dz + Math.sin(t * 1.1) * 0.03, f.hy + Math.sin(t * 0.5) * 0.1 * calm, -0.06 * calm + Math.sin(t * 1.3) * 0.04 + Math.sin(t * 3.1) * 0.22 * dz);
    crown.position.set(cur.crX, cur.crY, 0.3); crown.rotation.z = cur.crR + Math.sin(t * 3.1 + 0.5) * 0.12 * dz;
    brows[0].position.y = cur.bLy; brows[0].rotation.z = cur.bL;
    brows[1].position.y = cur.bRy + Math.sin(t * 1.5) * 0.15 * calm; brows[1].rotation.z = cur.bR;
    grin.visible = st === 'idle'; shout.visible = st === 'cast'; woozy.visible = st === 'dizzy';
    const spiralEyes = st === 'dizzy';
    f.look = ease(f.look, faceTurn(s, 0.4), 6, dt);
    for (let i = 0; i < 2; i++) {
      const ir = eyes[i].userData.iris;
      ir.visible = !spiralEyes; ir.position.x = f.look; spirals[i].visible = spiralEyes; spirals[i].rotation.z = (i ? -1 : 1) * t * 7;
      if (spiralEyes) eyes[i].scale.y = 1;
    }
    if (!spiralEyes) blink(dt);
    stars.visible = dz > 0.3; spin.rotation.y = t * 3.4; stars.scale.setScalar(Math.max(dz, 0.01));
    for (let i = 0; i < 2; i++) { // little puffs of spent power drift up from his hands and fade away
      const c = (t * 0.7 + i * 0.5) % 1, w = wisps[i];
      w.visible = dz > 0.3; w.position.set((i ? 1 : -1) * (9.6 + c * 1.5), 14.5 + c * 7, 1.5); w.scale.setScalar(Math.max((1 - c * 0.75) * dz, 0.01));
    }
    swirl.rotation.y = -t * (2.6 - dz * 1.8); swirl.scale.setScalar(1 - dz * 0.45 + Math.sin(t * 3) * 0.05);
    glow.userData.lamp.strength = (0.8 + Math.sin(t * 7) * 0.1 + (st === 'cast' ? 0.35 : 0)) * (1 - dz * 0.7);
    tint(s.tint);
  }
  update({ t: 0 }, 0.016);
  return { root, update, dispose() { for (const d of spirals) { d.material.map.dispose(); d.material.dispose(); } } };
}

// ---------------------------------------------------------------- his throne: pointy, dark, purple, and a bit silly
function throne() {
  const root = grp(), g = grp({ at: [0, 0, -1.5] });
  root.add(g);
  const tipMat = own(MAG, { rough: 0.25, glow: 0.8, flat: true });
  const cr = { seg: 6, flat: true, rough: 0.26, metal: 0.25 };
  /** One jagged crystal standing on the floor: w is half its width, tipY the height of its point. */
  const crystal = (x, z, w, tipY, col, o = {}) => {
    const sh = tipY - w * 1.75, c = grp({ at: [x, 0, z], rot: [o.tx || 0, o.ry || 0, o.tz || 0] });
    c.add(cyl(w, w * 0.84, sh, col, { ...cr, at: [0, sh / 2, 0] }), cone(w, tipY - sh, col, { ...cr, at: [0, (tipY + sh) / 2, 0] }));
    if (o.glow) { const h = (tipY - sh) * 0.36; c.add(cone(w * 0.4, h * 1.04, MAG, { seg: 6, mat: tipMat, at: [0, tipY - h / 2 + 0.12, 0], shadow: false })); }
    return c;
  };
  g.add(crystal(0.1, -6.8, 5.3, 46.2, '#6238ae', { glow: 1, ry: 0.3 }),
    crystal(-8.3, -5.6, 3.9, 41, '#59329e', { glow: 1, tz: 0.04, ry: 0.1 }), crystal(8.9, -5.6, 3.9, 42.6, '#4b2a8a', { glow: 1, tz: -0.04, ry: 0.5 }),
    crystal(-13.6, -3.2, 2.8, 30, '#4b2a8a', { tz: 0.05 }), crystal(13.9, -3.2, 2.7, 32, '#4b2a8a', { tz: -0.05, ry: 0.4 }),
    crystal(-11.5, 1.2, 3.1, 23.6, '#59329e', { ry: 0.2 }), crystal(11.7, 1.2, 3.1, 23.6, '#4b2a8a', { ry: 0.5 }));
  // the seat: a wide base with a stripe and a star, a cushion, a padded back with a scribbled crown
  g.add(box(25.2, 13.6, 14, '#2e1a52', { ...TOY, r: 2.2, at: [0, 7.6, 0.5] }), box(25.6, 0.8, 14.4, VIO, { ...TOY, r: 0.3, at: [0, 8.6, 0.5] }),
    star(5, 2.3, 1.05, 0.6, MAG, { rough: 0.4, glow: 0.6, at: [0, 4.7, 7.6], shadow: false }));
  g.add(box(20, 5, 12, '#d24be0', { rough: 0.75, r: 2.2, at: [0, 15.9, 1.2] }));
  g.add(box(14, 16.5, 4.2, '#3a2260', { ...TOY, r: 3, at: [0, 25, -4.6] }), box(11.2, 12.6, 1.6, '#b03fd0', { rough: 0.75, r: 2.2, at: [0, 25.3, -2.9] }),
    slab([[-6.3, -2.3], [-7, 5.2], [-3.4, 1.8], [0, 6.4], [3.4, 1.8], [7, 5.2], [6.3, -2.3]].map(([x, y]) => [x * 0.62, y * 0.62]), 0.5, GOLD, { ...METAL, bevel: 0.15, at: [0, 24.9, -1.95], rot: [0, 0, 0.14] }));
  // a game controller left on the cushion
  g.add(grp({ at: [0.8, 19.5, -0.9], rot: [-0.5, 0, 0.1] },
    box(6, 3, 1.3, '#e9e4f5', { ...TOY, r: 0.6 }), ball(1.9, '#e9e4f5', { ...TOY, s: [1, 1.1, 0.5], at: [-2.7, -0.7, 0] }), ball(1.9, '#e9e4f5', { ...TOY, s: [1, 1.1, 0.5], at: [2.7, -0.7, 0] }),
    box(1.7, 0.55, 0.4, INK, { at: [-2.6, 0.1, 0.72] }), box(0.55, 1.7, 0.4, INK, { at: [-2.6, 0.1, 0.72] }),
    ball(0.52, '#ff5a6e', { ...GLOSS, seg: 10, at: [2.1, -0.2, 0.75] }), ball(0.52, '#4fd08a', { ...GLOSS, seg: 10, at: [3.2, 0.6, 0.75] })));
  // a pile of comic books on the floor
  let y = 0;
  [[9.6, 1.7, 6.6, '#4fb6ff', 0.05], [9, 1.5, 6.4, '#ffd23f', -0.12], [8.6, 1.5, 6.2, '#ff6a5a', 0.14], [7.2, 1.6, 5.4, '#8fe06a', -0.32]].forEach(([w, h, d, col, ry], i) => {
    const b = grp({ at: [10.4, y + h / 2, 11.2], rot: [0, ry, 0] }, box(w, h, d, col, { ...TOY, r: 0.25 }), box(w - 0.4, h - 0.6, d - 0.4, '#fffdf2', { rough: 0.9, at: [0.3, 0, 0.3] }));
    if (i === 3) b.add(star(5, 1.2, 0.55, 0.3, '#ffffff', { rough: 0.6, at: [0, h / 2 + 0.05, 0], rot: [-Math.PI / 2, 0, 0], shadow: false }));
    g.add(b); y += h;
  });
  bake(g);
  const glow = lamp('#c05cff', 0.5, 55, { at: [0, 28, 6] });
  root.add(glow);
  function update(s = {}) {
    const p = Math.sin((s.t || 0) * 2.1);
    tipMat.emissiveIntensity = 0.8 + p * 0.35; glow.userData.lamp.strength = 0.5 + p * 0.12;
  }
  return { root, update };
}

export const MODELS = {
  queen: { turn: 'yaw', make: () => queen() },
  cloudling: { turn: 'yaw', make: (k, a) => cloudling(a) },
  cloudkid: { turn: 'yaw', make: () => cloudkid() },
  cloudmom: { turn: 'yaw', make: () => cloudmom() },
  mayhem: { turn: 'yaw', z: 0, make: () => mayhem() },
  grumble: { turn: 'yaw', z: 0, make: () => grumble() },
  zapbat: { turn: 'yaw', yaw: 1.3, z: 0, make: () => zapbat() },
  mayhemthrone: { make: () => throne(), turn: 'none' },
};
