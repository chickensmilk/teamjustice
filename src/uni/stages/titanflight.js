// Stage 9: THE JUSTICE TITAN flies to Octavia as one huge spaceship, and TRANSFORMS into the giant robot (a little movie).
// First person from the Titan's bridge: see ../flight.js. The fight is the next stage.
import { makeFlight, planet, smooth } from '../flight.js';
import { gfx } from '../gfx.js';
import { ui } from '../ui.js';
import { Chip } from '../../audio/chip.js';

const SPACE = { sky: ['#02030c', '#0a0c2a', '#141a44'], fog: null, sun: { dir: [0.4, 0.5, 0.6], color: '#fff0d8', power: 2.6 }, amb: { sky: '#8aa0ff', ground: '#2a2a5a', power: 0.85 }, rim: { color: '#9ad0ff', power: 1.2 }, stars: 1 };
const HYPER = { sky: ['#0a0630', '#2a1a8a', '#5a2ad0'], fog: null, sun: { dir: [0.2, 0.6, -0.6], color: '#cfe0ff', power: 2 }, amb: { sky: '#b0a0ff', ground: '#4a3a9a', power: 1 }, stars: 0 };
const DEEP = { sky: ['#05020f', '#1a0a3a', '#3a1466'], fog: null, sun: { dir: [0.5, 0.5, 0.6], color: '#f0e4ff', power: 2.6, disc: 0 }, amb: { sky: '#a890ff', ground: '#2a1a5a', power: 1 }, rim: { color: '#3fffd0', power: 1.3 }, stars: 0.8 };
const sfx = (n) => { try { Chip.sfx(n); } catch (e) { /* fine */ } };

// the movie: when each part calls out (seconds into the shot), and the camera's cuts
const CALLS = [[1.2, 'LEGS, READY!'], [4.6, 'LEFT ARM, READY!'], [5.6, 'RIGHT ARM, READY!'], [8.0, 'MISSILE SHIPS, READY!'], [9.4, 'CHEST, READY!'], [11.0, 'HEAD, READY!']];
const MOVIE = 15;

