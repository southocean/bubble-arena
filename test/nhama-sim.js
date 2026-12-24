// node test/nhama-sim.js [games per story] [story no] — Nhà Ma: every story, played by bots at 3–6 players, and what each phone may see.
const assert = require('assert'), E = require('../games/phao/engine.js'), G = require('../games/nhama/engine.js')(E), D = G.D;
const NAMES = ['An', 'Bình', 'Chi', 'Dũng', 'Emi', 'Phúc'], PER = +process.argv[2] || 12, only = process.argv[3];
const room = n => { const s = E.newRoom(); s.gameId = 'nhama'; NAMES.slice(0, n).forEach((x, i) => E.claim(s, 'c' + i, x)); return s; };
function play(n, force, trace) {
  const s = room(n); assert.ifError(G.start(s)); if (force) s.nh.force = force; let T = Date.now(), k = 0, h0 = null, taps = 0; const T0 = T;
  while (s.phase === 'play' && k++ < 9000) {
    const w = G.needed(s); let moved = false;
    if (w.length && Math.random() < .97) { const m = G.botMove(s, w[0]); if (m) { T += s.nh.stage === 'turn' ? 5000 : s.nh.stage === 'read' ? 8000 : 900; const e = G.act(s, w[0], m, T); if (trace) console.log(s.nh.hround, w[0], JSON.stringify(m), e || ''); if (e) throw new Error(e + ' ' + JSON.stringify(m) + ' ' + s.nh.stage); moved = true; taps++; } }
    if (!moved) { const d = G.due(s); assert(d.length, 'something is due (' + s.nh.stage + ', story ' + s.nh.story + ')'); T = Math.max(T, d[0]); G.tick(s, T); }
    const g = s.nh; if (g.haunt && h0 == null) h0 = T;
    if (k % 7 === 0) {
      const v = G.view(s, NAMES[k % n], T), tv = G.view(s, null, T); assert(!tv.goal && !(tv.phase === 'play' && tv.goals), 'the big screen never shows a mission');
      if (v.secret && v.side !== 'F') assert(!v.traitor && v.players.every(p => !p.traitor && (p.name === v.me || p.side == null)), 'the hidden traitor stays hidden');
      if (v.haunt && v.phase === 'play') { assert(!v.goals); if (g.story === 41 && v.side === 'H') assert(v.players.find(p => p.name === g.traitor).pos == null || g.seen != null, 'unseen'); if (g.story === 39 && v.side === 'F') assert(!v.mark, 'the heir stays secret'); }
      Object.keys(g.heroes).forEach(m => assert(g.tiles[g.heroes[m].pos] || g.heroes[m].dead || g.heroes[m].gone, 'everyone stands in a room: ' + g.story));
      if (k % 70 === 0) JSON.parse(JSON.stringify(s));
    }
  }
  assert.strictEqual(s.phase, 'over', 'game ends: story ' + s.nh.story + ' stage ' + s.nh.stage + ' round ' + s.nh.hround);
  return { s, taps, min: (T - T0) / 6e4, h: h0 ? (h0 - T0) / 6e4 : 0 };
}
module.exports = { G, E, D, room, play, NAMES };
if (require.main === module) {
  let bad = 0, crash = 0, tot = 0, min = 0, hm = 0; const om = {};
  G.STORIES.filter(x => !only || x.no === +only).forEach(S => {
    const w = {}, why = {}, err = {}; let m = 0, r0 = 0, k = 0;
    for (let i = 0; i < PER; i++) { try { const r = play(3 + i % 4, S.no), g = r.s.nh; k++; const q = S.mode === 'f' ? (g.winners.length ? 'one' : 'none') : g.win || 'none'; w[q] = (w[q] || 0) + 1; why[g.why] = (why[g.why] || 0) + 1; m += r.min; r0 += g.hround; min += r.min; hm += r.h; tot++; om[g.omens.length] = (om[g.omens.length] || 0) + 1; } catch (e) { crash++; const q = (e.stack || '').split('\n').slice(0, 3).join(' ').replace(/C:.*?games/g, 'games').slice(0, 260); err[q] = (err[q] || 0) + 1; } }
    const hr = Math.round(100 * (w.H || w.one || 0) / Math.max(1, k)), out = S.mode !== 'f' && (hr < 15 || hr > 85); if (out) bad++;
    console.log((out ? '!! ' : 'ok ') + String(S.no).padStart(2) + ' ' + S.id.padEnd(10) + ' explorers ' + String(hr).padStart(3) + '%  ' + (r0 / Math.max(1, k)).toFixed(1) + ' rounds ' + (m / Math.max(1, k)).toFixed(0) + ' min  ' + JSON.stringify(why)); Object.keys(err).forEach(q => console.log('   CRASH ×' + err[q] + ' ' + q));
  });
  console.log(tot + ' games · ' + (min / tot).toFixed(1) + ' min at 5 s a tap, haunt after ' + (hm / tot).toFixed(1) + ' · outside 15–85%: ' + bad + ' · crashes: ' + crash + ' · omens at the haunt ' + JSON.stringify(om)); if (crash) process.exit(1);
}
