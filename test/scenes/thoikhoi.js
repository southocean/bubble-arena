/* Thôi Khỏi harness rigs. Nam is c0. A seeded game; the bots (Nam too) play real engine moves until the moment we want.
   Scene txrec is the recording: a fresh game, Nam + 3 bots (record.mjs GEN_AUTO plays it). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const N4 = ['Nam', 'Mít', 'Erik', 'Linh'], N5 = N4.concat(['Huy']), N7 = N5.concat(['Thu', 'Khang']), N3 = ['Nam', 'Mít', 'Linh'];
  const P = n => S.players.find(p => p.name === n);
  function start(names, seed, o) { Math.random = seeded(seed || 11); S.gameId = 'thoikhoi'; claimAll(names || N4); S.txOpts = Object.assign({ turnSec: 12 }, o || {}); Gm.start(S); }
  // bots play until cond() holds while it is someone's turn (beats tick through)
  function until(cond, max) {
    for (let k = 0; k < (max || 4000) && S.phase === 'play'; k++) {
      const who = Gm.needed(S);
      if (who.length && cond()) return true;
      if (!who.length) { Gm.tick(S, S.tx.deadline); continue; }
      // Nam (seat c0) plays a little greedier than the bots so the shots show Nam with runs, not an empty purse
      const nm = who[0] === 'Nam' && S.players[0].chips > 0 ? (window.ThoiKhoi.cost(S.players[0].cards, S.tx.card) - S.tx.pot <= 9 ? { type: 'take' } : { type: 'pass' }) : null;
      Gm.act(S, who[0], nm || Gm.botMove(S, who[0]), Date.now());
    }
    return false;
  }
  const turnOf = n => () => S.players[S.tx.turn].name === n;
  const done = ms => { if (S.tx && S.tx.stage === 'turn') S.tx.deadline = later(ms || 9000); S.events = []; };
  // walk to Nam's turn after k takes; passes for everyone else until Nam's turn comes
  const namAfter = k => until(() => S.tx.takes.length >= k && turnOf('Nam')());
  // set the pot to n by paying the difference out of the others' purses (richest first): xu stay conserved
  function potTo(n, keep) {
    while (S.tx.pot < n) { const p = S.players.filter(q => q.name !== (keep || 'Nam') && q.chips > 0).sort((a, b) => b.chips - a.chips)[0]; if (!p) break; p.chips--; S.tx.pot++; }
  }
  // put card c face up (out of the deck and every hand)
  function faceUp(c) {
    if (S.tx.card === c) return;
    S.tx.deck = S.tx.deck.filter(x => x !== c); if (S.tx.out.indexOf(c) >= 0) { S.tx.out = S.tx.out.filter(x => x !== c).concat(S.tx.deck.splice(-1)).sort((x, y) => x - y); } S.players.forEach(p => { p.cards = p.cards.filter(x => x !== c); });
    if (S.tx.card != null) S.tx.deck.push(S.tx.card); S.tx.card = c;
  }
  function toEnd(names, seed) { start(names, seed); until(() => false); F.lobbyIn = 26000; S.events = []; }
  return {
    txlobby: () => { S.gameId = 'thoikhoi'; claimAll(N4); S.events = []; },
    txlobby7: () => { S.gameId = 'thoikhoi'; claimAll(N7); S.txOpts = { turnSec: 8 }; S.events = []; },
    // the first card, Nam to play
    txfirst: () => { start(N5, 3); S.tx.turn = 0; done(10000); },
    // mid-game, Nam decides; a pot on the card
    txturn: () => { start(N5, 5); namAfter(7); done(8000); },
    // Nam's turn on a card that extends Nam's run: the neighbours glow, the peek is cheap
    txrun: () => { start(N5, 7); namAfter(6); const nm = P('Nam'); if (!nm.cards.length) nm.cards = [17]; const c = nm.cards[nm.cards.length - 1] + 1;
      S.tx.deck = S.tx.deck.filter(x => x !== c); if (S.tx.card !== c) { S.players.forEach(p => { p.cards = p.cards.filter(x => x !== c); }); S.tx.deck.push(S.tx.card); S.tx.card = c; }
      S.tx.pot = 2; done(7000); },
    // someone else thinks; the pile has grown
    txwait: () => { start(N5, 5); until(() => S.tx.takes.length >= 6 && !turnOf('Nam')() && S.tx.pot >= 4); done(6000); },
    // a fat pile on a high card, Nam's turn
    txpile: () => { start(N5, 9); namAfter(5); if (S.tx.card < 25) faceUp(S.tx.deck.find(x => x >= 26) || S.tx.card); potTo(13); done(9000); },
    // Nam holds 17 and 19; 18 is up: taking it bridges the two runs (the score goes down)
    txbridge: () => { start(N4, 23); namAfter(4); const nm = P('Nam'); [17, 19].forEach(c => { faceUp(c); S.tx.card = null; S.tx.deck = S.tx.deck.filter(x => x !== c); nm.cards.push(c); });
      nm.cards.sort((a, b) => a - b); faceUp(18); potTo(2); done(9000); },
    // the card has gone round the table once (4 players, 7 xu on it); Nam's Thôi khỏi completes the second lap
    txlap: () => { start(N4, 29); namAfter(3); potTo(7); S.tx.passRun = 7; done(9000); },
    // Mít's turn on a 33 with one xu: taking it hurts
    txouch: () => { start(N4, 31); until(() => S.tx.takes.length >= 3 && turnOf('Mít')()); faceUp(33); S.tx.pot = 0; potTo(1, 'Mít'); done(9000); },
    // the last card: Nam's turn
    txlast: () => { start(N4, 21); until(() => S.tx.deck.length === 0); S.tx.turn = 0; done(9000); },
    // Nam is broke: Lấy wears the clock
    txbroke: () => { start(N4, 13); namAfter(8); P('Nam').chips = 0; done(7000); },
    txtook: () => { start(N5, 5); namAfter(7); S.events = []; },
    // the table at its smallest and largest
    txmin: () => { start(N3, 17); namAfter(9); done(9000); },
    txmax: () => { start(N7, 19); namAfter(10); done(5000); },
    txmaxwait: () => { start(N7, 19); until(() => S.tx.takes.length >= 14 && !turnOf('Nam')() && S.tx.pot >= 2); done(6000); },
    // late game: few cards left
    txlate: () => { start(N4, 21); until(() => S.tx.deck.length <= 3); S.tx.turn = 0; done(9000); },
    txend: () => toEnd(N5, 5),
    txend7: () => toEnd(N7, 19),
    txend3: () => toEnd(N3, 17),
    // the recording: a fresh 4-player game; record.mjs GEN_AUTO plays every seat (Nam with real taps)
    txrec: () => { start(N4, Date.now() % 1000, { turnSec: 12 }); S.tx.turn = 1; S.tx.deadline = later(12000); S.events = []; }
  };
});
