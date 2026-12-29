// Checks a file of 3D models without a browser:  node scripts/check3d.mjs src/sky3d/models_ship.js [name ...]
// Every model is built, measured against the box of its flat picture, and run through its poses and frames.
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import * as THREE from 'three';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = process.argv[2], only = process.argv.slice(3);
if (!file) { console.log('usage: node scripts/check3d.mjs <models file> [name ...]'); process.exit(1); }
const DIMS = {};
for (const m of ['items', 'heroes', 'world', 'ship', 'people']) { const a = await import(pathToFileURL(path.join(root, 'src/sky/art_' + m + '.js'))); for (const [k, v] of Object.entries(a.ART)) DIMS[k] = { w: v.w, h: v.h, frames: v.frames || 1 }; }
const { k } = await import(pathToFileURL(path.join(root, 'src/sky3d/kit.js')));
const mod = await import(pathToFileURL(path.resolve(file)));
const ACTS = ['idle', 'walk', 'jump', 'fall', 'cast', 'hurt', 'cheer', 'fly', 'charge'];
let bad = 0;
for (const [key, def] of Object.entries(mod.MODELS || {})) {
  if (only.length && !only.includes(key)) continue;
  const d = DIMS[key] || (def.size ? { w: def.size[0], h: def.size[1], frames: def.frames || 1 } : null);
  if (!d) { console.log(`?? ${key}: no flat picture has this name`); bad++; continue; }
  try {
    const t0 = performance.now();
    const m = def.make(k, { key, w: d.w, h: d.h, frame: 0, tint: null, obj: null, scene: null });
    const ms = performance.now() - t0;
    if (!m || !m.root) throw new Error('make() must return { root }');
    if (m.update) {
      for (let f = 0; f < d.frames; f++) for (const act of ACTS) for (let i = 0; i < 4; i++)
        m.update({ frame: f, anim: key + '_' + act, act, vx: act === 'walk' ? 110 : 0, vy: act === 'jump' ? -200 : act === 'fall' ? 200 : 0, onFloor: act !== 'jump' && act !== 'fall', flip: false, alpha: 1, t: i * 0.37 + f, tint: i === 3 ? 0x9a4dff : null, obj: null, scene: null }, 0.016);
      m.update({ frame: 0, anim: null, act: 'idle', vx: 0, vy: 0, onFloor: true, flip: false, alpha: 1, t: 0, tint: null, obj: null, scene: null }, 0.5);
      m.update({ frame: 0, anim: null, act: 'idle', vx: 0, vy: 0, onFloor: true, flip: false, alpha: 1, t: 0.5, tint: null, obj: null, scene: null }, 0.5);
    }
    m.root.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(m.root);
    let meshes = 0, tris = 0, lamps = 0;
    m.root.traverse((o) => { if (o.userData.lamp) lamps++; if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); } });
    const f1 = (v) => v.toFixed(1);
    const notes = [];
    const tx = d.w * 0.5 + Math.max(2, d.w * 0.12), ty = Math.max(2, d.h * 0.12);
    if (b.min.x < -tx || b.max.x > tx) notes.push('TOO WIDE');
    if (b.min.y < -ty || b.max.y > d.h + ty) notes.push('TOO TALL/LOW');
    if (b.max.x - b.min.x < d.w * 0.55 && b.max.y - b.min.y < d.h * 0.55) notes.push('much smaller than its box?');
    if (b.max.z - b.min.z < Math.min(d.w, d.h) * 0.18) notes.push('nearly flat: give it depth');
    if (meshes > 60) notes.push('many meshes: bake the still parts');
    if (tris > 60000) notes.push('very many triangles');
    if (ms > 120) notes.push('slow to build');
    if (notes.some((n) => n.startsWith('TOO'))) bad++;
    console.log(`${notes.some((n) => n.startsWith('TOO')) ? '!!' : 'ok'} ${key.padEnd(14)} box ${d.w}x${d.h}  is x ${f1(b.min.x)}..${f1(b.max.x)}  y ${f1(b.min.y)}..${f1(b.max.y)}  z ${f1(b.min.z)}..${f1(b.max.z)}  meshes ${meshes} tris ${Math.round(tris)} lamps ${lamps}  turn ${def.turn || 'mirror'}${def.z !== undefined ? ' z:' + (typeof def.z === 'function' ? 'fn' : def.z) : ''}${def.fade ? ' fade' : ''}  ${notes.join('; ')}`);
  } catch (e) { bad++; console.log(`!! ${key}: ${e.stack || e}`); }
}
console.log(bad ? `\n${bad} problem(s)` : '\nall fine');
process.exit(bad ? 1 : 0);
