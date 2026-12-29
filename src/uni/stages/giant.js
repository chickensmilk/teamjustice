// Stage 12: THE GIANT UNIVERSE. Everything here is gigantic, so the mighty Justice Titan is the size of a BUG.
// A giant's back garden on a sunny afternoon: the lawn (a grass maze) → the garden path and the puddle (leaf boats) →
// the picnic blanket (the ant army, the sandwich mountain, the crayon bridge over the spilled lemonade) → the flower bed →
// the shed's doormat, where a firework rocket in a flower pot is the only thing big enough to boost the Titan out of here.
// A playful giant kitten guards it: she must not be hurt. Her "boss bar" is her ENERGY: play with her until she falls asleep.
import { gfx } from '../gfx.js';
import { blade, dandelion, clover, flower, pebble, paver, leaf, tap, toyCar, block, crayon, lemonade, shoe, fence, rocketPot, yarnBall, farHouse, farTree } from './_giant_parts.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

// ---- where things are (z runs from the lawn, 0, to the shed, 8000)
const WATER = -42, MAT_Y = 12, TOP = 228;                       // the puddle's surface, the doormat's top, the sandwich's top
const ARENA = [-470, 7090, 470, 7600], KIT_HOME = [0, 7560], NAP = [0, 7330], POT = [0, 7880];
const YARN0 = [-320, 7260];

/** The ground. */
function hill(x, z) {
  const lawn = 1 - 0.86 * sm(2100, 2220, z);
  let y = (Math.sin(x * 0.0041 + 1) * Math.cos(z * 0.0033) * 16 + Math.sin(z * 0.0019 + x * 0.0023) * 11) * lawn;
  y -= 118 * sm(2850, 2940, z) * (1 - sm(3860, 3950, z));                                   // the puddle
  const bed = sm(5690, 5770, z) * (1 - sm(6840, 6930, z));
  y += bed * (40 + Math.sin(x * 0.011) * Math.cos(z * 0.009) * 7);                            // the flower bed's soil
  if (x > 1000) y += (x - 1000) * 0.3; if (x < -1060) y += (-1060 - x) * 0.3; if (z < -350) y += (-350 - z) * 0.4;
  return y;
}
function paint(k) {
  return (x, z, y, slope) => {
    const n = (Math.sin(x * 0.013) + Math.cos(z * 0.017) + Math.sin((x + z) * 0.007)) / 6 + 0.5;
    if (z > 2800 && z < 4000 && y < -8) return k.mix('#a58d62', '#5d5a4a', clamp((-y - 8) / 70, 0, 1));
    if (z > 2150 && z < 4060) return k.mix('#cfae7c', '#b9945f', n);
    if (z > 5680 && z < 6940) return k.mix('#6e4b33', '#8a6040', n);
    if (z >= 6940) return k.mix('#c4bdac', '#aaa392', n);
    if (slope > 0.2) return '#4d9e44';
    return k.mix('#58b84a', '#93d862', n);
  };
}

/** Ants march up and down a line until somebody comes near. */
function march(f, w, dt, still) {
  if (still) { f.vx = 0; f.vz = 0; return 'idle'; }
  const tg = w.nearestPlayer(f.x, f.z), D = f.data;
  if (tg && tg.d < 430) return w.brain(f, dt);
  const tx = D.dir > 0 ? D.x1 : D.x0;
  if (Math.abs(f.x - tx) < 24) D.dir = -D.dir;
  f.vx = Math.sign(tx - f.x) * 72; f.vz = clamp((f.home.z - f.z) * 1.5, -60, 60);
  f.ry += angDiff(f.ry, Math.atan2(f.vx, f.vz)) * Math.min(1, dt * 6);
  return 'walk';
}

