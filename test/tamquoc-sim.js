// node test/tamquoc-sim.js — Tam Quốc engine: roles, generals and skills, distance, Sát/Né, Rượu, Mưa Tên, duels, Sấm Sét, Giáp,
// rescue, deaths, rewards, who wins; then hundreds of bot games (length, win rate per role and per general, seat fairness)
const E = require('../games/phao/engine.js');
const G = require('../games/tamquoc/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'K', 'M'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'tamquoc'; s.tqOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
// the beats (every pick in, every answer in) end by the clock: settle() runs them out so the rule checks read the next state
const settle = s => { const g = s.tq; if (!g || s.phase !== 'play') return; if (g.pend && g.pend.doneAt) G.tick(s, g.pend.doneAt + 1); else if (g.stage === 'pick' && g.pickDone) G.tick(s, g.deadline + 1); };
const act = (s, n, m) => { assert.ifError(G.act(s, n, m, Date.now())); settle(s); };
const C = (t, id) => ({ id: id || 1000 + Math.floor(Math.random() * 1e6), t });
// a dealt game with fixed roles (A = Chúa Công), generals only where given (else the plain 4-máu Tướng), empty hands
function rig(n, heroes, roles) {
  const s = room(n, { turnSec: 0 }), g = s.tq, R = roles || ['mc', 'pd', 'pd', 'md', 'hp', 'pd', 'hp', 'pd'];
  g.order.forEach(x => { g.p[x].hero = g.p[x].offer[0]; });
  G.tick(s, g.deadline + 1); // the clock picks for everyone: the deal
  g.order.forEach((x, i) => { const p = g.p[x]; p.role = R[i]; p.hero = (heroes && heroes[x]) || null; p.max = (p.hero ? G.HEROES[p.hero].hp : 4) + (p.role === 'mc' ? 1 : 0); p.hp = p.max; p.hand.forEach(c => g.disc.push(c)); p.hand = []; });
  g.mc = 'A'; g.turn = 'A'; g.sub = 'play'; g.sat = 0; g.pend = null; g.wine = false; g.drank = false;
  return s;
}
const give = (s, n, ...ts) => ts.map(t => { const c = C(t); s.tq.p[n].hand.push(c); return c.id; });
const hp = (s, ...ns) => ns.map(x => s.tq.p[x].hp);

// roles and generals
for (let n = 4; n <= 8; n++) {
  const s = room(n), g = s.tq, roles = g.order.map(x => g.p[x].role).sort().join(',');
  assert.strictEqual(roles, G.ROLES[n].slice().sort().join(','));
  assert.strictEqual(g.stage, 'pick'); const all = [].concat(...g.order.map(x => g.p[x].offer)); assert.strictEqual(new Set(all).size, all.length); assert.strictEqual(all.length, Math.min(8, 2 * n));
  g.order.forEach(x => assert(g.p[x].offer.length >= 1 && g.p[x].offer.length <= 2));
  const v = G.view(s, g.order[1]); assert.strictEqual(v.seatsV.find(x => x.name === g.mc).role, 'mc');
  g.order.filter(x => x !== g.order[1] && x !== g.mc).forEach(x => assert.strictEqual(v.seatsV.find(y => y.name === x).role, null));
  assert(G.act(s, g.order[0], { type: 'pick', hero: 'nope' }));
  g.order.forEach(x => act(s, x, { type: 'pick', hero: g.p[x].offer[g.p[x].offer.length - 1] }));
  assert.strictEqual(g.stage, 'play'); assert.strictEqual(g.turn, g.mc);
  g.order.forEach(x => { const p = g.p[x]; assert.strictEqual(p.max, G.HEROES[p.hero].hp + (p.role === 'mc' ? 1 : 0)); });
  assert.strictEqual(g.p[g.mc].hand.length, g.p[g.mc].max + (g.p[g.mc].hero === 'giacat' ? 3 : 2));
}
{ const s = E.newRoom(); s.gameId = 'tamquoc'; ['A', 'B', 'C'].forEach((n, i) => E.claim(s, 'c' + i, n)); assert(G.start(s)); }
{ const s = E.newRoom(); s.gameId = 'tamquoc'; NAMES.concat(['Z']).forEach((n, i) => E.claim(s, 'c' + i, n)); if (E.seatOrder(s).length > 8) assert(G.start(s)); }
// the last pick shows for a beat (every ✓, no clock), then the deal
{ const s = room(4), g = s.tq; g.order.forEach(x => assert.ifError(G.act(s, x, { type: 'pick', hero: g.p[x].offer[0] }, Date.now())));
  assert.strictEqual(g.stage, 'pick'); assert(g.pickDone); assert.deepStrictEqual(G.needed(s), []); const v = G.view(s, g.order[0]); assert(v.pickDone); assert.strictEqual(v.ms, null); assert(v.seatsV.every(x => x.picked));
  assert(G.act(s, g.order[0], { type: 'pick', hero: g.p[g.order[0]].offer[0] })); assert.deepStrictEqual(G.due(s), [g.deadline]); assert(g.deadline - Date.now() <= G.DONE_MS);
  assert(!G.tick(s, Date.now())); assert(G.tick(s, g.deadline + 1)); assert.strictEqual(g.stage, 'play'); }
{ const s = room(4); s.tq.deadline = Date.now() - 1; G.tick(s, Date.now()); assert.strictEqual(s.tq.stage, 'play'); assert(s.tq.order.every(x => s.tq.p[x].hero)); }
{ const s = room(4); assert.strictEqual(s.tq.deck.length, 80); assert.strictEqual(G.DECK_N, 80); }
ok('roles 4–8 as specified; Chúa Công seen by all, others hidden; pick 1 of 2 generals, never twice at a table (clock picks the first); +1 máu for Chúa Công; 4 cards dealt; 80 cards');

// distance and range
{ const s = rig(6), D = (a, b) => G.dist(s, a, b);
  assert.strictEqual(D('A', 'B'), 1); assert.strictEqual(D('A', 'C'), 2); assert.strictEqual(D('A', 'D'), 3); assert.strictEqual(D('A', 'F'), 2); assert.strictEqual(D('A', 'H'), 1);
  s.tq.p.B.eq.nguathu = C('nguathu'); assert.strictEqual(D('A', 'B'), 2); assert.strictEqual(D('B', 'A'), 1);
  s.tq.p.A.eq.nguacong = C('nguacong'); assert.strictEqual(D('A', 'B'), 1); assert.strictEqual(D('A', 'C'), 1); assert.strictEqual(D('A', 'H'), 1);
  s.tq.p.B.alive = false; assert.strictEqual(D('A', 'C'), 1); s.tq.p.A.eq.nguacong = null; assert.strictEqual(D('A', 'C'), 1); assert.strictEqual(D('A', 'D'), 2);
  assert.strictEqual(G.range(s, 'A'), 1); s.tq.p.A.eq.w = C('daidao'); assert.strictEqual(G.range(s, 'A'), 3); }
{ const s = rig(5, { A: 'tonthuong' }); assert.strictEqual(G.range(s, 'A'), 3); }
ok('distance: shortest way round the living, Chiến Mã +1 to be reached, Khoái Mã −1, min 1; weapon range; Tôn Thượng Hương +2');

// Sát: range, one a turn, Né or lose 1; the skills that touch it
{ const s = rig(5); const [c1, c2] = give(s, 'A', 'sat', 'sat');
  assert(G.act(s, 'A', { type: 'play', id: c1, to: 'C' })); // out of range (2)
  act(s, 'A', { type: 'play', id: c1, to: 'B' }); assert.strictEqual(s.tq.pend.kind, 'sat'); assert.deepStrictEqual(G.needed(s), ['B']);
  assert(G.act(s, 'A', { type: 'end' })); // waiting for B
  const [d] = give(s, 'B', 'ne'); act(s, 'B', { type: 'resp', ids: [d] }); assert.strictEqual(s.tq.p.B.hp, 4); assert.strictEqual(s.tq.pend, null);
  assert(G.act(s, 'A', { type: 'play', id: c2, to: 'B' })); // one a turn
  s.tq.p.A.eq.w = C('lienno'); act(s, 'A', { type: 'play', id: c2, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] }); assert.strictEqual(s.tq.p.B.hp, 3); }
{ const s = rig(5, { A: 'truongphi' }); give(s, 'A', 'sat', 'sat').forEach(id => { act(s, 'A', { type: 'play', id, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] }); }); assert.strictEqual(s.tq.p.B.hp, 2);
  assert(s.events.some(e => e.type === 'skill' && e.sk === 'truongphi')); }
{ const s = rig(5, { B: 'trieuvan' }); const [c] = give(s, 'A', 'sat'), [x] = give(s, 'B', 'sat'); act(s, 'A', { type: 'play', id: c, to: 'B' }); act(s, 'B', { type: 'resp', ids: [x] }); assert.strictEqual(s.tq.p.B.hp, 4);
  assert(s.events.some(e => e.type === 'skill' && e.sk === 'trieuvan')); }
{ const s = rig(5); const [c] = give(s, 'A', 'sat'); const [x] = give(s, 'B', 'sat'); act(s, 'A', { type: 'play', id: c, to: 'B' }); assert(G.act(s, 'B', { type: 'resp', ids: [x] })); }
{ const s = rig(5); const [c] = give(s, 'A', 'sat'); act(s, 'A', { type: 'play', id: c, to: 'B' }); s.tq.pend.deadline = Date.now() - 1; G.tick(s, Date.now()); settle(s); assert.strictEqual(s.tq.p.B.hp, 3); assert.strictEqual(s.tq.pend, null); }
// Quan Vũ: 2 Né or the hit
{ const s = rig(5, { A: 'quanvu' }); const [c] = give(s, 'A', 'sat'), [n1, n2] = give(s, 'B', 'ne', 'ne'); act(s, 'A', { type: 'play', id: c, to: 'B' });
  assert.strictEqual(G.view(s, 'B').myResp.k, 2); assert(G.act(s, 'B', { type: 'resp', ids: [n1] })); act(s, 'B', { type: 'resp', ids: [n1, n2] }); assert.strictEqual(s.tq.p.B.hp, 4); assert.strictEqual(s.tq.p.B.hand.length, 0); }
{ const s = rig(5, { A: 'quanvu' }); const [c] = give(s, 'A', 'sat'); give(s, 'B', 'ne'); act(s, 'A', { type: 'play', id: c, to: 'B' }); assert.strictEqual(G.view(s, 'B').myResp.ids, null); act(s, 'B', { type: 'resp', ids: [] }); assert.strictEqual(s.tq.p.B.hp, 3); }
// Hứa Chử: a Sát that lands costs 2; Rượu +1 on top (3); a Né still stops it
{ const s = rig(5, { A: 'huchu' }); const [c] = give(s, 'A', 'sat'); act(s, 'A', { type: 'play', id: c, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] }); assert.strictEqual(s.tq.p.B.hp, 2); }
{ const s = rig(5, { A: 'huchu' }); const [r, c] = give(s, 'A', 'ruou', 'sat'); act(s, 'A', { type: 'play', id: r }); act(s, 'A', { type: 'play', id: c, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] }); assert.strictEqual(s.tq.p.B.hp, 1); }
// Rượu: next Sát +1, once a turn, gone after that Sát; at 0 máu it saves you
{ const s = rig(5); s.tq.p.A.eq.w = C('lienno'); const [r, r2, c1, c2] = give(s, 'A', 'ruou', 'ruou', 'sat', 'sat'); act(s, 'A', { type: 'play', id: r }); assert(G.view(s, 'B').seatsV.find(x => x.name === 'A').wine);
  assert(G.act(s, 'A', { type: 'play', id: r2 })); act(s, 'A', { type: 'play', id: c1, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] }); assert.strictEqual(s.tq.p.B.hp, 2);
  act(s, 'A', { type: 'play', id: c2, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] }); assert.strictEqual(s.tq.p.B.hp, 1); }
{ const s = rig(5); const [r, c] = give(s, 'A', 'ruou', 'sat'), [d] = give(s, 'B', 'ne'); act(s, 'A', { type: 'play', id: r }); act(s, 'A', { type: 'play', id: c, to: 'B' }); act(s, 'B', { type: 'resp', ids: [d] }); assert.strictEqual(s.tq.p.B.hp, 4); }
ok('Sát: only in range, once a turn (Trương Phi / Liên Nỏ: no limit); Né or −1; Triệu Vân swaps Sát/Né; Quan Vũ needs 2 Né; Hứa Chử −2; Rượu +1 once a turn; the clock takes the hit');

