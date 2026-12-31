// Buttons, sticks, mice and fingers for Heroes of the Universes, turned into one "pad" for each player at this device.
//
//   input.init(canvas)       once
//   input.poll(dt)           once a frame, BEFORE the game looks at the pads
//   input.endFrame()         once a frame, AFTER the game: forgets the "just pressed" marks
//   input.setPlayers(n)      1 or 2 players share this keyboard (2: no mouse look, each has their own keys)
//   input.setMode(m)         'menu' | 'walk' | 'robot' | 'gunner' | 'flight' | 'lever' : which touch controls are shown
//   input.touch              true on a touch screen
//   input.pads[i]            the pad of local player i:
//       mx, mz               the move stick, -1..1 (mx: right, mz: forward / up the screen)
//       lookX, lookY         how far to turn the camera this frame (radians; mouse drag, right stick, finger drag, Q/E)
//       jump, power, swap, go          held        jumpJust, powerJust, swapJust, goJust      pressed this frame
//       aimX, aimY           where the pointer is on the picture, -1..1 (x right, y UP)
//       fire, fireJust       the main mouse button or a finger on the picture
//       num                  a number key pressed this frame (0 for "1" ... 8 for "9"), else -1
//       pointer              true while aimX / aimY come from a pointer that is really there (a mouse that has moved,
//                            a finger that is down); false for keys and gamepads, which steer with mx / mz
//       run                  held (SHIFT; on a touch screen the RUN button switches it on and off)
//       flyJust, viewJust, teamJust     F: fly   V: first / third person   T: everybody warps into one hero, or out again
//   input.freeLook           true: the mouse turns the camera without a button held (the game sets it, and wantLock)
//   input.any                for menus, from every device together: okJust, backJust, pauseJust, upJust, downJust, leftJust, rightJust
//   input.names(i)           what player i's buttons are called: { jump, power, swap, go, move, look } (for the hints on screen)
//                            It follows what that player touched last: keys, a gamepad, or the buttons on a touch screen.
//   input.device(i)          'keys' | 'pad' | 'touch': the same thing as one word
//
//   input.mouseIsPower       false | true (the game sets it). With ONE player, in walking stages: a click on the picture
//                            (without dragging) is also `power`; holding the button still is `power` held; a drag only looks.
//   input.setPlay(on)        the playing things are on screen (ui.play calls this): the touch buttons may show
//   input.setGo(text | null) the GO button of touch screens: its label ("TALK"), or null to hide it
//   input.setLabels({ jump, power, swap, fire })   other words on the touch buttons (the robot: power: 'BLAST'); what is
//                            left out goes back to JUMP / POWER / SWAP / FIRE
//   input.setDim(on)         the touch buttons fade (ui.say does this while somebody talks); they still work
//   input.typing             true while a code is being typed (ui.ask sets it): the letter keys stop being buttons
//
// One player: move with WASD or the arrows, SPACE jump, X or the mouse button power, C swap, E or ENTER go/talk,
//   SHIFT run, F fly, V view, T team, drag the mouse (or Q and R) to look around. Two players: P1 arrows + J jump, K swap, L power, I go;
//   P2 WASD + G jump, Q swap, F power, E go. BACKSPACE or P pauses. ESC is "back" in menus.
// Gamepads (the usual layout): left stick move, right stick look, A jump, X (or the right trigger) power, Y swap, B go,
//   START pause; in menus the d-pad or the left stick, A is OK and B is back. Gamepad N is player N; with one player,
//   every gamepad is player 1.
// Touch screens (always one player), while the game is playing:
//   'walk' 'robot' 'gunner' 'lever': the left thumb gets a stick wherever it lands in the left 45% of the screen; a drag
//       anywhere else turns the camera; bottom right are JUMP, POWER, SWAP and (when setGo has a label) GO. JUMP and
//       POWER touch each other, and so do POWER and SWAP: a thumb on the join presses both.
//   'flight': a finger anywhere steers (aimX / aimY are where it is); FIRE (bottom right) or a second finger fires.
//   'menu': nothing.
const KEYS1 = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], jump: ['Space'], power: ['KeyX', 'KeyL'], swap: ['KeyC', 'KeyK'], go: ['KeyE', 'Enter'], lookL: ['KeyQ', 'KeyZ'], lookR: ['KeyR'], run: ['ShiftLeft', 'ShiftRight'], fly: ['KeyF'], view: ['KeyV'], team: ['KeyT'] };
const KEYS2 = [
  { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], jump: ['KeyJ'], power: ['KeyL'], swap: ['KeyK'], go: ['KeyI'], lookL: ['Comma'], lookR: ['Period'], run: ['ShiftRight'], fly: ['KeyO'], view: [], team: ['KeyT'] },
  { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], jump: ['KeyG'], power: ['KeyF'], swap: ['KeyQ'], go: ['KeyE'], lookL: ['KeyZ'], lookR: ['KeyX'], run: ['ShiftLeft'], fly: ['KeyR'], view: [], team: [] },
];
const newPad = () => ({ mx: 0, mz: 0, lookX: 0, lookY: 0, jump: false, power: false, swap: false, go: false, jumpJust: false, powerJust: false, swapJust: false, goJust: false, aimX: 0, aimY: 0, fire: false, fireJust: false, num: -1, pointer: false, run: false, flyJust: false, viewJust: false, teamJust: false });
const LABELS = { jump: 'JUMP', power: 'POWER', swap: 'SWAP', fire: 'FIRE', run: 'RUN', view: 'VIEW', team: 'TEAM' };
const SMALL = ['run', 'view', 'team'];   // the little touch buttons: only the nearest one counts, never two at once
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const KEY_LOOK = 2.4;          // radians a second, the look keys
const STICK_LOOK = [2.8, 1.9]; // radians a second, a gamepad's right stick pushed all the way
const DEAD = 0.18;             // how far a gamepad's stick moves before it counts
const CLICK_PX = 6;            // a mouse press that moves less than this is a click, not a drag
const HOLD_SECS = 0.2;         // a mouse press held still this long is "power held"

