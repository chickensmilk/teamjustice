// The main scene: builds a level, runs the heroes, creatures, powers, hearts and lives.
import Phaser from 'phaser';
import { G, saveGame } from '../state.js';
import { LEVELS } from '../level/levels.js';
import { T, SOLID, ONEWAY, BG } from '../gfx/tiles.js';
import { Chip } from '../audio/chip.js';
import { makePads } from '../game/input.js';
import { Hero } from '../game/Hero.js';
import { Enemy, Boss, KINDS } from '../game/Enemy.js';
import { Buddy } from '../game/Buddy.js';
import { Hud } from '../game/Hud.js';
import { Dialog } from '../game/Dialog.js';
import { label, W, H, hex } from '../game/ui.js';
import { Touch } from '../game/touch.js';

const TS = 16;
const hasPets = () => !!(G.flags.pets || G.pets);
const RAINBOW = [0xff4d4d, 0xff9a2e, 0xffe14d, 0x4fd35a, 0x3f8cff, 0xa05cff, 0xffffff];
const who = (a, b, key) => (a[key] ? [a, b] : [b, a]);

export class Play extends Phaser.Scene {
  constructor() { super('Play'); }
  init(d) { this.levelId = d.level || G.level || 'home'; this.spawnName = d.spawn || 'start'; this.useCp = !!d.cp; }

