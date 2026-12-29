// A look at the 3D models on their own (for building the game; players never see this page).
//   /universes/gallery.html?keys=jet,gem      which models (default: all)        &file=ship   only those in models_ship.js
//   &frame=1  &act=walk  &t=1.5 (seconds to run before standing still, default: keeps moving)
//   &view=game|turn|top|side   (game: as the player sees it; turn: turned a quarter towards you)   &flip=1   &tint=9a4dff
//   &cols=6  &zoom=1  &bg=20283c  &scale=1
// Each model stands on a floor in the box of its flat picture (the white frame); its name is under it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { k } from '../sky3d/kit.js';

const Q = new URLSearchParams(location.search), err = document.getElementById('err');
const files = { ...import.meta.glob('../sky3d/models_*.js', { eager: true }), ...import.meta.glob('./models_*.js', { eager: true }) };
const MODELS = {};
for (const [name, m] of Object.entries(files)) Object.assign(MODELS, m.MODELS || {});
const art = import.meta.glob('../sky/art_*.js', { eager: true }), DIMS = {};
for (const m of Object.values(art)) for (const [key, a] of Object.entries(m.ART || {})) DIMS[key] = a;
for (const [key, d] of Object.entries(MODELS)) if (d.size) DIMS[key] = { w: d.size[0], h: d.size[1] };
const only = Q.get('file');
if (only && !Q.get('keys')) for (const key of Object.keys(MODELS)) { if (!Object.entries(files).some(([n, m]) => n.includes('models_' + only) && m.MODELS && m.MODELS[key])) delete MODELS[key]; }
const keys = (Q.get('keys') ? Q.get('keys').split(',') : Object.keys(MODELS)).filter((x) => MODELS[x] && DIMS[x]);
const view = Q.get('view') || 'game', frame = +(Q.get('frame') || 0), act = Q.get('act') || 'idle', stopAt = Q.get('t') ? +Q.get('t') : null;
const tint = Q.get('tint') ? parseInt(Q.get('tint'), 16) : null, flip = Q.get('flip') === '1', mscale = +(Q.get('scale') || 1);

const cv = document.getElementById('c'), r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1 / 0.35; r.outputColorSpace = THREE.SRGBColorSpace;
const sc = new THREE.Scene(); sc.background = new THREE.Color('#' + (Q.get('bg') || '2a3552')); sc.backgroundIntensity = 0.35;
const pm = new THREE.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.32 * 0.35;
sc.add(new THREE.HemisphereLight('#cfe4ff', '#8a7a70', 0.35));
const sun = new THREE.DirectionalLight('#fff4dc', 2.6 * 0.35); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.9;
sc.add(sun, sun.target);
const rim = new THREE.DirectionalLight('#bcd8ff', 0.8 * 0.35); rim.position.set(220, 420, -520); sc.add(rim);

