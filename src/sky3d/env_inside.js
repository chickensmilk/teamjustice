// The indoor places of Above the Clouds, in 3D: the Team Justice hangar, the inside of the Phoenix Jet, and the
// halls of Lord Mayhem's fortress. Each stands in for a painted backdrop of the same name (see envs.js).
import * as THREE from 'three';
import { block } from './tiles3.js';
import { arch, pointed, many } from './scenery.js';
import { HEROES } from '../gfx/heroes.js';
import { ROOMS } from '../sky/story.js';
import { G } from '../state.js';

const cloudsOn = (c, w, h, r, col = 'rgba(255,255,255,0.9)') => { c.fillStyle = col; for (let i = 0; i < 4; i++) { const x = r() * w, y = h * (0.2 + r() * 0.6), s = w * (0.12 + r() * 0.1); for (let j = 0; j < 4; j++) { c.beginPath(); c.ellipse(x + (j - 1.5) * s * 0.55, y - (j % 2) * s * 0.2, s * 0.5, s * 0.3, 0, 0, 7); c.fill(); } } };

// ------------------------------------------------------------------------------------------------ the hangar
function hangar(k, a) {
  const F = a.floor, X0 = a.x0 - 340, X1 = a.x1 + 340, W = X1 - X0, MX = (X0 + X1) / 2, ZW = -250, root = k.grp(), still = k.grp(), r = k.rng(31);
  // the deck carries on to the far wall, and past both ends of the level
  root.add(block('metal', [[X0, X1, -a.h, F, ZW, -58], [X0, a.x0, -a.h, F, -58, 14], [a.x1, X1, -a.h, F, -58, 14]]));
  const wall = '#8ea2c2';
  still.add(k.box(W, 330, 6, wall, { at: [MX, F + 165, ZW - 3], rough: 0.85, shadow: false }));
  still.add(k.box(W, 62, 3, '#6f86ac', { at: [MX, F + 31, ZW + 1.5], rough: 0.7 }));
  still.add(k.box(W, 7, 4.5, '#f7922e', { at: [MX, F + 65.5, ZW + 2], rough: 0.45 }));
  still.add(k.box(W, 5, 5, '#8fa2bf', { at: [MX, F + 2.5, ZW + 2.5] }));
  // three kinds of thing along the wall, again and again: a tall window, a rack of tools, a column
  const pane = k.decal(86, 112, (c, w, h) => {
    c.save(); c.beginPath(); c.moveTo(0, h); c.lineTo(0, w / 2); c.arc(w / 2, w / 2, w / 2, Math.PI, 0); c.lineTo(w, h); c.closePath(); c.clip();
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3f97f2'); g.addColorStop(0.6, '#8fcdff'); g.addColorStop(1, '#d9f1ff'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    cloudsOn(c, w, h, k.rng(5));
    c.fillStyle = 'rgba(255,255,255,0.16)'; c.beginPath(); c.moveTo(8, h); c.lineTo(40, 0); c.lineTo(56, 0); c.lineTo(24, h); c.fill();
    c.restore();
  }, { px: 4, glow: 0.4, rough: 0.2 });
  for (let x = Math.ceil(X0 / 256) * 256 + 128; x < X1; x += 256) {
    const w = k.grp({ at: [x, F + 74, ZW] });
    w.add(k.slab(arch(98, 124), 8, '#f2f6fb', { holes: [arch(86, 114, 14, 6)], at: [0, 0, 2], rough: 0.5 }));
    const p = pane.clone(); p.position.set(0, 6 + 56, 1.2); w.add(p);
    w.add(k.box(3, 112, 3, '#e6edf6', { at: [0, 60, 3] }), k.box(86, 3, 3, '#e6edf6', { at: [0, 44, 3] }), k.box(86, 3, 3, '#e6edf6', { at: [0, 80, 3] }));
    w.add(k.box(112, 6, 12, '#ffffff', { at: [0, -2, 5], r: 2 }));
    still.add(w);
    // between two windows: a board of tools above a red tool chest
    const t = k.grp({ at: [x + 128, F, ZW + 3] });
    t.add(k.box(46, 44, 3, '#5f7599', { at: [0, 106, 0], r: 2 }));
    for (let i = 0; i < 5; i++) t.add(k.box(2.4, 14 + r() * 14, 2, ['#f7922e', '#58b8a8', '#e8eef6', '#e0483a', '#ffd24a'][i], { at: [-16 + i * 8, 108 + (r() - 0.5) * 6, 2.4], r: 1 }));
    t.add(k.box(52, 30, 20, '#d9483c', { at: [0, 15, 10], r: 2, rough: 0.4 }), k.box(54, 3, 21, '#8a2a22', { at: [0, 31, 10], r: 1 }));
    for (let i = 0; i < 3; i++) t.add(k.box(44, 1.4, 1, '#f3d9d4', { at: [0, 7 + i * 8, 20.4] }));
    still.add(t);
    still.add(k.box(9, 330, 9, '#7f95b8', { at: [x - 64, F + 165, ZW + 4.5] }), k.box(9, 330, 9, '#7f95b8', { at: [x + 64, F + 165, ZW + 4.5] }));
  }
  // pipes along the wall, and a roof beam with its zig-zag of struts
  still.add(k.cyl(2.6, 2.6, W, '#f7922e', { at: [MX, F + 176, ZW + 6], rot: [0, 0, Math.PI / 2], rough: 0.35, metal: 0.3, seg: 10 }));
  still.add(k.cyl(1.6, 1.6, W, '#58b8a8', { at: [MX, F + 169, ZW + 5], rot: [0, 0, Math.PI / 2], rough: 0.35, metal: 0.3, seg: 8 }));
  const beams = [];
  for (const z of [-205, -150]) { beams.push([MX, F + 181, z, W, 5, 5]); for (let x = X0; x < X1; x += 48) beams.push([x, F + 190, z, 2.4, 24, 2.4, null, 0]); }
  still.add(many('box', beams, '#6c80a0', { rough: 0.5, metal: 0.4, cast: true }));
  // yellow lines on the deck, and the ring the jet stands in
  still.add(k.box(W, 0.3, 3, '#f2c230', { at: [MX, F + 0.15, -72], shadow: false }), k.box(W, 0.3, 3, '#f2c230', { at: [MX, F + 0.15, -214], shadow: false }));
  const ring = k.torus(118, 1.6, '#f2c230', { at: [648, F + 0.2, -34], rot: [Math.PI / 2, 0, 0], shadow: false }); ring.scale.set(1, 0.4, 0.3); still.add(ring);
  // things standing about at the back: crates, barrels, a ladder
  for (let x = X0 + 60; x < X1; x += 150 + r() * 90) {
    const z = -120 - r() * 95, kind = Math.floor(r() * 3), gq = k.grp({ at: [x, F, z] });
    if (kind === 0) { const col = ['#c98d4e', '#b97f44', '#d19a5c']; gq.add(k.box(26, 22, 24, col[0], { at: [0, 11, 0], r: 1 }), k.box(22, 20, 22, col[1], { at: [25, 10, 3], r: 1 }), k.box(22, 18, 20, col[2], { at: [10, 31, 0], r: 1, rot: [0, 0.3, 0] })); }
    else if (kind === 1) { for (let i = 0; i < 3; i++) gq.add(k.cyl(8, 8, 24, ['#3f7fe0', '#f7922e', '#58b8a8'][i], { at: [i * 18 - 16, 12, (i % 2) * 8], rough: 0.35, metal: 0.4, seg: 14 }), k.torus(8.1, 0.7, '#dfe6f0', { at: [i * 18 - 16, 17, (i % 2) * 8], rot: [Math.PI / 2, 0, 0] })); }
    else { gq.add(k.box(2.4, 70, 2.4, '#ffd24a', { at: [-9, 34, 0], rot: [0.16, 0, 0] }), k.box(2.4, 70, 2.4, '#ffd24a', { at: [9, 34, 0], rot: [0.16, 0, 0] })); for (let i = 0; i < 6; i++) gq.add(k.box(18, 1.8, 1.8, '#ffd24a', { at: [0, 8 + i * 10, 1.3 + i * 1.6] })); gq.position.z = ZW + 14; }
    still.add(gq);
  }
  k.bake(still); root.add(still);
  // the big lamps hanging over the deck (they really light it)
  const bulbs = [];
  for (let x = a.x0 + 100; x < a.x1; x += 205) {
    const l = k.grp({ at: [x, F + 144, -92] });
    l.add(k.cyl(0.7, 0.7, 180, '#3f4c66', { at: [0, 98, 0], seg: 6, shadow: false }), k.cone(15, 9, '#f7922e', { at: [0, 4.5, 0], rough: 0.4, metal: 0.4 }));
    const b = k.ball(4.2, '#fff2c8', { at: [0, -1, 0], glow: 3.2, own: true }); bulbs.push(b); l.add(b);
    l.add(k.lamp('#ffeccc', 0.45, 150, { at: [0, -14, 6] }));
    root.add(l);
  }
  return { root, update(st) { const f = 3.1 + 0.15 * Math.sin(st.t * 31); bulbs.forEach((b) => { b.material.emissiveIntensity = f; }); } };
}

