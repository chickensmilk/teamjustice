// Stages 2 to 5 and the ending. Same rules as levels.js: x counts tiles from the left, rows count down
// from the top, and things stand on the row given.
import { LevelBuilder } from './builder.js';
import { T } from '../gfx/tiles.js';
import { G, saveGame } from '../state.js';
import { keys } from './levels.js';
import { Chip } from '../audio/chip.js';
import { Touch } from '../game/touch.js';
import { W } from '../game/ui.js';

const TS = 16;
const RAINBOW = [0xff4d4d, 0xff9a2e, 0xffe14d, 0x4fd35a, 0x3f8cff, 0xa05cff, 0xffffff];
const has = (id) => G.heroes.includes(id);
/** A story moment that happens once per stage. It is remembered, so a checkpoint never replays it. */
const once = (flag, fn) => (sc) => { if (G.flags[flag]) return; G.flags[flag] = true; saveGame(); fn(sc); };
/** Hollow out a room: columns x0 up to (not including) x1, rows y0 to y1. */
const carve = (b, x0, x1, y0, y1) => b.rect(x0, y0, x1 - x0, y1 - y0 + 1, 0);
/** A wall only one power can clear, reaching up to a ceiling so nobody can jump over it. */
const gate = (b, x, floor, ceil, type, props, fill) => { b.rect(x, ceil, 1, floor - 3 - ceil, fill); b.ent(type, x, floor, { h: 3, ...props }); };
const FIELD = { tex: 'forcefield', anim: 'forcefield_hum', weak: 'bolt', tip: "AN ENERGY DOOR! ONLY ELECTRO'S\nLIGHTNING CAN SWITCH IT OFF!" };
const FOG = { tex: 'fogwall', anim: 'fogwall_swirl', weak: 'wind', tip: "THICK FOG! ONLY GUST'S WIND\nCAN BLOW IT AWAY!" };
const ROCK = { tex: 'rockwall', weak: 'earth', tip: "SOLID STONE! ONLY BOULDER'S\nROCKS CAN SMASH IT!" };
const gemsLine = () => `You have collected ${G.gems} gems.`;

// ================================================================ STAGE 2: THE ALIEN SHIP
function abduct(sc) {
  sc.dialog.say([
    { who: 'water', text: 'What a quiet night. The Light Star is shining again.' },
    { who: 'inferno', text: "What's that?!" },
  ], () => {
    sc.setPaused(true); Chip.stop();
    const h0 = sc.heroes[0], x = h0.x, y = h0.y;
    const ufo = sc.add.sprite(x, y - 280, 'ufo', 0).setDepth(30).play('ufo_fly');
    sc.tweens.add({ targets: ufo, y: y - 124, duration: 1300, ease: 'Sine.easeOut', onComplete: () => {
      Chip.sfx('beam');
      const beam = sc.add.image(x, y - 114, 'beam').setOrigin(0.5, 0).setDepth(29).setAlpha(0);
      sc.tweens.add({ targets: beam, alpha: 0.85, duration: 300 });
      sc.heroes.forEach((h) => { h.lifted = true; h.body.allowGravity = false; h.body.setVelocity((x - h.x) * 0.8, -64); });
      sc.followers.forEach((f) => sc.tweens.add({ targets: f.spr, alpha: 0, duration: 500 }));
      sc.time.delayedCall(1500, () => sc.warpTo('ship', () => {
        ufo.destroy(); beam.destroy(); sc.followers.forEach((f) => f.spr.setAlpha(1));
        sc.dialog.say([
          { who: 'water', text: 'Where are we?' },
          { who: 'inferno', text: 'That flying saucer beamed us up. We are inside an alien spaceship!' },
          { who: 'water', text: "Let's find the cockpit and fly this thing home." },
        ]);
      }));
    } });
  });
}
function freeElectro(sc) {
  if (has('electro') || sc.dialog.active) return;
  sc.dialog.say([
    { who: 'inferno', text: 'Who are you!?' },
    { who: 'electro', text: 'My name is Electro. Can you help me escape?' },
    { who: 'water', text: 'Sure!' },
  ], () => {
    const n = sc.npcs.electro, c = sc.npcs.cell;
    if (c) c.setFrame(1);
    if (n) { sc.burst(n.x, n.y - 14, { tex: 'sparkle', tints: [0x4fa8ff, 0xffffff], n: 16, speed: 120, life: 500, grav: 0 }); n.destroy(); sc.npcs.electro = null; }
    Chip.sfx('door'); sc.joinHero('electro');
    sc.time.delayedCall(600, () => sc.dialog.say([
      { who: 'electro', text: 'Thank you! The aliens beamed me up from my planet too.' },
      { who: 'electro', text: 'My LIGHTNING switches off their energy doors. Let me go first!' },
    ]));
  });
}
function escapePod(sc, cx, floor) {
  sc.add.image(cx, floor, 'pod').setOrigin(0.5, 1).setDepth(6);
  Chip.sfx('alarm'); sc.cameras.main.flash(300, 255, 80, 80);
  sc.say2('THE SHIP IS OUT OF CONTROL!\nGET TO THE ESCAPE POD!', 4);
  sc.interacts.push({ x: cx, y: floor, prompt: 'ESCAPE POD', fn: () => sc.win('stage2', 'YOU WON! AGAIN!', [
    'Captain Grffbl is beaten and Electro is free!',
    'ELECTRO, the lightning hero, joined Team Justice.',
    gemsLine(),
    'The escape pod zooms away... towards a strange green planet.',
  ]) });
}

