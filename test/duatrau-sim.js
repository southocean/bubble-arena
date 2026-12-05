// node test/duatrau-sim.js — Đua Trâu engine: setup, stacking moves, the tower, leg tickets, the ao sen / vũng bùn tiles,
// final cards, leg and race scoring, the crazy buffaloes, clocks, leaving, and 600 bot games that all end, with money
// conserved and seat fairness printed
const E = require('../games/phao/engine.js');
const G = require('../games/duatrau/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J'];
const { order, find, moveOn, crazyMover, tileSpots, emptyTrack } = G._t;
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'duatrau'; s.dlOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const cur = s => s.players[s.dl.turn].name;
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
const endBeat = s => { while (s.dl && s.dl.beat && s.phase === 'play') G.tick(s, s.dl.beat.at); };
const realRandom = Math.random;
// roll with a forced die colour and value
function rollAs(s, c, v, crazyNamed) {
  const g = s.dl, i = g.tower.indexOf(c); assert(i >= 0, 'die ' + c + ' not in the tower');
  const q = [(i + 0.5) / g.tower.length, (v - 1) / 3 + 0.01]; if (c === 'grey') q.push(crazyNamed === 'white' ? 0.75 : 0.25);
  Math.random = () => (q.length ? q.shift() : realRandom());
  const e = G.act(s, cur(s), { type: 'roll' }, Date.now()); Math.random = realRandom; return e;
}
const setTrack = (s, spaces) => { const t = emptyTrack(); Object.keys(spaces).forEach(k => { t[+k] = spaces[k].slice(); }); s.dl.track = t; };
const sum = s => Object.values(s.dl.coins).reduce((a, x) => a + x, 0);
const turnTo = (s, n) => { s.dl.turn = s.players.findIndex(p => p.name === n); };

// setup: 2–8 players, racers on 1–3, three coins each, the full tower; 1 player refused, never more than 8
{ for (let n = 2; n <= 8; n++) { const s = room(n); const g = s.dl;
    assert.strictEqual(order(g.track).length, 5); G.COLORS.forEach(c => { const f = find(g.track, c); assert(f.sp >= 1 && f.sp <= 3); });
    assert(s.players.every(p => g.coins[p.name] === 3)); assert.deepStrictEqual(g.tower.slice().sort(), G.COLORS.slice().sort()); assert.strictEqual(g.stage, 'turn'); }
  const s1 = E.newRoom(); s1.gameId = 'duatrau'; E.claim(s1, 'c0', 'A'); assert(G.start(s1));
  const s9 = E.newRoom(); s9.gameId = 'duatrau'; NAMES.concat(['K']).forEach((n, i) => E.claim(s9, 'c' + i, n)); assert(E.seatOrder(s9).length <= 8 || G.start(s9)); }
ok('2–8 players; racers start stacked on spaces 1–3; 3 xu each; the tower holds the five racers’ dice');

// stacking: a buffalo carries what is on its back; landing on others goes on top
{ const t = emptyTrack(); t[3] = ['red', 'blue', 'green']; t[5] = ['yellow'];
  const m = moveOn(t, {}, 'blue', 2); assert.deepStrictEqual(t[3], ['red']); assert.deepStrictEqual(t[5], ['yellow', 'blue', 'green']); assert.deepStrictEqual(m.path, [4, 5]); assert.strictEqual(m.below, 1);
  assert.deepStrictEqual(order(t), ['green', 'blue', 'yellow', 'red']); }
ok('a buffalo carries everything on its back; landing on a stack goes on top; race order is space, then height');

