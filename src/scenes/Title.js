// Title screen: the team emblem, the two first heroes, and the menu.
import Phaser from 'phaser';
import { G, newGame, loadGame, hasSave, savedPlayers, savedMode, saveMuted } from '../state.js';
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

    this.items = []; this.sel = 0; this.gap = Touch.enabled ? 26 : 18; // rows a finger can hit
    this.heading = label(this, W / 2, 109, '', { ox: 0.5, color: '#9fe8ff', align: 'center' });
    const saved = hasSave();
    // starting over replaces the saved game, so ask first
    const fresh = (n, mode) => () => {
      const go = () => { newGame(n, mode); this.begin(false); };
      if (!saved) return go();
      this.menu('START OVER? YOUR SAVED GAME\nWILL BE REPLACED', [{ text: 'NO, KEEP MY GAME', go: () => this.root() }, { text: 'YES, START OVER', go }]);
    };
    // a new world: first the kind of game, then (with a keyboard) how many players
    const players = (mode) => (Touch.enabled ? fresh(1, mode) : () => this.menu('HOW MANY PLAYERS?', [{ text: '1 PLAYER', go: fresh(1, mode) }, { text: '2 PLAYERS', go: fresh(2, mode) }, { text: 'GO BACK', go: () => this.world() }]));
    this.world = () => this.menu('NORMAL: PLAY THE STORY\nCHALLENGE: BEAT THE CLOCK!', [{ text: 'NORMAL', go: players('normal') }, { text: 'CHALLENGE', go: players('challenge') }, { text: 'GO BACK', go: () => this.root() }]);
    const cont = (n) => () => { loadGame(); G.players = n; this.begin(true); };
    this.root = () => {
      const items = [];
      // a friend can join (or leave) a saved game: two players need a keyboard
      if (saved) items.push({ text: savedMode() === 'challenge' ? 'CONTINUE CHALLENGE' : 'CONTINUE', go: Touch.enabled ? cont(1) : () => this.menu('HOW MANY PLAYERS?', [{ text: '1 PLAYER', go: cont(1) }, { text: '2 PLAYERS', go: cont(2) }, { text: 'GO BACK', go: () => this.root() }], savedPlayers() - 1) });
      items.push({ text: 'NEW WORLD', go: () => this.world() });
      items.push({ text: 'MORE GAMES', go: () => { this.started = true; window.location.href = '../'; } }); // back to the page with all the games
      this.menu('', items);
    };
    this.root();
    this.hint = label(this, W / 2, H - 12, Touch.enabled ? 'TAP A CHOICE TO START' : 'UP/DOWN: CHOOSE  SPACE: START  M: SOUND', { ox: 0.5, color: '#141424', stroke: null });
    const kb = this.input.keyboard;
    this.keys = kb.addKeys('UP,DOWN,W,S,SPACE,ENTER,X');
    this.muteKey = kb.addKey('M');
    this.input.on('pointerdown', (p) => {
      const i = this.items.findIndex((it) => Math.abs(p.worldY - (it.label.y + 4)) < this.gap / 2 && Math.abs(p.worldX - W / 2) < 120);
      if (i >= 0) { this.sel = i; this.choose(); }
    });
    this.cameras.main.fadeIn(300); Touch.setPlay(false);
    Chip.play('title');
    this.started = false;
    this.events.once('shutdown', () => kb.removeAllKeys(true));
  }
  /** Show a list of choices (with an optional question above it). */
  menu(heading, items, sel = 0) {
    this.items.forEach((it) => it.label.destroy());
    this.heading.setText(heading);
    const top = heading ? (heading.includes('\n') ? 141 : 135) : 112; // two lines of question need more room
    items.forEach((it, i) => { it.label = label(this, W / 2, top + i * this.gap, it.text, { ox: 0.5 }); });
    this.items = items; this.sel = Math.max(0, Math.min(items.length - 1, sel));
    this.paint();
  }
  paint() { this.items.forEach((it, i) => it.label.setText((i === this.sel ? '> ' : '  ') + it.text + (i === this.sel ? ' <' : '  ')).setColor(i === this.sel ? '#ffe14d' : '#ffffff')); }
  choose() { if (this.started) return; Chip.unlock(); Chip.sfx('select'); this.items[this.sel].go(); }
  begin(cont) {
    this.started = true;
    this.cameras.main.fadeOut(300);
    this.time.delayedCall(320, () => this.scene.start('Play', cont ? { level: G.level, cp: !!G.cp } : { level: 'home' }));
  }
  update(t) {
    const J = Phaser.Input.Keyboard.JustDown, k = this.keys;
    this.layers.forEach((l, i) => { l.tilePositionX = t * 0.004 * (i + 1); });
    if (J(this.muteKey)) { G.muted = Chip.toggleMute(); saveMuted(); }
    if (this.started) return;
    if (J(k.UP) || J(k.W)) { this.sel = (this.sel + this.items.length - 1) % this.items.length; Chip.sfx('text'); this.paint(); }
    if (J(k.DOWN) || J(k.S)) { this.sel = (this.sel + 1) % this.items.length; Chip.sfx('text'); this.paint(); }
    if (J(k.SPACE) || J(k.ENTER) || J(k.X)) this.choose();
  }
}