// Mưa Tên and duels; the beat
{ const s = rig(5); const [a] = give(s, 'A', 'muaten'); give(s, 'C', 'ne'); act(s, 'A', { type: 'play', id: a });
  assert.deepStrictEqual(G.needed(s).sort(), ['B', 'C', 'D', 'F']);
  act(s, 'C', { type: 'resp', ids: [s.tq.p.C.hand[0].id] }); ['B', 'D', 'F'].forEach(x => act(s, x, { type: 'resp', ids: [] }));
  assert.deepStrictEqual(hp(s, 'A', 'B', 'C', 'D', 'F'), [5, 3, 4, 3, 3]); assert.strictEqual(s.tq.pend, null); }
{ const s = rig(5); const [q] = give(s, 'A', 'quyetdau'); give(s, 'A', 'sat'); give(s, 'D', 'sat', 'sat'); act(s, 'A', { type: 'play', id: q, to: 'D' });
  assert.deepStrictEqual(G.needed(s), ['D']); act(s, 'D', { type: 'resp', ids: [s.tq.p.D.hand[0].id] }); assert.deepStrictEqual(G.needed(s), ['A']);
  act(s, 'A', { type: 'resp', ids: [s.tq.p.A.hand.find(c => c.t === 'sat').id] }); act(s, 'D', { type: 'resp', ids: [s.tq.p.D.hand[0].id] }); act(s, 'A', { type: 'resp', ids: [] });
  assert.strictEqual(s.tq.p.A.hp, 4); assert.strictEqual(s.tq.p.D.hp, 4); assert.strictEqual(s.tq.pend, null); }
{ const s = rig(5); s.tqOpts = { turnSec: 30 }; s.tq.deadline = Date.now() + 20000; const [a] = give(s, 'A', 'muaten'); assert.ifError(G.act(s, 'A', { type: 'play', id: a }, Date.now()));
  ['B', 'C', 'D', 'F'].forEach(x => assert.ifError(G.act(s, x, { type: 'resp', ids: [] }, Date.now())));
  const pd = s.tq.pend; assert(pd && pd.doneAt); assert.deepStrictEqual(pd.wait, []); assert.deepStrictEqual(G.needed(s), []); assert.deepStrictEqual(G.due(s), [pd.doneAt]);
  const v = G.view(s, 'B'); assert(v.pend.done); assert.strictEqual(v.ms, null); assert.strictEqual(Object.keys(v.pend.res).length, 4);
  assert(G.act(s, 'A', { type: 'end' })); assert(!G.tick(s, Date.now())); assert(G.tick(s, pd.doneAt + 1)); assert.strictEqual(s.tq.pend, null); assert(s.tq.deadline > pd.doneAt); act(s, 'A', { type: 'end' }); }
{ const s = rig(5); const [c] = give(s, 'A', 'sat'), [d] = give(s, 'B', 'ne'); assert.ifError(G.act(s, 'A', { type: 'play', id: c, to: 'B' }, Date.now())); assert.ifError(G.act(s, 'B', { type: 'resp', ids: [d] }, Date.now()));
  const v = G.view(s, 'C'); assert(v.pend.done); assert.strictEqual(v.pend.cardId, c); assert.deepStrictEqual(v.pend.ans.map(x => x.id), [d]);
  settle(s); assert.strictEqual(s.tq.pend, null); const sw = s.events.filter(e => e.type === 'sweep').pop(); assert.deepStrictEqual(sw.cards.map(x => x.id), [c, d]); assert.strictEqual(sw.pend.kind, 'sat'); }
