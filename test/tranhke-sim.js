// node test/tranhke-sim.js — Tranh Kể engine: hands, the tell / pick / vote loop, Dixit 2021 scoring, clocks, the end
const E = require('../games/phao/engine.js');
const T = require('../games/tranhke/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'G', 'H', 'I'];

function room(n, o) {
  const s = E.newRoom(); s.gameId = 'tranhke'; s.tkOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm));
  assert.ifError(T.start(s));
  return s;
}
// the cards turn over one by one before votes count: the sim jumps past the reveal
const seen = s => { if (s.tk && s.tk.stage === 'vote') s.tk.revealAt = 1; };
const act = (s, n, m) => { seen(s); assert.ifError(T.act(s, n, m)); };
const P = (s, n) => s.players.find(p => p.name === n);
const tellerOf = s => s.players[s.tk.teller].name;
const gainOf = s => s.tk.result.gain;
// play one round with chosen votes: votes = { voter: 'teller' | ownerName }
function round(s, votes) {
  const tl = tellerOf(s), card = P(s, tl).hand[0];
  act(s, tl, { type: 'tell', card, clue: 'Trăng tròn' });
  s.players.filter(p => p.name !== tl).forEach(p => { for (let k = 0; k < (s.players.length === 3 ? 2 : 1); k++) act(s, p.name, { type: 'pick', card: p.hand[0] }); });
  assert.strictEqual(s.tk.stage, 'vote');
  s.players.filter(p => p.name !== tl).forEach(p => {
    const want = votes[p.name] === 'teller' ? card : s.tk.played[votes[p.name]][0];
    act(s, p.name, { type: 'vote', card: want });
  });
  assert.strictEqual(s.tk.stage, 'result');
  return tl;
}

// hands
{ const s = room(5); s.players.forEach(p => assert.strictEqual(p.hand.length, 6)); assert.strictEqual(s.tk.deck.length, 83 - 30); assert(s.tk.deck.indexOf('c76') < 0); }
{ const s = room(3); s.players.forEach(p => assert.strictEqual(p.hand.length, 7)); }
assert(/3/.test((() => { const s = E.newRoom(); s.gameId = 'tranhke'; ['A', 'B'].forEach((n, i) => E.claim(s, 'c' + i, n)); return T.start(s); })()));
ok('6 cards each (3 players: 7); needs 3+');

// no vote counts while the cards are still turning over
{
  const s = room(4); const tl = s.players[s.tk.teller].name;
  assert.ifError(T.act(s, tl, { type: 'tell', card: s.players[s.tk.teller].hand[0] }));
  s.players.filter(p => p.name !== tl).forEach(p => assert.ifError(T.act(s, p.name, { type: 'pick', card: p.hand[0] })));
  assert.strictEqual(s.tk.stage, 'vote');
  const v = s.players.find(p => p.name !== tl), c = s.tk.table.find(x => (s.tk.played[v.name] || []).indexOf(x) < 0);
  assert(T.act(s, v.name, { type: 'vote', card: c }, s.tk.revealAt + 100), 'early vote refused');
  assert.strictEqual(T.botMove(s, v.name), null, 'bots wait for the reveal');
  assert.ifError(T.act(s, v.name, { type: 'vote', card: c }, s.tk.revealAt + 4 * 600 + 800));
  ok('votes count only once every card has turned over');
}
// the storyteller is the only one who can tell; nobody votes their own card; the storyteller does not vote
{
  const s = room(4), tl = tellerOf(s), other = s.players.find(p => p.name !== tl);
  assert(T.act(s, other.name, { type: 'tell', card: other.hand[0] }));
  assert(T.act(s, tl, { type: 'tell', card: 'c999' }));
  act(s, tl, { type: 'tell', card: P(s, tl).hand[0], clue: '  Nước   chảy đá mòn  ' });
  assert.strictEqual(s.tk.clue, 'Nước chảy đá mòn');
  assert(T.act(s, tl, { type: 'pick', card: P(s, tl).hand[0] }), 'storyteller does not pick');
  s.players.filter(p => p.name !== tl).forEach(p => act(s, p.name, { type: 'pick', card: p.hand[0] }));
  assert.strictEqual(s.tk.table.length, 4);
  assert(T.act(s, other.name, { type: 'vote', card: s.tk.played[other.name][0] }), 'own card');
  assert(T.act(s, tl, { type: 'vote', card: s.tk.table[0] }), 'storyteller votes');
  ok('only the storyteller tells; no voting for your own card; the storyteller does not vote');
}

