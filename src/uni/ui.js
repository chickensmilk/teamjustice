// Everything flat that sits on top of the 3D picture of Heroes of the Universes: hearts and gems, the talking box,
// menus, messages, the pause button. Made of ordinary HTML inside #game, on top of the canvas (its looks: ui.css).
//
//   ui.init(holder)                 once; holder is the element that holds the canvas (#game)
//   ui.update(dt)                   every frame (menus read the buttons here, through input.any)
//   ui.play(on)                     true: the playing things show (hearts, gems, pause button...); false: only menus
//   ui.hud(state)                   call when something changed (calling it every frame is fine too). state = {
//        hearts, lives, gems,                         3 hearts to a life, 3 lives (drawn bottom left as Team Justice emblems)
//        teams: [{ members: [heroId, ...], active: index, label: 'P1' | '', color }]   one for each player at this device
//        boss: { name, k: 0..1 } | null,              the boss's health bar
//        wave: 0..1 | null, jets: [0..1, ...] | null  the secret tricks' little bars
//        stage: 'THE NAME OF THE PLACE' }
//   ui.guide(text | null)           what to do next, top middle
//   ui.marker(x, y, on, text)       an arrow on the picture showing where to go: x, y in 0..1 (it stays at the edge when off screen)
//   ui.prompt(text | null)          "E: TALK", near the bottom ("KEY: WHAT IT DOES" draws the key as a key)
//   ui.toast(text, secs)            a small message that goes away
//   ui.banner(title, sub, secs)     a big title card (the name of a stage)
//   ui.cross(x, y, on, color)       a crosshair at -1..1, -1..1 (y up) for aiming
//   ui.say(lines, o) → Promise      the talking box: lines = [{ who: heroId | model name | null, name, text, color }]
//        The promise resolves when the last line is closed. o.remote: true → the box does not move on by itself:
//        it calls o.onNext() when a player presses OK, and waits for ui.sayAt(i).
//        A line writes itself out quickly; OK (SPACE, ENTER, the go and jump buttons, a click or tap on the box,
//        gamepad A) first finishes the line, then moves on.
//   ui.sayAt(i)                     show line i of the open talk (i >= lines.length closes it)
//   ui.talking                      true while the talking box is open
//   ui.menu({ title, sub, items: [{ text, note, off }], sel, back, logo, plain, foot, cols }) → Promise<index, or -1 for "back">
//        logo: the game's logo above the list. plain: no dark sheet (the 3D world shows behind). foot: a small line at
//        the bottom. off: greyed, cannot be chosen. note: small words at the right of an item. back: ESC / B / the BACK
//        button give -1. Arrows, W S, a gamepad, the mouse or a finger choose.
//   ui.retitle({ title, sub, items, foot })   change the words of the open menu in place; the selection stays
//   ui.pick({ title, sub, items: [{ id, name, sub, color, face, off }], sel, cols, back }) → Promise<id | null>   a grid of faces
//        face: a picture's URL (left out: ui.face('hero_' + id)). Keys 1-9 choose at once. back: false → no way back.
//   ui.ask({ title, sub, length, keys }) → Promise<string | null>      type a game code (with on-screen keys)
//        keys: the characters of the on-screen keys (default: A-Z and 0-9). The answer is in capitals.
//   ui.credits(lines, o) → Promise  the end credits rolling slowly over the picture. A line starting with '#' is a heading,
//        '' is a gap. o.logo: true → the logo first; o.speed: pixels a second. Holding OK for a second skips them.
//   ui.close()                      close whatever menu is open (it resolves -1 / null)
//   ui.open                         true while a menu, pick or ask is open
//   ui.fade(k, secs, color) → Promise     k = 1 covers the picture, 0 uncovers it
//   ui.loading(text | null)
//   ui.roster(list | null)          online: [{ seat, players, label, color, you }], shown small under the gems
//   ui.onPause                      set this to a function: the pause button calls it. The button (round, top right) is
//                                   there whenever ui.play(true) is on, also while somebody talks; only a menu hides it.
//   ui.onSound                      optional: a function called with 'move' | 'ok' | 'back' | 'no' | 'talk' | 'key' (for bleeps)
//   ui.face(key)                    a small picture (URL) of a model's face ('' when there is none)
//   ui.logo()                       the game's logo, as an element (for anywhere else it is wanted)
import '@fontsource/fredoka/latin-600.css';
import './ui.css';
import { input } from './input.js';
import { gfx } from './gfx.js';
import { HEROES, TEAMS } from './heroes.js';

const TYPE_SPEED = 62;   // letters a second in the talking box
const ALL_KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null && text !== '') e.textContent = text; return e; };
const svg = (box, inner, cls) => '<svg viewBox="' + box + '"' + (cls ? ' class="' + cls + '"' : '') + ' aria-hidden="true">' + inner + '</svg>';
/** A colour that reads on navy: dark ones (a hero in a dark suit) give way to their lighter one. */
function bright(c, other) {
  const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return c || '#ffe14d';
  const n = parseInt(m[1], 16), lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum < 0.42 && other ? other : c;
}

// ---------------------------------------------------------------------- the little pictures
const DEFS = '<svg class="tj-defs" aria-hidden="true"><defs>'
  + '<radialGradient id="tjg-ring" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#fff6b8"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#e09a12"/></radialGradient>'
  + '<radialGradient id="tjg-disc" cx="36%" cy="30%" r="85%"><stop offset="0" stop-color="#6f8cff"/><stop offset=".5" stop-color="#2238b4"/><stop offset="1" stop-color="#141f78"/></radialGradient>'
  + '<linearGradient id="tjg-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8c4"/><stop offset=".5" stop-color="#ffd23f"/><stop offset="1" stop-color="#f39a12"/></linearGradient>'
  + '<linearGradient id="tjg-word" gradientUnits="userSpaceOnUse" x1="0" y1="176" x2="0" y2="266"><stop offset="0" stop-color="#fffbd6"/><stop offset=".48" stop-color="#ffd83f"/><stop offset="1" stop-color="#f08e0e"/></linearGradient>'
  + '<radialGradient id="tjg-heart" cx="34%" cy="26%" r="90%"><stop offset="0" stop-color="#ff8fa2"/><stop offset=".45" stop-color="#ff3b5c"/><stop offset="1" stop-color="#c81a3c"/></radialGradient>'
  + '<linearGradient id="tjg-table" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6fbff"/><stop offset="1" stop-color="#8fe2ff"/></linearGradient>'
  + '<linearGradient id="tjg-keel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a98bff"/><stop offset="1" stop-color="#6a5cf0"/></linearGradient>'
  + '</defs></svg>';