ok('Mưa Tên: everyone else Né or −1 (at once); Quyết Đấu alternates, first out loses 1; every answer stays for a beat (no clock); the cards are swept together');

// Đào, Lưu Bị, Trộm, Phá, equipment, Giáp
{ const s = rig(5); const [r, r2] = give(s, 'A', 'dao', 'dao'); assert(G.act(s, 'A', { type: 'play', id: r })); s.tq.p.A.hp = 3; act(s, 'A', { type: 'play', id: r }); assert.strictEqual(s.tq.p.A.hp, 4);
  s.tq.p.B.hp = 2; assert(G.act(s, 'A', { type: 'play', id: r2, to: 'B' })); }
{ const s = rig(5, { A: 'luubi' }); const [r] = give(s, 'A', 'dao'); s.tq.p.B.hp = 1; const h = s.tq.p.A.hand.length; act(s, 'A', { type: 'play', id: r, to: 'B' }); assert.strictEqual(s.tq.p.B.hp, 2); assert.strictEqual(s.tq.p.A.hand.length, h); }
{ const s = rig(5); const [t, t2] = give(s, 'A', 'trom', 'trom'); give(s, 'C', 'ne'); assert(G.act(s, 'A', { type: 'play', id: t, to: 'C' })); give(s, 'B', 'dao'); s.tq.p.B.eq.w = C('cung');
  act(s, 'A', { type: 'play', id: t, to: 'B', what: 'w' }); assert.strictEqual(s.tq.p.B.eq.w, null); assert(s.tq.p.A.hand.some(c => c.t === 'cung'));
  act(s, 'A', { type: 'play', id: t2, to: 'B', what: 'hand' }); assert.strictEqual(s.tq.p.B.hand.length, 0); }
{ const s = rig(5); const [p1] = give(s, 'A', 'pha'); s.tq.p.D.eq.giap = C('giap'); act(s, 'A', { type: 'play', id: p1, to: 'D', what: 'giap' }); assert.strictEqual(s.tq.p.D.eq.giap, null); assert.strictEqual(s.tq.disc[s.tq.disc.length - 1].t, 'giap'); }
{ const s = rig(5); const [k, t, n1, n2] = give(s, 'A', 'kiem', 'daidao', 'nguathu', 'nguathu'); act(s, 'A', { type: 'play', id: k }); act(s, 'A', { type: 'play', id: t }); assert.strictEqual(s.tq.p.A.eq.w.t, 'daidao');
  assert.strictEqual(s.tq.disc[s.tq.disc.length - 1].t, 'kiem'); act(s, 'A', { type: 'play', id: n1 }); assert(G.act(s, 'A', { type: 'play', id: n2 })); }
{ const s = rig(5); const [d] = give(s, 'A', 'ne'); assert(G.act(s, 'A', { type: 'play', id: d })); }
// Giáp: takes 1 of the first blow, then breaks (a Hứa Chử hit still costs 1)
{ const s = rig(5, { A: 'huchu' }); s.tq.p.B.eq.giap = C('giap'); const [c, c2] = give(s, 'A', 'sat', 'sat'); act(s, 'A', { type: 'play', id: c, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] });
  assert.strictEqual(s.tq.p.B.hp, 3); assert.strictEqual(s.tq.p.B.eq.giap, null); assert(s.events.some(e => e.type === 'armor' && e.who === 'B')); }
{ const s = rig(5); s.tq.p.B.eq.giap = C('giap'); const [c] = give(s, 'A', 'sat'); act(s, 'A', { type: 'play', id: c, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] }); assert.strictEqual(s.tq.p.B.hp, 4); assert.strictEqual(s.tq.p.B.eq.giap, null); }
// Tào Tháo draws when hurt; Gia Cát draws 3
{ const s = rig(5, { B: 'taothao' }); const [c] = give(s, 'A', 'sat'); act(s, 'A', { type: 'play', id: c, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] }); assert.strictEqual(s.tq.p.B.hand.length, 1); }
{ const s = rig(5, { B: 'giacat' }); act(s, 'A', { type: 'end' }); assert.strictEqual(s.tq.turn, 'B'); assert.strictEqual(s.tq.p.B.hand.length, 3); }
ok('Đào heals (only Lưu Bị on others, and draws 1); Trộm at 1 takes hand/gear; Phá discards; one weapon, one of each horse and Giáp; Né only as an answer; Giáp takes 1 then breaks; Tào Tháo +1 when hurt; Gia Cát draws 3');

