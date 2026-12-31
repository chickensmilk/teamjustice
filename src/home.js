// The home page only needs the pixel font the games use.
import '@fontsource/press-start-2p/index.css';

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
