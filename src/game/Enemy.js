// Creatures that get in the way, and the bosses.
import Phaser from 'phaser';
import { Chip } from '../audio/chip.js';

// How each kind moves: 'charge' runs at a hero it sees, 'hop' jumps about, 'pounce' leaps at a hero,
// 'roll' just patrols, 'fly' hovers in the air. 'immune' is a power that can't hurt it, 'weak' one that
// hurts double, 'only' the one power that can hurt it at all. Every world has creatures of its own.
export const KINDS = {
  // Creature Canyon (the only place with cats and dogs)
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
  // The alien ship
  bot: { tex: 'bot', anim: 'bot_walk', w: 14, h: 16, ox: 4, oy: 6, speed: 30, hp: 2, ai: 'charge', rush: 84, weak: 'bolt' },
  drone: { tex: 'drone', anim: 'drone_fly', w: 14, h: 10, ox: 4, oy: 3, speed: 36, hp: 1, ai: 'fly', range: 44, hover: 30, weak: 'bolt' },
  alien: { tex: 'alien', anim: 'alien_walk', w: 12, h: 14, ox: 3, oy: 6, speed: 26, hp: 1, ai: 'pounce' },
  mine: { tex: 'mine', anim: 'mine_fly', w: 10, h: 10, ox: 3, oy: 3, speed: 0, hp: 1, ai: 'fly', range: 0, hover: 0, weak: 'bolt' },
  // The forest planet
  ladybug: { tex: 'ladybug', anim: 'ladybug_walk', w: 14, h: 9, ox: 3, oy: 5, speed: 44, hp: 1, ai: 'roll' },
  shroom: { tex: 'shroom', anim: 'shroom_walk', w: 12, h: 13, ox: 3, oy: 5, speed: 30, hp: 2, ai: 'hop', weak: 'fire' },
  moth: { tex: 'moth', anim: 'moth_fly', w: 12, h: 10, ox: 5, oy: 3, speed: 38, hp: 1, ai: 'fly', range: 44, hover: 40, swoop: true },
  // The Island of Lost Heroes
  crab: { tex: 'crab', anim: 'crab_walk', w: 14, h: 9, ox: 3, oy: 5, speed: 56, hp: 2, ai: 'roll' },
  gull: { tex: 'gull', anim: 'gull_fly', w: 12, h: 10, ox: 5, oy: 3, speed: 44, hp: 1, ai: 'fly', range: 56, hover: 46, swoop: true },
  wolf: { tex: 'wolf', anim: 'wolf_walk', w: 20, h: 14, ox: 5, oy: 6, speed: 44, hp: 2, ai: 'charge', rush: 118 },
  shade: { tex: 'shade', anim: 'shade_walk', w: 12, h: 16, ox: 3, oy: 6, speed: 24, hp: 2, ai: 'charge', rush: 62, only: 'light', tip: "SHADES ARE MADE OF DARKNESS!\nONLY SHINE'S LIGHT CAN STOP THEM!" },
};