// Sấm Sét: sits in front of its player; at the turn start it strikes for 3 (1 in 6) or moves on
{ const s = rig(5); const [l, l2] = give(s, 'A', 'samset', 'samset'); act(s, 'A', { type: 'play', id: l }); assert(s.tq.p.A.judge); assert(G.act(s, 'A', { type: 'play', id: l2 }));
  const r0 = Math.random; Math.random = () => 0.5; act(s, 'A', { type: 'end' }); settle(s);
  // B's turn now (the bolt is still A's); A's next turn: the bolt moves on to B
  ['B', 'C', 'D', 'F'].forEach(x => act(s, x, { type: 'end' })); Math.random = r0;
  assert.strictEqual(s.tq.turn, 'A'); assert.strictEqual(s.tq.p.A.judge, null); assert(s.tq.p.B.judge); }
{ const s = rig(5); const [l] = give(s, 'A', 'samset'); act(s, 'A', { type: 'play', id: l }); s.tq.p.A.hand = []; give(s, 'A', 'dao');
  ['A', 'B', 'C', 'D'].forEach(x => act(s, x, { type: 'end' })); const r0 = Math.random; Math.random = () => 0; act(s, 'F', { type: 'end' }); Math.random = r0;
  assert.strictEqual(s.tq.p.A.hp, 5 - 3 + 0); assert(s.events.some(e => e.type === 'judge' && e.hit)); assert.strictEqual(s.tq.p.A.judge, null); }
{ const s = rig(5); s.tq.p.B.hp = 2; s.tq.p.B.judge = C('samset'); const r0 = Math.random; Math.random = () => 0; act(s, 'A', { type: 'end' }); Math.random = r0;
  assert(!s.tq.p.B.alive); assert.strictEqual(s.tq.turn, 'C'); }
