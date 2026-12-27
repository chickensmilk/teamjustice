// On-screen buttons for phones and tablets. They sit on top of the game as ordinary page elements,
// so several fingers can press different buttons at once.
import { Chip } from '../audio/chip.js';
import { G, saveMuted } from '../state.js';

export const Touch = {
  enabled: false, left: false, right: false, jump: false,
  pressed: { jump: 0, power: 0, swap: 0, down: 0, pause: 0, item: 0 },
  /** True once for each tap of a button. */
  just(name) { if (this.pressed[name]) { this.pressed[name] = 0; return true; } return false; },
  clear() { for (const k of Object.keys(this.pressed)) this.pressed[k] = 0; },
  setGo() {}, setDim() {}, setLabels() {}, setItem() {}, playing: false, power: false, swap: false,
  setPlay(on) { this.playing = on; },
};

const HTML = `
<div id="t-pad"><span id="t-l">&#9664;</span><span id="t-r">&#9654;</span></div>
<button id="t-go">GO</button>
<button id="t-swap">SWAP</button>
<button id="t-power">POWER</button>
<button id="t-jump">JUMP</button>
<button id="t-item" style="display:none">ITEM</button>
<button id="t-pause" aria-label="Pause">II</button>
<div id="t-top"><button id="t-mute">SOUND</button><button id="t-full">FULL</button></div>
<div id="t-turn">Turn your screen sideways for a bigger picture</div>`;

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
  pad.addEventListener('pointerdown', (e) => { stop(e); padId = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch (x) { /* older browsers */ } aim(e); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === padId) aim(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => pad.addEventListener(n, release));

  const button = (id, name, hold) => {
    const el = $(id);
    el.addEventListener('pointerdown', (e) => { stop(e); el.classList.add('on'); Touch.pressed[name] = 1; if (hold) Touch[name] = true; });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => el.addEventListener(n, () => { el.classList.remove('on'); if (hold) Touch[name] = false; }));
    return el;
  };
  const els = { jump: button('t-jump', 'jump', true), power: button('t-power', 'power', true), swap: button('t-swap', 'swap', true) };
  const words = { jump: 'JUMP', power: 'POWER', swap: 'SWAP' };
  // other screens (the spaceship) can rename the buttons; no argument puts the usual words back
  Touch.setLabels = (o = {}) => { for (const n of Object.keys(els)) els[n].textContent = o[n] || words[n]; };
  const go = button('t-go', 'down');
  button('t-pause', 'pause');
  // the second game's pocket gadget: the button only shows while there is something to use
  const item = button('t-item', 'item');
  Touch.setItem = (text) => { item.style.display = text ? '' : 'none'; if (text) item.textContent = text; };

  const mute = $('t-mute');
  const paintMute = () => { mute.textContent = Chip.muted ? 'SOUND OFF' : 'SOUND ON'; };
  mute.addEventListener('pointerdown', (e) => { stop(e); G.muted = Chip.toggleMute(); saveMuted(); paintMute(); });
  paintMute();
  const full = $('t-full'), doc = document.documentElement;
  if (!doc.requestFullscreen) full.style.display = 'none';
  full.addEventListener('pointerup', async (e) => { // browsers only allow full screen when the finger lifts
    stop(e);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else { await doc.requestFullscreen(); if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape').catch(() => {}); }
    } catch (x) { /* not allowed on this device: nothing to do */ }
  });
  // holding a button down must never turn into a text selection, a menu or a magnifier
  root.addEventListener('touchstart', stop, { passive: false });
  // stop the page from scrolling, zooming or showing menus while playing
  ['contextmenu', 'gesturestart', 'dblclick'].forEach((n) => document.addEventListener(n, stop, { passive: false }));
  document.addEventListener('touchmove', stop, { passive: false });

  window.dispatchEvent(new Event('resize')); // the picture may need to move to make room
  Touch.setPlay = (on) => {
    Touch.playing = on; root.classList.toggle('play', on);
    if (!on) { // hidden buttons can never be "still held"
      Touch.left = Touch.right = Touch.jump = Touch.power = Touch.swap = false; padId = null;
      root.querySelectorAll('.on').forEach((el) => el.classList.remove('on'));
    }
  };
  Touch.setPlay(Touch.playing);
  Touch.setGo = (on) => { if (go.classList.contains('show') !== on) go.classList.toggle('show', on); };
  Touch.setDim = (on) => { if (root.classList.contains('dim') !== on) root.classList.toggle('dim', on); };
}
