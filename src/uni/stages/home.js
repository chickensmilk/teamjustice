// Stage 1: TEAM JUSTICE BASE. The very first stage: it teaches how to move, look, jump, use a power and swap heroes, tells the
// three secret tricks, then the news: OCTAVIA is coming. Electro's upgraded starship needs its 3 power cells, which the
// first INKLINGS have run off with: the park maze, the pond and Windmill Hill, in any order. Then everybody gets in.
import { input } from '../input.js';
import { angDiff } from '../world.js';
import { P, H, TOWN, SEA, LOOKS, buildBeta, betaCmds, mesa, repModel, board, either } from './_beta.js';

const S = (x, z, dy = 0) => [x, H(x, z) + dy, z];

export default {
  id: 'home', name: 'TEAM JUSTICE BASE', sub: 'PLANET BETA', kind: 'walk', avatar: 'hero', music: 'uni_home',
  look: LOOKS.day,
  cmds: { ...betaCmds },
  build(b) {
    const k = b.k, B = buildBeta(b, { time: 'day', screen: true, ships: 1 }), Y = TOWN;
    b.spawn = [0, H(0, 150), 150]; b.spawnYaw = Math.PI;

    // ---- the training street, from the base down to the square
    b.gemLine([0, 110], [0, 30], 5);
    b.sign('WELCOME TO TEAM JUSTICE BASE! FOLLOW THE GEMS DOWN THE STREET.', { at: S(84, 112), ry: Math.PI });
    b.trigger('t_move', { box: [-900, -2000, 900, 40] });
    b.box(250, 13, 12, '#e8c080', { at: [0, Y, -20], r: 2 });
    b.sign('A LITTLE WALL. JUMP OVER IT!', { at: S(140, 4), ry: Math.PI });
    b.trigger('t_j1', { box: [-900, -2000, 900, -45] });
    b.box(90, 38, 70, '#ffcf40', { at: [0, Y, -100], r: 3 }); b.box(94, 4, 74, '#e8404a', { at: [0, Y + 38, -100] });
    b.gemLine([-26, Y + 58, -100], [26, Y + 58, -100], 3);
    b.sign('A BIG BLOCK. HOLD THE JUMP BUTTON LONGER TO JUMP HIGHER!', { at: S(74, -62), ry: Math.PI });
    b.trigger('t_j2', { box: [-47, -137, 47, -63] }, { y0: Y + 34 });
    b.trigger('t_p2', { box: [-900, -2000, 900, -165] });
    const balloon = (c) => k.grp({}, k.cyl(0.4, 0.4, 22, '#ffffff', { at: [0, 11, 0], seg: 5 }), k.ball(10, c, { at: [0, 30, 0], s: [1, 1.15, 1], rough: 0.25 }), k.cone(2, 3, c, { at: [0, 19.5, 0], seg: 6 }));
    [[0, -222, '#ff5a5a'], [-52, -232, '#5ab8ff'], [52, -232, '#ffd23f']].forEach(([x, z, c], i) => { b.add(balloon(c), { at: [x, Y, z], name: 'balloon' + i }); b.target('pop' + i, { at: [x, Y + 30, z], r: 15, needs: 'any' }); });
    b.sign('PRACTICE BALLOONS. POP THEM WITH YOUR POWER!', { at: S(92, -200), ry: Math.PI });
    b.trigger('t_p3', { box: [-900, -2000, 900, -262] }); b.trigger('t_p4', { box: [-900, -2000, 900, -338] });
    // a torch only fire can light, a water jet only ice can freeze
    b.add(k.grp({}, k.cyl(3, 4, 22, '#8a5a3a', { at: [0, 11, 0], seg: 8 }), k.cyl(9, 5, 7, '#6a7890', { at: [0, 25, 0], seg: 10, metal: 0.5, rough: 0.4 })), { at: [-50, Y, -300] });
    b.add(k.grp({}, k.cone(7, 18, '#ff8a1c', { at: [0, 9, 0], glow: 2.6, seg: 8 }), k.cone(4, 11, '#ffe14d', { at: [0, 6, 0], glow: 3, seg: 8 })), { at: [-50, Y + 28, -300], name: 'flame' }).visible = false;
    b.target('torch', { at: [-50, Y + 28, -300], r: 18, needs: 'fire' });
    b.add(k.grp({}, k.cyl(12, 14, 6, '#e6dcc6', { at: [0, 3, 0], seg: 12 }), k.cyl(3, 3, 6, '#8a94a8', { at: [0, 8, 0], seg: 8 })), { at: [50, Y, -300] });
    b.add(k.grp({}, k.cyl(2.4, 3.4, 26, '#7fd0ff', { at: [0, 13, 0], opacity: 0.7, glow: 0.6, seg: 8 }), k.ball(6, '#bfeaff', { at: [0, 27, 0], opacity: 0.7, s: [1, 0.5, 1] })), { at: [50, Y + 10, -300], name: 'jet' });
    b.add(k.grp({}, k.cone(6, 30, '#dff6ff', { at: [0, 15, 0], seg: 6, flat: true, glow: 0.6 }), k.cone(4, 14, '#ffffff', { at: [5, 7, 3], seg: 6, flat: true }), k.cone(4, 12, '#bfeaff', { at: [-5, 6, -2], seg: 6, flat: true })), { at: [50, Y + 10, -300], name: 'jetIce' }).visible = false;
    b.target('jet', { at: [50, Y + 26, -300], r: 18, needs: 'ice' });
    b.sign('THE TORCH NEEDS FIRE (INFERNO). THE WATER JET NEEDS ICE (ICY). SWAP HEROES!', { at: S(0, -278), ry: Math.PI });
    // the secret tricks: a high rock to fly up to, a row of practice dummies for the team wave
    const ledgeTop = Y + 104; mesa(b, 108, -352, 34, Y - 2, ledgeTop, { rock: '#d8b890', top: '#ffcf40' });
    b.gemRing(108, ledgeTop + 16, -352, 18, 6); b.heart(108, ledgeTop + 16, -352);
    b.sign('SECRET TRICK: PRESS JUMP AND POWER TOGETHER TO FLY UP!', { at: S(60, -322), ry: Math.PI });
    const dummy = () => k.grp({}, k.cyl(2, 2, 14, '#8a5a3a', { at: [0, 7, 0], seg: 6 }), k.ball(9, '#7a4ad8', { at: [0, 20, 0], s: [1, 1.1, 0.8] }), k.ball(2.4, '#ffffff', { at: [-3.4, 22, 6.4] }), k.ball(2.4, '#ffffff', { at: [3.4, 22, 6.4] }), k.box(8, 1.4, 1, '#2a1a4a', { at: [0, 17, 7.4] }));
    for (let i = 0; i < 5; i++) { b.add(dummy(), { at: [-108, Y, -330 - i * 19], name: 'dummy' + i }); b.target('dum' + i, { at: [-108, Y + 18, -330 - i * 19], r: 13, needs: 'any' }); }
    b.sign('SECRET TRICK: HOLD SWAP AND POWER TOGETHER FOR A TEAM WAVE. BLAST THE DUMMIES!', { at: S(-66, -306), ry: Math.PI });

    // ---- the square: the news crew and the people of the town
    const REP = repModel();
    b.npc('reporter', REP, { at: S(36, -672), ry: 0, name: 'NEWS REPORTER', act: 'idle' });
    b.prop(k.grp({}, k.box(3, 30, 3, '#3a466a', { at: [0, 15, 0] }), k.box(12, 9, 16, '#2a2a34', { at: [0, 34, 0], r: 1 }), k.cyl(3.4, 3.4, 6, '#5ab8ff', { at: [0, 34, -10], rot: [Math.PI / 2, 0, 0], seg: 10, glow: 0.4 }), k.ball(1.4, '#ff3030', { at: [4, 39.4, -4], glow: 3 })), { at: S(64, -620), ry: 0.4 });
    b.npc('camera', 'beta_person', { at: S(72, -606), ry: 2.8, variant: 3, name: 'CAMERA OPERATOR', lines: ['Shh! We are live in three... two...', 'Oh. You may talk. I always wanted to say that.'] });
    [[-70, -640, 5], [-104, -668, 8], [-36, -676, 11], [112, -640, 14], [-140, -630, 17]].forEach(([x, z, v]) => b.prop('beta_person', { at: S(x, z), ry: Math.atan2(P.STAGE[0] - x, P.STAGE[1] - z), variant: v, t: v }));
    b.npc('baker', 'beta_person', { at: S(214, -384), ry: -2.2, variant: 21, name: 'THE BAKER', lines: ['Fresh hero buns! Shaped like little capes.', 'Boulder already ate nine. I counted.'] });
    b.npc('gardener', 'beta_person', { at: S(B.mazeIn[0] + 46, B.mazeIn[2] + 58), ry: 1.2, variant: 26, name: 'THE GARDENER', lines: ['My maze is one long lane around a room in the middle.', 'Brambles grew across it. Only FIRE burns brambles!', 'And the garden gate runs on LIGHTNING. Ask Electro.'] });
    b.npc('miller', 'beta_person', { at: [B.vane[0] + 40, H(B.vane[0] + 40, B.vane[2] + 30), B.vane[2] + 30], ry: 1.6, variant: 33, name: 'THE MILLER', lines: ['No wind today. My windmill stands still, and so does my lift.', 'Blow on the little pinwheel. A good gust of WIND wakes everything up!'] });
    b.npc('fisher', 'beta_person', { at: [P.PIER[0], 10, P.PIER[1] - 160], ry: 3.1, variant: 40, name: 'THE FISHER', lines: ['I caught a boot, a kettle and a very polite fish.', 'I let the fish go. He said thank you.'] });
    b.npc('kid', 'beta_person', { at: S(P.PARK[0] + 300, P.PARK[1] - 236), ry: 1.1, variant: 47, s: 0.72, name: 'A YOUNG FAN', lines: ['When I grow up I want to be a hero!', 'My power will be... turning broccoli into cake.'] });
    b.npc('swimmer', 'beta_person', { at: S(P.POND[0] - 336, P.POND[1] + 96), ry: 1.5, variant: 52, name: 'THE POND KEEPER', lines: ['The pond is deep. Hop on the lily pads; one of them drifts.', 'Or let ICY hit the blue snow post down south: a bridge of ice!'] });

    // ---- the park maze: brambles (fire) and a lightning gate (bolt)
    const g1 = B.mazeGate1, g2 = B.mazeGate2, thorn = k.grp({});
    for (let i = 0; i < 9; i++) { const z = -40 + i * 10, y = 10 + (i % 3) * 13; thorn.add(k.ball(13, i % 2 ? '#2f6a3a' : '#3a7a44', { at: [(i % 2) * 6 - 3, y, z], s: [1, 0.9, 1.2], seg: 8, flat: true }), k.cone(2.4, 9, '#a03ad8', { at: [8, y + 6, z], rot: [0, 0, -1], seg: 5 }), k.cone(2.4, 9, '#a03ad8', { at: [-8, y + 8, z + 4], rot: [0, 0, 1], seg: 5 })); }
    b.add(thorn, { at: g1, name: 'bramble' }); b.solid(null, { at: g1, size: [26, 60, 92], id: 'bramble' }); b.target('t_bramble', { at: [g1[0], g1[1] + 22, g1[2]], r: 36, needs: 'fire' });
    const gate = k.grp({}, k.box(6, 56, 8, '#3a466a', { at: [-31, 28, 0] }), k.box(6, 56, 8, '#3a466a', { at: [31, 28, 0] }), k.ball(5, '#ffe14d', { at: [-31, 59, 0], glow: 1.2 }), k.ball(5, '#ffe14d', { at: [31, 59, 0], glow: 1.2 }));
    for (let i = 0; i < 5; i++) gate.add(k.box(58, 2.4, 2.4, '#7fd0ff', { at: [0, 8 + i * 10, 0], glow: 0.5 }));
    b.add(gate, { at: g2, name: 'egate' }); b.solid(null, { at: g2, size: [62, 60, 10], id: 'egate' }); b.target('t_egate', { at: [g2[0], g2[1] + 24, g2[2]], r: 26, needs: 'bolt' });
    b.sign('THE GATE RUNS ON LIGHTNING. ZAP IT (ELECTRO)!', { at: [g2[0] + 62, g2[1], g2[2] + 30], ry: 0 });
    b.trigger('a_maze', { box: [P.PARK[0] - 250, P.PARK[1] - 250, P.PARK[0] + 310, P.PARK[1] + 250] }, { once: false });
    b.heart(P.PARK[0] + 100, Y + 16, P.PARK[1] + 185);

    // ---- the pond: a bridge of ice (ice) besides the lily pads
    const [px, pz] = P.POND, ib = b.box(46, 7, 196, '#bff0ff', { at: [px, SEA - 2, pz - 176], id: 'icebridge', rough: 0.15, glow: 0.25 });
    ib.on = false; b.named.get('icebridge').visible = false;
    B.snow = [px, H(px, pz - 300), pz - 300];
    b.add(k.grp({}, k.cyl(3, 4, 26, '#8a94a8', { at: [0, 13, 0], seg: 8 }), k.ball(8, '#7fd0ff', { at: [0, 30, 0], glow: 1.4, seg: 6, flat: true }), k.box(20, 2, 2, '#ffffff', { at: [0, 30, 0] }), k.box(2, 20, 2, '#ffffff', { at: [0, 30, 0] })), { at: B.snow });
    b.target('t_ice', { at: [B.snow[0], B.snow[1] + 30, B.snow[2]], r: 20, needs: 'ice' });
    b.sign('THE SNOW POST. HIT IT WITH ICE (ICY) AND A BRIDGE FREEZES!', { at: [px + 44, H(px + 44, pz - 310), pz - 310], ry: Math.PI });
    b.trigger('a_pond', { at: [px, pz], r: 400 }, { once: false });
    b.heart(px + 30, B.island + 16, pz - 40);
    b.gem(B.pads[0][0], SEA + 22, B.pads[0][1]); b.gem(B.pads[2][0], SEA + 22, B.pads[2][1]); b.gemLine([px, SEA + 24, pz - 250], [px, SEA + 24, pz - 110], 5);

    // ---- Windmill Hill: a pinwheel only wind can turn starts the lift
    const pin = k.grp({}); for (let i = 0; i < 4; i++) pin.add(k.box(4, 14, 1, ['#ff5a5a', '#ffd23f', '#5ab8ff', '#58c46a'][i], { at: [Math.sin((i / 4) * 6.283) * 7, Math.cos((i / 4) * 6.283) * 7, 0], rot: [0, 0, -(i / 4) * 6.283 + 0.5] }));
    b.add(k.cyl(1.2, 1.6, 34, '#8a5a3a', { at: [0, 17, 0], seg: 6 }), { at: B.vane });
    const pw = b.add(pin, { at: [B.vane[0], B.vane[1] + 34, B.vane[2] + 2] }); b.tick((t, dt) => { pw.rotation.z += dt * (0.4 + b.beta.sailV * 9); });
    b.target('t_vane', { at: [B.vane[0], B.vane[1] + 34, B.vane[2]], r: 22, needs: 'wind' });
    b.sign('THE LIFT TO THE WINDMILL. IT ONLY RUNS WHEN THE WIND BLOWS (GUST)!', { at: [B.liftAt[0] + 60, H(B.liftAt[0] + 60, B.liftAt[2] - 50), B.liftAt[2] - 50], ry: Math.PI / 2 });
    b.trigger('a_mill', { at: P.WM, r: 380 }, { once: false });
    b.gemRing(P.WM[0] + 40, B.mesaTop + 16, P.WM[1] - 30, 60, 8); b.heart(P.WM[0] + 90, B.mesaTop + 16, P.WM[1] + 80);

    // ---- the launch field: the console for the power cells, a ramp of light into the ship
    const c = B.console, sh = B.ship;
    b.use('cells', { at: [c[0] - 22, c[1], c[2]], r: 60, prompt: 'PUT THE POWER CELLS IN', once: true, on: false });
    const ramp = b.add(k.grp({}, k.box(86, 2, 34, '#7fe0ff', { at: [0, 9, 0], rot: [0, 0, 0.2], glow: 2, opacity: 0.7 }), k.box(86, 2, 3, '#ffffff', { at: [0, 10, 17], rot: [0, 0, 0.2], glow: 2.6 }), k.box(86, 2, 3, '#ffffff', { at: [0, 10, -17], rot: [0, 0, 0.2], glow: 2.6 })), { at: [sh[0] - 120, sh[1], sh[2]], name: 'lightramp' });
    ramp.visible = false;
    b.trigger('board', { at: [sh[0] - 120, sh[2]], r: 76 }).on = false;
    b.sign('THE STARSHIP. UPGRADED BY ELECTRO. (IT STILL NEEDS ITS 3 POWER CELLS.)', { at: [c[0] - 10, c[1], c[2] + 50], ry: -Math.PI / 2 });
    b.add(board('LAUNCH FIELD', 70, 12, '#17409e', '#ffd23f'), { at: S(452, 296, 34), rot: [0, -1.1, 0] }); b.prop(k.box(3, 30, 3, '#8a5a3a', { at: [0, 15, 0] }), { at: S(452, 296) });

    b.checkpoint(-70, -420); b.checkpoint(B.mazeIn[0] + 50, B.mazeIn[2] - 40); b.checkpoint(px - 330, pz + 10); b.checkpoint(B.liftAt[0] + 90, B.liftAt[2] + 50); b.checkpoint(P.LF[0] - 215, P.LF[1] - 60);
    b.heart(-150, Y + 16, -520); b.heart(P.LF[0] - 190, H(P.LF[0] - 190, P.LF[1] + 120) + 16, P.LF[1] + 120);
  },

  async script(sc) {
    const w = sc.w, B = w.beta, N = () => input.names(0), REP = repModel(), Y = TOWN, [px, pz] = P.POND, [kx, kz] = P.PARK, [wx, wz] = P.WM;
    for (let i = 0; i < 3; i++) sc.on('hit:pop' + i, () => { sc.remove('balloon' + i); w.emit('popped'); sc.burst([[0, -52, 52][i], Y + 30, i ? -232 : -222], { n: 26, colors: ['#ff5a5a', '#ffd23f', '#5ab8ff', '#ffffff'], speed: 120, life: 0.6, size: 5 }); sc.sfx('u_enemy_pop'); });
    for (let i = 0; i < 5; i++) sc.on('hit:dum' + i, () => { sc.remove('dummy' + i); sc.burst([-108, Y + 18, -330 - i * 19], { n: 18, colors: ['#7a4ad8', '#ffffff', '#ffe14d'], speed: 110, life: 0.6, size: 5 }); sc.sfx('u_enemy_pop'); });
    sc.on('hit:torch', () => { sc.show('flame', true); sc.flash([-50, Y + 34, -300], '#ffb040', 3, 220, 0.8); sc.toast('THE TORCH IS LIT!'); });
    sc.on('hit:jet', () => { sc.show('jet', false); sc.show('jetIce', true); sc.flash([50, Y + 30, -300], '#bff0ff', 3, 220, 0.8); sc.toast('FROZEN SOLID!'); });

    // ---- hello
    await sc.cam({ pos: [70, Y + 46, 10], look: [0, Y + 70, 320], secs: 0 });
    await sc.wait(1.2);
    await sc.say([[null, 'Planet BETA, in the Vargas Galaxy. The home of TEAM JUSTICE!'], ['inferno', 'Good morning, team! What a sunny day.'], ['polly', 'A perfect day for... training!'], ['boulder', 'Training? I was hoping for a perfect day for pancakes.'], ['shine', 'First training. THEN pancakes.']]);
    sc.camBack();

    // ---- the lessons (every one can also be walked past: the next thing down the street takes over)
    let over = false; const square = sc.event('talk:reporter').then(() => { over = true; });
    const PASS = ['enter:t_move', 'enter:t_j1', 'enter:t_p2', 'enter:t_p3', 'enter:t_p4'], seen = new Set();
    for (const ev of [...PASS, 'enter:t_j2', 'popped', 'hit:torch', 'hit:jet']) sc.on(ev, () => seen.add(ev));
    // a lesson is over when its own thing happens, or when the player is already further down the street (pass: the first trigger past it)
    const lesson = async (text, target, ev, pass) => {
      const evs = [ev, ...PASS.slice(pass)];
      if (over || evs.some((q) => seen.has(q))) return;
      sc.guide(text, target); await Promise.race([square, ...evs.map((q) => sc.event(q))]); if (!over) sc.sfx('u_ready');
    };
    await lesson('MOVE: ' + N().move + '. FOLLOW THE GEMS DOWN THE STREET!', [0, Y, 30], 'enter:t_move', 1);
    if (!over && !seen.has('enter:t_j1')) { const y0 = w.cam.yaw; sc.guide('LOOK AROUND: ' + N().look, null); await Promise.race([sc.until(() => Math.abs(angDiff(y0, w.cam.yaw)) > 0.9), sc.wait(7), sc.event('enter:t_j1'), square]); }
    await lesson('JUMP OVER THE LITTLE WALL: ' + N().jump, [0, Y, -20], 'enter:t_j1', 2);
    await lesson('HOLD ' + N().jump + ' LONGER TO JUMP HIGHER. GET ON TOP OF THE BIG BLOCK!', [0, Y + 38, -100], 'enter:t_j2', 2);
    await lesson('USE YOUR POWER: ' + N().power + '. POP A BALLOON!', [0, Y, -222], 'popped', 3);
    await lesson('ONLY FIRE LIGHTS THE TORCH. PRESS ' + N().swap + ' TO SWAP HEROES UNTIL YOU ARE INFERNO, THEN USE YOUR POWER', [-50, Y, -300], 'hit:torch', 4);
    await lesson('ONLY ICE FREEZES THE WATER JET. SWAP (' + N().swap + ') TO ICY AND USE YOUR POWER', [50, Y, -300], 'hit:jet', 4);
    if (!over) {
      const n = N();
      await sc.say([['electro', 'Psst! Want to know our three SECRET TRICKS?'], ['gust', 'ONE: press ' + n.jump + ' and ' + n.power + ' at the very same time... and you FLY!'], ['water', 'TWO: hold ' + n.swap + ' and ' + n.power + ' together for a giant TEAM WAVE.'], ['icy', 'THREE: hold ' + n.swap + ' down, and choose ANY hero you like.'], ['polly', 'Try them here: fly up to the gems on the rock, and blast the practice dummies!']]);
      sc.guide('TRY THE SECRET TRICKS HERE. THEN TALK TO THE NEWS REPORTER IN THE SQUARE', 'reporter');
    }
    await square;

    // ---- the news
    sc.music('uni_news'); sc.guide(null);
    await sc.say([[REP, 'This is BETA NEWS, live from the town square!', 'NEWS REPORTER'], [REP, 'Our telescopes have seen a giant creature. She is called OCTAVIA.', 'NEWS REPORTER'], [REP, 'And she is coming THIS way.', 'NEWS REPORTER']]);
    sc.show('screenA', false); sc.show('screenB', true); sc.sfx('u_alarm'); sc.shake(3, 0.6);
    await sc.say([[REP, 'How big is she? Her EYE is the size of a whole GALAXY.', 'NEWS REPORTER'], ['boulder', 'Her EYE? Then how big is her breakfast?'], ['water', 'Nobody panic. We have met big monsters before.'], ['gust', 'Not big-as-a-galaxy big!'], ['inferno', 'Then we will be big-as-a-galaxy BRAVE. Team Justice, to the starship!']]);
    await sc.say([['electro', 'About the starship... I have UPGRADED it. It is the fastest ship on Beta!'], ['electro', 'It only needs its 3 POWER CELLS. They are in my... oh no.']]);
    sc.sfx('u_explode'); sc.shake(6, 1); sc.flash([0, Y + 200, -560], '#a03ad8', 3, 900, 0.8);
    for (let i = 0; i < 3; i++) sc.burst([[kx, px, wx][i], 260, [kz, pz, wz][i]], { n: 40, color: '#7a4ad8', speed: 60, life: 2.2, size: 12, grav: 220 });
    await sc.say([[null, 'SPLAT! SPLAT! SPLAT! Drops of ink fall from the sky... and they have little legs!'], [REP, 'Breaking news! Tiny INKLINGS just ran off with three glowing things!', 'NEWS REPORTER'], ['electro', 'MY POWER CELLS!'], ['shine', 'I saw them: one into the PARK MAZE, one to the POND, one up WINDMILL HILL.'], ['plant', 'Then let us go and get them back. Any order we like!']]);
    sc.music('uni_home');
    sc.lines('reporter', [[REP, 'Octavia is on her way. Good luck, Team Justice!', 'NEWS REPORTER'], [REP, 'And now: the weather. Sunny, with a small chance of ink.', 'NEWS REPORTER']]);

    // ---- three power cells, in any order
    const keep = (R) => (f, ww, dt, still) => { if (still) { f.vx = f.vz = 0; return 'idle'; } const act = ww.brain(f, dt), dx = f.x - f.home.x, dz = f.z - f.home.z, d = Math.hypot(dx, dz); if (d > R) { f.x = f.home.x + (dx / d) * R; f.z = f.home.z + (dz / d) * R; } return act; };
    const foe = (kind, x, z, group, R) => sc.foe(kind, x, z, { group, brain: keep(R), leash: R * 3 });
    foe('inkling', kx - 50, kz - 40, 'maze', 90); foe('inkling', kx + 50, kz - 50, 'maze', 90); foe('inkling', kx - 40, kz + 50, 'maze', 90); foe('inkling', kx + 46, kz + 40, 'maze', 90);
    foe('inkspitter', px + 6, pz - 4, 'pond', 20); foe('inkling', px - 28, pz + 18, 'pond', 42); foe('inkling', px + 26, pz + 26, 'pond', 42);
    foe('inkling', wx + 40, wz - 50, 'mill', 80); foe('inkling', wx + 60, wz + 50, 'mill', 70); foe('inkling', wx - 10, wz - 80, 'mill', 60); foe('inkbat', wx + 60, wz - 40, 'mill', 60); foe('inkbat', wx + 90, wz + 30, 'mill', 50);
    sc.foe('inkling', -470, 30, {}); sc.foe('inkling', 300, -470, {}); sc.foe('inkling', -200, -600, {});
    let got = 0, cur = null, vane = false, burnt = false, zapped = false, ice = false;
    const first = (g) => { const f = w.foes.find((q) => !q.dead && q.group === g); return f ? f.id : null; };
    const A = {
      maze: { done: false, cell: [kx, Y + 18, kz], guide: (inn) => (first('maze') === null ? ['TAKE THE POWER CELL!', 'cell_maze'] : !inn ? ['A POWER CELL IS IN THE PARK MAZE', B.mazeIn] : !burnt ? ['BRAMBLES BLOCK THE LANE. ONLY FIRE BURNS THEM: SWAP TO INFERNO', B.mazeGate1] : !zapped ? ['THE GATE RUNS ON LIGHTNING: SWAP TO ELECTRO AND ZAP IT', B.mazeGate2] : ['POP THE INKLINGS IN THE MIDDLE OF THE MAZE!', first('maze')]) },
      pond: { done: false, cell: [px, B.island + 18, pz], guide: (inn) => (first('pond') === null ? ['TAKE THE POWER CELL!', 'cell_pond'] : !inn ? ['A POWER CELL IS ON THE ISLAND IN THE POND', B.pondShore] : [ice ? 'CROSS THE ICE BRIDGE AND POP THE INKLINGS ON THE ISLAND!' : 'HOP ACROSS THE LILY PADS (OR ICY FREEZES A BRIDGE AT THE SNOW POST) AND POP THE INKLINGS!', first('pond')]) },
      mill: { done: false, cell: [wx + 40, B.mesaTop + 18, wz - 20], guide: (inn) => (first('mill') === null ? ['TAKE THE POWER CELL!', 'cell_mill'] : !inn ? ['A POWER CELL IS UP ON WINDMILL HILL', B.liftAt] : !vane ? ['THE LIFT STANDS STILL. BLOW ON THE PINWHEEL WITH WIND: SWAP TO GUST', B.vane] : ['RIDE THE LIFT UP AND POP THE INKLINGS!', first('mill')]) },
    };
    const refresh = () => { if (got >= 3) return; const id = cur && !A[cur].done ? cur : Object.keys(A).find((q) => !A[q].done), g = A[id].guide(cur === id); sc.guide(g[0] + ' (' + got + ' OF 3 CELLS)', g[1]); };
    for (const id of Object.keys(A)) {
      sc.on('enter:a_' + id, () => { cur = id; refresh(); });
      sc.on('clear:' + id, () => { const c = A[id].cell; sc.custom('item', 'cell_' + id, 'cell', c[0], c[1], c[2]); sc.toast('THE INKLINGS DROPPED A POWER CELL!'); refresh(); });
      sc.on('item:cell_' + id, () => { A[id].done = true; got++; cur = null; sc.banner('POWER CELL ' + got + ' OF 3', got < 3 ? 'ELECTRO: "KEEP THEM COMING!"' : 'THAT IS ALL OF THEM!', 2.6); refresh(); });
    }
    for (const f of w.foes) if (f.group) sc.on('dead:' + f.id, refresh);
    sc.on('hit:t_bramble', () => { burnt = true; sc.remove('bramble'); sc.burst([B.mazeGate1[0], Y + 24, B.mazeGate1[2]], { n: 40, colors: ['#ff8a1c', '#ffe14d', '#5a3a2a'], speed: 120, life: 0.8, size: 6, up: 60 }); sc.toast('THE BRAMBLES BURN AWAY!'); refresh(); });
    sc.on('hit:t_egate', () => { zapped = true; sc.remove('egate'); sc.sfx('u_door'); sc.flash([B.mazeGate2[0], Y + 30, B.mazeGate2[2]], '#7fd0ff', 3, 260, 0.6); sc.toast('BZZT! THE GATE OPENS!'); refresh(); });
    sc.on('hit:t_ice', () => { ice = true; sc.show('icebridge', true); sc.solid('icebridge', true); sc.sfx('u_power_ice'); sc.flash([px, 20, pz - 176], '#bff0ff', 3, 400, 0.8); sc.toast('A BRIDGE OF ICE!'); refresh(); });
    sc.on('hit:t_vane', () => { vane = true; sc.plat('lift', true); sc.custom('sails', true); sc.sfx('u_power_wind'); sc.toast('THE WIND BLOWS! THE LIFT IS RUNNING!'); refresh(); });
    refresh();
    await sc.until(() => got >= 3);

    // ---- to the starship
    await sc.say([['electro', 'All three power cells! To the LAUNCH FIELD, on the hill behind the base!'], ['boulder', 'Uphill. Of course it is uphill.']]);
    sc.enable('cells', true); sc.guide('TAKE THE POWER CELLS TO THE STARSHIP ON THE LAUNCH FIELD', 'cells');
    await sc.event('use:cells');
    const sh = B.ship;
    sc.sfx('u_lever'); await sc.cam({ pos: [sh[0] - 330, sh[1] + 90, sh[2] + 190], look: [sh[0] - 40, sh[1] + 40, sh[2]], secs: 1.4 });
    for (let i = 0; i < 3; i++) { sc.sfx('u_ready'); sc.flash([sh[0] - 40 + i * 50, sh[1] + 40, sh[2]], '#3fe0ff', 3, 260, 0.5); sc.burst([B.console[0], B.console[1] + 30, B.console[2]], { n: 14, colors: ['#3fe0ff', '#ffffff'], speed: 90, life: 0.6, size: 5, up: 60 }); await sc.wait(0.55); }
    sc.sfx('u_door'); sc.show('lightramp', true); sc.shake(2, 0.6);
    await sc.say([['electro', 'Power cells are in. The engines are warm. And look: the boarding ramp!'], ['gust', 'It is made of LIGHT? Electro, you show-off.']]);
    sc.camBack(); sc.enable('board', true); sc.guide('EVERYBODY IN! WALK UP THE RAMP OF LIGHT', [sh[0] - 120, sh[1], sh[2]]);
    await sc.event('enter:board');
    await sc.say([['inferno', 'Everybody in! Next stop: OCTAVIA.'], ['boulder', 'Did anybody pack the pancakes?'], ['polly', 'I packed forty.'], ['boulder', 'I LOVE this team.']]);
    sc.done();
  },
};
