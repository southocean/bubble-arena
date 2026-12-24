// node test/bayla-sim.js — Bảy Lá engine: the deck, the deal, Rút / Dừng, cháy, Phao Cứu, Đóng Băng, Lật Ba (and actions held
// during it), Bảy Lá, scoring, the goal and ties, clocks, leaving, card conservation, and hundreds of bot games that all end
const E = require('../games/phao/engine.js');
const G = require('../games/bayla/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K', 'L', 'M', 'N'];
function room(n, o) {
  // E.claim still caps 'bayla' at 8 (games/phao/engine.js has no entry for it yet): claim as a 12-seat game, then switch
  const s = E.newRoom(); s.gameId = 'bayla'; s.blOpts = Object.assign({ war: 0 }, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
// let beats play out until somebody has to act (or the round / game is over)
function settle(s) { let k = 0; while (s.phase === 'play' && !G.needed(s).length && s.bl.deadline && k++ < 500) G.tick(s, s.bl.deadline); }
const N = (v, id) => ({ id: id == null ? 1000 + Math.floor(Math.random() * 1e6) : id, k: 'n', v });
const C = (k, v) => ({ id: 2000 + Math.floor(Math.random() * 1e6), k, v: v || 0 });
// stack the deck: the first card listed is drawn first
function stack(s, cards) { s.bl.deck = s.bl.deck.concat(cards.slice().reverse()); }
// a fresh round with a stacked deal (cards dealt in order[0], order[1], …), settled to the first turn
function fresh(n, deal, more, o) {
  const s = room(n, o); s.bl.forced = []; s.bl.beat = null;
  // restart the round cleanly with our deck on top
  s.bl.round = 0; s.bl.deck = s.bl.deck.filter(c => false); s.bl.disc = G.newDeck();
  stack(s, deal.concat(more || []));
  s.bl.dealer = s.players.length - 2; s.bl.pendingAct = null; // the deal starts with A
  s.bl.round = 0; s.events = [];
  restart(s);
  settle(s); return s;
}
function restart(s) { // newRound is private: end the current round by readying through a fake 'round' stage
  s.bl.stage = 'round'; s.bl.ready = []; s.bl.rows = {}; s.players.forEach(p => { s.bl.rows[p.name] = { nums: [], mods: [], save: null, ice: null, bust: null, st: 'in', held: [], seven: false }; });
  s.players.forEach(p => act(s, p.name, { type: 'ready' })); G.tick(s, s.bl.deadline);
}
const row = (s, n) => s.bl.rows[n];
const nums = (s, n) => row(s, n).nums.map(c => c.v);
// after a round the rows stay on screen while their cards are already in the discard pile
function count(s) {
  const g = s.bl; let n = g.deck.length + g.disc.length + g.used.length + (g.pendingAct ? 1 : 0) + (g.aim ? 1 : 0);
  if (g.stage !== 'round' && g.stage !== 'end') Object.keys(g.rows).forEach(k => { const r = g.rows[k]; n += r.nums.length + r.mods.length + r.held.length + (r.save ? 1 : 0) + (r.ice ? 1 : 0) + (r.bust ? 1 : 0); });
  return n;
}

// the deck
{ const d = G.newDeck(); assert.strictEqual(d.length, 94);
  for (let v = 1; v <= 12; v++) assert.strictEqual(d.filter(c => c.k === 'n' && c.v === v).length, v);
  assert.strictEqual(d.filter(c => c.k === 'n' && c.v === 0).length, 1);
  assert.deepStrictEqual(d.filter(c => c.k === 'p').map(c => c.v).sort((a, b) => a - b), [2, 4, 6, 8, 10]);
  assert.strictEqual(d.filter(c => c.k === 'x').length, 1);
  ['f', 't', 's'].forEach(k => assert.strictEqual(d.filter(c => c.k === k).length, 3));
  assert.strictEqual(new Set(d.map(c => c.id)).size, 94); }
ok('94 cards: N copies of N (1–12), one 0, +2..+10, one ×2, three each of Đóng Băng / Lật Ba / Phao Cứu');

// scoring
{ const r = { nums: [N(3), N(5), N(12)], mods: [], st: 'stay' }; assert.strictEqual(G.ptsOf(r), 20);
  r.mods = [C('x', 2)]; assert.strictEqual(G.ptsOf(r), 40);
  r.mods.push(C('p', 4), C('p', 10)); assert.strictEqual(G.ptsOf(r), 54);
  r.seven = true; assert.strictEqual(G.ptsOf(r), 69);
  r.st = 'bust'; assert.strictEqual(G.ptsOf(r), 0); }
ok('score = numbers, ×2 (numbers only), + Xu, + 15 for Bảy Lá; cháy = 0');

// players
{ const s1 = E.newRoom(); s1.gameId = 'bayla'; E.claim(s1, 'c0', 'A'); assert(G.start(s1));
  const s12 = room(12); assert.strictEqual(s12.players.length, 12); }
ok('2–12 players; one alone cannot start');

// the deal: one card each from the seat after the dealer, then A's turn
{ const s = fresh(3, [N(5), N(7), N(9)]);
  assert.deepStrictEqual(nums(s, 'A'), [5]); assert.deepStrictEqual(nums(s, 'B'), [7]); assert.deepStrictEqual(nums(s, 'C'), [9]);
  assert.strictEqual(s.bl.stage, 'turn'); assert.strictEqual(s.bl.cur, 'A'); assert.deepStrictEqual(G.needed(s), ['A']);
  assert(G.act(s, 'B', { type: 'hit' })); }
ok('the deal: one face-up card each in seat order, then the first seat plays; nobody else may move');

// Rút / Dừng and the turn going round; a duplicate busts
{ const s = fresh(3, [N(5), N(7), N(9)], [N(3), N(7), N(1), N(5)]);
  act(s, 'A', { type: 'hit' }); assert.strictEqual(s.bl.stage, 'beat'); assert(G.act(s, 'A', { type: 'hit' })); settle(s);
  assert.deepStrictEqual(nums(s, 'A'), [5, 3]); assert.strictEqual(s.bl.cur, 'B');
  act(s, 'B', { type: 'hit' }); settle(s); assert.strictEqual(row(s, 'B').st, 'bust'); assert.strictEqual(row(s, 'B').bust.v, 7); assert.strictEqual(G.view(s, 'B').players[1].pts, 0);
  assert.strictEqual(s.bl.cur, 'C'); act(s, 'C', { type: 'stay' }); settle(s); assert.strictEqual(row(s, 'C').st, 'stay');
  assert.strictEqual(s.bl.cur, 'A'); act(s, 'A', { type: 'hit' }); settle(s); assert.strictEqual(row(s, 'A').st, 'in'); assert.deepStrictEqual(nums(s, 'A'), [5, 3, 1]);
  assert.strictEqual(s.bl.cur, 'A'); // only A is still in
  act(s, 'A', { type: 'hit' }); settle(s); assert.strictEqual(row(s, 'A').st, 'bust');
  assert.strictEqual(s.bl.stage, 'round'); assert.deepStrictEqual(s.bl.hist[0].pts, { A: 0, B: 0, C: 9 }); assert.strictEqual(s.bl.total.C, 9); }
ok('Rút flips one card and the turn moves on; Dừng banks; a number you hold is cháy (0); the round ends when nobody is in');

// you cannot Dừng with no cards; the clock stays for you (or flips when you have none)
{ const s = fresh(3, [C('f'), N(7), N(9)], [], { turnSec: 10 });
  // A dealt Đóng Băng: picks a target among A, B, C
  assert.strictEqual(s.bl.stage, 'aim'); assert.strictEqual(s.bl.aim.by, 'A'); assert.deepStrictEqual(s.bl.aim.targets.sort(), ['A', 'B', 'C']);
  act(s, 'A', { type: 'aim', who: 'C' }); settle(s); assert.strictEqual(row(s, 'C').st, 'frozen'); assert.strictEqual(row(s, 'C').ice.k, 'f');
  // the deal carries on; C (frozen) is skipped; A has no card yet → must hit
  assert.strictEqual(s.bl.cur, 'A'); assert(G.act(s, 'A', { type: 'stay' }));
  stack(s, [N(4)]); G.tick(s, s.bl.deadline); settle(s); assert.deepStrictEqual(nums(s, 'A'), [4]);
  assert.strictEqual(s.bl.cur, 'B'); G.tick(s, s.bl.deadline); assert.strictEqual(row(s, 'B').st, 'stay'); }
ok('Đóng Băng in the deal: picked target banks; with no cards you must Rút; the turn clock Rút-s for an empty row, else Dừng');

// Phao Cứu: eats one duplicate (both go); a second one must be given to someone in without one
{ const s = fresh(3, [C('s'), N(7), N(9)], [N(4), N(2), N(3), N(4), C('s')]);
  assert(row(s, 'A').save); act(s, 'A', { type: 'hit' }); settle(s); act(s, 'B', { type: 'hit' }); settle(s); act(s, 'C', { type: 'hit' }); settle(s);
  const before = count(s); act(s, 'A', { type: 'hit' }); settle(s);
  assert.strictEqual(row(s, 'A').st, 'in'); assert.strictEqual(row(s, 'A').save, null); assert.deepStrictEqual(nums(s, 'A'), [4]); assert.strictEqual(count(s), before);
  act(s, 'B', { type: 'hit' }); settle(s); assert(row(s, 'B').save);
  stack(s, [C('s')]); act(s, 'C', { type: 'hit' }); settle(s); assert(row(s, 'C').save);
  stack(s, [C('s')]); act(s, 'A', { type: 'hit' }); settle(s); assert(row(s, 'A').save);
  stack(s, [C('s')]); act(s, 'B', { type: 'hit' }); settle(s); assert.strictEqual(s.bl.stage, 'turn'); // nobody can take it: it is discarded
  const s2 = fresh(3, [C('s'), N(7), N(9)], [C('s')]); act(s2, 'A', { type: 'hit' }); settle(s2);
  assert.strictEqual(s2.bl.stage, 'aim'); assert.deepStrictEqual(s2.bl.aim.targets.sort(), ['B', 'C']); assert(G.act(s2, 'A', { type: 'aim', who: 'A' }));
  act(s2, 'A', { type: 'aim', who: 'B' }); settle(s2); assert(row(s2, 'B').save); }
ok('Phao Cứu saves one duplicate and goes with it; one at a time; a second goes to someone in without one, or is discarded');

// Lật Ba: the target flips three; actions flipped meanwhile wait; a bust stops it
{ const s = fresh(3, [N(5), N(7), N(9)], [C('t'), N(1), C('f'), N(2), N(3)]);
  act(s, 'A', { type: 'hit' }); settle(s); assert.strictEqual(s.bl.stage, 'aim');
  act(s, 'A', { type: 'aim', who: 'B' }); settle(s);
  // B flipped 1, Đóng Băng (held), 2 → then picks a target for the held Đóng Băng
  assert.deepStrictEqual(nums(s, 'B'), [7, 1, 2]); assert.strictEqual(s.bl.stage, 'aim'); assert.strictEqual(s.bl.aim.by, 'B');
  act(s, 'B', { type: 'aim', who: 'C' }); settle(s); assert.strictEqual(row(s, 'C').st, 'frozen');
  assert.strictEqual(s.bl.cur, 'B'); // the turn goes on from A
  const s2 = fresh(3, [N(5), N(7), N(9)], [C('t'), N(7), N(3), N(4)]);
  act(s2, 'A', { type: 'hit' }); settle(s2); act(s2, 'A', { type: 'aim', who: 'B' }); settle(s2);
  assert.strictEqual(row(s2, 'B').st, 'bust'); assert.deepStrictEqual(nums(s2, 'B'), [7]); assert.strictEqual(s2.bl.deck[s2.bl.deck.length - 1].v, 3); // the rest of the three never flipped
  const s3 = fresh(3, [N(5), N(7), N(9)], [C('t'), N(1), C('t'), N(7)]);
  act(s3, 'A', { type: 'hit' }); settle(s3); act(s3, 'A', { type: 'aim', who: 'B' }); settle(s3);
  assert.strictEqual(row(s3, 'B').st, 'bust'); assert.strictEqual(row(s3, 'B').held.length, 0); assert.strictEqual(s3.bl.stage, 'turn'); }
ok('Lật Ba: three flips one by one; an action flipped meanwhile waits until the three are done; a bust ends it and drops the held cards');

// Bảy Lá: seven different numbers end the round at once, +15
{ const s = fresh(2, [N(0), N(1)], [N(2), N(3), N(4), N(5), N(6), N(8), N(9), N(10), N(12), N(11), N(7)]);
  for (let k = 0; k < 20; k++) { act(s, s.bl.cur, { type: 'hit' }); settle(s); if (s.bl.stage !== 'turn') break; }
  assert.strictEqual(row(s, 'A').st, 'seven'); assert.deepStrictEqual(nums(s, 'A'), [0, 2, 4, 6, 9, 12, 7]);
  assert.strictEqual(s.bl.hist[0].pts.A, 0 + 2 + 4 + 6 + 9 + 12 + 7 + 15); assert.strictEqual(s.bl.hist[0].pts.B, 1 + 3 + 5 + 8 + 10 + 11);
  assert.strictEqual(s.bl.hist[0].seven, 'A'); }
ok('Bảy Lá ends the round at once for everyone: +15 for the seven, the others bank what they hold');

// a Lật Ba that reaches seven ends the round mid-three
{ const s = fresh(2, [N(0), N(1)], [N(2), N(3), N(4), N(5), N(6), N(8), N(9), N(10), C('t'), N(12), N(11), N(7)]);
  for (let k = 0; k < 20 && s.bl.stage === 'turn'; k++) { act(s, s.bl.cur, { type: 'hit' }); settle(s); }
  assert.strictEqual(s.bl.stage, 'aim'); act(s, 'A', { type: 'aim', who: 'A' }); settle(s);
  assert.strictEqual(row(s, 'A').st, 'seven'); assert.strictEqual(nums(s, 'A').length, 7); assert.strictEqual(s.bl.stage, 'round'); }
ok('Bảy Lá during a Lật Ba ends the round immediately');

// the goal: first to 200 after a round; a tie at the top plays on
{ const s = fresh(3, [N(5), N(7), N(9)]); s.bl.total = { A: 195, B: 150, C: 100 };
  act(s, 'A', { type: 'stay' }); settle(s); act(s, 'B', { type: 'stay' }); settle(s); act(s, 'C', { type: 'stay' }); settle(s);
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'A'); assert.strictEqual(s.players[0].place, 1); assert.strictEqual(s.players[2].place, 3); }
{ const s = fresh(2, [N(5), N(5)]); s.bl.total = { A: 195, B: 195 };
  act(s, 'A', { type: 'stay' }); settle(s); act(s, 'B', { type: 'stay' }); settle(s);
  assert.strictEqual(s.phase, 'play'); assert.strictEqual(s.bl.stage, 'round'); act(s, 'A', { type: 'ready' }); assert.strictEqual(s.bl.stage, 'round'); act(s, 'B', { type: 'ready' }); assert.strictEqual(s.bl.stage, 'round', 'the last ✓ shows first (§5b)'); assert.deepStrictEqual(G.needed(s), []); assert.ok(G.view(s, 'A').allReady); G.tick(s, s.bl.deadline); assert.notStrictEqual(s.bl.stage, 'round'); }
{ const s = fresh(2, [N(5), N(6)], [], { goal: 100 }); s.bl.goal = 100; s.bl.total = { A: 96, B: 10 };
  act(s, 'A', { type: 'stay' }); settle(s); act(s, 'B', { type: 'stay' }); settle(s); assert.strictEqual(s.phase, 'over'); }
ok('the round that takes someone to the goal ends the game, highest total wins; a tie at the top plays one more round; goal option works');

// clocks: the round result waits for Vòng sau or its clock; aim clock picks for you
{ const s = fresh(2, [N(5), N(6)]); act(s, 'A', { type: 'stay' }); settle(s); act(s, 'B', { type: 'stay' }); settle(s);
  assert.strictEqual(s.bl.stage, 'round'); assert(s.bl.deadline); const r0 = s.bl.round; G.tick(s, s.bl.deadline); assert.strictEqual(s.bl.round, r0 + 1);
  const s2 = fresh(3, [C('t'), N(7), N(9)], [N(1), N(2), N(3)]); assert.strictEqual(s2.bl.stage, 'aim'); G.tick(s2, s2.bl.deadline); assert.notStrictEqual(s2.bl.stage, 'aim'); }
ok('the round waits for everyone\'s Vòng sau (or its clock); the aim clock picks a target');

// risk: what is left that busts you
{ const s = fresh(2, [N(12), N(1)]); stack(s, G.newDeck().slice(0, 40)); const v = G.view(s, 'A'); const rk = v.players[0].risk, d = s.bl.deck;
  assert.strictEqual(rk.dup, d.filter(c => c.k === 'n' && c.v === 12).length); assert.strictEqual(rk.size, d.length); assert.strictEqual(rk.pct, Math.round(100 * rk.dup / d.length));
  assert.strictEqual(v.players[1].risk.dup, d.filter(c => c.k === 'n' && c.v === 1).length);
  s.bl.deck = []; assert.strictEqual(G.view(s, 'A').players[0].risk.size, s.bl.disc.length); }
ok('the bust hint counts the number cards still in the deck that match your row');

// leaving: the seat banks and sits out; the turn moves on; alone → over
{ const s = fresh(3, [N(5), N(7), N(9)]); assert.ifError(G.kick(s, 'A')); settle(s); assert.strictEqual(row(s, 'A').st, 'stay'); assert.strictEqual(s.bl.cur, 'B');
  G.kick(s, 'B'); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'C'); }
