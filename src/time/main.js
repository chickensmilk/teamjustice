// Team Justice: Traveling Through Time. The second game: same heroes and the same engine as the Galaxy Game,
// drawn with twice as many pixels (see ../hd.js), with its own stages, art and music in this folder.
import Phaser from 'phaser';
import '@fontsource/press-start-2p/index.css';
import { hdSetup } from '../hd.js';
import { HD } from '../gfx/px.js';
import { LEVELS } from '../level/levels.js';
import { GameOver } from '../scenes/GameOver.js';
import { Pause } from '../scenes/Pause.js';
import { W, H, FONT } from '../game/ui.js';
import { initTouch } from '../game/touch.js';
import { Boot2 } from './Boot2.js';
import { Title2 } from './Title2.js';
import { TimePlay, NINE } from './TimePlay.js';
import { village, base, room, eroom, hq, wormhole, timehub } from './levels_a.js';
import { past, cave, rex } from './levels_b.js';
import { future, castle, donuthall, runback, plot, collapse, finale } from './levels_c.js';

Object.assign(LEVELS, { village: () => village(false), present: () => village(true), base, eroom, hq, wormhole, timehub, past, cave, rex, future, castle, donuthall, runback, plot, collapse, finale });
NINE.filter((id) => id !== 'electro').forEach((id) => { LEVELS['room_' + id] = () => room(id); });

async function start() {
  try { await document.fonts.load('8px ' + FONT); } catch (e) { /* the game still works with a fallback font */ }
  initTouch();
  hdSetup();
  window.__game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    width: W * HD.s, height: H * HD.s,
    pixelArt: true, roundPixels: true, antialias: false,
    backgroundColor: '#05060f',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { gravity: { y: 900 }, tileBias: 16 } },
    scene: [Boot2, Title2, TimePlay, GameOver, Pause],
  });
}
start();
