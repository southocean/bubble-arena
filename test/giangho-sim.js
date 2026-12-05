// node test/giangho-sim.js — Giang Hồ engine: roles, heroes, distance, Chém/Đỡ, area attacks, duels, rescue, deaths, rewards, who wins; 200 bot games
const E = require('../games/phao/engine.js');
const G = require('../games/giangho/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'K'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'giangho'; s.ghOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
// the beats (every pick in, every answer in) end by the clock: settle() runs them out so the rule checks read the next state
const settle = s => { const g = s.gh; if (!g || s.phase !== 'play') return; if (g.pend && g.pend.doneAt) G.tick(s, g.pend.doneAt + 1); else if (g.stage === 'pick' && g.pickDone) G.tick(s, g.deadline + 1); };
const act = (s, n, m) => { assert.ifError(G.act(s, n, m, Date.now())); settle(s); };
const C = (t, id) => ({ id: id || 1000 + Math.floor(Math.random() * 1e6), t });
// a dealt game with fixed roles (A = Minh Chủ), no heroes unless given, empty hands
function rig(n, heroes, roles) {
  const s = room(n, { heroes: 0, turnSec: 0 });
  const g = s.gh, R = roles || ['mc', 'pd', 'pd', 'md', 'hp', 'pd', 'hp'];
  g.order.forEach((x, i) => { const p = g.p[x]; p.role = R[i]; p.hero = (heroes && heroes[x]) || null; p.max = (p.hero ? G.HEROES[p.hero].hp : 4) + (p.role === 'mc' ? 1 : 0); p.hp = p.max; p.hand.forEach(c => g.disc.push(c)); p.hand = []; });
  g.mc = 'A'; g.turn = 'A'; g.sub = 'play'; g.chem = 0; g.pend = null;
  return s;
}
const give = (s, n, ...ts) => ts.map(t => { const c = C(t); s.gh.p[n].hand.push(c); return c.id; });

// roles and heroes
for (let n = 4; n <= 7; n++) {
  const s = room(n), g = s.gh, roles = g.order.map(x => g.p[x].role).sort().join(',');
  assert.strictEqual(roles, G.ROLES[n].slice().sort().join(','));
  assert.strictEqual(g.stage, 'pick'); const all = [].concat(...g.order.map(x => g.p[x].offer)); assert.strictEqual(new Set(all).size, all.length); assert.strictEqual(all.length, Math.min(8, 2 * n));
  g.order.forEach(x => assert(g.p[x].offer.length >= 1 && g.p[x].offer.length <= 2));
  const v = G.view(s, g.order[1]); assert.strictEqual(v.seatsV.find(x => x.name === g.mc).role, 'mc');
  g.order.filter(x => x !== g.order[1] && x !== g.mc).forEach(x => assert.strictEqual(v.seatsV.find(y => y.name === x).role, null));
  assert(G.act(s, g.order[0], { type: 'pick', hero: 'nope' }));
  g.order.forEach(x => act(s, x, { type: 'pick', hero: g.p[x].offer[g.p[x].offer.length - 1] }));
  assert.strictEqual(g.stage, 'play'); assert.strictEqual(g.turn, g.mc);
  g.order.forEach(x => { const p = g.p[x]; assert.strictEqual(p.max, G.HEROES[p.hero].hp + (p.role === 'mc' ? 1 : 0)); });
  assert.strictEqual(g.p[g.mc].hand.length, g.p[g.mc].max + (g.p[g.mc].hero === 'daotac' ? 0 : 2));
}
{ const s = E.newRoom(); s.gameId = 'giangho'; ['A', 'B', 'C'].forEach((n, i) => E.claim(s, 'c' + i, n)); assert(G.start(s)); }
{ const s = room(5, { heroes: 0 }); assert.strictEqual(s.gh.stage, 'play'); s.gh.order.forEach(x => assert.strictEqual(s.gh.p[x].max, s.gh.p[x].role === 'mc' ? 5 : 4)); }
// the last pick shows for a beat (every ✓, no clock), then the deal
{ const s = room(4), g = s.gh; g.order.forEach(x => assert.ifError(G.act(s, x, { type: 'pick', hero: g.p[x].offer[0] }, Date.now())));
  assert.strictEqual(g.stage, 'pick'); assert(g.pickDone); assert.deepStrictEqual(G.needed(s), []); const v = G.view(s, g.order[0]); assert(v.pickDone); assert.strictEqual(v.ms, null); assert(v.seatsV.every(x => x.picked));
  assert(G.act(s, g.order[0], { type: 'pick', hero: g.p[g.order[0]].offer[0] })); assert.deepStrictEqual(G.due(s), [g.deadline]); assert(g.deadline - Date.now() <= G.DONE_MS);
  assert(!G.tick(s, Date.now())); assert(G.tick(s, g.deadline + 1)); assert.strictEqual(g.stage, 'play'); }
{ const s = room(4); s.gh.deadline = Date.now() - 1; G.tick(s, Date.now()); assert.strictEqual(s.gh.stage, 'play'); assert(s.gh.order.every(x => s.gh.p[x].hero)); }
{ const s = room(4); const d = s.gh.deck.length; assert.strictEqual(d, 80); }
ok('roles 4–7 as specified; Minh Chủ seen by all, others hidden; pick 1 of 2 (clock picks the first); +1 máu for Minh Chủ; heroes off = 4 máu; 80 cards');

// distance and range
{ const s = rig(6), D = (a, b) => G.dist(s, a, b);
  assert.strictEqual(D('A', 'B'), 1); assert.strictEqual(D('A', 'C'), 2); assert.strictEqual(D('A', 'D'), 3); assert.strictEqual(D('A', 'F'), 2); assert.strictEqual(D('A', 'H'), 1);
  s.gh.p.B.eq.nguao = C('nguao'); assert.strictEqual(D('A', 'B'), 2); assert.strictEqual(D('B', 'A'), 1);
  s.gh.p.A.eq.khinhcong = C('khinhcong'); assert.strictEqual(D('A', 'B'), 1); assert.strictEqual(D('A', 'C'), 1); assert.strictEqual(D('A', 'H'), 1);
  s.gh.p.B.alive = false; assert.strictEqual(D('A', 'C'), 1); s.gh.p.A.eq.khinhcong = null; assert.strictEqual(D('A', 'C'), 1); assert.strictEqual(D('A', 'D'), 2);
  assert.strictEqual(G.range(s, 'A'), 1); s.gh.p.A.eq.w = C('thuong'); assert.strictEqual(G.range(s, 'A'), 3); }
{ const s = rig(5, { A: 'cungthu' }); assert.strictEqual(G.range(s, 'A'), 2); }
ok('distance: shortest way round the living, Ngựa Ô +1 to be reached, Khinh Công −1, min 1; weapon range; Cung Thủ +1');

// Chém: range, one a turn, Đỡ or lose 1
{ const s = rig(5); const [c1, c2] = give(s, 'A', 'chem', 'chem');
  assert(G.act(s, 'A', { type: 'play', id: c1, to: 'C' })); // out of range (2)
  act(s, 'A', { type: 'play', id: c1, to: 'B' }); assert.strictEqual(s.gh.pend.kind, 'chem'); assert.deepStrictEqual(G.needed(s), ['B']);
  assert(G.act(s, 'A', { type: 'end' })); // waiting for B
  const [d] = give(s, 'B', 'do'); act(s, 'B', { type: 'resp', ids: [d] }); assert.strictEqual(s.gh.p.B.hp, 4); assert.strictEqual(s.gh.pend, null);
  assert(G.act(s, 'A', { type: 'play', id: c2, to: 'B' })); // one a turn
  s.gh.p.A.eq.w = C('doandao'); act(s, 'A', { type: 'play', id: c2, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] }); assert.strictEqual(s.gh.p.B.hp, 3); }
{ const s = rig(5, { A: 'kiemkhach' }); give(s, 'A', 'chem', 'chem').forEach(id => { act(s, 'A', { type: 'play', id, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] }); }); assert.strictEqual(s.gh.p.B.hp, 2); }
{ const s = rig(5, { B: 'nuhiep' }); const [c] = give(s, 'A', 'chem'), [x] = give(s, 'B', 'chem'); act(s, 'A', { type: 'play', id: c, to: 'B' }); act(s, 'B', { type: 'resp', ids: [x] }); assert.strictEqual(s.gh.p.B.hp, 4); }
{ const s = rig(5); const [c] = give(s, 'A', 'chem'); const [x] = give(s, 'B', 'chem'); act(s, 'A', { type: 'play', id: c, to: 'B' }); assert(G.act(s, 'B', { type: 'resp', ids: [x] })); }
{ const s = rig(5); const [c] = give(s, 'A', 'chem'); act(s, 'A', { type: 'play', id: c, to: 'B' }); s.gh.pend.deadline = Date.now() - 1; G.tick(s, Date.now()); settle(s); assert.strictEqual(s.gh.p.B.hp, 3); assert.strictEqual(s.gh.pend, null); }
ok('Chém: only in range, once a turn (Kiếm Khách / Đoản Đao: no limit); target Đỡ or −1; Nữ Hiệp blocks with Chém; the clock takes the hit');

