// node test/spy-sim.js — Ai Là Gián Điệp engine: the deal, describing in turn, votes and revotes, the Mũ Trắng's guess, who wins
const E = require('../games/phao/engine.js');
const Y = require('../games/spy/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'spy'; s.spOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(Y.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(Y.act(s, n, m, Date.now()));
const role = (s, r) => Object.keys(s.sp.roles).filter(n => s.sp.roles[n] === r && s.players.find(p => p.name === n && p.alive));
const seeAll = s => s.players.forEach(p => act(s, p.name, { type: 'seen' }));
const speakAll = s => { let g = 0; while (s.sp.stage === 'desc' && g++ < 20) act(s, Y.view(s, null).speaker, { type: 'done' }); };
function voteOut(s, target) { const al = s.players.filter(p => p.alive).map(p => p.name); al.forEach(n => act(s, n, { type: 'vote', target: n === target ? al.find(x => x !== target) : target })); }
const next = s => { if (s.sp.stage === 'out') Y.tick(s, s.sp.deadline); };

// the deal
{ const s = room(5); assert.strictEqual(role(s, 'spy').length, 1); assert.strictEqual(role(s, 'civ').length, 4); const sw = s.sp.words[role(s, 'spy')[0]]; assert.notStrictEqual(sw, s.sp.words[role(s, 'civ')[0]]); }
{ const s = room(8, { blank: 1 }); assert.strictEqual(role(s, 'spy').length, 2); assert.strictEqual(role(s, 'blank').length, 1); assert.strictEqual(s.sp.words[role(s, 'blank')[0]], null); }
{ const s = room(4, { blank: 1 }); assert.strictEqual(role(s, 'blank').length, 0); }
{ const s = E.newRoom(); s.gameId = 'spy'; ['A', 'B', 'C'].forEach((n, i) => E.claim(s, 'c' + i, n)); assert(Y.start(s)); }
{ const s = room(5); const v = Y.view(s, role(s, 'spy')[0]); assert.strictEqual(v.myRole, null); assert.strictEqual(v.myWord, null); assert.strictEqual(v.hint, s.sp.theme); assert.strictEqual(Y.view(s, role(s, 'civ')[0]).hint, null); assert.strictEqual(Y.view(s, null).hint, null); assert.strictEqual(v.players.every(p => p.role == null), true); }
ok('1 spy for 4–6, 2 for 7+; Mũ Trắng only at 6+ and gets no word; nobody is told their role');

{ const s = room(5), sp = role(s, 'spy')[0], cv = role(s, 'civ')[0]; assert.strictEqual(Y.view(s, sp).iAmSpy, true); assert.strictEqual(Y.view(s, cv).iAmSpy, false); assert.strictEqual(Y.view(s, null).iAmSpy, false); }
{ const s = room(5, { know: 0, clue: 'word' }), v = Y.view(s, role(s, 'spy')[0]); assert.strictEqual(v.iAmSpy, false); assert.strictEqual(v.know, false); }
ok('know on: only the spy is told; know off: nobody is, and the view says nothing');

{ const s = room(5); seeAll(s); speakAll(s); const c = role(s, 'civ')[0]; voteOut(s, c); assert.deepStrictEqual(Y.view(s, null).outs.map(o => o.name), [c]); }
ok('the list of who went out fills up');

// who has no word hears others first: the Mũ Trắng in the second half, a Gián điệp with only the topic never first; every round, everyone once
{ for (let g = 0; g < 400; g++) { const n = 4 + g % 9, s = room(n, { blank: 1, clue: g % 5 ? 'topic' : 'word' }); seeAll(s);
    for (let k = 0; k < 6 && s.phase === 'play'; k++) {
      const o = Y.view(s, null).order, al = s.players.filter(p => p.alive).map(p => p.name); assert.deepStrictEqual(o.slice().sort(), al.slice().sort());
      const b = o.findIndex(x => s.sp.roles[x] === 'blank'); if (b >= 0 && k === 0) assert(b >= Math.floor(o.length / 2), 'blank speaks ' + (b + 1) + ' of ' + o.length);
      if (g % 5 && k === 0) assert.notStrictEqual(s.sp.roles[o[0]], 'spy');
      if (g % 7 === 0 && k === 0 && al.length > 5) { act(s, o[0], { type: 'done' }); act(s, o[1], { type: 'done' }); const nx = o[2]; s.players.length > 5 && Y.kick(s, o[0]); if (s.phase !== 'play') break; assert.strictEqual(Y.view(s, null).speaker, nx); }
      speakAll(s); const al2 = s.players.filter(p => p.alive).map(p => p.name), civ = role(s, 'civ')[0]; voteOut(s, civ && al2.length > 3 ? civ : al2[0]);
      if (s.sp.stage === 'guess') act(s, s.sp.guess.who, { type: 'guess', text: 'zzz' }); next(s);
    } } }
{ let last = 0; for (let g = 0; g < 4000; g++) { const s = room(5); seeAll(s); const o = Y.view(s, null).order; if (s.sp.roles[o[4]] === 'spy') last++; } assert(last / 4000 < 0.29, 'last speaker is the spy ' + last / 4000); }
{ for (let g = 0; g < 300; g++) { const s = room(6); seeAll(s); const o = Y.view(s, null).order; speakAll(s); const c = role(s, 'civ')[0]; voteOut(s, c); next(s); assert.strictEqual(Y.view(s, null).order[0], o[1] === c ? o[2] : o[1]); } }
ok('round 1: Mũ Trắng in the second half, a topic-only Gián điệp not first, the last seat no giveaway; later rounds start at the next living seat');

// describing: one at a time in order; the clock skips a slow speaker; then the vote opens
{ const s = room(5); assert.strictEqual(s.sp.deadline, null); seeAll(s); assert.strictEqual(s.sp.deadline, null); speakAll(s); assert.strictEqual(s.sp.stage, 'vote'); assert.strictEqual(s.sp.deadline, null); assert.strictEqual(Y.tick(s, Date.now() + 1e9), false); }
ok('no clock by default: looking, describing and voting wait for the players');
{ const s = room(5, { descSec: 20, voteSec: 45 }); seeAll(s); assert.strictEqual(s.sp.stage, 'desc'); const sp = Y.view(s, null).speaker; const other = s.players.find(p => p.name !== sp).name;
  assert(Y.act(s, other, { type: 'done' })); act(s, sp, { type: 'done' }); assert.notStrictEqual(Y.view(s, null).speaker, sp);
  Y.tick(s, s.sp.deadline); assert.strictEqual(s.events.filter(e => e.type === 'spoke').pop().skipped, true);
  speakAll(s); assert.strictEqual(s.sp.stage, 'vote'); }
ok('describe in turn; not your turn is refused; the clock moves on; then the vote');

// voting: no self-vote; majority out; tie → revote among the tied; second tie → nobody
{ const s = room(5); seeAll(s); speakAll(s); assert(Y.act(s, 'A', { type: 'vote', target: 'A' })); const civ = role(s, 'civ')[0];
  voteOut(s, civ); assert.strictEqual(s.sp.stage, 'out'); assert.strictEqual(s.sp.out.name, civ); assert.strictEqual(s.sp.out.role, 'civ'); next(s); assert.strictEqual(s.sp.stage, 'desc'); assert.strictEqual(s.sp.round, 2); }
{ const s = room(4); seeAll(s); speakAll(s); act(s, 'A', { type: 'vote', target: 'B' }); act(s, 'B', { type: 'vote', target: 'A' }); act(s, 'C', { type: 'vote', target: 'A' }); act(s, 'D', { type: 'vote', target: 'B' });
  assert.strictEqual(s.sp.stage, 'vote'); assert.deepStrictEqual(s.sp.revote.sort(), ['A', 'B']); assert(Y.act(s, 'C', { type: 'vote', target: 'D' }));
  act(s, 'A', { type: 'vote', target: 'B' }); act(s, 'B', { type: 'vote', target: 'A' }); act(s, 'C', { type: 'vote', target: 'A' }); act(s, 'D', { type: 'vote', target: 'B' });
  assert.strictEqual(s.sp.stage, 'out'); assert.strictEqual(s.sp.out.name, null); assert.strictEqual(s.sp.out.why, 'tie'); assert(s.players.every(p => p.alive)); }
ok('no voting for yourself; majority out; tie → revote between the tied; second tie → nobody out');

// the spy caught → Dân thường win
{ const s = room(5, { spyGuess: 0 }); seeAll(s); speakAll(s); voteOut(s, role(s, 'spy')[0]); assert.strictEqual(s.sp.out.word, undefined); next(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'civ'); }
ok('the reveal shows the role, never the word');
// the caught spy gets a last guess at the Dân thường word (on by default): wrong → Dân thường win, right → spies win
{ const s = room(5); seeAll(s); speakAll(s); const sp = role(s, 'spy')[0]; voteOut(s, sp); assert.strictEqual(s.sp.stage, 'guess'); assert.strictEqual(Y.view(s, 'A').out.word, undefined);
  act(s, sp, { type: 'guess', text: 'nope' }); assert.strictEqual(s.sp.stage, 'out'); next(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'civ'); }
{ const s = room(5); seeAll(s); speakAll(s); const sp = role(s, 'spy')[0]; voteOut(s, sp); act(s, sp, { type: 'guess', text: s.sp.pair[0] }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'spy'); assert.strictEqual(s.sp.why, 'guess'); assert.deepStrictEqual(s.sp.winners, [sp]); }
ok('a caught spy guesses: right wins for the spies, wrong loses');
// word packs: only that pack's pairs; the topic is shown; mixed keeps it secret until the end
{ const W = require('../games/spy/words.js'); for (let g = 0; g < 30; g++) { const s = room(5, { pack: 'animal' }); assert(W.byId.animal.pairs.some(p => p.indexOf(s.sp.pair[0]) >= 0)); assert.strictEqual(Y.view(s, 'A').theme, 'Con vật'); }
  const s = room(5); assert.strictEqual(Y.view(s, 'A').theme, null); }
ok('a pack limits the words and everyone sees its name; Trộn tất cả hides it');
{ const s = room(5); seeAll(s); speakAll(s); const sp = role(s, 'spy')[0]; voteOut(s, sp); act(s, sp, { type: 'guess', text: 'nope' }); next(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'civ');
  const v = Y.view(s, 'A'); assert(v.pair); assert(v.players.every(p => p.role && (p.word || p.role !== 'civ'))); assert(s.players.filter(p => p.place === 1).every(p => s.sp.roles[p.name] === 'civ')); }
ok('the spy put out → Dân thường win; all roles and words shown at the end');

// spies win when they are as many as the Dân thường left
{ const s = room(4); seeAll(s); speakAll(s); voteOut(s, role(s, 'civ')[0]); next(s); assert.strictEqual(s.phase, 'play'); speakAll(s); voteOut(s, role(s, 'civ')[0]); next(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'spy'); }
ok('the spy survives to 1 vs 1 → Gián điệp win');

// the Mũ Trắng put out guesses: right → wins alone; wrong → game goes on
{ const s = room(6, { blank: 1 }); seeAll(s); speakAll(s); const b = role(s, 'blank')[0]; voteOut(s, b); assert.strictEqual(s.sp.stage, 'guess');
  assert(Y.act(s, 'X', { type: 'guess', text: 'x' })); act(s, b, { type: 'guess', text: ' ' + s.sp.pair[0].toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + ' ' });
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'blank'); assert.deepStrictEqual(s.sp.winners, [b]); }
{ const s = room(6, { blank: 1 }); seeAll(s); speakAll(s); const b = role(s, 'blank')[0]; voteOut(s, b); act(s, b, { type: 'guess', text: 'zzz' }); assert.strictEqual(s.sp.stage, 'out'); next(s); assert.strictEqual(s.phase, 'play'); }
{ const s = room(6, { blank: 1, descSec: 20 }); seeAll(s); speakAll(s); const b = role(s, 'blank')[0]; voteOut(s, b); Y.tick(s, s.sp.deadline); assert.strictEqual(s.sp.stage, 'out'); }
ok('Mũ Trắng guess: tone marks and case ignored; right wins alone, wrong or late goes on');

