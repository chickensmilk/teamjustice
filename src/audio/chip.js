// chip.js - Team Justice chiptune music + sound-effect engine (plain Web Audio, no dependencies).
//
// Voices: `lead` and `harm` are pulse waves, `bass` is a triangle, `drum` is noise + a sine kick.
// A look-ahead scheduler (25 ms timer, 120 ms window on ctx.currentTime) keeps timing tight.
//
// HOW SONGS ARE ENCODED (add a new one to SONGS below):
//   { bpm, lead, harm, bass, drum, mix?, echo? }      one step = a 16th note, one bar = 16 steps
//   lead / harm / bass are strings of tokens separated by spaces ("|" bar lines are ignored):
//       "C4:2"  note C in octave 4 lasting 2 steps      "F#5" / "Bb3"  sharps and flats
//       "-:4"   a rest lasting 4 steps
//       The ":steps" part is sticky: "C4:2 E4 G4" is three 2-step notes (it starts at 2).
//   drum is one character per step: k kick, s snare, h hat, o open hat, c crash+kick, - rest.
//   Every channel of a song must add up to the same number of steps or the loop drifts apart.
//   mix   optional per-channel overrides: { lead: { w, vol, gate, pluck, a }, drum: { vol } }
//         w = pulse duty (0.125 / 0.25 / 0.5) or an oscillator type, gate = note length 0..1,
//         pluck = bell-like decay instead of a held note, a = attack time in seconds.
//   echo  optional 0..1 feedback echo on lead + harm (dreamy songs).
//   Helpers: rep(str, n) repeats; arp(notes, dur, steps) cycles notes to fill a bar;
//            prog(dur, chords, 'C F G') builds one arp bar per chord name.
// Looping songs go through Chip.play(name); one-shots through Chip.jingle(name, onDone).

const MASTER_VOL = 0.25;
const AHEAD = 0.12; // seconds scheduled ahead of the audio clock
const TICK_MS = 25;
const FADE = 0.15;

// Audio must never break the game: every entry point runs through this.
const safe = (fn) => {
  try {
    return fn();
  } catch (e) {
    return undefined;
  }
};

const rep = (s, n) => Array(n).fill(s).join(' ');
const arp = (notes, dur = 1, steps = 16) => {
  const n = notes.split(' ');
  let out = '';
  for (let i = 0; i * dur < steps; i++) out += n[i % n.length] + ':' + dur + ' ';
  return out;
};
const prog = (dur, chords, seq) => seq.split(' ').map((c) => arp(chords[c], dur)).join('| ');
const gallop = (r) => rep(`${r}:2 ${r}:1 ${r}:1`, 4);