// The touch controls draw themselves: plain HTML on top of the picture, under the menus and the talking box.
const CSS = `
.tjt{position:absolute;inset:0;z-index:5;touch-action:none;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.tjt-safe{position:absolute;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)}
.tjt-c{position:absolute;inset:0;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .18s}
.tjt.on .tjt-c{opacity:1;visibility:visible}
.tjt.on.dim .tjt-c{opacity:.3}
.tjt-b{position:absolute;box-sizing:border-box;border-radius:50%;display:none;align-items:center;justify-content:center;text-align:center;
  transform:translate(-50%,-50%);color:#fff;font-family:Fredoka,'Arial Rounded MT Bold','Trebuchet MS',system-ui,sans-serif;font-weight:600;line-height:1;letter-spacing:.03em;
  text-shadow:0 1.5px 0 #0a0f2e,1px 0 0 #0a0f2e,-1px 0 0 #0a0f2e,0 -1px 0 #0a0f2e;
  background:radial-gradient(circle at 36% 28%,rgba(74,98,196,.6),rgba(18,26,68,.6) 68%);border:2px solid rgba(255,210,63,.9);
  box-shadow:0 3px 0 rgba(6,8,24,.45),inset 0 2px 0 rgba(255,255,255,.2);transition:transform .07s,background-color .07s}
.tjt-b.show{display:flex}
.tjt-b.dn{background:radial-gradient(circle at 36% 28%,#fff3a6,#ffd23f 62%,#f0a81a);border-color:#fff7c8;color:#121a44;text-shadow:none;transform:translate(-50%,-50%) scale(.93);box-shadow:0 1px 0 rgba(6,8,24,.45),0 0 14px rgba(255,225,77,.7)}
.tjt-go{border-color:#fff;background:radial-gradient(circle at 36% 28%,rgba(255,225,120,.92),rgba(240,168,26,.9) 70%);color:#121a44;text-shadow:none;animation:tjt-pop .9s ease-in-out infinite}
@keyframes tjt-pop{0%,100%{box-shadow:0 3px 0 rgba(6,8,24,.45),0 0 0 0 rgba(255,225,77,.55)}50%{box-shadow:0 3px 0 rgba(6,8,24,.45),0 0 0 7px rgba(255,225,77,0)}}
.tjt-s{position:absolute;box-sizing:border-box;border-radius:50%;display:none;transform:translate(-50%,-50%);border:2px solid rgba(255,210,63,.75);
  background:radial-gradient(circle,rgba(18,26,68,.2),rgba(18,26,68,.5));opacity:.42;transition:opacity .12s}
.tjt-s.show{display:block}
.tjt-s.dn{opacity:1}
.tjt-s i{position:absolute;left:50%;top:50%;box-sizing:border-box;border-radius:50%;border:2px solid #fff7c8;
  background:radial-gradient(circle at 36% 28%,#fff3a6,#ffd23f 62%,#f0a81a);box-shadow:0 3px 0 rgba(6,8,24,.45);opacity:.9}
`;

