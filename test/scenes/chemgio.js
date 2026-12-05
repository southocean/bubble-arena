/* Chém Gió harness rigs (scene cgrec is the recording). 6 players by default: Nam Mít Erik Linh Huy Thu (seat order).
   Every state is reached with real engine moves; the head-to-head order is nudged so the one we want comes first,
   and the clock of a show is wound back (stageAt) to see its middle or its end. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const N6 = ['Nam', 'Mít', 'Erik', 'Linh', 'Huy', 'Thu'];
  const N10 = N6.concat(['Út', 'Khang', 'Lộc', 'Na']);
  const N3 = ['Nam', 'Mít', 'Linh'];
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('cg scene:', n, JSON.stringify(m), e); };
  const g = () => S.cg;
  const done = () => { S.events = []; };
  const tk = () => { g().deadline = Date.now(); if (g().beat) g().beat.until = Date.now(); Gm.tick(S, Date.now()); };
  const hold = ms => { g().deadline = later(ms || 60000); if (g().beat) g().beat.until = g().deadline; };
  const ago = ms => { g().stageAt = Date.now() - ms; hold(60000); };
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 11); S.gameId = 'chemgio'; claimAll(o.names || N6);
    S.cgOpts = Object.assign({ writeSec: 90, voteSec: 20 }, o.opts || {}); Gm.start(S);
  }
  // everyone (but skip) writes what the bots would write
  function writeAll(skip) {
    skip = skip || [];
    for (let guard = 0; guard < 200; guard++) {
      const n = Gm.needed(S).find(x => skip.indexOf(x) < 0); if (!n) return;
      const m = Gm.botMove(S, n); if (!m) return; A(n, m);
    }
  }
  const prOf = k => g().prompts[g().order[k]];
  // put first the head-to-head that fits (Nam votes on it, or Nam wrote it)
  function orderFor(test) {
    const o = g().order, i = o.findIndex(j => test(g().prompts[j]));
    if (i > 0) { const [x] = o.splice(i, 1); o.unshift(x); }
  }
  const namVotes = pr => pr.by.indexOf('Nam') < 0, namWrote = pr => pr.by.indexOf('Nam') >= 0;
  // a whole round from the intro: the bots write and vote, every show plays out
  function playRound() {
    tk(); writeAll(); tk();
    for (let guard = 0; guard < 40 && (g().stage === 'vote' || g().stage === 'show'); guard++) {
      if (g().stage === 'vote') { g().voters.filter(n => !(n in g().votes)).forEach(n => { const m = Gm.botMove(S, n); if (m) A(n, m); }); }
      tk();
    }
  }
  // to the first head-to-head of round 1; picks(voters) says who votes what
  function toVote(o) {
    o = o || {}; start(o); tk();
    if (o.jinx) { orderFor(namVotes); const q = prOf(0); q.by.forEach(n => A(n, { type: 'answer', p: g().prompts.indexOf(q), text: 'Đi ngủ' })); }
    writeAll(); orderFor(o.mine ? namWrote : namVotes); tk();
  }
  function votes(pickOf) { g().voters.forEach((n, i) => { const d = pickOf(n, i); if (d === 0 || d === 1) A(n, { type: 'vote', pick: d }); }); }
  function toFinal(o) { start(o); playRound(); tk(); playRound(); tk(); /* intro of the final */ }
  function toFvote(o) { toFinal(o); tk(); writeAll(); tk(); }
  function roseAll(skip) {
    const f = g().final;
    S.players.forEach(p => { if ((skip || []).indexOf(p.name) >= 0) return;
      for (let guard = 0; guard < 8; guard++) { if (f.sent.indexOf(p.name) >= 0) break; const m = Gm.botMove(S, p.name); if (!m) break; A(p.name, m); } });
  }
  function toEnd(o) { toFvote(o); roseAll(); tk(); tk(); F.lobbyIn = 26000; }
  return {
    cglobby: () => { S.gameId = 'chemgio'; claimAll(N6); done(); },
    cglobby10: () => { S.gameId = 'chemgio'; claimAll(N10); S.cgOpts = { writeSec: 120, voteSec: 30 }; done(); },
    cgintro: () => { start(); hold(); done(); },
    // writing: Nam has two prompts; Mít and Linh are done
    cgwrite: () => { start(); tk(); writeAll(['Nam', 'Erik', 'Huy', 'Thu']); ['Erik'].forEach(n => A(n, Gm.botMove(S, n))); hold(64000); done(); },
    cgwrite2: () => { start(); tk(); const p = g().prompts.findIndex(pr => pr.by.indexOf('Nam') >= 0); A('Nam', { type: 'answer', p, text: 'Giả vờ mất sóng' }); writeAll(['Nam', 'Huy', 'Thu']); hold(41000); done(); },
    cgwritedone: () => { start(); tk(); writeAll(['Huy', 'Thu']); A('Huy', Gm.botMove(S, 'Huy')); hold(27000); done(); },
    cgwritebeat: () => { start(); tk(); writeAll(); hold(); done(); },
    cgfast: () => { start({ opts: { writeSec: 60 } }); tk(); hold(8000); done(); },
    // the head-to-head
    cgvotebeat: () => { toVote(); votes((n, i) => i % 2); hold(); done(); },
    cgvote: () => { toVote(); votes((n, i) => (n !== 'Nam' && i < 2 ? i % 2 : null)); hold(16000); done(); },
    cgvoted: () => { toVote(); votes((n, i) => (n === 'Nam' ? 1 : i < 2 ? 0 : null)); hold(11000); done(); },
    cgvotemine: () => { toVote({ mine: 1 }); votes((n, i) => (i < 2 ? 1 : null)); hold(13000); done(); },
    cgshow: () => { toVote(); votes((n, i) => (i === 1 ? 1 : 0)); tk(); done(); },
    cgshowmid: () => { toVote(); votes((n, i) => (i === 1 ? 1 : 0)); tk(); ago(2300); done(); },
    cgshowend: () => { toVote(); votes((n, i) => (i === 1 ? 1 : 0)); tk(); ago(g().res.t.end - 600); done(); },
    cgsweep: () => { toVote(); votes(() => 1); tk(); ago(g().res.t.end - 600); done(); },
    cgjinx: () => { toVote({ jinx: 1 }); ago(g().res.t.end - 600); done(); },
    cgtie: () => { toVote(); votes((n, i) => i % 2); tk(); ago(g().res.t.end - 600); done(); },
    cgboard: () => { start(); playRound(); done(); },
    cgboardend: () => { start(); playRound(); ago(6500); done(); },
    // the final
    cgfintro: () => { toFinal(); hold(); done(); },
    cgfwrite: () => { toFinal(); tk(); writeAll(['Nam', 'Thu', 'Huy']); hold(52000); done(); },
    cgfvotebeat: () => { toFvote(); roseAll(); hold(); done(); },
    cgfvote: () => { toFvote(); roseAll(['Nam', 'Linh', 'Erik']); hold(34000); done(); },
    cgfvotesel: () => { toFvote(); roseAll(['Nam', 'Linh', 'Erik']); const f = g().final, mine = f.order.indexOf('Nam');
      f.order.map((_, i) => i).filter(i => i !== mine).slice(1, 4).forEach(i => A('Nam', { type: 'rose', i })); hold(28000); done(); },
    cgfshow: () => { toFvote(); roseAll(); tk(); done(); },
    cgfshowmid: () => { toFvote(); roseAll(); tk(); ago(g().final.res.t.at[2] + 900); done(); },
    cgfshowend: () => { toFvote(); roseAll(); tk(); ago(g().final.res.t.end - 500); done(); },
    cgend: () => { toEnd(); g().stageAt = Date.now() - 9000; done(); },
    cgendfresh: () => { toEnd(); done(); },
    // the edges: 10 players, 3 players
    cgmax: () => { toVote({ names: N10 }); votes((n, i) => (n !== 'Nam' && i < 5 ? i % 3 ? 0 : 1 : null)); hold(14000); done(); },
    cgmaxshow: () => { toVote({ names: N10 }); votes((n, i) => (i % 4 ? 0 : 1)); tk(); ago(g().res.t.end - 600); done(); },
    cgmaxwrite: () => { start({ names: N10 }); tk(); writeAll(['Nam', 'Út', 'Na', 'Lộc']); hold(50000); done(); },
    cgmaxboard: () => { start({ names: N10 }); playRound(); ago(6500); done(); },
    cgmaxf: () => { toFvote({ names: N10 }); roseAll(['Nam', 'Khang']); hold(40000); done(); },
    cgmaxfshow: () => { toFvote({ names: N10 }); roseAll(); tk(); ago(g().final.res.t.end - 500); done(); },
    cgmaxend: () => { toEnd({ names: N10 }); g().stageAt = Date.now() - 12000; done(); },
    cgmin: () => { toVote({ names: N3 }); hold(12000); done(); },
    cgminshow: () => { toVote({ names: N3 }); votes(() => 0); tk(); ago(g().res.t.end - 600); done(); },
    cgminf: () => { toFvote({ names: N3 }); hold(30000); done(); },
    // the recording: a fresh 4-player game, the bots and Nam's phone play it through
    cgrec: () => { start({ names: ['Nam', 'Mít', 'Linh', 'Erik'], seed: 5 }); done(); }
  };
});
