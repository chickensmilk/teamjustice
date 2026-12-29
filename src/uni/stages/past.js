// Stage 6: LONG, LONG AGO. Planet Beta in the age of the dinosaurs. The team (without Electro) looks for THE ANCIENT LEAGUE:
// Kinno in the fern jungle, Amber at the river, Magmara at the lava, Ooma in the cliff village; then the T. rex at the pass,
// a ride home on her back, and Octavia's inklings falling out of a meteor shower at the time machine.
// The valley runs north (+z). Its floor is cx(z) ± hw(z); unseen walls keep everybody on it.
import { gfx } from '../gfx.js';

const TAU = Math.PI * 2, WATER = -3, TAR = 3.2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ad = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const HWP = [[-420, 30], [-330, 40], [-200, 200], [0, 250], [500, 300], [860, 240], [960, 95], [1040, 95], [1150, 260], [1450, 340], [1800, 300], [1930, 62], [2130, 62], [2260, 260], [2500, 320], [2680, 220], [2760, 56], [2820, 56], [2930, 280], [3100, 330], [3350, 240], [3500, 300], [3800, 340], [4150, 300], [4330, 200], [4400, 64], [4520, 64], [4700, 320], [5400, 320]];
function hw(z) {
  if (z <= HWP[0][0]) return HWP[0][1];
  for (let i = 1; i < HWP.length; i++) if (z <= HWP[i][0]) { const a = HWP[i - 1], b = HWP[i], t = (z - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * (0.5 - Math.cos(t * Math.PI) / 2); }
  return HWP[HWP.length - 1][1];
}
const cx = (z) => 80 * Math.sin(z * 0.0018) + 30 * Math.sin(z * 0.0045);
const zr = (x) => 1470 + 40 * Math.sin(x * 0.006);   // the river runs across the valley
const zl = (x) => 2470 + 25 * Math.sin(x * 0.012);   // so does the lava
const PITS = [[-150, 3560, 90, 60], [130, 3640, 100, 55], [-60, 3790, 120, 58], [175, 3890, 80, 66], [-195, 3935, 70, 50]].map(([u, z, rx, rz]) => [cx(z) + u, z, rx, rz]);
const pitQ = (x, z) => { let q = 9; for (const p of PITS) { const a = (x - p[0]) / p[2], b = (z - p[1]) / p[3], v = a * a + b * b; if (v < q) q = v; } return q; };
function H(x, z) {
  const c = cx(z), d = Math.abs(x - c) - hw(z), rz = Math.abs(z - zr(x));
  let y = 10 + 3.2 * Math.sin(x * 0.021 + z * 0.013) + 2.8 * Math.cos(z * 0.017 - x * 0.009);
  if (d > 0) y += (sm(0, 150, d) * 230 + sm(120, 700, d) * 170 + sm(40, 300, d) * Math.sin(x * 0.011 + z * 0.02) * Math.cos(z * 0.013 - x * 0.017) * 45) * (1 - 0.97 * sm(190, 80, rz));
  y += (-14 - y) * sm(100, 62, rz);
  y += (1 - y) * sm(46, 28, Math.abs(z - zl(x))) * sm(150, 50, d);
  if (z > 3450 && z < 4020) { const q = pitQ(x, z); if (q < 1.3) y += (0.5 - y) * sm(1.25, 0.8, q); }
  if (z > 4580) y += (0.5 - y) * sm(4600, 4690, z) * sm(5350, 5250, z) * sm(40, 0, d);
  return y + sm(-260, -430, z) * 300 + sm(5250, 5700, z) * 320;
}
const RAP = { model: 'raptor', r: 11, h: 24, hp: 3, speed: 110, move: 'walk', attack: 'touch', sight: 300, stomp: true, gems: 2 };
const REX = { model: 'trex', r: 34, h: 84, hp: 3, speed: 70, move: 'walk', attack: 'touch', sight: 600, stomp: false, gems: 0, boss: true };
const LOOK = { sky: ['#5a7fc0', '#ffd9a0', '#ffe9c8'], fog: ['#f0cfa0', 260, 2700], sun: { dir: [-0.55, 0.36, 0.6], color: '#ffd9a0', power: 3.0, disc: 1.6 }, amb: { sky: '#ffe6c8', ground: '#7a6a4a', power: 1.25 }, rim: { color: '#ffb070', power: 1.0 }, stars: 0, shadow: 420 };
const DUSK = { ...LOOK, sky: ['#2a1c5a', '#c0607a', '#ffb080'], fog: ['#c08a90', 260, 2700], stars: 0.7, sun: { ...LOOK.sun, power: 2.2, color: '#ffb0a0' } };
const CLEAR = [0, 0], TM = [78, 36];

// ---------------------------------------------------------------- the dinosaurs' minds (they run on the host)
/** A raptor of a pack: they trot round their nest; when somebody comes they circle, and dart in one at a time. */
function raptorBrain(f, w, dt, still) {
  const D = f.data;
  if (still) { f.vx = f.vz = 0; return 'idle'; }
  const tg = w.nearestPlayer(f.x, f.z), near = tg && tg.d < 340 && Math.hypot(tg.p.x - D.hx, tg.p.z - D.hz) < 430;
  let tx, tz, sp;
  if (!near) { const a = w.t * 0.5 + D.i * TAU / D.n; tx = D.hx + Math.sin(a) * 62; tz = D.hz + Math.cos(a) * 62; sp = 55; D.cool = Math.max(D.cool, 1.2 + D.i * 0.8); }
  else {
    const p = tg.p, dx = p.x - f.x, dz = p.z - f.z, l = tg.d || 1;
    D.cool -= dt;
    if (D.pounce > 0) { D.pounce -= dt; f.vx = D.dx; f.vz = D.dz; f.ry = Math.atan2(D.dx, D.dz); if (D.pounce <= 0 || f.wall) { D.pounce = 0; D.cool = 2.8 + D.i * 0.6; } return 'walk'; }
    if (D.wind > 0) { D.wind -= dt; f.vx = f.vz = 0; f.ry += ad(f.ry, Math.atan2(dx, dz)) * Math.min(1, dt * 9); if (D.wind <= 0) { D.dx = dx / l * 250; D.dz = dz / l * 250; D.pounce = 0.5; } return 'charge'; }
    if (D.cool <= 0 && l < 160) { D.wind = 0.5; return 'charge'; }
    const a = w.t * 0.9 * D.dir + D.i * TAU / D.n; tx = p.x + Math.sin(a) * 96; tz = p.z + Math.cos(a) * 96; sp = 128;
  }
  const dx = tx - f.x, dz = tz - f.z, l = Math.hypot(dx, dz) || 1, v = Math.min(sp, l * 4), q = Math.min(1, dt * 6);
  f.vx += (dx / l * v - f.vx) * q; f.vz += (dz / l * v - f.vz) * q;
  if (l > 4) f.ry += ad(f.ry, Math.atan2(dx, dz)) * Math.min(1, dt * 8);
  return v > 12 ? 'walk' : 'idle';
}
/** The T. rex at the pass: she stomps, hisses and charges; nothing hurts her; only the dino call (or a team wave) calms her. */
function rexBrain(f, w, dt, still) {
  const D = f.data;
  if (D.mode === 'ride') { f.pinned = true; f.z = Math.min(4800, f.z + 72 * dt); f.x += (cx(f.z) - f.x) * Math.min(1, dt * 2); f.y = w.hAt(f.x, f.z); f.ry += ad(f.ry, 0) * Math.min(1, dt * 3); f.vx = 0; f.vz = 72; return 'walk'; }
  const tg = w.nearestPlayer(f.x, f.z);
  if (D.mode !== 'fight' || still || !tg) { f.vx = f.vz = 0; if (tg && D.mode === 'friend') f.ry += ad(f.ry, Math.atan2(tg.p.x - f.x, tg.p.z - f.z)) * Math.min(1, dt * 2); return 'idle'; }
  const p = tg.p, dx = p.x - f.x, dz = p.z - f.z, dist = tg.d || 1, face = Math.atan2(dx, dz), turn = (r) => { f.ry += ad(f.ry, face) * Math.min(1, dt * r); };
  const c = cx(f.z), m = hw(f.z) - 46;
  f.z = clamp(f.z, 4050, 4372); f.x = clamp(f.x, c - m, c + m);
  D.tm -= dt;
  if (p.z < 3985 && D.st !== 'listen' && D.st !== 'tired') { // nobody near: back to her place
    const hx = D.hx - f.x, hz = D.hz - f.z, l = Math.hypot(hx, hz); D.st = 'wait'; D.tm = 1.2;
    if (l > 12) { f.vx = hx / l * 60; f.vz = hz / l * 60; f.ry += ad(f.ry, Math.atan2(hx, hz)) * Math.min(1, dt * 3); return 'walk'; }
    f.vx = f.vz = 0; f.ry += ad(f.ry, Math.PI) * Math.min(1, dt * 2); return 'idle';
  }
  switch (D.st) {
    case 'listen': f.vx = f.vz = 0; turn(2); if (D.tm <= 0) { D.st = 'wait'; D.tm = 1; f.shield = false; f.harmless = false; } return 'idle';
    case 'tired': f.vx = f.vz = 0; if (D.tm <= 0) { D.st = 'wait'; D.tm = 0.8; f.harmless = false; } return 'stun';
    case 'hiss': f.vx = f.vz = 0; turn(1.5);
      if (!D.hit && D.tm <= 0.95) { D.hit = 1; w.hurtPlayersNear(f.x + Math.sin(f.ry) * 80, f.y, f.z + Math.cos(f.ry) * 80, 44, 1); }
      if (D.tm <= 0) { D.st = 'wait'; D.tm = 1.6; } return 'attack';
    case 'stompw': f.vx = f.vz = 0; turn(3);
      if (D.tm <= 0) { w.cmd('ring', [f.x, f.y + 2, f.z, 120, '#ffb060']); w.cmd('shake', [7, 0.5]); w.cmd('sfx', ['u_stomp']); w.hurtPlayersNear(f.x, f.y, f.z, 100, 1); D.st = 'wait'; D.tm = 1.5; } return 'charge';
    case 'chargew': f.vx = f.vz = 0; turn(5); if (D.tm <= 0) { D.dx = dx / dist; D.dz = dz / dist; D.st = 'run'; D.tm = 1.3; w.cmd('sfx', ['u_stomp']); } return 'charge';
    case 'run': f.vx = D.dx * 235; f.vz = D.dz * 235; f.ry = Math.atan2(D.dx, D.dz);
      if (D.tm <= 0 || f.wall || f.z >= 4371 || f.z <= 4051 || Math.abs(f.x - c) >= m - 1) { D.st = 'tired'; D.tm = 3.2; f.harmless = true; f.vx = f.vz = 0; if (!D.told) { D.told = 1; w.cmd('toast', ['SHE IS OUT OF BREATH! NOW, OOMA: THE DINO CALL!', 3]); } }
      return 'walk';
    default: turn(3);
      if (dist > 190) { f.vx = dx / dist * 52; f.vz = dz / dist * 52; } else f.vx = f.vz = 0;
      if (D.tm <= 0) {
        let n = D.seq[D.k++ % D.seq.length]; if (n === 'hiss' && dist > 170) n = 'chargew'; if (n === 'stompw' && dist > 260) n = 'chargew';
        D.st = n; D.hit = 0;
        if (n === 'hiss') { D.tm = 1.5; f.state.atk = (f.state.atk || 0) + 1; w.cmd('sfx', ['u_power_ice']); } else if (n === 'stompw') D.tm = 0.85; else D.tm = 0.9;
      }
      return dist > 190 ? 'walk' : 'idle';
  }
}

// ---------------------------------------------------------------- things made of shapes
function makeKit(k) {
  const G1 = '#4f9a3c', G2 = '#6fb84a', G3 = '#2f6a34', BARK = '#5a3c26', BONE = '#efe6cc';
  const frond = (L, wd, col, a, tilt, y) => k.grp({ at: [0, y, 0], rot: [0, a, 0] }, k.cone(wd, L, col, { seg: 4, s: [1, 1, 0.2], rot: [tilt, 0, 0], at: [0, Math.cos(tilt) * L / 2, Math.sin(tilt) * L / 2] }));
  const crown = (g, y, n, L, wd, col, tilt, off = 0) => { for (let i = 0; i < n; i++) g.add(frond(L, wd, col, off + i / n * TAU, tilt, y)); };
  const K = {
    fern(h) { const g = k.grp({}, k.cyl(3.2, 5, h, BARK, { seg: 6, at: [0, h / 2, 0] }), k.ball(5.5, '#6a4a2c', { seg: 6, at: [0, h, 0] })); crown(g, h, 9, 46, 8, G1, 1.5); crown(g, h + 2, 6, 34, 7, G2, 0.8, 0.5); return g; },
    cycad() { const g = k.grp({}, k.cyl(7, 9, 16, '#7a5a34', { seg: 7, at: [0, 8, 0] })); crown(g, 15, 9, 30, 5.5, G3, 1.05); crown(g, 16, 5, 20, 4.5, G1, 0.45, 0.3); return g; },
    conifer(h) { const g = k.grp({}, k.cyl(4, 8, h, '#6a4630', { seg: 6, at: [0, h / 2, 0] })); [[0.62, 30], [0.76, 36], [0.9, 28]].forEach(([q, r], i) => g.add(k.cyl(r * 0.5, r, 9, i % 2 ? '#3f7a3a' : G3, { seg: 7, at: [0, h * q, 0] }))); g.add(k.cone(16, 26, '#3f7a3a', { seg: 7, at: [0, h + 8, 0] })); return g; },
    horsetail() { const g = k.grp(); for (let i = 0; i < 5; i++) { const h = 26 + i * 5, a = i * 1.3; g.add(k.cyl(1.2, 1.7, h, '#7fbf55', { seg: 5, at: [Math.cos(a) * 6, h / 2, Math.sin(a) * 6] }), k.cone(2.4, 7, '#a8d870', { seg: 5, at: [Math.cos(a) * 6, h + 3, Math.sin(a) * 6] })); } return g; },
    bush() { const g = k.grp(); crown(g, 0, 7, 17, 4.5, G2, 1.0); crown(g, 0, 4, 12, 4, G1, 0.4, 0.4); return g; },
    rock(c = '#8a7866') { return k.grp({}, k.ball(1, c, { seg: 7, flat: true, s: [12, 8, 10], at: [0, 4, 0] }), k.ball(1, k.darken(c, 0.12), { seg: 6, flat: true, s: [6, 5, 7], at: [9, 2, 4] })); },
    ribs() { const g = k.grp(); for (let i = 0; i < 6; i++) g.add(k.torus(34 - Math.abs(i - 2.5) * 3, 3, BONE, { arc: Math.PI, at: [0, 0, i * 17 - 42] })); g.add(k.cap(4, 96, BONE, { rot: [Math.PI / 2, 0, 0], at: [0, 33, 0] })); return g; },
    skull() { return k.grp({}, k.ball(1, BONE, { seg: 10, s: [15, 13, 17], at: [0, 12, 0] }), k.box(18, 11, 26, BONE, { r: 4, at: [0, 8, 22] }), k.ball(4.5, '#3a2c22', { seg: 8, at: [-9, 15, 8] }), k.ball(4.5, '#3a2c22', { seg: 8, at: [9, 15, 8] }), ...[-6, 0, 6].map((x) => k.cone(1.8, 6, BONE, { seg: 5, rot: [Math.PI, 0, 0], at: [x, 1, 33] }))); },
    bone(L = 40) { return k.grp({ rot: [0, 0, Math.PI / 2], at: [0, 4, 0] }, k.cap(3, L, BONE), k.ball(5, BONE, { seg: 8, at: [3, L / 2 + 2, 0] }), k.ball(5, BONE, { seg: 8, at: [-3, L / 2 + 2, 0] }), k.ball(5, BONE, { seg: 8, at: [3, -L / 2 - 2, 0] }), k.ball(5, BONE, { seg: 8, at: [-3, -L / 2 - 2, 0] })); },
    nest(s = 1, egg = '#f4ecd0') { return k.grp({ s }, k.torus(15, 5.5, '#7a5a34', { rot: [Math.PI / 2, 0, 0], at: [0, 4, 0] }), k.cyl(15, 15, 3, '#5a4226', { seg: 10, at: [0, 2, 0] }), ...[[-5, 0], [5, 2], [0, -6]].map(([x, z]) => k.ball(1, egg, { seg: 8, s: [4.2, 5.6, 4.2], at: [x, 8, z] }))); },
    hut() { return k.grp({}, k.cone(26, 36, '#c9a36a', { seg: 9, at: [0, 18, 0] }), k.ball(1, '#3a2a1c', { seg: 8, s: [8, 11, 3], at: [0, 9, 21] }), ...[0.4, -0.4, 0].map((a, i) => k.cyl(0.8, 0.8, 16, '#5a3c26', { seg: 4, rot: [a, 0, i === 2 ? 0.4 : 0], at: [0, 40, 0] })), k.torus(20, 1.2, '#8a5a34', { rot: [Math.PI / 2, 0, 0], at: [0, 9, 0] })); },
    person(fur, skin, hair, wave) { return k.grp({}, k.cap(5, 7, fur, { at: [0, 9, 0] }), k.ball(5, skin, { seg: 10, at: [0, 20, 0] }), k.ball(1, hair, { seg: 8, s: [5.6, 4, 5.6], at: [0, 23, -1] }), k.ball(0.8, '#2a1c14', { seg: 6, at: [-2, 21, 4.5] }), k.ball(0.8, '#2a1c14', { seg: 6, at: [2, 21, 4.5] }), k.cap(1.5, 7, skin, { rot: [0, 0, wave ? -2.5 : -0.4], at: [7, wave ? 17 : 10, 0] }), k.cap(1.5, 7, skin, { rot: [0, 0, 0.4], at: [-7, 10, 0] }), k.cap(1.8, 4, skin, { at: [-2.5, 3, 0] }), k.cap(1.8, 4, skin, { at: [2.5, 3, 0] })); },
    fire() { return k.grp({}, ...[0, 1, 2, 3, 4].map((i) => k.ball(3.5, '#7a7066', { seg: 6, flat: true, at: [Math.cos(i * 1.26) * 9, 2, Math.sin(i * 1.26) * 9] })), k.cone(6, 15, '#ff8a1c', { seg: 6, glow: 2.2, at: [0, 8, 0] }), k.cone(3.5, 10, '#ffe14d', { seg: 6, glow: 2.6, at: [1, 7, 1] })); },
    /** A long-neck (a gentle giant). Returns { root, neck }: neck is a joint at its shoulders. */
    longneck(col = '#7f9a6a') {
      const dk = k.darken(col, 0.22), lt = k.lighten(col, 0.3), root = k.grp(), neck = k.grp({ at: [0, 60, 34] }), legs = k.grp();
      root.add(k.ball(1, col, { seg: 14, s: [22, 20, 40], at: [0, 52, 0] }), k.ball(1, lt, { seg: 10, s: [18, 10, 34], at: [0, 42, 0] }));
      for (const [x, z] of [[-13, 22], [13, 22], [-13, -22], [13, -22]]) legs.add(k.cyl(6.5, 8, 46, dk, { seg: 8, at: [x, 23, z] }));
      root.add(legs, k.tube([[0, 56, -34], [0, 44, -76], [0, 26, -112], [0, 16, -138]], 5, col, { seg: 10 }), k.cone(5, 22, col, { seg: 8, rot: [-1.9, 0, 0], at: [0, 12, -148] }));
      for (const [x, y, z, r] of [[-8, 70, 6, 6], [7, 71, -8, 5], [0, 71, 18, 4.5], [-6, 68, -22, 5]]) root.add(k.ball(1, dk, { seg: 7, s: [r, 2, r], at: [x, y, z] }));
      neck.add(k.tube([[0, -4, -6], [0, 34, 26], [0, 72, 44], [0, 96, 60]], 6, col, { seg: 12 }), k.ball(1, col, { seg: 10, s: [6, 5.5, 9], at: [0, 98, 65] }), k.ball(1.3, '#1c140c', { seg: 6, at: [-4.6, 100, 67] }), k.ball(1.3, '#1c140c', { seg: 6, at: [4.6, 100, 67] }), k.ball(1, lt, { seg: 6, s: [4, 2, 4], at: [0, 95, 71] }));
      root.add(neck);
      return { root, neck, legs };
    },
    timemachine() {
      const br = '#d8a23a', g = k.grp({}, k.cyl(26, 30, 8, '#6a4a34', { seg: 14, at: [0, 4, 0] }), k.cyl(22, 24, 26, br, { seg: 14, metal: 0.6, rough: 0.35, at: [0, 21, 0] }), k.ball(22, '#aee8ff', { seg: 14, opacity: 0.4, s: [1, 0.9, 1], at: [0, 36, 0] }),
        k.torus(25, 2.2, '#ffe9a8', { glow: 1.6, rot: [Math.PI / 2, 0, 0], at: [0, 34, 0] }), k.cyl(1, 1, 22, br, { seg: 5, metal: 0.6, at: [0, 64, 0] }), k.ball(3.2, '#7fe0ff', { seg: 8, glow: 2.4, at: [0, 76, 0] }),
        k.box(13, 22, 2, '#3a2a40', { r: 1, at: [0, 20, 23] }), k.ball(2, '#ff5a7a', { seg: 6, glow: 2, at: [9, 22, 24] }), k.lamp('#9fe8ff', 0.9, 110, { at: [0, 50, 0] }));
      return g;
    },
  };
  return K;
}

export default {
  id: 'past', name: 'LONG, LONG AGO', sub: 'PLANET BETA, IN THE AGE OF THE DINOSAURS', kind: 'walk', avatar: 'hero', music: 'uni_past',
  look: LOOK,
  cmds: {
    wake(w) { if (w.pd) w.pd.wake = 1; },
    plug(w, i) { const s = w.named.get('steam' + i), c = w.named.get('cap' + i); if (s) s.visible = false; if (c) c.visible = true; },
    rexbow(w, on) { if (w.pd) w.pd.bow = on ? 1 : 0; },
    riders(w, on) {
      const f = w.ids.get('rex'); if (!f) return;
      if (f.riders) { f.g.remove(f.riders); f.riders = null; }
      if (!on) return;
      const g = w.k.grp(), ids = ['ooma', 'kinno', 'magmara', 'amber', 'inferno', 'water', 'plant', 'sunny'];
      ids.forEach((id, i) => { const d = w.MODELS['hero_' + id]; if (!d) return; try { const m = d.make(w.k, { key: 'hero_' + id, w: 24, h: 30, frame: 0, tint: null, obj: null, scene: null }); if (m.update) m.update({ act: 'cheer', t: i * 0.7, vx: 0, vy: 0, onFloor: true }, 0.016); m.root.position.set(i % 2 ? 5 : -5, 55 - Math.abs(i - 3) * 1.2, 20 - i * 6.5); m.root.scale.setScalar(0.62); g.add(m.root); } catch (e) { /* a rider less */ } });
      f.g.add(g); f.riders = g;
    },
    meteor(w, x, z, secs) {
      const k = w.k, gy = w.ground(x, z), ball = k.grp({}, k.ball(9, '#b05cff', { glow: 2.6, seg: 10, shadow: false }), k.ball(5, '#ffffff', { glow: 3, seg: 8, shadow: false }));
      const x0 = x + 260, y0 = gy + 560, z0 = z - 180; let t = 0; w.root.add(ball);
      const step = (tt, dt) => {
        t += dt; const q = Math.min(1, t / secs);
        ball.position.set(x0 + (x - x0) * q, y0 + (gy + 8 - y0) * q, z0 + (z - z0) * q);
        gfx.burst(ball.position, { n: 2, colors: ['#c08cff', '#ffe14d', '#ffffff'], speed: 20, life: 0.5, size: 6 });
        if (q >= 1) { w.ticks.splice(w.ticks.indexOf(step), 1); w.root.remove(ball); gfx.flash(x, gy + 10, z, '#c08cff', 3, 200, 0.4); gfx.shake(4, 0.3); gfx.burst({ x, y: gy + 6, z }, { n: 26, colors: ['#c08cff', '#3a1c5a', '#ffe14d'], speed: 130, life: 0.7, size: 6, up: 60, grav: 200 }); try { w.apply('sfx', ['u_explode']); } catch (e) { /* quiet */ } }
      };
      w.ticks.push(step);
    },
  },
  onRespawn(w) { const f = w.ids.get('rex'); if (f && !f.dead && f.data.mode === 'fight') { f.x = f.data.hx; f.z = f.data.hz; f.vx = f.vz = 0; f.data.st = 'wait'; f.data.tm = 2.5; f.shield = false; f.harmless = false; } },

  build(b) {
    const k = b.k, T = b.THREE, K = makeKit(k), R = () => b.rnd(), pd = b.pd = { wake: 0, bow: 0 };
    const at = (u, z, dy = 0) => { const x = cx(z) + u; return [x, H(x, z) + dy, z]; };
    b.terrain({ size: [2600, 6400], center: [0, 2500], seg: 132, h: H, color: (x, z, y, slope) => {
      const c = cx(z), d = Math.abs(x - c) - hw(z), n = 0.5 + 0.5 * Math.sin(x * 0.05 + z * 0.031) * Math.cos(z * 0.043 - x * 0.027);
      if (y < -1) return k.mix('#b09a6a', '#7a8a6a', sm(-2, -12, y));
      if (z > 2380 && z < 2560 && d < 80 && Math.abs(z - zl(x)) < 70) return k.mix('#2e2222', '#5a4438', sm(34, 70, Math.abs(z - zl(x))));
      if (z > 3450 && z < 4020) { const q = pitQ(x, z); if (q < 1.6) return k.mix('#2a2024', '#6a5a44', sm(0.9, 1.6, q)); }
      if (z > 4600 && y < 6) return '#2a2024';
      const hot = sm(2150, 2400, z) * sm(4700, 4300, z), rock = k.mix('#9a7858', '#6a4a44', hot);
      if (slope > 0.3) return k.mix(rock, k.darken(rock, 0.25), n);
      if (d > 20) return k.mix(k.mix('#5f9a44', '#3f7a3a', sm(60, 320, y)), '#6a6a4a', hot * 0.6);
      const base = k.mix(k.mix('#6fa24a', '#8fb252', n), k.mix('#8a7a56', '#a08a62', n), hot * 0.75);
      return k.mix(base, '#b09a6c', sm(60, 14, Math.abs(x - c)) * 0.75);
    } });
    b.water(WATER, { color: '#3f9ab0', opacity: 0.72, swell: 0.4 });
    b.spawn = [CLEAR[0], H(0, -50), -50]; b.spawnYaw = 0; b.bounds = [-700, -440, 700, 4580];
    // the unseen walls along both sides of the valley, and across its two ends
    let pl = null, pr = null;
    for (let z = -420; z <= 4580; z += 70) {
      const c = cx(z), w = hw(z) + 22, L = [c - w, z], Rr = [c + w, z];
      for (const [p, q] of [[pl, L], [pr, Rr]]) if (p) { const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez); b.solid(null, { at: [(p[0] + q[0]) / 2, -80, (p[1] + q[1]) / 2], size: [len + 12, 1400, 14], yaw: Math.atan2(ez, ex) }); }
      pl = L; pr = Rr;
    }
    b.solid(null, { at: [cx(-415), -80, -415], size: [300, 1400, 14] });
    b.solid(null, { at: [cx(4410), -80, 4410], size: [320, 1400, 14], id: 'g4' });

    // ---- plants everywhere (no grass: it has not been invented yet)
    const protos = { fern: [K.fern(58), K.fern(84)], cycad: [K.cycad()], conifer: [K.conifer(130), K.conifer(170)], horsetail: [K.horsetail()], bush: [K.bush()], rock: [K.rock(), K.rock('#6a5a54')] };
    const put = (kind, x, z, s, solid) => { const l = protos[kind], o = l[(R() * l.length) | 0].clone(); b.prop(o, { at: [x, H(x, z) - 1, z], ry: R() * TAU, s, solid }); };
    const SPOTS = [[CLEAR[0], CLEAR[1], 150], [cx(620), 620, 150], [cx(1000), 1000, 120], [cx(1700) - 40, 1700, 90], [cx(2570) + 60, 2570, 80], [cx(2790), 2790, 110], [cx(3090), 3090, 190], [cx(4210), 4210, 240]];
    const free = (x, z) => Math.abs(z - zr(x)) > 118 && Math.abs(z - zl(x)) > 62 && !(z > 3450 && z < 4020 && pitQ(x, z) < 1.7) && !(z > 1900 && z < 2160) && z < 4560 && !SPOTS.some((s) => Math.hypot(x - s[0], z - s[1]) < s[2]);
    for (let i = 0; i < 230; i++) { // the valley floor
      const z = -230 + R() * 4700, w = hw(z), u = (R() * 2 - 1) * (w - 8), x = cx(z) + u, q = R(), s = 0.8 + R() * 0.5;
      if (Math.abs(u) < 46 || !free(x, z)) continue;
      const dry = z > 2180 && z < 4500;
      if (q < 0.3) put('fern', x, z, s * (dry ? 0.8 : 1), 5); else if (q < 0.48) put('cycad', x, z, s, 8); else if (q < 0.6 && !dry) put('horsetail', x, z, s); else if (q < 0.8) put('bush', x, z, s); else if (q < 0.9) put('rock', x, z, s * 1.2, 9); else put('conifer', x, z, s * 0.8, 6);
    }
    for (let i = 0; i < 260; i++) { // the hills on both sides
      const z = -420 + R() * 5600, d = 26 + R() * R() * 560, x = cx(z) + (R() < 0.5 ? -1 : 1) * (hw(z) + d), q = R();
      if (Math.abs(z - zr(x)) < 150) continue;
      if (q < 0.45) put('conifer', x, z, 0.9 + R() * 0.7); else if (q < 0.85) put('fern', x, z, 1 + R() * 0.7); else put('rock', x, z, 2 + R() * 2);
    }

    // ---- area 1: the clearing and the fern jungle
    const tm = at(TM[0], TM[1]);
    if (b.MODELS.timemachine) b.model('timemachine', { at: tm, ry: -2.3, id: 'tmodel' }); else b.prop(K.timemachine(), { at: tm, ry: -2.3 });
    b.solid(null, { at: tm, size: [1, 60, 1], r: 27 });
    b.use('tm', { at: [tm[0], tm[1], tm[2]], r: 62, prompt: 'GET IN', on: false });
    b.lamp('#9fe8ff', 0.8, 120, [tm[0], tm[1] + 46, tm[2]]);
    b.checkpoint(-60, 40, { yaw: 0 });
    b.sign('FUN FACT: THERE IS NO GRASS HERE. GRASS HAS NOT BEEN INVENTED YET!', { at: at(-46, 150), ry: 0.4 });
    b.prop(K.ribs(), { at: at(-150, 300, -4), ry: 0.5, s: 1.3 }); b.prop(K.skull(), { at: at(-190, 372), ry: 2.4, s: 1.4, solid: [34, 30, 50] });
    b.prop(K.bone(46), { at: at(150, 250), ry: 1.1 }); b.prop(K.bone(34), { at: at(182, 420), ry: 0.2 });
    b.prop(K.nest(1.2), { at: at(190, 330), ry: 1 }); b.prop(K.nest(), { at: at(-215, 520), ry: 2 });
    b.gemRing(...at(-150, 300, 60), 30, 8);
    for (let z = 70; z <= 430; z += 45) b.gem(cx(z) + Math.sin(z * 0.02) * 18, z);
    b.heart(...at(190, 330, 26));
    // Kinno on his rock, and the pack that goes round it
    const kr = at(0, 620);
    b.prop(k.grp({}, k.ball(1, '#8a7866', { seg: 9, flat: true, s: [36, 26, 34], at: [0, 2, 0] })), { at: kr });
    b.solid(null, { at: kr, size: [1, 26, 1], r: 30 });
    b.npc('kinno', 'hero_kinno', { at: [kr[0], kr[1] + 26, kr[2]], ry: Math.PI, name: 'KINNO', r: 78, act: 'cheer', lines: [['kinno', 'Hello down there! I am KINNO. Mind the raptors!'], ['kinno', 'I played them a tune and now they will not stop dancing round my rock.'], ['kinno', 'Shoo them home for me, would you?']] });
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; b.foe('raptor', kr[0] + Math.sin(a) * 62, kr[2] + Math.cos(a) * 62, { group: 'pack1', def: RAP, brain: raptorBrain, data: { i, n: 3, hx: kr[0], hz: kr[2], cool: 1.5 + i, dir: 1, wind: 0, pounce: 0 } }); }
    b.gemRing(kr[0], kr[1] + 96, kr[2], 22, 6);
    b.trigger('kz', { box: [-700, 440, 700, 480] });
    for (let z = 720; z <= 930; z += 42) b.gem(cx(z), z);
    b.sign('SHHH! A LONG-NECK IS ASLEEP IN THE GAP. ONLY MUSIC WAKES ONE GENTLY.', { at: at(60, 900), ry: Math.PI });
    // the sleeping long-neck in the gap
    const gz = 1000, sl = K.longneck('#8aa070'), sx = cx(gz) - 62, sy = H(sx, gz);
    sl.legs.visible = false; sl.root.position.set(sx, sy - 30, gz); sl.root.rotation.y = Math.PI / 2; sl.neck.rotation.x = 1.17; b.root.add(sl.root); pd.neck = sl.neck; pd.sleepy = sl.root;
    b.solid(null, { at: [sx - 6, sy, gz], size: [1, 44, 1], r: 36 });
    b.solid(null, { at: [cx(gz), -80, gz], size: [300, 1400, 14], id: 'g1' });
    b.target('sleepy', { at: [cx(gz) + 62, sy + 13, gz], r: 30, needs: 'music' });

    // ---- area 2: the river
    b.trigger('a2', { box: [-700, 1090, 700, 1130] });
    b.checkpoint(cx(1150) + 40, 1150, { yaw: 0 });
    for (let z = 1090; z <= 1340; z += 42) b.gem(cx(z) + Math.sin(z * 0.03) * 22, z);
    const stone = (x, z, r = 17) => { b.prop(k.grp({}, k.cyl(r, r + 3, 20, '#9a8a78', { seg: 9, at: [0, 10, 0] }), k.cyl(r - 4, r, 1.5, '#a8b070', { seg: 9, at: [0, 20.4, 0] })), { at: [x, -18, z] }); b.solid(null, { at: [x, -18, z], size: [1, 20.5, 1], r }); b.gem(x, 18, z); };
    const rx0 = cx(1470) - 10; for (let i = 0; i < 5; i++) stone(rx0 + (i % 2 ? 16 : -12), zr(rx0) - 80 + i * 40);
    const rx1 = rx0 + 160; for (let i = 0; i < 5; i++) stone(rx1 + (i % 2 ? -14 : 12), zr(rx1) - 80 + i * 40, 15);
    b.heart(rx1 + 60, H(rx1 + 60, zr(rx1) + 150) + 14, zr(rx1) + 150);
    b.sign('STEPPING STONES! (WADING WORKS TOO, BUT IT IS SLOW AND SOGGY.)', { at: at(-50, 1330), ry: 0.3 });
    pd.necks = [];
    for (const [u, col, ry, s] of [[-250, '#7f9a6a', 1.2, 1.25], [-470, '#8a9a80', 0.6, 1.5], [455, '#7a9a7a', -1.9, 1.4]]) { // long-necks wading
      const x = cx(1470) + u, z = zr(x) + (u < -300 ? 20 : -10), ln = K.longneck(col); ln.root.position.set(x, -15, z); ln.root.rotation.y = ry; ln.root.scale.setScalar(s); b.root.add(ln.root); pd.necks.push(ln.neck);
      b.solid(null, { at: [x, -15, z], size: [1, 90, 1], r: 30 * s });
    }
    for (let z = 1610; z <= 1880; z += 45) b.gem(cx(z) + Math.sin(z * 0.03) * 20, z);
    // Amber, stuck in her own amber
    const am = at(-40, 1700);
    b.npc('amber', 'hero_amber', { at: am, ry: Math.PI, name: 'AMBER', r: 60, lines: [['amber', 'Oh, hello! I am AMBER. I trap things in golden amber.'], ['amber', 'Today I trapped... my own feet. Again.'], ['amber', 'Only FIRE melts amber. Do you know anybody fiery?']] });
    b.add(k.grp({}, k.ball(1, '#ffb81c', { seg: 12, opacity: 0.72, glow: 0.7, s: [15, 10, 15], at: [0, 6, 0] }), k.ball(1, '#ffe08a', { seg: 8, opacity: 0.72, glow: 0.9, s: [6, 5, 6], at: [9, 5, 8] })), { at: am, name: 'ablob' });
    b.target('ablob', { at: [am[0], am[1] + 9, am[2] - 4], r: 24, needs: 'fire' });
    b.prop(K.ribs(), { at: at(170, 1760, -4), ry: 2.2 }); b.gemRing(...at(170, 1760, 52), 26, 6);
    for (let i = 0; i < 3; i++) { const h = at(180, 1820), a = i / 3 * TAU; b.foe('raptor', h[0] + Math.sin(a) * 62, h[2] + Math.cos(a) * 62, { group: 'packr', def: RAP, brain: raptorBrain, data: { i, n: 3, hx: h[0], hz: h[2], cool: 2 + i, dir: -1, wind: 0, pounce: 0 } }); }
    b.prop(K.nest(1.2), { at: at(180, 1820) });
    // the steam canyon
    b.sign('DANGER: BOILING STEAM! SOMETHING HAS TO PLUG THE VENTS.', { at: at(46, 1905), ry: Math.PI });
    [1975, 2035, 2095].forEach((z, i) => {
      const c = cx(z), y = H(c, z);
      b.prop(k.grp({}, k.cyl(13, 22, 9, '#5a463c', { seg: 9, at: [0, 4, 0] }), k.cyl(10, 10, 1, '#1c1414', { seg: 9, at: [0, 8.6, 0] })), { at: [c, y - 1, z] });
      const st = k.grp(); for (let j = 0; j < 6; j++) st.add(k.ball(13 + j * 2.5, '#ffffff', { seg: 8, opacity: 0.42, shadow: false, at: [0, j * 30, 0] }));
      for (const ox of [-58, 58]) for (let j = 0; j < 3; j++) st.add(k.ball(12 + j * 3, '#ffffff', { seg: 7, opacity: 0.3, shadow: false, at: [ox, 10 + j * 34, 0] }));
      b.add(st, { at: [c, y + 8, z], name: 'steam' + i }); (pd.steam || (pd.steam = [])).push(st);
      const cap = b.add(k.grp({}, k.ball(1, '#ffb81c', { seg: 12, glow: 1.1, opacity: 0.85, s: [20, 13, 20], at: [0, 6, 0] }), k.ball(4, '#fff3c0', { seg: 8, glow: 2, at: [5, 12, 6] })), { at: [c, y + 4, z], name: 'cap' + i }); cap.visible = false;
      b.hazard({ box: [c - 130, z - 20, c + 130, z + 20], id: 'steamhz' + i, kind: 'steam' });
      b.target('vent' + i, { at: [c, y + 14, z], r: 24, needs: 'amber' });
      b.gem(c, z + 30);
    });

    // ---- area 3: the lava fields and the cliff village
    b.trigger('a3', { box: [-700, 2180, 700, 2220] });
    b.checkpoint(cx(2230) - 30, 2230, { yaw: 0 });
    for (let z = 2250; z <= 2400; z += 40) b.gem(cx(z) + 20, z);
    const lc = cx(2470), lg = new T.PlaneGeometry(1200, 64, 60, 1); lg.rotateX(-Math.PI / 2);
    { const p = lg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + lc; p.setXYZ(i, x, 3.6, p.getZ(i) + zl(x)); } }
    pd.lava = k.mat('#ff3c00', { glow: 1.5, rough: 0.5, own: true }); const lm = new T.Mesh(lg, pd.lava); lm.receiveShadow = false; b.root.add(lm);
    for (let i = 0; i < 14; i++) { const x = lc - 330 + i * 50 + R() * 20, z = zl(x) + (R() - 0.5) * 34; b.prop(k.ball(1, '#3a2222', { seg: 6, flat: true, s: [7 + R() * 6, 1.2, 5 + R() * 4] }), { at: [x, 3.6, z], ry: R() * 3 }); }
    const bx = lc + 20, bz = zl(bx);
    for (let x0 = bx - 500, n = 0; x0 < bx + 500; x0 += 50) { const mid = x0 >= bx - 50 && x0 < bx + 50, zz = zl(x0 + 25); b.hazard({ box: [x0, zz - 45, x0 + 50, zz + 45], id: mid ? 'lavaM' + (n++) : undefined, kind: 'lava' }); }
    const cool = b.box(98, 8, 112, '#4a3c3c', { id: 'coolrock', at: [bx, 1, bz], r: 3, rough: 0.95 }); cool.on = false; cool.obj.visible = false;
    b.target('lava', { at: [bx, 9, bz], r: 34, needs: ['ice', 'water'] });
    b.lamp('#ff7a2a', 1.1, 220, [bx, 26, bz]); b.lamp('#ff7a2a', 0.9, 220, [bx - 230, 26, zl(bx - 230)]); b.lamp('#ff7a2a', 0.9, 220, [bx + 230, 26, zl(bx + 230)]);
    { const ex = lc + hw(2470) + 40, ez = zl(ex); b.prop(k.tube([[ex - 30, 4, ez], [ex + 30, 60, ez + 6], [ex + 90, 170, ez + 14], [ex + 190, 300, ez + 30]], 13, '#ff6a1c', { glow: 2.1, seg: 14 }), { at: [0, 0, 0] }); }
    b.sign('HOT LAVA! SOMETHING COLD COULD MAKE A BRIDGE OF ROCK.', { at: [bx + 70, H(bx + 70, bz - 70), bz - 70], ry: Math.PI });
    const mg = at(70, 2570);
    b.prop(k.cyl(22, 22, 1.2, '#ff6a1c', { seg: 12, glow: 2 }), { at: [mg[0], mg[1] + 0.4, mg[2]] }); b.prop(k.torus(23, 4, '#3a2a2a', { rot: [Math.PI / 2, 0, 0] }), { at: [mg[0], mg[1] + 1, mg[2]] });
    b.lamp('#ff8a3a', 0.8, 120, [mg[0], mg[1] + 20, mg[2]]);
    b.npc('magmara', 'hero_magmara', { at: mg, ry: Math.PI, name: 'MAGMARA', r: 64, lines: [['magmara', 'Ahhh. Nothing beats a hot lava bath. I am MAGMARA.'], ['magmara', 'Come over! Oh. You are not lava-proof, are you?'], ['magmara', 'Cool the lava with ICE or WATER and it turns into a rock bridge.']] });
    for (let z = 2600; z <= 2730; z += 42) b.gem(cx(z), z);
    // the wall of black rock that shuts the village in
    const pz = 2790, pc = cx(pz), py = H(pc, pz);
    b.add(k.grp({}, k.ball(1, '#2c2428', { seg: 9, flat: true, s: [62, 70, 34], at: [0, 40, 0] }), k.ball(1, '#3a2e34', { seg: 8, flat: true, s: [34, 30, 26], at: [-44, 18, 8] }), k.ball(1, '#3a2e34', { seg: 8, flat: true, s: [30, 26, 24], at: [46, 14, -6] }), k.ball(1, '#ff6a1c', { seg: 6, glow: 1.8, s: [3, 22, 2], at: [8, 40, -32], rot: [0, 0, 0.4] }), k.ball(1, '#ff6a1c', { seg: 6, glow: 1.8, s: [2.5, 14, 2], at: [-14, 30, -32], rot: [0, 0, -0.5] })), { at: [pc, py - 4, pz], name: 'plug' });
    b.solid(null, { at: [pc, -80, pz], size: [220, 1400, 14], id: 'g3' });
    b.target('plug', { at: [pc, py + 22, pz - 30], r: 38, needs: 'magma' });
    b.sign('THE VILLAGERS SHUT THE GATE WITH BLACK ROCK. ONLY MAGMA MELTS IT.', { at: [pc + 40, H(pc + 40, pz - 90), pz - 90], ry: Math.PI });
    b.trigger('a3b', { box: [-700, 2850, 700, 2890] });
    b.checkpoint(cx(2900) + 30, 2900, { yaw: 0 });
    // the village of the first people, under the west cliff
    const vfolk = [['#8a5a34', '#e0a878', '#3a2418', 1], ['#a0683a', '#c98a5a', '#1c1410', 0], ['#7a6a4a', '#f0c098', '#6a3a1c', 1], ['#9a4a34', '#b87a4a', '#2a1c14', 0], ['#8a7a5a', '#e0a878', '#4a2c18', 1]];
    [[-235, 2960, 0.9], [-270, 3050, 1.4], [-240, 3150, 2.0], [-170, 3215, 2.6]].forEach(([u, z, ry], i) => { const p = at(u, z); b.prop(K.hut(), { at: p, ry, solid: 24 }); const f = vfolk[i], q = at(u + 44, z + 12); b.prop(K.person(f[0], f[1], f[2], f[3]), { at: q, ry: ry + 0.3 }); });
    b.prop(K.person(...vfolk[4]), { at: at(-150, 3075), ry: 1.6, s: 0.7 });
    const fp = at(-170, 3080); b.prop(K.fire(), { at: fp }); b.lamp('#ffa040', 1.1, 150, [fp[0], fp[1] + 14, fp[2]]);
    for (let i = 0; i < 5; i++) { const z = 2960 + i * 55, x = cx(z) - hw(z) - 34 - (i % 2) * 22, y = H(x, z); b.prop(k.grp({}, k.ball(1, '#2a1c14', { seg: 9, s: [10, 15, 14] }), k.box(8, 3, 30, '#8a6a4a', { at: [12, -14, 0] })), { at: [x + 6, y + 14, z] }); }
    { const st = at(-120, 2990); b.prop(k.grp({}, k.box(40, 46, 9, '#9a8a78', { r: 3, at: [0, 23, 0] }), k.decal(34, 34, (c) => { c.fillStyle = '#9a3a24'; c.beginPath(); c.ellipse(15, 18, 9, 5, 0, 0, 7); c.fill(); c.fillRect(21, 12, 8, 5); c.fillRect(11, 22, 2.5, 8); c.fillRect(17, 22, 2.5, 8); c.beginPath(); c.moveTo(6, 17); c.lineTo(0, 13); c.lineTo(6, 20); c.fill(); c.fillStyle = '#e8d8b0'; for (const [x, y] of [[5, 6], [27, 28], [29, 4]]) { c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); } }, { at: [0, 24, 4.8] })), { at: st, ry: 0.5, solid: [40, 46, 9] }); }
    for (let z = 2930; z <= 3060; z += 44) b.gem(cx(z) + 10, z);
    // Ooma and the nests
    const oo = at(70, 3095);
    b.npc('ooma', 'hero_ooma', { at: oo, ry: Math.PI, name: 'OOMA', r: 64, lines: [['ooma', 'Stay back from the nests! I am OOMA. I look after the dinosaurs.'], ['ooma', 'I can calm one raptor, even two. But FOUR hungry ones want these eggs!'], ['ooma', 'Help me shoo them home!']] });
    for (const [u, z, s] of [[110, 3120, 1.2], [40, 3140, 1], [120, 3060, 0.9]]) b.prop(K.nest(s, '#d8f0e0'), { at: at(u, z) });
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; b.foe('raptor', oo[0] + 20 + Math.sin(a) * 66, oo[2] + 20 + Math.cos(a) * 66, { group: 'pack2', def: RAP, brain: raptorBrain, data: { i, n: 4, hx: oo[0] + 20, hz: oo[2] + 20, cool: 1.5 + i * 0.8, dir: 1, wind: 0, pounce: 0 } }); }
    b.heart(...at(-200, 3110, 14));
    b.gemRing(...at(-170, 3080, 70), 26, 6);
    for (let z = 3200; z <= 3360; z += 40) b.gem(cx(z), z);

    // ---- area 4: the tar pits and the pass
    b.trigger('a4', { box: [-700, 3390, 700, 3430] });
    b.checkpoint(cx(3440) + 10, 3440, { yaw: 0 });
    b.sign('TAR PITS: STICKY! WALK ROUND THEM, OR JUMP THE SMALL ONES.', { at: at(50, 3470), ry: 0.2 });
    pd.bub = [];
    for (const [x, z, rx, rz] of PITS) {
      b.prop(k.cyl(1, 1, 0.5, '#15101a', { seg: 20, rough: 0.12, metal: 0.3, s: [rx * 1.02, 1, rz * 1.02] }), { at: [x, TAR - 0.25, z] });
      for (const [fx, fz] of [[0.93, 0.36], [0.7, 0.7], [0.36, 0.93]]) b.hazard({ box: [x - rx * fx, z - rz * fz, x + rx * fx, z + rz * fz], y1: 8.5, kind: 'tar' });
      for (let i = 0; i < 2; i++) { const bb = b.add(k.ball(5, '#2a2030', { seg: 8, rough: 0.15, shadow: false }), { at: [x + (R() - 0.5) * rx, TAR, z + (R() - 0.5) * rz] }); pd.bub.push(bb); }
    }
    b.prop(K.skull(), { at: [PITS[0][0] - 20, TAR - 5, PITS[0][1]], ry: 1, s: 1.2 }); b.prop(K.ribs(), { at: [PITS[2][0], TAR - 8, PITS[2][1]], ry: 1.3, s: 1.2 }); b.prop(K.bone(50), { at: at(40, 3700), ry: 0.7 });
    for (const [u, z] of [[0, 3480], [-20, 3530], [-10, 3585], [10, 3640], [40, 3700], [70, 3750], [75, 3810], [60, 3860], [40, 3910], [10, 3950], [0, 3990], [-110, 3680], [-160, 3700], [-200, 3760], [190, 3760], [220, 3720]]) b.gem(cx(z) + u, z);
    b.gemRing(PITS[2][0], 60, PITS[2][1], 24, 6);
    b.heart(...at(-230, 3700, 14));
    b.trigger('rexzone', { box: [-700, 4010, 700, 4050] });
    b.checkpoint(cx(3975) - 60, 3975, { yaw: 0 });
    b.heart(...at(120, 3990, 14));
    const rh = at(0, 4290);
    b.foe('trex', rh[0], rh[2], { id: 'rex', def: REX, s: 1.3, ry: Math.PI, brain: rexBrain, leash: 9999, data: { mode: 'sleep', st: 'wait', tm: 2, k: 0, seq: ['stompw', 'hiss', 'chargew'], hx: rh[0], hz: rh[2] } });
    b.prop(K.nest(2.6, '#e8f4d0'), { at: at(0, 4460) });
    b.prop(K.bone(60), { at: at(-150, 4150), ry: 0.4 }); b.prop(K.skull(), { at: at(170, 4120), ry: -2, s: 1.1 });
    // the great tar lake beyond the pass
    b.prop(k.cyl(1, 1, 0.5, '#15101a', { seg: 28, rough: 0.12, metal: 0.3, s: [345, 1, 360] }), { at: [cx(4980), TAR - 0.25, 4980] });
    // the friendly T. rex who brings everybody home
    const rp = at(-150, 150), pal = b.model('trex', { at: rp, ry: 2.2, s: 1.3, id: 'rexpal' }); pal.root.visible = false;

    // ---- far away: the volcano and misty mountains
    const fm = (c, o = {}) => { const m = k.mat(c, { ...o, own: true }); m.fog = false; return m; };
    const vol = k.grp({}, k.cyl(900, 5200, 4200, '#000', { seg: 22, mat: fm('#8a6a78', { rough: 1 }), at: [0, 2100, 0], shadow: false }), k.cyl(880, 880, 60, '#000', { seg: 22, mat: fm('#ff7a2a', { glow: 2.4 }), at: [0, 4190, 0], shadow: false }),
      ...[[-0.5, 2600], [0.25, 3300], [0.9, 2100]].map(([a, len]) => k.box(170, len, 60, '#000', { mat: fm('#ff6a1c', { glow: 2.2 }), shadow: false, rot: [-0.8, a, 0], at: [Math.sin(a) * (1000 + len * 0.36), 4150 - len * 0.35, -Math.cos(a) * (1000 + len * 0.36)] })),
      k.puffs([[0, 5000, 0, 900], [600, 5900, 100, 1100], [1500, 6700, 0, 1300], [2700, 7300, -200, 1500]], '#000', { mat: fm('#6a5a68', { rough: 1 }), shadow: false }));
    b.far(vol, { at: [600, -500, 15000] });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.3, r = 11000 + (i % 3) * 1500; if (Math.abs(ad(a, 0.04)) < 0.5) continue; b.far(k.cone(3200 + (i % 4) * 600, 1900 + (i % 5) * 420, '#000', { seg: 7, mat: fm(i % 2 ? '#c8a890' : '#b89a90', { rough: 1 }), shadow: false }), { at: [Math.sin(a) * r, 300, Math.cos(a) * r] }); }

    // ---- fireflies (one cloud of points)
    const N = 170, fpos = new Float32Array(N * 3), fb = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) { const z = i < 100 ? -150 + R() * 1150 : i < 135 ? 2880 + R() * 420 : 1150 + R() * 700, x = cx(z) + (R() * 2 - 1) * hw(z); fb[i * 4] = x; fb[i * 4 + 1] = H(x, z) + 10 + R() * 46; fb[i * 4 + 2] = z; fb[i * 4 + 3] = R() * 30; }
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fpos, 3));
    const fpts = new T.Points(fg, new T.PointsMaterial({ color: new T.Color('#e8ff7a').multiplyScalar(2.2), size: 4.5, map: gfx.dot || null, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: true })); fpts.frustumCulled = false; b.root.add(fpts);

    // ---- what moves by itself
    let neckA = 1.17, bowA = 0;
    b.tick((t, dt) => {
      for (let i = 0; i < N; i++) { const s = fb[i * 4 + 3]; fpos[i * 3] = fb[i * 4] + Math.sin(t * 0.5 + s) * 14; fpos[i * 3 + 1] = fb[i * 4 + 1] + Math.sin(t * 0.9 + s * 2) * 7; fpos[i * 3 + 2] = fb[i * 4 + 2] + Math.cos(t * 0.4 + s) * 14; }
      fg.attributes.position.needsUpdate = true;
      pd.necks.forEach((n, i) => { n.rotation.y = Math.sin(t * 0.35 + i * 2) * 0.3; n.rotation.x = 0.12 + Math.sin(t * 0.27 + i) * 0.12; });
      neckA += ((pd.wake ? 0.05 : 1.17) - neckA) * Math.min(1, dt * 1.6); pd.neck.rotation.x = neckA + (pd.wake ? Math.sin(t * 0.5) * 0.05 : 0); pd.neck.rotation.y = pd.wake ? Math.sin(t * 0.4) * 0.2 : 0;
      pd.sleepy.scale.y = 1 + Math.sin(t * 1.1) * 0.025;
      for (let i = 0; i < pd.steam.length; i++) { const st = pd.steam[i]; if (!st.visible) continue; const ch = st.children; for (let j = 0; j < ch.length; j++) { const q = (t * 0.55 + j * 0.31) % 1; ch[j].position.y = (j < 6 ? q * 190 : 10 + q * 120); ch[j].scale.setScalar(0.6 + q * 1.1); } }
      for (let i = 0; i < pd.bub.length; i++) { const q = (t * 0.3 + i * 0.37) % 1; pd.bub[i].scale.setScalar(q < 0.85 ? 0.2 + q * 1.1 : (1 - q) * 7); }
      pd.lava.emissiveIntensity = 0.75 + Math.sin(t * 1.7) * 0.12;
      const rex = b.ids.get('rex'); if (rex && !rex.dead) { bowA += ((pd.bow ? 0.2 : 0) - bowA) * Math.min(1, dt * 3); rex.g.rotation.x = bowA; }
      for (const p of b.players) p.speedK = p.y < WATER - 2 && p.onFloor ? 0.55 : 1;
    });
  },

  async script(sc) {
    const w = sc.w, F = {}, joined = {}, NAME = { ooma: 'OOMA', kinno: 'KINNO', magmara: 'MAGMARA', amber: 'AMBER' };
    const R = w.ids.get('rex'), D = R.data;
    R.shield = true; R.harmless = true;
    const join = (id, late) => {
      if (joined[id]) return; joined[id] = 1;
      w.cmd('team', [[...new Set([...w.G.heroes, id])], [...new Set([...w.G.leagues, 'ancient'])]]);
      sc.npcOff(id); sc.npcAt(id, [0, -5000, -3000]); sc.sfx('u_join');
      sc.toast(late ? NAME[id] + ' RUNS AFTER YOU AND JOINS THE TEAM!' : NAME[id] + ' JOINS THE TEAM! HOLD SWAP TO CHOOSE ' + NAME[id] + '.', 3.5);
    };
    const upTo = (...ids) => ids.forEach((id) => join(id, true));
    const calm = () => { if (D.mode === 'friend') return; D.mode = 'friend'; R.hp = 0.01; R.shield = true; R.harmless = true; R.vx = R.vz = 0; F.calm = 1; };
    let nag = 0;
    R.onHit = (f, dmg, o) => {
      const kind = o.P && o.P.kind;
      if (D.mode !== 'fight') { f.hp = Math.min(f.maxHp, f.hp + dmg); if (f.hp <= 0) f.hp = 0.01; return; }
      if (o.wave) { sc.toast('WOW! THE TEAM WAVE IMPRESSES THE T. REX!', 3); return calm(); }
      if (kind === 'charm') {
        sc.burst([f.x, f.y + 100, f.z], { n: 22, colors: ['#ff9ac0', '#ffffff', '#ffc0d8'], speed: 60, life: 1, size: 7, up: 50 });
        if (f.hp <= 0.5) return calm();
        D.st = 'listen'; D.tm = 2.4; f.shield = true; f.harmless = true; f.vx = f.vz = 0;
        sc.toast(f.hp > 1.5 ? 'SHE STOPS TO LISTEN... 2 MORE DINO CALLS!' : 'HER TAIL IS WAGGING... 1 MORE DINO CALL!', 2.4); return;
      }
      f.hp = Math.min(f.maxHp, f.hp + dmg);
      if (nag < w.t) { nag = w.t + 4; sc.toast("NOTHING HURTS A T. REX. ONLY OOMA'S DINO CALL CALMS HER!", 2.6); }
    };
    const reach = (n) => { ['kz', 'g1', 'a2', 'vents', 'a3', 'g3', 'a3b', 'a4', 'rex'].slice(0, n).forEach((q) => { F[q] = 1; }); };
    sc.on('enter:kz', () => { F.kz = 1; });
    sc.on('clear:pack1', () => { F.pack1 = 1; sc.toast('THE RAPTORS POP OFF HOME TO THEIR NESTS!'); sc.lines('kinno', [['kinno', 'Thank you! They only wanted to dance, but my feet are tired.'], ['kinno', 'You are heroes from the FUTURE? Looking for the Ancient League? That is us!'], ['kinno', 'I am coming. My MUSIC stuns bad guys... and wakes sleepy giants.']]); });
    sc.on('clear:packr', () => sc.toast('OFF THEY POP, BACK TO THEIR NEST!'));
    sc.on('talked:kinno', () => { if (F.pack1) join('kinno'); });
    sc.on('hit:sleepy', () => { F.g1 = 1; sc.custom('wake'); sc.solid('g1', false); sc.sfx('u_power_magic'); sc.shake(3, 0.8); });
    sc.on('enter:a2', () => { reach(3); upTo('kinno'); });
    sc.on('hit:ablob', () => { F.free = 1; sc.remove('ablob'); sc.sfx('u_power_fire'); sc.burst([w.ids.get('amber').x, 14, w.ids.get('amber').z], { n: 24, colors: ['#ffb81c', '#ffe08a', '#ffffff'], speed: 90, life: 0.7, size: 5 });
      sc.lines('amber', [['amber', 'My toes! I can wiggle my toes! Thank you!'], ['amber', 'The Ancient League never says no to an adventure. I am in!'], ['amber', 'My AMBER traps anything: bad guys, bugs... even boiling steam.']]); });
    sc.on('talked:amber', () => { if (F.free) join('amber'); });
    let vents = 0;
    for (let i = 0; i < 3; i++) sc.on('hit:vent' + i, () => { vents++; sc.hazard('steamhz' + i, false); sc.custom('plug', i); sc.sfx('u_power_earth'); if (vents === 3) { F.vents = 1; sc.toast('ALL THREE VENTS ARE PLUGGED!'); } });
    sc.on('enter:a3', () => { reach(5); upTo('kinno', 'amber'); });
    sc.on('hit:lava', () => { F.bridge = 1; sc.hazard('lavaM0', false); sc.hazard('lavaM1', false); sc.show('coolrock', true); sc.solid('coolrock', true); sc.sfx('u_power_ice'); sc.toast('THE LAVA COOLS INTO A BRIDGE OF ROCK!');
      sc.lines('magmara', [['magmara', 'A bridge! Clever. Now come and say hello properly.'], ['magmara', 'Heroes from every time and place against one giant monster? Count me in.'], ['magmara', 'My MAGMA melts rock. Even the black rock that shuts the village gate.']]); });
    sc.on('talked:magmara', () => { if (F.bridge) join('magmara'); });
    sc.on('hit:plug', () => { F.g3 = 1; sc.remove('plug'); sc.solid('g3', false); sc.sfx('u_explode'); sc.shake(5, 0.6); const p = w.ids.get('plug'); sc.burst([p.x, p.y + 20, p.z], { n: 40, colors: ['#ff6a1c', '#ffe14d', '#3a2e34'], speed: 150, life: 0.9, size: 7, grav: 200, up: 60 }); });
    sc.on('enter:a3b', () => { reach(7); upTo('kinno', 'amber', 'magmara'); });
    sc.on('clear:pack2', () => { F.pack2 = 1; sc.toast('THE EGGS ARE SAFE! THE RAPTORS POP OFF HOME.'); sc.lines('ooma', [['ooma', 'Thank you. The eggs are safe, and nobody got nibbled.'], ['ooma', 'Kinno, Amber and Magmara are with you? Then so am I!'], ['ooma', 'My DINO CALL makes any dinosaur calm and sleepy. Even the big ones.'], ['ooma', 'And there is a VERY big one at the pass. A T. rex. She is in a mood.']]); });
    sc.on('talked:ooma', () => { if (F.pack2) join('ooma'); });
    sc.on('enter:a4', () => { reach(8); upTo('kinno', 'amber', 'magmara', 'ooma'); });
    sc.on('enter:rexzone', () => { reach(9); });

    // ---- area 1
    await sc.wait(1.2);
    await sc.say([['inferno', 'We made it! Planet Beta, long, long ago.'], ['water', 'Look at those ferns. They are as tall as houses!'], ['boulder', 'Electro would love this. Shame he stayed home with his surprise.'], ['sunny', 'The old League of Superheroes must be somewhere in this valley.'], ['polly', 'Then let us find them! Follow the gems north.']]);
    sc.guide('FOLLOW THE GEMS INTO THE FERN JUNGLE', 'kinno');
    await sc.until(() => F.kz || F.pack1 || F.g1);
    if (!F.pack1 && !F.g1) {
      await sc.say([['gust', 'Raptors! With FEATHERS!'], ['plant', 'Of course. Real raptors were fluffy, like angry chickens.'], ['icy', 'They hunt in a pack. They circle, then one darts in. Watch them!']]);
      sc.guide('SHOO THE RAPTOR PACK AWAY FROM THE ROCK', 'kinno');
      await sc.until(() => F.pack1 || F.g1);
    }
    if (!joined.kinno && !F.g1) { sc.guide('TALK TO KINNO ON THE ROCK', 'kinno'); await sc.until(() => joined.kinno || F.g1); }
    if (!F.g1) {
      sc.guide('ONLY MUSIC WAKES THE LONG-NECK: HOLD SWAP, CHOOSE KINNO, THEN POWER', 'sleepy');
      await sc.until(() => F.g1);
      await sc.wait(1.6);
      await sc.say([[null, 'The long-neck yawns, blinks, and lifts her enormous neck out of the way.', 'LONG-NECK'], ['kinno', 'Good morning, sleepyhead! She only eats leaves. Lots of leaves.']]);
    }
    // ---- area 2
    sc.guide('GO THROUGH THE GAP AND CROSS THE RIVER', 'amber');
    await sc.until(() => F.a2);
    sc.banner('THE LONG-NECK RIVER', 'STEPPING STONES AND GENTLE GIANTS');
    if (!F.free && !F.vents) { sc.guide('CROSS THE RIVER AND FIND THE GOLDEN GLOW', 'amber'); await sc.until(() => w.players.some((p) => p.z > 1590) || F.free || F.vents); }
    if (!F.free && !F.vents) { sc.guide('ONLY FIRE MELTS AMBER: SWAP TO INFERNO AND FREE HER FEET', 'ablob'); await sc.until(() => F.free || F.vents); }
    if (!joined.amber && !F.vents) { sc.guide('TALK TO AMBER', 'amber'); await sc.until(() => joined.amber || F.vents); }
    if (!F.vents) { sc.guide('PLUG THE 3 STEAM VENTS: HOLD SWAP, CHOOSE AMBER, THEN POWER', 'vent0'); await sc.until(() => vents >= 1 || F.vents); }
    if (!F.vents) { sc.guide('PLUG EVERY VENT WITH AMBER, THEN WALK ON', [cx(2095), 0, 2095]); await sc.until(() => F.vents); }
    // ---- area 3
    sc.guide('WALK THROUGH THE CANYON TO THE LAVA FIELDS', [cx(2200), 0, 2200]);
    await sc.until(() => F.a3);
    sc.banner('THE LAVA FIELDS', 'THE VOLCANO IS RUMBLING');
    if (!F.bridge && !F.g3) { sc.guide('COOL THE LAVA: SWAP TO ICY OR WATER GIRL AND HIT THE LAVA', 'lava'); await sc.until(() => F.bridge || F.g3); }
    if (!joined.magmara && !F.g3) { sc.guide('CROSS THE ROCK BRIDGE AND TALK TO MAGMARA', 'magmara'); await sc.until(() => joined.magmara || F.g3); }
    if (!F.g3) { sc.guide('MELT THE BLACK ROCK: HOLD SWAP, CHOOSE MAGMARA, THEN POWER', 'plug'); await sc.until(() => F.g3); }
    sc.guide('GO INTO THE CLIFF VILLAGE', 'ooma');
    await sc.until(() => F.a3b || F.a4);
    if (!F.a4) {
      sc.banner('THE CLIFF VILLAGE', 'THE FIRST PEOPLE OF BETA');
      if (!F.pack2) { sc.guide('HELP OOMA: SHOO THE 4 RAPTORS AWAY FROM THE NESTS', 'ooma'); await sc.until(() => F.pack2 || F.a4); }
      if (!joined.ooma && !F.a4) { sc.guide('TALK TO OOMA', 'ooma'); await sc.until(() => joined.ooma || F.a4); }
    }
    // ---- area 4
    sc.guide('GO NORTH PAST THE TAR PITS TO THE PASS', [cx(4030), 0, 4030]);
    await sc.until(() => F.a4 || F.rex);
    if (!F.rex) { sc.banner('THE TAR PITS', 'DO NOT STEP IN THE STICKY BLACK TAR'); await sc.until(() => F.rex); }
    upTo('kinno', 'amber', 'magmara', 'ooma');
    sc.guide(null);
    sc.music('uni_boss');
    await sc.cam({ pos: [R.x + 60, R.y + 60, R.z - 250], look: [R.x, R.y + 70, R.z], secs: 1.6, hold: 0.6 });
    sc.sfx('u_stomp'); sc.shake(6, 0.6);
    await sc.say([['inferno', 'A T. REX! Cover your ears, it is going to ROAR!'], ['trex', 'Hssssssssss. Rrrrmmmmmmm.', 'T. REX'], ['water', '...Was that it?'], ['ooma', 'A real T. rex never roars. She HISSES and RUMBLES with her mouth shut.'], ['gust', 'Like a giant grumpy goose.'], ['ooma', 'A goose with teeth as big as bananas. Nothing can hurt her. Let ME sing to her.']]);
    sc.camBack();
    D.mode = 'fight'; D.st = 'wait'; D.tm = 1.5; R.shield = false; R.harmless = false;
    sc.boss('rex', 'HOW GRUMPY THE T. REX IS');
    sc.guide('CALM THE T. REX: HOLD SWAP, CHOOSE OOMA, USE HER DINO CALL 3 TIMES', 'rex');
    await sc.until(() => F.calm);
    sc.boss(null); sc.guide(null); sc.music('uni_past'); sc.sfx('u_power_magic');
    sc.custom('rexbow', 1);
    await sc.wait(1.4);
    await sc.say([['trex', 'Rrrrmmmm. Prrrrrr.', 'T. REX'], ['ooma', 'She says sorry. She was only guarding her nest: look, eggs!'], ['sunny', 'A mum looking after her babies. That is the nicest reason to be grumpy.'], ['ooma', 'She will carry us over the great tar lake, all the way back to your time machine.'], ['boulder', 'We get to RIDE a T. rex? Best. Day. Ever.']]);
    sc.custom('rexbow', 0); sc.custom('riders', 1);
    R.ry = 0; D.mode = 'ride';
    await sc.cam({ pos: [R.x + 190, R.y + 80, R.z + 40], look: [R.x, R.y + 60, R.z + 40], secs: 1.2 });
    const ride = sc.cam({ pos: [cx(4700) + 240, 120, 4640], look: [cx(4760), 60, 4760], secs: 6 });
    sc.tele(-30, H(-30, 60), 60, 0);
    await ride;
    sc.custom('riders', 0); w.cmd('foeGone', ['rex']); sc.show('rexpal', true); w.cmd('check', [0]);
    sc.camBack();
    await sc.wait(0.6);
    await sc.say([['amber', 'What a ride! Thank you, big girl.'], ['kinno', 'So THIS is a time machine? It looks like a teapot.'], ['magmara', 'Wait. Why is the sky going dark?']]);
    // ---- the meteor shower
    sc.look(DUSK, 2.5); sc.music('uni_battle');
    const rain = async (group, list) => { for (const [x, z] of list) { sc.custom('meteor', x, z, 1.1); await sc.wait(0.45); } await sc.wait(0.8); for (const [x, z] of list) sc.foe('inkling', x, z, { group }); };
    await rain('ink1', [[-120, 190], [60, 240], [150, 130], [-40, 300]]);
    await sc.say([['polly', 'A meteor shower... full of INKLINGS!'], ['inferno', "Octavia's ink has reached all the way into the past!"]]);
    sc.guide('POP THE INKLINGS!', [0, 0, 220]);
    await sc.until(() => sc.foes('ink1') === 0);
    await rain('ink2', [[-170, 120], [110, 280], [0, 330], [190, 200], [-90, 250]]);
    sc.guide('MORE INKLINGS! POP THEM ALL!', [0, 0, 240]);
    await sc.until(() => sc.foes('ink2') === 0);
    sc.look(LOOK, 3); sc.music('uni_past'); sc.guide(null);
    await sc.wait(1);
    await sc.say([['ooma', 'The valley is safe again. The T. rex will keep an eye on it for us.'], ['shine', 'Next stop: the FUTURE. There is another league to find!'], ['kinno', 'All of us in that little teapot? Breathe in, everybody!']]);
    sc.enable('tm', true);
    sc.guide('EVERYBODY SQUEEZE INTO THE TIME MACHINE', 'tm');
    await sc.event('use:tm');
    sc.guide(null); sc.sfx('u_portal');
    const t = w.ids.get('tm'); sc.flash([t.x, t.y + 40, t.z], '#9fe8ff', 4, 300, 1.2);
    await sc.say([['amber', 'Ow! That is my foot.'], ['magmara', 'Sorry. It is a bit hot in here. That might be me.'], ['inferno', 'Hold on tight. To the future!']]);
    sc.done();
  },
};
