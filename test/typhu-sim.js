// node test/typhu-sim.js — Tỷ Phú engine: buying, passing Xuất phát, rent (doubled for a whole group), building to a
// khách sạn, the take-over (Mua lại), tax into the hũ and the Cà phê corner taking it, the đồn (bail, three tries, a double
// walks out, three doubles in a turn), the bank selling off a short player, bankruptcy, the round limit, clocks and a
// leaving player; then hundreds of bot games at every table size that all end, with invariants and seat fairness.
const E = require('../games/phao/engine.js');
const G = require('../games/typhu/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];
const B = G.BOARD;
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'typhu'; s.tpOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  if (!(o && o.keepCash)) s.players.forEach(p => { p.cash = 1500; }); // the rules checks start everyone level (the later-seat bonus is checked on its own)
  return s;
}
const P = (s, n) => s.players.find(p => p.name === n);
const cur = s => s.players[s.tp.turn].name;
const realRandom = Math.random;
// the next dice (a, b), then the real random again
function rig(a, b) { const q = [(a - 1) / 6 + 0.01, (b - 1) / 6 + 0.01]; Math.random = () => (q.length ? q.shift() : realRandom()); }
function rollAs(s, a, b) { rig(a, b); const e = G.act(s, cur(s), { type: 'roll' }, Date.now()); Math.random = realRandom; return e; }
const turnTo = (s, n, pos) => { const t = s.tp; t.turn = s.players.findIndex(p => p.name === n); t.stage = P(s, n).jail ? 'jail' : 'roll'; t.beat = null; t.dbl = 0; t.dice = null; t.deadline = null; if (pos != null) P(s, n).pos = pos; };
const step1 = s => G.tick(s, s.tp.beat.at);
const endBeat = s => { let g = 0; while (s.tp.beat && g++ < 10) G.tick(s, s.tp.beat.at); };
const act = (s, m) => G.act(s, cur(s), m, Date.now());

// setup
{ const s = room(4); assert(s.players.every(p => p.cash === 1500 && p.pos === 0 && !p.jail)); assert.strictEqual(s.tp.stage, 'roll'); assert.strictEqual(s.tp.rounds, 15);
  assert.strictEqual(B.length, 32); assert.strictEqual(G.STREETS.length, 22);
  const s1 = E.newRoom(); s1.gameId = 'typhu'; E.claim(s1, 'c0', 'A'); assert(G.start(s1));
  const s7 = E.newRoom(); s7.gameId = 'typhu'; ['a', 'b', 'c', 'd', 'e', 'f', 'g'].forEach((n, i) => E.claim(s7, 'c' + i, n)); assert.strictEqual(Object.keys(s7.claims).length, 7); assert.strictEqual(typeof G.start(s7), 'string'); delete s7.claims.g;
  assert.strictEqual(room(5).tp.rounds, 10); assert.strictEqual(room(6).tp.rounds, 10); assert.strictEqual(room(3).tp.rounds, 15); assert.strictEqual(room(6, { rounds: 20 }).tp.rounds, 20);
  const k = room(4, { keepCash: true }); k.players.forEach((p, i) => assert.strictEqual(p.cash, 1500 + ((i - k.tp.first + 4) % 4) * G.LATE)); }
ok('2–6 players start with 1.500 on Xuất phát (+100 for each turn they wait for their first roll); 1 or 7 cannot start; 32 spaces, 22 streets; Số vòng by default 15 at 2–4 players, 10 at 5–6');

// buy, pass Xuất phát
{ const s = room(2); turnTo(s, 'A', 0); assert.ifError(rollAs(s, 1, 2)); assert.strictEqual(P(s, 'A').pos, 3); assert.strictEqual(s.tp.stage, 'beat'); assert(G.act(s, 'A', { type: 'buy' }), 'no move in a beat');
  endBeat(s); assert.strictEqual(s.tp.stage, 'buy'); assert.strictEqual(s.tp.dec.cost, 60);
  assert(G.act(s, 'B', { type: 'buy' }), 'not your turn');
  assert.ifError(act(s, { type: 'buy' })); assert.strictEqual(s.tp.own[3], 'A'); assert.strictEqual(P(s, 'A').cash, 1440);
  endBeat(s); assert.strictEqual(cur(s), 'B');
  turnTo(s, 'A', 30); assert.ifError(rollAs(s, 2, 3)); assert.strictEqual(P(s, 'A').pos, 3); assert.strictEqual(P(s, 'A').cash, 1640); endBeat(s);
  assert.strictEqual(s.tp.stage, 'build'); }
