// The levels. Each function lays out one long side-scrolling place and says what happens in it.
// x counts tiles from the left; rows count down from the top; things stand on the row given.
import { LevelBuilder } from './builder.js';
import { T } from '../gfx/tiles.js';
import { G } from '../state.js';
import { HELP } from '../game/input.js';
import { Touch } from '../game/touch.js';
import { stage2, stage3, stage4, stage5, ending } from './levels2.js';
import { ship, dark, tower, towertop } from './levels3.js';

export const keys = (name) => (Touch.enabled && G.players === 1 ? HELP.touch[name] : G.players === 2 ? `${HELP[2][0][name]} (P1) or ${HELP[2][1][name]} (P2)` : HELP[1][name]);

// ---------------------------------------------------------------- PROLOGUE: the base and the village
function home() {
  const b = new LevelBuilder(112, 22), g = 16;
  b.ground(0, 112, g, 'grass').surface(0, 13, g, T.METAL).surface(44, 106, g, T.COBBLE);
  b.ent('deco', 5, g, { tex: 'base' }).spawn('start', 7, g);
  b.ent('sign', 14, g, { text: `Welcome, Team Justice! MOVE with ${keys('move')}. JUMP with ${keys('jump')}.` });
  b.ground(19, 23, g - 2, 'grass').gemRow(19, g - 4, 4).gemRow(25, g - 2, 3, 1);
  b.ent('sign', 27, g, { text: `USE YOUR POWER with ${keys('power')}. Inferno's FIRE burns wooden crates!` });
  b.ent('crate', 31, g, { h: 2 }).gemRow(32, g - 1, 2);
  b.ent('sign', 35, g, { text: G.players === 2 ? `Water Girl's WATER puts out flames! SWAP heroes with ${keys('swap')}.` : `SWAP heroes with ${keys('swap')}. Water Girl's WATER puts out flames!` });
  b.ent('firewall', 39, g, { h: 1 }).gemRow(40, g - 1, 3);
  [51, 61, 73, 84].forEach((x, i) => b.ent('deco', x, g, { tex: 'house', flip: i % 2 === 1 }));
  b.gemRow(55, g - 1, 3).gemRow(66, g - 1, 4).gemRow(78, g - 1, 3);
  b.ent('deco', 97, g, { tex: 'mayorhouse' });
  b.ent('sign', 91, g, { text: `THE MAYOR'S HOUSE. Stand at the door and press ${keys('down')} to go in.` });
  b.ent('door', 97, g, { hidden: true, prompt: 'GO IN', fn: (sc) => sc.goto('mayor') });
  b.ent('trigger', 47, g, { fn: (sc) => sc.dialog.say([
    { who: 'water', text: 'Hello? Anybody here?' },
    { who: 'inferno', text: "That's strange. The village is never this quiet." },
    { who: 'water', text: "Let's ask the Mayor. His house is the big one with the flag." },
  ]) });
  b.zone(0, 112, { bg: 'village', music: 'village', title: 'TEAM JUSTICE BASE' });
  return { ...b.done(), save: false, fresh: true, onStart: (sc) => sc.dialog.say([
    { who: 'inferno', text: "Team Justice, it's a beautiful day! Let's go visit the village." },
    { who: 'water', text: "Good idea! Let's say hi to the Mayor." },
  ]) };
}

function mayor() {
  const b = new LevelBuilder(24, 14);
  b.rect(0, 0, 24, 2, T.STONE).rect(0, 0, 1, 14, T.STONE).rect(23, 0, 1, 14, T.STONE).ground(0, 24, 11, 'stone');
  b.spawn('start', 4, 11);
  b.ent('deco', 12, 11, { tex: 'book', scale: 2 });
  b.ent('door', 12, 11, { hidden: true, prompt: 'READ', fn: (sc) => {
    if (sc.readDiary) return; sc.readDiary = true;
    sc.dialog.say([
      { who: 'diary', text: 'King Mischief has taken the Light Star. We have moved to our neighboring planet.' },
      { who: 'water', text: 'Oh no! The Light Star keeps our whole kingdom peaceful!' },
      { who: 'inferno', text: 'And King Mischief took our pets to Creature Canyon, too!' },
      { who: 'water', text: 'Then we know what Team Justice has to do.' },
    ], () => sc.dialog.showCard('MISSION: BRING BACK THE LIGHT STAR', [
      '1. Rescue your pets, the dragon and the axolotl, in Creature Canyon.',
      '2. Cross the Power Plains and climb Magic Mountain.',
      '3. Find the crystal key to King Mischief\'s lair.',
      '4. Beat King Mischief and return the Light Star to the Star Shrine!',
    ], () => { G.flags = {}; G.hearts = 3; G.lives = 3; sc.goto('stage1'); }));
  } });
  b.zone(0, 24, { bg: 'room', music: 'mountain' });
  return { ...b.done(), save: false, onStart: (sc) => sc.dialog.say([
    { who: 'inferno', text: 'Mayor? ... Nobody is home.' },
    { who: 'water', text: `Look, he left his diary on the table! Stand next to it and press ${keys('down')}.` },
  ]) };
}

