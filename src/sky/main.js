// Team Justice: Above the Clouds. The third game: the same heroes and the same engine as the first two,
// drawn smooth instead of in pixels (see cv.js and tex.js), four screen pixels to a game unit (see ../hd.js).
import Phaser from 'phaser';
import '@fontsource/fredoka/latin-600.css';
import { hdSetup } from '../hd.js';
import { HD } from '../gfx/px.js';
import { LEVELS } from '../level/levels.js';
import { GameOver } from '../scenes/GameOver.js';
import { Pause } from '../scenes/Pause.js';
import { W, H, FONT_CSS } from '../game/ui.js';
import { initTouch } from '../game/touch.js';
import { Boot3 } from './Boot3.js';
import { Title3 } from './Title3.js';
import { SkyPlay } from './SkyPlay.js';
import { Fly } from './Fly.js';
import { hangar, jet, village, fort, lumina } from './levels.js';

Object.assign(LEVELS, { hangar, jet, village: () => village(false), village2: () => village(true), fort, lumina });

async function start() {
  try { await document.fonts.load(FONT_CSS); } catch (e) { /* the game still works with a fallback font */ }
  initTouch();
  hdSetup();
  window.__game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    width: W * HD.s, height: H * HD.s,
    pixelArt: false, roundPixels: false, antialias: true,
    backgroundColor: '#0b1638',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { gravity: { y: 900 }, tileBias: 16 } },
    scene: [Boot3, Title3, SkyPlay, Fly, GameOver, Pause],
  });
}
start();
