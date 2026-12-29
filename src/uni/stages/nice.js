// Stage 3: THE LEAGUE OF NICENESS. Octavia swatted the starship into another universe: the nicest place there is.
// The ship is broken. PATCH can mend it, but he needs four things, one from each corner of the world:
//   the HEART GARDEN (Sunny, kindness hearts), BUBBLE BAY (Bubble Bea, bubbles), the ECHO DRUMS (Hum, sound) and the
//   CLANK YARD (Clink, magnets). They can be fetched in any order; a big INKBRUTE swallows whichever part is left last.
// Then STAR HILL (Patch mends the bridge), the map of TEN UNIVERSES and the plan, the mending of the ship, and off we go.
import { MODELS, FOES } from '../models.js';
import { gfx } from '../gfx.js';
import { ui } from '../ui.js';

const G0 = 12, LX = -880, LZ = 640, LS = 370, PI = Math.PI;
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const FLATS = [[0, -200, 180, 320], [0, -1000, 120, 240], [-950, -250, 300, 400], [1000, -380, 400, 500], [920, 760, 380, 470]];
const heartF = (x, z) => { const X = (x - LX) / LS, Y = (z - LZ) / LS, a = X * X + Y * Y - 1; return a * a * a - X * X * Y * Y * Y; };
function H(x, z) {
  let y = 18 + 13 * Math.sin(x * 0.0042 + 0.8) * Math.cos(z * 0.0037 - 0.4) + 6 * Math.sin(x * 0.011 + z * 0.008);
  for (const f of FLATS) { const d = Math.hypot(x - f[0], z - f[1]); if (d < f[3]) y += (G0 - y) * (1 - sm(f[2], f[3], d)); }
  const dh = Math.hypot(x, z - 520); if (dh < 330) y += (150 - y) * (1 - sm(60, 330, dh));
  const e = Math.max(Math.abs(x) - 1300, -1180 - z, z - 1400); if (e > 0) y += sm(0, 300, e) * 260 + Math.sin(x * 0.02) * Math.cos(z * 0.017) * 30 * sm(0, 200, e);
  const f = heartF(x, z); if (f < 0.5) { y += (8 - y) * (1 - sm(0, 0.5, f)); if (f < 0) y += (-40 - y) * Math.min(1, -f * 6); }
  if (Math.hypot(x, z - 1090) < 230) y = 150;
  return y;
}
const ROADS = [[0, -940, 0, -360], [-150, -220, -680, -250], [-700, -150, -420, 560], [-420, 560, -200, 200], [-200, 200, 200, 200], [200, 200, 600, 540], [640, 480, 700, -200], [680, -250, 150, -220], [0, -40, 0, 440]];
function road(x, z) {
  for (const r of ROADS) { const dx = r[2] - r[0], dz = r[3] - r[1], l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - r[0]) * dx + (z - r[1]) * dz) / l2)), d = Math.hypot(x - r[0] - dx * t, z - r[1] - dz * t); if (d < 24) return Math.floor(t * Math.sqrt(l2) / 30) % 2 ? 1 : 2; }
  return 0;
}

// ---- the locals: NICELINGS, polite gumdrops (variant 6: PROFESSOR TWINKLE, the star keeper)
const NCOL = ['#ffb0cc', '#a8e4ff', '#fff0a0', '#c8b8ff', '#b8f0c0', '#ffd0a0', '#e8e0ff'];
if (!MODELS.niceling) MODELS.niceling = { size: [20, 24, 20], make(k, a = {}) {
  const v = a.variant || 0, c = NCOL[v % 7], root = k.grp(), body = k.grp();
  body.add(k.lathe([[0, 0], [8.5, 1], [9.6, 7], [7.6, 15], [3.6, 20.5], [0, 22]], c, { seg: 14, rough: 0.45 }));
  for (const s of [-1, 1]) body.add(k.ball(2.3, '#ffffff', { at: [s * 3.2, 13, 6.6], seg: 10 }), k.ball(1.2, '#2a2040', { at: [s * 3.2, 13, 8.3], seg: 8 }), k.ball(1.5, '#ff8ab0', { at: [s * 5.6, 10, 6.4], seg: 8, s: [1, 0.6, 0.5] }), k.ball(2.4, k.darken(c, 0.25), { at: [s * 4, 0.8, 2], seg: 8, s: [1, 0.5, 1.4] }));
  body.add(k.torus(2.6, 0.5, '#5a3040', { arc: PI, at: [0, 9.6, 8.4], rot: [0.2, 0, PI] }));
  if (v >= 6) { body.add(k.cone(6, 12, '#4a3a9a', { at: [0, 26, 0], seg: 10 }), k.ball(1.6, '#ffe14d', { at: [0, 32.5, 0], glow: 1.6, seg: 8 }), k.torus(2.4, 0.35, '#ffd76a', { at: [-3.2, 13, 8.6] }), k.torus(2.4, 0.35, '#ffd76a', { at: [3.2, 13, 8.6] }), k.box(8, 1.6, 1.4, '#ffffff', { at: [0, 8, 9], r: 0.6 })); }
  else { body.add(k.ball(1.8, '#ffe14d', { at: [0, 23.4, 0], seg: 8 })); for (let i = 0; i < 5; i++) body.add(k.ball(1.6, v % 2 ? '#ffffff' : '#ff7ab8', { at: [Math.cos(i * 1.257) * 2.8, 23.2, Math.sin(i * 1.257) * 2.8], seg: 6, s: [1, 0.5, 1] })); }
  k.bake(body); root.add(body);
  return { root, update(s) {
    const t = s.t || 0, act = s.act; body.position.set(0, 0, 0); body.rotation.z = 0; body.scale.y = 1 + Math.sin(t * 3 + v) * 0.03;
    if (act === 'walk') { body.rotation.z = Math.sin(t * 11) * 0.13; body.position.y = Math.abs(Math.sin(t * 11)) * 2; }
    else if (act === 'hurt') { body.position.x = Math.sin(t * 43) * 1.3; body.scale.y = 0.86; }
    else if (act === 'cheer') body.position.y = Math.abs(Math.sin(t * 6 + v)) * 6;
  } };
} };

// ---- the bad guys' numbers, in case the table has not got them
const FB = {
  inkling: { model: 'inkling', r: 9, h: 18, hp: 2, speed: 54, move: 'walk', attack: 'touch', sight: 220, stomp: true, gems: 1 },
  inkbat: { model: 'inkbat', r: 10, h: 16, hp: 2, speed: 66, move: 'fly', flyH: 34, attack: 'touch', sight: 240, stomp: true, gems: 1 },
  inkspitter: { model: 'inkspitter', r: 10, h: 28, hp: 3, speed: 0, move: 'still', attack: 'shoot', sight: 300, cool: 2.8, shot: { model: 'shot_ink', speed: 140, r: 6, color: '#8a4cff', life: 2.4 }, stomp: true, gems: 2 },
  inkbrute: { model: 'inkbrute', r: 22, h: 44, hp: 30, speed: 44, move: 'walk', attack: 'slam', sight: 420, cool: 2.6, stomp: false, gems: 8 },
};
const fd = (kind, extra) => ({ ...(FOES[kind] ? {} : FB[kind]), ...(extra || {}) });

// ---- where things are
const POT = [-1080, -250], FLO = [[-760, -250], [-830, -250], [-900, -250]];
const TDECK = [1190, -510], DRUMA = [760, 620], PIL = [1054, 620], DRUMB = [1080, 960];
const PARTS = {
  spark: { id: 'p_spark', name: 'HEART SPARK', at: [POT[0], G0 + 110, POT[1]] },
  window: { id: 'p_window', name: 'BUBBLE WINDOW', at: [LX, 64, LZ] },
  horn: { id: 'p_horn', name: 'TOOT HORN', at: [DRUMB[0], G0 + 120, DRUMB[1]] },
  coil: { id: 'p_coil', name: 'MAGNET COIL', at: [TDECK[0], G0 + 120, TDECK[1]] },
};
const FIX = [[-52, -1002], [-18, -986], [18, -986], [52, -1002]];
const zoneOf = (x, z) => (x < -620 && z < 60 ? 0 : x < -360 && z > 150 ? 1 : x > 560 && z > 330 ? 2 : x > 640 && z < 60 ? 3 : -1);
let S = null;

function heartPts(s) { const p = []; for (let i = 0; i < 28; i++) { const t = (i / 28) * PI * 2; p.push([16 * Math.sin(t) ** 3 * s, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s]); } return p; }

