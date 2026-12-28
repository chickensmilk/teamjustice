// Above the Clouds: who is who, what can break on the jet, and how the flights are laid out.
// The story so far lives in G.s (saved with the game):
//   step   where the story is: start, board, crashed, quest, arrive, fort, won, home, down, landed, end
//   at     where the jet is: hangar, sky, village, fort, lumina
//   leg    the flight being flown (test, out, home, down), seg: how many parts of it are behind us
//   job    what is broken right now (a key of JOBS), fixed: { job: true }
import { G } from '../state.js';

export const NINE = ['inferno', 'water', 'electro', 'plant', 'polly', 'gust', 'icy', 'shine', 'boulder'];
export const freshStory = () => ({ step: 'start', at: 'hangar', leg: 'test', seg: 0, job: null, fixed: {} });

// Every hero but Boulder has a job on the jet. `x` is the tile where the machine stands inside the jet.
// kind: how it is mended (see SkyPlay.openFix). Polly flies; Boulder sits.
export const JOBS = {
  engine: { hero: 'inferno', room: "INFERNO'S ENGINE ROOM", short: 'THE ENGINE', alarm: 'THE ENGINE FIRE WENT OUT!', dev: 'dev_engine', x: 8,
    ask: 'The fire went out! The engine is as cold as a snowman. Help me light the burners!', thanks: 'WHOOSH! Burning bright again. Thanks!',
    fix: { title: 'LIGHT ALL THE BURNERS', kind: 'click', tex: 'fx_burner', n: 5, hits: 1, relapse: 2, sfx: 'fire' } },
  water: { hero: 'water', room: "WATER GIRL'S TANK ROOM", short: 'THE WATER PIPES', alarm: 'THE WATER PIPES ARE LEAKING!', dev: 'dev_water', x: 21,
    ask: 'Drip, drip, SPLASH! The pipes sprang a leak. Tighten every joint with me!', thanks: 'Not a drop! You are a super plumber.',
    fix: { title: 'TIGHTEN EVERY LEAKY PIPE', kind: 'click', tex: 'fx_pipe', n: 6, hits: 2, sfx: 'water' } },
  garden: { hero: 'plant', room: "PLANT WOMAN'S GARDEN", short: 'THE GARDEN', alarm: 'VINES ARE GROWING INTO THE AIR VENTS!', dev: 'dev_garden', x: 34,
    ask: 'My vines got excited and grew into the vents! Help me give them a haircut.', thanks: 'Much better. They say sorry. In plant.',
    fix: { title: 'TRIM THE WILD VINES', kind: 'click', tex: 'fx_vine', n: 6, hits: 1, relapse: 1, sfx: 'grow' } },
  power: { hero: 'electro', room: "ELECTRO'S POWER LAB", short: 'THE POWER', alarm: 'THE POWER CABLES CAME LOOSE!', dev: 'dev_power', x: 47,
    ask: 'A bump shook my cables loose! Every plug goes in the socket with the same shape.', thanks: 'Full power! I knew I invented it right.',
    fix: { title: 'PUT EACH PLUG IN ITS SOCKET', kind: 'match', sfx: 'zap' } },
  ice: { hero: 'icy', room: "ICY'S COOLING ROOM", short: 'THE COOLER', alarm: 'THE COOLER IS FROZEN SOLID!', dev: 'dev_ice', x: 86,
    ask: 'Oops. I sneezed and froze the whole cooler. Help me crack the ice!', thanks: 'Cool. But not TOO cool. Thank you!',
    fix: { title: 'CRACK ALL THE ICE', kind: 'click', tex: 'fx_ice', n: 5, hits: 2, sfx: 'ice' } },
  wind: { hero: 'gust', room: "GUST'S WIND ROOM", short: 'THE AIR HATCHES', alarm: 'THE AIR HATCHES BLEW OPEN!', dev: 'dev_wind', x: 99,
    ask: 'The hatches blew open and my wind is escaping! Shut them all, quick!', thanks: 'All shut! The breeze is back where it belongs.',
    fix: { title: 'SHUT EVERY HATCH', kind: 'click', tex: 'fx_hatch', n: 6, hits: 1, relapse: 2, sfx: 'wind' } },
  blaster: { hero: 'shine', room: "SHINE'S BLASTER BAY", short: 'THE BLASTER', alarm: 'THE BLASTER IS MALFUNCTIONING!', dev: 'dev_blaster', x: 112,
    ask: 'The blaster will not shine! Its lenses are covered in cloud smudges. Wipe them clean!', thanks: 'Sparkling! The blaster is ready to shine.',
    fix: { title: 'WIPE THE LENSES CLEAN', kind: 'wipe', tex: 'fx_lens', n: 6, sfx: 'light' } },
};
export const ROOMS = [ // the jet from tail to nose: [first tile, name on the sign, whose room]
  [2, "INFERNO'S ROOM: THE ENGINE", 'inferno'], [15, "WATER GIRL'S ROOM: THE WATER TANKS", 'water'], [28, "PLANT WOMAN'S ROOM: THE GARDEN", 'plant'],
  [41, "ELECTRO'S ROOM: THE POWER LAB", 'electro'], [54, "BOULDER'S ROOM", 'boulder'], [67, 'THE HALL', null], [80, "ICY'S ROOM: THE COOLER", 'icy'],
  [93, "GUST'S ROOM: THE WIND ROOM", 'gust'], [106, "SHINE'S ROOM: THE LIGHT BLASTER", 'shine'], [119, "POLLY'S ROOM: THE COCKPIT", 'polly'],
];

// The flights. Each is a row of parts; what is in the sky changes from part to part. After part i the i-th job breaks.
export const LEGS = {
  test: { name: 'TEST FLIGHT', to: 'A QUICK TRIP AROUND THE SKY', miles: 20, bg: 'flysky', music: 'sky_fly', parts: ['fluffy', 'fluffy'], secs: 13, jobs: [] },
  out: { name: 'TO THE STORM FORTRESS', to: "LORD MAYHEM'S FORTRESS", miles: 300, bg: 'flysky', bg2: 'flystorm', music: 'sky_fly', parts: ['houses', 'houses', 'mixed', 'storm', 'storm'], jobs: ['engine', 'water', 'power', 'blaster'] },
  home: { name: 'BACK TO CLOUDHAVEN', to: 'CLOUDHAVEN', miles: 300, bg: 'flystorm', bg2: 'flysky', music: 'sky_fly', parts: ['storm', 'storm', 'mixed', 'houses'], jobs: ['wind', 'ice', 'garden'] },
  down: { name: 'DOWN TO THE PLANET', to: 'PLANET LUMINA', miles: 90, bg: 'flysky', music: 'sky_lumina', parts: ['gems'], secs: 20, jobs: [] },
};
export const PART_SECS = 21; // how long one part of a flight takes

/** A new game: the whole team is together from the start. */
export function newSkyGame(players = 1) {
  Object.assign(G, { players, mode: 'normal', clock: 0, clockStage: null, lives: 3, hearts: 3, gems: 0, heroes: NINE.slice(), active: ['inferno', 'water'],
    level: 'hangar', cp: null, flags: {}, cleared: {}, pets: false, s: freshStory() });
}
