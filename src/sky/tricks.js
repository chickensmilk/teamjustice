// The secret tricks of the second game, in Above the Clouds:
//   hold SWAP + POWER        the whole team charges up one giant wave (three of them beat any boss);
//   JUMP + POWER together    fly for three seconds on a jet of your own power (hold JUMP to keep going up);
//   hold SWAP by itself      the game waits while you choose any hero from a menu.
// The code was copied from ../time/TimePlay.js and fitted to this game, so the second game is not touched by it.
// What is different here: the tricks work from the very first moment, the wave and the jets are drawn smooth and
// throw their light on the 3D world, and in the hangar and the jet (where nobody follows you) the heroes standing
// nearby join in. addTricks() puts all of it on the walking scene (see SkyPlay.js).
import Phaser from 'phaser';
import { Play, SHOTS } from '../scenes/Play.js';
import { G, saveGame } from '../state.js';
import { Chip, SFX, tone, noise } from '../audio/chip.js';
import { label, W, H, hex } from '../game/ui.js';
import { HD } from '../gfx/px.js';
import { Touch } from '../game/touch.js';
import { KEYS2 } from '../game/input.js';
import { HEROES } from '../gfx/heroes.js';
import { stage } from '../sky3d/stage.js';

const FLY_TIME = 3, FLY_TOP = 86, WAVE_TIME = 1.3, WAVE_COOL = 5, HOLD_MENU = 0.4;
const RAINBOW = [0xff4d4d, 0xff9a2e, 0xffe14d, 0x4fd35a, 0x3f8cff, 0xa05cff];
const JET = { // what comes out under a flying hero's feet
  fire: [0xff5a1a, 0xff9a1f, 0xffe14d], water: [0x2f7bff, 0x7fd4ff, 0xffffff], bolt: [0x4fa8ff, 0xbfe4ff, 0xffffff], plant: [0x4fc23a, 0x9af07a, 0xff7ab8], animal: RAINBOW,
  wind: [0xc08cff, 0xe8dcff, 0xffffff], ice: [0x9fe8ff, 0xffffff], light: [0xffe94d, 0xfffbd0, 0xffffff], earth: [0xd29a55, 0xa8672a, 0x9aa0a8],
};
const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));
const css = (n) => '#' + n.toString(16).padStart(6, '0');

// ------------------------------------------------------------ their sounds
Object.assign(SFX, {
  sky_charge: (t, o) => { // the team gathering its power: a warm hum that climbs, with chimes that come faster and faster, ~1.3 s
    tone(o, 'triangle', 131, t, 1.3, 0.2, { to: 587, a: 0.5 });
    tone(o, 'sine', 262, t + 0.12, 1.18, 0.14, { to: 1760, a: 0.5 });
    noise(o, t, 1.3, 0.1, 'bandpass', 380, { to: 3400, q: 2.2, a: 0.6 });
    let x = 0, gap = 0.19;
    for (let i = 0; x < 1.25; i++) { tone(o, 'sine', 523 * 2 ** (i / 6), t + x, 0.09, Math.min(0.2, 0.07 + i * 0.01), { pluck: 1 }); x += gap; gap = Math.max(0.04, gap * 0.86); }
  },
  sky_wave: (t, o) => { // the wave lets go: a deep soft boom, a long rush of air and a shower of bells, ~1 s
    tone(o, 'sine', 196, t, 0.7, 0.6, { to: 44, pluck: 1 });
    noise(o, t, 1.0, 0.5, 'lowpass', 5200, { to: 240 });
    noise(o, t + 0.02, 0.8, 0.26, 'bandpass', 700, { to: 4200, q: 1.1, a: 0.06 });
    tone(o, 'triangle', 294, t, 0.5, 0.2, { to: 1568, pluck: 1 });
    [1568, 2093, 2349, 3136, 2637, 3520, 4186, 3136].forEach((f, i) => tone(o, 'sine', f, t + 0.05 + i * 0.075, 0.26, 0.11, { pluck: 1 }));
  },
  sky_jet: (t, o) => { // one soft puff of a hero's own jet (it plays again and again while they fly), ~0.2 s
    noise(o, t, 0.2, 0.17, 'bandpass', 720 + Math.random() * 260, { to: 380, q: 0.9, a: 0.03 });
    tone(o, 'sine', 174, t, 0.18, 0.11, { to: 104, a: 0.03 });
    tone(o, 'triangle', 880, t, 0.08, 0.03, { to: 1320, pluck: 1 });
  },
});