ok('Sấm Sét: one at a time in front of you; 1 in 6 strikes for 3 máu at your turn start, otherwise it moves to the next player; killed by it, the turn passes');

// end of turn: discard down to máu; draws 2; the clock
{ const s = rig(5); give(s, 'A', 'sat', 'sat', 'ne', 'ne', 'dao', 'pha', 'trom'); act(s, 'A', { type: 'end' }); assert.strictEqual(s.tq.sub, 'discard'); assert.strictEqual(G.view(s, 'A').mustDrop, 2);
  assert(G.act(s, 'A', { type: 'discard', ids: [s.tq.p.A.hand[0].id] })); act(s, 'A', { type: 'discard', ids: s.tq.p.A.hand.slice(0, 2).map(c => c.id) });
  assert.strictEqual(s.tq.p.A.hand.length, 5); assert.strictEqual(s.tq.turn, 'B'); assert.strictEqual(s.tq.p.B.hand.length, 2); }
{ const s = rig(5); s.tqOpts = { turnSec: 30 }; give(s, 'A', 'sat', 'sat', 'ne', 'ne', 'dao', 'pha', 'trom'); s.tq.deadline = Date.now() - 1; G.tick(s, Date.now()); assert.strictEqual(s.tq.turn, 'B'); assert.strictEqual(s.tq.p.A.hand.length, 5); assert(s.tq.p.A.hand.some(c => c.t === 'dao')); }
ok('end turn: discard exactly down to máu (the clock throws the worst); next player draws 2');