// Powers that wrap a creature up instead of knocking it about. `gentle` ones do no harm at all.
export const WRAPS = {
  water: { tex: 'bubblebig', dead: 0.8, live: 1.5, floaty: true, sfx: 'water' },
  plant: { tex: 'leafbubble', dead: 0.9, live: 2.2, floaty: true, sfx: 'seed' },
  ice: { tex: 'iceblock', dead: 0.7, live: 3, floaty: false, sfx: 'ice', tint: 0x9fe8ff },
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
    this.hop = 1 + Math.random(); this.stun = 0; this.flash = 0; this.dead = false; this.blown = 0; this.floaty = true;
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
    if (this.anims.isPaused && this.stun <= 0) this.anims.resume();
    if (this.flash > 0) { this.flash -= dt; if (this.flash <= 0) this.clearTint(); }
    if (this.charm > 0) { this.charm -= dt; if (this.charm <= 0) this.clearTint(); }
    if (this.stun > 0) { // floating in a bubble or a tangle of vines, or frozen in a block of ice
      this.stun -= dt;
      if (this.floaty) { b.setVelocity(0, -14); b.allowGravity = false; } else b.setVelocityX(0);
      if (this.bub) this.bub.setPosition(this.x, this.y - this.height / 2);
      if (this.stun <= 0) {
        if (this.hp <= 0) return this.die();
        b.allowGravity = k.ai !== 'fly'; this.clearTint();
        if (this.bub) { this.bub.destroy(); this.bub = null; }
      }
      return;
    }
    if (this.blown > 0) { this.blown -= dt; return; } // tumbling away in a gust of wind
    const floor = b.blocked.down;
    const hero = sc.nearestHero(this.x, this.y);
    const dx = hero ? hero.x - this.x : 999, dy = hero ? hero.y - this.y : 999;
    if (b.blocked.left) this.dir = 1; else if (b.blocked.right) this.dir = -1;
    if (k.ai === 'fly') { // hover back and forth around its spot; some dive at a hero underneath them
      this.t += dt;
      if (this.x > this.home.x + k.range) this.dir = -1; else if (this.x < this.home.x - k.range) this.dir = 1;
      let ty = this.home.y + Math.sin(this.t * 3) * (k.range ? 6 : 3), vx = this.dir * k.speed;
      if (k.swoop && Math.abs(dx) < 84 && dy > 0 && dy < 80) { ty = hero.y - 10; this.dir = Math.sign(dx) || this.dir; vx = this.dir * k.speed * 1.5; }
      b.setVelocity(vx, Phaser.Math.Clamp((ty - this.y) * 4, -70, 70));
      if (k.speed) this.setFlipX(this.dir < 0);
      return;
    }
    let speed = k.speed;
    if (k.ai === 'charge' && !(this.charm > 0) && Math.abs(dx) < 96 && Math.abs(dy) < 28) { this.dir = Math.sign(dx) || this.dir; speed = k.rush; }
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
  /** Wrap the creature in something that holds it still for a while. */
  wrap(tex, secs, floaty) {
    this.stun = secs; this.floaty = floaty; this.anims.pause();
    if (this.bub && this.bub.texture.key !== tex) { this.bub.destroy(); this.bub = null; }
    if (!this.bub) this.bub = this.scene.add.image(this.x, this.y - this.height / 2, tex).setDepth(16).setScale(this.k.h > 18 ? 1.15 : 0.95);
  }
  /** kind: a power ('fire', 'water', 'bolt', 'plant', 'wind', 'ice', 'light', 'earth') or 'stomp' */
  hit(kind, fromX) {
    if (this.dead) return;
    const k = this.k;
    if (k.gentle) return; // a peaceful animal: nothing bothers it
    if ((k.only && kind !== k.only) || k.immune === kind) { Chip.sfx('tink'); if (k.tip) this.scene.hint(k.tip); return; }
    if (kind === 'charm') { this.charm = 7; this.setTint(0xffc0e0); Chip.sfx('charm'); this.scene.burst(this.x, this.y - this.height, { tints: [0xff7ab8, 0xffffff], n: 6, speed: 40, life: 500, grav: -60 }); return; } // a friend for a while
    const w = WRAPS[kind];
    if (!(w && w.gentle)) this.hp -= k.weak === kind || kind === 'earth' || kind === 'magma' ? 2 : 1;
    if (w) { this.wrap(w.tex, w.gentle || this.hp > 0 ? w.live : w.dead, w.floaty); if (w.tint) this.setTint(w.tint); Chip.sfx(w.sfx); return; }
    Chip.sfx(kind === 'stomp' ? 'stomp' : 'hit');
    if (this.hp <= 0) return this.die();
    this.setTintFill(0xffffff); this.flash = 0.12;
    if (kind === 'wind') { // blown backwards
      const dir = fromX === undefined ? -this.dir : Math.sign(this.x - fromX) || 1;
      this.blown = 0.5; this.body.setVelocity(dir * 230, this.body.allowGravity ? -150 : 0);
    } else if (this.body.allowGravity) this.body.setVelocityY(-120);
  }
  die() {
    if (this.dead) return;
    this.dead = true;
    const sc = this.scene;
    if (this.bub) { this.bub.destroy(); this.bub = null; Chip.sfx('pop'); }
    sc.burst(this.x, this.y - 8, { tints: [0xffffff, 0xffe14d, 0xff9a1f], n: 12, speed: 90, life: 420, grav: 60 });
    if (Math.random() < 0.6) sc.dropGem(this.x, this.y - 8);
    this.destroy();
  }
  destroy(fromScene) { if (this.bub) { this.bub.destroy(); this.bub = null; } super.destroy(fromScene); }
}

