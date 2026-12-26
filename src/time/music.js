// music.js - songs and sound effects for Team Justice: Traveling Through Time (all original).
// Call addTimeMusic() once before playing: it adds the songs to SONGS and the effects to SFX in chip.js.
// Song format (see the top of ../audio/chip.js): one step = a 16th note, one bar = 16 steps,
// every channel of a song adds up to the same number of steps.
import { SONGS, SFX, tone, noise, seq, rep, arp, prog } from '../audio/chip.js';

// Bass builders: one bar per "A/B" or "A/B/C" group of notes, shaped by `bar`.
const bars = (groups, bar) => groups.split(' ').map((g) => bar(...g.split('/'))).join(' | ');
const rnd = (a, b) => a + Math.random() * (b - a);

export function addTimeMusic() {
  Object.assign(SONGS, {
    // Title theme: heroic D major march over a tick-tock clock, lifting through Bb and C back home. 16 bars.
    time_title: {
      bpm: 138,
      lead: `A4:2 D5 E5 F#5:6 E5:2 D5 | B5:4 A5:2 G5 D5:6 G5:2 | E5:2 A5 C#6:4 B5:2 A5 E5:4 | D6:6 A5:2 F#5 A5 D5 -:2 |
             F#5:2 B5 D6 C#6 B5:4 F#5 | D5:2 G5 B5 A5 G5:4 D5 | E5:2 G5 B5 D6:6 B5:2 G5 | A5:2 C#6 A5 E5 A5:4 -:4 |
             A4:2 D5 E5 F#5:6 E5:2 D5 | B5:4 A5:2 G5 D5:6 G5:2 | E5:2 A5 C#6:4 D6:2 C#6 A5:4 | B5:6 F#5:2 D5 F#5 B5:4 |
             Bb5:4 F5:2 Bb5 D6:4 Bb5:2 F5 | C6:4 G5:2 C6 E6:4 C6:2 G5 | D6:6 A5:2 F#5 A5 D6:4 | D6:2 A5 D6 A5 D5:4 -:4`,
      harm: prog(2, {
        D: 'F#5 A4 D5 A4', G: 'G5 B4 D5 B4', A: 'E5 A4 C#5 A4', Bm: 'F#5 B4 D5 B4',
        Em: 'G5 B4 E5 B4', Bb: 'F5 Bb4 D5 Bb4', C: 'G5 C5 E5 C5',
      }, 'D G A D Bm G Em A D G A Bm Bb C D D'),
      bass: prog(2, {
        D: 'D3 D3 A2 D3 D3 A2 D3 A2', G: 'G2 G2 D3 G2 G2 D3 G2 D3', A: 'A2 A2 E3 A2 A2 E3 A2 E3',
        Bm: 'B2 B2 F#3 B2 B2 F#3 B2 F#3', Em: 'E3 E3 B2 E3 E3 B2 E3 B2', Bb: 'Bb2 Bb2 F3 Bb2 Bb2 F3 Bb2 F3',
        C: 'C3 C3 G3 C3 C3 G3 C3 G3',
      }, 'D G A D Bm G Em A D G A Bm Bb C D D'),
      drum: rep('c-h-s-h-k-h-s-h-' + rep('k-h-s-h-k-k-s-h-', 2) + 'k-h-s-h-k-s-s-ss', 3)
        + 'c-h-s-h-k-k-s-h-' + rep('k-h-s-h-k-k-s-h-', 2) + 'k---h---k---ssss',
      mix: { harm: { w: 0.125, gate: 0.3, vol: 0.15 }, bass: { gate: 0.7 }, drum: { vol: 0.45 } },
    },
    // Home base on a peaceful day: cozy A major stroll, soft square lead over a rocking music-box harmony. 16 bars.
    base: {
      bpm: 100,
      lead: `C#5:4 E5:2 A5 F#5:4 E5 | C#5:4 F#5:2 A5 G#5:4 F#5 | D5:2 F#5 A5:4 B5:2 A5 F#5:4 | G#5:4 B5:2 G#5 E5:4 -:4 |
             C#5:4 E5:2 A5 C#6:4 B5:2 A5 | A5:4 F#5:2 A5 C#6:4 A5 | B5:3 C#6:1 B5:2 G#5 E5:4 G#5:2 B5 | A5:8 -:4 E5:2 A5 |
             F#5:2 A5 D6:4 C#6:2 A5 F#5:4 | E5:2 A5 C#6:4 B5:2 A5 E5:4 | D5:2 F#5 B5:4 A5:2 F#5 D5:4 | E5:2 G#5 B5 G#5 E5:4 -:2 E5 |
             F#5:3 A5:1 D6:4 A5:2 F#5 D5:4 | E5:3 G#5:1 C#6:4 G#5:2 E5 C#5:4 | D5:2 F#5 B5 D6 C#6:4 B5 | B5:2 G#5 E5 G#5 B5:4 -:4`,
      harm: prog(2, {
        A: 'A4 E5 C#5 E5', 'F#m': 'A4 F#5 C#5 F#5', D: 'A4 F#5 D5 F#5', E: 'G#4 E5 B4 E5',
        Bm: 'B4 F#5 D5 F#5', 'C#m': 'G#4 E5 C#5 E5',
      }, 'A F#m D E A F#m E A D A Bm E D C#m Bm E'),
      bass: prog(4, {
        A: 'A2 C#3 E3 C#3', 'F#m': 'F#2 A2 C#3 A2', D: 'D3 F#3 A3 F#3', E: 'E2 G#2 B2 G#2',
        Bm: 'B2 D3 F#3 D3', 'C#m': 'C#3 E3 G#3 E3',
      }, 'A F#m D E A F#m E A D A Bm E D C#m Bm E'),
      drum: rep(rep('k---h-h-s---h-h-', 3) + 'k---h-h-s---h-hh', 4),
      mix: { lead: { w: 0.5, gate: 0.9, vol: 0.28 }, harm: { w: 0.25, pluck: 1, vol: 0.12 }, bass: { gate: 0.85, vol: 0.38 }, drum: { vol: 0.25 } },
    },
    // The place between time periods: slow bells in D with a raised fourth (G sharp) that keeps floating
    // back to a darker B minor, a swinging pendulum harmony, a soft clock tick, long echoes. 16 bars.
    timehub: {
      bpm: 84,
      echo: 0.4,
      lead: `F#5:4 A5 D6:6 A5:2 | G#5:4 B5 E6:6 B5:2 | D6:4 A5 F#5 A5 | B5:8 -:2 F#5 B5 D6 |
             D6:6 B5:2 G5:4 B5 | C#6:6 A5:2 E5:4 A5 | B5:4 D6 F#5:6 B5:2 | G#5:8 -:4 E5:2 G#5 |
             D6:4 C#6:2 B5 F#5:8 | D6:4 B5:2 A5 G5:8 | F#5:2 A5 D6:4 E6 D6 | B5:6 G#5:2 E5:4 G#5 |
             F#5:4 B5 D6:6 B5:2 | G5:4 B5 D6:6 B5:2 | E5:4 G5 B5 E6 | C#6:6 A5:2 E5:4 -:4`,
      harm: prog(2, {
        D: 'D4 A4 F#5 A4', Ed: 'D4 B4 G#5 B4', E: 'E4 B4 G#5 B4', Bm: 'D4 B4 F#5 B4',
        G: 'D4 B4 G5 B4', A: 'C#4 A4 E5 A4', Em: 'E4 B4 G5 B4',
      }, 'D Ed D Bm G A Bm E Bm G D E Bm G Em A'),
      bass: 'D3:16 | D3:16 | D3:16 | B2:16 | G2:16 | A2:16 | B2:16 | E2:8 E3:8 | B2:16 | G2:16 | D3:16 | E2:16 | B2:16 | G2:16 | E2:16 | A2:12 A2:4',
      drum: rep('k---h---h---h---' + '----h---h---h-h-', 8),
      mix: { lead: { w: 'triangle', pluck: 1, vol: 0.42 }, harm: { w: 0.25, pluck: 1, vol: 0.1 }, bass: { gate: 1, vol: 0.34 }, drum: { vol: 0.16 } },
    },
    // Falling through the time tunnel: frantic A minor over a bass that sinks one small step every bar,
    // six-note arpeggios that tumble against the beat, a chromatic rush back to the start. 8 bars.
    wormhole: {
      bpm: 172,
      echo: 0.25,
      lead: `A5:3 C6 E6:2 C6:3 A5 E5:2 | G#5:3 C6 E6:2 C6:3 G#5 E5:2 | G5:3 C6 E6:2 C6:3 G5 E5:2 | F#5:3 A5 C6:2 E6:3 C6 A5:2 |
             F5:3 A5 C6:2 A5:3 F5 C5:2 | D5:3 F5 A5:2 D6:3 A5 F5:2 | E5:3 G#5 B5:2 E6:3 B5 G#5:2 |
             E5:1 F5 F#5 G5 G#5 A5 Bb5 B5 C6 C#6 D6 D#6 E6:2 -:2`,
      harm: prog(1, {
        Am: 'A4 C5 E5 A5 E5 C5', Ga: 'G#4 C5 E5 G#5 E5 C5', C: 'G4 C5 E5 G5 E5 C5', Fd: 'F#4 A4 C5 E5 C5 A4',
        F: 'F4 A4 C5 F5 C5 A4', Dm: 'D4 F4 A4 D5 A4 F4', E: 'E4 G#4 B4 E5 B4 G#4', E7: 'E4 G#4 B4 D5 B4 G#4',
      }, 'Am Ga C Fd F Dm E E7'),
      bass: prog(2, {
        Am: 'A2 A3', Ga: 'G#2 G#3', C: 'G2 G3', Fd: 'F#2 F#3', F: 'F2 F3', Dm: 'D2 D3', E: 'E2 E3', E7: 'E2 E3',
      }, 'Am Ga C Fd F Dm E E7'),
      drum: rep('k-hhs-hhkkhhs-hh', 7) + 'k-k-s-s-kkssssss',
      mix: { lead: { w: 0.25, gate: 0.8, vol: 0.28 }, harm: { w: 0.125, gate: 0.7, vol: 0.14 }, bass: { gate: 0.6, vol: 0.46 }, drum: { vol: 0.5 } },
    },
    // Prehistoric jungle: bold E minor pentatonic tune, low tuned drums in the bass that stomp on beats
    // one and three like big animals walking, kick drums as toms, a wooden offbeat pattern. 16 bars.
    dino: {
      bpm: 112,
      lead: `E5:4 B5 A5:2 G5 E5:4 | D5:2 E5 G5 A5 E5:6 -:2 | G5:4 D6 B5:2 A5 G5:4 | A5:2 B5 D6 B5 A5:6 -:2 |
             E5:4 B5 A5:2 G5 E5:4 | D5:2 E5 G5 A5 B5:6 -:2 | D6:4 B5:2 G5 A5:4 B5 | E6:4 D6:2 B5 A5:6 -:2 |
             E6:4 D6:2 B5 G5:4 E5 | D6:4 B5:2 A5 D5:4 A5 | B5:3 A5:1 G5:2 E5 G5 A5 B5:4 | E6:6 D6:2 B5:6 -:2 |
             E6:4 D6:2 B5 G5:4 E5 | A5:2 B5 D6:4 B5:2 A5 D5:4 | E5:2 G5 A5 B5 D6 B5 E6:4 | D6:6 A5:2 D5:4 -:4`,
      harm: prog(2, {
        Em: '- G4 B4 - G4 B4 E4 B4', G: '- G4 B4 - G4 B4 D4 B4', D: '- F#4 A4 - F#4 A4 D4 A4',
        A: '- A4 C#5 - A4 C#5 E4 C#5', C: '- G4 C5 - G4 C5 E4 C5',
      }, 'Em Em G D Em Em G A C D Em Em C D Em D'),
      bass: bars('E2/B2/E3 E2/B2/E3 G2/D3/G3 D2/A2/D3 E2/B2/E3 E2/B2/E3 G2/D3/G3 A2/E3/A3 C3/G2/C3 D2/A2/D3 E2/B2/E3 E2/B2/E3 C3/G2/C3 D2/A2/D3 E2/B2/E3 D2/A2/D3',
        (r, f, o) => `${r}:4 ${r}:2 ${f}:2 ${r}:4 ${f}:2 ${o}:1 ${f}:1`),
      drum: rep(rep('k-h-k-khk-h-k-kk', 3) + 'k-h-k-khk-kkskss', 4),
      mix: { lead: { gate: 0.9, vol: 0.3 }, harm: { w: 0.5, pluck: 1, vol: 0.13 }, bass: { pluck: 1, vol: 0.55 }, drum: { vol: 0.5 } },
    },
    // Around the cave fire: a small plucked lyre in warm F major pentatonic, slow broken chords,
    // soft hand drums (dum, tek, tek, dum, tek), a little cave echo. 16 bars.
    cave: {
      bpm: 84,
      echo: 0.3,
      lead: `A5:4 C6:2 A5 F5:4 C5 | D5:2 F5 A5:4 G5:2 F5 D5:4 | D5:2 F5 G5 F5 D5:4 F5 | G5:2 A5 C6:4 G5:6 -:2 |
             A5:4 C6:2 A5 F5:4 A5 | D6:4 C6:2 A5 F5:4 D5 | F5:2 D5 F5 G5 A5:4 G5 | F5:8 -:2 C5 F5 A5 |
             D6:4 A5:2 D6 C6:4 A5 | C6:4 A5:2 C6 A5:4 G5 | D5:2 F5 G5 A5 F5:4 D5 | G5:2 A5 C6 D6 C6:6 -:2 |
             D6:4 A5:2 D6 C6:4 A5 | C6:4 A5:2 G5 A5:8 | D5:2 F5 G5 F5 D5:4 F5 | G5:2 A5 C6:4 G5 -:4`,
      harm: prog(4, { F: 'F4 C5 A4 C5', Dm: 'D4 A4 F4 A4', Bb: 'D4 Bb4 F4 Bb4', C: 'E4 C5 G4 C5', Am: 'E4 C5 A4 C5' },
        'F Dm Bb C F Dm Bb F Dm Am Bb C Dm Am Bb C'),
      bass: bars('F2/C3 D3/A2 Bb2/F3 C3/G2 F2/C3 D3/A2 Bb2/F3 F2/C3 D3/A2 A2/E3 Bb2/F3 C3/G2 D3/A2 A2/E3 Bb2/F3 C3/G2',
        (a, b) => `${a}:8 ${b}:4 ${a}:4`),
      drum: rep(rep('k-h---h-k---h---', 3) + 'k-h---h-k---h-hh', 4),
      mix: { lead: { w: 0.5, pluck: 1, vol: 0.28 }, harm: { w: 'triangle', pluck: 1, vol: 0.2 }, bass: { gate: 1, vol: 0.36 }, drum: { vol: 0.22 } },
    },
    // T. rex boss fight: fast F minor with a menacing G flat chord, long heavy bass notes that land with a
    // double kick like two giant feet, a hammering harmony with a held bottom note, jabbing lead. 16 bars.
    trex: {
      bpm: 176,
      lead: `F5:2 -:2 F5 Ab5 C6:4 Bb5:2 Ab5 | G5:2 Ab5 G5 F5 C5:4 -:2 C5 | Db5:2 -:2 Db5 Gb5 Bb5:4 Ab5:2 Gb5 | F5:2 Ab5 C6 Ab5 F5:4 -:4 |
             F5:2 -:2 F5 Ab5 C6:4 Db6:2 C6 | Eb6:4 C6:2 Ab5 F5:4 Ab5 | Gb5:2 Bb5 Db6:4 Bb5:2 Gb5 Db6 Bb5 | C6:3 Bb5:1 G5:2 E5 G5 Bb5 C6:4 |
             Db6:4 Ab5:2 F5 Ab5:4 Db6 | Eb6:4 Bb5:2 G5 Bb5:4 Eb6 | C6:2 Ab5 F5 Ab5 C6 Eb6 C6:4 | Ab5:2 -:2 Ab5 G5 F5:4 -:2 C5 |
             Db5:2 F5 Ab5 Db6 C6 Ab5 F5:4 | Eb5:2 G5 Bb5 Eb6 Db6 Bb5 G5:4 | C6:2 -:2 C6 Bb5 G5 E5 G5:4 | E5:2 G5 Bb5 Db6 C6 -:2 C6 -:2`,
      harm: prog(1, {
        Fm: 'F4 C5 F4 Ab4', Gb: 'Gb4 Db5 Gb4 Bb4', C: 'G4 C5 G4 E4 G4 C5 G4 Bb4', Db: 'F4 Db5 F4 Ab4', Eb: 'G4 Eb5 G4 Bb4',
      }, 'Fm Fm Gb Fm Fm Fm Gb C Db Eb Fm Fm Db Eb C C'),
      bass: bars('F2/Ab2 F2/G2 Gb2/E2 F2/C3 F2/Ab2 F2/G2 Gb2/Bb2 C3/C3 Db3/D3 Eb3/Eb3 F2/Ab2 F2/C3 Db3/D3 Eb3/Db3 C3/C3 C3/E2',
        (r, x) => `${r}:2 ${r}:6 ${r}:2 ${r}:4 ${x}:2`),
      drum: rep('c-k-s-h-k-k-s-hh' + rep('k-k-s-h-k-k-s-hh', 2) + 'k-k-s-s-kkkkssss', 4),
      mix: { lead: { vol: 0.32, gate: 0.85 }, harm: { vol: 0.14, gate: 0.6 }, bass: { vol: 0.56, gate: 0.9 }, drum: { vol: 0.65 } },
    },
    // The happy present: the home-base tune's first notes, now quick and bouncy in bright A major,
    // with a skipping bass and sparkling harmony. 16 bars.
    peace: {
      bpm: 132,
      lead: `C#5:2 E5 A5 F#5:1 A5 E5:4 C#5:2 E5 | F#5:2 A5 D6 B5:1 D6 A5:4 F#5:2 A5 | C#6:2 A5 E5 A5 C#6 E6 C#6 A5 | B5:3 G#5:1 E5:2 G#5 B5:4 -:2 E5 |
             C#5:2 E5 A5 F#5:1 A5 E5:4 A5:2 C#6 | D6:2 B5 A5 F#5 D5 F#5 A5 D6 | B5:2 -:1 B5 G#5:2 B5 E6 D6 B5 G#5 | A5:4 -:2 E5 A5 C#6 A5:4 |
             F#5:2 A5 C#6:4 B5:2 A5 F#5:4 | F#5:2 A5 D6:4 C#6:2 B5 A5:4 | E5:2 A5 C#6 E6 C#6 A5 E5:4 | G#5:2 B5 E6:4 -:2 B5 G#5 E5 |
             D6:3 B5:1 A5:2 F#5 A5 B5 D6:4 | E6:3 C#6:1 B5:2 G#5 B5 C#6 E6:4 | E6:2 C#6 A5 E5 A5 C#6 A5:4 | B5:2 G#5 E5 G#5 B5 E5 -:4`,
      harm: prog(1, { A: 'A4 C#5 E5 C#5', D: 'A4 D5 F#5 D5', E: 'G#4 B4 E5 B4', 'F#m': 'A4 C#5 F#5 C#5' },
        'A D A E A D E A F#m D A E D E A E'),
      bass: prog(2, { A: 'A2 E3 A3 E3', D: 'D3 A3 F#3 A3', E: 'E2 B2 E3 B2', 'F#m': 'F#2 C#3 F#3 C#3' },
        'A D A E A D E A F#m D A E D E A E'),
      drum: rep('c-h-s-hhk-k-s-h-' + rep('k-h-s-hhk-k-s-h-', 2) + 'k-h-s-hhk-k-s-hh' + rep('k-h-s-hhk-k-s-h-', 3) + 'k-h-s-hhk-s-s-ss', 2),
      mix: { lead: { w: 0.5, gate: 0.7, vol: 0.3 }, harm: { w: 0.25, pluck: 1, vol: 0.1 }, bass: { gate: 0.6, vol: 0.44 }, drum: { vol: 0.4 } },
    },
  });

  Object.assign(SFX, {
    hiss: (t, o) => { // T. rex: a long breathy hiss that swells and fades, a throaty rattle, a very low rumble, ~1.2 s
      noise(o, t, 1.2, 0.3, 'bandpass', 3400, { to: 2300, q: 0.8, a: 0.45 });
      noise(o, t, 1.2, 0.14, 'highpass', 6000, { a: 0.5 });
      for (let i = 0; i < 13; i++) {
        noise(o, t + 0.12 + i * 0.075, 0.07, 0.05 + 0.13 * Math.sin((Math.PI * (i + 1)) / 14), 'bandpass', rnd(1500, 2600), { q: 2.5 });
      }
      tone(o, 'sine', 48, t, 1.2, 0.38, { to: 40, a: 0.3 });
      tone(o, 'triangle', 64, t, 1.15, 0.12, { to: 50, a: 0.35 });
    },
    chirp: (t, o) => { // little raptor: a rough squawk that flips up and falls, ~0.24 s
      tone(o, 'sawtooth', 1500, t, 0.07, 0.18, { to: 2600 });
      tone(o, 'sawtooth', 2600, t + 0.07, 0.16, 0.18, { to: 1150 });
      tone(o, 0.125, 770, t, 0.07, 0.1, { to: 1330 });
      tone(o, 0.125, 1330, t + 0.07, 0.16, 0.1, { to: 590 });
      noise(o, t, 0.22, 0.12, 'bandpass', 2800, { q: 2 });
    },
    plink: (t, o) => { // time machine button: one clean glassy note, ~0.3 s
      tone(o, 'sine', 1760, t, 0.3, 0.4, { pluck: 1 });
      tone(o, 'sine', 3520, t, 0.14, 0.12, { pluck: 1 });
      tone(o, 'sine', 4858, t, 0.07, 0.06, { pluck: 1 });
    },
    timewarp: (t, o) => { // vanishing into time: bells climbing a whole-tone ladder faster and faster, then a soft pop, ~1.45 s
      noise(o, t, 1.34, 0.14, 'bandpass', 500, { to: 6000, q: 2, a: 0.6 });
      tone(o, 'sine', 200, t, 1.34, 0.16, { to: 1600, a: 0.3 });
      let x = 0;
      let gap = 0.18;
      for (let i = 0; x < 1.3; i++) {
        const f = 440 * 2 ** (i / 6);
        tone(o, 'sine', f, t + x, 0.16, 0.2, { pluck: 1 });
        tone(o, 'triangle', f * 2, t + x + 0.01, 0.12, 0.06, { pluck: 1 });
        x += gap;
        gap = Math.max(0.022, gap * 0.87);
      }
      tone(o, 'sine', 520, t + 1.36, 0.09, 0.4, { to: 140, pluck: 1 });
      noise(o, t + 1.36, 0.05, 0.14, 'lowpass', 1800);
    },
    kinnor: (t, o) => { // gentle upward lyre strum, six strings, ~0.6 s
      const strings = [349, 440, 523, 587, 698, 880];
      seq(o, t, 'triangle', strings, 0.055, 0.32, 0.3, { pluck: 1 });
      seq(o, t, 0.25, strings, 0.055, 0.07, 0.05, { pluck: 1 });
    },
    magma: (t, o) => { // thick bubbling blob shot, ~0.3 s
      noise(o, t, 0.28, 0.25, 'lowpass', 700, { to: 250 });
      tone(o, 'sine', 140, t, 0.1, 0.5, { to: 320 });
      tone(o, 'sine', 110, t + 0.08, 0.1, 0.45, { to: 260 });
      tone(o, 'sine', 180, t + 0.17, 0.12, 0.42, { to: 90 });
      tone(o, 'triangle', 70, t, 0.28, 0.2, { to: 55 });
    },
    amber: (t, o) => { // gloopy and sticky: a note that sags, springs back and snaps off, ~0.3 s
      tone(o, 'sine', 520, t, 0.12, 0.38, { to: 190 });
      tone(o, 'sine', 190, t + 0.11, 0.09, 0.38, { to: 640 });
      noise(o, t + 0.02, 0.2, 0.2, 'bandpass', 700, { to: 1500, q: 5, a: 0.04 });
      tone(o, 'triangle', 900, t + 0.22, 0.07, 0.2, { to: 380, pluck: 1 });
    },
    charm: (t, o) => { // two soft sweet notes, ~0.25 s
      tone(o, 'sine', 1047, t, 0.11, 0.3, { pluck: 1 });
      tone(o, 'sine', 1319, t + 0.09, 0.16, 0.3, { pluck: 1 });
      tone(o, 'triangle', 2637, t + 0.09, 0.12, 0.06, { pluck: 1 });
    },
    blaster: (t, o) => { // toy ray "pew", ~0.17 s
      tone(o, 'triangle', 2400, t, 0.17, 0.4, { to: 500 });
      tone(o, 0.5, 1200, t, 0.17, 0.09, { to: 250 });
    },
    thud: (t, o) => { // one enormous footstep, ~0.5 s
      tone(o, 'sine', 110, t, 0.5, 0.75, { to: 30, pluck: 1 });
      tone(o, 'triangle', 70, t, 0.3, 0.4, { to: 36, pluck: 1 });
      noise(o, t, 0.4, 0.5, 'lowpass', 420, { to: 90 });
      noise(o, t, 0.05, 0.22, 'bandpass', 900);
      noise(o, t + 0.12, 0.36, 0.2, 'lowpass', 200);
    },
    buy: (t, o) => { // coins: a cheerful two-note "ka-ching", ~0.3 s
      tone(o, 0.25, 1047, t, 0.06, 0.22);
      tone(o, 0.25, 1568, t + 0.07, 0.23, 0.22, { pluck: 1 });
      tone(o, 'triangle', 3136, t + 0.07, 0.2, 0.1, { pluck: 1 });
      noise(o, t + 0.07, 0.03, 0.1, 'highpass', 7000);
    },
    munch: (t, o) => { // three crunchy bites, ~0.33 s
      for (let i = 0; i < 3; i++) {
        const b = t + i * 0.12;
        noise(o, b, 0.07, 0.4, 'bandpass', rnd(1400, 2400), { q: 1.5 });
        noise(o, b + 0.02, 0.05, 0.22, 'highpass', 3500);
        tone(o, 'sine', 300, b, 0.06, 0.2, { to: 140 });
      }
    },
    nope: (t, o) => { // "can't do that": two soft low beeps, ~0.2 s
      tone(o, 0.5, 196, t, 0.08, 0.2);
      tone(o, 0.5, 165, t + 0.1, 0.1, 0.2);
    },
    translate: (t, o) => { // computer chatter: five quick blips, different every time, ~0.37 s
      const pool = [880, 988, 1175, 1319, 1568, 1760];
      for (let i = 0; i < 5; i++) tone(o, 0.5, pool[Math.floor(Math.random() * pool.length)], t + i * 0.075, 0.05, 0.16);
    },
    snore: (t, o) => { // sleepy snore: a low rattling breath in, a soft whistling breath out, ~0.8 s
      for (let i = 0; i < 10; i++) {
        tone(o, 'sawtooth', 62 + i * 3, t + i * 0.048, 0.042, 0.08 + 0.16 * Math.sin((Math.PI * (i + 1)) / 11));
      }
      noise(o, t, 0.5, 0.22, 'bandpass', 320, { to: 480, q: 2, a: 0.25 });
      tone(o, 'sine', 56, t, 0.5, 0.3, { to: 70, a: 0.2 });
      noise(o, t + 0.5, 0.3, 0.14, 'bandpass', 1200, { to: 600, q: 1, a: 0.08 });
      tone(o, 'sine', 620, t + 0.52, 0.26, 0.07, { to: 380, a: 0.05 });
    },
  });
}
