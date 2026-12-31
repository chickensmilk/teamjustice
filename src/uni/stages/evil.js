// Stage 11: THE UNIVERSE OF EVIL. Octavia knocked the JUSTICE TITAN into a universe where there are no villagers and nobody
// good: only bad guys, and proud of it. The giant robot walks across a huge planet (a toy-sized evil kingdom under its feet):
//   1. THE THORN WASTES     the crash site, thorn forests, two rivers of lava, the grumpy village of GRUMBLETON (a crowd: MEGA STOMP)
//   2. THE GREAT WALL       four towers to knock out (SHIP MISSILES reach far: they power a shield over the gate), then the gate,
//                           which only MEGA STOMP or MISSILES can smash,
//                           and behind it GRIMSVILLE: the evil school, the evil bakery, statues of the emperor everywhere
//   3. THE LAVA FIELDS      stone slabs, moving stones, an island, geysers on a causeway
//   4. THE BLACK CASTLE     EMPEROR GRIM (shield up: dodge; shield down: blast him, THE FIREBIRD hits hardest). He does not die:
//                           he sulks and stomps off. Behind his throne is the DARK ENGINE: the jump point to the next universe.
// The road runs north (+z) all the way, along x = 0. The story only ever waits for lines that cross the whole world (they cannot be
// flown around) or for things that a later line also sets off, so that flying over a part never breaks it.
import { gfx } from '../gfx.js';
import { FOES } from '../models.js';
import { makeParts, C } from './_evil_parts.js';

const TAU = Math.PI * 2, HW = 900, LAVA = -34, PY = 150;      // HW: half the width you can walk; PY: how high the castle stands
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const turn = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

// ---------------------------------------------------------------- the lie of the land
const RIVERS = [700, 1560];                                      // rivers of lava across the Thorn Wastes
const riverZ = (i, x) => RIVERS[i] + Math.sin(x * 0.007 + i) * 45;
const ISLES = [[0, 4650, 200, 20], [0, 5960, 170, 16], [470, 3990, 78, 30], [-520, 5300, 92, 24]];   // x, z, radius, height
const MOUNDS = [[-680, 2180], [680, 2180]];                      // the far gate towers stand on these
const BASIN = [3480, 6640], RIDGE = 6090;                         // the Lava Fields; the geyser causeway starts at RIDGE
function H(x, z) {
  let y = 22 + Math.sin(x * 0.0043 + 1.3) * 11 + Math.cos(z * 0.0036) * 13 + Math.sin((x + z) * 0.0091) * 6;
  const dc = Math.hypot(x, z); y += -30 * sm(150, 40, dc) + 16 * Math.max(0, 1 - Math.abs(dc - 175) / 45);          // the crash crater
  for (const [mx, mz] of MOUNDS) y += 55 * sm(150, 40, Math.hypot(x - mx, z - mz));
  y = lerp(y, 24, sm(190, 70, Math.abs(z - 2600)));                                                                 // flat under the wall
  y = lerp(y, PY, sm(6750, 7250, z));                                                                               // the castle hill
  for (let i = 0; i < RIVERS.length; i++) y = lerp(y, -80, sm(105, 45, Math.abs(z - riverZ(i, x))));
  const bm = sm(BASIN[0], BASIN[0] + 120, z) * sm(BASIN[1], BASIN[1] - 100, z);
  if (bm > 0) {
    let top = -95;
    for (const [ix, iz, R, t] of ISLES) top = Math.max(top, lerp(-95, t, sm(R + 55, R - 15, Math.hypot(x - ix, z - iz))));
    top = Math.max(top, lerp(-95, 8, sm(125, 82, Math.abs(x)) * sm(RIDGE, RIDGE + 40, z)));
    y = lerp(y, top, bm);
  }
  const e = sm(HW + 30, HW + 520, Math.abs(x)); y += e * (300 + 140 * Math.sin(z * 0.011 + x * 0.004) + 80 * Math.sin(z * 0.031 + 2));
  return y + sm(-330, -850, z) * 420 + sm(8850, 9250, z) * 460;
}
const PAL = ['#3b2547', '#43284d', '#4b2b4f', '#3a2a52', '#52304f'];
function groundColor(x, z, y, slope) {
  if (y < LAVA + 4) return '#3a0f08';
  if (y < LAVA + 20) return '#9a3212';
  if (y < -8) return '#5a2620';
  if (slope > 0.5) return '#17101e';
  if (slope > 0.25) return '#261a30';
  if (Math.abs(x) > HW + 200) return y > 330 ? '#40304f' : '#2a1d36';
  if (z > 7250 && z < 8850 && Math.abs(x) < 660) return ((Math.floor((x + 2000) / 200) + Math.floor(z / 200)) & 1) ? '#322b3e' : '#272132';
  if (Math.abs(x) < 56 && (z < BASIN[0] || z > RIDGE)) return '#63506a';
  const n = Math.sin(x * 0.021) + Math.cos(z * 0.017) + Math.sin((x - z) * 0.011);
  return PAL[clamp(Math.floor((n + 3) / 6 * PAL.length), 0, PAL.length - 1)];
}

// ---------------------------------------------------------------- where things are
const SLABS = [[0, 3700, 190, 170, 6], [-150, 3990, 180, 170, 16], [60, 4270, 190, 170, 8], [0, 5440, 200, 170, 8]];   // x, z, wide, deep, top
const GEYSERS = [[-30, 6200, 0], [30, 6350, 1.5], [-30, 6500, 3]];                                                       // x, z, when
const GRIM = 'overlord';                                          // the emperor's model
const GATE_Z = 2600, CASTLE_Z = 7350, THRONE_Z = 8290, BACK_Z = 8350, ENGINE_Z = 8600, GRIM_Z = 8120;
const WORLD = [-HW, -250, HW, 8840], ARENA = [-612, 7250, 612, 8236];
// lines right across the world: the story waits for these (in this order)
const ROUTE = [['thorn', 260], ['village', 1000], ['wall', 1880], ['town', 2700], ['lava', 3410], ['isle1', 4440], ['isle2', 5790], ['shore', 6650], ['arena', 7430]];
const IDX = Object.fromEntries(ROUTE.map((r, i) => [r[0], i]));
// what the bad guys shout when the robot comes by
const SHOUTS = [
  [420, 'INKLING: "WE FELL IN HERE TOO! EVERYBODY IS SO RUDE!"'],
  [840, 'EVIL CRAWLER: "I AM GOING TO BITE YOUR SHINY ANKLES!"'],
  [1100, 'EVIL BAKER: "NO SAMPLES! THE COOKIES ARE NOT BURNT ENOUGH YET!"'],
  [1480, 'EVIL BAT: "SCREEE! BEDTIME IS CANCELLED FOREVER!"'],
  [2080, 'EVIL TOWER: "I HAVE STOOD HERE FOR 900 YEARS AND I AM GRUMPY!"'],
  [2840, 'EVIL TEACHER: "CLASS! WHO CAN SPELL MWAHAHA?"'],
  [3120, 'EVIL KNIGHT: "NOBODY SAYS THANK YOU IN THIS TOWN! EVER!"'],
  [4000, 'EVIL BAT: "I AM NOT A NICE BAT. I AM A VERY RUDE BAT!"'],
  [5300, 'EVIL TOWER: "HA! YOU WILL NEVER REACH ME OVER HERE! ...OH NO, MISSILES."'],
  [6900, 'EVIL KNIGHT: "SHHH! THE EMPEROR IS HAVING HIS EVIL NAP!"'],
];

