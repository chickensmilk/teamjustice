// Stage 7: THE YEARS TO COME. Planet Beta far in the future: a bright sky-city above a sea of sunset clouds.
// The team (eight of Team Justice, the League of Niceness, the Ancient League; Electro stayed home) climbs from the
// plaza where the time machine lands up to the tower-top base of THE FUTURE LEAGUE (Pixel, Byte, Comet, Grav, Neon),
// meets them one by one, and cleans the ink-soaked CONTROL CORE, the city's giant computer.
//
// How the story survives the secret tricks (flying, the team wave): the way runs along +z, and three lines right across
// the world (z2, z3, z4) say how far the team has come. Every wait of the story also ends when a later line is crossed,
// and everything the story does to the world is done again harmlessly, so skipping a part by flying only skips its talking.
import { MODELS } from '../models.js';
import { HEROES } from '../heroes.js';

const TAU = Math.PI * 2;
const WH = '#eef3f7', PALE = '#d3e4ec', TEAL = '#19b8b4', GLOWT = '#5ff5e8', NAVY = '#22304e', INK = '#3d1578', INKG = '#b04cff', GOLD = '#ffcf4a', GRASS = '#63c987', PINK = '#ff5fa8';
const CX = 0, CZ = 3815, AY = 420, AR = 235, CY = AY - 4; // the arena on top of the League's tower; where the Control Core hovers
const FUT = ['pixel', 'byte', 'comet', 'grav', 'neon'];
const adiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

const LOOK = { sky: ['#1a1f5c', '#ff8f70', '#7a4690'], fog: ['#d98a96', 1100, 5200], sun: { dir: [-0.55, 0.4, -0.6], color: '#ffc793', power: 2.7, disc: 1 }, amb: { sky: '#aab6ff', ground: '#8a5a78', power: 1.05 }, rim: { color: '#5ff5e8', power: 0.9 }, stars: 0.55, shadow: 420 };
const GOLD_LOOK = { sky: ['#0e1640', '#ffb24d', '#6a4a80'], fog: ['#c98a5e', 1200, 5600], sun: { dir: [-0.55, 0.4, -0.6], color: '#ffd890', power: 2.5, disc: 1 }, amb: { sky: '#ffe2a8', ground: '#8a6a50', power: 1.25 }, rim: { color: '#ffd84a', power: 1.3 }, stars: 0.9, shadow: 420 };

// The bad guys' numbers (given here in full so that the stage does not depend on the FOES table).
const DRONE = { model: 'drone', r: 11, h: 19, hp: 3, speed: 0, move: 'still', attack: 'shoot', sight: 320, stomp: true, gems: 1, shot: { model: 'shot_laserbad', speed: 185, r: 5, color: '#ff5040', life: 2.4 } };
const INKL = { model: 'inkling', r: 9, h: 18, hp: 2, speed: 55, move: 'walk', attack: 'touch', sight: 230, stomp: true, gems: 1 };
const CORE = { model: 'controlcore', r: 34, h: 78, hp: 54, speed: 0, move: 'still', attack: 'none', sight: 700, stomp: false, gems: 12, boss: true, shot: { model: 'shot_laserbad', speed: 200, r: 5, color: '#ff5040', life: 2.6 } };

// ---------------------------------------------------------------- THE CONTROL CORE: the city's computer, as a giant drone soaked in ink
// acts: 'idle' (eye shut), 'attack' (its ring spins up), 'open' (the shutters open: the eye is its weak spot), 'hurt', 'clean' (no ink, golden eye)
function makeCore(k) {
  const root = k.grp(), all = k.grp({ at: [0, 40, 0] }), hull = k.grp(), ink = k.grp();
  root.add(all);
  hull.add(k.ball(32, WH, { s: [1, 0.94, 1], rough: 0.32, seg: 26 }), k.torus(32.6, 2, TEAL, { rot: [Math.PI / 2, 0, 0], at: [0, 6, 0], glow: 1.2 }));
  hull.add(k.cyl(9, 15, 8, NAVY, { at: [0, 31, 0] }), k.cyl(1, 1.4, 18, NAVY, { at: [0, 43, 0], seg: 6 }), k.ball(3, PINK, { at: [0, 53, 0], glow: 2.2, seg: 10 }));
  hull.add(k.cyl(17, 10, 8, NAVY, { at: [0, -30, 0] }), k.cyl(9, 6, 3, GLOWT, { at: [0, -35, 0], glow: 2 }));
  hull.add(k.cyl(15, 17, 12, NAVY, { at: [0, -8, 31], rot: [Math.PI / 2, 0, 0], metal: 0.3, rough: 0.4 })); // the housing of the eye
  for (let i = 0; i < 3; i++) { const a = Math.PI + (i - 1) * 1.5, s = Math.sin(a), c = Math.cos(a); hull.add(k.ball(8, NAVY, { at: [s * 30, 2, c * 30], seg: 12 }), k.ball(3.2, '#ff4a5a', { at: [s * 36.5, 2, c * 36.5], glow: 2, seg: 8 })); }
  k.bake(hull);
  for (const [lon, lat, r] of [[0.95, 0.5, 11], [-1.2, 0.25, 9], [2.4, -0.3, 12], [-2.6, 0.6, 8], [0.3, 1.1, 10], [3.1, 0.9, 9], [-0.75, -0.7, 8], [1.7, -0.6, 7]]) {
    const x = Math.sin(lon) * Math.cos(lat) * 30, y = Math.sin(lat) * 29, z = Math.cos(lon) * Math.cos(lat) * 30;
    ink.add(k.ball(r, INK, { at: [x, y, z], rough: 0.18, seg: 10, s: [1, 0.9, 1] }), k.cap(r * 0.22, r * 1.1, INK, { at: [x * 1.04, y - r * 0.95, z * 1.04], rough: 0.18 }));
  }
  k.bake(ink);
  const coreMat = k.mat(INKG, { own: true, glow: 2, rough: 0.3 });
  const core = k.grp({ at: [0, -8, 39] }, k.ball(11, INKG, { mat: coreMat, shadow: false, seg: 16 }));
  const lidU = k.box(30, 14, 4, PALE, { r: 1.5, at: [0, 7, 0] }), lidL = k.box(30, 14, 4, PALE, { r: 1.5, at: [0, -7, 0] });
  const lids = k.grp({ at: [0, -8, 50.5] }, lidU, lidL);
  const rs = k.grp({}, k.torus(46, 1.5, GLOWT, { rot: [Math.PI / 2, 0, 0], glow: 1.4 }), k.ball(4, NAVY, { at: [46, 0, 0], seg: 8 }), k.ball(4, NAVY, { at: [-46, 0, 0], seg: 8 }));
  const ring = k.grp({ rot: [0.3, 0, 0.16] }, rs);
  all.add(hull, ink, core, lids, ring);
  let last = 'idle', open = 0, spin = 0, wasClean = null;
  function update(s = {}, dt = 0.016) {
    const act = s.act || 'idle', t = s.t || 0;
    if (act !== 'hurt') last = act;
    const clean = last === 'clean';
    open += ((last === 'open' || clean ? 1 : 0) - open) * Math.min(1, dt * 8);
    lidU.position.y = 7 + open * 15; lidL.position.y = -7 - open * 15;
    spin += dt * (last === 'attack' ? 4.5 : 1.1); rs.rotation.y = spin;
    all.position.set(act === 'hurt' ? Math.sin(t * 60) * 1.6 : 0, 40 + Math.sin(t * 1.3) * 1.5, 0);
    if (clean !== wasClean) { wasClean = clean; ink.visible = !clean; coreMat.color.set(clean ? GOLD : INKG); coreMat.emissive.set(clean ? GOLD : INKG); }
    coreMat.emissiveIntensity = clean ? 1.1 + Math.sin(t * 2) * 0.1 : last === 'attack' ? 1.3 + Math.sin(t * 30) * 0.3 : 0.95 + Math.sin(t * 4) * 0.12;
  }
  update({ t: 0 }, 0.016);
  return { root, update, parts: { core } };
}
MODELS.controlcore = { size: [84, 96, 84], make: (k) => makeCore(k) };

// ---------------------------------------------------------------- brains (they run on the host only)
/** A haywire helper drone: it hovers in a slow loop over its own platform (so it can never fall off) and shoots when somebody is near. */
function droneBrain(f, w, dt, still) {
  const D = f.data;
  if (D.y0 === undefined) { D.y0 = w.ground(f.home.x, f.home.z) + 16; D.a = f.t; D.R = D.R ?? 42; }
  D.a += dt * 0.55;
  const tx = f.home.x + Math.cos(D.a) * D.R, tz = f.home.z + Math.sin(D.a * 1.3) * D.R, q = Math.min(1, dt * 1.6);
  f.x += (tx - f.x) * q; f.z += (tz - f.z) * q; f.y = D.y0 + Math.sin(f.t * 2.2) * 3;
  if (still) return 'fly';
  const tg = w.nearestPlayer(f.x, f.z);
  if (!tg || tg.d > 320 || Math.abs(tg.p.y - D.y0) > 110) { f.wind = 0; return 'fly'; }
  f.ry += adiff(f.ry, Math.atan2(tg.p.x - f.x, tg.p.z - f.z)) * Math.min(1, dt * 5);
  if (f.wind > 0) { f.wind -= dt; if (f.wind <= 0) { w.foeShoot(f, tg.p); f.cool = 2.3 + w.rnd() * 1.2; } return 'attack'; }
  if (f.cool <= 0) f.wind = 0.55;
  return 'fly';
}
function summon(w, want) {
  let alive = 0; for (const q of w.foes) if (!q.dead && q.group === 'coreg') alive++;
  for (let i = alive; i < want; i++) {
    const a = w.rnd() * TAU, x = CX + Math.sin(a) * 150, z = CZ + Math.cos(a) * 150;
    const f = w.cmd('foe', ['drone', x, z, { id: 'cd' + (w.fid++), group: 'coreg', def: { ...DRONE, gems: 0 } }]);
    if (f) { f.brain = droneBrain; f.pinned = true; }
    w.cmd('burst', [[x, AY + 20, z], { n: 20, colors: [INKG, '#ffffff'], speed: 90, life: 0.6, size: 5 }]);
  }
}
/** The boss. rest → warn (thin lasers show where they will sweep) → sweep (jump over them!) → open (its eye can be hit) → rest... */
function coreBrain(f, w, dt, still) {
  const D = f.data;
  if (D.mode === undefined) { D.mode = 'rest'; D.t = 2.2; D.ph = 1; D.n = 0; f.shield = true; }
  f.x = CX; f.z = CZ; f.y = CY;
  if (still) return D.mode === 'open' ? 'open' : 'idle';
  const tg = w.nearestPlayer(CX, CZ);
  if (tg) f.ry += adiff(f.ry, Math.atan2(tg.p.x - CX, tg.p.z - CZ)) * Math.min(1, dt * (D.mode === 'open' ? 0.8 : 2));
  const ph = f.hp > f.maxHp * 0.66 ? 1 : f.hp > f.maxHp * 0.33 ? 2 : 3;
  if (ph !== D.ph) { D.ph = ph; D.call = true; w.emit('corephase', ph); if (D.mode === 'open') D.t = Math.min(D.t, 0.5); }
  D.t -= dt;
  if (D.mode === 'rest') {
    if (D.t <= 0) { D.mode = 'warn'; D.t = 1.5; D.n++; const side = D.n % 2 ? 1 : -1; D.a0 = f.ry + 1.15 * side; D.sp = -side * (ph === 1 ? 0.95 : ph === 2 ? 1.12 : 1.38); w.cmd('custom', ['beam', [1, D.a0, 0, ph === 1 ? 1 : 2]]); w.cmd('sfx', ['u_charge']); }
    return 'idle';
  }
  if (D.mode === 'warn') {
    if (D.t <= 0) { D.mode = 'sweep'; D.t = ph === 1 ? 5 : 5.6; D.shot = 1.4; w.cmd('custom', ['beam', [2, D.a0, D.sp, ph === 1 ? 1 : 2]]); w.cmd('sfx', ['u_blaster']); }
    return 'attack';
  }
  if (D.mode === 'sweep') {
    if (ph >= 2 && tg) { D.shot -= dt; if (D.shot <= 0) { D.shot = ph === 3 ? 1.2 : 1.8; w.foeShoot(f, tg.p, { h: 0.42 }); } }
    if (D.t <= 0) { D.mode = 'open'; D.t = ph === 1 ? 6.5 : ph === 2 ? 6 : 5.5; f.shield = false; w.cmd('custom', ['beam', [0, 0, 0, 1]]); w.cmd('sfx', ['u_door']); w.emit('coreopen'); }
    return 'attack';
  }
  if (D.t <= 0) { f.shield = true; D.mode = 'rest'; D.t = 1.6; if (ph >= 2 || D.call) summon(w, ph === 3 ? 3 : 2); D.call = false; }
  return 'open';
}