/** The Team Justice emblem in a 16 x 16 box: a round badge holding a check mark whose long stroke is a sword. */
function emblemArt(on = true) {
  const edge = on ? '#0e1650' : '#14162a', gold = on ? '#ffd84a' : '#70758a';
  return '<circle cx="8" cy="8" r="7.5" fill="' + (on ? 'url(#tjg-ring)' : '#666b80') + '" stroke="' + (on ? '#7a4a06' : '#30344a') + '" stroke-width=".45"/>'
    + '<circle cx="8" cy="8" r="5.8" fill="' + (on ? 'url(#tjg-disc)' : '#262a40') + '" stroke="' + (on ? '#8a5a08' : '#30344a') + '" stroke-width=".4"/>'
    + '<g fill="none" stroke-linecap="round" stroke-linejoin="round">'
    + '<path d="M3.5 8.3 6 10.8 7.7 9.1" stroke="' + edge + '" stroke-width="2"/><path d="M6.35 7.76 9.04 10.45" stroke="' + edge + '" stroke-width="1.5"/>'
    + '<path d="M7.1 8.5 11.06 4.54 13 3.8 12.26 5.74 8.3 9.7Z" fill="' + (on ? '#fff' : '#8a8fa4') + '" stroke="' + edge + '" stroke-width=".7"/>'
    + (on ? '<path d="M7.7 9.1 13 3.8 12.26 5.74 8.3 9.7Z" fill="#c4d4f4" stroke="none"/>' : '')
    + '<path d="M3.5 8.3 6 10.8 7.7 9.1" stroke="' + gold + '" stroke-width="1.3"/><path d="M6.35 7.76 9.04 10.45" stroke="' + gold + '" stroke-width=".85"/></g>'
    + (on ? '<ellipse cx="5.5" cy="4.7" rx="1.9" ry=".75" transform="rotate(-38 5.5 4.7)" fill="#fff" opacity=".42"/>' : '');
}
const emblemSVG = (on, cls) => svg('0 0 16 16', emblemArt(on), cls);
const HEART = 'M4.5 2.5C4 .2.5.1.55 3 .6 5 3.1 6.2 4.5 7.6 5.9 6.2 8.4 5 8.45 3 8.5.1 5 .2 4.5 2.5Z';
const heartSVG = (on) => svg('0 0 9 8', on
  ? '<path d="' + HEART + '" fill="url(#tjg-heart)" stroke="#5a0f1f" stroke-width=".6" stroke-linejoin="round"/><ellipse cx="2.7" cy="2.4" rx="1.4" ry=".8" transform="rotate(-35 2.7 2.4)" fill="#fff" opacity=".8"/>'
  : '<path d="' + HEART + '" fill="rgba(30,34,56,.78)" stroke="#161828" stroke-width=".6" stroke-linejoin="round"/>', on ? '' : 'off');
const GEM = svg('0 0 12 14', '<g stroke-linejoin="round"><path d="M3.5 1h5l2.8 4.2L6 13.2.7 5.2Z" fill="#2f9be6"/><path d="M3.5 1 4.1 5.2H.7Z" fill="#a6ecff"/><path d="M3.5 1h5l-.6 4.2H4.1Z" fill="url(#tjg-table)"/>'
  + '<path d="M8.5 1l2.8 4.2H7.9Z" fill="#55b9f2"/><path d="M.7 5.2h3.4L6 13.2Z" fill="#3fa4ee"/><path d="M4.1 5.2h3.8L6 13.2Z" fill="url(#tjg-keel)"/><path d="M7.9 5.2h3.4L6 13.2Z" fill="#2468c4"/>'
  + '<path d="M3.5 1 4.1 5.2 6 13.2M8.5 1 7.9 5.2 6 13.2M.7 5.2h10.6" fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".3"/>'
  + '<path d="M3.5 1h5l2.8 4.2L6 13.2.7 5.2Z" fill="none" stroke="#12306a" stroke-width=".6"/></g><ellipse cx="5.4" cy="2.6" rx="1.8" ry=".7" fill="#fff" opacity=".8"/>');
const ARROW = svg('0 0 22 26', '<path d="M11 24.5 2 13.2h5.2V2.6h7.6v10.6H20Z" fill="url(#tjg-gold)" stroke="#0a0f2e" stroke-width="2.2" stroke-linejoin="round"/><path d="M9 4.6h4" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>');
const CROSS = svg('0 0 32 32', ['#0a0f2e" stroke-width="4.6', 'currentColor" stroke-width="2.2'].map((s) => '<g fill="none" stroke-linecap="round" stroke="' + s + '"><circle cx="16" cy="16" r="9"/><path d="M16 2v6M16 24v6M2 16h6M24 16h6"/></g>').join('') + '<circle cx="16" cy="16" r="1.7" fill="currentColor" stroke="#0a0f2e" stroke-width=".9"/>');
const MORE = svg('0 0 12 10', '<path d="M1.2 1.5h9.6L6 8.8Z" fill="#ffe14d" stroke="#0a0f2e" stroke-width="1.3" stroke-linejoin="round"/>');
const CHEV = svg('0 0 8 10', '<path d="M6.5 1 1.8 5l4.7 4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>');
const RUB = svg('0 0 24 16', '<path d="M8 1.5h13.5a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H8L1.5 8Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M11.5 5.2l5.6 5.6m0-5.6-5.6 5.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');
/** The logo: the emblem among four little worlds, TEAM JUSTICE in gold, HEROES OF THE UNIVERSES on a ribbon. */
function logoSVG() {
  const world = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '" stroke="#0a0f2e" stroke-width="3.5"/><circle cx="' + (x - r * 0.3) + '" cy="' + (y - r * 0.34) + '" r="' + r * 0.3 + '" fill="#fff" opacity=".6"/>';
  const font = 'font-family="Fredoka, \'Arial Rounded MT Bold\', \'Trebuchet MS\', sans-serif" font-weight="600" text-anchor="middle"';
  const word = (extra) => '<text x="360" y="262" font-size="110" textLength="640" lengthAdjust="spacingAndGlyphs" ' + font + ' ' + extra + '>TEAM JUSTICE</text>';
  return svg('0 0 720 346',
    '<g transform="rotate(-7 360 96)"><ellipse cx="360" cy="96" rx="270" ry="50" fill="none" stroke="#0a0f2e" stroke-width="10" opacity=".6"/><ellipse cx="360" cy="96" rx="270" ry="50" fill="none" stroke="url(#tjg-gold)" stroke-width="4"/>'
    + world(115, 75, 14, '#ff6fa8') + world(132, 123, 10, '#28d8ff') + world(605, 73, 10, '#e0703f') + world(590, 122, 14, '#7ad84a') + '</g>'
    + '<g transform="translate(260 -4) scale(12.5)">' + emblemArt(true) + '</g>'
    + word('fill="#0a0f2e" stroke="#0a0f2e" stroke-width="26" stroke-linejoin="round" transform="translate(0 9)"')
    + word('fill="#8a4a08" stroke="#121a44" stroke-width="17" stroke-linejoin="round" paint-order="stroke" transform="translate(0 5)"')
    + word('fill="url(#tjg-word)" stroke="#121a44" stroke-width="15" stroke-linejoin="round" paint-order="stroke"')
    + '<rect x="84" y="286" width="552" height="52" rx="26" fill="#121a44" stroke="#0a0f2e" stroke-width="9"/><rect x="84" y="286" width="552" height="52" rx="26" fill="#1a2560" stroke="url(#tjg-gold)" stroke-width="3"/>'
    + '<text x="360" y="325" font-size="36" textLength="500" lengthAdjust="spacing" fill="#fff" ' + font + '>HEROES OF THE UNIVERSES</text>');
}