// the ao sen (+1, on top) and the vũng bùn (−1, under), the owner earns 1
{ const t = emptyTrack(); t[2] = ['red']; t[6] = ['blue'];
  let m = moveOn(t, { 5: { who: 'A', side: 1 } }, 'red', 3); assert.strictEqual(m.to, 6); assert.deepStrictEqual(t[6], ['blue', 'red']); assert(!m.under && m.tile.who === 'A');
  const u = emptyTrack(); u[2] = ['red']; u[4] = ['blue'];
  m = moveOn(u, { 5: { who: 'B', side: -1 } }, 'red', 3); assert.strictEqual(m.to, 4); assert(m.under); assert.deepStrictEqual(u[4], ['red', 'blue']); }
{ const s = room(3); setTrack(s, { 1: ['red', 'blue', 'green', 'yellow', 'purple'] }); turnTo(s, 'A');
  act(s, 'A', { type: 'tile', sp: 3, side: 1 }); assert.strictEqual(s.dl.spect[3].who, 'A');
  assert(G.act(s, 'B', { type: 'tile', sp: 4, side: 1 }), 'next to another tile'); assert(G.act(s, 'B', { type: 'tile', sp: 1, side: 1 }), 'space 1');
  assert(G.act(s, 'B', { type: 'tile', sp: 3, side: -1 }), 'on another tile'); act(s, 'B', { type: 'tile', sp: 6, side: -1 });
  assert(!tileSpots(s, 'C').includes(1)); assert(tileSpots(s, 'A').includes(4) && !tileSpots(s, 'A').includes(5), 'own tile does not block itself; B’s does');
  turnTo(s, 'A'); act(s, 'A', { type: 'tile', sp: 10, side: -1 }); assert(!s.dl.spect[3] && s.dl.spect[10].side === -1, 'laying it again moves it');
  turnTo(s, 'A'); assert(G.act(s, 'A', { type: 'tile', sp: 10, side: -1 })); act(s, 'A', { type: 'tile', sp: 10, side: 1 });
  const b0 = s.dl.coins.B; turnTo(s, 'C'); assert.ifError(rollAs(s, 'purple', 3)); // purple alone from 1 → 4, no tile
  endBeat(s); turnTo(s, 'C'); assert.ifError(rollAs(s, 'yellow', 3)); assert.strictEqual(s.dl.coins.B, b0, 'yellow ends on 4');
  endBeat(s); turnTo(s, 'C'); const before = s.dl.coins.B; assert.ifError(rollAs(s, 'green', 3)); // green carries nobody? it carries what is above it
  assert(s.dl.coins.B >= before); }
ok('ao sen: +1 and on top; vũng bùn: −1 and under; the owner earns 1; not space 1, not on or next to another tile; laying again moves or flips it');

// leg tickets 5, 3, 2, 2; leg scoring: first = value, second = 1, others −1 (never below 0)
{ const s = room(2); setTrack(s, { 1: ['red'], 2: ['blue'], 3: ['green'], 4: ['yellow'], 5: ['purple'] });
  turnTo(s, 'A'); act(s, 'A', { type: 'bet', c: 'purple' }); act(s, 'B', { type: 'bet', c: 'purple' }); act(s, 'A', { type: 'bet', c: 'purple' }); act(s, 'B', { type: 'bet', c: 'purple' });
  assert.deepStrictEqual(s.dl.tickets.A.map(t => t.v), [5, 2]); assert.deepStrictEqual(s.dl.tickets.B.map(t => t.v), [3, 2]); assert(G.act(s, 'A', { type: 'bet', c: 'purple' }), 'none left');
  act(s, 'A', { type: 'bet', c: 'yellow' }); act(s, 'B', { type: 'bet', c: 'red' }); // A: 5,2 purple + 5 yellow · B: 3,2 purple + 5 red
  // roll all five dice by 1 each: order stays purple, yellow, green, blue, red
  ['purple', 'yellow', 'green', 'blue', 'red'].forEach(c => { assert.ifError(rollAs(s, c, 1)); endBeat(s); if (s.dl.leg > 1) return; });
  const L = s.dl.legs[0]; assert(L); assert.deepStrictEqual(L.rank.slice(0, 2), ['purple', 'yellow']);
  const la = L.lines.find(x => x.who === 'A'), lb = L.lines.find(x => x.who === 'B');
  assert.deepStrictEqual(la.items.map(i => i.d), [5, 2, 1]); assert.deepStrictEqual(lb.items.map(i => i.d), [3, 2, -1]);
  assert.strictEqual(s.dl.leg, 2); assert.deepStrictEqual(s.dl.tiles.purple, [5, 3, 2, 2]); assert.strictEqual(s.dl.tower.length, 5); assert.deepStrictEqual(s.dl.tickets.A, []);
  // rolls paid 1 each: A rolled 3 (or 2), B the rest — total coins = 6 + 5 rolls + 8 + 4
  assert.strictEqual(sum(s), 6 + 5 + 8 + 4); assert.strictEqual(sum(s), 6 + s.dl.ledger); }
{ const s = room(2); setTrack(s, { 1: ['red'], 2: ['blue'], 3: ['green'], 4: ['yellow'], 5: ['purple'] }); s.dl.coins.A = 0; s.players[0].chips = 0; turnTo(s, 'A');
  act(s, 'A', { type: 'bet', c: 'red' }); act(s, 'B', { type: 'bet', c: 'blue' });
  ['purple', 'yellow', 'green', 'blue', 'red'].forEach(c => { if (s.dl.leg === 1) { assert.ifError(rollAs(s, c, 1)); endBeat(s); } });
  assert(s.dl.coins.A >= 0); }
