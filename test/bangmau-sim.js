// node test/bangmau-sim.js — Bảng Màu engine: board, cue rules, hidden pawns, beats, scoring frame, cue-giver points,
// clocks, leaving, round count, and 400 bot games that all end (seat fairness printed)
const E = require('../games/phao/engine.js');
const G = require('../games/bangmau/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K', 'L', 'M'];
function room(n, o, mix) {
  const s = E.newRoom(); s.gameId = 'bangmau'; s.bmOpts = Object.assign({}, o || {});
  (mix ? NAMES.slice().sort(() => Math.random() - 0.5) : NAMES).slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
const names = s => s.players.map(p => p.name);
const guessers = s => names(s).filter(n => n !== s.bm.giver);
const beatEnd = s => { assert(s.bm.beatEnd); assert.deepStrictEqual(G.needed(s), []); G.tick(s, s.bm.beatEnd); };
const at = (c, r) => r * G.COLS + c;

// the board
{ assert.strictEqual(G.COLS, 30); assert.strictEqual(G.ROWS, 16); assert.strictEqual(G.COLORS.length, 480); assert(G.COLORS.every(c => /^#[0-9a-f]{6}$/.test(c)));
  assert.strictEqual(new Set(G.COLORS).size, 480); assert.strictEqual(G.coord(0), 'A1'); assert.strictEqual(G.coord(479), 'P30'); assert.strictEqual(G.coord(at(11, 5)), 'F12');
  assert(G.WORDS.length >= 100); assert(G.WORDS.every(w => G.checkCue({ bm: { used: [] } }, w.w, 1) === null), 'a table word breaks the cue rules');
  assert(G.WORDS.filter(w => w.tieng <= 2).every(w => G.checkCue({ bm: { used: [] } }, w.w, 0) === null)); }
ok('30×16 board, 480 different colours, A1…P30; ' + G.WORDS.length + ' table words, all legal cues');

// setup, rounds
{ for (let n = 3; n <= 10; n++) { const s = room(n); assert.strictEqual(s.bm.rounds, n * (n <= 6 ? 2 : 1)); assert.strictEqual(s.bm.stage, 'cue1'); assert.deepStrictEqual(G.needed(s), [s.bm.giver]); }
  assert.strictEqual(room(4, { turns: 1 }).bm.rounds, 4); assert.strictEqual(room(8, { turns: 2 }).bm.rounds, 16);
  const s2 = E.newRoom(); s2.gameId = 'bangmau'; NAMES.slice(0, 2).forEach((n, i) => E.claim(s2, 'c' + i, n)); assert(G.start(s2)); }
ok('3–10 players; everyone gives cues twice at 3–6, once at 7–10 (or as set); 2 cannot start');

// cue rules
{ const s = room(4), gv = s.bm.giver, other = guessers(s)[0];
  assert(G.act(s, other, { type: 'cue', card: 0, word: 'chanh' }));
  assert(G.act(s, gv, { type: 'cue', word: 'chanh' }), 'no card');
  assert(G.act(s, gv, { type: 'cue', card: 0, word: '' }));
  assert(/tên màu/.test(G.act(s, gv, { type: 'cue', card: 0, word: 'đỏ' })));
  assert(/tên màu/.test(G.act(s, gv, { type: 'cue', card: 0, word: 'Xanh' })));
  assert(G.act(s, gv, { type: 'cue', card: 0, word: 'lá chuối non' }), 'cue 1 is one word (≤ 2 tiếng)');
  assert(/số/.test(G.act(s, gv, { type: 'cue', card: 0, word: 'F12' })));
  assert.strictEqual(G.checkCue(s, 'rượu vang', 0), null, 'vang is not vàng');
  act(s, gv, { type: 'cue', card: 2, word: 'chanh' }); assert.strictEqual(s.bm.stage, 'guess1'); assert.strictEqual(s.bm.target, s.bm.cards[2]);
  assert(/so sánh/.test(G.checkCue(s, 'chanh hơn', 1))); assert(/đã dùng/.test(G.checkCue(s, 'chanh', 1))); assert.strictEqual(G.checkCue(s, 'chanh non', 1), null); }
ok('only the Người Gợi Ý; a card must be picked; one word, then up to two; no colour names, numbers, comparatives or repeats');

// secrecy and placing
{ const s = room(5), gv = s.bm.giver, gs = guessers(s);
  assert.deepStrictEqual(G.view(s, gs[0]).cards, []); assert.strictEqual(G.view(s, gv).cards.length, 4); assert.strictEqual(G.view(s, null).cards.length, 0);
  act(s, gv, { type: 'cue', card: 1, word: 'biển' });
  assert.strictEqual(G.view(s, gs[0]).target, null); assert.strictEqual(G.view(s, gv).target, s.bm.target); assert.strictEqual(G.view(s, null).target, null);
  assert(G.act(s, gv, { type: 'place', i: 5 })); assert(G.act(s, gs[0], { type: 'place', i: 999 }));
  act(s, gs[0], { type: 'place', i: 10 }); assert(G.act(s, gs[0], { type: 'place', i: 11 }), 'one pawn per stage');
  assert.strictEqual(G.view(s, gs[0]).pawns[gs[0]][0], 10); assert.strictEqual(G.view(s, gs[1]).pawns[gs[0]][0], null, 'hidden from others'); assert.strictEqual(G.view(s, gs[1]).players.find(p => p.name === gs[0]).placed[0], true);
  gs.slice(1).forEach((n, i) => act(s, n, { type: 'place', i: 10 })); // pawns may share a square
  assert.strictEqual(s.bm.stage, 'guess1'); assert(G.act(s, gs[0], { type: 'place', i: 3 })); assert.strictEqual(G.botMove(s, gs[0]), null); assert.deepStrictEqual(G.due(s), [s.bm.beatEnd]);
  beatEnd(s); assert.strictEqual(s.bm.stage, 'cue2'); assert.strictEqual(G.view(s, null).pawns[gs[1]][0], 10, 'revealed at cue 2');
  act(s, gv, { type: 'cue', word: 'biển sâu' }); assert.strictEqual(s.bm.stage, 'guess2');
  assert(/ô khác/.test(G.act(s, gs[0], { type: 'place', i: 10 }))); act(s, gs[0], { type: 'place', i: 40 });
  assert.strictEqual(G.view(s, gs[1]).pawns[gs[0]][1], null); }
ok('cards and target only on the Người Gợi Ý’s phone; pawns hidden until all are in; the beat holds every ✓; first pawns shown at cue 2; second pawn on another square');

// scoring
{ const s = room(5), gv = s.bm.giver, gs = guessers(s);
  act(s, gv, { type: 'cue', card: 0, word: 'chanh' }); const t = s.bm.target, c = t % 30, r = Math.floor(t / 30);
  const near = (dc, dr) => at(Math.min(29, Math.max(0, c + dc)), Math.min(15, Math.max(0, r + dr)));
  // choose offsets that stay on the board
  const sx = c >= 3 ? -1 : 1, sy = r >= 3 ? -1 : 1;
  const plan = { [gs[0]]: [t, near(sx, 0)], [gs[1]]: [near(sx, sy), near(2 * sx, 2 * sy)], [gs[2]]: [near(3 * sx, 0), near(0, 2 * sy)], [gs[3]]: [near(0, 3 * sy), near(3 * sx, 3 * sy)] };
  gs.forEach(n => act(s, n, { type: 'place', i: plan[n][0] })); beatEnd(s); act(s, gv, { type: 'cue', word: 'chanh non' }); gs.forEach(n => act(s, n, { type: 'place', i: plan[n][1] })); beatEnd(s);
  assert.strictEqual(s.bm.stage, 'reveal'); const sc = n => s.players.find(p => p.name === n).score;
  assert.strictEqual(sc(gs[0]), 5); assert.strictEqual(sc(gs[1]), 3); assert.strictEqual(sc(gs[2]), 1); assert.strictEqual(sc(gs[3]), 0);
  assert.strictEqual(sc(gv), 3, 'Người Gợi Ý: 1 per pawn inside the frame');
  const pops = s.bm.last.pops.map(x => x.p); assert.deepStrictEqual(pops, pops.slice().sort((a, b) => a - b), 'pops far → near');
  assert.strictEqual(G.view(s, null).target, t); assert(G.view(s, null).pawns[gs[3]][1] != null);
  G.tick(s, s.bm.deadline); assert.strictEqual(s.bm.round, 1); assert.strictEqual(s.bm.stage, 'cue1'); assert.notStrictEqual(s.bm.giver, gv); }
{ const s = room(3), gv = s.bm.giver, gs = guessers(s); act(s, gv, { type: 'cue', card: 0, word: 'chanh' }); const t = s.bm.target, c = t % 30, sx = c >= 1 ? -1 : 1;
  gs.forEach(n => act(s, n, { type: 'place', i: t })); beatEnd(s); act(s, gv, { type: 'cue', word: 'chanh non' }); gs.forEach(n => act(s, n, { type: 'place', i: t + sx })); beatEnd(s);
  assert.strictEqual(s.players.find(p => p.name === gv).score, 8, '3 players: 2 per pawn in the frame'); assert.strictEqual(s.players.find(p => p.name === gs[0]).score, 5); }
ok('3 on the target, 2 inside the frame, 1 touching it, 0 beyond; Người Gợi Ý 1 per pawn inside (2 at 3 players, max 9); points pop far → near; the next player gives cues');

// clocks
{ const s = room(4, { cueSec: 45, guessSec: 30 }), gv = s.bm.giver; G.tick(s, s.bm.deadline);
  assert.strictEqual(s.bm.stage, 'guess1'); assert(s.bm.auto[0]); assert(s.bm.cues[0]); assert(s.bm.target != null);
  act(s, guessers(s)[0], { type: 'place', i: 7 }); G.tick(s, s.bm.deadline); assert(s.bm.beatEnd); beatEnd(s); assert.strictEqual(s.bm.stage, 'cue2');
  G.tick(s, s.bm.deadline); assert.strictEqual(s.bm.stage, 'guess2'); assert(s.bm.auto[1]); G.tick(s, s.bm.deadline); beatEnd(s); assert.strictEqual(s.bm.stage, 'reveal');
  assert.strictEqual(s.bm.last.per[guessers(s)[1]][0], null); }
{ const s = room(4, { cueSec: 0, guessSec: 0 }); assert.strictEqual(s.bm.deadline, null); assert.deepStrictEqual(G.due(s), []); }
ok('cue clock gives a table word (marked auto); guess clock ends the stage, missing pawns score nothing; Tắt = no clock');

// leaving
{ const s = room(4); const gv = s.bm.giver; assert.ifError(G.kick(s, gv)); assert.strictEqual(s.bm.stage, 'guess1'); assert(s.bm.auto[0]);
  const gs = guessers(s); gs.slice(0, -1).forEach(n => act(s, n, { type: 'place', i: 3 })); G.kick(s, gs[gs.length - 1]); assert(s.bm.beatEnd); }
{ const s = room(3); G.kick(s, names(s)[0]); G.kick(s, names(s)[1]); assert.strictEqual(s.phase, 'over'); }
ok('a Người Gợi Ý who leaves: the table gives the cue; a guesser who leaves is skipped; one player left ends the game');

// reserved types, host end
{ const s = room(4); ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping'].forEach(t => assert(G.act(s, s.bm.giver, { type: t })));
  assert(G.act(s, names(s)[1], { type: 'endgame' })); act(s, names(s)[0], { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.bm.why, 'host'); }
ok('reserved message types are not moves; the host can end the game');

// bots: 400 games
{ const seatWins = {}, seatPts = {}, seatN = {}, stats = { exact: 0, pawns: 0, scored: 0, auto: 0, cues: 0 }; let rounds = 0, guard0 = 0;
  const homeHit = { n: 0, d: 0 };
  for (let gm = 0; gm < 400; gm++) {
    const n = 3 + (gm % 8), s = room(n, { cueSec: gm % 3 ? 60 : 0, guessSec: gm % 2 ? 45 : 0, turns: gm % 5 === 0 ? 1 : 0 }, true);
    let guard = 0, total0 = 0;
    while (s.phase === 'play' && guard++ < 4000) {
      const who = G.needed(s);
      if (!who.length || Math.random() < 0.01) { const d = G.due(s)[0]; if (d) G.tick(s, d); else if (!who.length) assert.fail('stuck: ' + s.bm.stage); continue; }
      const nm = who[Math.floor(Math.random() * who.length)], m = G.botMove(s, nm);
      assert(m, 'bot has no move: ' + s.bm.stage + ' ' + nm);
      assert.ifError(G.act(s, nm, m, Date.now()));
    }
    guard0 = Math.max(guard0, guard);
    assert.strictEqual(s.phase, 'over', 'game ' + gm + ' did not end');
    assert.strictEqual(s.bm.hist.length, s.bm.why === 'host' ? s.bm.hist.length : s.bm.rounds);
    // invariants: every point comes from a recorded round
    const sum = {}; s.bm.hist.forEach(h => { sum[h.giver] = (sum[h.giver] || 0) + h.gain; Object.keys(h.pts).forEach(k => { sum[k] = (sum[k] || 0) + h.pts[k]; });
      assert(h.gain <= 9); Object.keys(h.per).forEach(k => h.per[k].forEach((p, j) => { const i = h.pawns[k][j]; if (i == null) return; stats.pawns++; if (p) stats.scored++; if (p === 3) stats.exact++; assert.strictEqual(p, G.ptsFor(G.dist(i, h.target))); }));
      stats.cues += 2; stats.auto += h.auto.filter(Boolean).length; });
    s.players.forEach(p => assert.strictEqual(p.score, sum[p.name] || 0));
    const givers = {}; s.bm.hist.forEach(h => { givers[h.giver] = (givers[h.giver] || 0) + 1; }); assert(Object.values(givers).every(x => x === s.bm.times));
    rounds += s.bm.hist.length;
    s.players.forEach((p, i) => { const k = n + ':' + i; seatWins[k] = (seatWins[k] || 0) + (p.place === 1 ? 1 / s.bm.winners.length : 0); });
    s.players.forEach((p, i) => { seatN[i] = (seatN[i] || 0) + 1; seatPts[i] = (seatPts[i] || 0) + p.score / s.bm.rounds; });
  }
  ok('400 bot games end · ' + rounds + ' rounds · ' + (100 * stats.scored / stats.pawns).toFixed(0) + '% of pawns score, ' + (100 * stats.exact / stats.pawns).toFixed(1) + '% exact · scores = sum of rounds · everyone gives cues equally');
  console.log('   points per round by seat: ' + Object.keys(seatPts).map(k => k + ':' + (seatPts[k] / seatN[k]).toFixed(2)).join(' '));
  [4, 6, 10].forEach(n => console.log('   wins by seat at ' + n + ' players (50 games): ' + Array.from({ length: n }, (_, i) => (seatWins[n + ':' + i] || 0).toFixed(1)).join(' ')));
}
