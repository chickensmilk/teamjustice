// Title screen: the team emblem, the two first heroes, and the menu.
import Phaser from 'phaser';
import { G, newGame, loadGame, hasSave } from '../state.js';
import { Chip } from '../audio/chip.js';
import { label, W, H } from '../game/ui.js';
import { Touch } from '../game/touch.js';

export class Title extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    this.add.image(0, 0, 'bg_village_sky').setOrigin(0);
    this.layers = [0, 1, 2, 3].map((i) => this.add.tileSprite(0, 0, W, H, 'bg_village_' + i).setOrigin(0));
    this.add.rectangle(0, H - 20, W, 20, 0x4fc23a).setOrigin(0); this.add.rectangle(0, H - 20, W, 2, 0x8ae65a).setOrigin(0);
    this.add.image(W / 2, 30, 'emblem', 0).setScale(3);
    label(this, W / 2, 62, 'TEAM JUSTICE', { ox: 0.5, size: 24, color: '#ffd23f', thick: 6 });
    label(this, W / 2, 92, 'THE GALAXY GAME', { ox: 0.5, size: 8, color: '#ffffff' });
    this.add.sprite(70, H - 20, 'hero_inferno', 0).setOrigin(0.5, 1).setScale(2).play('inferno_idle');
    this.add.sprite(W - 70, H - 20, 'hero_water', 0).setOrigin(0.5, 1).setScale(2).setFlipX(true).play('water_idle');
    this.add.sprite(36, H - 44, 'dragon', 0).setOrigin(0.5, 1).play('dragon_fly');
    this.add.sprite(W - 34, H - 20, 'axolotl', 0).setOrigin(0.5, 1).setFlipX(true).play('axolotl_walk');

    this.items = [];
    if (hasSave()) this.items.push({ text: 'CONTINUE', go: () => { loadGame(); this.begin(true); } });
    this.items.push({ text: '1 PLAYER', go: () => { newGame(1); this.begin(false); } });
    if (!Touch.enabled) this.items.push({ text: '2 PLAYERS', go: () => { newGame(2); this.begin(false); } }); // two players need a keyboard
    this.items.forEach((it, i) => { it.label = label(this, W / 2, 112 + i * 16, it.text, { ox: 0.5 }); });
    this.sel = 0;
    this.hint = label(this, W / 2, H - 12, Touch.enabled ? 'TAP A CHOICE TO START' : 'UP/DOWN: CHOOSE  SPACE: START  M: SOUND', { ox: 0.5, color: '#141424', stroke: null });
    const kb = this.input.keyboard;
    this.keys = kb.addKeys('UP,DOWN,W,S,SPACE,ENTER,X');
    this.muteKey = kb.addKey('M');
    this.input.on('pointerdown', (p) => {
      const i = this.items.findIndex((it) => Math.abs(p.worldY - (it.label.y + 4)) < 8 && Math.abs(p.worldX - W / 2) < 90);
      if (i >= 0) { this.sel = i; this.choose(); }
    });
    this.cameras.main.fadeIn(300); Touch.setPlay(false);
    Chip.play('title');
    this.started = false;
    this.events.once('shutdown', () => kb.removeAllKeys(true));
    this.paint();
  }
  paint() { this.items.forEach((it, i) => it.label.setText((i === this.sel ? '> ' : '  ') + it.text + (i === this.sel ? ' <' : '  ')).setColor(i === this.sel ? '#ffe14d' : '#ffffff')); }
  choose() { if (this.started) return; this.started = true; Chip.unlock(); Chip.sfx('select'); this.items[this.sel].go(); }
  begin(cont) {
    this.cameras.main.fadeOut(300);
    this.time.delayedCall(320, () => this.scene.start('Play', cont ? { level: G.level, cp: !!G.cp } : { level: 'home' }));
  }
  update(t) {
    const J = Phaser.Input.Keyboard.JustDown, k = this.keys;
    this.layers.forEach((l, i) => { l.tilePositionX = t * 0.004 * (i + 1); });
    if (J(this.muteKey)) G.muted = Chip.toggleMute();
    if (this.started) return;
    if (J(k.UP) || J(k.W)) { this.sel = (this.sel + this.items.length - 1) % this.items.length; Chip.sfx('text'); this.paint(); }
    if (J(k.DOWN) || J(k.S)) { this.sel = (this.sel + 1) % this.items.length; Chip.sfx('text'); this.paint(); }
    if (J(k.SPACE) || J(k.ENTER) || J(k.X)) this.choose();
  }
}
