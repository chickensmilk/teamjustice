// A hero the player controls: running, jumping, using a power, swapping.
import Phaser from 'phaser';
import { HEROES } from '../gfx/heroes.js';
import { Chip } from '../audio/chip.js';

const RUN = 118, ACC_GROUND = 900, ACC_AIR = 620, COYOTE = 0.1, BUFFER = 0.12;
// A quick tap is a small hop. Holding the button keeps the hero rising, for a much higher jump.
const JUMP = 280, HOLD = 0.1, HOP = 110;
const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));

export class Hero extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, heroId, pad, index) {
    super(scene, x, y, 'hero_' + heroId, 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.pad = pad; this.index = index;
    this.setOrigin(0.5, 1).setDepth(20);
    this.body.setSize(12, 22).setOffset(6, 8);
    this.body.setMaxVelocity(260, 430);
    this.body.setCollideWorldBounds(true);
    this.facing = 1; this.holdT = 0; this.jumping = false; this.coyote = 0; this.buffer = 0; this.cool = 0; this.cast = 0; this.stun = 0; this.invuln = 0;
    this.safe = { x, y }; this.safeTick = 0; this.frozen = false;
    this.setHero(heroId);
  }
  setHero(id) { this.heroId = id; this.def = HEROES[id]; this.setTexture('hero_' + id, 0); this.play(id + '_idle', true); }
  get onFloor() { return this.body.blocked.down || this.body.touching.down; }

  tick(dt) {
    const b = this.body, pad = this.pad, id = this.heroId;
    if (this.invuln > 0) { this.invuln -= dt; this.setAlpha(this.invuln > 0 && Math.floor(this.invuln * 14) % 2 ? 0.35 : 1); }
    if (this.frozen) { b.setVelocityX(0); this.play(id + '_idle', true); return; }
    if (this.stun > 0) { this.stun -= dt; this.play(id + '_hurt', true); return; }
    this.cool -= dt; this.cast -= dt;

    const dir = (pad.right() ? 1 : 0) - (pad.left() ? 1 : 0);
    if (dir) this.facing = dir;
    b.setVelocityX(approach(b.velocity.x, dir * RUN, (this.onFloor ? ACC_GROUND : ACC_AIR) * dt));
    this.setFlipX(this.facing < 0);

    this.coyote = this.onFloor ? COYOTE : this.coyote - dt;
    this.buffer = pad.jumpJust() ? BUFFER : this.buffer - dt;
    if (this.buffer > 0 && this.coyote > 0) {
      b.setVelocityY(-JUMP); this.buffer = 0; this.coyote = 0; this.jumping = true; this.holdT = HOLD;
      Chip.sfx('jump'); this.scene.burst(this.x, this.y, { tints: [0xffffff, 0xdddddd], n: 4, speed: 40, life: 260, grav: -20 });
    }
    if (this.jumping) {
      if (!pad.jump()) { this.holdT = 0; if (b.velocity.y < -HOP) b.setVelocityY(-HOP); } // let go early for a short hop
      else if (this.holdT > 0 && !b.blocked.up) { this.holdT -= dt; b.setVelocityY(-JUMP); } // still holding: keep rising
      if (b.velocity.y >= 0) this.jumping = false;
    }

    if (pad.powerJust() && this.cool <= 0) { this.cool = 0.28; this.cast = 0.18; this.scene.usePower(this); }
    if (pad.swapJust()) this.scene.swapHero(this);
    if (pad.downJust()) this.scene.interact(this);

    if (this.cast > 0) this.play(id + '_cast', true);
    else if (!this.onFloor) this.play(id + (b.velocity.y < 0 ? '_jump' : '_fall'), true);
    else if (Math.abs(b.velocity.x) > 12) this.play(id + '_walk', true);
    else this.play(id + '_idle', true);

    // remember the last solid spot, to come back to after a fall
    this.safeTick -= dt;
    if (this.onFloor && this.safeTick <= 0 && this.scene.isSafeGround(this)) { this.safe = { x: this.x, y: this.y }; this.safeTick = 0.2; }
  }
  /** While the story is talking: no controls, but the hero still lands and then stands still. */
  rest(dt) {
    const b = this.body, pad = this.pad, id = this.heroId;
    if (this.invuln > 0) { this.invuln -= dt; this.setAlpha(this.invuln > 0 && Math.floor(this.invuln * 14) % 2 ? 0.35 : 1); }
    pad.jumpJust(); pad.powerJust(); pad.swapJust(); pad.downJust(); // forget buttons pressed meanwhile
    this.buffer = 0; this.jumping = false; this.holdT = 0;
    b.setVelocityX(approach(b.velocity.x, 0, ACC_GROUND * dt));
    if (this.stun > 0) { this.stun -= dt; this.play(id + '_hurt', true); }
    else if (!this.onFloor) this.play(id + (b.velocity.y < 0 ? '_jump' : '_fall'), true);
    else this.play(id + '_idle', true);
  }
  knock(fromX) {
    this.stun = 0.32; this.invuln = 1.7;
    this.body.setVelocity(this.x < fromX ? -140 : 140, -210);
  }
  place(x, y) { this.setPosition(x, y); this.body.reset(x, y); this.safe = { x, y }; }
}
