// Stage 15: THE CLOCKWORK UNIVERSE. One enormous brass clock the size of a world: the Titan crosses the Brass Plains, rides the
// turning gears of the Gear Fields, times its run through the Pendulum Canyon, climbs the Piston Stairs and meets TIME TERRY on
// the Great Clock Face. Everything moves on the beat of the stage clock `t`, so every device agrees.
// The four weapons: ARM BLASTERS ring the gate bell, SHIP MISSILES knock out the rusty bolt, MEGA STOMP wakes the pistons (and
// stops Terry's rewind), THE FIREBIRD melts the padlock. Every lock is optional for the story: flying past one breaks nothing.
import { gfx } from '../gfx.js';

const TAU = Math.PI * 2, PI = Math.PI;
const C = { brass: '#d2a140', brassL: '#e8c468', copper: '#b86a3a', dark: '#5a3a22', bronze: '#8a5a30', teal: '#2f8f8a', verd: '#5fb8a4', cream: '#f4e6c0', red: '#d8483a', gold: '#ffd870', glowT: '#6ff0e0', rust: '#9a4a2a', ink: '#2a2136' };
const FY0 = 640, FY = 644, FZ = 7500, FR = 660, BIG = 30; // the Great Clock Face: ground, top, middle, radius; seconds for the big pointer to go round
const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const adiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const halfW = (z) => 650 - 320 * (sm(3660, 3790, z) - sm(6160, 6260, z)) + 150 * sm(6200, 6400, z);
const base = (z) => (z >= 6160 ? FY0 : (z > 1740 && z < 2500) || (z > 3000 && z < 3660) ? -420 : z > 2640 && z < 2860 ? -14 : 0);
const wall = (x, z) => Math.round(420 * Math.max(sm(0, 200, Math.abs(x) - halfW(z)), sm(-140, -340, z), sm(8420, 8620, z)) / 70) * 70;
const ground = (x, z) => base(z) + wall(x, z);

const LOOK = { sky: ['#1b4f58', '#f0b860', '#ffe2a0'], fog: ['#e2ac64', 2400, 9800], sun: { dir: [-0.4, 0.6, -0.5], color: '#ffd890', power: 2.8, disc: 1 }, amb: { sky: '#9fd8cc', ground: '#7a5a30', power: 0.95 }, rim: { color: '#5fe0d0', power: 1.0 }, stars: 0.4, shadow: 900 };
const FROZEN = { ...LOOK, sky: ['#0e3a52', '#5fc8d8', '#bff0f0'], fog: ['#6fc0c8', 1600, 8000], sun: { ...LOOK.sun, color: '#bff0ff', power: 2.2 }, rim: { color: '#ffffff', power: 1.4 } };

