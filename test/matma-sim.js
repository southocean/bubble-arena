// node test/matma-sim.js — Mật Mã engine: teams, the key, clues, guesses up to n+1, the assassin, Dừng, clocks, who wins
const E = require('../games/phao/engine.js');
const D = require('../games/matma/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'matma'; s.mmOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(D.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(D.act(s, n, m, Date.now()));
const host = s => D.view(s, null).host;
function play(n, o) { const s = room(n, o); act(s, host(s), { type: 'go' }); return s; }
const boss = s => s.mm.boss[s.mm.turn];
const guesser = s => s.mm.teams[s.mm.turn].find(n => n !== boss(s));
const cards = (s, k) => s.mm.key.map((x, i) => i).filter(i => s.mm.key[i] === k && !s.mm.open[i]);
const clue = (s, n) => act(s, boss(s), { type: 'clue', word: 'Zxq', n });

// teams + the deal
{ const s = room(7); assert.strictEqual(s.mm.stage, 'teams'); assert.strictEqual(s.mm.teams.r.length + s.mm.teams.b.length, 7); assert(Math.abs(s.mm.teams.r.length - s.mm.teams.b.length) <= 1);
  const x = s.mm.teams.r[1]; act(s, x, { type: 'swap' }); assert(s.mm.teams.b.indexOf(x) >= 0); act(s, x, { type: 'boss' }); assert.strictEqual(s.mm.boss.b, x);
  const notHost = s.players.map(p => p.name).find(n => n !== host(s)); assert(D.act(s, notHost, { type: 'go' }));
  act(s, host(s), { type: 'go' }); assert.strictEqual(s.mm.stage, 'clue');
  const f = s.mm.first; assert.strictEqual(s.mm.key.filter(k => k === f).length, 9); assert.strictEqual(s.mm.key.filter(k => k === (f === 'r' ? 'b' : 'r')).length, 8);
  assert.strictEqual(s.mm.key.filter(k => k === 'n').length, 7); assert.strictEqual(s.mm.key.filter(k => k === 'k').length, 1); assert.strictEqual(new Set(s.mm.words).size, 25); assert.strictEqual(s.mm.turn, f); }
{ const s = room(4); act(s, s.mm.teams.r[0], { type: 'swap' }); assert(D.act(s, host(s), { type: 'go' })); }
{ const s = E.newRoom(); s.gameId = 'matma'; ['A', 'B', 'C'].forEach((n, i) => E.claim(s, 'c' + i, n)); assert(D.start(s)); }
ok('auto-balanced teams; swap side and claim Trùm; only the host starts, 2+ per team; key 9/8/7/1; starting team has 9');

// the key is secret: only the two Trùm (and everyone once it is over)
{ const s = play(6); const v0 = D.view(s, null), vb = D.view(s, s.mm.boss.r), vg = D.view(s, s.mm.teams.r.find(n => n !== s.mm.boss.r));
  assert(v0.board.every(c => c.key === null)); assert(vg.board.every(c => c.key === null)); assert(vb.board.every(c => c.key)); assert(vb.iAmBoss && !vg.iAmBoss); }
ok('the key only on the Trùm phones');

// clues: only the Trùm on turn; not a board word; one word
{ const s = play(6); assert(D.act(s, guesser(s), { type: 'clue', word: 'Zxq', n: 1 })); const w = s.mm.words[0];
  assert(D.act(s, boss(s), { type: 'clue', word: w.toLowerCase(), n: 1 })); assert(D.act(s, boss(s), { type: 'clue', word: 'một hai ba', n: 1 })); assert(D.act(s, boss(s), { type: 'clue', word: '', n: 1 }));
  assert(D.act(s, guesser(s), { type: 'open', i: 0 })); clue(s, 2); assert.strictEqual(s.mm.stage, 'guess'); assert(D.act(s, boss(s), { type: 'open', i: cards(s, s.mm.turn)[0] })); }
ok('clue: Trùm on turn only; no board word, one word (max 2 syllables); Trùm cannot guess; no guessing before the clue');

// guessing: own agent → go on, up to n+1; passer-by / other team → turn ends; Dừng after one guess
{ const s = play(6); const t = s.mm.turn; clue(s, 1); assert(D.act(s, guesser(s), { type: 'stop' }));
  act(s, guesser(s), { type: 'open', i: cards(s, t)[0] }); assert.strictEqual(s.mm.turn, t); act(s, guesser(s), { type: 'open', i: cards(s, t)[0] });
  assert.notStrictEqual(s.mm.turn, t); assert.strictEqual(s.mm.stage, 'clue'); assert.strictEqual(s.mm.clues[0].done, 'max'); }
{ const s = play(6); const t = s.mm.turn; clue(s, 3); act(s, guesser(s), { type: 'open', i: cards(s, 'n')[0] }); assert.notStrictEqual(s.mm.turn, t); assert.strictEqual(s.mm.clues[0].done, 'miss'); }
{ const s = play(6); const t = s.mm.turn, o = t === 'r' ? 'b' : 'r'; clue(s, 3); act(s, guesser(s), { type: 'open', i: cards(s, o)[0] }); assert.strictEqual(s.mm.turn, o); assert.strictEqual(D.view(s, null).left[o], 7); }
{ const s = play(6); const t = s.mm.turn; clue(s, 2); act(s, guesser(s), { type: 'open', i: cards(s, t)[0] }); act(s, guesser(s), { type: 'stop' }); assert.notStrictEqual(s.mm.turn, t); }
{ const s = play(6); const t = s.mm.turn; clue(s, 0); for (let k = 0; k < 5; k++) act(s, guesser(s), { type: 'open', i: cards(s, t)[0] }); assert.strictEqual(s.mm.turn, t); }
{ const s = play(6); clue(s, 1); const g = guesser(s), i = cards(s, 'n')[0]; act(s, g, { type: 'pick', i }); assert.deepStrictEqual(D.view(s, null).picks[i], [g]); act(s, g, { type: 'pick', i }); assert(!D.view(s, null).picks[i]);
  const o = s.mm.teams[s.mm.turn === 'r' ? 'b' : 'r'].find(n => n !== s.mm.boss[s.mm.turn === 'r' ? 'b' : 'r']); assert(D.act(s, o, { type: 'open', i })); }
ok('own agent goes on (max n+1); miss or other agent ends the turn; Dừng after one guess; 0 = no limit; picks show; other team cannot open');

// the assassin loses at once; finishing your agents wins (even via the other team)
{ const s = play(6); const t = s.mm.turn; clue(s, 1); act(s, guesser(s), { type: 'open', i: cards(s, 'k')[0] }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, t === 'r' ? 'b' : 'r'); assert.strictEqual(s.mm.why, 'kill');
  assert(D.view(s, null).board.every(c => c.key)); assert(s.players.filter(p => p.place === 1).every(p => s.mm.teams[s.winner].indexOf(p.name) >= 0)); }
{ const s = play(6); const t = s.mm.turn, o = t === 'r' ? 'b' : 'r'; cards(s, o).slice(1).forEach(i => { s.mm.open[i] = true; }); clue(s, 2); act(s, guesser(s), { type: 'open', i: cards(s, o)[0] }); assert.strictEqual(s.winner, o); assert.strictEqual(s.mm.why, 'all'); }
{ const s = play(6); const t = s.mm.turn; cards(s, t).slice(1).forEach(i => { s.mm.open[i] = true; }); clue(s, 1); act(s, guesser(s), { type: 'open', i: cards(s, t)[0] }); assert.strictEqual(s.winner, t); }
ok('Sát thủ → the other team wins at once; all your agents found → you win, even when the other team opened the last one');

// clocks
{ const s = play(6, { clueSec: 60, guessSec: 90 }); const t = s.mm.turn; D.tick(s, s.mm.deadline); assert.notStrictEqual(s.mm.turn, t); assert.strictEqual(s.mm.clues[0].done, 'time');
  clue(s, 2); D.tick(s, s.mm.deadline); assert.strictEqual(s.mm.turn, t); }
{ const s = play(6); assert.strictEqual(s.mm.deadline, null); }
{ const s = room(6); D.tick(s, s.mm.deadline); assert.strictEqual(s.mm.stage, 'clue'); }
ok('clue clock passes the turn; guess clock ends it; no clock by default; teams stage starts on its own');

// leaving: the Trùm leaves → the next teammate takes over; a lone player is Trùm and guesser
{ const s = play(4); const t = s.mm.turn, b = boss(s), mate = guesser(s); assert.ifError(D.kick(s, b)); assert.strictEqual(s.mm.boss[t], mate);
  act(s, mate, { type: 'clue', word: 'Zxq', n: 1 }); act(s, mate, { type: 'open', i: cards(s, t)[0] }); assert.strictEqual(s.mm.turn, t); assert.ifError(D.kick(s, mate)); assert.strictEqual(s.phase, 'over'); }
ok('Trùm leaves → teammate takes over; a lone player clues and guesses; a team emptied loses');

// bots play whole games to the end, 4 to 12 players
{ let wins = { r: 0, b: 0 }, kills = 0, games = 0;
  for (let g = 0; g < 200; g++) {
    const n = 4 + (g % 9), s = room(n, { clueSec: 60, guessSec: 90 });
    let guard = 0;
    while (s.phase === 'play' && guard++ < 2000) {
      const who = D.needed(s);
      if (!who.length || Math.random() < 0.03) { D.tick(s, (s.mm.deadline || Date.now()) + 1); continue; }
      const nm = who[Math.floor(Math.random() * who.length)], m = D.botMove(s, nm);
      if (m) assert.ifError(D.act(s, nm, m, Date.now()));
    }
    assert.strictEqual(s.phase, 'over', 'game ' + g + ' did not end'); games++; wins[s.winner]++; if (s.mm.why === 'kill') kills++;
    const v = D.view(s, s.players[0].name); assert(v.board.length === 25 && v.left);
  }
  ok(games + ' bot games end · Đỏ ' + wins.r + ' / Xanh ' + wins.b + ' · ' + kills + ' by the Sát thủ'); }
