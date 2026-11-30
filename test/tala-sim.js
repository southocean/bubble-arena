// node test/tala-sim.js — Tá Lả / Phỏm engine: phỏm finding, eating and throwing rules, Ù, scoring, random games
const E = require('../games/phao/engine.js');
const T = require('../games/tala/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const H = s => s.split(' ');

// phỏm: sets of a rank, runs of a suit (A low, no K-A wrap)
assert(T.allMelds(H('7s 7h 7d')).length === 1);
assert(T.allMelds(H('As 2s 3s')).length === 1, 'A-2-3 run');
assert(T.allMelds(H('Qs Ks As')).length === 0, 'no wrap Q-K-A');
assert.strictEqual(T.allMelds(H('5c 5d 5h 5s')).length, 5, 'tứ + four sám');
const b = T.bestLay(H('7s 7h 7d 8s 9s Ts Kc Kd 2h'));
assert.strictEqual(b.pts, 13 + 13 + 2, 'best lay: 777 + 89T of spades (or 7s in run) leaves K K 2');
ok('phỏm finding + best lay');

// eating: only when it makes a phỏm; eaten cards must sit in different phỏm and cannot be thrown
const p = { hand: H('7s 7h 2c 9d Kd'), eaten: [] };
assert(T.canEat(p, '7d'), 'eat 7d with 7s 7h');
assert(!T.canEat(p, '8d'), 'no eat 8d');
p.hand = H('7s 7h 7d 2c 9d Kd'); p.eaten = ['7d'];
assert(!T.canThrow(p, '7d'), 'cannot throw the eaten card');
assert(!T.canThrow(p, '7s'), 'cannot break the eaten phỏm');
assert(T.canThrow(p, 'Kd'));
ok('eating and throwing rules');

// Ù: 10 cards, 9 in phỏm
assert(T.uCheck({ hand: H('As 2s 3s 5h 5d 5c 9c 9d 9s Kd'), eaten: [] }), 'Ù with one loose card');
assert(!T.uCheck({ hand: H('As 2s 3s 5h 5d 5c 9c 9d Ks Kd'), eaten: [] }));
ok('Ù');

// random games with bots: chips always sum to zero, every hand ends, game ends after N hands
let hands = 0, us = 0, eats = 0;
for (let g = 0; g < 200; g++) {
  const n = 2 + (g % 3), s = E.newRoom(); s.gameId = 'tala'; s.tlOpts = { hands: 4, turnSec: 30 };
  for (let i = 0; i < n; i++) E.claim(s, 'c' + i, 'P' + i);
  assert.ifError(T.start(s));
  let t = Date.now(), guard = 0;
  while (s.phase === 'play' && guard++ < 5000) {
    const need = T.needed(s);
    if (need.length) {
      const m = T.botMove(s, need[0]);
      assert.ifError(T.act(s, need[0], m, t));
      if (m.type === 'eat') eats++;
      if (m.type === 'u') us++;
      const total = s.players.reduce((a, p) => a + p.hand.length, 0) + s.tl.deck.length + s.players.reduce((a, p) => a + p.discards.length, 0);
      if (!s.tl.result) assert.strictEqual(total, 52, 'cards conserved');
    } else { t += 10000; T.tick(s, t); }
    assert.strictEqual(s.players.reduce((a, p) => a + p.chips, 0), 0, 'zero-sum');
    const r = s.tl && s.tl.result;
    if (r && r.order) { const first = r.rows.find(x => x.name === r.order[0]); assert.strictEqual(first.sent.length, 0, 'whoever lays first sends nothing (gửi only onto phỏm laid earlier)'); r.rows.forEach(x => x.sent.forEach(sd => assert(r.order.indexOf(sd.to) < r.order.indexOf(x.name), 'gửi onto an earlier phỏm'))); }
  }
  hands += s.tl.handNo;
  assert.strictEqual(s.phase, 'over', 'game ' + g + ' over');
  assert.strictEqual(s.tl.handNo, 4);
}
ok('200 random games (' + hands + ' hands, ' + eats + ' eats, ' + us + ' Ù): cards conserved, chips zero-sum, gửi in hạ order, games end');

// the 4th-round discard of the player before last is the chốt: worth 4
{
  const s = E.newRoom(); ['A', 'B'].forEach((n, i) => E.claim(s, 'c' + i, n)); T.start(s);
  assert.strictEqual(T.PAY.chot, 4);
  ok('chốt pays ' + T.PAY.chot);
}
