// Stage 13: THE OCEAN UNIVERSE. This whole universe is water: no space, only sea. THE JUSTICE TITAN sinks to the sea floor
// and walks across it: the Coral Gardens → the Kelp Forest (currents) → the Shipwreck Graveyard and the dark Trench →
// the Sunken Palace of ADMIRAL SOGGY (boss) → THE GREAT GEYSER, which shoots them out through the top of the sea.
//
// The route runs along +z (0 → 8400) in a canyon whose half-width is Wd(z) and whose floor is floorY(z).
// Stage-made things: bubble lifts (b.ocean.lifts), currents (b.ocean.streams), the canyon's side walls (a clamp in b.tick).
import { gfx } from '../gfx.js';
import { ui } from '../ui.js';
import { makeParts, C, CORAL } from './_ocean_parts.js';

const TAU = Math.PI * 2, SHELF = 270, DEEP = -420;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angd = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const pw = (K, v) => { if (v <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (v <= K[i][0]) { const a = K[i - 1], b = K[i]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]); } return K[K.length - 1][1]; };
const WK = [[-300, 420], [300, 480], [1900, 480], [2100, 340], [3900, 340], [4100, 520], [4700, 520], [4900, 400], [6400, 400], [6600, 360], [6850, 360], [6950, 640], [7750, 640], [7850, 360], [8050, 360], [8150, 460], [8900, 460]];
const FK = [[-500, 0], [985, 0], [1010, SHELF], [1950, SHELF], [2500, 0], [4840, 0], [4900, DEEP], [6300, DEEP], [6360, 0], [9100, 0]];
const Wd = (z) => pw(WK, z), floorY = (z) => pw(FK, z);
function hgt(x, z) {
  const w = Wd(z), ax = Math.abs(x), wall = smooth(w, w + 150, ax), calm = z > 6850 && z < 7850 ? 0.1 : 1;
  const dune = (Math.sin(x * 0.011 + z * 0.004) * 9 + Math.sin(z * 0.017 - x * 0.006) * 7) * (1 - wall) * calm;
  const end = smooth(-170, -380, z) + smooth(8640, 8900, z);
  return floorY(z) + dune + wall * 600 + smooth(w + 150, w + 650, ax) * 450 + Math.sin(x * 0.021 + z * 0.013) * 28 * wall + end * 700;
}
const caust = (x, z) => Math.abs(Math.sin(x * 0.045 + Math.sin(z * 0.031) * 2.2) * Math.sin(z * 0.05 + Math.sin(x * 0.027) * 2.2));

// ---- how each part of the sea looks
const look = (sky, fog, near, far, o = {}) => ({ sky, fog: [fog, near, far], sun: { dir: [0.15, 1, 0.2], color: o.sun || '#c8f4ff', power: o.power ?? 2.0, disc: 0 }, amb: { sky: o.ambS || '#8fe0f0', ground: o.ambG || '#0c5060', power: o.amb ?? 1.0 }, rim: { color: o.rim || '#5fffd8', power: 0.9 }, stars: 0, shadow: 900 });
const LOOKS = {
  gardens: look(['#8fe8f0', '#12809a', '#052c40'], '#12809a', 500, 2500),
  kelp: look(['#5fc8a0', '#0d6452', '#04261f'], '#0d6452', 220, 1500, { sun: '#c8ffd8', power: 1.9, ambS: '#7fe0b0', ambG: '#0a4030', rim: '#9fff8a' }),
  wrecks: look(['#6fc0e0', '#0f6080', '#04202e'], '#0f6080', 400, 2200, { power: 2.1 }),
  trench: look(['#1c3c78', '#07183c', '#01040f'], '#07183c', 200, 1500, { sun: '#7fa8ff', power: 0.75, ambS: '#4a6ac0', ambG: '#101844', amb: 0.55, rim: '#3affd8' }),
  palace: look(['#a8f4ec', '#1a94a0', '#063848'], '#1a94a0', 600, 2800, { sun: '#fff0c8', power: 2.6, rim: '#ffe08a' }),
};
const ZONES = [['gardens', -400, 2050], ['kelp', 2050, 3950], ['wrecks', 3950, 4810], ['trench', 4810, 6420], ['palace', 6420, 9000]];

