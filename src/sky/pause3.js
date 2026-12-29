// The pause button of Above the Clouds: one round "II" in the top right corner of the picture, there the whole time
// you are playing (walking, talking, mending, flying), the same on a computer, a tablet and a phone.
// Click it, touch it, or press BACKSPACE.
import Phaser from 'phaser';
import { W } from '../game/ui.js';
import { Touch } from '../game/touch.js';

const X = W - 13, Y = 13, R = 9.5;
const KEEP = 2500; // a press that cannot be answered at once (the screen is fading after a lost life) is kept this long, in ms
let asked = 0;

/**
 * Draws the button on a scene and moves the gem counter over to make room for it. It is drawn above everything
 * else of the scene (talking boxes, cards, the fix-it panels), so it is never covered and never dimmed.
 */
export function pauseButton(scene) {
  const g = scene.add.graphics().setScrollFactor(0).setDepth(990);
  const paint = (on) => {
    g.clear();
    g.fillStyle(0x060a20, 0.35).fillCircle(X, Y + 1, R + 0.6); // a soft shadow, so it shows on a bright sky too
    g.fillStyle(on ? 0xffe14d : 0x1b2a63, on ? 1 : 0.92).fillCircle(X, Y, R);
    g.lineStyle(1.4, 0xffffff, 1).strokeCircle(X, Y, R - 0.7);
    g.fillStyle(on ? 0x1b2a63 : 0xffffff, 1).fillRoundedRect(X - 4.1, Y - 4.4, 2.9, 8.8, 1.2).fillRoundedRect(X + 1.2, Y - 4.4, 2.9, 8.8, 1.2);
  };
  paint(false);
  scene.wantPause = false;
  // a finger is bigger than the picture: the whole corner counts
  g.setInteractive({ hitArea: new Phaser.Geom.Circle(X, Y, 23), hitAreaCallback: Phaser.Geom.Circle.Contains, useHandCursor: true });
  g.on('pointerdown', (p, x, y, ev) => {
    ev.stopPropagation(); // the press is for the button only: it does not move a conversation along, steer the jet or pick anything
    scene.wantPause = true; paint(true);
    scene.time.delayedCall(160, () => { if (g.active) paint(false); });
  });
  g.on('pointerover', (p) => { if (!p.wasTouch) paint(true); }).on('pointerout', () => paint(false)); // (a mouse lights it up)
  // A shake of the camera moves everything Phaser draws (and the spots it listens for clicks on) too far in this game:
  // the picture is four times as sharp, and the shake grew by that much again, so the words and buttons jumped four
  // times as far as the 3D world behind them, and the button jumped out from under a finger. Brought back to size,
  // the whole picture shakes as one and the corner stays within reach.
  scene.cameras.main.shakeEffect.preRender = function () {
    const z = this.camera.zoom || 1;
    if (this.isRunning) this.camera.matrix.translate(-this._offsetX / z, -this._offsetY / z);
  };
  const hud = scene.hud, gx = W - 26;
  if (hud) { hud.gemIcon.setX(gx - 50); hud.gemText.setX(gx - 36); hud.keyIcon.setX(gx - 66); }
  return g;
}

/**
 * Ask once every frame, before anything else reads the keys. True when the player wants a pause and the scene can
 * stop now. `busy`: a moment that must not be frozen (a life has just been lost and the screen is fading); a press
 * during it is remembered, and the pause opens as soon as the moment is over.
 */
export function pauseWanted(scene, key, busy) {
  const now = performance.now();
  const a = Phaser.Input.Keyboard.JustDown(key), b = Touch.just('pause'), c = !!scene.wantPause;
  scene.wantPause = false;
  if (a || b || c) asked = now;
  if (!asked) return false;
  if (now - asked > KEEP) { asked = 0; return false; }
  if (busy) return false;
  asked = 0;
  return true;
}
