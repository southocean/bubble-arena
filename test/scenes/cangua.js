/* Cờ Cá Ngựa harness rigs. 4 players by default: Nam (red), Linh (green), Huy (yellow), Thu (blue), in seat order.
   A mid-game board is set by hand, then every moment is reached with real engine moves (dice forced where a scene needs
   them). Scene cnrec is the recording: a fresh game, Nam plus three bots. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const N4 = ['Nam', 'Linh', 'Huy', 'Thu'];
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('cn scene:', n, JSON.stringify(m), e); return e; };
  const P = n => S.players.find(p => p.name === n);
  const ix = n => S.players.findIndex(p => p.name === n);
  function start(o) {
    o = o || {}; const names = o.names || N4;
    Math.random = seeded(o.seed || 11); S.gameId = 'cangua'; claimAll(names); S.cnOpts = Object.assign({ horses: 4, start: 16, turnSec: 20 }, o.opts || {}); Gm.start(S);
    if (o.pos) Object.keys(o.pos).forEach(n => { if (P(n)) P(n).horses = o.pos[n].slice(); });
    turn(o.turn || 'Nam');
  }
  function turn(n) { const t = S.cn; t.turn = ix(n); t.stage = 'roll'; t.beat = null; t.rolls = 0; t.dice = null; t.used = [false, false]; t.moves = []; t.deadline = later(17000); }
  const real = Math.random;
  function roll(a, b) { const q = [(a - 1) / 6 + 0.01, (b - 1) / 6 + 0.01], keep = Math.random; Math.random = () => (q.length ? q.shift() : keep()); A(S.players[S.cn.turn].name, { type: 'roll' }); Math.random = keep; }
  const land = () => { S.cn.rollAt = Date.now() - 5000; if (S.cn.stage === 'move' && !S.cn.auto) S.cn.deadline = later(16000); }; // the dice have landed
  const endBeat = () => { if (S.cn.beat) Gm.tick(S, S.cn.beat.at); };
  const done = () => { S.events = []; };
  // the mid-game board: Nam can kick Thu with a 6 (8 → 14), Linh and Huy spread round, Thu has a horse on step 4
  const MID = { Nam: [8, 22, -1, 52], Linh: [3, 30, -1, -1], Huy: [15, 30, 50, -1], Thu: [27, -1, -1, 54] };
  const stats = () => { const st = S.cn.st; Object.assign(st.Nam, { kicks: 4, kicked: 2, doubles: 3 }); Object.assign(st.Linh, { kicks: 2, kicked: 5, doubles: 1 }); Object.assign(st.Huy, { kicks: 3, kicked: 1, doubles: 2 }); Object.assign(st.Thu, { kicks: 1, kicked: 2, doubles: 4 });
    S.cn.moments = [{ t: 'kick', who: 'Nam', vic: 'Linh', at: 44, turn: 30 }, { t: 'kick', who: 'Huy', vic: 'Linh', at: 12, turn: 40 }]; S.cn.turnNo = 96; S.cn.t0 = Date.now() - 23 * 60000; };
  function toEnd(winner) {
    const pos = { Nam: [56, 55, 54, 50], Linh: [53, 41, 12, -1], Huy: [55, 20, -1, -1], Thu: [30, 6, -1, -1] };
    if (winner === 'Linh') { pos.Linh = [56, 55, 54, 50]; pos.Nam = [53, 41, 12, -1]; }
    start({ pos, turn: winner }); stats(); roll(3, 1); A(winner, { type: 'move', h: 3, di: 0 }); endBeat(); F.lobbyIn = 26000; done();
  }
  return {
    cnlobby: () => { S.gameId = 'cangua'; claimAll(N4); S.cnOpts = {}; S.events = []; },
    cnlobby2: () => { S.gameId = 'cangua'; claimAll(['Nam', 'Linh']); S.cnOpts = { horses: 2, start: 6, turnSec: 10 }; S.events = []; },
    cnfirst: () => { start(); done(); },
    cnroll: () => { start({ pos: MID }); done(); },
    cnrolling: () => { start({ pos: MID }); done(); setTimeout(() => { roll(6, 3); F.broadcast(); }, 1200); },
    cnpick: () => { start({ pos: MID }); roll(6, 3); land(); done(); },
    cnhome: () => { start({ pos: { Nam: [56, 54, 50, 30], Linh: [3, 30, -1, -1], Huy: [15, 30, -1, -1], Thu: [27, -1, -1, 54] } }); roll(3, 5); land(); done(); },
    cnauto: () => { start({ pos: { Nam: [47, -1, -1, -1], Linh: MID.Linh, Huy: MID.Huy, Thu: MID.Thu } }); roll(3, 5); S.cn.rollAt = Date.now() - 1000; S.cn.deadline = later(60000); done(); window.__cnGo = () => { S.cn.deadline = Date.now() + 1000; F.broadcast(); }; },
    cnpass: () => { start({ pos: { Nam: [-1, -1, -1, -1], Linh: MID.Linh, Huy: MID.Huy, Thu: MID.Thu } }); roll(2, 4); S.cn.rollAt = Date.now() - 1200; S.cn.beat.at = later(60000); done(); },
    cndbl: () => { start({ pos: MID }); roll(2, 2); land(); A('Nam', { type: 'move', h: 1, di: 0 }); endBeat(); A('Nam', { type: 'move', h: 1, di: 1 }); endBeat(); S.cn.deadline = later(18000); done(); },
    cnwaitroll: () => { start({ pos: MID, turn: 'Linh' }); done(); },
    cnwaitmove: () => { start({ pos: MID, turn: 'Huy' }); roll(5, 1); land(); done(); },
    // the kick, played live a moment after the page is up (the shot waits for the hit)
    // the kick: the row fires it (window.__cnGo) so its WAIT counts from the move itself
    cnkick: () => { start({ pos: MID }); roll(6, 3); land(); done(); window.__cnGo = () => { F.act('Nam', { type: 'move', h: 0, di: 0 }); S.cn.beat.at = later(60000); F.broadcast(); }; },
    cnkicked: () => { start({ pos: { Nam: [18, 22, -1, 52], Linh: [40, 30, -1, -1], Huy: [33, 30, 50, -1], Thu: [27, -1, -1, 54] }, turn: 'Thu' }); roll(4, 2); land(); done();
      window.__cnGo = () => { F.act('Thu', { type: 'move', h: 0, di: 0 }); S.cn.beat.at = later(60000); F.broadcast(); }; },
    cnwin: () => { start({ pos: { Nam: [56, 55, 54, 50], Linh: MID.Linh, Huy: MID.Huy, Thu: MID.Thu } }); stats(); roll(3, 1); land(); done(); setTimeout(() => { F.act('Nam', { type: 'move', h: 3, di: 0 }); S.cn.beat.at = later(60000); F.broadcast(); }, 1000); },
    cnend: () => toEnd('Nam'),
    // the end arriving live: the row fires the last beat, so the stamp and the rows are caught on their way in
    cnendlive: () => { start({ pos: { Nam: [56, 55, 54, 50], Linh: [53, 41, 12, -1], Huy: [55, 20, -1, -1], Thu: [30, 6, -1, -1] }, turn: 'Nam' }); stats(); roll(3, 1); A('Nam', { type: 'move', h: 3, di: 0 }); done();
      window.__cnGo = () => { endBeat(); F.lobbyIn = 26000; F.broadcast(); }; },
    cnendlose: () => toEnd('Linh'),
    // the Tự động table for four: three horses each, three steps (4–6) to fill
    cn3h: () => { start({ opts: { horses: 3 }, pos: { Nam: [8, 22, -1], Linh: [3, 30, -1], Huy: [15, 30, 52], Thu: [27, -1, 53] } }); roll(6, 3); land(); done(); },
    cn3hend: () => { start({ opts: { horses: 3 }, pos: { Nam: [56, 55, 50], Linh: [53, 41, -1], Huy: [20, 54, -1], Thu: [30, -1, -1] } }); S.cn.turnNo = 61; S.cn.t0 = Date.now() - 17 * 60000; roll(4, 2); A('Nam', { type: 'move', h: 2, di: 0 }); endBeat(); F.lobbyIn = 26000; done(); },
    cn2p: () => { start({ names: ['Nam', 'Linh'], pos: { Nam: [12, 30, -1, 51], Linh: [20, 44, -1, -1] } }); roll(6, 4); land(); done(); },
    // three players, Tự động: three horses each
    cn3p: () => { start({ names: ['Nam', 'Linh', 'Huy'], opts: { horses: 0 }, pos: { Nam: [12, 30, -1], Linh: [20, 44, -1], Huy: [5, -1, -1] }, turn: 'Huy' }); done(); },
    cn3pick: () => { start({ names: ['Nam', 'Linh', 'Huy'], opts: { horses: 0 }, pos: { Nam: [12, 30, -1], Linh: [16, 44, -1], Huy: [5, 51, -1] } }); roll(6, 2); land(); done(); },
    cnend2p: () => { start({ names: ['Nam', 'Linh'], opts: { horses: 2 }, pos: { Nam: [56, 50], Linh: [40, 12] } }); S.cn.turnNo = 38; S.cn.t0 = Date.now() - 5 * 60000; roll(5, 2); A('Nam', { type: 'move', h: 1, di: 0 }); endBeat(); F.lobbyIn = 26000; done(); },
    // phones that are not the one whose turn it is: a 5th person watching (cid c9 holds no seat), a player who left,
    // a phone that loads mid-game with the event history still in the view (a reload / a rejoin), and every seat
    cnspec: () => { start({ pos: MID, turn: 'Huy' }); roll(5, 1); land(); done(); },
    cnspecroll: () => { start({ pos: MID, turn: 'Linh' }); done(); },
    cngone: () => { start({ pos: MID, turn: 'Linh' }); Gm.kick(S, 'Thu'); done(); },
    cnrejoin: () => { start({ pos: MID, turn: 'Linh' }); roll(6, 3); land(); },
    cnseat: () => { start({ pos: MID, turn: 'Huy' }); roll(5, 1); land(); done(); },
    // the recording: a fresh game, Nam plus three bots, 2 horses each so a whole game fits the clip
    cnrec: () => { Math.random = seeded(5); S.gameId = 'cangua'; claimAll(N4); S.cnOpts = { horses: 2, start: 16, turnSec: 20 }; Gm.start(S); Math.random = real; done(); }
  };
});
