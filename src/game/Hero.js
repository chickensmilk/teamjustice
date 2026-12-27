// A hero the player controls: running, jumping, using a power, swapping.
import Phaser from 'phaser';
import { HEROES } from '../gfx/heroes.js';
import { Chip } from '../audio/chip.js';

const RUN = 118, ACC_GROUND = 900, ACC_AIR = 620, COYOTE = 0.1, BUFFER = 0.12;
// A quick tap is a small hop. Holding the button keeps the hero rising, for a much higher jump.
const JUMP = 280, HOLD = 0.1, HOP = 110;
const BIRD_TIME = 3.4;
// Polly's animal shapes. The power button steps through them: bird, dog, cat, then back to Polly.
const FORMS = { bird: { tex: 'pollybird', anim: 'pollybird_fly' }, dog: { tex: 'pollydog', anim: 'pollydog_walk' }, cat: { tex: 'pollycat', anim: 'pollycat_walk' } };
const NEXT_FORM = { none: 'bird', bird: 'dog', dog: 'cat', cat: null };
const SHAPE = { w: 12, h: 22, ox: 6, oy: 8 };
const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));

/**
 * Which way gravity pulls a hero or a friend: 'down' (normal), 'up' (they walk on the ceiling)
 * or 'float' (no gravity at all). `y` always stays the line where their feet touch.
 */
export function setGravity(s, mode, shape) {
  if (s.gmode === mode) return;
  const was = s.gmode === 'up', now = mode === 'up';
  s.gmode = mode; s.g = now ? -1 : 1;
  s.body.setGravityY(now ? -1800 : mode === 'float' ? -900 : 0);
  if (was !== now) {
    s.setFlipY(now).setOrigin(0.5, now ? 0 : 1);
    s.body.setOffset(shape.ox, now ? 0 : shape.oy);
    s.y += now ? -shape.h : shape.h; // the body stays where it was; only the feet change sides
  }
}

export class Hero extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, heroId, pad, index) {
    super(scene, x, y, 'hero_' + heroId, 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.pad = pad; this.index = index;
    this.setOrigin(0.5, 1).setDepth(20);
    this.body.setSize(SHAPE.w, SHAPE.h).setOffset(SHAPE.ox, SHAPE.oy);
    this.body.setMaxVelocity(260, 430);
    this.body.setCollideWorldBounds(true);
    this.facing = 1; this.holdT = 0; this.jumping = false; this.coyote = 0; this.buffer = 0; this.cool = 0; this.cast = 0; this.stun = 0; this.invuln = 0;
    this.safe = { x, y }; this.safeTick = 0; this.frozen = false;
    this.gmode = 'down'; this.g = 1;
    this.fly = 0; this.charging = false; // the second game's tricks: flying on a jet of power, charging the team wave
    this.form = null; this.formSpr = null; this.bird = 0; this.birdAir = 0; this.carrier = null; this.airBoost = true; this.lifted = false;
    this.setHero(heroId);
  }
  setHero(id) { this.setForm(null); this.heroId = id; this.def = HEROES[id]; this.setTexture('hero_' + id, 0); this.play(id + '_idle', true); }
  // only real ground counts: brushing past a gem or a creature in mid-air is not standing on something
  get onFloor() { const b = this.body; return this.g < 0 ? b.blocked.up : b.blocked.down; }

