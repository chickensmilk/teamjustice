// Mirrors a Phaser scene into the 3D stage. Every frame it walks the scene's display list:
//   - a sprite or image whose texture has a 3D model (see models.js) gets one; Phaser no longer draws it, the model
//     follows it (place, size, turning, which pose, which frame);
//   - the level's tiles become solid ground (tiles3.js); painted backdrops are switched off (the stage has real ones);
//   - anything on the screen itself (hearts, words, the talking box) and anything without a model stays in Phaser.
import * as THREE from 'three';
import { k, clamp } from './kit.js';
import { MODELS } from './models.js';
import { buildTiles } from './tiles3.js';

const NOOP = () => {};
const hide = (o) => { o.renderWebGL = NOOP; };
const show = (o) => { delete o.renderWebGL; };

export class Mirror {
  constructor(stage, world) { this.stage = stage; this.world = world; this.items = new Set(); this.gen = 0; this.tiles = null; this.layer = null; }

  sync(dt) {
    const ps = this.world.ps, gen = ++this.gen;
    for (const o of ps.children.list) {
      let it = o.__m3;
      if (it === undefined) it = o.__m3 = this.adopt(o);
      if (!it) continue;
      if (it.key !== undefined && o.texture && o.texture.key !== it.key) { this.drop(it); it = o.__m3 = this.adopt(o); if (!it) continue; } // it turned into something else
      it.gen = gen;
      if (it.m) this.follow(it, o, dt);
    }
    for (const it of this.items) if (it.gen !== gen) this.drop(it);
    if (this.tiles && this.layer && this.layer.__dirty) { this.layer.__dirty = false; this.rebuildTiles(); }
    if (this.tiles && this.tiles.update) this.tiles.update(this.world.t, dt);
  }

  /** Decide what to do with a Phaser object the first time it is seen. Returns its item, or null to leave it to Phaser. */
  adopt(o) {
    const type = o.type;
    if (type === 'TilemapLayer') {
      this.layer = o; hide(o);
      const put = o.putTileAt;
      o.putTileAt = function (...a) { this.__dirty = true; return put.apply(this, a); };
      this.rebuildTiles();
      return null;
    }
    if (type !== 'Sprite' && type !== 'Image' && type !== 'TileSprite') return null;
    const tx = type === 'TileSprite' ? o.displayTexture || o.texture : o.texture, key = tx && tx.key;
    if (!key) return null;
    if (key.startsWith('bg_')) { hide(o); return null; }
    if (type === 'TileSprite') return null;
    const def = MODELS[key];
    if (!def || o.scrollFactorX === 0 || o.depth >= 700 || o.__flat) return { key }; // stays a flat picture in Phaser (but watch it: it may change)
    const a = { key, w: o.width, h: o.height, frame: +o.frame.name || 0, tint: o.isTinted ? o.tintTopLeft : null, obj: o, scene: this.world.ps };
    let m;
    try { m = def.make(k, a); } catch (e) { console.error('model failed: ' + key, e); return { key }; }
    if (!m || !m.root) return { key };
    const holder = new THREE.Group(), inner = new THREE.Group();
    inner.position.y = -a.h / 2; inner.add(m.root); holder.add(inner);
    this.world.root.add(holder);
    this.stage.adoptLamps(holder);
    hide(o);
    const it = { key, def, m, o, holder, inner, w: a.w, h: a.h, lx: o.x, ly: o.y, vx: 0, vy: 0, yaw: null, t: Math.random() * 5, fade: def.fade ? k.fader(m.root) : null, gen: this.gen };
    this.items.add(it);
    return it;
  }
  drop(it) {
    this.items.delete(it);
    if (it.o && it.o.__m3 === it) { it.o.__m3 = undefined; if (it.m) show(it.o); }
    if (!it.holder) return;
    this.stage.dropLamps(it.holder);
    if (it.m.dispose) it.m.dispose();
    it.holder.removeFromParent();
    it.holder.traverse((q) => { if (q.isMesh) q.geometry.dispose(); });
  }

