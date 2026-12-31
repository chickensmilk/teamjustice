// Stage 14: THE DONUT UNIVERSE. Every planet is a donut, every moon a donut hole, and the stars are sprinkles.
// The Justice Titan lands on the biggest donut of all and walks part of the way round its ring (the hole in the middle is a
// huge round canyon) to THE GREAT SODA FOUNTAIN: the only thing here with enough fizz to throw it to the next universe.
//
// The place is laid out along the ring: `s` is how far you have walked round it (0 at the landing place, about 8560 at the
// fountain) and `off` how far you are from the middle of the ring (+ is outwards). P(s, off) → [x, z].
//   0..1700 the Pink Plains · 1700..3350 the Sprinkle Forest · 3420..4120 the Syrup River · 4250..6560 the Whipped Peaks
//   6560..7100 the palace town and the fudge moat · 7540 the arena of THE GLAZE KING · the palace wall · 8560 the fountain
import { gfx } from '../gfx.js';
import { C, SPR, makeParts } from './_donut_parts.js';

const TAU = Math.PI * 2, PI = Math.PI, R = 2400, W = 640;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
/** The angle round the ring of a place: 0 at the landing place, growing the way you walk. */
const th = (x, z) => { let a = Math.atan2(x, z); if (a < -0.75) a += TAU; return a; };
const sOf = (x, z) => th(x, z) * R;
const P = (s, off = 0) => { const a = s / R, r = R + off; return [r * Math.sin(a), r * Math.cos(a)]; };
const LAVA = [[5500, 5920], [6650, 6830]];           // bands of hot fudge right across the ring
const ARENA = { x: 0, z: -2400, r: 400 };
const FOUNT = P(8560, 0), WALLX = -560;
const KING_HP = 720;

/** How high the middle of the ring is, `s` along it: flat, then the slope, two cliffs, the top, and the slide down. */
function base(s) {
  if (s < 4400) return 0;
  if (s < 5000) return 240 * sm(4400, 5000, s);
  if (s < 5350) return 240 + 170 * sm(5000, 5010, s);
  if (s < 6000) return 410 + 170 * sm(5350, 5360, s);
  return 580 * (1 - sm(6000, 6560, s));
}
/** The ground: a ring of land with a hole in the middle; both edges curve away and down. */
function H(x, z) {
  const r = Math.hypot(x, z), a = th(x, z), s = a * R, off = r - R, ao = Math.abs(off), e = ao - W, aw = Math.min(ao, W);
  let y = base(s);
  if (e < 80) for (const L of LAVA) if (s > L[0] && s < L[1]) return y - 420 - (e > 0 ? e * e / 90 : 0);
  if (s > 4250 && s < 6560) { const m = sm(4250, 4450, s) * (1 - sm(6350, 6560, s)), side = Math.max(0, aw - 360); y += m * Math.min(430, side * 1.7) * (0.82 + 0.18 * Math.sin(s * 0.021)); }
  if (s > 9000 || s < -380) { const m = s > 0 ? sm(9000, 9450, s) : sm(-380, -800, s); y += m * (300 + 90 * Math.sin(a * 9) + 60 * Math.sin(off * 0.012)); }
  if (x > 0 && Math.abs(z) < 350) y -= 34 * sm(350, 300, Math.abs(z));
  if (s > -300 && s < 3300) y += 7 * Math.sin(x * 0.006) * Math.cos(z * 0.0071);
  if (e > 0) y -= e * e / 90;
  return Math.max(-1600, y);
}
const inRiver = (x, z) => x > 1650 && Math.abs(z) < 338;

