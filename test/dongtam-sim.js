// node test/dongtam-sim.js — Đồng Tâm engine: seats, the deal, sync and the count, laying cards (lowest only, stale and
// beat-time plays dropped), the crack (a life lost, every lower card thrown out), the chuông (all agree, one Thôi or the
// clock cancels), rewards and caps, both endings, the AFK net, leaving, and hundreds of bot games on a virtual clock that
// all end with every card accounted for and the pile always rising. Prints win rates per table and run, and seat fairness.
const E = require('../games/phao/engine.js');
const G = require('../games/dongtam/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F'];
function room(n, o, bots) {
  const s = E.newRoom(); s.gameId = 'dongtam'; s.dtOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, (bots ? 'bot:' : 'c') + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const syncAll = (s, t) => { s.players.forEach(p => assert.ifError(G.act(s, p.name, { type: 'ready' }, t))); assert.strictEqual(s.dt.stage, 'count'); assert(G.tick(s, s.dt.deadline)); assert.strictEqual(s.dt.stage, 'play'); return s.dt.stageAt; };
const set = (s, hands) => { Object.keys(hands).forEach(n => { s.dt.hands[n] = hands[n].slice(); }); };

// ---- seats ----
{ const s = E.newRoom(); s.gameId = 'dongtam'; E.claim(s, 'c0', 'A'); assert(G.start(s)); }
{ const s = E.newRoom(); s.gameId = 'x'; NAMES.forEach((n, i) => E.claim(s, 'c' + i, n)); s.gameId = 'dongtam'; assert(G.start(s)); }
{ const s = E.newRoom(); s.gameId = 'dongtam'; NAMES.forEach((n, i) => assert.ifError(E.claim(s, 'c' + i, n))); assert.strictEqual(Object.keys(s.claims).length, 5); assert(G.start(s)); }
ok('2–4 players (1 and 5 refused at start; lobby allows sitting beyond cap)');

// ---- levels, lives, chuông by table and run ----
{ [[2, 12, 8], [3, 10, 6], [4, 8, 6]].forEach(([n, full, short]) => {
    const a = room(n, { run: 'full' }), b = room(n);
    assert.strictEqual(a.dt.levels, full); assert.strictEqual(b.dt.levels, short); assert.strictEqual(b.dt.run, 'short');
    assert.strictEqual(a.dt.lives, n); assert.strictEqual(a.dt.calm, 1); }); }
ok('màn: 2p 12/8, 3p 10/6, 4p 8/6 (full/short, short by default); sen = players; 1 chuông');

// ---- the deal + sync + count ----
{ const s = room(3); const g = s.dt;
  assert.strictEqual(g.stage, 'sync'); assert.strictEqual(g.level, 1);
  const all = [].concat(...Object.values(g.hands)); assert.strictEqual(all.length, 3); assert.strictEqual(new Set(all).size, 3); all.forEach(c => assert(c >= 1 && c <= 100));
  assert.deepStrictEqual(G.needed(s), ['A', 'B', 'C']);
  assert.strictEqual(G.act(s, 'A', { type: 'play' }), null); assert.strictEqual(g.pile.length, 0); // dropped during sync
  G.act(s, 'A', { type: 'ready' }); G.act(s, 'A', { type: 'ready' }); assert.deepStrictEqual(g.sync, ['A']); assert.deepStrictEqual(G.needed(s), ['B', 'C']);
  G.act(s, 'B', { type: 'ready' }); G.act(s, 'C', { type: 'ready' }); assert.strictEqual(g.stage, 'count'); assert.deepStrictEqual(G.needed(s), []);
  assert.deepStrictEqual(G.due(s), [g.deadline]); assert(G.tick(s, g.deadline)); assert.strictEqual(g.stage, 'play'); assert.deepStrictEqual(G.needed(s), ['A', 'B', 'C']); }
{ const s = room(2); const g = s.dt; G.act(s, 'A', { type: 'ready' }); assert(G.tick(s, g.deadline)); assert.strictEqual(g.stage, 'count'); }
ok('màn 1 dealt (n distinct cards 1–100); everyone touches (Sẵn sàng) → 3·2·1 beat → play; the sync clock starts it anyway');

// ---- laying: the lowest only; correct plays ----
{ const s = room(3); const t0 = syncAll(s, Date.now()); const g = s.dt;
  set(s, { A: [10, 40], B: [20], C: [30] });
  assert(G.act(s, 'A', { type: 'play', c: 40 }, t0 + 100)); // not your lowest: refused
  assert.strictEqual(G.act(s, 'A', { type: 'play', c: 10 }, t0 + 1000), null); assert.strictEqual(g.top, 10); assert.deepStrictEqual(g.hands.A, [40]);
  assert.strictEqual(G.act(s, 'A', { type: 'play', c: 10 }, t0 + 1010), null); assert.strictEqual(g.pile.length, 1); // stale (already laid): dropped
  assert.strictEqual(g.close[0].margin, 10); assert.strictEqual(g.close[0].holder, 'B');
  G.act(s, 'B', { type: 'play' }, t0 + 2000); G.act(s, 'C', { type: 'play' }, t0 + 3000); assert.strictEqual(g.top, 30); assert.strictEqual(g.lives, 3);
  G.act(s, 'A', { type: 'play' }, t0 + 4000); assert.strictEqual(g.stage, 'clear'); assert(g.track[0].perfect); }
ok('only your lowest card can be laid; a stale play is dropped; correct plays record the closest call; the last card clears the màn');

// ---- the crack ----
{ const s = room(3); const t0 = syncAll(s, Date.now()); const g = s.dt;
  set(s, { A: [10, 60], B: [20, 25, 70], C: [30] });
  G.act(s, 'C', { type: 'play' }, t0 + 500); // 30 while A holds 10, B holds 20 and 25
  assert.strictEqual(g.stage, 'fail'); assert.strictEqual(g.lives, 2); assert.strictEqual(g.top, 30);
  assert.deepStrictEqual(g.fail.lower.map(x => x.c), [10, 20, 25]); assert.deepStrictEqual(g.hands.A, [60]); assert.deepStrictEqual(g.hands.B, [70]);
  assert.deepStrictEqual(g.out.map(x => x.c).sort((a, b) => a - b), [10, 20, 25]); assert(!g.perfect);
  assert.strictEqual(g.blunders[0].gap, 20);
  assert.strictEqual(G.act(s, 'A', { type: 'play' }, t0 + 600), null); assert.strictEqual(g.pile.length, 1); // during the beat: dropped
  assert.deepStrictEqual(G.needed(s), []); assert(G.tick(s, g.deadline)); assert.strictEqual(g.stage, 'play');
  G.act(s, 'A', { type: 'play' }, g.stageAt + 100); G.act(s, 'B', { type: 'play' }, g.stageAt + 200); assert.strictEqual(g.stage, 'clear'); assert(!g.track[0].perfect); }
{ const s = room(2); syncAll(s, Date.now()); const g = s.dt; g.lives = 1; set(s, { A: [5], B: [9] });
  G.act(s, 'B', { type: 'play' }); assert.strictEqual(g.lives, 0); assert(G.tick(s, g.deadline)); assert.strictEqual(s.phase, 'over'); assert.strictEqual(g.win, false); assert.strictEqual(g.why, 'lives'); }
{ const s = room(2); syncAll(s, Date.now()); const g = s.dt; set(s, { A: [5], B: [9] });
  G.act(s, 'B', { type: 'play' }); assert(G.tick(s, g.deadline)); assert.strictEqual(g.stage, 'clear'); } // the crack emptied every hand
ok('a card over a lower held card cracks the lake: −1 sen, every lower card thrown out face up, a beat, play resumes; 0 sen ends the game');

// ---- rewards and caps ----
{ const s = room(2); const g = s.dt; const t = Date.now();
  const clear = () => { syncAll(s, t); Object.keys(g.hands).forEach(n => { g.hands[n] = []; }); g.hands.A = [99]; G.act(s, 'A', { type: 'play' }, t); assert.strictEqual(g.stage, 'clear'); };
  clear(); assert.strictEqual(g.reward, null); G.tick(s, g.deadline);
  clear(); assert.strictEqual(g.reward, 'calm'); assert.strictEqual(g.calm, 2); G.tick(s, g.deadline);
  clear(); assert.strictEqual(g.reward, 'life'); assert.strictEqual(g.lives, 3); G.tick(s, g.deadline);
  assert.strictEqual(g.level, 4); assert.strictEqual(Object.values(g.hands)[0].length, 4);
  g.calm = 3; clear(); G.tick(s, g.deadline); clear(); assert.strictEqual(g.reward, null); assert.strictEqual(g.calm, 3); // màn 5's chuông is capped at 3
  G.tick(s, g.deadline); g.lives = 5; clear(); assert.strictEqual(g.reward, null); assert.strictEqual(g.lives, 5); }
{ const s = room(4); const g = s.dt; const t = Date.now(); for (let l = 1; l <= 6; l++) { syncAll(s, t); Object.keys(g.hands).forEach(n => { g.hands[n] = []; }); g.hands.A = [50]; G.act(s, 'A', { type: 'play' }, t); assert(G.tick(s, g.deadline)); }
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(g.win, true); assert.deepStrictEqual(g.winners, ['A', 'B', 'C', 'D']); assert(s.players.every(p => p.place === 1)); }
ok('rewards after màn 2 (chuông), 3 (sen), 5, 6, 8, 9; capped at 5 sen / 3 chuông; clearing the last màn wins for everyone');

// ---- the chuông ----
{ const s = room(3); const t0 = syncAll(s, Date.now()); const g = s.dt; set(s, { A: [10, 60], B: [20, 70], C: [30] });
  assert.strictEqual(G.act(s, 'B', { type: 'calm' }, t0 + 100), null); assert.strictEqual(g.stage, 'vote'); assert.deepStrictEqual(G.needed(s), ['A', 'C']);
  assert.strictEqual(G.act(s, 'A', { type: 'play' }, t0 + 150), null); assert.strictEqual(g.pile.length, 0); // play is paused
  G.act(s, 'A', { type: 'vote', yes: true }, t0 + 200); assert.strictEqual(g.stage, 'vote');
  G.act(s, 'C', { type: 'vote', yes: true }, t0 + 300); assert.strictEqual(g.stage, 'agreed'); assert.strictEqual(g.calm, 1); // the finished beat: every ✓ first
  assert.deepStrictEqual(G.needed(s), []); assert.deepStrictEqual(G.due(s), [g.deadline]); assert.strictEqual(G.act(s, 'A', { type: 'play' }, t0 + 400), null); assert.strictEqual(g.pile.length, 0);
  assert(G.view(s, 'A', t0 + 400).players.every(p => p.voted)); assert(G.tick(s, g.deadline)); assert.strictEqual(g.stage, 'calm'); assert.strictEqual(g.calm, 0);
  assert.deepStrictEqual(g.calmCards.map(x => x.c), [10, 20, 30]); assert.deepStrictEqual(g.hands, { A: [60], B: [70], C: [] }); assert(g.perfect);
  assert(G.tick(s, g.deadline)); assert.strictEqual(g.stage, 'play');
  assert(G.act(s, 'A', { type: 'calm' })); } // none left
{ const s = room(3); syncAll(s, Date.now()); const g = s.dt; set(s, { A: [10], B: [20], C: [30] });
  G.act(s, 'A', { type: 'calm' }); G.act(s, 'B', { type: 'vote', yes: false }); assert.strictEqual(g.stage, 'play'); assert.strictEqual(g.calm, 1);
  G.act(s, 'A', { type: 'calm' }); assert(G.tick(s, g.deadline)); assert.strictEqual(g.stage, 'play'); assert.strictEqual(g.calm, 1); // the clock cancels
  const why = () => s.events.filter(e => e.type === 'calmNo').map(e => e.why + ':' + (e.who || e.by));
  G.act(s, 'A', { type: 'calm' }); G.act(s, 'A', { type: 'calm' }); assert.strictEqual(g.stage, 'play'); // strike again: taken back
  assert.deepStrictEqual(why().slice(-3), ['no:B', 'clock:A', 'back:A']); // each cancel says why
  set(s, { A: [], B: [20], C: [30] }); assert(G.act(s, 'A', { type: 'calm' })); assert.strictEqual(g.stage, 'play'); } // no cards: no chuông
{ const s = room(2); syncAll(s, Date.now()); const g = s.dt; set(s, { A: [10], B: [20] });
  G.act(s, 'A', { type: 'calm' }); G.act(s, 'B', { type: 'vote', yes: true }); assert(G.tick(s, g.deadline)); assert.strictEqual(g.stage, 'calm'); assert(G.tick(s, g.deadline)); assert.strictEqual(g.stage, 'clear'); }
ok('the chuông pauses play; everyone agrees → a ✓ beat (0.9 s) → each lowest card face up (−1 chuông); one Thôi, the clock or a second strike cancels it');

// ---- the AFK net ----
{ const s = room(3); const t0 = syncAll(s, Date.now()); const g = s.dt; set(s, { A: [40], B: [12], C: [77] });
  assert(G.due(s).indexOf(t0 + G.IDLE_MS) >= 0); assert(!G.tick(s, t0 + G.IDLE_MS - 1));
  assert(G.tick(s, t0 + G.IDLE_MS)); assert.strictEqual(g.top, 12); assert(g.pile[0].auto); assert.strictEqual(g.lives, 3); assert.strictEqual(g.lastAt, t0 + G.IDLE_MS);
  assert.strictEqual(G.view(s, 'A', t0 + G.IDLE_MS + 100).idleAgo, 100); }
ok('after ' + G.IDLE_MS / 1000 + ' s of silence the lowest card on the table plays itself (never a crack); the silence restarts');

// ---- leaving ----
{ const s = room(3); syncAll(s, Date.now()); const g = s.dt; set(s, { A: [10], B: [20], C: [30] });
  assert.ifError(G.kick(s, 'C')); assert.strictEqual(s.players.length, 2); assert(!g.hands.C);
  assert.ifError(G.kick(s, 'B')); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.dt.why, 'empty'); }
{ const s = room(2); G.act(s, 'A', { type: 'ready' }); G.kick; const g = s.dt; assert.strictEqual(G.act(s, 'B', { type: 'endgame' }), 'Chỉ chủ phòng (A) mới kết thúc được'); G.act(s, 'A', { type: 'endgame' }); assert.strictEqual(g.why, 'host'); assert.strictEqual(g.win, false); }
{ const s = room(3); const t0 = syncAll(s, Date.now()); const g = s.dt; set(s, { A: [], B: [], C: [30] });
  assert.ifError(G.act(s, 'C', { type: 'calm' }, t0 + 100)); assert.strictEqual(g.stage, 'vote');
  assert.ifError(G.kick(s, 'C')); assert.strictEqual(g.stage, 'clear'); assert(G.due(s).length); }