export default {
  id: 'nice', name: 'THE LEAGUE OF NICENESS', sub: 'ANOTHER UNIVERSE', kind: 'walk', avatar: 'hero', music: 'uni_nice',
  look: { sky: ['#7f78f0', '#ffc4e4', '#fff0d8'], fog: ['#ffd8ea', 900, 3800], sun: { dir: [0.4, 0.75, -0.45], color: '#fff0d4', power: 2.35, disc: 1 }, amb: { sky: '#ffdcf2', ground: '#a8e0c0', power: 0.88 }, rim: { color: '#c8a8ff', power: 0.9 }, stars: 0.12, shadow: 320 },
  cmds: {
    bloom(w, i) { const f = S && S.F[i]; if (f) { f.sad.visible = false; f.happy.visible = true; } },
    hidePart(w, id, on) { const it = w.ids.get(id); if (it) { it.got = on; it.g.visible = !on; } },
    shipFixed() { if (S) S.fixed = true; },
    board(w) { w.players.forEach((p) => { p.holder.scale.setScalar(0.001); p.followers.forEach((f) => f.g.scale.setScalar(0.001)); }); },
    fade(w, a, secs) { ui.fade(a, secs); },
  },

  build(b) {
    const k = b.k, R = () => b.rnd(), gy = (x, z) => b.ground(x, z);
    // (b.box passes its rounded-edge `r` on to b.solid, which reads it as a round pillar: so blocks are made here)
    const rbox = (w, h, d, c, o = {}) => b.solid(k.grp({}, k.box(w, h, d, c, { ...o, at: [0, h / 2, 0] })), { at: o.at, size: [w, h, d], id: o.id, name: o.id });
    S = { F: [], fixed: false, patchLines: ['Hello! I am PATCH. I mend things.'], smokeT: 0 };
    b.terrain({ size: [3400, 3300], center: [0, 150], seg: 170, h: H, color(x, z, y, slope) {
      if (y < 2) return '#f2e2b8';
      if (heartF(x, z) < 0.1) return '#fff0cc';
      if (y === 150 && Math.hypot(x, z - 1090) < 230) return (Math.floor(x / 46) + Math.floor(z / 46)) % 2 ? '#dccfff' : '#eee6ff';
      const e = Math.max(Math.abs(x) - 1300, -1180 - z, z - 1400);
      if (e > 40) return k.mix('#f4a8d0', '#ffffff', sm(60, 240, y - 20));
      const rd = road(x, z); if (rd) return rd === 1 ? '#ff9cc0' : '#fff4e0';
      if (slope > 0.3) return '#c9b4f2';
      if (Math.hypot(x, z + 1040) < 70) return '#b89a80';
      return k.mix('#9fe8c0', '#d2f7b0', 0.5 + 0.5 * Math.sin(x * 0.013) * Math.cos(z * 0.011) + (y - 20) * 0.004);
    } });
    b.water(-8, { color: '#7fe0f0', opacity: 0.72, deadly: true });
    b.bounds = [-1380, -1200, 1380, 1430]; b.killY = -200;
    b.spawn = [0, G0, -950]; b.spawnYaw = 0;

    // ---------------- the sky of another universe
    b.far(k.grp({}, k.ball(1500, '#ff9ccc', { rough: 0.9 }), k.torus(2300, 120, '#ffe6a8', { rot: [1.25, 0.3, 0] }), k.torus(2700, 60, '#c8b8ff', { rot: [1.25, 0.3, 0] })), { at: [-7000, 5200, 11000] });
    b.far(k.ball(520, '#fff0c0', { glow: 2.4 }), { at: [6500, 3600, 9000] });
    b.far(k.ball(700, '#b8f0e8', { rough: 1 }), { at: [9000, 6000, -6000] });
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; b.far(k.puffs([[0, 0, 0, 420], [460, -40, 0, 320], [-430, -60, 60, 300], [150, 160, 0, 300]], i % 2 ? '#fff4fa' : '#ffe0f0'), { at: [Math.cos(a) * 8000, 1500 + (i % 3) * 700, Math.sin(a) * 8000] }); }

    // ---------------- scenery makers
    const TREE_C = ['#ff9cc4', '#aef0d8', '#c8b8ff', '#ffe08a', '#ffb89a'];
    const tree = (c, lolly) => { const g = k.grp(); for (let i = 0; i < 5; i++) g.add(k.cyl(3.2, 3.6, 6, i % 2 ? '#ffffff' : '#ff5a7a', { at: [0, 3 + i * 6, 0], seg: 8 })); if (lolly) g.add(k.cyl(15, 15, 5, c, { at: [0, 43, 0], rot: [PI / 2, 0, 0], seg: 16 }), k.torus(9, 1.4, '#ffffff', { at: [0, 43, 2.8] }), k.torus(9, 1.4, '#ffffff', { at: [0, 43, -2.8] })); else g.add(k.ball(17, c, { at: [0, 42, 0], seg: 12, rough: 0.85 }), k.ball(10, k.lighten(c, 0.25), { at: [8, 51, 5], seg: 10, rough: 0.85 })); return g; };
    const house = (c, roof) => k.grp({}, k.cyl(26, 28, 30, c, { at: [0, 15, 0], seg: 16 }), k.cone(33, 26, roof, { at: [0, 43, 0], seg: 16 }), k.ball(3, '#ffffff', { at: [0, 57, 0], seg: 8 }),
      k.box(14, 20, 3, k.darken(roof, 0.1), { at: [0, 10, 27], r: 1.4 }), k.ball(1.8, '#ffffff', { at: [-3, 14, 28.6], seg: 8 }), k.ball(1.8, '#ffffff', { at: [3, 14, 28.6], seg: 8 }), k.ball(0.9, '#2a2040', { at: [-3, 14, 30], seg: 6 }), k.ball(0.9, '#2a2040', { at: [3, 14, 30], seg: 6 }),
      k.torus(3.4, 0.6, '#ffffff', { arc: PI, at: [0, 9, 28.8], rot: [0, 0, PI] }), k.ball(5, '#fff3b0', { at: [-17, 18, 20], seg: 10, glow: 0.8, s: [1, 1, 0.4] }), k.ball(5, '#fff3b0', { at: [17, 18, 20], seg: 10, glow: 0.8, s: [1, 1, 0.4] }), k.box(6, 14, 6, '#ffffff', { at: [14, 50, -8] }));
    const pond = (s) => k.grp({ rot: [-PI / 2, 0, 0] }, k.slab(heartPts(s * 1.12), 1.2, '#fff4e0', { at: [0, -1.5 * s, 0] }), k.slab(heartPts(s), 1.2, '#7fd8ff', { at: [0, 0, 0.8], rough: 0.15, glow: 0.25 }));
    const flowerPatch = (x, z) => { const g = k.grp(); for (let i = 0; i < 6; i++) { const a = R() * 6.28, r = R() * 22, c = ['#ff7ab8', '#ffe14d', '#ffffff', '#b08cff'][i % 4]; g.add(k.cyl(0.6, 0.6, 5, '#5fc070', { at: [Math.cos(a) * r, 2.5, Math.sin(a) * r], seg: 5 }), k.ball(2.6, c, { at: [Math.cos(a) * r, 6, Math.sin(a) * r], seg: 6, s: [1, 0.6, 1] })); } b.prop(g, { at: [x, gy(x, z), z] }); };
    const cake = (r, h, c1, c2) => { const g = k.grp(); g.add(k.cyl(r, r, h, c1, { at: [0, h / 2, 0], seg: 30 }), k.cyl(r + 1, r + 1, 8, c2, { at: [0, h - 4.1, 0], seg: 30 }), k.cyl(r + 0.6, r + 0.6, 6, c2, { at: [0, h * 0.45, 0], seg: 30 })); for (let i = 0; i < 14; i++) g.add(k.ball(7, c2, { at: [Math.cos(i * 0.449) * r, h - 10, Math.sin(i * 0.449) * r], seg: 8, s: [1, 1.5, 1] })); return k.bake(g); };
    const pedestal = (p) => b.prop(k.grp({}, k.cyl(12, 15, 5, '#ffffff', { at: [0, 2.5, 0], seg: 14 }), k.cyl(9, 9, 1, '#ffe14d', { at: [0, 5.4, 0], seg: 14, glow: 1 })), { at: p });

    // ---------------- the crash site
    const ship = b.model('starship', { at: [0, G0 - 4, -1060], ry: 0.5, id: 'ship' }); ship.root.rotation.z = 0.2; ship.root.rotation.x = -0.07; ship.always = true;
    b.solid(null, { at: [0, G0, -1060], size: [62, 34, 104], yaw: 0.5 });
    const nship = b.model('niceship', { at: [170, 700, -1040], ry: -0.5, id: 'nship' }); nship.root.visible = false; nship.always = true;
    for (let i = 0; i < 9; i++) { const a = R() * 6.28, r = 62 + R() * 40; b.prop(k.ball(5 + R() * 7, '#a88a72', { seg: 7, s: [1, 0.7, 1] }), { at: [Math.cos(a) * r, G0, -1050 + Math.sin(a) * r * 0.8] }); }
    FIX.forEach((p, i) => { b.add(k.grp({}, k.torus(9, 1.5, '#9fe070', { glow: 2 }), k.box(3, 12, 3, '#fff3b0', { glow: 2, rot: [0, 0, 0.78] }), k.box(3, 12, 3, '#fff3b0', { glow: 2, rot: [0, 0, -0.78] })), { at: [p[0], G0 + 24, p[1]], name: 'fixm' + i }).visible = false; b.target('fix' + i, { at: [p[0], G0 + 24, p[1]], r: 20, needs: 'patch' }).on = false; });
    b.use('board', { at: [0, G0, -985], r: 80, prompt: 'GET IN' }).on = false;
    b.tick((t, dt) => {
      const r = ship.root.rotation;
      if (S.fixed) { r.z += (0 - r.z) * Math.min(1, dt * 2); r.x += (0 - r.x) * Math.min(1, dt * 2); return; }
      if ((S.smokeT -= dt) < 0) { S.smokeT = 0.28; gfx.burst({ x: -22, y: G0 + 34, z: -1090 }, { n: 1, color: '#77788a', speed: 10, life: 1.8, size: 13, grav: -26, up: 16 }); }
    });
    b.sign('PLEASE ENJOY THE GRASS. THANK YOU.', { at: [46, gy(46, -880), -880], ry: -0.4 });
    b.gemLine([0, -900], [0, -640], 7);

    // ---------------- the village square
    b.prop(k.grp({}, k.cyl(44, 46, 7, '#fff4e0', { at: [0, 3.5, 0], seg: 20 }), k.cyl(40, 40, 1, '#7fd8ff', { at: [0, 7.2, 0], seg: 20, rough: 0.1, glow: 0.3 }), k.cyl(6, 9, 26, '#ff9cc4', { at: [0, 16, 0], seg: 10 }), k.cyl(20, 8, 6, '#fff4e0', { at: [0, 30, 0], seg: 16 }), k.ball(7, '#aef5ea', { at: [0, 38, 0], seg: 10, glow: 0.6 })), { at: [0, G0, -200] });
    b.solid(null, { at: [0, G0, -200], size: [1, 26, 1], r: 44 });
    const bubs = []; for (let i = 0; i < 9; i++) bubs.push(b.add(k.ball(3 + (i % 3) * 1.6, '#d8fbff', { opacity: 0.5, seg: 10, glow: 0.5 }), { at: [0, G0 + 40, -200] }));
    b.tick((t) => { for (let i = 0; i < bubs.length; i++) { const q = (t * 0.22 + i * 0.111) % 1, a = i * 2.4 + t * 0.6; bubs[i].position.set(Math.cos(a) * (6 + q * 34), G0 + 40 + q * 70, -200 + Math.sin(a) * (6 + q * 34)); bubs[i].scale.setScalar(q < 0.9 ? 1 : (1 - q) * 10); } });
    const HC = [['#fff0d8', '#ff7ab8'], ['#e0f6ff', '#6fb8ff'], ['#fff6c0', '#ff9a5a'], ['#f0e4ff', '#9a7cf0'], ['#e0ffe8', '#3fc0a0']];
    [[-210, -330], [-250, -150], [-190, -30], [200, -340], [250, -170], [190, -20], [-110, -420], [120, -430]].forEach((p, i) => { const ry = Math.atan2(-p[0], -200 - p[1]); b.prop(house(HC[i % 5][0], HC[i % 5][1]), { at: [p[0], gy(p[0], p[1]), p[1]], ry, solid: 27 }); });
    b.prop(pond(1.6), { at: [-110, G0 + 0.6, -110] }); b.prop(pond(1.3), { at: [120, G0 + 0.6, -300], ry: 0.6 }); b.prop(pond(2), { at: [330, gy(330, 60) + 0.8, 60], ry: -0.5 });
    b.sign('WELCOME! PLEASE WIPE YOUR FEET ON THE WHOLE WORLD.', { at: [-60, G0, -350], ry: 0.2 });
    b.sign('SORRY ABOUT THE HILL. IT WAS HERE WHEN WE CAME.', { at: [40, gy(40, 150), 150], ry: PI });
    b.gemRing(0, G0 + 14, -200, 78, 8); b.heart(70, G0 + 14, -120); b.checkpoint(-70, -260);
    b.npc('loc1', 'niceling', { at: [-34, gy(-34, -560), -560], ry: PI, variant: 0, name: 'NICELING', lines: ['Sorry I called you a monster. Sorry for saying sorry twice.'] });
    b.npc('loc2', 'niceling', { at: [8, gy(8, -574), -574], ry: PI, variant: 1, name: 'NICELING', lines: ['Thank you for not eating us. You are very good at it.'] });
    b.npc('loc3', 'niceling', { at: [46, gy(46, -556), -556], ry: PI, variant: 2, name: 'NICELING', lines: ['I like your capes. Do they come in gumdrop size?'] });
    b.npc('loc4', 'niceling', { at: [150, G0, -240], ry: -1.5, variant: 3, name: 'NICELING', lines: ['A purple blob pushed in front of me in the queue. There was no queue. He made one, just to push in!'] });
    b.npc('loc5', 'niceling', { at: [-150, G0, -120], ry: 1.8, variant: 4, name: 'NICELING', lines: ['Our doors smile at everybody. Even at the blobs. The blobs do not smile back.'] });
    b.npc('loc6', 'niceling', { at: [60, G0, -40], ry: 3, variant: 5, name: 'NICELING', lines: ['STAR HILL is to the north. The professor up there knows every star by its first name.'] });
    b.npc('n_sunny', 'hero_sunny', { at: [24, gy(24, -430), -430], ry: PI, name: 'SUNNY', who: 'sunny' });
    b.npc('patch', 'hero_patch', { at: [-52, G0, -150], ry: PI, name: 'PATCH', who: 'patch', lines: () => S.patchLines });
    b.trigger('meet', { box: [-2000, -690, 2000, 3000] }); b.trigger('square', { box: [-2000, -390, 2000, 3000] });
    [[0, -760], [-40, -470], [60, -620]].forEach((p) => b.foe('inkling', p[0] + 90, p[1], { def: fd('inkling') }));

    // ---------------- 0: the HEART GARDEN (Sunny)
    b.solid(cake(125, 110, '#e8a070', '#fff4e0'), { at: [POT[0], G0, POT[1]], size: [1, 110, 1], r: 125 });
    FLO.forEach((p, i) => {
      const sad = k.grp({}, k.ball(15, '#9a8ab8', { at: [0, 14, 0], seg: 10, s: [1, 0.8, 1] }), k.ball(2, '#3a3050', { at: [-5, 16, 13], seg: 6 }), k.ball(2, '#3a3050', { at: [5, 16, 13], seg: 6 }), k.torus(4, 0.8, '#3a3050', { arc: PI, at: [0, 8.5, 13.6] }));
      const happy = k.grp(); happy.add(k.cyl(22, 18, 4, '#ffe14d', { at: [0, 8, 0], seg: 16 })); for (let j = 0; j < 8; j++) happy.add(k.ball(12, ['#ff7ab8', '#ff9a5a', '#b08cff'][i], { at: [Math.cos(j * 0.785) * 29, 7, Math.sin(j * 0.785) * 29], seg: 8, s: [1, 0.35, 1] }));
      happy.add(k.ball(2.4, '#3a3050', { at: [-6, 6, 22], seg: 6 }), k.ball(2.4, '#3a3050', { at: [6, 6, 22], seg: 6 }), k.torus(4, 0.8, '#3a3050', { arc: PI, at: [0, 3, 22], rot: [0, 0, PI] })); happy.visible = false;
      const obj = k.grp({}, k.cyl(30, 30, 10, '#6fd080', { at: [0, 5, 0], seg: 16 }), k.cyl(4, 5, 110, '#4fb868', { at: [0, -55, 0], seg: 8 }), sad, happy);
      b.solid(obj, { at: [p[0], G0 - 6, p[1]], size: [60, 10, 60], id: 'flo' + i, name: 'flo' + i }); S.F.push({ sad, happy });
      b.target('bud' + i, { at: [p[0], G0 + 16, p[1]], r: 22, needs: 'heart' }); b.gem(p[0], G0 + 28 * (i + 1) + 22, p[1]);
    });
    for (let i = 0; i < 5; i++) { const a = 1.9 + i * 0.6, x = POT[0] + Math.cos(a) * 150, z = POT[1] + Math.sin(a) * 150, hh = 120 + (i % 2) * 40; b.prop(k.grp({}, k.cyl(4, 5, hh, '#4fb868', { at: [0, hh / 2, 0], seg: 8 }), k.cyl(24, 24, 6, '#ffd23f', { at: [0, hh, 0], rot: [PI / 2, 0, 0], seg: 14 }), k.cyl(13, 13, 7, '#a0602a', { at: [0, hh, 0], rot: [PI / 2, 0, 0], seg: 12 })), { at: [x, G0, z], ry: Math.atan2(-Math.cos(a), -Math.sin(a)) + PI / 2 - 1.57 }); }
    pedestal(PARTS.spark.at); b.gemRing(POT[0], G0 + 124, POT[1], 70, 6); b.heart(POT[0] + 40, G0 + 124, POT[1] + 60);
    b.item('p_spark', k.grp({ rot: [0, 0, PI] }, k.slab(heartPts(0.6), 5, '#ff5a9a', { glow: 1.6, at: [0, 0, 0] })), { at: [PARTS.spark.at[0], G0 + 132, PARTS.spark.at[2]], r: 22 });
    b.sign('PLEASE SMELL THE FLOWERS. THEY HAVE BEEN PRACTISING.', { at: [-650, G0, -300], ry: 1.2 });
    b.checkpoint(-640, -200); b.gemLine([-200, -225], [-600, -248], 6);
    [[-720, -340], [-800, -170], [-880, -350], [-700, -140]].forEach((p) => b.foe('inkling', p[0], p[1], { def: fd('inkling') }));
    for (let i = 0; i < 10; i++) flowerPatch(-700 - R() * 300, -420 + R() * 380);

    // ---------------- 1: BUBBLE BAY (Bubble Bea)
    b.solid(cake(130, 104, '#ffd0e4', '#ffffff'), { at: [LX, -40, LZ], size: [1, 104, 1], r: 130 });
    b.solid(k.grp({}, k.cyl(30, 34, 48, '#fff0cc', { at: [0, 24, 0], seg: 16 })), { at: [LX + 207, -40, LZ], size: [1, 48, 1], r: 30 });
    rbox(110, 60, 44, '#ffe0b0', { at: [LX + 405, -52, LZ], r: 3 });
    const bubble = (id, at, to, w) => { const obj = k.grp({}, k.ball(w * 0.56, '#c8faff', { at: [0, 8 - w * 0.36, 0], s: [1, 0.64, 1], opacity: 0.55, seg: 16, glow: 0.5, rough: 0.1 }), k.cyl(w * 0.5, w * 0.5, 1, '#ffffff', { at: [0, 7.6, 0], seg: 16, opacity: 0.7 })); const p = b.platform({ at, to, size: [w, 8, w], secs: 3.2, wait: 1.3, id, obj, moving: false }); b.name(obj, id); p.s.on = false; obj.visible = false; };
    bubble('bubA', [LX + 327, 0, LZ], [LX + 262, 0, LZ], 46); bubble('bubB', [LX + 153, 0, LZ], [LX + 153, 58, LZ], 40);
    const pipe = (id, x, z) => { b.prop(k.grp({}, k.cyl(7, 7, 80, '#2fc8b8', { at: [0, -10, 0], seg: 10 }), k.cyl(13, 8, 12, '#ff9cc4', { at: [0, 34, 0], seg: 12 }), k.torus(13, 2, '#ffffff', { at: [0, 40, 0], rot: [PI / 2, 0, 0] })), { at: [x, 0, z] }); b.target(id, { at: [x, 36, z], r: 22, needs: 'bubbles' }); };
    pipe('pipe1', LX + 362, LZ - 40); pipe('pipe2', LX + 207, LZ - 44);
    b.prop(k.grp({}, k.torus(60, 5, '#c8faff', { arc: PI, at: [0, 0, 0], opacity: 1 }), k.ball(9, '#ff9cc4', { at: [-60, 0, 0], seg: 8 }), k.ball(9, '#ff9cc4', { at: [60, 0, 0], seg: 8 })), { at: [LX + 462, 8, LZ], ry: PI / 2 });
    b.npc('n_bea', 'hero_bea', { at: [LX + 480, gy(LX + 480, LZ + 34), LZ + 34], ry: 1.6, name: 'BUBBLE BEA', who: 'bea' });
    pedestal(PARTS.window.at); b.item('p_window', k.grp({}, k.ball(10, '#bff4ff', { opacity: 0.6, glow: 0.9, seg: 14 }), k.torus(10.5, 1.2, '#ffd76a', {})), { at: [LX, 86, LZ], r: 22 });
    b.gemRing(LX, 78, LZ, 76, 6); b.gemLine([LX + 440, 22, LZ], [LX + 370, 22, LZ], 3); b.gemLine([LX + 320, 24, LZ], [LX + 250, 24, LZ], 3); b.gem(LX + 207, 24, LZ); b.gemLine([LX + 153, 30, LZ], [LX + 153, 70, LZ], 3);
    b.heart(LX - 50, 78, LZ - 50); b.checkpoint(LX + 520, LZ - 30);
    b.sign('NO RUNNING BY THE LAKE, PLEASE. SKIPPING IS FINE.', { at: [LX + 520, gy(LX + 520, LZ + 70), LZ + 70], ry: 1.5 });
    b.foe('inkbat', LX + 300, LZ + 70, { def: fd('inkbat') }); b.foe('inkbat', LX + 250, LZ - 80, { def: fd('inkbat') }); b.foe('inkspitter', LX - 60, LZ + 50, { def: fd('inkspitter') });
    b.foe('inkling', -470, 420, { def: fd('inkling') }); b.foe('inkling', -520, 300, { def: fd('inkling') });
    b.gemLine([-690, -100], [-440, 520], 6);

    // ---------------- 2: the ECHO DRUMS (Hum)
    b.solid(cake(70, 90, '#8a6cf0', '#ffe14d'), { at: [DRUMA[0], G0, DRUMA[1]], size: [1, 90, 1], r: 70 });
    b.solid(k.grp({}, k.cyl(34, 34, 90, '#b8a0ff', { at: [0, 45, 0], seg: 18 }), k.cyl(35, 35, 6, '#ffe14d', { at: [0, 86.9, 0], seg: 18 })), { at: [PIL[0], G0, PIL[1]], size: [1, 90, 1], r: 34 });
    b.solid(cake(125, 120, '#6a54d8', '#ffd76a'), { at: [DRUMB[0], G0, DRUMB[1]], size: [1, 120, 1], r: 125 });
    b.bounce(672, 620);
    const gong = (id, x, y, z) => { b.prop(k.grp({}, k.cyl(14, 14, 3, '#ffd23f', { at: [0, 22, 0], rot: [PI / 2, 0, 0], seg: 16, metal: 0.6, rough: 0.3 }), k.cyl(4, 4, 3.4, '#ff9a2e', { at: [0, 22, 0], rot: [PI / 2, 0, 0], seg: 10 }), k.box(3, 42, 3, '#7a5cff', { at: [-18, 21, 0] }), k.box(3, 42, 3, '#7a5cff', { at: [18, 21, 0] }), k.box(42, 3, 3, '#7a5cff', { at: [0, 42, 0] })), { at: [x, y, z] }); b.target(id, { at: [x, y + 22, z], r: 22, needs: 'sound' }); };
    gong('gong1', 800, G0 + 90, 652); gong('gong2', PIL[0], G0 + 90, PIL[1] - 22);
    const bar = (id, w, d, at, c) => { const s = rbox(w, 6, d, c, { at, id, glow: 1.3, opacity: 0.8, r: 2 }); s.on = false; s.obj.visible = false; };
    const BC = ['#ff7ab8', '#ffb03a', '#ffe14d', '#6fe08a', '#58c8ff'];
    for (let i = 0; i < 5; i++) { bar('sb1_' + i, 38, 46, [849 + 38 * i, G0 + 84, 620], BC[i]); bar('sb2_' + i, 46, 37, [PIL[0] + 26 * (i + 0.5) / 5, G0 + 90 + 6 * i, 654 + 18 + 36.2 * i], BC[4 - i]); b.gem(849 + 38 * i, G0 + 108, 620); b.gem(PIL[0] + 26 * (i + 0.5) / 5, G0 + 118 + 6 * i, 672 + 36.2 * i); }
    b.prop(k.grp({}, k.cyl(4, 4, 60, '#ffd76a', { at: [0, 30, 0], seg: 8, metal: 0.5, rough: 0.3 }), k.box(40, 5, 5, '#ffd76a', { at: [0, 60, 0], metal: 0.5, rough: 0.3 }), k.box(5, 110, 5, '#ffd76a', { at: [-18, 115, 0], metal: 0.5, rough: 0.3 }), k.box(5, 110, 5, '#ffd76a', { at: [18, 115, 0], metal: 0.5, rough: 0.3 }), k.ball(4, '#fff3a0', { at: [-18, 172, 0], glow: 2, seg: 8 }), k.ball(4, '#fff3a0', { at: [18, 172, 0], glow: 2, seg: 8 })), { at: [DRUMB[0] + 70, G0 + 120, DRUMB[1] + 80], ry: 0.6 });
    b.npc('n_hum', 'hero_hum', { at: [640, G0, 600], ry: -2.2, name: 'HUM', who: 'hum' });
    pedestal(PARTS.horn.at); b.item('p_horn', k.grp({ rot: [0, 0, -0.5] }, k.cone(8, 18, '#ffd23f', { metal: 0.5, rough: 0.3, glow: 0.5 }), k.ball(3, '#ff7ab8', { at: [0, 10, 0], seg: 8 })), { at: [DRUMB[0], G0 + 142, DRUMB[1]], r: 22 });
    b.gemRing(DRUMB[0], G0 + 134, DRUMB[1], 74, 6); b.heart(DRUMA[0], G0 + 104, DRUMA[1] - 30); b.checkpoint(600, 540);
    b.sign('QUIET, PLEASE. UNLESS YOU ARE A DRUM.', { at: [650, G0, 660], ry: -1.8 });
    b.foe('inkling', 700, 520, { def: fd('inkling') }); b.foe('inkling', 640, 720, { def: fd('inkling') });
    b.foe('inkbat', 900, 570, { def: fd('inkbat', { flyH: 110 }) }); b.foe('inkbat', 980, 680, { def: fd('inkbat', { flyH: 110 }) }); b.foe('inkspitter', DRUMB[0] + 50, DRUMB[1] + 40, { def: fd('inkspitter') });
    for (let i = 0; i < 6; i++) { const x = 660 + R() * 560, z = 420 + R() * 120; b.prop(k.grp({}, k.cyl(16, 16, 14, BC[i % 5], { at: [0, 7, 0], seg: 14 }), k.cyl(16.5, 16.5, 2, '#fff4e0', { at: [0, 14, 0], seg: 14 })), { at: [x, gy(x, z), z], solid: 16 }); }
    b.gemLine([-380, 520], [-210, 230], 4); b.gemLine([-160, 200], [160, 200], 5); b.gemLine([220, 220], [560, 510], 5);

    // ---------------- 3: the CLANK YARD (Clink)
    const M1 = '#c8d0de', M2 = '#8f9ab0';
    rbox(140, 60, 120, M1, { at: [880, G0, -250], metal: 0.4, rough: 0.4, r: 3 }); rbox(120, 60, 120, M1, { at: [1190, G0, -250], metal: 0.4, rough: 0.4, r: 3 }); rbox(280, 120, 260, M2, { at: [TDECK[0], G0, TDECK[1]], metal: 0.4, rough: 0.45, r: 4 });
    const lift = (id, at, to) => { const obj = k.grp({}, k.box(50, 8, 50, '#e04848', { at: [0, 4, 0], r: 2, metal: 0.3, rough: 0.4 }), k.box(40, 1, 40, '#ffe14d', { at: [0, 8.2, 0] })); b.platform({ at, to, size: [50, 8, 50], secs: 2.6, wait: 1.6, id, obj, moving: false }); };
    lift('lift1', [782, G0 - 2, -250], [782, G0 + 54, -250]); lift('lift2', [1190, G0 + 52, -345], [1190, G0 + 112, -345]);
    rbox(190, 8, 50, '#e04848', { at: [1225, G0 + 52, -250], id: 'mbridge', metal: 0.3, rough: 0.4 });
    const magnet = (id, x, y, z, ry) => { b.prop(k.grp({ rot: [0, 0, PI] }, k.torus(11, 4, '#e03a3a', { arc: PI }), k.box(8, 8, 8, '#e8edf5', { at: [-11, -4, 0], metal: 0.7, rough: 0.3 }), k.box(8, 8, 8, '#e8edf5', { at: [11, -4, 0], metal: 0.7, rough: 0.3 })), { at: [x, y, z], ry }); b.target(id, { at: [x, y, z], r: 24, needs: 'magnet' }); };
    b.prop(k.grp({}, k.box(5, 132, 5, M2, { at: [0, 66, -36] }), k.box(5, 132, 5, M2, { at: [0, 66, 36] }), k.box(5, 5, 78, M2, { at: [0, 132, 0] })), { at: [782, G0, -250] });
    magnet('mag1', 782, G0 + 118, -250, PI / 2); magnet('mag2', 1126, G0 + 96, -250, PI / 2); b.prop(k.box(4, 40, 4, M2, { at: [0, 20, 0] }), { at: [1132, G0 + 60, -250] });
    b.prop(k.box(5, 46, 5, '#5a6478', { at: [0, 23, 0] }), { at: [1190, G0 + 120, -386] }); magnet('mag3', 1190, G0 + 172, -386, 0);
    b.prop(k.grp({ rot: [0, 0, PI] }, k.torus(46, 13, '#e03a3a', { arc: PI }), k.box(26, 26, 26, '#e8edf5', { at: [-46, -13, 0], metal: 0.7, rough: 0.3 }), k.box(26, 26, 26, '#e8edf5', { at: [46, -13, 0], metal: 0.7, rough: 0.3 })), { at: [TDECK[0] + 90, G0 + 250, TDECK[1] - 90], ry: 0.7 });
    b.prop(k.cyl(7, 9, 80, '#5a6478', { at: [0, 40, 0], seg: 8 }), { at: [TDECK[0] + 90, G0 + 120, TDECK[1] - 90] });
    for (let i = 0; i < 7; i++) { const x = 700 + R() * 380, z = -420 + R() * 60 - (i % 2) * 0, rr = 12 + R() * 12; b.prop(k.grp({ rot: [PI / 2 - 0.25, 0, 0] }, k.torus(rr, rr * 0.3, i % 2 ? '#ffb03a' : '#9aa6bc', { metal: 0.5, rough: 0.35 }), k.cyl(rr * 0.4, rr * 0.4, rr * 0.5, '#5a6478', { rot: [PI / 2, 0, 0], seg: 8 })), { at: [x, gy(x, z) + rr * 0.9, z], ry: R() * 3 }); }
    b.npc('n_clink', 'hero_clink', { at: [700, G0, -230], ry: -1.6, name: 'CLINK', who: 'clink' });
    pedestal(PARTS.coil.at); b.item('p_coil', k.grp({}, k.torus(8, 2.6, '#e04848', { rot: [PI / 2, 0, 0], at: [0, -4, 0] }), k.torus(8, 2.6, '#e8edf5', { rot: [PI / 2, 0, 0], metal: 0.6, rough: 0.3 }), k.torus(8, 2.6, '#e04848', { rot: [PI / 2, 0, 0], at: [0, 4, 0], glow: 0.8 })), { at: [TDECK[0], G0 + 142, TDECK[1]], r: 22 });
    b.gemRing(TDECK[0], G0 + 134, TDECK[1], 76, 6); b.gemLine([850, G0 + 76, -250], [920, G0 + 76, -250], 3); b.gemLine([980, G0 + 78, -250], [1100, G0 + 78, -250], 4); b.gemLine([1190, G0 + 76, -230], [1190, G0 + 76, -290], 2);
    b.heart(1220, G0 + 74, -220); b.checkpoint(680, -300);
    b.sign('MIND THE MAGNETS. IF YOU ARE A SPOON, GO ROUND.', { at: [690, G0, -170], ry: -1.3 });
    [[750, -340], [850, -130], [760, -150]].forEach((p) => b.foe('inkling', p[0], p[1], { def: fd('inkling') })); b.foe('inkspitter', 900, -250, { def: fd('inkspitter') });
    b.gemLine([650, 420], [700, -120], 6); b.gemLine([600, -246], [220, -224], 6);

    // ---------------- STAR HILL
    const WOOD = '#e8b878';
    rbox(50, 6, 56, WOOD, { at: [0, 144, 608], r: 1.5 }); rbox(50, 6, 30, WOOD, { at: [0, 144, 846], r: 1.5 });
    const span = rbox(50, 6, 196, WOOD, { at: [0, 144, 734], id: 'span', r: 1.5 }); for (let i = 0; i < 7; i++) span.obj.add(k.box(54, 2, 3, '#b07a40', { at: [0, 6.4, -84 + i * 28] })); span.obj.add(k.box(2, 10, 196, '#ff9cc4', { at: [-25, 9, 0] }), k.box(2, 10, 196, '#ff9cc4', { at: [25, 9, 0] })); span.on = false; span.obj.visible = false;
    b.prop(k.grp({}, k.box(4, 22, 4, '#b07a40', { at: [-25, 11, 0], rot: [0.3, 0, 0.2] }), k.box(4, 18, 4, '#b07a40', { at: [25, 9, 0], rot: [-0.2, 0, -0.3] }), k.box(30, 3, 8, WOOD, { at: [-6, 2, 8], rot: [0.5, 0.3, 0.2] })), { at: [0, 150, 638] });
    b.target('bridgeT', { at: [0, 166, 644], r: 26, needs: 'patch' });
    b.checkpoint(0, 520); b.gemLine([0, 0], [0, 430], 7); b.gemLine([0, 166, 600], [0, 166, 850], 6);
    [[-60, 330], [70, 390], [0, 250]].forEach((p) => b.foe('inkling', p[0], p[1], { def: fd('inkling') }));
    const dome = k.grp(); for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39; dome.add(k.cyl(5, 6, 70, '#ffffff', { at: [Math.cos(a) * 84, 35, Math.sin(a) * 84], seg: 10 })); }
    dome.add(k.torus(84, 6, '#ffd76a', { at: [0, 70, 0], rot: [PI / 2, 0, 0] }), k.lathe([[88, 0], [84, 22], [70, 46], [46, 64], [16, 72], [14, 73], [14, 80]], '#6a54d8', { at: [0, 70, 0], side: 2, seg: 24 }), k.ball(9, '#fff3a0', { at: [0, 158, 0], glow: 2.4, seg: 10 }),
      k.cyl(7, 10, 60, '#c8d0de', { at: [50, 150, -20], rot: [0.5, 0, -0.6], seg: 10, metal: 0.5, rough: 0.3 }));
    b.prop(dome, { at: [0, 150, 1120] });
    const stars = k.grp({}, k.ball(46, '#1c1450', { s: [1, 0.5, 1], at: [0, 12, 0], seg: 16 })); const UC = ['#ffd23f', '#ff6fa8', '#58c8ff', '#6fe08a', '#ff8a3a', '#b08cff', '#28d8ff', '#ff4d4d', '#fff0b0', '#ff3fd0'];
    const orbs = UC.map((c, i) => { const o = k.ball(i < 2 ? 6 : 4.4, c, { glow: 2.2, seg: 10, at: [Math.cos(i * 0.628) * 40, 0, Math.sin(i * 0.628) * 40] }); stars.add(o); return o; });
    stars.add(k.torus(40, 0.5, '#ffffff', { rot: [PI / 2, 0, 0], glow: 1.2 })); b.add(stars, { at: [0, 232, 1120], name: 'starmap' });
    b.tick((t) => { stars.rotation.y = t * 0.15; for (let i = 0; i < orbs.length; i++) orbs[i].position.y = Math.sin(t * 1.3 + i) * 3; });
    b.lamp('#c8b0ff', 1.2, 200, [0, 200, 1120]);
    b.npc('prof', 'niceling', { at: [0, 150, 1140], ry: PI, variant: 6, s: 1.3, name: 'PROFESSOR TWINKLE', lines: ['Mind the step. Thank you for minding the step.'] });
    b.trigger('dome', { box: [-230, 870, 230, 1330] }, { y0: 120 }); b.gemRing(0, 164, 1120, 120, 8);
    b.sign('STAR HILL. PLEASE WAVE AT THE STARS. THEY WAVE BACK.', { at: [50, gy(50, 300), 300], ry: PI });
    for (let i = 0; i < 12; i++) { const a = R() * 6.28, x = Math.cos(a) * (238 + R() * 20), z = 1090 + Math.sin(a) * (238 + R() * 20); if (Math.abs(x) > 60 || z > 1090) b.prop(k.ball(16 + R() * 14, '#c9b4f2', { seg: 7, s: [1, 1.5, 1] }), { at: [x, gy(x, z) + 6, z] }); }

    // ---------------- trees and flowers everywhere else
    const KEEP = [[0, -200, 300], [0, -1040, 170], [POT[0] + 130, POT[1], 340], [LX, LZ, 560], [900, 700, 420], [1000, -380, 430], [0, 1090, 250], [0, 620, 90]];
    let n = 0;
    for (let i = 0; i < 400 && n < 95; i++) {
      const x = -1340 + R() * 2680, z = -1180 + R() * 2580, y = H(x, z);
      if (road(x, z) || KEEP.some((q) => Math.hypot(x - q[0], z - q[1]) < q[2]) || y < 9 || (Math.abs(x) < 60 && z > 440 && z < 900)) continue;
      const sc = 0.8 + R() * 0.7; b.prop(tree(TREE_C[n % 5], n % 3 === 0), { at: [x, y - 1, z], ry: R() * 6.28, s: sc, solid: 5 }); n++;
      if (n % 3 === 0) flowerPatch(x + 40, z + 30);
    }
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.28, x = Math.cos(a) * 1420 + R() * 60, z = 100 + Math.sin(a) * 1380 + R() * 60; b.prop(tree(TREE_C[i % 5], false), { at: [x, H(x, z) - 2, z], s: 2.4 + R() }); }
  },

  async script(sc) {
    const w = sc.w, say = sc.say, P0 = () => w.players[0];
    const C = [
      { key: 'spark', hero: 'sunny', npc: null, NAME: 'THE HEART GARDEN', entry: [-680, G0, -250], met: false, got: false, n: 0 },
      { key: 'window', hero: 'bea', npc: 'n_bea', NAME: 'BUBBLE BAY', entry: [LX + 480, 8, LZ], met: false, got: false, n: 0 },
      { key: 'horn', hero: 'hum', npc: 'n_hum', NAME: 'THE ECHO DRUMS', entry: [640, G0, 600], met: false, got: false, n: 0 },
      { key: 'coil', hero: 'clink', npc: 'n_clink', NAME: 'THE CLANK YARD', entry: [700, G0, -250], met: false, got: false, n: 0 },
    ];
    let phase = 'intro', cur = -1, brute = null, busy = false;
    const join = (id, npc) => {
      const G = w.G;
      if (npc) { const n = w.ids.get(npc); if (n) { sc.burst([n.x, n.y + 16, n.z], { n: 26, colors: ['#ffffff', '#ffe14d', '#ff9cc4'], speed: 90, life: 0.6, size: 5 }); sc.npcAt(npc, [n.x, -900, n.z]); } }
      if (!G.heroes.includes(id) || !G.leagues.includes('nice')) w.cmd('team', [[...new Set([...G.heroes, id])], [...new Set([...G.leagues, 'nice'])]]);
      try { w.chooseHero(P0(), id); } catch (e) { /* stays who they were */ }
      sc.sfx('u_join');
    };
    const partText = (c) => (brute && brute.c === c && !brute.f.dead ? ['BEAT THE BIG INKBRUTE: IT SWALLOWED THE ' + PARTS[c.key].name + '!', 'brute'] : ['GET THE ' + PARTS[c.key].name, PARTS[c.key].id]);
    const steps = [
      (c) => { const i = [0, 1, 2].find((j) => !w.ids.get('bud' + j).done); return i === undefined ? partText(c) : ["CHEER UP THE SAD FLOWERS WITH SUNNY'S KINDNESS HEARTS", [FLO[i][0], G0, FLO[i][1]]]; },
      (c) => (!w.ids.get('pipe1').done ? ["BLOW BUBBLES INTO THE PIPE WITH BUBBLE BEA'S POWER", [LX + 362, 8, LZ - 40]] : !w.ids.get('pipe2').done ? ['RIDE THE BIG BUBBLE, THEN BLOW BUBBLES INTO THE NEXT PIPE', [LX + 207, 8, LZ - 44]] : partText(c)),
      (c) => (!w.ids.get('gong1').done ? ["BOUNCE UP THE DRUM, STAND BY THE GONG AND USE HUM'S SOUND", [800, G0 + 90, 652]] : !w.ids.get('gong2').done ? ['CROSS THE SOUND BRIDGE AND RING THE NEXT GONG WITH HUM', [PIL[0], G0 + 90, PIL[1] - 22]] : partText(c)),
      (c) => (!w.ids.get('mag1').done ? ["HIT THE RED MAGNET WITH CLINK'S MAGNET POWER TO START THE LIFT", [782, G0 + 90, -250]] : !w.ids.get('mag2').done ? ['RIDE THE LIFT UP, THEN PULL THE BRIDGE OVER WITH CLINK', [1126, G0 + 70, -250]] : !w.ids.get('mag3').done ? ['CROSS THE BRIDGE AND HIT THE HIGH MAGNET WITH CLINK', [1190, G0 + 140, -386]] : partText(c)),
    ];
    const refresh = () => {
      if (phase !== 'parts' || busy) return;
      const c = cur >= 0 && C[cur].met && !C[cur].got ? C[cur] : null;
      if (c) { const [t, tg] = steps[cur](c); sc.guide(t, tg); return; }
      const nx = C.find((q) => !q.got); if (nx) sc.guide('GO TO ' + nx.NAME + ' FOR THE ' + PARTS[nx.key].name, nx.entry);
    };
    const TALK = [
      [['sunny', 'My garden! The blobs told my flowers that they SMELL. Now they have all closed up.'], ['plant', 'Poor things. A flower needs kind words.'], ['sunny', 'Then kind words they shall get. My KINDNESS HEARTS cheer up anything!'], ['sunny', 'The HEART SPARK is up on the big flowerpot. Happy flowers will lift us there.']],
      [['bea', 'Oh! Visitors! I was counting bubbles. I got to nine hundred and... pop. Lost it.'], ['water', 'We need a BUBBLE WINDOW for our ship. Do you have one?'], ['bea', 'On my island! But the blobs popped all my big bubbles. Rude. So rude.'], ['bea', 'Blow bubbles into the pipes and big ones come up to ride. I will show you!']],
      [['hum', 'Mmm. Hello. I am HUM. Sorry. I talk quietly so the loud can rest.'], ['gust', 'We are looking for a TOOT HORN.'], ['hum', 'It is on the big drum. The blobs shouted my bridges away. Shouting. Mmm. Not nice.'], ['hum', 'Stand by a gong and I will hum. A good hum builds a bridge.']],
      [['clink', 'HARK! Who clanks there? I am CLINK, tinkerer of the Clank Yard!'], ['electro', 'A fellow inventor! We need a MAGNET COIL.'], ['clink', 'It sits on my top deck. Alas, the blobs switched off my lifts. And took my spoon.'], ['clink', 'Fear not! My MAGNETS pull anything of metal. Lifts. Bridges. Mostly spoons.']],
    ];
    const TOLD = ['SUNNY: KINDNESS HEARTS FLY TO THE NEAREST BAD GUY. PRESS POWER!', 'YOU ARE BUBBLE BEA NOW! HOLD SWAP TO CHOOSE ANY HERO.', 'YOU ARE HUM NOW! HIS SOUND HITS EVERYTHING AROUND HIM.', 'YOU ARE CLINK NOW! HIS MAGNET PULLS METAL THINGS.'];
    const meet = async (i) => {
      const c = C[i]; if (c.met || phase !== 'parts') return; c.met = true; busy = true;
      try { await say(TALK[i]); } finally { busy = false; }
      join(c.hero, c.npc); if (i) sc.banner(c.hero === 'bea' ? 'BUBBLE BEA JOINS THE TEAM!' : c.hero.toUpperCase() + ' JOINS THE TEAM!', '', 2.4); else try { w.chooseHero(P0(), 'sunny'); } catch (e) { /* fine */ }
      sc.toast(TOLD[i], 4); refresh();
    };
    let zt = 0;
    w.ticks.push((t, dt) => {
      if (phase !== 'parts' || (zt -= dt) > 0) return; zt = 0.3;
      const p = P0(), z = zoneOf(p.x, p.z);
      for (const q of w.players) { const zq = zoneOf(q.x, q.z); if (zq >= 0 && !C[zq].met && !busy && !ui.talking) meet(zq); }
      w.remotes.forEach((q) => { const zq = zoneOf(q.x, q.z); if (zq >= 0 && !C[zq].met && !busy && !ui.talking) meet(zq); });
      if (z !== cur) { cur = z; refresh(); }
    });

    // ---- what the powers do in each corner
    [0, 1, 2].forEach((i) => sc.on('hit:bud' + i, () => { sc.custom('bloom', i); sc.move('flo' + i, [FLO[i][0], G0 + 28 * (i + 1) - 10, FLO[i][1]], 1.2); sc.sfx('u_power_plant'); sc.burst([FLO[i][0], G0 + 20, FLO[i][1]], { n: 20, colors: ['#ff7ab8', '#ffe14d', '#ffffff'], speed: 80, life: 0.7, size: 5, up: 40 }); sc.toast(['"YOU ARE A LOVELY FLOWER." IT GROWS!', '"NICE PETALS!" UP IT GOES!', '"YOU SMELL WONDERFUL!" HOORAY!'][i], 2.4); refresh(); }));
    const bub = (id) => { sc.show(id, true); sc.solid(id, true); sc.plat(id, true); sc.sfx('u_power_water'); };
    sc.on('hit:pipe1', () => { bub('bubA'); sc.toast('A BIG BUBBLE! RIDE IT ACROSS.', 2.6); refresh(); });
    sc.on('hit:pipe2', () => { bub('bubB'); sc.toast('ANOTHER ONE! IT GOES UP TO THE ISLAND.', 2.6); refresh(); });
    const bridge = async (pre) => { sc.sfx('u_power_magic'); for (let i = 0; i < 5; i++) { sc.show(pre + i, true); sc.solid(pre + i, true); sc.sfx('u_gem'); await sc.wait(0.14); } };
    sc.on('hit:gong1', async () => { sc.toast('BONNNG! A BRIDGE MADE OF SOUND!', 2.6); await bridge('sb1_'); refresh(); });
    sc.on('hit:gong2', async () => { sc.toast('BONNNG! THE BRIDGE GOES ON.', 2.6); await bridge('sb2_'); refresh(); });
    sc.on('hit:mag1', () => { sc.plat('lift1', true); sc.sfx('u_lever'); sc.toast('CLANK! THE LIFT IS GOING UP AND DOWN.', 2.6); refresh(); });
    sc.on('hit:mag2', () => { sc.move('mbridge', [1040, G0 + 52, -250], 2); sc.sfx('u_lever'); sc.toast('THE MAGNET PULLS THE BRIDGE ACROSS!', 2.6); refresh(); });
    sc.on('hit:mag3', () => { sc.plat('lift2', true); sc.sfx('u_lever'); sc.toast('CLANK! THE HIGH LIFT IS MOVING.', 2.6); refresh(); });

    // ---- the big inkbrute: it swallows whichever part is left last
    const bruteBrain = (f, ww, dt, still) => {
      if (still) { f.vx = 0; f.vz = 0; return 'idle'; }
      const a = ww.brain(f, dt), hx = f.x - f.home.x, hz = f.z - f.home.z, d = Math.hypot(hx, hz);
      if (d > 78 && f.vx * hx + f.vz * hz > 0) { f.vx = -hx / d * 24; f.vz = -hz / d * 24; f.dash = 0; }
      return a;
    };
    const spawnBrute = () => {
      const c = C.find((q) => !q.got), at = PARTS[c.key].at; sc.custom('hidePart', PARTS[c.key].id, true);
      const f = sc.foe('inkbrute', at[0], at[2], { id: 'brute', hp: 30, def: fd('inkbrute', { boss: true, gems: 8 }), brain: bruteBrain });
      if (!f) { sc.custom('hidePart', PARTS[c.key].id, false); return; }
      f.boss = true; f.leash = 400; brute = { f, c, half: false, seen: false };
      f.onHit = () => { if (!brute.half && f.hp > 0 && f.hp <= f.maxHp / 2) { brute.half = true; sc.toast('IT CALLS ITS LITTLE FRIENDS!', 2.2); for (let i = 0; i < 3; i++) sc.foe('inkling', at[0] + Math.cos(i * 2.1) * 60, at[2] + Math.sin(i * 2.1) * 60, { def: fd('inkling') }); } };
      sc.until(() => { const n = w.nearestPlayer(f.x, f.z); return f.dead || (n && n.d < 240 && Math.abs(n.p.y - f.y) < 70); }).then(async () => {
        if (f.dead) return; brute.seen = true; sc.boss('brute', 'THE BIG RUDE INKBRUTE'); sc.music('uni_boss');
        await say([['inkbrute', 'BURP. MINE. NO PLEASE. NO THANK YOU.', 'INKBRUTE'], ['sunny', 'It did not even say excuse me! All together, everybody!']]);
      }).catch(() => {});
    };
    sc.on('dead:brute', async () => {
      const c = brute.c, at = PARTS[c.key].at; sc.boss(null); sc.music('uni_nice');
      sc.custom('hidePart', PARTS[c.key].id, false); sc.burst([at[0], at[1] + 22, at[2]], { n: 40, colors: ['#ffffff', '#ffe14d', '#c08cff'], speed: 120, life: 0.9, size: 6, up: 50 });
      sc.toast('POP! IT BURPED OUT THE ' + PARTS[c.key].name + '!', 3); refresh();
    });
    const GOT = {
      spark: [['sunny', 'The HEART SPARK! It is warm, like a hug you can hold.']],
      window: [['bea', 'The BUBBLE WINDOW! Please do not poke it. Everybody always pokes it.']],
      horn: [['hum', 'The TOOT HORN. Mmm. It only knows one note, but it means it.']],
      coil: [['clink', 'The MAGNET COIL! Guard it well. And if you see a spoon stuck to it, it is mine.']],
    };
    C.forEach((c) => sc.on('item:' + PARTS[c.key].id, async () => {
      if (c.got) return; c.got = true; const n = C.filter((q) => q.got).length;
      sc.banner(PARTS[c.key].name + '!', n + ' OF 4', 2.2);
      if (phase !== 'parts') return;
      busy = true;
      try {
        await say(GOT[c.key]);
        if (n === 3 && !brute) { spawnBrute(); if (brute) { sc.shake(5, 0.6); await say([[null, 'GULP!'], ['boulder', 'Did you hear that? Something big just went GULP.'], ['patch', 'Oh dear. A very big blob has swallowed the last part. I can hear it burping from here.', 'PATCH (FAR AWAY)']]); } }
      } finally { busy = false; }
      refresh();
    }));

    // ================================================================ the story
    sc.freeze(true);
    await sc.cam({ pos: [120, 70, -930], look: [0, 28, -1060], secs: 0, hold: 0.6 });
    await say([[null, 'CRASH!'], ['inferno', 'Is everybody in one piece?'], ['boulder', 'I am in one piece. The ship is in several.'], ['electro', 'My upgrades! Octavia swatted us right out of our own universe.'], ['water', 'Then where ARE we? The sky is pink. And that planet has a ring.'], ['polly', 'And that sign says PLEASE ENJOY THE GRASS.']]);
    sc.camBack(); sc.freeze(false);
    sc.guide('FOLLOW THE CANDY ROAD', [0, G0, -600]);
    await sc.event('enter:meet');
    ['loc1', 'loc2', 'loc3'].forEach((id) => sc.act(id, 'hurt')); sc.npcTo('n_sunny', [70, -520], 2.4, { ry: PI });
    await say([['niceling', 'EEK! MONSTERS! First purple blobs fall from the sky, and now THESE!', 'NICELING'], ['niceling', 'Please do not eat us! Thank you for not eating us so far!', 'NICELING'], ['niceling', 'They have capes. Do monsters have capes?', 'NICELING'], ['icy', 'We are not monsters. We are Team Justice.'], ['gust', 'We do fight monsters, though. Quite a lot.'],
      ['sunny', 'Friends, friends! Monsters never wipe their feet. THEY wiped their feet. On the grass!'], ['niceling', 'Oh! Sorry for screaming. Sorry for saying sorry so loudly.', 'NICELING'], ['sunny', 'I am SUNNY, of the LEAGUE OF NICENESS. Welcome! Please come to the square.']]);
    ['loc1', 'loc2', 'loc3'].forEach((id) => sc.act(id, 'cheer')); sc.npcTo('n_sunny', [30, -150], 5, { ry: PI });
    sc.guide('FOLLOW SUNNY TO THE VILLAGE SQUARE', [0, G0, -300]);
    await sc.event('enter:square');
    ['loc1', 'loc2', 'loc3'].forEach((id) => sc.act(id, 'idle'));
    await say([['sunny', 'This is PATCH. He can mend anything.'], ['patch', 'Anything! A teapot. A bridge. A sad sock. I saw your ship fall. Ouch.'], ['patch', 'I can mend it. But I need FOUR things, and the blobs have chased my friends away.'], ['patch', 'A HEART SPARK. A BUBBLE WINDOW. A TOOT HORN. And a MAGNET COIL.'], ['electro', 'A toot horn?'], ['patch', 'Every good ship goes TOOT.'],
      ['sunny', 'Those purple blobs are being RUDE to everybody. One of them told a flower it smells!'], ['inferno', "They are Octavia's INKLINGS. They fell through the warp with us."], ['sunny', 'Then we shall be kind to them. Very, very firmly. I am coming with you!']]);
    join('sunny', 'n_sunny'); sc.banner('SUNNY JOINS THE TEAM!', 'THE LEAGUE OF NICENESS', 2.6); sc.toast('YOU ARE SUNNY NOW! HOLD SWAP TO CHOOSE ANY HERO.', 4);
    S.patchLines = ['Four things, please: a HEART SPARK, a BUBBLE WINDOW, a TOOT HORN and a MAGNET COIL.', 'One from each corner of the world. Thank you ever so much!'];
    phase = 'parts'; cur = -2; refresh();
    await sc.until(() => C.every((c) => c.got) && !busy);
    phase = 'patch';
    S.patchLines = null;
    sc.guide('TAKE THE FOUR PARTS TO PATCH IN THE VILLAGE SQUARE', 'patch');
    await sc.event('talked:patch');
    await say([['patch', 'All four! And only a little bit burped on. Wonderful!'], ['patch', 'But first: PROFESSOR TWINKLE on STAR HILL has something you MUST see.'], ['patch', 'The bridge up there broke when your ship flew over it. No, no, do not say sorry. I like bridges.'], ['patch', 'I will come and mend it. Then I will mend your ship.']]);
    for (const c of C) if (!w.G.heroes.includes(c.hero)) join(c.hero, c.npc);
    join('patch', 'patch'); sc.banner('PATCH JOINS THE TEAM!', 'THE WHOLE LEAGUE OF NICENESS', 2.6); sc.toast('YOU ARE PATCH NOW! HIS FIX-IT POWER MENDS BROKEN THINGS.', 4);
    sc.guide("GO NORTH UP STAR HILL AND MEND THE BRIDGE WITH PATCH'S FIX-IT POWER", [0, 150, 640]);
    let atDome = false; const domeP = sc.event('enter:dome').then(() => { atDome = true; });
    sc.on('hit:bridgeT', () => { sc.show('span', true); sc.solid('span', true); sc.sfx('u_power_magic'); sc.burst([0, 156, 734], { n: 40, colors: ['#9fd070', '#f0d9a0', '#ffffff'], speed: 110, life: 0.8, size: 5 }); sc.toast('TAP TAP TAP. THE BRIDGE IS AS GOOD AS NEW!', 2.8); if (!atDome) sc.guide('CROSS THE BRIDGE TO THE STAR DOME', 'prof'); });
    await domeP;
    sc.guide(null); sc.freeze(true);
    await sc.cam({ pos: [0, 178, 1010], look: [0, 226, 1120], secs: 2.5, hold: 0.4 });
    await say([['niceling', 'Welcome to the Star Dome. Mind the step. Thank you for minding the step.', 'PROFESSOR TWINKLE'], ['niceling', 'Look up. Each of those ten lights is a whole UNIVERSE.', 'PROFESSOR TWINKLE'], ['niceling', 'And every one of them has its own team of superheroes.', 'PROFESSOR TWINKLE'], ['hum', 'I can hear them. Ten universes, each humming its own note.'],
      ['inferno', "Octavia's EYE is as big as a galaxy. One team cannot beat her."], ['water', 'Then we do not use one team. We use ALL of them.']]);
    await say([['sunny', 'Every league tells the universe next door. They tell the next one. And the next!'], ['shine', 'And every league visits its own past and its own future...'], ['boulder', '...and picks up every single superhero they can find!'], ['niceling', 'Then you all meet on one planet. I shall mark it on the map. There. Lovely.', 'PROFESSOR TWINKLE'],
      ['sunny', 'The League of Niceness is coming with you. If that is all right. Is it all right?'], ['inferno', 'It is VERY all right.'], ['clink', 'To the ships! Ours is parked behind the hill. I polished it.']]);
    sc.custom('fade', 1, 0.5); await sc.wait(0.7);
    sc.camBack(); sc.show('nship', true); w.cmd('move', ['nship', [170, G0, -1040], 0, null]);
    sc.tele(0, G0, -935, PI); sc.freeze(false); sc.custom('fade', 0, 0.6);
    [0, 1, 2, 3].forEach((i) => { sc.show('fixm' + i, true); sc.enable('fix' + i, true); });
    await say([['patch', 'Here we are. Four parts, four spots. I do love a tidy sum.'], ['patch', 'Point my FIX-IT at each glowing spot, please.']]);
    const NAMES = ['THE HEART SPARK IS IN!', 'THE BUBBLE WINDOW IS IN!', 'THE TOOT HORN IS IN!', 'THE MAGNET COIL IS IN!']; let fixed = 0;
    const fixGuide = () => { const i = [0, 1, 2, 3].find((j) => !w.ids.get('fix' + j).done); if (i !== undefined) sc.guide("MEND THE SHIP WITH PATCH'S FIX-IT POWER (" + (4 - fixed) + ' LEFT)', [FIX[i][0], G0, FIX[i][1]]); };
    [0, 1, 2, 3].forEach((i) => sc.on('hit:fix' + i, () => { sc.remove('fixm' + i); sc.sfx('u_lever'); sc.burst([FIX[i][0], G0 + 24, FIX[i][1]], { n: 30, colors: ['#9fd070', '#ffe14d', '#ffffff'], speed: 100, life: 0.7, size: 5 }); sc.toast(NAMES[fixed], 2.2); fixed++; fixGuide(); }));
    fixGuide();
    await sc.until(() => fixed >= 4);
    sc.guide(null); sc.custom('shipFixed'); sc.sfx('u_transform'); sc.flash([0, G0 + 30, -1060], '#ffffff', 3, 300, 0.8); await sc.wait(1.6);
    await say([['patch', 'There. As good as new. Better! It goes TOOT now.'], [null, 'TOOT!'], ['electro', 'I... actually love it.'], ['sunny', 'Everybody in, please! Team Justice first. No, after you. No, after YOU.'], ['inferno', 'Next stop: home. Then every hero in ten universes!']]);
    sc.enable('board', true); sc.guide('EVERYBODY IN! GO TO THE SHIP', [0, G0, -985]);
    await sc.event('use:board');
    sc.guide(null); sc.freeze(true); sc.custom('board'); sc.sfx('u_door');
    await sc.cam({ pos: [150, 50, -860], look: [60, 40, -1050], secs: 1.2, hold: 0.3 });
    sc.act('ship', 'fly'); sc.act('nship', 'fly'); sc.sfx('u_jet'); sc.shake(4, 1.5); await sc.wait(1.2);
    sc.move('ship', [-200, 520, -300], 4); sc.move('nship', [60, 560, -340], 4.4);
    await sc.cam({ pos: [150, 50, -860], look: [-60, 330, -560], secs: 3, hold: 0.8 });
    sc.done();
  },
};
