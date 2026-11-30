/* Tá Lả · Phỏm — game engine (southern rules, the common version). Pure state machine on the shared room object.
   9 cards each (10 for whoever goes first), 4 rounds of discards. Each turn: eat the last discard (only if it makes a
   phỏm with your hand) or draw, then discard. After the 4th round everyone lays down their phỏm, attaches (gửi) what
   fits other players' phỏm, and the lowest leftover points wins. Móm (no phỏm) comes last. Ù = every card in phỏm.
   Chips (điểm) change hands for eaten cards, places and Ù; a game is a set number of hands.
   Browser: window.Tala = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const RANKS = 'A23456789TJQK', SUITS = 'shdc';
    const DEFAULTS = { hands: 6, turnSec: 30 };
    const NEXT_MS = 20000; // time to read the result (everyone tapping Sẵn sàng starts the next hand sooner)
    const PAY = { eat: 1, chot: 4, place: [0, 1, 2, 3], mom: 4, u: 5 }; // nhì 1, ba 2, bét 3 (to the winner); móm 4; Ù 5 from each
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
    const canEat = (p, c) => !!bestLay(p.hand.concat(c), p.eaten.concat(c)) && allMelds(p.hand.concat(c)).some(m => m.indexOf(c) >= 0);
    // Ù: with 10 cards, everything but at most one card sits in phỏm (that one is thrown); 9 cards → all in phỏm
    function uCheck(p) {
      const b = bestLay(p.hand, p.eaten);
      return !!b && b.melds.length && b.left.length <= (p.hand.length === 10 ? 1 : 0);
    }
    // a card can be thrown only if the eaten cards still each fit a phỏm without it
    const canThrow = (p, c) => p.hand.indexOf(c) >= 0 && (!p.eaten.length || !!bestLay(p.hand.filter(x => x !== c), p.eaten));

    /* ---------- a game = several hands ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Need at least 2 players';
      if (names.length > 4) return 'Tá Lả is for 2–4 players';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [], discards: [], eaten: [], laid: null, net: 0 }));
      s.tl = { handNo: 0, first: rnd(names.length), deck: [], turn: -1, step: 'discard', round: 1, last: null, deadline: null, nextAt: null, result: null };
      log(s, '🀄 New game of Tá Lả! ' + names.length + ' players, ' + opts(s).hands + ' hands');
      deal(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.tl = null; return E.again(s); }

    function deal(s, now) {
      const t = s.tl;
      t.handNo++; t.nextAt = null; t.result = null; t.last = null; t.round = 1; t.chot = false; t.ready = [];
      if (t.handNo > 1 && t.winnerI != null) t.first = t.winnerI; // whoever won the last hand goes first
      t.deck = newDeck();
      s.players.forEach(p => { p.hand = []; p.discards = []; p.eaten = []; p.laid = null; p.sent = []; p.recv = []; p.net = 0; p.parts = {}; p.drew = 0; p.u = false; p.newCard = null; p.ateFrom = null; });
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
      t.deadline = i >= 0 ? now + opts(s).turnSec * 1000 : null;
      if (i >= 0) ev(s, { type: 'turn', who: s.players[i].name, step });
    }
    const prevIdx = (s, i) => (i - 1 + s.players.length) % s.players.length;

    function act(s, name, msg, now) {
      now = now || Date.now();
      if (s.phase !== 'play' || !s.tl) return 'No game running';
      const t = s.tl, p = byName(s, name);
      if (!p) return 'You are watching this game';
      if (msg.type === 'ready') return ready(s, p, now);
      if (t.nextAt) return 'The hand is over — next one in a moment';
      if (s.players[t.turn] !== p) return 'Not your turn';
      switch (msg.type) {
        case 'draw': {
          if (t.step !== 'draw') return 'Throw a card first';
          if (!t.deck.length) return 'The deck is empty';
          const c = t.deck.pop(); p.hand = sortHand(p.hand.concat(c)); p.drew++; p.newCard = c; p.ateFrom = null;
          log(s, name + ' bốc'); ev(s, { type: 'draw', by: name });
          t.step = 'discard'; t.deadline = now + opts(s).turnSec * 1000;
          if (uCheck(p)) ev(s, { type: 'ucan', who: name });
          return null;
        }
        case 'eat': {
          if (t.step !== 'draw') return 'Throw a card first';
          const L = t.last;
          if (!L || s.players[prevIdx(s, t.turn)].name !== L.by) return 'Nothing to eat';
          if (!canEat(p, L.card)) return 'That card does not make a phỏm with your hand';
          const from = byName(s, L.by);
          from.discards.pop();
          p.hand = sortHand(p.hand.concat(L.card)); p.eaten.push(L.card); p.newCard = L.card; p.ateFrom = from.name;
          const chot = t.round === 4, pay = chot ? PAY.chot : PAY.eat;
          part(from, 'biAn', -pay); part(p, 'an', pay);
          log(s, '🍽️ ' + name + ' ăn ' + lbl(L.card) + ' của ' + from.name + (chot ? ' — ăn chốt! ' : ' ') + '(+' + pay + ')');
          ev(s, { type: 'eat', by: name, from: from.name, card: L.card, pay, chot });
          t.last = null; t.step = 'discard'; t.deadline = now + opts(s).turnSec * 1000;
          if (uCheck(p)) ev(s, { type: 'ucan', who: name });
          return null;
        }
        case 'u': {
          if (t.step !== 'discard' || !uCheck(p)) return 'Not Ù yet';
          return winU(s, p, now);
        }
        case 'discard': {
          if (t.step !== 'discard') return 'Draw or eat first';
          const c = msg.card;
          if (p.hand.indexOf(c) < 0) return 'Not in your hand';
          if (!canThrow(p, c)) return 'You need that card for the phỏm you ate into';
          p.hand = p.hand.filter(x => x !== c); p.discards.push(c); p.newCard = null;
          t.last = { card: c, by: name };
          log(s, name + ' đánh ' + lbl(c)); ev(s, { type: 'discard', by: name, card: c, round: t.round });
          // the round ends when the player before the first one has thrown
          const n = s.players.length, last = (t.first - 1 + n) % n;
          if (t.turn === last) {
            if (t.round === 4) return showdown(s, now);
            t.round++;
          }
          setTurn(s, (t.turn + 1) % n, 'draw', now);
          return null;
        }
        default: return 'Unknown move';
      }
    }
    function ready(s, p, now) {
      const t = s.tl;
      if (!t.nextAt) return null;
      if (t.ready.indexOf(p.name) < 0) t.ready.push(p.name);
      if (t.ready.length >= s.players.length) { if (t.final) finish(s); else deal(s, now); }
      return null;
    }

    /* ---------- end of a hand ---------- */
    function winU(s, p, now) {
      const t = s.tl, b = bestLay(p.hand, p.eaten);
      p.laid = b.melds; p.u = true;
      if (b.left.length) { p.hand = p.hand.filter(c => b.left.indexOf(c) < 0); p.discards.push(b.left[0]); }
      let got = 0;
      const feeder = p.ateFrom && byName(s, p.ateFrom);
      s.players.forEach(q => { if (q !== p) { const payer = feeder || q; part(payer, feeder ? 'den' : 'u', -PAY.u); got += PAY.u; } });
      part(p, 'u', got);
      log(s, '🎉 ' + p.name + ' — Ù! (+' + got + ')' + (feeder ? ' — ' + feeder.name + ' đền làng (fed the card)' : ''));
      ev(s, { type: 'u', who: p.name, gain: got, den: feeder ? feeder.name : null });
      t.result = { u: p.name, den: feeder ? feeder.name : null, rows: [p].concat(s.players.filter(q => q !== p)).map(q => ({ name: q.name, melds: q === p ? b.melds : [], left: q === p ? [] : sortHand(q.hand), pts: null, place: q === p ? 1 : null, mom: false, net: q.net, parts: Object.assign({}, q.parts), sent: [], recv: [] })) };
      return endHand(s, now, p);
    }
    function showdown(s, now) {
      const t = s.tl, n = s.players.length;
      setTurn(s, -1, null, now);
      // lay down in turn order, starting with whoever went first; then attach (gửi) leftovers to phỏm laid earlier
      const order = Array.from({ length: n }, (_, k) => s.players[(t.first + k) % n]);
      order.forEach(p => { const b = bestLay(p.hand, p.eaten) || { melds: [], left: p.hand.slice() }; p.laid = b.melds.map(m => m.slice()); p.left = b.left.slice(); p.sent = []; });
      order.forEach((p, k) => {
        if (!p.laid.length) return; // móm players cannot send
        const targets = order.slice(0, k).filter(q => q.laid && q.laid.length);
        let moved = true;
        while (moved) {
          moved = false;
          p.left.slice().sort((a, b) => val(b) - val(a)).forEach(c => {
            if (p.left.indexOf(c) < 0) return;
            for (const q of targets) for (const m of q.laid) if (allMelds(m.concat(c)).some(x => x.length === m.length + 1)) {
              m.push(c); p.left = p.left.filter(x => x !== c); p.sent.push({ card: c, to: q.name }); q.recv.push({ card: c, from: p.name }); moved = true; return;
            }
          });
        }
      });
      const rows = order.map((p, k) => ({ p, k, pts: p.left.reduce((a, c) => a + val(c), 0), mom: !p.laid.length }));
      rows.sort((a, b) => (a.mom - b.mom) || (a.pts - b.pts) || (a.k - b.k));
      const win = rows[0].p;
      rows.forEach((r, i) => {
        r.place = i + 1;
        if (i === 0) return;
        const pay = r.mom ? PAY.mom : PAY.place[Math.min(i, 3)];
        part(r.p, r.mom ? 'mom' : 'place', -pay); part(win, 'place', pay);
      });
      t.result = { order: order.map(p => p.name), rows: rows.map(r => ({ name: r.p.name, melds: r.p.laid, left: sortHand(r.p.left), pts: r.pts, place: r.place, mom: r.mom, net: r.p.net, parts: Object.assign({}, r.p.parts), sent: r.p.sent, recv: r.p.recv })) };
      rows.slice().reverse().forEach(r => log(s, (r.place === 1 ? '🏆 ' : '') + r.p.name + ': ' + (r.mom ? 'móm' : r.pts + ' điểm') + ' — ' + ['nhất', 'nhì', 'ba', 'bét'][Math.min(r.place - 1, 3)]));
      ev(s, { type: 'show', winner: win.name });
      return endHand(s, now, win);
    }
    function endHand(s, now, win) {
      const t = s.tl;
      t.winnerI = s.players.indexOf(win);
      t.deadline = null; t.turn = -1;
      t.nextAt = now + NEXT_MS;
      if (t.handNo >= opts(s).hands) t.final = true;
      return null;
    }
    function finish(s) {
      const ranked = s.players.slice().sort((a, b) => b.chips - a.chips);
      ranked.forEach((p, i) => { p.place = i + 1; });
      s.phase = 'over'; s.winner = ranked[0].name;
      log(s, '👑 ' + s.winner + ' wins the game with ' + ranked[0].chips + ' chips');
      ev(s, { type: 'gameover', winner: s.winner });
      s.tl.nextAt = null;
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      if (s.phase !== 'play' || !s.tl) return false;
      const t = s.tl;
      if (t.nextAt && now >= t.nextAt) { if (t.final) finish(s); else deal(s, now); return true; }
      if (t.deadline && t.turn >= 0 && now >= t.deadline) {
        const p = s.players[t.turn], m = botMove(s, p.name);
        if (m) act(s, p.name, m, now);
        log(s, '⏰ ' + p.name + ' ran out of time');
        return true;
      }
      return false;
    }
    const due = s => s.tl && s.phase === 'play' ? [s.tl.deadline, s.tl.nextAt].filter(Boolean) : [];
    const needed = s => {
      if (s.phase !== 'play' || !s.tl) return [];
      if (s.tl.nextAt) return s.players.map(p => p.name).filter(n => s.tl.ready.indexOf(n) < 0); // bots and away players are ready at once
      return s.tl.turn >= 0 ? [s.players[s.tl.turn].name] : [];
    };
    // eat whenever it makes a phỏm; otherwise draw; throw the card that leaves the fewest points (highest loose card)
    function botMove(s, name) {
      const t = s.tl, p = byName(s, name);
      if (t && p && t.nextAt) return t.ready.indexOf(name) < 0 ? { type: 'ready' } : null;
      if (!t || !p || s.players[t.turn] !== p) return null;
      if (t.step === 'draw') return t.last && canEat(p, t.last.card) ? { type: 'eat' } : { type: 'draw' };
      if (uCheck(p)) return { type: 'u' };
      let best = null;
      p.hand.forEach(c => {
        if (!canThrow(p, c)) return;
        const b = bestLay(p.hand.filter(x => x !== c), p.eaten); if (!b) return;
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
        const prev = s.players[prevIdx(s, t.turn)];
        const eatable = t.step === 'draw' && t.last && t.last.by === prev.name && canEat(me, t.last.card);
        const eatMeld = eatable ? (bestLay(me.hand.concat(t.last.card), me.eaten.concat(t.last.card)).melds.find(m => m.indexOf(t.last.card) >= 0) || null) : null;
        options = { step: t.step, eat: eatable ? t.last.card : null, eatMeld: eatMeld ? sortHand(eatMeld) : null, draw: t.step === 'draw' && t.deck.length > 0, u: t.step === 'discard' && uCheck(me),
          throwable: t.step === 'discard' ? me.hand.filter(c => canThrow(me, c)) : [] };
      }
      const mineLay = me && me.hand.length ? bestLay(me.hand, me.eaten) : null;
      const res = t.result;
      return {
        gameId: 'tala', phase: s.phase, game: s.game, me: name || null, host: s.host && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null),
        claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, chips: p.chips, net: p.net, cards: p.hand.length, discards: p.discards.slice(), eaten: p.eaten.slice(),
          first: i === t.first, place: p.place, alive: true })),
        handNo: t.handNo || 0, hands: o.hands, round: t.round || 1, deck: t.deck ? t.deck.length : 0, step: t.step,
        last: t.last || null, turn: turnP ? turnP.name : null, ms: t.deadline ? Math.max(0, t.deadline - now) : null, total: o.turnSec * 1000,
        nextMs: t.nextAt ? Math.max(0, t.nextAt - now) : null,
        result: res ? { u: res.u || null, rows: res.rows.map(r => Object.assign({}, r, { melds: r.melds.map(m => sortHand(m)) })) } : null,
        hand: me ? sortHand(me.hand) : [], eaten: me ? me.eaten.slice() : [], newCard: me ? me.newCard : null, ready: t.ready || [],
        lay: mineLay ? { melds: mineLay.melds.map(m => sortHand(m)), left: sortHand(mineLay.left), pts: mineLay.pts } : null,
        options, inGame: !!me, log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, PAY, start, again, act, tick, due, needed, botMove, kick, view, allMelds, bestLay, uCheck, canEat, canThrow, val, newDeck, sortHand, deal };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Tala = make(root.Engine);
})(this);
