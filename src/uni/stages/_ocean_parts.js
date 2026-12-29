// Scenery of THE OCEAN UNIVERSE (the stage `ocean`), made with the kit: corals and coral houses, kelp, shells, shipwreck
// pieces, glowing deep-sea plants, palace columns, the hat statue, coral hoops, little fish, a whale, the Great Geyser.
// Every maker returns a new group standing on y = 0. The stage builds one of each and puts copies (clones) where it wants.
const TAU = Math.PI * 2;

export const C = {
  sand: '#d6d2a2', sandD: '#b0a878', rock: '#2a6470', rockD: '#17424e', rockL: '#4a8c90', deep: '#131d44', deepL: '#22346a',
  wood: '#6b4a2e', woodD: '#3f2c1c', woodL: '#8f6c46', algae: '#3f9a62', kelp: '#2f9a58', kelpD: '#1f6f46', kelpL: '#86d868',
  gold: '#f5b82e', navy: '#1d2c5a', marble: '#d6ece6', marbleD: '#8fb8b6', pearl: '#fff4e6', iron: '#4a5560', rust: '#a05a34',
  glowT: '#3affd8', glowP: '#c06aff', glowY: '#ffe96a', glowB: '#5ab8ff', glowK: '#ff6ad0', barn: '#cfd2c4', dark: '#1a1226',
};
export const CORAL = ['#ff5a8a', '#ff9a3a', '#ffd23a', '#b06aff', '#3ae0c8', '#ff6ad0', '#ff7a5a', '#6ab0ff'];
export const HAT = [[-55, -4], [-52, 4], [-44, 12], [-32, 21], [-17, 29], [0, 33], [17, 29], [32, 21], [44, 12], [52, 4], [55, -4], [40, -9], [20, -6], [0, -5], [-20, -6], [-40, -9]];