// ------------------------------------------------------------------------------------------------ inside the Phoenix Jet
const OUTSIDE = { hangar: ['#9fb2cc', '#d5e0ee'], sky: ['#3f8ff0', '#bfe4ff'], village: ['#ffc66e', '#ffeac4'], fort: ['#2a174d', '#6a3fa6'], lumina: ['#3f97f2', '#d9f1ff'] };
function jet(k, a) {
  const F = a.floor, H = 112, x0 = 32, x1 = 2128, W = x1 - x0, MX = (x0 + x1) / 2, ZW = -57, root = k.grp(), still = k.grp();
  const cream = '#fbe9cb', orange = '#f7953a';
  still.add(k.box(W, H, 2, cream, { at: [MX, F + H / 2, ZW - 1], rough: 0.85, shadow: false }));
  still.add(k.box(W, 7, 3, '#e3b06c', { at: [MX, F + 3.5, ZW + 1.5] }));
  still.add(k.box(W, 11, 4, orange, { at: [MX, F + H - 5.5, ZW + 2], rough: 0.45 }));
  const ribs = [];
  for (let x = x0; x <= x1; x += 48) ribs.push([x, F + H / 2, ZW + 2, 5, H, 4]);
  still.add(many('box', ribs, '#f2a654', { rough: 0.5, receive: true }));
  // what you see through the round windows depends on where the jet is
  const sky = OUTSIDE[(G.s && G.s.at) || 'hangar'] || OUTSIDE.hangar;
  const glass = k.decal(24, 24, (c, w, h) => {
    c.save(); c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.clip();
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    cloudsOn(c, w, h, k.rng(9), G.s && G.s.at === 'fort' ? 'rgba(40,24,80,0.85)' : 'rgba(255,255,255,0.85)');
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.ellipse(w * 0.34, h * 0.3, w * 0.2, h * 0.1, -0.6, 0, 7); c.fill();
    c.restore();
  }, { px: 8, glow: 0.9, rough: 0.15 });
  for (let x = x0 + 24, i = 0; x < x1; x += 48, i++) {
    if (ROOMS.some(([t]) => Math.abs(t * 16 + 8 - x) < 26)) continue; // (a wall between two rooms stands here)
    if (i % 2 === 0) {
      const p = glass.clone(); p.position.set(x, F + 72, ZW + 0.6); still.add(p);
      still.add(k.torus(12.6, 2.3, '#e09a3a', { at: [x, F + 72, ZW + 1.4], rough: 0.3, metal: 0.7 }));
    } else still.add(k.box(25, 22, 3, '#fff3dc', { at: [x, F + 72, ZW + 1.5], r: 3, rough: 0.6 }), k.box(8, 3, 1.6, orange, { at: [x, F + 72, ZW + 3.4], r: 0.8 }));
  }
  // every room wears its hero's colour: a belt along the wall and a rug on the deck; and has a light in the ceiling
  const lights = [];
  ROOMS.forEach(([t0, , who], i) => {
    const xa = Math.max(x0, t0 * 16 + (i ? 16 : 0)), xb = i + 1 < ROOMS.length ? ROOMS[i + 1][0] * 16 : x1, w = xb - xa, cx = (xa + xb) / 2;
    const col = who ? HEROES[who].main : '#f7953a', dark = who ? HEROES[who].shade : '#d06f1c';
    still.add(k.box(w, 9, 2.4, col, { at: [cx, F + 38.5, ZW + 1.2], rough: 0.5 }), k.box(w, 1.2, 2.8, k.lighten(col, 0.5), { at: [cx, F + 43.6, ZW + 1.4] }));
    still.add(k.box(w - 44, 0.5, 24, k.mix(dark, '#ffffff', 0.12), { at: [cx, F + 0.25, -41], r: 0.2, rough: 1, shadow: false }));
    still.add(k.box(w - 52, 0.56, 16, k.mix(col, '#ffffff', 0.18), { at: [cx, F + 0.28, -41], r: 0.2, rough: 1, shadow: false }));
    const strip = k.box(46, 1.6, 12, '#fff6dc', { at: [cx, F + H - 0.9, -24], glow: 1.5, own: true }); lights.push(strip); root.add(strip);
    root.add(k.lamp('#ffe9c4', 0.5, 150, { at: [cx, F + H - 48, 4] }));
  });
  k.bake(still); root.add(still);
  return { root, update(st) { const f = st.alarm ? 0.4 + 0.3 * Math.sin(st.t * 7) : 1.5; lights.forEach((l) => { l.material.emissiveIntensity = f; }); } };
}

