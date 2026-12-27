// Traveling Through Time, part three: the dark future and the Gremlin King (stage 4), the hall of donuts, Time Terry
// and the Time World folding up (stage 5), and the silliest fight of all, back home in the present (stage 6).
import { LevelBuilder } from '../level/builder.js';
import { T } from '../gfx/tiles.js';
import { G, saveGame } from '../state.js';
import { Chip } from '../audio/chip.js';
import { label, hex } from '../game/ui.js';
import { HEROES } from '../gfx/heroes.js';
import { NINE } from './TimePlay.js';
import { launch } from './levels_a.js';

const TS = 16;
const nop = () => {};
const say = (sc, who, ...texts) => sc.dialog.say(texts.map((text) => ({ who, text })));
const DARKFOG = { tex: 'fogwall', anim: 'fogwall_swirl', tint: 0x8a5fd0, weak: 'wind', tip: "DARK FOG! ONLY GUST'S WIND\nCAN BLOW IT AWAY!" };
const rnd = (a, b) => a + Math.random() * (b - a);
/** A word that pops up and floats away. */
function pop(sc, x, y, text, color = '#ffe14d') {
  const t = label(sc, x, y, text, { ox: 0.5, fixed: false, depth: 45, color });
  sc.tweens.add({ targets: t, y: y - 22, alpha: 0, duration: 900, onComplete: () => t.destroy() });
}

// ================================================================ STAGE 4: THE DARK FUTURE
export function future() {
  const b = new LevelBuilder(206, 22), g = 16;
  b.ground(0, 206, g, 'dark');
  const deco = (x, tex, o = {}) => b.ent('deco', x, g, { tex, depth: 2, ...o });

  // --- the village, a hundred years from now
  deco(5, 'tm'); b.spawn('start', 9, g);
  b.ent('sign', 12, g, { text: 'BY ORDER OF THE KING: NO SUNSHINE. NO SMILING. NO DONUTS (THEY ARE ALL MINE).' });
  deco(17, 'ruinhouse', { depth: 1 }); deco(22, 'streetlamp', { anim: 'streetlamp_flicker' });
  b.ent('deco', 18, g - 1, { tex: 'poster_king', depth: 2 });
  deco(27, 'kingstatue');
  b.ent('door', 27, g, { hidden: true, prompt: 'READ', fn: (sc) => say(sc, 'note', 'A statue of a small gremlin in a very big crown. It says: ALL HAIL THE GREMLIN KING, WHO WON WITHOUT A FIGHT.') });
  deco(32, 'barrel', { frame: 1, depth: 4 });
  b.ent('door', 32, g, { hidden: true, prompt: 'TALK', fn: (sc) => sc.dialog.say([
    { who: 'hider', text: 'Psst! Are you heroes? REAL heroes? We have not had heroes for a hundred years.' },
    { who: 'hider', text: 'The Gremlin King lives in the castle at the end of this road. His minions are everywhere.' },
    { who: 'hider', text: 'They look scary. But between you and me, the floaty ones cannot stand the light.' },
    { who: 'shine', text: 'Light is kind of my thing.' },
  ]) });
  deco(37, 'ruinhouse', { flip: true, depth: 1 }); deco(41, 'deadtree', { depth: 1 });
  b.gemRow(20, g - 1, 3).gemRow(34, g - 1, 3);

  // --- the dark road
  b.ent('grem', 46, g).gemRow(43, g - 1, 3);
  b.pit(50, 53, g).gemRow(49, g - 3, 5, 2);
  b.ent('grem', 58, g).plat(59, g - 3, 3).gemRow(59, g - 4, 3);
  deco(63, 'streetlamp', { anim: 'streetlamp_flicker' }); b.ent('wisp', 66, g);
  b.pit(70, 73, g).gemRow(69, g - 3, 5, 2);
  b.block(75, g - 2, 3, 'dark', 2).gemRow(75, g - 3, 3).ent('chomp', 81, g);
  deco(79, 'deadtree', { depth: 1 });
  b.plat(84, g - 4, 3).ent('heart', 85, g - 5);
  b.ent('flag', 90, g);

  // --- the broken town
  deco(94, 'ruinhouse', { depth: 1 }); b.ent('deco', 95, g - 1, { tex: 'poster_king', depth: 2 });
  b.ent('wall', 99, g, { h: 12, ...DARKFOG });
  b.ent('sign', 96, g, { text: "Thick, dark fog. Only GUST'S WIND can blow it away. (The King's cloak is made of the same stuff.)" });
  b.ent('grem', 104, g).ent('grem', 109, g).gemRow(105, g - 1, 4);
  b.plat(112, g - 3, 3).plat(116, g - 6, 3).gemRow(116, g - 7, 3).plat(121, g - 3, 3);
  b.ent('wisp', 118, g).ent('chomp', 125, g);
  deco(114, 'streetlamp', { anim: 'streetlamp_flicker' }); deco(128, 'ruinhouse', { flip: true, depth: 1 });
  b.pit(131, 134, g).gemRow(130, g - 3, 5, 2);
  b.ent('crate', 138, g, { h: 2 }).gemRow(139, g - 1, 3).ent('heart', 142, g - 1);
  b.ent('flag', 145, g);

  // --- the road up to the castle
  deco(148, 'darktorch', { anim: 'darktorch_burn' }); deco(160, 'darktorch', { anim: 'darktorch_burn' }); deco(172, 'darktorch', { anim: 'darktorch_burn' });
  b.ent('grem', 152, g).ent('wisp', 156, g).pit(162, 165, g).gemRow(161, g - 3, 5, 2);
  b.block(167, g - 2, 3, 'dark', 2).block(170, g - 4, 3, 'dark', 4).gemRow(170, g - 5, 3);
  b.ent('chomp', 177, g).ent('grem', 182, g).ent('wisp', 186, g);
  deco(180, 'kingstatue'); deco(184, 'deadtree', { depth: 1 });
  deco(196, 'darkgate', { depth: 1 });
  b.ent('deco', 191, g - 3, { tex: 'darkbanner', anim: 'darkbanner_wave', depth: 2 }).ent('deco', 201, g - 3, { tex: 'darkbanner', anim: 'darkbanner_wave', depth: 2 });
  b.ent('door', 196, g, { hidden: true, prompt: 'INTO THE CASTLE', fn: (sc) => { G.flags = {}; G.cp = null; sc.goto('castle'); } });
  b.rect(203, 0, 3, 22, T.DARK);

  b.zone(0, 206, { bg: 'darkfuture', music: 'darkfuture', title: 'THE FUTURE', sub: 'STAGE 4: A PLANET IN THE DARK' });
  return { ...b.done(), stage: 'future',
    onStart(sc) {
      if (G.t.futureIntro) return;
      G.t.futureIntro = true; saveGame();
      sc.dialog.say([
        { who: 'inferno', text: 'THIS is the future? Who turned off the sky?' },
        { who: 'electro', text: 'My clock says this is our own village, on Planet Lumina, one hundred years from now.' },
        { who: 'shine', text: 'Lumina means LIGHT. Our entire planet is covered in darkness!' },
        { who: 'polly', text: 'Look at that statue. Is that... the bored little bad guy who wanted to play checkers?' },
        { who: 'boulder', text: 'He seemed nice.' },
        { who: 'water', text: 'He has a crown now. And a castle. Come on, team. Let us find out what happened.' },
      ]);
    } };
}

