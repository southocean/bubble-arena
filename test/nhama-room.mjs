// Nhà Ma through a real room server: node test/nhama-room.mjs [ws://127.0.0.1:8787] [seconds] [rooms]
// 4 phones + 1 TV a room, everything chosen from what the phone's own view offers (can.go / can.acts), so a wrong offer shows as an error.
const BASE = process.argv[2] || 'ws://127.0.0.1:8787', SEC = +process.argv[3] || 40, ROOMS = +process.argv[4] || 3, wait = ms => new Promise(r => setTimeout(r, ms));
const pick = L => L[Math.floor(Math.random() * L.length)], KEYS = ['item', 'to', 'u', 'how', 'src', 'key', 'i'];
async function room() {
  const code = Array.from({ length: 4 }, () => pick('ABCDEFGHJKMNPQRSTUVWXYZ')).join(''), errs = {}, leaks = [];
  const client = (role, cid, name) => { const ws = new WebSocket(`${BASE}/room/${code}?role=${role}&cid=${cid}`), c = { ws, name, view: null, bytes: 0, send: m => ws.send(JSON.stringify(m)) }; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.type === 'state') { c.view = m.view; c.bytes = Math.max(c.bytes, e.data.length); } else if (m.type === 'error') { errs[m.msg] = (errs[m.msg] || 0) + 1; c.busy = 0; } }; c.ready = new Promise((a, b) => { ws.onopen = a; ws.onerror = b; }); return c; };
  const tv = client('tv', 'tv'), ps = ['Huy', 'Nam', 'Mit', 'Linh'].map((n, i) => client('player', 'nr' + i, n)); await Promise.all([tv, ...ps].map(c => c.ready)); await wait(200);
  for (const p of ps) { p.send({ type: 'claim', name: p.name }); await wait(60); } await wait(200); ps[0].send({ type: 'admin', kind: 'game', arg: 'nhama' }); await wait(200); ps[0].send({ type: 'start' }); await wait(300);
  let sent = 0, stages = {}; const end = Date.now() + SEC * 1000;
  while (Date.now() < end && tv.view && (tv.view.phase === 'play')) {
    if (tv.view.goal || tv.view.secret) leaks.push('TV sees a mission');
    for (const p of ps) {
      const v = p.view; if (!v || !v.stage) continue; stages[v.stage] = 1; let m = null;
      if (v.stage === 'read') m = v.read.indexOf(p.name) < 0 ? { type: 'read' } : null;
      else if (v.stage === 'roll' && v.roll.who === p.name) m = { type: 'throw', all: Math.random() < .6 };
      else if (v.stage === 'rolled' && v.roll.who === p.name) m = { type: 'ok' };
      else if (v.stage === 'beat' && v.mo && (v.mo.who === p.name || v.turn === p.name) && v.mo.ms > 1500) m = { type: 'ok' };
      else if (v.stage === 'turn' && v.turn === p.name && v.can) { const a = v.can.acts.filter(x => x.id !== 'give'); if (a.length && Math.random() < .6) { const x = pick(a); m = { type: x.id }; KEYS.forEach(k => { if (x[k] != null) m[k] = x[k]; }); } else { const d = v.can.go.filter(x => x.dark), g = d.length && Math.random() < .8 ? pick(d) : v.can.go.length && Math.random() < .6 ? pick(v.can.go) : null; m = g ? { type: 'go', to: g.c } : { type: 'end' }; } }
      if (m) { p.send(m); sent++; }
    }
    await wait(110);
  }
  const v = tv.view; console.log(`${code} phase ${v.phase} · haunt ${v.haunt ? 'story ' + v.story : 'no'} · round ${v.round}/${v.hround} · ${sent} moves · stages ${Object.keys(stages).join(' ')} · biggest view ${Math.round(Math.max(...ps.map(p => p.bytes)) / 1024)} KB · errors ${JSON.stringify(errs)} · leaks ${leaks.length}`);
  [tv, ...ps].forEach(c => c.ws.close()); return leaks.length;
}
const r = await Promise.all(Array.from({ length: ROOMS }, () => room())); process.exit(r.some(Boolean) ? 1 : 0);
