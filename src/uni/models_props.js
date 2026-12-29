// THE SCENERY LIBRARY of Heroes of the Universes: trees, rocks, houses, machines, planets and game pieces, as chunky toys.
// Use them still with  b.prop('tree', { at: [x, y, z], ry, s, variant, solid })  (frozen and joined into big meshes: cheap),
// or alive with       b.model('windmill', { at, ry, s, variant, state: { on: 1 } })  for the ones marked LIVE.
// Every model stands on y = 0, is centred on x and z, and FACES +z. size = [wide, tall, deep] at s = 1 (a hero is 30 tall).
// `variant` (0, 1, 2...) picks another shape or colour of the same thing (a number that is too big wraps round).
// `tint` ('#rrggbb' or 0xrrggbb) recolours the ones marked (tint).
// LIVE ones still look right frozen with b.prop (they are frozen in their resting pose: off / closed / up).
//
// NATURE
//   tree        44x70x44   0 round leafy, 1 tall leafy, 2 autumn, 3 blossom, 4 twisted, 5 dead         (trunk: solid: 5)
//   pine        34x76x34   0 green, 1 snowy, 2 chubby blue-green
//   palm        50x70x50   0 leaning coconut palm, 1 bottle palm
//   bush        30x20x30   0 green, 1 berries, 2 flowers, 3 tall teal
//   flowerpatch 30x12x30   0 red, 1 yellow, 2 blue, 3 pink, 4 white
//   grasstuft   16x12x16   0 green, 1 dry yellow, 2 dark with white seed heads
//   rock        36x30x30   0 boulder, 1 flat slab, 2 spire, 3 pile, 4 mossy, 5 crystal-veined            (tint)
//   cliffchunk  120x90x60  0 massive, 1 stepped ledges, 2 two pillars and a grassy top (to wall in a valley; sunk 8 into the ground)  (tint)
//   mushroom    24x26x24   0 small red (10 tall), 1 brown (15), 2 purple, glowing dots (21), 3 giant blue (26)
//   log 40x12x14   stump 18x12x18   reeds 16x30x16   lilypad 20x3x20 (0 with a flower, 1 plain)
//   cactus      24x40x16   0 two arms, 1 barrel with a flower, 2 prickly pear
//   vine        14x60x6    HANGS from y = 60 down to y = 0: put it at (ceiling - 60 * s)
//   fern 26x18x26 (0 green, 1 with curled tips)   cycad 36x34x36   bigfern 50x80x50 (prehistoric tree fern: 0 green, 1 blue-green, drooping)
//   volcanorock 40x30x34   dark, with glowing cracks
//   bone        40x30x14   0 rib arch (you can walk under it along z), 1 long bone stuck in the ground, 2 a row of back bones
//   egg         14x18x14   0 cream with green spots, 1 blue with purple spots, 2 peach with a belt        nest 34x12x34 (0 empty, 1 with three eggs)
// TOWN
//   house       60x62x56   0 cream + red gable, 1 blue + orange pyramid roof, 2 tall yellow + purple roof, 3 round thatched cottage,
//                          4 pink flat roof with a dome, 5 stone + green roof and a dormer. The door is on +z.
//   shop        64x50x50   0 red awning, 1 teal awning + round sign, 2 bakery with a round roof (the signs are blank)
//   tower       40x110x40  0 round stone watchtower, 1 square tower with a wooden top, 2 striped lighthouse (its lantern glows)
//   barn        80x62x70   windmill 60x96x44 LIVE: the sails turn (s.speed, default 1)
//   well 26x34x26   fence 40x16x4 (0 white pickets, 1 ranch rails, 2 iron railing)   wall 60x30x10 (0 plain: top at 30; 1 castle: walk at 24, merlons to 30)
//   gatearch    70x70x14   the opening is 43 wide and 46 tall at the sides (58 in the middle)
//   bridge      80x18x36   80 long along x; THE FLAT TOP IS AT y = 10 (rails to 18): use solid: [80, 10, 30]
//   lamppost    16x44x10   0 lantern, 1 hanging ball, 2 future ring (glowing bulbs, no real lamp)
//   bench 28x14x12   barrel 14x18x14   cart 40x24x22   mailbox 10x20x10   signboard 36x30x6 (blank)
//   marketstall 48x40x30   0 fruit, 1 jars, 2 cloth      fountainsmall 44x30x44      statuehero 26x60x26
//   banner      14x50x6    0 red, 1 blue, 2 green, 3 purple (tint)
//   tent        44x34x44   0 orange ridge tent, 1 tipi, 2 round striped pavilion
//   campfire    22x22x22   LIVE: the flame flickers (s.on, default 1); it has a real lamp
//   launchpad   90x6x90    round, top at y = 6, lights round the rim
//   newsvan     28x44x58   a friendly TV-news van, nose towards +z, a dish on the roof
//   bigscreen   80x60x12   LIVE: the screen shimmers; s.on 0/1 (default 1)
//   hangar      260x120x200  hollow, open towards +z. Inside: 244 wide, 192 deep, 70 high at the walls, 120 in the middle.
//                          Walls for b.solid: x = +-126 (8 thick, 200 deep), back at z = -96 (8 thick). No floor.
//   ramp        40x30x80   a boarding ramp: its foot at z = +40 (y = 0), its top at z = -40 (y = 30). Give it steps of solid boxes.
// SCI-FI
//   futuretower 50x180x50  0 round blue, 1 three saucer floors, 2 twisted purple, 3 twin teal spires
//   futurehouse 44x40x44   0 dome, 1 capsule, 2 mushroom pod
//   hovercar    24x16x44   LIVE: bobs. 0 red racer, 1 yellow bubble, 2 blue truck (nose towards +z)
//   neonsign    30x40x6    0 star, 1 arrow (pointing +x), 2 planet, 3 lightning bolt
//   antenna 16x80x16   dish 50x50x50   pipe 60x12x12 (along x)   tank 36x44x36   solar 40x26x30
//   holo        24x44x24   LIVE: a spinning hologram planet over a projector (s.on, default 1)
//   conveyor    60x10x24   a piece along x, top at y = 9 (still: move the player yourself)
//   crystal     22x30x18   0 cyan, 1 pink, 2 green, 3 amber, 4 violet (glowing) (tint)
//   crystalcluster 44x40x40  0 cyan, 1 pink-violet, 2 green-gold (tint)
//   pylon       20x70x20   an energy pylon with a glowing tip
//   teleporter  44x50x44   LIVE: a ring pad (top at y = 4.5) with rings of light rising (s.on, default 1)
//   robotstatue 30x64x22
// SPACE AND SKY (for b.far: b.far(b.MODELS.planet.make(b.k, { variant: 2 }).root, { at, s }); they glow a little by themselves)
//   planet      200x200x200  0 rocky, 1 gas bands, 2 ringed, 3 ice, 4 lava, 5 ocean, 6 purple with a moon, 7 candy stripes (its middle is at y = 100)
//   moon        80x80x80   0 grey, 1 yellow, 2 icy with a thin ring
//   asteroid    30x30x30   0..4 lumps (grey, brown, red, dark with crystals, ice)                          (tint)
//   spacejunk   30x30x30   0 solar panel, 1 tank, 2 girder, 3 dish, 4 crate
//   station     120x80x120   cloudpuff 70x30x40 (0 round, 1 long, 2 tall) (tint)
//   galaxy      300x300x20 a glowing spiral STANDING UP, facing +z (its middle at y = 150): 0 blue, 1 gold, 2 green
//   comet       30x30x90   its head towards +z, its tail behind
// GAME PIECES
//   portalring  80x86x16   LIVE: a ring gate with a swirling middle (s.on, default 1). variant = colour: 0 cyan, 1 pink, 2 green, 3 gold, 4 violet, 5 red
//   button      20x6x20    LIVE: s.down 0/1 (it sinks and turns green)
//   lever       22x22x12   LIVE: s.on 0..1 (leans left when off, right when on)
//   chest       26x22x18   LIVE: s.open 0..1
//   key 10x22x4  LIVE: spins       powercell 14x26x14  LIVE: bobs and spins       starcore 26x30x26  LIVE: spins, pulses, has a real lamp
//   cage 40x44x40   spikes 30x10x30 (blunt)   lavapool 60x3x60 (a flat glowing disc)
//   geyser      24x70x24   LIVE: s.on 0/1 shoots a column of water 64 high
//   beacon      22x70x22   LIVE: s.on 0/1 lights the top (a real lamp and turning beams)
//   arrowsign   30x34x6    an arrow on a post pointing +x          crate2 22x22x22 (0 metal supply crate, 1 wooden)
import { THREE, TAU, clamp, lerp, ease, rng, mat, place, grp, box, ball, cyl, cone, tube, lathe, lamp, bake } from '../sky3d/kit.js';

// ---------------------------------------------------------------- colours (few of them: parts of one colour are drawn in one go)
const WOOD = '#8a5a34', WOOD_D = '#6b4426', WOOD_L = '#c59a62', STRAW = '#d9b560';
const LEAF = '#4fae4a', LEAF_L = '#86d45c', LEAF_D = '#2f8a45', PINE = '#2f8f5a';
const STONE = '#9aa0ad', STONE_D = '#737a8a', STONE_L = '#c6cad4', CLIFF = '#a39384';
const CREAM = '#f6ecd4', WHITE = '#f4f6fb', DARK = '#3a3f52', STEEL = '#aab4c6', GREY = '#8d94a6';
const RED = '#e2503f', BLUE = '#3f7fe0', YEL = '#f5c23a', TEAL = '#35b8a8', PURP = '#8a5bd6', ORANGE = '#f0893a', PINK = '#f285b4', GREEN = '#5fd070';
const GOLD = '#f5b82e', CYAN = '#5fe8ff', WATER = '#4aa8f0', BONE = '#f1ead6', PANE = '#ffdc66', NAVY = '#22408f';
const MET = { rough: 0.35, metal: 0.45 }, GLS = { rough: 0.18, metal: 0.3 }, LIT = { rough: 0.3, glow: 1.25 }, NEON = { rough: 0.3, glow: 2.2 }, BULB = { rough: 0.3, glow: 1.8 };
const CRY = [CYAN, '#ff6fd0', '#7dff8a', '#ffc24a', '#a98bff', '#ff6a5a'];
const FLAT = [Math.PI / 2, 0, 0], HALF = Math.PI / 2;

// ---------------------------------------------------------------- helpers
const GEO = new Map();
const geo = (key, f) => { let g = GEO.get(key); if (!g) { g = f(); GEO.set(key, g); } return g; };
/** A mesh of a shape made here, with the kit's rules for materials and shadows. */
function gm(g, color, o = {}) {
  const m = new THREE.Mesh(g, mat(color, o)), lit = (o.glow ?? 0) < 1.5 && (o.opacity ?? 1) > 0.6;
  m.castShadow = o.shadow !== false && lit; m.receiveShadow = o.shadow !== false;
  return place(m, o);
}
const vr = (a, n) => ((((a && a.variant) | 0) % n) + n) % n;
const tintOf = (a, c) => { const t = a && a.tint; return t == null ? c : typeof t === 'number' ? '#' + t.toString(16).padStart(6, '0') : t; };
const mixc = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const lite = (c, t = 0.3) => mixc(c, '#ffffff', t), dim = (c, t = 0.25) => mixc(c, '#000000', t);
const UP = new THREE.Vector3(0, 1, 0), VA = new THREE.Vector3();
const still = (root) => ({ root });

