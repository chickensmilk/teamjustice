// Everybody you can play in Heroes of the Universes: the four teams and their heroes.
// A hero's 3D model is MODELS['hero_' + id]; the thing their power throws is MODELS[SHOT[power]].
import { HEROES as NINE } from '../gfx/heroes.js';

export const HEROES = {
  ...NINE, // inferno, water, electro, plant, polly, gust, icy, shine, boulder
  // THE LEAGUE OF NICENESS: the heroes of the universe next door
  sunny: { name: 'SUNNY', power: 'heart', powerName: 'KINDNESS', main: '#ff6fa8', shade: '#d0447c', light: '#ffc2dc', dark: '#5a1030', emblem: '#ffffff' },
  bea: { name: 'BUBBLE BEA', power: 'bubbles', powerName: 'BUBBLES', main: '#2fc8b8', shade: '#1a9488', light: '#aef5ea', dark: '#0a4a44', emblem: '#ffffff' },
  clink: { name: 'CLINK', power: 'magnet', powerName: 'MAGNETS', main: '#d83a3a', shade: '#a02228', light: '#d8dde6', dark: '#3a0c10', emblem: '#d8dde6' },
  hum: { name: 'HUM', power: 'sound', powerName: 'SOUND', main: '#7a5cff', shade: '#5038c8', light: '#c8b8ff', dark: '#1e1260', emblem: '#ffe14d' },
  patch: { name: 'PATCH', power: 'patch', powerName: 'FIX-IT', main: '#6fae4a', shade: '#4a7f30', light: '#f0d9a0', dark: '#23401a', emblem: '#f0d9a0' },
  // THE ANCIENT LEAGUE OF NICENESS: the heroes of long ago (from Traveling Through Time)
  ooma: { name: 'OOMA', power: 'charm', powerName: 'DINO CALL', main: '#c9603f', shade: '#9a3f28', light: '#f0a07a', dark: '#4a1a10', emblem: '#f4ecd8' },
  kinno: { name: 'KINNO', power: 'music', powerName: 'MUSIC', main: '#3fae9a', shade: '#27806f', light: '#9ae6d4', dark: '#0f3a34', emblem: '#ffe9a8' },
  magmara: { name: 'MAGMARA', power: 'magma', powerName: 'MAGMA', main: '#5a3a40', shade: '#3a2228', light: '#ff8a3a', dark: '#1a0c10', emblem: '#ff5a1c' },
  amber: { name: 'AMBER', power: 'amber', powerName: 'AMBER', main: '#e8a020', shade: '#b06a10', light: '#ffe08a', dark: '#5a3000', emblem: '#fff3c0' },
  // THE FUTURE LEAGUE: the heroes of the years to come
  pixel: { name: 'PIXEL', power: 'pixel', powerName: 'PIXELS', main: '#28d8ff', shade: '#1298c8', light: '#c0f6ff', dark: '#062a4a', emblem: '#ff4dd2' },
  byte: { name: 'BYTE', power: 'gadget', powerName: 'GADGETS', main: '#aab6c8', shade: '#6f7c94', light: '#eef3fa', dark: '#232c3c', emblem: '#3fe0ff' },
  comet: { name: 'COMET', power: 'star', powerName: 'STARDUST', main: '#fff0b0', shade: '#e0b040', light: '#ffffff', dark: '#5a4208', emblem: '#ff9a2e' },
  grav: { name: 'GRAV', power: 'gravity', powerName: 'GRAVITY', main: '#4a2a8a', shade: '#2e1660', light: '#b08cff', dark: '#120828', emblem: '#b08cff' },
  neon: { name: 'NEON', power: 'laser', powerName: 'LASERS', main: '#ff3fd0', shade: '#c01898', light: '#ffb0f0', dark: '#4a0838', emblem: '#3fffd0' },
};
export const TEAMS = {
  justice: { name: 'TEAM JUSTICE', color: '#ffd23f', members: ['inferno', 'water', 'electro', 'plant', 'polly', 'gust', 'icy', 'shine', 'boulder'] },
  nice: { name: 'THE LEAGUE OF NICENESS', color: '#ff6fa8', members: ['sunny', 'bea', 'clink', 'hum', 'patch'] },
  ancient: { name: 'THE ANCIENT LEAGUE', color: '#c9603f', members: ['ooma', 'kinno', 'magmara', 'amber'] },
  future: { name: 'THE FUTURE LEAGUE', color: '#28d8ff', members: ['pixel', 'byte', 'comet', 'grav', 'neon'] },
};
for (const [id, h] of Object.entries(HEROES)) { h.id = id; h.model = 'hero_' + id; }
for (const [tid, t] of Object.entries(TEAMS)) t.members.forEach((id) => { HEROES[id].team = tid; });
/** What each power throws: the name of its model. */
export const SHOT = { fire: 'fireball', water: 'bubble', bolt: 'boltshot', plant: 'seedshot', wind: 'windshot', ice: 'iceshot', earth: 'rockshot', light: 'shot_light',
  heart: 'shot_heart', bubbles: 'shot_bubbles', magnet: 'shot_magnet', sound: 'shot_sound', patch: 'shot_patch', charm: 'shot_charm', music: 'shot_music', magma: 'shot_magma', amber: 'shot_amber',
  pixel: 'shot_pixel', gadget: 'shot_gadget', star: 'shot_star', gravity: 'shot_gravity', laser: 'shot_laser' };
