// The walking parts of Above the Clouds: the game scene of the first two games, plus what this story needs:
// heroes who wait at their posts, story moments, the fix-it panels of the jet, the GPS and the way to the flying part.
import Phaser from 'phaser';
import { Play } from '../scenes/Play.js';
import { G, saveGame } from '../state.js';
import { Chip } from '../audio/chip.js';
import { label, W, H } from '../game/ui.js';
import { HD } from '../gfx/px.js';
import { Touch } from '../game/touch.js';
import { JOBS, LEGS, freshStory } from './story.js';
import { stage } from '../sky3d/stage.js';
import { addTricks } from './tricks.js';
import { pauseButton, pauseWanted } from './pause3.js';

const TWO_CARD = [
  'PLAYER 1: ARROWS to move, UP to jump, DOWN for doors,',
  '      L for your power, K to change hero.',
  'PLAYER 2: A and D to move, W to jump, S for doors,',
  '      F for your power, Q to change hero.',
  'In the jet you both steer. Mend the machines with the mouse.',
];

/** The talking box of the first two games, with round corners. */
export function roundDialog(d) {
  const y = H - 62;
  d.box.clear();
  d.box.fillStyle(0x121a44, 0.95).fillRoundedRect(6, y, W - 12, 56, 9);
  d.box.lineStyle(1.5, 0xffffff, 0.95).strokeRoundedRect(7, y + 1, W - 14, 54, 8);
  d.box.lineStyle(1, 0x6f8cff, 1).strokeRoundedRect(9.5, y + 3.5, W - 19, 49, 6);
  d.name.setY(y + 5); d.text.setY(y + 18);
}

