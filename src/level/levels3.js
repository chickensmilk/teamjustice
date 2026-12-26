// The last part of the finale: five minutes keeping the star cruiser flying, then Planet Darkness,
// the dark tower with an old enemy on every floor, and the teleporter home.
import { LevelBuilder } from './builder.js';
import { T } from '../gfx/tiles.js';
import { G } from '../state.js';
import { Chip } from '../audio/chip.js';
import { Touch } from '../game/touch.js';
import { label, W, H } from '../game/ui.js';

const TS = 16;
const RAINBOW = [0xff4d4d, 0xff9a2e, 0xffe14d, 0x4fd35a, 0x3f8cff, 0xa05cff, 0xffffff];
const carve = (b, x0, x1, y0, y1) => b.rect(x0, y0, x1 - x0, y1 - y0 + 1, 0);
// What each hero's power looks like when it goes into a machine, and what to call a little bit of it.
const POWER_FX = {
  fire: ['fireball', [0xff9a1f, 0xffe14d], 'flame'], water: ['bubble', [0x9fe8ff, 0xffffff], 'drop of water'], bolt: ['boltshot', [0x4fa8ff, 0xffffff], 'spark of lightning'],
  plant: ['seedshot', [0x4fc23a, 0x9af07a], 'seed'], animal: ['sparkle', RAINBOW, 'rainbow'], wind: ['windshot', [0xe8dcff, 0xffffff], 'puff of wind'],
  ice: ['iceshot', [0x9fe8ff, 0xffffff], 'snowflake'], light: ['sparkle', [0xffffff, 0xffe94d], 'ray of light'], earth: ['rockshot', [0xa8672a, 0x9aa0a8], 'pebble'],
};
/** A hero's power flies into a machine at (x, y). */
function powerInto(sc, h, x, y) {
  const [tex, tints] = POWER_FX[h.def.power];
  const s = sc.add.image(h.x + h.facing * 10, h.y - 13, tex).setDepth(30);
  sc.tweens.add({ targets: s, x, y, duration: 180, onComplete: () => s.destroy() });
  sc.burst(x, y, { tints, n: 20, speed: 120, life: 500, grav: 0 });
}

