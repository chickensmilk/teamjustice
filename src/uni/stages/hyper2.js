// Stage 4: THE WAY HOME. A shorter flight: leave the League of Niceness' universe, pull the lever, ride hyperspace
// through a time and space storm, arrive over Beta and land. First person: see ../flight.js.
import { makeFlight, planet, smooth } from '../flight.js';
import { gfx } from '../gfx.js';

const CANDY = { sky: ['#ff8ac8', '#ffd9a8', '#a8f0e0'], fog: ['#ffd9c8', 2200, 7000], sun: { dir: [0.3, 0.7, -0.5], color: '#fff0e0', power: 2.6 }, amb: { sky: '#ffd8ec', ground: '#a8e8d8', power: 1.2 }, rim: { color: '#fff0b0', power: 0.9 }, stars: 0.15 };
const HYPER = { sky: ['#0a0630', '#2a1a8a', '#5a2ad0'], fog: null, sun: { dir: [0.2, 0.6, -0.6], color: '#cfe0ff', power: 2 }, amb: { sky: '#b0a0ff', ground: '#4a3a9a', power: 1 }, stars: 0 };
const SPACE = { sky: ['#02030c', '#070a22', '#0c1234'], fog: null, sun: { dir: [0.4, 0.5, -0.6], color: '#fff0d8', power: 2.4 }, amb: { sky: '#8aa0ff', ground: '#2a2a5a', power: 0.75 }, rim: { color: '#9ad0ff', power: 1.1 }, stars: 1 };
const SKY = { sky: ['#2a6fe0', '#8fc8ff', '#e4f3ff'], fog: ['#bfe0ff', 1300, 3400], sun: { dir: [0.3, 0.75, -0.5], color: '#fff4dc', power: 2.6 }, amb: { sky: '#cfe4ff', ground: '#9ab0c8', power: 1.1 }, stars: 0 };

