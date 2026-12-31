// A place you can walk around in, in every direction: the walking engine of Heroes of the Universes.
// A stage file (src/uni/stages/*.js) describes a place and its story; this builds it and runs it.
//
// ============================== HOW TO WRITE A WALKING STAGE ==============================
// export default {
//   id: 'home', name: 'TEAM JUSTICE BASE', kind: 'walk', music: 'uni_home',
//   avatar: 'hero' | 'robot',          who walks: the heroes (30 tall), or the giant robot (96 tall: build the world small!)
//   look: { sky: [top, horizon, bottom], fog: [color, near, far], sun: { dir, color, power }, amb: {...}, rim: {...}, stars }   (see gfx.js)
//   build(b) { ... }                   make the place (runs on every player's device: use b.rnd(), never Math.random())
//   async script(sc) { ... }           the story (runs only on the device that hosts the game)
// };
//
// Units: a hero is 24 wide and 30 tall and runs 118 a second, jumps about 47 high and 150 far. The robot is 96 tall, runs 190,
// jumps about 120 high. y is UP. Angles (ry, yaw) are in radians; a thing with ry 0 faces +z; ry = Math.atan2(dx, dz) faces (dx, dz).
//
// ---- build(b): b is the world ----
//   b.k (the kit: box, ball, cyl, cone, cap, torus, tube, lathe, slab, puffs, decal, lamp, bake, mat, mix...), b.THREE, b.MODELS, b.rnd() (0..1)
//   b.terrain({ h(x, z) → y, color(x, z, y, slope) → '#hex', size: [w, d], center: [x, z], seg: 120, rough })   the ground; without it there is none
//   b.water(y, { color, opacity, deadly })      a flat sea at height y (deadly: falling in costs a heart and puts you back on land)
//   b.add(obj, { at, rot, s })                  a thing to look at (no bumping into it); returns obj
//   b.solid(obj | null, { at: [x, y, z], size: [w, h, d], yaw, r, id })   something you bump into and can stand on. `at` is the MIDDLE OF
//        ITS BOTTOM; size is its box (or r + size[1] for a round pillar). obj (if given) is placed at `at` and turned by yaw.
//   b.box(w, h, d, color, { at, yaw, id, r: rounded edges, rough, metal, glow, name })    a block you see AND bump into (walls, steps, platforms)
//   b.model(name, { at, ry, s, frame, variant, act, state: {...}, solid: [w, h, d] | true, id, name })   a model from MODELS, kept moving
//        (returns { root, state }: change state.act etc. any time). solid: true uses the model's own size.
//   b.platform({ at, size: [w, h, d], color, to: [x, y, z], secs, wait, id, obj })   a platform that glides between `at` and `to`
//   b.gem(x, y, z)  b.gemLine([x, y, z], [x, y, z], n)  b.gemRing(x, y, z, radius, n)  b.heart(x, y, z)     (y: the middle of the gem; a hero's reach is ~12..40 above the ground)
//   b.item(id, name | obj, { at, s })           a special thing to pick up → the event 'item:<id>'
//   b.foe(kind, x, z, { id, y, group, hp, brain(f, w, dt), ry, leash })   a bad guy from FOES (models_foes_*.js)
//   b.npc(id, model, { at, ry, name, lines: [...], act, s, variant, prompt, r })   somebody to talk to. lines: see sc.say. → events 'talk:<id>' (before) and 'talked:<id>' (after its lines)
//   b.sign(text, { at, ry })                    a signpost you can read
//   b.use(id, { at, r, prompt, once })          a spot where the GO button does something → 'use:<id>'
//   b.trigger(id, { at: [x, z], r } | { box: [x0, z0, x1, z1] }, { once: true, y0, y1 })    → 'enter:<id>'
//   b.target(id, { at, r, needs: 'fire' | ['fire', 'bolt'] | 'any', once: true })    something a POWER must hit → 'hit:<id>'
//        (powers: fire water bolt plant animal wind ice light earth | heart bubbles magnet sound patch | charm music magma amber | pixel gadget star gravity laser | blaster missile firebird stomp)
//   b.checkpoint(x, z)                          where the team comes back after losing a life
//   b.bounce(x, z, { y, power })                a spring pad
//   b.hazard({ box: [x0, z0, x1, z1], y0, y1, kind })    lava, spikes: touching it costs a heart and puts you back
//   b.spawn = [x, y, z]; b.spawnYaw = 0; b.bounds = [x0, z0, x1, z1] (invisible walls); b.killY = -300 (falling below costs a heart)
//   b.name(obj, 'gate')                         give a thing a name for sc.show / sc.move / sc.remove
//   b.prop(name | obj, { at, ry, s, solid })    STILL scenery: a frozen copy of a model, or something made with the kit. Cheap: all props are
//        joined into a few meshes when the stage is built. Use it (or b.batch) for every tree, rock, house, fence... solid: [w, h, d], a number
//        (a round trunk of that radius) or true (the model's own size).
//   b.batch(x, z)                               the group that still scenery near (x, z) is joined into: add kit parts to it at their place in the world
//   b.far(obj, { at })                          something in the sky that never comes nearer (a planet, a moon): at = where around the camera, 4000..20000 away
//   b.lamp(color, strength, reach, [x, y, z])   a light (only the few nearest the middle of the screen really shine)
//   b.tick((t, dt) => {...})                    something to animate every frame (scenery). It runs on every player's device: only for looks, or for
//        dangers each device checks for its own players:  for (const p of b.players) if (!p.gunner && tooClose(p)) b.hurt(p, fromX, fromZ);
//   b.foe(kind, x, z, { def: { ...FOES fields to change }, s: size, brain })   brain(f, w, dt, still) → the act to show: your own boss. It runs on the host only.
//        f: { x, y, z, vx, vz, ry, hp, maxHp, t, cool, stun, state (what its model's update gets), parts (the model's parts), data: {} (yours), shield (true: nothing hurts it
//        but a team wave), asleep, harmless, pinned (true: you move it yourself), flying, core: { part: an Object3D of its model, r } (shots must hit THAT, not its body) }
//        helpers: w.nearestPlayer(x, z) → { p, d }, w.foeShoot(f, p, { model, speed, r, color, life, h, dmg }), w.hurtPlayersNear(x, y, z, r, dmg), w.ring(x, y, z, r, color),
//        w.cmd('foeShot', [x, y, z, vx, vy, vz, model | null, r, color, life, size, dmg]), w.killFoe(f), w.hitFoe(f, dmg), gfx.burst / gfx.flash / gfx.shake (import { gfx } from '../gfx.js')
//   def.av = { speed, jump, grav, camDist, ... }   change how the body moves in this stage (under water: less grav)
//   def.cmds = { name(w, ...args) {...} } + sc.custom('name', ...args)     your own thing that must happen on every device (the story runs on the host only)
//   def.onRespawn(w)                            called after the team lost a life and was put back at the checkpoint
//   b.ground(x, z)                              how high the ground (terrain and blocks) is there: use it to stand things on hills
//
// ---- script(sc): the story. An async function; use await. ----
//   await sc.say([['inferno', 'Words.'], ['reporter', 'More words.', 'NEWS REPORTER'], [null, 'A line with no face.']])   who: a hero id, a model name, or null
//   await sc.wait(seconds)     await sc.until(() => condition)      await sc.event('enter:gate')      sc.on('talk:queen', async () => {...})
//   events: 'enter:<trigger>', 'talk:<npc>', 'talked:<npc>', 'use:<id>', 'hit:<target>', 'item:<id>', 'dead:<foe id>', 'clear:<group>' (every foe of a group beaten), 'wave' (a team wave was fired)
//   sc.guide(text, target)     what to do next + an arrow: target is [x, y, z], or the id/name of an npc, trigger, use, item or named thing, or null
//   sc.toast(text)  sc.banner(title, sub)  sc.sfx(name)  sc.music(name)  sc.look(look, secs)  sc.shake(amount, secs)  sc.flash([x, y, z], color, strength, reach, secs)
//   sc.burst([x, y, z], { n, color | colors, speed, life, size, grav, up })     sparks
//   sc.show(name, on)  sc.remove(name)  sc.solid(id, on)  sc.move(name, [x, y, z], secs, { ry })     named things and blocks (a moved block carries what stands on it)
//   sc.act(npcId | model handle name, act)  sc.npcTo(id, [x, z], secs)  sc.npcTurn(id, ry)  sc.lines(npcId, [...])    people
//   sc.foe(kind, x, z, { id, group, ... })  sc.foes(group) → how many are left  sc.boss(foeId | null, 'NAME')  (shows the boss's health bar)
//   await sc.cam({ pos: [x, y, z], look: [x, y, z], secs, hold })   a film shot (the players stand still meanwhile);  sc.camBack()
//   sc.freeze(on)              the players cannot move (during talking they already cannot)
//   sc.tele(x, y, z, yaw)      put the whole team somewhere
//   sc.team(['inferno', ...])  who is on the team now;  sc.league('nice')  another league joins: its heroes can be chosen in the hero menu
//   sc.set(name, value) / sc.get(name)   remembered for the rest of the game (saved)
//   sc.launch(colors?)         the team blasts off into the sky on jets (the end of a universe): follow it with await sc.wait(2.5) and sc.done()
//   sc.done(nextStageId?)      the stage is won: fanfare, then the next stage
//   sc.w                       the world itself, for anything else (sc.w.players, sc.w.foes, sc.w.hurtNear(x, y, z, r, dmg), sc.w.spawnShot(...), ...)
// ============================================================================================
import * as THREE from 'three';
import { k, clamp, ease, rng } from '../sky3d/kit.js';
import { MODELS, FOES } from './models.js';
import { HEROES, TEAMS } from './heroes.js';
import { POWERS, STATIONS, AVATARS } from './powers.js';
import { gfx } from './gfx.js';
import { ui } from './ui.js';
import { input } from './input.js';
import { Chip } from '../audio/chip.js';

const V = new THREE.Vector3(), V2 = new THREE.Vector3(), CELL = 200, TAU = Math.PI * 2;
const HOLD_MENU = 0.42, FLY_TIME = 3, RUN = 1.6, RUN_ROBOT = 1.4, WAVE_TIME = 1.3, WAVE_COOL = 5;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const sfx = (n) => { try { Chip.sfx(n); } catch (e) { /* a sound that does not exist yet */ } };
const arr3 = (p, y = 0) => (p.length === 2 ? [p[0], y, p[1]] : p);

/** A stand-in for a model that has not been made yet: a coloured pill with eyes. */
function standIn(w, h, color = '#c05cff') {
  const r = Math.min(w, h) / 2.4, root = k.grp({}, k.cap(r, Math.max(1, h - r * 2), color, { at: [0, h / 2, 0] }), k.ball(r * 0.22, '#ffffff', { at: [-r * 0.4, h * 0.68, r * 0.86] }), k.ball(r * 0.22, '#ffffff', { at: [r * 0.4, h * 0.68, r * 0.86] }));
  return { root, update(s) { root.scale.y = 1 + Math.sin((s.t || 0) * 6) * 0.03; } };
}
export function makeModel(name, a = {}) {
  const def = MODELS[name];
  if (!def) return standIn(a.w || 24, a.h || 30, a.color);
  try {
    const m = def.make(k, { key: name, w: def.size ? def.size[0] : 24, h: def.size ? def.size[1] : 30, frame: 0, tint: null, obj: null, scene: null, ...a });
    return m;
  } catch (e) { console.error('model failed: ' + name, e); return standIn(a.w || 24, a.h || 30); }
}

