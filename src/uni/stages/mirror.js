// Stage 16: THE MIRROR UNIVERSE. The last universe before home, crossed in the giant robot.
// A crystal copy of planet Beta, backwards: the Crystal Forest → the Mirror Lake (prism puzzle 1) → Backwards Town
// (an ambush) → Prism Mountain (prism puzzle 2) → the Hall of the Great Mirror, where the Titan meets THE MIRROR TITAN.
import { gfx } from '../gfx.js';

const TOP = 420, CZ = 7650, TAU = Math.PI * 2;
const FULL = [-1000, -250, 1000, 8330], ARENA = [-560, 7060, 560, 8330];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const CRYS = ['#7fb8ff', '#b08cff', '#8fe8ff', '#e0b8ff', '#c8d4ff', '#9aa8ff'];
const WCOL = { blaster: '#7fe0ff', missile: '#ffb03a', firebird: '#ff7a1c', stomp: '#ffe14d' };
const RAINBOW = ['#ff6a6a', '#ffb03a', '#ffe14d', '#6fe07a', '#58c8ff', '#b08cff'];

/** The ground: rolling crystal, a lake basin, three terraces up Prism Mountain, a chasm, the flat top of the world. */
function ground(x, z) {
  const flat = 1 - 0.75 * sm(1800, 1950, z);
  let y = (16 * Math.sin(x * 0.0041 + 1) * Math.cos(z * 0.0036) + 9 * Math.sin((x + z) * 0.011)) * flat;
  y += 140 * (sm(5250, 5430, z) + sm(5700, 5880, z) + sm(6100, 6280, z));
  y = lerp(y, TOP, sm(6280, 6330, z));
  const d = (x / 820) * (x / 820) + ((z - 2750) / 640) * ((z - 2750) / 640);
  if (d < 1) y = lerp(y, -170, sm(0, 0.3, 1 - d));
  y = lerp(y, -200, sm(6520, 6560, z) * (1 - sm(6840, 6880, z)));
  const ax = Math.abs(x);
  y += sm(900, 1250, ax) * 300 + sm(250, 600, -z) * 300;
  y -= sm(1400, 1600, ax) * 900 + sm(8450, 8800, z) * 1000 + sm(600, 700, -z) * 900;
  return y;
}

/** The fight with the Mirror Titan (host only). f.data: { mode, ph, glitch, atk, at, next, n, miss, done, act }. */
function mirrorBrain(f, w, dt, still) {
  const D = f.data;
  if (D.mode === 'enter') { f.z -= 105 * dt; f.ry = Math.PI; if (f.z <= 8010) { f.z = 8010; D.mode = 'wait'; } return 'walk'; }
  if (D.mode === 'wait') { f.vx = f.vz = 0; return D.act || 'idle'; }
  if (D.mode === 'end') {
    const dx = 0 - f.x, dz = 8040 - f.z, l = Math.hypot(dx, dz);
    f.ry += angDiff(f.ry, Math.PI) * Math.min(1, dt * 4);
    if (l > 6) { f.x += dx / l * Math.min(l, 130 * dt); f.z += dz / l * Math.min(l, 130 * dt); return 'walk'; }
    D.there = true; return D.act || 'idle';
  }
  if (D.mode === 'leave') { f.ry = Math.PI; f.z += 80 * dt; if (f.z >= 8262) D.gone = true; return 'walk'; }
  if (D.mode !== 'fight' || still) { f.vx = f.vz = 0; return 'idle'; }
  const tg = w.nearestPlayer(f.x, f.z);
  if (!tg) { f.vx = f.vz = 0; return 'idle'; }
  const p = tg.p, G = w.G, total = () => G.hearts + G.lives * 3;
  f.ry += angDiff(f.ry, Math.atan2(p.x - f.x, p.z - f.z)) * Math.min(1, dt * 5);
  const q = f.hp / f.maxHp, ph = q > 0.66 ? 0 : q > 0.33 ? 1 : 2;
  if (ph > D.ph) D.ph = ph;
  if (D.done) { f.vx = f.vz = 0; f.shield = true; return 'idle'; }
  D.echoCool -= dt;
  // out of step: it stands and flickers, and can be hurt
  if (D.glitch > 0) {
    D.glitch -= dt; f.vx = f.vz = 0; f.shield = false;
    if ((D.gt -= dt) <= 0) { D.gt = 0.35; w.cmd('burst', [[f.x, f.y + 60, f.z], { n: 6, colors: ['#ffffff', '#c8b8ff', '#7fe0ff'], speed: 160, life: 0.5, size: 9 }]); }
    if (D.glitch <= 0) { f.shield = true; D.next = 2.4 - ph * 0.4; w.cmd('toast', ['IT IS BACK IN STEP! DODGE ITS NEXT BIG ATTACK!', 1.8]); }
    return 'hurt';
  }
  // did the last big attack miss?
  if (D.check) {
    D.check.t -= dt;
    if (D.check.t <= 0) {
      const dodged = total() >= D.check.h; D.check = null;
      if (dodged || ++D.miss >= 2) { D.miss = 0; D.glitch = 5 + ph * 0.6; D.gt = 0; w.cmd('toast', ['IT IS OUT OF STEP! FIRE EVERYTHING!', 2]); w.cmd('sfx', ['u_explode']); w.cmd('shake', [5, 0.4]); return 'hurt'; }
      w.cmd('toast', ['IT COPIED YOU PERFECTLY. DODGE THE NEXT ONE!', 1.8]); D.next = 2;
    }
  }
  // a big attack going on
  if (D.atk) {
    const t0 = D.at; D.at += dt; f.vx = f.vz = 0;
    const at = (s) => t0 < s && D.at >= s;
    if (D.atk === 'stomp') {
      if (at(1.0)) D.sub = D.at;
      if (at(1.42)) { w.cmd('custom', ['mstomp', [f.x, f.y, f.z, 1300]]); w.cmd('sfx', ['u_stomp']); D.check = { t: 0.4, h: D.h0 }; }
      if (D.at > 2.1) D.atk = null;
      return D.at < 1.0 ? 'charge' : 'stomp';
    }
    if (D.atk === 'bird') {
      if (at(0.55)) w.cmd('custom', ['aim', [f.x, f.y + 50, f.z, D.ax, D.az]]);
      if (at(1.25)) { w.cmd('foeShot', [f.x + D.ax * 40, f.y + 58, f.z + D.az * 40, D.ax * 540, 0, D.az * 540, 'jet', 44, '#b040ff', 2.3, 9, 1]); w.cmd('sfx', ['u_firebird']); D.check = { t: 1.7, h: D.h0 }; }
      if (D.at > 2.0) D.atk = null;
      return D.at < 1.25 ? 'charge' : 'cast';
    }
    if (D.atk === 'missiles') {
      for (const s of [0.9, 1.25, 1.6]) if (at(s)) { w.foeShoot(f, p, { model: null, speed: 360, r: 15, color: '#ff8ad8', life: 3, h: 0.8, dmg: 1 }); w.cmd('sfx', ['u_missile']); }
      if (at(1.6)) D.check = { t: 2.2, h: D.h0 };
      if (D.at > 2.2) D.atk = null;
      return 'cast';
    }
    D.atk = null;
  }
  // it mirrors the player: the opposite side of the hall, the opposite way
  let tx = -p.x, tz = 2 * CZ - p.z;
  const sx = tx - p.x, sz = tz - p.z, sl = Math.hypot(sx, sz);
  if (sl < 340) { const nx = sl > 1 ? sx / sl : 0, nz = sl > 1 ? sz / sl : 1; tx = p.x + nx * 340; tz = p.z + nz * 340; }
  tx = clamp(tx, ARENA[0] + 60, ARENA[2] - 60); tz = clamp(tz, ARENA[1] + 80, 8120);
  const mx = tx - f.x, mz = tz - f.z, ml = Math.hypot(mx, mz), sp = Math.min(150 + ph * 25, ml * 3);
  f.vx = ml > 1 ? mx / ml * sp : 0; f.vz = ml > 1 ? mz / ml * sp : 0;
  // it fires when the player fires, a moment late
  for (const pl of w.players) { const c = pl.cools ? pl.cools.blaster || 0 : 0; if (c > (pl._mc || 0) + 0.05 && D.echo <= 0 && D.echoCool <= 0) D.echo = 0.55; pl._mc = c; }
  if (D.echo > 0 && (D.echo -= dt) <= 0) { D.echoCool = 1.1 - ph * 0.15; D.castT = 0.3; w.foeShoot(f, p, { model: null, speed: 430, r: 11, color: '#c8b8ff', life: 2.4, h: 0.6, dmg: 1 }); w.cmd('sfx', ['u_blaster']); }
  if ((D.next -= dt) <= 0) {
    const list = ph === 0 ? ['stomp', 'bird'] : ph === 1 ? ['bird', 'stomp', 'missiles'] : ['stomp', 'missiles', 'bird'];
    D.atk = list[D.n++ % list.length]; D.at = 0; D.h0 = total(); D.next = 4.6 - ph * 0.7;
    const l = tg.d || 1; D.ax = (p.x - f.x) / l; D.az = (p.z - f.z) / l;
    if (D.atk === 'stomp') { w.cmd('toast', ['MIRROR STOMP! JUMP WHEN ITS FOOT COMES DOWN!', 1.8]); w.cmd('ring', [f.x, f.y + 3, f.z, 700, '#c8b8ff']); w.cmd('sfx', ['u_charge']); }
    else if (D.atk === 'bird') { w.cmd('toast', ['THE DARK FIREBIRD! STEP ASIDE!', 1.6]); w.cmd('custom', ['aim', [f.x, f.y + 50, f.z, D.ax, D.az]]); w.cmd('sfx', ['u_alarm']); }
    else { w.cmd('toast', ['MIRROR MISSILES! KEEP MOVING!', 1.6]); w.cmd('sfx', ['u_alarm']); }
  }
  if ((D.castT = (D.castT || 0) - dt) > 0) return 'cast';
  return ml > 12 ? 'walk' : 'idle';
}

