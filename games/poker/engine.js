/* Poker (No-Limit Texas Hold'em) — game engine. Pure state machine on the shared room object `s`
   (the lobby — claims, seats, host — belongs to the room; this file only runs the game).
   Browser: window.Poker = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const RANKS = '23456789TJQKA', SUITS = 'shdc';
    const DEFAULTS = { stack: 1000, speed: 'normal', turnSec: 40 };
    const SPEEDS = { fixed: 0, normal: 12, turbo: 6 };   // blinds double every N hands (0 = never)
    const RUN_MS = 1600, NEXT_MS = 7000, SHOW_MS = 9000;  // all-in run-out pace; pause between hands (longer after a showdown)
    const HAND_NAMES = [
      ['Mậu thầu', 'High card'], ['Đôi', 'Pair'], ['Thú', 'Two pair'], ['Sám cô', 'Three of a kind'], ['Sảnh', 'Straight'],
      ['Thùng', 'Flush'], ['Cù lũ', 'Full house'], ['Tứ quý', 'Four of a kind'], ['Thùng phá sảnh', 'Straight flush'], ['Thùng phá sảnh lớn', 'Royal flush']
    ];

    const rnd = n => Math.floor(Math.random() * n);
    function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    const newDeck = () => shuffle([].concat(...SUITS.split('').map(su => RANKS.split('').map(r => r + su))));
    const rv = c => RANKS.indexOf(c[0]) + 2;
    const byName = (s, n) => s.players.find(p => p.name === n);
    const N = n => Number(n).toLocaleString('vi-VN');
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.pkOpts || {});

    /* ---------- hand evaluation: best 5 of 7 ---------- */
    function rank5(cs) {
      const v = cs.map(rv).sort((a, b) => b - a), su = cs.map(c => c[1]);
      const flush = su.every(x => x === su[0]);
      const cnt = {}; v.forEach(x => { cnt[x] = (cnt[x] || 0) + 1; });
      const groups = Object.keys(cnt).map(Number).sort((a, b) => cnt[b] - cnt[a] || b - a); // by count, then rank
      const uniq = Array.from(new Set(v));
      let straightHi = 0;
      if (uniq.length === 5) {
        if (v[0] - v[4] === 4) straightHi = v[0];
        else if (v[0] === 14 && v[1] === 5) straightHi = 5; // the wheel A-2-3-4-5
      }
      const c0 = cnt[groups[0]], c1 = cnt[groups[1]];
      let cat, keys;
      if (straightHi && flush) { cat = straightHi === 14 ? 9 : 8; keys = [straightHi]; }
      else if (c0 === 4) { cat = 7; keys = groups; }
      else if (c0 === 3 && c1 === 2) { cat = 6; keys = groups; }
      else if (flush) { cat = 5; keys = v; }
      else if (straightHi) { cat = 4; keys = [straightHi]; }
      else if (c0 === 3) { cat = 3; keys = groups; }
      else if (c0 === 2 && c1 === 2) { cat = 2; keys = groups; }
      else if (c0 === 2) { cat = 1; keys = groups; }
      else { cat = 0; keys = v; }
      let score = cat;
      for (let i = 0; i < 5; i++) score = score * 15 + (keys[i] || 0);
      return { score, cat };
    }
    function best(cards) {
      let top = null;
      const n = cards.length;
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) for (let e = d + 1; e < n; e++) {
        const five = [cards[a], cards[b], cards[c], cards[d], cards[e]], r = rank5(five);
        if (!top || r.score > top.score) top = { score: r.score, cat: r.cat, five };
      }
      return top;
    }
    const handName = cat => HAND_NAMES[cat];
    // "Đôi K · Pair of kings": the class with its ranks, so two pairs (or two two-pairs) can be told apart
    const RN = { 14: ['A', 'aces'], 13: ['K', 'kings'], 12: ['Q', 'queens'], 11: ['J', 'jacks'], 10: ['10', 'tens'], 9: ['9', 'nines'], 8: ['8', 'eights'], 7: ['7', 'sevens'], 6: ['6', 'sixes'], 5: ['5', 'fives'], 4: ['4', 'fours'], 3: ['3', 'threes'], 2: ['2', 'twos'] };
    const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
    function describe(b) {
      const v = b.five.map(rv), cnt = {}; v.forEach(x => { cnt[x] = (cnt[x] || 0) + 1; });
      const g = Object.keys(cnt).map(Number).sort((a, c) => cnt[c] - cnt[a] || c - a), hi = Math.max(...v);
      const top = b.cat === 4 || b.cat === 8 ? (v.indexOf(14) >= 0 && v.indexOf(5) >= 0 && v.indexOf(13) < 0 ? 5 : hi) : hi;
      const n = HAND_NAMES[b.cat], r = x => RN[x] || [String(x), String(x)];
      switch (b.cat) {
        case 1: return [n[0] + ' ' + r(g[0])[0], 'Pair of ' + r(g[0])[1]];
        case 2: return [n[0] + ' ' + r(g[0])[0] + '–' + r(g[1])[0], 'Two pair, ' + r(g[0])[1] + ' and ' + r(g[1])[1]];
        case 3: return [n[0] + ' ' + r(g[0])[0], 'Three ' + r(g[0])[1]];
        case 4: return [n[0] + ' ' + r(top)[0], 'Straight to the ' + r(top)[0]];
        case 5: return [n[0] + ' ' + r(hi)[0], 'Flush, ' + r(hi)[0] + ' high'];
        case 6: return [n[0] + ' ' + r(g[0])[0] + '–' + r(g[1])[0], cap(r(g[0])[1]) + ' full of ' + r(g[1])[1]];
        case 7: return [n[0] + ' ' + r(g[0])[0], 'Four ' + r(g[0])[1]];
        case 8: return [n[0] + ' ' + r(top)[0], 'Straight flush to the ' + r(top)[0]];
        case 9: return n.slice();
        default: return [n[0] + ' ' + r(hi)[0], r(hi)[0] + ' high'];
      }
    }

    /* ---------- table helpers ---------- */
    const seated = s => s.players.filter(p => p.alive);
    const inHand = p => p.alive && p.hole.length && !p.folded;
    const canAct = p => inHand(p) && !p.allin;
    function nextIdx(s, from, test) {
      const n = s.players.length;
      for (let k = 1; k <= n; k++) { const i = (from + k) % n; if (test(s.players[i])) return i; }
      return -1;
    }
    function put(s, p, amt) {
      amt = Math.max(0, Math.min(amt, p.chips));
      p.chips -= amt; p.bet += amt; p.total += amt;
      if (!p.chips) p.allin = true;
      return amt;
    }
    const potTotal = s => s.players.reduce((a, p) => a + p.total, 0);
    function setTurn(s, i, now) {
      const pk = s.pk;
      pk.toAct = i;
      pk.deadline = i >= 0 ? now + opts(s).turnSec * 1000 : null;
      if (i >= 0) ev(s, { type: 'turn', who: s.players[i].name });
    }

    /* ---------- a game = hands until one player has every chip ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Need at least 2 players';
      if (names.length > 8) return 'Poker seats 8 at most';
      const o = opts(s);
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: o.stack, alive: true, place: null, hole: [], bet: 0, total: 0, folded: false, allin: false, acted: false, raiseOk: true, last: null }));
      s.pk = { handNo: 0, dealer: rnd(names.length), sb: 10, bb: 20, level: 1, board: [], deck: [], toAct: -1, curBet: 0, minRaise: 20, deadline: null, runAt: null, nextAt: null, result: null, reveal: false, street: 'pre' };
      log(s, '🃏 New game! ' + names.length + ' players, ' + N(o.stack) + ' chips each');
      dealHand(s, Date.now());
      return null;
    }
    function again(s) { // back to the waiting room
      if (s.phase === 'play') return 'Game still running';
      s.pk = null;
      return E.again(s);
    }

    function dealHand(s, now) {
      const pk = s.pk, o = opts(s), live = seated(s);
      pk.nextAt = null; pk.runAt = null; pk.result = null; pk.reveal = false; pk.revealed = false; pk.ready = {};
      if (live.length < 2) return finish(s);
      pk.handNo++;
      const every = SPEEDS[o.speed] || 0;
      if (every && pk.handNo > 1 && (pk.handNo - 1) % every === 0) { pk.sb *= 2; pk.bb *= 2; pk.level++; log(s, '⏫ Blinds up: ' + N(pk.sb) + ' / ' + N(pk.bb)); ev(s, { type: 'blinds', sb: pk.sb, bb: pk.bb }); }
      s.players.forEach(p => { p.hole = []; p.bet = 0; p.total = 0; p.folded = false; p.allin = false; p.acted = false; p.raiseOk = true; p.last = null; p.shown = null; p.startChips = p.chips; });
      pk.dealer = s.players[pk.dealer] && s.players[pk.dealer].alive && pk.handNo === 1 ? pk.dealer : nextIdx(s, pk.dealer, q => q.alive);
      const heads = live.length === 2;
      pk.sbI = heads ? pk.dealer : nextIdx(s, pk.dealer, q => q.alive);
      pk.bbI = nextIdx(s, pk.sbI, q => q.alive);
      pk.deck = newDeck(); pk.board = []; pk.street = 'pre';
      const sbP = s.players[pk.sbI], bbP = s.players[pk.bbI];
      put(s, sbP, pk.sb); sbP.last = { k: 'sb', a: sbP.bet };
      put(s, bbP, pk.bb); bbP.last = { k: 'bb', a: bbP.bet };
      pk.curBet = Math.max(sbP.bet, bbP.bet, pk.bb); pk.minRaise = pk.bb;
      for (let r = 0; r < 2; r++) { let i = pk.dealer; for (let k = 0; k < live.length; k++) { i = nextIdx(s, i, q => q.alive); s.players[i].hole.push(pk.deck.pop()); } }
      log(s, '🂠 Hand ' + pk.handNo + ' — ' + s.players[pk.dealer].name + ' deals. Blinds ' + N(pk.sb) + ' / ' + N(pk.bb));
      ev(s, { type: 'deal', hand: pk.handNo, dealer: s.players[pk.dealer].name, sb: sbP.name, bb: bbP.name });
      const first = nextIdx(s, pk.bbI, canAct);
      if (first < 0 || needsAction(s).length === 0) closeStreet(s, now);
      else setTurn(s, first, now);
    }
    // who still has to act this street
    function needsAction(s) {
      const pk = s.pk;
      return s.players.filter(p => canAct(p) && (!p.acted || p.bet < pk.curBet));
    }

    /* ---------- betting ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      if (s.phase !== 'play' || !s.pk) return 'No game running';
      const pk = s.pk, p = byName(s, name);
      if (!p) return 'You are watching this game';
      if (msg.type === 'next') { // "Next hand": once everyone still at the table taps it, the next hand starts (the clock is only the fallback)
        if (!pk.nextAt) return 'The hand is still on';
        pk.ready = pk.ready || {}; pk.ready[name] = true;
        if (seated(s).every(q => pk.ready[q.name])) { if (pk.final) finish(s); else dealHand(s, now); }
        return null;
      }
      if (pk.toAct < 0 || s.players[pk.toAct] !== p) return 'Not your turn';
      const toCall = pk.curBet - p.bet;
      switch (msg.type) {
        case 'fold':
          p.folded = true; p.last = { k: 'fold' };
          log(s, name + ' folds'); ev(s, { type: 'act', by: name, k: 'fold' });
          break;
        case 'check':
          if (toCall > 0) return 'You have to call ' + toCall + ' or fold';
          p.last = { k: 'check' };
          log(s, name + ' checks'); ev(s, { type: 'act', by: name, k: 'check' });
          break;
        case 'call': {
          if (toCall <= 0) return 'Nothing to call — check';
          const a = put(s, p, toCall); p.last = { k: p.allin ? 'allin' : 'call', a: p.bet };
          log(s, name + (p.allin ? ' calls all-in ' : ' calls ') + N(a)); ev(s, { type: 'act', by: name, k: p.last.k, a: p.bet, add: a });
          break;
        }
        case 'raise': case 'allin': {
          const max = p.bet + p.chips;
          let to = msg.type === 'allin' ? max : Math.floor(+msg.to);
          if (!(to > 0)) return 'How much?';
          if (to > max) return 'You only have ' + p.chips;
          if (to <= pk.curBet) { // all-in that does not even cover the bet = a call
            if (to === max && toCall > 0) { const a = put(s, p, p.chips); p.last = { k: 'allin', a: p.bet }; log(s, name + ' calls all-in ' + N(a)); ev(s, { type: 'act', by: name, k: 'allin', a: p.bet, add: a }); break; }
            return 'Raise to more than ' + pk.curBet;
          }
          if (!p.raiseOk) return 'You can only call or fold';
          const inc = to - pk.curBet, full = inc >= pk.minRaise;
          if (!full && to < max) return 'Min raise to ' + (pk.curBet + pk.minRaise);
          const wasBet = pk.curBet === 0;
          const a = put(s, p, to - p.bet);
          if (full) pk.minRaise = inc;
          pk.curBet = to;
          // a full raise reopens the betting for everyone; a short all-in only makes them call again —
          // whoever already acted since the last full raise may not re-raise it
          s.players.forEach(q => {
            if (q === p || !canAct(q)) return;
            if (full) { q.raiseOk = true; q.lastRaiseSeen = false; } else if (q.lastRaiseSeen) q.raiseOk = false;
            q.acted = false;
          });
          p.last = { k: p.allin ? 'allin' : wasBet ? 'bet' : 'raise', a: p.bet };
          log(s, name + (p.allin ? ' goes all-in for ' + N(p.bet) : wasBet ? ' bets ' + N(p.bet) : ' raises to ' + N(p.bet)));
          ev(s, { type: 'act', by: name, k: p.last.k, a: p.bet, add: a });
          break;
        }
        default: return 'Unknown move';
      }
      p.acted = true; p.lastRaiseSeen = true;
      afterAct(s, now);
      return null;
    }
    function afterAct(s, now) {
      const pk = s.pk;
      const live = s.players.filter(inHand);
      if (live.length === 1) return winUncontested(s, live[0], now);
      const need = needsAction(s);
      if (!need.length) return closeStreet(s, now);
      setTurn(s, nextIdx(s, pk.toAct, q => need.indexOf(q) >= 0), now);
    }
    function closeStreet(s, now) {
      const pk = s.pk;
      s.players.forEach(p => { p.bet = 0; p.acted = false; p.raiseOk = true; p.lastRaiseSeen = false; if (p.last && p.last.k !== 'fold' && p.last.k !== 'allin') p.last = null; });
      pk.curBet = 0; pk.minRaise = pk.bb;
      setTurn(s, -1, now);
      if (pk.street === 'river') return showdown(s, now);
      if (s.players.filter(canAct).length < 2) { // nobody left to bet against: turn everyone's cards up and run the board out
        pk.reveal = true;
        if (!pk.revealed) { pk.revealed = true; ev(s, { type: 'reveal' }); }
        pk.runAt = now + RUN_MS;
        return;
      }
      dealStreet(s);
      const first = nextIdx(s, pk.dealer, canAct);
      setTurn(s, first, now);
    }
    function dealStreet(s) {
      const pk = s.pk, n = pk.street === 'pre' ? 3 : 1;
      for (let i = 0; i < n; i++) pk.board.push(pk.deck.pop());
      pk.street = pk.street === 'pre' ? 'flop' : pk.street === 'flop' ? 'turn' : 'river';
      ev(s, { type: 'street', street: pk.street, cards: pk.board.slice(-n) });
    }

    const stat = (s, n, k, v) => { const st = (s.stats = s.stats || {})[n] || (s.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); }; // per-player counts for the club's trophies
    /* ---------- winning ---------- */
    function winUncontested(s, w, now) {
      const pk = s.pk, amount = potTotal(s);
      w.chips += amount;
      setTurn(s, -1, now);
      pk.result = { pots: [{ amount, winners: [w.name], cat: null }], uncontested: true };
      log(s, '🏆 ' + w.name + ' wins ' + N(amount) + ' (everyone else folded)');
      ev(s, { type: 'win', winners: [w.name], amount, uncontested: true });
      endHand(s, now, NEXT_MS);
    }
    function showdown(s, now) {
      const pk = s.pk, live = s.players.filter(inHand);
      const ranks = {};
      live.forEach(p => { const b = best(p.hole.concat(pk.board)); ranks[p.name] = b; p.shown = { cat: b.cat, five: b.five, desc: describe(b) }; });
      // side pots: one layer per all-in amount; folded chips stay in the layers they reached
      const levels = Array.from(new Set(live.map(p => p.total))).sort((a, b) => a - b);
      const pots = []; let prev = 0;
      levels.forEach((lv, k) => {
        let amount = 0;
        s.players.forEach(p => { amount += Math.max(0, Math.min(p.total, lv) - Math.min(p.total, prev)); });
        if (k === levels.length - 1) s.players.forEach(p => { if (p.total > lv) amount += p.total - lv; }); // folded chips above the top all-in
        const elig = live.filter(p => p.total >= lv);
        if (amount > 0) pots.push({ amount, elig });
        prev = lv;
      });
      const order = []; { let i = pk.dealer; for (let k = 0; k < s.players.length; k++) { i = (i + 1) % s.players.length; order.push(s.players[i]); } }
      const got = {}, out = pots.map(pt => {
        const top = Math.max(...pt.elig.map(p => ranks[p.name].score));
        const ws = order.filter(p => pt.elig.indexOf(p) >= 0 && ranks[p.name].score === top);
        const share = Math.floor(pt.amount / ws.length); let rest = pt.amount - share * ws.length;
        ws.forEach(p => { const g = share + (rest > 0 ? 1 : 0); p.chips += g; if (pt.elig.length > 1) got[p.name] = (got[p.name] || 0) + g; rest--; });
        return { amount: pt.amount, winners: ws.map(p => p.name), cat: ranks[ws[0].name].cat, five: ranks[ws[0].name].five, desc: describe(ranks[ws[0].name]), refund: pt.elig.length === 1 };
      });
      pk.reveal = true;
      pk.result = { pots: out, showdown: true };
      out.forEach(r => { if (!r.refund) log(s, '🏆 ' + r.winners.join(' & ') + ' win' + (r.winners.length > 1 ? '' : 's') + ' ' + N(r.amount) + ' with ' + r.desc[0] + ' (' + r.desc[1] + ')'); else log(s, '↩️ ' + N(r.amount) + ' uncalled goes back to ' + r.winners[0]); });
      ev(s, { type: 'win', winners: Array.from(new Set([].concat(...out.filter(r => !r.refund).map(r => r.winners)))), amount: out.filter(r => !r.refund).reduce((a, r) => a + r.amount, 0), got, showdown: true });
      endHand(s, now, SHOW_MS);
    }
    function endHand(s, now, wait) {
      const pk = s.pk;
      const won = new Set([].concat(...((pk.result && pk.result.pots) || []).filter(r => !r.refund).map(r => r.winners)));
      s.players.forEach(p => {
        if (!p.hole || !p.hole.length) return;
        stat(s, p.name, 'hands');
        if (won.has(p.name)) { stat(s, p.name, 'pots'); if (pk.result.showdown) stat(s, p.name, 'showdowns'); }
        if (p.allin && p.chips > 0) stat(s, p.name, 'allinSurvived');
      });
      // out of chips: whoever started the hand with less finishes lower
      const busted = s.players.filter(p => p.alive && p.chips <= 0).sort((a, b) => a.total - b.total);
      let left = seated(s).length;
      const st = pk.stats = pk.stats || { biggest: 0, biggestBy: null, busts: [] };
      const main = pk.result && pk.result.pots.find(r => !r.refund);
      if (main && main.amount > st.biggest) { st.biggest = main.amount; st.biggestBy = main.winners.join(' & '); }
      busted.forEach(p => {
        p.alive = false; p.place = left;
        const by = pk.result.pots.filter(r => !r.refund && r.winners.indexOf(p.name) < 0).map(r => r.winners[0])[0] || null;
        p.bustBy = by; st.busts.push({ who: p.name, by, place: left, hand: pk.handNo });
        log(s, '💸 ' + p.name + ' is out of chips — ' + ordinal(left) + (by ? ' (knocked out by ' + by + ')' : ''));
        ev(s, { type: 'bust', who: p.name, place: left, by }); left--;
      });
      pk.ready = {};
      pk.nextWait = wait;
      if (left <= 1) { pk.nextAt = now + wait; pk.final = true; return; }
      pk.nextAt = now + wait;
    }
    function finish(s) {
      const w = seated(s)[0];
      s.phase = 'over'; s.winner = w ? w.name : null;
      if (w) { w.place = 1; log(s, '👑 ' + w.name + ' wins the game!'); ev(s, { type: 'gameover', winner: w.name }); }
      s.pk.toAct = -1; s.pk.deadline = null; s.pk.nextAt = null; s.pk.runAt = null;
      return null;
    }
    const ordinal = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');

    /* ---------- clocks ---------- */
    function tick(s, now) {
      if (s.phase !== 'play' || !s.pk) return false;
      const pk = s.pk;
      if (pk.nextAt && now >= pk.nextAt) { if (pk.final) finish(s); else dealHand(s, now); return true; }
      if (pk.runAt && now >= pk.runAt) {
        pk.runAt = null;
        if (pk.street === 'river') showdown(s, now); else { dealStreet(s); pk.runAt = now + (pk.street === 'turn' ? RUN_MS * 1.8 : RUN_MS); }
        return true;
      }
      if (pk.deadline && pk.toAct >= 0 && now >= pk.deadline) { // out of time: check if free, else fold
        const p = s.players[pk.toAct];
        act(s, p.name, { type: pk.curBet > p.bet ? 'fold' : 'check' }, now);
        log(s, '⏰ ' + p.name + ' ran out of time');
        return true;
      }
      return false;
    }
    const due = s => s.pk && s.phase === 'play' ? [s.pk.deadline, s.pk.runAt, s.pk.nextAt].filter(Boolean) : [];
    function needed(s) {
      if (s.phase === 'play' && s.pk && s.pk.nextAt) return seated(s).filter(q => !(s.pk.ready || {})[q.name]).map(q => q.name); // between hands: whoever has not tapped Next hand
      if (s.phase !== 'play' || !s.pk || s.pk.toAct < 0 || s.pk.runAt || s.pk.nextAt) return [];
      return [s.players[s.pk.toAct].name];
    }

    /* A stand-in for an away player (and the DEMO room's bots): plays its cards, not its opponents. */
    function botMove(s, name) {
      const pk = s.pk, p = byName(s, name);
      if (pk && p && pk.nextAt) return (pk.ready || {})[name] ? null : { type: 'next' };
      if (!pk || !p || s.players[pk.toAct] !== p) return null;
      const toCall = pk.curBet - p.bet, pot = potTotal(s);
      let str;
      if (!pk.board.length) {
        const a = rv(p.hole[0]), b = rv(p.hole[1]), hi = Math.max(a, b);
        str = a === b ? 0.55 + a / 40 : (hi >= 13 ? 0.45 : 0.25) + (p.hole[0][1] === p.hole[1][1] ? 0.08 : 0) + (Math.abs(a - b) === 1 ? 0.05 : 0);
      } else {
        const b = best(p.hole.concat(pk.board));
        str = [0.2, 0.5, 0.7, 0.8, 0.85, 0.88, 0.95, 0.99, 1, 1][b.cat];
      }
      const roll = Math.random();
      const raiseTo = Math.min(p.bet + p.chips, Math.max(pk.curBet + pk.minRaise, pk.curBet + Math.round(pot * (0.5 + roll * 0.5))));
      if (toCall === 0) return str > 0.6 && roll < 0.55 && p.raiseOk ? { type: 'raise', to: raiseTo } : { type: 'check' };
      if (str > 0.8 && roll < 0.4 && p.raiseOk) return { type: 'raise', to: raiseTo };
      if (str > 0.45 || toCall <= pk.bb || toCall < p.chips * 0.12 * (str + 0.4)) return { type: 'call' };
      return { type: 'fold' };
    }

    function kick(s, name) {
      const p = byName(s, name);
      if (s.phase !== 'play' || !p || !p.alive) return 'Cannot remove';
      const now = Date.now(), wasTurn = s.pk.toAct >= 0 && s.players[s.pk.toAct] === p;
      p.folded = true; p.alive = false; p.place = seated(s).length + 1; p.chips = 0;
      log(s, '🚪 ' + name + ' left the table'); ev(s, { type: 'kick', who: name });
      if (seated(s).length < 2) { const w = seated(s)[0]; if (w) w.chips += potTotal(s); return finish(s); }
      if (s.pk.toAct >= 0 && (wasTurn || !s.players[s.pk.toAct].alive)) afterAct(s, now);
      else if (s.players.filter(inHand).length === 1) winUncontested(s, s.players.filter(inHand)[0], now);
      return null;
    }

    /* ---------- what one phone (or the public screen when name is null) may see ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const pk = s.pk || {}, me = name ? byName(s, name) : null, o = opts(s);
      const showAll = !!pk.reveal;
      const turnP = pk.toAct >= 0 ? s.players[pk.toAct] : null;
      let options = null;
      if (me && turnP === me && !pk.runAt && !pk.nextAt) {
        const toCall = Math.max(0, pk.curBet - me.bet), max = me.bet + me.chips;
        const minTo = Math.min(max, pk.curBet + pk.minRaise);
        options = { toCall: Math.min(toCall, me.chips), canCheck: toCall === 0, canRaise: me.raiseOk && max > pk.curBet && me.chips > toCall, minTo, maxTo: max, bet: me.bet, curBet: pk.curBet, pot: potTotal(s) };
      }
      return {
        gameId: 'poker', phase: s.phase, game: s.game, me: name || null, host: s.host && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null),
        claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, chips: p.chips, bet: p.bet, total: p.total, alive: p.alive, place: p.place, folded: p.folded, allin: p.allin && !pk.result,
          net: pk.result && p.startChips != null ? p.chips - p.startChips : null, bustBy: p.bustBy || null,
          cards: p.hole.length, last: p.last, dealer: i === pk.dealer, sb: i === pk.sbI, bb: i === pk.bbI,
          hole: p.hole.length && (p === me || (showAll && inHand(p))) ? p.hole.slice() : null,
          shown: showAll && p.shown ? { cat: p.shown.cat, name: p.shown.desc || handName(p.shown.cat), five: p.shown.five } : null })),
        handNo: pk.handNo || 0, level: pk.level || 1, blinds: { sb: pk.sb, bb: pk.bb }, street: pk.street, board: (pk.board || []).slice(),
        pot: s.players.length && !pk.result ? potTotal(s) : 0, wonPot: pk.result ? potTotal(s) : 0, curBet: pk.curBet || 0, stats: pk.stats || null,
        turn: turnP ? turnP.name : null, ms: pk.deadline ? Math.max(0, pk.deadline - now) : null, total: o.turnSec * 1000,
        nextMs: pk.nextAt ? Math.max(0, pk.nextAt - now) : null, running: !!pk.runAt, ready: pk.nextAt ? Object.keys(pk.ready || {}) : [], nextTotal: pk.nextWait || 7000, final: !!pk.final,
        result: pk.result ? { pots: pk.result.pots.map(r => ({ amount: r.amount, winners: r.winners, cat: r.cat, name: r.cat == null ? null : (r.desc || handName(r.cat)), five: r.five || null, refund: !!r.refund })), showdown: !!pk.result.showdown, uncontested: !!pk.result.uncontested } : null,
        options, inGame: !!me, mine: me && me.hole.length ? (() => { const b = pk.board && pk.board.length >= 3 ? best(me.hole.concat(pk.board)) : null; return b ? { cat: b.cat, name: describe(b), five: b.five } : null; })() : null,
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null,
        hand: [], notices: []
      };
    }

    return { DEFAULTS, SPEEDS, HAND_NAMES, describe, start, again, act, tick, due, needed, botMove, kick, view, best, rank5, handName, newDeck, deal: dealHand };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Poker = make(root.Engine);
})(this);
