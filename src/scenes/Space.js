// The finale: Team Justice's spaceship against the giant monster that steers the black hole Beta.
// One fixed screen. The ship has five stations and the number keys choose which one the arrows work:
//   1 MOVE the ship   2 AIM the blaster   3 POWER (how far shots fly)   4 SHIELD   5 STAR BEAM
import Phaser from 'phaser';
import { G, saveGame, saveMuted } from '../state.js';
import { Chip } from '../audio/chip.js';
import { label, W, H } from '../game/ui.js';
import { Touch } from '../game/touch.js';
import { Dialog } from '../game/Dialog.js';

const K = Phaser.Input.Keyboard.KeyCodes;
const NAMES = ['MOVE', 'AIM', 'POWER', 'SHLD', 'BEAM'];
const SHIP_Y = H - 48, BOX_W = 44, BOX_X = (W - BOX_W * 5) / 2, BOX_Y = H - 27;
const METER = 8, MON_HP = 36;
const clamp = Phaser.Math.Clamp;
const range = (power) => 54 + power * 32;

export class Space extends Phaser.Scene {
  constructor() { super('Space'); }

  create() {
    G.level = 'stage5'; G.cp = null; if (G.hearts <= 0) G.hearts = 3; if (G.lives <= 0) G.lives = 3; saveGame();
    Touch.clear(); Touch.setGo(false); Touch.setPlay(true); Touch.setLabels({ jump: 'BACK', power: 'FIRE', swap: 'NEXT' });
    this.t = 0; this.paused = true; this.over = false; this.shieldOut = false;
    this.shots = []; this.foes = []; this.orbs = []; this.rocks = []; this.bits = [];
    this.st = [0, 1]; // the station each player is working (player two starts on the blaster)
    this.vx = 0; this.aim = 0; this.power = 3; this.powT = [0, 0]; this.energy = 100; this.meter = 0; this.cool = 0; this.invuln = 0; this.tinkT = 0; this.helpT = 9;

    this.add.image(0, 0, 'bg_space_sky').setOrigin(0).setDepth(-10);
    this.layers = [0, 1, 2].filter((i) => this.textures.exists('bg_space_' + i)).map((i) => this.add.tileSprite(0, 0, W, H, 'bg_space_' + i).setOrigin(0).setDepth(-9 + i));
    this.hole = this.add.image(W / 2, 30, 'blackhole').setDepth(1).setScale(1.2);
    const m = this.mon = this.add.sprite(W / 2, 64, 'betamonster', 0).setDepth(3);
    m.hp = MON_HP; m.open = false; m.eyeT = 3; m.spawnT = 1.5; m.rockT = 4; m.shotT = 2; m.flash = 0;
    this.ship = this.add.sprite(W / 2, SHIP_Y, 'tjship', 0).setDepth(10).play('tjship_fly');
    this.ring = this.add.image(W / 2, SHIP_Y, 'shieldring').setDepth(11).setVisible(false);
    this.gfx = this.add.graphics().setDepth(9);
    this.beam = this.add.rectangle(0, 0, 14, H, 0xfff3a0).setOrigin(0.5, 1).setDepth(8).setVisible(false);

    this.buildHud();
    const kb = this.input.keyboard;
    this.k = kb.addKeys({ left: K.LEFT, right: K.RIGHT, up: K.UP, down: K.DOWN, a: K.A, d: K.D, w: K.W, s: K.S, x: K.X, z: K.Z, space: K.SPACE, enter: K.ENTER, f: K.F, g: K.G, j: K.J,
      c: K.C, q: K.Q, shift: K.SHIFT, m: K.M, esc: K.ESC, n1: K.ONE, n2: K.TWO, n3: K.THREE, n4: K.FOUR, n5: K.FIVE, p1: K.NUMPAD_ONE, p2: K.NUMPAD_TWO, p3: K.NUMPAD_THREE, p4: K.NUMPAD_FOUR, p5: K.NUMPAD_FIVE });
    this.dialog = new Dialog(this);
    this.tapP = null; this.input.on('pointerdown', (q) => { this.tapP = { x: q.worldX, y: q.worldY }; });
    this.events.once('shutdown', () => { kb.removeAllKeys(true); Touch.setLabels(); Chip.cancelJingle(); });
    this.cameras.main.fadeIn(400);
    Chip.play('space');
    this.time.delayedCall(600, () => this.dialog.say([
      { who: 'beta', text: 'ROOOAAAR! I AM THE BETA MONSTER! MY BLACK HOLE WILL SWALLOW THE WHOLE VARGAS GALAXY!' },
      { who: 'inferno', text: 'Not today! Team Justice, battle stations!' },
      { who: 'water', text: (Touch.enabled ? 'Tap a station to choose it, or use NEXT and BACK. ' : 'The number keys 1 to 5 change your station. ') + "Shoot the monster's EYE when it opens!" },
    ], () => this.banner('SAVE THE GALAXY!', 'HIT THE EYE WHEN IT OPENS')));
    window.__space = this; window.__G = G; // handy for testing in the browser console
  }
  setPaused(v) { this.paused = v; }
  hint() {}
  banner(title, sub) {
    const big = label(this, W / 2, 104, title, { ox: 0.5, oy: 0.5, size: 16, thick: 5, depth: 890 }).setAlpha(0);
    const small = label(this, W / 2, 124, sub || '', { ox: 0.5, oy: 0.5, color: '#ffe14d', depth: 890 }).setAlpha(0);
    this.tweens.add({ targets: [big, small], alpha: 1, duration: 300, hold: 1500, yoyo: true, onComplete: () => { big.destroy(); small.destroy(); } });
  }
  burst(x, y, o = {}) {
    const life = o.life || 400;
    const e = this.add.particles(x, y, o.tex || 'px', { speed: { min: (o.speed || 80) * 0.3, max: o.speed || 80 }, angle: { min: 0, max: 360 }, lifespan: { min: life * 0.6, max: life },
      gravityY: o.grav ?? 0, tint: o.tints || [0xffffff], scale: { start: o.scale || 1, end: 0 }, emitting: false }).setDepth(o.depth || 40);
    e.explode(o.n || 10);
    this.time.delayedCall(life + 120, () => e.destroy());
  }