export function stage2() {
  const b = new LevelBuilder(424, 34), g = 24;
  // outside, on the village green
  b.ground(0, 46, g, 'grass').spawn('start', 4, g);
  b.ent('deco', 11, g, { tex: 'house' }).ent('deco', 27, g, { tex: 'house', flip: true });
  b.gemRow(8, g - 1, 3).gemRow(17, g - 2, 4, 1);
  b.ent('trigger', 22, g, { fn: abduct });

  // the ship is one solid block; rooms are hollowed out of it
  b.rect(37, 0, 387, 34, T.SHIP); // a thick hull: the village must never show from inside

  // cargo bay
  carve(b, 50, 150, 10, 23);
  b.spawn('ship', 53, g);
  b.ent('sign', 57, g, { text: 'You are inside an ALIEN SHIP! Find the cockpit at the far end.' });
  b.gemRow(60, g - 1, 4).ent('bot', 66, g);
  gate(b, 74, g, 10, 'crate', {}, T.SHIP);
  b.ent('bot', 79, g).ent('sign', 82, g, { text: 'LASER FLOORS hurt! Hop across the glass platforms.' });
  b.rect(84, 22, 3, 2, T.SHIP).rect(87, 20, 4, 4, T.SHIP).gemRow(84, 21, 3).gemRow(87, 19, 4);
  b.surface(91, 101, g, T.LASER).plat(93, 21, 2, T.GLASS).plat(97, 21, 2, T.GLASS).gemRow(93, 19, 2).gemRow(97, 19, 2);
  b.ent('alien', 107, g).ent('flag', 111, g).gemRow(113, g - 1, 3);
  gate(b, 118, g, 10, 'firewall', {}, T.SHIP);
  b.ent('drone', 126, g).pit(132, 135, g).gemRow(131, g - 3, 5, 2);
  b.ent('heart', 140, g - 2).ent('alien', 143, g).ent('flag', 146, g);
  b.ent('sign', 148, g, { text: `ZERO GRAVITY AHEAD! HOLD ${keys('jump')} to float up. Let go to sink down.` });

  // zero-gravity tunnel: float through the gaps, around the mines and the laser bars
  carve(b, 150, 230, 6, 27);
  b.rect(150, g, 3, 4, T.SHIP).rect(224, g, 6, 4, T.SHIP);
  b.rect(162, 6, 2, 12, T.SHIP).rect(174, 14, 2, 14, T.SHIP).rect(186, 6, 2, 7, T.SHIP).rect(186, 20, 2, 8, T.SHIP);
  b.ent('hazard', 198, 16, { h: 10 }).ent('hazard', 208, 28, { h: 10 });
  b.ent('mine', 168, 25).ent('mine', 181, 10).ent('mine', 192, 11).ent('mine', 193, 25).ent('mine', 203, 23).ent('mine', 214, 11).ent('mine', 218, 21);
  b.gemRow(161, 22, 4).gemRow(173, 10, 4).gemRow(185, 16, 4).gemRow(197, 22, 3).gemRow(207, 11, 3).gemRow(213, 18, 4);
  b.ent('flag', 230, g);
  b.ent('sign', 227, g, { text: 'The next room turns GRAVITY UPSIDE DOWN! You will walk on the ceiling. Jumping still works.' });

  // upside-down deck: the floor is lasers, so walk along the ceiling
  carve(b, 230, 300, 17, 23);
  b.surface(238, 292, g, T.LASER);
  b.surface(246, 248, 16, T.LASER).surface(258, 261, 16, T.LASER).surface(272, 274, 16, T.LASER).surface(284, 286, 16, T.LASER);
  b.rect(252, 17, 2, 2, T.SHIP).rect(266, 17, 2, 2, T.SHIP).rect(278, 17, 2, 2, T.SHIP);
  b.gemRow(238, 18, 4).gemRow(246, 20, 2).gemRow(255, 18, 3).gemRow(258, 20, 3).gemRow(268, 18, 3).gemRow(272, 20, 2).gemRow(280, 18, 3).gemRow(288, 18, 3);
  b.ent('drone', 263, 20.5).ent('drone', 282, 20.5);

  // the brig, where Electro is locked up
  carve(b, 300, 350, 12, 23);
  b.ent('flag', 303, g);
  if (!has('electro')) b.ent('npc', 312, g, { tex: 'hero_electro', anim: 'electro_idle', id: 'electro', flip: true });
  b.ent('deco', 312, g, { tex: 'cell', frame: has('electro') ? 1 : 0, id: 'cell', depth: 13 });
  b.ent('touch', 312, g, { r: 30, tall: true, once: false, cool: 1, fn: freeElectro });
  b.ent('sign', 320, g, { text: `ENERGY DOOR. Only ELECTRO's LIGHTNING switches it off. SWAP with ${keys('swap')}, then use your POWER.` });
  gate(b, 326, g, 12, 'wall', FIELD, T.SHIP);
  b.ent('bot', 333, g).ent('bot', 340, g).gemRow(335, g - 1, 4).ent('heart', 345, g - 2).ent('flag', 347, g);

  // the cockpit
  carve(b, 350, 414, 9, 23);
  b.plat(362, 20, 4, T.GLASS).plat(398, 20, 4, T.GLASS).plat(380, 17, 4, T.GLASS);
  b.ent('boss', 386, g, { kind: 'alien', arena: [352, 414, g],
    intro: [
      { who: 'alienboss', text: 'GRFFBLRPOLEE!' },
      { who: 'electro', text: 'That is Captain Grffbl. He says nobody ever leaves his ship!' },
      { who: 'inferno', text: 'We will see about that!' },
      { who: 'electro', text: 'His force field stops everything except lightning. Zap it first!' },
    ],
    again: [{ who: 'alienboss', text: 'GRFFBL GRFFBL! (Back for more, little heroes?)' }],
    defeat: [
      { who: 'alienboss', text: 'Grffbl... blrp... (You win...)' },
      { who: 'electro', text: 'Uh oh. He was the pilot! Quick, into the escape pod!' },
    ],
    prize: escapePod });

  b.zone(0, 46, { bg: 'village', music: 'village', title: 'THE VILLAGE', sub: 'STAGE 2' });
  b.zone(46, 152, { bg: 'ship', music: 'ship', title: 'THE ALIEN SHIP' });
  b.zone(152, 228, { bg: 'ship', music: 'ship', grav: 'float', title: 'ZERO GRAVITY', sub: 'HOLD JUMP TO FLOAT UP' });
  b.zone(228, 233, { bg: 'ship', music: 'ship' });
  b.zone(233, 295, { bg: 'ship', music: 'ship', grav: 'up', title: 'UPSIDE-DOWN DECK', sub: 'WALK ON THE CEILING' });
  b.zone(295, 350, { bg: 'ship', music: 'ship', title: 'THE BRIG' });
  b.zone(350, 424, { bg: 'ship', music: 'ship', title: 'THE COCKPIT' });
  return { ...b.done(), stage: 'stage2' };
}