export class SkyPlay extends Play {
  create() {
    if (!G.s) G.s = freshStory();
    this.inCut = false; this.posts = {}; this.fix = null; this.over = null; this.guide = null; this.myTap = false; this.alarm = null; this.devs = {};
    this.resetTricks();
    super.create();
    this.initTricks(); // the secret tricks of the second game (see tricks.js)
    pauseButton(this); // always there, in the top right corner (see pause3.js)
    // the 3D stage draws this level: its ground, everyone in it, and a real backdrop for each of its zones
    stage.open(this, { lift: 44, hull: this.levelId === 'jet' ? [2.3, 0.3, 0.2] : null }); // (inside the jet the hull is phoenix red)
    stage.setEnvs(this.L.zones.map((z) => ({ key: z.bg, x0: z.x0 * 16, x1: z.x1 * 16, zone: z })), { floor: -this.L.spawns[this.spawnName].y * 16, w: this.Wpx, h: this.Hpx, level: this.levelId, top: (px) => this.groundTop(px) });
    this.cameras.main.setRoundPixels(false); // this game glides: the picture moves by single screen pixels (see ../hd.js)
    this.soften();
    this.input.on('pointerdown', () => { this.myTap = true; });
    this.guideTxt = label(this, W / 2 + 22, 7, '', { ox: 0.5 }).setVisible(false);
    this.syncPosts();
    const cards = [];
    if (G.players === 2 && this.registry.get('show2p')) { // the first level after the menu says who has which keys
      this.registry.set('show2p', false);
      cards.push((next) => this.dialog.showCard('TWO PLAYERS!', TWO_CARD, next));
    }
    if (!G.s.tricksSeen && !this.L.pick && !this.L.noTricks) cards.push((next) => this.trickCard(next)); // every game begins by telling its secret
    if (cards.length) { // cards come before whatever the level itself has to say
      const orig = this.L.onStart, had = !!orig && !this.useCp;
      const run = () => {
        if (this.dialog.active) return this.time.delayedCall(300, run); // (somebody is talking already: wait for them)
        const c = cards.shift();
        if (c) c(run); else if (had) orig(this);
      };
      if (had) this.L.onStart = run; else this.time.delayedCall(450, run);
    }
  }
  /** BACKSPACE, or the round button in the corner. Everything stands still, and nothing is left half pressed when the game goes on. */
  pauseGame() {
    this.tapped = false; this.myTap = false; this.lastTap = null;
    this.trickG.setVisible(false); this.trickL.forEach((l) => l.setVisible(false)); // (the pause screen writes in that corner)
    this.events.once('resume', () => { this.trickG.setVisible(true); this.calmTricks(); });
    super.pauseGame();
  }
  /** How high the ground is at a spot (3D height), or null over a gap: the backdrop builds the far ground to meet it. */
  /** Every puff of sparks also throws its colour, for a moment, on whatever stands near it. */
  burst(x, y, o = {}) {
    super.burst(x, y, o);
    if ((o.depth || 40) >= 700) return; // (sparks on the screen itself, not in the world)
    const t = (o.tints || [0xffffff])[0], n = o.n || 10;
    stage.flash(x, y, '#' + t.toString(16).padStart(6, '0'), Math.min(1.5, 0.45 + n * 0.04), 36 + (o.speed || 80) * 0.45, Math.min(0.5, (o.life || 400) / 900));
  }
  /** Shine's light fills the room. */
  flash(h) { stage.flash(h.x, h.y - 14, '#fff3b0', 2.2, 150, 0.45); return super.flash(h); }
  groundTop(px) {
    const L = this.L, tx = Math.floor(px / 16);
    if (tx < 0 || tx >= L.w) return null;
    for (let y = 0; y < L.h; y++) { const t = L.tiles[y][tx]; if (t && ![3, 16, 17, 27].includes(t)) return -y * 16; }
    return null;
  }
  /** Rounded boxes for talking and for signs, to go with the smooth pictures. */
  soften() {
    roundDialog(this.dialog);
    this.signBox.clear();
    this.signBox.fillStyle(0x121a44, 0.93).fillRoundedRect(20, 32, W - 40, 44, 8);
    this.signBox.lineStyle(1.2, 0xffe14d, 1).strokeRoundedRect(21, 33, W - 42, 42, 7);
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.034), cam = this.cameras.main, S = HD.s;
    // the pause comes first, and it works all the time: while somebody talks, in the middle of a story moment, with a
    // panel open, even while one place fades into the next. Only the short fade after a lost life makes it wait a moment.
    if (pauseWanted(this, this.pauseKey, this.leaving && (G.hearts <= 0 || G.lives <= 0))) return this.pauseGame();
    // the hero menu reads the keys before the heroes do (and shuts itself if the story begins to talk)
    if (this.pickUI) { if (this.dialog.active || this.inCut || this.fix || this.over || this.leaving) this.closePick(null); else this.tickPick(dt); } else this.lastTap = null;
    super.update(time, delta);
    if (!this.paused) { if (this.waveCool > 0) this.waveCool -= dt; this.tickWave(dt); }
    this.paintTricks();
    if (cam.roundPixels) cam.setRoundPixels(false); // (a level change or a warp turns it back on)
    for (const set of Object.values(this.bgSets)) set.layers.forEach((l) => { l.tilePositionX = Math.round(cam.scrollX * l.f * S) / S; });
    const tap = this.myTap; this.myTap = false;
    if (this.over) { this.over.wait -= dt; if (this.over.wait <= 0 && (tap || this.input0.okJust())) this.closeOver(); }
    if (this.fix) this.tickFix(dt);
    // the way to wherever the story wants you next
    const g = this.guide, h = this.heroes[0];
    this.guideTxt.setVisible(!!g && !this.dialog.active && !this.fix && !this.over && !this.inCut && !(this.boss && this.boss.fight));
    if (g) {
      const dx = g.x - h.x, text = dx < -56 ? '◀ ' + g.text : dx > 56 ? g.text + ' ▶' : '▼ ' + g.text + ' ▼';
      if (this.guideTxt.text !== text) this.guideTxt.setText(text);
      this.guideTxt.setTint(Math.floor(this.t * 3) % 2 ? 0xffe14d : 0xffffff);
    }
    if (this.alarm) this.alarm.setAlpha(0.04 + 0.05 * (1 + Math.sin(this.t * 7)));
    const b = this.boss; // Lord Mayhem shows what he is up to
    if (b && b.c.tex === 'mayhem' && !b.dead) b.play(b.dizzy > 0 ? 'mayhem_dizzy' : b.fight && b.shoot < 0.3 ? 'mayhem_cast' : 'mayhem_idle', true);
  }

  // ------------------------------------------------------------ small helpers for the levels
  /** The hero player one is using (for lines "whoever is here" says). `not`: somebody else speaks if that is them. */
  me(not) { const id = this.heroes[0].heroId; return id === not ? (not === 'inferno' ? 'water' : 'inferno') : id; }
  setGuide(x, text) { this.guide = text ? { x, text } : null; }
  /** The red blink and the hurry-up tune of an emergency on the jet. */
  setAlarm(on) {
    if (on && !this.alarm) this.alarm = this.add.rectangle(0, 0, W, H, 0xff2030, 0.08).setOrigin(0).setScrollFactor(0).setDepth(860);
    if (!on && this.alarm) { this.alarm.destroy(); this.alarm = null; }
    Chip.play(on ? 'sky_alarm' : (this.zone && this.zone.music) || 'sky_jet');
  }
  /** Off to the flying part. */
  fly(leg) {
    if (this.leaving) return;
    const s = G.s;
    if (s.leg !== leg) { s.leg = leg; s.seg = 0; }
    s.at = 'sky'; s.job = null;
    this.leaving = true; this.setPaused(true); saveGame(); Chip.sfx('sky_engine');
    this.cameras.main.fadeOut(420);
    this.time.delayedCall(450, () => this.scene.start('Fly'));
  }

  // ------------------------------------------------------------ heroes at their posts
  /** Someone to look at and talk to: a hero who is not being played. */
  actor(id, x, y, o = {}) {
    const s = this.add.sprite(x, y, 'hero_' + id, 0).setOrigin(0.5, 1).setDepth(o.depth ?? 18.5).play(id + '_idle').setFlipX(!!o.flip);
    s.heroId = id;
    return s;
  }
  /**
   * In the hangar and inside the jet nobody follows: each hero waits at a post of their own, with something to say.
   * The hero being played is not at their post, of course. `lines`: texts (or { who, text }), or a function that gives them.
   */
  post(id, x, y, lines, o = {}) {
    const a = this.actor(id, x, y, o), p = this.posts[id] = { a, x, y, talk: null };
    if (lines) {
      p.talk = { x, y, prompt: 'TALK', fn: () => {
        const ls = typeof lines === 'function' ? lines() : lines;
        a.setFlipX(this.heroes[0].x < a.x);
        this.dialog.say(ls.map((t) => (typeof t === 'string' ? { who: id, text: t } : t)));
      } };
      this.interacts.push(p.talk);
    }
    return a;
  }
  syncPosts() {
    const playing = this.heroes.map((h) => h.heroId);
    for (const [id, p] of Object.entries(this.posts)) { const on = !playing.includes(id); p.a.setVisible(on); if (p.talk) p.talk.x = on ? p.x : -9999; }
  }
  pickHero(h, next) { super.pickHero(h, next); this.syncPosts(); }

  // ------------------------------------------------------------ story moments: people who walk and talk by themselves
  /** Walk an actor, or the hero being played, along the floor to x. */
  walkTo(a, x, done, speed = 84) {
    const hero = !!a.isHero, id = a.heroId, dist = Math.abs(x - a.x);
    // the story is written for player one: player two's hero keeps them company, a step behind
    if (hero && a.index === 0 && this.heroes[1]) { const p2 = this.heroes[1], tx = x - (x >= a.x ? 16 : -16); if (Math.abs(tx - p2.x) > 24) this.walkTo(p2, tx, null, speed); }
    if (dist < 2) { if (done) done(); return; }
    if (hero) { a.lifted = true; a.body.allowGravity = false; a.body.setVelocity(0, 0); a.facing = x > a.x ? 1 : -1; }
    a.setFlipX(x < a.x); if (id) a.play(id + '_walk', true);
    this.tweens.add({ targets: a, x, duration: (dist / speed) * 1000, onComplete: () => {
      if (id) a.play(id + '_idle', true);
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
  sSay(lines) { return (next) => this.dialog.say(typeof lines === 'function' ? lines() : lines, next); }
  sWalk(who, x, speed) { return (next) => this.walkTo(typeof who === 'function' ? who() : who, typeof x === 'function' ? x() : x, next, speed); }
  sWait(ms) { return (next) => this.time.delayedCall(ms, next); }
  sDo(fn) { return (next) => { fn(); next(); }; }

  // ------------------------------------------------------------ mending things: a panel of the machine's own parts, clicked or touched
  /** Something on the screen itself (it does not move with the level). */
  ui(o, depth = 962) { return o.setScrollFactor(0).setDepth(depth); }
  /** Sparkles at a spot of the screen. */
  twinkle(x, y, tints = [0xffffff, 0xffe14d], n = 10) {
    const cam = this.cameras.main;
    this.burst(cam.scrollX + x, cam.scrollY + y, { tex: 'sparkle', tints, n, speed: 90, life: 420, grav: 0, depth: 975 });
  }
  openFix(id, done) {
    if (this.fix) return;
    const job = JOBS[id], spec = job.fix, parts = [], items = [], f = this.fix = { id, spec, parts, items, done, relapse: spec.relapse || 0, t: 0, sel: null, won: false };
    this.setPaused(true); this.prompt.setVisible(false); Touch.setGo(false);
    const add = (o, depth) => { parts.push(this.ui(o, depth)); return o; };
    const g = add(this.add.graphics(), 960);
    g.fillStyle(0x060a20, 0.62).fillRect(0, 0, W, H);
    g.fillStyle(0x1b2a63, 0.98).fillRoundedRect(40, 20, W - 80, 176, 12);
    g.lineStyle(2, 0xffd23f, 1).strokeRoundedRect(41, 21, W - 82, 174, 11);
    g.fillStyle(0x0c1338, 1).fillRoundedRect(52, 58, W - 104, 128, 8);
    add(this.add.image(64, 40, 'hero_' + job.hero, 0).setScale(0.95));
    parts.push(label(this, 82, 27, spec.title, { size: 9, color: '#ffe14d', depth: 962 }));
    const how = spec.kind === 'wipe' ? (Touch.enabled ? 'RUB EACH LENS WITH YOUR FINGER' : 'HOLD THE MOUSE BUTTON AND RUB EACH LENS')
      : spec.kind === 'match' ? (Touch.enabled ? 'TOUCH A PLUG, THEN ITS SOCKET' : 'CLICK A PLUG, THEN ITS SOCKET') : Touch.enabled ? 'TOUCH THEM!' : 'CLICK THEM WITH THE MOUSE!';
    parts.push(label(this, 82, 42, how, { color: '#bfe0ff', depth: 962, stroke: null }));
    const close = label(this, W - 62, 26, 'X', { size: 10, color: '#ff9a9a', depth: 964 });
    close.setInteractive({ hitArea: new Phaser.Geom.Rectangle(-10, -6, 30, 26), hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true }).on('pointerdown', () => this.closeFix(false));
    parts.push(close);
    if (spec.kind === 'match') {
      const shuffle = () => Phaser.Utils.Array.Shuffle([0, 1, 2, 3]), a = shuffle(), b = shuffle();
      a.forEach((kind, i) => {
        const p = add(this.add.sprite(112, 76 + i * 30, 'fx_plug', kind).setScale(0.9), 964); p.kind = kind; p.home = 0.9;
        p.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
          if (f.won || p.used) return;
          Chip.sfx('sky_click'); f.sel = p;
          f.plugs.forEach((q) => q.setScale(q === p ? 1.2 : 0.9));
        });
        (f.plugs = f.plugs || []).push(p);
      });
      b.forEach((kind, i) => {
        const s = add(this.add.sprite(W - 112, 76 + i * 30, 'fx_socket', kind).setScale(0.9), 963); s.kind = kind; s.ok = false; items.push(s);
        s.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
          if (f.won || s.ok) return;
          const p = f.sel;
          if (!p) return this.tweens.add({ targets: f.plugs.filter((q) => !q.used), scale: 1.1, duration: 90, yoyo: true }); // "pick one of these first"
          if (p.kind !== kind) { Chip.sfx('buzz'); this.tweens.add({ targets: s, x: s.x + 4, duration: 50, yoyo: true, repeat: 2 }); return; }
          p.used = true; f.sel = null; s.ok = true; Chip.sfx(spec.sfx);
          this.tweens.add({ targets: p, x: s.x - 6, y: s.y, scale: 0.9, duration: 220, onComplete: () => { p.setVisible(false); s.setFrame(4 + kind); this.twinkle(s.x, s.y, [0x9fe8ff, 0xffffff]); this.fixCheck(); } });
        });
      });
    } else {
      const n = spec.n, cols = Math.ceil(n / 2), top = this.textures.get(spec.tex).frameTotal - 2; // its last frame is "mended"
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / cols), inRow = row === 0 ? cols : n - cols;
        const s = add(this.add.sprite(W / 2 + (i % cols - (inRow - 1) / 2) * 50, 94 + row * 56, spec.tex, 0).setScale(1.35), 963);
        s.hits = 0; s.rub = 0; s.ok = false; s.top = top; items.push(s);
        s.setInteractive({ useHandCursor: true }).on('pointerdown', () => { if (spec.kind === 'wipe') { s.rub += 5; this.fixRub(s); } else this.fixHit(s); });
      }
    }
  }
  /** One click on a part that needs `hits` of them. */
  fixHit(s) {
    const f = this.fix;
    if (!f || f.won || s.ok) return;
    s.hits += 1; Chip.sfx('sky_click');
    this.tweens.add({ targets: s, scale: 1.55, duration: 70, yoyo: true });
    s.setFrame(Math.min(s.top, Math.floor((s.hits / f.spec.hits) * s.top)));
    if (s.hits >= f.spec.hits) this.fixDone(s);
  }
  fixRub(s) {
    const f = this.fix;
    if (!f || f.won || s.ok) return;
    s.setAngle(Math.sin(s.rub * 0.9) * 5);
    if (s.rub >= 16) { s.setAngle(0); this.fixDone(s); }
  }
  fixDone(s) {
    const f = this.fix;
    s.ok = true; s.setFrame(s.top); Chip.sfx(f.spec.sfx); this.twinkle(s.x, s.y);
    this.fixCheck();
  }
  fixCheck() {
    const f = this.fix;
    if (!f || f.won || !f.items.every((s) => s.ok)) return;
    f.won = true; Chip.sfx('sky_fix');
    const t = label(this, W / 2, 122, 'FIXED!', { ox: 0.5, oy: 0.5, size: 24, color: '#9af07a', thick: 6, depth: 970 }).setScale(0.4);
    f.parts.push(t);
    this.tweens.add({ targets: t, scale: 1, duration: 260, ease: 'Back.easeOut' });
    for (let i = 0; i < 4; i++) this.time.delayedCall(i * 130, () => this.twinkle(80 + Math.random() * (W - 160), 70 + Math.random() * 100, [0xffe14d, 0x9af07a, 0xffffff], 14));
    this.time.delayedCall(1100, () => this.closeFix(true));
  }
  tickFix(dt) {
    const f = this.fix;
    if (f.won) return;
    f.t += dt;
    if (f.relapse > 0 && f.t > 1.8) { // now and then one comes undone again, until all are done
      f.t = 0;
      const done = f.items.filter((s) => s.ok);
      if (done.length && done.length < f.items.length) {
        const s = Phaser.Utils.Array.GetRandom(done);
        s.ok = false; s.hits = 0; s.setFrame(0); f.relapse -= 1; Chip.sfx('pop');
        this.tweens.add({ targets: s, angle: 8, duration: 60, yoyo: true, repeat: 3, onComplete: () => s.setAngle(0) });
      }
    }
    if (f.spec.kind === 'wipe') {
      const p = this.input.activePointer, x = p.x / HD.s, y = p.y / HD.s;
      if (p.isDown && (x !== f.lx || y !== f.ly)) f.items.forEach((s) => { if (!s.ok && Math.abs(x - s.x) < 21 && Math.abs(y - s.y) < 21) { s.rub += 1; this.fixRub(s); } });
      f.lx = x; f.ly = y;
    }
  }
  closeFix(won) {
    const f = this.fix;
    if (!f) return;
    this.fix = null;
    f.parts.forEach((o) => o.destroy());
    this.setPaused(false);
    if (won && f.done) f.done();
  }

  // ------------------------------------------------------------ the GPS: where we are, and how far it is to where we are going
  showGps(done) {
    if (this.over) return;
    this.setPaused(true); this.prompt.setVisible(false); Chip.sfx('sky_click');
    const s = G.s, parts = [], add = (o, depth) => { parts.push(this.ui(o, depth)); return o; };
    const g = add(this.add.graphics(), 960);
    g.fillStyle(0x060a20, 0.62).fillRect(0, 0, W, H);
    g.fillStyle(0x24345e, 1).fillRoundedRect(30, 16, W - 60, 184, 14);
    g.fillStyle(0x08242e, 1).fillRoundedRect(40, 26, W - 80, 164, 9);
    g.lineStyle(1, 0x3fd6c0, 0.25);
    for (let x = 56; x < W - 40; x += 24) g.lineBetween(x, 28, x, 188);
    for (let y = 46; y < 190; y += 24) g.lineBetween(42, y, W - 42, y);
    parts.push(label(this, W / 2, 32, 'GPS', { ox: 0.5, size: 12, color: '#7fffe0', depth: 962 }));
    // where to? That depends on how far the story has come
    const leg = s.step === 'quest' || (s.at === 'sky' && s.leg === 'out') ? 'out' : s.step === 'won' || (s.at === 'sky' && s.leg === 'home') ? 'home' : s.step === 'down' ? 'down' : null;
    const here = { hangar: 'THE HANGAR', village: 'A CLOUD?!', fort: 'THE STORM FORTRESS', lumina: 'PLANET LUMINA', sky: 'THE SKY' }[s.at] || 'THE SKY';
    const jet = add(this.add.sprite(92, 112, 'jet', 0).setScale(0.5), 963);
    this.tweens.add({ targets: jet, alpha: 0.35, duration: 420, yoyo: true, repeat: -1 });
    parts.push(label(this, 92, 132, 'YOU ARE HERE:\n' + here, { ox: 0.5, align: 'center', color: '#ffffff', depth: 962, stroke: null }));
    if (leg) {
      const L = LEGS[leg], left = Math.max(1, Math.ceil(L.miles * (1 - (s.at === 'sky' ? s.seg / L.parts.length : 0))));
      for (let i = 0; i < 9; i++) g.fillStyle(0xffe14d, 1).fillCircle(128 + i * 15, 112 - Math.sin((i / 8) * Math.PI) * 14, 1.6);
      const pic = { out: ['stormfort', 0.36], home: ['palace', 0.4], down: ['emblem', 2] }[leg];
      if (this.textures.exists(pic[0])) add(this.add.image(W - 100, 106, pic[0], 0).setScale(pic[1]), 963);
      parts.push(label(this, W - 100, 138, L.to, { ox: 0.5, align: 'center', color: leg === 'out' ? '#d0a8ff' : '#ffe9a0', depth: 962, stroke: null, wrap: 110 }));
      parts.push(label(this, W / 2, 62, left + ' CLOUD MILES TO GO', { ox: 0.5, size: 10, color: '#ffe14d', depth: 962 }));
    } else {
      parts.push(label(this, W - 110, 104, s.step === 'crashed' ? 'THE GPS HAS NEVER\nHEARD OF THIS PLACE.' : 'NO TRIP PLANNED.', { ox: 0.5, align: 'center', color: '#7fffe0', depth: 962, stroke: null }));
    }
    parts.push(label(this, W / 2, 174, Touch.enabled ? 'TAP TO CLOSE' : 'PRESS SPACE', { ox: 0.5, color: '#9fe8ff', depth: 962 }));
    this.over = { parts, done, wait: 0.6 };
  }
  closeOver() {
    const o = this.over;
    this.over = null;
    o.parts.forEach((p) => p.destroy());
    this.setPaused(false); Chip.sfx('select');
    if (o.done) o.done();
  }
}
addTricks(SkyPlay);