const cfg = {
  seed: 93, cockpit: 1, look: SPACE, keep: ['world'], crew: ['inferno', 'electro', 'sunny', 'ooma', 'pixel', 'boulder', 'neon'],
  sections: [
    { name: 'THE JUSTICE TITAN', len: 17000, speed: 560, look: SPACE, guide: 'STEER WITH {move}.  HOLD {fire} TO SHOOT!',
      build(w) { w.decor(200, w.len, 160, ['rock', 'rock2', 'junk'], { rr: [260, 1000], r: [25, 100] }); w.scatter(1200, w.len - 600, 200, ['rock', 'rock2', 'junk'], { r: [15, 28], drift: 50 }); w.gems(600, w.len - 300, 130); for (let d = 3500; d < w.len - 800; d += 4200) { w.wall(d, ['rock', 'rock2']); w.ring(d - 500); } w.heart(9000); } },
    { len: 11500, speed: 1250, look: HYPER, tunnel: true, wind: 0.75, guide: 'FLY THROUGH THE RINGS!', build(w) { w.hoops(1400, w.len - 400, 700); } },
    { name: "OCTAVIA'S INK", len: 24000, speed: 600, look: DEEP, guide: 'SHOOT THE INK BLOBS AND THE INKLINGS!',
      build(w) {
        w.decor(200, w.len, 170, ['ink'], { rr: [260, 900], r: [25, 90] }); w.scatter(1200, w.len - 600, 210, ['ink'], { r: [16, 30], drift: 70 }); w.gems(600, w.len - 300, 130);
        for (let d = 3000; d < w.len - 1000; d += 3400) { const [px, py] = w.path(d), side = w.rnd() < 0.5 ? -1 : 1; for (let i = 0; i < 7; i++) w.add('inkling', d + i * 45, px + side * (70 + i * 6), py + Math.sin(i * 1.1) * 40, 11, { vx: side * 260, vy: (w.rnd() - 0.5) * 80 }); }
        w.wall(10000, ['ink']); w.wall(17500, ['ink', 'inkling']); w.wall(22000, ['ink']); w.ring(9500); w.ring(17000); w.ring(21500); w.heart(8000); w.heart(15000);
      } },
  ],
  setup(f) {
    const home = planet(2200, ['#3a8ad8', '#58b858', '#e0c070', '#ffffff'], { seed: 12 }); home.position.set(-1500, -2600, 2600); f.root.add(home); f.home = home;
    f.far = f.actor('octavia_far', { parent: gfx.backdrop, at: [0, -5200, -15000], s: 9, vis: false });
    f.body = f.actor('octavia_body', { parent: gfx.backdrop, at: [0, -9500, -16000], s: 14, vis: false });
    f.titan = f.actor('titan', { vis: false, act: 'fly', state: { form: 0, thrust: 1 } });
  },
  cues: {
    /** 'home': over the gathering planet. 'deep': Octavia fills the sky ahead (cheap). 'movie': the real her, behind the robot. */
    world(wd, f) { f.home.visible = wd === 'home'; f.far.g.visible = wd === 'deep'; f.body.g.visible = wd === 'movie'; gfx.setLook(wd === 'home' ? SPACE : DEEP, 0); f.cruiseSpeed = wd === 'home' ? 220 : 60; },
  },
  shots: {
    // the whole ship sails past the camera
    ship: { air: true, enter(f) { const tt = f.titan; tt.g.visible = true; tt.st.form = 0; tt.st.act = 'fly'; tt.g.rotation.set(0, 0, 0); }, exit(f) { f.titan.g.visible = false; },
      update(f, t) { const u = t / 5; f.titan.g.position.set(0, 0, -260 + u * 420); f.cam(190 - u * 60, 70 - u * 30, 260, 0, 10 + u * 10, f.titan.g.position.z + 60, 50); } },
    // TRANSFORM! Seen from outside, shot after shot, while s.form goes 0 → 1
    transform: {
      enter(f) { const tt = f.titan; tt.g.visible = true; tt.g.position.set(0, 0, 0); tt.g.rotation.set(0, 0, 0); tt.st.form = 0; tt.st.act = 'fly'; f.called = 0; f.posed = false; sfx('u_transform'); },
      exit(f) { f.titan.g.visible = false; },
      update(f, t) {
        const tt = f.titan, form = smooth((t - 0.8) / 11.4); tt.st.form = form; tt.st.act = t > 12.6 ? 'cheer' : form > 0.9 ? 'idle' : 'fly';
        while (f.called < CALLS.length && t >= CALLS[f.called][0]) { ui.toast(CALLS[f.called][1], 1.3); sfx('u_ready'); gfx.shake(2.5, 0.3); f.called++; }
        const a = t * 0.35;
        if (t < 2.6) f.cam(230 - t * 20, 30, 150, 0, 40 + t * 10, 30, 50);                                       // 1: the ship rears up
        else if (t < 5) f.cam(70, 6, 120 - (t - 2.6) * 12, 0, 26, 0, 46);                                         // 2: low, at the legs locking
        else if (t < 7.6) f.cam(Math.sin(a) * 190, 70, Math.cos(a) * 190, 0, 56, 0, 50);                          // 3: round it as the arms sweep out
        else if (t < 10) f.cam(-46 + (t - 7.6) * 10, 74, 96 - (t - 7.6) * 8, 0, 62, 0, 40);                       // 4: the chest and the emblem
        else if (t < 12.4) f.cam(26 - (t - 10) * 8, 104, 58 - (t - 10) * 5, 0, 90, 4, 34);                        // 5: the head rises, the eyes light
        else f.cam(Math.sin((t - 12.4) * 0.25) * 60, 14, 210 + (t - 12.4) * 14, 0, 62, 0, 50);                    // 6: the pose, from below, her eye behind
        if (t >= 12.4 && !f.posed) { f.posed = true; gfx.flash(0, 60, 40, '#ffffff', 4, 600, 0.7); gfx.burst([0, 60, 20], { n: 90, colors: ['#ffd23f', '#ffffff', '#7fd6ff'], speed: 320, life: 1.1, size: 12 }); gfx.shake(8, 0.8); ui.banner('THE JUSTICE TITAN!', '', 3); sfx('u_win'); }
      },
    },
    // the robot, tiny, before her eye
    face: { enter(f) { const tt = f.titan; tt.g.visible = true; tt.st.form = 1; tt.st.act = 'idle'; tt.g.position.set(0, 0, 0); tt.g.rotation.set(0, Math.PI, 0); }, exit(f) { f.titan.g.visible = false; },
      update(f, t) { const u = smooth(t / 6); f.cam(90 + u * 160, 120 + u * 190, 230 + u * 600, 0, 40 - u * 60, -400, 52); } },
  },
  steps: [
    ['start', async (f) => {
      f.cue('world', 'home'); f.cue('shot', 'ship');
      await f.wait(4.6); f.cruise();
      await f.say([['electro', 'Every hero is at a station. Two ships for each arm, two for each leg. All systems go!'], ['inferno', 'Then let us go and find Octavia. Watch out for the rocks!']]);
      await f.fly(0);
    }],
    ['ready', async (f) => {
      f.cue('world', 'home'); f.cruise();
      await f.say([['inferno', 'Heroes of ten universes... is everybody ready?']]);
      await f.ready();
      await f.lever();
      f.cue('banner', ['JUMPING INTO HYPERSPACE!', '', 2.4]);
    }],
    ['hyper', async (f) => { f.cue('music', 'uni_hyper'); await f.fly(1); }],
    ['approach', async (f) => {
      f.cue('fade', [1, 0.15, '#ffffff']); await f.wait(0.2);
      f.cue('world', 'deep'); f.cruise(); f.cue('music', 'uni_octavia'); f.cue('fade', [0, 0.9]);
      await f.wait(1.6);
      await f.say([['octavia_arm', 'YOU AGAIN? AND YOU BROUGHT A BIGGER FLY! INKLINGS, SPLAT THEM!', 'OCTAVIA'], ['water', 'Ink blobs, coming in fast. Zap them!']]);
      await f.fly(2);
    }],
    ['movie', async (f) => {
      f.cue('world', 'deep'); f.cruise();
      await f.say([['electro', 'This is close enough. Everybody, it is time.'], ['electro', 'JUSTICE TITAN... TRANSFORM!']]);
      f.cue('world', 'movie'); f.cue('music', 'uni_titan');
      await f.shot('transform', MOVIE);
      await f.shot('face', 3.5);
      await f.say([['octavia_arm', 'A TOY ROBOT? HOW SWEET. COME HERE AND LET ME SQUISH YOU!', 'OCTAVIA'], ['inferno', 'Team Justice, and every hero of ten universes... GO!']]);
      f.done();
    }],
  ],
};
export default { id: 'titanflight', name: 'THE JUSTICE TITAN', kind: 'flight', music: 'uni_titan', create: (app) => makeFlight(app, cfg) };
