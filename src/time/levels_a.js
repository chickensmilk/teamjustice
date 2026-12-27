// Traveling Through Time, part one: a day off in the village, the Team Justice base, Electro's time machine,
// the wormhole and the Time World.
import { LevelBuilder } from '../level/builder.js';
import { T } from '../gfx/tiles.js';
import { G, saveGame } from '../state.js';
import { Chip } from '../audio/chip.js';
import { keys } from '../level/levels.js';
import { label, W, H, hex } from '../game/ui.js';
import { HEROES } from '../gfx/heroes.js';
import { Touch } from '../game/touch.js';
import { NINE, trickSign, btn } from './TimePlay.js';

const TS = 16;
const nop = () => {};
const carve = (b, x0, x1, y0, y1) => b.rect(x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0);
const say = (sc, who, ...texts) => sc.dialog.say(texts.map((text) => ({ who, text })));

// ================================================================ STAGE 1: THE VILLAGE (and, later, the peaceful present)
const GADGETS = ['blaster', 'translator', 'wood', 'energy'], FOOD = ['apple', 'pizza'];
export function village(present) {
  const b = new LevelBuilder(124, 22), g = 16;
  b.ground(0, 124, g, 'grass').surface(0, 14, g, T.METAL).surface(18, 112, g, T.COBBLE);
  b.ent('deco', 5, g, { tex: 'base' });
  b.spawn('start', present ? 19 : 24, g).spawn('base', 8, g);
  if (!present) b.ent('door', 5, g, { hidden: true, prompt: 'GO INTO THE BASE', fn: (sc) => sc.goto('base', 'lobby') });
  // the shops
  b.ent('deco', 34, g, { tex: 'shopstall' }).ent('deco', 37, g, { tex: 'villager', frame: 1, flip: true, depth: 4 });
  b.ent('door', 34, g, { hidden: true, prompt: 'GADGET SHOP', fn: (sc) => sc.openShop('GADGET SHOP', GADGETS) });
  b.ent('deco', 45, g, { tex: 'foodcart' }).ent('deco', 48, g, { tex: 'villager', frame: 2, flip: true, depth: 4 });
  b.ent('door', 45, g, { hidden: true, prompt: 'FOOD CART', fn: (sc) => sc.openShop('FOOD CART', FOOD) });
  b.ent('sign', 29, g, { text: present ? 'PEACE DAY SALE! Stock up on gadgets, shields and snacks before the next trip.' : G.players === 2 ? `SHOPS: press ${btn('down')} at one. You carry ONE gadget and ONE shield. Gadget key: ${btn('item')}.` : `Stand at a shop and press ${keys('down')}. You can carry ONE gadget, ONE shield and your power. Use your gadget with ${Touch.enabled ? 'its own button' : 'V'}.` });
  // houses, things to climb and gems to spend
  [58, 71, 85, 99].forEach((x, i) => b.ent('deco', x, g, { tex: 'house', flip: i % 2 === 1 }));
  b.gemRow(26, g - 1, 3).gemRow(39, g - 1, 4).gemRow(52, g - 1, 3);
  b.plat(63, g - 3, 3).gemRow(63, g - 4, 3).plat(67, g - 6, 3).gemRow(67, g - 7, 3);
  b.ent('crate', 76, g, { h: 2 }).gemRow(77, g - 1, 4);
  b.plat(90, g - 3, 4).gemRow(90, g - 4, 4, 1).gemRow(94, g - 1, 3);
  b.block(104, g - 2, 4, 'grass', 2).gemRow(104, g - 3, 4).gemRow(109, g - 1, 4, 2);
  b.ent('deco', 117, g, { tex: 'bigtree', depth: 2 });
  b.ent('sign', 114, g, { text: present ? 'THE WOODS. So quiet you can hear a squirrel think.' : 'THE WOODS. Not today: it is your day off!' });
  b.ent('deco', 80, g, { tex: 'villager', frame: 1 });
  b.ent('door', 80, g, { hidden: true, prompt: 'TALK', fn: (sc) => say(sc, 'villager', present ? 'What a lovely day! Then again, every day is. It has been lovely for about a million years.' : 'Good morning, Inferno! No bad guys today? I might finally paint my fence.') });
  if (present) {
    b.ent('deco', 15, g, { tex: 'tm', id: 'tm' });
    b.ent('door', 15, g, { hidden: true, prompt: 'THE TIME MACHINE', fn: (sc) => toFuture(sc) });
    // a statue in the square
    b.ent('deco', 55, g, { tex: 'pedestal', depth: 3 }).ent('deco', 55, g - 1, { tex: 'hero_ooma', tint: 0xb9c2cc, depth: 3 });
    b.ent('door', 55, g, { hidden: true, prompt: 'READ', fn: (sc) => say(sc, 'note', 'A very old statue. It says: OOMA AND THE ANCIENT LEAGUE OF NICENESS. THEY MADE THE WORLD KIND, A VERY LONG TIME AGO.') });
    b.ent('deco', 96, g, { tex: 'gremlin', anim: 'gremlin_idle', depth: 4 });
    b.ent('sign', 22, g, { text: trickSign() });
    b.ent('door', 96, g, { hidden: true, prompt: 'TALK', fn: (sc) => sc.dialog.say([
      { who: 'imp', text: 'I am a bad guy. Grr. ...Sorry, I am out of practice.' },
      { who: 'imp', text: 'The old heroes scared all the bad guys away a zillion years ago. There is nobody left to be bad WITH.' },
      { who: 'imp', text: 'Do you want to play checkers?' },
      { who: 'boulder', text: 'Yes.' },
    ]) });
  }
  b.zone(0, 124, { bg: 'village', music: present ? 'peace' : 'base', title: present ? 'THE PRESENT' : 'THE VILLAGE', sub: present ? 'STAGE 3' : 'STAGE 1: A DAY OFF' });
  return { ...b.done(), stage: present ? 'present' : 'village', pick: present ? undefined : nop, noBar: !present,
    init(sc) {
      if (present) return;
      const y = g * TS;
      if (G.players === 1) sc.wanderer('water', 51 * TS, y, 40, ['Hi Inferno! I am giving the flowers a drink.', 'They said thank you. I think.']); // with two players she is out walking with Inferno
      sc.wanderer('polly', 68 * TS, y, 46, ['I turned into a cat to nap in the sun. Then into a dog to chase myself.', 'It has been a very busy day off.']);
      sc.wanderer('gust', 88 * TS, y, 40, ['I am flying a kite without a kite. It is just wind.', 'It is going great.']);
      sc.wanderer('boulder', 107 * TS, y, 0, ['I am practicing standing very still.', 'I am the best at it.']); // and he really does stand still
    },
    onStart(sc) {
      if (present) {
        if (G.t.seenPresent) return;
        G.t.seenPresent = true;
        return sc.dialog.say([
          { who: 'inferno', text: 'Man, everything is so peaceful over here.' },
          { who: 'water', text: 'Where are the bad guys? There is always at least ONE bad guy.' },
          { who: 'electro', text: 'I think we changed things. The Ancient League learned our ways and stopped the bad guys before they ever got started.' },
          { who: 'polly', text: 'So we fixed today... a hundred million years ago?' },
          { who: 'electro', text: 'Yay for us! Stock up at the shops, then meet me at the time machine.' },
        ]);
      }
      if (G.t.intro) return;
      G.t.intro = true;
      sc.dialog.say([
        { who: 'inferno', text: 'No alarms. No villains. A whole day off!' },
        { who: 'inferno', text: 'I will walk around the village, get some supplies, and then see what everyone is doing back at the base.' },
        ...(G.players === 2 ? [{ who: 'water', text: 'I am coming with you! The flowers by the shops look thirsty.' }] : []),
      ]);
    } };
}
function toFuture(sc) {
  sc.dialog.say([
    { who: 'inferno', text: 'Everybody ready?' },
    { who: 'electro', text: 'We have seen the past and fixed the present. There is only one way left to go.' },
    { who: 'inferno', text: "Hey, let's head to the future!" },
  ], () => { G.t.presentDone = true; G.t.worm = 'future'; saveGame(); Chip.sfx('plink'); sc.goto('wormhole'); });
}

