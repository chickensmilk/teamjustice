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
import { stage } from '../sky3d/stage.js';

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
    transparent: true, // the world is drawn in 3D on a canvas behind this one (see ../sky3d/stage.js)
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { gravity: { y: 900 }, tileBias: 16 } },
    scene: [Boot3, Title3, SkyPlay, Fly, GameOver, Pause],
  });
  stage.init(window.__game);
  if (import.meta.env.DEV) devJump();
}
/** Only while the game is being built: ?go=play:fort:1500:230 or ?go=fly:out:3 opens a scene straight away, to look at it. */
function devJump() {
  const go = new URLSearchParams(location.search).get('go');
  if (!go) return;
  const [what, a, b, c, d] = go.split(':');
  const wait = setInterval(async () => {
    const sc = window.__game.scene.getScenes(true)[0];
    if (!sc || sc.scene.key !== 'Title') return;
    clearInterval(wait);
    const { newSkyGame } = await import('./story.js'), { G } = await import('../state.js');
    newSkyGame(1);
    G.s.tricksSeen = true; // (the card about the secret tricks would cover what we came to look at; &s={"tricksSeen":false} shows it)
    if (what === 'card') { // the picture for the home page: the title, the parked jet and the team, nothing else
      sc.children.list.slice().forEach((o) => {
        if (o.type === 'Text') { if (/TEAM JUSTICE|ABOVE THE CLOUDS/.test(o.text)) o.y -= 30; else o.setVisible(false); }
        if (o.texture && o.texture.key === 'emblem') o.setVisible(false);
      });
      sc.tweens.killTweensOf(sc.jet); sc.jet.setVisible(false);
      sc.add.sprite(192 + (+a || 0), 216 - 22 + (+b || 0), 'jetbig', 0).setOrigin(0.5, 1).setDepth(3).setScale(+c || 1);
      return;
    }
    if (what === 'fly') { Object.assign(G.s, { leg: a, seg: +b || 0, at: 'sky', step: 'flown' }); sc.scene.start('Fly'); return; }
    Object.assign(G.s, JSON.parse(new URLSearchParams(location.search).get('s') || '{}'));
    sc.scene.start('Play', { level: a, spawn: d || undefined });
    const move = () => { const h = window.__tj && (window.__tj.hero || window.__tj.heroes[0]); if (h && +b) { h.x = +b; h.y = +c || h.y - 20; if (h.body) h.body.reset(h.x, h.y); } };
    setTimeout(move, 1800); setTimeout(move, 4200);
  }, 200);
}
start();