// ---------------------------------------------------------------- The village green with the Star Shrine
// (this is the first scene of the original game: the shrine, the guard on the roof, the dog and the flower)
function green(b, g, returning) {
  b.ground(0, 66, g, 'grass').surface(0, 9, g, T.COBBLE).surface(56, 66, g, T.COBBLE);
  b.rect(24, g - 5, 11, 1, T.STONE).rect(24, g - 4, 1, 2, T.STONE).rect(34, g - 4, 1, 2, T.STONE); // shrine
  b.rect(26, g - 6, 7, 1, T.HAY).rect(27, g - 7, 5, 1, T.HAY).rect(28, g - 8, 3, 1, T.HAY); // roof
  b.plat(17, g - 2, 2).plat(20, g - 4, 2); // steps up to the roof
  b.ent('pedestal', 29, g - 8, { returning });
  b.ent('guard', 25, g - 5, { returning });
  b.ent('sign', 13, g, { text: returning ? 'THE STAR SHRINE. Climb to the top and put the Light Star back!' : 'THE STAR SHRINE. The Light Star used to shine on top of it.' });
  if (!returning) b.ent('flower', 61, g);
  b.gemRow(10, g - 1, 3).gemRow(17, g - 4, 2).gemRow(20, g - 6, 2).gemRow(38, g - 1, 5).gemRow(48, g - 2, 5, 2);
}

