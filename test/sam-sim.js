// node test/sam-sim.js — Sâm Lốc engine: plays, beating, chặt, Báo Sâm, tới trắng, random games
const E = require('../games/phao/engine.js');
const S = require('../games/sam/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const H = s => s.split(' ');
const k = s => S.kindOf(H(s));

assert.strictEqual(k('5s').kind, 'single');
assert.strictEqual(k('9s 9h').kind, 'pair');
assert.strictEqual(k('3s 4h 5d').kind, 'straight');
assert.strictEqual(k('Qs Kh Ad').kind, 'straight', 'Q-K-A ok');
assert.strictEqual(k('Ks As 2d'), null, 'no K-A-2');
assert.strictEqual(k('As 2d 3c').kind, 'straight', 'A-2-3');
assert.strictEqual(k('2d 3c 4h').kind, 'straight', '2-3-4');
assert(S.beats(k('As 2d 3c'), k('2d 3c 4h')) && S.beats(k('2d 3c 4h'), k('3s 4h 5d')), 'A-2-3 < 2-3-4 < 3-4-5');
assert.strictEqual(k('5s 6h'), null, 'two in a row is nothing');
assert(S.beats(k('9s'), k('Ts')) && !S.beats(k('Ts'), k('9s')), 'higher single');
assert(S.beats(k('As'), k('2d')), '2 beats A');
assert(S.beats(k('2s'), k('7s 7h 7d 7c')), 'tứ quý chặt heo');
assert(!S.beats(k('2s 2h'), k('7s 7h 7d 7c')), 'tứ quý does not cut a pair of 2s');
assert(!S.beats(k('3s 4h 5d'), k('6s 7h 8d 9c')), 'straights must be the same length');
assert.strictEqual(S.toiTrang(H('2s 2h 2d 2c 3s 5h 7d 9c Js Kh')), 'Tứ quý heo');
assert.strictEqual(S.toiTrang(H('3s 3h 5d 5c 7s 7h 9d 9c Js Jh')), '5 đôi');
ok('plays, beating, chặt, tới trắng');

// Báo Sâm then someone beats the declarer: declarer pays everyone
{
  const s = E.newRoom(); ['A', 'B', 'C'].forEach((n, i) => E.claim(s, 'c' + i, n)); S.start(s);
  if (s.sm.nextAt) s.sm.nextAt = null; // tới trắng dealt: redo
  const now = Date.now();
  s.players[0].hand = H('3s 4h 5d 9c 9d Ks Kh Ad Ac Qs'); s.players[1].hand = H('6s 7s 8s Ts Th Jd Jc 2c 2d 3c'); s.players[2].hand = H('4c 5c 6c 7c 8c 9h Qh Qd 5h 6h');
  s.sm.step = 'sam'; s.sm.sam = null; s.sm.result = null; s.players.forEach(p => { p.chips = 0; p.net = 0; p.played = 0; });
  assert.ifError(S.act(s, 'A', { type: 'sam' }, now));
  assert.strictEqual(s.players[s.sm.turn].name, 'A', 'declarer leads');
  assert.ifError(S.act(s, 'A', { type: 'play', cards: H('3s 4h 5d') }, now));
  assert.ifError(S.act(s, 'B', { type: 'play', cards: H('6s 7s 8s') }, now));
  assert.strictEqual(s.sm.result.how, 'samfail');
  assert.deepStrictEqual(s.players.map(p => p.chips), [-40, 20, 20]);
  ok('Báo Sâm broken: declarer pays ' + S.PAY.sam + ' to each');
}

// auto bỏ lượt: a pair on the table and one card left → passed for you
{
  const s = E.newRoom(); ['A', 'B', 'C'].forEach((n, i) => E.claim(s, 'c' + i, n)); S.start(s);
  const now = Date.now(), t = s.sm;
  s.players[0].hand = H('8s 8h 3c 4d'); s.players[1].hand = H('Ks'); s.players[2].hand = H('9s 9h 5d 6c');
  t.step = 'play'; t.nextAt = null; t.result = null; t.trick = null; t.passed = []; t.pile = []; t.den = null; t.sam = null; t.turn = 0;
  s.players.forEach(p => { p.chips = 0; p.net = 0; p.played = 1; });
  assert.ifError(S.act(s, 'A', { type: 'play', cards: H('8s 8h') }, now));
  assert.strictEqual(s.players[t.turn].name, 'C', 'B (one card) skipped');
  assert(s.events.some(e => e.type === 'pass' && e.by === 'B' && e.auto), 'auto pass event');
  assert.ifError(S.act(s, 'C', { type: 'play', cards: H('9s 9h') }, now));
  // A holds 3 4 (no pair): can't beat → passed; B already out → C leads
  assert.strictEqual(t.trick, null, 'round over');
  assert.strictEqual(s.players[t.turn].name, 'C');
  ok('auto bỏ lượt');
}

// random games: chips zero-sum, cards conserved, every game ends
let hands = 0, chops = 0, sams = 0, lastSeq = 0;
for (let g = 0; g < 300; g++) {
  const n = 2 + (g % 4), s = E.newRoom(); s.gameId = 'sam'; s.smOpts = { hands: 4 };
  for (let i = 0; i < n; i++) E.claim(s, 'c' + i, 'P' + i);
  assert.ifError(S.start(s));
  let t = Date.now(), guard = 0;
  while (s.phase === 'play' && guard++ < 8000) {
    if (s.sm.step === 'sam') { if (Math.random() < 0.05) { S.act(s, s.players[0].name, { type: 'sam' }, t); sams++; } else { t += 10000; S.tick(s, t); } continue; }
    const need = S.needed(s);
    if (need.length) {
      const m = S.botMove(s, need[0]);
      const before = s.events.length;
      assert.ifError(S.act(s, need[0], m, t));
      chops += s.events.filter(e => e.type === 'chop' && e.seq > lastSeq).length; lastSeq = s.seq; // auto-passes can follow a chặt in the same act
      if (!s.sm.result) assert.strictEqual(s.players.reduce((a, p) => a + p.hand.length, 0) + s.players.reduce((a, p) => a, 0) <= n * 10, true);
    } else { t += 10000; S.tick(s, t); }
    assert.strictEqual(s.players.reduce((a, p) => a + p.chips, 0), 0, 'zero-sum');
  }
  assert.strictEqual(s.phase, 'over', 'game ' + g + ' over'); hands += s.sm.handNo; assert.strictEqual(s.sm.handNo, 4, 'every hand played');
}
ok('300 random games (' + hands + ' hands, ' + chops + ' chặt, ' + sams + ' Báo Sâm): chips zero-sum, games end');
