// node test/thoikhoi-sim.js — Thôi Khỏi engine: setup per player count, pass/take, forced take, runs scoring, turn order,
// the take beat, the clock, leaving, the end and ties, and 600 bot games that all end with cards and xu conserved
const E = require('../games/phao/engine.js');
const X = require('../games/thoikhoi/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'thoikhoi'; s.txOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(X.start(s));
  return s;
}
const P = (s, n) => s.players.find(p => p.name === n);
const cur = s => s.players[s.tx.turn].name;
const act = (s, n, m) => assert.ifError(X.act(s, n, m, Date.now()));
const beat = s => X.tick(s, s.tx.deadline); // let the take beat run out
const allCards = s => s.players.reduce((a, p) => a.concat(p.cards), []).concat(s.tx.left.reduce((a, l) => a.concat(l.cards), [])).concat(s.tx.deck, s.tx.out, s.tx.card == null ? [] : [s.tx.card]);
const allChips = s => s.players.reduce((a, p) => a + p.chips, 0) + s.tx.left.reduce((a, l) => a + l.chips, 0) + s.tx.pot;

// setup
{ for (let n = 3; n <= 7; n++) { const s = room(n), want = n <= 5 ? 11 : n === 6 ? 9 : 7;
    assert(s.players.every(p => p.chips === want && p.cards.length === 0));
    assert.strictEqual(s.tx.out.length, 9); assert.strictEqual(s.tx.deck.length, 23); assert(s.tx.card >= 3 && s.tx.card <= 35);
    assert.deepStrictEqual(allCards(s).sort((a, b) => a - b), Array.from({ length: 33 }, (_, i) => i + 3)); }
  for (const n of [2, 8]) { const s = E.newRoom(); s.gameId = 'thoikhoi'; const refused = NAMES.slice(0, n).map((nm, i) => E.claim(s, 'c' + i, nm)).some(Boolean); assert(refused || X.start(s)); } } // the lobby itself may cap seats at 7
ok('3–7 players; cards 3–35 with 9 out unseen; 11 xu at 3–5, 9 at 6, 7 at 7; 2 and 8 refused');

// the removed cards stay secret until the end
{ const s = room(4); assert.deepStrictEqual(X.view(s, 'A').out, []); assert.strictEqual(X.view(s, 'A').deckLeft, 23); }
ok('the 9 removed cards are not in the view during play');

// pass: 1 xu onto the card, the turn moves on; only the player whose turn it is
{ const s = room(4); s.tx.turn = 0; const c = s.tx.card;
  assert(X.act(s, 'B', { type: 'pass' })); act(s, 'A', { type: 'pass' }); assert.strictEqual(P(s, 'A').chips, 10); assert.strictEqual(s.tx.pot, 1); assert.strictEqual(cur(s), 'B');
  act(s, 'B', { type: 'pass' }); act(s, 'C', { type: 'pass' }); assert.strictEqual(s.tx.pot, 3); assert.strictEqual(s.tx.card, c);
  assert(X.act(s, 'D', { type: 'bet' })); }
ok('Thôi khỏi pays one xu onto the card and passes the turn; out-of-turn and unknown moves refused');

// take: card + every xu on it; the taker turns the next card and decides again (after the beat)
{ const s = room(4); s.tx.turn = 0; const c = s.tx.card; act(s, 'A', { type: 'pass' }); act(s, 'B', { type: 'pass' }); act(s, 'C', { type: 'take' });
  assert.deepStrictEqual(P(s, 'C').cards, [c]); assert.strictEqual(P(s, 'C').chips, 13); assert.strictEqual(s.tx.pot, 0); assert.strictEqual(s.tx.card, null);
  assert.strictEqual(s.tx.stage, 'took'); assert.deepStrictEqual(X.needed(s), []); assert(X.act(s, 'C', { type: 'take' }));
  beat(s); assert.strictEqual(s.tx.stage, 'turn'); assert.strictEqual(cur(s), 'C'); assert.notStrictEqual(s.tx.card, null); assert.strictEqual(s.tx.deck.length, 22); }
ok('Lấy takes the card and its pot; a beat; the taker turns the next card and plays again');

