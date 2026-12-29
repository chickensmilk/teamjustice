// Helpers for the backdrops: many copies of one shape drawn in one go, banks of cloud, arches.
import * as THREE from 'three';
import { rng } from './kit.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), E = new THREE.Euler();
const GEO = {
  ball: () => new THREE.SphereGeometry(1, 16, 11), lowball: () => new THREE.SphereGeometry(1, 10, 7), box: () => new THREE.BoxGeometry(1, 1, 1),
  cone: () => new THREE.ConeGeometry(1, 1, 12), pyramid: () => new THREE.ConeGeometry(1, 1, 4), cyl: () => new THREE.CylinderGeometry(1, 1, 1, 12),
};
/**
 * Many copies of one shape as a single mesh. shape: 'ball', 'lowball', 'box', 'cone', 'pyramid', 'cyl' (each one unit big).
 * list: [[x, y, z, sx, sy, sz, colour?, turnY?], ...]. o: rough, metal, glow, fog: false (never hazed), cast, receive, opacity.
 */
export function many(shape, list, color, o = {}) {
  const tinted = list.some((q) => q[6]);
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(tinted ? '#ffffff' : color), roughness: o.rough ?? 1, metalness: o.metal ?? 0, fog: o.fog !== false, flatShading: !!o.flat });
  if (o.glow) { m.emissive = new THREE.Color(o.glowColor || color); m.emissiveIntensity = o.glow; }
  if ((o.opacity ?? 1) < 1) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; }
  const im = new THREE.InstancedMesh(GEO[shape](), m, Math.max(1, list.length));
  im.count = list.length;
  list.forEach((q, i) => {
    P.set(q[0], q[1], q[2]); S.set(q[3], q[4] ?? q[3], q[5] ?? q[3]); Q.setFromEuler(E.set(0, q[7] || 0, 0));
    M.compose(P, Q, S); im.setMatrixAt(i, M);
    if (tinted) im.setColorAt(i, C.set(q[6] || color));
  });
  im.castShadow = !!o.cast; im.receiveShadow = !!o.receive; im.frustumCulled = false;
  return im;
}

/** A row of cloud lumps from x0 to x1: pushes balls into `list`. y may be a number or a function of x (null there: a gap). */
export function cloudRow(list, r, { x0, x1, y, z, R, squash = 0.62, deep = 0.7, color, gapY }) {
  for (let x = x0; x < x1; x += R * (0.75 + r() * 0.5)) {
    let yy = typeof y === 'function' ? y(x) : y;
    if (yy === null || yy === undefined) { if (gapY === undefined) continue; yy = gapY; }
    const q = R * (0.72 + r() * 0.56);
    list.push([x, yy + (r() - 0.5) * q * 0.3, z + (r() - 0.5) * R * deep, q, q * squash, q, color]);
    if (r() < 0.45) list.push([x + (r() - 0.5) * q, yy + q * squash * (0.35 + r() * 0.3), z + (r() - 0.5) * R * deep, q * 0.6, q * 0.6 * squash, q * 0.6, color]);
  }
}
/** One loose cloud: a handful of balls around a spot. */
export function cloudLump(list, r, x, y, z, w, color, squash = 0.55) {
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const t = i / (n - 1) - 0.5, q = w * (0.22 + 0.16 * (1 - Math.abs(t) * 1.6) + r() * 0.05); list.push([x + t * w * 0.8, y + (r() - 0.3) * q * 0.4, z + (r() - 0.5) * w * 0.25, q, q * squash, q * 0.8, color]); }
}
/** The outline of a window or doorway with a round top, w wide and h tall, standing on y = 0. */
export function arch(w, h, n = 14, lift = 0) {
  const r = w / 2, pts = [[-r, lift]];
  for (let i = 0; i <= n; i++) { const a = Math.PI - (i / n) * Math.PI; pts.push([Math.cos(a) * r, h - r + Math.sin(a) * r]); }
  pts.push([r, lift]);
  return pts;
}
/** The outline of a window with a pointed top. */
export function pointed(w, h, lift = 0) { const r = w / 2; return [[-r, lift], [-r, h - w * 0.8], [-r * 0.55, h - w * 0.3], [0, h], [r * 0.55, h - w * 0.3], [r, h - w * 0.8], [r, lift]]; }
/** A big flat floor far below or far away (a sea of cloud, a plain). */
export function plain(color, y, x0, x1, z0, z1, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: o.rough ?? 1, metalness: 0 }));
  m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = !!o.receive; m.frustumCulled = false;
  return m;
}
/** Something that shines in the far sky and is never hazed: a sun, a moon. Returns { root, core, halo }. */
export function skyLight(k, r, color, haloColor, glow = 3) {
  const root = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(glow * 0.35), fog: false }));
  const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  let tex = null;
  if (cv) { cv.width = cv.height = 256; const c = cv.getContext('2d'), g = c.createRadialGradient(128, 128, 8, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.25, 'rgba(255,255,255,0.45)'); g.addColorStop(0.6, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); tex = new THREE.CanvasTexture(cv); }
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(r * 8, r * 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(haloColor).multiplyScalar(0.15), map: tex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  halo.position.z = -r; root.add(halo, core);
  return { root, core, halo };
}
export { rng };
