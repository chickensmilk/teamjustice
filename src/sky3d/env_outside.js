// The outdoor places of Above the Clouds, in 3D: the golden cloud village of Cloudhaven, the storm clouds outside
// Lord Mayhem's fortress, and Planet Lumina down below. Each stands in for a painted backdrop of the same name.
import * as THREE from 'three';
import { block } from './tiles3.js';
import { many, cloudRow, cloudLump, plain, skyLight } from './scenery.js';

const eyeOf = (a) => -(a.h - 108) + 44; // how high the camera's eye usually is in this level

// ------------------------------------------------------------------------------------------------ Cloudhaven
function clouds(k, a) {
  const F = a.floor, eye = eyeOf(a), X0 = a.x0, X1 = a.x1, root = k.grp(), r = k.rng(a.seed + 3), near = [], far = [], drift = [];
  const top = (x) => (a.top ? a.top(x) : F);
  root.add(plain('#ffcf9a', F - 210, X0 - 9000, X1 + 9000, -9000, 300));
  // the cloud the village stands on carries on behind it, in soft rolls
  cloudRow(near, r, { x0: X0 - 20, x1: X1 + 20, y: (x) => { const t = top(x); return t === null ? null : t - 15; }, z: -64, R: 19, squash: 0.8, deep: 0.5 });
  cloudRow(near, r, { x0: X0 - 30, x1: X1 + 30, y: (x) => { const t = top(x); return t === null ? null : t - 34; }, z: -98, R: 30, squash: 0.75 });
  cloudRow(near, r, { x0: X0 - 60, x1: X1 + 60, y: (x) => { const t = top(x); return t === null ? F - 120 : t - 78; }, z: -150, R: 52, squash: 0.7 });
  root.add(many('ball', near, '#fff8ee', { receive: true }));
  // banks of cloud further and further away, down to the sea of cloud
  const tones = ['#ffeccc', '#ffe2b4', '#ffd8a0', '#ffce90', '#ffc484'];
  [[330, 150, 86], [620, 185, 130], [1050, 205, 190], [1700, 215, 280], [2700, 225, 420]].forEach(([D, down, R], i) => {
    const sp = 192 * (403 + D) / 403 + R * 2;
    cloudRow(far, r, { x0: X0 + 192 - sp, x1: X1 - 192 + sp, y: F - down, z: -D, R, squash: 0.55, color: tones[i] });
  });
  // little islands of cloud with houses and towers on them, floating in the distance
  const homes = [], roofs = [];
  for (let i = 0; i < 9; i++) {
    const D = 380 + r() * 1100, s = (403 + D) / 403, x = X0 + (i + 0.3 + r() * 0.5) * (X1 - X0) / 9, y = eye - (20 + r() * 70) * s * 0.5, w = 90 + r() * 110;
    cloudLump(far, r, x, y, -D, w, '#fff6e4');
    const n = 1 + Math.floor(r() * 3);
    for (let j = 0; j < n; j++) {
      const hx = x + (j - (n - 1) / 2) * w * 0.24, tall = r() < 0.4, hw = w * (tall ? 0.07 : 0.11), hh = w * (tall ? 0.3 : 0.13), by = y + w * 0.1;
      homes.push([hx, by + hh / 2, -D, hw, hh, hw, tall ? '#fff0c8' : '#fff6e0']);
      roofs.push([hx, by + hh + hw * 0.5, -D, hw * 0.85, hw, hw * 0.85, tall ? '#f2b02e' : '#e8a02a', Math.PI / 4]);
    }
  }
  root.add(many('lowball', far, '#ffe9c4', {}), many('box', homes, '#fff6e0', {}), many('pyramid', roofs, '#f2b02e', { rough: 0.4, metal: 0.5 }));
  // small clouds sailing by, high and low
  const sail = k.grp();
  for (let i = 0; i < 16; i++) { const list = [], D = 260 + r() * 1500, s = (403 + D) / 403; cloudLump(list, r, 0, 0, 0, (50 + r() * 60) * Math.sqrt(s), '#fffaf0'); const m = many('lowball', list, '#fffaf0', {}); m.position.set(X0 + r() * (X1 - X0), eye + (60 - r() * 150) * s * 0.8, -D); m.userData.v = (2 + r() * 4) * s; sail.add(m); drift.push(m); }
  root.add(sail);
  // the sun, low and golden
  const sun = skyLight(k, 200, '#fff3cf', '#ffd98a', 2.6); root.add(sun.root);
  return { root, update(st, dt) {
    sun.root.position.set(st.camX + 1500, st.camY + 44 + 150, -5200);
    for (const m of drift) { m.position.x += m.userData.v * dt; if (m.position.x > X1 + 1600) m.position.x = X0 - 1600; }
  } };
}

