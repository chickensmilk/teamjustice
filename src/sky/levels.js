// Above the Clouds: the places you walk around in. The hangar, the inside of the Phoenix Jet, the cloud village
// of Cloudhaven (before and after), Lord Mayhem's storm fortress, and the planet below.
// Tiles are the same numbers as in the other games, painted new for this one (see art_world.js):
// 'grass' is cloud ground, 'dark' storm cloud, 'hub' the metal deck of the jet and the hangar, 'ship' the bricks
// of the fortress, 'moss' the meadow of the planet; STONE is a gold block, COBBLE the palace floor,
// CLOUD and PLANK and GLASS (a grating) are thin platforms you can jump up through.
import { LevelBuilder } from '../level/builder.js';
import { T } from '../gfx/tiles.js';
import { G, saveGame } from '../state.js';
import { Chip } from '../audio/chip.js';
import { HEROES } from '../gfx/heroes.js';
import { Touch } from '../game/touch.js';
import { JOBS, ROOMS, NINE } from './story.js';
import { trickSign } from './tricks.js';

const TS = 16;
const carve = (b, x0, x1, y0, y1) => b.rect(x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0);
const say = (sc, who, ...texts) => sc.dialog.say(texts.map((text) => ({ who, text })));
const RAINBOW = [0xff4d4d, 0xff9a2e, 0xffe14d, 0x4fd35a, 0x3f8cff, 0xa05cff, 0xffffff];
const controls = () => (Touch.enabled ? 'The arrows move you. JUMP jumps (hold it to jump higher). POWER uses your power. SWAP changes hero. GO opens doors and talks.'
  : G.players === 2 ? 'P1: ARROWS, UP to jump, L power, K change hero, DOWN doors. P2: A D, W to jump, F power, Q change hero, S doors.'
    : 'ARROWS or A D: move. SPACE: jump (hold it to jump higher). X: your power. C: change hero. DOWN: doors and talking.');

// ================================================================ THE HANGAR
export function hangar() {
  const b = new LevelBuilder(64, 20), g = 16, y = g * TS;
  b.ground(0, 64, g, 'hub');
  b.spawn('start', 7, g).spawn('jet', 43, g);
  b.ent('deco', 40, g, { tex: 'jetbig', depth: 3 });
  b.ent('door', 41.6, g, { hidden: true, prompt: 'CLIMB ABOARD', fn: (sc) => (G.s.step === 'start' ? say(sc, 'electro', 'Wait for me! I have not shown you the best part yet.') : sc.goto('jet', 'hall')) });
  b.ent('sign', 9.5, g, { text: controls() });
  b.ent('sign', 12.2, g, { text: trickSign() }); // the secret tricks of the second game work here from the start
  b.ent('sign', 28.6, g, { text: 'THE PHOENIX JET. Built by Electro. Flown by Polly. Please do not lick the wings.' });
  b.gemRow(14, g - 1, 4).gemRow(22, g - 1, 3, 2).gemRow(50, g - 1, 5, 2);
  b.zone(0, 64, { bg: 'hangar', music: 'sky_hangar', title: 'THE HANGAR', sub: 'TEAM JUSTICE BASE' });
  return { ...b.done(), stage: 'hangar', noFollow: true,
    init(sc) {
      sc.post('electro', 31.5 * TS, y, () => (G.s.step === 'start' ? ['Almost ready...'] : ['Every room on the jet belongs to one of us. Mine is the power lab.', 'Go on, climb aboard!']));
      sc.post('polly', 34 * TS, y, ['I am the pilot! I practised by being a bird.', 'Birds almost never crash.'], { flip: true });
      sc.post('inferno', 20 * TS, y, ['I get the engine room. It is nice and toasty.']);
      sc.post('water', 23 * TS, y, ['I filled the water tanks myself. It took one big splash.'], { flip: true });
      sc.post('plant', 26 * TS, y, ['There is a GARDEN on the jet. A garden that flies!']);
      sc.post('gust', 47 * TS, y, ['A jet that looks like a bird. I approve. Birds know wind.'], { flip: true });
      sc.post('icy', 50 * TS, y, ['My room keeps everything cool. Mostly me.'], { flip: true });
      sc.post('shine', 53 * TS, y, ['Wait until you see the light blaster. It is VERY shiny.'], { flip: true });
      sc.post('boulder', 56 * TS, y, ['Electro says my room has a vending machine.', 'This is the best day.'], { flip: true });
    },
    onStart(sc) {
      if (G.s.step !== 'start') return;
      sc.dialog.say([
        { who: 'electro', text: 'Ta-da! I finished another invention. Meet THE PHOENIX JET!' },
        { who: 'inferno', text: 'Whoa. It is HUGE! It looks like a giant fire bird.' },
        { who: 'electro', text: 'A phoenix! And inside, everyone gets their own room.' },
        { who: 'boulder', text: 'Does my room have snacks?' },
        { who: 'electro', text: 'It has a vending machine.' },
        { who: 'boulder', text: 'I love this jet.' },
        { who: 'polly', text: 'Can I fly it? Can I? I turn into a bird all the time. I am basically a pilot already.' },
        { who: 'electro', text: 'Polly is the pilot! Everybody climb aboard. It is time for a test flight!' },
      ], () => { G.s.step = 'board'; saveGame(); sc.say2(Touch.enabled ? 'WALK TO THE JET AND TAP GO TO CLIMB ABOARD' : 'WALK TO THE JET AND PRESS DOWN TO CLIMB ABOARD', 5); sc.setGuide(42 * TS, 'THE JET'); });
    },
  };
}

