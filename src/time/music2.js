// music2.js - songs and sound effects for the future stages of Team Justice: Traveling Through Time (all original).
// Call addFutureMusic() once before playing: it adds the songs to SONGS and the effects to SFX in chip.js.
// Song format (see the top of ../audio/chip.js): one step = a 16th note, one bar = 16 steps,
// every channel of a song adds up to the same number of steps.
import { SONGS, SFX, tone, noise, seq, rep, arp, prog } from '../audio/chip.js';

// Bass builders: one bar per "A/B" or "A/B/C" group of notes, shaped by `bar`.
const bars = (groups, bar) => groups.split(' ').map((g) => bar(...g.split('/'))).join(' | ');
// Waltz builder: one 12-step bar (three beats) per chord name.
const waltz = (dur, chords, names) => names.split(' ').map((c) => arp(chords[c], dur, 12)).join('| ');
const rnd = (a, b) => a + Math.random() * (b - a);

// The "crumble" motif, exactly as its designer plays it on the piano: C, C sharp, D sharp, E, and back down
// (seven notes), over and over. `o` is the octave. In 8th notes one pass fills a bar with `end` (a rest or
// one more C); in 16th notes two passes fill a bar.
const motif = (o, end = '-:2') => `C${o}:2 C#${o} D#${o} E${o} D#${o} C#${o} C${o} ${end}`;
const fast = (o) => `C${o}:1 C#${o} D#${o} E${o} D#${o} C#${o} C${o} -:1`;
// The answer: the same motif starting half a bar late, so it mirrors the lead (the two always meet on
// the same note or a small step apart).
const answer = (o) => `D#${o}:2 C#${o} C${o} -:2 C${o} C#${o} D#${o} E${o}`;