  tick(dt) {
    const b = this.body, pad = this.pad, id = this.heroId, sc = this.scene;
    setGravity(this, sc.gravAt(this.x), SHAPE);
    const g = this.g, float = this.gmode === 'float';
    if (this.invuln > 0) { this.invuln -= dt; this.setAlpha(this.invuln > 0 && Math.floor(this.invuln * 14) % 2 ? 0.35 : 1); }
    if (this.carried()) return;
    if (this.frozen) { if (this.fly > 0) { this.fly = 0; b.allowGravity = true; } this.charging = false; b.setVelocityX(0); this.play(id + '_idle', true); return; }
    if (this.stun > 0) { this.stun -= dt; this.play(id + '_hurt', true); return; }
    this.cool -= dt; this.cast -= dt;

    const dir = (pad.right() ? 1 : 0) - (pad.left() ? 1 : 0);
    if (dir) this.facing = dir;
    b.setVelocityX(approach(b.velocity.x, dir * (float ? RUN * 0.8 : this.form === 'dog' ? RUN * 1.5 : RUN), (this.onFloor ? ACC_GROUND : ACC_AIR) * dt)); // Polly the dog runs fast
    this.setFlipX(this.facing < 0);
    if (this.onFloor) this.airBoost = true;

    if (float) {
      // no gravity here: hold jump to drift up, let go to sink slowly
      pad.jumpJust(); this.jumping = false; this.buffer = 0;
      b.setVelocityY(approach(b.velocity.y, pad.jump() ? -92 : 44, 460 * dt));
    } else if (this.form === 'bird') {
      // Polly as a bird: every tap of jump is a flap, and she glides down slowly. Her wings tire after a few
      // seconds in the air (`bird` counts down) and rest again as soon as she lands.
      this.jumping = false; this.birdAir += dt;
      if (this.onFloor && this.birdAir > 0.35) this.bird = 0;
      if (this.bird > 0) this.bird = Math.max(0, this.bird - dt);
      if (pad.jumpJust()) {
        if (this.bird > 0) { b.setVelocityY(-178 * g); Chip.sfx('flap'); }
        else if (this.onFloor) { this.bird = BIRD_TIME; this.birdAir = 0; b.setVelocityY(-190 * g); Chip.sfx('flap'); }
      }
      if (this.bird > 0 && b.velocity.y * g > 58) b.setVelocityY(58 * g);
      if (this.y < 40 && b.velocity.y < 0) b.setVelocityY(0); // no flying off the top of the world
      if (this.gmode !== 'down') this.setForm(null);
    } else {
      this.coyote = this.onFloor ? COYOTE : this.coyote - dt;
      this.buffer = pad.jumpJust() ? BUFFER : this.buffer - dt;
      if (this.buffer > 0 && this.coyote > 0) {
        b.setVelocityY(-JUMP * g); this.buffer = 0; this.coyote = 0; this.jumping = true; this.holdT = this.form === 'cat' ? HOLD * 1.8 : HOLD; // Polly the cat jumps higher
        Chip.sfx('jump'); sc.burst(this.x, this.y, { tints: [0xffffff, 0xdddddd], n: 4, speed: 40, life: 260, grav: -20 });
      }
      if (this.jumping) {
        const bump = g > 0 ? b.blocked.up : b.blocked.down;
        if (!pad.jump()) { this.holdT = 0; if (b.velocity.y * g < -HOP) b.setVelocityY(-HOP * g); } // let go early for a short hop
        else if (this.holdT > 0 && !bump) { this.holdT -= dt; b.setVelocityY(-JUMP * g); } // still holding: keep rising
        if (b.velocity.y * g >= 0) this.jumping = false;
      }
    }

    if (sc.heroButtons) sc.heroButtons(this, dt); // the second game: buttons can be held and combined
    else {
      if (pad.powerJust() && this.cool <= 0) { this.cool = 0.28; this.cast = 0.18; sc.usePower(this); }
      if (pad.swapJust()) sc.swapHero(this);
    }
    if (pad.itemJust() && sc.useItem) sc.useItem(this); // the second game: a gadget in the pocket
    if (pad.downJust()) sc.interact(this);

    const has = (a) => sc.anims.exists(id + a);
    if (this.form) this.showForm();
    else if (this.charging) this.play(id + (has('_charge') ? '_charge' : '_cast'), true);
    else if (this.fly > 0) this.play(id + (has('_fly') ? '_fly' : '_jump'), true);
    else if (this.cast > 0) this.play(id + '_cast', true);
    else if (!this.onFloor) this.play(id + (b.velocity.y * g < 0 ? '_jump' : '_fall'), true);
    else if (Math.abs(b.velocity.x) > 12 && !(b.velocity.x > 0 ? b.blocked.right : b.blocked.left)) this.play(id + '_walk', true); // pushing on a wall is not running
    else this.play(id + '_idle', true);

    // remember the last solid spot, to come back to after a fall
    this.safeTick -= dt;
    if (this.onFloor && this.safeTick <= 0 && sc.isSafeGround(this)) { this.safe = { x: this.x, y: this.y }; this.safeTick = 0.2; }
  }
  /** While the story is talking: no controls, but the hero still lands and then stands still. */
  rest(dt) {
    const b = this.body, pad = this.pad, id = this.heroId;
    setGravity(this, this.scene.gravAt(this.x), SHAPE);
    if (this.invuln > 0) { this.invuln -= dt; this.setAlpha(this.invuln > 0 && Math.floor(this.invuln * 14) % 2 ? 0.35 : 1); }
    pad.jumpJust(); pad.powerJust(); pad.swapJust(); pad.downJust(); pad.itemJust(); // forget buttons pressed meanwhile
    this.buffer = 0; this.jumping = false; this.holdT = 0; this.carrier = null; this.bird = 0; this.fly = 0; this.charging = false;
    if (this.form) this.showForm();
    if (this.lifted) return; // a story moment is moving this hero
    b.allowGravity = true;
    b.setVelocityX(approach(b.velocity.x, 0, ACC_GROUND * dt));
    if (this.gmode === 'float') b.setVelocityY(approach(b.velocity.y, 0, 300 * dt));
    if (this.stun > 0) { this.stun -= dt; this.play(id + '_hurt', true); }
    else if (!this.onFloor && this.gmode !== 'float') this.play(id + (b.velocity.y * this.g < 0 ? '_jump' : '_fall'), true);
    else this.play(id + '_idle', true);
  }

