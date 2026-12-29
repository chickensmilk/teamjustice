// What every hero's power does (and the giant robot's weapons). Mostly numbers: the walking engine (world.js) does the rest.
//   shot: the model that flies (see SHOT in heroes.js; without one a glowing ball in `color` is used)
//   speed, life (seconds), grav (how hard it drops), up (a toss upwards), r (how fat), dmg, cool (seconds between uses)
//   pierce: goes through everything it hits    n + spread: several at once, fanned out    homing: steers to the nearest baddie
//   stun: seconds the baddie stands helpless (tint: its colour meanwhile)    push: knocks it away    aoe: hits everything this near
//   chain: jumps on to this many more baddies    flower: leaves a bouncy flower    lift: an extra jump when used in the air
import { SHOT } from './heroes.js';

export const POWERS = {
  fire: { speed: 310, life: 1.1, dmg: 1, color: '#ff8a1c', sfx: 'u_power_fire' },
  water: { speed: 250, life: 1.4, grav: 240, up: 70, dmg: 1, color: '#58c8ff', sfx: 'u_power_water', stun: 0.6 },
  bolt: { speed: 560, life: 0.6, dmg: 1, chain: 2, color: '#7fd0ff', sfx: 'u_power_bolt' },
  plant: { speed: 230, life: 1.5, grav: 420, up: 120, dmg: 1, stun: 3, tint: '#6fe07a', flower: true, color: '#4fd35a', sfx: 'u_power_plant' },
  animal: { morph: ['pollybird', 'pollydog', 'pollycat'], sfx: 'u_morph', color: '#ff7ab8' },
  wind: { speed: 340, life: 0.7, dmg: 1, push: 280, r: 14, pierce: true, lift: true, color: '#c08cff', sfx: 'u_power_wind' },
  ice: { speed: 310, life: 1.0, dmg: 1, stun: 4, tint: '#9fe8ff', color: '#bff0ff', sfx: 'u_power_ice' },
  light: { speed: 720, life: 0.5, dmg: 1, pierce: true, color: '#fff3a0', sfx: 'u_power_light' },
  earth: { speed: 240, life: 1.7, grav: 520, up: 70, dmg: 2, r: 11, roll: true, color: '#b07a40', sfx: 'u_power_earth' },
  // the League of Niceness
  heart: { speed: 280, life: 1.2, dmg: 2, homing: 3, color: '#ff6fa8', sfx: 'u_power_magic' },
  bubbles: { speed: 200, life: 1.6, dmg: 1, stun: 4, tint: '#aef5ea', floaty: true, n: 3, spread: 0.22, color: '#7fe8e0', sfx: 'u_power_water' },
  magnet: { speed: 360, life: 0.8, dmg: 1, push: -220, pull: true, color: '#e04848', sfx: 'u_power_bolt' },
  sound: { speed: 0, life: 0.35, dmg: 1, aoe: 78, stun: 1.2, color: '#a890ff', sfx: 'u_power_magic' },
  patch: { speed: 300, life: 1.0, dmg: 1, stun: 2, tint: '#f0d9a0', color: '#9fd070', sfx: 'u_power_magic' },
  // the Ancient League
  charm: { speed: 260, life: 1.2, dmg: 1, stun: 5, tint: '#ffc0d8', color: '#ff9ac0', sfx: 'u_power_magic' },
  music: { speed: 220, life: 1.3, dmg: 1, stun: 5, n: 2, spread: 0.3, tint: '#bfeee0', color: '#9ae6d4', sfx: 'u_power_magic' },
  magma: { speed: 230, life: 1.8, grav: 520, up: 130, dmg: 2, aoeHit: 40, color: '#ff5a1c', sfx: 'u_power_fire' },
  amber: { speed: 280, life: 1.1, dmg: 1, stun: 6, tint: '#ffcf5a', color: '#ffb81c', sfx: 'u_power_earth' },
  // the Future League
  pixel: { speed: 380, life: 0.8, dmg: 1, n: 3, spread: 0.18, color: '#28d8ff', sfx: 'u_power_bolt' },
  gadget: { speed: 260, life: 2.0, dmg: 1, homing: 5, color: '#aab6c8', sfx: 'u_power_magic' },
  star: { speed: 560, life: 0.7, dmg: 1, pierce: true, color: '#fff0b0', sfx: 'u_power_light' },
  gravity: { speed: 260, life: 1.1, dmg: 2, stun: 2.5, floaty: true, color: '#b08cff', sfx: 'u_power_magic' },
  laser: { speed: 800, life: 0.45, dmg: 1, pierce: true, color: '#ff3fd0', sfx: 'u_power_light' },
  // the JUSTICE TITAN's weapons (the giant robot)
  blaster: { speed: 1100, life: 1.0, dmg: 2, r: 12, color: '#7fe0ff', sfx: 'u_blaster', cool: 0.2, bolt: true },
  missile: { speed: 520, life: 3.2, dmg: 6, r: 16, homing: 4, aoeHit: 90, n: 2, spread: 0.5, color: '#ffb03a', sfx: 'u_missile', cool: 2.6, ship: true },
  firebird: { speed: 760, life: 2.4, dmg: 10, r: 46, pierce: true, color: '#ff7a1c', sfx: 'u_firebird', cool: 7, bird: true },
  stomp: { speed: 0, life: 0.4, dmg: 4, aoe: 230, stun: 1.5, color: '#ffe14d', sfx: 'u_stomp', cool: 1.8, ground: true },
};
for (const [kind, p] of Object.entries(POWERS)) { p.kind = kind; p.shot = p.shot || SHOT[kind] || null; p.cool = p.cool ?? 0.3; p.r = p.r ?? 7; }

/** The robot's weapons, as the "heroes" of the robot: SWAP steps through them. */
export const STATIONS = {
  arms: { id: 'arms', name: 'ARM BLASTERS', power: 'blaster', powerName: 'BLASTERS', main: '#7fe0ff', light: '#c8f4ff', face: 'titan' },
  missiles: { id: 'missiles', name: 'SHIP MISSILES', power: 'missile', powerName: 'MISSILES', main: '#ffb03a', light: '#ffe0a0', face: 'starship' },
  bird: { id: 'bird', name: 'THE FIREBIRD', power: 'firebird', powerName: 'FIREBIRD', main: '#ff7a1c', light: '#ffc04d', face: 'jet' },
  legs: { id: 'legs', name: 'MEGA STOMP', power: 'stomp', powerName: 'STOMP', main: '#ffe14d', light: '#fff3b0', face: 'titan' },
};
/** How each kind of body moves. */
export const AVATARS = {
  hero: { r: 8, h: 28, step: 7, speed: 118, accel: 900, jump: 268, grav: 760, camDist: 195, camH: 30, scale: 1, shotScale: 1, stompDmg: 1, bounce: 230 },
  robot: { r: 28, h: 96, step: 22, speed: 190, accel: 620, jump: 470, grav: 900, camDist: 420, camH: 90, scale: 1, shotScale: 2.6, stompDmg: 3, bounce: 380, model: 'titan' },
};