// Every boss has a shield that only one hero's power can break. While it is down, anything hurts them.
export const BOSSES = {
  mischief: { tex: 'mischief', anim: 'mischief_idle', name: 'KING MISCHIEF', color: 0xe62ad9, text: '#ff8af0', w: 22, h: 34, ox: 9, oy: 10, hp: 6, breaker: 'water', move: 'float', minion: 'imp', orb: null, cy: 22, ring: 1.9, ringTint: 0xff4ae0,
    hint: 'HIS MAGIC SHIELD BLOCKS THAT!\nBREAK IT WITH WATER!' },
  alien: { tex: 'alienboss', anim: 'alienboss_idle', name: 'CAPTAIN GRFFBL', color: 0x4fd35a, text: '#9af07a', w: 24, h: 28, ox: 6, oy: 8, hp: 6, breaker: 'bolt', move: 'hop', minion: 'drone', orb: 0x8aff5a, cy: 18, ring: 1.7, ringTint: 0x5affc8,
    hint: "HIS FORCE FIELD BLOCKS THAT!\nZAP IT WITH ELECTRO'S LIGHTNING!" },
  lala: { tex: 'lala', anim: 'lala_idle', name: 'LA LA THE LADYBUG', color: 0xff4d4d, text: '#ff9a9a', w: 28, h: 20, ox: 6, oy: 10, hp: 6, breaker: 'plant', move: 'float', minion: 'ladybug', orb: 0xff7a7a, cy: 14, ring: 1.7, ringTint: 0xffb04d,
    hint: "HER SHELL IS TOO HARD!\nWRAP HER IN PLANT WOMAN'S VINES!" },
  wolf: { tex: 'shadowwolf', anim: 'shadowwolf_idle', name: 'THE SHADOW WOLF', color: 0x8a3fe0, text: '#c08cff', w: 30, h: 24, ox: 7, oy: 10, hp: 7, breaker: 'light', move: 'hop', minion: 'shade', orb: 0xb070ff, cy: 16, ring: 2, ringTint: 0x7a3fd0,
    hint: "ITS SHADOW ARMOR BLOCKS THAT!\nBREAK IT WITH SHINE'S LIGHT!" },
};

