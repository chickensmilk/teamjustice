// Challenge mode: the same game against the clock. Each stage has its own time limit.
// The clock stops while the story is talking and while the game is paused.
//
// How the limits were worked out: the time to run the stage's length at a hero's speed,
// doubled or more for jumps, climbs and creatures, plus about 50 seconds for each boss,
// then about 40% on top so a good run makes it and a slow one does not.
export const LIMITS = {
  stage1: 330, // 5:30  the kingdom (584 tiles, King Mischief, and the walk home with the star)
  stage2: 270, // 4:30  the alien ship (424 tiles, floating and upside-down decks, Captain Grffbl)
  stage3: 240, // 4:00  the forest planet (336 tiles with a tall climb, La La)
  stage4: 300, // 5:00  the island (about 440 tiles on foot, walls that need the right hero, the Shadow Wolf)
  dark: 390, //   6:30  Planet Darkness and all four floors of the tower
};
// Which clock each level runs on. Levels that are not listed are never timed
// (the base, the Door World, the news, and the spaceship, which has its own five minutes).
export const CLOCK_OF = {
  stage1: 'stage1', return1: 'stage1', stage2: 'stage2', stage3: 'stage3', stage4: 'stage4',
  dark: 'dark', tower1: 'dark', tower2: 'dark', tower3: 'dark', tower4: 'dark', towertop: 'dark',
};
export const clockText = (secs) => { const s = Math.max(0, Math.ceil(secs)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