export default {
  id: 'future', name: 'THE YEARS TO COME', sub: 'NEW BETA CITY', kind: 'walk', avatar: 'hero', music: 'uni_future', look: LOOK,
  cmds: {
    /** The Control Core's lasers: mode 0 off, 1 a thin warning, 2 real. Every device turns them by its own clock from here. */
    beam(w, mode, a0, sp, n) { const B = w.fut && w.fut.beam; if (B) { B.mode = mode; B.a0 = a0; B.sp = sp; B.n = n; B.t0 = w.t; } },
  },

  build(b) {
    const k = b.k, rnd = b.rnd;
    const put = (o) => { b.batch(o.position.x, o.position.z).add(o); return o; };
    const fut = b.fut = { beam: { mode: 0, a0: 0, sp: 0, n: 1, t0: 0 } };
    const gold = k.grp(), mess = k.grp(); // the golden lights of the end, and the ink that is washed away
    const glow = (x, y, z, r = 4) => gold.add(k.ball(r, GOLD, { at: [x, y, z], glow: 2.2, seg: 8, shadow: false }));
    const splat = (x, y, z, r = 9, wall) => { mess.add(k.ball(r, INK, { at: [x, y, z], s: wall ? [1, 1, 0.3] : [1, 0.22, 1], rough: 0.18, seg: 10 })); if (wall) mess.add(k.cap(r * 0.2, r * 1.2, INK, { at: [x + r * 0.3, y - r, z], rough: 0.18 })); };
    b.spawn = [0, 0, 40]; b.spawnYaw = 0; b.bounds = [-520, -200, 520, 4075]; b.killY = -520;

    // ------------------------------------------------ the sky: a ringed moon, a sea of sunset clouds
    b.far(k.grp({}, k.ball(900, '#f4e6ff', { glow: 0.55, seg: 28, shadow: false }), k.torus(1500, 70, '#ffc2a0', { rot: [1.25, 0, 0.3], glow: 0.7, shadow: false }), k.torus(1750, 26, '#c8a8ff', { rot: [1.25, 0, 0.3], glow: 0.6, shadow: false })), { at: [3200, 5600, 10500] });
    b.far(k.ball(260, '#9fe8ff', { glow: 0.5, seg: 18, shadow: false }), { at: [-6500, 3600, 8000] });
    b.water(-330, { color: '#ffc0b4', opacity: 0.93, rough: 0.9, deadly: true, swell: 3, pad: 6500 });
    for (let i = 0; i < 46; i++) {
      const x = (rnd() - 0.5) * 5200, z = -900 + rnd() * 6000, s = 60 + rnd() * 110;
      put(k.puffs([[0, 0, 0, s], [s * 0.9, -s * 0.2, s * 0.2, s * 0.7], [-s * 0.8, -s * 0.15, -s * 0.3, s * 0.75], [s * 0.2, -s * 0.1, -s * 0.8, s * 0.6]], i % 3 ? '#ffd2c4' : '#f3b7d0', { at: [x, -330 + rnd() * 30, z], s: [1.6, 0.5, 1.6], seg: 10, shadow: false }));
    }

    // ------------------------------------------------ building blocks
    /** A floating deck: its top is at `top`. */
    const deck = (x, z, w, d, top, o = {}) => {
      const g = k.grp({ at: [x, top, z] });
      g.add(k.box(w, 14, d, WH, { at: [0, -7, 0], r: 4, rough: 0.5 }), k.box(w - 14, 6, d - 14, TEAL, { at: [0, -17, 0], glow: 0.9 }), k.box(w * 0.84, 28, d * 0.84, PALE, { at: [0, -33, 0], r: 8 }),
        k.box(w * 0.5, 32, d * 0.5, NAVY, { at: [0, -60, 0], r: 8 }), k.cyl(w * 0.07, w * 0.03, 40, GLOWT, { at: [0, -92, 0], glow: 1.6, shadow: false }));
      if (o.grass) g.add(k.box(w - 46, 0.9, d - 46, o.grass === true ? GRASS : o.grass, { at: [0, 0.1, 0], r: 0.4, rough: 0.9 }));
      if (o.path) g.add(k.box(o.path, 1.1, d - 8, PALE, { at: [0, 0.15, 0], rough: 0.6 }), k.box(4, 1.3, d - 30, GLOWT, { at: [-o.path / 2, 0.15, 0], glow: 0.9 }), k.box(4, 1.3, d - 30, GLOWT, { at: [o.path / 2, 0.15, 0], glow: 0.9 }));
      put(g); b.solid(null, { at: [x, top - 46, z], size: [w, 46, d] });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) glow(x + sx * (w / 2 - 6), top + 22, z + sz * (d / 2 - 6), 3.5);
    };
    /** A low rail along an edge (13 high: too high to step over, low enough to shoot over). Along x or along z only. */
    const rail = (x0, z0, x1, z1, top) => {
      const lx = Math.abs(x1 - x0), lz = Math.abs(z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, len = Math.max(lx, lz), n = Math.max(1, Math.round(len / 42));
      const g = k.grp({ at: [mx, top, mz] }, k.box(lx || 2.6, 2.6, lz || 2.6, GLOWT, { at: [0, 12, 0], glow: 0.9 }));
      for (let i = 0; i <= n; i++) { const t = i / n - 0.5; g.add(k.box(3, 11, 3, WH, { at: [lx ? t * lx : 0, 5.5, lz ? t * lz : 0] })); }
      put(g); b.solid(null, { at: [mx, top, mz], size: [Math.max(lx, 4), 13, Math.max(lz, 4)] });
    };
    const rails = (x, z, w, d, top, gapS, gapN, side = true) => { // gaps: [[x0, x1], ...] left open on the south / north edge
      const edge = (zz, gaps) => { let from = x - w / 2; for (const [a, c] of [...gaps, [x + w / 2, 0]]) { if (a - from > 8) rail(from, zz, a, zz, top); from = c; } };
      edge(z - d / 2 + 2, gapS); edge(z + d / 2 - 2, gapN);
      if (side) { rail(x - w / 2 + 2, z - d / 2, x - w / 2 + 2, z + d / 2, top); rail(x + w / 2 - 2, z - d / 2, x + w / 2 - 2, z + d / 2, top); }
    };
    /** Things that are not there until the story switches them on (a light bridge, a vine): a hidden picture + blocks that are off. */
    const gated = (name, parts, extra) => {
      const g = k.grp();
      parts.forEach((p, i) => { g.add(k.box(p.w, p.h, p.d, p.color, { at: [p.x, p.top - p.h / 2, p.z], glow: p.glow, r: 1.5 })); const s = b.solid(null, { at: [p.x, p.top - p.h, p.z], size: [p.w, p.h, p.d], id: name + i }); s.on = false; });
      if (extra) extra(g);
      k.bake(g); g.visible = false; b.add(g, { name });
    };
    const tree = (x, top, z, s = 1, col = GRASS) => b.prop(k.grp({}, k.cyl(2, 3, 24, WH, { at: [0, 12, 0], seg: 8 }), k.puffs([[0, 32, 0, 13], [9, 27, 3, 9], [-8, 28, -4, 10], [2, 26, -9, 8]], col, { seg: 10 }),
      k.ball(2, PINK, { at: [10, 22, 8], glow: 2, seg: 6 }), k.ball(2, '#ffe14d', { at: [-11, 24, 2], glow: 2, seg: 6 }), k.ball(2, GLOWT, { at: [2, 20, -13], glow: 2, seg: 6 })), { at: [x, top, z], s, ry: rnd() * TAU, solid: 4 });
    const bed = (x, top, z, w, d) => { const g = k.grp({ at: [x, top, z] }, k.box(w, 6, d, WH, { at: [0, 3, 0], r: 2 }), k.box(w - 5, 2, d - 5, '#4fae6a', { at: [0, 6, 0] })); for (let i = 0; i < 7; i++) g.add(k.ball(2.4, [PINK, '#ffe14d', '#ffffff', '#b08cff'][i % 4], { at: [(rnd() - 0.5) * (w - 12), 8.5, (rnd() - 0.5) * (d - 10)], seg: 6, glow: 0.5 })); put(g); b.solid(null, { at: [x, top, z], size: [w, 6, d] }); };
    const neon = (text, w, h, color, at, ry) => put(k.grp({ at, rot: [0, ry, 0] }, k.box(w + 10, h + 8, 3, NAVY, { at: [0, 0, -2.2], r: 2 }), k.box(w + 14, 2, 4, color, { at: [0, -h / 2 - 5, -2], glow: 1.6 }),
      k.decal(w, h, (c, W, H) => { c.fillStyle = color; c.font = 'bold ' + H * 0.66 + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H * 0.54, W * 0.95); }, { glow: 2.4, px: 5 })));
    const towers = [];
    const tower = (x, z, top, r, kind) => {
      const base = -720, h = top - base, g = k.grp({ at: [x, 0, z] }), tint = kind % 2 ? TEAL : GLOWT, boxy = kind % 3 === 2;
      g.add(boxy ? k.box(r * 1.5, h, r * 1.5, WH, { at: [0, base + h / 2, 0], r: 10, rough: 0.5 }) : k.cyl(r * 0.8, r, h, WH, { at: [0, base + h / 2, 0], seg: 14, rough: 0.5 }));
      for (let y = top - 50, i = 0; y > -340 && i < 6; y -= 135, i++) { const rr = r * (0.8 + 0.2 * (top - y) / h) + 1.5; g.add(boxy ? k.box(r * 1.5 + 3, 9, r * 1.5 + 3, tint, { at: [0, y, 0], glow: 1.1 }) : k.cyl(rr, rr, 9, tint, { at: [0, y, 0], seg: 14, glow: 1.1 })); }
      if (kind % 3 === 0) g.add(k.ball(r * 0.8, TEAL, { at: [0, top, 0], s: [1, 0.55, 1], seg: 14, rough: 0.35 }), k.cyl(1.5, 3, r * 1.2, WH, { at: [0, top + r * 0.9, 0], seg: 6 }), k.ball(4, PINK, { at: [0, top + r * 1.5, 0], glow: 2.2, seg: 8 }));
      else if (kind % 3 === 1) g.add(k.cone(r * 0.8, r * 1.6, WH, { at: [0, top + r * 0.8, 0], seg: 14 }), k.torus(r * 1.3, 3, tint, { at: [0, top - 18, 0], rot: [Math.PI / 2, 0, 0], glow: 1.5 }));
      else g.add(k.box(r * 1.1, 26, r * 1.1, TEAL, { at: [0, top + 13, 0], r: 6, rough: 0.4 }), k.box(5, r, 5, WH, { at: [r * 0.3, top + 26 + r / 2, 0] }), k.ball(4, PINK, { at: [r * 0.3, top + 28 + r, 0], glow: 2.2, seg: 8 }));
      put(g); towers.push([x, z, top, r, boxy]);
    };

    // ------------------------------------------------ AREA 1: the plaza where the time machine lands
    {
      const g = k.grp({ at: [0, 0, 280] });
      g.add(k.box(760, 16, 800, WH, { at: [0, -8, 0], r: 5, rough: 0.5 }), k.box(744, 7, 784, TEAL, { at: [0, -19, 0], glow: 0.9 }), k.box(660, 40, 700, PALE, { at: [0, -42, 0], r: 12 }),
        k.cyl(230, 120, 120, NAVY, { at: [0, -120, 0], seg: 20 }), k.cyl(110, 140, 560, WH, { at: [0, -450, 0], seg: 18 }), k.cyl(121, 121, 12, GLOWT, { at: [0, -230, 0], seg: 18, glow: 1.2 }));
      // the floor: rings round the statue, a lane to the museum and the bridge
      g.add(k.cyl(250, 250, 0.8, PALE, { at: [0, 0.1, 20], seg: 48, rough: 0.7 }), k.cyl(206, 206, 0.9, WH, { at: [0, 0.2, 20], seg: 48 }), k.cyl(200, 200, 1, '#8fdcd8', { at: [0, 0.25, 20], seg: 48, rough: 0.6 }),
        k.cyl(150, 150, 1.1, WH, { at: [0, 0.3, 20], seg: 48 }), k.cyl(118, 118, 1.2, GLOWT, { at: [0, 0.3, 20], seg: 40, glow: 0.7 }), k.cyl(112, 112, 1.3, PALE, { at: [0, 0.35, 20], seg: 40 }));
      g.add(k.box(90, 0.8, 250, PALE, { at: [0, 0.1, -255] }), k.box(110, 0.8, 250, PALE, { at: [0, 0.1, 275] }), k.box(4, 1.2, 240, GLOWT, { at: [-55, 0.2, 275], glow: 0.9 }), k.box(4, 1.2, 240, GLOWT, { at: [55, 0.2, 275], glow: 0.9 }));
      for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) g.add(k.box(150, 0.8, 80, i % 2 ? '#bfe9e6' : GRASS, { at: [sx * 270, 0.15, -290 + i * 190], r: 0.3, rough: 0.9 }));
      put(g); b.solid(null, { at: [0, -60, 280], size: [760, 60, 800] });
    }
    rails(0, 280, 760, 800, 0, [], [[-50, 50]]);
    for (let i = 0; i < 8; i++) { glow(-378, 20, -100 + i * 110); glow(378, 20, -100 + i * 110); }
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { tree(sx * (235 + (i % 2) * 70), 0, -10 + i * 190, 1.1 + (i % 2) * 0.3, i % 2 ? '#3fd6b0' : GRASS); bed(sx * 300, 0, 85 + i * 190, 70, 24); }
    // the time machine
    if (MODELS.timemachine) b.prop('timemachine', { at: [0, 0, -62], ry: 0, solid: true });
    else { b.prop(k.grp({}, k.cyl(26, 30, 8, NAVY, { at: [0, 4, 0] }), k.cyl(22, 24, 30, '#c9d2e6', { at: [0, 23, 0], metal: 0.4, rough: 0.35 }), k.ball(22, '#7fd4ff', { at: [0, 38, 0], s: [1, 0.8, 1], glow: 0.5 }), k.torus(28, 2.2, GOLD, { at: [0, 22, 0], rot: [Math.PI / 2, 0, 0], glow: 1.2 }),
      k.torus(31, 1.6, '#c05cff', { at: [0, 30, 0], rot: [1.1, 0, 0.5], glow: 1.4 }), k.cyl(1, 1, 22, NAVY, { at: [0, 64, 0] }), k.ball(3.5, PINK, { at: [0, 76, 0], glow: 2.2 })), { at: [0, 0, -62] }); b.solid(null, { at: [0, 0, -62], size: [1, 60, 1], r: 30 }); }
    // the statue of Team Justice: all nine, in gold, round a pillar that carries their emblem
    {
      const SG = k.mat('#e9b94c', { metal: 0.45, rough: 0.34, glow: 0.14 }), g = k.grp();
      g.add(k.cyl(84, 90, 10, WH, { at: [0, 5, 0], seg: 28 }), k.cyl(86, 86, 3, GLOWT, { at: [0, 10.5, 0], seg: 28, glow: 1 }), k.cyl(70, 78, 14, PALE, { at: [0, 17, 0], seg: 28 }), k.cyl(13, 18, 150, WH, { at: [0, 99, 0], seg: 14 }),
        k.torus(30, 4, '#e9b94c', { at: [0, 204, 0], mat: SG }), k.slab([[-17, 2], [-10, 9], [-4, 2], [14, 20], [20, 14], [-4, -12]], 5, '#e9b94c', { at: [0, 202, 0], mat: SG }));
      b.prop(g, { at: [0, 0, 300] }); b.solid(null, { at: [0, 0, 300], size: [1, 24, 1], r: 86 });
      ['inferno', 'water', 'electro', 'plant', 'polly', 'gust', 'icy', 'shine', 'boulder'].forEach((id, i) => {
        const def = MODELS['hero_' + id]; if (!def) return;
        try {
          const m = def.make(k, { key: 'hero_' + id, w: 24, h: 30, frame: 0, tint: null });
          if (m.update) for (let j = 0; j < 24; j++) m.update({ act: i % 3 === 1 ? 'cast' : 'cheer', t: 0.3 + j * 0.05, vx: 0, vy: 0, onFloor: true, frame: 0 }, 0.05);
          m.root.traverse((o) => { if (o.isMesh) { o.material = SG; o.castShadow = true; } });
          const a = Math.PI + i * TAU / 9; b.prop(m.root, { at: [Math.sin(a) * 47, 24, 300 + Math.cos(a) * 47], ry: a, s: 2.9 });
        } catch (e) { /* a hero that cannot be cast in gold is left out */ }
      });
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5; glow(Math.sin(a) * 96, 6, 300 + Math.cos(a) * 96, 5); }
      glow(0, 204, 300, 9); splat(52, 25, 262, 10); splat(-70, 11, 330, 12);
      b.lamp('#ffd27a', 1.1, 260, [0, 90, 210]);
      b.use('statue', { at: [0, 0, 196], r: 46, prompt: 'LOOK' });
      put(k.grp({ at: [0, 0, 205] }, k.box(44, 12, 6, NAVY, { at: [0, 8, 0], rot: [-0.5, 0, 0], r: 1.5 }), k.box(40, 9, 1, GOLD, { at: [0, 9, -3], rot: [-0.5, 0, 0], glow: 0.8 })));
    }
    // the museum of Team Justice: an arch and six exhibits along the lane
    for (const sx of [-1, 1]) { put(k.grp({ at: [sx * 98, 0, 436] }, k.cyl(7, 9, 170, WH, { at: [0, 85, 0], seg: 12 }), k.cyl(9.5, 9.5, 5, GLOWT, { at: [0, 60, 0], seg: 12, glow: 1.1 }), k.cyl(9, 9, 5, GLOWT, { at: [0, 120, 0], seg: 12, glow: 1.1 }))); b.solid(null, { at: [sx * 98, 0, 436], size: [1, 170, 1], r: 9 }); glow(sx * 98, 178, 436, 5); }
    put(k.box(214, 10, 12, WH, { at: [0, 172, 436], r: 3 })); // (high up: the camera must pass under it)
    neon('MUSEUM OF TEAM JUSTICE', 176, 22, '#ffd84a', [0, 150, 430], Math.PI);
    const EX = [[-125, 468], [125, 468], [-125, 540], [125, 540], [-125, 612], [125, 612]];
    const things = [
      () => k.grp({ at: [0, 40, 0] }, k.slab([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const a = i * TAU / 10, r = i % 2 ? 6 : 14; return [Math.sin(a) * r, Math.cos(a) * r]; }), 5, '#fff3a0', { glow: 2 })), // the light star (game 1)
      () => b.MODELS.flag ? null : k.box(4, 30, 4, PINK, { at: [0, 40, 0] }),
      () => k.grp({ at: [0, 38, 0], rot: [0.5, 0, 0] }, k.torus(10, 5, '#d9a05a', {}), k.torus(10, 5.2, PINK, { s: [1, 1, 0.6], at: [0, 0, 1.6] })), // the donut (game 2)
      () => null,
      () => k.grp({ at: [0, 40, 0], rot: [0, 0, 0.4] }, k.slab([[0, -16], [5, -6], [6, 6], [0, 18], [-6, 6], [-5, -6]], 1.5, '#c8553a', { round: true }), k.box(1.2, 36, 1.8, '#f4ecd8', {})), // a T. rex feather (game 2)
      () => k.grp({ at: [0, 38, 0], rot: [-0.3, 0, 0] }, k.box(11, 20, 2, NAVY, { r: 1.5 }), k.box(9, 16, 0.6, '#9fe8ff', { at: [0, 0.5, 1.1], glow: 1.8 })), // "an ancient glowing rock"
    ];
    EX.forEach(([x, z], i) => {
      const g = k.grp({ at: [x, 0, z] }, k.cyl(17, 20, 6, NAVY, { at: [0, 3, 0], seg: 16 }), k.cyl(13, 15, 18, WH, { at: [0, 15, 0], seg: 16 }), k.cyl(15.5, 15.5, 2.5, GLOWT, { at: [0, 24, 0], seg: 16, glow: 1.2 }),
        k.torus(19, 1.2, GLOWT, { at: [0, 42, 0], glow: 1.5 }));
      const t = things[i](); if (t) g.add(t);
      put(g); b.solid(null, { at: [x, 0, z], size: [1, 26, 1], r: 19 });
      if (i === 1 && MODELS.flag) b.prop('flag', { at: [x, 25, z], s: 0.8, ry: -1.2 });
      if (i === 3 && MODELS.jet) b.prop('jet', { at: [x, 30, z], s: 0.8, ry: -1.9 });
      b.use('ex' + i, { at: [x - Math.sign(x) * 28, 0, z], r: 40, prompt: 'LOOK' });
    });
    // the panel of the light bridge, and the bridge
    put(k.grp({ at: [72, 0, 652] }, k.cyl(9, 12, 14, NAVY, { at: [0, 7, 0], seg: 10 }), k.box(34, 24, 5, NAVY, { at: [0, 26, 0], r: 2 })));
    b.solid(null, { at: [72, 0, 652], size: [1, 14, 1], r: 11 });
    b.add(k.grp({ at: [72, 26, 649] }, ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => k.box(5.5, 5.5, 1, [PINK, '#ff4a5a', INKG, '#ffe14d'][(i * 7) % 4], { at: [-11 + (i % 4) * 7.3, 7.5 - Math.floor(i / 4) * 7.3, 0], glow: 1.8, shadow: false }))), { name: 'paneloff' });
    b.add(k.box(28, 18, 1, GLOWT, { at: [72, 26, 649], glow: 2, shadow: false }), { name: 'panelon' }).visible = false;
    splat(60, 0.5, 640, 11); splat(84, 30, 655, 7, true);
    b.target('panel', { at: [72, 26, 648], r: 28, needs: 'pixel' });
    gated('bridge', [{ w: 92, h: 6, d: 306, x: 0, top: 0, z: 832, color: GLOWT, glow: 1.1 }], (g) => { for (const sx of [-1, 1]) g.add(k.box(4, 5, 306, WH, { at: [sx * 46, 1, 832], glow: 0.4 })); });
    for (const sx of [-1, 1]) { put(k.grp({ at: [sx * 56, 0, 672] }, k.cyl(4, 5, 30, WH, { at: [0, 15, 0], seg: 8 }), k.ball(5, GLOWT, { at: [0, 33, 0], glow: 2, seg: 8 }))); }
    neon('NEW BETA CITY', 210, 34, GLOWT, [-470, 170, 240], Math.PI / 2);
    neon('NOODLES', 84, 20, PINK, [470, 96, 470], -Math.PI / 2);
    put(k.grp({ at: [478, 60, 470] }, k.box(26, 60, 120, WH, { r: 6 }), k.cyl(4, 2, 30, GLOWT, { at: [0, -42, 0], glow: 1.6 })));
    put(k.grp({ at: [-478, 120, 240] }, k.box(26, 130, 250, WH, { r: 6 }), k.cyl(6, 3, 40, GLOWT, { at: [0, -80, 0], glow: 1.6 })));

    // ------------------------------------------------ AREA 2: the sky gardens (Byte, the inky pipes, the moving walkway; Comet, the star bridge)
    deck(0, 1150, 380, 330, 0, { grass: true, path: 84 });
    rails(0, 1150, 380, 330, 0, [[-50, 50]], [[-100, -10], [10, 100]]);
    for (const sx of [-1, 1]) { put(k.grp({ at: [sx * 60, 0, 990] }, k.cyl(4, 5, 150, WH, { at: [0, 75, 0], seg: 8 }))); }
    put(k.box(134, 8, 8, WH, { at: [0, 152, 990], r: 3 })); neon('SKY GARDENS', 104, 20, '#7dffb0', [0, 134, 986], Math.PI);
    put(k.grp({ at: [0, 0, 1150] }, k.cyl(34, 36, 8, WH, { at: [0, 4, 0], seg: 24 }), k.cyl(30, 30, 1, '#7fe8ff', { at: [0, 8, 0], seg: 24, glow: 0.9 }), k.cyl(4, 7, 26, WH, { at: [0, 17, 0], seg: 10 }), k.ball(7, GLOWT, { at: [0, 33, 0], glow: 2, seg: 10 })));
    b.solid(null, { at: [0, 0, 1150], size: [1, 8, 1], r: 35 }); b.lamp(GLOWT, 0.9, 170, [0, 44, 1150]);
    for (const [x, z, s, c] of [[-140, 1030, 1.3, GRASS], [140, 1040, 1.1, '#3fd6b0'], [-145, 1215, 1, '#3fd6b0'], [150, 1265, 1.4, GRASS], [110, 1120, 0.9, '#ffb0d8']]) tree(x, 0, z, s, c);
    bed(-110, 0, 1130, 26, 70); bed(112, 0, 1195, 26, 60);
    const PIPES = [[-150, 1085, 1], [150, 1150, -1], [-140, 1280, 1]];
    PIPES.forEach(([x, z, dir], i) => {
      put(k.grp({ at: [x, 0, z] }, k.tube([[-dir * 30, -40, 0], [-dir * 26, 8, 0], [-dir * 18, 22, 0], [0, 24, 0]], 11, TEAL, { seg: 16, rough: 0.4 }), k.cyl(13.5, 13.5, 6, WH, { at: [-1, 24, 0], rot: [0, 0, Math.PI / 2], seg: 14 })));
      b.solid(null, { at: [x - dir * 16, 0, z], size: [1, 34, 1], r: 13 });
      b.add(k.grp({ at: [x + dir * 4, 24, z] }, k.ball(11, INK, { s: [0.7, 1, 1], rough: 0.18, seg: 12 }), k.cap(2.4, 12, INK, { at: [dir * 2, -11, 3], rough: 0.18 }), k.ball(7, INK, { at: [dir * 6, -22, 2], s: [1, 0.25, 1], rough: 0.18 }),
        k.ball(1.8, '#ffffff', { at: [dir * 7, 3, -3.5], seg: 6 }), k.ball(1.8, '#ffffff', { at: [dir * 7, 3, 3.5], seg: 6 })), { name: 'plug' + i });
      b.target('pipe' + i, { at: [x + dir * 8, 22, z], r: 30, needs: ['water', 'bubbles'] });
    });
    put(k.grp({ at: [78, 0, 1288] }, k.cyl(9, 12, 14, NAVY, { at: [0, 7, 0], seg: 10 }), k.box(30, 22, 6, '#aab6c8', { at: [0, 25, 0], r: 2, metal: 0.4, rough: 0.35 }), k.cyl(3, 3, 9, GOLD, { at: [-9, 25, -4], rot: [Math.PI / 2, 0, 0], glow: 1.2 }), k.cyl(3, 3, 9, '#ff5a5a', { at: [9, 25, -4], rot: [Math.PI / 2, 0, 0], glow: 1.2 })));
    b.solid(null, { at: [78, 0, 1288], size: [1, 14, 1], r: 11 });
    b.target('console', { at: [78, 25, 1284], r: 28, needs: 'gadget' });
    const belt = () => k.bake(k.grp({}, k.box(84, 8, 84, NAVY, { at: [0, 4, 0], r: 3 }), k.box(72, 1, 72, TEAL, { at: [0, 8.1, 0], glow: 0.6 }), ...[0, 1, 2].map((i) => k.box(34, 1, 7, WH, { at: [0, 8.5, -22 + i * 22], glow: 1.3 })), k.cyl(7, 3, 12, GLOWT, { at: [0, -6, 0], glow: 2, shadow: false })));
    b.platform({ at: [-55, -8, 1359], to: [-55, 92, 1621], size: [84, 8, 84], secs: 4.6, wait: 1.6, id: 'walk0', obj: belt(), moving: false });
    b.platform({ at: [55, -8, 1359], to: [55, 92, 1621], size: [84, 8, 84], secs: 4.6, wait: 1.6, id: 'walk1', obj: belt(), moving: false, phase: 6.2 });
    deck(0, 1815, 360, 300, 100, { grass: '#7fd6a0', path: 84 });
    rails(0, 1815, 360, 300, 100, [[-100, -10], [10, 100]], [[-42, 42]]);
    for (const [x, z, s, c] of [[-135, 1700, 1.2, '#3fd6b0'], [-140, 1900, 1.4, GRASS], [140, 1880, 1, '#ffb0d8'], [130, 1760, 0.9, GRASS]]) tree(x, 100, z, s, c);
    bed(-100, 100, 1800, 24, 70); bed(102, 100, 1830, 24, 60);
    put(k.grp({ at: [72, 100, 1948] }, k.cyl(3, 5, 46, WH, { at: [0, 23, 0], seg: 8 }), k.torus(11, 1.6, GOLD, { at: [0, 54, 0], glow: 1 }), k.slab([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const a = i * TAU / 10, r = i % 2 ? 3.6 : 8.5; return [Math.sin(a) * r, Math.cos(a) * r]; }), 3, '#8a7a50', { at: [0, 54, 0] })));
    b.solid(null, { at: [72, 100, 1948], size: [1, 46, 1], r: 5 });
    b.add(k.slab([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const a = i * TAU / 10, r = i % 2 ? 4 : 9.5; return [Math.sin(a) * r, Math.cos(a) * r]; }), 3.4, '#fff0b0', { at: [72, 154, 1948], glow: 2.4, shadow: false }), { name: 'lanternon' }).visible = false;
    b.target('lantern', { at: [72, 154, 1946], r: 30, needs: 'star' });
    gated('star', Array.from({ length: 11 }, (_, i) => ({ w: 82, h: 5, d: 14.6, x: 0, top: 100 + (i + 1) * 70 / 12, z: 1965 + (i + 0.5) * 14.1, color: i % 2 ? '#fff0b0' : '#ffe08a', glow: 1.3 })));

    // ------------------------------------------------ AREA 3: the high rails (Grav and the fallen stones; the vine; Neon, the magnet bridge, the laser door)
    deck(0, 2250, 320, 260, 170, { path: 76 });
    rails(0, 2250, 320, 260, 170, [[-44, 44]], [[-36, 36]]);
    tree(-120, 170, 2300, 1.2, '#b08cff'); tree(118, 170, 2180, 1, '#b08cff'); bed(-105, 170, 2215, 24, 60);
    put(k.grp({ at: [50, 170, 2262] }, k.cyl(16, 18, 4, NAVY, { at: [0, 2, 0], seg: 16 }), k.cyl(14, 14, 1, '#b08cff', { at: [0, 4.3, 0], seg: 16, glow: 1.3 })));
    put(k.grp({ at: [0, 204, 2372] }, k.ball(9, '#2e1660', { seg: 14, rough: 0.3 }), k.torus(14, 1.4, '#b08cff', { rot: [Math.PI / 2, 0, 0], glow: 1.8 }), k.torus(14, 1.4, '#b08cff', { rot: [0, 0.6, 0], glow: 1.8 }), k.cyl(1.2, 1.2, 26, NAVY, { at: [0, -21, 0], seg: 6 })));
    b.target('anchor', { at: [0, 204, 2372], r: 28, needs: 'gravity' }); b.lamp('#b08cff', 0.8, 150, [0, 215, 2360]);
    const STONES = [[-96, 30], [84, 52], [-60, 20], [110, 44], [-24, 34]].map(([sx, dy], i) => ({ id: 'stone' + i, from: [sx, 170 + (i + 1) * 16 - 12 - 120 - dy, 2398 + i * 34], to: [0, 170 + (i + 1) * 16 - 12, 2398 + i * 34] }));
    // (no `r` for these b.box blocks: b.box hands `r` on to the block, which would turn it into a thin round pillar)
    STONES.forEach((s, i) => { const o = b.box(66, 12, 40, i % 2 ? PALE : WH, { id: s.id, at: s.from }); o.obj.add(k.box(58, 2, 32, '#b08cff', { at: [0, -0.5, 0], glow: 1.2, shadow: false })); });
    fut.stones = STONES;
    deck(0, 2704, 340, 300, 250, { grass: true, path: 80 });
    rails(0, 2704, 340, 300, 250, [[-36, 36]], [[-38, 38]]);
    for (const [x, z, s, c] of [[-130, 2600, 1.3, GRASS], [135, 2640, 1.1, '#3fd6b0'], [-125, 2800, 1, '#ffb0d8'], [130, 2790, 1.4, GRASS]]) tree(x, 250, z, s, c);
    bed(100, 250, 2715, 24, 64);
    put(k.grp({ at: [60, 250, 2836] }, k.cyl(2.5, 4, 14, '#3fa84a', { at: [0, 7, 0], seg: 8 }), k.ball(13, '#5fc86a', { at: [0, 24, 0], s: [1, 1.15, 1], seg: 14 }), k.cone(5, 10, '#3fa84a', { at: [0, 42, 0], seg: 8 }), k.ball(3, PINK, { at: [0, 30, 12], glow: 1.6, seg: 8 })));
    b.solid(null, { at: [60, 250, 2836], size: [1, 14, 1], r: 6 });
    b.target('pod', { at: [60, 274, 2834], r: 30, needs: 'plant' });
    gated('vine', Array.from({ length: 8 }, (_, i) => ({ w: 74, h: 5, d: 17.6, x: 0, top: 250 + (i + 1) * 50 / 9, z: 2854 + (i + 0.5) * 17, color: i % 2 ? '#4fbe5e' : '#3fa84a' })),
      (g) => { for (const sx of [-1, 1]) { g.add(k.tube([[sx * 38, 244, 2850], [sx * 42, 266, 2890], [sx * 36, 284, 2940], [sx * 40, 298, 2992]], 3.2, '#2f8a3e', { seg: 14 })); for (let i = 0; i < 4; i++) g.add(k.ball(4, i % 2 ? PINK : '#ffe14d', { at: [sx * 40, 262 + i * 11, 2876 + i * 32], glow: 1.2, seg: 8 })); } });
    deck(0, 3110, 320, 240, 300, { path: 84 });
    rails(0, 3110, 320, 240, 300, [[-40, 40]], [[-45, 45]]);
    tree(-125, 300, 3180, 1.2, '#ff8ad8'); tree(-120, 300, 3050, 0.9, '#3fd6b0');
    put(k.grp({ at: [40, 300, 3105] }, k.cyl(26, 28, 5, NAVY, { at: [0, 2.5, 0], seg: 20 }), k.cyl(24, 24, 1, PINK, { at: [0, 5.2, 0], seg: 20, glow: 1.3 })));
    b.solid(null, { at: [40, 300, 3105], size: [1, 5.5, 1], r: 27 });
    for (const [x, c] of [[96, '#3fffd0'], [-16, PINK]]) put(k.grp({ at: [x, 300, 3128] }, k.cyl(2, 3, 40, WH, { at: [0, 20, 0], seg: 6 }), k.cone(7, 12, c, { at: [0, 44, 0], rot: [Math.PI, 0, 0], glow: 1.8, seg: 10 })));
    b.lamp(PINK, 0.9, 170, [40, 350, 3090]);
    { // the metal bridge that flew off (a magnet pulls it back)
      const o = b.box(84, 8, 190, '#b8c4d4', { id: 'draw', at: [262, 304, 3325], metal: 0.55, rough: 0.3 });
      o.obj.add(k.box(6, 6, 190, TEAL, { at: [-39, 9, 0], glow: 0.9 }), k.box(6, 6, 190, TEAL, { at: [39, 9, 0], glow: 0.9 }), k.box(30, 18, 5, '#e04848', { at: [-30, 20, -93], r: 2 }), k.box(10, 6, 5.5, '#eef3f7', { at: [-40, 26, -93] }), k.box(10, 6, 5.5, '#eef3f7', { at: [-20, 26, -93] }), k.cyl(5, 3, 14, GLOWT, { at: [0, -7, 0], glow: 2, shadow: false }));
    }
    b.target('magnet', { at: [232, 324, 3236], r: 36, needs: 'magnet' });
    // the ledge of the League's tower, its laser door and the lift
    {
      const g = k.grp({ at: [0, 300, 3470] }, k.box(264, 14, 104, WH, { at: [0, -7, 0], r: 4 }), k.box(250, 6, 90, TEAL, { at: [0, -17, 0], glow: 0.9 }), k.box(200, 90, 70, PALE, { at: [0, -62, 14], r: 8 }), k.box(84, 1, 92, PALE, { at: [0, 0.2, 0] }));
      // (nothing here is higher than the arena floor at 420, plus a rail: from up there the camera looks back over it)
      for (const sx of [-1, 1]) g.add(k.box(72, 118, 12, WH, { at: [sx * 96, 59, 42], r: 3 }), k.box(74, 6, 14, GLOWT, { at: [sx * 96, 84, 42], glow: 1.2 }), k.box(4, 132, 68, PALE, { at: [sx * 59, 66, 83] }), k.box(6, 134, 6, GLOWT, { at: [sx * 59, 67, 117], glow: 1.1 }));
      // the lift shaft has a floor of its own and a thick back wall, so nobody drops into the clouds when the lift is up, or walks out under the arena
      g.add(k.box(124, 14, 68, WH, { at: [0, -7, 85] }), k.box(124, 60, 100, PALE, { at: [0, -44, 104], r: 6 }), k.box(124, 92, 40, PALE, { at: [0, 46, 137] }), k.box(8, 92, 1, GLOWT, { at: [0, 46, 116.6], glow: 1.1 }));
      put(g); b.solid(null, { at: [0, 254, 3470], size: [264, 46, 104] }); b.solid(null, { at: [0, 254, 3555], size: [124, 46, 66] }); b.solid(null, { at: [0, 300, 3607], size: [124, 92, 40] });
      for (const sx of [-1, 1]) { b.solid(null, { at: [sx * 96, 300, 3512], size: [72, 118, 12] }); b.solid(null, { at: [sx * 59, 300, 3553], size: [4, 132, 68] }); }
      rails(0, 3470, 264, 104, 300, [[-45, 45]], [[-132, 132]]);
    }
    { const o = b.box(120, 118, 8, NAVY, { id: 'door', at: [0, 300, 3512] }); o.obj.add(k.box(8, 118, 9, PINK, { at: [0, 59, 0], glow: 1.4 }), k.torus(30, 3, '#3fffd0', { at: [0, 62, -4.6], glow: 1.4 })); }
    put(k.grp({ at: [0, 372, 3500] }, k.cone(11, 18, '#ffb0f0', { at: [0, 9, 0], seg: 6, glow: 1.1, rough: 0.2 }), k.cone(11, 18, '#ffb0f0', { at: [0, -9, 0], rot: [Math.PI, 0, 0], seg: 6, glow: 1.1, rough: 0.2 })));
    b.target('crystal', { at: [0, 372, 3498], r: 32, needs: 'laser' }); b.lamp(PINK, 0.8, 150, [0, 370, 3480]);
    splat(-100, 370, 3505, 12, true); splat(96, 345, 3505, 9, true);
    b.platform({ at: [0, 300, 3553], to: [0, 416, 3553], size: [112, 4, 64], secs: 4, wait: 2.4, id: 'lift', color: '#9fe8e0' }); // (thin: a hero steps onto it from the shaft floor)

    // ------------------------------------------------ AREA 4: the top of the tower: the Future League's base, and the Control Core
    {
      const g = k.grp({ at: [CX, AY, CZ] });
      g.add(k.cyl(AR, AR - 14, 30, WH, { at: [0, -15, 0], seg: 44, rough: 0.5 }), k.cyl(AR - 10, AR - 10, 8, GLOWT, { at: [0, -34, 0], seg: 44, glow: 1 }), k.cyl(AR - 16, 150, 110, PALE, { at: [0, -92, 0], seg: 30 }),
        k.cyl(150, 170, 900, WH, { at: [0, -596, 0], seg: 22 }), k.cyl(157, 157, 12, TEAL, { at: [0, -240, 0], seg: 22, glow: 1.1 }), k.cyl(162, 162, 12, TEAL, { at: [0, -420, 0], seg: 22, glow: 1.1 }));
      g.add(k.cyl(214, 214, 0.8, PALE, { at: [0, 0.1, 0], seg: 44, rough: 0.7 }), k.cyl(170, 170, 0.9, WH, { at: [0, 0.2, 0], seg: 44 }), k.cyl(164, 164, 1, GLOWT, { at: [0, 0.25, 0], seg: 44, glow: 0.6 }), k.cyl(158, 158, 1.1, '#bfe9e6', { at: [0, 0.3, 0], seg: 44, rough: 0.6 }),
        k.cyl(76, 76, 1.2, NAVY, { at: [0, 0.35, 0], seg: 32 }), k.cyl(60, 60, 1.3, INKG, { at: [0, 0.4, 0], seg: 32, glow: 0.5 }), k.cyl(54, 54, 1.4, NAVY, { at: [0, 0.45, 0], seg: 32 }));
      put(g); b.solid(null, { at: [CX, AY - 30, CZ], size: [1, 30, 1], r: AR });
      for (let i = 0; i < 40; i++) { // the rim: posts too close together to slip through, open where the lift comes up
        const a = i * TAU / 40, x = CX + Math.sin(a) * 229, z = CZ + Math.cos(a) * 229;
        if (Math.cos(a) < 0 && Math.abs(x) < 62) continue;
        put(k.grp({ at: [x, AY, z] }, k.cyl(5, 6, 22, WH, { at: [0, 11, 0], seg: 8 }), k.ball(4, GLOWT, { at: [0, 25, 0], glow: 1.8, seg: 8 })));
        b.solid(null, { at: [x, AY, z], size: [1, 24, 1], r: 12 }); if (i % 2) glow(x, AY + 34, z, 3.5);
      }
      put(k.torus(229, 1.6, GLOWT, { at: [CX, AY + 17, CZ], rot: [Math.PI / 2, 0, -Math.PI / 2 + 0.3], glow: 1, arc: TAU - 0.6 }));
      FUT.forEach((id, i) => { // five pylons, one for each of the Future League
        const a = (i - 2) * 0.62, x = CX + Math.sin(a) * 268, z = CZ + Math.cos(a) * 268, h = HEROES[id];
        put(k.grp({ at: [x, AY, z], rot: [0, a, 0] }, k.box(26, 150, 14, WH, { at: [0, 30, 0], r: 4 }), k.box(18, 60, 3, h.main, { at: [0, 60, -8], glow: 1.1 }), k.ball(8, h.light, { at: [0, 112, 0], glow: 1.8, seg: 10 }), k.box(30, 10, 60, PALE, { at: [0, -40, -30], r: 3 })));
      });
      neon('FUTURE LEAGUE HQ', 230, 32, GLOWT, [CX, AY + 96, CZ + 258], Math.PI);
      // the beacon behind: inky purple now, golden at the end
      put(k.grp({ at: [CX, AY, CZ + 300] }, k.cyl(8, 26, 520, WH, { at: [0, 180, 0], seg: 10 }), k.cyl(30, 40, 160, PALE, { at: [0, -120, 0], seg: 12 })));
      for (let i = 0; i < 3; i++) { mess.add(k.torus(46 - i * 9, 4, INKG, { at: [CX, AY + 250 + i * 70, CZ + 300], rot: [Math.PI / 2, 0, 0], glow: 2 })); gold.add(k.torus(46 - i * 9, 4, GOLD, { at: [CX, AY + 250 + i * 70, CZ + 300], rot: [Math.PI / 2, 0, 0], glow: 2.2 })); }
      mess.add(k.ball(13, INKG, { at: [CX, AY + 445, CZ + 300], glow: 2.2, seg: 10 })); gold.add(k.ball(14, GOLD, { at: [CX, AY + 445, CZ + 300], glow: 2.4, seg: 10 }));
      for (const [x, z, r] of [[-120, 3700, 14], [130, 3900, 16], [-90, 3960, 12], [60, 3690, 9], [170, 3760, 11]]) splat(x, AY + 0.6, z, r);
      b.lamp(INKG, 1, 260, [CX, AY + 120, CZ]); b.lamp(GLOWT, 0.7, 200, [0, AY + 60, 3640]);
    }
    const core = b.foe('controlcore', CX, CZ, { id: 'core', y: CY, s: 1.4, ry: Math.PI, asleep: true, def: CORE, brain: coreBrain });
    core.pinned = true; core.shield = true; if (core.parts && core.parts.core) core.core = { part: core.parts.core, r: 22 }; // only its eye can be hit (low enough for shots that fly flat or roll)
    b.model('controlcore', { at: [CX, CY, CZ], ry: Math.PI, s: 1.4, name: 'coreclean', state: { act: 'clean' } }).root.visible = false;
    fut.beams = [0, 1].map(() => { const m = k.box(4, 4, 184, '#ff1a3c', { glow: 2.1, shadow: false, at: [0, 0, 146] }), g = k.grp({ at: [CX, AY + 9, CZ] }, m); g.visible = false; b.add(g); return { g, m }; });
    b.add(k.grp({ at: [0, AY, 3668] }, k.torus(24, 3.5, GOLD, { at: [0, 30, 0], glow: 1.5 }), k.torus(17, 1.6, '#fff3c0', { at: [0, 30, 0], glow: 1.6 }), k.cyl(21, 21, 1.5, '#ffb84a', { at: [0, 30, 0], rot: [Math.PI / 2, 0, 0], glow: 0.7, opacity: 0.6, seg: 24 }), k.cyl(26, 30, 4, NAVY, { at: [0, 2, 0], seg: 20 })), { name: 'portal' }).visible = false;

    // ------------------------------------------------ the city around: towers, floating gardens, hover cars on rails
    for (let z = -500, i = 0; z < 4700; z += 235, i++) for (const sx of [-1, 1]) {
      tower(sx * (790 + rnd() * 420), z + rnd() * 120, -60 + rnd() * 520 + z * 0.14, 62 + rnd() * 62, i + (sx > 0 ? 1 : 0) + Math.floor(rnd() * 3));
      if (i % 2 === 0) tower(sx * (1650 + rnd() * 900), z + rnd() * 200, 300 + rnd() * 900 + z * 0.12, 110 + rnd() * 90, i + Math.floor(rnd() * 3));
    }
    for (let i = 0; i < 7; i++) tower((i - 3) * 520 + rnd() * 120, 4800 + rnd() * 500, 700 + rnd() * 700, 100 + rnd() * 80, i);
    for (let i = 0; i < 5; i++) tower((i - 2) * 560 + rnd() * 100, -900 - rnd() * 500, 100 + rnd() * 500, 90 + rnd() * 70, i + 1);
    for (const [x, z, top, r] of towers) { const rr = r * 0.86 + 3; gold.add(k.cyl(rr, rr, 16, GOLD, { at: [x, top - 96, z], seg: 12, glow: 1.8, shadow: false }), k.ball(6, GOLD, { at: [x, top + r * 1.6 + 8, z], glow: 2.4, seg: 6, shadow: false })); }
    for (let i = 0; i < 12; i++) { // little gardens floating in the distance
      const sx = i % 2 ? 1 : -1, x = sx * (560 + rnd() * 120), z = 150 + i * 330 + rnd() * 120, y = -40 + i * 34 + rnd() * 60, s = 0.8 + rnd() * 0.7;
      put(k.grp({ at: [x, y, z], s }, k.cyl(46, 40, 10, WH, { at: [0, -5, 0], seg: 16 }), k.cyl(40, 40, 1, GRASS, { at: [0, 0.3, 0], seg: 16, rough: 0.9 }), k.cyl(38, 12, 30, PALE, { at: [0, -25, 0], seg: 14 }), k.cyl(5, 2, 20, GLOWT, { at: [0, -48, 0], glow: 1.8, shadow: false }),
        k.cyl(2, 3, 22, WH, { at: [10, 11, -6], seg: 6 }), k.puffs([[10, 30, -6, 13], [18, 25, -2, 9], [3, 26, -10, 9]], i % 3 ? GRASS : '#ffb0d8', { seg: 8 }), k.puffs([[-16, 9, 8, 9], [-8, 7, 14, 7]], '#3fd6b0', { seg: 8 })));
    }
    const LANES = [[-640, 40, 1, 150], [640, 150, -1, 190], [-680, 330, -1, 170], [660, 470, 1, 210]];
    for (const [x, y] of LANES) put(k.box(3, 3, 5600, GLOWT, { at: [x, y - 9, 2000], glow: 1.2, shadow: false }));
    const cars = [];
    LANES.forEach(([x, y, dir, sp], li) => { for (let j = 0; j < 2; j++) {
      const c = [PINK, '#ffd84a', GLOWT, '#ff8a3a'][(li + j) % 4];
      const g = k.bake(k.grp({}, k.box(16, 7, 36, c, { r: 3 }), k.box(12, 6, 16, '#bfeeff', { r: 3, at: [0, 5, -2], glow: 0.5 }), k.box(11, 2, 3, '#fff3c0', { at: [0, 0, 18.5], glow: 2.2 }), k.box(13, 2, 13, GLOWT, { at: [0, -4.4, 0], glow: 2 })));
      g.scale.setScalar(2.2); g.rotation.y = dir > 0 ? 0 : Math.PI; g.position.set(x, y, 0); b.add(g); cars.push({ g, dir, sp, off: j * 2800 + li * 700 });
    } });

    // ------------------------------------------------ gems, hearts, flags
    b.gemLine([0, 14, 75], [0, 14, 190], 6); b.gemRing(0, 14, 300, 118, 12); b.gemLine([0, 14, 452], [0, 14, 640], 8); b.gemLine([0, 14, 705], [0, 14, 960], 9);
    b.gemRing(0, 14, 1150, 62, 8); b.gemLine([-55, 34, 1420], [-55, 96, 1580], 4); b.gemLine([55, 34, 1420], [55, 96, 1580], 4);
    b.gemLine([0, 114, 1700], [0, 114, 1930], 7); b.gemLine([0, 124, 1985], [0, 178, 2105], 5);
    b.gemLine([0, 184, 2160], [0, 184, 2330], 5); STONES.forEach((s) => b.gem(0, s.to[1] + 12 + 16, s.to[2]));
    b.gemRing(0, 264, 2704, 70, 8); b.gemLine([0, 270, 2870], [0, 306, 2975], 4);
    b.gemLine([-60, 314, 3030], [-60, 314, 3200], 5); b.gemLine([0, 316, 3250], [0, 316, 3400], 6); b.gemLine([0, 320, 3553], [0, 420, 3553], 4);
    b.gemRing(CX, AY + 14, CZ, 185, 12);
    b.heart(150, 114, 1705); b.heart(-140, 264, 2600); b.heart(100, 314, 3470); b.heart(-178, AY + 14, CZ + 40); b.heart(178, AY + 14, CZ + 40);
    b.checkpoint(-85, 1040); b.checkpoint(-95, 1705); b.checkpoint(-85, 2175); b.checkpoint(-95, 3025); b.checkpoint(-66, 3636);

    // ------------------------------------------------ the people and the bad guys
    b.npc('pixel', 'hero_pixel', { at: [62, 0, 178], ry: Math.PI, name: 'PIXEL' });
    b.npc('byte', 'hero_byte', { at: [46, 0, 1100], ry: Math.PI, name: 'BYTE' });
    b.npc('comet', 'hero_comet', { at: [0, 100, 1846], ry: Math.PI, name: 'COMET', act: 'walk' });
    b.npc('grav', 'hero_grav', { at: [50, 180, 2262], ry: Math.PI, name: 'GRAV', act: 'sit', solid: false });
    b.npc('neon', 'hero_neon', { at: [40, 305.5, 3105], ry: Math.PI, name: 'NEON', act: 'cheer', solid: false });
    const drone = (x, z, group, R) => { const f = b.foe('drone', x, z, { group, def: DRONE, brain: droneBrain, data: { R } }); f.pinned = true; return f; };
    const inkl = (x, z, group) => b.foe('inkling', x, z, { group, def: INKL });
    drone(-210, 330, 'plaza', 50); drone(205, 365, 'plaza', 50); drone(-150, 545, 'plaza', 40); drone(175, 575, 'plaza', 40); inkl(-250, 200, 'plaza'); inkl(255, 235, 'plaza'); inkl(0, 480, 'plaza');
    drone(-105, 1770, 'g2', 36); drone(105, 1800, 'g2', 36); drone(0, 1905, 'g2', 30); inkl(-70, 1890, 'g2'); inkl(80, 1740, 'g2');
    drone(-95, 2650, 'h1', 36); drone(100, 2700, 'h1', 36); drone(0, 2780, 'h1', 30); inkl(-60, 2745, 'h1'); inkl(70, 2800, 'h1');
    drone(-100, 3170, 'h2', 28); drone(110, 3055, 'h2', 26);

    // ------------------------------------------------ where the story listens
    b.trigger('z2', { box: [-520, 992, 520, 1052] }); b.trigger('z3', { box: [-520, 2126, 520, 2186] }); b.trigger('z4', { box: [-520, 3594, 520, 3664] }, { y0: AY - 22 });
    b.trigger('g2', { box: [-520, 1672, 520, 1960] }, { y0: 92 }); b.trigger('h1', { box: [-520, 2560, 520, 2850] }, { y0: 242 }); b.trigger('h2', { box: [-520, 2996, 520, 3226] }, { y0: 292 }); b.trigger('ledge', { box: [-520, 3426, 520, 3506] }, { y0: 292 });
    b.trigger('portal', { at: [0, 3668], r: 30 }, { y0: AY - 10 }).on = false;
    b.trigger('tm', { at: [0, -30], r: 62 }).on = false;

    // the golden lights and the ink are two pictures of their own, so that the end can swap them
    k.bake(gold); gold.visible = false; b.add(gold, { name: 'goldlights' }); k.bake(mess); b.add(mess, { name: 'inkmess' });

    // ------------------------------------------------ every frame: the hover cars, the boss's lasers (each device looks after its own players)
    b.tick((t, dt) => {
      for (const c of cars) { const z = ((c.off + t * c.sp) % 5600); c.g.position.z = c.dir > 0 ? -800 + z : 4800 - z; }
      const B = fut.beam, bs = fut.beams;
      if (!B.mode) { if (bs[0].g.visible) { bs[0].g.visible = false; bs[1].g.visible = false; } return; }
      const a = B.a0 + B.sp * (b.t - B.t0), live = B.mode === 2, w = live ? 1.7 : 0.4;
      for (let i = 0; i < 2; i++) { const q = bs[i]; q.g.visible = i < B.n && (live || Math.floor(t * 12) % 2 === 0); q.g.rotation.y = a + i * Math.PI; q.m.scale.set(w, w, 1); }
      if (!live) return;
      for (const p of b.players) {
        if (p.gunner || p.y > AY + 15 || p.y < AY - 30) continue;
        const dx = p.x - CX, dz = p.z - CZ, d = Math.hypot(dx, dz); if (d < 54 || d > 240) continue;
        const pa = Math.atan2(dx, dz);
        for (let i = 0; i < B.n; i++) { const df = adiff(a + i * Math.PI, pa); if (Math.cos(df) > 0 && Math.abs(Math.sin(df)) * d < 4 + p.r * 0.8) { b.hurt(p, CX, CZ); break; } }
      }
    });
  },

  async script(sc) {
    const w = sc.w;
    let reached = 1; // how far the team has come: the lines across the world (see the top of the file), and the decks in between
    for (const [id, n] of [['z2', 2], ['g2', 2.5], ['z3', 3], ['h1', 3.3], ['h2', 3.6], ['ledge', 3.8], ['z4', 4]]) sc.on('enter:' + id, () => { reached = Math.max(reached, n); });
    const past = (n) => reached >= n;
    const did = {}; // which locks are open
    // (a lock that was opened early, by a team wave say, is not waited for again)
    const LOCK = { 'hit:panel': 'bridge', 'hit:console': 'walk', 'hit:lantern': 'star', 'hit:anchor': 'stones', 'hit:pod': 'vine', 'hit:magnet': 'draw', 'hit:crystal': 'door' };
    const wait = (ev, n) => (LOCK[ev] && did[LOCK[ev]] ? Promise.resolve() : Promise.race([sc.event(ev), sc.until(() => past(n))]));
    const say = async (n, lines) => { if (!past(n)) await sc.say(lines); };
    const open = (name, cnt) => { sc.show(name, true); for (let i = 0; i < cnt; i++) sc.solid(name + i, true); };
    const joined = new Set();
    /** A hero of the Future League joins (once). Player one becomes that hero at once, because the next lock needs their power. */
    const join = (id, quiet) => {
      if (joined.has(id)) return; joined.add(id);
      const G = w.G, n = w.ids.get(id), h = HEROES[id];
      w.cmd('team', [[...new Set([...G.heroes, id])], G.leagues.includes('future') ? G.leagues : [...G.leagues, 'future']]);
      if (n) { sc.burst([n.x, n.y + 16, n.z], { n: 30, colors: [h.main, h.light, '#ffffff'], speed: 90, life: 0.7, size: 5 }); sc.npcOff(id); sc.show(id, false); sc.npcAt(id, [n.x, -900, n.z]); }
      sc.sfx('u_join');
      if (quiet) { sc.toast(h.name + ' CAUGHT UP AND JOINED THE TEAM!', 2.6); return; }
      sc.toast(h.name + ' JOINED THE TEAM! YOU ARE ' + h.name + ' NOW.', 3.4);
      try { w.chooseHero(w.players[0], id); } catch (e) { /* the player keeps the hero they had */ }
    };
    /** Beat every bad guy of a group: the arrow points at one of them. */
    const hunt = async (text, group, n) => {
      while (!past(n)) {
        const f = w.foes.find((q) => !q.dead && q.group === group); if (!f) return;
        sc.guide(text + ' (' + sc.foes(group) + ' LEFT)', f.id);
        await wait('dead:' + f.id, n);
      }
    };
    // What the locks do to the world. Each works at any time and only once, whoever opens it and however (a team wave opens them all).
    const once = (name, fn) => () => { if (did[name]) return; did[name] = true; fn(); };
    const A = {
      bridge: once('bridge', () => { open('bridge', 1); sc.show('paneloff', false); sc.show('panelon', true); sc.sfx('u_door'); sc.flash([72, 30, 640], GLOWT, 3, 220, 0.8); sc.toast('THE LIGHT BRIDGE IS ON!'); }),
      walk: once('walk', () => { sc.plat('walk0', true); sc.plat('walk1', true); sc.sfx('u_lever'); sc.flash([78, 30, 1280], '#ffe14d', 3, 200, 0.8); sc.toast('THE MOVING WALKWAY IS RUNNING!'); }),
      star: once('star', () => { open('star', 11); sc.show('lanternon', true); sc.sfx('u_power_light'); sc.flash([72, 154, 1948], '#fff0b0', 4, 260, 1); sc.toast('THE STAR BRIDGE IS SHINING!'); }),
      stones: once('stones', () => { sc.sfx('u_transform'); sc.flash([0, 204, 2372], '#b08cff', 3, 240, 1); sc.toast('THE STONES FLOAT UP!'); w.fut.stones.forEach((s, i) => { w.after(i * 0.35, () => { sc.move(s.id, s.to, 1.5).catch(() => {}); }); }); }),
      vine: once('vine', () => { open('vine', 8); sc.sfx('u_power_plant'); sc.burst([0, 270, 2900], { n: 40, colors: ['#4fd35a', '#b8f0a0', PINK], speed: 120, life: 0.9, size: 5 }); sc.toast('A VINE BRIDGE GROWS!'); }),
      draw: once('draw', () => { sc.sfx('u_power_bolt'); sc.toast('CLANG! THE BRIDGE COMES BACK!'); sc.move('draw', [0, 292, 3325], 2).catch(() => {}); }),
      door: once('door', () => { sc.sfx('u_door'); sc.flash([0, 372, 3496], PINK, 4, 260, 1); sc.toast('THE TOWER DOOR OPENS!'); sc.move('door', [0, 176, 3512], 1.6).catch(() => {}); }),
    };
    sc.on('hit:panel', A.bridge); sc.on('hit:console', A.walk); sc.on('hit:lantern', A.star); sc.on('hit:anchor', A.stones); sc.on('hit:pod', A.vine); sc.on('hit:magnet', A.draw); sc.on('hit:crystal', A.door);
    let washed = 0;
    [[-150, 1085, 1], [150, 1150, -1], [-140, 1280, 1]].forEach(([x, z, dir], i) => sc.on('hit:pipe' + i, () => {
      washed++; sc.remove('plug' + i); sc.sfx('u_power_water'); sc.burst([x + dir * 8, 24, z], { n: 26, colors: ['#58c8ff', '#ffffff', INKG], speed: 110, life: 0.7, size: 5 });
      if (!past(2.5)) { sc.foe('inkling', x + dir * 34, z, { group: 'pipes', def: INKL }); sc.toast(washed < 3 ? 'AN INKLING POPS OUT! ' + washed + ' OF 3 PIPES ARE CLEAN.' : 'ALL THE PIPES ARE CLEAN!'); }
    }));
    // the museum
    const SHOW = [
      [[null, 'THE LIGHT STAR (A COPY). Team Justice took it back from King Mischief, long ago.', 'MUSEUM'], [null, 'The real one is busy bringing peace. Please do not steal this one either.', 'MUSEUM']],
      [[null, 'A CHECKPOINT FLAG. For a thousand years, people have felt a little braver next to one.', 'MUSEUM'], ['gust', 'I feel braver already.']],
      [[null, 'A DONUT FROM LONG AGO, with a hero\'s name on it. PLEASE DO NOT LICK THE GLASS.', 'MUSEUM'], ['polly', 'It says POLLY! That is MY donut!'], ['icy', 'It is a thousand years old, Polly.'], ['polly', '...Still mine.']],
      [[null, 'THE FIREBIRD. Electro\'s great jet. It once crashed into a cloud. Nobody knows how.', 'MUSEUM'], ['water', 'Clouds are fluffy.'], ['polly', 'I was the pilot. We do not talk about it.']],
      [[null, 'A REAL T. REX FEATHER, brought home through time. The T. rex did not roar. It hissed.', 'MUSEUM'], ['ooma', 'We know. We lived next door.']],
      [[null, 'AN ANCIENT GLOWING ROCK. People stared at these all day. Nobody remembers why.', 'MUSEUM'], ['ooma', 'See? A glowing rock!'], ['water', '...Fine. It is a rock.']],
    ];
    SHOW.forEach((lines, i) => sc.on('use:ex' + i, () => sc.say(lines)));
    sc.on('use:statue', () => sc.say([[null, 'TEAM JUSTICE. The nine heroes who saved the galaxy. We remember.', 'THE STATUE'], ['shine', 'Even Electro is up there! He will be so proud.'], ['boulder', 'They made my muscles too small.']]));

    // ================================================ AREA 1: the plaza
    await sc.wait(1.4);
    await say(2, [['inferno', 'The future! Look at this place!'], ['ooma', 'What is this glowing rock?'], ['water', 'A phone.'], ['kinno', 'And that glowing rock?'], ['water', 'Also a phone.'], ['shine', 'Look! A giant statue... of US!']]);
    sc.sfx('u_alarm');
    await say(2, [['drone', 'BZZT. HELLO, CITIZENS. PLEASE STAND STILL. YOU WILL NOW BE... SPLATTED.', 'HELPER DRONE'], ['pixel', 'Wh-wh-whoa! Over here! By the st-statue!', 'A GLITCHY KID']]);
    sc.guide('TALK TO THE GLITCHY KID BY THE STATUE', 'pixel');
    await wait('talked:pixel', 2);
    await say(2, [['pixel', 'Are you... T-Team Justice?! The REAL ones?! I grew up on st-stories about you!'], ['pixel', 'I am Pixel, of THE FUTURE LEAGUE. Purple ink got into the city network.'],
      ['pixel', 'Now our helper drones have gone haywire. Everybody is hiding indoors.'], ['inferno', 'Ink... That is Octavia. She reaches even here.'],
      ['pixel', 'The ink sits in the CONTROL CORE, on top of our tower. Can I come? P-please?']]);
    join('pixel', past(2));
    await hunt('BEAT THE HAYWIRE DRONES AND INKLINGS', 'plaza', 2);
    await say(2, [['pixel', 'The light bridge to the Sky Gardens is off. Its p-panel only listens to pixels!'], ['pixel', 'On the way: the Museum of Team Justice. You are ALL in it.']]);
    sc.guide('ONLY PIXELS RESTART THE BRIDGE PANEL: SHOOT IT AS PIXEL', 'panel');
    await wait('hit:panel', 2); A.bridge();
    sc.guide('CROSS THE LIGHT BRIDGE TO THE SKY GARDENS', [0, 0, 1020]);
    await sc.until(() => past(2));

    // ================================================ AREA 2: the sky gardens
    join('pixel', true);
    sc.guide('TALK TO THE LITTLE ROBOT', 'byte');
    await wait('talked:byte', 2.5);
    await say(2.5, [['byte', 'Beep! Visitors found. Hero level: LEGENDARY. Oh, my circuits.'], ['byte', 'I am Byte. I fix things. But the walkway pipes are full of inklings!'], ['byte', 'My gadgets cannot wash. Do you have anybody... splashy?'], ['water', 'Splashy is my middle name.']]);
    while (washed < 3 && !past(2.5)) {
      const i = [0, 1, 2].find((j) => !w.ids.get('pipe' + j).done);
      sc.guide('WASH THE INKY PIPES (' + washed + ' OF 3): HOLD SWAP, CHOOSE WATER GIRL OR BUBBLE BEA', 'pipe' + (i ?? 0));
      await Promise.race([sc.event('hit:pipe0'), sc.event('hit:pipe1'), sc.event('hit:pipe2'), sc.until(() => past(2.5))]);
    }
    await say(2.5, [['byte', 'Pipes: clean. Water: flowing. Inklings: moved out.'], ['byte', 'Now the walkway needs a restart. Stand back. This is a job for a GADGET.']]);
    join('byte', past(2.5));
    sc.guide('ONLY A GADGET STARTS THE WALKWAY: SHOOT THE CONSOLE AS BYTE', 'console');
    await wait('hit:console', 2.5); A.walk();
    sc.guide('RIDE THE MOVING WALKWAY UP', [0, 100, 1720]);
    await sc.until(() => past(2.5));
    join('byte', true);
    await say(3, [['comet', 'Hi! Bye! Hi again! I am Comet! I cannot stop: the drones are after me!'], ['gust', 'She is faster than my wind.']]);
    await hunt('SAVE COMET: BEAT THE DRONES', 'g2', 3);
    sc.act('comet', 'idle'); sc.guide('TALK TO COMET', 'comet');
    await wait('talked:comet', 3);
    await say(3, [['comet', 'Phew! I ran round the city nine times. I counted.'], ['comet', 'You are Team Justice! I have your poster. And your lunch box. And your socks.'], ['comet', 'The star bridge only lights up for stardust. Lucky you: I am full of it!']]);
    join('comet', past(3));
    sc.guide('ONLY STARDUST LIGHTS THE STAR LANTERN: SHOOT IT AS COMET', 'lantern');
    await wait('hit:lantern', 3); A.star();
    sc.guide('CLIMB THE STAR BRIDGE', [0, 170, 2160]);
    await sc.until(() => past(3));

    // ================================================ AREA 3: the high rails
    join('byte', true); join('comet', true);
    sc.guide('TALK TO THE ONE WHO FLOATS', 'grav');
    await wait('talked:grav', 3.3);
    await say(3.3, [['grav', 'Hmmmm. Welcome. I felt you coming. You are... heavy with heroism.'], ['grav', 'I am Grav. The lift stones fell when the ink came. I have been thinking about them.'], ['gust', 'For how long?'], ['grav', 'Three days. Thinking is slow. Gravity is patient.']]);
    join('grav', past(3.3));
    sc.guide('ONLY GRAVITY LIFTS THE FALLEN STONES: SHOOT THE ANCHOR AS GRAV', 'anchor');
    await wait('hit:anchor', 3.3); A.stones();
    sc.guide('JUMP UP THE FLOATING STONES', [0, 250, 2600]);
    await sc.until(() => past(3.3));
    join('grav', true);
    await say(3.6, [['plant', 'A seed pod! Even in the future there are plants. Good.'], ['grav', 'It will grow a bridge. But it only listens to a gardener.']]);
    sc.guide('ONLY PLANTS GROW THE VINE BRIDGE: HOLD SWAP, CHOOSE PLANT WOMAN, SHOOT THE POD', 'pod');
    await wait('hit:pod', 3.6); A.vine();
    sc.guide('CROSS THE VINE BRIDGE', [0, 300, 3020]);
    await sc.until(() => past(3.6));
    await say(4, [['neon', 'TA-DAAA! Lasers! Lights! ME! ...Oh. You are really them. Be cool, Neon. Be cool.'], ['neon', 'I am Neon! The bridge to our tower flew off when the Core went inky.'], ['neon', 'It is made of metal. Very shiny. Like me.'], ['clink', 'Metal? Leave it to my magnets.']]);
    sc.guide('ONLY A MAGNET PULLS THE BRIDGE BACK: HOLD SWAP, CHOOSE CLINK, SHOOT THE RED MAGNET', 'magnet');
    await wait('hit:magnet', 3.8); A.draw();
    await say(4, [['neon', 'And NOW, the big finish! Our tower door only opens for a laser show.'], ['neon', 'Watch closely. Or do it yourself. As ME.']]);
    join('neon', past(4));
    sc.guide('ONLY A LASER OPENS THE TOWER DOOR: SHOOT THE PINK CRYSTAL AS NEON', 'crystal');
    await wait('hit:crystal', 4); A.door();
    sc.guide('RIDE THE LIFT TO THE TOP OF THE TOWER', [0, AY, 3640]);
    await sc.until(() => past(4));

    // ================================================ AREA 4: the Control Core
    for (const id of FUT) join(id, true);
    sc.guide(null);
    await sc.cam({ pos: [70, AY + 70, CZ - 235], look: [CX, AY + 44, CZ], secs: 1.6, hold: 0.5 });
    await sc.say([['controlcore', 'GOOD EVENING. THE CITY IS NOW 100 PERCENT INK. PLEASE DO NOT RESIST.', 'THE CONTROL CORE'], ['byte', 'That is our city computer! It used to say good morning and water the plants!'],
      ['grav', 'The ink sits in its eye. When the eye opens... strike.'], ['inferno', 'Team Justice and friends: let us clean it up!']]);
    sc.camBack();
    w.cmd('foeSet', ['core', { asleep: false }]); sc.boss('core', 'THE CONTROL CORE'); sc.music('uni_boss');
    sc.guide('JUMP OVER THE LASERS! WHEN ITS EYE OPENS, HIT THE EYE!', 'core');
    let told = 0;
    sc.on('blocked:core', () => sc.toast('ITS EYE IS SHUT! JUMP THE LASERS AND WAIT FOR IT TO OPEN.', 2.4));
    sc.on('coreopen', () => { if (told++ < 3) sc.toast('THE EYE IS OPEN: HIT IT NOW!', 2); });
    sc.on('corephase', (ph) => sc.toast(ph === 2 ? 'THE CORE CALLS ITS DRONES! TWO LASERS NOW!' : 'THE INK IS LOSING ITS GRIP! KEEP GOING!', 2.6));
    await sc.event('dead:core');
    sc.custom('beam', 0, 0, 0, 1); sc.boss(null); sc.guide(null);
    for (const f of w.foes) if (!f.dead && f.group === 'coreg') w.cmd('foeGone', [f.id]);
    sc.show('coreclean', true); sc.remove('inkmess'); sc.show('goldlights', true); sc.look(GOLD_LOOK, 3); sc.music('uni_future'); sc.shake(5, 0.8); sc.flash([CX, AY + 40, CZ], GOLD, 5, 500, 1.5);
    sc.burst([CX, AY + 50, CZ], { n: 80, colors: [GOLD, '#ffffff', GLOWT], speed: 200, life: 1.4, size: 6, grav: 40 });
    await sc.wait(1.2);
    await sc.cam({ pos: [-150, AY + 150, CZ - 420], look: [CX, AY + 60, CZ], secs: 2.4, hold: 0.8 });
    await sc.say([['controlcore', '...GOOD MORNING! ALL SYSTEMS CLEAN. WHY IS EVERYBODY ON MY ROOF?', 'THE CONTROL CORE'], ['pixel', 'It is b-back! Look! The whole city is lighting up gold!'],
      ['neon', 'Team Justice... can the Future League come with you? Please say yes. I already packed.'], ['inferno', 'Octavia is as big as a galaxy. We need every hero there is. Welcome aboard!'],
      ['comet', 'YES! I will race you to the time machine! ...I am back. I won.'], ['ooma', 'I still do not know what a phone is.'], ['water', 'Nobody does, really.']]);
    sc.camBack();
    sc.show('portal', true); sc.enable('portal', true); sc.sfx('u_portal');
    sc.guide('JUMP INTO THE GOLDEN PORTAL: BACK TO THE TIME MACHINE', 'portal');
    await sc.event('enter:portal');
    sc.sfx('u_portal'); sc.flash([0, AY + 30, 3668], '#ffffff', 5, 300, 0.6);
    sc.tele(0, 0, 150, Math.PI); sc.enable('tm', true);
    sc.guide('EVERYBODY INTO THE TIME MACHINE!', 'tm');
    await sc.event('enter:tm');
    await sc.say([['pixel', 'A r-real time machine! It is so... old. I love it.'], ['byte', 'Seat belts: none. Cup holders: none. Adventure level: MAXIMUM.'], ['inferno', 'Next stop: home. Electro\'s surprise had better be a big one.']]);
    sc.done();
  },
};
