/* Bubble Arena (Đấu Trường Bọt Game) room server — Pháo Nổ, Poker, … — — one Durable Object per room code.
   The game engine (../../games/phao/engine.js) runs here, so the room lives on Cloudflare instead of on the TV.
   Phones and TVs connect with a WebSocket to /room/<CODE>?role=player|tv&cid=<clientId>. */
import { DurableObject } from 'cloudflare:workers';
import E from '../../games/phao/engine.js';
import makePoker from '../../games/poker/engine.js';
import makeTala from '../../games/tala/engine.js';
import makeSam from '../../games/sam/engine.js';
import makeTienLen from '../../games/tienlen/engine.js';
import makeUno from '../../games/uno/engine.js';
import makeMaSoi from '../../games/masoi/engine.js';
import makeTranhKe from '../../games/tranhke/engine.js';
import makeBauCua from '../../games/baucua/engine.js';
import makeSpy from '../../games/spy/engine.js';
import makeMatMa from '../../games/matma/engine.js';
import makeGiangHo from '../../games/giangho/engine.js';
import makeNoiGian from '../../games/noigian/engine.js';
import makeKhanHoang from '../../games/khanhoang/engine.js';
import makeXuyenViet from '../../games/xuyenviet/engine.js';
import makeLatHinh from '../../games/lathinh/engine.js';
import makeBayLa from '../../games/bayla/engine.js';
import makeThoiKhoi from '../../games/thoikhoi/engine.js';
import makeDaoVang from '../../games/daovang/engine.js';
import makeChemGio from '../../games/chemgio/engine.js';
import makeBangMau from '../../games/bangmau/engine.js';
import makeNhanhMat from '../../games/nhanhmat/engine.js';
import makeCaNgua from '../../games/cangua/engine.js';
import makeDongTam from '../../games/dongtam/engine.js';
import makeOAnQuan from '../../games/oanquan/engine.js';
import makeDuaTrau from '../../games/duatrau/engine.js';
import makeChoNgoc from '../../games/chongoc/engine.js';
import makeTyPhu from '../../games/typhu/engine.js';
import makeNhaMa from '../../games/nhama/engine.js';
import makeTamQuoc from '../../games/tamquoc/engine.js';
import makeNoThan from '../../games/nothan/engine.js';
import makeCauChot from '../../games/cauchot/engine.js';
import makeCuopQua from '../../games/cuopqua/engine.js';
import makeGames from '../../games/index.js';
const G = makeGames(E, makePoker(E), makeTala(E), makeSam(E), makeTienLen(E), makeUno(E), makeMaSoi(E), makeTranhKe(E), makeBauCua(E), makeSpy(E), makeMatMa(E), makeGiangHo(E), makeNoiGian(E), makeKhanHoang(E), makeXuyenViet(E), makeLatHinh(E), makeBayLa(E), makeThoiKhoi(E), makeDaoVang(E), makeChemGio(E), makeBangMau(E), makeNhanhMat(E), makeCaNgua(E), makeDongTam(E), makeOAnQuan(E), makeDuaTrau(E), makeChoNgoc(E), makeTyPhu(E), makeNhaMa(E), makeTamQuoc(E), makeNoThan(E), makeCauChot(E), makeCuopQua(E)); // the room's current game (Pháo Nổ or Poker); the lobby stays E's
import { Club } from './club.js';
export { Club };

const CODE_RE = /^[A-Z]{4}$/;
const IDLE_WIPE_MS = 24 * 3600 * 1000; // forget a room a day after the last person leaves
const OFFLINE_AWAY_MS = 10000;  // the game needs you and your phone has been gone this long → a bot steps in
const IDLE_AWAY_MS = 45000;     // your turn and you haven't touched anything for this long → a bot steps in
const BOT_MS = 1500;            // how long the bot "thinks" before each move
const LOBBY_MS = 30000;         // after a game, back to the waiting room by itself
const START_MS = 3000;          // a new game started while others are still on the result screen: everyone gets a 3 s countdown
// Emoji reactions (sent as keys, so the art can be reskinned without touching the server).
const REACTIONS = ['laugh', 'shock', 'sweat', 'rage', 'pray', 'clap', 'fire', 'skull', 'cry', 'love', 'cool', 'ghost'];
const REACT_GAP_MS = 700;
/* Chat (docs/CHAT.md): text only (dictation happens on the phone and arrives as text). Relayed to every screen and kept
   in memory only: a short history for a reload or a late join, never written to storage, never in the game state S,
   never in a view. Gone when the room hibernates or is evicted, which is fine for table talk. */
