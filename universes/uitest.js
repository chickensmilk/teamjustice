// A page for looking at ui.js and input.js without the game (players never see it; it is not part of the build).
//   /universes/uitest.html?show=hud            what to open: hud, say, menu, title, lobby, pick, ask, credits, touch,
//                                              banner, toast, loading, cross, marker, fade (several: show=hud,say)
//   &players=2  &mode=walk|robot|gunner|flight|menu  &go=TALK  &boss=1  &online=1  &tricks=1  &edge=1 (marker off screen)
//   &pick=all (every hero)  &line=2 (which line of the talk)  &debug=1 (the pads' numbers)  &power=1 (mouseIsPower)
//   &nofaces=1 (no 3D faces: the letters instead)
import { ui } from '../src/uni/ui.js';
import { input } from '../src/uni/input.js';
import { gfx } from '../src/uni/gfx.js';
import { HEROES, TEAMS } from '../src/uni/heroes.js';

const Q = new URLSearchParams(location.search), show = (Q.get('show') || 'hud').split(','), has = (n) => show.includes(n);
const view = document.getElementById('view'), game = document.getElementById('game'), dbg = document.getElementById('dbg');
const T = window.T = { ui, input, log: [], frames: 0 };

// a painted picture where the 3D world would be
function paint() {
  const w = view.width = view.clientWidth, h = view.height = view.clientHeight, c = view.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#2d6fd8'); sky.addColorStop(0.55, '#9fd0ff'); sky.addColorStop(0.56, '#6fbf6a'); sky.addColorStop(1, '#2f7a3c');
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,255,255,.85)'; for (const [x, y, r] of [[0.2, 0.22, 0.07], [0.27, 0.2, 0.05], [0.7, 0.3, 0.08], [0.78, 0.28, 0.05]]) { c.beginPath(); c.ellipse(x * w, y * h, r * w, r * w * 0.4, 0, 0, 7); c.fill(); }
  c.fillStyle = '#e8b04a'; c.beginPath(); c.ellipse(w / 2, h * 0.7, Math.min(w, h) * 0.06, Math.min(w, h) * 0.11, 0, 0, 7); c.fill();
}
paint(); window.addEventListener('resize', paint);

// the real faces need the game's renderer: it gets a canvas of its own that nobody sees
if (!Q.get('nofaces')) { try { gfx.init(document.createElement('canvas')); } catch (e) { console.warn('no 3D here: letters for faces', e); } }

input.init(view); ui.init(game); ui.loading(null);
ui.onPause = () => { T.log.push('pause'); pauseMenu(); };
ui.onSound = (n) => { T.sounds = (T.sounds || 0) + 1; T.lastSound = n; };
input.setPlayers(Q.get('players') === '2' ? 2 : 1); input.mouseIsPower = Q.get('power') === '1';
if (Q.get('debug')) dbg.style.display = 'block';

const two = Q.get('players') === '2', state = {
  hearts: 2, lives: 2, gems: 37,
  teams: two ? [{ members: TEAMS.justice.members, active: 2, label: 'P1', color: '#ffd23f' }, { members: TEAMS.nice.members, active: 0, label: 'P2', color: '#ff6fa8' }] : [{ members: TEAMS[Q.get('team') || 'justice'].members, active: 2, label: '' }],
  boss: Q.get('boss') ? { name: 'THE SHADOW EMPEROR', k: 0.62 } : null,
  wave: Q.get('tricks') ? 0.6 : null, jets: Q.get('tricks') ? [1, 0.45] : null, stage: 'THE CRYSTAL CAVERNS',
};
T.state = state;
const LINES = [
  { who: 'inferno', text: 'Team Justice! The door between the universes is open. Who is coming with me?' },
  { who: 'sunny', text: 'We are! The League of Niceness never says no to a friend.' },
  { who: null, name: 'A STRANGE VOICE', text: 'You will never find all four keys...', color: '#b08cff' },
  { who: 'magmara', text: 'Stand back. I will melt this wall.' },
  { who: null, text: 'The ground starts to shake.' },
];
function pauseMenu() {
  ui.menu({ title: 'PAUSED', items: [{ text: 'KEEP PLAYING' }, { text: 'START THE STAGE AGAIN' }, { text: 'PICTURE: BEST', note: 'FAST' }, { text: 'PLAY ONLINE', off: true }, { text: 'BACK TO THE TITLE' }], back: true }).then((i) => T.log.push('menu:' + i));
}

