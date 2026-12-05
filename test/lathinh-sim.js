// node test/lathinh-sim.js — Lật Hình engine: board sizes, flips, pairs keep the turn, misses pass it after the beat,
// beats refuse moves, the clock flips for a staller, leaving, ties shared, and hundreds of bot games that all end
const E = require('../games/phao/engine.js');
const G = require('../games/lathinh/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K', 'L', 'M'];
function room(n, o) {
  // the shared lobby cap (games/phao/engine.js claim) does not list lathinh yet (8 seats): claim as a 10-seat game
  const s = E.newRoom(); s.gameId = 'noigian'; s.lhOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm))); s.gameId = 'lathinh';
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
const turn = s => s.players[s.lh.turn].name;
const beat = s => assert(G.tick(s, s.lh.deadline)); // let the beat (deal, pair, miss) run out
const pairOf = (s, i) => s.lh.faces.findIndex((f, k) => k !== i && f === s.lh.faces[i]);
const nonPair = (s, i) => s.lh.faces.findIndex((f, k) => k !== i && f !== s.lh.faces[i] && s.lh.taken[k] === null);
const P = (s, n) => s.players.find(p => p.name === n);

// sizes: auto by table size; the lobby wins; every face twice; faces from the 24 painted ones
{ for (let n = 1; n <= 10; n++) { const s = room(n); assert.strictEqual(s.lh.size, G.autoSize(n)); assert.strictEqual(s.lh.cols * s.lh.rows, s.lh.size); }
  [16, 24, 36, 48].forEach(z => { const s = room(3, { size: z }); assert.strictEqual(s.lh.size, z);
    const c = {}; s.lh.faces.forEach(f => { c[f] = (c[f] || 0) + 1; assert(G.FACES.indexOf(f) >= 0); }); assert(Object.values(c).every(x => x === 2)); assert.strictEqual(Object.keys(c).length, z / 2); });
  assert.deepStrictEqual([1, 2, 3, 4, 5, 10].map(G.autoSize), [24, 24, 36, 36, 48, 48]);
  const s11 = E.newRoom(); s11.gameId = 'masoi'; NAMES.forEach((n, i) => E.claim(s11, 'c' + i, n)); s11.gameId = 'lathinh'; assert.strictEqual(Object.keys(s11.claims).length, 11); assert(G.start(s11)); }
ok('auto size 24/24/36/36/48 by players; lobby size wins; every face exactly twice; 1–10 players');

// the deal is a beat: no flips until the cards are down
{ const s = room(3); assert.strictEqual(s.lh.stage, 'deal'); assert.deepStrictEqual(G.needed(s), []); assert(G.act(s, turn(s), { type: 'flip', i: 0 })); beat(s); assert.strictEqual(s.lh.stage, 'play'); assert.deepStrictEqual(G.needed(s), [turn(s)]); }
ok('deal beat refuses moves; then the turn player is needed');

// only the turn player flips; legal cards only; the face is hidden until flipped
{ const s = room(3); beat(s); const t = turn(s), other = s.players.find(p => p.name !== t).name;
  assert(G.act(s, other, { type: 'flip', i: 0 })); assert(G.act(s, t, { type: 'flip', i: 99 })); assert(G.act(s, t, { type: 'flip', i: -1 }));
  assert(G.view(s, other).cards.every(c => c.up === null));
  act(s, t, { type: 'flip', i: 0 }); assert(G.act(s, t, { type: 'flip', i: 0 }));
  const v = G.view(s, other); assert.strictEqual(v.cards[0].up, s.lh.faces[0]); assert(v.cards.every((c, i) => i === 0 || c.up === null)); assert.strictEqual(G.view(s, null).cards[0].up, s.lh.faces[0]); }
ok('only the turn player; no bad index, no flipping the same card twice; flips are public (TV too), the rest stays hidden');

