// Scenery of THE DONUT UNIVERSE (the stage `donut`), made with the kit: sprinkle trees, cupcake hills, lollipop lamps,
// candy canes, waffle-cone houses, whipped-cream peaks, marshmallows, gumdrops, cookies, donut planets...
// Everything is built at one fixed size (so that the shapes are shared) and scaled where it is put.
const TAU = Math.PI * 2;

export const C = {
  pink: '#ff8fc0', pinkL: '#ffb6d9', pinkD: '#f06aa8', choc: '#6e3d22', chocL: '#8a5230', chocD: '#4a2614', caramel: '#f0a83c', caramelL: '#ffd27a',
  mint: '#a8f0d0', mintD: '#74dcb4', cream: '#fff7ee', creamS: '#f1e2d6', dough: '#e2a85c', doughD: '#b87a34', waffle: '#d99a4e', waffleD: '#a86a2a',
  red: '#ff3b5c', white: '#ffffff', jam: '#d81e52', syrup: '#f09a1a', fudge: '#6a2c10', fudgeHot: '#ff7a1c', soda: '#7fe6ff', gold: '#ffd04a', sugar: '#fff4fa', lemon: '#ffe98a', berry: '#c79bff',
};
export const SPR = ['#ff4f6e', '#ffd23f', '#4fd1ff', '#7be36a', '#b47bff', '#ff9a3c', '#ffffff'];

