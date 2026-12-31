// Playing a walking stage together online: what each device tells the others, on top of net.js.
// The HOST's device runs the story and the bad guys. Every device runs its own players, and tells the rest where they are.
//   each device → everyone   'p'      where my players are (15 times a second)        'shot'  a power was fired (for show)
//   host → guests            'c'      something the story did to the world            'foes'  where the bad guys are (10 a second)
//                            'gem' 'hud' 'foeHp' 'foeDead'
//   guest → host             'hitFoe' 'hitT' 'aoe' 'ouch' 'gotGem' 'take' 'talk' 'use' 'reach' 'next' 'wave'
import * as THREE from 'three';
import { ease } from '../sky3d/kit.js';
import { World, makeModel, angDiff } from './world.js';
import { POWERS, STATIONS } from './powers.js';
import { HEROES } from './heroes.js';
import { gfx, DIM } from './gfx.js';
import { net } from './net.js';

const SEND = 1 / 15, FOES = 1 / 10;

Object.assign(World.prototype, {
  /** Tell the others where my players are. */
  sendMe(p, now) {
    if (!net.active || (p.gunner && !now)) return;
    net.relay('p', [net.me, p.i, Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, Math.round(p.z * 10) / 10, Math.round(p.ry * 100) / 100, p.state.act, p.heroId, p.modelKey || '', p.gunner ? 1 : 0, Math.round(p.state.vx)], !now);
  },
  netTick(dt) {
    this.netT = (this.netT || 0) + dt;
    if (this.netT >= SEND) { this.netT = 0; for (const p of this.players) if (!p.gunner) this.sendMe(p); }
    if (!this.host) return;
    this.foeT = (this.foeT || 0) + dt;
    if (this.foeT >= FOES) {
      this.foeT = 0; const out = [];
      for (const f of this.foes) if (!f.dead && f.g.visible) out.push([f.id, Math.round(f.x * 10) / 10, Math.round(f.y * 10) / 10, Math.round(f.z * 10) / 10, Math.round(f.ry * 100) / 100, f.state.act, Math.round(f.state.vx)]);
      if (out.length) net.send('foes', out, true);
    }
  },
  /** The other devices' players, drawn here. */
  tickRemotes(dt) {
    for (const r of this.remotes.values()) {
      if (r.gunner) continue;
      r.x = ease(r.x, r.tx, 14, dt); r.y = ease(r.y, r.ty, 14, dt); r.z = ease(r.z, r.tz, 14, dt); r.ry += angDiff(r.ry, r.tr) * Math.min(1, dt * 14);
      r.holder.position.set(r.x, r.y, r.z); r.holder.rotation.y = r.ry;
      r.state.t = this.t; r.state.vy = r.state.act === 'fall' ? 100 : r.state.act === 'jump' ? -100 : 0; r.state.onFloor = r.state.act !== 'jump' && r.state.act !== 'fall';
      const far = Math.hypot(r.x - gfx.camera.position.x, r.z - gfx.camera.position.z) > (this.robot ? 5000 : 1400);
      r.holder.visible = !far;
      if (!far && r.model && r.model.update) { try { r.model.update(r.state, dt); } catch (e) { /* a model that cannot do this act */ } }
    }
  },
  remoteFor(seat, i) {
    const key = seat + ':' + i; let r = this.remotes.get(key);
    if (!r) {
      r = { seat, i, x: 0, y: 0, z: 0, ry: 0, tx: 0, ty: 0, tz: 0, tr: 0, r: this.av.r, h: this.av.h, vx: 0, vz: 0, holder: new THREE.Group(), models: new Map(), model: null, modelKey: null, state: { act: 'idle', t: 0, vx: 0, vy: 0, onFloor: true, form: 1 }, fresh: true, gunner: false, body: false };
      this.root.add(r.holder); this.remotes.set(key, r);
    }
    return r;
  },
  /** The name over a friend's head, so that everybody can see who is who. */
  nameTag(r) {
    if (r.tag) { r.holder.remove(r.tag); r.tag.material.map.dispose(); r.tag.material.dispose(); r.tag = null; }
    const d = HEROES[r.heroId]; if (!d) return;
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); let n = r.i; for (const e of net.roster) if (e.seat < r.seat) n += e.players || 1;
    g.font = "600 52px Fredoka, 'Arial Rounded MT Bold', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = '#0a0f2e'; g.fillStyle = d.light || d.main;
    const text = 'P' + (n + 1) + '  ' + d.name; g.strokeText(text, 256, 50); g.fillText(text, 256, 50);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    r.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); r.tag.material.color.setScalar(DIM); r.tag.scale.set(52, 9.75, 1); r.tag.position.set(0, 44, 0);
    r.holder.add(r.tag);
  },
  dropSeat(seat) { for (const [key, r] of this.remotes) if (r.seat === seat) { gfx.dropLamps(r.holder); this.root.remove(r.holder); this.remotes.delete(key); } },
  /** Everything a device that has just come in needs to know about this stage. */
  catchUp() {
    return { log: this.log, gems: this.gems.filter((g) => g.got).map((g) => g.i), dead: this.foes.filter((f) => f.dead).map((f) => f.id), check: this.checks.findIndex((c) => c.on), t: this.t };
  },
  applyCatchUp(c) {
    if (!c) return;
    for (const [name, args] of c.log || []) { if (name === 'move') this.apply('move', [args[0], args[1], 0, args[3]]); else this.apply(name, args); }
    for (const i of c.gems || []) { const g = this.gems[i]; if (g) { g.got = true; g.g.visible = false; } }
    for (const id of c.dead || []) { const f = this.ids.get(id); if (f) this.killFoe(f, true); }
    if (c.check >= 0 && this.checks[c.check]) { const k = this.checks[c.check]; k.on = true; k.e.state.frame = 1; this.check = { x: k.x, y: k.y, z: k.z, yaw: k.yaw ?? this.cam.yaw }; this.placeTeam(k.x, k.y, k.z, this.check.yaw); this.snapCam(); }
  },
});

