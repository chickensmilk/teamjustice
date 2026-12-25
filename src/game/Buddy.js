// The friends who run along behind a hero on the ground: the hero who is not being played, and the axolotl.
// They have real bodies, so they fall, land, jump up steps and across gaps. If they can't keep up they
// pop away and pop back in beside the hero. They follow the same gravity as the hero (upside down, or floating).
import Phaser from 'phaser';
import { setGravity } from './Hero.js';

const RUN = 118, JUMP = 360;
const SHAPE = { hero: { w: 12, h: 22, ox: 6, oy: 8 }, axolotl: { w: 14, h: 8, ox: 6, oy: 6 } };
const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));

export class Buddy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, owner, kind, tex, gap) {
    super(scene, owner.x - gap, owner.y, tex, 0);
    scene.add.existing(this); scene.physics.add.existing(this);
    this.owner = owner; this.kind = kind; this.gap = gap; this.heroId = null;
    this.setOrigin(0.5, 1).setDepth(17);
    const s = this.shape = SHAPE[kind];
    this.body.setSize(s.w, s.h).setOffset(s.ox, s.oy);
    this.body.setMaxVelocity(260, 430);
    this.go = false; this.away = false; this.stuck = 0; this.markX = this.x; this.gmode = 'down'; this.g = 1;
  }
  setHero(id) { this.heroId = id; this.setTexture('hero_' + id, 0); this.play(id + '_idle', true); }
  // only real ground counts: brushing past a gem or a creature in mid-air is not standing on something
  get onFloor() { const b = this.body; return this.g < 0 ? b.blocked.up : b.blocked.down; }
  pose(name) { if (this.kind === 'hero') this.play(this.heroId + name, true); }

  tick(dt) {
    const sc = this.scene, o = this.owner, b = this.body;
    if (this.away) { if ((o.onFloor && sc.isSafeGround(o)) || o.gmode === 'float') this.warp(o.x, o.y); return; } // wait until the hero stands somewhere safe
    setGravity(this, sc.gravAt(this.x), this.shape);
    const g = this.g;
    b.allowGravity = true;

    // Polly is a bird: she carries her friends
    if (o.bird > 0 || (o.carrier && o.carrier.bird > 0)) {
      const c = o.bird > 0 ? o : o.carrier, y = c.y + (this.kind === 'hero' ? 6 : 12);
      const x = c.x - c.facing * (this.gap * 0.4 - 2); // the whole team hangs on in a row
      b.allowGravity = false; this.setPosition(x, y); b.reset(x, y);
      this.setFlipX(c.facing < 0); this.pose('_fall'); this.stuck = 0; this.go = false;
      return;
    }
    const dx = o.x - this.x, dy = o.y - this.y, adx = Math.abs(dx), floor = this.onFloor;
    if (adx > 190 || Math.abs(dy) > 150 || sc.inHazard(this, floor)) return this.leave();

    if (this.gmode === 'float') { // no gravity: drift along beside the hero
      const tx = o.x - o.facing * this.gap, ty = o.y - (this.kind === 'hero' ? 0 : -4);
      b.setVelocity(Phaser.Math.Clamp((tx - this.x) * 4, -150, 150), Phaser.Math.Clamp((ty - this.y) * 4, -120, 120));
      this.setFlipX(Math.abs(tx - this.x) > 4 ? tx < this.x : o.flipX);
      this.pose('_idle'); if (this.kind !== 'hero') this.anims.resume();
      this.stuck = 0; this.markX = this.x;
      return;
    }

    // run after the hero once they get ahead, stop when close again (in the air: keep going until right beside them)
    if (adx > this.gap + 12) this.go = true; else if (adx < (floor ? this.gap : 4)) this.go = false;
    const dir = this.go ? Math.sign(dx) : 0;
    b.setVelocityX(approach(b.velocity.x, dir * (adx > 70 ? RUN * 1.3 : RUN), (floor ? 900 : 620) * dt));

    const up = dy * g < -12 && o.onFloor && adx < 56; // the hero is standing somewhere higher, close by
    if (floor) {
      const wall = dir !== 0 && (dir > 0 ? b.blocked.right || b.touching.right : b.blocked.left || b.touching.left);
      const edge = dir !== 0 && dy * g < 10 && !sc.solidAt(this.x + dir * 9, this.y + 4 * g);
      if (wall || edge || up) b.setVelocityY(-JUMP * g);
    }
    // trying to get somewhere but not moving? pop over to the hero instead
    if (this.go || up) {
      if (Math.abs(this.x - this.markX) > 6) { this.markX = this.x; this.stuck = 0; } else this.stuck += dt;
      if (this.stuck > 1.2) return this.leave();
    } else { this.stuck = 0; this.markX = this.x; }

    const moving = Math.abs(b.velocity.x) > 12;
    if (dir) this.setFlipX(dir < 0); else if (floor && !moving) this.setFlipX(o.flipX);
    if (this.kind === 'hero') this.pose(!floor ? (b.velocity.y * g < 0 ? '_jump' : '_fall') : moving ? '_walk' : '_idle');
    else if (floor && moving) this.anims.resume(); else this.anims.pause();
  }
  /** Pop out of sight (fell somewhere bad, or got left behind). */
  leave() {
    if (this.away) return;
    this.scene.burst(this.x, this.y - 8, { tints: [0xffffff, 0xcfe8ff], n: 6, speed: 50, life: 260, grav: 0 });
    this.away = true; this.setVisible(false); this.body.enable = false;
  }
  /** Appear at a spot (given as the line where the feet touch). */
  warp(x, y) {
    this.away = false; this.setVisible(true); this.body.enable = true; this.body.allowGravity = true;
    setGravity(this, this.scene.gravAt(x), this.shape);
    this.setPosition(x, y); this.body.reset(x, y);
    this.go = false; this.stuck = 0; this.markX = x;
    this.scene.burst(x, y - 8 * this.g, { tex: 'sparkle', tints: [0xffffff, 0xffe14d], n: 5, speed: 40, life: 260, grav: 0 });
  }
}