/** Corners that sit in the same place get the same normal, so a bumpy ball has no seam. */
function weld(g) {
  const p = g.attributes.position, n = g.attributes.normal, by = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = Math.round(p.getX(i) * 1e3) + ',' + Math.round(p.getY(i) * 1e3) + ',' + Math.round(p.getZ(i) * 1e3);
    let q = by.get(key); if (!q) { q = { x: 0, y: 0, z: 0, ids: [] }; by.set(key, q); }
    q.x += n.getX(i); q.y += n.getY(i); q.z += n.getZ(i); q.ids.push(i);
  }
  for (const q of by.values()) { const l = Math.hypot(q.x, q.y, q.z) || 1; for (const i of q.ids) n.setXYZ(i, q.x / l, q.y / l, q.z / l); }
}
/** Soft bumps over a ball: f(x, y, z) for a direction, about -1..1. The same seed gives the same bumps. */
function wobble(seed) {
  const R = rng(seed * 7919 + 13), w = [];
  for (let i = 0; i < 5; i++) w.push([R() * 2 - 1, R() * 2 - 1, R() * 2 - 1, 1.3 + R() * 2.6, R() * TAU]);
  return (x, y, z) => { let s = 0; for (const q of w) s += Math.sin((x * q[0] + y * q[1] + z * q[2]) * q[3] + q[4]); return s / 5; };
}
function lumpGeo(seed, amp, n, sq) {
  return geo(`L${seed}|${amp}|${n}|${sq}`, () => {
    const g = new THREE.SphereGeometry(1, n, Math.max(4, Math.round(n * 0.7))), p = g.attributes.position, f = wobble(seed);
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      const r = 1 + f(x, y, z) * amp * 2;
      if (sq !== 1) { x = Math.sign(x) * Math.abs(x) ** sq; y = Math.sign(y) * Math.abs(y) ** sq; z = Math.sign(z) * Math.abs(z) ** sq; }
      p.setXYZ(i, x * r, y * r, z * r);
    }
    g.computeVertexNormals(); weld(g); return g;
  });
}
const sc3 = (r, s) => (s === undefined ? [r, r, r] : typeof s === 'number' ? [r * s, r * s, r * s] : [r * s[0], r * s[1], r * s[2]]);
/** A bumpy ball of radius r (leaves, rocks, clouds). o.seed, o.amp (how bumpy), o.seg, o.sq (below 1: more like a box), o.s. */
function lump(r, color, o = {}) { return gm(lumpGeo(o.seed || 1, o.amp ?? 0.13, o.seg || 10, o.sq || 1), color, { ...o, s: sc3(r, o.s) }); }
/** A lump of rock: bumpy, with hard edges. */
const rk = (r, color, o = {}) => lump(r, color, { flat: true, amp: 0.2, seg: 7, rough: 0.85, ...o });
/** Half a ball, round side up, its flat side on y = 0. */
function dome(r, color, o = {}) { const n = o.seg || 12; return gm(geo('D' + n, () => new THREE.SphereGeometry(1, n, Math.max(3, n >> 1), 0, TAU, 0, HALF)), color, { ...o, s: sc3(r, o.s) }); }
/** A ring standing up in the x-y plane (rot: FLAT lays it down). o.arc: part of a circle, o.rseg, o.seg. */
const ring = (R, r, color, o = {}) => gm(geo(`T${R}|${r}|${o.arc || 0}|${o.rseg || 6}|${o.seg || 16}`, () => new THREE.TorusGeometry(R, r, o.rseg || 6, o.seg || 16, o.arc || TAU)), color, o);
/** A pill standing up, with few corners. */
const pill = (r, len, color, o = {}) => gm(geo(`P${r}|${len}|${o.seg || 10}`, () => new THREE.CapsuleGeometry(r, len, 3, o.seg || 10)), color, o);
/** A flat outline [[x, y], ...] made `depth` thick along z, centred on z = 0. */
function prism(pts, depth, color, o = {}) {
  const b = Math.min(o.bevel ?? 0.5, depth / 2 - 0.01);
  return gm(geo('X' + pts.join(';') + '|' + depth + '|' + b, () => {
    const e = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))), { depth: depth - b * 2, bevelEnabled: b > 0.01, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 4 });
    e.translate(0, 0, -(depth - b * 2) / 2); return e;
  }), color, o);
}
/** A straight stick from p0 to p1. o.r1: how thick at p0 (default r). */
function rod(p0, p1, r, color, o = {}) {
  const m = cyl(r, o.r1 ?? r, 1, color, { seg: 6, ...o, at: undefined, rot: undefined, s: undefined });
  VA.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); const len = VA.length() || 1;
  m.position.set((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2); m.quaternion.setFromUnitVectors(UP, VA.multiplyScalar(1 / len)); m.scale.set(1, len, 1);
  return m;
}
/** A cone pointing along `dir` (a unit direction), its foot `dist` from the middle. */
function spike(dir, r, h, dist, color, o = {}) {
  const m = cone(r, h, color, { seg: 5, ...o });
  VA.set(dir[0], dir[1], dir[2]).normalize(); m.quaternion.setFromUnitVectors(UP, VA); m.position.copy(VA).multiplyScalar(dist + h / 2);
  return m;
}
/** A leaf: L long along +x from its foot, W half as wide, arching up by `rise`, its tip hanging down by `droop`. */
function leafGeo(L, W, rise, droop) {
  return geo(`F${L}|${W}|${rise}|${droop}`, () => {
    const nu = 6, pos = [], idx = [];
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, w = W * Math.max(0, Math.sin(Math.PI * (0.06 + u * 0.94))) ** 0.6, y = rise * Math.sin(u * HALF) - droop * u * u * u;
      for (let j = -1; j <= 1; j++) pos.push(u * L, y - Math.abs(j) * w * 0.3, j * w);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 1, c = a + 3, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
}
const frond = (L, W, rise, droop, color, o = {}) => gm(leafGeo(L, W, rise, droop), color, { side: 2, rough: 0.7, ...o });
/** A round dish, open towards +y: R across, d deep. */
const bowl = (R, d, color, o = {}) => lathe([[0, 0], [R * 0.6, d * 0.35], [R, d], [R * 0.96, d * 1.04], [R * 0.55, d * 0.44], [0, d * 0.12]], color, { seg: 14, ...o });
/** A flat ring (a planet's ring) in the x-y plane. */
const flatRing = (r0, r1, color, o = {}) => gm(geo(`R${r0}|${r1}`, () => new THREE.RingGeometry(r0, r1, 36)), color, { side: 2, ...o });
/** A ball of stripes: cols from the bottom up. */
function bandBall(R, cols, o = {}) {
  const g = grp(o), n = cols.length, sub = 3;
  for (let i = 0; i < n; i++) {
    const pr = [];
    for (let j = 0; j <= sub; j++) { const an = -HALF + (Math.PI * (i + j / sub)) / n; pr.push([Math.max(0.001, Math.cos(an) * R), Math.sin(an) * R]); }
    g.add(lathe(pr, cols[i], { seg: o.seg || 24, glow: o.glow, rough: o.rough }));
  }
  return g;
}
/** Round patches on a ball of radius R (craters, lands, clouds): n of them, of the colours given. */
function spots(g, R, n, seed, cols, rmin, rmax, o = {}) {
  const q = rng(seed);
  for (let i = 0; i < n; i++) {
    const y = q() * 2 - 1, an = q() * TAU, h = Math.sqrt(1 - y * y), rc = lerp(rmin, rmax, q()), d = R - rc * (o.sink ?? 0.8);
    g.add(ball(rc, cols[i % cols.length], { seg: 10, ...o, at: [Math.cos(an) * h * d, y * d, Math.sin(an) * h * d] }));
  }
}
/** An arm of a spiral, flat in the x-y plane: from radius r0 to r1 in `turns`, w0 wide at the start. */
function spiralGeo(turns, r0, r1, w0, w1, phase, n = 40) {
  return geo(`S${turns}|${r0}|${r1}|${w0}|${w1}|${phase}|${n}`, () => {
    const pos = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, an = phase + t * turns * TAU, r = lerp(r0, r1, t), w = lerp(w0, w1, t) * Math.min(1, (1 - t) * 6 + 0.05) * 0.5, c = Math.cos(an), s = Math.sin(an);
      pos.push(c * (r - w), s * (r - w), 0, c * (r + w), s * (r + w), 0);
    }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
}
const spiral = (turns, r0, r1, w0, w1, phase, color, o = {}) => gm(spiralGeo(turns, r0, r1, w0, w1, phase), color, { side: 2, ...o });
/** Half a pipe lying along x, round side up, with its ends closed (a chest's lid, a round roof): scale it [long, high, half as deep]. */
function halfCyl(color, o = {}) {
  return gm(geo('H' + (o.seg || 10), () => { const g = new THREE.CylinderGeometry(1, 1, 1, o.seg || 10, 1, false, -HALF, Math.PI); g.rotateX(-HALF); g.rotateY(HALF); return g; }), color, { side: 2, ...o });
}
/** A lit window with a pale frame, facing +z. */
const win = (w, h, o = {}) => grp(o, box(w + 1.8, h + 1.8, 0.8, WHITE), box(w, h, 1.4, PANE, LIT));
/** A door with a knob, facing +z, its foot at y = 0. */
const door = (w, h, color, o = {}) => grp(o, box(w + 1.6, h + 0.8, 0.8, WHITE, { at: [0, h / 2 + 0.4, 0] }), box(w, h, 1.4, color, { at: [0, h / 2, 0] }), ball(0.8, GOLD, { at: [w * 0.3, h * 0.48, 1], seg: 6, ...MET }));
/** A roof with a ridge along z: w wide, h high, d long; its foot on y = 0. */
const gable = (w, h, d, color, o = {}) => prism([[-w / 2, 0], [w / 2, 0], [0, h]], d, color, { bevel: 0.8, ...o });
/** Small balls sprinkled over the top of a round shape (flowers, berries, dots). */
function sprinkle(root, n, seed, c, r, cx, cy, cz, R, sy = 1, o = {}) {
  const q = rng(seed);
  for (let i = 0; i < n; i++) { const an = q() * TAU, up = 0.2 + q() * 1.15; root.add(ball(r, c, { seg: 6, ...o, at: [cx + Math.sin(up) * Math.cos(an) * R, cy + Math.cos(up) * R * sy, cz + Math.sin(up) * Math.sin(an) * R] })); }
}
const trunk = (r0, r1, h, c = WOOD) => [cyl(r0, r1, h, c, { at: [0, h / 2, 0], seg: 8 }), cyl(r1, r1 * 1.5, 3, c, { at: [0, 1.5, 0], seg: 8 })];
/** Lumps of leaves: [x, y, z, r, colour, squash]. */
function crown(root, list, seed, amp = 0.11) { list.forEach(([x, y, z, r, c, sy], i) => root.add(lump(r, c, { at: [x, y, z], seed: seed + i, amp, s: [1, sy || 1, 1], rough: 0.8, seg: i ? 8 : 10 }))); }

const M = {};

// ================================================================ NATURE
M.tree = { size: [44, 70, 44], make(k, a) {
  const v = vr(a, 6), root = grp();
  if (v === 0) { root.add(...trunk(3.2, 5, 30)); crown(root, [[0, 46, 0, 19, LEAF], [-11, 38, 6, 11, LEAF_D], [12, 40, -4, 11, LEAF_D], [4, 56, 5, 10, LEAF_L], [-7, 53, -6, 9, LEAF_L]], 3); }
  else if (v === 1) { root.add(...trunk(2.6, 4, 40)); crown(root, [[0, 50, 0, 13, LEAF, 1.25], [1, 36, 0, 11, LEAF_D], [3, 61, 2, 7, LEAF_L]], 9); }
  else if (v === 2) { root.add(...trunk(3.2, 5, 28)); crown(root, [[0, 45, 0, 19, ORANGE], [-12, 39, 5, 11, '#d9482b'], [11, 38, -5, 12, YEL], [3, 56, -3, 10, YEL], [-6, 54, 6, 8, '#d9482b']], 14); }
  else if (v === 3) {
    root.add(...trunk(3, 4.6, 26, '#5e3b2a'), rod([0, 20, 0], [-10, 32, 2], 1.6, '#5e3b2a'), rod([0, 20, 0], [10, 33, -2], 1.6, '#5e3b2a'));
    crown(root, [[-9, 40, 0, 13, PINK], [10, 42, 2, 13, '#ffb3d1'], [0, 51, -3, 12, PINK], [0, 37, 8, 9, '#ffd6e6']], 21);
    sprinkle(root, 9, 5, '#fff6fa', 1.7, 0, 42, 0, 19, 0.85);
  } else if (v === 4) {
    root.add(tube([[0, 0, 0], [5, 12, 2], [-4, 24, -2], [3, 36, 0], [0, 46, 0]], 3.2, WOOD_D, { seg: 10 }), cyl(3.4, 5.6, 4, WOOD_D, { at: [0, 2, 0], seg: 8 }));
    root.add(tube([[-3, 24, -2], [-10, 32, 2], [-15, 42, 4]], 1.7, WOOD_D, { seg: 5 }), tube([[2, 32, 0], [9, 34, -3], [14, 38, -4]], 1.7, WOOD_D, { seg: 5 }));
    crown(root, [[0, 52, 0, 13, '#2fa58a'], [-15, 45, 4, 9, '#3cc0a0'], [14, 40, -4, 9, '#3cc0a0']], 30);
  } else {
    const C = '#8d8478', br = (pts, r) => { root.add(tube(pts, r, C, { seg: 6 }), ball(r, C, { at: pts[pts.length - 1], seg: 6 })); };
    root.add(cyl(3.2, 5.4, 4, C, { at: [0, 2, 0], seg: 8 })); br([[0, 0, 0], [2, 16, 0], [-2, 32, 1], [0, 46, 0]], 3);
    br([[-1, 26, 0], [-13, 38, 3], [-17, 50, 0]], 1.5); br([[1, 30, 0], [12, 42, -3], [18, 52, -2]], 1.5); br([[0, 45, 0], [4, 56, 4], [1, 66, 2]], 1.4); br([[-2, 34, 1], [-5, 46, -8], [-10, 54, -10]], 1.1);
  }
  return still(root);
} };

M.pine = { size: [34, 76, 34], make(k, a) {
  const v = vr(a, 3), root = grp();
  if (v < 2) {
    const rs = v ? 0.84 : 1, G = v ? '#2a7f5c' : PINE, G2 = v ? '#3a9a70' : '#3fa868';
    root.add(...trunk(2.4, 3.4, 14, WOOD_D));
    [[16, 28, 26], [12.5, 24, 43], [8.5, 22, 61]].forEach(([r, h, y], i) => {
      root.add(cone(r * rs, h, i % 2 ? G2 : G, { at: [0, y, 0], seg: 10 }));
      if (v) root.add(cone(r * rs * 0.66 + 0.5, h * 0.62, '#f4f8ff', { at: [0, y + h / 2 - h * 0.31 + 0.3, 0], seg: 10 }));
    });
  } else {
    root.add(...trunk(2.8, 3.8, 12, WOOD_D));
    [[15, 18, 20], [13, 17, 31], [10.5, 16, 42], [7.5, 15, 53]].forEach(([r, h, y], i) => root.add(cone(r, h, i % 2 ? '#3fb8a0' : '#2f9c8c', { at: [0, y, 0], seg: 10 })));
    root.add(ball(2, YEL, { at: [0, 61, 0], seg: 8 }));
  }
  return still(root);
} };

M.palm = { size: [50, 70, 50], make(k, a) {
  const v = vr(a, 2), root = grp();
  if (v === 0) {
    const f = (t) => [-8 + 12 * t * t, 56 * t, 0], C = '#b08a5c';
    for (let i = 0; i < 7; i++) { const r = lerp(4.2, 2.8, i / 6); root.add(rod(f(i / 7), f((i + 1.08) / 7), r * 1.14, i % 2 ? C : '#a07a4e', { r1: r * 0.9, seg: 8 })); }
    for (let i = 0; i < 7; i++) root.add(frond(24, 5.5, 7, 15, i % 2 ? LEAF : LEAF_D, { at: [4, 56, 0], rot: [0, (i * TAU) / 7 + 0.2, 0.3] }));
    [[6.5, 53.5, 1], [2, 53.5, 2.4], [3.6, 53, -2.4]].forEach((p) => root.add(ball(2.3, WOOD_D, { at: p, seg: 8 })));
  } else {
    root.add(lathe([[0, 0], [5, 0], [6.6, 6], [5.6, 16], [3.3, 28], [2.8, 40], [0, 41]], '#b89468', { seg: 10 }));
    [10, 20, 30].forEach((y, i) => root.add(cyl(6 - i * 1.25, 6 - i * 1.25, 1, '#a07a4e', { at: [0, y, 0], seg: 10 })));
    for (let i = 0; i < 9; i++) root.add(frond(21, 4.6, 10, 7, i % 2 ? LEAF_L : LEAF, { at: [0, 40, 0], rot: [0, (i * TAU) / 9, 0.55] }));
    [[2.6, 38, 1.5], [-2, 38, 2], [0, 37.4, -2.6]].forEach((p) => root.add(ball(1.8, ORANGE, { at: p, seg: 6 })));
  }
  return still(root);
} };

M.bush = { size: [30, 20, 30], make(k, a) {
  const v = vr(a, 4), root = grp();
  if (v === 3) { crown(root, [[0, 8, 0, 9.5, '#2fa58a', 0.9], [1, 15, 0, 6, '#3cc0a0', 0.9], [-7, 5, 3, 5.5, '#2fa58a', 0.9]], 44); return still(root); }
  const A = v === 1 ? LEAF_D : LEAF, B = v === 1 ? PINE : LEAF_D;
  crown(root, [[0, 8.6, 0, 11, A, 0.8], [-8, 6, 3, 7, B, 0.82], [8, 6.5, -2, 8, v === 1 ? LEAF : LEAF_L, 0.8]], 40 + v);
  if (v === 1) sprinkle(root, 9, 7, RED, 1.4, 0, 8, 0, 11, 0.8);
  if (v === 2) { sprinkle(root, 6, 8, PINK, 1.7, 0, 8, 0, 11.2, 0.8); sprinkle(root, 5, 9, '#fff6fa', 1.4, 0, 8, 0, 11.2, 0.8); }
  return still(root);
} };

M.flowerpatch = { size: [30, 12, 30], make(k, a) {
  const v = vr(a, 5), root = grp(), R = rng(v * 5 + 3), cols = [[RED, '#ff8a7a'], [YEL, '#ffe58a'], [BLUE, '#8fb8ff'], [PINK, '#ffc2dc'], ['#ffffff', '#fff1c0']][v];
  for (let i = 0; i < 7; i++) {
    const an = (i / 7) * TAU + R(), d = i ? 5 + R() * 7 : 0, x = Math.cos(an) * d, z = Math.sin(an) * d, h = 5 + R() * 5, c = cols[i % 2];
    root.add(cyl(0.35, 0.4, h, LEAF_D, { at: [x, h / 2, z], seg: 4 }));
    root.add(grp({ at: [x, h, z], rot: [0.35, R() * 6, 0] }, cyl(2.5, 2.1, 0.9, c, { seg: 8 }), cyl(1, 1, 1.3, v === 1 ? ORANGE : YEL, { seg: 6 })));
  }
  for (let i = 0; i < 3; i++) root.add(lump(3.4, i % 2 ? LEAF : LEAF_L, { at: [Math.cos(i * 2.1) * 6, 1, Math.sin(i * 2.1) * 6], s: [1.2, 0.4, 0.9], seed: i + 2, seg: 6 }));
  return still(root);
} };

M.grasstuft = { size: [16, 12, 16], make(k, a) {
  const v = vr(a, 3), root = grp(), R = rng(v + 31), cols = [[LEAF, LEAF_L], ['#d6c05a', '#e6d67a'], [LEAF_D, PINE]][v];
  for (let i = 0; i < 8; i++) {
    const an = (i / 8) * TAU + R(), d = i ? 2 + R() * 3.5 : 0, h = (v === 1 ? 8.5 : 6.5) + R() * 3.5, g = grp({ at: [Math.cos(an) * d, 0, Math.sin(an) * d], rot: [Math.sin(an) * 0.3 * (d / 4), 0, -Math.cos(an) * 0.3 * (d / 4)] });
    g.add(cone(1.1, h, cols[i % 2], { at: [0, h / 2, 0], seg: 4 }));
    if (v === 2 && i % 2 === 0) g.add(ball(0.9, '#fff6e0', { at: [0, h, 0], seg: 6 }));
    root.add(g);
  }
  return still(root);
} };

M.rock = { size: [36, 30, 30], make(k, a) {
  const v = vr(a, 6), root = grp(), C = tintOf(a, v === 5 ? '#5b5f78' : STONE), D = dim(C, 0.2), L = lite(C, 0.3);
  if (v === 0 || v === 4 || v === 5) {
    root.add(rk(13.5, C, { at: [0, 10.5, 0], s: [1.15, 0.82, 1], seed: 2 + v }), rk(6, D, { at: [12, 4, 6], seed: 9 }));
    if (v === 4) root.add(lump(9, LEAF, { at: [-2, 19, 0], s: [1.2, 0.36, 1.1], seed: 3 }), lump(4.5, LEAF_L, { at: [8, 15.5, 4], s: [1.1, 0.4, 1], seed: 4 }), lump(3.5, LEAF, { at: [12, 8.4, 6], s: [1.1, 0.4, 1], seed: 5 }));
    if (v === 5) [[-6, 18, 4, 0.5, 0.3], [3, 20, -3, -0.2, -0.3], [9, 14, 5, -0.9, 0.2], [-10, 11, -5, 0.9, -0.5], [0, 16, 9, 0.1, 1]].forEach(([x, y, z, rz, rx], i) => root.add(cone(3, 12 + (i % 2) * 4, i % 2 ? '#a98bff' : CYAN, { at: [x * 1.15, y + 1.5, z * 1.15], rot: [rx, 0, rz], seg: 5, flat: true, glow: 0.9, rough: 0.25 })));
  } else if (v === 1) root.add(rk(16, C, { at: [0, 4.5, 0], s: [1.1, 0.3, 0.85], seed: 6 }), rk(11, L, { at: [-2, 10.5, 1], s: [1.05, 0.3, 0.9], rot: [0, 0.6, 0], seed: 7 }), rk(5, D, { at: [12, 3, 8], s: [1, 0.6, 1], seed: 8 }));
  else if (v === 2) root.add(rk(8.5, C, { at: [0, 8, 0], s: [1, 1.15, 1], seed: 11 }), rk(6, L, { at: [1, 17, 0], s: [1, 1.4, 1], seed: 12 }), rk(3.8, C, { at: [0, 25, 0], s: [1, 1.3, 1], seed: 13 }), rk(5, D, { at: [-9, 3.5, 4], seed: 14 }), rk(4, D, { at: [9, 3, -3], seed: 15 }));
  else [[-9, 5, 2, 7, C], [6, 6, -3, 8, L], [0, 4, 8, 5, D], [-2, 14, -1, 6, C], [11, 3, 7, 4, D]].forEach(([x, y, z, r, c], i) => root.add(rk(r, c, { at: [x, y, z], s: [1, 0.85, 1], seed: 20 + i })));
  return still(root);
} };

M.cliffchunk = { size: [120, 90, 60], make(k, a) {
  const v = vr(a, 3), root = grp(), C = tintOf(a, CLIFF), D = dim(C, 0.16), L = lite(C, 0.22);
  const blk = (x, y, z, sx, sy, sz, c, seed) => root.add(rk(1, c, { at: [x, y, z], s: [sx, sy, sz], seg: 12, amp: 0.1, sq: 0.5, seed }));
  if (v === 0) { blk(0, 40, 0, 52, 44, 24, C, 3); blk(-38, 24, 6, 20, 28, 21, D, 4); blk(36, 28, 5, 22, 32, 21, D, 5); blk(4, 78, -2, 40, 9, 20, L, 6); blk(-14, 52, 12, 22, 8, 14, L, 7); }
  else if (v === 1) { blk(-34, 20, 2, 26, 24, 24, D, 8); blk(4, 34, -2, 32, 38, 24, C, 9); blk(38, 46, -6, 20, 42, 20, C, 10); blk(-34, 44, 0, 22, 5, 22, L, 11); blk(6, 72, -2, 28, 5, 22, L, 12); blk(40, 86, -6, 17, 4, 18, L, 13); }
  else { blk(-36, 42, 0, 21, 46, 24, C, 14); blk(36, 38, 0, 22, 42, 24, D, 15); blk(0, 73, 0, 56, 12, 23, C, 16); root.add(lump(1, LEAF, { at: [0, 85, 0], s: [50, 5, 20], seed: 3, amp: 0.08, seg: 12 }), lump(1, LEAF_L, { at: [-20, 87, 4], s: [18, 4, 10], seed: 5, seg: 8 })); blk(-36, 6, 12, 14, 9, 12, D, 17); }
  return still(root);
} };

M.mushroom = { size: [24, 26, 24], make(k, a) {
  const v = vr(a, 4), root = grp(), s = [0.4, 0.58, 0.8, 1][v], cap = [RED, '#c98d52', PURP, '#3f9fd0'][v], dot = ['#ffffff', CREAM, CYAN, '#ffe66a'][v], o = v >= 2 ? { glow: 1.6 } : {};
  const one = (x, z, q) => {
    const g = grp({ at: [x, 0, z], s: q });
    g.add(cyl(2.6, 3.8, 13, '#f3ead8', { at: [0, 6.5, 0], seg: 8 }), cyl(10.4, 10.4, 0.8, '#f3ead8', { at: [0, 12.6, 0], seg: 12 }), dome(11, cap, { at: [0, 12.8, 0], s: [1, 1.15, 1] }));
    for (let i = 0; i < 6; i++) { const an = i * 1.1 + 0.4, up = i ? 0.75 : 0; g.add(ball(i ? 1.7 : 2.2, dot, { at: [Math.sin(up) * Math.cos(an) * 10.6, 12.8 + Math.cos(up) * 12.4, Math.sin(up) * Math.sin(an) * 10.6], s: [1, 0.55, 1], seg: 6, ...o })); }
    return g;
  };
  root.add(one(0, 0, s));
  if (v === 3) root.add(one(-8.5, 5, 0.34));
  return still(root);
} };

M.log = { size: [40, 12, 14], make() {
  const root = grp();
  root.add(cyl(5.5, 5.5, 38, WOOD, { at: [0, 5.5, 0], rot: [0, 0, HALF], seg: 10 }), cyl(4.6, 4.6, 38.8, WOOD_L, { at: [0, 5.5, 0], rot: [0, 0, HALF], seg: 10 }), cyl(1.5, 1.9, 5, WOOD, { at: [7, 10.5, 1.5], rot: [0.3, 0, -0.3], seg: 6 }), cyl(1.2, 1.2, 0.5, WOOD_L, { at: [7.8, 12.9, 2.2], rot: [0.3, 0, -0.3], seg: 6 }), lump(4, LEAF, { at: [-8, 10.4, 0], s: [1.6, 0.35, 1], seed: 2, seg: 8 }));
  return still(root);
} };
M.stump = { size: [18, 12, 18], make() {
  const root = grp();
  root.add(cyl(6, 7.4, 10, WOOD, { at: [0, 5, 0], seg: 10 }), cyl(5.2, 5.2, 0.7, WOOD_L, { at: [0, 10.1, 0], seg: 10 }), cyl(2.4, 2.4, 0.9, WOOD, { at: [0.6, 10.1, 0.4], seg: 8 }));
  [0.5, 2.6, 4.6].forEach((an, i) => root.add(lump(3, WOOD, { at: [Math.cos(an) * 6.6, 1.6, Math.sin(an) * 6.6], s: [1.3, 0.6, 0.9], rot: [0, -an, 0], seed: i + 1, seg: 8 })));
  root.add(frond(4, 1.4, 1, 0.5, LEAF_L, { at: [3, 10.3, -2], rot: [0, 0.8, 0.45] }));
  return still(root);
} };
M.reeds = { size: [16, 30, 16], make() {
  const root = grp(), R = rng(17);
  for (let i = 0; i < 6; i++) {
    const x = (R() - 0.5) * 10, z = (R() - 0.5) * 10, h = 16 + R() * 11, g = grp({ at: [x, 0, z], rot: [(R() - 0.5) * 0.2, 0, (R() - 0.5) * 0.2] });
    g.add(cyl(0.4, 0.5, h, '#6fae4e', { at: [0, h / 2, 0], seg: 5 }), cyl(1.1, 1.1, 5, '#7a4a2a', { at: [0, h - 3.5, 0], seg: 6 }));
    root.add(g);
  }
  for (let i = 0; i < 4; i++) root.add(cone(1, 13 + i * 2, LEAF, { at: [Math.cos(i * 1.6) * 4, 7 + i, Math.sin(i * 1.6) * 4], rot: [Math.sin(i * 1.6) * 0.25, 0, -Math.cos(i * 1.6) * 0.25], seg: 4 }));
  return still(root);
} };
M.lilypad = { size: [20, 3, 20], make(k, a) {
  const v = vr(a, 2), root = grp();
  root.add(gm(geo('lily', () => new THREE.CylinderGeometry(10, 9.4, 0.8, 14, 1, false, 0.3, TAU - 0.6)), LEAF, { at: [0, 0.5, 0] }), gm(geo('lily2', () => new THREE.CylinderGeometry(6, 6, 0.3, 12, 1, false, 0.3, TAU - 0.6)), LEAF_L, { at: [0, 1, 0] }));
  if (v === 0) { for (let i = 0; i < 6; i++) root.add(cone(1.1, 3, i % 2 ? PINK : '#ffc2dc', { at: [-2 + Math.cos(i * 1.05) * 1.5, 2.2, 1 + Math.sin(i * 1.05) * 1.5], rot: [Math.sin(i * 1.05) * 0.7, 0, -Math.cos(i * 1.05) * 0.7], seg: 4 })); root.add(ball(1, YEL, { at: [-2, 2.2, 1], seg: 6 })); }
  return still(root);
} };

M.cactus = { size: [24, 40, 16], make(k, a) {
  const v = vr(a, 3), root = grp(), C = '#4fa868', CL = '#7fd08a';
  if (v === 0) {
    root.add(pill(5, 24, C, { at: [0, 17, 0] }), tube([[3, 15, 0], [9.5, 15, 0], [9.5, 25, 0]], 2.8, C, { seg: 8 }), ball(2.8, C, { at: [9.5, 25, 0], seg: 8 }), tube([[-3, 11, 0], [-9.5, 11, 0], [-9.5, 19, 0]], 2.6, C, { seg: 8 }), ball(2.6, C, { at: [-9.5, 19, 0], seg: 8 }));
    root.add(ball(1.8, PINK, { at: [0, 34.6, 0], seg: 8 }), ball(1.3, PINK, { at: [9.5, 28, 0], seg: 6 }));
    [8, 15, 22, 29].forEach((y) => root.add(cyl(5.15, 5.15, 0.7, CL, { at: [0, y, 0], seg: 10 })));
  } else if (v === 1) {
    root.add(ball(10, C, { at: [0, 9.6, 0], s: [1, 0.96, 1], seg: 12 }));
    for (let i = 0; i < 4; i++) root.add(ring(10.1, 0.55, CL, { at: [0, 9.6, 0], rot: [0, (i * Math.PI) / 4, 0], s: [1, 0.96, 1], rseg: 4, seg: 14 }));
    for (let i = 0; i < 6; i++) root.add(cone(1.5, 4, i % 2 ? PINK : '#ffc2dc', { at: [Math.cos(i * 1.05) * 2, 20.6, Math.sin(i * 1.05) * 2], rot: [Math.sin(i * 1.05) * 0.7, 0, -Math.cos(i * 1.05) * 0.7], seg: 4 }));
    root.add(ball(1.4, YEL, { at: [0, 20.4, 0], seg: 6 }));
  } else {
    [[0, 8.5, 0, 7, 0], [-6, 19.5, 0, 5.5, 0.5], [6, 20.5, 0.5, 5, -0.4], [9, 30, 0.5, 3.6, -0.2], [-10, 29, 0, 3.2, 0.5]].forEach(([x, y, z, r, rz], i) => {
      root.add(ball(r, i % 2 ? CL : C, { at: [x, y, z], s: [1, 1.2, 0.36], rot: [0, 0, rz], seg: 10 }));
      if (i) root.add(ball(1.3, PINK, { at: [x - Math.sin(rz) * r * 1.25, y + Math.cos(rz) * r * 1.25, z], seg: 6 }));
    });
  }
  return still(root);
} };

M.vine = { size: [14, 60, 6], make() {
  const root = grp(), R = rng(23), pts = [[0, 60, 0], [2.5, 48, 1], [-2.5, 36, -1], [2.5, 22, 1], [-1.5, 9, 0], [0, 1.5, 0]];
  root.add(tube(pts, 0.8, LEAF_D, { seg: 14 }), tube([[-2, 60, 0], [-4, 50, -1], [-1.5, 40, 0.5], [-4, 31, 0]], 0.6, LEAF_D, { seg: 8 }), ball(1.9, PINK, { at: [0, 1.6, 0], seg: 8 }), ball(1.3, LEAF_L, { at: [-4, 30.4, 0], seg: 6 }));
  for (let i = 0; i < 10; i++) { const t = (i + 0.5) / 10, j = Math.min(4, Math.floor(t * 5)), u = t * 5 - j, p = pts[j], q = pts[j + 1], sd = i % 2 ? 1 : -1; root.add(ball(2.4, i % 3 ? LEAF : LEAF_L, { at: [lerp(p[0], q[0], u) + sd * 2.4, lerp(p[1], q[1], u), lerp(p[2], q[2], u)], s: [1, 0.6, 0.3], rot: [0, R() - 0.5, sd * -0.6], seg: 6 })); }
  return still(root);
} };

M.fern = { size: [26, 18, 26], make(k, a) {
  const v = vr(a, 2), root = grp(), n = v ? 6 : 8;
  for (let i = 0; i < n; i++) root.add(frond(13, 3.4, 9, 5, v ? (i % 2 ? '#5fae6a' : '#3f9a5a') : i % 2 ? LEAF : LEAF_L, { at: [0, 0.6, 0], rot: [0, (i * TAU) / n, 0.4] }));
  if (v) for (let i = 0; i < 3; i++) { const an = i * 2.1 + 0.5; root.add(rod([0, 0, 0], [Math.cos(an) * 2.5, 11, Math.sin(an) * 2.5], 0.5, LEAF_L, { seg: 5 }), ring(2, 0.55, LEAF_L, { at: [Math.cos(an) * 4.4, 11.6, Math.sin(an) * 4.4], rot: [0, -an, 0], arc: 4.6, rseg: 5, seg: 10 })); }
  return still(root);
} };
M.cycad = { size: [36, 34, 36], make() {
  const root = grp();
  root.add(lathe([[0, 0], [6.5, 0], [7.4, 5], [6.2, 12], [4.6, 15], [0, 15.6]], '#7d5a3c', { seg: 8 }));
  [3.5, 7.5, 11.5].forEach((y, i) => root.add(cyl(7.3 - i * 0.6, 7.6 - i * 0.5, 1, WOOD_D, { at: [0, y, 0], seg: 8 })));
  for (let i = 0; i < 10; i++) root.add(frond(17, 3, 9, 3, i % 2 ? PINE : LEAF_D, { at: [0, 14, 0], rot: [0, (i * TAU) / 10, 0.5] }));
  root.add(cone(2.6, 8, ORANGE, { at: [0, 19, 0], seg: 8 }));
  return still(root);
} };
M.bigfern = { size: [50, 80, 50], make(k, a) {
  const v = vr(a, 2), root = grp(), H = v ? 60 : 55, A = v ? '#2f8f7c' : LEAF_D, B = v ? '#45b09a' : LEAF, T = '#5b4030';
  root.add(cyl(3.2, 4.6, H, T, { at: [0, H / 2, 0], seg: 8 }), cyl(4.6, 6.4, 3, T, { at: [0, 1.5, 0], seg: 8 }));
  for (let y = 7; y < H - 3; y += 8) root.add(cyl(4.5 - (y / H) * 1.1, 4.9 - (y / H) * 1.1, 1.4, '#6f5240', { at: [0, y, 0], seg: 8 }));
  for (let i = 0; i < 9; i++) root.add(frond(24, 6.5, 12, v ? 22 : 13, i % 2 ? A : B, { at: [0, H, 0], rot: [0, (i * TAU) / 9, 0.4] }));
  if (v) for (let i = 0; i < 6; i++) root.add(frond(16, 4.5, 6, 16, B, { at: [0, H - 5, 0], rot: [0, (i * TAU) / 6 + 0.5, 0.15] }));
  for (let i = 0; i < 3; i++) { const an = i * 2.1; root.add(rod([0, H, 0], [Math.cos(an) * 2, H + 9, Math.sin(an) * 2], 0.7, LEAF_L, { seg: 5 }), ring(2.6, 0.7, LEAF_L, { at: [Math.cos(an) * 4.4, H + 9.6, Math.sin(an) * 4.4], rot: [0, -an, 0], arc: 4.6, rseg: 5, seg: 10 })); }
  return still(root);
} };

M.volcanorock = { size: [40, 30, 34], make() {
  const root = grp(), S = [18, 13, 15], f = wobble(5), R = rng(77), pt = (an, up) => { const x = Math.sin(up) * Math.cos(an), y = Math.cos(up), z = Math.sin(up) * Math.sin(an), r = (1 + f(x, y, z) * 0.34) * 0.99; return [x * r * S[0], 12 + y * r * S[1], z * r * S[2]]; };
  root.add(rk(1, '#3a3340', { at: [0, 12, 0], s: S, seed: 5, amp: 0.17, seg: 9 }), rk(6, '#4a4252', { at: [15, 4, 8], seed: 6 }), rk(4.5, '#3a3340', { at: [-15, 3, -7], seed: 7 }));
  for (let i = 0; i < 6; i++) { let an = i * 1.05 + R(), up = 0.2 + R() * 0.3; const pts = []; for (let j = 0; j < 5; j++) { pts.push(pt(an, up)); an += (R() - 0.5) * 0.7; up += 0.22 + R() * 0.12; } root.add(tube(pts, 0.6, '#ff6a10', { seg: 7, glow: 1, rough: 0.4 })); }
  root.add(ball(3.2, '#ff6a10', { at: pt(0.4, 0.05), s: [1, 0.4, 1], seg: 8, glow: 1, rough: 0.4 }));
  return still(root);
} };

M.bone = { size: [40, 30, 14], make(k, a) {
  const v = vr(a, 3), root = grp(), O = { rough: 0.7 };
  if (v === 0) {
    [-5, 0, 5].forEach((z) => root.add(ring(15, 1.7, BONE, { at: [0, 0, z], s: [1, 1.68, 1], arc: Math.PI, rseg: 6, seg: 14, ...O })));
    root.add(cyl(2.3, 2.3, 14, BONE, { at: [0, 26, 0], rot: FLAT, seg: 8, ...O }));
    [-5, 0, 5].forEach((z) => root.add(ball(3, BONE, { at: [0, 26.4, z], s: [1, 1, 0.7], seg: 8, ...O }), ball(2.2, BONE, { at: [-15, 1, z], seg: 8, ...O }), ball(2.2, BONE, { at: [15, 1, z], seg: 8, ...O })));
  } else if (v === 1) {
    const g = grp({ at: [0, 9, 0], rot: [0, 0.3, 1.15] });
    g.add(cyl(2.1, 2.1, 26, BONE, { seg: 8, ...O }));
    [-13, 13].forEach((y) => g.add(ball(3.3, BONE, { at: [-2.2, y, 0], seg: 10, ...O }), ball(3.3, BONE, { at: [2.2, y, 0], seg: 10, ...O })));
    root.add(g);
  } else for (let i = 0; i < 6; i++) { const r = 4.6 - Math.abs(i - 1.5) * 0.55, x = -15 + i * 6; root.add(ball(r, BONE, { at: [x, r * 0.95, 0], s: [0.72, 1, 1.15], seg: 10, ...O }), cone(1.3, r * 1.3, BONE, { at: [x, r * 1.95 + r * 0.5, 0], seg: 6, ...O })); }
  return still(root);
} };

function eggParts(v, o = {}) {
  const g = grp(o), C = ['#f4ecd2', '#bfe3f2', '#f7c9a8'][v], D = [LEAF, PURP, ORANGE][v], q = rng(v + 3);
  g.add(ball(6.5, C, { at: [0, 8.6, 0], s: [1, 1.3, 1], seg: 12, rough: 0.45 }));
  for (let i = 0; i < 7; i++) { const y = q() * 1.6 - 0.8, an = q() * TAU, h = Math.sqrt(1 - y * y); g.add(ball(1.5 + q() * 0.8, D, { at: [Math.cos(an) * h * 5.3, 8.6 + y * 7.1, Math.sin(an) * h * 5.3], seg: 6, rough: 0.45 })); }
  if (v === 2) g.add(cyl(6.75, 6.75, 1.6, YEL, { at: [0, 8.2, 0], seg: 12 }));
  return g;
}
M.egg = { size: [14, 18, 14], make(k, a) { return still(eggParts(vr(a, 3))); } };
M.nest = { size: [34, 12, 34], make(k, a) {
  const v = vr(a, 2), root = grp(), R = rng(9);
  root.add(ring(11, 5, STRAW, { at: [0, 4.6, 0], rot: FLAT, s: [1, 1, 0.85], rseg: 6, seg: 14, rough: 0.9 }), cyl(9, 9, 2, '#a8823f', { at: [0, 2.4, 0], seg: 12, rough: 0.9 }));
  for (let i = 0; i < 12; i++) { const an = (i / 12) * TAU + R() * 0.3, d = 10 + R() * 4, x = Math.cos(an) * d, z = Math.sin(an) * d, y = 3 + R() * 5; root.add(rod([x - Math.sin(an) * 5, y - 1, z + Math.cos(an) * 5], [x + Math.sin(an) * 5, y + 1.5, z - Math.cos(an) * 5], 0.5, i % 2 ? WOOD : WOOD_L, { seg: 4 })); }
  if (v) root.add(eggParts(0, { at: [-3.6, 2.6, 1.5], s: 0.52, rot: [0.2, 0, 0.25] }), eggParts(1, { at: [3.6, 2.6, 2], s: 0.52, rot: [0.1, 0, -0.3] }), eggParts(2, { at: [0, 2.8, -3.4], s: 0.52, rot: [-0.25, 0, 0] }));
  return still(root);
} };

// ================================================================ TOWN
const sideWin = (x, y, z, w = 7, h = 8) => win(w, h, { at: [x, y, z], rot: [0, x > 0 ? HALF : -HALF, 0] });
M.house = { size: [60, 62, 56], make(k, a) {
  const v = vr(a, 6), root = grp();
  if (v === 0) {
    root.add(box(46, 30, 40, CREAM, { at: [0, 15, 0], r: 1.5 }), gable(54, 23, 46, RED, { at: [0, 29.5, 0] }), box(6, 13, 6, STONE, { at: [14, 46, -8] }), box(7.5, 2, 7.5, STONE_D, { at: [14, 53, -8] }));
    root.add(door(9, 15, WOOD, { at: [0, 0, 20.2] }), win(8, 8, { at: [-14, 17, 20.2] }), win(8, 8, { at: [14, 17, 20.2] }), cyl(3, 3, 1.2, PANE, { at: [0, 39, 22.6], rot: FLAT, seg: 10, ...LIT }), box(13, 1.5, 5, STONE_L, { at: [0, 0.75, 23] }), sideWin(23.2, 17, 0), sideWin(-23.2, 17, 0));
  } else if (v === 1) {
    root.add(box(44, 28, 44, '#9fcdee', { at: [0, 14, 0], r: 1.5 }), cone(36, 22, ORANGE, { at: [0, 39, 0], rot: [0, Math.PI / 4, 0], seg: 4 }), box(47, 2, 47, WHITE, { at: [0, 28, 0] }));
    root.add(door(9, 15, TEAL, { at: [-9, 0, 22.2] }), win(10, 9, { at: [10, 16, 22.2] }), box(12, 2.4, 3, WOOD, { at: [10, 9.6, 23.4] }), sideWin(22.2, 16, 0, 9, 9), sideWin(-22.2, 16, 0, 9, 9), box(11, 1.5, 4, STONE_L, { at: [-9, 0.75, 24.5] }));
    [6, 10, 14].forEach((x, i) => root.add(ball(1.5, [RED, YEL, PINK][i], { at: [x, 11.6, 23.6], seg: 6 })));
  } else if (v === 2) {
    root.add(box(34, 44, 34, '#f7dc8a', { at: [0, 22, 0], r: 1.5 }), gable(41, 17, 39, PURP, { at: [0, 43.5, 0] }), box(5, 12, 5, STONE, { at: [-10, 54, -8] }), box(36, 1.6, 36, WOOD_L, { at: [0, 22, 0] }));
    root.add(door(9, 14, RED, { at: [0, 0, 17.2] }), win(7, 8, { at: [-9, 33, 17.2] }), win(7, 8, { at: [9, 33, 17.2] }), win(6, 6, { at: [-10.5, 13, 17.2] }), win(6, 6, { at: [10.5, 13, 17.2] }), sideWin(17.2, 33, 0), sideWin(-17.2, 33, 0), box(11, 1.5, 4, STONE_L, { at: [0, 0.75, 19.5] }), box(14, 1, 5, WOOD, { at: [0, 26.4, 19] }), box(14, 4, 0.8, WOOD_L, { at: [0, 28.6, 21.2] }));
  } else if (v === 3) {
    root.add(cyl(22, 22, 26, '#f3ead8', { at: [0, 13, 0], seg: 14 }), cone(29, 26, STRAW, { at: [0, 38.5, 0], seg: 14, rough: 0.9 }), cone(14, 13, '#c9a34f', { at: [0, 45.6, 0], seg: 14, rough: 0.9 }), ball(2.2, WOOD, { at: [0, 52, 0], seg: 8 }));
    root.add(door(9, 15, WOOD, { at: [0, 0, 21.6] }), box(11, 1.5, 4, STONE_L, { at: [0, 0.75, 24] }));
    [0.85, -0.85, 2.3, -2.3].forEach((an) => root.add(grp({ at: [Math.sin(an) * 21.8, 15, Math.cos(an) * 21.8], rot: [0, an, 0] }, cyl(4.4, 4.4, 0.8, WHITE, { rot: FLAT, seg: 10 }), cyl(3.4, 3.4, 1.4, PANE, { rot: FLAT, seg: 10, ...LIT }))));
  } else if (v === 4) {
    root.add(box(48, 30, 40, '#f5b7b0', { at: [0, 15, 0], r: 1.5 }), box(52, 4, 44, WHITE, { at: [0, 31, 0] }), box(18, 13, 16, '#f5b7b0', { at: [-10, 39.5, -6] }), dome(9.5, TEAL, { at: [-10, 46, -6] }), ball(1.3, GOLD, { at: [-10, 56, -6], seg: 6, ...MET }));
    root.add(door(9, 15, BLUE, { at: [10, 0, 20.2] }), win(9, 9, { at: [-11, 17, 20.2] }), box(14, 1, 9, RED, { at: [10, 19, 24], rot: [0.4, 0, 0] }), sideWin(24.2, 17, 0), sideWin(-24.2, 17, 0), win(5, 6, { at: [-10, 40, 2.2] }), box(11, 1.5, 4, STONE_L, { at: [10, 0.75, 22.5] }));
    root.add(cyl(3, 2.4, 4, ORANGE, { at: [14, 35, 8], seg: 8 }), lump(4, LEAF, { at: [14, 40, 8], seed: 3, seg: 8 }));
  } else {
    root.add(box(50, 26, 38, STONE_L, { at: [0, 13, 0], r: 1.5 }), gable(46, 22, 57, '#4f9a6a', { at: [0, 25.5, 0], rot: [0, HALF, 0] }), box(6, 14, 6, STONE_D, { at: [-17, 42, -6] }));
    root.add(box(13, 9, 10, STONE_L, { at: [10, 33, 14] }), gable(15, 6.5, 12, '#4f9a6a', { at: [10, 37.4, 14.5] }), win(6, 6, { at: [10, 33, 19.2] }));
    root.add(door(9, 15, RED, { at: [-8, 0, 19.2] }), win(8, 8, { at: [10, 15, 19.2] }), win(6, 7, { at: [-19.5, 15, 19.2] }), sideWin(25.2, 15, 0), sideWin(-25.2, 15, 0), box(11, 1.5, 4, STONE, { at: [-8, 0.75, 21.5] }));
    [[-22, 5, 19.4], [20, 22, 19.4], [-2, 21, 19.4], [22, 6, 19.4]].forEach(([x, y, z], i) => root.add(box(6, 3, 1, i % 2 ? STONE : STONE_D, { at: [x, y, z] })));
  }
  return still(root);
} };

M.shop = { size: [64, 50, 50], make(k, a) {
  const v = vr(a, 3), root = grp(), W = [CREAM, '#fff4dc', '#f6d7a8'][v], A = [RED, TEAL, ORANGE][v], B = v === 2 ? '#ffe58a' : WHITE;
  root.add(box(56, 34, 40, W, { at: [0, 17, 0], r: 1.5 }), win(22, 14, { at: [-12, 17, 20.2] }), door(10, 17, v === 1 ? BLUE : TEAL, { at: [16, 0, 20.2] }), box(13, 1.5, 5, STONE_L, { at: [16, 0.75, 22.5] }), box(26, 2, 3, WOOD, { at: [-12, 8.4, 21.4] }));
  for (let i = 0; i < 7; i++) root.add(box(8, 1.2, 13, i % 2 ? B : A, { at: [-24 + i * 8, 28.5, 25], rot: [0.5, 0, 0] }), box(8, 3, 1, i % 2 ? B : A, { at: [-24 + i * 8, 24.2, 30.6] }));
  if (v === 2) root.add(halfCyl(A, { at: [0, 34, 0], s: [57, 12, 20.5], seg: 12 }), cyl(8, 8, 2, B, { at: [0, 41, 20], rot: FLAT, seg: 12 }), cyl(6, 6, 2.6, '#c98d52', { at: [0, 41, 20], rot: FLAT, seg: 12 }));
  else {
    root.add(box(60, 4, 44, v ? TEAL : STONE_L, { at: [0, 36, 0] }));
    if (v === 0) root.add(box(38, 11, 2, WOOD, { at: [0, 44, 16] }), box(34, 7.5, 2.6, '#fff4dc', { at: [0, 44, 16] }), box(2, 5, 2, WOOD_D, { at: [-14, 38.5, 15] }), box(2, 5, 2, WOOD_D, { at: [14, 38.5, 15] }));
    else root.add(cyl(10, 10, 2, WHITE, { at: [0, 47, 16], rot: FLAT, seg: 14 }), cyl(8, 8, 2.6, PINK, { at: [0, 47, 16], rot: FLAT, seg: 14 }), box(3, 4, 2, DARK, { at: [0, 38, 15.6] }));
  }
  return still(root);
} };

M.tower = { size: [40, 110, 40], make(k, a) {
  const v = vr(a, 3), root = grp();
  if (v === 0) {
    root.add(cyl(13, 15.5, 76, STONE_L, { at: [0, 38, 0], seg: 12 }), cyl(17, 14, 6, STONE, { at: [0, 79, 0], seg: 12 }), cyl(10, 10, 10, STONE_L, { at: [0, 87, 0], seg: 12 }), cone(13, 17, RED, { at: [0, 100.5, 0], seg: 12 }), ball(1.4, GOLD, { at: [0, 109.6, 0], seg: 6, ...MET }));
    for (let i = 0; i < 8; i++) root.add(box(5.5, 6, 4, STONE, { at: [Math.sin(i * 0.785) * 15, 85, Math.cos(i * 0.785) * 15], rot: [0, i * 0.785, 0] }));
    root.add(door(9, 15, WOOD, { at: [0, 0, 15] }), win(4, 8, { at: [0, 36, 14.2] }), win(4, 8, { at: [0, 60, 13.4] }));
    [[8, 24], [-9, 46], [7, 66], [-6, 14]].forEach(([x, y]) => root.add(box(5, 3, 2, STONE, { at: [x, y, Math.sqrt(Math.max(0, (15.2 - y * 0.03) ** 2 - x * x)) - 0.6], rot: [0, x / 15, 0] })));
  } else if (v === 1) {
    root.add(box(24, 70, 24, '#f3ead8', { at: [0, 35, 0], r: 1 }), box(31, 13, 31, WOOD, { at: [0, 76.5, 0], r: 1 }), cone(24, 19, BLUE, { at: [0, 92.5, 0], rot: [0, Math.PI / 4, 0], seg: 4 }), box(28, 2, 28, WOOD_D, { at: [0, 70, 0] }), ball(1.5, GOLD, { at: [0, 102.6, 0], seg: 6, ...MET }));
    root.add(door(9, 15, RED, { at: [0, 0, 12.2] }), win(6, 8, { at: [0, 34, 12.2] }), win(6, 8, { at: [0, 54, 12.2] }), win(9, 6, { at: [0, 77, 15.7] }), sideWin(15.7, 77, 0, 9, 6), sideWin(-15.7, 77, 0, 9, 6));
  } else {
    for (let i = 0; i < 5; i++) root.add(cyl(13.8 - i * 1.2, 15 - i * 1.2, 14, i % 2 ? WHITE : RED, { at: [0, 7 + i * 14, 0], seg: 12 }));
    root.add(cyl(12.5, 12.5, 2, DARK, { at: [0, 71, 0], seg: 12 }), cyl(6.5, 6.5, 12, PANE, { at: [0, 78, 0], seg: 10, ...BULB }), cone(9.5, 10, RED, { at: [0, 89, 0], seg: 12 }), ball(1.5, GOLD, { at: [0, 94.6, 0], seg: 6, ...MET }), door(8, 13, WOOD, { at: [0, 0, 14.6] }), win(4, 6, { at: [0, 38, 12.6] }));
    for (let i = 0; i < 6; i++) root.add(rod([Math.sin(i * 1.047) * 11.5, 72, Math.cos(i * 1.047) * 11.5], [Math.sin(i * 1.047) * 11.5, 77, Math.cos(i * 1.047) * 11.5], 0.5, DARK, { seg: 4 }));
    root.add(ring(11.5, 0.5, DARK, { at: [0, 77, 0], rot: FLAT, rseg: 4, seg: 12 }));
  }
  return still(root);
} };

M.barn = { size: [80, 62, 70], make() {
  const root = grp(), BR = '#c8473a', G = [[-36, 0], [36, 0], [30, 13], [14, 26], [-14, 26], [-30, 13]];
  root.add(box(64, 30, 60, BR, { at: [0, 15, 0], r: 1 }), prism(G, 66, '#6f4a3c', { at: [0, 29.5, 0], bevel: 0.8 }), prism(G.map(([x, y]) => [x * 0.9, y * 0.9]), 61, BR, { at: [0, 29.5, 0], bevel: 0.3 }));
  root.add(box(24, 22, 1, WHITE, { at: [0, 11, 30.2] }), box(21, 19.5, 1.4, BR, { at: [0, 10.5, 30.2] }), box(1, 21, 1.8, WHITE, { at: [0, 10.5, 30.2] }));
  [-5.3, 5.3].forEach((x) => root.add(box(13.5, 1.2, 1.8, WHITE, { at: [x, 10.5, 30.3], rot: [0, 0, 1.03] }), box(13.5, 1.2, 1.8, WHITE, { at: [x, 10.5, 30.3], rot: [0, 0, -1.03] })));
  root.add(win(8, 8, { at: [0, 41, 30.6] }), box(3, 30, 1, WHITE, { at: [-31, 15, 30.2] }), box(3, 30, 1, WHITE, { at: [31, 15, 30.2] }), sideWin(32.2, 16, -12), sideWin(-32.2, 16, -12), sideWin(32.2, 16, 12), sideWin(-32.2, 16, 12));
  return still(root);
} };

M.windmill = { size: [60, 96, 44], make() {
  const root = grp(), st = grp(), sails = grp({ at: [0, 62, 15.5] });
  st.add(cyl(10, 15, 60, '#f3ead8', { at: [0, 30, 0], seg: 12 }), cone(13.5, 14, RED, { at: [0, 67, 0], seg: 12 }), cyl(1.6, 1.6, 8, WOOD_D, { at: [0, 62, 12], rot: FLAT, seg: 8 }), cyl(16.5, 16.5, 2, STONE, { at: [0, 1, 0], seg: 12 }));
  st.add(door(9, 15, WOOD, { at: [0, 0, 14.4] }), win(5, 7, { at: [0, 34, 12.6] }), cyl(3, 3, 1.2, PANE, { at: [0, 50, 11.4], rot: FLAT, seg: 10, ...LIT }));
  for (let i = 0; i < 4; i++) sails.add(grp({ rot: [0, 0, i * HALF] }, box(1.4, 28, 1.2, WOOD_D, { at: [0, 14, 0] }), box(9.5, 21, 0.6, '#fbf3df', { at: [5.2, 16.5, 0] }), box(9.5, 0.8, 1, WOOD, { at: [5.2, 9.5, 0.2] }), box(9.5, 0.8, 1, WOOD, { at: [5.2, 16.5, 0.2] }), box(9.5, 0.8, 1, WOOD, { at: [5.2, 23.5, 0.2] })));
  sails.add(cyl(2.6, 2.6, 2.4, RED, { rot: FLAT, seg: 8 }));
  bake(st); bake(sails); root.add(st, sails);
  return { root, update(s, dt) { sails.rotation.z = -(s.t || 0) * 0.8 * (s.speed ?? 1); } };
} };

M.well = { size: [26, 34, 26], make() {
  const root = grp();
  root.add(cyl(10, 10.6, 10, STONE, { at: [0, 5, 0], seg: 12 }), ring(9.2, 1.5, STONE_L, { at: [0, 10, 0], rot: FLAT, rseg: 6, seg: 12 }), cyl(8, 8, 0.6, WATER, { at: [0, 9.9, 0], seg: 12, rough: 0.2 }));
  root.add(box(2, 26, 2, WOOD, { at: [-9.6, 13, 0] }), box(2, 26, 2, WOOD, { at: [9.6, 13, 0] }), gable(26, 7, 17, RED, { at: [0, 26, 0] }), cyl(1, 1, 22, WOOD_D, { at: [0, 21.5, 0], rot: [0, 0, HALF], seg: 6 }), cyl(0.3, 0.3, 6, CREAM, { at: [2, 18.5, 0], seg: 4 }), cyl(2.6, 2.1, 4, WOOD_L, { at: [2, 14, 0], seg: 8 }));
  return still(root);
} };

M.fence = { size: [40, 16, 4], make(k, a) {
  const v = vr(a, 3), root = grp();
  if (v === 0) { for (let i = 0; i < 8; i++) root.add(box(3.2, 13, 1, WHITE, { at: [-17.5 + i * 5, 6.5, 0.3] }), cone(2.26, 2.4, WHITE, { at: [-17.5 + i * 5, 14.2, 0.3], rot: [0, Math.PI / 4, 0], s: [1, 1, 0.32], seg: 4 })); root.add(box(40, 1.6, 0.9, '#e6dfcf', { at: [0, 4.5, -0.5] }), box(40, 1.6, 0.9, '#e6dfcf', { at: [0, 10.5, -0.5] })); }
  else if (v === 1) root.add(cyl(1.6, 1.9, 16, WOOD, { at: [-17, 8, 0], seg: 6 }), cyl(1.6, 1.9, 16, WOOD, { at: [17, 8, 0], seg: 6 }), cyl(1.1, 1.1, 40, WOOD_L, { at: [0, 6, 0], rot: [0, 0, HALF], seg: 6 }), cyl(1.1, 1.1, 40, WOOD_L, { at: [0, 12, 0], rot: [0, 0, HALF], seg: 6 }));
  else {
    [-18.6, 18.6].forEach((x) => root.add(box(2.6, 14, 2.6, DARK, { at: [x, 7, 0] }), ball(1.6, GOLD, { at: [x, 15, 0], seg: 8, ...MET })));
    root.add(box(36, 1, 1, DARK, { at: [0, 3, 0] }), box(36, 1, 1, DARK, { at: [0, 12, 0] }));
    for (let i = 0; i < 8; i++) root.add(cyl(0.5, 0.5, 11, DARK, { at: [-14 + i * 4, 8.2, 0], seg: 5 }), cone(0.8, 1.6, GOLD, { at: [-14 + i * 4, 14.4, 0], seg: 5, ...MET }));
  }
  return still(root);
} };

M.wall = { size: [60, 30, 10], make(k, a) {
  const v = vr(a, 2), root = grp(), R = rng(v + 4), H = v ? 24 : 26;
  root.add(box(60, H, 9, STONE, { at: [0, H / 2, 0] }));
  if (v) [-26.5, -13.25, 0, 13.25, 26.5].forEach((x) => root.add(box(7, 6, 9, STONE, { at: [x, 27, 0] }), box(7.6, 1, 9.6, STONE_L, { at: [x, 29.6, 0] })));
  else root.add(box(60, 4, 10.6, STONE_L, { at: [0, 28, 0], r: 0.8 }));
  for (let i = 0; i < 9; i++) { const x = -25 + (i % 5) * 12 + R() * 4, y = 3 + Math.floor(R() * 5) * 4.2; root.add(box(7.5, 3.6, 9.7, i % 2 ? STONE_D : STONE_L, { at: [x, y, 0] })); }
  return still(root);
} };

M.gatearch = { size: [70, 70, 14], make() {
  const root = grp();
  [-28, 28].forEach((x) => root.add(box(13, 46, 13, STONE_L, { at: [x, 23, 0] }), box(15, 3, 14, STONE, { at: [x, 2, 0] }), box(15, 3, 14, STONE, { at: [x, 46, 0] }), box(4, 5, 1.6, PANE, { at: [x, 34, 6.6], ...BULB }), box(5.4, 1.2, 2.4, DARK, { at: [x, 37, 6.6] }), box(5.4, 1.2, 2.4, DARK, { at: [x, 31, 6.6] })));
  root.add(ring(28, 6, STONE, { at: [0, 46, 0], s: [1, 0.6, 1], arc: Math.PI, rseg: 6, seg: 14, flat: true }), box(9, 10, 13.6, STONE_L, { at: [0, 63.5, 0] }), ball(2.4, GOLD, { at: [0, 69.6, 0], seg: 8, ...MET }));
  return still(root);
} };

M.bridge = { size: [80, 18, 36], make() {
  const root = grp();
  root.add(box(80, 4, 30, STONE_L, { at: [0, 8, 0] }), box(8, 6.4, 28, STONE_D, { at: [-27, 3.2, 0] }), box(8, 6.4, 28, STONE_D, { at: [27, 3.2, 0] }));
  [-14.2, 14.2].forEach((z) => {
    root.add(ring(23, 2.6, STONE, { at: [0, 0, z], s: [1, 0.27, 1], arc: Math.PI, rseg: 5, seg: 12 }), box(78, 2, 2.4, STONE_L, { at: [0, 16.6, z] }), box(80, 1.2, 3, STONE, { at: [0, 9.6, z] }));
    [-37, -18.5, 0, 18.5, 37].forEach((x) => root.add(box(3, 8, 3, STONE, { at: [x, 14, z] })));
  });
  for (let i = 0; i < 9; i++) root.add(box(0.6, 0.3, 24, STONE, { at: [-36 + i * 9, 10, 0] }));
  return still(root);
} };

M.lamppost = { size: [16, 44, 10], make(k, a) {
  const v = vr(a, 3), root = grp();
  if (v === 0) root.add(cyl(2.4, 3, 3, DARK, { at: [0, 1.5, 0], seg: 8 }), cyl(0.9, 1.2, 33, DARK, { at: [0, 19, 0], seg: 6 }), box(6.4, 1, 6.4, DARK, { at: [0, 35.4, 0] }), box(5, 6, 5, PANE, { at: [0, 38.8, 0], ...BULB }), cone(4.8, 3.2, DARK, { at: [0, 43.2, 0], rot: [0, Math.PI / 4, 0], seg: 4 }));
  else if (v === 1) root.add(cyl(2.4, 3, 3, WOOD_D, { at: [0, 1.5, 0], seg: 8 }), cyl(0.9, 1.2, 38, WOOD_D, { at: [0, 21, 0], seg: 6 }), tube([[0, 38, 0], [0.4, 42.4, 0], [4.6, 42.6, 0], [6, 39, 0]], 0.7, WOOD_D, { seg: 8 }), ball(3, '#fff0b0', { at: [6, 35.4, 0], seg: 10, ...BULB }), cyl(1.4, 1.4, 1, DARK, { at: [6, 38.6, 0], seg: 6 }));
  else root.add(cyl(3, 3.6, 2, GREY, { at: [0, 1, 0], seg: 8 }), cyl(1.1, 1.6, 36, WHITE, { at: [0, 20, 0], seg: 8 }), ring(4.4, 1, CYAN, { at: [0, 39.5, 0], rseg: 6, seg: 14, ...NEON }), box(0.8, 12, 1.8, CYAN, { at: [0, 20, 1], ...NEON }), ball(1.3, WHITE, { at: [0, 38.4, 0], seg: 6 }));
  return still(root);
} };

M.bench = { size: [28, 14, 12], make() {
  const root = grp();
  [-2.8, 0, 2.8].forEach((z) => root.add(box(28, 1.2, 2.4, WOOD_L, { at: [0, 6.2, z + 0.6] })));
  root.add(box(28, 2.2, 1.2, WOOD_L, { at: [0, 9.6, -4.2], rot: [-0.15, 0, 0] }), box(28, 2.2, 1.2, WOOD_L, { at: [0, 12.6, -4.7], rot: [-0.15, 0, 0] }));
  [-11.5, 11.5].forEach((x) => root.add(box(1.6, 5.6, 9, DARK, { at: [x, 2.8, 0.6] }), box(1.6, 9, 1.4, DARK, { at: [x, 9.8, -4.2], rot: [-0.15, 0, 0] }), box(1.6, 1.2, 8, DARK, { at: [x, 9.4, 0.4] })));
  return still(root);
} };
M.barrel = { size: [14, 18, 14], make() {
  const root = grp();
  root.add(lathe([[0, 0], [5, 0], [6.5, 5], [6.9, 9], [6.5, 13], [5, 18], [0, 18]], WOOD, { seg: 10 }), cyl(6.75, 6.55, 1.3, GREY, { at: [0, 4.5, 0], seg: 10, ...MET }), cyl(6.55, 6.75, 1.3, GREY, { at: [0, 13.5, 0], seg: 10, ...MET }), cyl(4.4, 4.4, 0.5, WOOD_L, { at: [0, 18, 0], seg: 10 }));
  return still(root);
} };
M.cart = { size: [40, 24, 22], make() {
  const root = grp();
  root.add(box(26, 2, 16, WOOD_L, { at: [-4, 9.6, 0] }), box(26, 7, 1.4, WOOD, { at: [-4, 13.4, 7.6] }), box(26, 7, 1.4, WOOD, { at: [-4, 13.4, -7.6] }), box(1.4, 7, 16, WOOD, { at: [-16.4, 13.4, 0] }), box(1.4, 7, 16, WOOD, { at: [8.4, 13.4, 0] }));
  [-9.6, 9.6].forEach((z) => root.add(cyl(7, 7, 1.8, WOOD_D, { at: [-4, 7, z], rot: FLAT, seg: 12 }), cyl(5.4, 5.4, 2.2, WOOD_L, { at: [-4, 7, z], rot: FLAT, seg: 12 }), cyl(1.6, 1.6, 3.2, DARK, { at: [-4, 7, z], rot: FLAT, seg: 8 }), rod([8, 10, z * 0.7], [19.5, 7, z * 0.7], 0.8, WOOD_D)));
  root.add(box(1.4, 8, 1.4, WOOD_D, { at: [7, 4.6, 0] }), lump(8, STRAW, { at: [-5, 16, 0], s: [1.4, 0.7, 0.85], seed: 4, rough: 0.95 }), lump(5, '#e6c878', { at: [1, 18, 1], s: [1.2, 0.7, 0.9], seed: 5, rough: 0.95 }));
  return still(root);
} };

M.marketstall = { size: [48, 40, 30], make(k, a) {
  const v = vr(a, 3), root = grp(), A = [RED, BLUE, PURP][v];
  root.add(box(40, 12, 15, WOOD_L, { at: [0, 6, 3] }), box(42, 1.4, 17, WOOD, { at: [0, 12.6, 3] }));
  [[-21, -11], [21, -11], [-21, 12], [21, 12]].forEach(([x, z]) => root.add(cyl(0.9, 0.9, z < 0 ? 38 : 32, WOOD, { at: [x, z < 0 ? 19 : 16, z], seg: 6 })));
  for (let i = 0; i < 8; i++) root.add(box(5.75, 1, 27, i % 2 ? WHITE : A, { at: [-20.1 + i * 5.75, 35.4, 1], rot: [0.26, 0, 0] }), box(5.75, 3, 0.8, i % 2 ? WHITE : A, { at: [-20.1 + i * 5.75, 30.6, 14.4] }));
  if (v === 0) [[-12, RED], [0, ORANGE], [12, LEAF_L]].forEach(([x, c]) => { root.add(box(10, 3, 10, WOOD, { at: [x, 14.8, 3] })); for (let i = 0; i < 5; i++) root.add(ball(2.1, c, { at: [x - 2.6 + (i % 3) * 2.6, 17.4 + (i > 2 ? 1.8 : 0), 1.4 + (i % 2) * 3.4], seg: 6 })); });
  else if (v === 1) [[-14, TEAL, 1], [-6, YEL, 0.8], [2, PURP, 1.15], [10, ORANGE, 0.9], [16, TEAL, 0.7]].forEach(([x, c, q]) => root.add(lathe([[0, 0], [2.4, 0], [3.4, 2.6], [2.8, 5.4], [1.6, 6.4], [2, 7.4], [0, 7.4]], c, { at: [x, 13.3, 3 + (x % 4)], s: q, seg: 8, rough: 0.35 })));
  else { [[-12, PINK], [-4, YEL], [4, TEAL], [12, RED]].forEach(([x, c], i) => root.add(cyl(2.2, 2.2, 13, c, { at: [x, 15.5, 3], rot: [HALF, 0, i % 2 ? 0.2 : -0.2], seg: 8 }))); root.add(ball(2.4, PANE, { at: [-17, 27, 13], seg: 8, ...BULB }), ball(2.4, PANE, { at: [17, 27, 13], seg: 8, ...BULB })); }
  return still(root);
} };

M.fountainsmall = { size: [44, 30, 44], make() {
  const root = grp(), W = { rough: 0.2, glow: 0.35 };
  root.add(lathe([[0, 0], [20, 0], [21.5, 2], [21.5, 7], [19, 7], [19, 3], [0, 3]], STONE_L, { seg: 16 }), cyl(19, 19, 0.6, WATER, { at: [0, 5.6, 0], seg: 16, ...W }), cyl(3, 4.4, 14, STONE, { at: [0, 10, 0], seg: 10 }));
  root.add(lathe([[0, 15], [3.4, 15], [9.6, 18.6], [10.4, 20.4], [8.6, 20.4], [0, 18.4]], STONE_L, { seg: 14 }), cyl(8.6, 8.6, 0.5, WATER, { at: [0, 19.8, 0], seg: 14, ...W }), cyl(1.4, 2, 5, STONE, { at: [0, 21.5, 0], seg: 8 }), ball(2.4, '#cfeeff', { at: [0, 26, 0], s: [1, 1.5, 1], seg: 8, rough: 0.2, glow: 0.7 }));
  for (let i = 0; i < 4; i++) { const c = Math.cos(i * HALF + 0.4), s = Math.sin(i * HALF + 0.4); root.add(tube([[c * 8, 20.4, s * 8], [c * 12, 19, s * 12], [c * 14.5, 12, s * 14.5], [c * 15.5, 5.8, s * 15.5]], 0.7, '#cfeeff', { seg: 8, rough: 0.2, glow: 0.7 })); }
  return still(root);
} };

M.statuehero = { size: [26, 60, 26], make() {
  const root = grp(), B = '#c9a14a', O = { rough: 0.4, metal: 0.5 };
  root.add(box(25, 3, 25, STONE, { at: [0, 1.5, 0] }), box(21, 12, 21, STONE_L, { at: [0, 8, 0] }), box(23, 2, 23, STONE, { at: [0, 14, 0] }), prism([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const r = i % 2 ? 1.5 : 3.6, an = HALF + (i * Math.PI) / 5; return [Math.cos(an) * r, Math.sin(an) * r]; }), 1, GOLD, { at: [0, 8, 10.8], bevel: 0.2, ...MET }));
  root.add(pill(2.6, 9, B, { at: [-3.4, 22, 0], rot: [0, 0, -0.08], ...O }), pill(2.6, 9, B, { at: [3.4, 22, 0], rot: [0, 0, 0.08], ...O }), box(12, 13, 7.5, B, { at: [0, 35, 0], r: 3, ...O }), ball(4.8, B, { at: [0, 46.6, 0], seg: 12, ...O }));
  root.add(pill(2, 8, B, { at: [8.6, 44, 0], rot: [0, 0, -0.5], ...O }), ball(2.7, B, { at: [11.6, 50.4, 0], seg: 8, ...O }), pill(2, 6, B, { at: [-8, 35.6, 1], rot: [0, 0, -0.75], ...O }), pill(1.9, 5, B, { at: [-8.4, 32.4, 2.6], rot: [0, 0, 0.9], ...O }));
  root.add(prism([[-6, 0], [6, 0], [9.5, -19], [-9.5, -19]], 1.2, B, { at: [0, 41, -4.6], rot: [0.16, 0, 0], bevel: 0.3, ...O }), box(13, 2.4, 8.4, B, { at: [0, 29.4, 0], ...O }));
  return still(root);
} };

M.banner = { size: [14, 50, 6], make(k, a) {
  const v = vr(a, 4), root = grp(), C = tintOf(a, [RED, BLUE, '#3fa860', PURP][v]);
  root.add(cyl(0.8, 1, 48, GREY, { at: [-5, 24, 0], seg: 6, ...MET }), ball(1.5, GOLD, { at: [-5, 48.6, 0], seg: 8, ...MET }), cyl(0.6, 0.6, 13, GREY, { at: [0.6, 44, 0], rot: [0, 0, HALF], seg: 6, ...MET }), cyl(2.2, 2.6, 1.6, STONE, { at: [-5, 0.8, 0], seg: 8 }));
  root.add(prism([[-5, 0], [5, 0], [5, -26], [0, -31], [-5, -26]], 0.8, C, { at: [1.2, 43.4, 0], bevel: 0.2 }), box(10.4, 2, 1.1, GOLD, { at: [1.2, 41.6, 0], ...MET }), cyl(2.7, 2.7, 1.3, GOLD, { at: [1.2, 30, 0], rot: FLAT, seg: 10, ...MET }), cyl(1.5, 1.5, 1.6, lite(C, 0.5), { at: [1.2, 30, 0], rot: FLAT, seg: 8 }));
  return still(root);
} };
M.mailbox = { size: [10, 20, 10], make() {
  const root = grp();
  root.add(box(2, 12, 2, WOOD, { at: [0, 6, 0] }), box(7, 4, 10, BLUE, { at: [0, 14, 0] }), halfCyl(BLUE, { at: [0, 16, 0], s: [10, 3.4, 3.5], rot: [0, HALF, 0] }), box(5.4, 5.4, 0.6, lite(BLUE, 0.35), { at: [0, 15.2, 5.1] }), box(0.7, 5, 1.4, RED, { at: [3.9, 17.4, 1.5] }), box(0.7, 2, 3, RED, { at: [3.9, 19, 2.4] }));
  return still(root);
} };
M.signboard = { size: [36, 30, 6], make() {
  const root = grp();
  root.add(cyl(1.2, 1.5, 29, WOOD, { at: [-14.5, 14.5, 0], seg: 6 }), cyl(1.2, 1.5, 29, WOOD, { at: [14.5, 14.5, 0], seg: 6 }), box(35, 18, 1.2, WOOD_L, { at: [0, 20, 0.6] }), box(31.5, 14.5, 1.8, '#f7ecd0', { at: [0, 20, 0.7] }), ball(1.6, WOOD_D, { at: [-14.5, 29.4, 0], seg: 6 }), ball(1.6, WOOD_D, { at: [14.5, 29.4, 0], seg: 6 }));
  return still(root);
} };

M.tent = { size: [44, 34, 44], make(k, a) {
  const v = vr(a, 3), root = grp();
  if (v === 0) {
    root.add(gable(40, 27, 38, ORANGE, { at: [0, 0, 0] }), prism([[-8, 0], [8, 0], [0, 19]], 0.8, '#5a3a2a', { at: [0, 0, 19.2], bevel: 0.2 }), prism([[-21, 0], [-18, 0], [0, 26.5], [18, 0], [21, 0], [0, 29.6]], 3, YEL, { at: [0, 0, 18.4], bevel: 0.3 }));
    root.add(rod([0, 27, 19.6], [0, 32, 19.6], 0.6, WOOD), rod([0, 27, -19.6], [0, 32, -19.6], 0.6, WOOD));
  } else if (v === 1) {
    root.add(cone(18, 30, '#f0dcae', { at: [0, 15, 0], seg: 10 }), cyl(11.6, 13.5, 3, RED, { at: [0, 9.6, 0], seg: 10 }), cyl(6.4, 8, 2.4, TEAL, { at: [0, 18.4, 0], seg: 10 }));
    for (let i = 0; i < 4; i++) { const c = Math.cos(i * HALF + 0.5), s = Math.sin(i * HALF + 0.5); root.add(rod([c * 1.6, 27.4, s * 1.6], [-c * 2.4, 34, -s * 2.4], 0.5, WOOD_D, { seg: 4 })); }
    root.add(prism([[-6, 0], [6, 0], [0, 15]], 0.8, '#5a3a2a', { at: [0, 0.4, 17.3], rot: [-0.54, 0, 0], bevel: 0.2 }));
  } else {
    for (let i = 0; i < 12; i++) root.add(box(9.5, 14, 1, i % 2 ? WHITE : RED, { at: [Math.sin((i * TAU) / 12) * 17.6, 7, Math.cos((i * TAU) / 12) * 17.6], rot: [0, (i * TAU) / 12, 0] }));
    root.add(cone(22, 14, RED, { at: [0, 22, 0], seg: 12 }), cyl(22, 22, 2, YEL, { at: [0, 14.6, 0], seg: 12 }), rod([0, 28, 0], [0, 35, 0], 0.5, WOOD_D, { seg: 4 }), prism([[0, 0], [7, -2], [0, -4]], 0.5, YEL, { at: [0.4, 35, 0], bevel: 0.1 }), box(8, 11, 1, '#5a3a2a', { at: [0, 5.5, 18.4] }));
  }
  return still(root);
} };

M.campfire = { size: [22, 22, 22], make() {
  const root = grp(), st = grp(), fire = grp({ at: [0, 2, 0] });
  for (let i = 0; i < 8; i++) st.add(rk(2.7, i % 2 ? STONE : STONE_D, { at: [Math.cos(i * 0.785) * 8.4, 1.8, Math.sin(i * 0.785) * 8.4], s: [1, 0.8, 1], seed: i + 1 }));
  for (let i = 0; i < 3; i++) st.add(rod([Math.cos(i * 2.09) * 7, 1, Math.sin(i * 2.09) * 7], [-Math.cos(i * 2.09) * 3, 7.5, -Math.sin(i * 2.09) * 3], 1.5, WOOD_D));
  st.add(cyl(6.4, 6.4, 0.6, '#3a3340', { at: [0, 0.3, 0], seg: 10 }));
  const F = [cone(5, 14, '#ff4a00', { at: [0, 7, 0], seg: 8, glow: 0.8 }), cone(3.5, 10.5, '#ff8a10', { at: [0, 5.4, 0.6], seg: 8, glow: 1.1 }), cone(2, 6.5, '#ffd84a', { at: [0, 3.6, 1.2], seg: 6, glow: 1.6 }), cone(2, 6, '#ff4a00', { at: [-3, 3.4, -1.5], seg: 6, glow: 0.8 }), cone(1.8, 5, '#ff8a10', { at: [3, 3, 1.6], seg: 6, glow: 1.1 })];
  fire.add(...F);
  const L = lamp('#ff8a2a', 0.9, 110, { at: [0, 12, 0] });
  bake(st); root.add(st, fire, L);
  let on = 1;
  return { root, update(s, dt) {
    const t = s.t || 0; on = ease(on, (s.on ?? 1) ? 1 : 0, 6, dt);
    F.forEach((f, i) => { const q = 1 + Math.sin(t * (9 + i * 2.3) + i * 1.7) * 0.14 + Math.sin(t * (17 + i) + i) * 0.07; f.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); f.rotation.z = Math.sin(t * 5 + i * 2) * 0.06; });
    fire.scale.setScalar(Math.max(0.001, on)); L.userData.lamp.strength = on * (0.9 + Math.sin(t * 11) * 0.1 + Math.sin(t * 23) * 0.06);
  } };
} };

M.launchpad = { size: [90, 6, 90], make() {
  const root = grp();
  root.add(cyl(45, 45, 5, GREY, { at: [0, 2.5, 0], seg: 28 }), cyl(43, 45, 1, STEEL, { at: [0, 5.5, 0], seg: 28 }), ring(34, 1.3, YEL, { at: [0, 5.8, 0], rot: FLAT, rseg: 4, seg: 28 }), cyl(12, 12, 0.5, ORANGE, { at: [0, 6, 0], seg: 20 }), box(18, 0.5, 3, WHITE, { at: [0, 6.1, 0] }), box(3, 0.5, 18, WHITE, { at: [0, 6.1, 0] }));
  for (let i = 0; i < 8; i++) { const c = Math.cos(i * 0.785 + 0.39), s = Math.sin(i * 0.785 + 0.39); root.add(ball(1.9, CYAN, { at: [c * 40.5, 6.1, s * 40.5], s: [1, 0.6, 1], seg: 8, ...NEON }), box(9, 0.4, 3, DARK, { at: [c * 26, 6, s * 26], rot: [0, -(i * 0.785 + 0.39), 0] })); }
  return still(root);
} };

M.newsvan = { size: [28, 44, 58], make() {
  const root = grp(), GL = '#2b3a55';
  root.add(box(24, 20, 52, WHITE, { at: [0, 15, 0], r: 3 }), box(24.5, 5.4, 52.5, BLUE, { at: [0, 9, 0], r: 1.2 }), box(20, 8, 1, GL, { at: [0, 19.4, 25.7], rough: 0.2 }), box(24.8, 7, 11, GL, { at: [0, 19.4, 16.5], rough: 0.2 }), box(24.6, 1.4, 30, RED, { at: [0, 13.2, -9] }));
  [[-11.6, 16], [11.6, 16], [-11.6, -16], [11.6, -16]].forEach(([x, z]) => root.add(cyl(5.2, 5.2, 3, '#2a2d38', { at: [x, 5.2, z], rot: [0, 0, HALF], seg: 12 }), cyl(2.6, 2.6, 3.6, STEEL, { at: [x, 5.2, z], rot: [0, 0, HALF], seg: 8 })));
  [-8, 8].forEach((x) => root.add(ball(1.8, '#fff6c0', { at: [x, 11.6, 25.8], s: [1, 1, 0.5], seg: 8, ...BULB }), box(4, 2, 1, RED, { at: [x, 12, -26.2], glow: 1.2 })));
  [-12.5, 12.5].forEach((x) => root.add(cyl(5, 5, 0.8, YEL, { at: [x, 19, -9], rot: [0, 0, HALF], seg: 12 }), cyl(3, 3, 1.2, RED, { at: [x, 19, -9], rot: [0, 0, HALF], seg: 10 })));
  root.add(box(14, 1.6, 18, GREY, { at: [0, 25.8, -8] }), cyl(1.2, 1.6, 6, GREY, { at: [0, 29, -8], seg: 6 }), grp({ at: [0, 32, -8], rot: [0.75, 0, 0] }, bowl(10, 4.4, '#eef2fa'), rod([0, 1, 0], [0, 8, 0], 0.5, GREY), ball(1.3, RED, { at: [0, 8.4, 0], seg: 6, glow: 1.6 })));
  root.add(rod([8, 26, -21], [8, 41, -21], 0.6, GREY), ball(1.5, RED, { at: [8, 42, -21], seg: 6, glow: 2 }), box(8, 1, 0.8, GREY, { at: [8, 36, -21] }), box(6, 1, 0.8, GREY, { at: [8, 32, -21] }));
  return still(root);
} };

M.bigscreen = { size: [80, 60, 12], make() {
  const root = grp(), st = grp();
  [-26, 26].forEach((x) => st.add(box(4, 22, 4, DARK, { at: [x, 11, 0] }), box(10, 2, 11, DARK, { at: [x, 1, 0] })));
  st.add(box(78, 40, 5, '#2a2f40', { at: [0, 40, 0], r: 1.5 }), box(52, 2, 2, DARK, { at: [0, 12, 0] }));
  const sm = mat('#3fb6ff', { own: true, rough: 0.3, glow: 1.2 }), bm = mat('#c8f2ff', { own: true, rough: 0.3, glow: 1.6 }), CO = new THREE.Color('#3fb6ff'), CF = new THREE.Color('#141a2a');
  const scr = box(70, 33, 1, '#3fb6ff', { at: [0, 40, 2.5], mat: sm }), bars = [0, 1, 2].map((i) => box(70, 2.4 - i * 0.6, 0.5, '#c8f2ff', { at: [0, 30 + i * 9, 3], mat: bm, shadow: false }));
  const led = ball(1, RED, { at: [35, 22.4, 2.6], seg: 6, glow: 2 });
  bake(st); root.add(st, scr, ...bars, led);
  let on = 1;
  return { root, update(s, dt) {
    const t = s.t || 0; on = ease(on, (s.on ?? 1) ? 1 : 0, 8, dt);
    sm.color.lerpColors(CF, CO, on); sm.emissive.copy(sm.color); sm.emissiveIntensity = on * (0.55 + Math.sin(t * 5) * 0.05 + Math.sin(t * 13) * 0.03);
    bars.forEach((b, i) => { b.visible = on > 0.5; b.position.y = 24.5 + ((t * (7 + i * 3) + i * 11) % 31); });
  } };
} };

M.hangar = { size: [260, 120, 200], make() {
  const root = grp(), W = '#b9c2d4', RF = '#cfd6e4';
  root.add(box(8, 70, 200, W, { at: [-126, 35, 0] }), box(8, 70, 200, W, { at: [126, 35, 0] }), box(260, 70, 8, W, { at: [0, 35, -96] }));
  root.add(gm(geo('hroof', () => { const g = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true, -HALF, Math.PI); g.rotateX(-HALF); return g; }), RF, { at: [0, 70, 0], s: [130, 50, 200], side: 2, ...MET }));
  root.add(gm(geo('hback', () => new THREE.CircleGeometry(1, 18, 0, Math.PI)), W, { at: [0, 70, -96], s: [130, 50, 1], side: 2 }));
  [-90, -45, 0, 45, 90].forEach((z) => root.add(ring(130, 2.6, GREY, { at: [0, 70, z], s: [1, 50 / 130, 1], arc: Math.PI, rseg: 4, seg: 18 })));
  root.add(ring(130, 4, YEL, { at: [0, 70, 98.5], s: [1, 50 / 130, 1], arc: Math.PI, rseg: 4, seg: 18 }));
  [-125, 125].forEach((x) => { root.add(box(11, 70, 11, YEL, { at: [x, 35, 96] })); [12, 30, 48, 66].forEach((y) => root.add(box(11.4, 5, 11.4, DARK, { at: [x, y, 96] }))); });
  [-60, 0, 60].forEach((z) => [-55, 55].forEach((x) => root.add(box(12, 1.4, 34, '#fff3c0', { at: [x, 104, z], ...BULB }), rod([x, 104, z - 12], [x, 114, z - 12], 0.5, GREY, { seg: 4 }), rod([x, 104, z + 12], [x, 114, z + 12], 0.5, GREY, { seg: 4 }))));
  root.add(box(120, 6, 1.6, CYAN, { at: [0, 52, -91.6], ...BULB }), box(60, 40, 1.6, GREY, { at: [0, 20, -91.6] }), box(1.6, 40, 2, DARK, { at: [0, 20, -91.2] }));
  [-0.5, 0.5].forEach((q) => root.add(box(1.6, 30, 60, CYAN, { at: [q * 243.2, 40, -30], ...BULB }), box(2, 14, 150, ORANGE, { at: [q * 243, 8, 0] })));
  return still(root);
} };

