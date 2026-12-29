// A toy figure with joints: the body every Team Justice hero is built on (and anybody else shaped like a person).
// Big rounded-square head with a smiley face, a small body with the "T" badge, gloves and boots: a little rubber toy.
// It stands on y = 0, centred on x = 0, and FACES +z (towards the camera); the stage turns it to walk left or right.
// It is 24 wide and about 24 tall without its topper (a hero frame is 24 x 30: the top 6 are for hair, flames, crowns).
import { THREE, RAD, TAU, ease, mix, mat, grp, box, ball, cap, cyl, torus, slab } from './kit.js';

const D = (a) => a * RAD;
// What each joint does in every pose. Arms: [swing forward, spread sideways, bend the elbow] in degrees
// (swing 0 hangs down, 90 points forward, 180 straight up). Legs: swing forward. lean: the body tips forward.
const POSES = {
  idle: { armL: [6, 5, 12], armR: [6, 5, 12], legL: 0, legR: 0, lean: 0, nod: 0, y: 0 },
  walk: { armL: [0, 6, 30], armR: [0, 6, 30], legL: 0, legR: 0, lean: 7, nod: 0, y: 0 },
  jump: { armL: [150, 16, 8], armR: [158, 16, 8], legL: 30, legR: -20, lean: -5, nod: -6, y: 0 },
  fall: { armL: [122, 36, 14], armR: [128, 36, 14], legL: -14, legR: 16, lean: 6, nod: 5, y: 0 },
  cast: { armL: [-24, 8, 20], armR: [96, 0, 4], legL: -12, legR: 14, lean: 9, nod: 0, y: 0 },
  hurt: { armL: [-40, 42, 10], armR: [-30, 42, 10], legL: 18, legR: -14, lean: -17, nod: -12, y: 0 },
  fly: { armL: [168, 8, 0], armR: [172, 8, 0], legL: -24, legR: -30, lean: 52, nod: -30, y: 2 },
  cheer: { armL: [166, 22, 6], armR: [166, 22, 6], legL: 6, legR: -6, lean: -3, nod: -8, y: 0 },
  charge: { armL: [84, 4, 6], armR: [84, 4, 6], legL: -16, legR: 18, lean: 10, nod: 2, y: -0.6 },
  sit: { armL: [30, 8, 40], armR: [30, 8, 40], legL: 84, legR: 84, lean: -6, nod: 0, y: -3.6 },
};

/**
 * spec (all optional): main, shade, dark, light: the hero's colours. head, suit, arm, leg, glove, boot, belt, buckle,
 * emblem (the badge), letter (the T on it), ink (eyes and mouth), blush: colours of the parts.
 * bulk: how wide the body is (1). headSize: [w, h, d]. badge: false for no T. face: false for no face.
 * mats: { head, suit } materials instead of colours (stripes...).
 * Returns { root, parts, update(s, dt), pose } where parts has the joints to hang things on:
 *   all, upper, head (the neck joint), top (the middle of the top of the head), headMesh, torso, armL, armR, foreL, foreR,
 *   handL, handR, legL, legR, eyes, mouth. Left and right are the figure's own (its left is at -x when it faces you... no:
 *   L is at -x, R is at +x, as you look at it).
 * update(s, dt): s.act is the pose ('idle', 'walk', 'jump', 'fall', 'cast', 'hurt', 'fly', 'cheer', 'charge', 'sit'),
 * s.vx how fast it moves (for the steps), s.t the time. spec.anim(parts, s, dt, f) runs after it for extras.
 */
