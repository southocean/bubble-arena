/* Chợ Ngọc harness rigs. 4 merchants by default: Nam Mít Erik Linh (seat order). Every state is reached with real engine
   moves: every seat (Nam too) is played by botMove on a virtual clock until the moment, then the stage's timestamps are
   shifted so the moment began `ago` ms before now; beats and clocks then hold still (no ?live).
   cqrec is the recording (record.mjs GEN_AUTO): a fresh game, Nam + 3 bots. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const N4 = ['Nam', 'Mít', 'Erik', 'Linh'], N5 = N4.concat(['Huy']), N3 = ['Nam', 'Mít', 'Erik'];
  let t = 0;
  const g = () => S.cq;
  const A = (n, m) => { const e = Gm.act(S, n, m, t); if (e) console.warn('cq scene:', n, JSON.stringify(m), e); return e; };
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 7); S.gameId = 'chongoc'; claimAll(o.names || N4);
    S.cqOpts = Object.assign({ bidSec: 25 }, o.opts || {}); Gm.start(S); t = Date.now() - 3600000;
  }
  // one step: whoever is needed moves (bots, or the scene's own pick for Nam), or the next beat/clock passes
  function step(force) {
    if (S.phase !== 'play') return false;
    const need = Gm.needed(S);
    if (need.length) {
      const n = need.find(x => x !== 'Nam') || need[0], m = (force && force(n)) || Gm.botMove(S, n);
      if (!m) return false; A(n, m); t += 1500; return true;
    }
    if (!g().deadline) return false;
    t = Math.max(t, g().deadline); Gm.tick(S, t); return true;
  }
  function until(f, force) { let i = 0; while (i++ < 4000 && S.phase === 'play' && !f()) if (!step(force)) break; return S.phase === 'play' && f(); }
  // the moment began `ago` ms before now; its clock shows `left` ms (or holds still far away)
  function anchor(ago, left) { const G = g(), now = Date.now(); G.stageAt = now - (ago || 0); G.deadline = left != null ? now + left : (G.deadline ? later(600000) : null); }
  const done = () => { S.events = []; };
  // try seeds until the moment is reached
  function find(o, f, force) { for (let sd = o.seed || 1; sd < (o.seed || 1) + 80; sd++) { start(Object.assign({}, o, { seed: sd })); if (until(f, force)) return true; } return false; }
  const st = () => g().stage, lot = () => g().lot;
  // Nam buys: he outbids everyone (and everyone else plays as a bot)
  const namBuys = n => { if (n !== 'Nam') return null; const G = g(); if (G.stage === 'bid') return { type: 'bid', amt: Math.min(G.coins.Nam, 9) }; if (G.stage === 'turn') { const h = G.high ? G.high.amt : 0; return G.coins.Nam > h ? { type: 'bid', amt: h + 1 + (h ? 0 : 4) } : { type: 'pass' }; } return null; };
  const toEnd = (o, why) => { for (let sd = o.seed || 1; sd < (o.seed || 1) + 80; sd++) { start(Object.assign({}, o, { seed: sd })); until(() => false); if (!why || g().why === why) break; } F.lobbyIn = 26000; done(); };
  return {
    cqlobby: () => { S.gameId = 'chongoc'; claimAll(N4); S.events = []; },
    cqlobby5: () => { S.gameId = 'chongoc'; claimAll(N5); S.cqOpts = { bidSec: 0 }; S.events = []; },
    // a lot just turned over
    cqshow: () => { find({ seed: 3 }, () => st() === 'show' && g().cardNo >= 3 && lot().n === 2); anchor(900); done(); },
    // once around: Nam's turn, two have spoken
    cqturn: () => { find({ seed: 2 }, () => st() === 'turn' && g().order[g().turnIx] === 'Nam' && g().moves.filter(m => m.amt != null).length >= 1 && g().cardNo >= 2); anchor(4000, 19000); done(); },
    cqturnwait: () => { find({ seed: 4 }, () => st() === 'turn' && g().order[g().turnIx] !== 'Nam' && g().moves.length >= 1 && g().order.indexOf('Nam') < g().turnIx); anchor(3000, 16000); done(); },
    // sealed: Nam to bid, two envelopes in
    cqbid: () => { find({ seed: 5 }, () => st() === 'bid' && Object.keys(g().bids).length >= 2 && !('Nam' in g().bids) && g().cardNo >= 2); anchor(6000, 17000); done(); },
    cqbidded: () => { find({ seed: 6 }, () => st() === 'bid' && Object.keys(g().bids).length === 0 && g().cardNo >= 2); A('Nam', { type: 'bid', amt: Math.min(6, g().coins.Nam) }); A('Mít', Gm.botMove(S, 'Mít')); anchor(8000, 14000); done(); },
    // sealed: every envelope in (the ✓ beat), mid-opening, opened + the hammer
    // the moment begins a little in the future: the shot lands inside the 900 ms ✓ beat however slow the page is
    cqdone: () => { find({ seed: 7 }, () => st() === 'sold' && g().sale.bids && g().sale.price > 0); anchor(-2500); done(); },
    cqopen: () => { find({ seed: 7 }, () => st() === 'sold' && g().sale.bids && g().sale.price > 0); anchor(500); done(); },
    cqsoldsealed: () => { find({ seed: 7 }, () => st() === 'sold' && g().sale.bids && g().sale.price > 0); anchor(3300); done(); },
    // once around: sold to someone, paid to the người rao
    cqsold: () => { find({ seed: 8 }, () => st() === 'sold' && !g().sale.bids && g().sale.to && g().sale.to !== 'Nam' && g().sale.who !== 'Nam'); anchor(1200); done(); },
    // once around: the người rao outbids everyone and pays the market
    cqaucwins: () => { find({ seed: 9 }, () => st() === 'sold' && !g().sale.bids && g().sale.who === g().sale.by && g().sale.price > 0); anchor(1500); done(); },
    // Nam is người rao and answers last: passing sells at the high bid (Bán N)
    cqsell: () => { find({ seed: 18 }, () => st() === 'turn' && g().order[g().turnIx] === 'Nam' && g().lot.by === 'Nam' && g().high); anchor(3000, 17000); done(); },
    // long names in the seat chips and on the ladder
    cqlong: () => { find({ seed: 19, names: ['Nam', 'Nguyễn Thị Minh Khai', 'Bartholomew', 'Thanh Hương'] }, () => st() === 'turn' && g().order[g().turnIx] !== 'Nam' && g().moves.length >= 2); anchor(3000, 16000); done(); },
    // Nam bought: pick a gem to lay face up
    cqreveal: () => { find({ seed: 10 }, () => st() === 'reveal' && g().sale.who === 'Nam' && Object.values(g().hands.Nam).filter(x => x).length >= 3, namBuys); anchor(2000, 16000); done(); },
    // Nam bought and holds a colour that is one gem from the close: the tile says chốt
    cqrevealhot: () => { const holds3 = () => Object.keys(g().hands.Nam).some(c => g().hands.Nam[c] > 0 && g().market[c] === 3);
      // buyers push colours up to 3 (never 4); Nam buys once he holds a colour sitting at 3
      const f = n => { const G = g(); if (G.stage === 'reveal' && G.sale.who === n && n !== 'Nam') { const h = G.hands[n]; const cs = Object.keys(h).filter(c => h[c] > 0 && G.market[c] < 3).sort((a, b) => G.market[b] - G.market[a]); return cs.length ? { type: 'lay', c: cs[0] } : null; }
        return n === 'Nam' && holds3() ? namBuys(n) : null; };
      find({ seed: 64 }, () => st() === 'reveal' && g().sale.who === 'Nam' && holds3(), f); anchor(2000, 16000); done(); },
    cqrevealwait: () => { find({ seed: 11 }, () => st() === 'reveal' && g().sale.who !== 'Nam'); anchor(2000, 15000); done(); },
    // the gem goes face up; the column shifts
    cqmarket: () => { find({ seed: 12 }, () => st() === 'market' && g().last && g().last.to >= 2 && g().cardNo >= 4); anchor(450); done(); },
    cqmarketend: () => { find({ seed: 12 }, () => st() === 'market' && g().last && g().last.to >= 2 && g().cardNo >= 4); anchor(2600); done(); },
    // late in the market: phiên 10 of 12, the chart filling up, Nam's turn to bid
    cqlate: () => { find({ seed: 13 }, () => (st() === 'turn' && g().order[g().turnIx] === 'Nam' || st() === 'bid' && !('Nam' in g().bids)) && g().cardNo >= 10); anchor(3000, 18000); done(); },
    cq5: () => { find({ seed: 14, names: N5 }, () => st() === 'turn' && g().order[g().turnIx] === 'Nam' && g().moves.length >= 2); anchor(3000, 18000); done(); },
    cq5sealed: () => { find({ seed: 15, names: N5 }, () => st() === 'sold' && g().sale.bids); anchor(3200); done(); },
    cq3: () => { find({ seed: 16, names: N3 }, () => st() === 'bid' && !('Nam' in g().bids) && g().cardNo >= 3); anchor(5000, 18000); done(); },
    cqnoclock: () => { find({ seed: 17, opts: { bidSec: 0 } }, () => st() === 'turn' && g().order[g().turnIx] === 'Nam'); anchor(3000); done(); },
    cqend: () => toEnd({ seed: 21 }, 'deck'),
    cqend3: () => toEnd({ seed: 31, names: N3 }),
    cqend5: () => toEnd({ seed: 41, names: N5 }),
    // a colour hits 4 face up (chốt chợ) and closes the market
    cqendtop: () => {
      // every buyer lays the hottest colour they hold, so one colour climbs to 5 (it rarely happens on its own)
      const hot = n => { const G = g(); if (G.stage !== 'reveal' || G.sale.who !== n) return null; const h = G.hands[n]; const cs = Object.keys(h).filter(c => h[c] > 0).sort((a, b) => G.market[b] - G.market[a]); return cs.length ? { type: 'lay', c: cs[0] } : null; };
      for (let sd = 51; sd < 200; sd++) { start({ seed: sd }); until(() => false, hot); if (g().why === 'top') break; }
      F.lobbyIn = 26000; done();
    },
    // chốt chợ: every buyer lays their hottest colour until one reaches the top; the moment it lands
    cqclose: () => { const hot = n => { const G = g(); if (G.stage !== 'reveal' || G.sale.who !== n) return null; const h = G.hands[n]; const cs = Object.keys(h).filter(c => h[c] > 0).sort((a, b) => G.market[b] - G.market[a]); return cs.length ? { type: 'lay', c: cs[0] } : null; };
      find({ seed: 61 }, () => st() === 'market' && g().last && g().market[g().last.c] >= 4, hot); anchor(1400); done(); },
    // one colour is a gem from the close, Nam to bid
    cqhot: () => { find({ seed: 62 }, () => (st() === 'turn' && g().order[g().turnIx] === 'Nam' || st() === 'bid' && !('Nam' in g().bids)) && Object.values(g().market).some(x => x === 3)); anchor(3000, 17000); done(); },
    // sealed: a tie, settled for the người rao (or the seat nearest them)
    cqtie: () => { find({ seed: 63 }, () => st() === 'sold' && g().sale.bids && g().sale.price > 0 && Object.values(g().sale.bids).filter(x => x === g().sale.price).length > 1); anchor(3400); done(); },
    cqrec: () => { Math.random = seeded(23); S.gameId = 'chongoc'; claimAll(N4); S.cqOpts = { bidSec: 25 }; Gm.start(S); done(); }
  };
});