// ---------------------------------------------------------------- STAGE 1: the kingdom
function stage1() {
  const b = new LevelBuilder(584, 46), g = 20;
  green(b, g, false);
  b.spawn('start', 4, g);

  // Creature Canyon (the animal world, the only place with cats and dogs): jump down the ledges, cats and dogs below, pets locked up at the far end
  b.ground(66, 72, 24, 'cheese').ground(72, 78, 28, 'cheese').ground(78, 86, 32, 'cheese').ground(86, 172, 36, 'cheese');
  b.gemRow(67, 21, 3, 1).gemRow(73, 25, 3, 1).gemRow(79, 29, 3, 1);
  b.ent('flag', 90, 36);
  b.ent('sign', 93, 36, { text: 'CREATURE CANYON. Jump on top of creatures, or use your power on them!' });
  b.ent('dog', 100, 36).ent('cat', 107, 36);
  b.plat(102, 33, 4, T.CHEESE_P).plat(108, 30, 4, T.CHEESE_P).gemRow(102, 32, 4).gemRow(108, 29, 4).ent('cat', 110, 30);
  b.pit(116, 120, 36).gemRow(115, 33, 6, 2);
  b.ent('dog', 125, 36);
  b.ground(130, 140, 34, 'cheese').ent('cat', 135, 34).gemRow(131, 33, 3).ent('heart', 138, 32);
  b.pit(144, 147, 36).gemRow(143, 33, 5, 2);
  b.ent('dog', 151, 36).ent('cat', 154, 36);
  b.ent('sign', 155, 36, { text: `Wooden crates! INFERNO's FIRE burns them. Swap heroes with ${keys('swap')}.` });
  b.rect(159, 20, 1, 13, T.CHEESE).ent('crate', 159, 36, { h: 3 });
  b.ent('sign', 163, 36, { text: `Magic flames! WATER GIRL's WATER puts them out.` });
  b.rect(167, 20, 1, 13, T.CHEESE).ent('firewall', 167, 36, { h: 3 });
  b.ground(172, 176, 34, 'cheese').ground(176, 180, 32, 'cheese').ground(180, 200, 30, 'cheese');
  b.gemRow(172, 33, 3).gemRow(176, 31, 3);
  b.ent('cage', 187, 30).ent('flag', 194, 30);

  // Power Plains: hop the floating blocks over the electric floor, then up the big steps
  b.ground(200, 210, 30, 'egrass').ground(210, 254, 35, 'egrass').surface(210, 254, 35, T.ZAP);
  b.ent('sign', 203, 30, { text: 'POWER PLAINS. The floor is ELECTRIC! Stay on the blocks.' });
  [[212, 29, 3], [218, 27, 3], [224, 29, 3], [230, 27, 4], [237, 28, 3], [243, 30, 3], [249, 28, 3]].forEach(([x, y, w]) => { b.block(x, y, w, 'egrass', 2); b.gemRow(x, y - 2, w); });
  b.ground(254, 266, 30, 'egrass').ent('spark', 261, 30).gemRow(256, 29, 3);
  b.ground(266, 270, 28, 'egrass').ground(270, 274, 26, 'egrass').ground(274, 278, 24, 'egrass').ground(278, 296, 22, 'egrass');
  b.gemRow(267, 27, 2).gemRow(271, 25, 2).gemRow(275, 23, 2);
  b.ent('zapfly', 283, 22).ent('spark', 290, 22);
  b.ground(296, 304, 35, 'egrass').surface(296, 304, 35, T.ZAP).block(298, 22, 3, 'egrass', 2).gemRow(298, 20, 3);
  b.ground(304, 334, 22, 'egrass').ent('zapfly', 309, 22).ent('spark', 313, 22).gemRow(316, 21, 2).gemRow(315, 20, 4).gemRow(316, 19, 2).ent('heart', 321, 20).ent('flag', 327, 22);

  // Magic Mountain: snow, magma pools, cloud steps, and the crystal key
  b.ground(334, 356, 22, 'ice').pool(346, 349, 22).gemRow(345, 19, 5, 1);
  b.ent('sign', 338, 22, { text: 'MAGIC MOUNTAIN. Jump over the hot magma!' });
  b.ground(356, 362, 20, 'ice').ground(362, 386, 18, 'ice').pool(368, 371, 18).gemRow(367, 15, 5, 1);
  b.ent('sign', 374, 18, { text: "EMBERS are made of fire, so fire can't hurt them. Use WATER GIRL's water!" }).ent('ember', 378, 18);
  b.rect(382, 2, 1, 13, T.MSTONE).ent('firewall', 382, 18, { h: 3 });
  b.ground(386, 392, 16, 'ice').ground(392, 398, 14, 'ice').ent('snowy', 389, 16).ent('snowy', 395, 14);
  b.ground(398, 418, 17, 'ice').pool(398, 418, 17);
  [[400, 13], [405, 12], [410, 13], [414, 12]].forEach(([x, y]) => { b.plat(x, y, 2, T.CLOUD); b.gemRow(x, y - 2, 2); });
  b.ground(418, 470, 12, 'ice');
  b.rect(424, 0, 1, 9, T.MSTONE).ent('crate', 424, 12, { h: 3 });
  b.ent('key', 430, 10).ent('flag', 435, 12).ent('ember', 443, 12).pool(449, 452, 12).gemRow(448, 9, 5, 1).ent('snowy', 458, 12).ent('heart', 462, 10);

  // Mt. Mischief: dark rock, rain, and the king's lair
  b.ground(470, 500, 12, 'dark').pit(486, 490, 12).gemRow(485, 9, 6, 2);
  b.ent('imp', 477, 12).ent('bat', 481, 12).ent('bat', 495, 12);
  b.ground(500, 504, 10, 'dark').ground(504, 508, 8, 'dark').ground(508, 526, 8, 'dark');
  b.ent('imp', 511, 8);
  b.rect(515, 0, 1, 5, T.DARK).ent('crate', 515, 8, { h: 3 });
  b.rect(520, 0, 1, 5, T.DARK).ent('firewall', 520, 8, { h: 3 });
  b.ground(526, 530, 10, 'dark').ground(530, 584, 12, 'dark');
  b.ent('flag', 534, 12).ent('heart', 537, 10);
  b.ent('sign', 539, 12, { text: "KING MISCHIEF'S LAIR. Only the crystal key opens this door." });
  b.rect(543, 0, 1, 9, T.DARK).ent('spikydoor', 543, 12, { h: 3 });
  b.rect(578, 0, 6, 12, T.DARK);
  b.plat(549, 9, 4).plat(567, 9, 4).plat(558, 6, 4);
  b.ent('boss', 561, 9, { kind: 'mischief', arena: [544, 578, 12],
    intro: [
      { who: 'mischief', text: 'Hello there.' },
      { who: 'mischief', text: 'Looking for the Light Star, Team Justice? You will have to get past ME!' },
      { who: 'water', text: 'Give it back, King Mischief!' },
    ],
    again: [{ who: 'mischief', text: 'Back again, Team Justice? You will NEVER get the Light Star!' }],
    defeat: [{ who: 'mischief', text: 'Nooo! My magic shield! This is not over, Team Justice!' }],
    prize: (sc, cx, floor) => {
      const s = sc.pickups.create(cx, floor - 22, 'lightstar', 0);
      s.kind = 'star'; s.setScale(2).setDepth(9).play('lightstar_glow').refreshBody();
      sc.burst(cx, floor - 22, { tints: [0x9fd0ff, 0xffffff], n: 24, speed: 140, life: 800, grav: 0 });
      sc.say2('THE LIGHT STAR!', 3);
    } });

  b.zone(0, 64, { bg: 'village', music: 'village', title: 'THE VILLAGE' });
  b.zone(64, 198, { bg: 'canyon', music: 'canyon', title: 'CREATURE CANYON', sub: 'WELCOME TO' });
  b.zone(198, 332, { bg: 'plains', music: 'plains', title: 'POWER PLAINS' });
  b.zone(332, 466, { bg: 'mountain', music: 'magicmt', title: 'MAGIC MOUNTAIN', weather: 'snow' });
  b.zone(466, 584, { bg: 'mischief', music: 'mischief', title: 'MT. MISCHIEF', weather: 'rain' });
  return { ...b.done(), stage: 'stage1' };
}