const EXTRA = {}; for (const [n, v] of Q.entries()) if (n.startsWith('s.')) EXTRA[n.slice(2)] = isNaN(+v) ? v : +v;
const items = [], gap = 14;
let maxH = 20;
const cols = +(Q.get('cols') || Math.min(keys.length, Math.max(1, Math.round(Math.sqrt(keys.length * 2.2)))));
let x = 0, y = 0, rowH = 0, col = 0, width = 0;
const rows = [[]];
for (const key of keys) { const d = DIMS[key]; if (col >= cols) { rows.push([]); col = 0; } rows[rows.length - 1].push({ key, d }); col++; }
let yCur = 0, yBottom = 0;
const yTop = Math.max(...rows[0].map((q) => q.d.h * mscale));
for (const row of rows) {
  x = 0; rowH = Math.max(...row.map((q) => q.d.h * mscale));
  for (const { key, d } of row) {
    const w = d.w * mscale, h = d.h * mscale, def = MODELS[key];
    const cx = x + Math.max(w, 30) / 2;
    const holder = new THREE.Group(); holder.position.set(cx, yCur, 0); holder.scale.setScalar(mscale); sc.add(holder);
    try {
      const m = def.make(k, { key, w: d.w, h: d.h, frame, tint, variant: +(Q.get('variant') || 0), obj: null, scene: null });
      const inner = new THREE.Group(); inner.add(m.root); holder.add(inner);
      const turn = def.turn || 'mirror';
      if (turn === 'yaw') inner.rotation.y = (flip ? -1 : 1) * (def.yaw ?? 1.12) * (act === 'idle' || act === 'cheer' ? (def.rest ?? 0.62) : 1); else if (turn === 'mirror' && flip) inner.scale.x = -1;
      if (view === 'turn') holder.rotation.y = -0.75; if (view === 'side') holder.rotation.y = -Math.PI / 2;
      items.push({ key, m, def, lamps: [] });
      holder.traverse((o) => { if (o.userData.lamp) { const l = new THREE.PointLight(o.userData.lamp.color, 0, o.userData.lamp.reach, 1); o.add(l); items[items.length - 1].lamps.push([o, l]); } });
    } catch (e) { err.textContent += key + ': ' + (e.stack || e) + '\n'; console.error(key, e); }
    // the box of the flat picture, and the name
    const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h)), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 }));
    box.position.set(cx, yCur + h / 2, 0); sc.add(box);
    const label = k.decal(Math.max(w, 44), 7, (c, lw, lh) => { c.fillStyle = '#ffffff'; c.font = '600 3.4px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(key + ' ' + d.w + 'x' + d.h, lw / 2, lh / 2); }, { at: [cx, yCur - 2.2, 35.6] });
    label.material.emissive = new THREE.Color('#ffffff'); label.material.emissiveIntensity = 0.6; sc.add(label);
    x += Math.max(w, 30) + gap;
  }
  width = Math.max(width, x - gap);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(x + 40, 4, 110), new THREE.MeshStandardMaterial({ color: '#8f9bb8', roughness: 0.8 }));
  floor.position.set((x - gap) / 2, yCur - 2, -20); floor.receiveShadow = true; sc.add(floor);
  maxH = Math.max(maxH, rowH);
  yBottom = yCur - 12;
  yCur -= rowH + 40;
}
const totalH = yTop - yBottom, midY = (yTop + yBottom) / 2, midX = width / 2;
const cam = new THREE.PerspectiveCamera(30, 1, 5, 20000);
function fit() {
  const W = innerWidth, H = innerHeight; r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(W, H, false); cam.aspect = W / H;
  const spanY = totalH + 16, spanX = width + 30, t = Math.tan((15 * Math.PI) / 180);
  const dist = Math.max(spanY / 2 / t, spanX / 2 / (t * cam.aspect)) / +(Q.get('zoom') || 1);
  const up = view === 'top' ? 0.75 : 0.11;
  cam.position.set(midX, midY + dist * Math.sin(up), dist * Math.cos(up)); cam.lookAt(midX, midY, 0); cam.updateProjectionMatrix();
  sun.target.position.set(midX, midY, 0); sun.position.set(midX - 0.35 * 900, midY + 0.8 * 900, 0.6 * 900);
  const s = Math.max(spanX, spanY) * 0.62; Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 50, far: 3000 }); sun.shadow.camera.updateProjectionMatrix();
}
fit(); addEventListener('resize', fit);
let t = 0, last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (stopAt === null || t < stopAt) {
    const step = stopAt === null ? dt : Math.min(1 / 60, stopAt - t);
    const n = stopAt === null ? 1 : 8;
    for (let i = 0; i < n && (stopAt === null || t < stopAt); i++) {
      t += step;
      for (const it of items) if (it.m.update) { try { it.m.update({ ...EXTRA, frame, anim: it.key + '_' + act, act, vx: act === 'walk' ? 110 : 0, vy: act === 'jump' ? -200 : act === 'fall' ? 200 : 0, onFloor: act !== 'jump' && act !== 'fall', flip, alpha: 1, t, tint, obj: null, scene: null }, step); } catch (e) { if (!it.bad) { it.bad = true; err.textContent += it.key + ' update: ' + (e.stack || e) + '\n'; } } }
    }
  } else window.__ready = true;
  for (const it of items) for (const [o, l] of it.lamps) { const d = o.userData.lamp; l.color.copy(d.color); l.distance = d.reach; l.intensity = d.strength * 3 * (d.reach / 3) * 0.35; }
  r.render(sc, cam);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