// area attacks and duels
{ const s = rig(5); const [a] = give(s, 'A', 'amkhi'); give(s, 'C', 'do'); act(s, 'A', { type: 'play', id: a });
  assert.deepStrictEqual(G.needed(s).sort(), ['B', 'C', 'D', 'F']);
  act(s, 'C', { type: 'resp', ids: [s.gh.p.C.hand[0].id] }); ['B', 'D', 'F'].forEach(x => act(s, x, { type: 'resp', ids: [] }));
  assert.deepStrictEqual(['A', 'B', 'C', 'D', 'F'].map(x => s.gh.p[x].hp), [5, 3, 4, 3, 3]); assert.strictEqual(s.gh.pend, null); }
{ const s = rig(5); const [l] = give(s, 'A', 'loanchien'); give(s, 'B', 'chem'); give(s, 'C', 'do'); act(s, 'A', { type: 'play', id: l });
  act(s, 'B', { type: 'resp', ids: [s.gh.p.B.hand[0].id] }); assert(G.act(s, 'C', { type: 'resp', ids: [s.gh.p.C.hand[0].id] })); s.gh.pend.deadline = 0; G.tick(s, Date.now());
  assert.deepStrictEqual(['B', 'C', 'D', 'F'].map(x => s.gh.p[x].hp), [4, 3, 3, 3]); }
{ const s = rig(5); const [q] = give(s, 'A', 'quyetdau'); give(s, 'A', 'chem'); give(s, 'D', 'chem', 'chem'); act(s, 'A', { type: 'play', id: q, to: 'D' });
  assert.deepStrictEqual(G.needed(s), ['D']); act(s, 'D', { type: 'resp', ids: [s.gh.p.D.hand[0].id] }); assert.deepStrictEqual(G.needed(s), ['A']);
  act(s, 'A', { type: 'resp', ids: [s.gh.p.A.hand.find(c => c.t === 'chem').id] }); act(s, 'D', { type: 'resp', ids: [s.gh.p.D.hand[0].id] }); act(s, 'A', { type: 'resp', ids: [] });
  assert.strictEqual(s.gh.p.A.hp, 4); assert.strictEqual(s.gh.p.D.hp, 4); assert.strictEqual(s.gh.pend, null); }
{ const s = rig(5, { A: 'vosu' }); const [q] = give(s, 'A', 'quyetdau'); give(s, 'B', 'chem'); act(s, 'A', { type: 'play', id: q, to: 'B' });
  assert(G.act(s, 'B', { type: 'resp', ids: [s.gh.p.B.hand[0].id] })); act(s, 'B', { type: 'resp', ids: [] }); assert.strictEqual(s.gh.p.B.hp, 3); }