ok('a player who leaves banks and sits out; the turn moves on; one left ends the game');

// the extra packs
{ assert.strictEqual(G.newDeck({ war: 1 }).length, 104); assert.strictEqual(G.newDeck({ war: 1, chaos: 1 }).length, 112);
  const r = { nums: [N(3), N(12)], mods: [C('x', 2), C('h', 2), C('m', 4)], st: 'stay' }; assert.strictEqual(G.ptsOf(r), 11); r.mods = [C('m', 10), C('m', 8)]; assert.strictEqual(G.ptsOf(r), 0); r.mods = [C('h', 2)]; assert.strictEqual(G.ptsOf(r), 7); }
ok('packs: 104 / 112 cards; ÷2 rounds down, Xu Âm never takes a row under 0');
{ const s = fresh(3, [N(5), N(7), N(9)], [C('r')]); act(s, 'A', { type: 'hit' }); settle(s);
  assert.strictEqual(s.bl.stage, 'aim'); assert.deepStrictEqual(s.bl.aim.targets.sort(), ['B', 'C']); assert(G.act(s, 'A', { type: 'aim', who: 'B' })); assert(G.act(s, 'A', { type: 'aim', who: 'B', cid: row(s, 'C').nums[0].id }));
  act(s, 'A', { type: 'aim', who: 'B', cid: row(s, 'B').nums[0].id }); settle(s); assert.deepStrictEqual(nums(s, 'A'), [5, 7]); assert.deepStrictEqual(nums(s, 'B'), []); assert.strictEqual(s.bl.cur, 'B'); assert(G.act(s, 'B', { type: 'stay' }));
  const s2 = fresh(3, [N(5), N(5), N(9)], [C('r')]); act(s2, 'A', { type: 'hit' }); settle(s2); assert.deepStrictEqual(nums(s2, 'A'), [5, 9]); // B's 5 cannot be stolen: one card left, taken at once
  const s3 = fresh(2, [N(1), N(9)], [N(2), N(8), N(3), N(7), N(4), N(12), N(5), N(11), N(6), N(10), C('r')]); for (let k = 0; k < 11; k++) { act(s3, s3.bl.cur, { type: 'hit' }); settle(s3); }
  assert.strictEqual(s3.bl.stage, 'aim'); act(s3, 'A', { type: 'aim', who: 'B', cid: row(s3, 'B').nums[0].id }); settle(s3); assert.strictEqual(row(s3, 'A').st, 'seven'); assert.strictEqual(s3.bl.stage, 'round'); assert.strictEqual(s3.bl.hist[0].pts.A, 1 + 2 + 3 + 4 + 5 + 6 + 9 + 15); }
