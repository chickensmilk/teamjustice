// The play scene of Traveling Through Time. Everything the first game can do, plus:
// a pocket for three things (a gadget, a shield and the hero's own power), snacks, shops and menus,
// and helpers for story moments where the heroes walk and talk by themselves.
import Phaser from 'phaser';
import { Play, SHOTS } from '../scenes/Play.js';
import { G, saveGame } from '../state.js';
import { Chip } from '../audio/chip.js';
import { label, W, H } from '../game/ui.js';
import { Touch } from '../game/touch.js';
import { HD } from '../gfx/px.js';
import { WRAPS, KINDS } from '../game/Enemy.js';
import { CAST } from '../game/Dialog.js';
import { ANCIENT } from './heroes2.js';

export const NINE = ['inferno', 'water', 'electro', 'plant', 'polly', 'gust', 'icy', 'shine', 'boulder'];
// which little picture stands for each power and each thing you can carry
export const ICON = { fire: 0, water: 1, bolt: 2, plant: 3, animal: 4, wind: 5, ice: 6, light: 7, earth: 8, music: 9, magma: 10, amber: 11, charm: 12, lock: 19 };
export const ITEMS = {
  blaster: { name: 'STAR BLASTER', slot: 'item', price: 15, icon: 13, about: 'SHOOTS STARS. ANY HERO CAN USE IT.' },
  translator: { name: 'TRANSLATOR', slot: 'item', price: 10, icon: 14, about: 'UNDERSTANDS ANY LANGUAGE.' },
  wood: { name: 'WOODEN SHIELD', slot: 'shield', price: 8, icon: 15, about: 'BLOCKS 2 HITS, THEN BREAKS.', hp: 2 },
  energy: { name: 'ENERGY SHIELD', slot: 'shield', price: 20, icon: 16, about: 'BLOCKS 1 HIT, THEN RECHARGES.', hp: 1 },
  apple: { name: 'APPLE', slot: 'snack', price: 3, icon: 17, about: 'OUT OF HEARTS? EAT IT: 2 HEARTS BACK.' },
  pizza: { name: 'PIZZA', slot: 'snack', price: 6, icon: 18, about: 'OUT OF HEARTS? EAT IT: ALL HEARTS BACK.' },
};
const MAX_SNACKS = 3, RECHARGE = 10;

// the new powers and the blaster
Object.assign(SHOTS, {
  music: { tex: 'noteshot', anim: 'noteshot_fly', v: 150, life: 1, sfx: 'kinnor', pop: [0xffe9a8, 0x9ae6d4] },
  magma: { tex: 'magmashot', anim: 'magmashot_fly', v: 150, vy: -210, grav: 620, life: 1.8, sfx: 'magma', pop: [0xff5a1c, 0xffe14d] },
  amber: { tex: 'ambershot', v: 185, life: 0.8, sfx: 'amber', pop: [0xffb81c, 0xfff3c0] },
  charm: { tex: 'charmshot', anim: 'charmshot_fly', v: 170, life: 0.9, sfx: 'charm', pop: [0xff7ab8, 0xffffff] },
  star: { tex: 'starshot', anim: 'starshot_fly', v: 260, life: 0.6, sfx: 'blaster', pop: [0xffe14d, 0xffffff] },
});
Object.assign(WRAPS, {
  amber: { tex: 'amberblock', dead: 0.8, live: 4, floaty: false, sfx: 'amber', tint: 0xffc04a },
  music: { tex: 'zzz', live: 5, floaty: false, sfx: 'snore', gentle: true }, // fast asleep, and not hurt at all
});
// the animals of the past. Only the meat-eaters are trouble; the plant-eaters are `gentle` and ignore everybody.
Object.assign(KINDS, {
  raptor: { tex: 'raptor', anim: 'raptor_walk', w: 20, h: 14, ox: 8, oy: 10, speed: 40, hp: 2, ai: 'charge', rush: 108 },
  trike: { tex: 'trike', anim: 'trike_walk', w: 56, h: 30, ox: 12, oy: 18, speed: 14, hp: 99, ai: 'roll', gentle: true },
  anky: { tex: 'anky', anim: 'anky_walk', w: 56, h: 20, ox: 10, oy: 14, speed: 9, hp: 99, ai: 'roll', gentle: true },
});
Object.assign(CAST, {
  shop: { name: 'SHOPKEEPER', color: '#ffe98a', tex: 'villager', scale: 1, frame: 1 },
  cook: { name: 'COOK', color: '#ffe98a', tex: 'villager', scale: 1, frame: 2 },
  rex: { name: 'THE GIANT T. REX', color: '#c8e68a', tex: 'trex_head', scale: 0.36, frame: 1 },
  imp: { name: 'A VERY BORED BAD GUY', color: '#ff9a9a', tex: 'imp', scale: 1 },
  note: { name: '', color: '#ffffff', tex: 'icons', scale: 2, frame: 19 },
});

