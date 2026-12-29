// Scenery of THE UNIVERSE OF EVIL (the stage `evil`), made with the kit: thorn trees, jagged spires, grumpy little houses,
// statues of the emperor, signs, castle towers, his throne, the black sun. Everything is built at one fixed size (so that
// the shapes are shared) and scaled where it is put.
const TAU = Math.PI * 2;

export const C = {
  thorn: '#1d1226', thorn2: '#2c1a36', red: '#e0262f', ember: '#ff5a14', lava: '#ff5a14', lavaHot: '#ffc23a', crust: '#2a1410',
  rock: '#2a1d33', rockL: '#463056', stone: '#6c6584', stoneD: '#4a445e', wall: '#3b3350', wallD: '#2a243a', door: '#15101c',
  roofR: '#8a2230', roofP: '#5b2c86', roofG: '#3f4a36', eyeO: '#ffb030', eyeP: '#c05cff', eyeG: '#9dff5a',
  castle: '#1b1724', castleL: '#2c2638', trim: '#7a2ad0', gold: '#d0a53c', iron: '#2b2a36', sign: '#241a2c', bone: '#efe4c8', slab: '#5a5068', slabD: '#3d3548',
};

export function makeParts(k) {
  const THREE = k.THREE, UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3();
  /** A spike that starts at `base` and points along `dir`. */
  const spike = (base, dir, r, len, color, o = {}) => {
    const m = k.cone(r, len, color, { seg: 5, ...o }), l = Math.hypot(dir[0], dir[1], dir[2]) || 1;
    D.set(dir[0] / l, dir[1] / l, dir[2] / l); m.quaternion.setFromUnitVectors(UP, D);
    m.position.set(base[0] + D.x * len / 2, base[1] + D.y * len / 2, base[2] + D.z * len / 2); return m;
  };

  // ---------------------------------------------------------------- thorn trees (40 tall) and thorn bushes (16 tall)
  const TREE = [
    [[0.7, 0.5, 0.2], [-0.6, 0.7, 0.3], [0.1, 0.6, -0.8], [-0.2, 1, 0.1]],
    [[0.8, 0.3, -0.3], [-0.7, 0.4, -0.2], [0.2, 0.8, 0.7], [-0.3, 0.5, 0.8]],
    [[0.5, 0.9, 0], [-0.8, 0.5, 0.4], [0.1, 0.4, -0.9]],
  ];
  function thornTree(v = 0) {
    const g = k.grp({}, k.cyl(1.4, 4.4, 40, C.thorn, { seg: 6, at: [0, 20, 0] }));
    TREE[v % TREE.length].forEach((d, i) => {
      const y = 15 + i * 6.5, l = Math.hypot(d[0], d[1], d[2]);
      g.add(spike([0, y, 0], d, 2.6, 24, C.thorn2));
      g.add(spike([d[0] / l * 21, y + d[1] / l * 21, d[2] / l * 21], d, 1.5, 8, C.red, { glow: 1.1 }));
    });
    g.add(spike([0, 38, 0], [0.1, 1, 0], 1.6, 9, C.red, { glow: 1.1 }));
    return g;
  }
  const BUSH = [[1, 0.5, 0], [-0.9, 0.6, 0.3], [0.2, 0.7, 1], [-0.1, 0.6, -1], [0.6, 1, -0.5], [-0.5, 1.1, 0.5]];
  function thornBush() {
    const g = k.grp({});
    BUSH.forEach((d) => { const l = Math.hypot(d[0], d[1], d[2]); g.add(spike([0, 0, 0], d, 2.2, 16, C.thorn2)); g.add(spike([d[0] / l * 14, d[1] / l * 14, d[2] / l * 14], d, 1.2, 5, C.red, { glow: 1.1 })); });
    return g;
  }

  // ---------------------------------------------------------------- jagged spires of rock (100 tall)
  function spire(v = 0) {
    const g = k.grp({}, k.cone(22, 100, C.rock, { seg: 5, flat: true, at: [0, 50, 0] }));
    g.add(spike([10, 0, 4], [0.45, 1, 0.1], 13, 62, C.rockL, { flat: true }));
    if (v % 3 !== 0) g.add(spike([-11, 0, -5], [-0.5, 1, -0.2], 11, 50, C.rock, { flat: true }));
    if (v % 2) g.add(spike([0, 0, 12], [0.1, 1, 0.6], 9, 40, C.rockL, { flat: true }));
    return g;
  }
  /** A flat-topped stone to stand on, w × h × d (h down from y = 0), a little rough round the edge. */
  function slabLook(w, h, d) {
    return k.grp({}, k.box(w, h, d, C.slab, { at: [0, -h / 2, 0], r: 5 }), k.box(w * 0.86, 3, d * 0.86, C.slabD, { at: [0, 0.2, 0], r: 1.4 }), k.box(w * 0.3, 3.4, d * 0.07, C.ember, { at: [w * 0.1, 0.4, d * 0.2], glow: 1.2 }), k.box(w * 0.07, 3.4, d * 0.34, C.ember, { at: [-w * 0.24, 0.4, -d * 0.1], glow: 1.2 }));
  }

  // ---------------------------------------------------------------- grumpy little houses: the windows are angry eyes, the door a frown
  const HS = [[34, 26, 30], [42, 32, 36], [28, 34, 28], [50, 30, 40]];
  const pyr = (color) => k.cone(0.9, 1, color, { seg: 4, flat: true, rot: [0, Math.PI / 4, 0], at: [0, 0.5, 0] });
  function house(v = 0, roof = C.roofR, eye = C.eyeO) {
    const [w, h, d] = HS[v % HS.length], rh = h * 0.75;
    const g = k.grp({}, k.box(w, h, d, C.wall, { at: [0, h / 2, 0], r: 1.2 }), k.grp({ at: [0, h - 0.5, 0], s: [w * 0.84, rh, d * 0.84] }, pyr(roof)));
    for (const sx of [-1, 1]) g.add(k.box(w * 0.2, h * 0.15, 1.2, eye, { glow: 1.8, at: [sx * w * 0.23, h * 0.64, d / 2 + 0.2], rot: [0, 0, sx * 0.38] }));
    g.add(k.box(w * 0.24, h * 0.4, 1.2, C.door, { at: [0, h * 0.2, d / 2 + 0.2] }), k.box(w * 0.34, h * 0.05, 1.6, C.door, { at: [0, h * 0.42, d / 2 + 0.3] }));
    g.add(k.box(w * 0.13, h * 0.5, w * 0.13, C.wallD, { at: [w * 0.26, h + rh * 0.42, -d * 0.1], rot: [0, 0, -0.14] }));
    return g;
  }
  function houseSize(v) { const [w, h, d] = HS[v % HS.length]; return [w, h + h * 0.3, d]; }

  /** The evil school: long, with a crooked bell tower. 110 wide, 46 tall (the tower 86), 60 deep. Faces +z. */
  function school() {
    const g = k.grp({}, k.box(110, 40, 60, C.wall, { at: [0, 20, 0], r: 1.5 }), k.grp({ at: [0, 39.5, 0], s: [94, 26, 52] }, pyr(C.roofP)));
    for (let i = -2; i <= 2; i++) if (i) g.add(k.box(11, 12, 1.2, C.eyeG, { glow: 1.6, at: [i * 20, 24, 30.3], rot: [0, 0, i < 0 ? -0.3 : 0.3] }));
    g.add(k.box(18, 26, 1.4, C.door, { at: [0, 13, 30.4] }));
    g.add(k.box(22, 60, 22, C.wallD, { at: [-40, 46, -6], rot: [0, 0, 0.07] }), k.grp({ at: [-43, 75, -6], s: [20, 22, 20] }, pyr(C.roofR)), k.ball(5, C.gold, { at: [-42, 64, 6], metal: 0.6, rough: 0.3 }));
    return g;
  }
  /** The evil bakery: a fat house with a smoking chimney and a huge burnt cookie over the door. 60 × 58 × 46. Faces +z. */
  function bakery() {
    const g = k.grp({}, k.box(60, 34, 46, C.wall, { at: [0, 17, 0], r: 1.5 }), k.grp({ at: [0, 33.5, 0], s: [52, 24, 40] }, pyr(C.roofG)));
    for (const sx of [-1, 1]) g.add(k.box(12, 6, 1.2, C.eyeO, { glow: 1.8, at: [sx * 18, 15, 23.3], rot: [0, 0, sx * 0.3] }));
    g.add(k.box(14, 22, 1.4, C.door, { at: [0, 11, 23.4] }));
    g.add(k.cyl(13, 13, 3, '#3a2416', { rot: [Math.PI / 2, 0, 0], at: [0, 38, 25], seg: 14 }));
    for (const [x, y] of [[-6, 41], [5, 43], [1, 35], [-4, 33], [8, 36]]) g.add(k.ball(2.2, '#0e0806', { at: [x, y, 26.6], seg: 8 }));
    g.add(k.box(9, 26, 9, C.wallD, { at: [18, 50, -8] }));
    for (const [x, y, r] of [[19, 68, 6], [23, 78, 8], [20, 90, 10]]) g.add(k.ball(r, '#3a3440', { at: [x, y, -8], seg: 8, rough: 1 }));
    return g;
  }

  // ---------------------------------------------------------------- a statue of the emperor (80 tall), all stone but the crown
  function statue() {
    const g = k.grp({}, k.box(28, 14, 28, C.stoneD, { at: [0, 7, 0], r: 1.5 }), k.cyl(7, 14, 36, C.stone, { seg: 10, at: [0, 32, 0] }), k.ball(8, C.stone, { at: [0, 55, 0], seg: 12 }),
      k.box(26, 30, 2.4, C.stoneD, { at: [0, 34, -8], rot: [0.16, 0, 0] }), k.cyl(8.6, 7.4, 5, C.gold, { seg: 10, at: [0, 63, 0], metal: 0.5, rough: 0.35 }));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.add(k.cone(1.9, 7, C.gold, { seg: 5, at: [Math.sin(a) * 7.4, 68.5, Math.cos(a) * 7.4], metal: 0.5, rough: 0.35 })); }
    g.add(k.cap(3, 18, C.stone, { at: [13, 50, 2], rot: [0, 0, -0.7] }), k.cyl(1.2, 1.2, 36, C.stoneD, { seg: 6, at: [21, 62, 2] }), k.ball(4, C.eyeP, { glow: 1.7, at: [21, 81, 2], seg: 10 }));
    g.add(k.cap(3, 14, C.stone, { at: [-12, 40, 3], rot: [0, 0, 0.5] }));
    for (const sx of [-1, 1]) g.add(k.box(4.6, 1.5, 1, C.red, { glow: 1.6, at: [sx * 3.2, 56.5, 7.4], rot: [0, 0, sx * 0.35] }));
    g.add(k.torus(3.4, 0.9, C.stoneD, { arc: Math.PI, at: [-3.4, 51, 7.6], rot: [0, 0, Math.PI] }), k.torus(3.4, 0.9, C.stoneD, { arc: Math.PI, at: [3.4, 51, 7.6], rot: [0, 0, Math.PI] }));
    return g;
  }

  // ---------------------------------------------------------------- signs
  const words = (text, ink) => (c, W, H) => {
    const lines = text.split('\n'), len = Math.max(...lines.map((l) => l.length)), fs = Math.min(H * 0.8 / lines.length, W * 0.94 / (len * 0.62));
    c.fillStyle = ink; c.font = `900 ${fs}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    lines.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.08));
  };
  /** A big board on two posts, to be read from far away. It FACES +z (turn it to face the way the robot comes from). */
  function board(text, w = 120, h = 50, o = {}) {
    const leg = o.leg ?? 34, g = k.grp({}, k.box(w, h, 4, o.bg || C.sign, { at: [0, leg + h / 2, 0], r: 2 }), k.box(w + 6, 4, 5, C.red, { at: [0, leg + h + 1, 0] }));
    for (const sx of [-1, 1]) g.add(k.box(5, leg + h, 5, C.thorn, { at: [sx * w * 0.36, (leg + h) / 2, -3.4] }), spike([sx * (w / 2 - 4), leg + h + 2, 0], [sx * 0.3, 1, 0], 3, 11, C.thorn2));
    g.add(k.decal(w - 8, h - 8, words(text, o.ink || '#ffe2b0'), { px: o.px || 5, glow: 0.7, at: [0, leg + h / 2, 2.3] }));
    return g;
  }
  /** The NO SMILING sign: a smiley, crossed out. Faces +z. */
  function noSmiling() {
    const g = k.grp({}, k.cyl(30, 30, 4, C.bone, { rot: [Math.PI / 2, 0, 0], at: [0, 74, 0], seg: 24 }), k.box(6, 46, 6, C.thorn, { at: [0, 23, -2] }));
    g.add(k.decal(58, 58, (c, W, H) => {
      c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(W / 2, H / 2, 17, 0, TAU); c.fill();
      c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(W / 2 - 6, H / 2 - 5, 2.3, 0, TAU); c.arc(W / 2 + 6, H / 2 - 5, 2.3, 0, TAU); c.fill();
      c.strokeStyle = '#2a1a10'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.arc(W / 2, H / 2 + 1, 10, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
      c.strokeStyle = '#e0202a'; c.lineWidth = 5; c.beginPath(); c.arc(W / 2, H / 2, 25.5, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(W / 2 - 18, H / 2 - 18); c.lineTo(W / 2 + 18, H / 2 + 18); c.stroke();
    }, { px: 6, glow: 0.5, at: [0, 74, 2.3] }));
    return g;
  }

  // ---------------------------------------------------------------- the castle
  /** A round tower: 60 round its foot, 400 tall to the top of the wall, with a pointed roof (140 more). */
  function tower(roof = C.roofP, eye = C.eyeP) {
    const g = k.grp({}, k.cyl(52, 60, 400, C.castle, { seg: 10, at: [0, 200, 0] }), k.cyl(66, 56, 30, C.castleL, { seg: 10, at: [0, 392, 0] }), k.cone(70, 140, roof, { seg: 10, at: [0, 476, 0] }),
      k.cyl(1.6, 1.6, 44, C.iron, { seg: 5, at: [0, 566, 0] }), k.box(30, 16, 1, C.red, { at: [15, 578, 0] }));
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; for (const y of [150, 250, 340]) g.add(k.box(10, 30, 4, eye, { glow: 1.7, at: [Math.sin(a) * 55, y, Math.cos(a) * 55], rot: [0, a, 0] })); }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; g.add(k.box(18, 20, 10, C.castleL, { at: [Math.sin(a) * 64, 416, Math.cos(a) * 64], rot: [0, a, 0] })); }
    return g;
  }
  /** Teeth for the top of a wall that runs along x: `len` long, the wall `thick`. Stands on y = 0 (the top of the wall). */
  function merlons(len, thick) {
    const g = k.grp({}), n = Math.max(2, Math.round(len / 90));
    for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * (len / n); g.add(k.box(44, 36, thick + 6, C.castleL, { at: [x, 18, 0] })); if (i % 2 === 0) g.add(k.cone(7, 30, C.iron, { seg: 5, at: [x, 51, 0] })); }
    return g;
  }
  /** A long red banner with the emperor's crown on it, to hang on a wall. Faces +z; hangs down from y = 0. */
  function banner(h = 150) {
    const g = k.grp({}, k.box(46, h, 2, C.roofR, { at: [0, -h / 2, 0] }), k.box(52, 5, 4, C.gold, { at: [0, 0, 0], metal: 0.5, rough: 0.4 }), k.cone(23, 26, C.roofR, { seg: 4, at: [0, -h - 11, 0], rot: [Math.PI, Math.PI / 4, 0], s: [1, 1, 0.06] }));
    g.add(k.box(22, 7, 1, C.gold, { at: [0, -h * 0.34, 1.4], glow: 0.5 }));
    for (const x of [-9, 0, 9]) g.add(k.cone(3.6, 11, C.gold, { seg: 4, at: [x, -h * 0.34 + 8, 1.4], glow: 0.5, s: [1, 1, 0.3] }));
    return g;
  }
  /** A stone pillar with a bowl of fire on top (130 tall). */
  function brazier(fire = C.ember) {
    return k.grp({}, k.cyl(13, 17, 110, C.castleL, { seg: 8, at: [0, 55, 0] }), k.cyl(24, 14, 14, C.iron, { seg: 8, at: [0, 117, 0] }), k.cone(15, 34, fire, { seg: 7, glow: 2.2, at: [0, 138, 0] }), k.cone(8, 22, C.lavaHot, { seg: 6, glow: 2.6, at: [3, 134, 2] }));
  }
  /** EMPEROR GRIM's throne: 200 wide, 260 tall, 90 deep, far too big for anybody. Faces +z. */
  function throne() {
    const g = k.grp({}, k.box(200, 44, 90, C.castleL, { at: [0, 22, 0], r: 3 }), k.box(150, 40, 70, C.roofR, { at: [0, 62, 6], r: 6 }), k.box(190, 216, 22, C.castle, { at: [0, 152, -34], r: 3 }), k.box(150, 150, 6, C.roofR, { at: [0, 160, -22], r: 4 }));
    for (const sx of [-1, 1]) g.add(k.box(26, 70, 86, C.castle, { at: [sx * 87, 78, 2], r: 3 }), k.ball(15, C.eyeP, { glow: 1.8, at: [sx * 87, 124, 36], seg: 12 }), spike([sx * 70, 256, -34], [sx * 0.25, 1, 0], 14, 70, C.iron), spike([sx * 30, 258, -34], [sx * 0.1, 1, 0], 11, 50, C.iron));
    g.add(spike([0, 258, -34], [0, 1, 0], 16, 90, C.gold, { metal: 0.5, rough: 0.35 }));
    return g;
  }

  // ---------------------------------------------------------------- the black sun: a cracked black disc with a burning rim (1000 across its middle)
  function blackSun() {
    const g = k.grp({}, k.cyl(500, 500, 8, '#07030c', { rot: [Math.PI / 2, 0, 0], seg: 40, shadow: false }), k.torus(505, 16, '#ff3a1c', { glow: 2.6, shadow: false }), k.torus(540, 30, '#a01a40', { glow: 1.2, opacity: 0.4, shadow: false }));
    const crack = (pts) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay); g.add(k.box(l + 8, 13 - i * 2, 3, '#ff8a2a', { glow: 2.6, shadow: false, at: [(ax + bx) / 2, (ay + by) / 2, -8], rot: [0, 0, Math.atan2(by - ay, bx - ax)] })); } };
    crack([[-60, 60], [40, -30], [10, -170], [130, -300], [100, -430]]); crack([[40, -30], [210, 30], [300, 190], [430, 230]]); crack([[-60, 60], [-230, 30], [-300, -130], [-440, -160]]); crack([[-60, 60], [-20, 240], [-150, 380]]); crack([[210, 30], [330, -90]]);
    g.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.fog = false; } });
    return g;
  }
  /** A far planet with a ring, for the sky. */
  function planet(r, color, ring) {
    const g = k.grp({}, k.ball(r, color, { seg: 24, shadow: false, rough: 1 }), k.torus(r * 1.7, r * 0.09, ring, { shadow: false, rot: [1.2, 0.3, 0], glow: 0.5 }));
    g.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.fog = false; } });
    return g;
  }

  return { spike, thornTree, thornBush, spire, slabLook, house, houseSize, school, bakery, statue, board, noSmiling, tower, merlons, banner, brazier, throne, blackSun, planet };
}