class UI {
  constructor() {
    this.talking = false; this.open = false; this.onPause = null; this.onSound = null;
    this.m = null; this.talk = null; this.cr = null; this.faces = new Map(); this.k = {};
    this.w = 1280; this.h = 720; this.u = 16; this.ins = [0, 0, 0, 0];
  }

  // -------------------------------------------------------------------- setting up
  init(holder) {
    if (this.root) return;
    const r = this.root = h('div', 'tj'); r.innerHTML = DEFS;
    this.probe = h('div'); this.probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:calc(var(--u)*10);padding:var(--st) var(--sr) var(--sb) var(--sl);box-sizing:content-box';

    // while playing: the top...
    this.hudEl = h('div', 'tj-hud');
    const left = h('div', 'tj-left'), mid = h('div', 'tj-mid'), right = h('div', 'tj-right'), side = h('div', 'tj-side');
    this.heartsEl = h('div', 'tj-hearts'); this.teamsEl = h('div', 'tj-teams');
    this.bossEl = h('div', 'tj-boss tj-hide'); this.bossName = h('b'); const bar = h('div', 'tj-bar'); this.bossBar = h('i'); bar.appendChild(this.bossBar); this.bossEl.append(this.bossName, bar);
    this.guideEl = h('div', 'tj-guide tj-hide');
    this.gemsEl = h('div', 'tj-gems'); this.gemsEl.innerHTML = GEM; this.gemsNum = h('span', '', '0'); this.gemsEl.appendChild(this.gemsNum);
    this.stageEl = h('div', 'tj-stage tj-hide'); this.rosterEl = h('div', 'tj-roster tj-hide'); side.append(this.stageEl, this.rosterEl);
    left.append(this.heartsEl, this.teamsEl); mid.append(this.bossEl, this.guideEl); right.append(this.gemsEl, side); this.hudEl.append(left, mid, right);
    // ...and the bottom
    this.lowEl = h('div', 'tj-low'); this.livesEl = h('div', 'tj-lives'); this.tricksEl = h('div', 'tj-tricks');
    this.waveEl = h('div', 'tj-trick wave tj-hide'); this.waveEl.innerHTML = '<b>WAVE</b><span><i></i></span>';
    this.jetEl = h('div', 'tj-trick jet tj-hide'); this.jetEl.innerHTML = '<b>JET</b><span></span>';
    this.tricksEl.append(this.waveEl, this.jetEl); this.lowEl.append(this.livesEl, this.tricksEl);
    this.promptEl = h('div', 'tj-prompt tj-hide');
    this.mk = h('div', 'tj-marker tj-hide'); this.mkArrow = h('i'); this.mkArrow.innerHTML = ARROW; this.mkText = h('b'); this.mk.append(this.mkArrow, this.mkText);
    this.cx = h('div', 'tj-cross tj-hide'); this.cx.innerHTML = CROSS;

    // messages, the talking box, the covers, the menus
    this.creditsEl = h('div', 'tj-credits');
    this.fd = h('div', 'tj-fade');
    this.toastEl = h('div', 'tj-toast');
    this.bannerEl = h('div', 'tj-banner'); this.bannerT = h('b'); this.bannerS = h('span'); this.bannerEl.append(this.bannerT, h('i'), this.bannerS);
    this.sayEl = h('div', 'tj-say'); this.sayFace = h('div', 'tj-ava'); const body = h('div', 'tj-say-body');
    this.sayName = h('div', 'tj-say-name'); this.sayText = h('div', 'tj-say-text'); this.sayShown = h('span'); this.sayRest = h('span'); this.sayText.append(this.sayShown, this.sayRest);
    const more = h('div', 'tj-say-more'); more.innerHTML = MORE; body.append(this.sayName, this.sayText); this.sayEl.append(this.sayFace, body, more);
    this.sayEl.addEventListener('click', () => { if (!this.m) this.sayOk(); });
    this.sheet = h('div', 'tj-sheet');
    this.loadEl = h('div', 'tj-load'); this.loadEl.innerHTML = emblemSVG(true); this.loadText = h('div'); this.loadEl.appendChild(this.loadText);
    this.pb = h('button', 'tj-pause'); this.pb.type = 'button'; this.pb.setAttribute('aria-label', 'Pause'); this.pb.append(h('i'), h('i'));
    this.pb.addEventListener('click', (e) => { e.stopPropagation(); this.pb.blur(); if (this.onPause) this.onPause(); });
    for (const e of [this.pb, this.sayEl, this.sheet]) e.addEventListener('pointerdown', (ev) => ev.stopPropagation());

    r.append(this.probe, this.hudEl, this.lowEl, this.promptEl, this.mk, this.cx, this.creditsEl, this.fd, this.bannerEl, this.toastEl, this.sayEl, this.sheet, this.loadEl, this.pb);
    holder.appendChild(r);
    window.addEventListener('resize', () => this.measure());
    window.addEventListener('orientationchange', () => setTimeout(() => this.measure(), 250));
    window.addEventListener('keydown', (e) => this.typeKey(e), true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.measure());
    this.measure();
    this.hud({ hearts: 3, lives: 3, gems: 0, teams: [] });
    const page = document.getElementById('loading');   // the page's own "warming up" words: ours from here on
    if (page && page.style.display !== 'none') { const t = page.textContent; page.style.display = 'none'; this.loading(t); }
    this.play(false);
  }
  /** How big things are now (the window turned, or changed size). */
  measure() {
    if (!this.root) return;
    const b = this.root.getBoundingClientRect(), cs = getComputedStyle(this.probe);
    this.w = b.width || 1; this.h = b.height || 1; this.u = (parseFloat(cs.width) || 160) / 10;
    this.ins = [parseFloat(cs.paddingTop) || 0, parseFloat(cs.paddingRight) || 0, parseFloat(cs.paddingBottom) || 0, parseFloat(cs.paddingLeft) || 0];
    this.root.classList.toggle('tall', this.h > this.w);
    this.root.style.setProperty('--tu', input.geo ? input.geo.u : clamp(Math.min(this.w, this.h) / 400, 0.8, 1.3));
    if (this.m) this.fit();
    if (this.cr) this.cr.h = this.cr.roll.offsetHeight;
  }
  sound(n) { if (this.onSound) { try { this.onSound(n); } catch (e) { /* a bleep must never stop a menu */ } } }
  busy() { this.root.classList.toggle('busy', !!this.m || this.loadEl.classList.contains('on')); }

