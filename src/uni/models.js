// Every 3D model of Heroes of the Universes, by name: the ones made for game 3 (src/sky3d/models_*.js: the nine
// heroes as hero_<id>, the phoenix jet, the cloud people...) and the ones made for this game (src/uni/models_*.js).
// A model:  MODELS[name] = { size: [w, h, d], make(k, a) → { root, update(s, dt)?, parts? }, ... }
//   size: how big it is in game units (a hero is 24 wide, 30 tall). It stands on y = 0, centred on x = 0 and z = 0,
//         and anything with a face FACES +z. (Game 3's models have no `size`: they fit their flat picture's box.)
//   make(k, a): k is the kit (src/sky3d/kit.js); a = { key, w, h, frame, variant, tint } (all optional).
//   update(s, dt), every frame: s = { act, t, vx, vy, onFloor, frame, hp, aim, ... }
//       act: 'idle' | 'walk' | 'jump' | 'fall' | 'cast' | 'hurt' | 'fly' | 'cheer' | 'charge' | 'sit' (+ a model's own)
//       vx: how fast it moves along the ground (units a second); vy: its speed up or down, POSITIVE WHEN FALLING.
import { MODELS as SKY } from '../sky3d/models.js';
const files = import.meta.glob('./models_*.js', { eager: true });
export const MODELS = { ...SKY };
/** The bad guys' numbers (see the FOES table in models_foes_*.js): FOES[kind] = { model, r, h, hp, speed, move, attack, ... }. */
export const FOES = {};
for (const m of Object.values(files)) { Object.assign(MODELS, m.MODELS || {}); Object.assign(FOES, m.FOES || {}); }
