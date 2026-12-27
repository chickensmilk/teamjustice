// The play scene of Traveling Through Time. Everything the first game can do, plus:
// a pocket for three things (a gadget, a shield and the hero's own power), snacks, shops and menus,
// and helpers for story moments where the heroes walk and talk by themselves.
import Phaser from 'phaser';
import { Play, SHOTS } from '../scenes/Play.js';
import { G, saveGame } from '../state.js';
import { Chip } from '../audio/chip.js';
import { label, W, H, hex } from '../game/ui.js';
import { Touch } from '../game/touch.js';
import { KEYS2 } from '../game/input.js';
import { HD } from '../gfx/px.js';
import { WRAPS, KINDS, BOSSES } from '../game/Enemy.js';
import { HEROES } from '../gfx/heroes.js';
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
// the secret tricks the League of Niceness teaches
const FLY_TIME = 3, WAVE_TIME = 1.3, WAVE_COOL = 5, HOLD_MENU = 0.4;
const RAINBOW = [0xff4d4d, 0xff9a2e, 0xffe14d, 0x4fd35a, 0x3f8cff, 0xa05cff];
const JET = { // what comes out under a flying hero's feet
  fire: [0xff5a1a, 0xff9a1f, 0xffe14d], water: [0x2f7bff, 0x7fd4ff, 0xffffff], bolt: [0x4fa8ff, 0xbfe4ff, 0xffffff], plant: [0x4fc23a, 0x9af07a, 0xff7ab8], animal: RAINBOW,
  wind: [0xe8dcff, 0xc08cff, 0xffffff], ice: [0x9fe8ff, 0xffffff], light: [0xfffbd0, 0xffe94d, 0xffffff], earth: [0xa8672a, 0x9aa0a8, 0xd29a55],
  music: [0x9ae6d4, 0xffe9a8], magma: [0xff5a1c, 0xffb03a, 0xffe14d], amber: [0xffb81c, 0xfff3c0], charm: [0xff7ab8, 0xffffff],
};
const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));
const ONE_KEY = { jump: 'SPACE', power: 'X', swap: 'C', item: 'V', down: 'the DOWN ARROW' };
const TOUCH_KEY = { jump: 'JUMP', power: 'POWER', swap: 'SWAP', item: 'the GADGET button', down: 'the GO button' };
/** What a button is called by whoever is playing: a round button on a touch screen, a key, or one key for each of two players. */
export function btn(name) {
  if (G.players === 2) return `${KEYS2[0][name]} (P1) or ${KEYS2[1][name]} (P2)`;
  return (Touch.enabled ? TOUCH_KEY : ONE_KEY)[name];
}
/** Which hero each player starts a level as. Two players need two different heroes; before the team gets together, player two is Water Girl. */
export function seatPlayers() {
  const early = G.heroes.length <= 2 && !G.heroes.includes('electro'); // the day off: nobody else has joined yet
  if (G.players === 2) {
    if (early) { G.heroes = ['inferno', 'water']; G.active = ['inferno', 'water']; }
    if (!G.heroes.includes(G.active[0])) G.active[0] = G.heroes[0];
    if (G.active[1] === G.active[0] || !G.heroes.includes(G.active[1])) G.active[1] = G.heroes.find((id) => id !== G.active[0]);
  } else if (early) { G.heroes = ['inferno']; G.active = ['inferno', 'inferno']; } // Water Girl goes back to watering the flowers
}
const TWO_CARD = [
  'P1 (YELLOW): ARROW KEYS. UP TO JUMP.', '   L: POWER    K: SWAP    J: GADGET',
  'P2 (BLUE): A AND D. W TO JUMP.', '   F: POWER    Q: SWAP    R: GADGET',
  'DOORS AND SHOPS: DOWN ARROW, OR S.', 'YOU SHARE HEARTS, LIVES AND GEMS.',
];
/** The same, short enough for a signpost. */
export function trickSign() {
  if (G.players === 2) return 'TRICKS! WAVE: hold K+L (P1) or Q+F (P2). FLY: UP+L or W+F together, then hold jump. HERO MENU: hold K or Q.';
  const t = Touch.enabled, sw = t ? 'SWAP' : 'C', pw = t ? 'POWER' : 'X', jp = t ? 'JUMP' : 'SPACE';
  return `SECRET TRICKS! TEAM WAVE: hold ${sw} + ${pw}. FLY: press ${jp} + ${pw} together, then hold ${jp}. HERO MENU: hold ${sw} by itself.`;
}
/** How the tricks are done, in the words on this player's buttons. */
export function trickLines() {
  if (G.players === 2) return ['TEAM WAVE: HOLD SWAP + POWER.', '  3 WAVES BEAT ANY BOSS!', 'FLY: JUMP + POWER TOGETHER, THEN', '  HOLD JUMP. HERO MENU: HOLD SWAP.', 'P1: JUMP UP, POWER L, SWAP K', 'P2: JUMP W, POWER F, SWAP Q'];
  const t = Touch.enabled, sw = t ? 'SWAP' : 'SWAP (C)', pw = t ? 'POWER' : 'POWER (X)', jp = t ? 'JUMP' : 'JUMP (SPACE)';
  return [`TEAM WAVE: HOLD ${sw} + ${pw}.`, '  3 WAVES BEAT ANY BOSS!', `FLY: PRESS ${jp} + ${pw}`, '  TOGETHER, THEN HOLD JUMP. 3 SECONDS!', `HERO MENU: HOLD ${sw} BY ITSELF TO`, '  PAUSE AND CHOOSE ANY HERO.'];
}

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
  // the Gremlin King's minions, in the dark future
  grem: { tex: 'grem', anim: 'grem_walk', w: 12, h: 17, ox: 6, oy: 7, speed: 34, hp: 2, ai: 'charge', rush: 96 },
  wisp: { tex: 'wisp', anim: 'wisp_fly', w: 12, h: 14, ox: 6, oy: 4, speed: 36, hp: 1, ai: 'fly', range: 50, hover: 40, swoop: true, weak: 'light' },
  chomp: { tex: 'chomp', anim: 'chomp_walk', w: 16, h: 14, ox: 4, oy: 10, speed: 26, hp: 3, ai: 'pounce' },
});
BOSSES.gking = { tex: 'gking', anim: 'gking_idle', name: 'THE GREMLIN KING', color: 0x9a4fe0, text: '#c8a0ff', w: 20, h: 44, ox: 14, oy: 12, hp: 9, breaker: 'wind', move: 'hop', minion: 'grem', orb: 0xb070ff, cy: 24, ring: 2.5, ringTint: 0x4a2a8a,
  hint: "HIS CLOAK OF DARKNESS BLOCKS THAT!\nBLOW IT AWAY WITH GUST'S WIND!" };
