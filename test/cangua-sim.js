// node test/cangua-sim.js — Cờ Cá Ngựa engine: leaving the stable, no jumping, kicks, the exact gate, the home column,
// two dice used one by one, the extra roll on doubles, clocks (forced roll + best move), leaving players, and 600 bot
// games that all end, with seat fairness
const E = require('../games/phao/engine.js');
const G = require('../games/cangua/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'cangua'; s.cnOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const P = (s, n) => s.players.find(p => p.name === n);
const cur = s => s.players[s.cn.turn].name;
const L = (s, n, d) => G._t.legal(s, n, d);
const realRandom = Math.random;
function rollAs(s, a, b) { const q = [(a - 1) / 6 + 0.01, (b - 1) / 6 + 0.01]; Math.random = () => (q.length ? q.shift() : realRandom()); const e = G.act(s, cur(s), { type: 'roll' }, Date.now()); Math.random = realRandom; return e; }
const turnTo = (s, n) => { s.cn.turn = s.players.findIndex(p => p.name === n); s.cn.stage = 'roll'; s.cn.beat = null; s.cn.rolls = 0; };
const endBeat = s => { if (s.cn.beat) G.tick(s, s.cn.beat.at); };
// play the waiting die: the bot's pick, or let a self-playing move run
function step(s) { if (s.cn.stage !== 'move') return; const m = G.botMove(s, cur(s)); if (m) assert.ifError(G.act(s, cur(s), m)); else G.tick(s, s.cn.deadline); }

// setup: colours, stables
{ const s2 = room(2), s3 = room(3), s4 = room(4);
  assert.deepStrictEqual(s2.players.map(p => p.ci), [0, 2]); assert.deepStrictEqual(s3.players.map(p => p.ci).sort(), [0, 1, 2]); assert.deepStrictEqual(s4.players.map(p => p.ci), [0, 1, 2, 3]);
  assert(s4.players.every(p => p.horses.every(x => x === -1)));
  // Số ngựa Tự động (the default): 4 horses for two players, 3 for three or four; a number overrides it
  assert.strictEqual(G.DEFAULTS.horses, 0); assert.strictEqual(P(s2, 'A').horses.length, 4); assert.strictEqual(P(s3, 'A').horses.length, 3); assert.strictEqual(P(s4, 'A').horses.length, 3);
  assert.strictEqual(P(room(4, { horses: 4 }), 'A').horses.length, 4); assert.strictEqual(P(room(2, { horses: 2 }), 'A').horses.length, 2); assert.strictEqual(s4.cn.stage, 'roll');
  const s1 = E.newRoom(); s1.gameId = 'cangua'; E.claim(s1, 'c0', 'A'); assert(G.start(s1)); }
ok('2 players sit opposite (red/yellow), 3 and 4 fill round; everyone starts in the stable; Tự động = 4 horses for 2, 3 for 3–4; 1 player cannot start');

// leaving: 1 or 6 by default, only 6 with the option; only one stabled horse is offered; own horse on the start blocks
{ const s = room(2); assert.strictEqual(L(s, 'A', 1).length, 1); assert.strictEqual(L(s, 'A', 6).length, 1); [2, 3, 4, 5].forEach(d => assert.strictEqual(L(s, 'A', d).length, 0));
  const s6 = room(2, { start: 6 }); assert.strictEqual(L(s6, 'A', 1).length, 0); assert.strictEqual(L(s6, 'A', 6).length, 1);
  P(s, 'A').horses[0] = 0; assert.strictEqual(L(s, 'A', 6).filter(m => m.leave).length, 0); }
ok('ra quân on 1 or 6 (option: only 6); one stabled horse offered; own horse on the start cell blocks leaving');

// running: no jumping over anyone, kick on an exact landing, own horse on the landing cell blocks
{ const s = room(2); const a = P(s, 'A'), b = P(s, 'B'); // A red starts on cell 0, B yellow on 26
  a.horses[0] = 10; b.horses[0] = 38; assert.strictEqual(G.absOf(2, 38), 12); // B on A's rel 12
  const m = L(s, 'A', 2).find(x => x.h === 0); assert(m && m.kick && m.kick.who === 'B');
  assert(!L(s, 'A', 3).find(x => x.h === 0), 'cannot jump over B');
  a.horses[1] = 11; assert(!L(s, 'A', 2).find(x => x.h === 0), 'own horse in the way'); assert(!L(s, 'A', 1).find(x => x.h === 0), 'own horse on the landing');
  a.horses[1] = -1; turnTo(s, 'A'); assert.ifError(rollAs(s, 2, 3)); assert.strictEqual(s.cn.stage, 'move');
  assert.ifError(G.act(s, 'A', { type: 'move', h: 0, di: 0 }));
  assert.strictEqual(a.horses[0], 12); assert.strictEqual(b.horses[0], -1); assert.strictEqual(s.cn.st.A.kicks, 1); assert.strictEqual(s.cn.st.B.kicked, 1); }
ok('no jumping over any horse; landing exactly on an opponent kicks it to its stable; own horse blocks');

// leaving onto an opponent kicks it
{ const s = room(2); const b = P(s, 'B'); b.horses[0] = 26; assert.strictEqual(G.absOf(2, 26), 0); const m = L(s, 'A', 6).find(x => x.leave); assert(m.kick && m.kick.who === 'B'); }
ok('ra quân onto an opponent on your start cell kicks it');

// the gate is exact; the column: roll n from the gate → step n; up only with n > step; steps on the way free
{ const s = room(2), a = P(s, 'A'); a.horses[0] = 47;
  assert(L(s, 'A', 3).find(x => x.h === 0 && x.gate)); assert(!L(s, 'A', 4).find(x => x.h === 0), 'past the gate');
  a.horses[0] = 50; [1, 2, 3, 4, 5, 6].forEach(d => assert.strictEqual(L(s, 'A', d).find(x => x.h === 0).to, 50 + d));
  a.horses[1] = 53; assert(!L(s, 'A', 4).find(x => x.h === 0), 'own horse on step 3 blocks step 4 from the gate'); assert(L(s, 'A', 2).find(x => x.h === 0));
  assert(!L(s, 'A', 2).find(x => x.h === 1)); assert(!L(s, 'A', 3).find(x => x.h === 1)); assert.strictEqual(L(s, 'A', 5).find(x => x.h === 1).to, 55);
  // the column is private; a horse on its gate can be kicked
  const b = P(s, 'B'); b.horses[0] = 22; assert.strictEqual(G.absOf(2, 24), G.absOf(0, 50)); a.horses[1] = -1;
  assert(L(s, 'B', 2).find(x => x.h === 0 && x.kick && x.kick.who === 'A')); }
ok('stop exactly on the gate; from the gate roll n → step n; in the column only up and only to a free step; the gate itself can be kicked');

// winning: 3,4,5,6 filled (2 horses: 5,6)
{ const s = room(2), a = P(s, 'A'); a.horses = [56, 55, 54, 50]; turnTo(s, 'A'); assert.ifError(rollAs(s, 3, 2)); assert.ifError(G.act(s, 'A', { type: 'move', h: 3, di: 0 }));
  assert.strictEqual(s.cn.beat.k, 'win'); assert.strictEqual(s.phase, 'play'); endBeat(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'A'); assert.strictEqual(P(s, 'A').place, 1); }
{ const s = room(2, { horses: 2 }), a = P(s, 'A'); assert.strictEqual(a.horses.length, 2); a.horses = [56, 50]; turnTo(s, 'A'); rollAs(s, 5, 5); step(s); assert.strictEqual(s.cn.beat.k, 'win'); }
ok('four horses on steps 3–6 win; the winning move lands (win beat) before the end; 2 horses: steps 5–6');

// two dice: a 6 brings one out and the other die moves it; doubles roll again (max 3 rolls); no move = pass beat
{ const s = room(2); turnTo(s, 'A'); assert.ifError(rollAs(s, 6, 3)); assert.strictEqual(s.cn.stage, 'move'); assert(s.cn.auto); assert.deepStrictEqual(G.needed(s), []);
  G.tick(s, s.cn.deadline); assert.deepStrictEqual(P(s, 'A').horses.filter(x => x >= 0), [0]); assert.deepStrictEqual(G.needed(s), []); endBeat(s);
  assert.strictEqual(s.cn.stage, 'move'); assert.deepStrictEqual(s.cn.used, [true, false]); G.tick(s, s.cn.deadline); endBeat(s);
  assert.deepStrictEqual(P(s, 'A').horses.filter(x => x >= 0), [3]); assert.strictEqual(cur(s), 'B');
  assert.ifError(rollAs(s, 4, 2)); assert.strictEqual(s.cn.beat.k, 'pass'); endBeat(s); assert.strictEqual(cur(s), 'A');
  assert.ifError(rollAs(s, 2, 2)); step(s); endBeat(s); step(s); endBeat(s); assert.strictEqual(cur(s), 'A'); assert.strictEqual(s.cn.rolls, 1); assert.strictEqual(P(s, 'A').horses.filter(x => x >= 0)[0], 7);
  // three doubles: the third does not roll again
  const t = room(2); turnTo(t, 'A'); P(t, 'A').horses = [5, 20, 30, -1];
  for (let k = 0; k < 3; k++) { assert.strictEqual(cur(t), 'A'); assert.ifError(rollAs(t, 1, 1)); let g = 0; while (t.cn.stage !== 'roll' && g++ < 10) { step(t); endBeat(t); } }
  assert.strictEqual(cur(t), 'B'); }
// a die with no move is lost, the other still plays
{ const s = room(2), a = P(s, 'A'); a.horses = [47, 55, -1, -1]; turnTo(s, 'A'); rollAs(s, 5, 3); assert.strictEqual(s.cn.moves.length, 1); assert.strictEqual(s.cn.moves[0].d, 3); step(s); endBeat(s); assert.strictEqual(a.horses[0], 50); assert.strictEqual(cur(s), 'B'); }
ok('two dice one by one: a 6 brings a horse out, the other die moves; doubles roll again (three at most); a die with no move is lost; no move at all passes; a single move plays itself; nobody is needed in a beat');

// several moves: the player picks; wrong horse refused; others cannot act; reserved types are not moves
{ const s = room(2), a = P(s, 'A'); a.horses = [5, 20, -1, -1]; turnTo(s, 'A'); assert.ifError(rollAs(s, 2, 4)); assert.strictEqual(s.cn.stage, 'move'); assert(!s.cn.auto);
  assert.deepStrictEqual(G.needed(s), ['A']); assert(G.act(s, 'A', { type: 'move', h: 2 })); assert(G.act(s, 'B', { type: 'move', h: 0 })); assert(G.act(s, 'A', { type: 'roll' }));
  ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping'].forEach(t => assert(G.act(s, 'A', { type: t })));
  assert.ifError(G.act(s, 'A', { type: 'move', h: 1, di: 1 })); assert.strictEqual(a.horses[1], 24); endBeat(s);
  assert.strictEqual(s.cn.stage, 'move'); assert(G.act(s, 'A', { type: 'move', h: 0, di: 1 }), 'a used die'); assert.ifError(G.act(s, 'A', { type: 'move', h: 0, di: 0 })); assert.strictEqual(a.horses[0], 7);
  const v = G.view(s, 'B'); assert.deepStrictEqual(v.moves, []); }
ok('with several moves the player picks horse and die; wrong horses, used dice, other seats and reserved types are refused');

// clocks: roll clock rolls and plays the best horses; move clock plays the best horse; turnSec 0 = no clock
{ const s = room(2, { turnSec: 20 }); assert(s.cn.deadline); G.tick(s, s.cn.deadline); assert(s.cn.stage === 'move' || s.cn.beat);
  if (s.cn.stage === 'move') { assert(s.cn.auto); G.tick(s, s.cn.deadline); assert(s.cn.beat); }
  const n = room(2, { turnSec: 0 }); assert.strictEqual(n.cn.deadline, null); assert.deepStrictEqual(G.due(n), []);
  const m = room(2), a = P(m, 'A'); a.horses = [5, 20, -1, -1]; turnTo(m, 'A'); rollAs(m, 2, 4); assert(!m.cn.auto && m.cn.deadline); G.tick(m, m.cn.deadline); assert.strictEqual(m.cn.beat.k, 'move'); }
ok('the roll clock rolls and runs the best horses; the move clock runs the best horse; Tắt = no clock');

// bots: prefer a kick, then leaving
{ const s = room(2), a = P(s, 'A'), b = P(s, 'B'); a.horses = [10, 30, -1, -1]; b.horses = [38, -1, -1, -1];
  turnTo(s, 'A'); rollAs(s, 2, 4); assert.deepStrictEqual(G.botMove(s, 'A'), { type: 'move', h: 0, di: 0 });
  const t = room(2), c = P(t, 'A'); c.horses = [10, -1, -1, -1]; turnTo(t, 'A'); rollAs(t, 6, 4); assert.strictEqual(G.botMove(t, 'A').h, 1); }
ok('bots kick when they can and bring horses out on a 6');

// leaving players: horses leave, the turn moves on, the last one wins
{ const s = room(3); const c = cur(s); assert.ifError(G.kick(s, c)); assert.notStrictEqual(cur(s), c); assert(P(s, c).gone);
  const o = s.players.filter(p => !p.gone).map(p => p.name); G.kick(s, o[0]); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, o[1]); }