  buildHud() {
    const fix = (o) => o.setDepth(900);
    this.hearts = [0, 1, 2].map((i) => fix(this.add.image(6 + i * 11, 6, 'heart', 0).setOrigin(0)));
    this.lives = [0, 1, 2].map((i) => fix(this.add.image(6 + i * 19, H - 22, 'emblem', 0).setOrigin(0)));
    fix(this.add.rectangle(W / 2, 8, 124, 8, 0x141424));
    this.bar = fix(this.add.rectangle(W / 2 - 60, 8, 120, 4, 0xff4ae0).setOrigin(0, 0.5));
    label(this, W / 2, 14, 'THE BETA MONSTER', { ox: 0.5, color: '#ff8af0' });
    label(this, W - 6, 5, 'STARS', { ox: 1, color: '#ffe14d' });
    this.pips = Array.from({ length: METER }, (_, i) => fix(this.add.image(W - 8 - i * 9, 20, 'starbit', 0).setOrigin(1, 0)));
    this.boxG = fix(this.add.graphics());
    this.boxText = NAMES.map((n, i) => label(this, BOX_X + i * BOX_W + BOX_W / 2, BOX_Y + 3, (i + 1) + '\n' + n, { ox: 0.5, align: 'center', spacing: 1, stroke: null }));
    this.help = label(this, W / 2, 126, '', { ox: 0.5, color: '#9fe8ff', align: 'center' });
    this.msg = label(this, W / 2, 140, '', { ox: 0.5, color: '#ffe14d', align: 'center' }).setVisible(false); this.msgT = 0;
    this.paintHud();
  }
  say(text, secs = 1.6) { this.msg.setText(text).setVisible(true); this.msgT = secs; }
  paintHud() {
    this.hearts.forEach((h, i) => h.setFrame(i < G.hearts ? 0 : 1));
    this.lives.forEach((l, i) => l.setFrame(i < G.lives ? 0 : 1));
    this.bar.width = 120 * Math.max(0, this.mon.hp / MON_HP);
    this.pips.forEach((p, i) => p.setAlpha(i < this.meter ? 1 : 0.2));
  }
  paintBoxes() {
    const g = this.boxG; g.clear();
    const two = G.players === 2, vals = [null, (this.aim + 60) / 120, this.power / 5, this.energy / 100, this.meter / METER];
    NAMES.forEach((n, i) => {
      const x = BOX_X + i * BOX_W, on1 = this.st[0] === i, on2 = two && this.st[1] === i;
      g.fillStyle(on1 ? 0x2a3f9a : on2 ? 0x1f6a7a : 0x141424, 0.9).fillRect(x + 1, BOX_Y, BOX_W - 2, 26);
      g.lineStyle(1, on1 ? 0xffe14d : on2 ? 0x9fe8ff : 0x3a4266, 1).strokeRect(x + 1.5, BOX_Y + 0.5, BOX_W - 3, 25);
      if (on1 && on2) g.lineStyle(1, 0x9fe8ff, 1).strokeRect(x + 3.5, BOX_Y + 2.5, BOX_W - 7, 21);
      this.boxText[i].setColor(on1 ? '#ffe14d' : on2 ? '#9fe8ff' : '#8a8fb0');
      if (vals[i] !== null) {
        g.fillStyle(0x05060f, 1).fillRect(x + 4, BOX_Y + 21, BOX_W - 8, 2);
        if (i === 1) g.fillStyle(0xffffff, 1).fillRect(x + 4 + vals[i] * (BOX_W - 10), BOX_Y + 20, 2, 4);
        else g.fillStyle(i === 4 && this.meter >= METER ? (Math.floor(this.t * 8) % 2 ? 0xffffff : 0xffe14d) : [0, 0, 0xff9a2e, 0x5affc8, 0xffe14d][i], 1).fillRect(x + 4, BOX_Y + 21, (BOX_W - 8) * clamp(vals[i], 0, 1), 2);
      }
    });
  }