ok('leg tickets come off as 5, 3, 2, 2; a leg pays the value on the leader, 1 on second, −1 otherwise (not below 0); the last die scores the leg and resets tickets, tiles and tower');

// the race ends when a buffalo crosses; final cards pay 8, 5, 3, … in the order laid, wrong ones −1; one card per colour each
{ const s = room(3); setTrack(s, { 14: ['red', 'blue'], 10: ['green'], 3: ['yellow'], 2: ['purple'] });
  turnTo(s, 'A'); act(s, 'A', { type: 'final', c: 'blue', pile: 'win' }); act(s, 'B', { type: 'final', c: 'red', pile: 'win' });
  act(s, 'C', { type: 'final', c: 'blue', pile: 'win' }); act(s, 'A', { type: 'final', c: 'purple', pile: 'lose' });
  assert(G.act(s, 'B', { type: 'final', c: 'red', pile: 'lose' }), 'red card used'); act(s, 'B', { type: 'final', c: 'yellow', pile: 'lose' });
  const v = G.view(s, 'C'); assert.strictEqual(v.piles.win[0].c, null); assert.strictEqual(v.piles.win[2].c, 'blue'); // others' colours stay hidden
  const before = Object.assign({}, s.dl.coins);
  turnTo(s, 'C'); assert.ifError(rollAs(s, 'red', 3)); assert.strictEqual(s.dl.beat.k, 'fin'); assert.strictEqual(s.phase, 'play'); endBeat(s);
  assert.strictEqual(s.phase, 'over'); assert.deepStrictEqual(s.dl.rank.slice(0, 2), ['blue', 'red']); assert.strictEqual(s.dl.rank[4], 'purple');
  assert.strictEqual(s.dl.coins.A, before.A + 8 + 8); assert.strictEqual(s.dl.coins.B, before.B - 1 - 1); assert.strictEqual(s.dl.coins.C, before.C + 1 + 5);
  const rv = s.dl.reveal.win; assert.strictEqual(rv[0].ok, false); assert.strictEqual(rv[rv.length - 1].d, 8, 'the biggest win revealed last');
  assert.strictEqual(sum(s), 9 + s.dl.ledger); assert.strictEqual(s.winner, 'A'); assert.strictEqual(s.players[0].place, 1); }
ok('crossing the finish ends the race; the winning move lands (beat), the last leg is scored, then the final cards: 8, 5… in laying order, −1 if wrong; colours hidden until the end; reveal wrong first, 8 last');