// ---------------------------------------------------------------- the castle of the Gremlin King
export function castle() {
  const b = new LevelBuilder(150, 22), g = 16;
  b.ground(0, 150, g, 'stone');
  const torch = (...xs) => xs.forEach((x) => b.ent('deco', x, g, { tex: 'darktorch', anim: 'darktorch_burn', depth: 2 }));
  const banner = (...xs) => xs.forEach((x) => b.ent('deco', x, g - 4, { tex: 'darkbanner', anim: 'darkbanner_wave', depth: 1 }));
  b.rect(0, 0, 1, 22, T.STONE);
  b.spawn('start', 4, g);
  b.ent('sign', 8, g, { text: 'THE CASTLE OF THE GREMLIN KING. WIPE YOUR FEET. ACTUALLY, DO NOT COME IN AT ALL.' });
  torch(6, 20, 34, 48, 72, 88); banner(12, 28, 42, 80, 94);

  // --- the front hall
  b.ent('grem', 15, g).gemRow(11, g - 1, 3);
  b.plat(18, g - 3, 3).gemRow(18, g - 4, 3);
  b.pit(24, 27, g).gemRow(23, g - 3, 5, 2);
  b.ent('chomp', 31, g).ent('wisp', 36, g).gemRow(32, g - 1, 4);
  b.block(40, g - 2, 3, 'stone', 2).block(43, g - 4, 3, 'stone', 4).gemRow(43, g - 5, 3).block(46, g - 2, 3, 'stone', 2);
  b.ent('grem', 52, g).ent('grem', 57, g);
  b.ent('deco', 55, g - 1, { tex: 'poster_king', depth: 2 });
  b.ent('wall', 62, g, { h: 12, ...DARKFOG });
  b.ent('flag', 66, g);

  // --- the long gallery
  b.pit(70, 73, g).gemRow(69, g - 3, 5, 2);
  b.ent('chomp', 77, g).plat(79, g - 3, 3).ent('heart', 80, g - 4);
  b.pit(84, 87, g).gemRow(83, g - 3, 5, 2);
  b.ent('wisp', 90, g).ent('grem', 93, g).ent('deco', 97, g, { tex: 'kingstatue', depth: 2 });
  b.ent('flag', 100, g);

  // --- the throne room
  b.ent('deco', 135, g, { tex: 'throne', depth: 1 });
  torch(108, 118, 128, 139); banner(113, 123, 131);
  b.rect(142, 0, 8, 22, T.STONE);
  b.ent('boss', 121, g, { kind: 'gking', arena: [108, 141, g], music: 'kingboss', // close enough to see him as he starts shouting
    intro: [
      { who: 'gking', text: 'WHO DARES WALK INTO MY CASTLE WITHOUT AN APPOINTMENT?' },
      { who: 'polly', text: 'It IS him! The bored little bad guy from our village!' },
      { who: 'gking', text: 'LITTLE? I am the GREMLIN KING! I have ruled this whole planet for a hundred years!' },
      { who: 'inferno', text: 'How? You could not even win at checkers.' },
      { who: 'gking', text: 'I did not need to WIN. I only needed you to be HUNGRY. Minions! GET THEM!' },
      { who: 'gust', text: 'His cloak is made of darkness. Leave it to me: one good gust and it is gone!' },
    ],
    again: [{ who: 'gking', text: 'Back again? Did you make an appointment this time?' }],
    defeat: [
      { who: 'gking', text: 'Ow! OW! No fair! There are so many of you!' },
      { who: 'gking', text: 'Fine. You win TODAY. But it does not matter. I already won, a hundred years ago!' },
      { who: 'gking', text: 'Go on. Have a look in my trophy hall. Hee hee hee...' },
      { who: 'boulder', text: 'I do not like that laugh.' },
    ],
    prize: (sc) => {
      G.flags.prize = true; G.t.kingDone = true; saveGame(); sc.setPaused(true);
      sc.dialog.showCard('YOU WON! STAGE 4 COMPLETE', [
        'The Gremlin King scampers off into the dark, still giggling.',
        `You have ${G.gems} gems.`,
        'What did he mean? His trophy hall is right behind the throne...',
      ], () => { Object.assign(G, { hearts: 3, cp: null, flags: {} }); saveGame(); sc.goto('donuthall'); });
    } });

  b.zone(0, 150, { bg: 'castlein', music: 'castle', title: "THE KING'S CASTLE" });
  return { ...b.done(), stage: 'castle' };
}

