# Team Justice: The Galaxy Game

A retro, 16-bit style side-scrolling adventure. King Mischief has taken the Light Star, and Team Justice has to bring it back.

**Play it:** https://chickensmilk.github.io/team-justice-galaxy-game/

This is a rebuild of a game first made in code.org's Quest Builder. Same heroes, same places, bigger levels.

## How to play

| | One player | Two players: P1 | Two players: P2 |
|---|---|---|---|
| Move | Arrow keys (or A / D) | Arrow keys | A / D |
| Jump | Space | Up | W |
| Use your power | X | Enter | F |
| Swap hero | C | / | Q |
| Go in a door / read | Down arrow | Down | S |

Hold the jump button (or key) down to jump higher; a quick tap is a small hop.

**On a phone or tablet** the game shows its own buttons: arrows, JUMP, POWER, SWAP, and a GO button that appears at doors. It plays best held sideways. Two-player mode needs a keyboard.

`M` turns the sound on and off. `Esc` goes back to the title screen. The game saves at every checkpoint flag.

- You have **3 hearts**. Lose them all and you lose a **life** (the three Team Justice emblems in the corner).
- Lose all 3 lives and it is Game Over: the stage starts again.
- **Inferno's fire** burns wooden crates. **Water Girl's water** puts out flames and traps creatures in bubbles.
- Jumping on top of a creature also works.
- 50 gems gives a life back.

## What is in the game so far

- The Team Justice base, the village and the Mayor's diary
- Stage 1, The Kingdom: Creature Canyon, Power Plains, Magic Mountain, Mt. Mischief and King Mischief
- The Door World

Stages 2 to 5 (the alien ship, the forest planet, the island of lost heroes and the black hole Beta) are being built.

## Working on it

```bash
npm install
npm run dev     # play at http://localhost:5173
npm run build   # writes the playable site into docs/ (what GitHub Pages serves)
```

All art is drawn in code (`src/gfx`), all music and sound is made in code (`src/audio`), and the levels are laid out in `src/level/levels.js`.
