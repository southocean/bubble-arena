/* Đua Trâu harness rigs. 4 players by default: Nam, Linh, Huy, Thu, in seat order. A mid-leg board is set by hand
   (stacks, tickets taken, spectator tiles, final cards laid), then every moment is reached with real engine moves, the
   die forced where a scene needs it. Live moments are fired by the row (window.__dlGo) so its WAIT counts from the
   move. Scene dlrec is the recording: a fresh game, Nam plus three bots. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const N4 = ['Nam', 'Linh', 'Huy', 'Thu'], N8 = N4.concat(['Mai', 'Tú', 'Bảo', 'Vy']);
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('dl scene:', n, JSON.stringify(m), e); return e; };
  const ix = n => S.players.findIndex(p => p.name === n);
  const real = Math.random;
  const done = () => { S.events = []; };
  function start(o) {
    o = o || {}; const names = o.names || N4;
    Math.random = seeded(o.seed || 7); S.gameId = 'duatrau'; claimAll(names); S.dlOpts = Object.assign({ turnSec: 30, crazy: 0 }, o.opts || {}); Gm.start(S); Math.random = real;
    const g = S.dl;
    if (o.track) { g.track = g.track.map(() => []); Object.keys(o.track).forEach(sp => { g.track[sp] = o.track[sp].slice(); }); }
    if (o.out) { g.out = o.out.map(x => ({ c: x[0], v: x[1], by: x[2], named: x[0], mover: x[0] })); g.tower = g.tower.filter(c => !g.out.some(x => x.c === c)); }
    if (o.tix) Object.keys(o.tix).forEach(n => { o.tix[n].forEach(c => { const v = g.tiles[c].shift(); g.tickets[n].push({ c, v }); }); });
    if (o.spect) g.spect = JSON.parse(JSON.stringify(o.spect));
    if (o.win) g.piles.win = o.win.map(x => ({ who: x[0], c: x[1] }));
    if (o.lose) g.piles.lose = o.lose.map(x => ({ who: x[0], c: x[1] }));
    if (o.coins) coins(o.coins);
    if (o.leg) g.leg = o.leg;
    if (o.startRank) g.startRank = o.startRank.slice();
    turn(o.turn || 'Nam');
  }
  function coins(c) { const g = S.dl; Object.keys(c).forEach(n => { g.coins[n] = c[n]; const p = S.players[ix(n)]; if (p) p.chips = c[n]; }); g.ledger = Object.keys(g.coins).reduce((a, n) => a + g.coins[n], 0) - 3 * S.players.length; }
  function turn(n) { const g = S.dl; g.turn = ix(n); g.stage = 'turn'; g.beat = null; g.deadline = later(25000); }
  // roll for whoever's turn it is, forcing which die leaves the tower, its value, and (grey) which crazy it names
  function roll(c, v, named) {
    const g = S.dl, i = g.tower.indexOf(c), q = [(i + .5) / g.tower.length, (v - .5) / 3, named === 'white' ? .75 : .25], keep = Math.random;
    Math.random = () => (q.length ? q.shift() : keep()); A(S.players[g.turn].name, { type: 'roll' }); Math.random = keep;
  }
  const endBeat = () => { if (S.dl.beat) { S.dl.beat.at = Date.now(); Gm.tick(S, S.dl.beat.at); } }; // now, so what it stamps is not in the future
  const hold = () => { if (S.dl.beat) S.dl.beat.at = later(60000); };
  const go = f => { window.__dlGo = () => { f(); F.broadcast(); }; };
  // leg 2, two dice out: red carries blue and yellow on space 5, Thu's lotus on 8 and Linh's mud on 12
  const MID = { leg: 2, track: { 4: ['green'], 5: ['red', 'blue', 'yellow'], 7: ['purple'] }, out: [['green', 2, 'Linh'], ['purple', 3, 'Huy']],
    tix: { Linh: ['yellow'], Huy: ['purple'], Thu: ['yellow'] }, spect: { 8: { who: 'Thu', side: 1 }, 12: { who: 'Linh', side: -1 } },
    win: [['Huy', 'purple']], lose: [['Linh', 'green']], coins: { Nam: 5, Linh: 4, Huy: 6, Thu: 3 }, startRank: ['purple', 'green', 'yellow', 'red', 'blue'] };
  const mid = o => start(Object.assign({}, MID, o || {}));
  // four dice out, blue still in the tower: its roll ends the leg
  const LEG = { out: [['green', 2, 'Linh'], ['purple', 3, 'Huy'], ['red', 1, 'Thu'], ['yellow', 2, 'Nam']], track: { 4: ['green'], 6: ['red', 'blue'], 7: ['yellow'], 10: ['purple'] },
    tix: { Nam: ['blue', 'red'], Linh: ['yellow', 'purple'], Huy: ['purple'], Thu: ['yellow', 'blue'] }, spect: { 9: { who: 'Thu', side: 1 } } };
  // the last leg: red carries blue on 15, so a red 3 takes both over the line with blue on top
  const FIN = { leg: 5, track: { 10: ['purple'], 12: ['green'], 14: ['yellow'], 15: ['red', 'blue'] }, out: [['green', 1, 'Huy'], ['purple', 2, 'Linh']],
    tix: { Nam: ['blue'], Linh: ['red'], Huy: ['yellow', 'blue'], Thu: ['red'] }, startRank: ['purple', 'green', 'yellow', 'red', 'blue'] };
  function stats(lose) {
    const st = S.dl.st;
    Object.assign(st.Nam, { rolls: 9, bets: 7, tiles: 2, finals: 2, tileXu: 3, legXu: 6 }); Object.assign(st.Linh, { rolls: 6, bets: 8, tiles: 3, finals: 2, tileXu: 4, legXu: 5 });
    Object.assign(st.Huy, { rolls: 12, bets: 4, tiles: 1, finals: 1, tileXu: 1, legXu: -1 }); Object.assign(st.Thu, { rolls: 4, bets: 9, tiles: 2, finals: 2, tileXu: 2, legXu: 3 });
    S.dl.best = { who: lose ? 'Linh' : 'Nam', d: 5, kind: 'leg', c: 'yellow', v: 5, leg: 3 }; S.dl.turnNo = 64; S.dl.t0 = Date.now() - 19 * 60000;
    // the four legs before the last: a different leader each time, blue last of all until the final dash
    const legRanks = [['purple', 'green', 'yellow', 'red', 'blue'], ['green', 'purple', 'red', 'yellow', 'blue'], ['yellow', 'green', 'purple', 'red', 'blue'], ['red', 'yellow', 'green', 'blue', 'purple']];
    const legLines = [[{ who: 'Huy', items: [{ c: 'purple', v: 5, d: 5 }], sum: 5 }], [{ who: lose ? 'Nam' : 'Linh', items: [{ c: 'green', v: 5, d: 5 }, { c: 'purple', v: 3, d: 1 }], sum: 6 }],
      [{ who: lose ? 'Linh' : 'Nam', items: [{ c: 'yellow', v: 5, d: 5 }, { c: 'green', v: 3, d: 1 }, { c: 'yellow', v: 3, d: 3 }], sum: 9 }], [{ who: 'Thu', items: [{ c: 'red', v: 5, d: 5 }], sum: 5 }]];
    S.dl.legs = legRanks.map((rank, i) => ({ n: i + 1, rank, lines: legLines[i], out: [], at: Date.now() - (4 - i) * 180000 }));
  }
  function endSetup(lose, names) {
    const W = lose ? 'Linh' : 'Nam', L = lose ? 'Nam' : 'Linh';
    start(Object.assign({}, FIN, { names, win: [['Huy', 'blue'], [W, 'blue'], [L, 'red'], ['Thu', 'yellow']], lose: [[W, 'purple'], ['Thu', 'green'], [L, 'purple']],
      coins: Object.assign({ Nam: lose ? 11 : 12, Linh: lose ? 12 : 11, Huy: 6, Thu: 8 }, names ? { Mai: 9, 'Tú': 4, 'Bảo': 7, Vy: 5 } : {}) }));
    stats(lose); roll('red', 3);
  }
  const toEnd = lose => { endSetup(lose); endBeat(); endBeat(); F.lobbyIn = 26000; done(); };
  return {
    dllobby: () => { S.gameId = 'duatrau'; claimAll(N4); S.dlOpts = {}; S.events = []; },
    dllobby2: () => { S.gameId = 'duatrau'; claimAll(['Nam', 'Linh']); S.dlOpts = { turnSec: 20, crazy: 1 }; S.events = []; },
    dlfirst: () => { start({ seed: 3 }); done(); },
    dlmid: () => { mid(); done(); },
    dlwait: () => { mid({ turn: 'Linh' }); done(); },
    // the roll, fired by the row: a plain hop (yellow 1 → space 6)
    dlrolling: () => { mid(); done(); go(() => { roll('yellow', 1); hold(); }); },
    // blue 2 carries yellow onto purple on 7: the thump and Cõng 3 tầng
    dlstack: () => { mid(); done(); go(() => { roll('blue', 2); hold(); }); },
    // red 3 carries the whole stack onto Thu's lotus on 8, which hops it to 9
    dltile: () => { mid(); done(); go(() => { roll('red', 3); hold(); }); },
    // the last die of the leg: the scoring board, fired by the row
    dlleg: () => { mid(LEG); done(); go(() => { roll('blue', 2); endBeat(); hold(); }); },
    dllegon: () => { mid(LEG); roll('blue', 2); endBeat(); hold(); done(); },
    dlfin: () => { start(Object.assign({}, FIN, { win: [['Huy', 'blue'], ['Nam', 'blue']], lose: [['Nam', 'purple']], coins: { Nam: 12, Linh: 11, Huy: 6, Thu: 8 } })); stats(); done(); go(() => { roll('red', 3); hold(); }); },
    dlend: () => toEnd(false),
    dlendlose: () => toEnd(true),
    // the end arriving live: the row fires the last beat, the cards flip one by one
    dlendlive: () => { endSetup(false); endBeat(); done(); go(() => { endBeat(); F.lobbyIn = 26000; }); },
    dl8: () => { mid({ names: N8, coins: { Nam: 5, Linh: 4, Huy: 6, Thu: 3, Mai: 7, 'Tú': 2, 'Bảo': 4, Vy: 3 }, tix: { Linh: ['yellow'], Huy: ['purple'], Thu: ['yellow'], Mai: ['red'], Vy: ['blue'] } }); done(); },
    dl8end: () => { endSetup(false, N8); endBeat(); endBeat(); F.lobbyIn = 26000; done(); },
    // all five on one space: the tallest stack the phone has to draw
    dl5stack: () => { mid({ track: { 6: ['purple', 'red', 'green', 'blue', 'yellow'] }, out: [['green', 2, 'Linh'], ['purple', 3, 'Huy']] }); done(); },
    // Bùn lầy: yellow 3 lands on Linh's mud on 12 and slides back UNDER green on 11
    dlmud: () => { mid({ track: { 5: ['red', 'blue'], 7: ['purple'], 9: ['yellow'], 11: ['green'] } }); done(); go(() => { roll('yellow', 3); hold(); }); },
    // a full table where six players back blue to win: the reveal rows must stay inside 390 px
    dl8many: () => { start(Object.assign({}, FIN, { names: N8, win: [['Huy', 'blue'], ['Mai', 'blue'], ['Nam', 'blue'], ['Tú', 'blue'], ['Bảo', 'blue'], ['Vy', 'blue'], ['Linh', 'red'], ['Thu', 'yellow']],
      lose: [['Nam', 'purple'], ['Thu', 'green'], ['Linh', 'purple'], ['Mai', 'purple'], ['Vy', 'red']], coins: { Nam: 12, Linh: 11, Huy: 6, Thu: 8, Mai: 9, 'Tú': 4, 'Bảo': 7, Vy: 5 } }));
      stats(); roll('red', 3); endBeat(); endBeat(); F.lobbyIn = 26000; done(); },
    // taking a ticket: the stack pops, the ticket flies into my row
    dlbet: () => { mid(); done(); go(() => { A('Nam', { type: 'bet', c: 'red' }); }); },
    dl2p: () => { start({ names: ['Nam', 'Linh'], leg: 3, track: { 6: ['blue'], 8: ['purple', 'red'], 9: ['green', 'yellow'] }, out: [['red', 3, 'Linh']], tix: { Linh: ['yellow', 'green'] }, spect: { 11: { who: 'Linh', side: 1 } }, coins: { Nam: 6, Linh: 8 } }); done(); },
    // trâu điên: black on 14 under nobody, white on 12 carrying purple; the grey die still in the tower
    dlcrazy: () => { start({ opts: { crazy: 1 }, leg: 2, track: { 3: ['green'], 5: ['blue', 'yellow'], 12: ['white', 'purple'], 14: ['red', 'black'] }, out: [['red', 3, 'Thu']], tix: { Linh: ['red'] }, coins: { Nam: 4, Linh: 3, Huy: 5, Thu: 4 } }); done();
      go(() => { roll('grey', 2, 'white'); hold(); }); },
    // the recording: a fresh game, Nam plus three bots
    dlrec: () => { Math.random = seeded(5); S.gameId = 'duatrau'; claimAll(N4); S.dlOpts = { turnSec: 30, crazy: 0 }; Gm.start(S); Math.random = real; done(); }
  };
});
