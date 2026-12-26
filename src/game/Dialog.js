// Conversations (a box at the bottom with who is talking) and full-screen cards such as the mission list.
import { HEROES } from '../gfx/heroes.js';
import { Chip } from '../audio/chip.js';
import { label, W, H } from './ui.js';
import { Touch } from './touch.js';

// People who talk but aren't heroes.
export const CAST = {
  mischief: { name: 'KING MISCHIEF', color: '#ff8af0', tex: 'mischief', scale: 1 },
  blob: { name: 'SHRINE GUARD', color: '#9af07a', tex: 'blob', scale: 1 },
  diary: { name: "THE MAYOR'S DIARY", color: '#ffe98a', tex: 'book', scale: 2 },
  sign: { name: '', color: '#ffffff', tex: 'signpost', scale: 1 },
  dragon: { name: 'DRAGON', color: '#ffc35a', tex: 'dragon', scale: 1 },
  axolotl: { name: 'AXOLOTL', color: '#8fb0ff', tex: 'axolotl', scale: 1 },
  star: { name: '', color: '#9fd0ff', tex: 'lightstar', scale: 2 },
  alienboss: { name: 'CAPTAIN GRFFBL', color: '#9af07a', tex: 'alienboss', scale: 0.8 },
  alfred: { name: 'ALFRED', color: '#9af07a', tex: 'alfred', scale: 1 },
  lala: { name: 'LA LA THE LADYBUG', color: '#ff9a9a', tex: 'lala', scale: 0.8 },
  wolf: { name: 'WOLF', color: '#c8ccd6', tex: 'wolf', scale: 1 },
  shadowwolf: { name: 'THE SHADOW WOLF', color: '#c08cff', tex: 'shadowwolf', scale: 0.75 },
  reporter: { name: 'GALAXY NEWS', color: '#ffe98a', tex: 'reporter', scale: 1 },
  mayor: { name: 'THE MAYOR', color: '#ffe98a', tex: 'villager', scale: 1, frame: 0 },
  villager: { name: 'VILLAGER', color: '#c4ecff', tex: 'villager', scale: 1, frame: 1 },
  beta: { name: 'THE BETA MONSTER', color: '#ff8af0', tex: 'betamonster', scale: 0.42, frame: 1 },
  everyone: { name: 'TEAM JUSTICE', color: '#ffd23f', tex: 'emblem', scale: 2 },
};

export class Dialog {
  constructor(scene) {
    this.scene = scene; this.queue = []; this.active = false; this.card = null;
    const y = H - 62;
    const g = this.box = scene.add.graphics().setScrollFactor(0).setDepth(950);
    g.fillStyle(0x141424, 0.94).fillRect(6, y, W - 12, 56);
    g.lineStyle(2, 0xffffff, 1).strokeRect(7, y + 1, W - 14, 54);
    g.lineStyle(1, 0x5a6fd6, 1).strokeRect(9, y + 3, W - 18, 50);
    this.face = scene.add.image(34, y + 30, 'hero_inferno', 0).setScrollFactor(0).setDepth(951);
    this.name = label(scene, 62, y + 7, '', { depth: 951, stroke: null });
    this.text = label(scene, 62, y + 20, '', { depth: 951, stroke: null, wrap: W - 80, spacing: 3 });
    this.more = label(scene, W - 20, H - 16, '▼', { depth: 951, stroke: null, color: '#ffe14d' });
    this.parts = [this.box, this.face, this.name, this.text, this.more];
    this.show(false);
  }
  show(v) { this.parts.forEach((p) => p.setVisible(v)); }
  /** lines: [{ who: 'inferno' | 'mischief' | ..., text }] */
  say(lines, done) {
    this.queue = lines.slice(); this.done = done; this.active = true; this.scene.setPaused(true);
    this.show(true); this.next();
  }
  next() {
    const l = this.queue.shift();
    if (!l) { this.show(false); this.active = false; this.scene.setPaused(false); const d = this.done; this.done = null; if (d) d(); return; }
    const hero = HEROES[l.who], c = hero ? { name: hero.name, color: hero.light, tex: 'hero_' + l.who, scale: 1 } : (CAST[l.who] || CAST.sign);
    this.face.setTexture(c.tex, c.frame || 0).setScale(c.scale).setFlipX(false);
    this.name.setText(l.name || c.name).setColor(c.color);
    this.full = l.text; this.shown = 0; this.tick = 0; this.text.setText(''); this.more.setVisible(false);
  }
  /** A full-screen card: title, a list of lines, wait for a key. */
  showCard(title, lines, done, color = '#ffe14d') {
    const sc = this.scene, items = [];
    this.active = true; sc.setPaused(true);
    const g = sc.add.graphics().setScrollFactor(0).setDepth(960);
    g.fillStyle(0x0b1030, 0.96).fillRect(0, 0, W, H);
    g.lineStyle(2, 0xffd23f, 1).strokeRect(10, 10, W - 20, H - 20);
    items.push(g, sc.add.image(W / 2, 30, 'emblem', 0).setScale(2).setScrollFactor(0).setDepth(961));
    items.push(label(sc, W / 2, 50, title, { ox: 0.5, color, depth: 961, align: 'center', wrap: W - 40 }));
    lines.forEach((t, i) => items.push(label(sc, 28, 76 + i * 20, t, { depth: 961, wrap: W - 56, stroke: null, spacing: 2 })));
    items.push(label(sc, W / 2, H - 26, Touch.enabled ? 'TAP TO CONTINUE' : 'PRESS SPACE', { ox: 0.5, depth: 961, color: '#9fe8ff' }));
    this.card = { items, done, wait: 0.5 };
  }
  update(dt, ok) {
    if (this.card) {
      this.card.wait -= dt;
      if (ok && this.card.wait <= 0) {
        const c = this.card; this.card = null; c.items.forEach((i) => i.destroy());
        this.active = false; this.scene.setPaused(false); Chip.sfx('select'); if (c.done) c.done();
      }
      return;
    }
    if (!this.active) return;
    if (this.shown < this.full.length) {
      this.tick += dt * 45;
      const n = Math.min(this.full.length, Math.floor(this.tick));
      if (n !== this.shown) { this.shown = n; this.text.setText(this.full.slice(0, n)); if (n % 3 === 0) Chip.sfx('text'); }
      if (ok) { this.shown = this.full.length; this.tick = this.shown; this.text.setText(this.full); }
    } else {
      this.more.setVisible(Math.floor(this.scene.time.now / 300) % 2 === 0);
      if (ok) { Chip.sfx('select'); this.next(); }
    }
  }
}
