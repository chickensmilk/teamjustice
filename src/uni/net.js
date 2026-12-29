// Playing together over the internet, for Heroes of the Universes.
//
// One device HOSTS a game and gets a short code; the others JOIN by typing the code. No accounts, no names, no chat.
// The devices find each other through PeerJS's free meeting point (the "broker"); after that the game's messages go
// straight from device to device (WebRTC). Every guest talks to the host, and the host passes things on (a star).
// Nothing leaves the device except the game code and two random strings.
// Importing this file does nothing: PeerJS is only loaded, and the network only touched, by host() or join().
//
//   import { net } from './net.js';
//   net.active            true while hosting or joined
//   net.isHost            true when hosting, and also when not online at all (a solo game is its own host)
//   net.code              the game code, e.g. 'KRMW7', or null
//   net.me                this device's seat: 0 for the host, 1..6 for guests
//   net.roster            [{ seat, players: 1|2, ready, info }] sorted by seat, the same on every device (a new array each time it changes)
//   net.playerCount       people in the game: the players of every device added up (never more than 7)
//   net.ping              guests: the round trip to the host in ms (smoothed). Host: 0
//   net.linked            false while a guest is trying to get its line to the host back
//   await net.host({ players: 1|2 })        start hosting; gives the code.            Fails with .code 'offline' | 'broker' | 'taken'
//   await net.join(code, { players: 1|2 })  join; done when the roster has arrived.   Fails with .code 'notfound' | 'full' | 'started' | 'offline' | 'timeout'
//                                           (either can also fail with 'cancelled' when leave / host / join was called before it finished)
//                                           Every failure has a .message a child can read.
//   net.leave()                             stop hosting / leave; everyone is told
//   net.setOpen(open)                       host: may new devices still join? (true at the start; a device that was in the game can always come back)
//   net.setInfo(obj)  net.setReady(bool)    small JSON about this device, shown to everyone in roster[].info / .ready (can be set before host / join)
//   net.send(type, data)                    guest: to the host. Host: to every guest.   type: a short string, data: any JSON
//   net.sendTo(seat, type, data)            host only
//   net.relay(type, data)                   guest: to the host AND, through the host, to all the other guests
//   net.on(type, fn)  net.off(type, fn)     fn(data, fromSeat)
//       built in: 'roster' (roster)   'join' (seat)   'leave' (seat)   'closed' ({ reason })   'link' ({ up })
//       'join' on the host also fires when a device that was already in the roster comes back on a new line: send it the state again.
//       'closed' reasons: 'host' (the host left), 'lost' (the line is gone for good), 'full' (came back but no room),
//                         'replaced' (the same browser tab was copied and the copy took the seat), 'left' (this page was closed)
//   net.cleanCode(typed)                    what a typed code turns into (capitals, no spaces, look-alikes fixed)
//
// send / sendTo / relay take one more argument, `true`, for things that are sent again and again anyway (positions): such a
// message is skipped instead of piling up when that device's line is backed up. Without it every message arrives, in order.
// Sending never throws; a message for a line that is not open is simply not delivered.
// How much: a message of up to 5000 letters goes as one piece; a longer one is cut up and put together again (up to 4 MB),
// so it works but holds up everything behind it. Positions 10 to 20 times a second, a few KB each, are fine.
// Listen (net.on) BEFORE calling join(): the host may send the state of the game the moment the join is done.

const DEV = !!(import.meta.env && import.meta.env.DEV);