// ================================================================ STAGE 5: THE HALL OF DONUTS
const DONUT_NOTES = {
  inferno: 'INFERNO. An orange donut with flame sprinkles. It is still warm.',
  water: 'WATER GIRL. A blue donut covered in tiny drops. It is a little bit soggy.',
  electro: 'ELECTRO. A light blue donut with lightning-shaped sprinkles. It buzzes.',
  plant: 'PLANT WOMAN. A green donut with leaf sprinkles and one pink flower.',
  polly: 'POLLY. A rainbow donut. It keeps trying to turn into a bagel.',
  gust: 'GUST. A purple donut with swirly icing. It wobbles in a wind nobody else can feel.',
  icy: 'ICY. A pale blue donut with snowflake sprinkles. Frosty to touch.',
  shine: 'SHINE. A yellow donut that glows in the dark.',
  boulder: 'BOULDER. A brown donut with rocky chunks. It is very, very still.',
};
export function donuthall() {
  const b = new LevelBuilder(60, 18), g = 11;
  b.rect(0, 0, 60, 2, T.STONE).rect(0, 0, 1, 18, T.STONE).rect(59, 0, 1, 18, T.STONE).ground(0, 60, g, 'stone');
  b.spawn('start', 4, g);
  [3, 30, 56].forEach((x) => b.ent('deco', x, g, { tex: 'darktorch', anim: 'darktorch_burn', depth: 2 }));
  NINE.forEach((id, i) => {
    const x = 9 + i * 4;
    b.ent('deco', x, g, { tex: 'donutcase', frame: i, depth: 3 });
    b.ent('door', x, g, { hidden: true, prompt: 'LOOK', fn: (sc) => say(sc, 'note', DONUT_NOTES[id]) });
  });
  b.ent('deco', 50, g, { tex: 'booktable', depth: 3 });
  b.ent('door', 50, g, { hidden: true, prompt: 'READ THE BOOK', fn: (sc) => readBook(sc) });
  b.zone(0, 60, { bg: 'donuthall', music: 'donuthall', title: 'THE TROPHY HALL', sub: 'STAGE 5' });
  return { ...b.done(), stage: 'donuthall',
    init(sc) { // a name over every glass case
      NINE.forEach((id, i) => label(sc, (9 + i * 4) * TS + 8, g * TS - (i % 2 ? 68 : 57), HEROES[id].name, { ox: 0.5, fixed: false, depth: 6, color: HEROES[id].light }));
    },
    onStart(sc) {
      if (G.t.hallIntro) return;
      G.t.hallIntro = true; saveGame();
      sc.dialog.say([
        { who: 'water', text: 'What IS this place?' },
        { who: 'icy', text: 'Glass cases. A whole bunch of them. And every one is holding... a donut?' },
        { who: 'shine', text: 'There are names over them. Wait. Those are OUR names.' },
        { who: 'inferno', text: 'There is a book on that small table at the end. Maybe it explains.' },
      ]);
    } };
}
function readBook(sc) {
  if (sc.reading) return; sc.reading = true;
  sc.dialog.say([
    { who: 'book', text: 'THE DAY I WON. By me, the King.' },
    { who: 'book', text: 'One day the heroes of Team Justice got a box of donuts. One donut for each of them. A present from a secret friend! (It was me.)' },
    { who: 'book', text: 'They all ate their donut. Every single one of them.' },
    { who: 'book', text: 'And then the heroes all turned into donuts themselves.' },
    { who: 'book', text: 'With no heroes left, I could take over the whole world. So I did. THE END.' },
    { who: 'book', text: 'P.S. I keep them in glass cases so that nobody eats them. I am not a MONSTER.' },
    { who: 'inferno', text: 'Those donuts... are US?!' },
    { who: 'boulder', text: 'I look delicious.' },
    { who: 'electro', text: 'That box of donuts gets delivered in OUR time. Today! Right after we get home!' },
    { who: 'water', text: 'Then we go back, and we make sure nobody takes a single bite.' },
    { who: 'inferno', text: 'To the time machine, everybody. RUN!' },
  ], () => { G.t.book = true; Object.assign(G, { cp: null, flags: {} }); saveGame(); Chip.sfx('alarm2'); sc.goto('runback'); });
}