ok('an unowned street offers Mua at its price; passing Xuất phát pays 200; landing on your own street offers Xây; no move during a beat or out of turn');

// rent, the whole group doubles it, the take-over
{ const s = room(3); const t = s.tp; t.own[5] = 'B'; t.lvl[5] = 1; turnTo(s, 'A', 2); assert.ifError(rollAs(s, 1, 2)); endBeat(s);
  // rent with 1 nhà = 40, then Mua lại: 2 × (100 + 50) = 300
  assert.strictEqual(P(s, 'A').cash, 1460); assert.strictEqual(P(s, 'B').cash, 1540);
  endBeat(s); assert.strictEqual(t.stage, 'take'); assert.strictEqual(t.dec.cost, 300);
  assert.ifError(act(s, { type: 'take' })); assert.strictEqual(t.own[5], 'A'); assert.strictEqual(t.lvl[5], 1); assert.strictEqual(P(s, 'B').cash, 1840); assert.strictEqual(P(s, 'A').cash, 1160);
  t.own[5] = 'B'; t.own[6] = 'B'; t.own[7] = 'B'; t.lvl[5] = 0; t.lvl[6] = 0; t.lvl[7] = 0;
  assert.strictEqual(G._t.rentOf(t, 5), 16); t.lvl[5] = 2; assert.strictEqual(G._t.rentOf(t, 5), 200);
  t.lvl[7] = 4; endBeat(s); turnTo(s, 'C', 4); assert.ifError(rollAs(s, 1, 2)); endBeat(s); endBeat(s);
  assert.strictEqual(P(s, 'C').cash, 1500 - 1200); assert.notStrictEqual(t.stage, 'take', 'no take-over of a khách sạn'); }
ok('rent by level, doubled when the owner has the whole group; after paying, Mua lại at 2× value goes to the owner; never a khách sạn');

// building up to a khách sạn
{ const s = room(2); const t = s.tp; t.own[3] = 'A'; t.lvl[3] = 0;
  for (let l = 1; l <= 4; l++) { turnTo(s, 'A', 1); assert.ifError(rollAs(s, 1, 1)); endBeat(s); if (t.stage !== 'build') { Math.random = realRandom; break; } assert.ifError(act(s, { type: 'build' })); assert.strictEqual(t.lvl[3], l); endBeat(s); }
  assert.strictEqual(t.lvl[3], 4); turnTo(s, 'A', 1); assert.ifError(rollAs(s, 1, 1)); endBeat(s); assert.notStrictEqual(t.stage, 'build'); }
ok('each landing on your own street builds one level: 1, 2, 3 nhà, then the khách sạn, then no more');

// tax → hũ → the Cà phê corner takes it
{ const s = room(2); const t = s.tp; turnTo(s, 'A', 2); assert.ifError(rollAs(s, 1, 1)); /* double: 4 = Thuế */ endBeat(s); assert.strictEqual(t.pot, 100); assert.strictEqual(P(s, 'A').cash, 1400);
  endBeat(s); assert.strictEqual(cur(s), 'A', 'a double rolls again'); assert.strictEqual(t.stage, 'roll');
  turnTo(s, 'B', 13); assert.ifError(rollAs(s, 1, 2)); endBeat(s); assert.strictEqual(t.pot, 0); assert.strictEqual(P(s, 'B').cash, 1600); }
ok('Thuế goes into the hũ; a double rolls again; Cà phê takes the whole hũ');

