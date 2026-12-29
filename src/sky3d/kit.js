// The modelling kit of the 3D game: small helpers that build solid shapes out of three.js parts.
// Units are game units (a tile is 16, a hero is 24 wide and 30 tall). y is UP, x is right, +z comes towards the camera.
// Every helper returns a mesh (or group) and takes the same options `o`:
//   at: [x, y, z]   rot: [rx, ry, rz] in radians   s: scale, a number or [sx, sy, sz]
//   rough, metal, glow (how strongly it shines by itself), glowColor, opacity, flat (hard edges), side: 2 for both sides
//   mat: a material to use instead of the colour      shadow: false for a part that casts no shadow
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The stage keeps its lights low and the camera's exposure high (see DIM in stage.js), so a thing that shines by itself
// is turned down to match: without this a lit window is many times brighter than a white wall in the sun.
const GLOW = 0.5;
export { THREE };
export const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/** Move `a` towards `b`, so that it gets there smoothly whatever the frame rate. `rate` 10 is quick, 3 is lazy. */
export const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
/** A random number generator that always gives the same row of numbers for the same seed. */
export function rng(seed = 1) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- colours and materials
const C = new THREE.Color();
export function mix(a, b, t) { return '#' + new THREE.Color(a).lerp(C.set(b), t).getHexString(); }
export const lighten = (c, t = 0.3) => mix(c, '#ffffff', t);
export const darken = (c, t = 0.3) => mix(c, '#000000', t);

const MATS = new Map();
/** A material for a colour. The same colour and options give the same material again, so parts can be joined. */
export function mat(color, o = {}) {
  if (o.mat) return o.mat;
  const key = [typeof color === 'number' ? color.toString(16) : color, o.rough ?? 0.62, o.metal ?? 0, o.glow ?? 0, o.glowColor ?? '', o.opacity ?? 1, o.flat ? 1 : 0, o.side ?? 0, o.map ? o.map.uuid : ''].join('|');
  if (!o.own && MATS.has(key)) return MATS.get(key);
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: o.rough ?? 0.62, metalness: o.metal ?? 0, flatShading: !!o.flat });
  if (o.glow) { m.emissive = new THREE.Color(o.glowColor ?? color); m.emissiveIntensity = o.glow * GLOW; }
  if ((o.opacity ?? 1) < 1) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = o.opacity > 0.75; }
  if (o.side === 2) m.side = THREE.DoubleSide;
  if (o.map) m.map = o.map;
  if (!o.own) MATS.set(key, m);
  return m;
}

// ---------------------------------------------------------------- placing
export function place(obj, o = {}) {
  if (o.at) obj.position.set(o.at[0], o.at[1], o.at[2] || 0);
  if (o.rot) obj.rotation.set(o.rot[0] || 0, o.rot[1] || 0, o.rot[2] || 0);
  if (o.s !== undefined) { if (typeof o.s === 'number') obj.scale.setScalar(o.s); else obj.scale.set(o.s[0], o.s[1], o.s[2] ?? 1); }
  if (o.name) obj.name = o.name;
  return obj;
}
const GEOS = new Map();
function geo(key, make) { let g = GEOS.get(key); if (!g) { g = make(); GEOS.set(key, g); } return g; }
function mesh(g, color, o = {}) {
  const m = new THREE.Mesh(g, mat(color, o));
  const lit = (o.glow ?? 0) < 1.5 && (o.opacity ?? 1) > 0.6; // lamps and see-through things throw no shadow
  m.castShadow = o.shadow !== false && lit; m.receiveShadow = o.shadow !== false;
  return place(m, o);
}
/** An empty group, or a group of the things given. */
export function grp(o = {}, ...kids) { const g = new THREE.Group(); kids.flat().forEach((c) => c && g.add(c)); return place(g, o); }

