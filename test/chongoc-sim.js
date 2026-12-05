// node test/chongoc-sim.js — Chợ Ngọc engine: seats, the deal, both auction types (who pays whom, ties, nobody bids),
// mission scrolls, laying a gem face up, the three ways the market closes, the sell-off, clocks, leaving, and hundreds of
// bot games that all end with every xu and every gem accounted for. Prints the rounds per game and seat fairness.
const E = require('../games/phao/engine.js');
const G = require('../games/chongoc/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'chongoc'; s.cqOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const sum = o => Object.keys(o).reduce((a, k) => a + o[k], 0);
const gemsIn = g => g.bag.length + sum(g.market) + Object.keys(g.hands).reduce((a, n) => a + sum(g.hands[n]), 0) + (g.stage === 'show' || g.stage === 'bid' || g.stage === 'turn' ? g.lot.gems.length : 0);
const coinsIn = g => sum(g.coins) + g.bank;
function check(s) { const g = s.cq; assert.strictEqual(coinsIn(g), g.total, 'xu conserved'); assert.strictEqual(gemsIn(g), 30, 'gems conserved');
  Object.keys(g.coins).forEach(n => assert(g.coins[n] >= 0, 'no debt')); G.GEMS.forEach(c => { assert(g.market[c] <= G.TOP); Object.keys(g.hands).forEach(n => assert(g.hands[n][c] >= 0)); }); }
const toBid = s => { assert.strictEqual(s.cq.stage, 'show'); assert(G.tick(s, s.cq.deadline)); };
const rig = (s, t) => { s.cq.lot.t = t; };

// ---- seats ----
{ const s = E.newRoom(); s.gameId = 'chongoc'; ['A', 'B'].forEach((n, i) => E.claim(s, 'c' + i, n)); assert(G.start(s)); }
{ const s = E.newRoom(); s.gameId = 'x'; NAMES.forEach((n, i) => E.claim(s, 'c' + i, n)); s.gameId = 'chongoc'; assert(G.start(s)); }
ok('3–5 merchants (2 and 6 refused)');

// ---- the deal ----
[3, 4, 5].forEach(n => { const s = room(n), g = s.cq;
  Object.keys(g.hands).forEach(nm => assert.strictEqual(sum(g.hands[nm]), G.HAND[n]));
  assert.strictEqual(sum(g.market), 1); assert.strictEqual(sum(g.coins), 20 * n); assert.strictEqual(g.deck.length, n * G.LAPS[n]); assert.strictEqual(g.deck.filter(c => c.n === 2).length, 4); assert(g.bag.length + g.lot.n >= g.deck.reduce((a, c) => a + c.n, 0));
  assert.strictEqual(g.missions.length, 3); assert.strictEqual(new Set(g.missions.map(m => m.kind)).size, 3);
  assert.strictEqual(g.stage, 'show'); assert.strictEqual(g.cardNo, 1); check(s);
  const v = G.view(s, 'A'); assert(v.myHand); assert.strictEqual(v.players.find(p => p.name === 'B').coins, null); assert.strictEqual(v.players.find(p => p.name === 'B').hand, null);
  assert.strictEqual(v.players.find(p => p.name === 'A').coins, 20); });
ok('hands 3/3/2 secret, 20 xu each (secret), one gem opens the market, 12/12/15 cards (equal turns as người rao), 3 different scrolls');

// ---- once around ----
{ const s = room(4); const g = s.cq; g.auc = 0; g.lot.by = 'A'; g.order = ['B', 'C', 'D', 'A']; rig(s, 'round'); toBid(s);
  assert.strictEqual(g.stage, 'turn'); assert.deepStrictEqual(G.needed(s), ['B']);
  assert(G.act(s, 'C', { type: 'bid', amt: 3 })); // not C's turn
  assert.ifError(G.act(s, 'B', { type: 'bid', amt: 4 })); assert(G.act(s, 'C', { type: 'bid', amt: 4 })); // must beat 4
  assert(G.act(s, 'C', { type: 'bid', amt: 99 })); // more than C has
  assert.ifError(G.act(s, 'C', { type: 'bid', amt: 7 })); assert.ifError(G.act(s, 'D', { type: 'pass' }));
  assert.deepStrictEqual(G.needed(s), ['A']); assert.ifError(G.act(s, 'A', { type: 'pass' }));
  assert.strictEqual(g.stage, 'sold'); assert.strictEqual(g.coins.C, 13 + g.sale.claimed.reduce((a, x) => a + x.bonus, 0)); assert.strictEqual(g.coins.A, 27); assert.strictEqual(g.bank, 0 - g.sale.claimed.reduce((a, x) => a + x.bonus, 0) + 0);
  check(s); }
{ const s = room(3); const g = s.cq; g.lot.by = 'A'; g.order = ['B', 'C', 'A']; rig(s, 'round'); toBid(s);
  G.act(s, 'B', { type: 'bid', amt: 2 }); G.act(s, 'C', { type: 'pass' }); G.act(s, 'A', { type: 'bid', amt: 5 });
  assert.strictEqual(g.sale.who, 'A'); assert.strictEqual(g.sale.to, null); assert.strictEqual(g.coins.B, 20); check(s); }
{ const s = room(3); const g = s.cq; g.lot.by = 'A'; g.order = ['B', 'C', 'A']; rig(s, 'round'); toBid(s); const had = sum(g.hands.A);
  ['B', 'C', 'A'].forEach(n => G.act(s, n, { type: 'pass' })); assert.strictEqual(g.sale.who, 'A'); assert.strictEqual(g.sale.price, 0); assert(g.sale.free);
  assert.strictEqual(sum(g.hands.A), had + g.lot.gems.length); check(s); }
ok('once around: in order from left of the người rao, raise or pass once, người rao last; pays the người rao (or the market); nobody → người rao free');

// ---- sealed ----
{ const s = room(4); const g = s.cq; g.lot.by = 'B'; g.order = ['C', 'D', 'A', 'B']; rig(s, 'sealed'); toBid(s);
  assert.strictEqual(g.stage, 'bid'); assert.deepStrictEqual(G.needed(s).sort(), ['A', 'B', 'C', 'D']);
  G.act(s, 'A', { type: 'bid', amt: 6 }); assert(G.act(s, 'A', { type: 'bid', amt: 7 })); // once only
  const v = G.view(s, 'C'); assert.strictEqual(v.players.find(p => p.name === 'A').bid, true); assert.strictEqual(v.players.find(p => p.name === 'A').sealed, null); // who, not how much
  G.act(s, 'C', { type: 'bid', amt: 6 }); G.act(s, 'D', { type: 'pass' }); G.act(s, 'B', { type: 'bid', amt: 2 });
  assert.strictEqual(g.stage, 'sold'); assert.strictEqual(g.sale.who, 'C'); // tie 6–6: C sits before A from the người rao B
  assert.strictEqual(g.coins.C, 14 + g.sale.claimed.reduce((a, x) => a + x.bonus, 0)); assert.strictEqual(g.coins.B, 20); assert.strictEqual(G.view(s, 'D').players.find(p => p.name === 'A').sealed, 6); check(s); }
{ const s = room(3); const g = s.cq; g.lot.by = 'B'; g.order = ['C', 'A', 'B']; rig(s, 'sealed'); toBid(s);
  G.act(s, 'A', { type: 'bid', amt: 3 }); G.act(s, 'B', { type: 'bid', amt: 3 }); G.act(s, 'C', { type: 'bid', amt: 1 }); assert.strictEqual(g.sale.who, 'B'); check(s); }
{ const s = room(3, { bidSec: 15 }); const g = s.cq; g.lot.by = 'A'; g.order = ['B', 'C', 'A']; rig(s, 'sealed'); toBid(s); G.act(s, 'B', { type: 'bid', amt: 4 });
  assert(G.tick(s, g.deadline)); assert.strictEqual(g.stage, 'sold'); assert.strictEqual(g.sale.who, 'B'); check(s); }
ok('sealed: everyone once, secret (who has bid shows, not how much), the highest pays the market, tie → người rao then round; the clock bids 0');

// ---- missions ----
{ const s = room(3); const g = s.cq; g.missions = [{ id: 0, kind: 'pair', need: ['ruby', 'ruby'], bonus: 5, by: null }, { id: 1, kind: 'five', bonus: 12, by: null }, { id: 2, kind: 'three', bonus: 8, by: null }];
  g.hands.A = { ruby: 1, sapphire: 1, emerald: 1, amethyst: 1, topaz: 0 }; g.lot.by = 'B'; g.order = ['C', 'A', 'B'];
  g.bag.push(...g.lot.gems); g.lot.gems = ['ruby', 'topaz']; g.bag.splice(g.bag.indexOf('ruby'), 1); g.bag.splice(g.bag.indexOf('topaz'), 1); g.lot.t = 'round'; toBid(s);
  G.act(s, 'C', { type: 'pass' }); G.act(s, 'A', { type: 'bid', amt: 3 }); G.act(s, 'B', { type: 'pass' });
  assert.deepStrictEqual(g.sale.claimed.map(x => x.id), [0, 1]); assert.strictEqual(g.coins.A, 20 - 3 + 5 + 12); assert.strictEqual(g.bank, -17); assert.strictEqual(coinsIn(g), g.total);
  assert(G.meets({ kind: 'twopair' }, { ruby: 2, sapphire: 2 })); assert(!G.meets({ kind: 'twopair' }, { ruby: 4 })); assert(G.meets({ kind: 'trio3', need: ['ruby', 'topaz', 'emerald'] }, { ruby: 1, topaz: 1, emerald: 1 })); }
ok('scrolls: claimed by the winner the moment they hold the set, once, bonus from the market');

// ---- the reveal ----
{ const s = room(3, { bidSec: 15 }); const g = s.cq; g.auc = 0; g.lot.by = 'A'; g.order = ['B', 'C', 'A']; rig(s, 'round'); toBid(s);
  G.act(s, 'B', { type: 'bid', amt: 2 }); G.act(s, 'C', { type: 'pass' }); G.act(s, 'A', { type: 'pass' }); assert(G.tick(s, g.deadline)); assert.strictEqual(g.stage, 'reveal');
  assert.deepStrictEqual(G.needed(s), ['B']); const have = G.GEMS.find(c => g.hands.B[c]), none = G.GEMS.find(c => !g.hands.B[c]);
  if (none) assert(G.act(s, 'B', { type: 'lay', c: none })); assert(G.act(s, 'A', { type: 'lay', c: have }));
  const m0 = g.market[have]; assert.ifError(G.act(s, 'B', { type: 'lay', c: have })); assert.strictEqual(g.market[have], m0 + 1); assert.strictEqual(g.stage, 'market');
  assert(G.tick(s, g.deadline)); assert.strictEqual(g.stage, 'show'); assert.strictEqual(g.lot.by, 'B'); check(s); }
{ const s = room(3, { bidSec: 15 }); const g = s.cq; g.lot.by = 'A'; g.order = ['B', 'C', 'A']; rig(s, 'round'); toBid(s); ['B', 'C', 'A'].forEach(n => G.act(s, n, { type: 'pass' }));
  G.tick(s, g.deadline); const before = sum(g.market); assert(G.tick(s, g.deadline)); assert.strictEqual(sum(g.market), before + 1); }
ok('the winner lays one of their own gems face up (the clock picks for them); the next seat rao next');

// ---- the market closes ----
{ const s = room(3); const g = s.cq; g.market.ruby = 4; g.hands.A.ruby = 1; g.lot.by = 'B'; g.order = ['C', 'A', 'B']; rig(s, 'round'); toBid(s);
  G.act(s, 'C', { type: 'pass' }); G.act(s, 'A', { type: 'bid', amt: 1 }); G.act(s, 'B', { type: 'pass' }); G.tick(s, g.deadline);
  G.act(s, 'A', { type: 'lay', c: 'ruby' }); assert.strictEqual(g.market.ruby, 5); G.tick(s, g.deadline); assert.strictEqual(s.phase, 'over'); assert.strictEqual(g.why, 'top');
  const v = G.view(s, 'B'); v.players.forEach(p => { assert(p.hand); assert.strictEqual(p.chips, g.coins[p.name] + G.GEMS.reduce((a, c) => a + g.hands[p.name][c] * G.CHART[g.market[c]], 0)); }); }
{ const s = room(3); const g = s.cq; g.cardNo = g.deck.length; g.stage = 'market'; g.deadline = 1; g.bag.push(...g.lot.gems); assert(G.tick(s, 2)); assert.strictEqual(g.why, 'deck'); }
{ const s = room(3); const g = s.cq; g.cardNo = 3; g.deck[3] = { t: 'round', n: 2 }; g.bag.push(...g.lot.gems); const extra = g.bag.splice(1); Object.keys(g.hands).forEach(() => {}); g.hands.A.ruby += extra.length; g.stage = 'market'; g.deadline = 1; assert(G.tick(s, 2)); assert.strictEqual(g.why, 'bag'); }
ok('the market closes at 5 face up, when the cards run out, or when the bag can\'t fill the next card; the sell-off adds every stash at the chart');

// ---- leaving ----
{ const s = room(4); const g = s.cq; g.lot.by = 'A'; g.order = ['B', 'C', 'D', 'A']; rig(s, 'round'); toBid(s); assert.ifError(G.kick(s, 'B')); assert.deepStrictEqual(G.needed(s), ['C']);
  ['C', 'D', 'A'].forEach(n => G.act(s, n, { type: 'pass' })); assert.strictEqual(g.stage, 'sold'); check(s); }
{ const s = room(3); assert.ifError(G.kick(s, 'B')); assert.ifError(G.kick(s, 'C')); assert.strictEqual(s.phase, 'over'); }
ok('a merchant who leaves passes by themselves; one merchant left closes the market');

// ---- reserved moves ----
{ const s = room(3); ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping'].forEach(t => assert.strictEqual(G.act(s, 'A', { type: t }), 'Not a move')); }
ok('reserved message types are not moves');

// ---- hundreds of bot games ----
function play(n, seed, o) {
  const s = room(n, o || {}); let t = Date.now(), steps = 0; const first = s.cq.lot.by;
  while (s.phase === 'play' && steps++ < 5000) {
    const need = G.needed(s);
    if (need.length) { const nm = need[Math.floor(Math.random() * need.length)], m = G.botMove(s, nm); assert(m, 'bot has a move for ' + nm + ' in ' + s.cq.stage); assert.ifError(G.act(s, nm, m, t)); t += 4000; }
    else { assert(s.cq.deadline, 'a beat with no clock in ' + s.cq.stage); t = Math.max(t, s.cq.deadline); assert(G.tick(s, t)); }
    if (s.phase === 'play') check(s);
  }
  assert.strictEqual(s.phase, 'over', 'game ended');
  return { s, first };
}
const report = [];
[3, 4, 5].forEach(n => {
  const N = 400, wins = Array(n).fill(0), fromFirst = Array(n).fill(0), why = {}; let rounds = 0, totalWin = 0, freeN = 0, scrolls = 0, sealedP = 0, sealedN = 0, roundP = 0, roundN = 0, top = 0;
  for (let i = 0; i < N; i++) {
    const { s, first } = play(n);
    const g = s.cq; rounds += g.sales.length; why[g.why] = (why[g.why] || 0) + 1;
    const fi = s.players.findIndex(p => p.name === first);
    g.winners.forEach(w => { const k = s.players.findIndex(p => p.name === w); wins[k] += 1 / g.winners.length; fromFirst[(k - fi + n) % n] += 1 / g.winners.length; });
    totalWin += s.players.find(p => p.place === 1).chips; scrolls += g.missions.filter(m => m.by).length; top += Math.max(...G.GEMS.map(c => g.market[c]));
    g.sales.forEach(x => { if (!x.price) freeN++; if (x.t === 'sealed') { sealedP += x.price; sealedN++; } else { roundP += x.price; roundN++; } });
    assert.strictEqual(sum(g.coins) + g.bank, g.total);
  }
  const pct = a => a.map(x => (100 * x / N).toFixed(0) + '%').join(' ');
  report.push(n + 'p: ' + (rounds / N).toFixed(1) + ' phiên/game · ends ' + JSON.stringify(why) + ' · winner ' + (totalWin / N).toFixed(0) + ' xu · scrolls ' + (scrolls / N).toFixed(1) + '/3 · free lots ' + (100 * freeN / rounds).toFixed(0) + '% · avg price sealed ' + (sealedP / sealedN).toFixed(1) + ' once-around ' + (roundP / roundN).toFixed(1) + ' · hottest colour ' + (top / N).toFixed(1) + ' face up');
  report.push('    wins by seat ' + pct(wins) + ' · by seat from the first người rao ' + pct(fromFirst));
});
ok('1,200 bot games (400 each at 3, 4, 5) all end; xu and gems conserved at every step; nobody in debt');
report.forEach(l => console.log(l));
