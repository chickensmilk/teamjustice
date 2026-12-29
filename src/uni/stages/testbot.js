// A place to try the giant robot (not part of the story).
export default {
  id: 'testbot', name: 'THE ROBOT TEST FIELD', kind: 'walk', avatar: 'robot', music: 'uni_evil',
  look: { sky: ['#1a1040', '#6a3a8a', '#e08a6a'], fog: ['#a06a8a', 2000, 9000], sun: { dir: [0.3, 0.5, 0.6], color: '#ffd0a0', power: 2.6 }, shadow: 900 },
  build(b) {
    const k = b.k, hill = (x, z) => Math.sin(x * 0.002) * 40 + Math.cos(z * 0.0024) * 30;
    b.terrain({ size: [8000, 8000], seg: 140, h: hill, color: (x, z, y, slope) => (slope > 0.2 ? '#6a4a6a' : '#8a5a7a') });
    b.spawn = [0, hill(0, 0), 0];
    for (let i = 0; i < 60; i++) { const x = (b.rnd() - 0.5) * 3000, z = 300 + b.rnd() * 2500, h = 30 + b.rnd() * 60; b.prop(k.grp({}, k.cone(14, h, '#3a2a4a', { at: [0, h / 2, 0] })), { at: [x, hill(x, z), z], solid: [16, h, 16] }); }
    b.box(300, 40, 300, '#4a3a5a', { at: [0, hill(0, 500), 500] });
    b.gemLine([0, 150], [0, 400], 6);
    b.foe('inkbrute', 300, 600); b.foe('inkling', -200, 500, { s: 3 }); b.foe('inkbat', 0, 900, { s: 3 });
    b.checkpoint(200, 100);
    b.use('pad', { at: [0, hill(0, 1200), 1200], prompt: 'BLAST OFF' });
  },
  async script(sc) {
    sc.guide('WALK TO THE LAUNCH PAD', [0, 0, 1200]);
    await sc.event('use:pad');
    sc.launch(); await sc.wait(2.5); sc.done();
  },
};