const CHAT_MAX = 300;        // characters, after trimming
const CHAT_KEEP = 20;        // messages kept for new sockets (live chat: a short tail, sent on every (re)connect)
const CHAT_GAP_MS = 500;     // one message per half second per phone
const CHAT_RAW_MAX = 4096;   // a frame bigger than this is not a chat message (the platform allows 1 MiB per frame)
// Admin kinds a phone may only send as the host (the TV may always): the game and its settings
const HOST_ONLY = ['game', 'pkopts', 'gopts', 'pack', 'exp', 'free', 'boot', 'spectate', 'sit'];
// Bots the host can sit at the table (robot names, so they never land in a real person's club history)
const BOT_NAMES = ['Bíp', 'Bốp', 'Robo', 'Chíp', 'Tèo', 'Mèo', 'Cún', 'Bơ', 'Nấm', 'Kẹo', 'Bông', 'Su'];
const isBot = (S, n) => /^bot:/.test((S.claims || {})[n] || '');

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.S = null;
    this.code = null;
    // Answer keep-alive pings without waking the room (keeps it hibernating = free).
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}'));
    ctx.blockConcurrencyWhile(async () => {
      this.S = (await ctx.storage.get('state')) || E.newRoom();
      this.saved = JSON.stringify(this.S); // what storage holds, so an unchanged room is not written again
      this.code = (await ctx.storage.get('code')) || null;
    });
  }

  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const url = new URL(request.url);
    const code = url.pathname.split('/').pop().toUpperCase();
    if (this.code !== code) { this.code = code; await this.ctx.storage.put('code', code); }
    const role = url.searchParams.get('role') === 'tv' ? 'tv' : 'player';
    const cid = String(url.searchParams.get('cid') || '').slice(0, 40);
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1], [role]);
    pair[1].serializeAttachment({ role, cid, at: Date.now() });
    if (this.chat && this.chat.length) this.send(pair[1], { type: 'chatlog', list: this.chat }); // recent chat (in memory only)
    const S = this.S, now = Date.now();
    if (S.emptyAt) { // the first one back after everyone dropped: the clocks stood still, so nobody is late yet
      delete S.emptyAt;
      for (const n in (S.wait || {})) S.wait[n] = now;
      for (const n in (S.offSince || {})) S.offSince[n] = now;
      await this.save();
    }
    await this.schedule();
    this.broadcast();
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  // ---- helpers ----
  meta(ws) { return ws.deserializeAttachment() || {}; }
  // Open sockets only. A socket that is closing is still listed inside its own close handler, so leaving
  // it out (skip) is what makes a dropped phone show as offline straight away.
  sockets(skip) { return this.ctx.getWebSockets().filter(ws => ws !== skip && ws.readyState === 1); }
  online(skip) {
    const set = new Set();
    for (const ws of this.sockets(skip)) { const m = this.meta(ws); const n = m.cid && (E.nameOf(this.S, m.cid) || E.watchNameOf(this.S, m.cid)); if (n) set.add(n); } // spectators count as online too
    return Array.from(set);
  }
  send(ws, msg) { try { ws.send(JSON.stringify(msg)); } catch (e) { /* closed */ } }

  broadcast(skip) {
    const t = Date.now(), on = this.online(skip);
    const newest = {}; for (const w of this.sockets(skip)) { const m = this.meta(w); if (m.role === 'player' && m.cid && !(newest[m.cid] && newest[m.cid].at > m.at)) newest[m.cid] = m; } // a dropped phone's old socket can linger
    const practice = Object.values(newest).filter(m => m.pr).map(m => E.nameOf(this.S, m.cid) || E.watchNameOf(this.S, m.cid)).filter(Boolean);
    const tvs = this.sockets(skip).filter(w => this.meta(w).role === 'tv').length; // phones show the table themselves when no big screen watches
    for (const ws of this.sockets(skip)) {
      const m = this.meta(ws);
      const name = m.role === 'player' && m.cid ? (E.nameOf(this.S, m.cid) || E.watchNameOf(this.S, m.cid)) : null; // a spectator gets the public view (G.view)
      const v = G.view(this.S, name, t); v.online = on; v.room = this.code; v.serverTime = t; v.practice = practice; v.seatRev = !!this.S.seatRev;
      v.away = Object.keys(this.S.away || {}); v.tvs = tvs; v.bots = Object.keys(this.S.claims).filter(n => isBot(this.S, n)); v.online = on.concat(v.bots); // a bot is always at the table
      if (this.S.phase !== 'lobby' && !on.includes(v.host)) v.host = this.hostName(on);
      v.turnIdle = this.idleFor(t, on);
      v.lobbyIn = this.S.phase === 'over' && this.S.overAt && !this.S.startAt && !this.pauses() ? Math.max(0, this.S.overAt + LOBBY_MS - t) : null;
      v.startIn = this.S.startAt ? Math.max(0, this.S.startAt - t) : null;
      v.more = this.S.phase === 'over' ? (this.S.more || []).concat(v.bots.filter(b => this.S.claims[b])) : [];
      // after a game: the waiting room as it will look, for phones that tapped "Back to waiting room" before the clock ran out
      if (this.S.phase === 'over') { const L = Object.assign({}, this.S, { phase: 'lobby', players: [], winner: null, awards: null }); v.lobbyView = G.view(L, name, t); }
      this.send(ws, { type: 'state', view: v });
    }
  }

  // Tá Lả and Sâm end on a final screen (scores, chart, who pays whom) that stays until people leave it
  pauses() { const g = G.id(this.S); return g === 'tala' || g === 'sam' || g === 'tienlen' || g === 'uno' || g === 'masoi' || g === 'tranhke' || g === 'cuopqua'; } // Gián Điệp and Mật Mã count down to the waiting room like Pháo Nổ and Bầu Cua
  // From the waiting room a game starts at once; while the room is still on the result screen it starts after a countdown
  startGame(now) {
    const S = this.S;
    if (S.phase !== 'over') return G.start(S, this.online());
    if (!S.startAt) S.startAt = now + START_MS;
    return null;
  }

  /* Một ván nữa: on the result screen each phone may ask for one more game (a toggle; its avatar piles on the button).
     Once every online player still on the result screen asks, the next game starts after the usual 3 s countdown,
     with no host needed. Bots always agree; a phone that went back to the waiting room ('left') is not waited for. */
  oneMore(name, now, kind) {
    const S = this.S;
    if (!name || !S.claims[name]) return 'Pick your name first';
    if (S.phase !== 'over') return 'The game is still on';
    S.more = S.more || []; S.left = S.left || [];
    const i = S.more.indexOf(name);
    if (kind === 'left') { if (i >= 0) S.more.splice(i, 1); if (S.left.indexOf(name) < 0) S.left.push(name); }
    else { if (i >= 0) S.more.splice(i, 1); else S.more.push(name); const j = S.left.indexOf(name); if (j >= 0) S.left.splice(j, 1); }
    const on = this.online(), stay = Object.keys(S.claims).filter(n => !isBot(S, n) && on.includes(n) && S.left.indexOf(n) < 0);
    const all = S.more.length > 0 && stay.every(n => S.more.indexOf(n) >= 0);
    if (all && !S.startAt) { S.moreGo = true; return this.startGame(now); }
    if (!all && S.moreGo && S.startAt) { S.startAt = null; S.moreGo = false; } // someone changed their mind during the countdown
    return null;
  }

  // Every write is billed: a tap that changed nothing (a wrong card, a second tap) writes nothing.
  async save() {
    const now = JSON.stringify(this.S);
    if (now === this.saved) return;
    await this.ctx.storage.put('state', this.S); this.saved = now;
  }

  // The host runs the room (starts games). If they're offline, the first online player in seat order stands in.
  hostName(on) {
    const S = this.S; on = on || this.online();
    if (S.host && S.claims[S.host] && on.includes(S.host)) return S.host;
    return E.seatOrder(S).find(n => on.includes(n)) || S.host || null;
  }

  /* Away players: keep track of who the game is waiting on and since when, and let a bot play for anyone
     who is gone (offline) or not responding, so a missing player stalls the game only once. */
  track(now) {
    const S = this.S, on = this.online();
    S.wait = S.wait || {}; S.away = S.away || {}; S.offSince = S.offSince || {};
    if (S.phase !== 'play') { S.wait = {}; S.away = {}; S.offSince = {}; }
    else {
      const need = G.needed(S);
      Object.keys(S.wait).forEach(n => { if (!need.includes(n)) delete S.wait[n]; });
      need.forEach(n => { if (!S.wait[n]) S.wait[n] = now; });
      E.seatOrder(S).forEach(n => { if (on.includes(n)) delete S.offSince[n]; else if (!S.offSince[n]) S.offSince[n] = now; });
      Object.keys(S.away).forEach(n => { const p = S.players.find(x => x.name === n); if (!p || !p.alive) delete S.away[n]; });
      S.players.forEach(p => { if (p.alive && isBot(S, p.name) && !S.away[p.name]) S.away[p.name] = true; }); // bot seats play by themselves
    }
    if (S.phase === 'over' && !S.overAt) S.overAt = now;
    if (S.phase !== 'over') { S.overAt = null; S.startAt = null; S.more = []; S.left = []; S.moreGo = false; }
  }
  // The current turn's "a bot takes over in…" clock (only for a plain turn — prompts have their own clocks).
  idleFor(t, on) {
    const S = this.S; if (S.phase !== 'play' || S.prompt || S.pending) return null;
    if (G.id(S) === 'poker') return null; // poker has its own turn clock
    const need = G.needed(S); if (need.length !== 1) return null;
    const n = need[0], since = S.wait && S.wait[n];
    if (!since || (S.away && S.away[n]) || !on.includes(n)) return null;
    return { name: n, ms: Math.max(0, since + IDLE_AWAY_MS - t), total: IDLE_AWAY_MS };
  }
  // When does the next away/bot thing happen?
  awayDue() {
    const S = this.S, due = [];
    if (S.phase !== 'play') return due;
    const on = this.online();
    for (const n in (S.wait || {})) {
      const since = S.wait[n];
      if (S.away[n]) due.push(since + BOT_MS);
      else if (!on.includes(n)) due.push(Math.max(since, S.offSince[n] || since) + OFFLINE_AWAY_MS);
      else if (G.needed(S).length === 1) due.push(since + IDLE_AWAY_MS); // only a turn waits on one person; prompts time out by themselves
    }
    return due;
  }
  // Run every bot move that's due. Returns true when something changed.
  botStep(now) {
    const S = this.S; let changed = false;
    for (let guard = 0; guard < 12 && S.phase === 'play'; guard++) {
      this.track(now);
      const on = this.online();
      let acted = false;
      for (const n of G.needed(S)) {
        if (G.id(S) === 'masoi' && !isBot(S, n)) continue; // Ma Sói: nobody plays for a missing person (the narrator waits); only bot seats move
        const since = S.wait[n] || now;
        if (!S.away[n]) {
          const off = !on.includes(n) && now >= Math.max(since, S.offSince[n] || since) + OFFLINE_AWAY_MS;
          const idle = on.includes(n) && G.needed(S).length === 1 && now >= since + IDLE_AWAY_MS;
          if (off || idle) { S.away[n] = true; S.wait[n] = now; changed = true; S.log.push('🤖 ' + n + ' is away — a bot plays for them'); }
          continue;
        }
        if (now < since + BOT_MS) continue;
        const m = G.botMove(S, n), fb = G.id(S) === 'poker' ? { type: 'fold' } : { type: 'draw' };
        if (m) { const err = G.act(S, n, m, now); if (err && m.type !== fb.type) G.act(S, n, fb, now); }
        S.wait[n] = now; changed = true; acted = true;
        break; // state changed: work out who's needed again
      }
      if (!acted) break;
    }
    if (changed) this.track(now);
    return changed;
  }

  // One alarm per object: the next game deadline (Đéo! window / stalled prompt), or, when the room is empty, the clean-up
  // time. An empty room stands still: no bots play on, and the game waits for whoever comes back.
  async schedule(skip) {
    const S = this.S;
    if (!this.sockets(skip).length) return this.wakeAt((S.emptyAt || Date.now()) + IDLE_WIPE_MS);
    const due = [S.pending && S.pending.deadline, S.prompt && S.prompt.deadline, S.phase === 'over' && S.overAt && !S.startAt && !this.pauses() && S.overAt + LOBBY_MS, S.startAt].filter(Boolean).concat(G.due(S), this.awayDue());
    if (due.length) await this.wakeAt(Math.min(...due) + 20);
  }
  /* Setting an alarm is a billed write, and most moves only push the next deadline further away. So an alarm that is
     already set for earlier stays: it wakes the room, finds nothing due, and sets the next one. */
  async wakeAt(at) {
    if (this.alarmAt === undefined) this.alarmAt = await this.ctx.storage.getAlarm();
    if (this.alarmAt && this.alarmAt <= at && this.alarmAt > Date.now()) return;
    this.alarmAt = at;
    await this.ctx.storage.setAlarm(at);
  }
  // The last one out: remember when, for the clean-up
  leftEmpty(skip) { if (!this.S.emptyAt && !this.sockets(skip).length) this.S.emptyAt = Date.now(); }

  async alarm() {
    const S = this.S;
    this.alarmAt = null; // it just went off
    if (!this.sockets().length) {
      this.leftEmpty();
      if (Date.now() >= S.emptyAt + IDLE_WIPE_MS) { await this.ctx.storage.deleteAll(); this.S = E.newRoom(); this.saved = JSON.stringify(this.S); this.code = null; return; }
      await this.save(); await this.schedule(); return;
    }
    const now = Date.now();
    let changed = G.tick(S, now);
    if (S.startAt && now >= S.startAt) { S.startAt = null; G.start(S, this.online()); changed = true; }
    else if (S.phase === 'over' && S.overAt && !this.pauses() && now >= S.overAt + LOBBY_MS) { G.again(S, this.online()); changed = true; }
    this.track(now);
    if (this.botStep(now)) changed = true;
    await this.save(); // also when only the waiting clocks moved
    if (changed) this.broadcast();
    await this.schedule();
    await this.report();
  }

  async webSocketMessage(ws, raw) {
    let msg;
    try { msg = JSON.parse(raw); } catch (e) { return; }
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'ping') { this.send(ws, { type: 'pong' }); return; }
    const m = this.meta(ws), S = this.S, now = Date.now();
    if (msg.type === 'chat') { this.onChat(ws, m, msg, raw, now); return; } // never a game move, never stored
    if (msg.type === 'react') { // passes straight through to every screen; nothing is stored
      const name = m.role === 'player' && m.cid ? G.canReact(S, m.cid) : null; // players and spectators react
      this.lastReact = this.lastReact || {};
      if (!name || REACTIONS.indexOf(msg.e) < 0 || now - (this.lastReact[m.cid] || 0) < REACT_GAP_MS) return;
      this.lastReact[m.cid] = now;
      const out = JSON.stringify({ type: 'react', name, e: msg.e, id: now + '' + Math.floor(Math.random() * 1000) });
      for (const w of this.sockets()) { try { w.send(out); } catch (e) { /* closed */ } }
      return;
    }
    if (msg.type === 'practice') { // on their own practice table (trial/): the waiting room says so next to the name
      if (m.role !== 'player' || !m.cid || !!m.pr === !!msg.on) return;
      ws.serializeAttachment(Object.assign({}, m, { pr: msg.on ? 1 : 0 })); this.broadcast(); return;
    }
    if (msg.type === 'hold') { // which cards the player on turn has lifted (positions in their sorted hand) — for the table view; not stored
      const name = m.role === 'player' && m.cid ? E.nameOf(S, m.cid) : null;
      const p = S.phase === 'play' ? S.players[S.turn] : null;
      if (!name || !p || p.name !== name || !Array.isArray(msg.idx)) return;
      const idx = msg.idx.filter(i => Number.isInteger(i) && i >= 0 && i < p.hand.length).slice(0, 10);
      const out = JSON.stringify({ type: 'hold', name, idx });
      for (const w of this.sockets()) { try { if (this.meta(w).cid !== m.cid) w.send(out); } catch (e) { /* closed */ } } // TVs, and phones when no TV watches
      return;
    }
    let err = null;

    if (msg.type === 'admin') {
      // TV controls (any connected screen in the room may use them — it's a friends' game)
      const arg = msg.arg;
      // …but on a phone the game and its settings are the host's call, like Start (anyone can take the host role: takehost).
      // An empty room lets the phone that made it pick the game from its link before it has a name.
      if (m.role === 'player' && HOST_ONLY.indexOf(msg.kind) >= 0 && Object.keys(S.claims).length) {
        const name = m.cid ? E.nameOf(S, m.cid) : null, host = this.hostName();
        if (name !== host) { this.send(ws, { type: 'error', msg: 'Only ' + host + ' (the host) can change the game and its settings' }); return; }
      }
      switch (msg.kind) {
        case 'start': err = this.startGame(now); break;
        case 'again': err = G.again(S, this.online()); break;
        case 'game': err = G.setGame(S, arg); break;
        case 'pkopts': err = G.setPokerOpts(S, arg); break;
        case 'gopts': err = G.setOpts(S, arg); break;
        case 'host': if (S.claims[arg]) S.host = arg; break;
        case 'free': case 'boot': { // the host removes someone (player or spectator) from the room; their phone goes back to the name picker
          const r = G.boot(S, arg, this.online()); err = r.err;
          if (!err && S.keys) delete S.keys[arg];
          if (!err && r.cid) for (const w of this.sockets()) if (this.meta(w).cid === r.cid) this.send(w, { type: 'kicked' });
          break;
        }
        case 'spectate': err = G.watch(S, arg, this.online()); break; // the host makes a player a spectator
        case 'sit': err = G.sit(S, arg, this.online()); break;          // the host seats a spectator (lobby) or queues them for the next game
        case 'kick': err = G.kick(S, arg); break;
        case 'abort': if (S.phase === 'play') { S.phase = 'over'; G.again(S, this.online()); } break;
        case 'exp': err = E.setExpansion(S, !(S.expansion !== false)); break;
        case 'pack': err = E.setPack(S, arg && arg.pack, !!(arg && arg.on)); break;
        case 'seat': err = E.seat(S, arg && arg.name, arg && arg.d, arg && arg.to, arg && arg.order); break;
        case 'seats-shuffle': err = E.shuffleSeats(S); break;
        case 'seats-flip': err = E.flipSeats(S); break;
        default: return;
      }
    } else if (m.role === 'player' && m.cid) {
      const name = E.nameOf(S, m.cid);
      switch (msg.type) {
        case 'claim': {
          const want = E.cleanName(msg.name).toLowerCase();
          const nm = Object.keys(S.claims).concat(Object.keys(S.watch || {})).find(x => x.toLowerCase() === want) || msg.name;
          const owner = S.claims[nm] || (S.watch && S.watch[nm]);
          if (owner && owner !== m.cid && this.online().indexOf(nm) >= 0) err = nm + ' is already taken';
          else err = E.claim(S, m.cid, msg.name, !!owner);
          // remember which device profile sits in this seat, so the result lands in their history
          const got = E.nameOf(S, m.cid);
          if (!err && got && typeof msg.key === 'string' && /^[a-z0-9]{12,40}$/.test(msg.key)) (S.keys = S.keys || {})[got] = msg.key;
          break;
        }
        case 'release': err = E.release(S, m.cid); break;
        case 'watch': err = name ? G.watch(S, name, this.online()) : 'Pick your name first'; break; // a player leaves the seat to watch
        case 'sit': { const w = E.watchNameOf(S, m.cid); err = w ? G.sit(S, w, this.online()) : 'You are not watching'; break; } // a spectator takes a seat (or the next game's)
        case 'takehost': err = E.takeHost(S, m.cid); break; // Làm chủ phòng: anyone seated may take over running the room
        case 'bot': { // the host adds or removes a bot seat between games
          if (!name || name !== this.hostName()) { err = 'Only the host can add bots'; break; }
          if (S.phase === 'play') { err = 'Between games'; break; }
          if (msg.op === 'add') {
            if (Object.keys(S.claims).length >= G.cap(G.id(S))) { err = 'The table is full (' + G.cap(G.id(S)) + ')'; break; }
            const nm = BOT_NAMES.find(b => !Object.keys(S.claims).some(c => c.toLowerCase() === b.toLowerCase()));
            if (!nm) { err = 'No more bots'; break; }
            const host = S.host; err = E.claim(S, 'bot:' + nm, nm, false); S.host = host;
          } else if (msg.name && isBot(S, msg.name)) { delete S.claims[msg.name]; S.seats = (S.seats || []).filter(n => n !== msg.name); }
          break;
        }
        case 'start': err = !name ? 'Pick your name first' : name !== this.hostName() ? 'Only ' + this.hostName() + ' (the host) can start the game' : this.startGame(now); break;
        case 'back': if (S.away) { delete S.away[name]; if (S.wait && S.wait[name]) S.wait[name] = now; } break;
        case 'again': if (S.phase !== 'over') err = G.again(S, this.online()); else this.oneMore(name, now, 'left'); break; // after a game each phone goes back to the waiting room by itself (see lobbyView)
        case 'more': err = this.oneMore(name, now, 'more'); break; // Một ván nữa: everyone who stays on the result screen taps it → the next game starts by itself
        default:
          if (name && S.away && S.away[name]) err = 'A bot is playing for you — tap “I’m back” first';
          else { err = name ? G.act(S, name, msg, now) : 'Pick your name first'; if (!err && S.wait && S.wait[name]) S.wait[name] = now; }
      }
    } else return;

    if (err) this.send(ws, { type: 'error', msg: err });
    this.track(now);
    this.botStep(now);
    await this.save();
    await this.schedule();
    this.broadcast();
    await this.report();
  }

  // A chat line: only a seated or claimed phone may talk (the TV and spectators read); trimmed, capped, rate-limited.
  onChat(ws, m, msg, raw, now) {
    const name = m.role === 'player' && m.cid ? E.nameOf(this.S, m.cid) : null;
    if (!name) { this.send(ws, { type: 'error', msg: 'Chọn tên để chat' }); return; }
    if (typeof raw !== 'string' || raw.length > CHAT_RAW_MAX || typeof msg.text !== 'string') { this.send(ws, { type: 'error', msg: 'Tin nhắn dài quá' }); return; }
    const text = msg.text.replace(/[ --]/g, '').replace(/\s+/g, ' ').trim();
    if (!text) return;
    if (Array.from(text).length > CHAT_MAX) { this.send(ws, { type: 'error', msg: 'Tin nhắn dài quá (tối đa ' + CHAT_MAX + ' ký tự)' }); return; }
    this.lastChat = this.lastChat || {};
    if (now - (this.lastChat[m.cid] || 0) < CHAT_GAP_MS) { this.send(ws, { type: 'error', msg: 'Chậm thôi 😅' }); return; }
    this.lastChat[m.cid] = now;
    this.chat = this.chat || [];
    const last = this.chat.length ? this.chat[this.chat.length - 1].id : 0;
    const line = { id: Math.max(now, last + 1), name, text, mic: msg.mic ? 1 : 0 }; // ids grow even across an eviction (they are times)
    this.chat.push(line); if (this.chat.length > CHAT_KEEP) this.chat.splice(0, this.chat.length - CHAT_KEEP);
    const out = JSON.stringify({ type: 'chat', m: line });
    for (const w of this.sockets()) { try { w.send(out); } catch (e) { /* closed */ } }
  }

  // When a game ends, send the result to the club (history, stats, achievements) once.
  async report() {
    const S = this.S;
    if (S.phase !== 'over' || !S.winner || S.recorded === S.game) return;
    S.recorded = S.game;
    await this.save();
    const keys = S.keys || {};
    const players = S.players.filter(p => !isBot(S, p.name)).map(p => ({ name: p.name, key: keys[p.name] || null, place: G.id(S) === 'phao' ? (p.alive ? 1 : p.place) : (p.place || 1), stats: (S.stats || {})[p.name] || {} }));
    try {
      const awards = await this.env.CLUB.getByName('club').record({ room: this.code, packs: { game: G.id(S), mega: S.expansion !== false, bua: !!(S.packs && S.packs.bua) }, players });
      if (S.recorded === S.game && S.phase === 'over' && awards && Object.keys(awards).length) { S.awards = awards; await this.save(); this.broadcast(); }
    } catch (e) { console.log('club record failed', e && e.message); }
  }

  async webSocketClose(ws, code) {
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch (e) { /* already closed */ }
    this.track(Date.now()); this.leftEmpty(ws);
    await this.save();
    this.broadcast(ws);
    await this.schedule(ws);
  }
  async webSocketError(ws) { this.leftEmpty(ws); await this.save(); this.broadcast(ws); await this.schedule(ws); }
}

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type' };
const json = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8' }, CORS) });
const KEY_RE = /^[a-z0-9]{12,40}$/;

