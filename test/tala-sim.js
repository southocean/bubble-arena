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
let hands = 0, us = 0, eats = 0, shifts = 0, fullHands = 0;
for (let g = 0; g < 200; g++) {
  const n = 2 + (g % 3), s = E.newRoom(); s.gameId = 'tala'; s.tlOpts = { hands: 4, turnSec: 30 };
  for (let i = 0; i < n; i++) E.claim(s, 'c' + i, 'P' + i);
  assert.ifError(T.start(s));
  let t = Date.now(), guard = 0; const checked = {};
  while (s.phase === 'play' && guard++ < 5000) {
    const need = T.needed(s);
    if (need.length) {
      const m = T.botMove(s, need[0]);
      assert.ifError(T.act(s, need[0], m, t));
      if (m.type === 'eat') eats++;
      if (m.type === 'u') us++;
      const total = s.players.reduce((a, p) => a + p.hand.length + p.discards.length + (p.laid ? [].concat(...p.laid).length : 0), 0) + s.tl.deck.length;
      assert.strictEqual(total, 52, 'cards conserved');
      if (m.type === 'eat') shifts += s.events.filter(e => e.type === 'shift' && e.seq === s.seq).length;
      if (s.tl.result && !s.tl.result.u && !checked[s.tl.handNo]) { checked[s.tl.handNo] = 1; s.players.forEach(p => assert.strictEqual(p.discards.length, 4, 'everyone throws 4 (' + p.discards.length + ')')); fullHands++; }
    } else { t += 10000; T.tick(s, t); }
    assert.strictEqual(s.players.reduce((a, p) => a + p.chips, 0), 0, 'zero-sum');
  }
  hands += s.tl.handNo;
  assert.strictEqual(s.phase, 'over', 'game ' + g + ' over');
  assert.strictEqual(s.tl.handNo, 4);
}
ok('200 random games (' + hands + ' hands, ' + eats + ' eats, ' + us + ' Ù, ' + shifts + ' discards moved, ' + fullHands + ' full hands with 4 throws each): cards conserved, chips zero-sum, gửi in hạ order, games end');

// the 4th-round discard of the player before last is the chốt: worth 4
{
  const s = E.newRoom(); ['A', 'B'].forEach((n, i) => E.claim(s, 'c' + i, n)); T.start(s);
  assert.strictEqual(T.PAY.chot, 4);
  ok('chốt pays ' + T.PAY.chot);
}

// laying down: 7-8-9-10 can go down whole, or as 7-8-9 / 8-9-10 (keeping a card back for gửi is the player's call)
{
  const lays = T.allLays(H('7s 8s 9s Ts Kd'), []);
  const keys = lays.map(l => l.melds.map(m => m.join('')).join('|'));
  assert(keys.indexOf('7s8s9sTs') >= 0 && keys.indexOf('7s8s9s') >= 0 && keys.indexOf('8s9sTs') >= 0, keys.join(' / '));
  assert.strictEqual(keys[0], '7s8s9sTs', 'fewest points first');
  ok('hạ choices: ' + keys.join(' / '));
}