// ================================================================ STAGE 3: THE FOREST PLANET
function meetPlant(sc) {
  if (has('plant')) return;
  sc.dialog.say([
    { who: 'electro', text: 'Wow! Look at that tree!' },
    { who: 'plant', text: 'Who goes there!' },
    { who: 'electro', text: "My name's Electro, and these are my friends, Water Girl and Inferno." },
    { who: 'plant', text: 'My name is Plant Woman, guardian of this forest.' },
    { who: 'inferno', text: 'What forest?' },
    { who: 'plant', text: 'This one.' },
    { who: 'water', text: 'Do you think you could help us get back home?' },
    { who: 'plant', text: 'Sure. Follow me! My friend Alfred has a portal.' },
  ], () => {
    const n = sc.npcs.plant;
    if (n) { sc.burst(n.x, n.y - 14, { tints: [0x4fc23a, 0x9af07a, 0xff7ab8], n: 16, speed: 110, life: 500, grav: 0 }); n.destroy(); sc.npcs.plant = null; }
    sc.joinHero('plant');
  });
}
const meetAlfred = (sc) => sc.dialog.say([
  { who: 'plant', text: 'This is my friend, Alfred.' },
  { who: 'alfred', text: 'Who are your new friends?' },
  { who: 'electro', text: "My name's Electro, and these are my friends, Water Girl and Inferno." },
  { who: 'electro', text: 'Do you think you could help us get back home?' },
  { who: 'alfred', text: "Unfortunately I'm missing something. Without it I can't get this portal to work." },
  { who: 'water', text: 'Can we help?' },
  { who: 'alfred', text: 'Just get me a spark star from the top of the Power Tree. And watch out for La La the ladybug!' },
  { who: 'alfred', text: 'If you run into trouble, just use your powers.' },
]);
function gotSpark(sc) {
  G.flags.prize = true; G.flags.spark = true; saveGame();
  sc.setPaused(true); sc.refollow();
  Chip.jingle('clear', () => sc.dialog.say([
    { who: 'electro', text: 'Found it!' },
    { who: 'plant', text: "The spark star! Let's take it back to Alfred." },
  ], () => sc.warpTo('alfred', () => sc.dialog.say([
    { who: 'alfred', text: 'Oh goodie! You brought back a spark star!' },
    { who: 'alfred', text: 'Just place it up there on that stone.' },
  ]))));
}
function sparkStone(sc) {
  if (sc.dialog.active || sc.leaving || G.flags.sparkPlaced) return;
  if (!G.flags.spark) return sc.hint('THIS STONE POWERS THE PORTAL.\nIT NEEDS A SPARK STAR!');
  G.flags.sparkPlaced = true; saveGame();
  sc.setPaused(true); sc.refollow();
  const st = sc.npcs.stone, p = sc.npcs.portal;
  sc.add.sprite(st.x, st.y - 10, 'sparkstar', 0).setOrigin(0.5, 1).setDepth(7).setScale(1.5).play('sparkstar_glow');
  sc.burst(st.x, st.y - 22, { tints: RAINBOW, n: 30, speed: 150, life: 900, grav: 60 });
  p.play('portal_spin'); Chip.sfx('warp');
  Chip.jingle('clear', () => sc.dialog.say([
    { who: 'alfred', text: 'Hooray!' },
    { who: 'alfred', text: 'The portal is working! Step in. It should take you home... I think.' },
    { who: 'plant', text: 'I am coming with you. Every team needs a gardener!' },
  ]));
}
function usePortal(sc) {
  if (!G.flags.sparkPlaced) return sc.dialog.say([{ who: 'alfred', text: 'The portal has no power yet. It needs a spark star on that stone.' }]);
  Chip.sfx('warp');
  sc.win('stage3', 'YOU WIN! AGAIN! AGAIN!', [
    'La La is beaten and the portal is glowing!',
    'PLANT WOMAN, guardian of the forest, joined Team Justice.',
    gemsLine(),
    'WHOOSH! The portal pulls you in. But where will it take you?',
  ]);
}