/** Wire the messages to whatever world is open: app.world may change, so every handler looks it up. */
export function wireNet(app) {
  const W = () => (app.scene instanceof World && !app.scene.ended ? app.scene : null);
  const on = (type, fn) => net.on(type, (data, from) => { const w = W(); if (w) { try { fn(w, data, from); } catch (e) { console.error('net message failed: ' + type, e); } } });
  on('p', (w, d) => {
    const [seat, i, x, y, z, ry, act, heroId, modelKey, gunner, vx] = d;
    if (seat === net.me) return;
    const r = w.remoteFor(seat, i);
    r.tx = x; r.ty = y; r.tz = z; r.tr = ry; r.state.act = act; r.state.vx = vx; r.gunner = !!gunner;
    if (r.heroId !== heroId) { r.heroId = heroId; if (!w.robot) { w.nameTag(r); w.players.forEach((p) => w.makeFollowers(p)); } w.hudKey = ''; } r.body = w.robot && !gunner;
    if (r.fresh) { r.fresh = false; r.x = x; r.y = y; r.z = z; r.ry = ry; }
    if (!gunner && modelKey && r.modelKey !== modelKey) {
      let m = r.models.get(modelKey);
      if (!m) { m = makeModel(modelKey, w.def.variant ? { variant: w.def.variant } : {}); r.models.set(modelKey, m); r.holder.add(m.root); gfx.adoptLamps(m.root); }
      for (const [kk, q] of r.models) q.root.visible = kk === modelKey;
      r.model = m; r.modelKey = modelKey;
    }
    r.holder.visible = !gunner;
    w.settleHeroes(r); // (every time: either of the two may have changed)
  });
  on('shot', (w, d, from) => {
    const [kind, ox, oy, oz, dir, color] = d, P = POWERS[kind]; if (!P) return;
    const n = P.n || 1;
    for (let i = 0; i < n; i++) { const a = n > 1 ? (i - (n - 1) / 2) * (P.spread || 0.2) : 0, c = Math.cos(a), s = Math.sin(a); w.spawnShot({ kind, x: ox, y: oy, z: oz, vx: (dir[0] * c + dir[2] * s) * P.speed, vy: dir[1] * P.speed + (P.up || 0), vz: (-dir[0] * s + dir[2] * c) * P.speed, color, ghost: true }); }
    void from;
  });
  on('wave', (w, d, from) => {
    const [x, y, z, dx, dz, cols, seat] = d, S = w.av.shotScale;
    if (seat === net.me) return;
    w.wave = { x, y, z, dx, dz, d: 0, len: 620 * S, w: 110 * S, cols, hit: new Set(), by: null, ghost: !w.host };
    if (w.host) { w.waveCool = 5; w.emit('wave'); for (const e of net.roster) if (e.seat !== 0 && e.seat !== from) net.sendTo(e.seat, 'wave', d); }
  });
  // host → guests
  on('c', (w, d) => { if (!w.host) w.apply(d[0], d[1]); });
  on('foes', (w, d) => { if (w.host) return; for (const s of d) { const f = w.ids.get(s[0]); if (f && !f.dead) { if (!f.net) { f.x = s[1]; f.y = s[2]; f.z = s[3]; } f.net = [s[1], s[2], s[3], s[4], s[5], s[6]]; } } });
  on('foeHp', (w, d) => { const f = w.ids.get(d[0]); if (f && !w.host) { f.hp = d[1]; f.stun = d[2]; f.tint = d[3]; f.hitN++; f.state.hit = f.hitN; w.hudKey = ''; } });
  on('foeDead', (w, id) => { const f = w.ids.get(id); if (f && !w.host) w.killFoe(f); });
  on('gem', (w, d) => { const g = w.gems[d[0]]; if (g && !g.got) { g.got = true; g.g.visible = false; } w.G.gems = d[1]; w.hudKey = ''; });
  on('hud', (w, d) => { if (w.host) return; w.G.hearts = d[0]; w.G.lives = d[1]; w.G.gems = d[2]; w.hudKey = ''; });
  // guests → host
  const host = (type, fn) => on(type, (w, d, from) => { if (w.host) fn(w, d, from); });
  host('hitFoe', (w, d) => { const f = w.ids.get(d[0]); if (f) w.hitFoe(f, d[1], { P: POWERS[d[2]] || {} }); });
  host('hitT', (w, d) => { const t = w.ids.get(d[0]); if (t && t.on && !t.done) w.hitTarget(t, d[1]); });
  host('aoe', (w, d) => w.hurtNear(d[0], d[1], d[2], d[3], d[4], { stun: d[5], kind: d[6] }));
  host('ouch', (w, n) => w.loseHeart(n));
  host('gotGem', (w, i) => { const g = w.gems[i]; if (g && !g.got) { g.got = true; g.g.visible = false; w.G.gems++; w.hudKey = ''; net.send('gem', [i, w.G.gems]); } });
  host('take', (w, id) => { const it = w.ids.get(id); if (it) w.takeItem(it); });
  host('talk', (w, id) => { const n = w.ids.get(id); if (n) w.talkTo(n); });
  host('use', (w, id) => { const u = w.ids.get(id); if (u) { u.used = true; w.emit('use:' + id); } });
  host('reach', (w, i) => w.cmd('check', [i]));
  net.on('leave', (seat) => { const w = W(); if (w) { w.dropSeat(seat); w.players.forEach((p) => !w.robot && w.makeFollowers(p)); } });
}
export { HEROES, STATIONS };
