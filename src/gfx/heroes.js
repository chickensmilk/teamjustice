// The nine Team Justice heroes. They all share one body shape (based on the original hand-drawn heroes:
// big square head, smiley face, the "T" on the suit, one arm waving) and each gets colours plus a
// "topper" that shows their power at a glance.
import { PX, sheet, shade } from './px.js';

export const FW = 24, FH = 30;
const RAINBOW = ['#ff4d4d', '#ff9a2e', '#ffe14d', '#4fd35a', '#3f8cff', '#a05cff'];

export const HEROES = {
  inferno: { name: 'INFERNO', power: 'fire', powerName: 'FIRE', main: '#ff8a1c', shade: '#d9541a', light: '#ffc04d', dark: '#5a1d0a', emblem: '#ffe14d' },
  water: { name: 'WATER GIRL', power: 'water', powerName: 'WATER', main: '#2f7bff', shade: '#1f4fc4', light: '#7fd4ff', dark: '#0d1f5c', emblem: '#c8f4ff', speckle: '#58c8ff' },
  electro: { name: 'ELECTRO', power: 'bolt', powerName: 'LIGHTNING', main: '#bfe9ff', shade: '#7fb4e6', light: '#ffffff', dark: '#1d2f5c', emblem: '#ffe84a', visor: ['#16306e', '#2b56b0'] },
  plant: { name: 'PLANT WOMAN', power: 'plant', powerName: 'PLANTS', main: '#3fcf4a', shade: '#1f9a37', light: '#9af07a', dark: '#0e4a1c', emblem: '#ff7ab8', visor: ['#145a22', '#1f7a30'] },
  polly: { name: 'POLLY', power: 'animal', powerName: 'ANIMALS', main: '#ff4d4d', shade: '#c22f3f', light: '#ff9a9a', dark: '#4a1020', emblem: '#ffffff', stripes: true },
  gust: { name: 'GUST', power: 'wind', powerName: 'WIND', main: '#8a3fe0', shade: '#5f24a8', light: '#c08cff', dark: '#2a0d52', emblem: '#e8dcff', mask: '#e02a2a' },
  icy: { name: 'ICY', power: 'ice', powerName: 'ICE', main: '#a8e4ff', shade: '#6fb8e6', light: '#ffffff', dark: '#1f4a70', emblem: '#ffffff' },
  shine: { name: 'SHINE', power: 'light', powerName: 'LIGHT', main: '#ffe94d', shade: '#e6b422', light: '#fffbd0', dark: '#6a4a00', emblem: '#ffffff' },
  boulder: { name: 'BOULDER', power: 'earth', powerName: 'EARTH', main: '#a8672a', shade: '#7a4517', light: '#d29a55', dark: '#3a1f08', emblem: '#9aa0a8' },
};
export const HERO_ORDER = ['inferno', 'water', 'electro', 'plant', 'polly', 'gust', 'icy', 'shine', 'boulder'];

// frame index -> pose
const POSES = [
  { bob: 0, armF: 'wave', armB: 'down', legs: 'stand', t: 0 }, // 0 idle
  { bob: 1, armF: 'wave', armB: 'down', legs: 'stand', t: 1 }, // 1 idle (breathing)
  { bob: 0, armF: 'swingF', armB: 'swingB', legs: 'apartA', t: 0 }, // 2 walk
  { bob: 1, armF: 'down', armB: 'down', legs: 'together', t: 1 }, // 3
  { bob: 0, armF: 'swingB', armB: 'swingF', legs: 'apartB', t: 0 }, // 4
  { bob: 1, armF: 'down', armB: 'down', legs: 'together', t: 1 }, // 5
  { bob: 0, armF: 'up', armB: 'up', legs: 'tuck', t: 0 }, // 6 jump
  { bob: 0, armF: 'up', armB: 'back', legs: 'fall', t: 1 }, // 7 fall
  { bob: 0, armF: 'fwd', armB: 'back', legs: 'stand', t: 0 }, // 8 use power
  { bob: 0, armF: 'up', armB: 'up', legs: 'fall', t: 1, hurt: true }, // 9 hurt
];

