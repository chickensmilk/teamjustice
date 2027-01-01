// Team Justice: Heroes of the Universes. The game around the stages: the title, saving, pausing, going from stage to stage,
// and playing together online.
//
// A stage is a file in src/uni/stages/: its default export is { id, name, kind, ... }.
//   kind 'walk' (or none): a place to walk around in: see world.js.
//   any other kind:  { id, name, kind: 'flight' | 'film' | ..., music, async create(app) → scene }   where
//       scene = { update(dt), dispose(), onNet?(data, fromSeat), catchUp?() → json, applyCatchUp?(json) }
//     The scene draws with gfx (gfx.open(look) → the root to add things to), reads input.pads, and uses:
//       app.G                      { hearts, lives, gems, heroes, leagues, flags, ... } the game so far
//       app.host                   true on the device that runs the story (always true when not online)
//       await app.say([[who, 'Words.', 'NAME'], ...])     the talking box, on every device (host only)
//       app.loseHeart(n) → 'ok' | 'life' | 'over'         (host only) a heart is lost; 'life': a whole life went, go back to a checkpoint
//       app.hud(extra)             paint the hearts, lives and gems (extra: { boss: { name, k }, stage })
//       app.stageDone(nextId?)     (host only) the stage is won
//       app.send(data, loose)      online: host → every guest, guest → host; arrives in the other scene's onNet(data, fromSeat)
//       app.net                    net.js (app.net.active, .isHost, .me, .roster, .playerCount)
import { gfx } from './gfx.js';
import { ui } from './ui.js';
import { input } from './input.js';
import { net } from './net.js';
import { HEROES, TEAMS } from './heroes.js';
import { MODELS } from './models.js';
import { World, makeModel, STOP } from './world.js';
import { wireNet } from './netplay.js';
import { k } from '../sky3d/kit.js';
import { Chip } from '../audio/chip.js';