// ---------------------------------------------------------------- the kitten (runs on the host)
const toast = (w, text, secs) => w.cmd('toast', [text, secs || 2.4]);
function setSt(f, st, t) { f.data.st = st; f.data.t = t; f.data.did = false; }
function tired(f) { return f.hp <= 1.5; }
/** Games count as play: nothing hurts her. When her energy is gone she gets sleepy. */
function kittenHit(f, dmg, o) {
  const D = f.data, w = D.w, kind = o.P && o.P.kind;
  f.hurtT = 0;                                                    // no "ouch" pose: she is having fun
  if (o.wave) toast(w, 'THE TEAM WAVE MAKES HER YAWN...', 2);
  else if (kind === 'firebird' && (D.st === 'sit' || D.st === 'walk' || D.st === 'land')) { f.hp -= 30; setSt(f, 'wow', 1.6); if (!D.saidBird) { D.saidBird = true; toast(w, 'THE FIREBIRD IS THE BEST TOY EVER!', 2.6); } }
  else if (kind === 'blaster' && !D.saidDot && (D.saidDot = true)) toast(w, 'SHE CHASES THE BLASTER BOLTS LIKE LASER DOTS!', 2.6);
  if (f.hp < 1) f.hp = 1;
}
function kittenBrain(f, w, dt, still) {
  const D = f.data, st = f.state, tg = w.nearestPlayer(f.x, f.z), p = tg && tg.p, Y = w.gy;
  f.vx = 0; f.vz = 0; f.y = MAT_Y;
  if (!D.on || still || !p) { st.leap = 0; return D.st === 'play' ? 'yarn' : 'idle'; }
  D.t -= dt;
  const face = (x, z, rate) => { f.ry += angDiff(f.ry, Math.atan2(x - f.x, z - f.z)) * Math.min(1, dt * (rate || 5)); };
  const go = (x, z, sp) => { const dx = x - f.x, dz = z - f.z, l = Math.hypot(dx, dz) || 1, s = Math.min(l, sp * dt); f.x += dx / l * s; f.z += dz / l * s; if (l > 30) face(x, z, 7); return l - s; };
  if (tired(f) && D.st !== 'leap' && D.st !== 'sleepy') { setSt(f, 'sleepy', 0); f.shield = true; st.leap = 0; toast(w, 'SHE IS GETTING SLEEPY...', 2.4); w.cmd('custom', ['yarnShow', [true]]); }
  switch (D.st) {
    case 'sit': {
      face(p.x, p.z, 4);
      if (D.t > 0) return 'idle';
      if (tg.d > 640) setSt(f, 'walk', 2.6);
      else if (tg.d < 330 && w.rnd() < 0.55) setSt(f, 'bat', 1.25);
      else { setSt(f, 'pounce', 1.35); D.tx = null; }
      return 'idle';
    }
    case 'walk': {
      const l = go(p.x, p.z, 165);
      if (l < 430 || D.t <= 0) setSt(f, 'sit', 0.8);
      return 'walk';
    }
    case 'pounce': {                                              // the wiggle: a ring on the ground shows where she will land
      st.leap = 0;
      if (D.tx === null) face(p.x, p.z, 6);
      if (D.tx === null && D.t <= 0.8) { D.tx = clamp(p.x, ARENA[0], ARENA[2]); D.tz = clamp(p.z, ARENA[1], ARENA[3]); w.cmd('ring', [D.tx, MAT_Y + 4, D.tz, 170, '#ff9a3a']); w.cmd('sfx', ['u_charge']); }
      if (D.tx !== null && !D.did && D.t <= 0.4) { D.did = true; w.cmd('ring', [D.tx, MAT_Y + 4, D.tz, 170, '#ff5a3a']); }
      if (D.t <= 0) { D.sx = f.x; D.sz = f.z; D.q = 0; D.st = 'leap'; f.shield = true; }
      return 'pounce';
    }
    case 'leap': {                                                // in the air: nothing reaches her
      D.q = Math.min(1, D.q + dt / 0.78); st.leap = 1;
      f.x = D.sx + (D.tx - D.sx) * D.q; f.z = D.sz + (D.tz - D.sz) * D.q; f.y = MAT_Y + Math.sin(D.q * Math.PI) * 190;
      if (Math.hypot(D.tx - D.sx, D.tz - D.sz) > 40) f.ry = Math.atan2(D.tx - D.sx, D.tz - D.sz);
      if (D.q >= 1) { st.leap = 0; f.shield = false; f.y = MAT_Y; w.hurtPlayersNear(f.x, f.y, f.z, 150, 1); w.cmd('ring', [f.x, MAT_Y + 4, f.z, 230, '#ffe9a8']); w.cmd('shake', [7, 0.45]); w.cmd('sfx', ['u_stomp']); if (D.pend) { D.pend = false; setSt(f, 'chase', 6); } else setSt(f, 'land', 2.2); }
      return 'pounce';
    }
    case 'land': { if (D.t <= 0) setSt(f, 'sit', 1.3); return D.t > 1.5 ? 'pounce' : 'idle'; }
    case 'bat': {                                                 // lifts a paw for half a second, then swipes in front of her
      if (D.t > 0.75) face(p.x, p.z, 5);
      if (!D.did && D.t <= 0.72) { D.did = true; const hx = f.x + Math.sin(f.ry) * 200, hz = f.z + Math.cos(f.ry) * 200; w.hurtPlayersNear(hx, f.y, hz, 135, 1); w.cmd('ring', [hx, MAT_Y + 4, hz, 150, '#ffb0c0']); w.cmd('sfx', ['u_land']); }
      if (D.t <= 0) setSt(f, 'sit', 1.8);
      return 'bat';
    }
    case 'chase': {                                               // after the ball of yarn
      const l = go(Y.x, Y.z, 330);
      if (l < 175 && !Y.rolling) { setSt(f, 'play', 3.4); w.cmd('custom', ['yarnShow', [false]]); toast(w, 'SHE LOVES THE YARN!', 2); }
      else if (D.t <= 0) setSt(f, 'sit', 0.5);
      return 'walk';
    }
    case 'play': {                                                // she plays with the yarn: lots of energy gone
      st.yarn = true; f.hp = Math.max(1, f.hp - (D.playDmg / 3.4) * dt); w.hudKey = '';
      if ((D.sync = (D.sync || 0) - dt) <= 0) { D.sync = 0.5; if (w.net.active) w.net.send('foeHp', [f.id, f.hp, 0, null]); }
      if (D.t <= 0) {
        const nx = f.x > 0 ? -330 : 330, nz = f.z > 7370 ? 7180 : 7560, t = w.ids.get('yarn');
        w.cmd('custom', ['yarnShow', [true, nx, nz]]); if (t) { t.x = nx; t.z = nz; }
        setSt(f, 'sit', 1.6);
      }
      return 'yarn';
    }
    case 'wow': { st.yarn = false; if (D.t <= 0) setSt(f, 'sit', 0.4); return 'yarn'; }
    case 'sleepy': {                                              // pads to the middle of the doormat and curls up
      const l = go(NAP[0], NAP[1], 120);
      if (l < 12) { f.ry = Math.PI; D.on = false; D.st = 'asleep'; w.cmd('foeSet', [f.id, { asleep: true, sleepAct: 'defeated', harmless: true }]); w.emit('kitten:asleep'); return 'defeated'; }
      return 'walk';
    }
    default: return 'idle';
  }
}

