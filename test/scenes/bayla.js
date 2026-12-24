/* Bảy Lá harness rigs (scene blrec is the recording). Nam Mít Erik Linh by default (Nam is c0); 12 adds Huy Thu Út Khang Lộc Na Bảo Vy.
   Every state is reached with real engine moves: a seeded game, the bots play until the moment; where a moment needs a
   particular card, that card is moved to the top of the deck first (still the same 94 cards). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const N4 = ['Nam', 'Mít', 'Erik', 'Linh'];
  const N12 = N4.concat(['Huy', 'Thu', 'Út', 'Khang', 'Lộc', 'Na', 'Bảo', 'Vy']);
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('bl scene:', n, JSON.stringify(m), e); return e; };
  function seat(names) { S.gameId = 'bayla'; claimAll(names); }
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 7); seat(o.names || N4);
    S.blOpts = Object.assign({ goal: 200, turnSec: 15, war: 0, chaos: 0 }, o.opts || {}); Gm.start(S);
  }
  const g = () => S.bl;
  // bots play every seat until stop() says this is the moment (Nam too unless `me` is false)
  function play(stop, o) {
    o = o || {};
    for (let i = 0; i < 4000; i++) {
      if (S.phase !== 'play' || stop()) return true;
      const need = Gm.needed(S);
      if (!need.length) { Gm.tick(S, g().deadline); continue; }
      const n = need[0], m = (o.nam && n === 'Nam') ? o.nam(S) : Gm.botMove(S, n);
      if (!m) { Gm.tick(S, g().deadline); continue; }
      A(n, m);
    }
    console.warn('bl scene: moment never came'); return false;
  }
  // move a card to the top of the deck (it is drawn next)
  function top(k, v) {
    const pick = c => c.k === k && (v == null || c.v === v);
    let i = g().deck.findIndex(pick);
    if (i < 0) { const j = g().disc.findIndex(pick); if (j < 0) return false; g().deck.push(g().disc.splice(j, 1)[0]); return true; }
    g().deck.push(g().deck.splice(i, 1)[0]); return true;
  }
  const row = n => g().rows[n];
  const namTurn = (min) => () => g().stage === 'turn' && g().cur === 'Nam' && row('Nam').nums.length >= (min || 0);
  const fresh = () => { S.events = []; if (g() && g().deadline && (g().stage === 'turn' || g().stage === 'aim')) g().deadline = later(11000); if (g() && g().stage === 'round') g().deadline = later(9000); };
  const pack = (seed, names, cur) => { start({ seed, names, opts: { war: 1, chaos: 1 } }); play(() => g().round >= 2 && g().stage === 'turn' && g().cur === (cur || 'Nam') && ['Nam', 'Erik'].every(n => row(n).st === 'in' && row(n).nums.length >= 2)); };
  const mark = () => { const d = g().deck, take = (k, v) => { const i = d.findIndex(c => c.k === k && (v == null || c.v === v)); return i < 0 ? null : d.splice(i, 1)[0]; }, put = (n, k, v) => { const c = take(k, v); if (c) row(n).mods.push(c); };
    put('Nam', 'm', 4); put('Nam', 'h'); put('Nam', 'p', 8); put('Erik', 'm', 10); put('Linh', 'x'); put('Mít', 'p', 6); row('Nam').tax = 9; row('Erik').tax = -3; row('Linh').tax = -3; row('Nam').boat = 'Erik'; row('Erik').boat = 'Nam'; row('Mít').boat = 'Linh'; row('Linh').boat = 'Mít'; };
  const hitter = s => ({ type: 'hit' });
  // a round where Nam keeps flipping (to get a long row)
  const greedyNam = { nam: s => s.bl.stage === 'turn' ? (s.bl.rows.Nam.nums.length < 4 ? { type: 'hit' } : { type: 'stay' }) : Gm.botMove(s, 'Nam') };
  function toEnd(names, seed) {
    start({ names, seed });
    play(() => g().round >= 4 && g().stage === 'turn');
    // a race to the line: everyone close to it
    const base = [176, 168, 150, 131, 120, 110, 98, 90, 84, 70, 66, 52];
    S.players.forEach((p, i) => { g().total[p.name] = base[i] || 60; });
    g().total.Mít = 184;
    // the made-up head start counts as the first rounds, so the bars' round segments still add up
    // (only into rounds the player banked: a burnt round stays 0, so its red notch stays on the bar)
    S.players.forEach(p => { const H = g().hist.filter(h => h.busts.indexOf(p.name) < 0), sum = g().hist.reduce((a, h) => a + h.pts[p.name], 0); let d = g().total[p.name] - sum; if (!H.length) { g().hist[0].pts[p.name] += d; return; } H.forEach((h, i) => { const x = i === H.length - 1 ? d : Math.round(d / (H.length - i)); h.pts[p.name] += x; d -= x; }); });
    play(() => S.phase === 'over');
    F.lobbyIn = 26000; S.events = [];
  }
  return {
    bllobby: () => { seat(N4); S.events = []; },
    bllobby12: () => { seat(N12); S.blOpts = { goal: 150, turnSec: 10 }; S.events = []; },
    // the very first turn, after the deal
    bldeal: () => { start(); play(() => g().stage === 'turn'); fresh(); },
    // Nam's turn with a few cards (round 2, totals on the board)
    blturn: () => { start({ seed: 11 }); play(() => g().round >= 2 && namTurn(3)()); fresh(); },
    blturnhot: () => { start({ seed: 5 }); play(() => g().round >= 2 && namTurn(5)(), { nam: s => s.bl.stage === 'turn' ? hitter(s) : Gm.botMove(s, 'Nam') }); fresh(); },
    // Nam's turn on a hot row: six high numbers (no Phao Cứu), so the odds run red, the deck trembles and the +15 slot glows
    blhot: () => {
      start({ seed: 11 }); play(() => g().round >= 2 && namTurn(2)());
      const r = row('Nam'), d = g().deck; if (r.save) { d.unshift(r.save); r.save = null; }
      d.unshift.apply(d, r.nums); r.nums = [];
      [12, 11, 10, 9, 8, 7].forEach(x => { const i = d.findIndex(c => c.k === 'n' && c.v === x); if (i >= 0) r.nums.push(d.splice(i, 1)[0]); });
      fresh();
    },
    // someone else's turn
    blwait: () => { start({ seed: 11 }); play(() => g().round >= 2 && g().stage === 'turn' && g().cur === 'Erik' && row('Nam').nums.length >= 2); fresh(); },
    // Nam's next card is a duplicate (shot after the hit lands)
    blbustme: () => { start({ seed: 11 }); play(() => g().round >= 2 && namTurn(3)()); top('n', row('Nam').nums[1].v); S.events = []; },
    // Nam's next card: a fresh number (the flight)
    blflipme: () => { start({ seed: 11 }); play(() => g().round >= 2 && namTurn(3)()); const have = row('Nam').nums.map(c => c.v); top('n', [11, 10, 9, 8, 7, 6, 5].find(x => have.indexOf(x) < 0)); S.events = []; },
    // someone else busts in front of you
    blbustother: () => { start({ seed: 11 }); play(() => g().round >= 2 && g().stage === 'turn' && g().cur === 'Erik' && row('Erik').nums.length >= 2); top('n', row('Erik').nums[0].v); S.events = []; },
    // Nam holds a Phao Cứu and draws a duplicate
    blsaveme: () => { start({ seed: 11 }); play(() => g().round >= 2 && namTurn(2)()); row('Nam').save = g().deck.splice(g().deck.findIndex(c => c.k === 's'), 1)[0]; top('n', row('Nam').nums[0].v); S.events = []; },
    blsavehold: () => { start({ seed: 11 }); play(() => g().round >= 2 && namTurn(2)()); row('Nam').save = g().deck.splice(g().deck.findIndex(c => c.k === 's'), 1)[0]; fresh(); },
    // Nam flipped Đóng Băng: pick a target (two steps)
    blaim: () => { start({ seed: 11 }); play(() => g().round >= 2 && namTurn(2)()); top('f'); A('Nam', { type: 'hit' }); Gm.tick(S, g().deadline); fresh(); },
    blaim3: () => { start({ seed: 11 }); play(() => g().round >= 2 && namTurn(2)()); top('t'); A('Nam', { type: 'hit' }); Gm.tick(S, g().deadline); fresh(); },
    // the extra packs: Nam steals; a table wearing every new mark; what others do to Nam
    blsteal: () => { pack(11); top('r'); A('Nam', { type: 'hit' }); Gm.tick(S, g().deadline); fresh(); },
    blsmash: () => { pack(11); mark(); top('b'); A('Nam', { type: 'hit' }); Gm.tick(S, g().deadline); fresh(); },
    blmarks: () => { pack(11); mark(); fresh(); },
    blmarks12: () => { pack(9, N12); mark(); fresh(); },
    blstolen: () => { pack(11, null, 'Erik'); top('r'); A('Erik', { type: 'hit' }); Gm.tick(S, g().deadline); S.events = []; },
    blcurse: () => { pack(11, null, 'Erik'); top('m', 6); A('Erik', { type: 'hit' }); Gm.tick(S, g().deadline); S.events = []; },
    blquake: () => { pack(11, null, 'Erik'); top('q'); A('Erik', { type: 'hit' }); Gm.tick(S, g().deadline); S.events = []; },
    bltax: () => { pack(11, null, 'Erik'); top('a'); A('Erik', { type: 'hit' }); Gm.tick(S, g().deadline); S.events = []; },
    blsink: () => { pack(11, null, 'Erik'); row('Nam').boat = 'Erik'; row('Erik').boat = 'Nam'; if (row('Erik').save) { g().deck.unshift(row('Erik').save); row('Erik').save = null; } top('n', row('Erik').nums[0].v); S.events = []; },
    // someone else aims at the table
    blaimother: () => { start({ seed: 11 }); play(() => g().round >= 2 && g().stage === 'turn' && g().cur === 'Erik'); top('t'); A('Erik', { type: 'hit' }); Gm.tick(S, g().deadline); fresh(); },
    // Đóng Băng lands on Nam (shot right after: the card flies)
    blfrozenme: () => { start({ seed: 11 }); play(() => g().round >= 2 && g().stage === 'turn' && g().cur === 'Erik' && row('Nam').nums.length >= 2); top('f'); A('Erik', { type: 'hit' }); Gm.tick(S, g().deadline); S.events = []; },
    // a table with a frozen row, a banked row and a bust (mid-round)
    blmixed: () => { start({ seed: 21, names: N4 }); play(() => { const r = g().rows; return g().round >= 2 && g().stage === 'turn' && g().cur === 'Nam' && Object.values(r).some(x => x.st === 'bust') && Object.values(r).some(x => x.st === 'stay' || x.st === 'frozen'); }); fresh(); },
    // Lật Ba on Nam: three cards, one by one
    blthreeme: () => { start({ seed: 11 }); play(() => g().round >= 2 && g().stage === 'turn' && g().cur === 'Erik' && row('Nam').nums.length >= 1 && row('Nam').st === 'in'); top('t'); A('Erik', { type: 'hit' }); Gm.tick(S, g().deadline); if (g().stage === 'aim') A('Erik', { type: 'aim', who: 'Nam' }); Gm.tick(S, g().deadline); S.events = []; },
    // Nam one card from Bảy Lá
    blsix: () => { start({ seed: 11 }); play(() => g().round >= 2 && namTurn(1)()); const r = row('Nam'), have = () => r.nums.map(c => c.v);
      for (const v of [0, 1, 2, 3, 4, 5, 6, 7]) { if (r.nums.length >= 6) break; if (have().indexOf(v) < 0) { const i = g().deck.findIndex(c => c.k === 'n' && c.v === v); if (i >= 0) r.nums.push(g().deck.splice(i, 1)[0]); } }
      fresh(); },
    blseven: () => { start({ seed: 11 }); play(() => g().round >= 2 && namTurn(1)()); const r = row('Nam'), have = () => r.nums.map(c => c.v);
      for (const v of [0, 1, 2, 3, 4, 5, 6, 7]) { if (r.nums.length >= 6) break; if (have().indexOf(v) < 0) { const i = g().deck.findIndex(c => c.k === 'n' && c.v === v); if (i >= 0) r.nums.push(g().deck.splice(i, 1)[0]); } }
      top('n', [12, 11, 10, 9, 8].find(x => have().indexOf(x) < 0)); S.events = []; },
    // the round's scores on the table
    blround: () => { start({ seed: 11 }); play(() => g().round >= 3 && g().stage === 'round'); fresh(); },
    // everyone but Linh has tapped Vòng sau
    blroundmost: () => { start({ seed: 11 }); play(() => g().round >= 3 && g().stage === 'round'); ['Nam', 'Mít', 'Erik'].forEach(n => A(n, { type: 'ready' })); fresh(); },
    blroundwait: () => { start({ seed: 11 }); play(() => g().round >= 3 && g().stage === 'round'); A('Nam', { type: 'ready' }); fresh(); },
    blend: () => toEnd(N4, 13),
    blend12: () => toEnd(N12, 17),
    blend2: () => toEnd(['Nam', 'Mít'], 19),
    // the biggest table
    bl12: () => { start({ names: N12, seed: 9 }); play(() => g().round >= 2 && namTurn(2)()); fresh(); },
    bl12wait: () => { start({ names: N12, seed: 9 }); play(() => g().round >= 2 && g().stage === 'turn' && g().cur !== 'Nam' && Object.values(g().rows).filter(r => r.st !== 'in').length >= 3); fresh(); },
    bl12round: () => { start({ names: N12, seed: 9 }); play(() => g().round >= 2 && g().stage === 'round'); fresh(); },
    // a 12 table where someone else reached seven numbers (the round result, rows kept)
    bl12seven: () => { start({ names: N12, seed: 9 }); play(() => g().round >= 2 && g().stage === 'turn' && g().cur === 'Thu'); const r = row('Thu'), have = () => r.nums.map(c => c.v);
      for (const v of [0, 1, 2, 3, 4, 5, 6, 7, 8]) { if (r.nums.length >= 6) break; if (have().indexOf(v) < 0) { const i = g().deck.findIndex(c => c.k === 'n' && c.v === v); if (i >= 0) r.nums.push(g().deck.splice(i, 1)[0]); } }
      top('n', [12, 11, 10, 9].find(x => have().indexOf(x) < 0)); A('Thu', { type: 'hit' }); play(() => g().stage === 'round'); fresh(); },
    bl8: () => { start({ names: N12.slice(0, 8), seed: 4 }); play(() => g().round >= 2 && g().stage === 'turn' && g().cur === 'Linh' && row('Linh').nums.length >= 2); fresh(); },
    bl5: () => { start({ names: N12.slice(0, 5), seed: 4 }); play(() => g().round >= 2 && g().stage === 'turn' && g().cur === 'Linh' && row('Linh').nums.length >= 2); fresh(); },
    bl2: () => { start({ names: ['Nam', 'Mít'], seed: 3 }); play(() => g().round >= 2 && namTurn(2)()); fresh(); },
    bl6: () => { start({ names: N12.slice(0, 6), seed: 4 }); play(() => g().round >= 2 && g().stage === 'turn' && g().cur === 'Linh' && row('Linh').nums.length >= 3); fresh(); },
    // the recording: a fresh game, Nam and three bots; the clocks run (record.mjs GEN_AUTO plays every seat at a human pace)
    blrec: () => { Math.random = seeded(31); seat(N4); S.blOpts = { goal: 100, turnSec: 15, war: 1, chaos: 1 }; Gm.start(S); S.events = []; }
  };
});