// ------------------------------------------------------------ how to do them, in the words of whoever is playing
/** For the card a new game opens with: at most six short lines. */
export function trickLines() {
  if (G.players === 2) return [
    'TEAM WAVE: hold change-hero and power together.', 'FLY: press jump and power together, then hold jump.',
    'HERO MENU: hold change-hero by itself.',
    'PLAYER 1:  K + L wave,  UP + L fly,  hold K for the menu.', 'PLAYER 2:  Q + F wave,  W + F fly,  hold Q for the menu.',
    'Three waves beat any boss!',
  ];
  const t = Touch.enabled, sw = t ? 'SWAP' : 'C', pw = t ? 'POWER' : 'X', jp = t ? 'JUMP' : 'SPACE';
  return [
    `TEAM WAVE: hold ${sw} and ${pw} together.`, '      Three waves beat any boss!',
    `FLY: press ${jp} and ${pw} at the same moment,`, `      then hold ${jp} to go up. 3 seconds of flying!`,
    `HERO MENU: hold ${sw} by itself. The game waits`, '      while you choose any hero.',
  ];
}
/** The same, short enough for a signpost. */
export function trickSign() {
  if (G.players === 2) return 'SECRET TRICKS! TEAM WAVE: hold K + L (P1) or Q + F (P2). FLY: press UP + L or W + F together, then hold jump. HERO MENU: hold K or Q.';
  const t = Touch.enabled, sw = t ? 'SWAP' : 'C', pw = t ? 'POWER' : 'X', jp = t ? 'JUMP' : 'SPACE';
  return `SECRET TRICKS! TEAM WAVE: hold ${sw} + ${pw}. FLY: press ${jp} + ${pw} together, then hold ${jp}. HERO MENU: hold ${sw} by itself.`;
}
const jumpWord = () => (G.players === 2 ? 'JUMP' : Touch.enabled ? 'JUMP' : 'SPACE');

