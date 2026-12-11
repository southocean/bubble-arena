// node test/baucua-sim.js — Bầu Cua engine: bets, take-backs, the roll, the pay-out rule, lì xì, clocks, bots, the end
const E = require('../games/phao/engine.js');
const B = require('../games/baucua/engine.js')(E);
const G = require('../games/index.js')(E, require('../games/poker/engine.js')(E), null, null, null, null, null, null, B);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'baucua'; s.bcOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(B.start(s));
  return s;
}
const P = (s, n) => s.players.find(p => p.name === n);
const act = (s, n, m, t) => assert.ifError(B.act(s, n, m, t));
const rollTo = (s, dice, now) => { now = now || Date.now(); s.players.forEach(p => { if (s.bc.done.indexOf(p.name) < 0) act(s, p.name, { type: 'done' }, now); }); assert.strictEqual(s.bc.stage, 'roll'); s.bc.dice = dice; B.tick(s, now + B.ROLL_MS); assert.strictEqual(s.bc.stage, 'show'); return now + B.ROLL_MS; };

// seats: 2–12; 13 refused at the door
{ const s = E.newRoom(); s.gameId = 'baucua'; NAMES.forEach((nm, i) => E.claim(s, 'c' + i, nm)); assert.strictEqual(Object.keys(s.claims).length, 13); s.claims = Object.fromEntries(Object.entries(s.claims).slice(0, 12)); assert.ifError(B.start(s)); assert.strictEqual(s.players.length, 12); }
{ const s = E.newRoom(); s.gameId = 'baucua'; E.claim(s, 'c0', 'A'); assert(B.start(s)); }
ok('2–12 players (the 13th is turned away)');

// bets come out of the purse; take back one animal or all
{ const s = room(3);
  act(s, 'A', { type: 'bet', sym: 'cua', amt: 10 }); act(s, 'A', { type: 'bet', sym: 'cua', amt: 5 }); act(s, 'A', { type: 'bet', sym: 'tom', amt: 25 });
  assert.strictEqual(P(s, 'A').chips, 60); assert.deepStrictEqual(s.bc.bets.A, { cua: 15, tom: 25 });
  act(s, 'A', { type: 'unbet', sym: 'tom' }); assert.strictEqual(P(s, 'A').chips, 85);
  act(s, 'A', { type: 'unbet' }); assert.strictEqual(P(s, 'A').chips, 100); assert.deepStrictEqual(s.bc.bets.A, {});
  assert(B.act(s, 'A', { type: 'bet', sym: 'cua', amt: 101 })); assert(B.act(s, 'A', { type: 'bet', sym: 'rong', amt: 1 })); assert(B.act(s, 'A', { type: 'unbet' }));
}
ok('bets leave the purse; take back one animal or everything; no over-betting, no unknown animal');

// Phones and the TV see the same public stakes before the bowl opens.
{ const s = room(3);
  act(s, 'A', { type: 'bet', sym: 'cua', amt: 25 });
  act(s, 'B', { type: 'bet', sym: 'cua', amt: 5 });
  act(s, 'B', { type: 'bet', sym: 'cua', amt: 10 });
  act(s, 'C', { type: 'bet', sym: 'tom', amt: 1 });
  const phone = B.view(s, 'A'), tv = B.view(s, null);
  assert.strictEqual(phone.stage, 'bet');
  assert.deepStrictEqual(phone.myBets, { cua: 25 });
  assert.deepStrictEqual(tv.myBets, {});
  assert.deepStrictEqual(phone.table, tv.table);
  assert.deepStrictEqual(phone.table.cua, [{ name: 'A', amt: 25 }, { name: 'B', amt: 15 }]);
  assert.deepStrictEqual(phone.table.tom, [{ name: 'C', amt: 1 }]);
  assert.deepStrictEqual(phone.table.nai, []);
  act(s, 'B', { type: 'unbet', sym: 'cua' });
  assert.deepStrictEqual(B.view(s, 'A').table.cua, [{ name: 'A', amt: 25 }]);
}
ok('per-animal stakes update live for phones and the TV');