  play(on) { if (!this.root) return; this.root.classList.toggle('play', !!on); input.setPlay(!!on); }

  // -------------------------------------------------------------------- faces
  face(key) {
    if (!key) return '';
    if (this.faces.has(key)) return this.faces.get(key);
    if (!gfx.ready) return '';
    let url = ''; try { url = gfx.portrait(key) || ''; } catch (e) { /* no picture: the first letter will do */ }
    this.faces.set(key, url); return url;
  }
  /** Puts a face (or, without a picture, the first letter of the name) into a round frame. */
  putFace(el, url, name) {
    el.textContent = '';
    if (url) { const im = new Image(); im.alt = ''; im.draggable = false; im.src = url; el.appendChild(im); } else el.appendChild(h('em', '', (name || '?').trim().charAt(0) || '?'));
  }
  logo() { const d = h('div', 'tj-logo'); d.innerHTML = logoSVG(); return d; }

  // -------------------------------------------------------------------- hearts, gems, lives, the boss
  hud(s) {
    if (!this.root || !s) return;
    const k = this.k, was = k.hearts;
    const hearts = Math.max(0, s.hearts | 0), hk = hearts + '/' + Math.max(3, hearts);
    if (hk !== k.hk) {
      k.hk = hk; k.hearts = hearts;
      this.heartsEl.innerHTML = Array.from({ length: Math.max(3, hearts) }, (_, i) => heartSVG(i < hearts)).join('');
      if (was > hearts && this.heartsEl.children[hearts]) this.heartsEl.children[hearts].classList.add('hit');
    }
    const lives = Math.max(0, s.lives | 0), lk = lives + '/' + Math.max(3, lives);
    if (lk !== k.lk) { k.lk = lk; this.livesEl.innerHTML = Array.from({ length: Math.max(3, lives) }, (_, i) => emblemSVG(i < lives, i < lives ? '' : 'off')).join(''); }
    const gems = String(s.gems == null ? 0 : s.gems);
    if (gems !== k.gems) { const first = k.gems == null; k.gems = gems; this.gemsNum.textContent = gems; if (!first) { this.gemsEl.classList.remove('pop'); void this.gemsEl.offsetWidth; this.gemsEl.classList.add('pop'); } }
    this.teams(s.teams || []);
    const b = s.boss;
    if (!b) { if (k.boss !== null) { k.boss = null; this.bossEl.classList.add('tj-hide'); } } else {
      if (k.boss !== b.name) { k.boss = b.name; this.bossName.textContent = b.name || ''; this.bossEl.classList.remove('tj-hide'); }
      const v = Math.round(clamp(+b.k || 0, 0, 1) * 500) / 500; if (v !== k.bossK) { k.bossK = v; this.bossBar.style.transform = 'scaleX(' + v + ')'; }
    }
    const wave = s.wave == null ? null : Math.round(clamp(s.wave, 0, 1) * 100) / 100;
    if (wave !== k.wave) { k.wave = wave; this.waveEl.classList.toggle('tj-hide', wave == null); if (wave != null) { const i = this.waveEl.querySelector('i'); i.style.setProperty('--k', wave); i.classList.toggle('full', wave >= 1); } }
    const jets = s.jets == null ? null : s.jets.map((v) => Math.round(clamp(v, 0, 1) * 100) / 100).join(',');
    if (jets !== k.jets) {
      k.jets = jets; this.jetEl.classList.toggle('tj-hide', jets == null);
      if (jets != null) { const sp = this.jetEl.querySelector('span'), vs = jets === '' ? [] : jets.split(','); while (sp.children.length > vs.length) sp.lastChild.remove(); while (sp.children.length < vs.length) sp.appendChild(h('i')); vs.forEach((v, i) => { sp.children[i].style.setProperty('--k', v); sp.children[i].classList.toggle('full', +v >= 1); }); }
    }
    const stage = s.stage || '';
    if (stage !== k.stage) { k.stage = stage; this.stageEl.textContent = stage; this.stageEl.classList.toggle('tj-hide', !stage); }
  }
  teams(list) {
    const k = this.k, nums = !input.touch;
    const shape = JSON.stringify(list.map((t) => [t.members, t.label || '', t.color || ''])) + nums, act = list.map((t) => t.active | 0).join(',');
    if (shape !== k.shape) {
      k.shape = shape; k.act = null; this.teamsEl.textContent = '';
      list.forEach((t, ti) => {
        const first = HEROES[t.members[0]], row = h('div', 'tj-team');
        row.style.setProperty('--c', t.color || (first && TEAMS[first.team] && TEAMS[first.team].color) || '#ffd23f');
        if (t.label) row.appendChild(h('b', '', t.label));
        t.members.forEach((id, i) => {
          const hero = HEROES[id] || {}, m = h('div', 'tj-mem'), f = h('i');
          f.style.setProperty('--bg', hero.shade || '#26306a'); this.putFace(f, this.face(hero.model || id), hero.name || id); m.appendChild(f);
          if (nums && ti === 0 && i < 9) m.appendChild(h('u', '', String(i + 1)));
          row.appendChild(m);
        });
        this.teamsEl.appendChild(row);
      });
    }
    if (act !== k.act) { k.act = act; list.forEach((t, ti) => { const row = this.teamsEl.children[ti]; if (row) row.querySelectorAll('.tj-mem').forEach((m, i) => m.classList.toggle('on', i === (t.active | 0))); }); }
  }
  roster(list) {
    if (!this.root) return;
    const key = list ? JSON.stringify(list) : ''; if (key === this.k.roster) return; this.k.roster = key;
    this.rosterEl.textContent = ''; this.rosterEl.classList.toggle('tj-hide', !list || !list.length);
    for (const s of list || []) {
      const d = h('div', 'tj-seat' + (s.you ? ' you' : '')), n = Array.isArray(s.players) ? s.players.length : Math.max(1, +s.players || 1);
      d.style.setProperty('--c', s.color || '#ffd23f'); for (let i = 0; i < Math.min(n, 4); i++) d.appendChild(h('i'));
      d.appendChild(h('span', '', s.label || 'PLAYER ' + ((s.seat | 0) + 1))); this.rosterEl.appendChild(d);
    }
  }

