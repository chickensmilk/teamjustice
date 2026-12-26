import Phaser from 'phaser';
import '@fontsource/press-start-2p/index.css';
import { Boot } from './scenes/Boot.js';
import { Title } from './scenes/Title.js';
import { Play } from './scenes/Play.js';
import { GameOver } from './scenes/GameOver.js';
import { Pause } from './scenes/Pause.js';
import { W, H, FONT } from './game/ui.js';
import { initTouch } from './game/touch.js';

async function start() {
  try { await document.fonts.load('8px ' + FONT); } catch (e) { /* the game still works with a fallback font */ }
  initTouch();
  window.__game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: W, height: H,
    pixelArt: true, roundPixels: true, antialias: false,
    backgroundColor: '#05060f',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { gravity: { y: 900 }, tileBias: 16 } },
    scene: [Boot, Title, Play, GameOver, Pause],
  });
}
start();
