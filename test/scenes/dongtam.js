/* Đồng Tâm harness rigs. 4 players by default: Nam Mít Erik Linh (seat order). Every state is reached with real engine
   moves: every seat (Nam too) touches in and lays its cards at its planned moment on a virtual clock until the moment,
   then every timestamp is shifted so the moment is "now" and the clocks hold still (no ?live).
   window.__dtGo() restarts the moment's entrance from zero (a beat drawn before the page loaded), window.__dtAt(ms)
   freezes every animation at ms, so a late shot shows that frame. dtrec is the recording (record.mjs GEN_AUTO). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const DT = () => window.DongTam;
  const N4 = ['Nam', 'Mít', 'Erik', 'Linh'];
  let t = 0;
  const g = () => S.dt;
  const A = (n, m) => { const e = Gm.act(S, n, m, t); if (e) console.warn('dt scene:', n, JSON.stringify(m), e); };
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 7); S.gameId = 'dongtam'; claimAll(o.names || N4);
    S.dtOpts = { run: o.run || 'short' }; Gm.start(S); t = Date.now();
  }
  // one step on the virtual clock: the earliest stage clock or planned move happens
  function step(skip) {
    if (S.phase !== 'play') return false;
    const G = g(), cand = [];
    if (G.deadline) cand.push({ at: G.deadline });
    S.players.forEach(p => { if (skip && skip(p.name)) return; const pl = G.plan[p.name]; if (pl) cand.push({ at: pl.at, n: p.name }); });
    if (!cand.length) { if (G.stage === 'play') { S.players.forEach(p => { if (G.hands[p.name].length && !(skip && skip(p.name))) DT().botMove(S, p.name, t); }); if (!Object.keys(G.plan).length) return false; return true; } return false; }
    cand.sort((a, b) => a.at - b.at); const c = cand[0]; t = Math.max(t, c.at);
    if (!c.n) { Gm.tick(S, t); return true; }
    const m = DT().botMove(S, c.n, t); if (m) A(c.n, m); else delete G.plan[c.n];
    return true;
  }
  function until(f, skip) { let i = 0; while (i++ < 20000 && S.phase === 'play' && !f()) if (!step(skip)) break; }
  // the moment becomes now (ago ms into it); the clocks and plans hold still
  function anchor(ago) {
    const now = Date.now(), d = now - (ago || 0) - t, G = g();
    ['stageAt', 'deadline', 'lastAt'].forEach(k => { if (G[k]) G[k] += d; });
    Object.keys(G.plan).forEach(n => { G.plan[n].at += d; });
    t = now - (ago || 0);
  }
  // the planned moves wait; the stage clock keeps its anchored value (nothing ticks without ?live), so it reads true
  const hold = () => { const G = g(); Object.keys(G.plan).forEach(n => { G.plan[n].at = later(600000); }); };
  const done = () => { S.events = []; };
  const toEnd = (skip) => { until(() => false, skip); F.lobbyIn = 26000; };
  window.__dtGo = () => { if (g()) g().stageAt = Date.now(); if (window.DongTamUI && window.DongTamUI._forget) window.DongTamUI._forget(); document.querySelectorAll('.dt-mo').forEach(e => e.remove()); F.broadcast(); };
  window.__dtAt = ms => { document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = ms; } catch (e) {} }); };
  // a fresh game with the hands set by hand (for exact moments)
  const hands = h => { Object.keys(h).forEach(n => { g().hands[n] = h[n].slice(); }); };
  // is n's lowest card the lowest held at the table?
  const lowest = n => { const G = g(), m = G.hands[n][0]; return Object.keys(G.hands).every(k => k === n || !G.hands[k].length || G.hands[k][0] > m); };
  // run until a level's play with a condition (seats lay their cards at the planned moments)
  const playAt = (lv, f) => until(() => g().stage === 'play' && g().level >= lv && (!f || f()));
  const end = (seedFrom, win, o) => { for (let sd = seedFrom; sd < seedFrom + 60; sd++) { start(Object.assign({ seed: sd }, o || {})); toEnd(); if (g().win === win) break; } done(); };
  return {
    dtlobby: () => { S.gameId = 'dongtam'; claimAll(N4); S.events = []; },
    dtlobby2: () => { S.gameId = 'dongtam'; claimAll(['Nam', 'Mít']); S.dtOpts = { run: 'full' }; S.events = []; },
    // màn 1: Mít and Linh have touched in, Nam not yet
    dtsync: () => { start(); A('Mít', { type: 'ready' }); A('Linh', { type: 'ready' }); anchor(1500); hold(); done(); },
    // màn 3 (a chuông is won by clearing it): Nam touched in, waiting for Erik
    dtsync3: () => { start({ seed: 3 }); until(() => g().stage === 'sync' && g().level === 3); ['Nam', 'Mít', 'Linh'].forEach(n => A(n, { type: 'ready' })); anchor(2500); hold(); done(); },
    dtcount: () => { start(); ['Nam', 'Mít', 'Erik', 'Linh'].forEach(n => A(n, { type: 'ready' })); anchor(80); hold(); done(); },
    // mid-màn: three cards on the lake, Nam still holding several, and his lowest is the lowest on the table (dt08 lays it cleanly)
    // play after a crack and a chuông: the "Ra hồ" chip holds the cards thrown out, with whose
    dtplayout: () => { start({ seed: 5 }); playAt(4, () => g().pile.length >= 3 && g().top > 12); anchor(2000); hold(); const used = new Set(g().pile.map(p => p.c)), who = ['Nam', 'Linh', 'Mít', 'Erik'];
      g().out = []; for (let c = 1; c < g().top && g().out.length < 5; c++) if (!used.has(c)) g().out.push({ c, by: who[g().out.length % 4], why: g().out.length < 3 ? 'fail' : 'calm' }); done(); },
    dtplay: () => { start({ seed: 5 }); playAt(4, () => g().pile.length >= 3 && g().hands.Nam.length >= 2 && g().hands.Nam[0] - g().top > 6 && lowest('Nam')); anchor(2000); hold(); done(); },
    // Nam's card is close to the pile: the spirit sweats, the card glows pink
    dtplayhot: () => { start({ seed: 8 }); playAt(3, () => g().pile.length >= 2 && g().hands.Nam.length >= 1 && g().hands.Nam[0] - g().top <= 3); anchor(1200); hold(); done(); },
    // 2 players, màn 9 of 12: big hands
    dtplay2: () => { start({ names: ['Nam', 'Mít'], run: 'full', seed: 4 }); playAt(9, () => g().pile.length >= 2 && g().hands.Nam.length >= 6); anchor(1500); hold(); done(); },
    dtplay3: () => { start({ names: ['Nam', 'Mít', 'Erik'], seed: 6 }); playAt(4, () => g().pile.length >= 4 && g().out.length >= 1 && g().hands.Nam.length >= 1); anchor(1500); hold(); done(); },
    // Nam is out of cards; the others still hold some
    dtempty: () => { start({ seed: 11 }); playAt(3, () => g().pile.length >= 2 && g().hands.Nam.length >= 1 && Object.keys(g().hands).filter(n => n !== 'Nam' && g().hands[n].length).length >= 2);
      const G = g(), give = G.hands.Nam.splice(0); const to = Object.keys(G.hands).find(n => n !== 'Nam' && G.hands[n].length); G.hands[to] = G.hands[to].concat(give).sort((a, b) => a - b);
      anchor(1500); hold(); done(); },
    // a long silence: the AFK badge shows
    dtidle: () => { start({ seed: 5 }); playAt(3, () => g().pile.length >= 1 && g().hands.Nam.length >= 1); anchor(32000); hold(); g().lastAt = Date.now() - 32000; done(); },
    // the crack: Erik lays 58 while Nam holds 41 and Linh 52
    dtfail: () => { start({ seed: 5 }); playAt(4, () => g().pile.length >= 2); anchor(0); const tp = g().top;
      hands({ Nam: [tp + 9, tp + 40], 'Mít': [tp + 31], Erik: [tp + 26, tp + 48], Linh: [tp + 20] }); g().plan = {}; t = Date.now(); A('Erik', { type: 'play' }); g().deadline = later(600000); done(); },
    // a big crack: Erik lays 70 over four lower cards (Nam's two, Mít's, Linh's)
    dtfail4: () => { start({ seed: 5 }); playAt(4, () => g().pile.length >= 2); anchor(0); const tp = g().top;
      hands({ Nam: [tp + 6, tp + 21, tp + 60], 'Mít': [tp + 14], Erik: [tp + 33, tp + 50], Linh: [tp + 27, tp + 55] }); g().plan = {}; t = Date.now(); A('Erik', { type: 'play' }); g().deadline = later(600000); done(); },
    // a huge crack: Erik lays 40 over six lower cards (Nam's three, Mít's, Linh's two)
    dtfail6: () => { start({ seed: 5 }); playAt(4, () => g().pile.length >= 2); anchor(0); const tp = g().top;
      hands({ Nam: [tp + 4, tp + 12, tp + 19, tp + 70], 'Mít': [tp + 8, tp + 66], Erik: [tp + 40, tp + 75], Linh: [tp + 16, tp + 30, tp + 80] }); g().plan = {}; t = Date.now(); A('Erik', { type: 'play' }); g().deadline = later(600000); done(); },
    dtfailme: () => { start({ seed: 5 }); playAt(4, () => g().pile.length >= 2); anchor(0); const tp = g().top;
      hands({ Nam: [tp + 15, tp + 40], 'Mít': [tp + 12], Erik: [tp + 26], Linh: [tp + 33] }); g().plan = {}; t = Date.now(); A('Nam', { type: 'play' }); g().deadline = later(600000); done(); },
    // the last sen: lose it
    dtfaillast: () => { start({ seed: 5 }); playAt(4, () => g().pile.length >= 1); anchor(0); g().lives = 1; const tp = g().top;
      hands({ Nam: [tp + 7], 'Mít': [tp + 30], Erik: [tp + 12], Linh: [tp + 45] }); g().plan = {}; t = Date.now(); A('Mít', { type: 'play' }); g().deadline = later(600000); done(); },
    // Erik struck the chuông; Mít agreed; Nam to answer
    dtvote: () => { start({ seed: 5 }); g().calm = 2; playAt(4, () => g().pile.length >= 1); anchor(0); t = Date.now(); A('Erik', { type: 'calm' }); g().plan = {}; t = Date.now(); A('Mít', { type: 'vote', yes: true }); anchor(1500); hold(); done(); },
    // the vote clock nearly out: Thôi carries the ring (at zero the chuông is called off)
    dtvotelate: () => { start({ seed: 5 }); g().calm = 2; playAt(4, () => g().pile.length >= 1); anchor(0); t = Date.now(); A('Erik', { type: 'calm' }); g().plan = {}; t = Date.now(); A('Linh', { type: 'vote', yes: true }); anchor(8200); Object.keys(g().plan).forEach(n => { g().plan[n].at = later(600000); }); done(); },
    // everyone agreed: the 4/4 beat before the cards turn up
    dtagreed: () => { start({ seed: 5 }); playAt(4, () => g().pile.length >= 1); anchor(0); t = Date.now(); A('Erik', { type: 'calm' }); g().plan = {}; ['Nam', 'Mít', 'Linh'].forEach(n => A(n, { type: 'vote', yes: true })); anchor(300); hold(); done(); },
    dtvoteme: () => { start({ seed: 5 }); playAt(4, () => g().pile.length >= 1); anchor(0); t = Date.now(); A('Nam', { type: 'calm' }); g().plan = {}; A('Linh', { type: 'vote', yes: true }); anchor(1500); hold(); done(); },
    // everyone agreed: the lowest cards turn up
    dtcalm: () => { start({ seed: 5 }); playAt(4, () => g().pile.length >= 1); anchor(0); t = Date.now(); A('Erik', { type: 'calm' }); g().plan = {}; ['Nam', 'Mít', 'Linh'].forEach(n => A(n, { type: 'vote', yes: true })); t = g().deadline; Gm.tick(S, t); g().deadline = later(600000); done(); },
    // a perfect màn 3 clears: lanterns and +1 sen
    dtclear: () => { start({ seed: 5 }); until(() => g().stage === 'play' && g().level === 3); anchor(0); g().perfect = true; const tp = g().top;
      Object.keys(g().hands).forEach(n => { g().hands[n] = []; }); g().hands.Linh = [tp + 5]; g().plan = {}; t = Date.now(); A('Linh', { type: 'play' }); g().deadline = later(600000); done(); },
    // a màn cleared after a crack (no lanterns), +1 chuông
    dtclearok: () => { start({ seed: 5 }); until(() => g().stage === 'play' && g().level === 2); anchor(0); g().perfect = false; const tp = g().top;
      Object.keys(g().hands).forEach(n => { g().hands[n] = []; }); g().hands.Nam = [tp + 3]; g().plan = {}; t = Date.now(); A('Nam', { type: 'play' }); g().deadline = later(600000); done(); },
    dtend: () => end(21, true),
    dtendlose: () => end(31, false),
    dtend2: () => end(41, true, { names: ['Nam', 'Mít'], run: 'full' }),
    dtend2lose: () => end(51, false, { names: ['Nam', 'Mít'], run: 'full' }),
    dtend3: () => end(61, true, { names: ['Nam', 'Mít', 'Erik'] }),
    // the recording: a fresh game, Nam + 3 bots; record.mjs GEN_AUTO plays every seat (Nam by real taps)
    dtrec: () => { Math.random = seeded(23); S.gameId = 'dongtam'; claimAll(N4); S.dtOpts = { run: 'short' }; Gm.start(S); done(); }
  };
});