// Chat dictation: the phone records a voice clip (MediaRecorder) and posts it here; Whisper on Workers AI turns it into
// Vietnamese text. iOS's own speech recognition only worked once per page. Only the text goes back; nothing is stored.
const STT_MAX = 2000000, sttHits = new Map();
// Whisper's well-known inventions on silence or noise (YouTube outros it was trained on)
const STT_JUNK = /subscribe|đăng ký kênh|ghiền mì gõ|like và share|cảm ơn các bạn đã (theo dõi|xem)|hẹn gặp lại các bạn|thanks for watching|amara\.org/i;
async function stt(request, env, url) {
  if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
  if (!CODE_RE.test(String(url.searchParams.get('room') || '').toUpperCase())) return json({ error: 'Bad room' }, 400);
  const ip = request.headers.get('cf-connecting-ip') || '?', now = Date.now();
  const hits = (sttHits.get(ip) || []).filter(t => now - t < 600000);
  if (hits.length >= 40) return json({ error: 'Slow down' }, 429);
  hits.push(now); sttHits.set(ip, hits); if (sttHits.size > 5000) sttHits.clear();
  const buf = new Uint8Array(await request.arrayBuffer());
  if (buf.length < 500 || buf.length > STT_MAX) return json({ error: 'Bad size' }, 400);
  let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  try {
    const r = await env.AI.run('@cf/openai/whisper-large-v3-turbo', { audio: btoa(bin), language: url.searchParams.get('lang') === 'en' ? 'en' : 'vi', vad_filter: true });
    let text = String((r && r.text) || '').replace(/\s+/g, ' ').trim();
    if (STT_JUNK.test(text)) text = '';
    return json({ text: text.slice(0, 300) });
  } catch (e) { return json({ error: 'stt', detail: String(e && e.message || e).slice(0, 200) }, 502); }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/stt') return stt(request, env, url);
    if (url.pathname.startsWith('/api/')) {
      if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
      const club = env.CLUB.getByName('club');
      if (url.pathname === '/api/club') return json(await club.board());
      if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
      let body = {};
      try { body = JSON.parse(await request.text()) || {}; } catch (e) { return json({ error: 'Bad JSON' }, 400); }
      if (!KEY_RE.test(String(body.key || ''))) return json({ error: 'Bad key' }, 400);
      if (url.pathname === '/api/me') return json(await club.me(body.key, body.name ? E.cleanName(body.name) : null));
      if (url.pathname === '/api/swish') return json({ ok: await club.setSwish(E.cleanName(body.name), body.number) });
      if (url.pathname === '/api/swish-get') return json(await club.getSwish(Array.isArray(body.names) ? body.names.map(n => E.cleanName(n)) : []));
      if (url.pathname === '/api/rename') return json({ ok: await club.rename(body.key, E.cleanName(body.name) || '?') });
      return json({ error: 'Not found' }, 404);
    }
    const m = url.pathname.match(/^\/room\/([A-Za-z]{4})$/);
    if (m) {
      const code = m[1].toUpperCase();
      if (!CODE_RE.test(code)) return new Response('Bad room code', { status: 400 });
      return env.ROOMS.getByName(code).fetch(request);
    }
    if (url.pathname === '/') return new Response('Pháo Nổ room server is running 🧨\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    return new Response('Not found', { status: 404 });
  }
};