// ---------------------------------------------------------------- songs (all original)
export const SONGS = {
  // Team Justice theme: heroic C major fanfare, 16 bars.
  title: {
    bpm: 132,
    lead: `G4:2 C5 E5 G5:6 E5:2 G5 | A5:4 F5:2 A5 C6:6 A5:2 | B5:3 A5:1 G5:2 D5 G5:4 B5 | C6:8 -:2 G5 E5 G5 |
           A5:4 E5:2 A5 C6:4 B5:2 A5 | F5:4 C5:2 F5 A5:4 G5:2 F5 | D5:2 F5 A5 D6:6 C6:2 A5 | B5:6 G5:2 D6:6 -:2 |
           G4:2 C5 E5 G5:6 E5:2 G5 | A5:4 F5:2 A5 C6:6 A5:2 | B5:3 A5:1 G5:2 B5 D6:4 B5 | C6:6 A5:2 E5:4 A5 |
           F5:2 A5 C6 F6:6 E6:2 C6 | D6:4 B5:2 G5 B5 D6 G6:4 | E6:3 D6:1 C6:2 G5 C6:8 | -:2 G5 G5:1 G5 G5:2 C6:4 -:4`,
    harm: prog(2, { C: 'E4 G4 C5 G4', F: 'F4 A4 C5 A4', G: 'D4 G4 B4 G4', Am: 'E4 A4 C5 A4', Dm: 'F4 A4 D5 A4' },
      'C F G C Am F Dm G C F G Am F G C C'),
    bass: prog(2, { C: 'C3 C3 G3 C3', F: 'F2 F2 C3 F2', G: 'G2 G2 D3 G2', Am: 'A2 A2 E3 A2', Dm: 'D3 D3 A2 D3' },
      'C F G C Am F Dm G C F G Am F G C C'),
    drum: rep(rep('k-h-s-h-k-k-s-h-', 3) + 'k-h-s-h-k-s-ssss', 4),
    mix: { harm: { gate: 0.5 } },
  },
  // Friendly walking tune, F major, oom-pah bounce.
  village: {
    bpm: 112,
    lead: `A4:2 C5 F5:3 A5:1 G5:2 F5 C5:4 | D5:2 F5 Bb5:3 D5:1 F5:2 D5 Bb4:4 | E5:2 G5 C6 Bb5 G5 E5 G5:4 | F5:6 -:2 C5 D5 E5 F5 |
           A5:3 F5:1 D5:2 F5 A5 D6 A5:4 | Bb5:3 G5:1 D5:2 G5 Bb5 A5 G5:4 | G5:2 E5 C5 E5 G5 Bb5 A5 G5 | F5:4 -:2 C5 F5:4 -:4`,
    harm: prog(2, { F: '- A4 - C5', Bb: '- Bb4 - D5', C: '- G4 - Bb4', Dm: '- A4 - D5' }, 'F Bb C F Dm Bb C F'),
    bass: prog(2, { F: 'F2 - C3 -', Bb: 'Bb2 - F2 -', C: 'C3 - G2 -', Dm: 'D3 - A2 -' }, 'F Bb C F Dm Bb C F'),
    drum: rep('k-h-s-h-k-h-s-hh', 8),
    mix: { lead: { w: 0.5, gate: 0.75 }, harm: { w: 0.25, gate: 0.45 }, bass: { gate: 0.7 }, drum: { vol: 0.35 } },
  },
  // Sneaky staccato tiptoe, D dorian.
  canyon: {
    bpm: 124,
    lead: `D5:2 -:2 F5 A5 -:2 G5:1 A5 F5:2 D5 | B4:2 -:2 D5 G5 -:2 F5:1 G5 E5:2 B4 | D5:2 -:2 F5 A5 -:2 C6 B5 A5 | G5:4 -:2 B5 D6 -:2 B5 G5 |
           A5:2 -:1 A5 C6:2 A5 F5 -:2 A5 F5 | B5:2 -:1 B5 D6:2 B5 G5 -:2 B5 G5 | C6:2 B5 A5 G#5 A5 -:2 E5 C5 | D5:2 -:2 D5:1 D5 -:2 A4 C5 D5 -:2`,
    harm: prog(2, { Dm: '- F4 - A4 - F4 A4 -', G: '- G4 - B4 - G4 B4 -', F: '- A4 - C5 - A4 C5 -', Am: '- A4 - C5 - A4 E5 -' },
      'Dm G Dm G F G Am Dm'),
    bass: prog(2, { Dm: 'D3 - A2 D3 - C3 A2 -', G: 'G2 - D3 G3 - F3 D3 -', F: 'F2 - C3 F3 - D3 C3 -', Am: 'A2 - E3 A3 - G3 E3 -' },
      'Dm G Dm G F G Am Dm'),
    drum: rep('k--hs--hk-khs--h', 8),
    mix: { lead: { w: 0.125, gate: 0.55, vol: 0.38 }, harm: { w: 0.25, gate: 0.4, vol: 0.19 }, bass: { gate: 0.6, vol: 0.52 }, drum: { vol: 0.45 } },
  },
  // Fast electric drive, E major with a rock bVII, 16th-note arpeggios.
  plains: {
    bpm: 148,
    lead: `E5:3 G#5 B5:2 -:2 B5 G#5 B5 | A5:3 F#5 D5:2 -:2 D5 F#5 A5 | C#6:3 A5 E5:2 -:2 E5 A5 C#6 | B5:6 G#5:2 E5:4 -:2 B4 |
           E5:3 G#5 B5:2 E6:4 B5:2 G#5 | D6:3 A5 F#5:2 A5:4 D6:2 A5 | C#6:2 E6 C#6 A5 E5 A5 C#6:4 | D#6:3 B5 F#5:2 B5 D#6 F#6:4`,
    harm: prog(1, { E: 'E4 G#4 B4 E5', D: 'D4 F#4 A4 D5', A: 'E4 A4 C#5 E5', B: 'D#4 F#4 B4 D#5' }, 'E D A E E D A B'),
    bass: prog(2, { E: 'E2 E3', D: 'D2 D3', A: 'A2 A3', B: 'B2 B3' }, 'E D A E E D A B'),
    drum: rep('k-hhs-hhk-hhs-hh', 7) + 'k-hhs-hhk-s-ssss',
    mix: { harm: { gate: 0.75, vol: 0.19 }, bass: { gate: 0.7 } },
  },
  // Cool and sparkling, A minor, bell leads with echo.
  mountain: {
    bpm: 104,
    echo: 0.35,
    lead: `E6:4 C6:2 A5 B5:4 E5 | F5:2 A5 C6:4 E6 C6 | G5:2 C6 E6:4 D6:2 C6 G5:4 | B5:6 G5:2 E5:4 B5 |
           A5:2 C6 E6 A6:6 E6:4 | F6:4 E6:2 C6 A5:4 C6 | D6:4 A5:2 F5 A5 D6 F6:4 | E6:6 B5:2 G#5:4 -:4`,
    harm: prog(2, {
      Am: 'A3 E4 A4 C5 E5 C5 A4 E4', F: 'F3 C4 F4 A4 C5 A4 F4 C4', C: 'C4 G4 C5 E5 G5 E5 C5 G4',
      Em: 'E3 B3 E4 G4 B4 G4 E4 B3', Dm: 'D4 A4 D5 F5 A5 F5 D5 A4', E: 'E3 B3 E4 G#4 B4 G#4 E4 B3',
    }, 'Am F C Em Am F Dm E'),
    bass: 'A2:12 E3:4 | F2:12 C3:4 | C3:12 G2:4 | E2:12 B2:4 | A2:12 E3:4 | F2:12 C3:4 | D3:12 A2:4 | E2:8 E3:4 B2',
    drum: rep('k-----h-s-----h-', 8),
    mix: { lead: { w: 0.5, pluck: 1, vol: 0.3 }, harm: { w: 0.25, pluck: 1, vol: 0.13 }, bass: { gate: 1, vol: 0.38 }, drum: { vol: 0.25 } },
  },
  // Dark and tense, A minor with a tritone bass ostinato.
  mischief: {
    bpm: 120,
    lead: `A4:6 B4:2 C5:8 | Eb5:6 D5:2 C5:4 A4 | A4:6 B4:2 C5:4 E5 | Eb5:2 D5 C5 B4 A4:8 |
           D5:6 E5:2 F5:8 | Ab5:4 G5 F5 D5 | E5:2 -:2 E5 G#5 B5:4 G#5 | F5:4 E5 D5:2 B4 G#4:4`,
    harm: prog(2, { Am: 'C4 - - E4 - - A4 -', Dm: 'D4 - - F4 - - A4 -', E: 'D4 - - G#4 - - B4 -' }, 'Am Am Am Am Dm Dm E E'),
    bass: prog(2, { Am: 'A2 A2 C3 A2 Eb3 A2 D3 C3', Dm: 'D3 D3 F3 D3 Ab3 D3 G3 F3', E: 'E2 E2 G#2 E2 B2 E2 D3 B2' },
      'Am Am Am Am Dm Dm E E'),
    drum: rep('k--hk--hs--hk-hh', 8),
    mix: { lead: { gate: 0.95, vol: 0.26 }, harm: { gate: 0.4 }, bass: { vol: 0.58, gate: 0.8 }, drum: { vol: 0.45 } },
  },
  // Urgent boss battle, E minor, galloping bass, 16 bars.
  boss: {
    bpm: 160,
    lead: `E5:2 G5 B5 E6:4 D6:2 B5 G5 | F#5:2 G5 B5 G5 F#5 E5 B4:4 | C5:2 E5 G5 C6:4 B5:2 G5 E5 | D5:2 F#5 A5 D6:4 C6:2 A5 F#5 |
           E5:2 G5 B5 E6:4 F#6:2 G6 E6 | D6:2 B5 G5 B5 D6 E6 B5:4 | C6:3 B5 G5:2 E5 G5 C6:4 | B5:3 A5 F#5:2 D#5 F#5 B5 D#6 |
           A5:4 C6:2 A5 E5:4 A5:2 C6 | B5:4 G5:2 E5 B4:4 E5:2 G5 | A5:2 A5 C6 E6 A5 A5 C6 E6 | F#6:2 D#6 B5 F#5 B5 D#6 F#6:4 |
           G6:6 E6:2 C6:4 E6 | A6:6 F#6:2 D6:4 F#6 | G6:2 F#6 E6 B5 G5 B5 E6:4 | D#6:2 -:2 D#6 -:2 F#6 D#6 B5:1 B5 B5 B5`,
    harm: prog(1, { Em: 'E4 G4 B4 G4', C: 'E4 G4 C5 G4', D: 'F#4 A4 D5 A4', B: 'D#4 F#4 B4 F#4', Am: 'E4 A4 C5 A4' },
      'Em Em C D Em Em C B Am Em Am B C D Em B'),
    bass: 'E2 E2 C3 D3 E2 E2 C3 B2 A2 E2 A2 B2 C3 D3 E3 B2'.split(' ').map(gallop).join(' | '),
    drum: rep('c-h-s-hkk-h-s-h-' + rep('k-h-s-hkk-h-s-h-', 2) + 'k-k-s-k-k-s-ssss' + rep('k-h-s-hkk-h-s-h-', 3) + 'k-k-s-k-k-s-ssss', 2),
    mix: { harm: { vol: 0.15, gate: 0.7 }, bass: { vol: 0.5, gate: 0.8 }, drum: { vol: 0.65 } },
  },
  // Magical door world: high twinkling arpeggios over slow warm major-7th chords.
  hub: {
    bpm: 96,
    echo: 0.45,
    lead: prog(1, {
      Cmaj7: 'C6 E6 G6 B6 E7 B6 G6 E6', Fmaj7: 'C6 F6 A6 C7 E7 C7 A6 F6', Am7: 'C6 E6 G6 A6 E7 A6 G6 E6',
      G6: 'B5 E6 G6 B6 D7 B6 G6 E6', Fadd: 'A5 C6 E6 A6 C7 A6 E6 C6', Em7: 'G5 B5 D6 G6 B6 G6 D6 B5',
      Dm7: 'F5 A5 C6 F6 A6 F6 C6 A5', G: 'G5 B5 D6 G6 B6 D7 B6 G6 D6 B5 D6 G6 B6 D7 B6 G6',
    }, 'Cmaj7 Fmaj7 Am7 G6 Fadd Em7 Dm7 G'),
    harm: 'E4:8 G4 | A4:8 E4 | C5:8 G4 | D5:12 B4:4 | C5:8 A4 | B4:8 G4 | A4:8 F4 | G4:8 B4',
    bass: 'C3:8 G3 | F2:8 C3 | A2:8 E3 | G2:8 D3 | F2:8 C3 | E2:8 B2 | D3:8 A3 | G2:8 D3',
    drum: rep('k---h---h---h-h-', 8),
    mix: { lead: { w: 0.5, pluck: 1, vol: 0.2 }, harm: { w: 0.5, gate: 1, vol: 0.12, a: 0.06 }, bass: { gate: 1, vol: 0.36 }, drum: { vol: 0.15 } },
  },
  // ---- one-shot jingles
  clear: { // ~4.0 s
    bpm: 150,
    lead: 'C4:2 C4:1 C4 E4:2 G4 | F4:2 F4:1 F4 A4:2 C5 | G4:2 G4:1 G4 B4:2 D5 | C5:2 E5 G5 C6:10',
    harm: 'E4:2 E4:1 E4 G4:2 C5 | A4:2 A4:1 A4 C5:2 F5 | B4:2 B4:1 B4 D5:2 G5 | E5:2 G5 C6 E6:10',
    bass: 'C3:8 | F3:8 | G3:8 | C3:2 C3 C3 C3:10',
    drum: 'k-hhs-h-' + 'k-hhs-h-' + 'k-hhs-ss' + 'c-s-s-c---------',
    mix: { lead: { vol: 0.32 }, harm: { w: 0.25, vol: 0.2, gate: 0.85 } },
  },
  gameover: { // ~3.0 s
    bpm: 100,
    lead: 'A5:2 E5 D5 B4 A4 F4 E4:8',
    harm: 'C5:2 C5 G#4 G#4 F4 D4 C4:8',
    bass: 'A2:4 E3 D3 A2:8',
    drum: rep('-', 20),
    mix: { lead: { w: 0.5, gate: 0.95 }, harm: { w: 0.25, gate: 0.95, vol: 0.14 } },
  },
  lifelost: { // ~1.0 s
    bpm: 150,
    lead: 'B5:2 -:1 F5:2 -:1 E5:1 Eb5 D5:2',
    harm: 'G5:2 -:1 Db5:2 -:1 C5:1 B4 Bb4:2',
    bass: 'G3:2 -:1 Db3:2 -:1 G2:4',
    drum: rep('-', 10),
    mix: { harm: { w: 0.25, vol: 0.16, gate: 0.85 } },
  },
};