// ---- ADMIRAL SOGGY: he circles his courtyard, spits bubble-torpedoes, dives through the coral hoops, brags about his hat
// (a weak moment), rams (after a warning) and gets his coils stuck (the big weak moment). He never pops: he gives up.
const AX = 0, AZ = 7350, RR = 330, HOOPS = [0.785, 2.356, 3.927, 5.498], NAME = 'ADMIRAL SOGGY';
const SEQ = ['circle', 'spit', 'circle', 'spit', 'hoop', 'brag', 'circle', 'spit', 'ram'];
const BRAGS = ['ADMIRAL SOGGY: "BEHOLD MY HAT! IS IT NOT THE FINEST HAT IN THE SEA?"', 'ADMIRAL SOGGY: "I POLISH THIS HAT EVERY MORNING. TWICE."', 'ADMIRAL SOGGY: "DO YOU HAVE A HAT? NO. I THOUGHT NOT."', 'ADMIRAL SOGGY: "ONE MOMENT. MY HAT IS CROOKED."'];
const armour = (f, dmg, o) => { const kind = o && o.P && o.P.kind; if (kind === 'blaster' || kind === 'missile') f.hp += dmg * 0.5; }; // a crab's shell: blasters and missiles do half
function torpedo(f, w, p, n) {
  const hx = f.x + Math.sin(f.ry) * 150, hz = f.z + Math.cos(f.ry) * 150, hy = f.y + 150, dist = Math.hypot(p.x - hx, p.z - hz) || 1, base = Math.atan2(p.x - hx, p.z - hz), vy = clamp((p.y + 50 - hy) / dist, -0.6, 0.4) * 300;
  for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.32; w.cmd('foeShot', [hx, hy, hz, Math.sin(a) * 300, vy, Math.cos(a) * 300, null, 22, '#bfeaff', 4.5, 2.6, 1]); }
  w.cmd('sfx', ['u_power_water']);
}
function soggyBrain(f, w, dt, still) {
  const d = f.data; d.t += dt;
  const tp = w.nearestPlayer(f.x, f.z), p = tp ? tp.p : null;
  const face = (x, z, rate = 5) => { f.ry += angd(f.ry, Math.atan2(x - f.x, z - f.z)) * Math.min(1, dt * rate); };
  const go = (st) => { d.st = st; d.t = 0; d.f = false; d.g = false; };
  const next = () => { d.i = (d.i + 1) % SEQ.length; go(SEQ[d.i]); };
  const onRing = () => { f.x = AX + Math.sin(d.ang) * d.rad; f.z = AZ + Math.cos(d.ang) * d.rad; };
  f.vx = 0; f.vz = 0;
  if (d.st === 'intro') { f.shield = true; f.harmless = true; return d.t < 1.4 ? 'rise' : 'idle'; } // (the story starts the fight)
  if (d.st === 'done') { f.shield = true; f.harmless = true; if (p) face(p.x, p.z, 3); return 'defeated'; }
  if (d.st === 'leave') { // he retreats. With dignity.
    f.shield = true; f.harmless = true;
    if (d.t < 0.8) return 'idle';
    if (d.t < 3.6) { f.ry += angd(f.ry, Math.PI / 2) * Math.min(1, dt * 4); f.x += 170 * dt; f.vx = 170; return 'walk'; }
    return 'dive';
  }
  if (still) return 'idle';
  if (d.st === 'circle' || d.st === 'hoop') {
    f.shield = false; f.harmless = false;
    if (d.st === 'circle' && d.t < dt * 1.5) { // a new part of the fight?
      const want = f.hp < f.maxHp * 0.33 ? 3 : f.hp < f.maxHp * 0.66 ? 2 : 1;
      if (want > d.phase) { d.phase = want; go('call'); return 'idle'; }
    }
    if (!tp || tp.d > 1150) d.t = Math.min(d.t, 1); // nobody near: he only patrols
    d.rad += (RR - d.rad) * Math.min(1, dt * 2);
    const sp = d.phase === 1 ? 230 : d.phase === 2 ? 275 : 320;
    d.ang += d.dir * sp / RR * dt; onRing(); f.vx = sp;
    f.ry += angd(f.ry, d.ang + d.dir * Math.PI / 2) * Math.min(1, dt * 6);
    if (d.st === 'circle') { if (d.t > (d.phase === 1 ? 3.2 : 2.4)) next(); }
    else { const a = ((d.ang % TAU) + TAU) % TAU; let at = d.t > 6; for (const h of HOOPS) if (Math.abs(angd(a, h)) < 0.07 && d.t > 0.3) at = true; if (at) go('dive'); }
    return 'walk';
  }
  if (d.st === 'spit') {
    f.shield = false; f.harmless = false;
    if (p && d.t < 0.9) face(p.x, p.z, 7);
    if (d.t < 0.35) return 'idle';
    if (!d.f && d.t > 0.97 && p) { d.f = true; torpedo(f, w, p, d.phase); }
    if (d.t > 1.65) next();
    return 'spit';
  }
  if (d.st === 'dive') { // through a hoop, under the sand, and up again somewhere else
    f.shield = true;
    if (d.t < 1.0) { f.harmless = d.t > 0.45; return 'dive'; }
    f.harmless = true;
    if (d.t < 2.2) { d.ang += d.dir * 2.3 * dt; onRing(); if ((d.pt = (d.pt || 0) - dt) <= 0) { d.pt = 0.22; w.cmd('burst', [[f.x, f.y + 6, f.z], { n: 10, colors: ['#e3d3a0', '#ffffff'], speed: 70, life: 0.7, size: 12, up: 60 }]); } return 'dive'; }
    if (d.t < 3.3) { if (p) face(p.x, p.z, 6); f.harmless = d.t < 2.9; return 'rise'; }
    f.shield = false; f.harmless = false; d.dir = -d.dir; next(); return 'idle';
  }
  if (d.st === 'brag') { // a weak moment: he stops to show off his hat
    f.shield = false; f.harmless = true; if (p) face(p.x, p.z, 4);
    if (!d.f) { d.f = true; w.cmd('toast', [BRAGS[d.n++ % BRAGS.length], 3.2]); }
    if (d.t > 4) { f.harmless = false; next(); }
    return 'idle';
  }
  if (d.st === 'ram') {
    f.shield = true; f.harmless = false;
    if (d.t < 1.4) { // the warning
      if (!d.f) { d.f = true; w.cmd('toast', ['ADMIRAL SOGGY IS GOING TO RAM! JUMP OUT OF HIS WAY!', 2]); w.cmd('sfx', ['u_alarm']); d.tx = AX; d.tz = AZ; d.pt = 0; }
      if (p && d.t < 1.0) { face(p.x, p.z, 8); d.tx = p.x; d.tz = p.z; }
      if ((d.pt -= dt) <= 0) { d.pt = 0.3; const q = 0.25 + d.t * 0.5; w.cmd('ring', [f.x + (d.tx - f.x) * q, f.y + 4, f.z + (d.tz - f.z) * q, 90, '#ff5a5a']); }
      return d.t < 0.85 ? 'idle' : 'attack';
    }
    if (!d.g) { d.g = true; const l = Math.hypot(d.tx - f.x, d.tz - f.z) || 1; d.dx = (d.tx - f.x) / l; d.dz = (d.tz - f.z) / l; w.cmd('sfx', ['u_jet']); }
    f.x += d.dx * 640 * dt; f.z += d.dz * 640 * dt; f.ry = Math.atan2(d.dx, d.dz); f.vx = 640;
    const out = Math.hypot(f.x - AX, f.z - AZ);
    if ((d.t > 1.65 && out > RR + 40) || d.t > 3.2 || Math.abs(f.x - AX) > 560 || Math.abs(f.z - AZ) > 370) { // he overshoots and ties himself in a knot
      f.x = clamp(f.x, AX - 560, AX + 560); f.z = clamp(f.z, AZ - 370, AZ + 370);
      d.ang = Math.atan2(f.x - AX, f.z - AZ); d.rad = Math.hypot(f.x - AX, f.z - AZ);
      f.shield = false; f.harmless = true; f.stun = d.phase === 3 ? 4.2 : 5.2; // (a dizzy bad guy does not think: the engine wakes him)
      w.cmd('toast', ['HIS COILS ARE STUCK IN A KNOT! BLAST HIM NOW!', 3]); w.cmd('shake', [9, 0.5]); w.cmd('sfx', ['u_explode']);
      w.cmd('burst', [[f.x, f.y + 60, f.z], { n: 40, colors: ['#ffffff', '#ffe14d', '#bfeaff'], speed: 220, life: 0.9, size: 12 }]);
      go('free');
    }
    return d.t < 2.0 ? 'attack' : 'walk';
  }
  if (d.st === 'free') { f.harmless = false; f.shield = false; if (!d.f) { d.f = true; w.cmd('toast', ['ADMIRAL SOGGY: "MOST UNDIGNIFIED! NOBODY SAW THAT."', 2.6]); } if (d.t > 0.8) next(); return 'idle'; }
  if (d.st === 'call') { // he calls his crabs
    f.shield = true; f.harmless = true; if (p) face(p.x, p.z, 4);
    if (!d.f) {
      d.f = true; w.cmd('toast', [d.phase === 2 ? 'ADMIRAL SOGGY: "CRABS! DEFEND YOUR ADMIRAL!"' : 'ADMIRAL SOGGY: "MORE CRABS! AND MIND MY HAT!"', 3]); w.cmd('sfx', ['u_alarm']);
      const alive = w.foes.filter((q) => !q.dead && q.group === 'soggycrabs').length;
      for (let i = 0; i < Math.max(0, d.phase - alive); i++) { const a = d.ang + Math.PI + (i - 1) * 0.9, c = w.cmd('foe', ['crab', AX + Math.sin(a) * 420, AZ + Math.cos(a) * 300, { id: 'sgc' + (d.cn++), group: 'soggycrabs', hp: 10, s: 1.3 }]); if (c) { c.onHit = armour; w.cmd('burst', [[c.x, c.y + 30, c.z], { n: 20, colors: ['#e3d3a0', '#ffffff'], speed: 120, life: 0.7, size: 12, up: 50 }]); } }
    }
    if (d.t > 2.2) { d.i = 0; go('circle'); d.t = 0.1; }
    return 'idle';
  }
  go('circle'); return 'idle';
}