// the đồn
{ const s = room(2); const t = s.tp; turnTo(s, 'A', 21); assert.ifError(rollAs(s, 1, 2)); endBeat(s); assert.strictEqual(P(s, 'A').pos, 8); assert.strictEqual(P(s, 'A').jail, 1); endBeat(s); assert.strictEqual(cur(s), 'B');
  turnTo(s, 'A'); assert.strictEqual(t.stage, 'jail'); assert.ifError(rollAs(s, 1, 2)); assert.strictEqual(P(s, 'A').pos, 8); endBeat(s); assert.strictEqual(cur(s), 'B');
  turnTo(s, 'A'); assert.ifError(rollAs(s, 2, 3)); endBeat(s); turnTo(s, 'A'); assert.strictEqual(P(s, 'A').jail, 3);
  const c0 = P(s, 'A').cash; assert.ifError(rollAs(s, 3, 4)); assert.strictEqual(P(s, 'A').cash, c0 - 50); assert.strictEqual(P(s, 'A').jail, 0); assert.strictEqual(P(s, 'A').pos, 15);
  const s2 = room(2); turnTo(s2, 'A', 24); P(s2, 'A').pos = 8; P(s2, 'A').jail = 1; turnTo(s2, 'A'); assert.ifError(G.act(s2, 'A', { type: 'bail' })); assert.strictEqual(s2.tp.stage, 'roll'); assert.strictEqual(s2.tp.pot, 50);
  const s3 = room(2); P(s3, 'A').pos = 8; P(s3, 'A').jail = 1; turnTo(s3, 'A'); assert.ifError(rollAs(s3, 3, 3)); assert.strictEqual(P(s3, 'A').jail, 0); assert.strictEqual(P(s3, 'A').pos, 14); endBeat(s3); if (s3.tp.stage === 'buy') act(s3, { type: 'pass' }); endBeat(s3); assert.strictEqual(cur(s3), 'B', 'a double out of the đồn does not roll again');
  const s4 = room(2); s4.tp.decks.lixi = ['l9', 'l9']; turnTo(s4, 'A', 0); rollAs(s4, 1, 1); endBeat(s4); if (s4.tp.stage === 'buy') act(s4, { type: 'pass' }); endBeat(s4); rollAs(s4, 1, 1); endBeat(s4); if (s4.tp.stage === 'buy' || s4.tp.stage === 'build') act(s4, { type: 'pass' }); endBeat(s4);
  assert.strictEqual(cur(s4), 'A'); rollAs(s4, 2, 2); assert.strictEqual(P(s4, 'A').pos, 8); assert.strictEqual(P(s4, 'A').jail, 1); }
ok('Vào đồn sends you to the đồn; a failed roll stays; the third failed try pays 50 and walks; Nộp 50 first; a double walks out (no extra roll); three doubles = đồn');

// short of cash: buildings sold, then streets; bankruptcy hands the rest to the creditor
{ const s = room(3); const t = s.tp; t.own[31] = 'B'; t.lvl[31] = 3; t.own[30] = 'B'; // whole Sài Gòn group, 3 nhà: rent 2800
  const a = P(s, 'A'); a.cash = 500; a.saved = true; t.own[1] = 'A'; t.lvl[1] = 2; t.own[3] = 'A'; t.lvl[3] = 0;
  turnTo(s, 'A', 26); assert.ifError(rollAs(s, 2, 3)); endBeat(s);
  assert.strictEqual(a.out, true); assert.strictEqual(a.cash, 0); assert(!t.own[1] && !t.own[3]); assert.strictEqual(P(s, 'B').cash, 1500 + 500 + 50 + 60); // 2 houses (25 each) + both streets (30 each)
  endBeat(s); assert.strictEqual(cur(s), 'B');
  const s2 = room(2); const t2 = s2.tp; t2.own[5] = 'B'; t2.lvl[5] = 2; P(s2, 'A').cash = 50; t2.own[13] = 'A'; t2.lvl[13] = 1; turnTo(s2, 'A', 2); rollAs(s2, 1, 2); endBeat(s2);
  assert.strictEqual(P(s2, 'A').out, false); assert.strictEqual(t2.lvl[13], 0); assert.strictEqual(P(s2, 'A').cash, 50 + 50 - 100);
  endBeat(s2); assert.strictEqual(s2.phase, 'play');
  // the first time: Cứu trợ (streets gone, 300, marked), the second time out
  const s3 = room(3); const t3 = s3.tp; t3.own[31] = 'B'; t3.lvl[31] = 4; const c = P(s3, 'A'); c.cash = 200; t3.own[1] = 'A'; t3.lvl[1] = 1;
  turnTo(s3, 'A', 26); rollAs(s3, 2, 3); endBeat(s3);
  assert.strictEqual(c.out, false); assert.strictEqual(c.saved, true); assert.strictEqual(c.cash, 300); assert(!t3.own[1]); assert.strictEqual(t3.st.A.saved, 1); assert.strictEqual(P(s3, 'B').cash, 1500 + 200 + 25 + 30);
  endBeat(s3); turnTo(s3, 'A', 26); rollAs(s3, 2, 3); endBeat(s3); assert.strictEqual(c.out, true); assert.deepStrictEqual(t3.bkOrder, ['A']); }