export function stage3() {
  const b = new LevelBuilder(336, 40), g = 28;
  // the landing place
  b.ground(0, 72, g, 'moss');
  b.ent('deco', 5, g, { tex: 'pod' }).spawn('start', 9, g);
  [[15, 'bigshroom'], [20, 'fern'], [33, 'fern'], [41, 'bigshroom'], [52, 'fern'], [66, 'bigshroom']].forEach(([x, tex]) => b.ent('deco', x, g, { tex }));
  b.gemRow(13, g - 1, 4);
  b.ground(22, 30, g - 2, 'moss').gemRow(23, g - 4, 5, 1).ent('shroom', 26, g - 2);
  b.ent('moth', 37, g).pit(44, 47, g).gemRow(43, g - 3, 5, 2).ent('shroom', 51, g);
  if (!has('plant')) { b.ent('npc', 61, g, { tex: 'hero_plant', anim: 'plant_idle', id: 'plant', flip: true }); b.ent('trigger', 55, g, { fn: meetPlant }); }
  b.ent('sign', 64, g, { text: "PLANT WOMAN's seeds make SPROUTS grow into vines you can climb. They tangle creatures up, too!" });
  b.ent('sprout', 69, g, { h: 3 });

  // Alfred's workshop, up on the cliff
  b.ground(72, 112, 20, 'moss');
  b.ent('flag', 76, 20).spawn('alfred', 87, 20);
  b.ent('trigger', 84, 20, { fn: once('alfred', meetAlfred) });
  b.ent('npc', 93, 20, { tex: 'alfred', anim: 'alfred_idle', flip: true });
  b.ent('deco', 97, 20, { tex: 'pedestal', id: 'stone', depth: 6 });
  if (G.flags.sparkPlaced) b.ent('deco', 97, 19.375, { tex: 'sparkstar', anim: 'sparkstar_glow', scale: 1.5, depth: 7 });
  b.ent('touch', 97, 20, { r: 16, once: false, cool: 3, fn: sparkStone });
  b.ent('deco', 102, 20, { tex: 'portal', id: 'portal', depth: 4, anim: G.flags.sparkPlaced ? 'portal_spin' : null });
  b.ent('door', 102, 20, { hidden: true, prompt: 'PORTAL', fn: usePortal });
  b.ent('deco', 108, 20, { tex: 'bigshroom' });

  // La La's meadow
  b.ground(112, 118, 22, 'moss').ground(118, 124, 24, 'moss').ground(124, 214, 26, 'moss');
  b.gemRow(113, 21, 3).gemRow(119, 23, 3);
  b.ent('trigger', 127, 26, { fn: once('gang', (sc) => sc.dialog.say([
    { who: 'plant', text: "No, it's La La's minions!" },
    { who: 'plant', text: "Don't worry. I can use my power to make them float!" },
  ])) });
  b.ent('ladybug', 133, 26).ent('ladybug', 139, 26).ent('shroom', 143, 26).ent('ladybug', 147, 26).ent('moth', 150, 26);
  b.pool(154, 158, 26, T.WATER).gemRow(153, 23, 6, 2);
  b.ground(164, 172, 24, 'moss').ent('ladybug', 168, 24).gemRow(165, 23, 5);
  b.pit(176, 180, 26).gemRow(175, 23, 6, 2);
  b.ent('crate', 184, 26, { h: 2 });
  b.ent('sprout', 190, 26, { h: 3 }).plat(193, 19, 6, T.LEAF).gemRow(193, 17, 6).ent('heart', 198, 17);
  b.ent('ladybug', 196, 26).ent('moth', 200, 26).ent('ladybug', 203, 26).ent('flag', 206, 26);
  [[130, 'fern'], [160, 'bigshroom'], [182, 'fern'], [208, 'fern']].forEach(([x, tex]) => b.ent('deco', x, 26, { tex }));
  b.ent('sign', 209, 26, { text: 'THE POWER TREE. The spark star is at the very top. Its door is made of wood...' });
  b.ent('trigger', 208, 26, { fn: once('treedoor', (sc) => sc.dialog.say([{ who: 'inferno', text: 'I can use my powers to burn the door!' }])) });

  // the Power Tree: a hollow trunk with two floors and La La's nest at the top
  b.ent('deco', 211, 26, { tex: 'bigtree', depth: 2 });
  b.rect(214, 0, 122, 40, T.BARK);
  carve(b, 214, 216, 23, 25); carve(b, 216, 252, 20, 25);
  b.ent('crate', 215, 26, { h: 3 });
  b.ent('shroom', 224, 26).ent('ladybug', 232, 26).ent('moth', 239, 26).gemRow(220, 25, 3).gemRow(228, 25, 3).gemRow(236, 24, 4, 1);
  carve(b, 247, 252, 12, 19);
  b.plat(247, 23, 2, T.LEAF).plat(250, 20, 2, T.LEAF).gemRow(247, 21, 2).gemRow(250, 18, 2);
  carve(b, 252, 300, 12, 17);
  b.ent('trigger', 255, 18, { fn: once('zapwall', (sc) => sc.dialog.say([{ who: 'electro', text: 'I can use my powers to get us past this wall!' }])) });
  gate(b, 262, 18, 12, 'wall', FIELD, T.BARK);
  b.ent('ladybug', 268, 18).ent('ladybug', 275, 18).gemRow(266, 17, 3).gemRow(271, 16, 4, 1);
  gate(b, 282, 18, 12, 'firewall', {}, T.BARK);
  b.ent('shroom', 288, 18).ent('heart', 291, 16).ent('flag', 295, 18);
  carve(b, 300, 332, 6, 17);
  b.plat(306, 15, 3, T.LEAF).plat(324, 15, 3, T.LEAF).plat(315, 12, 3, T.LEAF);
  b.ent('boss', 316, 14, { kind: 'lala', arena: [301, 332, 18],
    intro: [
      { who: 'plant', text: "Oh no! It's La La!" },
      { who: 'lala', text: 'Bzzz! This is MY tree, and that is MY spark star!' },
      { who: 'plant', text: 'Her shell is too hard to hurt. Let me tangle her in my vines first!' },
    ],
    again: [{ who: 'lala', text: 'Bzzz! Back again? Shoo!' }],
    defeat: [{ who: 'lala', text: 'Bzzz... fine! Take your shiny star. I am going home!' }],
    prize: (sc, cx, floor) => sc.dropItem(cx, floor - 22, 'sparkstar', 'sparkstar_glow', gotSpark) });

  b.zone(0, 74, { bg: 'forest', music: 'forest', title: 'THE FOREST PLANET', sub: 'STAGE 3' });
  b.zone(74, 112, { bg: 'forest', music: 'forest', title: "ALFRED'S WORKSHOP" });
  b.zone(112, 210, { bg: 'forest', music: 'forest', title: "LA LA'S MEADOW", weather: 'rain' });
  b.zone(210, 336, { bg: 'tree', music: 'forest', title: 'THE POWER TREE' });
  return { ...b.done(), stage: 'stage3',
    carry: () => (G.flags.spark && !G.flags.sparkPlaced ? { tex: 'sparkstar', anim: 'sparkstar_glow' } : null),
    onStart: (sc) => sc.dialog.say([
      { who: 'electro', text: 'Phew! The escape pod made it.' },
      { who: 'water', text: 'But this is not our planet. Everything is so green!' },
    ]) };
}