// After the boss: carry the Light Star home (the original "wun" scene).
function return1() {
  const b = new LevelBuilder(68, 26), g = 20;
  green(b, g, true);
  b.rect(66, 0, 2, 26, T.STONE);
  b.spawn('start', 4, g);
  b.zone(0, 68, { bg: 'village', music: 'village', title: 'HOME AGAIN' });
  return { ...b.done(), star: true, onStart: (sc) => sc.dialog.say([
    { who: 'inferno', text: 'We made it home with the Light Star!' },
    { who: 'water', text: "Let's put it back on top of the Star Shrine." },
  ]) };
}

// ---------------------------------------------------------------- The magic door world between stages
const DOORS = [
  { kind: 'fire', stage: 'stage1', name: 'STAGE 1: THE KINGDOM', level: 'stage1' },
  { kind: 'ice', stage: 'stage2', name: 'STAGE 2: THE ALIEN SHIP', needs: 'stage1', level: 'stage2' },
  { kind: 'blue', stage: 'stage3', name: 'STAGE 3: THE FOREST PLANET', needs: 'stage2', level: 'stage3' },
  { kind: 'vine', stage: 'stage4', name: 'STAGE 4: ISLAND OF LOST HEROES', needs: 'stage3', level: 'stage4' },
  { kind: 'gold', stage: 'stage5', name: 'FINALE: THE BLACK HOLE BETA', needs: 'stage4', level: 'stage5' },
];
function hub() {
  const b = new LevelBuilder(88, 22), g = 16;
  b.ground(0, 88, g, 'hub').spawn('start', 5, g);
  [[10, 12, 3], [22, 11, 3], [34, 12, 3], [46, 11, 3], [58, 12, 3], [70, 11, 3]].forEach(([x, y, w]) => { b.plat(x, y, w, T.CLOUD); b.gemRow(x, y - 2, w); });
  DOORS.forEach((d, i) => {
    const x = 16 + i * 13, open = !d.needs || G.cleared[d.needs];
    b.ent('door', x, g, { kind: open ? d.kind : 'mystery', prompt: open ? d.name : '? ? ?', fn: (sc) => {
      if (!open) return sc.dialog.say([{ who: 'sign', name: 'MYSTERY DOOR', text: 'This door is still a mystery. Finish the stage before it to open it!' }]);
      if (!d.level) return sc.dialog.say([{ who: 'sign', name: d.name, text: 'This stage is still being built. It will open in the next update of the game!' }]);
      G.flags = {}; G.hearts = 3; G.lives = 3; sc.goto(d.level);
    } });
  });
  b.zone(0, 88, { bg: 'magic', music: 'hub', title: 'THE DOOR WORLD', sub: 'CHOOSE A DOOR', sparkle: true });
  return { ...b.done() };
}

export const LEVELS = { home, mayor, stage1, return1, hub, stage2, stage3, stage4, stage5, ending,
  ship, dark, tower1: tower(0), tower2: tower(1), tower3: tower(2), tower4: tower(3), towertop };
