// The backdrops of the 3D game, by the name of the painted backdrop they stand in for ('hangar', 'jet', 'clouds', ...).
// They live in files called env_*.js; each exports ENVS = { name: { sky, fog, sun, amb, rim, make } }:
//   sky: [top, middle, bottom] colours.  fog: [colour, where it starts, where nothing shows any more] (behind z = 0), or null.
//   sun: { dir: [x, y, z] pointing from the ground towards the sun, color, power }.  amb: { sky, ground, power }: light from all round.
//   rim: { color, power }: the light from behind that gives everything a bright edge.
//   make(k, a) builds the far-away things and returns { root, update(st, dt)?, dispose()? }.
//     a: { x0, x1: where the place starts and ends (game units), floor: the height of the ground (3D y, usually -256),
//          w, h: the size of the level, flat: true in the flying part, seed }.
//     st: { camX, camY: the middle of the view (3D), t, dt, alarm, dist (how far the jet has flown), storm (0..1) }.
const files = import.meta.glob('./env_*.js', { eager: true });
export const ENVS = { plain: {} };
for (const m of Object.values(files)) Object.assign(ENVS, m.ENVS || {});