export class World {
  constructor(app, def) {
    this.missed = new Set();
    this.app = app; this.def = def; this.G = app.G; this.net = app.net;
    this.host = !this.net.active || this.net.isHost;
    this.t = 0; this.root = null; this.av = { ...AVATARS[def.avatar || 'hero'], ...(def.av || {}) }; this.robot = (def.avatar || 'hero') === 'robot';
    this.k = k; this.THREE = THREE; this.MODELS = MODELS;
    this.rnd = rng(1 + [...def.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
    this.h = null; this.waterY = null; this.waterDeadly = false;
    this.solids = []; this.dyn = []; this.grid = new Map(); this.stamp = 0;
    this.models = []; this.ticks = []; this.named = new Map(); this.ids = new Map();
    this.gems = []; this.items = []; this.foes = []; this.npcs = []; this.uses = []; this.triggers = []; this.targets = []; this.checks = []; this.bounces = []; this.hazards = []; this.plats = []; this.flowers = [];
    this.shots = []; this.players = []; this.remotes = new Map(); this.handlers = new Map(); this.waiters = [];
    this.spawn = [0, 0, 0]; this.spawnYaw = 0; this.bounds = null; this.killY = -400;
    this.cam = { yaw: Math.PI, pitch: 0.34, dist: this.av.camDist, pos: new THREE.Vector3(), tgt: new THREE.Vector3(), film: null, auto: 0 };
    this.frozen = 0; this.guideT = null; this.bossId = null; this.wave = null; this.waveC = 0; this.waveCool = 0; this.over = false; this.fid = 0; this.sayId = 0; this.ended = false;
    this.hudKey = ''; this.picking = false; this.log = []; this.batches = new Map(); this.launching = null;
  }

  // =========================================================== building
  async build() {
    const def = this.def;
    this.root = gfx.open(def.look || {});
    input.setMode(this.robot ? 'robot' : 'walk'); input.mouseIsPower = true;
    def.build(this);
    for (const g of this.batches.values()) { g.updateMatrixWorld(true); const lamps = []; g.traverse((o) => { if (o.userData.lamp) lamps.push(o); }); for (const l of lamps) { l.getWorldPosition(V); this.root.add(l); l.position.copy(V); } k.bake(g); }
    // every still thing is in: index the blocks
    for (const s of this.solids) if (!s.dyn) this.index(s);
    gfx.adoptLamps(this.root);
    this.makePlayers();
    this.placeTeam(this.spawn[0], this.spawn[1], this.spawn[2], this.spawnYaw);
    this.check = { x: this.spawn[0], y: this.spawn[1], z: this.spawn[2], yaw: this.spawnYaw };
    this.cam.yaw = this.spawnYaw; if (this.firstPerson) this.cam.pitch = 0.04; this.snapCam();
    try { if (def.music) Chip.play(def.music); } catch (e) { /* no such tune yet */ }
    ui.play(true); ui.guide(null); ui.prompt(null); this.paintHud(true);
    if (def.name && !def.quiet) ui.banner(def.name, def.sub || '', 3);
    if (this.host && def.script) {
      const sc = this.sc = makeScript(this);
      this.story = Promise.resolve().then(() => def.script(sc)).catch((e) => { if (e !== STOP) console.error('story failed in ' + def.id, e); });
    }
    return this;
  }
  dispose() {
    this.ended = true; this.waiters.forEach((w) => w.rej(STOP)); this.waiters = [];
    ui.guide(null); ui.prompt(null); ui.marker(0, 0, false); ui.cross(0, 0, false); if (input.setGo) input.setGo(null);
    gfx.clear();
  }

  // ---- the ground and things in the way
  terrain(o) {
    const [w, d] = o.size || [3000, 3000], [cx, cz] = o.center || [0, 0], seg = o.seg || 120, hf = o.h || (() => 0);
    this.h = hf; this.terr = { x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2 };
    const g = new THREE.PlaneGeometry(w, d, seg, Math.round(seg * d / w)); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, z = p.getZ(i) + cz, y = hf(x, z); p.setXYZ(i, x, y, z); }
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { c.set(o.color ? o.color(p.getX(i), p.getZ(i), p.getY(i), 1 - n.getY(i)) : '#5fbf5a'); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? 0.92, metalness: o.metal ?? 0, flatShading: !!o.flat }));
    m.receiveShadow = true; m.castShadow = !!o.cast; this.root.add(m); this.terrMesh = m;
    return m;
  }
  water(y, o = {}) {
    this.waterY = y; this.waterDeadly = !!o.deadly;
    const t = this.terr || { x0: -4000, x1: 4000, z0: -4000, z1: 4000 }, pad = o.pad ?? 3000;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(t.x1 - t.x0 + pad * 2, t.z1 - t.z0 + pad * 2, 1, 1), new THREE.MeshStandardMaterial({ color: o.color || '#2f8fe0', roughness: o.rough ?? 0.12, metalness: 0.1, transparent: true, opacity: o.opacity ?? 0.78, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set((t.x0 + t.x1) / 2, y, (t.z0 + t.z1) / 2); m.receiveShadow = true; this.root.add(m);
    this.ticks.push((tt) => { m.position.y = y + Math.sin(tt * 1.3) * (o.swell ?? 0.6); });
    return m;
  }
  add(obj, o = {}) { k.place(obj, o); this.root.add(obj); if (o.name) this.name(obj, o.name); return obj; }
  /** A group for still scenery near (x, z): everything put in it (at its place in the world) is joined into a few meshes when the stage is built. */
  batch(x = 0, z = 0) { const key = Math.floor(x / 1200) + ',' + Math.floor(z / 1200); let g = this.batches.get(key); if (!g) { g = new THREE.Group(); this.batches.set(key, g); this.root.add(g); } return g; }
  /** A still copy of a model (or of anything made with the kit) as scenery: cheap, joined with its neighbours. o.solid as in model(). */
  prop(what, o = {}) {
    const at = o.at || [0, 0, 0], def = typeof what === 'string' ? MODELS[what] : null;
    let obj;
    if (typeof what === 'string') { const m = makeModel(what, { frame: o.frame || 0, variant: o.variant || 0, tint: o.tint ?? null }); if (m.update) { try { m.update({ act: o.act || 'idle', t: o.t || 0, vx: 0, vy: 0, onFloor: true, frame: o.frame || 0, ...(o.state || {}) }, 0.016); } catch (e) { /* a model that needs more */ } } obj = m.root; } else obj = what;
    const g = new THREE.Group(); g.add(obj); g.position.set(at[0], at[1], at[2] || 0); g.rotation.y = o.ry || 0; if (o.s) { if (typeof o.s === 'number') g.scale.setScalar(o.s); else g.scale.set(o.s[0], o.s[1], o.s[2]); }
    this.batch(at[0], at[2] || 0).add(g);
    if (o.solid) { const sz = o.solid === true ? (def && def.size) || [24, 30, 24] : o.solid, sc = typeof o.s === 'number' ? o.s : 1; if (typeof sz === 'number') this.solid(null, { at, size: [1, 60 * sc, 1], r: sz, id: o.id }); else this.solid(null, { at, size: [sz[0] * sc, sz[1] * sc, sz[2] * sc], yaw: o.ry || 0, id: o.id }); }
    return g;
  }
  /** Something very far away that never comes nearer (a planet in the sky): placed around the camera, 4000 to 20000 away. */
  far(obj, o = {}) { k.place(obj, o); gfx.backdrop.add(obj); return obj; }
  name(obj, n) { this.named.set(n, obj); return obj; }
  solid(obj, o = {}) {
    const at = o.at || [0, 0, 0], size = o.size || [20, 20, 20], yaw = o.yaw || 0;
    const s = { id: o.id || null, x: at[0], z: at[2], y0: at[1], y1: at[1] + size[1], hw: size[0] / 2, hd: size[2] / 2, r: o.r || 0, cos: Math.cos(yaw), sin: -Math.sin(yaw), on: true, dyn: !!o.dyn, dx: 0, dy: 0, dz: 0, obj: obj || null, soft: !!o.soft };
    s.rad = s.r || Math.hypot(s.hw, s.hd);
    if (obj) { obj.position.set(at[0], at[1], at[2]); obj.rotation.y = yaw; this.root.add(obj); if (o.name) this.name(obj, o.name); }
    this.solids.push(s); if (s.dyn) this.dyn.push(s); else if (this.players.length) this.index(s);
    if (s.id) this.ids.set(s.id, s);
    return s;
  }
  box(w, h, d, color, o = {}) {
    const m = k.box(w, h, d, color, { ...o, at: [0, h / 2, 0], rot: undefined, s: undefined, name: undefined }), g = k.grp({}, m);
    const s = this.solid(g, { ...o, r: o.pillar || 0, size: [w, h, d] }); // o.r only rounds the edges of the picture
    if (o.id && !o.name) this.name(g, o.id);
    return s;
  }
  index(s) {
    const R = s.rad, x0 = Math.floor((s.x - R) / CELL), x1 = Math.floor((s.x + R) / CELL), z0 = Math.floor((s.z - R) / CELL), z1 = Math.floor((s.z + R) / CELL);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const key = x + ',' + z; let l = this.grid.get(key); if (!l) this.grid.set(key, l = []); l.push(s); }
  }
  near(x, z, R, out = []) {
    out.length = 0; const st = ++this.stamp;
    const x0 = Math.floor((x - R) / CELL), x1 = Math.floor((x + R) / CELL), z0 = Math.floor((z - R) / CELL), z1 = Math.floor((z + R) / CELL);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const l = this.grid.get(cx + ',' + cz); if (l) for (const s of l) if (s.st !== st && s.on) { s.st = st; out.push(s); } }
    for (const s of this.dyn) if (s.on) out.push(s);
    return out;
  }
  hAt(x, z) { return this.h ? this.h(x, z) : -1e6; }
  /** Is the point over this block (seen from above)? pad makes the block a little bigger. */
  covers(s, x, z, pad = 0) {
    const dx = x - s.x, dz = z - s.z;
    if (s.r) return dx * dx + dz * dz <= (s.r + pad) * (s.r + pad);
    const lx = dx * s.cos + dz * s.sin, lz = -dx * s.sin + dz * s.cos;
    return Math.abs(lx) <= s.hw + pad && Math.abs(lz) <= s.hd + pad;
  }
  /** The highest thing to stand on at (x, z) that is not above maxY. */
  support(x, z, maxY, pad = 3) {
    let y = this.hAt(x, z), src = null;
    for (const s of this.near(x, z, pad + 1, this._n1 || (this._n1 = []))) if (s.y1 <= maxY && s.y1 > y && this.covers(s, x, z, pad)) { y = s.y1; src = s; }
    return { y, s: src };
  }
  ground(x, z) { let y = this.hAt(x, z); for (const s of this.solids) if (s.on && s.y1 > y && this.covers(s, x, z, 0)) y = s.y1; return y; }
  /** Push a circle out of a block: returns true if it touched. */
  push(c, s, r) {
    const dx = c.x - s.x, dz = c.z - s.z;
    if (s.r) { const d = Math.hypot(dx, dz), m = s.r + r; if (d >= m) return false; const q = d > 0.001 ? (m - d) / d : 0; if (!q) { c.x += m; return true; } c.x += dx * q; c.z += dz * q; return true; }
    const lx = dx * s.cos + dz * s.sin, lz = -dx * s.sin + dz * s.cos, qx = clamp(lx, -s.hw, s.hw), qz = clamp(lz, -s.hd, s.hd);
    let ox = lx - qx, oz = lz - qz; const d2 = ox * ox + oz * oz;
    if (d2 >= r * r) return false;
    let px, pz;
    if (d2 < 1e-6) { // the middle is inside: out through the nearest side
      const ax = s.hw - Math.abs(lx), az = s.hd - Math.abs(lz);
      if (ax < az) { px = (lx < 0 ? -1 : 1) * (ax + r); pz = 0; } else { px = 0; pz = (lz < 0 ? -1 : 1) * (az + r); }
    } else { const d = Math.sqrt(d2), q = (r - d) / d; px = ox * q; pz = oz * q; }
    c.x += px * s.cos - pz * s.sin; c.z += px * s.sin + pz * s.cos;
    return true;
  }
  /** Move a body (a player or a bad guy) one step: walls, the ground, falling, landing. c: { x, y, z, vx, vy, vz, r, h, step, onFloor }. */
  moveBody(c, dt, grav) {
    if (c.floorS && c.floorS.dyn) { c.x += c.floorS.dx; c.y += c.floorS.dy; c.z += c.floorS.dz; }
    const ox = c.x, oz = c.z, oy = c.y;
    c.x += c.vx * dt; c.z += c.vz * dt;
    const list = this.near(c.x, c.z, c.r + 2, this._n2 || (this._n2 = []));
    c.wall = false;
    for (let pass = 0; pass < 2; pass++) for (const s of list) if (!s.soft && s.y1 > c.y + c.step && s.y0 < c.y + c.h) { if (this.push(c, s, c.r)) c.wall = true; }
    if (this.h) { // ground too steep to step onto is a wall
      const lim = c.y + c.step + 0.5;
      if (this.h(c.x, c.z) > lim) { c.wall = true; if (this.h(c.x, oz) <= lim) c.z = oz; else if (this.h(ox, c.z) <= lim) c.x = ox; else { c.x = ox; c.z = oz; } }
    }
    const B = this.bounds; if (B) { c.x = clamp(c.x, B[0] + c.r, B[2] - c.r); c.z = clamp(c.z, B[1] + c.r, B[3] - c.r); }
    c.vy -= grav * dt; if (c.vy < -900) c.vy = -900;
    c.y += c.vy * dt;
    // bumping the head
    if (c.vy > 0) for (const s of list) if (!s.soft && s.y0 >= oy + c.h - 1 && c.y + c.h > s.y0 && this.covers(s, c.x, c.z, c.r * 0.6)) { c.y = s.y0 - c.h; c.vy = 0; }
    const sup = this.support(c.x, c.z, Math.max(oy, c.y) + (c.onFloor ? c.step : 2), Math.min(4, c.r * 0.5));
    const was = c.onFloor;
    if (c.y <= sup.y && c.vy <= 0) { c.y = sup.y; c.vy = 0; c.onFloor = true; c.floorS = sup.s; }
    else if (was && c.vy <= 0 && c.y - sup.y <= c.step + 1) { c.y = sup.y; c.vy = 0; c.floorS = sup.s; } // walking down a slope or a step
    else { c.onFloor = false; c.floorS = null; }
    return c.onFloor && !was;
  }

  // ---- things in the place
  model(name, o = {}) {
    const m = makeModel(name, { frame: o.frame || 0, variant: o.variant || 0, tint: o.tint ?? null }), def = MODELS[name] || {};
    const holder = new THREE.Group(); holder.add(m.root);
    const at = o.at || [0, 0, 0]; holder.position.set(at[0], at[1], at[2] || 0); holder.rotation.y = o.ry || 0;
    if (o.s) holder.scale.setScalar(o.s);
    const e = { root: holder, m, state: { act: o.act || 'idle', t: 0, vx: 0, vy: 0, onFloor: true, frame: o.frame || 0, ...(o.state || {}) }, parts: m.parts, key: name };
    this.root.add(holder); if (m.update) this.models.push(e);
    if (o.name || o.id) this.name(holder, o.name || o.id);
    if (o.name || o.id) this.ids.set('model:' + (o.name || o.id), e);
    if (o.solid) { const sz = o.solid === true ? def.size || [24, 30, 24] : o.solid, sc = o.s || 1; this.solid(null, { at, size: Array.isArray(sz) ? [sz[0] * sc, sz[1] * sc, sz[2] * sc] : [20, 20, 20], yaw: o.ry || 0, id: o.id, r: sz.r }); }
    return e;
  }
  platform(o) {
    const size = o.size || [60, 8, 60], obj = o.obj || k.grp({}, k.box(size[0], size[1], size[2], o.color || '#c9d2e6', { r: Math.min(3, size[1] / 2), at: [0, size[1] / 2, 0] }));
    const s = this.solid(obj, { at: o.at, size, dyn: true, id: o.id });
    const p = { s, a: o.at.slice(), b: (o.to || o.at).slice(), secs: o.secs || 4, wait: o.wait ?? 1, ph: o.phase || 0, moving: o.moving !== false };
    this.plats.push(p); return p;
  }
  gem(x, y, z) {
    if (z === undefined) { z = y; y = this.ground(x, z) + (this.robot ? 46 : 14); }
    const m = makeModel('gem'), g = new THREE.Group(); g.add(m.root); g.position.set(x, y - 6, z); if (this.robot) g.scale.setScalar(2.6);
    this.root.add(g); const e = { x, y, z, g, m, got: false, i: this.gems.length, seed: this.gems.length * 0.37 }; this.gems.push(e); return e;
  }
  gemLine(a, b, n) { for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1); if (a.length === 2) this.gem(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); else this.gem(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); } }
  gemRing(x, y, z, r, n) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; this.gem(x + Math.cos(a) * r, y, z + Math.sin(a) * r); } }
  heart(x, y, z) { const e = this.item('heart#' + this.items.length, 'heart', { at: [x, y, z], heart: true }); return e; }
  item(id, what, o = {}) {
    const at = o.at || [0, 0, 0], g = new THREE.Group();
    let m = null;
    if (typeof what === 'string') { m = makeModel(what); g.add(m.root); } else if (what) g.add(what);
    g.position.set(at[0], at[1], at[2]); g.scale.setScalar(o.s || (this.robot ? 2.6 : 1)); this.root.add(g);
    const e = { id, x: at[0], y: at[1], z: at[2], g, m, got: false, heart: !!o.heart, r: o.r || (this.robot ? 60 : 20), spin: o.spin !== false };
    this.items.push(e); this.ids.set(id, e); return e;
  }
  foe(kind, x, z, o = {}) {
    const d = { ...(FOES[kind] || { model: kind, r: 10, h: 20, hp: 2, speed: 50, move: 'walk', attack: 'touch', sight: 240, stomp: true, gems: 1 }), ...(o.def || {}) };
    const y = o.y ?? this.ground(x, z) + (d.move === 'fly' ? d.flyH || 40 : 0), id = o.id || 'f' + (this.fid++);
    const f = { id, kind, d, x, y, z, vx: 0, vy: 0, vz: 0, ry: o.ry ?? this.rnd() * TAU, r: d.r * (o.s || 1), h: d.h * (o.s || 1), step: Math.max(6, d.h * 0.25), onFloor: false, hp: o.hp ?? d.hp, maxHp: o.hp ?? d.hp, act: 'idle', t: this.rnd() * 9, cool: 1 + this.rnd() * 2, stun: 0, wind: 0, dash: 0,
      core: null, home: { x, z }, leash: o.leash ?? (d.sight || 240) * 1.6, group: o.group || null, brain: o.brain || null, dead: false, hitN: 0, tint: null, s: o.s || 1, boss: !!d.boss, wander: this.rnd() * TAU, data: o.data || {}, asleep: !!o.asleep };
    const m = makeModel(d.model, { w: d.r * 2, h: d.h }), g = new THREE.Group(); g.add(m.root); g.scale.setScalar(f.s); g.position.set(x, y, z); this.root.add(g);
    f.m = m; f.g = g; f.state = { act: 'idle', t: 0, vx: 0, vy: 0, onFloor: true, hit: 0, tint: null, hp: f.hp }; f.parts = m.parts;
    gfx.adoptLamps(g);
    this.foes.push(f); this.ids.set(id, f); return f;
  }
  npc(id, model, o = {}) {
    const e = this.model(model, { at: o.at, ry: o.ry, s: o.s, variant: o.variant, act: o.act, frame: o.frame, state: o.state });
    const at = o.at || [0, 0, 0], n = { id, e, x: at[0], y: at[1], z: at[2], name: o.name || null, lines: o.lines || null, r: o.r || (this.robot ? 150 : 46), prompt: o.prompt || 'TALK', who: o.who || model, walk: null, solidR: o.solid === false ? 0 : (o.s || 1) * 9 };
    if (n.solidR) n.s = this.solid(null, { at, size: [1, 30 * (o.s || 1), 1], r: n.solidR, dyn: true });
    this.npcs.push(n); this.ids.set(id, n); this.name(e.root, id); return n;
  }
  sign(text, o = {}) {
    const at = o.at || [0, 0, 0], e = this.model('signpost', { at, ry: o.ry, s: this.robot ? 3 : 1 });
    const u = this.use('sign#' + this.uses.length, { at, r: this.robot ? 120 : 38, prompt: 'READ' }); u.sign = text; return e;
  }
  use(id, o = {}) { const at = o.at || [0, 0, 0], u = { id, x: at[0], y: at[1], z: at[2], r: o.r || (this.robot ? 140 : 40), prompt: o.prompt || 'USE', once: !!o.once, on: o.on !== false, used: false }; this.uses.push(u); this.ids.set(id, u); return u; }
  trigger(id, shape, o = {}) { const t = { id, ...shape, once: o.once !== false, y0: o.y0 ?? -1e9, y1: o.y1 ?? 1e9, inside: false, done: false, on: true }; if (t.at) { t.x = t.at[0]; t.z = t.at[t.at.length - 1]; } this.triggers.push(t); this.ids.set(id, t); return t; }
  target(id, o = {}) { const at = o.at || [0, 0, 0], t = { id, x: at[0], y: at[1], z: at[2], r: o.r || (this.robot ? 70 : 22), needs: o.needs || 'any', once: o.once !== false, done: false, on: true }; this.targets.push(t); this.ids.set(id, t); return t; }
  checkpoint(x, z, o = {}) {
    const y = o.y ?? this.ground(x, z), e = this.model('flag', { at: [x, y, z], s: this.robot ? 3 : 1, ry: o.ry || 0 });
    const c = { x, y, z, r: this.robot ? 170 : 56, e, on: false, yaw: o.yaw ?? null }; this.checks.push(c); return c;
  }
  bounce(x, z, o = {}) {
    const y = o.y ?? this.ground(x, z), s = this.robot ? 3 : 1, top = k.cyl(13 * s, 13 * s, 3 * s, '#ff5a7a', { at: [0, 7 * s, 0], rough: 0.4 });
    const g = k.grp({ at: [x, y, z] }, k.cyl(10 * s, 12 * s, 4 * s, '#3a4466', { at: [0, 2 * s, 0] }), k.cyl(4 * s, 4 * s, 4 * s, '#d8dde6', { at: [0, 5 * s, 0], metal: 0.6, rough: 0.3 }), top);
    this.root.add(g); const b = { x, y, z, r: 15 * s, power: o.power || (this.robot ? 760 : 430), top, t: 0, s }; this.bounces.push(b); return b;
  }
  hazard(o) { this.hazards.push({ box: o.box, y0: o.y0 ?? -1e9, y1: o.y1 ?? 1e9, kind: o.kind || 'lava', on: true, id: o.id }); if (o.id) this.ids.set(o.id, this.hazards[this.hazards.length - 1]); }
  lamp(color, strength, reach, at) { const l = k.lamp(color, strength, reach, { at }); this.root.add(l); return l; }
  tick(fn) { this.ticks.push(fn); }

  // =========================================================== the players
  teamOf(p) { return this.robot ? Object.keys(STATIONS) : (TEAMS[p.team] || TEAMS.justice).members.filter((id) => this.G.heroes.includes(id)); }
  heroDef(id) { return this.robot ? STATIONS[id] : HEROES[id]; }
  makePlayers() {
    const n = input.players, G = this.G;
    for (let i = 0; i < n; i++) {
      const save = G.seat[i] || (G.seat[i] = { team: 'justice', hero: i ? 'water' : 'inferno' });
      const p = { i, pad: input.pads[i], x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ry: 0, r: this.av.r, h: this.av.h, step: this.av.step, onFloor: false, floorS: null, coyote: 0, buffer: 0, cast: 0, hurtT: 0, invuln: 0, cool: 0, cools: {},
        team: this.robot ? 'titan' : save.team, heroId: null, form: -1, fly: 0, flyReady: true, charging: false, btn: { on: false, t: 0, used: false, jpAt: -9, pwAt: -9 }, airJumps: 0, holder: new THREE.Group(), models: new Map(), model: null,
        state: { act: 'idle', t: 0, vx: 0, vy: 0, onFloor: true, form: 1, hit: 0, missile: 0, bird: 0, fire: 0 }, safe: { x: 0, y: 0, z: 0 }, safeT: 0, trail: [], followers: [], cheer: 0, stepT: 0, speedK: 1, jumpK: 1 };
      this.root.add(p.holder);
      if (this.robot && (i > 0 || !this.host)) { p.gunner = true; p.holder.visible = false; }
      this.players.push(p);
      const team = this.teamOf(p);
      if (this.net.active && !this.robot) { // online everybody starts as somebody else: the first player Inferno, the second Water Girl, and so on
        const g = this.placeInLine(i); if (save.game !== this.net.code) { save.game = this.net.code; if (g > 0) save.hero = team[g % team.length]; }
      }
      this.setHero(p, this.robot ? (i === 0 ? 'arms' : team[i % team.length]) : team.includes(save.hero) ? save.hero : team[i % team.length], true);
    }
    if (n === 2 && !this.robot && this.players[0].heroId === this.players[1].heroId) { const t = this.teamOf(this.players[1]); this.setHero(this.players[1], t.find((id) => id !== this.players[0].heroId) || t[0], true); }
  }
  get body() { return this.players[0]; }
  /** Which player of the whole online game my player i is: 0 for the host's first one. */
  placeInLine(i) { let g = i; if (this.net.active) for (const e of this.net.roster) if (e.seat < this.net.me) g += e.players || 1; return g; }
  /** Is somebody on another device this hero already? */
  taken(id) { if (this.robot) return false; for (const r of this.remotes.values()) if (!r.gunner && r.heroId === id) return true; return false; }
  /** Two devices ended up with the same hero: the one further down the line becomes somebody else. */
  settleHeroes(r) {
    if (this.robot || !r.heroId || r.gunner) return;
    for (const p of this.players) if (p.heroId === r.heroId && r.seat < this.net.me) {
      const free = [...this.teamOf(p), ...this.pickable(p)].find((id) => !this.taken(id) && !this.players.some((q) => q.heroId === id)); if (!free) return;
      if (HEROES[free].team !== p.team) p.team = HEROES[free].team;
      const old = this.heroDef(p.heroId).name; this.setHero(p, free); ui.toast(old + ' IS TAKEN. YOU ARE ' + this.heroDef(free).name + '!', 3);
    }
  }
  get firstPerson() { return !this.robot && this.players.length === 1 && this.app.prefs.view === 'first'; }
  /** Make `id` the hero this player is. */
  setHero(p, id, quiet) {
    if (p.heroId === id && p.model) return;
    p.heroId = id; p.form = -1; p.def = this.heroDef(id);
    if (!this.robot) { const s = this.G.seat[p.i]; if (s) { s.hero = id; s.team = p.team; } }
    this.showModel(p, this.robot ? this.av.model : 'hero_' + id);
    if (!this.robot) this.makeFollowers(p);
    if (!quiet) { sfx('u_swap'); gfx.burst({ x: p.x, y: p.y + p.h * 0.5, z: p.z }, { n: 16, colors: [p.def.main, p.def.light, '#ffffff'], speed: 70 * this.av.shotScale, life: 0.5, size: 4 * this.av.shotScale }); this.net.active && this.sendMe(p, true); }
    this.hudKey = '';
  }
  showModel(p, key) {
    if (this.robot && p.gunner) return;
    let m = p.models.get(key);
    if (!m) { m = makeModel(key, this.def.variant ? { variant: this.def.variant } : {}); p.models.set(key, m); p.holder.add(m.root); gfx.adoptLamps(m.root); }
    for (const [kk, q] of p.models) q.root.visible = kk === key;
    p.model = m; p.modelKey = key;
  }
  makeFollowers(p) {
    const online = this.net.active ? this.net.playerCount : input.players, cap = online >= 5 ? 1 : online >= 3 ? 2 : online === 2 ? 4 : 8;
    const want = this.app.solo ? [] : this.teamOf(p).filter((id) => id !== p.heroId && !this.taken(id) && !this.players.some((q) => q !== p && q.heroId === id)).slice(0, cap);
    const old = new Map(p.followers.map((f) => [f.id, f]));
    p.followers = want.map((id, j) => {
      let f = old.get(id);
      if (f) old.delete(id);
      else { const m = makeModel('hero_' + id), g = new THREE.Group(); g.add(m.root); this.root.add(g); f = { id, m, g, x: p.x, y: p.y, z: p.z, ry: p.ry, vy: 0, state: { act: 'idle', t: j * 1.7, vx: 0, vy: 0, onFloor: true } }; g.position.set(p.x, p.y, p.z); }
      return f;
    });
    for (const f of old.values()) this.root.remove(f.g);
  }
  /** The TEAM button: all the friends warp into the hero you are, or jump out again. */
  warpTeam() {
    if (this.robot) return;
    const on = !this.app.solo; this.app.setSolo(on);
    for (const p of this.players) {
      if (on) for (const f of p.followers) { const d = this.heroDef(f.id); gfx.burst({ x: f.x, y: f.y + 14, z: f.z }, { n: 12, colors: [d.main, d.light, '#ffffff'], speed: 150, life: 0.45, size: 5, dir: [p.x - f.x, 20, p.z - f.z], spread: 0.25 }); }
      this.makeFollowers(p);
      if (!on) for (const f of p.followers) { const d = this.heroDef(f.id); gfx.burst({ x: p.x, y: p.y + 14, z: p.z }, { n: 5, colors: [d.main, d.light], speed: 130, life: 0.5, size: 5 }); }
      gfx.flash(p.x, p.y + p.h * 0.6, p.z, p.def.light || '#ffffff', 2, 160, 0.35);
    }
    sfx(on ? 'u_join' : 'u_swap'); this.hudKey = '';
    ui.toast(on ? 'THE TEAM WARPED INTO ' + this.players[0].def.name + '!' : 'THE TEAM IS BACK!', 1.8);
  }
  placeTeam(x, y, z, yaw = 0) {
    this.players.forEach((p, i) => {
      const a = yaw + Math.PI / 2; let off = (i - (this.players.length - 1) / 2) * (this.robot ? 0 : 30), back = 0;
      if (this.net.active && !this.robot) { const g = this.placeInLine(i), all = this.net.playerCount, row = Math.floor(g / 3), inRow = Math.min(3, all - row * 3); off = (g % 3 - (inRow - 1) / 2) * 30; back = row * 30; } // online: next to each other, not inside each other
      p.x = x + Math.sin(a) * off - Math.sin(yaw) * back; p.z = z + Math.cos(a) * off - Math.cos(yaw) * back;
      if ((off || back) && Math.abs(this.support(p.x, p.z, y + 60).y - y) > 40) { p.x = x; p.z = z; }
      p.y = Math.max(y, this.support(p.x, p.z, y + 60).y); p.vx = p.vy = p.vz = 0; p.ry = yaw; p.onFloor = false; p.trail = []; p.fly = 0;
      p.safe = { x: p.x, y: p.y, z: p.z };
      p.followers.forEach((f, j) => { const row = Math.floor(j / 2) + 1, side = (j % 2 ? 1 : -1) * (14 + row * 13); f.x = p.x - Math.sin(yaw) * row * 18 + Math.cos(yaw) * side; f.z = p.z - Math.cos(yaw) * row * 18 - Math.sin(yaw) * side; f.y = this.support(f.x, f.z, p.y + 40).y; f.ry = yaw; });
    });
  }

  // =========================================================== every frame
  update(dt) {
    if (this.ended) return;
    this.t += dt;
    const talking = ui.talking || ui.open, still = talking || this.frozen > 0 || !!this.cam.film || this.over;
    for (const pl of this.plats) this.tickPlat(pl, dt);
    for (const p of this.players) this.tickPlayer(p, dt, still);
    if (this.players.length === 2 && !this.robot) this.keepTogether();
    if (this.host) { for (const f of this.foes) if (!f.dead) this.tickFoe(f, dt, still); } else for (const f of this.foes) if (!f.dead) this.puppetFoe(f, dt);
    this.tickShots(dt);
    this.tickWave(dt);
    this.tickThings(dt);
    if (this.host) this.tickEvents();
    this.tickRemotes(dt);
    this.tickCam(dt, still);
    const cp = gfx.camera.position, farM = this.robot ? 4200 : 1500;
    for (const e of this.models) { if (Math.abs(e.root.position.x - cp.x) + Math.abs(e.root.position.z - cp.z) > farM && !e.always) continue; e.state.t = this.t; try { e.m.update(e.state, dt); } catch (err) { if (!e.bad) { e.bad = true; console.error('model update failed: ' + e.key, err); } } }
    for (const fn of this.ticks) fn(this.t, dt);
    if (this.net.active) this.netTick(dt);
    this.paintHud(false);
  }
  tickPlat(pl, dt) {
    const s = pl.s, total = (pl.secs + pl.wait) * 2;
    if (pl.moving) pl.ph = (pl.ph + dt) % total;
    const q = pl.ph < pl.secs ? pl.ph / pl.secs : pl.ph < pl.secs + pl.wait ? 1 : pl.ph < pl.secs * 2 + pl.wait ? 1 - (pl.ph - pl.secs - pl.wait) / pl.secs : 0, e = q * q * (3 - 2 * q);
    const nx = pl.a[0] + (pl.b[0] - pl.a[0]) * e, ny = pl.a[1] + (pl.b[1] - pl.a[1]) * e, nz = pl.a[2] + (pl.b[2] - pl.a[2]) * e, hh = s.y1 - s.y0;
    s.dx = nx - s.x; s.dy = ny - s.y0; s.dz = nz - s.z; s.x = nx; s.z = nz; s.y0 = ny; s.y1 = ny + hh;
    if (s.obj) s.obj.position.set(nx, ny, nz);
  }

  // ---- one player
  tickPlayer(p, dt, still) {
    const pad = p.pad, av = this.av, st = p.state;
    p.invuln = Math.max(0, p.invuln - dt); p.hurtT = Math.max(0, p.hurtT - dt); p.cast = Math.max(0, p.cast - dt); p.cool = Math.max(0, p.cool - dt); p.cheer = Math.max(0, p.cheer - dt);
    for (const n in p.cools) p.cools[n] = Math.max(0, p.cools[n] - dt);
    if (p.gunner) return this.tickGunner(p, dt, still);
    if (this.launching) { // blasting off at the end of a stage
      const L = this.launching, S = this.av.shotScale; p.vy = Math.min(900, p.vy + 500 * dt); p.y += p.vy * dt; p.vx = p.vz = 0; p.onFloor = false;
      st.act = 'fly'; st.vy = -p.vy; st.vx = 0; st.onFloor = false; st.t = this.t;
      if (((p.jetT = (p.jetT || 0) - dt)) <= 0) { p.jetT = 0.03; gfx.burst({ x: p.x, y: p.y, z: p.z }, { n: 4, colors: L.colors || ['#ffe14d', '#ff8a1c', '#ffffff'], speed: 60 * S, dir: [0, -1, 0], spread: 0.4, life: 0.6, size: 7 * S }); }
      p.holder.position.set(p.x, p.y, p.z); p.holder.visible = true;
      try { p.model.update && p.model.update(st, dt); } catch (e) { /* fine */ }
      p.followers.forEach((f) => { f.g.visible = false; });
      return;
    }
    let mx = 0, mz = 0;
    if (!still && p.hurtT <= 0.25 && !p.charging) { mx = pad.mx; mz = pad.mz; }
    // which way is "up the screen"
    const cy = this.cam.yaw, fx = Math.sin(cy), fz = Math.cos(cy), rx = -Math.cos(cy), rz = Math.sin(cy);
    let wx = fx * mz + rx * mx, wz = fz * mz + rz * mx; const wl = Math.hypot(wx, wz);
    p.running = !!pad.run && wl > 0.08;
    const sp = av.speed * p.speedK * Math.max(p.form === 1 ? 1.5 : 1, p.running ? (this.robot ? RUN_ROBOT : RUN) : 1, p.fly > 0 ? 1.25 : 1);
    if (this.firstPerson && !still) p.ry = this.cam.yaw; else
    if (wl > 0.08) { p.ry += angDiff(p.ry, Math.atan2(wx, wz)) * Math.min(1, dt * (this.robot ? 7 : 14)); }
    const tvx = wx * sp, tvz = wz * sp, acc = (p.onFloor ? av.accel : av.accel * 0.55) * dt;
    if (p.hurtT > 0.25) { /* knocked back: keeps flying */ } else {
      const dvx = tvx - p.vx, dvz = tvz - p.vz, dl = Math.hypot(dvx, dvz);
      if (dl <= acc) { p.vx = tvx; p.vz = tvz; } else { p.vx += dvx / dl * acc; p.vz += dvz / dl * acc; }
    }
    // jumping: a long press goes higher
    p.coyote = p.onFloor ? 0.1 : p.coyote - dt; p.buffer = !still && pad.jumpJust ? 0.12 : p.buffer - dt;
    if (p.onFloor) { p.airJumps = p.form === 0 ? 5 : 0; if (p.fly <= 0) p.flyReady = true; }
    let grav = av.grav;
    if (!still) this.buttons(p, dt);
    if (!still && p.i === 0 && !this.robot) { if (pad.teamJust) this.warpTeam(); if (pad.viewJust) { if (this.players.length > 1) ui.toast('FIRST PERSON IS FOR ONE PLAYER ON A SCREEN', 2); else { this.app.setPref('view', this.firstPerson ? 'third' : 'first'); this.viewChanged(); } } }
    if (p.fly > 0) grav = 0;
    else if (p.buffer > 0 && p.coyote > 0) { p.vy = av.jump * p.jumpK * (p.form === 2 ? 1.35 : 1); p.buffer = 0; p.coyote = 0; p.onFloor = false; p.jumping = true; sfx('u_jump'); }
    else if (p.buffer > 0 && p.airJumps > 0 && !p.onFloor) { p.vy = av.jump * 0.8; p.airJumps--; p.buffer = 0; p.jumping = true; sfx('u_jump'); gfx.burst({ x: p.x, y: p.y, z: p.z }, { n: 8, color: '#ffffff', speed: 40, life: 0.35, size: 3 }); }
    if (p.jumping && (!pad.jump || p.vy <= 0)) { p.jumping = false; if (p.vy > 0) p.vy *= 0.5; }
    if (p.form === 0 && p.vy < -70 && pad.jump) p.vy = -70; // the bird glides
    const landed = this.moveBody(p, dt, grav);
    if (landed) { sfx(this.robot ? 'u_step_robot' : 'u_land'); if (this.robot) { gfx.shake(4, 0.25); gfx.burst({ x: p.x, y: p.y + 2, z: p.z }, { n: 14, color: '#d8c8a8', speed: 120, life: 0.6, size: 9, up: 30 }); } }
    // where to come back to after a fall
    p.safeT -= dt;
    if (p.onFloor && (!p.floorS || !p.floorS.dyn) && p.safeT <= 0 && !this.inHazard(p.x, p.y, p.z)) { p.safeT = 0.4; p.safe = { x: p.x, y: p.y, z: p.z }; }
    if (p.y < this.killY || (this.waterDeadly && this.waterY !== null && p.y < this.waterY - p.h * 0.45) || this.inHazard(p.x, p.y, p.z)) this.fellOff(p);
    // spring pads
    for (const b of this.bounces) if (p.vy <= 0 && Math.abs(p.y - (b.y + 8 * b.s)) < 8 * b.s + 4 && Math.hypot(p.x - b.x, p.z - b.z) < b.r + p.r * 0.6) { p.vy = b.power; p.onFloor = false; p.jumping = false; b.t = 0.3; sfx('u_jump'); p.airJumps = Math.max(p.airJumps, 0); }
    for (const fl of this.flowers) if (p.vy <= 0 && Math.abs(p.y - fl.y - 6) < 10 && Math.hypot(p.x - fl.x, p.z - fl.z) < 16) { p.vy = 400; p.onFloor = false; p.jumping = false; fl.sq = 0.3; sfx('u_jump'); }
    // robot footsteps
    const spd = Math.hypot(p.vx, p.vz);
    if (this.robot && p.onFloor && spd > 40) { p.stepT -= dt * spd / 190; if (p.stepT <= 0) { p.stepT = 0.42; sfx('u_step_robot'); gfx.shake(1.6, 0.14); } }
    // the trail the friends follow
    const tr = p.trail, last = tr[tr.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.z - last.z) > 9 || Math.abs(p.y - last.y) > 9) { tr.push({ x: p.x, y: p.y, z: p.z, air: !p.onFloor }); if (tr.length > 80) tr.shift(); }
    this.tickFollowers(p, dt);
    // how it looks
    st.act = p.hurtT > 0 ? 'hurt' : p.charging ? 'charge' : p.fly > 0 ? 'fly' : p.cast > 0 ? 'cast' : p.cheer > 0 ? 'cheer' : !p.onFloor ? (p.vy > 0 ? 'jump' : 'fall') : spd > 14 ? 'walk' : 'idle';
    if (p.robotAct && p.robotT > 0) { p.robotT -= dt; st.act = p.robotAct; }
    st.vx = spd; st.vy = -p.vy; st.onFloor = p.onFloor; st.t = this.t;
    if (this.robot) { st.missile = ease(st.missile, (p.cools.missile || 0) > 1.6 ? 1 : 0, 6, dt); st.bird = (p.cools.firebird || 0) > 4.6 ? 1 : 0; }
    p.holder.position.set(p.x, p.y, p.z); p.holder.rotation.y = p.ry;
    p.holder.visible = !(p.invuln > 0 && p.hurtT <= 0 && Math.floor(this.t * 14) % 2 === 0) && !(this.firstPerson && !this.cam.film);
    try { p.model.update && p.model.update(st, dt); } catch (e) { if (!p.badModel) { p.badModel = true; console.error('hero model failed', e); } }
  }
  /** The power, swap and trick buttons (the hacks: fly, team wave, hero menu). */
  buttons(p, dt) {
    const pad = p.pad, B = p.btn, now = this.t;
    if (pad.jumpJust) B.jpAt = now;
    if (pad.powerJust) B.pwAt = now;
    if (pad.num >= 0 && !this.robot) { const all = this.pickable(p); if (all[pad.num]) this.chooseHero(p, all[pad.num]); } else if (pad.num >= 0) { const t = this.teamOf(p); if (t[pad.num]) this.setHero(p, t[pad.num]); }
    // JUMP + POWER together: fly on a jet of your own power for three seconds
    let flew = false;
    // (or the FLY key alone: many keyboards cannot tell three keys at once, so a direction would get lost)
    if (pad.flyJust && p.fly > 0) p.fly = 0.001;
    else if ((pad.flyJust || ((pad.jumpJust || pad.powerJust) && Math.abs(B.jpAt - B.pwAt) < 0.14)) && p.fly <= 0 && p.flyReady && p.form < 0) { p.fly = FLY_TIME; p.flyT = 0; p.flyHold = 0.3; p.flyReady = false; p.jumping = false; p.buffer = 0; flew = true; sfx('u_jet'); if (!this.G.told.fly) { this.G.told.fly = 1; ui.toast('YOU ARE FLYING! LET GO AND STEER. HOLD JUMP TO GO HIGHER.', 3.5); } }
    if (p.fly > 0) {
      p.fly -= dt; p.flyT += dt; p.flyHold -= dt;
      const up = pad.jump || p.flyHold > 0; // jump held: up. Let go: straight on at this height, so the hands are free to steer
      p.vy += ((up ? this.av.jump * 0.48 : 0) - p.vy) * Math.min(1, dt * 6);
      p.jetT = (p.jetT || 0) - dt;
      if (p.jetT <= 0) { p.jetT = 0.035; const d = p.def; gfx.burst({ x: p.x, y: p.y + 1, z: p.z }, { n: 3, colors: [d.main, d.light, '#ffffff'], speed: 26 * this.av.shotScale, dir: [0, -1, 0], spread: 0.35, life: 0.45, size: 5 * this.av.shotScale, grav: 60 }); }
      if (Math.floor(p.flyT / 0.22) !== Math.floor((p.flyT - dt) / 0.22)) sfx('u_jet');
      if (p.fly <= 0) p.fly = 0;
    }
    // SWAP + POWER held: everybody charges one giant wave
    const both = pad.swap && pad.power;
    if (both) {
      B.used = true;
      if (this.waveCool > 0) { if (pad.powerJust || pad.swapJust) { sfx('u_hurt'); ui.toast('THE TEAM WAVE IS RECHARGING...', 1.2); } }
      else { if (!p.charging) { p.charging = true; if (this.waveC <= 0) sfx('u_charge'); } this.waveC += dt / WAVE_TIME; p.vx = p.vz = 0; this.chargeFx(p, dt); if (this.waveC >= 1) this.fireWave(p); }
    } else if (p.charging) { p.charging = false; if (!this.players.some((q) => q.charging)) this.waveC = 0; }
    // SWAP alone: a tap is the next hero, holding it opens the hero menu
    if (pad.swapJust) { B.on = true; B.t = 0; B.used = both; }
    if (B.on) {
      if (pad.swap) { B.t += dt; if (!B.used && B.t >= HOLD_MENU) { B.on = false; this.openPick(p); return; } }
      else { B.on = false; if (!B.used) this.nextHero(p); }
    }
    const wantPower = pad.powerJust || (this.robot && pad.power && p.heroId === 'arms');
    if (wantPower && !flew && !both && !p.charging && p.cool <= 0) this.usePower(p);
  }
  pickable(p) { return this.robot ? this.teamOf(p) : this.G.leagues.flatMap((t) => TEAMS[t].members).filter((id) => this.G.heroes.includes(id)); }
  nextHero(p) {
    const t = this.teamOf(p).filter((id) => id === p.heroId || !this.taken(id) && !this.players.some((q) => q !== p && q.heroId === id));
    if (t.length < 2) return;
    this.setHero(p, t[(t.indexOf(p.heroId) + 1) % t.length]);
  }
  chooseHero(p, id) {
    if (!id || id === p.heroId) return;
    if (this.taken(id)) { sfx('u_hurt'); ui.toast('YOUR FRIEND IS ' + this.heroDef(id).name + ' RIGHT NOW', 1.8); return; }
    const other = this.players.find((q) => q !== p && q.heroId === id);
    if (!this.robot) { const team = HEROES[id].team; if (team !== p.team) { p.team = team; p.followers.forEach((f) => this.root.remove(f.g)); p.followers = []; } }
    if (other) { const mine = p.heroId; other.team = other.team === p.team ? other.team : other.team; this.setHero(other, HEROES[mine] && HEROES[mine].team === other.team ? mine : this.teamOf(other).find((q) => q !== id) || mine, true); }
    this.setHero(p, id);
  }
  async openPick(p) {
    if (this.picking || ui.open || ui.talking) return;
    this.picking = true; this.frozen++;
    const ids = this.pickable(p), two = this.players.length > 1;
    const id = await ui.pick({ title: (two ? 'P' + (p.i + 1) + ': ' : '') + (this.robot ? 'CHOOSE A WEAPON' : 'CHOOSE A HERO'), sel: p.heroId, cols: Math.min(ids.length, 9),
      items: ids.map((q) => { const d = this.heroDef(q); return { id: q, name: d.name, sub: this.taken(q) ? 'YOUR FRIEND' : d.powerName, off: this.taken(q), color: d.light || d.main, face: ui.face(this.robot ? d.face : 'hero_' + q) }; }) });
    this.frozen--; this.picking = false; p.btn.on = false;
    if (id) this.chooseHero(p, id);
  }
  chargeFx(p, dt) {
    p.sparkT = (p.sparkT || 0) - dt;
    if (p.sparkT > 0) return;
    p.sparkT = 0.04;
    const ids = this.robot ? Object.keys(STATIONS) : this.teamOf(p), d = this.heroDef(ids[(Math.random() * ids.length) | 0]), a = Math.random() * TAU, R = (40 + Math.random() * 30) * this.av.shotScale;
    gfx.burst({ x: p.x + Math.cos(a) * R, y: p.y + p.h * (0.2 + Math.random() * 0.9), z: p.z + Math.sin(a) * R }, { n: 2, colors: [d.main, d.light], speed: 110 * this.av.shotScale, dir: [-Math.cos(a), 0, -Math.sin(a)], spread: 0.2, life: 0.32, size: 5 * this.av.shotScale });
    if (Math.random() < 0.3) gfx.flash(p.x, p.y + p.h * 0.6, p.z, d.light || d.main, 0.5 + this.waveC, 120 * this.av.shotScale, 0.2);
  }
  /** Everybody blasts at once. */
  fireWave(p) {
    const S = this.av.shotScale, dx = Math.sin(p.ry), dz = Math.cos(p.ry);
    this.players.forEach((q) => { q.charging = false; }); this.waveC = 0; this.waveCool = WAVE_COOL; p.cast = 0.6;
    sfx('u_wave'); gfx.shake(7 * S, 0.5);
    const cols = (this.robot ? Object.values(STATIONS) : this.teamOf(p).map((id) => HEROES[id])).map((d) => d.main);
    this.wave = { x: p.x + dx * 20 * S, y: p.y + p.h * 0.5, z: p.z + dz * 20 * S, dx, dz, d: 0, len: 620 * S, w: 110 * S, cols, hit: new Set(), by: p };
    p.followers.forEach((f) => { f.state.act = 'cast'; f.castT = 0.6; });
    gfx.flash(p.x, p.y + p.h, p.z, '#ffffff', 3, 260 * S, 0.5);
    if (!this.G.told.wave) { this.G.told.wave = 1; ui.toast('TEAM WAVE!', 1.8); }
    if (!this.host) this.wave.ghost = true;
    this.emit('wave'); this.net.active && this.net.send('wave', [this.wave.x, this.wave.y, this.wave.z, dx, dz, cols, this.net.me]);
  }
  tickWave(dt) {
    if (this.waveCool > 0) this.waveCool -= dt;
    const w = this.wave; if (!w) return;
    const S = this.av.shotScale, sp = 760 * S * dt; w.d += sp; w.x += w.dx * sp; w.z += w.dz * sp;
    for (let i = 0; i < 5; i++) { const o = (Math.random() - 0.5) * 2 * w.w; gfx.burst({ x: w.x - w.dz * o, y: w.y + (Math.random() - 0.4) * 60 * S, z: w.z + w.dx * o }, { n: 2, colors: w.cols, speed: 60 * S, life: 0.5, size: 9 * S, grow: 0.6 }); }
    gfx.flash(w.x, w.y, w.z, w.cols[(Math.random() * w.cols.length) | 0], 1.6, 220 * S, 0.12);
    if (this.host && !w.ghost) for (const f of this.foes) {
      if (f.dead || w.hit.has(f)) continue;
      const ox = f.x - w.x, oz = f.z - w.z, along = ox * w.dx + oz * w.dz, side = Math.abs(ox * -w.dz + oz * w.dx);
      if (Math.abs(along) < 60 * S + f.r && side < w.w + f.r) { w.hit.add(f); this.hitFoe(f, f.boss ? Math.ceil(f.maxHp / 3) : 99, { wave: true, by: w.by }); }
    }
    if (this.host && !w.ghost) for (const t of this.targets) if (t.on && !t.done && Math.hypot(t.x - w.x, t.z - w.z) < w.w + t.r) this.hitTarget(t, 'wave');
    if (w.d > w.len) this.wave = null;
  }

  usePower(p) {
    const d = p.def, P = POWERS[d.power];
    if (!P) return;
    if ((p.cools[P.kind] || 0) > 0) { if (p.pad.powerJust) { sfx('u_hurt'); ui.toast(d.name + ' IS RECHARGING...', 0.9); } return; }
    p.cool = Math.min(P.cool, 0.3); p.cools[P.kind] = P.cool; p.cast = 0.22; sfx(P.sfx);
    if (P.morph) { // Polly: bird, dog, cat, herself
      p.form = p.form >= P.morph.length - 1 ? -1 : p.form + 1;
      this.showModel(p, p.form < 0 ? 'hero_' + p.heroId : P.morph[p.form]);
      gfx.burst({ x: p.x, y: p.y + 14, z: p.z }, { n: 22, colors: ['#ff4d4d', '#ff9a2e', '#ffe14d', '#4fd35a', '#3f8cff', '#a05cff'], speed: 80, life: 0.5, size: 4 });
      if (p.form === 1) this.hurtNear(p.x, p.y, p.z, 70, 0, { stun: 2 });
      if (!this.G.told.morph) { this.G.told.morph = 1; ui.toast('POLLY MORPHS: BIRD (FLAP WITH JUMP), DOG (FAST), CAT (JUMPS HIGH)', 4); }
      return;
    }
    if (P.lift && !p.onFloor && p.vy < this.av.jump * 0.7) { p.vy = this.av.jump * 0.85; gfx.burst({ x: p.x, y: p.y, z: p.z }, { n: 10, color: d.light, speed: 50, life: 0.4, size: 4, dir: [0, -1, 0], spread: 0.6 }); }
    if (P.ground) { // the robot's stomp
      if (!p.onFloor) { p.vy = -700; } p.robotAct = 'stomp'; p.robotT = 0.45;
      this.after(0.22, () => { gfx.shake(9, 0.5); sfx('u_explode'); this.ring(p.x, p.y + 2, p.z, P.aoe, P.color); if (this.host) this.hurtNear(p.x, p.y, p.z, P.aoe, P.dmg, { stun: P.stun, by: p, kind: P.kind }); else this.net.send('aoe', [p.x, p.y, p.z, P.aoe, P.dmg, P.stun, P.kind]); });
      return;
    }
    const S = this.av.shotScale;
    let ox = p.x + Math.sin(p.ry) * p.r * 1.2, oy = p.y + p.h * 0.55, oz = p.z + Math.cos(p.ry) * p.r * 1.2;
    if (this.robot && p.model && p.model.parts) { const part = P.bolt ? p.model.parts[(p.hand = !p.hand) ? 'handL' : 'handR'] : P.bird ? p.model.parts.birdSeat : null; if (part) { part.getWorldPosition(V); ox = V.x; oy = V.y; oz = V.z; } p.state.fire = (p.state.fire || 0) + 1; }
    const aim = this.aimFor(p, ox, oy, oz, P);
    this.fire(P, ox, oy, oz, aim, p, d);
  }
  /** Which way a shot should go: at the nearest bad guy ahead, or straight on. */
  aimFor(p, ox, oy, oz, P) {
    const fx = Math.sin(p.ry), fz = Math.cos(p.ry), reach = Math.max(180, (P.speed || 200) * P.life * 0.95);
    let best = null, bs = 1e9;
    const look = (x, y, z, r) => { const dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz); if (d > reach + r || d < 1) return; const dot = (dx * fx + dz * fz) / d; if (dot < 0.62) return; const sc = d * (1.6 - dot); if (sc < bs) { bs = sc; best = [dx, y - oy, dz]; } };
    for (const f of this.foes) if (!f.dead && !f.asleep) { if (f.core) { f.core.part.getWorldPosition(V2); look(V2.x, V2.y, V2.z, f.core.r); } else look(f.x, f.y + f.h * 0.55, f.z, f.r); }
    for (const t of this.targets) if (t.on && !t.done) look(t.x, t.y, t.z, t.r);
    if (best) { if (P.grav) best[1] = 0; const l = Math.hypot(best[0], best[1], best[2]) || 1; return [best[0] / l, best[1] / l, best[2] / l]; }
    if (this.firstPerson && !P.grav) { const cp = Math.cos(this.cam.pitch); return [fx * cp, -Math.sin(this.cam.pitch), fz * cp]; }
    return [fx, 0, fz];
  }
  fire(P, ox, oy, oz, dir, p, d) {
    const n = P.n || 1;
    for (let i = 0; i < n; i++) {
      const a = n > 1 ? (i - (n - 1) / 2) * (P.spread || 0.2) : 0, c = Math.cos(a), s = Math.sin(a), dx = dir[0] * c + dir[2] * s, dz = -dir[0] * s + dir[2] * c;
      this.spawnShot({ kind: P.kind, x: ox, y: oy, z: oz, vx: dx * P.speed, vy: dir[1] * P.speed + (P.up || 0), vz: dz * P.speed, by: p, color: d ? d.main : P.color });
    }
    gfx.flash(ox, oy, oz, P.color, 0.9, 70 * this.av.shotScale, 0.18);
    if (P.aoe && this.host) { this.ring(p.x, p.y + 2, p.z, P.aoe, P.color); this.hurtNear(p.x, p.y, p.z, P.aoe, P.dmg, { stun: P.stun, by: p, kind: P.kind }); }
    else if (P.aoe) { this.ring(p.x, p.y + 2, p.z, P.aoe, P.color); this.net.send('aoe', [p.x, p.y, p.z, P.aoe, P.dmg, P.stun, P.kind]); }
    if (this.net.active && p) this.net.relay('shot', [P.kind, ox, oy, oz, dir, d ? d.main : P.color]);
  }
  /** A thing that flies: a hero's power (by: a player) or a bad guy's shot (hostile: true). */
  spawnShot(o) {
    const P = o.kind ? POWERS[o.kind] : null, S = o.hostile ? (o.s || 1) : this.av.shotScale, g = new THREE.Group();
    let m = null; const name = o.model || (P && !P.bolt && !P.ship && !P.bird ? P.shot : P && P.ship ? (this.shipFlip = !this.shipFlip) ? 'starship' : 'niceship' : P && P.bird ? 'jet' : null);
    if (name && MODELS[name]) { m = makeModel(name); const def = MODELS[name], sz = def.size || [12, 12, 12]; m.root.position.y = -(sz[1] / 2); const want = P && P.ship ? 26 : P && P.bird ? 64 : 12, q = want / Math.max(sz[0], sz[1]); g.scale.setScalar(S * q); g.add(m.root); }
    else { const col = o.color || (P && P.color) || '#ffffff', r = (o.r || (P && P.r) || 6); g.add(P && P.bolt ? k.cap(r * 0.45, r * 3, col, { glow: 2.6, rot: [Math.PI / 2, 0, 0], shadow: false }) : k.ball(r, col, { glow: 2.2, shadow: false })); if (!P || !P.bolt) g.scale.setScalar(S > 1 && !o.hostile ? 1.4 : 1); }
    g.position.set(o.x, o.y, o.z); this.root.add(g);
    const sh = { ...o, P, g, m, life: o.life || (P ? P.life : 3), r: (o.r || (P ? P.r : 6)) * (o.hostile ? 1 : S), dmg: o.dmg ?? (P ? P.dmg : 1), hit: new Set(), t: 0, color: o.color || (P && P.color) || '#ffffff' };
    this.shots.push(sh); return sh;
  }
  tickShots(dt) {
    const S = this.av.shotScale;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i], P = s.P || {};
      s.t += dt; s.life -= dt;
      if (P.homing && !s.hostile) { let best = null, bd = 1e9; for (const f of this.foes) if (!f.dead && !s.hit.has(f)) { const d = Math.hypot(f.x - s.x, f.y + f.h * 0.5 - s.y, f.z - s.z); if (d < bd) { bd = d; best = f; } } if (best && bd < 900 * S) { const sp = Math.hypot(s.vx, s.vy, s.vz) || 1, tx = (best.x - s.x) / bd * sp, ty = (best.y + best.h * 0.5 - s.y) / bd * sp, tz = (best.z - s.z) / bd * sp, q = Math.min(1, dt * P.homing); s.vx += (tx - s.vx) * q; s.vy += (ty - s.vy) * q; s.vz += (tz - s.vz) * q; } }
      if (P.grav) s.vy -= P.grav * dt; if (P.floaty) s.vy += 30 * dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      s.g.position.set(s.x, s.y, s.z); s.g.rotation.y = Math.atan2(s.vx, s.vz); if (!P.roll) s.g.rotation.x = -Math.atan2(s.vy, Math.hypot(s.vx, s.vz)); else s.g.rotation.x += dt * 9;
      if (s.m && s.m.update) s.m.update({ t: this.t + i, act: 'fly', vx: 300, vy: 0, onFloor: false, thrust: 1 }, dt);
      if ((s.pt = (s.pt || 0) - dt) <= 0) { s.pt = 0.03; gfx.burst(s, { n: 1, color: s.color, speed: 8, life: 0.3, size: (s.hostile ? 5 * (s.s || 1) : 4.5 * S) }); }
      let gone = s.life <= 0;
      // the ground and blocks
      const gy = this.hAt(s.x, s.z);
      if (!gone && s.y < gy + 1) { if (P.roll && s.vy < 0) { s.y = gy + s.r; s.vy = 0; } else if (P.grav && P.flower) { this.growFlower(s.x, gy, s.z); gone = true; } else gone = true; }
      if (!gone && !P.pierce) for (const b of this.near(s.x, s.z, s.r, this._n3 || (this._n3 = []))) if (!b.soft && s.y > b.y0 && s.y < b.y1 && this.covers(b, s.x, s.z, s.r * 0.3)) { if (P.roll && s.y > b.y1 - 12) { s.y = b.y1 + s.r; s.vy = 0; } else { if (P.flower && s.vy < 0) this.growFlower(s.x, b.y1, s.z); gone = true; } break; }
      if (!gone && s.hostile) { // a bad guy's shot against the players (each device looks after its own players)
        for (const p of this.players) if (!p.gunner && p.invuln <= 0 && Math.abs(s.x - p.x) < p.r + s.r && Math.abs(s.z - p.z) < p.r + s.r && s.y > p.y - s.r && s.y < p.y + p.h + s.r) { this.hurt(p, s.x - s.vx, s.z - s.vz, s.dmg); gone = true; break; }
      } else if (!gone && !s.ghost) {
        for (const f of this.foes) {
          if (f.dead || s.hit.has(f)) continue;
          if (f.core ? (f.core.part.getWorldPosition(V), Math.hypot(s.x - V.x, s.y - V.y, s.z - V.z) < f.core.r + s.r) : (Math.abs(s.x - f.x) < f.r + s.r && Math.abs(s.z - f.z) < f.r + s.r && s.y > f.y - s.r && s.y < f.y + f.h + s.r)) {
            s.hit.add(f);
            if (this.host) this.hitFoe(f, s.dmg, { P, by: s.by, vx: s.vx, vz: s.vz }); else this.net.send('hitFoe', [f.id, s.dmg, s.kind]);
            if (P.aoeHit && this.host) this.hurtNear(s.x, s.y, s.z, P.aoeHit * S, 1, { by: s.by, kind: P.kind, skip: f });
            if (P.chain && s.chain !== 0) { s.chain = (s.chain ?? P.chain) - 1; let nx = null, nd = 260 * S; for (const q of this.foes) if (!q.dead && !s.hit.has(q)) { const dd = Math.hypot(q.x - s.x, q.z - s.z); if (dd < nd) { nd = dd; nx = q; } } if (nx) { const sp = P.speed; s.vx = (nx.x - s.x) / nd * sp; s.vz = (nx.z - s.z) / nd * sp; s.vy = (nx.y + nx.h * 0.5 - s.y) / nd * sp; s.life = Math.max(s.life, 0.5); continue; } }
            if (!P.pierce) { gone = true; break; }
          }
        }
        if (!gone) for (const t of this.targets) if (t.on && !t.done && !s.hit.has(t) && Math.hypot(s.x - t.x, s.y - t.y, s.z - t.z) < t.r + s.r) { s.hit.add(t); const ok = this.host ? this.hitTarget(t, s.kind) : (this.net.send('hitT', [t.id, s.kind]), true); if (ok && !P.pierce) { gone = true; break; } }
      }
      if (gone) { this.pop(s.x, s.y, s.z, s.color, s.hostile ? (s.s || 1) : S); this.root.remove(s.g); this.shots.splice(i, 1); }
    }
  }
  pop(x, y, z, color, S = 1) { gfx.burst({ x, y, z }, { n: 10, colors: [color, '#ffffff'], speed: 70 * S, life: 0.4, size: 4 * S }); gfx.flash(x, y, z, color, 0.8, 60 * S, 0.15); }
  ring(x, y, z, r, color) { for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; gfx.burst({ x: x + Math.cos(a) * r * 0.2, y, z: z + Math.sin(a) * r * 0.2 }, { n: 1, color, speed: r * 1.9, dir: [Math.cos(a), 0.05, Math.sin(a)], spread: 0.05, life: 0.42, size: Math.max(4, r * 0.06), drag: 0.4 }); } gfx.flash(x, y + 10, z, color, 1.6, r * 1.3, 0.3); }
  growFlower(x, y, z) {
    const g = k.grp({ at: [x, y, z] }, k.cyl(1.4, 1.8, 7, '#3fa84a', { at: [0, 3.5, 0] }), k.cyl(12, 9, 3, '#ff7ab8', { at: [0, 8, 0], rough: 0.5 }), k.ball(4.5, '#ffe14d', { at: [0, 9.5, 0], s: [1, 0.5, 1] }));
    g.scale.setScalar(0.1); this.root.add(g); const fl = { x, y, z, g, life: 8, sq: 0 }; this.flowers.push(fl); sfx('u_power_plant'); return fl;
  }
  after(secs, fn) { (this.timers || (this.timers = [])).push({ t: secs, fn }); }

  // ---- being hurt, falling, losing a life
  inHazard(x, y, z) { for (const hz of this.hazards) if (hz.on && x > hz.box[0] && x < hz.box[2] && z > hz.box[1] && z < hz.box[3] && y >= hz.y0 && y <= hz.y1) return true; return false; }
  hurt(p, fromX, fromZ, dmg = 1) {
    if (p.invuln > 0 || this.over || this.cam.film || ui.talking) return;
    const S = this.av.shotScale, dx = p.x - fromX, dz = p.z - fromZ, l = Math.hypot(dx, dz) || 1;
    p.vx = dx / l * 150 * S; p.vz = dz / l * 150 * S; p.vy = 170 * (this.robot ? 1.4 : 1); p.onFloor = false; p.hurtT = 0.45; p.invuln = 1.7; p.fly = 0; p.charging = false; p.state.hit = (p.state.hit || 0) + 1;
    sfx('u_hurt'); gfx.shake(4 * S, 0.3); gfx.flash(p.x, p.y + p.h * 0.5, p.z, '#ff4040', 1.4, 90 * S, 0.3);
    this.loseHeart(dmg);
  }
  fellOff(p) {
    if (this.over) return;
    p.x = p.safe.x; p.y = p.safe.y + 2; p.z = p.safe.z; p.vx = p.vy = p.vz = 0; p.fly = 0; p.trail = [];
    if (p.invuln <= 0) { p.invuln = 1.7; sfx('u_hurt'); this.loseHeart(1); }
    this.snapCam();
  }
  loseHeart(n) {
    if (!this.host) { this.net.send('ouch', n); return; }
    const G = this.G; G.hearts -= n; this.hudKey = '';
    if (G.hearts <= 0) { G.lives -= 1; if (G.lives <= 0) return this.gameOver(); G.hearts = 3; this.cmd('respawn', []); }
    else if (this.net.active) this.net.send('hud', [G.hearts, G.lives, G.gems]);
  }
  async gameOver() {
    if (this.over) return; this.over = true; sfx('u_gameover');
    this.cmd('over', []);
  }
  hurtNear(x, y, z, r, dmg, o = {}) { for (const f of this.foes) if (!f.dead && f !== o.skip && Math.hypot(f.x - x, f.z - z) < r + f.r && Math.abs(f.y - y) < r + f.h) this.hitFoe(f, dmg, { P: { stun: o.stun, kind: o.kind }, by: o.by, vx: f.x - x, vz: f.z - z }); for (const t of this.targets) if (o.kind && t.on && !t.done && Math.hypot(t.x - x, t.z - z) < r + t.r) this.hitTarget(t, o.kind); }
  /** Bad things hit every player this near (a boss's slam). Each device checks its own players. */
  hurtPlayersNear(x, y, z, r, dmg = 1) { this.cmd('slam', [x, y, z, r, dmg]); }
  hitTarget(t, kind) {
    const ok = t.needs === 'any' || kind === 'wave' || (Array.isArray(t.needs) ? t.needs.includes(kind) : t.needs === kind);
    if (!ok) { if ((t.nope || 0) < this.t) { t.nope = this.t + 2; ui.toast('THAT POWER DOES NOTHING HERE. TRY ANOTHER HERO!', 2); } return false; }
    if (t.once) t.done = true;
    this.emit('hit:' + t.id, { kind }); return true;
  }
  hitFoe(f, dmg, o = {}) {
    if (f.dead || f.asleep) return;
    const P = o.P || {};
    if (f.shield && !o.wave) { sfx('u_enemy_hit'); gfx.burst({ x: f.x, y: f.y + f.h * 0.5, z: f.z }, { n: 6, color: '#ffffff', speed: 60, life: 0.3, size: 4 }); if ((f.shieldSay || 0) < this.t) { f.shieldSay = this.t + 2.5; this.emit('blocked:' + f.id); } return; }
    f.hp -= dmg; f.hitN++; f.state.hit = f.hitN; f.hurtT = 0.25;
    if (P.stun && !f.boss) { f.stun = Math.max(f.stun, P.stun); f.tint = P.tint || null; }
    if (P.push && !f.boss) { const l = Math.hypot(o.vx || 0, o.vz || 1) || 1; f.vx = (o.vx / l) * P.push; f.vz = (o.vz / l) * P.push; f.kb = 0.3; }
    sfx(f.boss ? 'u_boss_hit' : 'u_enemy_hit');
    gfx.burst({ x: f.x, y: f.y + f.h * 0.6, z: f.z }, { n: 8, colors: ['#ffffff', P.color || '#ffe14d'], speed: 80 * f.s, life: 0.35, size: 4 * Math.max(1, f.s) * this.av.shotScale });
    if (f.onHit) f.onHit(f, dmg, o);
    if (f.hp <= 0) this.killFoe(f);
    else if (this.net.active) this.net.send('foeHp', [f.id, f.hp, f.stun, f.tint]);
    this.hudKey = '';
  }
  killFoe(f, quiet) {
    if (f.dead) return; f.dead = true; f.hp = 0;
    const S = this.av.shotScale;
    if (!quiet) { sfx(f.boss ? 'u_boss_down' : 'u_enemy_pop'); gfx.burst({ x: f.x, y: f.y + f.h * 0.5, z: f.z }, { n: f.boss ? 80 : 24, colors: ['#ffffff', '#c08cff', '#ffe14d'], speed: (f.boss ? 220 : 110) * S, life: 0.7, size: 6 * S, grav: 80 }); gfx.flash(f.x, f.y + f.h * 0.5, f.z, '#ffffff', 2, 140 * S, 0.3); }
    gfx.dropLamps(f.g); this.root.remove(f.g);
    if (this.host) {
      for (let i = 0; i < (f.d.gems || 0); i++) { const a = this.rnd() * TAU, r = 14 * S + this.rnd() * 16 * S; this.cmd('gemAt', [f.x + Math.cos(a) * r, f.y + (this.robot ? 46 : 14), f.z + Math.sin(a) * r]); }
      if (this.net.active) this.net.send('foeDead', f.id);
      this.emit('dead:' + f.id, f);
      if (f.group && !this.foes.some((q) => !q.dead && q.group === f.group)) this.emit('clear:' + f.group);
      if (this.bossId === f.id) { this.bossId = null; this.hudKey = ''; }
    }
  }

  // ---- the friends who follow
  tickFollowers(p, dt) {
    const tr = p.trail, gap = 18;
    p.followers.forEach((f, j) => {
      // they walk in a V behind the leader, like geese, so nobody stands between the camera and the leader
      const row = Math.floor(j / 2) + 1, side = (j % 2 ? 1 : -1) * (14 + row * 13);
      let need = row * gap, tx = p.x, ty = p.y, tz = p.z, px = p.x, pz = p.z, found = false;
      for (let i = tr.length - 1; i >= 0; i--) { const q = tr[i], d = Math.hypot(px - q.x, pz - q.z); if (d >= need) { const l = d || 1, ux = (px - q.x) / l, uz = (pz - q.z) / l; tx = q.x + ux * (d - need) + uz * side; ty = q.y; tz = q.z + uz * (d - need) - ux * side; found = true; break; } need -= d; px = q.x; pz = q.z; }
      if (!found) { // the trail is still short: keep to my own side of the leader, at my place in the line
        let bx = f.x - p.x, bz = f.z - p.z, bl = Math.hypot(bx, bz); const want = Math.hypot(row * gap, side);
        if (bl < 1) { bx = -Math.sin(p.ry) * row * gap + Math.cos(p.ry) * side; bz = -Math.cos(p.ry) * row * gap - Math.sin(p.ry) * side; bl = Math.hypot(bx, bz); f.x = p.x + bx * 0.02; f.z = p.z + bz * 0.02; }
        if (bl > want + 4) { tx = p.x + bx / bl * want; tz = p.z + bz / bl * want; } else { tx = f.x; tz = f.z; }
        ty = p.y;
      }
      const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz), far = Math.hypot(p.x - f.x, p.z - f.z);
      if (far > 520 || Math.abs(p.y - f.y) > 260) { f.x = tx; f.z = tz; f.y = ty; }
      let sp = 0;
      if (d > 3) { const lead = Math.hypot(p.vx, p.vz); sp = Math.min(d / dt, far > (row + 1) * gap + 40 ? Math.max(190, lead * 1.4) : Math.max(124, lead * 1.05)); f.x += dx / d * sp * dt; f.z += dz / d * sp * dt; f.ry += angDiff(f.ry, Math.atan2(dx, dz)) * Math.min(1, dt * 12); }
      const gy = this.support(f.x, f.z, Math.max(f.y, ty) + 12).y;
      if (ty > gy + 6 && d > 3) { f.y = ease(f.y, ty, 9, dt); f.air = true; } else if (f.y > gy + 1) { f.vy -= 700 * dt; f.y += f.vy * dt; if (f.y <= gy) { f.y = gy; f.vy = 0; f.air = false; } else f.air = true; } else { f.y = gy; f.vy = 0; f.air = false; }
      f.castT = Math.max(0, (f.castT || 0) - dt);
      const st = f.state; st.act = p.charging ? 'charge' : f.castT > 0 ? 'cast' : p.cheer > 0 ? 'cheer' : f.air ? 'jump' : sp > 20 ? 'walk' : 'idle'; st.vx = sp; st.vy = 0; st.t = this.t + j; st.onFloor = !f.air;
      f.g.position.set(f.x, f.y, f.z); f.g.rotation.y = f.ry;
      const cd = Math.hypot(f.x - gfx.camera.position.x, f.z - gfx.camera.position.z), hide = cd > 900 || cd < 38; f.g.visible = !hide;
      if (!hide && f.m.update) f.m.update(st, dt);
    });
  }
  keepTogether() {
    const [a, b] = this.players, d = Math.hypot(a.x - b.x, a.z - b.z), max = 300;
    if (d > max) { const q = (d - max) / d / 2; const dx = (b.x - a.x) * q, dz = (b.z - a.z) * q; a.x += dx; a.z += dz; b.x -= dx; b.z -= dz; }
    if (Math.abs(a.y - b.y) > 400) { const lo = a.y < b.y ? a : b, hi = lo === a ? b : a; if (lo.onFloor === false && lo.y < hi.y - 400) { lo.x = hi.x; lo.y = hi.y + 10; lo.z = hi.z; lo.vy = 0; } }
  }
  /** A player who has no body of their own: a gunner on the robot (their own camera, their own weapon). */
  tickGunner(p, dt, still) {
    if (still) return;
    const pad = p.pad, d = p.def, P = POWERS[d.power], body = this.bodyPos();
    if (pad.swapJust) this.nextHero(p);
    if ((pad.powerJust || pad.fireJust || ((pad.power || pad.fire) && P.bolt)) && p.cool <= 0 && (p.cools[P.kind] || 0) <= 0) {
      p.cool = Math.min(P.cool, 0.3); p.cools[P.kind] = P.cool; sfx(P.sfx);
      const c = gfx.camera; c.getWorldDirection(V); V2.copy(c.position).addScaledVector(V, 2400);
      let ox = body.x, oy = body.y + 70, oz = body.z;
      const dx = V2.x - ox, dy = V2.y - oy, dz = V2.z - oz, l = Math.hypot(dx, dy, dz) || 1;
      if (P.ground) { this.ring(body.x, body.y + 2, body.z, P.aoe, P.color); this.net.active && !this.host ? this.net.send('aoe', [body.x, body.y, body.z, P.aoe, P.dmg, P.stun, P.kind]) : this.hurtNear(body.x, body.y, body.z, P.aoe, P.dmg, { stun: P.stun, kind: P.kind }); return; }
      this.fire(P, ox + dx / l * 40, oy, oz + dz / l * 40, [dx / l, dy / l, dz / l], p, d);
    }
  }
  bodyPos() { const b = this.players[0]; if (b && !b.gunner) return b; for (const r of this.remotes.values()) if (r.body) return r; return b || { x: 0, y: 0, z: 0 }; }

  // ---- the bad guys
  nearestPlayer(x, z) { let best = null, bd = 1e9; const look = (q) => { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; best = q; } }; for (const p of this.players) if (!p.gunner) look(p); for (const r of this.remotes.values()) if (!r.gunner) look(r); return best ? { p: best, d: bd } : null; }
  tickFoe(f, dt, still) {
    const d = f.d, st = f.state;
    f.t += dt; f.cool -= dt; f.hurtT = Math.max(0, (f.hurtT || 0) - dt);
    const far = Math.hypot(f.x - gfx.focus.x, f.z - gfx.focus.z) > (this.robot ? 2600 : 1100);
    if (far && !f.boss && !f.brain) { f.g.visible = false; return; }
    f.g.visible = true;
    let act = 'idle';
    if (f.asleep) { st.act = f.sleepAct || 'idle'; st.t = f.t; f.m.update && f.m.update(st, dt); f.g.position.set(f.x, f.y, f.z); f.g.rotation.y = f.ry; return; }
    if (f.stun > 0) { f.stun -= dt; act = 'stun'; if (f.stun <= 0) f.tint = null; f.vx *= Math.exp(-dt * 5); f.vz *= Math.exp(-dt * 5); }
    else if (f.brain) { act = f.brain(f, this, dt, still) || f.act || 'idle'; }
    else if (!still) act = this.brain(f, dt);
    else { f.vx = 0; f.vz = 0; }
    if ((f.kb || 0) > 0) f.kb -= dt;
    if (d.move === 'fly' || f.flying) { f.x += f.vx * dt; f.z += f.vz * dt; const gy = this.ground(f.x, f.z) + (f.flyH ?? d.flyH ?? 40) * f.s + Math.sin(f.t * 2.2) * 5 * f.s; f.y += (gy - f.y) * Math.min(1, dt * 3); const B = this.bounds; if (B) { f.x = clamp(f.x, B[0], B[2]); f.z = clamp(f.z, B[1], B[3]); } }
    else if (!f.pinned) this.moveBody(f, dt, 760);
    if (f.y < this.killY && this.host) { f.x = f.home.x; f.z = f.home.z; f.y = this.ground(f.x, f.z) + 2; f.vy = 0; }
    // touching the players
    if (!still && f.stun <= 0 && !f.harmless) for (const p of this.players) {
      if (p.gunner || Math.abs(p.x - f.x) > f.r + p.r || Math.abs(p.z - f.z) > f.r + p.r || p.y > f.y + f.h || p.y + p.h < f.y) continue;
      if (Math.hypot(p.x - f.x, p.z - f.z) > f.r + p.r) continue;
      if (d.stomp !== false && p.vy < -20 && p.y > f.y + f.h * 0.45) { p.vy = this.av.bounce; p.jumping = false; p.airJumps = Math.max(p.airJumps, 0); this.hitFoe(f, this.av.stompDmg, { by: p }); }
      else if (p.invuln <= 0 && (d.attack !== 'shoot' || true)) this.hurt(p, f.x, f.z, 1);
    }
    st.act = f.hurtT > 0 ? 'hurt' : act; st.vx = Math.hypot(f.vx, f.vz); st.vy = -f.vy; st.onFloor = f.onFloor; st.t = f.t; st.tint = f.tint; st.hp = f.hp;
    f.act = st.act;
    try { f.m.update && f.m.update(st, dt); } catch (e) { if (!f.badM) { f.badM = true; console.error('foe model failed: ' + f.kind, e); } }
    f.g.position.set(f.x, f.y, f.z); f.g.rotation.y = f.ry;
  }
  /** What an ordinary bad guy does. */
  brain(f, dt) {
    const d = f.d, tgt = this.nearestPlayer(f.x, f.z), see = tgt && tgt.d < (d.sight || 240) && Math.hypot(f.x - f.home.x, f.z - f.home.z) < f.leash;
    let act = 'idle', tx = 0, tz = 0, sp = 0;
    if ((f.kb || 0) > 0) return 'hurt';
    if (f.wind > 0) { // winding up an attack
      f.wind -= dt; f.vx = 0; f.vz = 0;
      if (tgt) f.ry += angDiff(f.ry, Math.atan2(tgt.p.x - f.x, tgt.p.z - f.z)) * Math.min(1, dt * 6);
      if (f.wind <= 0) {
        if (d.attack === 'shoot' && tgt) this.foeShoot(f, tgt.p);
        else if (d.attack === 'slam') { const R = (d.reach || f.d.r * 3.2) * f.s; this.ring(f.x, f.y + 2, f.z, R, '#ff5a5a'); gfx.shake(3 * f.s, 0.3); this.hurtPlayersNear(f.x, f.y, f.z, R, 1); sfx('u_stomp'); }
        else if (d.move === 'charge' && tgt) { const l = tgt.d || 1; f.dash = 0.7; const ds = d.dash || d.speed * 3.2; f.dvx = (tgt.p.x - f.x) / l * ds; f.dvz = (tgt.p.z - f.z) / l * ds; }
        f.cool = d.cool || 2.2;
      }
      return 'attack';
    }
    if (f.dash > 0) { f.dash -= dt; f.vx = f.dvx; f.vz = f.dvz; if (f.wall) f.dash = 0; return 'walk'; }
    if (see) {
      const dx = tgt.p.x - f.x, dz = tgt.p.z - f.z, l = tgt.d || 1;
      f.ry += angDiff(f.ry, Math.atan2(dx, dz)) * Math.min(1, dt * 5);
      if (d.attack === 'shoot') { if (f.cool <= 0) f.wind = d.wind || 0.5; if (d.move !== 'still' && l > (d.sight || 240) * 0.55) { tx = dx / l; tz = dz / l; sp = d.speed; } }
      else if (d.attack === 'slam') { if (l < (d.reach ? d.reach * f.s * 0.75 : f.r * 2.4) + tgt.p.r) { if (f.cool <= 0) f.wind = d.wind || 0.7; } else { tx = dx / l; tz = dz / l; sp = d.speed; } }
      else if (d.move === 'charge') { if (f.cool <= 0 && l < (d.sight || 240) * 0.8) f.wind = d.wind || 0.6; else if (l > 60) { tx = dx / l; tz = dz / l; sp = d.speed * 0.6; } }
      else { tx = dx / l; tz = dz / l; sp = d.speed; }
    } else if (d.move !== 'still') { // wandering near home
      if ((f.wt = (f.wt || 0) - dt) <= 0) { f.wt = 1.5 + this.rnd() * 3; const hx = f.home.x - f.x, hz = f.home.z - f.z; f.wander = Math.hypot(hx, hz) > 90 * f.s ? Math.atan2(hx, hz) : this.rnd() * TAU; f.pause = this.rnd() < 0.4; }
      if (!f.pause) { tx = Math.sin(f.wander); tz = Math.cos(f.wander); sp = d.speed * 0.4; f.ry += angDiff(f.ry, f.wander) * Math.min(1, dt * 4); }
    }
    if (d.move === 'still') sp = 0;
    if (d.move === 'hop') { if (f.onFloor) { f.vx = 0; f.vz = 0; if (sp > 0 && (f.hopT = (f.hopT || 0) - dt) <= 0) { f.hopT = 0.5 + this.rnd() * 0.5; f.vy = 230; f.onFloor = false; f.vx = tx * sp * 1.6; f.vz = tz * sp * 1.6; } } }
    else { f.vx = ease(f.vx, tx * sp, 6, dt); f.vz = ease(f.vz, tz * sp, 6, dt); }
    if (sp > 0) act = d.move === 'fly' ? 'fly' : 'walk'; else if (d.move === 'fly') act = 'fly';
    return act;
  }
  foeShoot(f, p, o = {}) {
    const sh = { ...(f.d.shot || {}), ...o }, S = f.s * (f.d.robot ? 1 : 1), oy = f.y + f.h * (o.h ?? 0.7), dx = p.x - f.x, dy = p.y + p.h * 0.5 - oy, dz = p.z - f.z, l = Math.hypot(dx, dy, dz) || 1, sp = sh.speed || 160;
    this.cmd('foeShot', [f.x + dx / l * f.r, oy, f.z + dz / l * f.r, dx / l * sp, dy / l * sp, dz / l * sp, sh.model || null, sh.r || 6, sh.color || '#c05cff', sh.life || 3, f.d.robot ? 2.6 : 1, sh.dmg || 1]);
  }
  puppetFoe(f, dt) { // a guest's copy of a bad guy: it follows what the host says
    const n = f.net; if (n) { f.x = ease(f.x, n[0], 12, dt); f.y = ease(f.y, n[1], 12, dt); f.z = ease(f.z, n[2], 12, dt); f.ry += angDiff(f.ry, n[3]) * Math.min(1, dt * 12); f.state.act = n[4]; f.state.vx = n[5]; }
    f.t += dt; f.state.t = f.t; f.state.tint = f.tint; f.g.position.set(f.x, f.y, f.z); f.g.rotation.y = f.ry;
    if (f.m.update) f.m.update(f.state, dt);
    for (const p of this.players) { // (each device looks after its own players)
      if (p.gunner || f.state.act === 'stun' || f.harmless || Math.hypot(p.x - f.x, p.z - f.z) > f.r + p.r || p.y > f.y + f.h || p.y + p.h < f.y) continue;
      if (f.d.stomp !== false && p.vy < -20 && p.y > f.y + f.h * 0.45) { p.vy = this.av.bounce; p.jumping = false; this.net.send('hitFoe', [f.id, this.av.stompDmg, null]); } else if (p.invuln <= 0) this.hurt(p, f.x, f.z, 1);
    }
  }

  // ---- gems, hearts, people to talk to, spots to stand on
  tickThings(dt) {
    const S = this.av.shotScale, cam = gfx.camera.position;
    if (this.timers) for (let i = this.timers.length - 1; i >= 0; i--) { const tm = this.timers[i]; if ((tm.t -= dt) <= 0) { this.timers.splice(i, 1); tm.fn(); } }
    for (const g of this.gems) {
      if (g.got) continue;
      const far = Math.abs(g.x - cam.x) + Math.abs(g.z - cam.z) > (this.robot ? 3200 : 1300); g.g.visible = !far; if (far) continue;
      g.m.update && g.m.update({ t: this.t + g.seed }, dt);
      for (const p of this.players) { if (p.gunner) continue; const d = Math.hypot(p.x - g.x, p.z - g.z), dy = g.y - (p.y + p.h * 0.5); if (d < (p.r + 14) * S && Math.abs(dy) < p.h * 0.5 + 16 * S) { this.takeGem(g); break; } }
    }
    for (const it of this.items) {
      if (it.got) continue;
      if (it.spin) it.g.rotation.y += dt * 1.6;
      it.g.position.y = it.y + Math.sin(this.t * 2.4 + it.x) * 1.5 * S; it.m && it.m.update && it.m.update({ t: this.t, act: 'idle' }, dt);
      for (const p of this.players) if (!p.gunner && Math.hypot(p.x - it.x, p.z - it.z) < it.r + p.r && Math.abs(it.y - (p.y + p.h * 0.5)) < p.h * 0.5 + it.r) { this.host ? this.takeItem(it) : this.net.send('take', it.id); break; }
    }
    for (const b of this.bounces) { b.t = Math.max(0, b.t - dt); b.top.position.y = (7 + Math.sin(b.t * 30) * b.t * 12) * b.s; }
    for (let i = this.flowers.length - 1; i >= 0; i--) { const fl = this.flowers[i]; fl.life -= dt; fl.sq = Math.max(0, fl.sq - dt); const sc = Math.min(1, (8 - fl.life) * 5, fl.life * 3); fl.g.scale.set(sc, sc * (1 - fl.sq * 1.5), sc); if (fl.life <= 0) { this.root.remove(fl.g); this.flowers.splice(i, 1); } }
    for (const c of this.checks) if (!c.on) for (const p of this.players) if (!p.gunner && Math.hypot(p.x - c.x, p.z - c.z) < c.r && Math.abs(p.y - c.y) < 80 * S) { if (this.host) this.cmd('check', [this.checks.indexOf(c)]); else this.net.send('reach', this.checks.indexOf(c)); break; }
    for (const n of this.npcs) { // people walking somewhere
      const w = n.walk; if (!w) continue;
      const dx = w.x - n.x, dz = w.z - n.z, d = Math.hypot(dx, dz), step = w.sp * dt;
      if (d <= step) { n.x = w.x; n.z = w.z; n.walk = null; n.e.state.act = w.then || 'idle'; n.e.state.vx = 0; if (w.ry !== undefined) n.e.root.rotation.y = w.ry; }
      else { n.x += dx / d * step; n.z += dz / d * step; n.e.root.rotation.y = Math.atan2(dx, dz); n.e.state.act = 'walk'; n.e.state.vx = w.sp; }
      n.y = this.ground(n.x, n.z); n.e.root.position.set(n.x, n.y, n.z); if (n.s) { n.s.dx = n.x - n.s.x; n.s.dz = n.z - n.s.z; n.s.x = n.x; n.s.z = n.z; n.s.y0 = n.y; n.s.y1 = n.y + 30; }
    }
    // the GO button: the nearest thing to talk to or use
    const p0 = this.players.find((p) => !p.gunner);
    let best = null, bd = 1e9, label = '';
    if (p0 && !ui.talking && !ui.open && !this.cam.film && this.frozen <= 0) {
      for (const p of this.players) {
        if (p.gunner) continue;
        for (const n of this.npcs) { if (n.off) continue; const d = Math.hypot(p.x - n.x, p.z - n.z); if (d < n.r && d < bd && Math.abs(p.y - n.y) < 60 * S) { bd = d; best = { n, p }; label = n.prompt; } }
        for (const u of this.uses) { if (!u.on || (u.once && u.used)) continue; const d = Math.hypot(p.x - u.x, p.z - u.z); if (d < u.r && d < bd && Math.abs(p.y - u.y) < 70 * S) { bd = d; best = { u, p }; label = u.prompt; } }
      }
    }
    const key = best ? label + (best.p.i) : '';
    if (key !== this.promptKey) { this.promptKey = key; ui.prompt(best ? (input.touch ? '' : input.names(best.p.i).go + ': ') + label : null); if (input.setGo) input.setGo(best ? label : null); }
    if (best && best.p.pad.goJust) {
      if (best.n) this.host ? this.talkTo(best.n) : this.net.send('talk', best.n.id);
      else if (best.u.sign) { if (this.host) this.app.say([[null, best.u.sign, 'SIGN']]); else ui.toast(best.u.sign, 4); }
      else { best.u.used = true; this.host ? this.emit('use:' + best.u.id) : this.net.send('use', best.u.id); }
    }
    // the arrow to where the story wants you
    const gt = this.guideT;
    if (gt && !ui.talking && !this.cam.film) {
      const pos = typeof gt === 'function' ? gt() : gt;
      if (pos) { V.set(pos[0], pos[1] + (this.robot ? 130 : 44), pos[2]).project(gfx.camera); const behind = V.z > 1; let x = V.x * 0.5 + 0.5, y = -V.y * 0.5 + 0.5; if (behind) { x = 1 - x; y = 1.2; } ui.marker(x, y, true, ''); } else ui.marker(0, 0, false);
    } else ui.marker(0, 0, false);
  }
  takeGem(g) {
    if (g.got) return; g.got = true; g.g.visible = false; sfx('u_gem');
    gfx.burst({ x: g.x, y: g.y, z: g.z }, { n: 8, colors: ['#7fd4ff', '#ffffff'], speed: 50 * this.av.shotScale, life: 0.4, size: 3.5 * this.av.shotScale });
    if (this.host) { this.G.gems++; this.hudKey = ''; if (this.net.active) this.net.send('gem', [g.i, this.G.gems]); } else this.net.send('gotGem', g.i);
  }
  takeItem(it) {
    if (it.got) return;
    if (it.heart && this.G.hearts >= 3) return;
    this.cmd('took', [it.id]);
    if (it.heart) { this.G.hearts = Math.min(3, this.G.hearts + 1); this.hudKey = ''; if (this.net.active) this.net.send('hud', [this.G.hearts, this.G.lives, this.G.gems]); } else this.emit('item:' + it.id);
  }
  async talkTo(n) {
    if (ui.talking || this.talkBusy) return; this.talkBusy = true;
    try {
      const p = this.nearestPlayer(n.x, n.z); if (p) n.e.root.rotation.y = Math.atan2(p.p.x - n.x, p.p.z - n.z);
      await this.emitWait('talk:' + n.id);
      if (n.lines) { const L = typeof n.lines === 'function' ? n.lines(this) : n.lines; if (L && L.length) await this.app.say(L.map((l) => (typeof l === 'string' ? [n.who, l, n.name] : l))); }
      await this.emitWait('talked:' + n.id);
    } finally { this.talkBusy = false; }
  }
  tickEvents() {
    for (const t of this.triggers) {
      if (!t.on || t.done) continue;
      let inside = false;
      const test = (p) => { if (p.gunner || p.y < t.y0 || p.y > t.y1) return; if (t.box) { if (p.x > t.box[0] && p.x < t.box[2] && p.z > t.box[1] && p.z < t.box[3]) inside = true; } else if (Math.hypot(p.x - t.x, p.z - t.z) < t.r) inside = true; };
      this.players.forEach(test); this.remotes.forEach(test);
      if (inside && !t.inside) { if (t.once) t.done = true; this.emit('enter:' + t.id); }
      t.inside = inside;
    }
  }

  // ---- the camera
  /** Between looking over the hero's shoulder and looking out of the hero's eyes. */
  viewChanged() {
    const c = this.cam, p = this.players[0]; if (!p) return;
    if (this.firstPerson) { c.yaw = p.ry; c.pitch = 0.04; c.eye = undefined; ui.toast('FIRST PERSON', 1.4); } else { c.pitch = 0.34; ui.cross(0, 0, false); this.snapCam(); ui.toast('THIRD PERSON', 1.4); }
    sfx('u_select');
  }
  eyes(dt) {
    const c = this.cam, p = this.players[0], y = p.y + p.h * 0.86, cp = Math.cos(c.pitch), G = gfx.camera;
    c.eye = c.eye === undefined || Math.abs(c.eye - y) > 40 ? y : ease(c.eye, y, 22, dt);
    const spd = Math.hypot(p.vx, p.vz); c.bob = p.onFloor && spd > 20 ? (c.bob || 0) + dt * spd * 0.085 : 0;
    G.position.set(p.x, Math.max(c.eye + Math.sin(c.bob) * 0.5, this.hAt(p.x, p.z) + 6), p.z); c.pos.copy(G.position);
    c.tgt.set(p.x + Math.sin(c.yaw) * cp * 60, G.position.y - Math.sin(c.pitch) * 60, p.z + Math.cos(c.yaw) * cp * 60);
    G.lookAt(c.tgt); gfx.focus.set(p.x, p.y + this.av.camH, p.z);
  }
  snapCam() { const c = this.cam; if (this.firstPerson && this.players[0]) { c.eye = undefined; this.eyes(0.016); return; } this.camTarget(c.tgt); this.camGoal(V); c.pos.copy(V); gfx.camera.position.copy(c.pos); gfx.camera.lookAt(c.tgt); gfx.focus.copy(c.tgt); }
  camTarget(out) {
    const ps = this.players.filter((p) => !p.gunner), b = ps.length ? null : this.bodyPos();
    if (b) return out.set(b.x, b.y + this.av.camH, b.z);
    let x = 0, y = 0, z = 0; for (const p of ps) { x += p.x; y += p.y; z += p.z; } const n = ps.length;
    return out.set(x / n, y / n + this.av.camH, z / n);
  }
  camGoal(out) {
    const c = this.cam, ps = this.players.filter((p) => !p.gunner);
    let dist = c.dist; if (ps.length === 2) dist += Math.hypot(ps[0].x - ps[1].x, ps[0].z - ps[1].z) * 0.6;
    const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    out.set(c.tgt.x - Math.sin(c.yaw) * cp * dist, c.tgt.y + sp * dist, c.tgt.z - Math.cos(c.yaw) * cp * dist);
    // do not go under the ground or inside a wall: come closer instead
    let q = 1;
    for (let i = 1; i <= 8; i++) { const t = i / 8, x = c.tgt.x + (out.x - c.tgt.x) * t, y = c.tgt.y + (out.y - c.tgt.y) * t, z = c.tgt.z + (out.z - c.tgt.z) * t; if (y < this.hAt(x, z) + 6 || this.blocked(x, y, z)) { q = Math.max(0.12, (i - 1) / 8); break; } }
    if (q < 1) { out.x = c.tgt.x + (out.x - c.tgt.x) * q; out.z = c.tgt.z + (out.z - c.tgt.z) * q; out.y = Math.max(c.tgt.y + (out.y - c.tgt.y) * q, this.hAt(out.x, out.z) + 8); }
    return out;
  }
  blocked(x, y, z) { for (const s of this.near(x, z, 4, this._n4 || (this._n4 = []))) if (!s.soft && !s.dyn && !s.r && y > s.y0 && y < s.y1 && s.hw > 14 && s.hd > 14 && this.covers(s, x, z, 2)) return true; return false; }
  tickCam(dt, still) {
    const c = this.cam, cam = gfx.camera;
    if (c.film) { // a film shot
      ui.cross(0, 0, false);
      const f = c.film; f.t += dt; const q = f.secs > 0 ? clamp(f.t / f.secs, 0, 1) : 1, e = q * q * (3 - 2 * q);
      cam.position.lerpVectors(f.p0, f.p1, e); V.lerpVectors(f.l0, f.l1, e); cam.lookAt(V); gfx.focus.copy(V);
      if (q >= 1 && f.res) { const r = f.res; f.res = null; r(); }
      return;
    }
    const pad = this.players[0] ? this.players[0].pad : null, two = this.players.length === 2;
    if (!still || this.frozen > 0 || ui.talking) for (const p of this.players) { if (two && p.i === 1 && !this.robot) { c.yaw -= p.pad.lookX * 0.5; continue; } c.yaw -= p.pad.lookX * (two ? 0.5 : 1); c.pitch = clamp(c.pitch + p.pad.lookY, this.firstPerson ? -1.2 : -0.2, 1.25); if (p.pad.lookX || p.pad.lookY) c.auto = 2.5; }
    if (this.firstPerson && this.players[0]) { this.eyes(dt); ui.cross(0, 0, !still, '#ffffff'); return; }
    ui.cross(0, 0, false);
    // with nobody steering it, the camera swings round behind the hero as they run
    c.auto -= dt;
    const p = this.players.find((q) => !q.gunner);
    if (p && c.auto <= 0 && !two) { const sp = Math.hypot(p.vx, p.vz); if (sp > 30) { const want = p.ry, d = angDiff(c.yaw, want); if (Math.abs(d) < 2.5) c.yaw += d * Math.min(1, dt * 0.9); } }
    this.camTarget(V2); c.tgt.x = ease(c.tgt.x, V2.x, 12, dt); c.tgt.z = ease(c.tgt.z, V2.z, 12, dt); c.tgt.y = ease(c.tgt.y, V2.y, 6, dt);
    this.camGoal(V); c.pos.x = ease(c.pos.x, V.x, 10, dt); c.pos.y = ease(c.pos.y, V.y, 10, dt); c.pos.z = ease(c.pos.z, V.z, 10, dt);
    cam.position.copy(c.pos); cam.lookAt(c.tgt); gfx.focus.copy(c.tgt);
    void pad;
  }

  // ---- hearts and friends at the top of the screen
  paintHud(force) {
    const G = this.G, f = this.bossId ? this.ids.get(this.bossId) : null;
    const key = [G.hearts, G.lives, G.gems, this.players.map((p) => p.heroId + p.team).join(), f ? Math.ceil(f.hp / f.maxHp * 50) : '', this.bossName, Math.round(this.waveC * 20), this.waveCool > 0 ? Math.ceil(this.waveCool * 4) : 0, this.players.map((p) => (p.fly > 0 ? Math.ceil(p.fly * 5) : p.flyReady ? 'r' : 'n')).join()].join('|');
    if (!force && key === this.hudKey) return;
    this.hudKey = key;
    ui.hud({ hearts: G.hearts, lives: G.lives, gems: G.gems, stage: this.def.name,
      teams: this.players.map((p) => ({ members: this.teamOf(p), active: Math.max(0, this.teamOf(p).indexOf(p.heroId)), label: this.players.length > 1 ? 'P' + (p.i + 1) : '', color: this.robot ? '#7fe0ff' : (TEAMS[p.team] || TEAMS.justice).color, robot: this.robot })),
      boss: f && !f.dead ? { name: this.bossName || 'BOSS', k: clamp(f.hp / f.maxHp, 0, 1) } : null,
      wave: this.waveC > 0 ? this.waveC : this.waveCool > 0 ? 1 - this.waveCool / WAVE_COOL : 1, jets: this.players.map((p) => (p.fly > 0 ? p.fly / FLY_TIME : p.flyReady ? 1 : 0)) });
  }

  // =========================================================== story plumbing
  on(ev, fn) { let l = this.handlers.get(ev); if (!l) this.handlers.set(ev, l = []); l.push(fn); }
  emit(ev, data) {
    if (ev.startsWith('hit:') && !(this.handlers.get(ev) || []).length && !this.waiters.some((q) => q.ev === ev)) this.missed.add(ev); // nobody asked yet: remembered for whoever asks later
    const l = this.handlers.get(ev); if (l) for (const fn of l.slice()) { try { const r = fn(data); if (r && r.catch) r.catch((e) => { if (e !== STOP) console.error('story handler failed: ' + ev, e); }); } catch (e) { console.error('story handler failed: ' + ev, e); } }
    for (let i = this.waiters.length - 1; i >= 0; i--) { const w = this.waiters[i]; if (w.ev === ev) { this.waiters.splice(i, 1); w.res(data); } }
  }
  async emitWait(ev, data) { const l = this.handlers.get(ev); if (l) for (const fn of l.slice()) await fn(data); for (let i = this.waiters.length - 1; i >= 0; i--) { const w = this.waiters[i]; if (w.ev === ev) { this.waiters.splice(i, 1); w.res(data); } } }
  /** Something the story does to the world: done here and, online, on every other device too. */
  cmd(name, args) { if (this.net.active && this.host) { this.net.send('c', [name, args]); if (KEEP.has(name)) this.log.push([name, args]); } return this.apply(name, args); }
  apply(name, a) {
    const fn = CMDS[name];
    if (!fn) { console.warn('no such command: ' + name); return undefined; }
    try { return fn(this, ...a); } catch (e) { console.error('command failed: ' + name, e); return undefined; }
  }
  posOf(target) {
    if (!target) return null;
    if (Array.isArray(target)) return () => arr3(target, this.ground(target[0], target[target.length - 1]));
    const e = this.ids.get(target) || this.ids.get('model:' + target);
    if (e && e.x !== undefined) return () => (e.dead || e.got ? null : [e.x, e.y ?? this.ground(e.x, e.z), e.z]);
    const o = this.named.get(target);
    if (o) return () => [o.position.x, o.position.y, o.position.z];
    return null;
  }

  // ---- online: these are filled in by netplay.js; alone they do nothing
  sendMe() {} netTick() {} tickRemotes() {}
}

