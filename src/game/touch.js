// On-screen buttons for phones and tablets. They sit on top of the game as ordinary page elements,
// so several fingers can press different buttons at once. How they look and where they go is in touch.css.
import './touch.css';
import { Chip } from '../audio/chip.js';
import { G, saveMuted } from '../state.js';

export const Touch = {
  enabled: false, left: false, right: false, jump: false,
  pressed: { jump: 0, power: 0, swap: 0, down: 0, pause: 0, item: 0 },
  /** True once for each tap of a button. */
  just(name) { if (this.pressed[name]) { this.pressed[name] = 0; return true; } return false; },
  clear() { for (const k of Object.keys(this.pressed)) this.pressed[k] = 0; },
  setGo() {}, setDim() {}, setLabels() {}, setItem() {}, setPower() {}, playing: false, power: false, swap: false,
  /** True while two buttons side by side may be pressed with one thumb (the second game's tricks). */
  combo: false,
  setPlay(on) { this.playing = on; },
};

// little white pictures for the buttons
const pic = (d, more = '') => `<svg viewBox="0 0 24 24" aria-hidden="true">${more}<path d="${d}"/></svg>`;
const pen = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const STAR = pic('M12 2l2.6 6.6L22 9.5l-5.5 4.6L18.2 22 12 17.8 5.8 22l1.7-7.9L2 9.5l7.4-.9z');
const POWERS = {
  fire: pic('M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-6 1-10z'),
  water: pic('M12 2c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z'),
  bolt: pic('M13 2 5 13h5l-2 9 9-12h-5z'),
  plant: pic('M5 19C5 9 11 4 20 4c0 9-4 15-13 15l-2 2z'),
  animal: pic('M12 11c3 0 6 3.5 6 6 0 2-2 3-6 3s-6-1-6-3c0-2.5 3-6 6-6z', '<circle cx="6.5" cy="9.5" r="2.2"/><circle cx="12" cy="6" r="2.2"/><circle cx="17.5" cy="9.5" r="2.2"/>'),
  wind: pen('M3 9h10a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7'),
  ice: pen('M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5'),
  light: pic('M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z', '<path d="M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>'),
  earth: pic('M3 20 6.5 10l5.5-5 6 3.5L21 20z'),
  music: pic('M9 4v11.2a3.2 3.2 0 1 0 2 3V8l8-2v7.2a3.2 3.2 0 1 0 2 3V3z'),
  magma: pic('M3 21 9 10h6l6 11z', '<path d="M12 1.5c1.5 2 2.5 3 2.5 4.5a2.5 2.5 0 0 1-5 0c0-1.5 1-2.5 2.5-4.5z"/>'),
  amber: pic('M12 2 20 9 12 22 4 9z'),
  charm: pic('M12 21C5 15 2 12 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4-3 7-10 13z'),
};
const UP = pic('M12 3 21 13h-5.5v8h-7v-8H3z');
const SWAP = pic('M7 3 2 8l5 5V9.5h11v-3H7zM17 21l5-5-5-5v3.5H6v3h11z');
const BAG = pic('M4 9h16v11H4z', '<path d="M8.5 9V5.5h7V9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>');
const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7.5 7 12 2.5 16.5 7M6 11H4.5v10h15V11H18"/></svg>';

const HTML = `
<div id="t-deck"></div>
<div id="t-pad"><span class="k" id="t-l">${pic('M16 4 6 12l10 8z')}</span><span class="k" id="t-r">${pic('M8 4l10 8-10 8z')}</span></div>
<div id="t-keys" class="three">
  <span class="k" id="t-swap"><i class="ic">${SWAP}</i><b>SWAP</b></span>
  <span class="k" id="t-item" style="display:none"><i class="ic">${BAG}</i><b>GADGET</b></span>
  <span class="k" id="t-power"><i class="ic">${STAR}</i><b>POWER</b></span>
  <span class="k" id="t-jump"><i class="ic">${UP}</i><b>JUMP</b></span>
</div>
<button class="k" id="t-go">GO</button>
<button class="k" id="t-pause" aria-label="Pause">${pic('M6 4h4v16H6zM14 4h4v16h-4z')}</button>
<div id="t-top"><button class="pill" id="t-mute">SOUND</button><button class="pill" id="t-full">FULL SCREEN</button></div>
<div id="t-tip">WANT IT FULL SCREEN, WITH NO BROWSER BARS? Tap <em>SHARE</em> ${SHARE} and then <em>Add to Home Screen</em>.<button class="pill" id="t-tip-x">OK, GOT IT</button></div>`;