// ================================================================ STAGE 4: THE ISLAND OF LOST HEROES
function meetPolly(sc) {
  if (has('polly')) return;
  const wolf = sc.npcs.wolf, h = sc.heroes[0], floor = 28 * TS;
  sc.dialog.say([{ who: 'plant', text: "What's that!" }], () => {
    Chip.sfx('howl');
    sc.dialog.say([{ who: 'wolf', text: 'AWOOOOO!' }], () => {
      sc.setPaused(true);
      const stopX = Math.max(h.x + 46, wolf.x - 120);
      sc.tweens.add({ targets: wolf, x: stopX, duration: 700 });
      const bird = sc.add.sprite(h.x + 160, floor - 120, 'pollybird', 0).setOrigin(0.5, 1).setFlipX(false).setDepth(14).play('pollybird_fly');
      sc.tweens.add({ targets: bird, x: h.x + 22, y: floor - 20, duration: 900, onComplete: () => sc.dialog.say([{ who: 'polly', text: 'Back off!' }], () => {
        sc.setPaused(true);
        wolf.setFlipX(false);
        sc.tweens.add({ targets: wolf, x: wolf.x + 280, duration: 900, onComplete: () => wolf.destroy() });
        sc.burst(bird.x, bird.y - 10, { tex: 'sparkle', tints: RAINBOW, n: 14, speed: 100, life: 450, grav: 0 });
        const px = bird.x; bird.destroy();
        const polly = sc.add.sprite(px, floor, 'hero_polly', 0).setOrigin(0.5, 1).setFlipX(true).setDepth(14).play('polly_idle');
        sc.time.delayedCall(800, () => sc.dialog.say([
          { who: 'water', text: 'That was amazing!' },
          { who: 'polly', text: 'No autographs.' },
          { who: 'water', text: 'Can-' },
          { who: 'polly', text: 'No autographs!' },
          { who: 'water', text: 'I was going to ask, can you tell us your name?' },
          { who: 'polly', text: 'Oh. My name is Polly, and this is the Island of Lost Heroes.' },
          { who: 'polly', text: "What's your name?" },
          { who: 'plant', text: 'My name is Plant Woman, and these are my friends, Water Girl, Inferno and Electro.' },
          { who: 'polly', text: 'Follow me. I will bring you to the safe house. We will be there by dark.' },
        ], () => { polly.destroy(); sc.joinHero('polly'); }));
      }) });
    });
  });
}
function houseScene(sc) {
  if (has('gust')) return sc.dialog.say([{ who: 'polly', text: 'Everybody is up already. Come on, the spark seed is deep in the forest!' }]);
  sc.dialog.say([
    { who: 'polly', text: 'Hello everybody! This is Plant Woman, Inferno, Water Girl and Electro!' },
    { who: 'gust', text: 'Welcome! I am Gust. This is Icy, Shine and Boulder. We are the lost heroes.' },
    { who: 'polly', text: "We have been trying to find a power source to help us get back home, but we don't know what we should use." },
    { who: 'plant', text: 'You have to use a spark star.' },
    { who: 'electro', text: 'Do you have any spark stars?' },
    { who: 'polly', text: 'Unfortunately, no.' },
    { who: 'inferno', text: "Oh goodie. We're stuck here forever." },
    { who: 'polly', text: "Don't worry! There is a spark tree seed deep in the forest." },
    { who: 'polly', text: 'For now, just get some rest.' },
  ], () => sc.dialog.showCard('THE NEXT MORNING...', [
    'Everyone slept well in the safe house.',
    'GUST (wind), ICY (ice), SHINE (light) and BOULDER (earth) are coming with you!',
    'Find the spark tree seed deep in the forest.',
  ], () => {
    ['gust', 'icy', 'shine', 'boulder'].forEach((id) => { if (sc.npcs[id]) { sc.npcs[id].destroy(); sc.npcs[id] = null; } });
    sc.joinHero('gust', 'icy', 'shine', 'boulder');
    sc.warpTo('morning', () => sc.dialog.say([
      { who: 'gust', text: 'The fog is thick this morning. Stand back, I will blow it away!' },
    ]));
  }));
}
function goHome(sc) {
  sc.warpTo('home', () => homeScene(sc));
}
function homeScene(sc) {
  if (sc.dialog.active || sc.leaving) return;
  sc.dialog.say([
    { who: 'mayor', text: "Team Justice! You're home! And you brought new friends!" },
    { who: 'mayor', text: 'The Light Star is shining again, so we all moved back. And while you were away, we built you a brand-new base!' },
    { who: 'inferno', text: 'Wow! It is even bigger than before!' },
    { who: 'polly', text: 'So this is the famous Team Justice base. I love it!' },
  ], () => sc.win('stage4', 'YOU WON! STAGE 4 COMPLETE', [
    'Nine heroes strong, Team Justice is home at last.',
    gemsLine(),
    'One last door is waiting in the Door World...',
  ]));
}
function gotSeed(sc) {
  G.flags.prize = true; G.flags.seed = true; saveGame();
  sc.setPaused(true);
  const a = sc.arena, cx = ((a[0] + a[1]) / 2) * TS, floor = a[2] * TS;
  Chip.jingle('clear', () => sc.dialog.say([
    { who: 'plant', text: 'The spark tree seed! Stand back, I will plant it.' },
  ], () => {
    sc.setPaused(true); Chip.sfx('grow');
    const tree = sc.npcs.sparktree.setVisible(true).setScale(1, 0.05);
    sc.tweens.add({ targets: tree, scaleY: 1, duration: 1400, ease: 'Back.easeOut' });
    for (let i = 0; i < 4; i++) sc.time.delayedCall(300 + i * 300, () => sc.burst(cx + Phaser_between(-20, 20), floor - 20 - i * 10, { tints: RAINBOW, n: 16, speed: 120, life: 700, grav: 60 }));
    sc.time.delayedCall(1700, () => sc.dialog.say([
      { who: 'polly', text: 'A spark tree! And look, a spark star is already growing on it!' },
      { who: 'boulder', text: 'Now our star boat has power. Everybody in. We are going HOME!' },
    ], () => goHome(sc)));
  }));
}
const Phaser_between = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