// ---------------------------------------------------------------- parsing
const CH = ['lead', 'harm', 'bass', 'drum'];
const MIX = {
  lead: { w: 0.25, vol: 0.3, gate: 0.85 },
  harm: { w: 0.125, vol: 0.16, gate: 0.6 },
  bass: { w: 'triangle', vol: 0.44, gate: 0.9 },
  drum: { vol: 0.5 },
};
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

function midi(n) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(n);
  if (!m) throw new Error('chip: bad note "' + n + '"');
  return 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

/** "C4:2 E4 -:4" -> { ev: [{ s: startStep, d: steps, m: midiNote }], len: totalSteps } */
export function parseNotes(str) {
  const ev = [];
  let pos = 0;
  let dur = 2;
  for (const tok of String(str || '').split(/[\s|]+/)) {
    if (!tok) continue;
    const [n, d] = tok.split(':');
    if (d !== undefined) dur = +d;
    if (!(dur > 0) || dur % 1) throw new Error('chip: bad length in "' + tok + '"');
    if (n !== '-') ev.push({ s: pos, d: dur, m: midi(n) });
    pos += dur;
  }
  return { ev, len: pos };
}

/** "k-h-s-h-" -> { ev: [{ s, d: 1, m: 'k' }], len } (one character per step) */
export function parseDrums(str) {
  const chars = String(str || '').replace(/[\s|]/g, '');
  const ev = [];
  for (let i = 0; i < chars.length; i++) if (chars[i] !== '-') ev.push({ s: i, d: 1, m: chars[i] });
  return { ev, len: chars.length };
}