export const freshInv = () => ({ item: null, shield: null, shieldHp: 0, snacks: [] });

export class TimePlay extends Play {
  create() {
    if (!G.inv) G.inv = freshInv();
    if (!G.t) G.t = {};
    this.menuUI = null; this.inCut = false; this.shieldT = 0; this.wanderers = []; this.lastTap = null;
    super.create();
    this.mk = this.input.keyboard.addKeys('UP,DOWN,W,S,SPACE,ENTER,X,Z,F');
    this.input.on('pointerdown', (p) => { this.lastTap = { x: p.x / HD.s, y: p.y / HD.s }; });
    this.buildInv();
    // with a team this big, the row of faces fills the top: a boss's name and health go at the bottom instead
    this.hud.bossName.setY(H - 30); this.hud.bossBack.setY(H - 14); this.hud.bossBar.setY(H - 14);
    const refresh = this.hud.refresh.bind(this.hud);
    this.hud.refresh = () => { refresh(); this.paintInv(); };
    this.paintInv();
    this.events.once('shutdown', () => Touch.setItem(null));
  }

  // ------------------------------------------------------------ the pocket: gadget, shield, power (and snacks)
  buildInv() {
    const gx = W - (Touch.enabled ? 40 : 0), x0 = gx - 118, fix = (o) => o.setScrollFactor(0).setDepth(900);
    this.inv = {
      slots: [0, 1, 2].map((i) => fix(this.add.image(x0 + i * 20, 2, 'slot', 0).setOrigin(0))),
      icons: [0, 1, 2].map((i) => fix(this.add.image(x0 + i * 20 + 3, 5, 'icons', 19).setOrigin(0))),
      snacks: [0, 1, 2].map((i) => fix(this.add.image(x0 + 2 + i * 10, 22, 'icons', 17).setOrigin(0).setScale(0.75))),
    };
  }
  paintInv() {
    if (!this.inv) return;
    const inv = G.inv, h = this.heroes[0], ic = this.inv.icons;
    ic[0].setVisible(!!inv.item); if (inv.item) ic[0].setFrame(ITEMS[inv.item].icon); // an empty pocket is just an empty box
    ic[1].setVisible(!!inv.shield); if (inv.shield) ic[1].setFrame(ITEMS[inv.shield].icon).setAlpha(inv.shieldHp > 0 ? 1 : 0.35);
    ic[2].setFrame(ICON[h.def.power] ?? 0);
    this.inv.slots[1].setFrame(inv.shield && inv.shieldHp > 0 ? 1 : 0);
    this.inv.snacks.forEach((s, i) => s.setVisible(i < inv.snacks.length).setFrame(ITEMS[inv.snacks[i] || 'apple'].icon));
    Touch.setItem(inv.item === 'blaster' ? 'STAR' : inv.item === 'translator' ? 'TALK' : null);
  }
  /** Take something home from a shop. Returns a short message for the shop to show. */
  buy(id) {
    const it = ITEMS[id], inv = G.inv;
    if (it.slot === 'snack' && inv.snacks.length >= MAX_SNACKS) { Chip.sfx('nope'); return 'YOUR LUNCH BOX IS FULL!'; }
    if (it.slot === 'item' && inv.item === id) { Chip.sfx('nope'); return 'YOU ALREADY HAVE ONE!'; }
    if (it.slot === 'shield' && inv.shield === id && inv.shieldHp >= it.hp) { Chip.sfx('nope'); return 'YOUR SHIELD IS LIKE NEW ALREADY!'; }
    if (G.gems < it.price) { Chip.sfx('nope'); return 'NOT ENOUGH GEMS!'; }
    G.gems -= it.price; Chip.sfx('buy');
    if (it.slot === 'snack') inv.snacks.push(id);
    else if (it.slot === 'item') inv.item = id;
    else { inv.shield = id; inv.shieldHp = it.hp; }
    this.hud.refresh(); saveGame();
    return 'YOU GOT THE ' + it.name + '!';
  }
  /** A shop: a list of things with prices. */
  openShop(title, ids, sel = 0, note = '') {
    const rows = ids.map((id, i) => ({ icon: ITEMS[id].icon, text: ITEMS[id].name, right: ITEMS[id].price + ' GEMS', about: ITEMS[id].about, go: () => this.openShop(title, ids, i, this.buy(id)) }));
    rows.push({ text: 'LEAVE', about: '', go: () => this.closeMenu() });
    this.openMenu(title + '   YOU HAVE ' + G.gems + ' GEMS', rows, sel, note);
  }
  /** The gadget button. */
  useItem(h) {
    if (this.paused || this.leaving) return;
    const it = G.inv.item;
    if (!it) return this.hint('YOUR GADGET POCKET IS EMPTY.\nTHE VILLAGE SHOP SELLS GADGETS!');
    if (this.L.onItem && this.L.onItem(this, h, it)) return;
    if (it === 'blaster') { if ((h.itemCool || 0) > this.t) return; h.itemCool = this.t + 0.35; h.cast = 0.18; this.shoot(h, 'star'); }
    else if (it === 'translator') { Chip.sfx('translate'); this.say2('THE TRANSLATOR LISTENS...\nNOBODY HERE NEEDS TRANSLATING.', 2.4); }
  }
  hurt(h, fromX) {
    if (h.invuln > 0 || this.paused || this.leaving) return;
    const inv = G.inv;
    if (inv.shield && inv.shieldHp > 0) { // the shield takes the hit
      inv.shieldHp -= 1; Chip.sfx('shield'); h.invuln = 1.2;
      const ring = this.add.circle(h.x, h.y - 12, 10, inv.shield === 'energy' ? 0x7fd4ff : 0xd29a55, 0.6).setDepth(39);
      this.tweens.add({ targets: ring, radius: 26, alpha: 0, duration: 300, onComplete: () => ring.destroy() });
      if (inv.shieldHp <= 0) { if (inv.shield === 'wood') { inv.shield = null; this.say2('YOUR WOODEN SHIELD BROKE!', 2); } else { this.shieldT = RECHARGE; this.say2('SHIELD RECHARGING...', 1.6); } }
      this.paintInv();
      return;
    }
    super.hurt(h, fromX);
  }
  loseLife() {
    const inv = G.inv;
    if (inv.snacks.length && !this.leaving) { // out of hearts, but there is a snack in the lunch box
      const s = inv.snacks.shift();
      G.hearts = s === 'pizza' ? 3 : 2; Chip.sfx('munch');
      this.say2('YOU ATE THE ' + ITEMS[s].name + '! ' + G.hearts + ' HEARTS BACK!', 2.6);
      this.heroes.forEach((h) => { h.invuln = 2; if (this.inHazard(h, false)) h.place(h.safe.x, h.safe.y); });
      this.hud.refresh();
      return;
    }
    super.loseLife();
    if (G.lives > 0 && this.L.onRespawn) this.time.delayedCall(820, () => this.L.onRespawn(this)); // a big fight starts again
  }
  flash(h) { super.flash(h); if (this.L.onFlash) this.L.onFlash(this, h); }