// the last answer shows for a beat: the move stays with wait [], every chip, no clock; then the turn goes on (clock restored)
{ const s = rig(5); s.ghOpts = { turnSec: 30, heroes: 0 }; s.gh.deadline = Date.now() + 20000; const [a] = give(s, 'A', 'amkhi'); assert.ifError(G.act(s, 'A', { type: 'play', id: a }, Date.now()));
  ['B', 'C', 'D', 'F'].forEach(x => assert.ifError(G.act(s, x, { type: 'resp', ids: [] }, Date.now())));
  const pd = s.gh.pend; assert(pd && pd.doneAt); assert.deepStrictEqual(pd.wait, []); assert.deepStrictEqual(G.needed(s), []); assert.deepStrictEqual(G.due(s), [pd.doneAt]);
  const v = G.view(s, 'B'); assert(v.pend.done); assert.strictEqual(v.ms, null); assert.strictEqual(Object.keys(v.pend.res).length, 4);
  assert(G.act(s, 'A', { type: 'end' })); assert(!G.tick(s, Date.now())); assert(G.tick(s, pd.doneAt + 1)); assert.strictEqual(s.gh.pend, null); assert(s.gh.deadline > pd.doneAt); act(s, 'A', { type: 'end' }); }
{ const s = rig(5); const [q] = give(s, 'A', 'quyetdau'); assert.ifError(G.act(s, 'A', { type: 'play', id: q, to: 'B' }, Date.now())); assert.ifError(G.act(s, 'B', { type: 'resp', ids: [] }, Date.now()));
  assert(s.gh.pend.doneAt); assert.strictEqual(G.view(s, 'C').pend.loser, 'B'); assert.strictEqual(s.gh.p.B.hp, 3); settle(s); assert.strictEqual(s.gh.pend, null); }
