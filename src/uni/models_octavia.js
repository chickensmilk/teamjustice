// OCTAVIA, the giant lady monster of Heroes of the Universes: a deep-space sea creature so huge that her one eye
// holds a whole galaxy. Vain and grumpy rather than frightening: inky purples and teals, glowing spots, long
// lashes, lipstick, a tiny tiara.
//   octavia_arm   one of her tentacles: a long rubbery neck out of the ground that ends in a head with ONE big eye
//   octavia_body  the colossus herself, to stand far beyond the arena and fill the sky
//   octavia_far   the whole monster again, very cheap, for seeing her tiny from far away in space
// Sizes are in "robot units" (the heroes' robot is 96 tall and 60 wide). Everything faces +z and stands on y = 0.
import { THREE, TAU, clamp, lerp, ease, rng, grp, lamp } from '../sky3d/kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DEG = Math.PI / 180, GLOW = 0.5; // (GLOW: the kit's own measure, see kit.js)
const C = new THREE.Color(), WHITE = new THREE.Color('#ffffff');
const M4 = new THREE.Matrix4(), E4 = new THREE.Euler(), VA = new THREE.Vector3(), VB = new THREE.Vector3(), VC = new THREE.Vector3(), VD = new THREE.Vector3(), QA = new THREE.Quaternion();
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** A colour as the shaders want it written. */
const glv = (hex, m = 1) => { C.set(hex); return `vec3(${(C.r * m).toFixed(4)}, ${(C.g * m).toFixed(4)}, ${(C.b * m).toFixed(4)})`; };

// her colours
const INK = '#150a2e', BACK = '#2b1766', SPINE = '#143a6e', SKIN = '#4a2a9a', FACE = '#7350c6', BELLY = '#a888e2';
const TEAL = '#2fe6d2', HOT = '#ffab2e', LIP = '#a02a80', SHADOW = '#c23aa0', BLUSH = '#ff7fb0', GOLD = '#ffcf4a', LASH = '#170a30';
const RAGE_TINT = new THREE.Color(1.55, 0.6, 0.72), RAGE_GLOW = new THREE.Color('#c81438');

// ---------------------------------------------------------------- shapes
const sph = (r, seg = 16, rows = 12, ...more) => new THREE.SphereGeometry(r, seg, rows, ...more);
/** Move, turn and stretch a shape itself (stretch first, then turn, then move). */
function put(g, o = {}) {
  if (o.s !== undefined) { if (typeof o.s === 'number') g.scale(o.s, o.s, o.s); else g.scale(o.s[0], o.s[1], o.s[2] ?? 1); }
  if (o.rot) g.applyMatrix4(M4.makeRotationFromEuler(E4.set(o.rot[0] || 0, o.rot[1] || 0, o.rot[2] || 0, o.order || 'XYZ')));
  if (o.at) g.translate(o.at[0], o.at[1], o.at[2] || 0);
  return g;
}
/** Paint a shape: one colour, or fn(x, y, z, nx, ny, nz, out) that sets the colour of each corner. */
function paint(g, col) {
  const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    if (typeof col === 'function') col(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), C); else C.set(col);
    a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
/** Join painted shapes into one. */
function join(list) {
  const gs = list.map((g) => {
    if (!g.attributes.color) paint(g, '#ffffff');
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', 'aGlowV'].includes(n)) g.deleteAttribute(n);
    return g.index ? g : (() => { const q = g.clone(); q.setIndex([...Array(g.attributes.position.count).keys()]); return q; })();
  });
  const out = mergeGeometries(gs); gs.forEach((g) => g.dispose());
  return out;
}
function mesh(g, m, shadow = false) { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = shadow; return o; }
const std = (o) => new THREE.MeshStandardMaterial(o);
/** A material that shines by itself (glow as in the kit: at most about 2.5). */
const glowMat = (hex, glow, o = {}) => std({ color: new THREE.Color(o.body ?? hex), roughness: o.rough ?? 0.4, metalness: 0, emissive: new THREE.Color(hex), emissiveIntensity: glow * GLOW, ...(o.more || {}) });
/** A curved spike (an eyelash, a horn): it stands on the origin, points up +y and curls over towards +z. */
function spikeGeo(len, r, bend, sides = 6, rings = 5) {
  const pos = [], idx = [], R = len / Math.max(bend, 0.001);
  for (let k = 0; k <= rings; k++) {
    const t = k / rings, a = bend * t, cy = R * Math.sin(a), cz = R * (1 - Math.cos(a)), rr = k === rings ? 0 : r * Math.pow(1 - t, 0.6);
    for (let j = 0; j < sides; j++) { const q = (j / sides) * TAU; pos.push(Math.cos(q) * rr, cy - Math.sin(a) * Math.sin(q) * rr, cz + Math.cos(a) * Math.sin(q) * rr); }
  }
  for (let k = 0; k < rings; k++) for (let j = 0; j < sides; j++) { const a = k * sides + j, b = k * sides + ((j + 1) % sides), c = a + sides, d = b + sides; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** Stand a spike on `at`, pointing along `dir` and curling towards `curl`. */
function spikeAt(g, at, dir, curl) {
  const y = VA.set(dir[0], dir[1], dir[2]).normalize(), z = VB.set(curl[0], curl[1], curl[2]); z.addScaledVector(y, -z.dot(y)).normalize();
  const x = VC.crossVectors(y, z);
  return g.clone().applyMatrix4(M4.makeBasis(x, y, z).setPosition(at[0], at[1], at[2]));
}
/** Lumpy noise for painting skin, 0..1. */
function noise3(x, y, z) {
  const h = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), fx = x - i, fy = y - j, fz = z - k, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const a = lerp(lerp(h(i, j, k), h(i + 1, j, k), u), lerp(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), b = lerp(lerp(h(i, j, k + 1), h(i + 1, j, k + 1), u), lerp(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v);
  return lerp(a, b, w);
}

// ---------------------------------------------------------------- her skin and her eyes, as shaders
// The skin of a tentacle: pale belly, inky back with faint rings, and rows of spots that light up one after another.
function tubeSkin(len) {
  const m = std({ color: '#ffffff', roughness: 0.4, metalness: 0, emissive: new THREE.Color('#2a1466'), emissiveIntensity: 0.16 });
  const u = { ocTime: { value: 0 }, ocRage: { value: 0 }, ocGlow: { value: 1 }, ocLen: { value: len } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec2 ocUv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tocUv = uv;');
    sh.fragmentShader = 'varying vec2 ocUv;\nuniform float ocTime, ocRage, ocGlow, ocLen;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
	float ocAng = abs(ocUv.x - 0.5) * 2.0;                       // 0 along the middle of the belly, 1 along the back
	float ocS = ocUv.y * ocLen;                                  // how far along, from the root
	vec3 ocBack = mix(${glv(BACK)}, ${glv(SPINE)}, smoothstep(0.6, 1.0, ocAng));
	ocBack *= 0.8 + 0.2 * sin(ocS * 0.27 + sin(ocUv.x * 6.2832) * 1.3);
	vec3 ocSkin = mix(${glv(BELLY)}, ocBack, smoothstep(0.2, 0.44, ocAng));
	ocSkin = mix(ocSkin, ${glv('#8a5fd8')}, (1.0 - abs(smoothstep(0.2, 0.44, ocAng) * 2.0 - 1.0)) * 0.35);
	float ocCell = ocS / 13.0, ocId = floor(ocCell), ocBig = fract(sin(ocId * 12.9898) * 43758.5453);
	float ocD1 = length(vec2((ocAng - 0.66) * 46.0, (fract(ocCell) - 0.5) * 13.0)) / (2.3 + 1.6 * ocBig);
	float ocD2 = length(vec2((1.0 - ocAng) * 46.0, (fract(ocCell + 0.5) - 0.5) * 13.0)) / 1.9;
	float ocD = min(ocD1, ocD2);
	float ocSpot = smoothstep(1.0, 0.72, ocD), ocHalo = exp(-ocD * ocD * 0.55) * 0.3;
	float ocPulse = 0.62 + 0.38 * sin(ocTime * 2.6 - ocId * 0.75);
	vec3 ocLight = mix(${glv(TEAL)}, ${glv(HOT)}, ocRage);
	diffuseColor.rgb *= mix(ocSkin, ocLight * 0.6, ocSpot * 0.85);
	vec3 ocShine = ocLight * (ocSpot * 1.15 + ocHalo) * ocPulse * ocGlow;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += ocShine;');
  };
  m.customProgramCacheKey = () => 'octavia-tube';
  return { m, u };
}
const FOG_V = '#include <common>\n#include <fog_pars_vertex>\n', FOG_F = '#include <common>\n#include <fog_pars_fragment>\n';
const OUT_F = '\n\t#include <tonemapping_fragment>\n\t#include <colorspace_fragment>\n\t#include <fog_fragment>\n';
function shader(uniforms, vertexShader, fragmentShader, o = {}) {
  return new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, uniforms]), vertexShader, fragmentShader, fog: true, ...o });
}
// The eye of a tentacle's head: a bright iris with a pupil; when it is dazed the whole eye turns into a spinning spiral.
function armIris(r) {
  return shader({ uR: { value: r }, uTime: { value: 0 }, uPupil: { value: 0.42 }, uDaze: { value: 0 }, uRage: { value: 0 }, uFlash: { value: 0 } },
    FOG_V + `uniform float uR; varying vec2 vP;
void main() { vP = position.xy / uR; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
	#include <fog_vertex>
}`,
    FOG_F + `uniform float uTime, uPupil, uDaze, uRage, uFlash; varying vec2 vP;
void main() {
	float r = length(vP), a = atan(vP.y, vP.x);
	float fib = 0.5 + 0.5 * sin(a * 24.0 + sin(r * 11.0) * 1.6);
	vec3 inner = mix(${glv('#ffe27a', 1.15)}, ${glv('#ffd24a', 1.2)}, uRage), outer = mix(${glv(TEAL)}, ${glv('#ff2f4f')}, uRage);
	vec3 c = mix(inner, outer, smoothstep(uPupil, uPupil + 0.42, r)) * (0.7 + 0.4 * fib);
	c *= 1.0 - 0.7 * smoothstep(0.8, 1.0, r);
	float swirl = 0.5 + 0.5 * cos(2.0 * a + 9.0 * log(r / uPupil + 0.08) - uTime * 0.7);   // a little of her galaxy turns in the pupil
	vec3 pup = vec3(0.012, 0.004, 0.035) + ${glv('#8f6bff', 0.5)} * pow(swirl, 3.0) * smoothstep(1.0, 0.3, r / uPupil) * smoothstep(0.02, 0.3, r / uPupil);
	c = mix(c, pup, smoothstep(uPupil, uPupil - 0.07, r));
	float sp = smoothstep(-0.25, 0.25, sin(a - 15.0 * r + uTime * 9.0));
	vec3 dz = mix(${glv('#2a0d52')}, ${glv('#fff0a0', 1.15)}, sp) * (1.0 - 0.35 * smoothstep(0.75, 1.0, r));
	c = mix(c, dz, uDaze) + uFlash;
	gl_FragColor = vec4(c, 1.0);` + OUT_F + '}');
}
// THE eye: a spiral galaxy that turns inside the iris. Stars, two arms, dust lanes, a bright core; it lies a little
// way behind the glass of the eye, so it shifts as you look across it.
const GALAXY_V = FOG_V + `uniform float uR; varying vec2 vP; varying vec3 vVd;
void main() {
	vP = position.xy / uR;
	vVd = position - (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
	vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
	#include <fog_vertex>
}`;
const GALAXY_F = FOG_F + `uniform float uTime, uSpin, uDizzy, uRage, uFlash, uShade, uGlow; varying vec2 vP; varying vec3 vVd;
float ocH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ocN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(ocH(i), ocH(i + vec2(1.0, 0.0)), f.x), mix(ocH(i + vec2(0.0, 1.0)), ocH(i + vec2(1.0, 1.0)), f.x), f.y); }
float ocF(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * ocN(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }
float ocStars(vec2 p, float keep, float t, float flare) {
	vec2 g = floor(p), f = fract(p) - 0.5; float h = ocH(g);
	if (h > keep) return 0.0;
	float k = h / keep;
	vec2 d = f - (vec2(ocH(g + 3.1), ocH(g + 7.7)) - 0.5) * 0.6;
	float tw = 0.6 + 0.4 * sin(t * (1.5 + k * 5.0) + k * 40.0), l = length(d);
	float s = smoothstep(0.06 + 0.1 * k, 0.0, l) * (0.35 + 0.65 * k);
	s += flare * (exp(-l * 9.0) * 0.5 + max(0.0, 1.0 - abs(d.x * d.y) * 900.0) * smoothstep(0.3 + 0.1 * tw, 0.0, l) * 0.8);
	return s * tw;
}
void main() {
	vec3 vd = normalize(vVd);
	vec2 par = vd.xy / max(-vd.z, 0.4);
	float r0 = length(vP), a0 = atan(vP.y, vP.x);
	vec2 pg = vP + par * 0.08, pf = vP + par * 0.2;
	float cs = cos(uSpin), sn = sin(uSpin);
	vec2 q = vec2(cs * pg.x + sn * pg.y, -sn * pg.x + cs * pg.y) / 0.88;
	float r = length(q), a = atan(q.y, q.x);
	float n1 = ocF(q * 3.2 + 4.0), n2 = ocF(q * 9.0 - 2.0);
	float ph = 2.0 * (a + mix(3.3, 5.4, uDizzy) * log(r + 0.04)) + (n1 - 0.5) * 2.4 * (1.0 - uDizzy);
	float arm = pow(0.5 + 0.5 * cos(ph), 3.0), lane = pow(0.5 + 0.5 * cos(ph + 1.3), 5.0);
	float disc = exp(-r * 1.7) * smoothstep(1.08, 0.74, r);
	float gas = arm * (0.16 + 1.5 * n2 * n2) * disc * smoothstep(0.03, 0.2, r) * (1.0 - 0.7 * lane * n1);
	vec3 armC = mix(vec3(1.0, 0.72, 0.62), vec3(0.3, 0.6, 1.3), smoothstep(0.05, 0.4, r));
	armC = mix(armC, vec3(0.62, 0.3, 1.25), smoothstep(0.4, 0.95, r));
	vec3 c = vec3(0.004, 0.003, 0.022) + vec3(0.03, 0.008, 0.06) * ocF(pf * 2.5 + 9.0);
	c += armC * gas * 1.25 + vec3(0.6, 0.45, 0.8) * exp(-r * 4.0) * 0.22;
	c += vec3(1.5, 0.32, 0.7) * ocStars(q * 13.0, 0.34, uTime, 0.0) * arm * disc * 2.6;
	c += vec3(0.9, 0.95, 1.25) * (ocStars(q * 44.0, 0.2 + 0.5 * arm, uTime, 0.0) * (0.3 + 1.6 * disc) + ocStars(pf * 31.0 + 5.0, 0.12, uTime, 0.0) * 0.8);
	c += vec3(1.25, 1.2, 1.0) * ocStars(pf * 7.0 + 2.0, 0.2, uTime * 0.7, 1.0) * smoothstep(0.1, 0.3, r) * 1.2;
	c += vec3(1.45, 1.1, 0.68) * (exp(-r * r * 90.0) * 1.6 + exp(-r * 11.0) * 0.55);
	vec3 hyp = mix(vec3(0.1, 0.03, 0.24), vec3(1.25, 1.0, 0.45), smoothstep(-0.2, 0.2, cos(ph))) * (1.0 - 0.3 * r);
	c = mix(c, hyp, uDizzy * 0.78);
	c *= mix(vec3(1.0), vec3(1.6, 0.62, 0.52), uRage * 0.8);
	float fib = 0.55 + 0.45 * sin(a0 * 70.0 + ocN(vec2(a0 * 9.0, r0 * 6.0)) * 5.0);
	vec3 ring = mix(vec3(0.04, 0.8, 0.72), vec3(0.5, 0.2, 1.0), smoothstep(0.86, 1.0, r0)) * (0.3 + 0.6 * fib);
	ring = mix(ring, vec3(1.1, 0.3, 0.16) * (0.35 + 0.65 * fib), uRage * 0.75);
	c = mix(c, ring, smoothstep(0.84, 0.91, r0));
	c *= 1.0 - 0.88 * smoothstep(0.955, 1.0, r0);
	c *= 1.0 - 0.5 * smoothstep(uShade - 0.4, uShade + 0.05, vP.y);
	c = c * uGlow + uFlash;
	gl_FragColor = vec4(c, 1.0);` + OUT_F + '}';
