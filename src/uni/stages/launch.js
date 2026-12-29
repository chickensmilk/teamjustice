// Stage 2: BLAST OFF! The upgraded starship leaves Beta, flies through the falling debris, jumps into hyperspace,
// meets "the monster" (one tentacle of Octavia) and is swatted into another universe. First person: see ../flight.js.
import { makeFlight, planet, smooth } from '../flight.js';
import { gfx } from '../gfx.js';

const SKY = { sky: ['#2a6fe0', '#8fc8ff', '#e4f3ff'], fog: ['#bfe0ff', 1300, 3400], sun: { dir: [0.3, 0.75, -0.5], color: '#fff4dc', power: 2.6 }, amb: { sky: '#cfe4ff', ground: '#9ab0c8', power: 1.1 }, stars: 0 };
const EDGE = { sky: ['#040a2c', '#1b3f96', '#5a9cf0'], fog: ['#1b3f96', 2600, 9000], sun: { dir: [0.3, 0.6, -0.6], color: '#fff4dc', power: 2.5 }, amb: { sky: '#9ab8ff', ground: '#3a5a9a', power: 0.9 }, stars: 0.6 };
const SPACE = { sky: ['#02030c', '#070a22', '#0c1234'], fog: null, sun: { dir: [0.4, 0.5, -0.6], color: '#fff0d8', power: 2.4 }, amb: { sky: '#8aa0ff', ground: '#2a2a5a', power: 0.75 }, rim: { color: '#9ad0ff', power: 1.1 }, stars: 1 };
const HYPER = { sky: ['#0a0630', '#2a1a8a', '#5a2ad0'], fog: null, sun: { dir: [0.2, 0.6, -0.6], color: '#cfe0ff', power: 2 }, amb: { sky: '#b0a0ff', ground: '#4a3a9a', power: 1 }, stars: 0 };
const DEEP = { sky: ['#05020f', '#1a0a3a', '#3a1466'], fog: null, sun: { dir: [0.5, 0.5, 0.6], color: '#e8d8ff', power: 2.3, disc: 0 }, amb: { sky: '#a890ff', ground: '#2a1a5a', power: 0.9 }, rim: { color: '#3fffd0', power: 1.2 }, stars: 0.8 };
const CANDY = { sky: ['#ff8ac8', '#ffd9a8', '#a8f0e0'], fog: null, sun: { dir: [0.3, 0.7, -0.5], color: '#fff0e0', power: 2.6 }, amb: { sky: '#ffd8ec', ground: '#a8e8d8', power: 1.2 }, rim: { color: '#fff0b0', power: 0.9 }, stars: 0.15 };

