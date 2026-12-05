// node test/nhanhmat-sim.js — Nhanh Mắt engine: the deck property (every pair of cards shares exactly one symbol), the
// deal in both modes, the race (first right tap wins, late / stale / frozen taps dropped), the freeze, the beat, both
// endings, ties, leaving, bot reaction times, and hundreds of bot games that all end with cards conserved
const E = require('../games/phao/engine.js');
const G = require('../games/nhanhmat/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K'];
function room(n, o, claims) {
  const s = E.newRoom(); s.gameId = 'nhanhmat'; s.nmOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, (claims && claims[i]) || 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const T0 = Date.now();
const go = s => { assert.strictEqual(s.nm.stage, 'count'); assert(G.tick(s, s.nm.deadline)); assert.strictEqual(s.nm.stage, 'race'); return s.nm.flipAt; };
const topOf = (s, n) => { const p = s.nm.piles[n]; return p[p.length - 1]; };
const match = (s, n) => G.shared(topOf(s, n), s.nm.centre)[0];
const wrong = (s, n) => G.DECK[topOf(s, n)].find(k => k !== match(s, n));
const tap = (s, n, sym, now) => assert.ifError(G.act(s, n, { type: 'tap', sym, c: s.nm.centre, t: topOf(s, n) }, now));

// ---- the deck: a projective plane of order 5 ----
{
  const D = G.DECK;
  assert.strictEqual(G.SYMS.length, 31); assert.strictEqual(new Set(G.SYMS).size, 31); assert.strictEqual(D.length, 31);
  D.forEach(c => { assert.strictEqual(c.length, 6); assert.strictEqual(new Set(c).size, 6); });
  let pairs = 0;
  for (let a = 0; a < D.length; a++) for (let b = a + 1; b < D.length; b++) { assert.strictEqual(G.shared(a, b).length, 1, 'cards ' + a + ' and ' + b); pairs++; }
  const uses = {}; D.forEach(c => c.forEach(k => { uses[k] = (uses[k] || 0) + 1; }));
  G.SYMS.forEach(k => assert.strictEqual(uses[k], 6, k + ' appears on 6 cards'));
  G.SYMS.forEach(k => assert(G.NAMES[k], 'name for ' + k));
  ok('deck: 31 cards × 6 distinct symbols; all ' + pairs + ' pairs share exactly one symbol; every symbol on exactly 6 cards');
}

// ---- seats ----
{ const s = E.newRoom(); s.gameId = 'nhanhmat'; E.claim(s, 'c0', 'A'); assert(G.start(s)); }
{ const s = room(8); assert.strictEqual(s.players.length, 8); }
ok('2–8 players (1 refused)');

// ---- the deal ----
{ for (let n = 2; n <= 8; n++) { const s = room(n);
    assert.strictEqual(s.nm.deck.length, 31 - n - 1); s.players.forEach(p => assert.strictEqual(s.nm.piles[p.name].length, 1));
    const all = [s.nm.centre].concat(s.nm.deck, ...Object.values(s.nm.piles)); assert.strictEqual(new Set(all).size, 31); } }
ok('Gom bài: one card each, the rest face up in the centre, all 31 distinct');
{ for (let n = 2; n <= 8; n++) { const s = room(n, { mode: 'xa' }), each = Math.floor(30 / n);
    s.players.forEach(p => assert.strictEqual(s.nm.piles[p.name].length, each));
    const all = [s.nm.centre].concat(...Object.values(s.nm.piles)); assert.strictEqual(new Set(all).size, all.length); } }
ok('Xả bài: everyone gets floor(30/n), the same count; no card twice');

// ---- the count: nothing before the first flip ----
{ const s = room(3); assert.deepStrictEqual(G.needed(s), []); assert.strictEqual(G.botMove(s, 'A'), null);
  assert.strictEqual(G.act(s, 'A', { type: 'tap', sym: G.DECK[topOf(s, 'A')][0] }), null); assert.strictEqual(s.nm.stage, 'count');
  assert.deepStrictEqual(G.due(s), [s.nm.deadline]); go(s); assert.strictEqual(s.nm.round, 1); assert.deepStrictEqual(G.needed(s), ['A', 'B', 'C']); }
ok('3·2·1: taps dropped, nobody needed, then the first card flips and everyone races');

// ---- the race: the first right tap wins, the card moves, the beat refuses taps ----
{ const s = room(3); const t0 = go(s);
  const c = s.nm.centre, mb = match(s, 'B'), mc = match(s, 'C');
  tap(s, 'B', mb, t0 + 1800);
  assert.strictEqual(s.nm.stage, 'won'); assert.strictEqual(s.nm.piles.B.length, 2); assert.strictEqual(topOf(s, 'B'), c); assert.strictEqual(s.nm.last.ms, 1800);
  // C's tap arrives a moment later (same centre card): dropped, no freeze
  assert.strictEqual(G.act(s, 'C', { type: 'tap', sym: mc, c, t: topOf(s, 'C') }, t0 + 1810), null); assert.strictEqual(s.nm.piles.C.length, 1); assert(!s.nm.frozen.C);
  assert.deepStrictEqual(G.needed(s), []); assert.deepStrictEqual(G.due(s), [s.nm.deadline]);
  const nx = G.view(s, 'A', t0 + 1900).next; assert.strictEqual(nx, s.nm.deck[s.nm.deck.length - 1]); // the view shows the next card during the beat
  assert(G.tick(s, s.nm.deadline)); assert.strictEqual(s.nm.centre, nx); assert.strictEqual(s.nm.stage, 'race'); assert.strictEqual(s.nm.round, 2); assert.notStrictEqual(s.nm.centre, c);
  // a tap aimed at the old centre card (stale) is dropped
  assert.strictEqual(G.act(s, 'A', { type: 'tap', sym: G.shared(topOf(s, 'A'), c)[0], c, t: topOf(s, 'A') }), null); assert.strictEqual(s.nm.stage, 'race'); assert(!s.nm.frozen.A); }
ok('first right tap wins the centre card (it becomes their card); a later or stale tap is dropped quietly; the beat holds, then the next card flips');

// ---- tapping the match on either card works ----
{ const s = room(2); const t0 = go(s); const m = match(s, 'A'); assert(G.DECK[s.nm.centre].indexOf(m) >= 0 && G.DECK[topOf(s, 'A')].indexOf(m) >= 0);
  assert.ifError(G.act(s, 'A', { type: 'tap', sym: m }, t0 + 500)); assert.strictEqual(s.nm.last.who, 'A');
  assert(G.act(s, 'B', { type: 'tap', sym: 'nope' }) === null); } // during the beat: dropped
{ const s = room(2); go(s); const off = G.SYMS.find(k => G.DECK[s.nm.centre].indexOf(k) < 0 && G.DECK[topOf(s, 'A')].indexOf(k) < 0);
  assert(G.act(s, 'A', { type: 'tap', sym: off })); }
ok('the shared symbol counts wherever you tap it; a symbol on neither card is refused');

// ---- a wrong tap freezes for 1 s ----
{ const s = room(2); const t0 = go(s);
  tap(s, 'A', wrong(s, 'A'), t0 + 900); assert.strictEqual(s.nm.frozen.A, t0 + 900 + G.FREEZE_MS); assert.strictEqual(s.nm.misses.A, 1);
  assert.strictEqual(s.events[s.events.length - 1].type, 'miss');
  assert.strictEqual(G.act(s, 'A', { type: 'tap', sym: match(s, 'A') }, t0 + 1500), null); assert.strictEqual(s.nm.stage, 'race', 'frozen: the right tap does nothing');
  assert.strictEqual(G.botMove(s, 'A', t0 + 1500), null);
  assert.strictEqual(G.view(s, 'A', t0 + 1400).myFrozen, 500);
  tap(s, 'A', match(s, 'A'), t0 + 1901); assert.strictEqual(s.nm.last.who, 'A'); }
ok('wrong tap: 1 s freeze (taps and bot moves dropped), counted, then you can win again');

// ---- Gom bài ends when the pile is empty: most cards wins, ties share ----
{ const s = room(2); let t = go(s), k = 0;
  while (s.phase === 'play') { const w = k++ % 2 ? 'B' : 'A'; if (s.nm.stage === 'race') tap(s, w, match(s, w), t += 1000); else { k--; G.tick(s, t = s.nm.deadline); } }
  assert.strictEqual(k, 29); assert.strictEqual(s.nm.why, 'pile');
  const a = s.nm.piles.A.length - 1, b = s.nm.piles.B.length - 1; assert.strictEqual(a + b, 29); assert.strictEqual(s.winner, a > b ? 'A' : 'B');
  assert.strictEqual(G.view(s, 'A').players.find(p => p.name === 'A').score, a); }
{ const s = room(3); let t = go(s), k = 0; const order = ['A', 'B', 'C'];
  s.nm.deck = s.nm.deck.slice(0, 5); // 6 cards to race for: A 2, B 2, C 2
  while (s.phase === 'play') { if (s.nm.stage === 'race') { const w = order[k++ % 3]; tap(s, w, match(s, w), t += 1000); } else G.tick(s, t = s.nm.deadline); }
  assert.deepStrictEqual(s.nm.winners, ['A', 'B', 'C']); assert(s.players.every(p => p.place === 1)); }
ok('Gom bài: 31 − n cards to win, ends on the last one (after its beat), most cards wins; ties share first place');

// ---- the last card lands before the end ----
{ const s = room(2); let t = go(s); s.nm.deck = [];
  tap(s, 'A', match(s, 'A'), t + 700); assert.strictEqual(s.phase, 'play'); assert.strictEqual(s.nm.stage, 'won'); assert(s.nm.final);
  assert.strictEqual(s.nm.deadline - (t + 700), G.LAST_MS); assert(G.tick(s, s.nm.deadline)); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'A'); }
