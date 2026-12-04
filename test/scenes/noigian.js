/* Nội Gián harness rigs. 7 players by default: Nam Mít Erik Linh Huy Thu Út (seat order); the nội gián are Erik, Thu, Út
   (Nam is Nghĩa Quân unless the scene says otherwise). Every state is reached with real engine moves. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const N7 = ['Nam', 'Mít', 'Erik', 'Linh', 'Huy', 'Thu', 'Út'];
  const N10 = N7.concat(['Khang', 'Lộc', 'Na']);
  const N5 = ['Nam', 'Mít', 'Erik', 'Linh', 'Huy'];
  const MOLES = { 5: ['Erik', 'Huy'], 7: ['Erik', 'Thu', 'Út'], 10: ['Erik', 'Thu', 'Út', 'Lộc'] };
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('ng scene:', n, JSON.stringify(m), e); };
  function start(o) {
    o = o || {}; const names = o.names || N7;
    Math.random = seeded(o.seed || 7); S.gameId = 'noigian'; claimAll(names); S.ngOpts = Object.assign({ letter: 1, talkSec: 0, voteSec: 0 }, o.opts || {}); Gm.start(S);
    const moles = (o.moles || MOLES[names.length] || MOLES[7]).slice();
    if (o.namMole) { moles[moles.length - 1] = 'Nam'; }
    names.forEach(n => { S.ng.roles[n] = moles.indexOf(n) >= 0 ? 'ng' : 'nq'; });
    if (o.deal) { S.events = []; return; }
    names.forEach(n => A(n, { type: 'ready' }));
  }
  const ix = n => S.players.findIndex(p => p.name === n);
  const lead = n => { S.ng.lead = ix(n); };
  const tick = () => Gm.tick(S, S.ng.deadline);
  function pick(by, team) { lead(by); team.forEach(n => A(by, { type: 'pick', who: n })); }
  function propose(by, team) { pick(by, team); A(by, { type: 'propose' }); }
  function vote(yesList) { S.players.forEach(p => { if (!(p.name in S.ng.votes)) A(p.name, { type: 'vote', yes: yesList === true || (yesList && yesList.indexOf(p.name) >= 0) }); }); }
  // a whole phi vụ: team goes, plays (Phá from the listed nội gián), cards flip, the game moves on
  // nays: who votes Không on the team that goes (it still passes)
  const voteNo = nays => vote(S.players.map(p => p.name).filter(n => nays.indexOf(n) < 0));
  function run(by, team, pha, rejectFirst, nays) {
    if (rejectFirst) { propose(by, team); vote(['Mít', 'Erik']); tick(); by = S.players[S.ng.lead].name; }
    propose(by, team); voteNo(nays || []); tick(); team.forEach(n => A(n, { type: 'play', card: (pha || []).indexOf(n) >= 0 ? 'p' : 't' })); tick();
  }
  const done = () => { S.events = []; };
  // halfway: phi vụ 1 Thành, phi vụ 2 failed (Erik broke it), Mật Thư read by Linh (Erik)
  function half(o) {
    start(o);
    run('Mít', ['Mít', 'Nam'], [], true, ['Út']);
    run('Linh', ['Linh', 'Erik', 'Huy'], ['Erik'], false, ['Mít', 'Thu']);
    if (S.ng.stage === 'letter') { A(S.ng.letterBy, { type: 'read', who: 'Erik' }); tick(); }
  }
  // the game to the end: Nghĩa Quân win 3–1, or Nội Gián win 3–1
  function toEnd(ngWins) {
    half();
    if (ngWins) { run('Huy', ['Huy', 'Thu', 'Nam'], ['Thu']); if (S.ng.stage === 'letter') { A(S.ng.letterBy, { type: 'read', who: 'Mít' }); tick(); }
      run('Út', ['Út', 'Erik', 'Linh', 'Nam'], ['Út', 'Erik'], true); }
    else { run('Huy', ['Huy', 'Linh', 'Nam'], [], false, ['Thu', 'Erik']); if (S.ng.stage === 'letter') { A(S.ng.letterBy, { type: 'read', who: 'Linh' }); tick(); }
      run('Út', ['Út', 'Mít', 'Linh', 'Nam'], ['Út'], true); }
    F.lobbyIn = 26000; done();
  }
  return {
    nglobby: () => { S.gameId = 'noigian'; claimAll(N7); S.events = []; },
    nglobby10: () => { S.gameId = 'noigian'; claimAll(N10); S.ngOpts = { letter: 1, talkSec: 60, voteSec: 30 }; S.events = []; },
    ngdeal: () => { start({ deal: 1 }); ['Mít', 'Linh', 'Thu'].forEach(n => A(n, { type: 'ready' })); done(); },
    ngdealmole: () => { start({ deal: 1, namMole: 1 }); ['Mít', 'Linh'].forEach(n => A(n, { type: 'ready' })); done(); },
    ngdealready: () => { start({ deal: 1 }); ['Nam', 'Mít', 'Linh', 'Thu', 'Huy'].forEach(n => A(n, { type: 'ready' })); done(); },
    ngteamme: () => { start({ opts: { talkSec: 60 } }); S.ng.lead = 0; S.ng.deadline = later(42000); pick('Nam', ['Nam']); done(); },
    ngteamfull: () => { start({ opts: { talkSec: 60 } }); S.ng.deadline = later(31000); pick('Nam', ['Nam', 'Linh']); done(); },
    ngteamwait: () => { start(); pick('Mít', ['Mít', 'Huy']); done(); },
    ngvote: () => { start({ opts: { voteSec: 30 } }); propose('Mít', ['Mít', 'Nam']); S.ng.deadline = later(22000); ['Linh', 'Thu', 'Út'].forEach(n => A(n, { type: 'vote', yes: true })); done(); },
    ngvoted: () => { start({ opts: { voteSec: 30 } }); propose('Mít', ['Mít', 'Nam']); S.ng.deadline = later(19000); ['Nam', 'Linh', 'Thu', 'Út', 'Huy'].forEach((n, i) => A(n, { type: 'vote', yes: i !== 2 })); done(); },
    ngreveal: () => { start(); propose('Mít', ['Mít', 'Nam']); done(); vote(['Nam', 'Mít', 'Linh', 'Huy', 'Út']); S.ng.deadline = later(60000); },
    ngrevealno: () => { start(); S.ng.rejects = 2; propose('Erik', ['Erik', 'Thu']); done(); vote(['Erik', 'Thu', 'Út']); S.ng.deadline = later(60000); },
    ngreject5: () => { start(); ['Mít', 'Erik', 'Linh', 'Huy'].forEach(n => { propose(n, [n, 'Thu']); vote(['Thu']); tick(); }); propose('Thu', ['Thu', 'Út']); done(); vote(['Thu', 'Út', 'Erik']); S.ng.deadline = later(60000); },
    ngmission: () => { start(); propose('Mít', ['Mít', 'Nam']); vote(true); tick(); done(); },
    ngmissionclock: () => { start({ opts: { voteSec: 30 } }); propose('Mít', ['Mít', 'Nam']); vote(true); tick(); S.ng.deadline = later(19000); A('Mít', { type: 'play', card: 't' }); done(); },
    ngmissionmole: () => { start({ namMole: 1 }); propose('Mít', ['Mít', 'Nam']); vote(true); tick(); done(); },
    ngmissionwait: () => { start(); propose('Mít', ['Mít', 'Erik']); vote(true); tick(); A('Mít', { type: 'play', card: 't' }); done(); },
    ngplayed: () => { half(); propose('Huy', ['Huy', 'Nam', 'Thu']); vote(true); tick(); A('Nam', { type: 'play', card: 't' }); done(); },
    // the cards turning over (flipAt pushed back so the shot lands mid-way / at the end)
    ngflip: () => { half(); propose('Huy', ['Huy', 'Nam', 'Thu']); vote(true); tick(); done(); ['Huy', 'Nam'].forEach(n => A(n, { type: 'play', card: 't' })); A('Thu', { type: 'play', card: 'p' }); S.ng.deadline = later(60000); },
    ngflipmid: () => { half(); propose('Huy', ['Huy', 'Nam', 'Thu']); vote(true); tick(); done(); ['Huy', 'Nam'].forEach(n => A(n, { type: 'play', card: 't' })); A('Thu', { type: 'play', card: 'p' }); S.ng.flipAt = Date.now() - 2700; S.ng.deadline = later(60000); },
    ngflipok: () => { start(); propose('Mít', ['Mít', 'Nam']); vote(true); tick(); done(); ['Mít', 'Nam'].forEach(n => A(n, { type: 'play', card: 't' })); S.ng.flipAt = Date.now() - 4300; S.ng.deadline = later(60000); },
    ngflipfail: () => { half(); propose('Huy', ['Huy', 'Nam', 'Thu']); vote(true); tick(); done(); ['Huy', 'Nam'].forEach(n => A(n, { type: 'play', card: 't' })); A('Thu', { type: 'play', card: 'p' }); S.ng.flipAt = Date.now() - 5600; S.ng.deadline = later(60000); },
    ngflip4: () => { half(); run('Huy', ['Huy', 'Linh', 'Nam'], []); if (S.ng.stage === 'letter') { A(S.ng.letterBy, { type: 'read', who: 'Mít' }); tick(); }
      propose('Út', ['Út', 'Erik', 'Linh', 'Nam']); vote(true); tick(); done(); ['Út', 'Linh', 'Nam'].forEach(n => A(n, { type: 'play', card: 't' })); A('Erik', { type: 'play', card: 'p' }); S.ng.flipAt = Date.now() - 6400; S.ng.deadline = later(60000); },
    ngmid: () => { half(); S.ng.lead = ix('Huy'); pick('Huy', ['Huy']); done(); },
    ngmidme: () => { half(); S.ng.lead = ix('Nam'); pick('Nam', ['Nam', 'Mít']); done(); },
    // Mật Thư: after phi vụ 2 the next Chỉ Huy (Nam here) reads one player
    ngletter: () => { start(); run('Mít', ['Mít', 'Nam'], []); lead('Út'); run('Út', ['Út', 'Linh', 'Huy'], ['Út']); S.ng.deadline = later(38000); done(); },
    ngletterpick: () => { start(); run('Mít', ['Mít', 'Nam'], []); lead('Út'); run('Út', ['Út', 'Linh', 'Huy'], ['Út']); S.ng.deadline = later(36000); done(); },
    ngletterread: () => { start(); run('Mít', ['Mít', 'Nam'], []); lead('Út'); run('Út', ['Út', 'Linh', 'Huy'], ['Út']); A('Nam', { type: 'read', who: 'Út' }); S.ng.deadline = later(60000); done(); },
    ngletterwait: () => { start(); run('Mít', ['Mít', 'Nam'], []); lead('Nam'); run('Nam', ['Nam', 'Linh', 'Huy'], []); S.ng.deadline = later(40000); done(); },
    ngend: () => { toEnd(false); },
    ngendng: () => { toEnd(true); },
    ngendreject: () => { start(); ['Mít', 'Erik', 'Linh', 'Huy', 'Thu'].forEach(n => { propose(n, [n, n === 'Thu' ? 'Út' : 'Thu']); vote(['Thu']); tick(); }); F.lobbyIn = 26000; done(); },
    ngmax: () => { start({ names: N10, opts: { voteSec: 30 } }); propose('Mít', ['Mít', 'Nam', 'Lộc']); S.ng.deadline = later(24000); ['Linh', 'Thu', 'Út', 'Khang', 'Na'].forEach(n => A(n, { type: 'vote', yes: true })); done(); },
    ngmaxreveal: () => { start({ names: N10 }); propose('Mít', ['Mít', 'Nam', 'Lộc']); done(); vote(['Mít', 'Nam', 'Linh', 'Huy', 'Khang', 'Lộc']); S.ng.deadline = later(60000); },
    ngmaxend: () => { start({ names: N10 }); run('Mít', ['Mít', 'Nam', 'Linh'], []); run('Erik', ['Erik', 'Huy', 'Khang', 'Na'], ['Erik']); if (S.ng.stage === 'letter') { A(S.ng.letterBy, { type: 'read', who: 'Lộc' }); tick(); }
      run('Linh', ['Linh', 'Nam', 'Mít', 'Khang'], []); if (S.ng.stage === 'letter') { A(S.ng.letterBy, { type: 'read', who: 'Út' }); tick(); }
      propose('Huy', ['Huy', 'Nam', 'Mít', 'Linh', 'Khang']); vote(['Nam', 'Mít', 'Erik']); tick();
      run('Thu', ['Thu', 'Nam', 'Mít', 'Linh', 'Khang'], [], false, ['Erik', 'Út', 'Lộc', 'Na']); F.lobbyIn = 26000; done(); },
    // 10 players, phi vụ 4: a 5-person team went with 4 ✗ voters (the history strip and the log at their widest)
    ngmaxhist: () => { start({ names: N10 }); run('Mít', ['Mít', 'Nam', 'Linh'], [], false, ['Erik', 'Thu']); run('Erik', ['Erik', 'Huy', 'Khang', 'Na'], ['Erik'], true, ['Nam', 'Linh', 'Lộc']);
      if (S.ng.stage === 'letter') { A(S.ng.letterBy, { type: 'read', who: 'Lộc' }); tick(); }
      run('Linh', ['Linh', 'Nam', 'Mít', 'Khang'], [], false, ['Thu', 'Út']); if (S.ng.stage === 'letter') { A(S.ng.letterBy, { type: 'read', who: 'Út' }); tick(); }
      propose('Huy', ['Huy', 'Nam', 'Mít', 'Linh', 'Khang']); voteNo(['Erik', 'Thu', 'Út', 'Lộc']); tick(); A('Mít', { type: 'play', card: 't' }); done(); },
    ngmin: () => { start({ names: N5 }); propose('Linh', ['Linh', 'Nam']); vote(true); tick(); done(); },
    // the recording: a fresh 7-player game; every seat (Nam too) is played by botMove at a human pace, clocks run
    ngrec: () => {
      start({ deal: 1, opts: { letter: 1, talkSec: 60, voteSec: 30 } }); done();
      let busy = 0, key = '', at = 0;
      const GAP = { deal: 2200, team: 1500, vote: 2600, mission: 2600, letter: 2600 };
      setInterval(() => {
        try {
          if (S.phase !== 'play' || !S.ng) return;
          const now = Date.now(), g = S.ng;
          if (g.deadline && now >= g.deadline) { if (Gm.tick(S, now)) F.broadcast(); return; }
          const k = g.stage + '|' + g.mission + '|' + g.props.length + '|' + (g.letterRead || ''); if (k !== key) { key = k; at = now; }
          if (now < busy || now - at < (GAP[g.stage] || 99999)) return;
          for (const n of Gm.needed(S)) { const m = Gm.botMove(S, n); if (m) { F.act(n, m); busy = now + (g.stage === 'team' ? 700 : 450); return; } }
        } catch (e) { window.__ngErr = String(e && e.stack || e); }
      }, 250);
    }
  };
});