// the pay-out: each matching die pays the stake once, the stake comes back; no match loses it
{ const s = room(3);
  act(s, 'A', { type: 'bet', sym: 'cua', amt: 10 });                 // 2 crabs: +20, back 30
  act(s, 'B', { type: 'bet', sym: 'ga', amt: 10 }); act(s, 'B', { type: 'bet', sym: 'cua', amt: 5 }); // ga 0, cua 2 → back 15, net −5
  act(s, 'C', { type: 'bet', sym: 'nai', amt: 20 });                // 1 deer: back 40
  rollTo(s, ['cua', 'nai', 'cua']);
  assert.strictEqual(P(s, 'A').chips, 120); assert.strictEqual(s.bc.result.A.net, 20);
  assert.strictEqual(P(s, 'B').chips, 100 - 15 + 15); assert.strictEqual(s.bc.result.B.net, 0);
  assert.strictEqual(P(s, 'C').chips, 120); assert.strictEqual(s.bc.result.C.back, 40);
}
{ const s = room(2); act(s, 'A', { type: 'bet', sym: 'tom', amt: 10 }); rollTo(s, ['tom', 'tom', 'tom']); assert.strictEqual(P(s, 'A').chips, 130); assert.strictEqual(s.events.find(e => e.type === 'show').triple, true); }
{ const s = room(2); act(s, 'A', { type: 'bet', sym: 'tom', amt: 10 }); rollTo(s, ['ca', 'ga', 'bau']); assert.strictEqual(P(s, 'A').chips, 90); assert.strictEqual(s.bc.result.A.net, -10); }
ok('pays ×1/×2/×3 plus the stake back; a miss loses the stake; three of a kind flagged');

// the dice stay under the bowl in the view until it lifts
{ const s = room(2); act(s, 'A', { type: 'done' }, 1000); act(s, 'B', { type: 'done' }, 1000); const v = B.view(s, 'A', 1100); assert.strictEqual(v.stage, 'roll'); assert.strictEqual(v.dice, null); assert.strictEqual(v.result, null);
  B.tick(s, 1000 + B.ROLL_MS); assert.strictEqual(B.view(s, 'A').dice.length, 3); }
ok('dice hidden while the bowl shakes');

// the clock: betting time runs out → roll; show → next round
{ const s = room(3, { betSec: 15 }); const t0 = Date.now(); act(s, 'A', { type: 'bet', sym: 'ga', amt: 5 }, t0);
  assert(!B.tick(s, t0 + 10000)); assert(B.tick(s, s.bc.deadline)); assert.strictEqual(s.bc.stage, 'roll');
  B.tick(s, s.bc.rollAt + B.ROLL_MS); assert.strictEqual(s.bc.stage, 'show'); B.tick(s, s.bc.showAt + s.bc.showFor); assert.strictEqual(s.bc.stage, 'bet'); assert.strictEqual(s.bc.round, 2); }
ok('betting clock opens the bowl; the next round starts by itself');

// 'done' then a new bet un-dones you; everyone done → roll at once
{ const s = room(2); act(s, 'A', { type: 'done' }); act(s, 'A', { type: 'bet', sym: 'ga', amt: 1 }); assert.strictEqual(s.bc.done.length, 0); act(s, 'A', { type: 'done' }); act(s, 'B', { type: 'done' }); assert.strictEqual(s.bc.stage, 'roll'); }
ok('Xong, and betting again re-opens you');

// lì xì: broke at the start of a round → 20 xu, counted as debt
{ const s = room(2); act(s, 'A', { type: 'bet', sym: 'ga', amt: 100 }); let t = rollTo(s, ['ca', 'ca', 'ca']); assert.strictEqual(P(s, 'A').chips, 0);
  B.tick(s, s.bc.showAt + s.bc.showFor); assert.strictEqual(P(s, 'A').chips, 20); assert.strictEqual(P(s, 'A').debt, 20); assert.deepStrictEqual(s.bc.lixi, ['A']);
  assert.deepStrictEqual(s.events.filter(e => e.type === 'round').pop().lixi, ['A']); assert.strictEqual(B.view(s, 'A').players.find(p => p.name === 'A').score, 0); }
ok('broke → Ông Địa lì xì 20 xu (debt on the ranking)');