ok('the winning card plays out (a longer beat) before the end screen');

// ---- Xả bài: your card goes onto the centre; first to empty wins; the rest by fewest left ----
{ const s = room(3, { mode: 'xa' }); let t = go(s);
  const a0 = topOf(s, 'A'); tap(s, 'A', match(s, 'A'), t + 1200);
  assert.strictEqual(s.nm.centre, a0); assert.strictEqual(s.nm.piles.A.length, 9); G.tick(s, s.nm.deadline);
  s.nm.piles.B = s.nm.piles.B.slice(-1); s.nm.piles.C = s.nm.piles.C.slice(-4);
  tap(s, 'B', match(s, 'B'), (t = s.nm.flipAt) + 900); assert.strictEqual(s.nm.piles.B.length, 0); assert(s.nm.final);
  G.tick(s, s.nm.deadline); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'B'); assert.strictEqual(s.nm.why, 'empty');
  assert.strictEqual(s.players.find(p => p.name === 'C').place, 2); assert.strictEqual(s.players.find(p => p.name === 'A').place, 3); }
ok('Xả bài: the winner\'s card becomes the centre card; empty first wins; the others by fewest cards left');

// ---- host ends early; kick ----
{ const s = room(3); go(s); assert(G.act(s, 'B', { type: 'endgame' })); assert.ifError(G.act(s, 'A', { type: 'endgame' })); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.nm.why, 'host'); }
{ const s = room(3); go(s); assert.ifError(G.kick(s, 'C')); assert.strictEqual(s.players.length, 2); assert.deepStrictEqual(G.needed(s), ['A', 'B']); assert.strictEqual(s.phase, 'play');
  assert.ifError(G.kick(s, 'B')); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'A'); }