// ================================================================ THE STAR CRUISER (5 minutes)
const FLIGHT = 300; // seconds the ship has to keep flying
const CORE_WARN = 60, CORE_MAX = 90; // the power core warns after a minute and runs out 30 seconds later
const CORE_X = 150, FLOOR = 16;
// The three posts. `home` is where that hero stands, `at` is the machine they look after (tiles).
const STATIONS = [
  { name: 'ENGINE ROOM', short: 'ENGINE', hero: 'boulder', home: 16, at: 8 },
  { name: 'BLASTER ROOM', short: 'BLASTER', hero: 'electro', home: 219, at: 230 },
  { name: 'COCKPIT', short: 'COCKPIT', hero: 'inferno', home: 279, at: 291 },
];
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function shipInit(sc) {
  STATIONS.forEach((s) => { if (!G.heroes.includes(s.hero)) G.heroes.push(s.hero); });
  const fy = FLOOR * TS, h = sc.heroes[0], h1 = sc.heroes[1];
  sc.layer.forEachTile((t) => { t.tint = 0xb4b8c6; }); // this ship is grey steel, not the alien ship's bright green
  const S = sc.ship = { t: 0, core: 0, warned: false, bamT: 0, next: 9, cur: 2, taunt: 16, busy: false, done: false, sec: -1,
    st: STATIONS.map((s, i) => ({ ...s, i, x: s.home * TS + 8, y: fy, cx: s.at * TS + 8, cy: 14 * TS, broken: false, bt: 0, sparkT: 0, con: sc.npcs['console' + i] })) };
  S.st.forEach((s, i) => { s.spr = sc.add.sprite(s.x, s.y, 'hero_' + s.hero, 0).setOrigin(0.5, 1).setDepth(12).play(s.hero + '_idle').setVisible(i !== S.cur); });
  h.setHero(S.st[S.cur].hero); h.place(S.st[S.cur].x, fy);
  if (h1) { h1.setHero('water'); h1.place(h.x, fy); } // a second player is the helper who goes wherever player one goes
  G.active = [h.heroId, 'water'];
  // outside the windows: the black hole and the giant steering it
  S.hole = sc.add.image(W - 74, 70, 'blackhole').setScrollFactor(0).setDepth(-98.7).setAlpha(0.9);
  S.mon = sc.add.sprite(W - 78, 96, 'betamonster', 0).setScrollFactor(0).setDepth(-98.5);
  S.say = label(sc, W - 78, 146, '', { ox: 0.5, color: '#ff8af0', align: 'center', depth: 60 }).setVisible(false); // under the giant, clear of the messages at the top
  // displays: time left, the core, and one box for each post (tap or click a box to jump there)
  sc.hud.setBoss(FLIGHT, FLIGHT, 'THE BETA MONSTER', 0xe62ad9, '#ff8af0');
  S.timeTxt = label(sc, 6, 21, '', { spacing: 3 }); // top left, under the hearts
  S.boxes = S.st.map((s, i) => {
    const x = 70 + i * 80, y = H - 21;
    const r = sc.add.rectangle(x, y, 76, 15, 0x141424, 0.9).setOrigin(0).setStrokeStyle(1, 0x8a93a3).setScrollFactor(0).setDepth(899);
    r.setInteractive({ useHandCursor: true }).on('pointerdown', () => shipPick(sc, i));
    return { r, t: label(sc, x + 38, y + 4, `${i + 1} ${s.short}`, { ox: 0.5, stroke: null }) };
  });
  sc.hud.refresh();
  sc.time.delayedCall(500, () => sc.dialog.say([
    { who: 'beta', text: "You'll never defeat me! My black hole will swallow your whole galaxy!" },
    { who: 'inferno', text: 'Keep the ship flying for five minutes, team! Fix anything that breaks.' },
    { who: 'electro', text: 'And when the POWER CORE goes BAM BAM BAM, run a hero to the middle of the ship!' },
  ]));
}
/** The ship is hit: one heart gone. Out of hearts costs a life; out of lives is Game Over. */
function shipHit(sc, msg) {
  const cam = sc.cameras.main;
  G.hearts -= 1; Chip.sfx('hurt'); cam.shake(260, 0.012); cam.flash(200, 255, 60, 60); sc.say2(msg, 3);
  if (G.hearts <= 0) {
    if (G.lives <= 1) return sc.loseLife();
    G.lives -= 1; G.hearts = 3; Chip.sfx('explode');
  }
  sc.hud.refresh();
}
/** Put the player at one of the posts, as the hero who is there. */
function crewGo(sc, i) {
  const S = sc.ship, b = S.st[i], h = sc.heroes[0], h1 = sc.heroes[1], cam = sc.cameras.main;
  S.cur = i; b.spr.setVisible(false);
  h.setHero(b.hero); h.place(b.x, b.y); h.body.setVelocity(0, 0); G.active[0] = b.hero;
  if (h1) { h1.place(b.x, b.y); h1.body.setVelocity(0, 0); }
  sc.camT.x = b.x; sc.camT.y = b.y - 12; cam.stopFollow(); cam.startFollow(sc.camT, true, 0.16, 0.16, 0, 20);
  Chip.sfx('warp'); sc.burst(b.x, b.y - 12, { tex: 'sparkle', tints: [0x9fe8ff, 0xffffff], n: 10, speed: 80, life: 350, grav: 0 });
  sc.hud.refresh(); sc.updateZone(false);
}
/** 1, 2, 3, SWAP or a tap on a box: become the hero at another post. The hero you leave waits where they stand. */
function shipPick(sc, what) {
  const S = sc.ship;
  if (!S || S.done || S.busy || sc.paused || sc.leaving) return;
  const i = what === 'next' ? (S.cur + 1) % 3 : typeof what === 'number' ? what : S.st.findIndex((s) => s.hero === what);
  if (i < 0 || i > 2 || i === S.cur) return;
  const h = sc.heroes[0], a = S.st[S.cur], p = h.onFloor ? { x: h.x, y: h.y } : h.safe;
  a.x = p.x; a.y = p.y; a.spr.setPosition(a.x, a.y).setFlipX(h.flipX).setVisible(true);
  crewGo(sc, i);
}
/** A hero used their power: next to a broken machine it fixes it, next to the power core it fills it. */
function shipPower(sc, h) {
  const S = sc.ship;
  if (!S || S.done || S.busy) return false;
  const s = S.st.find((q) => q.broken && Math.abs(h.x - q.cx) < 30 && Math.abs(h.y - q.cy) < 44);
  if (s) {
    s.broken = false; s.bt = 0; s.con.setFrame(0); Chip.sfx('powerup'); powerInto(sc, h, s.cx, s.cy - 14);
    sc.say2(`${s.name} FIXED!`, 1.6);
    return true;
  }
  const cx = CORE_X * TS + 8, fy = FLOOR * TS;
  if (Math.abs(h.x - cx) < 34 && Math.abs(h.y - fy) < 40) {
    S.core = 0; S.warned = false; S.busy = true; S.sec = -1;
    sc.npcs.core.play('core_glow'); Chip.sfx('powerup'); powerInto(sc, h, cx, fy - 28);
    sc.say2('POWER CORE FILLED UP!\nBEAMING YOU BACK TO YOUR POST...', 2.5);
    sc.time.delayedCall(900, () => { // nobody stays in the middle of the ship
      S.busy = false;
      if (S.done || sc.leaving) return;
      const st = S.st[S.cur]; st.x = st.home * TS + 8; st.y = fy; crewGo(sc, S.cur);
    });
    return true;
  }
  return false;
}
function shipTick(sc, dt) {
  const S = sc.ship;
  if (!S || S.done || sc.leaving) return;
  S.t += dt; S.core += dt;
  const left = Math.max(0, FLIGHT - S.t), sec = Math.ceil(left);
  if (sec !== S.sec) {
    S.sec = sec;
    S.timeTxt.setText(`TIME ${clock(sec)}\nCORE ${clock(Math.max(0, Math.ceil(CORE_MAX - S.core)))}`).setColor(S.core >= CORE_WARN ? '#ff7a7a' : '#ffffff');
    sc.hud.setBoss(left, FLIGHT);
  }
  // the giant outside
  S.mon.y = 96 + Math.sin(sc.t * 1.3) * 5; S.hole.rotation += dt * 0.3;
  S.taunt -= dt;
  if (S.taunt <= 0) {
    S.taunt = 24; S.mon.setFrame(1); S.say.setText("YOU'LL NEVER\nDEFEAT ME!").setVisible(true); Chip.sfx('growl');
    sc.time.delayedCall(2600, () => { if (!S.done) { S.mon.setFrame(0); S.say.setVisible(false); } });
  }
  // the power core
  if (S.core >= CORE_WARN) {
    if (!S.warned) {
      S.warned = true; S.bamT = 0; sc.npcs.core.anims.stop(); sc.npcs.core.setFrame(2);
      sc.say2('BAM! BAM! BAM! THE POWER CORE IS LOW!\nRUN A HERO TO THE MIDDLE OF THE SHIP!', 5);
    }
    S.bamT -= dt;
    if (S.bamT <= 0) { S.bamT = 2.5; Chip.sfx('bam'); sc.cameras.main.shake(160, 0.004); }
    if (S.core >= CORE_MAX) { S.core = CORE_WARN; S.sec = -1; shipHit(sc, 'THE POWER RAN OUT! THE SHIP IS HIT!\nFILL THE POWER CORE!'); if (sc.leaving) return; }
  }
  // machines break now and then
  S.next -= dt;
  if (S.next <= 0 && left > 12) {
    S.next = 15 + Math.random() * 9;
    const ok = S.st.filter((s) => !s.broken);
    if (ok.length) {
      const s = ok[Math.floor(Math.random() * ok.length)];
      s.broken = true; s.bt = 0; s.con.setFrame(1); Chip.sfx('alarm');
      sc.say2(`THE ${s.name} IS BROKEN!\n${Touch.enabled ? 'TAP' : 'PRESS'} ${s.i + 1}, THEN FIX IT WITH YOUR POWER!`, 4);
    }
  }
  const blink = Math.floor(sc.t * 4) % 2 === 0;
  for (const s of S.st) {
    const box = S.boxes[s.i], here = s.i === S.cur;
    box.r.setFillStyle(s.broken ? (blink ? 0xc0392b : 0x5a1410) : 0x141424, 0.9).setStrokeStyle(here ? 2 : 1, here ? 0xffe14d : 0x8a93a3);
    if (!s.broken) continue;
    s.bt += dt; s.sparkT -= dt;
    if (s.sparkT <= 0) { s.sparkT = 0.5; sc.burst(s.cx, s.cy - 14, { tints: [0xffe14d, 0xff7a1c, 0xffffff], n: 5, speed: 80, life: 300 }); }
    if (s.bt >= 18) { s.bt = 0; shipHit(sc, `THE ${s.name} IS STILL BROKEN!\nTHE SHIP IS HIT!`); if (sc.leaving) return; }
  }
  if (left <= 0) shipWin(sc);
}
function shipWin(sc) {
  const S = sc.ship;
  S.done = true; sc.hud.setBoss(0, 1); S.timeTxt.setVisible(false); S.say.setVisible(false);
  S.boxes.forEach((b) => { b.r.setVisible(false); b.t.setVisible(false); });
  Chip.stop(); S.mon.setFrame(1);
  sc.dialog.say([
    { who: 'beta', text: 'NOOO! Your ship is still flying! My black hole is closing... on ME!' },
    { who: 'everyone', text: 'WE WIN! The Vargas Galaxy is safe!' },
  ], () => {
    sc.setPaused(true); Chip.sfx('bigboom'); sc.cameras.main.shake(900, 0.012);
    sc.tweens.add({ targets: S.mon, x: S.hole.x, y: S.hole.y, scale: 0, angle: 360, duration: 1400, ease: 'Sine.easeIn' });
    sc.time.delayedCall(1700, () => sc.dialog.say([
      { who: 'inferno', text: 'Uh oh. The black hole is pulling our ship in too!' },
      { who: 'water', text: 'HOLD ON, EVERYBODY!' },
    ], () => {
      Chip.sfx('warp'); sc.setPaused(true); sc.cameras.main.shake(1100, 0.02);
      sc.tweens.add({ targets: S.hole, scale: 7, duration: 1100, ease: 'Sine.easeIn' });
      G.flags = {}; G.hearts = 3; G.cp = null;
      sc.time.delayedCall(1000, () => sc.goto('dark'));
    }));
  });
}