/** THE GLAZE KING. He walks, pours glaze, throws giant sprinkles, belly-flops and rolls about as a donut. */
function kingBrain(f, w, dt, still) {
  const D = f.data, dn = w.dn;
  const set = (o) => w.cmd('foeSet', [f.id, o]);
  const mode = (m, t) => { D.mode = m; D.t = t; D.n = 0; D.u = 0; };
  if (D.done) { f.vx = f.vz = 0; return 'defeated'; }
  if (still) { if (!f.pinned) { f.vx = f.vz = 0; } return D.mode === 'stuck' || D.mode === 'dizzy' ? 'stun' : 'idle'; }
  const tp = w.nearestPlayer(f.x, f.z); if (!tp) return 'idle';
  const p = tp.p, ph = f.hp < f.maxHp * 0.34 ? 2 : f.hp < f.maxHp * 0.67 ? 1 : 0, dx = p.x - f.x, dz = p.z - f.z, dl = Math.hypot(dx, dz) || 1;
  const cx = ARENA.x - f.x, cz = ARENA.z - f.z, cd = Math.hypot(cx, cz);
  const turn = (ry, rate = 5) => { f.ry += angDiff(f.ry, ry) * Math.min(1, dt * rate); };
  D.ph = ph; D.t -= dt;
  switch (D.mode) {
    case 'pour': { // glaze that hardens into sticky patches, right where the players are going
      f.vx = f.vz = 0; turn(Math.atan2(dx, dz)); D.u += dt;
      if (D.u > 0.45 && D.n < 2 + ph) {
        D.u = 0; D.n++; const i = (D.slot = ((D.slot || 0) + 1) % dn.patches.length);
        let gx = p.x + p.vx * 0.7 + (w.rnd() - 0.5) * 160, gz = p.z + p.vz * 0.7 + (w.rnd() - 0.5) * 160; const gd = Math.hypot(gx - ARENA.x, gz - ARENA.z);
        if (gd > ARENA.r) { gx = ARENA.x + (gx - ARENA.x) / gd * ARENA.r; gz = ARENA.z + (gz - ARENA.z) / gd * ARENA.r; }
        w.cmd('custom', ['glaze', [i, gx, gz, 11]]); w.cmd('sfx', ['u_power_water']);
      }
      if (D.t <= 0) mode('walk', 2.2 - ph * 0.4);
      return 'rain';
    }
    case 'throw': { // fans of giant sprinkles
      f.vx = f.vz = 0; turn(Math.atan2(dx, dz), 7); D.u += dt;
      if (D.u > 0.6 && D.n < 2 + ph) {
        D.u = 0; D.n++; const a0 = Math.atan2(dx, dz), oy = f.y + f.h * 0.6;
        for (let i = -2; i <= 2; i++) { const a = a0 + i * 0.17, sp = 330, vy = (p.y + 50 - oy) / (dl / sp); w.cmd('foeShot', [f.x + Math.sin(a) * f.r, oy, f.z + Math.cos(a) * f.r, Math.sin(a) * sp, clamp(vy, -160, 60), Math.cos(a) * sp, 'shot_sprinkle', 20, SPR[(i + 2) % 6], 3, 2.6, 1]); }
        w.cmd('sfx', ['u_power_wind']);
      }
      if (D.t <= 0) mode('walk', 2 - ph * 0.4);
      return 'rain';
    }
    case 'jump': { // the belly-flop: his shadow shows where he will land
      const u = 1 - D.t / 1.3;
      if (u >= 1) {
        f.x = D.tx; f.z = D.tz; f.y = w.ground(f.x, f.z); f.vy = 0; set({ pinned: false, shield: false, harmless: true });
        w.cmd('custom', ['shadow', [0, 0, 0]]); w.cmd('ring', [f.x, f.y + 3, f.z, 270, '#ffe9a8']); w.cmd('shake', [9, 0.5]); w.cmd('sfx', ['u_stomp']);
        w.hurtPlayersNear(f.x, f.y, f.z, 250, 1);
        if (!D.saidCrown) { D.saidCrown = true; w.cmd('toast', ['HIS CROWN FELL OFF! NOW IS YOUR CHANCE!', 2.6]); }
        mode('stuck', 4.2 - ph * 0.5); return 'stun';
      }
      f.x = D.sx + (D.tx - D.sx) * u; f.z = D.sz + (D.tz - D.sz) * u; f.y = D.sy + Math.sin(u * PI) * 430; f.vx = f.vz = f.vy = 0;
      return 'attack';
    }
    case 'wind': { f.vx = f.vz = 0; turn(Math.atan2(dx, dz), 8); if (D.t <= 0) { D.dx = dx / dl; D.dz = dz / dl; set({ shield: true }); mode('roll', 2.8); } return 'attack'; }
    case 'roll': { // rolling about as a donut; if he rolls into his own glaze he sticks
      const sp = 300 + ph * 45;
      if (cd > ARENA.r - 20 && (D.dx * cx + D.dz * cz) < 0) { const a = Math.atan2(cx, cz) + (w.rnd() - 0.5) * 0.9; D.dx = Math.sin(a); D.dz = Math.cos(a); w.cmd('sfx', ['u_enemy_hit']); }
      f.vx = D.dx * sp; f.vz = D.dz * sp; f.ry = Math.atan2(D.dx, D.dz);
      for (const q of dn.patches) if (q.t > 0.5 && Math.hypot(q.x - f.x, q.z - f.z) < 95) {
        f.vx = f.vz = 0; set({ shield: false, harmless: true }); w.cmd('custom', ['glaze', [dn.patches.indexOf(q), q.x, q.z, 0]]);
        w.cmd('toast', ['HE IS STUCK IN HIS OWN GLAZE! GET HIM!', 2.6]); w.cmd('sfx', ['u_enemy_pop']); mode('stuck', 5 - ph * 0.5); return 'stun';
      }
      if (D.t <= 0) { f.vx = f.vz = 0; set({ shield: false, harmless: true }); mode('dizzy', 2.8); return 'stun'; }
      return 'roll';
    }
    case 'stuck': case 'dizzy': { f.vx = f.vz = 0; D.weak = true; if (D.t <= 0) { D.weak = false; set({ harmless: false }); mode('walk', 1.6); } return 'stun'; }
    default: { // walking after the players, staying in his arena
      let tx = dx / dl, tz = dz / dl; const sp = dl > 190 ? 90 + ph * 28 : 0;
      if (f.shield || f.pinned) set({ shield: false, pinned: false });
      if (cd > ARENA.r - 60) { tx = cx / cd; tz = cz / cd; }
      f.vx += (tx * sp - f.vx) * Math.min(1, dt * 5); f.vz += (tz * sp - f.vz) * Math.min(1, dt * 5); turn(Math.atan2(dx, dz));
      if (D.t <= 0) {
        const next = ['pour', 'throw', 'flop', 'pour', 'roll'][(D.i = (D.i || 0) + 1) % 5];
        if (next === 'pour') mode('pour', 1.9 + ph * 0.45);
        else if (next === 'throw') mode('throw', 2 + ph * 0.6);
        else if (next === 'roll') mode('wind', 0.8);
        else { // the flop
          let gx = p.x, gz = p.z; const gd = Math.hypot(gx - ARENA.x, gz - ARENA.z); if (gd > ARENA.r) { gx = ARENA.x + (gx - ARENA.x) / gd * ARENA.r; gz = ARENA.z + (gz - ARENA.z) / gd * ARENA.r; }
          D.sx = f.x; D.sy = f.y; D.sz = f.z; D.tx = gx; D.tz = gz; set({ pinned: true, shield: true }); w.cmd('custom', ['shadow', [1, gx, gz]]); w.cmd('sfx', ['u_jump']); mode('jump', 1.3);
        }
      }
      return sp > 0 ? 'walk' : 'idle';
    }
  }
}
/** A donut of the avalanche: it drops off the cliff and rolls down the slope until it is past the bottom. */
function avalancheBrain(f, w, dt, still) {
  const D = f.data, a = th(f.x, f.z);
  D.age = (D.age || 0) + dt;
  if (a * R < 4395 || D.age > 9 || (f.wall && D.age > 1.5)) { w.cmd('burst', [[f.x, f.y + 40, f.z], { n: 14, colors: ['#ffffff', C.pink, C.caramelL], speed: 160, life: 0.5, size: 12 }]); w.cmd('foeGone', [f.id]); return 'walk'; }
  if (still) { f.vx = f.vz = 0; return 'idle'; }
  f.vx = -Math.cos(a) * 250; f.vz = Math.sin(a) * 250; f.ry = Math.atan2(f.vx, f.vz);
  return 'walk';
}