if (has('hud') || has('touch') || has('say') || has('marker') || has('cross')) {
  ui.play(true); ui.hud(state);
  input.setMode(Q.get('mode') || 'walk'); if (Q.get('go')) input.setGo(Q.get('go'));
  if (Q.get('labels')) input.setLabels({ power: 'BLAST', swap: 'CLIMB OUT' });
  if (has('hud')) { ui.guide('FIND THE FOUR KEYS OF THE UNIVERSES'); ui.prompt(input.names(0).go + ': TALK'); }
  if (Q.get('online')) ui.roster([{ seat: 0, players: 2, label: 'RICH', color: '#ffd23f', you: true }, { seat: 1, players: 1, label: 'MIA', color: '#ff6fa8' }, { seat: 2, players: 1, label: 'SAM', color: '#28d8ff' }]);
}
if (has('say')) ui.say(LINES.slice(+(Q.get('line') || 0)), {}).then(() => T.log.push('said'));
if (has('menu')) pauseMenu();
if (has('title')) ui.menu({ logo: true, plain: true, foot: 'A GAME BY THE TEAM JUSTICE KIDS', items: [{ text: 'PLAY' }, { text: 'TWO PLAYERS' }, { text: 'PLAY ONLINE' }, { text: 'HOW TO PLAY' }], sel: 0 }).then((i) => T.log.push('menu:' + i));
if (has('long')) ui.menu({ title: 'CHOOSE A STAGE', sub: 'EIGHT PLACES IN FOUR UNIVERSES', back: true, items: ['THE HANGAR', 'NICE CITY', 'THE DINO VALLEY', 'THE LAVA STAIRS', 'NEON HARBOUR', 'THE STAR ROAD', 'THE SHADOW FORT', 'THE LAST DOOR'].map((t, i) => ({ text: t, note: i < 3 ? 'BEST 2:1' + i : '', off: i > 5 })) }).then((i) => T.log.push('menu:' + i));
if (has('lobby')) {
  const names = ['RICH (YOU)']; const paint2 = () => ui.retitle({ sub: 'TELL YOUR FRIENDS THIS CODE:\nKQ7M\n\n' + names.join('  -  '), items: [{ text: 'START THE GAME', off: names.length < 2 }, { text: 'LEAVE' }] });
  ui.menu({ title: 'YOUR GAME', sub: '', items: [{ text: 'START THE GAME', off: true }, { text: 'LEAVE' }], sel: 1, back: true }).then((i) => T.log.push('menu:' + i));
  paint2(); setTimeout(() => { names.push('MIA'); paint2(); }, 1500); setTimeout(() => { names.push('SAM'); paint2(); }, 3000);
}
if (has('pick')) {
  const ids = Q.get('pick') === 'all' ? Object.keys(HEROES) : TEAMS[Q.get('team') || 'justice'].members;
  ui.pick({ title: 'PICK YOUR HERO', sub: Q.get('pick') === 'all' ? '' : 'TEAM JUSTICE', items: ids.map((id, i) => ({ id, name: HEROES[id].name, sub: HEROES[id].powerName, off: i === 4 })), sel: ids[1], cols: +Q.get('cols') || undefined }).then((id) => T.log.push('pick:' + id));
}
if (has('ask')) ui.ask({ title: 'JOIN A GAME', sub: 'TYPE THE CODE YOUR FRIEND SEES', length: +(Q.get('length') || 4), keys: Q.get('keys') || undefined }).then((v) => T.log.push('ask:' + v));
if (has('credits')) ui.credits(['#A GAME BY', 'THE TEAM JUSTICE KIDS', '', '#THE HEROES', ...Object.values(HEROES).map((x) => x.name), '', '#THE STORY', 'TOLD OUT LOUD, ONE STAGE AT A TIME', '', '#THANK YOU FOR PLAYING', 'SEE YOU IN THE NEXT UNIVERSE'], { logo: true, speed: +Q.get('speed') || undefined }).then(() => T.log.push('credits'));
if (has('banner')) ui.banner('THE CRYSTAL CAVERNS', 'UNIVERSE TWO', 600);
if (has('toast')) ui.toast('YOU FOUND A SECRET TRICK!', 600);
if (has('loading')) ui.loading('WARMING UP THE ENGINES...');
if (has('fade')) ui.fade(0.6, 0.2);

let last = performance.now(), t = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt; T.frames++;
  input.poll(dt);
  if (T.before) T.before();
  ui.update(dt);
  if (has('marker') || has('hud')) { if (Q.get('edge')) ui.marker(1.3, 0.35, true, '120 M'); else if (Q.get('edge2')) ui.marker(-0.2, 1.2, true, 'THE KEY'); else ui.marker(0.62, 0.52, true, has('marker') ? 'THE DOOR' : ''); }
  if (has('cross')) ui.cross(input.pads[0].aimX, input.pads[0].aimY, true, '#ffe14d');
  const p = input.pads[0];
  if (Q.get('debug')) dbg.textContent = 'mx ' + p.mx.toFixed(2) + '  mz ' + p.mz.toFixed(2) + '\nlook ' + p.lookX.toFixed(3) + ' ' + p.lookY.toFixed(3) + '\naim ' + p.aimX.toFixed(2) + ' ' + p.aimY.toFixed(2) + (p.pointer ? ' (pointer)' : '') + '\n' + ['jump', 'power', 'swap', 'go', 'fire'].filter((n) => p[n]).join(' ') + '\ndevice ' + input.device(0) + '  mode ' + input.mode + '\n' + JSON.stringify(input.names(0));
  // what happened, for the scripts that test this page
  T.pad = { ...p }; T.any = { ...input.any };
  for (const n of ['jumpJust', 'powerJust', 'swapJust', 'goJust', 'fireJust']) if (p[n]) T.log.push(n);
  if (input.any.pauseJust) T.log.push('pauseJust');
  T.look = (T.look || 0) + p.lookX; T.lookY = (T.lookY || 0) + p.lookY;
  input.endFrame();
  requestAnimationFrame(frame);
}
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => { window.__ready = true; });
requestAnimationFrame(frame);
