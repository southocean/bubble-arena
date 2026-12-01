// node test/poker-sim.js — checks the poker engine: hand ranking, side pots, raise rules, and many random games
const E = require('../games/phao/engine.js');
const P = require('../games/poker/engine.js')(E);
const G = require('../games/index.js')(E, P, require('../games/tala/engine.js')(E), require('../games/sam/engine.js')(E));
const assert = require('assert');
const ok = m => console.log('OK ' + m);

// ---- hand ranking ----
const r = cs => P.best(cs.split(' ')).score;
const order = [
  'As Ks Qs Js Ts 2d 3c', // royal flush
  '9h 8h 7h 6h 5h Ad Kc', // straight flush
  '7c 7d 7h 7s Kd 2c 3h', // quads
  'Kc Kd Kh 2s 2d 9c 8h', // full house
  'Ad 9d 7d 4d 2d Kc Qh', // flush
  'Tc 9d 8h 7s 6c 2d 2h', // straight
  '5c 4d 3h 2s Ac Kd 9h', // wheel (5-high straight)
  'Qc Qd Qh 9s 4c 2d 7h', // trips
  'Jc Jd 4h 4s Ac 9d 2h', // two pair, ace kicker
  'Jc Jd 4h 4s Kc 9d 2h', // two pair, king kicker
  'Ac Ad 9h 7s 4c 3d 2h', // pair
  'Ac Qd 9h 7s 4c 3d 2h'  // high card
];
for (let i = 1; i < order.length; i++) assert(r(order[i - 1]) > r(order[i]), order[i - 1] + ' should beat ' + order[i]);
assert.strictEqual(P.best('Ah Kh 2c 3d 4s 5h 9c'.split(' ')).cat, 4, 'wheel is a straight');
assert.strictEqual(r('As Ad Kc Qd Jh 3c 2s'), r('Ac Ah Kd Qs Jc 4h 2d'), 'same best five ties');
ok('hand ranking: 12 classes in order, wheel, ties');

// ---- a table we control ----
function table(names, stacks) {
  const s = E.newRoom(); s.gameId = 'poker';
  names.forEach((n, i) => E.claim(s, 'c' + i, n));
  G.start(s);
  s.players.forEach((p, i) => { p.chips = stacks[i]; });
  return s;
}
const total = s => s.players.reduce((a, p) => a + p.chips + p.total, 0) - s.players.reduce((a, p) => a + p.total, 0) + s.players.reduce((a, p) => a + p.total, 0);
const chips = s => s.players.reduce((a, p) => a + p.chips, 0) + s.players.reduce((a, p) => a + p.total, 0) - s.players.reduce((a, p) => a + (p.total - p.bet) * 0, 0);

// side pots: rig a hand. Short stack A (100) all-in, B and C cover; A has the best hand, C the second best.
{
  const s = E.newRoom(); s.gameId = 'poker';
  ['A', 'B', 'C'].forEach((n, i) => E.claim(s, 'c' + i, n));
  G.start(s);
  const pk = s.pk, now = Date.now();
  // reset the hand by hand: dealer A, sb B, bb C
  s.players.forEach(p => { p.hole = []; p.bet = 0; p.total = 0; p.folded = false; p.allin = false; p.acted = false; p.raiseOk = true; p.last = null; });
  s.players[0].chips = 100; s.players[1].chips = 300; s.players[2].chips = 300;
  pk.dealer = 0; pk.sbI = 1; pk.bbI = 2; pk.board = ['2c', '7d', '9h', 'Js', '3s']; pk.street = 'pre';
  s.players[0].hole = ['As', 'Ad']; s.players[1].hole = ['Kc', '4d']; s.players[2].hole = ['Kh', 'Kd'];
  pk.curBet = 0; pk.minRaise = 20; pk.deck = []; pk.toAct = 0;
  assert.ifError(P.act(s, 'A', { type: 'allin' }, now));         // A: 100
  assert.ifError(P.act(s, 'B', { type: 'raise', to: 300 }, now)); // B: all-in 300
  assert.ifError(P.act(s, 'C', { type: 'call' }, now));           // C: calls 300 (all-in)
  // everyone is all-in: the board runs out (already dealt in our rig → showdown at the river)
  pk.street = 'river'; pk.runAt = now; P.tick(s, now + 1);
  const res = pk.result.pots;
  assert.strictEqual(res.length, 2, 'main pot + side pot');
  assert.deepStrictEqual([res[0].amount, res[0].winners], [300, ['A']], 'A wins the main pot (100 × 3)');
  assert.deepStrictEqual([res[1].amount, res[1].winners], [400, ['C']], 'C (pair of kings) wins the side pot (200 × 2)');
  assert.deepStrictEqual(s.players.map(p => p.chips), [300, 0, 400]);
  ok('side pots: short all-in wins the main pot, the side pot goes to the best of the rest');
}