function topper(p, id, def, b, t, pose) {
  const y = b; // everything on the head moves with the bob
  switch (id) {
    case 'inferno': {
      const hs = t ? [2, 4, 3, 5, 4, 3, 5, 3, 4, 2] : [3, 3, 5, 3, 5, 4, 3, 5, 2, 3];
      hs.forEach((h, i) => { p.rect(7 + i, 6 + y - h, 1, h, '#ff9a1f'); if (h > 2) p.rect(7 + i, 6 + y - h + 2, 1, h - 2, '#ffe14d'); });
      p.rect(9, 5 + y, 6, 1, '#fff3a0');
      if (pose.armF === 'wave') { // a little flame in the waving hand, like the original drawing
        p.rect(18, 8 + y - t, 3, 3 + t, '#ff9a1f'); p.rect(19, 9 + y - t, 1, 2, '#ffe14d'); p.set(19, 7 + y - t, '#ff9a1f');
      }
      break;
    }
    case 'water': {
      p.rect(10, 3 + y, 4, 3, def.main); p.rect(11, 1 + y, 2, 2, def.main); p.set(11, 0 + y + t, def.light);
      p.set(11, 3 + y, def.light); p.set(10, 4 + y, def.light);
      // wave of water hair flowing behind
      p.rect(4, 8 + y, 2, 5, def.light); p.rect(3, 11 + y + t, 2, 4, def.speckle); p.set(2, 15 + y + t, def.light);
      break;
    }
    case 'electro': {
      const c = '#ffe84a';
      p.line(14, 0 + y, 11, 3 + y, c); p.line(11, 3 + y, 14, 3 + y, c); p.line(14, 3 + y, 12, 6 + y, c);
      p.line(15, 0 + y, 12, 3 + y, '#fff9c0');
      if (t) { p.set(8, 3 + y, c); p.set(17, 2 + y, c); }
      break;
    }
    case 'plant': {
      p.ell(8.5, 4 + y, 2.5, 1.6, '#6fe06a'); p.ell(15.5, 4 + y, 2.5, 1.6, '#6fe06a');
      p.set(8, 4 + y, '#1f9a37'); p.set(16, 4 + y, '#1f9a37');
      p.rect(11, 3 + y, 2, 3, '#1f9a37');
      p.rect(11, 1 + y, 2, 2, '#ff7ab8'); p.set(10, 2 + y, '#ff7ab8'); p.set(13, 2 + y, '#ff7ab8'); p.set(11 + t, 1 + y, '#ffe14d');
      break;
    }
    case 'polly': {
      // animal ears and a tail: she can turn into animals
      p.poly([[7, 6 + y], [7, 2 + y], [10, 6 + y]], '#ff9a2e'); p.poly([[14, 6 + y], [17, 2 + y], [17, 6 + y]], '#3f8cff');
      p.set(8, 5 + y, '#ffe14d'); p.set(16, 5 + y, '#ffe14d');
      p.rect(3, 21 + b - t, 3, 2, '#a05cff'); p.rect(2, 19 + b - t, 2, 2, '#3f8cff'); p.set(2, 18 + b - t, '#4fd35a');
      break;
    }
    case 'gust': {
      // swirl of wind over the head and a red scarf blowing back
      p.line(9, 4 + y, 14, 4 + y, def.light); p.line(14, 4 + y, 15, 2 + y, def.light); p.line(15, 2 + y, 12, 1 + y, def.light); p.set(11, 2 + y, def.light);
      p.rect(3, 16 + b + t, 5, 2, def.mask); p.rect(1, 17 + b - t, 3, 2, def.mask);
      break;
    }
    case 'icy': {
      [[8, 3], [11, 4], [14, 3]].forEach(([x, h]) => { p.rect(x, 6 + y - h, 2, h, '#e8faff'); p.set(x, 6 + y - h - 1, '#ffffff'); });
      p.rect(7, 5 + y, 10, 1, '#e8faff');
      if (t) { p.set(5, 4 + y, '#ffffff'); p.set(18, 6 + y, '#ffffff'); }
      break;
    }
    case 'shine': {
      p.rect(8, 2 + y, 8, 1, '#fffbd0'); p.rect(7, 3 + y, 1, 1, '#fffbd0'); p.rect(16, 3 + y, 1, 1, '#fffbd0'); p.rect(8, 4 + y, 8, 1, '#ffe94d');
      const r = t ? [[5, 1], [18, 1], [11, 0]] : [[4, 3], [19, 3], [12, 0]];
      r.forEach(([x, yy]) => p.set(x, yy + y, '#ffffff'));
      break;
    }
    case 'boulder': {
      p.rect(7, 4 + y, 4, 2, '#9aa0a8'); p.rect(12, 3 + y, 5, 3, '#9aa0a8'); p.rect(13, 3 + y, 3, 1, '#c8ccd2');
      p.rect(7, 4 + y, 2, 1, '#c8ccd2'); p.rect(5, 15 + b, 3, 2, '#9aa0a8'); p.rect(16, 15 + b, 3, 2, '#9aa0a8');
      break;
    }
  }
}

