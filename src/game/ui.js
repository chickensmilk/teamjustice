import { HD } from '../gfx/px.js';
// Shared text helper so every label uses the same pixel font.
export const FONT = '"Press Start 2P"';
export const W = 384, H = 216;

export function label(scene, x, y, str, o = {}) {
  const t = scene.add.text(x, y, str, {
    fontFamily: FONT, fontSize: (o.size || 8) + 'px', color: o.color || '#ffffff', align: o.align || 'left',
    stroke: o.stroke === undefined ? '#141424' : o.stroke, strokeThickness: o.stroke === null ? 0 : (o.thick ?? 3),
    wordWrap: o.wrap ? { width: o.wrap } : undefined, lineSpacing: o.spacing ?? 4,
  });
  if (HD.s !== 1) t.setResolution(HD.s); // the sharper game draws its letters with the extra pixels too
  t.setOrigin(o.ox ?? 0, o.oy ?? 0);
  if (o.fixed !== false) t.setScrollFactor(0);
  t.setDepth(o.depth ?? 900);
  return t;
}
export const hex = (c) => parseInt(c.slice(1), 16);
