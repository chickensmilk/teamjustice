// Pictures for the secret tricks (see tricks.js): the team wave and the soft ball of light that jets, sparks and the
// charging glow are made of. Everything is white: the game tints it with the heroes' colours.
// Like the other art files, this one stays free of Phaser and of the page.
import { TAU } from './cv.js';

const PI = Math.PI;
const white = (a) => `rgba(255,255,255,${a})`;

/**
 * A big crescent of energy, facing right. Frames 0 to 2: the wave, with streaks of light that slide along it
 * (the game tints these). Frame 3: only its white-hot front edge, which is laid on top and never tinted.
 */
function wave(c, f) {
  const cx = 6, cy = 52, ry = 50, ro = 42, ri = 23; // the tips are at (6, 2) and (6, 102); it is thickest in the middle
  const edge = (w, a, inset = 0) => {
    c.beginPath(); c.ellipse(cx, cy, ro - inset, ry - inset, 0, -PI / 2 + 0.05, PI / 2 - 0.05);
    c.lineWidth = w; c.lineCap = 'round'; c.strokeStyle = white(a); c.stroke();
  };
  if (f === 3) { edge(5.5, 0.22, 1.2); edge(2.6, 0.9, 1.2); edge(1.1, 1, 1.2); return; }
  // the body: see-through at the back, solid at the front
  c.save();
  c.beginPath(); c.ellipse(cx, cy, ro, ry, 0, -PI / 2, PI / 2); c.ellipse(cx, cy, ri, ry, 0, PI / 2, -PI / 2, true); c.closePath(); c.clip();
  c.save(); c.translate(cx, cy); c.scale(1, ry / ro);
  const g = c.createRadialGradient(0, 0, ri * 0.9, 0, 0, ro);
  g.addColorStop(0, white(0)); g.addColorStop(0.4, white(0.3)); g.addColorStop(0.78, white(0.78)); g.addColorStop(1, white(1));
  c.fillStyle = g; c.fillRect(-ro - 2, -ro - 2, ro * 2 + 4, ro * 2 + 4);
  c.restore();
  // streaks of light inside it, a little further along in every frame
  for (let i = 0; i < 7; i++) {
    const r = ri + 4 + ((i * 5.7) % (ro - ri - 7)), a0 = -1.28 + ((i * 0.37 + f / 3) % 1) * 2.2, len = 0.2 + (i % 3) * 0.1;
    c.beginPath(); c.ellipse(cx, cy, r, ry - (ro - r) * 0.12, 0, a0, Math.min(a0 + len, 1.4));
    c.lineWidth = 0.9 + (i % 2) * 0.5; c.lineCap = 'round'; c.strokeStyle = white(0.85); c.stroke();
  }
  c.restore();
  edge(4.6, 0.3, 1.2); edge(2.2, 1, 1.2);
}

/** A soft ball of light. */
function glowball(c, f, w) {
  const r = w / 2, g = c.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, white(1)); g.addColorStop(0.32, white(0.95)); g.addColorStop(0.62, white(0.42)); g.addColorStop(1, white(0));
  c.fillStyle = g; c.beginPath(); c.arc(r, r, r, 0, TAU); c.fill();
}

export const ART = {
  wavefx: { w: 52, h: 104, frames: 4, draw: wave },
  glowball: { w: 12, h: 12, frames: 1, draw: glowball },
};
export const ANIMS = {
  wavefx_fly: ['wavefx', [0, 1, 2], 16, -1],
};