const compiled = {};
function compile(name) {
  if (compiled[name]) return compiled[name];
  if (!has(SONGS, name)) return null;
  const s = SONGS[name];
  const chans = [parseNotes(s.lead), parseNotes(s.harm), parseNotes(s.bass), parseDrums(s.drum)];
  const len = Math.max(...chans.map((c) => c.len));
  const steps = Array.from({ length: len }, () => []);
  chans.forEach((c, i) => c.ev.forEach((e) => steps[e.s].push([i, e.m, e.d])));
  const mix = CH.map((k) => ({ ...MIX[k], ...(s.mix && s.mix[k]) }));
  return (compiled[name] = { len, steps, mix, stepDur: 60 / s.bpm / 4, echo: s.echo || 0 });
}

// ---------------------------------------------------------------- synth voices
const A = { ctx: null, dead: false, master: null, music: null, sfx: null, noise: null, waves: {}, unlocked: false };

function pulse(duty) {
  if (!A.waves[duty]) {
    const N = 48;
    const re = new Float32Array(N);
    const im = new Float32Array(N);
    for (let n = 1; n < N; n++) {
      re[n] = (2 * Math.sin(2 * Math.PI * n * duty)) / (n * Math.PI);
      im[n] = (2 * (1 - Math.cos(2 * Math.PI * n * duty))) / (n * Math.PI);
    }
    A.waves[duty] = A.ctx.createPeriodicWave(re, im);
  }
  return A.waves[duty];
}

