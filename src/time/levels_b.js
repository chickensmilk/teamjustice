// Traveling Through Time, part two: the past. A deep forest of giant trees, peaceful plant-eaters, hungry
// little raptors, the heroes of long ago in their cave, and one enormous Tyrannosaurus rex.
import { LevelBuilder } from '../level/builder.js';
import { T } from '../gfx/tiles.js';
import { G, saveGame } from '../state.js';
import { Chip } from '../audio/chip.js';
import { Touch } from '../game/touch.js';
import { Enemy } from '../game/Enemy.js';
import { W } from '../game/ui.js';
import { TREX } from './art_dino.js';
import { ITEMS, trickSign } from './TimePlay.js';
import { KEYS2 } from '../game/input.js';

const TS = 16;
const carve = (b, x0, x1, y0, y1) => b.rect(x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0);

// ================================================================ STAGE 2: THE PAST
// What the heroes ask along the way, and what Electro (who cannot help explaining things) answers.
const ASK = {
  horns: [
    { who: 'polly', text: 'Look at those horns! Are they going to charge at us?' },
    { who: 'electro', text: 'Those are Triceratops. They only eat plants. If we leave them alone, they will leave us alone.' },
    { who: 'boulder', text: 'I like them. They are like rocks with legs.' },
  ],
  feathers: [
    { who: 'gust', text: 'It is chasing us! And hey, why does it have FEATHERS? I thought dinosaurs were scaly, like lizards.' },
    { who: 'electro', text: 'Lots of dinosaurs had feathers, most of all the little meat-eaters like these raptors. Birds ARE dinosaurs: the only ones still alive in our time.' },
    { who: 'shine', text: 'So a chicken is a tiny dinosaur?' },
    { who: 'electro', text: 'Exactly! A real raptor was about as big as a turkey. And these ones would love to eat us, so be careful.' },
  ],
  flyer: [
    { who: 'icy', text: 'Whoa! Look up there! A flying dinosaur!' },
    { who: 'electro', text: 'Not a dinosaur! That is a pterosaur, a flying reptile. It is a cousin of the dinosaurs, and its wings are made of skin, not feathers.' },
    { who: 'water', text: 'You sound just like a teacher.' },
    { who: 'electro', text: 'Thank you! Also: do not fall in the swamp. Icy can freeze the water to make a bridge.' },
  ],
  longneck: [
    { who: 'plant', text: 'That one is taller than my tallest tree!' },
    { who: 'electro', text: 'A long-necked plant-eater. An Alamosaurus, I think. It eats leaves all day long. A LOT of leaves.' },
    { who: 'plant', text: 'My kind of dinosaur.' },
  ],
  hiss: [
    { who: 'boulder', text: 'What was THAT?' },
    { who: 'inferno', text: 'That did not sound like a roar. I thought big dinosaurs roared.' },
    { who: 'electro', text: 'That is from the movies. Scientists think a T. rex hissed and rumbled with its mouth closed, like a crocodile.' },
    { who: 'gust', text: 'Wait. A T. REX?!' },
    { who: 'electro', text: '...Let us walk a little faster.' },
  ],
};
const ask = (key, before) => (sc) => { if (G.flags['ask_' + key]) return; G.flags['ask_' + key] = true; if (before) before(sc); sc.dialog.say(ASK[key]); };

// Ooma speaks the language of long ago. Nobody understands it without a translator.
const OLD_WORDS = ['Zah! Tuk mora Ooma. Shen ka vu, ee?', 'Vu ka tala nok-nok! Ooma shen Niiz-nah Leeg.', 'Ee? Vu grah-grah RAWR? Nok! Grah-grah HSSSS.'];
function talkOoma(sc, who) {
  if (!sc.ooma || sc.leaving) return;
  // whoever is talking to her; with two players it is enough for either of them to be Electro
  const h = sc.heroes.find((q) => q.heroId === 'electro') || who || sc.heroes[0], gadget = G.inv.item === 'translator', can = h.heroId === 'electro' || gadget;
  sc.ooma.setFlipX(h.x < sc.ooma.x);
  if (!can) {
    const n = (sc.oomaTries = (sc.oomaTries || 0) + 1);
    return sc.dialog.say([
      { who: 'ooma', name: '???', text: OLD_WORDS[(n - 1) % OLD_WORDS.length] },
      { who: h.heroId, text: n > 1 ? 'Still nothing! We need a translator. Maybe the hero who invents things has one?' : 'I do not understand a single word. Maybe one of the others can? (Swap heroes, then talk to her again.)' },
    ]);
  }
  Chip.sfx('translate');
  sc.dialog.say([
    h.heroId === 'electro' ? { who: 'electro', text: 'Good thing I built a translator into my wrist computer. Switching it on... now!' } : { who: h.heroId, text: 'The translator gadget! Switching it on... now!' },
    { who: 'ooma', text: 'Zah! ...Can you understand me now? Good! You dress very strangely.' },
    { who: 'ooma', text: 'I am Ooma, leader of the oldest team of heroes there is: the Ancient League of Niceness.' },
    { who: 'polly', text: 'The League of... Niceness?' },
    { who: 'ooma', text: 'We are VERY nice. Unless you are a raptor.' },
    { who: 'inferno', text: 'We are Team Justice. We came from the future in a time machine.' },
    { who: 'ooma', text: 'I did not understand any of that. Come to our cave and meet the others!' },
  ], () => { G.t.metOoma = true; saveGame(); sc.goto('cave'); });
}
function meetOoma(sc) {
  if (sc.ooma) return;
  const h = sc.heroes.reduce((a, c) => (c.x > a.x ? c : a)), y = 16 * TS; // whoever is in front
  sc.cut([
    sc.sDo(() => { sc.ooma = sc.actor('ooma', h.x + 190, y, { flip: true }); }),
    sc.sWalk(() => sc.ooma, 247 * TS + 8),
    sc.sSay([
      { who: 'ooma', name: '???', text: OLD_WORDS[0] },
      { who: 'inferno', text: 'Uh... hello?' },
      { who: 'water', text: 'She looks friendly. But what language is THAT?' },
    ]),
  ], () => sc.say2('SHE SPEAKS A VERY OLD LANGUAGE!\nFIND A HERO OR A GADGET THAT TRANSLATES,\nTHEN TALK TO HER', 7));
}

