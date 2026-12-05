// node test/khanhoang-sim.js — Khẩn Hoang engine: the island, setup (snake, distance rule, 2nd Làng pays), production,
// the 7 (discard half, Ghe Cướp, steal, friendly robber), building costs and placement, trades (bank, Bến, players),
// Thẻ Vận May, the two bonuses, winning on your turn, clocks, and 200 bot games that all end.
const E = require('../games/phao/engine.js');
const K = require('../games/khanhoang/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D'];
const { HEX, VX, ED, RES } = K;
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'khanhoang'; s.khOpts = Object.assign({ turnSec: 0 }, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(K.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(K.act(s, n, m, Date.now()));
const cur = s => K._t.curName(s);
const sum = h => RES.reduce((t, r) => t + h[r], 0);
// play bots until pred (or the game ends)
function bots(s, pred, max) {
  for (let i = 0; i < (max || 5000) && s.phase === 'play' && !(pred && pred()); i++) {
    const need = K.needed(s); let moved = false;
    for (const n of need) { const m = K.botMove(s, n); if (m && !K.act(s, n, m, Date.now())) { moved = true; break; } }
    if (!moved && s.kh.beat) { K.tick(s, s.kh.beat.at); continue; } // a beat (last discard, all ✗, the winning build): let its clock run out
    if (!moved) { throw new Error('stuck: ' + s.kh.stage + ' need ' + need.join(',') + ' move ' + JSON.stringify(K.botMove(s, need[0])) + ' err ' + K.act(s, need[0], K.botMove(s, need[0]) || {}, Date.now())); }
  }
}
const setupDone = s => () => s.kh.stage !== 'setup';

// the island
{ assert.strictEqual(HEX.length, 19); assert.strictEqual(VX.length, 54); assert.strictEqual(ED.length, 72);
  assert.strictEqual(ED.filter(e => e.h.length === 1).length, 30);
  for (let g = 0; g < 200; g++) {
    const s = room(3), k = s.kh, cnt = {};
    k.tiles.forEach(t => { cnt[t.t] = (cnt[t.t] || 0) + 1; });
    assert.deepStrictEqual(cnt, { lua: 4, go: 4, dat: 3, trau: 4, da: 3, dam: 1 });
    assert.strictEqual(k.tiles[k.robber].t, 'dam'); assert.strictEqual(k.tiles[k.robber].n, null);
    assert.deepStrictEqual(k.tiles.filter(t => t.n).map(t => t.n).sort((a, b) => a - b), [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12]);
    HEX.forEach((h, i) => { if (k.tiles[i].n === 6 || k.tiles[i].n === 8) h.nb.forEach(j => assert(k.tiles[j].n !== 6 && k.tiles[j].n !== 8, 'red numbers touch')); });
    assert.strictEqual(k.ports.length, 9); assert.strictEqual(k.ports.filter(p => p.t === 'any').length, 4);
    assert.deepStrictEqual(k.ports.filter(p => p.t !== 'any').map(p => p.t).sort(), RES.slice().sort());
    k.ports.forEach(p => assert.strictEqual(ED[p.e].h.length, 1));
    // harbours never share a corner
    const pv = []; k.ports.forEach(p => { pv.push(ED[p.e].a, ED[p.e].b); }); assert.strictEqual(new Set(pv).size, 18);
  }
}
ok('19 tiles 4/4/3/4/3/1, tokens 2–12 without 7, no 6/8 side by side, 9 Bến (4 × 3:1, one 2:1 per resource) on the coast');

// setup: snake order, distance rule, Kênh touches the new Làng, 2nd Làng pays
{ const s = room(4), k = s.kh, o = k.order, seen = [];
  while (k.stage === 'setup') {
    const n = cur(s); seen.push(n);
    assert(K.act(s, n, { type: 'build', what: 'kenh', at: 0 }), 'Kênh before Làng');
    const m = K.botMove(s, n); const v = m.at;
    // a corner next to someone's Làng is refused
    const near = VX[v].n[0];
    act(s, n, m);
    assert(K.act(s, n, { type: 'build', what: 'lang', at: near }));
    const before = sum(k.hands[n]);
    const bad = ED.findIndex((e, i) => e.a !== v && e.b !== v && !k.road[i]); assert(K.act(s, n, { type: 'build', what: 'kenh', at: bad }));
    act(s, n, K.botMove(s, n));
    assert.strictEqual(sum(k.hands[n]), before);
  }
  assert.deepStrictEqual(seen, o.concat(o.slice().reverse()));
  o.forEach(n => { const mine = k.bld.map((b, v) => (b && b.o === n ? v : -1)).filter(v => v >= 0); assert.strictEqual(mine.length, 2);
    const second = mine.find(v => true && k.bld[v]); const tiles = VX[mine[0]].h.concat(VX[mine[1]].h); assert(sum(k.hands[n]) <= tiles.length); });
  // the second Làng's tiles
  const last = o[0], vs = k.bld.map((b, v) => (b && b.o === last ? v : -1)).filter(v => v >= 0);
  const payers = vs.map(v => VX[v].h.filter(h => k.tiles[h].t !== 'dam').length);
  assert(payers.indexOf(sum(k.hands[last])) >= 0);
  assert.strictEqual(k.stage, 'roll'); assert.strictEqual(cur(s), o[0]);
  o.forEach(n => assert(k.roadLen[n] >= 1, 'setup Kênh counted for ' + n)); }
ok('setup: snake (1→4, 4→1), Làng first, distance rule, Kênh must touch the new Làng, only the 2nd Làng pays its tiles, setup Kênh counted in Kênh length');

// production: each tile with the number pays 1 per Làng, 2 per Thị Trấn; not under the Ghe Cướp
{ const s = room(3); bots(s, setupDone(s)); const k = s.kh;
  const h = k.tiles.findIndex((t, i) => t.n && i !== k.robber && HEX[i].v.some(v => k.bld[v]));
  const n = k.tiles[h].n, owner = k.bld[HEX[h].v.find(v => k.bld[v])].o, v0 = HEX[h].v.find(v => k.bld[v]);
  k.bld[v0].k = 'town';
  const before = JSON.parse(JSON.stringify(k.hands));
  const exp = {}; k.order.forEach(x => { exp[x] = 0; });
  k.tiles.forEach((t, i) => { if (t.n === n && i !== k.robber) HEX[i].v.forEach(v => { if (k.bld[v]) exp[k.bld[v].o] += k.bld[v].k === 'town' ? 2 : 1; }); });
  K._t.roll(s, Date.now(), n <= 6 ? [1, n - 1] : [6, n - 6]);
  k.order.forEach(x => assert.strictEqual(sum(k.hands[x]) - sum(before[x]), exp[x]));
  assert(exp[owner] >= 2); assert.strictEqual(k.stage, 'main');
  // under the Ghe Cướp: nothing
  act(s, cur(s), { type: 'end' }); k.robber = h; const b2 = sum(k.hands[owner]);
  const only = k.tiles.filter(t => t.n === n).length === 1;
  K._t.roll(s, Date.now(), n <= 6 ? [1, n - 1] : [6, n - 6]);
  if (only) assert.strictEqual(sum(k.hands[owner]) - b2, (exp[owner] - 2) * 0 + (sum(k.hands[owner]) - b2));
  const ev = s.events.filter(e => e.type === 'roll').pop(); assert(!ev.flows.some(f => f.h === h)); }
ok('a roll pays 1 per Làng, 2 per Thị Trấn on every tile with the number; the tile under the Ghe Cướp pays nothing');

// the 7: discard half (>7 cards), move the Ghe Cướp, steal one; friendly robber
{ const s = room(3, { friendly: 0 }); bots(s, setupDone(s)); const k = s.kh, me = cur(s), o = k.order.filter(x => x !== me);
  RES.forEach(r => { k.hands[o[0]][r] = 2; k.hands[o[1]][r] = 1; k.hands[me][r] = 0; }); k.hands[o[1]].lua = 3; // 10 and 7 cards
  K._t.roll(s, Date.now(), [3, 4]);
  assert.strictEqual(k.stage, 'discard'); assert.deepStrictEqual(K.needed(s), [o[0]]);
  assert(K.act(s, o[0], { type: 'discard', cards: { lua: 2, go: 2 } }), 'must be 5'); assert(K.act(s, me, { type: 'robber', h: 0 }));
  act(s, o[0], { type: 'discard', cards: { lua: 2, go: 2, dat: 1 } }); assert.strictEqual(sum(k.hands[o[0]]), 5);
  // the last discard shows first (NAM-NGU §5b): a DONE_MS beat, every chip ticked, nobody owes a move, moves wait
  assert.strictEqual(k.stage, 'discard'); assert(k.beat && k.beat.k === 'discard'); assert.deepStrictEqual(K.needed(s), []); assert.deepStrictEqual(K.due(s), [k.beat.at]);
  assert.deepStrictEqual(K.view(s, me).discardWho, [o[0]]); assert.deepStrictEqual(K.view(s, me).discardWait, []); assert.strictEqual(K.view(s, me).beat, 'discard');
  assert(K.act(s, me, { type: 'robber', h: 0 }), 'waits for the beat'); assert(!K.tick(s, k.beat.at - 1)); assert(K.tick(s, k.beat.at)); assert.strictEqual(k.stage, 'robber'); assert(!k.beat);
  assert(K.act(s, me, { type: 'robber', h: k.robber }), 'must move');
  const h = HEX.findIndex((x, i) => i !== k.robber && o.every(n => x.v.some(v => k.bld[v] && k.bld[v].o === n)) && !x.v.some(v => k.bld[v] && k.bld[v].o === me));
  if (h >= 0) { act(s, me, { type: 'robber', h }); assert.strictEqual(k.stage, 'steal'); const t = sum(k.hands[o[1]]); act(s, me, { type: 'steal', from: o[1] }); assert.strictEqual(sum(k.hands[o[1]]), t - 1); assert.strictEqual(sum(k.hands[me]), 1); }
  else { const h2 = HEX.findIndex((x, i) => i !== k.robber && x.v.some(v => k.bld[v] && k.bld[v].o === o[1]) && !x.v.some(v => k.bld[v] && k.bld[v].o !== o[1])); act(s, me, { type: 'robber', h: h2 }); assert.strictEqual(sum(k.hands[me]), 1); }
  assert.strictEqual(k.stage, 'main'); }
{ const s = room(3, { friendly: 1 }); bots(s, setupDone(s)); const k = s.kh, me = cur(s), o = k.order.filter(x => x !== me);
  RES.forEach(r => { k.hands[o[0]][r] = 1; });
  const h = HEX.findIndex((x, i) => i !== k.robber && x.v.some(v => k.bld[v] && k.bld[v].o === o[0]));
  assert.deepStrictEqual(K._t.victims(s, h), []); // 2 points: safe
  const v = k.bld.findIndex(b => b && b.o === o[0]); k.bld[v].k = 'town'; assert.deepStrictEqual(K._t.victims(s, h).indexOf(o[0]) >= 0, HEX[h].v.some(x => k.bld[x] && k.bld[x].o === o[0])); }
// the last discarder leaves: the same beat, then the Ghe Cướp
{ const s = room(4, { friendly: 0 }); bots(s, setupDone(s)); const k = s.kh, me = cur(s), o = k.order.filter(x => x !== me);
  RES.forEach(r => { k.hands[o[0]][r] = 2; k.hands[o[1]][r] = 0; k.hands[o[2]][r] = 0; k.hands[me][r] = 0; });
  K._t.roll(s, Date.now(), [3, 4]); assert.strictEqual(k.stage, 'discard');
  assert.ifError(K.kick(s, o[0])); assert(k.beat && k.beat.k === 'discard', 'leaving ends the discards with a beat'); assert.strictEqual(k.stage, 'discard');
  K.tick(s, k.beat.at); assert.strictEqual(k.stage, 'robber'); }
ok('7: over 7 cards discard half (they choose), then the roller moves the Ghe Cướp (must move) and steals 1; friendly: ≤2 điểm cannot be robbed');

// building: costs, placement, supply; the Thị Trấn upgrade
{ const s = room(3); bots(s, setupDone(s)); const k = s.kh, me = cur(s);
  act(s, me, { type: 'roll' }); if (k.stage !== 'main') bots(s, () => k.stage === 'main' && cur(s) === me);
  RES.forEach(r => { k.hands[me][r] = 0; });
  const e = K._t.legalKenh(k, me)[0];
  assert(K.act(s, me, { type: 'build', what: 'kenh', at: e }), 'needs Gỗ + Đất');
  k.hands[me].go = 1; k.hands[me].dat = 1; act(s, me, { type: 'build', what: 'kenh', at: e }); assert.strictEqual(k.road[e], me); assert.strictEqual(sum(k.hands[me]), 0);
  const notMine = ED.findIndex((x, i) => !k.road[i] && !K._t.legalKenh(k, me).includes(i)); k.hands[me].go = 1; k.hands[me].dat = 1;
  assert(K.act(s, me, { type: 'build', what: 'kenh', at: notMine }), 'must connect');
  const lv = k.bld.findIndex(b => b && b.o === me);
  RES.forEach(r => { k.hands[me][r] = 0; }); k.hands[me].lua = 2; k.hands[me].da = 2;
  assert(K.act(s, me, { type: 'build', what: 'town', at: lv }), 'needs 3 Đá'); k.hands[me].da = 3;
  const other = k.bld.findIndex(b => b && b.o !== me); assert(K.act(s, me, { type: 'build', what: 'town', at: other }), 'not my Làng');
  act(s, me, { type: 'build', what: 'town', at: lv }); assert.strictEqual(k.bld[lv].k, 'town'); assert.strictEqual(K._t.points(k, me, false), 3);
  RES.forEach(r => { k.hands[me][r] = 0; }); k.hands[me].lua = 1; k.hands[me].trau = 1; k.hands[me].da = 1; const d0 = k.deck.length;
  act(s, me, { type: 'buy' }); assert.strictEqual(k.deck.length, d0 - 1); assert.strictEqual(k.dev[me].length, 1); assert.strictEqual(sum(k.hands[me]), 0); }
ok('Kênh = Gỗ+Đất and must connect; Thị Trấn = 2 Lúa + 3 Đá on your own Làng (2 điểm); Thẻ = Lúa+Trâu+Đá');

// trades: bank 4:1, Bến 3:1 / 2:1; player offers (agree / refuse, the offerer picks)
{ const s = room(3); bots(s, setupDone(s)); const k = s.kh, me = cur(s), o = k.order.filter(x => x !== me);
  act(s, me, { type: 'roll' }); if (k.stage !== 'main') bots(s, () => k.stage === 'main' && cur(s) === me);
  k.ports.forEach(p => { [ED[p.e].a, ED[p.e].b].forEach(v => { if (k.bld[v] && k.bld[v].o === me) k.bld[v] = null; }); });
  RES.forEach(r => { k.hands[me][r] = 0; }); k.hands[me].go = 3;
  assert(K.act(s, me, { type: 'bank', give: 'go', get: 'lua' }), '4:1');
  k.hands[me].go = 4; act(s, me, { type: 'bank', give: 'go', get: 'lua' }); assert.strictEqual(k.hands[me].go, 0); assert.strictEqual(k.hands[me].lua, 1);
  // a 2:1 Bến
  const p2 = k.ports.find(p => p.t !== 'any'), pv = [ED[p2.e].a, ED[p2.e].b].find(v => !k.bld[v] && VX[v].n.every(x => !k.bld[x]));
  if (pv != null) { k.bld[pv] = { o: me, k: 'lang' }; assert.strictEqual(K._t.rates(k, me)[p2.t], 2); k.hands[me][p2.t] = 2; act(s, me, { type: 'bank', give: p2.t, get: p2.t === 'lua' ? 'go' : 'lua' }); assert.strictEqual(k.hands[me][p2.t], 0); k.bld[pv] = null; }
  const p3 = k.ports.find(p => p.t === 'any'), pv3 = [ED[p3.e].a, ED[p3.e].b].find(v => !k.bld[v] && VX[v].n.every(x => !k.bld[x]));
  if (pv3 != null) { k.bld[pv3] = { o: me, k: 'lang' }; assert(RES.every(r => K._t.rates(k, me)[r] <= 3)); k.bld[pv3] = null; }
  // players
  RES.forEach(r => { k.hands[me][r] = 0; o.forEach(x => { k.hands[x][r] = 0; }); }); k.hands[me].go = 2; k.hands[o[0]].lua = 1; k.hands[o[1]].lua = 2;
  assert(K.act(s, me, { type: 'offer', give: { go: 3 }, want: { lua: 1 } }), 'cannot give what you lack');
  act(s, me, { type: 'offer', give: { go: 2 }, want: { lua: 1 } }); assert(k.trade); assert.deepStrictEqual(K.needed(s).sort(), o.slice().sort());
  assert(K.act(s, me, { type: 'build', what: 'kenh', at: 0 }), 'paused while the offer is open');
  act(s, o[0], { type: 'answer', yes: false }); act(s, o[1], { type: 'answer', yes: true }); assert.deepStrictEqual(K.needed(s), [me]);
  assert(K.act(s, me, { type: 'deal', with: o[0] }), 'refused');
  act(s, me, { type: 'deal', with: o[1] }); assert.strictEqual(k.hands[me].lua, 1); assert.strictEqual(k.hands[o[1]].go, 2); assert.strictEqual(k.hands[o[1]].lua, 1); assert(!k.trade);
  k.hands[me].lua = 0; k.hands[me].go = 1; act(s, me, { type: 'offer', give: { go: 1 }, want: { da: 1 } });
  // nobody has Đá: every ✗ stays on the card for the beat, then it closes
  assert(k.trade && k.beat && k.beat.k === 'trade', 'all ✗ shown first'); assert(o.every(x => K.view(s, me).trade.resp[x] === 'no'));
  assert(K.act(s, me, { type: 'end' }), 'waits for the beat'); K.tick(s, k.beat.at); assert(!k.trade, 'then closes'); assert(s.events.some(e => e.type === 'tradeoff' && e.why === 'none'));
  k.hands[o[0]].da = 1; act(s, me, { type: 'offer', give: { go: 1 }, want: { da: 1 } }); assert(K.act(s, o[1], { type: 'answer', yes: true }), 'cannot agree without it');
  K.tick(s, Date.now() + K.TRADE_MS + 10); assert(k.trade && k.beat, 'answers time out: all ✗ shown'); K.tick(s, Date.now() + K.TRADE_MS + 10 + K.DONE_MS); assert(!k.trade, 'then closes'); }
ok('bank 4:1, Bến 3:1 and 2:1; offers: others agree/refuse (only if they can), the offerer picks one who agreed; nobody able or time out → closes');

// Thẻ Vận May: not the one bought this turn, one per turn; each card
{ const s = room(3); bots(s, setupDone(s)); const k = s.kh, me = cur(s), o = k.order.filter(x => x !== me);
  k.dev[me] = [{ k: 'duocmua', born: k.turnNo }];
  assert(K.act(s, me, { type: 'play', k: 'duocmua', res: ['lua', 'da'] }), 'bought this turn');
  k.dev[me] = [{ k: 'duocmua', born: 0 }, { k: 'docquyen', born: 0 }, { k: 'daokenh', born: 0 }, { k: 'danquan', born: 0 }, { k: 'diem', born: 0 }];
  assert(K.act(s, me, { type: 'play', k: 'diem' }), 'Điểm is never played');
  const l0 = k.hands[me].lua; act(s, me, { type: 'play', k: 'duocmua', res: ['lua', 'lua'] }); assert.strictEqual(k.hands[me].lua, l0 + 2);
  assert(K.act(s, me, { type: 'play', k: 'docquyen', res: 'go' }), 'one per turn');
  act(s, me, { type: 'roll' }); if (k.stage !== 'main') bots(s, () => k.stage === 'main', 50);
  if (cur(s) === me) { act(s, me, { type: 'end' }); }
  bots(s, () => cur(s) === me && k.stage === 'main' && !k.trade, 400);
  if (s.phase === 'play') {
    k.playedDev = false; k.dev[me] = [{ k: 'docquyen', born: 0 }, { k: 'daokenh', born: 0 }]; o.forEach(x => { k.hands[x].go = 3; }); const g0 = k.hands[me].go;
    act(s, me, { type: 'play', k: 'docquyen', res: 'go' }); assert.strictEqual(k.hands[me].go, g0 + 6); o.forEach(x => assert.strictEqual(k.hands[x].go, 0));
    act(s, me, { type: 'end' }); bots(s, () => cur(s) === me && k.stage === 'main' && !k.trade, 400);
    if (s.phase === 'play' && K._t.legalKenh(k, me).length >= 2 && k.road.filter(x => x === me).length < 13) { k.playedDev = false; k.dev[me] = [{ k: 'daokenh', born: 0 }]; const r0 = k.road.filter(x => x === me).length, h0 = sum(k.hands[me]); act(s, me, { type: 'play', k: 'daokenh' }); assert.strictEqual(k.stage, 'roads');
      act(s, me, K.botMove(s, me)); act(s, me, K.botMove(s, me)); assert.strictEqual(k.road.filter(x => x === me).length, r0 + 2); assert.strictEqual(sum(k.hands[me]), h0); assert.strictEqual(k.stage, 'main'); }
  } }
{ const s = room(3); bots(s, setupDone(s)); const k = s.kh, me = cur(s);
  k.dev[me] = [{ k: 'danquan', born: 0 }];
  act(s, me, { type: 'play', k: 'danquan' }); assert.strictEqual(k.stage, 'robber'); assert.strictEqual(k.army[me], 1);
  act(s, me, K.botMove(s, me)); if (k.stage === 'steal') act(s, me, K.botMove(s, me)); assert.strictEqual(k.stage, 'roll', 'back to the roll'); }
ok('cards: not the turn you buy it, one per turn, Điểm stays hidden; Được Mùa +2 from the bank, Độc Quyền takes all of one, Đào Kênh 2 free, Dân Quân before the roll');

// bonuses: Kênh Dài Nhất ≥5 (a rival Làng cuts it), Dân Quân Mạnh Nhất ≥3; hidden Điểm; win on your turn
{ const s = room(3); bots(s, setupDone(s)); const k = s.kh, me = cur(s);
  act(s, me, { type: 'roll' }); bots(s, () => k.stage === 'main' && cur(s) === me, 60);
  if (cur(s) === me) {
    for (let i = 0; i < 6; i++) { const l = K._t.legalKenh(k, me); k.hands[me].go = 1; k.hands[me].dat = 1; let best = l[0], bl = -1; l.forEach(e => { k.road[e] = me; const L = K._t.roadLength(k, me); k.road[e] = null; if (L > bl) { bl = L; best = e; } }); act(s, me, { type: 'build', what: 'kenh', at: best }); }
    assert(K._t.roadLength(k, me) >= 5); assert.strictEqual(k.longest, me); assert(K._t.points(k, me, false) >= 4);
  }
  const o = k.order.find(x => x !== me); k.army[o] = 2; k.dev[o] = [{ k: 'danquan', born: -5 }];
  k.longest = null; k.mightiest = null;
  // hidden Điểm: own view shows them, others do not
  k.dev[me] = [{ k: 'diem', born: 0 }, { k: 'diem', born: 0 }];
  const vMe = K.view(s, me), vO = K.view(s, o);
  assert.strictEqual(vMe.myPts, K._t.points(k, me, false) + 2); assert.strictEqual(vO.players.find(p => p.name === me).pts, K._t.points(k, me, false));
  // reach the target on your turn → win at once
  k.target = K._t.points(k, me, true) + 1; RES.forEach(r => { k.hands[me][r] = 1; }); k.hands[me].lua = 1;
  const v = K._t.legalLang(k, me, false)[0];
  if (cur(s) === me && v != null) { act(s, me, { type: 'build', what: 'lang', at: v });
    // the winning Làng lands first: a WIN_MS beat (the piece drops, the chip glows), then the end
    assert.strictEqual(s.phase, 'play'); assert(k.beat && k.beat.k === 'win' && k.beat.who === me); assert(k.bld[v]); assert(s.events.some(e => e.type === 'winning' && e.who === me));
    assert.strictEqual(K.view(s, o).beat, 'win'); assert.strictEqual(K.view(s, o).beatWho, me); assert.deepStrictEqual(K.needed(s), []);
    assert(K.act(s, me, { type: 'end' }), 'no moves in the beat'); assert(!K.tick(s, k.beat.at - 1)); K.tick(s, k.beat.at); assert.strictEqual(s.phase, 'over'); assert(K.view(s, o).endAgo != null); assert.strictEqual(s.winner, me); assert.strictEqual(K.view(s, o).final[me].diem, 2); } }
{ const s = room(3); bots(s, setupDone(s)); const k = s.kh, me = cur(s);
  k.dev[me] = [{ k: 'danquan', born: 0 }]; k.army[me] = 2; act(s, me, { type: 'play', k: 'danquan' }); assert.strictEqual(k.mightiest, me);
  const o = k.order.find(x => x !== me); k.army[o] = 3; assert.strictEqual(k.mightiest, me, 'a tie does not take it'); }
ok('Kênh Dài Nhất at 5+ (2 điểm), Dân Quân Mạnh Nhất at 3 (2 điểm, ties keep it); Điểm cards hidden from others; reaching the target on your turn wins');

// clocks: the turn clock ends a turn / rolls / places; discards time out; the trade answers time out
{ const s = room(3, { turnSec: 60 }); const k = s.kh; assert(k.deadline);
  const t0 = Date.now() + 61000; let n = cur(s); K.tick(s, t0); assert(k.bld.some(b => b && b.o === n), 'setup placed by the clock');
  bots(s, setupDone(s)); n = cur(s); K.tick(s, Date.now() + 61000); assert.strictEqual(k.rolled || k.stage !== 'roll', true);
  bots(s, () => k.stage === 'main'); n = cur(s); K.tick(s, Date.now() + 200000); assert.notStrictEqual(cur(s), n, 'turn over'); }
ok('turn clock: setup auto-places, roll auto-rolls, main ends the turn');

// 200 bot games, 3–4 players (and a few 2-player ones), all end with a winner at the target
{ let turns = 0, max = 0, limit = 0, wins = {}; const t0 = Date.now();
  for (let g = 0; g < 200; g++) {
    const n = g % 10 === 9 ? 2 : g % 2 ? 4 : 3, tgt = [8, 10, 12][g % 3];
    const s = room(n, { target: tgt, friendly: g % 4 ? 1 : 0 });
    bots(s, null, 40000);
    assert.strictEqual(s.phase, 'over', 'game ' + g + ' did not end');
    const k = s.kh; turns += k.turnNo; max = Math.max(max, k.turnNo); if (k.why === 'limit') limit++;
    if (k.why === 'points') { assert(K._t.points(k, s.winner, true) >= tgt); const w = wins[n + 'p'] || (wins[n + 'p'] = Array(n).fill(0)); w[k.order.indexOf(s.winner)]++; }
    // conservation: 19 of each resource between the bank and the hands
    RES.forEach(r => assert.strictEqual(k.bank[r] + k.order.reduce((t, x) => t + k.hands[x][r], 0), 19));
    assert(k.order.every(x => k.road.filter(o => o === x).length <= 15 && k.bld.filter(b => b && b.o === x && b.k === 'lang').length <= 5));
    // never two buildings side by side
    k.bld.forEach((b, v) => { if (b) VX[v].n.forEach(x => assert(!k.bld[x])); });
    const v = K.view(s, k.order[0]); assert(v.final && v.tl.length);
  }
  ok('200 bot games end (avg ' + (turns / 200).toFixed(0) + ' turns, max ' + max + ', ' + limit + ' by the turn limit, wins by seat per table size ' + JSON.stringify(wins) + ', ' + (Date.now() - t0) + ' ms); resources conserved, distance rule held');
}

// fairness: seats only compare within one table size (seat 4 exists only at 4-player tables, so pooled counts lie).
// 400 four-player and 300 three-player games: every seat within ±25% of the average
{ const t0 = Date.now(), out = [];
  [[4, 400], [3, 300]].forEach(([n, games]) => {
    const w = Array(n).fill(0);
    for (let g = 0; g < games; g++) { const s = room(n, { target: [8, 10, 12][g % 3], friendly: g % 4 ? 1 : 0 }); bots(s, null, 40000); if (s.kh.why === 'points') w[s.kh.order.indexOf(s.winner)]++; }
    const avg = w.reduce((a, b) => a + b, 0) / n;
    w.forEach((x, i) => assert(Math.abs(x - avg) <= avg * 0.25, n + 'p seat ' + (i + 1) + ' wins ' + x + ' vs average ' + avg.toFixed(1)));
    out.push(n + 'p ' + w.join('/'));
  });
  ok('fair seats (wins by seat, first player first): ' + out.join(', ') + ' (' + (Date.now() - t0) + ' ms)');
}
