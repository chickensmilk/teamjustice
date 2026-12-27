// Draws all the art of Traveling Through Time once (the first game's art, sharpened, plus everything new),
// then opens the title screen.
import Phaser from 'phaser';
import './heroes2.js'; // the heroes of long ago must be on the list before the hero pictures are drawn
import './backdrops2.js';
import './backdrops3.js'; // the dark future, the castle, the donut hall and the folding Time World
import { makeHeroTexturesHD } from './heroes_hd.js';
import { makeSpriteTextures } from '../gfx/sprites.js';
import { makeSpriteTextures2 } from '../gfx/sprites2.js';
import { makeTileset, makeBackdrops } from '../gfx/tiles.js';
import { makeDinoArt } from './art_dino.js';
import { makePropArt } from './art_props.js';
import { addTimeMusic } from './music.js';
import { addFutureMusic } from './music2.js';
import { makeFutureArt } from './art_future.js';
import { Chip } from '../audio/chip.js';
import { G, savedMuted } from '../state.js';

export class Boot2 extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    makeHeroTexturesHD(this); // every hero redrawn in fine detail, with smoother walking and new flying, cheering and charging poses
    makeSpriteTextures(this);
    makeSpriteTextures2(this);
    makeTileset(this);
    makeBackdrops(this);
    makeDinoArt(this);
    makePropArt(this);
    makeFutureArt(this);
    this.anims.create({ key: 'fire_burn', frames: [{ key: 'firewall', frame: 0 }, { key: 'firewall', frame: 1 }], frameRate: 8, repeat: -1 });
    addTimeMusic();
    addFutureMusic();
    Chip.init();
    G.muted = savedMuted();
    if (G.muted && !Chip.muted) Chip.toggleMute();
    this.scene.start('Title');
  }
}
