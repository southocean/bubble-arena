// Smoke test against a running room server: node test/server-smoke.mjs [ws://127.0.0.1:8787]
// 3 phones + 1 TV join a fresh room, claim names, start, play until someone draws; checks views stay private.
const BASE = process.argv[2] || 'ws://127.0.0.1:8787';
const code = Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(Math.random() * 23)]).join('');
const wait = ms => new Promise(r => setTimeout(r, ms));

function client(role, cid) {
  const ws = new WebSocket(`${BASE}/room/${code}?role=${role}&cid=${cid}`);
  const c = { ws, view: null, errors: [], pongs: 0, chats: [], chatlog: null };
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.type === 'state') c.view = m.view;
    else if (m.type === 'error') c.errors.push(m.msg);
    else if (m.type === 'pong') c.pongs++;
    else if (m.type === 'chat') c.chats.push(m.m);
    else if (m.type === 'chatlog') c.chatlog = m.list;
  };
  c.ready = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  c.send = m => ws.send(typeof m === 'string' ? m : JSON.stringify(m));
  return c;
}
const assert = (ok, msg) => { if (!ok) { console.error('FAIL:', msg); process.exit(1); } console.log('ok -', msg); };

const tv = client('tv', 'tv');
const ps = ['Huy', 'Nam', 'Mit'].map((n, i) => Object.assign(client('player', 'smoke' + i), { name: n }));
await Promise.all([tv.ready, ...ps.map(p => p.ready)]);
await wait(300);
assert(tv.view && tv.view.room === code && tv.view.phase === 'lobby', 'TV sees an empty lobby for room ' + code);

for (const p of ps) p.send({ type: 'claim', name: p.name });
await wait(400);
assert(tv.view.claims.length === 3, 'three names claimed');
assert(tv.view.online.length === 3, 'three players shown online');

ps[1].send({ type: 'claim', name: 'Huy' });
await wait(300);
assert(ps[1].errors.some(e => /taken/.test(e)), 'cannot steal a name someone online holds');

const hostWas = tv.view.host;
ps[2].send({ type: 'takehost' });
await wait(300);
assert(hostWas === 'Huy' && tv.view.host === 'Mit' && tv.view.hostTook && tv.view.hostTook.name === 'Mit' && ps[0].view.host === 'Mit', 'Làm chủ phòng: Mit took the host role from ' + hostWas + ', every screen sees it');
ps[0].send({ type: 'admin', kind: 'game', arg: 'uno' });
await wait(300);
assert(ps[0].errors.some(e => /host/.test(e)) && tv.view.gameId === 'phao', 'a guest phone cannot switch the game (host only, like Start)');

ps[0].send('{"type":"ping"}');
await wait(300);
assert(ps[0].pongs >= 1, 'keep-alive ping answered');

// Chat (docs/CHAT.md): its own messages, relayed to every screen, a short in-memory history, never in a view
ps[0].send({ type: 'chat', text: '  Xin   chào cả nhà 🧨  ' });
await wait(300);
assert([tv, ...ps].every(c => c.chats.length === 1 && c.chats[0].name === 'Huy' && c.chats[0].text === 'Xin chào cả nhà 🧨'), 'chat relayed to every screen, trimmed, with the sender’s name');
assert(!JSON.stringify(tv.view).includes('Xin chào') && !JSON.stringify(ps[1].view).includes('Xin chào'), 'chat stays out of the game views');
ps[1].send({ type: 'chat', text: 'đọc bằng giọng nói', mic: 1 });
ps[1].send({ type: 'chat', text: 'spam ngay sau' });
await wait(300);
assert(tv.chats.length === 2 && tv.chats[1].mic === 1 && ps[1].errors.some(e => /Chậm/.test(e)), 'a dictated line keeps its 🎤 mark; a second line within 0.5 s is refused');
const errs = ps[2].errors.length;
ps[2].send({ type: 'chat', text: 'x'.repeat(301) });
ps[2].send(JSON.stringify({ type: 'chat', text: 'y'.repeat(5000) }));
await wait(300);
assert(tv.chats.length === 2 && ps[2].errors.length === errs + 2, 'oversized chat (301 chars, a 5 KB frame) refused, nothing relayed');
tv.send({ type: 'chat', text: 'tv talking' });
const ghost = client('player', 'smoke9');
await ghost.ready; await wait(300);
ghost.send({ type: 'chat', text: 'no name yet' });
await wait(300);
assert(tv.chats.length === 2 && tv.errors.some(e => /tên/.test(e)) && ghost.errors.some(e => /tên/.test(e)), 'the TV and a phone without a name can read but not talk');
assert(Array.isArray(ghost.chatlog) && ghost.chatlog.length === 2 && ghost.chatlog[0].text === 'Xin chào cả nhà 🧨', 'a late join gets the recent chat (history on join)');
ghost.ws.close();

tv.send({ type: 'admin', kind: 'start' });
await wait(400);
assert(tv.view.phase === 'play', 'TV started the game');
assert(tv.view.hand.length === 0 && ps.every(p => p.view.hand.length >= 7), 'TV sees no hand; each phone sees its own');
const ids = new Set(ps.flatMap(p => p.view.hand.map(c => c.id)));
assert(ids.size === ps.reduce((a, p) => a + p.view.hand.length, 0), 'hands are private and distinct');

const seqBefore = JSON.stringify([tv.view.turn, tv.view.deckCount, tv.view.events && tv.view.events.length]);
const talker = ps.find(p => p.name === tv.view.turn);
await wait(500); talker.send({ type: 'chat', text: 'tới lượt tui' });
await wait(300);
assert(tv.chats.length === 3 && JSON.stringify([tv.view.turn, tv.view.deckCount, tv.view.events && tv.view.events.length]) === seqBefore && !talker.errors.some(e => /Pick|bot/.test(e)), 'chat during play is never a game move');

const turn = ps.find(p => p.name === tv.view.turn);
const before = tv.view.deckCount;
turn.send({ type: 'draw' });
await wait(400);
assert(tv.view.deckCount === before - 1, turn.name + ' drew a card (deck ' + before + ' → ' + tv.view.deckCount + ')');

// A one-card action opens the 4-second Không! window; the server's alarm must resolve it on its own.
const actor = ps.find(p => p.name === tv.view.turn);
const act = actor.view.hand.find(c => ['skip', 'shuffle', 'future'].includes(c.t));
if (act && !tv.view.prompt) {
  actor.send({ type: 'play', ids: [act.id] });
  await wait(400);
  assert(!!tv.view.pending, actor.name + ' played ' + act.t + ' — Không! window open');
  await wait(4600);
  assert(!tv.view.pending, 'the server resolved the window by itself after 4 s');
} else console.log('skip - no single action card in hand this run');

// Reconnect: a phone drops and comes back with the same id and keeps its seat and hand.
const handBefore = ps[2].view.hand.length;
ps[2].ws.close();
await wait(500);
assert(tv.view.online.indexOf(ps[2].name) < 0, ps[2].name + ' shows offline after dropping');
const back = client('player', 'smoke2');
await back.ready; await wait(400);
assert(back.view.me === ps[2].name && back.view.hand.length === handBefore, ps[2].name + ' reconnects with the same seat and hand');

tv.send({ type: 'admin', kind: 'abort' });
await wait(300);
assert(tv.view.phase === 'lobby', 'End game returns to the lobby');
console.log('\nALL OK');
process.exit(0);
