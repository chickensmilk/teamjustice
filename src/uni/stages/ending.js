// Stage 17: HOME AT LAST. The Justice Titan has landed back on Beta after six universes. A sunny festival: the whole town,
// heroes of every league in pairs, the giant robot standing proudly behind the town, both starships parked, fireworks.
// Walk about freely as any hero, talk to everybody, find 10 festival stars for fun, then climb on the stage in the square
// for the last big cheer. "And they all lived happily ever after."
import { gfx } from '../gfx.js';
import { P, H, TOWN, SEA, LOOKS, buildBeta, betaCmds, repModel, has, starModel, board } from './_beta.js';

const S = (x, z, dy = 0) => [x, H(x, z) + dy, z];
const FRIENDS = [ // [id, x, z, name, line]
  ['sunny', -64, -470, 'SUNNY', 'Two leagues of niceness, one league of justice, and pancakes for all. Best day ever!'],
  ['hum', 96, -486, 'HUM', 'I wrote a song about the Justice Titan. It goes: STOMP, STOMP, HOORAY!'],
  ['clink', 150, -30, 'CLINK', 'I stuck forty festival flags to the Titan with magnets. It looks very handsome.'],
  ['ooma', -150, 40, 'OOMA', 'In my time we had no fireworks. Only volcanoes. I like fireworks better!'],
  ['amber', -210, -610, 'AMBER', 'I will keep this day in amber for ever. Well... a picture of it.'],
  ['pixel', 204, -560, 'PIXEL', 'In the future, today is a holiday. I checked. It is called HOME AT LAST DAY.'],
  ['neon', 60, 232, 'NEON', 'Six universes, and yours has the best ice cream. I counted every flavour.'],
  ['grav', -330, 262, 'GRAV', 'Electro let me hold the Titan up with gravity while he polished its feet.'],
];
const STARS = [[0, 236, 16], [P.LIGHT[0] - 90, P.LIGHT[1] + 70, 18], [P.PARK[0], P.PARK[1], 20], [P.POND[0], P.POND[1], -3], [P.WM[0] + 40, P.WM[1] - 30, 0], [P.PIER[0], P.PIER[1] - 170, 1], [P.LF[0] - 120, P.LF[1] + 90, 26], [P.TM[0] - 70, P.TM[1] + 40, 16], [-500, -930, 16], [P.HANGAR[0], P.HANGAR[1] - 130, 16]];