const PTERO_Y = 10 * TS + 6; // under the row of faces at the top of the screen, so everybody can see what Icy is pointing at
export function past() {
  const b = new LevelBuilder(262, 22), g = 16;
  b.ground(0, 262, g, 'moss');
  const trunk = (x) => b.ent('deco', x, g, { tex: 'gianttrunk', depth: 1 });
  const plants = (...list) => list.forEach(([x, tex]) => b.ent('deco', x, g, { tex, depth: 2 }));

  // --- the landing place
  trunk(2); trunk(22);
  b.ent('deco', 7, g, { tex: 'tm' }).spawn('start', 11, g).gemRow(13, g - 1, 3);
  b.ent('sign', 18, g, { text: 'THE PAST: 66 MILLION YEARS AGO. The big plant-eaters are peaceful. The meat-eaters are NOT. Watch out for raptors!' });
  plants([15, 'treefern'], [25, 'cycad']);

  // --- the Triceratops meadow
  b.ent('trigger', 28, 0, { fn: ask('horns') });
  b.ent('trike', 34, g).ent('trike', 47, g).ent('trike', 57, g);
  b.plat(38, g - 3, 4).gemRow(38, g - 4, 4).plat(44, g - 6, 3, T.LEAF).gemRow(44, g - 7, 3).plat(50, g - 3, 4).gemRow(50, g - 4, 4, 1);
  plants([31, 'cycad'], [42, 'treefern'], [53, 'mossrock'], [59, 'cycad']);
  trunk(62);

  // --- raptor nests
  b.ent('deco', 68, g, { tex: 'nest', depth: 4 }).ent('raptor', 71, g);
  b.pit(74, 77, g).gemRow(73, g - 3, 5, 2);
  b.ent('raptor', 81, g).plat(82, g - 3, 3).gemRow(82, g - 4, 3);
  b.pit(87, 90, g).gemRow(86, g - 3, 5, 2);
  b.block(92, g - 2, 3, 'moss', 2).gemRow(92, g - 3, 3).ent('raptor', 97, g).ent('deco', 99, g, { tex: 'nest', depth: 4 });
  b.plat(100, g - 4, 3, T.LEAF).ent('heart', 101, g - 5);
  plants([79, 'treefern'], [95, 'cycad']);
  b.ent('flag', 105, g);

  // --- the swamp
  b.ent('trigger', 107, 0, { fn: ask('flyer', (sc) => { sc.ptero.x = sc.heroes[0].x + 96; sc.ptero.y = PTERO_Y; Chip.sfx('chirp'); }) });
  b.pool(109, 113, g, T.WATER).gemRow(108, g - 3, 6, 2);
  b.ent('anky', 118, g);
  b.pool(122, 127, g, T.WATER).set(124, g, T.MOSS_T).gemRow(122, g - 2, 5, 1);
  b.ent('raptor', 131, g);
  b.pool(134, 138, g, T.WATER).gemRow(133, g - 3, 6, 2);
  b.ent('anky', 142, g);
  plants([115, 'mossrock'], [120, 'treefern'], [129, 'cycad'], [140, 'mossrock'], [145, 'treefern']);
  trunk(148);

  // --- up into the giant trees
  b.ent('trigger', 150, 0, { fn: ask('longneck') });
  b.ent('deco', 160, g, { tex: 'bronto', anim: 'bronto_chew', depth: 0 });
  b.plat(152, g - 3, 3).plat(156, g - 6, 3, T.LEAF).gemRow(156, g - 7, 3).plat(161, g - 9, 4, T.LEAF).gemRow(161, g - 10, 4).ent('heart', 165, g - 10);
  b.plat(168, g - 9, 3, T.LEAF).gemRow(168, g - 10, 3).plat(173, g - 6, 3, T.LEAF).gemRow(173, g - 7, 3).plat(177, g - 3, 3);
  b.ent('raptor', 166, g).ent('raptor', 174, g);
  trunk(170); trunk(182);
  plants([154, 'cycad'], [179, 'treefern']);
  b.ent('flag', 186, g);

  // --- the raptor pack, and a sound in the distance
  b.ent('raptor', 193, g).ent('deco', 196, g, { tex: 'nest', depth: 4 }).ent('raptor', 200, g);
  b.pit(203, 206, g).gemRow(202, g - 3, 5, 2);
  b.ent('trigger', 208, 0, { fn: ask('hiss', (sc) => { Chip.sfx('hiss'); sc.cameras.main.shake(500, 0.006); }) });
  b.ent('raptor', 210, g).block(213, g - 2, 4, 'moss', 2).ent('raptor', 215, g - 2).gemRow(213, g - 3, 4);
  b.pit(219, 222, g).gemRow(218, g - 3, 5, 2);
  b.ent('raptor', 226, g).ent('deco', 229, g, { tex: 'nest', depth: 4 });
  plants([191, 'cycad'], [208, 'treefern'], [224, 'mossrock'], [232, 'cycad']);
  trunk(234);

  // --- somebody is watching
  b.ent('trigger', 238, 0, { fn: meetOoma });
  b.ent('door', 247, g, { hidden: true, prompt: 'TALK', fn: talkOoma });
  b.ent('deco', 253, g, { tex: 'cavemouth', depth: 2 });
  plants([241, 'treefern'], [250, 'mossrock']);
  b.rect(258, 0, 4, g, T.BARK);

  b.zone(0, 262, { bg: 'dino', music: 'dino', title: 'THE PAST', sub: 'STAGE 2: 66 MILLION YEARS AGO' });
  return { ...b.done(), stage: 'past',
    init(sc) { // a pterosaur gliding over the swamp
      sc.ptero = sc.add.sprite(96 * TS, PTERO_Y, 'ptero', 0).setDepth(2).play('ptero_fly');
    },
    tick(sc, dt) {
      const p = sc.ptero;
      p.x += 30 * dt; p.y = PTERO_Y + Math.sin(sc.t * 1.3) * 6;
      if (p.x > 152 * TS) p.x = 96 * TS;
      // Electro only explains the feathers once a raptor is actually running at them
      if (!G.flags.ask_feathers) {
        if (sc.enemies.getChildren().some((e) => e.kind === 'raptor' && !e.dead && !(e.stun > 0) && sc.heroes.some((h) => Math.abs(e.x - h.x) < 96 && Math.abs(e.y - h.y) < 28))) ask('feathers', () => Chip.sfx('chirp'))(sc);
      }
    },
    onItem(sc, h, it) { // the translator gadget works when she is close enough to hear
      if (it !== 'translator' || !sc.ooma || Math.abs(h.x - sc.ooma.x) > 90) return false;
      talkOoma(sc, h); return true;
    },
    onStart(sc) {
      if (G.t.pastIntro) return;
      G.t.pastIntro = true;
      sc.dialog.say([
        { who: 'polly', text: 'DINOSAURS! We are really here!' },
        { who: 'electro', text: 'Sixty-six million years in the past. Stay together, and try not to step on anything. Especially butterflies.' },
        { who: 'inferno', text: "Let's explore!" },
      ]);
    } };
}