  // ------------------------------------------------------------ menus (shops, the elevator)
  /** rows: [{ text, right, icon, about, go }] */
  openMenu(title, rows, sel = 0, note = '') {
    if (this.menuUI) this.menuUI.items.forEach((o) => o.destroy());
    this.setPaused(true);
    const items = [], hgt = 50 + rows.length * 16, y0 = Math.max(6, Math.round((H - hgt) / 2)), x0 = 40, w = W - 80;
    const g = this.add.graphics().setScrollFactor(0).setDepth(960);
    g.fillStyle(0x0b1030, 0.96).fillRect(x0, y0, w, hgt); g.lineStyle(2, 0xffd23f, 1).strokeRect(x0 + 1, y0 + 1, w - 2, hgt - 2);
    items.push(g, label(this, W / 2, y0 + 8, title, { ox: 0.5, color: '#ffe14d', depth: 961 }));
    rows.forEach((r, i) => {
      r.y = y0 + 26 + i * 16;
      if (r.icon !== undefined) items.push(this.add.image(x0 + 10, r.y - 2, 'icons', r.icon).setOrigin(0).setScrollFactor(0).setDepth(961));
      r.label = label(this, x0 + 28, r.y, r.text, { depth: 961, stroke: null });
      r.rlabel = label(this, x0 + w - 10, r.y, r.right || '', { ox: 1, depth: 961, stroke: null, color: '#9fe8ff' });
      items.push(r.label, r.rlabel);
    });
    const about = label(this, W / 2, y0 + hgt - 16, '', { ox: 0.5, color: '#9fe8ff', depth: 961, stroke: null });
    items.push(about);
    this.menuUI = { items, rows, sel: Math.min(sel, rows.length - 1), about, note, wait: 0.2 };
    this.paintMenu();
  }
  paintMenu() {
    const m = this.menuUI;
    m.rows.forEach((r, i) => r.label.setText((i === m.sel ? '> ' : '  ') + r.text).setColor(i === m.sel ? '#ffe14d' : '#ffffff'));
    m.about.setText(m.note || m.rows[m.sel].about || '').setColor(m.note ? '#ffe14d' : '#9fe8ff');
  }
  closeMenu() {
    if (!this.menuUI) return;
    this.menuUI.items.forEach((o) => o.destroy()); this.menuUI = null;
    if (!this.inCut) this.setPaused(false);
  }
  tickMenu(dt) {
    const m = this.menuUI, J = Phaser.Input.Keyboard.JustDown, k = this.mk;
    const up = J(k.UP) || J(k.W), down = J(k.DOWN) || J(k.S), ok = [J(k.SPACE), J(k.ENTER), J(k.X), J(k.Z), J(k.F), Touch.just('jump'), Touch.just('power')].some(Boolean);
    const tap = this.lastTap; this.lastTap = null;
    m.wait -= dt;
    if (up || down) { m.sel = (m.sel + (down ? 1 : m.rows.length - 1)) % m.rows.length; m.note = ''; Chip.sfx('text'); this.paintMenu(); }
    if (tap && m.wait <= 0) { const i = m.rows.findIndex((r) => Math.abs(tap.y - (r.y + 4)) < 8 && tap.x > 40 && tap.x < W - 40); if (i >= 0) { m.sel = i; Chip.sfx('select'); return m.rows[i].go(); } }
    if (ok && m.wait <= 0) { Chip.sfx('select'); m.rows[m.sel].go(); }
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.034);
    if (this.menuUI) this.tickMenu(dt); else this.lastTap = null;
    super.update(time, delta);
    const inv = G.inv;
    if (inv.shield === 'energy' && inv.shieldHp <= 0 && !this.paused) { this.shieldT -= dt; if (this.shieldT <= 0) { inv.shieldHp = 1; Chip.sfx('shield'); this.paintInv(); } }
    this.tickWanderers(dt);
  }

  // ------------------------------------------------------------ story moments: people who walk and talk by themselves
  /** Someone to look at and talk to: a hero who is not being played. */
  actor(id, x, y, o = {}) {
    const s = this.add.sprite(x, y, 'hero_' + id, 0).setOrigin(0.5, 1).setDepth(o.depth ?? 18.5).play(id + '_idle') // in front of the friends who follow, behind the hero being played.setFlipX(!!o.flip);
    s.heroId = id;
    return s;
  }
  /** Walk an actor, or the hero being played, along the floor to x. */
  walkTo(a, x, done, speed = 84) {
    const hero = !!a.isHero, id = a.heroId, dist = Math.abs(x - a.x);
    if (dist < 2) { if (done) done(); return; }
    if (hero) { a.lifted = true; a.body.allowGravity = false; a.body.setVelocity(0, 0); a.facing = x > a.x ? 1 : -1; }
    a.setFlipX(x < a.x); a.play(id + '_walk', true);
    this.tweens.add({ targets: a, x, duration: (dist / speed) * 1000, onComplete: () => {
      a.play(id + '_idle', true);
      if (hero) { a.lifted = false; a.body.allowGravity = true; a.body.reset(a.x, a.y); }
      if (done) done();
    } });
  }
  /** Run story steps one after another; the game waits (nobody can be hurt) until the last one is done. */
  cut(steps, done) {
    let i = 0; this.inCut = true;
    this.prompt.setVisible(false); this.nearDoor = null; Touch.setGo(false); // nothing to press while the story plays
    const next = () => {
      if (!this.sys.isActive()) return;
      this.setPaused(true);
      const s = steps[i++];
      if (s) s(next); else { this.inCut = false; this.setPaused(false); if (done) done(); }
    };
    next();
  }
  // steps for cut(). `who` and `x` may be functions, for people who do not exist yet when the list is written.
  sSay(lines) { return (next) => this.dialog.say(typeof lines === 'function' ? lines() : lines, next); }
  sWalk(who, x, speed) { return (next) => this.walkTo(typeof who === 'function' ? who() : who, typeof x === 'function' ? x() : x, next, speed); }
  sWait(ms) { return (next) => this.time.delayedCall(ms, next); }
  sDo(fn) { return (next) => { fn(); next(); }; }
  sAll(...steps) { return (next) => { let n = steps.length; steps.forEach((s) => s(() => { if (--n === 0) next(); })); }; }

  /** A hero strolling up and down by themselves, with something to say when you stop beside them. */
  wanderer(id, x, y, range, lines) {
    const a = this.actor(id, x, y);
    const w = { a, x0: x - range, x1: x + range, dir: Math.random() < 0.5 ? -1 : 1, rest: Math.random() * 2, talk: { x, y, prompt: 'TALK', fn: () => { w.rest = 3; a.setFlipX(this.heroes[0].x < a.x); a.play(id + '_idle', true); this.dialog.say(lines.map((text) => (typeof text === 'string' ? { who: id, text } : text))); } } };
    this.interacts.push(w.talk); this.wanderers.push(w);
    return a;
  }
  tickWanderers(dt) {
    for (const w of this.wanderers) {
      const a = w.a;
      w.talk.x = a.x;
      if (this.paused) { a.play(a.heroId + '_idle', true); continue; }
      if (w.rest > 0) { w.rest -= dt; a.play(a.heroId + '_idle', true); continue; }
      a.x += w.dir * 26 * dt; a.setFlipX(w.dir < 0); a.play(a.heroId + '_walk', true);
      if (a.x > w.x1) { w.dir = -1; w.rest = 1 + Math.random() * 2.5; } else if (a.x < w.x0) { w.dir = 1; w.rest = 1 + Math.random() * 2.5; }
      else if (Math.random() < dt * 0.25) w.rest = 1 + Math.random() * 2;
    }
  }
  /** The heroes of long ago join in. They go to the front of the team so the first number keys pick them. */
  joinAncient() {
    G.heroes = [...ANCIENT, ...G.heroes.filter((id) => !ANCIENT.includes(id))];
    this.refollow(); Chip.sfx('powerup'); this.hud.refresh(); saveGame();
  }
  leaveAncient() {
    G.heroes = G.heroes.filter((id) => !ANCIENT.includes(id));
    if (ANCIENT.includes(G.active[0])) { G.active = ['inferno', 'water']; this.heroes[0].setHero('inferno'); }
    this.refollow(); this.hud.refresh();
  }
}