ok('short of cash: the bank buys back buildings then streets at half; still short the first time = Cứu trợ (streets back to the bank, restart with 300); the second time phá sản, the rest to the creditor');

// two players: a bankruptcy ends the game; the round limit ends it with the richest on top
{ const s = room(2); const t = s.tp; t.own[31] = 'B'; t.lvl[31] = 4; P(s, 'A').cash = 100; P(s, 'A').saved = true; turnTo(s, 'A', 26); rollAs(s, 2, 3); endBeat(s); endBeat(s);
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(t.win, 'B'); assert.strictEqual(t.why, 'last'); assert.strictEqual(P(s, 'B').place, 1);
  const r = room(3, { rounds: 10 }); r.tp.round = 10; P(r, 'C').cash = 3000; r.tp.turn = (r.tp.first + 2) % 3; r.tp.stage = 'roll'; turnTo(r, cur(r), 0);
  rollAs(r, 2, 3); endBeat(r); if (r.tp.stage === 'buy') act(r, { type: 'pass' }); endBeat(r);
  assert.strictEqual(r.phase, 'over'); assert.strictEqual(r.tp.why, 'rounds'); assert.strictEqual(r.tp.win, 'C'); }
ok('the last player standing wins at once; at the round limit the richest (cash + streets + buildings) is the Tỷ Phú');

// cards: each pays you, a free house, goto passes Xuất phát
{ const s = room(3); const t = s.tp; t.decks.lixi = ['l3']; turnTo(s, 'A', 0); rollAs(s, 1, 1); step1(s); assert.strictEqual(t.card.id, 'l3'); endBeat(s);
  assert.strictEqual(P(s, 'A').cash, 1540); assert.strictEqual(P(s, 'B').cash, 1480);
  const s2 = room(2); s2.tp.decks.chance = ['c9']; s2.tp.own[9] = 'A'; turnTo(s2, 'A', 9); rollAs(s2, 1, 1); endBeat(s2); endBeat(s2); assert.strictEqual(s2.tp.lvl[9], 1);
  const s4 = room(2); s4.tp.decks.chance = ['c2']; turnTo(s4, 'A', 9); rollAs(s4, 1, 1); endBeat(s4); endBeat(s4); endBeat(s4); assert.strictEqual(P(s4, 'A').pos, 28); assert.strictEqual(s4.tp.stage, 'buy'); }
ok('Lì xì "mỗi người mừng" collects from everyone; "xây giúp" adds a free nhà; a goto card moves and the new space resolves');

// clocks and defaults; leaving
{ const s = room(2); const t = s.tp; assert(t.deadline); G.tick(s, t.deadline); assert(t.dice, 'the clock rolls'); endBeat(s);
  if (t.stage === 'buy') { const h = t.hint; G.tick(s, t.deadline); if (h === 'buy') assert(Object.keys(t.own).length === 1); }
  // the clock buys the land only, and never takes a street over
  const b = room(2, { turnSec: 20 }); b.players.forEach(p => { p.cash = 5000; }); turnTo(b, 'A', 0); rollAs(b, 2, 3); endBeat(b); assert.strictEqual(b.tp.stage, 'buy'); assert(b.tp.hintL > 0, 'the bot would build');
  b.tp.deadline = Date.now(); G.tick(b, b.tp.deadline); assert.strictEqual(b.tp.own[5], 'A'); assert.strictEqual(b.tp.lvl[5], 0);
  const tk = room(2, { turnSec: 20 }); tk.tp.own[5] = 'B'; tk.tp.own[6] = 'B'; P(tk, 'A').cash = 5000; turnTo(tk, 'A', 0); rollAs(tk, 2, 3); endBeat(tk); assert.strictEqual(tk.tp.stage, 'take');
  tk.tp.deadline = Date.now(); G.tick(tk, tk.tp.deadline); assert.strictEqual(tk.tp.own[5], 'B');
  const bd = room(2, { turnSec: 20 }); bd.tp.own[5] = 'A'; P(bd, 'A').cash = 5000; turnTo(bd, 'A', 0); rollAs(bd, 2, 3); endBeat(bd); assert.strictEqual(bd.tp.stage, 'build'); assert.strictEqual(bd.tp.hint, 'build', 'the bot would build');
  bd.tp.deadline = Date.now(); G.tick(bd, bd.tp.deadline); assert.strictEqual(bd.tp.lvl[5] || 0, 0, 'the clock never builds');
  const k = room(3); assert.ifError(G.kick(k, cur(k))); assert.strictEqual(k.phase, 'play'); assert.notStrictEqual(k.tp.stage, 'beat');
  const k2 = room(2); G.kick(k2, 'A'); assert.strictEqual(k2.tp.stage, 'tally'); endBeat(k2); assert.strictEqual(k2.phase, 'over'); assert.strictEqual(k2.tp.win, 'B'); }