export default {
  id: 'clock', name: 'THE CLOCKWORK UNIVERSE', sub: 'EVERYTHING HERE RUNS ON TIME', kind: 'walk', avatar: 'robot', music: 'uni_clock',
  look: LOOK,
  cmds: {
    slow(w, kk) { w.clockSlow = kk; },
    fight(w, on) { w.clockFight = !!on; if (on) w.clockT0 = w.t; },
  },
  onRespawn(w) { w.clockSlow = 1; },

  build(b) {
    const k = b.k, BR = { rough: 0.38, metal: 0.5 };
    b.clockSlow = 1; b.clockFight = false; b.clockT0 = 0;

    // ---------------------------------------------------------------- the ground: plates of brass and copper
    b.terrain({ size: [2400, 9200], center: [0, 4200], seg: 120, rough: 0.5, metal: 0.35, h: ground,
      color: (x, z, y, slope) => {
        const bs = base(z), i = Math.floor(x / 200), j = Math.floor(z / 200), hh = hash(i, j);
        if (y < -200) return k.mix('#1f4a4e', '#123236', hh);
        if (y > bs + 30 || slope > 0.3) return k.mix(k.mix(C.bronze, C.dark, hh), C.verd, hash(j, i) > 0.72 ? 0.5 : 0.05);
        const seam = ((x % 200) + 200) % 200 < 22 || ((z % 200) + 200) % 200 < 22;
        let c = bs > 100 ? k.mix('#dcb45c', '#c99848', hh) : k.mix(C.brass, C.copper, hh * 0.8);
        if (z > 2640 && z < 2860 && bs < 0) c = '#3a4a4c';
        return seam ? k.darken(c, 0.32) : c;
      } });
    b.water(-300, { color: '#1d7a78', opacity: 0.9, swell: 2, pad: 100 });
    b.bounds = [-1040, -260, 1040, 8480]; b.killY = -200;
    b.spawn = [0, 0, 40]; b.spawnYaw = 0;

    // ---------------------------------------------------------------- parts made with the kit
    /** A gear lying flat: its middle bottom is the origin, its top is at `th`. */
    const gear = (r, th, col, o = {}) => {
      const n = o.teeth || Math.max(8, Math.round(r / 13)), tl = Math.min(26, r * 0.16), dk = k.darken(col, 0.22), g = k.grp({});
      g.add(k.cyl(r, r, th, col, { at: [0, th / 2, 0], seg: 28, ...BR }));
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.add(k.box(TAU * r / n * 0.5, th * 0.9, tl * 2, dk, { at: [Math.sin(a) * r, th / 2, Math.cos(a) * r], rot: [0, a, 0], ...BR })); }
      g.add(k.cyl(r * 0.24, r * 0.24, th + 8, dk, { at: [0, th / 2 + 4, 0], ...BR }), k.cyl(r * 0.1, r * 0.1, th + 16, C.gold, { at: [0, th / 2 + 8, 0], rough: 0.3, metal: 0.6 }));
      g.add(k.torus(r * 0.84, Math.max(2, r * 0.025), dk, { at: [0, th, 0], rot: [PI / 2, 0, 0], ...BR }));
      const m = o.holes || 5;
      for (let i = 0; i < m; i++) { const a = (i / m) * TAU; g.add(k.cyl(r * 0.15, r * 0.15, 2, i === 0 ? C.glowT : C.dark, { at: [Math.sin(a) * r * 0.55, th + 0.3, Math.cos(a) * r * 0.55], glow: i === 0 ? 1.2 : 0 })); }
      return k.bake(g);
    };
    /** A gear standing up, facing along z (turn the returned group with ry); its middle is the origin. inner: the part to spin (rotation.y). */
    const upGear = (r, th, col) => { const inner = gear(r, th, col); inner.position.y = -th / 2; const g = k.grp({ rot: [PI / 2, 0, 0] }, inner); const out = k.grp({}, g); out.userData.spin = inner; return out; };
    const coil = (r, h, col) => { const g = k.grp({}), n = Math.max(3, Math.round(h / (r * 0.5))); for (let i = 0; i < n; i++) g.add(k.torus(r, r * 0.16, col, { at: [0, (i + 0.5) * h / n, 0], rot: [PI / 2 + 0.12, 0, 0], rough: 0.3, metal: 0.6 })); return g; };
    const house = (v) => {
      const wc = [C.cream, '#e8b890', '#bfe0d0'][v % 3], rc = [C.red, C.teal, C.copper][v % 3];
      const g = k.grp({}, k.box(44, 36, 40, wc, { at: [0, 18, 0], r: 2 }), k.box(50, 5, 46, C.dark, { at: [0, 2.5, 0] }));
      g.add(k.box(36, 5, 48, rc, { at: [-13, 44, 0], rot: [0, 0, 0.72] }), k.box(36, 5, 48, rc, { at: [13, 44, 0], rot: [0, 0, -0.72] }), k.box(8, 8, 50, k.darken(rc, 0.2), { at: [0, 56, 0] }));
      g.add(k.cyl(11, 11, 3, '#ffffff', { at: [0, 26, 20.5], rot: [PI / 2, 0, 0], glow: 0.5 }), k.torus(11, 1.6, C.brass, { at: [0, 26, 21.5], ...BR }), k.box(1.6, 8, 1, C.ink, { at: [0, 29, 22.6] }), k.box(6, 1.6, 1, C.ink, { at: [2.5, 26, 22.6] }));
      g.add(k.box(10, 12, 2, C.dark, { at: [0, 8, 20.6], r: 1 }), k.box(1.4, 16, 1.4, C.brass, { at: [-14, -2 + 12, 21] }), k.cyl(4, 4, 2, C.gold, { at: [-14, 3, 21], rot: [PI / 2, 0, 0], rough: 0.3, metal: 0.6 }));
      return g;
    };
    const bird = () => k.grp({}, k.ball(6, '#ffe14d'), k.cone(2.4, 6, '#ff8a1c', { at: [0, 0, 7], rot: [PI / 2, 0, 0] }), k.ball(1.2, C.ink, { at: [-2.4, 2.4, 4.6] }), k.ball(1.2, C.ink, { at: [2.4, 2.4, 4.6] }), k.box(3, 3, 12, C.brass, { at: [0, -2, -8] }));
    const lampPost = () => k.grp({}, k.cyl(2, 3, 44, C.dark, { at: [0, 22, 0] }), k.ball(7, C.gold, { at: [0, 48, 0], glow: 1.8 }), k.torus(8, 1.2, C.brass, { at: [0, 44, 0], rot: [PI / 2, 0, 0] }));
    const pipe = (len, col) => k.grp({}, k.cyl(12, 12, len, col, { at: [0, 0, 0], rot: [PI / 2, 0, 0], ...BR }), k.torus(13.5, 3, C.brass, { at: [0, 0, -len * 0.3] }), k.torus(13.5, 3, C.brass, { at: [0, 0, len * 0.3] }));
    const gy = (x, z) => ground(x, z);

    // ---------------------------------------------------------------- the sky: far gears turning, ticking stars
    const farSpin = [];
    [[-7000, 3800, 9000, 2600, C.brass, 0.5], [8200, 5200, 7000, 3200, '#c08850', -0.3], [1500, 7800, 12000, 2100, '#4aa39c', 0.2], [-10500, 6000, -2000, 2800, '#b89050', 0.9], [9500, 3200, -4000, 2300, '#3f8f88', -1.0], [-2500, 9800, 5200, 1700, '#d8b060', 0.1]].forEach(([x, y, z, r, col, tilt], i) => {
      const g = upGear(r, r * 0.12, col); g.rotation.set(tilt * 0.4, Math.atan2(-x, -z), tilt * 0.3); b.far(g, { at: [x, y, z] }); farSpin.push(g.userData.spin, (i % 2 ? -1 : 1) * (0.05 + i * 0.012));
    });
    const stars = [];
    for (let i = 0; i < 26; i++) { const a = b.rnd() * TAU, e = 0.25 + b.rnd() * 0.9, R = 14000; stars.push(b.far(k.ball(70, i % 3 ? '#fff0c0' : C.glowT, { glow: 2.4, seg: 6, shadow: false }), { at: [Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R] })); }

    // ---------------------------------------------------------------- 1. THE BRASS PLAINS (z 0..1600)
    const riders = []; // gears you can ride: { o, s, w, ph }
    const rideGear = (x, z, r, col, top = 0, dir = 1) => { const o = gear(r, 40, col), s = b.solid(o, { at: [x, top - 40, z], size: [r * 2 + 16, 40, r * 2 + 16], r: r + 8 }); riders.push({ o, s, w: dir * 55 / r, ph: riders.length * 1.3 }); return s; };
    rideGear(-370, 520, 120, C.copper, 12, 1); rideGear(390, 1390, 110, C.verd, 12, -1);
    // the cuckoo-clock village
    const cuckoos = [];
    [[-300, 300, 0], [300, 340, 1], [-470, 470, 2], [470, 560, 0], [-250, 760, 1], [280, 800, 2], [-480, 900, 0], [500, 980, 1], [-520, 1250, 2], [-300, 1420, 0], [520, 1220, 2]].forEach(([x, z, v], i) => {
      const ry = x < 0 ? PI / 2 : -PI / 2, s = 1.25 + (i % 3) * 0.12;
      b.prop(house(v), { at: [x, 0, z], ry, s, solid: [50, 62, 46] });
      if (i % 3 === 0) { const bd = b.add(bird(), { at: [x, 34 * s, z], rot: [0, ry, 0], s }); cuckoos.push({ o: bd, x, z, dx: Math.sin(ry), dz: Math.cos(ry), s, ph: i * 0.5 }); }
    });
    [[-150, 220], [150, 620], [-150, 940], [160, 1330], [-200, 1520]].forEach(([x, z]) => { b.prop(lampPost(), { at: [x, 0, z], s: 1.3, solid: 6 }); });
    b.lamp(C.gold, 1.4, 320, [-150, 70, 220]); b.lamp(C.gold, 1.4, 320, [160, 70, 1330]);
    for (let i = 0; i < 14; i++) { const sd = i % 2 ? 1 : -1, z = 80 + i * 118, x = sd * (560 + b.rnd() * 60), r = 50 + b.rnd() * 70, g = upGear(r, 16, [C.brass, C.copper, C.verd][i % 3]); g.rotation.y = PI / 2; b.prop(g, { at: [x, r * 0.7, z] }); }
    for (let i = 0; i < 9; i++) { const sd = i % 2 ? 1 : -1, z = 150 + i * 170; b.prop(coil(14, 40, i % 2 ? C.teal : C.brassL), { at: [sd * (430 + (i * 37) % 90), 0, z + 60], solid: 14 }); }
    // a clock-face plaza: its second hand sweeps round (jump it)
    const hands = []; // sweeping hands: { o, x, z, y, len, tail, per, fight }
    const plaza = (x, y, z, r, id) => {
      const g = k.grp({}, k.cyl(r, r, 8, C.cream, { at: [0, 4, 0], seg: 40, rough: 0.6 }), k.torus(r, 7, C.brass, { at: [0, 6, 0], rot: [PI / 2, 0, 0], ...BR }));
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, big = i % 3 === 0; g.add(k.box(big ? r * 0.05 : r * 0.028, 2, big ? r * 0.16 : r * 0.1, i === 0 ? C.red : C.ink, { at: [Math.sin(a) * r * 0.86, 8.6, Math.cos(a) * r * 0.86], rot: [0, a, 0], glow: i === 0 ? 1 : 0 })); }
      b.solid(k.bake(g), { at: [x, y - 4, z], size: [r * 2, 8, r * 2], r, id });
    };
    const hand = (x, y, z, len, tail, per, fight, col) => { const o = b.add(k.grp({}, k.box(18, 20, len + tail, col, { at: [0, 12, (len - tail) / 2], r: 4, glow: 0.7 }), k.cone(16, 40, col, { at: [0, 12, len + 12], rot: [PI / 2, 0, 0], glow: 0.7 }), k.cyl(26, 26, 26, C.brass, { at: [0, 13, 0], ...BR })), { at: [x, y, z] }); hands.push({ o, x, z, y, len: len + 24, tail, per, fight }); };
    plaza(0, 0, 1150, 230, 'plaza'); hand(0, 4, 1150, 205, 60, 7, false, C.red);
    // a piston lift to a ring of gems, and a steam spring
    b.platform({ at: [440, 14 - 300, 1060], to: [440, 170 - 300, 1060], size: [140, 300, 140], secs: 2, wait: 1.5, obj: k.bake(k.grp({}, k.box(140, 300, 140, C.copper, { at: [0, 150, 0], ...BR }), k.box(150, 16, 150, C.brassL, { at: [0, 293, 0], ...BR }))) });
    b.bounce(-400, 1130);
    // the wind-up gate and its bell (ARM BLASTERS)
    b.box(560, 300, 60, C.bronze, { at: [-390, 0, 1600], ...BR }); b.box(560, 300, 60, C.bronze, { at: [390, 0, 1600], ...BR });
    b.box(220, 300, 40, C.teal, { at: [0, 0, 1600], id: 'gate1', ...BR });
    b.prop(k.grp({}, k.box(1340, 44, 70, C.dark, { at: [0, 322, 0] }), k.box(60, 60, 30, C.dark, { at: [0, 372, -30] })), { at: [0, 0, 1600] });
    for (const sd of [-1, 1]) { const g = upGear(120, 22, C.brass); b.prop(g, { at: [sd * 360, 160, 1566] }); }
    b.add(k.grp({}, k.cone(48, 74, C.gold, { at: [0, 0, 0], glow: 0.9, rough: 0.3, metal: 0.6 }), k.ball(13, C.brassL, { at: [0, -40, 0], glow: 0.6 }), k.cyl(4, 4, 30, C.dark, { at: [0, 50, 0] })), { at: [0, 322, 1556], name: 'bellobj' });
    b.target('bell', { at: [0, 322, 1556], r: 75, needs: 'blaster' });
    b.lamp(C.gold, 1.6, 360, [0, 300, 1520]);

    // ---------------------------------------------------------------- 2. THE GEAR FIELDS (z 1740..3660)
    rideGear(0, 1955, 200, C.brass, 0, 1); rideGear(150, 2325, 150, C.copper, 0, -1); rideGear(-430, 2150, 160, C.verd, 0, -1);
    rideGear(0, 3190, 170, C.brassL, 0, 1); rideGear(-390, 3270, 150, C.copper, 0, -1);
    // the sleepy gear, jammed on its rail by a rusty bolt (SHIP MISSILES)
    b.solid(gear(130, 40, C.verd), { at: [560, -40, 3505], size: [276, 40, 276], r: 138, id: 'sleepy', name: 'sleepy' });
    b.prop(k.grp({}, k.box(1300, 18, 26, C.dark, { at: [100, -62, -60] }), k.box(1300, 18, 26, C.dark, { at: [100, -62, 60] })), { at: [0, 0, 3505] });
    b.add(k.grp({}, k.cyl(34, 34, 110, C.rust, { at: [0, 0, 0], seg: 10, rough: 0.9 }), k.cyl(56, 56, 30, '#7a3a20', { at: [0, 68, 0], seg: 6, rough: 0.9 }), k.ball(10, '#ff5a3a', { at: [0, 90, 0], glow: 1.6 })), { at: [290, -30, 3505], name: 'jamobj' });
    b.target('jam', { at: [290, 30, 3505], r: 85, needs: 'missile' });
    // the island and the great river of ticking chain
    const chain = k.grp({});
    for (let r = 0; r < 3; r++) for (let i = -22; i <= 22; i++) chain.add(k.torus(22, 6, r === 1 ? '#8a98a0' : '#6f7c84', { at: [i * 60, 0, (r - 1) * 68], rot: [i % 2 ? PI / 2 : 0.5, 0, 0], rough: 0.35, metal: 0.7 }));
    b.add(k.bake(chain), { at: [0, -8, 2750] });
    for (const sd of [-1, 1]) for (const z of [2560, 2940]) b.prop(lampPost(), { at: [sd * 300, 0, z], s: 1.3, solid: 6 });
    b.prop(house(1), { at: [-480, 0, 2940], ry: PI / 2, s: 1.3, solid: [50, 62, 46] }); b.prop(house(2), { at: [470, 0, 2560], ry: -PI / 2, s: 1.3, solid: [50, 62, 46] });
    for (let i = 0; i < 10; i++) { const sd = i % 2 ? 1 : -1, z = 1800 + i * 190, r = 70 + (i * 53) % 80, g = upGear(r, 18, [C.copper, C.brass, C.verd][i % 3]); g.rotation.y = PI / 2; b.prop(g, { at: [sd * (700 + (i * 29) % 50), 40 + r * 0.5, z] }); }

    // ---------------------------------------------------------------- 3. THE PENDULUM CANYON (z 3790..5000) and THE PISTON STAIRS
    const gates = []; // upright gears across the path with gaps that come round: { o, s, ph }
    const gateGear = (z, ph) => {
      const R = 400, r0 = 74, pts = [];
      for (let d = 0; d < 360; d += 3) { const gap = [270, 30, 150].some((cdeg) => Math.abs(((d - cdeg + 540) % 360) - 180) < 30), rr = gap ? r0 : R + (Math.floor(d / 9) % 2 ? 26 : 0), a = d * PI / 180; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      const o = b.add(k.grp({}, k.slab(pts, 46, C.copper, { bevel: 2, ...BR }), k.cyl(96, 96, 60, C.brass, { rot: [PI / 2, 0, 0], ...BR }), k.cyl(30, 30, 76, C.gold, { rot: [PI / 2, 0, 0], rough: 0.3, metal: 0.6 }), k.torus(330, 9, C.dark, {})), { at: [0, 230, z] });
      // the wall is what you see: three pieces that are resized every frame to leave open exactly where a gap is at the ground
      gates.push({ o, ph, s: [0, 1, 2].map(() => b.solid(null, { at: [0, 0, z], size: [840, 520, 50] })) });
    };
    gateGear(3920, 0); gateGear(4900, 1.1);
    const pends = []; // { o, z, ph }
    [4100, 4270, 4440].forEach((z, i) => {
      const o = b.add(k.grp({}, k.box(10, 380, 10, C.dark, { at: [0, -190, 0] }), k.cyl(46, 46, 26, C.gold, { at: [0, -380, 0], rot: [PI / 2, 0, 0], rough: 0.3, metal: 0.6, glow: 0.35 }), k.torus(46, 5, C.red, { at: [0, -380, 0], glow: 0.8 }), k.ball(14, C.brass, {})), { at: [0, 430, z] });
      b.prop(k.grp({}, k.box(860, 26, 30, C.dark, { at: [0, 446, 0] }), k.box(30, 460, 30, C.bronze, { at: [-380, 230, 0] }), k.box(30, 460, 30, C.bronze, { at: [380, 230, 0] })), { at: [0, 0, z] });
      pends.push({ o, z, ph: i / 3 });
    });
    const vents = []; // steam: { o, x, z, off }
    [[4610, 0], [4770, 1.5]].forEach(([z, off]) => { for (let i = -2; i <= 2; i++) { const x = i * 132; b.prop(k.grp({}, k.cyl(46, 56, 10, C.dark, { at: [0, 5, 0] }), k.cyl(34, 34, 3, '#1a1a1a', { at: [0, 10.5, 0] })), { at: [x, 0, z] }); const o = b.add(k.cyl(30, 46, 220, '#eafff8', { at: [0, 110, 0], opacity: 0.55, glow: 0.5, shadow: false }), { at: [x, 0, z] }); vents.push({ o, x, z, off }); } });
    for (let i = 0; i < 12; i++) { const sd = i % 2 ? 1 : -1, z = 3850 + i * 105, r = 60 + (i * 41) % 70, g = upGear(r, 18, [C.brass, C.verd, C.copper][i % 3]); g.rotation.y = PI / 2; b.prop(g, { at: [sd * 392, 130 + (i * 67) % 150, z] }); }
    for (let i = 0; i < 6; i++) { const sd = i % 2 ? 1 : -1; b.prop(pipe(420, i % 2 ? C.teal : C.copper), { at: [sd * 372, 40 + (i % 3) * 16, 4000 + i * 180] }); }
    // the court, the red button (MEGA STOMP) and the pistons
    b.add(k.grp({}, k.cyl(92, 100, 12, C.dark, { at: [0, 6, 0] }), k.cyl(74, 80, 16, C.red, { at: [0, 16, 0], glow: 0.7, rough: 0.4 })), { at: [0, 0, 5160], name: 'buttonobj' });
    b.target('button', { at: [0, 10, 5160], r: 95, needs: 'stomp' });
    const pistObj = () => k.bake(k.grp({}, k.box(200, 800, 200, C.copper, { at: [0, 400, 0], ...BR }), k.box(210, 22, 210, C.brassL, { at: [0, 790, 0], ...BR }), k.box(206, 14, 206, C.dark, { at: [0, 640, 0] }), k.box(206, 14, 206, C.dark, { at: [0, 480, 0] }), k.box(206, 14, 206, C.dark, { at: [0, 320, 0] })));
    for (let i = 0; i < 4; i++) b.platform({ id: 'pist' + i, at: [0, i * 160 - 800, 5420 + i * 210], to: [0, (i + 1) * 160 - 800, 5420 + i * 210], size: [200, 800, 200], secs: 2.2, wait: 1.4, phase: i % 2 ? 3.6 : 0, moving: false, obj: pistObj() });
    for (const sd of [-1, 1]) { b.prop(coil(20, 60, C.brassL), { at: [sd * 250, 0, 5100], solid: 20 }); b.prop(lampPost(), { at: [sd * 300, 0, 5300], s: 1.4, solid: 6 }); for (let i = 0; i < 4; i++) b.prop(pipe(500, i % 2 ? C.teal : C.brass), { at: [sd * (200 + i * 34), 60 + i * 150, 5900], ry: 0 }); }

    // ---------------------------------------------------------------- 4. THE GREAT CLOCK FACE (z 6160..8480, y 640)
    b.box(740, 300, 60, C.bronze, { at: [-480, FY0, 6600], ...BR }); b.box(740, 300, 60, C.bronze, { at: [480, FY0, 6600], ...BR });
    b.box(220, 300, 40, C.teal, { at: [0, FY0, 6600], id: 'gate2', ...BR });
    b.prop(k.box(1700, 44, 70, C.dark, { at: [0, 322, 0] }), { at: [0, FY0, 6600] });
    b.add(k.grp({}, k.box(96, 84, 34, C.gold, { at: [0, 0, 0], r: 8, glow: 0.5, rough: 0.3, metal: 0.6 }), k.torus(34, 9, '#c8d0d8', { at: [0, 46, 0], arc: PI, rough: 0.3, metal: 0.7 }), k.cyl(9, 9, 4, C.ink, { at: [0, 6, 18], rot: [PI / 2, 0, 0] }), k.box(6, 22, 4, C.ink, { at: [0, -10, 18] })), { at: [0, FY0 + 140, 6566], name: 'lockobj' });
    b.target('lock', { at: [0, FY0 + 140, 6566], r: 85, needs: 'firebird' });
    plaza(0, FY0, FZ, FR, 'face');
    hand(0, FY, FZ, 600, 160, 9, true, C.red);
    const bigHand = b.add(k.grp({}, k.cone(34, 90, C.gold, { at: [0, 40, FR + 40], rot: [-PI / 2, 0, 0], glow: 1.6 }), k.ball(22, C.gold, { at: [0, 40, FR + 100], glow: 2 })), { at: [0, FY0, FZ] });
    b.prop(k.grp({}, k.box(70, 150, 40, C.dark, { at: [0, 75, 0] }), k.box(14, 90, 8, C.gold, { at: [-18, 90, -22], rot: [0, 0, 0.3], glow: 1.4 }), k.box(14, 90, 8, C.gold, { at: [-2, 90, -22], rot: [0, 0, -0.3], glow: 1.4 }), k.box(10, 90, 8, C.gold, { at: [14, 90, -22], glow: 1.4 }), k.box(10, 90, 8, C.gold, { at: [28, 90, -22], glow: 1.4 })), { at: [0, FY0, FZ + FR + 110] }); // the XII stone
    b.solid(k.bake(k.grp({}, k.cyl(70, 76, 18, C.brass, { at: [0, 9, 0], ...BR }), k.torus(54, 5, C.dark, { at: [0, 18, 0], rot: [PI / 2, 0, 0] }))), { at: [0, FY, FZ], size: [140, 18, 140], r: 70 });
    b.add(k.grp({}, coil(46, 120, C.brassL), k.cyl(62, 62, 12, C.red, { at: [0, 126, 0], glow: 0.9, rough: 0.4 }), k.cyl(40, 40, 3, '#ffffff', { at: [0, 133, 0], glow: 1.2 })), { at: [0, FY - 150, FZ], name: 'spring' });
    b.trigger('spring', { at: [0, FZ], r: 125 }, { y0: 560 }).on = false;
    // the rim of the plateau and the great clock tower (a landmark you can see from the start)
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.26, x = Math.sin(a) * 800, z = FZ + Math.cos(a) * 830; if (z < 6700 || Math.abs(x) < 150) continue; const g = upGear(150, 26, [C.copper, C.brass, C.verd][i % 3]); g.rotation.y = a; b.prop(g, { at: [x, FY0 + 80, z] }); }
    b.prop(k.grp({}, k.box(220, 620, 220, C.bronze, { at: [0, 310, 0], ...BR }), k.box(250, 30, 250, C.dark, { at: [0, 630, 0] }), k.cone(170, 200, C.teal, { at: [0, 745, 0], seg: 4, rot: [0, PI / 4, 0] }), k.ball(20, C.gold, { at: [0, 860, 0], glow: 2 }),
      k.cyl(92, 92, 8, C.cream, { at: [0, 470, -112], rot: [PI / 2, 0, 0], glow: 1.1 }), k.torus(92, 8, C.brass, { at: [0, 470, -116] }), k.box(8, 70, 5, C.ink, { at: [0, 500, -120] }), k.box(50, 8, 5, C.ink, { at: [22, 470, -120] })), { at: [0, FY0, 8340], solid: [220, 620, 220] });
    for (const sd of [-1, 1]) { b.prop(lampPost(), { at: [sd * 180, FY0, 6330], s: 1.5, solid: 6 }); b.prop(lampPost(), { at: [sd * 180, FY0, 6760], s: 1.5, solid: 6 }); b.prop(coil(24, 70, C.teal), { at: [sd * 420, FY0, 6400], solid: 24 }); }
    b.lamp(C.gold, 1.6, 420, [0, FY0 + 120, 6500]); b.lamp(C.glowT, 1.4, 600, [0, FY0 + 160, FZ]); b.lamp(C.gold, 1.6, 500, [0, FY0 + 200, FZ + FR + 60]);

    // ---------------------------------------------------------------- gems, hearts, checkpoints, a spawn point for every part
    b.gemLine([0, 160], [0, 700], 8); b.gemRing(0, 50, 1150, 150, 8); b.gemLine([0, 1400], [0, 1540], 3);
    b.gemRing(-370, 58, 520, 60, 3); for (let i = 0; i < 3; i++) b.gem(-400, 150 + i * 70, 1130);
    b.gemRing(440, 240, 1060, 44, 4);
    b.gemRing(0, 46, 1955, 120, 6); b.gemRing(150, 46, 2325, 85, 4); b.gemRing(-430, 46, 2150, 90, 5);
    b.gemLine([-250, 32, 2750], [250, 32, 2750], 6); b.gemRing(0, 46, 3190, 100, 5); b.gemRing(-390, 46, 3270, 80, 4); b.gemLine([0, 46, 3440], [0, 46, 3570], 3);
    b.gemLine([0, 3780], [0, 3880], 3); b.gemLine([0, 3980], [0, 4060], 3); b.gemLine([0, 4160], [0, 4390], 4); b.gemLine([0, 4500], [0, 4560], 2); b.gemLine([0, 4680], [0, 4720], 2); b.gemLine([0, 4950], [0, 5080], 3);
    for (let i = 0; i < 4; i++) b.gem(0, (i + 1) * 160 + 50, 5420 + i * 210);
    b.gemLine([0, 6230], [0, 6500], 5); b.gemRing(0, FY + 46, FZ, 470, 12);
    b.heart(-430, 60, 2150); b.heart(-200, 56, 3730); b.heart(210, 56, 5080); b.heart(-240, FY0 + 56, 6360); b.heart(240, FY0 + 56, 6360); b.heart(-390, 60, 3270);
    b.checkpoint(-180, 1700); b.checkpoint(-260, 2570); b.checkpoint(190, 3720); b.checkpoint(-210, 5060); b.checkpoint(0, 6300);

    // ---------------------------------------------------------------- bad guys
    /** Wind-up soldiers run down and stop, then wind up again. */
    const windBrain = (f, w, dt, still) => { if (still) { f.vx = 0; f.vz = 0; return 'idle'; } const ph = f.t % 9.5; if (ph < 6) { f.harmless = false; return w.brain(f, dt); } f.vx = 0; f.vz = 0; f.harmless = ph < 8.7; return ph < 8.7 ? 'stun' : 'attack'; };
    const cog = (x, z) => b.foe('cog', x, z, { hp: 8 }), bat = (x, z) => b.foe('clockbat', x, z, { hp: 6 }), wind = (x, z) => b.foe('windup', x, z, { hp: 14, brain: windBrain });
    cog(-120, 420); cog(160, 760); cog(-220, 1000); cog(240, 1300); wind(0, 880); wind(-160, 1420); wind(170, 1480); bat(100, 600);
    bat(0, 1955); bat(150, 2325); cog(-200, 2580); cog(220, 2900); wind(0, 2920); bat(0, 3190); bat(-390, 3270);
    bat(-120, 4010); bat(140, 4350); bat(0, 4690); cog(-150, 5020); wind(140, 5230); wind(-160, 5250);
    cog(-300, 6420); cog(300, 6460); wind(-140, 6480); wind(150, 6500);

    // ---------------------------------------------------------------- TIME TERRY (the story wakes him)
    const HN = 80, hist = new Float32Array(HN * 3); let hi = 0, hc = 0, hT = 0;
    const SEQ = [['freeze', 'rewind'], ['freeze', 'copies', 'rewind'], ['copies', 'freeze', 'rewind']], SHOOT = [2.2, 1.7, 1.3];
    const endCopies = (w) => { for (const q of w.foes) if (!q.dead && q.group === 'copies') w.cmd('foeGone', [q.id]); };
    const copyBrain = (lag) => (c, w, dt, still) => { // a copy of Terry that does what he did `lag` seconds ago
      const n = Math.min(hc - 1, Math.round(lag * 20)); if (n < 0) return 'idle';
      const j = ((hi - 1 - n) % HN + HN) % HN; c.x = hist[j * 3]; c.z = hist[j * 3 + 1]; c.ry = hist[j * 3 + 2]; c.y = FY; c.vx = c.vz = 0; return still ? 'idle' : 'walk';
    };
    const terryBrain = (f, w, dt, still) => {
      const D = f.data;
      if (still || D.beaten) { f.vx = 0; f.vz = 0; return D.beaten ? 'stun' : 'idle'; }
      const tp = w.nearestPlayer(f.x, f.z); if (!tp) return 'idle';
      const p = tp.p, dx = p.x - f.x, dz = p.z - f.z, d = tp.d || 1, ph = D.phase || 1;
      hT -= dt; if (hT <= 0) { hT = 0.05; hist[hi * 3] = f.x; hist[hi * 3 + 1] = f.z; hist[hi * 3 + 2] = f.ry; hi = (hi + 1) % HN; hc = Math.min(HN, hc + 1); }
      const copies = w.foes.some((q) => !q.dead && q.group === 'copies');
      // his own clock chimes when the big pointer passes twelve: he is dizzy, and every hit counts double
      const lap = Math.floor((w.t - (w.clockT0 || 0)) / BIG);
      if (lap !== D.lap) {
        D.lap = lap;
        if (lap > 0) { if (D.slowOn) { D.slowOn = false; w.cmd('custom', ['slow', [1]]); w.cmd('look', [LOOK, 0.6]); } D.mode = 'chase'; D.mt = 5; D.weak = w.t + 5; f.stun = 5; f.shield = false; f.vx = f.vz = 0; w.cmd('sfx', ['u_checkpoint']); w.cmd('toast', ["DING DONG! TERRY'S CLOCK IS CHIMING: HIT HIM NOW!", 3]); w.cmd('flash', [[f.x, f.y + 150, f.z], '#ffe14d', 3, 600, 0.6]); return 'stun'; }
      }
      f.shield = copies && D.mode === 'copies';
      D.mt -= dt; D.shoot -= dt; D.atk = Math.max(0, (D.atk || 0) - dt);
      let tx = 0, tz = 0, sp = 0, act = 'walk', face = Math.atan2(dx, dz);
      const throwHand = () => { D.shoot = SHOOT[ph - 1]; D.atk = 0.9; D.thr = 0.45; }; // 'cast': his arm throws 0.45 s after it starts
      if (D.thr > 0 && (D.thr -= dt) <= 0) w.foeShoot(f, p, { model: 'shot_hand', speed: 380 + ph * 40, r: 12, color: '#ffe14d', life: 3 });
      if (d > 1500) { tx = -f.x; tz = FZ + 200 - f.z; sp = Math.hypot(tx, tz) > 30 ? 90 : 0; D.mt = Math.max(D.mt, 3); face = Math.atan2(tx, tz); }
      else if (D.mode === 'freeze') { // TICK... TOCK... STOP: the Titan is slowed for a moment
        if (D.mt <= 3.4 && !D.slowOn && !D.slowDone) { D.slowOn = true; D.slowDone = true; w.cmd('custom', ['slow', [0.4]]); w.cmd('look', [FROZEN, 0.3]); w.cmd('sfx', ['u_lever']); w.cmd('toast', ['TIME STOP! THE TITAN IS SLOW: KEEP JUMPING THE HAND', 2.6]); }
        if (D.slowOn) { tx = dx; tz = dz; sp = d > 150 ? 55 : 0; } else act = 'fold';
        if (D.mt <= 0) { D.slowOn = false; w.cmd('custom', ['slow', [1]]); w.cmd('look', [LOOK, 0.8]); D.mode = 'chase'; D.mt = 7; }
      } else if (D.mode === 'rewind') { // he winds himself back: a little health returns unless a stomp stops it
        f.hp = Math.min(f.maxHp, f.hp + 14 * dt); face = f.ry - dt * 7; act = 'fold'; w.hudKey = '';
        if ((D.fx = (D.fx || 0) - dt) <= 0) { D.fx = 0.35; w.cmd('burst', [[f.x, f.y + 120, f.z], { n: 10, colors: ['#6ff0e0', '#ffffff'], speed: 160, life: 0.5, size: 12 }]); }
        if (D.mt <= 0) { D.mode = 'chase'; D.mt = 6; }
      } else if (D.mode === 'copies') { // he runs round the face with two copies one and two seconds behind
        const a = Math.atan2(f.x, f.z - FZ) + 0.5, gx = Math.sin(a) * 400, gz = FZ + Math.cos(a) * 400; tx = gx - f.x; tz = gz - f.z; sp = 230; face = Math.atan2(tx, tz);
        if (D.shoot <= 0) throwHand();
        if (!copies) { D.mode = 'chase'; D.mt = 6; f.shield = false; f.stun = 1.5; w.cmd('toast', ['NO MORE COPIES! HIS SHIELD IS DOWN', 2.2]); }
        else if (D.mt <= 0) { endCopies(w); f.shield = false; D.mode = 'chase'; D.mt = 6; }
      } else { // chase: keep a little way off and throw clock hands
        if (d > 400) { tx = dx; tz = dz; sp = 70 + ph * 25; } else if (d < 250) { tx = -dx; tz = -dz; sp = 60; } else { tx = -dz; tz = dx; sp = 45; }
        if (D.shoot <= 0) throwHand();
        if (D.mt <= 0) {
          const seq = SEQ[ph - 1]; let m = seq[D.si++ % seq.length];
          if (m === 'rewind' && f.hp > f.maxHp - 40) m = 'none';
          if (m === 'freeze') { D.mode = 'freeze'; D.mt = 4.8; D.slowDone = false; w.cmd('toast', ['TICK... TOCK...', 1.4]); }
          else if (m === 'rewind') { D.mode = 'rewind'; D.mt = 3.2; w.cmd('toast', ['TERRY IS REWINDING HIS HEALTH! MEGA STOMP NEXT TO HIM TO STOP IT', 3]); w.cmd('sfx', ['u_portal']); }
          else if (m === 'copies') {
            D.mode = 'copies'; D.mt = 13; hc = 0;
            for (let i = 1; i <= 2; i++) { const c = w.cmd('foe', ['terry', f.x, f.z, { id: 'tc' + (D.cn = (D.cn || 0) + 1), hp: 16, s: 0.8, group: 'copies', y: FY, def: { boss: false, gems: 0, stomp: true } }]); if (c) { c.brain = copyBrain(i); c.pinned = true; } }
            w.cmd('toast', ['COPIES! THEY ARE A SECOND BEHIND HIM. POP THE COPIES TO BREAK HIS SHIELD', 3.2]); w.cmd('sfx', ['u_morph']);
          } else D.mt = 3;
        }
      }
      // stay on the clock face
      const cx = f.x, cz = f.z - FZ, cr = Math.hypot(cx, cz); if (cr > 560 && d <= 1500) { tx = -cx; tz = -cz; sp = Math.max(sp, 90); }
      const l = Math.hypot(tx, tz) || 1; f.vx = tx / l * sp; f.vz = tz / l * sp;
      f.ry += adiff(f.ry, face) * Math.min(1, dt * 6);
      return D.atk > 0 ? 'cast' : sp > 5 ? act : act === 'walk' ? 'idle' : act;
    };
    const terry = b.foe('terry', 0, FZ + 230, { id: 'terry', hp: 700, y: FY, ry: PI, asleep: true, brain: terryBrain, data: { mode: 'chase', mt: 6, shoot: 2, si: 0, phase: 1, lap: 0, weak: -1 } });
    terry.onHit = (f, dmg, o) => {
      const D = f.data;
      if (!D.beaten) {
        if (b.t < D.weak && !o.wave) f.hp -= dmg;
        if (D.mode === 'rewind' && o.P && o.P.kind === 'stomp') { D.mode = 'chase'; D.mt = 6; f.stun = 2.5; b.cmd('toast', ['REWIND STOPPED!', 2]); b.cmd('sfx', ['u_explode']); }
      }
      if (f.hp <= 1) { f.hp = 1; if (!D.beaten) { D.beaten = true; f.shield = true; f.harmless = true; f.vx = f.vz = 0; } }
    };

    // ---------------------------------------------------------------- triggers (each as wide as the whole path: they cannot be flown round)
    const strip = (id, z0, z1, o) => b.trigger(id, { box: [-1100, z0, 1100, z1] }, o);
    strip('plaza', 880, 960); strip('gatezone', 1330, 1420); strip('fields', 1640, 1740); strip('island', 2500, 2580); strip('jamzone', 2880, 3000);
    strip('canyon', 3660, 3760); strip('court', 4990, 5080); strip('top', 6170, 6300, { y0: 560 }); strip('face', 6850, 8600, { y0: 560 });

    // ---------------------------------------------------------------- everything that moves on the beat
    const OA = [0, 0, 0], OB = [0, 0, 0];
    b.tick((t, dt) => {
      let i, j, p;
      const ps = b.players, slow = b.clockSlow || 1, beat = t % 1, tock = Math.floor(t) + Math.min(1, beat * 2);
      for (j = 0; j < ps.length; j++) ps[j].speedK = slow;
      // gears you ride: they carry whoever stands on them round their middle
      for (i = 0; i < riders.length; i++) {
        const g = riders[i], da = g.w * dt; g.o.rotation.y = g.w * t + g.ph;
        const cs = Math.cos(da), sn = Math.sin(da);
        for (j = 0; j < ps.length; j++) { p = ps[j]; if (p.gunner || !p.onFloor || p.floorS !== g.s) continue; const dx = p.x - g.s.x, dz = p.z - g.s.z; p.x = g.s.x + dx * cs + dz * sn; p.z = g.s.z - dx * sn + dz * cs; p.ry += da; }
      }
      for (i = 0; i < farSpin.length; i += 2) farSpin[i].rotation.y = t * farSpin[i + 1];
      for (i = 0; i < stars.length; i++) stars[i].scale.setScalar((Math.floor(t + i * 0.37) % 2) ? 1 : 0.45);
      for (i = 0; i < cuckoos.length; i++) { const c = cuckoos[i], q = (t + c.ph) % 4, out = q < 0.5 ? Math.sin(q * TAU) : 0; c.o.position.x = c.x + c.dx * (18 + out * 16) * c.s; c.o.position.z = c.z + c.dz * (18 + out * 16) * c.s; }
      // the river of chain ticks along and drags you with it
      chain.position.x = (tock * 60) % 60;
      if (beat < 0.5) for (j = 0; j < ps.length; j++) { p = ps[j]; if (!p.gunner && p.onFloor && p.z > 2640 && p.z < 2860 && p.y < -5) p.x += 120 * dt; }
      // sweeping hands: jump them
      for (i = 0; i < hands.length; i++) {
        const h = hands[i], a = (h.fight ? t - b.clockT0 : t) * TAU / h.per; h.o.rotation.y = a;
        if (h.fight && !b.clockFight) continue;
        const sx = Math.sin(a), cz = Math.cos(a);
        for (j = 0; j < ps.length; j++) { p = ps[j]; if (p.gunner || p.y > h.y + 24) continue; const rx = p.x - h.x, rz = p.z - h.z, al = rx * sx + rz * cz; if (al < -h.tail || al > h.len) continue; if (Math.abs(rx * cz - rz * sx) < 9 + p.r * 0.65) b.hurt(p, p.x - cz * 30 * Math.sign(rx * cz - rz * sx || 1), p.z + sx * 30 * Math.sign(rx * cz - rz * sx || 1)); }
      }
      bigHand.rotation.y = (t - b.clockT0) * TAU / BIG;
      // upright gears: the gap comes round
      for (i = 0; i < gates.length; i++) {
        const g = gates[i], a = t * TAU / 18 + g.ph; g.o.rotation.z = a;
        let n = 0, start = -420, m = 0;
        for (j = 0; j < 3; j++) { const c = ((a + j * TAU / 3 + PI) % TAU + TAU) % TAU - PI, lo = c - 0.5236, hi = c + 0.5236; if (hi <= -1.2 || lo >= 1.2) continue; OA[n] = 230 * Math.tan(Math.max(lo, -1.2)) + 14; OB[n] = 230 * Math.tan(Math.min(hi, 1.2)) - 14; if (OB[n] > OA[n]) n++; }
        if (n === 2 && OA[0] > OA[1]) { const ta = OA[0], tb = OB[0]; OA[0] = OA[1]; OB[0] = OB[1]; OA[1] = ta; OB[1] = tb; }
        for (j = 0; j <= n; j++) { const end = j < n ? Math.min(420, OA[j]) : 420; if (end - start > 6) { const s = g.s[m++]; s.on = true; s.x = (start + end) / 2; s.hw = (end - start) / 2; } if (j < n) start = Math.max(start, OB[j]); }
        for (; m < 3; m++) g.s[m].on = false;
      }
      // pendulums
      for (i = 0; i < pends.length; i++) {
        const pd = pends[i], th = 0.72 * Math.sin(TAU * (t / 3.2 + pd.ph)), bx = Math.sin(th) * 380, by = 430 - Math.cos(th) * 380; pd.o.rotation.z = th;
        for (j = 0; j < ps.length; j++) { p = ps[j]; if (!p.gunner && Math.abs(p.x - bx) < 64 && Math.abs(p.z - pd.z) < 38 && p.y < by + 46 && p.y + 96 > by - 46) b.hurt(p, bx, pd.z); }
      }
      // steam
      for (i = 0; i < vents.length; i++) {
        const v = vents[i], q = (t + v.off) % 3, on = q < 1.2, warn = q > 2.6;
        v.o.visible = on || warn; v.o.scale.set(warn ? 0.5 : 1, on ? 0.7 + Math.min(0.3, q) + Math.sin(t * 30 + i) * 0.04 : 0.12, warn ? 0.5 : 1);
        if (on) for (j = 0; j < ps.length; j++) { p = ps[j]; if (!p.gunner && p.y < 210 && Math.abs(p.z - v.z) < 60 && Math.abs(p.x - v.x) < 60) b.hurt(p, v.x, v.z - 40); }
      }
    });
  },

  async script(sc) {
    const w = sc.w, T = w.ids.get('terry'); let at = 0;
    const go = (n, text, target) => { if (n >= at) { at = n; sc.guide(text, target); } };

    let onFace = false; sc.on('enter:face', () => { onFace = true; });
    sc.on('enter:plaza', () => sc.toast('JUMP OVER THE SWEEPING HAND!', 3));
    sc.on('enter:gatezone', () => { if (at < 2) sc.toast('SWAP TO THE ARM BLASTERS AND SHOOT THE GOLD BELL', 3.4); go(1, 'THE GATE IS WOUND DOWN: BLAST THE BELL TO WAKE IT (ARM BLASTERS)', 'bell'); });
    sc.on('hit:bell', async () => {
      sc.sfx('u_ready'); sc.burst([0, 322, 1556], { n: 30, colors: ['#ffe14d', '#ffffff'], speed: 200, life: 0.7, size: 12 }); sc.toast('DING! THE GATE WAKES UP', 2.2); sc.sfx('u_door');
      go(2, 'CROSS THE GEAR FIELDS', [0, 0, 1760]); await sc.move('gate1', [0, -320, 1600], 2);
    });
    sc.on('enter:fields', async () => {
      sc.banner('THE GEAR FIELDS', 'RIDE THE TURNING GEARS');
      go(3, 'RIDE THE TURNING GEARS ACROSS THE GAP', [0, 0, 2540]);
      await sc.say([['gust', 'The gears turn. Stand on one and it carries you round.'], ['shine', 'Wait for the next gear to come close. Then jump!']]);
    });
    sc.on('enter:island', () => go(4, 'CROSS THE RIVER OF TICKING CHAIN', [0, 0, 2940]));
    sc.on('enter:jamzone', () => { if (at < 6) sc.toast('SWAP TO THE SHIP MISSILES AND FIRE AT THE RUSTY BOLT', 3.4); go(5, 'A RUSTY BOLT JAMS THE SLEEPY GEAR: FIRE SHIP MISSILES AT IT', 'jam'); });
    sc.on('hit:jam', async () => {
      sc.sfx('u_explode'); sc.burst([290, 30, 3505], { n: 40, colors: ['#ff8a1c', '#9a4a2a', '#ffffff'], speed: 240, life: 0.8, size: 14, grav: 200 }); sc.remove('jamobj');
      sc.toast('THE SLEEPY GEAR ROLLS INTO PLACE!', 2.4); go(6, 'RIDE ACROSS TO THE PENDULUM CANYON', [0, 0, 3700]); await sc.move('sleepy', [0, -40, 3505], 2.5);
    });
    sc.on('enter:canyon', async () => {
      sc.banner('THE PENDULUM CANYON', 'TIME YOUR RUN');
      go(7, 'WALK THROUGH THE GAPS OF THE GREAT GEARS. RUN WHEN THE PENDULUMS SWING AWAY', [0, 0, 5040]);
      await sc.say([['icy', 'Pendulums! Run when they swing away from you.'], ['boulder', 'And do not stand on the steam. It tickles. A lot.']]);
    });
    sc.on('enter:court', () => { if (at < 9) sc.toast('SWAP TO THE MEGA STOMP AND STOMP NEXT TO THE RED BUTTON', 3.4); go(8, 'THE PISTONS ARE ASLEEP: MEGA STOMP THE RED BUTTON', 'button'); });
    sc.on('hit:button', () => {
      sc.sfx('u_lever'); sc.shake(6, 0.5); sc.toast('THE PISTON STAIRS WAKE UP! STEP ACROSS WHEN TWO ARE LEVEL', 3.4);
      sc.move('buttonobj', [0, -10, 5160], 0.3); for (let i = 0; i < 4; i++) sc.plat('pist' + i, true);
      go(9, 'RIDE THE PISTON STAIRS UP TO THE GREAT CLOCK FACE', [0, FY0, 6240]);
    });
    sc.on('enter:top', () => { sc.banner('THE GREAT CLOCK FACE', 'LAIR OF TIME TERRY'); if (at < 11) sc.toast('SWAP TO THE FIREBIRD AND LAUNCH IT AT THE PADLOCK', 3.4); go(10, 'A GIANT PADLOCK: ONLY THE FIREBIRD CAN MELT IT', 'lock'); });
    sc.on('hit:lock', async () => {
      sc.sfx('u_explode'); sc.burst([0, FY0 + 140, 6566], { n: 40, colors: ['#ff7a1c', '#ffe14d', '#ffffff'], speed: 240, life: 0.8, size: 14 }); sc.remove('lockobj'); sc.sfx('u_door');
      go(11, 'WALK ONTO THE GREAT CLOCK FACE', [0, FY0, 7000]); await sc.move('gate2', [0, FY0 - 320, 6600], 2);
    });

    // ---- arrival
    await sc.wait(1.2);
    await sc.say([
      ['electro', 'A whole universe made of CLOCKWORK! Gears! Springs! I love it here!'],
      ['inferno', 'Only one thing here can throw the Titan to the next universe: the GREAT SPRING.'],
      ['water', 'It sits in the middle of the Great Clock Face. See that clock tower, far away?'],
      ['boulder', 'Even my feet are ticking.'],
    ]);
    go(0, 'FOLLOW THE GEMS ACROSS THE BRASS PLAINS', [0, 0, 1380]);

    // ---- TIME TERRY
    await sc.until(() => onFace); at = 12;
    sc.guide(null);
    await sc.cam({ pos: [280, FY + 210, FZ - 240], look: [0, FY + 120, FZ + 230], secs: 1.6, hold: 0.4 });
    sc.music('uni_boss');
    await sc.say([
      ['terry', 'TICK. TOCK. Visitors! I have not had visitors in nine hundred years.', 'TIME TERRY'],
      ['water', 'Time Terry?! What are you doing in THIS universe?'],
      ['terry', 'I made myself MASTER OF THE CLOCK. Every gear here listens to me.', 'TIME TERRY'],
      ['terry', 'Only the gears, though. They are not great talkers.', 'TIME TERRY'],
      ['inferno', 'We just need the Great Spring. Then we are gone.'],
      ['terry', 'Gone? Already? NO! Stay and play. I will stop the clock so you can never leave!', 'TIME TERRY'],
    ]);
    sc.camBack();
    sc.boss('terry', 'TIME TERRY'); w.cmd('foeSet', ['terry', { asleep: false }]); sc.custom('fight', 1);
    sc.guide('BEAT TIME TERRY! JUMP THE RED HAND. HIT HIM WHEN HIS CLOCK CHIMES', 'terry');
    await sc.until(() => T.hp <= T.maxHp * 0.66 || T.data.beaten);
    if (!T.data.beaten) {
      await sc.say([['terry', 'Wait, wait. I was winning a second ago! Time for some help... from ME.', 'TIME TERRY'], ['polly', 'He is making copies of himself! They do everything one second late!']]);
      T.data.phase = 2; T.data.mt = 1.5; T.data.si = 1;
    }
    await sc.until(() => T.hp <= T.maxHp * 0.33 || T.data.beaten);
    if (!T.data.beaten) {
      await sc.say([['terry', 'My copies never laugh at my jokes. They only tell them again. Late.', 'TIME TERRY'], ['plant', 'Oh. That is a little bit sad, Terry.'], ['terry', 'I AM NOT SAD. I am BUSY. Tick tock!', 'TIME TERRY']]);
      T.data.phase = 3; T.data.mt = 2;
    }
    await sc.until(() => T.data.beaten);

    // ---- he gives up for good, and winds the Great Spring himself
    sc.custom('fight', 0); sc.custom('slow', 1); sc.look(LOOK, 0.8); sc.boss(null);
    for (const q of w.foes) if (!q.dead && q.group === 'copies') w.cmd('foeGone', [q.id]);
    w.cmd('foeSet', ['terry', { asleep: true, harmless: true, shield: true, sleepAct: 'stun' }]);
    sc.guide(null); sc.sfx('u_boss_down'); sc.shake(8, 0.8); sc.music('uni_clock');
    await sc.wait(1);
    await sc.say([
      ['terry', "TIME'S UP... FOR ME.", 'TIME TERRY'],
      ['terry', 'You jumped every hand. Nobody ever stays long enough to do that.', 'TIME TERRY'],
      ['shine', 'You could just ASK people to visit, you know.'],
      ['terry', '...Is that allowed?', 'TIME TERRY'],
      ['electro', 'Your clock is the best machine I have ever seen. I will send you postcards!'],
      ['terry', 'Postcards. With STAMPS. All right. Stand back: I will wind the Great Spring MYSELF.', 'TIME TERRY'],
    ]);
    w.cmd('foeSet', ['terry', { sleepAct: 'walk' }]);
    { const sx = T.x, sz = T.z, tx = 0, tz = FZ + 200, n = Math.max(0.5, Math.hypot(tx - sx, tz - sz) / 260); let q = 0, last = w.t; await sc.until(() => { q += (w.t - last) / n; last = w.t; const e = Math.min(1, q); T.x = sx + (tx - sx) * e; T.z = sz + (tz - sz) * e; T.y = FY; T.ry = e < 1 ? Math.atan2(tx - sx, tz - sz) : PI; return e >= 1; }); }
    w.cmd('foeSet', ['terry', { sleepAct: 'fold', ry: PI }]);
    await sc.cam({ pos: [330, FY + 230, FZ - 330], look: [0, FY + 70, FZ + 60], secs: 1.2 });
    for (let i = 0; i < 3; i++) { sc.sfx('u_lever'); sc.shake(4, 0.3); sc.burst([0, FY + 20, FZ], { n: 16, colors: ['#ffe14d', '#6ff0e0'], speed: 150, life: 0.6, size: 10, up: 60 }); await sc.wait(0.6); }
    sc.sfx('u_transform'); await sc.move('spring', [0, FY + 14, FZ], 1.8);
    w.cmd('foeSet', ['terry', { sleepAct: 'idle' }]);
    await sc.say([['terry', 'Nine hundred turns. One for every lonely year. Now GO, before I get all drippy.', 'TIME TERRY'], ['gust', 'Goodbye, Terry! We will write!']]);
    sc.camBack();
    sc.enable('spring', true);
    sc.guide('STEP ON THE GREAT SPRING!', [0, FY, FZ]);
    await sc.event('enter:spring');
    sc.guide(null); sc.toast('BOIIING!', 2); sc.sfx('u_jump');
    sc.launch(['#ffe14d', '#6ff0e0', '#ffffff']);
    await sc.wait(2.5);
    sc.done();
  },
};
