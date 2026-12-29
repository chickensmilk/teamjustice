// Title screen of Above the Clouds.
import Phaser from 'phaser';
import { G, loadGame, saveMuted, savedPlayers } from '../state.js';
import { Chip } from '../audio/chip.js';
import { label, W, H } from '../game/ui.js';
import { Touch } from '../game/touch.js';
import { newSkyGame, freshStory } from './story.js';
import { stage } from '../sky3d/stage.js';

function hasSkySave() {
  try { const d = JSON.parse(localStorage.getItem(window.__TJ.save) || 'null'); return !!(d && d.level && d.s && d.s.step !== 'start'); } catch (e) { return false; }
}

export class Title3 extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    this.add.image(0, 0, 'bg_clouds_sky').setOrigin(0);
    this.layers = [0, 1, 2].filter((i) => this.textures.exists('bg_clouds_' + i)).map((i) => this.add.tileSprite(0, 0, W, H, 'bg_clouds_' + i).setOrigin(0));
    // the jet sails past behind the words, over and over
    this.jet = this.add.sprite(-60, 66, 'jet', 0).play('jet_fly').setScale(0.9);
    this.tweens.add({ targets: this.jet, x: W + 70, duration: 9000, repeat: -1, repeatDelay: 2500 });
    this.tweens.add({ targets: this.jet, y: 76, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // the 3D stage draws the sky, the jet and the heroes on their cloud; the words stay flat on top
    stage.open(this, { flat: true, lift: 44 });
    stage.setEnvs([{ key: 'title', x0: -1e7, x1: 1e7 }], { floor: -(H - 22), w: W, h: H });
    this.add.image(W / 2, 22, 'emblem', 0).setScale(2.2);
    label(this, W / 2, 38, 'TEAM JUSTICE', { ox: 0.5, size: 24, color: '#ffd23f', thick: 6 });
    label(this, W / 2, 72, 'ABOVE THE CLOUDS', { ox: 0.5, size: 10, color: '#ffffff', thick: 4 });
    // a few of the team wait on a cloud at each side; the menu has the middle
    [['inferno', 34], ['polly', 66], ['electro', 98]].forEach(([id, x]) => this.add.sprite(x, H - 22, 'hero_' + id, 0).setOrigin(0.5, 1).setScale(1.6).play(id + '_idle'));
    [['shine', W - 98], ['water', W - 66], ['boulder', W - 34]].forEach(([id, x]) => this.add.sprite(x, H - 22, 'hero_' + id, 0).setOrigin(0.5, 1).setScale(1.6).setFlipX(true).play(id + '_idle'));

    this.items = []; this.sel = 0; this.gap = Touch.enabled ? 26 : 18;
    this.heading = label(this, W / 2, 96, '', { ox: 0.5, color: '#ffe14d', align: 'center' });
    const saved = hasSkySave();
    const fresh = (n) => () => {
      const go = () => { newSkyGame(n); this.begin(false); };
      if (!saved) return go();
      this.menu('START OVER? YOUR SAVED GAME\nWILL BE REPLACED', [{ text: 'NO, KEEP MY GAME', go: () => this.root() }, { text: 'YES, START OVER', go }]);
    };
    const cont = (n) => () => { loadGame(); G.players = n; if (!G.s) G.s = freshStory(); this.begin(true); };
    // two players share one keyboard, so a touch screen goes straight to one player. A friend can join (or leave) a saved game.
    const ask = (go, sel = 0) => (Touch.enabled ? go(1) : () => this.menu('HOW MANY PLAYERS?', [{ text: '1 PLAYER', go: go(1) }, { text: '2 PLAYERS', go: go(2) }, { text: 'GO BACK', go: () => this.root() }], sel));
    this.root = (sel = 0) => {
      const items = [];
      if (saved) items.push({ text: 'CONTINUE', go: ask(cont, savedPlayers() - 1) });
      items.push({ text: 'NEW GAME', go: ask(fresh) });
      // BEST has glow and the sharpest shadows; FAST is for phones and older computers
      items.push({ text: 'GRAPHICS: ' + (stage.quality === 'fast' ? 'FAST' : 'BEST'), go: () => { stage.setQuality(stage.quality === 'fast' ? 'best' : 'fast'); this.root(this.sel); } });
      items.push({ text: 'MORE GAMES', go: () => { this.started = true; window.location.href = '../'; } });
      this.menu('', items, sel);
    };
    this.root();
    label(this, W / 2, H - 12, Touch.enabled ? 'TAP A CHOICE TO START' : 'UP/DOWN: CHOOSE   SPACE: START   M: SOUND', { ox: 0.5, color: '#ffffff', thick: 2 });
    const kb = this.input.keyboard;
    this.keys = kb.addKeys('UP,DOWN,W,S,SPACE,ENTER,X');
    this.muteKey = kb.addKey('M');
    this.input.on('pointerdown', (p) => {
      const i = this.items.findIndex((it) => Math.abs(p.worldY - (it.label.y + 5)) < this.gap / 2 && Math.abs(p.worldX - W / 2) < 120);
      if (i >= 0) { this.sel = i; this.choose(); }
    });
    this.cameras.main.fadeIn(300); Touch.setPlay(false);
    Chip.play('sky_title');
    this.started = false;
    this.events.once('shutdown', () => kb.removeAllKeys(true));
  }
  menu(heading, items, sel = 0) {
    this.items.forEach((it) => it.label.destroy());
    this.heading.setText(heading);
    const top = heading ? 126 : 102;
    items.forEach((it, i) => { it.label = label(this, W / 2, top + i * this.gap, it.text, { ox: 0.5, size: 9 }); });
    this.items = items; this.sel = Math.max(0, Math.min(items.length - 1, sel));
    this.paint();
  }
  paint() { this.items.forEach((it, i) => it.label.setText((i === this.sel ? '> ' : '  ') + it.text + (i === this.sel ? ' <' : '  ')).setColor(i === this.sel ? '#ffe14d' : '#ffffff')); }
  choose() { if (this.started) return; Chip.unlock(); Chip.sfx('select'); this.items[this.sel].go(); }
  begin(cont) {
    this.started = true;
    this.registry.set('show2p', G.players === 2); // the first level shows who has which keys
    this.cameras.main.fadeOut(300);
    this.time.delayedCall(320, () => this.scene.start('Play', cont ? { level: G.level, cp: !!G.cp } : { level: 'hangar' }));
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