M.ramp = { size: [40, 30, 80], make() {
  const root = grp(), sl = Math.atan2(30, 80), L = Math.hypot(30, 80);
  root.add(prism([[-40, 0], [40, 0], [40, 30]], 40, STEEL, { rot: [0, HALF, 0], bevel: 0.5, ...MET }));
  for (let i = 0; i < 10; i++) { const z = 34 - i * 7.6; root.add(box(31, 0.7, 2, DARK, { at: [0, ((40 - z) / 80) * 30 + 0.2, z], rot: [sl, 0, 0] })); }
  [-18.4, 18.4].forEach((x) => root.add(box(2, 1, L - 3, CYAN, { at: [x, 15.4, 0], rot: [sl, 0, 0], ...NEON })));
  return still(root);
} };

// ================================================================ SCI-FI
M.futuretower = { size: [50, 180, 50], make(k, a) {
  const v = vr(a, 4), root = grp();
  if (v === 0) {
    root.add(cyl(24, 24, 4, '#e8eef8', { at: [0, 2, 0], seg: 14 }), cyl(14, 20, 150, '#4f8fe8', { at: [0, 77, 0], seg: 12, ...GLS }), dome(14, '#dff4ff', { at: [0, 152, 0], s: [1, 0.8, 1], ...GLS }), cyl(0.8, 1.6, 20, WHITE, { at: [0, 170, 0], seg: 6 }), ball(1.8, RED, { at: [0, 180, 0], seg: 6, glow: 2 }));
    [40, 80, 120].forEach((y) => { const r = 20 - (6 * (y - 2)) / 150 + 0.5; root.add(cyl(r - 0.16, r, 4, CYAN, { at: [0, y, 0], seg: 12, ...NEON })); });
    for (let i = 0; i < 6; i++) root.add(box(1.4, 26, 1, CYAN, { at: [Math.sin(i * 1.047) * 18.6, 20, Math.cos(i * 1.047) * 18.6], rot: [0, i * 1.047, 0], ...BULB }));
  } else if (v === 1) {
    root.add(cyl(11, 14, 6, GREY, { at: [0, 3, 0], seg: 12 }), cyl(6, 8, 150, '#eef2fa', { at: [0, 78, 0], seg: 10 }), ball(9, TEAL, { at: [0, 158, 0], seg: 14, ...GLS }), cyl(0.7, 0.7, 14, WHITE, { at: [0, 172, 0], seg: 5 }), ball(1.6, PINK, { at: [0, 179.6, 0], seg: 6, glow: 2 }));
    [[50, 1], [92, 0.84], [130, 0.68]].forEach(([y, q]) => root.add(lathe([[0, -5], [15, -5], [22, 0], [15, 5], [0, 5]], TEAL, { at: [0, y, 0], s: q, seg: 16, ...GLS }), ring(22 * q, 0.9, PINK, { at: [0, y, 0], rot: FLAT, rseg: 5, seg: 20, ...NEON }), cyl(13 * q, 13 * q, 1, '#dff4ff', { at: [0, y + 5.2 * q, 0], seg: 14 })));
  } else if (v === 2) {
    for (let i = 0; i < 9; i++) { const w = 27 - i * 1.3; root.add(box(w, 17, w, i % 2 ? '#9a7cf5' : '#8466ea', { at: [0, 8.5 + i * 18, 0], rot: [0, i * 0.2, 0], ...GLS }), box(w - 3, 1.2, w - 3, PINK, { at: [0, 17.5 + i * 18, 0], rot: [0, i * 0.2, 0], ...NEON })); }
    root.add(cone(11, 14, '#b9a6ff', { at: [0, 169, 0], rot: [0, 1.8 + Math.PI / 4, 0], seg: 4, ...GLS }));
  } else {
    [[-12, 150, 0], [12, 116, 1]].forEach(([x, h, i]) => {
      root.add(cyl(8, 11, h, '#2fa8a0', { at: [x, h / 2, 0], seg: 10, ...GLS }), cone(8, 16, '#bff5ee', { at: [x, h + 8, 0], seg: 10, ...GLS }), ball(1.5, ORANGE, { at: [x, h + 16.4, 0], seg: 6, glow: 2 }));
      for (let y = 26; y < h - 8; y += 30) { const r = 11 - (3 * y) / h + 0.5; root.add(cyl(r - 0.2, r, 3, ORANGE, { at: [x, y + i * 8, 0], seg: 10, ...NEON })); }
    });
    root.add(box(22, 7, 8, '#e8eef8', { at: [0, 84, 0], r: 2 }), box(14, 2.4, 8.6, PANE, { at: [0, 84.5, 0], ...LIT }), cyl(26, 26, 4, '#e8eef8', { at: [0, 2, 0], s: [1, 1, 0.6], seg: 16 }));
  }
  return still(root);
} };