// ================================================================ INSIDE THE BASE
// Two floors above the ground and one below. The elevator on the right joins them.
const F2 = 10, F1 = 20, B1 = 30; // the row each floor's ground is on
const DOORS = { // bedroom doors: [column, floor row]
  inferno: [8, F2], water: [16, F2], electro: [24, F2], plant: [32, F2], polly: [40, F2],
  gust: [36, F1], icy: [42, F1], shine: [48, F1], boulder: [54, F1],
};
export function base() {
  const b = new LevelBuilder(64, 34);
  b.rect(0, 0, 64, 34, T.SHIP);
  carve(b, 1, 62, 2, F2 - 1); carve(b, 1, 62, 12, F1 - 1); carve(b, 1, 62, 22, B1 - 1);
  b.spawn('start', 4, F1).spawn('lobby', 4, F1).spawn('f2', 58, F2).spawn('f1', 58, F1).spawn('b1', 58, B1).spawn('hq', 28, F1);
  // the lobby: the way in and out
  b.ent('deco', 2, F1, { tex: 'elevator', frame: 1, depth: 3 });
  b.ent('door', 2, F1, { hidden: true, prompt: 'GO OUTSIDE', fn: (sc) => sc.goto('village', 'base') });
  b.ent('deco', 7, F1, { tex: 'sofa', tint: 0x7fa8ff }).ent('deco', 11, F1, { tex: 'plantpot' }).ent('deco', 6, F1 - 3, { tex: 'window_base' });
  b.ent('sign', 14, F1, { text: 'TEAM JUSTICE BASE. Floor 1: lobby, meeting room, bedrooms. Floor 2: bedrooms and lounge. Basement: training room.' });
  // the big hallway
  b.ent('deco', 28, F1, { tex: 'roomdoor', tint: 0xffd23f, depth: 3 }).ent('deco', 28, F1 - 3, { tex: 'emblem', depth: 3 });
  b.ent('door', 28, F1, { hidden: true, prompt: 'MEETING ROOM', fn: (sc) => say(sc, 'inferno', 'The main meeting room. It is only for emergencies, and today there are none!') });
  [20, 33, 51].forEach((x) => b.ent('deco', x, F1 - 3, { tex: 'window_base' }));
  for (const [id, [x, row]] of Object.entries(DOORS)) {
    b.ent('deco', x, row, { tex: 'roomdoor', tint: hex(HEROES[id].main), depth: 3 }).ent('deco', x, row - 3, { tex: 'hero_' + id, scale: 0.5, depth: 3 });
    b.spawn('door_' + id, x, row);
    b.ent('door', x, row, { hidden: true, prompt: HEROES[id].name + "'S ROOM", fn: (sc) => (id === 'electro' ? say(sc, 'note', 'The door is locked. A note says: TOP SECRET! KEEP OUT! (THIS MEANS YOU, POLLY.)   - ELECTRO') : sc.goto('room_' + id)) });
  }
  // floor 2: the lounge
  b.ent('deco', 47, F2, { tex: 'sofa', tint: 0xff9a9a }).ent('deco', 52, F2, { tex: 'shelf' }).ent('deco', 55, F2, { tex: 'lamp' }).ent('deco', 50, F2 - 3, { tex: 'window_base' });
  b.gemRow(46, F2 - 1, 3);
  // the basement: training room and the pets' den
  b.ent('sign', 54, B1, { text: `TRAINING ROOM. Burn the crates with ${G.players === 2 ? "Inferno's fire" : keys('power')} for gems!` });
  [44, 40, 36].forEach((x, i) => b.ent('crate', x, B1, { h: 1 + (i % 2) }).gemRow(x - 2, B1 - 1, 2));
  b.plat(28, B1 - 3, 4).gemRow(28, B1 - 4, 4).ent('heart', 22, B1 - 1);
  b.ent('deco', 12, B1, { tex: 'dragon', anim: 'dragon_fly', depth: 6 }).ent('deco', 8, B1, { tex: 'axolotl', anim: 'axolotl_walk', depth: 6 }).ent('deco', 15, B1, { tex: 'locker' }).ent('deco', 17, B1, { tex: 'locker' });
  b.ent('door', 10, B1, { hidden: true, prompt: 'PET', fn: (sc) => { Chip.sfx('pet'); say(sc, 'dragon', 'Rrrr! (The dragon and the axolotl are having a day off too. They look very comfortable.)'); } });
  // the elevator, on every floor
  [[F2, 'f2'], [F1, 'f1'], [B1, 'b1']].forEach(([row, here]) => {
    b.ent('deco', 60, row, { tex: 'elevator', depth: 3 });
    b.ent('door', 60, row, { hidden: true, prompt: 'ELEVATOR', fn: (sc) => sc.openMenu('ELEVATOR', [['FLOOR 2: BEDROOMS, LOUNGE', 'f2'], ['FLOOR 1: LOBBY, MEETING ROOM', 'f1'], ['BASEMENT: TRAINING ROOM', 'b1']]
      .map(([text, to]) => ({ text, go: () => { sc.closeMenu(); if (to !== here) sc.warpTo(to); } })).concat([{ text: 'STAY HERE', go: () => sc.closeMenu() }])) });
  });
  // Electro's surprise, the first time Inferno walks down the hallway
  if (!G.t.tm) b.ent('touch', 17, F1, { r: 12, tall: true, once: true, fn: (sc) => electroCalls(sc) });
  b.zone(0, 64, { bg: 'tbase', music: 'base', title: 'THE BASE' });
  return { ...b.done(), stage: 'village', pick: nop, noBar: true,
    init(sc) {
      sc.wanderer('plant', 12 * TS, F1 * TS, 20, ['This lobby plant is called Gerald.', 'Gerald is very proud of his new leaf.']);
      sc.wanderer('shine', 50 * TS, F2 * TS, 30, ['I am reading in the lounge.', 'I do not need a lamp. I AM the lamp.']);
    } };
}
function electroCalls(sc) {
  const h = sc.heroes[0], y = F1 * TS;
  let el;
  sc.cut([
    sc.sDo(() => { el = sc.actor('electro', h.x + 170, y, { flip: true }); }),
    sc.sWalk(() => el, () => h.x + 26),
    sc.sSay([
      { who: 'electro', text: 'Hey Inferno, I want to show you something.' },
      { who: 'inferno', text: 'Is it a sandwich? I hope it is a sandwich.' },
      { who: 'electro', text: 'It is NOT a sandwich. Follow me to my room!' },
    ]),
    sc.sAll(sc.sWalk(() => el, 59 * TS), sc.sWalk(() => h, 57 * TS)),
  ], () => { G.t.tm = 1; saveGame(); sc.goto('eroom'); });
}

