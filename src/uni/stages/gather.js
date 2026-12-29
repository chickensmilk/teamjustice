// Stage 8: THE GATHERING. The heroes of ten universes meet on one planet, pair up two by two, practise on Octavia's
// inklings, and Electro pulls the sheet off his surprise: THE JUSTICE TITAN, the biggest ship ever.
//
// The place (y is up, the team arrives in the south and walks north):
//   z -1400  the portal the team arrives through, Sunny, two empty landing pads (Electro borrowed the ships)
//   z  -850  the meeting place in front of the sheet: Electro, the inkling drill, the film of the reveal
//   middle   the surprise under its sheet (x -290..290, z -650..650), nose to the south; the boarding ramp on its east side
//   around   ten camps on a ring (one for each universe of the crowd), the five lonely heroes, terraces and mountains
import { makeModel, sfx } from '../world.js';
import { gfx } from '../gfx.js';
import * as P from './_gather_parts.js';

const TAU = Math.PI * 2, RX = 1000, RZ = 1150;
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How far out a spot is, on the oval the plain is drawn on. */
const E = (x, z) => Math.hypot(x, z / 1.12);
const grassN = (x, z) => Math.sin(x * 0.021 + Math.sin(z * 0.017) * 2) * Math.cos(z * 0.019 - 0.7);
function hill(x, z) {
  const d = E(x, z), flat = sm(0.85, 1.2, Math.max(Math.abs(x) / 520, Math.abs(z) / 780));
  let y = (Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.009) * 3.2 + Math.sin(x * 0.0043 - z * 0.0061) * 3) * flat;
  if (d > 1500) { // the terraces, then the mountains
    const t = Math.min(6, (d - 1500) / 110), n = Math.floor(t);
    y += 26 * (n + sm(0, 0.32, t - n));
    if (d > 2160) { const m = d - 2160; y += m * 0.42 + (Math.sin(x * 0.006) * Math.cos(z * 0.0052) + Math.sin((x + z) * 0.0031) + 1) * Math.min(190, m * 0.45); }
  }
  return y;
}
const LOOK = { sky: ['#141248', '#6a4fb8', '#ffbf9e'], fog: ['#b792cc', 1700, 6400], sun: { dir: [-0.45, 0.62, -0.55], color: '#ffe4c4', power: 2.3 }, amb: { sky: '#b0a6ff', ground: '#7a7a9c', power: 0.9 }, rim: { color: '#7fffe0', power: 0.9 }, stars: 0.7, shadow: 460 };
const LOOK_FIGHT = { ...LOOK, sky: ['#120a30', '#5a2a90', '#c070b0'], fog: ['#8a5aa8', 1000, 5000], amb: { sky: '#a890ff', ground: '#6a5a8a', power: 0.95 } };

// ---- where everything is
const CAMPS = [];
for (let i = 0; i < 10; i++) {
  const a = (18 + i * 36) * Math.PI / 180, x = Math.sin(a) * RX, z = -Math.cos(a) * RZ, l = Math.hypot(x, z), ox = x / l, oz = z / l;
  CAMPS.push({ i, x, z, ox, oz, side: (x > 0) === (z < 0) ? 1 : -1, ry: Math.atan2(-ox, -oz), ...P.UNI[i] });
}
/** A spot in a camp: `out` away from the middle of the world, `t` along the ring. */
const campAt = (c, out, t) => [c.x + c.ox * out - c.oz * t, c.z + c.oz * out + c.ox * t];
const JAM = campAt(CAMPS[1], 250, 150), YARD = [900, 380], STACK = [0, 1020], STARAT = [-1300, 400];
const GATES = [[-700, -540], [-640, -380], [-700, -200], [-860, -240], [-900, -400], [-790, -500]];
const HELPERS = [[-250, -730], [250, -730], [-345, -860], [345, -860], [-215, -1000], [215, -1000], [-95, -1215], [95, -1215]];
const HELP = [['SPARKLE AND SPLASH', 'RAINBOW RAIN', '#ff7ab8', '#58c8ff'], ['PEBBLE AND BREEZE', 'SAND STORM', '#d0a060', '#c08cff'], ['TWINKLE AND THUD', 'STAR HAMMER', '#fff0b0', '#c8843a'], ['ZIG AND ZAG', 'DOUBLE ZAP', '#7fd0ff', '#ffe14d'],
  ['BANANA KNIGHT AND PEEL', 'SLIPPY TRAP', '#ffe14d', '#fff8c0'], ['SNOWBALL AND EMBER', 'HOT COCOA BLAST', '#bff0ff', '#ff8a1c'], ['DISCO AND GLITTER', 'SPARKLE SPIN', '#ff3fd0', '#3fffd0'], ['HICCUP AND BURP', 'THE BIG BUBBLE', '#7fe8e0', '#9fd070']];
/** Where a pair stands by the surprise: on an oval round the sheet, `deg` round from the south. */
const byTheSheet = (deg) => { const a = deg * Math.PI / 180; return [Math.sin(a) * 470, -Math.cos(a) * 745]; };
const pairSpots = (deg) => { const [x, z] = byTheSheet(deg), l = Math.hypot(x, z), tx = -z / l, tz = x / l; return { at: [[x + tx * 14, z + tz * 14], [x - tx * 14, z - tz * 14]], ry: Math.atan2(-x, -z) }; };
// the five lonely heroes: who they are (crowd variants), and where the pair goes when it is complete
const who = (v) => 'crowd_v' + v;
const TASKS = [
  { id: 'portal', npc: 'tick', pair: ['tick', 'tock'], names: 'TICK AND TOCK', deg: 48, after: [[who(26), 'TOCK was only a little bit late. For TOCK, that is early!', 'TICK']] },
  { id: 'dummies', npc: 'wobble', pair: ['wobble', 'coach'], names: 'WOBBLE AND COACH CRUNCH', deg: 132, after: [[who(36), 'Good popping. Now: the REAL thing.', 'COACH CRUNCH']] },
  { id: 'shy', npc: 'moss', pair: ['moss', 'peep'], names: 'MOSS AND PEEP', deg: 180, after: [[who(57), 'It is not so scary with a partner.', 'PEEP']] },
  { id: 'lost', npc: 'blink', pair: ['blink', 'dot'], names: 'BLINK AND DOT', deg: 228, after: [[who(5), 'My lucky star says today is a good day.', 'DOT']] },
  { id: 'race', npc: 'zip', pair: ['zip', 'whoosh'], names: 'ZIP AND WHOOSH', deg: 312, after: [[who(20), 'You are fast! Not as fast as me. But fast.', 'WHOOSH']] },
];
// the pairs you can chat with, one at each of eight camps: [name, variant, size], [name, variant, size], the chat (0: the first speaks, 1: the second)
const CHAT = [
  [['FLARE', 1, 1], ['FROSTY', 55, 1], [[0, 'I like our tent at one hundred degrees. Toasty!'], [1, 'I like it at zero. Crisp!'], [0, 'So we set the thermostat to fifty.'], [1, 'Now we are BOTH grumpy. Together. Like partners.']]],
  [['BIG BOOM', 24, 1.1], ['HUSH', 14, 0.9], [[0, 'WE MAKE A GREAT TEAM!!!'], [1, '(whispering) He says we make a great team.'], [0, 'I AM THE LOUD ONE!!!'], [1, '(whispering) They know.']]],
  [['TALL PAUL', 42, 1.34], ['TINY TINA', 31, 0.62], [[1, 'Paul! Can you see the surprise from up there?'], [0, 'Only the sheet. It is a very, very big sheet.'], [1, 'Lift me up! ...Higher! ...Hmm. Still just a sheet.']]],
  [['CAPTAIN NAP', 49, 1], ['WAKEY', 25, 1], [[0, 'My power puts bad guys to sleep. And sometimes me. Zzz...'], [1, 'BRRRING! And MY power is waking him up.'], [0, 'Huh? What? Is it Octavia?'], [1, 'Not yet. Stay awake, partner.']]],
  [['STICKY', 32, 1], ['SLIPPY', 7, 1], [[0, 'We tried a high five. But I am made of glue.'], [1, 'And I am made of soap. It took an hour to get apart.'], [0, 'Now we do a careful wave instead.']]],
  [['MISTER MAYBE', 18, 1], ['DOCTOR OOPS', 37, 1], [[0, 'I can see five seconds into the future.'], [1, 'Really? What happens in five seconds?'], [0, 'You drop your sandwich.'], [1, 'Ha! I would never... oops.']]],
  [['GRANNY ROCKET', 50, 0.95], ['KID COSMOS', 4, 0.72], [[0, 'I have been a superhero for ninety years, dear.'], [1, 'I started on Tuesday!'], [0, 'Stick with me. I know where the snacks are.']]],
  [['SOCK SEEKER', 38, 1], ['LEFTY', 44, 1], [[0, 'My power is finding lost socks.'], [1, 'Mine is losing them. Always the left one.'], [0, 'We were made for each other.']]],
];