const SAVE = 'team-justice-uni-save-v1';
const files = import.meta.glob('./stages/*.js');
const NINE = TEAMS.justice.members, NO_ELECTRO = NINE.filter((h) => h !== 'electro');
const withTeams = (base, ...teams) => [...base, ...teams.flatMap((t) => TEAMS[t].members)];
/** The stages in order, and who is on the team when each begins. */
export const STAGES = [
  { id: 'home', name: 'TEAM JUSTICE BASE', heroes: NINE, leagues: ['justice'] },
  { id: 'launch', name: 'BLAST OFF!', heroes: NINE, leagues: ['justice'] },
  { id: 'nice', name: 'THE LEAGUE OF NICENESS', heroes: NINE, leagues: ['justice'] },
  { id: 'hyper2', name: 'THE WAY HOME', heroes: withTeams(NINE, 'nice'), leagues: ['justice', 'nice'] },
  { id: 'home2', name: "ELECTRO'S SURPRISE", heroes: withTeams(NINE, 'nice'), leagues: ['justice', 'nice'] },
  { id: 'past', name: 'LONG, LONG AGO', heroes: withTeams(NO_ELECTRO, 'nice'), leagues: ['justice', 'nice'] },
  { id: 'future', name: 'THE YEARS TO COME', heroes: withTeams(NO_ELECTRO, 'nice', 'ancient'), leagues: ['justice', 'nice', 'ancient'] },
  { id: 'gather', name: 'THE GATHERING', heroes: withTeams(NINE, 'nice', 'ancient', 'future'), leagues: ['justice', 'nice', 'ancient', 'future'] },
  { id: 'titanflight', name: 'THE JUSTICE TITAN', all: true },
  { id: 'octavia', name: 'OCTAVIA', all: true },
  { id: 'evil', name: 'THE UNIVERSE OF EVIL', all: true },
  { id: 'giant', name: 'THE GIANT UNIVERSE', all: true },
  { id: 'ocean', name: 'THE OCEAN UNIVERSE', all: true },
  { id: 'donut', name: 'THE DONUT UNIVERSE', all: true },
  { id: 'clock', name: 'THE CLOCKWORK UNIVERSE', all: true },
  { id: 'mirror', name: 'THE MIRROR UNIVERSE', all: true },
  { id: 'ending', name: 'HOME AT LAST', all: true },
];
for (const s of STAGES) if (s.all) { s.heroes = withTeams(NINE, 'nice', 'ancient', 'future'); s.leagues = ['justice', 'nice', 'ancient', 'future']; }
const stageAt = (id) => STAGES.find((s) => s.id === id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PREFS = 'team-justice-uni-controls';
const sfx = (n) => { try { Chip.sfx(n); } catch (e) { /* not there */ } };
const song = (n) => { try { Chip.play(n); } catch (e) { /* not there */ } };
Chip.remember(false); // music and sound effects as the player left them

export const app = {
  G: null, scene: null, def: null, paused: false, busy: false, loading: false, queue: [], net, talk: null, talkId: 0, mode: 'title',
  get host() { return !net.active || net.isHost; },
  // how this player likes to play: look 'drag' (hold the mouse button) | 'move' (just move the mouse), view 'third' | 'first', solo: the team is warped into one hero
  prefs: { look: 'drag', view: 'third', solo: false }, soloNet: true,
  setPref(key, v) { this.prefs[key] = v; if (key === 'look') input.freeLook = v === 'move'; try { localStorage.setItem(PREFS, JSON.stringify(this.prefs)); } catch (e) { /* private mode */ } },
  get solo() { return net.active ? this.soloNet : this.prefs.solo; }, // online the friends start warped in: there are enough heroes about
  setSolo(on) { if (net.active) this.soloNet = on; else this.setPref('solo', on); },
  async controls() {
    for (let sel = 0; ;) {
      const w = this.scene instanceof World ? this.scene : null, P = this.prefs, items = [], acts = [], add = (text, note, fn) => { items.push({ text, note }); acts.push(fn); };
      if (!input.touch) add('MOVE THE CAMERA', P.look === 'move' ? 'JUST MOVE THE MOUSE' : 'CLICK AND HOLD', () => this.setPref('look', P.look === 'move' ? 'drag' : 'move'));
      add('VIEW ON PLANETS', P.view === 'first' ? 'FIRST PERSON' : 'THIRD PERSON', () => { this.setPref('view', P.view === 'first' ? 'third' : 'first'); if (w && !w.robot) w.viewChanged(); });
      add('THE TEAM', this.solo ? 'WARPED INTO ONE HERO' : 'WALKS WITH YOU', () => { if (w && !w.robot) w.warpTeam(); else this.setSolo(!this.solo); });
      items.push({ text: 'BACK' });
      const i = await ui.menu({ title: 'CONTROLS', items, back: true, sel });
      if (i < 0 || i >= acts.length) return;
      sel = i; acts[i]();
    }
  },

  // =========================================================== starting up
  async start() {
    const canvas = document.getElementById('view');
    gfx.init(canvas); input.init(canvas); ui.init(document.getElementById('game'));
    this.load();
    ui.onPause = () => this.pause(); input.onUnlock = () => this.pause();
    try { Object.assign(this.prefs, JSON.parse(localStorage.getItem(PREFS) || '{}')); } catch (e) { /* the usual ones */ }
    input.freeLook = this.prefs.look === 'move';
    wireNet(this); this.wire();
    let last = performance.now(), frames = 0;
    const frame = (now) => {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
      input.wantLock = input.freeLook && input.players === 1 && this.mode === 'play' && !ui.open && !this.paused && !this.loading && this.scene instanceof World;
      input.poll(dt);
      try {
        ui.update(dt);
        if (input.any.pauseJust && this.mode === 'play' && !ui.open) this.pause();
        if (this.scene && !this.paused && !this.loading) this.scene.update(dt);
      } catch (e) { if (!this.crashed) { this.crashed = true; console.error('the game stopped', e); } }
      gfx.render(dt); if (++frames === 3) window.__started = true; if (frames === 600) gfx.bootOk();
      input.endFrame();
    };
    requestAnimationFrame(frame);
    ui.loading(null);
    const q = new URLSearchParams(location.search);
    if (q.get('p') === '2') input.setPlayers(2);
    if (q.get('go') === 'card') { await this.setScene(titleScene(this, true)); ui.play(false); const l = ui.logo(); l.style.cssText = 'position:absolute;left:50%;top:1%;width:43%;transform:translateX(-50%);z-index:50'; document.getElementById('game').appendChild(l); await ui.fade(0, 0); return; }
    if (q.get('go')) { const [id, x, y, z] = q.get('go').split(':'); this.newGame(false); await this.runStage(id); if (x !== undefined && this.scene instanceof World) this.scene.cmd('tele', [+x, +y, +z, +(q.get('yaw') || 0)]); return; }
    this.title();
  },
  fresh() { return { stage: 'home', hearts: 3, lives: 3, gems: 0, heroes: NINE.slice(), leagues: ['justice'], flags: {}, seat: [{ team: 'justice', hero: 'inferno' }, { team: 'justice', hero: 'water' }], told: {}, done: [], played: false }; },
  load() {
    this.G = this.fresh();
    try { const s = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (s && typeof s === 'object') { for (const key of ['stage', 'gems', 'flags', 'seat', 'told', 'done', 'played']) if (s[key] !== undefined) this.G[key] = s[key]; if (!stageAt(this.G.stage)) this.G.stage = 'home'; } } catch (e) { /* a broken save: start again */ }
  },
  save() { const G = this.G; try { localStorage.setItem(SAVE, JSON.stringify({ stage: G.stage, gems: G.gems, flags: G.flags, seat: G.seat, told: G.told, done: G.done, played: G.played })); } catch (e) { /* private mode */ } },
  /** Start the story again. What was unlocked stays unlocked. */
  newGame(keep = true) { const old = this.G, G = this.G = this.fresh(); if (keep && old) { G.done = old.done; G.told = old.told; G.seat = old.seat; } G.played = true; },

  // =========================================================== the title and its menus
  async title() {
    this.mode = 'title'; this.paused = false;
    await this.setScene(titleScene(this)); song('uni_title'); ui.play(false); input.setMode('menu');
    await ui.fade(0, 0.5);
    for (;;) {
      const G = this.G, can = G.played, items = [], acts = [];
      const add = (text, fn, note) => { items.push({ text, note }); acts.push(fn); };
      if (can) add('CONTINUE', () => this.play(G.stage), (stageAt(G.stage) || {}).name);
      add('NEW GAME', () => { this.newGame(); return this.play('home'); });
      if (G.done.length) add('CHOOSE A STAGE', () => this.chooseStage());
      add('PLAY ONLINE', () => this.online());
      if (!input.touch) add('PLAYERS ON THIS COMPUTER', () => { input.setPlayers(input.players === 2 ? 1 : 2); }, input.players === 2 ? '2' : '1');
      add('GRAPHICS', () => { gfx.setQuality(gfx.quality === 'best' ? 'fast' : 'best'); }, gfx.quality === 'best' ? 'BEST' : 'FAST');
      add('CONTROLS', () => this.controls());
      add('HOW TO PLAY', () => this.howTo());
      add('MORE GAMES', () => { location.href = '../'; return 'stay'; });
      const i = await ui.menu({ logo: true, plain: true, items, sel: this.titleSel || 0, foot: 'A GAME BY TEAM JUSTICE GAMES' });
      if (i < 0) continue;
      this.titleSel = i;
      sfx('u_select');
      const r = await acts[i]();
      if (r === 'play') return;
    }
  },
  async chooseStage() {
    const G = this.G, open = STAGES.filter((s, i) => i === 0 || G.done.includes(STAGES[i - 1].id) || G.done.includes(s.id) || s.id === G.stage);
    const i = await ui.menu({ title: 'CHOOSE A STAGE', items: [...open.map((s, n) => ({ text: (n + 1) + '. ' + s.name, note: G.done.includes(s.id) ? 'DONE' : '' })), { text: 'BACK' }], back: true, sel: Math.max(0, open.findIndex((s) => s.id === G.stage)) });
    if (i < 0 || i >= open.length) return null;
    return this.play(open[i].id);
  },
  async howTo() {
    const n = input.names(0), two = input.players === 2, n2 = two ? input.names(1) : null;
    const line = (m, who) => `${who}MOVE: ${m.move}   JUMP: ${m.jump}   POWER: ${m.power}   SWAP HERO: ${m.swap}   TALK / USE: ${m.go}   RUN: ${two ? '' : 'HOLD '}${m.run}`;
    const sub = [line(n, two ? 'P1  ' : ''), two ? line(n2, 'P2  ') : `LOOK AROUND: ${n.look}   FIRST PERSON: ${n.view}`, `WARP THE TEAM INTO ONE HERO: ${n.team}`, 'PAUSE: ' + (input.touch ? 'THE II BUTTON' : 'P or BACKSPACE, or the II button'), '',
      'HOLD JUMP TO JUMP HIGHER.  JUMP ON MOST BAD GUYS TO BOP THEM.', '', 'SECRET TRICKS', (input.device(0) === 'keys' ? n.fly + ', OR ' : '') + 'JUMP + POWER TOGETHER:  FLY FOR 3 SECONDS. LET GO AND STEER!', 'HOLD SWAP + POWER:  THE TEAM WAVE', 'HOLD SWAP:  CHOOSE ANY HERO'].join('\n');
    await ui.menu({ title: 'HOW TO PLAY', sub, items: [{ text: 'OK' }], back: true });
  },
  /** Start playing at a stage (from the title or the lobby). */
  async play(id) {
    this.mode = 'play'; this.G.played = true; this.G.stage = id;
    await ui.fade(1, 0.4);
    await this.runStage(id);
    return 'play';
  },

  // ---- online
  async online() {
    const i = await ui.menu({ title: 'PLAY ONLINE', sub: 'UP TO 7 PLAYERS.  ONE DEVICE HOSTS THE GAME AND GETS A CODE.\nTHE OTHERS JOIN WITH THE CODE.  IT WORKS BEST ON THE SAME WI-FI.', items: [{ text: 'HOST A GAME' }, { text: 'JOIN A GAME' }, { text: 'BACK' }], back: true });
    if (i === 0) return this.hostGame();
    if (i === 1) return this.joinGame();
    return null;
  },
  rosterText() { return net.roster.map((e) => (e.seat === 0 ? 'HOST' : 'DEVICE ' + (e.seat + 1)) + (e.players === 2 ? ' (2 PLAYERS)' : '') + (e.seat === net.me ? '  ← YOU' : '')).join('\n') + '\n\n' + net.playerCount + ' OF 7 PLAYERS'; },
  async hostGame() {
    ui.loading('MAKING A GAME CODE...');
    try { await net.host({ players: input.players }); } catch (e) { ui.loading(null); ui.toast(e.message || 'COULD NOT START A GAME.', 4); return null; }
    ui.loading(null); sfx('u_join'); this.soloNet = true;
    for (;;) {
      const G = this.G, items = [{ text: 'START A NEW GAME' }];
      if (G.played) items.push({ text: 'CONTINUE', note: (stageAt(G.stage) || {}).name });
      if (G.done.length) items.push({ text: 'CHOOSE A STAGE' });
      items.push({ text: 'STOP HOSTING' });
      this.lobby = () => ({ title: 'GAME CODE:  ' + net.code, sub: 'TELL YOUR FRIENDS THIS CODE. THEY CHOOSE "PLAY ONLINE", THEN "JOIN A GAME".\n\n' + this.rosterText() });
      const i = await ui.menu({ ...this.lobby(), items, sel: 0 });
      this.lobby = null;
      const pick = i < 0 ? '' : items[i].text;
      if (pick === 'START A NEW GAME') { this.newGame(); return this.play('home'); }
      if (pick === 'CONTINUE') return this.play(G.stage);
      if (pick === 'CHOOSE A STAGE') { const r = await this.chooseStage(); if (r === 'play') return r; continue; }
      if (pick === 'STOP HOSTING') { net.leave(); return null; }
    }
  },
  async joinGame() {
    const typed = await ui.ask({ title: 'TYPE THE GAME CODE', sub: 'THE HOST SEES IT ON THEIR SCREEN', length: 5 });
    if (!typed) return null;
    ui.loading('JOINING...');
    try { await net.join(net.cleanCode ? net.cleanCode(typed) : typed, { players: input.players }); } catch (e) { ui.loading(null); ui.toast(e.message || 'COULD NOT JOIN THAT GAME.', 4); return null; }
    ui.loading(null); sfx('u_join'); this.soloNet = true;
    this.waiting = true;
    this.lobby = () => ({ title: 'YOU ARE IN GAME  ' + net.code, sub: 'WAITING FOR THE HOST TO START...\n\n' + this.rosterText() });
    while (this.waiting && net.active) {
      const i = await ui.menu({ ...this.lobby(), items: [{ text: 'LEAVE' }] });
      if (i === 0) { this.waiting = false; this.lobby = null; net.leave(); return null; }
    }
    this.lobby = null;
    return this.mode === 'play' ? 'play' : null;
  },
  wire() {
    net.on('roster', () => { if (this.lobby && ui.retitle) ui.retitle(this.lobby()); if (this.scene instanceof World && !this.scene.robot) this.scene.players.forEach((p) => this.scene.makeFollowers(p)); });
    net.on('join', (seat) => { sfx('u_join'); if (this.mode === 'play') ui.toast('A PLAYER JOINED!', 2); if (net.isHost && this.mode === 'play' && this.def) net.sendTo(seat, 'stage', { id: this.def.id, G: this.snap(), catchUp: this.scene && this.scene.catchUp ? this.scene.catchUp() : null, talk: null }); });
    net.on('leave', () => { if (this.mode === 'play') ui.toast('A PLAYER LEFT.', 2); });
    net.on('closed', (d) => {
      const why = { host: 'THE HOST ENDED THE GAME.', lost: 'THE CONNECTION WAS LOST.', full: 'THAT GAME IS FULL.', replaced: 'THIS GAME WAS OPENED IN ANOTHER TAB.' }[d && d.reason];
      this.waiting = false; this.lobby = null;
      if (why) ui.toast(why, 4);
      if (this.mode === 'play' && d && d.reason !== 'left') this.quit(); else ui.close();
    });
    // the host says which stage is on
    net.on('stage', async (d) => {
      if (net.isHost) return;
      this.waiting = false; this.mode = 'play'; ui.close();
      Object.assign(this.G, d.G);
      await ui.fade(1, 0.3);
      await this.runStage(d.id, d.catchUp);
    });
    net.on('c', (d) => { if (this.loading && !net.isHost) this.queue.push(d); });
    net.on('say', (d) => { if (!net.isHost) this.showTalk(d[0], d[1]); });
    net.on('sayAt', (d) => { if (!net.isHost && this.talk && this.talk.id === d[0]) ui.sayAt(d[1]); });
    net.on('next', () => { if (net.isHost) this.talkNext(); });
    net.on('s', (d, from) => { if (this.scene && this.scene.onNet && !this.loading) { try { this.scene.onNet(d, from); } catch (e) { console.error('scene message failed', e); } } });
    net.on('won', (d) => { if (!net.isHost) this.wonBanner(d); });
    net.on('lost', () => { if (!net.isHost) this.lostBanner(); });
    net.on('hud', (d) => { if (!net.isHost) { this.G.hearts = d[0]; this.G.lives = d[1]; this.G.gems = d[2]; } });
  },
  send(data, loose) { if (net.active) net.send('s', data, !!loose); },
  snap() { const G = this.G; return { hearts: G.hearts, lives: G.lives, gems: G.gems, heroes: G.heroes, leagues: G.leagues, flags: G.flags, stage: G.stage }; },

  // =========================================================== running a stage
  async setScene(scene) {
    if (this.scene) { try { this.scene.dispose(); } catch (e) { console.error(e); } }
    if (this.talk) { const t = this.talk; this.talk = null; ui.sayAt(1e9); t.res && t.res(); }
    this.scene = null; this.crashed = false;
    this.scene = await scene;
  },
  async loadDef(id) {
    const f = files['./stages/' + id + '.js'];
    if (f) { try { const m = await f(); if (m.default) return m.default; } catch (e) { console.error('could not load the stage ' + id, e); } }
    return missingStage(id);
  },
  async runStage(id, catchUp) {
    const st = stageAt(id) || (files['./stages/' + id + '.js'] ? { id, name: id.toUpperCase(), heroes: STAGES[STAGES.length - 1].heroes, leagues: STAGES[STAGES.length - 1].leagues, dev: true } : STAGES[0]), G = this.G;
    this.loading = true; this.queue = []; this.paused = false; this.mode = 'play';
    ui.close(); ui.guide(null); ui.prompt(null);
    await this.setScene(null);
    ui.loading('LOADING ' + st.name + '...');
    await sleep(30);
    if (this.host) { if (!st.dev) G.stage = st.id; G.hearts = 3; G.lives = 3; G.heroes = st.heroes.slice(); G.leagues = st.leagues.slice(); if (!st.dev) this.save(); if (net.active) net.send('stage', { id: st.id, G: this.snap() }); }
    const def = this.def = await this.loadDef(st.id);
    try {
      if (!def.kind || def.kind === 'walk') this.scene = await new World(this, def).build();
      else { if (def.music) song(def.music); ui.play(true); this.scene = await def.create(this); }
    } catch (e) { console.error('could not build the stage ' + st.id, e); this.def = missingStage(st.id); this.scene = await new World(this, this.def).build(); }
    if (catchUp && this.scene.applyCatchUp) this.scene.applyCatchUp(catchUp);
    for (const d of this.queue) if (this.scene.apply) this.scene.apply(d[0], d[1]);
    this.queue = []; this.loading = false;
    ui.loading(null);
    await ui.fade(0, 0.5);
  },
  hud(extra = {}) { const G = this.G; ui.hud({ hearts: G.hearts, lives: G.lives, gems: G.gems, teams: [], boss: null, wave: null, jets: null, stage: this.def ? this.def.name : '', ...extra }); },
  /** A heart is lost in a scene that is not a walking stage. */
  loseHeart(n = 1) {
    const G = this.G; G.hearts -= n; let r = 'ok';
    if (G.hearts <= 0) { G.lives -= 1; if (G.lives <= 0) { this.gameOver(); r = 'over'; } else { G.hearts = 3; r = 'life'; } }
    if (net.active) net.send('hud', [G.hearts, G.lives, G.gems]);
    return r;
  },
  /** The stage is won (host). Everybody sees the banner; then the next stage. */
  async stageDone(next) {
    if (this.busy || !this.host) return; this.busy = true;
    const G = this.G, i = STAGES.findIndex((s) => s.id === this.def.id), nx = next || (STAGES[i + 1] || {}).id || null;
    if (!G.done.includes(this.def.id)) G.done.push(this.def.id);
    if (nx) G.stage = nx;
    this.save();
    const last = !nx || this.def.id === 'ending';
    if (net.active) net.send('won', { last });
    await this.wonBanner({ last });
    this.busy = false;
    if (last) { await this.credits(); return this.quit(true); }
    await this.runStage(nx);
  },
  async wonBanner(d) {
    if (!d.last) { ui.banner('STAGE CLEAR!', '', 2.4); sfx('u_win'); await sleep(2400); }
    await ui.fade(1, 0.5);
  },
  async credits() {
    if (!ui.credits) return;
    song('uni_ending');
    await ui.credits(['#TEAM JUSTICE', '#HEROES OF THE UNIVERSES', '', 'STORY AND IDEAS', 'THE BOSS OF TEAM JUSTICE GAMES', '', '#TEAM JUSTICE', ...NINE.map((h) => HEROES[h].name), '', '#THE LEAGUE OF NICENESS', ...TEAMS.nice.members.map((h) => HEROES[h].name), '', '#THE ANCIENT LEAGUE', ...TEAMS.ancient.members.map((h) => HEROES[h].name), '', '#THE FUTURE LEAGUE', ...TEAMS.future.members.map((h) => HEROES[h].name), '', '#AND', 'THE JUSTICE TITAN', 'OCTAVIA', 'EVERY HERO OF ALL TEN UNIVERSES', '', '', '#THANK YOU FOR PLAYING!', '', 'THEY ALL LIVED HAPPILY EVER AFTER.'], {});
  },
  async gameOver() {
    if (this.busy) return; this.busy = true;
    if (net.active && this.host) net.send('lost', 0);
    await this.lostBanner();
    this.busy = false;
    if (this.host) await this.runStage(this.def.id);
  },
  async lostBanner() { sfx('u_gameover'); ui.banner('GAME OVER', 'TRY THE STAGE AGAIN!', 2.6); await sleep(2600); await ui.fade(1, 0.5); },
  /** Back to the title. */
  async quit(quiet) {
    if (net.active) net.leave();
    this.busy = false; this.paused = false; ui.close();
    if (!quiet) await ui.fade(1, 0.3);
    return this.title();
  },

  // =========================================================== the talking box, the same on every device
  /** lines: [[who, text, name?], ...] or [{ who, text, name, color }]. who: a hero id, a model's name, or null. */
  say(lines) {
    const L = lines.map((l) => (Array.isArray(l) ? { who: l[0], text: l[1], name: l[2] } : l)).map((l) => { const h = HEROES[l.who]; return { who: l.who ? (h ? 'hero_' + l.who : l.who) : null, name: l.name || (h ? h.name : ''), text: l.text, color: l.color || (h ? h.light || h.main : '#ffe14d') }; });
    const id = ++this.talkId;
    if (net.active) net.send('say', [id, L]);
    return this.showTalk(id, L);
  },
  showTalk(id, L) {
    if (this.talk) { const t = this.talk; this.talk = null; ui.sayAt(1e9); t.res && t.res(); }
    return new Promise((res) => {
      this.talk = { id, n: L.length, i: 0, res };
      ui.say(L, { remote: true, onNext: () => (net.isHost ? this.talkNext() : net.send('next', id)) }).then(() => { if (this.talk && this.talk.id === id) { this.talk = null; res(); } });
    });
  },
  talkNext() {
    const t = this.talk; if (!t || !this.host) return;
    const now = performance.now(); if (now - (t.at || 0) < 180) return; t.at = now; // two players pressing at once move on one line, not two
    t.i++;
    if (net.active) net.send('sayAt', [t.id, t.i]);
    ui.sayAt(t.i);
  },

  // =========================================================== pausing
  async pause() {
    if (this.mode !== 'play' || this.pausing || this.loading || this.busy) return;
    this.pausing = true; const solo = !net.active;
    if (solo) this.paused = true;
    try { Chip.duck(true); } catch (e) { /* fine */ }
    for (;;) {
      const items = [{ text: 'KEEP PLAYING' }, { text: 'CONTROLS' }, { text: 'HOW TO PLAY' }];
      if (this.host) items.push({ text: 'START THIS STAGE AGAIN' });
      items.push({ text: 'GRAPHICS', note: gfx.quality === 'best' ? 'BEST' : 'FAST' }, { text: 'MUSIC', note: Chip.musicOn ? 'ON' : 'OFF' }, { text: 'SOUND EFFECTS', note: Chip.sfxOn ? 'ON' : 'OFF' }, { text: 'QUIT TO THE TITLE' });
      const i = await ui.menu({ title: 'PAUSED', sub: (this.def ? this.def.name : '') + (net.active ? '\nGAME CODE:  ' + net.code + '   (' + net.playerCount + ' PLAYERS)' : ''), items, back: true, sel: this.pauseSel || 0 });
      const pick = i < 0 ? 'KEEP PLAYING' : items[i].text; this.pauseSel = Math.max(0, i);
      if (pick === 'CONTROLS') { await this.controls(); continue; }
      if (pick === 'HOW TO PLAY') { await this.howTo(); continue; }
      if (pick === 'GRAPHICS') { gfx.setQuality(gfx.quality === 'best' ? 'fast' : 'best'); continue; }
      if (pick === 'MUSIC') { Chip.toggleMusic(); continue; }
      if (pick === 'SOUND EFFECTS') { Chip.toggleSfx(); sfx('u_select'); continue; }
      this.pauseSel = 0; this.pausing = false; this.paused = false;
      try { Chip.duck(false); } catch (e) { /* fine */ }
      if (pick === 'START THIS STAGE AGAIN') { await ui.fade(1, 0.3); return this.runStage(this.def.id); }
      if (pick === 'QUIT TO THE TITLE') return this.quit();
      return null;
    }
  },
};

/** What is behind the title's menu: the heroes on a little moon under the stars. */
async function titleScene(app, card) {
  const root = gfx.open({ sky: ['#050616', '#151a4a', '#2a1a5a'], fog: null, stars: 1, sun: { dir: [-0.5, 0.55, 0.6], color: '#fff0d8', power: 2.2 }, amb: { sky: '#8aa0ff', ground: '#3a2a6a', power: 0.9 }, rim: { color: '#9ad0ff', power: 1.1 }, shadow: 260 });
  const moon = k.ball(400, '#6a78b8', { at: [0, -400, 0], seg: 64, rough: 0.95 }); moon.receiveShadow = true; root.add(moon);
  const cast = [], ids = ['plant', 'icy', 'electro', 'water', 'inferno', 'polly', 'gust', 'shine', 'boulder'];
  ids.forEach((id, i) => {
    const m = makeModel('hero_' + id), a = card ? (i < 4 ? i - 5.4 : i - 2.6) * 0.075 : (i < 4 ? i - 6.2 : i - 1.8) * 0.085, g = new k.THREE.Group(); g.add(m.root);
    g.position.set(Math.sin(a) * 400, Math.cos(a) * 400 - 400, 80 - Math.abs(a) * 60); g.rotation.z = -a; g.rotation.y = -a * 0.8; root.add(g);
    cast.push({ m, st: { act: i % 4 === 0 ? 'cheer' : 'idle', t: i * 0.7, vx: 0, vy: 0, onFloor: true } });
  });
  let titan = null;
  if (MODELS.titan) { titan = makeModel('titan'); const g = new k.THREE.Group(); g.add(titan.root); g.position.set(card ? 215 : 205, card ? -75 : -60, -140); g.rotation.y = -0.35; g.scale.setScalar(card ? 2.1 : 2.4); root.add(g); gfx.adoptLamps(g); }
  const far = MODELS.octavia_far ? makeModel('octavia_far') : null;
  if (far) { const g = new k.THREE.Group(); g.add(far.root); g.position.set(card ? -2500 : -2700, card ? -700 : -200, -5200); g.rotation.y = 0.5; g.scale.setScalar(2.2); gfx.backdrop.add(g); }
  let t = 0;
  return {
    update(dt) {
      t += dt;
      for (const c of cast) { c.st.t += dt; c.m.update && c.m.update(c.st, dt); }
      if (titan && titan.update) titan.update({ act: 'idle', t, vx: 0, vy: 0, onFloor: true, form: 1 }, dt);
      if (far && far.update) far.update({ act: 'idle', t }, dt);
      const a = card ? 0 : Math.sin(t * 0.12) * 0.22;
      gfx.camera.position.set(Math.sin(a) * 250, 40 + Math.sin(t * 0.2) * 5, 80 + Math.cos(a) * 250); gfx.camera.lookAt(0, 60, 0); gfx.focus.set(0, 0, 40);
    },
    dispose() { gfx.clear(); },
  };
}

/** A stage whose file is not there (yet): a tiny island and a way on, so that the story never gets stuck. */
function missingStage(id) {
  const st = stageAt(id) || { name: id.toUpperCase() };
  return {
    id, name: st.name, kind: 'walk', avatar: 'hero', music: 'uni_home', quiet: false,
    look: { sky: ['#2a5fd0', '#8fc8ff', '#d8f0ff'], fog: ['#bfe0ff', 600, 2600], sun: { dir: [0.4, 0.8, 0.3], color: '#fff4d8', power: 2.6 } },
    build(b) {
      b.terrain({ size: [900, 900], seg: 40, h: (x, z) => Math.max(-60, 8 - Math.pow(Math.hypot(x, z) / 300, 4) * 40), color: (x, z, y) => (y < 0 ? '#e8d8a0' : '#62c05a') });
      b.water(-12, {}); b.spawn = [0, 8, -120]; b.spawnYaw = 0;
      b.gemRing(0, 22, 40, 50, 10);
      b.use('on', { at: [0, 8, 120], r: 50, prompt: 'GO ON' });
      b.add(k.torus(26, 4, '#ffe14d', { at: [0, 34, 120], glow: 1.5 }));
    },
    async script(sc) {
      sc.guide('THIS PART OF THE STORY IS STILL BEING BUILT. WALK TO THE GOLD RING TO GO ON.', [0, 8, 120]);
      await sc.event('use:on');
      sc.done();
    },
  };
}
export { STOP };
