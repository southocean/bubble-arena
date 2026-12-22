// Real rooms on a running server: node test/cuopqua-room.mjs [ws://127.0.0.1:8799]. Three rooms at once play to the end; in the third a player leaves.
const BASE = process.argv[2] || 'ws://127.0.0.1:8799', wait = ms => new Promise(r => setTimeout(r, ms));
async function play(n, drop) {
  const code = Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(Math.random() * 23)]).join('');
  const mk = (role, cid) => { const ws = new WebSocket(`${BASE}/room/${code}?role=${role}&cid=${cid}`), c = { ws, v: null, err: [] };
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.type === 'state') c.v = m.view; else if (m.type === 'error') c.err.push(m.msg); };
    c.send = m => ws.send(JSON.stringify(m)); c.ready = new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('no connection')); }); return c; };
  const tv = mk('tv', 'tv'), ps = Array.from({ length: n }, (_, i) => mk('player', 'gqtest' + code + i)); await Promise.all([tv, ...ps].map(p => p.ready));
  for (let i = 0; i < n; i++) { ps[i].send({ type: 'claim', name: 'Test' + i }); await wait(60); }
  await wait(300); tv.send({ type: 'admin', kind: 'game', arg: 'cuopqua' }); await wait(200); ps[0].send({ type: 'start' }); await wait(500);
  if (!tv.v || tv.v.phase !== 'play') { tv.send({ type: 'admin', kind: 'start' }); await wait(500); }
  if (tv.v.phase !== 'play') throw new Error('did not start: ' + JSON.stringify([tv.v.phase, tv.v.gameId, tv.err, ps[0].err]));
  ps.forEach((p, i) => p.send({ type: 'hint', text: 'hint ' + i }));
  const t0 = Date.now(); let moved = '', steals = 0, gone = false;
  while (tv.v.phase === 'play') {
    if (Date.now() - t0 > (+process.env.MAXMS || 150000)) throw new Error('too slow ' + n + ' ' + JSON.stringify([tv.v.stage, tv.v.turn, tv.v.ms, tv.v.last, tv.v.players.map(p => p.name + ':' + p.ready + ':' + p.gift), ps.map(p => [p.v.me, p.v.stage, p.v.turn, p.err]), tv.v.log.slice(-6)])); await wait(120);
    const v = tv.v; if (v.stage !== 'turn') continue;
    if (v.gifts.some(g => g.own || (!g.holder && g.by))) throw new Error('the big screen leaks an owner');
    if (drop && !gone && v.gifts.filter(g => g.holder).length === 2) { gone = true; ps[n - 1].ws.close(); }
    const p = ps.find(x => x.v && x.v.me === v.turn); if (!p || (gone && p === ps[n - 1]) || p.v.stage !== 'turn') continue;
    const k = v.turn + v.gifts.map(g => g.holder || '-').join(); if (k === moved) continue; moved = k;
    const ok = p.v.gifts.filter(g => g.no === ''), loot = ok.filter(g => g.holder); if (loot.length && Math.random() < .5) steals++;
    const pick = loot.length && steals && Math.random() < .6 ? loot[0] : ok.find(g => !g.holder); p.send({ type: 'take', i: pick.i });
  }
  await wait(300); const v = tv.v, by = {}; v.gifts.forEach(g => { if (!g.holder || by[g.holder]) throw new Error('bad deal'); by[g.holder] = g.by; });
  for (const a in by) if (by[a] === a || by[by[a]] === a) throw new Error('rule broken: ' + a);
  if (Object.keys(by).length !== n) throw new Error('someone has no gift'); if (v.lobbyIn != null) throw new Error('results would disappear');
  console.log('ok', n, 'players' + (drop ? ', one left' : ''), Math.round((Date.now() - t0) / 1000) + 's', ps.flatMap(p => p.err).join('|'), Object.entries(by).map(x => x.join('<')).join(' '));
  [tv, ...ps].forEach(c => { try { c.ws.close(); } catch (e) { /* */ } });
}
Promise.allSettled([play(3), play(5), play(6, true)]).then(r => { r.filter(x => x.reason).forEach(x => console.error('FAIL', x.reason.message)); setTimeout(() => process.exit(r.some(x => x.reason) ? 1 : 0), 200); });
