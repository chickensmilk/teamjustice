// Creatures that get in the way, and King Mischief himself.
import Phaser from 'phaser';
import { Chip } from '../audio/chip.js';

// How each kind moves: 'charge' runs at a hero it sees, 'hop' jumps about, 'pounce' leaps at a hero,
// 'roll' just patrols, 'fly' hovers in the air. 'immune' is a power that can't hurt it, 'weak' one that hurts double.
export const KINDS = {
  // Creature Canyon
  dog: { tex: 'dog', anim: 'dog_walk', w: 20, h: 14, ox: 4, oy: 6, speed: 46, hp: 1, ai: 'charge', rush: 98 },
  cat: { tex: 'cat', anim: 'cat_walk', w: 16, h: 14, ox: 4, oy: 6, speed: 40, hp: 1, ai: 'hop' },
  blob: { tex: 'blob', anim: 'blob_walk', w: 20, h: 22, ox: 4, oy: 6, speed: 20, hp: 3, ai: 'pounce' },
  // Power Plains
  spark: { tex: 'spark', anim: 'spark_walk', w: 16, h: 14, ox: 4, oy: 6, speed: 30, hp: 1, ai: 'charge', rush: 112 },
  zapfly: { tex: 'zapfly', anim: 'zapfly_fly', w: 14, h: 12, ox: 4, oy: 5, speed: 34, hp: 1, ai: 'fly', range: 40, hover: 26 },
  // Magic Mountain
  ember: { tex: 'ember', anim: 'ember_walk', w: 16, h: 14, ox: 4, oy: 8, speed: 22, hp: 2, ai: 'pounce', immune: 'fire', tip: 'EMBERS ARE MADE OF FIRE!\nUSE WATER ON THEM!' },
  snowy: { tex: 'snowy', anim: 'snowy_walk', w: 16, h: 15, ox: 4, oy: 7, speed: 48, hp: 2, ai: 'roll', weak: 'fire' },
  // Mt. Mischief
  bat: { tex: 'bat', anim: 'bat_fly', w: 12, h: 10, ox: 7, oy: 5, speed: 40, hp: 1, ai: 'fly', range: 48, hover: 44, swoop: true },
  imp: { tex: 'imp', anim: 'imp_walk', w: 14, h: 18, ox: 4, oy: 6, speed: 38, hp: 2, ai: 'charge', rush: 90 },
};

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, kind) {
    const k = KINDS[kind], fly = k.ai === 'fly';
    super(scene, x, fly ? y - k.hover : y, k.tex, 0);
    scene.add.existing(this); scene.physics.add.existing(this);
    this.kind = kind; this.k = k; this.hp = k.hp; this.dir = Math.random() < 0.5 ? -1 : 1;
    this.setOrigin(0.5, 1).setDepth(15);
    this.body.setSize(k.w, k.h).setOffset(k.ox, k.oy);
    this.body.allowGravity = !fly;
    this.home = { x: this.x, y: this.y }; this.t = Math.random() * 6;
    this.play(k.anim);
    this.hop = 1 + Math.random(); this.stun = 0; this.flash = 0; this.dead = false;
  }
  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (this.dead) return;
    const sc = this.scene, dt = delta / 1000, b = this.body, k = this.k;
    const near = Math.abs(this.x - sc.cameras.main.midPoint.x) < 300;
    b.enable = near || this.stun > 0;
    if (!near || sc.paused) { // far away, or the story is talking: stand still
      if (b.enable) { b.setVelocityX(0); if (!b.allowGravity) b.setVelocityY(0); }
      if (sc.paused) this.anims.pause();
      return;
    }
    if (this.anims.isPaused) this.anims.resume();
    if (this.flash > 0) { this.flash -= dt; if (this.flash <= 0) this.clearTint(); }
    if (this.stun > 0) { // floating inside a water bubble
      this.stun -= dt; b.setVelocity(0, -14); b.allowGravity = false;
      if (this.bub) this.bub.setPosition(this.x, this.y - this.height / 2);
      if (this.stun <= 0) { if (this.hp <= 0) return this.die(); b.allowGravity = k.ai !== 'fly'; if (this.bub) { this.bub.destroy(); this.bub = null; } }
      return;
    }
    const floor = b.blocked.down || b.touching.down;
    const hero = sc.nearestHero(this.x, this.y);
    const dx = hero ? hero.x - this.x : 999, dy = hero ? hero.y - this.y : 999;
    if (b.blocked.left) this.dir = 1; else if (b.blocked.right) this.dir = -1;
    if (k.ai === 'fly') { // hover back and forth around its spot; bats dive at a hero underneath them
      this.t += dt;
      if (this.x > this.home.x + k.range) this.dir = -1; else if (this.x < this.home.x - k.range) this.dir = 1;
      let ty = this.home.y + Math.sin(this.t * 3) * 6, vx = this.dir * k.speed;
      if (k.swoop && Math.abs(dx) < 84 && dy > 0 && dy < 80) { ty = hero.y - 10; this.dir = Math.sign(dx) || this.dir; vx = this.dir * k.speed * 1.5; }
      b.setVelocity(vx, Phaser.Math.Clamp((ty - this.y) * 4, -70, 70));
      this.setFlipX(this.dir < 0);
      return;
    }
    let speed = k.speed;
    if (k.ai === 'charge' && Math.abs(dx) < 96 && Math.abs(dy) < 28) { this.dir = Math.sign(dx) || this.dir; speed = k.rush; }
    if (floor && !sc.solidAt(this.x + this.dir * (k.w / 2 + 3), this.y + 5)) { // don't walk off ledges
      if (speed > 60) speed = 0; else this.dir = -this.dir;
    }
    if (floor && (k.ai === 'hop' || k.ai === 'pounce')) {
      this.hop -= dt;
      if (this.hop <= 0) {
        this.hop = k.ai === 'hop' ? 1.2 + Math.random() * 1.2 : 2 + Math.random();
        if (k.ai === 'hop') b.setVelocityY(-235);
        else if (Math.abs(dx) < 110) { this.dir = Math.sign(dx) || this.dir; b.setVelocityY(-215); }
      }
    }
    if (k.ai === 'pounce' && !floor) speed = 55;
    b.setVelocityX(this.dir * speed);
    this.setFlipX(this.dir < 0);
  }
  /** kind: 'fire' | 'water' | 'stomp' | other */
  hit(kind) {
    if (this.dead) return;
    if (this.k.immune === kind) { Chip.sfx('tink'); this.scene.hint(this.k.tip); return; }
    this.hp -= this.k.weak === kind ? 2 : 1;
    if (kind === 'water') {
      this.stun = this.hp <= 0 ? 0.8 : 1.5;
      if (!this.bub) this.bub = this.scene.add.image(this.x, this.y - this.height / 2, 'bubblebig').setDepth(16).setScale(this.k.h > 18 ? 1.15 : 0.95);
      Chip.sfx('water');
      return;
    }
    Chip.sfx(kind === 'stomp' ? 'stomp' : 'hit');
    if (this.hp <= 0) return this.die();
    this.setTintFill(0xffffff); this.flash = 0.12;
    if (this.body.allowGravity) this.body.setVelocityY(-120);
  }
  die() {
    if (this.dead) return;
    this.dead = true;
    const sc = this.scene;
    if (this.bub) { this.bub.destroy(); Chip.sfx('pop'); }
    sc.burst(this.x, this.y - 8, { tints: [0xffffff, 0xffe14d, 0xff9a1f], n: 12, speed: 90, life: 420, grav: 60 });
    if (Math.random() < 0.6) sc.dropGem(this.x, this.y - 8);
    this.destroy();
  }
  destroy(fromScene) { if (this.bub) { this.bub.destroy(); this.bub = null; } super.destroy(fromScene); }
}