// a Chém too: the attack card and the Đỡ stay on the table for the beat, then one sweep event takes them both to the pile
{ const s = rig(5); const [c] = give(s, 'A', 'chem'), [d] = give(s, 'B', 'do'); assert.ifError(G.act(s, 'A', { type: 'play', id: c, to: 'B' }, Date.now())); assert.ifError(G.act(s, 'B', { type: 'resp', ids: [d] }, Date.now()));
  const v = G.view(s, 'C'); assert(v.pend.done); assert.strictEqual(v.pend.cardId, c); assert.deepStrictEqual(v.pend.ans.map(x => x.id), [d]);
  settle(s); assert.strictEqual(s.gh.pend, null); const sw = s.events.filter(e => e.type === 'sweep').pop(); assert.deepStrictEqual(sw.cards.map(x => x.id), [c, d]); assert.strictEqual(sw.pend.kind, 'chem');
  const v2 = G.view(s, 'C'); assert.strictEqual(v2.discTail[v2.discTail.length - 1].id, d); assert.strictEqual(v2.pile.id, d); }
ok('every pick / every answer stays on screen for a beat (no clock), then the game moves on; the cards of the move are swept together');
ok('Ám Khí: everyone else Đỡ or −1 (at once); Loạn Chiến: Chém or −1; Quyết Đấu alternates, first out loses 1; Võ Sư: 2 Chém a time');

