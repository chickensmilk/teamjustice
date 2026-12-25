// Draws all the pixel art once, then opens the title screen.
import Phaser from 'phaser';
import { makeHeroTextures } from '../gfx/heroes.js';
import { makeSpriteTextures } from '../gfx/sprites.js';
import { makeSpriteTextures2 } from '../gfx/sprites2.js';
import { makeTileset, makeBackdrops } from '../gfx/tiles.js';
import { Chip } from '../audio/chip.js';
import { G, savedMuted } from '../state.js';

export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    makeHeroTextures(this);
    makeSpriteTextures(this);
    makeSpriteTextures2(this);
    makeTileset(this);
    makeBackdrops(this);
    this.anims.create({ key: 'fire_burn', frames: [{ key: 'firewall', frame: 0 }, { key: 'firewall', frame: 1 }], frameRate: 8, repeat: -1 });
    Chip.init();
    G.muted = savedMuted();
    if (G.muted && !Chip.muted) Chip.toggleMute();
    this.scene.start('Title');
  }
}
