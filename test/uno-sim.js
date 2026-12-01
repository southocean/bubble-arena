// node test/uno-sim.js — Unô engine: deck, matching, actions, draw-then-play, Unô call and catch, scoring, random games
const E = require('../games/phao/engine.js');
const U = require('../games/uno/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);

const d = U.newDeck();
assert.strictEqual(d.length, 108);
assert.strictEqual(new Set(d).size, 108, 'unique ids');
assert.strictEqual(d.filter(c => U.valOf(c) === 'W').length, 4);
assert.strictEqual(d.filter(c => U.valOf(c) === 'F').length, 4);
assert.strictEqual(d.filter(c => U.colorOf(c) === 'r').length, 25);
assert.strictEqual(U.points('r7a'), 7); assert.strictEqual(U.points('gSb'), 20); assert.strictEqual(U.points('Fa'), 50);
ok('108-card deck');

function room(n) {
  const s = E.newRoom(); s.gameId = 'uno';
  for (let i = 0; i < n; i++) E.claim(s, 'c' + i, 'ABCDEF'[i]);
  U.start(s);
  return s;
}
function set(s, hands, topCard, turn) {
  const t = s.un;
  s.players.forEach((p, i) => { p.hand = U.sortHand(hands[i]); p.chips = 0; p.net = 0; });
  t.pile = [topCard]; t.color = U.colorOf(topCard); t.turn = turn || 0; t.dir = 1; t.drew = null; t.pending = 0; t.unoOpen = null; t.said = []; t.owe = {}; t.oweAt = null; t.race = null;
  t.deck = U.newDeck().filter(c => hands.every(h => h.indexOf(c) < 0) && c !== topCard);
}

const drawOwed = (s, n, now) => { let k = 0; while ((s.un.owe[n] || 0) > 0) { assert.ifError(U.act(s, n, { type: 'draw' }, now)); k++; } return k; };

// matching colour or symbol, wilds need a colour
{
  const s = room(3), now = Date.now();
  set(s, [['r3a', 'g5a', 'b9a', 'Wa'], ['y5a', 'y1a'], ['g2a', 'g4a']], 'r5a');
  assert(/match/i.test(U.act(s, 'A', { type: 'play', card: 'b9a' }, now)));
  assert.ifError(U.act(s, 'A', { type: 'play', card: 'g5a' }, now)); // same number
  assert.strictEqual(s.un.color, 'g'); assert.strictEqual(s.players[s.un.turn].name, 'B');
  assert(/match/i.test(U.act(s, 'B', { type: 'play', card: 'y1a' }, now)));
  assert.ifError(U.act(s, 'B', { type: 'play', card: 'y5a' }, now));
  s.un.turn = 0;
  assert(/colour/i.test(U.act(s, 'A', { type: 'play', card: 'Wa' }, now)));
  assert.ifError(U.act(s, 'A', { type: 'play', card: 'Wa', color: 'b' }, now));
  assert.strictEqual(s.un.color, 'b');
  ok('matching + wild colour');
}

// skip, reverse, +2, +4
{
  const s = room(4), now = Date.now();
  set(s, [['rSa', 'r1a', 'r2a'], ['r3a', 'r4a'], ['r5a', 'r6a'], ['r7a', 'r8a']], 'r9a');
  assert.ifError(U.act(s, 'A', { type: 'play', card: 'rSa' }, now));
  assert.strictEqual(s.players[s.un.turn].name, 'C', 'skip B');
  s.players[2].hand.push('rRa');
  assert.ifError(U.act(s, 'C', { type: 'play', card: 'rRa' }, now));
  assert.strictEqual(s.players[s.un.turn].name, 'B', 'reverse goes back');
  s.players[1].hand.push('rDa');
  const a0 = s.players[0].hand.length;
  assert.ifError(U.act(s, 'B', { type: 'play', card: 'rDa' }, now));
  assert.strictEqual(s.players[0].hand.length, a0, 'A owes 2 but draws them herself');
  assert.strictEqual(s.un.owe.A, 2);
  assert.strictEqual(s.players[s.un.turn].name, 'D', 'and loses the turn');
  assert(/must draw first/.test(U.act(s, 'D', { type: 'play', card: 'r7a' }, now)), 'owed cards come first');
  assert.deepStrictEqual(U.needed(s), ['A']);
  assert.ifError(U.act(s, 'A', { type: 'draw' }, now));
  assert.strictEqual(s.players[0].hand.length, a0 + 1, 'one card per tap');
  assert.ifError(U.act(s, 'A', { type: 'draw' }, now));
  assert.strictEqual(s.players[0].hand.length, a0 + 2);
  assert.deepStrictEqual(U.needed(s), ['D']);
  s.players[3].hand.push('Fa');
  const c0 = s.players[2].hand.length;
  assert.ifError(U.act(s, 'D', { type: 'play', card: 'Fa', color: 'y' }, now));
  assert.strictEqual(drawOwed(s, 'C', now), 4);
  assert.strictEqual(s.players[2].hand.length, c0 + 4, 'C draws 4');
  assert.strictEqual(s.players[s.un.turn].name, 'B');
  ok('skip, reverse, +2, +4');
}
{ // reverse with two players acts like skip
  const s = room(2), now = Date.now();
  set(s, [['rRa', 'r1a'], ['r3a', 'r4a']], 'r9a');
  assert.ifError(U.act(s, 'A', { type: 'play', card: 'rRa' }, now));
  assert.strictEqual(s.players[s.un.turn].name, 'A');
  ok('2 players: reverse = play again');
}

// draw: a playable card may be played, otherwise the turn ends
{
  const s = room(3), now = Date.now();
  set(s, [['b1a', 'b2a'], ['g1a'], ['g2a']], 'r9a');
  s.un.deck.push('r4a');
  assert.ifError(U.act(s, 'A', { type: 'draw' }, now));
  assert.strictEqual(s.un.drew, 'r4a');
  assert(/drew/.test(U.act(s, 'A', { type: 'play', card: 'b1a' }, now)));
  assert.ifError(U.act(s, 'A', { type: 'play', card: 'r4a' }, now));
  assert.strictEqual(s.players[s.un.turn].name, 'B');
  s.un.deck.push('b7a');
  assert.ifError(U.act(s, 'B', { type: 'draw' }, now));
  assert.strictEqual(s.players[s.un.turn].name, 'C', 'unplayable draw ends the turn');
  ok('draw then play');
}

// Unô: forget to call and get caught; call in time and be safe
{
  const s = room(3), now = Date.now();
  set(s, [['r1a', 'r2a'], ['g1a', 'g5a'], ['y1a', 'y5a']], 'r9a');
  assert.ifError(U.act(s, 'A', { type: 'play', card: 'r1a' }, now));
  assert.strictEqual(s.un.unoOpen, 'A');
  assert.ifError(U.act(s, 'C', { type: 'catch' }, now));
  assert.strictEqual(drawOwed(s, 'A', now), 2);
  assert.strictEqual(s.players[0].hand.length, 3, 'caught: +2');
  assert.strictEqual(s.un.unoOpen, null);

  // Unô is open to everyone at any time: wrong with two or more cards costs 2, and that comes first
  set(s, [['r1a', 'r2a', 'r3a'], ['g1a', 'g5a'], ['y1a', 'y5a']], 'r9a');
  assert.ifError(U.act(s, 'C', { type: 'uno' }, now));
  assert.strictEqual(s.un.owe.C, 2, 'false Unô: +2');
  assert(/must draw first/.test(U.act(s, 'A', { type: 'play', card: 'r1a' }, now)));
  drawOwed(s, 'C', now);
  assert.strictEqual(s.players[2].hand.length, 4);
  assert.ifError(U.act(s, 'A', { type: 'play', card: 'r1a' }, now));
  set(s, [['r1a'], ['g1a', 'g5a'], ['y1a', 'y5a']], 'r9a', 1);
  assert.ifError(U.act(s, 'A', { type: 'uno' }, now)); // one card, out of turn: fine
  assert.strictEqual(s.un.owe.A, undefined);
  // the same Unô! button catches someone who sits on one card without calling
  set(s, [['r1a', 'r2a'], ['g1a', 'g5a'], ['y1a', 'y5a']], 'r9a');
  assert.ifError(U.act(s, 'A', { type: 'play', card: 'r1a' }, now));
  assert.ifError(U.act(s, 'C', { type: 'uno' }, now));
  assert.strictEqual(s.un.owe.A, 2, 'caught with Unô!'); assert.strictEqual(s.un.owe.C, undefined, 'no false call for C');
  drawOwed(s, 'A', now);
  // races: only the first Unô! wins; the others pressed for the same moment, so they are late, never a false call
  const lastEv = () => s.events[s.events.length - 1];
  set(s, [['r1a', 'r2a'], ['g1a', 'g5a'], ['y1a', 'y5a']], 'r9a'); s.un.race = null;
  assert.ifError(U.act(s, 'A', { type: 'play', card: 'r1a' }, now));          // A on one card, not called
  assert.ifError(U.act(s, 'B', { type: 'uno' }, now));                         // B catches first
  assert.strictEqual(s.un.owe.A, 2);
  assert.ifError(U.act(s, 'C', { type: 'uno' }, now + 300));                   // C a moment later: late catch
  assert.ok(lastEv().late && lastEv().winner === 'B'); assert.strictEqual(s.un.owe.C, undefined, 'late catch is no false call');
  assert.ifError(U.act(s, 'A', { type: 'uno' }, now + 400));                   // A tries to call after being caught
  assert.ok(lastEv().late); assert.strictEqual(s.un.owe.A, 2, 'no extra penalty, no call');
  assert.ifError(U.act(s, 'C', { type: 'uno' }, now + 500));                   // pressing again changes nothing
  drawOwed(s, 'A', now);
  set(s, [['r1a', 'r2a'], ['g1a', 'g5a'], ['y1a', 'y5a']], 'r9a'); s.un.race = null;
  assert.ifError(U.act(s, 'A', { type: 'play', card: 'r1a' }, now));
  assert.ifError(U.act(s, 'A', { type: 'uno' }, now));                         // A calls first
  assert.ifError(U.act(s, 'B', { type: 'uno' }, now + 200));                   // B's catch arrives late
  assert.ok(lastEv().late && lastEv().kind === 'call'); assert.strictEqual(s.un.owe.B, undefined);
  assert.ifError(U.act(s, 'B', { type: 'uno' }, now + 4000));                  // long after: a real false call again
  assert.strictEqual(s.un.owe.B, 2);
  drawOwed(s, 'B', now + 4000);
  // a clock draws owed cards nobody draws
  set(s, [['r1a', 'r2a'], ['g1a', 'g5a'], ['y1a', 'y5a']], 'r9a');
  assert.ifError(U.act(s, 'B', { type: 'uno' }, now));
  U.tick(s, s.un.oweAt + 1);
  assert.strictEqual(s.players[1].hand.length, 4); assert.deepStrictEqual(U.needed(s), ['A']);

  set(s, [['r1a', 'r2a'], ['g1a', 'g5a'], ['y1a', 'y5a']], 'r9a');
  assert.ifError(U.act(s, 'A', { type: 'play', card: 'r1a', uno: true }, now));
  assert.strictEqual(s.un.unoOpen, null);
  assert(/Nobody/.test(U.act(s, 'C', { type: 'catch' }, now)));

  set(s, [['r1a', 'r2a'], ['g1a', 'g5a'], ['y1a', 'y5a']], 'r9a');
  assert.ifError(U.act(s, 'A', { type: 'play', card: 'r1a' }, now));
  assert.ifError(U.act(s, 'A', { type: 'uno' }, now));
  assert(/Nobody/.test(U.act(s, 'B', { type: 'catch' }, now)), 'called late but before anyone caught');

  set(s, [['r1a', 'r2a'], ['g1a', 'g5a', 'g6a'], ['y1a', 'y5a']], 'r9a');
  assert.ifError(U.act(s, 'A', { type: 'play', card: 'r1a' }, now));
  assert.ifError(U.act(s, 'B', { type: 'play', card: 'g1a' }, now));
  assert(/Nobody/.test(U.act(s, 'C', { type: 'catch' }, now)), 'too late once the next player moved');
  ok('Unô call + catch');
}

// going out scores the cards left
{
  const s = room(3), now = Date.now();
  set(s, [['r1a'], ['g7a', 'Wb'], ['ySa', 'b3a']], 'r9a');
  assert.ifError(U.act(s, 'A', { type: 'play', card: 'r1a' }, now));
  const r = s.un.result;
  assert(r && r.winner === 'A');
  assert.deepStrictEqual(s.players.map(p => p.chips), [57 + 23, -57, -23]);
  assert.deepStrictEqual(r.rows.map(x => x.name), ['A', 'C', 'B']);
  ok('scoring');
}
{ // +2 as the last card still makes the next player draw before scoring
  const s = room(2), now = Date.now();
  set(s, [['rDa'], ['g7a']], 'r9a');
  s.un.deck.push('b1a', 'b2a');
  assert.ifError(U.act(s, 'A', { type: 'play', card: 'rDa' }, now));
  assert.strictEqual(s.players[0].chips, 7 + 1 + 2);
  ok('last card +2 counts');
}

// random games
let hands = 0, catches = 0, reshuf = 0;
for (let g = 0; g < 300; g++) {
  const n = 2 + (g % 4), s = room(n); s.unOpts = { hands: 3, stack: g % 3 === 0 ? 1 : 0 };
  let t = Date.now(), guard = 0;
  while (s.phase === 'play' && guard++ < 40000) {
    const need = U.needed(s);
    if (s.un.nextAt) { hands++; if (g % 2) s.players.forEach(p => U.act(s, p.name, { type: 'ready' }, t)); else { t += 61000; U.tick(s, t); } }
    else if (guard % 23 === 0) { t += 21000; U.tick(s, t); }
    else {
      const m = U.botMove(s, need[0]);
      const err = U.act(s, need[0], m, t);
      assert.ifError(err);
      if (m.type === 'catch') catches++;
    }
    if (s.events.some(e => e.type === 'reshuffle' && e.seq === s.seq)) reshuf++;
    assert.strictEqual(s.players.reduce((a, p) => a + p.chips, 0), 0, 'zero-sum');
    if (s.phase === 'play' && !s.un.nextAt) {
      const all = s.players.reduce((a, p) => a.concat(p.hand), []).concat(s.un.deck, s.un.pile);
      assert(all.length <= 108 && new Set(all).size === all.length, 'no card duplicated');
    }
  }
  assert.strictEqual(s.phase, 'over', 'game ended (' + guard + ')');
  assert.strictEqual(s.un.history.length, 4);
}
ok('300 games, ' + hands + ' hands, ' + catches + ' catches');

{
  const s = room(3); let t = Date.now(), guard = 0;
  while (!s.un.nextAt && guard++ < 5000) { const nd = U.needed(s); U.act(s, nd[0], U.botMove(s, nd[0]), t); }
  assert(/host/.test(U.act(s, 'B', { type: 'endgame' }, t)));
  assert.ifError(U.act(s, 'A', { type: 'endgame' }, t));
  assert.strictEqual(s.phase, 'over');
  ok('host ends the game');
}
console.log('ALL OK');
