// music.js - songs and sound effects for Team Justice: Heroes of the Universes (all original).
// Importing this file adds 20 looping tunes (uni_*), one short jingle (uni_news_sting) and 43 sound
// effects (u_*) to chip.js. addUniMusic() does the same again by hand and is safe to call twice.
//
//   import '../uni/music.js';            // or: import { addUniMusic, UNI_TUNES, UNI_SFX } from './music.js'
//   Chip.play('uni_title');              // start or change the music (does nothing if it is already playing)
//   Chip.stop();                         // silence
//   Chip.sfx('u_gem');                   // one sound effect
//   Chip.jingle('uni_news_sting'); Chip.play('uni_news');   // the sting once, then the worried loop
//
// Song format (see the top of ../audio/chip.js): one step = a 16th note, every channel of a song adds
// up to the same number of steps. Most songs have 16 steps in a bar; the waltz (uni_donut) and the
// rocking sea tune (uni_ocean) have 12, and uni_clock drops a beat at the end of every fourth bar.
// The tunes (lead) are written out by hand. The chords under them are written as chord names, and the
// little kit below turns those into the harmony and bass parts, so the parts always agree.
import { SONGS, SFX, tone, noise, seq } from '../audio/chip.js';

// ---------------------------------------------------------------- composing kit
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const acc = (s) => (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
const pc = (s) => (STEP[s[0]] + acc(s) + 12) % 12; // 'Bb' -> 10
const num = (n) => 12 * (+n.slice(-1) + 1) + STEP[n[0]] + acc(n); // 'C4' -> 60
const name = (m) => NAMES[m % 12] + (Math.floor(m / 12) - 1); // 60 -> 'C4'
const KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] };