export function ship() {
  const b = new LevelBuilder(300, 22), g = FLOOR;
  b.rect(0, 0, 300, 22, T.SHIP);
  carve(b, 2, 298, 9, 15); // one long hallway from the engines to the nose
  [[3, 31], [136, 165], [206, 237], [267, 297]].forEach(([x0, x1]) => carve(b, x0, x1, 5, 15)); // the four big rooms
  STATIONS.forEach((s, i) => { b.rect(s.at - 3, 14, 6, 2, T.SHIP); b.ent('deco', s.at, 14, { tex: 'console', id: 'console' + i, depth: 6 }); });
  b.ent('deco', CORE_X, g, { tex: 'core', id: 'core', anim: 'core_glow', depth: 6 });
  [50, 84, 112, 182, 250].forEach((x) => { b.rect(x, 15, 6, 1, T.SHIP); b.rect(x + 2, 14, 2, 1, T.SHIP); }); // steps to hop over
  [40, 66, 96, 124, 170, 194, 242, 258].forEach((x) => b.gemRow(x, g - 2, 4, 1));
  b.spawn('start', STATIONS[2].home, g);
  const z = (x0, x1, title) => b.zone(x0, x1, { bg: 'tjship', music: 'space', title });
  z(0, 33, 'ENGINE ROOM'); z(33, 134, 'THE LONG HALL'); z(134, 167, 'THE POWER CORE'); z(167, 204, 'THE LONG HALL'); z(204, 239, 'BLASTER ROOM'); z(239, 265, 'THE LONG HALL'); z(265, 300, 'COCKPIT');
  return { ...b.done(), stage: 'ship', noFollow: true, noBar: true, init: shipInit, tick: shipTick, pick: shipPick, onPower: shipPower };
}

