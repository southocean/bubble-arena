// node test/oanquan-sim.js — Ô Ăn Quan engine: the start, sowing both ways, picking up and sowing on, the stop at a quan
// pit, captures and chains (an empty quan pit is a gap), capturing a quan, quan non, the empty side (refill + loan), the
// end (hết quan → the sides are swept) and the score, clocks (aim / hint), leaving, reserved types, and hundreds of bot
// games that all end with the 70 points conserved, with seat fairness and the bot against a random mover.
const E = require('../games/phao/engine.js');
const G = require('../games/oanquan/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const sow = G._t.sow;
function room(o, names) {
  const s = E.newRoom(); s.gameId = 'oanquan'; s.oqOpts = Object.assign({}, o || {});
  (names || ['A', 'B']).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  const e = G.start(s); if (e) return e;
  return s;
}
const P = (s, n) => s.players.find(p => p.name === n);
const cur = s => s.players[s.oq.turn].name;
const B = (d, q) => ({ d: d.slice(), q: q || [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1] });
const endBeat = s => { if (s.oq.beat) G.tick(s, s.oq.beat.at); };
const setTurn = (s, seat) => { s.oq.turn = seat; s.oq.stage = 'move'; s.oq.beat = null; s.oq.aim = null; s.oq.hint = null; };
const total = s => s.oq.d.reduce((a, x) => a + x, 0) + s.oq.cap[0].d + s.oq.cap[1].d + 10 * (s.oq.q.reduce((a, x) => a + x, 0) + s.oq.cap[0].q + s.oq.cap[1].q);

// setup
{ const s = room(); assert.deepStrictEqual(s.oq.d, [5, 5, 5, 5, 5, 0, 5, 5, 5, 5, 5, 0]); assert.deepStrictEqual(s.oq.q, [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1]);
  assert.strictEqual(total(s), 70); assert.strictEqual(s.oq.stage, 'move'); assert.deepStrictEqual(G.needed(s), [cur(s)]);
  assert.strictEqual(typeof room({}, ['A']), 'string');
  const s3 = E.newRoom(); s3.gameId = 'oanquan'; ['A', 'B'].forEach((nm, i) => E.claim(s3, 'c' + i, nm)); assert(E.claim(s3, 'c2', 'C'), 'the lobby seats 2');
  s3.claims.C = 'c2'; assert.strictEqual(typeof G.start(s3), 'string'); }
ok('10 squares of 5 dân, one quan alone in each half-moon (70 points); exactly 2 players (the lobby refuses a third seat)');

// plain sow: 5 stones from pit 2 rightwards → 3,4,5(quan),6,7; next pit 8 has stones → pick up and sow on
{ const r = sow(B([5, 5, 5, 5, 5, 0, 5, 5, 5, 5, 5, 0]), 2, 1);
  assert.strictEqual(r.steps[0].k, 'pick'); assert.deepStrictEqual(r.steps.slice(1, 6).map(x => x.p), [3, 4, 5, 6, 7]);
  assert.strictEqual(r.steps[6].k, 'pick'); assert.strictEqual(r.steps[6].p, 8); assert.strictEqual(r.steps[6].n, 5); }
ok('sow one per pit (the quan pit too); the next square full → pick it up and sow on');

// left sow from pit 0 → 11 (quan), 10, 9, 8, 7; next pit 6 full → pick up
{ const r = sow(B([5, 5, 5, 5, 5, 0, 5, 5, 5, 5, 5, 0]), 0, -1); assert.deepStrictEqual(r.steps.slice(1, 6).map(x => x.p), [11, 10, 9, 8, 7]); assert.strictEqual(r.steps[6].p, 6); }
ok('sowing the other way goes round through the left quan');

// stop at a quan pit
{ const r = sow(B([0, 0, 2, 0, 0, 0, 1, 1, 1, 1, 1, 0]), 2, 1); // 3,4 → next 5 = quan with its quan → stop
  assert.strictEqual(r.why, 'quan'); assert.strictEqual(r.capD + r.capQ, 0); assert.deepStrictEqual(r.d.slice(0, 5), [0, 0, 0, 1, 1]); }
ok('next pit a quan pit with stones → the turn ends (no picking up from a quan pit)');

// capture: last stone, then an empty square, then a full one → capture it; chain while (empty, full) repeats
{ const r = sow(B([0, 1, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1]), 1, 1); // drop on 2; 3 full → pick 3 → 4,5,6; 7 empty, 8 empty → stop
  assert.strictEqual(r.why, 'empty2'); assert.strictEqual(r.capD, 0); }
{ const b = B([1, 0, 4, 0, 2, 0, 0, 3, 0, 6, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]); // quan 5 already taken (empty)
  const r = sow(b, 0, 1); // drop on 1; next 2 full → pick 4 → 3,4,5,6; next 7 full → pick 3 → 8,9,10; next 11 = quan with quan → stop
  assert.strictEqual(r.why, 'quan'); }
{ const b = B([2, 0, 0, 3, 0, 0, 0, 4, 0, 6, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const r = sow(b, 0, 1); // 1, 2; next 3 full → pick 3 → 4,5,6; next 7 full → pick 4 → 8,9,10,11; next 0 empty, 1 has 1 → capture 1; next 2 has 1 → stop
  assert.strictEqual(r.caps, 1); assert.strictEqual(r.capD, 1); assert.strictEqual(r.why, 'done'); }
{ const b = B([1, 0, 2, 0, 3, 0, 4, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const r = sow(b, 0, 1); // drop on 1; 2 empty? no: 2 has 2 → pick → 3,4 (4 now 4); next 5 empty (quan pit, empty) → 6 has 4 → capture; next 7 empty → 8 empty → stop
  assert.strictEqual(r.caps, 1); assert.strictEqual(r.capD, 4); assert.strictEqual(r.steps.find(x => x.k === 'cap').p, 6); }
{ const b = B([1, 0, 0, 2, 0, 3, 0, 4, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const r = sow(b, 0, 1); // drop on 1; 2 empty, 3 has 2 → cap; 4 empty, 5 has 3 → cap; 6 empty, 7 has 4 → cap; 8 empty, 9 empty → stop
  assert.strictEqual(r.caps, 3); assert.strictEqual(r.capD, 9); assert.deepStrictEqual(r.steps.filter(x => x.k === 'cap').map(x => x.p), [3, 5, 7]); }
ok('captures: empty then full → capture; an empty quan pit is a gap; chains while (empty, full) repeats; two empties end it');

// capturing a quan (with the dân in its pit)
{ const b = B([0, 0, 1, 0, 0, 3, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1]);
  const r = sow(b, 2, 1); // drop on 3; 4 empty; 5 = quan + 3 dân → capture
  assert.deepStrictEqual(r.quans, [5]); assert.strictEqual(r.capQ, 1); assert.strictEqual(r.capD, 3); assert.strictEqual(r.q[5], 0);
  const n = sow(b, 2, 1, { quanNon: 1 }); assert.strictEqual(n.why, 'non'); assert.strictEqual(n.capQ, 0);
  const b2 = B([0, 0, 1, 0, 0, 6, 0, 0, 0, 0, 0, 0]); assert.strictEqual(sow(b2, 2, 1, { quanNon: 1 }).capQ, 1); }
ok('a quan is captured with the dân in its pit; quan non (option) protects a quan with fewer than 5 dân');

// a full game step through the engine: act validation, aim, clock
{ const s = room({ turnSec: 30 }); setTurn(s, 0); s.oq.deadline = Date.now() + 30000;
  assert(G.act(s, 'B', { type: 'sow', pit: 6, dir: 1 }), 'not your turn'); assert(G.act(s, 'A', { type: 'sow', pit: 6, dir: 1 }), 'not your square');
  assert(G.act(s, 'A', { type: 'sow', pit: 5, dir: 1 }), 'quan pit'); assert(G.act(s, 'A', { type: 'sow', pit: 2 }), 'no direction');
  ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping'].forEach(t => assert(G.act(s, 'A', { type: t, pit: 2, dir: 1 })));
  assert.ifError(G.act(s, 'A', { type: 'aim', pit: 3, dir: -1 })); assert.deepStrictEqual(G.view(s, 'A').hint, { pit: 3, dir: -1 }); assert.strictEqual(G.view(s, 'B').hint, null);
  G.tick(s, s.oq.deadline); assert.strictEqual(s.oq.stage, 'beat'); assert.strictEqual(s.oq.last.pit, 3); assert.strictEqual(s.oq.last.dir, -1);
  assert.deepStrictEqual(G.needed(s), []); assert(G.act(s, 'A', { type: 'sow', pit: 1, dir: 1 }), 'no moves in a beat'); assert.strictEqual(total(s), 70);
  endBeat(s); assert.strictEqual(cur(s), 'B'); assert.strictEqual(s.oq.stage, 'move'); assert(s.oq.hint);
  const n = room({ turnSec: 0 }); assert.strictEqual(n.oq.deadline, null); }
ok('wrong seat, opponent square, quan pit, no direction and reserved types are refused; aim sets what the clock sows; a beat needs nobody');

// empty side: refill from your captures; short → borrow from the opponent, paid back at the end
{ const s = room(); const t = s.oq; t.d = [0, 0, 0, 0, 0, 2, 1, 0, 0, 0, 1, 0]; t.q = [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1]; t.cap = [{ d: 8, q: 0 }, { d: 9, q: 0 }];
  setTurn(s, 1); assert.ifError(G.act(s, 'B', { type: 'sow', pit: 6, dir: 1 })); endBeat(s);
  assert.strictEqual(cur(s), 'A'); assert.strictEqual(s.oq.stage, 'beat'); assert.strictEqual(s.oq.last.kind, 'fill'); assert.deepStrictEqual(s.oq.d.slice(0, 5), [1, 1, 1, 1, 1]);
  assert.strictEqual(s.oq.cap[0].d, 3); assert.strictEqual(s.oq.debt[0], 0); endBeat(s); assert.strictEqual(s.oq.stage, 'move'); }
{ const s = room(); const t = s.oq; t.d = [0, 0, 0, 0, 0, 2, 1, 0, 0, 0, 1, 0]; t.cap = [{ d: 2, q: 0 }, { d: 20, q: 0 }];
  const before = G._t.score(t, 0) + G._t.score(t, 1);
  setTurn(s, 1); G.act(s, 'B', { type: 'sow', pit: 6, dir: 1 }); endBeat(s);
  assert.strictEqual(s.oq.cap[0].d, 0); assert.strictEqual(s.oq.debt[0], 3); assert.strictEqual(s.oq.cap[1].d, 17); assert.strictEqual(G._t.score(s.oq, 0) + G._t.score(s.oq, 1), before - 5);
  assert.strictEqual(G._t.score(s.oq, 1), 20, 'the loan still counts for the lender'); }
ok('an empty side refills one dân per square from your captures; short of dân you borrow the rest (scored back to the lender)');

// the end: both quan pits empty → the sides are swept (an animated beat), then the score
{ const s = room(); const t = s.oq; t.d = [0, 0, 1, 0, 0, 0, 2, 0, 3, 0, 0, 0]; t.q = [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]; t.cap = [{ d: 30, q: 0 }, { d: 14, q: 1 }];
  setTurn(s, 0); G.act(s, 'A', { type: 'sow', pit: 2, dir: 1 }); // 3; 4 empty; 5 quan → capture
  assert.deepStrictEqual(s.oq.last.quans, [5]); endBeat(s);
  assert.strictEqual(s.oq.last.kind, 'sweep'); assert.strictEqual(s.phase, 'play'); assert.deepStrictEqual(s.oq.swept, [1, 5]); endBeat(s);
  assert.strictEqual(s.phase, 'over'); assert.deepStrictEqual(s.oq.final, [31 + 10, 14 + 10 + 5]); assert.strictEqual(s.winner, 'A'); assert.strictEqual(P(s, 'A').place, 1);
  assert.strictEqual(s.oq.quans[0].who, 'A'); assert.strictEqual(s.oq.st[0].best, 10); }
ok('both quan pits empty → the dân left go to their side (sweep beat) → the score: quan 10, dân 1; who took which quan is kept');

// leaving: the other one wins; the host can stop it
{ const s = room(); G.kick(s, 'B'); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'A'); }
ok('a player who leaves hands the game to the other');

// bots: 600 games, all end, 70 points conserved at every step, seat fairness
{ const wins = [0, 0, 0]; let turns = 0, quanN = 0, fills = 0, loans = 0, first = 0, long = 0, chains = 0, hauls = 0, non = 0;
  for (let gm = 0; gm < 600; gm++) {
    const s = room({ quanNon: gm % 4 === 0 ? 1 : 0 }), st0 = s.oq.turn; let guard = 0;
    while (s.phase === 'play' && guard++ < 5000) {
      const who = G.needed(s);
      if (!who.length) { const d = G.due(s); assert(d.length, 'stuck: ' + s.oq.stage); G.tick(s, d[0]); }
      else { const m = G.botMove(s, who[0]); assert(m, 'bot has no move'); assert.ifError(G.act(s, who[0], m)); }
      const t = s.oq; t.d.forEach(x => assert(x >= 0)); assert(t.cap.every(c => c.d >= 0 && c.q >= 0));
      assert.strictEqual(total(s), 70, 'points conserved'); assert.strictEqual(t.q[5] + t.q[11] + t.cap[0].q + t.cap[1].q, 2);
    }
    assert.strictEqual(s.phase, 'over', 'game ' + gm + ' did not end');
    const t = s.oq; assert.strictEqual(t.final[0] + t.final[1] + t.d.reduce((a, x) => a + x, 0) + 10 * (t.q[5] + t.q[11]), 70);
    if (t.why === 'long') long++;
    wins[t.win == null ? 2 : t.win]++; if (t.win === st0) first++;
    turns += t.turnNo; quanN += t.quans.length; fills += t.st[0].fills + t.st[1].fills; loans += t.debt[0] + t.debt[1]; chains = Math.max(chains, t.st[0].chain, t.st[1].chain); hauls = Math.max(hauls, t.st[0].best, t.st[1].best);
    if (gm % 4 === 0) non++;
  }
  ok('600 bot games end (' + long + ' by the turn cap) · ' + (turns / 600).toFixed(1) + ' turns/game · ' + (quanN / 600).toFixed(2) + ' quan captured/game · ' + (fills / 600).toFixed(2) + ' refills/game · ' + (loans / 600).toFixed(2) + ' stones borrowed/game · longest chain ' + chains + ' · biggest haul ' + hauls + ' · ' + non + ' with quan non');
  ok('seat fairness (wins seat 0 / seat 1 / draws) ' + wins.join('/') + ' · first mover won ' + first + '/600'); }

// the bot plays sensibly: it beats a random mover
{ let smart = 0, draws = 0;
  for (let gm = 0; gm < 200; gm++) {
    const s = room(); let guard = 0;
    while (s.phase === 'play' && guard++ < 5000) {
      const who = G.needed(s);
      if (!who.length) { G.tick(s, G.due(s)[0]); continue; }
      let m = G.botMove(s, who[0]);
      if (who[0] === 'B') { const l = G._t.legal(s, 1); m = { type: 'sow', pit: l[Math.floor(Math.random() * l.length)], dir: Math.random() < 0.5 ? 1 : -1 }; }
      assert.ifError(G.act(s, who[0], m));
    }
    if (s.winner === 'A') smart++; if (!s.winner) draws++;
  }
  assert(smart > 140, 'smart bot won only ' + smart); ok('the bot beats a random mover ' + smart + '/200 (' + draws + ' draws)'); }

// the view replays: a sow's steps replayed on `before` give the final board
{ const s = room(); setTurn(s, 0); G.act(s, 'A', { type: 'sow', pit: 1, dir: 1 }); const v = G.view(s, 'A'), L = v.last;
  const d = L.before.d.slice(), q = L.before.q.slice(); let hand = 0;
  L.steps.forEach(x => { if (x.k === 'pick') { hand = d[x.p]; d[x.p] = 0; } else if (x.k === 'drop') { d[x.p]++; hand--; } else if (x.k === 'cap') { d[x.p] = 0; q[x.p] = 0; } });
  assert.deepStrictEqual(d, v.d); assert.deepStrictEqual(q, v.q); assert.strictEqual(hand, 0); assert(L.dur > 1000 && L.steps.every((x, i) => !i || x.t >= L.steps[i - 1].t)); }
ok('replaying a sow\'s timed steps on the board before gives the board after (the UI animation is exact)');
