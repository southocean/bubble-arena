/* Chợ Ngọc: the night jewel market (genre: hidden-value gem auctions, like Mega Gems / Sapphire). Pure state machine on
   the room (s.cq). 3–5 merchants.
   Five gems, six of each (30). Everyone holds a few gems in secret (the stash). The market shows gems face up: the more
   of a colour lies face up, the more every gem of that colour is worth when the market closes (one chart for all
   colours: 0 1 2 3 4 5 face up → 0 2 5 9 14 20 xu).
   A round (phiên): the next merchant in seat order is the người rao (auctioneer). The next auction card turns over with
   1–2 gems from the bag on it, and one of two auction types:
     Một vòng  (once around) starting left of the người rao, each merchant once bids higher or passes; the người rao
               answers last. The winner pays the người rao (the người rao who wins pays the market).
     Giá kín   (sealed) everyone, the người rao too, bids once in secret; the envelopes open together. The highest wins
               (a tie goes to the người rao, then on round the table) and pays the market.
   Nobody bids → the người rao takes the lot for nothing.
   The winner takes the gems into their stash, claims any mission scroll they now complete (bonus xu from the market),
   then lays ONE gem from their stash face up in the market: that colour's value climbs a column.
   The market closes when the auction cards run out (everyone rao the same number of times), the bag can't fill the next card, or a colour reaches 5 face up.
   Every stash is sold at the chart; xu + gems, the richest merchant wins (tie: more xu).
   Stages: show (the card turns, a beat) → bid (sealed) | turn (once around) → sold (a beat: envelopes, gavel, coins,
   gems, scroll) → reveal (the winner picks a gem) → market (a beat: the gem goes face up, the column shifts) → show …
   Money: every xu is a merchant's or the market's (bank, may go below 0 when it pays scrolls): coins + bank is constant.
   Browser: window.ChoNgoc = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const GEMS = ['ruby', 'sapphire', 'emerald', 'amethyst', 'topaz'];
    const GEM_NAMES = { ruby: 'Hồng ngọc', sapphire: 'Lam ngọc', emerald: 'Lục bảo', amethyst: 'Thạch anh', topaz: 'Hoàng ngọc' };
    const PER = 6;                         // gems of each colour
    const CHART = [0, 2, 5, 9, 14, 20];     // face up in the market → xu per gem at the close
    const TOP = CHART.length - 1;           // a colour at 5 face up closes the market
    const COINS = 20;                       // each merchant starts with
    const HAND = { 3: 3, 4: 3, 5: 2 };      // secret gems dealt to each merchant
    const TYPES = { round: 'Một vòng', sealed: 'Giá kín' };
    // the auction deck: every merchant is người rao the same number of times (3p 4 laps, 4p and 5p 3 laps: 12 / 12 / 15
    // cards), half once around, half sealed; four of them carry two gems (the bag holds just enough)
    const LAPS = { 3: 4, 4: 3, 5: 3 }, DOUBLES = 4;
    function makeDeck(n) {
      const N = n * LAPS[n], out = [];
      for (let i = 0; i < N; i++) out.push({ t: i % 2 ? 'sealed' : 'round', n: i < DOUBLES ? 2 : 1 });
      return shuffle(out);
    }
    // mission scrolls: three are laid out at the start, the first merchant to hold the set claims it (once)
    const MISSIONS = [
      { kind: 'pair', bonus: 5 },     // 2 of one named colour
      { kind: 'trio3', bonus: 7 },    // 3 named different colours
      { kind: 'three', bonus: 8 },    // 3 of any one colour
      { kind: 'five', bonus: 12 },    // all 5 colours
      { kind: 'twopair', bonus: 7 }   // 2 + 2 of two colours
    ];
    const DEFAULTS = { bidSec: 25 };
    const OPTS_OK = { bidSec: [15, 25, 0] };
    const SHOW_MS = 1700;     // the card turns over and its gems appear
    const DONE_MS = 900;      // the last envelope ✓ shows before they open (NAM-NGU §5b)
    const SOLD_MS = 2600;     // gavel, coins to the seller, gems to the winner
    const OPEN_MS = 1400;     // sealed: the envelopes open first
    const SCROLL_MS = 1100;   // a mission scroll flies to the winner
    const MARKET_MS = 2100;   // the gem goes face up, the column shifts
    const REVEAL_MS = 20000;  // the winner's pick (only with clocks on)
    const LAST_MS = 1200;     // the final market beat is a little longer before the sell-off
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.cqOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const live = s => s.players.filter(p => !p.gone);
    const zero = () => { const o = {}; GEMS.forEach(c => { o[c] = 0; }); return o; };
    const count = h => GEMS.reduce((a, c) => a + (h[c] || 0), 0);
    const worth = (g, h) => GEMS.reduce((a, c) => a + (h[c] || 0) * CHART[g.market[c]], 0);

    function makeMissions() {
      const kinds = shuffle(MISSIONS.slice()).slice(0, 3), cols = shuffle(GEMS.slice());
      return kinds.map((m, i) => {
        const o = { id: i, kind: m.kind, bonus: m.bonus, by: null };
        if (m.kind === 'pair') o.need = [cols[0], cols[0]];
        if (m.kind === 'trio3') o.need = [cols[1], cols[2], cols[3]];
        return o;
      });
    }
    function meets(m, h) {
      if (m.kind === 'pair') return (h[m.need[0]] || 0) >= 2;
      if (m.kind === 'trio3') return m.need.every(c => (h[c] || 0) >= 1);
      if (m.kind === 'three') return GEMS.some(c => (h[c] || 0) >= 3);
      if (m.kind === 'five') return GEMS.every(c => (h[c] || 0) >= 1);
      if (m.kind === 'twopair') return GEMS.filter(c => (h[c] || 0) >= 2).length >= 2;
      return false;
    }

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 3) return 'Cần ít nhất 3 người';
      if (names.length > 5) return 'Chợ Ngọc dành cho 3–5 người';
      const n = names.length;
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(nm => ({ name: nm, chips: 0, alive: true, place: null, hand: [] }));
      const bag = shuffle([].concat(...GEMS.map(c => Array(PER).fill(c))));
      const g = s.cq = { n, bag, market: zero(), hands: {}, coins: {}, bank: 0, total: n * COINS,
        deck: makeDeck(n), cardNo: 0, cards: n * LAPS[n],
        auc: rnd(n), lot: null, stage: null, bids: {}, order: [], turnIx: 0, high: null, moves: [], sale: null, last: null,
        missions: makeMissions(), sales: [], reveals: [], startMarket: null, stageAt: null, deadline: null, why: null, winners: [] };
      names.forEach(nm => { g.hands[nm] = zero(); g.coins[nm] = COINS; for (let k = 0; k < HAND[n]; k++) g.hands[nm][bag.pop()]++; });
      g.market[bag.pop()]++; // one gem opens the market
      g.startMarket = Object.assign({}, g.market);
      log(s, '💍 Chợ Ngọc · ' + n + ' người');
      g.auc = (g.auc + n - 1) % n; // next() moves it on to the first người rao
      next(s, Date.now(), true);
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.cq = null; return E.again(s); }

    const auctioneer = s => s.players[s.cq.auc].name;
    function nextSeat(s, i) { const n = s.players.length; for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (!s.players[j].gone) return j; } return i; }
    // the bidding order from the người rao: once around starts left of them and ends with them
    function ringFrom(s, i) { const out = [], n = s.players.length; for (let k = 1; k <= n; k++) { const p = s.players[(i + k) % n]; if (!p.gone) out.push(p.name); } return out; }
    const closing = g => GEMS.some(x => g.market[x] >= TOP) || g.cardNo >= g.deck.length || g.bag.length < g.deck[g.cardNo].n;

    // the next round: the market closes, or the next người rao turns the next card
    function next(s, now, first) {
      const g = s.cq;
      if (!first) {
        if (GEMS.some(c => g.market[c] >= TOP)) { finish(s, 'top'); return; }
        if (g.cardNo >= g.deck.length) { finish(s, 'deck'); return; }
        if (g.bag.length < g.deck[g.cardNo].n) { finish(s, 'bag'); return; }
      }
      const card = g.deck[g.cardNo++];
      g.auc = nextSeat(s, g.auc);
      g.lot = { t: card.t, n: card.n, gems: g.bag.splice(g.bag.length - card.n, card.n), by: auctioneer(s), no: g.cardNo };
      g.bids = {}; g.high = null; g.moves = []; g.sale = null; g.order = ringFrom(s, g.auc); g.turnIx = 0;
      g.stage = 'show'; g.stageAt = now; g.deadline = now + SHOW_MS;
      log(s, '🔔 Phiên ' + g.cardNo + ' · ' + g.lot.by + ' rao ' + g.lot.gems.map(c => GEM_NAMES[c]).join(' + ') + ' · ' + TYPES[card.t]);
      ev(s, { type: 'lot', no: g.cardNo, by: g.lot.by, t: card.t, gems: g.lot.gems.slice() });
    }
    function toBid(s, now) {
      const g = s.cq, sec = opts(s).bidSec;
      g.stageAt = now;
      if (g.lot.t === 'sealed') {
        g.stage = 'bid'; g.deadline = sec ? now + sec * 1000 : null;
        s.players.forEach(p => { if (p.gone) g.bids[p.name] = 0; });
        ev(s, { type: 'bidopen' });
        if (allBid(s)) open(s, now);
      } else { g.stage = 'turn'; g.turnIx = 0; startTurn(s, now); }
    }
    const turnName = s => s.cq.order[s.cq.turnIx];
    function startTurn(s, now) {
      const g = s.cq, sec = opts(s).bidSec;
      while (g.turnIx < g.order.length && byName(s, g.order[g.turnIx]).gone) { g.moves.push({ who: g.order[g.turnIx], amt: null }); g.turnIx++; }
      if (g.turnIx >= g.order.length) { settleRound(s, now); return; }
      g.deadline = sec ? now + sec * 1000 : null; g.stageAt = now;
      ev(s, { type: 'turn', who: turnName(s), high: g.high ? g.high.amt : 0 });
    }
    const allBid = s => s.players.every(p => p.name in s.cq.bids);
    // sealed: the envelopes open (after the DONE beat, all ✓ on screen first); ties go to the người rao, then round the table
    function open(s, now) {
      const g = s.cq, ring = [g.lot.by].concat(g.order.filter(n => n !== g.lot.by));
      let best = null; ring.forEach(n => { const b = g.bids[n] || 0; if (!best || b > best.amt) best = { who: n, amt: b }; });
      sell(s, best.who, best.amt, null, now, Object.assign({}, g.bids));
    }
    function settleRound(s, now) {
      const g = s.cq;
      if (g.high) sell(s, g.high.who, g.high.amt, g.high.who === g.lot.by ? null : g.lot.by, now, null);
      else sell(s, g.lot.by, 0, null, now, null);
    }
    // the hammer falls: the price moves, the gems go to the winner, any mission scroll they now complete
    function sell(s, who, price, to, now, bids) {
      const g = s.cq, h = g.hands[who];
      g.coins[who] -= price; if (to) g.coins[to] += price; else g.bank += price;
      g.lot.gems.forEach(c => { h[c]++; });
      const claimed = [];
      g.missions.forEach(m => { if (!m.by && meets(m, h)) { m.by = who; g.coins[who] += m.bonus; g.bank -= m.bonus; claimed.push({ id: m.id, bonus: m.bonus }); } });
      const anyBid = !!g.high || !!(bids && Object.keys(bids).some(n => bids[n] > 0));
      g.sale = { who, price, to, free: !anyBid, bids, claimed, t: g.lot.t, gems: g.lot.gems.slice(), by: g.lot.by, no: g.lot.no, moves: g.moves.slice() };
      g.sales.push({ no: g.lot.no, t: g.lot.t, gems: g.lot.gems.slice(), by: g.lot.by, who, price, to });
      const done = g.lot.t === 'sealed' ? DONE_MS : 0;
      g.stage = 'sold'; g.stageAt = now; g.deadline = now + done + (bids ? OPEN_MS : 0) + SOLD_MS + claimed.length * SCROLL_MS;
      log(s, '🔨 ' + who + (price ? ' mua ' + price + ' xu' : ' lấy không') + (to ? ' · trả ' + to : ''));
      ev(s, { type: 'sold', who, price, to, by: g.lot.by, t: g.lot.t, gems: g.lot.gems.slice(), bids: bids ? Object.assign({}, bids) : null, claimed: claimed.slice(), done, free: !anyBid });
    }
    function toReveal(s, now) {
      const g = s.cq, who = g.sale.who, sec = opts(s).bidSec;
      g.stage = 'reveal'; g.stageAt = now; g.deadline = sec ? now + REVEAL_MS : null;
      ev(s, { type: 'pick', who });
      if (byName(s, who).gone) layGem(s, who, bestReveal(s, who), now);
    }
    function layGem(s, who, c, now) {
      const g = s.cq;
      g.hands[who][c]--; const from = g.market[c]; g.market[c]++;
      g.last = { who, c, from, to: g.market[c], no: g.lot.no };
      g.reveals.push({ who, c, to: g.market[c], no: g.lot.no });
      const end = closing(g);
      g.stage = 'market'; g.stageAt = now; g.deadline = now + MARKET_MS + (end ? LAST_MS : 0);
      log(s, '💎 ' + who + ' bày ' + GEM_NAMES[c] + ' · ' + CHART[from] + ' → ' + CHART[g.market[c]] + ' xu');
      ev(s, { type: 'market', who, c, from, to: g.market[c], last: end });
    }
    function finish(s, why) {
      const g = s.cq; g.stage = 'end'; g.deadline = null; g.why = why || null; s.phase = 'over';
      const tot = n => g.coins[n] + worth(g, g.hands[n]);
      const ranked = s.players.slice().sort((a, b) => tot(b.name) - tot(a.name) || g.coins[b.name] - g.coins[a.name]);
      let place = 0, lastK = null;
      ranked.forEach((p, i) => { const k = tot(p.name) + '/' + g.coins[p.name]; if (k !== lastK) { place = i + 1; lastK = k; } p.place = place; p.chips = tot(p.name); });
      g.winners = ranked.filter(p => p.place === 1).map(p => p.name); s.winner = g.winners[0] || null;
      log(s, why === 'host' ? '🛑 Chợ đóng sớm' : '🏮 Chợ tan · ' + s.winner + ' giàu nhất');
      ev(s, { type: 'gameover', why, winners: g.winners.slice() });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.cq, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'Không có ván nào';
      if (!p || p.gone) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được'; finish(s, 'host'); return null; }
      if (msg.type === 'bid') {
        const amt = Math.floor(+msg.amt);
        if (!(amt >= 0)) return 'Giá không hợp lệ';
        if (amt > g.coins[name]) return 'Không đủ xu';
        if (g.stage === 'bid') {
          if (name in g.bids) return 'Bạn đã trả giá';
          g.bids[name] = amt; ev(s, { type: 'sealed', who: name });
          if (allBid(s)) open(s, now);
          return null;
        }
        if (g.stage === 'turn') {
          if (turnName(s) !== name) return 'Chưa tới lượt bạn';
          if (amt === 0) return act(s, name, { type: 'pass' }, now);
          if (amt <= (g.high ? g.high.amt : 0)) return 'Phải trả cao hơn ' + (g.high ? g.high.amt : 0);
          g.high = { who: name, amt }; g.moves.push({ who: name, amt });
          ev(s, { type: 'raise', who: name, amt }); g.turnIx++; startTurn(s, now);
          return null;
        }
        return 'Chưa tới lúc trả giá';
      }
      if (msg.type === 'pass') {
        if (g.stage === 'bid') return act(s, name, { type: 'bid', amt: 0 }, now);
        if (g.stage !== 'turn') return 'Chưa tới lúc trả giá';
        if (turnName(s) !== name) return 'Chưa tới lượt bạn';
        g.moves.push({ who: name, amt: null }); ev(s, { type: 'passed', who: name });
        g.turnIx++; startTurn(s, now); return null;
      }
      if (msg.type === 'lay') {
        if (g.stage !== 'reveal') return 'Chưa tới lúc bày ngọc';
        if (g.sale.who !== name) return 'Người mua bày ngọc';
        if (GEMS.indexOf(msg.c) < 0 || !g.hands[name][msg.c]) return 'Bạn không có viên này';
        layGem(s, name, msg.c, now); return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.cq;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      const at = g.deadline;
      if (g.stage === 'show') toBid(s, at);
      else if (g.stage === 'bid') { s.players.forEach(p => { if (!(p.name in g.bids)) g.bids[p.name] = 0; }); open(s, at); }
      else if (g.stage === 'turn') { const w = turnName(s); g.moves.push({ who: w, amt: null }); ev(s, { type: 'passed', who: w, auto: true }); g.turnIx++; startTurn(s, at); }
      else if (g.stage === 'sold') toReveal(s, at);
      else if (g.stage === 'reveal') layGem(s, g.sale.who, bestReveal(s, g.sale.who), at);
      else if (g.stage === 'market') next(s, at);
      else return false;
      return true;
    }
    const due = s => (s.phase === 'play' && s.cq && s.cq.deadline ? [s.cq.deadline] : []);
    function needed(s) {
      const g = s.cq; if (!g || s.phase !== 'play') return [];
      if (g.stage === 'bid') return live(s).map(p => p.name).filter(n => !(n in g.bids));
      if (g.stage === 'turn') return [turnName(s)];
      if (g.stage === 'reveal') return [g.sale.who];
      return [];
    }

    /* ---------- bots ---------- */
    // what a gem of colour c should be worth at the close, as merchant `me` sees it: the face-up count now, plus the share
    // of the reveals still to come that this colour can expect from the gems `me` hasn't seen (it knows its own stash)
    function estimate(s, me) {
      const g = s.cq, mine = g.hands[me], left = Math.max(0, Math.min(g.deck.length - g.cardNo + 1, Math.floor((g.bag.length + 1) / 1.4)));
      const unseen = {}; let U = 0;
      GEMS.forEach(c => { unseen[c] = Math.max(0, PER - g.market[c] - mine[c]); U += unseen[c]; });
      const top = GEMS.slice().sort((a, b) => mine[b] - mine[a])[0], out = {};
      GEMS.forEach(c => {
        let e = g.market[c] + (U ? left * 0.75 * unseen[c] / U : 0) + (c === top && mine[c] >= 2 ? 0.6 : 0);
        e = Math.max(g.market[c], Math.min(TOP, e));
        const lo = Math.floor(e), hi = Math.min(TOP, lo + 1);
        out[c] = CHART[lo] + (CHART[hi] - CHART[lo]) * (e - lo);
      });
      return out;
    }
    // the gem worth laying face up: what the climb adds to the rest of the stash, minus the gem given up
    function revealScore(g, h, est, c) { const m = g.market[c]; return (h[c] - 1) * (CHART[Math.min(TOP, m + 1)] - CHART[m]) - est[c] * 0.6; }
    function bestReveal(s, who) {
      const g = s.cq, h = g.hands[who], est = estimate(s, who);
      let best = null, bs = -1e9;
      GEMS.forEach(c => { if (!h[c]) return; const sc = revealScore(g, h, est, c) + Math.random() * 0.3; if (sc > bs) { bs = sc; best = c; } });
      return best;
    }
    function lotValue(s, me) {
      const g = s.cq, est = estimate(s, me), h = Object.assign({}, g.hands[me]);
      let v = 0;
      g.lot.gems.forEach(c => { v += est[c] * (g.hands[me][c] ? 0.85 : 1); h[c]++; }); // hold back on colours I hide: no tell
      g.missions.forEach(m => { if (!m.by && !meets(m, g.hands[me]) && meets(m, h)) v += m.bonus * 0.85; });
      let best = -1e9; GEMS.forEach(c => { if (h[c]) best = Math.max(best, revealScore(g, h, est, c)); });
      return v + Math.max(0, best) * 0.35;
    }
    function botMove(s, name) {
      const g = s.cq; if (!g || s.phase !== 'play') return null;
      const coins = g.coins[name];
      if (g.stage === 'bid') {
        if (name in g.bids) return null;
        const v = lotValue(s, name) * (0.55 + Math.random() * 0.35);
        return { type: 'bid', amt: Math.max(0, Math.min(coins, Math.round(v))) };
      }
      if (g.stage === 'turn') {
        if (turnName(s) !== name) return null;
        const high = g.high ? g.high.amt : 0, v = lotValue(s, name) * (0.75 + Math.random() * 0.3);
        // the người rao answers last: a good price from someone else is money in the pocket
        if (name === g.lot.by && g.high && high >= v * 0.85) return { type: 'pass' };
        if (v < high + 1 || coins < high + 1) return { type: 'pass' };
        const amt = Math.min(coins, Math.max(high + 1, Math.round(name === g.lot.by ? high + 1 : v * (0.7 + Math.random() * 0.25))));
        return { type: 'bid', amt };
      }
      if (g.stage === 'reveal') { if (g.sale.who !== name) return null; return { type: 'lay', c: bestReveal(s, name) }; }
      return null;
    }
    // a merchant who leaves keeps the seat: they bid nothing, pass, and lay a gem by themselves; the người rao skips them
    function kick(s, name) {
      const g = s.cq, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, '🚪 ' + name + ' rời chợ');
      const now = Date.now();
      if (live(s).length < 2) { finish(s, 'empty'); return null; }
      if (g.stage === 'bid' && !(name in g.bids)) { g.bids[name] = 0; if (allBid(s)) open(s, now); }
      else if (g.stage === 'turn' && turnName(s) === name) { g.moves.push({ who: name, amt: null }); g.turnIx++; startTurn(s, now); }
      else if (g.stage === 'reveal' && g.sale.who === name) layGem(s, name, bestReveal(s, name), now);
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.cq || { market: zero(), hands: {}, coins: {}, missions: [], sales: [], reveals: [], deck: [], bag: [], order: [], moves: [], bids: {} };
      const me = name ? byName(s, name) : null, o = opts(s), over = s.phase === 'over', st = g.stage;
      const sale = g.sale, sealedOpen = st === 'sold' && sale && sale.bids;
      const values = {}; GEMS.forEach(c => { values[c] = CHART[g.market[c]]; });
      const msTotal = st === 'show' ? SHOW_MS : st === 'bid' || st === 'turn' ? o.bidSec * 1000 : st === 'reveal' ? (o.bidSec ? REVEAL_MS : 0)
        : (st === 'sold' || st === 'market') && g.deadline ? g.deadline - g.stageAt : 0;
      return {
        gameId: 'chongoc', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, seat: i, alive: !p.gone, gone: !!p.gone, place: p.place, chips: over ? p.chips : 0,
          gems: g.hands[p.name] ? count(g.hands[p.name]) : 0,
          hand: over && g.hands[p.name] ? Object.assign({}, g.hands[p.name]) : null,
          coins: over || (me && me.name === p.name) ? g.coins[p.name] : null,
          bid: st === 'bid' ? p.name in g.bids : false,
          sealed: sealedOpen ? sale.bids[p.name] : null,
          missions: g.missions.filter(m => m.by === p.name).map(m => m.id) })),
        gemKeys: GEMS, gemNames: GEM_NAMES, chart: CHART, top: TOP, per: PER, types: TYPES,
        stage: st || null, market: Object.assign({}, g.market), values, startMarket: g.startMarket ? Object.assign({}, g.startMarket) : null,
        cardNo: g.cardNo || 0, cards: g.cards || 12, bagN: g.bag.length,
        lot: g.lot ? { t: g.lot.t, n: g.lot.n, gems: g.lot.gems.slice(), by: g.lot.by, no: g.lot.no } : null,
        auctioneer: g.lot ? g.lot.by : null,
        order: g.order.slice(), turn: st === 'turn' ? turnName(s) : null, high: g.high ? Object.assign({}, g.high) : null, moves: g.moves.map(m => Object.assign({}, m)),
        nBid: st === 'bid' ? Object.keys(g.bids).length : 0, myBid: me && st === 'bid' && me.name in g.bids ? g.bids[me.name] : null,
        sale: sale ? { who: sale.who, price: sale.price, to: sale.to, free: sale.free, bids: sale.bids ? Object.assign({}, sale.bids) : null, claimed: sale.claimed.slice(), t: sale.t, gems: sale.gems.slice(), by: sale.by, no: sale.no, moves: sale.moves.slice() } : null,
        last: g.last ? Object.assign({}, g.last) : null,
        myHand: me && g.hands[me.name] ? Object.assign({}, g.hands[me.name]) : null, myCoins: me && g.coins ? g.coins[me.name] : null,
        missions: g.missions.map(m => ({ id: m.id, kind: m.kind, need: m.need ? m.need.slice() : null, bonus: m.bonus, by: m.by })),
        sales: g.sales.map(x => Object.assign({}, x, { gems: x.gems.slice() })), reveals: g.reveals.map(x => Object.assign({}, x)),
        bank: over ? g.bank : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal, stageAgo: g.stageAt ? now - g.stageAt : 0,
        doneMs: DONE_MS, openMs: OPEN_MS, soldMs: SOLD_MS, scrollMs: SCROLL_MS, marketMs: MARKET_MS, showMs: SHOW_MS,
        why: g.why || null, winners: g.winners || [],
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, GEMS, GEM_NAMES, CHART, TOP, PER, COINS, HAND, LAPS, DOUBLES, makeDeck, MISSIONS, TYPES,
      SHOW_MS, DONE_MS, SOLD_MS, OPEN_MS, SCROLL_MS, MARKET_MS, REVEAL_MS, LAST_MS, meets,
      start, again, act, tick, due, needed, botMove, kick, view, estimate };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.ChoNgoc = make(root.Engine);
})(this);
