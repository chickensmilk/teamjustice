// Everything the game remembers between scenes (and between visits, through the browser's storage).
// each game on the site keeps its own saved game: a page can name its own with window.__TJ = { save: '...' }
const KEY = (typeof window !== 'undefined' && window.__TJ && window.__TJ.save) || 'team-justice-save-v1';

export const G = {
  players: 1,
  lives: 3,
  hearts: 3,
  gems: 0,
  heroes: ['inferno', 'water'], // heroes who have joined the team so far
  active: ['inferno', 'water'], // which hero each player is using right now
  level: 'home', // level to continue from
  cp: null, // checkpoint inside that level {x, y}
  flags: {}, // things done in the current stage (pets rescued, key found...)
  cleared: {}, // stages finished
  pets: false, // the dragon and the axolotl stay with the team once Stage 1 is won
  muted: false,
  mode: 'normal', // 'normal' is the story; 'challenge' is the same game against the clock
  clock: 0, // challenge: seconds left in the stage being played
  clockStage: null, // challenge: which stage that clock belongs to
};

export function newGame(players, mode = 'normal') {
  Object.assign(G, { players, mode, clock: 0, clockStage: null, lives: 3, hearts: 3, gems: 0, heroes: ['inferno', 'water'], active: ['inferno', 'water'], level: 'home', cp: null, flags: {}, cleared: {}, pets: false });
}
export function saveGame() {
  try { localStorage.setItem(KEY, JSON.stringify({ ...G, won: false })); localStorage.setItem(KEY + '-muted', G.muted ? '1' : '0'); } catch (e) { /* private browsing: just don't save */ }
}
export function loadGame() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (!d || !d.level) return false;
    const muted = G.muted;
    Object.assign(G, { mode: 'normal', clock: 0, clockStage: null }, d, { muted, won: false }); // games saved before Challenge existed are normal ones
    return true;
  } catch (e) { return false; }
}
/** The sound setting belongs to the player, not to one saved game. */
export function savedMuted() { try { return localStorage.getItem(KEY + '-muted') === '1'; } catch (e) { return false; } }
export function saveMuted() { try { localStorage.setItem(KEY + '-muted', G.muted ? '1' : '0'); } catch (e) { /* fine */ } }
export function savedPlayers() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.players === 2 ? 2 : 1; } catch (e) { return 1; } }
export function savedMode() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.mode === 'challenge' ? 'challenge' : 'normal'; } catch (e) { return 'normal'; } }
export function hasSave() {
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return !!(d && d.level && d.level !== 'home'); } catch (e) { return false; }
}