export default {
  id: 'ocean', name: 'THE OCEAN UNIVERSE', sub: 'A WHOLE UNIVERSE MADE OF SEA', kind: 'walk', avatar: 'robot', music: 'uni_ocean',
  av: { grav: 420, jump: 430, speed: 170 },          // under water: slow, high, floaty jumps (about 220 high)
  look: LOOKS.gardens,
  cmds: { lift(w, i, on) { const L = w.ocean && w.ocean.lifts[i]; if (L) { L.on = on; if (L.col) L.col.visible = on; } } },

  build(b) {
    const k = b.k, THREE = b.THREE, P = makeParts(k), rnd = b.rnd;
    const O = b.ocean = { lifts: [], streams: [], kelps: [], schools: [] };

    // ============================================================ the sea floor
    const color = (x, z, y, slope) => {
      const w = Wd(z), ax = Math.abs(x), wall = smooth(w - 10, w + 110, ax), c = caust(x, z), deep = z > 4860 && z < 6340;
      let base = z < 2000 ? (y > 200 ? '#f0d6bc' : C.sand) : z < 3950 ? '#a9b884' : z < 4860 ? '#bdb89c' : deep ? C.deep : '#cfe4dc';
      if (z > 6950 && z < 7750 && ax < 640) { // the palace courtyard: marble squares, a ring of soft sand where the admiral swims, a gold middle
        const r = Math.hypot(x - AX, z - AZ);
        base = r < 70 ? C.gold : r > RR - 45 && r < RR + 45 ? '#e8d8a8' : (Math.floor((x + 2000) / 80) + Math.floor(z / 80)) & 1 ? '#d6ece6' : '#b4d8d2';
      }
      let col = deep ? (c < 0.12 ? k.mix(base, C.glowT, 0.3) : c > 0.75 ? C.deepL : base) : c < 0.14 ? k.lighten(base, 0.32) : c > 0.8 ? k.darken(base, 0.1) : base;
      if (wall > 0) col = k.mix(col, k.mix(deep ? '#1a2a5a' : C.rock, deep ? '#0a1230' : C.rockD, clamp(slope * 1.4 + (c > 0.7 ? 0.3 : 0), 0, 1)), wall);
      return col;
    };
    b.terrain({ size: [2800, 9500], center: [0, 4300], seg: 140, h: hgt, color });
    b.spawn = [0, 430, 110]; b.spawnYaw = 0; b.bounds = [-1250, -150, 1250, 8800]; b.killY = -1200;

    const put = (o, x, z, a = {}) => b.prop(o.clone(), { at: [x, a.y ?? hgt(x, z), z], ry: a.ry ?? rnd() * TAU, s: a.s, solid: a.solid });
    const sideX = (z, min, extra = 110) => (rnd() < 0.5 ? -1 : 1) * (min + rnd() * Math.max(10, Wd(z) + extra - min));
    const corals = []; CORAL.forEach((c, i) => corals.push(P.branchCoral(c, i), i % 2 ? P.tubeCoral(c, i) : P.fanCoral(c), i % 3 === 0 ? P.brainCoral(c) : i % 3 === 1 ? P.tableCoral(c) : P.anemone(c)));
    const kelps = [P.kelp(95, 0), P.kelp(130, 1), P.kelp(165, 2), P.kelp(200, 3)], rocks = [P.rock(C.rock, 0), P.rock(C.rockD, 1), P.rock(C.rockL, 1)], bigRock = P.bigRock();
    const stars = [P.starfish('#ff8a4a'), P.starfish('#ff5a8a'), P.starfish('#ffd23a')], shells = [P.spiralShell('#ffb48a'), P.spiralShell('#c8a0ff'), P.clam('#b89ad8', 0.7), P.clam('#ff9ab0', 0.4, false)];
    const coral = (x, z, s) => put(corals[(rnd() * corals.length) | 0], x, z, { s: s ?? 0.9 + rnd() * 0.9 });
    const scatter = (n, z0, z1, min, fn, extra) => { for (let i = 0; i < n; i++) { const z = z0 + rnd() * (z1 - z0); fn(sideX(z, min, extra), z, i); } };
    const crab = (x, z, o = {}) => { const f = b.foe('crab', x, z, { hp: 12, s: 1.45, def: { sight: 460 }, ...o }); f.onHit = armour; return f; };
    const jelly = (x, z, o = {}) => b.foe('jelly', x, z, { hp: 6, s: 1.4, ...o });
    const puffer = (x, z, o = {}) => b.foe('puffer', x, z, { hp: 10, s: 1.4, def: { sight: 440 }, ...o });
    /** A wall across the canyon that the story opens: what you see (obj) + a block so tall that nobody flies over it. */
    const gate = (id, obj, y, z, d = 46) => b.solid(obj, { at: [0, y, z], size: [1500, 1700, d], id, name: id });
    /** A bubble lift: a column of rising bubbles that carries the robot up to `top`. */
    const lift = (x, z, y0, top, on = true) => {
      const col = k.cyl(70, 86, top - y0 + 60, '#c8fff4', { open: true, opacity: 0.1, glow: 0.7, seg: 12, shadow: false, at: [x, y0 + (top - y0 + 60) / 2, z] });
      col.visible = on; b.add(col);
      b.prop(k.grp({}, k.torus(88, 9, C.rockL, { rot: [Math.PI / 2, 0, 0], at: [0, 5, 0] }), k.torus(70, 4, C.glowT, { glow: 2.2, rot: [Math.PI / 2, 0, 0], at: [0, 9, 0] })), { at: [x, y0, z] });
      const L = { x, z, y0, y1: top, r: 88, v: 390, on, col, t: 0 }; O.lifts.push(L); return L;
    };
    // light from the surface: shafts all along the way (not in the trench)
    const shaft = P.lightShaft(1500);
    for (let z = 60; z < 8600; z += 250) { if (z > 4700 && z < 6400) continue; const x = (rnd() - 0.5) * 2 * Wd(z); put(shaft, x, z + rnd() * 120, { y: floorY(z) - 20, ry: rnd() * TAU }); }
    // the dim glow of the surface, far above
    const topMat = new THREE.MeshBasicMaterial({ color: '#d8fff6', transparent: true, opacity: 0.24, fog: false, side: THREE.DoubleSide, depthWrite: false });
    const top = new THREE.Mesh(new THREE.CircleGeometry(9000, 28), topMat); top.rotation.x = Math.PI / 2; b.far(top, { at: [0, 6500, 0] });

    // ============================================================ 1. the splashdown and the Coral Gardens (z 0 → 1900)
    b.checkpoint(0, 250);
    scatter(46, 130, 950, 190, (x, z) => coral(x, z));
    scatter(10, 130, 950, 230, (x, z, i) => put(rocks[i % 3], x, z, { s: 1 + rnd() * 1.2 }));
    scatter(9, 130, 950, 110, (x, z, i) => put(stars[i % 3], x, z, { s: 1.5, y: hgt(x, z) + 1 }), -40);
    scatter(7, 130, 950, 260, (x, z) => put(kelps[(rnd() * 3) | 0], x, z));
    [[-300, 430, 0], [-360, 560, 2], [-290, 690, 4], [310, 470, 1], [370, 610, 3], [300, 740, 5]].forEach(([x, z, c]) => put(P.coralHouse(CORAL[c], CORAL[(c + 3) % 8]), x, z, { ry: x > 0 ? -Math.PI / 2 : Math.PI / 2, s: 1.25, solid: [36, 50, 36] }));
    put(P.coralTower(CORAL[6], CORAL[3]), -400, 820, { ry: Math.PI / 2, s: 1.2, solid: [30, 80, 30] });
    put(shells[2], 250, 300, { s: 1.6, ry: -2.2 }); put(shells[0], -230, 250, { s: 1.5 }); put(shells[1], 200, 860, { s: 1.4 });
    b.sign('CORAL GARDENS. PLEASE DO NOT STEP ON THE HOUSES. THE CRABS', { at: [150, hgt(150, 360), 360], ry: Math.PI });
    b.gemLine([0, 300], [0, 560], 6); b.gemLine([-90, 640], [60, 820], 5);
    crab(-150, 620); crab(170, 700); crab(-60, 800); puffer(140, 590); puffer(-200, 740);
    // the reef shelf: a cliff too high to jump. The bubble vent at its foot is plugged with sand: MEGA STOMP frees it.
    b.box(1500, 304, 42, C.rock, { at: [0, -32, 991] });
    for (let x = -520; x <= 520; x += 80) put(corals[(rnd() * corals.length) | 0], x + rnd() * 30, 992, { y: SHELF, s: 1.1 + rnd() * 0.7 });
    lift(0, 880, -6, SHELF + 62, false);
    b.add(k.grp({}, k.ball(74, C.sand, { seg: 12, s: [1, 0.36, 1], at: [0, 4, 0], rough: 1 }), k.ball(30, C.sandD, { seg: 8, s: [1, 0.4, 1], at: [30, 20, 14], rough: 1 }), k.ball(22, C.sandD, { seg: 8, s: [1, 0.4, 1], at: [-34, 18, -16], rough: 1 })), { at: [0, hgt(0, 880), 880], name: 'plug' });
    b.target('vent', { at: [0, hgt(0, 880) + 20, 880], r: 90, needs: 'stomp' });
    b.gemLine([0, 70, 880], [0, SHELF + 40, 880], 5);
    b.trigger('gard', { box: [-1300, 380, 1300, 520] });
    b.trigger('shelf', { box: [-1300, 1030, 1300, 1260] }, { y0: SHELF - 60 });
    // on top of the shelf: the coral town of Coralton
    b.checkpoint(0, 1110);
    scatter(60, 1040, 1860, 170, (x, z) => coral(x, z));
    scatter(8, 1040, 1860, 250, (x, z, i) => put(rocks[i % 3], x, z, { s: 1 + rnd() }));
    scatter(8, 1040, 1860, 100, (x, z, i) => put(stars[i % 3], x, z, { s: 1.5, y: hgt(x, z) + 1 }), -40);
    [[-250, 1260, 1], [-330, 1380, 4], [-260, 1500, 6], [-340, 1620, 0], [250, 1280, 3], [330, 1400, 5], [260, 1520, 2], [340, 1640, 7], [-170, 1720, 2]].forEach(([x, z, c]) => put(P.coralHouse(CORAL[c], CORAL[(c + 4) % 8]), x, z, { ry: x > 0 ? -Math.PI / 2 : Math.PI / 2, s: 1.25, solid: [36, 50, 36] }));
    put(P.coralTower(CORAL[0], CORAL[2]), 410, 1180, { ry: -Math.PI / 2, s: 1.3, solid: [32, 90, 32] }); put(P.coralTower(CORAL[4], CORAL[1]), -420, 1700, { ry: Math.PI / 2, s: 1.3, solid: [32, 90, 32] });
    put(shells[2], 150, 1450, { s: 2, ry: -1.6, solid: 50 }); b.lamp(C.pearl, 1.2, 320, [150, SHELF + 60, 1450]);
    b.sign('CORALTON. POPULATION: 9 HOUSES AND 1 GRUMPY CLAM', { at: [-140, hgt(-140, 1200), 1200], ry: Math.PI });
    b.gemLine([0, 1180], [0, 1420], 6); b.gemLine([-40, 1520], [0, 1780], 6); b.heart(-200, SHELF + 60, 1560);
    crab(-120, 1330); crab(150, 1600); crab(240, 1700); puffer(130, 1270); puffer(-150, 1640); jelly(0, 1480); jelly(230, 1640);
    // the Pearl Gate: a wall of coral, held shut by a giant clam. ARM BLASTERS on its pearl open it.
    {
      const g = k.grp({}, k.box(1160, 230, 46, '#e86a98', { r: 10, at: [0, 115, 0] }));
      for (let x = -540; x <= 540; x += 90) g.add(k.cyl(30, 36, 250 + ((x / 90) & 1) * 30, x % 180 ? '#ff9a3a' : '#b06aff', { seg: 8, at: [x, 125, -8] }), k.ball(34, x % 180 ? '#ffd23a' : '#ff6ad0', { seg: 8, s: [1, 0.6, 1], at: [x, 262 + ((x / 90) & 1) * 30, -8] }));
      const cl = P.clam('#b89ad8', 0.9, false); k.place(cl, { at: [0, 20, -58], rot: [0, Math.PI, 0], s: 2.4 }); g.add(cl, k.ball(24, C.pearl, { seg: 14, glow: 2, at: [0, 72, -66] }));
      gate('gate1', g, SHELF - 20, 1900);
      b.target('clam', { at: [0, SHELF + 52, 1832], r: 62, needs: 'blaster' }); b.lamp(C.pearl, 1.6, 380, [0, SHELF + 70, 1800]);
    }

    // ============================================================ 2. the Kelp Forest (z 1950 → 3900): murk, jellies, currents
    b.checkpoint(0, 2130);
    b.trigger('kelp', { box: [-1300, 2060, 1300, 2260] });
    scatter(200, 1960, 3920, 60, (x, z) => put(kelps[(rnd() * 4) | 0], x, z, { s: 0.9 + rnd() * 0.7 }), 90);
    scatter(22, 1960, 3920, 200, (x, z, i) => put(rocks[i % 3], x, z, { s: 1 + rnd() * 1.4 }));
    scatter(16, 1960, 3920, 150, (x, z) => put(corals[2 + 3 * ((rnd() * 8) | 0)] || corals[2], x, z, { s: 1.2 }));   // anemones and their friends, glowing in the murk
    scatter(12, 1960, 3920, 120, (x, z, i) => put(P.glowPlant([C.glowT, C.glowY, C.glowK][i % 3], 40 + (i % 3) * 8), x, z, { s: 1.2 }), 0);
    for (let i = 0; i < 12; i++) { const z = 2150 + i * 150, x = (i % 2 ? 1 : -1) * (150 + rnd() * 120), lk = P.liveKelp(6, 24 + (i % 3) * 4); lk.root.position.set(x, hgt(x, z), z); lk.root.rotation.y = rnd() * TAU; lk.ph = rnd() * 9; b.add(lk.root); O.kelps.push(lk); }
    // three currents: when the bubbles blow, they carry the robot back. Tall rocks give shelter.
    const stream = (z0, z1, on, off, ph, sh = []) => { O.streams.push({ z0, z1, on, off, ph, push: 340, sh: sh.map(([x, z]) => [x, z - 78, 74]) }); sh.forEach(([x, z]) => { put(bigRock, x, z, { s: 1.15, ry: 0.4, solid: 46 }); b.gem(x, hgt(x, z - 78) + 46, z - 78); }); };
    stream(2620, 2980, 2.6, 3.4, 0, [[-150, 2800]]);
    stream(3110, 3480, 3.0, 3.2, 1.5, [[150, 3230], [-130, 3370]]);
    stream(3590, 3830, 2.2, 2.6, 0.7);
    b.trigger('stream', { box: [-1300, 2480, 1300, 2620] });
    b.gemLine([0, 2200], [0, 2560], 7); b.gemLine([0, 2660], [0, 2940], 5); b.gemLine([0, 3020], [0, 3100], 2); b.gemLine([0, 3160], [0, 3440], 5); b.gemLine([0, 3520], [0, 3880], 7);
    b.heart(0, hgt(0, 3050) + 60, 3050);
    jelly(-140, 2300); jelly(160, 2440); jelly(-170, 3040); jelly(170, 3060); jelly(0, 3540, { hp: 8 }); jelly(-180, 3880); jelly(190, 3900); crab(-60, 2520); crab(90, 3530);

    // ============================================================ 3. the Shipwreck Graveyard (z 3950 → 4840) and the dark Trench (→ 6360)
    b.checkpoint(0, 4020);
    b.trigger('wrecks', { box: [-1300, 3930, 1300, 4120] });
    const hull = P.hull(240, 90, 62), mast = P.mast(170), chest = P.chest(), barrel = P.barrel(), anchor = P.anchor();
    put(hull, -330, 4200, { ry: 0.5, s: 1.5, solid: [120, 80, 340] }); put(hull, 360, 4330, { ry: -2.4, s: 1.3, solid: [110, 70, 300] }); put(hull, 300, 4050, { ry: 1.3, s: 1.0 });
    put(mast, -300, 4210, { ry: 0.5, s: 1.4, solid: 8 }); put(mast, 380, 4340, { ry: 0.8, s: 1.2, solid: 8 }); put(mast, -120, 4480, { ry: 2, s: 1.1, solid: 8 });
    put(anchor, 130, 4150, { s: 1.6, ry: 1 }); put(anchor, -230, 4440, { s: 1.4, ry: 2.6 });
    [[-90, 4130], [210, 4250], [-200, 4330], [60, 4420], [330, 4500]].forEach(([x, z], i) => put(i % 2 ? barrel : chest, x, z, { s: 1.6, solid: 20 }));
    scatter(14, 3960, 4560, 260, (x, z) => coral(x, z)); scatter(16, 3960, 4800, 280, (x, z, i) => put(rocks[i % 3], x, z, { s: 1 + rnd() * 1.5 })); scatter(12, 3960, 4800, 300, (x, z) => put(kelps[(rnd() * 4) | 0], x, z));
    b.sign('SHIPWRECK GRAVEYARD. FINDERS KEEPERS. SIGNED: THE PUFFERFISH', { at: [-120, hgt(-120, 4070), 4070], ry: Math.PI });
    b.gemLine([0, 4100], [40, 4300], 5); b.gemRing(60, hgt(60, 4420) + 90, 4420, 60, 6); b.heart(210, hgt(210, 4250) + 110, 4250);
    puffer(-120, 4230); puffer(140, 4380); puffer(0, 4500); crab(180, 4160); crab(-260, 4380); crab(60, 4300);
    // the Barnacle Wall: the side of a huge wreck lies across the canyon. SHIP MISSILES on its weak spot blow it open.
    {
      const g = k.grp({}, k.box(1300, 260, 50, C.woodD, { at: [0, 130, 0] }));
      for (let y = 36; y < 250; y += 52) g.add(k.box(1300, 7, 54, C.woodL, { at: [0, y, 0] }));
      for (let x = -560; x <= 560; x += 140) g.add(k.ball(17, C.dark, { seg: 8, s: [1, 1, 0.4], at: [x, 170, -25] }), k.torus(18, 3.4, C.rust, { at: [x, 170, -27] }));
      for (const [x, y] of [[-400, 70], [-170, 110], [200, 60], [430, 120], [-30, 200], [300, 210], [-300, 200]]) { const bn = P.barnacles(48, 12, rnd); k.place(bn, { at: [x, y, -26], rot: [0, Math.PI, 0] }); g.add(bn); }
      g.add(k.ball(40, '#ff8a3a', { seg: 12, glow: 1.7, s: [1, 1, 0.25], at: [0, 84, -27] }), k.torus(46, 6, C.barn, { at: [0, 84, -29] }), k.box(1310, 16, 60, C.wood, { at: [0, 262, 0] }));
      gate('gate2', g, -14, 4600);
      b.target('barn', { at: [0, 78, 4566], r: 66, needs: 'missile' }); b.lamp('#ff8a3a', 1.4, 360, [0, 100, 4520]);
    }
    b.checkpoint(0, 4720);
    b.gemLine([0, 4680], [0, 4820], 4);
    // the trench: 420 deep. Wreck pieces and bubble lifts cross it; whoever sinks walks along the bottom to a lift.
    b.trigger('trench', { box: [-1300, 4800, 1300, 4960] });
    b.trigger('deep', { box: [-1300, 4910, 1300, 6290] }, { y1: -300 });
    b.box(1400, 424, 76, '#1c3a56', { at: [0, DEEP - 4, 4867] }); b.box(1400, 424, 76, '#1c3a56', { at: [0, DEEP - 4, 6333] });
    const deck = (x, y, z, w, d, yaw = 0) => { b.box(w, 30, d, C.wood, { at: [x, y - 30, z], yaw }); b.prop(k.grp({}, k.box(w + 6, 6, 8, C.woodL, { at: [0, 3, -d / 2 + 4] }), k.box(w + 6, 6, 8, C.woodL, { at: [0, 3, d / 2 - 4] }), k.box(8, 6, d, C.woodL, { at: [-w / 2 + 4, 3, 0] }), k.box(8, 6, d, C.woodL, { at: [w / 2 - 4, 3, 0] }), k.box(w * 0.5, 60, d * 0.5, C.woodD, { at: [0, -60, 0] }), k.ball(14, C.algae, { seg: 6, s: [1.6, 0.25, 1], at: [w * 0.2, 1, -d * 0.2] })), { at: [x, y, z], ry: yaw }); };
    deck(0, -10, 5040, 220, 200); put(barrel, 70, 5090, { y: -10, s: 1.5 });
    deck(-90, 20, 5300, 180, 180, 0.12); put(P.glowTubes(C.glowY), -150, 5360, { y: 20, s: 1.2 });
    lift(-60, 5500, DEEP, 235);
    deck(40, 200, 5720, 260, 240, -0.08); put(mast, 130, 5760, { y: 200, s: 0.9, ry: 0.3, solid: 6 }); put(chest, -40, 5790, { y: 200, s: 1.5 });
    b.platform({ at: [0, 170, 5935], to: [0, 170, 6085], size: [150, 20, 150], color: C.woodL, secs: 3.2, wait: 1.4 });
    deck(0, 120, 6235, 200, 140);
    lift(-250, 5000, DEEP, 70); lift(250, 6200, DEEP, 70);
    b.gemLine([0, 36, 5000], [0, 36, 5090], 3); b.gemLine([-90, 66, 5250], [-90, 66, 5350], 3); b.gemLine([-60, -40, 5500], [-60, 250, 5500], 6); b.gemLine([40, 246, 5650], [40, 246, 5800], 4); b.gemLine([0, 166, 6200], [0, 166, 6270], 2);
    b.gemLine([-200, DEEP + 46, 5080], [-80, DEEP + 46, 5420], 5); b.gemLine([0, DEEP + 46, 5620], [220, DEEP + 46, 6120], 6);
    b.heart(40, 250, 5720); b.heart(0, DEEP + 60, 5560);
    for (let i = 0; i < 46; i++) { const z = 4930 + rnd() * 1340, x = (rnd() - 0.5) * 2 * 520; put(P.glowPlant([C.glowT, C.glowP, C.glowB, C.glowK][i % 4], 36 + rnd() * 30), x, z, { s: 1.1 + rnd() * 0.8 }); }
    for (let i = 0; i < 18; i++) { const z = 4930 + rnd() * 1340, x = (rnd() - 0.5) * 2 * 440; put(i % 3 ? P.glowTubes([C.glowP, C.glowT, C.glowY][i % 3]) : rocks[1], x, z, { s: 1.2 + rnd() }); }
    put(hull, 180, 5330, { ry: 0.9, s: 1.3, y: DEEP - 6 }); put(anchor, -120, 5900, { s: 1.8, y: DEEP - 4 });
    [[-250, 5000, C.glowT], [-60, 5500, C.glowT], [250, 6200, C.glowT], [120, 5200, C.glowP], [-200, 5720, C.glowP], [80, 5900, C.glowB], [-120, 6100, C.glowK], [200, 5560, C.glowY]].forEach(([x, z, c]) => b.lamp(c, 1.5, 420, [x, DEEP + 70, z]));
    b.lamp(C.glowY, 1.2, 340, [0, 60, 5300]); b.lamp(C.glowT, 1.2, 340, [0, 260, 5720]);
    jelly(120, 5250, { y: DEEP + 98 }); jelly(-150, 5800, { y: DEEP + 98 }); jelly(190, 6000, { y: DEEP + 98 }); jelly(90, 5740);

    // ============================================================ 4. the Sunken Palace of ADMIRAL SOGGY (z 6360 → 7850) and the Great Geyser
    b.checkpoint(0, 6480);
    b.trigger('far', { box: [-1300, 6400, 1300, 6560] }, { y0: -80 });
    const colm = P.column(170), colB = P.column(90, true), statue = P.hatStatue();
    for (let z = 6440; z <= 6640; z += 100) for (const sx of [-1, 1]) put((z + sx * 100) % 300 ? colm : colB, sx * 210, z, { ry: 0, s: 1.1, solid: 15 });
    put(statue, -300, 6560, { ry: 0.5, s: 1.3, solid: [70, 60, 70] }); put(statue, 300, 6560, { ry: -0.5, s: 1.3, solid: [70, 60, 70] });
    b.sign('THE SUNKEN PALACE OF ADMIRAL SOGGY. HATS OFF! (NOT MINE.)', { at: [130, hgt(130, 6590), 6590], ry: Math.PI });
    b.heart(150, 70, 6520); b.gemLine([0, 6500], [0, 6640], 4);
    crab(-120, 6600); crab(120, 6620); puffer(0, 6820); puffer(-150, 6860);
    scatter(26, 6380, 8700, 330, (x, z) => { if (z > 6900 && z < 7800 && Math.abs(x) < 660) return; coral(x, z, 1.2 + rnd()); }, 140);
    // the palace front: marble walls and towers; the doorway is tied shut with a knot of kelp. Only THE FIREBIRD boils it.
    for (const sx of [-1, 1]) {
      b.box(330, 280, 50, C.marble, { at: [sx * 275, -6, 6700] });
      b.prop(k.grp({}, k.box(336, 12, 56, C.gold, { at: [0, 282, 0], metal: 0.6, rough: 0.35 }), k.cyl(46, 52, 380, C.marbleD, { seg: 12, at: [sx * 190, 184, 0] }), k.ball(52, '#3fb8a8', { seg: 12, s: [1, 0.8, 1], at: [sx * 190, 378, 0] }), k.cone(10, 40, C.gold, { seg: 8, at: [sx * 190, 436, 0], metal: 0.6, rough: 0.35 }), k.ball(9, C.glowY, { seg: 8, glow: 1.8, at: [sx * 190, 250, -50] })), { at: [sx * 275, -6, 6700] });
    }
    b.prop(k.grp({}, k.box(240, 56, 54, C.marble, { at: [0, 252, 0] }), k.box(246, 10, 60, C.gold, { at: [0, 284, 0], metal: 0.6, rough: 0.35 }), k.grp({ at: [0, 300, 0] }, P.hat(1.3))), { at: [0, -6, 6700] });
    {
      const g = k.grp({});
      for (let i = -3; i <= 3; i++) g.add(k.tube([[i * 30, 0, 0], [i * 30 + 12, 60, -6], [i * 18, 120, 6], [i * 30 - 10, 180, -4], [i * 30, 232, 0]], 9, i % 2 ? C.kelpD : C.kelp, { seg: 10 }));
      g.add(k.ball(50, C.kelp, { seg: 12, s: [1.2, 0.9, 0.7], at: [0, 96, -14] }), k.torus(46, 11, C.kelpL, { at: [0, 96, -30], rot: [0, 0, 0.6] }), k.torus(40, 10, C.kelpD, { at: [0, 96, -36], rot: [0, 0.5, -0.7] }));
      gate('gate3', g, -6, 6700, 40);
      b.target('knot', { at: [0, 92, 6660], r: 70, needs: 'firebird' });
    }
    b.trigger('arena', { box: [-1300, 6960, 1300, 7120] });
    // the courtyard: columns around it, hoops of coral on the ring where he swims, hat statues in the corners
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + 0.17, x = AX + Math.sin(a) * 500, z = AZ + Math.cos(a) * 372; if (Math.abs(x) < 190 && Math.abs(z - AZ) > 300) continue; put(i % 5 === 2 ? colB : colm, x, z, { ry: 0, s: 1.2, solid: 16 }); }
    HOOPS.forEach((a, i) => put(P.hoop(150, CORAL[[0, 3, 1, 4][i]]), AX + Math.sin(a) * RR, AZ + Math.cos(a) * RR, { ry: a + Math.PI / 2, y: hgt(0, AZ) }));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(statue, sx * 560, AZ + sz * 340, { ry: Math.atan2(-sx, -sz), s: 1.5, solid: [80, 70, 80] });
    for (const sx of [-1, 1]) b.prop(k.grp({}, k.box(30, 190, 820, C.marble, { at: [0, 95, 0] }), k.box(36, 10, 826, C.gold, { at: [0, 194, 0], metal: 0.6, rough: 0.35 })), { at: [sx * 672, -10, AZ] });
    b.heart(-420, 70, AZ); b.heart(420, 70, AZ); b.gemRing(AX, 50, AZ, 130, 8);
    [[-500, 7050], [500, 7050], [-500, 7650], [500, 7650]].forEach(([x, z]) => b.lamp(C.glowY, 1.3, 460, [x, 200, z]));
    const boss = b.foe('serpent', AX, AZ + RR, { id: 'soggy', hp: 640, ry: Math.PI, asleep: true, brain: soggyBrain, data: { st: 'intro', t: 0, i: 0, ang: 0, dir: 1, phase: 1, n: 0, cn: 0, rad: RR }, def: { r: 75, h: 240, gems: 0, move: 'still', attack: 'none', stomp: false, sight: 3000 } });
    boss.sleepAct = 'dive'; boss.pinned = true; boss.shield = true; boss.harmless = true;
    boss.onHit = (q) => { if (q.hp <= 0) { q.hp = 1; q.stun = 0; q.shield = true; q.harmless = true; q.data.st = 'done'; q.data.t = 0; } }; // he never pops: he gives up
    // the back gate (golden bars) and, behind the palace, THE GREAT GEYSER
    for (const sx of [-1, 1]) b.box(330, 280, 50, C.marble, { at: [sx * 275, -6, 7840] });
    b.prop(k.grp({}, k.box(240, 56, 54, C.marble, { at: [0, 252, 0] }), k.box(900, 10, 60, C.gold, { at: [0, 284, 0], metal: 0.6, rough: 0.35 })), { at: [0, -6, 7840] });
    {
      const g = k.grp({});
      for (let x = -96; x <= 96; x += 32) g.add(k.cyl(7, 7, 250, C.gold, { seg: 8, at: [x, 125, 0], metal: 0.6, rough: 0.35 }));
      g.add(k.box(230, 12, 12, C.gold, { at: [0, 70, 0], metal: 0.6, rough: 0.35 }), k.box(230, 12, 12, C.gold, { at: [0, 180, 0], metal: 0.6, rough: 0.35 }), k.grp({ at: [0, 126, -10], rot: [0, Math.PI, 0] }, P.hat(0.7)));
      gate('gate4', g, -6, 7840, 40);
    }
    b.add(P.geyser(), { at: [0, hgt(0, 8350) - 6, 8350] });
    b.trigger('geyser', { at: [0, 8350], r: 105 });
    b.gemLine([0, 7920], [0, 8220], 7); b.gemRing(0, hgt(0, 8350) + 110, 8350, 150, 8);
    b.lamp(C.glowT, 2, 600, [0, 120, 8350]); b.lamp('#ffffff', 1.4, 500, [0, 420, 8350]);
    scatter(10, 7900, 8700, 240, (x, z, i) => put(rocks[i % 3], x, z, { s: 1.4 + rnd() * 1.4 })); scatter(8, 7900, 8700, 260, (x, z) => put(kelps[(rnd() * 4) | 0], x, z));

    // the looks of the five parts of the sea (the story changes the light when somebody walks in)
    ZONES.forEach(([id, z0, z1]) => b.trigger('z_' + id, { box: [-1400, z0, 1400, z1] }, { once: false }));

    // ============================================================ living scenery: fish, a whale
    [[-260, 170, 600, 150, 260, 0.33, '#ffb03a'], [240, 230, 1500, 200, 180, -0.28, '#5ab8ff'], [0, 300, 1300, 320, 240, 0.2, '#ff6ad0'], [-150, 150, 2800, 120, 300, 0.3, '#c8ffb0'], [250, 190, 4250, 200, 220, -0.3, '#ffe96a'],
      [-280, 240, 4450, 150, 150, 0.36, '#ff8a5a'], [0, 260, 6600, 240, 120, 0.3, '#7fe8ff'], [0, 330, AZ, 520, 330, 0.16, '#ffd23a'], [0, 220, 8200, 260, 200, -0.3, '#ff9ad0']].forEach(([cx, cy, cz, rx, rz, sp, col], i) => {
      const g = P.school(13, col, 90, rnd); g.scale.setScalar(1.5); b.add(g); O.schools.push({ g, cx, cy: floorY(cz) + cy, cz, rx, rz, sp, ph: i * 1.7 });
    });
    const whale = P.whale(); whale.scale.setScalar(1.7); whale.visible = false; b.add(whale);

    // ============================================================ every frame
    const P3 = { x: 0, y: 0, z: 0 }, F = gfx.focus;
    const BUB = { n: 1, color: '#e8fbff', speed: 6, up: 30, life: 3.4, size: 6, grav: -10, drag: 0.3, glow: 0.7 }, PLK = { n: 2, colors: ['#b8ffd8', '#ffffff', '#9fe8ff'], speed: 5, life: 2.2, size: 2.6, drag: 0.4, glow: 1.2 };
    const LIF = { n: 2, colors: ['#e8fbff', '#bff4ff'], speed: 250, dir: [0, 1, 0], spread: 0.08, life: 1.3, size: 11, drag: 0.5, glow: 0.8 }, STR = { n: 5, colors: ['#e8fbff', '#bff4ff', '#ffffff'], speed: 420, dir: [0, 0.04, -1], spread: 0.05, life: 0.85, size: 10, drag: 0.2, glow: 0.8 };
    const GEY = { n: 4, colors: ['#ffffff', '#bff4ff', '#3affd8'], speed: 520, dir: [0, 1, 0], spread: 0.07, life: 1.6, size: 16, drag: 0.2, glow: 1.2 };
    let tA = 0, tB = 0;
    b.tick((t, dt) => {
      const busy = b.frozen > 0 || ui.talking || ui.open || b.cam.film || b.launching;
      tA -= dt; tB -= dt;
      // ---- the players: the canyon walls, the bubble lifts, the currents
      for (const p of b.players) {
        if (p.gunner) continue;
        const lim = Wd(p.z) + 26; if (p.x > lim) p.x = lim; else if (p.x < -lim) p.x = -lim;
        if (b.launching) continue;
        for (const L of O.lifts) {
          if (!L.on || p.y > L.y1 + 50 || p.y < L.y0 - 40) continue;
          const dx = p.x - L.x, dz = p.z - L.z; if (dx * dx + dz * dz > L.r * L.r) continue;
          const want = clamp((L.y1 - p.y) * 3, -30, L.v);
          if (p.vy < want) p.vy += (want - p.vy) * Math.min(1, dt * 5);
        }
        if (!busy) for (const S of O.streams) {
          if (p.z < S.z0 || p.z > S.z1) continue;
          const ph = (t + S.ph) % (S.on + S.off); if (ph > S.on) continue;
          let safe = false; for (const q of S.sh) if ((p.x - q[0]) * (p.x - q[0]) + (p.z - q[1]) * (p.z - q[1]) < q[2] * q[2]) safe = true;
          if (!safe) p.z -= S.push * Math.min(1, ph * 3 + 0.25) * dt;
        }
      }
      // ---- bubbles: drifting ones and plankton around the camera, the lifts, the currents, the geyser
      if (tA <= 0) {
        tA = 0.14;
        P3.x = F.x + (Math.random() - 0.5) * 1300; P3.z = F.z + (Math.random() - 0.5) * 1300; P3.y = F.y - 60 + Math.random() * 320; gfx.burst(P3, BUB);
        P3.x = F.x + (Math.random() - 0.5) * 900; P3.z = F.z + (Math.random() - 0.5) * 900; P3.y = F.y - 40 + Math.random() * 260; gfx.burst(P3, PLK);
      }
      if (tB <= 0) {
        tB = 0.05;
        for (const L of O.lifts) { if (!L.on || Math.abs(L.z - F.z) > 1500) continue; const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * L.r * 0.8; P3.x = L.x + Math.cos(a) * r; P3.z = L.z + Math.sin(a) * r; P3.y = L.y0 + Math.random() * (L.y1 - L.y0); gfx.burst(P3, LIF); }
        for (const S of O.streams) {
          if (Math.abs((S.z0 + S.z1) / 2 - F.z) > 1500) continue;
          const cyc = S.on + S.off, ph = (t + S.ph) % cyc, w = Wd(S.z0);
          if (ph < S.on) { STR.n = 5; STR.speed = 420; } else if (ph > cyc - 0.8) { STR.n = 1; STR.speed = 150; } else continue;   // (a few slow bubbles warn that it is about to blow)
          P3.x = (Math.random() - 0.5) * 2 * w; P3.z = S.z0 + Math.random() * (S.z1 - S.z0 + 160); P3.y = floorY(P3.z) + 10 + Math.random() * 230; gfx.burst(P3, STR);
        }
        if (Math.abs(8350 - F.z) < 2400) { const a = Math.random() * TAU; P3.x = Math.cos(a) * 30; P3.z = 8350 + Math.sin(a) * 30; P3.y = 30 + Math.random() * 500; gfx.burst(P3, GEY); }
      }
      // ---- the kelp that sways, the fish, the whale, the glow of the surface
      for (const K of O.kelps) { if (Math.abs(K.root.position.z - F.z) > 1500) continue; for (let i = 0; i < K.segs.length; i++) { K.segs[i].rotation.z = Math.sin(t * 1.3 + K.ph + i * 0.6) * (0.06 + i * 0.022); K.segs[i].rotation.x = Math.cos(t * 0.9 + K.ph + i * 0.5) * 0.05; } }
      for (const S of O.schools) {
        const far = Math.abs(S.cz - F.z) > 2600; S.g.visible = !far; if (far) continue;
        const a = t * S.sp + S.ph, sg = S.sp > 0 ? 1 : -1;
        S.g.position.set(S.cx + Math.cos(a) * S.rx, S.cy + Math.sin(a * 2.3) * 14, S.cz + Math.sin(a) * S.rz); S.g.rotation.y = Math.atan2(-Math.sin(a) * S.rx * sg, Math.cos(a) * S.rz * sg);
      }
      const u = (t % 80) / 38;
      if (u < 1) { whale.visible = true; whale.position.set(F.x - 2100 + u * 4200, F.y + 520 + Math.sin(t * 0.5) * 40, F.z + 1500); whale.rotation.set(Math.sin(t * 0.7) * 0.06, Math.PI / 2, 0); } else whale.visible = false;
      topMat.opacity += ((F.z > 4860 && F.z < 6340 ? 0.04 : 0.24) - topMat.opacity) * Math.min(1, dt * 1.5);
    });
  },

  async script(sc) {
    const w = sc.w, boss = w.ids.get('soggy'), seen = {};
    for (const ev of ['enter:gard', 'enter:shelf', 'enter:kelp', 'enter:wrecks', 'enter:trench', 'enter:far', 'enter:arena', 'enter:geyser', 'hit:vent', 'hit:clam', 'hit:barn', 'hit:knot']) sc.on(ev, () => { seen[ev] = true; });
    /** Wait for the first of these to happen (also true if it already has): the story can never miss a step somebody flew past. */
    const when = (...evs) => (evs.some((e) => seen[e]) ? Promise.resolve() : Promise.race(evs.map((e) => sc.event(e))));
    const open = (id, pos, colors) => { sc.remove(id); sc.burst(pos, { n: 70, colors, speed: 280, life: 1.1, size: 15, up: 60 }); sc.shake(8, 0.5); sc.sfx('u_explode'); };
    ZONES.forEach(([id]) => sc.on('enter:z_' + id, () => sc.look(LOOKS[id], 2.5)));
    sc.on('hit:vent', () => { sc.remove('plug'); sc.custom('lift', 0, true); sc.burst([0, 20, 880], { n: 60, colors: ['#e3d3a0', '#ffffff', '#bff4ff'], speed: 240, life: 1.1, size: 14, up: 120 }); sc.sfx('u_explode'); sc.toast('THE BUBBLES ARE FREE! STEP IN AND RIDE THEM UP!', 3.5); });
    sc.on('hit:clam', () => { open('gate1', [0, SHELF + 100, 1890], ['#ff6ad0', '#ffd23a', '#fff4e6']); sc.toast('THE GIANT CLAM YAWNS... THE PEARL GATE IS OPEN!', 3); });
    sc.on('hit:barn', () => { open('gate2', [0, 110, 4590], ['#8f6c46', '#cfd2c4', '#ff8a3a']); sc.toast('KABOOM! THE BARNACLE WALL IS GONE!', 3); });
    sc.on('hit:knot', () => { open('gate3', [0, 110, 6690], ['#2f9a58', '#86d868', '#ffffff']); });
    sc.on('enter:stream', () => sc.toast('A STRONG CURRENT! WAIT UNTIL THE BUBBLES STOP, THEN RUN. HIDE BEHIND THE TALL ROCKS!', 5));
    sc.on('enter:deep', () => sc.toast('IT IS DARK DOWN HERE. FOLLOW THE GLOWING PLANTS TO A BUBBLE LIFT!', 4.5));

    // ---- the splashdown
    sc.guide(null);
    await sc.wait(2.2);
    await sc.say([
      ['electro', 'This whole universe is WATER. No space at all: just sea, with bubble planets drifting in it.'],
      ['water', 'The only way out is THE GREAT GEYSER. It shoots right through the top of the sea!'],
      ['boulder', 'So we walk there, across the bottom. Good thing the Titan is heavy.'],
      ['gust', 'Everything is floaty down here. Look how high we can jump!'],
    ]);
    sc.guide('WALK INTO THE CORAL GARDENS', [0, 500]);
    await when('enter:gard', 'enter:shelf');
    sc.toast('CRABS HAVE THICK SHELLS: JUMP ON THEM, OR SWAP TO MEGA STOMP!', 4.5);
    if (!seen['enter:shelf']) { sc.guide('THE BUBBLE VENT IS PLUGGED WITH SAND. SWAP TO MEGA STOMP AND STOMP ON IT!', 'vent'); await when('hit:vent', 'enter:shelf'); }
    if (!seen['enter:shelf']) { sc.guide('RIDE THE BUBBLES UP TO THE TOP OF THE REEF', [0, SHELF, 1120]); await when('enter:shelf'); }
    // ---- Coralton and the Pearl Gate
    sc.banner('CORALTON', 'A TOWN MADE OF CORAL', 2.6);
    sc.guide('SHOOT THE PEARL OF THE GIANT CLAM WITH THE ARM BLASTERS', 'clam');
    await when('hit:clam', 'enter:kelp');
    sc.guide('GO DOWN INTO THE KELP FOREST', [0, 2160]);
    await when('enter:kelp');
    // ---- the Kelp Forest
    await sc.say([
      ['plant', 'A forest of kelp! I can hardly see my own leaves in here.'],
      ['icy', 'Careful: those jellyfish zap. Do not touch them. Blast them from far away.'],
      ['water', 'And I feel strong currents ahead. When the bubbles blow, they will carry us back.'],
    ]);
    sc.guide('CROSS THE CURRENTS WHEN THE BUBBLES STOP', [0, 3940]);
    await when('enter:wrecks');
    // ---- the Shipwreck Graveyard
    await sc.say([
      ['shine', 'Shipwrecks! Hundreds of them. Who sails a ship in a universe with no top?'],
      ['boulder', 'One of them is lying right across our way. And it is covered in barnacles.'],
      ['electro', 'Barnacles are tough. That is a job for the SHIP MISSILES.'],
    ]);
    if (!seen['hit:barn']) sc.guide('SWAP TO THE SHIP MISSILES AND BLOW UP THE BARNACLE WALL', 'barn');
    await when('hit:barn', 'enter:trench');
    sc.guide('CROSS THE DARK TRENCH', [0, 6440]);
    await when('enter:trench');
    sc.toast('JUMP FROM WRECK TO WRECK. THE BUBBLE LIFTS CARRY YOU UP!', 4.5);
    await when('enter:far');
    // ---- the Sunken Palace
    await sc.say([
      ['polly', 'A palace! With statues of... hats?'],
      ['inferno', 'The door is tied shut with a giant knot of kelp. Let me at it!'],
      ['icy', 'Under water, Inferno, your Firebird is going to be a STEAM BIRD.'],
      ['inferno', 'Steam is just fire that went swimming. Launch the Firebird!'],
    ]);
    if (!seen['hit:knot']) sc.guide('ONLY THE FIREBIRD CAN BOIL THE KELP KNOT: SWAP TO THE FIREBIRD', 'knot');
    await when('hit:knot', 'enter:arena');
    if (seen['hit:knot'] && !seen['enter:arena']) await sc.say([['inferno', 'WHOOSH! One steam bird, extra hot.'], ['plant', 'You boiled it like spaghetti. Poor kelp.']]);
    sc.guide('WALK INTO THE SUNKEN PALACE', [0, 7080]);
    await when('enter:arena');
    // ---- ADMIRAL SOGGY
    sc.guide(null); sc.freeze(true); sc.music('uni_boss');
    await sc.cam({ pos: [0, 210, 7090], look: [0, 150, 7680], secs: 1.4 });
    w.cmd('foeSet', ['soggy', { asleep: false }]); boss.data.st = 'intro'; boss.data.t = 0;
    sc.shake(6, 1.2); sc.sfx('u_alarm'); sc.burst([AX, 20, AZ + RR], { n: 60, colors: ['#e3d3a0', '#ffffff', '#bff4ff'], speed: 260, life: 1.2, size: 16, up: 140 });
    await sc.wait(1.9);
    await sc.say([
      ['serpent', 'HALT! Who goes stomping through MY palace?', NAME],
      ['serpent', 'I am ADMIRAL SOGGY, ruler of every drop of this ocean. Observe my hat.', NAME],
      ['electro', 'It is a very nice hat. We only want to reach the Great Geyser.'],
      ['serpent', 'Nobody uses MY geyser! Prepare to be... moistened!', NAME],
      ['water', 'We are already under water.'],
      ['serpent', '...EXTRA moistened!', NAME],
    ]);
    sc.camBack(); sc.freeze(false);
    sc.boss('soggy', NAME); boss.data.st = 'circle'; boss.data.t = 0.1; boss.data.i = 0;
    sc.guide('BLAST ADMIRAL SOGGY! DODGE HIS BUBBLE TORPEDOES', 'soggy');
    sc.on('blocked:soggy', () => { if (boss.data.st !== 'done' && boss.data.st !== 'leave') sc.toast('HE IS TOO SLIPPERY NOW! WAIT UNTIL HE STOPS, OR GETS STUCK.', 2.2); });
    await sc.until(() => boss.data.st === 'done');
    sc.boss(null); sc.music('uni_ocean'); sc.guide(null); sc.sfx('u_boss_down');
    for (const q of w.foes.slice()) if (!q.dead && q.group === 'soggycrabs') w.cmd('foeGone', [q.id]);
    await sc.wait(1.4);
    await sc.say([
      ['serpent', 'ENOUGH! Enough. You fight well, for a tin sailor.', NAME],
      ['serpent', 'A FINE BATTLE. I SHALL... RETREAT. WITH DIGNITY.', NAME],
      ['polly', 'Your hat is over your eyes.'],
      ['serpent', 'I KNOW where my hat is! The geyser is behind the palace. Good day!', NAME],
    ]);
    boss.data.st = 'leave'; boss.data.t = 0;
    w.after(6, () => w.cmd('foeGone', ['soggy']));
    open('gate4', [0, 120, 7830], ['#f5b82e', '#ffffff', '#ffe96a']);
    sc.toast('THE GOLDEN GATE IS OPEN!', 2.6);
    // ---- THE GREAT GEYSER
    sc.guide('STEP INTO THE GREAT GEYSER', [0, 8350]);
    await when('enter:geyser');
    sc.guide(null);
    await sc.say([['water', 'Hold on tight, everybody. Next stop: the top of the sea!'], ['gust', 'And whatever universe is on the other side!']]);
    sc.shake(8, 2); sc.launch(['#bff4ff', '#ffffff', '#3affd8']);
    await sc.wait(2.5);
    sc.done();
  },
};