// ================================================================ PLANET DARKNESS
export function dark() {
  const b = new LevelBuilder(186, 22), g = 16;
  b.ground(0, 186, g, 'dark');
  b.ent('deco', 6, g, { tex: 'pod' }).spawn('start', 11, g);
  const wave = (list) => list.forEach(([type, x]) => b.ent(type, x, g));
  // every kind of creature from every world, one world after another
  wave([['dog', 26], ['cat', 31], ['dog', 36], ['blob', 42], ['cat', 47]]);
  b.ent('flag', 53, g).ent('heart', 55, g - 2);
  wave([['spark', 59], ['zapfly', 63], ['spark', 67], ['ember', 72], ['snowy', 77], ['zapfly', 81]]);
  b.ent('flag', 86, g).ent('heart', 88, g - 2);
  wave([['bat', 91], ['imp', 95], ['bat', 99], ['imp', 103], ['bot', 107], ['drone', 110], ['alien', 113], ['bot', 117]]);
  b.ent('flag', 122, g).ent('heart', 124, g - 2);
  wave([['ladybug', 127], ['shroom', 131], ['moth', 134], ['crab', 138], ['gull', 142], ['wolf', 146], ['shade', 150], ['wolf', 154]]);
  b.ent('flag', 160, g).ent('heart', 162, g - 2);
  [[29, 4], [64, 4], [97, 4], [132, 4], [148, 3]].forEach(([x, w]) => { b.plat(x, g - 4, w, T.PLANK); b.gemRow(x, g - 6, w); });
  b.ent('sign', 165, g, { text: 'THE DARK TOWER. An old enemy waits on every floor. The way home is at the very top!' });
  b.ent('deco', 174, g, { tex: 'darktower', depth: 3 });
  b.ent('door', 174, g, { hidden: true, prompt: 'ENTER THE TOWER', fn: (sc) => { G.flags.boss = false; G.flags.prize = false; G.hearts = 3; sc.goto('tower1'); } });
  b.zone(0, 186, { bg: 'mischief', music: 'mischief', title: 'PLANET DARKNESS', sub: 'TRAPPED!', weather: 'rain' });
  return { ...b.done(), stage: 'dark', onStart: (sc) => sc.dialog.say([
    { who: 'water', text: 'The galaxy is safe! But... where are we?' },
    { who: 'electro', text: 'The black hole closed behind us. We are trapped on PLANET DARKNESS!' },
    { who: 'polly', text: 'Look out! Every creature we ever met is here, and they are all coming at us!' },
    { who: 'inferno', text: 'See that giant tower? Get past them all and climb to the top. There must be a way home!' },
  ]) };
}

