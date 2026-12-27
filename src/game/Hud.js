// On-screen display: hearts, lives (the Team Justice emblem), gems, hero names, boss health.
import Phaser from 'phaser';
import { G } from '../state.js';
import { HEROES } from '../gfx/heroes.js';
import { label, W, H } from './ui.js';
import { Touch } from './touch.js';

export class Hud {
  constructor(scene) {
    this.scene = scene;
    const fix = (o) => o.setScrollFactor(0).setDepth(900);
    this.hearts = [0, 1, 2].map((i) => fix(scene.add.image(6 + i * 11, 6, 'heart', 0).setOrigin(0)));
    // three lives, bottom-left: a circle with a check mark whose long stroke is a sword
    this.lives = [0, 1, 2].map((i) => fix(scene.add.image(6 + i * 19, H - 22, 'emblem', 0).setOrigin(0)));
    const gx = W - (Touch.enabled ? 40 : 0); // on a touch screen the corner belongs to the pause button
    this.gemIcon = fix(scene.add.image(gx - 50, 5, 'gem', 0).setOrigin(0));
    this.gemText = label(scene, gx - 36, 8, '0');
    this.keyIcon = fix(scene.add.image(gx - 66, 2, 'key').setOrigin(0).setVisible(false));
    this.names = [label(scene, 42, 7, ''), label(scene, 42, 18, '')];
    this.bossBack = fix(scene.add.rectangle(W / 2, 30, 124, 8, 0x141424).setVisible(false));
    this.bossBar = fix(scene.add.rectangle(W / 2 - 60, 30, 120, 4, 0xe62ad9).setOrigin(0, 0.5).setVisible(false));
    this.bossName = label(scene, W / 2, 16, 'KING MISCHIEF', { ox: 0.5, color: '#ff8af0' }).setVisible(false);
    this.bar = []; this.barKey = '';
    this.marks = [fix(scene.add.rectangle(0, 0, 13, 3, 0xffe14d).setOrigin(0.5, 0).setVisible(false)), fix(scene.add.rectangle(0, 0, 13, 3, 0x7fd4ff).setOrigin(0.5, 0).setVisible(false))];
    this.refresh();
  }
  /** Once the team is bigger than two, a row of little heroes shows who is on it. Tap or click one to play as that hero. */
  buildBar() {
    const sc = this.scene, y = G.players === 2 ? 31 : 20;
    this.bar.forEach((o) => o.destroy());
    this.bar = G.heroes.length > 2 && !sc.L.noBar ? G.heroes.map((id, i) => {
      const o = sc.add.image(12 + i * 14, y, 'hero_' + id, 0).setOrigin(0.5, 0).setScale(0.5).setScrollFactor(0).setDepth(900);
      o.heroId = id;
      // a finger is bigger than the picture: the tap area is the whole slot, and a bit taller
      o.setInteractive({ hitArea: new Phaser.Geom.Rectangle(-2, -8, 28, 46), hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true }).on('pointerdown', () => sc.pickHero(sc.heroes[0], id));
      return o;
    }) : [];
    this.barKey = G.heroes.join();
  }
  refresh() {
    if (this.barKey !== G.heroes.join()) this.buildBar();
    this.marks.forEach((m, i) => {
      const o = this.bar.find((q) => q.heroId === G.active[i] && i < G.players);
      m.setVisible(!!o); if (o) m.setPosition(o.x, o.y + 16);
    });
    this.bar.forEach((o) => o.setAlpha(G.active.slice(0, G.players).includes(o.heroId) ? 1 : 0.6));
    this.hearts.forEach((h, i) => h.setFrame(i < G.hearts ? 0 : 1));
    this.lives.forEach((l, i) => l.setFrame(i < G.lives ? 0 : 1));
    this.gemText.setText(String(G.gems));
    this.keyIcon.setVisible(!!G.flags.key && !G.flags.door);
    const heroes = this.scene.heroes || [];
    Touch.setLabels(heroes[0] && heroes[0].heroId === 'polly' ? { power: 'MORPH' } : {});
    Touch.setPower(heroes[0] ? heroes[0].def.power : '');
    this.names.forEach((n, i) => {
      const h = heroes[i];
      if (!h) return n.setText('');
      n.setText((G.players === 2 ? 'P' + (i + 1) + ' ' : '') + h.def.name).setColor(h.def.light);
    });
  }
  setBoss(hp, max, name, color, text) {
    const on = hp > 0;
    if (name) { this.bossName.setText(name).setColor(text || '#ffffff'); this.bossBar.setFillStyle(color); }
    this.bossBack.setVisible(on); this.bossBar.setVisible(on); this.bossName.setVisible(on);
    this.bossBar.width = 120 * Math.max(0, hp / max);
  }
}
export { HEROES };
