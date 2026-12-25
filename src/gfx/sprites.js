// Creatures, pets, pick-ups, doors, buildings and the Team Justice emblem.
import { PX, sheet, single, shade, rng } from './px.js';

const INK = '#141424';

function dog(f) {
  const p = new PX(28, 20), C = '#b5442a', S = '#8a2f1c', L = '#d9654a';
  p.line(5, 9, 2, 4 + f, C); p.line(4, 9, 1, 4 + f, C); // tail
  const lg = (x, dx) => { p.rect(x + dx, 12, 2, 6, S); p.rect(x + dx, 18, 3, 1, S); };
  if (f) { lg(7, -1); lg(10, 1); lg(16, -1); lg(19, 1); } else { lg(7, 1); lg(10, -1); lg(16, 1); lg(19, -1); }
  p.ell(12, 10, 8, 4, C); p.ell(12, 12, 7, 2, S); p.ell(11, 8, 6, 1.5, L);
  p.ell(21, 7, 4, 3.5, C); p.rect(23, 7, 4, 3, C); p.rect(24, 9, 3, 1, S); p.set(26, 7, INK);
  p.poly([[19, 4], [20, 0], [22, 4]], S);
  p.set(22, 6, INK); p.set(22, 5, '#ffffff');
  return p.outline('#4a1508');
}
function cat(f) {
  const p = new PX(24, 20), C = '#c9a98a', S = '#a2826a', W = '#f4ead8';
  p.line(4, 10, 2, 5, C); p.line(2, 5, 3 + f, 2, C); p.line(3, 10, 1, 5, C);
  const lg = (x, dx) => { p.rect(x + dx, 13, 2, 5, S); p.rect(x + dx, 18, 3, 1, W); };
  if (f) { lg(6, -1); lg(9, 1); lg(14, -1); lg(17, 1); } else { lg(6, 1); lg(9, -1); lg(14, 1); lg(17, -1); }
  p.ell(11, 11, 7, 3.5, C); p.ell(12, 13, 5, 1.5, W);
  p.ell(18, 7, 4, 3.5, C); p.rect(19, 8, 4, 2, W);
  p.poly([[15, 4], [15, 0], [18, 3]], C); p.poly([[19, 3], [22, 0], [22, 4]], C); p.set(16, 2, '#ff9ab0'); p.set(21, 2, '#ff9ab0');
  p.set(18, 6, '#2a6a2a'); p.set(21, 6, '#2a6a2a'); p.set(22, 8, '#ff7a90');
  return p.outline('#4a3220');
}
function blob(f) {
  const p = new PX(28, 28), C = '#3d6b45', S = '#274a30', L = '#5f9a66';
  const cy = f ? 16 : 15, ry = f ? 10 : 11;
  p.ell(14, cy, 11 + f, ry, C); p.ell(14, cy + 5, 10, ry - 5, S); p.ell(11, cy - 5, 5, 3, L);
  p.rect(2, cy + 1, 3, 7, C); p.rect(23, cy + 1, 3, 7, C);
  p.rect(7, 25, 5, 2, S); p.rect(16, 25, 5, 2, S);
  [[4, 20], [20, 12], [9, 22], [18, 21]].forEach(([x, y]) => p.set(x, y, '#5a3f7a'));
  p.rect(14, cy - 2, 4, 2, '#f2e24a'); p.rect(20, cy - 2, 3, 2, '#f2e24a'); p.set(16, cy - 1, INK); p.set(21, cy - 1, INK);
  p.line(13, cy - 4, 18, cy - 3, INK); p.line(19, cy - 3, 23, cy - 4, INK);
  p.line(15, cy + 4, 21, cy + 3, INK);
  return p.outline('#12241a');
}
function dragon(f) {
  const p = new PX(24, 18), C = '#f08a24', S = '#c75f12', L = '#ffc35a';
  p.line(5, 11, 1, 13 - f, C); p.line(5, 12, 1, 14 - f, C);
  p.ell(10, 11, 6, 3.5, C); p.ell(10, 13, 5, 1.5, L);
  p.poly([[8, 9], [12, 9], [9 + f, 2 + f * 2]], S); p.poly([[10, 9], [14, 9], [13, 3 + f * 2]], '#e06d18');
  p.rect(7, 14, 2, 3, S); p.rect(12, 14, 2, 3, S);
  p.line(14, 9, 17, 6, C); p.line(14, 10, 17, 7, C); p.ell(19, 6, 3.5, 2.5, C); p.rect(20, 6, 4, 2, C);
  p.poly([[17, 4], [16, 1], [19, 4]], L); p.set(20, 5, INK); p.set(23, 6, INK);
  return p.outline('#5a2a06');
}
function axolotl(f) {
  const p = new PX(26, 14), C = '#3f63d6', S = '#2a45a0', L = '#7f9cf2';
  p.poly([[1, 8], [7, 5], [7, 11]], S); p.ell(11, 8, 7, 3, C); p.ell(11, 10, 6, 1.5, L);
  p.rect(7, 10, 2, 3 - f, S); p.rect(13, 10, 2, 2 + f, S);
  p.ell(19, 7, 4.5, 3.5, C);
  [[16, 3], [18, 2], [20, 2]].forEach(([x, y]) => p.line(x, 5, x - 1 + f, y - 1, '#8fb0ff'));
  [[21, 4], [23, 5]].forEach(([x, y]) => p.line(x, y, x + 2, y - 2 + f, '#8fb0ff'));
  p.set(20, 6, INK); p.set(23, 7, INK); p.line(21, 9, 23, 9, INK);
  return p.outline('#101a50');
}
// ---- creatures of the other worlds (cats and dogs live only in Creature Canyon)
function spark(f) { // Power Plains: a crackling ball of lightning that zips at you
  const p = new PX(24, 20), C = '#ffd23f', S = '#e0920f', L = '#fff7b8';
  const pts = f
    ? [[12, 1], [15, 6], [21, 3], [19, 9], [23, 13], [17, 13], [15, 17], [11, 14], [5, 16], [7, 10], [1, 8], [8, 6]]
    : [[11, 0], [14, 6], [19, 2], [18, 9], [22, 14], [16, 13], [13, 17], [10, 14], [3, 15], [6, 10], [2, 5], [9, 6]];
  p.poly(pts, C); p.ell(12, 10, 6, 5, C); p.ell(12, 13, 5, 2, S); p.ell(10, 7, 3, 1.5, L);
  p.rect(12, 8, 2, 3, '#ffffff'); p.rect(16, 8, 2, 3, '#ffffff'); p.set(13, 10, INK); p.set(17, 10, INK);
  p.line(11, 6, 14, 7, INK); p.line(15, 7, 18, 6, INK); p.line(13, 13, 16, 13, INK);
  p.rect(8 + f, 18, 3, 1, S); p.rect(14 - f, 18, 3, 1, S);
  return p.outline('#6a3d00');
}
function zapfly(f) { // Power Plains: an electric bug that hovers in the air
  const p = new PX(22, 18), C = '#35c4e0', S = '#1a86a8', L = '#b8f4ff', WG = '#ecffff';
  if (f) { p.ell(7, 3, 4, 2.5, WG); p.ell(14, 3, 4, 2.5, WG); } else { p.ell(5, 7, 4.5, 2, WG); p.ell(16, 7, 4.5, 2, WG); }
  p.ell(11, 11, 6, 5, C); p.ell(11, 14, 5, 2, S); p.ell(8, 9, 2, 1.5, L);
  p.line(5, 12, 8, 11, '#ffd23f'); p.line(8, 11, 10, 13, '#ffd23f'); p.line(10, 13, 13, 12, '#ffd23f');
  p.rect(12, 8, 2, 3, '#ffffff'); p.rect(15, 8, 2, 3, '#ffffff'); p.set(13, 10, INK); p.set(16, 10, INK);
  p.line(6, 15, 4, 17, '#ffd23f');
  return p.outline('#0c3a4a');
}
function ember(f) { // Magic Mountain: a blob of living lava. Fire can't hurt it.
  const p = new PX(24, 22), C = '#ff5a1a', S = '#c4260a', L = '#ffa82e', Y = '#ffe14d';
  p.poly([[8, 9], [12, f ? 0 : 2], [16, 9]], C); p.poly([[4, 11], [6, 4 + f], [10, 9]], C); p.poly([[14, 9], [18, 5 - f], [20, 11]], C);
  p.set(12, f ? 3 : 4, Y); p.set(12, f ? 4 : 5, Y);
  p.ell(12, 14, 9, 6.5, C); p.ell(12, 17, 8, 3.5, S); p.ell(10, 12, 4, 2.5, L); p.ell(9, 11, 1.5, 1, Y);
  p.rect(12, 12, 2, 3, INK); p.rect(17, 12, 2, 3, INK); p.set(12, 12, '#ffffff'); p.set(17, 12, '#ffffff');
  p.line(13, 17, 17, 17, INK); p.set(13, 16, INK); p.set(17, 16, INK);
  return p.outline('#5a0f00');
}
function snowy(f) { // Magic Mountain: a grumpy rolling snowball. Fire melts it fast.
  const p = new PX(24, 22), C = '#f4fbff', S = '#b0d0ec', I = '#6fc8ff';
  p.poly([[9, 6], [11, f], [13, 6]], I); p.poly([[14, 6], [18, 1 + f], [18, 8]], I); p.poly([[4, 9], [4, 3 + f], [9, 7]], I);
  p.ell(12, 13, 9, 7.5 - f * 0.5, C); p.ell(12, 17, 8, 3.5, S); p.ell(8, 10, 3, 2, '#ffffff');
  p.rect(12, 11, 2, 3, INK); p.rect(17, 11, 2, 3, INK); p.line(11, 9, 14, 10, INK); p.line(16, 10, 19, 9, INK);
  p.line(13, 16, 15, 15, INK); p.line(15, 15, 18, 16, INK);
  p.rect(6 + f * 2, 20, 4, 1, S); p.rect(14 - f * 2, 20, 4, 1, S);
  return p.outline('#3a6a9a');
}
function bat(f) { // Mt. Mischief: swoops down at heroes
  const p = new PX(26, 18), C = '#5a3484', S = '#3a2060', L = '#8a5cc0';
  if (f) { p.poly([[10, 9], [1, 2], [2, 8], [5, 7], [7, 11]], C); p.poly([[16, 9], [25, 2], [24, 8], [21, 7], [19, 11]], C); }
  else { p.poly([[10, 9], [1, 12], [3, 16], [6, 12], [9, 13]], C); p.poly([[16, 9], [25, 12], [23, 16], [20, 12], [17, 13]], C); }
  p.poly([[9, 6], [10, 2], [12, 6]], S); p.poly([[14, 6], [16, 2], [17, 6]], S);
  p.ell(13, 10, 4.5, 5, S); p.ell(12, 8, 2.5, 1.5, L);
  p.rect(11, 9, 2, 2, '#ff3b3b'); p.rect(15, 9, 2, 2, '#ff3b3b');
  p.set(12, 13, '#ffffff'); p.set(15, 13, '#ffffff');
  return p.outline('#12081e');
}
function imp(f) { // Mt. Mischief: the king's little helpers, in pointy hats like his robe
  const p = new PX(22, 24), R = '#32204f', R2 = '#4b2f78', T = '#a03fe0', SK = '#9ad06a';
  p.poly([[6, 9], [11, 0], [16, 9]], R); p.set(11, 1, '#ffe14d'); p.rect(5, 9, 13, 2, T);
  p.poly([[7, 12], [2, 10], [7, 14]], SK); p.poly([[16, 12], [20, 10], [16, 14]], SK);
  p.rect(7, 11, 10, 6, SK);
  p.rect(11, 12, 2, 2, '#ff3b3b'); p.rect(15, 12, 2, 2, '#ff3b3b'); p.line(10, 11, 13, 12, INK); p.line(14, 12, 17, 11, INK);
  p.line(11, 15, 15, 15, INK); p.set(12, 16, '#ffffff'); p.set(15, 16, '#ffffff');
  p.poly([[6, 17], [16, 17], [18, 22], [4, 22]], R2); p.rect(10, 17, 2, 5, T);
  if (f) { p.rect(5, 22, 4, 2, R); p.rect(13, 22, 4, 2, R); } else { p.rect(7, 22, 4, 2, R); p.rect(11, 22, 4, 2, R); }
  return p.outline('#0a0614');
}
function mischief(f) {
  // King Mischief: dark wizard king with horns, a crown and purple fire in his hands.
  const p = new PX(40, 46), R = '#1d1230', R2 = '#32204f', T = '#a03fe0', G = '#f2c230';
  p.poly([[13, 15], [26, 15], [33, 44], [6, 44]], R); p.poly([[17, 15], [22, 15], [25, 44], [14, 44]], R2);
  p.rect(19, 15, 2, 29, T); p.rect(7 + f, 43, 26 - f, 2, T);
  p.rect(5, 17, 9, 3, R2); p.rect(26, 17, 9, 3, R2); p.rect(4, 16, 3, 3, '#d9a25f'); p.rect(33, 16, 3, 3, '#d9a25f');
  const fl = (x) => { p.ell(x, 11 - f, 3, 4 + f, '#e62ad9'); p.ell(x, 12, 1.5, 2.5, '#ffb0f8'); p.set(x, 5 - f, '#e62ad9'); };
  fl(5); fl(34);
  p.rect(14, 6, 12, 10, '#d9a25f'); p.rect(14, 14, 12, 2, '#b07a3f');
  p.poly([[14, 7], [10, 0], [16, 6]], G); p.poly([[24, 6], [30, 0], [26, 7]], G);
  p.rect(15, 4, 10, 3, G); p.set(16, 3, G); p.set(20, 2, G); p.set(20, 3, G); p.set(24, 3, G); p.set(20, 5, '#e02a2a');
  p.rect(16, 9, 3, 2, '#e02a2a'); p.rect(22, 9, 3, 2, '#e02a2a'); p.line(15, 8, 19, 9, INK); p.line(21, 9, 25, 8, INK);
  p.line(17, 13, 23, 13, INK); p.set(16, 12, INK); p.set(24, 12, INK);
  return p.outline('#0a0614');
}