// cards: Rượu, Tiệc Rượu, Tình Báo, Trộm, Phá, equipment
{ const s = rig(5); const [r, r2] = give(s, 'A', 'ruou', 'ruou'); assert(G.act(s, 'A', { type: 'play', id: r })); s.gh.p.A.hp = 3; act(s, 'A', { type: 'play', id: r }); assert.strictEqual(s.gh.p.A.hp, 4);
  s.gh.p.B.hp = 2; assert(G.act(s, 'A', { type: 'play', id: r2, to: 'B' })); }
{ const s = rig(5, { A: 'thany', B: 'tuuquy' }); const [r] = give(s, 'A', 'ruou'); s.gh.p.B.hp = 1; const h = s.gh.p.A.hand.length; act(s, 'A', { type: 'play', id: r, to: 'B' }); assert.strictEqual(s.gh.p.B.hp, 3); assert.strictEqual(s.gh.p.A.hand.length, h); }
{ const s = rig(5); const [t] = give(s, 'A', 'tiecruou'); ['A', 'B', 'C'].forEach(x => { s.gh.p[x].hp = 2; }); act(s, 'A', { type: 'play', id: t }); assert.deepStrictEqual(['A', 'B', 'C', 'D'].map(x => s.gh.p[x].hp), [3, 3, 3, 4]); }
{ const s = rig(5); const [t] = give(s, 'A', 'tinhbao'); act(s, 'A', { type: 'play', id: t }); assert.strictEqual(s.gh.p.A.hand.length, 2); }
{ const s = rig(5); const [t, t2] = give(s, 'A', 'trom', 'trom'); give(s, 'C', 'do'); assert(G.act(s, 'A', { type: 'play', id: t, to: 'C' })); give(s, 'B', 'ruou'); s.gh.p.B.eq.w = C('cung');
  act(s, 'A', { type: 'play', id: t, to: 'B', what: 'w' }); assert.strictEqual(s.gh.p.B.eq.w, null); assert(s.gh.p.A.hand.some(c => c.t === 'cung'));
  act(s, 'A', { type: 'play', id: t2, to: 'B', what: 'hand' }); assert.strictEqual(s.gh.p.B.hand.length, 0); }
{ const s = rig(5); const [p1] = give(s, 'A', 'pha'); s.gh.p.D.eq.nguao = C('nguao'); act(s, 'A', { type: 'play', id: p1, to: 'D', what: 'nguao' }); assert.strictEqual(s.gh.p.D.eq.nguao, null); assert.strictEqual(s.gh.disc[s.gh.disc.length - 1].t, 'nguao'); }
{ const s = rig(5); const [k, t, n1, n2] = give(s, 'A', 'kiem', 'thuong', 'nguao', 'nguao'); act(s, 'A', { type: 'play', id: k }); act(s, 'A', { type: 'play', id: t }); assert.strictEqual(s.gh.p.A.eq.w.t, 'thuong');
  assert.strictEqual(s.gh.disc[s.gh.disc.length - 1].t, 'kiem'); act(s, 'A', { type: 'play', id: n1 }); assert(G.act(s, 'A', { type: 'play', id: n2 })); }
{ const s = rig(5); const [d] = give(s, 'A', 'do'); assert(G.act(s, 'A', { type: 'play', id: d })); }
ok('Rượu heals (not over max; only Thần Y on others, and draws 1; Tửu Quỷ +2); Tiệc Rượu all; Tình Báo +2; Trộm at 1 takes hand/gear; Phá discards; one weapon, one of each mount; Đỡ only as an answer');

// end of turn: discard down to máu; draws 2; the clock
{ const s = rig(5); give(s, 'A', 'chem', 'chem', 'do', 'do', 'ruou', 'pha', 'trom'); act(s, 'A', { type: 'end' }); assert.strictEqual(s.gh.sub, 'discard'); assert.strictEqual(G.view(s, 'A').mustDrop, 2);
  assert(G.act(s, 'A', { type: 'discard', ids: [s.gh.p.A.hand[0].id] })); act(s, 'A', { type: 'discard', ids: s.gh.p.A.hand.slice(0, 2).map(c => c.id) });
  assert.strictEqual(s.gh.p.A.hand.length, 5); assert.strictEqual(s.gh.turn, 'B'); assert.strictEqual(s.gh.p.B.hand.length, 2); }
{ const s = rig(5); s.ghOpts = { turnSec: 30, heroes: 0 }; give(s, 'A', 'chem', 'chem', 'do', 'do', 'ruou', 'pha', 'trom'); s.gh.deadline = Date.now() - 1; G.tick(s, Date.now()); assert.strictEqual(s.gh.turn, 'B'); assert.strictEqual(s.gh.p.A.hand.length, 5); assert(s.gh.p.A.hand.some(c => c.t === 'ruou')); }
{ const s = rig(5, { B: 'daotac' }); give(s, 'C', 'ruou'); act(s, 'A', { type: 'end' }); assert.strictEqual(s.gh.sub, 'draw'); assert.deepStrictEqual(G.needed(s), ['B']);
  act(s, 'B', { type: 'drawfrom', from: 'C' }); assert.strictEqual(s.gh.p.C.hand.length, 0); assert.strictEqual(s.gh.p.B.hand.length, 2); assert(s.gh.p.B.hand.some(c => c.t === 'ruou')); }
ok('end turn: discard exactly down to máu (the clock throws the worst); next player draws 2; Đạo Tặc steals the first card');