// ---------------------------------------------------------------- the bad guys' numbers: the FOES table's own (MINE only fills what it lacks),
// but tougher and with fewer gems each, because this stage has so many of them (FORCE)
const MINE = {
  inkling: { model: 'inkling', r: 10, h: 20, hp: 2, speed: 60, move: 'walk', attack: 'touch', sight: 260, stomp: true, gems: 1 },
  evilknight: { model: 'evilknight', r: 26, h: 80, hp: 14, speed: 95, move: 'walk', attack: 'slam', sight: 760, cool: 2.4, stomp: true, gems: 2, robot: true },
  evilbat: { model: 'evilbat', r: 30, h: 34, hp: 6, speed: 150, move: 'fly', flyH: 80, attack: 'touch', sight: 820, stomp: true, gems: 1, robot: true },
  evilcrawler: { model: 'evilcrawler', r: 36, h: 36, hp: 12, speed: 85, move: 'charge', attack: 'touch', sight: 760, cool: 2.6, stomp: true, gems: 2, robot: true },
  eviltower: { model: 'eviltower', r: 25, h: 110, hp: 24, speed: 0, move: 'still', attack: 'shoot', sight: 1150, cool: 2.8, stomp: false, gems: 3, robot: true, shot: { model: 'shot_dark', speed: 400, r: 16, color: '#b04cff', life: 3.4 } },
};
const FORCE = { evilknight: { hp: 12, gems: 2, cool: 3.2 }, evilbat: { hp: 6, gems: 1 }, evilcrawler: { hp: 10, gems: 2 }, eviltower: { hp: 20, gems: 3, sight: 820, cool: 3.6 } };
const fd = (kind, more) => ({ ...MINE[kind], ...(FOES[kind] || {}), ...(FORCE[kind] || {}), ...(more || {}) });

// ---------------------------------------------------------------- EMPEROR GRIM: what he does (on the host's device only)
// Each round: shield up (he walks at you, slams the floor: a shockwave to JUMP over; throws dark orbs; calls guards),
// then he is worn out and his shield drops for a few seconds. Three rounds, each one crosser than the last.
const PLAN = [
  [['walk', 2.6], ['slam', 1], ['orb', 1], ['orb', 1], ['walk', 2], ['slam', 1], ['tired', 8]],
  [['summon'], ['walk', 2], ['slam', 1], ['orb', 3], ['orb', 3], ['slam', 1], ['tired', 7.5]],
  [['rage'], ['slam', 0.45], ['slam', 0.45], ['slam', 0.45], ['spiral'], ['walk', 1.6], ['slam', 0.6], ['tired', 7]],
];
const TIRED = ['EMPEROR GRIM: "MY SHIELD! WHO TURNED OFF MY SHIELD?"', 'EMPEROR GRIM: "I AM NOT TIRED. I AM RESTING... EVILLY."', 'EMPEROR GRIM: "STOP THAT! IT TICKLES! EMPERORS ARE NOT TICKLISH!"'];
const SLAM_WIND = 0.8, ORB_WIND = 0.7;                            // the model's hammer lands this long after 'slam' / 'attack' begins
const GUARD_AT = [[-500, 7700], [500, 7700], [-500, 8050]];
function orb(w, f, a, speed) { const dx = Math.sin(a), dz = Math.cos(a); w.cmd('foeShot', [f.x + dx * f.r, f.y + 62, f.z + dz * f.r, dx * speed, 0, dz * speed, 'shot_dark', 22, '#b04cff', 3.2, 3.4, 1]); }
function grimStart(f, w, st) {
  const D = f.data; D.fired = 0; f.state.atk = (f.state.atk || 0) + 1;
  if (st[0] === 'walk') D.t = st[1];
  else if (st[0] === 'slam') { D.t = SLAM_WIND + st[1]; w.cmd('sfx', ['u_charge']); w.cmd('flash', [[f.x, f.y + 40, f.z], '#ff3a2a', 2.4, 520, SLAM_WIND]); if (!D.toldJump) { D.toldJump = true; w.cmd('toast', ['HE IS GOING TO SLAM THE FLOOR: JUMP OVER THE SHOCKWAVE!', 3]); } }
  else if (st[0] === 'orb') D.t = ORB_WIND + 0.75;
  else if (st[0] === 'spiral') D.t = 2.7;
  else if (st[0] === 'summon') { D.t = 1.7; w.cmd('toast', ['EMPEROR GRIM: "GUARDS! STOP BEING LAZY AND GET THEM!"', 3]); }
  else if (st[0] === 'rage') { D.t = 1.6; w.cmd('toast', ['EMPEROR GRIM: "NOW I AM REALLY, REALLY CROSS!"', 3]); w.cmd('shake', [7, 1.2]); w.cmd('sfx', ['u_alarm']); }
  else if (st[0] === 'tired') {
    D.t = st[1]; D.tired = true; w.cmd('foeSet', ['grim', { shield: false }]); w.cmd('sfx', ['u_boss_down']);
    w.cmd('toast', [TIRED[D.round % TIRED.length], 3.2]); w.cmd('guide', ['HIS SHIELD IS DOWN! BLAST HIM! (THE FIREBIRD HITS HARDEST)', 'grim']);
    w.cmd('burst', [[f.x, f.y + 110, f.z], { n: 40, colors: ['#c05cff', '#ffffff'], speed: 260, life: 0.7, size: 12 }]);
  }
}
function grimNext(f, w) {
  const D = f.data, plan = PLAN[D.ph];
  if (plan[D.i][0] === 'tired') { // shield back up; the next round (a crosser one, if he has lost enough)
    D.tired = false; D.round++; D.i = -1; w.cmd('foeSet', ['grim', { shield: true }]); w.cmd('sfx', ['u_transform']);
    const ph = f.hp > f.maxHp * 0.66 ? 0 : f.hp > f.maxHp * 0.33 ? 1 : 2;
    if (ph > D.ph) { D.ph = ph; w.cmd('banner', [ph === 1 ? 'ROUND 2' : 'LAST ROUND', ph === 1 ? 'HE CALLS HIS GUARDS' : 'HE IS HAVING A TANTRUM', 2.4]); } else w.cmd('toast', ['EMPEROR GRIM: "SHIELD UP! MWAHAHA!"', 2.2]);
    w.cmd('guide', ['HIS SHIELD IS UP: DODGE! JUMP OVER THE SHOCKWAVES', 'grim']);
  }
  D.i++; grimStart(f, w, PLAN[D.ph][D.i]);
}
function grimBrain(f, w, dt, still) {
  const D = f.data;
  if (D.leave) { // beaten: he stomps off to his room in a sulk
    const dx = 575 - f.x, dz = 7800 - f.z, l = Math.hypot(dx, dz);
    if (l < 50 || (f.wall && l < 160)) { D.gone = true; f.vx = 0; f.vz = 0; return 'defeated'; }
    f.vx = dx / l * 140; f.vz = dz / l * 140; f.ry += turn(f.ry, Math.atan2(dx, dz)) * Math.min(1, dt * 5); return 'walk';
  }
  if (!D.on || D.beaten || still) { f.vx = 0; f.vz = 0; return D.beaten ? 'defeated' : D.tired ? 'stun' : 'idle'; }
  const tg = w.nearestPlayer(f.x, f.z), p = tg && tg.p;
  if (!p) { f.vx = 0; f.vz = 0; return 'idle'; }
  if (D.i < 0) { D.i = 0; grimStart(f, w, PLAN[D.ph][0]); }
  const st = PLAN[D.ph][D.i], aim = Math.atan2(p.x - f.x, p.z - f.z), face = (rate) => { f.ry += turn(f.ry, aim) * Math.min(1, dt * rate); };
  D.t -= dt; f.vx = 0; f.vz = 0;
  let act = 'idle';
  if (st[0] === 'walk') { face(4); if (tg.d > 170) { const sp = [80, 100, 125][D.ph]; f.vx = Math.sin(f.ry) * sp; f.vz = Math.cos(f.ry) * sp; act = 'walk'; } }
  else if (st[0] === 'slam') { face(1.5); act = 'slam'; if (!D.fired && D.t <= st[1]) { D.fired = 1; w.cmd('custom', ['shock', [f.x, f.y, f.z, 640]]); w.cmd('shake', [9, 0.5]); w.cmd('sfx', ['u_stomp']); } }
  else if (st[0] === 'orb') { face(6); act = 'attack'; if (!D.fired && D.t <= 0.75) { D.fired = 1; const n = st[1]; for (let i = 0; i < n; i++) orb(w, f, aim + (i - (n - 1) / 2) * 0.3, 340); w.cmd('sfx', ['u_power_magic']); } }
  else if (st[0] === 'spiral') { act = 'summon'; f.ry += dt * 5; if ((D.fired === 0 && D.t <= 1.9) || (D.fired === 1 && D.t <= 1.0)) { for (let i = 0; i < 10; i++) orb(w, f, (i + D.fired * 0.5) / 10 * TAU, 250); D.fired++; w.cmd('sfx', ['u_power_magic']); } }
  else if (st[0] === 'summon') { face(3); act = 'summon'; if (!D.fired && D.t <= 0.9) { D.fired = 1; let n = w.foes.filter((q) => !q.dead && q.group === 'guards').length; for (const [gx, gz] of GUARD_AT) { if (n >= 3) break; n++; w.cmd('foe', ['evilknight', gx, gz, { id: 'guard' + (D.guards++), group: 'guards', hp: 8, def: fd('evilknight', { gems: 1 }) }]); w.cmd('burst', [[gx, PY + 40, gz], { n: 24, colors: ['#c05cff', '#ff5a14'], speed: 160, life: 0.6, size: 10 }]); } w.cmd('sfx', ['u_portal']); } }
  else if (st[0] === 'rage') { face(3); act = 'summon'; }
  else if (st[0] === 'tired') act = 'stun';
  if (D.t <= 0) grimNext(f, w);
  return act;
}

