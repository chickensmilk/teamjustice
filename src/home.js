// The home page only needs the pixel font the games use.
import '@fontsource/press-start-2p/index.css';
import { Chip, SONGS } from './audio/chip.js';

// ---- soft music: the Team Justice title tune, slower and quieter, with round sounds and hardly any drums
SONGS.lobby = {
  ...SONGS.title, bpm: 100, echo: 0.3, drum: 'k-------h-------'.repeat(16),
  mix: { lead: { w: 'triangle', vol: 0.085, gate: 0.9, a: 0.03 }, harm: { w: 'sine', vol: 0.034, gate: 0.8, a: 0.02 }, bass: { w: 'sine', vol: 0.075, gate: 0.85, a: 0.02 }, drum: { vol: 0.03 } },
};
const SOUND = 'team-justice-home-sound', music = document.getElementById('music');
let on = true; try { on = localStorage.getItem(SOUND) !== 'off'; } catch (e) { /* on */ }
const tune = () => { if (on) Chip.play('lobby'); else Chip.stop(); music.setAttribute('aria-pressed', on); music.textContent = on ? 'MUSIC: ON' : 'MUSIC: OFF'; };
music.addEventListener('click', () => { on = !on; try { localStorage.setItem(SOUND, on ? 'on' : 'off'); } catch (e) { /* fine */ } tune(); });
window.addEventListener('pagehide', () => Chip.stop()); window.addEventListener('pageshow', tune);
tune(); Chip.unlock(); // browsers that do not allow sound yet start it at the first tap, click or key

// ---- the lock (public/lock.js knows when it is on, and which code opens it)
const lock = window.TJLock, ask = document.getElementById('ask'), code = document.getElementById('code'), wrong = document.getElementById('wrong');
const showLocks = () => document.body.classList.toggle('locked', !!lock && lock.locked());
let going = null;
const askFor = (url) => { going = url; code.value = ''; wrong.textContent = ''; if (!ask.open) ask.showModal(); code.focus(); };
const check = () => {
  if (lock.tryCode(code.value)) { ask.close(); showLocks(); location.href = going; return; }
  wrong.textContent = 'WRONG CODE. TRY AGAIN!'; code.value = ''; code.focus();
  ask.classList.remove('no'); void ask.offsetWidth; ask.classList.add('no');
};
if (lock) {
  showLocks(); setInterval(showLocks, 1000); // the padlocks appear at midnight by themselves
  window.addEventListener('pageshow', showLocks);
  document.querySelectorAll('a.card').forEach((a) => a.addEventListener('click', (e) => { if (lock.locked()) { e.preventDefault(); askFor(a.href); } }));
  ask.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); check(); });
  code.addEventListener('input', () => { code.value = code.value.replace(/\D/g, ''); wrong.textContent = ''; if (code.value.length === 4) check(); });
  document.getElementById('no').addEventListener('click', () => ask.close());
  // somebody opened a game's own address: they were sent here, so ask at once
  const game = new URLSearchParams(location.search).get('game');
  if (game) { history.replaceState(null, '', location.pathname); if (lock.locked() && /^(galaxy|time|sky|universes)$/.test(game)) askFor('./' + game + '/'); }
}
