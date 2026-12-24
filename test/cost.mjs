/* What a visit and a game cost on Cloudflare: node test/cost.mjs [baseUrl]
   Server first: npx wrangler dev -c test/cost-wrangler.jsonc --port 8799 --persist-to <a new empty folder> */
const HTTP = process.argv[2] || 'http://127.0.0.1:8799', WS = HTTP.replace(/^http/, 'ws'), wait = ms => new Promise(r => setTimeout(r, ms));
const meter = async () => (await fetch(HTTP + '/meter?reset')).json(), show = (t, m) => console.log(t.padEnd(34), Object.entries(m).filter(x => x[1]).map(x => x.join(' ')).sort().join(' · ') || 'nothing');
const post = (p, b) => fetch(HTTP + p, { method: 'POST', body: JSON.stringify(b) }).then(r => r.json());
await fetch(HTTP + '/seed'); await meter();
await fetch(HTTP + '/api/club').then(r => r.json()); show('leaderboard, worked out', await meter());
for (let i = 0; i < 20; i++) await fetch(HTTP + '/api/club').then(r => r.json()); show('leaderboard, 20 more visits', await meter());
await post('/api/me', { key: 'seedseedseed3', name: 'Seed3' }); show('one profile page', await meter());
const code = Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(Math.random() * 23)]).join('');
const mk = (role, cid) => { const ws = new WebSocket(`${WS}/room/${code}?role=${role}&cid=${cid}`), c = { ws, v: null };
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.type === 'state') c.v = m.view; }; c.send = m => ws.send(JSON.stringify(m)); c.ready = new Promise(r => { ws.onopen = r; }); return c; };
const tv = mk('tv', 'tv'), ps = [0, 1, 2, 3].map(i => mk('player', 'costphone' + i)); await Promise.all([tv, ...ps].map(c => c.ready));
for (let i = 0; i < 4; i++) { ps[i].send({ type: 'claim', name: 'Seed' + i, key: 'seedseedseed' + i }); await wait(80); }
await wait(300); show('4 phones + TV join', await meter());
for (let i = 0; i < 20; i++) ps[i % 4].send({ type: 'react', e: 'laugh' }); await wait(300); show('20 reactions', await meter());
tv.send({ type: 'admin', kind: 'game', arg: process.env.GAME || 'phao' }); await wait(200); ps[0].send({ type: 'start' }); await wait(400);
const t0 = Date.now(); let n = 0;
while (ps[0].v.phase === 'play' && Date.now() - t0 < 70000) { // a person's pace, sped up: someone draws every quarter second
  await wait(250); const v = tv.v, who = v.prompt && v.prompt.player || v.turn, p = ps.find(x => x.v.me === who) || ps[n % 4]; p.send({ type: 'draw' }); n++; }
await wait(1500); show('one game (' + n + ' taps, ' + tv.v.phase + ')', await meter());
[tv, ...ps].forEach(c => c.ws.close()); await wait(600); show('everyone leaves', await meter());
process.exit(0);