// ================================================================ INSIDE THE PHOENIX JET
// One long deck from the tail (left) to the nose (right). Every room belongs to a hero; the machines in them can break.
const JG = 16, COCKPIT = 128.5, EXIT = 73, VEND = 60, CAB = 62;
const LOOK = {
  engine: 'The engine. Its fire pushes the whole jet along.', water: 'The water tanks. Showers, drinks, and one very happy axolotl.',
  garden: 'The garden. Fresh air and fresh carrots.', power: 'The power core. Do NOT poke it. I poked it. Do not poke it.',
  ice: 'The cooler. It stops the engine from getting too hot.', wind: 'The wind room. It pushes fresh air into every room.', blaster: 'The light blaster. Storm clouds hate it.',
};
const WHERE = { hangar: 'IN THE HANGAR', sky: 'HIGH IN THE SKY', village: 'STUCK IN A CLOUD', fort: 'AT THE STORM FORTRESS', lumina: 'ON PLANET LUMINA' };
export function jet() {
  const b = new LevelBuilder(136, 19), g = JG, top = 8, s = G.s;
  b.rect(0, 0, 136, 19, T.HUB);
  carve(b, 2, 132, top + 1, g - 1);
  ROOMS.forEach(([x0, name], i) => {
    if (i > 0) { b.rect(x0, top + 1, 1, 4, T.HUB); b.ent('deco', x0, g, { tex: 'shipdoor', depth: 2, scale: 1.4 }); } // a wall with a doorway
    b.ent('sign', x0 + 2.2, g, { text: name });
  });
  ROOMS.filter(([, , who]) => who && who !== 'polly').forEach(([x0]) => b.ent('deco', x0 + 10.6, g, { tex: 'bunk', depth: 2 }));
  // Boulder's room: his beanbag, the vending machine, and a cupboard that will not quite shut
  b.ent('deco', 57.5, g, { tex: 'beanbag', depth: 2 });
  b.ent('deco', VEND, g, { tex: 'vending', depth: 2, id: 'vending', frame: ['start', 'board'].includes(s.step) ? 0 : 1 });
  b.ent('deco', CAB, g, { tex: 'cabinet', depth: 2, id: 'cabinet', frame: s.cab ? 1 : 0 });
  // the hall: the way out
  b.ent('deco', EXIT, g, { tex: 'shipdoor', depth: 2, scale: 1.4, tint: 0x9fe8ff });
  b.plat(75, g - 3, 4, T.GLASS).gemRow(75, g - 4, 4);
  // the cockpit
  b.ent('deco', 123.5, g, { tex: 'gps', depth: 2, anim: 'gps_blink' });
  b.ent('deco', COCKPIT, g, { tex: 'pilotseat', depth: 2, id: 'seat' });
  [5, 18, 31, 44, 83, 96, 109].forEach((x, i) => b.gemRow(x - 2, g - 1, 2).gemRow(x + 3, g - 1 - (i % 2), 2));
  b.spawn('start', 126, g).spawn('cockpit', 126, g).spawn('hall', 71, g);
  b.zone(0, 136, { bg: 'jet', music: 'sky_jet', title: 'THE PHOENIX JET', sub: WHERE[s.at] || '' });
  return { ...b.done(), stage: 'jet', noFollow: true, init: jetInit, onStart: jetStart, tick: jetTick };
}
function jetInit(sc) {
  const s = G.s, y = JG * TS, at = (tx) => tx * TS + 8;
  // the machines
  for (const [id, j] of Object.entries(JOBS)) {
    const spr = sc.add.sprite(at(j.x), y, j.dev, s.job === id ? 1 : 0).setOrigin(0.5, 1).setDepth(4);
    const it = { x: at(j.x), y, prompt: s.job === id ? 'FIX IT!' : 'LOOK', fn: () => useMachine(sc, id) };
    sc.interacts.push(it); sc.devs[id] = { spr, it, t: 0 };
  }
  // everyone at their post
  const lines = (id, calm) => () => { const j = JOBS[s.job]; return j && j.hero === id ? [j.ask] : s.job ? ['Did you hear the alarm? Somebody needs help!'] : calm; };
  sc.post('inferno', at(10.6) - 30, y, lines('inferno', ['The engine room! My favourite. It is always warm in here.']));
  sc.post('water', at(23.6) - 30, y, lines('water', ['Listen to the tanks. Glug, glug. So peaceful.']));
  sc.post('plant', at(36.6) - 30, y, lines('plant', ['My carrots love flying. Look how tall they are!']));
  sc.post('electro', at(49.6) - 30, y, lines('electro', ['The power core runs the whole jet. I built it out of an old toaster. A very big toaster.']));
  sc.post('boulder', at(57.5), y - 7, () => (s.job === 'snack' ? [s.vend ? 'Who took all the snacks out of my machine?' : 'My vending machine broke! Come and look at it!']
    : ['I have no job on the jet. I just sit in my room.', 'I am very good at it.']), { depth: 3 });
  sc.post('icy', at(88.6) - 30, y, lines('icy', ['Brrr. Perfect.']), { flip: true });
  sc.post('gust', at(101.6) - 30, y, lines('gust', ['I keep the air fresh. You are welcome, noses.']), { flip: true });
  sc.post('shine', at(114.6) - 30, y, lines('shine', ['One day I will let you press the blaster button. Not today.']), { flip: true });
  sc.post('polly', at(COCKPIT) - 12, y - 8, () => (s.job ? ['The autopilot is flying. Go and see what is wrong!'] : s.at === 'sky' ? ['Sit down when you are ready and we will fly on.'] : ['Best. Jet. Ever.']), { depth: 3 });
  // Boulder's vending machine and his cupboard
  sc.interacts.push({ x: at(VEND), y, prompt: 'LOOK', fn: () => vending(sc) });
  sc.cabIt = { x: at(CAB) + 6, y, prompt: s.cab ? 'LOOK' : 'OPEN IT', fn: () => cabinet(sc) };
  if (s.vend || s.cab) sc.interacts.push(sc.cabIt);
  // the way out, the GPS and the pilot's seat
  sc.interacts.push({ x: at(EXIT), y, prompt: 'GO OUTSIDE', fn: () => leaveJet(sc) });
  sc.interacts.push({ x: at(123.5), y, prompt: 'LOOK AT THE GPS', fn: () => sc.showGps() });
  sc.interacts.push({ x: at(COCKPIT) + 14, y, prompt: 'FLY THE JET', fn: () => seat(sc) });
  if (s.job) {
    ROOMS.forEach(([x0]) => sc.add.sprite(at(x0 + 6), 9 * TS + 14, 'alarm', 0).setDepth(3).play('alarm_flash'));
    sc.setAlarm(true);
    const j = JOBS[s.job];
    sc.setGuide(j ? at(j.x) : at(VEND), j ? j.room : "BOULDER'S ROOM");
  } else guideOn(sc);
}
/** Point the way to the next thing to do on the jet, if there is one. */
function guideOn(sc) {
  const s = G.s, at = (tx) => tx * TS + 8;
  if (s.at === 'sky' || ['board', 'quest', 'won', 'down'].includes(s.step)) sc.setGuide(at(COCKPIT) + 14, "THE PILOT'S SEAT");
  else if (['crashed', 'fort', 'home'].includes(s.step)) sc.setGuide(at(EXIT), 'THE WAY OUT');
  else sc.setGuide(0, null);
}
function jetStart(sc) {
  const s = G.s;
  if (s.job === 'snack') return sc.dialog.say([
    { who: 'polly', text: "We made it! That is Lord Mayhem's fortress out there." },
    { who: 'jet', text: 'WEE-OO! WEE-OO! ONE MORE EMERGENCY!' },
    { who: 'boulder', text: 'HELP! Come to my room! It is TERRIBLE!' },
  ]);
  if (s.job) { const j = JOBS[s.job]; return sc.dialog.say([{ who: 'jet', text: 'WEE-OO! WEE-OO! ' + j.alarm }, { who: sc.me(j.hero), text: `That is ${HEROES[j.hero].name}'s room. Let's go and see what is happening!` }]); }
  if (s.step === 'board' && !s.seenJet) {
    s.seenJet = true;
    return sc.dialog.say([
      { who: 'electro', text: 'Welcome aboard! Have a look around. Every room has a name on its sign.' },
      { who: 'polly', text: "The cockpit is at the front, all the way to the right. Sit in the pilot's seat when you are ready!" },
    ]);
  }
  if (s.step === 'won' && !s.seenWon) { s.seenWon = true; return say(sc, 'polly', "You got the Sun Stone! Sit down and let's fly it home to Cloudhaven."); }
}
function jetTick(sc, dt) {
  const d = G.s.job && sc.devs[G.s.job];
  if (!d) return;
  d.t -= dt; // a broken machine smokes and sputters
  if (d.t <= 0) { d.t = 0.7; sc.burst(d.spr.x + (Math.random() - 0.5) * 20, d.spr.y - 30, { tints: [0xc8ccd6, 0x8a8f9a, 0xffe14d], n: 4, speed: 30, life: 600, grav: -60 }); }
}
function useMachine(sc, id) {
  const s = G.s, j = JOBS[id];
  if (s.job !== id) return say(sc, j.hero, LOOK[id]);
  sc.dialog.say([{ who: j.hero, text: j.ask }], () => sc.openFix(id, () => {
    const d = sc.devs[id];
    s.fixed[id] = true; s.job = null; saveGame();
    d.spr.setFrame(0); d.it.prompt = 'LOOK';
    sc.setAlarm(false);
    sc.burst(d.spr.x, d.spr.y - 24, { tex: 'sparkle', tints: [0xffe14d, 0xffffff, 0x9af07a], n: 22, speed: 130, life: 700, grav: 0 });
    const p = sc.posts[j.hero]; if (p && p.a.visible) { p.a.play(j.hero + '_cheer'); sc.time.delayedCall(2200, () => p.a.active && p.a.play(j.hero + '_idle')); }
    sc.dialog.say([{ who: j.hero, text: j.thanks }], () => { sc.say2("ALL FIXED! BACK TO THE PILOT'S SEAT", 4); guideOn(sc); });
  }));
}
function vending(sc) {
  const s = G.s;
  if (['start', 'board'].includes(s.step)) return say(sc, 'boulder', 'Look at it. So many snacks. I am going to buy one of each. Maybe two of each.');
  if (s.job !== 'snack') return say(sc, sc.me('boulder'), 'It is completely empty. Not even a crumb.');
  sc.dialog.say([
    { who: 'boulder', text: 'My vending machine broke! I pressed every button and NOTHING comes out!' },
    { who: sc.me('boulder'), text: 'Boulder... it is not broken. It is EMPTY.' },
    { who: 'boulder', text: 'Empty? But who took everything?' },
    { who: sc.me('boulder'), text: 'Hmm. What is in that cupboard? It does not look like it wants to stay shut.' },
  ], () => { if (!s.vend) { s.vend = true; sc.interacts.push(sc.cabIt); } sc.setGuide(sc.cabIt.x, 'THE CUPBOARD'); });
}
function cabinet(sc) {
  const s = G.s;
  if (s.cab) return say(sc, 'boulder', 'That is my snack cupboard. You can have ONE. A small one.');
  s.cab = true; sc.cabIt.prompt = 'LOOK';
  const c = sc.npcs.cabinet; c.setFrame(1); Chip.sfx('pop');
  sc.burst(c.x, c.y - 26, { tints: RAINBOW, n: 40, speed: 170, life: 900, grav: 260 });
  sc.dialog.say([
    { who: sc.me('boulder'), text: "Boulder. Your cupboard is FULL of snacks. Everything from the vending machine is in here!" },
    { who: 'boulder', text: 'Oh yeah. I bought everything. All of it.' },
    { who: 'boulder', text: 'So I would not run out.' },
    { who: sc.me('boulder'), text: 'You bought the WHOLE machine?!' },
    { who: 'boulder', text: 'I was hungry. Want a snack before we fight the bad guy?' },
  ], () => {
    s.job = null; s.step = 'fort'; G.hearts = 3; sc.hud.refresh(); saveGame();
    sc.setAlarm(false); Chip.sfx('heart');
    sc.say2('SNACK TIME! YOUR HEARTS ARE FULL.\nNOW GO OUTSIDE AND FIND LORD MAYHEM!', 5); guideOn(sc);
  });
}
function leaveJet(sc) {
  const s = G.s;
  if (s.job) return sc.say2(s.job === 'snack' ? 'BOULDER NEEDS HELP FIRST!' : 'FIX ' + JOBS[s.job].short + ' FIRST!', 2.5);
  if (s.at === 'sky') return say(sc, sc.me(), 'We are way up in the sky. That door is staying SHUT.');
  sc.goto({ hangar: 'hangar', village: ['home', 'down'].includes(s.step) ? 'village2' : 'village', fort: 'fort', lumina: 'lumina' }[s.at] || 'hangar', 'jet');
}
function seat(sc) {
  const s = G.s;
  if (s.job) return sc.say2(s.job === 'snack' ? 'BOULDER NEEDS HELP FIRST!' : 'FIX ' + JOBS[s.job].short + ' FIRST!', 2.5);
  if (s.at === 'sky') return sc.fly(s.leg);
  if (s.step === 'board') return sc.dialog.say([{ who: 'polly', text: 'Seat belts on, everybody! Three... two... one...' }, { who: 'boulder', text: 'Wait, I dropped a snack.' }, { who: 'polly', text: 'TAKE-OFF!' }], () => sc.fly('test'));
  if (s.step === 'crashed') return say(sc, 'polly', "The jet is stuck in this cloud. Let's go outside and look around first.");
  if (s.step === 'quest') return sc.showGps(() => sc.dialog.say([
    { who: 'electro', text: "There we are, and there is the Lord's place. Three hundred cloud miles." },
    { who: 'polly', text: 'Easy. If anything breaks on the way, switch on the autopilot and go and help!' },
  ], () => sc.fly('out')));
  if (s.step === 'fort') return say(sc, 'polly', 'We came all this way! Let us get that Sun Stone first.');
  if (s.step === 'won') return sc.showGps(() => sc.fly('home'));
  if (s.step === 'home') return say(sc, 'polly', 'We made it back! The Queen is waiting at her palace.');
  if (s.step === 'down') return sc.fly('down');
  say(sc, 'polly', 'No more flying today. My wings are tired. I mean, the JET is tired.');
}