ok('Trộm: a card of your choice, never a number you hold; a stolen seventh number is Bảy Lá');
{ const s = fresh(3, [N(5), N(7), N(9)], [C('m', 8), C('b'), N(1)]); act(s, 'A', { type: 'hit' }); settle(s); assert.deepStrictEqual(s.bl.aim.targets.sort(), ['B', 'C']); act(s, 'A', { type: 'aim', who: 'B' }); settle(s);
  assert.strictEqual(G.ptsOf(row(s, 'B')), 0); act(s, 'B', { type: 'hit' }); settle(s); act(s, 'B', { type: 'aim', who: 'B', cid: row(s, 'B').mods[0].id }); settle(s); assert.strictEqual(G.ptsOf(row(s, 'B')), 7); }
{ const alone = (k, v) => { const s = fresh(2, [N(12), N(7)], [N(1)]); act(s, 'A', { type: 'hit' }); settle(s); act(s, 'B', { type: 'stay' }); settle(s); stack(s, [C(k, v)]); act(s, 'A', { type: 'hit' }); settle(s); return s; };
  [['q'], ['b'], ['m', 10], ['h'], ['w'], ['r'], ['a']].forEach(x => { const s = alone(x[0], x[1]); assert.strictEqual(s.bl.stage, 'turn', x[0]); assert.strictEqual(G.ptsOf(row(s, 'A')), 13, x[0] + ' alone changes nothing'); }); }
{ const s = fresh(2, [N(12), N(1)], [C('w')]); act(s, 'A', { type: 'hit' }); settle(s); assert.strictEqual(s.bl.stage, 'aim'); act(s, 'A', { type: 'aim', who: 'A' }); settle(s); assert.deepStrictEqual(nums(s, 'A'), [12]); }
ok('alone at the table no attack card hurts you; Đổi Hàng can be declined');
ok('Xu Âm goes to someone else; Đập can clear it off your own row');
{ const s = fresh(3, [N(5), N(7), N(9)], [C('w')]); act(s, 'A', { type: 'hit' }); settle(s); act(s, 'A', { type: 'aim', who: 'C' }); settle(s); assert.deepStrictEqual([nums(s, 'A'), nums(s, 'C')], [[9], [5]]);
  const q = fresh(3, [N(5), N(7), N(9)], [N(3), C('q')]); act(q, 'A', { type: 'hit' }); settle(q); act(q, 'B', { type: 'hit' }); settle(q); assert.deepStrictEqual([nums(q, 'A'), nums(q, 'B'), nums(q, 'C')], [[3], [], []]);
  const a = fresh(3, [N(5), N(2), N(9)], [C('a')]); act(a, 'A', { type: 'hit' }); settle(a); assert.deepStrictEqual(['A', 'B', 'C'].map(n => G.ptsOf(row(a, n))), [10, 0, 6]);
  const o = fresh(3, [N(5), N(7), N(9)], [C('o'), N(7)]); act(o, 'A', { type: 'hit' }); settle(o); act(o, 'A', { type: 'aim', who: 'B' }); settle(o); act(o, 'B', { type: 'hit' }); settle(o); assert.deepStrictEqual(['A', 'B', 'C'].map(n => row(o, n).st), ['bust', 'bust', 'in']); assert.strictEqual(row(o, 'A').sunk, 'B');
  const o2 = fresh(3, [N(5), N(7), N(9)], [C('o'), N(1), N(2), N(7)]); act(o2, 'A', { type: 'hit' }); settle(o2); act(o2, 'A', { type: 'aim', who: 'B' }); settle(o2); act(o2, 'B', { type: 'hit' }); settle(o2); act(o2, 'C', { type: 'hit' }); settle(o2); act(o2, 'A', { type: 'stay' }); settle(o2); act(o2, 'B', { type: 'hit' }); settle(o2); assert.strictEqual(row(o2, 'B').st, 'bust'); assert.strictEqual(row(o2, 'A').st, 'stay'); }
