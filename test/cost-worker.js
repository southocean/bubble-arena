/* The room server with a meter on its storage (test/cost.mjs): counts what Cloudflare bills. Local only, never deployed.
   Rows for put/get/setAlarm follow the pricing page (1 row each); SQL rows come from the cursor itself. */
import worker, { Room, Club } from '../server/src/index.js';
const N = {}; const add = (k, n) => { N[k] = (N[k] || 0) + n; };
function meter(ctx, who) {
  const st = ctx.storage;
  const sql = new Proxy(st.sql, { get(t, k) { if (k !== 'exec') { const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; }
    return (...a) => { const c = t.exec(...a), rows = c.toArray(); add(who + ' rows read', c.rowsRead); add(who + ' rows written', c.rowsWritten); return { toArray: () => rows, one: () => rows[0], [Symbol.iterator]: () => rows[Symbol.iterator]() }; }; } });
  const cost = { put: ['written', 'put'], setAlarm: ['written', 'setAlarm'], deleteAlarm: ['written', 'deleteAlarm'], get: ['read', 'get'], getAlarm: ['read', 'getAlarm'] };
  const storage = new Proxy(st, { get(t, k) { if (k === 'sql') return sql; const v = t[k]; if (typeof v !== 'function') return v;
    return (...a) => { if (cost[k]) { add(who + ' rows ' + cost[k][0], 1); add(who + ' ' + cost[k][1], 1); } return v.apply(t, a); }; } });
  Object.defineProperty(ctx, 'storage', { value: storage }); return ctx; // the base class wants the real ctx
}
class MRoom extends Room { constructor(c, e) { super(meter(c, 'room'), e); }
  async alarm() { add('room alarms', 1); return super.alarm(); }
  async webSocketMessage(w, m) { add('room messages', 1); return super.webSocketMessage(w, m); } }
class MClub extends Club { constructor(c, e) { super(meter(c, 'club'), e); }
  async seed(people, games) { // a club about as big as the real one
    const q = (...a) => this.ctx.storage.sql.exec(...a);
    for (let i = 0; i < people; i++) q('INSERT INTO profiles (key, id, name, created, updated) VALUES (?, ?, ?, 0, 0)', 'seedseedseed' + i, 's' + i, 'Seed' + i);
    for (let g = 0; g < games; g++) { const id = q("INSERT INTO games (room, at, n, winner, packs) VALUES ('X', ?, 4, 'Seed0', '{\"game\":\"phao\"}') RETURNING id", g * 9e6).one().id;
      for (let k = 0; k < 4; k++) { const p = (g * 3 + k * 7) % people; q("INSERT INTO results (game, pid, name, place, n, stats) VALUES (?, ?, ?, ?, 4, '{}')", id, 's' + p, 'Seed' + p, k + 1); } } } }
export { MRoom as Room, MClub as Club };
export default { async fetch(req, env) { const u = new URL(req.url);
  if (u.pathname === '/meter') { const o = Object.assign({}, N); if (u.searchParams.has('reset')) Object.keys(N).forEach(k => delete N[k]); return Response.json(o); }
  if (u.pathname === '/seed') { await env.CLUB.getByName('club').seed(33, 55); return new Response('ok'); }
  return worker.fetch(req, env); } };
