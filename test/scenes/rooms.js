/* Rooms, spectators, over-cap waiting room, and host controls scenes.
   Prefix: rm* (row prefix: sp* in test/rows/rooms.mjs). */
window.MORE_SCENES.push(rig => {
  const { S, E, Gm, F, claimAll, seeded, P } = rig;
  let nid = 8500;
  const C = t => ({ id: nid++, t });
  function addWatch(names) {
    S.watch = S.watch || {};
    names.forEach((n, i) => { S.watch[n] = 'c' + (9 + i); });
  }
  function phaoMid() {
    Math.random = seeded(11);
    claimAll(['Nam', 'Mít', 'Erik', 'Linh']);
    E.start(S);
    S.turn = 1; S.turnsLeft = 1; S.pending = null; S.prompt = null;
    S.log = ['🧨 New game! 4 players', 'Nam goes first.', 'Nam plays Trốn Tiết', 'Mít draws a card', 'Erik plays a pair of Phở to steal from Linh'];
    S.events = [];
    P('Nam').hand = ['defuse', 'nope', 'skip', 'pho', 'trasua', 'favor'].map(C);
    P('Mít').hand = ['defuse', 'nope', 'skip', 'favor', 'pho', 'pho', 'attack'].map(C);
    S.discard = ['skip', 'pho', 'pho'].map(C);
    F.turnIdle = { name: 'Mít', ms: 24000, total: 45000 };
    addWatch(['Huy', 'Thu']);
  }
  function phaoOver() {
    phaoMid();
    F.turnIdle = null;
    S.players.forEach((p, i) => { if (i) { p.alive = false; p.place = 5 - i; } });
    S.phase = 'over'; S.winner = 'Nam'; F.lobbyIn = 21000;
    const hands = { Nam: ['defuse', 'nope', 'skip', 'pho', 'trasua'], 'Mít': ['favor', 'shuffle'], Erik: ['bomb', 'banhmi', 'skip', 'attack'], Linh: ['bomb', 'future', 'nope'] };
    S.players.forEach(p => { p.lastHand = hands[p.name] || []; });
    S.highlight = {
      score: 82, kind: 'snipe', who: 'Mít', other: 'Nam', text: 'Mít names Xô Nước and Nam had it',
      play: ['pho', 'pho', 'pho'], got: ['defuse'], turnNo: 37, deck: 6,
      shot: { pov: 'Nam', hand: ['nope', 'defuse', 'skip', 'pho', 'trasua', 'favor'], lift: ['defuse'], banner: null },
      table: [{ name: 'Nam', alive: true, count: 5 }, { name: 'Mít', alive: true, count: 3 }, { name: 'Erik', alive: true, count: 7 }, { name: 'Linh', alive: false, count: 0 }]
    };
    S.sitNext = ['Huy'];
  }
  function talaMid() {
    Math.random = seeded(7);
    claimAll(['Nam', 'Mít', 'Erik', 'Linh']);
    S.gameId = 'tala';
    S.tlOpts = { hands: 0, turnSec: 30 };
    Gm.start(S);
    // advance a few real bot moves so every seat has discards on the felt
    let now = Date.now();
    for (let i = 0; i < 16 && !S.tl.result; i++) {
      const n = Gm.needed(S)[0]; if (!n) break;
      const m = Gm.botMove(S, n); if (!m || Gm.act(S, n, m, now)) break;
      now += 150;
    }
    if (S.tl.deadline) S.tl.deadline = Date.now() + 22000;
    S.events = [];
    addWatch(['Huy', 'Thu']);
  }
  function talaOver() {
    Math.random = seeded(7);
    claimAll(['Nam', 'Mít', 'Erik', 'Linh']);
    S.gameId = 'tala';
    S.tlOpts = { hands: 0, turnSec: 30 };
    Gm.start(S);
    let now = Date.now();
    for (let i = 0; i < 3000 && !(S.tl.handNo >= 3 && S.tl.result); i++) {
      const n = Gm.needed(S)[0]; if (!n) break;
      const m = Gm.botMove(S, n); if (!m || Gm.act(S, n, m, now)) break;
      now += 150;
    }
    for (const p of S.players) { if (!Gm.act(S, p.name, { type: 'endgame' }, now)) break; }
    if (S.phase !== 'over') { S.phase = 'over'; S.winner = S.players[0].name; }
    F.lobbyIn = 21000;
    S.events = [];
    addWatch(['Huy', 'Thu']);
    S.sitNext = ['Huy'];
  }
  return {
    rmlobby: () => {
      claimAll(['Nam', 'Mít', 'Erik', 'Linh']);
      addWatch(['Huy', 'Thu']);
      S.events = [];
    },
    rmovercap: () => {
      claimAll(['Nam', 'Mít', 'Erik', 'Linh', 'Huy', 'Thu']);
      S.gameId = 'tala';
      S.events = [];
    },
    rmphaowatch: () => { phaoMid(); },
    rmphaositnext: () => { phaoMid(); S.sitNext = ['Huy']; },
    rmphaoover: () => { phaoOver(); },
    rmtalawatch: () => { talaMid(); },
    rmtalaover: () => { talaOver(); },
    rmtvwatch: () => { phaoMid(); S.turn = 0; }
  };
});