// One oscillator note. wave: duty number or oscillator type. o.to = slide to this frequency,
// o.pluck = decay envelope, o.a = attack seconds.
function tone(dest, wave, f, t, dur, vol, o = {}) {
  const ctx = A.ctx;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  if (typeof wave === 'number') osc.setPeriodicWave(pulse(wave));
  else osc.type = wave;
  osc.frequency.setValueAtTime(f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  const a = Math.min(o.a || 0.004, dur * 0.5);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  if (o.pluck) {
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  } else {
    const r = Math.min(0.03, dur * 0.3);
    g.gain.setValueAtTime(vol, t + Math.max(a, dur - r));
    g.gain.linearRampToValueAtTime(0, t + dur);
  }
  osc.connect(g);
  g.connect(dest);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// Filtered white-noise burst. o.to = sweep the filter, o.q = resonance, o.a = attack seconds.
function noise(dest, t, dur, vol, type, f, o = {}) {
  const ctx = A.ctx;
  const src = ctx.createBufferSource();
  const flt = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = A.noise;
  src.loop = true;
  flt.type = type;
  flt.Q.value = o.q || 0.7;
  flt.frequency.setValueAtTime(f, t);
  if (o.to) flt.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(o.a || 0.002, dur * 0.5));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(flt);
  flt.connect(g);
  g.connect(dest);
  src.start(t, Math.random() * 0.9);
  src.stop(t + dur + 0.02);
}

function drum(dest, k, t, v) {
  if (k === 'k' || k === 'c') {
    tone(dest, 'sine', 150, t, 0.16, v, { to: 42, pluck: 1 });
    noise(dest, t, 0.02, v * 0.3, 'lowpass', 1200);
  }
  if (k === 's') {
    noise(dest, t, 0.13, v * 0.8, 'bandpass', 1900, { q: 0.6 });
    tone(dest, 'triangle', 190, t, 0.07, v * 0.5, { to: 120, pluck: 1 });
  }
  if (k === 'h') noise(dest, t, 0.035, v * 0.35, 'highpass', 7500);
  if (k === 'o') noise(dest, t, 0.16, v * 0.3, 'highpass', 6500);
  if (k === 'c') noise(dest, t, 0.5, v * 0.45, 'highpass', 5000);
}

// ---------------------------------------------------------------- sound effects: (startTime, output) => void
const seq = (o, t, wave, freqs, gap, dur, vol, opt) => freqs.forEach((f, i) => tone(o, wave, f, t + i * gap, dur, vol, opt));
const rnd = (a, b) => a + Math.random() * (b - a);
const SFX = {
  jump: (t, o) => tone(o, 0.25, 300, t, 0.13, 0.3, { to: 720 }),
  fire: (t, o) => { noise(o, t, 0.24, 0.55, 'bandpass', 2400, { to: 500, q: 1.2 }); tone(o, 'sawtooth', 500, t, 0.2, 0.2, { to: 110 }); },
  water: (t, o) => { tone(o, 'sine', 420, t, 0.07, 0.4, { to: 980 }); tone(o, 'sine', 640, t + 0.07, 0.09, 0.35, { to: 1500 }); },
  hit: (t, o) => { tone(o, 0.5, 520, t, 0.09, 0.36, { to: 170 }); noise(o, t, 0.06, 0.3, 'highpass', 1800); },
  stomp: (t, o) => { tone(o, 'sine', 240, t, 0.14, 0.55, { to: 55 }); noise(o, t, 0.07, 0.3, 'lowpass', 900); },
  hurt: (t, o) => { tone(o, 'sawtooth', 420, t, 0.32, 0.28, { to: 80 }); tone(o, 0.5, 210, t, 0.32, 0.18, { to: 40 }); },
  gem: (t, o) => { tone(o, 0.25, 988, t, 0.07, 0.25); tone(o, 0.25, 1319, t + 0.07, 0.28, 0.25, { pluck: 1 }); },
  heart: (t, o) => seq(o, t, 'triangle', [523, 659, 784, 1047], 0.07, 0.22, 0.4, { pluck: 1 }),
  key: (t, o) => seq(o, t, 0.125, [1319, 1568, 1976, 2637], 0.05, 0.16, 0.2, { pluck: 1 }),
  door: (t, o) => { tone(o, 0.5, 98, t, 0.16, 0.25, { to: 147 }); tone(o, 0.5, 147, t + 0.16, 0.2, 0.25, { to: 196 }); noise(o, t + 0.34, 0.12, 0.35, 'lowpass', 500); },
  text: (t, o) => tone(o, 0.5, 1150, t, 0.02, 0.07),
  checkpoint: (t, o) => { seq(o, t, 0.5, [784, 1047, 1319], 0.08, 0.08, 0.25); tone(o, 0.5, 1568, t + 0.24, 0.35, 0.25, { pluck: 1 }); },
  swap: (t, o) => { tone(o, 'sine', 500, t, 0.16, 0.25, { to: 2400 }); seq(o, t + 0.1, 0.125, [1568, 2093, 2637], 0.05, 0.14, 0.16, { pluck: 1 }); },
  bosshit: (t, o) => { noise(o, t, 0.2, 0.5, 'lowpass', 2200, { to: 300 }); tone(o, 0.5, 220, t, 0.22, 0.3, { to: 55 }); tone(o, 'sawtooth', 330, t, 0.1, 0.2, { to: 110 }); },
  explode: (t, o) => { noise(o, t, 0.6, 0.6, 'lowpass', 3500, { to: 120 }); noise(o, t, 0.08, 0.3, 'highpass', 3000); tone(o, 'sine', 140, t, 0.45, 0.6, { to: 30 }); },
  pet: (t, o) => { tone(o, 'sine', 950, t, 0.07, 0.3, { to: 1500 }); tone(o, 'sine', 1250, t + 0.1, 0.1, 0.3, { to: 2100 }); },
  select: (t, o) => { tone(o, 0.5, 660, t, 0.05, 0.22); tone(o, 0.5, 990, t + 0.05, 0.08, 0.22); },
  burn: (t, o) => { // soft bed + 8 random crackles
    noise(o, t, 0.3, 0.08, 'bandpass', 900);
    for (let i = 0; i < 8; i++) noise(o, t + rnd(0, 0.28), rnd(0.015, 0.035), rnd(0.15, 0.4), 'highpass', rnd(2500, 5500));
  },
  splash: (t, o) => { noise(o, t, 0.45, 0.35, 'highpass', 1800, { to: 7000, a: 0.03 }); tone(o, 'sine', 700, t, 0.12, 0.3, { to: 180 }); },
  zap: (t, o) => { seq(o, t, 'sawtooth', [1800, 1800, 1800], 0.06, 0.06, 0.26, { to: 240 }); noise(o, t, 0.18, 0.15, 'highpass', 5000); },
  tink: (t, o) => { tone(o, 'triangle', 3136, t, 0.16, 0.5, { pluck: 1 }); tone(o, 0.125, 4186, t, 0.05, 0.12, { pluck: 1 }); },
  pop: (t, o) => { tone(o, 'sine', 380, t, 0.05, 0.45, { to: 1400 }); noise(o, t + 0.04, 0.025, 0.25, 'highpass', 3000); },
  star: (t, o) => { // rising C major arpeggio with an octave shimmer, ~1 s
    const up = [523, 659, 784, 1047, 1319, 1568, 2093, 2637];
    seq(o, t, 0.25, up, 0.1, 0.3, 0.2, { pluck: 1 });
    seq(o, t + 0.05, 'sine', up.map((f) => f * 2), 0.1, 0.25, 0.1, { pluck: 1 });
  },
};
export const SFX_NAMES = Object.keys(SFX);

// ---------------------------------------------------------------- engine
let muted = false;
let current = null; // the looping song the game wants (even while locked or under a jingle)
let player = null; // the looping playback that is actually sounding
let jing = null; // { p: playback | null, timer }
let resumeStep = 0; // where the looping song picks up after a jingle
let timer = null;
const lastSfx = {};
const running = () => !!A.ctx && A.ctx.state === 'running';

function init() {
  if (A.ctx || A.dead) return;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return;
  try {
    const ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 10;
    comp.ratio.value = 4;
    comp.attack.value = 0.003;
    comp.release.value = 0.2;
    A.master = ctx.createGain();
    A.master.gain.value = muted ? 0 : MASTER_VOL;
    A.music = ctx.createGain();
    A.music.gain.value = 0.9;
    A.sfx = ctx.createGain(); // separate bus so effects cut through the music
    A.sfx.gain.value = 1.4;
    A.music.connect(comp);
    A.sfx.connect(comp);
    comp.connect(A.master);
    A.master.connect(ctx.destination);
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A.noise = buf;
    ctx.onstatechange = onState;
    A.ctx = ctx;
  } catch (e) {
    A.dead = true;
  }
}

function onState() {
  const ok = running();
  if (ok) A.unlocked = true;
  listen(!ok); // stop listening once audio runs; listen again if the browser suspends it
  if (ok) safe(startWanted);
}

function startPlayback(name, loop, step) {
  const song = compile(name);
  if (!song) return null;
  const ctx = A.ctx;
  const bus = ctx.createGain();
  bus.connect(A.music);
  let fx = bus; // lead + harm go through fx so only they get the echo
  if (song.echo) {
    fx = ctx.createGain();
    const delay = ctx.createDelay(1);
    const fb = ctx.createGain();
    delay.delayTime.value = Math.min(0.95, song.stepDur * 3);
    fb.gain.value = song.echo;
    fx.connect(bus);
    fx.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    fb.connect(bus);
  }
  if (timer === null) timer = setInterval(tick, TICK_MS);
  return { name, song, loop, bus, fx, step: step % song.len, next: ctx.currentTime + 0.06, dead: false, done: false };
}

function fadeOut(p) {
  if (!p || p.dead) return;
  p.dead = true;
  safe(() => {
    const g = p.bus.gain;
    const t = A.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + FADE);
  });
  setTimeout(() => safe(() => p.bus.disconnect()), 600);
}