// ---------------------------------------------------------------- the run back to the time machine (right to left)
export function runback() {
  const b = new LevelBuilder(132, 22), g = 16;
  b.ground(0, 132, g, 'dark');
  const deco = (x, tex, o = {}) => b.ent('deco', x, g, { tex, depth: 2, ...o });
  b.rect(129, 0, 3, 22, T.DARK);
  deco(124, 'darkgate', { depth: 1 }); b.spawn('start', 119, g).spawn('mid', 64, g);
  [116, 100, 84].forEach((x) => deco(x, 'darktorch', { anim: 'darktorch_burn' }));
  b.ent('grem', 110, g).ent('wisp', 104, g).gemRow(106, g - 1, 4);
  b.pit(96, 99, g).gemRow(95, g - 3, 5, 2);
  b.ent('chomp', 90, g).block(86, g - 2, 3, 'dark', 2).gemRow(86, g - 3, 3);
  b.ent('grem', 80, g).ent('grem', 76, g);
  deco(72, 'ruinhouse', { depth: 1 });
  if (!G.t.plot) b.ent('touch', 68, g, { r: 12, tall: true, once: true, fn: (sc) => { G.t.plot = true; saveGame(); sc.goto('plot'); } });
  // the second half: the village, and the way home
  deco(60, 'streetlamp', { anim: 'streetlamp_flicker' }); deco(56, 'deadtree', { depth: 1 });
  b.ent('wisp', 54, g).pit(48, 51, g).gemRow(47, g - 3, 5, 2);
  b.ent('chomp', 43, g).ent('heart', 40, g - 1).plat(36, g - 3, 3).gemRow(36, g - 4, 3);
  b.ent('grem', 32, g).ent('grem', 27, g).ent('wisp', 22, g);
  deco(30, 'kingstatue'); deco(18, 'ruinhouse', { flip: true, depth: 1 }); deco(13, 'streetlamp', { anim: 'streetlamp_flicker' });
  b.ent('deco', 6, g, { tex: 'tm', id: 'tm', depth: 6 });
  b.ent('door', 6, g, { hidden: true, prompt: 'THE TIME MACHINE', fn: (sc) => sc.dialog.say([
    { who: 'electro', text: 'Everybody in! Next stop: home, five minutes before the donuts arrive.' },
    { who: 'gust', text: 'Is it just me, or does the sky look... wobbly?' },
  ], () => launch(sc, () => { G.t.worm = 'collapse'; saveGame(); sc.goto('wormhole'); })) });
  b.rect(0, 0, 1, 22, T.DARK);
  b.zone(0, 132, { bg: 'darkfuture', music: 'kingboss', title: 'RUN!', sub: 'BACK TO THE TIME MACHINE' });
  return { ...b.done(), stage: 'runback', left: true,
    init(sc) { sc.heroes.forEach((h) => { h.facing = -1; h.setFlipX(true); }); },
    onStart(sc) { sc.say2(G.t.plot ? 'THE SKY IS CRACKING! GET TO THE TIME MACHINE!' : 'THE ALARM! RUN LEFT, BACK TO THE TIME MACHINE!', 3.5); } };
}

// ---------------------------------------------------------------- meanwhile, in the throne room...
export function plot() {
  const b = new LevelBuilder(26, 18), g = 11;
  b.rect(0, 0, 26, 2, T.STONE).rect(0, 0, 1, 18, T.STONE).rect(25, 0, 1, 18, T.STONE).ground(0, 26, g, 'stone');
  b.spawn('start', 13, g);
  b.ent('deco', 9, g, { tex: 'throne', depth: 1 });
  [4, 21].forEach((x) => b.ent('deco', x, g, { tex: 'darktorch', anim: 'darktorch_burn', depth: 2 }));
  [6, 14, 19].forEach((x) => b.ent('deco', x, g - 4, { tex: 'darkbanner', anim: 'darkbanner_wave', depth: 1 }));
  b.zone(0, 26, { bg: 'castlein', music: 'plot', title: 'MEANWHILE...' });
  return { ...b.done(), save: false, stage: 'runback', noFollow: true, noBar: true, noTricks: true, pick: nop, onPower: () => true,
    init(sc) { sc.heroes.forEach((h) => { h.frozen = true; h.setVisible(false); }); },
    onStart(sc) {
      const y = g * TS;
      const king = sc.add.sprite(9 * TS + 8, y, 'gking', 5).setOrigin(0.5, 1).setDepth(5);
      let rift, terry;
      sc.cut([
        sc.sSay([
          { who: 'gking', text: 'They read my book! They know about the donuts!' },
          { who: 'gking', text: 'If they get back to their own time, they will not eat them. And then I never get to be king!' },
        ]),
        sc.sDo(() => {
          Chip.sfx('timewarp'); king.play('gking_idle');
          rift = sc.add.sprite(17 * TS, y - 4, 'rift', 0).setOrigin(0.5, 1).setDepth(4).setScale(0.1, 0.6).play('rift_pulse');
          sc.tweens.add({ targets: rift, scaleX: 0.7, duration: 500 });
          terry = sc.add.sprite(17 * TS, y, 'terry', 0).setOrigin(0.5, 1).setDepth(6).setAlpha(0).setFlipX(true).play('terry_idle');
          sc.tweens.add({ targets: terry, alpha: 1, duration: 600, delay: 350 });
        }),
        sc.sWait(1100),
        sc.sSay([
          { who: 'terry', text: 'Did somebody say TIME? Time Terry, at your service. I fix time. I break time. Mostly I break it.' },
          { who: 'gking', text: 'Terry! Those heroes are running for their time machine. Stop them from getting home!' },
          { who: 'terry', text: 'Easy. I will fold the whole Time World up like a paper airplane. With them inside it.' },
          { who: 'gking', text: 'Is that safe?' },
          { who: 'terry', text: 'Not even a little bit.' },
        ]),
        sc.sDo(() => { terry.play('terry_cast'); Chip.sfx('evil'); sc.cameras.main.shake(700, 0.006); sc.tweens.add({ targets: rift, scaleX: 1.6, scaleY: 1.3, duration: 900 }); }),
        sc.sWait(1300),
      ], () => sc.goto('runback', 'mid'));
    } };
}

