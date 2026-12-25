// Keyboard controls. One player may use either side of the keyboard; two players split it.
import Phaser from 'phaser';

const K = Phaser.Input.Keyboard.KeyCodes;
const ONE = [{
  left: [K.LEFT, K.A], right: [K.RIGHT, K.D], down: [K.DOWN, K.S],
  jump: [K.SPACE, K.UP, K.W, K.Z], power: [K.X, K.F, K.ENTER, K.J], swap: [K.C, K.Q, K.SHIFT, K.K],
}];
const TWO = [
  { left: [K.LEFT], right: [K.RIGHT], down: [K.DOWN], jump: [K.UP, K.SPACE], power: [K.ENTER, K.PERIOD, K.L], swap: [K.FORWARD_SLASH, K.COMMA, K.P] },
  { left: [K.A], right: [K.D], down: [K.S], jump: [K.W], power: [K.F, K.G], swap: [K.Q, K.E] },
];
export const HELP = {
  1: { move: 'ARROW KEYS', jump: 'SPACE', power: 'X', swap: 'C', down: 'DOWN ARROW' },
  2: [{ move: 'ARROW KEYS', jump: 'UP', power: 'ENTER', swap: '/', down: 'DOWN' }, { move: 'A and D', jump: 'W', power: 'F', swap: 'Q', down: 'S' }],
};

export function makePads(scene, players) {
  const kb = scene.input.keyboard;
  const cache = {};
  const key = (c) => (cache[c] ||= kb.addKey(c));
  const just = (keys) => keys.map((k) => Phaser.Input.Keyboard.JustDown(k)).some(Boolean);
  const held = (keys) => keys.some((k) => k.isDown);
  const pads = (players === 2 ? TWO : ONE).map((m) => {
    const k = {};
    for (const n of Object.keys(m)) k[n] = m[n].map(key);
    return {
      left: () => held(k.left), right: () => held(k.right), jump: () => held(k.jump),
      jumpJust: () => just(k.jump), powerJust: () => just(k.power), swapJust: () => just(k.swap), downJust: () => just(k.down),
    };
  });
  // keys that move a conversation along
  const ok = [K.SPACE, K.ENTER, K.X, K.Z, K.F].map(key);
  return { pads, okJust: () => just(ok) };
}
