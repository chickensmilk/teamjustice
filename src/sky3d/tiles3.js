// The ground of a level, built solid from its tiles. Tiles of one kind that touch are joined into big blocks;
// each kind has a "skin": how far it reaches towards the camera and away from it, a painted surface, and extras
// (puffs on clouds, grass on the meadow, spikes, glowing zap strips).
import * as THREE from 'three';
import { k, rng } from './kit.js';

const TS = 16, REP = 32; // a painted surface repeats every two tiles
const SKIN_OF = { 1: 'cloud', 2: 'cloud', 13: 'storm', 14: 'storm', 22: 'metal', 23: 'metal', 24: 'brick', 25: 'brick', 28: 'meadow', 29: 'meadow', 3: 'gold', 20: 'marble', 16: 'cloudplat', 17: 'plank', 27: 'grate', 9: 'zap', 15: 'spike' };

// ---------------------------------------------------------------- painted surfaces (made once)
const TEX = {};
function paint(name, draw, bumpDraw) {
  if (TEX[name]) return TEX[name];
  const make = (fn) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    fn(cv.getContext('2d'), 128, rng(name.length * 77 + 5));
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
  };
  const map = make(draw); map.colorSpace = THREE.SRGBColorSpace;
  return (TEX[name] = { map, bump: bumpDraw ? make(bumpDraw) : null });
}
const speckle = (c, S, r, n, cols, size = 2) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[Math.floor(r() * cols.length)]; c.fillRect(r() * S, r() * S, size * (0.5 + r()), size * (0.5 + r())); } };
function bricks(c, S, r, base, mortar, tones, bw = 64, bh = 32) {
  c.fillStyle = mortar; c.fillRect(0, 0, S, S);
  for (let y = 0, row = 0; y < S; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < S; x += bw) {
    c.fillStyle = tones ? tones[Math.floor(r() * tones.length)] : base;
    c.beginPath(); c.roundRect(x + 2, y + 2, bw - 4, bh - 4, 4); c.fill();
    if (tones) { c.fillStyle = 'rgba(255,255,255,0.10)'; c.fillRect(x + 4, y + 3, bw - 8, 3); c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(x + 4, y + bh - 7, bw - 8, 3); }
  }
}
const SURF = {
  metalSide: () => paint('metalSide', (c, S, r) => {
    c.fillStyle = '#7986a6'; c.fillRect(0, 0, S, S); speckle(c, S, r, 260, ['#8492b3', '#6f7c9c', '#74819f'], 3);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const x = i * 64, y = j * 64;
      c.strokeStyle = '#4a5574'; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, 61, 61);
      c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 4, y + 59); c.lineTo(x + 4, y + 4); c.lineTo(x + 59, y + 4); c.stroke();
      for (const [a, b] of [[9, 9], [55, 9], [9, 55], [55, 55]]) { c.fillStyle = '#515c7c'; c.beginPath(); c.arc(x + a, y + b, 2.6, 0, 7); c.fill(); c.fillStyle = '#b4c0dc'; c.beginPath(); c.arc(x + a - 0.7, y + b - 0.7, 1.1, 0, 7); c.fill(); }
    }
  }, (c, S) => { c.fillStyle = '#808080'; c.fillRect(0, 0, S, S); c.strokeStyle = '#202020'; c.lineWidth = 4; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) c.strokeRect(i * 64 + 1, j * 64 + 1, 62, 62); }),
  metalTop: () => paint('metalTop', (c, S, r) => {
    c.fillStyle = '#9aa7c6'; c.fillRect(0, 0, S, S); speckle(c, S, r, 200, ['#a6b3d0', '#8f9cbb'], 3);
    c.strokeStyle = 'rgba(60,70,100,0.5)'; c.lineWidth = 2; for (let x = 0; x <= S; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, S); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,0.22)'; for (let y = 8; y < S; y += 16) for (let x = 8 + ((y / 16) % 2) * 8; x < S; x += 16) { c.beginPath(); c.ellipse(x, y, 4.5, 1.6, ((y / 16) % 2 ? 1 : -1) * 0.7, 0, 7); c.fill(); }
  }),
  brickSide: () => paint('brickSide', (c, S, r) => bricks(c, S, r, null, '#17102c', ['#43306e', '#3a2a62', '#4b3879', '#35265a']), (c, S, r) => bricks(c, S, r, '#b0b0b0', '#202020', null)),
  brickTop: () => paint('brickTop', (c, S, r) => bricks(c, S, r, null, '#1c1436', ['#55428a', '#4b3a7c', '#5d4a94'], 64, 64)),
  meadowTop: () => paint('meadowTop', (c, S, r) => {
    c.fillStyle = '#5ccc48'; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 520; i++) { c.strokeStyle = ['#48b83a', '#74de5a', '#3fa634', '#8ae86c'][Math.floor(r() * 4)]; c.lineWidth = 1.4; const x = r() * S, y = r() * S; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 4); c.stroke(); }
    for (let i = 0; i < 5; i++) { c.fillStyle = ['#ffffff', '#ffe14d', '#ff9ac8'][i % 3]; c.beginPath(); c.arc(r() * S, r() * S, 2, 0, 7); c.fill(); }
  }),
  meadowSide: () => paint('meadowSide', (c, S, r) => {
    c.fillStyle = '#8f5f38'; c.fillRect(0, 0, S, S); speckle(c, S, r, 300, ['#9b6a40', '#83552f', '#a27448'], 4);
    for (let i = 0; i < 14; i++) { c.fillStyle = ['#6f4a2a', '#b08a60'][i % 2]; c.beginPath(); c.ellipse(r() * S, r() * S, 3 + r() * 4, 2 + r() * 2.5, r() * 3, 0, 7); c.fill(); }
  }),
  gold: () => paint('gold', (c, S, r) => bricks(c, S, r, null, '#a8741a', ['#ffd24a', '#f6c23a', '#ffdc66'], 64, 64)),
  marble: () => paint('marble', (c, S, r) => {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#fff4dc' : '#f4e2bd'; c.fillRect(i * 64, j * 64, 64, 64); }
    c.strokeStyle = '#d9a83a'; c.lineWidth = 3; for (let p = 0; p <= S; p += 64) { c.beginPath(); c.moveTo(p, 0); c.lineTo(p, S); c.moveTo(0, p); c.lineTo(S, p); c.stroke(); }
    c.strokeStyle = 'rgba(200,170,120,0.35)'; c.lineWidth = 1; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(r() * S, r() * S); c.bezierCurveTo(r() * S, r() * S, r() * S, r() * S, r() * S, r() * S); c.stroke(); }
  }),
  plank: () => paint('plank', (c, S, r) => {
    for (let x = 0; x < S; x += 32) { c.fillStyle = ['#c98d4e', '#b97f44', '#d19a5c', '#c08648'][(x / 32) % 4]; c.fillRect(x, 0, 32, S); c.fillStyle = 'rgba(70,40,10,0.55)'; c.fillRect(x, 0, 2, S); }
    c.strokeStyle = 'rgba(90,50,15,0.3)'; c.lineWidth = 1; for (let i = 0; i < 26; i++) { const x = r() * S, y = r() * S; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 3, y + 18 + r() * 20); c.stroke(); }
  }),
  grate: () => paint('grate', (c, S) => {
    c.fillStyle = '#56627f'; c.fillRect(0, 0, S, S);
    c.fillStyle = '#232a3d'; for (let y = 6; y < S; y += 16) for (let x = 6; x < S; x += 16) { c.beginPath(); c.roundRect(x, y, 10, 5, 2); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,0.2)'; for (let y = 0; y < S; y += 16) c.fillRect(0, y, S, 1.5);
  }),
};