const Tricks = {
  /** Before the scene is built: nothing is charging, flying or waiting. */
  resetTricks() {
    this.pickUI = null; this.jets = {}; this.wave = null; this.waveC = 0; this.waveCool = 0; this.sparkT = 0; this.glowN = 0;
    this.trickG = null; this.trickL = []; this.aura = null; this.lastTap = null;
  },
  /** Once the scene is built: the keys of the hero menu, and the two little meters beside the lives. */
  initTricks() {
    this.mk = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,ENTER,X,Z,F,L,C,Q,K,SHIFT');
    this.input.on('pointerdown', (p) => { this.lastTap = { x: p.x / HD.s, y: p.y / HD.s }; });
    this.trickG = this.add.graphics().setScrollFactor(0).setDepth(900);
    this.trickL = [label(this, 65, H - 26, 'WAVE', { size: 7, color: '#ffe14d' }), label(this, 65, H - 15, 'FLY', { size: 7, color: '#9fe8ff' })];
    this.aura = this.add.image(0, 0, 'glowball').setDepth(19).setVisible(false);
  },
  /** The card that says the tricks exist: once for every game (and once for a game saved before there were any). */
  trickCard(done) {
    G.s.tricksSeen = true; saveGame();
    this.dialog.showCard('SECRET TRICKS!', trickLines(), () => {
      if (Touch.enabled) this.say2('ONE THUMB CAN PRESS 2 BUTTONS AT ONCE:\nPUT IT RIGHT WHERE THEY TOUCH', 4.5);
      if (done) done();
    });
  },

  /** May a trick start right now? (Never while the story talks, a machine is being mended, the GPS is open or the level is ending.) */
  get tricks() { return !this.L.pick && !this.L.noTricks && !this.inCut && !this.fix && !this.over && !this.leaving; },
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
      if (this.waveCool > 0 || this.wave) { if (pwJ || swJ) { Chip.sfx('tink'); this.say2('THE TEAM WAVE IS RECHARGING...', 1.2); } }
      else this.chargeWave(h, dt);
    } else if (h.charging) { h.charging = false; if (!this.heroes.some((q) => q.charging)) this.waveC = 0; } // (two players charging together fill it twice as fast)
    // SWAP by itself: a tap steps to the next hero, holding it opens the hero menu
    if (swJ) { B.on = true; B.t = 0; B.used = both; }
    if (B.on) {
      if (sw) { B.t += dt; if (tricks && !B.used && B.t >= HOLD_MENU && G.heroes.length > 2) { B.on = false; return this.openPick(h); } }
      else { B.on = false; if (!B.used) this.swapHero(h); }
    }
    if (pwJ && h.cool <= 0 && !flew && !both && !h.charging) { h.cool = 0.28; h.cast = 0.18; this.usePower(h); }
  },
  /** After a pause nothing is "still held": no wave half charged, no SWAP waiting to be let go. */
  calmTricks() {
    this.heroes.forEach((h) => { h.charging = false; if (h.btn) { h.btn.on = false; h.btn.used = true; h.btn.jpWas = false; } });
    this.waveC = 0; this.lastTap = null;
  },

  // ------------------------------------------------------------ flying
  startFly(h) {
    h.fly = FLY_TIME; h.flyT = 0; h.flyHold = 0.25; h.flyReady = false; h.jumping = false; h.jetT = 0; h.glowT = 0; Chip.sfx('sky_jet');
    const c = (JET[h.def.power] || [0xffffff])[0];
    Play.prototype.burst.call(this, h.x, h.y - 2, { tex: 'glowball', tints: JET[h.def.power], n: 10, speed: 90, life: 380, grav: 60, scale: 0.8, depth: 19 });
    stage.flash(h.x, h.y - 4, css(c), 1.8, 90, 0.35);
    if (!G.s.flew) { G.s.flew = true; this.say2('YOU ARE FLYING! HOLD ' + jumpWord() + ' TO KEEP GOING UP.', 2.8); }
  },
  tickFly(h, dt, jp) {
    const b = h.body, tints = JET[h.def.power] || [0xffffff];
    h.fly -= dt; h.flyT += dt; h.jumping = false; b.allowGravity = false;
    h.flyHold = jp ? 0.25 : h.flyHold - dt;
    b.setVelocityY(approach(b.velocity.y, -112, 800 * dt));
    if (h.y < FLY_TOP && b.velocity.y < 0) b.setVelocityY(0); // no flying off the top of the picture
    h.jetT -= dt;
    if (h.jetT <= 0) { // the power pours out under their feet, like a jetpack
      h.jetT = 0.03;
      const kind = h.def.power, x = h.x - h.facing * 4, y = h.y - 3; // (a flying hero leans forward: the feet trail behind)
      let e = this.jets[kind], core = this.jets.core;
      if (!e) e = this.jets[kind] = this.add.particles(0, 0, 'glowball', { speed: { min: 50, max: 120 }, angle: { min: 74, max: 106 }, lifespan: { min: 240, max: 480 }, gravityY: 100, scale: { start: 1.25, end: 0.1 }, alpha: { start: 1, end: 0 }, tint: tints, emitting: false }).setDepth(19);
      if (!core) core = this.jets.core = this.add.particles(0, 0, 'glowball', { speed: { min: 60, max: 100 }, angle: { min: 82, max: 98 }, lifespan: { min: 110, max: 190 }, scale: { start: 0.7, end: 0.15 }, alpha: { start: 0.95, end: 0 }, emitting: false }).setDepth(19.5); // white-hot where it leaves the feet
      e.emitParticleAt(x - 3.5, y, 1); e.emitParticleAt(x + 3.5, y, 1); core.emitParticleAt(x, y + 1, 1);
      if (Math.floor(h.flyT / 0.2) !== Math.floor((h.flyT - dt) / 0.2)) Chip.sfx('sky_jet');
    }
    h.glowT -= dt;
    if (h.glowT <= 0) { h.glowT = 0.1; stage.flash(h.x, h.y + 4, css(tints[Math.floor(h.flyT * 9) % tints.length]), 1.25, 66, 0.2); } // the jet lights up whatever is near it
    if (h.fly <= 0 || h.flyHold <= 0 || (h.onFloor && h.flyT > 0.3)) { h.fly = 0; b.allowGravity = true; }
  },

  // ------------------------------------------------------------ the team wave
  /** Everybody near enough to join in: the other player, the friends who follow and, in the hangar and the jet, whoever stands at a post in view. */
  waveTeam(h) {
    const mid = this.cameras.main.scrollX + W / 2;
    const all = [...this.heroes.filter((q) => q !== h), ...this.followers.filter((f) => f.kind === 'hero').map((f) => f.spr), ...Object.values(this.posts).map((p) => p.a)];
    return all.filter((s) => s.heroId && HEROES[s.heroId] && (s.visible || s.form) && Math.abs(s.x - mid) < W / 2 + 24);
  },
  chargeWave(h, dt) {
    if (!h.charging) { if (!this.heroes.some((q) => q.charging)) this.waveC = 0; h.charging = true; Chip.sfx('sky_charge'); }
    this.waveC += dt / WAVE_TIME; h.body.setVelocityX(0); h.cast = 0;
    this.sparkT -= dt;
    if (this.sparkT <= 0) { // sparks in every hero's colour rush in from all around
      this.sparkT = 0.04;
      const id = G.heroes[Math.floor(Math.random() * G.heroes.length)], def = HEROES[id] || h.def, cy = h.y - 14;
      const a = Math.random() * 6.28, r = 46 + Math.random() * 38;
      for (let i = 0; i < 2; i++) {
        const b = a + i * 3.14 + Math.random() * 0.8, s = this.add.image(h.x + Math.cos(b) * r, cy + Math.sin(b) * r * 0.7, 'glowball').setDepth(41).setTint(hex(i ? def.main : def.light)).setScale(1.05);
        this.tweens.add({ targets: s, x: h.x, y: cy, scale: 0.3, duration: 250, ease: 'Quad.easeIn', onComplete: () => s.destroy() });
      }
      if (++this.glowN % 3 === 0) stage.flash(h.x, cy, def.main, 0.7 + this.waveC * 1.3, 52 + this.waveC * 60, 0.17); // the glow grows on everything around
    }
    if (this.waveC >= 1) this.fireWave(h);
  },
  /** Everybody blasts at once: one giant wave that sweeps the screen. */
  fireWave(h) {
    const dir = h.facing, team = this.waveTeam(h), y = h.y - 40;
    this.heroes.forEach((q) => { q.charging = false; }); this.waveC = 0; this.waveCool = WAVE_COOL; h.cast = 0.5;
    Chip.sfx('sky_wave'); this.cameras.main.shake(300, 0.004);
    stage.flash(h.x, h.y - 14, '#ffffff', 2.8, 200, 0.5);
    const ring = this.add.circle(h.x, h.y - 14, 10).setStrokeStyle(3, 0xffffff, 0.95).setDepth(39);
    this.tweens.add({ targets: ring, radius: 84, alpha: 0, duration: 360, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
    team.forEach((s, i) => { // each friend throws their own power in
      const def = HEROES[s.heroId], d = SHOTS[def.power];
      const p = d ? this.add.sprite(s.x, s.y - 13, d.tex, 0).setFlipX(dir < 0) : this.add.image(s.x, s.y - 13, 'glowball').setTint(hex(def.light));
      p.setDepth(23);
      if (d && d.anim) p.play(d.anim);
      this.tweens.add({ targets: p, x: s.x + dir * 280, duration: 520, delay: i * 25, onComplete: () => p.destroy() });
      if (!s.isHero && !s.tick && s.anims) { // a hero at a post turns the same way and joins in
        const was = s.flipX;
        s.setFlipX(dir < 0).play(s.heroId + '_cast', true);
        this.time.delayedCall(520, () => { if (s.active) s.setFlipX(was).play(s.heroId + '_idle', true); });
      }
    });
    const spr = this.add.sprite(h.x, y, 'wavefx', 0).setFlipX(dir < 0).setScale(1.5).setDepth(38).play('wavefx_fly');
    const edge = this.add.image(h.x, y, 'wavefx', 3).setFlipX(dir < 0).setScale(1.5).setDepth(38.5); // its white-hot front
    const first = hex(h.def.main), tints = [first, ...G.heroes.map((id) => hex((HEROES[id] || h.def).main)).filter((c) => c !== first)];
    this.wave = { x: h.x + dir * 14, y, x0: h.x, dir, spr, edge, tints, hit: false, t: 0, fx: 0, lit: 0, ghost: 0 };
    if (!G.s.waved) { G.s.waved = true; this.say2('TEAM WAVE!', 1.6); }
  },
  tickWave(dt) {
    const w = this.wave;
    if (!w) return;
    w.t += dt; w.x += w.dir * 430 * dt; w.fx -= dt; w.lit -= dt; w.ghost -= dt;
    const tint = w.tints[Math.floor(w.t * 22) % w.tints.length];
    w.spr.setPosition(w.x, w.y).setTint(tint); w.edge.setPosition(w.x, w.y);
    if (w.fx <= 0) { w.fx = 0.03; Play.prototype.burst.call(this, w.x - w.dir * 12, w.y + (Math.random() - 0.5) * 130, { tex: 'glowball', tints: w.tints, n: 2, speed: 55, life: 380, grav: 0, scale: 0.6, depth: 37 }); }
    if (w.ghost <= 0) { // it leaves a fading trail of itself behind
      w.ghost = 0.05;
      const q = this.add.image(w.x - w.dir * 8, w.y, 'wavefx', 0).setFlipX(w.dir < 0).setScale(1.5).setDepth(36).setTint(tint).setAlpha(0.4);
      this.tweens.add({ targets: q, alpha: 0, scaleX: 0.9, duration: 230, onComplete: () => q.destroy() });
    }
    if (w.lit <= 0) { w.lit = 0.07; stage.flash(w.x + w.dir * 16, w.y + 24, css(tint), 2.1, 125, 0.26); } // its light races along the ground with it
    this.enemies.getChildren().slice().forEach((e) => { if (!e.dead && !e.k.gentle && Math.abs(e.x - w.x) < 34 && Math.abs(e.y - 10 - w.y) < 105) { e.hp = 0; e.die(); } });
    this.orbs.getChildren().slice().forEach((o) => { if (Math.abs(o.x - w.x) < 34 && Math.abs(o.y - w.y) < 105) this.popOrb(o); });
    this.solids.getChildren().slice().forEach((c) => { if (c.active && c.weak && Math.abs(c.x - w.x) < 30 && Math.abs(c.y - w.y) < 105) this.breakWall(c); });
    const b = this.boss; // no shield stops it: each wave takes a third of a boss's strength, so three waves win
    if (b && b.fight && !b.dead && !w.hit && Math.abs(b.x - w.x) < 40) { w.hit = true; b.blast(Math.ceil(b.maxHp / 3)); }
    if (this.L.onWave) this.L.onWave(this, w);
    if (Math.abs(w.x - w.x0) > 400) { const parts = [w.spr, w.edge]; this.wave = null; this.tweens.add({ targets: parts, alpha: 0, duration: 160, onComplete: () => parts.forEach((o) => o.destroy()) }); }
  },
  /** The two little meters beside the lives, and the glow around whoever is charging. */
  paintTricks() {
    const g = this.trickG;
    if (!g) return;
    const on = !this.L.pick && !this.L.noTricks;
    g.clear(); this.trickL.forEach((l) => l.setVisible(on));
    const who = this.heroes.find((h) => h.charging);
    this.aura.setVisible(!!who);
    if (who) this.aura.setPosition(who.x, who.y - 14).setScale(1.6 + this.waveC * 3.4).setAlpha(0.3 + 0.25 * this.waveC).setTint(RAINBOW[Math.floor(this.t * 14) % 6]);
    if (!on) return;
    const bar = (x, y, k, col) => {
      g.fillStyle(0x141424, 0.92).fillRoundedRect(x, y, 34, 7, 3.5);
      const w = 30 * Math.max(0, Math.min(1, k));
      if (w >= 1) g.fillStyle(col, 1).fillRoundedRect(x + 2, y + 2, Math.max(3, w), 3, 1.5);
    };
    const charging = this.waveC > 0 && !!who, busy = this.waveCool > 0;
    bar(96, H - 24, charging ? this.waveC : 1 - this.waveCool / WAVE_COOL, charging ? RAINBOW[Math.floor(this.t * 20) % 6] : busy ? 0x8088a0 : 0xffe14d);
    // the team shares one wave; everybody has a jet of their own (player two's is the blue one on the right)
    this.heroes.forEach((h, i) => bar(96 + i * 37, H - 13, h.fly > 0 ? h.fly / FLY_TIME : h.flyReady === false ? 0 : 1, h.fly > 0 ? 0xffffff : i ? 0x7fd4ff : this.heroes.length > 1 ? 0xffe14d : 0x7fd4ff));
  },
  /** SWAP steps to the next hero. With two players it steps over the hero the other player is using (the hero menu can still trade). */
  swapHero(h) {
    const other = this.heroes[1 - h.index];
    if (this.L.pick || !other) return Play.prototype.swapHero.call(this, h);
    const list = G.heroes.filter((id) => id !== other.heroId);
    this.pickHero(h, list[(list.indexOf(h.heroId) + 1) % list.length]);
  },

  // ------------------------------------------------------------ the hero menu (hold SWAP): the game waits while you choose
  openPick(h) {
    if (this.pickUI || this.leaving || this.dialog.active) return;
    const ids = G.heroes, n = ids.length, cols = n <= 7 ? n : Math.min(7, Math.ceil(n / 2)), rows = Math.ceil(n / cols), cw = 46, ch = 42; // nine heroes: five and four
    const pw = cols * cw + 20, ph = rows * ch + 58, x0 = Math.round((W - pw) / 2), y0 = Math.round((H - ph) / 2), items = [], cells = [];
    this.physics.world.pause(); this.paused = true; Chip.sfx('select'); Touch.setGo(false); this.prompt.setVisible(false);
    const g = this.add.graphics().setScrollFactor(0).setDepth(960);
    g.fillStyle(0x060a20, 0.6).fillRect(0, 0, W, H);
    g.fillStyle(0x1b2a63, 0.98).fillRoundedRect(x0, y0, pw, ph, 12);
    g.lineStyle(2, 0xffd23f, 1).strokeRoundedRect(x0 + 1, y0 + 1, pw - 2, ph - 2, 11);
    const mark = this.add.graphics().setScrollFactor(0).setDepth(961);
    const two = this.heroes.length > 1, other = two ? this.heroes[1 - h.index] : null, K = KEYS2[h.index];
    items.push(g, mark, label(this, W / 2, y0 + 7, two ? `PLAYER ${h.index + 1}: CHOOSE A HERO` : 'CHOOSE A HERO', { ox: 0.5, color: two && h.index ? '#7fd4ff' : '#ffe14d', depth: 962 }));
    ids.forEach((id, i) => {
      const inRow = Math.min(cols, n - Math.floor(i / cols) * cols); // a short last row sits in the middle
      const cx = x0 + 10 + (i % cols) * cw + cw / 2 + ((cols - inRow) * cw) / 2, cy = y0 + 22 + Math.floor(i / cols) * ch;
      const s = this.add.sprite(cx, cy + 37, 'hero_' + id, 0).setOrigin(0.5, 1).setScrollFactor(0).setDepth(962);
      items.push(s, label(this, cx - 19, cy + 3, String(i + 1), { depth: 962, color: '#9fb0e8', stroke: null, size: 7 }));
      if (other && other.heroId === id) items.push(label(this, cx + 19, cy + 3, 'P' + (other.index + 1), { ox: 1, depth: 962, color: other.index ? '#7fd4ff' : '#ffe14d', stroke: null, size: 7 })); // choosing this one trades heroes
      cells.push({ id, x: cx - cw / 2, y: cy, w: cw, h: ch, s });
    });
    const info = label(this, W / 2, y0 + ph - 31, '', { ox: 0.5, depth: 962 });
    const how = Touch.enabled ? 'TAP A HERO' : two ? `${K.move}: MOVE     ${K.power}: CHOOSE     ${K.swap}: BACK` : 'ARROWS: MOVE     SPACE: CHOOSE     C: BACK';
    items.push(info, label(this, W / 2, y0 + ph - 17, how, { ox: 0.5, depth: 962, color: '#9fe8ff', stroke: null }));
    this.pickUI = { h, ids, cols, cells, items, mark, info, sel: Math.max(0, ids.indexOf(h.heroId)), wait: 0.2, tl: false, tr: false };
    this.paintPick();
  },
  paintPick() {
    const u = this.pickUI, c = u.cells[u.sel], def = HEROES[c.id];
    u.mark.clear().fillStyle(0x3f6cf0, 0.6).fillRoundedRect(c.x + 2, c.y + 1, c.w - 4, c.h - 2, 7).lineStyle(1.2, 0xffe14d, 1).strokeRoundedRect(c.x + 2.5, c.y + 1.5, c.w - 5, c.h - 3, 7);
    u.cells.forEach((q, i) => { if (i === u.sel) q.s.setAlpha(1).play(q.id + '_idle', true); else { q.s.anims.stop(); q.s.setFrame(0).setAlpha(0.8); } });
    u.info.setText(def.name + ': ' + def.powerName).setColor(def.light);
  },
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
  },
  closePick(id) {
    const u = this.pickUI;
    if (!u) return;
    u.items.forEach((o) => o.destroy()); this.pickUI = null;
    this.physics.world.resume();
    // (if the story began to talk while the menu was open, the game goes on waiting for the story)
    const story = this.dialog.active || this.inCut || !!this.fix || !!this.over || this.leaving;
    this.paused = story;
    if (u.h.btn) { u.h.btn.on = false; u.h.btn.used = true; }
    if (!story && id && id !== u.h.heroId) this.pickHero(u.h, id); else Chip.sfx('select');
  },
};

/** Give a scene of the first two games (the walking scene of this one) the tricks. */
export function addTricks(Scene) { Object.defineProperties(Scene.prototype, Object.getOwnPropertyDescriptors(Tricks)); }
