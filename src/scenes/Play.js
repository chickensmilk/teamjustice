// The main scene: builds a level, runs the heroes, creatures, powers, hearts and lives.
import Phaser from 'phaser';
import { G, saveGame, saveMuted } from '../state.js';
import { LEVELS } from '../level/levels.js';
import { T, SOLID, ONEWAY, BG } from '../gfx/tiles.js';
import { Chip } from '../audio/chip.js';
import { makePads } from '../game/input.js';
import { Hero } from '../game/Hero.js';
import { HEROES } from '../gfx/heroes.js';
import { Enemy, Boss, KINDS, BOSSES } from '../game/Enemy.js';
import { Buddy } from '../game/Buddy.js';
import { Hud } from '../game/Hud.js';
import { Dialog } from '../game/Dialog.js';
import { label, W, H, hex } from '../game/ui.js';
import { Touch } from '../game/touch.js';
import { LIMITS, CLOCK_OF, clockText } from '../level/challenge.js';

const TS = 16;
const hasPets = () => !!(G.flags.pets || G.pets);
const RAINBOW = [0xff4d4d, 0xff9a2e, 0xffe14d, 0x4fd35a, 0x3f8cff, 0xa05cff, 0xffffff];
const who = (a, b, key) => (a[key] ? [a, b] : [b, a]);
const LIQUID = [T.MAGMA, T.WATER]; // sinking into these hurts; Icy can freeze them
const BAD_FLOOR = [T.ZAP, T.SPIKE, T.LASER]; // standing on these hurts
// What each hero's power looks like when it flies. Light and animal powers don't fire a shot.
export const SHOTS = {
  fire: { tex: 'fireball', anim: 'fireball_fly', v: 240, life: 0.7, sfx: 'fire', pop: [0xff9a1f, 0xffe14d], flip: true },
  water: { tex: 'bubble', v: 160, life: 0.95, sfx: 'water', pop: [0x9fe8ff, 0xffffff] },
  bolt: { tex: 'boltshot', anim: 'boltshot_fly', v: 330, life: 0.5, sfx: 'bolt', pop: [0x4fa8ff, 0xffffff], flip: true, pierce: true },
  plant: { tex: 'seedshot', v: 190, life: 0.9, sfx: 'seed', pop: [0x4fc23a, 0x9af07a] },
  wind: { tex: 'windshot', anim: 'windshot_fly', v: 215, life: 0.55, sfx: 'wind', pop: [0xe8dcff, 0xffffff], flip: true, pierce: true },
  ice: { tex: 'iceshot', anim: 'iceshot_fly', v: 175, life: 0.75, sfx: 'ice', pop: [0x9fe8ff, 0xffffff] },
  earth: { tex: 'rockshot', v: 150, vy: -200, grav: 620, life: 1.8, sfx: 'rock', pop: [0xa8672a, 0x9aa0a8], spin: true },
};
// Polly's animal shapes: creatures of the same kind leave her alone
const FRIENDS = { bird: ['gull'], dog: ['dog', 'wolf'], cat: ['cat'] };
const MORPH_TIP = { bird: 'BIRD! TAP JUMP TO FLAP.\nOTHER BIRDS WILL NOT HURT YOU.', dog: 'DOG! YOU RUN FAST.\nDOGS AND WOLVES WILL NOT HURT YOU.', cat: 'CAT! YOU JUMP HIGH.\nCATS WILL NOT HURT YOU.', none: 'POLLY AGAIN!' };
const WALL_FX = {
  fire: { sfx: 'burn', tints: [0xff5a1a, 0xff9a1f, 0xffe14d] }, bolt: { sfx: 'zap', tints: [0x5affc8, 0xffffff] }, wind: { sfx: 'wind', tints: [0xffffff, 0xd8d8e8] },
  earth: { sfx: 'explode', tints: [0x9aa0a8, 0x6a6f7a, 0xa8672a] }, ice: { sfx: 'ice', tints: [0x9fe8ff, 0xffffff] },
};

export class Play extends Phaser.Scene {
  constructor() { super('Play'); }
  init(d) { this.levelId = d.level || G.level || 'home'; this.spawnName = d.spawn || 'start'; this.useCp = !!d.cp; }

  create() {
    const L = this.L = LEVELS[this.levelId]();
    this.paused = false; this.leaving = false; this.heroes = []; this.followers = []; this.interacts = []; this.triggers = [];
    this.touches = []; this.signs = []; this.flags = []; this.zone = null; this.bgSets = {}; this.boss = null; this.bossTries = 0;
    this.npcs = {}; this.ghosts = []; this.bossDef = null; this.carry = null;
    Touch.clear(); Touch.setGo(false); Touch.setPlay(true); Touch.setLabels(); Touch.combo = false;
    // this scene object is used again for every level, so forget what the last level left behind
    this.pedestal = null; this.guard = null; this.doorParts = null; this.doorAt = null; this.arena = null; this.weather = null; this.nearDoor = null; this.starPlaced = false;
    this.hintT = 0; this.toastT = 0; this.readDiary = false; this.t = 0;
    this.Wpx = L.w * TS; this.Hpx = L.h * TS;

    // ground
    const map = this.make.tilemap({ data: L.tiles.map((r) => r.map((t) => (t === 0 ? -1 : t))), tileWidth: TS, tileHeight: TS });
    this.layer = map.createLayer(0, map.addTilesetImage('tiles', 'tiles', TS, TS, 0, 0), 0, 0).setDepth(5);
    this.layer.setCollision(SOLID);
    this.layer.forEachTile((t) => { if (ONEWAY.includes(t.index)) t.setCollision(false, false, true, false); });
    this.physics.world.setBounds(0, -400, this.Wpx, this.Hpx + 900);

    this.solids = this.physics.add.staticGroup(); this.fires = this.physics.add.staticGroup(); this.pickups = this.physics.add.staticGroup();
    this.sprouts = this.physics.add.staticGroup();
    this.enemies = this.add.group(); this.shots = this.add.group(); this.orbs = this.add.group(); this.buddies = this.add.group();
    L.ents.forEach((e) => this.spawnEnt(e));

    // heroes
    const input = this.input0 = makePads(this, G.players);
    const sp = this.useCp && G.cp ? G.cp : { x: L.spawns[this.spawnName].x * TS + 8, y: L.spawns[this.spawnName].y * TS };
    this.spawnAt = sp;
    if (this.useCp && G.cp) this.triggers.forEach((tr) => { if (tr.x < sp.x) tr.done = true; }); // those story moments already happened
    for (let i = 0; i < G.players; i++) {
      const h = new Hero(this, sp.x + i * 18, sp.y, G.active[i], input.pads[i], i);
      h.isHero = true;
      this.heroes.push(h);
    }
    this.buildFollowers();

    const ph = this.physics;
    ph.add.collider(this.heroes, this.layer);
    ph.add.collider(this.heroes, this.solids, (a, b) => { const [h, s] = who(a, b, 'isHero'); if (s.kind === 'spiky') this.tryDoor(); });
    ph.add.collider(this.buddies, this.layer);
    ph.add.collider(this.buddies, this.solids);
    ph.add.collider(this.enemies, this.layer);
    ph.add.collider(this.enemies, this.solids);
    ph.add.collider(this.shots, this.layer, (a, b) => this.popShot(a.isShot ? a : b));
    ph.add.collider(this.shots, this.solids, (a, b) => { const [s, c] = who(a, b, 'isShot'); if (c.weak) { if (c.weak === s.kind) this.breakWall(c); else if (c.tip) this.hint(c.tip); } this.popShot(s); });
    ph.add.overlap(this.shots, this.sprouts, (a, b) => { const [s, z] = who(a, b, 'isShot'); if (s.kind === 'plant') { this.growSprout(z); this.popShot(s); } else if (!z.done) this.hint("A SPROUT! ONLY PLANT WOMAN'S\nSEEDS CAN MAKE IT GROW!"); });
    ph.add.overlap(this.shots, this.fires, (a, b) => { const [s, f] = who(a, b, 'isShot'); if (s.kind === 'water' && f.douse !== false) { this.douse(f); this.popShot(s); } });
    ph.add.overlap(this.shots, this.enemies, (a, b) => { const [s, e] = who(a, b, 'isShot'); if (e.dead || e.stun > 0 || !s.active || s.hitList.includes(e) || e.k.gentle) return; e.hit(s.kind, s.x); if (s.pierce) s.hitList.push(e); else this.popShot(s); });
    ph.add.overlap(this.shots, this.orbs, (a, b) => { const [s, o] = who(a, b, 'isShot'); this.popShot(s); this.popOrb(o); });
    ph.add.overlap(this.heroes, this.enemies, (a, b) => { const [h, e] = who(a, b, 'isHero'); this.heroVsEnemy(h, e); });
    ph.add.overlap(this.heroes, this.fires, (a, b) => { const [h, f] = who(a, b, 'isHero'); this.hurt(h, f.x); });
    ph.add.overlap(this.heroes, this.orbs, (a, b) => { const [h, o] = who(a, b, 'isHero'); if (h.invuln <= 0) { this.hurt(h, o.x); this.popOrb(o); } });
    ph.add.overlap(this.heroes, this.pickups, (a, b) => { const [h, p] = who(a, b, 'isHero'); this.collect(h, p); });
    ph.add.collider(this.orbs, this.layer, (a, b) => this.popOrb(a.isOrb ? a : b));
    if (this.boss) {
      ph.add.overlap(this.shots, this.boss, (a, b) => { const [s] = who(a, b, 'isShot'); if (!s.active || !this.boss.fight) return; this.boss.hit(s.kind); this.popShot(s); });
      ph.add.overlap(this.heroes, this.boss, (a, b) => { const [h] = who(a, b, 'isHero'); this.heroVsBoss(h); });
      if (this.boss.c.move === 'hop') ph.add.collider(this.boss, this.layer);
    }

    // camera
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.Wpx, this.Hpx).setRoundPixels(true);
    this.camT = { x: sp.x, y: sp.y - 12 };
    cam.startFollow(this.camT, true, 0.16, 0.16, 0, 20);
    cam.fadeIn(350);