// ---------------------------------------------------------------- everybody's own room
const ROOMS = {
  inferno: { who: 'inferno', lines: ['My room! And my invention: the Marshmallow Toaster 3000.', 'It only has one setting: TOO MUCH.'] },
  water: { lines: ['Water Girl is building a submarine for her axolotl.', 'It has a tiny steering wheel.'] },
  plant: { lines: ['Plant Woman is growing a cactus that gives hugs.', 'It is not going well.'] },
  polly: { lines: ["Polly's closet: one bird costume, one dog costume and one cat costume.", 'She does not even need them.'] },
  gust: { lines: ["Gust is building the world's biggest fan.", 'The switch says: ARE YOU SURE?'] },
  icy: { owner: true, lines: ['Welcome to my room! I am building an ice cream machine.', 'So far it makes cold soup.'] },
  shine: { lines: ["Shine's night light collection: forty-two night lights.", 'Shine is not scared of the dark. Shine just likes them.'] },
  boulder: { lines: ["Boulder's pet rocks: Rocky, Rocky Two, Pebbles, and Steve."] },
};
export function room(id) {
  const b = new LevelBuilder(24, 18), tint = hex(HEROES[id].main), r = ROOMS[id]; // rows under the floor let the camera lift everyone clear of the talking box
  b.rect(0, 0, 24, 2, T.SHIP).rect(0, 0, 1, 18, T.SHIP).rect(23, 0, 1, 18, T.SHIP).ground(0, 24, 11, 'ship');
  b.spawn('start', 4, 11);
  b.ent('deco', 2, 11, { tex: 'roomdoor', tint, depth: 3 });
  b.ent('door', 2, 11, { hidden: true, prompt: 'LEAVE', fn: (sc) => sc.goto('base', 'door_' + id) });
  b.ent('deco', 7, 11, { tex: 'rug', tint, depth: 2 }).ent('deco', 6, 7, { tex: 'poster', tint }).ent('deco', 9, 7, { tex: 'window_base' });
  b.ent('deco', 12, 11, { tex: 'bench' }).ent('deco', 15, 11, { tex: 'shelf' }).ent('deco', 19, 11, { tex: 'bed', tint }).ent('deco', 22, 11, { tex: 'lamp' });
  b.ent('door', 12, 11, { hidden: true, prompt: 'LOOK', fn: (sc) => say(sc, r.owner ? id : r.who || 'note', ...r.lines) });
  b.zone(0, 24, { bg: 'tbase', music: 'base', title: HEROES[id].name + "'S ROOM" });
  return { ...b.done(), save: false, stage: 'village', pick: nop, noBar: true,
    init(sc) { if (r.owner) sc.actor(id, 16 * TS, 11 * TS, { flip: true }); } };
}