export function stage4() {
  const b = new LevelBuilder(580, 40), g = 28;
  let told = false;
  // the beach
  b.ground(0, 70, g, 'sand');
  b.ent('deco', 4, g, { tex: 'portal', frame: 0, depth: 4 }).spawn('start', 8, g);
  [[14, 'palm'], [31, 'palm'], [48, 'palm'], [58, 'fern']].forEach(([x, tex]) => b.ent('deco', x, g, { tex }));
  b.gemRow(12, g - 1, 4).ent('crab', 20, g).ent('gull', 27, g).gemRow(24, g - 3, 5, 1).ent('crab', 35, g);
  b.pool(41, 45, g, T.WATER).gemRow(40, g - 3, 6, 2);
  if (!has('polly')) { b.ent('npc', 66, g, { tex: 'wolf', anim: 'wolf_walk', id: 'wolf', flip: true }); b.ent('trigger', 53, g, { fn: meetPolly }); }
  b.ent('sign', 68, g, { text: `POLLY turns into a RAINBOW BIRD! Use your POWER, then tap ${keys('jump')} again and again to flap.` });

  // the jungle
  b.ground(70, 232, g, 'jungle');
  b.ent('sign', 78, g, { text: 'A huge gap! Only a bird can cross it. Friends standing close get carried along.' });
  b.pit(82, 94, g).gemRow(83, g - 4, 10, 2);
  b.ent('flag', 96, g).ent('wolf', 103, g).ent('gull', 110, g).gemRow(105, g - 1, 4);
  b.ent('crate', 116, g, { h: 5 }).ent('firewall', 122, g, { h: 5 });
  b.ent('sprout', 128, g, { h: 2 });
  b.ground(130, 160, 22, 'jungle');
  b.gemRow(132, 21, 4).ent('wolf', 138, 22).ent('gull', 143, 22).ent('wolf', 148, 22).ent('heart', 152, 20).ent('flag', 156, 22);
  b.ground(160, 166, 24, 'jungle').ground(166, 172, 26, 'jungle').gemRow(161, 23, 3).gemRow(167, 25, 3);
  b.pit(178, 188, g).gemRow(179, g - 4, 8, 2);
  b.ent('wolf', 193, g);
  [[72, 'palm'], [99, 'fern'], [112, 'palm'], [135, 'fern'], [150, 'palm'], [174, 'fern'], [190, 'palm']].forEach(([x, tex]) => b.ent('deco', x, x >= 130 && x < 160 ? 22 : g, { tex }));

  // the safe house
  b.ent('trigger', 198, g, { fn: once('dark', (sc) => sc.dialog.say([{ who: 'polly', text: 'Here we are: the safe house! Let us get inside before dark.' }])) });
  b.ent('deco', 207, g, { tex: 'safehouse' });
  b.ent('door', 207, g, { hidden: true, prompt: 'SAFE HOUSE', fn: (sc) => sc.warpTo('house', () => houseScene(sc)) });
  b.spawn('morning', 211, g);
  b.ent('sign', 216, g, { text: 'THE DEEP FOREST. Thick fog blocks the path. Only wind can blow it away.' });
  b.ent('wall', 222, g, { h: 28, ...FOG }).ent('flag', 228, g);

  // the deep forest: one gate for each of the lost heroes
  b.ground(232, 440, g, 'night');
  b.ent('sign', 236, g, { text: "ICY's power freezes water into ice you can walk on. It freezes creatures, too!" });
  b.pool(240, 256, g, T.WATER).gemRow(242, g - 2, 12);
  b.ent('wolf', 262, g).ent('wolf', 269, g).gemRow(264, g - 1, 4);
  b.ent('sign', 276, g, { text: 'BOULDER throws heavy rocks. They smash stone walls and hit twice as hard.' });
  b.ent('wall', 282, g, { h: 28, ...ROCK }).ent('flag', 287, g);
  b.ent('sign', 291, g, { text: "SHINE's LIGHT shows hidden moon bridges. It is also the only thing SHADES are afraid of." });
  b.pit(296, 312, g);
  b.ent('ghost', 297, g, { w: 3 }).ent('ghost', 302, g, { w: 2 }).ent('ghost', 306, g, { w: 2 }).ent('ghost', 309, g, { w: 2 });
  b.gemRow(297, g - 2, 3).gemRow(302, g - 2, 2).gemRow(306, g - 2, 2).gemRow(309, g - 2, 2);
  b.ent('shade', 318, g).ent('shade', 326, g).ent('flag', 333, g);
  b.ent('wall', 340, g, { h: 28, ...FOG }).ent('wolf', 346, g).ent('firewall', 352, g, { h: 5 }).ent('shade', 358, g).ent('crate', 362, g, { h: 5 }).ent('shade', 367, g);
  b.ent('heart', 370, g - 2).ent('flag', 373, g);

  // the spark grove, where the Shadow Wolf guards the seed
  b.plat(386, 24, 4, T.LEAF).plat(424, 24, 4, T.LEAF).plat(405, 21, 4, T.LEAF);
  b.rect(437, 6, 3, 22, T.NIGHT).rect(440, 0, 26, 40, T.NIGHT);
  b.ent('deco', 408, g, { tex: 'sparktree', id: 'sparktree', depth: 4, hidden: !G.flags.seed });
  if (G.flags.seed) b.ent('door', 408, g, { hidden: true, prompt: 'GO HOME', fn: goHome });
  b.ent('boss', 410, g, { kind: 'wolf', arena: [378, 437, g],
    intro: [
      { who: 'shadowwolf', text: 'AWOOOOO! The spark seed is MINE. The dark is MINE!' },
      { who: 'polly', text: 'The Shadow Wolf! It chased every one of us away from the seed.' },
      { who: 'shine', text: 'Its shadow armor hates light. Let me shine on it first!' },
    ],
    again: [{ who: 'shadowwolf', text: 'AWOOO! Back for more, little heroes?' }],
    defeat: [{ who: 'shadowwolf', text: 'Awoo... too bright! I am going back to my cave!' }],
    prize: (sc, cx, floor) => sc.dropItem(cx, floor - 22, 'sparkseed', 'sparkseed_glow', gotSeed) });

  // inside the safe house
  b.rect(466, 0, 53, 40, T.BARK); carve(b, 480, 506, 20, 27);
  b.spawn('house', 483, g);
  b.ent('door', 482, g, { hidden: true, prompt: 'GO OUT', fn: (sc) => sc.warpTo('morning') });
  if (!has('gust')) ['gust', 'icy', 'shine', 'boulder'].forEach((id, i) => b.ent('npc', 490 + i * 3, g, { tex: 'hero_' + id, anim: id + '_idle', id, flip: true }));
  b.ent('deco', 503, g, { tex: 'bunkbed' });
  b.ent('touch', 487, g, { r: 20, tall: true, once: false, cool: 1, fn: (sc) => { if (!has('gust') && !sc.dialog.active && !sc.paused && !sc.leaving) houseScene(sc); } });

  // home
  b.rect(516, 0, 15, 40, T.STONE);
  b.ground(531, 580, g, 'grass').surface(531, 552, g, T.METAL).surface(552, 580, g, T.COBBLE);
  b.ent('deco', 540, g, { tex: 'base2' }).spawn('home', 550, g);
  b.ent('npc', 557, g, { tex: 'villager', frame: 0, flip: true }).ent('npc', 561, g, { tex: 'villager', frame: 1, flip: true }).ent('npc', 564, g, { tex: 'villager', frame: 2, flip: true });
  b.ent('deco', 571, g, { tex: 'house' });
  b.ent('touch', 556, g, { r: 20, once: false, cool: 2, fn: (sc) => { if (!told) { told = true; homeScene(sc); } } });

  b.zone(0, 70, { bg: 'beach', music: 'island', title: 'ISLAND OF LOST HEROES', sub: 'STAGE 4' });
  b.zone(70, 196, { bg: 'jungle', music: 'island', title: 'THE JUNGLE' });
  b.zone(196, 232, { bg: 'jungle', music: 'island', title: 'THE SAFE HOUSE' });
  b.zone(232, 376, { bg: 'night', music: 'night', title: 'THE DEEP FOREST' });
  b.zone(376, 466, { bg: 'night', music: 'night', title: 'THE SPARK GROVE' });
  b.zone(466, 519, { bg: 'house', music: 'night' });
  b.zone(519, 580, { bg: 'village', music: 'ending', title: 'HOME SWEET HOME' });
  return { ...b.done(), stage: 'stage4',
    onStart: (sc) => sc.dialog.say([
      { who: 'plant', text: "This doesn't look like your home..." },
      { who: 'electro', text: 'Alfred did say "I think". The portal sent us to the wrong place!' },
    ]) };
}