M.futurehouse = { size: [44, 40, 44], make(k, a) {
  const v = vr(a, 3), root = grp();
  if (v === 0) {
    root.add(cyl(20, 18, 6, '#c8d0e0', { at: [0, 3, 0], seg: 16 }), dome(19, '#f2f5fb', { at: [0, 6, 0], s: [1, 1.1, 1], seg: 16 }), cyl(19.3, 19.3, 1.6, ORANGE, { at: [0, 8, 0], seg: 16 }));
    root.add(ball(6, CYAN, { at: [9, 16, 13.6], s: [1, 1, 0.45], seg: 10, ...LIT }), ring(6, 0.9, WHITE, { at: [9, 16, 14.6], rot: [0, 0.55, 0], rseg: 5, seg: 14 }), box(8, 12, 2, TEAL, { at: [-7, 12, 17], rot: [0, -0.38, 0], r: 1 }), rod([-8, 22, -8], [-10, 36, -10], 0.5, GREY), ball(1.5, RED, { at: [-10, 36.6, -10], seg: 6, glow: 2 }));
  } else if (v === 1) {
    root.add(pill(13, 16, WHITE, { at: [0, 18, 0], rot: [0, 0, HALF], seg: 12 }), cyl(13.3, 13.3, 4, BLUE, { at: [0, 18, 0], rot: [0, 0, HALF], seg: 12 }));
    [-10, 10].forEach((x) => root.add(box(4, 7, 22, GREY, { at: [x, 3.5, 0], r: 1 })));
    [-13, 13].forEach((x) => root.add(ball(3.2, CYAN, { at: [x, 20, 11.2], s: [1, 1, 0.4], seg: 8, ...LIT })));
    root.add(box(7, 11, 1.6, TEAL, { at: [0, 13, 12.8], r: 1 }), box(18, 1, 12, NAVY, { at: [0, 33, 0], rot: [0.3, 0, 0], ...GLS }), rod([0, 30, 0], [0, 33, 0], 0.8, GREY));
  } else {
    root.add(cyl(6, 8.5, 16, '#dfe5f0', { at: [0, 8, 0], seg: 10 }), lathe([[0, 14], [10, 14], [20, 20], [21, 23], [14, 30], [0, 33.4]], '#ffd166', { seg: 16, rough: 0.4 }), ball(2.2, CYAN, { at: [0, 34.4, 0], seg: 8, ...NEON }), box(6, 10, 1.6, TEAL, { at: [0, 6, 7.4], r: 1 }));
    for (let i = 0; i < 8; i++) root.add(ball(2, CYAN, { at: [Math.sin(i * 0.785) * 20.4, 21.6, Math.cos(i * 0.785) * 20.4], seg: 6, ...LIT }));
  }
  return still(root);
} };

