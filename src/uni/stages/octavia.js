// OCTAVIA: the big fight. THE JUSTICE TITAN against the giant lady monster, on THE SHATTERED MOON in front of her face.
// Three rounds (her tentacles, her eye, her rage), then she swats the Titan clean out of the universe.
//
// How it is put together:
//   - Octavia herself is in the backdrop (far away, never nearer). Her eye is hit through a target ('eye', needs the Firebird)
//     that every device keeps on the line from the robot to the eye, too far for blasters and missiles.
//   - Her four tentacles are foes with their own little machine (tickArm, host only). A tentacle's place in the world is
//     fixed (its pool at the rim); the foe's own x, y, z follow its HEAD, so that aiming, missiles, stomps and the team
//     wave all go for the face. Every device puts the model back on its pool each frame, and draws the red stripe from
//     the act and the turn (ry) that the engine sends along.
//   - Anything else that must look the same everywhere goes through the custom command 'oc' (it sets values of w.oc).
import { gfx } from '../gfx.js';
import { ui } from '../ui.js';

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const S = 2.6, R = 700, RB = 610, SL = 258 * S, SW = 56 * S; // the arms' size; the arena; where the pools are; a slam's length and width
const ARM_ANG = [45, 135, 225, 315];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

const INKS = {
  inkling: { s: 3, def: { model: 'inkling', r: 10, h: 20, hp: 6, speed: 115, move: 'walk', attack: 'touch', sight: 900, stomp: true, gems: 1 } },
  inkbat: { s: 3, def: { model: 'inkbat', r: 12, h: 16, hp: 4, speed: 135, move: 'fly', flyH: 30, attack: 'touch', sight: 900, stomp: true, gems: 1 } },
  inkbrute: { s: 2, def: { model: 'inkbrute', r: 22, h: 44, hp: 22, speed: 85, move: 'walk', attack: 'slam', cool: 2.6, sight: 900, stomp: true, gems: 3 } },
};
const SPACE = { sky: ['#05030f', '#1a0f3a', '#2a1450'], fog: ['#140a30', 4000, 42000], sun: { dir: [-0.35, 0.62, -0.7], color: '#fff0dc', power: 2.7, disc: 0 }, amb: { sky: '#8f7fe0', ground: '#3a2a6a', power: 1.0 }, rim: { color: '#2fe6d2', power: 1.1 }, stars: 1, shadow: 900 };
const RAGE = { sky: ['#12020f', '#4a0f2e', '#5a1420'], fog: ['#2a0818', 4000, 42000], sun: { dir: [-0.35, 0.62, -0.7], color: '#ffd0b0', power: 2.6, disc: 0 }, amb: { sky: '#e07f9a', ground: '#4a1a3a', power: 1.0 }, rim: { color: '#ff5a3c', power: 1.3 }, stars: 0.8, shadow: 900 };
const EVIL = { sky: ['#140106', '#5a0c18', '#200308'], fog: ['#3a0810', 500, 3600], sun: { dir: [0.3, 0.5, 0.6], color: '#ff9a7a', power: 2.2, disc: 0 }, amb: { sky: '#c0506a', ground: '#3a0a1a', power: 1.0 }, rim: { color: '#ff3a4a', power: 1.2 }, stars: 0.6, shadow: 900 };
const FLING = { x: 50, y: 300, z: 280 };  // where the Titan hovers when the last tentacle swats it (its head sweeps by up there)
const SWAT = { x: -330, z: 150, ry: 1.6 }; // where that tentacle comes up, and which way it faces

/** A floating piece of moon: flat on top (y = 0), ragged underneath. */
function rock(THREE, r, thick, seed, top = '#9289bd', deep = '#3d3566') {
  const n = Math.max(3, Math.round(r / 55)), prof = [[0.01, -thick * 3.3], [r * 0.36, -thick * 2.8], [r * 0.7, -thick * 1.9], [r * 0.93, -thick * 0.9], [r, -thick * 0.25]];
  for (let i = n; i >= 0; i--) prof.push([Math.max(0.01, (r * i) / n), 0]);
  const g = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p[0], p[1])), r > 300 ? 48 : 22);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), c2 = new THREE.Color();
  const h = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233 + seed * 3.7) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(x, z), q = Math.round((a / TAU) * 48);
    if (y < -1) { const k = 1 + (h(q, Math.round(y)) - 0.5) * 0.3; x *= k; z *= k; p.setXYZ(i, x, y, z); c.set(deep).lerp(c2.set('#7a6fb0'), clamp(1 + y / (thick * 1.2), 0, 1) * 0.7).multiplyScalar(0.8 + 0.4 * h(q, y)); }
    else c.set(top).multiplyScalar(0.82 + 0.3 * h(Math.round(x / 40), Math.round(z / 40))).lerp(c2.set('#c9c2ea'), h(Math.round(x / 90) + 5, Math.round(z / 90)) * 0.25);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  return m;
}

