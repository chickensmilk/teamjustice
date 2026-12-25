// Everything the game remembers between scenes (and between visits, through the browser's storage).
const KEY = 'team-justice-save-v1';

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
};

export function newGame(players) {
  Object.assign(G, { players, lives: 3, hearts: 3, gems: 0, heroes: ['inferno', 'water'], active: ['inferno', 'water'], level: 'home', cp: null, flags: {}, cleared: {}, pets: false });
}
export function saveGame() {
  try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) { /* private browsing: just don't save */ }
}
export function loadGame() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (!d || !d.level) return false;
    Object.assign(G, d);
    return true;
  } catch (e) { return false; }
}
export function hasSave() {
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return !!(d && d.level && d.level !== 'home'); } catch (e) { return false; }
}
