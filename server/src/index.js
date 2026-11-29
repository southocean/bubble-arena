/* Pháo Party room server — one Durable Object per room code.
   The game engine (../../engine.js) runs here, so the room lives on Cloudflare instead of on the TV.
   Phones and TVs connect with a WebSocket to /room/<CODE>?role=player|tv&cid=<clientId>. */
import { DurableObject } from 'cloudflare:workers';
import E from '../../engine.js';
import { Club } from './club.js';
export { Club };

const CODE_RE = /^[A-Z]{4}$/;
const IDLE_WIPE_MS = 24 * 3600 * 1000; // forget a room a day after the last person leaves

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.S = null;
    this.code = null;
    // Answer keep-alive pings without waking the room (keeps it hibernating = free).
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}'));
    ctx.blockConcurrencyWhile(async () => {
      this.S = (await ctx.storage.get('state')) || E.newRoom();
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
    pair[1].serializeAttachment({ role, cid });
    await this.ctx.storage.deleteAlarm(); // someone's here: cancel any pending clean-up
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
    for (const ws of this.sockets(skip)) { const m = this.meta(ws); const n = m.cid && E.nameOf(this.S, m.cid); if (n) set.add(n); }
    return Array.from(set);
  }
  send(ws, msg) { try { ws.send(JSON.stringify(msg)); } catch (e) { /* closed */ } }

  broadcast(skip) {
    const t = Date.now(), on = this.online(skip);
    for (const ws of this.sockets(skip)) {
      const m = this.meta(ws);
      const name = m.role === 'player' && m.cid ? E.nameOf(this.S, m.cid) : null;
      const v = E.view(this.S, name, t); v.online = on; v.room = this.code; v.serverTime = t;
      this.send(ws, { type: 'state', view: v });
    }
  }

  async save() { await this.ctx.storage.put('state', this.S); }

  // One alarm per object: the next game deadline (Đéo! window / stalled prompt),
  // or — when the room is empty — the clean-up time.
  async schedule(skip) {
    const S = this.S;
    const due = [S.pending && S.pending.deadline, S.prompt && S.prompt.deadline].filter(Boolean);
    if (due.length) await this.ctx.storage.setAlarm(Math.min(...due) + 20);
    else if (!this.sockets(skip).length) await this.ctx.storage.setAlarm(Date.now() + IDLE_WIPE_MS);
  }

  async alarm() {
    const S = this.S;
    if (!S.pending && !S.prompt && !this.sockets().length) { await this.ctx.storage.deleteAll(); this.S = E.newRoom(); return; }
    if (E.tick(S, Date.now())) { await this.save(); this.broadcast(); }
    await this.schedule();
    await this.report();
  }

  async webSocketMessage(ws, raw) {
    let msg;
    try { msg = JSON.parse(raw); } catch (e) { return; }
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'ping') { this.send(ws, { type: 'pong' }); return; }
    const m = this.meta(ws), S = this.S, now = Date.now();
    let err = null;

    if (msg.type === 'admin') {
      // TV controls (any connected screen in the room may use them — it's a friends' game)
      const arg = msg.arg;
      switch (msg.kind) {
        case 'start': err = E.start(S); break;
        case 'again': err = E.again(S); break;
        case 'free': if (S.phase === 'lobby') delete S.claims[arg]; break;
        case 'kick': err = E.kick(S, arg); break;
        case 'abort': if (S.phase === 'play') { S.phase = 'over'; E.again(S); } break;
        case 'exp': err = E.setExpansion(S, !(S.expansion !== false)); break;
        case 'pack': err = E.setPack(S, arg && arg.pack, !!(arg && arg.on)); break;
        case 'seat': err = E.seat(S, arg && arg.name, arg && arg.d); break;
        case 'seats-shuffle': err = E.shuffleSeats(S); break;
        default: return;
      }
    } else if (m.role === 'player' && m.cid) {
      const name = E.nameOf(S, m.cid);
      switch (msg.type) {
        case 'claim': {
          const want = E.cleanName(msg.name).toLowerCase();
          const nm = Object.keys(S.claims).find(x => x.toLowerCase() === want) || msg.name;
          const owner = S.claims[nm];
          if (owner && owner !== m.cid && this.online().indexOf(nm) >= 0) err = nm + ' is already taken';
          else err = E.claim(S, m.cid, msg.name, !!owner);
          // remember which device profile sits in this seat, so the result lands in their history
          const got = E.nameOf(S, m.cid);
          if (!err && got && typeof msg.key === 'string' && /^[a-z0-9]{12,40}$/.test(msg.key)) (S.keys = S.keys || {})[got] = msg.key;
          break;
        }
        case 'release': err = E.release(S, m.cid); break;
        case 'start': err = name ? E.start(S) : 'Pick your name first'; break;
        case 'again': err = E.again(S); break;
        default: err = name ? E.act(S, name, msg, now) : 'Pick your name first';
      }
    } else return;

    if (err) this.send(ws, { type: 'error', msg: err });
    await this.save();
    await this.schedule();
    this.broadcast();
    await this.report();
  }

  // When a game ends, send the result to the club (history, stats, achievements) once.
  async report() {
    const S = this.S;
    if (S.phase !== 'over' || !S.winner || S.recorded === S.game) return;
    S.recorded = S.game;
    await this.save();
    const keys = S.keys || {};
    const players = S.players.map(p => ({ name: p.name, key: keys[p.name] || null, place: p.alive ? 1 : p.place, stats: (S.stats || {})[p.name] || {} }));
    try {
      const awards = await this.env.CLUB.getByName('club').record({ room: this.code, packs: { mega: S.expansion !== false, bua: !!(S.packs && S.packs.bua) }, players });
      if (S.recorded === S.game && S.phase === 'over' && awards && Object.keys(awards).length) { S.awards = awards; await this.save(); this.broadcast(); }
    } catch (e) { console.log('club record failed', e && e.message); }
  }

  async webSocketClose(ws, code) {
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch (e) { /* already closed */ }
    this.broadcast(ws);
    await this.schedule(ws);
  }
  async webSocketError(ws) { this.broadcast(ws); await this.schedule(ws); }
}

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type' };
const json = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8' }, CORS) });
const KEY_RE = /^[a-z0-9]{12,40}$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
      const club = env.CLUB.getByName('club');
      if (url.pathname === '/api/club') return json(await club.board());
      if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
      let body = {};
      try { body = JSON.parse(await request.text()) || {}; } catch (e) { return json({ error: 'Bad JSON' }, 400); }
      if (!KEY_RE.test(String(body.key || ''))) return json({ error: 'Bad key' }, 400);
      if (url.pathname === '/api/me') return json(await club.me(body.key));
      if (url.pathname === '/api/rename') return json({ ok: await club.rename(body.key, E.cleanName(body.name) || '?') });
      return json({ error: 'Not found' }, 404);
    }
    const m = url.pathname.match(/^\/room\/([A-Za-z]{4})$/);
    if (m) {
      const code = m[1].toUpperCase();
      if (!CODE_RE.test(code)) return new Response('Bad room code', { status: 400 });
      return env.ROOMS.getByName(code).fetch(request);
    }
    if (url.pathname === '/') return new Response('Pháo Party room server is running 🧨\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    return new Response('Not found', { status: 404 });
  }
};
