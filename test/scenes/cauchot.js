/* Câu Chốt harness rigs. 6 players: Nam Mít Erik Linh Huy Thu. Nam = c0 (the phone). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, claimAll, seeded, later } = rig;
  const N6 = ['Nam', 'Mít', 'Erik', 'Linh', 'Huy', 'Thu'];
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('cc scene:', n, JSON.stringify(m), e); };
  const g = () => S.cc;
  const done = () => { S.events = []; };
  const hold = ms => { g().deadline = later(ms || 60000); };
  function start(judge, o) {
    Math.random = seeded(7); S.gameId = 'cauchot'; claimAll(N6); S.ccOpts = Object.assign({ deck: 'both' }, o || {}); Gm.start(S);
    while (g().judge !== judge) { g().judge = judge; }
  }
  const playAll = skip => { for (const n of Gm.needed(S)) if (n !== skip) { const m = Gm.botMove(S, n); if (m) A(n, m); } };
  return {
    ccpick: () => { start('Mít'); playAll('Nam'); hold(); done(); },
    ccjudge: () => { start('Mít'); playAll(); g().deadline = Date.now(); Gm.tick(S, Date.now()); A('Mít', { type: 'look', i: 1 }); hold(); done(); },
    ccjudgeme: () => { start('Nam'); playAll(); g().deadline = Date.now(); Gm.tick(S, Date.now()); hold(); done(); },
    ccshow: () => { start('Mít'); playAll(); g().deadline = Date.now(); Gm.tick(S, Date.now()); A('Mít', { type: 'crown', i: g().order.indexOf('Nam') }); hold(); done(); },
    ccend: () => { start('Mít', { target: 5 }); for (let k = 0; k < 4000 && S.phase === 'play'; k++) { const nd = Gm.needed(S); if (nd.length) nd.forEach(n => { const m = Gm.botMove(S, n); if (m) A(n, m); }); else { g().deadline = Date.now(); Gm.tick(S, Date.now()); } } done(); }
  };
});