export function figure(spec = {}) {
  const main = spec.main || '#ff8a1c', shade = spec.shade || mix(main, '#000000', 0.25), dark = spec.dark || mix(main, '#000000', 0.65), light = spec.light || mix(main, '#ffffff', 0.45);
  const c = {
    head: main, suit: main, arm: mix(main, shade, 0.35), leg: mix(main, shade, 0.55), glove: light, boot: mix(shade, dark, 0.55), belt: mix(dark, shade, 0.25), buckle: '#ffd23f',
    emblem: '#ffe14d', letter: mix(dark, shade, 0.15), ink: mix(dark, '#141424', 0.55), blush: mix(main, '#ff5068', 0.55), ...spec,
  };
  const bulk = spec.bulk || 1, [hw, hh, hd] = spec.headSize || [14, 10.8, 11.6], toy = { rough: 0.46 };
  const mats = spec.mats || {};
  const root = grp(), all = grp(), upper = grp({ at: [0, 6.2, 0] });
  root.add(all); all.add(upper);

  // legs and boots
  const leg = (x) => grp({ at: [x, 6.2, 0] },
    cap(1.7 * bulk, 2.2, c.leg, { ...toy, at: [0, -2.6, 0] }),
    box(3.9 * bulk, 2.6, 5.6, c.boot, { ...toy, r: 1.2, at: [0, -4.9, 0.95] }));
  const legL = leg(-2.3 * bulk), legR = leg(2.3 * bulk);
  all.add(legL, legR);

  // body, belt, badge
  const tw = 8.6 * bulk, td = 5.8 * bulk;
  const torso = box(tw, 7.4, td, c.suit, { ...toy, r: 2.5, at: [0, 3.5, 0], mat: mats.suit });
  upper.add(torso, box(tw + 0.5, 1.5, td + 0.5, c.belt, { ...toy, r: 0.7, at: [0, 0.75, 0] }), box(2, 1.7, 0.8, c.buckle, { rough: 0.3, metal: 0.6, r: 0.3, at: [0, 0.75, td / 2 + 0.15] }));
  if (spec.badge !== false) {
    upper.add(cyl(2.15, 2.15, 0.5, c.emblem, { rough: 0.35, rot: [Math.PI / 2, 0, 0], at: [0, 4.4, td / 2 + 0.1] }),
      slab([[-1.35, 1.25], [1.35, 1.25], [1.35, 0.45], [0.45, 0.45], [0.45, -1.35], [-0.45, -1.35], [-0.45, 0.45], [-1.35, 0.45]], 0.5, c.letter, { bevel: 0.08, at: [0, 4.4, td / 2 + 0.45], shadow: false }));
  }

  // arms: shoulder, elbow, glove
  const arm = (x) => {
    const hand = ball(1.95 * Math.min(bulk, 1.1), c.glove, { ...toy, at: [0, -3.0, 0] });
    const fore = grp({ at: [0, -2.9, 0] }, cap(1.4 * bulk, 1.3, c.arm, { ...toy, at: [0, -1.2, 0] }), hand);
    const g = grp({ at: [x, 5.9, 0] }, cap(1.45 * bulk, 1.5, c.arm, { ...toy, at: [0, -1.4, 0] }), fore);
    return { g, fore, hand };
  };
  const aL = arm(-(tw / 2 + 1.25)), aR = arm(tw / 2 + 1.25);
  upper.add(aL.g, aR.g);

  // head and face
  const head = grp({ at: [0, 7.2, 0] }), headMesh = box(hw, hh, hd, c.head, { ...toy, r: Math.min(4.2, hh / 2 - 0.2), at: [0, hh / 2, 0], mat: mats.head });
  const top = grp({ at: [0, hh, 0] });
  head.add(headMesh, top); upper.add(head);
  const eyes = [], fz = hd / 2;
  let mouth = null;
  if (spec.face !== false) {
    for (const sx of [-1, 1]) {
      const e = grp({ at: [sx * hw * 0.21, hh * 0.56, fz - 0.15] },
        ball(1.3, c.ink, { rough: 0.25, s: [0.82, 1.12, 0.5] }),
        ball(0.42, '#ffffff', { rough: 0.2, glow: 0.4, at: [0.32, 0.5, 0.52], shadow: false }));
      eyes.push(e); head.add(e);
      head.add(ball(1.1, c.blush, { rough: 0.8, s: [1, 0.62, 0.25], at: [sx * hw * 0.34, hh * 0.36, fz - 0.25], shadow: false }));
    }
    const a = Math.PI * 0.72;
    mouth = torus(1.9, 0.3, c.ink, { arc: a, rough: 0.3, rot: [0, 0, -Math.PI / 2 - a / 2], at: [0, hh * 0.44, fz - 0.1], shadow: false });
    head.add(mouth);
  }
  if (spec.tall && spec.tall !== 1) root.scale.setScalar(spec.tall);

  const parts = { root, all, upper, head, top, headMesh, torso, armL: aL.g, armR: aR.g, foreL: aL.fore, foreR: aR.fore, handL: aL.hand, handR: aR.hand, legL, legR, eyes, mouth, colors: c };
  // where every joint is right now (it slides towards the pose it should be in)
  const cur = { aL: [6, 5, 12], aR: [6, 5, 12], lL: 0, lR: 0, lean: 0, nod: 0, y: 0 };
  const f = { ph: 0, blink: 2 + Math.random() * 3, squash: 0, last: 'idle', act: 'idle', seed: Math.random() * 10 };

  function update(s = {}, dt = 0.016) {
    const act = POSES[s.act] ? s.act : 'idle', P = POSES[act], t = (s.t || 0) + f.seed, q = Math.min(1, dt * 16);
    const tg = { aL: P.armL.slice(), aR: P.armR.slice(), lL: P.legL, lR: P.legR, lean: P.lean, nod: P.nod, y: P.y };
    if (act === 'walk') {
      f.ph += Math.max(Math.abs(s.vx || 0), 50) * 0.138 * dt;
      const w = Math.sin(f.ph);
      tg.lL = w * 44; tg.lR = -w * 44; tg.aL[0] = -w * 38; tg.aR[0] = w * 38; tg.y = Math.abs(Math.cos(f.ph)) * 0.7 - 0.2;
    } else if (act === 'idle') {
      const b = Math.sin(t * 2.3);
      tg.y = b * 0.22; tg.aL[1] += b * 2; tg.aR[1] += b * 2; tg.nod = Math.sin(t * 1.1) * 2;
    } else if (act === 'cheer') {
      tg.y = Math.abs(Math.sin(t * 6.5)) * 2.4; tg.aL[1] += Math.sin(t * 13) * 10; tg.aR[1] -= Math.sin(t * 13) * 10;
    } else if (act === 'hurt') { tg.aL[0] += Math.sin(t * 30) * 14; tg.aR[0] -= Math.sin(t * 30) * 14; }
    if ((f.last === 'fall' || f.last === 'jump') && act !== 'fall' && act !== 'jump') f.squash = 1; // landing: a little squash
    f.last = act; f.act = act;
    f.squash = Math.max(0, f.squash - dt * 7);
    for (const n of ['aL', 'aR']) for (let i = 0; i < 3; i++) cur[n][i] += (tg[n][i] - cur[n][i]) * q;
    for (const n of ['lL', 'lR', 'lean', 'nod', 'y']) cur[n] += (tg[n] - cur[n]) * q;

    aL.g.rotation.set(-D(cur.aL[0]), 0, -D(cur.aL[1])); aR.g.rotation.set(-D(cur.aR[0]), 0, D(cur.aR[1]));
    aL.fore.rotation.x = -D(cur.aL[2]); aR.fore.rotation.x = -D(cur.aR[2]);
    legL.rotation.x = -D(cur.lL); legR.rotation.x = -D(cur.lR);
    upper.rotation.x = D(cur.lean); head.rotation.x = D(cur.nod);
    const sq = f.squash * f.squash, up = act === 'jump' ? 0.05 : 0;
    all.position.y = cur.y; all.scale.set(1 + sq * 0.14 - up * 0.5, 1 - sq * 0.2 + up, 1 + sq * 0.14 - up * 0.5);
    // blinking
    f.blink -= dt;
    const shut = act === 'hurt' || f.blink < 0.11;
    if (f.blink <= 0) f.blink = 2.2 + Math.random() * 3.5;
    eyes.forEach((e) => { e.scale.y = ease(e.scale.y, shut ? 0.12 : 1, 30, dt); });
    if (spec.anim) spec.anim(parts, s, dt, f);
  }
  update({ act: 'idle', t: 0 }, 1);
  return { root, parts, update, f };
}
export { POSES };