const ID_PREFIX = 'tjgames-universes-';
// The letters of a code: no vowels (so a code never spells a word) and nothing that looks like something else (no 0 O, 1 I L, 5 S, 2 Z, 8).
const ALPHABET = 'BCDFGHJKMNPQRTVWXY34679';
const LOOKALIKE = { 8: 'B', U: 'V' };
const CODE_LEN = 5, MAX_PLAYERS = 7, MAX_SEAT = 6;
const PING_MS = 2000;          // a guest pings the host this often
const GUEST_SILENT_MS = 8000;  // the host drops a guest it has not heard for this long
const HOST_SILENT_MS = 6000;   // a guest decides the host is gone after this long ...
const RECONNECT_MS = 10000;    // ... and then tries to get back for this long
const BROKER_MS = 8000;        // how long to wait for the meeting point
const DIAL_MS = 12000;         // how long to wait for the line to the host
const HELLO_MS = 6000;         // a new line has this long to say who it is
const CHUNK = 5000;            // longer messages go in pieces (5000 letters is under 16 KB whatever the letters are)
const DROP_BYTES = 64 * 1024;  // "skip if backed up" messages are skipped above this much waiting to go
const STUCK_BYTES = 4 * 1024 * 1024, MAX_MESSAGE = 4 * 1024 * 1024, MAX_INFO = 2000;
const RESERVED = new Set(['roster', 'join', 'leave', 'closed', 'link']);
// PeerJS's own list is Google's STUN plus two free TURN servers of theirs; those TURN names no longer exist (checked
// 2026-12), so a second STUN is added here. They stay in the list: they cost nothing while gone and help if they return.
const ICE = { iceServers: [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
] };
const MESSAGES = {
  offline: 'Could not reach the game network. Check the internet and try again.',
  broker: 'Could not reach the game network. Check the internet and try again.',
  taken: 'Could not make a game code. Try again.',
  notfound: 'There is no game with that code. Check the code and try again.',
  full: 'That game is full.',
  started: 'That game has already started.',
  timeout: 'Could not connect to that game. Try again. It works best on the same Wi-Fi.',
  cancelled: 'Stopped.',
};
const fail = (code) => { const e = new Error(MESSAGES[code] || MESSAGES.offline); e.code = code; return e; };
const now = () => performance.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const offlineNow = () => typeof navigator !== 'undefined' && navigator.onLine === false;
const noop = () => {};

// ---------------------------------------------------------------- state
let mode = 'off';                 // 'off' | 'host' | 'guest'
let gen = 0;                      // goes up on every leave / host / join: anything started before then stops
let PeerClass = null, peer = null, timer = 0, ticked = 0;
let code = null, me = 0, open = true;
const my = { players: 1, ready: false, info: {} };
let roster = [{ seat: 0, players: 1, ready: false, info: {} }];
const trying = new Set();         // peers still on their way to the broker
// host
const guests = new Map();         // seat -> { seat, token, players, ready, info, c, seen }
const pending = new Set();        // { c, at }: lines that have not said hello yet
const known = new Map();          // token -> seat, for every device that has been in this game: it gets its seat back
let brokerTried = 0;
// guest
let conn = null, hostId = '', heard = 0, pinged = 0, ping = 0, linked = false, redialing = false;

// ---------------------------------------------------------------- listeners
const listeners = new Map();
function on(type, fn) { if (typeof fn !== 'function') return; if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); }
function off(type, fn) { const set = listeners.get(type); if (set) set.delete(fn); }
function emit(type, data, from) {
  const set = listeners.get(type); if (!set) return;
  for (const fn of [...set]) { try { fn(data, from); } catch (e) { if (typeof reportError === 'function') reportError(e); else console.error(e); } }
}

// ---------------------------------------------------------------- codes and tokens
function randomText(n, letters) {
  const r = new Uint32Array(n); crypto.getRandomValues(r);
  let s = ''; for (let i = 0; i < n; i++) s += letters[r[i] % letters.length];
  return s;
}
function cleanCode(typed) {
  let s = ''; for (const ch of String(typed == null ? '' : typed).toUpperCase()) { if (/[A-Z0-9]/.test(ch)) s += LOOKALIKE[ch] || ch; }
  return s;
}
const validCode = (c) => c.length === CODE_LEN && [...c].every((ch) => ALPHABET.includes(ch));
// A random string that stays the same while this tab is open: the host knows the device by it and gives it its seat back.
let tokenMemo = '';
function token() {
  if (tokenMemo) return tokenMemo;
  const KEY = 'tj-uni-net';
  try { tokenMemo = sessionStorage.getItem(KEY) || ''; } catch { /* no storage: remember it for this page only */ }
  if (!/^[a-z0-9]{16}$/.test(tokenMemo)) { tokenMemo = randomText(16, 'abcdefghijklmnopqrstuvwxyz0123456789'); try { sessionStorage.setItem(KEY, tokenMemo); } catch { /* fine */ } }
  return tokenMemo;
}