/** King Mischief. Fire bounces off his magic shield; water breaks the shield. */
export class Boss extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, arena) {
    super(scene, x, y, 'mischief', 0);
    scene.add.existing(this); scene.physics.add.existing(this);
    this.setOrigin(0.5, 1).setDepth(18).play('mischief_idle');
    this.body.setSize(22, 34).setOffset(9, 10); this.body.allowGravity = false;
    this.arena = arena; this.maxHp = 6; this.hp = 6; this.fight = false; this.dead = false; this.home = { x, y };
    this.aura = true; this.dizzy = 0; this.safeT = 0; this.shoot = 2; this.move = 0; this.tx = x; this.ty = y; this.t = 0;
    this.shield = scene.add.image(x, y - 22, 'bubblebig').setScale(1.9).setTint(0xff4ae0).setDepth(19).setAlpha(0.85);
  }
  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    const sc = this.scene, dt = delta / 1000, a = this.arena;
    this.t += dt;
    this.shield.setPosition(this.x, this.y - 22).setVisible(this.aura && !this.dead).setScale(1.9 + Math.sin(this.t * 8) * 0.08);
    if (!this.fight || this.dead || sc.paused) { this.body.setVelocity(0, 0); return; }
    if (this.safeT > 0) { this.safeT -= dt; this.setAlpha(Math.floor(this.safeT * 16) % 2 ? 0.4 : 1); if (this.safeT <= 0) this.setAlpha(1); }
    if (this.dizzy > 0) { // shield is down: he sinks to the floor and can be hit
      this.dizzy -= dt; this.tx = this.x; this.ty = a.floor - 2;
      this.setAngle(Math.sin(this.t * 14) * 6);
      if (this.dizzy <= 0) this.raiseShield();
    } else {
      this.setAngle(0);
      this.move -= dt;
      if (this.move <= 0) {
        this.move = this.hp <= 3 ? 1.6 : 2.3;
        this.tx = Phaser.Math.Between(a.x0 + 40, a.x1 - 40);
        this.ty = a.floor - [8, 44, 74][Phaser.Math.Between(0, 2)];
      }
      this.shoot -= dt;
      if (this.shoot <= 0) {
        this.shoot = this.hp <= 3 ? 1.1 : 1.7;
        const h = sc.nearestHero(this.x, this.y);
        if (h) sc.fireOrb(this.x, this.y - 26, h.x, h.y - 12, this.hp <= 3 ? 112 : 92);
      }
    }
    const dx = this.tx - this.x, dy = this.ty - this.y, d = Math.hypot(dx, dy), sp = this.hp <= 3 ? 96 : 74;
    if (d > 3) this.body.setVelocity((dx / d) * sp, (dy / d) * sp); else this.body.setVelocity(0, 0);
    const h = sc.nearestHero(this.x, this.y);
    if (h) this.setFlipX(h.x < this.x);
  }
  /** Back to the start of the fight, at full strength. */
  reset() {
    this.hp = this.maxHp; this.fight = false; this.aura = true; this.dizzy = 0; this.safeT = 0; this.shoot = 2; this.move = 0;
    this.setAngle(0).setAlpha(1).setPosition(this.home.x, this.home.y); this.body.reset(this.home.x, this.home.y);
    this.tx = this.home.x; this.ty = this.home.y;
  }
  raiseShield() {
    this.aura = true; this.dizzy = 0; this.setAngle(0); Chip.sfx('zap');
    this.scene.burst(this.x, this.y - 22, { tints: [0xff4ae0, 0xffb0f8], n: 14, speed: 100, life: 400, grav: 0 });
  }
  /** Returns true when the attack did something. */
  hit(kind) {
    if (!this.fight || this.dead || this.safeT > 0) return false;
    const sc = this.scene;
    if (this.aura) {
      if (kind !== 'water') { Chip.sfx('tink'); sc.bossHint(); return false; }
      this.aura = false; this.dizzy = 4; Chip.sfx('splash');
      sc.burst(this.x, this.y - 22, { tints: [0xffffff, 0x9fe8ff], n: 18, speed: 110, life: 500, grav: -40 });
      return true;
    }
    this.hp -= 1; this.safeT = 0.6; Chip.sfx('bosshit'); sc.cameras.main.shake(140, 0.006); sc.hud.setBoss(this.hp, this.maxHp);
    sc.burst(this.x, this.y - 22, { tints: [0xffe14d, 0xff9a1f, 0xffffff], n: 16, speed: 120, life: 450, grav: 80 });
    if (this.hp <= 0) { this.dead = true; this.body.setVelocity(0, 0); this.body.enable = false; sc.bossDown(this); return true; }
    if (this.hp === 3) sc.bossAngry(this);
    this.dizzy = Math.min(this.dizzy, 2.2);
    return true;
  }
}
