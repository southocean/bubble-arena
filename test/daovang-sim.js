// node test/daovang-sim.js — Đào Vàng engine: the deck, the split and its remainder, secret simultaneous picks, the leavers'
// split card by card, the lone leaver's cổ vật (5,5,5,10,10), the second hazard (losses, the card leaves the game), five caves,
// clocks, beats, leaving the room, and hundreds of bot games that all end with every ngọc accounted for
const E = require('../games/phao/engine.js');
const G = require('../games/daovang/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'daovang'; s.dvOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  const err = G.start(s); if (err) return err;
  return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
const P = (s, n) => s.players.find(p => p.name === n);
const run = s => G.tick(s, s.dv.deadline);        // let a beat (or the clock) run out
const toChoose = s => { let k = 0; while (s.phase === 'play' && s.dv.stage !== 'choose' && k++ < 20) run(s); };
// stack the deck: the next cards come in this order
const stack = (s, cards) => { s.dv.deck = cards.map((c, i) => typeof c === 'number' ? { id: 'x' + i, k: 't', v: c } : c === 'r' ? { id: 'xr' + i, k: 'r' } : { id: 'xh' + i + c, k: 'h', hz: c }).concat(s.dv.deck); };
const pickAll = (s, go) => s.players.filter(p => p.inCave).forEach(p => act(s, p.name, { type: 'pick', c: go.indexOf(p.name) >= 0 ? 'go' : 'stay' }));

// setup
{ assert(typeof room(2) === "string");
  for (let n = 3; n <= 8; n++) { const s = room(n); assert.strictEqual(s.dv.cave, 1); assert.strictEqual(s.dv.stage, 'enter'); assert(s.players.every(p => p.inCave)); }
  const s = room(4), d = s.dv.deck;
  assert.strictEqual(d.length, 31); assert.deepStrictEqual(d.filter(c => c.k === 't').map(c => c.v).sort((a, b) => a - b), G.TREASURE);
  G.HZ.forEach(h => assert.strictEqual(d.filter(c => c.hz === h).length, 3)); assert.strictEqual(d.filter(c => c.k === 'r').length, 1);
  assert.deepStrictEqual(G.TREASURE, [1, 2, 3, 4, 5, 5, 7, 7, 9, 11, 11, 13, 14, 15, 17]); }
ok('3–8 players; cave 1 deck = 15 treasure (1…17) + 3 of each of 5 hazards + 1 cổ vật');

// beats: no moves, nobody needed, the clock moves on
{ const s = room(4); assert.deepStrictEqual(G.needed(s), []); assert(G.act(s, 'A', { type: 'pick', c: 'go' }));
  assert.deepStrictEqual(G.due(s), [s.dv.deadline]); stack(s, [9]); run(s); assert.strictEqual(s.dv.stage, 'flip'); assert(G.act(s, 'A', { type: 'pick', c: 'go' }));
  run(s); assert.strictEqual(s.dv.stage, 'choose'); assert.deepStrictEqual(G.needed(s).sort(), ['A', 'B', 'C', 'D']); }
ok('enter and flip are beats (no moves, needed empty, due = the beat end); then everyone inside chooses');

// the split: evenly among those inside, the remainder stays on the card
{ const s = room(4); stack(s, [9]); run(s); assert.strictEqual(s.dv.path[0].left, 1); assert.strictEqual(s.dv.path[0].share, 2); assert(s.players.every(p => p.carry === 2)); }
ok('9 ngọc among 4 → 2 each, 1 stays on the card');

// secret, simultaneous, changeable until the last pick
{ const s = room(3, { chooseSec: 15 }); stack(s, [5, 5]); toChoose(s);
  act(s, 'A', { type: 'pick', c: 'go' }); const vb = G.view(s, 'B');
  assert(vb.players.every(p => p.pick === null)); assert.strictEqual(vb.players.find(p => p.name === 'A').picked, true); assert.strictEqual(vb.myPick, null);
  assert.strictEqual(G.view(s, 'A').myPick, 'go'); act(s, 'A', { type: 'pick', c: 'stay' }); assert.strictEqual(G.view(s, 'A').myPick, 'stay');
  act(s, 'B', { type: 'pick', c: 'stay' }); assert.strictEqual(s.dv.stage, 'choose'); act(s, 'C', { type: 'pick', c: 'go' });
  assert.strictEqual(s.dv.stage, 'reveal'); const vr = G.view(s, null); assert.strictEqual(vr.players.find(p => p.name === 'C').pick, 'go'); assert.strictEqual(vr.players.find(p => p.name === 'A').pick, 'stay');
  assert(G.act(s, 'A', { type: 'pick', c: 'go' })); assert.deepStrictEqual(G.needed(s), []); }
ok('picks are secret (only "has picked" shows), can change, turn over together when the last one is in; locked during the reveal');

// clock: who has not picked stays; no clock when off
{ const s = room(3, { chooseSec: 10 }); stack(s, [5, 5]); toChoose(s); assert(s.dv.deadline); act(s, 'A', { type: 'pick', c: 'go' }); run(s);
  assert.strictEqual(s.dv.stage, 'reveal'); assert.deepStrictEqual(s.dv.shown, { A: 'go', B: 'stay', C: 'stay' }); }
{ const s = room(3, { chooseSec: 0 }); stack(s, [5]); toChoose(s); assert.strictEqual(s.dv.deadline, null); assert.deepStrictEqual(G.due(s), []); }
ok('time up: whoever has not picked ở lại; Tắt = no clock');

// leaving: the leftovers split card by card among the leavers, remainder stays; everything banked; a lone leaver takes the relic
{ const s = room(4); stack(s, [9, 'r', 7, 5]); toChoose(s); // 9 → 2 each, 1 left
  pickAll(s, []); run(s); run(s); toChoose(s);           // relic
  pickAll(s, []); run(s); run(s); toChoose(s);           // 7 → 1 each, 3 left
  assert.deepStrictEqual(s.dv.path.map(c => c.left), [1, 0, 3]);
  pickAll(s, ['A', 'B']); run(s); assert.strictEqual(s.dv.stage, 'leave');
  assert.deepStrictEqual(s.dv.path.map(c => c.left), [1, 0, 1]); assert.strictEqual(P(s, 'A').tent, 3 + 1); assert.strictEqual(P(s, 'A').relics.length, 0);
  assert(!P(s, 'A').inCave && P(s, 'A').carry === 0); assert.strictEqual(s.dv.path[1].taken, undefined);
  run(s); toChoose(s); // 5 → 2 each among C, D; 1 left
  assert.deepStrictEqual(s.dv.path.map(c => c.left), [1, 0, 1, 1]); assert.deepStrictEqual(G.needed(s).sort(), ['C', 'D']);
  pickAll(s, ['C']); run(s);
  assert.strictEqual(P(s, 'C').tent, 3 + 2 + 3); assert.deepStrictEqual(P(s, 'C').relics, [5]); assert.strictEqual(s.dv.path[1].taken, 'C');
  assert.deepStrictEqual(s.dv.path.map(c => c.left), [0, 0, 0, 0]); assert.strictEqual(G.view(s, 'A').players.find(p => p.name === 'C').tent, null); assert.strictEqual(G.view(s, 'C').myTent, 8); }
ok('leavers split each card\'s leftover (remainder stays), bank carry + share; two leavers leave the cổ vật; a lone leaver takes it; tents are secret');

// relic values: the first three out are worth 5, the next 10
{ assert.deepStrictEqual([0, 1, 2, 3, 4].map(G.relicValue), [5, 5, 5, 10, 10]); }
ok('cổ vật: 5, 5, 5, then 10, 10');

// the second hazard: those inside drop their carry; that hazard leaves the game; leavers keep theirs
{ const s = room(3); stack(s, [11, 'ran', 4, 'ran']); toChoose(s); pickAll(s, []); run(s); run(s); toChoose(s); // 11 → 3 each, 2 left; ran
  pickAll(s, ['A']); run(s); assert.strictEqual(P(s, 'A').tent, 3 + 2); run(s); toChoose(s); // 4 → 2 each among B, C
  pickAll(s, []); run(s);
  assert.strictEqual(s.dv.stage, 'boom'); assert.deepStrictEqual(s.dv.boom.victims, [{ name: 'B', lost: 5 }, { name: 'C', lost: 5 }]);
  assert(s.players.every(p => !p.inCave && p.carry === 0)); assert.strictEqual(s.dv.removed.ran, 1); assert.deepStrictEqual(G.needed(s), []);
  run(s); assert.strictEqual(s.dv.stage, 'camp'); run(s); assert.strictEqual(s.dv.cave, 2);
  assert.strictEqual(s.dv.deck.filter(c => c.hz === 'ran').length, 2); assert.strictEqual(s.dv.deck.filter(c => c.k === 'h').length, 14);
  assert.strictEqual(s.dv.deck.filter(c => c.k === 'r').length, 2); assert(s.players.every(p => p.inCave)); }
ok('a second copy ends the cave: those inside lose this cave\'s ngọc, the leavers keep theirs; one copy leaves the game; next cave adds a cổ vật');

// a relic left on the path is lost; one never drawn stays in the deck
{ const s = room(3); stack(s, ['r', 'nuoc', 'nuoc']); toChoose(s); pickAll(s, []); run(s); run(s); toChoose(s); pickAll(s, []); run(s);
  assert.strictEqual(s.dv.stage, 'boom'); run(s); run(s); assert.strictEqual(s.dv.cave, 2); assert.strictEqual(s.dv.deck.filter(c => c.k === 'r').length, 1); }
ok('a cổ vật nobody took is lost with the cave');

// everyone home → the cave ends safely; five caves → the end; ranking by tent + relics, then relic count
{ const s = room(3); for (let c = 1; c <= 5; c++) { stack(s, [c * 3]); toChoose(s); pickAll(s, ['A', 'B', 'C']); run(s); run(s); assert.strictEqual(s.dv.stage, 'camp'); run(s); }
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.dv.caves.length, 5); assert.deepStrictEqual(s.dv.winners.sort(), ['A', 'B', 'C']); }
{ const s = room(3); s.players[0].tent = 20; s.players[1].tent = 10; s.players[1].relics = [5]; s.players[2].tent = 20; s.players[2].relics = []; s.dv.cave = 5; s.dv.stage = 'camp'; s.dv.deadline = 1; G.tick(s, 2);
  assert.deepStrictEqual(s.dv.winners.sort(), ['A', 'C']); assert.strictEqual(P(s, 'B').place, 3);
  const s2 = room(3); s2.players[0].tent = 15; s2.players[0].relics = [5]; s2.players[1].tent = 20; s2.dv.cave = 5; s2.dv.stage = 'camp'; s2.dv.deadline = 1; G.tick(s2, 2);
  assert.deepStrictEqual(s2.dv.winners, ['A']); assert.strictEqual(G.view(s2, 'B').players.find(p => p.name === 'A').tent, 15); }