// ---------------------------------------------------------------- the wire: text frames, each a JSON [type, data]
const pack = (type, data) => JSON.stringify([type, data === undefined ? null : data]);
// Puts one message on a line. Never throws; false when it did not go.
function put(c, text, skipIfBusy) {
  const dc = c && c.dataChannel;
  if (!dc || dc.readyState !== 'open') return false;
  if (skipIfBusy && dc.bufferedAmount > DROP_BYTES) return false;
  try {
    if (text.length <= CHUNK) { dc.send(text); return true; }
    let i = 0;
    while (text.length - i > CHUNK) {
      let j = i + CHUNK; const u = text.charCodeAt(j); if (u >= 0xdc00 && u <= 0xdfff) j--;   // never cut an emoji in half
      dc.send('+' + text.slice(i, j)); i = j;
    }
    dc.send('.' + text.slice(i));
    return true;
  } catch { return false; }
}
const partial = new WeakMap();    // line -> the pieces of a long message so far
function unpack(c, frame) {
  if (typeof frame !== 'string' || !frame) return null;
  const k = frame[0];
  if (k === '+' || k === '.') {
    const sofar = (partial.get(c) || '') + frame.slice(1);
    if (k === '+') { partial.set(c, sofar.length > MAX_MESSAGE ? '' : sofar); return null; }
    partial.delete(c); frame = sofar;
  }
  try { const m = JSON.parse(frame); if (Array.isArray(m) && typeof m[0] === 'string') return m; } catch { /* not ours */ }
  return null;
}
function hangUp(c) { try { if (c) c.close(); } catch { /* already gone */ } }
function destroy(p) { try { if (p) p.destroy(); } catch { /* already gone */ } }
function cleanInfo(x) {
  try { const s = JSON.stringify(x == null ? {} : x); if (s && s.length <= MAX_INFO) { const o = JSON.parse(s); if (o && typeof o === 'object' && !Array.isArray(o)) return o; } } catch { /* not JSON */ }
  return {};
}
const userType = (type) => typeof type === 'string' && type !== '' && type[0] !== '~' && !RESERVED.has(type);

// ---------------------------------------------------------------- the broker
async function loadPeer() {
  if (PeerClass) return;
  try { const m = await import('peerjs'); PeerClass = m.Peer || m.default; } catch { throw fail('offline'); }
  if (!PeerClass) throw fail('offline');
}
// The broker's address can be changed on a dev server only (window.__PEER = { host, port, path, secure }), to test with a local PeerServer.
const peerOptions = () => ({ debug: 0, config: ICE, ...((DEV && typeof window !== 'undefined' && window.__PEER) || {}) });
function openPeer(id, ms) {
  return new Promise((resolve, reject) => {
    let p, done = false, t = 0;
    const end = (err) => {
      if (done) return; done = true; clearTimeout(t); trying.delete(p);
      p.off('open', onOpen); p.off('error', onError); p.off('close', onClose);
      if (err) { destroy(p); reject(err); } else resolve(p);
    };
    const onOpen = () => end(null);
    const onError = (e) => end(fail(e && e.type === 'unavailable-id' ? 'taken' : offlineNow() ? 'offline' : 'broker'));
    const onClose = () => end(fail('cancelled'));
    try { p = new PeerClass(id, peerOptions()); } catch { reject(fail('broker')); return; }
    trying.add(p);
    t = setTimeout(() => end(fail(offlineNow() ? 'offline' : 'broker')), ms);
    p.on('open', onOpen); p.on('error', onError); p.on('close', onClose);
  });
}