// ---------------------------------------------------------------- the Time World folds in on itself
const WALL_SPEED = 56, WALL_GAP = 280;
export function collapse() {
  const b = new LevelBuilder(206, 22), g = 16;
  b.ground(0, 206, g, 'hub');
  const deco = (x, tex, o = {}) => b.ent('deco', x, g, { tex, depth: 2, ...o });
  b.spawn('start', 9, g);
  // every time at once: ferns from the past, houses from the present, ruins from the future
  deco(4, 'tm'); deco(14, 'hourglass'); deco(22, 'treefern'); deco(31, 'house', { depth: 1 }); deco(43, 'ruinhouse', { depth: 1 }); deco(54, 'cycad');
  b.ent('deco', 62, g - 6, { tex: 'clockruin', depth: 1 });
  deco(74, 'bigtree', { depth: 1 }); deco(88, 'kingstatue'); deco(97, 'mossrock'); deco(108, 'deadtree', { depth: 1 }); deco(131, 'house', { depth: 1, flip: true });
  b.ent('deco', 140, g - 7, { tex: 'clockruin', depth: 1, flip: true });
  deco(150, 'treefern'); deco(158, 'streetlamp', { anim: 'streetlamp_flicker' }); deco(171, 'ruinhouse', { depth: 1, flip: true }); deco(178, 'hourglass'); deco(187, 'cycad');

  b.gemRow(13, g - 1, 4).pit(19, 22, g).gemRow(18, g - 3, 5, 2);
  b.ent('raptor', 28, g).plat(32, g - 3, 3).gemRow(32, g - 4, 3);
  b.pit(37, 40, g).gemRow(36, g - 3, 5, 2).ent('grem', 46, g);
  b.block(50, g - 2, 3, 'hub', 2).gemRow(50, g - 3, 3).ent('wisp', 56, g);
  b.pit(59, 62, g).gemRow(58, g - 3, 5, 2);
  b.ent('flag', 66, g).ent('heart', 68, g - 1);
  b.ent('raptor', 73, g).ent('chomp', 80, g).pit(84, 87, g).gemRow(83, g - 3, 5, 2);
  b.plat(90, g - 3, 3, T.CLOUD).gemRow(90, g - 4, 3).ent('grem', 94, g).pit(100, 103, g).gemRow(99, g - 3, 5, 2);
  b.ent('flag', 107, g);
  // the long crack: hop across the clouds (or fly!)
  b.pit(112, 125, g).plat(115, g, 2, T.CLOUD).plat(119, g, 2, T.CLOUD).plat(122, g, 1, T.CLOUD).gemRow(113, g - 3, 12, 1);
  b.ent('raptor', 130, g).ent('wisp', 135, g).ent('grem', 139, g).pit(143, 146, g).gemRow(142, g - 3, 5, 2);
  b.ent('flag', 151, g).ent('heart', 153, g - 1);
  b.ent('chomp', 158, g).pit(163, 166, g).gemRow(162, g - 3, 5, 2).ent('raptor', 171, g);
  b.block(175, g - 2, 3, 'hub', 2).pit(180, 183, g).gemRow(179, g - 3, 5, 2).ent('grem', 187, g);
  // the way out
  b.ent('deco', 196, g, { tex: 'timegate', anim: 'timegate_spin', tint: 0x8ae65a, depth: 4 });
  b.ent('touch', 196, g, { r: 14, tall: true, once: true, fn: (sc) => escaped(sc) });
  b.rect(200, 0, 6, 22, T.HUB);
  b.zone(0, 206, { bg: 'crumble', music: 'crumble', title: 'TIME IS FOLDING UP!', sub: 'RUN TO THE PRESENT' });
  return { ...b.done(), stage: 'collapse',
    init(sc) {
      label(sc, 196 * TS + 8, (g - 5) * TS + 4, 'THE PRESENT', { ox: 0.5, fixed: false, depth: 6, color: '#9af07a' });
      const C = sc.fold = { x: -80, shards: [], drop: 1.5, rumble: 1, go: false };
      C.dark = sc.add.rectangle(0, 0, 900, 600, 0x06030f).setOrigin(1, 0.5).setDepth(30);
      C.wall = sc.add.sprite(0, 0, 'rift', 0).setOrigin(1, 0.5).setDepth(31).setScale(2).play('rift_pulse');
      foldPlace(sc);
    },
    onStart(sc) {
      const go = () => { sc.fold.go = true; sc.say2('THE CRACK IS COMING! RUN RIGHT!', 3); };
      if (G.t.foldIntro) return go();
      G.t.foldIntro = true; saveGame();
      sc.dialog.say([
        { who: 'electro', text: 'This is NOT where we parked. The Time World is... folding!' },
        { who: 'gust', text: 'Why is there a dinosaur over there? And a gremlin over THERE?' },
        { who: 'electro', text: 'All the times are squishing together. Somebody is doing this on purpose!' },
        { who: 'inferno', text: 'Everything is crumbling! We have to get out of here as fast as we can. Head for the present. GO, GO, GO!' },
      ], go);
    },
    onRespawn(sc) { const C = sc.fold; C.x = Math.min(...sc.heroes.map((q) => q.x)) - 240; C.shards.forEach((s) => s.destroy()); C.shards = []; C.go = true; foldPlace(sc); },
    tick(sc, dt) {
      const C = sc.fold, floor = g * TS;
      if (!C.go || C.out) return;
      const last = sc.heroes.reduce((a, c) => (c.x < a.x ? c : a)), h = sc.heroes[Math.floor(sc.t / 3) % sc.heroes.length]; // the one at the back, and the one the sky is falling on just now
      // the crack in time eats the world from the left
      C.x = Math.max(C.x + WALL_SPEED * dt, last.x - WALL_GAP);
      if (C.x - 18 > last.x) { sc.hurt(last, C.x); C.x = last.x - 120; }
      foldPlace(sc);
      sc.enemies.getChildren().slice().forEach((e) => { if (e.x < C.x - 30) e.destroy(); });
      // bits of the sky fall down
      C.drop -= dt;
      if (C.drop <= 0) {
        C.drop = rnd(0.55, 1.1);
        const s = sc.add.sprite(h.x + rnd(-40, 190), sc.cameras.main.scrollY - 12, 'timeshard', 0).setDepth(24).play('timeshard_spin');
        s.vy = rnd(105, 150); C.shards.push(s);
      }
      C.shards = C.shards.filter((s) => {
        s.y += s.vy * dt;
        const hit = sc.heroes.find((q) => Math.abs(s.x - q.x) < 9 && Math.abs(s.y - (q.y - 12)) < 13);
        if (hit) { sc.hurt(hit, s.x); s.y = floor; }
        if (s.y < floor - 4) return true;
        sc.burst(s.x, floor - 4, { tints: [0xc08cff, 0x7fd4ff, 0xffffff], n: 6, speed: 60, life: 300 }); s.destroy();
        return false;
      });
      C.rumble -= dt;
      if (C.rumble <= 0) { C.rumble = rnd(2.4, 3.6); sc.cameras.main.shake(260, 0.004); Chip.sfx('crumble'); }
    } };
}
function foldPlace(sc) {
  const C = sc.fold, cy = sc.cameras.main.scrollY + 108;
  C.wall.setPosition(C.x, cy); C.dark.setPosition(C.x - 70, cy);
}
function escaped(sc) {
  const C = sc.fold;
  if (C.out) return; C.out = true;
  C.shards.forEach((s) => s.destroy()); C.shards = [];
  Chip.sfx('warp');
  sc.dialog.say([
    { who: 'electro', text: 'The gate to the present! Everybody JUMP!' },
    { who: 'boulder', text: 'I do not jump. I fall forwards.' },
  ], () => {
    sc.setPaused(true);
    sc.dialog.showCard('STAGE 5 COMPLETE!', [
      'You outran the end of time itself.',
      'The Time World folds up behind you with a very small pop.',
      'One thing left to do: stop those donuts!',
    ], () => { Object.assign(G, { hearts: 3, cp: null, flags: {} }); G.t.foldDone = true; G.level = 'finale'; saveGame(); sc.goto('finale'); });
  });
}