export class Boss extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, arena, kind = 'mischief') {
    const c = BOSSES[kind];
    super(scene, x, y, c.tex, 0);
    scene.add.existing(this); scene.physics.add.existing(this);
    this.c = c; this.kind = kind;
    this.setOrigin(0.5, 1).setDepth(18).play(c.anim);
    this.body.setSize(c.w, c.h).setOffset(c.ox, c.oy); this.body.allowGravity = c.move === 'hop';
    this.arena = arena; this.maxHp = c.hp; this.hp = c.hp; this.fight = false; this.dead = false; this.home = { x, y };
    this.aura = true; this.dizzy = 0; this.safeT = 0; this.shoot = 2; this.move = 0; this.tx = x; this.ty = y; this.t = 0;
    this.shield = scene.add.image(x, y - c.cy, 'bubblebig').setScale(c.ring).setTint(c.ringTint).setDepth(19).setAlpha(0.85);
  }
  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    const sc = this.scene, dt = delta / 1000, a = this.arena, c = this.c, b = this.body, hop = c.move === 'hop', low = this.hp <= this.maxHp / 2;
    this.t += dt;
    this.shield.setPosition(this.x, this.y - c.cy).setVisible(this.aura && !this.dead).setScale(c.ring + Math.sin(this.t * 8) * 0.08);
    if (!this.fight || this.dead || sc.paused) { if (hop) b.setVelocityX(0); else b.setVelocity(0, 0); return; }
    if (this.safeT > 0) { this.safeT -= dt; this.setAlpha(Math.floor(this.safeT * 16) % 2 ? 0.4 : 1); if (this.safeT <= 0) this.setAlpha(1); }
    if (this.kind === 'lala') { this.buzzT = (this.buzzT || 0) - dt; if (this.buzzT <= 0) { this.buzzT = 0.56; Chip.sfx('buzz'); } } // bzzz: her wings never stop
    const hero = sc.nearestHero(this.x, this.y);
    if (hero) this.setFlipX(hero.x < this.x);
    if (this.dizzy > 0) { // shield is down: stuck on the floor and can be hit
      this.dizzy -= dt; this.tx = this.x; this.ty = a.floor - 2;
      this.setAngle(Math.sin(this.t * 14) * 6);
      if (hop) b.setVelocityX(0);
      if (this.dizzy <= 0) this.raiseShield();
    } else {
      this.setAngle(0);
      this.move -= dt;
      if (hop) {
        if (b.blocked.down) {
          b.setVelocityX(0);
          if (this.move <= 0) { // leap towards the nearest hero
            this.move = low ? 1 : 1.6;
            const dx = hero ? hero.x - this.x : 0;
            b.setVelocity(Phaser.Math.Clamp(dx * 1.1, -150, 150), -(250 + Math.random() * 90));
          }
        }
      } else if (this.move <= 0) {
        this.move = low ? 1.6 : 2.3;
        this.tx = Phaser.Math.Between(a.x0 + 40, a.x1 - 40);
        this.ty = a.floor - [8, 44, 74][Phaser.Math.Between(0, 2)];
      }
      this.shoot -= dt;
      if (this.shoot <= 0) {
        this.shoot = low ? 1.1 : 1.7;
        if (hero) sc.fireOrb(this.x, this.y - c.cy - 4, hero.x, hero.y - 12, low ? 112 : 92, c.orb);
      }
    }
    if (hop) { // stay inside the room
      if (this.x < a.x0 + 22 && b.velocity.x < 0) b.setVelocityX(60);
      if (this.x > a.x1 - 22 && b.velocity.x > 0) b.setVelocityX(-60);
      return;
    }
    const dx = this.tx - this.x, dy = this.ty - this.y, d = Math.hypot(dx, dy), sp = low ? 96 : 74;
    if (d > 3) b.setVelocity((dx / d) * sp, (dy / d) * sp); else b.setVelocity(0, 0);
  }
  /** Back to the start of the fight, at full strength. */
  reset() {
    this.hp = this.maxHp; this.fight = false; this.aura = true; this.dizzy = 0; this.safeT = 0; this.shoot = 2; this.move = 0;
    this.setAngle(0).setAlpha(1).setPosition(this.home.x, this.home.y); this.body.reset(this.home.x, this.home.y);
    this.tx = this.home.x; this.ty = this.home.y;
  }
  raiseShield() {
    this.aura = true; this.dizzy = 0; this.setAngle(0); Chip.sfx('zap');
    this.scene.burst(this.x, this.y - this.c.cy, { tints: [this.c.ringTint, 0xffffff], n: 14, speed: 100, life: 400, grav: 0 });
  }
  /** The whole team at once (the second game's team wave): no shield stops it, and it takes `n` at a time. */
  blast(n) {
    if (!this.fight || this.dead) return false;
    const sc = this.scene, c = this.c, half = Math.ceil(this.maxHp / 2), before = this.hp;
    if (this.aura) { this.aura = false; sc.burst(this.x, this.y - c.cy, { tints: [0xffffff, c.ringTint], n: 18, speed: 110, life: 500, grav: -40 }); }
    this.hp -= n; this.safeT = 0.8; this.dizzy = 2.2; Chip.sfx('bosshit'); sc.cameras.main.shake(260, 0.012); sc.hud.setBoss(this.hp, this.maxHp);
    sc.burst(this.x, this.y - c.cy, { tints: [0xffe14d, 0xff9a1f, 0xffffff], n: 30, speed: 170, life: 600, grav: 80 });
    if (this.hp <= 0) { this.dead = true; this.body.setVelocity(0, 0); this.body.enable = false; sc.bossDown(this); return true; }
    if (before > half && this.hp <= half) sc.bossAngry(this);
    return true;
  }
  /** Returns true when the attack did something. */
  hit(kind) {
    if (!this.fight || this.dead || this.safeT > 0) return false;
    const sc = this.scene, c = this.c;
    if (this.aura) {
      if (kind !== c.breaker) { Chip.sfx('tink'); sc.hint(c.hint); return false; }
      this.aura = false; this.dizzy = 4; Chip.sfx('splash');
      sc.burst(this.x, this.y - c.cy, { tints: [0xffffff, c.ringTint], n: 18, speed: 110, life: 500, grav: -40 });
      return true;
    }
    this.hp -= 1; this.safeT = 0.6; Chip.sfx('bosshit'); sc.cameras.main.shake(140, 0.006); sc.hud.setBoss(this.hp, this.maxHp);
    sc.burst(this.x, this.y - c.cy, { tints: [0xffe14d, 0xff9a1f, 0xffffff], n: 16, speed: 120, life: 450, grav: 80 });
    if (this.hp <= 0) { this.dead = true; this.body.setVelocity(0, 0); this.body.enable = false; sc.bossDown(this); return true; }
    if (this.hp === Math.ceil(this.maxHp / 2)) sc.bossAngry(this);
    this.dizzy = Math.min(this.dizzy, 2.2);
    return true;
  }
}