// the dead can't vote or speak; kick moves on
{ const s = room(5); seeAll(s); speakAll(s); const c = role(s, 'civ')[0]; voteOut(s, c); next(s); assert(Y.act(s, c, { type: 'vote', target: 'A' })); assert(Y.view(s, null).order.indexOf(c) < 0);
  const sp = Y.view(s, null).speaker; assert.ifError(Y.kick(s, sp)); assert.notStrictEqual(Y.view(s, null).speaker, sp); }
ok('the voted-out are skipped; a kicked speaker hands the turn on');

// bots play whole games to the end, many times; pairs don't repeat in a session
{ let wins = { civ: 0, spy: 0, blank: 0 };
  const s = E.newRoom(); s.gameId = 'spy'; NAMES.slice(0, 8).forEach((nm, i) => E.claim(s, 'c' + i, nm)); s.spOpts = { blank: 1 };
  const seenPairs = new Set();
  for (let g = 0; g < 40; g++) {
    assert.ifError(Y.start(s)); const key = s.sp.pair.slice().sort().join('|'); assert(!seenPairs.has(key)); seenPairs.add(key);
    let now = Date.now(), steps = 0;
    while (s.phase === 'play' && steps++ < 3000) {
      let moved = false;
      for (const n of Y.needed(s)) { const m = Y.botMove(s, n); if (m) { assert.ifError(Y.act(s, n, m, now)); moved = true; break; } }
      if (!moved) { now = Math.max(now, Y.due(s)[0]); Y.tick(s, now); }
    }
    assert.strictEqual(s.phase, 'over'); wins[s.winner]++; assert.ifError(Y.again(s));
  }
  console.log('   bot games won by', JSON.stringify(wins)); }
ok('40 bot games finish; no word pair twice in a session');
console.log('all Gián Điệp checks passed');

// Vòng sau: everyone ready → the next round after the card has turned (2.5 s), dead players too
{ const s = room(5); seeAll(s); speakAll(s); voteOut(s, role(s, 'civ')[0]); const t0 = s.sp.outAt, r = s.sp.round;
  s.players.forEach(p => act(s, p.name, { type: 'next' })); assert(s.sp.deadline <= t0 + 2500 || s.sp.deadline <= Date.now() + 5);
  Y.tick(s, Math.max(t0 + 2500, Date.now())); assert.strictEqual(s.sp.round, r + 1); assert.strictEqual(s.sp.stage, 'desc'); }
ok('Vòng sau: all ready (the voted-out too) → next round early');
