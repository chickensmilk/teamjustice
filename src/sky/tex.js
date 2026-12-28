// Turns the smooth drawings of the third game (see cv.js) into Phaser textures.
// A drawing is { w, h, frames, draw(c, f, w, h) } in game units; it is painted with `s` real pixels to a unit
// (four, to match the screen) and Phaser is told its size in game units, as everywhere else (see ../gfx/px.js).
import { HD, texture, ready } from '../gfx/px.js';
import { BG } from '../gfx/tiles.js';
import { W, H } from '../game/ui.js';

const GAP = 1; // empty room around every frame of a sheet, so a neighbour never shows at a soft edge
const WIDE = 2048; // the widest row of frames, in real pixels (an old phone cannot take a wider picture)

/** One texture for each drawing in ART, with frames 0..n-1. A picture already there under that name is replaced. */
export function addArt(scene, ART, s = HD.s) {
  for (const [key, a] of Object.entries(ART)) {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const n = a.frames || 1, strip = key === 'tiles' || n === 1; // the tile strip is cut up by Phaser itself: no gaps there
    const gap = strip ? 0 : GAP, cw = a.w + gap * 2, ch = a.h + gap * 2;
    const per = strip ? n : Math.max(1, Math.min(n, Math.floor(WIDE / (cw * s)))), rows = Math.ceil(n / per);
    const t = texture(scene, key, per * cw, rows * ch, s), c = t.getContext();
    for (let i = 0; i < n; i++) {
      const x = (i % per) * cw + gap, y = Math.floor(i / per) * ch + gap;
      c.save(); c.setTransform(s, 0, 0, s, x * s, y * s);
      c.beginPath(); c.rect(0, 0, a.w, a.h); c.clip();
      try { a.draw(c, i, a.w, a.h); } catch (e) { console.error('drawing failed: ' + key + ' ' + i, e); }
      c.restore();
      t.add(i, 0, x, y, a.w, a.h);
    }
    ready(t, per * cw, rows * ch);
  }
}
/** ANIMS: { key: [texture, [frames], framesPerSecond, repeat] } */
export function addAnims(scene, ANIMS) {
  for (const [key, [tex, frames, frameRate, repeat = -1]] of Object.entries(ANIMS || {})) {
    if (scene.anims.exists(key)) scene.anims.remove(key);
    scene.anims.create({ key, frames: frames.map((frame) => ({ key: tex, frame })), frameRate, repeat });
  }
}
/**
 * Backdrops: { key: { color, sky(c, w, h), layers: [{ f, draw(c, w, h) }] } }. Each becomes the textures and the
 * entry in BG that the game scene expects. Far-away layers are painted with fewer pixels: they are soft anyway,
 * and a phone only has so much room for pictures.
 */
export function addBackdrops(scene, SKYBG) {
  const one = (key, s, draw) => {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const t = texture(scene, key, W, H, s), c = t.getContext();
    c.save(); c.setTransform(s, 0, 0, s, 0, 0);
    try { draw(c); } catch (e) { console.error('drawing failed: ' + key, e); }
    c.restore();
    ready(t, W, H);
  };
  for (const [key, b] of Object.entries(SKYBG)) {
    BG[key] = { sky: [b.color, b.color, b.color, b.color], layers: b.layers.map((l) => ({ f: l.f })) };
    one('bg_' + key + '_sky', 2, (c) => b.sky(c, W, H));
    // (two or four pixels to a unit, never three: a repeating picture must be a power of two wide for the graphics card)
    b.layers.forEach((l, i) => one('bg_' + key + '_' + i, l.f >= 0.9 ? 4 : 2, (c) => l.draw(c, W, H)));
  }
}