const HEART = ['.RR.RR.', 'RWRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'];
const STAR5 = [
  '.......AA.......', '.......AA.......', '......ABBA......', '......ABBA......', 'AAAAAABBBBAAAAAA', '.ABBBBBBBBBBBBA.',
  '..ABBBBWBBWBBA..', '...ABBBWBBWBA...', '....ABBBBBBA....', '....ABBBBBBA....', '...ABBBAABBBA...', '...ABBA..ABBA...',
  '..ABBA....ABBA..', '..AAA......AAA..',
];

function gem(f) {
  const p = new PX(12, 14);
  p.poly([[6, 0], [11, 5], [6, 13], [0, 5]], '#5fd8ff'); p.poly([[6, 0], [6, 13], [0, 5]], '#2f9be6'); p.poly([[6, 3], [8, 5], [6, 9], [4, 5]], '#b06bff');
  p.set(4 + f, 3, '#ffffff'); p.set(3 + f, 4, '#ffffff');
  return p.outline('#12306a');
}
function key() {
  const p = new PX(12, 20), C = '#9fe8ff', W = '#ffffff';
  p.ell(6, 5, 4, 4, C); p.ell(6, 5, 1.5, 1.5, null); p.rect(5, 9, 2, 9, C); p.rect(7, 13, 3, 2, C); p.rect(7, 16, 2, 2, C);
  p.set(6, 0, W); p.set(1, 5, W); p.set(11, 5, W); p.set(4, 3, W);
  return p.outline('#1f5a8a');
}
function flower() {
  const p = new PX(14, 20);
  p.rect(6, 8, 2, 12, '#2f8f2a'); p.ell(3, 14, 3, 1.5, '#4fc23a'); p.ell(10, 12, 3, 1.5, '#4fc23a');
  p.ell(7, 5, 5, 4, '#d9462a'); p.ell(7, 4, 3, 2.5, '#ff7a3a'); p.ell(7, 5, 1.5, 1.5, '#ffe14d');
  return p.outline('#3a1608');
}
function fireball(f) {
  const p = new PX(12, 10);
  p.ell(7, 5, 4, 4, '#ff7a1c'); p.ell(8, 5, 2.5, 2.5, '#ffe14d'); p.ell(8, 5, 1, 1, '#ffffff');
  p.line(0, 5 - f, 4, 4, '#ff7a1c'); p.line(1, 6 + f, 4, 6, '#ffb02e'); p.set(0, 3 + f * 3, '#ffb02e');
  return p;
}
function bubble(r) {
  const s = r * 2 + 2, p = new PX(s, s), c = r + 0.5;
  p.ell(c, c, r, r, '#7fd4ff'); p.ell(c, c, r - 1.4, r - 1.4, null);
  p.set(c - r * 0.45, c - r * 0.45, '#ffffff'); p.set(c - r * 0.45 + 1, c - r * 0.6, '#ffffff');
  return p;
}
function orb(f) {
  const p = new PX(12, 12);
  p.ell(6, 6, 5, 5, '#8a1fb0'); p.ell(6, 6, 3.5, 3.5, '#e62ad9'); p.ell(6 - f, 6 - f, 1.5, 1.5, '#ffd0fb');
  return p;
}
function crate() {
  const p = new PX(16, 16), C = '#b9792a', S = '#8a5318', L = '#e0a14a';
  p.rect(0, 0, 16, 16, C); p.rect(0, 0, 16, 1, L); p.rect(0, 15, 16, 1, S); p.rect(0, 0, 1, 16, L); p.rect(15, 0, 1, 16, S);
  p.rect(2, 2, 12, 12, S); p.rect(3, 3, 10, 10, C); p.line(3, 3, 12, 12, S); p.line(12, 3, 3, 12, S);
  [[1, 1], [14, 1], [1, 14], [14, 14]].forEach(([x, y]) => p.set(x, y, '#3a2208'));
  return p;
}
function flame(f) {
  const p = new PX(16, 16);
  const hs = f ? [9, 13, 10, 15, 11, 14, 9, 12] : [12, 9, 14, 10, 15, 11, 13, 9];
  hs.forEach((h, i) => {
    p.rect(i * 2, 16 - h, 2, h, '#ff5a1a');
    p.rect(i * 2, 16 - h + 3, 2, h - 3, '#ff9a1f');
    if (h > 8) p.rect(i * 2, 16 - h + 7, 2, h - 7, '#ffe14d');
  });
  return p;
}
function gate() {
  const p = new PX(16, 16), C = '#7a5a3a', S = '#4f3922', L = '#a07a50';
  p.rect(0, 0, 16, 16, C); p.rect(0, 0, 2, 16, L); p.rect(5, 0, 1, 16, S); p.rect(10, 0, 1, 16, S); p.rect(15, 0, 1, 16, S);
  p.rect(0, 3, 16, 2, S); p.rect(0, 11, 16, 2, S); p.set(3, 4, '#d0d4dc'); p.set(8, 4, '#d0d4dc'); p.set(13, 12, '#d0d4dc');
  return p;
}
function spikyDoor() {
  const p = new PX(16, 16), C = '#3a2a22', S = '#1f1612', L = '#5a4234';
  p.rect(0, 0, 16, 16, C); p.rect(0, 0, 2, 16, L); p.rect(7, 0, 2, 16, S); p.rect(14, 0, 2, 16, S); p.rect(0, 7, 16, 2, '#8a8f9a');
  [[3, 2], [11, 2], [3, 12], [11, 12]].forEach(([x, y]) => { p.poly([[x - 2, y + 2], [x, y - 2], [x + 2, y + 2]], '#c8ccd6'); });
  p.rect(6, 6, 4, 4, '#9fe8ff'); p.rect(7, 7, 2, 2, '#141424');
  return p;
}
function door(kind) {
  const p = new PX(24, 34);
  const SC = {
    fire: ['#b5442a', '#7a2412', '#ff9a1f'], ice: ['#5fc8f2', '#2a7ab8', '#e8faff'], blue: ['#4a7be0', '#24449a', '#bfe0ff'],
    vine: ['#7a5a3a', '#4f3922', '#4fc23a'], gold: ['#f2c230', '#b07a12', '#fff3a0'], mystery: ['#f4f4fa', '#b8b8c8', '#141424'],
  }[kind];
  // arched door
  p.rect(3, 8, 18, 26, SC[0]); p.ell(12, 9, 9, 8, SC[0]);
  p.rect(5, 10, 14, 24, SC[1]); p.ell(12, 11, 7, 6, SC[1]);
  p.rect(6, 11, 12, 23, SC[0]); p.ell(12, 12, 6, 5, SC[0]);
  p.rect(11, 8, 2, 26, SC[1]); p.rect(15, 21, 2, 2, SC[2]);
  if (kind === 'fire') { [[4, 6], [9, 2], [14, 1], [19, 5], [2, 14], [21, 13], [3, 22], [21, 24]].forEach(([x, y]) => { p.poly([[x - 2, y + 4], [x, y - 2], [x + 2, y + 4]], '#ff9a1f'); p.set(x, y + 2, '#ffe14d'); }); }
  if (kind === 'ice') { p.line(7, 13, 10, 20, SC[2]); p.line(14, 24, 17, 31, SC[2]); p.rect(7, 26, 3, 1, SC[2]); [[3, 6], [20, 9], [12, 0]].forEach(([x, y]) => { p.set(x, y, '#ffffff'); p.set(x, y + 1, '#ffffff'); p.set(x - 1, y + 1, '#ffffff'); p.set(x + 1, y + 1, '#ffffff'); }); }
  if (kind === 'blue') { p.ell(8, 20, 2, 5, SC[2]); p.ell(16, 16, 1.5, 3, SC[2]); }
  if (kind === 'vine') { p.line(4, 33, 8, 20, SC[2]); p.line(8, 20, 5, 9, SC[2]); p.line(20, 33, 16, 18, SC[2]); p.line(16, 18, 19, 6, SC[2]); [[7, 24], [6, 14], [18, 26], [17, 12], [12, 3]].forEach(([x, y]) => p.ell(x, y, 1.6, 1, '#8ae65a')); p.set(12, 2, '#ff7ab8'); }
  if (kind === 'gold') { p.ell(12, 20, 4, 9, SC[2]); p.ell(12, 20, 2, 6, '#ffffff'); }
  if (kind === 'mystery') {
    const rb = ['#ff4d4d', '#ff9a2e', '#ffe14d', '#4fd35a', '#3f8cff', '#a05cff'];
    for (let i = 0; i < 34; i++) { p.rect(3, i, 2, 1, rb[i % 6]); p.rect(19, i, 2, 1, rb[(i + 3) % 6]); }
    for (let i = 3; i < 21; i++) { p.rect(i, 0, 1, 2, rb[i % 6]); }
    p.rect(5, 2, 14, 32, SC[0]);
    p.grid(['.KKKK.', 'KK..KK', '....KK', '...KK.', '..KK..', '..KK..', '......', '..KK..', '..KK..'], { K: INK }, 9, 11);
    return p.outline('#2a2a3a');
  }
  return p.outline(shade(SC[1], 0.45));
}
function flag(up) {
  const p = new PX(18, 28);
  p.rect(2, 2, 2, 26, '#c8ccd6'); p.rect(3, 2, 1, 26, '#8a8f9a'); p.ell(3, 1, 1.5, 1.5, '#ffd23f');
  if (up) { p.poly([[4, 3], [17, 6], [4, 11]], '#2f5fe0'); p.line(7, 7, 8, 8, '#ffd23f'); p.line(8, 8, 12, 5, '#ffffff'); }
  else { p.poly([[4, 16], [11, 19], [4, 23]], '#7a7f8a'); }
  return p.outline('#1a1f3a');
}
function cage(open) {
  const p = new PX(40, 30), B = '#c8ccd6', D = '#6a6f7a';
  p.rect(0, 0, 40, 3, D); p.rect(0, 27, 40, 3, D); p.rect(1, 1, 38, 1, B);
  if (!open) for (let x = 2; x < 40; x += 5) { p.rect(x, 3, 2, 24, B); p.rect(x + 1, 3, 1, 24, D); }
  else { p.rect(2, 3, 2, 24, B); p.rect(36, 3, 2, 24, B); }
  return p;
}
function book() {
  const p = new PX(16, 14);
  p.rect(1, 9, 14, 2, '#7a5a3a'); p.rect(3, 11, 2, 3, '#5a4028'); p.rect(11, 11, 2, 3, '#5a4028');
  p.rect(3, 3, 5, 6, '#f4ead8'); p.rect(8, 3, 5, 6, '#fffaf0'); p.rect(2, 2, 12, 1, '#b5442a'); p.rect(2, 2, 1, 7, '#b5442a'); p.rect(13, 2, 1, 7, '#b5442a');
  p.rect(4, 5, 3, 1, '#8a8f9a'); p.rect(9, 5, 3, 1, '#8a8f9a'); p.rect(4, 7, 3, 1, '#8a8f9a'); p.rect(9, 7, 2, 1, '#8a8f9a');
  return p.outline('#2a1a0a');
}
function sign() {
  const p = new PX(26, 24);
  p.rect(12, 12, 2, 12, '#7a5a3a'); p.rect(1, 1, 24, 12, '#141424'); p.rect(2, 2, 22, 10, '#1f1f2a');
  p.grid(['RRR.R..RR.R.R', 'R.R.R.R.R.R.R', 'RRR.R.RRR..R.', 'R...R.R.R..R.', 'R...R.R.R..R.'], { R: '#e02a2a' }, 6, 4);
  return p;
}