// broke: must take; the clock takes for a broke player and pays for the others
{ const s = room(3); s.tx.turn = 0; P(s, 'A').chips = 0; assert(X.act(s, 'A', { type: 'pass' })); act(s, 'A', { type: 'take' }); }
{ const s = room(3, { turnSec: 8 }); s.tx.turn = 0; const d = s.tx.deadline; assert(!X.tick(s, d - 1)); assert(X.tick(s, d)); assert.strictEqual(P(s, 'A').chips, 10); assert.strictEqual(cur(s), 'B');
  assert.strictEqual(s.tx.deadline, d + 8000); P(s, 'B').chips = 0; X.tick(s, s.tx.deadline); assert.strictEqual(P(s, 'B').cards.length, 1); assert.strictEqual(P(s, 'B').chips, 1); }
ok('no xu: must take; the clock pays Thôi khỏi, or takes when broke; each turn gets a fresh clock');

// scoring: runs score their lowest card; xu are −1 each
{ assert.deepStrictEqual(X.runs([30, 27, 28, 29, 5, 7, 6, 12]), [[5, 6, 7], [12], [27, 28, 29, 30]]); assert.strictEqual(X.points([30, 27, 28, 29, 5, 7, 6, 12]), 44);
  assert.strictEqual(X.cost([20, 22], 21), -22); assert.strictEqual(X.cost([20], 19), -1); assert.strictEqual(X.cost([20], 25), 25); assert.strictEqual(X.points([]), 0);
  const s = room(3); P(s, 'A').cards = [27, 28, 29, 30]; P(s, 'A').chips = 4; const v = X.view(s, 'B'); const a = v.players.find(p => p.name === 'A');
  assert.strictEqual(a.points, 27); assert.strictEqual(a.score, 23); assert.deepStrictEqual(a.runs, [[27, 28, 29, 30]]); }
ok('a run counts only its lowest card (a bridge card even lowers your points); each xu −1; the score is live for everyone');

// the end: the last card taken → a beat → the ranking, lowest first; a tie goes to more xu, else shared
{ const s = room(3); s.tx.deck = []; s.tx.turn = 1; act(s, 'B', { type: 'take' }); assert.strictEqual(s.tx.stage, 'fin'); assert.strictEqual(s.phase, 'play');
  beat(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.tx.out.length, 9); assert.strictEqual(X.view(s, 'A').out.length, 9); }
{ const s = room(3); s.tx.deck = []; P(s, 'A').cards = [10]; P(s, 'A').chips = 2; P(s, 'B').cards = [9]; P(s, 'B').chips = 1; P(s, 'C').cards = [20, 21]; P(s, 'C').chips = 3;
  s.tx.card = 35; s.tx.turn = 2; act(s, 'C', { type: 'take' }); beat(s);
  assert.strictEqual(P(s, 'A').place, 1); assert.strictEqual(P(s, 'B').place, 2); assert.strictEqual(P(s, 'C').place, 3); assert.deepStrictEqual(s.tx.winners, ['A']); }
{ const s = room(3); s.tx.deck = []; P(s, 'A').cards = [10]; P(s, 'A').chips = 2; P(s, 'B').cards = [10]; P(s, 'B').chips = 2; P(s, 'C').cards = []; s.tx.card = 35; s.tx.turn = 2; P(s, 'C').chips = 0;
  act(s, 'C', { type: 'take' }); beat(s); assert.deepStrictEqual(s.tx.winners.sort(), ['A', 'B']); assert.strictEqual(P(s, 'C').place, 3); }
{ const s = room(4); assert(X.act(s, 'B', { type: 'endgame' })); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.tx.why, 'host'); assert.ifError(X.again(s)); assert.strictEqual(s.phase, 'lobby'); }
ok('last take lands, then the end; lowest score wins; ties go to more xu, then share; host can end; again → lobby');

// leaving: cards and xu leave with the player; the turn skips correctly
{ const s = room(4); s.tx.turn = 2; act(s, 'C', { type: 'pass' }); const tot = allChips(s); assert.ifError(X.kick(s, 'D')); assert.strictEqual(cur(s), 'A'); assert.strictEqual(allChips(s), tot); }
{ const s = room(4); s.tx.turn = 3; assert.ifError(X.kick(s, 'B')); assert.strictEqual(cur(s), 'D'); assert.ifError(X.kick(s, 'D')); assert.strictEqual(cur(s), 'A'); assert.ifError(X.kick(s, 'A')); assert.strictEqual(s.phase, 'over'); }
ok('a player who leaves takes their seat out; the turn moves right; one left → the end');