const STOP = { stop: true };

// Everything the story can do to the world, by name (so that it can be passed to the other devices).
const CMDS = {
  show(w, name, on) { const o = w.named.get(name); if (o) o.visible = on; },
  remove(w, name) { const o = w.named.get(name); if (o) { gfx.dropLamps(o); o.removeFromParent(); w.named.delete(name); } const s = w.ids.get(name); if (s && s.hw !== undefined) s.on = false; },
  solid(w, id, on) { const s = w.ids.get(id); if (s) s.on = on; },
  move(w, name, to, secs, ry) {
    const o = w.named.get(name), s = w.ids.get(name); if (!o) return;
    const from = o.position.clone(), r0 = o.rotation.y; let t = 0;
    if (s && s.hw !== undefined && !s.dyn) { s.dyn = true; w.dyn.push(s); }
    const step = (tt, dt) => {
      t += dt; const q = secs > 0 ? clamp(t / secs, 0, 1) : 1, e = q * q * (3 - 2 * q);
      const nx = from.x + (to[0] - from.x) * e, ny = from.y + (to[1] - from.y) * e, nz = from.z + (to[2] - from.z) * e;
      if (s && s.hw !== undefined) { const hh = s.y1 - s.y0; s.dx = nx - s.x; s.dy = ny - s.y0; s.dz = nz - s.z; s.x = nx; s.z = nz; s.y0 = ny; s.y1 = ny + hh; }
      o.position.set(nx, ny, nz); if (ry !== undefined && ry !== null) o.rotation.y = r0 + (ry - r0) * e;
      if (q >= 1) { w.ticks.splice(w.ticks.indexOf(step), 1); if (s) { s.dx = s.dy = s.dz = 0; } }
    };
    w.ticks.push(step);
  },
  act(w, id, act, extra) { const n = w.ids.get(id), e = n && n.e ? n.e : w.ids.get('model:' + id); if (e) { e.state.act = act; if (extra) Object.assign(e.state, extra); } },
  npcTo(w, id, x, z, secs, then, ry) { const n = w.ids.get(id); if (n) n.walk = { x, z, sp: Math.hypot(x - n.x, z - n.z) / Math.max(0.1, secs), then, ry }; },
  npcAt(w, id, x, y, z, ry) { const n = w.ids.get(id); if (!n) return; n.x = x; n.y = y; n.z = z; n.e.root.position.set(x, y, z); if (ry !== undefined && ry !== null) n.e.root.rotation.y = ry; if (n.s) { n.s.x = x; n.s.z = z; n.s.y0 = y; n.s.y1 = y + 30; } },
  npcOff(w, id, off) { const n = w.ids.get(id); if (n) { n.off = off; } },
  lines(w, id, lines) { const n = w.ids.get(id); if (n) n.lines = lines; },
  guide(w, text, target) { ui.guide(text || null); w.guideT = w.posOf(target); },
  toast(w, text, secs) { ui.toast(text, secs || 2.6); },
  banner(w, a, b, secs) { ui.banner(a, b || '', secs || 3); },
  sfx(w, n) { sfx(n); },
  music(w, n) { try { n ? Chip.play(n) : Chip.stop(); } catch (e) { /* no such tune */ } },
  look(w, look, secs) { gfx.setLook(look, secs ?? 1.5); },
  shake(w, a, secs) { gfx.shake(a, secs); },
  flash(w, p, color, strength, reach, secs) { gfx.flash(p[0], p[1], p[2], color, strength, reach, secs); },
  burst(w, p, o) { gfx.burst(p, o); },
  ring(w, x, y, z, r, color) { w.ring(x, y, z, r, color); },
  freeze(w, on) { w.frozen += on ? 1 : -1; if (w.frozen < 0) w.frozen = 0; },
  tele(w, x, y, z, yaw) { w.placeTeam(x, y, z, yaw ?? 0); if (yaw !== undefined && yaw !== null) w.cam.yaw = yaw; w.snapCam(); },
  cam(w, pos, look, secs) {
    const c = gfx.camera, f = w.cam.film, l0 = f ? f.l1.clone() : w.cam.tgt.clone();
    w.cam.film = { p0: c.position.clone(), p1: new THREE.Vector3(...pos), l0, l1: new THREE.Vector3(...look), secs: secs || 0, t: 0, res: null };
    w.players.forEach((p) => { p.vx = p.vz = 0; });
  },
  camBack(w) { w.cam.film = null; w.snapCam(); },
  boss(w, id, name) { w.bossId = id; w.bossName = name; w.hudKey = ''; },
  team(w, heroes, leagues) { w.G.heroes = heroes; w.G.leagues = leagues; for (const p of w.players) { if (!w.robot) { if (!w.teamOf(p).includes(p.heroId)) w.setHero(p, w.teamOf(p)[0] || 'inferno', true); w.makeFollowers(p); } } w.hudKey = ''; },
  foe(w, kind, x, z, o) { return w.foe(kind, x, z, o); },
  foeSet(w, id, o) { const f = w.ids.get(id); if (f) Object.assign(f, o); },
  foeGone(w, id) { const f = w.ids.get(id); if (f) w.killFoe(f, true); },
  foeShot(w, x, y, z, vx, vy, vz, model, r, color, life, s, dmg) { w.spawnShot({ hostile: true, x, y, z, vx, vy, vz, model, r, color, life, s, dmg }); },
  slam(w, x, y, z, r, dmg) { for (const p of w.players) if (!p.gunner && p.invuln <= 0 && Math.hypot(p.x - x, p.z - z) < r + p.r && Math.abs(p.y - y) < 50 * w.av.shotScale) w.hurt(p, x, z, dmg); },
  gemAt(w, x, y, z) { w.gem(x, y, z); },
  took(w, id) { const it = w.ids.get(id); if (!it || it.got) return; it.got = true; it.g.visible = false; sfx(it.heart ? 'u_heart' : 'u_checkpoint'); gfx.burst({ x: it.x, y: it.y, z: it.z }, { n: 18, colors: ['#ff6fa8', '#ffffff', '#ffe14d'], speed: 80, life: 0.6, size: 5 }); },
  check(w, i) { const c = w.checks[i]; if (!c || c.on) return; w.checks.forEach((q) => { q.on = false; q.e.state.frame = 0; }); c.on = true; c.e.state.frame = 1; c.e.state.act = 'cheer'; w.check = { x: c.x, y: c.y, z: c.z, yaw: c.yaw ?? w.cam.yaw }; sfx('u_checkpoint'); ui.toast('CHECKPOINT!', 1.6); gfx.burst({ x: c.x, y: c.y + 30, z: c.z }, { n: 24, colors: ['#ffe14d', '#ffffff'], speed: 90, life: 0.7, size: 5, up: 40 }); },
  respawn(w) { const c = w.check; w.placeTeam(c.x, c.y, c.z, c.yaw); w.cam.yaw = c.yaw; w.snapCam(); w.players.forEach((p) => { p.invuln = 2.2; }); w.hudKey = ''; ui.toast('TRY AGAIN!', 1.6); ui.fade(1, 0).then(() => ui.fade(0, 0.5)); if (w.def.onRespawn) w.def.onRespawn(w); },
  over(w) { w.over = true; if (w.host) w.app.gameOver(); },
  done(w, next) { if (w.ended || w.won) return; w.won = true; w.players.forEach((p) => { p.cheer = 9; }); sfx('u_win'); w.app.stageDone(next); },
  flag(w, name, value) { w.G.flags[name] = value; },
  launch(w, colors) { w.launching = { colors }; w.players.forEach((p) => { p.vy = 40; }); sfx('u_jet'); gfx.shake(5 * w.av.shotScale, 1.2); },
  hazard(w, id, on) { const h = w.ids.get(id); if (h) h.on = on; },
  on(w, id, on) { const e = w.ids.get(id); if (e) e.on = on; },
  plat(w, id, moving) { const p = w.plats.find((q) => q.s.id === id); if (p) p.moving = moving; },
  state(w, name, o) { const e = w.ids.get('model:' + name); if (e) Object.assign(e.state, o); },
  custom(w, name, args) { const fn = w.def.cmds && w.def.cmds[name]; if (fn) fn(w, ...(args || [])); },
};
/** The commands a player who joins late must be told again. */
const KEEP = new Set(['show', 'remove', 'solid', 'move', 'act', 'npcAt', 'npcOff', 'lines', 'guide', 'look', 'boss', 'team', 'foe', 'foeSet', 'foeGone', 'gemAt', 'took', 'check', 'flag', 'hazard', 'on', 'plat', 'state', 'custom', 'music']);
export { CMDS, STOP, KEEP, sfx, angDiff };