M.hovercar = { size: [24, 16, 44], make(k, a) {
  const v = vr(a, 3), root = grp(), car = grp({ at: [0, 7, 0] }), C = [RED, YEL, BLUE][v], GL = { rough: 0.12, metal: 0.2 };
  if (v === 0) car.add(box(16, 5.6, 34, C, { at: [0, 0, -2], r: 2.6 }), ball(8, C, { at: [0, -0.2, 12], s: [1, 0.36, 1.2], seg: 12 }), ball(6.3, '#bfefff', { at: [0, 2.4, 1], s: [1, 0.8, 1.5], seg: 12, ...GL }), box(1, 5, 7, WHITE, { at: [-7, 4.4, -15] }), box(1, 5, 7, WHITE, { at: [7, 4.4, -15] }), box(16, 1, 4, WHITE, { at: [0, 7, -16] }));
  else if (v === 1) car.add(ball(1, C, { s: [10, 5.6, 19], seg: 14 }), ball(7.4, '#bfefff', { at: [0, 3, 2], s: [1, 0.85, 1.25], seg: 12, ...GL }), box(20.4, 1.6, 16, DARK, { at: [0, -0.6, 0], r: 0.6 }), box(5, 2, 3, ORANGE, { at: [0, 9.2, 2], r: 0.8, glow: 1.4 }));
  else car.add(box(17, 9, 13, C, { at: [0, 1.6, 13], r: 2.6 }), box(14, 4.6, 1, '#bfefff', { at: [0, 3.2, 19.4], ...GL }), box(17, 3.4, 24, STEEL, { at: [0, -1.2, -7], r: 1 }), box(12, 7, 10, WOOD_L, { at: [0, 4, -9] }), box(12.6, 1.2, 10.6, WOOD, { at: [0, 4, -9] }));
  [[-5.5, 11], [5.5, 11], [-5.5, -12], [5.5, -12]].forEach(([x, z]) => car.add(cyl(2.6, 2.2, 1.2, CYAN, { at: [x, -3.6, z], seg: 8, ...NEON })));
  [-5, 5].forEach((x) => car.add(ball(1.4, '#fff6c0', { at: [x, 0, v === 1 ? 17.4 : 19.6], seg: 6, ...BULB }), box(3, 1.4, 1, RED, { at: [x, 0.4, v === 1 ? -17.8 : -19], glow: 1.6 })));
  root.add(car);
  return { root, update(s, dt) { const t = s.t || 0; car.position.y = 7 + Math.sin(t * 2.2) * 1.1; car.rotation.z = Math.sin(t * 1.3) * 0.04; car.rotation.x = Math.sin(t * 1.7 + 1) * 0.025; } };
} };