// min raise and the short all-in rule
{
  const s = table(['A', 'B', 'C'], [1000, 1000, 1000]);
  const pk = s.pk, now = Date.now(), turn = () => s.players[pk.toAct].name;
  const first = turn();
  assert.strictEqual(P.act(s, first, { type: 'raise', to: 30 }, now), 'Min raise to 40', 'raise must be at least the big blind more');
  assert.ifError(P.act(s, first, { type: 'raise', to: 60 }, now));
  const second = turn();
  assert.strictEqual(P.act(s, second, { type: 'raise', to: 80 }, now), 'Min raise to 100', 'raise must match the last raise size');
  assert.strictEqual(P.act(s, second, { type: 'check' }, now), 'You have to call 50 or fold'.replace('50', String(60 - s.players.find(p => p.name === second).bet)));
  ok('min raise = last raise size; no checking a bet');
}

// heads-up: dealer posts the small blind and acts first before the flop
{
  const s = table(['A', 'B'], [1000, 1000]);
  const pk = s.pk, d = s.players[pk.dealer];
  assert.strictEqual(s.players[pk.sbI], d, 'heads-up dealer is the small blind');
  assert.strictEqual(s.players[pk.toAct], d, 'and acts first preflop');
  ok('heads-up blinds and order');
}

// everyone folds to the big blind: uncontested, no cards shown
{
  const s = table(['A', 'B', 'C', 'D'], [1000, 1000, 1000, 1000]);
  const pk = s.pk, now = Date.now();
  while (pk.toAct >= 0 && !pk.result) P.act(s, s.players[pk.toAct].name, { type: 'fold' }, now);
  assert(pk.result.uncontested, 'uncontested');
  assert.strictEqual(pk.result.pots[0].winners[0], s.players[pk.bbI].name, 'big blind takes the blinds');
  assert(!G.view(s, null, now).players.some(p => p.hole), 'no cards revealed to the table');
  ok('fold to the big blind: uncontested pot, cards stay hidden');
}

// random games: chips are never created or lost, every game ends with one winner
let hands = 0;
for (let g = 0; g < 300; g++) {
  const n = 2 + (g % 7), names = Array.from({ length: n }, (_, i) => 'P' + i);
  const s = E.newRoom(); s.gameId = 'poker'; s.pkOpts = { stack: 500, speed: 'turbo' };
  names.forEach((nm, i) => E.claim(s, 'c' + i, nm));
  assert.ifError(G.start(s));
  const want = n * 500;
  let t = Date.now(), guard = 0;
  while (s.phase === 'play' && guard++ < 20000) {
    const need = G.needed(s);
    if (need.length) {
      const nm = need[0], v = G.view(s, nm, t), o = v.options, x = Math.random();
      if (!o) { // between hands: everyone taps Next hand (or the clock does it)
        assert(v.nextMs != null, 'only the Next hand gate waits on several people');
        if (x < 0.8) assert.ifError(G.act(s, nm, { type: 'next' }, t)); else { t += 10000; G.tick(s, t); }
        continue;
      }
      let m;
      if (x < 0.15) m = { type: 'fold' };
      else if (x < 0.25 && o.canRaise) m = { type: 'allin' };
      else if (x < 0.45 && o.canRaise) m = { type: 'raise', to: o.minTo + Math.floor(Math.random() * Math.max(1, (o.maxTo - o.minTo) / 3)) };
      else if (x < 0.55) m = G.botMove(s, nm);
      else m = { type: o.canCheck ? 'check' : 'call' };
      const err = G.act(s, nm, m, t);
      if (err) assert.ifError(G.act(s, nm, { type: o.canCheck ? 'check' : 'call' }, t));
    } else { t += 10000; G.tick(s, t); }
    const sum = s.players.reduce((a, p) => a + p.chips + p.total, 0) - (s.pk && s.pk.result ? s.players.reduce((a, p) => a + p.total, 0) : 0);
    assert.strictEqual(sum, want, 'chips conserved (game ' + g + ', hand ' + s.pk.handNo + ')');
  }
  assert.strictEqual(s.phase, 'over', 'game ' + g + ' finished');
  assert.strictEqual(s.players.filter(p => p.alive).length, 1);
  assert.strictEqual(s.players.find(p => p.alive).chips, want);
  const places = s.players.map(p => p.place).sort((a, b) => a - b);
  assert.deepStrictEqual(places, Array.from({ length: n }, (_, i) => i + 1), 'places 1..n');
  hands += s.pk.handNo;
}
ok('300 random games (2–8 players, ' + hands + ' hands): chips conserved, one winner, places 1..n');

// timeouts: check if free, else fold
{
  const s = table(['A', 'B', 'C'], [1000, 1000, 1000]);
  const pk = s.pk, who = s.players[pk.toAct];
  P.tick(s, pk.deadline + 1);
  assert(who.folded, 'facing the big blind → fold on timeout');
  ok('turn clock: fold when facing a bet');
}

// router: switch games in the lobby, not mid-game
{
  const s = E.newRoom(); E.claim(s, 'a', 'Nam'); E.claim(s, 'b', 'Mít');
  assert.ifError(G.setGame(s, 'poker'));
  assert.ifError(G.start(s));
  assert.strictEqual(G.setGame(s, 'phao'), 'Finish this game first');
  assert.strictEqual(G.view(s, 'Nam', Date.now()).gameId, 'poker');
  assert.strictEqual(G.view(s, 'Nam', Date.now()).players[0].hole === null, s.players[0].name !== 'Nam');
  ok('router: poker view, no switching mid-game');
}