ok('everyone home ends the cave; five caves end the game; ngọc + cổ vật ranks, ties broken by more cổ vật, then shared; tents open at the end');

// leaving the room: walks home at the next choice; the game carries on; host can end
{ const s = room(3); stack(s, [6]); toChoose(s); act(s, 'A', { type: 'pick', c: 'stay' }); act(s, 'B', { type: 'pick', c: 'stay' }); G.kick(s, 'C');
  assert.strictEqual(s.dv.stage, 'reveal'); assert.strictEqual(s.dv.shown.C, 'go'); run(s); assert.strictEqual(P(s, 'C').tent, 2); assert(!P(s, 'C').inCave);
  run(s); run(s); assert.strictEqual(s.dv.stage, 'choose'); assert.deepStrictEqual(G.needed(s).sort(), ['A', 'B']);
  assert(G.act(s, 'B', { type: 'endgame' })); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.dv.why, 'host'); }
ok('a player who leaves walks home with their share; only the host ends early');

// reserved types are not moves
{ const s = room(3); toChoose(s); ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping'].forEach(t => assert(G.act(s, 'A', { type: t }))); }
ok('reserved message types are refused');

// hundreds of bot games: they end, every ngọc is accounted for, seat fairness
{
  const N = 1200, wins = {}, seatWins = {}, tot = { score: 0, games: 0, booms: 0, caves: 0, turns: 0, relics: 0, lost: 0, safe: 0, leaveTurn: 0, leaves: 0 };
  for (let g = 0; g < N; g++) {
    const n = 3 + (g % 6), s = room(n, { chooseSec: g % 2 ? 15 : 0 });
    let guard = 0, now = Date.now(), flipped = 0, caveSum = 0;
    while (s.phase === 'play' && guard++ < 5000) {
      const need = G.needed(s);
      if (need.length) { const nm = need[Math.floor(Math.random() * need.length)]; const m = G.botMove(s, nm); assert(m, 'bot has a move'); assert.ifError(G.act(s, nm, m, now)); continue; }
      const d = G.due(s); assert(d.length, 'a beat always has an end'); now = d[0];
      const st = s.dv.stage, cave = s.dv.cave;
      if (st === 'flip' || st === 'boom') { const c = s.dv.path[s.dv.path.length - 1]; if (c && c.k === 't' && !c._seen) { c._seen = 1; caveSum += c.v; } }
      const tentsBefore = s.players.reduce((a, p) => a + p.tent, 0), lostBefore = s.players.reduce((a, p) => a + p.lost, 0);
      // conservation inside a cave: flipped treasure = carried + left on the path + banked this cave + lost this cave
      if (st !== 'enter') {
        const carried = s.players.reduce((a, p) => a + p.carry, 0), onPath = s.dv.path.reduce((a, c) => a + (c.k === 't' ? c.left : 0), 0);
        s._b = s._b || {}; if (!(cave in s._b)) s._b[cave] = { t: tentsBefore, l: lostBefore };
        const banked = tentsBefore - s._b[cave].t, lost = lostBefore - s._b[cave].l;
        assert.strictEqual(carried + onPath + banked + lost, caveSum, 'ngọc conserved in cave ' + cave);
      } else { caveSum = 0; s.dv.path.forEach(c => { if (c.k === 't') c._seen = 1; }); }
      if (st === 'reveal') { tot.leaves += Object.keys(s.dv.shown).filter(k => s.dv.shown[k] === 'go').length; tot.leaveTurn += Object.keys(s.dv.shown).filter(k => s.dv.shown[k] === 'go').length * s.dv.turn; }
      G.tick(s, now); flipped++;
    }
    assert.strictEqual(s.phase, 'over', 'game ' + g + ' ended');
    assert.strictEqual(s.dv.caves.length, 5);
    const removed = Object.values(s.dv.removed).reduce((a, x) => a + x, 0); assert.strictEqual(removed, s.dv.caves.filter(c => c.hz).length);
    const relicsTaken = s.players.reduce((a, p) => a + p.relics.length, 0), relicsLost = s.dv.caves.reduce((a, c) => a + c.relicsLost, 0);
    assert(relicsTaken + relicsLost <= 5); assert.strictEqual(relicsTaken, s.dv.relicsOut);
    s.dv.winners.forEach(w => { wins[n] = (wins[n] || 0) + 1; const seat = s.players.findIndex(p => p.name === w); seatWins[seat] = (seatWins[seat] || 0) + 1 / s.dv.winners.length; });
    tot.games++; tot.score += s.players.reduce((a, p) => a + G.score(p), 0) / n; tot.booms += s.dv.caves.filter(c => c.hz).length; tot.caves += 5;
    tot.turns += s.dv.caves.reduce((a, c) => a + c.cards, 0); tot.relics += relicsTaken; tot.lost += s.players.reduce((a, p) => a + p.lost, 0) / n;
  }
  ok(N + ' bot games (3–8 players, clock on and off) all end after 5 caves; ngọc conserved every beat; removed hazards = collapses; cổ vật counted');
  console.log('   avg score/player ' + (tot.score / tot.games).toFixed(1) + ' · lost/player ' + (tot.lost / tot.games).toFixed(1) + ' · caves ending in a collapse ' + Math.round(100 * tot.booms / tot.caves) + '% · cards/cave ' + (tot.turns / tot.caves).toFixed(1) +
    ' · relics taken/game ' + (tot.relics / tot.games).toFixed(2) + ' · avg leave turn ' + (tot.leaveTurn / Math.max(1, tot.leaves)).toFixed(1));
  const seatN = {}; for (let g = 0; g < N; g++) { const n = 3 + (g % 6); for (let k = 0; k < n; k++) seatN[k] = (seatN[k] || 0) + 1 / n; }
  console.log('   seat fairness (wins / expected): ' + Object.keys(seatN).map(k => 'seat ' + (+k + 1) + ' ' + ((seatWins[k] || 0) / seatN[k]).toFixed(2)).join(' · '));
}
console.log('ALL OK');