// what each kind of ground is like. zf, zb: how far it reaches to the front and to the back. thin: a platform.
const SKINS = {
  cloud: { zf: 10, zb: -58, top: '#fffaf0', side: '#f6e6d8', rough: 1, puff: '#fff8ee' },
  storm: { zf: 10, zb: -58, top: '#6a5a92', side: '#4d3f74', rough: 1, puff: '#62528a' },
  metal: { zf: 14, zb: -58, top: 'metalTop', side: 'metalSide', rough: 0.42, metal: 0.55, bump: 0.6 },
  brick: { zf: 14, zb: -58, top: 'brickTop', side: 'brickSide', rough: 0.85, bump: 1.4 },
  meadow: { zf: 14, zb: -58, top: 'meadowTop', side: 'meadowSide', rough: 0.95, tufts: true },
  gold: { zf: 10, zb: -22, top: 'gold', side: 'gold', rough: 0.28, metal: 0.85 },
  marble: { zf: 14, zb: -58, top: 'marble', side: 'marble', rough: 0.3 },
  cloudplat: { zf: 9, zb: -16, thin: 7, top: '#fffaf0', side: '#f6e6d8', rough: 1, puff: '#fff8ee', small: true },
  plank: { zf: 9, zb: -16, thin: 4, top: 'plank', side: 'plank', rough: 0.8 },
  grate: { zf: 9, zb: -16, thin: 3, top: 'grate', side: 'grate', rough: 0.45, metal: 0.6 },
  zap: { zf: 14, zb: -58, top: '#58dcff', side: '#2a3a66', rough: 0.4, glow: 0.9 },
  spike: { zf: 14, zb: -58, low: 8, top: '#59627c', side: '#3f4660', rough: 0.5, metal: 0.5, spikes: true },
};
const material = (v, o, bump) => {
  if (SURF[v]) { const t = SURF[v](); const m = new THREE.MeshStandardMaterial({ map: t.map, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0 }); if (t.bump && bump) { m.bumpMap = t.bump; m.bumpScale = bump; } return m; }
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(v), roughness: o.rough ?? 0.7, metalness: o.metal ?? 0 });
  return m;
};