function drawHero(id, def, pose) {
  const p = new PX(FW, FH);
  const b = pose.bob, t = pose.t;
  const M = def.main, S = def.shade, L = def.light, D = def.dark;
  const ink = '#141424';

  // back arm
  if (pose.armB === 'down') p.rect(6, 17 + b, 2, 6, S);
  else if (pose.armB === 'up') p.rect(5, 10 + b, 2, 8, S);
  else if (pose.armB === 'back') p.rect(4, 18 + b, 4, 2, S);
  else if (pose.armB === 'swingF') p.rect(7, 17 + b, 2, 5, S);
  else if (pose.armB === 'swingB') p.rect(5, 17 + b, 2, 5, S);

  // legs
  const legTop = 24 + b;
  const leg = (x, h, col, fx = 0) => { p.rect(x, legTop, 3, h, col); p.rect(x + fx, legTop + h, 4, 2, D); };
  if (pose.legs === 'stand') { leg(8, 4 - b, S); leg(13, 4 - b, M); }
  else if (pose.legs === 'together') { leg(9, 4 - b, S); leg(12, 4 - b, M); }
  else if (pose.legs === 'apartA') { leg(6, 4, S, -1); leg(14, 4, M, 1); }
  else if (pose.legs === 'apartB') { leg(14, 4, S, 1); leg(6, 4, M, -1); }
  else if (pose.legs === 'tuck') { leg(7, 2, S); leg(14, 2, M); }
  else if (pose.legs === 'fall') { leg(7, 4, S, -1); leg(14, 3, M, 1); }

  // body
  p.rect(8, 16 + b, 8, 8, M);
  p.rect(15, 16 + b, 1, 8, S);
  p.rect(8, 16 + b, 1, 5, L);
  if (def.stripes) for (let i = 0; i < 6; i++) p.rect(8, 16 + b + i, 8, 1, RAINBOW[i]);
  // the "T": belt and centre seam
  p.rect(8, 22 + b, 8, 1, D); p.rect(11, 22 + b, 2, 2, D);
  // chest emblem
  p.rect(10, 18 + b, 4, 2, def.emblem); p.set(11, 20 + b, def.emblem); p.set(12, 20 + b, def.emblem);

  // head
  p.rect(6, 6 + b, 12, 10, M);
  [[6, 6], [17, 6], [6, 15], [17, 15]].forEach(([x, y]) => p.set(x, y + b, null));
  p.rect(8, 7 + b, 4, 1, L); p.rect(7, 8 + b, 1, 3, L);
  p.rect(7, 15 + b, 10, 1, S); p.rect(17, 7 + b, 1, 8, S);
  if (def.speckle) [[9, 8], [13, 7], [15, 9], [8, 12], [16, 13], [12, 9]].forEach(([x, y]) => p.set(x, y + b, def.speckle));
  if (def.stripes) { p.rect(6, 7 + b, 12, 1, RAINBOW[1]); p.rect(7, 6 + b, 10, 1, RAINBOW[2]); }

  // face (looking right)
  if (def.visor) {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 11; x++) p.set(7 + x, 8 + b + y, def.visor[(x + y) % 2]);
    p.set(15, 9 + b, '#ffffff'); p.set(16, 9 + b, '#ffffff');
  } else if (def.mask) {
    p.rect(6, 9 + b, 12, 3, def.mask);
    p.rect(11, 10 + b, 2, 1, '#ffffff'); p.rect(15, 10 + b, 2, 1, '#ffffff');
  } else if (pose.hurt) {
    p.set(10, 9 + b, ink); p.set(12, 11 + b, ink); p.set(12, 9 + b, ink); p.set(10, 11 + b, ink); p.set(11, 10 + b, ink);
    p.set(14, 9 + b, ink); p.set(16, 11 + b, ink); p.set(16, 9 + b, ink); p.set(14, 11 + b, ink); p.set(15, 10 + b, ink);
  } else {
    p.rect(11, 9 + b, 1, 3, ink); p.rect(15, 9 + b, 1, 3, ink);
    p.set(11, 9 + b, '#ffffff'); p.set(15, 9 + b, '#ffffff');
  }
  if (pose.hurt) p.rect(11, 13 + b, 5, 1, ink);
  else { p.set(11, 13 + b, ink); p.rect(12, 14 + b, 3, 1, ink); p.set(15, 13 + b, ink); }

  // front arm
  if (pose.armF === 'wave') { p.rect(16, 17 + b, 2, 2, M); p.rect(18, 13 + b - t, 2, 6 + t, M); p.rect(18, 12 + b - t, 2, 2, L); }
  else if (pose.armF === 'down') { p.rect(16, 17 + b, 2, 6, M); p.rect(16, 22 + b, 2, 1, L); }
  else if (pose.armF === 'up') { p.rect(17, 10 + b, 2, 8, M); p.rect(17, 9 + b, 2, 2, L); }
  else if (pose.armF === 'fwd') { p.rect(16, 18 + b, 5, 2, M); p.rect(20, 17 + b, 2, 4, L); }
  else if (pose.armF === 'swingF') { p.rect(16, 17 + b, 3, 2, M); p.rect(18, 18 + b, 2, 4, M); p.rect(18, 21 + b, 2, 1, L); }
  else if (pose.armF === 'swingB') { p.rect(15, 17 + b, 2, 5, M); p.rect(15, 21 + b, 2, 1, L); }

  topper(p, id, def, b, t, pose);
  p.outline(D);
  return p;
}

export function makeHeroTextures(scene) {
  for (const id of HERO_ORDER) {
    const def = HEROES[id];
    sheet(scene, 'hero_' + id, POSES.map((pose) => drawHero(id, def, pose)));
    const key = 'hero_' + id;
    const f = (...n) => n.map((i) => ({ key, frame: i }));
    scene.anims.create({ key: id + '_idle', frames: f(0, 1), frameRate: 3, repeat: -1 });
    scene.anims.create({ key: id + '_walk', frames: f(2, 3, 4, 5), frameRate: 10, repeat: -1 });
    scene.anims.create({ key: id + '_jump', frames: f(6), frameRate: 1 });
    scene.anims.create({ key: id + '_fall', frames: f(7), frameRate: 1 });
    scene.anims.create({ key: id + '_cast', frames: f(8), frameRate: 1 });
    scene.anims.create({ key: id + '_hurt', frames: f(9), frameRate: 1 });
  }
}
export { shade };