Object.assign(CAST, {
  shop: { name: 'SHOPKEEPER', color: '#ffe98a', tex: 'villager', scale: 1, frame: 1 },
  cook: { name: 'COOK', color: '#ffe98a', tex: 'villager', scale: 1, frame: 2 },
  rex: { name: 'THE GIANT T. REX', color: '#c8e68a', tex: 'trex_head', scale: 0.36, frame: 1 },
  imp: { name: 'A VERY BORED BAD GUY', color: '#ff9a9a', tex: 'gremlin', scale: 1 },
  gremlin: { name: 'THE GREMLIN', color: '#ff9a9a', tex: 'gremlin', scale: 1, frame: 2 },
  gking: { name: 'THE GREMLIN KING', color: '#c8a0ff', tex: 'gking', scale: 0.6 },
  terry: { name: 'TIME TERRY', color: '#7fe8d0', tex: 'terry', scale: 0.7 },
  book: { name: "THE KING'S BOOK", color: '#ffe98a', tex: 'book', scale: 2 },
  hider: { name: 'A VILLAGER IN A BARREL', color: '#c4ecff', tex: 'barrel', scale: 1, frame: 1 },
  delivery: { name: 'DELIVERY', color: '#ffe98a', tex: 'villager', scale: 1, frame: 2 },
  note: { name: '', color: '#ffffff', tex: 'icons', scale: 2, frame: 19 },
});

export const freshInv = () => ({ item: null, shield: null, shieldHp: 0, snacks: [] });

export class TimePlay extends Play {
  create() {
    if (!G.inv) G.inv = freshInv();
    if (!G.t) G.t = {};
    this.menuUI = null; this.inCut = false; this.shieldT = 0; this.wanderers = []; this.lastTap = null;
    this.pickUI = null; this.shop = null; this.jets = {}; this.wave = null; this.waveC = 0; this.waveCool = 0; this.sparkT = 0; this.trickG = null; this.tags = [];
    seatPlayers();
    super.create();
    this.mk = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,ENTER,X,Z,F,L,C,Q,K,SHIFT');
    this.input.on('pointerdown', (p) => { this.lastTap = { x: p.x / HD.s, y: p.y / HD.s }; });
    this.buildInv();
    // with a team this big, the row of faces fills the top: a boss's name and health go at the bottom instead
    this.hud.bossName.setY(H - 30); this.hud.bossBack.setY(H - 14); this.hud.bossBar.setY(H - 14);
    const refresh = this.hud.refresh.bind(this.hud);
    this.hud.refresh = () => { refresh(); this.paintInv(); };
    this.paintInv();
    this.events.once('shutdown', () => Touch.setItem(null)); // (a new world is made each time the scene starts, so a paused one needs no care)
    // the little meters for the two tricks, beside the lives
    this.trickG = this.add.graphics().setScrollFactor(0).setDepth(900);
    this.trickL = [label(this, 64, H - 23, 'WAVE', { color: '#ffe14d' }), label(this, 64, H - 12, 'FLY', { color: '#9fe8ff' })];
    const two = G.players === 2, cards = [];
    if (two) {
      // a little flag over each player's hero, in the colour of their mark on the row of faces
      this.tags = this.heroes.map((h, i) => label(this, h.x, h.y, 'P' + (i + 1), { ox: 0.5, oy: 1, fixed: false, depth: 61, color: i ? '#7fd4ff' : '#ffe14d' }));
      // two names and the row of faces take more room at the top: signs and messages move down, clear of them
      this.signBox.setY(11); this.signText.setY(this.signText.y + 11); this.toast.setY(this.toast.y + 11);
      // the first level after the menu says who has which keys
      if (this.registry.get('show2p')) { this.registry.set('show2p', false); cards.push((next) => this.dialog.showCard('TWO PLAYERS!', TWO_CARD, next)); }
    }
    // somebody who learned the tricks before this card existed gets to read it once
    if (G.t.league && !G.t.tricks && !this.L.pick) cards.push((next) => { G.t.tricks = true; saveGame(); this.showTricks(next); });
    if (cards.length) { // cards come before whatever the level itself has to say
      const orig = this.L.onStart, had = !!orig && !this.useCp;
      const run = () => { const c = cards.shift(); if (c) c(run); else if (had) orig(this); };
      if (had) this.L.onStart = run; else this.time.delayedCall(450, run);
    }
  }
  showTricks(done) {
    this.dialog.showCard('SECRET TRICKS OF THE LEAGUE OF NICENESS', trickLines(), () => {
      if (Touch.enabled) this.say2('ONE THUMB CAN PRESS 2 BUTTONS AT ONCE:\nPUT IT RIGHT WHERE THEY TOUCH', 4.5);
      if (done) done();
    });
  }