// ================================================================ CLOUDHAVEN, the village on the clouds
const stone = () => ['won', 'home'].includes(G.s.step) && !G.s.placed;
export function village(back) {
  const b = new LevelBuilder(172, 22), g = 16, hi = g - 2, s = G.s;
  b.ground(0, 88, g, 'grass').ground(88, 166, hi, 'grass');
  // the jet, nose first in the cloud
  b.ent('deco', 9, g + 0.8, { tex: 'jetbig', depth: 3 });
  b.ent('door', 10.6, g, { hidden: true, prompt: 'GO INTO THE JET', fn: (sc) => sc.goto('jet', 'hall') });
  b.spawn('start', 14, g).spawn('jet', 14, g).spawn('crash', 17, g);
  b.ent('sign', 20, g, { text: back ? 'WELCOME BACK TO CLOUDHAVEN! The palace is all the way to the right.' : 'CLOUDHAVEN. Mind the edge! Nobody knows what is underneath.' });
  // first gap, first street
  b.pit(24, 28, g).plat(25, g, 2, T.CLOUD);
  b.ent('deco', 31, g, { tex: 'cloudhouse', frame: 0 }).ent('deco', 35, g, { tex: 'cloudlamp' }).ent('deco', 41, g, { tex: 'cloudhouse', frame: 1 }).ent('deco', 46, g, { tex: 'goldtree' });
  b.gemRow(29, g - 1, 4).plat(37, g - 3, 3).gemRow(37, g - 4, 3);
  b.pit(50, 55, g).plat(51, g, 3, T.CLOUD).gemRow(51, g - 2, 3, 1);
  // the square
  b.ent('flag', 57, g);
  b.ent('deco', 60, g, { tex: 'cloudhouse', frame: 2 }).ent('deco', 65, g, { tex: 'fountain', anim: 'fountain_flow' }).ent('deco', 70, g, { tex: 'cloudlamp' }).ent('deco', 74, g, { tex: 'cloudhouse', frame: 0, flip: true });
  b.gemRow(62, g - 3, 5, 2).ent('deco', 81, g, { tex: 'edgefence' });
  // stepping clouds up to the high street
  b.pit(82, 88, g).plat(83, g - 1, 2, T.CLOUD).plat(86, hi, 1, T.CLOUD).gems([83, g - 2], [84, g - 2], [86, hi - 1]);
  b.ent('deco', 92, hi, { tex: 'cloudhouse', frame: 1 }).ent('deco', 97, hi, { tex: 'goldtree' }).ent('deco', 103, hi, { tex: 'cloudlamp' });
  b.rect(107, hi - 1, 3, 1, T.STONE).rect(108, hi - 2, 2, 1, T.STONE).gemRow(107, hi - 3, 3).gemRow(99, hi - 1, 4);
  b.pit(112, 118, hi).plat(113, hi, 4, T.PLANK).gemRow(113, hi - 2, 4, 1);
  // the palace
  b.surface(120, 160, hi, T.COBBLE);
  b.ent('flag', 120, hi);
  b.ent('deco', 124, hi, { tex: 'cloudlamp' }).ent('deco', 134.5, hi, { tex: 'suntable', id: 'suntable', frame: s.placed ? 1 : 0, depth: 4 });
  b.ent('deco', 140, hi, { tex: 'palace', depth: 2 }).ent('deco', 139.5, hi, { tex: 'queen', anim: 'queen_idle', id: 'queen', depth: 6 });
  b.ent('deco', 148, hi, { tex: 'cloudlamp' }).ent('deco', 152, hi, { tex: 'goldtree' }).ent('deco', 157, hi, { tex: 'goldtree', flip: true });
  b.ent('door', 139.5, hi, { hidden: true, prompt: 'TALK TO THE QUEEN', fn: (sc) => queen(sc, back) });
  if (back) b.ent('door', 134.5, hi, { hidden: true, prompt: 'THE SUN STONE STAND', fn: (sc) => (stone() ? ending(sc) : say(sc, 'note', 'The Sun Stone is back where it belongs.')) });
  b.ent('deco', 164, hi, { tex: 'edgefence' }).ent('sign', 161, hi, { text: 'THE EDGE OF THE WORLD. Please do not fall off. We would miss you.' });
  b.pit(166, 172, hi);
  // the cloud people
  const folk = (x, y, tex, frame, lines, flip) => {
    b.ent('deco', x, y, { tex, frame, flip, depth: 6, anim: tex === 'cloudkid' ? 'cloudkid_idle' : undefined });
    b.ent('door', x, y, { hidden: true, prompt: 'TALK', fn: (sc) => sc.dialog.say(lines) });
  };
  if (back) {
    folk(37, g, 'cloudling', 0, [{ who: 'cloudling', text: 'You came back! And the clouds are turning gold again!' }]);
    folk(68, g, 'cloudling', 3, [{ who: 'elder', text: 'In all my years I never saw anybody beat a storm. Thank you, young heroes.' }]);
    folk(95, hi, 'cloudling', 2, [{ who: 'cloudling', text: 'Hurry to the palace! Everybody is waiting for you.' }], true);
    folk(147, hi, 'cloudkid', 0, [{ who: 'kid', text: 'Did you see the storm boy? Was he scary? I bet he was not scary.' }], true);
    folk(149, hi, 'cloudmom', 0, [{ who: 'mom', text: 'Thank you for helping us, dears.' }], true);
  } else {
    folk(37, g, 'cloudling', 0, [{ who: 'cloudling', text: 'Visitors? From WHERE? There is nowhere else!' }, { who: 'cloudling', text: 'Stay away from the edge. If you fall off, you fall for ever and ever. There is nothing down there.' }]);
    folk(68, g, 'cloudling', 3, [{ who: 'elder', text: 'My grandfather told me, and his grandfather told him: under the clouds there is only the abyss.' },
      { who: 'elder', text: 'Our Queen will want to meet you. Her palace is to the right, past the high street.' }]);
    folk(77, g, 'cloudkid', 0, [{ who: 'kid', text: "Mama, what's down there?" }, { who: 'mom', text: 'Nothing, dear. Come away from the edge.' }]);
    folk(79, g, 'cloudmom', 0, [{ who: 'mom', text: 'He asks that every single day.' }], true);
    folk(95, hi, 'cloudling', 2, [{ who: 'cloudling', text: 'Our clouds used to be much more golden. Then that storm boy took the Sun Stone...' }], true);
    folk(131, hi, 'cloudling', 1, [{ who: 'cloudling', text: 'The Queen is right there! Mind your manners. And your boots. Clouds stain.' }], true);
    // Lord Mayhem's storm creatures have been making trouble
    b.ent('grumble', 44, g).ent('zapbat', 63, g - 4).ent('zapbat', 72, g - 3).ent('grumble', 100, hi).ent('grumble', 106, hi);
    b.ent('sign', 47, g, { text: 'GRUMBLES! Little storm clouds with feet. Jump on them, or use your power.' });
  }
  b.zone(0, 172, { bg: 'clouds', music: 'sky_village', title: 'CLOUDHAVEN', sub: back ? 'THE SUN STONE COMES HOME' : 'THE VILLAGE ON THE CLOUDS', sparkle: back });
  return { ...b.done(), stage: back ? 'village2' : 'village',
    carry: () => (stone() ? { tex: 'sunstone', anim: 'sunstone_glow' } : null),
    init(sc) {
      if (!back && s.step === 'crashed') sc.setGuide(140 * TS, 'FIND OUT WHO LIVES HERE');
      else if (!back) sc.setGuide(11 * TS, 'BACK TO THE JET');
      else if (stone()) sc.setGuide(135 * TS, 'TAKE THE SUN STONE TO THE PALACE');
    },
    onStart(sc) {
      if (back && s.step === 'down') return sc.fly('down'); // (the game was closed on the way down)
      if (back || s.step !== 'crashed' || s.seenCrash) return;
      s.seenCrash = true;
      sc.dialog.say([
        { who: 'inferno', text: 'Ouch. What did we hit?' },
        { who: 'polly', text: 'A cloud. We crashed into a CLOUD.' },
        { who: 'gust', text: 'How do you crash into a cloud? Clouds are fluffy!' },
        { who: 'electro', text: 'Not this one. Look! Somebody BUILT things on it.' },
        { who: 'water', text: 'A whole village in the sky. And it is all golden... it looks a bit like heaven.' },
        { who: 'inferno', text: "Let's find out who lives here." },
      ]);
    },
  };
}
function queen(sc, back) {
  const s = G.s;
  if (back) return say(sc, 'queen', stone() ? 'You are back! Do you have it? Put the Sun Stone on its stand, right here beside me!' : 'Thank you, Team Justice.');
  if (s.step !== 'crashed') return say(sc, 'queen', "Please hurry, heroes. Lord Mayhem's storm fortress is far to the east.");
  sc.dialog.say([
    { who: 'queen', text: 'Welcome, travellers! I am Queen Cirra, and this is Cloudhaven.' },
    { who: 'queen', text: 'Nobody has ever come here from somewhere else. We did not think there WAS a somewhere else.' },
    { who: 'inferno', text: 'We are Team Justice! We came from down below.' },
    { who: 'queen', text: 'Below? Oh no, dear. There is nothing below. If you fall off the cloud, you just fall into the abyss for ever.' },
    { who: 'queen', text: 'But you look strong and brave. Can you help us beat a bad guy?' },
    { who: 'queen', text: 'His name is Lord Mayhem. He took our Sun Stone. Without it our clouds turn grey, and one day they will sink.' },
    { who: 'electro', text: 'Lord Mayhem? I have never heard of him.' },
    { who: 'queen', text: 'He says his uncle is a king. King... Mischief?' },
    { who: 'water', text: 'King Mischief has a NEPHEW?!' },
    { who: 'inferno', text: "Don't worry, Queen Cirra. Team Justice will get your Sun Stone back!" },
    { who: 'queen', text: 'Thank you, heroes! His storm fortress is far to the east. My cloud will carry you back to your jet.' },
  ], () => {
    s.step = 'quest'; saveGame();
    sc.warpTo('jet', () => { sc.setGuide(11 * TS, 'INTO THE JET'); sc.say2("GO INTO THE JET AND SIT IN THE PILOT'S SEAT", 5); });
  });
}
/** The Sun Stone goes home, a little boy asks his question again, and this time somebody knows the answer. */
function ending(sc) {
  const s = G.s, table = sc.npcs.suntable, f = sc.followers.find((q) => q.kind === 'star');
  sc.setGuide(0, null);
  sc.cut([
    (next) => {
      if (f) { sc.followers = sc.followers.filter((q) => q !== f); sc.tweens.add({ targets: f.spr, x: table.x, y: table.y - 10, duration: 700, ease: 'Sine.easeInOut', onComplete: () => { f.spr.destroy(); next(); } }); } else next();
    },
    sc.sDo(() => {
      s.placed = true; table.setFrame(1); Chip.sfx('star');
      for (let i = 0; i < 5; i++) sc.time.delayedCall(i * 180, () => sc.burst(table.x + (Math.random() - 0.5) * 120, table.y - 20 - Math.random() * 60, { tex: 'sparkle', tints: [0xffe14d, 0xffffff, 0xffb04d], n: 22, speed: 150, life: 900, grav: 0 }));
    }),
    sc.sWait(1100),
    sc.sSay([
      { who: 'queen', text: 'The Sun Stone! Look, our clouds are golden again. Thank you, Team Justice. Thank you!' },
      { who: 'cloudling', text: 'Thank you! Thank you! THANK YOU!' },
      { who: 'kid', text: "Mama... what's down there?" },
      { who: 'mom', text: "No! Don't go down there. There's nothing down there." },
      { who: 'inferno', text: 'Actually... there IS something down there.' },
      { who: 'electro', text: 'A whole planet! Planet Lumina. That is where we live.' },
      { who: 'queen', text: 'A planet? Under the clouds? All this time?' },
      { who: 'polly', text: 'The Phoenix Jet has room for everybody. Do you want to come and see?' },
      { who: 'kid', text: 'YES! Can we, Mama? Please, please, please?' },
      { who: 'mom', text: '...Hold my hand.' },
    ]),
  ], () => { s.step = 'down'; saveGame(); sc.fly('down'); });
}