// ================================================================ STAGE 6: THE DONUTS
const SMASH = { fire: 'BURNED!', water: 'SOGGY!', bolt: 'ZAPPED!', plant: 'TANGLED!', wind: 'BLOWN AWAY!', ice: 'FROZEN!', light: 'TOASTED!', earth: 'SQUISHED!', star: 'BLASTED!', stomp: 'STOMPED!', wave: 'OBLITERATED!' };
const STARES = ['...', '?', '...!?', 'UM.', '...'];
export function finale() {
  const b = new LevelBuilder(92, 22), g = 16;
  b.ground(0, 92, g, 'grass').surface(0, 14, g, T.METAL).surface(18, 84, g, T.COBBLE);
  b.ent('deco', 5, g, { tex: 'base' }).ent('deco', 13, g, { tex: 'tm', depth: 2 });
  b.spawn('start', 18, g);
  [24, 62, 76].forEach((x, i) => b.ent('deco', x, g, { tex: 'house', flip: i % 2 === 1, depth: 1 }));
  b.ent('deco', 87, g, { tex: 'bigtree', depth: 1 });
  // the neighbours, who have no idea what is going on
  [[29, 1, false], [44, 0, true], [58, 2, true], [66, 1, true]].forEach(([x, frame, flip], i) => b.ent('deco', x, g, { tex: 'villager', frame, flip, depth: 4, id: 'nb' + i }));
  b.ent('deco', 80, g, { tex: 'gremlin', anim: 'gremlin_idle', flip: true, depth: 5, id: 'gremlin' });
  b.rect(0, 0, 1, 22, T.DIRT).rect(91, 0, 1, 22, T.DIRT);
  b.zone(0, 92, { bg: 'village', music: 'finale', title: 'HOME', sub: 'STAGE 6: THE DONUTS' });
  return { ...b.done(), stage: 'finale',
    init(sc) { sc.fin = { phase: 0, donuts: [], left: 9, stare: 0, nag: 0 }; },
    onStart(sc) { delivery(sc); },
    onFlash(sc, h) { const F = sc.fin; if (F.phase === 1) F.donuts.forEach((d) => { if (!d.gone && Math.hypot(d.x - h.x, d.y - (h.y - 12)) < 84) smash(sc, d, 'light', true); }); },
    onWave(sc, w) { const F = sc.fin; if (F.phase === 1) F.donuts.forEach((d) => { if (!d.gone && Math.abs(d.x - w.x) < 34) smash(sc, d, 'wave', true); }); },
    tick(sc, dt) {
      const F = sc.fin, floor = g * TS;
      if (F.phase === 1) {
        for (const d of F.donuts) {
          if (d.gone) continue;
          d.spr.y = d.y + Math.sin(sc.t * 5 + d.i) * 1.5; // they wobble, looking tasty
          if (d.safe > 0) { d.safe -= dt; continue; }
          for (const s of sc.shots.getChildren().slice()) if (s.active && Math.abs(s.x - d.x) < 12 && Math.abs(s.y - d.y) < 18) { const kind = s.kind; sc.popShot(s); smash(sc, d, kind); break; }
          const on = d.gone ? null : sc.heroes.find((q) => q.body.velocity.y > 40 && Math.abs(q.x - d.x) < 11 && q.y > d.y - 14 && q.y < d.y + 6);
          if (on) { on.body.setVelocityY(-210); smash(sc, d, 'stomp', true); }
        }
        F.stare -= dt;
        if (F.stare <= 0) { F.stare = rnd(1.2, 2.4); const n = sc.npcs['nb' + Math.floor(Math.random() * 4)]; pop(sc, n.x, n.y - 30, STARES[Math.floor(Math.random() * STARES.length)], '#ffffff'); }
      } else if (F.phase === 2) {
        const gr = sc.npcs.gremlin;
        gr.x = 80 * TS + 8 + Math.sin(sc.t * 30) * 1; // shaking in his little boots
        const on = sc.heroes.find((q) => q.body.velocity.y > 40 && Math.abs(q.x - gr.x) < 13 && q.y > floor - 26 && q.y < floor - 4);
        if (on) return dogpile(sc, on);
        F.nag -= dt;
        if (F.nag <= 0 && sc.heroes.some((q) => Math.abs(q.x - gr.x) < 60)) { F.nag = 4; sc.say2('JUMP ON HIM!', 2); }
      }
    } };
}
/** The box of donuts arrives. */
function delivery(sc) {
  const F = sc.fin, h = sc.heroes[0], floor = 16 * TS;
  const man = sc.add.sprite(h.x + 230, floor, 'villager', 2).setOrigin(0.5, 1).setDepth(18.4).setFlipX(true);
  const box = sc.add.sprite(man.x - 12, floor - 8, 'donutbox', 0).setOrigin(0.5, 1).setDepth(18.6);
  sc.cut([
    sc.sSay([
      { who: 'inferno', text: 'We made it! Home sweet home. Everything is still here.' },
      { who: 'icy', text: 'And nobody is a donut. Yet.' },
    ]),
    (next) => sc.tweens.add({ targets: [man, box], x: '-=186', duration: 2100, onComplete: next }),
    sc.sSay([
      { who: 'delivery', text: 'Delivery for Team Justice! One box of donuts. The card says: FROM A SECRET FRIEND.' },
      { who: 'boulder', text: 'Ooh. Donu...' },
      { who: 'everyone', text: 'NOOOOOOOO!' },
      { who: 'electro', text: 'Nobody eats ANYTHING! Those are the donuts from the book!' },
      { who: 'delivery', text: '...I will just leave them here, then.' },
    ]),
    sc.sDo(() => { // the box goes down, the lid comes off, and nine donuts roll out in a row
      box.setPosition(30 * TS, floor).setFrame(1); Chip.sfx('door');
      sc.tweens.add({ targets: man, x: man.x + 260, duration: 2600, onStart: () => man.setFlipX(false), onComplete: () => man.destroy() });
      NINE.forEach((id, i) => {
        const x = (33 + i * 3) * TS + 8, y = floor - 10;
        const spr = sc.add.sprite(box.x, floor - 14, 'donut', i).setDepth(16).setScale(1.25);
        sc.tweens.add({ targets: spr, x, duration: 500 + i * 60, delay: i * 90, ease: 'Sine.easeOut' });
        sc.tweens.add({ targets: spr, y: y - 26, duration: 250 + i * 30, delay: i * 90, yoyo: true, ease: 'Sine.easeOut', onComplete: () => { spr.y = y; } });
        sc.tweens.add({ targets: spr, angle: 360, duration: 500 + i * 60, delay: i * 90 });
        F.donuts.push({ i, id, x, y, spr, hp: 2, safe: 0, gone: false });
      });
    }),
    sc.sWait(1900),
    sc.sDo(() => box.setFrame(2)),
    sc.sSay([{ who: 'inferno', text: 'Team Justice... DESTROY THOSE DONUTS!' }]),
  ], () => { F.phase = 1; sc.say2('SMASH ALL 9 DONUTS!\nUSE ANY POWER, OR JUMP ON THEM', 4); });
}
/** A donut takes a hit. Two hits (or one big one) and it is crumbs. */
function smash(sc, d, kind, big) {
  const F = sc.fin;
  d.hp -= big ? 2 : 1; d.safe = 0.25;
  const tints = [hex(HEROES[d.id].main), hex(HEROES[d.id].light), 0xe8b06a];
  if (d.hp > 0) { // ripped in half
    Chip.sfx('rip'); d.spr.setFrame(10).setTint(tints[0]);
    sc.burst(d.x, d.y, { tints, n: 8, speed: 80, life: 400 });
    return pop(sc, d.x, d.y - 16, 'RIP!', '#ffffff');
  }
  d.gone = true; d.spr.destroy(); F.left -= 1;
  Chip.sfx(F.left % 2 ? 'squash' : 'rip'); sc.cameras.main.shake(120, 0.006);
  const e = sc.add.particles(d.x, d.y, 'donutbit', { frame: [0, 1, 2, 3, 4, 5], speed: { min: 60, max: 170 }, angle: { min: 200, max: 340 }, lifespan: { min: 500, max: 900 }, gravityY: 420, rotate: { min: 0, max: 360 }, emitting: false }).setDepth(40);
  e.explode(10); sc.time.delayedCall(1000, () => e.destroy());
  sc.burst(d.x, d.y, { tints, n: 14, speed: 120, life: 500 });
  pop(sc, d.x, d.y - 16, SMASH[kind] || 'SMASHED!', HEROES[d.id].light);
  if (F.left > 0) return sc.say2(F.left + (F.left === 1 ? ' DONUT LEFT!' : ' DONUTS LEFT!'), 1.4);
  // not a crumb left
  F.phase = 1.5;
  sc.time.delayedCall(900, () => sc.dialog.say([
    { who: 'villager', text: '...' },
    { who: 'mayor', text: 'Are they... fighting breakfast?' },
    { who: 'cook', text: 'I think breakfast lost.' },
    { who: 'boulder', text: 'The donuts started it.' },
    { who: 'electro', text: 'That only leaves the one who SENT them.' },
    { who: 'polly', text: 'Over there, by the big tree! The bored little bad guy!' },
    { who: 'gremlin', text: 'Oh. Hello. Did you, um, like my donuts?' },
  ], () => { F.phase = 2; sc.npcs.gremlin.anims.stop(); sc.npcs.gremlin.setFrame(2); sc.say2('GET HIM! JUMP ON THE GREMLIN!', 4); }));
}
/** Everybody jumps on the gremlin at once. */
function dogpile(sc, h) {
  const F = sc.fin, gr = sc.npcs.gremlin, floor = 16 * TS, gx = 80 * TS + 8;
  F.phase = 3;
  gr.x = gx; gr.setFrame(3); Chip.sfx('squash'); sc.cameras.main.shake(160, 0.008);
  pop(sc, gx, floor - 30, 'SQUISH!');
  const team = [...sc.heroes.filter((q) => q !== h), ...sc.followers.filter((f) => f.kind === 'hero').map((f) => f.spr)]; // the other player's hero piles on first
  sc.followers.forEach((f) => { if (f.kind !== 'hero') f.spr.setVisible(false); });
  sc.followers = [];
  let rift, terry;
  const cheer = (s) => s.play(s.heroId + (sc.anims.exists(s.heroId + '_cheer') ? '_cheer' : '_jump'), true);
  sc.cut([
    sc.sDo(() => {
      h.lifted = true; h.body.allowGravity = false; h.body.setVelocity(0, 0);
      sc.tweens.add({ targets: h, x: gx, y: floor - 8, duration: 200 });
      team.forEach((s, i) => {
        if (s.isHero) { s.lifted = true; s.body.allowGravity = false; s.body.setVelocity(0, 0); } else if (s.body) s.body.enable = false;
        s.setDepth(21 + i * 0.1);
        sc.tweens.add({ targets: s, x: gx + ((i % 3) - 1) * 9, duration: 420, delay: 200 + i * 150 });
        sc.tweens.add({ targets: s, y: floor - 70, duration: 210, delay: 200 + i * 150, ease: 'Sine.easeOut',
          onComplete: () => sc.tweens.add({ targets: s, y: floor - 12 - Math.floor(i / 3) * 12 - (i % 3 === 1 ? 6 : 0), duration: 210, ease: 'Sine.easeIn', onComplete: () => { Chip.sfx('squash'); sc.cameras.main.shake(90, 0.005); pop(sc, s.x, s.y - 34, ['OOF!', 'BONK!', 'SPLAT!', 'BOING!'][i % 4], '#ffffff'); } }) });
      });
    }),
    sc.sWait(500 + team.length * 150 + 500),
    sc.sSay([{ who: 'gremlin', text: 'No. No no no. My donuts! My castle! My hundred years of being king!' }]),
    sc.sDo(() => { Chip.sfx('nooo'); pop(sc, gx, floor - 40, 'NOOOOOOO!', '#ff9a9a'); sc.tweens.add({ targets: gr, alpha: 0, scale: 1.6, duration: 1500 }); }),
    sc.sWait(1700),
    sc.sDo(() => { // everybody climbs off and lines up
      gr.setVisible(false);
      sc.heroes.forEach((q) => { q.lifted = false; });
      [h, ...team].forEach((s, i) => sc.tweens.add({ targets: s, x: gx - 84 + i * 15, y: floor, duration: 420, delay: i * 40, onComplete: () => cheer(s) }));
    }),
    sc.sWait(900),
    sc.sDo(() => { Chip.sfx('cheer'); sc.celebrate(); }),
    sc.sSay([
      { who: 'inferno', text: 'We did it!' },
      { who: 'everyone', text: 'WE SAVED OUR PLANET! HOORAY!' },
      { who: 'villager', text: 'Hooray! ...What did you save it from?' },
      { who: 'boulder', text: 'Breakfast.' },
    ]),
    sc.sDo(() => {
      Chip.sfx('timewarp');
      rift = sc.add.sprite(gx + 54, floor - 4, 'rift', 0).setOrigin(0.5, 1).setDepth(4).setScale(0.1, 0.55).play('rift_pulse');
      sc.tweens.add({ targets: rift, scaleX: 0.6, duration: 400 });
      terry = sc.add.sprite(gx + 54, floor, 'terry', 0).setOrigin(0.5, 1).setDepth(19).setAlpha(0).setFlipX(true).play('terry_idle');
      sc.tweens.add({ targets: terry, alpha: 1, duration: 500, delay: 250 });
    }),
    sc.sWait(900),
    sc.sSay([
      { who: 'terry', text: 'WAIT! If he never becomes king, then he never calls me. And if he never calls me, then I never... oh, bother.' },
    ]),
    sc.sDo(() => { Chip.sfx('plink'); sc.tweens.add({ targets: [terry, rift], alpha: 0, scaleX: 0.05, duration: 500 }); sc.burst(gx + 54, floor - 24, { tex: 'sparkle', tints: [0x7fe8d0, 0xffffff], n: 16, speed: 110, life: 500, grav: 0 }); }),
    sc.sWait(800),
    sc.sSay([
      { who: 'gust', text: 'Who was THAT?' },
      { who: 'electro', text: 'No idea. He seemed busy.' },
      { who: 'inferno', text: 'Team Justice: past, present AND future. Now... who wants a snack that is NOT a donut?' },
    ]),
  ], () => {
    sc.setPaused(true);
    sc.dialog.showCard('THE END', [
      'Planet Lumina is safe: yesterday, today and tomorrow.',
      `You finished with ${G.gems} gems.`,
      'Thank you for playing TEAM JUSTICE: TRAVELING THROUGH TIME!',
    ], () => { Object.assign(G, { hearts: 3, lives: 3, cp: null, flags: {}, level: 'timehub' }); G.t.done = true; saveGame(); sc.leaving = true; sc.cameras.main.fadeOut(500); sc.time.delayedCall(520, () => sc.scene.start('Title')); });
  });
}
