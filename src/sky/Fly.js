// The flying part of Above the Clouds. You steer the Phoenix Jet (arrow keys or W A S D, or a finger on a touch
// screen) past whatever is in the sky. A flight is a row of parts (see LEGS in story.js); after a part something on
// the jet may break: the alarm lamp flashes, the screen on the dashboard says who needs help, and the AUTOPILOT
// button takes you inside the jet to mend it. Sitting in the pilot's seat again carries on from the next part.
import Phaser from 'phaser';
import { G, saveGame, saveMuted } from '../state.js';
import { Chip } from '../audio/chip.js';
import { label, W, H } from '../game/ui.js';
import { HD } from '../gfx/px.js';
import { BG } from '../gfx/tiles.js';
import { HEROES } from '../gfx/heroes.js';
import { Hud } from '../game/Hud.js';
import { Dialog } from '../game/Dialog.js';
import { makePads } from '../game/input.js';
import { Touch } from '../game/touch.js';
import { JOBS, LEGS, PART_SECS, freshStory } from './story.js';
import { roundDialog } from './SkyPlay.js';
import { stage } from '../sky3d/stage.js';
import { pauseButton, pauseWanted } from './pause3.js';

const DASH = 40, TOP = 16, BOTTOM = H - DASH - 12; // the dashboard along the bottom, and how high and low the jet may fly
const SPEED = 150; // how fast the sky goes by
const LANES = [38, 64, 90, 116, 142];
const STORMY = { storm: 1, mixed: 0.5 };

export class Fly extends Phaser.Scene {
  constructor() { super('Fly'); }

  create() {
    if (!G.s) G.s = freshStory();
    const s = G.s, leg = this.leg = LEGS[s.leg] || LEGS.test;
    if (s.seg >= leg.parts.length) s.seg = leg.parts.length - 1;
    this.t = 0; this.paused = false; this.leaving = false; this.mode = 'fly'; this.objs = []; this.beams = [];
    this.partT = 0; this.spawnT = 1.2; this.wave = 0; this.lastLane = -1; this.safe = 1.5; this.fireT = 0; this.trailT = 0; this.dist = 0; this.tapped = false; this.drag = null;
    this.heroes = []; this.L = { noBar: true }; // (what the hearts-and-gems display asks its scene for)
    G.hearts = 3;
    Touch.clear(); Touch.setGo(false); Touch.setPlay(false); // no buttons: a finger steers, the ship's own controls are touched

    // the sky: one backdrop, and for a flight into (or out of) the storm a second one that fades in over it
    this.sets = [leg.bg, leg.bg2].filter((k) => k && BG[k]).map((key, n) => {
      const all = [this.add.image(0, 0, 'bg_' + key + '_sky').setOrigin(0).setDepth(-100 + n * 20)];
      const layers = BG[key].layers.map((l, i) => { const ts = this.add.tileSprite(0, 0, W, H, 'bg_' + key + '_' + i).setOrigin(0).setDepth(-99 + n * 20 + i); ts.f = l.f; all.push(ts); return ts; });
      return { all, layers };
    });
    this.blend = this.stormy();
    this.paintSky();
    // the 3D stage draws the sky, the jet and everything that flies; the dashboard stays a flat picture on top
    stage.open(this, { flat: true, lift: 44, storm: () => (leg.bg === 'flystorm' ? 1 - this.blend : leg.bg2 ? this.blend : 0) });
    stage.setEnvs([{ key: 'flysky', x0: -1e7, x1: 1e7 }], { floor: -H, w: W, h: H, leg: s.leg });

    // the jet
    this.px = 86; this.py = 88; this.vx = 0; this.vy = 0;
    this.jet = this.add.sprite(this.px, this.py, 'jet', 0).setScale(0.65).setDepth(20).play('jet_fly');

    // the dashboard: the autopilot button, the alarm lamp, a screen for messages and a strip that shows the trip
    const dy = H - DASH;
    this.add.image(0, dy, 'dashpanel').setOrigin(0).setDepth(800);
    this.btn = this.add.sprite(42, dy + 23, 'autobtn', 0).setDepth(801).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.autopilot());
    this.btnText = label(this, 42, dy + 22.5, 'AUTOPILOT', { ox: 0.5, oy: 0.5, size: 6, depth: 802, thick: 2 });
    this.lamp = this.add.sprite(92, dy + 22, 'alarm', 0).setDepth(801);
    this.msg = label(this, 192, dy + 22, '', { ox: 0.5, oy: 0.5, size: 7, color: '#8ff5e0', depth: 802, stroke: null, align: 'center', wrap: 150, spacing: 3 });
    const g = this.add.graphics().setDepth(801);
    g.lineStyle(1, 0x3fd6c0, 0.7).lineBetween(288, dy + 26, 366, dy + 26);
    leg.parts.forEach((p, i) => g.fillStyle(0x3fd6c0, 1).fillCircle(288 + (78 * (i + 1)) / leg.parts.length, dy + 26, 1.4));
    this.dot = this.add.image(288, dy + 21, 'jet', 0).setScale(0.2).setDepth(802);
    this.toGo = label(this, 327, dy + 13, '', { ox: 0.5, size: 5, color: '#8ff5e0', depth: 802, stroke: null });
    this.red = this.add.rectangle(0, 0, W, H, 0xff2030, 0).setOrigin(0).setDepth(790);
    this.arrow = label(this, 42, dy - 34, '▼', { ox: 0.5, size: 12, color: '#ffe14d', depth: 803 }).setVisible(false);
    this.banner = label(this, W / 2, 30, '', { ox: 0.5, size: 10, color: '#ffe14d', align: 'center', depth: 905, thick: 4 }).setVisible(false);
    this.bannerT = 0;