  // ---- Polly's power: turn into a rainbow bird, a dog or a cat, and back
  /** Step to the next shape. Returns its name ('bird', 'dog', 'cat' or 'none'), or null if she can't change here. */
  morph() {
    if (this.gmode !== 'down') return null;
    const next = NEXT_FORM[this.form || 'none'];
    this.setForm(next);
    if (next === 'bird') { // she takes off straight away
      this.bird = BIRD_TIME; this.birdAir = 0; this.body.setVelocityY(-190);
      // a friend standing close by gets carried along
      const other = this.scene.heroes.find((o) => o !== this);
      if (other && Math.abs(other.x - this.x) < 44 && Math.abs(other.y - this.y) < 40 && other.bird <= 0) other.carrier = this;
    }
    return next || 'none';
  }
  setForm(f) {
    if ((this.form || null) === (f || null)) return;
    this.scene.burst(this.x, this.y - 12, { tex: 'sparkle', tints: [0xff4d4d, 0xffe14d, 0x4fd35a, 0x3f8cff], n: 8, speed: 70, life: 320, grav: 0 });
    this.form = f || null; this.bird = 0;
    if (!f) { if (this.formSpr) this.formSpr.setVisible(false); this.setVisible(true); return; }
    if (!this.formSpr) this.formSpr = this.scene.add.sprite(this.x, this.y, FORMS[f].tex, 0).setOrigin(0.5, 1).setDepth(21);
    this.formSpr.setTexture(FORMS[f].tex, 0).setVisible(true).play(FORMS[f].anim);
    this.setVisible(false); this.showForm();
  }
  showForm() {
    const s = this.formSpr;
    if (!s || !this.form) return;
    s.setPosition(this.x, this.y - (this.form === 'bird' ? 2 : 0)).setFlipX(this.facing < 0).setAlpha(this.alpha);
    if (this.form !== 'bird') { if (Math.abs(this.body.velocity.x) > 12) s.anims.resume(); else s.anims.pause(); }
  }
  /** Being carried by Polly the bird? Then hang underneath her and do nothing else. */
  carried() {
    const c = this.carrier;
    if (!c) return false;
    if (c.bird <= 0 || !c.active) { this.carrier = null; this.body.allowGravity = true; return false; }
    this.body.allowGravity = false;
    this.setPosition(c.x, c.y + 6); this.body.reset(c.x, c.y + 6);
    this.setFlipX(c.facing < 0); this.facing = c.facing;
    this.play(this.heroId + '_fall', true);
    return true;
  }

  knock(fromX) {
    this.stun = 0.32; this.invuln = 1.7; this.bird = 0; this.fly = 0; this.charging = false; this.body.allowGravity = true;
    this.body.setVelocity(this.x < fromX ? -140 : 140, -210 * this.g);
  }
  place(x, y) {
    this.bird = 0; this.fly = 0; this.carrier = null; this.body.allowGravity = true;
    setGravity(this, this.scene.gravAt(x), SHAPE); // turn the right way up for that spot before standing there
    this.setPosition(x, y); this.body.reset(x, y); this.safe = { x, y };
  }
  destroy(fromScene) { if (this.formSpr) { this.formSpr.destroy(); this.formSpr = null; } super.destroy(fromScene); }
}