// ---------------------------------------------------------------- hosting
function buildRoster() {
  const list = [{ seat: 0, players: my.players, ready: my.ready, info: my.info }];
  for (const g of [...guests.values()].sort((a, b) => a.seat - b.seat)) list.push({ seat: g.seat, players: g.players, ready: g.ready, info: g.info });
  return list;
}
function publish(except) {
  roster = buildRoster();
  const text = pack('~r', roster);
  for (const g of guests.values()) if (g !== except) put(g.c, text);
}
function pickSeat(want) {
  if (want && !guests.has(want)) return want;
  const held = new Set(known.values());
  for (let s = 1; s <= MAX_SEAT; s++) if (!guests.has(s) && !held.has(s)) return s;
  for (let s = 1; s <= MAX_SEAT; s++) if (!guests.has(s)) return s;
  return 0;
}
function refuse(c, reason) { put(c, pack('~no', { reason })); setTimeout(() => hangUp(c), 600); return null; }
function onHello(c, d) {
  const t = d && typeof d.t === 'string' && d.t.length >= 8 && d.t.length <= 64 ? d.t : '';
  if (!t) { hangUp(c); return null; }
  const players = d.p === 2 ? 2 : 1;
  let old = null; for (const g of guests.values()) if (g.token === t) old = g;
  if (!old && !known.has(t) && !open) return refuse(c, 'started');
  let count = my.players; for (const g of guests.values()) if (g !== old) count += g.players;
  if (count + players > MAX_PLAYERS || (!old && guests.size >= MAX_SEAT)) return refuse(c, 'full');
  if (old) { guests.delete(old.seat); refuse(old.c, 'replaced'); }     // the same device on a new line: the old line goes
  const seat = pickSeat(old ? old.seat : known.get(t));
  const g = { seat, token: t, players, ready: !!d.y, info: cleanInfo(d.i), c, seen: now() };
  guests.set(seat, g);
  known.delete(t); known.set(t, seat); if (known.size > 64) known.delete(known.keys().next().value);
  publish(g);
  put(c, pack('~ok', { seat, roster }));
  emit('join', seat, seat); emit('roster', roster, 0);
  return g;
}
function drop(g) {
  if (guests.get(g.seat) !== g) return;
  guests.delete(g.seat); hangUp(g.c);
  publish();
  emit('leave', g.seat, g.seat); emit('roster', roster, 0);
}
function onGuestData(g, frame) {
  g.seen = now();
  const m = unpack(g.c, frame); if (!m) return;
  const type = m[0], data = m[1];
  if (type[0] !== '~') { if (!RESERVED.has(type)) emit(type, data, g.seat); return; }
  if (type === '~p') put(g.c, pack('~q', data));
  else if (type === '~i') { g.info = cleanInfo(data); publish(); emit('roster', roster, 0); }
  else if (type === '~y') { g.ready = !!data; publish(); emit('roster', roster, 0); }
  else if (type === '~x' || type === '~X') {
    if (!Array.isArray(data) || !userType(data[0])) return;
    const text = pack('~f', [g.seat, data[0], data[1]]);
    for (const o of guests.values()) if (o !== g) put(o.c, text, type === '~X');
    emit(data[0], data[1], g.seat);
  } else if (type === '~bye') { known.delete(g.token); drop(g); }
}
function onConnection(c, myGen) {
  const p = { c, at: now() }; let g = null, said = false;
  pending.add(p);
  c.on('data', (frame) => {
    if (gen !== myGen) return;
    if (said) { if (g && guests.get(g.seat) === g) onGuestData(g, frame); return; }
    const m = unpack(c, frame); if (!m || m[0] !== '~hi') return;
    said = true; pending.delete(p); g = onHello(c, m[1]);
  });
  // A guest whose line closes stays in the roster until it has been silent for 8 s, or comes back on a new line.
  c.on('close', () => pending.delete(p));
  c.on('error', noop);
}
function hostTick() {
  const t = now();
  if (t - ticked > 4000) for (const g of guests.values()) g.seen = t;   // this device was asleep: nobody is dropped for that
  ticked = t;
  for (const g of [...guests.values()]) {
    const dc = g.c.dataChannel;
    if (t - g.seen > GUEST_SILENT_MS || (dc && dc.bufferedAmount > STUCK_BYTES)) drop(g);
  }
  for (const p of [...pending]) if (t - p.at > HELLO_MS) { pending.delete(p); hangUp(p.c); }
  // If the meeting point drops the host, get back on it: without it nobody new can join and nobody can come back.
  if (peer && peer.disconnected && !peer.destroyed && t - brokerTried > 3000) { brokerTried = t; try { peer.reconnect(); } catch { /* try again in 3 s */ } }
}
async function host(opts) {
  leave(); const myGen = gen;
  my.players = opts && opts.players === 2 ? 2 : 1;
  if (offlineNow()) throw fail('offline');
  await loadPeer();
  if (gen !== myGen) throw fail('cancelled');
  const until = now() + BROKER_MS;
  let p = null, c = '';
  for (let i = 0; i < 6 && !p; i++) {
    c = randomText(CODE_LEN, ALPHABET);
    try { p = await openPeer(ID_PREFIX + c, Math.max(2500, until - now())); } catch (e) {
      if (gen !== myGen) throw fail('cancelled');
      if (e.code !== 'taken') throw e;       // 'taken': another game has this code, so pick another
    }
  }
  if (gen !== myGen) { destroy(p); throw fail('cancelled'); }
  if (!p) throw fail('taken');
  peer = p; code = c; mode = 'host'; me = 0; open = true; ping = 0; brokerTried = 0;
  roster = buildRoster();
  p.on('connection', (cn) => onConnection(cn, myGen));
  p.on('error', noop);
  ticked = now(); timer = setInterval(hostTick, 1000);
  emit('roster', roster, 0);
  return c;
}