// ================================================================ STAGE 5: THE BLACK HOLE BETA
function blastOff(sc) {
  const t = Touch.enabled && G.players === 1;
  sc.dialog.showCard('HOW TO RUN THE SPACESHIP', [
    'Three heroes run the ship: 1 ENGINE ROOM, 2 BLASTER, 3 COCKPIT.',
    t ? 'Tap a station (or SWAP) to become that hero.' : 'Press 1, 2 or 3 (or SWAP) to become that hero.',
    'A station broke? Run to its machine and use your POWER to fix it.',
    'The POWER CORE in the middle needs a blast of hero power every 90 seconds.',
    'Keep flying for 5 minutes to beat the Beta Monster!',
  ], () => { Chip.sfx('warp'); G.hearts = 3; sc.goto('ship'); });
}

export function stage5() {
  const b = new LevelBuilder(140, 22), g = 16;
  b.ground(0, 140, g, 'grass').surface(0, 24, g, T.METAL).surface(24, 84, g, T.COBBLE).surface(84, 140, g, T.PAD);
  b.ent('deco', 8, g, { tex: 'base2' }).spawn('start', 14, g);
  b.ent('deco', 21, g, { tex: 'tv', anim: 'tv_news', depth: 4 });
  [34, 47, 60, 73].forEach((x, i) => b.ent('deco', x, g, { tex: 'house', flip: i % 2 === 1 }));
  [[41, 1, 'Good luck, Team Justice!'], [54, 2, 'Please save the Vargas Galaxy!'], [67, 0, 'Your spaceship is ready on the launch pad. Hurry!']].forEach(([x, frame, text]) => {
    b.ent('npc', x, g, { tex: 'villager', frame, flip: true });
    b.ent('touch', x, g, { r: 14, once: false, cool: 6, fn: (sc) => sc.say1(frame === 0 ? 'mayor' : 'villager', text) });
  });
  b.gemRow(28, g - 1, 4).gemRow(49, g - 2, 4, 1).gemRow(77, g - 1, 4);
  b.ent('sign', 88, g, { text: `THE LAUNCH PAD. Stand at the hatch under the spaceship and press ${keys('down')} to blast off!` });
  b.ent('deco', 112, g, { tex: 'tjship_side', depth: 4 }); // the star cruiser: 24 tiles long
  b.ent('door', 110, g, { hidden: true, prompt: 'BLAST OFF!', fn: blastOff });
  b.zone(0, 140, { bg: 'village', music: 'news', title: 'BREAKING NEWS!', sub: 'THE FINALE' });
  return { ...b.done(), stage: 'stage5', onStart: (sc) => sc.dialog.say([
    { who: 'reporter', text: 'BREAKING NEWS! A black hole named BETA is heading straight for the Vargas Galaxy!' },
    { who: 'reporter', text: 'You say it "BET-uh". And Beta is HUNGRY.' },
    { who: 'reporter', text: 'A giant space monster is steering it. It will swallow every planet, including ours!' },
    { who: 'inferno', text: 'Not our galaxy!' },
    { who: 'water', text: 'Team Justice, to the spaceship!' },
  ]) };
}