export function makeParts(k) {
  const THREE = k.THREE, PI = Math.PI;

  /** A giant sprinkle standing like a tree (about 42 tall). */
  const sprinkle = (v = 0) => k.grp({}, k.cap(6, 30, SPR[v % SPR.length], { at: [0, 20, 0], rot: [0.1 * ((v % 3) - 1), 0, 0.12 * (((v >> 1) % 3) - 1)], rough: 0.28 }));
  /** A fallen sprinkle, lying down. */
  const sprinkleLog = (v = 0) => k.grp({}, k.cap(6, 30, SPR[v % SPR.length], { at: [0, 6, 0], rot: [PI / 2, 0, 0], rough: 0.28 }));

  /** A cupcake (about 70 tall, 60 wide). */
  function cupcake(v = 0) {
    const fr = [C.cream, C.pinkL, C.mint, C.lemon, C.berry][v % 5], wr = [C.pinkD, '#58b8e8', C.caramel, '#b47bff'][v % 4];
    return k.grp({}, k.cyl(30, 22, 24, wr, { seg: 12, flat: true, at: [0, 12, 0], rough: 0.6 }),
      k.ball(31, fr, { at: [0, 29, 0], s: [1, 0.5, 1], rough: 0.5 }), k.ball(23, fr, { at: [0, 43, 0], s: [1, 0.55, 1], rough: 0.5 }), k.ball(14, fr, { at: [0, 54, 0], s: [1, 0.6, 1], rough: 0.5 }),
      k.ball(6, C.red, { at: [0, 64, 0], glow: 0.5, rough: 0.2 }));
  }
  /** A lollipop lamp post (about 66 tall). */
  function lollipop(v = 0) {
    const c = SPR[v % 6];
    return k.grp({}, k.cyl(1.8, 1.8, 46, C.white, { at: [0, 23, 0], seg: 8 }), k.cyl(13, 13, 4, c, { at: [0, 54, 0], rot: [PI / 2, 0, 0], glow: 1.25, rough: 0.25 }),
      k.torus(7, 1.5, C.white, { at: [0, 54, 2.3] }), k.torus(7, 1.5, C.white, { at: [0, 54, -2.3] }));
  }
  /** A candy-cane tower (about 118 tall). */
  function candyCane() {
    const g = k.grp({});
    for (let i = 0; i < 8; i++) g.add(k.cyl(7, 7, 12, i % 2 ? C.white : C.red, { at: [0, 6 + i * 12, 0], seg: 12, rough: 0.3 }));
    g.add(k.torus(14, 7, C.white, { arc: PI, at: [14, 96, 0], rough: 0.3 }), k.ball(7.2, C.red, { at: [28, 96, 0], rough: 0.3 }), k.ball(7.2, C.red, { at: [14, 110, 0], s: [1.3, 1, 1], rough: 0.3 }));
    return g;
  }
  /** A waffle-cone house (about 72 tall, 54 wide). The door faces +z. */
  function waffleHouse(v = 0) {
    const sc = [C.pinkL, C.mint, C.lemon, C.berry, C.cream][v % 5];
    return k.grp({}, k.cyl(20, 21, 22, C.cream, { at: [0, 11, 0], seg: 14 }), k.cone(27, 40, C.waffle, { at: [0, 42, 0], seg: 10, flat: true, rough: 0.7 }),
      k.torus(19.5, 1.6, C.waffleD, { rot: [PI / 2, 0, 0], at: [0, 33, 0] }), k.torus(11.5, 1.5, C.waffleD, { rot: [PI / 2, 0, 0], at: [0, 45, 0] }),
      k.ball(10, sc, { at: [0, 64, 0], rough: 0.45 }), k.ball(3, C.red, { at: [0, 75, 0], glow: 0.5 }),
      k.box(9, 14, 2, C.choc, { at: [0, 7, 20.4], r: 1 }), k.ball(3.2, '#fff2a0', { at: [-11, 14, 17], glow: 1.7 }), k.ball(3.2, '#fff2a0', { at: [11, 14, 17], glow: 1.7 }));
  }
  /** A swirl of whipped cream (about 84 tall, 60 wide): scaled up, it is a mountain. */
  function creamPeak(v = 0) {
    const c = v % 3 === 2 ? C.creamS : C.cream;
    return k.grp({}, k.puffs([[0, 12, 0, 30], [0, 32, 0, 23], [0, 49, 0, 16], [2, 62, 0, 10]], c, { rough: 0.75, seg: 12 }), k.cone(7, 20, c, { at: [5, 76, 0], rot: [0, 0, -0.45], rough: 0.75, seg: 10 }));
  }
  /** A marshmallow (92 wide, 26 tall). */
  const marshmallow = (c = C.white) => k.grp({}, k.cyl(46, 46, 20, c, { at: [0, 10, 0], rough: 0.85 }), k.ball(46, c, { at: [0, 20, 0], s: [1, 0.13, 1], rough: 0.85 }));
  /** A gumdrop (80 wide, 50 tall). */
  const gumdrop = (v = 0) => k.grp({}, k.cyl(30, 40, 34, SPR[v % 6], { at: [0, 17, 0], rough: 0.32 }), k.ball(30, SPR[v % 6], { at: [0, 34, 0], s: [1, 0.5, 1], rough: 0.32 }));
  /** A gumdrop stepping stone: r 44, its flat top at y = 0 (it goes 110 down). */
  const stone = (v = 0) => k.grp({}, k.cyl(44, 50, 110, SPR[v % 6], { at: [0, -55, 0], rough: 0.32 }), k.ball(44, k.lighten(SPR[v % 6], 0.25), { at: [0, 0, 0], s: [1, 0.12, 1], rough: 0.3 }));
  /** A cookie, r 75 and 10 thick, lying flat with its bottom on y = 0. */
  function cookie() {
    const g = k.grp({}, k.cyl(75, 72, 10, '#d39a52', { at: [0, 5, 0], seg: 22, rough: 0.85 }));
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 14 + (i * 37) % 48; g.add(k.ball(8, C.chocD, { at: [Math.cos(a) * r, 10, Math.sin(a) * r], s: [1, 0.4, 1], rough: 0.5 })); }
    return g;
  }
  /** A giant jawbreaker, r 120, sitting on y = 0. */
  function jawbreaker() {
    const g = k.grp({}, k.ball(120, C.white, { at: [0, 120, 0], rough: 0.18, seg: 28 }));
    [[-70, '#ff4f6e'], [-25, '#ffd23f'], [25, '#4fd1ff'], [70, '#7be36a']].forEach(([y, c]) => g.add(k.torus(Math.sqrt(120 * 120 - y * y) + 1, 7, c, { rot: [PI / 2, 0, 0], at: [0, 120 + y, 0], rough: 0.2 })));
    return g;
  }
  /** A giant chocolate bonbon, r 130 and about 225 tall. */
  function bonbon() {
    return k.grp({}, k.cyl(130, 134, 170, C.choc, { at: [0, 85, 0], rough: 0.28, seg: 26 }), k.ball(130, C.choc, { at: [0, 170, 0], s: [1, 0.42, 1], rough: 0.28, seg: 26 }),
      k.torus(70, 9, C.caramelL, { rot: [PI / 2, 0, 0], at: [0, 214, 0], rough: 0.3 }), k.torus(30, 8, C.caramelL, { rot: [PI / 2, 0, 0], at: [0, 224, 0], rough: 0.3 }),
      k.torus(131, 6, C.chocD, { rot: [PI / 2, 0, 0], at: [0, 60, 0] }), k.torus(131, 6, C.chocD, { rot: [PI / 2, 0, 0], at: [0, 120, 0] }));
  }
  /** A donut planet for the sky: R across (to the middle of the ring), with icing and sprinkles. It lies flat; tilt it where you put it. */
  function donutPlanet(Rp, icing, v = 0) {
    const r = Rp * 0.42, g = k.grp({});
    const tor = (R, rr, color, o) => { const m = new THREE.Mesh(new THREE.TorusGeometry(R, rr, 14, 44), k.mat(color, o)); m.rotation.x = PI / 2; return m; };
    const ice = tor(Rp, r * 1.04, icing, { rough: 0.3 }); ice.position.y = r * 0.26; ice.scale.z = 0.8;
    g.add(tor(Rp, r, C.dough, { rough: 0.8 }), ice);
    for (let i = 0; i < 26; i++) { const a = i * 2.39996 + v, rr = Rp + Math.sin(i * 1.7) * r * 0.55; g.add(k.box(r * 0.3, r * 0.09, r * 0.09, SPR[(i + v) % 7], { at: [Math.cos(a) * rr, r * 1.1, Math.sin(a) * rr], rot: [0, i * 1.1, 0], glow: 0.6 })); }
    return g;
  }
  /** A donut hole (a moon): a ball of dough dusted with sugar. */
  const donutHole = (r, color = C.dough) => k.grp({}, k.ball(r, color, { rough: 0.85, seg: 22 }), k.ball(r * 1.005, C.sugar, { s: [1, 0.72, 1], at: [0, r * 0.3, 0], rough: 0.9, seg: 22 }));
  /** A whole sky of sprinkles (the stars of this universe), on a dome `dist` away. */
  function sprinkleSky(rnd, dist, n = 150) {
    const g = k.grp({});
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, e = 0.12 + rnd() * 1.25, c = Math.cos(e), sz = dist * (0.006 + rnd() * 0.008);
      g.add(k.box(sz * 3.2, sz, sz, SPR[i % 7], { at: [Math.cos(a) * c * dist, Math.sin(e) * dist, Math.sin(a) * c * dist], rot: [rnd() * 3, rnd() * 3, rnd() * 3], glow: 1.35 }));
    }
    k.bake(g); return g;
  }
  /** THE GREAT SODA FOUNTAIN: the bowl (300 wide), standing on y = 0. */
  function fountain() {
    return k.grp({}, k.cyl(165, 180, 26, C.sugar, { at: [0, 13, 0], seg: 28, rough: 0.4 }), k.torus(160, 20, C.pinkL, { rot: [PI / 2, 0, 0], at: [0, 30, 0], rough: 0.3 }),
      k.cyl(146, 146, 4, C.soda, { at: [0, 30, 0], seg: 28, rough: 0.08, glow: 0.5 }), k.cyl(34, 52, 40, C.gold, { at: [0, 44, 0], metal: 0.5, rough: 0.3 }),
      k.torus(40, 7, C.red, { rot: [PI / 2, 0, 0], at: [0, 64, 0], rough: 0.3 }));
  }
  /** The fizz of the fountain: a tall jet of soda pop (700 tall), standing on y = 0. */
  function fizz() {
    return k.grp({}, k.cyl(70, 34, 700, C.soda, { at: [0, 410, 0], opacity: 0.5, glow: 1.5, seg: 16 }), k.cyl(30, 22, 720, C.white, { at: [0, 420, 0], opacity: 0.55, glow: 1.8, seg: 12 }),
      k.puffs([[0, 770, 0, 90], [70, 740, 20, 60], [-60, 745, -30, 64], [10, 800, 50, 50]], C.white, { glow: 1.2, rough: 0.6, opacity: 0.9 }));
  }
  /** A palace tower: r 80, 520 tall, with a whipped-cream dome and a cherry. */
  function tower() {
    const g = k.grp({}, k.cyl(80, 86, 520, C.sugar, { at: [0, 260, 0], seg: 20, rough: 0.5 }));
    for (let i = 0; i < 5; i++) g.add(k.torus(82, 7, i % 2 ? C.pink : C.mintD, { rot: [PI / 2, 0, 0], at: [0, 70 + i * 100, 0], rough: 0.3 }));
    g.add(k.puffs([[0, 540, 0, 96], [0, 610, 0, 70], [0, 664, 0, 46]], C.cream, { rough: 0.7 }), k.cone(20, 60, C.cream, { at: [8, 722, 0], rot: [0, 0, -0.3] }), k.ball(24, C.red, { at: [18, 760, 0], glow: 0.8, rough: 0.2 }));
    return g;
  }
  /** The king's crown, as a sign over the gate (120 wide). */
  function crown() {
    const g = k.grp({}, k.cyl(46, 40, 26, C.gold, { at: [0, 13, 0], metal: 0.6, rough: 0.25, seg: 16 }));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.add(k.cone(9, 30, C.gold, { at: [Math.cos(a) * 40, 40, Math.sin(a) * 40], metal: 0.6, rough: 0.25, seg: 8 }), k.ball(6, SPR[i], { at: [Math.cos(a) * 40, 58, Math.sin(a) * 40], glow: 1.2 })); }
    return g;
  }
  /** One dozen donuts, in a ring 150 across, lying on y = 0. */
  function dozen() {
    const g = k.grp({});
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.add(k.torus(15, 7, C.dough, { rot: [PI / 2, 0, 0], at: [Math.cos(a) * 150, 9, Math.sin(a) * 150] }), k.torus(15, 6.4, SPR[i % 6], { rot: [PI / 2, 0, 0], at: [Math.cos(a) * 150, 12.5, Math.sin(a) * 150], rough: 0.25 })); }
    return g;
  }
  return { sprinkle, sprinkleLog, cupcake, lollipop, candyCane, waffleHouse, creamPeak, marshmallow, gumdrop, stone, cookie, jawbreaker, bonbon, donutPlanet, donutHole, sprinkleSky, fountain, fizz, tower, crown, dozen };
}