function haltLoop() {
  fadeOut(player);
  player = null;
}

// Start the wanted looping song if audio is running and no jingle is in the way.
function startWanted() {
  if (!current || jing || !running() || (player && player.name === current)) return;
  haltLoop();
  player = startPlayback(current, true, resumeStep);
  resumeStep = 0;
}

function playStep(p, t) {
  const s = p.song;
  for (const [ch, m, d] of s.steps[p.step]) {
    const c = s.mix[ch];
    const len = d * s.stepDur;
    if (ch === 3) drum(p.bus, m, t, c.vol);
    else tone(ch < 2 ? p.fx : p.bus, c.w, 440 * 2 ** ((m - 69) / 12), t, c.pluck ? Math.max(len * 1.3, 0.3) : len * c.gate, c.vol, c);
  }
}

function schedule() {
  const ctx = A.ctx;
  const live = [player, jing && jing.p].filter((p) => p && !p.dead && !p.done);
  if (!ctx || !live.length) {
    clearInterval(timer);
    timer = null;
    return;
  }
  if (ctx.state !== 'running') return;
  const now = ctx.currentTime;
  for (const p of live) {
    if (p.next < now) p.next = now + 0.02; // timer was throttled: carry on from now, no catch-up burst
    while (p.next < now + AHEAD) {
      playStep(p, p.next);
      p.next += p.song.stepDur;
      if (++p.step < p.song.len) continue;
      if (p.loop) p.step = 0;
      else {
        p.done = true;
        break;
      }
    }
  }
}
const tick = () => safe(schedule);