// ---------------------------------------------------------------- Electro's room and the time machine
export function eroom() {
  const b = new LevelBuilder(28, 18), tint = hex(HEROES.electro.main), board = G.t.tm >= 3;
  b.rect(0, 0, 28, 2, T.SHIP).rect(0, 0, 1, 18, T.SHIP).rect(27, 0, 1, 18, T.SHIP).ground(0, 28, 11, 'ship');
  b.spawn('start', 3, 11);
  b.ent('deco', 2, 11, { tex: 'roomdoor', tint, depth: 3 }).ent('deco', 6, 7, { tex: 'poster', tint }).ent('deco', 8, 11, { tex: 'bench' }).ent('deco', 12, 11, { tex: 'shelf' }).ent('deco', 25, 11, { tex: 'bed', tint });
  b.ent('deco', 19, 11, { tex: 'tm', id: 'tm', depth: 6 });
  if (board) b.ent('door', 19, 11, { hidden: true, prompt: 'PRESS THE BUTTON', fn: (sc) => launch(sc) });
  // the same music as the Mayor's empty house in the first game
  b.zone(0, 28, { bg: 'tbase', music: 'mountain', title: board ? 'ALL ABOARD!' : "ELECTRO'S ROOM" });
  return { ...b.done(), stage: 'village', pick: nop, noBar: true,
    onStart(sc) {
      if (board) return sc.dialog.say([{ who: 'electro', text: 'Everybody in! Inferno, you get to press the button.' }, { who: 'boulder', text: 'Do I fit?' }, { who: 'electro', text: '...Breathe in.' }]);
      const h = sc.heroes[0], y = 11 * TS, el = sc.actor('electro', h.x + 22, y);
      sc.cut([
        sc.sAll(sc.sWalk(el, 15 * TS), sc.sWalk(h, 12.5 * TS)),
        sc.sDo(() => { el.setFlipX(true); sc.npcs.tm.play('tm_hum'); Chip.sfx('powerup'); }),
        sc.sSay([
          { who: 'electro', text: 'Ta-da! My newest invention!' },
          { who: 'inferno', text: 'A giant blender?' },
          { who: 'electro', text: 'No! It is a TIME MACHINE. It can go to the past, and it can go to the future.' },
          { who: 'inferno', text: 'Whoa. Does it work?' },
          { who: 'electro', text: 'Probably! I tested it on a sandwich. The sandwich came back older.' },
          { who: 'inferno', text: "...Let's use the time machine!" },
          { who: 'electro', text: 'I will call everyone to the meeting room.' },
        ]),
        sc.sDo(() => Chip.sfx('alarm')),
        sc.sAll(sc.sWalk(el, 3 * TS), sc.sWalk(h, 5 * TS)),
      ], () => { G.t.tm = 2; saveGame(); sc.goto('hq'); });
    } };
}
/** The button: a spotlight closes in on the time machine, plink, and everybody is gone. */
export function launch(sc, done) {
  if (sc.launching) return; sc.launching = true;
  const tm = sc.npcs.tm, cx = tm.x, cy = tm.y - 40;
  // the friends who were following stop following and step inside one by one, then the hero
  const team = [...sc.followers.map((f) => f.spr), ...sc.heroes];
  sc.followers = [];
  // the spotlight: darkness everywhere except a circle, drawn as one very thick ring
  const spot = { r: 420 }, dark = sc.add.graphics().setDepth(800);
  const paint = () => { dark.clear(); dark.lineStyle(900, 0x05060f, 1).strokeCircle(cx, cy, spot.r + 450); };
  sc.cut([
    sc.sDo(() => {
      Chip.sfx('door');
      team.forEach((s, i) => { if (s.isHero) { s.lifted = true; s.body.allowGravity = false; s.body.setVelocity(0, 0); } else s.body.enable = false; sc.tweens.add({ targets: s, x: cx, y: tm.y - 4, alpha: 0, scale: 0.6, delay: i * 110, duration: 420 }); });
    }),
    sc.sWait(700 + team.length * 110),
    sc.sDo(() => { Chip.stop(); tm.play('tm_hum'); paint(); sc.tweens.add({ targets: spot, r: 46, duration: 1900, ease: 'Sine.easeInOut', onUpdate: paint }); }),
    sc.sWait(2400),
    sc.sDo(() => { Chip.sfx('plink'); tm.anims.stop(); tm.setFrame(2); sc.burst(cx, cy, { tex: 'sparkle', tints: [0xffffff, 0x7fd4ff], n: 18, speed: 120, life: 500, grav: 0, depth: 801 }); }),
    sc.sWait(500),
    sc.sDo(() => { Chip.sfx('timewarp'); tm.setVisible(false); sc.burst(cx, cy, { tex: 'sparkle', tints: [0xffffff, 0x7fd4ff, 0xc08cff], n: 40, speed: 190, life: 900, grav: 0, depth: 801 }); sc.tweens.add({ targets: spot, r: 0, duration: 700, onUpdate: paint }); }),
    sc.sWait(1300),
  ], () => { if (done) return done(); G.t.tm = 4; G.t.worm = 'first'; saveGame(); sc.goto('wormhole'); });
}

