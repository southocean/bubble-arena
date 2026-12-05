/* Nhanh Mắt harness rigs. 4 players by default: Nam Mít Erik Linh (seat order). Every state is reached with real engine
   moves: the bots race on a virtual clock (their planned reactions, their wrong taps) until the moment, then every
   timestamp is shifted so the moment is "now". Beats hold still (no ?live), so a shot can wait for an animation.
   window.__nmTap(true|false) taps Nam's real symbol on the phone (the right one or a wrong one) for the live moments. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const NM = () => window.NhanhMat;
  const N4 = ['Nam', 'Mít', 'Erik', 'Linh'];
  const N8 = N4.concat(['Huy', 'Thu', 'Út', 'Khang']);
  let t = 0;
  const A = (n, m) => { const e = Gm.act(S, n, m, t); if (e) console.warn('nm scene:', n, JSON.stringify(m), e); };
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 7); S.gameId = 'nhanhmat'; claimAll(o.names || N4);
    S.nmOpts = { mode: o.mode || 'gom' }; Gm.start(S);
    t = Date.now() - 600000; S.nm.stageAt = t; S.nm.deadline = t + NM().COUNT_MS;
    if (!o.count) { t = S.nm.deadline; Gm.tick(S, t); }
  }
  const g = () => S.nm;
  const top = n => { const p = g().piles[n]; return p[p.length - 1]; };
  const match = n => NM().shared(top(n), g().centre)[0];
  // one step of the race on the virtual clock: bots tap when their planned moment comes (in arrival order)
  function step(noNam) {
    if (S.phase !== 'play') return;
    if (g().stage !== 'race') { t = Math.max(t, g().deadline); Gm.tick(S, t); return; }
    t += 50; const at = n => (g().plan[n] || { at: 9e15 }).at;
    for (const n of Gm.needed(S).slice().sort((a, b) => at(a) - at(b))) { if (noNam && n === 'Nam') continue; const m = NM().botMove(S, n, t); if (m) { A(n, m); if (g().stage !== 'race') break; } }
  }
  // race until k cards have been won and a fresh card is up
  function until(k, noNam) { let i = 0; while (i++ < 40000 && S.phase === 'play' && !(g().wins.length >= k && g().stage === 'race')) step(noNam); }
  function toEnd() { let i = 0; while (i++ < 60000 && S.phase === 'play') step(); F.lobbyIn = 26000; }
  // the moment becomes now: every stored time moves by the same amount, so the card in play went up `ago` ms ago
  function anchor(ago) {
    const now = Date.now(), d = now - (ago || 0) - t, G = g();
    ['flipAt', 'stageAt', 'deadline'].forEach(k => { if (G[k]) G[k] += d; });
    Object.keys(G.frozen).forEach(n => { G.frozen[n] += d; });
    Object.keys(G.plan).forEach(n => { G.plan[n].at += d; });
    t = now;
  }
  // somebody wins the card in play right now (Nam or a bot)
  function winBy(n) { A(n, { type: 'tap', sym: match(n), c: g().centre, t: top(n) }); }
  function missBy(n) { const k = NM().DECK[top(n)].find(x => x !== match(n)); A(n, { type: 'tap', sym: k, c: g().centre, t: top(n) }); }
  // a beat starts when the page has drawn (a scene is built before the page loads): its clock begins `ms` from now
  const late = () => { g().stageAt = Date.now() + 1e8; };
  // the beat's animations were drawn waiting (a huge delay); a changed delay does not restart a CSS animation, so the
  // animated cards are dropped first and drawn afresh, as they are in a real game when the beat begins
  window.__nmGo = () => { g().stageAt = Date.now(); document.querySelectorAll('.nm-ccard, .nm-mycard').forEach(e => e.remove()); F.broadcast(); };
  // freeze every running animation at `ms` into the beat, so a shot shows that frame however late it is taken
  window.__nmAt = ms => { document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = ms; } catch (e) {} }); };
  // hold only the freeze marks still (the 1 s drain), so a late shot still shows them
  window.__nmFz = () => { document.querySelectorAll('.nm-freeze, .nm-freeze *, .nm-seat, .nm-seat *').forEach(e => e.getAnimations().forEach(a => { a.pause(); a.currentTime = 0; })); };
  // the 3·2·1 drawn afresh from its first moment (then __nmAt(ms) holds a digit), however late the page came up
  window.__nmCount = () => { document.querySelectorAll('.nm-count').forEach(e => e.remove()); window.__nmGo(); };
  // keep the win burst and the +1 pop on the page (their removal timers would beat a late shot)
  window.__nmKeep = () => { const rm = Element.prototype.remove; Element.prototype.remove = function () { if (this.classList && (this.classList.contains('nm-burst') || this.classList.contains('nm-pop'))) return; return rm.call(this); }; };
  const hold = () => { if (g().stage === 'race') Object.keys(g().plan).forEach(n => { g().plan[n].at = Date.now() + 600000; }); else g().deadline = later(600000); };
  const done = () => { S.events = []; };
  window.__nmTap = right => {
    const v = g(), k = right ? match('Nam') : NM().DECK[top('Nam')].find(x => x !== match('Nam'));
    const el = document.querySelector('.pk-ph.nm .nm-mycard [data-nm-sym="' + k + '"]');
    if (el) el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    else F.act('Nam', { type: 'tap', sym: k, c: v.centre, t: top('Nam') });
  };
  return {
    nmlobby: () => { S.gameId = 'nhanhmat'; claimAll(N4); S.events = []; },
    nmlobbyxa: () => { S.gameId = 'nhanhmat'; claimAll(N8); S.nmOpts = { mode: 'xa' }; S.events = []; },
    // 3 · 2 · 1 (the count started a moment ago)
    nmcount: () => { start({ count: 1 }); anchor(); g().stageAt = Date.now() - 200; g().deadline = later(60000); done(); },
    // mid-game, a fresh card up; Nam to find the match
    nmrace: () => { start(); until(7, true); anchor(1500); hold(); done(); },
    nmrace2: () => { start({ names: ['Nam', 'Mít'], seed: 3 }); until(9, true); anchor(1200); hold(); done(); },
    nmrace8: () => { start({ names: N8, seed: 5 }); until(6, true); anchor(1300); hold(); done(); },
    // Nam just won (the centre card on its way down into Nam's hand)
    nmwonme: () => { start(); until(6, true); anchor(1800); winBy('Nam'); late(); hold(); done(); },
    // Linh beat everyone to it: the card flies to Linh, Nam's card shows where the match was
    nmwonother: () => { start(); until(6, true); anchor(2100); winBy('Linh'); late(); hold(); done(); },
    // Nam tapped wrong: frozen (the freeze is 300 ms old)
    nmfrozen: () => { start(); until(5, true); anchor(1300); t = Date.now() - 300; missBy('Nam'); hold(); done(); },
    // two others frozen at once
    nmfrozenothers: () => { start({ names: N8, seed: 9 }); until(4, true); anchor(1000); t = Date.now() - 200; missBy('Erik'); missBy('Thu'); hold(); done(); },
    // Xả bài
    nmxa: () => { start({ mode: 'xa', seed: 4 }); until(8, true); anchor(1400); hold(); done(); },
    nmxawon: () => { start({ mode: 'xa', seed: 4 }); until(8, true); anchor(1900); winBy('Erik'); late(); hold(); done(); },
    nmxawonme: () => { start({ mode: 'xa', seed: 4 }); until(8, true); anchor(1600); winBy('Nam'); late(); hold(); done(); },
    nmxa8: () => { start({ mode: 'xa', names: N8, seed: 6 }); until(5, true); anchor(1100); hold(); done(); },
    // live: a fresh race to tap in (bots hold still)
    nmlive: () => { start(); until(4, true); anchor(1000); hold(); done(); },
    nmlivexa: () => { start({ mode: 'xa', seed: 4 }); until(5, true); anchor(1000); hold(); done(); },
    // the last card of the pile: the winning card lands before the end
    nmlast: () => { start(); while (S.phase === 'play' && !(g().stage === 'race' && g().deck.length === 0)) step(true); anchor(1500); winBy('Nam'); late(); hold(); done(); },
    nmend: () => { start({ seed: 12 }); toEnd(); done(); },
    nmendlose: () => { start({ seed: 13 }); let i = 0; while (i++ < 60000 && S.phase === 'play') step(true); F.lobbyIn = 26000; done(); },
    nmendxa: () => { start({ mode: 'xa', seed: 14 }); toEnd(); done(); },
    nmend8: () => { start({ names: N8, seed: 15 }); toEnd(); done(); },
    nmend2: () => { start({ names: ['Nam', 'Mít'], seed: 16 }); toEnd(); done(); },
    // the recording: a fresh game, Nam + 3 bots; record.mjs GEN_AUTO plays every seat (Nam by real taps)
    nmrec: () => { Math.random = seeded(21); S.gameId = 'nhanhmat'; claimAll(N4); S.nmOpts = { mode: 'gom' }; Gm.start(S); done(); }
  };
});