export default {
  id: 'giant', name: 'THE GIANT UNIVERSE', sub: 'WHERE THE MIGHTY TITAN IS A BUG', kind: 'walk', avatar: 'robot', music: 'uni_giant',
  look: {
    sky: ['#4f9fee', '#bfe3ff', '#fff2cc'], fog: ['#e6f1cf', 1700, 7200],
    sun: { dir: [0.42, 0.78, -0.36], color: '#fff0c4', power: 3.0, disc: 1.2 },
    amb: { sky: '#d9ecff', ground: '#93b866', power: 1.08 }, rim: { color: '#ffe7a0', power: 0.95 }, shadow: 1000,
  },

  build(b) {
    const k = b.k, G = (x, z) => hill(x, z);
    const put = (obj, x, z, o = {}) => b.prop(obj, { at: [x, o.y ?? G(x, z), z], ry: o.ry || 0, s: o.s, solid: o.solid });
    b.terrain({ size: [3300, 9100], center: [300, 3850], seg: 112, h: hill, color: paint(k), rough: 0.95 });
    b.water(WATER, { color: '#79bfdc', opacity: 0.74, deadly: true, pad: 0, swell: 1.2 });
    b.spawn = [0, G(0, 140), 140]; b.spawnYaw = 0; b.bounds = [-900, -40, 900, 7990]; b.killY = -400;

    // ---------------- far away: the house, a tree, the sun-hazed garden
    b.far(farHouse(k), { at: [2500, -1200, 17000] });
    b.far(farTree(k), { at: [-9000, -1500, 9000], s: 0.8 });
    b.far(farTree(k), { at: [10000, -1500, 2000], s: 0.7 });

    // ---------------- the fence (the horizon) and the shed
    for (let z = -500; z < 8300; z += 1504) { b.prop(fence(k, 4, 1700), { at: [-1120, G(-1120, z) - 20, z + 752], ry: Math.PI / 2 }); b.prop(fence(k, 4, 1900), { at: [1840, 160, z + 752], ry: -Math.PI / 2 }); }
    b.prop(fence(k, 4, 1700), { at: [-360, 60, -690] }); b.prop(fence(k, 4, 1700), { at: [1144, 80, -690] });
    const shed = k.grp({}, k.box(3300, 2600, 90, '#a8754c', { at: [0, 1300, 0], rough: 0.95 }));
    for (let i = -5; i <= 5; i++) shed.add(k.box(14, 2600, 96, '#7d5234', { at: [i * 300, 1300, -2] }));
    shed.add(k.box(3300, 60, 130, '#5a3d2a', { at: [0, 30, -20] }), k.box(1500, 26, 240, '#8d8a80', { at: [0, 13, -150], r: 8 }));
    b.prop(shed, { at: [300, -6, 8090] }); b.solid(null, { at: [300, -6, 8060], size: [3300, 900, 90] });

    // ---------------- grass: walls of it (the maze), thickets along the sides, loose blades
    let gi = 0;
    const tuft = (x, z, lean) => { gi++; b.batch(x, z).add(k.grp({ at: [x, G(x, z), z] }, blade(k, gi, gi * 7, lean ?? (b.rnd() - 0.5) * 0.3, b.rnd() * TAU))); };
    const wall = (x0, x1, z, flowers) => {
      b.solid(null, { at: [(x0 + x1) / 2, G((x0 + x1) / 2, z) - 30, z], size: [x1 - x0, 520, 70] });
      for (let x = x0 + 14; x < x1; x += 27) { tuft(x + (b.rnd() - 0.5) * 10, z - 18 + (b.rnd() - 0.5) * 12); tuft(x + 13 + (b.rnd() - 0.5) * 10, z + 18 + (b.rnd() - 0.5) * 12); }
      if (flowers) for (let x = x0 + 90; x < x1 - 40; x += 210) put(flower(k, 380 + b.rnd() * 160, (gi + (x | 0)) % 3, ['#ff5a8a', '#ffffff', '#7a8cff', '#ffb03a'][((x | 0) >> 3) % 4]), x, z, { ry: b.rnd() * TAU });
    };
    wall(-900, 330, 520); wall(-330, 900, 950); wall(-900, 190, 1380); wall(510, 900, 1380); wall(-900, -170, 1800); wall(170, 900, 1800);
    wall(-900, -560, 6150, true); wall(-240, 900, 6150, true); wall(-900, 140, 6520, true); wall(460, 900, 6520, true);
    for (let z = -500; z < 7000; z += 46) { tuft(-965 - b.rnd() * 70, z + b.rnd() * 30); tuft(962 + b.rnd() * 80, z + b.rnd() * 30); if ((z / 46) % 2 < 1) { tuft(-1040 - b.rnd() * 40, z); tuft(1060 + b.rnd() * 240, z); } }
    for (let x = -940; x < 1000; x += 44) { tuft(x, -540 - b.rnd() * 40); tuft(x + 20, -600 - b.rnd() * 50); }
    for (let i = 0; i < 150; i++) { const x = (b.rnd() - 0.5) * 1760, z = -300 + b.rnd() * 2400; if (Math.abs(x) < 260 && z < 460) continue; if ([520, 950, 1380, 1800].some((wz) => Math.abs(z - wz) < 60)) continue; tuft(x, z); }
    for (let i = 0; i < 70; i++) tuft(1100 + b.rnd() * 600, -200 + b.rnd() * 8000);

    // ---------------- AREA 1: the lawn
    for (const [x, z, puff, h] of [[-520, 250, 0, 430], [640, 300, 1, 470], [-700, 740, 1, 400], [560, 1150, 0, 450], [-420, 1600, 0, 420], [700, 1620, 1, 480], [-760, 2020, 1, 440], [1180, 900, 0, 520], [1250, 1900, 1, 500], [1220, 3300, 0, 520], [1300, 4700, 1, 540], [1150, 6000, 0, 500]]) put(dandelion(k, h, !!puff), x, z, { ry: b.rnd() * TAU, solid: 16 });
    for (const [x, z] of [[-260, 300], [300, 740], [-640, 1180], [640, 1590], [-420, 1990]]) { const y = G(x, z); put(clover(k, 100), x, z, { ry: b.rnd() * TAU }); b.solid(null, { at: [x, y + 86, z], size: [1, 14, 1], r: 92 }); b.gemRing(x, y + 150, z, 46, 3); }
    for (const [x, z, h] of [[420, 180, 300], [-800, 420, 340], [820, 800, 320], [-860, 1500, 300], [860, 1250, 360]]) put(clover(k, h, 1.6), x, z, { ry: b.rnd() * TAU, solid: 12 });
    for (const [x, z, r] of [[-180, 700, 70], [760, 480, 90], [-760, 1050, 80], [80, 1150, 60], [-300, 1560, 75], [520, 1960, 85]]) put(pebble(k, r, r * 1.1, ['#b9b2a6', '#a9a39a', '#c7bfae'][(r | 0) % 3]), x, z, { ry: b.rnd() * TAU, solid: [r * 1.5, r * 0.95, r * 1.4] });
    // the pebble in the last gap: a MEGA STOMP shakes it to bits
    { const y = G(0, 1800); b.solid(pebble(k, 172, 250, '#c9c0ae'), { at: [0, y - 14, 1800], size: [1, 240, 1], r: 168, id: 'pebble', name: 'pebble' }); b.target('pebbleT', { at: [0, y + 60, 1800], r: 150, needs: 'stomp' }); }
    b.trigger('pebblehint', { box: [-900, 1500, 900, 1700] });
    // the forgotten toy car (hop on its roof from the block)
    b.prop(toyCar(k), { at: [560, G(560, 2040), 2040], ry: 0.5 }); b.solid(null, { at: [560, G(560, 2040), 2040], size: [250, 168, 500], yaw: 0.5 });
    put(block(k, 96, '#ffb03a'), 300, 2000, { solid: [96, 96, 96] });
    b.foe('ant', -300, 250, { hp: 6, brain: march, data: { x0: -600, x1: 200, dir: 1 } });
    for (let i = 0; i < 3; i++) b.foe('ant', 100 + i * 90, 730, { hp: 6, brain: march, data: { x0: -500, x1: 600, dir: -1 } });
    for (let i = 0; i < 2; i++) b.foe('ant', -200 + i * 90, 1170, { hp: 6, brain: march, data: { x0: -600, x1: 400, dir: 1 } });
    b.foe('snail', 300, 1600, { hp: 16 }); b.foe('bee', -500, 1560, { hp: 6 });
    b.gemLine([0, 290], [0, 420], 3); b.gemLine([170, 440], [600, 540], 5); b.gemLine([450, 740], [-450, 860], 6); b.gemLine([-600, 960], [-600, 1110], 3);
    b.gemLine([-450, 1190], [250, 1300], 5); b.gemLine([350, 1400], [350, 1540], 3); b.gemLine([260, 1620], [40, 1690], 3); b.gemLine([0, 1960], [0, 2130], 3);
    b.gemLine([560, G(560, 2040) + 214, 1900], [560, G(560, 2040) + 214, 2180], 4);

    // ---------------- AREA 2: the garden path and the puddle
    const PV = ['#d9d2c2', '#cfc7b6', '#e2dccd', '#c9c2b4'];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = -810 + i * 545 + r * 120, z = 2350 + r * 290, w = 500, d = 250; b.solid(paver(k, w, 22, d, PV[(i + r * 3) % 4]), { at: [x, -5, z], size: [w, 22, d] }); }
    b.checkpoint(0, 2350);
    b.prop(shoe(k, '#3d7be0'), { at: [1330, 110, 2380], ry: -0.5 }); b.prop(shoe(k, '#3d7be0'), { at: [1480, 150, 3300], ry: -0.9 });
    b.heart(160, 56, 2640); b.gemLine([0, 2500], [0, 2800], 5);
    const T = tap(k); b.add(T.root, { at: [-600, -2, 2980] }); b.solid(null, { at: [-600, -2, 2980], size: [1, 420, 1], r: 44 });
    b.target('tapwheel', { at: [-600, 408, 2862], r: 130, needs: ['missile', 'stomp'] });
    b.foe('snail', -500, 2860, { hp: 16, leash: 260 });       // a snail naps by the tap: the homing missiles find it, and their bang turns the wheel
    b.gd = { tap: T, tapOn: false, liftT: -1, fuseT: -1 };
    for (const [x, z, r, top] of [[0, 3000, 86, -8], [-60, 3545, 104, -6], [330, 3120, 60, -14], [-380, 3420, 66, -12], [420, 3700, 58, -14]]) { b.prop(pebble(k, r * 1.16, 150, '#b3ada2'), { at: [x, top - 154, z], ry: b.rnd() * TAU }); b.solid(null, { at: [x, top - 120, z], size: [1, 120, 1], r }); }
    b.platform({ id: 'leaf1', at: [0, -47, 3180], to: [-30, -47, 3350], size: [176, 12, 176], secs: 3.6, wait: 1.3, obj: leaf(k, 196), moving: false });
    b.platform({ id: 'leaf2', at: [-40, -47, 3745], to: [0, -47, 3850], size: [176, 12, 176], secs: 3, wait: 1.3, obj: leaf(k, 196, '#8ccf4f'), moving: false });
    for (const [x, z, s] of [[520, 3300, 1.3], [-620, 3600, 1.1], [680, 3780, 0.9]]) b.prop(leaf(k, 200, '#a9cf5a'), { at: [x, WATER - 9, z], ry: b.rnd() * TAU, s });
    b.heart(-60, 44, 3545); b.gem(0, 40, 3000); b.gem(-20, 16, 3265); b.gem(-20, 16, 3800);
    b.foe('bee', 200, 3300, { hp: 6, def: { flyH: 190 } }); b.foe('bee', -250, 3650, { hp: 6, def: { flyH: 190 } });
    for (let i = 0; i < 3; i++) b.foe('ant', -260 + i * 100, 2620, { hp: 6, brain: march, data: { x0: -650, x1: 650, dir: i % 2 ? 1 : -1 } });

    // ---------------- AREA 3: the picnic blanket, the sandwich mountain, the spilled lemonade
    b.checkpoint(0, 4020);
    b.box(1760, 10, 1230, '#e8463c', { at: [0, -3, 4700], rough: 0.95, r: 4 });
    for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) b.batch(0, 4700).add(k.box(176, 2, 175.7, '#fff6ea', { at: [-792 + i * 176, 7.4, 4173 + j * 175.7], rough: 0.95, shadow: false }));
    // the sandwich: a plate, bread, cheese and salad, bread (each a step of about 70)
    const SX = 0, SZ = 4900;
    b.solid(k.grp({}, k.cyl(350, 300, 18, '#f4f6fa', { at: [0, 9, 0], rough: 0.25, seg: 32 }), k.torus(330, 8, '#7fb4ec', { at: [0, 17, 0], rot: [Math.PI / 2, 0, 0] })), { at: [SX, 7, SZ], size: [1, 18, 1], r: 350 });
    b.solid(k.grp({}, k.box(480, 66, 480, '#f3dfae', { at: [0, 34, 0], r: 22, rough: 0.9 }), k.box(488, 40, 488, '#c98d4a', { at: [0, 22, 0], r: 18, rough: 0.9 })), { at: [SX, 25, SZ], size: [480, 68, 480] });
    b.solid(k.grp({}, k.box(420, 14, 420, '#ffc93a', { at: [0, 8, 0], rot: [0, 0.2, 0], r: 4 }), k.box(372, 30, 372, '#e8503e', { at: [0, 30, 0], r: 12 }), k.box(400, 12, 400, '#6fc24a', { at: [0, 50, 0], rot: [0, -0.15, 0], r: 5 }), k.box(376, 12, 376, '#f6a0b0', { at: [0, 60, 0], r: 5 })), { at: [SX, 93, SZ], size: [376, 66, 376] });
    b.solid(k.grp({}, k.box(280, 66, 280, '#f3dfae', { at: [0, 34, 0], r: 22, rough: 0.9 }), k.box(286, 30, 286, '#c98d4a', { at: [0, 50, 0], r: 16, rough: 0.9 })), { at: [SX, 159, SZ], size: [280, 69, 280] });
    b.prop(k.grp({}, k.cyl(4, 4, 230, '#e8d2a0', { at: [0, 115, 0], seg: 6 }), k.ball(26, '#7a9a3a', { at: [0, 60, 0], seg: 12 }), k.ball(10, '#e8413a', { at: [0, 78, 12], seg: 8 }), k.box(70, 44, 3, '#ffd84a', { at: [36, 204, 0] })), { at: [SX - 100, TOP, SZ - 100] });
    for (const [x, z, r] of [[-420, 4420, 30], [340, 4380, 22], [-560, 4860, 36], [480, 5160, 26], [-300, 5200, 20], [620, 4640, 30]]) b.prop(k.ball(r, '#f0d9a4', { s: [1, 0.7, 1.1], seg: 8, rough: 1 }), { at: [x, 7 + r * 0.6, z], ry: b.rnd() * 3 });
    b.heart(SX + 90, TOP + 50, SZ - 80); b.gemRing(SX, TOP + 46, SZ - 20, 84, 5);
    // the crayon bridge over the lemonade, on piers of building blocks, and block stairs down to the flower bed
    const BY = 194, BT = 234;
    const CR = ['#f25fa0', '#4a9cf0', '#ffb03a', '#7a5cf0'];
    for (let s = 0; s < 2; s++) { const z0 = 5030 + s * 356; for (let i = 0; i < 4; i++) b.prop(crayon(k, 372, 20, CR[(i + s) % 4]), { at: [-60 + i * 40, BY, z0 + 178], ry: i % 2 ? Math.PI : 0 }); b.solid(null, { at: [0, BY, z0 + 178], size: [164, 40, 366] }); }
    for (const [z, col] of [[5386, '#58c070'], [5800, '#e8503e']]) { b.prop(block(k, 97, col, 200, 120), { at: [0, 0, z] }); b.prop(block(k, 97, CR[2], 200, 120), { at: [0, 97, z], ry: 0.06 }); b.solid(null, { at: [0, 0, z], size: [200, 194, 120] }); }
    b.prop(block(k, 150, '#7a5cf0', 190, 130), { at: [0, G(0, 5940) - 6, 5945] }); b.solid(null, { at: [0, G(0, 5940) - 6, 5945], size: [190, 150, 130] });
    b.prop(block(k, 78, '#ffb03a', 190, 120), { at: [0, G(0, 6070) - 4, 6072] }); b.solid(null, { at: [0, G(0, 6070) - 4, 6072], size: [190, 78, 120] });
    // the block tower on the bridge: BLAST it
    b.solid(block(k, 110, '#58c070', 164, 84), { at: [0, BT, 5120], size: [164, 110, 84], id: 'blkA', name: 'blkA' });
    b.solid(block(k, 110, '#ff6a4a', 164, 84), { at: [0, BT + 110, 5120], size: [164, 110, 84], id: 'blkB', name: 'blkB' });
    b.target('blocks', { at: [0, BT + 110, 5112], r: 100, needs: 'blaster' });
    b.trigger('sandtop', { box: [-150, 4750, 150, 5050] }, { y0: TOP - 20 });
    b.trigger('sandnear', { box: [-900, 4350, 900, 4500] });
    b.gemLine([0, BT + 46, 5230], [0, BT + 46, 5700], 6);
    // the lemonade: a tipped glass and a sticky yellow lake right across the way
    b.batch(0, 5480).add(k.box(2300, 6, 300, '#ffe14d', { at: [150, 5, 5480], opacity: 0.8, glow: 0.35, rough: 0.15, r: 3 }));
    b.hazard({ box: [-1300, 5340, 1500, 5620], y0: -50, y1: 70, kind: 'lemonade' });
    b.prop(lemonade(k), { at: [-700, 150, 5600], ry: 0.4, s: 1.5 }).rotation.z = -1.45;
    b.prop(lemonade(k), { at: [560, 4, 4500], s: 1.25 }); b.solid(null, { at: [560, 4, 4500], size: [1, 370, 1], r: 132 });
    for (let i = 0; i < 5; i++) b.foe('ant', -360 + i * 95, 4330, { hp: 6, group: 'army', brain: march, data: { x0: -700, x1: 700, dir: 1 } });
    for (let i = 0; i < 5; i++) b.foe('ant', 300 - i * 95, 4520, { hp: 6, group: 'army', brain: march, data: { x0: -700, x1: 700, dir: -1 } });
    b.foe('snail', -480, 4760, { hp: 16, group: 'army' }); b.foe('snail', 470, 4960, { hp: 16, group: 'army' });
    b.gemLine([0, 4090], [0, 4290], 4); b.gemLine([-300, 4620], [-300, 4860], 4);

    // ---------------- AREA 4: the flower bed
    b.checkpoint(150, 6020); b.heart(-400, G(-400, 6060) + 50, 6060);
    const FC = ['#ff5a8a', '#ffb03a', '#ffffff', '#8a7cff', '#ff7a5a'];
    for (let i = 0; i < 26; i++) { const x = (b.rnd() - 0.5) * 1700, z = 5800 + b.rnd() * 1050; if ((Math.abs(x + 400) < 170 && z < 6320) || (Math.abs(x - 300) < 180 && z > 6250 && z < 6700) || (Math.abs(x) < 190 && (z > 6650 || z < 6000)) || Math.abs(z - 6150) < 70 || Math.abs(z - 6520) < 70) continue; put(flower(k, 420 + b.rnd() * 220, i % 3, FC[i % 5]), x, z, { ry: b.rnd() * TAU, solid: 15 }); }
    for (const [x, z] of [[-700, 5900], [650, 6020], [-650, 6380], [700, 6720], [-500, 6760]]) { const y = G(x, z); put(clover(k, 100), x, z, { ry: b.rnd() * TAU }); b.solid(null, { at: [x, y + 86, z], size: [1, 14, 1], r: 92 }); b.gemRing(x, y + 150, z, 46, 3); }
    for (const [x, z] of [[-150, 6000], [-640, 6240], [80, 6330], [520, 6600], [-200, 6640]]) b.foe('bee', x, z, { hp: 6, leash: 420 });
    b.foe('snail', -400, 6260, { hp: 16, leash: 400 }); b.foe('snail', 300, 6600, { hp: 16, leash: 400 }); b.foe('snail', -320, 6700, { hp: 16, leash: 400 });
    b.gemLine([-90, 6080], [-400, 6080], 4); b.gemLine([-400, 6230], [240, 6440], 6); b.gemLine([300, 6600], [40, 6800], 4);

    // ---------------- the shed's doormat: the kitten, the yarn, the rocket in its flower pot
    b.checkpoint(0, 6905); b.heart(-150, G(-150, 6930) + 50, 6930); b.heart(150, G(150, 6930) + 50, 6930);
    b.box(1320, 14, 960, '#b0763c', { at: [0, -2, 7450], rough: 1, r: 5 });
    b.batch(0, 7450).add(k.box(1240, 2, 880, '#c98a48', { at: [0, MAT_Y + 0.4, 7450], rough: 1, shadow: false }));
    b.batch(0, 7450).add(k.grp({ at: [0, MAT_Y + 2, 7300], rot: [0, Math.PI, 0] }, k.decal(1000, 260, (c, w, h) => { c.fillStyle = '#6a3f1c'; c.font = 'bold 190px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('WELCOME', w / 2, h / 2 + 10); }, { px: 0.5, rot: [-Math.PI / 2, 0, 0], rough: 1 })));
    b.heart(-560, MAT_Y + 50, 7120); b.heart(560, MAT_Y + 50, 7640);
    const R = rocketPot(k); b.add(R.root, { at: [POT[0], MAT_Y, POT[1]] }); b.solid(null, { at: [POT[0], MAT_Y, POT[1]], size: [1, 196, 1], r: 160 });
    b.gd.rocket = R;
    b.target('fuse', { at: [POT[0], MAT_Y + 70, POT[1] - 196], r: 90, needs: ['firebird', 'blaster'] }).on = false;
    b.use('rocket', { at: [POT[0], MAT_Y, POT[1] - 230], r: 190, prompt: 'CLIMB ON THE ROCKET', once: true }).on = false;
    for (const [x, z, h] of [[-760, 7900, 560], [760, 7860, 600], [-800, 7150, 480], [820, 7300, 520]]) put(flower(k, h, (x > 0 ? 1 : 0), x > 0 ? '#ffffff' : '#ff7a5a'), x, z, { ry: b.rnd() * TAU, solid: 15 });
    const yarn = yarnBall(k); b.add(yarn, { at: [YARN0[0], MAT_Y + 34, YARN0[1]] });
    b.gy = { obj: yarn, x: YARN0[0], z: YARN0[1], tx: YARN0[0], tz: YARN0[1], rolling: false };
    b.target('yarn', { at: [YARN0[0], MAT_Y + 40, YARN0[1]], r: 70, needs: 'any', once: false }).on = false;
    const kit = b.foe('kitten', KIT_HOME[0], KIT_HOME[1], { id: 'kitten', y: MAT_Y, ry: Math.PI, def: { hp: 600, gems: 0, stomp: false }, brain: kittenBrain, asleep: true, leash: 1e9, data: { st: 'sit', t: 1.5, on: false, w: b } });
    kit.harmless = true; kit.pinned = true; kit.sleepAct = 'idle'; kit.onHit = kittenHit;

    // ---------------- little things that move (on every device)
    let dropT = 0;
    b.tick((t, dt) => {
      const D = b.gd, Y = b.gy;
      // the tap: a drip, or a stream once the wheel has been hit
      D.tap.stream.visible = D.tapOn; D.tap.drop.visible = !D.tapOn;
      if (D.tapOn) { D.tap.wheel.rotation.z += dt * 5; D.tap.stream.scale.x = D.tap.stream.scale.z = 1 + Math.sin(t * 22) * 0.08; }
      else { dropT = (dropT + dt * 0.7) % 1; D.tap.drop.position.y = 290 - dropT * dropT * 330; }
      // the yarn rolls to where it was sent
      const dx = Y.tx - Y.x, dz = Y.tz - Y.z, l = Math.hypot(dx, dz);
      Y.rolling = l > 4;
      if (Y.rolling) { const s = Math.min(l, 520 * dt); Y.x += dx / l * s; Y.z += dz / l * s; Y.obj.rotation.x += (dz / l) * s / 34; Y.obj.rotation.z -= (dx / l) * s / 34; }
      Y.obj.position.set(Y.x, MAT_Y + 34, Y.z);
      // the fuse burns up to the rocket, the rocket lifts off
      if (D.fuseT >= 0) { D.fuseT += dt; const q = Math.min(1, D.fuseT / 4), sp = D.rocket.spark; sp.visible = q < 1 || D.liftT < 0; sp.position.set(0, 34 + q * 296, -200 + q * 140); sp.scale.setScalar(1 + Math.sin(t * 40) * 0.3); if ((D.sparkT = (D.sparkT || 0) - dt) <= 0) { D.sparkT = 0.08; gfx.burst({ x: POT[0], y: MAT_Y + sp.position.y, z: POT[1] + sp.position.z }, { n: 3, colors: ['#ffd84a', '#ffffff', '#ff8a3a'], speed: 70, life: 0.35, size: 7 }); } }
      if (D.liftT >= 0) { D.liftT += dt; const r = D.rocket.rocket; r.position.y = 180 + D.liftT * D.liftT * 420; D.rocket.spark.visible = false; D.rocket.fuse.visible = false; if ((D.jetT = (D.jetT || 0) - dt) <= 0 && D.liftT < 4) { D.jetT = 0.04; gfx.burst({ x: POT[0], y: MAT_Y + r.position.y + 150, z: POT[1] }, { n: 5, colors: ['#ffd84a', '#ff8a3a', '#ffffff', '#ff5a8a'], speed: 150, life: 0.7, size: 12, dir: [0, -1, 0], spread: 0.5 }); } }
    });
  },

  cmds: {
    tap(w) { w.gd.tapOn = true; },
    yarnTo(w, x, z) { w.gy.tx = x; w.gy.tz = z; w.gy.obj.visible = true; },
    yarnShow(w, on, x, z) { const Y = w.gy; Y.obj.visible = !!on; if (x !== undefined && x !== null) { Y.x = Y.tx = x; Y.z = Y.tz = z; } },
    fuse(w) { w.gd.fuseT = 0; },
    liftoff(w) { w.gd.liftT = 0; },
  },
  onRespawn(w) { const f = w.ids.get('kitten'); if (f && f.data.on && f.data.st !== 'sleepy') { f.shield = false; f.state.leap = 0; f.y = MAT_Y; setSt(f, 'sit', 2.5); } },

  async script(sc) {
    const w = sc.w, kit = w.ids.get('kitten'), pz = () => w.bodyPos().z;
    let area = 1, pebbleGone = false, tapOn = false, blocksGone = false;

    // ---- the gates (each is only a help: the story never waits for one)
    sc.on('hit:pebbleT', () => {
      pebbleGone = true; const y = hill(0, 1800);
      sc.burst([0, y + 110, 1800], { n: 60, colors: ['#c9c0ae', '#ffffff', '#e8dcc0'], speed: 240, life: 0.9, size: 14, grav: 300 }); sc.shake(8, 0.5); sc.sfx('u_explode');
      sc.remove('pebble'); sc.toast('THE PEBBLE CRUMBLES INTO SAND!');
      if (area === 1) sc.guide('ON TO THE GARDEN PATH', [0, 0, 2350]);
    });
    sc.on('enter:pebblehint', () => { if (!pebbleGone && area === 1) sc.guide('A PEBBLE BLOCKS THE GAP: SWAP TO MEGA STOMP AND STOMP NEXT TO IT', 'pebbleT'); });
    sc.on('hit:tapwheel', () => {
      tapOn = true; sc.custom('tap'); sc.plat('leaf1', true); sc.plat('leaf2', true); sc.sfx('u_lever'); sc.shake(4, 0.4);
      sc.burst([-395, 20, 2980], { n: 40, colors: ['#9fdcff', '#ffffff'], speed: 160, life: 0.8, size: 10, grav: 200 });
      sc.toast('THE TAP IS RUNNING: THE LEAF BOATS SET SAIL!', 3);
      if (area === 2) sc.guide('RIDE THE LEAF BOATS ACROSS THE PUDDLE', [0, 0, 4020]);
    });
    sc.on('hit:blocks', () => {
      blocksGone = true; sc.remove('blkA'); sc.remove('blkB'); sc.sfx('u_explode'); sc.shake(5, 0.4);
      sc.burst([0, 340, 5120], { n: 50, colors: ['#58c070', '#ff6a4a', '#ffffff', '#ffd84a'], speed: 220, life: 0.9, size: 13, grav: 260 });
      if (area === 3) sc.guide('CROSS THE CRAYON BRIDGE OVER THE STICKY LEMONADE', [0, 0, 6170]);
    });
    sc.on('enter:sandnear', () => { if (area === 3) sc.guide('CLIMB THE SANDWICH MOUNTAIN: JUMP UP ITS LAYERS', [0, TOP, 4900]); });
    sc.on('enter:sandtop', () => { if (area === 3 && !blocksGone) sc.guide('A BLOCK TOWER IS ON THE BRIDGE: SWAP TO THE ARM BLASTERS AND BLAST IT', 'blocks'); });
    sc.on('clear:army', () => { sc.toast('THE ANTS RUN OFF WITH THEIR CRUMBS!', 2.6); for (let i = 0; i < 6; i++) w.cmd('gemAt', [-250 + i * 100, 60, 4640]); });
    sc.on('hit:yarn', (d) => {
      const D = kit.data, Y = w.gy, t = w.ids.get('yarn'), p = w.bodyPos(), stomp = d && (d.kind === 'stomp' || d.kind === 'wave');
      if (!D.on || D.st === 'play' || D.st === 'sleepy' || Y.rolling) return;
      let dx = Y.x - p.x, dz = Y.z - p.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      let tx = clamp(Y.x + dx * 480, ARENA[0] + 30, ARENA[2] - 30), tz = clamp(Y.z + dz * 480, ARENA[1] + 30, ARENA[3] - 60);
      if (Math.hypot(tx - Y.x, tz - Y.z) < 200) { tx = -Y.x * 0.6; tz = 7370 + (7370 - Y.z) * 0.6; }
      sc.custom('yarnTo', tx, tz); t.x = tx; t.z = tz; sc.sfx('u_swap');
      D.playDmg = stomp ? 150 : 45;
      if (D.st === 'leap') D.pend = true; else { kit.shield = false; setSt(kit, 'chase', 6); }
      if (stomp && !D.saidYarn) { D.saidYarn = true; sc.toast('THE YARN ROLLS: SHE CANNOT RESIST!', 2.4); }
    });

    // ---- 1: the lawn
    await sc.wait(1.4);
    await sc.say([
      ['electro', 'Small problem. In this universe EVERYTHING is gigantic.'],
      ['boulder', 'The mighty Justice Titan, the biggest robot ever built... is the size of a BUG?'],
      ['inferno', 'I am deeply offended. That blade of grass is taller than us!'],
      ['electro', 'To jump universes the Titan needs a boost. The only thing big enough here is the giants\' FIREWORK ROCKET.'],
      ['gust', 'So the plan is: ride a firework. As a bug. Best worst plan ever.'],
    ]);
    sc.guide('CROSS THE LAWN: FOLLOW THE GEMS THROUGH THE GRASS MAZE', [0, 0, 2350]);
    await sc.until(() => pz() > 2190);

    // ---- 2: the path and the puddle
    area = 2;
    await sc.say([
      ['water', 'A garden path! Each paving stone is as big as a town square.'],
      ['icy', 'And that puddle is a LAKE. The leaf boats are stuck: the tap only drips.'],
      ['electro', 'Hit the red tap wheel with the SHIP MISSILES. They will find the snail napping under it.'],
    ]);
    if (!tapOn) sc.guide('SWAP TO THE SHIP MISSILES AND SHOOT THE RED TAP WHEEL', 'tapwheel');
    else sc.guide('RIDE THE LEAF BOATS ACROSS THE PUDDLE', [0, 0, 4020]);
    await sc.until(() => pz() > 3965);

    // ---- 3: the picnic
    area = 3;
    await sc.say([
      ['plant', 'A picnic blanket! And a whole army of ants.'],
      ['polly', 'They only want the sandwich crumbs. They think WE are after them.'],
      ['shine', 'Look: the lemonade got spilled right across the way. Sticky!'],
      ['boulder', 'Then we go OVER it. Up the sandwich mountain, and across the crayons.'],
    ]);
    sc.guide('GET PAST THE ANT ARMY TO THE SANDWICH MOUNTAIN', [0, 0, 4640]);
    await sc.until(() => pz() > 5700);

    // ---- 4: the flower bed
    area = 4;
    await sc.say([
      ['plant', 'The flower bed! These tulips are as tall as towers. I love it here.'],
      ['gust', 'Bees! Fuzzy ones. Mind the pollen.'],
      ['electro', 'The garden shed is just behind the flowers. The rocket stands by its door.'],
    ]);
    sc.guide('THROUGH THE FLOWER JUNGLE TO THE SHED\'S DOORMAT', [0, 0, 6905]);
    await sc.until(() => pz() > 6995);

    // ---- the kitten
    area = 5;
    sc.guide(null, null);
    await sc.cam({ pos: [260, 250, 6960], look: [0, 190, 7560], secs: 1.6, hold: 1.2 });
    await sc.say([
      ['inferno', 'There is the firework rocket! In that flower pot!'],
      ['icy', 'And there is... a kitten. A kitten as big as a MOUNTAIN.'],
      ['polly', 'She is not a bad guy! She thinks the Titan is a wonderful new toy.'],
      ['water', 'Nobody hurts the kitty. We PLAY with her until she is tired out.'],
      ['electro', 'She chases our shots. And if you STOMP next to the ball of yarn, it rolls!'],
    ]);
    sc.camBack();
    sc.music('uni_boss'); sc.boss('kitten', 'THE KITTEN\'S ENERGY');
    w.cmd('foeSet', ['kitten', { asleep: false }]); kit.data.on = true; setSt(kit, 'sit', 1.6);
    sc.enable('yarn', true);
    sc.guide('PLAY UNTIL SHE IS SLEEPY! DODGE HER POUNCES. STOMP BY THE YARN', 'yarn');
    sc.toast('WATCH THE RING ON THE GROUND: THAT IS WHERE SHE WILL POUNCE!', 4);
    await sc.event('kitten:asleep');

    // ---- she sleeps: light the fuse, climb on
    sc.boss(null); sc.enable('yarn', false); sc.music('uni_giant'); sc.sfx('u_checkpoint');
    await sc.wait(1.6);
    await sc.say([
      ['shine', 'Shhh... she curled up on the doormat. She is purring.'],
      ['polly', 'Good night, giant kitty. That was fun.'],
      ['boulder', 'Tiptoe, everybody. As quietly as a hundred-ton robot can.'],
      ['inferno', 'Now the fuse! The Firebird can light it. So can the blasters.'],
    ]);
    sc.enable('fuse', true);
    sc.guide('TIPTOE PAST HER. LIGHT THE FUSE WITH THE FIREBIRD OR THE ARM BLASTERS', 'fuse');
    await sc.event('hit:fuse');
    sc.custom('fuse'); sc.sfx('u_power_fire'); sc.toast('THE FUSE IS LIT! HURRY!', 2.6);
    sc.enable('rocket', true);
    sc.guide('CLIMB ON THE ROCKET!', 'rocket');
    await sc.event('use:rocket');
    sc.guide(null, null);
    await sc.say([['gust', 'Everybody hold on to something!'], ['electro', 'Three... two... one...']]);
    sc.custom('liftoff'); sc.flash([POT[0], 300, POT[1]], '#ffd84a', 4, 900, 1.2); sc.sfx('u_explode');
    sc.launch(['#ffd84a', '#ff5a8a', '#7fe0ff', '#ffffff']);
    await sc.wait(2.5);
    sc.done();
  },
};