const starPts = (R, r, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const q = i % 2 ? r : R, an = HALF + (i * Math.PI) / n; return [Math.cos(an) * q, Math.sin(an) * q]; });
M.neonsign = { size: [30, 40, 6], make(k, a) {
  const v = vr(a, 4), root = grp(), B = [CYAN, YEL, PINK, CYAN][v];
  root.add(cyl(1, 1.3, 18, DARK, { at: [0, 9, 0], seg: 6 }), cyl(3, 3.6, 1.6, DARK, { at: [0, 0.8, 0], seg: 8 }), box(28, 22, 2, '#23263a', { at: [0, 29, 0], r: 1 }));
  root.add(box(25, 0.8, 0.8, B, { at: [0, 38.4, 1.2], ...NEON }), box(25, 0.8, 0.8, B, { at: [0, 19.6, 1.2], ...NEON }), box(0.8, 18, 0.8, B, { at: [-12.5, 29, 1.2], ...NEON }), box(0.8, 18, 0.8, B, { at: [12.5, 29, 1.2], ...NEON }));
  if (v === 0) root.add(prism(starPts(8, 3.5), 1.2, PINK, { at: [0, 28.4, 1.6], bevel: 0.3, ...NEON }));
  else if (v === 1) root.add(prism([[-10, -2.6], [2, -2.6], [2, -6.6], [10.6, 0], [2, 6.6], [2, 2.6], [-10, 2.6]], 1.2, CYAN, { at: [0, 29, 1.6], bevel: 0.3, ...NEON }));
  else if (v === 2) root.add(ball(5.6, YEL, { at: [0, 29, 1.6], s: [1, 1, 0.3], seg: 12, ...BULB }), ring(9, 0.8, '#b98bff', { at: [0, 29, 1.8], rot: [1.15, 0, 0.35], rseg: 5, seg: 20, ...NEON }));
  else root.add(prism([[-2, 8.6], [5, 8.6], [1, 1.6], [6, 1.6], [-4, -9.4], [-1, -1.4], [-6, -1.4]], 1.2, '#7dff8a', { at: [0, 29, 1.6], bevel: 0.3, ...NEON }));
  return still(root);
} };

M.antenna = { size: [16, 80, 16], make() {
  const root = grp();
  root.add(box(14, 2.4, 14, GREY, { at: [0, 1.2, 0] }), cyl(3.4, 3.4, 1, GREY, { at: [0, 60, 0], seg: 8 }), cyl(0.7, 0.9, 19, STEEL, { at: [0, 69.5, 0], seg: 5, ...MET }), ball(1.7, RED, { at: [0, 79.4, 0], seg: 8, glow: 2 }));
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, z], i, L) => {
    root.add(rod([x * 6, 2, z * 6], [x * 1.4, 60, z * 1.4], 0.6, STEEL, MET));
    const n = L[(i + 1) % 4];
    [0.12, 0.34, 0.56, 0.78].forEach((t, j) => { const w = lerp(6, 1.4, t), w2 = lerp(6, 1.4, t + 0.22), y = 2 + 58 * t; root.add(rod([x * w, y, z * w], [n[0] * w, y, n[1] * w], 0.35, j % 2 ? RED : WHITE), rod([x * w, y, z * w], [n[0] * w2, y + 12.8, n[1] * w2], 0.3, STEEL, MET)); });
  });
  root.add(grp({ at: [3.4, 48, 0], rot: [0, 0, -HALF] }, bowl(4.2, 2, WHITE)), grp({ at: [-3.2, 40, 0], rot: [0, 0, HALF] }, bowl(3.6, 1.8, WHITE)));
  return still(root);
} };
M.dish = { size: [50, 50, 50], make() {
  const root = grp(), d = grp({ at: [0, 28, -2], rot: [0.7, 0, 0] });
  root.add(cyl(11, 13, 6, GREY, { at: [0, 3, 0], seg: 12 }), cyl(4, 5.4, 18, STEEL, { at: [0, 14, 0], seg: 10, ...MET }), box(12, 6, 8, GREY, { at: [0, 24, -1], r: 1.5 }), box(5, 2, 0.8, CYAN, { at: [0, 6.4, 11.4], rot: [-0.3, 0, 0], ...NEON }));
  d.add(bowl(22, 8.5, '#eef2fa'), ball(1.9, ORANGE, { at: [0, 17, 0], seg: 8, glow: 2 }), cyl(2, 2, 1.4, GREY, { at: [0, 1, 0], seg: 8 }));
  for (let i = 0; i < 3; i++) d.add(rod([Math.cos(i * 2.09 + 0.5) * 20, 7.8, Math.sin(i * 2.09 + 0.5) * 20], [0, 16.6, 0], 0.5, GREY, { seg: 4 }));
  root.add(d);
  return still(root);
} };
M.pipe = { size: [60, 12, 12], make() {
  const root = grp(), Z = [0, 0, HALF];
  root.add(cyl(4.8, 4.8, 60, '#6f9fb8', { at: [0, 6, 0], rot: Z, seg: 10, ...MET }));
  [-28.8, 0, 28.8].forEach((x) => root.add(cyl(6, 6, 2.4, STEEL, { at: [x, 6, 0], rot: Z, seg: 10, ...MET })));
  root.add(cyl(5, 5, 6, YEL, { at: [14.5, 6, 0], rot: Z, seg: 10 }), box(5, 3, 5, GREY, { at: [-14, 11, 0], r: 0.8 }), cyl(1.4, 1.4, 0.8, '#7dff8a', { at: [-14, 12.7, 0], seg: 8, ...NEON }));
  return still(root);
} };
M.tank = { size: [36, 44, 36], make() {
  const root = grp();
  root.add(cyl(15, 15, 28, '#e8eef8', { at: [0, 20, 0], seg: 14 }), dome(15, '#e8eef8', { at: [0, 34, 0], s: [1, 0.5, 1], seg: 14 }), cyl(15, 13, 3, '#c8d0e0', { at: [0, 4.5, 0], seg: 14 }), cyl(15.3, 15.3, 5, ORANGE, { at: [0, 23, 0], seg: 14 }), cyl(3.4, 3.4, 2, GREY, { at: [0, 42, 0], seg: 8 }));
  for (let i = 0; i < 4; i++) root.add(box(3, 7, 3, DARK, { at: [Math.cos(i * HALF + 0.78) * 12, 3.5, Math.sin(i * HALF + 0.78) * 12] }));
  root.add(rod([-3, 6, 15.6], [-3, 36, 15.6], 0.5, GREY, { seg: 4 }), rod([3, 6, 15.6], [3, 36, 15.6], 0.5, GREY, { seg: 4 }), cyl(3.2, 3.2, 1, DARK, { at: [10, 15, 11.6], rot: [HALF, 0, -0.7], seg: 10 }), cyl(2.4, 2.4, 1.4, '#7dff8a', { at: [10, 15, 11.6], rot: [HALF, 0, -0.7], seg: 10, ...BULB }));
  for (let y = 9; y < 36; y += 4.5) root.add(box(6, 0.8, 0.8, GREY, { at: [0, y, 15.6] }));
  root.add(tube([[-15, 12, 0], [-18, 12, 0], [-18, 4, 0], [-18, 0.4, 0]], 1.6, STEEL, { seg: 8, ...MET }));
  return still(root);
} };
M.solar = { size: [40, 26, 30], make() {
  const root = grp(), p = grp({ at: [0, 16, 0], rot: [0.55, 0, 0] });
  root.add(cyl(4, 5, 2, GREY, { at: [0, 1, 0], seg: 8 }), cyl(1.6, 2, 15, STEEL, { at: [0, 8.5, 0], seg: 6, ...MET }));
  p.add(box(39, 1, 25, STEEL, { at: [0, -0.3, 0], ...MET }), box(37.4, 1.2, 23.4, NAVY, { at: [0, 0.1, 0], rough: 0.25, metal: 0.3 }), box(37.4, 1.36, 0.5, '#8fb4ff', { at: [0, 0.1, 0] }));
  [-12.5, 0, 12.5].forEach((x) => p.add(box(0.5, 1.36, 23.4, '#8fb4ff', { at: [x, 0.1, 0] })));
  root.add(p);
  return still(root);
} };

M.holo = { size: [24, 44, 24], make() {
  const root = grp(), st = grp(), h = grp({ at: [0, 28, 0] }), O = { rough: 0.3, glow: 2.2 };
  st.add(cyl(10, 12, 4, '#2a2f40', { at: [0, 2, 0], seg: 14 }), ring(8.6, 0.8, CYAN, { at: [0, 4.1, 0], rot: FLAT, rseg: 5, seg: 16, ...NEON }), cyl(3, 4.4, 2.4, GREY, { at: [0, 5.2, 0], seg: 10 }), cyl(2.2, 2.2, 0.6, CYAN, { at: [0, 6.5, 0], seg: 10, ...NEON }));
  const beam = cone(9, 19, CYAN, { at: [0, 16, 0], rot: [Math.PI, 0, 0], seg: 12, glow: 1, opacity: 0.16, shadow: false });
  const r1 = ring(8.6, 0.5, CYAN, { rot: [1.25, 0, 0], rseg: 4, seg: 20, ...O }), r2 = ring(7.2, 0.45, '#ff8ad8', { rot: [1.9, 0.6, 0], rseg: 4, seg: 20, ...O });
  const pl = grp({}, bandBall(5.6, ['#8ff0ff', CYAN, '#bff6ff', CYAN, '#8ff0ff'], { seg: 12, glow: 1.5, rough: 0.3 }), ball(1.2, '#ffffff', { at: [7.4, 2.6, 0], seg: 6, glow: 2.4 }));
  h.add(r1, r2, pl);
  bake(st); root.add(st, beam, h);
  let on = 1;
  return { root, update(s, dt) {
    const t = s.t || 0; on = ease(on, (s.on ?? 1) ? 1 : 0, 7, dt);
    h.position.y = 28 + Math.sin(t * 1.6) * 1.2; h.scale.setScalar(Math.max(0.001, on * (1 + Math.sin(t * 23) * 0.012)));
    pl.rotation.y = t * 0.9; r1.rotation.z = t * 1.4; r2.rotation.z = -t * 1.1; beam.visible = on > 0.3;
  } };
} };

M.conveyor = { size: [60, 10, 24], make() {
  const root = grp();
  root.add(box(60, 1.6, 20, '#3a3f52', { at: [0, 8.2, 0] }), box(60, 3, 2, YEL, { at: [0, 7.4, 11] }), box(60, 3, 2, YEL, { at: [0, 7.4, -11] }));
  [-29, 29].forEach((x) => root.add(cyl(2.3, 2.3, 20, STEEL, { at: [x, 7, 0], rot: FLAT, seg: 8, ...MET })));
  [[-24, 9], [24, 9], [-24, -9], [24, -9]].forEach(([x, z]) => root.add(box(2.4, 6, 2.4, DARK, { at: [x, 3, z] })));
  for (let i = 0; i < 8; i++) root.add(box(1.2, 0.3, 16, '#6a7190', { at: [-26.25 + i * 7.5, 9.05, 0] }));
  [-20, 0, 20].forEach((x) => root.add(box(4, 1.4, 0.6, DARK, { at: [x, 7.4, 12.1] })));
  return still(root);
} };

const shard = (r, h, c, o = {}) => grp(o, cyl(r * 0.82, r, h * 0.66, c, { at: [0, h * 0.33, 0], seg: 6, flat: true, glow: 0.7, rough: 0.2 }), cone(r * 0.82, h * 0.34, c, { at: [0, h * 0.83, 0], seg: 6, flat: true, glow: 0.7, rough: 0.2 }));
M.crystal = { size: [22, 30, 18], make(k, a) {
  const v = vr(a, 5), root = grp(), C = tintOf(a, CRY[v]), L = lite(C, 0.35);
  root.add(shard(5, 28, C, { at: [0, 0, 0], rot: [0, 0.3, 0.1] }), shard(3, 15, L, { at: [-4.4, 0, 2], rot: [0.2, 0, 0.42] }), shard(2.6, 12, L, { at: [4.4, 0, -1.4], rot: [-0.25, 0.4, -0.42] }), shard(2, 8, C, { at: [1, 0, 4.6], rot: [0.6, 0, -0.1] }), rk(4, STONE_D, { at: [-1, 0.6, -3], s: [1.7, 0.5, 1.2], seed: 4 }));
  return still(root);
} };
M.crystalcluster = { size: [44, 40, 40], make(k, a) {
  const v = vr(a, 3), root = grp(), R = rng(v * 7 + 5), A = tintOf(a, [CYAN, '#ff6fd0', '#7dff8a'][v]), B = a && a.tint != null ? lite(A, 0.4) : ['#8fb8ff', '#a98bff', '#ffe66a'][v];
  root.add(rk(11, STONE_D, { at: [-4, 3, 0], s: [1.5, 0.5, 1.2], seed: 6 + v }), rk(8, '#5b5f78', { at: [9, 3, 4], s: [1.3, 0.55, 1.1], seed: 9 + v }));
  root.add(shard(6.4, 36 - v * 3, A, { at: [-1, 0, 0], rot: [0.06, v, -0.06] }));
  const n = 7 + v;
  for (let i = 0; i < n; i++) { const an = (i / n) * TAU + R() * 0.5, d = 6 + R() * 6, h = 13 + R() * 13, tl = 0.3 + R() * 0.45; root.add(shard(2.4 + R() * 2, h, i % 2 ? B : A, { at: [Math.cos(an) * d, 0, Math.sin(an) * d * 0.9], rot: [Math.sin(an) * tl, R() * 3, -Math.cos(an) * tl] })); }
  return still(root);
} };

