// music.js - songs and sound effects for Team Justice: Above the Clouds (all original).
// Call addSkyMusic() once before playing: it adds the songs to SONGS and the effects to SFX in chip.js.
// Song format (see the top of ../audio/chip.js): one step = a 16th note, one bar = 16 steps,
// every channel of a song adds up to the same number of steps.
// This game looks smooth, so the songs lean on the softest voices chip.js has: triangle and half-duty
// (0.5) pulse leads with a little attack, plucked harp-like harmonies, long bass notes, quiet drums.
import { SONGS, SFX, tone, noise, seq, rep, prog } from '../audio/chip.js';

// Bass builder: one bar per "A/B" or "A/B/C" group of notes, shaped by `bar`.
const bars = (groups, bar) => groups.split(' ').map((g) => bar(...g.split('/'))).join(' | ');

// The "flying" tune shared by the title and the happy ending: a long note that lifts up a sixth and
// keeps climbing (B flat major).
const FLY_TUNE = 'D5:6 F5:2 Bb5:8 | G5:6 Bb5:2 Eb6:4 D6:2 Bb5:2 | D6:6 Bb5:2 G5:4 Bb5:2 D6:2';

export function addSkyMusic() {
  Object.assign(SONGS, {
    // Title theme: soaring B flat major, long lifting notes over rolling harp chords, and a bright
    // A flat chord near the end that swings back home like a jet banking into the sun. 16 bars.
    sky_title: {
      bpm: 126,
      lead: `${FLY_TUNE} | C6:8 A5:4 F5:2 A5:2 |
             D5:6 F5:2 Bb5:6 D6:2 | Eb6:6 D6:2 Bb5:4 G5:4 | G5:2 C6:2 Eb6:4 D6:2 C6:2 G5:4 | A5:4 C6:4 F6:6 -:2 |
             G6:6 F6:2 D6:4 Bb5:4 | G5:2 Bb5:2 Eb6:6 D6:2 Bb5:4 | F6:6 D6:2 Bb5:4 F5:4 | A5:2 C6:2 F6:4 Eb6:2 C6:2 A5:4 |
             Bb5:3 C6:1 D6:2 Eb6:2 G6:6 Eb6:2 | A6:6 F6:2 C6:4 F6:4 | Eb6:2 Ab6:2 C7:4 Bb6:2 Ab6:2 Eb6:4 | Bb6:8 F6:2 D6:2 Bb5:2 -:2`,
      harm: prog(2, {
        Bb: 'Bb3 F4 Bb4 D5 F5 D5 Bb4 F4', Eb: 'Eb4 G4 Bb4 Eb5 G5 Eb5 Bb4 G4', Gm: 'G3 D4 G4 Bb4 D5 Bb4 G4 D4',
        F: 'F3 C4 F4 A4 C5 A4 F4 C4', Cm: 'C4 G4 C5 Eb5 G5 Eb5 C5 G4', Ab: 'Ab3 Eb4 Ab4 C5 Eb5 C5 Ab4 Eb4',
      }, 'Bb Eb Gm F Bb Eb Cm F Gm Eb Bb F Eb F Ab Bb'),
      bass: bars('Bb2/F3 Eb3/Bb2 G2/D3 F2/C3 Bb2/F3 Eb3/Bb2 C3/G2 F2/C3 G2/D3 Eb3/Bb2 Bb2/F3 F2/C3 Eb3/Bb2 F2/C3 Ab2/Eb3 Bb2/F3',
        (r, f) => `${r}:6 ${r}:2 ${f}:4 ${r}:2 ${f}:2`),
      drum: 'c-h-s-h-k-khs-h-' + rep('k-h-s-h-k-khs-h-', 2) + 'k-h-s-h-k-s-s-ss'
        + rep(rep('k-h-s-h-k-khs-h-', 3) + 'k-h-s-h-k-s-s-ss', 2)
        + rep('k-h-s-h-k-khs-h-', 3) + 'k---h---s-s-ssss',
      mix: { lead: { w: 0.5, gate: 0.95, vol: 0.25, a: 0.02 }, harm: { w: 'triangle', pluck: 1, vol: 0.2 }, bass: { gate: 0.9, vol: 0.4 }, drum: { vol: 0.3 } },
    },
    // The hangar and the first look at the new jet: bouncy F major, short hopping notes, little runs that
    // creep up by half steps like someone peeking under a cover, and a surprise G chord. 12 bars.
    sky_hangar: {
      bpm: 116,
      lead: `F5:2 -:1 A5:1 C6:2 A5:2 -:2 F5:2 G5:2 A5:2 | D5:2 -:1 F5:1 A5:2 F5:2 -:2 D5:2 E5:2 F5:2 | Bb5:3 A5:1 G5:2 F5:2 D5:2 F5:2 Bb5:4 | G5:2 E5:2 C5:2 E5:2 G5:1 A5:1 Bb5:1 B5:1 C6:2 -:2 |
             F5:2 -:1 A5:1 C6:2 A5:2 -:2 C6:2 D6:2 C6:2 | D6:2 -:1 A5:1 F5:2 A5:2 -:2 D5:2 F5:2 A5:2 | B5:3 A5:1 G5:2 D5:2 G5:2 B5:2 D6:4 | C6:4 G5:2 E5:2 C5:2 E5:1 G5:1 C6:2 -:2 |
             Bb5:2 -:2 D6:1 Bb5:1 F5:2 -:2 D5:2 F5:2 Bb5:2 | A5:2 -:2 C6:1 A5:1 E5:2 -:2 C5:2 E5:2 A5:2 | G5:2 -:2 Bb5:1 G5:1 D5:2 -:2 G5:2 Bb5:2 D6:2 | C6:2 Bb5:2 G5:2 E5:2 C5:1 D5:1 E5:1 G5:1 C6:2 -:2`,
      harm: prog(2, {
        F: '- C5 A4 C5 - C5 A4 C5', Dm: '- D5 A4 D5 - D5 A4 D5', Bb: '- D5 Bb4 D5 - D5 Bb4 D5', C: '- C5 G4 C5 - E5 G4 C5',
        G: '- D5 B4 D5 - D5 B4 D5', Am: '- C5 A4 C5 - E5 A4 C5', Gm: '- D5 Bb4 D5 - D5 Bb4 D5',
      }, 'F Dm Bb C F Dm G C Bb Am Gm C'),
      bass: bars('F2/C3 D3/A2 Bb2/F3 C3/G2 F2/C3 D3/A2 G2/D3 C3/G2 Bb2/F3 A2/E3 G2/D3 C3/G2',
        (r, f) => `${r}:2 -:2 ${f}:2 -:2 ${r}:2 ${r}:2 ${f}:2 -:2`),
      drum: rep(rep('k--hs-h-k-khs-h-', 3) + 'k--hs-h-k-s-s-hh', 3),
      mix: { lead: { w: 0.5, gate: 0.65, vol: 0.26 }, harm: { w: 'triangle', pluck: 1, vol: 0.2 }, bass: { gate: 0.7, vol: 0.42 }, drum: { vol: 0.28 } },
    },
    // Inside the jet when all is well: cosy D major with soft seventh chords, a lazy tune that leans
    // back off the beat, a rocking bass and brushed drums. 12 bars.
    sky_jet: {
      bpm: 92,
      echo: 0.15,
      lead: `F#5:4 A5:2 C#6:4 A5:2 F#5:4 | D5:4 F#5:2 A5:4 F#5:2 D5:4 | B5:3 A5:1 G5:2 D5:2 F#5:4 G5:2 B5:2 | A5:6 E5:2 C#5:4 -:4 |
             F#5:4 A5:2 C#6:4 D6:2 A5:4 | B5:4 D6:2 F#6:4 D6:2 B5:4 | G5:3 B5:1 D6:2 E6:2 D6:4 B5:2 G5:2 | A5:4 C#6:2 E6:6 -:4 |
             D6:2 B5:2 G5:2 B5:2 F#6:4 D6:4 | C#6:2 A5:2 F#5:2 A5:2 E6:4 C#6:4 | B5:2 G5:2 E5:2 G5:2 D6:4 B5:2 G5:2 | A5:4 E5:2 C#5:2 E5:2 A5:2 -:4`,
      harm: prog(2, {
        Dmaj7: 'F#4 A4 C#5 A4', Bm7: 'F#4 A4 D5 A4', Gmaj7: 'F#4 B4 D5 B4', A: 'E4 A4 C#5 A4',
        Em7: 'G4 B4 D5 B4', 'F#m7': 'E4 A4 C#5 A4',
      }, 'Dmaj7 Bm7 Gmaj7 A Dmaj7 Bm7 Em7 A Gmaj7 F#m7 Em7 A'),
      bass: bars('D3/A2 B2/F#3 G2/D3 A2/E3 D3/A2 B2/F#3 E3/B2 A2/E3 G2/D3 F#2/C#3 E3/B2 A2/E3',
        (r, f) => `${r}:3 ${r}:3 ${f}:2 -:2 ${r}:2 ${f}:2 ${r}:2`),
      drum: rep(rep('k--h--k-s--h-kh-', 3) + 'k--h--k-s--h-khh', 3),
      mix: { lead: { w: 'triangle', gate: 0.95, vol: 0.44, a: 0.02 }, harm: { w: 0.5, pluck: 1, vol: 0.1 }, bass: { gate: 0.85, vol: 0.38 }, drum: { vol: 0.22 } },
    },
    // Flying through open sky: fast G major, a big wide tune you can sing, rippling chords and a bass
    // that never stops running. The second half is the chorus: it starts on C and climbs. 16 bars.
    sky_fly: {
      bpm: 150,
      lead: `D5:4 G5:4 B5:6 A5:2 | A5:6 F#5:2 D5:4 F#5:2 A5:2 | B5:4 G5:4 E5:6 G5:2 | G5:6 E5:2 C5:2 E5:2 G5:2 C6:2 |
             D6:4 B5:4 G5:6 B5:2 | A5:6 D6:2 F#6:4 E6:2 D6:2 | E6:6 D6:2 C6:4 G5:4 | A5:2 B5:2 C6:2 D6:6 -:2 D6:2 |
             E6:4 E6:2 D6:2 C6:4 G5:2 C6:2 | D6:4 D6:2 C6:2 A5:4 F#5:2 A5:2 | B5:4 D6:2 F#6:6 D6:2 B5:2 | G6:6 E6:2 B5:4 E6:4 |
             E6:4 E6:2 D6:2 C6:4 E6:2 G6:2 | F#6:4 F#6:2 E6:2 D6:4 A5:2 D6:2 | G6:8 D6:2 B5:2 G5:2 B5:2 | A5:2 D6:2 F#6:4 A6:4 -:4`,
      harm: prog(1, { G: 'G4 B4 D5 B4', D: 'F#4 A4 D5 A4', Em: 'G4 B4 E5 B4', C: 'G4 C5 E5 C5', Bm: 'F#4 B4 D5 B4' },
        'G D Em C G D C D C D Bm Em C D G D'),
      bass: prog(2, {
        G: 'G2 G2 G3 G2 G2 G2 D3 G2', D: 'D3 D3 A3 D3 D3 D3 A2 D3', Em: 'E3 E3 B3 E3 E3 E3 B2 E3',
        C: 'C3 C3 G3 C3 C3 C3 G2 C3', Bm: 'B2 B2 F#3 B2 B2 B2 F#3 B2',
      }, 'G D Em C G D C D C D Bm Em C D G D'),
      drum: 'c-h-s-h-k-k-s-h-' + rep('k-h-s-h-k-k-s-h-', 6) + 'k-h-s-h-k-s-s-ss'
        + 'c-h-s-hhk-k-s-h-' + rep('k-h-s-hhk-k-s-h-', 6) + 'k-k-s-k-s-s-ssss',
      mix: { lead: { w: 0.5, gate: 0.92, vol: 0.27, a: 0.012 }, harm: { w: 0.5, gate: 0.6, vol: 0.09 }, bass: { gate: 0.7, vol: 0.44 }, drum: { vol: 0.36 } },
    },
    // Something broke on the jet, hurry and fix it: a two-note alarm that keeps blinking high-high-low-low
    // in the harmony under a quick A minor tune full of little runs. Urgent, but grinning. 8 bars.
    sky_alarm: {
      bpm: 152,
      lead: `A5:2 C6:2 E6:2 C6:2 A5:1 B5:1 C6:2 E6:4 | D6:2 C6:2 B5:2 A5:2 G#5:1 A5:1 B5:2 E5:4 | F5:2 A5:2 C6:2 A5:2 F5:1 G5:1 A5:2 C6:4 | B5:2 G#5:2 E5:2 G#5:2 B5:1 C6:1 D6:2 E6:2 -:2 |
             A5:2 C6:2 E6:2 A6:2 G6:1 E6:1 C6:2 E6:4 | F6:2 D6:2 A5:2 D6:2 F6:1 E6:1 D6:2 A5:4 | C6:2 A5:2 F5:2 A5:2 C6:1 D6:1 C6:2 A5:2 F5:2 | E5:2 G#5:2 B5:2 E6:2 D6:2 B5:2 G#5:2 E5:2`,
      harm: prog(1, { Am: 'A5 - A5 - E5 - E5 -', F: 'A5 - A5 - F5 - F5 -', Dm: 'A5 - A5 - D5 - D5 -', E: 'G#5 - G#5 - E5 - E5 -' },
        'Am Am F E Am Dm F E'),
      bass: prog(2, { Am: 'A2 A2 A3 A2', F: 'F2 F2 F3 F2', Dm: 'D3 D3 A2 D3', E: 'E2 E2 E3 E2' }, 'Am Am F E Am Dm F E'),
      drum: rep(rep('k-hhs-hhk-hhs-hh', 3) + 'k-hhs-hhk-s-ssss', 2),
      mix: { lead: { w: 0.5, gate: 0.75, vol: 0.26 }, harm: { w: 0.5, gate: 0.9, vol: 0.12 }, bass: { gate: 0.6, vol: 0.44 }, drum: { vol: 0.36 } },
    },
    // The golden village on the clouds: very slow E major, a calm singing tune of long notes, glassy
    // arpeggios shimmering high above it, deep held bass, long echoes, almost no drums. 16 bars.
    sky_village: {
      bpm: 76,
      echo: 0.45,
      lead: `G#5:8 B5:4 G#5:4 | C#6:8 A5:4 E5:4 | G#5:6 E5:2 C#5:8 | D#5:4 F#5:4 B5:6 -:2 |
             C#6:8 E6:4 C#6:4 | B5:8 D#6:4 B5:4 | A5:6 C#6:2 F#5:8 | F#5:4 B5:4 D#6:6 -:2 |
             E6:8 B5:4 G#5:4 | A5:4 C#6:4 E6:8 | G#6:8 E6:4 C#6:4 | D#6:6 B5:2 F#5:8 |
             A5:4 C#6:4 E6:4 C#6:4 | B5:4 D#6:4 F#6:4 D#6:4 | E6:12 B5:4 | G#5:8 E5:4 -:4`,
      harm: prog(1, {
        Emaj7: 'E5 G#5 B5 D#6 G#6 D#6 B5 G#5', Amaj7: 'E5 A5 C#6 E6 G#6 E6 C#6 A5', 'C#m7': 'E5 G#5 B5 C#6 G#6 C#6 B5 G#5',
        B: 'D#5 F#5 B5 D#6 F#6 D#6 B5 F#5', 'G#m7': 'D#5 F#5 B5 D#6 G#6 D#6 B5 F#5', 'F#m7': 'C#5 E5 A5 C#6 F#6 C#6 A5 E5',
        A: 'C#5 E5 A5 C#6 E6 C#6 A5 E5', E: 'B4 E5 G#5 B5 E6 B5 G#5 E5',
      }, 'Emaj7 Amaj7 C#m7 B Amaj7 G#m7 F#m7 B Emaj7 Amaj7 C#m7 B A B E E'),
      bass: bars('E3/B2 A2/E3 C#3/G#2 B2/F#3 A2/E3 G#2/D#3 F#2/C#3 B2/F#3 E3/B2 A2/E3 C#3/G#2 B2/F#3 A2/E3 B2/F#3 E3/B2 E2/B2',
        (r, f) => `${r}:12 ${f}:4`),
      drum: rep('k-------h-------', 16),
      mix: { lead: { w: 'triangle', gate: 1, vol: 0.44, a: 0.06 }, harm: { w: 0.5, pluck: 1, vol: 0.08 }, bass: { gate: 1, vol: 0.32 }, drum: { vol: 0.1 } },
    },
    // Lord Mayhem's storm fortress: tiptoeing G minor, a tune that waits a beat before it creeps in, a bass
    // that keeps slipping down a half step and back, and a gloomy A flat chord. Sneaky, not scary. 12 bars.
    sky_storm: {
      bpm: 108,
      echo: 0.2,
      lead: `-:2 G5:1 -:1 Bb5:2 A5:2 G5:2 -:2 D5:2 F#5:2 | G5:4 -:2 D5:1 Eb5:1 D5:2 Bb4:2 G4:4 | -:2 G5:1 -:1 Bb5:2 A5:2 G5:2 -:2 Eb5:2 G5:2 | F#5:4 -:2 A5:1 Bb5:1 A5:2 F#5:2 D5:4 |
             -:2 Bb5:1 -:1 D6:2 C6:2 Bb5:2 -:2 G5:2 A5:2 | Bb5:4 -:2 A5:1 Bb5:1 A5:2 G5:2 D5:4 | -:2 C6:1 -:1 Eb6:2 D6:2 C6:2 -:2 G5:2 C6:2 | D6:3 C6:1 A5:2 F#5:2 D5:2 F#5:2 A5:2 -:2 |
             Eb6:6 D6:2 Bb5:4 G5:4 | Eb6:6 C6:2 Ab5:4 C6:4 | G5:2 -:1 G5:1 C6:2 Eb6:2 D6:2 C6:2 G5:2 Eb5:2 | D5:2 -:2 F#5:2 -:2 A5:1 Bb5:1 A5:1 F#5:1 D5:2 -:2`,
      harm: prog(2, {
        Gm: '- - Bb4 - - D5 - Bb4', Eb: '- - Bb4 - - Eb5 - Bb4', D: '- - A4 - - D5 - C5',
        Cm: '- - C5 - - Eb5 - C5', Ab: '- - C5 - - Eb5 - Ab4',
      }, 'Gm Gm Eb D Gm Gm Cm D Eb Ab Cm D'),
      bass: prog(2, {
        Gm: 'G2 - D3 G2 - F#2 G2 -', Eb: 'Eb3 - Bb2 Eb3 - D3 Eb3 -', D: 'D3 - A2 D3 - C#3 D3 -',
        Cm: 'C3 - G2 C3 - B2 C3 -', Ab: 'Ab2 - Eb3 Ab2 - G2 Ab2 -',
      }, 'Gm Gm Eb D Gm Gm Cm D Eb Ab Cm D'),
      drum: rep(rep('k--h--h-s--h-h--', 3) + 'k--h--h-s--h-hkk', 3),
      mix: { lead: { w: 0.5, gate: 0.7, vol: 0.25 }, harm: { w: 0.25, gate: 0.4, vol: 0.12 }, bass: { gate: 0.65, vol: 0.46 }, drum: { vol: 0.28 } },
    },
    // The battle with Lord Mayhem: fast D minor, a cheeky tune that stamps on one note three times and
    // then sticks its tongue out with a half-step wiggle, a pounding bass and a tantrum at the end. 12 bars.
    sky_mayhem: {
      bpm: 164,
      lead: `D5:2 D5:1 D5:1 F5:2 D5:2 A5:2 G#5:1 A5:1 F5:2 D5:2 | D5:2 D5:1 D5:1 F5:2 A5:2 D6:4 C6:2 A5:2 | Bb5:2 Bb5:1 Bb5:1 D6:2 Bb5:2 F6:2 E6:1 F6:1 D6:2 Bb5:2 | A5:2 C#6:2 E6:2 C#6:2 A5:1 A5:1 A5:2 E5:4 |
             D6:2 D6:1 D6:1 F6:2 D6:2 A6:2 G#6:1 A6:1 F6:2 D6:2 | A5:2 D6:2 F6:2 A6:4 G6:2 F6:2 D6:2 | G5:2 Bb5:2 D6:2 G6:4 F6:2 D6:2 Bb5:2 | A5:1 A5:1 C#6:2 E6:2 A6:2 G6:2 E6:2 C#6:2 -:2 |
             F6:3 D6:3 Bb5:2 F6:3 D6:3 Bb5:2 | G6:3 E6:3 C6:2 G6:3 E6:3 C6:2 | A6:2 F6:2 D6:2 A5:2 D6:2 F6:2 A6:4 | A6:2 -:2 G6:2 -:2 E6:1 E6:1 E6:1 E6:1 C#6:1 C#6:1 C#6:1 C#6:1`,
      harm: prog(1, { Dm: 'D4 F4 A4 F4', Bb: 'D4 F4 Bb4 F4', A: 'C#4 E4 A4 E4', Gm: 'D4 G4 Bb4 G4', C: 'E4 G4 C5 G4' },
        'Dm Dm Bb A Dm Dm Gm A Bb C Dm A'),
      bass: prog(2, {
        Dm: 'D3 D3 A2 D3 D3 A2 D3 F3', Bb: 'Bb2 Bb2 F3 Bb2 Bb2 F3 Bb2 D3', A: 'A2 A2 E3 A2 A2 E3 A2 C#3',
        Gm: 'G2 G2 D3 G2 G2 D3 G2 Bb2', C: 'C3 C3 G2 C3 C3 G2 C3 E3',
      }, 'Dm Dm Bb A Dm Dm Gm A Bb C Dm A'),
      drum: rep('c-h-s-hkk-h-s-h-' + rep('k-h-s-hkk-h-s-h-', 2) + 'k-k-s-k-k-s-ssss', 3),
      mix: { lead: { w: 0.25, gate: 0.8, vol: 0.27 }, harm: { w: 0.5, gate: 0.6, vol: 0.1 }, bass: { gate: 0.75, vol: 0.48 }, drum: { vol: 0.48 } },
    },
    // The happy ending on the planet below: the title's flying tune again, slower and warmer, like a deep
    // breath out, with a rocking music-box harmony, long bass notes and a soft echo. 16 bars.
    sky_lumina: {
      bpm: 108,
      echo: 0.3,
      lead: `${FLY_TUNE} | C6:8 A5:4 -:4 |
             Bb5:4 G5:2 Eb5:2 G5:4 Bb5:4 | F5:4 D5:2 F5:2 Bb5:4 D6:4 | Eb6:6 D6:2 C6:4 G5:4 | A5:2 Bb5:2 C6:4 F5:6 -:2 |
             D5:6 F5:2 Bb5:6 D6:2 | Eb6:6 D6:2 Bb5:4 G5:4 | Bb5:2 D6:2 G6:6 F6:2 D6:4 | C6:6 A5:2 F5:4 A5:2 C6:2 |
             G5:2 Bb5:2 Eb6:4 G6:6 Eb6:2 | A6:6 F6:2 C6:4 F6:4 | Bb6:6 F6:2 D6:4 F6:2 D6:2 | Bb5:10 -:6`,
      harm: prog(2, {
        Bb: 'Bb4 F5 D5 F5', Eb: 'Bb4 G5 Eb5 G5', Gm: 'Bb4 G5 D5 G5', F: 'A4 F5 C5 F5', Cm: 'C5 G5 Eb5 G5',
      }, 'Bb Eb Gm F Eb Bb Cm F Bb Eb Gm F Eb F Bb Bb'),
      bass: bars('Bb2/F3 Eb3/Bb2 G2/D3 F2/C3 Eb3/Bb2 Bb2/F3 C3/G2 F2/C3 Bb2/F3 Eb3/Bb2 G2/D3 F2/C3 Eb3/Bb2 F2/C3 Bb2/F3 Bb2/F3',
        (r, f) => `${r}:8 ${f}:4 ${r}:4`),
      drum: rep(rep('k---h---s---h-h-', 3) + 'k---h---s---h-hh', 3) + rep('k---h---s---h-h-', 3) + 'k-------h-------',
      mix: { lead: { w: 'triangle', gate: 1, vol: 0.46, a: 0.03 }, harm: { w: 0.5, pluck: 1, vol: 0.1 }, bass: { gate: 1, vol: 0.36 }, drum: { vol: 0.2 } },
    },
  });

  Object.assign(SFX, {
    sky_click: (t, o) => { // a cockpit button: a soft round "tk" down and a lower "tok" as it settles, ~0.08 s
      tone(o, 'sine', 1150, t, 0.04, 0.3, { to: 760, pluck: 1 });
      noise(o, t, 0.01, 0.1, 'highpass', 4500);
      tone(o, 'triangle', 540, t + 0.025, 0.055, 0.22, { pluck: 1 });
    },
    sky_fix: (t, o) => { // fixed it: four bell notes climbing a B flat chord, the top one ringing on, ~0.6 s
      seq(o, t, 'triangle', [932, 1175, 1397], 0.07, 0.2, 0.3, { pluck: 1 });
      tone(o, 'triangle', 1865, t + 0.21, 0.4, 0.32, { pluck: 1 });
      seq(o, t + 0.03, 'sine', [1865, 2349, 2794, 3729], 0.07, 0.18, 0.08, { pluck: 1 });
    },
    sky_poof: (t, o) => { // the jet nudging a fluffy cloud: a muffled puff of air and a soft low bump, ~0.35 s
      noise(o, t, 0.34, 0.4, 'lowpass', 950, { to: 240, a: 0.03 });
      noise(o, t + 0.04, 0.3, 0.1, 'bandpass', 1700, { to: 600, q: 0.8, a: 0.08 });
      tone(o, 'sine', 210, t, 0.2, 0.32, { to: 95, pluck: 1 });
    },
    sky_engine: (t, o) => { // engines powering up: a hum and a rush of air sweeping upwards, then one soft ping, ~1.1 s
      noise(o, t, 0.9, 0.34, 'bandpass', 280, { to: 3600, q: 1.4, a: 0.35 });
      noise(o, t + 0.25, 0.65, 0.1, 'highpass', 3000, { a: 0.3 });
      tone(o, 'sine', 110, t, 0.85, 0.34, { to: 880, a: 0.25 });
      tone(o, 'triangle', 165, t, 0.85, 0.14, { to: 1320, a: 0.3 });
      tone(o, 'triangle', 1760, t + 0.8, 0.3, 0.16, { pluck: 1 });
    },
  });
}