// a pair: yours, off the board, beat, you go again; a taken card cannot be flipped
{ const s = room(3); beat(s); const t = turn(s), j = pairOf(s, 0);
  act(s, t, { type: 'flip', i: 0 }); act(s, t, { type: 'flip', i: j });
  assert.strictEqual(s.lh.stage, 'pair'); assert.strictEqual(P(s, t).pairs, 1); assert.strictEqual(s.lh.taken[0], t); assert.strictEqual(s.lh.taken[j], t);
  assert.deepStrictEqual(G.needed(s), []); assert(G.act(s, t, { type: 'flip', i: nonPair(s, 0) }));
  const e = s.events.filter(x => x.type === 'pair').pop(); assert.strictEqual(e.streak, 1); assert.strictEqual(e.blind, true);
  beat(s); assert.strictEqual(s.lh.stage, 'play'); assert.strictEqual(turn(s), t); assert(G.act(s, t, { type: 'flip', i: 0 }));
  // a second pair in a row: the streak grows (not blind if one of them was seen before)
  const k = s.lh.taken.findIndex(x => x === null), l = pairOf(s, k), m = nonPair(s, k);
  act(s, t, { type: 'flip', i: m }); act(s, t, { type: 'flip', i: k }); beat(s); const t2 = turn(s); assert.notStrictEqual(t2, t); // a miss passes
  assert.strictEqual(P(s, t).streak, 0); assert.strictEqual(P(s, t).best, 1);
  act(s, t2, { type: 'flip', i: k }); act(s, t2, { type: 'flip', i: l }); assert.strictEqual(s.events.filter(x => x.type === 'pair').pop().blind, false); }
ok('pair → kept, off the board, same player again; streak counted; blind-luck pairs flagged; a miss resets the streak');

// a miss: both stay up through the beat, then turn back and the next live seat plays
{ const s = room(4); beat(s); const t0 = s.lh.turn, t = turn(s), m = nonPair(s, 0);
  act(s, t, { type: 'flip', i: 0 }); act(s, t, { type: 'flip', i: m });
  assert.strictEqual(s.lh.stage, 'miss'); assert.deepStrictEqual(G.view(s, null).up, [0, m]); assert(G.act(s, t, { type: 'flip', i: 1 }));
  beat(s); assert.strictEqual(s.lh.stage, 'play'); assert.deepStrictEqual(s.lh.up, []); assert.strictEqual(s.lh.turn, (t0 + 1) % 4);
  assert(G.view(s, null).cards.every(c => c.up === null)); }
ok('miss → both visible through the beat, then face down; turn passes one seat');

// the clock: flips a random card for a staller, then the second one quickly
{ const s = room(2, { turnSec: 10 }); beat(s); const t = turn(s);
  assert.strictEqual(s.lh.deadline - s.lh.stageAt, 10000);
  assert(G.tick(s, s.lh.deadline)); assert.strictEqual(s.lh.up.length, 1); assert.strictEqual(s.lh.deadline - s.lh.stageAt, G.AUTO_MS); assert(s.events.pop().auto);
  assert(G.tick(s, s.lh.deadline)); assert(s.lh.stage === 'pair' || s.lh.stage === 'miss'); assert(!G.tick(s, s.lh.deadline - 1)); assert.strictEqual(P(s, t).flips, 2); }
ok('turn clock (turnSec) flips for you; the second follows after 3 s; due() is the deadline');

// the end: all pairs gone after the final beat; ties shared; places
{ const s = room(2, { size: 16 }); beat(s);
  // A takes 4 pairs, B takes 4 pairs: a tie
  const take = () => { const t = turn(s), i = s.lh.taken.findIndex(x => x === null); act(s, t, { type: 'flip', i }); act(s, t, { type: 'flip', i: pairOf(s, i) }); beat(s); };
  const pass = () => { const t = turn(s), i = s.lh.taken.findIndex(x => x === null); act(s, t, { type: 'flip', i }); act(s, t, { type: 'flip', i: nonPair(s, i) }); beat(s); };
  for (let k = 0; k < 4; k++) take(); pass(); for (let k = 0; k < 3; k++) take();
  assert.strictEqual(s.phase, 'play'); const t = turn(s), i = s.lh.taken.findIndex(x => x === null); act(s, t, { type: 'flip', i }); act(s, t, { type: 'flip', i: pairOf(s, i) });
  assert.strictEqual(s.phase, 'play'); assert.strictEqual(s.lh.stage, 'pair'); // the winning pair lands first
  beat(s); assert.strictEqual(s.phase, 'over'); assert.deepStrictEqual(s.lh.winners.sort(), ['A', 'B']); assert(s.players.every(p => p.place === 1 && p.pairs === 4)); }
{ const s = room(3, { size: 16 }); beat(s); assert(G.act(s, 'B', { type: 'endgame' })); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.deepStrictEqual(s.lh.winners, []); }
ok('the last pair plays out before the end; most pairs wins; a tie is shared (both place 1); host can end early');