/** The story's own handle on the world (see the top of this file). */
function makeScript(w) {
  // a target that was hit before the story asked for it still counts, so nobody can get stuck by being too quick
  const early = (ev) => w.missed.delete(ev); // (true only once: a story that asks in a loop must not be answered for ever)
  const sc = {
    w, G: w.G,
    wait: (secs) => new Promise((res, rej) => { w.after(secs, res); w.waiters.push({ ev: '#never' + Math.random(), res, rej }); }),
    until: (fn) => new Promise((res, rej) => { const tick = () => { if (w.ended) return; if (fn()) { w.ticks.splice(w.ticks.indexOf(tick), 1); res(); } }; w.ticks.push(tick); w.waiters.push({ ev: '#never' + Math.random(), res, rej }); }),
    event: (ev) => (early(ev) ? Promise.resolve() : new Promise((res, rej) => w.waiters.push({ ev, res, rej }))),
    on: (ev, fn) => { w.on(ev, fn); if (early(ev)) w.after(0.01, () => fn({ kind: 'early' })); },
    async say(lines) {
      if (w.ended) throw STOP;
      await w.app.say(lines);
      if (w.ended) throw STOP;
    },
    guide: (text, target) => w.cmd('guide', [text, target ?? null]),
    toast: (t, secs) => w.cmd('toast', [t, secs]), banner: (a, b, secs) => w.cmd('banner', [a, b, secs]), sfx: (n) => w.cmd('sfx', [n]), music: (n) => w.cmd('music', [n]),
    look: (l, secs) => w.cmd('look', [l, secs]), shake: (a, s) => w.cmd('shake', [a, s]), flash: (p, c, st, r, s) => w.cmd('flash', [p, c, st, r, s]), burst: (p, o) => w.cmd('burst', [p, o]), ring: (x, y, z, r, c) => w.cmd('ring', [x, y, z, r, c]),
    show: (n, on = true) => w.cmd('show', [n, on]), remove: (n) => w.cmd('remove', [n]), solid: (id, on) => w.cmd('solid', [id, on]),
    move: (n, to, secs, o = {}) => { w.cmd('move', [n, to, secs, o.ry ?? null]); return sc.wait(secs); },
    act: (id, act, extra) => w.cmd('act', [id, act, extra || null]), state: (name, o) => w.cmd('state', [name, o]),
    npcTo: (id, to, secs, o = {}) => { w.cmd('npcTo', [id, to[0], to[to.length - 1], secs, o.then || 'idle', o.ry]); return sc.wait(secs); },
    npcAt: (id, at, ry) => w.cmd('npcAt', [id, at[0], at[1], at[2], ry ?? null]), npcTurn: (id, ry) => { const n = w.ids.get(id); if (n) w.cmd('npcAt', [id, n.x, n.y, n.z, ry]); }, npcOff: (id, off = true) => w.cmd('npcOff', [id, off]),
    lines: (id, lines) => w.cmd('lines', [id, lines]),
    foe: (kind, x, z, o = {}) => { const id = o.id || 'f' + (w.fid++); const { brain, ...rest } = o; const f = w.cmd('foe', [kind, x, z, { ...rest, id }]); if (f && brain) f.brain = brain; return f; },
    foes: (group) => w.foes.filter((f) => !f.dead && (!group || f.group === group)).length,
    boss: (id, name) => w.cmd('boss', [id, name]),
    cam: (o) => new Promise((res, rej) => { w.cmd('cam', [o.pos, o.look, o.secs || 0]); const f = w.cam.film; w.waiters.push({ ev: '#never' + Math.random(), res, rej }); const fin = () => (o.hold ? w.after(o.hold, res) : res()); if (!o.secs) fin(); else f.res = fin; }),
    camBack: () => w.cmd('camBack', []),
    freeze: (on = true) => w.cmd('freeze', [on]),
    tele: (x, y, z, yaw) => w.cmd('tele', [x, y, z, yaw ?? null]),
    team: (heroes) => w.cmd('team', [heroes, w.G.leagues]),
    league: (id) => { if (!w.G.leagues.includes(id)) w.cmd('team', [[...new Set([...w.G.heroes, ...TEAMS[id].members])], [...w.G.leagues, id]]); },
    set: (n, v) => w.cmd('flag', [n, v]), get: (n) => w.G.flags[n],
    hazard: (id, on) => w.cmd('hazard', [id, on]), enable: (id, on = true) => w.cmd('on', [id, on]), plat: (id, moving) => w.cmd('plat', [id, moving]),
    custom: (name, ...args) => w.cmd('custom', [name, args]),
    launch: (colors) => w.cmd('launch', [colors || null]),
    done: (next) => w.cmd('done', [next || null]),
  };
  return sc;
}
