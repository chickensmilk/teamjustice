// Every 3D model of the game, by the name of the Phaser picture it stands in for.
// The models live in files called models_*.js; each exports MODELS = { name: { make(k, a), ... } }:
//   make(k, a) builds it and returns { root, update(s, dt)?, dispose()? }.
//     k: the kit (kit.js). a: { key, w, h: the size of the flat picture in game units, frame, tint, obj, scene }.
//     The model must fit the picture's box: x from -w/2 to w/2, y from 0 (the bottom edge) to h, middle at z = 0.
//   update(s, dt) runs every frame: s.frame (which frame of the picture), s.anim (the animation's name), s.act (its
//     last part: 'idle', 'walk', ...), s.vx, s.vy (game units a second; y down), s.onFloor, s.flip, s.alpha, s.t, s.tint.
//   turn: 'yaw' for a figure that turns round to face left or right (it is built FACING +z, the camera), 'mirror'
//     (default) for a thing that is flipped like its picture, 'none'. yaw: how far it turns (radians, default 1.12).
//   z: how far towards the camera it stands (a number, or (obj, flat) => number); without it, the picture's depth decides.
//   fade: true if it should go see-through when its picture does (otherwise it blinks).
const files = import.meta.glob('./models_*.js', { eager: true });
export const MODELS = {};
for (const m of Object.values(files)) Object.assign(MODELS, m.MODELS || {});
