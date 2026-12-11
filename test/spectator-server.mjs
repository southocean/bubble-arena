// Spectators against a running room server: node test/spectator-server.mjs [ws://127.0.0.1:8787]
// 2 phones start Pháo Nổ; a 3rd joins mid-game as a spectator, reacts, asks to sit next game; a player watches instead;
// the host boots the spectator, whose phone gets {type:'kicked'}. Rules as built: docs/ROOMS.md.
const BASE = process.argv[2] || 'ws://127.0.0.1:8787';
const code = Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(Math.random() * 23)]).join('');
const wait = ms => new Promise(r => setTimeout(r, ms * (+process.env.WAIT_X || 1))); // WAIT_X=4 against the live Worker
function client(role, cid) {
  const ws = new WebSocket(`${BASE}/room/${code}?role=${role}&cid=${cid}`);
  const c = { ws, view: null, errors: [], reacts: [], kicked: false };
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.type === 'state') c.view = m.view;
    else if (m.type === 'error') c.errors.push(m.msg);
    else if (m.type === 'react') c.reacts.push(m.name + ':' + m.e);
    else if (m.type === 'kicked') c.kicked = true;
  };
  c.ready = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  c.send = m => ws.send(JSON.stringify(m));
  return c;
}
const assert = (ok, msg) => { if (!ok) { console.error('FAIL:', msg); process.exit(1); } console.log('ok -', msg); };

const [a, b] = ['Huy', 'Nam'].map((n, i) => Object.assign(client('player', 'spec' + i), { name: n }));
await Promise.all([a.ready, b.ready]); await wait(300);
a.send({ type: 'claim', name: 'Huy' }); await wait(200); b.send({ type: 'claim', name: 'Nam' }); await wait(300);
a.send({ type: 'start' }); await wait(500);
assert(a.view.phase === 'play', 'two players started Pháo Nổ');

const c = Object.assign(client('player', 'spec2'), { name: 'Linh' }); await c.ready; await wait(200);
c.send({ type: 'claim', name: 'Linh' }); await wait(400);
assert(c.view.watching === true && c.view.watchers.includes('Linh'), 'joining mid-game makes Linh a spectator');
assert(!c.errors.length, 'no error for the mid-game join: ' + c.errors.join('; '));
assert(!(c.view.hand && c.view.hand.length), 'the spectator sees no hand');
assert(a.view.online.includes('Linh'), 'the spectator shows as online');

c.send({ type: 'react', e: 'laugh' }); await wait(300);
assert(a.reacts.includes('Linh:laugh'), 'a spectator can react');

c.send({ type: 'sit' }); await wait(300);
assert(a.view.sitNext.includes('Linh'), 'Linh queued to sit at the next game');

b.send({ type: 'watch' }); await wait(400);
assert(b.view.watching === true && b.view.watchers.includes('Nam'), 'Nam left the seat to watch mid-game');

a.send({ type: 'admin', kind: 'boot', arg: 'Linh' }); await wait(400);
assert(c.kicked, 'the booted phone got {type:"kicked"}');
assert(!a.view.watchers.includes('Linh'), 'Linh is gone from the room');
for (const x of [a, b, c]) x.ws.close();
console.log('ALL SPECTATOR SERVER CHECKS PASSED (room ' + code + ')');
process.exit(0);
