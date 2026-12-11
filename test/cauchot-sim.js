// node test/cauchot-sim.js — Câu Chốt engine: dealing, plays, judging, rotation, clocks, swap, leaving, bot games that end
const E = require('../games/phao/engine.js');
const G = require('../games/cauchot/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K', 'L', 'M'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'cauchot'; s.ccOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s)); return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
['safe', 'late', 'viSafe', 'viLate'].forEach(k => { assert(G.DECK[k].prompts.length > 50 && G.DECK[k].answers.length > 200, k); G.DECK[k].prompts.forEach(p => assert(G.blanks(p) >= 1 && /___/.test(p), p)); });
ok('decks loaded: ' + ['safe', 'late'].map(k => k + ' ' + G.DECK[k].prompts.length + '/' + G.DECK[k].answers.length).join(', '));
{ const s = E.newRoom(); s.gameId = 'cauchot'; ['A', 'B'].forEach((n, i) => E.claim(s, 'c' + i, n)); assert(G.start(s)); }
{ const s = room(5); s.players.forEach(p => assert.strictEqual(p.hand.length, 7)); assert(s.cc.judge); assert.strictEqual(s.cc.stage, 'pick'); }
ok('3+ players, 7 cards each, a judge');
{ const s = room(4), j = s.cc.judge; assert(G.act(s, j, { type: 'play', cards: [0] })); const o = s.players.find(p => p.name !== j);
  assert(G.act(s, o.name, { type: 'play', cards: [0, 0] })); s.cc.n = 1; const c0 = o.hand[0]; act(s, o.name, { type: 'play', cards: [0] }); assert.strictEqual(o.hand.length, 6); assert.deepStrictEqual(s.cc.plays[o.name].cards, [c0]);
  assert(G.act(s, o.name, { type: 'play', cards: [1] })); }
ok('judge cannot play; wrong card counts refused; a play leaves the hand');
{ const s = room(4); const j = s.cc.judge; s.players.filter(p => p.name !== j).forEach(p => act(s, p.name, G.botMove(s, p.name)));
  assert(s.cc.beat); G.tick(s, s.cc.deadline); assert.strictEqual(s.cc.stage, 'judge'); assert.strictEqual(s.cc.order.length, 3);
  const v = G.view(s, 'A'); assert(v.plays.every(x => x.by === null)); assert(G.act(s, s.players.find(p => p.name !== j).name, { type: 'crown', i: 0 }));
  const w = s.cc.order[1]; act(s, j, { type: 'crown', i: 1 }); assert.strictEqual(s.players.find(p => p.name === w).score, 1); assert.strictEqual(s.cc.stage, 'show');
  assert(G.view(s, 'A').plays.every(x => x.by)); G.tick(s, s.cc.deadline); assert.strictEqual(s.cc.round, 2); assert.notStrictEqual(s.cc.judge, j);
  s.players.forEach(p => assert.strictEqual(p.hand.length, 7)); }
ok('all in → judge (anonymous) → crown +1 → unmasked → next judge, hands refilled');
{ const s = room(5); G.tick(s, s.cc.deadline); assert.strictEqual(s.cc.stage, 'judge'); assert.strictEqual(s.cc.order.length, 4); G.tick(s, s.cc.deadline); assert.strictEqual(s.cc.stage, 'show'); assert(s.cc.win.auto); }
ok('clocks: random plays, random crown');
{ const s = room(3); const p = s.players.find(q => q.name !== s.cc.judge), h = p.hand.slice(); act(s, p.name, { type: 'swap' }); assert.notDeepStrictEqual(p.hand, h); assert.strictEqual(p.hand.length, 7); assert(G.act(s, p.name, { type: 'swap' })); }
ok('swap once');
{ const s = room(4); const j = s.cc.judge, o = s.players.find(p => p.name !== j); act(s, o.name, G.botMove(s, o.name)); assert.ifError(G.kick(s, j)); assert.notStrictEqual(s.cc.judge, j); assert.strictEqual(o.hand.length, 7); assert.strictEqual(s.cc.stage, 'pick');
  const s2 = room(3); assert.ifError(G.kick(s2, s2.players[0].name)); assert.strictEqual(s2.phase, 'over'); }
ok('judge leaves → round restarts with next judge; under 3 → game over');
let rounds = 0;
for (let t = 0; t < 300; t++) {
  const n = 3 + (t % 8), s = room(n, { target: [5, 7, 10][t % 3], deck: ['safe', 'late', 'both', 'vi'][t % 4] }); let guard = 0;
  while (s.phase === 'play' && guard++ < 5000) {
    let moved = false; for (const nm of G.needed(s)) { const m = G.botMove(s, nm); if (m) { act(s, nm, m); moved = true; } }
    if (!moved) G.tick(s, s.cc.deadline);
    if (t % 50 === 0) s.players.forEach(p => G.view(s, p.name));
  }
  assert.strictEqual(s.phase, 'over', 'game ' + t); assert(s.winner); rounds += s.cc.round;
  const all = s.players.flatMap(p => p.hand); assert.strictEqual(new Set(all).size, all.length, 'no duplicate cards in hands');
}
ok('300 bot games all end (avg ' + (rounds / 300).toFixed(1) + ' rounds), no card held twice');