  guide(t) {
    if (!this.root) return; t = t || ''; if (t === this.k.guide) return; this.k.guide = t;
    this.guideEl.textContent = t; this.guideEl.classList.toggle('tj-hide', !t);
    if (t) { this.guideEl.classList.remove('new'); void this.guideEl.offsetWidth; this.guideEl.classList.add('new'); }
  }
  prompt(t) {
    if (!this.root) return; t = t || ''; if (t === this.k.prompt) return; this.k.prompt = t;
    const p = this.promptEl; p.textContent = ''; p.classList.toggle('tj-hide', !t); if (!t) return;
    const m = /^([^:]{1,16}):\s+(.+)$/.exec(t);
    if (m) p.append(h('kbd', '', m[1]), h('span', '', m[2])); else p.appendChild(h('span', '', t));
  }
  toast(t, secs = 2.5) {
    if (!this.root) return; const e = this.toastEl; clearTimeout(this.tt);
    if (!t) { e.classList.remove('on'); return; }
    e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on');
    this.tt = setTimeout(() => e.classList.remove('on'), secs * 1000);
  }
  banner(t, sub, secs = 3) {
    if (!this.root) return; const e = this.bannerEl; clearTimeout(this.bt);
    if (!t) { e.classList.remove('on'); return; }
    this.bannerT.textContent = t; this.bannerS.textContent = sub || ''; this.bannerS.classList.toggle('tj-hide', !sub); e.children[1].classList.toggle('tj-hide', !sub);
    e.classList.remove('on'); void e.offsetWidth; e.classList.add('on');
    this.bt = setTimeout(() => e.classList.remove('on'), secs * 1000);
  }