// ================================================================ THE ENDING: the teleporter brings everyone home
export function ending() {
  const b = new LevelBuilder(44, 22), g = 16;
  b.ground(0, 44, g, 'grass').surface(0, 30, g, T.METAL).surface(30, 44, g, T.COBBLE);
  b.ent('deco', 9, g, { tex: 'base2' }).ent('deco', 39, g, { tex: 'house' });
  b.spawn('start', 20, g);
  [[26, 0], [28, 1], [30, 2], [32, 1], [34, 2]].forEach(([x, frame], i) => b.ent('npc', x, g, { tex: 'villager', frame, flip: true, id: 'v' + i }));
  b.zone(0, 44, { bg: 'village', music: 'ending', title: 'HOME!' });
  return { ...b.done(), stage: 'stage5', onStart: (sc) => {
    const cam = sc.cameras.main;
    cam.flash(600);
    sc.heroes.forEach((h) => sc.burst(h.x, h.y - 12, { tex: 'sparkle', tints: RAINBOW, n: 20, speed: 120, life: 600, grav: 0 }));
    // confetti falls and fireworks pop for as long as the party lasts
    sc.add.particles(0, 0, 'px', { x: { min: 0, max: W }, y: -4, speedY: { min: 40, max: 95 }, speedX: { min: -24, max: 24 }, lifespan: 4200, frequency: 22, tint: RAINBOW, scale: { min: 1, max: 2 }, rotate: { min: 0, max: 360 } }).setScrollFactor(0).setDepth(70);
    const boom = () => { if (!sc.sys.isActive() || sc.levelId !== 'ending') return; sc.burst(cam.scrollX + 30 + Math.random() * 320, cam.scrollY + 20 + Math.random() * 70, { tints: RAINBOW, n: 26, speed: 150, life: 1100, grav: 120, scale: 1.5 }); sc.time.delayedCall(450, boom); };
    boom(); Chip.sfx('star');
    // the whole village jumps for joy
    [0, 1, 2, 3, 4].forEach((i) => { const v = sc.npcs['v' + i]; if (v) sc.tweens.add({ targets: v, y: v.y - 10, duration: 220, yoyo: true, repeat: -1, delay: i * 90, ease: 'Sine.easeOut' }); });
    sc.dialog.say([
      { who: 'villager', name: 'EVERYONE IN THE VILLAGE', text: 'YAY! THEY ARE BACK! HOORAY FOR TEAM JUSTICE!' },
      { who: 'everyone', text: 'YAY! WE MADE IT HOME!' },
      { who: 'mayor', text: 'You saved the whole Vargas Galaxy AND escaped Planet Darkness! Three cheers for our heroes!' },
      { who: 'inferno', text: 'We did it together. Nine heroes, two pets and one great team.' },
      { who: 'water', text: 'It is so good to be home.' },
    ], () => sc.win('stage5', 'THE END', [
      'The black hole Beta is gone, and the Vargas Galaxy is at peace.',
      gemsLine(),
      'Thank you for playing THE TEAM JUSTICE GALAXY GAME!',
      'Every stage is open in the Door World if you want to play again.',
    ]));
  } };
}