// ---------------------------------------------------------------- shapes
/** A box w wide, h tall, d deep, centred. o.r rounds its edges. */
export function box(w, h, d, color, o = {}) {
  const r = Math.min(o.r || 0, w / 2, h / 2, d / 2);
  return mesh(geo(`b${w}|${h}|${d}|${r}`, () => (r > 0.01 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d))), color, o);
}
/** A ball. Squash it with o.s: [1, 0.6, 1]. o.seg: how fine (default 20). */
export function ball(r, color, o = {}) { const n = o.seg || 20; return mesh(geo(`s${r}|${n}`, () => new THREE.SphereGeometry(r, n, Math.max(6, Math.round(n * 0.7)))), color, o); }
/** A cylinder standing up: r0 at the top, r1 at the bottom, h tall. o.seg: sides (6 gives a hexagon). o.open: no lids. */
export function cyl(r0, r1, h, color, o = {}) { const n = o.seg || 20; return mesh(geo(`c${r0}|${r1}|${h}|${n}|${o.open ? 1 : 0}`, () => new THREE.CylinderGeometry(r0, r1, h, n, 1, !!o.open)), color, o); }
/** A cone standing up, point at the top. */
export function cone(r, h, color, o = {}) { const n = o.seg || 18; return mesh(geo(`k${r}|${h}|${n}`, () => new THREE.ConeGeometry(r, h, n)), color, o); }
/** A pill standing up: r thick, `len` long between the two round ends. */
export function cap(r, len, color, o = {}) { return mesh(geo(`p${r}|${len}`, () => new THREE.CapsuleGeometry(r, len, 5, 14)), color, o); }
/** A ring lying flat in the x-y plane: R its radius, r how thick. o.arc: part of a circle, in radians. */
export function torus(R, r, color, o = {}) { const a = o.arc || TAU; return mesh(geo(`t${R}|${r}|${a}`, () => new THREE.TorusGeometry(R, r, 8, 28, a)), color, o); }
/** A bendy tube through points [[x, y, z], ...], r thick. o.closed joins the ends. */
export function tube(pts, r, color, o = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2] || 0)), !!o.closed);
  return mesh(new THREE.TubeGeometry(curve, o.seg || pts.length * 6, r, 8, !!o.closed), color, o);
}
/** Something turned on a lathe around the y axis: profile = [[radius, y], ...] from the bottom up. */
export function lathe(profile, color, o = {}) { return mesh(new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(p[0], p[1])), o.seg || 24), color, o); }
/**
 * A flat outline [[x, y], ...] made `depth` thick (centred on z = 0), with softly rounded edges.
 * o.round: draw a smooth curve through the points (flames, leaves, clouds). o.bevel: how round the edge is.
 * o.holes: [[[x, y], ...], ...] cut out of it.
 */
export function slab(pts, depth, color, o = {}) {
  const v = pts.map((p) => new THREE.Vector2(p[0], p[1])), sh = new THREE.Shape();
  if (o.round) sh.splineThru([...v, v[0]]); else sh.setFromPoints(v);
  (o.holes || []).forEach((h) => { const p = new THREE.Path(); p.setFromPoints(h.map((q) => new THREE.Vector2(q[0], q[1]))); sh.holes.push(p); });
  const b = Math.min(o.bevel ?? 0.4, depth / 2 - 0.01);
  const g = new THREE.ExtrudeGeometry(sh, { depth: depth - b * 2, bevelEnabled: b > 0.01, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: o.round ? 10 : 6 });
  g.translate(0, 0, -(depth - b * 2) / 2);
  return mesh(g, color, o);
}
/** A flat sheet facing the camera. */
export function sheet(w, h, color, o = {}) { return mesh(geo(`q${w}|${h}`, () => new THREE.PlaneGeometry(w, h)), color, { side: 2, ...o }); }
/** A lump of cloud: balls [[x, y, z, r], ...] joined into one soft shape. */
export function puffs(list, color, o = {}) {
  const gs = list.map(([x, y, z, r]) => { const g = new THREE.SphereGeometry(r, o.seg || 14, 10); g.translate(x, y, z); return g; });
  const g = mergeGeometries(gs); gs.forEach((q) => q.dispose());
  return mesh(g, color, { rough: 0.95, ...o });
}
/**
 * A picture painted on a flat sheet (a face, a letter, a dial): draw(ctx, w, h) paints it, in game units, y down.
 * o.px: pixels to a unit (default 12). Whatever is not painted stays see-through.
 */