  /** The arrow that shows the way: over the spot while it is on screen, at the edge and pointing out when it is not. */
  marker(x, y, on, text) {
    if (!this.root) return; const k = this.k;
    if (!on || !(x === x) || !(y === y)) { if (k.mk) { k.mk = false; this.mk.classList.add('tj-hide'); } return; }
    if (!k.mk) { k.mk = true; this.mk.classList.remove('tj-hide'); }
    text = text || ''; if (text !== k.mkText) { k.mkText = text; this.mkText.textContent = text; }
    const W = this.w, H = this.h, u = this.u, [st, sr, sb, sl] = this.ins;
    let px = x * W, py = y * H, ang = 0, ix = 0, iy = -1;
    if (!(x > 0.03 && x < 0.97 && y > 0.03 && y < 0.97)) {
      const dx = px - W / 2, dy = py - H / 2, len = Math.hypot(dx, dy) || 1;
      px = clamp(px, sl + u * 2.4, W - sr - u * 2.4); py = clamp(py, st + u * 5.2, H - sb - u * 3.2);
      ang = Math.atan2(dy, dx) - Math.PI / 2; ix = -dx / len; iy = -dy / len;
    }
    this.mk.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)';
    this.mkArrow.style.transform = 'rotate(' + ang.toFixed(3) + 'rad)';
    if (text) this.mkText.style.transform = 'translate(' + (ix * u * 4).toFixed(1) + 'px,' + (iy * u * 4).toFixed(1) + 'px) translate(' + (-50 + 50 * ix).toFixed(0) + '%,' + (-50 + 50 * iy).toFixed(0) + '%)';
  }
  cross(x, y, on, color) {
    if (!this.root) return; const k = this.k;
    if (!on) { if (k.cx) { k.cx = false; this.cx.classList.add('tj-hide'); } return; }
    if (!k.cx) { k.cx = true; this.cx.classList.remove('tj-hide'); }
    color = color || '#ffffff'; if (color !== k.cxc) { k.cxc = color; this.cx.style.color = color; }
    this.cx.style.transform = 'translate(' + ((x * this.w) / 2).toFixed(1) + 'px,' + ((-y * this.h) / 2).toFixed(1) + 'px)';
  }

  // -------------------------------------------------------------------- the talking box
  say(lines, o = {}) {
    if (!this.root || !lines || !lines.length) return Promise.resolve();
    if (this.talk) this.endTalk();
    return new Promise((res) => {
      this.talk = { lines, o, res, i: -1, n: 0, done: false, guard: 2, who: undefined };
      this.talking = true; this.root.classList.add('talking'); this.sayEl.classList.add('on'); input.setDim(true);
      this.sayAt(0);
    });
  }
  endTalk() {
    const t = this.talk; if (!t) return;
    this.talk = null; this.talking = false; this.root.classList.remove('talking'); this.sayEl.classList.remove('on', 'ready', 'new'); input.setDim(false);
    t.res();
  }
  sayAt(i) {
    const t = this.talk; if (!t || i === t.i) return;
    if (i >= t.lines.length || i < 0) { this.endTalk(); return; }
    t.i = i; t.n = 0; t.done = false;
    const l = t.lines[i] || {}, hero = HEROES[l.who], name = l.name || (hero && hero.name) || '', col = bright(l.color || (hero && hero.main) || '#ffe14d', hero && hero.light);
    const key = l.who ? (hero ? hero.model : l.who) : '', url = l.face || this.face(key), same = t.who === (key || name);
    t.who = key || name; t.text = String(l.text == null ? '' : l.text);
    this.sayEl.style.setProperty('--c', col); this.sayEl.style.setProperty('--bg', (hero && hero.shade) || '#26306a');
    this.sayFace.classList.toggle('tj-hide', !url && !l.who);
    if (!same) { this.putFace(this.sayFace, url, name); this.sayEl.classList.remove('new'); void this.sayEl.offsetWidth; this.sayEl.classList.add('new'); }
    this.sayName.textContent = name; this.sayName.classList.toggle('tj-hide', !name);
    this.sayShown.textContent = ''; this.sayRest.textContent = t.text; this.sayEl.classList.remove('ready');
    if (!t.text) this.sayDone();
  }
  sayDone() { const t = this.talk; t.done = true; t.n = t.text.length; this.sayShown.textContent = t.text; this.sayRest.textContent = ''; this.sayEl.classList.add('ready'); }
  /** OK was pressed while somebody talks: finish the line, or go to the next one. */
  sayOk() {
    const t = this.talk; if (!t) return;
    if (!t.done) { this.sayDone(); return; }
    this.sound('talk');
    if (t.o.remote) { if (t.o.onNext) t.o.onNext(t.i); } else this.sayAt(t.i + 1);
  }

  // -------------------------------------------------------------------- menus
  /** Opens the sheet for a menu, a pick or an ask. */
  show(m, body, o) {
    this.m = m; this.open = true; const s = this.sheet;
    s.textContent = ''; s.className = 'tj-sheet on' + (o.plain ? ' plain' : '') + (o.foot ? ' foot' : '');
    if (m.back) { const b = h('button', 'tj-back'); b.type = 'button'; b.innerHTML = CHEV; b.appendChild(h('span', '', 'BACK')); b.addEventListener('click', () => this.back()); s.appendChild(b); s.classList.add('hasback'); }
    s.appendChild(body);
    m.footEl = h('div', 'tj-foot' + (o.foot ? '' : ' tj-hide'), o.foot || ''); s.appendChild(m.footEl);
    this.busy(); this.fit();
  }
  shut(result) {
    const m = this.m; if (!m) return;
    this.m = null; this.open = false; input.typing = false; this.sheet.className = 'tj-sheet'; this.sheet.textContent = ''; this.busy();
    m.res(result);
  }
  close() { if (this.m) this.shut(this.m.kind === 'menu' ? -1 : null); }
  back() { const m = this.m; if (!m || !m.back) return; this.sound('back'); this.close(); }
  fit() { const m = this.m; if (!m) return; if (m.kind === 'menu') this.fitMenu(m); else if (m.kind === 'pick') this.fitPick(m); else this.fitAsk(m); }
  /** The room inside the sheet, without its padding. */
  room() { const s = this.sheet, cs = getComputedStyle(s); return [s.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), s.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)]; }

  menu(o) {
    if (!this.root) return Promise.resolve(-1);
    this.close();
    return new Promise((res) => {
      const m = { kind: 'menu', o: { ...o, items: o.items || [] }, res, sel: 0, cols: 1, guard: 2, back: !!o.back, els: [] };
      m.box = h('div', 'tj-menu' + (o.logo ? ' logo' : '')); m.head = h('div', 'tj-head');
      if (o.logo) m.head.appendChild(this.logo());
      m.title = h('div', 'tj-title'); m.sub = h('div', 'tj-sub'); m.head.append(m.title, m.sub);
      m.list = h('div', 'tj-list'); m.box.append(m.head, m.list);
      const n = m.o.items.length, want = o.sel | 0;
      m.sel = n ? clamp(want, 0, n - 1) : 0;
      this.fillMenu(m); this.show(m, m.box, o);
    });
  }
  fillMenu(m) {
    const o = m.o, items = o.items;
    m.title.textContent = o.title || ''; m.title.classList.toggle('tj-hide', !o.title);
    m.sub.textContent = o.sub || ''; m.sub.classList.toggle('tj-hide', !o.sub);
    m.head.classList.toggle('tj-hide', !o.logo && !o.title && !o.sub);
    if (m.footEl) { m.footEl.textContent = o.foot || ''; m.footEl.classList.toggle('tj-hide', !o.foot); this.sheet.classList.toggle('foot', !!o.foot); }
    while (m.els.length > items.length) m.els.pop().remove();
    items.forEach((it, i) => {
      let e = m.els[i];
      if (!e) {
        e = m.els[i] = h('div', 'tj-item'); e.append(h('span'), h('small')); m.list.appendChild(e);
        e.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse' && this.m === m && !m.o.items[i].off && m.sel !== i) { m.sel = i; this.markMenu(m); } });
        e.addEventListener('click', () => { if (this.m !== m) return; if (m.o.items[i].off) { this.sound('no'); return; } m.sel = i; this.markMenu(m); this.sound('ok'); this.shut(i); });
      }
      e.firstChild.textContent = it.text || ''; e.lastChild.textContent = it.note || ''; e.lastChild.classList.toggle('tj-hide', !it.note); e.classList.toggle('off', !!it.off);
    });
    if (items.length) { m.sel = clamp(m.sel, 0, items.length - 1); if (items[m.sel].off) m.sel = this.near(items, m.sel); }
    this.markMenu(m);
  }
  /** The nearest thing that can be chosen. */
  near(items, i) { for (let d = 1; d < items.length; d++) { if (items[i + d] && !items[i + d].off) return i + d; if (items[i - d] && !items[i - d].off) return i - d; } return i; }
  markMenu(m) { m.els.forEach((e, i) => e.classList.toggle('sel', i === m.sel)); const e = m.els[m.sel]; if (e && e.scrollIntoView && m.list.scrollHeight > m.list.clientHeight + 2) e.scrollIntoView({ block: 'nearest' }); }
  fitMenu(m) {
    const set = (c) => { m.cols = c; m.list.style.setProperty('--cols', c); m.box.classList.toggle('two', c > 1); };
    set(m.o.cols || 1);
    if (!m.o.cols && m.o.items.length > 3 && m.list.scrollHeight > m.list.clientHeight + 2) set(2);   // too tall for this window: two columns
    this.markMenu(m);
  }
  retitle(o = {}) {
    const m = this.m; if (!m || m.kind !== 'menu') return;
    for (const n of ['title', 'sub', 'foot']) if (n in o) m.o[n] = o[n];
    if (o.items) m.o.items = o.items;
    this.fillMenu(m); this.fitMenu(m);
  }
  /** Moves the selection through a list laid out in `cols` columns, past what cannot be chosen. */
  step(items, sel, cols, dx, dy) {
    const n = items.length; if (!n) return sel;
    let i = sel;
    for (let tries = 0; tries < n * 2; tries++) {
      if (dx) i = (i + dx + n) % n;
      else if (cols <= 1) i = (i + dy + n) % n;
      else { const rows = Math.ceil(n / cols), c = i % cols; let r = Math.floor(i / cols); do { r = (r + dy + rows) % rows; } while (r * cols + c >= n); i = r * cols + c; }
      if (!items[i].off) return i;
    }
    return sel;
  }
  keysMenu(m, a) {
    const items = m.o.items, was = m.sel;
    if (a.upJust) m.sel = this.step(items, m.sel, m.cols, 0, -1); else if (a.downJust) m.sel = this.step(items, m.sel, m.cols, 0, 1);
    else if (m.cols > 1 && a.leftJust) m.sel = this.step(items, m.sel, m.cols, -1, 0); else if (m.cols > 1 && a.rightJust) m.sel = this.step(items, m.sel, m.cols, 1, 0);
    if (m.sel !== was) { this.markMenu(m); this.sound('move'); }
    if (a.okJust) { if (!items.length || items[m.sel].off) this.sound('no'); else { this.sound('ok'); this.shut(m.sel); } } else if (a.backJust) this.back();
  }

  pick(o) {
    if (!this.root) return Promise.resolve(null);
    this.close();
    return new Promise((res) => {
      const items = o.items || [], m = { kind: 'pick', o, items, res, sel: Math.max(0, items.findIndex((it) => it.id === o.sel)), cols: 1, guard: 2, back: o.back !== false, els: [] };
      const box = h('div', 'tj-pick'); m.head = h('div', 'tj-head');
      if (o.title) m.head.appendChild(h('div', 'tj-title', o.title)); if (o.sub) m.head.appendChild(h('div', 'tj-sub', o.sub));
      m.grid = h('div', 'tj-grid'); box.append(m.head, m.grid);
      items.forEach((it, i) => {
        const hero = HEROES[it.id] || {}, e = h('div', 'tj-card' + (it.off ? ' off' : '')), f = h('div', 'tj-ava'), name = it.name || hero.name || String(it.id);
        e.style.setProperty('--c', bright(it.color || hero.main || '#ffd23f', hero.light)); e.style.setProperty('--bg', hero.shade || '#26306a');
        this.putFace(f, it.face || this.face(hero.model || 'hero_' + it.id), name); e.appendChild(f);
        if (!input.touch && i < 9) e.appendChild(h('u', '', String(i + 1)));
        e.appendChild(h('b', '', name)); if (it.sub) e.appendChild(h('span', '', it.sub));
        e.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse' && this.m === m && !it.off && m.sel !== i) { m.sel = i; this.markPick(m); } });
        e.addEventListener('click', () => { if (this.m !== m) return; if (it.off) { this.sound('no'); return; } this.sound('ok'); this.shut(it.id); });
        m.els.push(e); m.grid.appendChild(e);
      });
      if (items.length && items[m.sel].off) m.sel = this.near(items, m.sel);
      this.show(m, box, o); this.markPick(m);
    });
  }
  markPick(m) { m.els.forEach((e, i) => e.classList.toggle('sel', i === m.sel)); const e = m.els[m.sel]; if (e && m.grid.scrollHeight > m.grid.clientHeight + 2) e.scrollIntoView({ block: 'nearest' }); }
  /** Chooses how many columns of faces give the biggest faces that still fit the window. */
  fitPick(m) {
    const n = m.items.length; if (!n) return;
    const u = this.u, [W, H0] = this.room(), H = H0 - m.head.offsetHeight - u * 1.5, gap = u * 0.5, most = u * 8.4, subs = m.items.some((it) => it.sub);
    const size = (c, words) => { const rows = Math.ceil(n / c); return Math.min((W - u - gap * (c - 1)) / c - u * 0.9, (H - gap * (rows - 1)) / rows - words, most); };
    const best = (words) => { let top = -1e9, cols = 1; for (let c = 1; c <= Math.min(n, 12); c++) { const s = size(c, words) + (n % c === 0 ? 0.5 : 0) - Math.abs(Math.ceil(n / c) - 2) * 0.01; if (s > top + 0.01) { top = s; cols = c; } } return cols; };
    let words = u * (subs ? 3.5 : 2.6), cols = Math.min(n, m.o.cols | 0 || best(words)), tight = false;
    if (subs && size(cols, words) < u * 2.4) { tight = true; words = u * 2.6; cols = Math.min(n, m.o.cols | 0 || best(words)); }   // no room: the small words go
    const fs = Math.max(u * 2.2, size(cols, words)), cw = Math.min(Math.max(fs + u * 1.6, u * 5.2), (W - u - gap * (cols - 1)) / cols);
    const longest = Math.max(1, ...m.items.map((it) => Math.max(...String(it.name || (HEROES[it.id] || {}).name || it.id).split(' ').map((w) => w.length))));
    const g = m.grid.style; m.cols = cols; m.grid.classList.toggle('tight', tight);
    g.setProperty('--cols', cols); g.setProperty('--cw', cw.toFixed(1) + 'px'); g.setProperty('--fs', Math.min(fs, cw - u * 0.7).toFixed(1) + 'px'); g.setProperty('--gap', gap.toFixed(1) + 'px');
    g.setProperty('--nf', clamp((cw - u * 0.5) / (longest * 0.66), 7, u * 0.92).toFixed(1) + 'px');
    this.markPick(m);
  }
  keysPick(m, a) {
    const was = m.sel, num = input.pads[0].num;
    if (a.upJust) m.sel = this.step(m.items, m.sel, m.cols, 0, -1); else if (a.downJust) m.sel = this.step(m.items, m.sel, m.cols, 0, 1);
    else if (a.leftJust) m.sel = this.step(m.items, m.sel, m.cols, -1, 0); else if (a.rightJust) m.sel = this.step(m.items, m.sel, m.cols, 1, 0);
    if (m.sel !== was) { this.markPick(m); this.sound('move'); }
    if (num >= 0 && m.items[num]) { if (m.items[num].off) this.sound('no'); else { this.sound('ok'); this.shut(m.items[num].id); } return; }
    if (a.okJust) { if (!m.items.length || m.items[m.sel].off) this.sound('no'); else { this.sound('ok'); this.shut(m.items[m.sel].id); } } else if (a.backJust) this.back();
  }

  ask(o = {}) {
    if (!this.root) return Promise.resolve(null);
    this.close();
    return new Promise((res) => {
      const len = Math.max(1, o.length | 0 || 4), keys = [...String(o.keys || ALL_KEYS).toUpperCase()];
      const m = { kind: 'ask', o, res, len, val: '', guard: 2, back: false, canBack: true, boxes: [], nav: [], cur: null };
      const box = h('div', 'tj-ask'), l = h('div', 'tj-ask-l'), head = h('div', 'tj-head');
      if (o.title) head.appendChild(h('div', 'tj-title', o.title)); if (o.sub) head.appendChild(h('div', 'tj-sub', o.sub));
      m.boxesEl = h('div', 'tj-boxes'); for (let i = 0; i < len; i++) { const b = h('i'); m.boxes.push(b); m.boxesEl.appendChild(b); }
      const btn = (cls, text, fn) => { const b = h('button', 'tj-key' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.addEventListener('click', () => { if (this.m === m) fn(); }); return b; };
      m.keysEl = h('div', 'tj-keys'); m.count = keys.length; m.kc = keys.length <= 12 ? Math.min(keys.length, keys.length <= 10 ? 5 : 4) : 6;
      const all = keys.map((c) => btn('', c, () => this.type(c)));
      for (let i = 0; i < all.length; i += m.kc) m.nav.push(all.slice(i, i + m.kc));
      m.keysEl.append(...all);
      const rub = btn('rub', '', () => this.rub()); rub.innerHTML = RUB; rub.setAttribute('aria-label', 'Delete');
      m.ok = btn('ok', 'OK', () => this.answer()); const back = btn('', 'BACK', () => { this.sound('back'); this.shut(null); });
      const acts = h('div', 'tj-acts'); acts.append(back, rub, m.ok); m.nav.push([back, rub, m.ok]);
      l.append(head, m.boxesEl, acts); m.left = l; box.append(l, m.keysEl);
      input.typing = true;
      this.show(m, box, o); this.paintAsk(m);
    });
  }
  paintAsk(m) { m.boxes.forEach((b, i) => { b.textContent = m.val[i] || ''; b.classList.toggle('cur', i === m.val.length); }); m.ok.classList.toggle('off', m.val.length < m.len); }
  type(c) { const m = this.m; if (!m || m.kind !== 'ask' || m.val.length >= m.len) { this.sound('no'); return; } m.val += c; this.sound('key'); this.paintAsk(m); }
  rub() { const m = this.m; if (!m || m.kind !== 'ask' || !m.val) return; m.val = m.val.slice(0, -1); this.sound('key'); this.paintAsk(m); }
  answer() { const m = this.m; if (!m || m.kind !== 'ask') return; if (m.val.length < m.len) { this.sound('no'); return; } this.sound('ok'); this.shut(m.val); }
  /** The keyboard, while a code is being typed. */
  typeKey(e) {
    const m = this.m; if (!m || m.kind !== 'ask' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); this.rub(); } else if (e.key === 'Escape') { this.sound('back'); this.shut(null); } else if (e.key === 'Enter') { if (e.repeat) return; if (m.cur && m.val.length < m.len) this.press(m); else this.answer(); } else if (e.key.length === 1 && /[a-z0-9]/i.test(e.key)) this.type(e.key.toUpperCase());
  }
  press(m) { const e = m.cur && m.nav[m.cur[0]][m.cur[1]]; if (e) { e.classList.add('hit'); setTimeout(() => e.classList.remove('hit'), 110); e.click(); } }
  fitAsk(m) {
    const u = this.u, [W, H] = this.room(), tall = this.h > this.w, rows = Math.ceil(m.count / m.kc), g = Math.max(4, u * 0.32);
    m.boxesEl.style.setProperty('--bw', Math.min(u * 3, ((tall ? W : W * 0.46) - (m.len - 1) * u * 0.4) / m.len).toFixed(1) + 'px');
    const roomW = tall ? W : W - m.left.offsetWidth - u * 1.6, roomH = tall ? H - m.left.offsetHeight - u : H;
    m.keysEl.style.setProperty('--kc', m.kc); m.keysEl.style.setProperty('--kg', g.toFixed(1) + 'px');
    m.keysEl.style.setProperty('--kw', clamp((roomW - g * (m.kc - 1)) / m.kc, 24, u * 3.7).toFixed(1) + 'px'); m.keysEl.style.setProperty('--kh', clamp((roomH - g * (rows - 1)) / rows, 24, u * 3.1).toFixed(1) + 'px');
  }
  keysAsk(m, a) {   // arrows or a gamepad walk over the on-screen keys; gamepad A presses, B rubs out (or goes back)
    const dx = (a.rightJust ? 1 : 0) - (a.leftJust ? 1 : 0), dy = (a.downJust ? 1 : 0) - (a.upJust ? 1 : 0);
    if (dx || dy) {
      let [r, c] = m.cur || [0, 0];
      if (m.cur) { if (dy) { const was = m.nav[r].length; r = (r + dy + m.nav.length) % m.nav.length; c = Math.round((c / Math.max(1, was - 1)) * (m.nav[r].length - 1)); } else c = (c + dx + m.nav[r].length) % m.nav[r].length; }
      if (m.cur) m.nav[m.cur[0]][m.cur[1]].classList.remove('cur');
      m.cur = [r, c]; m.nav[r][c].classList.add('cur'); this.sound('move');
    }
    if (a.okJust) { if (m.cur) this.press(m); else this.answer(); } else if (a.backJust) { if (m.val) this.rub(); else { this.sound('back'); this.shut(null); } }
  }

  // -------------------------------------------------------------------- the end credits
  credits(lines, o = {}) {
    if (!this.root) return Promise.resolve();
    if (this.cr) this.endCredits();
    return new Promise((res) => {
      const c = this.creditsEl, wrap = h('div', 'tj-roll-w'), roll = h('div', 'tj-roll'), skip = h('div', 'tj-skip');
      if (o.logo) roll.appendChild(this.logo());
      for (const line of lines || []) { const t = String(line == null ? '' : line); roll.appendChild(!t.trim() ? h('br') : t[0] === '#' ? h('h3', '', t.replace(/^#+\s*/, '')) : h('p', '', t)); }
      skip.innerHTML = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15.9"/><circle cx="20" cy="20" r="15.9" pathLength="100"/></svg>';
      skip.appendChild(h('span', '', input.device(0) === 'touch' ? 'HOLD TO SKIP' : 'HOLD ' + input.names(0).jump + ' TO SKIP'));
      wrap.appendChild(roll); c.textContent = ''; c.append(wrap, skip); c.classList.add('on');
      const cr = this.cr = { res, roll, skip, y: this.h, h: roll.offsetHeight, speed: o.speed || Math.max(34, this.h * 0.085), hold: 0, press: false, guard: 2 };
      c.onpointerdown = (e) => { e.stopPropagation(); cr.press = true; }; c.onpointerup = c.onpointercancel = c.onpointerleave = () => { cr.press = false; };
      roll.style.transform = 'translateY(' + cr.y + 'px)';
    });
  }
  endCredits() { const cr = this.cr; if (!cr) return; this.cr = null; this.creditsEl.classList.remove('on'); this.creditsEl.textContent = ''; cr.res(); }

  // -------------------------------------------------------------------- covering the picture
  fade(k, secs = 0.4, color) {
    if (!this.root) return Promise.resolve();
    const f = this.fd; if (color) f.style.background = color;
    f.style.transition = secs > 0 ? 'opacity ' + secs + 's linear' : 'none'; void f.offsetWidth; f.style.opacity = clamp(+k || 0, 0, 1);
    return new Promise((r) => (secs > 0 ? setTimeout(r, secs * 1000) : r()));
  }
  loading(t) {
    const page = document.getElementById('loading');
    if (!this.root) { if (page) { page.style.display = t ? 'flex' : 'none'; if (t) page.textContent = t; } return; }
    if (page) page.style.display = 'none';
    this.loadEl.classList.toggle('on', !!t); if (t) this.loadText.textContent = t; this.busy();
  }

  // -------------------------------------------------------------------- every frame
  update(dt) {
    if (!this.root) return;
    dt = dt > 0 ? Math.min(dt, 0.1) : 1 / 60;
    const a = input.any, pads = input.pads, r = this.root;
    if (input.touch !== this.k.touch) { this.k.touch = input.touch; r.classList.toggle('touch', input.touch); this.measure(); }
    const m = this.m;
    if (m) { if (m.guard > 0) m.guard--; else if (m.kind === 'menu') this.keysMenu(m, a); else if (m.kind === 'pick') this.keysPick(m, a); else this.keysAsk(m, a); return; }
    const ok = a.okJust || pads[0].goJust || pads[0].jumpJust || pads[1].goJust || pads[1].jumpJust;
    const cr = this.cr;
    if (cr) {
      cr.y -= cr.speed * dt; cr.roll.style.transform = 'translateY(' + cr.y.toFixed(1) + 'px)';
      const held = cr.press || pads.some((p) => p.jump || p.go || p.power) || input.down.has('Space') || input.down.has('Enter');
      if (cr.guard > 0) { if (!held) cr.guard = 0; } else cr.hold = held ? cr.hold + dt : Math.max(0, cr.hold - dt * 2);
      cr.skip.style.setProperty('--k', clamp(cr.hold, 0, 1).toFixed(3));
      if (cr.hold >= 1 || cr.y < -cr.h) this.endCredits();
      return;
    }
    const t = this.talk;
    if (t) {
      if (!t.done) { t.n += dt * TYPE_SPEED; const n = Math.floor(t.n); if (n >= t.text.length) this.sayDone(); else if (n !== this.sayShown.textContent.length) { this.sayShown.textContent = t.text.slice(0, n); this.sayRest.textContent = t.text.slice(n); } }
      if (t.guard > 0) t.guard--; else if (ok) this.sayOk();
    }
  }
}
export const ui = new UI();