// ------------------------------------------------------------------------------------------------ the storm clouds, outside the fortress
function storm(k, a) {
  const F = a.floor, eye = eyeOf(a), X0 = a.x0, X1 = a.x1, root = k.grp(), r = k.rng(a.seed + 11), near = [], far = [];
  const top = (x) => (a.top ? a.top(x) : F);
  root.add(plain('#241640', F - 210, X0 - 9000, X1 + 9000, -9000, 300));
  cloudRow(near, r, { x0: X0 - 20, x1: X1, y: (x) => { const t = top(x); return t === null ? null : t - 15; }, z: -64, R: 19, squash: 0.8, deep: 0.5 });
  cloudRow(near, r, { x0: X0 - 30, x1: X1, y: (x) => { const t = top(x); return t === null ? null : t - 34; }, z: -98, R: 30, squash: 0.75 });
  cloudRow(near, r, { x0: X0 - 60, x1: X1, y: (x) => { const t = top(x); return t === null ? F - 120 : t - 78; }, z: -150, R: 52, squash: 0.7 });
  root.add(many('ball', near, '#62528a', { receive: true }));
  const tones = ['#55457e', '#4d3d76', '#45366c', '#3d2f62', '#352858'];
  [[330, 150, 86], [620, 185, 130], [1050, 205, 190], [1700, 215, 280], [2700, 225, 420]].forEach(([D, down, R], i) => {
    const sp = 192 * (403 + D) / 403 + R * 2;
    cloudRow(far, r, { x0: X0 + 192 - sp, x1: X1 + 400 + sp, y: F - down, z: -D, R, squash: 0.55, color: tones[i] });
  });
  // heavy thunderheads hanging overhead
  [[260, 62], [640, 105], [1300, 190], [2400, 330]].forEach(([D, R], i) => {
    const s = (403 + D) / 403, sp = 192 * s + R * 2;
    cloudRow(far, r, { x0: X0 + 192 - sp, x1: X1 + 400 + sp, y: eye + 64 * s + R * 0.25, z: -D, R, squash: 0.6, color: ['#2f2050', '#33245a', '#3a2a66', '#443374'][i] });
  });
  root.add(many('lowball', far, '#3d2f62', {}));
  // the fortress: its side wall runs away into the storm, with crooked towers behind it
  const fx = X1 + 16, still = k.grp(), win = [];
  still.add(k.box(900, 520, 640, '#2c1d52', { at: [fx + 450, F - 140, -58 - 320], rough: 0.9, shadow: false }));
  for (let z = -80; z > -690; z -= 44) still.add(k.box(26, 16, 22, '#34235f', { at: [fx + 13, F + 128, z], rough: 0.9, shadow: false }));
  for (const [z, rad, h, lean] of [[-210, 44, 250, 0.03], [-420, 56, 310, -0.04], [-640, 70, 380, 0.025]]) {
    const t = k.grp({ at: [fx + 70 + rad, F - 130, z], rot: [0, 0, lean] });
    t.add(k.cyl(rad, rad * 1.08, h, '#33235e', { at: [0, h / 2, 0], rough: 0.9, seg: 16, shadow: false }), k.cyl(rad * 1.16, rad * 1.16, 12, '#3f2d70', { at: [0, h - 2, 0], seg: 16, shadow: false }));
    t.add(k.cone(rad * 1.22, rad * 1.9, '#5a3aa6', { at: [0, h + 4 + rad * 0.95, 0], rough: 0.6, seg: 16, shadow: false }));
    t.add(k.cyl(0.9, 0.9, rad * 0.9, '#c9a14a', { at: [0, h + rad * 2.2, 0], seg: 6, shadow: false }));
    for (let i = 0; i < 3; i++) win.push([-rad * 0.99, h - 34 - i * 46, (i % 2 ? 1 : -1) * rad * 0.16, 2.5, 12, 7]);
    const ws = many('box', win.splice(0), '#d9a8ff', { glow: 2.2 }); t.add(ws);
    still.add(t);
  }
  k.bake(still); root.add(still);
  // lightning: now and then a bolt far away, and everything flashes
  const bolts = [];
  for (let i = 0; i < 4; i++) {
    const pts = [[0, 0]]; let x = 0;
    for (let y = -40; y >= -340; y -= 40) { x += (r() - 0.5) * 70; pts.push([x, y]); }
    const left = pts.map(([px, py]) => [px - 6, py]), right = pts.map(([px, py]) => [px + 6 - Math.abs(py) * 0.015, py]).reverse();
    const b = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([...left, ...right].map(([px, py]) => new THREE.Vector2(px, py)))), new THREE.MeshBasicMaterial({ color: new THREE.Color('#f0e0ff').multiplyScalar(1.1), fog: false, side: THREE.DoubleSide }));
    b.visible = false; b.userData.off = [(i - 1.5) * 700 + r() * 300, 330 + r() * 120, -1500 - r() * 900]; root.add(b); bolts.push(b);
  }
  const flash = k.lamp('#cdb0ff', 0, 700); root.add(flash);
  let next = 2.5, lit = 0, cur = null;
  return { root, update(st, dt) {
    next -= dt; lit -= dt;
    if (next <= 0) { next = 3 + r() * 6; lit = 0.22; cur = bolts[Math.floor(r() * bolts.length)]; cur.position.set(st.camX + cur.userData.off[0], st.camY + cur.userData.off[1], cur.userData.off[2]); cur.scale.setScalar(1.6); }
    bolts.forEach((b) => { b.visible = b === cur && lit > 0 && (lit > 0.14 || lit < 0.08); });
    flash.position.set(st.camX - 60, st.camY + 150, 160); flash.userData.lamp.strength = lit > 0 ? 0.55 * (lit / 0.22) : 0;
  } };
}