function signpost() {
  const p = new PX(22, 24);
  p.rect(10, 12, 2, 12, '#7a5a3a'); p.rect(1, 1, 20, 12, '#b9792a'); p.rect(1, 1, 20, 1, '#e0a14a'); p.rect(1, 12, 20, 1, '#7a4a12');
  p.rect(3, 4, 16, 1, '#5a3a12'); p.rect(3, 7, 12, 1, '#5a3a12'); p.rect(3, 10, 14, 1, '#5a3a12');
  return p.outline('#3a2208');
}

/** Team Justice emblem: a circle with a check mark whose long stroke is a sword. */
export function emblemPX(dim) {
  const p = new PX(16, 16);
  const ring = dim ? '#5a5f72' : '#ffd23f', disc = dim ? '#23263a' : '#1b2a8a', blade = dim ? '#6a6f82' : '#ffffff', gold = dim ? '#5a5f72' : '#ffd23f';
  p.ell(7.5, 7.5, 7.5, 7.5, ring); p.ell(7.5, 7.5, 6, 6, disc);
  if (!dim) p.ell(6, 5, 3, 2, '#2f44b8');
  // short stroke of the check (the sword's grip)
  p.line(3, 8, 5, 10, gold); p.line(3, 9, 5, 11, gold);
  // cross-guard
  p.line(5, 8, 8, 11, gold);
  // blade pointing up and to the right
  p.line(6, 10, 12, 4, blade); p.line(7, 10, 12, 5, blade); p.set(13, 3, blade);
  return p;
}

