/* Lật Hình harness rigs. 4 players by default: Nam Mít Erik Linh (seat order). Every state is reached with real engine
   moves: bots (botMove) play until the moment, then the scene stops on it. Beats hold still (no ?live), so a shot can
   wait for an animation. window.__lhPair() / __lhMiss() make Nam's next move a pair / a miss live (for the bursts). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const N4 = ['Nam', 'Mít', 'Erik', 'Linh'];
  const N10 = N4.concat(['Huy', 'Thu', 'Út', 'Khang', 'Lộc', 'Na']);
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('lh scene:', n, JSON.stringify(m), e); };
  // the shared lobby cap (games/phao/engine.js) does not list lathinh yet: seat as a 10-seat game, then switch
  const seat = names => { S.gameId = 'noigian'; claimAll(names); S.gameId = 'lathinh'; };
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 11); seat(o.names || N4);
    S.lhOpts = Object.assign({ size: 0, turnSec: 15 }, o.opts || {}); Gm.start(S);
    if (o.first) S.lh.turn = S.players.findIndex(p => p.name === o.first);
    if (!o.deal) Gm.tick(S, S.lh.deadline);
  }
  const g = () => S.lh;
  const free = () => g().taken.map((t, i) => t === null && g().up.indexOf(i) < 0 ? i : -1).filter(i => i >= 0);
  const pairOf = i => g().faces.findIndex((f, k) => k !== i && f === g().faces[i] && g().taken[k] === null);
  const missOf = i => free().find(k => k !== i && g().faces[k] !== g().faces[i]);
  // bots play one move (or a beat runs out)
  function step() { if (S.phase !== 'play') return false; const n = Gm.needed(S); if (!n.length) { Gm.tick(S, g().deadline); return true; } const m = Gm.botMove(S, n[0]); if (!m) return false; A(n[0], m); return true; }
  // play until it is `who`'s turn (fresh, nothing up) with at least `pairs` pairs gone
  function until(who, pairs) { let k = 0; while (k++ < 3000 && S.phase === 'play') { const gg = g(); if (gg.stage === 'play' && !gg.up.length && Gm.needed(S)[0] === who && gg.size / 2 - gg.taken.filter(t => t === null).length / 2 >= pairs) return; step(); } }
  function toEnd() { let k = 0; while (k++ < 5000 && S.phase === 'play') step(); F.lobbyIn = 26000; }
  const done = () => { S.events = []; };
  const clock = ms => { g().deadline = later(ms); g().stageAt = Date.now() - (g().auto ? 3000 : S.lhOpts.turnSec * 1000) + ms; };
  window.__lhPair = () => { const i = free().find(k => pairOf(k) >= 0); F.act('Nam', { type: 'flip', i }); setTimeout(() => F.act('Nam', { type: 'flip', i: pairOf(i) }), 450); };
  window.__lhMiss = () => { const i = free()[0]; F.act('Nam', { type: 'flip', i }); setTimeout(() => F.act('Nam', { type: 'flip', i: missOf(i) }), 450); };
  // Nam makes a pair right now; a streak of n first (each pair's beat runs out)
  function namPairs(n) { for (let k = 0; k < n; k++) { const i = free().find(x => pairOf(x) >= 0); A('Nam', { type: 'flip', i }); A('Nam', { type: 'flip', i: pairOf(i) }); if (k < n - 1) Gm.tick(S, g().deadline); } }
  return {
    lhlobby: () => { S.gameId = 'lathinh'; claimAll(N4); S.events = []; },
    lhlobby10: () => { seat(N10); S.lhOpts = { size: 0, turnSec: 10 }; S.events = []; },
    lhdeal: () => { start({ deal: 1, first: 'Mít' }); g().stageAt = Date.now() + 1700; g().deadline = later(60000); done(); },
    lhturn: () => { start({ first: 'Mít' }); until('Nam', 4); clock(11000); done(); },
    lhturn1: () => { start({ first: 'Mít' }); until('Nam', 4); A('Nam', { type: 'flip', i: free()[3] }); clock(9000); done(); },
    lhwait: () => { start({ first: 'Mít' }); until('Erik', 5); A('Erik', { type: 'flip', i: free()[5] }); clock(12000); done(); },
    lhpair: () => { start({ first: 'Mít' }); until('Nam', 3); namPairs(2); done(); },
    lhmiss: () => { start({ first: 'Mít' }); until('Erik', 5); const i = free()[2]; A('Erik', { type: 'flip', i }); A('Erik', { type: 'flip', i: missOf(i) }); done(); },
    lhlive: () => { start({ first: 'Nam' }); until('Nam', 2); clock(13000); done(); },
    // two pairs left: whoever got there, then it is Nam's turn
    lhtense: () => { start({ first: 'Mít' }); let k = 0; while (k++ < 3000 && S.phase === 'play' && !(g().stage === 'play' && !g().up.length && g().taken.filter(t => t === null).length <= 4)) step();
      g().turn = 0; clock(8000); done(); },
    // the clock ran out on Nam: the table flipped one for them
    lhauto: () => { start({ first: 'Mít' }); until('Nam', 3); Gm.tick(S, g().deadline); clock(2200); done(); },
    // one pair left and it is Nam's: __lhPair() takes the pair that ends the game
    lhlast: () => { start({ first: 'Mít' }); let k = 0; while (k++ < 3000 && S.phase === 'play' && !(g().stage === 'play' && !g().up.length && g().taken.filter(t => t === null).length <= 2)) step();
      g().turn = 0; clock(9000); done(); },
    lh16: () => { start({ names: ['Nam', 'Mít'], opts: { size: 16 }, first: 'Mít' }); until('Nam', 2); clock(10000); done(); },
    lhsolo: () => { start({ names: ['Nam'], opts: { size: 24 } }); until('Nam', 3); clock(10000); done(); },
    lh48: () => { start({ names: N10, first: 'Linh' }); until('Nam', 6); clock(7000); done(); },
    lh48wait: () => { start({ names: N10, first: 'Linh' }); until('Khang', 9); A('Khang', { type: 'flip', i: free()[7] }); clock(6000); done(); },
    lhend: () => { start({ first: 'Mít' }); toEnd(); done(); },
    lhendtie: () => { start({ names: ['Nam', 'Mít', 'Erik'], opts: { size: 16 }, seed: 3 });
      // a tie on purpose: Nam 3, Mít 3, Erik 2 (pairs handed out in turn)
      const take = who => { S.lh.turn = S.players.findIndex(p => p.name === who); const i = free().find(x => pairOf(x) >= 0); A(who, { type: 'flip', i }); A(who, { type: 'flip', i: pairOf(i) }); Gm.tick(S, g().deadline); };
      ['Nam', 'Mít', 'Erik', 'Nam', 'Mít', 'Erik', 'Nam', 'Mít'].forEach(take); F.lobbyIn = 26000; done(); },
    lhend10: () => { start({ names: N10, first: 'Linh' }); toEnd(); done(); },
    // the recording: a fresh game, Nam + 3 bots; record.mjs GEN_AUTO plays every seat at a human pace (Nam by real taps)
    lhrec: () => { start({ deal: 1, seed: 21 }); done(); }
  };
});