const cfg = {
  seed: 21, cockpit: 0, look: SKY, keep: ['world', 'arm', 'her'],
  sections: [
    { name: 'BLAST OFF!', len: 16500, speed: 480, look: SKY, wind: 0.8, guide: 'STEER WITH {move}.  HOLD {fire} TO SHOOT!',
      build(w) { w.decor(300, w.len, 150, ['cloudW'], { rr: [230, 800], r: [60, 170], flat: true }); w.scatter(1500, w.len - 500, 300, ['cloud', 'meteor', 'meteor'], { r: [15, 24], clear: 62 }); w.gems(700, w.len - 300, 130); for (let d = 3000; d < w.len; d += 3600) w.ring(d); } },
    { name: 'THE EDGE OF SPACE', len: 19000, speed: 540, look: EDGE, guide: 'DODGE OR SHOOT THE SPACE JUNK!',
      build(w) { w.decor(200, w.len, 190, ['junk', 'rock'], { rr: [260, 900], r: [20, 60] }); w.scatter(1100, w.len - 500, 215, ['junk', 'junk', 'rock', 'meteor'], { r: [15, 26], drift: 40 }); w.gems(600, w.len - 300, 135); for (let d = 2500; d < w.len; d += 3300) w.ring(d); w.wall(9000, ['junk']); w.wall(15500, ['junk', 'rock']); w.heart(11000); } },
    { name: 'THE ASTEROID BELT', len: 22500, speed: 600, look: SPACE, guide: 'FOLLOW THE GEMS THROUGH THE GAPS!',
      build(w) { w.decor(200, w.len, 150, ['rock', 'rock2'], { rr: [260, 1000], r: [25, 110] }); w.scatter(1100, w.len - 600, 190, ['rock', 'rock', 'rock2'], { r: [15, 30], drift: 55 }); w.gems(600, w.len - 300, 130); for (let d = 4200; d < w.len - 800; d += 3700) { w.wall(d, ['rock', 'rock2']); w.ring(d - 500); } w.heart(8000); w.heart(16500); } },
    { len: 12500, speed: 1250, look: HYPER, tunnel: true, wind: 0.75, guide: 'FLY THROUGH THE RINGS!', build(w) { w.hoops(1400, w.len - 400, 700); } },
  ],
  setup(f) {
    const beta = planet(2400, ['#2a6fd0', '#3aa850', '#c9b070', '#ffffff'], { seed: 5 }); beta.visible = false; f.root.add(beta); f.beta = beta;
    f.ship2 = f.actor('starship', { vis: false, act: 'fly' }); f.ship2.g.rotation.y = Math.PI;      // seen from outside: its nose towards -z, like the cockpit
    f.arm = f.actor('octavia_arm', { at: [0, -600, -1150], s: 4, vis: false, act: 'hide' });
    f.body = f.actor('octavia_body', { at: [0, -9000, -17000], s: 14, vis: false });
    const candy = planet(2300, ['#ff9ad0', '#fff0b0', '#a8f0e0', '#ffffff'], { seed: 9, bands: true, glow: '#ffd0f0' }); candy.position.set(500, -2900, -2300); candy.visible = false; f.root.add(candy); f.candy = candy;
  },
  cues: {
    /** Which world is out there: 'deep' (Octavia's corner of space) or 'candy' (the new universe). */
    world(wd, f) { f.warp = 0; f.spin = 0; f.spinA = 0; f.arm.g.visible = wd === 'deep'; f.body.g.visible = false; f.candy.visible = wd === 'candy'; gfx.setLook(wd === 'deep' ? DEEP : CANDY, 0); f.cfg.lines = wd === 'candy' ? 0.12 : 0.4; f.cruiseSpeed = wd === 'candy' ? 60 : 30; },
    arm(act, f) { f.arm.st.act = act; },
    /** Octavia herself comes out of the dark. */
    her(on, f) { f.body.g.visible = !!on; },
    warp(on, f) { f.warp = on ? 1 : 0; f.spin = on ? 2.6 : 0; if (!on) f.spinA = 0; },
  },
  shots: {
    // looking back: the ship climbs away and Beta gets small
    back: { air: true, enter(f) { f.beta.visible = true; f.ship2.g.visible = true; f.ship2.g.position.set(0, 0, 0); }, exit(f) { f.beta.visible = false; f.ship2.g.visible = false; },
      update(f, t) { const u = smooth(t / 5); f.beta.position.set(-500, -900 - u * 2500, 3600 + u * 9000); f.beta.rotation.y = t * 0.02; f.ship2.g.rotation.z = Math.sin(t * 1.3) * 0.1; f.cam(120 - u * 60, 46, -330 + u * 60, 0, 4, 0, 46); } },
    // the camera pulls far, far back: the ship is tiny, the "monster" is one tentacle, and behind them is HER
    pull: { enter(f) { f.ship2.g.visible = true; f.ship2.g.position.set(0, 0, 0); gfx.camera.far = 140000; gfx.camera.near = 12; gfx.camera.updateProjectionMatrix(); },
      exit(f) { f.ship2.g.visible = false; gfx.camera.far = 60000; gfx.camera.near = 2; gfx.camera.updateProjectionMatrix(); },
      update(f, t) {
        // over the ship's nose, looking back at it; then up and round and far, far away, until all of her is in the picture
        const a = smooth(t / 2.6), b = Math.pow(smooth((t - 1.8) / 7), 2.4), v = smooth((t - 0.9) / 3.6);
        f.cam(a * 520 + b * 9400, 110 + a * 380 + b * 4800, -400 + a * 1000 + b * 15600, 0, v * -1400, v * -15000, 50);
      } },
    // the swat
    swat: { enter(f) { f.ship2.g.visible = true; f.ship2.g.position.set(0, 0, 0); f.ship2.g.rotation.set(0, Math.PI, 0); f.hitDone = false; }, exit(f) { f.ship2.g.visible = false; f.ship2.g.rotation.set(0, Math.PI, 0); },
      update(f, t, dt) {
        const hit = t > 1.7, g = f.ship2.g;
        if (hit) { const q = t - 1.7; g.position.set(q * 900, q * 500, q * 2600); g.rotation.x += dt * 9; g.rotation.z += dt * 13; if (!f.hitDone) { f.hitDone = true; gfx.flash(0, 0, 0, '#ffffff', 3, 900, 0.5); gfx.burst([0, 0, 0], { n: 60, colors: ['#ffffff', '#7fe9ff', '#c9a0ff'], speed: 500, life: 0.9, size: 26 }); gfx.shake(12, 0.7); } }
        f.cam(620, 180, 520, g.position.x * 0.35, 60 + g.position.y * 0.35, -350 + g.position.z * 0.35, 52);
      } },
  },
  steps: [
    ['sky', async (f) => {
      f.cruise();
      await f.say([['electro', 'All nine of us are in. My new engines are at full power!'], ['inferno', 'Look out! Rocks are falling from the sky. Octavia must be bumping into moons!'], ['electro', 'Then steer around them. Or zap them with my new nose blasters!']]);
      for (const n of ['3', '2', '1']) { f.cue('banner', [n, '', 0.8]); f.cue('sfx', 'u_select'); await f.wait(0.8); }
      f.cue('shake', [5, 1.2]);
      await f.fly(0);
    }],
    ['edge', async (f) => { f.cue('toast', ['THE SKY IS TURNING DARK. WE ARE NEARLY IN SPACE!', 3]); await f.fly(1); }],
    ['belt', async (f) => { await f.fly(2); }],
    ['back', async (f) => {
      f.cue('look', [SPACE, 0.5]); f.cue('toast', ['GOODBYE FOR NOW, BETA!', 3.5]);
      await f.shot('back', 5); f.cruise();
    }],
    ['ready', async (f) => {
      f.cue('look', [SPACE, 0.5]); f.cruise();
      await f.say([['electro', 'We made it past all the debris. And past the atmosphere!'], ['inferno', 'Next stop: the giant creature. Everybody ready?']]);
      await f.ready();
    }],
    ['lever', async (f) => {
      f.cue('look', [SPACE, 0.5]); f.cruise();
      await f.say([['electro', 'Then pull the hyperspace lever!']]);
      await f.lever();
      f.cue('banner', ['JUMPING INTO HYPERSPACE!', '', 2.4]);
    }],
    ['hyper', async (f) => { f.cue('music', 'uni_hyper'); await f.fly(3); }],
    ['reveal', async (f) => {
      f.cue('fade', [1, 0.15, '#ffffff']); await f.wait(0.2);
      f.cue('world', 'deep'); f.cruise(); f.cue('music', 'uni_octavia'); f.cue('fade', [0, 0.8]);
      await f.wait(1.4);
      f.cue('arm', 'rise'); f.cue('sfx', 'u_morph'); f.cue('shake', [3, 1]); await f.wait(1.6);
      f.cue('arm', 'peek'); await f.wait(1.6);
      await f.say([['water', 'Whoa. What is THAT?'], ['boulder', 'A giant face! On a very, very long neck!']]);
      f.cue('arm', 'roar'); f.cue('sfx', 'u_boss_hit'); f.cue('shake', [6, 1.2]); await f.wait(1.4);
      await f.say([['inferno', 'That must be the monster. That must be Octavia!'], ['gust', 'Its eye is as big as our whole ship!'], ['electro', 'Hmm. My scanner says there is more of it. Let me zoom out. WAY out.']]);
      f.cue('arm', 'idle');
    }],
    ['movie', async (f) => {
      f.cue('world', 'deep'); f.cue('arm', 'idle'); f.cue('her', 1);
      await f.shot('pull', 7.5);
      f.cue('banner', ['THAT IS JUST ONE TENTACLE!', '', 3]); f.cue('sfx', 'u_alarm');
      await f.wait(3);
      await f.say([['polly', 'That is not the monster. That is just ONE TENTACLE!'], ['shine', 'And THAT is her eye. It is as big as a whole GALAXY!'], ['octavia_arm', 'WHO IS BUZZING AROUND MY TENTACLE? SHOO, LITTLE FLY!', 'OCTAVIA']]);
      f.cue('shot', 'swat'); f.cue('arm', 'windup'); await f.wait(1.1);
      f.cue('arm', 'swat'); await f.wait(2.3);
    }],
    ['warp', async (f) => {
      f.cue('world', 'deep'); f.cue('her', 0); f.cue('arm', 'hide'); f.cruise(); f.cue('warp', 1); f.cue('sfx', 'u_alarm'); f.cue('shake', [5, 6]);
      f.cue('banner', ['WE ARE WARPING THROUGH TIME AND SPACE!', '', 3.5]);
      await f.wait(3.6);
      await f.say([['electro', 'She hit us so hard that we are WARPING THROUGH TIME AND SPACE!'], ['icy', 'Hold on to something!']]);
      f.cue('sfx', 'u_portal'); f.cue('fade', [1, 0.6, '#ffffff']); await f.wait(0.8);
      f.cue('world', 'candy'); f.cue('music', 'uni_nice'); f.cue('fade', [0, 1.6]);
      await f.wait(2.6);
      await f.say([['plant', 'Everything is pink. And quiet. And it smells like candy.'], ['electro', 'These are not our stars. We are in a whole other universe!'], ['inferno', 'There is a planet down there. Let us land and look for help!']]);
      f.cue('fade', [0, 0, '#000000']);
      f.done();
    }],
  ],
};
export default { id: 'launch', name: 'BLAST OFF!', kind: 'flight', music: 'uni_launch', create: (app) => makeFlight(app, cfg) };