// one side of a box, as two triangles with the paint laid on by where they are in the world
function quad(A, p, n, uv) {
  const [a, b, c, d] = p;
  for (const v of [a, b, c, a, c, d]) { A.pos.push(v[0], v[1], v[2]); A.nor.push(n[0], n[1], n[2]); A.uv.push(uv(v)[0], uv(v)[1]); }
}
function pushBox(top, side, x0, x1, y0, y1, z0, z1) { // y0 is the bottom, y1 the top
  const U = REP;
  quad(top, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], (v) => [v[0] / U, -v[2] / U]);
  quad(side, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], (v) => [v[0] / U, v[1] / U]);
  quad(side, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], (v) => [v[2] / U, v[1] / U]);
  quad(side, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], (v) => [-v[2] / U, v[1] / U]);
  quad(side, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], (v) => [v[0] / U, v[2] / U]);
}
const toGeo = (A) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(A.uv, 2)); return g; };

/** Plain blocks of the same ground as the tiles, for the floor that carries on behind and beside a level: boxes = [[x0, x1, yBottom, yTop, zBack, zFront], ...]. */
export function block(name, boxes, o = {}) {
  const S = SKINS[name], top = { pos: [], nor: [], uv: [] }, side = { pos: [], nor: [], uv: [] }, g = new THREE.Group();
  for (const b of boxes) pushBox(top, side, b[0], b[1], b[2], b[3], b[4], b[5]);
  for (const [A, v] of [[top, S.top], [side, S.side]]) { const me = new THREE.Mesh(toGeo(A), material(v, S, S.bump)); me.castShadow = !!o.cast; me.receiveShadow = true; g.add(me); }
  return g;
}

