// Draws every picture of Above the Clouds once, then opens the title screen.
// The smooth pictures of this game go in first; the old pixel pictures are made after them and only fill in
// names that have no smooth picture (see sheet() in ../gfx/px.js), so nothing the engine asks for is ever missing.
import Phaser from 'phaser';
import { addArt, addAnims, addBackdrops } from './tex.js';
import * as heroes from './art_heroes.js';
import * as items from './art_items.js';
import * as world from './art_world.js';
import * as ship from './art_ship.js';
import * as people from './art_people.js';
import * as tricks from './art_tricks.js';
import { HERO_ORDER } from '../gfx/heroes.js';
import { makeSpriteTextures } from '../gfx/sprites.js';
import { makeSpriteTextures2 } from '../gfx/sprites2.js';
import { KINDS, BOSSES } from '../game/Enemy.js';
import { CAST } from '../game/Dialog.js';
import { addSkyMusic } from './music.js';
import { Chip } from '../audio/chip.js';
import { G, savedMuted } from '../state.js';

// Lord Mayhem's storm creatures, and the Lord himself
Object.assign(KINDS, {
  grumble: { tex: 'grumble', anim: 'grumble_walk', w: 16, h: 14, ox: 4, oy: 8, speed: 30, hp: 1, ai: 'charge', rush: 84 },
  zapbat: { tex: 'zapbat', anim: 'zapbat_fly', w: 14, h: 10, ox: 5, oy: 4, speed: 38, hp: 1, ai: 'fly', range: 46, hover: 40, swoop: true },
});
BOSSES.mayhem = { tex: 'mayhem', anim: 'mayhem_idle', name: 'LORD MAYHEM', color: 0x9a4dff, text: '#d0a8ff', w: 22, h: 34, ox: 11, oy: 14, hp: 8, breaker: 'light', move: 'float', minion: 'zapbat', orb: 0xb46bff, cy: 22, ring: 2.1, ringTint: 0x8a3fe0,
  hint: "HIS STORM SHIELD BLOCKS THAT!\nBREAK IT WITH SHINE'S LIGHT!" };
// people who talk but are not heroes
Object.assign(CAST, {
  queen: { name: 'QUEEN CIRRA', color: '#ffe9a0', tex: 'queen', scale: 0.7 },
  cloudling: { name: 'CLOUDLING', color: '#fff3d0', tex: 'cloudling', scale: 1, frame: 0 },
  elder: { name: 'OLD CLOUDLING', color: '#fff3d0', tex: 'cloudling', scale: 1, frame: 3 },
  kid: { name: 'LITTLE BOY', color: '#bfe8ff', tex: 'cloudkid', scale: 1.3 },
  mom: { name: 'HIS MOTHER', color: '#ffd0e0', tex: 'cloudmom', scale: 0.95 },
  mayhem: { name: 'LORD MAYHEM', color: '#d0a8ff', tex: 'mayhem', scale: 0.62 },
  jet: { name: 'THE PHOENIX JET', color: '#ffb04d', tex: 'alarm', scale: 1.2, frame: 1 },
  gps: { name: 'THE GPS', color: '#9fe8ff', tex: 'gps', scale: 0.85 },
  note: { name: '', color: '#ffffff', tex: 'signpost', scale: 1 },
});

export class Boot3 extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    for (const m of [items, heroes, world, ship, people, tricks]) { addArt(this, m.ART); addAnims(this, m.ANIMS); }
    addArt(this, { sign: items.ART.signpost }); // (the game-over screen asks for a sign by this name)
    addBackdrops(this, world.SKYBG);
    for (const id of HERO_ORDER) {
      const key = 'hero_' + id; if (!this.textures.exists(key)) continue;
      addAnims(this, {
        [id + '_idle']: [key, [0, 1], 3, -1], [id + '_walk']: [key, [2, 10, 3, 11, 4, 12, 5, 13], 14, -1], [id + '_jump']: [key, [6], 1, 0], [id + '_fall']: [key, [7], 1, 0],
        [id + '_cast']: [key, [8], 1, 0], [id + '_hurt']: [key, [9], 1, 0], [id + '_fly']: [key, [14], 1, 0], [id + '_cheer']: [key, [15, 0], 4, -1], [id + '_charge']: [key, [16], 1, 0],
      });
    }
    const warn = console.warn; console.warn = () => {}; // the old pictures name animations this game already has: nothing to report
    try { makeSpriteTextures(this); makeSpriteTextures2(this); } finally { console.warn = warn; }
    if (!this.anims.exists('fire_burn')) this.anims.create({ key: 'fire_burn', frames: [{ key: 'firewall', frame: 0 }, { key: 'firewall', frame: 1 }], frameRate: 8, repeat: -1 });
    addSkyMusic();
    Chip.init();
    G.muted = savedMuted();
    if (G.muted && !Chip.muted) Chip.toggleMute();
    const l = document.getElementById('loading'); if (l) l.remove();
    this.scene.start('Title');
  }
}