// ---------------------------------------------------------------- the main meeting room
export function hq() {
  const b = new LevelBuilder(30, 18);
  b.rect(0, 0, 30, 2, T.SHIP).rect(0, 0, 1, 18, T.SHIP).rect(29, 0, 1, 18, T.SHIP).ground(0, 30, 11, 'ship');
  b.spawn('start', 4, 11);
  b.ent('deco', 15, 11, { tex: 'table_hq', depth: 19 }).ent('deco', 15, 7, { tex: 'screen', anim: 'screen_alert', depth: 3 });
  [7, 23].forEach((x) => b.ent('deco', x, 11, { tex: 'chair', depth: 3 }));
  b.zone(0, 30, { bg: 'tbase', music: 'base', title: 'THE MEETING ROOM' });
  return { ...b.done(), save: false, stage: 'village', pick: nop, noBar: true,
    onStart(sc) {
      const h = sc.heroes[0], y = 11 * TS, el = sc.actor('electro', h.x + 20, y);
      const rest = ['water', 'plant', 'polly', 'gust', 'icy', 'shine', 'boulder'].filter((id) => !sc.heroes.some((q) => q.heroId === id)).map((id, i) => sc.actor(id, 31 * TS + i * 16, y, { flip: true }));
      sc.cut([
        sc.sAll(sc.sWalk(el, 8 * TS), sc.sWalk(h, 6 * TS), ...rest.map((a, i) => sc.sWalk(a, (11.5 + i * 2.2) * TS, 120))),
        sc.sSay([
          { who: 'water', text: "What's the situation?" },
          { who: 'boulder', text: 'Is it bad guys? I will get my rocks.' },
          { who: 'inferno', text: 'No bad guys. Electro wants to show us a new time machine he made.' },
          { who: 'polly', text: 'A TIME machine? Can we go and see the dinosaurs?' },
          { who: 'electro', text: 'We can go and see ANY time.' },
          { who: 'gust', text: 'What if we get lost in time?' },
          { who: 'electro', text: 'Then we will be early. Or late. One of those.' },
          { who: 'everyone', text: 'TEAM JUSTICE, LET US GO!' },
        ]),
      ], () => { G.t.tm = 3; G.heroes = NINE.slice(); G.active = ['inferno', 'water']; saveGame(); sc.goto('eroom'); });
    } };
}