// rescue, deaths, rewards, the win
{ const s = rig(5); s.gh.p.B.hp = 1; give(s, 'B', 'ruou'); const [c] = give(s, 'A', 'chem'); act(s, 'A', { type: 'play', id: c, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] }); assert.strictEqual(s.gh.p.B.hp, 1); assert(s.gh.p.B.alive); }
{ const s = rig(5, { B: 'hoathuong' }); s.gh.p.B.hp = 1; give(s, 'B', 'pha', 'trom'); const [c] = give(s, 'A', 'chem'); act(s, 'A', { type: 'play', id: c, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] }); assert(s.gh.p.B.alive); assert.strictEqual(s.gh.p.B.hand.length, 0); }
{ const s = rig(5); s.gh.p.B.hp = 1; give(s, 'B', 'chem', 'kiem'); const [c] = give(s, 'A', 'chem'); act(s, 'A', { type: 'play', id: c, to: 'B' }); act(s, 'B', { type: 'resp', ids: [] });
  assert(!s.gh.p.B.alive); assert.strictEqual(s.players.find(p => p.name === 'B').alive, false); assert.strictEqual(s.gh.p.A.hand.length, 3); // killed a Phản Đồ: +3
  assert.strictEqual(G.view(s, 'C').seatsV.find(x => x.name === 'B').role, 'pd'); assert.strictEqual(G.dist(s, 'A', 'C'), 1); }
{ const s = rig(5); s.gh.p.F.hp = 1; give(s, 'A', 'ruou', 'pha'); s.gh.p.A.eq.w = C('kiem'); const [c] = give(s, 'A', 'chem'); act(s, 'A', { type: 'play', id: c, to: 'F' }); act(s, 'F', { type: 'resp', ids: [] });
  assert(!s.gh.p.F.alive); assert.strictEqual(s.gh.p.A.hand.length, 0); assert.strictEqual(s.gh.p.A.eq.w, null); } // Minh Chủ killed his Hộ Pháp
{ const s = rig(4); ['B', 'C'].forEach(x => { s.gh.p[x].alive = false; }); s.gh.p.D.hp = 1; const [c] = give(s, 'A', 'chem'); s.gh.p.A.eq.w = C('cung'); act(s, 'A', { type: 'play', id: c, to: 'D' }); act(s, 'D', { type: 'resp', ids: [] });
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'mc'); assert.deepStrictEqual(s.gh.winners, ['A']); }
{ const s = rig(5); s.gh.p.A.hp = 1; s.gh.turn = 'B'; const [c] = give(s, 'B', 'chem'); act(s, 'B', { type: 'play', id: c, to: 'A' }); act(s, 'A', { type: 'resp', ids: [] });
  assert.strictEqual(s.winner, 'pd'); assert.deepStrictEqual(s.gh.winners.sort(), ['B', 'C']); assert(G.view(s, 'B').seatsV.every(x => x.role)); }
{ const s = rig(5); ['B', 'C', 'F'].forEach(x => { s.gh.p[x].alive = false; }); s.gh.p.A.hp = 1; s.gh.turn = 'D'; const [c] = give(s, 'D', 'chem'); act(s, 'D', { type: 'play', id: c, to: 'A' }); act(s, 'A', { type: 'resp', ids: [] });
  assert.strictEqual(s.winner, 'md'); assert.deepStrictEqual(s.gh.winners, ['D']); }
{ const s = rig(5); ['C'].forEach(x => { s.gh.p[x].alive = false; }); s.gh.p.A.hp = 1; s.gh.turn = 'D'; s.gh.p.D.eq.w = C('kiem'); const [c] = give(s, 'D', 'chem'); act(s, 'D', { type: 'play', id: c, to: 'A' }); act(s, 'A', { type: 'resp', ids: [] });
  assert.strictEqual(s.winner, 'pd'); } // Ma Đầu killed Minh Chủ too early: Phản Đồ win
{ const s = rig(5); s.gh.p.A.hp = 1; s.gh.turn = 'B'; const [q] = give(s, 'B', 'quyetdau'); give(s, 'A', 'chem'); act(s, 'B', { type: 'play', id: q, to: 'A' }); act(s, 'A', { type: 'resp', ids: [s.gh.p.A.hand[0].id] }); s.gh.p.B.hp = 1; act(s, 'B', { type: 'resp', ids: [] });
  assert(!s.gh.p.B.alive); assert.strictEqual(s.gh.turn, 'C'); assert.strictEqual(s.gh.pend, null); } // died on own turn in a duel: next player