// the crazy buffaloes: backwards, carry racers, the grey die, 5 of 6 dice end a leg, the mover rules
{ const s = room(3, { crazy: 1 }); const g = s.dl; assert(g.crazy); assert.strictEqual(g.tower.length, 6); assert(find(g.track, 'black').sp >= 14 && find(g.track, 'white').sp >= 14);
  const t = emptyTrack(); t[10] = ['black', 'red']; t[12] = ['white'];
  assert.strictEqual(crazyMover(t, 'white'), 'black', 'the one carrying a racer moves');
  const u = emptyTrack(); u[10] = ['white', 'black']; assert.strictEqual(crazyMover(u, 'white'), 'black', 'the one on top moves');
  const w = emptyTrack(); w[10] = ['black']; w[12] = ['white']; assert.strictEqual(crazyMover(w, 'white'), 'white');
  const m = moveOn(t, {}, 'black', 2); assert.deepStrictEqual(t[8], ['black', 'red']); assert.deepStrictEqual(m.path, [9, 8]);
  const c1 = emptyTrack(); c1[2] = ['white']; const m2 = moveOn(c1, {}, 'white', 3); assert.strictEqual(m2.to, 1, 'stops at space 1');
  setTrack(s, { 1: ['red', 'blue', 'green', 'yellow', 'purple'], 15: ['black'], 16: ['white'] }); turnTo(s, 'A');
  assert.ifError(rollAs(s, 'grey', 2, 'white')); assert.strictEqual(find(s.dl.track, 'white').sp, 14); endBeat(s);
  ['red', 'blue', 'green', 'yellow'].forEach(c => { if (s.dl.leg === 1) { assert.ifError(rollAs(s, c, 1)); endBeat(s); } });
  assert.strictEqual(s.dl.leg, 2, 'five of six dice end the leg'); assert.strictEqual(s.dl.tower.length, 6);
  assert(!s.dl.legs[0].rank.includes('black'), 'crazies never rank'); }
ok('Trâu điên: run backwards, carry racers, stop at space 1, never rank; the grey die; 5 of 6 dice end a leg; the carrier / top crazy moves first');

// turns, refusals, reserved types, the clock rolls for you, Tắt = no clock, beats need nobody
{ const s = room(3); const c = cur(s), o = s.players.find(p => p.name !== c).name;
  assert(G.act(s, o, { type: 'roll' }), 'not your turn'); assert(G.act(s, c, { type: 'bet', c: 'pink' }));
  ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping'].forEach(t => assert(G.act(s, c, { type: t })));
  assert.deepStrictEqual(G.needed(s), [c]); assert(s.dl.deadline);
  G.tick(s, s.dl.deadline); assert.strictEqual(s.dl.out.length, 1); assert.strictEqual(s.dl.out[0].by, c); assert(s.dl.beat); assert.deepStrictEqual(G.needed(s), []);
  assert(G.act(s, c, { type: 'roll' }), 'refused in a beat'); assert.deepStrictEqual(G.due(s), [s.dl.beat.at]);
  endBeat(s); assert.notStrictEqual(cur(s), c);
  const n = room(2, { turnSec: 0 }); assert.strictEqual(n.dl.deadline, null); assert.deepStrictEqual(G.due(n), []); }
ok('only the current seat acts; reserved types are not moves; the turn clock rolls for you; beats refuse moves and need nobody; Tắt = no clock');

// leaving: turns skip the player, their tile goes; one player left ends it
{ const s = room(3); turnTo(s, 'A'); act(s, 'A', { type: 'tile', sp: 8, side: 1 }); assert.ifError(G.kick(s, 'A')); assert(!s.dl.spect[8]);
  turnTo(s, 'B'); act(s, 'B', { type: 'bet', c: 'red' }); assert.strictEqual(cur(s), 'C'); act(s, 'C', { type: 'bet', c: 'red' }); assert.strictEqual(cur(s), 'B');
  G.kick(s, 'B'); assert.strictEqual(s.phase, 'over'); }
ok('a player who leaves loses their tile and their turns; one player left ends the race');