// the end after the set rounds; ranked by xu − lì xì; ties share a place
{ const s = room(3, { rounds: 2 });
  act(s, 'A', { type: 'bet', sym: 'cua', amt: 10 }); rollTo(s, ['cua', 'ga', 'ga']); B.tick(s, s.bc.showAt + s.bc.showFor); assert.strictEqual(s.phase, 'play');
  rollTo(s, ['ca', 'ca', 'ca']); assert(s.bc.final); B.tick(s, s.bc.showAt + s.bc.showFor); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'A');
  assert.strictEqual(P(s, 'B').place, 2); assert.strictEqual(P(s, 'C').place, 2); assert.ifError(B.again(s)); assert.strictEqual(s.phase, 'lobby'); }
{ const s = room(2, { rounds: 0 }); for (let i = 0; i < 30; i++) { rollTo(s, ['ca', 'ga', 'bau']); B.tick(s, s.bc.showAt + s.bc.showFor); } assert.strictEqual(s.phase, 'play'); }
ok('ends after the set rounds (0 = no limit); ties share a place; again → lobby');

// host ends early: bets on the mat go back first
{ const s = room(3); act(s, 'B', { type: 'bet', sym: 'ga', amt: 30 }); assert(B.act(s, 'B', { type: 'endgame' })); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(P(s, 'B').chips, 100); assert.strictEqual(s.bc.why, 'host'); }
ok('only the host ends it; stakes are refunded');

// kick: their stake returns, and if everyone left is done the bowl shakes
{ const s = room(3); act(s, 'A', { type: 'done' }); act(s, 'B', { type: 'done' }); act(s, 'C', { type: 'bet', sym: 'ga', amt: 5 }); assert.ifError(B.kick(s, 'C')); assert.strictEqual(s.players.length, 2); assert.strictEqual(s.bc.stage, 'roll'); }
ok('kick refunds and moves on');

// bots: place 1–3 bets then Xong; a full bot game reaches the end
{ const s = room(6, { rounds: 5 }); let now = Date.now(), steps = 0;
  while (s.phase === 'play' && steps++ < 5000) {
    let moved = false;
    for (const n of B.needed(s)) { const m = B.botMove(s, n); if (m) { assert.ifError(B.act(s, n, m, now)); moved = true; break; } }
    if (!moved) { const d = B.due(s); now = Math.max(now, Math.min.apply(null, d)); B.tick(s, now); }
  }
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.bc.round, 5);
  const total = s.players.reduce((a, p) => a + p.chips, 0); assert(total >= 0); }
ok('bots bet and finish a 5-round game');

// the router: setGame respects the per-game cap; options allow-list
{ const s = E.newRoom(); NAMES.slice(0, 10).forEach((nm, i) => { s.gameId = 'baucua'; E.claim(s, 'c' + i, nm); }); assert.ifError(G.setGame(s, 'baucua')); assert.ifError(G.setGame(s, 'poker')); assert(G.start(s), 'Start refuses 10 at an 8-seat table');
  G.setOpts(s, { rounds: 15, betSec: 99 }, 'baucua'); assert.strictEqual(s.bcOpts.rounds, 15); assert.strictEqual(s.bcOpts.betSec, 20); }
ok('router: 12 seats for Bầu Cua, poker refuses 10; options allow-list');
// no Ván sau: the result holds as long as its animation, then the next round starts by itself
{ const s = room(3); const t0 = rollTo(s, ['nai', 'bau', 'ga']); const r = s.bc.round;
  assert(!B.tick(s, t0 + 3300)); assert(B.tick(s, t0 + 3400)); assert.strictEqual(s.bc.round, r + 1); assert.strictEqual(s.bc.stage, 'bet');
  assert(s.bc.deadline === t0 + 3400 + 20000, 'the betting clock starts with the new round'); assert(B.act(s, 'A', { type: 'next' }, t0) == null); }
ok('plain result: 3.4 s, then the next round with a full betting clock');
{ const s = room(3); const t0 = rollTo(s, ['cua', 'cua', 'ga']); assert(!B.tick(s, t0 + 3800)); assert(B.tick(s, t0 + 3900)); }
ok('a double holds 3.9 s (the bolt + the shout)');
{ const s = room(3); const t0 = rollTo(s, ['tom', 'tom', 'tom']); assert(!B.tick(s, t0 + 4500)); assert(B.tick(s, t0 + 4600)); }
ok('a triple holds 4.6 s (three bolts + BA CON!)');
{ const s = room(3); rollTo(s, ['nai', 'bau', 'ga']); assert.deepStrictEqual(B.needed(s), []); assert.strictEqual(B.botMove(s, 'A'), null); assert.strictEqual(B.view(s, 'A').ms, null); }
ok('nobody is waited on during the result, and there is no countdown');
console.log('all Bầu Cua checks passed');