// rescue, deaths, rewards, the win
{ const s = rig(5); s.tq.p.B.hp = 1; give(s, 'B', 'dao'); const [c] = give(s, 'A', 'sat'); act(s, 'A', { type: 'play', id: c, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] }); assert.strictEqual(s.tq.p.B.hp, 1); assert(s.tq.p.B.alive); }
{ const s = rig(5); s.tq.p.B.hp = 1; give(s, 'B', 'ruou'); const [c] = give(s, 'A', 'sat'); act(s, 'A', { type: 'play', id: c, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] }); assert(s.tq.p.B.alive); assert.strictEqual(s.tq.p.B.hand.length, 0); }
{ const s = rig(5); s.tq.p.B.hp = 1; give(s, 'B', 'sat', 'kiem'); const [c] = give(s, 'A', 'sat'); act(s, 'A', { type: 'play', id: c, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] });
  assert(!s.tq.p.B.alive); assert.strictEqual(s.players.find(p => p.name === 'B').alive, false); assert.strictEqual(s.tq.p.A.hand.length, 3); // killed a Phản Tặc: +3
  assert.strictEqual(G.view(s, 'C').seatsV.find(x => x.name === 'B').role, 'pd'); assert.strictEqual(G.dist(s, 'A', 'C'), 1); }
{ const s = rig(5); s.tq.p.F.hp = 1; give(s, 'A', 'dao', 'pha'); s.tq.p.A.eq.w = C('kiem'); const [c] = give(s, 'A', 'sat'); act(s, 'A', { type: 'play', id: c, to: 'F' }); act(s, 'F', { type: 'resp', ids: [] });
  assert(!s.tq.p.F.alive); assert.strictEqual(s.tq.p.A.hand.length, 0); assert.strictEqual(s.tq.p.A.eq.w, null); } // Chúa Công killed his Trung Thần
{ const s = rig(4); ['B', 'C'].forEach(x => { s.tq.p[x].alive = false; }); s.tq.p.D.hp = 1; const [c] = give(s, 'A', 'sat'); s.tq.p.A.eq.w = C('cung'); act(s, 'A', { type: 'play', id: c, to: 'D' }); act(s, 'D', { type: 'resp', ids: [] });
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'mc'); assert.deepStrictEqual(s.tq.winners, ['A']); }
{ const s = rig(5); s.tq.p.A.hp = 1; s.tq.turn = 'B'; const [c] = give(s, 'B', 'sat'); act(s, 'B', { type: 'play', id: c, to: 'A' }); act(s, 'A', { type: 'resp', ids: [] });
  assert.strictEqual(s.winner, 'pd'); assert.deepStrictEqual(s.tq.winners.sort(), ['B', 'C']); assert(G.view(s, 'B').seatsV.every(x => x.role)); }
{ const s = rig(5); ['B', 'C', 'F'].forEach(x => { s.tq.p[x].alive = false; }); s.tq.p.A.hp = 1; s.tq.turn = 'D'; const [c] = give(s, 'D', 'sat'); act(s, 'D', { type: 'play', id: c, to: 'A' }); act(s, 'A', { type: 'resp', ids: [] });
  assert.strictEqual(s.winner, 'md'); assert.deepStrictEqual(s.tq.winners, ['D']); }
{ const s = rig(5); ['C'].forEach(x => { s.tq.p[x].alive = false; }); s.tq.p.A.hp = 1; s.tq.turn = 'D'; s.tq.p.D.eq.w = C('kiem'); const [c] = give(s, 'D', 'sat'); act(s, 'D', { type: 'play', id: c, to: 'A' }); act(s, 'A', { type: 'resp', ids: [] });
  assert.strictEqual(s.winner, 'pd'); } // Nội Gián killed Chúa Công too early: Phản Tặc win
{ const s = rig(5); s.tq.p.A.hp = 1; s.tq.turn = 'B'; const [q] = give(s, 'B', 'quyetdau'); give(s, 'A', 'sat'); act(s, 'B', { type: 'play', id: q, to: 'A' }); act(s, 'A', { type: 'resp', ids: [s.tq.p.A.hand[0].id] }); s.tq.p.B.hp = 1; act(s, 'B', { type: 'resp', ids: [] });
  assert(!s.tq.p.B.alive); assert.strictEqual(s.tq.turn, 'C'); assert.strictEqual(s.tq.pend, null); } // died on own turn in a duel: next player