export function makeParts(k) {
  const limb = (L, r, col, tip) => k.grp({}, k.cyl(r * 0.7, r, L, col, { seg: 6, at: [0, L / 2, 0] }), k.ball(r * 1.15, tip, { seg: 6, at: [0, L, 0] }));

  // ---------------------------------------------------------------- corals (20 to 50 tall)
  function branchCoral(col, v = 0) {
    const tip = k.lighten(col, 0.5), g = k.grp({}, k.cyl(4.5, 7, 14, col, { seg: 7, at: [0, 7, 0] }));
    [[0.55, 0.1], [-0.6, 0.35], [0.15, -0.65], [-0.2, 0.6], [0.05, -0.05]].forEach(([tz, tx], i) => {
      const L = 20 + ((i * 7 + v * 5) % 14), b = limb(L, 3.4, col, tip); k.place(b, { at: [0, 12, 0], rot: [tx, 0, tz] });
      const twig = limb(L * 0.55, 2.2, col, tip); k.place(twig, { at: [0, L * 0.55, 0], rot: [tx * 0.8 + 0.3, 0, tz > 0 ? 0.7 : -0.7] }); b.add(twig); g.add(b);
    });
    return g;
  }
  function brainCoral(col) {
    const g = k.grp({}, k.ball(16, col, { seg: 10, s: [1, 0.72, 1], at: [0, 9, 0], rough: 0.9 }));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.add(k.ball(5, k.lighten(col, 0.3), { seg: 6, s: [1, 0.5, 1], at: [Math.cos(a) * 9, 17 - (i % 2) * 3, Math.sin(a) * 9] })); }
    return g;
  }
  function tubeCoral(col, v = 0) {
    const g = k.grp({}), dk = k.darken(col, 0.55);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + v, R = i ? 9 : 0, r = 4 + ((i + v) % 3), h = 16 + ((i * 5 + v * 3) % 5) * 5, x = Math.cos(a) * R, z = Math.sin(a) * R;
      g.add(k.cyl(r, r * 0.75, h, col, { seg: 8, at: [x, h / 2, z] }), k.cyl(r * 0.72, r * 0.72, 1, dk, { seg: 8, at: [x, h + 0.2, z] }));
    }
    return g;
  }
  function fanCoral(col) {
    return k.grp({}, k.cyl(2.4, 3.4, 12, k.darken(col, 0.3), { seg: 6, at: [0, 6, 0] }),
      k.slab([[0, 0], [-14, 10], [-22, 26], [-16, 40], [0, 46], [16, 40], [22, 26], [14, 10]], 2.4, col, { round: true, at: [0, 9, 0] }),
      k.slab([[0, 0], [-8, 9], [-12, 20], [0, 30], [12, 20], [8, 9]], 3.4, k.lighten(col, 0.35), { round: true, at: [0, 12, 0] }));
  }
  function tableCoral(col) {
    return k.grp({}, k.cyl(4, 7, 16, k.darken(col, 0.25), { seg: 7, at: [0, 8, 0] }), k.cyl(24, 15, 5, col, { seg: 12, at: [0, 18, 0] }), k.cyl(25, 25, 1.4, k.lighten(col, 0.4), { seg: 12, at: [0, 21, 0] }));
  }
  function anemone(col) {
    const g = k.grp({}, k.cyl(8, 10, 8, k.darken(col, 0.3), { seg: 9, at: [0, 4, 0] })), tip = k.lighten(col, 0.5);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, lean = i % 3 ? 0.55 : 0.2; const t = k.grp({ at: [Math.cos(a) * 4, 7, Math.sin(a) * 4], rot: [Math.sin(a) * lean, 0, -Math.cos(a) * lean] }, k.cap(1.8, 10, col, { at: [0, 6, 0] }), k.ball(2.4, tip, { seg: 6, glow: 1.1, at: [0, 13, 0] })); g.add(t); }
    return g;
  }
  /** A little coral house (45 tall): round walls, a dome roof with spots, a round door and two lit windows. */
  function coralHouse(col, roof) {
    const wall = k.lighten(col, 0.6), g = k.grp({}, k.cyl(15, 18, 26, wall, { seg: 10, at: [0, 13, 0] }), k.ball(20, roof, { seg: 10, s: [1, 0.78, 1], at: [0, 26, 0] }));
    g.add(k.ball(6, C.dark, { seg: 8, s: [1, 1.35, 0.4], at: [0, 7, 16.5] }), k.torus(6.4, 1.3, col, { at: [0, 8.4, 17.6], s: [1, 1.3, 1] }));
    for (const sx of [-1, 1]) g.add(k.ball(3.6, C.glowY, { seg: 8, glow: 1.8, s: [1, 1, 0.4], at: [sx * 10.5, 17, 12.4] }));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.4; g.add(k.ball(4, k.lighten(roof, 0.45), { seg: 6, s: [1, 0.45, 1], at: [Math.cos(a) * 12, 37 - (i % 2) * 2, Math.sin(a) * 12] })); }
    g.add(k.cyl(2.6, 3.2, 12, col, { seg: 6, at: [8, 42, -5] }), k.ball(2.4, '#dffaff', { seg: 6, at: [9, 52, -5], rough: 0.2 }), k.ball(1.6, '#dffaff', { seg: 6, at: [7, 58, -4], rough: 0.2 }));
    return g;
  }
  /** A coral tower (80 tall) with a pointed shell roof. */
  function coralTower(col, roof) {
    const wall = k.lighten(col, 0.6), g = k.grp({}, k.cyl(11, 15, 56, wall, { seg: 10, at: [0, 28, 0] }), k.cone(18, 26, roof, { seg: 10, at: [0, 68, 0] }), k.ball(3, C.glowY, { seg: 6, glow: 1.6, at: [0, 82, 0] }));
    g.add(k.ball(5, C.dark, { seg: 8, s: [1, 1.4, 0.4], at: [0, 7, 14] }));
    [[0, 26], [0, 44], [2.2, 34]].forEach(([a, y]) => g.add(k.ball(3, C.glowY, { seg: 6, glow: 1.8, s: [1, 1.2, 1], at: [Math.sin(a) * 12, y, Math.cos(a) * 12] })));
    g.add(k.cyl(16, 16, 3, col, { seg: 10, at: [0, 55, 0] }));
    return g;
  }

  // ---------------------------------------------------------------- kelp
  const leaf = (col, x, y, z, a, s = 1) => k.cone(5 * s, 17 * s, col, { seg: 4, s: [1, 1, 0.22], at: [x, y, z], rot: [0.9 * Math.cos(a), a, 0.9 * Math.sin(a)] });
  /** A clump of three still kelp stalks, about h tall. */
  function kelp(h = 120, v = 0) {
    const g = k.grp({});
    for (let s = 0; s < 3; s++) {
      const hh = h * (1 - s * 0.24), ox = [0, 9, -7][s], oz = [0, -6, 8][s], pts = [];
      for (let i = 0; i <= 6; i++) pts.push([ox + Math.sin(i * 1.1 + v + s) * 5, (i / 6) * hh, oz + Math.cos(i * 0.9 + v * 2 + s) * 4]);
      g.add(k.tube(pts, 2.1, s ? C.kelpD : C.kelp, { seg: 10 }));
      for (let y = 16, j = 0; y < hh; y += 15, j++) { const q = y / hh * 6, i0 = Math.min(5, Math.floor(q)); g.add(leaf(j % 2 ? C.kelpL : C.kelp, pts[i0][0], y, pts[i0][2], j * 2.4 + s)); }
    }
    return g;
  }
  /** A kelp stalk that sways: a chain of pieces, each one a child of the one below. Returns { root, segs }. */
  function liveKelp(n = 6, L = 26) {
    const root = k.grp({}), segs = []; let parent = root;
    for (let i = 0; i < n; i++) {
      const sgm = k.grp({ at: [0, i ? L : 0, 0] }), st = k.grp({}, k.cyl(2.2 - i * 0.2, 2.6 - i * 0.2, L, i % 2 ? C.kelpL : C.kelp, { seg: 6, at: [0, L / 2, 0] }), leaf(i % 2 ? C.kelpL : C.kelp, 2, L * 0.35, 0, i * 2.1, 1.3), leaf(i % 2 ? C.kelpL : C.kelp, -2, L * 0.8, 0, i * 2.1 + 3, 1.3));
      k.bake(st); sgm.add(st); parent.add(sgm); parent = sgm; segs.push(sgm);
    }
    return { root, segs };
  }

  // ---------------------------------------------------------------- shells, rocks, starfish
  /** A giant clam (70 wide) with its lid `open` (radians) and a pearl inside. */
  function clam(col = '#b89ad8', open = 0.8, pearl = true) {
    const g = k.grp({}), lid = k.grp({ at: [0, 13, -24], rot: [-open, 0, 0] });
    g.add(k.ball(34, col, { seg: 12, s: [1, 0.36, 0.86], at: [0, 9, 0] }), k.ball(30, k.lighten(col, 0.55), { seg: 10, s: [1, 0.2, 0.84], at: [0, 14, 0] }));
    lid.add(k.ball(34, col, { seg: 12, s: [1, 0.36, 0.86], at: [0, 5, 24] }));
    for (let i = -2; i <= 2; i++) lid.add(k.cap(2.4, 40, k.darken(col, 0.2), { at: [i * 11, 13 - Math.abs(i) * 2.4, 24], rot: [Math.PI / 2, 0, 0] }));
    g.add(lid);
    if (pearl) g.add(k.ball(9, C.pearl, { seg: 12, glow: 1.7, at: [0, 22, 3] }));
    return g;
  }
  function spiralShell(col = '#ffb48a') {
    const g = k.grp({}), lt = k.lighten(col, 0.4);
    [[0, 15, 0, 16], [13, 22, 3, 11], [20, 31, 5, 7.5], [23, 38, 6, 4.6]].forEach(([x, y, z, r], i) => g.add(k.ball(r, i % 2 ? lt : col, { seg: 9, at: [x, y, z] })));
    g.add(k.ball(8, C.dark, { seg: 8, s: [1, 1, 0.5], at: [-9, 11, 9] }));
    return g;
  }
  function starfish(col = '#ff8a4a') {
    const g = k.grp({}, k.ball(5, col, { seg: 6, s: [1, 0.4, 1], at: [0, 1.6, 0] }));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.add(k.cone(3.6, 14, col, { seg: 5, s: [1, 1, 0.45], at: [-Math.sin(a) * 8, 1.6, Math.cos(a) * 8], rot: [Math.PI / 2, 0, a] })); }
    return g;
  }
  function rock(col = C.rock, v = 0) {
    const g = k.grp({}, k.ball(22, col, { seg: 7, flat: true, s: [1.25, 0.8, 1], at: [0, 12, 0] }));
    g.add(k.ball(14, k.darken(col, 0.2), { seg: 6, flat: true, s: [1, 0.8, 1.2], at: [18 - v * 9, 8, 9] }), k.ball(11, k.lighten(col, 0.15), { seg: 6, flat: true, at: [-16, 6, -8 + v * 6] }));
    if (v) g.add(k.ball(6, C.algae, { seg: 6, s: [1, 0.4, 1], at: [-3, 28, 2] }));
    return g;
  }
  /** A tall rock to hide behind (100 tall, about 56 across). */
  function bigRock() {
    return k.grp({}, k.cyl(34, 52, 96, C.rock, { seg: 7, flat: true, at: [0, 48, 0] }), k.ball(36, C.rockL, { seg: 7, flat: true, s: [1, 0.5, 1], at: [0, 96, 0] }),
      k.ball(22, C.rockD, { seg: 6, flat: true, at: [40, 14, 12] }), k.ball(8, C.algae, { seg: 6, s: [1, 0.4, 1], at: [-6, 114, 4] }), k.ball(9, CORAL[5], { seg: 6, s: [1, 0.6, 1], at: [14, 108, -8] }));
  }

  // ---------------------------------------------------------------- shipwrecks
  /** Half a broken hull, lying along z: len long, about w wide and h tall. */
  function hull(len = 240, w = 90, h = 62) {
    const g = k.grp({}, k.box(w * 0.5, 8, len, C.woodD, { at: [0, 4, 0] }));
    for (const sx of [-1, 1]) {
      g.add(k.box(8, h, len, C.wood, { at: [sx * (w * 0.36), h * 0.5, 0], rot: [0, 0, -sx * 0.32] }));
      g.add(k.box(5, 5, len * 0.98, C.woodL, { at: [sx * (w * 0.36 + h * 0.16), h * 0.98, 0] }));
      for (let z = -len / 2 + 30; z < len / 2; z += 52) g.add(k.ball(5.5, C.dark, { seg: 6, s: [0.4, 1, 1], at: [sx * (w * 0.36 + h * 0.09), h * 0.62, z] }));
    }
    for (let z = -len / 2 + 16; z < len / 2; z += 40) g.add(k.box(w * 0.82, 5, 6, C.woodL, { at: [0, 12, z] }));
    g.add(k.box(w * 0.7, h * 0.8, 7, C.wood, { at: [0, h * 0.4, -len / 2 + 4] }));
    [[-1, 0.3], [0, -0.2], [1, 0.45]].forEach(([i, r]) => g.add(k.box(9, h * 0.7, 5, C.woodL, { at: [i * w * 0.2, h * 0.3, len / 2 + 4], rot: [r, 0, i * 0.2] }))); // the broken end
    g.add(k.ball(12, C.algae, { seg: 6, s: [1, 0.3, 1.6], at: [w * 0.3, h * 0.9, len * 0.2] }), k.ball(10, C.algae, { seg: 6, s: [1, 0.3, 1.4], at: [-w * 0.34, h * 0.85, -len * 0.25] }));
    return g;
  }
  /** A mast (h tall) with a crow's nest and a ragged sail. */
  function mast(h = 170) {
    return k.grp({}, k.cyl(3, 5.5, h, C.woodL, { seg: 7, at: [0, h / 2, 0] }), k.cyl(15, 11, 10, C.wood, { seg: 9, at: [0, h * 0.78, 0] }), k.box(96, 4.5, 4.5, C.wood, { at: [0, h * 0.62, 0] }),
      k.slab([[-44, 0], [44, 0], [40, -30], [26, -52], [14, -34], [0, -60], [-18, -40], [-30, -56], [-42, -28]], 1.2, '#d6dcc8', { at: [0, h * 0.6, 3], rough: 0.9 }), k.cone(4, 12, '#e2473d', { seg: 4, s: [1, 1, 0.2], at: [8, h - 3, 0], rot: [0, 0, -Math.PI / 2] }));
  }
  function anchor() {
    return k.grp({ rot: [0, 0, 0.35] }, k.cyl(3.2, 3.2, 56, C.iron, { seg: 7, at: [0, 34, 0], metal: 0.5, rough: 0.5 }), k.torus(8, 2.6, C.iron, { at: [0, 68, 0], metal: 0.5 }), k.box(34, 4.5, 4.5, C.iron, { at: [0, 54, 0] }),
      k.torus(22, 3.6, C.iron, { arc: Math.PI, rot: [0, 0, Math.PI], at: [0, 26, 0], metal: 0.5 }), k.cone(6, 12, C.rust, { seg: 4, at: [-22, 30, 0] }), k.cone(6, 12, C.rust, { seg: 4, at: [22, 30, 0] }));
  }
  function chest() {
    const g = k.grp({}, k.box(30, 16, 20, C.wood, { r: 2, at: [0, 8, 0] }), k.box(31, 3, 21, C.gold, { at: [0, 15, 0], metal: 0.6, rough: 0.35 }));
    g.add(k.grp({ at: [0, 16, -10], rot: [-0.9, 0, 0] }, k.box(30, 8, 20, C.woodL, { r: 3, at: [0, 4, 10] })));
    for (const [x, z] of [[-8, 0], [0, 3], [7, -2], [-2, -4]]) g.add(k.ball(4, C.gold, { seg: 6, glow: 1.2, at: [x, 18, z] }));
    return g;
  }
  function barrel() { return k.grp({}, k.cyl(9, 9, 24, C.wood, { seg: 9, at: [0, 12, 0] }), k.cyl(10, 10, 2.4, C.iron, { seg: 9, at: [0, 6, 0] }), k.cyl(10, 10, 2.4, C.iron, { seg: 9, at: [0, 18, 0] })); }
  /** Barnacles: a patch of little grey volcano shapes (about r across). */
  function barnacles(r = 40, n = 12, rnd = Math.random) {
    const g = k.grp({});
    for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r, s = 6 + rnd() * 9; g.add(k.cyl(s * 0.4, s, s * 0.9, C.barn, { seg: 6, at: [Math.cos(a) * d, Math.sin(a) * d, 0], rot: [Math.PI / 2, 0, 0] })); }
    return g;
  }

  // ---------------------------------------------------------------- the deep: glowing plants
  function glowPlant(col = C.glowT, h = 46) {
    const g = k.grp({}, k.tube([[0, 0, 0], [4, h * 0.4, 2], [-3, h * 0.75, -2], [2, h, 0]], 1.7, '#1f5a66', { seg: 8 }), k.ball(h * 0.17, col, { seg: 10, glow: 2.3, at: [2, h + h * 0.12, 0] }));
    for (const [x, y, z] of [[5, h * 0.4, 3], [-5, h * 0.72, -3], [6, h * 0.2, -4]]) g.add(k.ball(2.2, col, { seg: 6, glow: 2, at: [x, y, z] }));
    g.add(k.cone(7, 12, '#1f5a66', { seg: 5, s: [1, 1, 0.3], at: [-5, 5, 2], rot: [0, 0, 0.7] }), k.cone(7, 12, '#1f5a66', { seg: 5, s: [1, 1, 0.3], at: [6, 5, -1], rot: [0, 0, -0.7] }));
    return g;
  }
  function glowTubes(col = C.glowP) {
    const g = k.grp({});
    [[0, 0, 30], [9, 4, 20], [-8, 5, 24], [3, -9, 15], [-5, -8, 34]].forEach(([x, z, h]) => g.add(k.cyl(2.6, 3.2, h, '#2a2a5a', { seg: 6, at: [x, h / 2, z] }), k.ball(4, col, { seg: 6, glow: 2.2, at: [x, h + 2, z] })));
    return g;
  }
  /** A shaft of light coming down from the surface (see-through). */
  function lightShaft(h = 1500) { return k.grp({ rot: [0.05, 0, 0.16] }, k.cyl(26, 120, h, '#c8fff4', { open: true, opacity: 0.075, glow: 0.55, seg: 10, shadow: false, at: [0, h / 2 - 30, 0] })); }

  // ---------------------------------------------------------------- the Sunken Palace
  function column(h = 170, broken = false) {
    const g = k.grp({}, k.box(34, 8, 34, C.marbleD, { at: [0, 4, 0] }), k.cyl(11, 12.5, h, C.marble, { seg: 10, at: [0, 8 + h / 2, 0] }), k.cyl(13.5, 13.5, 4, C.gold, { seg: 10, at: [0, 14, 0], metal: 0.6, rough: 0.35 }));
    if (broken) g.add(k.cyl(11, 11, 46, C.marble, { seg: 10, at: [34, 11, 12], rot: [Math.PI / 2, 0, 0.5] }), k.ball(8, C.algae, { seg: 6, s: [1, 0.35, 1], at: [0, h + 9, 0] }));
    else g.add(k.cyl(13.5, 13.5, 4, C.gold, { seg: 10, at: [0, h + 2, 0], metal: 0.6, rough: 0.35 }), k.box(36, 9, 36, C.marbleD, { at: [0, h + 12, 0] }), k.ball(8, C.glowT, { seg: 8, glow: 1.8, at: [0, h + 25, 0] }));
    return g;
  }
  /** The admiral's hat, 110 wide, standing up (it faces +z). */
  function hat(s = 1) {
    return k.grp({ s }, k.slab(HAT, 17, C.navy, { bevel: 2.5, rough: 0.6 }), k.slab(HAT.map(([x, y]) => [x * 1.045, y * 1.07 + 0.6]), 7, C.gold, { bevel: 1.5, metal: 0.6, rough: 0.35 }),
      k.ball(6, '#e2473d', { seg: 8, s: [1, 1, 0.5], at: [0, 11, 10.5] }), k.ball(8.5, C.gold, { seg: 8, s: [1, 1, 0.3], at: [0, 11, 9], metal: 0.6, rough: 0.35 }));
  }
  /** A statue of... the hat. On a pedestal (95 tall). */
  function hatStatue() {
    return k.grp({}, k.box(64, 10, 64, C.marbleD, { at: [0, 5, 0] }), k.box(50, 36, 50, C.marble, { at: [0, 28, 0] }), k.box(58, 6, 58, C.gold, { at: [0, 49, 0], metal: 0.6, rough: 0.35 }), k.grp({ at: [0, 62, 0] }, hat(0.8)));
  }
  /** A hoop of coral, standing up (it faces +z): R is its radius; its lowest part is under the sand. */
  function hoop(R = 150, col = CORAL[0]) {
    const g = k.grp({}, k.torus(R, 15, col, { at: [0, R * 0.8, 0] })), lt = k.lighten(col, 0.45);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; if (Math.sin(a) * R + R * 0.8 < 6) continue; g.add(k.ball(11 + (i % 3) * 3, i % 2 ? lt : col, { seg: 6, at: [Math.cos(a) * R, R * 0.8 + Math.sin(a) * R, (i % 2 ? 8 : -8)] })); }
    return g;
  }

  // ---------------------------------------------------------------- living things that are only scenery
  /** A school of n little fish, all swimming towards +z, joined into one shape. */
  function school(n, col, spread, rnd) {
    const g = k.grp({}), lt = k.lighten(col, 0.5);
    for (let i = 0; i < n; i++) {
      const x = (rnd() - 0.5) * spread, y = (rnd() - 0.5) * spread * 0.45, z = (rnd() - 0.5) * spread * 1.3, s = 0.8 + rnd() * 0.6;
      g.add(k.ball(4.5, col, { seg: 6, s: [0.45 * s, 0.75 * s, 1.5 * s], at: [x, y, z] }), k.cone(3.6, 6, lt, { seg: 4, s: [0.3 * s, s, s], at: [x, y, z - 8.5 * s], rot: [Math.PI / 2, 0, 0] }));
    }
    return k.bake(g);
  }
  /** A whale, about 480 long, swimming towards +z. */
  function whale() {
    const col = '#2c4c70', g = k.grp({}, k.ball(100, col, { seg: 14, s: [0.44, 0.42, 1.6] }), k.ball(96, '#a8cade', { seg: 12, s: [0.4, 0.3, 1.45], at: [0, -14, 8] }));
    g.add(k.cone(34, 170, col, { seg: 9, at: [0, 4, -215], rot: [-Math.PI / 2, 0, 0] }));
    g.add(k.slab([[0, 0], [-60, -26], [-72, -6], [-30, 10], [0, 4], [30, 10], [72, -6], [60, -26]], 8, col, { at: [0, 4, -290], rot: [Math.PI / 2, 0, 0], bevel: 2 }));
    for (const sx of [-1, 1]) g.add(k.ball(44, col, { seg: 8, s: [1, 0.12, 0.42], at: [sx * 58, -22, 60], rot: [0, -sx * 0.5, sx * 0.45] }), k.ball(4.5, '#0c1422', { seg: 6, at: [sx * 37, 6, 112] }));
    return k.bake(g);
  }
  /** The Great Geyser: a crater with a glowing ring and a pillar of bubbles that goes up through the top of the sea. */
  function geyser() {
    return k.grp({}, k.lathe([[170, 0], [140, 26], [86, 40], [70, 34], [60, 12], [0, 8]], C.rockL, { seg: 20, rough: 0.9 }), k.torus(74, 6, C.glowT, { glow: 2.2, rot: [Math.PI / 2, 0, 0], at: [0, 40, 0] }),
      k.cyl(40, 62, 3000, '#bff4ff', { open: true, opacity: 0.2, glow: 1.2, seg: 14, shadow: false, at: [0, 1500, 0] }), k.cyl(16, 30, 3000, '#ffffff', { open: true, opacity: 0.28, glow: 1.8, seg: 10, shadow: false, at: [0, 1500, 0] }));
  }

  return { branchCoral, brainCoral, tubeCoral, fanCoral, tableCoral, anemone, coralHouse, coralTower, kelp, liveKelp, clam, spiralShell, starfish, rock, bigRock,
    hull, mast, anchor, chest, barrel, barnacles, glowPlant, glowTubes, lightShaft, column, hat, hatStatue, hoop, school, whale, geyser };
}