export default {
  id: 'evil', name: 'THE UNIVERSE OF EVIL', sub: 'NOBODY HERE IS NICE. NOBODY.', kind: 'walk', avatar: 'robot', music: 'uni_evil',
  look: { sky: ['#12061f', '#7a1c4a', '#c8401c'], fog: ['#5c1a42', 1700, 7600], sun: { dir: [-0.45, 0.62, -0.5], color: '#ffc09a', power: 2.3, disc: 0 }, amb: { sky: '#9a70c8', ground: '#70303a', power: 1.05 }, rim: { color: '#c05cff', power: 1.3 }, stars: 0.7, shadow: 1000 },

  cmds: {
    /** A shockwave runs out over the floor from (x, z): jump over it. */
    shock(w, x, y, z, max) { const r = w.evil.rings.find((q) => !q.on); if (r) { r.on = true; r.x = x; r.y = y; r.z = z; r.r = 60; r.max = max || 600; } },
    /** The fight with the emperor begins or ends: nobody leaves the throne room meanwhile (not even by flying). */
    fight(w, on) { w.evil.fight = on; w.bounds = on ? ARENA : WORLD; },
    /** The Dark Engine runs up. */
    engine(w) { w.evil.engine = 1; },
  },
  onRespawn(w) {
    for (const r of w.evil.rings) { r.on = false; r.m.visible = false; }
    const f = w.ids.get('grim'), D = f && f.data;
    if (f && !f.dead && D.on && !D.beaten) { f.x = 0; f.z = GRIM_Z; f.vx = 0; f.vz = 0; D.i = -1; D.tired = false; f.shield = true; }
  },

  build(b) {
    const k = b.k, P = makeParts(k), R = b.rnd, E = b.evil = { rings: [], fight: false, engine: 0 };
    const put = (obj, x, z, o = {}) => b.prop(obj, { at: [x, (o.y ?? H(x, z)) + (o.dy || 0), z], ry: o.ry || 0, s: o.s, solid: o.solid });
    b.terrain({ size: [3600, 10200], center: [0, 4200], seg: 130, h: H, color: groundColor, rough: 0.95 });
    b.spawn = [0, H(0, 60), 60]; b.spawnYaw = 0; b.bounds = WORLD; b.killY = -300;

    // ---- lava: one glowing sheet under the whole land (it shows wherever the ground dips below it), and it burns
    const lava = k.box(3900, 2, 10600, '#5a1000', { glow: 0.55, glowColor: '#ff3a00', own: true, shadow: false, rough: 0.6 });   // dark, with a low glow: a strong glow goes pale pink on screen
    b.add(lava, { at: [0, LAVA - 1, 4200] });
    b.hazard({ box: [-3000, -2000, 3000, 12000], y1: LAVA + 10, kind: 'lava' });

    // ---- the sky: the cracked black sun over the castle, two planets, far black mountains
    b.far(P.blackSun(), { at: [0, 2700, 9000], s: 2.2 });
    b.far(P.planet(520, '#3a1a4a', '#c05cff'), { at: [-7400, 4300, 4200] }); b.far(P.planet(260, '#7a2018', '#ff8a4a'), { at: [6400, 3300, 6200] });
    const far = k.grp({});
    for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU + R() * 0.1, d = 8200 + R() * 900, hh = 900 + R() * 1300; far.add(k.cone(600 + R() * 500, hh, i % 2 ? '#200a22' : '#2a0e26', { seg: 5, flat: true, shadow: false, at: [Math.sin(a) * d, hh / 2 - 500, Math.cos(a) * d] })); }
    k.bake(far); far.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.fog = false; } }); b.far(far, {});

    // ---- stones to stand on: the bridges over the two rivers, the slabs of the Lava Fields, the stones that move
    const slab = (x, z, w, d, top) => { const h = top + 78; b.solid(k.grp({}, k.grp({ at: [0, h, 0] }, P.slabLook(w, h, d))), { at: [x, top - h, z], size: [w, h, d] }); };
    RIVERS.forEach((_, i) => slab(0, riverZ(i, 0), 170, 300, 14));
    for (const [x, z, w, d, top] of SLABS) slab(x, z, w, d, top);
    const mover = (id, at, to, size, secs, wait) => b.platform({ id, at, to, size, secs, wait, obj: k.grp({}, k.grp({ at: [0, size[1], 0] }, P.slabLook(size[0], size[1], size[2]))) });
    mover('p1', [0, -16, 4960], [0, -16, 5230], [190, 22, 190], 4, 1.6);
    mover('p2', [-300, -14, 5650], [300, -14, 5650], [190, 22, 170], 5, 1.2);

    // ---- AREA 1: the crash site and the Thorn Wastes
    const free = (x, z) => { // may a tree stand here? (not on the road, in a town, in lava, on a battlefield, in the castle)
      if (Math.abs(x) < 150 || Math.abs(x) > HW + 420 || H(x, z) < 2) return false;
      if (Math.abs(x) < 520 && z > 1020 && z < 1480) return false;
      if (z > 1880 && z < 2700 && Math.abs(x) < 620) return false;
      if (z > 2700 && z < 3400) return false;
      return z < CASTLE_Z - 60;
    };
    const forest = (tries, z0, z1, wide) => { for (let i = 0; i < tries; i++) { const x = (R() * 2 - 1) * wide, z = z0 + R() * (z1 - z0), s = 0.75 + R() * 0.6; if (!free(x, z)) continue; if (i % 4 === 3) put(P.thornBush(), x, z, { ry: R() * TAU, s: 1 + R() * 0.8, dy: -1 }); else put(P.thornTree(i), x, z, { ry: R() * TAU, s, dy: -1.5, solid: [9, 38, 9] }); } };
    forest(230, 90, 1880, 1150); forest(46, 1880, 2560, 1150); forest(60, 6660, 7250, 1100);
    for (let i = 0; i < 96; i++) { // jagged spires along both edges of the world, bigger the farther out
      const side = i % 2 ? 1 : -1, out = R(), x = side * (640 + out * 780), z = -520 + R() * 9500, s = 0.7 + R() * 0.9 + out * 1.6;
      if (H(x, z) < 6 || (z > CASTLE_Z - 200 && Math.abs(x) < 760)) continue;
      put(P.spire(i), x, z, { ry: R() * TAU, s, dy: -6 * s, solid: Math.abs(x) < HW ? [30, 80, 30] : null });
    }
    for (let i = 0; i < 150; i++) { // on the lava: black crust, bright veins, and needles of rock standing in it
      const x = (R() * 2 - 1) * 1000, z = BASIN[0] + 80 + R() * (BASIN[1] - BASIN[0] - 160);
      if (H(x, z) > -80) continue;
      if (i % 8 === 0) put(P.spire(i), x, z, { y: LAVA - 20, ry: R() * TAU, s: 0.5 + R() * 0.9 });
      else if (i % 3 === 0) put(k.box(150, 1, 9, '#ffa21c', { glow: 1.7, shadow: false }), x, z, { y: LAVA + 0.5, ry: R() * TAU, s: [0.5 + R() * 1.4, 1, 0.6 + R() * 1.4] });
      else put(k.cyl(40, 34, 5, C.crust, { seg: 7 }), x, z, { y: LAVA + 1.2, ry: R() * TAU, s: [0.6 + R() * 1.6, 1, 0.6 + R() * 1.3] });
    }
    for (let i = 0; i < 2; i++) for (let j = 0; j < 14; j++) { const x = -900 + j * 138 + R() * 60, z = riverZ(i, x); if (Math.abs(x) > 110) put(k.box(110, 1, 8, '#ffa21c', { glow: 1.7, shadow: false }), x, z + (R() - 0.5) * 60, { y: LAVA + 0.5, ry: Math.PI / 2 + (R() - 0.5) * 0.5 }); }
    // the crater the Titan made
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3, r = 120 + R() * 70; put(k.grp({}, k.cone(11, 15, C.rock, { seg: 5, flat: true, at: [0, 6, 0] }), k.cone(3.2, 7, C.ember, { glow: 2, seg: 5, at: [2, 15, 1] })), Math.sin(a) * r, Math.cos(a) * r - 10, { ry: a, s: 0.8 + R() * 0.8 }); }
    b.lamp('#ff7a2a', 1.3, 420, [0, 40, -40]);

    const boardAt = (text, x, z, o = {}) => put(P.board(text, o.w || 120, o.h || 50, o), x, z, { ry: Math.PI, s: o.s || 1.5 });
    boardAt('BEWARE OF\nEVERYTHING', -200, 300);
    boardAt('LAVA!\nNO SWIMMING\n(NO FUN EITHER)', 205, 560);
    boardAt('WELCOME TO GRUMBLETON\nPOPULATION: ALL BAD', 215, 985, { w: 150 });
    boardAt('EVIL BAKERY\nBURNT COOKIES ONLY', -215, 1010, { w: 140, bg: '#3a1d14' });
    boardAt('THE EVIL KINGDOM\nGO AWAY!', -330, 2420, { w: 140 });
    boardAt('NO HEROES\nNO HUGS\nNO EXCEPTIONS', 330, 2420);
    boardAt('EVIL SCHOOL\nTODAY: HOW TO CACKLE', -200, 2725, { w: 140, bg: '#1d2a1c' });
    boardAt('STATUE No. 4,512\nOF EMPEROR GRIM', 190, 2950, { w: 130 });
    boardAt('THE LAVA FIELDS\nMIND THE GAP\n(OR DO NOT. HA!)', -215, 3440, { w: 130 });
    boardAt('THE BLACK CASTLE\nNO HEROES. NO FUN.', -215, 6790, { w: 140 });
    boardAt('TURN BACK!\n(WE JUST MOPPED.)', 225, 7060);
    boardAt('DARK ENGINE\nDO NOT TOUCH!\nTHIS MEANS YOU', -300, 8470, { w: 130 });
    put(P.noSmiling(), 165, 2745, { ry: Math.PI, s: 1.6 });

    // GRUMBLETON: a grumpy village (the houses are 45 to 60 tall: the robot is 96)
    const houses = (list) => list.forEach(([x, z, v], i) => put(P.house(v, [C.roofR, C.roofP, C.roofG][i % 3], [C.eyeO, C.eyeP, C.eyeG][(i * 2 + v) % 3]), x, z, { ry: x < 0 ? Math.PI / 2 : -Math.PI / 2, dy: -1, solid: P.houseSize(v) }));
    houses([[-215, 1225, 1], [-215, 1325, 0], [-215, 1420, 2], [-335, 1170, 3], [-335, 1290, 2], [-335, 1395, 1], [215, 1110, 0], [215, 1210, 2], [215, 1310, 1], [215, 1410, 3], [335, 1160, 1], [335, 1280, 0], [335, 1400, 2]]);
    put(P.bakery(), -220, 1115, { ry: Math.PI / 2, dy: -1, solid: [60, 44, 46] });
    put(P.statue(), -78, 1275, { ry: 0.5, s: 1.3, solid: [34, 100, 34] });
    b.lamp('#ffb030', 1.1, 380, [0, 70, 1260]);
    for (const i of [0, 1]) { const z = riverZ(i, 0); b.lamp('#ff6a1c', 1.5, 420, [0, 10, z - 60]); }

    // ---- AREA 2: the Great Wall of the Evil Kingdom, its gate, and GRIMSVILLE behind it
    const wall = (x0, x1, z, h, thick, y0) => { b.box(x1 - x0, h, thick, C.castle, { at: [(x0 + x1) / 2, y0, z], rough: 0.8 }); b.prop(P.merlons(x1 - x0, thick), { at: [(x0 + x1) / 2, y0 + h, z] }); };
    const wallZ = (x, z0, z1, h, thick, y0) => { b.box(thick, h, z1 - z0, C.castle, { at: [x, y0, (z0 + z1) / 2], rough: 0.8 }); b.prop(P.merlons(z1 - z0, thick), { at: [x, y0 + h, (z0 + z1) / 2], ry: Math.PI / 2 }); };
    wall(-1500, -120, GATE_Z, 440, 70, -6); wall(120, 1500, GATE_Z, 440, 70, -6);
    b.box(240, 150, 70, C.castleL, { at: [0, 284, GATE_Z] });
    const gate = b.box(236, 292, 34, C.iron, { at: [0, -6, GATE_Z], id: 'gatedoor', metal: 0.5, rough: 0.45 });
    const face = k.grp({ at: [0, 0, -18] }, k.torus(46, 7, C.gold, { arc: Math.PI, at: [0, 96, 0], metal: 0.5, rough: 0.4 }), k.box(6, 292, 3, C.door, { at: [0, 146, 0] }));
    for (const sx of [-1, 1]) { face.add(k.box(58, 16, 4, C.red, { glow: 2, at: [sx * 52, 196, 0], rot: [0, 0, -sx * 0.35] })); for (const y of [40, 250]) face.add(k.ball(8, C.gold, { at: [sx * 90, y, 0], seg: 8, metal: 0.5, rough: 0.4 })); }
    gate.obj.add(face);
    for (const sx of [-1, 1]) {
      put(P.tower(C.roofR, C.eyeO), sx * 190, GATE_Z - 6, { y: 0, solid: [104, 400, 104] });
      for (const x of [340, 560]) b.prop(P.banner(160), { at: [sx * x, 380, GATE_Z - 37], ry: Math.PI });
      b.lamp('#ff3a2a', 1.4, 420, [sx * 120, 150, GATE_Z - 110]);
      put(P.statue(), sx * 250, 2470, { ry: Math.PI, s: 1.1, solid: [30, 86, 30] });
    }
    b.target('gate', { at: [0, 140, GATE_Z - 26], r: 120, needs: ['stomp', 'missile'] }).on = false;       // the towers' shield is over it at first
    b.add(k.box(250, 300, 5, '#ff2a3a', { opacity: 0.34, glow: 1.5, shadow: false }), { at: [0, 144, GATE_Z - 30], name: 'gateshield' });

    const townList = [];
    for (const x of [-420, -295, -175, 175, 295, 420]) for (let j = 0; j < 6; j++) {
      const z = 2800 + j * 96;
      if (x < -240 && j === 0) continue;                                                  // the school stands here
      if (Math.abs(x) < 200 && (j === 0 || j === 2 || j === 3)) continue;                 // the square, and room behind the gate
      townList.push([x, z, (j + Math.abs(x)) % 4]);
    }
    houses(townList);
    put(P.school(), -335, 2800, { ry: Math.PI / 2, dy: -1, solid: [110, 46, 60] });
    put(P.statue(), 0, 3050, { ry: Math.PI, s: 3, dy: -2, solid: [84, 240, 84] });       // the giant statue in the square
    b.lamp('#c05cff', 1.2, 460, [0, 120, 2960]); b.lamp('#ffb030', 1, 380, [0, 60, 3250]);
    for (const sx of [-1, 1]) for (const z of [2830, 3270]) put(P.brazier(), sx * 120, z, { s: 0.55, solid: [30, 130, 30] });

    // ---- AREA 3: the Lava Fields (the islands are part of the ground; see ISLES)
    const gey = GEYSERS.map(([x, z, o]) => {
      const y = H(x, z);
      put(k.grp({}, k.cyl(30, 40, 12, C.crust, { seg: 9, at: [0, 5, 0] }), k.cyl(22, 22, 2, C.lava, { seg: 9, glow: 1.6, at: [0, 11.4, 0] })), x, z, { y });
      const col = b.add(k.cyl(11, 24, 1, '#ff4a06', { seg: 9, glow: 0.6, shadow: false }), { at: [x, y, z] }), glow = b.add(k.ball(20, '#ff7a14', { seg: 8, glow: 1.1, shadow: false, s: [1, 0.4, 1] }), { at: [x, y + 13, z] });
      col.visible = false; return { x, y, z, o, col, glow, sp: 0 };
    });
    b.lamp('#ff6a1c', 1.6, 520, [0, 40, 3700]); b.lamp('#ff6a1c', 1.6, 520, [0, 60, 4650]); b.lamp('#ff6a1c', 1.6, 520, [0, 40, 5440]); b.lamp('#ff6a1c', 1.6, 520, [0, 50, 5960]); b.lamp('#ffb030', 1.6, 420, [0, 60, 6350]);
    put(P.statue(), -110, 4700, { ry: 2.6, s: 1, solid: [28, 80, 28] });

    // ---- AREA 4: the road up to the Black Castle, the throne room, the Dark Engine
    for (let i = 0; i < 5; i++) { const z = 6800 + i * 100, sx = i % 2 ? 1 : -1; put(P.statue(), sx * 150, z, { ry: -sx * Math.PI / 2, s: 1.2, solid: [32, 94, 32] }); put(P.brazier(), -sx * 150, z, { s: 0.7, solid: [30, 130, 30] }); }
    b.lamp('#ff7a2a', 1.3, 420, [0, 110, 6950]); b.lamp('#ff7a2a', 1.3, 420, [0, 200, 7200]);
    const Y0 = PY - 6;
    wall(-1500, -150, CASTLE_Z, 300, 70, Y0); wall(150, 1500, CASTLE_Z, 300, 70, Y0); b.box(300, 70, 70, C.castleL, { at: [0, PY + 240, CASTLE_Z] });
    wallZ(-640, CASTLE_Z, 8850, 300, 60, Y0); wallZ(640, CASTLE_Z, 8850, 300, 60, Y0);
    wall(-640, -132, BACK_Z, 300, 60, Y0); wall(132, 640, BACK_Z, 300, 60, Y0); b.box(264, 110, 60, C.castleL, { at: [0, PY + 190, BACK_Z] });
    for (const sx of [-1, 1]) {
      put(P.tower(), sx * 222, CASTLE_Z - 8, { y: PY - 4, s: 1.15, solid: [104, 400, 104] });
      put(P.tower(C.roofR, C.eyeO), sx * 700, CASTLE_Z, { y: PY - 4, s: 1.3 });
      put(P.tower(C.roofP, C.eyeP), sx * 700, 8250, { y: PY - 4, s: 1.5 });
      put(P.tower(C.roofR, C.eyeO), sx * 430, 8790, { y: PY - 4, s: 1.8, solid: [104, 400, 104] });
      b.prop(P.banner(170), { at: [sx * 420, PY + 280, CASTLE_Z - 37], ry: Math.PI });
      for (const z of [7600, 7850, 8100]) b.prop(P.banner(170), { at: [sx * 609, PY + 285, z], ry: -sx * Math.PI / 2 });
      for (const z of [7560, 8040]) { put(P.brazier(C.trim), sx * 430, z, { y: PY, s: 1.5, solid: [30, 130, 30] }); b.lamp('#c05cff', 1.5, 560, [sx * 430, PY + 230, z]); }
      b.prop(P.banner(140), { at: [sx * 390, PY + 280, BACK_Z - 31], ry: Math.PI });
      for (const x of [230, 520]) b.prop(k.box(26, 70, 4, C.eyeP, { glow: 1.7 }), { at: [sx * x, PY + 150, BACK_Z - 31] });
    }
    b.solid(k.grp({}, P.throne()), { at: [0, PY, THRONE_Z], size: [264, 260, 90], id: 'throne', name: 'throne' });
    b.lamp('#ff3a2a', 1.2, 420, [0, PY + 200, THRONE_Z - 140]);
    // the keep behind everything: a castle with a cross face
    const keep = k.grp({}, k.box(1100, 620, 140, C.castle, { at: [0, 310, 0] }), k.box(300, 40, 6, C.eyeP, { glow: 1.6, at: [0, 250, -72] }));
    for (const sx of [-1, 1]) keep.add(k.box(190, 54, 6, C.red, { glow: 2, at: [sx * 200, 450, -72], rot: [0, 0, -sx * 0.3] }));
    b.prop(keep, { at: [0, PY, 8960] }); b.prop(P.merlons(1100, 140), { at: [0, PY + 620, 8960] });
    // the DARK ENGINE: a round pad with a burning heart, rings turning round it and a beam into the sky
    b.prop(k.grp({}, k.cyl(195, 215, 20, C.castleL, { seg: 16, at: [0, 10, 0] }), k.cyl(160, 160, 3, C.trim, { seg: 16, glow: 1.4, at: [0, 20.4, 0] }), k.cyl(122, 122, 3.4, C.castle, { seg: 16, at: [0, 20.8, 0] }), k.cyl(46, 46, 4, C.eyeP, { seg: 16, glow: 2, at: [0, 21.2, 0] })), { at: [0, PY, ENGINE_Z] });
    b.solid(null, { at: [0, PY, ENGINE_Z], size: [1, 20, 1], r: 200 });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + TAU / 8; put(k.grp({}, k.cyl(13, 22, 170, C.castleL, { seg: 8, at: [0, 85, 0] }), k.ball(17, C.eyeP, { glow: 2.2, seg: 10, at: [0, 178, 0] })), Math.sin(a) * 268, ENGINE_Z + Math.cos(a) * 200, { y: PY, solid: [40, 170, 40] }); }
    const core = b.add(k.ball(34, C.eyeP, { glow: 2.4, seg: 14, shadow: false }), { at: [0, PY + 190, ENGINE_Z] });
    const ringA = b.add(k.torus(118, 6, C.trim, { glow: 1.6, shadow: false }), { at: [0, PY + 190, ENGINE_Z] }), ringB = b.add(k.torus(86, 5, C.gold, { glow: 0.8, metal: 0.5, rough: 0.4, shadow: false }), { at: [0, PY + 190, ENGINE_Z] });
    const beam = b.add(k.cyl(9, 9, 2600, '#c05cff', { glow: 2, opacity: 0.45, shadow: false, seg: 8, own: true }), { at: [0, PY + 190 + 1300, ENGINE_Z] });
    b.lamp('#c05cff', 1.8, 700, [0, PY + 190, ENGINE_Z]);
    b.trigger('engine', { at: [0, ENGINE_Z], r: 175 }).on = false;

    // ---- the bad guys
    const foe = (kind, x, z, o = {}) => b.foe(kind, x, z, { ...o, def: fd(kind, o.def) });
    for (const [x, z] of [[-90, 430], [70, 480], [150, 400]]) foe('inkling', x, z, { s: 3, hp: 6, def: { speed: 90, sight: 330, cool: 2.6 } });   // the first ones: they wait until the Titan comes close
    foe('evilcrawler', -120, 900); foe('evilcrawler', 140, 960); foe('evilbat', -200, 1010); foe('evilbat', 180, 880);
    for (const [x, z] of [[-70, 1190], [70, 1200], [0, 1290], [-110, 1350], [110, 1360]]) foe('evilknight', x, z, { group: 'mob1', hp: 8, ry: Math.PI });      // two stomps each
    foe('evilbat', -170, 1690); foe('evilbat', 60, 1790);
    [[-300, 2380], [300, 2380], [-680, 2180], [680, 2180]].forEach(([x, z], i) => foe('eviltower', x, z, { id: 'tw' + i, group: 'towers', ry: Math.PI }));
    foe('evilknight', -90, 2300, { ry: Math.PI }); foe('evilknight', 90, 2320, { ry: Math.PI });
    for (const [x, z] of [[-90, 2930], [90, 2950], [-100, 3170], [100, 3180]]) foe('evilknight', x, z, { hp: 8, ry: Math.PI });
    foe('evilbat', -60, 3330); foe('evilbat', 80, 3300);
    // (few of them over the lava, and the towers there only wake up close by: a knock into the lava costs a second heart)
    foe('evilbat', 240, 4130); foe('eviltower', 470, 3990, { ry: -Math.PI / 2, def: { sight: 520 } });
    foe('evilknight', 60, 4760, { ry: Math.PI });
    foe('evilbat', -220, 5560); foe('eviltower', -520, 5300, { ry: Math.PI / 2, def: { sight: 520 } });
    foe('eviltower', -340, 6960, { ry: Math.PI }); foe('eviltower', 340, 6960, { ry: Math.PI });
    foe('evilknight', -100, 7120, { ry: Math.PI }); foe('evilknight', 100, 7140, { ry: Math.PI });

    // EMPEROR GRIM, in front of his throne
    const gs = 205 / (((b.MODELS[GRIM] || {}).size || [0, 200])[1] || 200);
    const grim = b.foe(GRIM, 0, GRIM_Z, { id: 'grim', s: gs, ry: Math.PI, hp: 700, brain: grimBrain, def: { model: GRIM, r: 58 / gs, h: 200 / gs, hp: 700, speed: 80, move: 'walk', attack: 'touch', sight: 4000, stomp: false, gems: 0, boss: true, robot: true } });
    grim.shield = true; grim.data = { on: false, ph: 0, i: -1, t: 0, round: 0, guards: 0 };
    const bubble = b.add(k.ball(1, '#b04cff', { opacity: 0.2, glow: 1.3, shadow: false, seg: 18, own: true }), {}); bubble.visible = false;
    for (let i = 0; i < 4; i++) { const m = b.add(k.torus(1, 0.035, '#ff4a2a', { glow: 2.6, shadow: false, rot: [Math.PI / 2, 0, 0] }), {}); m.visible = false; E.rings.push({ on: false, x: 0, y: 0, z: 0, r: 0, max: 0, m }); }

    // ---- gems (they show the way), hearts, checkpoints
    b.gemLine([0, 150], [0, 560], 8); b.gemLine([0, 610], [0, 800], 5); b.gemLine([0, 860], [0, 1040], 4);
    b.gemRing(0, H(0, 1270) + 46, 1270, 95, 8); b.gemLine([0, 1440], [0, 1510], 3); b.gemLine([0, 1540], [0, 1680], 4); b.gemLine([0, 1720], [0, 1800], 3);
    b.gemLine([0, 1920], [0, 2500], 8); b.gemLine([0, 2650], [0, 2900], 5); b.gemRing(0, H(0, 3050) + 46, 3050, 135, 8); b.gemLine([0, 3210], [0, 3480], 5);
    for (const [x, z] of SLABS) b.gemLine([x - 50, z], [x + 50, z], 3);
    b.gemRing(0, H(0, 4650) + 46, 4650, 115, 6); b.gemRing(0, H(0, 5960) + 46, 5960, 105, 6); b.gemLine([40, 6150], [40, 6600], 7);
    b.gemLine([0, 6760], [0, 7240], 8); b.gemRing(0, PY + 66, ENGINE_Z, 150, 10);
    for (const [x, z] of [[-680, 2180], [680, 2180], [470, 3990], [-520, 5300], [-335, 1290], [335, 1280]]) b.gem(x, b.ground(x, z) + 150, z);   // high up: for a jump or a flight
    for (const [x, z] of [[230, 1470], [-170, 2330], [-150, 3250], [130, 4700], [0, 6020], [-95, 7275], [95, 7275], [-480, 7480], [480, 7480]]) b.heart(x, b.ground(x, z) + 50, z);
    for (const [x, z] of [[0, 1810], [0, 2760], [0, 3395], [0, 4600], [0, 5900], [0, 6690], [0, 7300]]) b.checkpoint(x, z, { yaw: 0 });

    // ---- the lines the story waits for
    for (const [id, z] of ROUTE) b.trigger(id, { box: [-4000, z, 4000, 99999] });
    SHOUTS.forEach(([z], i) => b.trigger('sh' + i, { box: [-4000, z, 4000, 99999] }));

    // ---- things that move by themselves (on every device; each device looks after its own players)
    const lavaMat = lava.material; let ember = 0;
    b.tick((t, dt) => {
      lavaMat.emissiveIntensity = 0.27 * (1 + Math.sin(t * 1.7) * 0.16);
      // geysers: bubbling for a second, then a column of lava
      for (const g of gey) {
        const ph = (t + g.o) % 4.5, warn = ph > 2.0 && ph < 3.1, up = ph >= 3.1 && ph < 4.3;
        const hh = up ? Math.min(1, (ph - 3.1) / 0.15) * (ph > 4.1 ? (4.3 - ph) / 0.2 : 1) : 0;
        g.col.visible = hh > 0.02; g.col.scale.set(1, 250 * hh + 1, 1); g.col.position.y = g.y + 125 * hh;
        const q = warn ? 1 + (ph - 2.0) * 1.1 + Math.sin(t * 34) * 0.12 : up ? 2.2 : 0.7; g.glow.scale.set(q, 0.4 * q, q);
        if ((warn || up) && (g.sp -= dt) <= 0 && Math.abs(gfx.focus.z - g.z) < 1400) { g.sp = 0.09; gfx.burst({ x: g.x, y: g.y + 14, z: g.z }, { n: up ? 5 : 2, colors: ['#ffc23a', '#ff5a14'], speed: up ? 260 : 90, life: 0.7, size: 9, up: up ? 300 : 110, grav: 500 }); }
        if (hh > 0.5) for (const p of b.players) if (!p.gunner && p.invuln <= 0 && p.y < g.y + 240 && Math.hypot(p.x - g.x, p.z - g.z) < 48) b.hurt(p, g.x, g.z, 1);
      }
      // embers drifting up from the Lava Fields
      if ((ember -= dt) <= 0 && gfx.focus.z > BASIN[0] - 300 && gfx.focus.z < BASIN[1] + 300) { ember = 0.12; gfx.burst({ x: gfx.focus.x + (Math.random() - 0.5) * 1100, y: LAVA + 4, z: gfx.focus.z + (Math.random() - 0.3) * 1100 }, { n: 1, colors: ['#ffc23a', '#ff7a1c'], speed: 20, life: 2.2, size: 7, up: 90, grav: -30 }); }
      // the emperor's shield and his shockwaves
      const f = b.ids.get('grim'), on = f && !f.dead && f.shield && E.fight && !f.harmless;
      bubble.visible = !!on; if (on) { const q = 1 + Math.sin(t * 5) * 0.03; bubble.position.set(f.x, f.y + 105, f.z); bubble.scale.set(128 * q, 140 * q, 128 * q); }
      for (const r of E.rings) {
        if (!r.on) continue;
        r.r += 430 * dt; if (r.r > r.max) { r.on = false; r.m.visible = false; continue; }
        r.m.visible = true; r.m.position.set(r.x, r.y + 9, r.z); r.m.scale.set(r.r, r.r, 300);
        for (const p of b.players) if (!p.gunner && p.invuln <= 0 && p.y < r.y + 42 && Math.abs(Math.hypot(p.x - r.x, p.z - r.z) - r.r) < 30) b.hurt(p, r.x, r.z, 1);
      }
      // the Dark Engine
      const sp = E.engine ? 5 : 1; ringA.rotation.x += dt * 0.9 * sp; ringA.rotation.y += dt * 0.5 * sp; ringB.rotation.y -= dt * 1.3 * sp; ringB.rotation.z += dt * 0.7 * sp;
      const cs = 1 + Math.sin(t * (E.engine ? 16 : 3)) * (E.engine ? 0.3 : 0.08) + (E.engine ? 0.5 : 0); core.scale.setScalar(cs); beam.scale.set(E.engine ? 4 : 1, 1, E.engine ? 4 : 1);
    });
  },

  async script(sc) {
    const w = sc.w, grim = w.ids.get('grim'), D = grim.data, GF = [GRIM, 'EMPEROR GRIM'], say = (who, text, name) => [who, text, name];
    let prog = -1; const flag = {};
    ROUTE.forEach(([id], i) => sc.on('enter:' + id, () => { prog = Math.max(prog, i); }));
    for (const ev of ['hit:gate', 'clear:mob1', 'clear:towers']) sc.on(ev, () => { flag[ev] = true; });
    SHOUTS.forEach(([, text], i) => sc.on('enter:sh' + i, () => sc.toast(text, 3.6)));
    const passed = (id) => prog >= IDX[id], reach = (id) => sc.until(() => passed(id));

    // ---- the crash site
    sc.guide('WALK NORTH, TO THE BLACK CASTLE UNDER THE BLACK SUN', [0, 600]);
    await sc.wait(1.4);
    await sc.say([
      say('inferno', 'Ow. Octavia hit us so hard that we landed in another universe!'),
      say('shine', 'My light says... everybody here is a bad guy. EVERYBODY. No villagers. Nobody nice.'),
      say('electro', "The Titan's hyperdrive needs a jump point to get out of here."),
      say('electro', 'The only one in this whole universe is in the Black Castle of Emperor Grim.'),
      say('boulder', 'Then we walk there. In a GIANT ROBOT. Mind the tiny evil houses!'),
    ]);
    sc.toast('HOLD POWER TO FIRE THE ARM BLASTERS. SWAP CHANGES THE WEAPON.', 4.5);
    await reach('thorn');
    sc.guide('BLAST THE BAD GUYS. FOLLOW THE GEMS NORTH', [0, 1150]);
    await reach('village');
    if (!flag['clear:mob1'] && !passed('wall')) {
      await sc.say([
        say('evilknight', 'HALT! This is Grumbleton. Smiling is against the law here!', 'EVIL KNIGHT'),
        say('polly', "We can't help it. We're nice."),
        say('evilknight', 'NICE?! Ugh! GET THEM!', 'EVIL KNIGHT'),
      ]);
      sc.guide('A CROWD! SWAP TO MEGA STOMP AND STOMP THEM ALL AT ONCE', [0, 1290]);
      await sc.until(() => flag['clear:mob1'] || passed('wall'));
      if (!passed('wall')) sc.toast('GRUMBLETON IS STOMPED! (IT WAS GRUMPY ANYWAY.)', 3);
    }
    sc.guide('ON NORTH: OVER THE LAVA BRIDGE TO THE GREAT WALL', [0, 1910]);
    await reach('wall');

    // ---- the wall and its gate
    if (!passed('town')) {
      await sc.say([
        say('boulder', 'That is one BIG wall. And the gate has a very cross face.'),
        say('electro', 'Those four towers power a shield over it. Knock them out first! SHIP MISSILES reach far.'),
        say('inferno', 'Then MEGA STOMP the gate. Or missile it. Blasters only tickle it.'),
      ]);
      const towers = () => [0, 1, 2, 3].filter((i) => !w.ids.get('tw' + i).dead);
      const point = () => { const left = towers(); if (left.length && !passed('town')) sc.guide('KNOCK OUT THE GATE TOWERS: ' + left.length + ' LEFT (SHIP MISSILES REACH FAR)', 'tw' + left[0]); };
      for (let i = 0; i < 4; i++) sc.on('dead:tw' + i, point);
      point();
      await sc.until(() => towers().length === 0 || passed('town'));
      if (!passed('town')) {
        sc.remove('gateshield'); sc.enable('gate', true); sc.sfx('u_boss_down');
        sc.toast('ALL FOUR TOWERS ARE DOWN! THE GATE HAS LOST ITS SHIELD', 3);
        sc.guide('SMASH THE GATE: SWAP TO MEGA STOMP OR SHIP MISSILES', [0, 2540]);
        await sc.until(() => flag['hit:gate'] || passed('town'));
      }
    }
    sc.remove('gateshield'); sc.enable('gate', false); sc.sfx('u_explode'); sc.sfx('u_door'); sc.shake(8, 1);
    sc.burst([0, 150, GATE_Z - 30], { n: 60, colors: ['#ffe14d', '#ff5a14', '#ffffff'], speed: 320, life: 0.9, size: 14, grav: 200 });
    sc.move('gatedoor', [0, -330, GATE_Z], 1.6).catch(() => {});
    sc.toast(flag['hit:gate'] ? 'THE GATE IS SMASHED! INTO THE EVIL KINGDOM!' : 'OVER THE WALL! SNEAKY! (THE GATE GIVES UP ANYWAY.)', 3);
    sc.guide('WALK THROUGH THE GATE INTO GRIMSVILLE', [0, 2800]);
    await reach('town');
    sc.banner('GRIMSVILLE', 'THE GRUMPIEST TOWN IN THE UNIVERSE', 3);
    sc.guide('CROSS THE TOWN: THE LAVA FIELDS ARE NORTH', [0, 3470]);
    await reach('lava');

    // ---- the Lava Fields
    if (!passed('isle1')) await sc.say([
      say('icy', 'Lava. Why is it ALWAYS lava?'),
      say('water', 'Jump from stone to stone. And do NOT step in the orange stuff.'),
    ]);
    sc.guide('JUMP FROM STONE TO STONE. DO NOT TOUCH THE LAVA!', [0, 4650]);
    await reach('isle1');
    sc.guide('RIDE THE MOVING STONES ACROSS', [0, 5960]);
    await reach('isle2');
    sc.guide('GEYSERS! WAIT UNTIL ONE STOPS, THEN RUN PAST IT', [0, 6660]);
    await reach('shore');

    // ---- the Black Castle
    if (!passed('arena')) await sc.say([
      say('gust', 'There it is: the Black Castle! That purple beam is the jump point.'),
      say('plant', 'It is right behind the throne. So... we have to meet the emperor.'),
    ]);
    sc.guide('CLIMB THE HILL TO THE BLACK CASTLE', [0, 7490]);
    await reach('arena');
    w.cmd('check', [6]);                                             // the flag at the castle door, whatever was skipped
    sc.custom('fight', true); sc.tele(0, PY, 7560, 0); sc.music('uni_boss');
    await sc.cam({ pos: [150, PY + 170, GRIM_Z - 330], look: [0, PY + 120, GRIM_Z], secs: 2.4, hold: 0.3 });
    await sc.say([
      say(GF[0], 'WHO DARES stomp into my castle? I am EMPEROR GRIM! The baddest of the bad!', GF[1]),
      say(GF[0], 'I once took candy from a baby. Then I took the baby\'s whole candy SHOP.', GF[1]),
      say('plant', 'Excuse us, please. We only need your Dark Engine, to jump to the next universe.'),
      say(GF[0], 'You said EXCUSE US? You said PLEASE? Disgusting! Evil shield: ON!', GF[1]),
      say('electro', 'His shield stops everything! Dodge him, and hit him when it drops.'),
    ]);
    sc.camBack();
    sc.boss('grim', 'EMPEROR GRIM');
    sc.guide('HIS SHIELD IS UP: DODGE! JUMP OVER THE SHOCKWAVES', 'grim');
    sc.on('blocked:grim', () => { if (!D.beaten) sc.toast('HIS EVIL SHIELD IS UP! DODGE UNTIL IT DROPS', 2.2); });
    grim.onHit = (f, dmg, o) => {
      if (o.P && o.P.kind === 'firebird' && !o.wave) { f.hp -= 50; sc.toast('THE FIREBIRD! A SUPER HIT!', 2); sc.flash([f.x, f.y + 110, f.z], '#ff7a1c', 3, 500, 0.5); }
      if (f.hp <= 0) { f.hp = 1; D.beaten = true; D.tired = false; w.cmd('foeSet', ['grim', { shield: true, harmless: true }]); }
    };
    D.on = true;
    await sc.until(() => D.beaten);

    // ---- beaten: he sulks, and stomps off
    sc.boss(null); sc.music('uni_evil'); sc.guide(null); sc.sfx('u_boss_down'); sc.shake(8, 1);
    for (const f of w.foes) if (!f.dead && f.group === 'guards') w.cmd('foeGone', [f.id]);
    sc.custom('fight', false);
    await sc.wait(0.9);
    await sc.cam({ pos: [grim.x + 140, PY + 170, grim.z - 320], look: [grim.x, PY + 110, grim.z], secs: 1.2 });
    await sc.say([
      say(GF[0], 'CURSES! BEATEN BY... NICE PEOPLE!', GF[1]),
      say(GF[0], 'This is the worst day of my evil life. And I LIKE bad days!', GF[1]),
      say('shine', 'You could come with us, if you like. We have snacks.'),
      say(GF[0], 'NEVER! I am going to my room. To SULK. Do NOT touch my Dark Engine!', GF[1]),
    ]);
    D.leave = true;
    const t0 = w.t; await sc.until(() => D.gone || w.t - t0 > 6);
    w.cmd('foeGone', ['grim']); sc.sfx('u_door'); sc.toast('EMPEROR GRIM STOMPS OFF TO HIS ROOM. (A DOOR SLAMS.)', 3.4);
    await sc.wait(0.8);
    sc.camBack();
    await sc.say([
      say('inferno', '...We are going to touch his Dark Engine.'),
      say('electro', 'It is right behind the throne. Everybody PUSH!'),
    ]);
    sc.sfx('u_lever'); sc.shake(4, 2);
    await sc.move('throne', [-345, PY, THRONE_Z], 2.2);
    sc.enable('engine', true);
    sc.guide('STEP ON THE DARK ENGINE, BEHIND THE THRONE', [0, ENGINE_Z]);
    await sc.event('enter:engine');
    sc.guide(null);
    await sc.say([
      say('electro', 'Jump point locked! The Dark Engine is charging our hyperdrive!'),
      say('gust', 'Hold on to something!'),
      say(null, 'NEXT UNIVERSE!', 'EVERYBODY'),
    ]);
    sc.custom('engine'); sc.sfx('u_hyper'); sc.shake(6, 2.4); sc.banner('NEXT UNIVERSE!', '', 3);
    sc.launch(['#c05cff', '#ff5a14', '#ffffff']);
    await sc.wait(2.5);
    sc.done();
  },
};
