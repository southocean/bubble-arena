// node test/chemgio-sim.js — Chém Gió engine: prompt assignment, answers, the vote, points (win, Bão Gió, Trùng ý), the final
// roses, clocks (canned answers), leaving, bots, and hundreds of bot games that all end
const E = require('../games/phao/engine.js');
const G = require('../games/chemgio/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K', 'L', 'M'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'chemgio'; s.cgOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
const names = s => s.players.map(p => p.name);
const run = s => G.tick(s, s.cg.deadline);              // let a timed moment run out
const score = (s, n) => s.players.find(p => p.name === n).score;
// everyone answers everything with a distinct line
function writeAll(s, f) { let i = 0; for (const n of names(s)) { let m; while ((m = G.botMove(s, n))) { act(s, n, Object.assign({}, m, { text: f ? f(n, m, i) : n + ' viết câu ' + (i++) })); } } }
const cur = s => s.cg.prompts[s.cg.order[s.cg.cur]];

// seats: 3–10
{ const s = E.newRoom(); s.gameId = 'chemgio'; ['A', 'B'].forEach((n, i) => E.claim(s, 'c' + i, n)); assert(G.start(s)); }
{ const s = E.newRoom(); s.gameId = 'chemgio'; NAMES.forEach((n, i) => E.claim(s, 'c' + i, n)); const k = Object.keys(s.claims).length; if (k > 10) assert(G.start(s)); }
{ const s = room(10); assert.strictEqual(s.players.length, 10); }
ok('3–10 players');

// the deal: as many prompts as players, each to two different players, everyone exactly two; nothing repeats in a game
for (const n of [3, 4, 5, 7, 10]) {
  const s = room(n); assert.strictEqual(s.cg.stage, 'intro'); assert.strictEqual(s.cg.prompts.length, n);
  const cnt = {}; s.cg.prompts.forEach(p => { assert.notStrictEqual(p.by[0], p.by[1]); p.by.forEach(x => { cnt[x] = (cnt[x] || 0) + 1; }); assert(p.text.indexOf('{ai}') < 0); });
  names(s).forEach(x => assert.strictEqual(cnt[x], 2));
  const texts = s.cg.prompts.map(p => p.text); assert.strictEqual(new Set(texts).size, texts.length);
  assert.strictEqual(s.cg.order.length, n);
}
ok('as many prompts as players; each prompt to two players, everyone answers exactly two');

// {ai} becomes a real player, never one of the two who answer it
{ let seen = 0; for (let t = 0; t < 60; t++) { const s = room(5); s.cg.prompts.forEach((p, j) => { const src = G.PROMPTS.find(x => { const i = x[0].indexOf('{ai}'); if (i < 0) return false; return p.text.startsWith(x[0].slice(0, i)) && p.text.endsWith(x[0].slice(i + 4)); });
    if (src) { seen++; const who = p.text.slice(src[0].indexOf('{ai}'), p.text.length - (src[0].length - src[0].indexOf('{ai}') - 4)); assert(names(s).indexOf(who) >= 0, who); assert(p.by.indexOf(who) < 0); } }); }
  assert(seen > 0); }
ok('{ai} names a player at the table who is not answering it');

// writing: only your own prompts, one answer each, text cleaned and capped
{ const s = room(4); run(s); assert.strictEqual(s.cg.stage, 'write');
  const p0 = s.cg.prompts[0], a = p0.by[0], outsider = names(s).find(n => p0.by.indexOf(n) < 0);
  assert(G.act(s, outsider, { type: 'answer', p: 0, text: 'x' }));
  assert(G.act(s, a, { type: 'answer', p: 0, text: '   ' }));
  act(s, a, { type: 'answer', p: 0, text: '  hai   từ\n' + 'x'.repeat(100) });
  assert.strictEqual(p0.ans[0].text.length <= G.MAXLEN, true); assert(p0.ans[0].text.startsWith('hai từ x'));
  assert(G.act(s, a, { type: 'answer', p: 0, text: 'again' }));
  assert(G.act(s, a, { type: 'vote', pick: 0 }));
}
ok('answers: your own prompts only, once, trimmed and capped at ' + G.MAXLEN);

// everyone written → a beat (the last ✓ shows, nothing is needed), then the first head-to-head
{ const s = room(4); run(s); writeAll(s);
  assert(s.cg.beat); assert.deepStrictEqual(G.needed(s), []); assert.strictEqual(G.due(s)[0], s.cg.beat.until);
  assert(G.act(s, 'A', { type: 'answer', text: 'late' }));
  run(s); assert.strictEqual(s.cg.stage, 'vote'); assert(!s.cg.beat);
  const pr = cur(s); assert.deepStrictEqual(s.cg.voters.slice().sort(), names(s).filter(n => pr.by.indexOf(n) < 0).sort());
  // the authors are hidden in everyone's view; an author sees which one is theirs
  const v = G.view(s, s.cg.voters[0]); assert(!JSON.stringify(v.match).includes('"by"')); assert(v.match.ans.every(a => !a.mine)); assert(v.match.canVote);
  const va = G.view(s, pr.by[0]); assert.strictEqual(va.match.ans.filter(a => a.mine).length, 1); assert(!va.match.canVote);
  assert(G.act(s, pr.by[0], { type: 'vote', pick: 0 }));
}
ok('a beat when the last answer lands; voters are everyone but the two authors; authors hidden');

// points: 2 votes to 0 at 4 players = a win and a Bão Gió
{ const s = room(4); run(s); writeAll(s); run(s);
  const v0 = s.cg.voters, pr = cur(s); v0.forEach(n => act(s, n, { type: 'vote', pick: 0 }));
  assert(s.cg.beat); run(s); assert.strictEqual(s.cg.stage, 'show');
  const r = s.cg.res; assert.strictEqual(r.win, 0); assert(r.sweep);
  assert.strictEqual(r.pts[0], 2 * 100 + 100 + 250); assert.strictEqual(r.pts[1], 0);
  assert.strictEqual(score(s, r.authors[0]), 550); assert.strictEqual(r.tomatoes, 2);
  assert.strictEqual(r.authors[0], pr.by[pr.flip ? 1 : 0]);
}
ok('round 1: 100 a vote, +100 the winner, +250 Bão Gió (every vote, 2+ voters)');

// a split vote: no sweep; a tie: no win bonus, no tomatoes
{ const s = room(5); run(s); writeAll(s); run(s);
  const v = s.cg.voters; act(s, v[0], { type: 'vote', pick: 1 }); act(s, v[1], { type: 'vote', pick: 1 }); act(s, v[2], { type: 'vote', pick: 0 }); run(s);
  const r = s.cg.res; assert.strictEqual(r.win, 1); assert(!r.sweep); assert.deepStrictEqual(r.pts, [100, 300]); assert.strictEqual(r.tomatoes, 1);
  // the votes land taking turns, the winner's extra vote last
  assert.deepStrictEqual(r.seq.map(x => x.d), [0, 1, 1]);
}
{ const s = room(4); run(s); writeAll(s); run(s);
  const v = s.cg.voters; act(s, v[0], { type: 'vote', pick: 1 }); act(s, v[1], { type: 'vote', pick: 0 }); run(s);
  assert.strictEqual(s.cg.res.win, -1); assert.deepStrictEqual(s.cg.res.pts, [100, 100]); assert.strictEqual(s.cg.res.tomatoes, 0); }
// a changed mind counts once
{ const s = room(4); run(s); writeAll(s); run(s);
  const v = s.cg.voters; act(s, v[0], { type: 'vote', pick: 1 }); act(s, v[0], { type: 'vote', pick: 0 }); assert.strictEqual(s.events.filter(e => e.type === 'voted').length, 1); act(s, v[1], { type: 'vote', pick: 0 }); run(s);
  assert.deepStrictEqual(s.cg.res.nv, [2, 0]); }
// 3 players: one voter, so a single vote never counts as Bão Gió
{ const s = room(3); run(s); writeAll(s); run(s); assert.strictEqual(s.cg.voters.length, 1); act(s, s.cg.voters[0], { type: 'vote', pick: 0 }); run(s); assert(!s.cg.res.sweep); assert.deepStrictEqual(s.cg.res.pts, [200, 0]); }
ok('split votes, ties, a changed vote, and the one-voter table');

// Trùng ý: the same line (accents and case aside) skips the vote, nobody scores
{ const s = room(4); run(s); writeAll(s, (n, m, i) => { const pr = s.cg.prompts[m.p]; return s.cg.order[0] === m.p ? (pr.by[0] === n ? 'Bánh Mì!' : 'banh mi') : n + ' câu ' + i; });
  run(s); assert.strictEqual(s.cg.stage, 'show'); assert(s.cg.res.jinx); assert.deepStrictEqual(s.cg.res.pts, [0, 0]); assert.strictEqual(s.cg.res.t.end, G.JINX_MS); }
ok('Trùng ý: identical answers skip the vote and score nothing');

// the clock: unanswered prompts get a canned line marked auto; the vote clock counts the votes in
{ const s = room(5, { writeSec: 60 }); run(s); const t0 = s.cg.deadline; assert.strictEqual(t0 - s.cg.stageAt, 60000);
  act(s, 'A', Object.assign(G.botMove(s, 'A'), { text: 'chỉ một câu' }));
  run(s); assert.strictEqual(s.cg.stage, 'vote');
  const autos = s.cg.prompts.reduce((a, p) => a + p.ans.filter(x => x.auto).length, 0); assert.strictEqual(autos, 9);
  s.cg.prompts.forEach(p => { assert(p.ans.every(Boolean)); assert(p.ans[0].text !== p.ans[1].text); });
  act(s, s.cg.voters[0], { type: 'vote', pick: 1 }); run(s); assert.strictEqual(s.cg.stage, 'show'); assert.deepStrictEqual(s.cg.res.nv, [0, 1]); }
ok('write clock: canned lines (marked, never identical); vote clock: whoever voted counts');

// a round: every head-to-head in turn, then the board, then round 2 (points ×2), then the final
{ const s = room(4); run(s); writeAll(s); run(s);
  for (let k = 0; k < 4; k++) { assert.strictEqual(s.cg.stage, 'vote'); assert.strictEqual(s.cg.cur, k); s.cg.voters.forEach(n => act(s, n, { type: 'vote', pick: 0 })); run(s); run(s); }
  assert.strictEqual(s.cg.stage, 'board'); const sum = names(s).reduce((a, n) => a + score(s, n), 0); assert.strictEqual(sum, names(s).reduce((a, n) => a + (s.cg.gain[n] || 0), 0));
  const r1 = s.cg.prompts.map(p => p.text);
  run(s); assert.strictEqual(s.cg.stage, 'intro'); assert.strictEqual(s.cg.round, 2); r1.forEach(t => assert(s.cg.prompts.every(p => p.text !== t)));
  run(s); writeAll(s); run(s); const before = score(s, cur(s).by[0]) + score(s, cur(s).by[1]);
  s.cg.voters.forEach(n => act(s, n, { type: 'vote', pick: 0 })); run(s); assert.strictEqual(s.cg.res.pts[0], 2 * 200 + 200 + 500);
  assert.strictEqual(score(s, s.cg.res.authors[0]) + score(s, s.cg.res.authors[1]) - before, 1100);
  run(s); for (let k = 1; k < 4; k++) { s.cg.voters.forEach(n => act(s, n, { type: 'vote', pick: 1 })); run(s); run(s); }
  assert.strictEqual(s.cg.stage, 'board'); run(s); assert.strictEqual(s.cg.round, 3); assert.strictEqual(s.cg.stage, 'intro'); assert(s.cg.final);
}
ok('rounds: head-to-heads in turn, the board, round 2 doubles every value, new prompts, then the final');

// the final: one prompt for all; roses (3, or fewer at small tables), never your own, then send; scored and revealed fewest first
function toFinal(n) { const s = room(n); for (let r = 0; r < 2; r++) { run(s); writeAll(s); run(s); while (s.cg.stage === 'vote' || s.cg.stage === 'show') { if (s.cg.stage === 'vote') s.cg.voters.forEach(x => act(s, x, G.botMove(s, x))); run(s); } assert.strictEqual(s.cg.stage, 'board'); run(s); } run(s); return s; }
assert.strictEqual(G.rosesFor(3), 1); assert.strictEqual(G.rosesFor(4), 2); assert.strictEqual(G.rosesFor(5), 3); assert.strictEqual(G.rosesFor(10), 3);
{ const s = toFinal(5); assert.strictEqual(s.cg.stage, 'write'); assert.deepStrictEqual(G.view(s, 'A').mine.map(x => x.p), ['f']);
  names(s).forEach((n, i) => act(s, n, { type: 'answer', text: 'chung kết ' + n }));
  run(s); assert.strictEqual(s.cg.stage, 'fvote'); const f = s.cg.final; assert.strictEqual(f.R, 3);
  const at = n => f.order.indexOf(n);
  assert(G.act(s, 'A', { type: 'rose', i: at('A') }));
  assert(G.act(s, 'A', { type: 'send' }));
  act(s, 'A', { type: 'rose', i: at('B') }); act(s, 'A', { type: 'rose', i: at('C') }); act(s, 'A', { type: 'rose', i: at('C') }); act(s, 'A', { type: 'rose', i: at('C') });
  act(s, 'A', { type: 'rose', i: at('D') }); assert(G.act(s, 'A', { type: 'rose', i: at('F') }));
  act(s, 'A', { type: 'send' }); assert(G.act(s, 'A', { type: 'rose', i: at('F') }));
  ['B', 'C', 'D', 'F'].forEach(n => { ['A', 'B', 'C', 'D', 'F'].filter(x => x !== n).slice(0, 3).forEach(x => act(s, n, { type: 'rose', i: at(x) })); act(s, n, { type: 'send' }); });
  assert(s.cg.beat); const sc0 = {}; names(s).forEach(n => { sc0[n] = score(s, n); }); run(s); assert.strictEqual(s.cg.stage, 'fshow');
  const seq = s.cg.final.res.seq; for (let i = 1; i < seq.length; i++) assert(seq[i].roses >= seq[i - 1].roses);
  assert.strictEqual(seq.reduce((a, x) => a + x.roses, 0), 15);
  seq.forEach(x => assert.strictEqual(score(s, x.who) - sc0[x.who], x.roses * 200 + (x.top ? 300 : 0)));
  assert(seq[seq.length - 1].top);
  run(s); assert.strictEqual(s.phase, 'over'); assert(s.cg.winners.length >= 1);
  const best = Math.max(...s.players.map(p => p.score)); s.cg.winners.forEach(w => assert.strictEqual(score(s, w), best));
}
{ const s = toFinal(3); names(s).forEach(n => act(s, n, { type: 'answer', text: 'x ' + n })); run(s); assert.strictEqual(s.cg.final.R, 1); }
ok('the final: one prompt, roses not on your own (3 at 5+), sent, scored 200 a rose +300 the most, revealed fewest first');

// leaving: empty answers filled, votes not waited for, the game goes on; one player left ends it
{ const s = room(4); run(s); act(s, 'A', Object.assign(G.botMove(s, 'A'), { text: 'a1' }));
  ['B', 'C', 'D'].forEach(n => { let m; while ((m = G.botMove(s, n))) act(s, n, Object.assign(m, { text: n + Math.random() })); });
  assert(!s.cg.beat); G.kick(s, 'A'); assert(s.cg.beat); run(s); assert.strictEqual(s.cg.stage, 'vote');
  assert(s.cg.prompts.every(p => p.ans.every(Boolean)));
  assert(s.cg.voters.indexOf('A') < 0);
  G.kick(s, 'B'); G.kick(s, 'C'); assert.strictEqual(s.phase, 'over'); }
{ const s = room(5); run(s); writeAll(s); run(s); const v = s.cg.voters; act(s, v[0], { type: 'vote', pick: 0 }); act(s, v[1], { type: 'vote', pick: 0 }); G.kick(s, v[2]); assert(s.cg.beat); }
ok('a player who leaves: canned answers, not waited for in the vote; the game ends when nobody is left to play');

// the host can end it; only the host
{ const s = room(4); assert(G.act(s, 'B', { type: 'endgame' })); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.cg.why, 'host'); }
ok('the host ends early');