export default {
  id: 'gather', name: 'THE GATHERING', sub: 'THE HEROES OF TEN UNIVERSES', kind: 'walk', avatar: 'hero', music: 'uni_gather', look: LOOK,

  build(b) {
    const k = b.k, M = b.MODELS, S = b.ga = { mode: 0, live: [], helpers: [], spins: [], stream: null, unveiled: false };
    if (!M.gather_dummy) M.gather_dummy = { size: [24, 42, 24], make: (kk) => P.dummy(kk) };
    for (let v = 0; v < 60; v++) if (!M[who(v)]) M[who(v)] = { size: [24, 30, 14], make: (kk, a) => M.crowdhero.make(kk, { ...a, variant: v }) }; // one hero of the crowd, by name (for faces in the talking box)
    const at3 = (x, z, up = 0) => [x, hill(x, z) + up, z];

    // ---------------------------------------------------------------- the ground
    b.terrain({ size: [6800, 7400], seg: 156, h: hill, color: (x, z, y, slope) => {
      const d = E(x, z), n = grassN(x, z);
      if (d > 2160) return y > 520 ? '#f4d6d0' : slope > 0.32 ? '#4f4288' : '#7566ae';
      if (d > 1500) { const t = (d - 1500) / 110, f = t - Math.floor(t); return f < 0.36 ? '#8478b4' : Math.floor(t) % 2 ? '#c2b6de' : '#b2a6d2'; }
      if (Math.abs(Math.hypot(x / 640, z / 860) - 1) < 0.062 || (Math.abs(x) < 44 && z < -850) || Math.hypot(x, z + 850) < 150) return '#dccfb4';
      if (n > 0.46) return '#35c298';
      if (n > 0.3) return '#62d2ae';
      return n < -0.5 ? '#9d90c4' : '#b3a8d4';
    } });
    b.spawn = at3(0, -1400); b.spawnYaw = 0; b.bounds = [-1800, -2000, 1800, 2000]; b.killY = -300;

    // ---------------------------------------------------------------- the sky: ten universes hang like lanterns
    P.UNI.forEach((u, i) => {
      const a = (i * 36 + 8) * Math.PI / 180, e = [0.3, 0.52, 0.38, 0.6, 0.33, 0.48, 0.28, 0.56, 0.4, 0.5][i], D = 9000;
      b.far(P.lantern(k, u.col, 620 + (i * 37 % 5) * 70), { at: [Math.sin(a) * Math.cos(e) * D, Math.sin(e) * D, Math.cos(a) * Math.cos(e) * D] });
    });

    // ---------------------------------------------------------------- portals
    const portal = (x, z, ry, col, R = 44) => { b.prop(P.portalFrame(k, col, R), { at: at3(x, z), ry }); const d = P.portalDisc(k, col, R); b.add(k.grp({ at: at3(x, z, R + 6), rot: [0, ry, 0] }, d)); S.spins.push(d); };
    portal(0, -1620, 0, '#ffe9a8', 58);
    b.lamp('#ffe9a8', 1.2, 260, at3(0, -1590, 60));
    // two empty landing pads by the way in
    b.prop(P.landingPad(k, '#ffd23f'), { at: at3(-170, -1400) }); b.prop(P.landingPad(k, '#ff6fa8'), { at: at3(170, -1400) });
    b.sign('RESERVED FOR THE TEAM JUSTICE STARSHIP. (ELECTRO BORROWED IT.)', { at: at3(-100, -1330), ry: 0.5 });
    b.sign('RESERVED FOR THE SHIP OF THE LEAGUE OF NICENESS. (ELECTRO BORROWED THAT ONE TOO.)', { at: at3(100, -1330), ry: -0.5 });

    // ---------------------------------------------------------------- the crowd
    const frozen = new Map();
    /** A hero of the crowd who stands still for ever (joined with the others near it into one shape). */
    const still = (v, x, z, ry, act, s = 1) => {
      const m = makeModel('crowdhero', { variant: v });
      if (m.update) for (let i = 0; i < 4; i++) m.update({ act, t: v * 0.61 + i * 0.3, vx: 0, vy: 0, onFloor: true, frame: 0 }, 0.3);
      m.root.position.set(x, hill(x, z), z); m.root.rotation.y = ry; m.root.scale.setScalar(s);
      const key = Math.floor((Math.atan2(x, z) + Math.PI) / TAU * 6) % 6; if (!frozen.has(key)) frozen.set(key, []);
      P.frozen(m.root, frozen.get(key));
    };
    let pairN = 0;
    /** Two heroes from different universes, side by side, looking the way `ry` points. */
    const stillPair = (x, z, ry, va) => {
      const n = pairN++, vA = va ?? (n * 7 + 3) % 60, vB = (vA + 6 * (1 + n % 8) + 1) % 60, rx = Math.cos(ry), rz = -Math.sin(ry);
      still(vA, x - rx * 13, z - rz * 13, ry + 0.28, n % 3 ? 'idle' : 'cheer', 0.94 + b.rnd() * 0.14); still(vB, x + rx * 13, z + rz * 13, ry - 0.28, n % 4 === 1 ? 'cheer' : 'idle', 0.94 + b.rnd() * 0.14);
      b.solid(null, { at: at3(x, z), size: [1, 30, 1], r: 18 });
    };
    /** A hero of the crowd who moves (waves, cheers, later walks aboard). */
    const live = (v, x, z, ry, pair, s) => { const e = b.model(who(v), { at: at3(x, z), ry, s }), L = { root: e.root, state: e.state, pair, castT: 0, npc: null }; S.live.push(L); return L; };
    // (the pairs round the sheet: not in front of it, not where the ramp will come down, not where the lonely heroes will stand)
    for (const deg of [36, 60, 120, 144, 156, 168, 192, 204, 216, 240, 252, 264, 276, 288, 300, 324]) { const [x, z] = byTheSheet(deg); stillPair(x, z, Math.atan2(-x, -0.4 * z)); }
    // (the pairs on the terraces, all the way round)
    [[1575, 28, 5], [1685, 26, 0], [1795, 24, 7], [1905, 22, 3]].forEach(([d, n, off]) => { for (let j = 0; j < n; j++) {
      const a = (j * 360 / n + off + b.rnd() * 5) * Math.PI / 180, x = d * Math.sin(a), z = -d * 1.12 * Math.cos(a), ry = Math.atan2(-x, -z), rx = Math.cos(ry), rz = -Math.sin(ry), key = Math.floor((Math.atan2(x, z) + Math.PI) / TAU * 6) % 6;
      if (!frozen.has(key)) frozen.set(key, []);
      for (const q of [-1, 1]) { const u = P.UNI[(j * 3 + (q > 0 ? 4 : 0) + Math.round(d / 110)) % 10], px = x + rx * 12 * q, pz = z + rz * 12 * q; P.farHero(frozen.get(key), px, hill(px, pz), pz, ry - q * 0.25, u.col, k.darken(u.col, 0.35), u.acc, (j + (q > 0 ? 1 : 0)) % 3 === 0, 0.95 + b.rnd() * 0.2); }
    } });
    // (the pairs who help in the fight: they move)
    HELPERS.forEach(([x, z], i) => {
      const ry = Math.atan2(-x, -400 - z), rx = Math.cos(ry), rz = -Math.sin(ry), vA = [0, 9, 21, 56, 39, 28, 45, 58][i], vB = [13, 34, 46, 16, 2, 52, 10, 30][i];
      S.helpers.push({ x, y: hill(x, z), z, figs: [live(vA, x - rx * 13, z - rz * 13, ry + 0.2, i), live(vB, x + rx * 13, z + rz * 13, ry - 0.2, i)] });
    });

    // ---------------------------------------------------------------- the ten camps
    for (const c of CAMPS) {
      const at = (o, t, up = 0) => { const [x, z] = campAt(c, o, t); return at3(x, z, up); };
      b.prop(P.rug(k, c.col), { at: at(0, 0) });
      b.lamp(c.col, 1.1, 240, at(0, 0, 34));
      [[130, 0, 1], [105, -122, 0], [105, 122, 0]].forEach(([o, t, big]) => b.prop(P.tent(k, c.col, big), { at: at(o, t), ry: c.ry - Math.sign(t) * 0.4, solid: big ? 42 : 33 }));
      for (const t of [-150, 150]) b.prop(P.banner(k, c.col, c.acc), { at: at(-10, t), ry: c.ry, solid: 3 });
      b.prop(P.pylon(k, c.col, c.acc), { at: at(222, 0), solid: 11 });
      const [px, pz] = campAt(c, 250, c.side * 150);
      if (c.i !== 1) portal(px, pz, c.ry, c.col);
      b.prop(P.campShip(k, c.col, c.acc, c.i % 3), { at: at(70, c.side * 270), ry: c.ry + c.side * 0.6, solid: c.i % 3 === 0 ? 24 : c.i % 3 === 1 ? 52 : [70, 56, 120] });
      b.sign('THE CAMP OF THE HEROES OF ' + c.name, { at: at(-70, c.side * 112), ry: c.ry });
      const [sx, sz] = campAt(c, 30, -c.side * 88); stillPair(sx, sz, c.ry + c.side * 0.5, c.i * 6 + (c.i % 6));
    }
    // (the pairs you can chat with)
    CHAT.forEach(([A, B, talk], j) => {
      const c = CAMPS[j + 1], tx = -c.oz, tz = c.ox, [x, z] = campAt(c, -118, -c.side * 62), lines = talk.map(([q, text]) => [who(q ? B[1] : A[1]), text, q ? B[0] : A[0]]);
      [A, B].forEach(([name, v, s], q) => {
        const sg = q ? 1 : -1, n = b.npc('chat' + j + (q ? 'b' : 'a'), who(v), { at: at3(x + tx * 15 * sg, z + tz * 15 * sg), ry: Math.atan2(-tx * sg, -tz * sg), name, s, lines });
        S.live.push({ root: n.e.root, state: n.e.state, pair: 8 + j, castT: 0, npc: n });
      });
    });

    // ---------------------------------------------------------------- Electro's surprise, under its sheet
    S.sheet = b.add(P.sheet(), { name: 'sheet' });
    b.solid(null, { at: [0, 0, 0], size: [580, 270, 1310], id: 'sheetbox' });
    S.titan = b.model('titan', { at: [0, 0, 0], ry: Math.PI, s: 6, state: { form: 0, act: 'idle' }, name: 'titan' });
    S.titan.root.visible = false; S.titan.always = true;
    for (const [w, d, z] of [[200, 1130, 0], [340, 230, -330], [250, 330, 400]]) b.solid(null, { at: [0, 0, z], size: [w, 215, d] }); // (its hull)
    for (let i = 1; i < 13; i++) { const a = i * TAU / 14 + 0.2, x = Math.sin(a) * 318, z = -Math.cos(a) * 690; b.prop(k.grp({}, k.cyl(2.4, 3, 12, '#a07a50', { at: [0, 6, 0], seg: 6 }), k.ball(3, '#ffd870', { at: [0, 13, 0], seg: 8, glow: 1.2 })), { at: at3(x, z) }); } // pegs
    b.sign('TOP SECRET! NO PEEKING. THAT MEANS YOU, POLLY. - ELECTRO', { at: at3(78, -712), ry: Math.PI });
    b.lamp('#fff0d0', 0.9, 300, [0, 70, -760]);
    // the boarding ramp (it comes down after the reveal)
    S.ramp = b.add(P.ramp(k)); S.ramp.visible = false; S.rampSolids = [];
    { const R = P.RAMP, sw = (R.x0 - R.x1) / R.steps;
      for (let i = 0; i < R.steps; i++) S.rampSolids.push(b.solid(null, { at: [R.x0 - sw * (i + 0.5), 0, R.z], size: [sw, R.top / R.steps * (i + 1), R.w] }));
      S.rampSolids.push(b.solid(null, { at: [(R.x1 + R.xIn) / 2, 0, R.z], size: [R.x1 - R.xIn, R.top, R.w] }));
      S.rampSolids.forEach((s) => { s.on = false; }); }

    // ---------------------------------------------------------------- the people of the story
    b.npc('sunny', 'hero_sunny', { at: at3(50, -1290), ry: Math.PI, name: 'SUNNY', who: 'sunny', lines: [
      ['sunny', 'You made it! Welcome to the meeting planet: the place between the universes.'], ['sunny', 'Look at them all! Heroes from TEN universes. So many that we made a rule.'],
      ['sunny', 'Everybody PAIRS UP with a partner from another universe. That way, nobody fights alone.'], ['sunny', 'But five heroes still have no partner. Could you help them? Look for the tall lights.'],
      ['electro', 'And NO PEEKING under my sheet! It is a surprise.']] });
    b.npc('electro', 'hero_electro', { at: at3(0, -705), ry: Math.PI, name: 'ELECTRO', who: 'electro', lines: [['electro', 'NO PEEKING! Not even a little.'], ['electro', 'First, everybody needs a partner. Five heroes are still alone. Follow the tall lights!']] });
    const beacon = (id, x, z, y = 0) => b.add(P.beacon(k, '#fff3a0'), { at: at3(x, z, y), name: 'bcn_' + id });
    const hide = (n) => { n.off = true; n.e.root.visible = false; if (n.s) n.s.on = false; return n; };
    const inward = (x, z) => Math.atan2(-x, -z);

    // 1) TICK, whose partner TOCK is stuck behind a jammed portal: it needs lightning
    { const c = CAMPS[1], [jx, jz] = JAM, tx = jx - c.ox * 62 + c.oz * 34, tz = jz - c.oz * 62 - c.ox * 34;
      b.prop(P.portalFrame(k, c.col), { at: at3(jx, jz), ry: c.ry });
      S.jamOff = b.add(k.grp({ at: at3(jx, jz, 50), rot: [0, c.ry, 0] }, P.portalDisc(k, c.col, 44, true)));
      const on = P.portalDisc(k, c.col); S.jamOn = b.add(k.grp({ at: at3(jx, jz, 50), rot: [0, c.ry, 0] }, on)); S.jamOn.visible = false; S.spins.push(on);
      b.target('jam', { at: at3(jx, jz, 46), r: 40, needs: 'bolt' });
      b.npc('tick', who(26), { at: at3(tx, tz), ry: c.ry, name: 'TICK', lines: ['My partner TOCK is stuck on the other side of this portal!', 'It is jammed. TOCK is always late, but this time it is not her fault.', 'It needs a jolt of LIGHTNING to start again. Do you know anybody with lightning?'] });
      hide(b.npc('tock', who(43), { at: at3(jx - c.ox * 36, jz - c.oz * 36), ry: c.ry, name: 'TOCK', lines: ['I am here! I am here! Did I miss the surprise?'] }));
      beacon('portal', tx, tz); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; b.gem(jx - c.ox * 80 + Math.sin(a) * 34, jz - c.oz * 80 + Math.cos(a) * 34); } }

    // 2) WOBBLE, whose partner COACH CRUNCH will not stop training until the three dummies are popped
    { const [yx, yz] = YARD, DUMMY = { model: 'gather_dummy', r: 11, h: 40, hp: 4, speed: 0, move: 'still', attack: 'touch', sight: 200, stomp: true, gems: 2 };
      b.prop(k.grp({}, k.cyl(112, 112, 1.2, '#f0dcae', { at: [0, 0.6, 0], seg: 26, rough: 0.95 }), k.torus(108, 2.2, '#c0563a', { at: [0, 1.2, 0], rot: [Math.PI / 2, 0, 0] })), { at: at3(yx, yz) });
      for (let i = 0; i < 12; i++) { if (i === 8 || i === 9) continue; const a = i * TAU / 12; b.prop(k.grp({}, k.cyl(3, 3.6, 22, '#a07a50', { at: [0, 11, 0], seg: 6 }), k.ball(3.6, '#c0563a', { at: [0, 23, 0], seg: 8 })), { at: at3(yx + Math.sin(a) * 112, yz + Math.cos(a) * 112), solid: 4 }); }
      [[-52, 20], [52, 20], [0, -46]].forEach(([dx, dz], i) => { const f = b.foe('gather_dummy', yx + dx, yz + dz, { id: 'dummy' + i, group: 'dummies', hp: 4, ry: inward(dx, dz), def: DUMMY, leash: 1 }); f.harmless = true; });
      b.npc('wobble', who(33), { at: at3(yx - 128, yz - 46), ry: Math.PI / 2, name: 'WOBBLE', lines: ['My partner is COACH CRUNCH. She will not stop training until all three dummies go POP.', 'I tried. But I am made of jelly. I just... wobble.', 'Could you pop the three training dummies for us? Use your power!'] });
      b.npc('coach', who(36), { at: at3(yx + 62, yz - 92), ry: 0.4, name: 'COACH CRUNCH', lines: ['No partners until training is DONE! Pop those three dummies! Hup, hup!'] });
      beacon('dummies', yx - 128, yz - 46); b.heart(yx + 30, hill(yx + 30, yz + 78) + 16, yz + 78);
      for (let i = 0; i < 4; i++) b.gem(yx - 60 + i * 40, yz + 70); }

    // 3) MOSS, whose partner PEEP is shy and is hiding on top of the rock stack
    { const [sx, sz] = STACK, COL = ['#cfc6e2', '#bfb4d8', '#d9d0ea', '#c6bce0'];
      [[-62, 4, 34, 66], [-34, -58, 68, 62], [30, -54, 102, 62], [34, 10, 136, 72]].forEach(([dx, dz, h, w], i) => { b.box(w, h, w, COL[i], { at: at3(sx + dx, sz + dz), r: 6, rough: 0.9, yaw: i * 0.2 }); b.gem(sx + dx, hill(sx, sz) + h + 16, sz + dz - (i === 3 ? 22 : 0)); });
      for (const [dx, dz, s] of [[-110, 30, 1.4], [84, -30, 1.7], [0, 70, 1.2], [-70, -100, 1.1]]) b.prop(P.rock(k, '#c6bce0', s), { at: at3(sx + dx, sz + dz), ry: dx });
      b.npc('moss', who(12), { at: at3(sx - 80, sz - 78), ry: Math.PI, name: 'MOSS', lines: ['My partner PEEP is very, very shy. So many heroes at once!', 'She climbed all the way up that rock stack to hide.', 'Could you climb up and tell her it is all right? Jump from rock to rock.'] });
      b.npc('peep', who(57), { at: [sx + 38, hill(sx + 34, sz + 10) + 136, sz + 22], ry: Math.PI, s: 0.86, name: 'PEEP', lines: ['Eep! You found me. There are SO many heroes down there.', 'Ten whole universes of them! What if I do it wrong?', 'MOSS is waiting for me? ...All right. With a partner, I can be brave.'] });
      beacon('shy', sx - 80, sz - 78); }

    // 4) BLINK, whose partner DOT will not come out of the tent without her lucky star
    { const c = CAMPS[6], [bx, bz] = campAt(c, -84, 52), [dx, dz] = campAt(c, 66, 4), [qx, qz] = STARAT;
      b.npc('blink', who(51), { at: at3(bx, bz), ry: inward(bx, bz), name: 'BLINK', lines: ['My partner DOT has lost her lucky star. She will not come out of the tent without it!', 'She dropped it when we came through the portal. It rolled off to the west.', 'Look by the three tall crystals. It shines like... well, like a star.'] });
      hide(b.npc('dot', who(5), { at: at3(dx, dz), ry: c.ry, name: 'DOT', lines: ['My lucky star! Now I am ready for anything.'] }));
      b.item('star', P.luckyStar(k), { at: at3(qx, qz, 18), r: 22 });
      for (const [ox, oz, h] of [[-38, -16, 110], [2, 44, 130], [40, -12, 96]]) b.prop(P.crystal(k, '#ffd870', h), { at: at3(qx + ox, qz + oz), solid: 12 });
      b.lamp('#ffe14d', 1, 200, at3(qx, qz, 40));
      b.gemLine([bx - 60, bz - 20], [qx + 60, qz - 40], 7); b.heart(qx - 4, hill(qx, qz - 70) + 16, qz - 70);
      beacon('lost', bx, bz); }

    // 5) ZIP, whose partner WHOOSH only stops for somebody who can keep up: a race through six gates
    { const c = CAMPS[8], [zx, zz] = campAt(c, -86, 0);
      GATES.forEach(([x, z], i) => { const nx = GATES[(i + 1) % GATES.length], pv = i ? GATES[i - 1] : [zx, zz]; b.prop(P.arch(k, i === GATES.length - 1 ? '#ffe14d' : '#7fe0ff'), { at: at3(x, z), ry: Math.atan2(nx[0] - pv[0], nx[1] - pv[1]) }); b.gem(x, z); });
      b.npc('zip', who(8), { at: at3(zx, zz), ry: inward(zx, zz), name: 'ZIP', lines: ['My partner WHOOSH never stops running. She says she only pairs up with somebody who can keep up.', 'I am quick... at knitting. Could you race her for me?', 'Run through all six gates before the time runs out. Ready? GO!'] });
      b.npc('whoosh', who(20), { at: at3(zx + 34, zz + 36), ry: 0.8, name: 'WHOOSH', act: 'walk', lines: ['Cannot stop! Running! Catch me at the gates!'] });
      beacon('race', zx, zz); }

    // ---------------------------------------------------------------- little things: glowing grass, crystals, rocks
    const free = (x, z, r) => !(Math.abs(x) < 340 + r && Math.abs(z) < 720 + r) && !(x > 300 && x < 560 + r && Math.abs(z - 40) < 130 + r) && !(Math.abs(x) < 60 + r && z < -820) && Math.hypot(x, z + 850) > 240 + r && CAMPS.every((c) => Math.hypot(x - c.x, z - c.z) > 150 + r) && Math.hypot(x - YARD[0], z - YARD[1]) > 130 + r && Math.hypot(x - STACK[0], z - STACK[1]) > 130 + r && Math.abs(Math.hypot(x / 640, z / 860) - 1) > 0.09;
    for (let i = 0, n = 0; i < 2600 && n < 300; i++) { const x = (b.rnd() - 0.5) * 3000, z = (b.rnd() - 0.5) * 3300; if (E(x, z) > 1480 || grassN(x, z) < 0.3 || !free(x, z, 0)) continue; n++; b.prop(P.tuft(k, n % 5 ? '#8dffd8' : '#fff3a0', 0.8 + b.rnd() * 0.8), { at: at3(x, z), ry: b.rnd() * TAU }); }
    for (let i = 0, n = 0; i < 600 && n < 34; i++) { const x = (b.rnd() - 0.5) * 3000, z = (b.rnd() - 0.5) * 3300, d = E(x, z); if (d > 1470 || !free(x, z, 60) || GATES.some((g) => Math.hypot(x - g[0], z - g[1]) < 110)) continue; n++; const h = 34 + b.rnd() * 60; b.prop(P.crystal(k, P.UNI[n % 10].col, h), { at: at3(x, z), ry: b.rnd() * TAU, solid: h * 0.2 }); }
    for (let i = 0, n = 0; i < 600 && n < 40; i++) { const x = (b.rnd() - 0.5) * 3300, z = (b.rnd() - 0.5) * 3700; if (!free(x, z, 30) || E(x, z) > 2100) continue; n++; b.prop(P.rock(k, n % 2 ? '#c6bce0' : '#b4a8d2', 0.7 + b.rnd() * 1.3), { at: at3(x, z), ry: b.rnd() * TAU }); }

    // ---------------------------------------------------------------- gems, hearts, checkpoints
    b.gemLine([0, -1330], [0, -1015], 10);
    for (let i = 0; i < 36; i++) { const a = i * TAU / 36 + 0.09; b.gem(Math.sin(a) * 640, -Math.cos(a) * 860); }
    b.gemLine([620, 40], [440, 40], 5);
    [[-1620, -300], [1620, 300]].forEach(([x, z]) => b.gemLine([x, z - 90], [x, z + 90], 4));
    b.heart(60, hill(60, -1060) + 16, -1060); b.heart(-640, hill(-640, 110) + 16, 110);
    b.checkpoint(-70, -1290); b.checkpoint(700, -430); b.checkpoint(150, 905); b.checkpoint(-690, 430); b.checkpoint(-150, -1010); b.checkpoint(500, 190);

    // ---------------------------------------------------------------- what moves by itself
    for (const c of S.spins) c.rotation.z = b.rnd() * 6;
    // the whole still crowd: one shape for each sixth of the ring
    for (const list of frozen.values()) { const m = P.crowdMesh(list); if (m) b.add(m); }
    b.tick((t, dt) => {
      for (let i = 0; i < S.spins.length; i++) S.spins[i].rotation.z += dt * (0.7 + (i % 3) * 0.35);
      const mode = S.mode;
      if (S.stream) { // everybody walks round to the ramp and up into the ship
        for (let i = 0; i < S.stream.length; i++) {
          const q = S.stream[i]; if (q.gone) continue;
          if (q.delay > 0) { q.delay -= dt; q.state.act = 'cheer'; continue; }
          const p = q.route[q.i], dx = p[0] - q.x, dz = p[1] - q.z, d = Math.hypot(dx, dz), step = 124 * dt;
          if (d <= step) { q.x = p[0]; q.z = p[1]; if (++q.i >= q.route.length) { q.gone = true; q.root.visible = false; continue; } } else { q.x += dx / d * step; q.z += dz / d * step; q.root.rotation.y = Math.atan2(dx, dz); }
          q.root.position.set(q.x, q.i >= q.route.length - 1 ? P.rampY(q.x) : hill(q.x, q.z), q.z); q.state.act = 'walk'; q.state.vx = 124;
        }
        return;
      }
      for (let i = 0; i < S.live.length; i++) {
        const L = S.live[i], ph = Math.floor((t + L.pair * 1.37 + (i % 2) * 0.8) / 2.3) % 6;
        if (L.castT > 0) { L.castT -= dt; L.state.act = 'cast'; continue; }
        if (L.npc && L.npc.walk) continue;
        L.state.act = mode === 2 ? 'cheer' : mode === 1 ? (ph % 2 ? 'cheer' : 'idle') : ph === 1 || (ph === 4 && L.pair % 2 === 0) ? 'cheer' : 'idle';
      }
    });
  },

  // things the story does that must happen on every device
  cmds: {
    mode(w, m) { w.ga.mode = m; },
    arrive(w) { const [x, y, z] = w.spawn; sfx('u_portal'); gfx.flash(x, y + 50, z - 60, '#ffe9a8', 3, 320, 0.8); gfx.burst({ x, y: y + 40, z: z - 70 }, { n: 50, colors: ['#ffe9a8', '#ffffff', '#7fe0ff'], speed: 150, life: 0.9, size: 6, dir: [0, 0.2, 1], spread: 0.9 }); },
    /** A pair of the crowd helps in the fight: a streak of their two colours to (x, y, z). */
    help(w, i, x, y, z, ca, cb) {
      const a = w.ga.helpers[i]; if (!a) return;
      for (const L of a.figs) L.castT = 0.8;
      for (let j = 1; j <= 8; j++) { const q = j / 9; gfx.burst({ x: a.x + (x - a.x) * q, y: a.y + 22 + (y - a.y - 22) * q + Math.sin(q * Math.PI) * 46, z: a.z + (z - a.z) * q }, { n: 3, colors: [ca, cb, '#ffffff'], speed: 26, life: 0.5, size: 6 }); }
      gfx.flash(x, y, z, ca, 2.2, 170, 0.3); gfx.burst({ x, y, z }, { n: 22, colors: [ca, cb, '#ffffff'], speed: 120, life: 0.55, size: 5 }); sfx('u_power_magic');
    },
    jamOn(w) { const S = w.ga; S.jamOff.visible = false; S.jamOn.visible = true; },
    /** Somebody who was hidden comes out. */
    pop(w, id) { const n = w.ids.get(id); if (!n) return; n.off = false; n.e.root.visible = true; if (n.s) n.s.on = true; gfx.burst({ x: n.x, y: n.y + 16, z: n.z }, { n: 26, colors: ['#ffffff', '#ffe14d', '#7fe0ff'], speed: 90, life: 0.6, size: 5 }); },
    /** The sheet flies off the surprise. */
    unveil(w) {
      const S = w.ga, sh = S.sheet; if (S.unveiled) return; S.unveiled = true;
      S.titan.root.visible = true; const box = w.ids.get('sheetbox'); if (box) box.on = false;
      let t = 0;
      const step = (tt, dt) => {
        t += dt; const q = Math.min(1, t / 4.4), e = q * q;
        sh.position.set(-640 * e, 40 * q + 1300 * e, 1100 * e); sh.rotation.z = 0.55 * e; sh.rotation.x = -0.4 * e; sh.scale.set(1 - 0.3 * e, 1 + Math.sin(t * 10) * 0.07 * (1 - q) - 0.55 * e, 1 - 0.25 * e);
        if (q >= 1) { sh.visible = false; const i = w.ticks.indexOf(step); if (i >= 0) w.ticks.splice(i, 1); }
      };
      w.ticks.push(step);
    },
    /** The boarding ramp comes down. */
    ramp(w) { const S = w.ga; S.ramp.visible = true; S.rampSolids.forEach((s) => { s.on = true; }); gfx.flash(120, 110, P.RAMP.z, '#bff4ff', 3, 420, 0.8); },
    /** The crowd streams aboard: round the ship to the ramp, and up. */
    stream(w) {
      const S = w.ga, R = P.RAMP, list = [];
      const add = (root, state, n) => {
        if (!root.visible) return;
        if (n) { n.off = true; n.walk = null; if (n.s) n.s.on = false; }
        const x = root.position.x, z = root.position.z, i = list.length, jz = R.z + ((i * 37) % 90) - 45, route = [];
        let a = Math.atan2(x / 600, -z / 800), diff = Math.PI / 2 - a; if (diff > Math.PI) diff -= TAU;   // (round the ship the shorter way: south is 0, the ramp's side a quarter turn)
        if (!(x > 300 && Math.abs(z) < 300)) for (let left = Math.abs(diff); left > 0.2;) { const st = Math.min(0.34, left); a += Math.sign(diff) * st; left -= st; route.push([Math.sin(a) * (600 - (i % 4) * 26), -Math.cos(a) * (800 - (i % 4) * 26)]); }
        route.push([R.x0 + 34, jz], [R.x0, jz], [R.xIn + 16, jz]);
        list.push({ root, state, x, z, route, i: 0, delay: 0, far: route.length, gone: false });
      };
      for (const L of S.live) add(L.root, L.state, L.npc);
      for (const id of ['sunny', 'tick', 'tock', 'wobble', 'coach', 'moss', 'peep', 'blink', 'dot', 'zip', 'whoosh']) { const n = w.ids.get(id); if (n) add(n.e.root, n.e.state, n); }
      list.sort((p, q) => p.far - q.far).forEach((q, j) => { q.delay = 0.3 + j * 0.75; }); // (the nearest go first, and they keep coming for half a minute)
      S.stream = list;
    },
  },

  async script(sc) {
    const w = sc.w, done = new Set(), R = P.RAMP;
    const near = (x, z, r) => { for (const p of w.players) if (!p.gunner && Math.hypot(p.x - x, p.z - z) < r) return true; for (const q of w.remotes.values()) if (!q.gunner && Math.hypot(q.x - x, q.z - z) < r) return true; return false; };
    const bg = (p) => { if (p && p.catch) p.catch(() => {}); };
    /** Wait until nobody is talking (so that one talk does not cut off another). */
    const quiet = () => sc.until(() => !w.app.talk && !w.talkBusy && !w.cam.film);
    const mainGuide = () => { const nx = TASKS.find((t) => !done.has(t.id)); if (nx) sc.guide('HELP THE LONELY HEROES (FOLLOW THE TALL LIGHTS): ' + done.size + ' OF 5 PAIRS MADE', nx.npc); };
    /** A lonely hero has a partner now: they cheer, and run off to join the crowd by the surprise. */
    const finish = async (id) => {
      if (done.has(id)) return; done.add(id);
      const T = TASKS.find((t) => t.id === id), sp = pairSpots(T.deg), a = w.ids.get(T.pair[0]);
      sc.remove('bcn_' + id); sc.sfx('u_ready');
      for (const n of T.pair) sc.act(n, 'cheer');
      if (a) sc.burst([a.x, a.y + 24, a.z], { n: 40, colors: ['#ffe14d', '#ff7ab8', '#7fe0ff', '#ffffff'], speed: 120, life: 0.9, size: 5, up: 60 });
      sc.banner('PAIR ' + done.size + ' OF 5!', T.names + ' ARE PARTNERS NOW', 2.6);
      if (done.size < 5) mainGuide(); else sc.guide(null);
      await sc.wait(2.2);
      T.pair.forEach((n, j) => { const q = w.ids.get(n); sc.lines(n, T.after); if (q) bg(sc.npcTo(n, sp.at[j], Math.max(2, Math.hypot(sp.at[j][0] - q.x, sp.at[j][1] - q.z) / 108), { then: 'cheer', ry: sp.ry })); });
    };

    // ---------------------------------------------------------------- arriving
    sc.custom('arrive');
    sc.guide('TALK TO SUNNY', 'sunny');
    sc.on('talked:sunny', () => { if (done.size < 5) { mainGuide(); sc.lines('sunny', [['sunny', 'Five lonely heroes need a partner. Follow the tall lights round the camps!'], ['sunny', 'And talk to the pairs! Some of them are very odd couples.']]); } });

    // ---------------------------------------------------------------- the five lonely heroes (in any order)
    // 1) the jammed portal
    sc.on('talked:tick', () => { if (!done.has('portal')) sc.guide('THE PORTAL NEEDS LIGHTNING: HOLD SWAP, CHOOSE ELECTRO, AND ZAP IT!', 'jam'); });
    sc.on('hit:jam', () => bg((async () => {
      sc.custom('jamOn'); sc.sfx('u_portal'); sc.flash([JAM[0], 60, JAM[1]], '#7fd0ff', 3, 280, 0.8); sc.shake(3, 0.4);
      await sc.wait(0.8); sc.custom('pop', 'tock'); await quiet();
      await sc.say([[who(43), 'Sorry I am late! The portal was stuck. For once it was NOT my fault!', 'TOCK'], [who(26), 'TOCK! You made it! Partners?', 'TICK'], [who(43), 'Partners. And I will be on time from now on. Probably.', 'TOCK']]);
      await finish('portal');
    })()));
    // 2) the training dummies
    sc.on('talked:wobble', () => { if (!done.has('dummies')) sc.guide('POP THE 3 TRAINING DUMMIES WITH YOUR POWER', [YARD[0], 0, YARD[1]]); });
    bg(sc.until(() => sc.foes('dummies') === 0).then(async () => {
      await quiet();
      await sc.say([[who(36), 'POP, POP, POP! Now THAT is training!', 'COACH CRUNCH'], [who(33), 'So... partners, Coach?', 'WOBBLE'], [who(36), 'Partners. You wobble, I crunch. Nobody fights alone!', 'COACH CRUNCH']]);
      await finish('dummies');
    }));
    // 3) the shy one up the rock stack
    sc.on('talked:moss', () => { if (!done.has('shy')) sc.guide('CLIMB THE ROCK STACK (JUMP FROM ROCK TO ROCK) AND TALK TO PEEP', 'peep'); });
    sc.on('talked:peep', () => finish('shy'));
    // 4) the lucky star
    let hasStar = false;
    sc.on('item:star', () => { hasStar = true; sc.toast('YOU FOUND THE LUCKY STAR!', 2.6); sc.lines('blink', ['You found it! DOT! DOT! Your lucky star is back!']); if (!done.has('lost')) sc.guide('TAKE THE LUCKY STAR BACK TO BLINK', 'blink'); });
    sc.on('talked:blink', async () => {
      if (done.has('lost')) return;
      if (!hasStar) { sc.guide('FIND THE LUCKY STAR BY THE THREE TALL CRYSTALS', 'star'); return; }
      sc.custom('pop', 'dot');
      await sc.say([[who(5), 'My lucky star! I looked under every pillow in the tent.', 'DOT'], [who(51), 'Partners?', 'BLINK'], [who(5), 'Partners. With my star AND you, nothing can go wrong.', 'DOT']]);
      await finish('lost');
    });
    // 5) the race
    let racing = false, raceNo = 0;
    const race = async () => {
      const my = ++raceNo, LIMIT = 26, zip = w.ids.get('zip'); racing = true;
      sc.toast('READY... SET... GO!', 1.6); sc.sfx('u_ready');
      bg((async () => { let px = zip.x, pz = zip.z; for (const g of GATES) { if (raceNo !== my || !racing) return; await sc.npcTo('whoosh', g, Math.hypot(g[0] - px, g[1] - pz) / 86, { then: 'walk' }); px = g[0]; pz = g[1]; } })());
      const t0 = w.t; let lost = false;
      for (let i = 0; i < GATES.length; i++) {
        const g = GATES[i];
        sc.guide('RACE! RUN THROUGH GATE ' + (i + 1) + ' OF ' + GATES.length, [g[0], 0, g[1]]);
        await sc.until(() => near(g[0], g[1], 50) || w.t - t0 > LIMIT);
        if (w.t - t0 > LIMIT) { lost = true; break; }
        sc.sfx('u_checkpoint'); sc.flash([g[0], 40, g[1]], '#7fe0ff', 2, 160, 0.3);
      }
      racing = false;
      bg(sc.npcTo('whoosh', [zip.x + 34, zip.z + 36], 1.2, { then: lost ? 'walk' : 'cheer' }));
      if (lost) { sc.toast('OUT OF TIME! TALK TO ZIP TO RACE AGAIN', 3); sc.sfx('u_hurt'); mainGuide(); return; }
      await quiet();
      await sc.say([[who(20), 'Whoa. Somebody kept up with me! I have to stop and see who that was.', 'WHOOSH'], [who(8), 'It was for me! Will you be my partner, WHOOSH?', 'ZIP'], [who(20), 'Deal. You knit, I run. We will be the fastest scarf in ten universes.', 'WHOOSH']]);
      await finish('race');
    };
    sc.on('talked:zip', () => { if (!done.has('race') && !racing) bg(race()); });

    await sc.until(() => done.size >= 5);
    await sc.wait(2.6); await quiet();
    sc.lines('sunny', [['sunny', 'Everybody has a partner now. Thank you!']]);
    sc.lines('electro', [['electro', 'Everybody has a partner? Then it is nearly time...']]);
    sc.banner('EVERYBODY HAS A PARTNER!', 'NOBODY FIGHTS ALONE', 3);

    // ---------------------------------------------------------------- the drill: Octavia's inklings find the planet
    sc.guide('GO TO THE MIDDLE, IN FRONT OF THE BIG SHEET: ELECTRO IS READY', [0, 0, -850]);
    await sc.until(() => near(0, -850, 250));
    await quiet();
    sc.guide(null); sc.sfx('u_alarm'); sc.music('uni_battle'); sc.look(LOOK_FIGHT, 1.2); sc.shake(4, 0.6);
    await sc.say([['sunny', 'Wait. Do you hear that squelching?'], ['electro', "INKLINGS! Octavia's little minions have found our planet!"], ['sunny', 'Pairs, stick together! This is not a drill! ...Well. It is a bit of a drill.']]);
    sc.custom('mode', 1); sc.banner('INKLING ATTACK!', 'THE PAIRS FIGHT TOGETHER', 2.6);
    const ring = (n, r, off = 0) => { const out = []; for (let j = 0; j < n; j++) { const a = -1.75 + 3.5 * (n > 1 ? j / (n - 1) : 0.5) + off; out.push([Math.sin(a) * r, -880 - Math.cos(a) * r * 0.8]); } return out; };
    let hi = 0;
    const wave = async (group, list) => {
      for (const [kind, [x, z]] of list) { sc.burst([x, hill(x, z) + 10, z], { n: 16, colors: ['#7a3fd0', '#20103a', '#ff6fe0'], speed: 90, life: 0.6, size: 6, up: 50 }); sc.foe(kind, x, z, { group }); await sc.wait(0.14); }
      let tgt = null, n = 0;
      while (sc.foes(group) > 0) {
        const alive = w.foes.filter((f) => !f.dead && f.group === group);
        if (!alive.some((f) => f.id === tgt)) { tgt = alive[0].id; sc.guide('POP THE INKLINGS! THE PAIRS ARE HELPING YOU', tgt); }
        if (++n % 4 === 0) { // a pair of the crowd joins in
          const f = alive[(Math.random() * alive.length) | 0], i = hi++ % HELP.length, H = HELP[i];
          sc.custom('help', i, f.x, f.y + f.h * 0.5, f.z, H[2], H[3]); if (hi % 3 === 1) sc.toast(H[0] + ': ' + H[1] + '!', 1.7);
          w.hitFoe(f, 2, {});
        }
        await sc.wait(0.55);
      }
    };
    const A = ring(7, 230), B = ring(3, 150, 0.1);
    await wave('w1', [...A.map((p) => ['inkling', p]), ...B.map((p) => ['inkbat', p])]);
    sc.banner('SECOND WAVE!', 'HERE COME THE BIG ONES', 2.2); sc.sfx('u_alarm'); await sc.wait(1.6);
    const C = ring(6, 240, 0.12), D2 = ring(3, 170, -0.15), F = ring(2, 120, 0);
    await wave('w2', [...C.map((p) => ['inkling', p]), ...D2.map((p) => ['inkspitter', p]), ...F.map((p) => ['inkbat', p]), ['inkbrute', [0, -1050]]]);
    sc.custom('mode', 0); sc.music('uni_gather'); sc.look(LOOK, 2); sc.guide(null); sc.sfx('u_win');
    await sc.wait(1); await quiet();
    await sc.say([['sunny', 'Did you SEE that? Every pair fought together. Not one hero was alone!'], ['boulder', 'Those inklings are only the little ones, though.'], ['electro', 'Then it is time for something BIG. Come here, everybody!']]);
    sc.lines('electro', [['electro', 'Stand back, everybody. A LONG way back.']]);

    // ---------------------------------------------------------------- Electro's reveal: a little film
    sc.guide('TALK TO ELECTRO', 'electro');
    await sc.event('talked:electro');
    sc.guide(null); sc.freeze(true); sc.npcOff('electro'); sc.music(null);
    await sc.cam({ pos: [-340, 44, -1040], look: [0, 120, -420], secs: 2.6 });
    await sc.say([['electro', 'Heroes of TEN universes! Thank you for coming.'], ['electro', 'Octavia is so big that her EYE is the size of a galaxy.'], ['electro', 'So I built something big too. Ready? Three... two... one...']]);
    sc.sfx('u_charge'); sc.shake(3, 1.2);
    bg(sc.cam({ pos: [-150, 12, -960], look: [0, 185, -330], secs: 5 }));
    await sc.wait(1);
    sc.custom('unveil'); sc.custom('mode', 2); sc.music('uni_titan'); sc.sfx('u_transform'); sc.shake(9, 1.8);
    for (let i = 0; i < 6; i++) { sc.flash([(i % 2 ? 1 : -1) * 220, 120 + i * 20, -560 + i * 190], i % 2 ? '#ffe9a8' : '#7fd0ff', 5, 1100, 0.5); if (i % 2) sc.sfx('u_explode'); await sc.wait(0.55); }
    sc.banner('THE JUSTICE TITAN', 'THE BIGGEST SHIP EVER', 4.5); sc.sfx('u_win');
    await sc.wait(1.4);
    // low under the nose: it fills the sky
    await sc.cam({ pos: [70, 6, -700], look: [0, 120, -470], secs: 3.2, hold: 1.2 });
    await sc.say([['boulder', 'That... is the BIGGEST ship EVER.'], ['inferno', 'Electro. You built THAT? In our garage?'], ['electro', 'It did not fit in the garage. Heroes, meet THE JUSTICE TITAN!']]);
    sc.flash([0, 200, 0], '#ffffff', 4, 1400, 0.6);
    await sc.cam({ pos: [560, 110, -360], look: [0, 95, -80], secs: 3.4, hold: 0.6 });
    await sc.say([['electro', 'It starts as one huge spaceship. Everything on it is a ship too.']]);
    await sc.cam({ pos: [-250, 300, -330], look: [0, 165, -100], secs: 2.8, hold: 0.4 });
    await sc.say([['electro', 'See the two ships on its back? Our own starship, and the ship of the League of Niceness.'], ['electro', 'They are the MISSILE LAUNCHERS.'], ['sunny', 'So THAT is where our ship went!']]);
    await sc.cam({ pos: [130, 250, -440], look: [0, 160, -275], secs: 2.4, hold: 0.4 });
    await sc.say([['electro', 'On the back of the head: the FIREBIRD. Ready to launch, any time.'], ['inferno', 'My fire jet! While somebody is in there fighting, we launch it right at her!']]);
    await sc.cam({ pos: [-300, 50, -720], look: [-90, 95, -470], secs: 2.6, hold: 0.4 });
    await sc.say([['electro', 'Each ARM is two spaceships.']]);
    await sc.cam({ pos: [330, 60, 760], look: [50, 95, 400], secs: 3, hold: 0.4 });
    await sc.say([['electro', 'Each LEG is two spaceships. The engines are in the feet.']]);
    sc.flash([0, 200, -200], '#7fd0ff', 4, 1400, 0.6);
    await sc.cam({ pos: [-520, 70, -900], look: [0, 120, -200], secs: 3.2, hold: 0.5 });
    await sc.say([['electro', 'And that is not all. It can TRANSFORM.'], ['polly', 'Into what?'], ['electro', 'You will see.'],
      ['electro', 'Everybody gets a station, and every pair controls a different part!'], ['electro', 'The arms. The legs. The two ships on the back. The Firebird. And the main body frame.'],
      ['gust', 'I call a window seat!'], ['electro', 'ALL ABOARD THE JUSTICE TITAN!']]);
    sc.npcAt('electro', [470, hill(470, 130), 130], Math.PI); sc.npcOff('electro', false); sc.lines('electro', [['electro', 'Up the ramp! Everybody to a station!']]);
    sc.custom('ramp'); sc.sfx('u_door'); sc.custom('stream'); sc.custom('mode', 3);
    sc.camBack(); sc.tele(380, hill(380, -690), -690, 0.1); sc.freeze(false);

    // ---------------------------------------------------------------- everybody aboard
    sc.guide('WALK UP THE BOARDING RAMP INTO THE JUSTICE TITAN', [R.x1 - 14, R.top, R.z]);
    const aboard = (p) => !p.gunner && p.x < R.x1 + 16 && Math.abs(p.z - R.z) < R.w / 2 + 6 && p.y > R.top - 14;
    await sc.until(() => w.players.some(aboard) || [...w.remotes.values()].some(aboard));
    sc.guide(null); await quiet();
    await sc.say([['electro', 'Everybody to your stations! Arms, legs, back ships, Firebird, body frame!'], ['sunny', 'Partners, stick together. Here we go!'], ['inferno', 'Team Justice... and EVERYBODY... ready?'], [null, 'READY!!!', 'EVERYBODY']]);
    sc.done();
  },
};