// ------------------------------------------------------------------------------------------------ Planet Lumina
function lumina(k, a) {
  const F = a.floor, eye = eyeOf(a), X0 = a.x0 - 420, X1 = a.x1 + 420, root = k.grp(), r = k.rng(a.seed + 5), drift = [];
  // the meadow carries on behind the level and past both ends, then rolls away in hills
  root.add(block('meadow', [[X0, X1, -a.h, F, -440, -58], [X0, a.x0, -a.h, F, -58, 14], [a.x1, X1, -a.h, F, -58, 14]]));
  root.add(plain('#5cc94c', F - 1.5, X0 - 9000, X1 + 9000, -9000, -430));
  const hills = [];
  [[470, 150, '#5fca50'], [760, 230, '#66cf5c'], [1150, 330, '#72d572'], [1750, 470, '#84dc8c'], [2700, 700, '#9fe0b4']].forEach(([D, R, col]) => {
    const sp = 192 * (403 + D) / 403 + R * 2;
    for (let x = a.x0 + 192 - sp; x < a.x1 - 192 + sp; x += R * (0.9 + r() * 0.9)) { const q = R * (0.7 + r() * 0.6); hills.push([x, F - q * 0.1, -D - r() * R * 0.5, q, q * (0.3 + r() * 0.16), q * 0.7, col]); }
  });
  root.add(many('ball', hills, '#63cc62', { receive: true }));
  // trees, flowers and a little village
  const trunks = [], crowns = [], flowers = [], walls = [], roofs = [], greens = ['#3fae4f', '#4bbb58', '#34a046', '#45b455'];
  for (let i = 0; i < 46; i++) {
    const z = -85 - r() * r() * 330, x = X0 + r() * (X1 - X0), s = 0.8 + r() * 0.9;
    trunks.push([x, F + 8 * s, z, 2.2 * s, 16 * s, 2.2 * s]);
    crowns.push([x, F + 26 * s, z, 12 * s, 14 * s, 12 * s, greens[i % 4]]); crowns.push([x + 5 * s, F + 20 * s, z + 3, 8 * s, 8 * s, 8 * s, greens[(i + 1) % 4]]);
  }
  for (let i = 0; i < 260; i++) flowers.push([X0 + r() * (X1 - X0), F + 1.2, -62 - r() * r() * 300, 1.5, 1.1, 1.5, ['#ffffff', '#ffe14d', '#ff9fc8', '#ffffff', '#ffb04f'][i % 5]]);
  const vx = a.x0 + (a.x1 - a.x0) * 0.62;
  [[0, '#e8573f', 1], [70, '#f0863a', 1.25], [150, '#e8573f', 0.95], [215, '#4f8fe0', 0.9], [-80, '#f0c23a', 1.05]].forEach(([dx, col, s], i) => {
    const z = -560 - (i % 2) * 60;
    walls.push([vx + dx, F + 24 + 14 * s, z, 44 * s, 30 * s, 36 * s, '#fff4e0']); roofs.push([vx + dx, F + 24 + 29 * s + 11 * s, z, 36 * s, 22 * s, 30 * s, col, Math.PI / 4]);
  });
  root.add(many('cyl', trunks, '#8a5a34', { cast: true }), many('ball', crowns, '#3fae4f', { cast: true, receive: true }), many('lowball', flowers, '#ffffff', { rough: 0.6 }), many('box', walls, '#fff4e0', {}), many('pyramid', roofs, '#e8573f', { rough: 0.7 }));
  // white clouds sailing over, and the sun
  const sail = k.grp();
  for (let i = 0; i < 14; i++) { const list = [], D = 500 + r() * 2200, s = (403 + D) / 403; cloudLump(list, r, 0, 0, 0, (38 + r() * 40) * Math.sqrt(s), '#ffffff'); const m = many('lowball', list, '#ffffff', { fog: false }); m.position.set(X0 + r() * (X1 - X0), eye + (12 + r() * 44) * s, -D); m.userData.v = (2 + r() * 4) * s; sail.add(m); drift.push(m); }
  root.add(sail);
  const sun = skyLight(k, 170, '#fff6c8', '#fff2a0', 2.6); root.add(sun.root);
  return { root, update(st, dt) {
    sun.root.position.set(st.camX - 1650, st.camY + 44 + 420, -5200);
    for (const m of drift) { m.position.x += m.userData.v * dt; if (m.position.x > X1 + 2600) m.position.x = X0 - 2600; }
  } };
}