// ================================================================ THE DARK TOWER: one old enemy on every floor
const FLOORS = [
  { kind: 'mischief', float: true, name: 'KING MISCHIEF',
    intro: [{ who: 'mischief', text: 'Team Justice! I have been waiting on this floor just for YOU!' }, { who: 'water', text: 'King Mischief! Remember: water breaks his magic shield.' }],
    again: [{ who: 'mischief', text: 'Back again? Nobody gets past MY floor!' }],
    defeat: [{ who: 'mischief', text: 'Not AGAIN! Fine. Take the elevator star. The next floor will stop you!' }] },
  { kind: 'alien', name: 'CAPTAIN GRFFBL',
    intro: [{ who: 'alienboss', text: 'GRFFBL! You crashed my beautiful saucer. Now I crash YOU!' }, { who: 'electro', text: 'The alien captain! My lightning switches off his force field.' }],
    again: [{ who: 'alienboss', text: 'GRFFBL! You again!' }],
    defeat: [{ who: 'alienboss', text: 'Grffbl... I want to go home too...' }] },
  { kind: 'lala', float: true, name: 'LA LA THE LADYBUG',
    intro: [{ who: 'lala', text: 'Bzzz! This floor is MY nest now!' }, { who: 'plant', text: "La La! Wrap her in my vines first, then everybody get her!" }],
    again: [{ who: 'lala', text: 'Bzzz! Shoo, shoo!' }],
    defeat: [{ who: 'lala', text: 'Bzzz... I never liked this tower anyway!' }] },
  { kind: 'wolf', name: 'THE SHADOW WOLF',
    intro: [{ who: 'shadowwolf', text: 'AWOOOO! The top floor is close, little heroes. But first: ME!' }, { who: 'shine', text: 'The Shadow Wolf! Let my light break its armor.' }],
    again: [{ who: 'shadowwolf', text: 'AWOOO! Still here!' }],
    defeat: [{ who: 'shadowwolf', text: 'Awoo... so bright... the top of the tower is yours.' }] },
];
export function tower(n) {
  return () => {
    const F = FLOORS[n], b = new LevelBuilder(40, 14), g = 11;
    b.rect(0, 0, 40, 2, T.DARK).rect(0, 0, 1, 14, T.DARK).rect(39, 0, 1, 14, T.DARK).ground(0, 40, g, 'dark');
    b.spawn('start', 3, g).ent('heart', 5, g - 2);
    b.plat(13, g - 3, 4, T.PLANK).plat(27, g - 3, 4, T.PLANK);
    b.ent('boss', 26, F.float ? g - 3 : g, { kind: F.kind, arena: [6, 38, g], intro: F.intro, again: F.again, defeat: F.defeat,
      // beating the floor's enemy leaves a star that works the elevator
      prize: (sc, cx, floor) => sc.dropItem(cx, floor - 22, 'towerstar', 'towerstar_glow', (s) => {
        G.flags.boss = false; G.flags.prize = false; G.hearts = 3; s.hud.refresh(); Chip.sfx('door');
        s.goto(n < FLOORS.length - 1 ? 'tower' + (n + 2) : 'towertop');
      }) });
    b.zone(0, 40, { bg: 'mischief', music: 'mischief', title: `TOWER FLOOR ${n + 1}`, sub: F.name });
    return { ...b.done(), stage: 'dark' };
  };
}

