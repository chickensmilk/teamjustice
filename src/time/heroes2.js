// The heroes of long ago: the Ancient League of Niceness. They use the same body as Team Justice, with
// clothes from their own time (fur wraps) and powers nobody on Team Justice has.
import { HEROES, HERO_ORDER } from '../gfx/heroes.js';

const FUR = '#8a5a2b', FURL = '#c79a5e', BONE = '#f4ecd8';
/** A fur wrap over one shoulder and a fur skirt with spots. */
function fur(p, b) {
  for (let i = 0; i < 6; i++) p.rect(8 + i, 16 + b + i, 3, 1, FUR);
  p.rect(8, 21 + b, 8, 3, FUR); p.set(9, 22 + b, FURL); p.set(12, 21 + b, FURL); p.set(14, 23 + b, FURL); p.set(10, 23 + b, FURL);
  p.set(13, 17 + b, BONE); p.set(14, 18 + b, BONE); // a tooth on a string
}
export const ANCIENT = ['ooma', 'kinno', 'magmara', 'amber'];

Object.assign(HEROES, {
  // the leader: she can talk to dinosaurs, and her call turns angry creatures friendly for a while
  ooma: { name: 'OOMA', power: 'charm', powerName: 'DINO CALL', main: '#c9603f', shade: '#9a3f28', light: '#f0a07a', dark: '#4a1a10', emblem: BONE, outfit: fur,
    topper(p, y, t) { // a crown of dinosaur feathers
      p.rect(6, 6 + y, 12, 1, BONE);
      [[8, '#e02a2a', 5], [11, '#2fb8a0', 6 + t], [14, '#ffd23f', 5]].forEach(([x, c, h]) => { p.rect(x, 6 + y - h, 2, h, c); p.set(x, 6 + y - h, '#ffffff'); p.set(x + 1, 6 + y - 1, '#141424'); });
    } },
  // music: his little harp (a kinnor) sends angry creatures to sleep
  kinno: { name: 'KINNO', power: 'music', powerName: 'MUSIC', main: '#3fae9a', shade: '#27806f', light: '#9ae6d4', dark: '#0f3a34', emblem: '#ffe9a8', outfit: fur,
    topper(p, y, t, pose) {
      p.rect(7, 5 + y, 10, 1, '#4fc23a'); [8, 11, 14].forEach((x) => p.set(x, 4 + y, '#8ae65a')); // a wreath of leaves
      if (pose.armF === 'wave') { // the harp in his raised hand
        const hx = 19, hy = 5 + y - t;
        p.rect(hx, hy, 1, 7, '#a06a35'); p.rect(hx + 4, hy, 1, 7, '#a06a35'); p.rect(hx, hy + 7, 5, 1, '#a06a35'); p.rect(hx, hy, 5, 1, '#d29a55');
        [1, 2, 3].forEach((i) => p.rect(hx + i, hy + 1, 1, 6, i === 2 && t ? '#ffffff' : '#ffe9a8'));
      } else if (t) { p.set(19, 6 + y, '#ffe9a8'); p.set(20, 5 + y, '#ffe9a8'); } // a note floats up
    } },
  // magma: dark rock skin with glowing cracks, and hair of flowing magma
  magmara: { name: 'MAGMARA', power: 'magma', powerName: 'MAGMA', main: '#5a3a40', shade: '#3a2228', light: '#ff8a3a', dark: '#1a0c10', emblem: '#ff5a1c', outfit(p, b) { p.set(9, 17 + b, '#ff5a1c'); p.set(10, 18 + b, '#ffb03a'); p.set(14, 21 + b, '#ff5a1c'); p.set(13, 20 + b, '#ffb03a'); },
    topper(p, y, t) {
      const drip = t ? [3, 5, 4, 6, 4, 5, 3, 6, 4, 3, 5, 4] : [4, 4, 5, 5, 3, 6, 4, 5, 3, 4, 4, 5];
      drip.forEach((h, i) => { p.rect(6 + i, 4 + y, 1, h, '#ff5a1c'); p.set(6 + i, 4 + y, '#ffb03a'); if (h > 4) p.set(6 + i, 3 + y + h, '#ffe14d'); });
      p.rect(8, 3 + y, 8, 1, '#ffb03a'); p.rect(4, 8 + y, 2, 6 + t, '#ff5a1c'); p.set(4, 14 + y + t, '#ffe14d'); // a long lock down her back
    } },
  // amber: golden sticky tree sap that sets hard around whatever it hits
  amber: { name: 'AMBER', power: 'amber', powerName: 'AMBER', main: '#e8a020', shade: '#b06a10', light: '#ffe08a', dark: '#5a3000', emblem: '#fff3c0', outfit: fur,
    topper(p, y, t) { // a big amber gem with a little bug inside
      p.rect(10, 1 + y, 4, 5, '#ffb81c'); p.rect(9, 2 + y, 6, 3, '#ffb81c'); p.rect(10, 2 + y, 2, 1, '#fff3c0'); p.set(12, 3 + y, '#5a3000'); p.set(13, 4 + y, '#5a3000');
      if (t) { p.set(8, 1 + y, '#fff3c0'); p.set(15, 0 + y, '#fff3c0'); }
    } },
});
ANCIENT.forEach((id) => { if (!HERO_ORDER.includes(id)) HERO_ORDER.push(id); });