ok('Đổi Hàng, Động Đất, Thu Thuế, Chung Thuyền (banking gets you off the boat)');

// bots: hundreds of games, 2–12 players, cards conserved, seat fairness
{ const wins = {}, seatWins = new Array(12).fill(0), seatGames = new Array(12).fill(0); let rounds = 0, sevens = 0, busts = 0, flips = 0, maxR = 0, saves = 0;
  const GAMES = 600;
  for (let gm = 0; gm < GAMES; gm++) {
    const n = 2 + (gm % 11), SIZE = [94, 104, 102, 112][gm % 4], s = room(n, { war: gm % 2, chaos: gm % 4 > 1 ? 1 : 0, goal: gm % 5 === 0 ? 100 : 200, turnSec: gm % 3 ? 15 : 0 });
    let guard = 0;
    while (s.phase === 'play' && guard++ < 20000) {
      assert.strictEqual(count(s), SIZE, 'cards lost: game ' + gm + ' stage ' + s.bl.stage);
      const who = G.needed(s);
      if (!who.length || (Math.random() < 0.01 && s.bl.deadline)) { if (s.bl.deadline) G.tick(s, s.bl.deadline); else assert.fail('stuck with no deadline: ' + s.bl.stage); continue; }
      const nm = who[Math.floor(Math.random() * who.length)], m = G.botMove(s, nm);
      assert(m, 'bot has no move: ' + s.bl.stage + ' ' + nm);
      assert.ifError(G.act(s, nm, m, Date.now()));
      const v = G.view(s, nm); assert(v.players.every(p => p.nums.length <= 7));
    }
    assert.strictEqual(s.phase, 'over', 'game ' + gm + ' did not end');
    const g = s.bl, w = s.winner; assert(g.total[w] >= g.goal); assert(s.players.every(p => p.name === w || g.total[p.name] < g.total[w]));
    s.players.forEach((p, i) => { seatGames[i] += 1 / n; if (p.name === w) seatWins[i]++; }); // fair share = 1/n per game
    rounds += g.round; maxR = Math.max(maxR, g.round); g.hist.forEach(h => { if (h.seven) sevens++; busts += h.busts.length; });
    Object.values(g.stats).forEach(x => { flips += x.flips; saves += x.saves; });
    // every round's points add up to the totals
    s.players.forEach(p => assert.strictEqual(g.hist.reduce((a, h) => a + h.pts[p.name], 0), g.total[p.name]));
  }
  ok(GAMES + ' bot games end · ' + (rounds / GAMES).toFixed(1) + ' rounds/game (max ' + maxR + ') · ' + sevens + ' Bảy Lá · ' + busts + ' cháy · ' + saves + ' saved · ' + (flips / rounds).toFixed(1) + ' flips/round · no card lost with any mix of packs');
  console.log('   seat fairness (wins ÷ fair share; 1.00 = fair; the first seat deals first in round 1 only, the dealer rotates): ' + seatWins.map((w, i) => i + ':' + (seatGames[i] ? (w / seatGames[i]).toFixed(2) : '-')).join(' '));
}
// bot nerve: how often bots bust vs bank, 4 players
{ let bust = 0, bank = 0, pts = 0, ends = 0;
  for (let gm = 0; gm < 150; gm++) { const s = room(4); let guard = 0;
    while (s.phase === 'play' && guard++ < 20000) { const who = G.needed(s); if (!who.length) { G.tick(s, s.bl.deadline); continue; } act(s, who[0], G.botMove(s, who[0])); }
    s.bl.hist.forEach(h => Object.keys(h.pts).forEach(n => { if (h.busts.indexOf(n) >= 0) bust++; else { bank++; pts += h.pts[n]; } })); ends++; }
  ok('4 bots: ' + (100 * bust / (bust + bank)).toFixed(0) + '% of rows cháy, a banked row averages ' + (pts / bank).toFixed(1) + ' points'); }