ok('Rượu saves at 0; Hòa Thượng gives 2 cards; death reveals the role, drops the cards; Phản Đồ kill +3; Minh Chủ kills Hộ Pháp: loses all; wins for each team; Ma Đầu only last');

// kick
{ const s = rig(5); const [c] = give(s, 'A', 'amkhi'); act(s, 'A', { type: 'play', id: c }); assert.ifError(G.kick(s, 'C')); assert(!s.gh.p.C.alive); assert(s.gh.pend.wait.indexOf('C') < 0);
  ['B', 'D', 'F'].forEach(x => act(s, x, { type: 'resp', ids: [] })); assert.strictEqual(s.gh.pend, null); }
{ const s = rig(5); assert.ifError(G.kick(s, 'A')); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'pd'); }
ok('a player who leaves falls (no reward); a pending attack forgets them');

// 200 bot games
let turns = 0, wins = { mc: 0, pd: 0, md: 0 }, maxT = 0;
for (let k = 0; k < 200; k++) {
  const n = 4 + (k % 4), s = room(n, { heroes: k % 5 ? 1 : 0, turnSec: 45 });
  let steps = 0;
  while (s.phase === 'play' && steps < 20000) {
    steps++;
    const need = G.needed(s);
    if (!need.length) { assert(G.tick(s, Date.now() + 5000), 'nobody to move'); continue; } // a beat: it runs out by itself
    const who = need[Math.floor(Math.random() * need.length)];
    const m = G.botMove(s, who); assert(m, 'no bot move for ' + who + ' in ' + JSON.stringify({ stage: s.gh.stage, sub: s.gh.sub, pend: s.gh.pend }));
    const err = G.act(s, who, m, Date.now()); if (err) throw new Error('bot move refused: ' + err + ' ' + JSON.stringify(m) + ' ' + JSON.stringify(s.gh.pend));
    // every hand ends at most at máu after the turn passes; máu never above max
    s.gh.order.forEach(x => { const p = s.gh.p[x]; assert(p.hp <= p.max); if (!p.alive) assert.strictEqual(p.hand.length, 0); });
    const total = s.gh.deck.length + s.gh.disc.length + s.gh.order.reduce((a, x) => a + s.gh.p[x].hand.length + ['w', 'nguao', 'khinhcong'].filter(e => s.gh.p[x].eq[e]).length, 0);
    assert.strictEqual(total, 80, 'cards lost');
  }
  assert.strictEqual(s.phase, 'over', 'game did not end'); assert(s.gh.winners.length >= 1);
  wins[s.winner]++; turns += s.gh.turnNo; maxT = Math.max(maxT, s.gh.turnNo);
}
ok('200 bot games all end (4–7 players, heroes on/off), no card ever lost; wins ' + JSON.stringify(wins) + ', avg ' + (turns / 200).toFixed(1) + ' turns, max ' + maxT);
// the fallen guess the living players' roles
{ const s = room(5, { heroes: 0 }), g = s.gh, d = g.order.find(x => x !== g.mc), t = g.order.find(x => x !== g.mc && x !== d);
  assert(G.act(s, d, { type: 'guess', who: t, role: 'pd' }));
  g.p[d].alive = false; assert.strictEqual(G.act(s, d, { type: 'guess', who: t, role: 'pd' }), null); assert.strictEqual(g.p[d].guess[t], 'pd');
  assert(G.act(s, d, { type: 'guess', who: g.mc, role: 'pd' })); assert(G.act(s, d, { type: 'guess', who: t, role: 'mc' }));
  assert.strictEqual(G.view(s, d).myGuess[t], 'pd'); assert.strictEqual(G.view(s, t).myGuess[d], undefined);
  console.log('OK the fallen guess living roles (not Minh Chủ, not themselves); the guess stays private'); }