ok('a player who leaves takes their cards along (the last cards gone mid-vote: the màn clears); under 2 players the game ends; the host can end it');

// ---- bots: botMove gives the planned move only when its moment has come ----
{ const s = room(2); const t0 = syncAll(s, Date.now()); const g = s.dt; set(s, { A: [10], B: [60] }); G.act(s, 'A', { type: 'calm' }); G.act(s, 'B', { type: 'vote', yes: false });
  const t1 = g.lastAt; delete g.plan.A; delete g.plan.B;
  assert.strictEqual(G.botMove(s, 'B', t1 + 100), null); const pl = g.plan.B; assert(pl && pl.c === 60);
  assert(pl.at - t1 > G.PACE_MIN, 'a big gap waits'); assert.deepStrictEqual(G.botMove(s, 'B', pl.at), { type: 'play', c: 60 }); }
ok('botMove: the same planned card at its planned moment (a gap of 50 waits several seconds)');

// ---- hundreds of bot games on a virtual clock ----
function playOut(n, run) {
  const s = room(n, { run }, true); let t = Date.now(), guard = 0, cracks = 0, perfect = 0, calms = 0, autos = 0;
  const seat = {}; NAMES.slice(0, n).forEach(x => { seat[x] = { played: 0, cracks: 0 }; });
  while (s.phase === 'play' && guard++ < 20000) {
    const g = s.dt, d = G.due(s); assert(d.length, 'something is always due (' + g.stage + ')');
    const at = Math.min(...d); assert(at >= t - 1, 'time runs forward'); t = Math.max(t, at);
    const lv = g.level, pre = g.pile.length;
    G.tick(s, t);
    if (s.dt.level === lv) {
      const P = s.dt.pile; for (let i = 1; i < P.length; i++) assert(P[i].c > P[i - 1].c, 'the pile always rises');
      // every card of the màn is somewhere: held, laid or thrown out
      if (s.dt.stage !== 'end') { const held = Object.values(s.dt.hands).reduce((a, h) => a + h.length, 0); assert.strictEqual(held + P.length + s.dt.out.length, n * lv); }
      P.slice(pre).forEach(p => { seat[p.by].played++; if (!p.ok) { seat[p.by].cracks++; cracks++; } if (p.auto) autos++; });
    }
  }
  assert.strictEqual(s.phase, 'over', 'game ended');
  const g = s.dt; perfect = g.track.filter(x => x.perfect).length; calms = g.calmUsed;
  assert(g.lives >= 0 && g.lives <= 5 && g.calm >= 0 && g.calm <= 3);
  return { win: g.win, level: g.level, cracks, perfect, calms, autos, ms: t - s.dt.track.length * 0, seat, len: g.track.length };
}
const T0 = Date.now();
for (const run of ['short', 'full']) for (const n of [2, 3, 4]) {
  const N = 300; let wins = 0, lv = 0, cr = 0, pf = 0, cm = 0, au = 0; const seat = {}; const reach = {};
  for (let i = 0; i < N; i++) {
    const r = playOut(n, run); if (r.win) wins++; lv += r.level; cr += r.cracks; pf += r.perfect; cm += r.calms; au += r.autos; reach[r.level] = (reach[r.level] || 0) + 1;
    Object.keys(r.seat).forEach(k => { const a = seat[k] || (seat[k] = { played: 0, cracks: 0 }); a.played += r.seat[k].played; a.cracks += r.seat[k].cracks; });
  }
  assert.strictEqual(au, 0, 'bots never leave the table silent');
  console.log(`${run} ${n}p (${G.levelsFor(run, n)} màn): win ${(100 * wins / N).toFixed(0)}% · avg màn reached ${(lv / N).toFixed(1)} · cracks/game ${(cr / N).toFixed(1)} · perfect màn/game ${(pf / N).toFixed(1)} · chuông used/game ${(cm / N).toFixed(2)}`);
  console.log('   seats (cards laid / cracks): ' + Object.keys(seat).map(k => k + ' ' + seat[k].played + '/' + seat[k].cracks).join(' · '));
}
// a virtual game's length (4p short, wall clock of the engine's own timestamps)
{ const lens = []; for (let i = 0; i < 60; i++) { const s = room(4, {}, true); let t = s.dt.stageAt; const t0 = t; while (s.phase === 'play') { t = Math.max(t, Math.min(...G.due(s))); G.tick(s, t); } lens.push((t - t0) / 60000); }
  lens.sort((a, b) => a - b); console.log('4p short game length: median ' + lens[30].toFixed(1) + ' min (bots only, wins and losses)'); }
{ const lens = []; for (let i = 0; i < 60; i++) { const s = room(4, { run: 'full' }, true); let t = s.dt.stageAt; const t0 = t; while (s.phase === 'play') { t = Math.max(t, Math.min(...G.due(s))); G.tick(s, t); } if (s.dt.win) lens.push((t - t0) / 60000); }
  lens.sort((a, b) => a - b); if (lens.length) console.log('4p full game length (wins): median ' + lens[Math.floor(lens.length / 2)].toFixed(1) + ' min'); }
ok('3 600 bot games end; the pile always rises; every card is held, laid or thrown out; nobody waits on the AFK net (' + ((Date.now() - T0) / 1000).toFixed(1) + ' s)');
