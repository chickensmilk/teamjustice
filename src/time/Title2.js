// Title screen of Traveling Through Time.
import Phaser from 'phaser';
import { G, loadGame, saveMuted, savedPlayers } from '../state.js';
import { Chip } from '../audio/chip.js';
import { label, W, H } from '../game/ui.js';
import { Touch } from '../game/touch.js';
import { freshInv } from './TimePlay.js';

/** A brand new game: Inferno on his day off, with empty pockets. */
export function newTimeGame(players = 1) {
  Object.assign(G, { players, mode: 'normal', clock: 0, clockStage: null, lives: 3, hearts: 3, gems: 0, heroes: ['inferno'], active: ['inferno', 'inferno'],
    level: 'village', cp: null, flags: {}, cleared: {}, pets: false, t: {}, inv: freshInv() });
}
function hasTimeSave() {
  try { const d = JSON.parse(localStorage.getItem(window.__TJ.save) || 'null'); return !!(d && d.level && d.t && d.t.intro); } catch (e) { return false; }
}

export class Title2 extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    this.add.image(0, 0, 'bg_timeworld_sky').setOrigin(0);
    this.layers = [0, 1, 2].map((i) => this.add.tileSprite(0, 0, W, H, 'bg_timeworld_' + i).setOrigin(0));
    this.add.rectangle(0, H - 20, W, 20, 0x3a2a7a).setOrigin(0); this.add.rectangle(0, H - 20, W, 2, 0xc8a0ff).setOrigin(0);
    this.add.image(W / 2, 24, 'emblem', 0).setScale(2.5);
    label(this, W / 2, 46, 'TEAM JUSTICE', { ox: 0.5, size: 24, color: '#ffd23f', thick: 6 });
    label(this, W / 2, 78, 'TRAVELING THROUGH TIME', { ox: 0.5, size: 8, color: '#9fe8ff' });
    // on the left the heroes of today, on the right the time machine and a hero of long ago; the menu has the middle
    this.add.sprite(40, H - 20, 'hero_inferno', 0).setOrigin(0.5, 1).setScale(2).play('inferno_idle');
    this.add.sprite(86, H - 20, 'hero_electro', 0).setOrigin(0.5, 1).setScale(2).play('electro_idle');
    this.add.sprite(150, H - 20, 'raptor', 0).setOrigin(0.5, 1).play('raptor_walk');
    this.add.sprite(W - 62, H - 20, 'tm', 0).setOrigin(0.5, 1).play('tm_hum');
    this.add.sprite(W - 128, H - 20, 'hero_ooma', 0).setOrigin(0.5, 1).setScale(2).setFlipX(true).play('ooma_idle');

    this.items = []; this.sel = 0; this.gap = Touch.enabled ? 26 : 18;
    this.heading = label(this, W / 2, 96, '', { ox: 0.5, color: '#ffe14d', align: 'center' });
    const saved = hasTimeSave();
    const fresh = (n) => () => {
      const go = () => { newTimeGame(n); this.begin(false); };
      if (!saved) return go();
      this.menu('START OVER? YOUR SAVED GAME\nWILL BE REPLACED', [{ text: 'NO, KEEP MY GAME', go: () => this.root() }, { text: 'YES, START OVER', go }]);
    };
    const cont = (n) => () => { loadGame(); G.players = n; this.begin(true); };
    // two players share one keyboard, so a touch screen goes straight to one player. A friend can join (or leave) a saved game.
    const ask = (go, sel = 0) => (Touch.enabled ? go(1) : () => this.menu('HOW MANY PLAYERS?', [{ text: '1 PLAYER', go: go(1) }, { text: '2 PLAYERS', go: go(2) }, { text: 'GO BACK', go: () => this.root() }], sel));
    this.root = () => {
      const items = [];
      if (saved) items.push({ text: 'CONTINUE', go: ask(cont, savedPlayers() - 1) });
      items.push({ text: 'NEW GAME', go: ask(fresh) });
      items.push({ text: 'MORE GAMES', go: () => { this.started = true; window.location.href = '../'; } });
      this.menu('', items);
    };
    this.root();
    label(this, W / 2, H - 12, Touch.enabled ? 'TAP A CHOICE TO START' : 'UP/DOWN: CHOOSE  SPACE: START  M: SOUND', { ox: 0.5, color: '#e8dcff', stroke: null });
    const kb = this.input.keyboard;
    this.keys = kb.addKeys('UP,DOWN,W,S,SPACE,ENTER,X');
    this.muteKey = kb.addKey('M');
    this.input.on('pointerdown', (p) => {
      const i = this.items.findIndex((it) => Math.abs(p.worldY - (it.label.y + 4)) < this.gap / 2 && Math.abs(p.worldX - W / 2) < 120);
      if (i >= 0) { this.sel = i; this.choose(); }
    });
    this.cameras.main.fadeIn(300); Touch.setPlay(false);
    Chip.play('time_title');
    this.started = false;
    this.events.once('shutdown', () => kb.removeAllKeys(true));
  }
  menu(heading, items, sel = 0) {
    this.items.forEach((it) => it.label.destroy());
    this.heading.setText(heading);
    const top = heading ? 124 : 100;
    items.forEach((it, i) => { it.label = label(this, W / 2, top + i * this.gap, it.text, { ox: 0.5 }); });
    this.items = items; this.sel = Math.max(0, Math.min(items.length - 1, sel));
    this.paint();
  }
  paint() { this.items.forEach((it, i) => it.label.setText((i === this.sel ? '> ' : '  ') + it.text + (i === this.sel ? ' <' : '  ')).setColor(i === this.sel ? '#ffe14d' : '#ffffff')); }
  choose() { if (this.started) return; Chip.unlock(); Chip.sfx('select'); this.items[this.sel].go(); }
  begin(cont) {
    this.started = true;
    this.registry.set('show2p', G.players === 2); // the first level shows who has which keys
    this.cameras.main.fadeOut(300);
    this.time.delayedCall(320, () => this.scene.start('Play', cont ? { level: G.level, cp: !!G.cp } : { level: 'village' }));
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