export function decal(w, h, draw, o = {}) {
  const px = o.px || 12;
  let tex;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas'); cv.width = Math.ceil(w * px); cv.height = Math.ceil(h * px);
    const c = cv.getContext('2d'); c.scale(px, px); draw(c, w, h);
    tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  } else tex = new THREE.Texture();
  const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.06, roughness: o.rough ?? 0.7, metalness: 0, side: THREE.DoubleSide });
  if (o.glow) { m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = tex; m.emissiveIntensity = o.glow * GLOW; }
  const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  q.castShadow = false; q.receiveShadow = false;
  return place(q, o);
}

// ---------------------------------------------------------------- light
/**
 * A lamp: a point that lights up what is around it. The stage only has a few real lights and lends them to the
 * lamps nearest the middle of the screen. strength 1 is as bright as daylight a third of the way out; reach: how far it shines.
 * Change `lamp.userData.lamp.strength` in update() to make it flicker or go out.
 */
export function lamp(color, strength = 1, reach = 60, o = {}) {
  const g = new THREE.Object3D();
  g.userData.lamp = { color: new THREE.Color(color), strength, reach };
  return place(g, o);
}

// ---------------------------------------------------------------- joining
/**
 * Join every still part of a model into one mesh per material: much quicker to draw. Call it on the finished
 * model (or on the still half of it). Parts that move by themselves must stay out: mark them with
 * part.userData.live = true (or keep them in a group marked so) before baking.
 */
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), by = new Map(), gone = [];
  const walk = (o, live) => {
    live = live || o.userData.live || o.userData.lamp;
    if (o.isMesh && !o.isInstancedMesh && !live && !o.material.map && !o.material.transparent) {
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      const k = o.material.uuid + (o.castShadow ? 'c' : 'n');
      if (!by.has(k)) by.set(k, { m: o.material, cast: o.castShadow, gs: [] });
      by.get(k).gs.push(g); gone.push(o);
    }
    o.children.forEach((c) => walk(c, live));
  };
  walk(root, false);
  gone.forEach((o) => { if (o.children.length === 0 && o.parent) o.parent.remove(o); else if (o.isMesh) o.visible = false; });
  for (const { m, cast, gs } of by.values()) {
    const g = mergeGeometries(gs); gs.forEach((q) => q.dispose());
    if (!g) continue;
    const me = new THREE.Mesh(g, m); me.castShadow = cast; me.receiveShadow = true; me.userData.baked = true;
    root.add(me);
  }
  return root;
}
/** Give a model materials of its own so that it can fade: returns set(opacity). */
export function fader(root) {
  const mine = [];
  root.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.userData.base = o.material.opacity; mine.push(o); } });
  let last = 1;
  return (a) => {
    a = clamp(a, 0, 1); if (Math.abs(a - last) < 0.004) return; last = a;
    mine.forEach((o) => { const m = o.material; m.transparent = a < 0.995 || m.userData.base < 1; m.opacity = m.userData.base * a; m.depthWrite = a > 0.75 && m.userData.base > 0.75; o.castShadow = a > 0.6 && m.userData.base > 0.6; });
  };
}
/** How big a model is: { w, h, d, min, max }. */
export function sizeOf(root) {
  const b = new THREE.Box3().setFromObject(root), s = b.getSize(new THREE.Vector3());
  return { w: s.x, h: s.y, d: s.z, min: b.min, max: b.max };
}

export const k = { THREE, TAU, RAD, clamp, lerp, ease, rng, mix, lighten, darken, mat, place, grp, box, ball, cyl, cone, cap, torus, tube, lathe, slab, sheet, puffs, decal, lamp, bake, fader, sizeOf };
