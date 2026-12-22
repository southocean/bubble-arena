// node test/concede-sim.js — giving up a decided game (docs/CONCEDE.md): who may, who has to agree, what the views say
const E = require('../games/phao/engine.js'), { G } = require('./concede-lab.js'), assert = require('assert');
const ok = m => console.log('OK ' + m);
let T = Date.now();
function room(g, names, opts) { const s = E.newRoom(); names.forEach((n, i) => assert.ifError(E.claim(s, 'c' + i, n))); assert.ifError(G.setGame(s, g)); if (opts) assert.ifError(G.setOpts(s, opts, g)); assert.ifError(G.start(s, [])); return s; }
const lopside = s => { const t = s.oq; t.turn = 0; t.stage = 'move'; t.beat = null; t.d = [1, 0, 2, 1, 1, 0, 1, 1, 2, 1, 0, 0]; t.q = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; t.q[5] = 1; t.cap = [{ d: 10, q: 0 }, { d: 30, q: 1 }]; };
const give = (s, n, on) => G.act(s, n, { type: 'concede', on }, T);
const seats = s => s.oq.order || s.players.map(p => p.name);

{ const s = room('oanquan', ['A', 'B']); assert(give(s, 'A')); assert.strictEqual(s.phase, 'play'); const v = G.view(s, 'A', T); assert(v.odds && !v.decided); assert(Math.abs(v.odds.A + v.odds.B - 1) < 1e-6); }
ok('an even game: odds add up to 1, nobody is offered a way out, giving up is refused');
{ const s = room('oanquan', ['A', 'B']); lopside(s); const [lo, hi] = seats(s); const v = G.view(s, lo, T); assert.strictEqual(v.decided, hi); assert(v.odds[lo] < 0.05);
  assert(give(s, hi)); assert.strictEqual(s.phase, 'play'); assert.ifError(give(s, lo)); assert.strictEqual(s.phase, 'over'); const o = G.view(s, lo, T); assert.strictEqual(s.oq.why, 'concede'); assert.strictEqual(o.winner, hi); }
ok('two players: the leader can’t, the other one can, and the leader wins');
{ const s = room('oanquan', ['A', 'B']); assert(give(s, 'Zed')); const l = room('lathinh', ['A', 'B']); l.phase = 'lobby'; assert(G.act(l, 'A', { type: 'concede' }, T)); }
ok('strangers and lobbies: refused');
{ const s = room('uno', ['A', 'B', 'C']); assert(!G.view(s, 'A', T).odds); assert(give(s, 'A')); }
ok('games with no fair numbers show none');
function rich(names, bots) { const s = room('typhu', names); const t = s.tp; t.round = 14; const rich = names[0];
  const L = require('../games/odds.js'); (bots || []).forEach(n => { s.bots = s.bots || {}; s.bots[n] = true; });
  s.players.forEach(p => { p.cash = p.name === rich ? 6000 : 100; });
  return s; }
{ const s = rich(['A', 'B', 'C']); const v = G.view(s, 'B', T); if (!v.decided) console.log('typhu state keys', Object.keys(s.tp), JSON.stringify(s.tp).slice(0, 900), JSON.stringify(v.odds)); else {
  assert.ifError(give(s, 'B')); assert.strictEqual(s.phase, 'play'); let w = G.view(s, 'C', T); assert.deepStrictEqual(w.gaveUp, ['B']); assert.deepStrictEqual(w.giveUpWait, ['C']);
  assert.ifError(give(s, 'B', false)); assert.deepStrictEqual(G.view(s, 'C', T).gaveUp, []); assert.ifError(give(s, 'B')); assert.ifError(give(s, 'C')); for (let i = 0; i < 9 && s.phase === 'play'; i++) G.tick(s, T += 5000); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.tp.why || (s.tp.tally || {}).why, 'concede');
  ok('three players: both behind have to agree, a vote can be taken back'); } }