  // ------------------------------------------------------------ the pocket: gadget, shield, power (and snacks)
  buildInv() {
    const gx = W - (Touch.enabled ? 40 : 0), x0 = gx - 118, fix = (o) => o.setScrollFactor(0).setDepth(900);
    this.inv = {
      slots: [0, 1, 2].map((i) => fix(this.add.image(x0 + i * 20, 2, 'slot', 0).setOrigin(0))),
      icons: [0, 1, 2].map((i) => fix(this.add.image(x0 + i * 20 + 3, 5, 'icons', 19).setOrigin(0))),
      snacks: [0, 1, 2].map((i) => fix(this.add.image(x0 + 2 + i * 10, 22, 'icons', 17).setOrigin(0).setScale(0.75))),
    };
    // a GADGET button: on a touch screen it is one of the round buttons, with a keyboard it sits under the pocket
    const use = () => { if (!this.menuUI && !this.pickUI && !this.dialog.active) this.useItem(this.heroes[0]); };
    this.inv.slots[0].setInteractive({ useHandCursor: true }).on('pointerdown', use);
    if (!Touch.enabled) {
      const g = fix(this.add.graphics());
      const two = G.players === 2, bw = two ? 82 : 78, bx = W - 2 - bw, by = 19; // beside the lunch box, clear of signs and messages
      g.fillStyle(0x141424, 0.85).fillRect(bx, by, bw, 12).lineStyle(1, 0x9fe8ff, 1).strokeRect(bx + 0.5, by + 0.5, bw - 1, 11);
      this.inv.btn = label(this, bx + bw / 2, by + 2, two ? 'J/R GADGET' : 'V: GADGET', { ox: 0.5, color: '#9fe8ff', stroke: null, depth: 901 });
      g.setInteractive(new Phaser.Geom.Rectangle(bx, by, bw, 12), Phaser.Geom.Rectangle.Contains).on('pointerdown', use);
    }
  }
  /** One of the little pictures from the pocket as a data URL, for the round GADGET button on a touch screen. */
  iconUrl(frame) {
    const made = this.game.iconUrls || (this.game.iconUrls = {});
    if (!made[frame] && Touch.enabled) {
      const f = this.textures.getFrame('icons', frame), img = f.source.image, k = img.width / f.source.width; // k: 2 for a sharper texture
      const c = document.createElement('canvas'); c.width = f.cutWidth * k; c.height = f.cutHeight * k;
      c.getContext('2d').drawImage(img, f.cutX * k, f.cutY * k, c.width, c.height, 0, 0, c.width, c.height);
      made[frame] = c.toDataURL();
    }
    return made[frame] || '';
  }
  paintInv() {
    if (!this.inv) return;
    const inv = G.inv, h = this.heroes[0], ic = this.inv.icons;
    ic[0].setVisible(!!inv.item); if (inv.item) ic[0].setFrame(ITEMS[inv.item].icon); // an empty pocket is just an empty box
    ic[1].setVisible(!!inv.shield); if (inv.shield) ic[1].setFrame(ITEMS[inv.shield].icon).setAlpha(inv.shieldHp > 0 ? 1 : 0.35);
    ic[2].setFrame(ICON[h.def.power] ?? 0);
    this.inv.slots[1].setFrame(inv.shield && inv.shieldHp > 0 ? 1 : 0);
    this.inv.snacks.forEach((s, i) => s.setVisible(i < inv.snacks.length).setFrame(ITEMS[inv.snacks[i] || 'apple'].icon));
    Touch.setItem('GADGET', inv.item ? this.iconUrl(ITEMS[inv.item].icon) : ''); // always there: with an empty pocket it says where to get a gadget
  }
  /** A shop: put things in the cart, then pay for all of them at the end. */
  openShop(title, ids) {
    this.shop = { title, ids, cart: [] };
    this.showShop(0, 'PICK THINGS TO ADD THEM TO YOUR CART.');
  }
  showShop(sel, note = '') {
    const { title, ids, cart } = this.shop, total = cart.reduce((n, id) => n + ITEMS[id].price, 0);
    const rows = ids.map((id, i) => {
      const it = ITEMS[id], n = cart.filter((c) => c === id).length;
      return { icon: it.icon, text: it.name + (n ? (it.slot === 'snack' ? ' x' + n : ' (IN CART)') : ''), right: it.price + ' GEMS', about: it.about, go: () => this.showShop(i, this.addToCart(id)) };
    });
    rows.push({ text: cart.length ? 'PAY ' + total + ' GEMS' : 'PAY', about: cart.length ? 'BUY EVERYTHING IN YOUR CART.' : 'YOUR CART IS EMPTY.', go: () => this.payCart(ids.length) });
    if (cart.length) rows.push({ text: 'EMPTY THE CART', about: 'PUT EVERYTHING BACK ON THE SHELF.', go: () => { cart.length = 0; Chip.sfx('nope'); this.showShop(ids.length, 'YOUR CART IS EMPTY AGAIN.'); } });
    rows.push({ text: 'LEAVE', about: cart.length ? 'LEAVE WITHOUT BUYING.' : '', go: () => { this.shop = null; this.closeMenu(); } });
    this.openMenu(title + '   YOU HAVE ' + G.gems + ' GEMS', rows, sel, note, (items, x, y, w) => { // the cart, in the bottom right corner
      const g = this.add.graphics().setScrollFactor(0).setDepth(961);
      g.lineStyle(1, 0x5a6fd6, 1).lineBetween(x + 6, y, x + w - 6, y);
      const txt = label(this, x + w - 10, y + 6, 'x' + cart.length + '  ' + total + ' GEMS', { ox: 1, depth: 961, stroke: null, color: cart.length ? '#ffe14d' : '#8088a0' });
      items.push(g, txt, label(this, x + 10, y + 6, Touch.enabled ? 'TAP: ADD TO CART' : G.players === 2 ? 'L OR F: ADD TO CART' : 'SPACE: ADD TO CART', { depth: 961, stroke: null, color: '#9fe8ff' }));
      if (this.textures.exists('cart')) items.push(this.add.image(txt.x - txt.width - 4, y + 2, 'cart', cart.length ? 1 : 0).setOrigin(1, 0).setScrollFactor(0).setDepth(961));
    });
  }
  /** Put one thing in the cart (or take a gadget or shield back out). Returns a short message. */
  addToCart(id) {
    const it = ITEMS[id], inv = G.inv, cart = this.shop.cart, at = cart.indexOf(id);
    if (it.slot === 'snack') {
      if (inv.snacks.length + cart.filter((c) => ITEMS[c].slot === 'snack').length >= MAX_SNACKS) { Chip.sfx('nope'); return 'YOUR LUNCH BOX ONLY HOLDS ' + MAX_SNACKS + ' SNACKS!'; }
      cart.push(id); Chip.sfx('cart'); return 'ADDED TO CART!';
    }
    if (at >= 0) { cart.splice(at, 1); Chip.sfx('nope'); return 'TAKEN OUT OF THE CART.'; }
    if (it.slot === 'item' && inv.item === id) { Chip.sfx('nope'); return 'YOU ALREADY HAVE ONE!'; }
    if (it.slot === 'shield' && inv.shield === id && inv.shieldHp >= it.hp) { Chip.sfx('nope'); return 'YOUR SHIELD IS LIKE NEW ALREADY!'; }
    const other = cart.findIndex((c) => ITEMS[c].slot === it.slot); // only one gadget and one shield fit in the pocket
    if (other >= 0) cart.splice(other, 1);
    cart.push(id); Chip.sfx('cart');
    return other >= 0 ? 'SWAPPED: YOU CAN CARRY ONE ' + (it.slot === 'item' ? 'GADGET.' : 'SHIELD.') : 'ADDED TO CART!';
  }
  /** Pay for everything in the cart at once. */
  payCart(row) {
    const cart = this.shop.cart, inv = G.inv, total = cart.reduce((n, id) => n + ITEMS[id].price, 0);
    if (!cart.length) { Chip.sfx('nope'); return this.showShop(row, 'YOUR CART IS EMPTY!'); }
    if (G.gems < total) { Chip.sfx('nope'); return this.showShop(row, 'NOT ENOUGH GEMS! TAKE SOMETHING OUT.'); }
    G.gems -= total; Chip.sfx('buy');
    let gadget = false;
    for (const id of cart) {
      const it = ITEMS[id];
      if (it.slot === 'snack') inv.snacks.push(id);
      else if (it.slot === 'item') { inv.item = id; gadget = true; }
      else { inv.shield = id; inv.shieldHp = it.hp; }
    }
    cart.length = 0; this.hud.refresh(); saveGame();
    this.showShop(this.shop.ids.length + 1, gadget ? (Touch.enabled ? 'PAID! USE IT WITH THE GADGET BUTTON.' : G.players === 2 ? 'PAID! GADGET: J (P1) OR R (P2).' : 'PAID! PRESS V TO USE YOUR GADGET.') : 'PAID! THANK YOU, COME AGAIN!');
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
  openMenu(title, rows, sel = 0, note = '', extra = null) {
    if (this.menuUI) this.menuUI.items.forEach((o) => o.destroy());
    this.setPaused(true);
    const foot = extra ? 20 : 0;
    const items = [], hgt = 50 + rows.length * 16 + foot, y0 = Math.max(4, Math.round((H - hgt) / 2)), x0 = 40, w = W - 80;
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
    const about = label(this, W / 2, y0 + hgt - 16 - foot, '', { ox: 0.5, color: '#9fe8ff', depth: 961, stroke: null });
    items.push(about);
    if (extra) extra(items, x0, y0 + hgt - 20, w);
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
    const up = J(k.UP) || J(k.W), down = J(k.DOWN) || J(k.S), ok = [J(k.SPACE), J(k.ENTER), J(k.X), J(k.Z), J(k.F), J(k.L), Touch.just('jump'), Touch.just('power')].some(Boolean);
    const tap = this.lastTap; this.lastTap = null;
    m.wait -= dt;
    if (up || down) { m.sel = (m.sel + (down ? 1 : m.rows.length - 1)) % m.rows.length; m.note = ''; Chip.sfx('text'); this.paintMenu(); }
    if (tap && m.wait <= 0) { const i = m.rows.findIndex((r) => Math.abs(tap.y - (r.y + 4)) < 8 && tap.x > 40 && tap.x < W - 40); if (i >= 0) { m.sel = i; Chip.sfx('select'); return m.rows[i].go(); } }
    if (ok && m.wait <= 0) { Chip.sfx('select'); m.rows[m.sel].go(); }
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.034);
    if (this.pickUI) this.tickPick(dt); else if (this.menuUI) this.tickMenu(dt); else this.lastTap = null;
    super.update(time, delta);
    if (!this.paused) { if (this.waveCool > 0) this.waveCool -= dt; this.tickWave(dt); }
    this.paintTricks();
    const close = this.heroes.length > 1 && Math.abs(this.heroes[0].x - this.heroes[1].x) < 26 && Math.abs(this.heroes[0].y - this.heroes[1].y) < 12; // side by side: one flag goes above the other
    this.tags.forEach((t, i) => { const h = this.heroes[i]; t.setVisible(!this.paused && (h.visible || !!h.form)).setPosition(h.x, (h.g < 0 ? h.y + 40 : h.y - 30) - (close && i ? 9 : 0)); });
    const inv = G.inv;
    if (inv.shield === 'energy' && inv.shieldHp <= 0 && !this.paused) { this.shieldT -= dt; if (this.shieldT <= 0) { inv.shieldHp = 1; Chip.sfx('shield'); this.paintInv(); } }
    this.tickWanderers(dt);
  }

