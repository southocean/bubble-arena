// node test/nhama-sim.js — Nhà Ma engine: seats, heroes and the plan, reach (the dark only as the last step, the kid
// and the key), exploring (a room, its card, the haunt dice, the haunt), beats (moves refused, needed() empty), the
// haunt (the traitor's ghost, its flight and duels, Vồ, stun, the doll and the mirror, being caught and waking in the
// Sảnh), praying (4+ one nhang, 8+ two), both ways to win plus dawn, the turn clock, leaving, and hundreds of bot games
// that all end. Prints win rates per table, game length, when the haunt comes, and seat fairness.
const E = require('../games/phao/engine.js');
const G = require('../games/nhama/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'K'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'nhama'; s.nhOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const T0 = Date.now();
// run every beat to its end
const flush = (s, t) => { let i = 0; while (s.phase === 'play' && s.nh.stage === 'beat' && i++ < 50) G.tick(s, s.nh.deadline); };
// set up a haunt by hand: the house all open, T the traitor with the ghost at cell c
function haunted(n, traitor, gc, tiles) {
  const s = room(n, { turnSec: 0 }), g = s.nh;
  const rooms = tiles || ['attic', 'library', 'garden', 'kitchen', 'altar', 'well', 'bedroom', 'hall', 'bathroom', 'stairs'];
  g.tiles = rooms.slice(); g.deck = [];
  g.haunt = true; g.traitor = traitor; g.ghost = { pos: gc, stun: 0 };
  const H = g.order.filter(x => x !== traitor).length; g.needI = G.needI(H); g.needS = G.needS(H);
  return s;
}
const turnTo = (s, n) => { const g = s.nh; g.turn = g.order.indexOf(n); g.stage = 'turn'; g.mo = null; };

// ---- seats ----
{ const s = E.newRoom(); s.gameId = 'nhama'; E.claim(s, 'c0', 'A'); E.claim(s, 'c1', 'B'); assert(G.start(s)); }
{ const s = E.newRoom(); s.gameId = 'x'; NAMES.forEach((n, i) => E.claim(s, 'c' + i, n)); s.gameId = 'nhama'; assert(G.start(s)); }
{ [3, 4, 5, 6].forEach(n => { const s = room(n), g = s.nh; assert.strictEqual(Object.keys(g.heroes).length, n);
  assert.strictEqual(new Set(Object.values(g.heroes).map(h => h.id)).size, n); Object.values(g.heroes).forEach(h => assert.strictEqual(h.pos, G.HALL));
  assert.strictEqual(g.tiles.filter(Boolean).length, 1); assert.strictEqual(g.deck.length, 9); assert.deepStrictEqual(G.needed(s), ['A']); }); }
ok('3–6 players (2 and 7 refused); distinct heroes; everyone in the Sảnh; nine rooms face down; A starts');

// ---- reach ----
{ const s = room(3), g = s.nh;
  const tg = G.targets(g, G.HALL, 2, false); assert.deepStrictEqual(tg.map(t => t.c), [3, 6, 8]); assert(tg.every(t => t.dark));
  g.tiles[3] = 'kitchen'; const t2 = G.targets(g, G.HALL, 2, false).map(t => t.c); assert.deepStrictEqual(t2, [0, 2, 3, 4, 6, 8]);
  assert.deepStrictEqual(G.targets(g, G.HALL, 2, true).map(t => t.c), [3]); // the ghost only flies over open rooms
  assert.deepStrictEqual(G.targets(g, G.HALL, 1, false).map(t => t.c), [3, 6, 8]); }
ok('reach: open rooms within 2, the dark only as the last step; the ghost over open rooms only');

// ---- exploring: a room and its card ----
{ const s = room(3, { turnSec: 30 }), g = s.nh; const t = Date.now(); g.heroes.A.id = 'doctor';
  g.deck = ['kitchen', 'garden', 'altar', 'bedroom', 'bathroom', 'library', 'attic', 'well', 'stairs']; g.items = ['key', 'flashlight', 'talisman'];
  assert(G.act(s, 'B', { type: 'go', to: 3 }, t)); // not B's turn
  assert(G.act(s, 'A', { type: 'go', to: 0 }, t)); // out of reach
  assert.strictEqual(G.act(s, 'A', { type: 'go', to: 3 }, t), null);
  assert.strictEqual(g.stage, 'beat'); assert.strictEqual(g.mo.type, 'room'); assert.strictEqual(g.tiles[3], 'kitchen'); assert.deepStrictEqual(g.heroes.A.items, ['key']);
  assert.deepStrictEqual(G.needed(s), []); assert(G.act(s, 'A', { type: 'stay' }, t)); assert.deepStrictEqual(G.due(s), [g.deadline]);
  G.tick(s, g.deadline); assert.strictEqual(g.stage, 'turn'); assert.deepStrictEqual(G.needed(s), ['B']);
  assert.strictEqual(G.view(s, 'A').reach, 3); // the key
  // B walks into the open kitchen: the turn ends (no haunt yet)
  assert.strictEqual(G.act(s, 'B', { type: 'go', to: 3 }, g.stageAt + 10), null); assert.strictEqual(g.heroes.B.pos, 3); assert.deepStrictEqual(G.needed(s), ['C']);
  // C opens the garden: an event
  G.act(s, 'C', { type: 'go', to: 8 }); assert.strictEqual(g.mo.card, 'event'); flush(s);
  // the turn clock: at zero the turn plays itself
  const d = g.deadline; assert(d); G.tick(s, d); assert.notStrictEqual(G.needed(s)[0], 'A'); }
ok('a new room lands where you step, with its card; the moment is a beat (moves refused, needed empty); walking ends the turn; the clock plays the turn');

// ---- events never drop a stat below 1 before the haunt; the wind hits everyone ----
{ const s = room(4, { turnSec: 0 }), g = s.nh; g.deck = ['garden']; g.events = ['wind']; Object.values(g.heroes).forEach(h => { h.tam = 1; }); g.heroes.B.tam = 3;
  G.act(s, 'A', { type: 'go', to: 6 }); assert.strictEqual(g.heroes.A.tam, 1); assert.strictEqual(g.heroes.B.tam, 2); assert.strictEqual(g.mo.deltas.B, -1); }
ok('events floor at 1; the wind is −1 Tâm for everyone');

// ---- omens and the haunt dice ----
{ let hits1 = 0, N = 3000; for (let i = 0; i < N; i++) { const s = room(4, { turnSec: 0 }), g = s.nh; g.deck = ['altar']; G.act(s, 'A', { type: 'go', to: 6 });
    assert.strictEqual(g.mo.type, 'room'); assert.strictEqual(g.queue[0].type, 'roll'); assert.strictEqual(g.queue[0].max, 4); if (g.queue[0].hit) { hits1++; assert.strictEqual(g.queue[1].type, 'haunt'); } }
  console.log('   first omen wakes the haunt in ' + Math.round(hits1 / N * 100) + '% of games'); assert(hits1 / N > 0.12 && hits1 / N < 0.35); }
{ const s = room(4, { turnSec: 0 }), g = s.nh; g.omens = ['doll', 'mirror']; g.omenDeck = ['bell']; g.deck = ['bathroom']; g.heroes.A.items = ['key'];
  G.act(s, 'A', { type: 'go', to: 8 }); assert(g.queue[0].hit); assert.strictEqual(g.queue[0].max, null);
  G.tick(s, g.deadline); assert.strictEqual(g.mo.type, 'roll'); G.tick(s, g.deadline); assert.strictEqual(g.mo.type, 'haunt');
  assert(g.haunt); assert.strictEqual(g.traitor, 'A'); assert.strictEqual(g.ghost.pos, 8); assert.deepStrictEqual(g.heroes.A.items, []);
  assert.strictEqual(g.needI, G.needI(3)); assert.strictEqual(g.needS, G.needS(3));
  G.tick(s, g.deadline); assert.strictEqual(g.stage, 'turn'); assert.deepStrictEqual(G.needed(s), ['B']); }
ok('an omen rolls the haunt dice (≤ 4 at the first, ≤ 6 the second, the third always); the finder is possessed and drops their items; the ghost rises in that room');

// ---- the ghost: flight, duels, stun, caught ----
{ const s = haunted(4, 'A', 0), g = s.nh; turnTo(s, 'A'); g.heroes.B.pos = 4; g.heroes.C.pos = 4; g.heroes.D.pos = 9;
  const k = G.can(s, 'A'); assert.deepStrictEqual(k.go.map(t => t.c), [1, 2, 3, 4, 7]); assert(!k.pounce);
  assert.strictEqual(G.act(s, 'A', { type: 'go', to: 4 }), null); assert.strictEqual(g.mo.type, 'attack'); assert.strictEqual(g.mo.duels.length, 2);
  flush(s); assert.notStrictEqual(G.needed(s)[0], 'A'); }
{ const s = haunted(4, 'A', 4), g = s.nh; turnTo(s, 'A'); g.heroes.B.pos = 4; g.heroes.B.str = 1; g.heroes.B.maxStr = 4; g.heroes.B.id = 'doctor'; g.heroes.B.items = [];
  // force the ghost to win: B rolls nothing
  const M = Math.random; Math.random = () => 0.99; G.act(s, 'A', { type: 'pounce' }); Math.random = M;
  const d = g.mo.duels[0]; assert(d.caught); assert.strictEqual(g.souls, 1); assert.strictEqual(g.heroes.B.pos, G.HALL); assert.strictEqual(g.heroes.B.str, 2); }
{ const s = haunted(4, 'A', 4), g = s.nh; turnTo(s, 'A'); g.heroes.B.pos = 4; g.heroes.B.str = 1; g.heroes.B.items = ['doll']; g.heroes.B.id = 'doctor';
  const M = Math.random; Math.random = () => 0.99; G.act(s, 'A', { type: 'pounce' }); Math.random = M;
  assert(g.mo.duels[0].doll); assert.strictEqual(g.souls, 0); assert.strictEqual(g.heroes.B.str, 1); assert.deepStrictEqual(g.heroes.B.items, []); }
{ const s = haunted(4, 'A', 4), g = s.nh; turnTo(s, 'A'); g.heroes.B.pos = 4; g.heroes.B.items = ['mirror'];
  G.act(s, 'A', { type: 'pounce' }); assert(g.mo.duels[0].heroWin); assert(g.mo.duels[0].mirror); assert.strictEqual(g.ghost.stun, 1);
  flush(s); turnTo(s, 'D'); G.act(s, 'D', { type: 'stay' }); assert.strictEqual(g.mo.type, 'stun'); flush(s); assert.strictEqual(g.ghost.stun, 0); assert.deepStrictEqual(G.needed(s), ['B']); }
{ const s = haunted(4, 'A', 4), g = s.nh; turnTo(s, 'A'); g.heroes.B.pos = 4; g.heroes.B.id = 'student'; g.heroes.B.str = 2; g.heroes.B.items = [];
  const M = Math.random; Math.random = () => 0.99; G.act(s, 'A', { type: 'pounce' }); Math.random = M; assert.strictEqual(g.mo.duels[0].loss, 1); }
ok('the ghost flies up to 2 open rooms and duels every hero where it lands (Vồ: where it is); a hero at 0 is caught (+1 hồn, wakes in the Sảnh at half); the doll and the mirror save once; the student loses at most 1; a beaten ghost skips a turn');

// ---- heroes at the haunt: walk then act; pray; fight ----
{ const s = haunted(4, 'A', 0), g = s.nh; turnTo(s, 'B'); g.heroes.B.pos = 9; g.heroes.B.tam = 6;
  G.act(s, 'B', { type: 'go', to: 4 }); assert.strictEqual(g.stage, 'act'); const k = G.can(s, 'B'); assert(k.pray); assert.strictEqual(k.go.length, 0);
  assert(G.act(s, 'B', { type: 'go', to: 5 })); // already walked
  const M = Math.random; Math.random = () => 0.99; G.act(s, 'B', { type: 'pray' }); Math.random = M;
  assert.strictEqual(g.mo.type, 'pray'); assert(g.mo.total >= 8); assert.strictEqual(g.incense, 2); flush(s); assert.deepStrictEqual(G.needed(s), ['A']); G.act(s, 'A', { type: 'stay' }); assert.deepStrictEqual(G.needed(s), ['C']); }
{ const s = haunted(4, 'A', 0), g = s.nh; turnTo(s, 'C'); g.incense = g.needI - 1; g.heroes.C.pos = 4; g.heroes.C.tam = 6;
  const M = Math.random; Math.random = () => 0.99; G.act(s, 'C', { type: 'pray' }); Math.random = M; assert.strictEqual(g.incense, g.needI); assert.strictEqual(s.phase, 'play'); // the prayer lands first
  flush(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(g.win, 'heroes'); assert.deepStrictEqual(g.winners, ['B', 'C', 'D']); }
{ const s = haunted(4, 'A', 7), g = s.nh; turnTo(s, 'B'); g.heroes.B.pos = 7; g.heroes.B.str = 8; g.heroes.B.id = 'kid';
  assert(G.can(s, 'B').fight); const M = Math.random; Math.random = () => 0.99; G.act(s, 'B', { type: 'fight' }); Math.random = M;
  assert(g.mo.duels[0].heroWin); assert.strictEqual(g.ghost.stun, 1); }
{ const s = haunted(3, 'A', 7), g = s.nh; g.souls = g.needS - 1; turnTo(s, 'A'); g.heroes.B.pos = 7; g.heroes.B.str = 1; g.heroes.B.items = []; g.heroes.B.id = 'doctor';
  const M = Math.random; Math.random = () => 0.99; G.act(s, 'A', { type: 'pounce' }); Math.random = M; flush(s);
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(g.win, 'ghost'); assert.deepStrictEqual(g.winners, ['A']); }
{ const s = haunted(3, 'A', 0), g = s.nh; g.hauntRound = G.DAWN - 1; turnTo(s, 'C'); G.act(s, 'C', { type: 'stay' }); G.act(s, 'A', { type: 'stay' }); assert.strictEqual(g.mo.type, 'dawn'); flush(s); assert.strictEqual(g.win, 'heroes'); assert.strictEqual(g.why, 'dawn'); }
ok('heroes walk then pray or duel; praying 4+ lights 1 nhang, 8+ two; the last nhang (or hồn) lands before the end; dawn saves the heroes');

// ---- reserved types and leaving ----
{ const s = room(4); ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping'].forEach(t => assert(G.act(s, 'A', { type: t })));
  G.kick(s, 'A'); assert.deepStrictEqual(G.needed(s), ['B']); assert.strictEqual(s.nh.order.length, 3);
  const s2 = haunted(4, 'A', 0); G.kick(s2, 'A'); assert.strictEqual(s2.phase, 'over'); assert.strictEqual(s2.nh.win, 'heroes');
  const s3 = haunted(3, 'A', 0); turnTo(s3, 'C'); G.kick(s3, 'B'); assert.strictEqual(s3.phase, 'play'); assert.deepStrictEqual(G.needed(s3), ['C']);
  const s4 = room(3); G.act(s4, 'A', { type: 'endgame' }); assert.strictEqual(s4.phase, 'over'); assert.strictEqual(s4.nh.why, 'host'); }
ok('reserved message types are not moves; a leaver is skipped; the traitor leaving hands the heroes the game; the host can end it');

// ---- hundreds of bot games ----
function botGame(n, seed) {
  const s = room(n, { turnSec: 30 }), g = s.nh;
  let t = Date.now(), turns = 0, hauntTurn = null, guard = 0, realMs = 0;
  while (s.phase === 'play' && guard++ < 5000) {
    if (g.stage === 'beat') { realMs += g.deadline - t; t = g.deadline; G.tick(s, t); continue; }
    const nd = G.needed(s); assert.strictEqual(nd.length, 1);
    const m = G.botMove(s, nd[0]); assert(m, 'bot has a move');
    t += 1000; realMs += g.mo ? 0 : 12000; // a human takes ~12 s a turn
    const err = G.act(s, nd[0], m, t); assert.ifError(err);
    turns++;
    if (g.haunt && hauntTurn == null) hauntTurn = turns;
    // invariants
    Object.values(g.heroes).forEach(h => { assert(h.str >= 0 && h.str <= 8 && h.tam >= 1 && h.tam <= 8); });
    assert(g.incense <= g.needI || !g.haunt); assert(g.souls <= g.needS || !g.haunt);
    assert.strictEqual(g.tiles.filter(Boolean).length + g.deck.length, 10);
  }
  assert.strictEqual(s.phase, 'over', 'game ends');
  return { win: g.win, why: g.why, turns, hauntTurn, rounds: g.round, hauntRounds: g.hauntRound, mins: realMs / 60000, traitorSeat: g.order.indexOf(g.traitor), rooms: g.tiles.filter(Boolean).length, souls: g.souls, incense: g.incense };
}
const pct = (a, b) => Math.round(a / b * 100) + '%';
const med = a => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
for (const n of [3, 4, 5, 6]) {
  const N = 600, res = []; for (let i = 0; i < N; i++) res.push(botGame(n, i));
  const hw = res.filter(r => r.win === 'heroes'), gw = res.filter(r => r.win === 'ghost'), dawn = res.filter(r => r.why === 'dawn');
  const seatT = Array(n).fill(0), seatW = Array(n).fill(0); res.forEach(r => { seatT[r.traitorSeat]++; if (r.win === 'ghost') seatW[r.traitorSeat]++; });
  console.log(n + 'p: heroes ' + pct(hw.length, N) + ' (dawn ' + pct(dawn.length, N) + ') · ghost ' + pct(gw.length, N) +
    ' · turns med ' + med(res.map(r => r.turns)) + ' · haunt at turn med ' + med(res.map(r => r.hauntTurn)) + ' (rooms open ' + med(res.map(r => r.rooms)) + ')' +
    ' · haunt rounds med ' + med(res.map(r => r.hauntRounds)) + ' · est. ' + med(res.map(r => r.mins)).toFixed(1) + ' min' +
    ' · traitor by seat ' + seatT.join('/'));
}
ok('bot games all end, stats stay on the track, every room is counted');
