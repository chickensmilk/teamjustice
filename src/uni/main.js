// Team Justice: Heroes of the Universes (game 4). The page universes/index.html starts here.
import '@fontsource/fredoka/latin-600.css';
import { app } from './app.js';

// the tunes and sounds of this game add themselves to the sound engine when their file is loaded
import.meta.glob('./music.js', { eager: true });

window.addEventListener('contextmenu', (e) => e.preventDefault());
app.start().catch((e) => { console.error('could not start the game', e); const l = document.getElementById('loading'); if (l) l.textContent = 'SOMETHING WENT WRONG. PLEASE RELOAD THE PAGE.'; });
if (import.meta.env && import.meta.env.DEV) window.__uni = app;