function house(mayor) {
  const w = mayor ? 88 : 64, h = mayor ? 72 : 56, p = new PX(w, h);
  const wall = mayor ? '#f4e2b8' : '#e8d4a8', ws = shade(wall, 0.82), roof = mayor ? '#b5442a' : '#a8753a', rs = shade(roof, 0.75);
  const rh = mayor ? 30 : 24;
  p.rect(4, rh, w - 8, h - rh, wall); p.rect(4, h - 6, w - 8, 6, ws); p.rect(w - 10, rh, 6, h - rh, ws);
  p.poly([[0, rh + 2], [w / 2, 2], [w - 1, rh + 2]], roof);
  for (let y = 6; y < rh + 2; y += 4) p.line(Math.max(1, w / 2 - (y * (w / 2)) / rh), y, Math.min(w - 2, w / 2 + (y * (w / 2)) / rh), y, rs);
  // timber beams
  p.rect(4, rh, w - 8, 2, '#6a4a2a'); p.rect(4, rh, 2, h - rh, '#6a4a2a'); p.rect(w - 6, rh, 2, h - rh, '#6a4a2a');
  // door
  const dx = mayor ? w / 2 - 8 : 10;
  p.rect(dx, h - 24, 16, 24, '#6a4a2a'); p.rect(dx + 2, h - 22, 12, 22, '#8a623a'); p.rect(dx + 11, h - 12, 2, 2, '#f2c230');
  // windows
  const win = (x, y) => { p.rect(x, y, 12, 12, '#6a4a2a'); p.rect(x + 1, y + 1, 10, 10, '#7fd4ff'); p.rect(x + 5, y + 1, 2, 10, '#6a4a2a'); p.rect(x + 1, y + 5, 10, 2, '#6a4a2a'); p.set(x + 2, y + 2, '#ffffff'); };
  if (mayor) { win(10, rh + 8); win(w - 24, rh + 8); p.rect(w / 2 - 1, 0, 2, 8, '#8a8f9a'); p.poly([[w / 2 + 1, 0], [w / 2 + 12, 3], [w / 2 + 1, 6]], '#2f5fe0'); p.ell(w / 2, rh - 8, 5, 5, '#ffd23f'); p.ell(w / 2, rh - 8, 3, 3, '#b5442a'); }
  else win(w - 26, rh + 8);
  // chimney
  p.rect(w - 22, 8, 7, 12, '#8a8f9a'); p.rect(w - 23, 7, 9, 2, '#6a6f7a');
  return p.outline('#3a2a1a');
}