  // ------------------------------------------------------------ the secret tricks of the League of Niceness
  get tricks() { return !!G.t.league && !this.L.pick && !this.L.noTricks; }
  /** Every hero calls this each frame: it reads POWER and SWAP, held or tapped, alone or together. */
  heroButtons(h, dt) {
    const pad = h.pad, now = this.t, B = h.btn || (h.btn = { on: false, t: 0, used: false, jpWas: false, jpAt: -9, pwAt: -9 });
    const pwJ = pad.powerJust(), swJ = pad.swapJust(), pw = pad.power(), sw = pad.swap(), jp = pad.jump(), tricks = this.tricks;
    Touch.combo = tricks; // on a touch screen, one thumb on the join between two buttons presses both
    const jpJ = jp && !B.jpWas; B.jpWas = jp;
    if (jpJ) B.jpAt = now;
    if (pwJ) B.pwAt = now;
    if (h.onFloor && h.fly <= 0) h.flyReady = true;
    // JUMP + POWER at the same moment: fly on a jet of your own power
    let flew = false;
    if (tricks && (jpJ || pwJ) && Math.abs(B.jpAt - B.pwAt) < 0.14 && h.fly <= 0 && h.flyReady !== false && !h.form && h.gmode === 'down') { this.startFly(h); flew = true; }
    if (h.fly > 0) this.tickFly(h, dt, jp);
    // SWAP + POWER held together: the whole team charges up one giant wave
    const both = tricks && sw && pw;
    if (both) {
      B.used = true;
      if (this.waveCool > 0) { if (pwJ || swJ) { Chip.sfx('nope'); this.say2('THE TEAM WAVE IS RECHARGING...', 1.2); } }
      else if (this.followers.some((f) => f.kind === 'hero')) this.chargeWave(h, dt);
    } else if (h.charging) { h.charging = false; if (!this.heroes.some((q) => q.charging)) this.waveC = 0; } // (two players charging together fill it twice as fast)
    // SWAP by itself: a tap steps to the next hero, holding it opens the hero menu
    if (swJ) { B.on = true; B.t = 0; B.used = both; }
    if (B.on) {
      if (sw) { B.t += dt; if (!B.used && B.t >= HOLD_MENU && G.heroes.length > 2 && !this.L.pick) { B.on = false; return this.openPick(h); } }
      else { B.on = false; if (!B.used) this.swapHero(h); }
    }
    if (pwJ && h.cool <= 0 && !flew && !both && !h.charging) { h.cool = 0.28; h.cast = 0.18; this.usePower(h); }
  }
  startFly(h) {
    h.fly = FLY_TIME; h.flyT = 0; h.flyHold = 0.25; h.flyReady = false; h.jumping = false; Chip.sfx('jet');
    if (!G.t.flew) { G.t.flew = true; this.say2('YOU ARE FLYING! HOLD JUMP TO KEEP GOING UP.', 2.5); }
  }
  tickFly(h, dt, jp) {
    const b = h.body;
    h.fly -= dt; h.flyT += dt; h.jumping = false; b.allowGravity = false;
    h.flyHold = jp ? 0.25 : h.flyHold - dt;
    b.setVelocityY(approach(b.velocity.y, -112, 800 * dt));
    if (h.y < 46 && b.velocity.y < 0) b.setVelocityY(0); // no flying off the top of the world
    h.jetT = (h.jetT || 0) - dt;
    if (h.jetT <= 0) { // the power pours out under their feet, like a jetpack
      h.jetT = 0.04;
      const kind = h.def.power;
      let e = this.jets[kind];
      if (!e) e = this.jets[kind] = this.add.particles(0, 0, 'px', { speed: { min: 30, max: 90 }, angle: { min: 75, max: 105 }, lifespan: { min: 160, max: 360 }, gravityY: 160, scale: { start: 2.2, end: 0 }, tint: JET[kind] || [0xffffff], emitting: false }).setDepth(19);
      e.emitParticleAt(h.x - 3, h.y - 1, 1); e.emitParticleAt(h.x + 3, h.y - 1, 1);
      if (Math.floor(h.flyT / 0.2) !== Math.floor((h.flyT - dt) / 0.2)) Chip.sfx('jet');
    }
    if (h.fly <= 0 || h.flyHold <= 0 || (h.onFloor && h.flyT > 0.3)) { h.fly = 0; b.allowGravity = true; }
  }
  chargeWave(h, dt) {
    if (!h.charging) { if (!this.heroes.some((q) => q.charging)) this.waveC = 0; h.charging = true; Chip.sfx('charge'); }
    this.waveC += dt / WAVE_TIME; h.body.setVelocityX(0); h.cast = 0;
    this.sparkT -= dt;
    if (this.sparkT <= 0) { // sparks in every hero's colour rush in from all around
      this.sparkT = 0.045;
      const team = [...this.heroes, ...this.followers.filter((f) => f.kind === 'hero').map((f) => f.spr)], who = team[Math.floor(Math.random() * team.length)];
      const a = Math.random() * 6.28, r = 44 + Math.random() * 34;
      const s = this.add.image(h.x + Math.cos(a) * r, h.y - 14 + Math.sin(a) * r * 0.7, 'sparkle').setDepth(41).setTint(hex(HEROES[who.heroId].light));
      this.tweens.add({ targets: s, x: h.x, y: h.y - 14, scale: 0.3, duration: 230, onComplete: () => s.destroy() });
    }
    if (this.waveC >= 1) this.fireWave(h);
  }
  /** Everybody blasts at once: one giant wave that sweeps the screen. */
  fireWave(h) {
    const dir = h.facing, team = [...this.heroes.filter((q) => q !== h), ...this.followers.filter((f) => f.kind === 'hero').map((f) => f.spr)], y = h.y - 40 * (h.g || 1);
    this.heroes.forEach((q) => { q.charging = false; }); this.waveC = 0; this.waveCool = WAVE_COOL; h.cast = 0.5;
    Chip.sfx('wave'); this.cameras.main.shake(320, 0.012);
    team.forEach((s, i) => { // each friend throws their own power in
      const d = SHOTS[HEROES[s.heroId].power];
      if (!d || !(s.visible || s.form)) return;
      const p = this.add.sprite(s.x, s.y - 13, d.tex, 0).setDepth(23).setFlipX(dir < 0);
      if (d.anim) p.play(d.anim);
      this.tweens.add({ targets: p, x: s.x + dir * 280, alpha: 0.15, duration: 520, delay: i * 25, onComplete: () => p.destroy() });
    });
    const spr = this.textures.exists('wavefx') ? this.add.sprite(h.x, y, 'wavefx', 0).setFlipX(dir < 0).setScale(1.5).play('wavefx_fly') : this.add.ellipse(h.x, y, 44, 150, 0xffffff, 0.85);
    spr.setDepth(38);
    this.wave = { x: h.x + dir * 14, y, x0: h.x, dir, spr, tints: [h, ...team].map((s) => hex(HEROES[s.heroId].main)), hit: false, t: 0, fx: 0 };
    if (!G.t.waved) { G.t.waved = true; this.say2('TEAM WAVE!', 1.6); }
  }
  tickWave(dt) {
    const w = this.wave;
    if (!w) return;
    w.t += dt; w.x += w.dir * 430 * dt; w.fx -= dt;
    const tint = w.tints[Math.floor(w.t * 26) % w.tints.length];
    w.spr.setPosition(w.x, w.y);
    if (w.spr.setTint) w.spr.setTint(tint); else w.spr.setFillStyle(tint, 0.85);
    if (w.fx <= 0) { w.fx = 0.035; this.burst(w.x - w.dir * 10, w.y + (Math.random() - 0.5) * 120, { tex: 'sparkle', tints: w.tints, n: 2, speed: 50, life: 320, grav: 0, depth: 37 }); }
    this.enemies.getChildren().slice().forEach((e) => { if (!e.dead && !e.k.gentle && Math.abs(e.x - w.x) < 34 && Math.abs(e.y - 10 - w.y) < 105) { e.hp = 0; e.die(); } });
    this.orbs.getChildren().slice().forEach((o) => { if (Math.abs(o.x - w.x) < 34 && Math.abs(o.y - w.y) < 105) this.popOrb(o); });
    this.solids.getChildren().slice().forEach((c) => { if (c.active && c.weak && Math.abs(c.x - w.x) < 30 && Math.abs(c.y - w.y) < 105) this.breakWall(c); });
    const b = this.boss;
    if (b && b.fight && !b.dead && !w.hit && Math.abs(b.x - w.x) < 40) { w.hit = true; b.blast(Math.ceil(b.maxHp / 3)); }
    if (this.L.onWave) this.L.onWave(this, w); // a boss too big to be an ordinary creature
    if (Math.abs(w.x - w.x0) > 400) { const spr = w.spr; this.wave = null; this.tweens.add({ targets: spr, alpha: 0, duration: 160, onComplete: () => spr.destroy() }); }
  }
  paintTricks() {
    const g = this.trickG, on = this.tricks;
    if (!g) return;
    g.clear(); this.trickL.forEach((l) => l.setVisible(on));
    if (!on) return;
    const bar = (x, y, k, col) => { g.fillStyle(0x141424, 1).fillRect(x, y, 32, 6); g.fillStyle(col, 1).fillRect(x + 1, y + 1, Math.round(30 * Math.max(0, Math.min(1, k))), 4); };
    const charging = this.waveC > 0 && this.heroes.some((h) => h.charging);
    bar(98, H - 21, charging ? this.waveC : 1 - this.waveCool / WAVE_COOL, charging ? RAINBOW[Math.floor(this.t * 20) % 6] : this.waveCool > 0 ? 0x8088a0 : 0xffe14d);
    // the team shares one wave; everybody has a jet of their own (player two's is the blue one on the right)
    this.heroes.forEach((h, i) => bar(98 + i * 36, H - 10, h.fly > 0 ? h.fly / FLY_TIME : h.flyReady === false ? 0 : 1, h.fly > 0 ? 0xffffff : i ? 0x7fd4ff : this.heroes.length > 1 ? 0xffe14d : 0x7fd4ff));
  }
  /** SWAP steps to the next hero. With two players it steps over the hero the other player is using (the hero menu can still trade). */
  swapHero(h) {
    const other = this.heroes[1 - h.index];
    if (this.L.pick || !other) return super.swapHero(h);
    const list = G.heroes.filter((id) => id !== other.heroId);
    this.pickHero(h, list[(list.indexOf(h.heroId) + 1) % list.length]);
  }

