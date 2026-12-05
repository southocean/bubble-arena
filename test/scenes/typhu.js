/* Tỷ Phú harness rigs. 4 players by default: Nam Mít Erik Linh (seat order). Every state is reached with real engine
   moves on a virtual clock: every seat (Nam too) plays the bot's move until the moment; the dice can be set for one roll
   (rollTo: the player stands so the roll lands on a chosen space). dress() deals a lived-in board. Then every timestamp
   is shifted so the moment is "ago" ms old and the clocks hold still (no ?live).
   window.__tpGo() restarts the moment's entrance from zero, window.__tpAt(ms) freezes every animation at ms.
   tprec is the recording (record.mjs GEN_AUTO). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const TP = () => window.TyPhu;
  const N4 = ['Nam', 'Mít', 'Erik', 'Linh'], N6 = ['Nam', 'Mít', 'Erik', 'Linh', 'Tú', 'Hà'];
  let t = 0;
  const g = () => S.tp;
  const P = n => S.players.find(p => p.name === n);
  const cur = () => S.players[g().turn].name;
  const A = (n, m) => { const e = Gm.act(S, n, m, t); if (e) console.warn('tp scene:', n, JSON.stringify(m), e); return e; };
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 7); S.gameId = 'typhu'; claimAll(o.names || N4);
    S.tpOpts = { rounds: o.rounds != null ? o.rounds : 15, turnSec: o.turnSec != null ? o.turnSec : 20 }; Gm.start(S); t = Date.now();
    // who moves first (Nam unless asked); the later-seat bonus follows the real rule
    if (o.first !== false) {
      const G = g(), i = S.players.findIndex(p => p.name === (o.first || 'Nam'));
      if (i >= 0 && G.turn !== i) { G.turn = G.first = i; S.players.forEach((p, k) => { p.cash = 1500 + ((k - i + S.players.length) % S.players.length) * TP().LATE; }); }
    }
  }
  // one step: a beat ends, or the player to move makes the bot's move
  function step(skip) {
    const G = g(); if (S.phase !== 'play') return false;
    if (G.beat) { t = Math.max(t, G.beat.at); Gm.tick(S, t); return true; }
    const n = cur(); if (skip && skip(n)) return false;
    const m = TP().botMove(S, n); if (!m) return false;
    t += 900; A(n, m); return true;
  }
  function until(f, skip) { let i = 0; while (i++ < 20000 && S.phase === 'play' && !f()) if (!step(skip)) break; }
  const at = (n, st) => () => !g().beat && cur() === n && (!st || g().stage === st);
  // the next roll is a, b; the player stands so that it lands on pos
  function rollTo(n, pos, a, b) {
    a = a || 2; b = b || (a === 3 ? 4 : 3); const p = P(n); p.pos = (pos - a - b + 64) % 32;
    const q = [(a - 1) / 6 + 0.01, (b - 1) / 6 + 0.01], R = Math.random; Math.random = () => (q.length ? q.shift() : R());
    t += 900; A(n, { type: 'roll' }); Math.random = R;
  }
  // the moment becomes "ago" ms old
  function anchor(ago) {
    const now = Date.now(), d = now - (ago || 0) - t, G = g(); if (!G) return;
    ['rollAt', 'deadline', 't0', 'roundAt'].forEach(k => { if (G[k]) G[k] += d; });
    ['beat', 'last', 'note', 'card', 'dec', 'tally'].forEach(k => { if (G[k] && G[k].at) G[k].at += d; });
    t = now - (ago || 0);
  }
  const hold = () => { const G = g(); if (G && G.beat) G.beat.at = later(600000); };
  const done = () => { S.events = []; };
  // a lived-in board: streets owned with houses, cash spread, a hũ, round 6
  function dress(o) {
    o = o || {}; const G = g(), names = S.players.map(p => p.name);
    const deal = o.deal || { 1: 'Mít', 3: 'Mít', 5: 'Erik', 6: 'Erik', 7: 'Erik', 9: 'Nam', 10: 'Nam', 13: 'Linh', 15: 'Linh', 17: 'Mít', 19: 'Nam', 22: 'Erik', 25: 'Linh', 26: 'Linh', 31: 'Mít' };
    const lvl = o.lvl || { 5: 2, 6: 2, 7: 3, 9: 1, 25: 1, 26: 2, 17: 0, 31: 1 };
    Object.keys(deal).forEach(i => { if (names.indexOf(deal[i]) >= 0) { G.own[i] = deal[i]; G.lvl[i] = lvl[i] || 0; } });
    const cash = Object.assign({ Nam: 1180, 'Mít': 640, Erik: 410, Linh: 905, 'Tú': 760, 'Hà': 1320 }, o.cash || {});
    S.players.forEach(p => { if (cash[p.name] != null) p.cash = cash[p.name]; });
    const spots = { Nam: 2, 'Mít': 14, Erik: 21, Linh: 27, 'Tú': 30, 'Hà': 18 };
    S.players.forEach(p => { if (spots[p.name] != null) p.pos = spots[p.name]; });
    G.pot = o.pot != null ? o.pot : 250; G.round = o.round || 6; G.turnNo = o.turnNo || 22;
  }
  const toEnd = skip => { until(() => false, skip); F.lobbyIn = 26000; };
  // the moment restarts: its timestamp (the card, else the note, else the roll) becomes now, the rest shift with it
  window.__tpGo = () => { const G = g(); if (G) { const ref = G.stage === 'tally' ? G.tally.at : (G.card && G.card.at) || (G.note && G.note.at) || G.rollAt || G.roundAt; if (ref) { const d = Date.now() - ref;
      ['rollAt', 'roundAt'].forEach(k => { if (G[k]) G[k] += d; }); ['last', 'note', 'card', 'dec', 'tally'].forEach(k => { if (G[k] && G[k].at) G[k].at += d; }); } }
    if (window.TyPhuUI && window.TyPhuUI._forget) window.TyPhuUI._forget(); document.querySelectorAll('.tp-mo').forEach(e => e.remove()); F.broadcast(); };
  window.__tpAt = ms => { window.__tpNow = Date.now(); document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = ms; } catch (e) {} }); };
  const D = () => TP();
  const end = (seedFrom, win, o) => { for (let sd = seedFrom; sd < seedFrom + 60; sd++) { start(Object.assign({ seed: sd, turnSec: 0, first: false }, o || {})); toEnd(); if (!win || g().win === win) break; } done(); };
  const mid = o => { start(o); dress(o); t = Date.now(); };
  const noteIs = k => () => g().note && g().note.k === k;
  return {
    tplobby: () => { S.gameId = 'typhu'; claimAll(N4); S.tpOpts = { rounds: 15, turnSec: 20 }; S.events = []; },
    tplobby2: () => { S.gameId = 'typhu'; claimAll(['Nam', 'Mít']); S.tpOpts = { rounds: 0, turnSec: 0 }; S.events = []; },
    // 6 in the room: Số vòng lights 10 by itself
    tplobby6: () => { S.gameId = 'typhu'; claimAll(N6); S.tpOpts = { rounds: 0, turnSec: 20 }; S.events = []; },
    // the first turn: an empty board, Nam to roll (the dice cup is live)
    tpfirst: () => { start(); anchor(1200); done(); },
    // mid-game: Nam to roll
    tproll: () => { mid(); anchor(3000); done(); },
    // mid-game: Mít to roll (the wait slot)
    tpother: () => { mid({ first: 'Mít' }); anchor(3000); done(); },
    // Nam rolled a double and rolls again
    tpagain: () => { mid(); rollTo('Nam', 12, 3, 3); until(at('Nam')); if (g().stage === 'buy' || g().stage === 'build') { A('Nam', { type: 'pass' }); until(at('Nam')); } anchor(900); done(); },
    // the dice in the air, then the token running
    tprolling: () => { mid(); rollTo('Nam', 12); anchor(450); hold(); done(); },
    tpmove: () => { mid(); rollTo('Nam', 12); anchor(D().ROLL_MS + 300); hold(); done(); },
    // Nam on an empty street: the card with the ladder; the clock's choice is picked
    tpbuy: () => { mid(); rollTo('Nam', 12); until(at('Nam', 'buy')); anchor(1500); done(); },
    tpbuydear: () => { mid({ cash: { Nam: 2650 } }); rollTo('Nam', 28); until(at('Nam', 'buy')); anchor(1500); done(); },
    // Nam short of cash: the levels beyond his money are struck through
    tpbuypoor: () => { mid({ cash: { Nam: 520 } }); rollTo('Nam', 28); until(at('Nam', 'buy')); anchor(1500); done(); },
    // Mít decides (the others watch the card)
    tpbuyother: () => { mid({ first: 'Mít' }); rollTo('Mít', 12); until(at('Mít', 'buy')); anchor(1500); done(); },
    // Nam on his own street: Xây
    tpbuild: () => { mid({ cash: { Nam: 1400 } }); rollTo('Nam', 9); until(at('Nam', 'build')); anchor(1500); done(); },
    tpbuildks: () => { mid({ cash: { Nam: 1400 }, lvl: { 9: 3, 10: 3, 5: 2, 6: 2, 7: 3 } }); rollTo('Nam', 10); until(at('Nam', 'build')); anchor(1500); done(); },
    // Nam paid Erik's rent and may take the street over
    tptake: () => { mid({ cash: { Nam: 1600 } }); rollTo('Nam', 6); until(at('Nam', 'take')); anchor(1500); done(); },
    // Nam took Erik's street over (the stamp, the street flips to Nam's colour)
    tptakedone: () => { mid({ cash: { Nam: 1600 } }); rollTo('Nam', 6); until(at('Nam', 'take')); t += 900; A('Nam', { type: 'take' }); anchor(700); hold(); done(); },
    // Mít takes Nam's street over
    tptakeme: () => { mid({ first: 'Mít', cash: { 'Mít': 1900 } }); rollTo('Mít', 9); until(at('Mít', 'take')); t += 900; A('Mít', { type: 'take' }); anchor(700); hold(); done(); },
    // the rent hit: Nam pays Erik a khách sạn rent
    tprentme: () => { mid({ cash: { Nam: 1600 }, lvl: { 5: 4, 6: 4, 7: 4 } }); rollTo('Nam', 6); until(noteIs('rent')); anchor(700); hold(); done(); },
    // Linh pays Nam a small rent
    tprent: () => { mid({ first: 'Linh' }); rollTo('Linh', 19); until(noteIs('rent')); anchor(700); hold(); done(); },
    // a card: Nam draws Cơ hội (treats the table), Mít a Lì xì (birthday)
    tpcard: () => { mid(); g().decks.chance = ['c10'].concat(g().decks.chance.filter(x => x !== 'c10')); rollTo('Nam', 11); until(() => g().beat && g().beat.k === 'card'); anchor(1600); hold(); done(); },
    tplixi: () => { mid({ first: 'Mít' }); g().decks.lixi = ['l3'].concat(g().decks.lixi.filter(x => x !== 'l3')); rollTo('Mít', 20); until(() => g().beat && g().beat.k === 'card'); anchor(1600); hold(); done(); },
    tptax: () => { mid(); rollTo('Nam', 29); until(noteIs('tax')); anchor(600); hold(); done(); },
    tppot: () => { mid({ pot: 450 }); rollTo('Nam', 16); until(noteIs('pot')); anchor(600); hold(); done(); },
    // Mít is sent to the đồn
    tpjail: () => { mid({ first: 'Mít' }); rollTo('Mít', 24); until(noteIs('jail')); anchor(500); hold(); done(); },
    // Nam's turn in the đồn: Nộp 50 or Gieo đôi
    tpjailme: () => { mid(); const p = P('Nam'); p.pos = 8; p.jail = 1; g().stage = 'jail'; g().hint = 'roll'; anchor(2000); done(); },
    // Erik goes bankrupt on Nam's street
    // Erik can't pay the first time: Cứu trợ (his streets back to the bank, he restarts with 300)
    tpsave: () => { mid({ first: 'Erik', cash: { Erik: 60 }, deal: { 9: 'Nam', 10: 'Nam', 19: 'Nam', 5: 'Erik', 6: 'Erik', 25: 'Linh' }, lvl: { 9: 3, 10: 3, 5: 0, 6: 0 } }); rollTo('Erik', 10); until(noteIs('save')); anchor(600); hold(); done(); },
    // Erik, already bailed out once, goes bankrupt on Nam's street
    tpbk: () => { mid({ first: 'Erik', cash: { Erik: 60 }, deal: { 9: 'Nam', 10: 'Nam', 19: 'Nam', 25: 'Linh' }, lvl: { 9: 3, 10: 3 } }); P('Erik').saved = true; rollTo('Erik', 10); until(noteIs('bk')); anchor(600); hold(); done(); },
    // the same, a moment later: his streets (sold to the bank on the way down) flash as freed
    tpbkdone: () => { mid({ first: 'Erik', cash: { Erik: 60 }, deal: { 9: 'Nam', 10: 'Nam', 19: 'Nam', 5: 'Erik', 6: 'Erik', 22: 'Erik', 25: 'Linh' }, lvl: { 9: 3, 10: 3, 5: 0, 6: 0, 22: 0 } }); P('Erik').saved = true; rollTo('Erik', 10); until(noteIs('bk')); anchor(1400); hold(); done(); },
    // Erik is out: his phone (cid c2) gets the reactions
    tpout: () => { mid({ first: 'Linh' }); const e = P('Erik'); e.out = true; e.alive = false; e.outRound = 4; e.cash = 0; g().bkOrder = ['Erik']; Object.keys(g().own).forEach(i => { if (g().own[i] === 'Erik') { delete g().own[i]; delete g().lvl[i]; } }); anchor(2000); done(); },
    // the last round just began: the red chip and the banner
    tplast: () => { mid({ rounds: 10, round: 10 }); g().roundAt = t; anchor(800); done(); },
    // the game is decided: the tally on the board (the streets flash, the worth counts up)
    tptally: () => { mid({ rounds: 10, round: 10 }); g().roundAt = t - 60000; until(() => g().stage === 'tally'); anchor(1600); hold(); done(); },
    // 6 players, Nam to roll; Erik out, Linh in the đồn
    tp6: () => { mid({ names: N6, deal: { 1: 'Mít', 3: 'Mít', 9: 'Nam', 10: 'Nam', 13: 'Linh', 17: 'Tú', 18: 'Tú', 19: 'Nam', 21: 'Hà', 22: 'Hà', 23: 'Hà', 26: 'Linh', 31: 'Tú' }, lvl: { 9: 1, 21: 2, 22: 2, 23: 3, 31: 1 } });
      const e = P('Erik'); e.out = true; e.outRound = 4; g().bkOrder = ['Erik']; const l = P('Linh'); l.pos = 8; l.jail = 2; anchor(2000); done(); },
    tp6other: () => { mid({ names: N6, first: 'Hà' }); rollTo('Hà', 12); until(at('Hà', 'buy')); anchor(1500); done(); },
    tp2: () => { mid({ names: ['Nam', 'Mít'], rounds: 0 }); anchor(2000); done(); },
    tp5: () => { mid({ names: N6.slice(0, 5), rounds: 0 }); anchor(2000); done(); },
    tpend: () => end(21, 'Nam'),
    tpendlose: () => end(31, 'Mít'),
    tpendlast: () => { for (let sd = 41; sd < 400; sd++) { start({ seed: sd, turnSec: 0, rounds: 20, first: false, names: ['Nam', 'Mít', 'Erik'] }); toEnd(); if (g().why === 'last') break; } done(); },
    tpend6: () => end(61, null, { names: N6 }),
    tpend2: () => end(71, null, { names: ['Nam', 'Mít'] }),
    // the recording: a fresh game, Nam + 3 bots; record.mjs GEN_AUTO plays every seat (Nam by real taps)
    tprec: () => { Math.random = seeded(23); S.gameId = 'typhu'; claimAll(N4); S.tpOpts = { rounds: 10, turnSec: 20 }; Gm.start(S); done(); }
  };
});
