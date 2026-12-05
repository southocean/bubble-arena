/* Đào Vàng harness rigs. 4 players by default: Nam Mít Erik Linh (8: + Huy Thu Út Khang). The deck is stacked so every
   shot is the same; every state is reached with real engine moves. Scene dvrec is the recording (Nam + 3 bots). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const N4 = ['Nam', 'Mít', 'Erik', 'Linh'], N8 = N4.concat(['Huy', 'Thu', 'Út', 'Khang']), N3 = ['Nam', 'Mít', 'Erik'];
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('dv scene:', n, JSON.stringify(m), e); };
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 11); S.gameId = 'daovang'; claimAll(o.names || N4);
    S.dvOpts = { chooseSec: o.sec == null ? 15 : o.sec }; Gm.start(S);
  }
  const run = () => Gm.tick(S, S.dv.deadline || Date.now());
  const toChoose = () => { let k = 0; while (S.phase === 'play' && S.dv.stage !== 'choose' && k++ < 30) run(); };
  // the next cards, in this order (numbers are treasure, 'r' a cổ vật, a name a hazard)
  const stack = cards => { S.dv.deck = cards.map((c, i) => typeof c === 'number' ? { id: 's' + S.dv.cave + i + 't' + c, k: 't', v: c } : c === 'r' ? { id: 's' + S.dv.cave + i + 'r', k: 'r' } : { id: 's' + S.dv.cave + i + c, k: 'h', hz: c }).concat(S.dv.deck); };
  // one turn: everyone inside picks (go = who walks home), the picks turn over, the leavers bank; on to the next choice
  function turn(go, stop) { toChoose(); S.players.filter(p => p.inCave).forEach(p => A(p.name, { type: 'pick', c: (go || []).indexOf(p.name) >= 0 ? 'go' : 'stay' })); if (stop) return; run(); if (S.dv.stage === 'leave') run(); }
  // the moment began `ago` ms back (negative: it begins a little later, so a short window survives the page load); the
  // engine's deadline is held at the real option length so no clock shows a silly number
  const fresh = (ago, hold) => { S.dv.stageAt = Date.now() - (ago || 0); S.dv.deadline = later(hold || Math.max(8000, ((S.dvOpts && S.dvOpts.chooseSec) || 15) * 1000)); S.events = []; };
  // a short moment (the cave plate, a card turning, every face ticked): a row step calls __dvAt(ago) just before the shot,
  // so the page load cannot eat the window (the UI forgets its frozen start times and draws the moment from `ago`)
  window.__dvAt = ago => { S.dv.stageAt = Date.now() - (ago || 0); if (window.DaoVangUI && DaoVangUI.resetClock) DaoVangUI.resetClock(); F.broadcast(); };
  const clock = left => { S.dv.deadline = later(left); S.events = []; };
  // live juice: after the page is up, a row step calls __dvGo(go): everyone inside picks, the picks turn over at once and the
  // next moment (a card turns, the cave collapses, the leavers bank) arrives as a real event
  window.__dvGo = go => { S.players.filter(p => p.inCave).forEach(p => Gm.act(S, p.name, { type: 'pick', c: (go || []).indexOf(p.name) >= 0 ? 'go' : 'stay' }, Date.now())); S.dv.deadline = Date.now(); Gm.tick(S, Date.now()); F.broadcast(); };
  // cave 1 so far: 7 (1 each, 3 left), 5, the snake, 9, a cổ vật, 11: Linh went home after the 9
  function mid(o) {
    start(o); stack([7, 5, 'ran', 9, 'r', 11, 14, 'nhen', 'ran']);
    turn(); turn(); turn(); turn(['Linh']); turn(); toChoose();
  }
  // the whole game to the end: five caves with stacked decks
  function toEnd(names) {
    start({ names, sec: 15 });
    const all = S.players.map(p => p.name), plans = [
      [[9, 7, 'nuoc', 13, 'nuoc'], [[], [all[1]], []]],
      [[11, 'r', 4, 'matroi', 15, 'matroi'], [[], [], [all[0]], [all[2]], []]],
      [[5, 14, 3, 'sapham', 17], [[], [], [all[3], all[1]], [], all]],
      [[2, 'r', 7, 9, 'ran', 'ran'], [[], [], [all[2]], [all[0]], []]],
      [[13, 1, 'nhen', 11, 5, 'nhen'], [[], [all[1], all[3]], [], [all[0]], []]]
    ];
    plans.forEach(pl => {
      if (S.phase !== 'play') return;
      stack(pl[0]);
      pl[1].forEach(go => { if (S.phase !== 'play' || S.dv.stage === 'camp' || S.dv.stage === 'boom') return; turn(go.filter(n => S.players.find(p => p.name === n && p.inCave))); });
      let k = 0; while (S.phase === 'play' && S.dv.stage !== 'camp' && k++ < 60) { if (S.dv.stage === 'choose') turn([]); else run(); }
      if (S.phase === 'play') run();
    });
    F.lobbyIn = 26000; S.events = [];
  }
  return {
    dvlobby: () => { S.gameId = 'daovang'; claimAll(N4); S.events = []; },
    dvlobby8: () => { S.gameId = 'daovang'; claimAll(N8); S.dvOpts = { chooseSec: 10 }; S.events = []; },
    dventer: () => { start(); fresh(0); },
    dvfirst: () => { start(); stack([9]); run(); fresh(1400); },
    // a treasure turns (mid-cave): the explorers walk on, the ngọc split
    dvflip: () => { start(); stack([7, 5, 'ran', 9, 'r', 11]); turn(); turn(); turn(); turn(['Linh']); turn(); fresh(0); },
    dvflipland: () => { start(); stack([7, 5, 'ran', 9, 'r', 11]); turn(); turn(); turn(); turn(['Linh']); turn(); fresh(1500); },
    // live: at the choice before the 11; the row step turns it (gems fly from the card to each explorer)
    dvfliplive: () => { start(); stack([7, 5, 'ran', 9, 'r', 11]); turn(); turn(); turn(); turn(['Linh']); toChoose(); clock(12000); },
    dvhazard: () => { start(); stack([7, 5, 'ran']); turn(); turn(); fresh(900); },
    dvchoose: () => { mid(); clock(11500); A('Mít', { type: 'pick', c: 'stay' }); S.events = []; },
    dvpicked: () => { mid(); clock(9000); A('Nam', { type: 'pick', c: 'go' }); A('Erik', { type: 'pick', c: 'stay' }); S.events = []; },
    dvnoclock: () => { mid({ sec: 0 }); S.events = []; },
    dvhome: () => { mid(); turn(['Nam']); toChoose(); clock(12000); A('Mít', { type: 'pick', c: 'go' }); S.events = []; },
    dvrevealdone: () => { mid(); turn(['Nam', 'Erik'], true); fresh(0); },
    dvreveal: () => { mid(); turn(['Nam', 'Erik'], true); fresh(2600); },
    dvrevealstay: () => { mid(); turn([], true); fresh(2600); },
    dvleave: () => { mid(); turn(['Nam'], true); run(); fresh(900); },
    dvleave2: () => { mid(); turn(['Nam', 'Erik'], true); run(); fresh(900); },
    dvboom: () => { mid(); turn(); turn(); turn(); fresh(1500); },
    // live: at the choice before the second snake; the row step turns it (the hazard slams, rocks, gems spill)
    dvboomlive: () => { mid(); turn(); turn(); toChoose(); clock(12000); },
    dvcamp: () => { mid(); turn(['Mít']); turn(); turn(); run(); fresh(1600); },
    dvcampsafe: () => { mid(); turn(['Nam', 'Mít']); turn(['Erik']); fresh(1600); },
    // 8 explorers, cave 4, a long path (the grid at its densest), two hazards out of the game
    dvmax: () => { start({ names: N8 }); S.dv.cave = 3; S.dv.removed = { ran: 1, nuoc: 1 }; S.dv.relicsOut = 1;
      S.players.forEach((p, i) => { p.tent = [12, 30, 8, 21, 17, 0, 26, 9][i]; }); S.players[1].relics = [5];
      const c0 = (c, hz) => ({ cave: c, hz, outs: [], lost: [], cards: 6, relicsLost: 0 }); S.dv.caves = [c0(1, 'ran'), c0(2, null), c0(3, 'nuoc')];
      S.dv.stage = 'camp'; S.dv.deadline = 1; Gm.tick(S, 2); /* cave 3 ends → cave 4 */
      stack([3, 11, 'matroi', 2, 'r', 5, 7, 'sapham', 1, 13, 4, 9, 15, 'nhen', 14, 17]); turn(); turn(); turn(['Huy']); turn(); turn(); turn(['Thu', 'Út']); turn(); turn(); turn(); turn(['Khang']); turn(); turn(); turn(); turn(); toChoose();
      clock(8000); ['Mít', 'Linh'].forEach(n => A(n, { type: 'pick', c: 'stay' })); S.events = []; },
    dvmaxreveal: () => { start({ names: N8 }); stack([3, 11, 'matroi', 2, 'r', 5, 7, 'sapham', 1, 13]); turn(); turn(); turn(['Huy']); turn(); turn(); turn(['Thu', 'Út']); turn(); turn(); turn(['Mít', 'Linh', 'Khang'], true); fresh(2600); },
    dvmin: () => { start({ names: N3 }); stack([5, 'nuoc', 9, 'r']); turn(); turn(); turn(); toChoose(); clock(12000); S.events = []; },
    dvend: () => { toEnd(N4); },
    dvend8: () => { toEnd(N8); },
    dvend3: () => { toEnd(N3); },
    // the recording: a fresh game, Nam + 3 bots; record.mjs GEN_AUTO drives the bots and taps Nam's choice
    dvrec: () => { start({ seed: 29, sec: 15 }); S.events = []; }
  };
});