    this.hud = new Hud(this);
    this.dialog = new Dialog(this);
    this.toast = label(this, W / 2, 46, '', { ox: 0.5, color: '#ffe14d', align: 'center', wrap: W - 40 }).setVisible(false);
    this.signBox = this.add.graphics().setScrollFactor(0).setDepth(880).setVisible(false);
    this.signBox.fillStyle(0x141424, 0.92).fillRect(20, 32, W - 40, 44).lineStyle(1, 0xffe14d, 1).strokeRect(21, 33, W - 42, 42);
    this.signText = label(this, 30, 40, '', { wrap: W - 60, stroke: null, depth: 881, spacing: 3 }).setVisible(false);
    this.prompt = label(this, 0, 0, '', { ox: 0.5, oy: 1, fixed: false, color: '#ffe14d', depth: 60, align: 'center' }).setVisible(false);
    this.muteKey = this.input.keyboard.addKey('M'); this.escKey = this.input.keyboard.addKey('ESC'); this.pauseKey = this.input.keyboard.addKey('BACKSPACE');
    // challenge mode: this stage's clock (it carries on from level to level inside one stage)
    this.clockKey = G.mode === 'challenge' ? CLOCK_OF[this.levelId] : null; this.clockTxt = null; this.clockBeep = 0;
    if (this.levelId === 'hub') G.clockStage = null;
    if (this.clockKey) {
      if (G.clockStage !== this.clockKey) { G.clockStage = this.clockKey; G.clock = LIMITS[this.clockKey]; }
      this.clockTxt = label(this, W / 2 + 16, 7, '', { ox: 0.5 });
      this.paintClock();
    }
    this.tapped = false; this.input.on('pointerdown', () => { this.tapped = true; });
    this.numKeys = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'].map((k) => this.input.keyboard.addKey(k));