// 'Bbm7/F' -> { pcs: the chord's notes (0-11), low: the bass note (0-11) }
function chord(sym) {
  const m = /^([A-G][#b]?)(maj7|m7|m|7)?(?:\/([A-G][#b]?))?$/.exec(sym);
  if (!m) throw new Error('uni music: bad chord "' + sym + '"');
  const root = pc(m[1]);
  return { pcs: KIND[m[2] || ''].map((i) => (root + i) % 12), low: m[3] ? pc(m[3]) : root };
}
// The chord's notes going up from the first one at or above `lo`. The window never moves, so from one
// chord to the next every voice takes the smallest step it can.
function stack(sym, lo, n) {
  const { pcs } = chord(sym);
  const out = [];
  for (let m = lo; out.length < n; m++) if (pcs.includes(m % 12)) out.push(m);
  return out;
}
// 'Eb Ab Fm,Bb A:12' -> one entry per bar: a bar is one chord, two chords sharing it (comma), or a
// bar of another length (':12').
const plan = (chords, bar) => chords.trim().split(/\s+/).map((tok) => {
  const [names, n] = tok.split(':');
  const list = names.split(',');
  return list.map((c) => [c, (n ? +n : bar) / list.length]);
});
// Harmony part. `pat` picks notes out of stack(): '0 2 1 2' is bottom, third, second, third; '-' rests.
// Every note is `d` steps long and the pattern goes round until the chord's time is used up.
function comp(chords, lo, pat, d = 2, bar = 16) {
  const p = pat.split(' ');
  return plan(chords, bar).map((b) => b.map(([c, steps]) => {
    const st = stack(c, num(lo), 8);
    let out = '';
    for (let i = 0; i * d < steps; i++) {
      const k = p[i % p.length];
      out += (k === '-' ? '-' : name(st[+k])) + ':' + d + ' ';
    }
    return out;
  }).join('')).join('| ');
}
// Bass part. `pat` is a bar of 'R:4 5:2 ...': R root, 3 third, 5 fifth, 7 seventh (the octave if the
// chord has none), 8 octave, v the fifth below, b / u the half step below / above the root, - rest. A chord that
// only gets part of a bar plays the start of the pattern.
function line(chords, pat, lo = 'D2', bar = 16) {
  const p = pat.split(' ').map((x) => x.split(':'));
  return plan(chords, bar).map((b) => b.map(([c, steps]) => {
    let r = num(lo);
    while (r % 12 !== chord(c).low) r++;
    const st = [r, ...stack(c, r + 1, 3)];
    const at = { R: r, 3: st[1], 5: st[2], 7: st[3], 8: r + 12, v: st[2] - 12 >= 36 ? st[2] - 12 : st[2], b: r - 1, u: r + 1 };
    let out = '';
    let left = steps;
    for (let i = 0; left > 0; i++) {
      const [k, n] = p[i % p.length];
      const len = Math.min(+n, left);
      out += (k === '-' ? '-' : name(at[k])) + ':' + len + ' ';
      left -= len;
    }
    return out;
  }).join('')).join('| ');
}
// Drums: `bars` bars of `main`, every fourth one is `fill`, the very first is `first`.
const kit = (bars, main, fill = main, first = main) => Array.from({ length: bars }, (_, i) => (i === 0 ? first : i % 4 === 3 ? fill : main)).join('');
// Move a tune up or down by `n` half steps; move a line of chord names the same way.
const shift = (tune, n) => tune.replace(/[A-G][#b]?\d/g, (x) => name(num(x) + n));
const shiftChords = (chords, n) => chords.replace(/[A-G][#b]?/g, (x) => NAMES[(pc(x) + n) % 12]);
// The mirror: turn a tune upside down around the note `axis`, and play a tune back to front.
const invert = (tune, axis) => tune.replace(/[A-G][#b]?\d/g, (x) => name(2 * num(axis) - num(x)));
const backwards = (tune) => tune.split('|').map((b) => b.trim().split(/\s+/).reverse().join(' ')).reverse().join(' | ');
// The chords of an upside-down tune: every major chord becomes the minor chord that is its mirror
// picture, and every minor chord a major one (plain three-note chords only).
const invertChords = (chords, axis) => chords.replace(/([A-G][#b]?)(m?)/g, (x, r, m) => NAMES[(2 * pc(axis) - pc(r) - 7 + 24) % 12] + (m ? '' : 'm'));
const backwardsChords = (chords) => chords.split(' ').reverse().map((b) => b.split(',').reverse().join(',')).join(' ');
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------------------------------------------------------------- tunes shared by more than one song
// The Heroes of the Universes theme (E flat major): three steps and a leap up to a long note, and the
// whole shape climbs one stair higher each bar. The title plays it; the happy ending brings it home.
const THEME = `Bb4:2 Eb5:2 F5:2 Bb5:6 G5:2 F5:2 | Eb5:2 Ab5:2 Bb5:2 C6:6 Bb5:2 Ab5:2 | G5:2 C6:2 D6:2 Eb6:6 F6:2 Eb6:2 | D6:8 Bb5:4 F5:4`;
const ANSWER = `Bb4:2 Eb5:2 F5:2 Bb5:6 C6:2 Bb5:2 | Eb5:2 Ab5:2 Bb5:2 C6:6 Eb6:2 C6:2 | F6:4 Eb6:2 C6:2 D6:4 Bb5:2 D6:2 | Eb6:10 -:2 Bb5:2 G5:2`;
// The last climb: the theme's shape twice more, then two bright borrowed chords (B and D flat) that
// open like big doors onto the home chord.
const CLIMB = `Eb5:2 Ab5:2 Bb5:2 C6:6 Eb6:2 C6:2 | F5:2 Bb5:2 C6:2 D6:6 F6:2 D6:2 | Eb6:6 B5:2 F6:6 Db6:2`;
const THEME_CHORDS = 'Eb Ab Cm Bb Eb Ab Fm,Bb Eb';
const CLIMB_CHORDS = 'Eb Ab Cm Bb Ab Bb B,Db Eb';

// Team Justice's home tune (G major): hop, hop, hop, a little wiggle, and down again.
const HOME_A = `D5:2 G5:2 B5:2 -:2 A5:1 B5:1 A5:2 G5:2 -:2 | E5:2 G5:2 B5:2 -:2 A5:1 B5:1 A5:2 G5:2 E5:2 | C6:3 B5:1 A5:2 G5:2 E5:2 G5:2 C6:4 | B5:2 A5:2 F#5:2 D5:2 F#5:1 G5:1 A5:2 -:4 |
                D5:2 G5:2 B5:2 -:2 D6:1 E6:1 D6:2 B5:2 -:2 | E6:2 D6:2 B5:2 -:2 G5:1 A5:1 B5:2 G5:2 E5:2 | A5:2 C6:2 E6:2 C6:2 D6:2 C6:2 A5:2 F#5:2 | G5:4 -:2 D5:2 G5:4 -:4`;
const HOME_A2 = `D5:2 G5:2 B5:2 -:2 A5:1 B5:1 A5:2 G5:2 -:2 | E5:2 G5:2 B5:2 -:2 A5:1 B5:1 A5:2 G5:2 E5:2 | C6:3 B5:1 A5:2 G5:2 E5:2 G5:2 C6:4 | B5:2 A5:2 F#5:2 D5:2 F#5:1 G5:1 A5:2 -:4 |
                 D5:2 G5:2 B5:2 -:2 D6:1 E6:1 D6:2 B5:2 -:2 | E6:2 D6:2 B5:2 -:2 G5:1 A5:1 B5:2 G5:2 E5:2 | C6:2 E6:2 A5:2 C6:2 F#5:2 A5:2 D6:2 F#6:2 | G6:4 -:2 D6:2 G5:4 -:4`;
const HOME_B = `E6:4 C6:2 G5:2 C6:4 E6:4 | D6:4 B5:2 G5:2 B5:4 D6:4 | C6:4 A5:2 E5:2 A5:2 B5:2 C6:4 | A5:2 F#5:2 D5:2 F#5:2 A5:4 -:4 |
                E6:3 D6:1 C6:2 G5:2 E5:2 G5:2 C6:4 | D6:3 C6:1 B5:2 F#5:2 D5:2 F#5:2 B5:4 | A5:2 B5:2 C6:2 E6:2 D6:2 C6:2 B5:2 A5:2 | G5:6 -:2 D5:2 -:2 G5:2 -:2`;
const HOME_A_CHORDS = 'G Em C D G Em Am,D G';
const HOME_B_CHORDS = 'C G Am D C Bm Am,D G';

// Octavia's eight notes (C minor): heard slowly when she appears, and four times as fast in the battle.
const OCTAVIA = `C4:6 Eb4:2 D4:4 G3:4 | Ab3:6 C4:2 B3:8`;

// The march of all the heroes (B flat major), played three times in uni_gather: low, high, and a step higher.
const MARCH = `Bb4:3 Bb4:1 D5:2 F5:2 Bb5:4 F5:2 D5:2 | Eb5:3 Eb5:1 G5:2 Bb5:2 C6:4 Bb5:2 G5:2 | F5:3 F5:1 A5:2 C6:2 D6:4 C6:2 A5:2 | Bb5:8 -:2 F5:2 Bb5:2 D6:2 |
               D6:4 Bb5:2 G5:2 Bb5:4 D6:4 | Eb6:4 Bb5:2 G5:2 Bb5:4 Eb6:4 | Eb6:2 D6:2 C6:2 G5:2 A5:2 C6:2 F6:2 Eb6:2 | D6:8 Bb5:4 -:4`;
const MARCH_CHORDS = 'Bb Eb F Bb Gm Eb Cm,F Bb';

function build() {
  const songs = {};

  // Title screen: grand and hopeful E flat major. The theme, its answer, a singing middle part that
  // wanders through G minor and a surprise F chord, then the theme again with busier harmony and the
  // big climb. 24 bars, about 46 s.
  {
    const B = 'Ab Bb Gm Cm Ab Bb F7 Bb';
    songs.uni_title = {
      bpm: 126,
      lead: `${THEME} | ${ANSWER} |
             Ab5:6 Bb5:2 C6:4 Eb6:4 | D6:6 C6:2 Bb5:4 F5:4 | G5:6 A5:2 Bb5:4 D6:4 | Eb6:6 D6:2 C6:4 G5:4 |
             Ab5:6 Bb5:2 C6:4 Eb6:4 | F6:6 Eb6:2 D6:4 Bb5:4 | A5:4 C6:4 F6:4 Eb6:4 | D6:6 C6:2 Bb5:4 -:4 |
             ${THEME} | ${CLIMB} | Eb6:8 Bb5:2 G5:2 Eb5:2 -:2`,
      harm: [comp(THEME_CHORDS, 'G3', '0 2 3 2 1 2 3 2'), comp(B, 'G3', '0 1 2 3 2 1 2 1'), comp(CLIMB_CHORDS, 'Bb3', '0 1 2 3 2 1 2 3', 1)].join('| '),
      bass: [line(THEME_CHORDS, 'R:3 R:1 5:2 R:2 R:4 5:2 8:2'), line(B, 'R:8 5:4 R:4'), line(CLIMB_CHORDS, 'R:3 R:1 5:2 R:2 R:2 R:2 5:2 8:2')].join('| '),
      drum: kit(8, 'k-h-s-h-k-khs-h-', 'k-h-s-h-k-s-s-ss', 'c-h-s-h-k-khs-h-') + kit(8, 'k---h-h-s---h-h-', 'k---h-h-s-s-ssss')
        + kit(8, 'k-hhs-hhk-khs-hh', 'k-hhs-hhk-s-ssss', 'c-hhs-hhk-khs-hh'),
      mix: { lead: { w: 0.5, gate: 0.92, vol: 0.26, a: 0.01 }, harm: { w: 0.25, gate: 0.6, vol: 0.11 }, bass: { gate: 0.85, vol: 0.42 }, drum: { vol: 0.36 } },
    };
  }

  // Team Justice's base on the home planet: bright, bouncy G major. Short hopping notes over an
  // oom-pah bass with the harmony chirping on the off-beats, then a smoother singing part. 24 bars, 48 s.
  songs.uni_home = {
    bpm: 120,
    lead: `${HOME_A} | ${HOME_A2} | ${HOME_B}`,
    harm: [comp(HOME_A_CHORDS, 'G4', '- 1 - 2 - 1 - 2'), comp(HOME_A_CHORDS, 'G4', '- 1 - 2 - 1 2 1'), comp(HOME_B_CHORDS, 'G4', '0 1 2 1 0 1 2 1')].join('| '),
    bass: [line(HOME_A_CHORDS, 'R:2 -:2 v:2 -:2 R:2 -:2 v:2 3:2'), line(HOME_A_CHORDS, 'R:2 -:2 v:2 -:2 R:2 -:2 v:2 3:2'), line(HOME_B_CHORDS, 'R:4 5:2 R:2 R:4 5:2 3:2')].join('| '),
    drum: kit(16, 'k-h-s-h-k-h-s-hh', 'k-h-s-h-k-s-s-hh') + kit(8, 'k-h-s-hhk-k-s-h-', 'k-h-s-hhk-s-ssss'),
    mix: { lead: { w: 0.5, gate: 0.7, vol: 0.26 }, harm: { w: 0.25, gate: 0.45, vol: 0.13 }, bass: { gate: 0.7, vol: 0.42 }, drum: { vol: 0.3 } },
  };

  // Breaking news, once: a stern B minor headline that stops on a question. 2 bars, 3.6 s.
  // Use it with Chip.jingle('uni_news_sting'); the loop below starts when it ends.
  songs.uni_news_sting = {
    bpm: 132,
    lead: 'B4:3 B4:1 F#5:4 D5:3 D5:1 G5:4 | E5:2 G5:2 B5:2 E6:2 F#6:2 -:1 F#6:1 F#6:4',
    harm: comp('Bm,G Em,F#', 'A4', '2 2 - 2 2 - 2 1', 1),
    bass: line('Bm,G Em,F#', 'R:2 -:1 R:1 R:2 5:2'),
    drum: 'c-k-s-kkk-k-s-kk' + 'k-k-s-k-ssssc---',
    mix: { lead: { w: 0.5, gate: 0.85, vol: 0.28 }, harm: { w: 0.125, gate: 0.4, vol: 0.13 }, bass: { gate: 0.6, vol: 0.46 }, drum: { vol: 0.45 } },
  };
  // The worried news loop: B minor over a teletype that never stops tapping. The headline again,
  // quietly, with gaps; a tune that sinks a step lower every bar; then long anxious notes that climb
  // and fall back. 20 bars, 36 s.
  {
    const C = 'Bm Bm G F# Bm A G F# Bm D Em F# G A Bm Bm G A Em F#';
    songs.uni_news = {
      bpm: 132,
      lead: `B4:3 B4:1 F#5:4 -:4 D5:2 F#5:2 | B5:6 A5:2 F#5:4 -:4 | B4:3 B4:1 G5:4 -:4 D5:2 G5:2 | C#6:6 A#5:2 F#5:4 -:4 |
             F#5:2 B5:2 D6:4 C#6:2 B5:2 F#5:4 | E5:2 A5:2 C#6:4 B5:2 A5:2 E5:4 | D5:2 G5:2 B5:4 A5:2 G5:2 D5:4 | C#5:2 F#5:2 A#5:4 C#6:4 -:4 |
             B5:2 -:1 B5:1 D6:2 F#6:2 E6:2 D6:2 B5:4 | A5:2 -:1 A5:1 D6:2 F#6:2 E6:2 D6:2 A5:4 | G5:2 -:1 G5:1 B5:2 E6:2 D6:2 B5:2 G5:4 | F#5:2 A#5:2 C#6:2 E6:2 D6:2 C#6:2 A#5:2 -:2 |
             G5:6 B5:2 D6:8 | A5:6 C#6:2 E6:8 | F#6:4 D6:2 B5:2 D6:4 F#5:4 | B5:8 -:4 F#5:2 B5:2 |
             G5:6 B5:2 D6:6 E6:2 | E6:6 C#6:2 A5:8 | G5:2 B5:2 E6:4 D6:2 B5:2 G5:4 | F#5:1 F#5:1 A#5:2 C#6:2 F#6:2 -:2 C#6:1 C#6:1 C#6:2 -:2`,
      harm: comp(C, 'A4', '2 2 - 2 2 - 2 1', 1),
      bass: line(C, 'R:2 -:2 R:2 R:2 -:2 R:2 R:2 5:2'),
      drum: kit(4, 'k---h-h-k---h-hh') + kit(16, 'k-h-s-hhk-k-s-hh', 'k-h-s-hhk-s-s-ss'),
      mix: { lead: { w: 0.5, gate: 0.8, vol: 0.27 }, harm: { w: 0.125, gate: 0.4, vol: 0.12 }, bass: { gate: 0.55, vol: 0.46 }, drum: { vol: 0.36 } },
    };
  }

  // Flying the ship through the debris: fast, driving A major with rock chords borrowed from next
  // door (G, then F and G climbing back to A). The tune punches a note twice and jumps; the middle
  // part holds long high notes like a clear stretch of space. 32 bars, 46 s.
  {
    const A1 = 'A A G D A A G E';
    const A2 = 'A A G D F G A A';
    const B = 'F#m D E A F#m D B E';
    const head = `A5:3 A5:1 C#6:2 E6:2 -:2 E6:2 C#6:2 A5:2 | B5:2 C#6:2 E6:4 -:2 A5:2 C#6:2 E6:2 | G5:3 G5:1 B5:2 D6:2 -:2 D6:2 B5:2 G5:2 | F#5:2 A5:2 D6:6 -:2 A5:2 D6:2`;
    const home = `${head} | C6:4 F6:4 E6:2 C6:2 A5:4 | D6:4 G6:4 F6:2 D6:2 B5:4 | E6:6 C#6:2 A5:2 C#6:2 E6:4 | A5:2 -:2 A5:1 A5:1 A5:2 E6:4 -:4`;
    songs.uni_launch = {
      bpm: 168,
      lead: `${head} | A5:3 A5:1 C#6:2 E6:2 -:2 E6:2 F#6:2 E6:2 | C#6:2 B5:2 A5:4 -:2 A5:2 B5:2 C#6:2 | D6:3 D6:1 B5:2 G5:2 -:2 G5:2 B5:2 D6:2 | E6:4 B5:2 G#5:2 E5:2 G#5:2 B5:2 E6:2 |
             ${home} |
             C#6:6 A5:2 F#5:4 A5:2 C#6:2 | D6:6 A5:2 F#5:4 A5:2 D6:2 | E6:6 B5:2 G#5:4 B5:2 E6:2 | E6:4 C#6:2 A5:2 E5:2 A5:2 C#6:4 |
             F#6:6 C#6:2 A5:4 C#6:2 F#6:2 | F#6:6 D6:2 A5:4 D6:2 F#6:2 | F#6:4 D#6:2 B5:2 D#6:2 F#6:2 B5:4 | E6:2 -:1 E6:1 D6:2 B5:2 G#5:2 B5:2 E6:2 -:2 |
             ${home}`,
      harm: [comp(A1, 'E4', '0 2 1 2', 1), comp(A2, 'E4', '0 2 1 2', 1), comp(B, 'E4', '0 1 2 3 2 1 2 3', 1), comp(A2, 'E4', '0 2 1 2', 1)].join('| '),
      bass: [A1, A2, B, A2].map((c) => line(c, 'R:2 R:2 8:2 R:2 R:2 R:2 5:2 R:2')).join('| '),
      drum: kit(8, 'k-hhs-hhk-k-s-hh', 'k-hhs-hhk-s-s-ss', 'c-hhs-hhk-k-s-hh') + kit(8, 'k-hhs-hhk-k-s-hh', 'k-hhs-hhk-s-ssss')
        + kit(8, 'c-h-s-h-k-k-s-h-', 'k-h-s-h-k-s-s-ss') + kit(8, 'k-hhs-hhk-k-s-hh', 'k-k-s-k-s-s-ssss', 'c-hhs-hhk-k-s-hh'),
      mix: { lead: { w: 0.25, gate: 0.85, vol: 0.27 }, harm: { w: 0.5, gate: 0.6, vol: 0.09 }, bass: { gate: 0.7, vol: 0.46 }, drum: { vol: 0.42 } },
    };
  }

  // Hyperspace: the lead voice does nothing but rush up and down glittering chords, and the tune is
  // underneath it, in slow wide notes like someone staring out of the window. A flat major with a
  // raised note (D) that makes it float; near the end a bright F chord, then home. 24 bars, 42 s.
  {
    const A = 'Ab Bb/Ab Cm Eb Ab Bb/Ab Fm Eb';
    const B = 'Db Eb Fm Cm Db Eb F F';
    const C = 'Ab Bb/Ab Cm Eb Db Eb Ab Ab';
    songs.uni_hyper = {
      bpm: 138,
      echo: 0.4,
      lead: [A, B, C].map((c) => comp(c, 'C5', '0 1 2 3 4 5 4 3 2 3 4 5 4 3 2 1', 1)).join('| '),
      harm: `C5:8 Eb5:8 | D5:8 F5:8 | G5:12 Eb5:4 | Bb4:12 Eb5:4 | C5:8 Eb5:8 | D5:8 Bb5:8 | Ab5:12 F5:4 | G5:16 |
             F5:8 Ab5:8 | G5:8 Bb5:8 | C6:12 Ab5:4 | G5:16 | F5:8 Ab5:8 | G5:8 Bb5:8 | C6:12 A5:4 | F5:8 A5:4 C6:4 |
             Eb5:8 Ab5:8 | F5:8 Bb5:8 | G5:8 C6:8 | Bb5:12 G5:4 | Ab5:8 F5:8 | G5:8 Eb5:8 | Ab5:16 | Eb5:8 Ab4:8`,
      bass: [A, B, C].map((c) => line(c, 'R:2 R:2 R:2 8:2 R:2 R:2 R:2 8:2')).join('| '),
      drum: kit(24, 'k-h-h-h-h-h-h-h-', 'k-h-h-h-h-h-hoh-', 'c-h-h-h-h-h-h-h-'),
      mix: { lead: { w: 0.5, pluck: 1, vol: 0.15 }, harm: { w: 'triangle', gate: 1, vol: 0.34, a: 0.05 }, bass: { gate: 0.55, vol: 0.34 }, drum: { vol: 0.14 } },
    };
  }

  // Octavia appears: very slow C minor, low and enormous. Her eight notes in a hollow low voice, a
  // growling bass a long way down, a drum like a giant heartbeat, and a few cold notes dripping far
  // above. A strange D flat chord keeps it mysterious instead of frightening. 12 bars, 46 s.
  {
    const C = 'Cm Ab,G Cm Db,G Fm Cm Ab G Cm Ab,G Fm,Db G';
    songs.uni_octavia = {
      bpm: 63,
      echo: 0.35,
      lead: `${OCTAVIA} | C4:6 Eb4:2 G4:4 Eb4:4 | F4:6 Db4:2 D4:8 |
             F4:6 Ab4:2 C5:4 Ab4:4 | G4:6 Eb4:2 C4:8 | Ab3:4 C4:4 Eb4:4 Ab4:4 | G4:10 -:2 G3:2 B3:2 |
             ${OCTAVIA} | C4:4 Ab3:4 Db4:4 F4:4 | D4:8 B3:4 G3:4`,
      harm: comp(C, 'C5', '2 - 1 - 0 - 1 -'),
      bass: line(C, 'R:12 5:4', 'C2'),
      drum: kit(12, 'k-------k--k----', 'k-------k--ks---', 'c-------k--k----'),
      mix: { lead: { w: 0.5, gate: 0.98, vol: 0.27, a: 0.04 }, harm: { w: 0.125, pluck: 1, vol: 0.1 }, bass: { w: 'sawtooth', gate: 1, vol: 0.17, a: 0.05 }, drum: { vol: 0.42 } },
    };
  }

  // The planet of the League of Niceness: the cheeriest tune of all, C major, skipping along. Little
  // wrong notes that slide straight into the right ones (a wink), an octave "boing", a surprise A flat
  // chord, and four notes sliding downstairs like a giggle. 24 bars, 40 s.
  {
    const A1 = 'C C F G C Am Dm,G C';
    const A2 = 'C C F G Ab G Dm,G C';
    const B = 'F C F C Dm G C,Am Dm,G';
    const head = `E5:2 G5:2 C6:2 -:2 D#5:1 E5:1 G5:2 C6:2 -:2 | E6:2 -:2 C6:2 -:2 G5:2 A5:2 G5:2 E5:2 | F5:2 A5:2 C6:2 -:2 G#5:1 A5:1 C6:2 F6:2 -:2 | D6:2 -:2 B5:2 -:2 G5:2 A5:1 B5:1 D6:2 -:2`;
    songs.uni_nice = {
      bpm: 144,
      lead: `${head} | E5:2 G5:2 C6:2 -:2 D#5:1 E5:1 G5:2 C6:2 E6:2 | E6:2 C6:2 A5:2 C6:2 E6:4 -:2 C6:2 | D6:2 A5:2 F5:2 A5:2 G5:2 B5:2 D6:2 B5:2 | C6:2 -:2 C5:2 -:2 C6:4 -:4 |
             ${head} | Eb6:2 C6:2 Ab5:2 C6:2 Eb6:4 -:2 C6:2 | D6:2 B5:2 G5:2 B5:2 D6:4 -:2 G5:2 | A5:1 B5:1 C6:1 D6:1 E6:2 F6:2 E6:2 D6:2 B5:2 G5:2 | C6:2 E6:2 C6:2 G5:2 C5:2 -:2 C6:2 -:2 |
             A5:4 C6:2 F6:4 E6:2 D6:2 C6:2 | G5:4 C6:2 E6:4 D6:2 C6:2 G5:2 | A5:4 C6:2 F6:4 G6:2 F6:2 C6:2 | E6:2 Eb6:2 D6:2 Db6:2 C6:4 -:4 |
             F5:2 A5:2 D6:2 F5:2 A5:2 D6:2 F6:4 | G5:2 B5:2 D6:2 G5:2 B5:2 D6:2 G6:4 | E6:2 C6:2 G5:2 C6:2 E6:2 C6:2 A5:2 C6:2 | D6:2 F6:2 A5:2 D6:2 G5:1 A5:1 B5:1 C6:1 D6:2 -:2`,
      harm: [comp(A1, 'G4', '- - 1 2', 1), comp(A2, 'G4', '- - 1 2', 1), comp(B, 'G4', '- 1 2 1 - 1 2 1')].join('| '),
      bass: [A1, A2, B].map((c) => line(c, 'R:2 -:2 v:2 -:2 R:2 -:2 v:2 R:2')).join('| '),
      drum: kit(24, 'k-h-s-h-k-h-s-hh', 'k-h-s-h-k-s-s-ss'),
      mix: { lead: { w: 0.5, gate: 0.62, vol: 0.27 }, harm: { w: 0.25, gate: 0.5, vol: 0.12 }, bass: { gate: 0.6, vol: 0.44 }, drum: { vol: 0.34 } },
    };
  }

  // The prehistoric jungle: four bars of drums with a bird calling somewhere, then a breathy flute in
  // A minor that keeps finding a bright D chord (the old "dorian" sound). Wooden notes knock against
  // each other in the harmony, the bass is a tuned drum, and it ends on a held question. 20 bars, 50 s.
  {
    const C = 'Am Am Am Am Am Am D Am Am G D Em F G Am Am F G E E';
    songs.uni_past = {
      bpm: 96,
      echo: 0.3,
      lead: `-:16 | -:10 E6:1 G6:1 E6:4 | -:16 | -:8 A5:2 C6:2 D6:2 E6:2 |
             A5:6 C6:2 E6:4 D6:2 C6:2 | D6:2 C6:2 A5:4 -:4 G5:2 A5:2 | A5:4 D6:4 F#6:4 E6:2 D6:2 | E6:6 C6:2 A5:4 -:4 |
             A5:6 C6:2 E6:4 G6:2 E6:2 | D6:6 B5:2 G5:4 B5:2 D6:2 | F#6:4 E6:2 D6:2 A5:4 D6:4 | B5:8 -:2 E5:2 G5:2 B5:2 |
             C6:4 A5:2 F5:2 A5:4 C6:4 | D6:4 B5:2 G5:2 B5:4 D6:4 | E6:6 D6:1 C6:1 A5:4 C6:2 E6:2 | E6:1 D6:1 E6:1 D6:1 E6:4 -:8 |
             F6:4 C6:2 A5:2 C6:4 F6:4 | G6:4 D6:2 B5:2 D6:4 G6:4 | G#5:2 B5:2 E6:6 D6:2 B5:2 G#5:2 | E5:2 G#5:2 B5:2 E6:2 -:8`,
      harm: comp(C, 'A3', '0 - 2 - 1 - 2 0 - 2 - 1 - 2 - 1', 1),
      bass: line(C, 'R:3 R:3 8:2 R:3 5:3 R:2'),
      drum: kit(20, 'k-hk-hkhk-hk-hsh', 'k-hk-hkhk-kks-ss'),
      mix: { lead: { w: 'triangle', gate: 0.92, vol: 0.44, a: 0.03 }, harm: { w: 'triangle', pluck: 1, vol: 0.15 }, bass: { pluck: 1, vol: 0.5 }, drum: { vol: 0.36 } },
    };
  }

  // The bright city of the future: B major, a bouncing synth tune that lands just before the beat,
  // sparkling 16th-note chords, a bass jumping octaves and a steady dance beat. One cheeky borrowed
  // chord (A) just before the end. 24 bars, 45 s.
  {
    const A = 'B G#m E F# B G#m E F#';
    const B = 'E F# D#m G#m E F# G#m F#';
    const C = 'B G#m E F# E F# A,F# B';
    const head = `D#6:3 B5:3 F#5:2 -:2 F#5:2 B5:2 D#6:2 | D#6:3 B5:3 G#5:2 -:2 G#5:2 B5:2 D#6:2 | E6:3 B5:3 G#5:2 -:2 G#5:2 B5:2 E6:2 | C#6:4 A#5:2 F#5:2 A#5:2 C#6:2 F#6:4`;
    songs.uni_future = {
      bpm: 128,
      echo: 0.2,
      lead: `${head} | F#6:3 D#6:3 B5:2 -:2 B5:2 D#6:2 F#6:2 | B5:3 G#5:3 D#5:2 -:2 G#5:2 B5:2 D#6:2 | E6:3 B5:3 G#5:2 -:2 E6:2 D#6:2 B5:2 | C#6:6 A#5:2 F#5:4 -:4 |
             G#5:4 B5:4 E6:6 D#6:2 | C#6:4 A#5:4 F#5:6 A#5:2 | F#5:4 A#5:4 D#6:6 C#6:2 | B5:8 G#5:4 D#5:4 |
             G#5:4 B5:4 E6:6 F#6:2 | F#6:4 C#6:4 A#5:6 C#6:2 | D#6:4 B5:4 G#5:4 B5:2 D#6:2 | C#6:2 -:1 C#6:1 F#6:2 C#6:2 A#5:2 C#6:2 F#6:2 -:2 |
             ${head} | E6:3 B5:3 G#5:2 -:2 G#5:2 B5:2 E6:2 | F#6:3 C#6:3 A#5:2 -:2 A#5:2 C#6:2 F#6:2 | E6:3 C#6:3 A5:2 F#6:3 C#6:3 A#5:2 | B5:2 D#6:2 F#6:4 D#6:2 B5:2 -:4`,
      harm: [A, B, C].map((c) => comp(c, 'F#4', '0 1 2 3 2 1 2 3', 1)).join('| '),
      bass: [A, B, C].map((c) => line(c, 'R:2 8:2 R:2 8:2 R:2 8:2 R:2 8:2')).join('| '),
      drum: kit(8, 'k-hhs-hhk-hhs-ho', 'k-hhs-hhk-hhs-ss', 'c-hhs-hhk-hhs-ho') + kit(8, 'k-h-s-h-k-h-s-ho', 'k-h-s-h-k-s-ssss') + kit(8, 'k-hhs-hhk-hhs-ho', 'k-hhs-hhk-s-ssss', 'c-hhs-hhk-hhs-ho'),
      mix: { lead: { w: 0.25, gate: 0.8, vol: 0.27 }, harm: { w: 0.125, gate: 0.5, vol: 0.1 }, bass: { gate: 0.6, vol: 0.42 }, drum: { vol: 0.36 } },
    };
  }

  // Every hero from ten universes gathers and the giant ship is revealed: a march in B flat major
  // that builds. First the tune down low over a single snare drum; then an octave higher with the
  // harmony joining in; then the whole thing lifts a step into C major with crashing drums. 24 bars, 51 s.
  {
    const up = shiftChords(MARCH_CHORDS, 2);
    songs.uni_gather = {
      bpm: 112,
      lead: `${shift(MARCH, -12)} | ${MARCH} | ${shift(MARCH, 2)}`,
      harm: [comp(MARCH_CHORDS, 'Bb4', '- 1 - 1 - 2 - 1'), comp(MARCH_CHORDS, 'F4', '0 1 2 1 0 1 2 1'), comp(up, 'G4', '0 1 2 3 2 1 2 3', 1)].join('| '),
      bass: [line(MARCH_CHORDS, 'R:4 5:4 R:4 5:4'), line(MARCH_CHORDS, 'R:4 5:4 R:4 5:2 3:2'), line(up, 'R:4 5:2 5:2 R:4 5:2 3:2')].join('| '),
      drum: kit(8, 'k-----s-k---s-ss', 'k-----s-k-s-ssss') + kit(8, 'k-h-s-ssk-h-s-ss', 'k-h-s-ssk-s-ssss', 'c-h-s-ssk-h-s-ss')
        + kit(8, 'k-hhs-sskkhhs-ss', 'k-k-s-s-ssssssss', 'c-hhs-sskkhhs-ss'),
      mix: { lead: { w: 0.5, gate: 0.85, vol: 0.27 }, harm: { w: 0.25, gate: 0.5, vol: 0.11 }, bass: { gate: 0.8, vol: 0.44 }, drum: { vol: 0.4 } },
    };
  }

  // Piloting the giant robot: slow, heavy, proud G minor. A tune of big plain steps, like something
  // enormous that knows exactly where it is going; the bass stamps on every beat with a buzzing
  // engine sound; and a bright C chord shines through like sun on metal. 16 bars, 42 s.
  {
    const C = 'Gm Gm Eb F Gm Gm C D Bb F C Gm Eb F D D';
    songs.uni_titan = {
      bpm: 92,
      lead: `G4:4 G4:2 Bb4:2 D5:6 C5:2 | Bb4:4 A4:2 G4:2 D4:4 -:2 D4:2 | Eb4:4 Eb4:2 G4:2 Bb4:6 G4:2 | A4:4 C5:4 F5:6 -:2 |
             G5:4 G5:2 F5:2 D5:6 Bb4:2 | D5:4 C5:2 Bb4:2 G4:4 -:2 G4:2 | C5:4 E5:2 G5:2 E5:4 C5:4 | D5:6 F#5:2 A5:4 -:2 D5:2 |
             Bb5:6 G5:2 F5:4 D5:4 | A5:6 G5:2 F5:4 C5:4 | G5:6 E5:2 C5:4 E5:4 | D5:8 Bb4:4 G4:4 |
             Eb5:4 Eb5:2 G5:2 Bb5:6 G5:2 | F5:4 F5:2 A5:2 C6:6 A5:2 | D6:8 A5:4 F#5:4 | D5:2 -:2 D5:2 -:2 D5:1 D5:1 D5:2 F#5:2 A5:2`,
      harm: comp(C, 'G3', '0 0 2 0 0 0 2 0'),
      bass: line(C, 'R:4 R:4 v:4 R:2 R:2'),
      drum: kit(16, 'k---s---k---s-k-', 'k---s---k-k-ssss', 'c---s---k---s-k-'),
      mix: { lead: { w: 0.5, gate: 0.9, vol: 0.28, a: 0.01 }, harm: { w: 0.25, gate: 0.5, vol: 0.11 }, bass: { w: 'sawtooth', gate: 0.8, vol: 0.19 }, drum: { vol: 0.5 } },
    };
  }

  // The big battle with Octavia: her eight notes again, four times as fast, in a furious C minor with
  // a hammering bass. The middle part is the heroes pushing back: long high notes climbing through
  // A flat, B flat and E flat. 32 bars, 45 s.
  {
    const A1 = 'Cm Cm Ab G Cm Cm Ab,Bb G';
    const A2 = 'Cm Cm Ab G Cm Cm Fm,G Cm';
    const B = 'Ab Bb Eb Cm Ab Bb G G';
    const head = `C5:3 Eb5:1 D5:2 G4:2 C5:3 Eb5:1 G5:4 | Ab5:2 G5:2 Eb5:2 D5:2 C5:4 -:2 G4:2 | Ab5:3 C6:1 Bb5:2 Eb5:2 Ab5:3 C6:1 Eb6:4 | D6:2 B5:2 G5:2 D5:2 G5:2 B5:2 D6:2 -:2 |
                  C6:3 Eb6:1 D6:2 G5:2 C6:3 Eb6:1 G6:4 | F6:2 Eb6:2 D6:2 C6:2 G5:4 -:2 G5:2`;
    const home = `${head} | Ab5:2 C6:2 F6:2 C6:2 B5:2 D6:2 G6:2 D6:2 | C6:6 -:2 G5:1 G5:1 G5:2 C6:2 -:2`;
    songs.uni_battle = {
      bpm: 172,
      lead: `${head} | Ab5:2 C6:2 Eb6:2 C6:2 Bb5:2 D6:2 F6:2 D6:2 | G6:4 D6:2 B5:2 G5:2 B5:1 D6:1 G6:2 -:2 |
             ${home} |
             Eb6:6 C6:2 Ab5:4 C6:4 | F6:6 D6:2 Bb5:4 D6:4 | G6:6 Eb6:2 Bb5:4 Eb6:4 | Eb6:4 D6:2 C6:2 G5:4 C6:2 Eb6:2 |
             Eb6:6 C6:2 Ab5:4 C6:2 Eb6:2 | F6:6 D6:2 Bb5:4 D6:2 F6:2 | G6:8 D6:4 B5:4 | G5:2 B5:2 D6:2 G5:2 B5:2 D6:2 F6:2 D6:2 |
             ${home}`,
      harm: [comp(A1, 'C4', '0 2 1 2', 1), comp(A2, 'C4', '0 2 1 2', 1), comp(B, 'Eb4', '0 1 2 3 2 1 2 3', 1), comp(A2, 'C4', '0 2 1 2', 1)].join('| '),
      bass: [A1, A2, B, A2].map((c) => line(c, 'R:2 R:2 8:1 R:1 R:2 R:2 R:2 8:1 R:1 5:2')).join('| '),
      drum: kit(8, 'k-k-s-hhk-k-s-h-', 'k-k-s-hhk-s-s-ss', 'c-k-s-hhk-k-s-h-') + kit(8, 'k-k-s-hhk-k-s-h-', 'k-k-s-k-s-s-ssss')
        + kit(8, 'c-hhs-hhk-hhs-hh', 'k-hhs-hhk-s-ssss') + kit(8, 'k-k-s-hhk-k-s-h-', 'k-k-s-k-ssssssss', 'c-k-s-hhk-k-s-h-'),
      mix: { lead: { w: 0.25, gate: 0.85, vol: 0.28 }, harm: { w: 0.5, gate: 0.65, vol: 0.1 }, bass: { gate: 0.75, vol: 0.5 }, drum: { vol: 0.52 } },
    };
  }

  // The Universe of Evil: C sharp minor on tiptoe. A low reedy voice (a pretend bassoon) creeps up
  // two notes, snickers on a wrong note, and looks over its shoulder; the bass keeps slipping a half
  // step sideways; near the end the whole tune falls down the stairs. Dark, but it knows it is funny. 16 bars, 37 s.
  {
    const C = 'C#m C#m A G# C#m C#m D G# F#m C#m F#m G# A D G# G#';
    songs.uni_evil = {
      bpm: 104,
      lead: shift(`C#5:2 -:2 E5:2 -:2 G#5:1 G5:1 G#5:2 E5:2 C#5:2 | D#5:2 -:2 E5:2 -:2 C#5:4 -:2 G#4:2 | C#5:2 -:2 E5:2 -:2 A5:1 G#5:1 A5:2 E5:2 C#5:2 | C5:2 -:2 D#5:2 -:2 G#5:4 -:2 G#4:2 |
             C#5:2 -:2 E5:2 -:2 G#5:1 G5:1 G#5:2 C#6:2 G#5:2 | E5:2 D#5:2 C#5:2 C5:2 C#5:4 -:4 | D5:2 -:2 F#5:2 -:2 A5:1 G#5:1 A5:2 F#5:2 D5:2 | D#5:2 C5:2 G#4:2 C5:2 D#5:4 -:4 |
             F#5:6 E5:1 F#5:1 A5:4 F#5:4 | E5:6 D#5:1 E5:1 G#5:4 E5:4 | F#5:6 E5:1 F#5:1 A5:2 C#6:2 A5:4 | G#5:4 -:2 C5:1 D#5:1 G#5:4 -:4 |
             A5:2 -:1 A5:1 E5:2 C#5:2 -:2 E5:2 A5:2 -:2 | A5:2 -:1 A5:1 F#5:2 D5:2 -:2 F#5:2 A5:2 -:2 | G#5:2 G5:2 F#5:2 F5:2 E5:2 D#5:2 D5:2 C5:2 | G#4:2 -:2 G#4:2 -:2 C5:1 D#5:1 G#5:2 -:4`, -12),
      harm: comp(C, 'G#4', '- - 2 - - - 2 1'),
      bass: line(C, 'R:2 -:2 5:2 -:2 R:2 -:1 b:1 R:2 5:2', 'C#2'),
      drum: kit(16, 'k--h--h-s--h--h-', 'k--h--h-s--hs-ss'),
      mix: { lead: { w: 0.25, gate: 0.72, vol: 0.3 }, harm: { w: 0.125, pluck: 1, vol: 0.12 }, bass: { gate: 0.6, vol: 0.46 }, drum: { vol: 0.26 } },
    };
  }

  // The Giant Universe, a garden where everything is enormous: tiny plucked notes in A major
  // scampering about, over a bass that takes one huge slow step at a time. Phrases end going up, like
  // questions, and a bright B chord (with a note that does not belong) keeps it curious. 16 bars, 36 s.
  {
    const C = 'A D A E F#m D Bm,E A D A D A F#m B E E';
    songs.uni_giant = {
      bpm: 108,
      lead: `A5:2 C#6:2 E6:2 C#6:2 A5:1 B5:1 C#6:2 E6:4 | F#6:2 D6:2 A5:2 D6:2 F#6:1 E6:1 D6:2 A5:4 | E6:2 C#6:2 A5:2 E5:2 A5:1 B5:1 C#6:2 E6:2 -:2 | B5:2 G#5:2 E5:2 G#5:2 B5:2 D6:2 E6:2 -:2 |
             F#5:2 A5:2 C#6:2 A5:2 F#5:1 G#5:1 A5:2 C#6:4 | D6:2 A5:2 F#5:2 A5:2 D6:1 E6:1 F#6:2 D6:4 | B5:2 D6:2 F#6:2 D6:2 E6:2 D6:2 B5:2 G#5:2 | A5:4 -:2 E5:2 A5:2 -:2 E6:2 -:2 |
             D6:3 F#6:3 A5:2 D6:3 F#6:3 A5:2 | C#6:3 E6:3 A5:2 C#6:3 E6:3 A5:2 | D6:3 F#6:3 D6:2 A5:3 D6:3 F#6:2 | E6:4 C#6:2 A5:2 E5:4 -:4 |
             F#5:2 A5:2 C#6:2 F#6:2 E6:2 C#6:2 A5:2 F#5:2 | F#5:2 B5:2 D#6:2 F#6:2 D#6:2 B5:2 F#5:2 B5:2 | E5:2 G#5:2 B5:2 E6:2 D6:2 B5:2 G#5:2 E5:2 | E5:1 F#5:1 G#5:1 A5:1 B5:2 -:2 E6:2 -:6`,
      harm: comp(C, 'E4', '- 1 2 - - 1 2 -'),
      bass: line(C, 'R:8 5:6 3:2'),
      drum: kit(16, 'k--h-h--s--h-hh-', 'k--h-h--s--hs-s-'),
      mix: { lead: { w: 0.25, pluck: 1, vol: 0.32 }, harm: { w: 'triangle', pluck: 1, vol: 0.17 }, bass: { gate: 0.9, vol: 0.46 }, drum: { vol: 0.24 } },
    };
  }

  // The Ocean Universe: F major rocking like a boat, six gentle beats to the bar (bars of 12 steps).
  // A singing tune that rises and falls like a swell, steel-drum chords rolling up and back under it,
  // warm bass notes a long way down, and a shaker. 24 bars, 47 s.
  {
    const top = 'Am F Bb C Am F Bb C | Bb C Bb Am Bb C Bb C | Am F Bb C Bb C F F'.replace(/\|/g, '');
    const low = 'F D Bb C F D G C | Bb A G F Bb A G C | F D Bb C Bb C F F'.replace(/\|/g, '');
    const head = `A5:6 C6:4 A5:2 | F5:6 A5:4 F5:2 | D6:6 Bb5:4 A5:2 | G5:6 E5:4 C5:2`;
    songs.uni_ocean = {
      bpm: 92,
      echo: 0.25,
      lead: `${head} | A5:6 C6:4 E6:2 | F6:6 D6:4 A5:2 | Bb5:4 D6:2 F6:4 D6:2 | E6:6 C6:4 G5:2 |
             D6:4 F6:2 D6:4 Bb5:2 | C6:4 E6:2 C6:4 A5:2 | Bb5:4 D6:2 Bb5:4 G5:2 | A5:10 -:2 |
             D6:2 F6:2 D6:2 Bb5:4 D6:2 | C6:2 E6:2 C6:2 A5:4 C6:2 | Bb5:2 D6:2 Bb5:2 G5:4 Bb5:2 | C6:6 Bb5:2 G5:2 E5:2 |
             ${head} | D6:6 F6:4 D6:2 | E6:6 G6:4 E6:2 | F6:8 C6:2 A5:2 | C6:4 A5:2 F5:6`,
      harm: comp(top, 'A4', '0 1 2 3 2 1', 2, 12),
      bass: line(low, 'R:6 5:4 R:2', 'D2', 12),
      drum: kit(24, 'k-h-h-s-h-h-', 'k-h-h-s-hhh-'),
      mix: { lead: { w: 'triangle', gate: 1, vol: 0.44, a: 0.04 }, harm: { w: 0.5, pluck: 1, vol: 0.1 }, bass: { gate: 1, vol: 0.36 }, drum: { vol: 0.14 } },
    };
  }

  // The Donut Universe: a quick, sugary waltz in D major (three beats, bars of 12 steps). Oom on the
  // bass, pa-pa in the harmony, a tune that swings up to a high note and curtseys, and a middle part
  // that just bounces on the chords like sprinkles. 32 bars, 33 s.
  {
    const A1 = 'D D G D Em A7 D A7';
    const A2 = 'D D G D Em A7 D D';
    const B = 'G D A7 D G D E7 A7';
    const head = `F#5:4 A5:4 D6:4 | F#6:6 E6:2 D6:4 | B5:4 D6:4 G6:4 | F#6:8 -:4 | E6:4 G6:2 E6:2 B5:4 | C#6:4 E6:2 C#6:2 A5:4`;
    const home = `${head} | D6:2 F#6:2 D6:2 A5:2 F#5:4 | D5:4 -:2 A5:2 D6:4`;
    songs.uni_donut = {
      bpm: 176,
      lead: `${head} | D6:2 C#6:2 D6:2 F#6:2 A5:4 | E5:2 G5:2 A5:2 C#6:2 E6:4 |
             ${home} |
             B5:2 D6:2 G6:2 D6:2 B5:2 D6:2 | A5:2 D6:2 F#6:2 D6:2 A5:2 D6:2 | G5:2 C#6:2 E6:2 C#6:2 G5:2 C#6:2 | D6:4 F#6:4 A5:4 |
             B5:2 D6:2 G6:2 D6:2 B5:2 G5:2 | A5:2 D6:2 F#6:2 D6:2 A5:2 F#5:2 | G#5:2 B5:2 E6:2 D6:2 B5:2 G#5:2 | A5:4 C#6:2 E6:2 G6:2 E6:2 |
             ${home}`,
      harm: [A1, A2, B, A2].map((c) => comp(c, 'F#4', '- - 1 2 0 2', 2, 12)).join('| '),
      bass: [A1, A2, B, A2].map((c) => line(c, 'R:4 -:6 5:2', 'D2', 12)).join('| '),
      drum: kit(32, 'k---h---h-h-', 'k---h---s-ss'),
      mix: { lead: { w: 0.5, gate: 0.82, vol: 0.26 }, harm: { w: 0.25, gate: 0.5, vol: 0.13 }, bass: { gate: 0.75, vol: 0.44 }, drum: { vol: 0.28 } },
    };
  }

  // The Clockwork Universe: a D minor music box over a tick-tock that never changes its two notes.
  // Time is out of joint: every fourth bar is one beat too short, so the tune keeps starting again
  // just before you expect it. 16 bars (three of 16 steps, then one of 12, four times), 33 s.
  {
    const C = 'Dm Bb Gm A:12 Dm Bb C A:12 F C Gm A:12 Dm Bb Gm,A Dm:12';
    const tick = 'k---h---h---h---'.repeat(3);
    songs.uni_clock = {
      bpm: 108,
      echo: 0.3,
      lead: `D6:2 F6:2 A5:2 D6:2 F6:2 E6:2 D6:2 A5:2 | D6:2 F6:2 Bb5:2 D6:2 F6:2 G6:2 F6:2 Bb5:2 | D6:2 G6:2 Bb5:2 D6:2 G6:2 F6:2 D6:2 Bb5:2 | C#6:2 E6:2 A5:2 C#6:2 E6:4 |
             D6:2 F6:2 A5:2 D6:2 F6:2 E6:2 D6:2 A5:2 | D6:2 F6:2 Bb5:2 D6:2 F6:2 G6:2 F6:2 Bb5:2 | E6:2 G6:2 C6:2 E6:2 G6:2 E6:2 D6:2 C6:2 | E6:2 C#6:2 A5:2 C#6:2 A5:4 |
             A5:4 C6:4 F6:4 C6:4 | G5:4 C6:4 E6:4 C6:4 | Bb5:4 D6:4 G6:4 D6:4 | A5:2 C#6:2 E6:2 C#6:2 A5:2 E5:2 |
             D6:2 F6:2 A5:2 D6:2 F6:2 E6:2 D6:2 A5:2 | D6:2 F6:2 Bb5:2 D6:2 F6:2 G6:2 F6:2 Bb5:2 | G6:2 D6:2 Bb5:2 D6:2 E6:2 C#6:2 A5:2 C#6:2 | D6:6 -:2 A5:2 -:2`,
      harm: comp(C, 'D4', '0 3'),
      bass: line(C, 'R:4 -:4 5:4 -:4'),
      drum: (tick + 'k---h---h-h-').repeat(3) + tick + 'k---h---s---',
      mix: { lead: { w: 'triangle', pluck: 1, vol: 0.46 }, harm: { w: 0.125, gate: 0.25, vol: 0.09 }, bass: { gate: 0.5, vol: 0.36 }, drum: { vol: 0.22 } },
    };
  }

  // The Mirror Universe: the home tune seen in a mirror. First it is played upside down (every hop up
  // is now a drop down), which turns happy G major into its shadow, E minor. Then the home tune's
  // second half is played upside down AND back to front. Thin voice, long echo, and a bass that keeps
  // slipping onto the note just above the right one. 16 bars, 40 s.
  {
    const A = invertChords(HOME_A_CHORDS, 'A');
    const B = backwardsChords(invertChords(HOME_B_CHORDS, 'A'));
    songs.uni_mirror = {
      bpm: 96,
      echo: 0.35,
      lead: `${invert(HOME_A, 'A5')} | ${backwards(invert(HOME_B, 'A5'))}`,
      harm: [comp(A, 'E4', '2 - 1 - 2 - 1 0'), comp(B, 'E4', '- 2 - 1 0 - 1 -')].join('| '),
      bass: [A, B].map((c) => line(c, 'R:6 5:2 R:3 u:1 R:4')).join('| '),
      drum: kit(16, 'k-----h-s--h--h-', 'k-----h-s--h-hhh'),
      mix: { lead: { w: 0.125, gate: 0.72, vol: 0.33 }, harm: { w: 'triangle', pluck: 1, vol: 0.15 }, bass: { gate: 0.85, vol: 0.4 }, drum: { vol: 0.2 } },
    };
  }

  // A universe boss: short and faster than the big battle. F sharp minor, a jabbing tune that pokes
  // the same note twice, a galloping bass, and a sour G chord in the second half. 16 bars, 21 s.
  {
    const C = 'F#m F#m D C# F#m A D,E C# Bm F#m G C# Bm F#m D,E F#m,C#';
    const jab = `F#5:2 -:1 F#5:1 A5:2 C#6:2 B5:2 A5:2 G#5:2 A5:2`;
    songs.uni_boss = {
      bpm: 180,
      lead: `${jab} | F#5:2 -:1 F#5:1 A5:2 C#6:2 F#6:4 -:2 C#6:2 | D6:2 -:1 D6:1 F#6:2 D6:2 A5:2 D6:2 F#6:2 A5:2 | G#5:2 C#6:2 F6:4 C#6:2 G#5:2 F5:4 |
             ${jab} | A5:2 -:1 A5:1 C#6:2 E6:2 F#6:2 E6:2 C#6:2 A5:2 | D6:2 F#6:2 A5:2 D6:2 E6:2 B5:2 G#5:2 E6:2 | F6:4 C#6:2 G#5:2 C#6:1 C#6:1 C#6:2 -:4 |
             B5:4 D6:2 F#6:2 E6:2 D6:2 B5:4 | A5:4 C#6:2 F#6:2 E6:2 C#6:2 A5:4 | G5:4 B5:2 D6:2 G6:2 D6:2 B5:4 | C#6:2 F6:2 G#5:2 C#6:2 F6:2 C#6:2 G#5:4 |
             B5:2 D6:2 F#6:4 E6:2 D6:2 B5:4 | A5:2 C#6:2 F#6:4 E6:2 C#6:2 A5:4 | F#6:2 D6:2 A5:2 D6:2 E6:2 B5:2 G#5:2 B5:2 | F#6:4 C#6:2 A5:2 G#5:1 G#5:1 C#6:2 F6:2 -:2`,
      harm: comp(C, 'C#4', '0 1 2 1', 1),
      bass: line(C, 'R:2 R:1 R:1 8:2 R:2 R:2 R:1 R:1 8:2 5:2'),
      drum: kit(16, 'k-h-s-hkk-h-s-hh', 'k-k-s-k-k-s-ssss', 'c-h-s-hkk-h-s-hh'),
      mix: { lead: { w: 0.25, gate: 0.8, vol: 0.27 }, harm: { w: 0.5, gate: 0.6, vol: 0.1 }, bass: { gate: 0.75, vol: 0.48 }, drum: { vol: 0.48 } },
    };
  }

  // Home at last, happily ever after: the title theme again, slower and warmer, in a soft round voice
  // over rocking chords. A tender middle part, like everybody hugging; then the theme once more with
  // the big climb, and a long last note. 24 bars, 55 s.
  {
    const M = 'Cm Ab Eb/G Bb Cm Ab Fm Bb7';
    songs.uni_ending = {
      bpm: 104,
      echo: 0.25,
      lead: `${THEME} | ${ANSWER} |
             Eb6:4 D6:2 C6:2 G5:8 | C6:4 Bb5:2 Ab5:2 Eb5:8 | G5:2 Bb5:2 Eb6:6 D6:2 Bb5:4 | F5:4 Bb5:4 D6:6 -:2 |
             Eb6:4 D6:2 C6:2 G5:4 C6:4 | C6:4 Bb5:2 Ab5:2 Eb5:4 Ab5:4 | Ab5:2 C6:2 F6:6 Eb6:2 C6:4 | Bb5:4 D6:4 F6:6 -:2 |
             ${THEME} | ${CLIMB} | Eb6:12 -:4`,
      harm: [comp(THEME_CHORDS, 'Bb3', '0 1 2 1 3 1 2 1'), comp(M, 'Bb3', '0 2 1 2 3 2 1 2'), comp(CLIMB_CHORDS, 'Bb3', '0 1 2 3 4 3 2 1')].join('| '),
      bass: [line(THEME_CHORDS, 'R:8 5:4 R:4'), line(M, 'R:12 5:4'), line(CLIMB_CHORDS, 'R:4 5:4 R:4 5:2 8:2')].join('| '),
      drum: kit(8, 'k---h---s---h-h-', 'k---h---s---h-hh', 'c---h---s---h-h-') + kit(8, 'k-----h-s-----h-', 'k-----h-s---s-ss')
        + kit(7, 'k-h-s-h-k-khs-h-', 'k-h-s-h-k-s-s-ss', 'c-h-s-h-k-khs-h-') + 'c-------k-------',
      mix: { lead: { w: 'triangle', gate: 0.98, vol: 0.46, a: 0.02 }, harm: { w: 0.5, pluck: 1, vol: 0.11 }, bass: { gate: 0.95, vol: 0.38 }, drum: { vol: 0.28 } },
    };
  }

  return songs;
}

// ---------------------------------------------------------------- sound effects: (startTime, output) => void
const EFFECTS = {
  u_jump: (t, o) => { // a springy hop: a quick chirp up with a round echo of itself, ~0.16 s
    tone(o, 0.5, 280, t, 0.1, 0.22, { to: 640 });
    tone(o, 'sine', 560, t + 0.03, 0.13, 0.2, { to: 1180 });
  },
  u_land: (t, o) => { // feet touch down: one soft low pat, ~0.12 s
    tone(o, 'sine', 190, t, 0.12, 0.4, { to: 70, pluck: 1 });
    noise(o, t, 0.05, 0.16, 'lowpass', 700);
  },
  u_step_robot: (t, o) => { // one giant metal foot: a deep thud, a clank of plates and a rattle after it, ~0.4 s
    tone(o, 'sine', 95, t, 0.38, 0.75, { to: 34, pluck: 1 });
    noise(o, t, 0.24, 0.45, 'lowpass', 520, { to: 110 });
    tone(o, 0.125, 311, t, 0.14, 0.12, { pluck: 1 });
    tone(o, 0.125, 440, t, 0.1, 0.08, { pluck: 1 });
    noise(o, t, 0.05, 0.25, 'bandpass', 2600, { q: 5 });
    noise(o, t + 0.13, 0.04, 0.1, 'bandpass', 3400, { q: 6 });
  },
  u_gem: (t, o) => { // a gem: three glassy notes skipping up, the last one ringing, ~0.35 s
    seq(o, t, 'triangle', [1319, 1760], 0.055, 0.1, 0.3, { pluck: 1 });
    tone(o, 'triangle', 2637, t + 0.11, 0.24, 0.32, { pluck: 1 });
    tone(o, 'sine', 5274, t + 0.11, 0.12, 0.06, { pluck: 1 });
  },
  u_heart: (t, o) => { // a heart: four warm round notes climbing a soft chord, ~0.55 s
    seq(o, t, 'sine', [587, 740, 880, 1175], 0.085, 0.28, 0.34, { pluck: 1 });
    seq(o, t + 0.02, 'triangle', [1175, 1480, 1760, 2349], 0.085, 0.2, 0.07, { pluck: 1 });
  },
  u_hurt: (t, o) => { // ouch: a voice dropping fast with a little grit, ~0.28 s
    tone(o, 0.5, 520, t, 0.26, 0.22, { to: 150 });
    tone(o, 'sawtooth', 260, t, 0.28, 0.16, { to: 70 });
    noise(o, t, 0.05, 0.2, 'bandpass', 1400, { q: 1 });
  },
  u_swap: (t, o) => { // change hero: a quick swish and two bright notes, ~0.3 s
    noise(o, t, 0.14, 0.14, 'bandpass', 900, { to: 3600, q: 2, a: 0.03 });
    tone(o, 'sine', 420, t, 0.12, 0.2, { to: 1500 });
    tone(o, 0.25, 1175, t + 0.11, 0.06, 0.16);
    tone(o, 0.25, 1568, t + 0.17, 0.14, 0.18, { pluck: 1 });
  },
  u_select: (t, o) => { // menu choice: two neat little clicks going up, ~0.12 s
    tone(o, 0.5, 740, t, 0.04, 0.18);
    tone(o, 0.5, 1109, t + 0.045, 0.075, 0.18, { pluck: 1 });
  },
  u_text: (t, o) => { // one soft blip for a line of talking, ~0.04 s
    tone(o, 'sine', 740, t, 0.04, 0.13, { pluck: 1 });
    tone(o, 'triangle', 1480, t, 0.02, 0.04, { pluck: 1 });
  },
  u_power_fire: (t, o) => { // fire: a roaring whoosh that drops, with sparks, ~0.32 s
    noise(o, t, 0.3, 0.5, 'bandpass', 2000, { to: 420, q: 1.1, a: 0.015 });
    tone(o, 'sawtooth', 430, t, 0.24, 0.17, { to: 95 });
    for (let i = 0; i < 5; i++) noise(o, t + rnd(0.03, 0.26), rnd(0.015, 0.03), rnd(0.12, 0.3), 'highpass', rnd(3000, 6000));
  },
  u_power_water: (t, o) => { // water: two quick bubbling squirts and a splash of spray, ~0.3 s
    tone(o, 'sine', 480, t, 0.08, 0.36, { to: 1250 });
    tone(o, 'sine', 700, t + 0.075, 0.1, 0.3, { to: 1750 });
    tone(o, 'sine', 360, t + 0.15, 0.06, 0.2, { to: 900 });
    noise(o, t + 0.04, 0.26, 0.16, 'highpass', 2600, { to: 6500, a: 0.04 });
  },
  u_power_bolt: (t, o) => { // lightning: a crackle of jagged notes and a hard snap down, ~0.24 s
    noise(o, t, 0.04, 0.4, 'highpass', 6500);
    seq(o, t, 0.125, [2900, 1500, 3400, 1200, 2600, 1700], 0.02, 0.028, 0.22, { to: 600 });
    tone(o, 'sawtooth', 2800, t + 0.12, 0.12, 0.22, { to: 170 });
    noise(o, t + 0.12, 0.1, 0.14, 'bandpass', 3000, { q: 2 });
  },
  u_power_plant: (t, o) => { // plants: a vine springing out in three stretchy boings, then leaves rustling, ~0.36 s
    tone(o, 'sine', 300, t, 0.08, 0.3, { to: 520 });
    tone(o, 'sine', 400, t + 0.08, 0.08, 0.3, { to: 700 });
    tone(o, 'sine', 540, t + 0.16, 0.12, 0.3, { to: 980 });
    tone(o, 'triangle', 1245, t + 0.25, 0.1, 0.14, { pluck: 1 });
    for (let i = 0; i < 4; i++) noise(o, t + 0.1 + i * 0.06, 0.03, 0.09, 'bandpass', rnd(2500, 4200), { q: 2 });
  },
  u_power_wind: (t, o) => { // wind: a gust that swells up and blows past, ~0.48 s
    noise(o, t, 0.48, 0.42, 'bandpass', 420, { to: 2400, q: 1.6, a: 0.18 });
    noise(o, t + 0.1, 0.36, 0.14, 'highpass', 3400, { a: 0.14 });
    tone(o, 'sine', 300, t, 0.44, 0.06, { to: 900, a: 0.15 });
  },
  u_power_ice: (t, o) => { // ice: a frosty hiss, three glass chimes and a tiny crack, ~0.42 s
    noise(o, t, 0.2, 0.13, 'highpass', 8200, { a: 0.02 });
    seq(o, t, 'triangle', [3136, 3951, 4699], 0.045, 0.2, 0.28, { pluck: 1 });
    tone(o, 'sine', 2349, t + 0.14, 0.28, 0.16, { pluck: 1 });
    noise(o, t + 0.16, 0.02, 0.25, 'bandpass', 5200, { q: 3 });
  },
  u_power_light: (t, o) => { // light: a bright beam opening up through a chord of high bells, ~0.4 s
    noise(o, t, 0.26, 0.13, 'highpass', 7200, { a: 0.02 });
    tone(o, 0.125, 1047, t, 0.14, 0.12, { to: 2093 });
    seq(o, t + 0.02, 'sine', [1568, 2093, 2637, 3136, 4186], 0.035, 0.2, 0.2, { pluck: 1 });
    tone(o, 'triangle', 3136, t + 0.18, 0.22, 0.12, { pluck: 1 });
  },
  u_power_earth: (t, o) => { // earth: a boulder thumping down and two smaller rocks after it, ~0.42 s
    tone(o, 'sine', 150, t, 0.3, 0.72, { to: 38, pluck: 1 });
    noise(o, t, 0.24, 0.5, 'lowpass', 650, { to: 140 });
    noise(o, t, 0.03, 0.28, 'bandpass', 1100);
    noise(o, t + 0.16, 0.05, 0.22, 'bandpass', 800, { q: 1.5 });
    tone(o, 'sine', 120, t + 0.16, 0.08, 0.3, { to: 60, pluck: 1 });
    noise(o, t + 0.27, 0.05, 0.14, 'bandpass', 950, { q: 1.5 });
    tone(o, 'sine', 100, t + 0.27, 0.07, 0.2, { to: 55, pluck: 1 });
  },
  u_power_magic: (t, o) => { // any other hero's power: a quick ladder of sparkles with a rising hum, ~0.38 s
    seq(o, t, 'triangle', [1047, 1175, 1319, 1480, 1661, 1865], 0.035, 0.14, 0.24, { pluck: 1 });
    tone(o, 'sine', 700, t, 0.24, 0.12, { to: 2100, a: 0.03 });
    tone(o, 'sine', 2093, t + 0.21, 0.17, 0.2, { pluck: 1 });
  },
  u_morph: (t, o) => { // changing shape: a wobble that climbs, then a pop into the new shape, ~0.6 s
    for (let i = 0; i < 6; i++) {
      const f = 300 + i * 90;
      tone(o, 0.5, f, t + i * 0.07, 0.07, 0.14, { to: i % 2 ? f * 0.7 : f * 1.5 });
    }
    tone(o, 'sine', 240, t, 0.42, 0.2, { to: 1400, a: 0.05 });
    tone(o, 'triangle', 1865, t + 0.42, 0.18, 0.24, { pluck: 1 });
    noise(o, t + 0.42, 0.03, 0.14, 'highpass', 4000);
  },
  u_enemy_pop: (t, o) => { // a baddie is beaten: a fat pop and three cheerful notes tumbling away, ~0.32 s
    tone(o, 'sine', 300, t, 0.055, 0.45, { to: 1300 });
    noise(o, t + 0.045, 0.03, 0.26, 'highpass', 2800);
    seq(o, t + 0.08, 0.25, [1568, 1319, 1047], 0.06, 0.07, 0.16);
    tone(o, 'triangle', 2093, t + 0.26, 0.06, 0.12, { pluck: 1 });
  },
  u_enemy_hit: (t, o) => { // a baddie is hit but not beaten: a short dry thwack, ~0.09 s
    tone(o, 0.5, 440, t, 0.08, 0.26, { to: 170 });
    noise(o, t, 0.05, 0.3, 'bandpass', 1500, { q: 1 });
  },
  u_boss_hit: (t, o) => { // a boss is hit: a heavy crunch with a ring of metal in it, ~0.26 s
    noise(o, t, 0.22, 0.5, 'lowpass', 2100, { to: 280 });
    tone(o, 0.5, 190, t, 0.24, 0.28, { to: 50 });
    tone(o, 'sawtooth', 290, t, 0.12, 0.18, { to: 95 });
    tone(o, 'triangle', 622, t, 0.22, 0.12, { pluck: 1 });
    tone(o, 'triangle', 932, t, 0.14, 0.07, { pluck: 1 });
  },
  u_boss_down: (t, o) => { // a boss is beaten: a long groan sinking through five bangs, one big boom, then glitter, ~1.75 s
    tone(o, 'sawtooth', 320, t, 1.1, 0.22, { to: 45 });
    tone(o, 0.5, 160, t, 1.1, 0.13, { to: 30 });
    for (let i = 0; i < 5; i++) {
      const x = t + i * 0.2 + rnd(0, 0.05);
      noise(o, x, 0.18, 0.38, 'lowpass', rnd(900, 2600), { to: 200 });
      tone(o, 'sine', rnd(120, 200), x, 0.15, 0.38, { to: 50, pluck: 1 });
    }
    noise(o, t + 1.1, 0.6, 0.6, 'lowpass', 3500, { to: 100 });
    tone(o, 'sine', 130, t + 1.1, 0.55, 0.7, { to: 26, pluck: 1 });
    seq(o, t + 1.2, 'triangle', [1047, 1319, 1568, 2093], 0.08, 0.28, 0.18, { pluck: 1 });
  },
  u_jet: (t, o) => { // riding a jet of power: a steady rush of air with a hum in it; call it again every 0.4 s or so, ~0.5 s
    noise(o, t, 0.5, 0.26, 'bandpass', 700, { to: 1700, q: 1, a: 0.1 });
    noise(o, t, 0.45, 0.08, 'highpass', 4200, { a: 0.12 });
    tone(o, 'sine', 210, t, 0.48, 0.13, { to: 300, a: 0.12 });
    tone(o, 'triangle', 105, t, 0.48, 0.1, { to: 150, a: 0.12 });
  },
  u_charge: (t, o) => { // the team wave charging: a hum and a rush climbing, with notes running up a chord faster and faster, ~1.45 s
    noise(o, t, 1.4, 0.2, 'bandpass', 300, { to: 5200, q: 2, a: 0.9 });
    tone(o, 'sine', 110, t, 1.4, 0.28, { to: 880, a: 0.6 });
    tone(o, 'triangle', 165, t, 1.4, 0.11, { to: 1320, a: 0.8 });
    let x = 0;
    let gap = 0.16;
    for (let i = 0; x < 1.3; i++) {
      const f = 311 * 2 ** (([0, 4, 7][i % 3] + 12 * Math.floor(i / 6)) / 12);
      tone(o, 0.25, f, t + x, 0.07, Math.min(0.2, 0.07 + i * 0.006), { pluck: 1 });
      x += gap;
      gap = Math.max(0.03, gap * 0.88);
    }
  },
  u_wave: (t, o) => { // the team wave fires: a crack, a huge chord sweeping upward, a roar that rolls away, and sparks, ~1.5 s
    noise(o, t, 0.06, 0.4, 'highpass', 4000);
    noise(o, t, 1.4, 0.62, 'lowpass', 6000, { to: 160 });
    tone(o, 'sine', 170, t, 1.2, 0.7, { to: 30 });
    for (const f of [311, 392, 466, 622]) tone(o, 'sawtooth', f, t, 0.9, 0.08, { to: f * 2, a: 0.02 });
    tone(o, 0.5, 1245, t + 0.05, 0.8, 0.07, { to: 2489, a: 0.05 });
    for (let i = 0; i < 7; i++) tone(o, 'sine', rnd(1500, 4200), t + rnd(0.25, 1.25), 0.16, 0.1, { pluck: 1 });
  },
  u_lever: (t, o) => { // a big lever shoved forward: three ratchet clicks and a heavy clunk into place, ~0.42 s
    for (let i = 0; i < 3; i++) {
      noise(o, t + i * 0.06, 0.02, 0.26, 'bandpass', 1800 + i * 500, { q: 4 });
      tone(o, 0.125, 220 + i * 40, t + i * 0.06, 0.02, 0.07);
    }
    tone(o, 'sine', 135, t + 0.2, 0.22, 0.65, { to: 46, pluck: 1 });
    noise(o, t + 0.2, 0.1, 0.36, 'lowpass', 900);
    tone(o, 0.125, 233, t + 0.2, 0.16, 0.12, { pluck: 1 });
    tone(o, 0.125, 349, t + 0.2, 0.1, 0.07, { pluck: 1 });
  },
  u_hyper: (t, o) => { // the jump to hyperspace: a long whoosh winding up, a boom, and stars streaking away, ~1.95 s
    noise(o, t, 1.1, 0.3, 'bandpass', 200, { to: 6000, q: 2, a: 0.8 });
    tone(o, 'sine', 80, t, 1.1, 0.3, { to: 1600, a: 0.5 });
    tone(o, 'triangle', 120, t, 1.1, 0.12, { to: 2400, a: 0.7 });
    tone(o, 0.125, 240, t + 0.3, 0.8, 0.05, { to: 4800, a: 0.5 });
    tone(o, 'sine', 160, t + 1.1, 0.75, 0.8, { to: 28, pluck: 1 });
    noise(o, t + 1.1, 0.8, 0.6, 'lowpass', 3200, { to: 100 });
    noise(o, t + 1.1, 0.07, 0.35, 'highpass', 3000);
    seq(o, t + 1.18, 'sine', [4186, 3136, 2349, 1760, 1319], 0.09, 0.3, 0.1, { pluck: 1 });
  },
  u_alarm: (t, o) => { // red alert: two whoops sliding up; call it again to keep it going, ~0.52 s
    for (let i = 0; i < 2; i++) {
      tone(o, 0.5, 520, t + i * 0.27, 0.24, 0.2, { to: 1040, a: 0.02 });
      tone(o, 'sawtooth', 260, t + i * 0.27, 0.24, 0.07, { to: 520, a: 0.02 });
    }
  },
  u_debris_hit: (t, o) => { // space rock on the ship's hull: a thud and a clang that rings through the metal, ~0.45 s
    tone(o, 'sine', 125, t, 0.28, 0.68, { to: 44, pluck: 1 });
    noise(o, t, 0.2, 0.42, 'lowpass', 850, { to: 200 });
    noise(o, t, 0.07, 0.36, 'bandpass', 1900, { q: 4 });
    tone(o, 'triangle', 523, t, 0.42, 0.14, { pluck: 1 });
    tone(o, 0.125, 786, t, 0.3, 0.07, { pluck: 1 });
    tone(o, 'triangle', 1245, t, 0.2, 0.06, { pluck: 1 });
  },
  u_blaster: (t, o) => { // the robot's arm blaster: a thick "pyow" with a kick behind it, ~0.18 s
    tone(o, 'sawtooth', 1400, t, 0.17, 0.22, { to: 170 });
    tone(o, 0.25, 2100, t, 0.12, 0.14, { to: 300 });
    tone(o, 'sine', 210, t, 0.1, 0.34, { to: 70, pluck: 1 });
    noise(o, t, 0.03, 0.2, 'highpass', 4200);
  },
  u_missile: (t, o) => { // a missile leaves: a clunk, then a hiss of rocket rising away, ~0.62 s
    tone(o, 'sine', 150, t, 0.08, 0.45, { to: 60, pluck: 1 });
    noise(o, t, 0.03, 0.2, 'bandpass', 1500);
    noise(o, t + 0.04, 0.58, 0.34, 'bandpass', 900, { to: 3800, q: 1.2, a: 0.06 });
    tone(o, 'sine', 170, t + 0.04, 0.5, 0.16, { to: 560, a: 0.05 });
    noise(o, t + 0.1, 0.5, 0.1, 'highpass', 5000, { a: 0.1 });
  },
  u_explode: (t, o) => { // an explosion: a bang, a rolling rumble and bits pattering down, ~0.8 s
    noise(o, t, 0.75, 0.62, 'lowpass', 3800, { to: 100 });
    noise(o, t, 0.07, 0.3, 'highpass', 3000);
    tone(o, 'sine', 150, t, 0.55, 0.65, { to: 28 });
    tone(o, 'triangle', 240, t, 0.2, 0.25, { to: 50 });
    for (let i = 0; i < 4; i++) noise(o, t + rnd(0.2, 0.7), rnd(0.03, 0.08), rnd(0.12, 0.25), 'bandpass', rnd(500, 1500));
  },
  u_firebird: (t, o) => { // the firebird: a phoenix cry that leaps up and falls, with engines roaring up under it, ~1.3 s
    tone(o, 0.25, 1300, t, 0.14, 0.19, { to: 2500 });
    tone(o, 0.25, 2500, t + 0.14, 0.5, 0.19, { to: 1100 });
    tone(o, 'sawtooth', 650, t, 0.14, 0.07, { to: 1250 });
    tone(o, 'sawtooth', 1250, t + 0.14, 0.5, 0.07, { to: 550 });
    for (let i = 0; i < 6; i++) tone(o, 'sine', 2900 - i * 220, t + 0.2 + i * 0.06, 0.05, 0.07);
    noise(o, t + 0.1, 1.2, 0.3, 'bandpass', 260, { to: 1500, q: 1, a: 0.4 });
    tone(o, 'sawtooth', 62, t + 0.1, 1.2, 0.12, { to: 150, a: 0.3 });
    for (let i = 0; i < 6; i++) noise(o, t + rnd(0.3, 1.2), rnd(0.02, 0.04), rnd(0.1, 0.24), 'highpass', rnd(2500, 5000));
  },
  u_transform: (t, o) => { // heavy machinery changing shape: a motor whirr, a clank, a ratchet, a bigger clank. A little
    // different every time, so several in a row sound like many parts moving. 1.0 s
    const k = rnd(0.85, 1.2);
    tone(o, 0.5, 140 * k, t, 0.36, 0.1, { to: 270 * k, a: 0.04 });
    tone(o, 'sawtooth', 70 * k, t, 0.36, 0.1, { to: 135 * k, a: 0.04 });
    noise(o, t + 0.36, 0.06, 0.34, 'bandpass', 1500 * k, { q: 3 });
    tone(o, 'sine', 115, t + 0.36, 0.18, 0.5, { to: 50, pluck: 1 });
    tone(o, 0.125, 311 * k, t + 0.36, 0.12, 0.1, { pluck: 1 });
    for (let i = 0; i < 5; i++) {
      noise(o, t + 0.47 + i * 0.06, 0.018, 0.2, 'bandpass', (2200 + i * 250) * k, { q: 5 });
      tone(o, 0.125, (180 + i * 22) * k, t + 0.47 + i * 0.06, 0.02, 0.05);
    }
    tone(o, 'sine', 92, t + 0.8, 0.2, 0.72, { to: 36, pluck: 1 });
    noise(o, t + 0.8, 0.16, 0.42, 'lowpass', 750, { to: 180 });
    tone(o, 0.125, 233 * k, t + 0.8, 0.18, 0.11, { pluck: 1 });
    tone(o, 0.125, 370 * k, t + 0.8, 0.12, 0.07, { pluck: 1 });
  },
  u_stomp: (t, o) => { // a ground slam: a huge low hit, a crack, and the ground shaking after, ~0.5 s
    tone(o, 'sine', 200, t, 0.36, 0.8, { to: 34, pluck: 1 });
    noise(o, t, 0.3, 0.58, 'lowpass', 1200, { to: 120 });
    noise(o, t, 0.03, 0.24, 'highpass', 2500);
    noise(o, t + 0.1, 0.4, 0.26, 'lowpass', 300);
  },
  u_portal: (t, o) => { // a portal between universes: notes spiralling up, leaning one way then the other, and a shimmer, ~0.95 s
    noise(o, t, 0.85, 0.2, 'bandpass', 350, { to: 3200, q: 3, a: 0.3 });
    for (let i = 0; i < 9; i++) {
      const f = 240 * 2 ** (i / 6);
      tone(o, 'sine', f, t + i * 0.085, 0.1, 0.2, { to: f * (i % 2 ? 0.75 : 1.5) });
    }
    tone(o, 0.125, 300, t, 0.8, 0.05, { to: 1800, a: 0.2 });
    seq(o, t + 0.75, 'triangle', [1976, 2637, 3322], 0.05, 0.2, 0.14, { pluck: 1 });
  },
  u_checkpoint: (t, o) => { // checkpoint: three quick notes up and a bell on top, ~0.6 s
    seq(o, t, 0.5, [659, 880, 1109], 0.075, 0.075, 0.2);
    tone(o, 0.5, 1319, t + 0.225, 0.38, 0.22, { pluck: 1 });
    tone(o, 'triangle', 2637, t + 0.225, 0.3, 0.1, { pluck: 1 });
  },
  u_door: (t, o) => { // a door: it slides open with a low hum and latches with a clunk, ~0.42 s
    noise(o, t, 0.3, 0.2, 'bandpass', 320, { to: 950, q: 2, a: 0.05 });
    tone(o, 0.5, 104, t, 0.3, 0.14, { to: 156, a: 0.03 });
    tone(o, 'sine', 150, t + 0.3, 0.12, 0.5, { to: 60, pluck: 1 });
    noise(o, t + 0.3, 0.06, 0.26, 'lowpass', 700);
  },
  u_ready: (t, o) => { // "ready!": one bright ding, ~0.5 s
    tone(o, 'triangle', 1568, t, 0.5, 0.4, { pluck: 1 });
    tone(o, 'sine', 3136, t, 0.3, 0.12, { pluck: 1 });
    tone(o, 'sine', 2349, t, 0.4, 0.1, { pluck: 1 });
    noise(o, t, 0.012, 0.1, 'highpass', 6000);
  },
  u_join: (t, o) => { // somebody joined the online game: a friendly "boo-doo-ding" going up, ~0.5 s
    tone(o, 'sine', 659, t, 0.09, 0.3);
    tone(o, 'sine', 988, t + 0.1, 0.09, 0.3);
    tone(o, 'triangle', 1319, t + 0.2, 0.3, 0.34, { pluck: 1 });
    tone(o, 'sine', 2637, t + 0.2, 0.2, 0.08, { pluck: 1 });
  },
  u_win: (t, o) => { // stage clear: a short fanfare in the theme's key. Three notes run up, a held note, two steps, and a long
    // shining top note with a cymbal. ~2.0 s
    const tune = [[466, 0, 0.11], [622, 0.12, 0.11], [784, 0.24, 0.11], [932, 0.36, 0.32], [1047, 0.72, 0.14], [1175, 0.88, 0.14]];
    const under = [[392, 0, 0.11], [466, 0.12, 0.11], [622, 0.24, 0.11], [784, 0.36, 0.32], [831, 0.72, 0.14], [932, 0.88, 0.14]];
    for (const [f, at, d] of tune) tone(o, 0.5, f, t + at, d, 0.2);
    for (const [f, at, d] of under) tone(o, 0.25, f, t + at, d, 0.1);
    tone(o, 0.5, 1245, t + 1.04, 0.95, 0.22, { a: 0.01 });
    tone(o, 0.25, 932, t + 1.04, 0.95, 0.09);
    tone(o, 0.25, 784, t + 1.04, 0.95, 0.09);
    for (const [f, at, d] of [[156, 0, 0.66], [208, 0.72, 0.14], [233, 0.88, 0.14], [156, 1.04, 0.95], [78, 1.04, 0.95]]) tone(o, 'triangle', f, t + at, d, 0.3);
    for (const at of [0, 0.12, 0.24]) noise(o, t + at, 0.06, 0.2, 'bandpass', 1900, { q: 0.6 });
    for (const at of [0.36, 1.04]) {
      tone(o, 'sine', 150, t + at, 0.16, 0.4, { to: 45, pluck: 1 });
      noise(o, t + at, at ? 0.9 : 0.3, 0.16, 'highpass', 5000);
    }
    seq(o, t + 1.2, 'sine', [1568, 1865, 2489, 3136], 0.11, 0.3, 0.08, { pluck: 1 });
  },
  u_gameover: (t, o) => { // out of lives: four sad notes stepping down onto a soft low chord, ~1.55 s
    const tune = [[784, 0, 0.19], [622, 0.2, 0.19], [587, 0.4, 0.19]];
    const under = [[523, 0, 0.19], [523, 0.2, 0.19], [494, 0.4, 0.19]];
    for (const [f, at, d] of tune) tone(o, 0.5, f, t + at, d, 0.2);
    for (const [f, at, d] of under) tone(o, 0.25, f, t + at, d, 0.1);
    tone(o, 0.5, 523, t + 0.6, 0.9, 0.2, { pluck: 1 });
    tone(o, 0.25, 392, t + 0.6, 0.9, 0.1, { pluck: 1 });
    tone(o, 0.25, 311, t + 0.6, 0.9, 0.1, { pluck: 1 });
    for (const [f, at, d] of [[104, 0, 0.39], [98, 0.4, 0.19], [131, 0.6, 0.95]]) tone(o, 'triangle', f, t + at, d, 0.32);
    tone(o, 'sine', 110, t + 0.6, 0.3, 0.3, { to: 50, pluck: 1 });
  },
};

/** The names the game can pass to Chip.play() and Chip.sfx(). */
export const UNI_TUNES = ['uni_title', 'uni_home', 'uni_news', 'uni_launch', 'uni_hyper', 'uni_octavia', 'uni_nice', 'uni_past', 'uni_future', 'uni_gather',
  'uni_titan', 'uni_battle', 'uni_evil', 'uni_giant', 'uni_ocean', 'uni_donut', 'uni_clock', 'uni_mirror', 'uni_boss', 'uni_ending'];
export const UNI_JINGLES = ['uni_news_sting'];
export const UNI_SFX = Object.keys(EFFECTS);

/** Add the songs and effects to chip.js. Runs once when this file is imported; calling it again is harmless. */
export function addUniMusic() {
  try {
    Object.assign(SONGS, build());
  } catch (e) {
    // Sound must never break the game: without its songs the game is silent but still runs.
    if (typeof console !== 'undefined') console.warn('uni music: songs not loaded', e);
  }
  Object.assign(SFX, EFFECTS);
}
addUniMusic();