// ================================================================ THE WORMHOLE
const TUMBLE = 6.5;
export function wormhole() {
  const b = new LevelBuilder(24, 14);
  b.ground(0, 24, 13, 'hub').spawn('start', 12, 13);
  b.zone(0, 24, { bg: 'space', music: 'wormhole' });
  return { ...b.done(), save: false, stage: 'village', noFollow: true, noBar: true, pick: nop, onPower: () => true,
    init(sc) {
      sc.heroes.forEach((h) => { h.frozen = true; h.setVisible(false); });
      const S = sc.worm = { t: 0, g: sc.add.graphics().setScrollFactor(0).setDepth(100), team: [], cry: 0, done: false };
      NINE.forEach((id, i) => S.team.push(sc.add.sprite(W / 2, H / 2, 'hero_' + id, 9).setScrollFactor(0).setDepth(110 + i)));
      S.stars = sc.add.particles(W / 2, H / 2, 'px', { speed: { min: 60, max: 220 }, angle: { min: 0, max: 360 }, lifespan: 900, frequency: 22, scale: { start: 0.4, end: 1.6 }, tint: [0xffffff, 0xc08cff, 0x7fd4ff], alpha: { start: 0, end: 1 } }).setScrollFactor(0).setDepth(105);
    },
    tick(sc, dt) {
      const S = sc.worm, g = S.g, N = 13;
      S.t += dt;
      g.clear(); g.fillStyle(0x12083a, 1).fillRect(0, 0, W, H);
      for (let i = 0; i < N; i++) { // rings rushing past: a purple and blue tunnel
        const k = ((i + S.t * 2.4) % N) / N, r = 5 + k * k * 250;
        const cx = W / 2 + Math.sin(S.t * 1.3 + k * 5) * 22 * (1 - k), cy = H / 2 + Math.cos(S.t * 1.1 + k * 4) * 14 * (1 - k);
        g.lineStyle(2 + k * 12, i % 2 ? 0x8a3fe0 : 0x2f6bff, 0.2 + 0.7 * k).strokeEllipse(cx, cy, r * 2.3, r * 1.6);
      }
      S.team.forEach((s, i) => { // everybody tumbles, waving their arms
        const a = S.t * (1.2 + (i % 3) * 0.3) + i * 0.7, rad = 34 + 26 * Math.sin(S.t * 0.9 + i * 1.9);
        s.setPosition(W / 2 + Math.cos(a) * rad * 1.9, H / 2 + Math.sin(a) * rad * 1.05).setAngle(S.t * (140 + i * 22) * (i % 2 ? 1 : -1)).setFrame(Math.floor(S.t * 9 + i) % 2 ? 9 : 6).setScale(1 + 0.25 * Math.sin(S.t * 2 + i));
      });
      S.cry -= dt;
      if (S.cry <= 0) { // AAAH!
        S.cry = 0.5; const s = S.team[Math.floor(Math.random() * S.team.length)];
        const t = label(sc, s.x, s.y - 18, ['AAAH!', 'WHOA!', 'AAAAAH!', 'WHEEE!'][Math.floor(Math.random() * 4)], { ox: 0.5, color: '#ffe14d', depth: 130 });
        sc.tweens.add({ targets: t, y: t.y - 16, alpha: 0, duration: 800, onComplete: () => t.destroy() });
      }
      if (S.t > TUMBLE && !S.done) {
        S.done = true;
        if (G.t.worm === 'collapse') { G.t.worm = null; G.level = 'collapse'; G.cp = null; G.flags = {}; saveGame(); return sc.goto('collapse'); } // Time Terry is folding time up
        if (G.t.worm === 'home') { G.t.worm = null; G.level = 'finale'; G.cp = null; G.flags = {}; saveGame(); return sc.goto('finale'); }
        const at = { first: 'start', past: 'past', future: 'present' }[G.t.worm] || 'start'; // where in the Time World the tunnel lets them out
        G.t.worm = null; G.level = 'timehub'; saveGame();
        sc.goto('timehub', at);
      }
    } };
}