// ------------------------------------------------------------------------------------------------ inside the fortress
function fort(k, a) {
  const F = a.floor, X0 = a.x0, X1 = a.x1 + 340, root = k.grp(), still = k.grp(), flames = [], cloths = [];
  root.add(block('brick', [[X0, X1, -a.h - 40, F + 520, -76, -58]]));
  const pane = k.decal(34, 92, (c, w, h) => {
    c.save(); c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.3); c.lineTo(w / 2, 0); c.lineTo(w, h * 0.3); c.lineTo(w, h); c.closePath(); c.clip();
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d0f3a'); g.addColorStop(0.6, '#5a2f9e'); g.addColorStop(1, '#9a55e6'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    cloudsOn(c, w, h, k.rng(21), 'rgba(30,16,60,0.8)');
    c.strokeStyle = '#f0e0ff'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(w * 0.6, h * 0.18); c.lineTo(w * 0.42, h * 0.42); c.lineTo(w * 0.58, h * 0.46); c.lineTo(w * 0.4, h * 0.74); c.stroke();
    c.restore();
  }, { px: 5, glow: 1.1 });
  for (let x = Math.ceil(X0 / 192) * 192 + 96, i = 0; x < X1; x += 192, i++) {
    // a tall pointed window with thunder outside
    const w = k.grp({ at: [x - 48, F + 44, -58] });
    w.add(k.slab(pointed(46, 106), 6, '#22163e', { holes: [pointed(34, 94, 6)], at: [0, 0, 1.5], rough: 0.8 }));
    const p = pane.clone(); p.position.set(0, 6 + 46, 0.6); w.add(p);
    w.add(k.box(2.2, 86, 2.2, '#22163e', { at: [0, 49, 2.5] }), k.box(34, 2.2, 2.2, '#22163e', { at: [0, 44, 2.5] }));
    still.add(w);
    // a pillar, and Lord Mayhem's banner (a storm bolt) hanging beside it
    still.add(k.box(20, 560, 18, '#3b2a66', { at: [x + 48, F + 260, -47], r: 2, rough: 0.8 }), k.box(28, 12, 24, '#4a3780', { at: [x + 48, F + 6, -45], r: 2 }), k.box(26, 8, 22, '#4a3780', { at: [x + 48, F + 132, -45], r: 2 }));
    const b = k.grp({ at: [x + 2, F + 150, -55] });
    b.add(k.cyl(1.4, 1.4, 34, '#c9a14a', { rot: [0, 0, Math.PI / 2], metal: 0.8, rough: 0.3, seg: 8 }));
    const cloth = k.grp();
    cloth.add(k.slab([[-13, 0], [13, 0], [13, -58], [0, -72], [-13, -58]], 1.2, i % 2 ? '#7a2fd0' : '#4a2a9a', { bevel: 0.3, rough: 0.9 }));
    cloth.add(k.slab([[3, -14], [-6, -36], [0, -36], [-4, -56], [7, -30], [1, -30]], 1.2, '#ffe14d', { at: [0, 0, 0.8], bevel: 0.2, glow: 0.5 }));
    cloth.userData.live = true; b.add(cloth); cloths.push(cloth);
    root.add(b);
    // a torch that burns with purple fire
    const t = k.grp({ at: [x + 96 - 48, F + 62, -52] });
    t.add(k.cyl(2.6, 1.2, 12, '#2a1c48', { at: [0, 0, 3], rot: [0.5, 0, 0], metal: 0.6, rough: 0.4, seg: 8 }));
    const fl = k.ball(4.2, '#c08cff', { at: [0, 9, 6], s: [0.8, 1.3, 0.8], glow: 3.4, own: true }); flames.push(fl); t.add(fl);
    const lamp = k.lamp('#b070ff', 0.85, 100, { at: [0, 12, 12] }); t.add(lamp); fl.userData.lampOf = lamp;
    root.add(t);
  }
  // the long carpet of the throne room
  const tx0 = 127 * 16, tx1 = 172 * 16;
  if (X1 > tx0) still.add(k.box(tx1 - tx0, 0.5, 30, '#6a1f4a', { at: [(tx0 + tx1) / 2, F + 0.25, -30], rough: 1, shadow: false }), k.box(tx1 - tx0, 0.56, 24, '#8a2a5c', { at: [(tx0 + tx1) / 2, F + 0.28, -30], rough: 1, shadow: false }));
  k.bake(still); root.add(still);
  return { root, update(st) {
    flames.forEach((f, i) => { const q = 0.85 + 0.2 * Math.sin(st.t * 13 + i * 2.1) + 0.1 * Math.sin(st.t * 29 + i); f.scale.set(0.8 * q, 1.3 * (2 - q), 0.8 * q); f.material.emissiveIntensity = 3 + q; f.userData.lampOf.userData.lamp.strength = 0.85 * q; });
    cloths.forEach((c, i) => { c.rotation.z = 0.035 * Math.sin(st.t * 1.3 + i * 1.7); c.rotation.x = 0.05 * Math.sin(st.t * 0.9 + i); });
  } };
}

export const ENVS = {
  hangar: { sky: ['#8fa5c2', '#dde7f2', '#b4c3d8'], fog: null, sun: { dir: [-0.3, 0.62, 0.72], color: '#fff6e6', power: 2.0 }, amb: { sky: '#dfe8f6', ground: '#8a93a6', power: 0.8 }, rim: { color: '#cfe0ff', power: 0.5 }, make: hangar },
  jet: { sky: ['#eebf82', '#fcebcd', '#e8c08c'], fog: null, sun: { dir: [-0.2, 0.4, 0.9], color: '#fff0dc', power: 1.7 }, amb: { sky: '#fff2de', ground: '#b98a5a', power: 1.2 }, rim: { color: '#ffe0b0', power: 0.4 }, make: jet },
  fort: { sky: ['#150c26', '#1c1030', '#1c1030'], fog: ['#1a1030', 300, 1600], sun: { dir: [-0.22, 0.45, 0.87], color: '#cdb8ff', power: 1.5 }, amb: { sky: '#8f78d8', ground: '#2a1c48', power: 0.85 }, rim: { color: '#b488ff', power: 0.9 }, make: fort },
};