function baseHQ(upgraded) {
  const w = 128, h = 96, p = new PX(w, h);
  const A = '#8f9cc0', B = '#6a769a', C = '#b8c4e6', D = '#3a4266';
  p.rect(8, 40, 112, 56, A); p.rect(8, 40, 112, 3, C); p.rect(8, 88, 112, 8, B); p.rect(104, 40, 16, 56, B);
  p.poly([[8, 40], [30, 20], [98, 20], [120, 40]], B); p.rect(30, 20, 68, 3, C);
  for (let x = 16; x < 116; x += 12) p.rect(x, 43, 1, 45, B);
  // door
  p.rect(52, 62, 24, 34, D); p.rect(54, 64, 20, 32, '#4a5488'); p.rect(63, 64, 2, 32, D); p.rect(60, 78, 2, 3, '#ffd23f'); p.rect(66, 78, 2, 3, '#ffd23f');
  // windows
  [[16, 52], [30, 52], [86, 52], [100, 52]].forEach(([x, y]) => { p.rect(x, y, 10, 12, D); p.rect(x + 1, y + 1, 8, 10, '#ffe98a'); p.rect(x + 1, y + 6, 8, 1, D); });
  // antenna
  p.rect(100, 2, 2, 20, C); p.ell(101, 2, 2, 2, '#ff4d4d'); p.line(92, 10, 101, 14, C);
  // big emblem on the roof front
  const e = emblemPX(false);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = e.get(x, y); if (c) p.rect(48 + x * 2, 24 + y * 2, 2, 2, c); }
  if (upgraded) {
    p.rect(0, 30, 10, 66, A); p.rect(118, 30, 10, 66, A); p.poly([[0, 30], [5, 18], [10, 30]], '#2f5fe0'); p.poly([[118, 30], [123, 18], [127, 30]], '#2f5fe0');
    p.rect(3, 40, 4, 6, '#ffe98a'); p.rect(121, 40, 4, 6, '#ffe98a'); p.rect(20, 14, 2, 8, C); p.poly([[22, 14], [32, 17], [22, 20]], '#ffd23f');
  }
  return p.outline('#1a1f3a');
}

