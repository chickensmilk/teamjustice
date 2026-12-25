// The friends who run along behind a hero on the ground: the hero who is not being played, and the axolotl.
// They have real bodies, so they fall, land, jump up steps and across gaps. If they can't keep up they
// pop away and pop back in beside the hero.
import Phaser from 'phaser';

const RUN = 118, JUMP = 360;
const SHAPE = { hero: { w: 12, h: 22, ox: 6, oy: 8 }, axolotl: { w: 14, h: 8, ox: 6, oy: 6 } };
const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));

export class Buddy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, owner, kind, tex, gap) {
    super(scene, owner.x - gap, owner.y, tex, 0);
    scene.add.existing(this); scene.physics.add.existing(this);
    this.owner = owner; this.kind = kind; this.gap = gap; this.heroId = null;
    this.setOrigin(0.5, 1).setDepth(17);
    const s = SHAPE[kind];
    this.body.setSize(s.w, s.h).setOffset(s.ox, s.oy);
    this.body.setMaxVelocity(260, 430);
    this.go = false; this.away = false; this.stuck = 0; this.markX = this.x;
  }
  setHero(id) { this.heroId = id; this.setTexture('hero_' + id, 0); this.play(id + '_idle', true); }
  get onFloor() { return this.body.blocked.down || this.body.touching.down; }

  tick(dt) {
    const sc = this.scene, o = this.owner, b = this.body;
    if (this.away) { if (o.onFloor && sc.isSafeGround(o)) this.warp(o.x, o.y); return; } // wait until the hero stands somewhere safe
    const dx = o.x - this.x, dy = o.y - this.y, adx = Math.abs(dx), floor = this.onFloor;
    if (adx > 190 || Math.abs(dy) > 150 || sc.inHazard(this, floor)) return this.leave();

    // run after the hero once they get ahead, stop when close again (in the air: keep going until right beside them)
    if (adx > this.gap + 12) this.go = true; else if (adx < (floor ? this.gap : 4)) this.go = false;
    const dir = this.go ? Math.sign(dx) : 0;
    b.setVelocityX(approach(b.velocity.x, dir * (adx > 70 ? RUN * 1.3 : RUN), (floor ? 900 : 620) * dt));

    const up = dy < -12 && o.onFloor && adx < 56; // the hero is standing somewhere higher, close by
    if (floor) {
      const wall = dir !== 0 && (dir > 0 ? b.blocked.right || b.touching.right : b.blocked.left || b.touching.left);
      const edge = dir !== 0 && dy < 10 && !sc.solidAt(this.x + dir * 9, this.y + 4);
      if (wall || edge || up) b.setVelocityY(-JUMP);
    }
    // trying to get somewhere but not moving? pop over to the hero instead
    if (this.go || up) {
      if (Math.abs(this.x - this.markX) > 6) { this.markX = this.x; this.stuck = 0; } else this.stuck += dt;
      if (this.stuck > 1.2) return this.leave();
    } else { this.stuck = 0; this.markX = this.x; }

    const moving = Math.abs(b.velocity.x) > 12;
    if (dir) this.setFlipX(dir < 0); else if (floor && !moving) this.setFlipX(o.flipX);
    if (this.kind === 'hero') {
      const id = this.heroId;
      this.play(id + (!floor ? (b.velocity.y < 0 ? '_jump' : '_fall') : moving ? '_walk' : '_idle'), true);
    } else if (floor && moving) this.anims.resume(); else this.anims.pause();
  }
  /** Pop out of sight (fell somewhere bad, or got left behind). */
  leave() {
    if (this.away) return;
    this.scene.burst(this.x, this.y - 8, { tints: [0xffffff, 0xcfe8ff], n: 6, speed: 50, life: 260, grav: 0 });
    this.away = true; this.setVisible(false); this.body.enable = false;
  }
  /** Appear at a spot. */
  warp(x, y) {
    this.away = false; this.setVisible(true); this.body.enable = true;
    this.setPosition(x, y); this.body.reset(x, y);
    this.go = false; this.stuck = 0; this.markX = x;
    this.scene.burst(x, y - 8, { tex: 'sparkle', tints: [0xffffff, 0xffe14d], n: 5, speed: 40, life: 260, grav: 0 });
  }
}