/** A mirror twin that copies the robot: it walks (toward you) only while you walk. */
function copyBrain(f, w, dt, still) {
  const tg = still ? null : w.nearestPlayer(f.x, f.z);
  if (!tg || tg.d > 560) { f.vx = f.vz = 0; return 'idle'; }
  const p = tg.p, l = tg.d || 1;
  f.ry += angDiff(f.ry, Math.atan2(p.x - f.x, p.z - f.z)) * Math.min(1, dt * 6);
  if (Math.hypot(p.vx || 0, p.vz || 0) > 30) { f.vx = (p.x - f.x) / l * 100; f.vz = (p.z - f.z) / l * 100; return 'walk'; }
  f.vx = f.vz = 0; return 'idle';
}

const BOSS = { model: 'mirrortitan', r: 30, h: 96, hp: 640, speed: 150, move: 'walk', attack: 'none', sight: 3000, stomp: false, gems: 0, boss: true, robot: true };

export default {
  id: 'mirror', name: 'THE MIRROR UNIVERSE', sub: 'EVERYTHING IS BACKWARDS', kind: 'walk', avatar: 'robot', music: 'uni_mirror',
  look: { sky: ['#141248', '#7466d6', '#cfe4ff'], fog: ['#8f9aec', 2600, 9500], sun: { dir: [-0.5, 0.6, 0.35], color: '#eef2ff', power: 2.5, disc: 1 }, amb: { sky: '#b8c4ff', ground: '#5a4a9a', power: 1.1 }, rim: { color: '#c08cff', power: 1.3 }, stars: 0.55, shadow: 900 },

  cmds: {
    arena(w, on) { w.bounds = on ? ARENA : FULL; },
    /** The Mirror Titan's stomp: a ring you must jump over. Each device looks after its own players. */
    mstomp(w, x, y, z, r) {
      w.ring(x, y + 3, z, r, '#ff5ad8'); gfx.shake(7, 0.4);
      for (const p of w.players) if (!p.gunner && p.invuln <= 0 && (p.onFloor || p.y - y < 10) && Math.hypot(p.x - x, p.z - z) < r) w.hurt(p, x, z, 1);
    },
    /** A line of sparks: where the dark Firebird is going to fly. */
    aim(w, x, y, z, ax, az) { for (let i = 1; i <= 12; i++) gfx.burst({ x: x + ax * i * 75, y, z: z + az * i * 75 }, { n: 3, colors: ['#b040ff', '#ff5ad8'], speed: 26, life: 0.7, size: 11 }); },
    /** Glowing cracks on the Mirror Titan: more each phase. */
    crack(w, n) {
      const f = w.ids.get('mtitan'); if (!f || !f.g) return;
      const k = w.k, L = [[-9, 62, 0.5, 15], [8, 55, -0.7, 13], [0, 70, 1.2, 10], [-14, 40, -0.3, 12], [13, 72, 0.9, 11], [3, 44, 0.2, 16], [-5, 80, -1.0, 9], [16, 34, 0.6, 10]];
      for (let i = (n - 1) * 4; i < Math.min(L.length, n * 4); i++) { const c = L[i]; for (const zz of [15, -13]) f.g.add(k.box(1.3, c[3], 1, '#ffffff', { at: [c[0], c[1], zz], rot: [0, 0, c[2]], glow: 3, shadow: false })); }
      gfx.burst({ x: f.x, y: f.y + 60, z: f.z }, { n: 40, colors: ['#ffffff', '#c8b8ff', '#7fe0ff'], speed: 260, life: 0.8, size: 10, grav: 120 });
    },
    /** The two Titans reach out: the players' robots hold a fist forward. */
    bump(w) { for (const p of w.players) { p.cast = 1.2; p.ry = 0; } },
    cheer(w) { for (const p of w.players) p.cheer = 4; },
  },

  build(b) {
    const k = b.k, rnd = () => b.rnd();
    // the evil twin as a bad guy's model: the titan, variant 1, always in robot form
    if (!b.MODELS.mirrortitan && b.MODELS.titan) b.MODELS.mirrortitan = { size: b.MODELS.titan.size, make: (kk, a = {}) => { const m = b.MODELS.titan.make(kk, { ...a, variant: 1 }), up = m.update; return { ...m, update: (s, dt) => up({ form: 1, ...s }, dt) }; } };

    b.terrain({ size: [3400, 9900], center: [0, 4200], seg: 110, h: ground, rough: 0.4, metal: 0.25, flat: true,
      color: (x, z, y, slope) => {
        if (y < -8) return k.mix('#2a3290', '#11163f', clamp(-y / 170, 0, 1));
        let c = k.mix('#3440a6', '#6a4cc4', 0.5 + 0.5 * Math.sin(x * 0.006 + z * 0.004));
        if ((Math.floor(x / 160) + Math.floor(z / 160)) & 1) c = k.lighten(c, 0.07);
        c = k.mix(c, '#b9c6f5', clamp(y / 900, 0, 0.42));
        if (Math.abs(x) < 80 && (z < 6520 || z > 6880)) c = k.mix(c, '#d6deff', 0.4);
        if (slope > 0.2) c = k.mix(c, '#eef3ff', Math.min(1, (slope - 0.2) * 2.4));
        return c;
      } });
    b.water(-6, { color: '#a8c8ff', opacity: 0.6, deadly: true, rough: 0.03, swell: 0 });
    b.spawn = [0, ground(0, 0), 0]; b.spawnYaw = 0; b.bounds = FULL.slice(); b.killY = -320;

    // ---- makers
    const diamond = (r, up, down, col, y, o = {}) => [k.cone(r, up, col, { at: [0, y + down + up / 2, 0], seg: 5, metal: 0.5, rough: 0.12, glow: 0.3, flat: true, ...o }), k.cone(r, down, col, { at: [0, y + down / 2, 0], rot: [Math.PI, 0, 0], seg: 5, metal: 0.5, rough: 0.12, glow: 0.3, flat: true, ...o })];
    const tree = (h, col) => k.grp({}, k.cyl(2.2, 3.2, h * 0.4, '#dde4f4', { at: [0, h * 0.2, 0], metal: 0.8, rough: 0.2, seg: 6 }), diamond(h * 0.27, h * 0.42, h * 0.2, col, h * 0.3), diamond(h * 0.13, h * 0.2, h * 0.08, k.lighten(col, 0.35), h * 0.78, { glow: 0.7 }));
    const shards = (n, h, col) => { const g = k.grp(); for (let i = 0; i < n; i++) { const a = rnd() * TAU, hh = h * (0.5 + rnd() * 0.6), r = i ? 8 + rnd() * 10 : 0; g.add(k.cone(hh * 0.2, hh, i % 2 ? k.lighten(col, 0.25) : col, { at: [Math.cos(a) * r, hh * 0.45, Math.sin(a) * r], rot: [(rnd() - 0.5) * 0.7, 0, (rnd() - 0.5) * 0.7], seg: 5, metal: 0.5, rough: 0.1, glow: 0.35, flat: true })); } return g; };
    const house = (w, h, d, col, flip) => {
      const g = k.grp({}, k.box(w, h, d, col, { at: [0, h / 2, 0], metal: 0.45, rough: 0.14, r: 2 }), k.cone(w * 0.8, h * 0.6, k.lighten(col, 0.3), { at: [0, h * 1.3, 0], rot: [0, Math.PI / 4, 0], seg: 4, metal: 0.5, rough: 0.1, glow: 0.25, flat: true }),
        k.box(w * 0.24, h * 0.5, 1.5, '#fff3c0', { at: [0, h * 0.25, d / 2 + 0.4], glow: 1.3 }), k.box(w * 0.18, h * 0.2, 1.5, '#bff0ff', { at: [-w * 0.3, h * 0.62, d / 2 + 0.4], glow: 1.2 }), k.box(w * 0.18, h * 0.2, 1.5, '#bff0ff', { at: [w * 0.3, h * 0.62, d / 2 + 0.4], glow: 1.2 }));
      return flip ? k.grp({}, k.grp({ at: [0, h * 1.6, 0], rot: [Math.PI, 0, 0] }, g)) : g; // some houses stand on their roofs
    };
    const backwards = (text, w, h, bg, fg) => k.decal(w, h, (c, W, HH) => { c.fillStyle = bg; c.fillRect(0, 0, W, HH); c.translate(W, 0); c.scale(-1, 1); c.fillStyle = fg; c.font = `bold ${HH * 0.6}px Verdana, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, HH * 0.54, W * 0.92); });
    const beam = (name, A, B, col, on) => {
      const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], len = Math.hypot(dx, dy, dz), g = k.grp({}, k.box(7, 7, len, col, { glow: 2.6, shadow: false }));
      g.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2); g.rotation.order = 'YXZ'; g.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0);
      b.add(g, { name }); g.visible = on; return g;
    };
    const emitter = (x, z) => { const y = ground(x, z); b.prop(k.grp({}, k.cyl(26, 34, 16, '#dde4f4', { at: [0, 8, 0], metal: 0.8, rough: 0.2, seg: 8 }), diamond(24, 60, 26, '#fff6c8', 16, { glow: 2.2 })), { at: [x, y, z], solid: 22 }); b.lamp('#fff0b0', 2, 420, [x, y + 80, z]); return [x, y + 62, z]; };
    const lens = (x, z, y) => { b.prop(k.grp({}, k.cyl(8, 12, 60, '#dde4f4', { at: [0, 30, 0], metal: 0.8, rough: 0.2, seg: 6 }), k.torus(20, 4, '#bfe8ff', { at: [0, 62, 0], glow: 1.6 }), k.ball(9, '#ffffff', { at: [0, 62, 0], glow: 2.4 })), { at: [x, y, z], solid: 10 }); return [x, y + 62, z]; };
    /** A prism to turn: hit it with the right weapon (its ring is that weapon's colour). */
    const prism = (id, x, z, ry, needs, r) => {
      const y = ground(x, z), col = WCOL[needs];
      b.prop(k.cyl(40, 48, 14, '#dde4f4', { at: [0, 7, 0], metal: 0.8, rough: 0.2, seg: 10 }), { at: [x, y, z] });
      b.add(k.grp({}, k.cyl(30, 30, 80, '#cfe6ff', { at: [0, 56, 0], seg: 3, metal: 0.3, rough: 0.05, glow: 0.8, flat: true }), k.cone(30, 22, '#ffffff', { at: [0, 107, 0], seg: 3, glow: 1.2, flat: true }), k.torus(38, 3.5, col, { at: [0, 18, 0], rot: [Math.PI / 2, 0, 0], glow: 2.2 }), k.ball(7, col, { at: [0, 126, 0], glow: 2.6 })), { at: [x, y, z], rot: [0, ry, 0], name: 'pr_' + id });
      b.solid(null, { at: [x, y, z], size: [1, 110, 1], r: 30 });
      b.target('t_' + id, { at: [x, y + 56, z], needs, r: r || 95 });
      return [x, y + 62, z];
    };

    // ---- the sky: a pale twin sun and slowly turning shards
    b.far(k.grp({}, k.ball(520, '#f6f8ff', { glow: 2.4, shadow: false }), k.ball(300, '#e6dcff', { at: [900, -260, 0], glow: 2, shadow: false })), { at: [-7400, 8800, 5200] });
    const ringOfShards = k.grp();
    for (let i = 0; i < 46; i++) { const a = rnd() * TAU, R = 9000 + rnd() * 5000, hh = 500 + rnd() * 900, col = CRYS[i % CRYS.length]; ringOfShards.add(k.grp({ at: [Math.cos(a) * R, 2200 + rnd() * 6000, Math.sin(a) * R], rot: [rnd() * 3, rnd() * 3, rnd() * 3] }, k.cone(hh * 0.16, hh, col, { at: [0, hh / 2, 0], seg: 4, glow: 0.9, metal: 0.4, rough: 0.1, shadow: false }), k.cone(hh * 0.16, hh * 0.4, col, { at: [0, -hh * 0.2, 0], rot: [Math.PI, 0, 0], seg: 4, glow: 0.9, metal: 0.4, rough: 0.1, shadow: false }))); }
    k.bake(ringOfShards); b.far(ringOfShards, { at: [0, 0, 0] });
    b.tick((t) => { ringOfShards.rotation.y = t * 0.012; });

    // ---- the edges of the world: prism mountains throwing rainbows
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1, z = -150 + (i >> 1) * 700 + rnd() * 200, x = side * (1130 + rnd() * 160), h = 260 + rnd() * 260, y = ground(x, z) - 30;
      b.prop(k.grp({}, k.cone(h * 0.5, h, CRYS[i % CRYS.length], { at: [0, h / 2, 0], seg: 4, rot: [0, rnd() * 3, 0], metal: 0.55, rough: 0.08, glow: 0.22, flat: true })), { at: [x, y, z] });
      if (i % 3 === 0) { const g = k.grp({ at: [0, h * 0.8, 0] }); RAINBOW.forEach((c, j) => g.add(k.box(5, 5, 620, c, { at: [0, 0, 0], glow: 1.8, opacity: 0.55, shadow: false }))); g.children.forEach((m, j) => { m.rotation.set(-0.5 - j * 0.035, -side * (1.2 + j * 0.03), 0, 'YXZ'); m.translateZ(310); }); b.prop(g, { at: [x, y, z] }); }
    }

    // ---- area 1: the Crystal Forest (z 0..1850)
    for (let i = 0; i < 150; i++) {
      const z = -200 + rnd() * 2050, x = (rnd() - 0.5) * 1900, h = 28 + rnd() * 26;
      if (Math.abs(x) < 120 || (Math.abs(x) < 220 && z < 120)) continue;
      const y = ground(x, z);
      if (i % 4 === 3) b.prop(shards(3 + (i % 3), 24 + rnd() * 22, CRYS[i % CRYS.length]), { at: [x, y - 1, z], ry: rnd() * TAU });
      else b.prop(tree(h, CRYS[i % CRYS.length]), { at: [x, y - 1, z], ry: rnd() * TAU, solid: 5 });
    }
    // floating shards along the way
    const floaters = [];
    for (let i = 0; i < 12; i++) { const x = (i % 2 ? 1 : -1) * (200 + rnd() * 400), z = 200 + i * 640 + rnd() * 200, y = ground(x, z) + 130 + rnd() * 90; const g = b.add(k.grp({}, diamond(16, 34, 20, CRYS[i % CRYS.length], -20, { glow: 0.9 })), { at: [x, y, z] }); floaters.push(g, y, i * 1.7); }
    b.tick((t) => { for (let i = 0; i < floaters.length; i += 3) { const g = floaters[i]; g.position.y = floaters[i + 1] + Math.sin(t * 0.8 + floaters[i + 2]) * 12; g.rotation.y = t * 0.4 + floaters[i + 2]; } });
    b.gemLine([0, 160], [0, 1700], 16); b.gemRing(-420, ground(-420, 820) + 46, 820, 90, 6); b.gemRing(440, ground(440, 1340) + 46, 1340, 90, 6);
    b.sign('TSEROF LATSYRC  (THAT IS "CRYSTAL FOREST", BACKWARDS)', { at: [150, ground(150, 220), 220], ry: Math.PI });
    b.foe('mirrorling', -160, 520, { s: 1.5, hp: 12 }); b.foe('mirrorling', 220, 780, { s: 1.5, hp: 12, brain: copyBrain }); b.foe('mirrorbat', 0, 960, { s: 1.4, hp: 8 });
    b.foe('mirrorling', -260, 1080, { s: 1.5, hp: 12 }); b.foe('mirrorling', 140, 1330, { s: 1.5, hp: 12, brain: copyBrain }); b.foe('mirrorbat', -200, 1520, { s: 1.4, hp: 8 }); b.foe('mirrorling', 300, 1580, { s: 1.5, hp: 12 });

    // ---- area 2: the Mirror Lake and the first prism puzzle
    b.checkpoint(110, 1840); b.heart(140, ground(140, 1880) + 46, 1880);
    const e1 = emitter(-540, 1930), pa = prism('a', -230, 2000, 0.5, 'blaster'), pb = prism('b', 270, 2000, 1.3, 'stomp'), l1 = lens(160, 2068, ground(160, 2068));
    lens(-160, 2068, ground(-160, 2068));
    beam('bm_e1', e1, pa, '#fff0b0', true); beam('bm_a_x', pa, [pa[0] - 500, pa[1] + 700, pa[2] - 300], '#fff0b0', true);
    beam('bm_a', pa, pb, '#bfe8ff', false); beam('bm_b', pb, l1, '#e0b8ff', false);
    const br1 = b.box(250, 10, 1390, '#bfe8ff', { at: [0, -4, 2755], id: 'bridge1', glow: 0.55, opacity: 0.72, rough: 0.1 }); br1.on = false; br1.obj.visible = false;
    for (let i = 0; i < 12; i++) b.gem(0, 58, 2160 + i * 108);
    // crystals standing in the lake, and their upside-down twins under the glass
    for (let i = 0; i < 26; i++) {
      const a = rnd() * TAU, q = 0.35 + rnd() * 0.5, x = Math.cos(a) * 820 * q, z = 2750 + Math.sin(a) * 640 * q, h = 50 + rnd() * 70, col = CRYS[i % CRYS.length];
      if (Math.abs(x) < 190) continue;
      const mk = () => k.grp({}, k.cone(h * 0.2, h, col, { at: [0, h / 2, 0], seg: 5, metal: 0.5, rough: 0.1, glow: 0.4, flat: true }), k.cone(h * 0.12, h * 0.6, k.lighten(col, 0.3), { at: [h * 0.18, h * 0.3, 0], rot: [0, 0, -0.3], seg: 5, metal: 0.5, rough: 0.1, glow: 0.4, flat: true }));
      b.prop(mk(), { at: [x, -7, z], ry: i });
      b.prop(k.grp({}, k.grp({ rot: [Math.PI, 0, 0] }, mk())), { at: [x, -9, z], ry: -i });
    }
    b.foe('mirrorling', -320, 3560, { s: 1.5, hp: 12 }); b.foe('mirrorbat', 340, 3580, { s: 1.4, hp: 8 });

    // ---- area 3: Backwards Town (the copy of home)
    b.checkpoint(110, 3600); b.heart(-140, ground(-140, 3640) + 46, 3640);
    b.sign('NWOT SDRAWKCAB OT EMOCLEW  ("WELCOME TO BACKWARDS TOWN")', { at: [160, ground(160, 3690), 3690], ry: Math.PI });
    let hi = 0;
    for (const z of [3780, 3990, 4690, 4890]) for (const x of [-520, -260, 260, 520]) { const w = 90 + (hi % 3) * 14, h = 44 + (hi % 4) * 6; b.prop(house(w, h, 80, CRYS[hi % CRYS.length], hi % 3 === 1), { at: [x, ground(x, z), z], ry: x < 0 ? Math.PI / 2 : -Math.PI / 2, solid: [w, h * 1.6, 80] }); hi++; }
    // the backwards Team Justice base, and the town hall facing it
    const by = ground(-470, 4340);
    b.prop(k.grp({}, k.box(170, 84, 220, '#8fa8ff', { at: [0, 42, 0], metal: 0.5, rough: 0.12, r: 3 }), k.cyl(50, 60, 40, '#b08cff', { at: [0, 104, 0], metal: 0.5, rough: 0.1, seg: 8, glow: 0.2 }), k.ball(34, '#bff0ff', { at: [0, 134, 0], glow: 1.0, metal: 0.4, rough: 0.05 }), k.box(4, 50, 60, '#fff3c0', { at: [86, 25, 0], glow: 1.3 })), { at: [-470, by, 4340], solid: [170, 130, 220] });
    b.add(backwards('TEAM JUSTICE BASE', 190, 30, '#1a1650', '#bff0ff'), { at: [-383, by + 68, 4340], rot: [0, Math.PI / 2, 0] });
    b.prop(k.grp({}, k.box(150, 70, 190, '#e0b8ff', { at: [0, 35, 0], metal: 0.5, rough: 0.12, r: 3 }), k.cone(120, 70, '#c8d4ff', { at: [0, 105, 0], seg: 4, rot: [0, Math.PI / 4, 0], metal: 0.5, rough: 0.1, glow: 0.25, flat: true }), k.box(4, 44, 50, '#fff3c0', { at: [-76, 22, 0], glow: 1.3 })), { at: [470, ground(470, 4340), 4340], solid: [150, 110, 190] });
    b.add(backwards('TOWN HALL', 130, 26, '#1a1650', '#ffe0ff'), { at: [393, ground(470, 4340) + 56, 4340], rot: [0, -Math.PI / 2, 0] });
    // statues of the mirror heroes, striking the wrong poses
    [['inferno', -230, 4170, 'hurt'], ['water', 230, 4170, 'fall'], ['boulder', -230, 4530, 'jump'], ['polly', 230, 4530, 'cast']].forEach(([id, x, z, act], i) => {
      const y = ground(x, z);
      b.prop(k.cyl(30, 36, 26, '#dde4f4', { at: [0, 13, 0], metal: 0.8, rough: 0.15, seg: 8 }), { at: [x, y, z], solid: [60, 26, 60] });
      b.prop('hero_' + id, { at: [x, y + 26, z], s: 2.1, ry: Math.PI + (i % 2 ? 0.5 : -0.5), act, t: 0.4 });
      b.prop(k.torus(34, 2.5, CRYS[i], { at: [0, 27, 0], rot: [Math.PI / 2, 0, 0], glow: 1.8 }), { at: [x, y, z] });
    });
    b.sign('ONREFNI, THE HERO OF ICE. (HE IS VERY CHILLY.)', { at: [-150, ground(-150, 4170), 4170], ry: Math.PI });
    b.sign('REDLUOB, THE HERO OF FEATHERS. (LIGHT AS A PILLOW.)', { at: [-150, ground(-150, 4530), 4530], ry: Math.PI });
    for (let i = 0; i < 10; i++) { const x = (i % 2 ? 1 : -1) * 150, z = 3740 + (i >> 1) * 290; b.prop(k.grp({}, k.cyl(3, 4, 54, '#dde4f4', { at: [0, 27, 0], metal: 0.8, rough: 0.2, seg: 6 }), k.ball(9, '#fff3c0', { at: [0, 58, 0], glow: 2.2 })), { at: [x, ground(x, z), z], solid: 4 }); }
    b.lamp('#bff0ff', 1.6, 500, [0, 120, 4340]);
    b.gemLine([0, 3720], [0, 4160], 6); b.gemRing(0, ground(0, 4340) + 46, 4340, 110, 8); b.gemLine([0, 4520], [0, 4960], 6);
    // the glass wall at the end of the town, and its door of light
    b.box(900, 460, 44, '#8f9cf0', { at: [-650, -20, 5010], metal: 0.5, rough: 0.1 }); b.box(900, 460, 44, '#8f9cf0', { at: [650, -20, 5010], metal: 0.5, rough: 0.1 });
    b.box(400, 460, 22, '#e0a8ff', { at: [0, -20, 5010], id: 'gate', glow: 1.3, opacity: 0.6 });
    b.prop(k.grp({}, diamond(46, 110, 50, '#c8d4ff', 440, { glow: 0.8 })), { at: [-215, 0, 5010] }); b.prop(k.grp({}, diamond(46, 110, 50, '#c8d4ff', 440, { glow: 0.8 })), { at: [215, 0, 5010] });

    // ---- area 4: Prism Mountain and the second prism puzzle
    b.checkpoint(110, 5100); b.heart(-150, ground(-150, 5130) + 46, 5130);
    const e2 = emitter(-480, 5190), pc = prism('c', 380, 5570, 2.2, 'missile', 150), pd = prism('d', -380, 5990, 0.4, 'firebird', 120), pe = prism('e', 340, 6400, 1.9, 'blaster'), l2 = lens(165, 6490, TOP);
    lens(-165, 6490, TOP);
    b.add(k.box(84, 124, 84, '#241a4a', { at: [0, 62, 0], opacity: 0.62, metal: 0.6, rough: 0.1 }), { at: [-380, ground(-380, 5990), 5990], name: 'ice_d' });
    beam('bm_e2', e2, pc, '#fff0b0', true); beam('bm_c_x', pc, [pc[0] + 500, pc[1] + 700, pc[2] - 200], '#fff0b0', true);
    beam('bm_c', pc, pd, '#ffd9a0', false); beam('bm_d', pd, pe, '#ffb0a0', false); beam('bm_e', pe, l2, '#e0b8ff', false);
    const br2 = b.box(260, 10, 430, '#bfe8ff', { at: [0, TOP - 6, 6700], id: 'bridge2', glow: 0.55, opacity: 0.72, rough: 0.1 }); br2.on = false; br2.obj.visible = false;
    for (let i = 0; i < 5; i++) b.gem(0, TOP + 52, 6540 + i * 80);
    b.gemLine([0, 5200], [0, 5420], 4); b.gemLine([60, 5480], [300, 5560], 4); b.gemLine([0, 5720], [0, 5880], 3); b.gemLine([-60, 5920], [-300, 5980], 4); b.gemLine([0, 6120], [0, 6280], 3); b.gemLine([60, 6340], [260, 6400], 3);
    for (let i = 0; i < 46; i++) {
      const z = 5150 + rnd() * 1300, x = (rnd() - 0.5) * 1800, y = ground(x, z);
      if (Math.abs(x) < 130 || Math.hypot(x - 380, z - 5570) < 150 || Math.hypot(x + 380, z - 5990) < 150 || Math.hypot(x - 340, z - 6400) < 190 || (Math.abs(x) < 320 && z > 6420)) continue;
      const h = 40 + rnd() * 60;
      b.prop(k.grp({}, k.cone(h * 0.42, h, CRYS[i % CRYS.length], { at: [0, h / 2, 0], seg: 4, rot: [0, rnd() * 3, 0], metal: 0.55, rough: 0.08, glow: 0.3, flat: true })), { at: [x, y - 3, z], solid: [h * 0.5, h * 0.7, h * 0.5] });
    }
    b.foe('mirrorling', -200, 5520, { s: 1.5, hp: 14 }); b.foe('mirrorbat', 120, 5620, { s: 1.4, hp: 8 });
    b.foe('mirrorling', 200, 5960, { s: 1.5, hp: 14, brain: copyBrain }); b.foe('mirrorbat', -120, 6010, { s: 1.4, hp: 8 }); b.foe('mirrorbat', 300, 6030, { s: 1.4, hp: 8 });
    b.heart(-160, TOP + 46, 6420);

    // ---- the Hall of the Great Mirror (the top of the world)
    b.checkpoint(110, 6970); b.heart(-200, TOP + 46, 7010); b.heart(200, TOP + 46, 7010); b.heart(-440, TOP + 46, 7950); b.heart(440, TOP + 46, 7950);
    b.prop(k.cyl(575, 575, 2, '#b4bef4', { at: [0, 1.2, 0], metal: 0.45, rough: 0.34, seg: 48 }), { at: [0, TOP, CZ] });
    b.prop(k.torus(575, 5, '#bff0ff', { at: [0, 3, 0], rot: [Math.PI / 2, 0, 0], glow: 1.6 }), { at: [0, TOP, CZ] });
    b.prop(k.torus(300, 3, '#e0b8ff', { at: [0, 3, 0], rot: [Math.PI / 2, 0, 0], glow: 1.4 }), { at: [0, TOP, CZ] });
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, x = Math.sin(a) * 640, z = CZ + Math.cos(a) * 640; if (z > 8150 || (z < 7150 && Math.abs(x) < 200)) continue; b.prop(k.grp({}, k.cyl(22, 28, 20, '#dde4f4', { at: [0, 10, 0], metal: 0.8, rough: 0.2, seg: 8 }), diamond(30, 190, 50, CRYS[i % CRYS.length], 20, { glow: 0.5 })), { at: [x, TOP, z] }); }
    b.gemRing(0, TOP + 46, CZ - 330, 120, 10);
    // the Great Mirror
    const MZ = 8232;
    b.box(60, 560, 60, '#dde4f4', { at: [-315, TOP, MZ], metal: 0.85, rough: 0.12 }); b.box(60, 560, 60, '#dde4f4', { at: [315, TOP, MZ], metal: 0.85, rough: 0.12 });
    b.prop(k.grp({}, k.box(760, 60, 66, '#dde4f4', { at: [0, 590, 0], metal: 0.85, rough: 0.12 }), diamond(60, 130, 60, '#bff0ff', 620, { glow: 1.2 }), k.box(8, 560, 8, '#bff0ff', { at: [-282, 280, -30], glow: 2 }), k.box(8, 560, 8, '#bff0ff', { at: [282, 280, -30], glow: 2 }), k.box(572, 8, 8, '#bff0ff', { at: [0, 556, -30], glow: 2 })), { at: [0, TOP, MZ] });
    b.add(k.box(570, 556, 8, '#b4c0ff', { at: [0, 278, 0], metal: 1, rough: 0.03, glow: 0.12 }), { at: [0, TOP, MZ], name: 'pane_dark' });
    const home = k.grp({}, k.box(570, 556, 4, '#050818', { at: [0, 278, 4], glow: 0.05 }));
    const stars = k.grp(); for (let i = 0; i < 70; i++) { const s = 2 + rnd() * 4; stars.add(k.box(s, s, 1, i % 5 ? '#ffffff' : '#ffe9a0', { at: [(rnd() - 0.5) * 540, 20 + rnd() * 520, 0], rot: [0, 0, 0.785], glow: 2.6, shadow: false })); }
    k.bake(stars); home.add(stars);
    home.add(k.ball(58, '#3fa86a', { at: [-90, 330, -8], s: [1, 1, 0.2], glow: 0.7 }), k.ball(22, '#58c8ff', { at: [-70, 350, -18], s: [1.6, 0.8, 0.2], glow: 1 }), k.ball(18, '#58c8ff', { at: [-118, 312, -18], s: [1, 1.3, 0.2], glow: 1 }), k.torus(84, 3, '#ffe9a0', { at: [-90, 330, -10], rot: [1.25, 0.3, 0], glow: 1.6 }), k.ball(12, '#fff3c0', { at: [150, 430, -8], s: [1, 1, 0.3], glow: 2.6 }));
    b.add(home, { at: [0, TOP, MZ], name: 'pane_clear' }); home.visible = false;
    b.solid(null, { at: [0, TOP, MZ], size: [570, 560, 30], id: 'pane_wall' });
    b.lamp('#bff0ff', 2.2, 700, [0, TOP + 300, MZ - 120]);
    b.sign('RORRIM TAERG EHT  ("THE GREAT MIRROR": HOME IS ON THE OTHER SIDE)', { at: [200, TOP, 7090], ry: Math.PI });
  },

  async script(sc) {
    const w = sc.w;
    const maxZ = () => { let m = -1e9; for (const p of w.players) if (p.z > m) m = p.z; for (const r of w.remotes.values()) if (r.z > m) m = r.z; return m; };
    const past = (z) => sc.until(() => maxZ() > z);
    const quiet = (pr) => pr.catch(() => {});
    const turn = (name, at, ry) => w.cmd('move', [name, at, 0.8, ry]);

    /** A prism puzzle: every step { id, at: the prism's place, ry: where it must point, beam, wrong?, text }. Ends when all are turned or the team is past endZ. */
    const puzzle = async (steps, bridge, endZ, crossText, crossAt) => {
      const on = steps.map(() => false); let done = false;
      const next = () => {
        let lit = true;
        steps.forEach((s, i) => { lit = lit && on[i]; sc.show(s.beam, lit); });
        const i = on.indexOf(false);
        if (i < 0) done = true; else sc.guide(steps[i].text, 't_' + steps[i].id);
      };
      steps.forEach((s, i) => sc.on('hit:t_' + s.id, () => {
        if (on[i]) return; on[i] = true;
        turn('pr_' + s.id, s.at, s.ry); if (s.wrong) sc.show(s.wrong, false); if (s.ice) sc.remove(s.ice);
        sc.sfx('u_power_light'); sc.burst([s.at[0], s.at[1] + 60, s.at[2]], { n: 26, colors: ['#ffffff', '#bfe8ff', '#e0b8ff'], speed: 200, life: 0.7, size: 9 });
        next();
      }));
      next();
      await Promise.race([sc.until(() => done), past(endZ)]);
      steps.forEach((s) => { sc.show(s.beam, true); if (s.wrong) sc.show(s.wrong, false); });
      sc.show(bridge, true); sc.solid(bridge, true); sc.sfx('u_portal'); sc.shake(3, 0.5);
      sc.toast('A BRIDGE OF LIGHT!', 2.2); sc.guide(crossText, crossAt);
    };
    const gy = (x, z) => ground(x, z);

    // ---- arrival
    await sc.wait(1.4);
    await sc.say([['electro', 'Last universe! It is our own world, backwards, and all made of glass.'], ['shine', 'The only door home is the Great Mirror, at the very top of this world.'],
      ['boulder', 'I am so tired. I miss my bed. I even miss my alarm clock.'], ['polly', 'Everyone here has a twin. I hope mine is as fabulous as me.'], ['inferno', 'Mine had better not be chilly. One more walk, team. Then home!']]);
    sc.guide('WALK THROUGH THE CRYSTAL FOREST TO THE MIRROR LAKE', [0, 1840]);
    quiet((async () => { await past(430); sc.toast('SOME MIRROR TWINS COPY YOU: THEY ONLY WALK WHEN YOU WALK!', 3.4); })());
    await past(1760);

    // ---- the Mirror Lake
    await sc.say([['water', 'The Mirror Lake. Flat as glass. Do not step in it: it bites!'], ['shine', 'See the beam of light? Turn the crystals and it will build us a bridge.'], ['electro', 'Each crystal has a coloured ring. It tells you which weapon turns it.']]);
    await puzzle([
      { id: 'a', at: [-230, gy(-230, 2000), 2000], ry: 1.75, beam: 'bm_a', wrong: 'bm_a_x', text: 'TURN THE BLUE CRYSTAL: HIT IT WITH THE ARM BLASTERS' },
      { id: 'b', at: [270, gy(270, 2000), 2000], ry: 2.9, beam: 'bm_b', text: 'TURN THE YELLOW CRYSTAL: MEGA STOMP NEXT TO IT (SWAP TO STOMP)' },
    ], 'bridge1', 3460, 'CROSS THE BRIDGE OF LIGHT', [0, 3600]);
    await past(3480);

    // ---- Backwards Town
    await sc.say([['gust', 'It is our town! But the signs are backwards. ESAB ECITSUJ MAET?'], ['plant', 'And that house is standing on its roof. Very tidy. Very wrong.'], ['icy', 'Look at my statue. I would NEVER do that pose.']]);
    sc.guide('WALK INTO BACKWARDS TOWN', [0, 4340]);
    await past(4230);
    sc.toast('AN AMBUSH! THE MIRROR TWINS JUMP OUT!', 2.6); sc.sfx('u_alarm'); sc.shake(3, 0.4);
    const spots = [[-300, 4180, 0], [300, 4180, 1], [-330, 4420, 0], [330, 4420, 1], [-150, 4600, 2], [150, 4600, 0], [0, 4650, 1], [0, 4080, 0]];
    for (const [x, z, kind] of spots) { sc.foe(kind === 1 ? 'mirrorbat' : 'mirrorling', x, z, { group: 'ambush', s: kind === 1 ? 1.4 : 1.5, hp: kind === 1 ? 8 : 12, brain: kind === 2 ? copyBrain : undefined }); sc.burst([x, gy(x, z) + 50, z], { n: 14, colors: ['#ffffff', '#c8b8ff'], speed: 150, life: 0.5, size: 8 }); }
    let shown = -1;
    while (sc.foes('ambush') > 0 && maxZ() < 5120) { const n = sc.foes('ambush'); if (n !== shown) { shown = n; sc.guide('BEAT THE MIRROR TWINS (' + n + '): SHIP MISSILES FIND THEM BY THEMSELVES', [0, 4340]); } await sc.wait(0.4); }
    sc.remove('gate'); sc.sfx('u_door'); sc.toast('THE DOOR OF LIGHT OPENS!', 2.2);
    sc.guide('GO THROUGH THE DOOR TO PRISM MOUNTAIN', [0, 5100]);
    await past(5060);

    // ---- Prism Mountain
    await sc.say([['boulder', 'Prism Mountain. The Great Mirror is on top. Of course it is on top.'], ['electro', 'Another beam! Three crystals this time. Check the colour of each ring.']]);
    await puzzle([
      { id: 'c', at: [380, gy(380, 5570), 5570], ry: 4.2, beam: 'bm_c', wrong: 'bm_c_x', text: 'TURN THE ORANGE CRYSTAL: FIRE THE SHIP MISSILES AT IT' },
      { id: 'd', at: [-380, gy(-380, 5990), 5990], ry: 2.6, beam: 'bm_d', ice: 'ice_d', text: 'THE NEXT CRYSTAL IS STUCK IN DARK GLASS: LAUNCH THE FIREBIRD AT IT' },
      { id: 'e', at: [340, gy(340, 6400), 6400], ry: 3.9, beam: 'bm_e', text: 'TURN THE LAST CRYSTAL: HIT IT WITH THE ARM BLASTERS' },
    ], 'bridge2', 6930, 'CROSS THE BRIDGE OF LIGHT TO THE GREAT MIRROR', [0, 7000]);
    await past(7130);

    // ---- the Hall of the Great Mirror
    sc.custom('arena', true); sc.guide(null, null);
    await sc.cam({ pos: [0, TOP + 170, 7560], look: [0, TOP + 230, 8232], secs: 2, hold: 0.5 });
    await sc.say([['shine', 'The Great Mirror. Home is right behind that glass.'], ['polly', 'Look, it is us! Hello, us!'], ['boulder', 'Um. Our reflection is not waving back.']]);
    const boss = sc.foe('mirrortitan', 0, 8266, { id: 'mtitan', y: TOP, ry: Math.PI, def: BOSS, brain: mirrorBrain, data: { mode: 'enter', ph: 0, glitch: 0, next: 3, n: 0, miss: 0, echo: 0, echoCool: 0 } });
    w.cmd('foeSet', ['mtitan', { harmless: true, pinned: true, shield: true }]);
    sc.music('uni_boss'); sc.sfx('u_portal'); sc.shake(5, 1.2); sc.flash([0, TOP + 200, 8200], '#c8b8ff', 3, 900, 1);
    await sc.until(() => boss.data.mode === 'wait');
    sc.banner('THE MIRROR TITAN', 'YOUR OWN REFLECTION');
    await sc.say([['mirrortitan', '!EM SSAP TON LLAHS UOY', 'THE MIRROR TITAN'], ['shine', 'It said: "You shall not pass me!" Backwards.'], ['electro', 'It copies every move we make. But a copy is always a tiny bit late!'], ['gust', 'Dodge its big attacks. Then it falls out of step, and we fire everything!']]);
    sc.camBack();
    w.cmd('foeSet', ['mtitan', { pinned: false }]); boss.data.mode = 'fight';
    sc.boss('mtitan', 'THE MIRROR TITAN');
    sc.guide('DODGE ITS BIG ATTACKS. FIRE WHEN IT IS OUT OF STEP!', 'mtitan');
    boss.onHit = (f) => { if (f.hp <= 1) { f.hp = 1; f.shield = true; f.data.done = true; f.data.glitch = 0; f.data.atk = null; f.data.check = null; } };
    sc.on('blocked:mtitan', () => sc.toast('IT COPIES EVERY SHOT! DODGE A BIG ATTACK FIRST', 2.2));
    quiet((async () => {
      await sc.until(() => boss.data.ph >= 1 || boss.data.done); if (boss.data.done) return;
      sc.custom('crack', 1); sc.toast('THE MIRROR TITAN IS CRACKING!', 2.2);
      await sc.until(() => boss.data.ph >= 2 || boss.data.done); if (boss.data.done) return;
      sc.custom('crack', 2); sc.toast('MORE CRACKS! IT IS NEARLY OUT OF MOVES!', 2.2);
    })());
    await sc.until(() => boss.data.done);

    // ---- it gives up: the two Titans make friends
    sc.boss(null); sc.guide(null, null); sc.music('uni_mirror'); sc.sfx('u_boss_down'); sc.shake(4, 0.6);
    w.cmd('foeSet', ['mtitan', { pinned: true, shield: true, harmless: true }]); boss.data.act = 'charge'; boss.data.mode = 'end';
    sc.freeze(true);
    await sc.wait(0.6);
    sc.tele(0, TOP, 7880, 0);
    await sc.cam({ pos: [330, TOP + 120, 7900], look: [0, TOP + 60, 7960], secs: 1.6 });
    await sc.until(() => boss.data.there);
    await sc.wait(1.2);
    await sc.say([['boulder', 'It stopped. It is looking at its hands.'], ['mirrortitan', '...ERIT OS MA I', 'THE MIRROR TITAN'], ['water', '"I am so tired." Oh. It is just like us. It only wants to go home too.'], ['inferno', 'Hey, twin. Good fight. No hard feelings?']]);
    boss.data.act = 'punchR'; sc.custom('bump'); await sc.wait(0.5);
    sc.flash([0, TOP + 62, 7960], '#ffffff', 3, 500, 0.5); sc.sfx('u_ready'); sc.burst([0, TOP + 62, 7960], { n: 40, colors: ['#ffffff', '#bff0ff', '#ffe14d'], speed: 220, life: 0.9, size: 10 });
    await sc.wait(1.4);
    boss.data.act = 'cheer'; sc.custom('cheer');
    await sc.say([['mirrortitan', '.SDNEIRF', 'THE MIRROR TITAN'], ['polly', '"Friends." I KNEW my twin would be fabulous.']]);
    boss.data.mode = 'leave';
    await sc.cam({ pos: [0, TOP + 190, 7700], look: [0, TOP + 240, 8232], secs: 1.6 });
    await sc.until(() => boss.data.gone);
    w.cmd('foeGone', ['mtitan']);
    sc.sfx('u_portal'); sc.flash([0, TOP + 280, 8200], '#ffffff', 4, 1200, 1.2); sc.show('pane_dark', false); sc.show('pane_clear', true);
    sc.look({ sky: ['#0a0a34', '#5a54c8', '#d8e8ff'], fog: ['#a8b4f2', 1700, 7600], sun: { dir: [-0.5, 0.6, 0.35], color: '#fff6e0', power: 2.7, disc: 1 }, amb: { sky: '#c8d0ff', ground: '#5a4a9a', power: 1.2 }, rim: { color: '#ffe9a0', power: 1.3 }, stars: 0.9, shadow: 900 }, 2.5);
    await sc.wait(1.6);
    await sc.say([['shine', 'The Great Mirror is clear! Look through it.'], ['electro', 'Those stars... I KNOW those stars. That is the Vargas Galaxy!'], ['gust', 'And that little green dot is planet Beta. That is HOME!'], ['boulder', 'My bed. My alarm clock. I am coming!']]);
    sc.camBack(); sc.freeze(false);
    sc.guide('WALK INTO THE LIGHT OF THE GREAT MIRROR', [0, TOP, 8170]);
    await sc.until(() => { for (const p of w.players) if (p.z > 8125 && Math.abs(p.x) < 330) return true; for (const r of w.remotes.values()) if (r.z > 8125 && Math.abs(r.x) < 330) return true; return false; });
    sc.guide(null, null); sc.flash([0, TOP + 200, 8200], '#ffffff', 4, 1200, 1.5);
    sc.launch(['#bff0ff', '#ffffff', '#e0b8ff']); await sc.wait(2.5); sc.done();
  },
};