  create() {
    const L = this.L = LEVELS[this.levelId]();
    this.paused = false; this.leaving = false; this.heroes = []; this.followers = []; this.interacts = []; this.triggers = [];
    this.touches = []; this.signs = []; this.flags = []; this.zone = null; this.bgSets = {}; this.boss = null; this.bossTries = 0;
    Touch.clear(); Touch.setGo(false); Touch.setPlay(true);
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
    this.enemies = this.add.group(); this.shots = this.add.group(); this.orbs = this.add.group(); this.buddies = this.add.group();
    L.ents.forEach((e) => this.spawnEnt(e));

    // heroes
    const input = this.input0 = makePads(this, G.players);
    const sp = this.useCp && G.cp ? G.cp : { x: L.spawns[this.spawnName].x * TS + 8, y: L.spawns[this.spawnName].y * TS };
    this.spawnAt = sp;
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
    ph.add.collider(this.shots, this.solids, (a, b) => { const [s, c] = who(a, b, 'isShot'); if (s.kind === 'fire' && c.burn) this.burnCrate(c); this.popShot(s); });
    ph.add.overlap(this.shots, this.fires, (a, b) => { const [s, f] = who(a, b, 'isShot'); if (s.kind === 'water') { this.douse(f); this.popShot(s); } });
    ph.add.overlap(this.shots, this.enemies, (a, b) => { const [s, e] = who(a, b, 'isShot'); if (e.dead || e.stun > 0 || !s.active) return; e.hit(s.kind); this.popShot(s); });
    ph.add.overlap(this.shots, this.orbs, (a, b) => { const [s, o] = who(a, b, 'isShot'); this.popShot(s); this.popOrb(o); });
    ph.add.overlap(this.heroes, this.enemies, (a, b) => { const [h, e] = who(a, b, 'isHero'); this.heroVsEnemy(h, e); });
    ph.add.overlap(this.heroes, this.fires, (a, b) => { const [h, f] = who(a, b, 'isHero'); this.hurt(h, f.x); });
    ph.add.overlap(this.heroes, this.orbs, (a, b) => { const [h, o] = who(a, b, 'isHero'); if (h.invuln <= 0) { this.hurt(h, o.x); this.popOrb(o); } });
    ph.add.overlap(this.heroes, this.pickups, (a, b) => { const [h, p] = who(a, b, 'isHero'); this.collect(h, p); });
    ph.add.collider(this.orbs, this.layer, (a, b) => this.popOrb(a.isOrb ? a : b));
    if (this.boss) {
      ph.add.overlap(this.shots, this.boss, (a, b) => { const [s] = who(a, b, 'isShot'); if (!s.active || !this.boss.fight) return; this.boss.hit(s.kind); this.popShot(s); });
      ph.add.overlap(this.heroes, this.boss, (a, b) => { const [h] = who(a, b, 'isHero'); this.heroVsBoss(h); });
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
    this.muteKey = this.input.keyboard.addKey('M'); this.escKey = this.input.keyboard.addKey('ESC');

    this.updateZone(true);
    if (L.save !== false) { G.level = this.levelId; if (!this.useCp) G.cp = null; saveGame(); }
    if (L.onStart && !this.useCp) this.time.delayedCall(450, () => L.onStart(this));
    if (this.levelId === 'hub' && G.cleared.stage1) this.time.delayedCall(500, () => this.celebrate());
    this.events.once('shutdown', () => this.input.keyboard.removeAllKeys(true));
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
      case 'crate': stack(this.solids, 'crate', e.h || 1, (s) => { s.burn = true; s.kind = 'crate'; }); break;
      case 'firewall': stack(this.fires, 'firewall', e.h || 1, (s) => { s.play({ key: 'fire_burn', startFrame: Math.floor(Math.random() * 2) }); s.body.setSize(8, 16).setOffset(4, 0); }); break;
      case 'spikydoor': if (!G.flags.door) this.doorParts = stack(this.solids, 'spikydoor', e.h || 3, (s) => { s.kind = 'spiky'; }); this.doorAt = { x, y, h: e.h || 3 }; break;
      case 'sign': this.add.image(x, y, 'signpost').setOrigin(0.5, 1).setDepth(6); this.signs.push({ x, y, text: e.text }); break;
      case 'deco': this.add.image(x, y, e.tex).setOrigin(0.5, 1).setDepth(e.depth ?? 3).setScale(e.scale || 1).setFlipX(!!e.flip); break;
      case 'door': if (!e.hidden) this.add.image(x, y, 'door_' + e.kind).setOrigin(0.5, 1).setDepth(4); this.interacts.push({ x, y, prompt: e.prompt, fn: e.fn }); break;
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
          this.touches.push({ x, y: y - 12, r: 26, once: true, fn: () => this.rescuePets(c, pets) });
        } break; }
      case 'boss': if (!G.flags.boss) { this.boss = new Boss(this, x, y, { x0: e.arena[0] * TS, x1: e.arena[1] * TS, floor: e.arena[2] * TS }); } this.arena = e.arena; break;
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
    if (one) walker(h0, 'hero', 'hero_' + G.active[1], 20).setHero(G.active[1]);
    if (hasPets()) {
      flyer(h0, 'dragon', this.add.sprite(h0.x - 26, h0.y - 24, 'dragon', 0).play('dragon_fly'), 28, 24, 5);
      walker(h1, 'axolotl', 'axolotl', one ? 38 : 22).play('axolotl_walk');
    }
    if (this.L.star && !this.starPlaced) flyer(h0, 'star', this.add.sprite(h0.x - 14, h0.y - 34, 'lightstar', 0).play('lightstar_glow').setScale(1.5), 14, 34, 4);
  }

  // ------------------------------------------------------------ every frame
  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.034);
    this.t += dt;
    if (Phaser.Input.Keyboard.JustDown(this.muteKey)) { G.muted = Chip.toggleMute(); }
    if (Phaser.Input.Keyboard.JustDown(this.escKey) && !this.leaving) { saveGame(); this.leaving = true; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => this.scene.start('Title')); }
    // only ask for the "next" press while a conversation is open, or it would use up jump and power presses
    const tap = this.clicked();
    this.dialog.update(dt, this.dialog.active ? (this.input0.okJust() || tap) : false);
    Touch.setDim(this.dialog.active);
    const heroes = this.heroes;
    if (!this.paused) {
      heroes.forEach((h) => { h.tick(dt); this.checkHazards(h); });
      this.updateShots(dt);
      this.updateWorld(dt);
      if (G.players === 2) this.keepTogether();
    } else heroes.forEach((h) => { h.rest(dt); this.checkHazards(h); }); // the story is talking: everyone lands and waits
    this.updateFollowers(dt);
    // camera target
    const h0 = heroes[0], h1 = heroes[1];
    const tx = h1 ? (h0.x + h1.x) / 2 : h0.x + h0.facing * 22, ty = (h1 ? (h0.y + h1.y) / 2 : h0.y) - 12;
    this.camT.x += (tx - this.camT.x) * 0.1; this.camT.y = ty;
    const cam = this.cameras.main;
    for (const set of Object.values(this.bgSets)) set.layers.forEach((l) => { l.tilePositionX = Math.round(cam.scrollX * l.f); });
    this.updateZone(false);
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) this.toast.setVisible(false); }
    this.hintT -= dt;
  }
  clicked() { const p = this.input.activePointer; const d = p.isDown && !this.wasDown; this.wasDown = p.isDown; return d; }

  updateWorld(dt) {
    const heroes = this.heroes;
    // checkpoints
    for (const f of this.flags) {
      if (f.on) continue;
      if (heroes.some((h) => Math.abs(h.x - f.x) < 14 && Math.abs(h.y - f.y) < 40)) {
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
      if (heroes.some((h) => Math.abs(h.x - tc.x) < tc.r && Math.abs(h.y - 12 - tc.y) < tc.r + 6)) { if (tc.once) tc.gone = true; tc.wait = tc.cool || 0; tc.fn(); }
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
    if (this.boss && this.arena && heroes.some((h) => h.x >= (this.arena[0] + 4) * TS)) this.bossStart();
    if (this.guard) this.guard.setFlipX(heroes[0].x < this.guard.x);
  }
  interact() { if (this.nearDoor && !this.paused && !this.leaving) { Chip.sfx('door'); this.nearDoor.fn(this); } }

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
  hoverSpot(f) { const o = f.owner; return [o.x - o.facing * f.off, o.y - f.up + Math.sin(this.t * f.bob) * 3]; }
  snapFollowers() {
    this.followers.forEach((f) => { if (f.spr.warp) f.spr.warp(f.owner.x - 10, f.owner.y); else f.spr.setPosition(...this.hoverSpot(f)); });
  }

  updateShots(dt) {
    this.shots.getChildren().slice().forEach((s) => {
      s.life -= dt;
      if (s.kind === 'water') s.body.setVelocityY(Math.sin(this.t * 12 + s.seed) * 26);
      if (s.life <= 0) this.popShot(s);
    });
    this.orbs.getChildren().slice().forEach((o) => { o.life -= dt; if (o.life <= 0) this.popOrb(o); });
  }

  keepTogether() {
    const [a, b] = this.heroes;
    if (Math.abs(a.x - b.x) > 330 || Math.abs(a.y - b.y) > 240) {
      const back = a.x < b.x ? a : b, front = back === a ? b : a;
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
    const big = label(this, W / 2, 78, title, { ox: 0.5, oy: 0.5, size: 16, color: '#ffffff', thick: 5, depth: 890 }).setAlpha(0);
    const small = label(this, W / 2, 58, sub || '', { ox: 0.5, oy: 0.5, color: '#ffe14d', depth: 890 }).setAlpha(0);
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
    const kind = h.def.power, dir = h.facing, strong = hasPets();
    const tex = kind === 'fire' ? 'fireball' : kind === 'water' ? 'bubble' : 'sparkle';
    const s = this.physics.add.sprite(h.x + dir * 12, h.y - 13, tex, 0).setDepth(22);
    s.isShot = true; s.kind = kind; s.seed = Math.random() * 6; s.body.allowGravity = false;
    if (kind === 'fire') { s.play('fireball_fly'); s.setFlipX(dir < 0); s.life = strong ? 0.95 : 0.7; s.body.setVelocityX(dir * 240); Chip.sfx('fire'); }
    else if (kind === 'water') { s.life = strong ? 1.25 : 0.95; s.body.setVelocityX(dir * 160); Chip.sfx('water'); }
    else { s.setTint(hex(h.def.main)); s.life = 0.8; s.body.setVelocityX(dir * 200); Chip.sfx('zap'); }
    if (strong) s.setScale(1.3);
    s.body.setSize(8, 8);
    this.shots.add(s);
  }
  popShot(s) {
    if (!s.active) return;
    const c = s.kind === 'fire' ? [0xff9a1f, 0xffe14d] : s.kind === 'water' ? [0x9fe8ff, 0xffffff] : [0xffffff];
    this.burst(s.x, s.y, { tints: c, n: 5, speed: 50, life: 220, grav: 0 });
    s.destroy();
  }
  burnCrate(c) {
    if (c.burning) return; c.burning = true; c.setTint(0xff7a1c); Chip.sfx('burn');
    this.burst(c.x, c.y, { tints: [0xff5a1a, 0xff9a1f, 0xffe14d], n: 10, speed: 70, life: 380, grav: -120 });
    this.time.delayedCall(260, () => { if (!c.active) return; this.burst(c.x, c.y, { tints: [0x8a5318, 0x3a2208, 0xff9a1f], n: 8, speed: 60, life: 350 }); c.destroy(); });
    // the fire spreads to the crates stacked with it
    this.time.delayedCall(120, () => this.solids.getChildren().forEach((o) => { if (o.active && o.burn && !o.burning && Math.abs(o.x - c.x) < 2 && Math.abs(o.y - c.y) < 18) this.burnCrate(o); }));
  }
  douse(f) {
    if (!f.active) return;
    Chip.sfx('splash');
    this.fires.getChildren().slice().forEach((o) => { if (o.active && Math.abs(o.x - f.x) < 2 && Math.abs(o.y - f.y) < 50) { this.burst(o.x, o.y, { tints: [0xffffff, 0xcfe8ff], n: 8, speed: 50, life: 600, grav: -90 }); o.destroy(); } });
  }
  fireOrb(x, y, tx, ty, speed) {
    const o = this.physics.add.sprite(x, y, 'orb', 0).setDepth(21).play('orb_fly');
    o.isOrb = true; o.life = 5; o.body.allowGravity = false; o.body.setSize(8, 8);
    const d = Math.hypot(tx - x, ty - y) || 1;
    o.body.setVelocity(((tx - x) / d) * speed, ((ty - y) / d) * speed);
    this.orbs.add(o); Chip.sfx('zap');
  }
  popOrb(o) { if (!o.active) return; this.burst(o.x, o.y, { tints: [0xe62ad9, 0xffb0f8], n: 6, speed: 60, life: 260, grav: 0 }); o.destroy(); }
  dropGem(x, y) { const g = this.pickups.create(x, y, 'gem'); g.kind = 'gem'; g.setDepth(9).play('gem_spin'); }

  // ------------------------------------------------------------ touching things
  nearestHero(x, y) { let best = null, bd = 1e9; for (const h of this.heroes) { const d = Math.abs(h.x - x) + Math.abs(h.y - y); if (d < bd) { bd = d; best = h; } } return best; }
  solidAt(x, y) { const t = this.layer.getTileAtWorldXY(x, y); return !!(t && t.collideUp); }
  isSafeGround(h) {
    if (!h.body.blocked.down) return false;
    for (const dx of [-5, 5]) { const t = this.layer.getTileAtWorldXY(h.x + dx, h.y + 3); if (!t || !t.collideUp || t.index === T.ZAP || t.index === T.SPIKE) return false; }
    return true;
  }
  /** Is this hero or friend somewhere that hurts: down a pit, in magma, or standing on an electric or spiky floor? */
  inHazard(o, floor) {
    if (o.y > this.Hpx + 40) return true;
    const tx = o.x / TS;
    for (const p of this.L.pits) if (tx >= p.x0 && tx < p.x1 && o.y > p.y * TS) return true;
    const inside = this.layer.getTileAtWorldXY(o.x, o.y - 3);
    if (inside && inside.index === T.MAGMA) return true;
    if (floor) { const under = this.layer.getTileAtWorldXY(o.x, o.y + 3); if (under && (under.index === T.ZAP || under.index === T.SPIKE)) return true; }
    return false;
  }
  checkHazards(h) { if (this.inHazard(h, h.onFloor)) this.fallOut(h); }
  heroVsEnemy(h, e) {
    if (e.dead || this.paused) return;
    if (e.stun > 0) { e.hp = 0; e.die(); h.body.setVelocityY(-190); return; }
    if (h.body.velocity.y > 20 && h.body.bottom <= e.body.top + 12) { e.hit('stomp'); h.body.setVelocityY(h.pad.jump() ? -300 : -210); return; }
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
      if (this.boss && this.boss.fight && !this.boss.dead) this.bossReset();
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
  swapHero(h) {
    if (this.paused) return;
    const list = G.heroes;
    if (G.players === 1) {
      const cur = G.active[0], next = list[(list.indexOf(cur) + 1) % list.length];
      G.active = [next, cur]; h.setHero(next);
      const f = this.followers.find((q) => q.kind === 'hero'); if (f) f.spr.setHero(cur);
    } else {
      const other = this.heroes[1 - h.index];
      const next = list[(list.indexOf(h.heroId) + 1) % list.length];
      if (next === other.heroId) { other.setHero(h.heroId); G.active[other.index] = other.heroId; }
      h.setHero(next); G.active[h.index] = next;
    }
    Chip.sfx('swap'); this.hud.refresh();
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
    const b = this.boss;
    if (!b || b.fight || b.dead || G.flags.boss || this.leaving) return;
    Chip.stop(); this.bossTries += 1;
    // bring everyone inside. The door stays open: once it is unlocked it never shuts again.
    const lead = this.heroes.reduce((a, c) => (c.x > a.x ? c : a));
    this.heroes.forEach((h) => { if (h.x < this.doorAt.x + 30) h.place(lead.x - 10, lead.y); });
    const lines = this.bossTries > 1 ? [{ who: 'mischief', text: 'Back again, Team Justice? You will NEVER get the Light Star!' }] : [
      { who: 'mischief', text: 'Hello there.' },
      { who: 'mischief', text: 'Looking for the Light Star, Team Justice? You will have to get past ME!' },
      { who: 'water', text: 'Give it back, King Mischief!' },
    ];
    this.dialog.say(lines, () => { b.fight = true; Chip.play('boss'); this.hud.setBoss(b.hp, b.maxHp); });
  }
  /** The heroes lost a life in the fight: the king starts again at full strength and waits for them to walk back in. */
  bossReset() {
    this.boss.reset(); this.hud.setBoss(0, 1);
    this.enemies.getChildren().slice().forEach((e) => { if (e.minion) e.destroy(); });
    if (this.zone) Chip.play(this.zone.music);
  }
  bossHint() { this.hint('HIS MAGIC SHIELD BLOCKS FIRE!\nBREAK IT WITH WATER!'); }
  bossAngry(b) {
    this.say2('KING MISCHIEF IS ANGRY!', 2.5);
    [b.arena.x0 + 60, b.arena.x1 - 60].forEach((x) => { const en = new Enemy(this, x, b.arena.floor - 40, 'imp'); en.isEnemy = true; en.minion = true; this.enemies.add(en); this.burst(x, b.arena.floor - 40, { tints: [0xe62ad9], n: 10 }); });
  }
  bossDown(b) {
    G.flags.boss = true; Chip.stop(); this.hud.setBoss(0, 1);
    this.orbs.clear(true, true);
    this.enemies.getChildren().slice().forEach((e) => { if (!e.dead && Math.abs(e.x - b.x) < 600) e.die(); });
    for (let i = 0; i < 6; i++) this.time.delayedCall(i * 160, () => { Chip.sfx('explode'); this.burst(b.x + Phaser.Math.Between(-14, 14), b.y - Phaser.Math.Between(4, 40), { tints: [0xe62ad9, 0xffe14d, 0xffffff], n: 14, speed: 130, life: 500 }); });
    this.time.delayedCall(1100, () => this.dialog.say([
      { who: 'mischief', text: 'Nooo! My magic shield! This is not over, Team Justice!' },
    ], () => {
      this.tweens.add({ targets: b, alpha: 0, y: b.y - 40, duration: 700, onComplete: () => { b.shield.destroy(); b.destroy(); this.boss = null; } });
      const cx = (b.arena.x0 + b.arena.x1) / 2, s = this.pickups.create(cx, b.arena.floor - 22, 'lightstar', 0);
      s.kind = 'star'; s.setScale(2).setDepth(9).play('lightstar_glow').refreshBody();
      this.burst(cx, b.arena.floor - 22, { tints: [0x9fd0ff, 0xffffff], n: 24, speed: 140, life: 800, grav: 0 });
      Chip.sfx('star'); this.say2('THE LIGHT STAR!', 3);
    }));
  }
  gotStar(p) {
    if (this.leaving) return;
    p.destroy(); this.setPaused(true);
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
      ], () => { G.cleared.stage1 = true; G.pets = true; G.level = 'hub'; G.cp = null; G.flags = {}; saveGame(); this.goto('hub'); })));
    });
  }
}