M.pylon = { size: [20, 70, 20], make() {
  const root = grp();
  root.add(cyl(8, 9.4, 4, GREY, { at: [0, 2, 0], seg: 10 }), cyl(2.4, 5, 48, '#e8eef8', { at: [0, 28, 0], seg: 8 }), ball(4.6, '#ffe66a', { at: [0, 57, 0], seg: 12, rough: 0.3, glow: 2.4 }), ring(7, 0.5, '#ffe66a', { at: [0, 57, 0], rot: [1.2, 0.3, 0], rseg: 4, seg: 18, ...NEON }), cone(1.5, 8, '#e8eef8', { at: [0, 65.6, 0], seg: 6 }), cyl(3.4, 2.6, 2, GREY, { at: [0, 52.6, 0], seg: 8 }));
  for (let i = 0; i < 3; i++) root.add(grp({ rot: [0, i * 2.09, 0] }, prism([[0, 0], [9, 0], [3.6, 16], [0, 18]], 1.2, BLUE, { at: [0, 4, 0], bevel: 0.3 })));
  [[24, 5.2], [34, 4.6], [43, 4]].forEach(([y, r]) => root.add(ring(r, 0.7, CYAN, { at: [0, y, 0], rot: FLAT, rseg: 5, seg: 14, ...NEON })));
  return still(root);
} };

M.teleporter = { size: [44, 50, 44], make() {
  const root = grp(), st = grp(), O = { own: true, rough: 0.3, glow: 2.2, opacity: 0.9 };
  st.add(cyl(22, 22, 3, '#3a3f52', { at: [0, 1.5, 0], seg: 20 }), cyl(19, 20.4, 1.4, '#e8eef8', { at: [0, 3.6, 0], seg: 20 }), ring(17, 1, CYAN, { at: [0, 4.3, 0], rot: FLAT, rseg: 5, seg: 24, ...NEON }), cyl(13, 13, 0.5, CYAN, { at: [0, 4.3, 0], seg: 20, ...LIT }));
  for (let i = 0; i < 3; i++) { const c = Math.cos(i * 2.09 + 0.5) * 19.4, s = Math.sin(i * 2.09 + 0.5) * 19.4; st.add(cyl(1.6, 2.2, 8, GREY, { at: [c, 7, s], seg: 6 }), ball(1.9, CYAN, { at: [c, 11.6, s], seg: 8, ...NEON })); }
  const rings = [0, 1, 2].map(() => { return ring(14.5, 0.6, CYAN, { rot: FLAT, rseg: 4, seg: 20, mat: mat(CYAN, O), shadow: false }); });
  const col = cyl(14.5, 14.5, 42, CYAN, { at: [0, 26, 0], seg: 16, open: true, glow: 1, opacity: 0.12, side: 2, shadow: false });
  bake(st); root.add(st, col, ...rings);
  let on = 1;
  return { root, update(s, dt) {
    const t = s.t || 0; on = ease(on, (s.on ?? 1) ? 1 : 0, 6, dt); col.visible = on > 0.05;
    rings.forEach((r, i) => { const p = (t * 0.45 + i / 3) % 1; r.visible = on > 0.05; r.position.y = 5 + p * 41; r.scale.setScalar(1 - p * 0.25); r.material.opacity = on * Math.min(1, p * 6) * (1 - p) * 0.95; });
  } };
} };

M.robotstatue = { size: [30, 64, 22], make() {
  const root = grp(), C = '#8fb8c8', O = { rough: 0.4, metal: 0.4 }, D = '#5f8898';
  root.add(box(26, 3, 21, STONE, { at: [0, 1.5, 0] }), box(23, 8, 18, STONE_L, { at: [0, 7, 0] }));
  [-5, 5].forEach((x) => root.add(box(6.4, 4, 9, D, { at: [x, 13, 1], ...O }), cyl(2, 2, 9, C, { at: [x, 19.4, 0], seg: 8, ...O })));
  root.add(box(18, 16, 12, C, { at: [0, 32, 0], r: 3, ...O }), cyl(3.2, 3.2, 1, '#bff6ff', { at: [0, 33, 6.2], rot: FLAT, seg: 10, glow: 1.3 }), box(10, 2, 0.8, D, { at: [0, 27, 6.2], ...O }), cyl(2.2, 2.2, 2.6, D, { at: [0, 41, 0], seg: 8, ...O }), box(14.5, 11, 11, C, { at: [0, 48, 0], r: 3, ...O }));
  [-3.4, 3.4].forEach((x) => root.add(ball(1.9, '#ffe66a', { at: [x, 49, 5.3], s: [1, 1, 0.5], seg: 8, glow: 1.4 }), cyl(1.6, 1.6, 3, D, { at: [x * 2.5, 48, 0], rot: [0, 0, HALF], seg: 8, ...O })));
  root.add(ring(3, 0.5, DARK, { at: [0, 46.2, 5.5], rot: [0, 0, Math.PI], arc: Math.PI, rseg: 4, seg: 8 }), rod([0, 53.5, 0], [0, 59, 0], 0.5, D, { seg: 5 }), ball(1.6, RED, { at: [0, 60, 0], seg: 8, glow: 1.6 }));
  root.add(rod([-9.5, 36, 0], [-12.5, 26, 1], 1.8, C, { seg: 8, ...O }), ball(2.5, D, { at: [-12.8, 24.6, 1], seg: 8, ...O }), rod([9.5, 37, 0], [13.6, 45, 0], 1.8, C, { seg: 8, ...O }), ball(2.5, D, { at: [14.2, 46.6, 0], seg: 8, ...O }), ball(2.4, D, { at: [-9.6, 37, 0], seg: 8, ...O }), ball(2.4, D, { at: [9.6, 37.4, 0], seg: 8, ...O }));
  return still(root);
} };

// ================================================================ SPACE AND SKY
const PG = 0.4; // planets shine a little by themselves: they are seen in the dark of space
M.planet = { size: [200, 200, 200], make(k, a) {
  const v = vr(a, 8), root = grp(), g = grp({ at: [0, 100, 0] }), R = 96, O = { glow: PG, rough: 0.8 }, ba = (c, r = R) => ball(r, c, { seg: 28, ...O });
  if (v === 0) { g.add(ba('#b08a6a')); spots(g, R, 14, 5, ['#8a6a52', '#9a7860', '#c9a888'], 14, 30, O); }
  else if (v === 1) { g.add(bandBall(R, ['#d9894f', '#e8b27a', '#f3d2a0', '#d9894f', '#f3d2a0', '#e8b27a', '#c9703f', '#f3d2a0', '#e8b27a', '#d9894f', '#f3d2a0', '#e8b27a'], { rot: [0.1, 0, 0.14], ...O })); spots(g, R, 1, 2, ['#c9503f'], 26, 26, { ...O, s: [1.5, 0.8, 1] }); }
  else if (v === 2) { g.add(bandBall(60, ['#2f9c8c', '#3fb8a0', '#8fe0d0', '#3fb8a0', '#2f9c8c', '#8fe0d0', '#3fb8a0'], { rot: [0, 0, 0.3], ...O }), flatRing(70, 82, '#ffe9b0', { rot: [HALF - 0.32, 0.3, 0], ...O }), flatRing(85, 97, '#e8b27a', { rot: [HALF - 0.32, 0.3, 0], ...O })); }
  else if (v === 3) { g.add(ba('#dff1ff')); spots(g, R, 16, 9, ['#ffffff', '#a9d6f5', '#8fc0ee'], 14, 34, O); }
  else if (v === 4) { g.add(ball(R, '#3a2a30', { seg: 28, rough: 0.8, glow: 0.15 })); spots(g, R, 24, 4, ['#ff4a00', '#ff8a10', '#ff3a00'], 8, 26, { glow: 0.8, rough: 0.5, sink: 0.86 }); }
  else if (v === 5) { g.add(ba('#2f7fe0')); spots(g, R, 13, 6, ['#5fc060', '#4fae4a', '#86d45c'], 24, 46, { ...O, sink: 0.72 }); spots(g, R + 2, 9, 8, ['#ffffff'], 8, 18, { ...O, s: [1.6, 0.7, 1] }); }
  else if (v === 6) { g.add(bandBall(R, ['#6a3fc0', '#8a5bd6', '#b07af0', '#8a5bd6', '#6a3fc0', '#b07af0', '#8a5bd6', '#6a3fc0'], { rot: [0.3, 0, -0.2], ...O })); spots(g, R, 7, 12, ['#ff8ad8', '#ffc2ec'], 10, 22, O); g.add(ball(11, '#f5d7ff', { at: [70, 64, 46], seg: 12, ...O })); }
  else g.add(bandBall(R, ['#ff6fa8', '#fff4e0', '#35b8a8', '#fff4e0', '#ff6fa8', '#fff4e0', '#35b8a8', '#fff4e0', '#ff6fa8', '#fff4e0', '#35b8a8', '#fff4e0'], { rot: [0.2, 0, 0.5], ...O }));
  root.add(g);
  return still(root);
} };
M.moon = { size: [80, 80, 80], make(k, a) {
  const v = vr(a, 3), root = grp(), g = grp({ at: [0, 40, 0] }), O = { glow: PG, rough: 0.85 }, C = ['#c9ccd6', '#f5d98a', '#bfe6f5'][v];
  g.add(ball(38, C, { seg: 20, ...O })); spots(g, 38, 12, v + 3, v === 2 ? ['#ffffff', '#e6f6ff'] : [dim(C, 0.14), dim(C, 0.24)], 5, 13, O);
  if (v === 2) g.add(flatRing(43, 48, '#e6f6ff', { rot: [HALF - 0.4, 0, 0.2], ...O }));
  root.add(g);
  return still(root);
} };
M.asteroid = { size: [30, 30, 30], make(k, a) {
  const v = vr(a, 5), root = grp(), C = tintOf(a, ['#8f8a86', '#8a6a52', '#a8604a', '#4f5068', '#b9d6e6'][v]), O = { glow: 0.2 };
  root.add(rk(12, C, { at: [0, 15, 0], s: [[1.1, 0.85, 0.95], [0.9, 1.05, 1], [1.15, 0.8, 0.8], [1, 0.95, 1.05], [0.95, 1, 0.9]][v], seed: 30 + v * 3, amp: 0.26, seg: 8, ...O }), rk(4.2, dim(C, 0.15), { at: [[9, 22, 5], [-9, 8, 6], [8, 9, -7], [-8, 23, -3], [9, 20, -6]][v], seed: 50 + v, ...O }));
  if (v === 3) [[4, 24, 3, 0.3, 0.2], [-8, 17, 7, 0.9, 0.8], [8, 13, 8, -0.8, 0.9], [-3, 6, -8, 2.6, -0.5]].forEach(([x, y, z, rz, rx]) => root.add(cone(1.9, 7, '#a98bff', { at: [x, y, z], rot: [rx, 0, -rz], seg: 5, flat: true, glow: 1.4, rough: 0.25 })));
  if (v === 4) spots(grpAt(root, [0, 15, 0]), 11, 6, 3, ['#ffffff'], 2, 4, { glow: 0.5, rough: 0.3, sink: 0.5 });
  return still(root);
} };
function grpAt(root, at) { const g = grp({ at }); root.add(g); return g; }
M.spacejunk = { size: [30, 30, 30], make(k, a) {
  const v = vr(a, 5), root = grp(), g = grp({ at: [0, 15, 0], rot: [[0.4, 0.5, 0.3], [0.2, 0.4, 0.5], [0.5, 0.6, 0.9], [-0.5, 0.3, 0.4], [0.5, 0.6, 0.3]][v] });
  if (v === 0) g.add(box(26, 1, 12, NAVY, { rough: 0.25, metal: 0.3 }), box(26.6, 0.6, 12.6, STEEL, MET), box(0.5, 1.3, 12, '#8fb4ff', { at: [-6.5, 0, 0] }), box(0.5, 1.3, 12, '#8fb4ff', { at: [6.5, 0, 0] }), box(26, 1.3, 0.5, '#8fb4ff'), rod([0, 0, 6], [0, 0, 13], 0.7, GREY), box(4, 3, 3, GREY, { at: [0, 0, 13] }), box(7, 1, 6, NAVY, { at: [15, 2.4, -2], rot: [0.3, 0.4, 0.7], rough: 0.25, metal: 0.3 }));
  else if (v === 1) g.add(pill(5, 12, '#e8eef8', { rot: [0, 0, HALF], seg: 10 }), cyl(5.2, 5.2, 2.4, ORANGE, { at: [-3, 0, 0], rot: [0, 0, HALF], seg: 10 }), cyl(5.2, 5.2, 1.2, DARK, { at: [4, 0, 0], rot: [0, 0, HALF], seg: 10 }), cone(3, 4.6, GREY, { at: [12.6, 0, 0], rot: [0, 0, HALF], seg: 8, ...MET }), tube([[-9, 3, 0], [-11, 7, 2], [-8, 10, 4], [-10, 13, 3]], 0.5, GREY, { seg: 8 }));
  else if (v === 2) { [[-3, -3], [3, -3], [3, 3], [-3, 3]].forEach(([y, z], i, L) => { g.add(rod([-13, y, z], [13, y, z], 0.6, YEL, MET)); const n = L[(i + 1) % 4]; for (let j = 0; j < 4; j++) g.add(rod([-13 + j * 6.5, y, z], [-6.5 + j * 6.5, n[0], n[1]], 0.4, STEEL, MET)); }); g.add(box(2, 7.4, 7.4, DARK, { at: [-13, 0, 0] }), box(2, 7.4, 7.4, DARK, { at: [10, 0, 0], rot: [0.3, 0, 0.2] })); }
  else if (v === 3) g.add(bowl(11, 4.4, '#eef2fa'), rod([0, 0.6, 0], [3, 8, 1], 0.5, GREY), ball(1.4, ORANGE, { at: [3.2, 8.6, 1], seg: 6, glow: 1.6 }), cyl(1.4, 1.4, 6, GREY, { at: [0, -3, 0], seg: 6 }), box(5, 3, 5, GREY, { at: [0, -6.4, 0], rot: [0.3, 0.4, 0] }), box(8, 0.5, 4, NAVY, { at: [-2, -8.6, 3], rot: [0.5, 0, 0.5] }));
  else { g.add(box(14, 14, 14, GREY, { r: 1, ...MET }), box(14.4, 3, 14.4, YEL), box(15, 15, 3, DARK), box(3, 15, 15, DARK), box(5, 5, 0.8, '#7dff8a', { at: [0, 0, 7.4], ...BULB })); }
  root.add(g);
  return still(root);
} };

M.station = { size: [120, 80, 120], make() {
  const root = grp(), O = { rough: 0.5, glow: 0.2 };
  root.add(cyl(10, 10, 46, WHITE, { at: [0, 40, 0], seg: 12, ...O }), dome(10, '#dff4ff', { at: [0, 63, 0], s: [1, 0.6, 1], ...O }), cyl(10.4, 10.4, 4, ORANGE, { at: [0, 52, 0], seg: 12, ...O }), cyl(10.4, 10.4, 4, BLUE, { at: [0, 28, 0], seg: 12, ...O }), ring(44, 5, '#dfe5f0', { at: [0, 40, 0], rot: FLAT, rseg: 8, seg: 24, ...O }));
  for (let i = 0; i < 4; i++) { const c = Math.cos(i * HALF + 0.785), s = Math.sin(i * HALF + 0.785); root.add(rod([c * 9, 40, s * 9], [c * 41, 40, s * 41], 2, GREY, { seg: 6, ...O })); }
  for (let i = 0; i < 12; i++) { const c = Math.cos((i * TAU) / 12), s = Math.sin((i * TAU) / 12); root.add(ball(1.9, PANE, { at: [c * 49.2, 40, s * 49.2], seg: 6, glow: 2.2 })); }
  root.add(rod([0, 66, 0], [0, 72, 0], 1, GREY), box(60, 0.8, 1.4, GREY, { at: [0, 71, 0] }), ball(1.6, RED, { at: [0, 78, 0], seg: 6, glow: 2.2 }), rod([0, 72, 0], [0, 77, 0], 0.4, GREY));
  [-24, 24].forEach((x) => root.add(box(26, 0.8, 12, NAVY, { at: [x, 71.4, 0], rough: 0.25, metal: 0.3, glow: 0.3 }), box(0.5, 1, 12, '#8fb4ff', { at: [x, 71.5, 0] }), box(26, 1, 0.5, '#8fb4ff', { at: [x, 71.5, 0] })));
  root.add(cyl(4, 6, 6, GREY, { at: [0, 14, 0], seg: 10, ...O }), grp({ at: [0, 11, 0], rot: [Math.PI, 0, 0] }, bowl(11, 5, '#eef2fa', O), ball(1.5, CYAN, { at: [0, 8, 0], seg: 6, glow: 2 }), rod([0, 0, 0], [0, 8, 0], 0.4, GREY)));
  return still(root);
} };

M.cloudpuff = { size: [70, 30, 40], make(k, a) {
  const v = vr(a, 3), C = tintOf(a, '#ffffff');
  const L = [[[0, 13, 0, 13], [-15, 10, 2, 9.5], [15, 10.5, -2, 10], [-25, 8, 0, 6.5], [26, 8, 0, 6.5], [5, 19, -3, 9], [-6, 9, 8, 8], [8, 8, 8, 7]],
    [[0, 9, 0, 8.5], [-12, 8, 2, 7.5], [12, 8.5, -2, 8], [-22, 7, 0, 6.5], [23, 7.5, 1, 7], [-30, 6, 0, 5], [31, 6, 0, 5], [4, 12, -3, 6.5], [-8, 11.5, 3, 6]],
    [[0, 11, 0, 11], [-12, 9, 2, 8.5], [13, 9, -2, 9], [2, 20, 0, 8.5], [-4, 25, 1, 5.5], [8, 16, 3, 6.5], [-22, 7, 0, 6], [23, 7, 0, 6]]][v];
  return still(bake(grp({}, ...L.map(([x, y, z, r], i) => lump(r, C, { at: [x, y, z], seed: i + 1, amp: 0.05, seg: 9, rough: 0.95, glow: 0.12 })))));
} };

M.galaxy = { size: [300, 300, 20], make(k, a) {
  const v = vr(a, 3), root = grp(), g = grp({ at: [0, 150, 0], rot: [0, 0, 0.3] }), R = rng(v + 3), A = ['#5f8fff', '#ff8a3a', '#3fd0a8'][v], B = ['#cfe6ff', '#ffe6a8', '#d8ffe8'][v], P = ['#ff7ad0', '#ff5a7a', '#c8ff7a'][v];
  [0, Math.PI].forEach((ph) => g.add(spiral(1.15, 16, 146, 46, 10, ph, A, { glow: 1.1, rough: 0.6 }), spiral(1.15, 14, 138, 16, 3, ph + 0.05, B, { at: [0, 0, 1.2], glow: 2.2, rough: 0.6 })));
  [HALF, -HALF].forEach((ph) => g.add(spiral(0.85, 20, 112, 22, 4, ph, P, { at: [0, 0, 0.6], glow: 1.4, rough: 0.6 })));
  g.add(cyl(40, 40, 1.6, A, { rot: FLAT, at: [0, 0, 0.4], seg: 24, glow: 1.3 }), ball(24, B, { s: [1, 1, 0.4], seg: 16, glow: 2 }), ball(13, '#ffffff', { at: [0, 0, 3], s: [1, 1, 0.5], seg: 12, glow: 2.6 }));
  for (let i = 0; i < 46; i++) { const arm = i % 2 ? Math.PI : 0, t = R(), an = arm + t * 1.15 * TAU + (R() - 0.5) * 0.5, r = lerp(22, 144, t) + (R() - 0.5) * 16; g.add(ball(1.2 + R() * 2.2, i % 5 ? '#ffffff' : P, { at: [Math.cos(an) * r, Math.sin(an) * r, 2 + R() * 3], seg: 6, glow: 2.6 })); }
  root.add(g);
  return still(root);
} };

M.comet = { size: [30, 30, 90], make() {
  const root = grp(), g = grp({ at: [0, 15, 0] }), X = [-HALF, 0, 0];
  g.add(rk(9.5, '#dff4ff', { at: [0, 0, 33], seed: 4, seg: 8, glow: 1.2, rough: 0.4 }), cone(6.4, 72, '#e8f8ff', { at: [0, 0, -6], rot: X, seg: 10, glow: 2.2 }), cone(8.8, 60, '#8fd4ff', { at: [0, 0, 0], rot: X, seg: 10, glow: 1.2, opacity: 0.4, shadow: false }));
  [[5, 3, 6, 1.6], [-6, -2, -8, 1.3], [3, -5, -22, 1.1], [-3, 4, -30, 0.9], [0, 0, -42, 1]].forEach(([x, y, z, r]) => g.add(ball(r, '#ffffff', { at: [x, y, z], seg: 6, glow: 2.6 })));
  root.add(g);
  return still(root);
} };

