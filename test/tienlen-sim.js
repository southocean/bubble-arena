// node test/tienlen-sim.js — Tiến Lên engine: plays, beating, chặt, first lead, cóng, thối, tới trắng, random games
const E = require('../games/phao/engine.js');
const T = require('../games/tienlen/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const H = s => s.split(' ');
const k = s => T.kindOf(H(s));

assert.strictEqual(k('5s').kind, 'single');
assert.strictEqual(k('9s 9h').kind, 'pair');
assert.strictEqual(k('9s 9h 9d').kind, 'triple');
assert.strictEqual(k('9s 9h 9d 9c').kind, 'quad');
assert.strictEqual(k('3s 4h 5d').kind, 'straight');
assert.strictEqual(k('Qs Kh Ad').kind, 'straight', 'Q-K-A');
assert.strictEqual(k('Ks As 2d'), null, 'no 2 in a straight');
assert.strictEqual(k('As 2d 3c'), null, 'no wrap');
assert.strictEqual(k('3s 3h 4d 4c 5s 5h').kind, 'pairs');
assert.strictEqual(k('3s 3h 4d 4c'), null, 'two pairs in a row is nothing');
assert.strictEqual(k('Ks Kh As Ah 2s 2h'), null, 'no 2 in đôi thông');
assert(T.beats(k('9h'), k('Ts')) && !T.beats(k('9s'), k('9c')) === false, 'suits break ties');
assert(T.beats(k('9s'), k('9h')) && !T.beats(k('9h'), k('9s')), '♥ beats ♠');
assert(T.beats(k('As'), k('2s')), 'heo beats A');
assert(!T.beats(k('3s 4h 5d'), k('6s 7h 8d 9c')), 'straights must be the same length');
assert(T.beats(k('3s 4h 5d'), k('3c 4c 5h')), 'same straight, higher top suit');
assert(T.beats(k('2h'), k('3s 3h 4d 4c 5s 5h')), '3 đôi thông chặt heo');
assert(!T.beats(k('2s 2h'), k('3s 3h 4d 4c 5s 5h')), '3 đôi thông do not cut a pair of 2s');
assert(T.beats(k('2s 2h'), k('7s 7h 7d 7c')), 'tứ quý chặt đôi heo');
assert(T.beats(k('3s 3h 4d 4c 5s 5h'), k('7s 7h 7d 7c')), 'tứ quý chặt 3 đôi thông');
assert(T.beats(k('7s 7h 7d 7c'), k('3s 3h 4d 4c 5s 5h 6s 6h')), '4 đôi thông chặt tứ quý');
assert(!T.beats(k('7s 7h 7d 7c'), k('3s 3h 4d 4c 5s 5h')), '3 đôi thông do not cut tứ quý');
assert(T.beats(k('3s 3h 4d 4c 5s 5h'), k('6s 6h 7d 7c 8s 8h')), 'higher 3 đôi thông');
assert(!T.beats(k('9s'), k('3s 3h 4d 4c 5s 5h')), 'đôi thông do not beat a plain single');
assert.strictEqual(T.toiTrang(H('2s 2h 2d 2c 3s 5h 7d 9c Js Kh 4s 6s 8s')), 'Tứ quý heo');
assert.strictEqual(T.toiTrang(H('3s 4h 5d 6c 7s 8h 9d Tc Js Qh Kd Ac 3h')), 'Sảnh rồng');
assert.strictEqual(T.toiTrang(H('3s 3h 5d 5c 7s 7h 9d 9c Js Jh Kd Kc 2s')), '6 đôi');
assert.strictEqual(T.toiTrang(H('3s 3h 4d 4c 5s 5h 6d 6c 7s 7h 9d Jc 2s')), '5 đôi thông');
assert.strictEqual(T.toiTrang(H('3s 3h 4d 4c 5s 6h 7d 8c 9s Th Jd Qc 2s')), null);
ok('plays, beating, chặt, tới trắng');

function room(n) {
  const s = E.newRoom(); s.gameId = 'tienlen';
  for (let i = 0; i < n; i++) E.claim(s, 'c' + i, 'ABCD'[i]);
  return s;
}
function setHands(s, hands, lead, must) {
  const t = s.tn;
  s.players.forEach((p, i) => { p.hand = T.sortHand(H(hands[i])); p.played = 0; p.out = 0; p.net = 0; p.chips = 0; p.parts = {}; p.cong = false; });
  t.trick = null; t.passed = []; t.pile = []; t.finished = []; t.result = null; t.nextAt = null; t.chop = null;
  t.mustCard = must || null; t.turn = lead; t.lead = lead; t.deadline = Date.now() + 30000;
}

// first hand: the 3♠ holder leads and must use it
{
  let s; do { s = room(4); T.start(s); } while (s.tn.nextAt);
  const lead = s.players[s.tn.turn];
  assert(lead.hand.indexOf('3s') >= 0, '3♠ holder leads');
  assert.strictEqual(s.tn.mustCard, '3s');
  const other = lead.hand.find(c => c !== '3s');
  assert(/3♠/.test(T.act(s, lead.name, { type: 'play', cards: [other] })), 'must play 3♠');
  assert.ifError(T.act(s, lead.name, { type: 'play', cards: ['3s'] }));
  assert.strictEqual(s.tn.mustCard, null);
  ok('first lead uses 3♠');
}

// passing takes you out of the round; the last player standing leads the next round
{
  const s = room(3); T.start(s);
  setHands(s, ['3s 5h 9d Kc', '4s 6h Td Ac', '7s 8h Jd 2c'], 0);
  const now = Date.now();
  assert.ifError(T.act(s, 'A', { type: 'play', cards: ['3s'] }, now));
  assert.strictEqual(s.players[s.tn.turn].name, 'B', 'counter-clockwise: next seat');
  assert.ifError(T.act(s, 'B', { type: 'pass' }, now));
  assert.ifError(T.act(s, 'C', { type: 'play', cards: ['7s'] }, now));
  assert.strictEqual(s.players[s.tn.turn].name, 'A', 'B passed: skipped');
  assert.ifError(T.act(s, 'A', { type: 'play', cards: ['9d'] }, now));
  assert.strictEqual(s.players[s.tn.turn].name, 'C', 'B still out of the round');
  assert.ifError(T.act(s, 'C', { type: 'pass' }, now));
  assert.strictEqual(s.tn.trick, null, 'round over');
  assert.strictEqual(s.players[s.tn.turn].name, 'A', 'A leads');
  assert(/phải đánh/.test(T.act(s, 'A', { type: 'pass' }, now)), 'leader cannot pass');
  ok('pass sits out the round, winner leads');
}

// chặt heo pays on the spot; chặt chồng moves the whole bill
{
  const s = room(3); T.start(s);
  setHands(s, ['2h 9s', '3s 3h 4d 4c 5s 5h Kd', '7s 7h 7d 7c Jd'], 0);
  const now = Date.now();
  assert.ifError(T.act(s, 'A', { type: 'play', cards: ['2h'] }, now));
  assert.ifError(T.act(s, 'B', { type: 'play', cards: H('3s 3h 4d 4c 5s 5h') }, now));
  assert.deepStrictEqual(s.players.map(p => p.chips), [-T.PAY.heoRed, T.PAY.heoRed, 0], 'red heo cut');
  assert.ifError(T.act(s, 'C', { type: 'play', cards: H('7s 7h 7d 7c') }, now));
  assert.deepStrictEqual(s.players.map(p => p.chips), [-T.PAY.heoRed, T.PAY.heoRed - T.PAY.heoRed - T.PAY.bomb, T.PAY.heoRed + T.PAY.bomb], 'chặt chồng');
  assert.strictEqual(s.players.reduce((a, p) => a + p.chips, 0), 0);
  ok('chặt heo + chặt chồng');
}

// going out: places, cóng, thối heo
{
  const s = room(4); T.start(s);
  setHands(s, ['3s', '4s 2h', '5s 6s', '7s 8s'], 0);
  const now = Date.now();
  assert.ifError(T.act(s, 'A', { type: 'play', cards: ['3s'] }, now));
  // A went out first; C and D never played: cóng. B played? no. All three cóng → hand ends
  assert(s.tn.result, 'hand over');
  const r = s.tn.result;
  assert.strictEqual(r.winner, 'A');
  assert(r.rows.filter(x => x.cong).length === 3, 'three cóng');
  assert.strictEqual(s.players[0].chips, 3 * T.PAY.cong, 'cóng pays 4 each');
  assert.strictEqual(s.players.reduce((a, p) => a + p.chips, 0), 0);
  ok('cóng');
}
{
  const s = room(3); T.start(s);
  setHands(s, ['3s 4h', '9s 2h 2s', '5s Td'], 0);
  const now = Date.now();
  T.act(s, 'A', { type: 'play', cards: ['3s'] }, now);
  T.act(s, 'B', { type: 'play', cards: ['9s'] }, now);
  T.act(s, 'C', { type: 'play', cards: ['Td'] }, now);
  T.act(s, 'A', { type: 'pass' }, now);
  T.act(s, 'B', { type: 'pass' }, now);
  // C leads 5s, A plays 4h? lower, pass; ...
  assert.strictEqual(s.players[s.tn.turn].name, 'C');
  T.act(s, 'C', { type: 'play', cards: ['5s'] }, now);
  assert(s.players[2].out === 1, 'C nhất');
  // A: 4h can't beat 5s, so A passes by itself (no button); B beats with 2s
  assert.strictEqual(s.players[s.tn.turn].name, 'B', 'A auto-passed');
  assert(s.events.some(e => e.type === 'pass' && e.by === 'A' && e.auto), 'auto pass event');
  T.act(s, 'B', { type: 'play', cards: ['2s'] }, now);
  // round: C out, A passed → B leads again
  assert.strictEqual(s.players[s.tn.turn].name, 'B');
  T.act(s, 'B', { type: 'play', cards: ['2h'] }, now);
  const r = s.tn.result;
  assert(r && r.winner === 'C', 'C wins');
  assert.deepStrictEqual(r.rows.map(x => x.name), ['C', 'A', 'B'], 'B went out on a 2: bét');
  assert(r.rows[2].heo, 'về bằng heo flagged');
  assert.strictEqual(s.players.reduce((a, p) => a + p.chips, 0), 0);
  ok('places in order of going out');
}
{
  const s = room(2); T.start(s);
  setHands(s, ['3s', '4s 2h 2d'], 0);
  T.act(s, 'A', { type: 'play', cards: ['3s'] }, Date.now());
  const r = s.tn.result;
  // B never played: cóng (4) instead of the place payment; still thối for the 2s
  assert.strictEqual(r.rows[1].thoi, 2 * T.PAY.heoRed);
  assert.strictEqual(s.players[0].chips, T.PAY.cong + 2 * T.PAY.heoRed);
  ok('thối heo');
}

// về bằng heo: going out on a 2 ranks you bét, the rest play on
{
  const s = room(3); T.start(s);
  setHands(s, ['2h', '5s 9h', '6s 7d Kc'], 0);
  const now = Date.now();
  assert.ifError(T.act(s, 'A', { type: 'play', cards: ['2h'] }, now));
  assert(!s.tn.result, 'hand goes on');
  assert(s.players[0].heoOut && !s.players[0].out, 'A out on heo, not placed');
  assert(T.view(s, 'B', now).players[0].heoOut);
  // B and C can't beat a 2: both pass by themselves, B leads (the next one holding cards)
  assert.strictEqual(s.tn.trick, null);
  assert.strictEqual(s.players[s.tn.turn].name, 'B');
  T.act(s, 'B', { type: 'play', cards: ['5s'] }, now);
  T.act(s, 'C', { type: 'play', cards: ['6s'] }, now);
  T.act(s, 'B', { type: 'play', cards: ['9h'] }, now); // B out: nhất
  const r = s.tn.result;
  assert(r && r.winner === 'B');
  assert.deepStrictEqual(r.rows.map(x => x.name), ['B', 'C', 'A']);
  assert.strictEqual(s.players.reduce((a, p) => a + p.chips, 0), 0);
  ok('về bằng heo = bét');
}
{ // two players: going out on a heo hands the win to the other
  const s = room(2); T.start(s);
  setHands(s, ['3s 2s', '9h Kd'], 0);
  const now = Date.now();
  T.act(s, 'A', { type: 'play', cards: ['3s'] }, now);
  T.act(s, 'B', { type: 'play', cards: ['9h'] }, now);
  T.act(s, 'A', { type: 'play', cards: ['2s'] }, now);
  assert(s.tn.result && s.tn.result.winner === 'B', 'B wins');
  ok('về bằng heo, two players');
}
// auto bỏ lượt: a pair on the table and one card left
{
  const s = room(3); T.start(s);
  setHands(s, ['8s 8h 3c', 'Ks', '9s 9h 4d'], 0);
  const now = Date.now();
  T.act(s, 'A', { type: 'play', cards: ['8s', '8h'] }, now);
  assert.strictEqual(s.players[s.tn.turn].name, 'C', 'B (one card) skipped');
  assert(s.tn.passed.indexOf('B') >= 0);
  T.act(s, 'C', { type: 'play', cards: ['9s', '9h'] }, now);
  // A holds 3c only: can't beat a pair; B already out of the round → C leads
  assert.strictEqual(s.tn.trick, null, 'round over');
  assert.strictEqual(s.players[s.tn.turn].name, 'C');
  ok('auto bỏ lượt');
}
// the bot keeps its 2 rather than go out on it
{
  const s = room(2); T.start(s);
  setHands(s, ['5s', '2s'], 0);
  T.act(s, 'A', { type: 'play', cards: ['5s'] }, Date.now());
  assert(s.tn.result && s.tn.result.winner === 'A');
  const s2 = room(3); T.start(s2);
  setHands(s2, ['5s 6h', '2s', '9c Jd'], 0);
  T.act(s2, 'A', { type: 'play', cards: ['5s'] }, Date.now());
  assert.deepStrictEqual(T.botMove(s2, 'B'), { type: 'pass' }, 'bot passes instead of going out on heo');
  ok('bot avoids về bằng heo');
}

// random games: zero-sum, cards conserved, every game ends, host can end
let lastSeq = 0, hands = 0, chops = 0, outs = 0, toi = 0, cong = 0;
for (let g = 0; g < 400; g++) {
  const n = 2 + (g % 3), s = room(n); s.tnOpts = { hands: 4 };
  assert.ifError(T.start(s));
  let t = Date.now(), guard = 0;
  while (s.phase === 'play' && guard++ < 20000) {
    const need = T.needed(s);
    if (need.length && !s.tn.nextAt) {
      const m = T.botMove(s, need[0]);
      assert(m, 'bot has a move');
      const err = T.act(s, need[0], m, t);
      assert.ifError(err);
      chops += s.events.filter(e => e.type === 'chop' && e.seq > lastSeq).length; lastSeq = s.seq; // auto-passes can follow a chặt in the same act
      if (!s.tn.nextAt) {
        const total = s.players.reduce((a, p) => a + p.hand.length, 0);
        assert(total <= n * 13);
      }
    } else if (s.tn.nextAt) {
      if (s.tn.result.how === 'toitrang') toi++;
      cong += s.tn.result.rows.filter(r => r.cong).length;
      hands++;
      if (g % 2) s.players.forEach(p => T.act(s, p.name, { type: 'ready' }, t)); else { t += 61000; T.tick(s, t); }
    } else { t += 31000; T.tick(s, t); }
    assert.strictEqual(s.players.reduce((a, p) => a + p.chips, 0), 0, 'zero-sum');
  }
  assert.strictEqual(s.phase, 'over', 'game ended');
  assert.strictEqual(s.tn.history.length, 5, 'history per hand');
  assert(s.tn.settle.every(x => x.amount > 0));
  outs++;
}
ok(outs + ' games, ' + hands + ' hands, ' + chops + ' chặt, ' + toi + ' tới trắng, ' + cong + ' cóng');

// unlimited hands: host ends between hands
{
  const s = room(3); T.start(s);
  let t = Date.now(), guard = 0;
  while (!s.tn.nextAt && guard++ < 2000) { const nd = T.needed(s); T.act(s, nd[0], T.botMove(s, nd[0]), t); }
  assert(s.tn.nextAt, 'hand over');
  assert(/chủ phòng/.test(T.act(s, 'B', { type: 'endgame' }, t)), 'only host');
  assert.ifError(T.act(s, 'A', { type: 'endgame' }, t));
  assert.strictEqual(s.phase, 'over');
  const v = T.view(s, 'A', t);
  assert(v.settle && v.history.length === 2);
  ok('host ends the game');
}
console.log('ALL OK');