// ================================================================ THE TIME WORLD
// Like the Door World of the first game, but with no doors: the farther you walk, the later the time.
const GATES = [['past', 30, 0xc08cff, 'THE PAST', '#c08cff'], ['present', 54, 0x8ae65a, 'THE PRESENT', '#9af07a'], ['future', 78, 0x7fe8ff, 'THE FUTURE', '#7fe8ff']];
export function timehub() {
  const b = new LevelBuilder(100, 22), g = 16;
  const open = { past: true, present: !!G.t.pastDone, future: !!G.t.presentDone };
  b.ground(0, 100, g, 'hub');
  b.ent('deco', 6, g, { tex: 'tm' }).spawn('start', 11, g);
  if (G.t.league) b.ent('sign', 14, g, { text: trickSign() });
  b.ent('deco', 16, g, { tex: 'hourglass' }).ent('deco', 42, g - 6, { tex: 'clockruin', depth: 2 }).ent('deco', 66, g - 7, { tex: 'clockruin', depth: 2, flip: true }).ent('deco', 90, g, { tex: 'hourglass' });
  b.plat(20, g - 3, 3, T.CLOUD).gemRow(20, g - 4, 3).plat(38, g - 3, 3, T.CLOUD).plat(42, g - 5, 3, T.CLOUD).gemRow(42, g - 6, 3).plat(62, g - 3, 4, T.CLOUD).gemRow(62, g - 4, 4, 1).gemRow(86, g - 1, 4, 2);
  GATES.forEach(([k, x, tint], i) => {
    b.spawn(k, x - 5, g);
    b.ent('deco', x - 2, g, { tex: 'arrowsign', frame: open[k] ? i : 3, depth: 4 });
    b.ent('deco', x + 2, g, { tex: 'timegate', anim: 'timegate_spin', tint: open[k] ? tint : 0x8088a0, alpha: open[k] ? 1 : 0.4, depth: 4 });
    b.ent('door', x + 2, g, { hidden: true, prompt: open[k] ? 'GO TO ' + GATES[i][3] : 'NOT YET', fn: (sc) => gate(sc, k, open[k]) });
  });
  b.zone(0, 100, { bg: 'timeworld', music: 'timehub', title: 'THE TIME WORLD', sub: 'EVERY STEP IS A DIFFERENT TIME', sparkle: true });
  return { ...b.done(), stage: 'timehub',
    init(sc) { GATES.forEach(([k, x, , name, color]) => label(sc, x * TS + 8, (g - 5) * TS + 4, name, { ox: 0.5, fixed: false, depth: 6, color: open[k] ? color : '#8088a0' })); },
    onStart(sc) {
      if (G.t.hub) return;
      G.t.hub = true;
      sc.dialog.say([
        { who: 'gust', text: 'Is everybody in one piece? I think I left my tummy in the tunnel.' },
        { who: 'electro', text: 'It worked! This is the Time World. Here, every step you take is a different time.' },
        { who: 'polly', text: 'Which way are the dinosaurs?' },
        { who: 'electro', text: 'Follow the arrows. The first one says THE PAST.' },
      ]);
    } };
}
function gate(sc, k, open) {
  if (!open) { Chip.sfx('nope'); return sc.say2(k === 'present' ? 'NOT YET! THE PAST COMES FIRST.' : 'NOT YET! FIRST THE PAST, THEN THE PRESENT.', 2.6); }
  Chip.sfx('warp');
  if (k === 'past') {
    if (G.t.pastDone) return sc.say2('THE PAST IS SAFE NOW.\nKEEP WALKING TO THE PRESENT!', 2.6);
    G.flags = {}; G.cp = null; return sc.goto('past');
  }
  if (k === 'present') { G.flags = {}; G.cp = null; return sc.goto('present'); }
  G.flags = {}; G.cp = null; sc.goto('future');
}
