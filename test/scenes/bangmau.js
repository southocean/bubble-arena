/* Bảng Màu harness rigs. 5 players by default: Nam Mít Erik Linh Huy (seat order). Every state is reached with real engine
   moves (bots place pawns from the cue words). The Người Gợi Ý is set per scene. Scene bmrec is the recording. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const N5 = ['Nam', 'Mít', 'Erik', 'Linh', 'Huy'];
  const N3 = ['Nam', 'Mít', 'Erik'];
  const N10 = ['Nam', 'Mít', 'Erik', 'Linh', 'Huy', 'Thu', 'Út', 'Khang', 'Lộc', 'Na'];
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('bm scene:', n, JSON.stringify(m), e); };
  const BM = () => window.BangMau;
  const ix = n => S.players.findIndex(p => p.name === n);
  function start(o) {
    o = o || {}; const names = o.names || N5;
    Math.random = seeded(o.seed || 11); S.gameId = 'bangmau'; claimAll(names); S.bmOpts = Object.assign({ turns: 0, cueSec: 60, guessSec: 45 }, o.opts || {}); Gm.start(S);
    if (o.giver) setGiver(o.giver);
  }
  // make `who` the Người Gợi Ý of the current round (re-dealt, same cards for the seed)
  function setGiver(who) { const g = S.bm; g.first = (ix(who) - g.round + S.players.length * 9) % S.players.length; g.giver = who; g.pawns = {}; S.players.forEach(p => { if (p.name !== who) g.pawns[p.name] = [null, null]; }); }
  const tick = () => { const d = Gm.due(S)[0]; if (d) Gm.tick(S, d); };
  const bots = (except) => { for (let i = 0; i < 40; i++) { const n = Gm.needed(S).find(x => (except || []).indexOf(x) < 0); if (!n) break; const m = Gm.botMove(S, n); if (!m) break; A(n, m); } };
  // the Người Gợi Ý's own cue for the dealt card (a bot word), so the cue always matches the colour
  const bc = () => A(S.bm.giver, Gm.botMove(S, S.bm.giver));
  const cue = (card, word) => A(S.bm.giver, S.bm.stage === 'cue1' ? { type: 'cue', card, word } : { type: 'cue', word });
  const target = () => S.bm.cards[S.bm.pick];
  const near = (dc, dr) => { const t = target(); return Math.max(0, Math.min(15, Math.floor(t / 30) + dr)) * 30 + Math.max(0, Math.min(29, t % 30 + dc)); };
  const done = () => { S.events = []; };
  const fresh = ms => { if (S.bm.deadline) S.bm.deadline = later(ms); };
  function toEnd(names) {
    start({ names: names || N5, opts: { turns: 1 } });
    for (let r = 0; r < S.bm.rounds; r++) { bots(); tick(); bots(); tick(); if (S.phase !== 'play') break; tick(); }
    F.lobbyIn = 26000; done();
  }
  return {
    bmlobby: () => { S.gameId = 'bangmau'; claimAll(N5); S.events = []; },
    bmlobby10: () => { S.gameId = 'bangmau'; claimAll(N10); S.bmOpts = { turns: 1, cueSec: 90, guessSec: 30 }; S.events = []; },
    // Nam gives cues: four cards (none picked / the second picked)
    bmcueme: () => { start({ giver: 'Nam' }); fresh(48000); done(); },
    // someone else is thinking
    bmcuewait: () => { start({ giver: 'Linh' }); fresh(40000); done(); },
    // Nam guesses: the lens in the middle, nothing picked
    bmguess: () => { start({ giver: 'Linh' }); bc(); ['Mít', 'Huy'].forEach(n => A(n, Gm.botMove(S, n))); fresh(33000); done(); },
    bmplaced: () => { start({ giver: 'Linh' }); bc(); A('Nam', { type: 'place', i: near(1, 0) }); A('Mít', Gm.botMove(S, 'Mít')); fresh(24000); done(); },
    bmgiverwait: () => { start({ giver: 'Nam' }); bc(); A('Mít', Gm.botMove(S, 'Mít')); A('Linh', Gm.botMove(S, 'Linh')); fresh(30000); done(); },
    // the beat: all four pawns in, every ✓ on screen
    bmbeat: () => { start({ giver: 'Linh' }); bc(); A('Nam', { type: 'place', i: near(1, 1) }); bots(); S.bm.beatEnd = later(60000); done(); },
    // cue 2: the first pawns dropped; Nam gives the second cue / waits for it
    bmcue2me: () => { start({ giver: 'Nam' }); bc(); bots(); tick(); fresh(50000); done(); },
    bmcue2: () => { start({ giver: 'Linh' }); bc(); A('Nam', { type: 'place', i: near(2, -1) }); bots(); tick(); done(); fresh(45000); },
    bmguess2: () => { start({ giver: 'Linh' }); bc(); A('Nam', { type: 'place', i: near(2, -1) }); bots(); tick(); bc(); A('Mít', Gm.botMove(S, 'Mít')); fresh(36000); done(); },
    // the reveal (frame, points); S.bm.stageAt pushed back to land mid-way or at the end
    bmrevealme: () => { start({ giver: 'Linh' }); bc(); A('Nam', { type: 'place', i: near(1, 1) }); bots(); tick(); bc(); A('Nam', { type: 'place', i: near(0, 0) }); bots(); done(); tick(); S.bm.deadline = later(60000); },
    bmrevealmid: () => { start({ giver: 'Linh' }); bc(); A('Nam', { type: 'place', i: near(1, 1) }); bots(); tick(); bc(); A('Nam', { type: 'place', i: near(2, 0) }); bots(); done(); tick(); S.bm.stageAt = Date.now() - 1750; S.bm.deadline = later(60000); },
    bmrevealend: () => { start({ giver: 'Linh' }); bc(); A('Nam', { type: 'place', i: near(1, 1) }); bots(); tick(); bc(); A('Nam', { type: 'place', i: near(0, 0) }); bots(); done(); tick(); S.bm.stageAt = Date.now() - 6500; S.bm.deadline = later(60000); },
    bmrevealgiver: () => { start({ giver: 'Nam' }); bc(); bots(); tick(); bc(); bots(); done(); tick(); S.bm.stageAt = Date.now() - 6500; S.bm.deadline = later(60000); },
    bmmid: () => { start({ seed: 5 }); for (let r = 0; r < 3; r++) { bots(); tick(); bots(); tick(); tick(); } setGiver('Erik'); bc(); A('Nam', { type: 'place', i: 200 }); bots(['Nam']); fresh(30000); done(); },
    bmmax: () => { start({ names: N10, giver: 'Mít' }); bc(); A('Nam', { type: 'place', i: near(1, 1) }); bots(); tick(); fresh(30000); done(); },
    // the beat after the guess clock ran out (Nam never placed): "Hết giờ!"
    bmtimeout: () => { start({ giver: 'Linh' }); bc(); bots(['Nam']); tick(); S.bm.beatEnd = later(60000); done(); },
    bmmaxguess2: () => { start({ names: N10, giver: 'Mít' }); bc(); bots(); tick(); bc(); bots(['Nam', 'Na', 'Lộc']); fresh(30000); done(); },
    bmmaxreveal: () => { start({ names: N10, giver: 'Mít' }); bc(); bots(); tick(); bc(); bots(); done(); tick(); S.bm.stageAt = Date.now() - 7000; S.bm.deadline = later(60000); },
    bmmin: () => { start({ names: N3, giver: 'Erik' }); bc(); fresh(40000); done(); },
    bmend: () => toEnd(),
    bmend10: () => toEnd(N10),
    bmend3: () => toEnd(N3),
    // the recording: a fresh game, Nam + 3 bots, one cue turn each
    bmrec: () => { start({ names: ['Nam', 'Mít', 'Erik', 'Linh'], seed: 21, opts: { turns: 1, cueSec: 60, guessSec: 45 } }); done(); }
  };
});