  // ------------------------------------------------------------ the hero menu (hold SWAP): the game waits while you choose
  openPick(h) {
    const ids = G.heroes, n = ids.length, cols = Math.min(n, 7), rows = Math.ceil(n / cols), cw = 46, ch = 42;
    const pw = cols * cw + 20, ph = rows * ch + 58, x0 = Math.round((W - pw) / 2), y0 = Math.round((H - ph) / 2), items = [], cells = [];
    this.physics.world.pause(); this.paused = true; Chip.sfx('select'); Touch.setGo(false); this.prompt.setVisible(false);
    const g = this.add.graphics().setScrollFactor(0).setDepth(960);
    g.fillStyle(0x05060f, 0.55).fillRect(0, 0, W, H); g.fillStyle(0x0b1030, 0.97).fillRect(x0, y0, pw, ph); g.lineStyle(2, 0xffd23f, 1).strokeRect(x0 + 1, y0 + 1, pw - 2, ph - 2);
    const mark = this.add.graphics().setScrollFactor(0).setDepth(961);
    const two = this.heroes.length > 1, other = two ? this.heroes[1 - h.index] : null, K = KEYS2[h.index];
    items.push(g, mark, label(this, W / 2, y0 + 8, two ? `P${h.index + 1}: CHOOSE A HERO` : 'CHOOSE A HERO', { ox: 0.5, color: two && h.index ? '#7fd4ff' : '#ffe14d', depth: 962 }));
    ids.forEach((id, i) => {
      const cx = x0 + 10 + (i % cols) * cw + cw / 2, cy = y0 + 22 + Math.floor(i / cols) * ch;
      const s = this.add.sprite(cx, cy + 37, 'hero_' + id, 0).setOrigin(0.5, 1).setScrollFactor(0).setDepth(962);
      items.push(s, label(this, cx - 19, cy + 4, String(i + 1), { depth: 962, color: '#8088a0', stroke: null }));
      if (other && other.heroId === id) items.push(label(this, cx + 19, cy + 4, 'P' + (other.index + 1), { ox: 1, depth: 962, color: other.index ? '#7fd4ff' : '#ffe14d', stroke: null })); // choosing this one trades heroes
      cells.push({ id, x: cx - cw / 2, y: cy, w: cw, h: ch, s });
    });
    const info = label(this, W / 2, y0 + ph - 30, '', { ox: 0.5, depth: 962 });
    items.push(info, label(this, W / 2, y0 + ph - 16, Touch.enabled ? 'TAP A HERO' : two ? `${K.move}: MOVE   ${K.power}: CHOOSE   ${K.swap}: BACK` : 'ARROWS: MOVE   SPACE: CHOOSE', { ox: 0.5, depth: 962, color: '#9fe8ff', stroke: null }));
    this.pickUI = { h, ids, cols, cells, items, mark, info, sel: Math.max(0, ids.indexOf(h.heroId)), wait: 0.2, tl: false, tr: false };
    this.paintPick();
  }
  paintPick() {
    const u = this.pickUI, c = u.cells[u.sel], def = HEROES[c.id];
    u.mark.clear().fillStyle(0x2f5fe0, 0.55).fillRect(c.x + 2, c.y + 1, c.w - 4, c.h - 2).lineStyle(1, 0xffe14d, 1).strokeRect(c.x + 2.5, c.y + 1.5, c.w - 5, c.h - 3);
    u.cells.forEach((q, i) => { if (i === u.sel) q.s.setAlpha(1).play(q.id + '_idle', true); else { q.s.anims.stop(); q.s.setFrame(0).setAlpha(0.8); } });
    u.info.setText(def.name + ': ' + def.powerName).setColor(def.light);
  }
  tickPick(dt) {
    const u = this.pickUI, J = Phaser.Input.Keyboard.JustDown, k = this.mk, n = u.ids.length;
    const tl = Touch.left && !u.tl, tr = Touch.right && !u.tr; u.tl = Touch.left; u.tr = Touch.right;
    const left = [J(k.LEFT), J(k.A), tl].some(Boolean), right = [J(k.RIGHT), J(k.D), tr].some(Boolean), up = [J(k.UP), J(k.W)].some(Boolean), down = [J(k.DOWN), J(k.S)].some(Boolean);
    const ok = [J(k.SPACE), J(k.ENTER), J(k.X), J(k.Z), J(k.F), J(k.L), Touch.just('jump'), Touch.just('power')].some(Boolean);
    const back = [J(k.C), J(k.Q), J(k.K), J(k.SHIFT), Touch.just('swap')].some(Boolean);
    const num = this.numKeys.map((key) => J(key)).indexOf(true);
    const tap = this.lastTap; this.lastTap = null;
    u.wait -= dt;
    let s = u.sel;
    if (left) s = (s + n - 1) % n;
    if (right) s = (s + 1) % n;
    if (up && s - u.cols >= 0) s -= u.cols;
    if (down) s = Math.min(n - 1, s + u.cols);
    if (s !== u.sel) { u.sel = s; Chip.sfx('text'); this.paintPick(); }
    if (num >= 0 && u.ids[num]) return this.closePick(u.ids[num]);
    if (tap && u.wait <= 0) { const i = u.cells.findIndex((c) => tap.x >= c.x && tap.x < c.x + c.w && tap.y >= c.y && tap.y < c.y + c.h); if (i >= 0) return this.closePick(u.ids[i]); }
    if (ok && u.wait <= 0) return this.closePick(u.ids[u.sel]);
    if (back && u.wait <= 0) this.closePick(null);
  }
  closePick(id) {
    const u = this.pickUI;
    if (!u) return;
    u.items.forEach((o) => o.destroy()); this.pickUI = null;
    this.physics.world.resume(); this.paused = false;
    if (id && id !== u.h.heroId) this.pickHero(u.h, id); else Chip.sfx('select');
  }