  /** Put a model where its picture is, and tell it what the picture is doing. */
  follow(it, o, dt) {
    const def = it.def, flat = !!this.world.o.flat, h = it.holder;
    const sx = Math.abs(o.scaleX), sy = Math.abs(o.scaleY), dw = it.w * sx, dh = it.h * sy;
    const cx = o.x + (0.5 - o.originX) * dw, cy = o.y + (0.5 - o.originY) * dh; // the middle of the picture
    let vis = o.visible && o.active !== false && o.alpha > 0.02;
    if (vis && !it.fade && o.alpha < 0.6) vis = Math.floor(performance.now() / 70) % 2 === 0; // "blinking" (just been hurt)
    if (vis && !flat) { const pc = this.world.ps.cameras.main; if (Math.abs(cx - (pc.scrollX + 192)) > 192 + 150 + dw / 2) vis = false; } // far off the screen: not drawn, not moved, no shadow
    h.visible = vis;
    if (dt > 0) {
      const ivx = (o.x - it.lx) / dt, ivy = (o.y - it.ly) / dt;
      it.vx = Math.abs(ivx) > 900 ? 0 : it.vx + (ivx - it.vx) * 0.5; it.vy = Math.abs(ivy) > 1400 ? 0 : it.vy + (ivy - it.vy) * 0.5; // (a jump across the map is not "moving fast")
      it.lx = o.x; it.ly = o.y; it.t += dt;
    }
    if (!vis) return;
    let z = def.z;
    if (typeof z === 'function') z = z(o, flat);
    if (z === undefined) z = flat ? o.depth * 0.02 : clamp((o.depth - 20) * 1.1, -22, 8);
    if (o.isHero && o.index) z += 3; // two players do not stand inside each other
    h.position.set(cx, -cy, z);
    h.rotation.z = -o.rotation;
    h.scale.set(sx, sy, (sx + sy) / 2);
    const anim = o.anims && o.anims.currentAnim ? o.anims.currentAnim.key : null;
    const turn = def.turn || 'mirror';
    if (turn === 'yaw') {
      const moving = Math.abs(it.vx) > 14, full = def.yaw ?? 1.12;
      const want = (o.flipX ? -1 : 1) * (moving || (anim && !anim.endsWith('_idle') && !anim.endsWith('_cheer')) ? full : full * (def.rest ?? 0.62));
      it.yaw = it.yaw === null ? want : it.yaw + (want - it.yaw) * (1 - Math.exp(-dt * 13));
      it.inner.rotation.y = it.yaw;
    } else if (turn === 'mirror') it.inner.scale.x = o.flipX ? -1 : 1;
    if (it.fade) it.fade(o.alpha);
    if (it.m.update) {
      const body = o.body;
      const s = it.s || (it.s = {});
      s.frame = +o.frame.name || 0; s.anim = anim; s.act = anim ? anim.slice(anim.indexOf('_') + 1) : 'idle';
      s.vx = it.vx; s.vy = it.vy; s.flip = !!o.flipX; s.alpha = o.alpha; s.t = it.t; s.tint = o.isTinted ? o.tintTopLeft : null;
      s.onFloor = o.onFloor !== undefined ? !!o.onFloor : body ? !!(body.blocked && body.blocked.down) : true; s.obj = o; s.scene = this.world.ps;
      try { it.m.update(s, dt); } catch (e) { if (!it.bad) { it.bad = true; console.error('model update failed: ' + it.key, e); } }
    }
  }

  rebuildTiles() {
    if (this.tiles) { this.stage.dropLamps(this.tiles.root); this.tiles.root.removeFromParent(); this.tiles.dispose(); }
    this.tiles = buildTiles(this.layer, this.world.o);
    this.world.root.add(this.tiles.root);
    this.stage.adoptLamps(this.tiles.root);
  }
  dispose() {
    for (const it of [...this.items]) this.drop(it);
    if (this.tiles) { this.tiles.root.removeFromParent(); this.tiles.dispose(); this.tiles = null; }
    if (this.layer) { show(this.layer); this.layer = null; }
  }
}
