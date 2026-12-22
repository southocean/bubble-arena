// node test/cuopqua-sim.js — Cướp Quà: everyone gets exactly one present, never their own, never a straight swap; people leaving, the host stopping, time running out
const assert = require('assert');
const E = require('../games/phao/engine.js');
const G = require('../games/cuopqua/engine.js')(E);
let T = 1e12; const real = Date.now; Date.now = () => T;
const rnd = n => Math.floor(Math.random() * n);
function room(n, o) { const s = E.newRoom(); s.gameId = 'cuopqua'; s.gqOpts = Object.assign({}, o || {}); for (let i = 0; i < n; i++) E.claim(s, 'c' + i, 'P' + i); return s; }
function check(s, n) {
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.players.length, n);
  const v = G.view(s, null, T), by = {};
  assert.strictEqual(new Set(v.gifts.map(x => x.by)).size, n);
  v.gifts.forEach(x => { assert(x.holder, 'a present without an owner'); assert(!by[x.holder], 'two presents for one'); by[x.holder] = x.by; });
  Object.keys(by).forEach(a => { assert.notStrictEqual(by[a], a, 'own present'); assert.notStrictEqual(by[by[a]], a, 'straight swap'); });
  assert.strictEqual(Object.keys(by).length, n);
}
let games = 0, steals = 0, maxMoves = 0;
for (let k = 0; k < 6000; k++) {
  const n = 3 + rnd(k % 20 ? 8 : 14), s = room(n, { steals: rnd(3) }); assert.ifError(G.start(s));
  const mode = k % 6; let moves = 0, N = n;
  while (s.phase === 'play') {
    assert(++moves < 400, 'never ends');
    const g = s.gq;
    if (mode === 1 && Math.random() < 0.06) { const p = s.players[rnd(s.players.length)]; if (!p.gone) { const wrap = g.stage === 'wrap'; G.kick(s, p.name); if (wrap) N--; continue; } }
    if (mode === 2 && Math.random() < 0.05) { assert.ifError(G.act(s, G.view(s, null, T).host, { type: 'endgame' }, T)); continue; }
    if (g.stage === 'turn') {
      const c = g.cur; assert(G.boxes(s, c).length, 'stuck: no box to open');
      g.gifts.forEach((x, i) => { if (G.why(s, c, i)) { const snap = JSON.stringify(s); assert(G.act(s, c, { type: 'take', i }, T)); assert.strictEqual(JSON.stringify(s), snap); } });
      const other = s.players.find(p => p.name !== c && !p.gone); if (other) assert(G.act(s, other.name, { type: 'take', i: 0 }, T));
      const ov = G.view(s, 'P0', T); ov.gifts.forEach(x => { if (!x.holder) assert.strictEqual(x.by, null, 'leaks who brought it'); });
      if (mode === 3) { const l = G.loot(s, c); if (l.length) { assert.ifError(G.act(s, c, { type: 'take', i: l[rnd(l.length)] }, T)); steals++; continue; } } // always steal
    }
    const nd = G.needed(s);
    if (nd.length && mode !== 4) { const m = G.botMove(s, nd[0]); if (m.type === 'take' && g.gifts[m.i].holder) steals++; assert.ifError(G.act(s, nd[0], m, T)); }
    else { T = g.deadline; assert(G.tick(s, T)); }
  }
  maxMoves = Math.max(maxMoves, moves);
  if (s.players.length >= 3) { check(s, N); games++; }
}
{ const s = room(2); assert(G.start(s)); }
Date.now = real;
console.log('ok', games, 'games,', steals, 'steals, longest', maxMoves, 'steps');