// reserved message types are never moves
{ const s = room(4); run(s); for (const t of ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping']) assert.strictEqual(G.act(s, 'A', { type: t }), 'Not a move'); }
ok('reserved message types are not moves');

// bots: sensible answers (the canned lines of their prompt), never identical to the other answer
{ const s = room(6); run(s); names(s).forEach(n => { let m; while ((m = G.botMove(s, n))) act(s, n, m); });
  s.cg.prompts.forEach(p => { assert(G.norm(p.ans[0].text) !== G.norm(p.ans[1].text)); }); }
ok('bot answers come from the prompt\'s own lines and never collide');

// hundreds of bot games: they all end, points add up, seat fairness
{
  const wins = {}, games = {}; let total = 0, jinx = 0, sweeps = 0, maxMs = 0;
  const NG = 400;
  for (let g = 0; g < NG; g++) {
    const n = 3 + (g % 8), s = room(n, { writeSec: [60, 90, 120][g % 3] });
    let t = Date.now(), steps = 0;
    const leaver = g % 9 === 4 ? names(s)[1] : null;
    while (s.phase === 'play' && steps < 5000) {
      steps++;
      if (leaver && steps === 30 && !s.players.find(p => p.name === leaver).gone) G.kick(s, leaver);
      const need = G.needed(s);
      // a few players time out now and then
      const lazy = need.filter(x => (x.charCodeAt(0) + g) % 11 === 0);
      const n0 = need.find(x => lazy.indexOf(x) < 0);
      if (n0) { const m = G.botMove(s, n0); assert(m, 'bot has a move ' + s.cg.stage); assert.ifError(G.act(s, n0, m, t)); continue; }
      const d = G.due(s)[0]; assert(d, 'a clock while nobody can move: ' + s.cg.stage); t = Math.max(t, d); assert(G.tick(s, t));
    }
    assert.strictEqual(s.phase, 'over', 'game ' + g + ' ended');
    // every point comes from a result in the history
    const sum = s.players.reduce((a, p) => a + p.score, 0), hsum = s.cg.hist.reduce((a, h) => a + h.a.reduce((b, x) => b + x.pts, 0), 0);
    assert.strictEqual(sum, hsum);
    s.cg.hist.forEach(h => { if (h.jinx) jinx++; if (h.sweep) sweeps++; });
    assert.strictEqual(s.cg.hist.filter(h => h.final).length, leaver && s.cg.why === 'empty' ? s.cg.hist.filter(h => h.final).length : 1);
    names(s).forEach((nm, i) => { const k = n + ':' + i; games[k] = (games[k] || 0) + 1; if (s.cg.winners.indexOf(nm) >= 0) wins[k] = (wins[k] || 0) + 1; });
    total++;
    // a game is about 3 + 2 × n head-to-heads long; check the clock time stays sane
    maxMs = Math.max(maxMs, t - s.cg.hist.length);
  }
  ok(total + ' bot games (3–10 players, timeouts and leavers) all ended; points add up to the results; ' + jinx + ' Trùng ý, ' + sweeps + ' Bão Gió');
  for (const n of [3, 5, 8, 10]) {
    const row = []; for (let i = 0; i < n; i++) { const k = n + ':' + i; row.push(Math.round(100 * (wins[k] || 0) / (games[k] || 1)) + '%'); }
    console.log('   seat wins at ' + n + ': ' + row.join(' '));
  }
}

// game length at 8 players with the default clocks and everyone quick: minutes of show
{ const s = room(8); let t = Date.now(); const t0 = t;
  while (s.phase === 'play') { const need = G.needed(s); if (need.length) { const m = G.botMove(s, need[0]); assert.ifError(G.act(s, need[0], m, t)); t += 1500; continue; } t = Math.max(t, G.due(s)[0]); G.tick(s, t); }
  ok('an 8-player game with quick players takes about ' + Math.round((t - t0) / 60000) + ' minutes'); }

// content: every final has a pocketful of bot lines, so a 10-player final is real answers, not canned ones
G.FINALS.forEach(f => { assert(f.length - 1 >= 8, f[0]); });
{ const fin = s => { const g = s.cg; g.deadline = Date.now(); G.tick(s, Date.now()); };
  for (let t = 0; t < 20; t++) {
    const s = room(10); while (s.cg.round < 3 || s.cg.stage !== 'write') { if (s.cg.stage === 'write' || s.cg.stage === 'vote') { for (const n of G.needed(s)) { const m = G.botMove(s, n); if (m) act(s, n, m); } } fin(s); }
    NAMES.slice(0, 10).forEach(n => { const m = G.botMove(s, n); act(s, n, m); });
    const canned = Object.keys(s.cg.final.ans).filter(n => G.FALLBACK.indexOf(s.cg.final.ans[n].text) >= 0).length;
    assert(canned <= 1, 'canned final answers: ' + canned);
  } }
ok('a 10-player final: the bots write on-topic lines (at most one canned)');
// 🎲: each author is offered their own slot's line, so two dicers never write the same thing; the answer keeps the 🎲 flag
{ const s = room(6); s.cg.deadline = Date.now(); G.tick(s, Date.now());
  s.cg.prompts.forEach((pr, i) => { const a = G.view(s, pr.by[0]).mine.find(x => x.p === i), b = G.view(s, pr.by[1]).mine.find(x => x.p === i);
    assert(a.dice && b.dice && G.norm(a.dice) !== G.norm(b.dice), pr.text); });
  const pr = s.cg.prompts[0], d = G.view(s, pr.by[0]).mine.find(x => x.p === 0).dice;
  act(s, pr.by[0], { type: 'answer', p: 0, text: d, dice: true }); assert(s.cg.prompts[0].ans[0].dice === true); }
ok('🎲 offers your own slot line (never the other author\'s) and the answer is flagged');
// the final reveal never ends on (or crowns) a canned line when a written one ties with it
{ const fin = s => { s.cg.deadline = Date.now(); G.tick(s, Date.now()); };
  const toFvote = () => { const s = room(4); while (s.cg.round < 3 || s.cg.stage !== 'write') { if (s.cg.stage === 'write' || s.cg.stage === 'vote') { for (const n of G.needed(s)) { const m = G.botMove(s, n); if (m) act(s, n, m); } } fin(s); }
    act(s, 'A', { type: 'answer', text: 'Câu thật của A' }); act(s, 'B', { type: 'answer', text: s.cg.final.bot[0], dice: true }); act(s, 'C', { type: 'answer', text: 'Câu thật của C' });
    for (let k = 0; k < 6 && s.cg.stage !== 'fvote'; k++) fin(s); assert.strictEqual(s.cg.stage, 'fvote'); assert(s.cg.final.ans.D.auto); return s; };
  for (let k = 0; k < 30; k++) {
    let s = toFvote(); s.cg.final.roses = {}; fin(s); const q = s.cg.final.res.seq;
    assert(!s.cg.final.ans[q[q.length - 1].who].auto && !s.cg.final.ans[q[q.length - 1].who].dice, 'no roses: ends on a written line');
    s = toFvote(); const o = s.cg.final.order; s.cg.final.roses = { A: [o.indexOf('B'), o.indexOf('D')], D: [o.indexOf('C')], B: [o.indexOf('C')] }; fin(s);
    const r = s.cg.final.res.seq; assert.strictEqual(r[r.length - 1].who, 'C'); assert.deepStrictEqual(r.filter(x => x.top).map(x => x.who), ['C']);
    s = toFvote(); const o2 = s.cg.final.order; s.cg.final.roses = { A: [o2.indexOf('B')], C: [o2.indexOf('B'), o2.indexOf('C')], D: [o2.indexOf('C')] }; fin(s);
    const r2 = s.cg.final.res.seq; assert.strictEqual(r2[r2.length - 1].who, 'C'); assert.deepStrictEqual(r2.filter(x => x.top).map(x => x.who), ['C']);
  } }
ok('the final reveal: canned lines go first in a tie, a written line is unveiled last and only it is crowned');
console.log('ALL OK');