export function addFutureMusic() {
  Object.assign(SONGS, {
    // The heroes' planet in the dark future: a creepy D minor march with a bounce. The tune keeps leaning on
    // the note just under the one it wants (G sharp, C sharp) and visits a gloomy E flat chord. 16 bars.
    darkfuture: {
      bpm: 104,
      lead: `D5:3 D5:1 F5:2 A5 G#5 A5 F5:4 | E5:2 F5 E5 D5 A4:4 -:2 A4:2 | Eb5:3 Eb5:1 G5:2 Bb5 A5 Bb5 G5:4 | F5:2 E5 D5 C#5 D5:4 -:4 |
             G5:3 G5:1 Bb5:2 D6 C#6 D6 Bb5:4 | A5:2 Bb5 A5 G5 D5:4 -:2 D5:2 | E5:2 -:2 E5:1 E5 A5:2 C#6 -:2 A5 E5 | G5:2 F5 E5 C#5 A4:4 -:4 |
             D5:3 D5:1 F5:2 A5 G#5 A5 D6:4 | C6:2 A5 F5 A5 D6:4 -:2 A5:2 | Bb5:3 Bb5:1 D6:2 F6 E6 F6 D6:4 | Eb6:2 D6 Bb5 G5 Eb5:4 -:4 |
             G5:2 -:2 G5:1 A5 Bb5:2 D6 -:2 Bb5 G5 | A5:2 -:2 A5:1 B5 C#6:2 E6 -:2 C#6 A5 | D6:2 A5 F5 D5 F5 A5 D6:4 | C#6:2 -:2 A5 -:2 E5:1 F5 G5 A5 -:4`,
      harm: prog(2, {
        Dm: '- F4 - A4 - F4 A4 F4', Eb: '- G4 - Bb4 - G4 Bb4 G4', Gm: '- G4 - Bb4 - G4 Bb4 D5',
        A: '- E4 - A4 - E4 C#5 A4', Bb: '- F4 - Bb4 - F4 D5 Bb4',
      }, 'Dm Dm Eb Dm Gm Gm A A Dm Dm Bb Eb Gm A Dm A'),
      bass: prog(2, {
        Dm: 'D3 - A2 - D3 D3 A2 -', Eb: 'Eb3 - Bb2 - Eb3 Eb3 Bb2 -', Gm: 'G2 - D3 - G2 G2 D3 -',
        A: 'A2 - E3 - A2 A2 E3 -', Bb: 'Bb2 - F3 - Bb2 Bb2 F3 -',
      }, 'Dm Dm Eb Dm Gm Gm A A Dm Dm Bb Eb Gm A Dm A'),
      drum: rep(rep('k-h-s-h-k-h-s-ss', 3) + 'k-h-s-ssk-s-ssss', 4),
      mix: { lead: { w: 0.125, gate: 0.72, vol: 0.34 }, harm: { w: 0.25, gate: 0.35, vol: 0.14 }, bass: { gate: 0.55, vol: 0.5 }, drum: { vol: 0.4 } },
    },
    // Inside the Gremlin King's castle: tiptoeing B minor, every note plucked like a string, lots of small
    // silences, a surprise C major chord near the end that sounds like a creaking door. 16 bars.
    castle: {
      bpm: 132,
      lead: `B4:2 -:2 D5 F#5 -:2 B5:1 A#5 B5:2 F#5 | D5:2 -:2 F#5 B5 -:2 D6:1 C#6 D6:2 B5 | G5:2 -:2 B5 D6 -:2 G5 B5 D6 | C#6:2 A#5 F#5 -:2 F#5:1 F#5 A#5:2 C#6 -:2 |
             B4:2 -:2 D5 F#5 -:2 B5:1 A#5 B5:2 D6 | F#6:2 -:2 D6 B5 -:2 F#5:1 G5 F#5:2 D5 | E5:2 -:2 G5 B5 -:2 E6:1 D#6 E6:2 B5 | A#5:2 -:2 C#6 F#5 -:2 E5 C#5 A#4 |
             D5:1 -:1 G5 -:1 B5 -:1 D6 -:1 B5:2 G5 D6:4 | E5:1 -:1 A5 -:1 C#6 -:1 E6 -:1 C#6:2 A5 E6:4 | F#6:2 D6 B5 F#5 -:2 B5 D6 F#6 | E6:2 D6 C#6 B5 A#5 B5 -:4 |
             G5:2 -:2 B5 E6 -:2 G6:1 F#6 G6:2 E6 | E6:2 -:2 C6 G5 -:2 E5:1 F5 G5:2 C6 | C#6:2 -:2 A#5 F#5 -:2 C#5 F#5 A#5 | C#6:1 -:1 C#6 -:1 C#6:2 -:2 F#5:1 G#5 A#5 B5 C#6:2 -:2`,
      harm: prog(2, {
        Bm: '- D4 F#4 - D4 - F#4 B4', G: '- D4 G4 - D4 - G4 B4', 'F#': '- C#4 F#4 - C#4 - F#4 A#4',
        Em: '- E4 G4 - E4 - G4 B4', A: '- E4 A4 - E4 - A4 C#5', C: '- E4 G4 - E4 - G4 C5',
      }, 'Bm Bm G F# Bm Bm Em F# G A Bm Bm Em C F# F#'),
      bass: bars('B2/F#3 B2/F#3 G2/D3 F#2/C#3 B2/F#3 B2/F#3 E2/B2 F#2/C#3 G2/D3 A2/E3 B2/F#3 B2/A2 E2/B2 C3/G2 F#2/C#3 F#2/C#3',
        (r, f) => `${r}:2 -:2 -:2 ${f}:2 ${r}:2 -:2 ${f}:1 ${f}:1 -:2`),
      drum: rep(rep('k-hh--h-s-hh--hh', 3) + 'k-hh--h-s-s-sshh', 4),
      mix: { lead: { w: 0.25, pluck: 1, vol: 0.34 }, harm: { w: 0.5, pluck: 1, vol: 0.13 }, bass: { gate: 0.45, vol: 0.5 }, drum: { vol: 0.32 } },
    },
    // The Gremlin King fight: a pompous C minor fanfare that never gets to finish. It is cut off by two rude
    // honks, trips down a staircase, starts again, and finally tumbles all the way down. 16 bars.
    kingboss: {
      bpm: 164,
      lead: `C5:2 C5:1 C5 Eb5:2 G5 C6:4 -:2 G5:2 | C6:2 C6:1 C6 Eb6:2 -:2 F#5:1 -:1 F#5 -:1 -:4 | Eb5:2 Eb5:1 Eb5 Ab5:2 C6 Eb6:4 -:2 C6:2 | D6:2 D6:1 D6 B5:2 -:2 G5:1 F#5 F5 E5 Eb5 D5 -:2 |
             C5:2 C5:1 C5 Eb5:2 G5 C6:4 -:2 Eb6:2 | D6:2 C6 G5 Eb5 C6:4 -:4 | F5:2 F5:1 F5 Ab5:2 C6 F6:4 -:2 C6:2 | D6:2 -:2 D6:1 -:1 D6 -:1 B5:2 G5 D5 -:2 |
             Eb6:3 C6:1 Ab5:2 C6 Eb6:4 C6:2 Ab5 | F6:3 D6:1 Bb5:2 D6 F6:4 D6:2 Bb5 | G6:2 G6:1 G6 Eb6:2 C6 G5:4 -:2 G5:2 | C6:2 -:2 C6:1 C6 -:2 F#5:1 -:1 F#5 -:1 -:4 |
             Db6:2 Db6:1 Db6 F6:2 Ab6 F6:4 Db6:2 Ab5 | Db5:2 F5 Ab5 Db6 F5 Ab5 Db6 F6 | D6:2 D6:1 D6 G6:4 -:2 D6:2 D6:1 D6 G6:2 | F6:1 Eb6 D6 C6 B5 Ab5 G5 F5 Eb5 D5 B4 -:1 G4:2 -:2`,
      harm: prog(1, {
        Cm: 'Eb5 - G4 C5 Eb5 - C5 G4', Ab: 'Eb5 - Ab4 C5 Eb5 - C5 Ab4', G: 'D5 - G4 B4 D5 - B4 G4',
        Fm: 'F5 - Ab4 C5 F5 - C5 Ab4', Bb: 'F5 - Bb4 D5 F5 - D5 Bb4', Db: 'F5 - Ab4 Db5 F5 - Db5 Ab4',
      }, 'Cm Cm Ab G Cm Cm Fm G Ab Bb Cm Cm Db Db G G'),
      bass: bars('C3/G2 C3/G2 Ab2/Eb3 G2/D3 C3/G2 C3/G2 F2/C3 G2/D3 Ab2/Eb3 Bb2/F3 C3/G2 C3/G2 Db3/Ab2 Db3/Ab2 G2/D3 G2/B2',
        (r, f) => `${r}:4 ${f}:2 ${r}:2 ${r}:1 ${r}:1 ${r}:2 ${f}:2 ${f}:2`),
      drum: 'c-h-s-hhk-k-s-hh' + 'k-h-s-hhs-s-----' + 'c-h-s-hhk-k-s-hh' + 'k-h-s-hhssssss--'
        + 'c-h-s-hhk-k-s-hh' + 'k-h-s-hhk-k-s---' + 'k-h-s-hhk-k-s-hh' + 'k---s-s-k-k-ssss'
        + 'c-hhs-hhk-hhs-hh' + 'k-hhs-hhk-hhs-hh' + 'k-hhs-hhk-hhs-hh' + 'k---ss--s-s-----'
        + 'c-h-s-hhk-k-s-hh' + 'k-h-s-hhk-k-s-hh' + 'k-k-s-hhk-k-s-ss' + 'ksksksksssssc---',
      mix: { lead: { w: 0.5, gate: 0.8, vol: 0.3 }, harm: { w: 0.25, gate: 0.5, vol: 0.13 }, bass: { gate: 0.8, vol: 0.52 }, drum: { vol: 0.6 } },
    },
    // The hall of donuts: a slow music-box waltz in A minor, sad and wondering, with a few clumsy little
    // hiccups. THREE beats to the bar: the "|" marks sit every 12 steps, 16 waltz bars = 192 steps (12 x 16).
    donuthall: {
      bpm: 88,
      echo: 0.35,
      lead: `E6:4 C6:2 A5 C6:4 | B5:4 G#5:2 E5 G#5:4 | A5:2 C6 E6:4 A6:4 | G6:6 E6:2 C6 G5 |
             F6:4 D6:2 A5 D6:4 | E6:4 C6:2 A5 C6:4 | A5:2 C6 F6:4 E6:2 C6 | B5:6 -:2 E5:1 G#5 B5 E6 |
             E6:4 C6:2 A5 C6 E6 | D6:4 B5:2 G#5 B5:4 | C6:2 F6 A6:4 G6:2 F6 | E6:6 -:2 G5 C6 |
             D6:2 F6 A6:4 F6:2 D6 | C6:2 E6 A6:4 E6:2 C6 | B5:2 D6 G#5 B5 E5:1 F5 E5 D#5 | A5:6 -:2 A5:1 B5 C6 D6`,
      harm: waltz(2, {
        Am: '- A4 C5 E5 C5 A4', E: '- G#4 B4 E5 B4 G#4', C: '- G4 C5 E5 C5 G4',
        Dm: '- A4 D5 F5 D5 A4', F: '- A4 C5 F5 C5 A4',
      }, 'Am E Am C Dm Am F E Am E F C Dm Am E Am'),
      bass: bars('A2/E3 E2/B2 A2/E3 C3/G3 D3/A3 A2/E3 F2/C3 E2/B2 A2/E3 E2/B2 F2/C3 C3/G3 D3/A3 A2/E3 E2/B2 A2/E3',
        (r, f) => `${r}:4 ${f}:4 ${f}:4`),
      drum: rep(rep('k---h---h---', 3) + 'k---h---h-h-', 4),
      mix: { lead: { w: 'triangle', pluck: 1, vol: 0.44 }, harm: { w: 0.25, pluck: 1, vol: 0.1 }, bass: { gate: 0.6, vol: 0.34 }, drum: { vol: 0.14 } },
    },
    // Time is folding in on itself: RUN! The whole song is the designer's own four-key piano idea
    // (C, C sharp, D sharp, E and back). The lead plays nothing else: plain in 8th notes, then twice as
    // fast, then an octave higher, building panic. The harmony doubles it an octave lower or answers it
    // half a bar late. The bass hammers a C major bar, then an E minor bar, over and over. 16 bars.
    crumble: {
      bpm: 160,
      lead: [
        motif(5), motif(5), motif(5), rep(fast(5), 2),
        motif(5, 'C4'), motif(5, 'C4'), motif(5, 'C4'), motif(6),
        motif(6, 'C5'), motif(5, 'C4'), motif(6, 'C5'), rep(fast(6), 2),
        motif(5, 'C4'), motif(6, 'C5'), rep(fast(5), 2), fast(5) + ' ' + fast(6),
      ].join(' | '),
      harm: [
        motif(4), motif(4), motif(4), motif(4),
        answer(4), answer(4), answer(4), motif(5),
        motif(5), answer(4), motif(5), motif(5),
        answer(4), motif(5), motif(4), motif(5),
      ].join(' | '),
      bass: rep(bars('C3/E3/G2 E3/G3/B2', (r, th, f) => `${r}:2 ${r}:1 ${r} ${r}:2 ${th} ${r}:2 ${r}:1 ${r} ${f}:2 ${r}`), 4) + ' | '
        + rep(bars('C3/E3/G2 E3/G3/B2', (r, th, f) => `${r}:1 ${r} ${r} ${r} ${th} ${r} ${r} ${r} ${r} ${r} ${r} ${r} ${f} ${r} ${f} ${th}`), 4),
      drum: 'c-hhs-hhk-hhs-hh' + rep('k-hhs-hhk-hhs-hh', 2) + 'k-hhs-hhk-s-ssss'
        + 'c-hhs-hhkkhhs-hh' + rep('k-hhs-hhkkhhs-hh', 2) + 'k-k-s-s-kkssssss'
        + 'c-shk-shkkshk-sh' + rep('k-shk-shkkshk-sh', 2) + 'k-k-s-s-kkssssss'
        + 'c-shk-shkkshk-sh' + rep('k-shk-shkkshk-sh', 2) + 'ksksksksssssssss',
      mix: { lead: { w: 0.25, gate: 0.8, vol: 0.32 }, harm: { w: 0.5, gate: 0.75, vol: 0.14 }, bass: { gate: 0.7, vol: 0.52 }, drum: { vol: 0.6 } },
    },
    // Back in the peaceful present, tearing up a box of donuts with great ceremony: a goofy B flat major
    // polka, skipping harmony, tuba bass, wrong-note winks and big "boing" leaps. 16 bars.
    finale: {
      bpm: 144,
      lead: `D5:2 F5 Bb5:1 Bb5 Bb5:2 D6 Bb5 F5 D5 | F5:2 Bb5 D6:3 C6:1 Bb5:2 -:2 F5:1 G5 A5 Bb5 | G5:2 Bb5 Eb6:1 Eb6 Eb6:2 G6 Eb6 Bb5 G5 | A5:2 C6 F6:3 Eb6:1 C6:2 -:2 C6:1 B5 Bb5 A5 |
             Bb5:2 -:1 Bb5 D6:2 F6 -:2 F6:1 E6 F6:2 D6 | G5:2 -:1 G5 Bb5:2 D6 -:2 D6:1 C#6 D6:2 Bb5 | C6:2 Eb6 G6 Eb6 C6 G5 Eb5 G5 | F5:2 A5 C6 F6:4 -:2 F5:1 F5 F5:2 |
             G6:3 Eb6:1 Bb5:2 Eb6 G6:4 Eb6:2 Bb5 | F6:3 D6:1 Bb5:2 D6 F6:4 D6:2 Bb5 | Eb6:2 G5 Eb6 G5 Bb5 Eb6 G6:4 | F6:2 A5 F6 A5 C6:1 D6 Eb6 F6 -:2 C6:2 |
             D5:2 F5 Bb5:1 Bb5 Bb5:2 D6 Bb5 F5 D6 | Eb6:2 G6 Eb6:1 Eb6 Eb6:2 Bb5 G5 Bb5 Eb6 | F6:3 Eb6:1 C6:2 A5 C6 Eb6 F6 A5 | Bb5:2 -:2 Bb5:1 Bb5 Bb5:2 -:2 F5:1 A5 C6 Eb6 -:2`,
      harm: prog(1, {
        Bb: '- - D5 F5 - - D5 Bb4', Eb: '- - Eb5 G5 - - Eb5 Bb4', F: '- - C5 Eb5 - - C5 A4',
        Gm: '- - D5 G5 - - D5 Bb4', Cm: '- - Eb5 G5 - - Eb5 C5',
      }, 'Bb Bb Eb F Bb Gm Cm F Eb Bb Eb F Bb Eb F Bb'),
      bass: prog(2, {
        Bb: 'Bb2 - F3 - Bb2 - F3 D3', Eb: 'Eb3 - Bb2 - Eb3 - Bb2 G2', F: 'F2 - C3 - F2 - C3 A2',
        Gm: 'G2 - D3 - G2 - D3 Bb2', Cm: 'C3 - G2 - C3 - G2 Eb3',
      }, 'Bb Bb Eb F Bb Gm Cm F Eb Bb Eb F Bb Eb F Bb'),
      drum: rep('c-s-k-shk-s-k-ss' + rep('k-s-k-shk-s-k-ss', 2) + 'k-s-k-s-kkssssss', 4),
      mix: { lead: { w: 0.5, gate: 0.65, vol: 0.3 }, harm: { w: 0.25, gate: 0.4, vol: 0.13 }, bass: { gate: 0.55, vol: 0.46 }, drum: { vol: 0.42 } },
    },
    // Two villains scheming: a tiptoe bass creeping up one small step at a time in F minor, a high snicker
    // that answers it, and a lot of suspicious silence. 8 bars.
    plot: {
      bpm: 112,
      lead: `-:4 F5:1 -:1 Ab5 -:1 C6:2 -:2 B5:1 C6 B5 C6 | -:4 E5:1 -:1 G5 -:1 Bb5:2 -:6 | -:4 F5:1 -:1 Ab5 -:1 C6:2 -:2 Eb6:1 Db6 C6 Ab5 | G5:2 -:2 E5 -:2 C5:1 -:1 C5 -:1 -:4 |
             F5:2 Ab5 Db6:3 C6:1 Ab5:2 -:2 Db6:1 Db6 -:2 | E5:2 G5 C6:3 Bb5:1 G5:2 -:2 C6:1 C6 -:2 | Db6:2 -:2 Bb5 -:2 F5:1 Gb5 F5 E5 F5:2 -:2 | E5:2 G5 -:4 E5:1 F5 G5 -:1 C6:2 -:2`,
      harm: prog(2, {
        Fm: '- Ab4 - C5 - Ab4 - C5', C: '- G4 - Bb4 - G4 - E4', Db: '- Ab4 - Db5 - Ab4 - F4', Bbm: '- F4 - Bb4 - F4 - Db5',
      }, 'Fm C Fm C Db C Bbm C'),
      bass: `F2:2 -:2 Ab2 -:2 Bb2 -:2 B2 -:2 | C3:2 -:2 C3 -:2 E3:1 E3 -:2 C3:2 -:2 | F2:2 -:2 Ab2 -:2 Bb2 -:2 B2 -:2 | C3:2 -:2 E3 -:2 C3:1 -:1 C3 -:1 E2:2 -:2 |
             Db3:2 -:2 F3 -:2 Ab3 -:2 F3 -:2 | C3:2 -:2 E3 -:2 G3 -:2 E3 -:2 | Db3:2 -:2 F3 -:2 Bb2 -:2 Db3 -:2 | C3:2 C3 -:4 C3:1 D3 E3 -:1 C3:2 -:2`,
      drum: rep(rep('k---h-h-s---h-h-', 3) + 'k---h-h-s-s-s-hh', 2),
      mix: { lead: { w: 0.125, gate: 0.5, vol: 0.32 }, harm: { w: 0.25, gate: 0.3, vol: 0.13 }, bass: { gate: 0.5, vol: 0.5 }, drum: { vol: 0.3 } },
    },
  });

  Object.assign(SFX, {
    charge: (t, o) => { // team attack charging: a hum and a whine that climb and swell, ticks that speed up, ~1.4 s
      tone(o, 'sawtooth', 110, t, 1.4, 0.14, { to: 660, a: 0.7 });
      tone(o, 0.25, 220, t + 0.2, 1.2, 0.08, { to: 1320, a: 0.6 });
      tone(o, 'sine', 440, t + 0.5, 0.9, 0.16, { to: 2640, a: 0.45 });
      tone(o, 'sine', 880, t + 0.9, 0.5, 0.14, { to: 3520, a: 0.25 });
      noise(o, t, 1.0, 0.1, 'bandpass', 300, { to: 2200, q: 3, a: 0.5 });
      noise(o, t + 0.6, 0.8, 0.2, 'bandpass', 1500, { to: 6000, q: 3, a: 0.4 });
      let x = 0;
      let gap = 0.2;
      for (let i = 0; x < 1.32; i++) {
        tone(o, 'triangle', 330 * 2 ** (i / 7), t + x, 0.05, Math.min(0.2, 0.06 + i * 0.008), { pluck: 1 });
        x += gap;
        gap = Math.max(0.035, gap * 0.87);
      }
    },
    wave: (t, o) => { // the team attack fires: a huge blast and whoosh with glittering bells on top, ~0.9 s
      noise(o, t, 0.9, 0.6, 'lowpass', 6000, { to: 200 });
      noise(o, t, 0.7, 0.35, 'bandpass', 600, { to: 4500, q: 1.2, a: 0.05 });
      noise(o, t, 0.9, 0.12, 'highpass', 7000, { a: 0.2 });
      tone(o, 'sine', 180, t, 0.6, 0.6, { to: 40, pluck: 1 });
      tone(o, 'sawtooth', 240, t, 0.45, 0.16, { to: 1400, pluck: 1 });
      const bells = [2093, 2637, 3136, 3520, 4186];
      for (let i = 0; i < 10; i++) {
        tone(o, 'sine', bells[Math.floor(Math.random() * bells.length)], t + 0.04 + i * 0.07, 0.22, 0.1, { pluck: 1 });
      }
    },
    jet: (t, o) => { // one soft thruster puff (played again and again while flying), ~0.18 s
      noise(o, t, 0.18, 0.2, 'bandpass', rnd(800, 1050), { to: 420, q: 0.9, a: 0.02 });
      noise(o, t, 0.1, 0.07, 'highpass', 5000, { a: 0.01 });
      tone(o, 'sine', 150, t, 0.16, 0.13, { to: 95, a: 0.02 });
    },
    crumble: (t, o) => { // the ground breaking away: a deep rumble with sharp cracks, different every time, ~0.7 s
      noise(o, t, 0.7, 0.5, 'lowpass', 320, { to: 80 });
      tone(o, 'sine', 72, t, 0.7, 0.45, { to: 32, pluck: 1 });
      tone(o, 'triangle', 56, t, 0.6, 0.2, { to: 40 });
      noise(o, t, 0.06, 0.45, 'bandpass', 1500, { q: 2 });
      tone(o, 0.5, 210, t, 0.08, 0.16, { to: 60 });
      for (let i = 0; i < 8; i++) {
        noise(o, t + rnd(0.05, 0.56), rnd(0.03, 0.07), rnd(0.18, 0.38), 'bandpass', rnd(900, 2800), { q: 3 });
      }
      for (let i = 0; i < 4; i++) noise(o, t + rnd(0.1, 0.6), 0.02, 0.14, 'highpass', 4500);
    },
    rip: (t, o) => { // a donut torn in half: a quick string of papery scratches that get brighter, ~0.35 s
      noise(o, t, 0.35, 0.2, 'bandpass', 1500, { to: 4500, q: 0.8, a: 0.03 });
      for (let i = 0; i < 14; i++) {
        noise(o, t + i * 0.024, 0.022, 0.14 + 0.2 * Math.sin((Math.PI * (i + 1)) / 15), 'bandpass', 1800 + i * 240 + rnd(-200, 200), { q: 1.5 });
      }
      tone(o, 'sawtooth', 160, t, 0.3, 0.06, { to: 420 });
    },
    squash: (t, o) => { // jumping on the gremlin: a splat, then a rubbery boing down, up and down again, ~0.3 s
      noise(o, t, 0.09, 0.4, 'lowpass', 1400, { to: 300 });
      tone(o, 'sine', 420, t, 0.07, 0.45, { to: 110 });
      tone(o, 'sine', 110, t + 0.07, 0.11, 0.42, { to: 520 });
      tone(o, 0.5, 220, t + 0.07, 0.11, 0.06, { to: 1040 });
      tone(o, 'sine', 520, t + 0.18, 0.12, 0.3, { to: 240 });
    },
    nooo: (t, o) => { // the gremlin fading away: a wobbly wail that slides a long way down and dies out, ~1.2 s
      tone(o, 'sawtooth', 520, t, 0.1, 0.16, { to: 880 });
      tone(o, 'sine', 880, t + 0.1, 1.1, 0.34, { to: 120, pluck: 1 });
      tone(o, 0.5, 880, t + 0.1, 1.1, 0.09, { to: 120, pluck: 1 });
      for (let i = 0; i < 10; i++) {
        const f = 880 * (120 / 880) ** (i / 10);
        const next = 880 * (120 / 880) ** ((i + 1) / 10);
        tone(o, 'triangle', f * 1.04, t + 0.1 + i * 0.11, 0.1, 0.16 * (1 - i / 11), { to: next * 0.96 });
      }
    },
    cart: (t, o) => { // added to the shopping cart: two light clinks, the second one higher, ~0.15 s
      tone(o, 'triangle', 2093, t, 0.05, 0.3, { pluck: 1 });
      noise(o, t, 0.012, 0.16, 'highpass', 6000);
      tone(o, 'triangle', 2794, t + 0.07, 0.08, 0.3, { pluck: 1 });
      tone(o, 'sine', 5588, t + 0.07, 0.05, 0.07, { pluck: 1 });
      noise(o, t + 0.07, 0.012, 0.16, 'highpass', 6000);
    },
    evil: (t, o) => { // villain laugh: five gruff "heh"s stepping down, the last one longer, ~0.9 s
      [523, 466, 415, 370, 311].forEach((f, i) => {
        const b = t + i * 0.165;
        const d = i === 4 ? 0.22 : 0.1;
        noise(o, b, 0.035, 0.1, 'bandpass', 1800, { q: 1.2 });
        tone(o, 0.25, f, b, d, 0.22, { to: f * 0.75 });
        tone(o, 'sawtooth', f / 2, b, d, 0.12, { to: (f / 2) * 0.75 });
      });
    },
    alarm2: (t, o) => { // castle alarm: a clanging two-note bell, high-low-high-low, ~0.8 s
      [740, 523, 740, 523].forEach((f, i) => {
        const b = t + i * 0.2;
        tone(o, 0.5, f, b, 0.19, 0.2);
        tone(o, 'triangle', f * 2.76, b, 0.19, 0.09, { pluck: 1 });
        tone(o, 'sine', f * 5.4, b, 0.08, 0.04, { pluck: 1 });
        noise(o, b, 0.015, 0.12, 'highpass', 5000);
      });
    },
    cheer: (t, o) => { // "yaaay!": a crowd swell, six voices sliding up, and a few bright bells, ~1.0 s
      noise(o, t, 1.0, 0.3, 'bandpass', 900, { to: 2600, q: 0.8, a: 0.35 });
      noise(o, t + 0.1, 0.9, 0.14, 'highpass', 4000, { a: 0.4 });
      for (let i = 0; i < 6; i++) {
        const f = rnd(380, 620);
        tone(o, i % 2 ? 0.5 : 'sawtooth', f, t + rnd(0, 0.14), 0.8, 0.05, { to: f * rnd(1.5, 1.9), a: 0.25 });
      }
      seq(o, t + 0.45, 'triangle', [1047, 1319, 1568, 2093], 0.09, 0.25, 0.14, { pluck: 1 });
    },
  });
}