    this.updateZone(true);
    if (L.init) L.init(this); // a level's own machines and displays (the spaceship, the teleporter)
    if (L.save !== false) { G.level = this.levelId; if (!this.useCp) G.cp = null; saveGame(); }
    if (L.onStart && !this.useCp) this.time.delayedCall(450, () => L.onStart(this));
    if (this.levelId === 'hub' && G.won) { G.won = false; this.time.delayedCall(2900, () => this.celebrate()); } // after the Door World's own title has faded
    this.events.once('shutdown', () => { this.input.keyboard.removeAllKeys(true); Chip.cancelJingle(); });
    window.__tj = this; window.__G = G; // handy for testing in the browser console
  }

  // ------------------------------------------------------------ building things from the level list
  spawnEnt(e) {
    const x = e.x * TS + 8, y = e.y * TS;
    const stack = (group, tex, n, each) => { const out = []; for (let i = 0; i < n; i++) { const s = group.create(x, y - 8 - i * TS, tex); s.setDepth(8); each(s); out.push(s); } return out; };
    if (KINDS[e.type]) { const en = new Enemy(this, x, y, e.type); en.isEnemy = true; this.enemies.add(en); return; }
    switch (e.type) {
      case 'gem': { const g = this.pickups.create(x, y + 8, 'gem'); g.kind = 'gem'; g.setDepth(9).play({ key: 'gem_spin', startFrame: Math.floor(e.x) % 2 }); break; }
      case 'heart': { const h = this.pickups.create(x, y + 8, 'heart', 0); h.kind = 'heart'; h.setScale(2).setDepth(9).refreshBody(); break; }
      case 'key': { if (G.flags.key) break; const k = this.pickups.create(x, y + 6, 'key'); k.kind = 'key'; k.setDepth(9); break; }
      case 'flag': this.flags.push({ x, y, on: false, spr: this.add.image(x, y, 'flag', 0).setOrigin(0.5, 1).setDepth(7) }); break;
      case 'crate': stack(this.solids, 'crate', e.h || 1, (s) => { s.weak = 'fire'; s.kind = 'crate'; }); break;
      // a wall that only one hero's power can clear away
      case 'wall': stack(this.solids, e.tex, e.h || 3, (s) => { s.weak = e.weak; s.tip = e.tip; s.kind = 'wall'; if (e.tint) s.setTint(e.tint); if (e.anim) s.play({ key: e.anim, startFrame: Math.floor(Math.random() * 2) }); }); break;
      // something that hurts to touch and can't be put out (laser bars)
      case 'hazard': stack(this.fires, e.tex || 'laserbar', e.h || 1, (s) => { s.play(e.anim || 'laserbar_hum'); s.douse = false; s.body.setSize(6, 16).setOffset(5, 0); }); break;
      case 'sprout': { const z = this.add.zone(x, y - 14, 14, 28); this.physics.add.existing(z, true); this.sprouts.add(z);
        z.spr = this.add.sprite(x, y, 'sprout', 0).setOrigin(0.5, 1).setDepth(6).play('sprout_glow'); z.grow = { tx: e.x, ty: e.y, n: e.h || 3 }; break; }
      case 'ghost': { const gh = { x: x + (e.w - 1) * 8, y, tx: e.x, ty: e.y, w: e.w || 2, shown: false, hints: [] };
        for (let i = 0; i < gh.w; i++) { const sp = this.add.image(x + i * TS, y + 3, 'sparkle').setDepth(6).setAlpha(0.25).setTint(0xbfd8ff); this.tweens.add({ targets: sp, alpha: 0.05, duration: 700 + i * 90, yoyo: true, repeat: -1 }); gh.hints.push(sp); }
        this.ghosts.push(gh); break; }
      case 'npc': { const s = this.add.sprite(x, y, e.tex, e.frame || 0).setOrigin(0.5, 1).setDepth(e.depth ?? 12).setFlipX(!!e.flip).setScale(e.scale || 1); if (e.anim) s.play(e.anim); if (e.id) this.npcs[e.id] = s; break; }
      case 'firewall': stack(this.fires, 'firewall', e.h || 1, (s) => { s.play({ key: 'fire_burn', startFrame: Math.floor(Math.random() * 2) }); s.body.setSize(8, 16).setOffset(4, 0); }); break;
      case 'spikydoor': if (!G.flags.door) this.doorParts = stack(this.solids, 'spikydoor', e.h || 3, (s) => { s.kind = 'spiky'; }); this.doorAt = { x, y, h: e.h || 3 }; break;
      case 'sign': this.add.image(x, y, 'signpost').setOrigin(0.5, 1).setDepth(6); this.signs.push({ x, y, text: e.text }); break;
      case 'deco': { const s = this.add.sprite(x, y, e.tex, e.frame || 0).setOrigin(0.5, 1).setDepth(e.depth ?? 3).setScale(e.scale || 1).setFlipX(!!e.flip).setVisible(!e.hidden); if (e.anim) s.play(e.anim); if (e.tint) s.setTint(e.tint); if (e.alpha !== undefined) s.setAlpha(e.alpha); if (e.id) this.npcs[e.id] = s; break; }
      case 'door': if (!e.hidden) this.add.image(x, y, 'door_' + e.kind).setOrigin(0.5, 1).setDepth(4); this.interacts.push({ x, y, prompt: e.prompt, fn: e.fn, id: e.id }); break;
      case 'touch': this.touches.push({ x, y: y - 12, r: e.r || 18, tall: e.tall, once: e.once !== false, cool: e.cool, fn: () => e.fn(this) }); break;
      case 'trigger': this.triggers.push({ x: e.x * TS, fn: e.fn, done: false }); break;
      case 'flower': { const f = this.add.image(x, y, 'flower').setOrigin(0.5, 1).setDepth(6);
        this.touches.push({ x, y: y - 8, r: 14, once: true, fn: () => { Chip.sfx('star'); this.burst(f.x, f.y - 12, { tints: RAINBOW, n: 20, speed: 120, life: 600, grav: 60 }); } }); break; }
      case 'guard': { const s = this.add.sprite(x, y, 'blob', 0).setOrigin(0.5, 1).setDepth(7).play('blob_walk'); this.guard = s;
        if (!e.returning) this.touches.push({ x, y: y - 12, r: 16, cool: 4, fn: () => this.say1('blob', 'Hey! Watch it!') }); break; }
      case 'pedestal': { this.add.image(x, y, 'pedestal').setOrigin(0.5, 1).setDepth(6); this.pedestal = { x, y: y - 12 };
        this.touches.push({ x, y: y - 14, r: 16, cool: 4, fn: () => (e.returning ? this.placeStar() : this.say1('blob', "Hey! Don't touch that!")) }); break; }
      case 'cage': { const c = this.add.image(x, y, 'cage', hasPets() ? 1 : 0).setOrigin(0.5, 1).setDepth(9);
        if (!hasPets()) {
          const pets = [this.add.sprite(x - 8, y - 12, 'dragon', 0).setOrigin(0.5, 1).setDepth(8).play('dragon_fly'), this.add.sprite(x + 8, y, 'axolotl', 0).setOrigin(0.5, 1).setDepth(8).play('axolotl_walk')];
          this.touches.push({ x, y: y - 12, r: 26, tall: true, once: true, fn: () => this.rescuePets(c, pets) }); // jumping over the cage still frees the pets
        } break; }
      case 'boss': { this.arena = e.arena; this.bossDef = e;
        const a = { x0: e.arena[0] * TS, x1: e.arena[1] * TS, floor: e.arena[2] * TS };
        if (!G.flags.boss) this.boss = new Boss(this, x, y, a, e.kind || 'mischief');
        else if (!G.flags.prize && e.prize) this.time.delayedCall(600, () => e.prize(this, (a.x0 + a.x1) / 2, a.floor)); // beaten before, but the prize was never picked up
        break; }
    }
  }

  buildFollowers() {
    this.followers.forEach((f) => f.spr.destroy());
    this.followers = [];
    const h0 = this.heroes[0], h1 = this.heroes[1] || h0, one = G.players === 1;
    // friends on the ground run and jump with bodies of their own
    const walker = (owner, kind, tex, gap) => { const s = new Buddy(this, owner, kind, tex, gap); this.buddies.add(s); this.followers.push({ spr: s, kind, owner }); return s; };
    // friends in the air glide along beside their hero
    const flyer = (owner, kind, spr, off, up, bob) => this.followers.push({ spr: spr.setOrigin(0.5, 1).setDepth(17), kind, owner, off, up, bob });
    if (this.L.noFollow) return; // everyone is at their own post
    // every hero on the team who is not being played runs along behind, one after another
    const playing = this.heroes.map((h) => h.heroId);
    let gap = 20;
    G.heroes.filter((id) => !playing.includes(id)).forEach((id) => { walker(h0, 'hero', 'hero_' + id, gap).setHero(id); gap += 13; });
    if (hasPets()) {
      flyer(h0, 'dragon', this.add.sprite(h0.x - 26, h0.y - 24, 'dragon', 0).play('dragon_fly'), 28, 24, 5);
      walker(h1, 'axolotl', 'axolotl', one ? gap + 6 : 22).play('axolotl_walk');
    }
    if (this.L.star && !this.starPlaced) flyer(h0, 'star', this.add.sprite(h0.x - 14, h0.y - 34, 'lightstar', 0).play('lightstar_glow').setScale(1.5), 14, 34, 4);
    const c = this.L.carry && this.L.carry(); // a treasure the team is carrying in this stage (a spark star, a seed)
    if (c) flyer(h0, 'star', this.add.sprite(h0.x - 14, h0.y - 34, c.tex, 0).play(c.anim).setScale(1.5), 14, 34, 4);
  }

  // ------------------------------------------------------------ every frame
  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.034);
    this.t += dt;
    if (Phaser.Input.Keyboard.JustDown(this.muteKey)) { G.muted = Chip.toggleMute(); saveMuted(); }
    { const a = Phaser.Input.Keyboard.JustDown(this.pauseKey), b = Touch.just('pause'); if ((a || b) && !this.leaving) return this.pauseGame(); }
    if (Phaser.Input.Keyboard.JustDown(this.escKey) && !this.leaving) { saveGame(); this.leaving = true; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => this.scene.start('Title')); }
    // only ask for the "next" press while a conversation is open, or it would use up jump and power presses
    const tap = this.clicked();
    this.dialog.update(dt, this.dialog.active ? (this.input0.okJust() || tap) : false);
    Touch.setDim(this.dialog.active);
    const heroes = this.heroes;
    const num = this.numKeys.map((k) => Phaser.Input.Keyboard.JustDown(k)).indexOf(true); // 1 to 9 pick a hero straight away
    if (num >= 0) { if (this.L.pick) this.L.pick(this, num, heroes[0]); else if (G.heroes[num]) this.pickHero(heroes[0], G.heroes[num]); }
    if (!this.paused) {
      heroes.forEach((h) => { h.tick(dt); this.checkHazards(h); });
      this.updateShots(dt);
      this.updateWorld(dt);
      if (G.players === 2) this.keepTogether();
      if (this.L.tick) this.L.tick(this, dt);
      if (this.clockKey && !this.leaving && !this.dialog.active) this.tickClock(dt);
    } else heroes.forEach((h) => { h.rest(dt); this.checkHazards(h); }); // the story is talking: everyone lands and waits
    this.updateFollowers(dt);
    // camera target
    const h0 = heroes[0], h1 = heroes[1];
    const tx = h1 ? (h0.x + h1.x) / 2 : h0.x + h0.facing * 22, ty = (h1 ? (h0.y + h1.y) / 2 : h0.y) - 12 + (h0.g < 0 ? 62 : 0); // on the ceiling, look down at the room
    this.camT.x += (tx - this.camT.x) * 0.1; this.camT.y = ty;
    const cam = this.cameras.main;
    for (const set of Object.values(this.bgSets)) set.layers.forEach((l) => { l.tilePositionX = Math.round(cam.scrollX * l.f); });
    this.updateZone(false);
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) this.toast.setVisible(false); }
    this.hintT -= dt;
  }
  /** Backspace, or the corner button on a touch screen: everything stands still until the player comes back. */
  pauseGame() {
    Chip.sfx('select');
    this.events.once('resume', () => this.input.keyboard.resetKeys()); // a key let go during the pause must not stay "held"
    this.scene.launch('Pause'); this.scene.pause();
  }
  // ------------------------------------------------------------ challenge mode: the clock
  paintClock() {
    const low = G.clock <= 30;
    this.clockTxt.setText('TIME ' + clockText(G.clock)).setColor(low ? (Math.floor(this.t * 4) % 2 ? '#ff3b5c' : '#ffffff') : '#ffe14d');
  }
  tickClock(dt) {
    const before = Math.ceil(G.clock);
    G.clock -= dt;
    const now = Math.ceil(G.clock);
    if (now !== before) {
      if (now === 60) this.say2('ONE MINUTE LEFT!', 2);
      if (now === 30) this.say2('30 SECONDS! HURRY!', 2);
      if (now <= 10 && now > 0) Chip.sfx('text'); // the last ten seconds tick
    }
    this.paintClock();
    if (G.clock <= 0) this.timeUp();
  }
  timeUp() {
    if (this.leaving) return;
    this.leaving = true; this.setPaused(true); Chip.stop(); Chip.sfx('hurt');
    this.cameras.main.shake(200, 0.01); this.banner("TIME'S UP!");
    this.time.delayedCall(1500, () => this.cameras.main.fadeOut(500));
    this.time.delayedCall(2050, () => this.scene.start('GameOver', { level: this.clockKey, timeUp: true })); // the whole stage starts again with a full clock
  }
  /** True once for each tap or click on the picture (taken from the event, so even the quickest tap counts). */
  clicked() { const d = !!this.tapped; this.tapped = false; return d; }

  updateWorld(dt) {
    const heroes = this.heroes;
    // checkpoints
    for (const f of this.flags) {
      if (f.on) continue;
      if (heroes.some((h) => Math.abs(h.x - f.x) < 14 && h.y < f.y + 40 && h.y > f.y - 130)) { // jumping or floating over a flag still counts
        this.flags.forEach((o) => { o.on = false; o.spr.setFrame(0); });
        f.on = true; f.spr.setFrame(1); G.cp = { x: f.x, y: f.y }; G.hearts = 3; this.hud.refresh(); saveGame();
        Chip.sfx('checkpoint'); this.burst(f.x, f.y - 20, { tints: [0xffd23f, 0xffffff, 0x2f5fe0], n: 14, speed: 90, life: 500, grav: 80 });
        this.say2('CHECKPOINT!');
      }
    }
    // things that happen when you walk past a spot
    for (const tr of this.triggers) if (!tr.done && heroes.some((h) => h.x >= tr.x)) { tr.done = true; tr.fn(this); }
    // things that happen when you touch them
    for (const tc of this.touches) {
      if (tc.wait > 0) { tc.wait -= dt; continue; }
      if (tc.gone) continue;
      if (heroes.some((h) => Math.abs(h.x - tc.x) < tc.r && (tc.tall ? h.y < tc.y + 60 && h.y > tc.y - 130 : Math.abs(h.y - 12 - tc.y) < tc.r + 6))) { if (tc.once) tc.gone = true; tc.wait = tc.cool || 0; tc.fn(); }
    }
    // signs and doors
    let sign = null, door = null;
    for (const s of this.signs) if (heroes.some((h) => Math.abs(h.x - s.x) < 20 && Math.abs(h.y - s.y) < 24)) sign = s;
    for (const d of this.interacts) if (heroes.some((h) => Math.abs(h.x - d.x) < 16 && Math.abs(h.y - d.y) < 20)) door = d;
    this.signBox.setVisible(!!sign); this.signText.setVisible(!!sign);
    if (sign && this.signText.text !== sign.text) this.signText.setText(sign.text);
    this.prompt.setVisible(!!door);
    if (door) this.prompt.setText(door.prompt + (Touch.enabled ? '\nTAP GO' : '\n▼')).setPosition(door.x, door.y - 40 + Math.sin(this.t * 6) * 2);
    this.nearDoor = door; Touch.setGo(!!door);
    if (this.boss && this.arena && heroes.some((h) => h.x >= (this.arena[0] + 4) * TS && h.x <= (this.arena[1] + 1) * TS)) this.bossStart(); // only inside the arena itself: other rooms can lie further right
    if (this.guard) this.guard.setFlipX(heroes[0].x < this.guard.x);
  }
  interact(h) { if (this.nearDoor && !this.paused && !this.leaving) { Chip.sfx('door'); this.nearDoor.fn(this, h); } } // `h`: the hero whose player pressed the button

  updateFollowers(dt) {
    for (const f of this.followers) {
      const s = f.spr, o = f.owner;
      if (s.tick) { s.tick(dt); continue; }
      const [tx, ty] = this.hoverSpot(f), k = 1 - Math.exp(-dt * 6);
      if (Math.abs(tx - s.x) + Math.abs(ty - s.y) > 260) s.setPosition(tx, ty);
      else s.setPosition(s.x + (tx - s.x) * k, s.y + (ty - s.y) * k);
      s.setFlipX(Math.abs(tx - s.x) > 6 ? tx < s.x : o.flipX);
    }
  }
  hoverSpot(f) { const o = f.owner; return [o.x - o.facing * f.off, o.y - f.up * (o.g || 1) + Math.sin(this.t * f.bob) * 3]; }
  snapFollowers() {
    this.followers.forEach((f) => { if (f.spr.warp) f.spr.warp(f.owner.x - 10, f.owner.y); else f.spr.setPosition(...this.hoverSpot(f)); });
  }

  updateShots(dt) {
    this.shots.getChildren().slice().forEach((s) => {
      s.life -= dt;
      if (s.kind === 'water') s.body.setVelocityY(Math.sin(this.t * 12 + s.seed) * 26);
      if (s.spin) s.angle += 620 * dt;
      if (s.kind === 'ice') { // freeze any water or magma underneath as it flies
        const tx = Math.floor(s.x / TS); let ty = Math.floor(s.y / TS);
        for (let i = 0; i < 4; i++, ty++) { const t = this.layer.getTileAt(tx, ty); if (!t) continue; if (LIQUID.includes(t.index)) this.freeze(tx, ty); break; }
      }
      if (s.life <= 0) this.popShot(s);
    });
    this.orbs.getChildren().slice().forEach((o) => { o.life -= dt; if (o.life <= 0) this.popOrb(o); });
  }

  keepTogether() {
    const [a, b] = this.heroes;
    if (Math.abs(a.x - b.x) > 330 || Math.abs(a.y - b.y) > 240) {
      const back = (a.x < b.x) !== !!this.L.left ? a : b, front = back === a ? b : a; // (a level that runs right to left says so)
      back.place(front.safe.x, front.safe.y); back.invuln = 1.2;
      Chip.sfx('pop'); this.burst(back.x, back.y - 12, { tints: [0x9fe8ff, 0xffffff], n: 12, speed: 80, life: 400, grav: 0 });
    }
  }

  // ------------------------------------------------------------ zones: backdrop, music, weather, title
  updateZone(first) {
    const x = this.heroes[0].x / TS;
    const z = this.L.zones.find((q) => x >= q.x0 && x < q.x1);
    if (!z || z === this.zone) return;
    const old = this.zone; this.zone = z;
    const next = this.bgSet(z.bg);
    for (const [k, set] of Object.entries(this.bgSets)) {
      const on = k === z.bg;
      set.all.forEach((o) => { this.tweens.killTweensOf(o); if (first) o.setAlpha(on ? 1 : 0); else this.tweens.add({ targets: o, alpha: on ? 1 : 0, duration: 700 }); });
    }
    this.cameras.main.setBackgroundColor(BG[z.bg].sky[2]);
    if (!(this.boss && this.boss.fight)) Chip.play(z.music);
    if (this.weather) { this.weather.destroy(); this.weather = null; }
    if (z.weather === 'snow') this.weather = this.add.particles(0, 0, 'px', { x: { min: 0, max: W + 40 }, y: -4, speedY: { min: 22, max: 48 }, speedX: { min: -22, max: 4 }, lifespan: 6000, frequency: 70, scale: { min: 0.5, max: 1 }, alpha: 0.9 });
    if (z.weather === 'rain') this.weather = this.add.particles(0, 0, 'px', { x: { min: 0, max: W + 80 }, y: -6, speedY: 300, speedX: -70, lifespan: 900, frequency: 14, scaleX: 0.5, scaleY: 3, tint: 0x9fb8ff, alpha: 0.6 });
    if (z.sparkle) this.weather = this.add.particles(0, 0, 'sparkle', { x: { min: 0, max: W }, y: { min: 0, max: H - 40 }, lifespan: 1100, frequency: 45, scale: { start: 0, end: 1.2, ease: 'Sine.easeInOut', yoyo: true }, tint: RAINBOW, speedY: { min: -12, max: 6 } });
    if (this.weather) this.weather.setScrollFactor(0).setDepth(70);
    if (z.title && (first || old)) this.banner(z.title, z.sub);
    next.all.forEach(() => 0);
  }
  bgSet(key) {
    if (this.bgSets[key]) return this.bgSets[key];
    const spec = BG[key], all = [], layers = [];
    all.push(this.add.image(0, 0, 'bg_' + key + '_sky').setOrigin(0).setScrollFactor(0).setDepth(-100).setAlpha(0));
    spec.layers.forEach((l, i) => {
      const ts = this.add.tileSprite(0, 0, W, H, 'bg_' + key + '_' + i).setOrigin(0).setScrollFactor(0).setDepth(-99 + i).setAlpha(0);
      ts.f = l.f; all.push(ts); layers.push(ts);
    });
    return (this.bgSets[key] = { all, layers });
  }
  banner(title, sub) {
    const big = label(this, W / 2, 92, title, { ox: 0.5, oy: 0.5, size: 16, color: '#ffffff', thick: 5, depth: 890 }).setAlpha(0);
    const small = label(this, W / 2, 74, sub || '', { ox: 0.5, oy: 0.5, color: '#ffe14d', depth: 890 }).setAlpha(0);
    this.tweens.add({ targets: [big, small], alpha: 1, duration: 350, hold: 1700, yoyo: true, onComplete: () => { big.destroy(); small.destroy(); } });
  }
  say2(text, secs = 2) { this.toast.setText(text).setVisible(true); this.toastT = secs; }
  say1(whoId, text) { if (!this.dialog.active) this.dialog.say([{ who: whoId, text }]); }
  /** Stops the action while the story talks. Bodies keep moving, so anyone in the air still lands. */
  setPaused(v) {
    this.paused = v;
    if (v) { this.shots.getChildren().slice().forEach((s) => this.popShot(s)); this.orbs.getChildren().slice().forEach((o) => this.popOrb(o)); }
  }
  hint(text) { if (this.hintT <= 0) { this.hintT = 4; this.say2(text, 3.5); } }

  // ------------------------------------------------------------ effects
  burst(x, y, o = {}) {
    const life = o.life || 400;
    const e = this.add.particles(x, y, o.tex || 'px', {
      speed: { min: (o.speed || 80) * 0.3, max: o.speed || 80 }, angle: { min: 0, max: 360 }, lifespan: { min: life * 0.6, max: life },
      gravityY: o.grav ?? 200, tint: o.tints || [0xffffff], scale: { start: o.scale || 1, end: 0 }, emitting: false,
    }).setDepth(o.depth || 40);
    e.explode(o.n || 10);
    this.time.delayedCall(life + 120, () => e.destroy());
  }
  celebrate() {
    Chip.sfx('star');
    for (let i = 0; i < 6; i++) this.time.delayedCall(i * 220, () => this.burst(this.cameras.main.scrollX + 40 + Math.random() * (W - 80), this.cameras.main.scrollY + 30 + Math.random() * 60, { tints: RAINBOW, n: 26, speed: 150, life: 1100, grav: 120, scale: 1.5 }));
    this.banner('YOU WON!', 'STAGE CLEAR');
  }

  // ------------------------------------------------------------ powers
  usePower(h) {
    if (this.paused) return;
    if (this.L.onPower && this.L.onPower(this, h)) return; // the power went into a machine
    const kind = h.def.power, dir = h.facing, strong = hasPets(), g = h.g || 1;
    if (kind === 'animal') { const f = h.morph(); if (f) { Chip.sfx('swap'); this.say2(MORPH_TIP[f], 2.4); } return; }
    if (kind === 'light') { h.cool = 0.7; return this.flash(h); }
    if (kind === 'wind' && !h.onFloor && h.airBoost) { // a gust under his feet lifts Gust higher
      h.airBoost = false; h.body.setVelocityY(-255 * g);
      this.burst(h.x, h.y, { tints: [0xe8dcff, 0xffffff], n: 8, speed: 70, life: 300, grav: 0 });
    }
    this.shoot(h, kind);
  }
  /** Send a shot of one kind flying from a hero. */
  shoot(h, kind) {
    const dir = h.facing, strong = hasPets(), g = h.g || 1;
    const d = SHOTS[kind];
    const s = this.physics.add.sprite(h.x + dir * 12, h.y - 13 * g, d.tex, 0).setDepth(22);
    s.isShot = true; s.kind = kind; s.seed = Math.random() * 6; s.pierce = !!d.pierce; s.spin = !!d.spin; s.hitList = []; s.pop = d.pop;
    s.body.allowGravity = false; s.body.setSize(8, 8);
    if (d.anim) s.play(d.anim);
    if (d.flip) s.setFlipX(dir < 0);
    if (d.grav) s.body.setAccelerationY(d.grav * g);
    s.life = d.life * (strong ? 1.3 : 1);
    s.body.setVelocity(dir * d.v, (d.vy || 0) * g);
    if (strong) s.setScale(1.3);
    Chip.sfx(d.sfx);
    this.shots.add(s);
  }
  popShot(s) {
    if (!s.active) return;
    this.burst(s.x, s.y, { tints: s.pop || [0xffffff], n: 5, speed: 50, life: 220, grav: 0 });
    s.destroy();
  }
  /** Shine's power: a burst of light all around. It hurts creatures, pops enemy shots and shows hidden moon bridges. */
  flash(h) {
    const x = h.x, y = h.y - 12 * (h.g || 1), R = hasPets() ? 96 : 80;
    Chip.sfx('light');
    const ring = this.add.circle(x, y, 8, 0xfffbd0, 0.5).setDepth(39);
    this.tweens.add({ targets: ring, radius: R, alpha: 0, duration: 320, onComplete: () => ring.destroy() });
    this.burst(x, y, { tex: 'sparkle', tints: [0xffffff, 0xffe94d], n: 14, speed: 170, life: 380, grav: 0 });
    this.enemies.getChildren().slice().forEach((e) => { if (!e.dead && e.stun <= 0 && Math.hypot(e.x - x, e.y - 8 - y) < R) e.hit('light', x); });
    this.orbs.getChildren().slice().forEach((o) => { if (Math.hypot(o.x - x, o.y - y) < R) this.popOrb(o); });
    const b = this.boss;
    if (b && b.fight && !b.dead && Math.hypot(b.x - x, b.y - b.c.cy - y) < R + 24) b.hit('light');
    this.ghosts.forEach((gh) => { if (!gh.shown && Math.abs(gh.x - x) < 170 && Math.abs(gh.y - y) < 120) this.showGhost(gh); });
  }
  showGhost(gh) {
    gh.shown = true; gh.hints.forEach((o) => o.destroy());
    for (let i = 0; i < gh.w; i++) { const t = this.layer.putTileAt(T.MOONP, gh.tx + i, gh.ty); t.setCollision(false, false, true, false); this.burst((gh.tx + i) * TS + 8, gh.ty * TS + 4, { tex: 'sparkle', tints: [0xffffff, 0xbfd8ff], n: 4, speed: 40, life: 400, grav: 0 }); }
    Chip.sfx('gem');
  }
  /** Icy's power turns a tile of water or magma into ice that is safe to walk on. */
  freeze(tx, ty) {
    this.layer.putTileAt(T.ICE, tx, ty); Chip.sfx('ice');
    this.burst(tx * TS + 8, ty * TS + 2, { tints: [0xffffff, 0x9fe8ff], n: 5, speed: 40, life: 300, grav: -40 });
  }
  /** Plant Woman's power makes a sprout shoot up into a vine with leaves to climb. */
  growSprout(z) {
    if (z.done) return;
    z.done = true; Chip.sfx('grow');
    const { tx, ty, n } = z.grow, x = tx * TS + 8;
    for (let i = 1; i <= n; i++) this.time.delayedCall(i * 140, () => {
      const row = ty - i * 2, c0 = i % 2 ? tx : tx - 1;
      this.add.image(x, (row + 2) * TS, 'stem').setOrigin(0.5, 1).setDepth(4).setScale(1, 2);
      [c0, c0 + 1].forEach((c) => { const t = this.layer.putTileAt(T.LEAF, c, row); t.setCollision(false, false, true, false); });
      this.burst(c0 * TS + 16, row * TS + 4, { tints: [0x4fc23a, 0x9af07a, 0xff7ab8], n: 8, speed: 60, life: 350, grav: 40 });
    });
  }
  /** A wall, crate or door that the right power clears away, together with everything stacked with it. */
  breakWall(c) {
    if (c.burning) return; c.burning = true;
    const fx = WALL_FX[c.weak] || WALL_FX.fire, slow = c.weak === 'fire';
    if (slow) c.setTint(0xff7a1c);
    Chip.sfx(fx.sfx);
    this.burst(c.x, c.y, { tints: fx.tints, n: 10, speed: 70, life: 380, grav: slow ? -120 : 40 });
    this.time.delayedCall(slow ? 260 : 90, () => { if (!c.active) return; this.burst(c.x, c.y, { tints: fx.tints, n: 8, speed: 60, life: 350 }); c.destroy(); });
    this.time.delayedCall(slow ? 120 : 50, () => this.solids.getChildren().forEach((o) => { if (o.active && o.weak === c.weak && !o.burning && Math.abs(o.x - c.x) < 2 && Math.abs(o.y - c.y) < 18) this.breakWall(o); }));
  }
  douse(f) {
    if (!f.active) return;
    Chip.sfx('splash');
    this.fires.getChildren().slice().forEach((o) => { if (o.active && o.douse !== false && Math.abs(o.x - f.x) < 2 && Math.abs(o.y - f.y) < 100) { this.burst(o.x, o.y, { tints: [0xffffff, 0xcfe8ff], n: 8, speed: 50, life: 600, grav: -90 }); o.destroy(); } });
  }
  fireOrb(x, y, tx, ty, speed, tint) {
    const o = this.physics.add.sprite(x, y, tint ? 'orb2' : 'orb', 0).setDepth(21).play(tint ? 'orb2_fly' : 'orb_fly');
    if (tint) o.setTint(tint);
    o.isOrb = true; o.life = 5; o.body.allowGravity = false; o.body.setSize(8, 8); o.pop = tint ? [tint, 0xffffff] : [0xe62ad9, 0xffb0f8];
    const d = Math.hypot(tx - x, ty - y) || 1;
    o.body.setVelocity(((tx - x) / d) * speed, ((ty - y) / d) * speed);
    this.orbs.add(o); Chip.sfx('zap');
  }
  popOrb(o) { if (!o.active) return; this.burst(o.x, o.y, { tints: o.pop, n: 6, speed: 60, life: 260, grav: 0 }); o.destroy(); }
  dropGem(x, y) { const g = this.pickups.create(x, y, 'gem'); g.kind = 'gem'; g.setDepth(9).play('gem_spin'); }
  /** A treasure to pick up; `fn(scene)` runs when a hero touches it. */
  dropItem(x, y, tex, anim, fn) {
    const s = this.pickups.create(x, y, tex, 0); s.kind = 'item'; s.fn = fn;
    s.setScale(2).setDepth(9).play(anim).refreshBody();
    this.burst(x, y, { tints: [0xffe14d, 0xffffff], n: 24, speed: 140, life: 800, grav: 0 }); Chip.sfx('star');
    return s;
  }

  // ------------------------------------------------------------ touching things
  nearestHero(x, y) { let best = null, bd = 1e9; for (const h of this.heroes) { const d = Math.abs(h.x - x) + Math.abs(h.y - y); if (d < bd) { bd = d; best = h; } } return best; }
  solidAt(x, y) { const t = this.layer.getTileAtWorldXY(x, y); return !!(t && t.collideUp); }
  isSafeGround(h) {
    if (!h.onFloor) return false;
    const g = h.g || 1;
    for (const dx of [-5, 5]) { const t = this.layer.getTileAtWorldXY(h.x + dx, h.y + 3 * g); if (!t || !(g > 0 ? t.collideUp : t.collideDown) || BAD_FLOOR.includes(t.index)) return false; }
    return true;
  }
  /** Is this hero or friend somewhere that hurts: down a pit, in magma, or standing on an electric or spiky floor? */
  inHazard(o, floor) {
    if (o.y > this.Hpx + 40) return true;
    const tx = o.x / TS;
    for (const p of this.L.pits) if (tx >= p.x0 && tx < p.x1 && o.y > p.y * TS) return true;
    const g = o.g || 1;
    const inside = this.layer.getTileAtWorldXY(o.x, o.y - 3 * g);
    if (inside && LIQUID.includes(inside.index)) return true;
    if (floor) { const under = this.layer.getTileAtWorldXY(o.x, o.y + 3 * g); if (under && BAD_FLOOR.includes(under.index)) return true; }
    return false;
  }
  checkHazards(h) { if (this.inHazard(h, h.onFloor)) this.fallOut(h); }
  heroVsEnemy(h, e) {
    if (e.dead || this.paused) return;
    if (e.k.gentle) return; // a peaceful animal: it never hurts anyone
    if (e.stun > 0) { e.hp = 0; e.die(); h.body.setVelocityY(-190); return; }
    if (h.g > 0 && h.body.velocity.y > 20 && h.body.bottom <= e.body.top + 12) { e.hit('stomp'); h.body.setVelocityY(h.pad.jump() ? -300 : -210); return; }
    if (h.form && (FRIENDS[h.form] || []).includes(e.kind)) return; // Polly looks like one of them
    if (e.charm > 0) return; // charmed: a friend for now
    this.hurt(h, e.x);
  }
  heroVsBoss(h) {
    const b = this.boss;
    if (!b || b.dead || !b.fight || this.paused) return;
    if (!b.aura && h.body.velocity.y > 20 && h.body.bottom <= b.body.top + 14) { b.hit('stomp'); h.body.setVelocityY(-280); return; }
    if (b.safeT <= 0) this.hurt(h, b.x);
  }
  collect(h, p) {
    if (!p.active) return;
    if (p.kind === 'gem') {
      G.gems += 1; Chip.sfx('gem');
      if (G.gems % 50 === 0) { if (G.lives < 3) { G.lives += 1; this.say2('50 GEMS! EXTRA LIFE!'); } else { G.hearts = 3; this.say2('50 GEMS! HEARTS FULL!'); } Chip.sfx('heart'); }
    } else if (p.kind === 'heart') { if (G.hearts >= 3) return; G.hearts += 1; Chip.sfx('heart'); }
    else if (p.kind === 'key') { G.flags.key = true; Chip.sfx('key'); this.say2('YOU FOUND THE CRYSTAL KEY!', 3); saveGame(); }
    else if (p.kind === 'star') return this.gotStar(p);
    else if (p.kind === 'item') { if (this.leaving || this.paused) return; const fn = p.fn; this.burst(p.x, p.y, { tints: RAINBOW, n: 30, speed: 160, life: 900, grav: 60 }); p.destroy(); return fn(this); }
    this.burst(p.x, p.y, { tints: [0xffffff, 0x9fe8ff], n: 5, speed: 50, life: 250, grav: 0 });
    p.destroy(); this.hud.refresh();
  }

  // ------------------------------------------------------------ getting hurt, lives, game over
  hurt(h, fromX) {
    if (h.invuln > 0 || this.paused || this.leaving) return;
    G.hearts -= 1; Chip.sfx('hurt'); this.cameras.main.shake(120, 0.008); h.knock(fromX); this.hud.refresh();
    if (G.hearts <= 0) this.loseLife();
  }
  fallOut(h) {
    if (this.leaving) return;
    if (this.paused) { h.place(h.safe.x, h.safe.y); return; } // not the player's fault: just put them back
    G.hearts -= 1; Chip.sfx('hurt'); this.cameras.main.shake(120, 0.008); this.hud.refresh();
    if (G.hearts <= 0) return this.loseLife();
    h.place(h.safe.x, h.safe.y); h.invuln = 1.7; h.stun = 0.25;
    this.burst(h.x, h.y - 12, { tints: [0xffffff], n: 8, speed: 70, life: 300, grav: 0 });
  }
  loseLife() {
    G.lives -= 1; G.hearts = 0; this.hud.refresh(); this.setPaused(true); this.leaving = true;
    const cam = this.cameras.main;
    if (G.lives <= 0) {
      Chip.stop();
      this.time.delayedCall(500, () => cam.fadeOut(500));
      this.time.delayedCall(1050, () => this.scene.start('GameOver', { level: this.L.stage || this.levelId }));
      return;
    }
    Chip.sfx('explode');
    this.heroes.forEach((h) => this.burst(h.x, h.y - 12, { tints: [0xff3b5c, 0xffffff], n: 14, speed: 110, life: 500 }));
    this.time.delayedCall(450, () => cam.fadeOut(300));
    this.time.delayedCall(800, () => {
      const p = G.cp || this.spawnAt;
      this.heroes.forEach((h, i) => { h.place(p.x + i * 16, p.y); h.invuln = 2; h.stun = 0; h.body.setVelocity(0, 0); });
      this.orbs.clear(true, true); this.snapFollowers();
      if (this.boss && !this.boss.dead && (this.boss.fight || this.bossTries > 0)) this.bossReset();
      this.camT.x = p.x; this.camT.y = p.y - 12;
      G.hearts = 3; this.hud.refresh(); this.leaving = false; this.setPaused(false); cam.fadeIn(300);
    });
  }
  goto(level, spawn = 'start') {
    if (this.leaving) return;
    this.leaving = true; this.setPaused(true);
    this.cameras.main.fadeOut(350);
    this.time.delayedCall(380, () => this.scene.restart({ level, spawn }));
  }
  swapHero(h) { if (this.L.pick) return this.L.pick(this, 'next', h); const list = G.heroes; this.pickHero(h, list[(list.indexOf(h.heroId) + 1) % list.length]); }
  /** Change which hero a player is using (the SWAP button steps to the next one; the number keys and the row of faces pick one). */
  pickHero(h, next) {
    if (this.L.pick) return this.L.pick(this, next, h);
    if (this.paused || this.leaving || !h || h.heroId === next || !G.heroes.includes(next)) return;
    const cur = h.heroId, other = this.heroes[1 - h.index];
    if (other && next === other.heroId) { other.setHero(cur); G.active[other.index] = cur; } // the two players trade heroes
    else { const f = this.followers.find((q) => q.kind === 'hero' && q.spr.heroId === next); if (f) f.spr.setHero(cur); } // trade places with the friend following behind
    h.setHero(next); G.active[h.index] = next;
    if (G.players === 1) G.active[1] = cur;
    Chip.sfx('swap'); this.hud.refresh();
    if (G.heroes.length > 2) this.say2(h.def.name + ': ' + h.def.powerName, 1.2);
    this.burst(h.x, h.y - 14, { tex: 'sparkle', tints: [hex(h.def.light), 0xffffff], n: 8, speed: 70, life: 350, grav: 0 });
  }

  // ------------------------------------------------------------ story moments
  rescuePets(cage, pets) {
    G.flags.pets = true; cage.setFrame(1); pets.forEach((p) => p.destroy());
    Chip.sfx('pet'); this.burst(cage.x, cage.y - 14, { tints: RAINBOW, n: 24, speed: 130, life: 700, grav: 80 });
    this.buildFollowers(); this.snapFollowers(); saveGame();
    this.dialog.say([
      { who: 'inferno', text: 'My dragon! You are safe now, buddy!' },
      { who: 'water', text: 'My axolotl! I missed you so much!' },
      { who: 'dragon', name: 'THE PETS', text: 'With your pets beside you, your powers are stronger and reach farther!' },
    ]);
  }
  tryDoor() {
    if (!this.doorParts || G.flags.door) return;
    if (!G.flags.key) { if (this.hintT <= 0) { this.hintT = 3; Chip.sfx('tink'); this.say2('LOCKED! FIND THE CRYSTAL KEY ON MAGIC MOUNTAIN', 3); } return; }
    G.flags.door = true; Chip.sfx('door'); saveGame();
    this.doorParts.forEach((s) => { this.burst(s.x, s.y, { tints: [0x9fe8ff, 0xc8ccd6, 0x3a2a22], n: 10, speed: 90, life: 450 }); s.destroy(); });
    this.doorParts = null; this.hud.refresh(); this.say2('THE DOOR IS OPEN!');
  }
  bossStart() {
    const b = this.boss, def = this.bossDef;
    if (!b || b.fight || b.dead || G.flags.boss || this.leaving || this.dialog.active) return;
    Chip.stop(); this.bossTries += 1;
    // bring everyone inside. The way in stays open: once something is unlocked it never shuts again.
    const lead = this.heroes.reduce((a, c) => (c.x > a.x ? c : a)), inX = (this.arena[0] + 1) * TS;
    this.heroes.forEach((h) => { if (h.x < inX) h.place(lead.x - 10, lead.y); });
    const lines = this.bossTries > 1 ? def.again : def.intro;
    this.dialog.say(lines, () => { b.fight = true; Chip.play(def.music || 'boss'); this.hud.setBoss(b.hp, b.maxHp, b.c.name, b.c.color, b.c.text); });
  }
  /** The heroes lost a life in the fight: the boss starts again at full strength and waits for them to walk back in. */
  bossReset() {
    this.boss.reset(); this.hud.setBoss(0, 1);
    this.enemies.getChildren().slice().forEach((e) => { if (e.minion) e.destroy(); });
    if (this.zone) Chip.play(this.zone.music);
  }
  bossAngry(b) {
    this.say2(b.c.name + ' IS ANGRY!', 2.5);
    [b.arena.x0 + 60, b.arena.x1 - 60].forEach((x) => { const en = new Enemy(this, x, b.arena.floor - 40, b.c.minion); en.isEnemy = true; en.minion = true; this.enemies.add(en); this.burst(x, b.arena.floor - 40, { tints: [b.c.color], n: 10 }); });
  }
  bossDown(b) {
    const def = this.bossDef;
    G.flags.boss = true; Chip.stop(); this.hud.setBoss(0, 1); saveGame();
    this.orbs.clear(true, true);
    this.enemies.getChildren().slice().forEach((e) => { if (!e.dead && Math.abs(e.x - b.x) < 600) e.die(); });
    for (let i = 0; i < 6; i++) this.time.delayedCall(i * 160, () => { Chip.sfx('explode'); this.burst(b.x + Phaser.Math.Between(-14, 14), b.y - Phaser.Math.Between(4, 40), { tints: [b.c.color, 0xffe14d, 0xffffff], n: 14, speed: 130, life: 500 }); });
    this.time.delayedCall(1100, () => this.dialog.say(def.defeat, () => {
      this.tweens.add({ targets: b, alpha: 0, y: b.y - 40, duration: 700, onComplete: () => { b.shield.destroy(); b.destroy(); this.boss = null; } });
      if (this.zone) Chip.play(this.zone.music);
      def.prize(this, (b.arena.x0 + b.arena.x1) / 2, b.arena.floor);
    }));
  }

  // ------------------------------------------------------------ helpers the stages use to tell their stories
  /** Which way is down at this spot? Some rooms of the alien ship turn gravity upside down or switch it off. */
  gravAt(x) { const tx = x / TS, z = this.L.zones.find((q) => tx >= q.x0 && tx < q.x1); return (z && z.grav) || 'down'; }
  /** Fade out, move the whole team to another spawn point of this level, fade in. That spot becomes the checkpoint. */
  warpTo(name, done) {
    if (this.leaving) return;
    this.leaving = true; this.setPaused(true); Chip.sfx('warp');
    const cam = this.cameras.main;
    cam.fadeOut(320);
    this.time.delayedCall(360, () => {
      const sp = this.L.spawns[name], p = { x: sp.x * TS + 8, y: sp.y * TS };
      this.heroes.forEach((h, i) => { h.lifted = false; h.setAlpha(1); h.place(p.x + i * 16, p.y); h.body.setVelocity(0, 0); });
      this.snapFollowers();
      this.camT.x = p.x; this.camT.y = p.y - 12; cam.stopFollow(); cam.startFollow(this.camT, true, 0.16, 0.16, 0, 20);
      this.spawnAt = p; G.cp = { x: p.x, y: p.y }; saveGame();
      this.flags.forEach((o) => { o.on = false; o.spr.setFrame(0); });
      this.triggers.forEach((tr) => { if (tr.x < p.x) tr.done = true; });
      this.leaving = false; this.setPaused(false); this.updateZone(false); cam.fadeIn(320);
      if (done) this.time.delayedCall(350, () => done(this));
    });
  }
  /** A new hero joins Team Justice for good. With one player, the newest hero steps to the front. */
  joinHero(...ids) {
    const fresh = ids.filter((id) => !G.heroes.includes(id));
    if (!fresh.length) return;
    G.heroes.push(...fresh);
    if (G.players === 1) {
      const cur = G.active[0], h = this.heroes[0];
      G.active = [fresh[0], cur]; h.setHero(fresh[0]);
    }
    this.refollow(); // the new heroes line up behind
    Chip.sfx('powerup'); this.hud.refresh(); saveGame();
    this.heroes.forEach((h) => this.burst(h.x, h.y - 14, { tex: 'sparkle', tints: RAINBOW, n: 16, speed: 110, life: 600, grav: 0 }));
    this.say2((fresh.length > 1 ? `${fresh.length} NEW HEROES` : HEROES[fresh[0]].name) + ' JOINED TEAM JUSTICE!\n' + (Touch.enabled ? 'SWAP, OR TAP A HERO AT THE TOP' : G.players === 2 ? 'PRESS SWAP TO CHOOSE YOUR HERO' : 'SWAP, OR PRESS A NUMBER KEY, TO CHOOSE'), 4);
  }
  /** The end of a stage: a card, then off to the Door World. */
  win(stage, title, lines) {
    this.setPaused(true);
    if (this.clockKey) lines = [...lines, `CHALLENGE: YOU BEAT THE CLOCK WITH ${clockText(G.clock)} TO SPARE!`];
    this.dialog.showCard(title, lines, () => { G.cleared[stage] = true; G.clockStage = null; G.pets = true; G.level = 'hub'; G.cp = null; G.flags = {}; G.won = true; saveGame(); this.goto('hub'); });
  }
  /** Rebuild the friends who follow (after picking up or putting down a treasure). */
  refollow() { this.buildFollowers(); this.snapFollowers(); }

  gotStar(p) {
    if (this.leaving) return;
    p.destroy(); this.setPaused(true); G.flags.prize = true;
    G.level = 'return1'; G.cp = null; saveGame(); // quitting now carries on from the walk home, not from a stage with nothing left in it
    this.burst(p.x, p.y, { tints: RAINBOW, n: 30, speed: 160, life: 900, grav: 60 });
    Chip.jingle('clear', () => this.dialog.say([
      { who: 'water', text: 'We got the Light Star back!' },
      { who: 'inferno', text: "Great teamwork! Now let's carry it home to the Star Shrine." },
    ], () => { G.cp = null; this.goto('return1'); }));
  }
  placeStar() {
    if (this.starPlaced) return;
    this.starPlaced = true; this.setPaused(true);
    const f = this.followers.find((q) => q.kind === 'star');
    if (f) { this.followers = this.followers.filter((q) => q !== f); this.tweens.add({ targets: f.spr, x: this.pedestal.x, y: this.pedestal.y + 2, scale: 2, duration: 600, ease: 'Sine.easeOut' }); }
    this.time.delayedCall(650, () => {
      for (let i = 0; i < 5; i++) this.time.delayedCall(i * 200, () => this.burst(this.pedestal.x + Phaser.Math.Between(-60, 60), this.pedestal.y - Phaser.Math.Between(0, 50), { tints: RAINBOW, n: 24, speed: 150, life: 1000, grav: 120, scale: 1.5 }));
      Chip.jingle('clear', () => this.dialog.say([
        { who: 'blob', text: "Hey! Don't touch th... Oh! The Light Star! You brought it back! HOORAY!" },
        { who: 'inferno', text: 'The Light Star is home. Team Justice did it!' },
        { who: 'water', text: 'But our village is still empty. Everyone moved to the planet next door...' },
      ], () => this.dialog.showCard('YOU WON! STAGE 1 COMPLETE', [
        'The Light Star shines over the kingdom again.',
        `You collected ${G.gems} gems.`,
        'The adventure is not over. Walk into the Door World and choose your next door!',
        ...(this.clockKey ? [`CHALLENGE: YOU BEAT THE CLOCK WITH ${clockText(G.clock)} TO SPARE!`] : []),
      ], () => { G.cleared.stage1 = true; G.clockStage = null; G.pets = true; G.level = 'hub'; G.cp = null; G.flags = {}; G.won = true; saveGame(); this.goto('hub'); })));
    });
  }
}