// ================================================================ LORD MAYHEM'S STORM FORTRESS
export function fort() {
  const b = new LevelBuilder(178, 22), g = 16, s = G.s, beaten = ['won', 'home', 'down', 'landed', 'end'].includes(s.step);
  b.ground(0, 62, g, 'dark').ground(62, 178, g, 'ship');
  b.ent('deco', 8, g, { tex: 'jetbig', depth: 3 });
  b.ent('door', 9.6, g, { hidden: true, prompt: 'GO INTO THE JET', fn: (sc) => sc.goto('jet', 'hall') });
  b.spawn('start', 14, g).spawn('jet', 14, g);
  b.ent('sign', 18, g, { text: "LORD MAYHEM'S STORM FORTRESS. Keep out! This means YOU, heroes." });
  // across the storm clouds
  b.pit(22, 26, g).block(23, g, 2, 'dark').gemRow(23, g - 2, 2);
  b.surface(29, 32, g, T.ZAP).ent('sign', 27, g, { text: 'ZAP FLOOR! It stings. Jump over it.' }).gemRow(29, g - 3, 3, 1);
  b.ent('grumble', 34, g);
  b.pit(36, 42, g).block(37, g - 1, 2, 'dark').block(40, g - 2, 1, 'dark');
  b.ground(42, 52, g - 2, 'dark').ent('zapbat', 46, g - 6).ent('grumble', 49, g - 2).gemRow(44, g - 3, 5);
  b.pit(52, 56, g).block(53, g - 1, 2, 'dark');
  b.ent('flag', 58, g).ent('sign', 60, g, { text: 'FRONT DOOR. Knock first. Actually, do not knock. Go away. Signed: LORD MAYHEM, aged thirteen and a half.' });
  // the gate and the halls
  b.rect(62, 0, 2, g - 4, T.SHIP);
  b.ent('crate', 69, g, { h: 2 }).ent('sign', 66, g, { text: "CRATES are in the way! Inferno's fire burns them. Change hero and use your power." });
  b.surface(75, 79, g, T.SPIKE).plat(74, g - 3, 6, T.GLASS).gemRow(75, g - 4, 4);
  b.ent('grumble', 84, g).ent('zapbat', 88, g - 4);
  b.ground(90, 92, g - 1, 'ship').ground(92, 100, g - 3, 'ship').ent('grumble', 96, g - 3).gemRow(93, g - 4, 6);
  b.ground(100, 102, g - 1, 'ship');
  b.surface(105, 108, g, T.ZAP).gemRow(105, g - 3, 3, 1).ent('zapbat', 110, g - 4).ent('grumble', 113, g);
  b.plat(111, g - 3, 4, T.GLASS).gemRow(111, g - 4, 4);
  b.ent('flag', 119, g).ent('sign', 122, g, { text: 'THE THRONE ROOM. If you are a hero: this room is closed. For ever.' });
  // the throne room
  b.rect(174, 0, 4, g, T.SHIP);
  b.ent('deco', 163, g, { tex: 'mayhemthrone', depth: 2 });
  if (!beaten) b.ent('boss', 150, g - 2.5, { arena: [128, 170, g], kind: 'mayhem', music: 'sky_mayhem',
    intro: [
      { who: 'mayhem', text: 'Who dares to walk into my storm fortress? I am LORD MAYHEM! Nephew of the great King Mischief!' },
      { who: 'inferno', text: 'We know your uncle. We beat him.' },
      { who: 'mayhem', text: 'You... WHAT? Well, I am way cooler than him. And younger. And I have the Sun Stone!' },
      { who: 'water', text: 'Give it back! The cloud people need it.' },
      { who: 'mayhem', text: 'No! It is shiny and it is MINE. Storm shield, ON!' },
      { who: 'shine', text: 'A storm shield? Storms hate light. Leave that shield to me!' },
    ],
    again: [{ who: 'mayhem', text: 'Back again? My storm shield is STILL up. Ha!' }, { who: 'shine', text: 'Not for long.' }],
    defeat: [
      { who: 'mayhem', text: 'No fair! NO FAIR! You cheated! I am telling my uncle!' },
      { who: 'inferno', text: 'Tell him Team Justice says hello.' },
      { who: 'mayhem', text: 'Fine! Keep the dumb shiny rock. I am going to my room!' },
    ],
    prize: (sc, x, floor) => sc.dropItem(x, floor - 30, 'sunstone', 'sunstone_glow', gotStone),
  });
  b.zone(0, 62, { bg: 'storm', music: 'sky_storm', title: "LORD MAYHEM'S FORTRESS", sub: 'THE STORM CLOUDS', weather: 'rain' });
  b.zone(62, 178, { bg: 'fort', music: 'sky_storm', title: 'INSIDE THE FORTRESS' });
  return { ...b.done(), stage: 'fort', carry: () => (stone() ? { tex: 'sunstone', anim: 'sunstone_glow' } : null),
    init(sc) { sc.setGuide(beaten ? 10 * TS : 150 * TS, beaten ? 'BACK TO THE JET' : 'FIND LORD MAYHEM'); },
    onStart(sc) { if (!beaten && !s.seenFort) { s.seenFort = true; say(sc, sc.me('boulder'), 'So this is where Lord Mayhem lives. It is very... pointy.'); } },
  };
}
function gotStone(sc) {
  const s = G.s;
  s.step = 'won'; G.flags.prize = true; G.hearts = 3; sc.hud.refresh(); saveGame();
  sc.refollow(); // the Sun Stone floats along with the team now
  Chip.jingle('clear', () => sc.dialog.say([
    { who: 'water', text: 'The Sun Stone! It is warm, like a tiny sun.' },
    { who: 'boulder', text: 'It is not a snack. I checked.' },
    { who: 'inferno', text: 'Back to the jet, team. Cloudhaven is waiting!' },
  ], () => sc.goto('jet', 'hall')));
}