function sparkle() { const p = new PX(7, 7); p.rect(3, 0, 1, 7, '#ffffff'); p.rect(0, 3, 7, 1, '#ffffff'); p.rect(2, 2, 3, 3, '#fff3a0'); return p; }
function puff() { const p = new PX(8, 8); p.ell(3.5, 3.5, 3.5, 3.5, '#ffffff'); return p; }
function cloudSpr(seed) {
  const r = rng(seed), p = new PX(48, 20);
  for (let i = 0; i < 6; i++) p.ell(8 + i * 6 + r() * 3, 12 - r() * 5, 6 + r() * 3, 5 + r() * 2, '#ffffff');
  p.rect(4, 13, 40, 5, '#ffffff');
  for (let x = 4; x < 44; x++) if (p.get(x, 17)) p.set(x, 17, '#d8e8ff');
  return p;
}
function lightStar(f) {
  const p = new PX(16, 14);
  p.grid(STAR5, { A: '#1f4fd6', B: f ? '#5fa8ff' : '#3f7bff', W: '#ffffff' });
  return p;
}
function pedestal() {
  const p = new PX(18, 12);
  p.rect(2, 0, 14, 3, '#c8ccd6'); p.rect(4, 3, 10, 6, '#9aa0b0'); p.rect(0, 9, 18, 3, '#c8ccd6'); p.rect(12, 3, 2, 6, '#6a6f82');
  return p.outline('#2a2f4a');
}