// leaving: drops out of the turn order; all gone ends the game; solo works
{ const s = room(3); beat(s); const t = turn(s); act(s, t, { type: 'flip', i: 0 }); assert.ifError(G.kick(s, t)); assert.notStrictEqual(turn(s), t); assert.deepStrictEqual(s.lh.up, []); assert.strictEqual(s.lh.stage, 'play');
  s.players.filter(p => !p.gone).forEach(p => G.kick(s, p.name)); assert.strictEqual(s.phase, 'over'); }
{ const s = room(1, { size: 16 }); beat(s); let guard = 0; while (s.phase === 'play' && guard++ < 999) { const n = G.needed(s); if (n.length) act(s, n[0], G.botMove(s, n[0])); else G.tick(s, s.lh.deadline); }
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.players[0].pairs, 8); }
ok('a leaver is skipped (their flipped card turns back); everybody gone ends it; solo plays to the end');

// bots: remember the last pair they saw most of the time, but not always (beatable)
{ let found = 0, tries = 0;
  for (let k = 0; k < 300; k++) { const s = room(2, { size: 36 }); beat(s); const t = turn(s);
    // pretend 6 old misses happened, then the two halves of a pair were shown 1 and 6 flips ago
    const i = 0, j = pairOf(s, 0); s.lh.hist = [{ i: j, f: s.lh.faces[j], at: 1 }, { i, f: s.lh.faces[i], at: 6 }]; s.lh.seen[i] = 6; s.lh.seen[j] = 1; s.lh.flipNo = 7;
    const m = G.botMove(s, t); tries++; if (m.i === i || m.i === j) found++; }
  const rate = found / tries; console.log('   a bot takes a pair it saw 1 and 6 flips ago: ' + Math.round(rate * 100) + '%'); assert(rate > 0.25 && rate < 0.95); }
ok('bot memory is imperfect: it often finds a remembered pair, never always');

// hundreds of bot games: they all end, pairs are conserved, nobody acts in a beat; seat fairness
{ const N = 600, wins = {}, games = {}; let flips = 0, longest = 0;
  for (let k = 0; k < N; k++) {
    const n = 1 + (k % 6), s = room(n, { size: [0, 16, 24, 36, 48][k % 5] });
    let t = Date.now(), guard = 0;
    G.tick(s, s.lh.deadline);
    const first = s.lh.turn;
    while (s.phase === 'play' && guard++ < 5000) {
      const need = G.needed(s);
      if (!need.length) { t = s.lh.deadline; assert(G.tick(s, t)); continue; }
      const m = G.botMove(s, need[0]); assert(m, 'bot has a move'); assert.ifError(G.act(s, need[0], m, t));
      if (k % 7 === 0 && s.lh.stage === 'play' && Math.random() < 0.05) { t = s.lh.deadline; G.tick(s, t); } // a staller now and then
    }
    assert.strictEqual(s.phase, 'over', 'game ended');
    assert.strictEqual(s.players.reduce((a, p) => a + p.pairs, 0), s.lh.size / 2, 'every pair has an owner');
    assert(s.lh.taken.every(x => x !== null));
    flips += s.lh.flipNo; longest = Math.max(longest, ...s.players.map(p => p.best));
    if (n >= 2) { games[n] = (games[n] || 0) + 1; s.players.forEach((p, i) => { const pos = (i - first + n) % n; const key = n + ':' + pos; wins[key] = (wins[key] || 0) + (s.lh.winners.indexOf(p.name) >= 0 ? 1 / s.lh.winners.length : 0); }); }
  }
  console.log('   ' + N + ' bot games, ' + Math.round(flips / N) + ' flips a game on average, longest streak ' + longest);
  for (let n = 2; n <= 6; n++) console.log('   seat fairness at ' + n + ' (win share by position from the starter): ' + Array.from({ length: n }, (_, p) => Math.round(100 * (wins[n + ':' + p] || 0) / games[n]) + '%').join(' · '));
}
ok('600 bot games (1–6 players, all sizes) end; pairs conserved; win shares by seat printed');
console.log('ALL OK');