  // ------------------------------------------------------------ story moments: people who walk and talk by themselves
  /** Someone to look at and talk to: a hero who is not being played. */
  actor(id, x, y, o = {}) {
    // in front of the friends who follow, behind the hero being played
    const s = this.add.sprite(x, y, 'hero_' + id, 0).setOrigin(0.5, 1).setDepth(o.depth ?? 18.5).play(id + '_idle').setFlipX(!!o.flip);
    s.heroId = id;
    return s;
  }
  /** Walk an actor, or the hero being played, along the floor to x. */
  walkTo(a, x, done, speed = 84) {
    const hero = !!a.isHero, id = a.heroId, dist = Math.abs(x - a.x);
    // the story is written for player one: player two's hero keeps them company, a step behind
    if (hero && a.index === 0 && this.heroes[1]) { const p2 = this.heroes[1], tx = x - (x >= a.x ? 16 : -16); if (Math.abs(tx - p2.x) > 24) this.walkTo(p2, tx, null, speed); }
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
    const [p1, p2] = this.heroes;
    if (p2 && (Math.abs(p2.x - p1.x) > 70 || Math.abs(p2.y - p1.y) > 30)) { p2.place(p1.safe.x - 14, p1.safe.y); this.burst(p2.x, p2.y - 12, { tints: [0x9fe8ff, 0xffffff], n: 10, speed: 70, life: 350, grav: 0 }); } // player two comes over to listen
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
      if (w.rest > 0 || w.x1 <= w.x0) { w.rest -= dt; a.play(a.heroId + '_idle', true); continue; } // no room to wander: they stand still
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
    this.heroes.forEach((h, i) => { // anybody playing as one of them goes back to their own first hero
      if (!ANCIENT.includes(h.heroId)) return;
      const o = this.heroes[1 - i], id = ['inferno', 'water'].find((q) => !o || o.heroId !== q);
      h.setHero(id); G.active[i] = id;
    });
    if (this.heroes.length === 1 && ANCIENT.includes(G.active[1])) G.active[1] = G.active[0] === 'water' ? 'inferno' : 'water';
    this.refollow(); this.hud.refresh();
  }
}