    this.hud = new Hud(this);
    this.hud.lives.forEach((l) => l.setY(dy - 20));
    this.dialog = new Dialog(this); roundDialog(this.dialog);
    pauseButton(this); // the same round button as in the walking parts, in the same corner (see pause3.js)

    const kb = this.input.keyboard;
    this.keys = kb.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,ENTER,M,BACKSPACE,ESC');
    this.pads = makePads(this, 1);
    this.input.on('pointerdown', (p) => {
      this.tapped = true;
      if (p.wasTouch && p.y / HD.s < H - DASH) this.drag = { id: p.id, ox: this.px - p.x / HD.s, oy: this.py - p.y / HD.s };
    });
    this.input.on('pointerup', (p) => { if (this.drag && this.drag.id === p.id) this.drag = null; });
    this.events.once('shutdown', () => kb.removeAllKeys(true));
    this.events.on('resume', () => { kb.resetKeys(); Touch.setPlay(false); this.drag = null; });

    this.cameras.main.fadeIn(350);
    Chip.play(leg.music);
    this.paintDash();
    this.time.delayedCall(500, () => this.hello());
  }
  /** Something for a hero to say when a flight begins, or a line across the sky when it carries on. */
  hello() {
    const s = G.s, t = Touch.enabled;
    const steer = t ? 'Slide your finger across the sky to steer.' : 'Steer with the ARROW KEYS or with W, A, S and D.';
    if (s.seg > 0) return this.say('AUTOPILOT OFF. YOU HAVE THE WHEEL!', 3);
    const lines = {
      test: [{ who: 'polly', text: 'We are FLYING! ' + steer }, { who: 'electro', text: 'Everything is working perfectly. I am a genius.' }],
      out: [
        { who: 'polly', text: "Next stop: Lord Mayhem's storm fortress!" },
        { who: 'electro', text: 'Careful! Do not bump into the cloud houses. People live in those.' },
        { who: 'shine', text: t ? 'My light blaster fires by itself while you steer. Storm clouds hate it!' : 'Hold SPACE or the mouse button to fire my light blaster. Storm clouds hate it!' },
      ],
      home: [{ who: 'polly', text: 'Sun Stone on board! Back to Cloudhaven, full speed!' }, { who: 'gust', text: 'The storm is still grumpy. Hold on to your hats.' }],
      down: [
        { who: 'kid', text: 'We are going DOWN! Mama, we are going DOWN!' },
        { who: 'mom', text: 'I am not looking. Tell me when it is over.' },
        { who: 'polly', text: 'No storms on this trip. Just gems. Grab as many as you can!' },
      ],
    }[s.leg];
    if (lines) this.dialog.say(lines, () => this.say(this.leg.name, 3)); else this.say(this.leg.name, 3);
  }

  // ------------------------------------------------------------ small things
  setPaused(v) { this.paused = v; }
  pickHero() {}
  say(text, secs = 3) { this.banner.setText(text).setVisible(true); this.bannerT = secs; }
  part() { return this.leg.parts[Math.min(G.s.seg, this.leg.parts.length - 1)]; }
  /** How much of the second backdrop shows: the storm rolls in, or clears away, as the flight goes on. */
  stormy() { const v = STORMY[this.part()] || 0; return this.leg.bg === 'flystorm' ? 1 - v : v; }
  paintSky() {
    const [a, b] = this.sets;
    if (b) b.all.forEach((o) => o.setAlpha(this.blend));
    this.sets.forEach((set) => set.layers.forEach((l) => { l.tilePositionX = Math.round(this.dist * l.f * HD.s) / HD.s; }));
    void a;
  }
  paintDash() {
    const s = G.s, leg = this.leg, n = leg.parts.length, secs = leg.secs || PART_SECS;
    const done = Math.min(1, (s.seg + Math.min(1, this.partT / secs)) / n);
    this.dot.x = 288 + 78 * done;
    const miles = Math.max(0, Math.ceil(leg.miles * (1 - done)));
    if (this.miles !== miles) { this.miles = miles; this.toGo.setText(miles + ' CLOUD MILES'); }
    if (this.mode !== 'alarm') { const text = leg.name + '\nALL SYSTEMS OK'; if (this.msg.text !== text) this.msg.setText(text).setColor('#8ff5e0'); }
  }
  pop(x, y, scale = 1) {
    const p = this.add.sprite(x, y, 'puffpop', 0).setScale(scale).setDepth(30).play('puffpop_go');
    p.once('animationcomplete', () => p.destroy());
  }
  spark(x, y, tint = 0xffe14d, n = 6) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d = 10 + Math.random() * 16, o = this.add.image(x, y, 'sparkle').setTint(tint).setDepth(31);
      this.tweens.add({ targets: o, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, duration: 380, onComplete: () => o.destroy() });
    }
  }

  // ------------------------------------------------------------ what is in the sky
  /** kind: puff (soft, harmless), house, storm, bat, zap (all three hurt), gem. hw, hh: half its size for bumping into. */
  add1(kind, tex, x, y, o = {}) {
    const spr = this.add.sprite(x, y, tex, o.frame || 0).setScale(o.scale || 1).setDepth(o.depth ?? 12).setFlipX(!!o.flip);
    if (o.anim && this.anims.exists(o.anim)) spr.play(o.anim);
    if (o.alpha) spr.setAlpha(o.alpha);
    const ob = { kind, spr, hw: o.hw || 8, hh: o.hh || 8, vx: o.vx || 0, vy: o.vy || 0, t: Math.random() * 3, y0: y, wob: o.wob || 0, zapT: 0.8 + Math.random() };
    this.objs.push(ob);
    return ob;
  }
  has(tex) { return this.textures.exists(tex); }
  lane() { let i; do { i = Phaser.Math.Between(0, LANES.length - 1); } while (i === this.lastLane); this.lastLane = i; return i; }
  gemsAt(x, y, n, wave = 0) { for (let i = 0; i < n; i++) this.add1('gem', 'gem', x + i * 16, y + Math.sin(i * 0.9) * wave, { anim: 'gem_spin', hw: 7, hh: 8, depth: 13 }); }
  puff() { const sc = 0.22 + Math.random() * 0.22; this.add1('puff', 'bigcloud', W + 60, TOP + 10 + Math.random() * (BOTTOM - TOP - 20), { scale: sc, hw: 60 * sc, hh: 40 * sc, alpha: 0.92, depth: 11 }); }
  house(i) {
    const y = LANES[i];
    if (this.has('cloudhouse')) this.add1('house', 'cloudhouse', W + 40, y, { frame: Phaser.Math.Between(0, 2), scale: 0.9, hw: 16, hh: 14 });
    else this.add1('house', 'bigcloud', W + 40, y, { scale: 0.3, hw: 16, hh: 14 });
  }
  storm(y) { this.add1('storm', 'stormcloud', W + 40, y, { anim: 'stormcloud_idle', scale: 1.25, hw: 20, hh: 12, wob: 5 }); }
  bat() { if (this.has('zapbat')) this.add1('bat', 'zapbat', W + 30, Phaser.Math.Clamp(this.py + Phaser.Math.Between(-36, 36), TOP + 8, BOTTOM - 4), { anim: 'zapbat_fly', scale: 1.1, hw: 9, hh: 6, vx: -55, wob: 12, flip: true }); }
  /** The next thing to come along, for the part of the flight being flown. */
  spawn() {
    const part = this.part(), w = this.wave++;
    const houses = () => {
      const a = this.lane(); this.house(a);
      if (w % 3 === 2) { const b = (a + 2 + (w % 2)) % LANES.length; this.house(b); }
      if (w % 2 === 0) { const free = (a + 1 + (w % 3)) % LANES.length; if (Math.abs(free - a) > 0) this.gemsAt(W + 70, LANES[free], 3); }
      return 1.35;
    };
    const storms = () => {
      this.storm(LANES[Phaser.Math.Between(0, 2)] - 8);
      if (w % 2 === 1) this.bat();
      if (w % 3 === 0) this.gemsAt(W + 60, LANES[Phaser.Math.Between(3, 4)], 3);
      return 1.5;
    };
    if (part === 'fluffy') { this.puff(); if (w % 3 === 1) this.gemsAt(W + 30, 50 + Math.random() * 80, 5, 10); return 0.8; }
    if (part === 'gems') { this.gemsAt(W + 20, 86 + Math.sin(w * 0.7) * 48, 4, 8); if (w % 3 === 0) this.puff(); return 0.75; }
    if (part === 'houses') return houses();
    if (part === 'storm') return storms();
    return w % 2 ? storms() : houses(); // mixed
  }
  clearSky() { this.objs.forEach((o) => { if (o.kind !== 'gem') this.pop(o.spr.x, o.spr.y, 0.8); o.spr.destroy(); }); this.objs = []; this.beams.forEach((b) => b.destroy()); this.beams = []; }

  // ------------------------------------------------------------ every frame
  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.034), J = Phaser.Input.Keyboard.JustDown, k = this.keys;
    this.t += dt;
    if (J(k.M)) { G.muted = Chip.toggleMute(); saveMuted(); }
    // the pause works the whole flight long: with the alarm ringing, while somebody talks, on the way in to land.
    // (Only when the last life has just gone is there nothing left to pause: the game-over screen is on its way.)
    if (pauseWanted(this, k.BACKSPACE, this.leaving && G.lives <= 0)) { this.tapped = false; Chip.sfx('select'); this.scene.launch('Pause', { from: 'Fly' }); this.scene.pause(); return; }
    if (J(k.ESC) && !this.leaving) { saveGame(); this.leaving = true; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => this.scene.start('Title')); }
    const tap = this.tapped; this.tapped = false;
    this.dialog.update(dt, this.dialog.active ? (this.pads.okJust() || tap) : false);
    if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) this.banner.setVisible(false); }
    this.banner.setAlpha(this.dialog.active ? 0 : 1);

    // the sky always drifts by, even while somebody is talking
    this.dist += SPEED * dt * (this.paused ? 0.35 : 1);
    this.blend += (this.stormy() - this.blend) * Math.min(1, dt * 0.5);
    this.paintSky();
    this.jet.setPosition(this.px, this.py + Math.sin(this.t * 3) * 1.5);
    if (this.mode === 'alarm') {
      this.alarmT += dt;
      this.red.setAlpha(0.05 + 0.06 * (1 + Math.sin(this.t * 7)));
      this.arrow.setY(H - DASH - 34 + Math.sin(this.t * 8) * 3);
      this.btn.setScale(1 + 0.06 * Math.sin(this.t * 10));
      this.jet.x += Math.sin(this.t * 31) * 0.8; // the jet shudders
      if (this.alarmT > 1 && !this.dialog.active && (J(k.ENTER) || J(k.SPACE))) this.autopilot();
    }
    if (this.paused || this.leaving || this.mode !== 'fly') return;

    this.steer(dt);
    this.shoot(dt);
    this.moveAll(dt);
    // the part of the flight: things keep coming until its time is up, then the sky empties
    const secs = this.leg.secs || PART_SECS;
    this.partT += dt;
    if (this.partT < secs) { this.spawnT -= dt; if (this.spawnT <= 0) this.spawnT = this.spawn(); }
    else if (this.partT > secs + 2.6 || !this.objs.some((o) => o.kind !== 'gem')) this.endPart();
    this.paintDash();
  }
  steer(dt) {
    const k = this.keys, held = (...ks) => ks.some((q) => q.isDown);
    let ax = (held(k.RIGHT, k.D) ? 1 : 0) - (held(k.LEFT, k.A) ? 1 : 0), ay = (held(k.DOWN, k.S) ? 1 : 0) - (held(k.UP, k.W) ? 1 : 0);
    const p = this.drag && this.input.manager.pointers.find((q) => q.id === this.drag.id);
    if (p && p.isDown) { // a finger: the jet goes where the finger goes (from wherever it first touched)
      const tx = p.x / HD.s + this.drag.ox, ty = p.y / HD.s + this.drag.oy;
      ax = Phaser.Math.Clamp((tx - this.px) / 14, -1, 1); ay = Phaser.Math.Clamp((ty - this.py) / 14, -1, 1);
    } else if (this.drag) this.drag = null;
    const top = 190, f = Math.min(1, dt * 9);
    this.vx += (ax * top - this.vx) * f; this.vy += (ay * top - this.vy) * f;
    this.px = Phaser.Math.Clamp(this.px + this.vx * dt, 34, W - 70); this.py = Phaser.Math.Clamp(this.py + this.vy * dt, TOP + 6, BOTTOM);
    this.jet.setAngle(Phaser.Math.Clamp(this.vy * 0.05, -9, 9));
    if (this.safe > 0) { this.safe -= dt; this.jet.setAlpha(this.safe > 0 && Math.floor(this.t * 14) % 2 ? 0.45 : 1); }
    this.trailT -= dt;
    if (this.trailT <= 0) {
      this.trailT = 0.07;
      const o = this.add.image(this.px - 30, this.py + 3 + (Math.random() - 0.5) * 4, 'puff').setDepth(19).setAlpha(0.7).setScale(0.8);
      this.tweens.add({ targets: o, x: o.x - 34, alpha: 0, scale: 1.6, duration: 420, onComplete: () => o.destroy() });
    }
  }
  /** The light blaster in the nose. */
  shoot(dt) {
    this.fireT -= dt;
    const p = this.input.activePointer, mouse = p.isDown && !p.wasTouch && p.y / HD.s < H - DASH;
    if (this.fireT > 0 || !(this.keys.SPACE.isDown || mouse || this.drag) || this.beams.length > 5) return;
    this.fireT = this.drag ? 0.36 : 0.26; Chip.sfx('light');
    this.beams.push(this.add.sprite(this.px + 30, this.py + 2, 'beam', 0).setDepth(21).play('beam_fly'));
  }
  moveAll(dt) {
    const jx = this.px + 2, jy = this.py + 1, JW = 22, JH = 7; // the jet's body (its wings and tail feathers do not count)
    for (const b of this.beams) b.x += 430 * dt;
    for (const o of this.objs) {
      o.t += dt;
      o.spr.x -= (SPEED - o.vx) * dt;
      if (o.vy) o.spr.y += o.vy * dt; else if (o.wob) o.spr.y = o.y0 + Math.sin(o.t * 2.4) * o.wob;
      if (o.kind === 'storm' && o.spr.x < W - 10 && o.spr.x > 60) { // a storm cloud drops lightning now and then
        o.zapT -= dt;
        if (o.zapT <= 0) { o.zapT = 1.7; Chip.sfx('zap'); this.add1('zap', 'zap', o.spr.x, o.spr.y + 22, { anim: 'zap_flick', scale: 1.2, hw: 4, hh: 14, vy: 115, depth: 13 }); }
      }
      const hit = Math.abs(o.spr.x - jx) < o.hw + JW && Math.abs(o.spr.y - jy) < o.hh + JH;
      if (hit && o.kind === 'gem') { o.dead = true; G.gems += 1; Chip.sfx('gem'); this.hud.refresh(); this.spark(o.spr.x, o.spr.y, 0x9fe8ff, 4); }
      else if (hit && o.kind === 'puff') { if (!o.soft) { o.soft = true; Chip.sfx('sky_poof'); this.pop(o.spr.x, o.spr.y, 1.2); this.tweens.add({ targets: o.spr, alpha: 0.35, duration: 200 }); } }
      else if (hit && this.safe <= 0) { this.bump(o); if (o.kind !== 'house') o.dead = true; }
      if (!o.dead && o.kind !== 'gem' && o.kind !== 'zap') {
        for (const b of this.beams) {
          if (b.gone || Math.abs(b.x - o.spr.x) > o.hw + 8 || Math.abs(b.y - o.spr.y) > o.hh + 4) continue;
          b.gone = true;
          if (o.kind === 'house') { this.spark(b.x, b.y, 0xffffff, 3); continue; } // a house is not for blasting: the light just twinkles on it
          o.dead = true; Chip.sfx('pop'); this.pop(o.spr.x, o.spr.y, o.kind === 'puff' ? 1.2 : 1); this.spark(o.spr.x, o.spr.y);
          if (o.kind === 'storm') this.gemsAt(o.spr.x, o.spr.y, 1);
        }
      }
      if (o.spr.x < -90 || o.spr.y > H - DASH + 10) o.dead = true;
    }
    this.objs = this.objs.filter((o) => { if (o.dead) o.spr.destroy(); return !o.dead; });
    this.beams = this.beams.filter((b) => { const out = b.gone || b.x > W + 20; if (out) b.destroy(); return !out; });
  }
  /** Ouch: a heart is gone. With no hearts left a life goes; with no lives left the game is over. */
  bump(o) {
    G.hearts -= 1; this.safe = 1.6; Chip.sfx('hurt');
    this.cameras.main.shake(160, 0.006); this.spark(this.px, this.py, 0xff6a6a, 8);
    this.vx = -120; this.vy = o.spr.y > this.py ? -90 : 90;
    if (G.hearts <= 0) {
      G.lives -= 1;
      if (G.lives <= 0) {
        this.hud.refresh(); this.leaving = true; Chip.stop(); saveGame();
        this.cameras.main.fadeOut(500);
        this.time.delayedCall(520, () => this.scene.start('GameOver', { level: 'jet' }));
        return;
      }
      G.hearts = 3; this.safe = 2.6; this.clearSky(); this.say('BUMP! ONE LIFE GONE.\nPOLLY PULLS THE JET BACK UP!', 3);
    }
    this.hud.refresh();
  }

  // ------------------------------------------------------------ the end of a part: an emergency, or the end of the trip
  endPart() {
    const s = G.s, leg = this.leg;
    this.partT = 0; this.wave = 0; this.spawnT = 1.4;
    const job = leg.jobs[s.seg];
    s.seg += 1;
    if (job && !s.fixed[job]) return this.emergency(job);
    if (s.seg >= leg.parts.length) return this.arrive();
    saveGame(); this.paintDash();
  }
  emergency(id) {
    const s = G.s, j = JOBS[id];
    s.job = id; saveGame();
    this.mode = 'alarm'; this.alarmT = 0; this.clearSky(); this.drag = null;
    Chip.play('sky_alarm'); this.cameras.main.shake(300, 0.008);
    this.lamp.play('alarm_flash'); this.btn.setFrame(1); this.arrow.setVisible(true);
    this.msg.setText(j.alarm + '\n' + HEROES[j.hero].name + ' NEEDS HELP!').setColor('#ffb0a0');
    this.say('EMERGENCY!\n' + (Touch.enabled ? 'TOUCH' : 'CLICK') + ' THE AUTOPILOT BUTTON', 600);
    this.banner.setColor('#ff8a7a');
  }
  /** The button on the dashboard: the jet flies itself while you go and see what is wrong. */
  autopilot() {
    if (this.leaving || this.dialog.active) return;
    if (this.mode !== 'alarm') { Chip.sfx('tink'); return this.say('THE AUTOPILOT IS FOR EMERGENCIES.\nNOTHING IS BROKEN RIGHT NOW!', 2.5); }
    this.leaving = true; Chip.sfx('sky_click');
    this.btn.setFrame(2).setScale(1); this.arrow.setVisible(false);
    this.say('AUTOPILOT ON', 5);
    this.cameras.main.fadeOut(450);
    this.time.delayedCall(480, () => this.scene.start('Play', { level: 'jet', spawn: 'cockpit' }));
  }
  /** Something big comes into view, a few words, and down we go. */
  arrive() {
    const s = G.s, id = s.leg;
    this.mode = 'arrive'; this.clearSky(); this.drag = null; saveGame();
    const land = (lines, pic, scale, after) => {
      const mark = pic && this.has(pic) ? this.add.image(W + 120, 96, pic).setScale(scale).setDepth(10) : null;
      if (mark) this.tweens.add({ targets: mark, x: W - 86, duration: 2200, ease: 'Sine.easeOut' });
      this.tweens.add({ targets: this, px: 96, py: 92, duration: 1200, ease: 'Sine.easeInOut' });
      this.time.delayedCall(mark ? 2300 : 900, () => this.dialog.say(lines, () => {
        this.leaving = true; after(); saveGame(); Chip.sfx('sky_engine');
        this.tweens.add({ targets: this, px: W - 110, py: 120, duration: 600, ease: 'Sine.easeIn' });
        this.cameras.main.fadeOut(600);
        this.time.delayedCall(640, () => this.scene.start('Play', { level: this.next, spawn: this.nextSpawn || 'jet' }));
      }));
    };
    if (id === 'test') return this.crash();
    if (id === 'out') return land([
      { who: 'polly', text: "There it is. Lord Mayhem's storm fortress." }, { who: 'gust', text: 'It looks grumpy.' }, { who: 'polly', text: 'Hold on, everybody. Landing!' },
    ], 'stormfort', 0.8, () => { s.at = 'fort'; s.step = 'arrive'; s.job = 'snack'; this.next = 'jet'; this.nextSpawn = 'cockpit'; });
    if (id === 'home') return land([
      { who: 'polly', text: 'Cloudhaven! We made it back.' }, { who: 'water', text: 'Look, they are all waving!' },
    ], 'palace', 0.8, () => { s.at = 'village'; s.step = 'home'; this.next = 'village2'; });
    land([
      { who: 'kid', text: 'I can see GREEN! Mama, what is all that green?' }, { who: 'inferno', text: 'Trees. Grass. Home.' }, { who: 'mom', text: '...Oh my.' },
    ], null, 1, () => { s.at = 'lumina'; s.step = 'landed'; this.next = 'lumina'; });
  }
  /** The end of the test flight. How do you crash into a cloud? Like this. */
  crash() {
    const s = G.s;
    this.dialog.say([
      { who: 'polly', text: 'This is the smoothest flight ever. Nothing can go wrong!' },
      { who: 'electro', text: 'Polly! Look out for that CLOUD!' },
      { who: 'polly', text: 'It is only a cloud. Clouds are fluf...' },
    ], () => {
      this.leaving = true;
      const c = this.add.image(W + 130, 92, 'bigcloud').setScale(1.5).setDepth(25);
      this.tweens.add({ targets: c, x: this.px + 90, duration: 650, ease: 'Quad.easeIn', onComplete: () => {
        Chip.stop(); Chip.sfx('bigboom'); this.cameras.main.shake(500, 0.02); this.cameras.main.flash(300, 255, 255, 255);
        this.jet.setAngle(-24); this.spark(this.px + 30, this.py, 0xffffff, 14);
        const t = label(this, W / 2, 84, 'BONK!', { ox: 0.5, oy: 0.5, size: 28, color: '#ffe14d', thick: 7, depth: 906 }).setScale(0.3);
        this.tweens.add({ targets: t, scale: 1, duration: 260, ease: 'Back.easeOut' });
        s.step = 'crashed'; s.at = 'village'; s.job = null; saveGame();
        this.time.delayedCall(1300, () => this.cameras.main.fadeOut(500, 255, 255, 255));
        this.time.delayedCall(1850, () => this.scene.start('Play', { level: 'village', spawn: 'crash' }));
      } });
    });
  }
}