class Input {
  constructor() {
    this.pads = [newPad(), newPad()];
    this.any = { okJust: false, backJust: false, pauseJust: false, upJust: false, downJust: false, leftJust: false, rightJust: false };
    this.players = 1; this.mode = 'menu'; this.touch = false; this.mouseIsPower = false; this.typing = false;
    this.down = new Set(); this.just = new Set();
    this.mouse = { x: 0, y: 0, dx: 0, dy: 0, down: false, just: false, main: false, drag: 0, still: 0, power: false, powerJust: false, click: false, px: 0, py: 0, seen: false };
    this.dev = ['keys', 'keys'];   // what each player touched last
    this.last = 'mouse';           // the pointer that moved last: 'mouse' | 'touch'
    this.away = false;             // the window is not in front
    this.gp = new Map();           // what each gamepad's buttons were last frame
    this.gpKind = ['xbox', 'xbox'];
    this.playing = false; this.dim = false; this.goText = null; this.labels = { ...LABELS };
    this.pts = new Map();          // the fingers on the picture
    this.stick = null; this.held = new Set(); this.tJust = new Set(); this.tLook = [0, 0]; this.tAim = null;
    this.geo = null; this.el = null;
    this.freeLook = false; this.wantLock = false; this.locked = false; this.askedLock = false; this.runOn = false; this.onUnlock = null;
  }