ok('a player who leaves takes their horses off the board; one player left wins');

// after doubles the last pair stays on the table (view.prev) until the new roll; the end knows the winning roll and the length
{ const s = room(2), a = P(s, 'A'); a.horses = [5, 20, -1, -1]; turnTo(s, 'A'); rollAs(s, 2, 2); step(s); endBeat(s); if (s.cn.stage === 'move') { step(s); endBeat(s); }
  assert.strictEqual(s.cn.stage, 'roll'); assert.deepStrictEqual(G.view(s, 'A').prev, [2, 2]); rollAs(s, 3, 4); assert.strictEqual(G.view(s, 'A').prev, null);
  const w = room(2), b = P(w, 'A'); b.horses = [56, 55, 54, 50]; turnTo(w, 'A'); rollAs(w, 3, 1); G.act(w, 'A', { type: 'move', h: 3, di: 0 }); endBeat(w);
  const v = G.view(w, 'A'); assert.strictEqual(v.phase, 'over'); assert.deepStrictEqual(v.winDice, [3, 1]); assert(v.mins >= 1); assert.strictEqual(v.horsesN, 4); }
ok('after doubles the last pair stays dimmed until the new roll; the end has the winning roll and the length');

// bots: 600 games at 2/3/4 players, all end; horses conserved; seat fairness
{ const wins = { 2: [0, 0], 3: [0, 0, 0], 4: [0, 0, 0, 0] }, turns = { 2: 0, 3: 0, 4: 0 }, cnt = { 2: 0, 3: 0, 4: 0 }; let kicks = 0, long = 0, firstWin = 0;
  for (let gm = 0; gm < 600; gm++) {
    const n = 2 + (gm % 3), opt = [0, 0, 0, 4, 0, 3, 2][gm % 7], nh = opt || (n === 2 ? 4 : 3), s = room(n, { start: gm % 5 === 0 ? 6 : 16, horses: opt }), first = s.cn.turn; let guard = 0;
    while (s.phase === 'play' && guard++ < 20000) {
      const who = G.needed(s);
      if (!who.length) { const d = G.due(s); assert(d.length, 'stuck with nothing due: ' + s.cn.stage); G.tick(s, d[0]); continue; }
      const m = G.botMove(s, who[0]); assert(m, 'bot has no move ' + s.cn.stage); assert.ifError(G.act(s, who[0], m, Date.now()));
      for (const p of s.players) { assert.strictEqual(p.horses.length, nh); p.horses.forEach(x => assert(x >= -1 && x <= 56)); }
      // no two horses on one track cell, no two own horses on one column step
      const cells = {}; s.players.forEach(p => p.horses.forEach(x => { if (x >= 0 && x <= 50) { const c = G.absOf(p.ci, x); assert(!cells[c], 'two horses on one cell'); cells[c] = 1; } }));
      s.players.forEach(p => { const col = p.horses.filter(x => x > 50); assert.strictEqual(new Set(col).size, col.length); });
    }
    assert.strictEqual(s.phase, 'over', 'game ' + gm + ' did not end');
    if (!s.winner) { long++; continue; }
    const seat = s.players.findIndex(p => p.name === s.winner); wins[n][seat]++; if (!opt) { turns[n] += s.cn.turnNo; cnt[n]++; } if (seat === first) firstWin++;
    kicks += Object.values(s.cn.st).reduce((a, x) => a + x.kicks, 0);
    assert(G._t.done(s.players[seat]));
  }
  ok('600 bot games end (' + long + ' by the turn cap) · ' + (kicks / 600).toFixed(1) + ' kicks/game · turns/game (Tự động) 2p ' + (turns[2] / cnt[2]).toFixed(0) + ' · 3p ' + (turns[3] / cnt[3]).toFixed(0) + ' · 4p ' + (turns[4] / cnt[4]).toFixed(0));
  ok('seat fairness (wins per seat) 2p ' + wins[2].join('/') + ' · 3p ' + wins[3].join('/') + ' · 4p ' + wins[4].join('/') + ' · first to roll won ' + firstWin + '/600'); }

// the bot plays sensibly: it beats a player who picks a random legal horse
{ let smart = 0;
  for (let gm = 0; gm < 200; gm++) {
    const s = room(2, { horses: 2 }); let guard = 0;
    while (s.phase === 'play' && guard++ < 20000) {
      const who = G.needed(s);
      if (!who.length) { G.tick(s, G.due(s)[0]); continue; }
      let m = G.botMove(s, who[0]);
      if (who[0] === 'B' && m.type === 'move') { const r = s.cn.moves[Math.floor(Math.random() * s.cn.moves.length)]; m = { type: 'move', h: r.h, di: r.di }; }
      assert.ifError(G.act(s, who[0], m));
    }
    if (s.winner === 'A') smart++;
  }
  assert(smart > 110, 'smart bot won only ' + smart); ok('the bot beats a random mover ' + smart + '/200'); }