// ================================================================ THE CAVE OF THE ANCIENT LEAGUE
export function cave() {
  const b = new LevelBuilder(84, 16), g = 12, joined = !!G.t.league;
  b.rect(0, 0, 84, 16, T.MOSS); // a den dug into the earth
  carve(b, 1, 82, 3, g - 1);
  b.spawn('start', 5, g);
  b.ent('deco', 2, g, { tex: 'cavemouth', depth: 2 });
  [10, 22, 40, 56, 74].forEach((x) => b.ent('deco', x, g - 3, { tex: 'torch', anim: 'torch_burn', depth: 2 }));
  b.ent('deco', 15, g - 2, { tex: 'cavepaint', depth: 2 }).ent('deco', 47, g - 2, { tex: 'cavepaint', depth: 2, flip: true });
  b.ent('deco', 28, g, { tex: 'campfire', anim: 'campfire_burn', depth: 4 }).ent('deco', 32, g, { tex: 'furbed' }).ent('deco', 36, g, { tex: 'furbed' });
  b.ent('deco', 43, g, { tex: 'stonetable' }).ent('deco', 50, g, { tex: 'drumset' }).ent('deco', 53, g, { tex: 'kinnor' });
  b.ent('sign', 46, g, { text: 'THE GREAT TOOTH: a painting of a T. rex as big as the whole wall. Somebody drew a tiny scared hero next to it.' });
  // the practice corner, behind a low wall so the raptors stay in
  b.ent('sign', 61, g - 1, { text: trickSign() });
  b.ent('sign', 58, g, { text: `PRACTICE! KINNO: music sends a creature to sleep. OOMA: her call makes it a friend for a while. AMBER: sticky sap traps it. MAGMARA: magma flies in an arc and hits twice as hard.` });
  b.rect(61, g - 1, 1, 1, T.MOSS).rect(76, g - 1, 1, 1, T.MOSS);
  b.ent('raptor', 66, g).ent('raptor', 71, g).gemRow(64, g - 1, 3).gemRow(72, g - 1, 3);
  b.ent('deco', 80, g, { tex: 'cavemouth', depth: 2, flip: true });
  b.ent('door', 80, g, { hidden: true, prompt: 'TO THE VALLEY', fn: (sc) => (G.t.league ? sc.goto('rex') : 0) });
  b.zone(0, 84, { bg: 'cavein', music: 'cave', title: 'THE CAVE', sub: 'HOME OF THE ANCIENT LEAGUE OF NICENESS' });
  return { ...b.done(), stage: 'cave',
    onStart(sc) {
      if (joined) return;
      const h = sc.heroes[0], y = g * TS;
      const oo = sc.actor('ooma', h.x + 30, y), mg = sc.actor('magmara', 26 * TS, y), am = sc.actor('amber', 44 * TS, y, { flip: true }), kn = sc.actor('kinno', 51 * TS, y, { flip: true });
      const tool = G.inv.item || G.inv.shield;
      sc.cut([
        sc.sAll(sc.sWalk(oo, 31 * TS), sc.sWalk(h, 23 * TS)),
        sc.sDo(() => oo.setFlipX(true)),
        sc.sAll(sc.sWalk(am, 36 * TS), sc.sWalk(kn, 40 * TS)),
        sc.sSay([
          { who: 'ooma', text: 'Welcome to our cave! Team Justice, meet the Ancient League of Niceness.' },
          { who: 'magmara', text: 'I am Magmara. I throw magma. It is like lava, but it is still under the ground, so it is extra grumpy.' },
          { who: 'inferno', text: 'Fire and magma! We are practically cousins.' },
          { who: 'kinno', text: 'I am Kinno. I play the kinnor. It is a little harp. My songs send angry creatures to sleep.' },
          { who: 'amber', text: 'I am Amber. I throw sticky tree sap. When it sets hard it turns into amber. Like me!' },
          { who: 'ooma', text: 'And I talk to dinosaurs. Sometimes they even listen.' },
          tool ? { who: 'inferno', text: 'Look what we brought from the future. This is a ' + ITEMS[tool].name.toLowerCase() + '!' } : { who: 'inferno', text: 'We have gadgets and shields in the future. ...I just forgot to buy one.' },
          { who: 'ooma', text: 'Amazing! And this is our best tool. It is a rock. You hit things with it.' },
          { who: 'boulder', text: 'It is a very good rock.' },
          { who: 'electro', text: 'I think we have a LOT to teach each other.' },
          { who: 'water', text: 'What is that giant painting on the wall?' },
          { who: 'ooma', text: 'The Great Tooth. The biggest T. rex there has ever been. Every night it stomps through our valley, and nobody gets any sleep.' },
          { who: 'kinno', text: 'My music makes it sleepy. But the four of us cannot stop it alone.' },
          { who: 'inferno', text: 'Then we do it together. Team Justice AND the League of Niceness!' },
          { who: 'ooma', text: 'First, the secret tricks of the League. We have never shown them to anybody.' },
          { who: 'amber', text: 'Trick one: everybody blasts at the very same time. It makes one GIANT wave. Three of those will stop any boss.' },
          { who: 'magmara', text: 'Trick two: point your power at the ground and blast. You fly! For three seconds. Then you fall.' },
          { who: 'kinno', text: 'Trick three: stop, take a breath, and choose who goes next. Nobody can rush you while you choose.' },
          { who: 'boulder', text: 'I like trick three.' },
        ]),
      ], () => {
        G.t.league = true; G.t.tricks = true; [oo, mg, am, kn].forEach((a) => a.destroy());
        sc.joinAncient();
        sc.heroes.forEach((q) => sc.burst(q.x, q.y - 14, { tex: 'sparkle', tints: [0xffd23f, 0xffffff, 0xff7ab8], n: 16, speed: 110, life: 600, grav: 0 }));
        sc.showTricks(() => sc.say2('THE ANCIENT LEAGUE JOINED THE TEAM!\n' + (Touch.enabled ? 'TAP A FACE AT THE TOP TO PLAY AS THEM' : G.players === 2 ? `HOLD ${KEYS2[0].swap} (P1) OR ${KEYS2[1].swap} (P2) FOR THE HERO MENU.` : 'KEYS 1 TO 4 PICK THEM. HOLD C FOR THE HERO MENU.'), 6));
      });
    } };
}