// ---------------------------------------------------------------- joining
function applyRoster(list, first) {
  if (!Array.isArray(list)) return;
  const next = [];
  for (const e of list) {
    if (!e || !Number.isInteger(e.seat) || e.seat < 0 || e.seat > MAX_SEAT) continue;
    const mine = e.seat === me;      // what this device says about itself is always the newest
    next.push({ seat: e.seat, players: e.players === 2 ? 2 : 1, ready: mine ? my.ready : !!e.ready, info: mine ? my.info : cleanInfo(e.info) });
  }
  next.sort((a, b) => a.seat - b.seat);
  if (!first && JSON.stringify(next) === JSON.stringify(roster)) return;   // the host saying back what this device just set
  const before = roster; roster = next;
  if (!first) {
    for (const e of next) if (e.seat !== me && !before.some((b) => b.seat === e.seat)) emit('join', e.seat, e.seat);
    for (const b of before) if (b.seat !== me && !next.some((e) => e.seat === b.seat)) emit('leave', b.seat, b.seat);
  }
  emit('roster', roster, 0);
}
function onHostData(c, frame) {
  if (c !== conn) return;
  heard = now();
  const m = unpack(c, frame); if (!m) return;
  const type = m[0], data = m[1];
  if (type[0] !== '~') { if (!RESERVED.has(type)) emit(type, data, 0); return; }
  if (type === '~q') { const rtt = Math.max(0, now() - data); if (rtt < 60000) ping = ping ? ping * 0.7 + rtt * 0.3 : rtt; }
  else if (type === '~r') applyRoster(data, false);
  else if (type === '~f') { if (Array.isArray(data) && userType(data[1])) emit(data[1], data[2], data[0]); }
  else if (type === '~bye') endGame('host');
  else if (type === '~no') endGame(data && data.reason === 'replaced' ? 'replaced' : 'lost');
}
// Rings the host and says hello. Done when the host has given this device a seat and the roster.
function dial(p, ms, myGen, first) {
  return new Promise((resolve, reject) => {
    let done = false, c = null, t = 0;
    const end = (err) => {
      if (done) return; done = true; clearTimeout(t); p.off('error', onPeerError);
      if (err) { hangUp(c); reject(gen === myGen ? err : fail('cancelled')); } else resolve();
    };
    const onPeerError = (e) => { const k = e && e.type; if (k === 'peer-unavailable') end(fail('notfound')); else if (k === 'network' || k === 'server-error' || k === 'socket-error' || k === 'socket-closed' || k === 'disconnected') end(fail('offline')); };
    t = setTimeout(() => end(fail('timeout')), ms);
    p.on('error', onPeerError);
    try { c = p.connect(hostId, { reliable: true, serialization: 'raw' }); } catch { c = null; }
    if (!c) { end(fail('offline')); return; }
    c.on('open', () => put(c, pack('~hi', { t: token(), p: my.players, y: my.ready, i: my.info })));
    c.on('data', (frame) => {
      if (done) { onHostData(c, frame); return; }
      const m = unpack(c, frame); if (!m) return;
      if (m[0] === '~no') end(fail(m[1] && m[1].reason === 'started' ? 'started' : 'full'));
      else if (m[0] === '~ok' && m[1] && gen === myGen) {
        conn = c; mode = 'guest'; me = Math.min(MAX_SEAT, Math.max(1, m[1].seat | 0)); linked = true; redialing = false; heard = pinged = now();
        if (!timer) { ticked = now(); timer = setInterval(guestTick, 1000); }
        end(null);
        applyRoster(m[1].roster, first);
        put(c, pack('~p', Math.round(now())));
      }
    });
    c.on('close', () => { if (!done) end(fail('timeout')); else if (c === conn) hostLost(); });
    c.on('error', () => { if (!done) end(fail('timeout')); });
  });
}
function guestTick() {
  const t = now();
  if (t - ticked > 4000) heard = t;          // this device was asleep: give the line a fresh chance before giving up on it
  ticked = t;
  if (redialing || !conn) return;
  if (t - heard > HOST_SILENT_MS) { hostLost(); return; }
  if (t - pinged >= PING_MS - 100) { pinged = t; put(conn, pack('~p', Math.round(t))); }
}
// The line to the host is gone: try for about 10 s to get back in (the host keeps the seat for this device), then give up.
function hostLost() {
  if (mode !== 'guest' || redialing) return;
  const myGen = gen, old = conn;
  redialing = true; linked = false; conn = null; hangUp(old);
  emit('link', { up: false }, 0);
  if (gen === myGen) redial(myGen);
}
async function redial(myGen) {
  const until = now() + RECONNECT_MS;
  let why = 'lost';
  while (gen === myGen && now() < until) {
    try {
      if (!peer || peer.destroyed || peer.disconnected) {
        destroy(peer); peer = null;
        const p = await openPeer(ID_PREFIX + 'g-' + randomText(16, ALPHABET), Math.max(1500, until - now()));
        if (gen !== myGen) { destroy(p); return; }
        peer = p; p.on('error', noop);
      }
      await dial(peer, Math.max(1500, Math.min(6000, until - now())), myGen, false);
      if (gen === myGen) emit('link', { up: true }, 0);
      return;
    } catch (e) {
      if (gen !== myGen) return;
      if (e.code === 'full') { why = 'full'; break; }
      if (e.code === 'started') break;
      await sleep(700);
    }
  }
  if (gen === myGen) endGame(why);
}
async function join(typed, opts) {
  leave(); const myGen = gen;
  my.players = opts && opts.players === 2 ? 2 : 1;
  const c = cleanCode(typed);
  if (!validCode(c)) throw fail('notfound');
  if (offlineNow()) throw fail('offline');
  let p;
  try { await loadPeer(); if (gen !== myGen) throw fail('cancelled'); p = await openPeer(ID_PREFIX + 'g-' + randomText(16, ALPHABET), BROKER_MS); } catch (e) {
    throw gen !== myGen || e.code === 'cancelled' ? fail('cancelled') : fail('offline');
  }
  if (gen !== myGen) { destroy(p); throw fail('cancelled'); }
  peer = p; hostId = ID_PREFIX + c; code = c; ping = 0;
  p.on('error', noop);
  try { await dial(p, DIAL_MS, myGen, true); } catch (e) { if (gen === myGen) reset(false); throw e; }
  if (gen !== myGen) throw fail('cancelled');
  return c;
}