export const Chip = {
  /** Create the AudioContext and mixer. Safe to call any number of times. */
  init() {
    safe(init);
  },
  /** Call from a user gesture: resumes the AudioContext and starts any song that was waiting. */
  unlock() {
    safe(() => {
      init();
      const ctx = A.ctx;
      if (!ctx) return;
      if (ctx.state === 'running') {
        onState();
        return;
      }
      const p = ctx.resume();
      if (p && p.then) p.then(onState, () => {});
    });
  },
  /** Loop song `name`. No-op if it is already the current song; unknown names are ignored. */
  play(name) {
    safe(() => {
      if (!has(SONGS, name)) return;
      if (current !== name) {
        haltLoop();
        current = name;
        resumeStep = 0;
      }
      startWanted(); // waits for unlock / the end of a jingle if it cannot start yet
    });
  },
  /** Stop the music with a short fade (also silences a jingle; its onDone still fires on time). */
  stop() {
    safe(() => {
      current = null;
      resumeStep = 0;
      haltLoop();
      if (jing) fadeOut(jing.p);
    });
  },
  /** Play a one-shot song, pausing the looping music; onDone() fires when it ends (even with no audio). */
  jingle(name, onDone) {
    const done = typeof onDone === 'function' ? onDone : null;
    const song = safe(() => compile(name));
    if (!song) {
      if (done) setTimeout(done, 0);
      return;
    }
    if (jing) { // a newer jingle replaces the old one; the old callback is dropped
      clearTimeout(jing.timer);
      fadeOut(jing.p);
    }
    const j = { p: null, timer: 0 };
    jing = j;
    safe(() => {
      if (!running()) return;
      if (player) {
        resumeStep = player.step - (player.step % 16); // the music resumes from the start of this bar
        haltLoop();
      }
      j.p = startPlayback(name, false, 0);
    });
    j.timer = setTimeout(() => {
      if (jing !== j) return;
      jing = null;
      fadeOut(j.p);
      try {
        if (done) done();
      } finally {
        safe(startWanted); // resume the paused song, or start whatever play() asked for meanwhile
      }
    }, song.len * song.stepDur * 1000 + 150);
  },
  /** Fire a one-shot sound effect. Unknown names are ignored. */
  sfx(name) {
    safe(() => {
      if (!running() || !has(SFX, name)) return;
      const t = A.ctx.currentTime;
      if (t - (lastSfx[name] ?? -1) < 0.03) return; // same effect twice in one frame: play once
      lastSfx[name] = t;
      SFX[name](t + 0.005, A.sfx);
    });
  },
  /** Toggle mute; returns the new muted state. */
  toggleMute() {
    muted = !muted;
    safe(() => A.ctx && A.master.gain.setTargetAtTime(muted ? 0 : MASTER_VOL, A.ctx.currentTime, 0.015));
    return muted;
  },
  get muted() {
    return muted;
  },
  /** Name of the looping song (or null). */
  get current() {
    return current;
  },
};

// ---------------------------------------------------------------- auto-unlock on first input
// pointerup/touchend are included because touch browsers only count those as a user gesture.
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'keydown'];
const onGesture = () => Chip.unlock();
function listen(on) {
  if (typeof window === 'undefined' || !window.addEventListener) return;
  for (const ev of GESTURES) {
    if (on) window.addEventListener(ev, onGesture, true);
    else window.removeEventListener(ev, onGesture, true);
  }
}
listen(true);

// Pause audio while the tab is hidden (timers are throttled there and the game is paused anyway).
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('visibilitychange', () => safe(() => {
    if (!A.ctx || !A.unlocked) return;
    const p = document.hidden ? A.ctx.suspend() : A.ctx.resume();
    if (p && p.catch) p.catch(() => {});
  }));
}

export default Chip;