ok('the clock rolls for you; on a street it buys only the land, never builds, never takes over; a leaving player is out (alone left = winner)');

// ---------- bot games ----------
function play(n, o) {
  const s = room(n, Object.assign({ keepCash: true }, o || {})); let now = Date.now(), guard = 0, maxT = 0;
  const firstSeat = s.tp.first;
  while (s.phase === 'play' && guard++ < 20000) {
    const t = s.tp;
    // invariants
    s.players.forEach(p => { assert(p.cash >= 0, 'cash >= 0'); assert(p.pos >= 0 && p.pos < 32); if (p.out) assert(!G.STREETS.some(i => t.own[i] === p.name)); });
    G.STREETS.forEach(i => { if (t.own[i]) assert(!P(s, t.own[i]).out); const l = t.lvl[i] || 0; assert(l >= 0 && l <= 4); if (l) assert(t.own[i]); });
    assert(t.pot >= 0);
    const need = G.needed(s);
    if (need.length) { const m = G.botMove(s, need[0]); assert(m, 'a bot always has a move'); const e = G.act(s, need[0], m, now); assert.ifError(e); continue; }
    const d = G.due(s); assert(d.length, 'never stuck: a beat or a clock is always due (' + t.stage + ')'); now = Math.max(now, d[0]); G.tick(s, now);
  }
  assert.strictEqual(s.phase, 'over', 'game ends');
  return { s, turns: s.tp.turnNo, rounds: s.tp.round, why: s.tp.why, win: s.tp.win, seat: s.players.findIndex(p => p.name === s.tp.win), first: firstSeat, bk: s.tp.bkOrder.length, saved: Object.values(s.tp.st).reduce((a, x) => a + x.saved, 0),
    lvl: G.STREETS.reduce((a, i) => Math.max(a, s.tp.lvl[i] || 0), 0), takes: Object.values(s.tp.st).reduce((a, x) => a + x.takes, 0), big: s.tp.big ? s.tp.big.amt : 0,
    spread: (() => { const w = s.players.filter(p => !p.out).map(p => G._t.worth(s.tp, p)).sort((a, b) => b - a); return w.length > 1 ? w[0] - w[1] : 0; })() };
}
const avg = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10;
for (const [n, games] of [[2, 200], [3, 200], [4, 300], [5, 150], [6, 150]]) {
  const R = []; const wins = new Array(n).fill(0), fromFirst = new Array(n).fill(0);
  for (let g = 0; g < games; g++) { const r = play(n, {}); R.push(r); wins[r.seat]++; fromFirst[(r.seat - r.first + n) % n]++; }
  const why = {}; R.forEach(r => { why[r.why] = (why[r.why] || 0) + 1; });
  // a turn on screen ≈ 1 s roll + 0.17 s a step + landing beat; ~14 s with decisions (measured in the UI)
  console.log(`${n} players · ${games} games · turns ${avg(R.map(r => r.turns))} (≈ ${Math.round(avg(R.map(r => r.turns)) * 14 / 60)} min) · ends ${JSON.stringify(why)} · Cứu trợ/game ${avg(R.map(r => r.saved))} · out/game ${avg(R.map(r => r.bk))} · max level ${avg(R.map(r => r.lvl))} · take-overs ${avg(R.map(r => r.takes))} · biggest rent ${avg(R.map(r => r.big))} · lead ${avg(R.map(r => r.spread))}`);
  console.log(`   wins by seat ${wins.join(' / ')} · by order from the first player ${fromFirst.join(' / ')}`);
}
ok('bot games at 2–6 players all end, invariants hold (cash ≥ 0, levels 0–4, only live owners), never stuck');