// ---------------------------------------------------------------- leaving
// Back to "not online". linger: keep the lines for a moment so a goodbye that was just sent gets out.
function reset(linger) {
  gen++;
  const p = peer, lines = [conn, ...[...guests.values()].map((g) => g.c), ...[...pending].map((x) => x.c)];
  clearInterval(timer); timer = 0;
  for (const q of [...trying]) destroy(q);
  peer = null; conn = null; mode = 'off'; code = null; me = 0; open = true; ping = 0; linked = false; redialing = false; hostId = '';
  guests.clear(); pending.clear(); known.clear();
  roster = [{ seat: 0, players: my.players, ready: my.ready, info: my.info }];
  const close = () => { for (const c of lines) hangUp(c); destroy(p); };
  if (linger) setTimeout(close, 500); else close();
}
function sayBye() {
  const text = pack('~bye', null);
  if (mode === 'host') for (const g of guests.values()) put(g.c, text); else if (mode === 'guest') put(conn, text);
}
function leave() { sayBye(); reset(true); }
function endGame(reason) { if (mode === 'off') return; reset(false); emit('closed', { reason }, 0); }
// The page is closing (or the phone is putting it away for good): tell the others now instead of letting them wait.
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => { if (mode !== 'off') { sayBye(); reset(true); emit('closed', { reason: 'left' }, 0); } });