ok('Đào / Rượu save at 0; death reveals the role, drops the cards; Phản Tặc kill +3; Chúa Công kills Trung Thần: loses all; wins for each team; Nội Gián only last');

// kick
{ const s = rig(5); const [c] = give(s, 'A', 'muaten'); act(s, 'A', { type: 'play', id: c }); assert.ifError(G.kick(s, 'C')); assert(!s.tq.p.C.alive); assert(s.tq.pend.wait.indexOf('C') < 0);
  ['B', 'D', 'F'].forEach(x => act(s, x, { type: 'resp', ids: [] })); assert.strictEqual(s.tq.pend, null); }
{ const s = rig(5); assert.ifError(G.kick(s, 'A')); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'pd'); }
ok('a player who leaves falls (no reward); a pending attack forgets them');
// the fallen guess the living players' roles
{ const s = rig(5), g = s.tq, d = 'B', t = 'C';
  assert(G.act(s, d, { type: 'guess', who: t, role: 'pd' }));
  g.p[d].alive = false; assert.strictEqual(G.act(s, d, { type: 'guess', who: t, role: 'pd' }), null); assert.strictEqual(g.p[d].guess[t], 'pd');
  assert(G.act(s, d, { type: 'guess', who: g.mc, role: 'pd' })); assert(G.act(s, d, { type: 'guess', who: t, role: 'mc' }));
  assert.strictEqual(G.view(s, d).myGuess[t], 'pd'); assert.strictEqual(G.view(s, t).myGuess[d], undefined);
  ok('the fallen guess living roles (not Chúa Công, not themselves); the guess stays private'); }

