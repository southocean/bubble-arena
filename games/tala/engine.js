/* Tá Lả · Phỏm — game engine (the common version). Pure state machine on the shared room object.
   9 cards each (10 for whoever goes first). Each turn: eat the card the player before you just threw (only if it makes a
   phỏm with your hand) or draw, then throw. Everyone throws 4 cards onto their own pile, in front of them.
   Turns go strictly round the table and every throw lands in front of the thrower. Each eat adds one throw to the
   hand, and those extra throws fall to the first players in turn order (1st eat → the first player, 2nd → the next…).
   Chuyển bài: on each eat exactly one card moves: the newest throw of the player who will carry that extra throw goes
   onto the pile the card was eaten from (nothing moves if that is the same player). Nothing else ever moves. So the
   piles stay level, each player's round (their pile + 1) never goes back, and the hand ends with every pile at 4.
   On the turn of your 4th throw you lay down (hạ) and attach (gửi); if your last throw is eaten after that, you get
   one more turn (tái): draw, gửi again, throw. Lowest leftover points wins; móm (no phỏm) comes last.
   Ù = every card in phỏm. Ăn chốt (eating someone's last throw) is paid on the spot. A game is a set number of hands.
   Browser: window.Tala = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const RANKS = 'A23456789TJQK', SUITS = 'shdc';
    const DEFAULTS = { hands: 0, turnSec: 30 };
    const NEXT_MS = 60000; // the next hand starts when everyone taps Sẵn sàng (this is only the fallback)
    const SWAP_MS = 15000; // a seat-change offer stays open this long
    const PAY = { eat: 0, chot: 4, place: [0, 1, 2, 3], mom: 4, u: 5 }; // nhì 1, ba 2, bét 3 (to the winner); móm 4; Ù 5 from each
    const FINAL = 4; // throws per player
    const rnd = n => Math.floor(Math.random() * n);
    function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    const newDeck = () => shuffle([].concat(...SUITS.split('').map(su => RANKS.split('').map(r => r + su))));
    const val = c => RANKS.indexOf(c[0]) + 1;          // A=1 … K=13: card points and run order
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.tlOpts || {});
    const lbl = c => (c[0] === 'T' ? '10' : c[0]) + { s: '♠', h: '♥', d: '♦', c: '♣' }[c[1]];
    const part = (p, k, n) => { p.parts[k] = (p.parts[k] || 0) + n; p.net += n; p.chips += n; }; // chips with the reason kept for the breakdown
    const sortHand = h => h.slice().sort((a, b) => val(a) - val(b) || SUITS.indexOf(a[1]) - SUITS.indexOf(b[1]));

    /* ---------- phỏm ---------- */
    // every phỏm that can be made from these cards: 3–4 of a rank (sám / tứ), or 3+ in a row of one suit (sảnh; A is low, no wrap)
    function allMelds(cards) {
      const out = [], byRank = {}, bySuit = {};
      cards.forEach(c => { (byRank[c[0]] = byRank[c[0]] || []).push(c); (bySuit[c[1]] = bySuit[c[1]] || []).push(c); });
      Object.values(byRank).forEach(g => {
        if (g.length >= 3) out.push(g.slice());
        if (g.length === 4) for (let i = 0; i < 4; i++) out.push(g.filter((_, j) => j !== i)); // tứ, or any three of the four
      });
      Object.values(bySuit).forEach(g => {
        const v = g.slice().sort((a, b) => val(a) - val(b));
        for (let i = 0; i < v.length; i++) {
          const run = [v[i]];
          for (let j = i + 1; j < v.length && val(v[j]) === val(run[run.length - 1]) + 1; j++) { run.push(v[j]); if (run.length >= 3) out.push(run.slice()); }
        }
      });
      const seen = {};
      return out.filter(m => { const k = m.slice().sort().join(); if (seen[k]) return false; seen[k] = 1; return true; });
    }
    /* The best way to lay down: phỏm that leave the fewest points (then the most cards) in hand.
       `must` = eaten cards: each has to be in a phỏm, never two in the same one. Returns null if that is impossible. */
    function bestLay(hand, must) {
      must = must || [];
      const melds = allMelds(hand).filter(m => m.filter(c => must.indexOf(c) >= 0).length <= 1);
      let best = null;
      const total = hand.reduce((a, c) => a + val(c), 0);
      (function go(i, used, chosen) {
        if (must.every(c => used.has(c))) {
          const left = hand.filter(c => !used.has(c)), pts = left.reduce((a, c) => a + val(c), 0);
          if (!best || pts < best.pts || (pts === best.pts && left.length < best.left.length)) best = { melds: chosen.map(m => m.slice()), left, pts };
        }
        for (let k = i; k < melds.length; k++) {
          const m = melds[k];
          if (m.some(c => used.has(c))) continue;
          m.forEach(c => used.add(c)); chosen.push(m);
          go(k + 1, used, chosen);
          chosen.pop(); m.forEach(c => used.delete(c));
        }
      })(0, new Set(), []);
      if (best && !must.every(c => best.melds.some(m => m.indexOf(c) >= 0))) return null;
      return best || (must.length ? null : { melds: [], left: hand.slice(), pts: total });
    }
    // every sensible way to lay down: maximal sets of phỏm, eaten cards each in a different phỏm. Fewest points first.
    // The player picks one (out of 7-8-9-10, laying 7-8-9 or 8-9-10 matters for gửi).
    function allLays(hand, must) {
      must = must || [];
      const melds = allMelds(hand).filter(m => m.filter(c => must.indexOf(c) >= 0).length <= 1), out = [], seen = {};
      (function go(i, used, chosen) {
        let more = false;
        for (let k = i; k < melds.length; k++) {
          const m = melds[k]; if (m.some(c => used.has(c))) continue;
          more = true;
          m.forEach(c => used.add(c)); chosen.push(m); go(k + 1, used, chosen); chosen.pop(); m.forEach(c => used.delete(c));
        }
        if (more || melds.some(m => !m.some(c => used.has(c)))) return; // not maximal
        if (!must.every(c => used.has(c))) return;
        const key = chosen.map(m => m.slice().sort().join()).sort().join('|');
        if (seen[key]) return; seen[key] = 1;
        const left = hand.filter(c => !used.has(c));
        out.push({ melds: chosen.map(m => sortHand(m)), left: sortHand(left), pts: left.reduce((a, c) => a + val(c), 0) });
      })(0, new Set(), []);
      out.sort((a, b) => a.pts - b.pts || a.left.length - b.left.length || b.melds.length - a.melds.length);
      return out.slice(0, 6);
    }
    const canEat = (p, c) => !!bestLay(p.hand.concat(c), p.eaten.concat(c)) && allMelds(p.hand.concat(c)).some(m => m.indexOf(c) >= 0);
    // Ù: with 10 cards, everything but at most one card sits in phỏm (that one is thrown); 9 cards → all in phỏm
    function uCheck(p) {
      if (p.laid) return false;
      const b = bestLay(p.hand, p.eaten);
      return !!b && b.melds.length > 0 && b.left.length <= (p.hand.length === 10 ? 1 : 0);
    }
    // a card can be thrown only if the eaten cards still each fit a phỏm without it
    const canThrow = (p, c) => p.hand.indexOf(c) >= 0 && (p.laid || !p.eaten.length || !!bestLay(p.hand.filter(x => x !== c), p.eaten));
    // a card fits a laid phỏm (gửi)
    const fits = (m, c) => allMelds(m.concat(c)).some(x => x.length === m.length + 1);
    function guiList(s, p) {
      if (!p.laid || !p.laid.length) return []; // móm cannot send
      const out = [];
      p.hand.forEach(c => s.players.forEach(q => { if (q !== p && q.laid) q.laid.forEach((m, mi) => { if (fits(m, c)) out.push({ card: c, to: q.name, mi }); }); }));
      return out;
    }
    const done = p => !!p.laid;


    /* The score after every hand (for the final chart), who pays whom at the end, and ending the game whenever the
       table wants (between hands). hands = 0: no fixed number of hands, the table ends it. */
    function snapshot(s, t) { (t.history = t.history || []).push({ hand: t.handNo, chips: Object.fromEntries(s.players.map(p => [p.name, p.chips])) }); }
    function whoPaysWhom(players) {
      const pos = players.filter(p => p.chips > 0).map(p => ({ name: p.name, left: p.chips })).sort((a, b) => b.left - a.left);
      const neg = players.filter(p => p.chips < 0).map(p => ({ name: p.name, left: -p.chips })).sort((a, b) => b.left - a.left);
      const out = [];
      for (const d of neg) for (const c of pos) {
        if (!d.left) break; if (!c.left) continue;
        const a = Math.min(d.left, c.left); d.left -= a; c.left -= a; out.push({ from: d.name, to: c.name, amount: a });
      }
      return out;
    }
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    function endGame(s, p, t) {
      if (!t.nextAt) return 'Chỉ kết thúc được giữa hai ván';
      if (p.name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') kết thúc được';
      finish(s);
      return null;
    }

    const stat = (s, n, k, v) => { const st = (s.stats = s.stats || {})[n] || (s.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); }; // per-player counts for the club's trophies
    /* ---------- a game = several hands ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Need at least 2 players';
      if (names.length > 4) return 'Tá Lả chơi 2–4 người';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [], discards: [], eaten: [], laid: null, net: 0 }));
      s.tl = { history: [{ hand: 0, chips: Object.fromEntries(names.map(n => [n, 0])) }], handNo: 0, first: rnd(names.length), deck: [], turn: -1, step: 'discard', last: null, deadline: null, nextAt: null, result: null };
      log(s, '🀄 New game of Tá Lả! ' + names.length + ' players, ' + opts(s).hands + ' hands');
      deal(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.tl = null; return E.again(s); }

    function deal(s, now) {
      const t = s.tl;
      t.handNo++; t.nextAt = null; t.result = null; t.last = null; t.ready = []; t.haSeq = 0; t.eats = 0; t.round = 1;
      if (t.handNo > 1 && t.winner && byName(s, t.winner)) t.first = s.players.indexOf(byName(s, t.winner)); // whoever won the last hand goes first
      t.swap = null;
      t.deck = newDeck();
      s.players.forEach(p => { p.hand = []; p.discards = []; p.eaten = []; p.laid = null; p.ha = 0; p.sent = []; p.recv = []; p.net = 0; p.parts = {}; p.drew = 0; p.u = false; p.newCard = null; p.ateFrom = null; });
      const n = s.players.length;
      for (let r = 0; r < 9; r++) for (let k = 0; k < n; k++) s.players[(t.first + k) % n].hand.push(t.deck.pop());
      s.players[t.first].hand.push(t.deck.pop());
      s.players.forEach(p => { p.hand = sortHand(p.hand); });
      log(s, '🂠 Ván ' + t.handNo + ' — ' + s.players[t.first].name + ' đi đầu (10 lá)');
      ev(s, { type: 'deal', hand: t.handNo, first: s.players[t.first].name });
      setTurn(s, t.first, 'discard', now);
      if (uCheck(s.players[t.first])) ev(s, { type: 'ucan', who: s.players[t.first].name });
    }
    function setTurn(s, i, step, now) {
      const t = s.tl;
      t.turn = i; t.step = step;
      if (i >= 0) t.round = Math.max(t.round || 1, Math.min(FINAL, s.players[i].discards.length + 1));
      t.deadline = i >= 0 ? now + opts(s).turnSec * 1000 : null;
      if (i >= 0) ev(s, { type: 'turn', who: s.players[i].name, step });
    }
    // after drawing or eating: the turn of your last throw starts with laying down (hạ)
    function afterTake(s, p, now) {
      const t = s.tl;
      if (!p.laid) t.step = p.discards.length >= FINAL - 1 ? 'ha' : 'discard'; // the turn of your 4th throw: lay down first
      else t.step = guiList(s, p).length && p.hand.length > 1 ? 'gui' : 'discard'; // tái: another turn after laying down
      t.deadline = now + opts(s).turnSec * 1000;
      if (uCheck(p)) ev(s, { type: 'ucan', who: p.name });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      if (s.phase !== 'play' || !s.tl) return 'No game running';
      const t = s.tl, p = byName(s, name);
      if (!p) return 'Bạn đang xem ván này';
      if (msg.type === 'ready') return ready(s, p, now);
      if (msg.type === 'endgame') return endGame(s, p, t);
      if (msg.type === 'swapask') return swapAsk(s, p, now);
      if (msg.type === 'swaptake') return swapTake(s, p, now);
      if (t.nextAt) return 'Ván đã xong, chờ ván sau';
      if (s.players[t.turn] !== p) return 'Chưa đến lượt bạn';
      switch (msg.type) {
        case 'draw': {
          if (t.step !== 'draw') return 'Đánh một lá trước đã';
          if (!t.deck.length) return 'Hết bài để bốc';
          const c = t.deck.pop(); p.hand = sortHand(p.hand.concat(c)); p.drew++; p.newCard = c; p.ateFrom = null;
          t.last = null;
          log(s, name + ' bốc'); ev(s, { type: 'draw', by: name });
          afterTake(s, p, now);
          return null;
        }
        case 'eat': {
          if (t.step !== 'draw') return 'Đánh một lá trước đã';
          const L = t.last;
          if (!L) return 'Không có lá để ăn';
          if (p.laid) return 'Bạn đã hạ rồi';
          if (!canEat(p, L.card)) return 'Lá này không tạo được phỏm';
          const from = byName(s, L.by), pile = byName(s, L.pile || L.by);
          const chot = !!from.laid; // thrown after laying down: their last card, ăn chốt, paid on the spot
          pile.discards = pile.discards.filter(c => c !== L.card);
          p.hand = sortHand(p.hand.concat(L.card)); p.eaten.push(L.card); p.newCard = L.card; p.ateFrom = from.name;
          const pay = chot ? PAY.chot : 0; // an ordinary eat costs nothing; eating a card thrown after laying down (ăn chốt) is paid at once
          if (pay) { part(from, 'biAn', -pay); part(p, 'an', pay); stat(s, name, 'chot'); }
          log(s, '🍽️ ' + name + ' ăn ' + lbl(L.card) + ' của ' + from.name + (chot ? ' — ăn chốt! ' : ' ') + (pay ? '(+' + pay + ')' : ''));
          ev(s, { type: 'eat', by: name, from: from.name, card: L.card, pay, chot });
          // chuyển bài: one card moves, from the player who carries this eat's extra throw to the pile it was eaten from
          const n = s.players.length, carrier = s.players[(t.first + t.eats) % n]; t.eats++;
          if (carrier !== pile && carrier.discards.length) {
            const c = carrier.discards.pop(); pile.discards.push(c);
            log(s, '↪️ ' + lbl(c) + ' chuyển từ ' + carrier.name + ' sang ' + pile.name);
            ev(s, { type: 'shift', card: c, from: carrier.name, to: pile.name });
          }
          t.last = null;
          afterTake(s, p, now);
          return null;
        }
        case 'u': {
          if (['ha', 'discard'].indexOf(t.step) < 0 || !uCheck(p)) return 'Chưa ù';
          return winU(s, p, now);
        }
        case 'ha': {
          if (t.step !== 'ha') return 'Chưa đến lúc hạ';
          const lays = allLays(p.hand, p.eaten), L = lays[Math.max(0, Math.min(lays.length - 1, +msg.i || 0))] || { melds: [] };
          p.laid = L.melds.map(m => m.slice()); p.ha = ++t.haSeq;
          const used = [].concat(...p.laid); p.hand = p.hand.filter(c => used.indexOf(c) < 0); p.newCard = null;
          log(s, p.laid.length ? '⬇️ ' + name + ' hạ ' + p.laid.map(m => m.map(lbl).join('')).join(' · ') : '😶 ' + name + ' móm');
          ev(s, { type: 'ha', by: name, melds: p.laid.map(m => m.slice()), mom: !p.laid.length });
          t.step = guiList(s, p).length ? 'gui' : 'discard';
          if (!p.hand.length) return finishTurn(s, p, now);
          return null;
        }
        case 'gui': {
          if (t.step !== 'gui') return 'Hạ trước đã';
          const g = guiList(s, p).find(x => x.card === msg.card && (msg.to == null || x.to === msg.to) && (msg.mi == null || x.mi === +msg.mi));
          if (!g) return 'Lá này không gửi được';
          if (p.hand.length === 1) return 'Giữ lại một lá để đánh';
          const q = byName(s, g.to);
          q.laid[g.mi] = sortHand(q.laid[g.mi].concat(g.card)); p.hand = p.hand.filter(c => c !== g.card);
          p.sent.push({ card: g.card, to: q.name }); q.recv.push({ card: g.card, from: name });
          log(s, '📨 ' + name + ' gửi ' + lbl(g.card) + ' → ' + q.name); ev(s, { type: 'gui', by: name, to: q.name, card: g.card, mi: g.mi });
          if (!guiList(s, p).length || p.hand.length === 1) t.step = 'discard';
          return null;
        }
        case 'discard': {
          if (t.step !== 'discard' && t.step !== 'gui') return t.step === 'ha' ? 'Hạ trước đã' : 'Ăn hoặc bốc trước đã';
          const c = msg.card;
          if (p.hand.indexOf(c) < 0) return 'Lá này không có trên tay';
          if (!canThrow(p, c)) return 'Lá này nằm trong phỏm đã ăn';
          p.hand = p.hand.filter(x => x !== c); p.discards.push(c); p.newCard = null;
          t.last = { card: c, by: name, pile: name };
          log(s, name + ' đánh ' + lbl(c)); ev(s, { type: 'discard', by: name, card: c, n: p.discards.length });
          return finishTurn(s, p, now);
        }
        default: return 'Nước đi không hợp lệ';
      }
    }
    // the hand ends when every pile holds 4; otherwise the next player round the table who still has throws to make
    function finishTurn(s, p, now) {
      const t = s.tl, n = s.players.length, i = s.players.indexOf(p);
      if (s.players.every(q => q.discards.length >= FINAL)) return showdown(s, now);
      for (let k = 1; k <= n; k++) {
        const q = s.players[(i + k) % n];
        if (q.discards.length >= FINAL) continue;
        if (!t.deck.length && !(t.last && !q.laid && canEat(q, t.last.card))) return showdown(s, now); // nothing left to draw
        setTurn(s, (i + k) % n, 'draw', now);
        return null;
      }
      return showdown(s, now);
    }
    function ready(s, p, now) {
      const t = s.tl;
      if (!t.nextAt) return null;
      if (t.ready.indexOf(p.name) < 0) t.ready.push(p.name);
      nextIfReady(s, now);
      return null;
    }
    function nextIfReady(s, now) {
      const t = s.tl;
      if (t.swap || t.ready.length < s.players.length) return;
      if (t.final) finish(s); else deal(s, now);
    }
    /* Đổi chỗ: last place three hands running → ask to change seats (to change your luck). First to accept swaps seats
       with you; nobody in time → ask again next hand, as long as you are still last. */
    function swapAsk(s, p, now) {
      const t = s.tl;
      if (!t.nextAt || t.final) return 'Chỉ xin đổi chỗ giữa hai ván';
      if ((p.lastRun || 0) < 3) return 'Bét 3 ván liền mới được xin đổi chỗ';
      if (t.swap) return 'Đang chờ đổi chỗ';
      if (t.swapAsked === t.handNo) return 'Ván sau xin lại nhé';
      t.swap = { by: p.name, until: now + SWAP_MS }; t.swapAsked = t.handNo;
      log(s, '🔁 ' + p.name + ' xin đổi chỗ'); ev(s, { type: 'swapask', by: p.name });
      return null;
    }
    function swapTake(s, p, now) {
      const t = s.tl;
      if (!t.swap) return 'Không có ai xin đổi chỗ';
      if (t.swap.by === p.name) return 'Chờ người khác nhận';
      const a = s.players.indexOf(byName(s, t.swap.by)), b = s.players.indexOf(p);
      const tmp = s.players[a]; s.players[a] = s.players[b]; s.players[b] = tmp;
      s.players[b].lastRun = 0;
      log(s, '🔁 ' + t.swap.by + ' đổi chỗ với ' + p.name); ev(s, { type: 'swap', a: t.swap.by, b: p.name });
      t.swap = null;
      nextIfReady(s, now);
      return null;
    }

    /* ---------- end of a hand ---------- */
    function winU(s, p, now) {
      const t = s.tl, b = bestLay(p.hand, p.eaten);
      p.laid = b.melds.map(m => sortHand(m)); p.u = true; p.ha = ++t.haSeq;
      p.hand = b.left.slice();
      let got = 0;
      const feeder = p.ateFrom && p.newCard && p.eaten.indexOf(p.newCard) >= 0 ? byName(s, p.ateFrom) : null; // Ù on a card just eaten: its thrower pays for the table
      s.players.forEach(q => { if (q !== p) { const payer = feeder || q; part(payer, feeder ? 'den' : 'u', -PAY.u); got += PAY.u; } });
      part(p, 'u', got);
      setTurn(s, -1, null, now);
      log(s, '🎉 ' + p.name + ' — Ù! (+' + got + ')' + (feeder ? ' — ' + feeder.name + ' đền làng' : ''));
      ev(s, { type: 'u', who: p.name, gain: got, den: feeder ? feeder.name : null });
      t.result = { u: p.name, den: feeder ? feeder.name : null, rows: [p].concat(s.players.filter(q => q !== p)).map(q => ({ name: q.name, melds: q.laid || [], left: sortHand(q.hand), pts: null, place: q === p ? 1 : null, mom: false, net: q.net, parts: Object.assign({}, q.parts), sent: q.sent, recv: q.recv })) };
      return endHand(s, now, p);
    }
    function showdown(s, now) {
      const t = s.tl;
      setTurn(s, -1, null, now);
      s.players.forEach(p => { if (!p.laid) { const L = allLays(p.hand, p.eaten)[0] || { melds: [] }; p.laid = L.melds; const used = [].concat(...p.laid); p.hand = p.hand.filter(c => used.indexOf(c) < 0); p.ha = ++t.haSeq; } });
      const rows = s.players.map(p => ({ p, pts: p.hand.reduce((a, c) => a + val(c), 0), mom: !p.laid.length, ha: p.ha || 99 }));
      rows.sort((a, b) => (a.mom - b.mom) || (a.pts - b.pts) || (a.ha - b.ha)); // a tie goes to whoever laid down first
      const win = rows[0].p;
      rows.forEach((r, i) => {
        r.place = i + 1;
        if (i === 0) return;
        const pay = r.mom ? PAY.mom : PAY.place[Math.min(i, 3)];
        part(r.p, r.mom ? 'mom' : 'place', -pay); part(win, 'place', pay);
      });
      t.result = { rows: rows.map(r => ({ name: r.p.name, melds: r.p.laid, left: sortHand(r.p.hand), pts: r.pts, place: r.place, mom: r.mom, net: r.p.net, parts: Object.assign({}, r.p.parts), sent: r.p.sent, recv: r.p.recv })) };
      rows.slice().reverse().forEach(r => log(s, (r.place === 1 ? '🏆 ' : '') + r.p.name + ': ' + (r.mom ? 'móm' : r.pts + ' điểm') + ' — ' + ['nhất', 'nhì', 'ba', 'bét'][Math.min(r.place - 1, 3)]));
      ev(s, { type: 'show', winner: win.name });
      return endHand(s, now, win);
    }
    function endHand(s, now, win) {
      const t = s.tl;
      t.winner = win.name;
      const rows = t.result.rows, n = s.players.length;
      s.players.forEach(p => { stat(s, p.name, 'hands'); const r = rows.find(x => x.name === p.name); if (r && r.mom && r.place !== 1) stat(s, p.name, 'mom'); });
      stat(s, win.name, 'handWins'); if (t.result.u) stat(s, win.name, 'u');
      if (t.result.u) win.lastRun = 0;
      else s.players.forEach(p => { const r = rows.find(x => x.name === p.name); p.lastRun = r && r.place === n ? (p.lastRun || 0) + 1 : 0; });
      t.deadline = null; t.turn = -1; t.step = null;
      t.nextAt = now + NEXT_MS;
      snapshot(s, t);
      if (opts(s).hands && t.handNo >= opts(s).hands) t.final = true;
      return null;
    }
    function finish(s) {
      const ranked = s.players.slice().sort((a, b) => b.chips - a.chips);
      ranked.forEach((p, i) => { p.place = i + 1; });
      s.phase = 'over'; s.winner = ranked[0].name; s.tl.settle = whoPaysWhom(s.players);
      log(s, '👑 ' + s.winner + ' wins the game with ' + ranked[0].chips + ' chips');
      ev(s, { type: 'gameover', winner: s.winner });
      s.tl.nextAt = null;
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      if (s.phase !== 'play' || !s.tl) return false;
      const t = s.tl;
      if (t.swap && now >= t.swap.until) { log(s, '🔁 Không ai đổi chỗ với ' + t.swap.by); ev(s, { type: 'swapnone', by: t.swap.by }); t.swap = null; nextIfReady(s, now); return true; }
      if (t.nextAt && now >= t.nextAt) { t.swap = null; if (t.final) finish(s); else deal(s, now); return true; }
      if (t.deadline && t.turn >= 0 && now >= t.deadline) {
        const p = s.players[t.turn];
        for (let k = 0; k < 10 && s.players[t.turn] === p && !t.nextAt; k++) { const m = botMove(s, p.name); if (!m || act(s, p.name, m, now)) break; } // the whole turn
        log(s, '⏰ ' + p.name + ' ran out of time');
        return true;
      }
      return false;
    }
    const due = s => s.tl && s.phase === 'play' ? [s.tl.deadline, s.tl.nextAt, s.tl.swap && s.tl.swap.until].filter(Boolean) : [];
    const needed = s => {
      if (s.phase !== 'play' || !s.tl) return [];
      if (s.tl.nextAt) return s.players.map(p => p.name).filter(n => s.tl.ready.indexOf(n) < 0); // bots and away players are ready at once
      return s.tl.turn >= 0 ? [s.players[s.tl.turn].name] : [];
    };
    // eat whenever it makes a phỏm; otherwise draw; lay the lowest-points phỏm; send what fits; throw the card that leaves the fewest points
    function botMove(s, name) {
      const t = s.tl, p = byName(s, name);
      if (t && p && t.nextAt) return t.ready.indexOf(name) < 0 ? { type: 'ready' } : null;
      if (!t || !p || s.players[t.turn] !== p) return null;
      if (t.step === 'draw') return t.last && !p.laid && canEat(p, t.last.card) ? { type: 'eat' } : { type: 'draw' };
      if ((t.step === 'discard' || t.step === 'ha') && uCheck(p)) return { type: 'u' };
      if (t.step === 'ha') return { type: 'ha', i: 0 };
      if (t.step === 'gui' && p.hand.length > 1) { const g = guiList(s, p).sort((a, b) => val(b.card) - val(a.card))[0]; if (g) return { type: 'gui', card: g.card, to: g.to, mi: g.mi }; }
      let best = null;
      p.hand.forEach(c => {
        if (!canThrow(p, c)) return;
        const rest = p.hand.filter(x => x !== c), b = p.laid ? { pts: rest.reduce((a, x) => a + val(x), 0) } : bestLay(rest, p.eaten); if (!b) return;
        const score = b.pts - val(c) * 0.01;
        if (!best || score < best.score) best = { c, score };
      });
      return { type: 'discard', card: (best || { c: p.hand[p.hand.length - 1] }).c };
    }
    function kick(s, name) {
      const p = byName(s, name);
      if (s.phase !== 'play' || !p) return 'Cannot remove';
      log(s, '🚪 ' + name + ' left the table');
      s.players = s.players.filter(q => q !== p);
      if (s.players.length < 2) { finish(s); return null; }
      s.tl.first = s.tl.first % s.players.length; s.tl.winner = null;
      deal(s, Date.now());
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const t = s.tl || {}, me = name ? byName(s, name) : null, o = opts(s);
      const turnP = t.turn >= 0 ? s.players[t.turn] : null;
      let options = null;
      if (me && turnP === me && !t.nextAt) {
        const eatable = t.step === 'draw' && t.last && !me.laid && canEat(me, t.last.card);
        const eatMeld = eatable ? (bestLay(me.hand.concat(t.last.card), me.eaten.concat(t.last.card)).melds.find(m => m.indexOf(t.last.card) >= 0) || null) : null;
        options = { step: t.step, eat: eatable ? t.last.card : null, eatMeld: eatMeld ? sortHand(eatMeld) : null, draw: t.step === 'draw' && t.deck.length > 0,
          u: (t.step === 'discard' || t.step === 'ha') && uCheck(me), final: me.discards.length >= FINAL - 1,
          throwable: t.step === 'discard' || t.step === 'gui' ? me.hand.filter(c => canThrow(me, c)) : [],
          lays: t.step === 'ha' ? allLays(me.hand, me.eaten) : null, gui: t.step === 'gui' && me.hand.length > 1 ? guiList(s, me) : null };
      }
      const mineLay = me && me.hand.length ? (me.laid ? { melds: [], left: sortHand(me.hand), pts: me.hand.reduce((a, c) => a + val(c), 0) } : bestLay(me.hand, me.eaten)) : null;
      const res = t.result;
      return {
        gameId: 'tala', phase: s.phase, game: s.game, me: name || null, host: s.host && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null),
        claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, chips: p.chips, net: p.net, cards: p.hand.length, discards: p.discards.slice(), eaten: p.eaten.slice(),
          laid: p.laid ? p.laid.map(m => m.slice()) : null, recv: (p.recv || []).map(x => x.card), recvFrom: Object.fromEntries((p.recv || []).map(x => [x.card, x.from])), u: !!p.u, done: done(p),
          first: i === t.first, place: p.place, alive: true, lastRun: p.lastRun || 0 })),
        swap: t.swap ? { by: t.swap.by, ms: Math.max(0, t.swap.until - now), total: SWAP_MS } : null,
        canSwap: !!(me && t.nextAt && !t.final && !t.swap && (me.lastRun || 0) >= 3 && t.swapAsked !== t.handNo),
        handNo: t.handNo || 0, hands: o.hands, round: turnP ? Math.max(t.round || 1, Math.min(FINAL, turnP.discards.length + 1)) : FINAL, deck: t.deck ? t.deck.length : 0, step: t.step,
        last: t.last || null, turn: turnP ? turnP.name : null, ms: t.deadline ? Math.max(0, t.deadline - now) : null, total: o.turnSec * 1000,
        nextMs: t.nextAt ? Math.max(0, t.nextAt - now) : null,
        result: res ? { u: res.u || null, den: res.den || null, rows: res.rows.map(r => Object.assign({}, r, { total: (byName(s, r.name) || {}).chips, melds: r.melds.map(m => sortHand(m)) })) } : null,
        hand: me ? sortHand(me.hand) : [], eaten: me ? me.eaten.slice() : [], newCard: me ? me.newCard : null, ready: t.ready || [],
        lay: mineLay ? { melds: mineLay.melds.map(m => sortHand(m)), left: sortHand(mineLay.left), pts: mineLay.pts } : null,
        options, inGame: !!me, history: t.history || [], settle: t.settle || null, canEnd: !!(me && t.nextAt && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))), handsMax: o.hands, log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, PAY, FINAL, start, again, act, tick, due, needed, botMove, kick, view, allMelds, bestLay, allLays, guiList, uCheck, canEat, canThrow, val, newDeck, sortHand, deal };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Tala = make(root.Engine);
})(this);
