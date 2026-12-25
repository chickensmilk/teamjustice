// On-screen display: hearts, lives (the Team Justice emblem), gems, hero names, boss health.
import { G } from '../state.js';
import { HEROES } from '../gfx/heroes.js';
import { label, W, H } from './ui.js';

export class Hud {
  constructor(scene) {
    this.scene = scene;
    const fix = (o) => o.setScrollFactor(0).setDepth(900);
    this.hearts = [0, 1, 2].map((i) => fix(scene.add.image(6 + i * 11, 6, 'heart', 0).setOrigin(0)));
    // three lives, bottom-left: a circle with a check mark whose long stroke is a sword
    this.lives = [0, 1, 2].map((i) => fix(scene.add.image(6 + i * 19, H - 22, 'emblem', 0).setOrigin(0)));
    this.gemIcon = fix(scene.add.image(W - 50, 5, 'gem', 0).setOrigin(0));
    this.gemText = label(scene, W - 36, 8, '0');
    this.keyIcon = fix(scene.add.image(W - 66, 2, 'key').setOrigin(0).setVisible(false));
    this.names = [label(scene, 42, 7, ''), label(scene, 42, 18, '')];
    this.bossBack = fix(scene.add.rectangle(W / 2, 30, 124, 8, 0x141424).setVisible(false));
    this.bossBar = fix(scene.add.rectangle(W / 2 - 60, 30, 120, 4, 0xe62ad9).setOrigin(0, 0.5).setVisible(false));
    this.bossName = label(scene, W / 2, 16, 'KING MISCHIEF', { ox: 0.5, color: '#ff8af0' }).setVisible(false);
    this.refresh();
  }
  refresh() {
    this.hearts.forEach((h, i) => h.setFrame(i < G.hearts ? 0 : 1));
    this.lives.forEach((l, i) => l.setFrame(i < G.lives ? 0 : 1));
    this.gemText.setText(String(G.gems));
    this.keyIcon.setVisible(!!G.flags.key && !G.flags.door);
    const heroes = this.scene.heroes || [];
    this.names.forEach((n, i) => {
      const h = heroes[i];
      if (!h) return n.setText('');
      n.setText((G.players === 2 ? 'P' + (i + 1) + ' ' : '') + h.def.name).setColor(h.def.light);
    });
  }
  setBoss(hp, max) {
    const on = hp > 0;
    this.bossBack.setVisible(on); this.bossBar.setVisible(on); this.bossName.setVisible(on);
    this.bossBar.width = 120 * Math.max(0, hp / max);
  }
}
export { HEROES };