// ================================================================ PLANET LUMINA, down below
export function lumina() {
  const b = new LevelBuilder(76, 22), g = 16, s = G.s;
  b.ground(0, 76, g, 'moss');
  b.ent('deco', 10, g, { tex: 'jetbig', depth: 3 });
  b.ent('door', 11.6, g, { hidden: true, prompt: 'GO INTO THE JET', fn: (sc) => sc.goto('jet', 'hall') });
  b.spawn('start', 20, g).spawn('jet', 20, g);
  const folk = (x, tex, frame, lines, flip) => {
    b.ent('deco', x, g, { tex, frame, flip, depth: 6, anim: tex === 'cloudkid' ? 'cloudkid_idle' : tex === 'queen' ? 'queen_idle' : undefined });
    b.ent('door', x, g, { hidden: true, prompt: 'TALK', fn: (sc) => sc.dialog.say(lines) });
  };
  folk(27, 'cloudkid', 0, [{ who: 'kid', text: 'The ground does not wobble! And it is GREEN!' }], true);
  folk(29, 'cloudmom', 0, [{ who: 'mom', text: 'There really is something down here. I was so sure...' }], true);
  folk(33, 'queen', 0, [{ who: 'queen', text: 'A whole world, right under our feet. Thank you for showing us, Team Justice.' }], true);
  folk(38, 'cloudling', 0, [{ who: 'cloudling', text: 'What do you call this soft green cloud? "Grass"? I love grass!' }], true);
  folk(43, 'cloudling', 3, [{ who: 'elder', text: 'My grandfather was wrong. I can not wait to tell him.' }], true);
  folk(48, 'cloudling', 2, [{ who: 'cloudling', text: 'We can visit the clouds AND the ground now. Best of both!' }], true);
  b.gemRow(52, g - 1, 6, 2).gemRow(60, g - 1, 6, 3).gemRow(68, g - 1, 5, 2);
  b.ent('sign', 24, g, { text: 'PLANET LUMINA. Home of Team Justice. Visitors from the clouds are very welcome.' });
  b.zone(0, 76, { bg: 'lumina', music: 'sky_lumina', title: 'PLANET LUMINA', sub: 'HOME', sparkle: true });
  return { ...b.done(), stage: 'lumina',
    onStart(sc) {
      if (s.step === 'end') return;
      sc.dialog.say([
        { who: 'kid', text: "It's so GREEN! And the ground does not wobble!" },
        { who: 'mom', text: 'There really IS something down here...' },
        { who: 'queen', text: 'A whole world, right under our feet. And we were too afraid to look.' },
        { who: 'queen', text: 'Thank you, Team Justice. You saved our home, and then you showed us a new one.' },
        { who: 'boulder', text: 'Welcome to Planet Lumina. The snacks are over there.' },
        { who: 'inferno', text: 'Team Justice did it again!' },
      ], () => {
        sc.heroes.forEach((h) => h.play(h.heroId + '_cheer', true));
        sc.followers.forEach((f) => f.spr.pose && f.spr.pose('_cheer'));
        Chip.jingle('clear');
        for (let i = 0; i < 7; i++) sc.time.delayedCall(i * 220, () => sc.burst(sc.cameras.main.scrollX + 40 + Math.random() * 300, sc.cameras.main.scrollY + 30 + Math.random() * 70, { tints: RAINBOW, n: 26, speed: 150, life: 1100, grav: 120, scale: 1.5 }));
        sc.setPaused(true);
        sc.time.delayedCall(2200, () => sc.dialog.showCard('YOU BEAT THE GAME!', [
          'Lord Mayhem lost the Sun Stone and went to his room.',
          'Cloudhaven is golden again.',
          'And the cloud people found out there is a whole planet under the clouds.',
          `You collected ${G.gems} gems.`,
          'THE END. Thank you for playing!',
        ], () => { s.step = 'end'; saveGame(); sc.setPaused(false); }));
      });
    },
  };
}
export { NINE };
