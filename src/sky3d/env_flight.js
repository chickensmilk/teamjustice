// The sky of the flying part, in 3D: a sea of cloud far below the jet (or, on the last trip, the green planet),
// clouds at every distance streaming past, the sun, and a storm that rolls in and out (st.storm, 0..1).
import * as THREE from 'three';
import { many, cloudRow, cloudLump, plain, skyLight } from './scenery.js';

const P = 4200; // the sky repeats after this many units
function flight(k, a) {
  const root = k.grp(), field = k.grp(), r = k.rng(77), eye = -64, sea = -338, down = a.leg === 'down';
  const day = new THREE.Color(down ? '#62c456' : '#fff0d6'), dusk = new THREE.Color('#3b2d5c'), C = new THREE.Color();
  const floor = plain(day, sea, -12000, 12000, -12000, 400); root.add(floor);
  const one = [], lumps = [], woods = [];
  // the tops of the cloud sea (fewer of them over the planet), nearer rows smaller
  for (const D of down ? [900, 1500, 2600] : [600, 800, 1050, 1400, 1900, 2600, 3600]) cloudRow(one, r, { x0: 0, x1: P, y: sea + D * 0.02, z: -D, R: D * (down ? 0.08 : 0.12), squash: 0.5, deep: 1.2 });
  if (down) for (let i = 0; i < 70; i++) { const D = 600 + r() * 3200, q = 60 + r() * 160; woods.push([r() * P, sea + 2, -D, q, q * 0.12, q * 0.6, ['#3fa046', '#4bb052', '#57b85c'][i % 3]]); }
  // clouds hanging in the air at every distance, above and below the jet (never where the jet itself flies)
  for (let i = 0; i < 30; i++) { const D = 170 + r() * r() * 2300, s = (403 + D) / 403; cloudLump(lumps, r, r() * P, eye + (r() < 0.5 ? 30 + r() * 45 : -60 - r() * 130) * s * 0.9, -D, (46 + r() * 70) * Math.sqrt(s), null); }
  const triple = (list) => [-1, 0, 1].flatMap((n) => list.map((q) => [q[0] + n * P, ...q.slice(1)]));
  const seaM = many('lowball', triple(one), '#ffffff', {}), airM = many('lowball', triple(lumps), '#ffffff', {}), woodM = down ? many('lowball', triple(woods), '#3fa046', {}) : null;
  field.add(seaM, airM); if (woodM) field.add(woodM);
  root.add(field);
  const sun = skyLight(k, 190, '#fff6d6', '#ffe6a8', 2.6); sun.root.position.set(192 + 1500, eye + 560, -5200); root.add(sun.root);
  // lightning for the storm
  const bolts = [];
  for (let i = 0; i < 3; i++) {
    const pts = [[0, 0]]; let x = 0;
    for (let y = -40; y >= -360; y -= 40) { x += (r() - 0.5) * 70; pts.push([x, y]); }
    const left = pts.map(([px, py]) => [px - 6, py]), right = pts.map(([px, py]) => [px + 6 - Math.abs(py) * 0.015, py]).reverse();
    const b = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([...left, ...right].map(([px, py]) => new THREE.Vector2(px, py)))), new THREE.MeshBasicMaterial({ color: new THREE.Color('#f0e0ff').multiplyScalar(1.1), fog: false, side: THREE.DoubleSide }));
    b.visible = false; b.position.set(192 + (i - 1) * 900 + r() * 300, eye + 300, -1700 - r() * 800); b.scale.setScalar(1.8); root.add(b); bolts.push(b);
  }
  const flash = k.lamp('#cdb0ff', 0, 700, { at: [150, 40, 170] }); root.add(flash);
  let next = 3, lit = 0, cur = null;
  return { root, update(st, dt) {
    field.position.x = -(st.dist % P);
    const s = k.clamp(st.storm, 0, 1);
    floor.material.color.copy(day).lerp(dusk, s);
    seaM.material.color.set('#ffffff').lerp(C.set('#5a4a80'), s); airM.material.color.set('#ffffff').lerp(C.set('#4a3a70'), s);
    sun.root.visible = s < 0.6; sun.root.scale.setScalar(1 - s);
    next -= dt; lit -= dt;
    if (s > 0.45 && next <= 0) { next = 2.5 + r() * 5; lit = 0.22; cur = bolts[Math.floor(r() * bolts.length)]; }
    bolts.forEach((b) => { b.visible = b === cur && lit > 0 && (lit > 0.14 || lit < 0.08); });
    flash.userData.lamp.strength = lit > 0 ? 0.5 * (lit / 0.22) : 0;
  } };
}

const DAY = { sky: ['#1f5fd0', '#cfeaff', '#ffe2a8'], skyAt: 0.3, fog: ['#c2e0ff', 900, 6400], sun: { dir: [0.5, 0.8, 0.3], color: '#fff3d6', power: 3.0 }, amb: { sky: '#dfeeff', ground: '#7f9ad8', power: 0.72 }, rim: { color: '#ffffff', power: 1.0 } };
const STORM = { sky: ['#1d1533', '#62527f', '#6f6088'], skyAt: 0.3, fog: ['#62527f', 300, 3800], sun: { dir: [0.5, 0.8, 0.3], color: '#b9a8e8', power: 1.6 }, amb: { sky: '#8f80c0', ground: '#3a2c5a', power: 0.95 }, rim: { color: '#b48cff', power: 1.2 } };
export const ENVS = { flysky: { ...DAY, look2: STORM, make: flight } };