ok('host can end it; a player who leaves takes their cards; one left → the game ends');

// ---- reserved message types are not moves ----
{ const s = room(2); go(s); ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping'].forEach(t => assert(G.act(s, 'A', { type: t }), t)); }
ok('reserved message types are refused');

// ---- bots: human reaction times, sometimes wrong ----
{ const rts = [], firsts = []; let misses = 0, taps = 0;
  for (let g = 0; g < 300; g++) { const s = room(4); const t0 = go(s);
    s.players.forEach(p => { const pl = s.nm.plan[p.name]; firsts.push(pl.at - t0); });
    let t = t0; while (s.nm.stage === 'race' && t < t0 + 20000) { t += 50; for (const n of G.needed(s)) { const m = G.botMove(s, n, t); if (m) { taps++; if (m.sym !== match(s, n)) misses++; assert.ifError(G.act(s, n, m, t)); } } }
    assert.strictEqual(s.nm.stage, 'won'); rts.push(s.nm.last.ms); }
  const mn = Math.min(...firsts), mx = Math.max(...firsts), avg = rts.reduce((a, b) => a + b, 0) / rts.length;
  assert(mn >= 1500 && mx <= 4000, 'first plans in 1.5–4 s: ' + mn + '–' + mx); assert(misses > 0 && misses / taps < 0.25, 'some misses: ' + misses + '/' + taps);
  ok('bots: first reaction ' + (mn / 1000).toFixed(2) + '–' + (mx / 1000).toFixed(2) + ' s, winning tap avg ' + (avg / 1000).toFixed(2) + ' s at 4 players, wrong taps ' + misses + '/' + taps); }

// ---- bot seats are played by tick() at the planned moment (due() reports it) ----
{ const s = room(3, {}, ['c0', 'bot:1', 'bot:2']); const t0 = go(s);
  const d = G.due(s); assert.strictEqual(d.length, 2, 'only the bot seats are on the alarm');
  const first = Math.min(...d); assert(!G.tick(s, first - 1)); assert(G.tick(s, first));
  assert(s.nm.stage === 'won' || s.events[s.events.length - 1].type === 'miss'); }
ok('bot seats tap from tick() at exactly their planned time; humans are never on the alarm');

// ---- hundreds of bot games, both modes, all sizes: they end, cards are conserved, seats are fair ----
for (const mode of ['gom', 'xa']) {
  const winsBySeat = {}, games = 1400; let rounds = 0, longest = 0, simMs = 0;
  for (let gi = 0; gi < games; gi++) {
    const n = 2 + (gi % 7), s = room(n, { mode }); let t = go(s), steps = 0;
    while (s.phase === 'play' && steps++ < 20000) {
      if (s.nm.stage !== 'race') { t = Math.max(t, s.nm.deadline); G.tick(s, t); continue; }
      t += 50; let moved = false;
      const at = n => (s.nm.plan[n] || { at: 9e15 }).at; // arrival order: whoever planned to tap first
      for (const nm of G.needed(s).slice().sort((a, b) => at(a) - at(b))) { const m = G.botMove(s, nm, t); if (m) { assert.ifError(G.act(s, nm, m, t)); moved = true; if (s.nm.stage !== 'race') break; } }
      // invariants every step: 31 cards in all, each once
      const all = (s.nm.centre == null ? [] : [s.nm.centre]).concat(s.nm.deck, ...Object.values(s.nm.piles));
      if (mode === 'gom') assert.strictEqual(all.length, 31); assert.strictEqual(new Set(all).size, all.length);
      if (!moved && steps > 15000) throw new Error('stuck');
    }
    assert.strictEqual(s.phase, 'over', mode + ' game ' + gi + ' ended');
    rounds += s.nm.round; longest = Math.max(longest, s.nm.round); simMs += t - T0;
    if (mode === 'gom') assert.strictEqual(s.players.reduce((a, p) => a + s.nm.piles[p.name].length - 1, 0), 31 - n);
    else assert(s.players.some(p => s.nm.piles[p.name].length === 0));
    s.nm.winners.forEach(w => { const i = s.players.findIndex(p => p.name === w); const k = n + ':' + i; winsBySeat[k] = (winsBySeat[k] || 0) + 1 / s.nm.winners.length; });
  }
  ok(mode + ': ' + games + ' bot games (2–8 players) all ended; cards conserved; avg ' + (rounds / games).toFixed(1) + ' cards a game (max ' + longest + ')');
  const line = []; for (let n = 2; n <= 8; n++) { const row = []; for (let i = 0; i < n; i++) row.push(Math.round(winsBySeat[n + ':' + i] || 0)); line.push(n + 'p [' + row.join(' ') + ']'); }
  console.log('   seat fairness (' + mode + ', wins by seat): ' + line.join('  '));
}

// ---- the view ----
{ const s = room(4); go(s); const v = G.view(s, 'A');
  assert.strictEqual(v.myTop, topOf(s, 'A')); assert.strictEqual(v.centre, s.nm.centre); assert.strictEqual(v.players.length, 4); assert.strictEqual(v.deckLeft, 26);
  assert.strictEqual(v.stage, 'race'); assert.strictEqual(v.mode, 'gom'); }
ok('view: my card, the centre, the pile left, every player\'s top card and score');
console.log('all Nhanh Mắt checks passed');
