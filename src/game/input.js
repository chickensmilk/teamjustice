// Controls. One player may use either side of the keyboard; two players split it.
// On a phone or tablet the on-screen buttons (touch.js) drive player one as well.
import Phaser from 'phaser';
import { Touch } from './touch.js';

const K = Phaser.Input.Keyboard.KeyCodes;
const ONE = [{
  left: [K.LEFT, K.A], right: [K.RIGHT, K.D], down: [K.DOWN, K.S],
  jump: [K.SPACE, K.UP, K.W, K.Z], power: [K.X, K.F, K.ENTER, K.J], swap: [K.C, K.Q, K.SHIFT, K.K], item: [K.V, K.E],
}];
const TWO = [
  { left: [K.LEFT], right: [K.RIGHT], down: [K.DOWN], jump: [K.UP, K.SPACE], power: [K.ENTER, K.PERIOD, K.L], swap: [K.FORWARD_SLASH, K.COMMA, K.P, K.K], item: [K.SEMICOLON, K.J] },
  { left: [K.A], right: [K.D], down: [K.S], jump: [K.W], power: [K.F, K.G], swap: [K.Q, K.E], item: [K.R] },
];
export const HELP = {
  1: { move: 'the ARROW KEYS', jump: 'SPACE', power: 'X', swap: 'C', down: 'the DOWN ARROW' },
  2: [{ move: 'the ARROW KEYS', jump: 'UP', power: 'ENTER', swap: '/', down: 'DOWN' }, { move: 'A and D', jump: 'W', power: 'F', swap: 'Q', down: 'S' }],
  touch: { move: 'the ARROW buttons', jump: 'the JUMP button', power: 'the POWER button', swap: 'the SWAP button', down: 'the GO button' },
};

// The second game names one key for each button: player one's left hand rests on J K L, player two's right hand on F and R.
export const KEYS2 = [
  { move: 'ARROWS', jump: 'UP', power: 'L', swap: 'K', item: 'J', down: 'DOWN' },
  { move: 'A D', jump: 'W', power: 'F', swap: 'Q', item: 'R', down: 'S' },
];

export function makePads(scene, players) {
  const kb = scene.input.keyboard;
  const key = (c) => kb.addKey(c);
  const just = (keys) => keys.map((k) => Phaser.Input.Keyboard.JustDown(k)).some(Boolean);
  const held = (keys) => keys.some((k) => k.isDown);
  const pads = (players === 2 ? TWO : ONE).map((m, i) => {
    const k = {}, t = i === 0; // the touch buttons belong to player one
    for (const n of Object.keys(m)) k[n] = m[n].map(key);
    const tap = (name) => t && Touch.just(name);
    return {
      left: () => held(k.left) || (t && Touch.left), right: () => held(k.right) || (t && Touch.right), jump: () => held(k.jump) || (t && Touch.jump),
      power: () => held(k.power) || (t && Touch.power), swap: () => held(k.swap) || (t && Touch.swap), // held down (the second game combines buttons)
      jumpJust: () => { const a = just(k.jump), b = tap('jump'); return a || b; },
      powerJust: () => { const a = just(k.power), b = tap('power'); return a || b; },
      swapJust: () => { const a = just(k.swap), b = tap('swap'); return a || b; },
      downJust: () => { const a = just(k.down), b = tap('down'); return a || b; },
      itemJust: () => { const a = just(k.item), b = tap('item'); return a || b; },
    };
  });
  // keys and buttons that move a conversation along (only ask while one is showing: asking uses the press up)
  const ok = [K.SPACE, K.ENTER, K.X, K.Z, K.F].map(key);
  return { pads, okJust: () => { const a = just(ok), b = Touch.just('jump'), c = Touch.just('power'); return a || b || c; } };
}