function galaxyIris(r) {
  return shader({ uR: { value: r }, uTime: { value: 0 }, uSpin: { value: 0 }, uDizzy: { value: 0 }, uRage: { value: 0 }, uFlash: { value: 0 }, uShade: { value: 2 }, uGlow: { value: 1 } }, GALAXY_V, GALAXY_F, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}
// The tentacles round her body: one shape drawn many times, each bent and waved by the graphics card.
function tentSkin() {
  const m = std({ vertexColors: true, roughness: 0.5, metalness: 0, emissive: new THREE.Color('#24125c'), emissiveIntensity: 0.22 });
  const u = { ocTime: { value: 0 }, ocWave: { value: 1 }, ocDroop: { value: 0 }, ocRage: { value: 0 }, ocGlow: { value: 1 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = `attribute vec4 aTent; attribute float aGlowV; uniform float ocTime, ocWave, ocDroop; varying float ocGl;
void ocBend(in float u, out vec3 c, out vec3 T) {
	float ph = aTent.w, w1 = ocTime * (0.5 + 0.3 * fract(ph * 3.7)) + ph, u2 = u * u;
	float A = 0.11 * ocWave, B = 0.075 * ocWave, t1 = w1 - 2.4 * u, t2 = w1 * 0.73 + 1.7 - 2.0 * u;
	float lx = aTent.y * (1.0 + 0.7 * ocDroop), lz = aTent.z, sag = 1.0 - 0.22 * ocDroop * u2;
	c = vec3(lx * u2 + A * u2 * sin(t1), u * sag, lz * u2 + B * u2 * sin(t2)) * aTent.x;
	T = normalize(vec3(2.0 * lx * u + A * (2.0 * u * sin(t1) - 2.4 * u2 * cos(t1)), sag - 0.44 * ocDroop * u2, 2.0 * lz * u + B * (2.0 * u * sin(t2) - 2.0 * u2 * cos(t2))));
}
` + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `vec3 ocC, ocT; ocBend(min(position.y, 1.0), ocC, ocT);
	vec3 ocX = normalize(cross(ocT, vec3(0.0, 0.0, 1.0))), ocZ = cross(ocX, ocT);
	vec3 objectNormal = normal.x * ocX + normal.y * ocT + normal.z * ocZ;`)
      .replace('#include <begin_vertex>', `vec3 transformed = ocC + position.x * ocX + max(position.y - 1.0, 0.0) * 1000.0 * ocT + position.z * ocZ;
	ocGl = aGlowV;`);
    sh.fragmentShader = 'varying float ocGl; uniform float ocRage, ocGlow;\n' + sh.fragmentShader
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	totalEmissiveRadiance += mix(vColor.rgb, vColor.rgb * vec3(2.2, 0.75, 0.3), ocRage * step(ocGl, 1.2)) * ocGl * ocGlow;`);
  };
  m.customProgramCacheKey = () => 'octavia-tent';
  return { m, u };
}
/** Materials that blush hotter with her rage and flash white when she is hit: tint(rage, flash). */
function tinter(skins, glows) {
  const S = skins.map((m) => ({ m, c: m.color.clone(), e: m.emissive.clone(), i: m.emissiveIntensity }));
  const G = glows.map(([m, hot]) => ({ m, c: m.color.clone(), e: m.emissive.clone(), hot: new THREE.Color(hot), i: m.emissiveIntensity }));
  return (rage, flash, pulse = 1, hot = rage) => {
    for (const q of S) { q.m.color.copy(q.c).lerp(C.copy(q.c).multiply(RAGE_TINT), rage); q.m.emissive.copy(q.e).lerp(RAGE_GLOW, rage * 0.7).lerp(WHITE, Math.min(1, flash)); q.m.emissiveIntensity = q.i * (1 + 0.8 * rage) + flash * 1.25; }
    for (const q of G) { q.m.color.copy(q.c).lerp(q.hot, hot); q.m.emissive.copy(q.e).lerp(q.hot, hot).lerp(WHITE, Math.min(1, flash) * 0.6); q.m.emissiveIntensity = q.i * pulse + flash * 0.6; }
  };
}

// ==================================================================================================================
// ONE OF HER TENTACLES
// ==================================================================================================================
const AL = 214, NR = 60, NS = 14, SINK = 60, DEEP = 24, NECK = 15, REST = 25.5, DS = AL / (NR - 2);
const KU = [0, 0.2, 0.45, 0.72, 1]; // where along the neck the five bends of a pose are
// A pose. p: which way the neck points at the five places, in degrees from straight up towards +z; s: how far it leans to
// +x in the middle and at the tip; yaw: the whole arm turned round; out: 0 under the ground .. 1 all the way out;
// hp, hy, hr: the head nodding down, turned, tilted; lid: 0 shut .. 1 wide; sq: the lower lid squeezed up;
// mouth: 0 shut .. 1 wide; pupil: its size; daze: spiral eye; weak: the weak spot lit; track: how much it looks about;
// sway: how much it sways by itself; shake: how much it shakes.
const PN = ['p0', 'p1', 'p2', 'p3', 'p4', 's1', 's2', 'yaw', 'out', 'hp', 'hy', 'hr', 'lid', 'sq', 'mouth', 'pupil', 'daze', 'weak', 'track', 'sway', 'shake', 'hot'], PI_ = Object.fromEntries(PN.map((n, i) => [n, i]));
const pose = (p, s, o) => { const v = new Float64Array(PN.length).fill(NaN); if (p) p.forEach((q, i) => { v[i] = q; }); if (s) { v[5] = s[0]; v[6] = s[1]; } for (const [n, q] of Object.entries(o)) v[PI_[n]] = q; return v; };
const P0 = { yaw: 0, out: 1, hp: 0, hy: 0, hr: 0, lid: 0.7, sq: 0, mouth: 0, pupil: 0.42, daze: 0, weak: 0, track: 0, sway: 0, shake: 0, hot: 0 };
const POSE = {
  hide: pose([0, 0, 0, 0, 0], [0, 0], { ...P0, out: 0, lid: 0.4 }),
  gone: pose(null, null, { out: 0, mouth: 0, daze: 0, weak: 0, track: 0, shake: 0, sway: 0, hot: 0 }), // (keeps its bends: it is pulled back the way it lies)
  idle: pose([-6, -16, -4, 16, 38], [0, 0], { ...P0, hp: 9, lid: 0.72, track: 1, sway: 1 }),
  peek: pose([5, 15, 30, 50, 70], [5, 8], { ...P0, hp: 4, hr: -15, lid: 1, pupil: 0.6, mouth: 0.16, track: 1, sway: 0.5 }),
  roar: pose([-12, -26, -12, 14, 30], [0, 0], { ...P0, hp: -14, lid: 0.9, sq: 0.35, mouth: 1, pupil: 0.3, track: 0.2, sway: 0.3, shake: 1, hot: 0.6 }),
  windup: pose([-14, -32, -38, -20, 20], [0, 0], { ...P0, hp: 30, lid: 0.4, sq: 0.85, pupil: 0.24, track: 0.6, sway: 0.15, shake: 0.32, hot: 1 }),
  slam: pose([62, 92, 90, 90, 72], [0, 0], { ...P0, hp: -8, lid: 0.5, sq: 0.6, mouth: 0.55, pupil: 0.3, hot: 1 }),
  stuck: pose([62, 92, 90, 91, 74], [0, 0], { ...P0, hp: -5, hr: 15, lid: 0.55, mouth: 0.32, daze: 1, weak: 1 }),
  swatBack: pose([10, 30, 48, 58, 64], [-10, -26], { ...P0, yaw: -115, hp: 8, hy: -28, lid: 0.42, sq: 0.8, pupil: 0.26, shake: 0.2, hot: 1 }),
  swatHit: pose([14, 36, 54, 64, 68], [18, 44], { ...P0, yaw: 52, hp: 6, hy: 30, lid: 0.6, sq: 0.5, mouth: 0.7, pupil: 0.3, hot: 1 }),
  swatEnd: pose([8, 26, 44, 56, 62], [4, 10], { ...P0, yaw: 62, hp: 4, hy: -20, hr: 10, lid: 0.62, sq: 0.3, mouth: 0.4, track: 0.4, sway: 0.5 }),
};
// What each act does: [when it starts (seconds into the act), the pose, how long it takes to get there, how it moves].
const SCRIPT = {
  hide: [[0, 'gone', 0.4, 'in']],
  rise: [[0, 'idle', 0.9, 'back']],
  idle: [[0, 'idle', 0.7, 'io']],
  peek: [[0, 'peek', 0.8, 'back']],
  roar: [[0, 'roar', 0.28, 'out']],
  windup: [[0, 'windup', 0.5, 'out']],
  slam: [[0, 'slam', 0.2, 'in']],
  stuck: [[0, 'stuck', 0.35, 'io']],
  retreat: [[0, 'gone', 0.85, 'io']],
  swat: [[0, 'swatBack', 0.42, 'out'], [0.42, 'swatHit', 0.3, 'io'], [0.72, 'swatEnd', 0.6, 'io']],
};
const EASE = { io: (t) => t * t * (3 - 2 * t), in: (t) => t * t * t, out: (t) => 1 - Math.pow(1 - t, 3), back: (t) => { const q = t - 1; return 1 + q * q * (2.6 * q + 1.6); } };
const J = [-1, -5, -10, -15, -22]; // a flinch: the neck jerks back

function armHead() {
  const head = grp(); head.rotation.order = 'YXZ';
  const skinM = std({ vertexColors: true, roughness: 0.42, metalness: 0, emissive: new THREE.Color('#2a1466'), emissiveIntensity: 0.16 });
  const skullCol = (x, y, z, nx, ny, nz, o) => {
    const t = smooth(-0.55, 0.7, ny * 0.75 - nz * 0.5 + 0.15);
    o.set(BELLY).lerp(C2.set(FACE), smooth(0, 0.35, t)).lerp(C2.set(BACK), smooth(0.4, 1, t));
    o.multiplyScalar(0.9 + 0.2 * noise3(x * 0.16, y * 0.16, z * 0.16));
  };
  // the skull, the rim of the eye, two blushing cheeks
  const still = [paint(put(sph(1, 30, 20), { s: [33, 29.5, 30.5] }), skullCol), paint(put(new THREE.TorusGeometry(14.7, 3.3, 6, 22), { at: [0, 5.5, 23.2] }), '#39207f')];
  for (const sx of [-1, 1]) still.push(paint(put(sph(1, 10, 6), { s: [5.6, 3.7, 1.4], rot: [0.3, sx * 0.62, 0], at: [sx * 17.5, -8.5, 23.6] }), BLUSH));
  head.add(mesh(join(still), skinM, true));
  // little fins like ears, that flap
  const fins = [-1, 1].map((sx) => {
    const g = paint(put(sph(1, 12, 8), { s: [8, 13, 2.4], at: [0, 11, 0] }), (x, y, z, nx, ny, nz, o) => { o.set(SKIN).lerp(C2.set(TEAL), smooth(8, 24, y) * 0.8); });
    const f = mesh(g, skinM); f.position.set(sx * 23, 15.5, -7); head.add(f); return f;
  });
  // the eye: white, an iris that turns to look, a glint, two lids, long lashes
  const eye = grp({ at: [0, 5.5, 20.5] }), turn = grp(); head.add(eye);
  eye.add(mesh(sph(13, 20, 14), std({ color: '#f6f0ff', roughness: 0.16, emissive: new THREE.Color('#b9a8ff'), emissiveIntensity: 0.14 })), turn);
  const iris = armIris(13.2 * Math.sin(0.74));
  turn.add(mesh(put(sph(13.2, 24, 6, 0, TAU, 0, 0.74), { rot: [Math.PI / 2, 0, 0] }), iris));
  eye.add(mesh(join([put(sph(2, 10, 8), { s: [1, 1, 0.5], at: [-4.6, 5.2, 12.2] }), put(sph(0.95, 8, 6), { s: [1, 1, 0.5], at: [3.4, -3.8, 12.7] })]), glowMat('#ffffff', 1.6, { rough: 0.2 })));
  const lidCol = (x, y, z, nx, ny, nz, o) => { o.set(SHADOW).lerp(C2.set(SKIN), smooth(1.5, 11, y)); };
  const lash = spikeGeo(9.5, 0.95, 1.15, 5, 4), upParts = [paint(sph(14.3, 22, 7, 0, TAU, 0, Math.PI / 2), lidCol), paint(put(new THREE.TorusGeometry(14.3, 0.95, 5, 20, Math.PI), { rot: [Math.PI / 2, 0, 0] }), LASH)];
  for (const d of [-56, -29, 0, 29, 56]) { const a = d * DEG; upParts.push(paint(spikeAt(lash, [Math.sin(a) * 14.3, 0.3, Math.cos(a) * 14.3], [Math.sin(a) * 1.15, 0.42, Math.cos(a)], [0, 1, 0]), LASH)); }
  const up = mesh(join(upParts), skinM), low = mesh(paint(sph(14.3, 22, 5, 0, TAU, Math.PI / 2, Math.PI / 2), (x, y, z, nx, ny, nz, o) => { o.set(FACE).lerp(C2.set(SKIN), smooth(-2, -10, y)); }), skinM);
  eye.add(up, low);
  // the mouth: lipstick. Shut it is a grumpy pout; open, a round shout with a tongue and two small teeth
  const mouth = grp({ at: [0, -15.6, 25.4], rot: [0.5, 0, 0] }), paintM = std({ vertexColors: true, roughness: 0.3 }); head.add(mouth);
  const open = mesh(join([paint(new THREE.TorusGeometry(6.2, 1.75, 6, 20), LIP), paint(put(sph(5.9, 14, 8), { s: [1, 1, 0.3], at: [0, 0, -0.6] }), '#1c0828'),
    paint(put(sph(3.3, 10, 6), { s: [1.25, 0.7, 0.5], at: [0, -2.9, 0.5] }), '#ff7fae'),
    ...[-1, 1].map((sx) => paint(put(sph(1.25, 8, 6), { s: [1, 1.5, 0.8], at: [sx * 2.3, 4, 0.7] }), '#fff8ec'))]), paintM);
  const frownC = new THREE.CatmullRomCurve3([[-7, -2.2], [-4.2, 0.4], [0, 1.2], [4.2, 0.4], [7, -2.2]].map((p) => new THREE.Vector3(p[0], p[1], 0.4)));
  const frown = mesh(paint(new THREE.TubeGeometry(frownC, 14, 1.25, 6), LIP), paintM);
  mouth.add(open, frown);
  // a tiny crown with a soft glowing jewel in it: the weak spot
  const crown = grp({ at: [0, 26.6, 9], rot: [0.3, 0, 0] }), gold = [put(new THREE.TorusGeometry(8.3, 1.45, 6, 16), { rot: [Math.PI / 2, 0, 0] })]; head.add(crown);
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * TAU, sx = Math.sin(a), cz = Math.cos(a);
    gold.push(put(new THREE.ConeGeometry(1.75, 6.4, 6), { at: [0, 3.2, 0], rot: [cz * 0.4, 0, -sx * 0.4], order: 'XZY' }).translate(sx * 8.3, 0.6, cz * 8.3), put(sph(1, 6, 4), { at: [sx * 10.6, 6.3, cz * 10.6] }));
  }
  crown.add(mesh(join(gold), std({ color: GOLD, roughness: 0.28, metalness: 0.7, emissive: new THREE.Color('#8a5a00'), emissiveIntensity: 0.3 })));
  const weakM = glowMat('#ff4fa8', 0.5, { rough: 0.15 }), weak = mesh(put(sph(7.4, 16, 10), { s: [1, 0.86, 1], at: [0, 1.6, 0] }), weakM);
  const ringM = glowMat('#fff2b0', 2.2), ring = mesh(put(new THREE.TorusGeometry(11.5, 0.8, 5, 24), { rot: [Math.PI / 2, 0, 0] }), ringM); ring.position.y = 3; ring.visible = false; crown.add(ring);
  const weakLamp = lamp('#ffd76a', 0, 96, { at: [0, 26, 0] });
  crown.add(weak, weakLamp);
  // glowing freckles
  const R = rng(41), spots = [];
  for (const [ax, ay, r] of [[-62, 34, 2.6], [-38, 52, 1.9], [-80, 8, 2.1], [62, 34, 2.6], [38, 52, 1.9], [80, 8, 2.1], [-128, 30, 3.1], [128, 30, 3.1], [-150, -6, 2.4], [150, -6, 2.4], [180, 46, 3.3], [-162, 60, 2], [162, 60, 2], [180, 8, 2.6]]) {
    const a = ax * DEG, e = ay * DEG, d = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], q = 1 / Math.hypot(d[0] / 33, d[1] / 29.5, d[2] / 30.5);
    spots.push(put(sph(r * (0.9 + R() * 0.3), 7, 5), { at: [d[0] * q, d[1] * q, d[2] * q] }));
  }
  const spotM = glowMat(TEAL, 1.5);
  head.add(mesh(join(spots), spotM));
  const face = new THREE.Object3D(); face.position.set(0, -3, 30); head.add(face);
  const skull = new THREE.Object3D(); head.add(skull);
  const weakAt = new THREE.Object3D(); weakAt.position.set(0, 4, 0); crown.add(weakAt);
  return { head, skinM, fins, eye, turn, iris, up, low, mouth, open, frown, weak, weakM, ring, weakLamp, spotM, face, skull, weakAt };
}
const C2 = new THREE.Color();

function makeArm() {
  const root = grp(), swing = grp(); root.add(swing);
  // ---- the neck: a tube of rings that is laid along a curve again every frame
  const NV = NR * (NS + 1), pos = new Float32Array(NV * 3), nor = new Float32Array(NV * 3), uv = new Float32Array(NV * 2), idx = [];
  const rad = new Float32Array(NR), SA = [], CA = [];
  for (let j = 0; j <= NS; j++) { const a = Math.PI + (j / NS) * TAU; SA.push(Math.sin(a)); CA.push(Math.cos(a)); }
  for (let i = 0; i < NR; i++) {
    const m = Math.max(0, i - 1) / (NR - 2);
    rad[i] = i === 0 ? 0 : lerp(20.5, 11.6, Math.pow(m, 0.85)) + 2.4 * smooth(0.9, 1, m);
    for (let j = 0; j <= NS; j++) { uv[(i * (NS + 1) + j) * 2] = j / NS; uv[(i * (NS + 1) + j) * 2 + 1] = m; }
    if (i < NR - 1) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + 1, c = a + NS + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); tg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); tg.setIndex(idx);
  tg.boundingBox = new THREE.Box3(); tg.boundingSphere = new THREE.Sphere();
  const skin = tubeSkin(AL), tube = mesh(tg, skin.m, true);
  swing.add(tube);
  // ---- the suckers underneath: two rows of little cups that ride on the rings
  const cup = new THREE.LatheGeometry([[1.08, 0], [0.97, 0.42], [0.72, 0.56], [0.45, 0.2], [0.001, 0.16]].map((p) => new THREE.Vector2(p[0], p[1])), 8);
  put(cup, { rot: [Math.PI / 2, 0, 0] });
  paint(cup, (x, y, z, nx, ny, nz, o) => { o.set('#4a2070').lerp(C2.set('#ffe6fa'), smooth(0.3, 0.7, Math.hypot(x, y))); });
  const suckRings = []; for (let i = 6; i < NR - 2; i += 3) suckRings.push(i);
  const suckM = std({ vertexColors: true, roughness: 0.35, emissive: new THREE.Color('#5a2a80'), emissiveIntensity: 0.12 });
  const suck = new THREE.InstancedMesh(cup, suckM, suckRings.length * 2); suck.frustumCulled = false; suck.castShadow = false; suck.receiveShadow = false;
  suck.boundingBox = tg.boundingBox; suck.boundingSphere = tg.boundingSphere;
  swing.add(suck);
  // ---- the inky pool it comes out of
  const pool = grp({ at: [0, 0.5, 0] });
  const poolM = std({ color: INK, roughness: 0.18, metalness: 0.2 }), rimM = glowMat(TEAL, 1.3);
  pool.add(mesh(put(new THREE.CircleGeometry(33, 28), { rot: [-Math.PI / 2, 0, 0] }), poolM), mesh(put(new THREE.TorusGeometry(33, 1.3, 5, 36), { rot: [Math.PI / 2, 0, 0] }), rimM));
  root.add(pool);
  // ---- the head
  const H = armHead(); swing.add(H.head);
  // ---- dizzy stars
  const stars = grp(), starM = glowMat('#ffe14d', 1.6), sg = [];
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; sg.push(put(new THREE.OctahedronGeometry(3.4, 0), { s: [1, 1.5, 0.55], rot: [0, a, 0.3] }).translate(Math.sin(a) * 27, 0, Math.cos(a) * 27), put(new THREE.OctahedronGeometry(3.4, 0), { s: [1.5, 1, 0.55], rot: [0, a, 0.3] }).translate(Math.sin(a) * 27, 0, Math.cos(a) * 27)); }
  stars.add(mesh(join(sg), starM)); stars.visible = false; swing.add(stars);

  const tint = tinter([skin.m, H.skinM, suckM], [[H.spotM, HOT], [rimM, '#ff5a3c']]);
  const cur = new Float64Array(POSE.idle), from = new Float64Array(POSE.idle), to = new Float64Array(POSE.idle), pk = [0, 0, 0, 0, 0];
  const f = { started: false, base: 'idle', act: 'idle', since: 0, step: 0, bt: 9, landed: false, boT: 9, jolt: 0, hurt: 0, flash: 0, hit: undefined, clock: Math.random() * 30, gy: 0, gp: 0, hy: 0, hpp: 0, wy: 0, wp: 0, wT: 0, blink: 0, blinkT: 2, rage: 0, pulse: 0 };
  const state = { act: 'idle', out: 1, landed: false, hidden: false, busy: false };
  const hc = new THREE.Vector3(0, 220, 0), B = [1, 0, 0], T = [0, 1, 0], N = [0, 0, 1];
  let s1 = 0, s2 = 0;
  function pitchAt(u) {
    let i = 0; while (i < 3 && u > KU[i + 1]) i++;
    const h = KU[i + 1] - KU[i], t = clamp((u - KU[i]) / h, 0, 1), y0 = pk[i], y1 = pk[i + 1];
    const m0 = i > 0 ? (pk[i + 1] - pk[i - 1]) / (KU[i + 1] - KU[i - 1]) : (y1 - y0) / h, m1 = i < 3 ? (pk[i + 2] - pk[i]) / (KU[i + 2] - KU[i]) : (y1 - y0) / h;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m1;
  }
  /** The three directions of the neck at u (0 at the ground .. 1 at the head): across, along, and belly-wards. */
  function frame(u) {
    const th = pitchAt(u) * DEG, sg2 = (s1 * 4 * u * (1 - u) + s2 * u * (2 * u - 1)) * DEG, ct = Math.cos(th), st = Math.sin(th), cs = Math.cos(sg2), ss = Math.sin(sg2);
    B[0] = cs; B[1] = -ss * ct; B[2] = -ss * st;
    T[0] = ss; T[1] = cs * ct; T[2] = cs * st;
    N[0] = 0; N[1] = -st; N[2] = ct;
  }
  const setTo = (name) => { const p = POSE[name]; for (let i = 0; i < to.length; i++) to[i] = p[i]; };
  const snap = (act) => { const sc = SCRIPT[act], p = POSE[sc[sc.length - 1][1]]; for (let i = 0; i < cur.length; i++) { const v = Number.isNaN(p[i]) ? POSE.hide[i] : p[i]; cur[i] = v; from[i] = v; to[i] = p[i]; } f.base = act; f.step = sc.length - 1; f.bt = 99; f.since = 99; f.landed = act === 'slam' || act === 'stuck'; f.boT = 9; };

  function update(s = {}, dt = 0.016) {
    dt = clamp(dt || 0, 0, 0.5);
    const rage = clamp(s.rage || 0, 0, 1), speed = 1 + 0.4 * rage;
    const act = SCRIPT[s.act] || s.act === 'hurt' ? s.act : 'idle';
    if (!f.started) { f.started = true; f.hit = s.hit; snap(SCRIPT[s.from] ? s.from : act === 'hurt' ? 'idle' : act); }
    if (s.hit !== undefined && s.hit !== f.hit) { f.hit = s.hit; f.flash = 1; f.jolt = Math.max(f.jolt, 0.45); }
    if (act === 'hurt') { if (f.act !== 'hurt') { f.flash = 1; f.jolt = 1; } } else if (act !== f.base) { f.base = act; f.since = 0; f.step = -1; f.landed = false; }
    f.act = act;
    // ---- slide from pose to pose
    f.since += dt * speed;
    const sc = SCRIPT[f.base]; let ki = 0; for (let i = 1; i < sc.length; i++) if (f.since >= sc[i][0]) ki = i;
    if (ki !== f.step) { f.step = ki; from.set(cur); setTo(sc[ki][1]); f.bt = Math.max(0, f.since - sc[ki][0]); } else f.bt += dt * speed;
    const q = clamp(f.bt / sc[ki][2], 0, 1), e = EASE[sc[ki][3]](q);
    for (let i = 0; i < cur.length; i++) if (!Number.isNaN(to[i])) cur[i] = from[i] + (to[i] - from[i]) * e;
    const done = q >= 1 && ki === sc.length - 1;
    if (f.base === 'slam' && done && !f.landed) { f.landed = true; f.boT = 0; }
    f.boT += dt;
    let out = clamp(cur[PI_.out], 0, 1);
    if (done && to[PI_.out] === 0) { for (let i = 0; i < 8; i++) { cur[i] = POSE.hide[i]; from[i] = POSE.hide[i]; } out = 0; } // gone: straighten out under the ground
    state.act = f.base; state.out = out; state.landed = f.landed && (f.base === 'slam' || f.base === 'stuck'); state.hidden = out < 0.002; state.busy = !done;
    f.jolt = ease(f.jolt, 0, 4.5, dt); f.flash = ease(f.flash, 0, 7, dt); f.hurt = ease(f.hurt, act === 'hurt' ? 1 : 0, act === 'hurt' ? 30 : 7, dt);
    f.rage = rage; f.clock += dt * (1 + 0.9 * rage);
    const hot = Math.max(rage, cur[PI_.hot]), t = f.clock, sw = cur[PI_.sway], sh = cur[PI_.shake] * (1 + 0.6 * rage) + f.jolt * 1.3, daze = cur[PI_.daze];
    const bo = f.landed && f.boT < 1.2 ? Math.exp(-f.boT * 6) * Math.sin(f.boT * 20) : 0, bu = Math.max(0, bo);
    // ---- the bends, with its swaying, shaking, bouncing and flinching on top
    pk[0] = cur[0] + f.jolt * J[0];
    pk[1] = cur[1] + f.jolt * J[1] + Math.sin(t * 0.8) * 2.5 * sw;
    pk[2] = cur[2] + f.jolt * J[2] + Math.sin(t * 0.8 + 0.9) * 3 * sw;
    pk[3] = cur[3] + f.jolt * J[3] + Math.sin(t * 0.8 + 1.8) * 3.5 * sw - bu * 9;
    pk[4] = cur[4] + f.jolt * J[4] + Math.sin(t * 0.8 + 2.6) * 4 * sw - bu * 17 + Math.sin(t * 45) * 2 * sh;
    s1 = cur[5] + Math.sin(t * 0.63 + 1) * 2 * sw + Math.sin(t * 41) * 1.6 * sh + Math.sin(t * 1.9) * 2 * daze;
    s2 = cur[6] + Math.sin(t * 0.63 - 0.4) * 5 * sw + Math.sin(t * 37 + 1) * 2.4 * sh + Math.sin(t * 1.9 - 1) * 4 * daze;
    const yaw = cur[PI_.yaw] * DEG + Math.sin(t * 43) * 0.012 * sh;
    const E = out * (AL + SINK) - SINK, Eu = Math.max(E, 0), a0 = AL - Eu;
    const under = clamp(-E / SINK, 0, 1), small = 1 - smooth(0.08, 1, under); // going under: the head sinks into the pool and dwindles away
    swing.rotation.y = yaw; swing.position.y = -under * 34; swing.visible = out > 0.002;
    const ps = smooth(0, 0.07, out); pool.visible = ps > 0.01 && s.pool !== false; pool.scale.set(ps, 1, ps);
    // ---- lay the rings along the curve
    let px = 0, py = 0, pz = 0, aPrev = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, k = 0, si = 0;
    const im = suck.instanceMatrix.array;
    for (let i = 0; i < NR; i++) {
      const a = Math.max(0, i - 1) * DS - a0, r = rad[i];
      let cx, cy, cz;
      if (a <= 0) { frame(0); const d = Math.max(a, -DEEP); cx = T[0] * d; cy = T[1] * d; cz = T[2] * d; } else {
        frame((aPrev + a) / 2 / AL);
        px += T[0] * (a - aPrev); py += T[1] * (a - aPrev); pz += T[2] * (a - aPrev); aPrev = a;
        const low = r * 0.9 * smooth(0, 30, a); if (py < low) py = low; // it lies ON the ground, never in it
        frame(a / AL); cx = px; cy = py; cz = pz;
      }
      for (let j = 0; j <= NS; j++, k += 3) {
        const dx = SA[j] * B[0] + CA[j] * N[0], dy = SA[j] * B[1] + CA[j] * N[1], dz = SA[j] * B[2] + CA[j] * N[2];
        pos[k] = cx + dx * r; pos[k + 1] = cy + dy * r; pos[k + 2] = cz + dz * r; nor[k] = dx; nor[k + 1] = dy; nor[k + 2] = dz;
      }
      if (cx - r < x0) x0 = cx - r; if (cx + r > x1) x1 = cx + r; if (cy - r < y0) y0 = cy - r; if (cy + r > y1) y1 = cy + r; if (cz - r < z0) z0 = cz - r; if (cz + r > z1) z1 = cz + r;
      if (suckRings[si] === i) {
        si++;
        for (const sd of [-1, 1]) {
          const sa = sd * 0.44, sn = Math.sin(sa), cn = Math.cos(sa), zx = sn * B[0] + cn * N[0], zy = sn * B[1] + cn * N[1], zz = sn * B[2] + cn * N[2];
          const xx = T[1] * zz - T[2] * zy, xy = T[2] * zx - T[0] * zz, xz = T[0] * zy - T[1] * zx, sc2 = a > 5 ? r * 0.35 : 0, o = ((si - 1) * 2 + (sd + 1) / 2) * 16, d = r * 0.95;
          im[o] = xx * sc2; im[o + 1] = xy * sc2; im[o + 2] = xz * sc2; im[o + 3] = 0;
          im[o + 4] = T[0] * sc2; im[o + 5] = T[1] * sc2; im[o + 6] = T[2] * sc2; im[o + 7] = 0;
          im[o + 8] = zx * sc2; im[o + 9] = zy * sc2; im[o + 10] = zz * sc2; im[o + 11] = 0;
          im[o + 12] = cx + zx * d; im[o + 13] = cy + zy * d; im[o + 14] = cz + zz * d; im[o + 15] = 1;
        }
      }
    }
    tg.attributes.position.needsUpdate = true; tg.attributes.normal.needsUpdate = true; suck.instanceMatrix.needsUpdate = true;
    tg.boundingBox.min.set(x0, y0, z0); tg.boundingBox.max.set(x1, y1, z1); tg.boundingBox.getBoundingSphere(tg.boundingSphere);
    // ---- the head sits on the end of the neck; lying down it rests on its chin
    hc.set(px + T[0] * NECK, py + T[1] * NECK, pz + T[2] * NECK);
    const rest = REST * smooth(40, 110, Eu); if (hc.y < rest) hc.y = rest;
    H.head.position.copy(hc);
    // ---- where it looks: at s.look, or about by itself
    const tr = cur[PI_.track] * (1 - f.hurt);
    let ty = 0, tp = 0;
    if (s.look) {
      const lx = s.look[0], lz = s.look[2] || 0, cy2 = Math.cos(-yaw), sy2 = Math.sin(-yaw), dx = lx * cy2 + lz * sy2 - hc.x, dz = -lx * sy2 + lz * cy2 - hc.z, dy = s.look[1] - (hc.y + swing.position.y);
      ty = clamp(Math.atan2(dx, dz) - cur[PI_.hy] * DEG, -1.1, 1.1); tp = clamp(Math.atan2(-dy, Math.hypot(dx, dz)) - cur[PI_.hp] * DEG, -0.8, 0.8);
    } else {
      f.wT -= dt * (1 + rage);
      if (f.wT <= 0) { f.wT = 0.7 + Math.random() * 1.9; f.wy = (Math.random() - 0.5) * 1.1; f.wp = (Math.random() - 0.45) * 0.5; }
      ty = f.wy; tp = f.wp;
    }
    f.gy = ease(f.gy, ty * tr, 11, dt); f.gp = ease(f.gp, tp * tr, 11, dt); f.hy = ease(f.hy, f.gy * 0.55, 3.2, dt); f.hpp = ease(f.hpp, f.gp * 0.55, 3.2, dt);
    const sgTip = s2 * DEG;
    H.head.rotation.set(cur[PI_.hp] * DEG + f.hpp - f.jolt * 0.35 - bu * 0.25, cur[PI_.hy] * DEG + f.hy, cur[PI_.hr] * DEG - sgTip * 0.5 + Math.sin(t * 39) * 0.05 * sh + Math.sin(t * 2.2) * 0.1 * daze);
    const sq = f.landed ? Math.exp(-f.boT * 9) : 0;
    H.head.scale.set((1 + 0.1 * sq) * small, (1 - 0.2 * sq) * small, (1 + 0.1 * sq) * small);
    H.turn.rotation.set(clamp(f.gp - f.hpp, -0.42, 0.42), clamp(f.gy - f.hy, -0.5, 0.5), 0);
    // ---- the face
    f.blinkT -= dt; if (f.blinkT <= 0) { f.blinkT = 2.2 + Math.random() * 3.5; f.blink = 1; }
    f.blink = Math.max(0, f.blink - dt * 7);
    const bl = Math.sin(Math.min(1, f.blink) * Math.PI) * (daze > 0.5 ? 0 : 1);
    const lid = clamp(lerp(cur[PI_.lid], 0.02, Math.max(f.hurt, bl)) + Math.sin(t * 2.6) * 0.08 * daze, 0, 1), sqz = clamp(cur[PI_.sq] + f.hurt, 0, 1);
    H.up.rotation.x = lerp(0.36, -1.16, lid); H.up.rotation.z = Math.sin(t * 1.7) * 0.12 * daze;
    H.low.rotation.x = lerp(lerp(0.36, 0.95, lid), 0.44, sqz * 0.85 * lid);
    const mo = clamp(Math.max(cur[PI_.mouth], f.hurt * 0.6) + Math.sin(t * 3.1) * 0.08 * daze + Math.sin(t * 30) * 0.05 * cur[PI_.shake], 0, 1), mk = smooth(0.03, 0.16, mo);
    H.open.visible = mk > 0.01; H.open.scale.set(lerp(1.3, 0.92, mo) * (0.6 + 0.4 * mk), lerp(0.14, 1.06, mo), 1);
    H.frown.visible = mk < 0.99; H.frown.scale.set(1 - 0.3 * mk, 1 - mk, 1); H.mouth.scale.setScalar(1 + 0.45 * smooth(0.5, 1, mo));
    for (let i = 0; i < 2; i++) H.fins[i].rotation.set(-0.25, (i ? -1 : 1) * 0.5, (i ? -1 : 1) * (0.45 + Math.sin(t * 2.4 + i) * 0.14 - 0.25 * f.hurt + 0.3 * daze));
    const u = H.iris.uniforms; u.uTime.value = t; u.uPupil.value = cur[PI_.pupil] * (1 - 0.3 * f.hurt); u.uDaze.value = daze; u.uRage.value = hot; u.uFlash.value = f.flash * 0.9;
    // ---- the weak spot, the dizzy stars, the glow
    const wk = cur[PI_.weak], beat = 0.5 + 0.5 * Math.sin(t * 9);
    H.weakM.emissiveIntensity = (0.5 + wk * (1.1 + 1.3 * beat)) * GLOW + f.flash; H.weakM.emissive.set('#ff4fa8').lerp(C2.set('#fff0a0'), wk); H.weakM.color.copy(H.weakM.emissive); H.weak.scale.setScalar(1 + wk * (0.18 + 0.14 * beat));
    const rk = (t * 1.5) % 1; H.ring.visible = wk > 0.05; H.ring.scale.setScalar(wk * (0.8 + rk * 1.1)); H.ring.material.emissiveIntensity = 2.2 * GLOW * (1 - rk);
    H.weakLamp.userData.lamp.strength = wk * (0.45 + 0.4 * beat);
    stars.visible = daze > 0.05; if (stars.visible) { stars.position.set(hc.x, hc.y + 44, hc.z); stars.rotation.y = t * 3.2; stars.scale.setScalar(daze); }
    f.pulse += dt * (1 + 0.9 * rage + 2.2 * cur[PI_.hot]); skin.u.ocTime.value = f.pulse; skin.u.ocRage.value = hot; skin.u.ocGlow.value = 1 + 0.5 * hot + f.flash;
    tint(rage, f.flash, 0.8 + 0.3 * Math.sin(t * 2.6), hot);
  }
  update({ act: 'idle', t: 0 }, 0); f.started = false;
  return { root, update, parts: { head: H.face, skull: H.skull, weak: H.weakAt, eye: H.eye, pool }, state };
}

// ==================================================================================================================
// OCTAVIA HERSELF (and the cheap far-away one)
// ==================================================================================================================
const ER = 200, EY = 560, ZS = 0.6, IRIS_A = 0.76; // the eye: its radius and height; how flat her body is front to back; how wide the iris is
const PROFILE = [[452, -50], [468, 90], [468, 250], [450, 420], [404, 585], [328, 722], [224, 824], [112, 878], [0, 894]];
const profilePts = (n) => new THREE.CatmullRomCurve3(PROFILE.map((p) => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal').getPoints(n).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
const PP = profilePts(80);
const radAt = (y) => { for (let i = 1; i < PP.length; i++) if (y <= PP[i].y) { const a = PP[i - 1], b = PP[i]; return lerp(a.x, b.x, (y - a.y) / Math.max(1e-6, b.y - a.y)); } return 0; };
const EZ = radAt(EY) * ZS - ER * 0.45;
/** A point on her body: `ang` round from the front (degrees), at height y. Returns [x, y, z, nx, ny, nz]. */
function onBody(ang, y) {
  const r = radAt(y), a = ang * DEG, x = Math.sin(a) * r, z = Math.cos(a) * r * ZS, dr = (radAt(y + 4) - radAt(y - 4)) / 8;
  const n = VD.set(x, -r * dr, z / (ZS * ZS)).normalize();
  return [x, y, z, n.x, n.y, n.z];
}
/** One tentacle of the crowd round her, standing up along y: a tapering tube and a small head with an eye. */
function tentGeo(far) {
  const nr = far ? 5 : 14, ns = far ? 5 : 8, pos = [], nrm = [], col = [], glow = [], idx = [];
  for (let k = 0; k <= nr; k++) {
    const y = k / nr, r = lerp(34, 19, Math.pow(y, 0.8)) + 5 * smooth(0.88, 1, y);
    for (let j = 0; j < ns; j++) {
      const a = (j / ns) * TAU + (far ? 0.3 : 0), sx = Math.sin(a), cz = Math.cos(a), spot = !far && k % 3 === 1 && Math.abs(sx) > 0.6 && cz < 0.5;
      pos.push(sx * r, y, cz * r); nrm.push(sx, 0, cz);
      if (spot) C.set(TEAL); else C.set(BELLY).lerp(C2.set(BACK), smooth(0.75, 0.3, cz)).multiplyScalar(0.85 + 0.15 * Math.sin(k * 1.9));
      col.push(C.r, C.g, C.b); glow.push(spot ? 0.9 : 0);
    }
  }
  for (let k = 0; k < nr; k++) for (let j = 0; j < ns; j++) { const a = k * ns + j, b = k * ns + ((j + 1) % ns), c = a + ns, d = b + ns; idx.push(a, b, c, b, d, c); }
  const tube = new THREE.BufferGeometry();
  tube.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tube.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); tube.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); tube.setAttribute('aGlowV', new THREE.Float32BufferAttribute(glow, 1)); tube.setIndex(idx);
  // the head: built in its own measures, then tucked in above y = 1 (the shader unpacks it at the tip)
  const gl = (g, v) => { g.setAttribute('aGlowV', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; };
  const hy = 30, parts = [
    gl(paint(put(sph(1, far ? 6 : 12, far ? 4 : 8), { s: [46, 41, 43], at: [0, hy, 4] }), (x, y, z, nx, ny, nz, o) => { o.set(FACE).lerp(C2.set(BACK), smooth(-0.2, 0.7, ny * 0.7 - nz * 0.6 + 0.1)); }), 0),
    gl(paint(put(sph(18, far ? 5 : 9, far ? 3 : 6), { s: [1, 1, 0.8], at: [0, hy + 6, 37] }), '#f4eeff'), 0.22),
    gl(paint(put(sph(10.5, far ? 4 : 8, far ? 2 : 5), { s: [1, 1, 0.5], at: [0, hy + 5, 49] }), TEAL), 0.9),
  ];
  if (!far) parts.push(gl(paint(put(sph(4.8, 6, 4), { s: [1, 1, 0.5], at: [0, hy + 5, 54] }), '#08031a'), 0),
    gl(paint(put(sph(19.6, 9, 4, 0, TAU, 0, Math.PI / 2), { s: [1, 1, 0.84], rot: [-0.42, 0, 0], at: [0, hy + 6, 37] }), SHADOW), 0),
    gl(paint(put(sph(1, 7, 4), { s: [9.5, 3.2, 3], rot: [0.5, 0, 0], at: [0, hy - 19, 38.5] }), LIP), 0));
  const head = join(parts), hp = head.attributes.position;
  for (let i = 0; i < hp.count; i++) hp.setY(i, 1 + hp.getY(i) / 1000);
  const tj = join([tube, head]); tj.deleteAttribute('uv');
  return tj;
}

function makeOctavia(far) {
  const root = grp(), all = grp(); root.add(all);
  const N = (hi, lo) => (far ? lo : hi);
  // ---- the body: a great soft dome
  const bodyG = put(new THREE.LatheGeometry(profilePts(N(38, 11)), N(60, 20)), { s: [1, 1, ZS] });
  paint(bodyG, (x, y, z, nx, ny, nz, o) => {
    const dy = y / 890, d = Math.hypot(x, y - EY) / ER;
    o.set('#5c38b2').lerp(C2.set('#22125a'), smooth(0.2, 0.95, dy));
    if (z < 0) o.multiplyScalar(0.8);
    else o.lerp(C2.set('#8663d8'), (1 - smooth(1.05, 2.2, d)) * 0.55);
    o.lerp(C2.set('#174f86'), smooth(0.72, 1, dy) * 0.4);
    o.multiplyScalar(0.84 + 0.3 * noise3(x * 0.011 + 3, y * 0.011, z * 0.011));
  });
  const skinM = std({ vertexColors: true, roughness: 0.5, metalness: 0, emissive: new THREE.Color('#24125c'), emissiveIntensity: 0.22 });
  const still = [bodyG];
  // the rim of the eye
  if (!far) still.push(paint(put(new THREE.TorusGeometry(ER * 0.93, 30, 8, 44), { s: [1, 1, 0.8], at: [0, EY, EZ + ER * 0.36] }), '#301a78'));
  all.add(mesh(join(still), skinM));
  // ---- the eye
  const eye = grp({ at: [0, EY, EZ] }), gaze = grp(); all.add(eye);
  eye.add(mesh(sph(ER, N(40, 14), N(26, 8)), std({ color: '#f3ecff', roughness: 0.22, emissive: new THREE.Color('#c6b6ff'), emissiveIntensity: 0.16 })), gaze);
  const IR = ER * N(1.02, 1.045), iris = galaxyIris(IR * Math.sin(IRIS_A));
  gaze.add(mesh(put(sph(IR, N(48, 16), N(8, 3), 0, TAU, 0, IRIS_A), { rot: [Math.PI / 2, 0, 0] }), iris));
  const irisAt = new THREE.Object3D(); irisAt.position.set(0, 0, IR); gaze.add(irisAt);
  // the shine on the glass of the eye
  const GR = ER * N(1.036, 1.07), shine = [[-0.4, 0.44, 0.8, 0.17], [-0.2, 0.2, 0.96, 0.06]].slice(0, N(2, 1)).map(([dx, dy, dz, w]) => {
    const g = sph(GR, N(16, 8), N(4, 2), 0, TAU, 0, w); VA.set(dx, dy, dz).normalize();
    return g.applyMatrix4(M4.makeRotationFromQuaternion(QA.setFromUnitVectors(VB.set(0, 1, 0), VA)));
  });
  const shineM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.12, 1.12, 1.2), transparent: true, opacity: 0.86, depthWrite: false });
  eye.add(mesh(join(shine), shineM));
  // heavy lids with eye shadow, eyeliner and long lashes
  const LR = ER * N(1.075, 1.11);
  const upParts = [paint(sph(LR, N(40, 16), N(12, 4), 0, TAU, 0, Math.PI / 2), (x, y, z, nx, ny, nz, o) => { o.set(SHADOW).lerp(C2.set('#5a2fae'), smooth(10, 95, y)).lerp(C2.set('#2f1a78'), smooth(80, 190, y)); })];
  if (!far) upParts.push(paint(put(new THREE.TorusGeometry(LR, 11, 6, 40, Math.PI), { rot: [Math.PI / 2, 0, 0] }), LASH));
  const lashN = N(11, 7);
  for (let i = 0; i < lashN; i++) {
    const d = lerp(-66, 66, i / (lashN - 1)), a = d * DEG, len = 118 + 44 * Math.abs(d) / 66;
    upParts.push(paint(spikeAt(spikeGeo(len, N(9.5, 11), 1.1, N(6, 4), N(6, 3)), [Math.sin(a) * LR, 2, Math.cos(a) * LR], [Math.sin(a) * 1.2, 0.36, Math.cos(a)], [0, 1, 0]), LASH));
  }
  const lowParts = [paint(sph(LR, N(40, 16), N(10, 4), 0, TAU, Math.PI / 2, Math.PI / 2), (x, y, z, nx, ny, nz, o) => { o.set('#8663d8').lerp(C2.set('#3a2187'), smooth(-12, -120, y)); })];
  if (!far) {
    lowParts.push(paint(put(new THREE.TorusGeometry(LR, 8, 6, 40, Math.PI), { rot: [Math.PI / 2, 0, 0] }), '#4a1a70'));
    for (const d of [-52, -27, 0, 27, 52]) { const a = d * DEG; lowParts.push(paint(spikeAt(spikeGeo(58, 6.5, 0.9, 5, 4), [Math.sin(a) * LR, -2, Math.cos(a) * LR], [Math.sin(a) * 1.15, -0.3, Math.cos(a)], [0, -1, 0]), LASH)); }
  }
  const up = mesh(join(upParts), skinM), low = mesh(join(lowParts), skinM);
  eye.add(up, low);
  // ---- lipstick: a grumpy pout that opens into a roar; two blushing cheeks
  const [mx, my, mz, , mny] = onBody(0, 222), mouth = grp({ at: [mx, my, mz - 6], rot: [Math.asin(clamp(-mny, -1, 1)), 0, 0] }); all.add(mouth);
  const paintM = std({ vertexColors: true, roughness: 0.3, emissive: new THREE.Color('#3a0a30'), emissiveIntensity: 0.25 });
  const openParts = [paint(new THREE.TorusGeometry(66, 17, 8, 30), LIP)];
  if (!far) openParts.push(paint(put(sph(62, 18, 10), { s: [1, 1, 0.22], at: [0, 0, -4] }), '#1c0828'), paint(put(sph(34, 12, 8), { s: [1.25, 0.7, 0.4], at: [0, -30, 4] }), '#ff7fae'),
    ...[-1, 1].map((sx) => paint(put(sph(13, 8, 6), { s: [1, 1.5, 0.7], at: [sx * 24, 42, 6] }), '#fff8ec')));
  const open = mesh(far ? paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-78, -26], [-46, 3], [0, 12], [46, 3], [78, -26]].map((p) => new THREE.Vector3(p[0], p[1], 6))), 6, 14, 4), LIP) : join(openParts), paintM); mouth.add(open);
  let frown = null, blushM = null, stars = null;
  if (!far) {
    const fc = new THREE.CatmullRomCurve3([[-78, -26], [-46, 3], [0, 12], [46, 3], [78, -26]].map((p) => new THREE.Vector3(p[0], p[1], 6)));
    frown = mesh(paint(new THREE.TubeGeometry(fc, 16, 13, 7), LIP), paintM); mouth.add(frown);
    blushM = std({ color: BLUSH, roughness: 0.6, transparent: true, opacity: 0.25, depthWrite: false, emissive: new THREE.Color('#ff4f90'), emissiveIntensity: 0.25 });
    const bl = [-1, 1].map((sx) => { const [x, y, z, nx, ny, nz] = onBody(sx * 33, 318); VA.set(nx, ny, nz); return put(sph(1, 14, 8), { s: [74, 46, 9] }).applyMatrix4(M4.makeRotationFromQuaternion(QA.setFromUnitVectors(VB.set(0, 0, 1), VA)).setPosition(x + nx * 3, y, z + nz * 3)); });
    all.add(mesh(join(bl), blushM));
  }
  // ---- the tiny tiara
  const tiara = grp({ at: [0, 868, 8], rot: [-0.16, 0, 0.07] }), gold = [], gems = [], TX = 112, TZ = 70; all.add(tiara);
  const band = []; for (let i = 0; i <= 12; i++) { const a = lerp(-1.75, 1.75, i / 12); band.push(new THREE.Vector3(Math.sin(a) * TX, 0, Math.cos(a) * TZ)); }
  gold.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(band), N(24, 8), 8.5, N(6, 4)));
  [[-1.25, 38], [-0.64, 58], [0, 92], [0.64, 58], [1.25, 38]].forEach(([a, h], i) => {
    if (far && i % 2) return;
    const x = Math.sin(a) * TX, z = Math.cos(a) * TZ;
    gold.push(put(new THREE.ConeGeometry(h * 0.27, h, N(6, 4)), { at: [x, h / 2 + 3, z] }));
    gems.push(put(far ? new THREE.OctahedronGeometry(i === 2 ? 15 : 9, 0) : sph(i === 2 ? 15 : 9, 10, 8), { at: [x, h + 8, z] }));
  });
  if (!far) gems.push(put(sph(13, 10, 8), { s: [1, 1, 0.7], at: [0, 6, TZ + 5] }));
  tiara.add(mesh(join(gold), std({ color: GOLD, roughness: 0.26, metalness: 0.7, emissive: new THREE.Color('#9a6400'), emissiveIntensity: 0.35 })));
  const gemM = glowMat('#ff5fb4', 1.5, { rough: 0.15 }); tiara.add(mesh(join(gems), gemM));
  // ---- glowing spots all over her
  const R = rng(far ? 5 : 9), spotG = far ? new THREE.OctahedronGeometry(1, 0) : sph(1, 8, 5), spotMs = [glowMat(TEAL, 1.5), glowMat('#6fd0ff', 1.3)], lists = [[], []];
  for (let n = 0, tries = 0; n < N(96, 14) && tries < 4000; tries++) {
    const ang = R() * 360 - 180, y = 70 + R() * 770, [x, , z, nx, ny, nz] = onBody(ang, y), sz = (far ? 20 : 9) + R() * R() * 22;
    if (z > 0 && Math.hypot(x, y - EY) < ER * 1.62) continue;                    // not on her face
    if (z > 0 && Math.abs(x) < 190 && y < 400) continue;                         // nor round her mouth
    if (y > 800 && z > -20) continue;                                            // nor under the tiara
    if (z < -60 && R() < 0.6) continue;                                          // fewer behind
    lists[n % 2].push([x, y, z, nx, ny, nz, sz]); n++;
  }
  const spots = lists.map((list, i) => {
    const im = new THREE.InstancedMesh(spotG, spotMs[i], Math.max(1, list.length)); im.castShadow = false; im.receiveShadow = false; im.frustumCulled = false;
    list.forEach(([x, y, z, nx, ny, nz, sz], q) => { VA.set(nx, ny, nz); im.setMatrixAt(q, M4.compose(VB.set(x, y, z), QA.setFromUnitVectors(VC.set(0, 0, 1), VA), VD.set(sz, sz, sz * 0.45))); });
    all.add(im); return im;
  });
  // ---- dozens of tentacles round and behind her
  const tn = N(32, 10), tg = tentGeo(far), tskin = tentSkin(), aT = new Float32Array(tn * 4);
  const tents = new THREE.InstancedMesh(tg, tskin.m, tn); tents.castShadow = false; tents.receiveShadow = false; tents.frustumCulled = false;
  const R2 = rng(17);
  for (let i = 0; i < tn; i++) {
    const side = i % 2 ? 1 : -1, q = (Math.floor(i / 2) + 0.5) / (tn / 2), ang = lerp(58, 172, Math.pow(q, 0.9)) * DEG, sc = lerp(0.85, 1.3, R2());
    const px = side * Math.sin(ang) * (520 + R2() * 60), pz = Math.cos(ang) * (340 + R2() * 50) - 30;
    const len = (q < 0.2 ? lerp(330, 480, R2()) : lerp(540, 800, R2()) * (i % 4 < 2 ? 1 : 0.8)) / sc;
    const tip = side * lerp(Math.abs(px) * 0.55 + 190, 700, R2() * 0.8 + 0.2), lx = (tip - px) / (len * sc);
    aT.set([len, lx, (R2() - 0.3) * 0.16, R2() * 40], i * 4);
    tents.setMatrixAt(i, M4.makeScale(sc, sc, sc).setPosition(px, -40, pz));
  }
  tg.setAttribute('aTent', new THREE.InstancedBufferAttribute(aT, 4));
  tents.boundingBox = new THREE.Box3(new THREE.Vector3(-745, -40, -420), new THREE.Vector3(745, 940, 330)); tents.boundingSphere = tents.boundingBox.getBoundingSphere(new THREE.Sphere());
  all.add(tents);
  // ---- stars that go round her head when she is beaten
  if (!far) {
    stars = grp({ at: [0, 1010, 0], rot: [0.12, 0, 0] }); const sg = [];
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; sg.push(put(new THREE.OctahedronGeometry(30, 0), { s: [1, 1.5, 0.5], rot: [0, a, 0.3] }).translate(Math.sin(a) * 230, 0, Math.cos(a) * 230), put(new THREE.OctahedronGeometry(30, 0), { s: [1.5, 1, 0.5], rot: [0, a, 0.3] }).translate(Math.sin(a) * 230, 0, Math.cos(a) * 230)); }
    stars.add(mesh(join(sg), glowMat('#ffe14d', 1.8))); stars.visible = false; all.add(stars);
  }
  const tint = tinter([skinM, tskin.m], [[spotMs[0], HOT], [spotMs[1], '#ff7a3c']]);
  const f = { act: 'idle', since: 0, roar: 0, def: 0, sink: 0, hurt: 0, jolt: 0, flash: 0, hit: undefined, first: true, clock: 0, spin: 0.6, lx: 0, ly: 0, wx: 0, wy: 0, wT: 0, blink: 0, blinkT: 3, lid: 0 };
  function update(s = {}, dt = 0.016) {
    dt = clamp(dt || 0, 0, 0.5);
    const t = s.t || 0, rage = clamp(s.rage || 0, 0, 1), act = s.act === 'roar' || s.act === 'hurt' || s.act === 'defeated' ? s.act : 'idle';
    if (f.first) { f.first = false; f.hit = s.hit; if (act === 'defeated') { f.def = 1; f.sink = 1; } if (act === 'roar') f.roar = 1; }
    if (s.hit !== undefined && s.hit !== f.hit) { f.hit = s.hit; f.flash = 1; f.jolt = Math.max(f.jolt, 0.6); }
    if (act !== f.act) { if (act === 'hurt') { f.flash = 1; f.jolt = 1; } f.act = act; f.since = 0; } else f.since += dt;
    const roaring = act === 'roar', beaten = act === 'defeated';
    f.roar = ease(f.roar, roaring ? 1 : 0, roaring ? 9 : 4, dt); f.def = ease(f.def, beaten ? 1 : 0, 1.8, dt); f.sink = ease(f.sink, beaten ? 1 : 0, beaten ? 0.5 : 1.5, dt);
    f.hurt = ease(f.hurt, act === 'hurt' ? 1 : 0, act === 'hurt' ? 14 : 5, dt); f.jolt = ease(f.jolt, 0, 3.5, dt); f.flash = ease(f.flash, 0, 6, dt);
    f.clock += dt * (1 + 1.8 * f.roar + 0.8 * rage - 0.5 * f.def); f.spin += dt * (0.13 + 0.22 * rage + 0.7 * f.roar + 3.4 * f.def);
    const dz = f.def, sk = f.roar * 0.9 + f.jolt * 1.4;
    // ---- her whole body: she breathes and sways; beaten, she tips away and sinks
    const br = 1 + Math.sin(t * 0.9) * 0.006;
    all.scale.set(br, 2 - br, br);
    all.position.set((Math.sin(t * 47) * 5 + Math.sin(t * 31) * 4) * sk, -330 * f.sink * f.sink + Math.sin(t * 53) * 3 * sk, 0);
    all.rotation.set(-0.3 * f.sink - 0.07 * f.jolt + 0.06 * f.roar + Math.sin(t * 0.5) * 0.008, 0, 0.2 * dz + Math.sin(t * 0.37) * 0.012 + Math.sin(t * 1.3) * 0.045 * dz);
    // ---- the eye
    f.blinkT -= dt; if (f.blinkT <= 0) { f.blinkT = 3.5 + Math.random() * 5; f.blink = 1; }
    f.blink = Math.max(0, f.blink - dt * 5);
    const lidK = clamp(Math.max(s.lid || 0, 0.8 * f.hurt, dz * (0.4 + 0.1 * Math.sin(t * 2.3)), Math.sin(f.blink * Math.PI) * (1 - dz)), 0, 1), wide = f.roar * (1 - dz);
    f.lid = lidK;
    const upA = lerp(lerp(-0.62, -1.02, wide), 0.3, lidK);
    up.rotation.set(upA, 0, Math.sin(t * 1.7) * 0.1 * dz); low.rotation.x = lerp(lerp(0.9, 1.06, wide), 0.3, lidK);
    let lx, ly;
    if (s.look) { lx = clamp(s.look[0], -1, 1); ly = clamp(s.look[1], -1, 1); } else {
      f.wT -= dt; if (f.wT <= 0) { f.wT = 1.2 + Math.random() * 2.6; f.wx = (Math.random() - 0.5) * 1.2; f.wy = (Math.random() - 0.6) * 0.8; }
      lx = f.wx; ly = f.wy;
    }
    lx = lerp(lx, Math.cos(t * 2.3) * 0.6, dz); ly = lerp(ly, Math.sin(t * 2.3) * 0.6, dz);
    f.lx = ease(f.lx, lx, s.look ? 9 : 5, dt); f.ly = ease(f.ly, ly, s.look ? 9 : 5, dt);
    gaze.rotation.set(-f.ly * 0.34, f.lx * 0.42, 0);
    const u = iris.uniforms; u.uTime.value = t; u.uSpin.value = f.spin; u.uDizzy.value = dz; u.uRage.value = rage; u.uFlash.value = f.flash * 0.9; u.uGlow.value = 1 + 0.3 * f.roar;
    u.uShade.value = (Math.sin(-upA) - Math.sin(f.ly * 0.34)) / Math.sin(IRIS_A);
    // ---- the mouth and the cheeks
    const mo = clamp(Math.max(f.roar, 0.5 * f.hurt, dz * (0.3 + 0.1 * Math.sin(t * 3))), 0, 1), mk = smooth(0.03, 0.16, mo);
    if (frown) { open.visible = mk > 0.01; open.scale.set(lerp(1.3, 0.95, mo) * (0.6 + 0.4 * mk), lerp(0.14, 1.1, mo), 1); frown.visible = mk < 0.99; frown.scale.set(1 - 0.3 * mk, 1 - mk, 1); }
    if (blushM) { blushM.opacity = 0.2 + 0.72 * Math.max(dz, f.hurt * 0.6); blushM.emissiveIntensity = 0.2 + 0.5 * dz; }
    if (stars) { stars.visible = dz > 0.05; stars.rotation.y = t * 2.4; stars.scale.setScalar(dz); }
    // ---- the tentacles, the spots, the colours
    tskin.u.ocTime.value = f.clock; tskin.u.ocWave.value = 1 + 1.3 * f.roar + 0.5 * rage - 0.6 * dz; tskin.u.ocDroop.value = dz; tskin.u.ocRage.value = rage; tskin.u.ocGlow.value = 1 + 0.6 * f.roar + f.flash;
    tint(rage, f.flash, 0.85 + 0.35 * Math.sin(t * 1.7) + 0.6 * f.roar);
    spotMs[1].emissiveIntensity *= (0.85 + 0.35 * Math.sin(t * 1.7 + 2.4) + 0.6 * f.roar) / (0.85 + 0.35 * Math.sin(t * 1.7) + 0.6 * f.roar);
    gemM.emissiveIntensity = (1.3 + 0.4 * Math.sin(t * 2.1)) * GLOW;
  }
  update({ act: 'idle', t: 0 }, 0); f.first = true;
  return { root, update, parts: { eye, iris: irisAt, tiara, body: all } };
}

export const MODELS = {
  octavia_arm: {
    size: [80, 260, 80], turn: 'none',
    info: { slamLen: 258, slamW: 56, headR: 34, len: AL, times: { rise: 0.9, idle: 0.7, peek: 0.8, roar: 0.28, windup: 0.5, slam: 0.2, stuck: 0.35, retreat: 0.85, hide: 0.4, swat: 1.32, swatHit: 0.6, hurt: 0.5 }, quicker: 0.4 },
    make: () => makeArm(),
  },
  octavia_body: { size: [1500, 1000, 600], turn: 'none', info: { eyeR: ER, eyeAt: [0, EY, EZ] }, make: () => makeOctavia(false) },
  octavia_far: { size: [1500, 1000, 600], turn: 'none', info: { eyeR: ER, eyeAt: [0, EY, EZ] }, make: () => makeOctavia(true) },
};