export default {
  id: 'donut', name: 'THE DONUT UNIVERSE', sub: 'EVERY PLANET IS A DONUT', kind: 'walk', avatar: 'robot', music: 'uni_donut',
  look: {
    sky: ['#5fa8ff', '#ffd3ea', '#fff1e2'], fog: ['#ffe6f1', 2300, 9800], sun: { dir: [0.35, 0.72, 0.45], color: '#fff0d6', power: 2.8, disc: 1 },
    amb: { sky: '#ffe3f2', ground: '#e9b48c', power: 1.05 }, rim: { color: '#ff9ad0', power: 0.9 }, stars: 0, shadow: 1000,
  },
  cmds: {
    /** A patch of glaze appears (or, with life 0, goes). */
    glaze(w, i, x, z, life) { const q = w.dn.patches[i]; if (!q) return; q.x = x; q.z = z; q.t = life; q.g.position.set(x, w.ground(x, z) + 1.6, z); q.g.visible = life > 0; q.g.scale.set(0.1, 1, 0.1); },
    /** The shadow that shows where the king will land. */
    shadow(w, on, x, z) { const g = w.dn.shadow; g.visible = !!on; if (on) g.position.set(x, w.ground(x, z) + 2.4, z); },
    fizz(w) { w.dn.fizz = true; },
  },
  onRespawn(w) { const f = w.ids.get('king'); if (f && !f.dead && !f.asleep && !f.data.done) { f.x = -160; f.z = ARENA.z; f.y = w.ground(f.x, f.z); f.vx = f.vz = f.vy = 0; f.pinned = false; f.shield = false; f.harmless = false; f.data.weak = false; f.data.mode = 'walk'; f.data.t = 3; w.dn.shadow.visible = false; } },

  build(b) {
    const k = b.k, THREE = b.THREE, rnd = b.rnd, parts = makeParts(k);
    const dn = b.dn = { patches: [], shadow: null, fizz: false, jam: [], bt: 0 };
    const tint = (x, z, y, slope) => {
      const r = Math.hypot(x, z), a = th(x, z), s0 = a * R, off = r - R, e = Math.abs(off) - W, s = s0 + 50 * Math.sin(off * 0.017);
      const drip = 34 + 34 * Math.sin(a * 46) + 22 * Math.sin(a * 113 + 1);
      if (e > drip) return k.mix(C.dough, C.doughD, clamp((e - drip) / 380, 0, 1));
      for (const L of LAVA) if (s0 > L[0] - 30 && s0 < L[1] + 30) return C.chocD;
      const n = 0.5 + 0.5 * Math.sin(x * 0.011) * Math.sin(z * 0.013);
      if (s < -380 || s > 9000) return k.mix(k.mix(C.mint, C.lemon, 0.5 + 0.5 * Math.sin(a * 3)), C.white, n * 0.3);
      if (s < 1700) return k.mix(C.pink, C.pinkL, n);
      if (s < 3300) return k.mix(C.choc, C.chocL, n);
      if (s < 4250) return x > 0 && Math.abs(z) < 345 ? '#a85c0c' : k.mix(C.caramel, C.caramelL, n);
      if (s < 6560) return slope > 0.3 ? C.creamS : y > 500 ? k.mix(C.cream, C.mint, 0.25 + n * 0.5) : k.mix(C.cream, '#ffe6f2', n);
      const d = Math.hypot(x - ARENA.x, z - ARENA.z);
      if (d < 470) return (Math.floor(d / 80) + Math.floor((Math.atan2(x - ARENA.x, z - ARENA.z) + PI) / (TAU / 12))) % 2 ? C.pinkL : C.sugar;
      return k.mix(C.caramel, C.caramelL, n);
    };
    b.terrain({ size: [7600, 7600], seg: 180, h: H, color: tint, rough: 0.48 });
    b.killY = -260; b.bounds = [-3750, -3750, 3750, 3750];
    b.spawn = [0, H(0, R), R]; b.spawnYaw = PI / 2;

    const put = (obj, s, off, o = {}) => { const [x, z] = P(s, off); b.prop(obj, { at: [x, (o.y ?? H(x, z)) + (o.dy || 0), z], ry: o.ry ?? rnd() * TAU, s: o.s, solid: o.solid }); return [x, z]; };
    const face = (s) => s / R + PI / 2;
    const gl = (s0, o0, s1, o1, n, dy) => { for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1), [x, z] = P(s0 + (s1 - s0) * t, o0 + (o1 - o0) * t); if (dy === undefined) b.gem(x, z); else b.gem(x, H(x, z) + dy, z); } };
    const heart = (s, off, dy = 50) => { const [x, z] = P(s, off); b.heart(x, b.ground(x, z) + dy, z); };
    const check = (s, off = 0) => { const [x, z] = P(s, off); b.checkpoint(x, z, { yaw: face(s), ry: face(s) }); };
    const foe = (kind, s, off, o = {}) => { const [x, z] = P(s, off); return b.foe(kind, x, z, o); };
    /** A flat sheet lying across the ring from s0 to s1 (the top of the hot fudge). */
    const sector = (s0, s1, o0, o1, y, color, o) => {
      const n = 10, pos = [], idx = [];
      for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; for (const off of [o0, o1]) { const [x, z] = P(s, off); pos.push(x, y, z); } }
      for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, k.mat(color, { side: 2, ...o })); m.receiveShadow = true; return m;
    };

    // ------------------------------------------------------------ the sky: sprinkle stars, donut planets, donut-hole moons
    b.far(parts.sprinkleSky(rnd, 15000, 150), { at: [0, 0, 0] });
    [[9000, 4300, 6000, 1500, C.choc, 1.0, 0.3], [-10000, 5200, 3000, 1100, C.mintD, 0.8, -0.4], [3000, 6500, -11000, 1800, C.pink, 1.1, 0.2],
      [-6500, 3600, -9000, 900, C.lemon, 0.9, 0.5], [11500, 3200, -5000, 1200, C.berry, 1.2, -0.3], [-2500, 8200, 9500, 1000, C.sugar, 0.7, 0.2]]
      .forEach(([x, y, z, Rp, ice, rx, rz], i) => { b.far(parts.donutPlanet(Rp, ice, i), { at: [x, y, z], rot: [rx, i, rz] }); b.far(parts.donutHole(Rp * 0.2, i % 2 ? C.choc : C.dough), { at: [x + Rp * 1.9, y + Rp * 0.5, z - Rp * 0.6] }); });

    // ------------------------------------------------------------ the hole of the donut: jam far below, and a donut-hole moon floating in it
    b.add(k.cyl(1750, 1750, 6, C.jam, { seg: 48, rough: 0.12, glow: 0.3 }), { at: [0, -720, 0] });
    const moon = b.add(parts.donutHole(300), { at: [0, 140, 0] });
    b.tick((t) => { moon.position.y = 140 + Math.sin(t * 0.5) * 40; moon.rotation.y = t * 0.1; });

    // ------------------------------------------------------------ the walls behind the landing place and behind the fountain
    b.solid(null, { at: [-430, -700, R], size: [80, 3200, 2400] });
    for (let off = -900; off <= 900; off += 225) { const [x, z] = P(9010, off); b.solid(null, { at: [x, -900, z], size: [1, 3400, 1], r: 165 }); }
    for (let i = 0; i < 9; i++) { put(parts.creamPeak(i), -520 - (i % 3) * 110, -560 + i * 140, { s: 3.2 + (i % 4) * 0.7, dy: -20 }); put(parts.creamPeak(i + 1), 9150 + (i % 3) * 120, -560 + i * 140, { s: 3.4 + (i % 4) * 0.7, dy: -20 }); }

    // ============================================================ 1. THE PINK PLAINS (s 0..1700)
    { const [x, z] = P(230, 190); b.sign('WELCOME TO THE DONUT UNIVERSE. PLEASE DO NOT EAT THE GROUND.', { at: [x, H(x, z), z], ry: face(230) + PI }); }
    for (let i = 0; i < 12; i++) put(parts.lollipop(i), 180 + i * 290, i % 2 ? 170 : -170, { s: 1.5 });
    [[320, -380, 1.5], [620, 420, 2.1], [900, -460, 1.2], [1180, -330, 1.7], [1420, 470, 2.3], [1560, -480, 1.4], [760, 250, 1], [60, -330, 1.9], [-150, 380, 2.4], [-200, -150, 1.6]]
      .forEach(([s, off, sc], i) => put(parts.cupcake(i), s, off, { s: sc, solid: 26 * sc }));
    for (let i = 0; i < 16; i++) put(parts.gumdrop(i), 100 + rnd() * 1500, (rnd() < 0.5 ? -1 : 1) * (230 + rnd() * 380), { s: 0.5 + rnd() * 0.5 });
    [[1260, 400], [1330, 520], [1400, 380], [1180, 520]].forEach(([s, off], i) => put(parts.waffleHouse(i), s, off, { s: 0.85, ry: face(s) + PI / 2 + PI, solid: [44, 60, 44] }));
    put(parts.candyCane(), 1220, 300, { s: 1.1, solid: 8 }); put(parts.candyCane(), 430, -260, { s: 1.2, solid: 8 });
    // pools of jam: sticky
    [[640, -150, 120], [1080, 190, 130], [1500, -40, 110]].forEach(([s, off, r]) => { const [x, z] = P(s, off), y = H(x, z); dn.jam.push([x, z, r]); b.prop(k.grp({}, k.cyl(r, r, 5, C.jam, { seg: 22, rough: 0.1, glow: 0.15 }), k.torus(r, 5, C.pinkD, { rot: [PI / 2, 0, 0], at: [0, 2, 0] })), { at: [x, y + 4, z] }); });
    gl(160, 0, 560, 0, 6); gl(700, 40, 1000, 60, 5); gl(1150, 0, 1420, -180, 5); gl(1560, -150, 1680, -60, 3);
    foe('jellyblob', 560, 120, { id: 'jb0', hp: 8 }); foe('jellyblob', 900, -120, { id: 'jb1', hp: 8 }); foe('donutroll', 1250, 60, { hp: 8 }); foe('donutroll', 1500, 240, { hp: 8 }); foe('jellyblob', 1600, -220, { id: 'jb2', hp: 8 });

    // ============================================================ 2. THE SPRINKLE FOREST (s 1700..3350) and THE SYRUP RIVER
    const path = (s) => 170 * Math.sin((s - 1750) / 250);
    check(1740, path(1740));
    for (let i = 0; i < 96; i++) { const s = 1780 + rnd() * 1540, off = -610 + rnd() * 1220; if (Math.abs(off - path(s)) < 120) continue; put(i % 9 === 8 ? parts.sprinkleLog(i) : parts.sprinkle(i), s, off, { s: 0.85 + rnd() * 0.75, solid: i % 9 === 8 ? undefined : 7 }); }
    for (let i = 0; i < 6; i++) put(parts.cupcake(i + 2), 1850 + i * 260, (i % 2 ? 1 : -1) * (430 + rnd() * 150), { s: 1.2 + rnd(), solid: 30 });
    for (let i = 0; i < 6; i++) { const s = 1900 + i * 270; put(parts.lollipop(i + 3), s, path(s) + (i % 2 ? 130 : -130), { s: 1.5 }); }
    put(parts.candyCane(), 2500, path(2500) - 150, { s: 1.3, solid: 9 }); put(parts.candyCane(), 3120, path(3120) + 160, { s: 1.3, solid: 9 });
    for (let s = 1850; s <= 3260; s += 118) { const [x, z] = P(s, path(s)); b.gem(x, z); }
    foe('sprinkler', 2080, path(2080) + 210, { hp: 12 }); foe('donutroll', 2300, path(2300), { hp: 8 }); foe('jellyblob', 2520, path(2520) + 60, { id: 'jb3', hp: 8 });
    foe('sprinkler', 2760, path(2760) - 220, { hp: 12 }); foe('donutroll', 2950, path(2950) + 40, { hp: 8 }); foe('donutroll', 3080, path(3080) - 90, { hp: 8 });
    heart(2640, path(2640) + 150);
    check(3320, 0); heart(3360, 120);
    // the river (it crosses the ring where x is about 2400 and z runs from 350 to -350)
    b.add(k.box(1300, 3, 700, C.syrup, { rough: 0.08, opacity: 0.84, glow: 0.18 }), { at: [2400, -9, 0] });
    b.add(k.box(8, 800, 664, C.syrup, { rough: 0.1, opacity: 0.84, glow: 0.18 }), { at: [1752, -408, 0] });
    b.add(k.box(8, 800, 664, C.syrup, { rough: 0.1, opacity: 0.84, glow: 0.18 }), { at: [3048, -408, 0] });
    [[2130, 4.2], [2400, 5], [2670, 5.8]].forEach(([x, secs], i) => b.platform({ id: 'raft' + i, at: [x, -8, 262], to: [x, -8, -262], size: [138, 10, 138], secs, wait: 1.3, moving: false, obj: parts.cookie() }));
    // the hard caramel that holds the rafts
    b.add(k.grp({}, ...[2130, 2400, 2670].map((x) => k.cyl(96, 104, 16, C.caramel, { at: [x, -4, 268], rough: 0.2, seg: 18 }))), { name: 'caramel' });
    b.target('raftT', { at: [2400, 0, 430], r: 150, needs: 'stomp' });
    for (const x of [2130, 2400, 2670]) b.gemLine([x, 56, 200], [x, 56, -200], 4);
    for (let i = 0; i < 8; i++) { const x = 1820 + i * 170, zz = i % 2 ? 400 : -400; b.prop(parts.lollipop(i), { at: [x, H(x, zz), zz], s: 1.5 }); }
    b.foe('sprinkler', 2250, -520, { hp: 12 }); b.foe('sprinkler', 2580, -540, { hp: 12 }); b.foe('jellyblob', 2420, -640, { id: 'jb4', hp: 8 });
    for (let i = 0; i < 5; i++) { const x = 1900 + i * 240, zz = -600 - (i % 2) * 120; b.prop(parts.waffleHouse(i), { at: [x, H(x, zz), zz], s: 0.9, ry: 0, solid: [46, 62, 46] }); }

    // ============================================================ 3. THE WHIPPED PEAKS (s 4250..6560)
    check(4230, 0); heart(4290, -130);
    // the pass: two peaks and a giant jawbreaker between them
    for (const sd of [-1, 1]) { const [x, z] = P(4350, sd * 400); b.prop(parts.creamPeak(sd + 1), { at: [x, H(x, z) - 30, z], s: 7.4 }); b.solid(null, { at: [x, -100, z], size: [1, 1200, 1], r: 250 }); }
    { const [x, z] = P(4350, 0); b.solid(parts.jawbreaker(), { at: [x, H(x, z), z], size: [1, 240, 1], r: 120, id: 'jaw', name: 'jaw' }); b.target('jawT', { at: [x, H(x, z) + 120, z], r: 125, needs: 'missile' }); }
    for (let i = 0; i < 22; i++) { const s = 4480 + i * 92, sd = i % 2 ? 1 : -1; put(parts.creamPeak(i), s, sd * (470 + rnd() * 140), { s: 2.2 + rnd() * 2.4, dy: -14 }); }
    gl(4470, 0, 4900, 0, 7);
    // marshmallows: the springy ones throw you up the cliffs
    const mallow = (s, off, sc = 1, c = C.white) => { const [x, z] = P(s, off); b.prop(parts.marshmallow(c), { at: [x, H(x, z), z], s: sc }); };
    const spring = (s, off, n = 3) => {
      const [x, z] = P(s, off), y = H(x, z); mallow(s, off, [1.06, 0.7, 1.06], C.pinkL);
      const bo = b.bounce(x, z, { y }), g = bo.top.parent; g.children.forEach((c) => { if (c !== bo.top) c.visible = false; }); bo.top.material = k.mat(C.cream, { rough: 0.8 }); bo.top.scale.set(1.12, 1, 1.12);
      for (let i = 0; i < n; i++) b.gem(x, y + 120 + i * 90, z);
    };
    spring(4935, -210); spring(4935, 0); spring(4935, 210);
    for (let i = 0; i < 14; i++) mallow(5050 + rnd() * 250, -330 + rnd() * 660, 0.7 + rnd() * 0.7, i % 3 ? C.white : C.pinkL);
    spring(5150, 120, 2); spring(5285, -200); spring(5285, 0); spring(5285, 200);
    gl(5040, -40, 5230, -60, 5);
    foe('jellyblob', 5120, -160, { id: 'jb5', hp: 8 }); foe('jellyblob', 5200, 230, { id: 'jb6', hp: 8 });
    check(5420, 0); heart(5450, 140);
    // the hot fudge and the gumdrop stepping stones
    b.add(sector(LAVA[0][0] - 8, LAVA[0][1] + 8, -W - 120, W + 120, 550, '#5a240c', { rough: 0.16, glow: 0.2, glowColor: C.fudgeHot }));
    [-170, 0, 170].forEach((off, j) => [5560, 5690, 5820].forEach((s, i) => {
      const [x, z] = P(s + (j - 1) * 22, off); b.prop(parts.stone(i + j * 2), { at: [x, 580, z] }); b.solid(null, { at: [x, 470, z], size: [1, 110, 1], r: 44 }); if (j === 1 || i === 1) b.gem(x, 634, z);
    }));
    { const [x, z] = P(5710, 0); b.lamp(C.fudgeHot, 1.4, 520, [x, 600, z]); }
    foe('sprinkler', 5975, 230, { hp: 12 }); foe('jellyblob', 5980, -200, { id: 'jb7', hp: 8 });
    gl(6060, 0, 6500, 0, 8);
    for (let i = 0; i < 5; i++) put(parts.candyCane(), 6080 + i * 100, i % 2 ? 300 : -300, { s: 1.2, solid: 9 });

    // ============================================================ 4. THE SUGAR PALACE (s 6560...)
    check(6540, 0);
    for (let i = 0; i < 9; i++) { const s = 6530 + (i % 3) * 30 + Math.floor(i / 3) * 28, off = (i % 2 ? 1 : -1) * (300 + (i * 67) % 260); put(parts.waffleHouse(i), s, off, { s: 0.9 + (i % 3) * 0.12, ry: face(s) + (off > 0 ? PI : 0), solid: [46, 62, 46] }); }
    for (let i = 0; i < 6; i++) { const s = 6880 + i * 34; put(parts.waffleHouse(i + 2), s, (i % 2 ? 1 : -1) * (380 + (i * 53) % 200), { s: 1, ry: face(s) + (i % 2 ? PI : 0), solid: [50, 66, 50] }); }
    for (let i = 0; i < 4; i++) put(parts.candyCane(), 6590 + (i >> 1) * 300, i % 2 ? 215 : -215, { s: 1.5, solid: 11 });
    foe('donutroll', 6580, -130, { hp: 8 }); foe('donutroll', 6590, 150, { hp: 8 }); foe('sprinkler', 6885, 330, { hp: 12, def: { sight: 430 } }); foe('sprinkler', 6890, -330, { hp: 12, def: { sight: 430 } });
    // the fudge moat, the giant cookie across it, and the giant chocolate that sits on the cookie
    b.add(sector(LAVA[1][0] - 8, LAVA[1][1] + 8, -W - 120, W + 120, -30, '#5a240c', { rough: 0.16, glow: 0.2, glowColor: C.fudgeHot }));
    { const [x, z] = P(6740, 0); b.prop(parts.cookie(), { at: [x, -27, z], s: [2, 2.7, 2] }); b.solid(null, { at: [x, -30, z], size: [1, 30, 1], r: 150 });
      b.solid(parts.bonbon(), { at: [x, 0, z], size: [1, 225, 1], r: 131, id: 'choc', name: 'choc' }); b.target('chocT', { at: [x, 110, z], r: 135, needs: 'firebird' }); b.lamp(C.fudgeHot, 1.2, 480, [x + 200, 30, z + 60]); }
    check(6990, 0); heart(7010, -120); gl(6880, 0, 7060, 0, 4); b.heart(ARENA.x + 60, 50, ARENA.z + 340); b.heart(ARENA.x + 60, 50, ARENA.z - 340);
    // the arena
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.3, x = ARENA.x + Math.sin(a) * 480, z = ARENA.z + Math.cos(a) * 480; b.prop(i % 2 ? parts.candyCane() : parts.lollipop(i), { at: [x, 0, z], s: i % 2 ? 1.6 : 2.4, ry: a, solid: 10 }); if (i % 2 === 0) b.lamp(SPR[i % 6], 0.9, 300, [x, 130, z]); }
    b.foe('glazeking', -170, ARENA.z, { id: 'king', hp: KING_HP, ry: PI / 2, asleep: true, brain: kingBrain, data: { mode: 'walk', t: 2.5 }, def: { gems: 0, attack: 'touch', stomp: false, boss: true } });
    for (let i = 0; i < 6; i++) { const g = b.add(k.grp({}, k.cyl(105, 105, 3, '#c9a4ff', { seg: 20, rough: 0.06, glow: 0.3 }), k.torus(100, 5, '#8a4fd8', { rot: [PI / 2, 0, 0], at: [0, 1.5, 0], rough: 0.1 })), { at: [0, -50, ARENA.z] }); g.visible = false; dn.patches.push({ x: 0, z: 0, t: 0, g }); }
    dn.shadow = b.add(k.grp({}, k.cyl(250, 250, 1, '#5a1238', { seg: 28, opacity: 0.5 }), k.torus(250, 7, C.red, { rot: [PI / 2, 0, 0], glow: 1.6 })), { at: [0, -50, ARENA.z] }); dn.shadow.visible = false;
    // the palace: a wall of sugar cubes right across the ring, two towers and the gate
    b.box(130, 660, 920, C.sugar, { at: [WALLX, -220, -1820], r: 10, rough: 0.5 }); b.box(130, 660, 920, C.sugar, { at: [WALLX, -220, -2980], r: 10, rough: 0.5 });
    b.box(130, 150, 250, C.sugar, { at: [WALLX, 290, ARENA.z], r: 8, rough: 0.5 });
    b.box(50, 292, 244, C.pink, { at: [WALLX, 0, ARENA.z], id: 'gate', r: 6, rough: 0.15, glow: 0.35 });
    for (const sd of [-1, 1]) { const z = ARENA.z + sd * 215; b.prop(parts.tower(), { at: [WALLX, 0, z] }); b.solid(null, { at: [WALLX, -100, z], size: [1, 900, 1], r: 84 }); }
    b.prop(parts.crown(), { at: [WALLX + 70, 330, ARENA.z], s: 1.5, ry: PI / 2 });
    for (let i = 0; i < 12; i++) { const z = -1420 - i * 175; if (Math.abs(z - ARENA.z) > 300) b.prop(parts.gumdrop(i), { at: [WALLX, 440, z], s: 1.3 }); }
    const dz = b.add(parts.dozen(), { at: [-330, 1, ARENA.z], name: 'dozen' }); dz.visible = false;
    // behind the palace: THE GREAT SODA FOUNTAIN
    b.prop(parts.fountain(), { at: [FOUNT[0], 0, FOUNT[1]] }); b.solid(null, { at: [FOUNT[0], 0, FOUNT[1]], size: [1, 26, 1], r: 170 });
    const fz = b.add(parts.fizz(), { at: [FOUNT[0], 30, FOUNT[1]], name: 'fizz' }); fz.visible = false;
    b.lamp(C.soda, 1.3, 600, [FOUNT[0], 160, FOUNT[1]]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, x = FOUNT[0] + Math.sin(a) * 330, z = FOUNT[1] + Math.cos(a) * 330; b.prop(parts.lollipop(i), { at: [x, H(x, z), z], s: 2, ry: a }); }
    for (let i = 0; i < 5; i++) { const t = (i + 1) / 6; b.gem(WALLX - 60 + (FOUNT[0] - WALLX) * t, ARENA.z + (FOUNT[1] - ARENA.z) * t); }
    for (let i = 0; i < 7; i++) put(parts.cupcake(i), 8200 + rnd() * 700, (rnd() < 0.5 ? -1 : 1) * (330 + rnd() * 260), { s: 1.3 + rnd() * 1.2, solid: 30 });

    // ------------------------------------------------------------ every frame, on every device: sticky things, hot fudge, glaze, fizz
    b.tick((t, dt) => {
      for (const q of dn.patches) if (q.t > 0) { q.t -= dt; const sc = Math.min(1, q.g.scale.x + dt * 2.2); q.g.scale.set(sc, 1, sc); if (q.t <= 0) q.g.visible = false; }
      for (const p of b.players) {
        if (p.gunner) continue;
        let sk = 1;
        if (inRiver(p.x, p.z) && p.y < -6) sk = 0.45;
        else if (p.onFloor) {
          for (const j of dn.jam) if (Math.hypot(p.x - j[0], p.z - j[1]) < j[2]) sk = 0.5;
          for (const q of dn.patches) if (q.t > 0 && Math.hypot(p.x - q.x, p.z - q.z) < 108) sk = 0.5;
        }
        p.speedK = sk;
        const s = sOf(p.x, p.z);
        for (const L of LAVA) if (s > L[0] && s < L[1] && p.y < base(s) - 52 && Math.abs(Math.hypot(p.x, p.z) - R) < W + 80) b.fellOff(p);
      }
      if (dn.fizz && (dn.bt -= dt) <= 0) { dn.bt = 0.07; gfx.burst({ x: FOUNT[0] + (Math.random() - 0.5) * 120, y: 60 + Math.random() * 500, z: FOUNT[1] + (Math.random() - 0.5) * 120 }, { n: 2, colors: ['#ffffff', C.soda, C.pinkL], speed: 90, life: 0.9, size: 13, up: 160 }); }
    });
  },

  async script(sc) {
    const w = sc.w, dn = w.dn;
    const prog = () => { let m = -1e9; for (const p of w.players) if (!p.gunner) m = Math.max(m, sOf(p.x, p.z)); for (const r of w.remotes.values()) if (!r.gunner) m = Math.max(m, sOf(r.x, r.z)); return m; };
    const near = (x, z, r) => { for (const p of w.players) if (!p.gunner && Math.hypot(p.x - x, p.z - z) < r) return true; for (const q of w.remotes.values()) if (!q.gunner && Math.hypot(q.x - x, q.z - z) < r) return true; return false; };
    const past = (s) => sc.until(() => prog() > s);
    const at = (s, off = 0, y = 0) => { const [x, z] = P(s, off); return [x, y, z]; };
    const hit = (id) => (w.ids.get(id).done ? Promise.resolve() : sc.event('hit:' + id)); // it also counts if it was hit before anybody asked
    const bg = (fn) => fn().catch(() => {});

    // jelly blobs split in two when they pop
    for (let i = 0; i < 8; i++) sc.on('dead:jb' + i, (f) => { if (!f) return; for (const sd of [-1, 1]) sc.foe('jellyblob', f.x + sd * 34, f.z + sd * 20, { s: 0.6, hp: 3, def: { gems: 0 } }); });
    // the avalanche: while somebody is on the slope, donuts drop off the cliff above and roll down
    bg(async () => {
      for (;;) {
        await sc.wait(1.5);
        let on = false; for (const p of w.players) { const s = sOf(p.x, p.z); if (!p.gunner && s > 4400 && s < 5002 && p.y < 330) on = true; } for (const r of w.remotes.values()) { const s = sOf(r.x, r.z); if (!r.gunner && s > 4400 && s < 5002) on = true; }
        if (!on || w.foes.filter((f) => !f.dead && f.group === 'ava').length >= 5) continue;
        const [x, z] = P(5034, -300 + w.rnd() * 600);
        sc.foe('donutroll', x, z, { group: 'ava', hp: 6, y: 412, brain: avalancheBrain, def: { gems: 0 } });
      }
    });
    sc.on('blocked:king', () => sc.toast('HE IS TOO SLIPPERY NOW! DODGE, AND WAIT UNTIL HE IS STUCK!', 2.4));

    // ---------------------------------------------------------- 1. the landing
    await sc.wait(1.2);
    await sc.say([
      ['electro', 'My scanner says every planet here is a DONUT. Every moon is a donut hole.'],
      ['boulder', 'This is the best universe. I am never leaving.'],
      ['electro', 'Only one thing here has enough fizz to throw the Titan to the next universe...'],
      ['electro', 'THE GREAT SODA FOUNTAIN. It is on the far side of this donut.'],
      ['gust', 'So we walk around the donut. Nobody eat the floor.'],
      ['boulder', 'No promises.'],
    ]);
    sc.guide('WALK AROUND THE DONUT. BLAST THE BAD GUYS!', at(1780));
    await past(520);
    sc.toast('RED JAM IS STICKY: IT SLOWS THE TITAN DOWN', 3);
    await past(1150);
    sc.toast('SWAP CHANGES THE TITAN\'S WEAPON', 3);
    await past(1700);

    // ---------------------------------------------------------- 2. the forest and the river
    sc.banner('THE SPRINKLE FOREST', 'FOLLOW THE GEMS');
    await sc.say([['plant', 'Trees made of sprinkles! I have never grown one of THOSE.'], ['boulder', 'I licked one. It is real.']]);
    sc.guide('FOLLOW THE GEMS THROUGH THE SPRINKLE FOREST', at(3330));
    await past(3270);
    await sc.say([['water', 'THE SYRUP RIVER. It is sticky. Very, very sticky.'], ['inferno', 'Look, cookie rafts! But they are stuck in hard caramel.'], ['electro', 'One good STOMP will shake them loose.']]);
    sc.guide('SWAP TO MEGA STOMP AND STOMP BY THE RAFTS', [2400, 0, 380]);
    const loose = await Promise.race([hit('raftT').then(() => true), past(4140).then(() => false)]);
    if (loose) {
      sc.remove('caramel'); sc.shake(6, 0.5); sc.sfx('u_explode'); sc.burst([2400, 20, 300], { n: 40, colors: [C.caramel, C.caramelL, '#ffffff'], speed: 220, life: 0.8, size: 12, up: 120 });
      for (let i = 0; i < 3; i++) sc.plat('raft' + i, true);
      sc.toast('THE COOKIE RAFTS ARE LOOSE!', 2.4);
      sc.guide('RIDE A COOKIE RAFT ACROSS THE SYRUP', [2400, 0, -420]);
      await past(4140);
    }

    // ---------------------------------------------------------- 3. the peaks
    sc.banner('THE WHIPPED PEAKS', 'CLIMB TO THE TOP');
    if (prog() < 4380) {
      await sc.say([['icy', 'Mountains of whipped cream. And a giant jawbreaker in the way.'], ['shine', 'Blasters only tickle it. That needs a MISSILE.']]);
      sc.guide('SWAP TO SHIP MISSILES AND CRACK THE JAWBREAKER', 'jawT');
      const cracked = await Promise.race([hit('jawT').then(() => true), past(4460).then(() => false)]);
      if (cracked) { const j = at(4350, 0, 120); sc.remove('jaw'); sc.sfx('u_explode'); sc.shake(8, 0.5); sc.burst(j, { n: 70, colors: SPR, speed: 320, life: 1, size: 14, grav: 300 }); sc.flash(j, '#ffffff', 2, 500, 0.4); sc.toast('CRACK! THE JAWBREAKER IS IN BITS!', 2.4); }
    }
    sc.guide('CLIMB THE SLOPE. DODGE OR BLAST THE ROLLING DONUTS!', at(4930, 0, 240));
    await past(4860);
    sc.guide('JUMP ON A PINK MARSHMALLOW: IT BOUNCES YOU UP THE CLIFF', at(4935, 0, 240));
    await past(5015);
    sc.guide('BOUNCE UP THE NEXT CLIFF ON THE MARSHMALLOWS', at(5285, 0, 410));
    await past(5365);
    await sc.say([['inferno', 'Hot fudge! Do not fall in. It is far too hot, even for me.'], ['polly', 'Hop across on the gumdrops!']]);
    sc.guide('HOP ACROSS THE GUMDROPS. DO NOT FALL IN THE HOT FUDGE!', at(5960, 0, 580));
    await past(5930);
    sc.guide('SLIDE DOWN TO THE SUGAR PALACE', at(6540));
    await past(6500);

    // ---------------------------------------------------------- 4. the palace
    sc.banner('THE SUGAR PALACE', 'HOME OF THE GLAZE KING');
    if (prog() < 6700) {
      await sc.say([['gust', 'A giant chocolate is sitting on the only bridge.'], ['inferno', 'Leave it to the FIREBIRD. Chocolate melts!']]);
      sc.guide('SWAP TO THE FIREBIRD AND MELT THE GIANT CHOCOLATE', 'chocT');
      const melted = await Promise.race([hit('chocT').then(() => true), past(6860).then(() => false)]);
      if (melted) { const c = at(6740); sc.sfx('u_power_fire'); sc.flash([c[0], 120, c[2]], C.fudgeHot, 2.4, 600, 0.6); sc.toast('THE CHOCOLATE MELTS AWAY!', 2.4); await sc.move('choc', [c[0], -260, c[2]], 1.6); sc.remove('choc'); }
    }
    sc.guide('CROSS THE GIANT COOKIE TO THE PALACE', [330, 0, ARENA.z]);
    await sc.until(() => prog() > 7150 || near(ARENA.x, ARENA.z, 470));

    // ---------------------------------------------------------- THE GLAZE KING
    const king = w.ids.get('king');
    for (const f of w.foes) if (!f.dead && !f.boss && Math.hypot(f.x - ARENA.x, f.z - ARENA.z) < 1000) w.cmd('foeGone', [f.id]); // nobody else joins this fight
    sc.guide(null); sc.freeze(true); sc.tele(330, 0, ARENA.z, -PI / 2);
    await sc.cam({ pos: [230, 170, ARENA.z + 240], look: [-170, 120, ARENA.z], secs: 1.4, hold: 0.3 });
    await sc.say([
      ['glazeking', 'HALT! I am THE GLAZE KING! Ruler of everything round!', 'THE GLAZE KING'],
      ['glazeking', 'Nobody passes until somebody tries my NEW FLAVOUR.', 'THE GLAZE KING'],
      ['boulder', 'Yes please! What flavour is it?'],
      ['glazeking', 'Pickle and toothpaste.', 'THE GLAZE KING'],
      ['boulder', '...Blasters. Use the blasters.'],
    ]);
    sc.camBack(); sc.freeze(false); sc.music('uni_boss'); sc.boss('king', 'THE GLAZE KING');
    w.cmd('foeSet', ['king', { asleep: false }]);
    king.onHit = (f, dmg, o) => {
      if (f.data.weak && !o.wave) f.hp -= dmg;
      if (f.hp <= 0) { f.hp = 1; f.data.done = true; f.data.weak = false; w.cmd('foeSet', ['king', { shield: true, harmless: true, pinned: false }]); w.cmd('custom', ['shadow', [0, 0, 0]]); }
    };
    sc.guide('DODGE THE GLAZE KING. BLAST HIM WHEN HE IS STUCK!', 'king');
    bg(async () => {
      await sc.until(() => king.hp < KING_HP * 0.67 || king.data.done); if (king.data.done) return;
      sc.toast('"NOBODY EVER TRIES MY NEW FLAVOUR!"', 2.6);
      await sc.until(() => king.hp < KING_HP * 0.34 || king.data.done); if (king.data.done) return;
      sc.toast('"IT HAS REAL PICKLES IN IT! REAL ONES!"', 2.6);
    });
    await sc.until(() => king.data.done);
    for (let i = 0; i < 6; i++) sc.custom('glaze', i, 0, 0, 0);
    king.y = w.ground(king.x, king.z); king.vy = 0;
    sc.boss(null); sc.music('uni_donut'); sc.guide(null); sc.sfx('u_boss_down'); sc.shake(6, 0.6);
    await sc.wait(0.8);
    await sc.say([
      ['glazeking', 'ENOUGH! Stop! My glaze is all cracked!', 'THE GLAZE KING'],
      ['glazeking', 'I only wanted somebody to try my new flavour...', 'THE GLAZE KING'],
      ['boulder', 'I will try it. I am very brave.'],
      ['boulder', '...It is TERRIBLE. I love it. More, please.'],
      ['glazeking', 'You LIKE it?! FINE! TAKE A DOZEN. FOR THE ROAD.', 'THE GLAZE KING'],
      ['glazeking', 'The Great Soda Fountain is behind my palace. I will open the gate.', 'THE GLAZE KING'],
    ]);
    sc.show('dozen', true); sc.sfx('u_heart');
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; w.cmd('gemAt', [-330 + Math.cos(a) * 150, 46, ARENA.z + Math.sin(a) * 150]); }
    sc.sfx('u_door'); sc.move('gate', [WALLX, -300, ARENA.z], 1.8);
    sc.show('fizz', true); sc.custom('fizz'); sc.flash([FOUNT[0], 200, FOUNT[1]], C.soda, 2.5, 900, 1);
    sc.guide('GO THROUGH THE GATE AND STEP INTO THE GREAT SODA FOUNTAIN', [FOUNT[0], 30, FOUNT[1]]);
    await sc.until(() => near(FOUNT[0], FOUNT[1], 215));
    sc.guide(null);
    await sc.say([['gust', 'Everybody hold on to your donuts!'], ['boulder', 'I already ate mine.']]);
    sc.sfx('u_portal');
    sc.launch(['#7fe6ff', '#ffb6d9', '#ffffff']); await sc.wait(2.5); sc.done();
  },
};