// ================================================================ GAME PIECES
M.portalring = { size: [80, 86, 16], make(k, a) {
  const v = vr(a, 6), root = grp(), st = grp(), sw = grp({ at: [0, 44, 0] }), C = tintOf(a, CRY[v]), L = lite(C, 0.5);
  st.add(box(40, 4, 14, '#3a3f52', { at: [0, 2, 0] }), box(14, 6, 15, GREY, { at: [-15, 3, 0] }), box(12, 2, 13, STEEL, { at: [-15, 7, 0] }), box(14, 6, 15, GREY, { at: [15, 3, 0] }), box(12, 2, 13, STEEL, { at: [15, 7, 0] }), ring(36, 4, '#e8eef8', { at: [0, 44, 0], rseg: 8, seg: 28, ...MET }), ring(32.4, 1.3, C, { at: [0, 44, 0], rseg: 5, seg: 28, ...NEON }));
  for (let i = 0; i < 8; i++) { const an = i * 0.785 + 0.39; st.add(box(5, 3, 9.6, C, { at: [Math.cos(an) * 37, 44 + Math.sin(an) * 37, 0], rot: [0, 0, an], ...BULB })); }
  const disc = cyl(31.6, 31.6, 0.6, dim(C, 0.5), { rot: FLAT, seg: 24, glow: 0.7, opacity: 0.8, shadow: false });
  sw.add(disc); [0, 2.09, 4.19].forEach((ph) => sw.add(spiral(0.8, 4, 30, 9, 2, ph, C, { at: [0, 0, 0.6], glow: 1.3, shadow: false }), spiral(0.8, 4, 30, 9, 2, ph, C, { at: [0, 0, -0.6], glow: 1.3, shadow: false }), spiral(0.8, 5, 29, 2.4, 0.6, ph + 0.12, L, { at: [0, 0, 0.9], glow: 2.2, shadow: false }), spiral(0.8, 5, 29, 2.4, 0.6, ph + 0.12, L, { at: [0, 0, -0.9], glow: 2.2, shadow: false })));
  sw.add(ball(3.4, '#ffffff', { s: [1, 1, 0.5], seg: 8, glow: 2.6 }));
  const lp = lamp(C, 0.9, 130, { at: [0, 44, 6] });
  bake(st); root.add(st, sw, lp);
  let on = 1;
  return { root, update(s, dt) {
    const t = s.t || 0; on = ease(on, (s.on ?? 1) ? 1 : 0, 6, dt);
    sw.rotation.z = -t * 1.5; const q = Math.max(0.001, on) * (1 + Math.sin(t * 3.1) * 0.025); sw.scale.set(q, q, 1); sw.visible = on > 0.02; lp.userData.lamp.strength = on * (0.85 + Math.sin(t * 4) * 0.1);
  } };
} };

M.button = { size: [20, 6, 20], make() {
  const root = grp(), m = mat(RED, { own: true, rough: 0.35, glow: 0.5 }), CR = new THREE.Color(RED), CG = new THREE.Color(GREEN);
  root.add(cyl(10, 10, 2, '#3a3f52', { at: [0, 1, 0], seg: 14 }), cyl(8.6, 9.2, 1, '#c8d0e0', { at: [0, 2.5, 0], seg: 14, ...MET }));
  const cap = grp({ at: [0, 3, 0] }, cyl(6.6, 7.4, 2.2, RED, { at: [0, 1.1, 0], seg: 14, mat: m }), cyl(5, 6.6, 0.8, RED, { at: [0, 2.6, 0], seg: 14, mat: m }));
  root.add(cap);
  let d = 0;
  return { root, update(s, dt) { d = ease(d, s.down ? 1 : 0, 14, dt); cap.position.y = 3 - d * 2.1; m.color.lerpColors(CR, CG, d); m.emissive.copy(m.color); m.emissiveIntensity = 0.25 + d * 0.6; } };
} };

M.lever = { size: [22, 22, 12], make() {
  const root = grp(), arm = grp({ at: [0, 4, 0], rot: [0, 0, 0.65] }), mr = mat(RED, { own: true, rough: 0.3, glow: 1.6 }), mg = mat(GREEN, { own: true, rough: 0.3, glow: 0.1 });
  root.add(box(15, 4, 10, '#3a3f52', { at: [0, 2, 0], r: 1 }), box(10, 1, 3, '#23263a', { at: [0, 4.1, 0] }), ball(1.1, RED, { at: [-5.6, 4.2, 3.4], seg: 6, mat: mr }), ball(1.1, GREEN, { at: [5.6, 4.2, 3.4], seg: 6, mat: mg }), cyl(2, 2, 4, STEEL, { at: [0, 4, 0], rot: FLAT, seg: 8, ...MET }));
  arm.add(cyl(0.9, 1.1, 14, STEEL, { at: [0, 7, 0], seg: 6, ...MET }), ball(2.8, YEL, { at: [0, 15, 0], seg: 10, rough: 0.35 })); root.add(arm);
  let p = 0;
  return { root, update(s, dt) { p = ease(p, clamp(+s.on || 0, 0, 1), 12, dt); arm.rotation.z = lerp(0.65, -0.65, p); mr.emissiveIntensity = (1 - p) * 0.9 + 0.05; mg.emissiveIntensity = p * 0.9 + 0.05; } };
} };

M.chest = { size: [26, 22, 18], make() {
  const root = grp(), st = grp(), lid = grp({ at: [0, 11, -8] }), GM = { rough: 0.3, metal: 0.5 };
  st.add(box(24, 11, 16, WOOD, { at: [0, 5.5, 0], r: 0.8 }), box(3, 11.5, 16.5, GOLD, { at: [-8, 5.5, 0], ...GM }), box(3, 11.5, 16.5, GOLD, { at: [8, 5.5, 0], ...GM }), box(24.5, 1.4, 16.5, GOLD, { at: [0, 10.4, 0], ...GM }), box(24.4, 1.4, 16.4, WOOD_D, { at: [0, 0.7, 0] }));
  st.add(lump(8, GOLD, { at: [0, 10.4, 0], s: [1.25, 0.42, 0.8], seed: 3, seg: 8, rough: 0.3, metal: 0.4, glow: 0.8 }), ball(1.5, '#ff6fd0', { at: [-4, 13, 2], seg: 6, glow: 1.4 }), ball(1.3, CYAN, { at: [4, 13, -1], seg: 6, glow: 1.4 }), ball(1.2, '#7dff8a', { at: [0, 13.6, 3], seg: 6, glow: 1.4 }));
  lid.add(halfCyl(WOOD, { at: [0, 0, 8], s: [24, 6.4, 8] }), halfCyl(GOLD, { at: [-8, 0, 8], s: [3, 6.7, 8.3], ...GM }), halfCyl(GOLD, { at: [8, 0, 8], s: [3, 6.7, 8.3], ...GM }), box(4.4, 5, 1.4, GOLD, { at: [0, -0.6, 16.3], ...GM }), box(1.2, 2, 1.6, DARK, { at: [0, -1, 16.4] }));
  bake(st); root.add(st, lid);
  let p = 0;
  return { root, update(s, dt) { p = ease(p, clamp(+s.open || 0, 0, 1), 9, dt); lid.rotation.x = -p * 1.9; } };
} };

M.key = { size: [10, 22, 4], make() {
  const root = grp(), g = grp({ at: [0, 11.2, 0] }), O = { rough: 0.3, metal: 0.5, glow: 0.7 };
  g.add(ring(3.2, 1.1, GOLD, { at: [0, 5, 0], rseg: 6, seg: 14, ...O }), cyl(0.9, 0.9, 11.4, GOLD, { at: [0, -2.4, 0], seg: 6, ...O }), box(3, 1.6, 1.1, GOLD, { at: [2, -6.8, 0], ...O }), box(2.4, 1.6, 1.1, GOLD, { at: [1.7, -4, 0], ...O }), ball(1.2, GOLD, { at: [0, -8.2, 0], seg: 6, ...O }));
  root.add(g);
  return { root, update(s, dt) { const t = s.t || 0; g.rotation.y = t * 2.4; g.position.y = 11.2 + Math.sin(t * 2.6) * 1.2; } };
} };

M.powercell = { size: [14, 26, 14], make() {
  const root = grp(), g = grp({ at: [0, 14, 0] }), m = mat('#7dff8a', { own: true, rough: 0.3, glow: 2 });
  g.add(cyl(4.5, 4.5, 12, '#7dff8a', { seg: 10, mat: m }), cyl(5.3, 5.3, 3, '#c8d0e0', { at: [0, 7.5, 0], seg: 10, ...MET }), cyl(5.3, 5.3, 3, '#c8d0e0', { at: [0, -7.5, 0], seg: 10, ...MET }), cyl(2, 2, 2, GOLD, { at: [0, 10, 0], seg: 8, ...MET }), cyl(4.75, 4.75, 0.9, DARK, { at: [0, 3, 0], seg: 10 }), cyl(4.75, 4.75, 0.9, DARK, { at: [0, -3, 0], seg: 10 }));
  root.add(g);
  return { root, update(s, dt) { const t = s.t || 0; g.rotation.y = t * 1.6; g.rotation.z = 0.18; g.position.y = 14 + Math.sin(t * 2.2) * 1.5; m.emissiveIntensity = 0.85 + Math.sin(t * 5) * 0.25; } };
} };

M.starcore = { size: [26, 30, 26], make() {
  const root = grp(), g = grp({ at: [0, 16, 0] }), O = { flat: true, rough: 0.25, glow: 2 }, C = '#ffe66a';
  g.add(ball(5.4, '#fff6c0', { seg: 8, flat: true, rough: 0.25, glow: 2.5 }));
  [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach((d) => g.add(spike(d, 3.6, 9, 3, C, O)));
  [-1, 1].forEach((x) => [-1, 1].forEach((y) => [-1, 1].forEach((z) => g.add(spike([x, y, z], 2.4, 5.6, 3.4, '#ffd23a', O)))));
 
  const lp = lamp(C, 1, 120, { at: [0, 16, 0] });
  root.add(g, lp);
  return { root, update(s, dt) { const t = s.t || 0; g.rotation.y = t * 1.3; g.rotation.x = Math.sin(t * 0.9) * 0.3; g.position.y = 16 + Math.sin(t * 2) * 1.2; g.scale.setScalar(1 + Math.sin(t * 4.2) * 0.06); lp.userData.lamp.strength = 0.9 + Math.sin(t * 4.2) * 0.2; } };
} };

M.cage = { size: [40, 44, 40], make() {
  const root = grp(), C = '#d9b04a', O = { rough: 0.35, metal: 0.5 };
  root.add(cyl(18, 19.4, 3, C, { at: [0, 1.5, 0], seg: 14, ...O }), cyl(18, 18, 2, C, { at: [0, 34, 0], seg: 14, ...O }), dome(18, C, { at: [0, 35, 0], s: [1, 0.36, 1], seg: 14, ...O }), ring(3, 0.8, C, { at: [0, 43.4, 0], rseg: 5, seg: 12, ...O }), ball(1.6, C, { at: [0, 41.4, 0], seg: 6, ...O }));
  for (let i = 0; i < 12; i++) { const c = Math.cos((i * TAU) / 12 + 0.26) * 16.6, s = Math.sin((i * TAU) / 12 + 0.26) * 16.6; root.add(cyl(0.8, 0.8, 30, C, { at: [c, 18, s], seg: 5, ...O })); }
  root.add(ring(16.6, 0.7, C, { at: [0, 18, 0], rot: FLAT, rseg: 4, seg: 16, ...O }), box(5, 6, 2.4, RED, { at: [0, 17, 17.2] }), ring(1.8, 0.6, STEEL, { at: [0, 20.6, 17.2], arc: Math.PI, rseg: 4, seg: 8, ...MET }), ball(0.9, DARK, { at: [0, 17, 18.5], seg: 6 }));
  return still(root);
} };

M.spikes = { size: [30, 10, 30], make() {
  const root = grp();
  root.add(box(30, 2, 30, '#5a6072', { at: [0, 1, 0] }));
  for (let i = 0; i < 9; i++) { const x = ((i % 3) - 1) * 9.4, z = (Math.floor(i / 3) - 1) * 9.4; root.add(cyl(1.3, 3.8, 7, '#c8d0e0', { at: [x, 5.5, z], seg: 6, ...MET }), cyl(0.5, 1.3, 1.5, '#eef2fa', { at: [x, 9.7, z], seg: 6, ...MET }), cyl(4.2, 4.2, 0.6, DARK, { at: [x, 2.2, z], seg: 6 })); }
  return still(root);
} };

M.lavapool = { size: [60, 3, 60], make() {
  const root = grp(), R = rng(8);
  root.add(lathe([[22, 0], [30, 0], [29, 2], [25.4, 2.7], [23, 1.2]], '#3a3340', { seg: 16, flat: true, rough: 0.85 }), cyl(24, 24, 1, '#ff4a00', { at: [0, 0.9, 0], seg: 16, rough: 0.4, glow: 0.8 }));
  for (let i = 0; i < 6; i++) { const an = R() * TAU, d = R() * 16; root.add(ball(2 + R() * 3, '#ff9a1e', {  at: [Math.cos(an) * d, 1.3, Math.sin(an) * d], s: [1.4, 0.16, 1], rot: [0, R() * 3, 0], seg: 8, glow: 1.2 })); }
  for (let i = 0; i < 7; i++) root.add(rk(2.6 + (i % 3), '#4a4252', { at: [Math.cos(i * 0.9 + 0.3) * 27.4, 1.6, Math.sin(i * 0.9 + 0.3) * 27.4], s: [1.2, 0.6, 1], seed: i + 3 }));
  return still(root);
} };

M.geyser = { size: [24, 70, 24], make() {
  const root = grp(), st = grp(), jet = grp({ at: [0, 4, 0] }), W = '#cfeeff';
  st.add(lathe([[4, 3], [5.4, 6], [8.4, 5], [11.4, 0], [0, 0]], CLIFF, { seg: 10, flat: true, rough: 0.85 }), cyl(4.6, 4.6, 0.5, WATER, { at: [0, 4.6, 0], seg: 10, rough: 0.2 }));
  for (let i = 0; i < 5; i++) st.add(rk(2.6 + (i % 2), i % 2 ? '#8a7a6c' : CLIFF, { at: [Math.cos(i * 1.26) * 10, 1.4, Math.sin(i * 1.26) * 10], s: [1, 0.7, 1], seed: i + 2 }));
  jet.add(cyl(3.2, 4.4, 58, W, { at: [0, 29, 0], seg: 10, rough: 0.2, glow: 1.2 }), cyl(1.8, 2.4, 60, '#ffffff', { at: [0, 30, 0], seg: 8, glow: 1.6 }));
  const tops = [[0, 60, 0, 5.4], [3.6, 57, 1, 3.8], [-3.4, 58, -1.4, 3.6], [0.6, 56, 3.6, 3.2], [-1, 57, -3.8, 3.2]].map(([x, y, z, r]) => { const b = ball(r, '#ffffff', { at: [x, y, z], seg: 8, rough: 0.3, glow: 1.3 }); jet.add(b); return b; });
  bake(st); root.add(st, jet);
  let on = 0;
  return { root, update(s, dt) {
    const t = s.t || 0; on = ease(on, s.on ? 1 : 0, 5, dt);
    jet.visible = on > 0.02; jet.scale.set(0.6 + on * 0.4, Math.max(0.001, on * (1 + Math.sin(t * 9) * 0.03)), 0.6 + on * 0.4);
    tops.forEach((b, i) => { b.scale.setScalar(1 + Math.sin(t * 7 + i * 1.9) * 0.18); });
  } };
} };

M.beacon = { size: [22, 70, 22], make() {
  const root = grp(), st = grp(), m = mat('#ffe66a', { own: true, rough: 0.3, glow: 2.4 }), CO = new THREE.Color('#ffe66a'), CF = new THREE.Color('#6a6f80');
  st.add(cyl(10, 11, 4, GREY, { at: [0, 2, 0], seg: 12 }));
  for (let i = 0; i < 4; i++) st.add(cyl(7.25 - i * 0.75, 8 - i * 0.75, 12, i % 2 ? WHITE : RED, { at: [0, 10 + i * 12, 0], seg: 12 }));
  st.add(cyl(7.6, 7.6, 2, DARK, { at: [0, 53, 0], seg: 12 }), cone(6.6, 5, RED, { at: [0, 67.5, 0], seg: 12 }), cyl(6.2, 6.2, 1, DARK, { at: [0, 65, 0], seg: 12 }), box(4, 7, 1.4, DARK, { at: [0, 5.5, 8.2] }));
  for (let i = 0; i < 4; i++) st.add(rod([Math.cos(i * HALF) * 5.8, 54, Math.sin(i * HALF) * 5.8], [Math.cos(i * HALF) * 5.8, 65, Math.sin(i * HALF) * 5.8], 0.5, DARK, { seg: 4 }));
  const bulb = ball(5, '#ffe66a', { at: [0, 59.5, 0], seg: 12, mat: m }), beams = grp({ at: [0, 59.5, 0] });
  beams.add(cone(5, 20, '#fff3a0', { at: [11, 0, 0], rot: [0, 0, HALF], seg: 8, glow: 1.6, opacity: 0.22, shadow: false }), cone(5, 20, '#fff3a0', { at: [-11, 0, 0], rot: [0, 0, -HALF], seg: 8, glow: 1.6, opacity: 0.22, shadow: false }));
 
  const lp = lamp('#ffe66a', 0, 170, { at: [0, 59.5, 0] });
  bake(st); root.add(st, bulb, beams, lp);
  let on = 0;
  return { root, update(s, dt) {
    const t = s.t || 0; on = ease(on, s.on ? 1 : 0, 8, dt);
    m.color.lerpColors(CF, CO, on); m.emissive.copy(m.color); m.emissiveIntensity = on * (1.1 + Math.sin(t * 6) * 0.12);
    beams.rotation.y = t * 2.2; beams.scale.setScalar(Math.max(0.001, on)); beams.visible = on > 0.02; lp.userData.lamp.strength = on * 1.6;
  } };
} };

M.arrowsign = { size: [30, 34, 6], make() {
  const root = grp(), A = [[-12, -5], [4, -5], [4, -8.5], [13.6, 0], [4, 8.5], [4, 5], [-12, 5]];
  root.add(cyl(1.3, 1.7, 30, WOOD, { at: [0, 15, 0], seg: 6 }), ball(1.8, WOOD_D, { at: [0, 30.4, 0], seg: 6 }), prism(A.map(([x, y]) => [x * 1.1, y * 1.13]), 1.2, WOOD_D, { at: [0, 22, 1.2], bevel: 0.3 }), prism(A, 1.6, YEL, { at: [0, 22, 1.9], bevel: 0.4 }));
  return still(root);
} };

M.crate2 = { size: [22, 22, 22], make(k, a) {
  const v = vr(a, 2), root = grp(), C = v ? WOOD_L : '#5f7fb8', E = v ? WOOD_D : '#3a3f52', P = v ? WOOD : YEL;
  root.add(box(19.6, 19.6, 19.6, C, { at: [0, 11, 0] }), box(21.6, 2.6, 21.6, E, { at: [0, 2.3, 0] }), box(21.6, 2.6, 21.6, E, { at: [0, 19.7, 0] }));
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, z]) => root.add(box(3, 20.6, 3, P, { at: [x * 9.4, 11, z * 9.4] })));
  if (v) [0, 1, 2, 3].forEach((i) => root.add(grp({ rot: [0, i * HALF, 0] }, box(21, 2.2, 1, WOOD, { at: [0, 11, 10], rot: [0, 0, 0.72] }))));
  else root.add(cyl(4.4, 4.4, 1, WHITE, { at: [0, 11, 9.9], rot: FLAT, seg: 12 }), cyl(3, 3, 1.4, CYAN, { at: [0, 11, 9.9], rot: FLAT, seg: 10, ...BULB }), cyl(4.4, 4.4, 1, WHITE, { at: [0, 11, -9.9], rot: FLAT, seg: 12 }), box(1, 12, 6, WHITE, { at: [9.9, 11, 0] }), box(1, 12, 6, WHITE, { at: [-9.9, 11, 0] }));
  return still(root);
} };

export const MODELS = M;