export function makeSpriteTextures(scene) {
  sheet(scene, 'dog', [dog(0), dog(1)]);
  sheet(scene, 'cat', [cat(0), cat(1)]);
  // Polly's dog and cat shapes: the same animals in her rainbow colours
  const RB = ['#a05cff', '#3f8cff', '#4fd35a', '#ffe14d', '#ff9a2e', '#ff4d4d'];
  const rain = (p, keep) => { for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const c = p.get(x, y); if (c && !keep.includes(c)) p.set(x, y, RB[Math.min(5, Math.floor((x / p.w) * 6))]); } return p; };
  sheet(scene, 'pollydog', [0, 1].map((f) => rain(dog(f), ['#4a1508', INK, '#ffffff'])));
  sheet(scene, 'pollycat', [0, 1].map((f) => rain(cat(f), ['#4a3220', '#2a6a2a', INK])));
  sheet(scene, 'blob', [blob(0), blob(1)]);
  [['spark', spark], ['zapfly', zapfly], ['ember', ember], ['snowy', snowy], ['bat', bat], ['imp', imp]].forEach(([k, fn]) => sheet(scene, k, [fn(0), fn(1)]));
  sheet(scene, 'dragon', [dragon(0), dragon(1)]);
  sheet(scene, 'axolotl', [axolotl(0), axolotl(1)]);
  sheet(scene, 'mischief', [mischief(0), mischief(1)]);
  sheet(scene, 'gem', [gem(0), gem(1)]);
  sheet(scene, 'fireball', [fireball(0), fireball(1)]);
  sheet(scene, 'orb', [orb(0), orb(1)]);
  sheet(scene, 'firewall', [flame(0), flame(1)]);
  sheet(scene, 'flag', [flag(false), flag(true)]);
  sheet(scene, 'cage', [cage(false), cage(true)]);
  sheet(scene, 'lightstar', [lightStar(0), lightStar(1)]);
  sheet(scene, 'emblem', [emblemPX(false), emblemPX(true)]);
  single(scene, 'key', key());
  single(scene, 'flower', flower());
  single(scene, 'bubble', bubble(5));
  single(scene, 'bubblebig', bubble(14));
  single(scene, 'crate', crate());
  single(scene, 'gate', gate());
  single(scene, 'spikydoor', spikyDoor());
  single(scene, 'book', book());
  single(scene, 'sign', sign());
  single(scene, 'signpost', signpost());
  single(scene, 'house', house(false));
  single(scene, 'mayorhouse', house(true));
  single(scene, 'base', baseHQ(false));
  single(scene, 'base2', baseHQ(true));
  single(scene, 'sparkle', sparkle());
  single(scene, 'puff', puff());
  single(scene, 'pedestal', pedestal());
  sheet(scene, 'cloudspr', [cloudSpr(3), cloudSpr(9)]);
  ['fire', 'ice', 'blue', 'vine', 'gold', 'mystery'].forEach((k) => single(scene, 'door_' + k, door(k)));
  const hf = new PX(7, 6).grid(HEART, { R: '#ff3b5c', W: '#ffd0d8' }).outline('#5a0f1f');
  const he = new PX(7, 6).grid(HEART, { R: '#3a3f55', W: '#3a3f55' }).outline('#1a1d2a');
  const hp = new PX(9, 8); hp.stamp(hf, 1, 1); const hq = new PX(9, 8); hq.stamp(he, 1, 1);
  sheet(scene, 'heart', [hp, hq]);
  single(scene, 'px', new PX(2, 2).rect(0, 0, 2, 2, '#ffffff'));

  const a = (key, tex, rate = 6) => scene.anims.create({ key, frames: [{ key: tex, frame: 0 }, { key: tex, frame: 1 }], frameRate: rate, repeat: -1 });
  a('dog_walk', 'dog', 8); a('cat_walk', 'cat', 9); a('pollydog_walk', 'pollydog', 8); a('pollycat_walk', 'pollycat', 9); a('blob_walk', 'blob', 3); a('dragon_fly', 'dragon', 6); a('axolotl_walk', 'axolotl', 5);
  a('spark_walk', 'spark', 12); a('zapfly_fly', 'zapfly', 14); a('ember_walk', 'ember', 5); a('snowy_walk', 'snowy', 7); a('bat_fly', 'bat', 9); a('imp_walk', 'imp', 8);
  a('mischief_idle', 'mischief', 6); a('gem_spin', 'gem', 4); a('fireball_fly', 'fireball', 14); a('orb_fly', 'orb', 12); a('lightstar_glow', 'lightstar', 5);
}
