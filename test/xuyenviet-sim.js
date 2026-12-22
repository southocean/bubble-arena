// node test/xuyenviet-sim.js — Xuyên Việt engine: the map, the deck, the turn (2 cards / a route / tickets), double routes,
// paying with Đầu Máy, the last round, the scoring (routes, tickets, longest), the clock, and 200 bot games that all end.
const E = require('../games/phao/engine.js');
const X = require('../games/xuyenviet/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'xuyenviet'; s.xvOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(X.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(X.act(s, n, m, Date.now()));
const cur = s => s.xv.order[s.xv.turn];
// a beat (the ✓ after the last ticket choice, the final move on the board) ends on the engine's own clock
const beat = s => { assert(s.xv.deadline, 'a beat has a deadline'); assert.strictEqual(X.view(s, null).ms, null, 'a beat is not a clock'); assert(X.tick(s, s.xv.deadline)); };
function play(n, o) { const s = room(n, o); s.xv.order.forEach(p => act(s, p, { type: 'keep', ids: s.xv.offer[p].slice(0, 2) })); beat(s); return s; }
const give = (s, n, c, k) => { s.xv.hands[n][c] += k; };
const route = (a, b, k) => X.ROUTES.find(r => ((r.a === a && r.b === b) || (r.a === b && r.b === a)) && (k == null || r.k === k));

// the map
{ const ids = Object.keys(X.CITIES); assert.strictEqual(ids.length, 34);
  ids.forEach(a => ids.forEach(b => { if (a < b) { const A = X.CITIES[a], B = X.CITIES[b]; assert(Math.hypot(A.x - B.x, A.y - B.y) >= 15, a + '–' + b + ' too close'); } }));
  ids.forEach(c => { const p = X.CITIES[c]; assert(p.x > 4 && p.x < X.W - 4 && p.y > 4 && p.y < X.H - 4, c); });
  ids.forEach(c => assert(X.ROUTES.some(r => r.a === c || r.b === c), c + ' has no route'));
  ids.forEach(c => assert(X.dist('hanoi', c) < Infinity, c + ' unreachable'));
  const doubles = X.ROUTES.filter(r => r.twin).length / 2, sum = X.ROUTES.reduce((a, r) => a + r.len, 0);
  assert(X.ROUTES.length >= 65 && X.ROUTES.length <= 80); assert(doubles >= 8);
  assert(X.ROUTES.every(r => r.len >= 1 && r.len <= 6)); assert(X.ROUTES.some(r => r.len === 6) && X.ROUTES.some(r => r.len === 5));
  const per = {}; X.ROUTES.forEach(r => { per[r.color] = (per[r.color] || 0) + r.len; });
  assert.strictEqual(X.TICKETS.length, 36); assert(X.TICKETS.every(t => t.len < Infinity && t.pts >= 4));
  const tk = (a, b) => X.TICKETS.find(t => t.a === a && t.b === b).pts;
  assert.strictEqual(tk('hanoi', 'hcm'), 20); assert.strictEqual(tk('laocai', 'camau'), 22); assert.strictEqual(tk('dalat', 'hue'), 9);
  ok('map: 34 cities 15+ units apart, all connected · ' + X.ROUTES.length + ' route sides (' + doubles + ' doubles) · ' + sum + ' toa on the board · per colour ' + JSON.stringify(per));
  ok('tickets: ' + X.TICKETS.map(t => X.CITIES[t.a].name + '–' + X.CITIES[t.b].name + ' ' + t.pts + '(' + t.len + ')').join(', ')); }

// the deal
{ const s = room(4); const x = s.xv;
  assert.strictEqual(x.stage, 'tickets'); x.order.forEach(n => { assert.strictEqual(Object.values(x.hands[n]).reduce((a, b) => a + b, 0), 4); assert.strictEqual(x.offer[n].length, 3); assert.strictEqual(x.cars[n], 40); });
  assert.strictEqual(x.row.filter(Boolean).length, 5); assert(x.row.filter(c => c === 'loco').length < 3);
  const all = x.deck.length + 5 + 16; assert.strictEqual(all, 110);
  assert(X.act(s, x.order[0], { type: 'keep', ids: [x.offer[x.order[0]][0]] }));   // keep at least 2
  assert(X.act(s, cur(s), { type: 'draw', from: 'deck' }));                         // nobody plays before everyone chose
  x.order.forEach((n, i) => act(s, n, { type: 'keep', ids: x.offer[n].slice(0, 2 + (i % 2)) }));
  assert.strictEqual(x.stage, 'tickets', 'the last ✓ shows first'); assert(X.view(s, null).players.every(p => !p.choosing)); assert.strictEqual(X.tick(s, x.deadline - 1), false);
  assert(s.events.some(e => e.type === 'allkept')); beat(s);
  assert.strictEqual(x.stage, 'play'); assert(s.events.some(e => e.type === 'go')); assert.strictEqual(x.tdeck.length, 36 - 4 * 3 + 2);
  assert.deepStrictEqual(X.view(s, x.order[1]).offer, null); assert(X.view(s, null).hand === null); }
{ const s = room(3, { cars: 30 }); assert.strictEqual(s.xv.cars.A, 30); }
ok('deal: 4 thẻ + 3 vé each (keep ≥ 2, all at once), 5 face up, 110 cards; cars option');

// the room server keeps these message types for itself (claim = take a seat): the game's own moves must not use them
['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping'].forEach(t => { const s = play(3); assert(X.act(s, cur(s), { type: t }), 'reserved type ' + t); });

// drawing cards
{ const s = play(3), x = s.xv, n = cur(s);
  x.row = ['do', 'lam', 'vang', 'luc', 'tim'];
  act(s, n, { type: 'draw', from: 0 }); assert.strictEqual(cur(s), n); assert.strictEqual(x.drew, 1); assert(x.row[0]);
  assert(X.act(s, n, { type: 'build', r: X.ROUTES[0].id }));                       // no claiming after the first card
  x.row[2] = 'loco'; assert(X.act(s, n, { type: 'draw', from: 2 }));               // second card: no face-up Đầu Máy
  act(s, n, { type: 'draw', from: 'deck' }); assert.notStrictEqual(cur(s), n); }
{ const s = play(3), x = s.xv, n = cur(s);
  x.row = ['loco', 'lam', 'vang', 'luc', 'tim']; const before = x.hands[n].loco;
  act(s, n, { type: 'draw', from: 0 }); assert.notStrictEqual(cur(s), n); assert.strictEqual(x.hands[n].loco, before + 1); }   // a face-up Đầu Máy = both draws
{ const s = play(3), x = s.xv;
  x.deck = ['do', 'lam', 'vang', 'luc', 'cam', 'loco', 'loco']; x.row = ['loco', 'tim', 'den', 'cam', 'trang'];
  act(s, cur(s), { type: 'draw', from: 1 });                                         // refill: loco → 2 locos; not yet a reshuffle
  assert.strictEqual(x.row.filter(c => c === 'loco').length, 2);
  act(s, cur(s), { type: 'draw', from: 2 });                                         // refill: loco → 3 → the row is thrown away and dealt again
  assert(x.row.filter(c => c === 'loco').length < 3); assert(s.events.some(e => e.type === 'reshuffle')); }
{ const s = play(2), x = s.xv; x.discard = x.deck.splice(0); x.deck = [];
  const n = cur(s); act(s, n, { type: 'draw', from: 'deck' }); assert(x.discard.length === 0 && x.deck.length > 0); }
ok('drawing: two cards, a face-up Đầu Máy counts as both, never as the second; 3 face-up Đầu Máy → new row; empty deck reshuffles the discards');

// claiming
{ const s = play(4), x = s.xv, n = cur(s), r = route('hanoi', 'sonla');   // 3 lam
  x.hands[n] = { do: 0, cam: 0, vang: 0, luc: 0, lam: 2, tim: 0, trang: 0, den: 0, loco: 0 };
  assert(X.act(s, n, { type: 'build', r: r.id }));
  x.hands[n].loco = 1; act(s, n, { type: 'build', r: r.id });
  assert.strictEqual(x.owner[r.id], n); assert.strictEqual(x.cars[n], 37); assert.strictEqual(x.score[n], 4); assert.strictEqual(x.hands[n].lam + x.hands[n].loco, 0);
  const m = cur(s); give(s, m, 'lam', 3); assert(X.act(s, m, { type: 'build', r: r.id })); }
{ const s = play(4), x = s.xv, n = cur(s), r = route('laocai', 'sonla');   // 2 grey
  x.hands[n] = { do: 1, cam: 0, vang: 1, luc: 0, lam: 0, tim: 3, trang: 0, den: 0, loco: 1 };
  assert(X.act(s, n, { type: 'build', r: r.id, pay: { color: 'do', n: 1, loco: 0 } }));        // wrong count
  assert(X.act(s, n, { type: 'build', r: r.id, pay: { color: 'do', n: 2, loco: 0 } }));        // not enough
  assert.deepStrictEqual(X.bestPay(x.hands[n], r), { color: 'tim', n: 2, loco: 0 });
  assert(X.payOptions(x.hands[n], r).some(p => p.color === 'vang' && p.n === 1 && p.loco === 1));
  act(s, n, { type: 'build', r: r.id, pay: { color: 'vang', n: 1, loco: 1 } }); assert.strictEqual(x.hands[n].vang + x.hands[n].loco, 0); }
{ const s = play(4), x = s.xv, n = cur(s), r = route('kontum', 'vientiane');   // 6
  x.cars[n] = 5; give(s, n, 'den', 6); assert(X.act(s, n, { type: 'build', r: r.id })); }
ok('claim: pay the colour (Đầu Máy fill in), grey takes any one colour, exact count, enough toa; points 1/2/4/7/10/15; taken routes are closed');

// double routes
{ const s = play(3), x = s.xv, a = route('hanoi', 'ninhbinh', -1), b = route('hanoi', 'ninhbinh', 1), n = cur(s);
  give(s, n, 'do', 2); act(s, n, { type: 'build', r: a.id }); const m = cur(s); give(s, m, 'den', 2);
  assert(/2–3 người/.test(X.act(s, m, { type: 'build', r: b.id }))); }
{ const s = play(4), x = s.xv, a = route('hanoi', 'ninhbinh', -1), b = route('hanoi', 'ninhbinh', 1), n = cur(s);
  give(s, n, 'do', 2); act(s, n, { type: 'build', r: a.id }); const m = cur(s); give(s, m, 'den', 2); act(s, m, { type: 'build', r: b.id }); assert.strictEqual(x.owner[b.id], m);
  x.owner = {}; x.turn = x.order.indexOf(n); x.owner[a.id] = n; give(s, n, 'den', 2); assert(/song song/.test(X.act(s, n, { type: 'build', r: b.id }))); }
ok('double routes: one side with 2–3 players, both with 4–5, never both for one player');

// tickets mid-game
{ const s = play(3), x = s.xv, n = cur(s), left = x.tdeck.length;
  act(s, n, { type: 'tickets' }); assert.strictEqual(x.offer[n].length, 3); assert.strictEqual(cur(s), n);
  assert(X.act(s, n, { type: 'draw', from: 'deck' })); assert(X.act(s, n, { type: 'keep', ids: [] }));
  const keepId = x.offer[n][2]; act(s, n, { type: 'keep', ids: [keepId] });
  assert.notStrictEqual(cur(s), n); assert(x.tickets[n].indexOf(keepId) >= 0); assert.strictEqual(x.tdeck.length, left - 1); }
ok('tickets: draw 3, keep at least 1, the rest go under the pile; the turn ends after keeping');

// the last round + scoring
{ const s = play(3), x = s.xv, [p, q, r] = [x.order[x.turn], x.order[(x.turn + 1) % 3], x.order[(x.turn + 2) % 3]];
  x.cars[p] = 3; const rt = route('hanoi', 'haiphong'); give(s, p, 'luc', 2); act(s, p, { type: 'build', r: rt.id });
  assert(x.last && x.last.by === p && x.last.left === 3);
  act(s, q, { type: 'draw', from: 'deck' }); act(s, q, { type: 'draw', from: 'deck' });
  act(s, r, { type: 'draw', from: 'deck' }); act(s, r, { type: 'draw', from: 'deck' });
  assert.strictEqual(s.phase, 'play'); assert.strictEqual(cur(s), p);
  act(s, p, { type: 'draw', from: 'deck' }); act(s, p, { type: 'draw', from: 'deck' });
  assert.strictEqual(s.phase, 'play'); assert.strictEqual(x.stage, 'fin'); assert(X.act(s, p, { type: 'draw', from: 'deck' }), 'no moves in the final beat');
  assert.deepStrictEqual(X.needed(s), []); assert.strictEqual(X.botMove(s, q), null);
  beat(s); assert.strictEqual(s.phase, 'over'); assert(x.final.rows.length === 3); }
// the last move is a claim: the board keeps it for 1600 + len·160 ms before the end
{ const s = play(3), x = s.xv, [p, q, r] = [x.order[x.turn], x.order[(x.turn + 1) % 3], x.order[(x.turn + 2) % 3]];
  x.last = { by: q, left: 1 }; const rt = route('hanoi', 'haiphong'); give(s, p, 'luc', 2); const t0 = Date.now(); assert.ifError(X.act(s, p, { type: 'build', r: rt.id }, t0));
  assert.strictEqual(x.stage, 'fin'); const ms = x.deadline - t0, h = x.hist[x.hist.length - 1];
  assert.strictEqual(ms, X.finMs(h)); assert(ms >= 1600 + 2 * 160, 'claim beat ' + ms); assert(s.events.some(e => e.type === 'fin' && e.ms === ms));
  assert.strictEqual(X.tick(s, x.deadline - 1), false); assert.strictEqual(s.phase, 'play'); X.tick(s, x.deadline); assert.strictEqual(s.phase, 'over'); assert(X.view(s, p).endAgo >= 0); }
{ const s = play(2), x = s.xv, [p, q] = x.order;
  // p: Hà Nội–Ninh Bình–Thanh Hóa–Vinh (2+2+2) and a ticket Hà Nội–Vinh (made up); q: one 4 and an unfinished ticket
  x.tickets[p] = ['t4']; x.tickets[q] = ['t2']; x.done[p] = {}; x.done[q] = {};
  [route('hanoi', 'ninhbinh', -1), route('ninhbinh', 'thanhhoa', -1), route('thanhhoa', 'vinh', -1), route('vinh', 'donghoi', -1), route('donghoi', 'hue', -1)].forEach(r => { x.owner[r.id] = p; x.score[p] += X.PTS[r.len]; });
  [route('laocai', 'hanoi')].forEach(r => { x.owner[r.id] = q; x.score[q] += X.PTS[r.len]; });
  assert.strictEqual(X._longest(s, p), 11); assert.strictEqual(X._longest(s, q), 4);
  X.act(s, p, { type: 'endgame' });
  const f = x.final, rp = f.rows.find(r => r.name === p), rq = f.rows.find(r => r.name === q);
  assert.strictEqual(rp.route, 2 + 2 + 2 + 4 + 2); assert(rp.tickets[0].ok); assert.strictEqual(rp.bonus, 10); assert.strictEqual(rp.total, 12 + X.TK.t4.pts + 10);
  assert(!rq.tickets[0].ok); assert.strictEqual(rq.total, 7 - 22); assert.strictEqual(rp.place, 1); assert.strictEqual(s.winner, p); }
{ const s = play(2), x = s.xv, [p, q] = x.order;
  x.owner[route('hanoi', 'haiphong').id] = p; x.owner[route('langson', 'halong').id] = q; X.act(s, p, { type: 'endgame' });
  assert(x.final.rows.every(r => r.bonus === 10)); }
ok('the last round: ≤ 2 toa → everyone (them too) gets one more turn; scoring: routes, tickets ±, Đường Dài Nhất +10 (ties share)');

// blocking is noticed
{ const s = play(3), x = s.xv, n = cur(s), o = x.order[(x.turn + 1) % 3];
  x.tickets[o] = ['t29']; x.done[o] = {};   // Huế – Cần Thơ
  // close every way but one: take Huế's other exits
  const r = route('hue', 'kontum'); give(s, n, 'do', 3); act(s, n, { type: 'build', r: r.id, pay: { color: 'do', n: 3, loco: 0 } });
  const e = s.events.filter(q => q.type === 'claim').pop(); assert(e.blocked.some(b => b.who === o), 'block seen');
  assert.strictEqual(X.view(s, o).events.filter(q => q.type === 'claim').pop().blocked.length, 1);
  assert.strictEqual(X.view(s, x.order[(x.turn + 1) % 3] === o ? n : n).events.filter(q => q.type === 'claim').pop().blocked.length, 0); }
ok('a claim that makes someone’s ticket dearer is recorded as a block (only the victim sees it during play)');

// the view: the deck count is the deck only (the discard apart)
{ const s = play(3), x = s.xv; x.discard = ['do', 'do']; const v = X.view(s, cur(s)); assert.strictEqual(v.deckN, x.deck.length); assert.strictEqual(v.discN, 2); }
ok('the view counts the deck and the discard apart');

// the clock
{ const s = room(3, { turnSec: 45 }), off = {}, [a, b] = s.xv.order;
  // the clock keeps what the phone shows ticked: everything by default, the player's own pick once they changed it
  act(s, a, { type: 'tsel', ids: s.xv.offer[a].slice(1) }); assert(X.view(s, a).tsel.length === 2);
  act(s, b, { type: 'tsel', ids: s.xv.offer[b].slice(0, 1) });   // below the minimum: the tick falls back to all
  s.xv.order.forEach(n => { off[n] = (n === a ? s.xv.offer[n].slice(1) : s.xv.offer[n].slice()).sort().join(); });
  assert(s.xv.deadline); X.tick(s, s.xv.deadline); assert.strictEqual(s.xv.stage, 'tickets'); beat(s); assert.strictEqual(s.xv.stage, 'play');
  s.xv.order.forEach(n => assert.strictEqual(s.xv.tickets[n].slice().sort().join(), off[n], 'the ticked tickets kept'));
  const n = cur(s), c = Object.values(s.xv.hands[n]).reduce((a, b) => a + b, 0); X.tick(s, s.xv.deadline);
  assert.notStrictEqual(cur(s), n); assert.strictEqual(Object.values(s.xv.hands[n]).reduce((a, b) => a + b, 0), c + 2);
  const m = cur(s), had = s.xv.tickets[m].length; act(s, m, { type: 'tickets' }); const pick = s.xv.offer[m][2]; act(s, m, { type: 'tsel', ids: [pick] });
  X.tick(s, s.xv.deadline); assert.notStrictEqual(cur(s), m); assert.strictEqual(s.xv.tickets[m].length, had + 1); assert(s.xv.tickets[m].indexOf(pick) >= 0); }
{ const s = play(3); assert.strictEqual(s.xv.deadline, null); }
ok('clock: a ticket choice that runs out keeps what the phone has ticked (all by default); a turn runs out → 2 cards from the deck; no clock by default; the ✓ beat and the final beat are not clocks');

// leaving
{ const s = play(3), x = s.xv, n = cur(s); give(s, n, 'luc', 2); act(s, n, { type: 'build', r: route('hanoi', 'haiphong').id });
  assert.ifError(X.kick(s, n)); assert(!x.owner[route('hanoi', 'haiphong').id]); assert.strictEqual(x.order.length, 2);
  assert.ifError(X.kick(s, cur(s))); assert.strictEqual(s.phase, 'over'); }
ok('a player who leaves frees their routes; one player left ends the game');

// every map: the board itself (spacing, reach, lengths, colours against the deck, tickets), then 220 bot games each
// (2 to 5 players, all car options, some with a clock): every game ends, no seat is favoured, tickets get done at
// about the Việt Nam rate. The numbers print so the maps can be compared.
const MAPSTAT = {};
Object.keys(X.MAPS).forEach(id => {
  const M = X.MAPS[id], ids = Object.keys(M.CITIES);
  ids.forEach(a => ids.forEach(b => { if (a < b) { const A = M.CITIES[a], B = M.CITIES[b]; assert(Math.hypot(A.x - B.x, A.y - B.y) >= 15, id + ': ' + a + '–' + b + ' too close'); } }));
  ids.forEach(c => assert(M.ROUTES.filter(r => r.a === c || r.b === c).length >= 2, id + ': ' + c + ' has fewer than 2 routes'));
  ids.forEach(c => assert(X.dist(ids[0], c, null, M) < Infinity, id + ': ' + c + ' unreachable'));
  assert(M.ROUTES.every(r => r.len >= 1 && r.len <= 6 && M.CITIES[r.a] && M.CITIES[r.b]), id + ': route');
  assert(M.ROUTES.some(r => r.len === 6) && M.ROUTES.some(r => r.len === 5), id + ': no 5 or 6');
  const sum = M.ROUTES.reduce((a, r) => a + r.len, 0), per = {}; M.ROUTES.forEach(r => { per[r.color] = (per[r.color] || 0) + r.len; });
  const cols = X.COLORS.map(c => per[c] || 0), doubles = M.ROUTES.filter(r => r.twin).length / 2;
  assert(M.ROUTES.length >= 60 && M.ROUTES.length <= 80, id + ': ' + M.ROUTES.length + ' route sides');
  assert(sum >= 165 && sum <= 200, id + ': ' + sum + ' toa on the board');
  assert(Math.max(...cols) - Math.min(...cols) <= 10, id + ': colours ' + cols);          // 12 cards a colour: no colour much dearer
  assert((per.xam || 0) / sum >= 0.12 && (per.xam || 0) / sum <= 0.25, id + ': grey share');
  assert(M.TICKETS.length === 36 && M.TICKETS.every(t => t.len < Infinity && t.pts >= 4 && t.a !== t.b), id + ': tickets');
  MAPSTAT[id] = { cities: ids.length, sides: M.ROUTES.length, doubles, toa: sum, grey: per.xam || 0, colour: Math.min(...cols) + '–' + Math.max(...cols), tix: M.TICKETS.map(t => t.pts).sort((a, b) => a - b) };
});
ok('maps: ' + Object.keys(MAPSTAT).map(id => id + ' ' + MAPSTAT[id].cities + ' cities · ' + MAPSTAT[id].sides + ' sides (' + MAPSTAT[id].doubles + ' doubles) · ' + MAPSTAT[id].toa + ' toa (grey ' + MAPSTAT[id].grey + ', colours ' + MAPSTAT[id].colour + ') · tickets ' + MAPSTAT[id].tix[0] + '–' + MAPSTAT[id].tix[35]).join(' | '));
// a game on another map uses that map's routes and tickets, and a running game keeps its map when the option changes
{ const s = room(3, { map: 'eu' }); assert.strictEqual(s.xv.map, 'eu'); assert(s.xv.offer.A.every(id => X.MAPS.eu.TK[id]));
  assert.strictEqual(X.view(s, 'A').map, 'eu'); s.xvOpts.map = 'world'; s.xv.order.forEach(p => act(s, p, { type: 'keep', ids: s.xv.offer[p].slice(0, 2) })); beat(s);
  const n = cur(s), r = X.MAPS.eu.ROUTES.find(q => q.a === 'luandon' && q.b === 'paris'); give(s, n, r.color, 2); act(s, n, { type: 'build', r: r.id });
  assert.strictEqual(s.xv.owner[r.id], n); assert.strictEqual(s.xv.map, 'eu'); assert(X.OPTS_OK.map.indexOf('world') >= 0); }
ok('a game keeps the map it started on (Việt Nam / Châu Âu / Thế giới); the view says which');
function botGames(mapId, N) {
  let games = 0, turns = 0, why = {}, top = -1e9, mins = 1e9, tdone = 0, tall = 0, blocks = 0, lasts = 0, wins = {}, pos = {}, avg = 0, rows = 0, unclaimed = 0;
  for (let g = 0; g < N; g++) {
    const n = 2 + (g % 4), s = room(n, { cars: [30, 40, 45][g % 3], turnSec: g % 5 ? 0 : 60, map: mapId }), first = s.xv.turn;
    let guard = 0;
    while (s.phase === 'play' && guard++ < 3000) {
      const who = X.needed(s);
      if (!who.length || (s.xv.deadline && Math.random() < 0.02)) { X.tick(s, (s.xv.deadline || Date.now()) + 1); continue; }
      const nm = who[Math.floor(Math.random() * who.length)], m = X.botMove(s, nm);
      assert(m, mapId + ': no bot move for ' + nm + ' in ' + s.xv.stage);
      assert.ifError(X.act(s, nm, m, Date.now()));
    }
    assert.strictEqual(s.phase, 'over', mapId + ': game ' + g + ' did not end'); games++;
    const x = s.xv; turns += x.turnNo; why[x.why] = (why[x.why] || 0) + 1; if (x.last) lasts++;
    const cards = x.deck.length + x.discard.length + x.row.filter(Boolean).length + x.order.reduce((a, p) => a + Object.values(x.hands[p]).reduce((u, v) => u + v, 0), 0);
    assert.strictEqual(cards, 110, mapId + ': cards lost in game ' + g);
    x.final.rows.forEach(r => { top = Math.max(top, r.total); mins = Math.min(mins, r.total); avg += r.total; rows++; tall += r.tickets.length; tdone += r.tickets.filter(t => t.ok).length; assert.strictEqual(r.total, r.route + r.tix + r.bonus); });
    blocks += x.hist.filter(h => h.k === 'claim' && h.blocked.length).length;
    // fairness: where the winner sat, counted from the first player (0 = went first), per table size
    const w = x.final.rows[0], k = (x.order.indexOf(w.name) - first + n) % n; wins[n] = wins[n] || []; wins[n][k] = (wins[n][k] || 0) + 1; pos[n] = (pos[n] || 0) + 1;
    unclaimed += X.MAPS[mapId].ROUTES.filter(r => !x.owner[r.id]).length;
  }
  return { games, turns: turns / games, why, top, mins, avg: avg / rows, tickets: tdone / tall, tix: tdone + '/' + tall, blocks: blocks / games, lasts, wins, unclaimed: unclaimed / games };
}
const BOT = {};
Object.keys(X.MAPS).forEach(id => { BOT[id] = botGames(id, 220); });
Object.keys(BOT).forEach(id => {
  const b = BOT[id], vn = BOT.vn;
  assert.strictEqual(b.games, 220);
  assert((b.why.stuck || 0) / b.games < 0.2, id + ': too many stuck games ' + JSON.stringify(b.why));
  assert(Math.abs(b.tickets - vn.tickets) < 0.1, id + ': tickets done ' + b.tickets.toFixed(2) + ' vs Việt Nam ' + vn.tickets.toFixed(2));
  assert(b.turns > vn.turns * 0.75 && b.turns < vn.turns * 1.3, id + ': game length ' + b.turns.toFixed(0) + ' vs ' + vn.turns.toFixed(0));
  // no seat wins much more than its share (bots are random enough that 55 games a table size give a rough check)
  Object.keys(b.wins).forEach(n => { const w = b.wins[n], tot = w.reduce((a, c) => a + (c || 0), 0); for (let k = 0; k < +n; k++) assert((w[k] || 0) / tot < 1 / n + 0.25, id + ': seat ' + k + ' of ' + n + ' wins ' + (w[k] || 0) + '/' + tot); });
  ok(id + ': ' + b.games + ' bot games end · avg ' + b.turns.toFixed(0) + ' turns · ' + JSON.stringify(b.why) + ' · last round ' + b.lasts + ' · scores ' + b.mins + '…' + b.top + ' (avg ' + b.avg.toFixed(0) + ') · tickets done ' + b.tix + ' (' + (100 * b.tickets).toFixed(0) + '%) · blocks/game ' + b.blocks.toFixed(1) + ' · routes left free ' + b.unclaimed.toFixed(0) + ' · winner seat from first ' + JSON.stringify(b.wins));
});
// bots play whole games, 2 to 5 players
{ let games = 0, turns = 0, why = {}, top = 0, mins = 1e9, tdone = 0, tall = 0, blocks = 0, lasts = 0;
  for (let g = 0; g < 200; g++) {
    const n = 2 + (g % 4), s = room(n, { cars: [30, 40, 45][g % 3], turnSec: g % 5 ? 0 : 60 });
    let guard = 0;
    while (s.phase === 'play' && guard++ < 3000) {
      const who = X.needed(s);
      if (!who.length || (s.xv.deadline && Math.random() < 0.02)) { X.tick(s, (s.xv.deadline || Date.now()) + 1); continue; }
      const nm = who[Math.floor(Math.random() * who.length)], m = X.botMove(s, nm);
      assert(m, 'no bot move for ' + nm + ' in ' + s.xv.stage);
      assert.ifError(X.act(s, nm, m, Date.now()));
    }
    assert.strictEqual(s.phase, 'over', 'game ' + g + ' did not end'); games++;
    const x = s.xv; turns += x.turnNo; why[x.why] = (why[x.why] || 0) + 1; if (x.last) lasts++;
    const cards = x.deck.length + x.discard.length + x.row.filter(Boolean).length + x.order.reduce((a, p) => a + Object.values(x.hands[p]).reduce((u, v) => u + v, 0), 0);
    assert.strictEqual(cards, 110, 'cards lost in game ' + g);
    x.final.rows.forEach(r => { top = Math.max(top, r.total); mins = Math.min(mins, r.total); tall += r.tickets.length; tdone += r.tickets.filter(t => t.ok).length; assert.strictEqual(r.total, r.route + r.tix + r.bonus); });
    blocks += x.hist.filter(h => h.k === 'claim' && h.blocked.length).length;
    const v = X.view(s, x.order[0]); assert(v.final && v.final.rows.length === n);
  }
  ok(games + ' bot games end · avg ' + (turns / games).toFixed(0) + ' turns · ' + JSON.stringify(why) + ' · last round ' + lasts + ' · scores ' + mins + '…' + top + ' · tickets done ' + tdone + '/' + tall + ' · claims that blocked ' + blocks); }

// leaving: tickets stage keeps a valid turn; in the last round the leaver's own turn goes with them, nobody gets one extra
{ const s = room(4), x = s.xv, o = x.order.slice(); x.turn = 3; assert.ifError(X.kick(s, o[0])); assert(x.turn < 3);
  o.slice(1).forEach(p => act(s, p, { type: 'keep', ids: x.offer[p].slice(0, 2) })); beat(s); assert(cur(s)); }
{ const s = play(4), x = s.xv, o = x.order.slice(); x.turn = 1; x.last = { by: o[0], left: 3 };
  assert.ifError(X.kick(s, o[0])); assert.strictEqual(x.last.left, 3, 'already had it'); assert.strictEqual(cur(s), o[1]);
  assert.ifError(X.kick(s, o[3])); assert.strictEqual(x.last.left, 2, 'still due'); ok('leaving in the ticket stage and the last round'); }