export function buildTiles(layer, o = {}) {
  const L = layer.layer, W = L.width, H = L.height, root = new THREE.Group(), made = [], lamps = [], glowing = [];
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : SKIN_OF[L.data[y][x].index] || (L.data[y][x].index > 0 ? 'metal' : null));
  const names = new Set();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = at(x, y); if (s) names.add(s); }

  for (const name of names) {
    const S = SKINS[name], top = { pos: [], nor: [], uv: [] }, side = { pos: [], nor: [], uv: [] }, used = new Uint8Array(W * H);
    const puffAt = [], tuftAt = [], spikeAt = [], r = rng(name.length * 131 + W);
    // join the tiles into the biggest blocks we can
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (used[y * W + x] || at(x, y) !== name) continue;
      let w = 1; while (x + w < W && !used[y * W + x + w] && at(x + w, y) === name) w++;
      let h = 1;
      if (!S.thin && !S.low) grow: for (; y + h < H; h++) for (let i = 0; i < w; i++) if (used[(y + h) * W + x + i] || at(x + i, y + h) !== name) break grow;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used[(y + j) * W + x + i] = 1;
      const x0 = x * TS, x1 = (x + w) * TS, yt = -y * TS, yb = S.thin ? yt - S.thin : -(y + h) * TS;
      pushBox(top, side, x0, x1, yb, S.low ? yt - S.low : yt, S.zb, S.zf);
      if (name === 'zap') lamps.push([(x0 + x1) / 2, yt + 20, w]);
    }
    // what grows on the top and the edges
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (at(x, y) !== name) continue;
      const open = !at(x, y - 1), cx = x * TS + 8, yt = -y * TS;
      if (S.puff) {
        const R = S.small ? 4.5 : 7.5;
        if (open) {
          for (let i = 0; i < 2; i++) puffAt.push([x * TS + 4 + i * 8 + (r() - 0.5) * 3, yt - R * 0.62 - r() * 1.2, S.zf - R * 0.35 + (r() - 0.5) * 2, R * (0.85 + r() * 0.4)]);
          if (!S.small) { puffAt.push([cx + (r() - 0.5) * 8, yt - 4 + r() * 5, S.zb + 10 + r() * 14, 9 + r() * 5]); if (r() < 0.5) puffAt.push([cx + (r() - 0.5) * 8, yt - 6, -26 + (r() - 0.5) * 12, 5 + r() * 2.5]); }
        }
        if (!S.small && !open && (x * 2 + y * 3) % 5 === 0) puffAt.push([cx + (r() - 0.5) * 12, yt - 8 + (r() - 0.5) * 10, S.zf - 2.5, 17 + r() * 9, 0.3]); // the front billows too
        if (!S.small) for (const dx of [-1, 1]) if (!at(x + dx, y)) for (let i = 0; i < 2; i++) puffAt.push([cx + dx * (8 - 2.5), yt - 4 - i * 8 - r() * 2, S.zf - 8 - r() * 30, 7 + r() * 3]);
        if (S.small && open) puffAt.push([cx, yt - S.thin + 0.5, (S.zf + S.zb) / 2 + (r() - 0.5) * 8, 5.5 + r() * 1.5]);
      }
      if (S.tufts && open) for (let i = 0; i < 5; i++) tuftAt.push([x * TS + r() * TS, yt, i < 2 ? S.zf - 1 - r() * 3 : S.zb + 4 + r() * (S.zf - S.zb - 10), 2.5 + r() * 3]);
      if (S.spikes) for (let i = 0; i < 2; i++) for (const z of [S.zf - 6, 0, -14, -30, -46]) spikeAt.push([x * TS + 4 + i * 8, yt - S.low, z]);
    }
    const add = (A, v, glow, paint) => {
      if (!A.pos.length) return;
      const m = material(v, S, S.bump);
      if (paint) m.color.setRGB(paint[0], paint[1], paint[2]); // (a coat of paint over the plates: the hull of the jet)
      if (glow) { m.emissive = new THREE.Color(v); m.emissiveIntensity = glow; glowing.push(m); }
      const me = new THREE.Mesh(toGeo(A), m); me.castShadow = !glow; me.receiveShadow = true; root.add(me); made.push(me);
    };
    add(top, S.top, S.glow); add(side, S.side, 0, name === 'metal' ? o.hull : null);
    const inst = (g, col, list, set, o = {}) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: o.rough ?? 1, metalness: o.metal ?? 0 }), list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3();
      list.forEach((q, i) => { set(q, P, Sc); M.compose(P, Q, Sc); im.setMatrixAt(i, M); });
      im.castShadow = o.cast !== false; im.receiveShadow = true; im.frustumCulled = false; root.add(im); made.push(im);
    };
    inst(new THREE.SphereGeometry(1, 12, 9), S.puff || '#ffffff', puffAt, (q, P, Sc) => { P.set(q[0], q[1], q[2]); Sc.set(q[3], q[3] * 0.82, q[3] * (q[4] || 1)); }, { cast: false });
    inst(new THREE.ConeGeometry(0.42, 1, 5), '#52c244', tuftAt, (q, P, Sc) => { P.set(q[0], q[1] + q[3] / 2, q[2]); Sc.set(q[3] * 0.5, q[3], q[3] * 0.5); }, { cast: false });
    inst(new THREE.ConeGeometry(3.2, 9, 8), '#c9d2e6', spikeAt, (q, P, Sc) => { P.set(q[0], q[1] + 4.5, q[2]); Sc.set(1, 1, 1); }, { rough: 0.3, metal: 0.8 });
  }
  for (const [x, y, w] of lamps) { const l = k.lamp('#7fe8ff', 0.5, 40 + w * 8, { at: [x, y, 8] }); root.add(l); }
  return {
    root,
    update(t) { const f = 0.75 + 0.25 * Math.sin(t * 23) * Math.sin(t * 7.3); glowing.forEach((m) => { m.emissiveIntensity = 0.9 * f; }); },
    dispose() { made.forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); },
  };
}