// ================================================================ THE TOP OF THE TOWER: the teleporter
function boxPower(sc, h) {
  const box = sc.npcs.box, portal = sc.npcs.portal;
  if (!box || box.full || Math.abs(h.x - box.x) > 34 || Math.abs(h.y - box.y) > 40) return false;
  box.full = true; box.setFrame(1);
  const [tex, tints, word] = POWER_FX[h.def.power];
  Chip.sfx('powerup'); sc.burst(box.x, box.y - 10, { tints, n: 24, speed: 130, life: 600, grav: 0 });
  const el = sc.add.image(box.x, box.y - 9, tex).setDepth(7).setScale(0.7); // a little bit of that power, glowing inside the box
  sc.tweens.add({ targets: el, scale: 0.9, duration: 300, yoyo: true, repeat: -1 });
  if (portal) portal.play('portal_spin');
  Chip.sfx('warp');
  sc.dialog.say([
    { who: h.heroId, text: `There! One little ${word} in the box. And I still have all my powers!` },
    { who: 'electro', text: 'The teleporter is working! Everybody in!' },
    { who: 'everyone', text: 'TAKE US HOME!' },
  ], () => {
    sc.setPaused(true); Chip.sfx('warp'); sc.cameras.main.flash(700);
    [...sc.heroes, ...sc.followers.map((f) => f.spr)].forEach((o, i) => sc.time.delayedCall(i * 70, () => {
      sc.burst(o.x, o.y - 12, { tex: 'sparkle', tints: RAINBOW, n: 10, speed: 90, life: 400, grav: 0 }); o.setAlpha(0);
    }));
    sc.time.delayedCall(1100, () => sc.goto('ending'));
  });
  return true;
}
export function towertop() {
  const b = new LevelBuilder(30, 14), g = 11;
  b.rect(0, 0, 30, 2, T.DARK).rect(0, 0, 1, 14, T.DARK).rect(29, 0, 1, 14, T.DARK).ground(0, 30, g, 'dark');
  b.spawn('start', 3, g);
  b.ent('sign', 8, g, { text: 'THE TELEPORTER. Stand next to the little POWER BOX and use your power to fill it up!' });
  b.ent('deco', 13, g, { tex: 'powerbox', id: 'box', depth: 6 });
  b.ent('deco', 20, g, { tex: 'portal', frame: 0, id: 'portal', depth: 4 });
  b.zone(0, 30, { bg: 'mischief', music: 'hub', title: 'THE TOP OF THE TOWER', sub: 'THE TELEPORTER' });
  return { ...b.done(), stage: 'dark', onPower: boxPower, onStart: (sc) => sc.dialog.say([
    { who: 'plant', text: 'A teleporter! It could send us all the way home.' },
    { who: 'electro', text: 'But it has no power. See that little box? It needs one of our powers inside it.' },
    { who: 'inferno', text: 'Easy! Any hero can do it. Stand by the box and use your power.' },
  ]) };
}
