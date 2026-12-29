// A place to try the walking engine (not part of the story).
export default {
  id: 'test', name: 'THE TEST FIELD', kind: 'walk', avatar: 'hero', music: 'uni_home',
  look: { sky: ['#2a62d8', '#8fc8ff', '#e0f2ff'], fog: ['#c8e4ff', 700, 3200], sun: { dir: [0.45, 0.8, 0.35], color: '#fff2d0', power: 2.8 }, amb: { sky: '#bcd8ff', ground: '#6a8a5a', power: 1 } },
  build(b) {
    const k = b.k, hill = (x, z) => Math.sin(x * 0.006) * 22 + Math.cos(z * 0.008) * 18 + Math.max(0, 60 - Math.hypot(x - 300, z - 200) * 0.3);
    b.terrain({ size: [2400, 2400], seg: 110, h: hill, color: (x, z, y, slope) => (slope > 0.25 ? '#8a7a5a' : y > 50 ? '#7fd070' : '#5fbf5a') });
    b.spawn = [0, hill(0, 0), 0];
    b.box(80, 12, 80, '#d8c8a0', { at: [0, hill(0, 140), 140] });
    b.box(60, 30, 60, '#c8b890', { at: [90, hill(90, 140), 140], r: 3 });
    b.box(60, 52, 60, '#b8a880', { at: [160, hill(160, 140), 140], r: 3 });
    b.box(200, 60, 14, '#a08a70', { at: [-200, hill(-200, 100), 100], yaw: 0.5 });
    b.platform({ at: [240, 70, 140], size: [60, 8, 60], to: [420, 110, 140], secs: 3 });
    b.gemLine([0, 80], [0, 300], 8); b.gemRing(160, hill(160, 140) + 70, 140, 30, 6);
    b.heart(-60, hill(-60, 60) + 14, 60);
    b.bounce(-100, 0);
    b.checkpoint(60, -80);
    b.model('tree', { at: [-150, hill(-150, -120), -120], solid: [14, 60, 14] });
    b.npc('rep', 'reporter', { at: [70, hill(70, 60), 60], ry: -2, name: 'NEWS REPORTER', lines: ['This is the test field.', 'Everything here is for trying things out.'] });
    b.sign('JUMP ON THE BLOCKS!', { at: [-40, hill(-40, 120), 120] });
    b.foe('inkling', -80, 260); b.foe('inkling', -40, 300, { group: 'a' }); b.foe('inkbat', 40, 320, { group: 'a' }); b.foe('inkspitter', 200, 380);
    b.target('lamp', { at: [-200, hill(-200, 200) + 30, 200], needs: 'fire' });
    b.add(k.ball(8, '#5a4a3a', { at: [-200, hill(-200, 200) + 30, 200] }), { name: 'lampball' });
    b.trigger('far', { at: [0, 420], r: 80 });
  },
  async script(sc) {
    sc.guide('WALK TO THE REPORTER', 'rep');
    sc.on('hit:lamp', () => { sc.toast('THE LAMP IS LIT!'); sc.flash([-200, 60, 200], '#ffb040', 3, 200, 1); });
    sc.on('clear:a', () => sc.toast('GROUP A IS BEATEN!'));
    await sc.event('talked:rep');
    sc.guide('GO NORTH', [0, 0, 420]);
    await sc.event('enter:far');
    await sc.say([['inferno', 'We made it!'], ['water', 'That was easy.']]);
    sc.done();
  },
};