// ---------------------------------------------------------------- this device's own line in the roster
function changedMine(type, value) {
  if (mode === 'host') { publish(); emit('roster', roster, 0); return; }
  roster = roster.map((e) => (e.seat === me ? { ...e, ready: my.ready, info: my.info } : e));
  if (mode === 'guest') put(conn, pack(type, value));
  emit('roster', roster, 0);
}
function setInfo(obj) { my.info = cleanInfo(obj); changedMine('~i', my.info); }
function setReady(ready) { my.ready = !!ready; changedMine('~y', my.ready); }
function setOpen(o) { if (mode === 'host') open = !!o; }

// ---------------------------------------------------------------- the game's own messages
function frameFor(type, data) {
  if (!userType(type)) { if (DEV) console.warn('net: "' + type + '" cannot be used as a message type'); return ''; }
  try { return pack(type, data); } catch { if (DEV) console.warn('net: "' + type + '" could not be turned into JSON'); return ''; }
}
function send(type, data, skipIfBusy) {
  if (mode === 'off') return;
  const text = frameFor(type, data); if (!text) return;
  if (mode === 'host') for (const g of guests.values()) put(g.c, text, skipIfBusy); else put(conn, text, skipIfBusy);
}
function sendTo(seat, type, data, skipIfBusy) {
  if (mode === 'guest') { if (seat === 0) send(type, data, skipIfBusy); return; }
  const g = guests.get(seat); if (!g) return;
  const text = frameFor(type, data); if (text) put(g.c, text, skipIfBusy);
}
function relay(type, data, skipIfBusy) {
  if (mode !== 'guest') { send(type, data, skipIfBusy); return; }
  if (!frameFor(type, data)) return;
  put(conn, pack(skipIfBusy ? '~X' : '~x', [type, data === undefined ? null : data]), skipIfBusy);
}

export const net = {
  get active() { return mode !== 'off'; },
  get isHost() { return mode !== 'guest'; },
  get code() { return code; },
  get me() { return me; },
  get roster() { return roster; },
  get playerCount() { let n = 0; for (const e of roster) n += e.players; return n; },
  get ping() { return mode === 'guest' ? Math.round(ping) : 0; },
  get linked() { return mode === 'host' || (mode === 'guest' && linked); },
  maxPlayers: MAX_PLAYERS,
  host, join, leave, setOpen, setInfo, setReady, send, sendTo, relay, on, off, cleanCode,
};
// On a dev server only: what the tests poke at.
if (DEV) net._dev = { get conn() { return conn; }, get peer() { return peer; }, get guests() { return guests; }, stopTicking() { clearInterval(timer); timer = 0; } };
export default net;
