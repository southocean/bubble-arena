/* Ô Ăn Quan harness rigs. Nam (c0, seat 0, the boy) against Linh (c1, seat 1, the girl) unless a scene says otherwise.
   Boards are set by hand, then every moment is reached with real engine moves. Live moments (a sow, a capture) are fired
   by the row (window.__oqGo) so the shot's WAIT counts from the move itself. Scene oqrec is the recording: a fresh game,
   Nam plus one bot. */
window.MORE_SCENES.push(rig => {
  const { S, E, Gm, F, seeded, later } = rig;
  const O = () => window.OAnQuan;
  const Q2 = [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1];
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('oq scene:', n, JSON.stringify(m), e); return e; };
  function seat(names) { S.gameId = 'oanquan'; names.forEach(n => E.claim(S, n === 'Nam' ? 'c0' : n === 'Linh' ? 'c1' : 'c' + (2 + names.indexOf(n)), n)); }
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 7); seat(o.names || ['Nam', 'Linh']);
    S.oqOpts = Object.assign({ quanNon: 0, turnSec: 30 }, o.opts || {}); Gm.start(S);
    const t = S.oq;
    if (o.d) t.d = o.d.slice(); if (o.q) t.q = o.q.slice(); if (o.cap) t.cap = o.cap.map(c => Object.assign({}, c));
    if (o.debt) t.debt = o.debt.slice();
    turn(o.turn == null ? S.players.findIndex(p => p.name === 'Nam') : o.turn);
    if (o.turnNo) t.turnNo = o.turnNo;
  }
  function turn(seatN) { const t = S.oq; t.turn = seatN; t.stage = 'move'; t.beat = null; t.aim = null; t.last = null; t.hint = O()._t.best(S, seatN, 0); t.deadline = later(24000); }
  // a tick fired at the beat's end runs the engine at that (future) time: pull the new moment back to now
  function rebase() { const t = S.oq, now = Date.now(); if (t.last && t.last.at > now) { const sh = t.last.at - now; t.last.at -= sh; if (t.beat) t.beat.at -= sh; } if (t.deadline) t.deadline = later(24000); }
  const endBeat = () => { if (S.oq.beat) { Gm.tick(S, S.oq.beat.at); rebase(); } };
  const freeze = () => { if (S.oq.beat) S.oq.beat.at = later(60000); };
  const done = () => { S.events = []; };
  const go = f => { window.__oqGo = () => { f(); F.broadcast(); }; };
  // a played game for the story at the end
  function story(winNam) {
    const t = S.oq;
    t.st[0] = Object.assign(t.st[0], { best: winNam ? 17 : 9, bestD: winNam ? 7 : 9, bestQ: winNam ? 1 : 0, chain: winNam ? 3 : 1, caps: 9, turns: 14, fills: 1, borrowed: 0 });
    t.st[1] = Object.assign(t.st[1], { best: winNam ? 12 : 21, bestD: winNam ? 2 : 11, bestQ: winNam ? 1 : 1, chain: 2, caps: 7, turns: 14, fills: 0, borrowed: 0 });
    t.hauls = [{ seat: 0, who: 'Nam', pts: 4, d: 4, q: 0, caps: 1, turn: 3 }, { seat: 1, who: 'Linh', pts: winNam ? 12 : 21, d: winNam ? 2 : 11, q: 1, caps: 2, turn: 8 }, { seat: 0, who: 'Nam', pts: winNam ? 17 : 9, d: winNam ? 7 : 9, q: winNam ? 1 : 0, caps: 3, turn: 21 }];
    t.quans = [{ pit: 5, seat: 1, who: 'Linh', turn: 8, with: winNam ? 2 : 11 }];
    t.turnNo = 27; t.t0 = Date.now() - 9 * 60000;
  }
  // the end: Nam (or Linh) takes the last quan, the sides are swept, the score
  function toEnd(winNam, live) {
    // pit 4 to the left: one into pit 3, then two captures: pit 1's three, then the last quan with its five dân
    const d = [0, 3, 0, 1, 1, 0, 2, 4, 4, 3, 1, 5];
    start({ d, q: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], cap: winNam ? [{ d: 20, q: 0 }, { d: 9, q: 1 }] : [{ d: 2, q: 0 }, { d: 30, q: 1 }] });
    story(winNam);
    A('Nam', { type: 'sow', pit: 4, dir: -1 });
    if (live) { freeze(); done(); return; }
    endBeat(); endBeat(); if (S.oq.beat) endBeat(); F.lobbyIn = 26000; done();
  }
  const MID = { d: [3, 0, 6, 1, 4, 2, 2, 5, 0, 3, 8, 0], q: Q2.slice(), cap: [{ d: 8, q: 0 }, { d: 11, q: 0 }] };
  return {
    oqlobby: () => { seat(['Nam', 'Linh']); S.oqOpts = {}; done(); },
    // the third person's phone: the two seats are taken (the shell refuses a third claim), so they watch
    oqlobby3: () => { seat(['Nam', 'Linh']); S.oqOpts = {}; done(); },
    oqlobby1: () => { seat(['Nam']); S.oqOpts = {}; done(); },
    oqfirst: () => { start(); done(); },
    oqmid: () => { start(MID); done(); },
    // the clock's pick, then Nam taps another square
    oqpick: () => { start(MID); done(); },
    oqgiveup: () => { start({ d: [1, 0, 2, 1, 1, 0, 1, 1, 2, 1, 0, 0], q: [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0], cap: [{ d: 10, q: 0 }, { d: 30, q: 1 }] }); done(); },
    oqwait: () => { start(Object.assign({ turn: 1 }, MID)); done(); },
    oqnoclock: () => { start(Object.assign({ opts: { turnSec: 0 } }, MID)); S.oq.deadline = null; done(); },
    oqwatch: () => { start(MID); done(); },
    // a sow in motion: picked up, sown, picked up again (the hand, the ticks, the dots)
    oqsow: () => { start({ d: [5, 5, 5, 5, 5, 0, 5, 5, 5, 5, 5, 0] }); done(); go(() => { A('Nam', { type: 'sow', pit: 2, dir: 1 }); freeze(); }); },
    // a chain of three captures on Linh's side
    oqchain: () => { start({ d: [2, 3, 1, 1, 0, 2, 0, 3, 0, 4, 2, 0], q: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], cap: [{ d: 9, q: 0 }, { d: 7, q: 1 }] }); done(); go(() => { A('Nam', { type: 'sow', pit: 2, dir: 1 }); freeze(); }); },
    // ĂN QUAN: a capture that runs on into the quan
    oqquan: () => { start({ d: [3, 2, 1, 0, 3, 0, 0, 2, 0, 3, 0, 4], q: [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1], cap: [{ d: 11, q: 0 }, { d: 9, q: 0 }] }); done(); go(() => { A('Nam', { type: 'sow', pit: 4, dir: 1 }); freeze(); }); },
    // Linh sows into a stop at the quan pit (the hand, "Ô quan")
    oqstop: () => { start({ d: [2, 4, 1, 1, 0, 4, 2, 3, 5, 2, 0, 0], turn: 1 }); done(); go(() => { A('Linh', { type: 'sow', pit: 9, dir: 1 }); freeze(); }); },
    // big pits: count badges
    oqbig: () => { start({ d: [1, 12, 0, 7, 2, 9, 3, 0, 14, 1, 6, 4], cap: [{ d: 6, q: 0 }, { d: 3, q: 0 }] }); done(); },
    // Nam's side is empty when his turn comes: one dân from his pile into each square (and a loan when short)
    oqfill: () => { start({ d: [0, 0, 0, 0, 0, 2, 1, 0, 3, 0, 2, 1], cap: [{ d: 12, q: 0 }, { d: 20, q: 1 }], turn: 1 }); done(); go(() => { A('Linh', { type: 'sow', pit: 6, dir: 1 }); endBeat(); freeze(); }); },
    oqborrow: () => { start({ d: [0, 0, 0, 0, 0, 2, 1, 0, 3, 0, 2, 1], cap: [{ d: 2, q: 0 }, { d: 26, q: 1 }], turn: 1 }); done(); go(() => { A('Linh', { type: 'sow', pit: 6, dir: 1 }); endBeat(); freeze(); }); },
    oqafterfill: () => { start({ d: [1, 1, 1, 1, 1, 2, 1, 0, 3, 0, 2, 1], cap: [{ d: 0, q: 0 }, { d: 23, q: 1 }], debt: [3, 0] }); done(); },
    // the last quan falls: hết quan, tàn dân, the sides are swept
    oqsweep: () => { toEnd(true, true); window.__oqGo = () => { endBeat(); freeze(); F.broadcast(); }; },
    oqend: () => toEnd(true),
    oqendlose: () => toEnd(false),
    oqendlive: () => { toEnd(true, true); endBeat(); window.__oqGo = () => { endBeat(); F.lobbyIn = 26000; F.broadcast(); }; done(); },
    // Nam on seat 1: the board is turned so his squares are still the bottom row
    oqseat1: () => { start(Object.assign({ names: ['Linh', 'Nam'] }, MID)); done(); },
    oqquannon: () => { start({ opts: { quanNon: 1 }, d: [3, 0, 6, 1, 4, 2, 2, 5, 0, 3, 8, 0] }); done(); },
    // quan non on: Nam's one stone lands before an empty square, then the left quan with no dân beside it: not yet
    oqnon: () => { start({ opts: { quanNon: 1 }, d: [0, 1, 1, 1, 2, 1, 0, 0, 0, 4, 0, 0], cap: [{ d: 12, q: 0 }, { d: 14, q: 0 }] }); done(); go(() => { A('Nam', { type: 'sow', pit: 2, dir: -1 }); freeze(); }); },
    // hết dân and nobody can lend: Linh's sow leaves Nam's row bare, Nam has 2 dân and Linh 1, the game ends (nofill)
    oqnofill: () => {
      start({ d: [0, 0, 0, 0, 0, 0, 1, 0, 2, 0, 1, 0], q: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], cap: [{ d: 2, q: 0 }, { d: 1, q: 1 }], turn: 1 });
      story(false);   // then this game's own story: Linh's 15 is the red quan with 1 dân and the 4 she sweeps
      const t = S.oq;
      t.st[1] = Object.assign(t.st[1], { best: 11, bestD: 1, bestQ: 1, chain: 2, caps: 2 }); t.st[0] = Object.assign(t.st[0], { best: 2, bestD: 2, bestQ: 0, chain: 1, caps: 1, fills: 1 });
      t.hauls = [{ seat: 0, who: 'Nam', pts: 2, d: 2, q: 0, caps: 1, turn: 5 }, { seat: 1, who: 'Linh', pts: 11, d: 1, q: 1, caps: 2, turn: 8 }];
      t.quans = [{ pit: 5, seat: 1, who: 'Linh', turn: 8, with: 1 }];
      A('Linh', { type: 'sow', pit: 6, dir: 1 });
      endBeat(); endBeat(); if (S.oq.beat) endBeat(); if (S.oq.beat) endBeat(); F.lobbyIn = 26000; done();
    },
    // the recording: a fresh game, Nam plus one bot
    oqrec: () => { Math.random = seeded(4); seat(['Nam', 'Linh']); S.oqOpts = { quanNon: 0, turnSec: 30 }; Gm.start(S); done(); }
  };
});
