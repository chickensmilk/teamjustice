// Shown when all three lives are gone. The stage starts again from its beginning.
import Phaser from 'phaser';
import { G, saveGame } from '../state.js';
import { Chip } from '../audio/chip.js';
import { label, W, H } from '../game/ui.js';
import { Touch } from '../game/touch.js';

export class GameOver extends Phaser.Scene {
  constructor() { super('GameOver'); }
  init(d) { this.level = d.level || 'home'; this.timeUp = !!d.timeUp; }
  create() {
    this.cameras.main.setBackgroundColor('#0b0714').fadeIn(400); Touch.setPlay(false);
    label(this, W / 2, 50, this.timeUp ? "TIME'S UP!" : 'GAME OVER', { ox: 0.5, size: 24, color: '#ff3b5c', thick: 6 });
    this.add.rectangle(0, H - 50, W, 50, 0x2a1b3d).setOrigin(0); this.add.rectangle(0, H - 50, W, 2, 0x5a3a8a).setOrigin(0);
    G.active.slice(0, 2).forEach((id, i) => this.add.sprite(120 + i * 30, H - 50, 'hero_' + id, 9).setOrigin(0.5, 1).setScale(2));
    this.add.image(250, H - 50, 'sign').setOrigin(0.5, 1).setScale(2);
    [0, 1, 2].forEach((i) => this.add.image(W / 2 - 27 + i * 27, 100, 'emblem', 1).setScale(1.5));
    this.msg = label(this, W / 2, 124, Touch.enabled ? 'TAP TO TRY THE STAGE AGAIN' : 'PRESS SPACE TO TRY THE STAGE AGAIN', { ox: 0.5, color: '#ffe14d' });
    this.keys = this.input.keyboard.addKeys('SPACE,ENTER,X');
    this.ready = false; this.going = false; // the same scene object is used every time
    Chip.jingle('gameover', () => { this.ready = true; });
    this.time.delayedCall(3500, () => { this.ready = true; });
    this.input.on('pointerdown', () => this.again());
    this.events.once('shutdown', () => { this.input.keyboard.removeAllKeys(true); Chip.cancelJingle(); });
  }
  again() {
    if (!this.ready || this.going) return;
    this.going = true; Chip.sfx('select');
    Object.assign(G, { lives: 3, hearts: 3, flags: {}, cp: null, clockStage: null }); saveGame(); // the challenge clock starts again too
    this.cameras.main.fadeOut(300);
    this.time.delayedCall(320, () => this.scene.start('Play', { level: this.level }));
  }
  update(t) {
    const J = Phaser.Input.Keyboard.JustDown, k = this.keys;
    this.msg.setVisible(this.ready && Math.floor(t / 400) % 2 === 0);
    if (J(k.SPACE) || J(k.ENTER) || J(k.X)) this.again();
  }
}