// ================================================================ THE GIANT T. REX
// It is far too big to fit in a creature's shoes, so it is built here: a body that leans and a head that
// bites. Awake, its hide is too thick for any power. Music, a dino call or sticky amber on the HEAD (easiest
// just after it bites the ground) puts it out of action for a while, and then every other power hurts it.
const REX_HP = 14;
const LULL = { music: "KINNO'S MUSIC SENT IT TO SLEEP! HIT IT!", charm: "OOMA'S CALL CALMED IT DOWN! HIT IT!", amber: 'AMBER GLUED ITS JAWS SHUT! HIT IT!' };
const REX_SIZE = 0.86; // a bit smaller than it was first drawn
const JAW = { x: -68 * REX_SIZE, y: 14 * REX_SIZE }; // the middle of the mouth, measured from where the head joins the neck (it faces left)
const POSE = { idle: [0, 0, 0], rear: [0.05, -0.28, -4], up: [0.1, 0.3, 0], bite: [-0.3, -0.8, 21] }; // lean of the body, nod of the head, stretch of the neck
const lerp = (a, b, k) => a + (b - a) * k;

function makeRex(sc, home, floor) {
  const body = sc.add.sprite(home, floor, 'trex_body', 0).setOrigin(0.5, 1).setFlipX(true).setDepth(4.5).setScale(REX_SIZE).play('trex_breathe'); // just behind the ground, so a foot never shows through it when the body leans
  const head = sc.add.sprite(home, floor, 'trex_head', 0).setFlipX(true).setDepth(14).setScale(REX_SIZE);
  head.setOrigin(1 - TREX.pivot.x / head.width, TREX.pivot.y / head.height);
  const zone = sc.add.zone(home, floor, 58, 40); sc.physics.add.existing(zone); zone.body.allowGravity = false;
  const trunk = sc.add.zone(home, floor, 112, 130); sc.physics.add.existing(trunk); trunk.body.allowGravity = false;
  const zzz = sc.add.image(home, floor, 'zzz').setDepth(30).setVisible(false);
  const R = { body, head, zone, trunk, zzz, home, floor, x: home, lean: 0, nod: 0, reach: 0, jaw: { x: home, y: floor }, neck: { x: -(TREX.neck.x - body.width / 2) * REX_SIZE, y: -(body.height - TREX.neck.y) * REX_SIZE },
    hp: REX_HP, max: REX_HP, aim: 0, state: 'wait', timer: 0, fight: false, tries: 0, angry: false, took: 0, safe: 0, flash: 0, hot: 0, bites: 0, snore: 0, step: 0, t: 0 };
  sc.physics.add.overlap(sc.shots, zone, (a, b) => rexShot(sc, R, a.isShot ? a : b, true));
  sc.physics.add.overlap(sc.shots, trunk, (a, b) => rexShot(sc, R, a.isShot ? a : b, false));
  // how far in front of its feet the jaws land when it bites
  [R.lean, R.nod, R.reach] = POSE.bite; rexPlace(R); R.biteDX = R.x - R.jaw.x;
  R.lean = R.nod = R.reach = 0; rexPlace(R);
  return R;
}
/** Put the body, the head and the places they can be hit where the lean, nod and reach say. */
function rexPlace(R) {
  const c = Math.cos(R.lean), s = Math.sin(R.lean), n = R.neck;
  R.body.setPosition(R.x, R.floor).setRotation(R.lean);
  const hr = R.lean + R.nod, hc = Math.cos(hr), hs = Math.sin(hr);
  const px = R.x + n.x * c - n.y * s - hc * R.reach, py = R.floor + n.x * s + n.y * c - hs * R.reach;
  R.head.setPosition(px, py).setRotation(hr);
  R.jaw.x = px + JAW.x * hc - JAW.y * hs; R.jaw.y = py + JAW.x * hs + JAW.y * hc;
  R.zone.setPosition(R.jaw.x, R.jaw.y); R.zone.body.reset(R.jaw.x - 29, R.jaw.y - 20);
  R.trunk.body.reset(R.x - 43, R.floor - 130);
  R.zzz.setPosition(R.jaw.x + 6, R.jaw.y - 54 + Math.sin(R.t * 3) * 3);
}
function rexAim(R, pose, k) { R.lean = lerp(R.lean, pose[0], k); R.nod = lerp(R.nod, pose[1], k); R.reach = lerp(R.reach, pose[2], k); }
function rexGo(R, state, secs) { R.state = state; R.timer = secs; }
function rexSleep(sc, R, kind) {
  rexGo(R, 'sleep', Math.max(3, 5.5 - R.bites * 0.15)); R.took = 0; R.kind = kind; R.snore = 0.4;
  R.head.setFrame(kind === 'music' ? 2 : 0); R.head.setTint(kind === 'amber' ? 0xffd27a : kind === 'charm' ? 0xffd0e6 : 0xffffff);
  R.zzz.setVisible(kind === 'music');
  sc.say2(LULL[kind], 3); Chip.sfx(kind === 'music' ? 'snore' : kind);
}
function rexWake(sc, R) {
  R.head.clearTint().setFrame(1); R.zzz.setVisible(false); Chip.sfx('hiss'); sc.cameras.main.shake(260, 0.006);
  rexGo(R, 'wake', 0.7);
  if (!R.angry && R.hp <= R.max / 2) { // half way: it calls its little friends, and bites faster from now on
    R.angry = true; sc.say2('THE GIANT T. REX IS ANGRY!', 2.5);
    const h = sc.heroes[0];
    [h.x - 110, h.x - 60].forEach((x) => { const px = Math.max(30, x), en = new Enemy(sc, px, R.floor - 60, 'raptor'); en.isEnemy = true; en.minion = true; sc.enemies.add(en); sc.burst(px, R.floor - 60, { tints: [0xd9752e, 0xffffff], n: 10 }); });
    Chip.sfx('chirp');
  }
}
/** A power hit the head (`onHead`) or bounced off the body. */
function rexShot(sc, R, s, onHead) {
  if (!s.active) return;
  const kind = s.kind, asleep = R.state === 'sleep';
  sc.popShot(s);
  if (!R.fight || R.state === 'down') return;
  if (!onHead) { if (!asleep) Chip.sfx('tink'); return; }
  if (asleep) {
    if (LULL[kind]) return;
    rexHurt(sc, R, kind === 'magma' || kind === 'earth' ? 2 : 1);
  } else if (LULL[kind]) { if (R.state !== 'wake' && R.state !== 'stomp') rexSleep(sc, R, kind); }
  else { Chip.sfx('tink'); sc.hint('ITS HIDE IS TOO THICK! WHEN IT BITES THE GROUND,\nHIT ITS HEAD WITH KINNO, OOMA OR AMBER FIRST!'); }
}
function rexHurt(sc, R, n) {
  if (R.safe > 0 || R.state !== 'sleep') return;
  R.hp -= n; R.took += n; R.safe = 0.25; R.flash = 0.16; R.head.setFrame(3);
  Chip.sfx('bosshit'); sc.cameras.main.shake(140, 0.006); sc.hud.setBoss(R.hp, R.max);
  sc.burst(R.jaw.x, R.jaw.y, { tints: [0xffe14d, 0xff9a1f, 0xffffff], n: 16, speed: 120, life: 450, grav: 80 });
  if (R.hp <= 0) return rexDown(sc, R);
  if (R.took >= 4) rexWake(sc, R);
}
/** The team wave: nothing is too thick for the whole team at once. Three of them finish the fight. */
function rexWave(sc, R, w) {
  if (!R.fight || R.state === 'down' || w.hit || Math.abs(w.x - R.jaw.x) > 44) return;
  w.hit = true;
  R.hp -= Math.ceil(R.max / 3); R.flash = 0.2; R.head.setFrame(3);
  Chip.sfx('bosshit'); sc.cameras.main.shake(280, 0.012); sc.hud.setBoss(R.hp, R.max);
  sc.burst(R.jaw.x, R.jaw.y, { tints: [0xffe14d, 0xff9a1f, 0xffffff], n: 34, speed: 170, life: 600, grav: 80 });
  if (R.hp <= 0) return rexDown(sc, R);
  sc.say2('THE TEAM WAVE KNOCKED IT SILLY! ' + Math.ceil(R.hp / Math.ceil(R.max / 3)) + ' MORE!', 2.5);
  if (R.state === 'sleep') rexWake(sc, R); else { R.zzz.setVisible(false); rexGo(R, 'rise', 0.9); }
}
function rexReset(sc, R) {
  Object.assign(R, { x: R.home, lean: 0, nod: 0, reach: 0, hp: R.max, state: 'wait', fight: false, angry: false, took: 0, bites: 0, safe: 0, hot: 0 });
  R.head.clearTint().setFrame(0); R.zzz.setVisible(false); sc.hud.setBoss(0, 1);
  sc.enemies.getChildren().slice().forEach((e) => { if (e.minion) e.destroy(); });
  if (sc.zone) Chip.play(sc.zone.music);
  rexPlace(R);
}
function rexStart(sc, R) {
  R.tries += 1; Chip.stop(); Chip.sfx('hiss'); sc.cameras.main.shake(400, 0.006); R.head.setFrame(1);
  const lines = R.tries > 1 ? [{ who: 'kinno', text: 'Again! Wait for it to bite the ground, then play it my song. While it snores, everybody else hits it!' }] : [
    { who: 'rex', text: 'HSSSSSSSSSSSSSS!' },
    { who: 'gust', text: 'It is as big as a HOUSE!' },
    { who: 'ooma', text: 'The Great Tooth! While it is awake, its hide is too thick for any power.' },
    { who: 'kinno', text: 'Wait until it bites the ground. Then hit its head with my music. Nobody can stay awake for a good tune.' },
    { who: 'magmara', text: 'And while it snores, everybody else lets it have it!' },
    { who: 'amber', text: 'Or use trick one: the TEAM WAVE. Three of those and even the Great Tooth goes down.' },
  ];
  sc.dialog.say(lines, () => { R.fight = true; R.head.setFrame(0); rexGo(R, 'idle', 1.6); Chip.play('trex'); sc.hud.setBoss(R.hp, R.max, 'THE GIANT T. REX', 0x9aa85a, '#c8e68a'); });
}
function rexDown(sc, R) {
  rexGo(R, 'down', 0); R.fight = false; R.head.clearTint().setFrame(2); R.zzz.setVisible(true);
  Chip.stop(); sc.hud.setBoss(0, 1); sc.orbs.clear(true, true);
  sc.enemies.getChildren().slice().forEach((e) => { if (!e.dead) e.die(); });
  for (let i = 0; i < 5; i++) sc.time.delayedCall(i * 170, () => { Chip.sfx('thud'); sc.cameras.main.shake(160, 0.008); });
  sc.setPaused(true);
  sc.time.delayedCall(1500, () => { Chip.sfx('snore'); sc.dialog.say([
    { who: 'kinno', text: 'It is fast asleep! It will snore until tomorrow, and wake up in a MUCH better mood.' },
    { who: 'ooma', text: 'The valley can sleep at last. Thank you, heroes of the future!' },
    { who: 'amber', text: 'You taught us shields, and gadgets, and working as one team.' },
    { who: 'magmara', text: 'And we taught you rocks.' },
    { who: 'ooma', text: 'We will teach every hero who comes after us. The bad guys will not stand a chance. Not for a million years!' },
    { who: 'electro', text: 'Sixty-six million, actually.' },
    { who: 'inferno', text: 'Time to go home. Goodbye, League of Niceness!' },
  ], () => {
    sc.leaveAncient();
    sc.dialog.showCard('YOU WON! STAGE 2 COMPLETE', [
      'The Great Tooth is snoring, and the Ancient League of Niceness waves goodbye.',
      `You have ${G.gems} gems to spend at home.`,
      'Back to the time machine. Next stop: THE PRESENT!',
    ], () => { Object.assign(G, { hearts: 3, cp: null, flags: {} }); G.t.pastDone = true; G.t.worm = 'past'; saveGame(); sc.goto('wormhole'); });
  }); });
}
function rexTick(sc, R, dt) {
  const h = sc.heroes[R.aim % sc.heroes.length], fast = R.angry; // the one it is after: with two players it takes turns
  R.t += dt;
  if (R.safe > 0) R.safe -= dt;
  if (R.flash > 0) { R.flash -= dt; if (R.flash <= 0 && R.state === 'sleep') R.head.setFrame(R.kind === 'music' ? 2 : 0); }
  // nobody walks through its legs
  for (const q of sc.heroes) if (q.x > R.x - 57) { q.x = R.x - 57; if (q.body.velocity.x > 0) q.body.setVelocityX(0); }
  const walk = (to, speed) => { // heavy steps towards a spot
    const tx = Math.max(R.home - 260, Math.min(R.home, to)), d = tx - R.x;
    if (Math.abs(d) < 2) return;
    R.x += Math.sign(d) * Math.min(Math.abs(d), speed * dt);
    R.step -= dt; if (R.step <= 0) { R.step = 0.55; Chip.sfx('thud'); sc.cameras.main.shake(90, 0.003); }
  };
  const k = Math.min(1, dt * 6);
  switch (R.state) {
    case 'wait': rexAim(R, [Math.sin(R.t * 1.3) * 0.02, Math.sin(R.t * 0.9) * 0.05, 0], k);
      if (sc.heroes.some((q) => q.x > 9 * TS) && !sc.dialog.active && !sc.leaving) rexStart(sc, R);
      break;
    case 'idle': rexAim(R, [Math.sin(R.t * 1.3) * 0.03, Math.sin(R.t * 0.9) * 0.06, 0], k);
      walk(h.x + R.biteDX + 40, fast ? 52 : 36);
      R.timer -= dt;
      if (R.timer <= 0) { if (fast && R.bites % 3 === 2) { rexGo(R, 'stomp', 0.9); R.stomped = false; R.bites += 1; } else { rexGo(R, 'rear', fast ? 0.6 : 0.85); R.head.setFrame(1); Chip.sfx('hiss'); } }
      break;
    case 'rear': rexAim(R, POSE.rear, k); // it looks down at its dinner, mouth open: here it comes
      walk(h.x + R.biteDX, 95);
      R.timer -= dt;
      if (R.timer <= 0) rexGo(R, 'bite', 0.16);
      break;
    case 'bite': rexAim(R, POSE.bite, Math.min(1, dt * 26));
      R.timer -= dt;
      if (R.timer <= 0) { R.head.setFrame(0); Chip.sfx('thud'); sc.cameras.main.shake(200, 0.01); R.hot = 0.2; R.bites += 1; rexGo(R, 'stuck', fast ? 1.0 : 1.5); sc.burst(R.jaw.x, R.floor - 2, { tints: [0x6a8a4a, 0x9a7a4a, 0xffffff], n: 12, speed: 100, life: 400 }); }
      break;
    case 'stuck': rexAim(R, POSE.bite, Math.min(1, dt * 26)); // its teeth are in the ground: the moment to strike
      R.timer -= dt;
      if (R.timer <= 0) { rexGo(R, 'rise', 0.5); R.aim += 1; }
      break;
    case 'rise': rexAim(R, POSE.idle, k);
      R.timer -= dt;
      if (R.timer <= 0) rexGo(R, 'idle', fast ? 0.7 + Math.random() * 0.5 : 1.3 + Math.random() * 0.8);
      break;
    case 'sleep': rexAim(R, POSE.bite, k);
      R.timer -= dt; R.snore -= dt;
      if (R.snore <= 0 && R.kind === 'music') { R.snore = 1.7; Chip.sfx('snore'); }
      if (R.timer <= 0) rexWake(sc, R);
      break;
    case 'wake': rexAim(R, POSE.up, k);
      R.timer -= dt;
      if (R.timer <= 0) { rexGo(R, 'stomp', 0.9); R.stomped = false; }
      break;
    case 'stomp': rexAim(R, [0.06, 0.15, 0], k); // it stamps, and rocks shake loose from the cliffs
      R.timer -= dt;
      if (R.timer <= 0.5 && !R.stomped) {
        R.stomped = true; Chip.sfx('thud'); sc.cameras.main.shake(350, 0.012); R.head.setFrame(0);
        const top = sc.cameras.main.scrollY - 8, n = fast ? 4 : 2;
        for (let i = 0; i < n; i++) { const x = Math.max(24, h.x - 130 + Math.random() * 230); sc.time.delayedCall(i * 220, () => { if (R.fight && !sc.paused) sc.fireOrb(x, top, x, R.floor, 120, 0xb08a5a); }); }
        sc.time.delayedCall(n * 220, () => { if (R.fight && !sc.paused) sc.fireOrb(h.x, top, h.x, R.floor, 120, 0xb08a5a); });
      }
      if (R.timer <= 0) rexGo(R, 'idle', fast ? 0.8 : 1.4);
      break;
    default: rexAim(R, POSE.bite, k); // 'down': snoring
  }
  rexPlace(R);
  // the bite itself
  const biting = (R.state === 'bite' && R.timer < 0.08) || R.hot > 0;
  if (R.hot > 0) R.hot -= dt;
  if (biting && R.fight) for (const q of sc.heroes) if (Math.abs(q.x - R.jaw.x) < 36 && q.y - 12 > R.jaw.y - 30 && q.y - 12 < R.jaw.y + 28) sc.hurt(q, R.jaw.x);
}

