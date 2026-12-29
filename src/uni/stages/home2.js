// Stage 5: ELECTRO'S SURPRISE. Evening on Beta, back from the League of Niceness' universe. Electro shuts himself in his
// hangar ("No peeking!") and is not on the team any more. The others wake the TIME MACHINE in the garden shed: it needs
// 3 TIME CRYSTALS from around the town (kindness, bubbles and magnets get them), a fixed cable (fix-it) and a wake-up hum
// (sound). Then inklings attack the square (two waves), and off they go to the past.
import { input } from '../input.js';
import { gfx } from '../gfx.js';
import { P, H, TOWN, SEA, LOOKS, buildBeta, betaCmds, repModel, fight } from './_beta.js';

const S = (x, z, dy = 0) => [x, H(x, z) + dy, z];

export default {
  id: 'home2', name: "ELECTRO'S SURPRISE", sub: 'EVENING ON BETA', kind: 'walk', avatar: 'hero', music: 'uni_home',
  look: LOOKS.evening,
  cmds: { ...betaCmds },
  build(b) {
    const k = b.k, B = buildBeta(b, { time: 'evening', ships: 2, timeMachine: true, hammer: true, lift: true, sails: true, screen: true }), Y = TOWN;
    const [kx, kz] = P.PARK, [px, pz] = P.POND, [wx, wz] = P.WM, [mx, mz] = P.TM, hd = B.hangarDoor;
    b.spawn = [0, H(0, 140), 140]; b.spawnYaw = Math.PI;
    b.npc('electro', 'hero_electro', { at: S(-34, 70), ry: 0.3, name: 'ELECTRO', lines: ['I have an idea. A BIG idea!'] });
    // sparks and hammering behind the hangar doors
    let hT = 0; b.tick((t, dt) => { hT -= dt; if (hT > 0 || !b.beta.hammer) return; hT = 0.25 + Math.random() * 0.5; const c = gfx.camera.position; if (Math.abs(c.x - hd[0]) + Math.abs(c.z - hd[2]) > 1000) return; gfx.burst({ x: hd[0] + (Math.random() - 0.5) * 20, y: hd[1] + 52 + Math.random() * 20, z: hd[2] + 4 }, { n: 7, colors: ['#ffe14d', '#ffffff', '#7fd0ff'], speed: 110, life: 0.5, size: 3.5, grav: 260, up: 40 }); gfx.flash(hd[0], hd[1] + 50, hd[2] - 6, '#ffe9a0', 1.6, 200, 0.14); });
    b.use('peek', { at: [hd[0], hd[1], hd[2] - 26], r: 64, prompt: 'PEEK INSIDE', on: false });
    b.sign('ELECTRO IS BUILDING A SURPRISE. NO PEEKING! (THAT MEANS YOU, BOULDER.)', { at: [hd[0] + 86, H(hd[0] + 86, hd[2] - 30), hd[2] - 30], ry: Math.PI });

    // ---- the time machine: its console, a torn cable, the crystals' sockets
    b.use('tm', { at: [mx, H(mx, mz), mz + 46], r: 62, prompt: 'PUT THE TIME CRYSTALS IN', once: true, on: false });
    b.use('tmgo', { at: [mx, H(mx, mz), mz + 46], r: 62, prompt: 'GET IN THE TIME MACHINE', once: true, on: false });
    B.cable = [mx - 74, H(mx - 74, mz + 34), mz + 34];
    b.prop(k.grp({}, k.box(16, 20, 12, '#3a466a', { at: [0, 10, 0], r: 2 }), k.box(10, 6, 2, '#ffe14d', { at: [0, 13, 6.4], glow: 1.4 }), k.tube([[8, 6, 0], [24, 2, 4], [44, 3, -6], [60, 2, -12]], 1.6, '#2a2a34', { seg: 14 })), { at: B.cable });
    b.add(k.grp({}, k.tube([[-8, 8, 0], [-16, 3, 3], [-22, 6, 0]], 1.6, '#2a2a34', { seg: 8 }), k.ball(3, '#ffe14d', { at: [-22, 6, 0], glow: 3 }), k.ball(2.4, '#ff8a1c', { at: [-25, 9, 2], glow: 3 })), { at: B.cable, name: 'cableTorn' });
    b.add(k.grp({}, k.tube([[-8, 8, 0], [-22, 3, 3], [-40, 2, 0]], 1.6, '#2a2a34', { seg: 8 }), k.box(6, 5, 6, '#9fd070', { at: [-20, 4, 2], r: 1 }), k.box(6.4, 1.2, 6.4, '#f0d9a0', { at: [-20, 4, 2] })), { at: B.cable, name: 'cableOk' }).visible = false;
    b.target('t_cable', { at: [B.cable[0] - 16, B.cable[1] + 8, B.cable[2]], r: 24, needs: 'patch' });
    b.target('t_wake', { at: [mx, H(mx, mz) + 30, mz], r: 34, needs: 'sound' });
    b.sign('THE TIME MACHINE. IT NEEDS 3 TIME CRYSTALS, A WHOLE CABLE, AND A LOUD "GOOD MORNING".', { at: S(mx - 60, mz + 74), ry: Math.PI });

    // ---- crystal 1, the park maze: a shy flower that only opens for kindness
    b.add(k.grp({}, k.cyl(3, 4, 16, '#3fa84a', { at: [0, 8, 0], seg: 8 }), k.ball(16, '#ff9cc4', { at: [0, 30, 0], s: [0.85, 1.2, 0.85], seg: 10 }), k.ball(16.4, '#3fa84a', { at: [0, 24, 0], s: [0.9, 0.8, 0.9], seg: 10 }), k.ball(2, '#2a2030', { at: [-5, 33, 12.4] }), k.ball(2, '#2a2030', { at: [5, 33, 12.4] }), k.ball(3, '#ff6a78', { at: [-9, 28, 11], s: [1, 0.6, 0.4] }), k.ball(3, '#ff6a78', { at: [9, 28, 11], s: [1, 0.6, 0.4] })), { at: [kx, Y, kz], name: 'bud' });
    const bloom = k.grp({}, k.cyl(3, 4, 16, '#3fa84a', { at: [0, 8, 0], seg: 8 }), k.ball(8, '#ffe14d', { at: [0, 18, 0], s: [1, 0.5, 1] }));
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; bloom.add(k.ball(12, i % 2 ? '#ff9cc4' : '#ffc2dc', { at: [Math.cos(a) * 16, 17, Math.sin(a) * 16], s: [1, 0.25, 0.7], rot: [0, -a, 0.25], seg: 10 })); }
    b.add(bloom, { at: [kx, Y, kz], name: 'bloom' }).visible = false;
    b.target('t_bud', { at: [kx, Y + 28, kz], r: 24, needs: 'heart' });
    b.sign('A SHY CRYSTAL FLOWER. IT ONLY OPENS FOR KINDNESS (SUNNY).', { at: [kx + 50, Y, kz + 60], ry: 0 });
    b.trigger('a_park', { box: [kx - 250, kz - 250, kx + 310, kz + 250] }, { once: false });
    // ---- crystal 2, the pond: it sank by the dock; bubbles float it up
    B.sunk = [B.dock[0], SEA - 9, B.dock[2] - 58];
    b.add(k.grp({}, k.ball(9, '#b08cff', { glow: 2.4, seg: 8, flat: true }), k.torus(16, 1.2, '#d0b8ff', { rot: [Math.PI / 2, 0, 0], at: [0, 9, 0], glow: 1.6 })), { at: B.sunk, name: 'sunk' });
    let bT = 0; b.tick((t, dt) => { bT -= dt; if (bT > 0 || !b.named.get('sunk')) return; bT = 0.3; const c = gfx.camera.position; if (Math.abs(c.x - B.sunk[0]) + Math.abs(c.z - B.sunk[2]) > 800) return; gfx.burst({ x: B.sunk[0], y: SEA + 1, z: B.sunk[2] }, { n: 2, colors: ['#d0b8ff', '#ffffff'], speed: 16, dir: [0, 1, 0], spread: 0.8, life: 0.9, size: 3 }); });
    b.target('t_bub', { at: [B.sunk[0], SEA + 8, B.sunk[2]], r: 30, needs: 'bubbles' });
    b.sign('SOMETHING GLOWS DOWN IN THE WATER. BUBBLES COULD FLOAT IT UP (BUBBLE BEA).', { at: [B.dock[0] + 60, H(B.dock[0] + 60, B.dock[2] + 40), B.dock[2] + 40], ry: Math.PI });
    b.trigger('a_pond', { at: [px, pz], r: 420 }, { once: false });
    // ---- crystal 3, Windmill Hill: the miller's iron strongbox; a magnet pulls the lid off
    B.box = [wx + 46, B.mesaTop, wz - 30];
    b.add(k.grp({}, k.box(30, 20, 22, '#8a94a8', { at: [0, 10, 0], r: 2, metal: 0.7, rough: 0.35 }), k.box(32, 5, 24, '#6a7890', { at: [0, 20, 0], r: 1.5, metal: 0.7, rough: 0.35 }), k.box(6, 8, 2, '#ffd23f', { at: [0, 13, 11.6], metal: 0.6, rough: 0.3 }), k.torus(3, 0.8, '#ffd23f', { at: [0, 18.4, 11.8], metal: 0.6 }), k.ball(1.5, '#b08cff', { at: [-11, 24, 0], glow: 3 }), k.ball(1.5, '#b08cff', { at: [11, 24, 0], glow: 3 })), { at: B.box, name: 'strongbox' });
    b.target('t_box', { at: [B.box[0], B.box[1] + 14, B.box[2]], r: 26, needs: 'magnet' });
    b.sign('AN IRON STRONGBOX, SHUT TIGHT. A MAGNET COULD PULL THE LID OFF (CLINK).', { at: [B.box[0] + 44, B.box[1], B.box[2] + 30], ry: Math.PI / 2 });
    b.trigger('a_mill', { at: P.WM, r: 380 }, { once: false });
    b.gemRing(wx + 40, B.mesaTop + 16, wz - 30, 62, 8);

    // ---- people, hearts, checkpoints
    const REP = repModel();
    b.npc('reporter', REP, { at: S(36, -672), ry: 0, name: 'NEWS REPORTER', lines: ['Good evening, Beta! Team Justice is back, with FIVE new heroes!', 'Still no sign of Octavia. She is big, but space is bigger.'] });
    b.npc('baker', 'beta_person', { at: S(214, -384), ry: -2.2, variant: 21, name: 'THE BAKER', lines: ['Welcome back! I baked buns shaped like your new friends.', 'The one shaped like a magnet keeps sticking to the oven.'] });
    b.npc('miller', 'beta_person', { at: [B.liftAt[0] + 70, H(B.liftAt[0] + 70, B.liftAt[2] + 60), B.liftAt[2] + 60], ry: 1.6, variant: 33, name: 'THE MILLER', lines: ['I found a purple crystal and locked it in my iron strongbox, up top.', 'Then I lost the key. A strong MAGNET would have the lid off in no time.'] });
    b.npc('gardener', 'beta_person', { at: S(B.mazeIn[0] + 46, B.mazeIn[2] + 58), ry: 1.2, variant: 26, name: 'THE GARDENER', lines: ['A new flower grew in the middle of my maze. It is very shy.', 'It will not open for water or sunshine. Only for KINDNESS.'] });
    b.npc('keeper', 'beta_person', { at: S(px - 336, pz + 96), ry: 1.5, variant: 52, name: 'THE POND KEEPER', lines: ['Something purple fell in by the little dock on the north shore.', 'It is too deep to reach. If only it could float up in a BUBBLE...'] });
    [[-70, -640, 5], [112, -640, 14], [-140, -630, 17]].forEach(([x, z, v]) => b.prop('beta_person', { at: S(x, z), ry: Math.atan2(-x, -560 - z), variant: v, t: v }));
    b.trigger('sq', { at: P.SQ, r: 330 });
    b.checkpoint(-70, -330); b.checkpoint(mx - 110, mz + 60); b.checkpoint(B.mazeIn[0] + 50, B.mazeIn[2] - 40); b.checkpoint(B.dock[0] - 90, B.dock[2] + 60); b.checkpoint(B.liftAt[0] + 90, B.liftAt[2] + 50);
    b.heart(-150, Y + 16, -520); b.heart(150, Y + 16, -600); b.heart(0, Y + 16, -420); b.heart(wx + 90, B.mesaTop + 16, wz + 80); b.heart(kx - 185, Y + 16, kz - 185);
    b.gem(B.pads[0][0], SEA + 22, B.pads[0][1]); b.gem(B.pads[2][0], SEA + 22, B.pads[2][1]); b.gemRing(px, B.island + 16, pz, 40, 6); b.gemLine([B.dock[0] - 120, B.dock[2] + 70], [B.dock[0] - 20, B.dock[2] + 40], 4);
  },

  async script(sc) {
    const w = sc.w, B = w.beta, REP = repModel(), Y = TOWN, [kx, kz] = P.PARK, [px, pz] = P.POND, [mx, mz] = P.TM, [sx, sz] = P.SQ, hd = B.hangarDoor, swap = () => input.names(0).swap;
    sc.team(w.G.heroes.filter((id) => id !== 'electro'));                      // Electro is busy: he is not on the team in this stage
    let woken = false, patched = false, got = 0, cur = null;
    sc.on('hit:t_cable', () => { patched = true; sc.show('cableTorn', false); sc.show('cableOk', true); sc.sfx('u_ready'); sc.toast('PATCHED! THE CABLE IS AS GOOD AS NEW.'); });
    sc.on('hit:t_wake', () => { woken = true; });

    await sc.wait(1);
    await sc.say([[null, 'Home again on Beta, with five new friends: THE LEAGUE OF NICENESS!'], ['sunny', 'What a lovely planet! It smells like pancakes.'], ['boulder', 'That is me. Sorry.'], ['electro', 'No time to chat! I have an idea. A BIG idea. The BIGGEST idea!'], ['electro', 'I am building a SURPRISE. No peeking!']]);
    sc.lines('electro', null);
    sc.cam({ pos: [60, Y + 70, 30], look: [hd[0], Y + 30, hd[2]], secs: 1 });
    await sc.npcTo('electro', [hd[0], hd[2] - 14], 3.4);
    sc.sfx('u_door'); sc.shake(2, 0.3); sc.npcAt('electro', [P.HANGAR[0], hd[1], P.HANGAR[1]], 0); sc.npcOff('electro'); sc.show('electro', false);
    await sc.wait(0.8); sc.camBack();
    await sc.say([[null, 'SLAM! Then: hammering. Sparks. And a happy little song.'], ['water', 'While Electro builds, WE fetch more heroes: from the PAST and from the FUTURE.'], ['shine', 'With the TIME MACHINE! It is in the garden shed, beside the base.'], ['patch', 'I had a look at it. It needs 3 TIME CRYSTALS, and they are all over the town.'], ['hum', 'I can hear them humming: in the PARK MAZE, in the POND, and up on WINDMILL HILL.'], ['bea', 'Our powers are just right for this. Hold ' + swap() + ' and you can choose any of us!']]);
    sc.enable('peek', true);
    const PEEKS = [[[null, 'KNOCK, KNOCK.'], ['electro', 'No peeking!'], ['gust', 'We only want a tiny look.'], ['electro', 'A tiny look is still a look!']], [['polly', 'Electro, is it a giant toaster?'], ['electro', 'No! ...But write that down for later.']], [[null, 'CLANG! BZZT! "Ow, my thumb!"'], ['electro', 'I am fine! The surprise is fine! Everything is fine!']], [['boulder', 'Is it pancakes?'], ['electro', 'It is NOT pancakes. It is much, much bigger than pancakes.'], ['boulder', 'Nothing is bigger than pancakes.']]];
    let peeks = 0; sc.on('use:peek', async () => { await sc.say(PEEKS[peeks++ % PEEKS.length]); });

    // ---- three time crystals, in any order
    const T = {
      park: { done: false, open: false, hit: 't_bud', item: [kx, Y + 20, kz + 44], far: ['A TIME CRYSTAL IS IN THE MIDDLE OF THE PARK MAZE', B.mazeIn], near: ['THE SHY FLOWER ONLY OPENS FOR KINDNESS: HOLD ' + swap() + ', CHOOSE SUNNY, USE HER POWER', [kx, Y, kz]] },
      pond: { done: false, open: false, hit: 't_bub', item: [B.dock[0], SEA + 26, B.dock[2]], far: ['A TIME CRYSTAL SANK IN THE POND, BY THE LITTLE DOCK', B.dock], near: ['FLOAT IT UP WITH BUBBLES: HOLD ' + swap() + ', CHOOSE BUBBLE BEA, AIM AT THE GLOW', B.sunk] },
      mill: { done: false, open: false, hit: 't_box', item: [B.box[0], B.box[1] + 20, B.box[2]], far: ['A TIME CRYSTAL IS UP ON WINDMILL HILL: RIDE THE LIFT', B.liftAt], near: ['THE IRON STRONGBOX NEEDS A MAGNET: HOLD ' + swap() + ', CHOOSE CLINK, USE HIS POWER', B.box] },
    };
    const refresh = () => { if (got >= 3) return; const id = cur && !T[cur].done ? cur : Object.keys(T).find((q) => !T[q].done), t = T[id], g = t.open ? ['TAKE THE TIME CRYSTAL!', 'cr_' + id] : cur === id ? t.near : t.far; sc.guide(g[0] + ' (' + got + ' OF 3)', g[1]); };
    for (const id of Object.keys(T)) {
      const t = T[id];
      sc.on('enter:a_' + id, () => { cur = id; refresh(); });
      sc.on('hit:' + t.hit, () => {
        t.open = true; sc.custom('item', 'cr_' + id, 'crystal', t.item[0], t.item[1], t.item[2]); sc.sfx('u_ready');
        if (id === 'park') { sc.show('bud', false); sc.show('bloom', true); sc.toast('THE SHY FLOWER OPENS. IT WAS HOLDING A TIME CRYSTAL!'); }
        if (id === 'pond') { sc.remove('sunk'); sc.burst([B.sunk[0], SEA + 6, B.sunk[2]], { n: 30, colors: ['#aef5ea', '#ffffff'], speed: 70, life: 0.9, size: 6, up: 50 }); sc.toast('UP IT FLOATS IN A BUBBLE, ONTO THE DOCK!'); }
        if (id === 'mill') { sc.remove('strongbox'); sc.burst([B.box[0], B.box[1] + 20, B.box[2]], { n: 26, colors: ['#d8dde6', '#e04848', '#ffffff'], speed: 130, life: 0.7, size: 5, up: 80 }); sc.toast('CLANK! THE LID FLIES OFF!'); }
        refresh();
      });
      sc.on('item:cr_' + id, () => { t.done = true; got++; cur = null; sc.banner('TIME CRYSTAL ' + got + ' OF 3', got < 3 ? 'IT HUMS IN YOUR HANDS' : 'TO THE TIME MACHINE!', 2.6); refresh(); });
    }
    refresh();
    await sc.until(() => got >= 3);

    // ---- waking the time machine
    sc.enable('tm', true); sc.guide('TAKE THE TIME CRYSTALS TO THE TIME MACHINE IN THE GARDEN SHED', 'tm');
    await sc.event('use:tm');
    sc.sfx('u_lever'); sc.flash([mx, H(mx, mz) + 40, mz], '#b08cff', 3, 300, 0.8);
    if (!patched) {
      await sc.say([[null, 'The three crystals click in. Nothing happens.'], ['patch', 'Aha. The power cable is torn. A job for FIX-IT!']]);
      sc.guide('THE CABLE IS TORN. ONLY FIX-IT MENDS IT: HOLD ' + swap() + ', CHOOSE PATCH, USE HIS POWER', [B.cable[0] - 16, B.cable[1], B.cable[2]]);
      await sc.until(() => patched);
    }
    if (!woken) {
      await sc.say([['hum', 'Now it has power, but it is fast asleep. Time machines are very heavy sleepers.'], ['hum', 'Stand close, and I will hum it a LOUD good morning.']]);
      sc.guide('WAKE THE TIME MACHINE WITH SOUND: HOLD ' + swap() + ', CHOOSE HUM, STAND CLOSE, USE HIS POWER', [mx, H(mx, mz), mz]);
      await sc.until(() => woken);
    }
    sc.sfx('u_portal'); sc.shake(3, 0.8); sc.flash([mx, H(mx, mz) + 40, mz], '#ffffff', 4, 500, 1); sc.state('tm', { on: 1 });
    await sc.say([[null, 'WHIRRR! The time machine wakes up, yawns, and starts to spin.'], ['sunny', 'Good morning, time machine!']]);

    // ---- the inklings attack the square
    sc.sfx('u_alarm'); sc.music('uni_battle'); sc.shake(5, 0.8); sc.flash([sx, Y + 200, sz], '#a03ad8', 3, 900, 0.8);
    await sc.say([[REP, 'BREAKING NEWS! Ink drops are falling on the town square!', 'NEWS REPORTER (ON EVERY SCREEN)'], ['inferno', 'INKLINGS! The time machine can wait two minutes. The town comes first!']]);
    sc.guide('INKLINGS ARE ATTACKING THE TOWN SQUARE! RUN AND DEFEND IT', [sx, Y, sz - 90]);
    await Promise.race([sc.event('enter:sq'), sc.until(() => Math.hypot(w.players[0].x - sx, w.players[0].z - sz) < 330)]);
    const ring = (kinds, R, group, a0) => kinds.forEach((kind, i) => { const a = a0 + (i / kinds.length) * 6.283, x = sx + Math.cos(a) * R, z = sz + Math.sin(a) * R; sc.foe(kind, x, z, { group, leash: 900 }); sc.burst([x, Y + 60, z], { n: 14, color: '#7a4ad8', speed: 50, life: 0.8, size: 8, grav: 200 }); });
    ring(['inkling', 'inkling', 'inkbat', 'inkling', 'inkling', 'inkbat', 'inkling', 'inkling'], 150, 'w1', 0.4);
    sc.banner('DEFEND THE SQUARE!', 'WAVE 1 OF 2', 2.4);
    await fight(sc, 'w1', 'POP THE INKLINGS!');
    await sc.wait(1.2);
    sc.sfx('u_explode'); sc.shake(5, 0.8); sc.banner('MORE INK DROPS!', 'WAVE 2 OF 2', 2.4);
    ring(['inkling', 'inkspitter', 'inkling', 'inkbat', 'inkbrute', 'inkling', 'inkspitter', 'inkling', 'inkbat', 'inkling'], 190, 'w2', 1.1);
    await fight(sc, 'w2', 'POP THEM ALL! THE BIG ONE NEEDS MANY HITS');
    sc.music('uni_home'); sc.sfx('u_win');
    for (const p of w.players) p.cheer = 3;
    await sc.say([[REP, 'The square is safe! Three cheers for Team Justice AND the League of Niceness!', 'NEWS REPORTER'], ['clink', 'Those little inklings are only the first drops. Octavia is still out there.'], ['water', 'Then we need more heroes. To the time machine!']]);

    // ---- off to the past
    sc.enable('tmgo', true); sc.guide('GET IN THE TIME MACHINE IN THE GARDEN SHED', 'tmgo');
    await sc.event('use:tmgo');
    await sc.say([['inferno', 'First stop: long, long ago.'], ['bea', 'Is it safe?'], ['icy', 'It has a seat belt. One seat belt. For all of us.'], ['boulder', 'I will hold on to the pancakes.']]);
    sc.sfx('u_portal'); sc.shake(4, 1.2); sc.flash([mx, H(mx, mz) + 40, mz], '#b08cff', 5, 700, 1.2); sc.burst([mx, H(mx, mz) + 40, mz], { n: 80, colors: ['#b08cff', '#ffffff', '#ffe14d'], speed: 200, life: 1.2, size: 7 });
    await sc.wait(1.2);
    sc.done();
  },
};