  // ------------------------------------------------------------ controls
  /** What each player is asking for this frame. */
  readInput() {
    const k = this.k, J = Phaser.Input.Keyboard.JustDown, two = G.players === 2, out = [];
    const nums = [[k.n1, k.p1], [k.n2, k.p2], [k.n3, k.p3], [k.n4, k.p4], [k.n5, k.p5]];
    const pick = nums.findIndex((pair) => { const a = J(pair[0]), b = J(pair[1]); return a || b; });
    const any = (...keys) => keys.map((key) => J(key)).some(Boolean);
    if (two) {
      out.push({ axis: (k.right.isDown ? 1 : 0) - (k.left.isDown ? 1 : 0), fire: k.enter.isDown || k.space.isDown || k.x.isDown, fireJust: any(k.enter, k.space, k.x), next: any(k.down), prev: any(k.up), pick });
      out.push({ axis: (k.d.isDown ? 1 : 0) - (k.a.isDown ? 1 : 0), fire: k.f.isDown || k.g.isDown, fireJust: any(k.f, k.g), next: any(k.s, k.q), prev: any(k.w), pick: -1 });
    } else {
      const tNext = Touch.just('swap'), tPrev = Touch.just('jump'), tFire = Touch.just('power');
      out.push({
        axis: (k.right.isDown || k.d.isDown || Touch.right ? 1 : 0) - (k.left.isDown || k.a.isDown || Touch.left ? 1 : 0),
        fire: k.x.isDown || k.z.isDown || k.space.isDown || k.enter.isDown || k.f.isDown || k.j.isDown || !!Touch.power,
        fireJust: any(k.x, k.z, k.space, k.enter, k.f, k.j) || tFire,
        next: any(k.down, k.s, k.c, k.q, k.shift) || tNext, prev: any(k.up, k.w) || tPrev, pick,
      });
    }
    return out;
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.034), k = this.k, J = Phaser.Input.Keyboard.JustDown;
    this.t += dt;
    if (J(k.m)) { G.muted = Chip.toggleMute(); saveMuted(); }
    if (J(k.esc) && !this.over) { this.over = true; saveGame(); this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => this.scene.start('Title')); }
    const p = this.tapP, tap = !!p; this.tapP = null; // taken from the event, so even the quickest tap counts
    let ok = false;
    if (this.dialog.active) { const a = [k.space, k.enter, k.x, k.z, k.f].map((key) => J(key)).some(Boolean), b = Touch.just('jump'), c = Touch.just('power'), d = Touch.just('swap'); ok = a || b || c || d || tap; } // every button says "next" while someone is talking
    this.dialog.update(dt, ok);
    Touch.setDim(this.dialog.active);
    this.layers.forEach((l, i) => { l.tilePositionY -= (8 + i * 14) * dt; });
    this.hole.rotation += dt * 0.5;
    if (this.msgT > 0) { this.msgT -= dt; if (this.msgT <= 0) this.msg.setVisible(false); }
    if (this.paused || this.over) { this.gfx.clear(); this.paintBoxes(); return; }

    // stations
    const two = G.players === 2, ins = this.readInput();
    if (tap && !two && p.y > BOX_Y - 8) { const i = Math.floor((p.x - BOX_X) / BOX_W); if (i >= 0 && i < 5) ins[0].pick = i; } // tap or click a station to choose it
    let move = 0, fire = false, beam = false;
    ins.forEach((inp, i) => {
      let st = this.st[i];
      if (inp.pick >= 0) st = inp.pick;
      if (inp.next) st = (st + 1) % 5;
      if (inp.prev) st = (st + 4) % 5;
      if (st !== this.st[i]) { this.st[i] = st; Chip.sfx('select'); this.helpT = 4; }
      if (st === 0) move += inp.axis;
      else if (st === 1) this.aim = clamp(this.aim + inp.axis * 95 * dt, -60, 60);
      else if (st === 2) { this.powT[i] -= dt; if (!inp.axis) this.powT[i] = 0; else if (this.powT[i] <= 0) { const n = clamp(this.power + inp.axis, 1, 5); if (n !== this.power) { this.power = n; Chip.sfx('text'); } this.powT[i] = 0.2; } }
      else move += inp.axis * 0.5;
      if (st === 4) { if (inp.fireJust) beam = true; } else if (st !== 3 && inp.fire) fire = true;
    });
    // an empty shield stays down until it has charged up a little again
    if (this.shieldOut && this.energy >= 30) this.shieldOut = false;
    const shieldOn = this.st.slice(0, two ? 2 : 1).includes(3) && !this.shieldOut;
    this.energy = clamp(this.energy + (shieldOn ? -24 : 13) * dt, 0, 100);
    if (shieldOn && this.energy <= 0) { this.shieldOut = true; Chip.sfx('tink'); this.say('SHIELD EMPTY! LET IT RECHARGE'); }
    const m = this.mon, low = m.hp <= MON_HP / 2, pull = m.hp <= MON_HP / 4 ? (W / 2 - this.ship.x) * 0.35 : 0; // near the end the black hole drags the ship in
    const target = clamp(move, -1, 1) * 150 + pull;
    this.vx += clamp(target - this.vx, -900 * dt, 900 * dt);
    const ship = this.ship;
    ship.x = clamp(ship.x + this.vx * dt, 14, W - 14);
    this.ring.setPosition(ship.x, ship.y).setVisible(shieldOn).setAlpha(0.6 + Math.sin(this.t * 14) * 0.2);
    if (this.invuln > 0) { this.invuln -= dt; ship.setAlpha(Math.floor(this.invuln * 14) % 2 ? 0.35 : 1); if (this.invuln <= 0) ship.setAlpha(1); }

    // blaster
    const rad = Phaser.Math.DegToRad(this.aim), dx = Math.sin(rad), dy = -Math.cos(rad), reach = range(this.power);
    this.cool -= dt;
    if (fire && !shieldOn && this.cool <= 0) {
      this.cool = 0.13 + this.power * 0.07;
      const s = this.add.sprite(ship.x + dx * 12, ship.y - 4 + dy * 12, 'blast', 0).setDepth(7).setRotation(rad).play('blast_fly');
      s.vx = dx * 270; s.vy = dy * 270; s.left = reach;
      this.shots.push(s); Chip.sfx('laser');
    }
    if (beam) { if (this.meter >= METER) this.fireBeam(); else { Chip.sfx('tink'); this.say('COLLECT ' + (METER - this.meter) + ' MORE STARS FOR THE STAR BEAM'); } }
    const g = this.gfx; g.clear();
    for (let d = 14; d < reach; d += 8) g.fillStyle(d + 8 >= reach ? 0xffe14d : 0xffffff, d + 8 >= reach ? 0.9 : 0.28).fillRect(Math.round(ship.x + dx * d), Math.round(ship.y - 4 + dy * d), d + 8 >= reach ? 3 : 1, d + 8 >= reach ? 3 : 1);

    this.updateMonster(dt, low);
    this.updateThings(dt, shieldOn);
    this.helpT -= dt;
    this.help.setText(this.helpT > 0 ? [
      'ARROWS: FLY LEFT AND RIGHT', 'ARROWS: AIM THE BLASTER', 'ARROWS: SHOTS FLY FARTHER (BUT SLOWER)',
      'SHIELD UP! IT BLOCKS HITS WHILE IT HAS ENERGY', this.meter >= METER ? 'STAR BEAM READY! PRESS FIRE!' : 'CATCH FALLING STARS TO CHARGE THE STAR BEAM',
    ][this.st[0]] : '');
    this.paintBoxes();
  }

  fireBeam() {
    const ship = this.ship, m = this.mon;
    this.meter = 0; Chip.sfx('bigboom'); this.cameras.main.shake(350, 0.01);
    this.beam.setPosition(ship.x, ship.y - 8).setVisible(true).setAlpha(1).setScale(1, 1);
    this.tweens.add({ targets: this.beam, alpha: 0, scaleX: 2.4, duration: 520, onComplete: () => this.beam.setVisible(false) });
    const inBeam = (o) => Math.abs(o.x - ship.x) < 20;
    this.foes.filter(inBeam).forEach((f) => this.killFoe(f));
    this.rocks.filter(inBeam).forEach((r) => { this.burst(r.x, r.y, { tints: [0x9aa0a8, 0xffffff], n: 8 }); r.dead = true; r.destroy(); });
    this.orbs.filter(inBeam).forEach((o) => { o.dead = true; o.destroy(); });
    if (Math.abs(m.x - ship.x) < 56) this.hurtMonster(8); else this.say('THE BEAM MISSED! LINE UP UNDER THE MONSTER');
    this.paintHud();
  }

  // ------------------------------------------------------------ the monster and its swarm
  updateMonster(dt, low) {
    const m = this.mon;
    m.x = W / 2 + Math.sin(this.t * (low ? 0.75 : 0.5)) * (low ? 104 : 84);
    m.y = 64 + Math.sin(this.t * 0.9) * 8;
    this.hole.x = W / 2 + (m.x - W / 2) * 0.25;
    m.eyeT -= dt;
    if (m.eyeT <= 0) { m.open = !m.open; m.eyeT = m.open ? 2.8 : (low ? 2.4 : 3.4); if (m.open) Chip.sfx('alarm'); }
    if (m.flash > 0) m.flash -= dt;
    m.setFrame(m.flash > 0 ? 2 : m.open ? 1 : 0);
    m.spawnT -= dt;
    if (m.spawnT <= 0) {
      m.spawnT = low ? 5.5 : 7.5;
      const n = Math.min(low ? 4 : 3, 8 - this.foes.length);
      for (let i = 0; i < n; i++) this.spawnFoe(i, n);
    }
    m.rockT -= dt;
    if (m.rockT <= 0) {
      m.rockT = low ? 3.2 : 4.6;
      const r = this.add.image(m.x + Phaser.Math.Between(-40, 40), m.y + 20, 'asteroid', Phaser.Math.Between(0, 1)).setDepth(5);
      r.vx = Phaser.Math.Between(-22, 22); r.vy = Phaser.Math.Between(38, 58); r.hp = 2; r.spin = Phaser.Math.FloatBetween(-2, 2);
      this.rocks.push(r);
    }
    m.shotT -= dt;
    if (m.shotT <= 0 && m.open) { m.shotT = low ? 1.2 : 1.7; this.fireOrb(m.x, m.y + 8, 0xff4ae0, low ? 86 : 70); }
  }
  spawnFoe(i, n) {
    const m = this.mon, type = Phaser.Math.Between(0, 2);
    const f = this.add.sprite(m.x, m.y + 10, 'voidling' + type, 0).setDepth(6).play('voidling' + type + '_fly');
    f.type = type; f.hp = type === 2 ? 2 : 1; f.state = 'enter';
    f.sx = 44 + ((W - 88) / Math.max(1, n - 1)) * i + Phaser.Math.Between(-10, 10); f.sy = 100 + (i % 2) * 16 + type * 4;
    f.ph = Math.random() * 6; f.act = 3 + Math.random() * 4;
    this.foes.push(f);
  }
  fireOrb(x, y, tint, speed) {
    const s = this.ship, d = Math.hypot(s.x - x, s.y - y) || 1;
    const o = this.add.sprite(x, y, 'orb2', 0).setDepth(6).setTint(tint).play('orb2_fly');
    o.vx = ((s.x - x) / d) * speed; o.vy = ((s.y - y) / d) * speed; o.tint0 = tint;
    this.orbs.push(o);
  }
  killFoe(f) {
    if (f.dead) return;
    f.dead = true; Chip.sfx('pop');
    this.burst(f.x, f.y, { tints: [0xb070ff, 0xff4ae0, 0xffffff], n: 10, speed: 90 });
    if (G.hearts < 3 && Math.random() < 0.16) { const b = this.add.image(f.x, f.y, 'heart', 0).setDepth(6); b.heart = true; this.bits.push(b); } // a spare heart, when the ship needs one
    else if (Math.random() < 0.6) { const b = this.add.sprite(f.x, f.y, 'starbit', 0).setDepth(6).play('starbit_glow'); this.bits.push(b); }
    f.destroy();
  }
  hurtMonster(n) {
    const m = this.mon;
    if (m.hp <= 0) return;
    m.hp -= n; m.flash = 0.14; Chip.sfx('bosshit'); this.cameras.main.shake(100, 0.005);
    this.burst(m.x, m.y + 2, { tints: [0xffe14d, 0xff4ae0, 0xffffff], n: 12, speed: 120 });
    if (m.hp <= MON_HP / 2 && !m.angry) { m.angry = true; this.say('THE BETA MONSTER IS ANGRY!', 2.2); }
    if (m.hp <= MON_HP / 4 && !m.pulling) { m.pulling = true; this.say('THE BLACK HOLE IS PULLING YOU IN!', 2.4); }
    this.paintHud();
    if (m.hp <= 0) this.win();
  }

  updateThings(dt, shieldOn) {
    const ship = this.ship, m = this.mon;
    const near = (a, b, r) => Math.abs(a.x - b.x) < r && Math.abs(a.y - b.y) < r;
    // our shots
    for (const s of this.shots) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.left -= 270 * dt;
      if (s.left <= 0 || s.y < -8 || s.x < -8 || s.x > W + 8) { if (s.left <= 0) this.burst(s.x, s.y, { tints: [0xffe14d], n: 3, speed: 30, life: 180 }); s.dead = true; continue; }
      const f = this.foes.find((o) => !o.dead && near(s, o, 10));
      if (f) { s.dead = true; f.hp -= 1; if (f.hp <= 0) this.killFoe(f); else { Chip.sfx('hit'); f.setTintFill(0xffffff); this.time.delayedCall(80, () => f.active && f.clearTint()); } continue; }
      const r = this.rocks.find((o) => !o.dead && near(s, o, 10));
      if (r) { s.dead = true; r.hp -= 1; Chip.sfx('hit'); if (r.hp <= 0) { r.dead = true; this.burst(r.x, r.y, { tints: [0x9aa0a8, 0x6a6f7a, 0xffffff], n: 8, speed: 70 }); } continue; }
      if (Math.abs(s.x - m.x) < 46 && Math.abs(s.y - m.y) < 26) {
        const atEye = Math.abs(s.x - m.x) < 17; // the eye is in the middle of its body
        if (m.open && atEye) { if (s.y < m.y + 12) { s.dead = true; this.hurtMonster(1); } } // fly on until it reaches the eye
        else { s.dead = true; this.burst(s.x, s.y, { tints: [0xb070ff], n: 3, speed: 40, life: 200 }); this.tinkT -= 1; if (this.tinkT <= 0) { this.tinkT = 3; Chip.sfx('tink'); this.say(m.open ? 'AIM FOR THE EYE IN THE MIDDLE!' : 'WAIT FOR THE EYE TO OPEN!', 1.2); } }
      }
    }
    // the swarm
    for (const f of this.foes) {
      if (f.dead) continue;
      f.ph += dt;
      if (f.state === 'enter') {
        const dx = f.sx - f.x, dy = f.sy - f.y, d = Math.hypot(dx, dy);
        if (d < 3) f.state = 'hover'; else { f.x += (dx / d) * 90 * dt; f.y += (dy / d) * 90 * dt; }
      } else if (f.state === 'hover') {
        f.x = f.sx + Math.sin(f.ph * 2) * 16; f.y = f.sy + Math.sin(f.ph * 3) * 4;
        f.act -= dt;
        if (f.act <= 0) {
          f.act = 4 + Math.random() * 4;
          if (f.type === 2) this.fireOrb(f.x, f.y + 6, 0xb070ff, 64);
          else { f.state = 'dive'; const d = Math.hypot(ship.x - f.x, ship.y - f.y) || 1, sp = f.type === 1 ? 124 : 92; f.dvx = ((ship.x - f.x) / d) * sp; f.dvy = ((ship.y - f.y) / d) * sp; }
        }
      } else { // dive at the ship, then come back in from the top
        f.x += f.dvx * dt; f.y += f.dvy * dt;
        if (f.y > H + 12 || f.x < -12 || f.x > W + 12) { f.x = f.sx; f.y = -12; f.state = 'enter'; }
      }
      if (near(f, ship, 13) && this.hitShip(shieldOn)) this.killFoe(f);
    }
    for (const r of this.rocks) {
      if (r.dead) continue;
      r.x += r.vx * dt; r.y += r.vy * dt; r.rotation += r.spin * dt;
      if (r.y > H + 12) r.dead = true;
      else if (near(r, ship, 13) && this.hitShip(shieldOn)) { r.dead = true; this.burst(r.x, r.y, { tints: [0x9aa0a8, 0xffffff], n: 8 }); }
    }
    for (const o of this.orbs) {
      if (o.dead) continue;
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.y > H + 8 || o.x < -8 || o.x > W + 8) o.dead = true;
      else if (near(o, ship, 10) && this.hitShip(shieldOn)) { o.dead = true; this.burst(o.x, o.y, { tints: [o.tint0, 0xffffff], n: 6 }); }
    }
    for (const b of this.bits) {
      if (b.dead) continue;
      b.y += 46 * dt;
      if (b.y > H + 8) b.dead = true;
      else if (near(b, ship, 15) && b.heart) { b.dead = true; Chip.sfx('heart'); G.hearts = Math.min(3, G.hearts + 1); this.paintHud(); }
      else if (near(b, ship, 15)) { b.dead = true; Chip.sfx('gem'); G.gems += 1; if (this.meter < METER) { this.meter += 1; if (this.meter >= METER) { Chip.sfx('powerup'); this.say('STAR BEAM READY! GO TO STATION 5 AND FIRE!', 2.6); } } this.paintHud(); }
    }
    const sweep = (list) => list.filter((o) => { if (o.dead) { if (o.active) o.destroy(); return false; } return true; });
    this.shots = sweep(this.shots); this.foes = sweep(this.foes); this.rocks = sweep(this.rocks); this.orbs = sweep(this.orbs); this.bits = sweep(this.bits);
  }
  /** Something touched the ship. Returns true when the thing should be used up. */
  hitShip(shieldOn) {
    const ship = this.ship;
    if (shieldOn) { this.energy = Math.max(0, this.energy - 14); Chip.sfx('shield'); this.burst(ship.x, ship.y - 10, { tints: [0x5affc8, 0xffffff], n: 6, speed: 60 }); return true; }
    if (this.invuln > 0) return false;
    G.hearts -= 1; this.invuln = 1.6; Chip.sfx('hurt'); this.cameras.main.shake(140, 0.008);
    this.burst(ship.x, ship.y, { tints: [0xff3b5c, 0xffffff], n: 10, speed: 90 });
    if (G.hearts <= 0) this.loseLife();
    this.paintHud();
    return true;
  }
  loseLife() {
    G.lives -= 1; G.hearts = 0; Chip.sfx('explode');
    this.burst(this.ship.x, this.ship.y, { tints: [0xff9a1f, 0xffe14d, 0xffffff], n: 24, speed: 140, life: 700 });
    if (G.lives <= 0) {
      this.over = true; this.ship.setVisible(false); this.ring.setVisible(false); Chip.stop(); this.paintHud();
      this.time.delayedCall(700, () => this.cameras.main.fadeOut(500));
      this.time.delayedCall(1250, () => this.scene.start('GameOver', { level: 'space' }));
      return;
    }
    // a fresh ship: full hearts, a moment of safety, and the sky cleared of shots
    G.hearts = 3; this.invuln = 2.6; this.energy = 100;
    this.orbs.forEach((o) => { o.dead = true; });
    this.ship.x = W / 2; this.vx = 0;
    this.say('SHIP REPAIRED! ' + G.lives + (G.lives === 1 ? ' LIFE LEFT' : ' LIVES LEFT'), 2);
    saveGame();
  }
  win() {
    this.over = true; Chip.stop(); this.gfx.clear(); this.ring.setVisible(false);
    const m = this.mon;
    [...this.foes, ...this.rocks, ...this.orbs].forEach((o) => { this.burst(o.x, o.y, { tints: [0xb070ff, 0xffffff], n: 6 }); o.destroy(); });
    [...this.shots, ...this.bits].forEach((o) => o.destroy());
    this.foes = []; this.rocks = []; this.orbs = []; this.shots = []; this.bits = [];
    for (let i = 0; i < 10; i++) this.time.delayedCall(i * 170, () => { Chip.sfx(i % 3 ? 'explode' : 'bigboom'); this.burst(m.x + Phaser.Math.Between(-46, 46), m.y + Phaser.Math.Between(-26, 26), { tints: [0xff4ae0, 0xffe14d, 0xffffff], n: 18, speed: 150, life: 600 }); this.cameras.main.shake(150, 0.008); });
    this.tweens.add({ targets: m, alpha: 0, scale: 0.2, angle: 40, delay: 1500, duration: 900 });
    this.tweens.add({ targets: this.hole, scale: 0, delay: 1900, duration: 1400, ease: 'Sine.easeIn' });
    this.time.delayedCall(3500, () => Chip.jingle('clear', () => this.dialog.say([
      { who: 'everyone', text: 'WE WIN!' },
      { who: 'water', text: 'The black hole Beta is gone. The Vargas Galaxy is safe!' },
      { who: 'inferno', text: "Great flying, Team Justice. Let's head back to our base!" },
    ], () => {
      this.over = true; G.hearts = 3; G.lives = 3; saveGame();
      this.tweens.add({ targets: this.ship, y: -30, duration: 900, ease: 'Sine.easeIn' });
      this.time.delayedCall(700, () => this.cameras.main.fadeOut(500));
      this.time.delayedCall(1250, () => this.scene.start('Play', { level: 'ending' }));
    })));
  }
}
