// The pause screen. It sits on top of the game, which stands still underneath.
import Phaser from 'phaser';
import { G, saveGame, saveMuted } from '../state.js';
import { Chip } from '../audio/chip.js';
import { label, W, H } from '../game/ui.js';
import { Touch } from '../game/touch.js';

export class Pause extends Phaser.Scene {
  constructor() { super('Pause'); }
  init(d) { this.from = (d && d.from) || 'Play'; } // the scene that is standing still underneath
  create() {
    Touch.setPlay(false); Chip.duck(true);
    this.add.rectangle(0, 0, W, H, 0x05060f, 0.74).setOrigin(0);
    label(this, W / 2, 48, 'PAUSED', { ox: 0.5, size: 24, color: '#ffd23f', thick: 6 });
    this.gap = Touch.enabled ? 28 : 18; this.sel = 0; this.done = false;
    this.items = [{ text: 'KEEP PLAYING', go: () => this.resume() },
      { text: () => 'MUSIC: ' + (Chip.musicOn ? 'ON' : 'OFF'), go: () => { Chip.toggleMusic(); Chip.sfx('select'); } },
      { text: () => 'SOUND EFFECTS: ' + (Chip.sfxOn ? 'ON' : 'OFF'), go: () => { Chip.toggleSfx(); Chip.sfx('select'); } },
      { text: 'QUIT TO THE MENU', go: () => this.quit() }];
    this.items.forEach((it, i) => { it.label = label(this, W / 2, (Touch.enabled ? 92 : 100) + i * this.gap, '', { ox: 0.5 }); });
    label(this, W / 2, H - 22, Touch.enabled ? 'TAP A CHOICE' : 'BACKSPACE: KEEP PLAYING   M: ALL SOUND', { ox: 0.5, color: '#9fe8ff' });
    this.paint();
    const unwatch = Chip.watch(() => { G.muted = Chip.muted; saveMuted(); this.paint(); });
    const kb = this.input.keyboard;
    this.keys = kb.addKeys('UP,DOWN,W,S,SPACE,ENTER,X,BACKSPACE,M');
    this.input.on('pointerdown', (p) => {
      const i = this.items.findIndex((it) => Math.abs(p.worldY - (it.label.y + 4)) < this.gap / 2 && Math.abs(p.worldX - W / 2) < 130);
      if (i >= 0) { this.sel = i; this.paint(); this.items[i].go(); }
    });
    this.events.once('shutdown', () => { unwatch(); kb.removeAllKeys(true); Chip.duck(false); });
  }
  paint() { this.items.forEach((it, i) => it.label.setText((i === this.sel ? '> ' : '  ') + (typeof it.text === 'function' ? it.text() : it.text) + (i === this.sel ? ' <' : '  ')).setColor(i === this.sel ? '#ffe14d' : '#ffffff')); }
  resume() {
    if (this.done) return; this.done = true;
    Chip.sfx('select'); Touch.clear(); Touch.setPlay(true);
    this.scene.resume(this.from); this.scene.stop();
  }
  quit() {
    if (this.done) return; this.done = true;
    Chip.sfx('select'); saveGame();
    this.scene.stop(this.from); this.scene.start('Title');
  }
  update() {
    const J = Phaser.Input.Keyboard.JustDown, k = this.keys;
    if (this.done) return;
    if (J(k.M)) Chip.toggleMute();
    if (J(k.BACKSPACE)) return this.resume();
    const up = J(k.UP) || J(k.W), down = J(k.DOWN) || J(k.S), n = this.items.length; // read all: each press counts once
    if (up || down) { this.sel = (this.sel + (down ? 1 : n - 1)) % n; Chip.sfx('text'); this.paint(); }
    if (J(k.SPACE) || J(k.ENTER) || J(k.X)) this.items[this.sel].go();
  }
}