export default {
  id: 'ending', name: 'HOME AT LAST', sub: 'THE FESTIVAL OF HEROES', kind: 'walk', avatar: 'hero', music: 'uni_ending',
  look: LOOKS.festival,
  cmds: { ...betaCmds },
  build(b) {
    const k = b.k, r = b.rnd, B = buildBeta(b, { time: 'festival', ships: 2, timeMachine: true, lift: true, sails: true, stage: true }), Y = TOWN, [sx, sz] = P.SQ, [tx, tz] = P.STAGE;
    b.spawn = [0, H(0, 140), 140]; b.spawnYaw = Math.PI;
    const COLS = ['#ff5a5a', '#ffd23f', '#58c46a', '#5ab8ff', '#b57aff', '#ff8fc0', '#ff9a2e'];

    // ---- the Justice Titan, standing proudly behind the town
    const tz0 = 1010, ty = H(-40, tz0) - 6, titan = b.model('titan', { at: [-40, ty, tz0], ry: Math.PI, s: 6.2, id: 'titan' }); titan.always = true;
    b.solid(null, { at: [-40, ty, tz0], size: [1, 300, 1], r: 150 });

    // ---- bunting: round the square, across the main street, on the base
    const bunting = (x0, y0, z0, x1, y1, z1, n = 10) => { const g = k.grp({}), yaw = Math.atan2(x1 - x0, z1 - z0); for (let i = 0; i <= n; i++) { const t = i / n, sag = Math.sin(t * Math.PI) * 9; g.add(k.cone(3.6, 8, COLS[(i + Math.abs((x0 + z0) | 0)) % COLS.length], { at: [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - sag - 4, z0 + (z1 - z0) * t], rot: [Math.PI, yaw, 0], seg: 3, s: [1, 1, 0.3] })); } g.add(k.tube([[x0, y0, z0], [(x0 + x1) / 2, (y0 + y1) / 2 - 9, (z0 + z1) / 2], [x1, y1, z1]], 0.35, '#ffffff', { seg: 10 })); b.batch(x0, z0).add(g); };
    for (let i = 0; i < 8; i++) { const a0 = (i / 8) * 6.283 + 0.39, a1 = ((i + 1) / 8) * 6.283 + 0.39; bunting(sx + Math.cos(a0) * 236, Y + 50, sz + Math.sin(a0) * 236, sx + Math.cos(a1) * 236, Y + 50, sz + Math.sin(a1) * 236, 12); bunting(sx + Math.cos(a0) * 236, Y + 50, sz + Math.sin(a0) * 236, sx, Y + 66, sz, 14); }
    for (const z of [180, 60, -60, -165, -290]) { for (const s of [-1, 1]) if (z !== 180 && z !== -165) b.prop(k.grp({}, k.cyl(1.4, 2, 62, '#ffffff', { at: [0, 31, 0], seg: 6 }), k.ball(3, '#ffd23f', { at: [0, 63, 0] })), { at: [s * 150, Y, z] }); bunting(-150, Y + (z === 180 || z === -165 ? 50 : 60), z, 150, Y + (z === 180 || z === -165 ? 50 : 60), z, 16); }
    bunting(-140, H(0, 330) + 94, 252, -48, H(0, 330) + 150, 272, 8); bunting(140, H(0, 330) + 94, 252, 48, H(0, 330) + 150, 272, 8);
    // ---- balloons
    const balloons = (x, z, n = 5) => { const g = k.grp({}); for (let i = 0; i < n; i++) { const ox = (r() - 0.5) * 16, oz = (r() - 0.5) * 16, h = 34 + r() * 22; g.add(k.cyl(0.25, 0.25, h, '#ffffff', { at: [ox / 2, h / 2, oz / 2], rot: [oz * 0.012, 0, -ox * 0.012], seg: 4 }), k.ball(6.5, COLS[(i + Math.abs(x | 0)) % COLS.length], { at: [ox, h + 5, oz], s: [1, 1.15, 1], rough: 0.25, seg: 10 })); } g.add(k.box(5, 5, 5, '#8a5a3a', { at: [0, 2.5, 0] })); b.prop(g, { at: S(x, z) }); };
    [[tx - 150, tz + 60], [tx + 150, tz + 60], [-110, 236], [110, 236], [-176, -316], [176, -316], [P.TM[0] - 60, P.TM[1] + 70], [P.LF[0] - 215, P.LF[1] - 20], [B.mazeIn[0] + 30, B.mazeIn[2] + 62], [-64, -640], [64, -640]].forEach(([x, z]) => balloons(x, z));
    // ---- festival stalls down the main street, somebody of the town behind each
    ['PANCAKES', 'LEMONADE', 'CAPES', 'POPCORN', 'MASKS', 'STAR CAKES'].forEach((name, i) => {
      const s = i % 2 ? 1 : -1, z = 80 - Math.floor(i / 2) * 130, c = COLS[i], g = k.grp({}, k.box(54, 16, 22, '#fff4dc', { at: [0, 8, 0], r: 1 }), k.box(56, 2, 24, c, { at: [0, 17, 0] }), k.box(2.4, 46, 2.4, '#8a5a3a', { at: [-26, 23, -10] }), k.box(2.4, 46, 2.4, '#8a5a3a', { at: [26, 23, -10] }), k.box(2.4, 40, 2.4, '#8a5a3a', { at: [-26, 20, 10] }), k.box(2.4, 40, 2.4, '#8a5a3a', { at: [26, 20, 10] }), board(name, 50, 9, c, '#ffffff', { at: [0, 42, 13.6], rot: [-0.25, 0, 0] }));
      for (let j = 0; j < 6; j++) g.add(k.box(9.4, 1.6, 30, j % 2 ? '#ffffff' : c, { at: [-23.5 + j * 9.4, 44, 0], rot: [0.25, 0, 0] }));
      for (let j = 0; j < 4; j++) g.add(k.ball(3, COLS[(i + j + 2) % COLS.length], { at: [-18 + j * 12, 20.5, 2], s: [1, 0.6, 1], seg: 8 }));
      b.prop(g, { at: [s * 118, Y, z], ry: s < 0 ? Math.PI / 2 : -Math.PI / 2 }); b.solid(null, { at: [s * 118, Y, z], size: [24, 18, 56] });
      b.prop('beta_person', { at: [s * 136, Y, z], ry: s < 0 ? Math.PI / 2 : -Math.PI / 2, variant: 60 + i * 3, act: i % 2 ? 'cheer' : 'idle', t: i });
    });

    // ---- the crowd: heroes of every league, in pairs, and the people of the town
    const CROWD = has('crowdhero'), others = ['bea', 'patch', 'kinno', 'magmara', 'byte', 'comet'];
    let v = 0;
    const one = (x, z, ry, act) => { if (CROWD) b.prop('crowdhero', { at: S(x, z), ry, variant: v % 60, act, t: v * 0.7, solid: 8 }); else b.prop(v % 3 ? 'beta_person' : 'hero_' + others[(v / 3 | 0) % others.length], { at: S(x, z), ry, variant: v + 70, act, t: v * 0.7, solid: 8 }); v++; };
    const pair = (x, z, face, act = 'idle') => { const px = Math.cos(face) * 13, pz = -Math.sin(face) * 13; one(x - px, z - pz, face + 0.25, act); one(x + px, z + pz, face - 0.25, v % 4 === 1 ? 'cheer' : act); };
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.08 + (i / 8) * 0.84), x = tx + Math.cos(a) * (150 + (i % 2) * 34), z = tz + 60 + Math.sin(a) * (120 + (i % 2) * 30); if (Math.hypot(x - sx, z - sz) < 84) continue; pair(x, z, Math.atan2(tx - x, tz - z), i % 3 ? 'cheer' : 'idle'); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.2, x = sx + Math.cos(a) * 196, z = sz + 40 + Math.sin(a) * 150; if (z < sz - 60 || Math.abs(x) < 50) continue; pair(x, z, Math.atan2(sx - x, sz - z)); }
    for (const [x, z] of [[-170, 150], [170, 130], [-60, 250], [150, -100], [-150, -230], [150, -250], [-150, -100], [300, 232], [-260, 236], [P.TM[0] - 30, P.TM[1] + 80], [P.LF[0] - 190, P.LF[1] + 40], [-420, -540], [430, -500], [-30, -820]]) pair(x, z, Math.atan2(-x * 0.3, (z > 200 ? 100 : -560) - z));
    [[-90, -610, 5], [118, -606, 8], [-36, -630, 11], [-250, -470, 14], [250, -450, 17], [40, 120, 24], [-44, 100, 29], [220, -640, 36], [-120, -700, 43], [130, -700, 55]].forEach(([x, z, q]) => b.prop('beta_person', { at: S(x, z), ry: Math.atan2(tx - x, tz - z), variant: q, act: q % 2 ? 'cheer' : 'idle', t: q }));

    // ---- friends to talk to
    const REP = repModel();
    b.npc('reporter', REP, { at: S(-150, -690), ry: 0.5, name: 'NEWS REPORTER', lines: ['This is BETA NEWS, with the best news there ever was: THEY ARE HOME!', 'And Octavia? She has floated off to the far side of everything, for a very long nap.', 'She sent a postcard. It says: "SORRY ABOUT ALL THE SWATTING. LOVE, OCTAVIA."', 'The postcard is as big as a moon. Nobody knows where to put it.'] });
    for (const [id, x, z, name, line] of FRIENDS) b.npc(id, 'hero_' + id, { at: S(x, z), ry: Math.atan2(-x, (z > 0 ? 60 : -560) - z), name, lines: [line] });
    b.npc('baker', 'beta_person', { at: S(214, -384), ry: -2.2, variant: 21, name: 'THE BAKER', lines: ['I baked a pancake as big as the fountain. Boulder is guarding it.', 'I am not sure "guarding" is the right word.'] });
    b.npc('kid', 'beta_person', { at: S(-40, -500), ry: 2.6, variant: 47, s: 0.72, name: 'A YOUNG FAN', lines: ['You went to SIX universes? And a giant kitten? And a donut planet?', 'When I grow up I am going to be a hero too. I already have the cape!'] });
    b.npc('miller', 'beta_person', { at: [B.liftAt[0] + 70, H(B.liftAt[0] + 70, B.liftAt[2] + 60), B.liftAt[2] + 60], ry: 1.6, variant: 33, name: 'THE MILLER', lines: ['The Titan waved at my windmill. My windmill waved back. Lovely manners.'] });
    b.npc('fisher', 'beta_person', { at: [P.PIER[0], 10, P.PIER[1] - 130], ry: 3.1, variant: 40, name: 'THE FISHER', lines: ['The polite fish came back, with his whole family, to watch the fireworks.'] });
    b.sign("ELECTRO'S WORKSHOP. THE SURPRISE IS OUT: IT IS STANDING BEHIND THE TOWN!", { at: [B.hangarDoor[0] + 86, H(B.hangarDoor[0] + 86, B.hangarDoor[2] - 30), B.hangarDoor[2] - 30], ry: Math.PI });
    b.sign('THE FESTIVAL OF HEROES! FIND 10 FESTIVAL STARS, THEN CLIMB ON THE STAGE IN THE SQUARE.', { at: S(84, 112), ry: Math.PI });

    // ---- ten festival stars, the stage, gems
    STARS.forEach(([x, z, dy], i) => b.item('star' + i, starModel(), { at: [x, (i === 2 ? Y : i === 3 ? B.island : i === 4 ? B.mesaTop : i === 5 ? 8 : b.ground(x, z)) + 18, z], r: 22 }));
    b.use('cheer', { at: [tx, B.stageTop, tz + 6], r: 90, prompt: 'START THE BIG CHEER', once: true });
    b.checkpoint(-70, -330); b.heart(-150, Y + 16, -520);
    b.gemRing(sx, Y + 14, sz, 100, 10); b.gemLine([tx - 100, B.stageTop + 14, tz], [tx + 100, B.stageTop + 14, tz], 6); b.gemRing(P.POND[0], B.island + 16, P.POND[1], 44, 6); b.gemRing(P.WM[0] + 40, B.mesaTop + 16, P.WM[1] - 30, 62, 8);
    b.gem(B.pads[0][0], SEA + 22, B.pads[0][1]); b.gem(B.pads[2][0], SEA + 22, B.pads[2][1]);

    // ---- fireworks (only to look at)
    let fT = 1.5, fi = 0;
    b.tick((t, dt) => { fT -= dt; if (fT > 0) return; fT = 0.5 + Math.random() * 0.9; const c = gfx.camera.position, a = Math.random() * 6.283, d = 250 + Math.random() * 500, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, y = 260 + Math.random() * 180, col = COLS[fi++ % COLS.length]; gfx.burst({ x, y, z }, { n: 34, colors: [col, '#ffffff'], speed: 150, life: 1.1, size: 7, grav: 70, drag: 1.2 }); gfx.flash(x, y, z, col, 1.2, 400, 0.25); });
  },

  async script(sc) {
    const w = sc.w, B = w.beta, Y = TOWN, [tx, tz] = P.STAGE;
    let stars = 0;
    const guide = () => sc.guide('ENJOY THE FESTIVAL! TALK TO YOUR FRIENDS, FIND FESTIVAL STARS (' + stars + ' OF 10). WHEN YOU ARE READY: CLIMB ON THE STAGE', 'cheer');
    for (let i = 0; i < 10; i++) sc.on('item:star' + i, () => { stars++; sc.toast(stars < 10 ? 'FESTIVAL STAR ' + stars + ' OF 10!' : 'ALL 10 FESTIVAL STARS! YOU ARE THE STAR OF THE FESTIVAL!', 3); if (stars === 10) { sc.sfx('u_win'); for (let j = 0; j < 6; j++) sc.burst([w.players[0].x + (j - 2.5) * 40, w.players[0].y + 120, w.players[0].z], { n: 30, colors: ['#ffe14d', '#ffffff', '#ff8fc0'], speed: 140, life: 1.2, size: 7, grav: 60 }); } guide(); });
    await sc.cam({ pos: [150, Y + 60, -40], look: [-40, 330, 1010], secs: 0 });
    await sc.wait(1.4);
    await sc.say([[null, 'Six universes later... the JUSTICE TITAN lands on planet BETA. Home at last!'], ['inferno', 'We did it, team. ALL the teams!'], ['electro', 'And I parked the Titan perfectly. Mostly. The hill was already a bit flat.'], ['boulder', 'Do I smell pancakes?'], ['shine', 'You smell a whole FESTIVAL. It is for us. Come on!']]);
    sc.camBack();
    guide();
    await sc.event('use:cheer');

    // ---- the last big cheer
    sc.guide(null); sc.freeze(true);
    sc.tele(tx, B.stageTop, tz + 4, 0);
    sc.cam({ pos: [tx + 40, Y + 70, tz + 250], look: [tx, Y + 50, tz], secs: 0 });
    await sc.wait(0.6);
    await sc.say([['inferno', 'Friends from long ago! Friends from the years to come! Friends from next door!'], ['water', 'Alone, each of us is one hero. Together, we are as big as a galaxy.'], ['boulder', 'And together we have pancakes for EVERYBODY!'], ['sunny', 'Three cheers for the heroes of the universes!']]);
    for (const n of w.npcs) sc.act(n.id, 'cheer');
    sc.act('titan', 'cheer'); for (const p of w.players) p.cheer = 30;
    for (let i = 0; i < 3; i++) {
      sc.banner(['HIP, HIP...', 'HIP, HIP...', 'HIP, HIP...'][i], 'HOORAY!', 1.4); sc.sfx('u_win'); sc.shake(2, 0.4);
      for (let j = 0; j < 5; j++) sc.burst([tx - 200 + j * 100, Y + 150 + (j % 2) * 60, tz - 40], { n: 40, colors: [['#ff5a5a', '#ffd23f', '#5ab8ff'][i], '#ffffff'], speed: 170, life: 1.3, size: 8, grav: 60 });
      await sc.wait(1.5);
    }
    sc.cam({ pos: [tx + 60, Y + 190, tz + 620], look: [-40, 300, 1010], secs: 5 });
    await sc.wait(1.2);
    sc.banner('AND THEY ALL LIVED', 'HAPPILY EVER AFTER.', 5);
    await sc.wait(4.6);
    sc.done();
  },
};