// bot games: every game ends, no card is ever lost, máu stays in bounds; length, wins per role and per general, seat fairness
const GAMES = +(process.env.GAMES || 400);
const TURN_S = 40; // a table of friends takes about 40 s a turn (draws, a play or two, the answers, the banners)
let turns = 0, maxT = 0, secs = 0;
const wins = { mc: 0, pd: 0, md: 0 }, byN = {}, heroW = {}, heroN = {}, seatW = {}, seatN = {}, strikes = { n: 0 }, len = [];
for (let k = 0; k < GAMES; k++) {
  const n = 4 + (k % 5), s = room(n, { turnSec: 45 });
  let steps = 0, sec = 0;
  while (s.phase === 'play' && steps < 30000) {
    steps++;
    const need = G.needed(s);
    if (!need.length) { assert(G.tick(s, Date.now() + 5000), 'nobody to move'); continue; } // a beat: it runs out by itself
    const who = need[Math.floor(Math.random() * need.length)];
    const m = G.botMove(s, who); assert(m, 'no bot move for ' + who + ' in ' + JSON.stringify({ stage: s.tq.stage, sub: s.tq.sub, pend: s.tq.pend }));
    const err = G.act(s, who, m, Date.now()); if (err) throw new Error('bot move refused: ' + err + ' ' + JSON.stringify(m) + ' ' + JSON.stringify(s.tq.pend));
    s.tq.order.forEach(x => { const p = s.tq.p[x]; assert(p.hp <= p.max); if (!p.alive) { assert.strictEqual(p.hand.length, 0); assert.strictEqual(p.judge, null); } });
    const total = s.tq.deck.length + s.tq.disc.length + s.tq.order.reduce((a, x) => a + s.tq.p[x].hand.length + G.EQ_SLOTS.filter(e => s.tq.p[x].eq[e]).length + (s.tq.p[x].judge ? 1 : 0), 0);
    assert.strictEqual(total, 80, 'cards lost');
  }
  assert.strictEqual(s.phase, 'over', 'game did not end'); assert(s.tq.winners.length >= 1);
  wins[s.winner]++; turns += s.tq.turnNo; maxT = Math.max(maxT, s.tq.turnNo); len.push(s.tq.turnNo);
  sec = 30 + s.tq.turnNo * TURN_S; secs += sec; strikes.n += s.tq.strikes.length;
  const b = byN[n] = byN[n] || { mc: 0, pd: 0, md: 0, g: 0, t: 0 }; b[s.winner]++; b.g++; b.t += s.tq.turnNo;
  s.tq.order.forEach((x, i) => { const h = s.tq.p[x].hero, w = s.tq.winners.indexOf(x) >= 0 ? 1 : 0; heroN[h] = (heroN[h] || 0) + 1; heroW[h] = (heroW[h] || 0) + w;
    const key = n + ':' + i; seatN[key] = (seatN[key] || 0) + 1; seatW[key] = (seatW[key] || 0) + w; });
}
const pc = (a, b) => (100 * a / b).toFixed(0) + '%';
len.sort((a, b) => a - b);
ok(GAMES + ' bot games all end (4–8 players), no card ever lost; turns avg ' + (turns / GAMES).toFixed(1) + ', median ' + len[len.length >> 1] + ', max ' + maxT + '; ≈' + (secs / GAMES / 60).toFixed(0) + ' min at ' + TURN_S + ' s a turn; ' + (strikes.n / GAMES).toFixed(2) + ' lightning strikes a game');
console.log('   wins by role: Chúa Công side ' + pc(wins.mc, GAMES) + ' · Phản Tặc ' + pc(wins.pd, GAMES) + ' · Nội Gián ' + pc(wins.md, GAMES));
Object.keys(byN).forEach(n => { const b = byN[n]; console.log('   ' + n + ' players: Chúa Công ' + pc(b.mc, b.g) + ' · Phản Tặc ' + pc(b.pd, b.g) + ' · Nội Gián ' + pc(b.md, b.g) + ' · ' + (b.t / b.g).toFixed(0) + ' turns'); });
console.log('   general win rate: ' + Object.keys(heroN).sort((a, b) => heroW[b] / heroN[b] - heroW[a] / heroN[a]).map(h => G.HEROES[h].name + ' ' + pc(heroW[h], heroN[h])).join(' · '));
console.log('   seat win rate (5 players): ' + [0, 1, 2, 3, 4].map(i => pc(seatW['5:' + i] || 0, seatN['5:' + i] || 1)).join(' · '));