// scoring: some find it
{
  const s = room(4), tl = tellerOf(s), o = s.players.map(p => p.name).filter(n => n !== tl); // o = [x, y, z]
  round(s, { [o[0]]: 'teller', [o[1]]: o[2], [o[2]]: o[1] });
  const g = gainOf(s);
  assert.strictEqual(g[tl], 3); assert.strictEqual(g[o[0]], 3); assert.strictEqual(g[o[1]], 1); assert.strictEqual(g[o[2]], 1);
  assert.strictEqual(s.tk.result.kind, 'some');
  ok('some find it: storyteller and finders 3, +1 per vote on your card');
}
// scoring: everyone finds it
{
  const s = room(4), tl = tellerOf(s), o = s.players.map(p => p.name).filter(n => n !== tl);
  round(s, { [o[0]]: 'teller', [o[1]]: 'teller', [o[2]]: 'teller' });
  const g = gainOf(s);
  assert.strictEqual(g[tl], 0); o.forEach(n => assert.strictEqual(g[n], 2));
  assert.strictEqual(s.tk.result.kind, 'all');
  ok('everyone finds it: storyteller 0, everyone else 2');
}
// scoring: nobody finds it, with bonus votes
{
  const s = room(5), tl = tellerOf(s), o = s.players.map(p => p.name).filter(n => n !== tl);
  round(s, { [o[0]]: o[1], [o[1]]: o[0], [o[2]]: o[0], [o[3]]: o[0] });
  const g = gainOf(s);
  assert.strictEqual(g[tl], 0); assert.strictEqual(g[o[0]], 2 + 3); assert.strictEqual(g[o[1]], 2 + 1); assert.strictEqual(g[o[2]], 2); assert.strictEqual(g[o[3]], 2);
  assert.strictEqual(s.tk.result.kind, 'none');
  ok('nobody finds it: storyteller 0, others 2 + their votes');
}
// 3 players: two cards each, 5 on the table
{
  const s = room(3), tl = tellerOf(s), o = s.players.map(p => p.name).filter(n => n !== tl);
  act(s, tl, { type: 'tell', card: P(s, tl).hand[0] });
  act(s, o[0], { type: 'pick', card: P(s, o[0]).hand[0] });
  assert.strictEqual(s.tk.stage, 'pick');
  act(s, o[0], { type: 'unpick' }); assert.strictEqual(P(s, o[0]).hand.length, 7);
  o.forEach(n => { act(s, n, { type: 'pick', card: P(s, n).hand[0] }); act(s, n, { type: 'pick', card: P(s, n).hand[0] }); });
  assert.strictEqual(s.tk.table.length, 5);
  ok('3 players: two cards each, a pick can be taken back');
}
// ready → next round: hands refill, the storyteller moves on
{
  const s = room(4), first = tellerOf(s), o = s.players.map(p => p.name).filter(n => n !== first);
  round(s, { [o[0]]: 'teller', [o[1]]: 'teller', [o[2]]: o[0] });
  s.players.forEach(p => act(s, p.name, { type: 'ready' }));
  assert.strictEqual(s.tk.stage, 'tell'); assert.notStrictEqual(tellerOf(s), first);
  s.players.forEach(p => assert.strictEqual(p.hand.length, 6));
  ok('everyone ready: hands refill to 6, the next storyteller');
}
// clocks never lock the table
{
  const s = room(4), t0 = Date.now();
  const tl0 = tellerOf(s); T.tick(s, t0 + 91000); assert.strictEqual(s.tk.stage, 'tell', 'tell clock: the fan passes on'); assert.notStrictEqual(tellerOf(s), tl0); assert.strictEqual(s.tk.round, 1);
  act(s, tellerOf(s), { type: 'tell', card: P(s, tellerOf(s)).hand[0] });
  T.tick(s, t0 + 91000 + 61000); assert.strictEqual(s.tk.stage, 'vote', 'pick clock');
  T.tick(s, t0 + 91000 + 61000 + 4 * 600 + 46000); assert.strictEqual(s.tk.stage, 'result', 'vote clock');
  T.tick(s, t0 + 91000 + 61000 + 4 * 600 + 46000 + 46000); assert.strictEqual(s.tk.stage, 'tell', 'ready clock');
  ok('every step has a clock that acts');
}
// a player leaves mid-round
{
  const s = room(5), tl = tellerOf(s);
  act(s, tl, { type: 'tell', card: P(s, tl).hand[0] });
  const o = s.players.map(p => p.name).filter(n => n !== tl);
  o.slice(0, 3).forEach(n => act(s, n, { type: 'pick', card: P(s, n).hand[0] }));
  assert.ifError(T.kick(s, o[3]));
  assert.strictEqual(s.tk.stage, 'vote', 'the last picker left: reveal');
  const s2 = room(4), tl2 = tellerOf(s2), nx = s2.players[(s2.tk.teller + 1) % 4].name;
  assert.ifError(T.kick(s2, tl2)); assert.strictEqual(tellerOf(s2), nx); assert.strictEqual(s2.tk.stage, 'tell');
  ok('leaving: the round goes on, or starts over with the next storyteller');
}
// whole games with bots: scores add up, the game ends at the target or when the deck runs out
let games = 0, rounds = 0;
for (let g = 0; g < 300; g++) {
  const n = 3 + (g % 6), s = room(n, { target: [10, 20, 30][g % 3] });
  let guard = 0;
  while (s.phase === 'play' && guard++ < 2000) {
    const need = T.needed(s); assert(need.length, 'someone must be able to move');
    for (const x of need) { seen(s); const m = T.botMove(s, x); assert(m, 'bot has a move'); assert.ifError(T.act(s, x, m)); if (s.tk.stage === 'result' && m.type === 'vote') { rounds++; const r = s.tk.result; const sum = Object.values(r.gain).reduce((a, b) => a + b, 0); assert(sum >= 0); } }
    if (s.tk && s.tk.stage === 'tell') s.players.forEach(p => assert.strictEqual(p.hand.length, n === 3 ? 7 : 6, 'hands full at every tell'));
  }
  assert.strictEqual(s.phase, 'over'); games++;
  const top = Math.max(...s.players.map(p => p.chips));
  assert(top >= s.tkOpts.target, 'ended at the Dragon Gate'); assert.strictEqual(s.tk.why, 'target');
  const told = {}; s.tk.history.forEach(h => { told[h.teller] = (told[h.teller] || 0) + 1; }); if (s.tk.history.length >= n) s.players.forEach(p => assert(told[p.name] >= 1, 'everyone told once'));
  assert.strictEqual(s.players.find(p => p.place === 1).chips, top);
  const allCards = s.tk.deck.length + s.players.reduce((a, p) => a + p.hand.length, 0);
  assert.strictEqual(allCards + s.tk.used.length, 83, 'every painting is in the deck, a hand or the used pile');
}
ok(games + ' bot games, ' + rounds + ' rounds');
console.log('ALL OK');