export default {
  id: 'octavia', name: 'OCTAVIA', sub: 'THE SHATTERED MOON', kind: 'walk', avatar: 'robot', music: 'uni_octavia', quiet: true,
  look: SPACE,
  av: { camDist: 460, camH: 96 },
  cmds: {
    oc(w, o) { Object.assign(w.oc, o); },
    ohit(w) { const oc = w.oc; oc.hit++; gfx.shake(10, 0.7); try { w.apply('sfx', ['u_explode']); } catch (e) { /* fine */ } oc.boom = 0.6; },
    heart(w, x, y, z) { w.heart(x, y, z); },
    pitch(w, v) { w.cam.pitch = v; },
  },
  onRespawn(w) {
    if (!w.host || !w.oc) return;
    w.oc.host.rain.length = 0;
    for (const A of w.oc.arms) if (A.mode === 'wait' || A.mode === 'rise' || A.mode === 'aim' || A.mode === 'wind') w.oc.retire(A);
  },

  build(b) {
    const k = b.k, THREE = b.THREE, V = new THREE.Vector3();
    const oc = b.oc = { lidG: 0.75, lid: 0.75, oact: 'idle', rage: 0, rageV: 0, leanG: 0, lean: 0, leaveG: 0, leave: 0, gaze: 0, fov: 50, hit: 0, boom: 0, gone: false, warp: 0, arms: [], host: { rain: [], fling: null, tumble: false, bar: 1000, base: 1000, span: 0 } };
    b.spawn = [0, 0, -330]; b.spawnYaw = 0; b.killY = -300; b.bounds = [-1500, -1500, 1500, 1500];
    b.cam.pitch = 0.18;

    // ---------------------------------------------------------------- the shattered moon
    b.add(rock(THREE, R, 60, 1));
    b.solid(null, { at: [0, -60, 0], size: [1, 60, 1], r: R });
    const bt = b.batch(0, 0);
    for (const [x, z, r] of [[-180, 120, 90], [260, -60, 70], [60, 330, 60], [-380, -250, 80], [330, 300, 50], [-80, -470, 64], [470, -330, 56], [-470, 250, 60], [0, 0, 120]]) {
      bt.add(k.cyl(r, r, 0.8, '#5d558c', { at: [x, 0.5, z], seg: 28, rough: 1 }), k.torus(r, 5, '#b9b0e0', { rot: [Math.PI / 2, 0, 0], at: [x, 0.6, z] }));
    }
    // pillars near the rim (cover from the ink rain), low walls, rubble, glowing crystals
    for (const d of [20, 110, 200, 290]) {
      const a = d * DEG, x = Math.sin(a) * 600, z = Math.cos(a) * 600;
      b.prop(k.grp({}, k.cyl(30, 36, 170, '#7d74ab', { at: [0, 85, 0], seg: 9, rough: 1 }), k.cyl(40, 34, 16, '#a59cd0', { at: [0, 176, 0], seg: 9 }), k.cyl(42, 46, 14, '#665e93', { at: [0, 7, 0], seg: 9 })), { at: [x, 0, z], ry: a });
      b.solid(null, { at: [x, 0, z], size: [1, 184, 1], r: 36 });
    }
    for (const d of [0, 90, 180, 270]) { const a = d * DEG; b.box(170, 26, 34, '#7d74ab', { at: [Math.sin(a) * 250, 0, Math.cos(a) * 250], yaw: a, r: 6, rough: 1 }); }
    for (let i = 0; i < 26; i++) {
      const a = b.rnd() * TAU, r = 640 + b.rnd() * 50, s = 10 + b.rnd() * 22, x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (ARM_ANG.some((q) => Math.abs(angDiff(a, q * DEG)) < 0.2) || Math.abs(Math.sin(a)) > 0.985) continue;
      if (i % 3) bt.add(k.ball(s, i % 2 ? '#7a71a8' : '#5d558c', { at: [x, s * 0.4, z], s: [1, 0.7, 1.2], seg: 7, rough: 1 }));
      else bt.add(k.cone(s * 0.5, s * 2.4, '#2fe6d2', { at: [x, s * 1.2, z], glow: 1.5, seg: 5, rot: [b.rnd() * 0.4 - 0.2, 0, b.rnd() * 0.4 - 0.2] }));
    }
    b.lamp('#2fe6d2', 0.8, 380, [0, 120, 660]); b.lamp('#c05cff', 0.8, 380, [0, 120, -660]);
    // the smaller pieces around it: north and south by a jump, east and west by a bridge of rubble (those two drift in round 3)
    const isle = (x, z, r, y, seed) => { const m = rock(THREE, r, 34, seed, '#a097cc'); m.position.set(x, y, z); b.add(m); b.solid(null, { at: [x, y - 40, z], size: [1, 40, 1], r }); };
    isle(0, 985, 160, 34, 2); isle(0, -985, 160, -14, 3); isle(690, 760, 90, 20, 4); isle(-690, -760, 90, 20, 5);
    for (const sx of [-1, 1]) {
      const obj = k.grp({}, k.box(250, 50, 250, '#8f86b8', { at: [0, 25, 0], r: 22, rough: 1 }), k.cone(120, 150, '#4a4270', { at: [0, -74, 0], rot: [Math.PI, 0, 0], seg: 7, rough: 1 }), k.ball(26, '#6a6198', { at: [70, 56, -60], s: [1, 0.6, 1], seg: 7 }), k.cone(12, 52, '#2fe6d2', { at: [-80, 74, 70], glow: 1.5, seg: 5 }));
      b.platform({ at: [sx * 930, -50, 0], size: [250, 50, 250], to: [sx * 1190, -50, 0], secs: 5, wait: 1.5, id: sx > 0 ? 'isleE' : 'isleW', obj, moving: false });
      b.box(118, 14, 76, '#6a6198', { at: [sx * 752, -14, 0], id: sx > 0 ? 'bridgeE' : 'bridgeW', r: 5, rough: 1 });
      b.gemRing(sx * 930, 46, 0, 70, 6);
    }
    // drifting crumbs of moon all around, so that the world never just stops
    for (let i = 0; i < 46; i++) {
      const a = b.rnd() * TAU, r = 1500 + b.rnd() * 2600, s = 30 + b.rnd() * 110, y = -700 + b.rnd() * 1300;
      b.prop(k.ball(s, ['#6a6198', '#4a4270', '#8f86b8'][i % 3], { s: [1, 0.55 + b.rnd() * 0.4, 0.8 + b.rnd() * 0.5], seg: 6, rough: 1 }), { at: [Math.sin(a) * r, y, Math.cos(a) * r], ry: b.rnd() * TAU });
    }
    b.gemRing(0, 46, 0, 340, 20); b.gemRing(0, 46, 0, 520, 22); b.gemLine([0, 46, -290], [0, 46, -60], 5);
    b.gemRing(0, 82, 985, 80, 6); b.gemRing(0, 34, -985, 80, 6); b.gem(690, 68, 760); b.gem(-690, 68, -760);
    b.heart(0, 84, 985); b.heart(0, 36, -985); b.heart(690, 70, 800); b.heart(-690, 70, -800);
    b.checkpoint(-150, -560, { yaw: 0 }); b.checkpoint(-330, -470, { yaw: 0 }); b.checkpoint(330, -470, { yaw: 0 });

    // ---------------------------------------------------------------- Octavia, filling the sky
    const om = b.MODELS.octavia_body.make(k, {}), info = b.MODELS.octavia_body.info, og = k.grp({}, om.root), ost = { act: 'idle', t: 0, lid: 0.75, look: [0.8, 0.5], rage: 0, hit: 0 };
    og.rotation.y = Math.PI; b.far(og);
    b.far(k.ball(700, '#c8764a', { at: [-9000, 4200, -7000], rough: 1 })); b.far(k.torus(1150, 60, '#e8c89a', { at: [-9000, 4200, -7000], rot: [1.2, 0.3, 0] }));
    b.far(k.ball(420, '#4aa8c8', { at: [8000, 2500, -9000], rough: 1 })); b.far(k.ball(260, '#d8d0f0', { at: [5200, 5200, -6000], rough: 1 }));
    // the bar at the top is hers: a foe nobody can see or hit, whose health the story moves
    const bar = b.foe('octavia_bar', 0, 0, { id: 'octavia', y: -6000, hp: 1000, def: { model: 'octavia_none', r: 1, h: 1, hp: 1000, speed: 0, move: 'still', attack: 'none', boss: true, gems: 0, stomp: false } });
    bar.asleep = true; bar.harmless = true; bar.m.root.visible = false;
    // her eye, as the Firebird sees it
    const eyeT = b.target('eye', { at: [0, 300, 1600], r: 400, needs: 'firebird', once: false }); eyeT.on = false;

    // ---------------------------------------------------------------- her tentacles
    const armBrain = (f) => f.data.act;
    ARM_ANG.forEach((d, i) => {
      const a = d * DEG, bx = Math.sin(a) * RB, bz = Math.cos(a) * RB, inw = Math.atan2(-bx, -bz);
      const A = { i, id: 'arm' + i, bx, bz, inw, mode: 'off', act: 'hide', t: 0, down: false, out: false, look: [0, 0, 0], hitDone: false };
      const f = A.f = b.foe('octavia_arm', bx, bz, { id: A.id, y: 0, s: S, ry: inw, brain: armBrain, data: A, def: { model: 'octavia_arm', r: 30, h: 30, hp: 80, speed: 0, move: 'still', attack: 'none', sight: 0, stomp: false, gems: 0, boss: true } });
      f.harmless = true; f.pinned = true; f.shield = true; f.asleep = true; f.sleepAct = 'hide'; f.state.act = 'hide'; f.state.look = A.look;
      f.core = { part: f.parts.head, r: 96 };
      f.onHit = (ff, dmg, o) => { if (o.P && o.P.kind === 'stomp') ff.hp -= 8; if (ff.hp <= 0) { ff.hp = 1; A.down = true; } };
      A.stripe = k.grp({ at: [bx, 0, bz] }, k.sheet(SW, SL, '#ff2a3a', { glow: 1.7, opacity: 0.5, rot: [-Math.PI / 2, 0, 0], at: [0, 3, SL / 2] }), k.sheet(SW * 0.5, SL * 0.96, '#ffd0a0', { glow: 2.2, opacity: 0.5, rot: [-Math.PI / 2, 0, 0], at: [0, 4, SL / 2] }));
      A.stripe.visible = false; b.add(A.stripe);
      oc.arms.push(A);
    });
    const swatter = b.model('octavia_arm', { at: [SWAT.x, 0, SWAT.z], ry: SWAT.ry, s: S, act: 'hide', name: 'swatter' }); swatter.always = true;
    // rings on the ground where ink is about to land
    const rings = []; for (let i = 0; i < 14; i++) { const r = k.grp({}, k.torus(62, 5, '#ff2a3a', { glow: 2.2, rot: [Math.PI / 2, 0, 0] }), k.cyl(56, 56, 0.6, '#ff2a3a', { glow: 1.2, opacity: 0.3, seg: 20 })); r.visible = false; b.add(r); rings.push(r); }

    // ---------------------------------------------------------------- the tentacles' machine (host only)
    const H = oc.host, fx = (name, args) => b.cmd(name, args);
    const set = (A, mode, act) => { A.mode = mode; A.t = 0; if (act) A.act = act; };
    const aimYaw = (A) => {
      const p = b.bodyPos(), l = Math.hypot(p.x, p.z), q = l > 600 ? 600 / l : 1;
      return A.inw + clamp(angDiff(A.inw, Math.atan2(p.x * q - A.bx, p.z * q - A.bz) + A.off), -1.05, 1.05);
    };
    oc.go = (A, o = {}) => { A.delay = o.delay || 0; A.aimT = o.aim ?? 1; A.windT = o.wind ?? 1.6; A.stuckT = o.stuck ?? 5.5; A.off = o.off || 0; A.down = false; A.hitDone = false; set(A, 'wait'); };
    oc.retire = (A) => { if (A.mode === 'off' || A.mode === 'out') return; A.f.shield = true; if (A.mode === 'wait') { A.mode = 'off'; return; } set(A, 'out', 'retreat'); };
    const tickArm = (A, dt) => {
      const f = A.f; A.t += dt;
      if (A.mode === 'off') return;
      if (A.down && A.mode !== 'sulk' && A.mode !== 'out' && A.mode !== 'wait') { A.out = true; f.shield = true; set(A, 'sulk', 'roar'); fx('sfx', ['u_boss_down']); fx('shake', [5, 0.4]); b.emit('armdown', A); }
      switch (A.mode) {
        case 'wait': if (A.t >= A.delay) { f.asleep = false; f.shield = true; f.ry = aimYaw(A); set(A, 'rise', 'rise'); fx('sfx', ['u_portal']); } break;
        case 'rise': f.ry += angDiff(f.ry, aimYaw(A)) * Math.min(1, dt * 3); if (A.t >= 1) set(A, 'aim', 'idle'); break;
        case 'aim': f.ry += angDiff(f.ry, aimYaw(A)) * Math.min(1, dt * 3); if (A.t >= A.aimT) { set(A, 'wind', 'windup'); fx('sfx', ['u_alarm']); } break;
        case 'wind': if (A.t < A.windT * 0.55) f.ry += angDiff(f.ry, aimYaw(A)) * Math.min(1, dt * 2.2); if (A.t >= A.windT) set(A, 'slam', 'slam'); break;
        case 'slam':
          if (A.t >= 0.2 && !A.hitDone) {
            A.hitDone = true;
            const sn = Math.sin(f.ry), cs = Math.cos(f.ry);
            fx('shake', [9, 0.5]); fx('sfx', ['u_stomp']);
            for (let q = 0.2; q <= 1; q += 0.2) fx('burst', [[A.bx + sn * SL * q, 8, A.bz + cs * SL * q], { n: 12, color: '#d8d0f0', speed: 170, life: 0.7, size: 12, up: 60 }]);
            for (const p of b.players) {
              if (p.gunner) continue;
              const dx = p.x - A.bx, dz = p.z - A.bz, along = dx * sn + dz * cs, side = dx * cs - dz * sn;
              if (along > -40 && along < SL + 50 && Math.abs(side) < SW / 2 + p.r * 0.7 && p.y < 110) b.hurt(p, A.bx + sn * along, A.bz + cs * along, 1);
            }
          }
          if (A.t >= 0.32) { set(A, 'stuck', 'stuck'); f.shield = false; }
          break;
        case 'stuck': if (A.t >= A.stuckT) { f.shield = true; set(A, 'out', 'retreat'); } break;
        case 'sulk': if (A.t >= 1.1) set(A, 'out', 'retreat'); break;
        case 'out': if (A.t >= 1) { f.asleep = true; A.act = 'hide'; A.mode = 'off'; } break;
        default: break;
      }
    };

    // ---------------------------------------------------------------- every frame, on every device
    const D = new THREE.Vector3(0, 0.1, 1);
    b.tick((t, dt) => {
      const body = b.bodyPos(), cam = gfx.camera;
      const still = ui.talking || ui.open || b.frozen > 0 || !!b.cam.film || b.over;
      // ---- Octavia
      oc.lid = ease(oc.lid, oc.lidG, 5, dt); oc.lean = ease(oc.lean, oc.leanG, 1.1, dt); oc.leave = ease(oc.leave, oc.leaveG, 0.55, dt); oc.rageV = ease(oc.rageV, oc.rage, 1.5, dt);
      const sc = (10 + 2.6 * oc.lean) * (1 - 0.86 * oc.leave), zb = 9000 + oc.leave * 7000, ez = zb - info.eyeAt[2] * sc;
      og.scale.setScalar(sc); og.position.set(oc.leave * 2600, ez * Math.tan((7 + 2 * oc.lean + 9 * oc.leave) * DEG) - info.eyeAt[1] * sc, zb); og.visible = !oc.gone;
      ost.t = t; ost.act = oc.oact; ost.lid = oc.lid; ost.rage = oc.rageV; ost.hit = oc.hit;
      if (oc.gaze) { ost.look[0] = clamp(-body.x / 800, -1, 1); ost.look[1] = -0.45 - clamp(body.z / 2000, -0.3, 0.3); } else { ost.look[0] = 0.85; ost.look[1] = 0.45; }
      if (!oc.gone) om.update(ost, dt);
      // ---- where the Firebird has to go to hit her eye: a point on the line from the robot to the eye
      om.parts.eye.getWorldPosition(V); V.sub(gfx.backdrop.position); const el = V.length() || 1; D.copy(V).multiplyScalar(1 / el);
      eyeT.x = body.x + D.x * 1700; eyeT.y = body.y + 95 + D.y * 1700; eyeT.z = body.z + D.z * 1700; eyeT.r = Math.max(260, (1700 * info.eyeR * sc * 1.12) / el);
      if (oc.boom > 0) { // the Firebird goes off in her eye
        oc.boom -= dt;
        gfx.burst([cam.position.x + D.x * 2600 + (Math.random() - 0.5) * 700, cam.position.y + D.y * 2600 + (Math.random() - 0.5) * 700, cam.position.z + D.z * 2600], { n: 8, colors: ['#ff7a1c', '#ffe14d', '#ffffff'], speed: 900, life: 0.8, size: 150 });
      }
      // ---- the tentacles
      for (const A of oc.arms) {
        const f = A.f; if (f.dead) continue;
        if (b.host) { if (!still) tickArm(A, dt); } else f.asleep = f.state.act === 'hide';
        f.g.position.set(A.bx, 0, A.bz); f.g.rotation.y = f.ry;
        const sn = Math.sin(f.ry), cs = Math.cos(f.ry), dx = body.x - A.bx, dz = body.z - A.bz;
        A.look[0] = (dx * cs - dz * sn) / S; A.look[1] = (body.y + 60) / S; A.look[2] = (dx * sn + dz * cs) / S;
        f.state.rage = oc.rageV;
        const act = f.state.act, warn = act === 'windup' || act === 'slam';
        A.stripe.visible = warn; if (warn) { A.stripe.rotation.y = f.ry; A.stripe.scale.x = 0.9 + 0.1 * Math.sin(t * 18); }
        if (b.host) { // the foe itself is where its head is
          if (f.asleep) { f.x = A.bx; f.y = 0; f.z = A.bz; } else { f.parts.skull.getWorldPosition(V); f.x = V.x; f.y = Math.max(0, V.y - 39); f.z = V.z; }
        }
      }
      // ---- rings under falling ink
      let ri = 0;
      for (const s of b.shots) if (s.hostile && s.vy < -100 && s.y > 0 && ri < rings.length) { const tt = -s.y / s.vy, r = rings[ri++]; r.visible = true; r.position.set(s.x + s.vx * tt, 2.5, s.z + s.vz * tt); r.scale.setScalar(0.7 + 0.3 * Math.abs(Math.sin(t * 12))); }
      for (; ri < rings.length; ri++) rings[ri].visible = false;
      // ---- the camera's zoom, and stars streaming by on the way out of the universe
      if (Math.abs(cam.fov - oc.fov) > 0.05) { cam.fov = ease(cam.fov, oc.fov, 3, dt); cam.updateProjectionMatrix(); }
      if (oc.warp) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, r = 200 + Math.random() * 500; gfx.burst([body.x + Math.cos(a) * r, body.y + Math.sin(a) * r, body.z + 900], { n: 1, colors: ['#ffffff', '#ff9a7a', '#ffd0d0'], speed: 1500, dir: [0, 0, -1], spread: 0.02, life: 1.1, size: 14, drag: 0 }); }
      if (!b.host) return;
      // ---- host only: the ink rain, her health bar, the Titan being knocked away
      for (let i = H.rain.length - 1; i >= 0; i--) {
        if (b.t < H.rain[i]) continue;
        H.rain.splice(i, 1);
        if (still) continue;
        const a = Math.random() * TAU, r = Math.random() * 250, l0 = Math.hypot(body.x, body.z), q = l0 > 640 ? 640 / l0 : 1, x = body.x * q + Math.cos(a) * r, z = body.z * q + Math.sin(a) * r;
        fx('foeShot', [x, 660, z + 380, 0, -440, -253, 'shot_ink', 34, '#7a3cff', 1.6, 3, 1]);
      }
      if (H.span) { let fr = 0; for (const A of oc.arms) fr += A.out ? 1 : 1 - clamp(A.f.hp / A.f.maxHp, 0, 1); H.bar = H.base - H.span * (fr / oc.arms.length); }
      if (Math.abs(bar.hp - H.bar) >= 4 || (H.bar <= 0 && bar.hp > 0)) { bar.hp = Math.max(0, H.bar); b.hudKey = ''; if (b.net.active) b.net.send('foeHp', ['octavia', bar.hp, 0, null]); }
      const p = b.players[0];
      if (H.fling && p) { const F = H.fling; F.t += dt; p.x += F.vx * dt; p.z += F.vz * dt; F.y += F.vy * dt; p.y = F.y; p.vx = p.vy = p.vz = 0; p.ry += dt * 11; p.holder.position.set(p.x, p.y, p.z); p.holder.rotation.set(F.t * 6, p.ry, 0, 'YXZ'); }
      else if (H.tumble && p) { H.ty = ease(H.ty ?? p.y, H.tumble, 2.2, dt); p.y = H.ty; p.vx = p.vy = p.vz = 0; p.ry += dt * 1.8; p.holder.position.set(p.x, p.y + Math.sin(t * 1.3) * 12, p.z); p.holder.rotation.set(Math.sin(t * 0.9) * 0.5, p.ry, Math.sin(t * 1.1) * 0.4, 'YXZ'); }
    });
  },

  async script(sc) {
    const w = sc.w, oc = w.oc, H = oc.host, arms = oc.arms;
    const N = Math.max(w.players.length, w.net.active ? w.net.playerCount : 1), K = Math.min(3, 1 + 0.4 * (N - 1));
    const body = () => w.bodyPos();
    const until = (fn, secs = 1e9) => { const end = w.t + secs; return sc.until(() => fn() || w.t >= end); };
    const set = (o) => sc.custom('oc', o);
    const SKY = [0, 500, 1500];
    const start = sc.get('oct_phase') || 0;
    let hearts = 0, eyeHit = false;

    const revive = (hp) => { for (const A of arms) { A.out = false; A.down = false; A.f.hp = A.f.maxHp = Math.round(hp * K); } };
    const idle = () => arms.every((A) => A.mode === 'off');
    const alive = () => arms.filter((A) => !A.out);
    const pick = (last, skip) => {
      const p = body(); let best = null, bs = 1e9;
      for (const A of alive()) { if (A === skip || A.mode !== 'off') continue; const s = Math.abs(angDiff(A.inw, Math.atan2(p.x - A.bx, p.z - A.bz))) + Math.max(0, Math.hypot(p.x - A.bx, p.z - A.bz) - 560) / 150 + (A === last ? 0.9 : 0) + Math.random() * 0.3; if (s < bs) { bs = s; best = A; } }
      return best;
    };
    const spawn = (kind, deg) => {
      const a = deg * DEG, r = 500 + Math.random() * 70, x = Math.sin(a) * r, z = Math.cos(a) * r, d = INKS[kind];
      sc.burst([x, 40, z], { n: 22, colors: ['#3a1f8a', '#2fe6d2', '#c05cff'], speed: 130, life: 0.6, size: 10 });
      sc.foe(kind, x, z, { def: d.def, s: d.s, group: 'ink', y: kind === 'inkbat' ? 90 : 0 });
    };
    const pack = (list) => {
      if (sc.foes('ink') > 6) return;
      const p = body(), a0 = Math.atan2(p.x, p.z) / DEG + 110 + Math.random() * 140;
      list.forEach((kind, i) => spawn(kind, a0 + i * 20)); sc.sfx('u_portal');
    };
    const poof = () => { for (const f of w.foes) if (!f.dead && f.group === 'ink') { sc.burst([f.x, f.y + 30, f.z], { n: 16, colors: ['#c05cff', '#ffffff'], speed: 110, life: 0.5, size: 8 }); w.cmd('foeGone', [f.id]); } };
    const rain = (n, secs) => { for (let i = 0; i < n; i++) H.rain.push(w.t + 0.4 + (i * secs) / n); };
    const check = (i) => w.cmd('check', [i]);
    const GRUMBLE = ['"OW! RUDE!"', '"HEY! I JUST DID MY LASHES!"', '"MEANIES! I AM TELLING OCTAVIA!"', '"NOT THE FACE! NOT THE FACE!"'];
    let grumbled = 0;
    sc.on('armdown', (A) => {
      sc.toast('TENTACLE: ' + GRUMBLE[grumbled++ % GRUMBLE.length], 2.6);
      const x = clamp(A.f.x, -560, 560), z = clamp(A.f.z, -560, 560);
      if (hearts < 9) { hearts++; sc.custom('heart', x, 50, z); }
      for (let i = 0; i < 4; i++) { const a = Math.random() * TAU; w.cmd('gemAt', [x + Math.cos(a) * 70, 46, z + Math.sin(a) * 70]); }
    });
    let told = 0;
    sc.on('blocked:arm0', () => tell()); sc.on('blocked:arm1', () => tell()); sc.on('blocked:arm2', () => tell()); sc.on('blocked:arm3', () => tell());
    const tell = () => { if (told < w.t) { told = w.t + 6; sc.toast('IT ONLY HURTS WHEN ITS FACE IS STUCK ON THE GROUND!', 2.4); } };
    sc.on('hit:eye', () => { eyeHit = true; });
    /** Some tentacles slam at once; waits until they are all back under the ground. */
    const volley = async (list, o, stuckText) => {
      list.forEach((A, i) => oc.go(A, { ...o, delay: (o.delay || 0) + i * (o.gap ?? 0.5), off: (o.offs || [0])[i % (o.offs || [0]).length] }));
      sc.guide(list.length > 1 ? 'GET OFF THE RED STRIPES!' : 'GET OFF THE RED STRIPE!', list[0].id);
      await until(() => list.some((A) => A.mode === 'stuck') || list.every((A) => A.mode === 'off'));
      if (list.some((A) => A.mode === 'stuck')) { const A = list.find((q) => q.mode === 'stuck'); sc.guide(stuckText || 'IT IS STUCK! BLAST ITS FACE!', A.id); }
      await until(() => list.every((A) => A.mode === 'off'));
    };
    /** Her eye is open for a while: true if the Firebird (or a team wave) got it. */
    const eyeWindow = async (secs, blink) => {
      poof(); eyeHit = false;
      set({ lidG: 0, oact: 'roar' }); sc.sfx('u_alarm'); sc.enable('eye', true);
      sc.banner('HER EYE IS WIDE OPEN!', 'SWAP TO THE FIREBIRD AND FIRE!', 2.4);
      sc.guide('SWAP TO THE FIREBIRD, FACE HER EYE AND FIRE!', SKY);
      await sc.wait(0.8); set({ oact: 'idle' });
      const half = blink ? secs * 0.45 : secs;
      await until(() => eyeHit, half);
      if (!eyeHit && blink) { // a blink: shut, nothing can hurt it
        sc.enable('eye', false); set({ lidG: 1 }); sc.guide('SHE BLINKED! WAIT...', SKY); await sc.wait(1.5);
        eyeHit = false; set({ lidG: 0 }); sc.enable('eye', true); sc.guide('NOW! FIRE THE FIREBIRD AT HER EYE!', SKY);
        await until(() => eyeHit, secs * 0.55);
      }
      sc.enable('eye', false);
      if (eyeHit) { sc.custom('ohit'); set({ oact: 'hurt', lidG: 1 }); sc.flash([body().x, 200, body().z + 300], '#ffb060', 3, 900, 0.6); await sc.wait(1.2); set({ oact: 'idle' }); }
      else set({ lidG: 0.8 });
      return eyeHit;
    };

    // ================================================================ the opening
    set({ gaze: 0, lidG: 0.75 });
    if (start < 2) {
      sc.freeze(true);
      sc.tele(0, 900, -330, 0);
      await sc.cam({ pos: [330, 250, -1050], look: [0, 330, 0], secs: 0 });
      await until(() => w.players[0] && w.players[0].onFloor, 3);
      sc.shake(8, 0.6); w.players.forEach((p) => { p.cheer = 3.2; });
      await sc.cam({ pos: [170, 60, -130], look: [0, 78, -330], secs: 1.3, hold: 1.5 });
      sc.banner('OCTAVIA', 'THE SHATTERED MOON', 3);
      await sc.cam({ pos: [0, 170, -700], look: [0, 520, 900], secs: 1.6, hold: 0.4 });
      set({ gaze: 1, lidG: 0.15, fov: 30 }); sc.sfx('u_alarm');
      await sc.wait(2.2);
      await sc.say([
        ['inferno', 'Hero pose! Everybody hold it... hold it... and done.'],
        ['octavia_body', 'Hm? Who dropped a tiny shiny toy on my moon crumbs?', 'OCTAVIA'],
        ['water', 'We are not a toy! We are THE JUSTICE TITAN!'],
        ['octavia_body', 'How sweet. I was about to have a galaxy for a snack. A SMALL one.', 'OCTAVIA'],
        ['electro', 'Galaxies are not snacks! People LIVE in them!'],
        ['octavia_body', 'Ugh. You sound like my mother. Tentacles! Tidy them away.', 'OCTAVIA'],
      ]);
      set({ fov: 50, lidG: 0.75 }); sc.custom('pitch', 0.18); sc.camBack(); sc.freeze(false);
    } else {
      await sc.say([['octavia_body', 'You again? I thought I tidied you away!', 'OCTAVIA'], ['inferno', 'Round ' + start + '! Here we come!']]);
      set({ gaze: 1 });
    }
    sc.boss('octavia', 'OCTAVIA');

    // ================================================================ round 1: the tentacles
    if (start < 2) {
      sc.set('oct_phase', 1); check(0);
      sc.music('uni_battle'); sc.banner('ROUND 1', 'THE TENTACLES', 2.6);
      revive(80); H.base = 1000; H.span = 400;
      let last = null, first = true;
      while (alive().length) {
        const A = pick(last); last = A;
        if (first) sc.toast('A TENTACLE! WATCH FOR THE RED STRIPE ON THE GROUND.', 3.2);
        await volley([A], { delay: 0.5, aim: first ? 1.6 : 1, wind: first ? 2 : 1.6, stuck: 5.5 }, 'IT IS STUCK! BLAST ITS FACE! (STOMP IT TOO!)');
        if (first && A.out) await sc.say([['octavia_arm', 'OW! RUDE!', 'TENTACLE'], ['octavia_body', 'Oh, do not sulk. Somebody else have a go.', 'OCTAVIA']]);
        first = false;
        if (alive().length) {
          pack(alive().length <= 2 ? ['inkling', 'inkling', 'inkbat', 'inkbrute'] : ['inkling', 'inkling', 'inkbat']);
          sc.guide('INKLINGS! POP THEM!', null);
          await until(() => sc.foes('ink') <= 1, 7);
        }
      }
      H.span = 0; H.bar = 600;
    }

    // ================================================================ round 2: the eye opens
    if (start < 3) {
      sc.set('oct_phase', 2); check(1); poof(); H.span = 0; H.bar = 600;
      sc.freeze(true);
      await sc.cam({ pos: [body().x, body().y + 190, body().z - 520], look: [0, 560, 1200], secs: 1.2 });
      set({ leanG: 1, oact: 'roar', lidG: 0, rage: 0.35, fov: 36 }); sc.shake(7, 1.4); sc.sfx('u_boss_down');
      await sc.wait(2.4); set({ oact: 'idle' });
      await sc.say([
        ['octavia_body', 'My poor tentacles! Fine. I shall look at you PROPERLY.', 'OCTAVIA'],
        ['electro', 'Her eye is as big as a galaxy! And far too far away for our blasters.'],
        ['inferno', 'Not for THE FIREBIRD! It is right on the back of our head!'],
        ['shine', 'Wait until her eye is wide open. When she blinks, nothing gets in.'],
      ]);
      set({ fov: 50, lidG: 0.7 }); sc.custom('pitch', 0.16); sc.camBack(); sc.freeze(false);
      sc.banner('ROUND 2', 'THE EYE OPENS', 2.6);
      revive(45);
      let hits = 0, cycle = 0, last = null;
      while (hits < 3) {
        sc.guide('INK RAIN! KEEP OFF THE RED RINGS!', null); set({ lidG: 0.6 });
        pack(cycle % 2 ? ['inkling', 'inkbat', 'inkbat'] : ['inkling', 'inkling', 'inkbat']);
        rain(7 + cycle * 2, 6); await sc.wait(7.4);
        revive(45);
        const A1 = pick(last), A2 = pick(null, A1); last = A1;
        await volley([A1, A2].filter(Boolean), { delay: 0.3, aim: 1, wind: 1.6, stuck: 4.2, gap: 0.6, offs: [0, 0.3] }, 'TWO STUCK FACES! BLAST THEM!');
        if (await eyeWindow(13, cycle > 0)) {
          hits++; H.bar = 600 - hits * 100;
          sc.toast(['OCTAVIA: "OW! THAT IS MY BEST FEATURE!"', 'OCTAVIA: "STOP POKING MY GALAXY!"', 'OCTAVIA: "RIGHT. NOW I AM CROSS."'][hits - 1], 3);
        } else sc.toast('SHE SHUT HER EYE. KEEP THE FIREBIRD READY FOR NEXT TIME!', 3);
        cycle++;
        await sc.wait(1.5);
      }
    }

    // ================================================================ round 3: rage
    sc.set('oct_phase', 3); check(2); poof(); H.span = 0; H.bar = 300;
    sc.freeze(true);
    await sc.cam({ pos: [body().x, body().y + 190, body().z - 520], look: [0, 560, 1200], secs: 1 });
    set({ leanG: 1, oact: 'roar', lidG: 0, rage: 1, fov: 36 }); sc.look(RAGE, 2.5); sc.shake(10, 2); sc.sfx('u_boss_down'); sc.music('uni_boss');
    await sc.wait(2.4); set({ oact: 'idle', lidG: 0.7 });
    await sc.say([
      ['octavia_body', 'THAT IS IT! NO MORE MISS NICE MONSTER!', 'OCTAVIA'],
      ['boulder', 'The moon is breaking up! The little pieces are drifting off!'],
      ['inferno', 'Tie up all four tentacles, then one last Firebird. GO!'],
    ]);
    set({ fov: 50 }); sc.custom('pitch', 0.16); sc.camBack(); sc.freeze(false);
    sc.banner('ROUND 3', 'RAGE!', 2.6);
    sc.remove('bridgeE'); sc.remove('bridgeW'); sc.plat('isleE', true); sc.plat('isleW', true);
    sc.burst([752, 0, 0], { n: 30, color: '#d8d0f0', speed: 160, life: 0.9, size: 10 }); sc.burst([-752, 0, 0], { n: 30, color: '#d8d0f0', speed: 160, life: 0.9, size: 10 });
    revive(55); H.base = 300; H.span = 200;
    let round = 0;
    while (alive().length) {
      const list = alive();
      await volley(list, { delay: 0.4, aim: 0.8, wind: 1.3, stuck: 4.6, gap: round % 2 ? 0.25 : 0.7, offs: round % 2 ? [0, 0.35, -0.35, 0.7] : [0, 0.25, 0, -0.25] }, 'STUCK! BLAST THE FACES! STOMP THEM!');
      if (!alive().length) break;
      pack(round % 2 ? ['inkbrute', 'inkling', 'inkbat'] : ['inkling', 'inkling', 'inkbat', 'inkbat']);
      sc.guide('INKLINGS AND INK RAIN! KEEP MOVING!', null);
      rain(5 + Math.min(4, round), 4.5);
      await until(() => sc.foes('ink') <= 1 && !H.rain.length, 8);
      round++;
    }
    // every tentacle is tied up: the eye, one last time
    H.span = 0; H.bar = 100; poof(); H.rain.length = 0;
    await sc.wait(1);
    sc.toast('ALL FOUR TENTACLES ARE SULKING! HER EYE HAS NOWHERE TO HIDE!', 3);
    for (;;) {
      if (await eyeWindow(16, false)) break;
      sc.guide('INK RAIN! KEEP OFF THE RED RINGS!', null); rain(6, 4); await sc.wait(5.5);
    }

    // ================================================================ the end, as a little film
    H.bar = 0; H.rain.length = 0; poof(); sc.guide(null, null); arms.forEach((A) => oc.retire(A));
    sc.freeze(true); sc.music('uni_octavia');
    const p0 = body();
    await sc.cam({ pos: [p0.x, p0.y + 190, p0.z - 520], look: [0, 560, 1200], secs: 1 });
    set({ oact: 'defeated', rage: 0, lidG: 0, fov: 34 }); sc.look(SPACE, 3); sc.shake(8, 1.5); sc.sfx('u_boss_down');
    await sc.wait(3.2);
    sc.boss(null, null);
    await sc.say([
      ['octavia_body', 'Ooooh. My eye has gone all swirly.', 'OCTAVIA'],
      ['water', 'Do you give up? No more galaxies for snacks!'],
      ['octavia_body', 'FINE. I AM GOING. YOU ARE VERY RUDE HEROES.', 'OCTAVIA'],
      ['plant', 'Bye, Octavia! Try a salad!'],
    ]);
    set({ leaveG: 1, leanG: 0 }); sc.sfx('u_portal');
    await sc.wait(4.2);
    // ...but one last flailing tentacle
    set({ fov: 50 }); sc.tele(FLING.x, 0, FLING.z, Math.PI);
    await sc.cam({ pos: [430, 190, -250], look: [FLING.x, 110, FLING.z], secs: 0 });
    w.players.forEach((p) => { p.cheer = 9; });
    await sc.say([['inferno', 'WE DID IT! We beat the giant lady monster!'], ['gust', 'Victory lap! Everybody, jets on!']]);
    H.ty = 0; H.tumble = FLING.y; sc.sfx('u_jet');
    await sc.cam({ pos: [430, 190, -250], look: [FLING.x, FLING.y + 40, FLING.z], secs: 1.4 });
    sc.act('swatter', 'rise'); sc.sfx('u_portal'); sc.shake(4, 0.6);
    await sc.wait(1.5);
    await sc.say([['electro', 'Um. She left one behind.'], ['octavia_arm', 'AND STAY OUT!', 'TENTACLE']]);
    sc.act('swatter', 'swat');
    await sc.wait(0.55);
    sc.shake(14, 0.8); sc.sfx('u_explode'); sc.flash([FLING.x, FLING.y + 50, FLING.z], '#ffffff', 4, 700, 0.5);
    sc.burst([FLING.x, FLING.y + 50, FLING.z], { n: 50, colors: ['#ffffff', '#ffe14d', '#2fe6d2'], speed: 320, life: 0.8, size: 14 });
    H.tumble = false; H.fling = { t: 0, vx: -170, vz: -720, vy: 520, y: FLING.y };
    await sc.cam({ pos: [430, 190, -250], look: [-190, 1050, -760], secs: 1.4, hold: 0.5 });
    sc.act('swatter', 'retreat'); sc.sfx('u_hyper');
    // knocked clean out of the universe
    sc.flash([w.players[0].x, w.players[0].y, w.players[0].z], '#ffffff', 5, 2000, 0.8);
    H.fling = null; H.tumble = 6000; H.ty = 6000; sc.tele(0, 6000, -1000, 0);
    set({ gone: true, warp: 1 }); sc.look(EVIL, 2.2); sc.music('uni_evil');
    await sc.cam({ pos: [240, 6090, -1420], look: [0, 6050, -1000], secs: 0 });
    sc.toast('KNOCKED CLEAN OUT OF THE UNIVERSE!', 3);
    await sc.cam({ pos: [-200, 6040, -1360], look: [0, 6050, -1000], secs: 4 });
    set({ warp: 0 });
    await sc.wait(0.8);
    await sc.say([
      ['water', 'Is everybody in one piece? ...Where ARE we?'],
      ['shine', 'The sky is dark red. There is not one friendly star.'],
      ['electro', 'The Titan knows this place. It is... THE UNIVERSE OF EVIL.'],
    ]);
    sc.set('oct_phase', 0);
    sc.done();
  },
};