const cfg = {
  seed: 44, cockpit: 0, look: CANDY, keep: ['world'], crew: ['inferno', 'water', 'electro', 'sunny', 'bea', 'clink', 'hum'],
  sections: [
    { name: 'THE WAY HOME', len: 11000, speed: 500, look: CANDY, guide: 'STEER WITH {move}.  HOLD {fire} TO SHOOT!',
      build(w) { w.decor(200, w.len, 150, ['cloudP'], { rr: [240, 850], r: [60, 160], flat: true }); w.scatter(1200, w.len - 500, 250, ['candy'], { r: [15, 26], drift: 40 }); w.gems(600, w.len - 300, 125); for (let d = 2600; d < w.len; d += 3000) w.ring(d); } },
    { name: 'THE TIME AND SPACE STORM', len: 27000, speed: 1050, look: HYPER, tunnel: true, wind: 0.8, guide: 'STEER THROUGH THE STORM!',
      build(w) { w.hoops(1500, w.len - 500, 900); w.scatter(3000, w.len - 1500, 520, ['storm'], { r: [18, 30], clear: 66 }); w.wall(13000, ['storm'], { hole: 78 }); w.wall(21000, ['storm'], { hole: 78 }); w.heart(16000); } },
    { name: 'HOME!', len: 7000, speed: 520, look: SKY, wind: 0.7, guide: 'FLY DOWN THROUGH THE CLOUDS!',
      build(w) { w.decor(200, w.len, 120, ['cloudW'], { rr: [220, 800], r: [60, 170], flat: true }); w.gems(500, w.len - 200, 110); for (let d = 1500; d < w.len; d += 1800) w.ring(d); } },
  ],
  setup(f) {
    const candy = planet(2300, ['#ff9ad0', '#fff0b0', '#a8f0e0', '#ffffff'], { seed: 9, bands: true, glow: '#ffd0f0' }); candy.position.set(-600, -2700, 1500); f.root.add(candy); f.candy = candy;
    const beta = planet(2400, ['#2a6fd0', '#3aa850', '#c9b070', '#ffffff'], { seed: 5 }); beta.position.set(300, -2500, -3600); beta.visible = false; f.root.add(beta); f.beta = beta;
    f.ship2 = f.actor('starship', { vis: false, act: 'fly' }); f.ship2.g.rotation.y = Math.PI;
    f.nice = f.actor('niceship', { vis: false, act: 'fly', at: [150, 20, 90] }); f.nice.g.rotation.y = Math.PI;
    // the landing place: a green hill and a pad
    const k = f.k, land = k.grp({}, k.ball(3000, '#58b858', { at: [0, -3000, 0], seg: 64, rough: 0.95 }), k.cyl(110, 120, 6, '#8d96a6', { at: [0, 1, 0], seg: 32 }), k.torus(86, 3, '#ffd23f', { at: [0, 4.4, 0], rot: [Math.PI / 2, 0, 0], glow: 1.4 }));
    for (let i = 0; i < 14; i++) { const a = i * 2.4, R = 220 + (i % 5) * 90; land.add(k.cone(16, 46, '#2f8a4a', { at: [Math.cos(a) * R, 16 - R * R / 6000, Math.sin(a) * R], seg: 8 })); }
    land.position.set(0, -5000, 0); land.visible = false; f.root.add(land); f.land = land;
  },
  cues: {
    world(wd, f) { f.candy.visible = wd === 'candy'; f.beta.visible = wd === 'beta'; gfx.setLook(wd === 'candy' ? CANDY : SPACE, wd === 'candy' ? 0 : 0.6); f.cfg.lines = wd === 'candy' ? 0.15 : 0.4; f.cruiseSpeed = 60; },
  },
  shots: {
    leave: { air: true, enter(f) { f.ship2.g.visible = f.nice.g.visible = true; f.ship2.g.position.set(0, 0, 0); }, exit(f) { f.ship2.g.visible = f.nice.g.visible = false; },
      update(f, t) { const u = smooth(t / 5); f.nice.g.position.set(150 + u * 500, 20 + u * 260, 90 - u * 300); f.nice.g.rotation.z = -u * 0.5; f.ship2.g.rotation.z = Math.sin(t * 1.2) * 0.08; f.cam(-170 + u * 60, 50, -300, 60, 10, 20, 48); } },
    land: { enter(f) { f.land.visible = true; f.ship2.g.visible = true; f.ship2.st.act = 'fly'; gfx.setLook(SKY, 0); }, exit(f) { f.land.visible = false; f.ship2.g.visible = false; },
      update(f, t) { const u = smooth(t / 4.2), y = -5000 + 6 + (1 - u) * 420; f.ship2.g.position.set(0, y, (1 - u) * -500); f.ship2.g.rotation.set(-(1 - u) * 0.25, Math.PI, 0); if (u >= 1) f.ship2.st.act = 'idle'; f.cam(190, -5000 + 55 + (1 - u) * 60, 210, 0, y + 20, f.ship2.g.position.z * 0.6, 48); } },
  },
  steps: [
    ['leave', async (f) => {
      f.cue('world', 'candy'); f.cue('shot', 'leave');
      await f.wait(1);
      await f.say([['sunny', 'Good luck, Team Justice! We will tell the universe next door, and meet you at home.'], ['inferno', 'Thank you, League of Niceness. Electro, take us back to Beta!']]);
      await f.wait(2.2);
      await f.fly(0);
    }],
    ['ready', async (f) => {
      f.cue('world', 'candy'); f.cruise();
      await f.say([['electro', 'Hyperspace engines are warm. Everybody ready?']]);
      await f.ready();
      await f.lever();
      f.cue('banner', ['JUMPING INTO HYPERSPACE!', '', 2.4]);
    }],
    ['storm', async (f) => {
      f.cue('music', 'uni_hyper');
      f.cue('toast', ['A TIME AND SPACE STORM! STEER AROUND THE PURPLE CLOUDS!', 4]);
      await f.fly(1);
    }],
    ['home', async (f) => {
      f.cue('fade', [1, 0.15, '#ffffff']); await f.wait(0.2);
      f.cue('world', 'beta'); f.cruise(); f.cue('music', 'uni_home'); f.cue('fade', [0, 0.9]);
      await f.wait(1.5);
      await f.say([['water', 'Blue seas. Green hills. That is Beta!'], ['inferno', 'We are home. Take us down, nice and gently.']]);
      f.cue('world', 'sky');
      await f.fly(2);
    }],
    ['land', async (f) => {
      await f.shot('land', 5);
      f.cue('sfx', 'u_land');
      await f.say([['electro', 'Home at last. Now nobody peek into my workshop. I am building a SURPRISE.'], ['boulder', 'Is it a sandwich?'], ['electro', 'It is a bit bigger than a sandwich.']]);
      f.done();
    }],
  ],
};
export default { id: 'hyper2', name: 'THE WAY HOME', kind: 'flight', music: 'uni_nice', create: (app) => makeFlight(app, cfg) };