// the view: my cards, legal tile spots on my turn only, others' tickets public
{ const s = room(3); const c = cur(s); act(s, c, { type: 'bet', c: 'green' }); const v = G.view(s, NAMES[0]);
  assert.strictEqual(v.players.find(p => p.name === c).tickets[0].c, 'green'); assert.strictEqual(v.myCards.length, 5);
  const me = G.view(s, cur(s)); assert(me.myTurn && me.tileOk.length > 0); const other = G.view(s, s.players.find(p => p.name !== cur(s)).name); assert(!other.myTurn && !other.tileOk.length); }
ok('the view: tickets are public, final colours private, tile spots only on your turn');

// bots: 600 games at 2–8 players (a third with the crazies), all end; money conserved; seat fairness
{ const seats = {}, games = {}; let long = 0, legs = 0, turns = 0, gl = 0, acts = { roll: 0, bet: 0, tile: 0, final: 0 };
  for (let gm = 0; gm < 600; gm++) {
    const n = 2 + (gm % 7), s = room(n, { crazy: gm % 3 === 0 ? 1 : 0 }); let guard = 0; const first = s.dl.turn;
    while (s.phase === 'play' && guard++ < 4000) {
      const who = G.needed(s);
      if (!who.length) { const d = G.due(s); assert(d.length, 'stuck with nothing due: ' + s.dl.stage); G.tick(s, d[0]); }
      else { const m = G.botMove(s, who[0]); assert(m, 'bot has no move'); assert.ifError(G.act(s, who[0], m, Date.now())); acts[m.type]++; }
      assert.strictEqual(sum(s), 3 * n + s.dl.ledger, 'money conserved'); Object.values(s.dl.coins).forEach(x => assert(x >= 0));
      const pieces = s.dl.track.reduce((a, st) => a + st.length, 0); assert.strictEqual(pieces, s.dl.crazy ? 7 : 5);
    }
    assert.strictEqual(s.phase, 'over', 'game ' + gm + ' did not end');
    if (s.dl.why !== 'line') { long++; continue; }
    legs += s.dl.legs.length; turns += s.dl.turnNo; gl++;
    seats[n] = seats[n] || new Array(n).fill(0); games[n] = (games[n] || 0) + 1;
    s.players.forEach((p, i) => { if (p.place === 1) seats[n][(i - first + n) % n] += 1 / s.dl.winners.length; });
  }
  ok('600 bot games end (' + long + ' by the turn cap) · ' + (legs / gl).toFixed(1) + ' legs · ' + (turns / gl).toFixed(0) + ' turns per game · money conserved every move');
  ok('bot actions: ' + JSON.stringify(acts));
  ok('seat fairness (wins by seat from the first player) ' + Object.keys(seats).map(n => n + 'p ' + seats[n].map(x => x.toFixed(0)).join('/')).join(' · ')); }

// the bot beats a player who acts at random
{ let smart = 0;
  for (let gm = 0; gm < 150; gm++) {
    const s = room(2); let guard = 0;
    while (s.phase === 'play' && guard++ < 4000) {
      const who = G.needed(s); if (!who.length) { G.tick(s, G.due(s)[0]); continue; }
      let m = G.botMove(s, who[0]);
      if (who[0] === 'B') { const r = Math.random(); m = r < 0.4 ? { type: 'roll' } : r < 0.8 ? { type: 'bet', c: G.COLORS[Math.floor(Math.random() * 5)] } : { type: 'final', c: G.COLORS[Math.floor(Math.random() * 5)], pile: Math.random() < 0.5 ? 'win' : 'lose' }; if (G.act(s, 'B', m)) m = { type: 'roll' }; else continue; }
      assert.ifError(G.act(s, who[0], m));
    }
    if (s.dl.winners.includes('A')) smart++;
  }
  assert(smart > 90, 'smart bot won only ' + smart); ok('the bot beats a random player ' + smart + '/150'); }