export function rex() {
  const b = new LevelBuilder(46, 20), g = 15;
  b.ground(0, 46, g, 'moss');
  b.rect(0, 0, 1, g, T.BARK);
  b.spawn('start', 4, g);
  b.ent('deco', 3, g, { tex: 'gianttrunk', depth: 1 }).ent('deco', 15, g, { tex: 'treefern', depth: 2 }).ent('deco', 25, g, { tex: 'cycad', depth: 2 }).ent('deco', 43, g, { tex: 'gianttrunk', depth: 1 });
  b.plat(5, g - 4, 3, T.LEAF).ent('heart', 6, g - 5).plat(11, g - 4, 3, T.LEAF).ent('heart', 12, g - 5);
  b.zone(0, 46, { bg: 'dino', music: 'cave', title: 'THE VALLEY', sub: 'SOMETHING VERY BIG LIVES HERE' });
  return { ...b.done(), stage: 'rex',
    init(sc) { sc.rex = makeRex(sc, 35 * TS, g * TS); },
    tick(sc, dt) { rexTick(sc, sc.rex, dt); },
    onRespawn(sc) { rexReset(sc, sc.rex); },
    onWave(sc, w) { rexWave(sc, sc.rex, w); },
    onFlash(sc, h) { const R = sc.rex; if (Math.hypot(h.x - R.jaw.x, h.y - 12 - R.jaw.y) < 110 && R.fight) { if (R.state === 'sleep') rexHurt(sc, R, 1); else sc.hint('ITS HIDE IS TOO THICK! WHEN IT BITES THE GROUND,\nHIT ITS HEAD WITH KINNO, OOMA OR AMBER FIRST!'); } },
  };
}