// ------------------------------------------------------------------------------------------------ the title screen
// The golden sky of Cloudhaven, and a long soft cloud for the team to stand on.
function title(k, a) {
  const made = clouds(k, { ...a, x0: -420, x1: 804, top: () => null }), r = k.rng(9), list = [];
  for (let x = -60; x < 444; x += 9 + r() * 7) { const R = 13 + r() * 9, z = -34 + r() * 44; list.push([x, a.floor - R * 0.8 + 1.5 + r() * 1.5, z, R, R * 0.8, R]); }
  for (let x = -80; x < 464; x += 20 + r() * 14) { const R = 24 + r() * 12; list.push([x, a.floor - 30 - r() * 14, 8 + r() * 14, R, R * 0.7, R]); list.push([x + 9, a.floor - 30 - r() * 16, -60 - r() * 30, R * 1.3, R * 0.8, R * 1.3]); }
  made.root.add(many('ball', list, '#fff8ee', { receive: true }));
  return made;
}

export const ENVS = {
  clouds: { sky: ['#ff9a38', '#ffd98e', '#ffe6b4'], skyAt: 0.3, fog: ['#ffd98e', 320, 3600], sun: { dir: [0.5, 0.66, 0.56], color: '#ffecc8', power: 2.7 }, amb: { sky: '#fff6e6', ground: '#ffc08c', power: 1.0 }, rim: { color: '#fff2c8', power: 0.9 }, make: clouds },
  title: { sky: ['#ff9a38', '#ffd98e', '#ffe6b4'], skyAt: 0.3, fog: ['#ffd98e', 320, 3600], sun: { dir: [0.35, 0.7, 0.62], color: '#ffecc8', power: 2.7 }, amb: { sky: '#fff6e6', ground: '#ffc08c', power: 1.0 }, rim: { color: '#fff2c8', power: 0.9 }, make: title },
  storm: { sky: ['#130a25', '#3f2470', '#2c1850'], skyAt: 0.3, fog: ['#3f2470', 260, 2900], sun: { dir: [-0.4, 0.7, 0.6], color: '#b9a0ff', power: 1.6 }, amb: { sky: '#7a62c0', ground: '#2a1a48', power: 0.95 }, rim: { color: '#c08cff', power: 1.4 }, make: storm },
  lumina: { sky: ['#2f8ff0', '#c4e6ff', '#dff3ff'], skyAt: 0.3, fog: ['#c4e6ff', 500, 4600], sun: { dir: [-0.45, 0.75, 0.5], color: '#fff6d8', power: 2.9 }, amb: { sky: '#d8eeff', ground: '#7fbf70', power: 1.05 }, rim: { color: '#ffffff', power: 0.9 }, make: lumina },
};
