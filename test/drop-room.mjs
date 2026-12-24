/* Every phone drops in the middle of a game (locked phones, wifi, a deploy) and comes back: the game must still be there.
   node test/drop-room.mjs [ws://127.0.0.1:8799] */
const BASE = process.argv[2] || 'ws://127.0.0.1:8799', wait = ms => new Promise(r => setTimeout(r, ms));
async function run(game) {
  const code = Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(Math.random() * 23)]).join('');
  const mk = i => { const ws = new WebSocket(`${BASE}/room/${code}?role=player&cid=droptest${code}${i}`), c = { ws, v: null };
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.type === 'state') c.v = m.view; }; c.send = m => ws.send(JSON.stringify(m)); c.ready = new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('no connection')); }); return c; };
  const N = game === 'masoi' ? 7 : 4, seats = [...Array(N).keys()]; let ps = seats.map(mk); await Promise.all(ps.map(p => p.ready));
  for (let i = 0; i < N; i++) { ps[i].send({ type: 'claim', name: 'Test' + i }); await wait(80); }
  ps[0].send({ type: 'admin', kind: 'game', arg: game }); await wait(200); ps[0].send({ type: 'start' }); await wait(600);
  if (ps[0].v.phase !== 'play') throw new Error(game + ' did not start');
  ps.forEach(p => p.ws.close()); await wait(16000);
  ps = seats.map(mk); await Promise.all(ps.map(p => p.ready)); await wait(700);
  const v = ps[0].v, ok = v.phase === 'play' && v.me === 'Test0', away = (v.away || []).length;
  await wait(2500); const away2 = (ps[0].v.away || []).length; ps.forEach(p => p.ws.close());
  if (!ok) throw new Error(game + ': the game is gone (' + v.phase + ', me ' + v.me + ')');
  if (away || away2) throw new Error(game + ': bots took over ' + away2 + ' seats of people who came back');
  return game;
}
const r = await Promise.allSettled(['phao', 'poker', 'uno', 'cangua', 'masoi', 'tala'].map(run));
r.forEach(x => console.log(x.value ? 'ok   ' + x.value : 'FAIL ' + x.reason.message)); process.exit(r.some(x => x.reason) ? 1 : 0);