// the two buttons beside POWER that one thumb may press together with it
const PAIRS = { power: ['jump', 'swap'], jump: ['power'], swap: ['power'] };

export function initTouch() {
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const start = () => { if (!Touch.enabled) build(); };
  if (coarse) start(); else window.addEventListener('touchstart', start, { once: true, passive: true });
}

function build() {
  Touch.enabled = true;
  document.body.classList.add('touch');
  const root = document.createElement('div');
  root.id = 'touch'; root.innerHTML = HTML;
  document.body.appendChild(root);
  const $ = (id) => root.querySelector('#' + id);
  const stop = (e) => { e.preventDefault(); };
  const grab = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch (x) { /* older browsers */ } };

  // left / right: one pad, so a thumb can slide from one side to the other without lifting
  const pad = $('t-pad'), l = $('t-l'), r = $('t-r');
  let padId = null;
  const aim = (e) => {
    const b = pad.getBoundingClientRect(), right = e.clientX > b.left + b.width / 2;
    Touch.left = !right; Touch.right = right;
    l.classList.toggle('on', !right); r.classList.toggle('on', right);
  };
  const release = (e) => {
    if (e.pointerId !== padId) return;
    padId = null; Touch.left = Touch.right = false; l.classList.remove('on'); r.classList.remove('on');
  };
  pad.addEventListener('pointerdown', (e) => { stop(e); padId = e.pointerId; grab(pad, e); aim(e); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === padId) aim(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => pad.addEventListener(n, release));

  // the action buttons are one block: a finger presses the button it is nearest to, so a near miss still counts,
  // and (in the second game) a thumb laid on the join between POWER and its neighbour presses both
  const block = $('t-keys');
  const keys = [['swap', true], ['item', false], ['power', true], ['jump', true]].map(([name, hold]) => ({ name, hold, el: $('t-' + name), n: 0 }));
  const key = Object.fromEntries(keys.map((k) => [k.name, k]));
  const fingers = new Map(); // which buttons each finger is holding
  const press = (k) => { if (k.n++ === 0) { k.el.classList.add('on'); if (k.hold) Touch[k.name] = true; } Touch.pressed[k.name] = 1; };
  const lift = (k) => { if (k.n > 0 && --k.n === 0) { k.el.classList.remove('on'); if (k.hold) Touch[k.name] = false; } };
  const pair = (a, b) => Touch.combo && !!PAIRS[a.name] && PAIRS[a.name].includes(b.name);
  const away = (k, e) => { // how far outside a button a finger is (0 on the button)
    const q = k.el.getBoundingClientRect();
    return Math.hypot(Math.max(q.left - e.clientX, 0, e.clientX - q.right), Math.max(q.top - e.clientY, 0, e.clientY - q.bottom));
  };
  const pick = (e, held) => {
    const b = key.jump.el.getBoundingClientRect().width, gap = b * 0.1, edge = Math.max(6, b * 0.11), reach = b * 0.45;
    const near = keys.filter((k) => k.el.style.display !== 'none').map((k) => ({ k, d: away(k, e) })).sort((p, q) => p.d - q.d);
    const first = near[0], out = new Set();
    if (!held) { // a new touch: the nearest button, and its partner too when the finger lands on their join
      if (first.d <= reach) { out.add(first.k); const o = near[1]; if (o && pair(first.k, o.k) && o.d <= gap + edge) out.add(o.k); }
      return out;
    }
    // a finger that moves: it takes a button it slides onto, and keeps a partner it has only just left
    if ((first.d === 0 || held.has(first.k)) && first.d <= reach) out.add(first.k);
    if (out.size) { const o = near.find((q) => q.k !== first.k && held.has(q.k) && pair(q.k, first.k) && q.d <= gap + edge * 2.5); if (o) out.add(o.k); }
    else { const o = near.find((q) => held.has(q.k) && q.d <= reach); if (o) out.add(o.k); }
    return out;
  };
  const hold = (id, next) => {
    const cur = fingers.get(id) || new Set();
    cur.forEach((k) => { if (!next.has(k)) lift(k); });
    next.forEach((k) => { if (!cur.has(k)) press(k); });
    fingers.set(id, next);
  };
  const letGo = (e) => { const cur = fingers.get(e.pointerId); if (!cur) return; fingers.delete(e.pointerId); cur.forEach(lift); };
  block.addEventListener('pointerdown', (e) => { stop(e); grab(block, e); hold(e.pointerId, pick(e, null)); });
  block.addEventListener('pointermove', (e) => { const cur = fingers.get(e.pointerId); if (cur) hold(e.pointerId, pick(e, cur)); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => block.addEventListener(n, letGo));

  const words = { jump: 'JUMP', power: 'POWER', swap: 'SWAP' };
  const write = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  // other screens (the spaceship) can rename the buttons; no argument puts the usual words back
  Touch.setLabels = (o = {}) => { for (const n of Object.keys(words)) write(key[n].el.lastElementChild, o[n] || words[n]); };
  // the picture on the POWER button: the power of the hero being played
  let power = '';
  Touch.setPower = (kind) => { if (kind === power) return; power = kind; key.power.el.firstElementChild.innerHTML = POWERS[kind] || STAR; };
  // the second game's pocket gadget: the button shows what is in the pocket (icon: a picture of it, as a data URL)
  let itemText = null, itemIcon = '';
  Touch.setItem = (text, icon = '') => {
    if (text === itemText && icon === itemIcon) return;
    itemText = text; itemIcon = icon;
    const el = key.item.el, ic = el.firstElementChild;
    el.style.display = text ? '' : 'none'; block.classList.toggle('three', !text);
    if (text) write(el.lastElementChild, text);
    ic.style.backgroundImage = icon ? `url(${icon})` : ''; ic.innerHTML = icon ? '' : BAG;
  };

  // GO and pause are ordinary buttons
  const button = (id, name) => {
    const el = $(id);
    el.addEventListener('pointerdown', (e) => { stop(e); el.classList.add('on'); Touch.pressed[name] = 1; });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => el.addEventListener(n, () => el.classList.remove('on')));
    return el;
  };
  const go = button('t-go', 'down');
  button('t-pause', 'pause');

  const mute = $('t-mute');
  const paintMute = () => { mute.textContent = Chip.muted ? 'SOUND OFF' : 'SOUND ON'; };
  mute.addEventListener('pointerdown', (e) => { stop(e); G.muted = Chip.toggleMute(); saveMuted(); });
  paintMute(); Chip.watch(paintMute);
  const full = $('t-full'), doc = document.documentElement;
  if (!doc.requestFullscreen) full.style.display = 'none';
  full.addEventListener('pointerup', async (e) => { // browsers only allow full screen when the finger lifts
    stop(e);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else { await doc.requestFullscreen(); if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape').catch(() => {}); }
    } catch (x) { /* not allowed on this device: nothing to do */ }
  });

  // iPhones and iPads cannot hide the browser's bars from a web page: the way to a full screen is the home screen.
  // Say so on the menus until somebody taps OK. (Never when the game is already running from the home screen.)
  const mm = (q) => !!window.matchMedia && window.matchMedia(q).matches;
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
  const alone = navigator.standalone === true || mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)');
  const TIP = 'team-justice-home-tip';
  let told = false; try { told = !!localStorage.getItem(TIP); } catch (x) { /* private mode */ }
  const tip = $('t-tip');
  if (apple && !alone && !told) tip.classList.add('show');
  $('t-tip-x').addEventListener('pointerdown', (e) => { stop(e); tip.classList.remove('show'); try { localStorage.setItem(TIP, '1'); } catch (x) { /* private mode */ } });

  // holding a button down must never turn into a text selection, a menu or a magnifier
  root.addEventListener('touchstart', stop, { passive: false });
  // stop the page from scrolling, zooming or showing menus while playing
  ['contextmenu', 'gesturestart', 'dblclick'].forEach((n) => document.addEventListener(n, stop, { passive: false }));
  document.addEventListener('touchmove', stop, { passive: false });

  // "roomy": sideways, with empty space beside the picture
  const layout = () => { root.classList.toggle('roomy', (window.innerWidth - window.innerHeight * 16 / 9) / 2 >= 150); };
  window.addEventListener('resize', layout); layout();
  window.dispatchEvent(new Event('resize')); // the picture may need to move to make room

  Touch.setPlay = (on) => {
    Touch.playing = on; root.classList.toggle('play', on);
    if (!on) { // hidden buttons can never be "still held"
      Touch.left = Touch.right = Touch.jump = Touch.power = Touch.swap = false; padId = null;
      fingers.clear(); keys.forEach((k) => { k.n = 0; });
      root.querySelectorAll('.on').forEach((el) => el.classList.remove('on'));
    }
  };
  Touch.setPlay(Touch.playing);
  Touch.setGo = (on) => { if (go.classList.contains('show') !== on) go.classList.toggle('show', on); };
  Touch.setDim = (on) => { if (root.classList.contains('dim') !== on) root.classList.toggle('dim', on); };
}