  // ------------------------------------------------------------------ setting up
  init(canvas) {
    if (this.canvas) return;
    this.canvas = canvas;
    try { this.touch = window.matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && window.matchMedia('(hover: none)').matches); } catch (e) { /* stays false until a finger lands */ }
    if (this.touch) this.dev[0] = 'touch';
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.down.add(e.code); this.just.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => { this.away = true; this.letGo(); });
    window.addEventListener('focus', () => { this.away = false; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.letGo(); });

    // one sheet over the picture takes the mouse and the fingers (the menus and the talking box lie above it)
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const L = this.el = document.createElement('div'); L.className = 'tjt';
    const mk = (cls, inner) => { const d = document.createElement('div'); d.className = cls; if (inner) d.innerHTML = inner; return d; };
    this.safe = mk('tjt-safe'); this.ctl = mk('tjt-c'); this.stickEl = mk('tjt-s', '<i></i>');
    this.btn = {};
    for (const n of ['jump', 'power', 'swap', 'go', 'fire', 'run', 'view', 'team']) { this.btn[n] = mk('tjt-b tjt-' + n, '<span></span>'); this.ctl.appendChild(this.btn[n]); }
    this.ctl.appendChild(this.stickEl); L.append(this.safe, this.ctl);
    const holder = canvas.parentElement || document.body;
    if (canvas.nextSibling) holder.insertBefore(L, canvas.nextSibling); else holder.appendChild(L);

    L.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') this.mouseDown(e);
      else { e.preventDefault(); try { L.setPointerCapture(e.pointerId); } catch (err) { /* fine */ } this.fingerDown(e); }
    });
    window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !this.touch) { this.touch = true; this.dev[0] = 'touch'; this.refresh(); } }, true);
    window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') this.mouseMove(e); else this.fingerMove(e); });
    const up = (e) => { if (e.pointerType === 'mouse') this.mouseUp(e); else this.fingerUp(e); };
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    L.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });   // no zooming, no magnifier
    L.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });        // the wheel does nothing
    L.addEventListener('contextmenu', (e) => e.preventDefault());
    L.addEventListener('dragstart', (e) => e.preventDefault());
    window.addEventListener('resize', () => this.layout());
    window.addEventListener('orientationchange', () => setTimeout(() => this.layout(), 250));
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked; this.locked = document.pointerLockElement === this.el;
      if (was && !this.locked && this.wantLock && document.hasFocus() && this.onUnlock) this.onUnlock();   // ESC let the mouse go: that is a pause
    });
    document.addEventListener('pointerlockerror', () => { /* the next click tries again */ });
    this.refresh();
  }
  /** Catch the mouse, so that it can turn the camera for ever without reaching the edge of the screen. */
  lock() { if (this.locked || !this.el || !this.el.requestPointerLock || this.last === 'touch') return; try { const r = this.el.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* not here */ } }
  tickLock() {
    if (!this.wantLock) { this.askedLock = false; if (this.locked) { try { document.exitPointerLock(); } catch (e) { /* fine */ } } return; }
    if (this.locked || this.askedLock) return;
    this.askedLock = true; if (navigator.userActivation && navigator.userActivation.isActive) this.lock();   // straight after a menu; otherwise the first click does it
  }

  setPlayers(n) { this.players = n === 2 ? 2 : 1; if (this.players === 1) Object.assign(this.pads[1], newPad()); }
  setMode(m) { if (m === this.mode) return; this.mode = m; this.dropFingers(); this.refresh(); }
  setPlay(on) { on = !!on; if (on === this.playing) return; this.playing = on; this.dropFingers(); this.refresh(); }
  setGo(text) { text = text ? String(text) : null; if (text === this.goText) return; this.goText = text; this.refresh(); }
  setLabels(o) { this.labels = { ...LABELS, ...(o || {}) }; this.refresh(); }
  setDim(on) { this.dim = !!on; if (this.el) this.el.classList.toggle('dim', this.dim); }

  /** Nothing is held any more (the window went away). */
  letGo() {
    this.down.clear(); this.just.clear();
    const m = this.mouse; m.down = m.just = m.main = m.power = m.powerJust = m.click = false; m.dx = m.dy = 0;
    this.dropFingers(); this.pts.clear();
  }

  // ------------------------------------------------------------------ the mouse
  spot(e) { const r = (this.el || this.canvas).getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width || 1, r.height || 1]; }
  mouseDown(e) {
    const m = this.mouse; m.down = true; m.px = e.clientX; m.py = e.clientY; m.drag = 0; m.still = 0; m.power = false;
    m.main = e.button === 0; if (m.main) m.just = true;
    this.last = 'mouse'; if (this.players === 1) this.dev[0] = 'keys';
    if (e.button !== 0) e.preventDefault();
    if (this.wantLock) this.lock();
  }
  mouseMove(e) {
    const m = this.mouse;
    if (this.wantLock) { m.dx += clamp(e.movementX || 0, -200, 200) * 0.6; m.dy += clamp(e.movementY || 0, -200, 200) * 0.6; this.last = 'mouse'; if (this.locked) return; }
    const [x, y, w, h] = this.spot(e);
    m.x = clamp((x / w) * 2 - 1, -1, 1); m.y = clamp(-((y / h) * 2 - 1), -1, 1); m.seen = true; this.last = 'mouse';
    if (m.down && !this.wantLock) { const dx = e.clientX - m.px, dy = e.clientY - m.py; m.px = e.clientX; m.py = e.clientY; m.dx += dx; m.dy += dy; m.drag += Math.abs(dx) + Math.abs(dy); }
  }
  mouseUp() {
    const m = this.mouse; if (!m.down) return;
    if (m.main && !m.power && m.drag <= CLICK_PX) m.click = true;   // a click: `power` for one frame, if the game wants it
    m.down = false; m.main = false; m.power = false;
  }

  // ------------------------------------------------------------------ fingers
  /** Where the touch controls are: called when the window, the mode or the GO button changes. */
  layout() {
    if (!this.el) return;
    const r = this.el.getBoundingClientRect(), W = r.width, H = r.height, cs = getComputedStyle(this.safe);
    const sl = parseFloat(cs.paddingLeft) || 0, sr = parseFloat(cs.paddingRight) || 0, sb = parseFloat(cs.paddingBottom) || 0;
    const u = clamp(Math.min(W, H) / 400, 0.8, 1.3), R = W - sr, B = H - sb, b = {};
    if (this.mode === 'flight') b.fire = { x: R - 76 * u, y: B - 76 * u, r: 54 * u };
    else if (this.mode !== 'menu') {
      // JUMP and POWER touch, POWER and SWAP touch: a thumb on a join presses both. GO stands a little apart.
      b.jump = { x: R - 62 * u, y: B - 62 * u, r: 46 * u };
      b.power = { x: R - 141 * u, y: B - 91 * u, r: 38 * u };
      b.swap = { x: R - 153 * u, y: B - 160 * u, r: 32 * u };
      if (this.goText) b.go = { x: R - 56 * u, y: B - 172 * u, r: 35 * u };
      if (this.mode === 'walk' || this.mode === 'robot') b.run = { x: sl + 48 * u, y: B - 214 * u, r: 29 * u };
      if (this.mode === 'walk') { b.view = { x: R - 40 * u, y: B - 246 * u, r: 25 * u }; b.team = { x: R - 116 * u, y: B - 236 * u, r: 25 * u }; }
    }
    this.geo = { W, H, u, b, slop: 12 * u, zone: sl + (W - sl - sr) * 0.45, stickR: 54 * u, home: [sl + 100 * u, B - 112 * u] };
    const text = { ...this.labels, go: this.goText || '' };
    for (const [n, d] of Object.entries(this.btn)) {
      const g = b[n]; d.classList.toggle('show', !!g); if (!g) continue;
      const t = String(text[n] || '').toUpperCase(), words = t.split(' '), longest = Math.max(1, ...words.map((w) => w.length));
      d.style.left = g.x + 'px'; d.style.top = g.y + 'px'; d.style.width = d.style.height = g.r * 2 + 'px';
      d.style.fontSize = Math.max(9, Math.min(g.r * 0.46, (g.r * 1.62) / longest / 0.62, (g.r * 1.3) / words.length)) + 'px';
      d.firstChild.textContent = t;
    }
    const s = this.stickEl, k = s.firstChild, kr = 25 * u;
    s.classList.toggle('show', this.mode !== 'flight' && this.mode !== 'menu');
    s.style.width = s.style.height = this.geo.stickR * 2 + 'px'; k.style.width = k.style.height = kr * 2 + 'px'; k.style.margin = -kr + 'px 0 0 ' + -kr + 'px';
    this.paintStick();
  }
  refresh() {
    if (!this.el) return;
    this.el.classList.toggle('on', this.touch && this.playing && this.mode !== 'menu');
    this.el.classList.toggle('dim', this.dim);
    this.layout(); this.paintButtons();
  }
  paintStick() {
    const s = this.stickEl, g = this.geo, st = this.stick; if (!s || !g) return;
    s.classList.toggle('dn', !!st);
    s.style.left = (st ? st.bx : g.home[0]) + 'px'; s.style.top = (st ? st.by : g.home[1]) + 'px';
    s.firstChild.style.transform = st ? 'translate(' + (st.x - st.bx) + 'px,' + (st.y - st.by) + 'px)' : '';
  }
  paintButtons() { for (const [n, d] of Object.entries(this.btn || {})) d.classList.toggle('dn', this.held.has(n) || (n === 'run' && this.runOn)); }
  /** The buttons under a point: every one whose rim is within a thumb's width, so a join presses two. */
  hits(x, y) {
    const out = []; if (!this.geo) return out;
    for (const [n, c] of Object.entries(this.geo.b)) if (Math.hypot(x - c.x, y - c.y) <= c.r + this.geo.slop) out.push(n);
    if (out.length > 1 && out.some((n) => SMALL.includes(n))) { const far = (n) => Math.hypot(x - this.geo.b[n].x, y - this.geo.b[n].y) - this.geo.b[n].r; return [out.sort((a, b) => far(a) - far(b))[0]]; }
    return out;
  }
  pressButtons() {
    const now = new Set();
    for (const p of this.pts.values()) if (p.role === 'btn') for (const n of this.hits(p.x, p.y)) now.add(n);
    for (const n of now) if (!this.held.has(n)) { this.tJust.add(n); if (n === 'run') this.runOn = !this.runOn; }
    this.held = now; this.paintButtons();
  }
  dropFingers() {
    for (const p of this.pts.values()) p.role = 'none';
    this.stick = null; this.held = new Set(); this.tJust.clear(); this.tLook[0] = this.tLook[1] = 0;
    if (this.tAim) this.tAim.live = false;
    this.paintStick(); this.paintButtons();
  }
  fingerDown(e) {
    if (!this.touch) { this.touch = true; this.refresh(); }
    this.dev[0] = 'touch'; this.last = 'touch';
    const [x, y, w, h] = this.spot(e), p = { id: e.pointerId, x, y, role: 'none' }, g = this.geo;
    if (this.playing && this.mode !== 'menu' && g && !this.away) {
      const roles = [...this.pts.values()].map((q) => q.role);
      if (this.hits(x, y).length) p.role = 'btn';
      else if (this.mode === 'flight') {
        if (roles.includes('steer')) { p.role = 'extra'; this.tJust.add('fire2'); } else { p.role = 'steer'; this.tAim = { x: (x / w) * 2 - 1, y: -((y / h) * 2 - 1), live: true }; }
      } else if (x < g.zone && !this.stick) { p.role = 'stick'; this.stick = { id: p.id, bx: x, by: y, x, y }; this.paintStick(); } else {
        p.role = 'look'; this.tJust.add('tap'); this.tAim = { x: (x / w) * 2 - 1, y: -((y / h) * 2 - 1), live: true };
      }
    }
    this.pts.set(p.id, p); this.pressButtons();
  }
  fingerMove(e) {
    const p = this.pts.get(e.pointerId); if (!p) return;
    const [x, y, w, h] = this.spot(e), dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; this.last = 'touch';
    if (p.role === 'btn') this.pressButtons();
    else if (p.role === 'stick' && this.stick) {
      const s = this.stick, R = this.geo.stickR; s.x = x; s.y = y;
      const d = Math.hypot(x - s.bx, y - s.by); if (d > R) { s.bx = x - ((x - s.bx) / d) * R; s.by = y - ((y - s.by) / d) * R; }   // the stick follows a thumb that wanders
      this.paintStick();
    } else if (p.role === 'look') { this.tLook[0] += dx; this.tLook[1] += dy; if (this.tAim) { this.tAim.x = (x / w) * 2 - 1; this.tAim.y = -((y / h) * 2 - 1); } } else if (p.role === 'steer' && this.tAim) { this.tAim.x = clamp((x / w) * 2 - 1, -1, 1); this.tAim.y = clamp(-((y / h) * 2 - 1), -1, 1); }
  }
  fingerUp(e) {
    const p = this.pts.get(e.pointerId); if (!p) return;
    this.pts.delete(p.id);
    if (p.role === 'stick') { this.stick = null; this.paintStick(); }
    if ((p.role === 'steer' || p.role === 'look') && this.tAim && ![...this.pts.values()].some((q) => q.role === p.role)) this.tAim.live = false;
    if (p.role === 'steer') { const q = [...this.pts.values()].find((o) => o.role === 'extra'); if (q) { q.role = 'steer'; this.tAim.live = true; } }   // the second finger takes over
    this.pressButtons();
  }

  // ------------------------------------------------------------------ gamepads
  readPads() {
    const out = []; let list = [];
    if (this.away) { this.gp.clear(); return out; }
    try { list = typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()] : []; } catch (e) { /* not allowed here */ }
    for (const g of list) {
      if (!g || !g.connected || !g.buttons || g.buttons.length < 4) continue;
      const B = (i) => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5)), ax = (i) => (Math.abs(g.axes[i] || 0) > DEAD ? (g.axes[i] - Math.sign(g.axes[i]) * DEAD) / (1 - DEAD) : 0);
      const now = { jump: B(0), go: B(1), power: B(2) || B(7), swap: B(3), start: B(9), run: B(4) || B(5) || B(6), view: B(11), team: B(10), up: B(12) || ax(1) < -0.5, down: B(13) || ax(1) > 0.5, left: B(14) || ax(0) < -0.5, right: B(15) || ax(0) > 0.5 };
      const was = this.gp.get(g.index) || {}, s = { ...now, mx: ax(0), mz: -ax(1), lx: ax(2), ly: ax(3), just: {}, id: g.id || '' };
      const l = Math.hypot(s.mx, s.mz); if (l > 1) { s.mx /= l; s.mz /= l; }
      s.busy = l > 0 || Math.hypot(s.lx, s.ly) > 0;
      for (const n of Object.keys(now)) { s.just[n] = now[n] && !was[n]; if (now[n]) s.busy = true; }
      this.gp.set(g.index, now); out.push(s);
    }
    return out;
  }

  // ------------------------------------------------------------------ every frame
  poll(dt) {
    dt = dt > 0 ? Math.min(dt, 0.1) : 1 / 60; this.tickLock();
    const typing = this.typing, two = this.players === 2;
    const d = (list) => !typing && list.some((c) => this.down.has(c)), j = (list) => !typing && list.some((c) => this.just.has(c));
    const gps = this.readPads(), m = this.mouse, a = this.any;

    // the mouse button as the hero's power: a click, or a press held still; a drag only looks around
    m.powerJust = false;
    if (this.mouseIsPower && !two) {
      if (m.down && m.main && !m.power && m.drag <= CLICK_PX) { m.still += dt; if (m.still >= HOLD_SECS) { m.power = true; m.powerJust = true; } }
      if (m.click) m.powerJust = true;
    } else m.power = false;

    for (let i = 0; i < 2; i++) {
      const p = this.pads[i], K = two ? KEYS2[i] : KEYS1;
      if (i >= this.players) { Object.assign(p, newPad()); continue; }
      let mx = (d(K.right) ? 1 : 0) - (d(K.left) ? 1 : 0), mz = (d(K.up) ? 1 : 0) - (d(K.down) ? 1 : 0);
      const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
      let jump = d(K.jump), power = d(K.power), swap = d(K.swap), go = d(K.go);
      let jumpJust = j(K.jump), powerJust = j(K.power), swapJust = j(K.swap), goJust = j(K.go);
      let lookX = ((d(K.lookR) ? 1 : 0) - (d(K.lookL) ? 1 : 0)) * KEY_LOOK * dt, lookY = 0, fire = false, fireJust = false, pointer = false;
      if (jumpJust || powerJust || swapJust || goJust || j(K.left) || j(K.right) || j(K.up) || j(K.down)) this.dev[i] = 'keys';
      let run = d(K.run); p.flyJust = j(K.fly); p.viewJust = j(K.view); p.teamJust = j(K.team);
      p.num = -1;
      if (i === 0 && !typing) { for (let n = 0; n < 9; n++) if (this.just.has('Digit' + (n + 1)) || this.just.has('Numpad' + (n + 1))) p.num = n; }

      if (!two && i === 0) {   // the mouse belongs to a player who is alone
        lookX += m.dx * 0.005; lookY += m.dy * 0.004;
        fire = m.down && m.main; fireJust = m.just;
        if (this.last === 'mouse' && m.seen) { p.aimX = m.x; p.aimY = m.y; pointer = true; }
        if (this.mouseIsPower) { power = power || m.power || m.click; powerJust = powerJust || m.powerJust; }
      }

      for (const g of two ? (gps[i] ? [gps[i]] : []) : gps) {   // gamepad N is player N; alone, every gamepad is yours
        if (Math.hypot(g.mx, g.mz) > Math.hypot(mx, mz)) { mx = g.mx; mz = g.mz; }
        lookX += g.lx * STICK_LOOK[0] * dt; lookY += g.ly * STICK_LOOK[1] * dt;
        jump = jump || g.jump; power = power || g.power; swap = swap || g.swap; go = go || g.go;
        jumpJust = jumpJust || g.just.jump; powerJust = powerJust || g.just.power; swapJust = swapJust || g.just.swap; goJust = goJust || g.just.go;
        run = run || g.run; p.viewJust = p.viewJust || g.just.view; p.teamJust = p.teamJust || g.just.team;
        if (g.busy) { this.dev[i] = 'pad'; this.gpKind[i] = /054c|dualsense|dualshock|playstation/i.test(g.id) ? 'ps' : /057e|nintendo|joy-con|pro controller/i.test(g.id) ? 'nin' : 'xbox'; }
      }

      if (i === 0 && this.touch) {   // fingers: always player 1
        const h = (n) => this.held.has(n) || this.tJust.has(n), g = this.geo, roles = [...this.pts.values()].map((q) => q.role);
        if (this.stick && g) {
          let sx = (this.stick.x - this.stick.bx) / g.stickR, sz = -(this.stick.y - this.stick.by) / g.stickR;
          const sl = Math.hypot(sx, sz), k = sl < 0.14 ? 0 : Math.min(1, (sl - 0.14) / 0.72) / sl;
          sx *= k; sz *= k; if (Math.hypot(sx, sz) > Math.hypot(mx, mz)) { mx = sx; mz = sz; }
        }
        if (g) { const turn = Math.PI / (0.55 * Math.max(g.W, 480)); lookX += this.tLook[0] * turn; lookY += this.tLook[1] * turn * 0.7; }
        jump = jump || h('jump'); power = power || h('power'); swap = swap || h('swap'); go = go || h('go');
        jumpJust = jumpJust || this.tJust.has('jump'); powerJust = powerJust || this.tJust.has('power'); swapJust = swapJust || this.tJust.has('swap'); goJust = goJust || this.tJust.has('go');
        run = run || this.runOn; p.viewJust = p.viewJust || this.tJust.has('view'); p.teamJust = p.teamJust || this.tJust.has('team');
        if (this.mode === 'flight') { fire = fire || h('fire') || h('fire2') || roles.includes('extra'); fireJust = fireJust || this.tJust.has('fire') || this.tJust.has('fire2'); } else { fire = fire || roles.includes('look') || this.tJust.has('tap'); fireJust = fireJust || this.tJust.has('tap'); }
        if (this.last === 'touch' && this.tAim) { p.aimX = clamp(this.tAim.x, -1, 1); p.aimY = clamp(this.tAim.y, -1, 1); pointer = this.tAim.live; }
      }

      p.run = run; p.mx = mx; p.mz = mz; p.lookX = lookX; p.lookY = lookY; p.fire = fire; p.fireJust = fireJust; p.pointer = pointer;
      p.jump = jump; p.power = power; p.swap = swap; p.go = go; p.jumpJust = jumpJust; p.powerJust = powerJust; p.swapJust = swapJust; p.goJust = goJust;
    }
    m.dx = m.dy = 0; this.tLook[0] = this.tLook[1] = 0;

    const gj = (n) => gps.some((g) => g.just[n]), arrows = (c) => this.just.has(c);
    a.okJust = j(['Space', 'Enter', 'KeyX', 'KeyL', 'KeyF']) || gj('jump') || (this.locked && m.just); a.backJust = j(['Escape', 'KeyC']) || gj('go'); a.pauseJust = j(['Backspace', 'KeyP']) || gj('start');
    a.upJust = j(['KeyW']) || arrows('ArrowUp') || gj('up'); a.downJust = j(['KeyS']) || arrows('ArrowDown') || gj('down');
    a.leftJust = j(['KeyA']) || arrows('ArrowLeft') || gj('left'); a.rightJust = j(['KeyD']) || arrows('ArrowRight') || gj('right');
  }
  endFrame() { this.just.clear(); this.tJust.clear(); this.mouse.just = false; this.mouse.click = false; }

  // ------------------------------------------------------------------ what the buttons are called
  device(i = 0) { return this.dev[i] || 'keys'; }
  names(i = 0) {
    const dev = this.device(i);
    if (dev === 'touch') return { jump: this.labels.jump, power: this.labels.power, swap: this.labels.swap, go: 'GO', move: 'YOUR LEFT THUMB', look: 'DRAG THE PICTURE', run: 'THE RUN BUTTON', fly: 'JUMP + POWER', view: 'THE VIEW BUTTON', team: 'THE TEAM BUTTON' };
    if (dev === 'pad') {
      const k = this.gpKind[i], n = k === 'ps' ? ['✕', '□', '△', '○'] : k === 'nin' ? ['B', 'Y', 'X', 'A'] : ['A', 'X', 'Y', 'B'];
      return { jump: n[0], power: n[1], swap: n[2], go: n[3], move: 'LEFT STICK', look: 'RIGHT STICK', run: k === 'ps' ? 'L1' : k === 'nin' ? 'L' : 'LB', fly: n[0] + ' + ' + n[1], view: 'PRESS RIGHT STICK', team: 'PRESS LEFT STICK' };
    }
    if (this.players === 2) return i === 0 ? { jump: 'J', power: 'L', swap: 'K', go: 'I', move: 'ARROWS', look: ', and .', run: 'RIGHT SHIFT', fly: 'O', view: '', team: 'T' } : { jump: 'G', power: 'F', swap: 'Q', go: 'E', move: 'WASD', look: 'Z and X', run: 'LEFT SHIFT', fly: 'R', view: '', team: 'T' };
    return { jump: 'SPACE', power: this.mouseIsPower ? 'X or CLICK' : 'X', swap: 'C', go: 'E', move: 'WASD or ARROWS', look: this.freeLook ? 'MOVE THE MOUSE' : 'DRAG THE MOUSE', run: 'SHIFT', fly: 'F', view: 'V', team: 'T' };
  }
}
export const input = new Input();
