import { HD } from '../gfx/px.js';
// Shared text helper so every label uses the same font: the pixel font, unless the page names another one
// (the third game is drawn smooth: window.__TJ = { font: 'Fredoka', fontScale: 1.25, fontWeight: '600' }).
const TJ = (typeof window !== 'undefined' && window.__TJ) || {};
export const FONT = TJ.font ? '"' + TJ.font + '"' : '"Press Start 2P"';
const SCALE = TJ.fontScale || 1, WEIGHT = TJ.fontWeight || '';
/** The font as the browser wants it named when asked to load it. */
export const FONT_CSS = (WEIGHT ? WEIGHT + ' ' : '') + '8px ' + FONT;
export const W = 384, H = 216;

export function label(scene, x, y, str, o = {}) {
  const t = scene.add.text(x, y, str, {
    fontFamily: FONT, fontStyle: WEIGHT, fontSize: Math.round((o.size || 8) * SCALE) + 'px', color: o.color || '#ffffff', align: o.align || 'left',
    stroke: o.stroke === undefined ? '#141424' : o.stroke, strokeThickness: o.stroke === null ? 0 : (o.thick ?? 3),
    wordWrap: o.wrap ? { width: o.wrap } : undefined, lineSpacing: TJ.font ? Math.max(0, (o.spacing ?? 4) - 3) : o.spacing ?? 4,
  });
  if (HD.s !== 1) t.setResolution(HD.s); // the sharper game draws its letters with the extra pixels too
  t.setOrigin(o.ox ?? 0, o.oy ?? 0);
  if (o.fixed !== false) t.setScrollFactor(0);
  t.setDepth(o.depth ?? 900);
  return t;
}
export const hex = (c) => parseInt(c.slice(1), 16);