// the next game: last place starts it (catch-up for the start-player edge); the first game of a room is random
{ const starts = {}; for (let k = 0; k < 60; k++) { const s = room(4); starts[cur(s)] = 1; } assert(Object.keys(starts).length === 4, 'first game start is random');
  for (let k = 0; k < 20; k++) { const s = room(5); let guard = 0;
    while (s.phase === 'play' && guard++ < 5000) { const who = X.needed(s); if (!who.length) X.tick(s, s.tx.deadline); else act(s, who[0], X.botMove(s, who[0])); }
    const last = s.players.slice().sort((a, b) => b.place - a.place || a.chips - b.chips)[0].name;
    assert.ifError(X.again(s)); assert.ifError(X.start(s)); assert.strictEqual(cur(s), last, 'last place starts the next game'); } }
ok('Ván nữa: last place of the previous game starts the next one; the first game starts at random');

// bots: 600 games 3–7 players, all end, cards and xu conserved
{ const scores = []; let takes = 0, forced = 0, games = 0, maxPot = 0;
  for (let gm = 0; gm < 600; gm++) {
    const n = 3 + (gm % 5), s = room(n, { turnSec: [8, 12, 20][gm % 3] }); const chips0 = allChips(s); let guard = 0;
    while (s.phase === 'play' && guard++ < 5000) {
      const who = X.needed(s);
      if (!who.length || Math.random() < 0.01) { X.tick(s, s.tx.deadline); }
      else { const m = X.botMove(s, who[0]); assert(m, 'bot has no move'); if (s.tx.pot > maxPot) maxPot = s.tx.pot; assert.ifError(X.act(s, who[0], m, Date.now())); }
      assert.strictEqual(allChips(s), chips0, 'xu conserved'); assert.strictEqual(allCards(s).length, 33, 'cards conserved');
      assert(s.players.every(p => p.chips >= 0));
    }
    assert.strictEqual(s.phase, 'over', 'game ' + gm + ' did not end'); games++;
    assert.strictEqual(s.players.reduce((a, p) => a + p.cards.length, 0), 24);
    s.tx.takes.forEach(t => { takes++; if (t.forced) forced++; });
    s.players.forEach(p => scores.push(X.points(p.cards) - p.chips));
  }
  scores.sort((a, b) => a - b);
  ok(games + ' bot games end · cards + xu conserved · ' + (takes / games).toFixed(1) + ' takes/game · ' + forced + ' forced takes · biggest pot ' + maxPot + ' · median score ' + scores[scores.length >> 1]);
}
// seat fairness. The old line pooled 3–7 player games, so seat 7 sat in only 120 of them (≈17 expected wins, ±4 by
// chance alone): its 0.53 was noise. Measured per table size over enough games, by seat and by order from the start player.
{ const play = s => { let guard = 0; while (s.phase === 'play' && guard++ < 5000) { const who = X.needed(s); if (!who.length) X.tick(s, s.tx.deadline); else act(s, who[0], X.botMove(s, who[0])); } };
  for (const n of [4, 7]) { const G = 1400, seat = Array(n).fill(0), from = Array(n).fill(0);
    for (let g = 0; g < G; g++) { const s = room(n), st = s.tx.turn; play(s); s.players.forEach((p, i) => { if (p.place === 1) { seat[i]++; from[(i - st + n) % n]++; } }); }
    const f = a => a.map(w => (w * n / G).toFixed(2)), sf = f(seat);
    assert(sf.every(x => x > 0.75 && x < 1.25), 'seat bias at ' + n + ': ' + sf.join(' '));
    ok(n + ' players, ' + G + ' games · wins ÷ fair share by seat: ' + sf.join(' ') + ' · by order from the start player: ' + f(from).join(' ')); } }
// a bot beats a coin-flipper
{ let botW = 0, N = 300;
  for (let gm = 0; gm < N; gm++) { const s = room(4); let guard = 0;
    while (s.phase === 'play' && guard++ < 5000) { const who = X.needed(s); if (!who.length) { X.tick(s, s.tx.deadline); continue; }
      const m = who[0] === 'A' ? X.botMove(s, 'A') : (P(s, who[0]).chips && Math.random() < 0.7 ? { type: 'pass' } : { type: 'take' }); act(s, who[0], m); }
    if (P(s, 'A').place === 1) botW++; }
  assert(botW / N > 0.4, 'bot should beat random players'); ok('a bot against three random players wins ' + (100 * botW / N).toFixed(0) + '%'); }
console.log('all Thôi Khỏi checks passed');
