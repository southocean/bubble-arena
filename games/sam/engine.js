/* Sâm Lốc — game engine. Pure state machine on the shared room object.
   10 cards each, 2–5 players. Ranks 3 < 4 < … < K < A < 2; suits do not count. Plays: single, pair (đôi), triple (sám),
   four of a kind (tứ quý), straight (sảnh, 3+ in a row, no 2). Beat a play with the same kind and size, higher.
   Tứ quý cuts (chặt) a single 2. Once you pass you are out of that trick. First to empty their hand wins.
   When nothing in your hand can beat the play on the table, you pass by yourself.
   Báo Sâm: before the first play you can promise to go out without anyone beating you — win big or pay big.
   Tới trắng (instant win at the deal): tứ quý 2, five pairs, or a 10-card dragon straight.
   Browser: window.Sam = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const ORDER = '3456789TJQKA2', SUITS = 'shdc';
    const DEFAULTS = { hands: 0, turnSec: 30 };
    const SAM_MS = 9000, NEXT_MS = 60000; // next hand: when everyone taps Sẵn sàng (60 s is only the fallback)
    const PAY = { card: 1, cong: 15, heo: 5, chat: 5, sam: 20, toiTrang: 20 };
    const rnd = n => Math.floor(Math.random() * n);
    function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    const newDeck = () => shuffle([].concat(...SUITS.split('').map(su => ORDER.split('').map(r => r + su))));
    const rv = c => ORDER.indexOf(c[0]);                        // 0 = 3 … 12 = 2
    const sortHand = h => h.slice().sort((a, b) => rv(a) - rv(b) || SUITS.indexOf(a[1]) - SUITS.indexOf(b[1]));
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.smOpts || {});
    const NAMES = { single: ['Rác', 'Single'], pair: ['Đôi', 'Pair'], triple: ['Sám', 'Three'], quad: ['Tứ quý', 'Four of a kind'], straight: ['Sảnh', 'Straight'] };

    /* ---------- plays ---------- */
    function kindOf(cards) {
      if (!cards || !cards.length) return null;
      const v = cards.map(rv).sort((a, b) => a - b), n = v.length, same = v.every(x => x === v[0]);
      if (n === 1) return { kind: 'single', top: v[0], n };
      if (same && n === 2) return { kind: 'pair', top: v[0], n };
      if (same && n === 3) return { kind: 'triple', top: v[0], n };
      if (same && n === 4) return { kind: 'quad', top: v[0], n };
      if (n >= 3 && v[n - 1] < 12 && v.every((x, i) => !i || x === v[i - 1] + 1)) return { kind: 'straight', top: v[n - 1], n };
      if (n >= 3 && v.indexOf(12) >= 0) { // a 2 in a straight only counts low: A-2-3, 2-3-4 …
        const lo = cards.map(c => c[0] === '2' ? -1 : c[0] === 'A' ? -2 : rv(c)).sort((a, b) => a - b);
        if (lo.every((x, i) => !i || x === lo[i - 1] + 1) && lo[n - 1] >= 0) return { kind: 'straight', top: lo[n - 1], n };
      }
      return null;
    }
    // can `b` be played on top of `a`?
    function beats(a, b) {
      if (!a) return true;
      if (b.kind === a.kind && b.n === a.n) return b.top > a.top;
      if (b.kind === 'quad' && a.kind === 'single' && a.top === 12) return true; // tứ quý chặt heo
      return false;
    }
    function toiTrang(hand) {
      const cnt = {}; hand.forEach(c => { cnt[c[0]] = (cnt[c[0]] || 0) + 1; });
      if (cnt['2'] === 4) return 'Tứ quý heo';
      if (Object.values(cnt).reduce((a, k) => a + Math.floor(k / 2), 0) >= 5) return '5 đôi';
      const k = kindOf(hand); if (k && k.kind === 'straight' && k.n === 10) return 'Sảnh rồng';
      if (hand.every(c => c[1] === 'h' || c[1] === 'd') || hand.every(c => c[1] === 's' || c[1] === 'c')) return 'Đồng màu';
      return null;
    }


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

    /* ---------- a game = several hands ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Need at least 2 players';
      if (names.length > 5) return 'Sâm chơi 2–5 người';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [], played: 0, out: false, net: 0 }));
      s.sm = { history: [{ hand: 0, chips: Object.fromEntries(names.map(n => [n, 0])) }], handNo: 0, lead: rnd(names.length), turn: -1, trick: null, passed: [], sam: null, step: 'sam', deadline: null, nextAt: null, result: null, pile: [] };
      log(s, '🎴 New game of Sâm! ' + names.length + ' players, ' + opts(s).hands + ' hands');
      deal(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.sm = null; return E.again(s); }

    function deal(s, now) {
      const t = s.sm, n = s.players.length, deck = newDeck();
      t.handNo++; t.ready = []; t.nextAt = null; t.result = null; t.trick = null; t.passed = []; t.sam = null; t.pile = []; t.noSam = []; t.den = null; t.lastTrick = null; t.chop = null;
      s.players.forEach(p => { p.hand = []; p.played = 0; p.net = 0; p.one = false; });
      for (let r = 0; r < 10; r++) for (let k = 0; k < n; k++) s.players[(t.lead + k) % n].hand.push(deck.pop());
      s.players.forEach(p => { p.hand = sortHand(p.hand); });
      log(s, '🂠 Hand ' + t.handNo + ' — ' + s.players[t.lead].name + ' leads');
      ev(s, { type: 'deal', hand: t.handNo, lead: s.players[t.lead].name });
      const tt = s.players.find(p => toiTrang(p.hand));
      if (tt) return instantWin(s, tt, toiTrang(tt.hand), now);
      // Báo Sâm window: anyone may declare before the first card
      t.step = 'sam'; t.turn = -1; t.deadline = now + SAM_MS;
      ev(s, { type: 'samask' });
    }
    function beginPlay(s, now) {
      const t = s.sm;
      t.step = 'play'; t.deadline = null; t.noSam = [];
      setTurn(s, t.sam ? s.players.findIndex(p => p.name === t.sam) : t.lead, now);
    }
    function setTurn(s, i, now) {
      const t = s.sm;
      t.turn = i; t.deadline = i >= 0 ? now + opts(s).turnSec * 1000 : null;
      if (i < 0) return;
      const p = s.players[i];
      if (t.trick && !plays(p.hand).some(x => beats(t.trick.kind, x.k))) { // nothing in hand beats it (e.g. a pair on the table, one card left): pass for them
        t.passed.push(p.name); log(s, p.name + ' bỏ lượt (không chặn được)'); ev(s, { type: 'pass', by: p.name, auto: true });
        if (t.den && t.den.for === p.name) t.den = null;
        return advance(s, now);
      }
      ev(s, { type: 'turn', who: p.name, lead: !t.trick });
    }
    function nextAfter(s, from) { const n = s.players.length; for (let k = 1; k <= n; k++) { const i = (from + k) % n; if (s.players[i].hand.length) return i; } return -1; }
    function nextIn(s, from) { // next player still in this trick
      const t = s.sm, n = s.players.length;
      for (let k = 1; k <= n; k++) { const i = (from + k) % n; const p = s.players[i]; if (p.hand.length && t.passed.indexOf(p.name) < 0) return i; }
      return -1;
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      if (s.phase !== 'play' || !s.sm) return 'No game running';
      const t = s.sm, p = byName(s, name);
      if (!p) return 'Bạn đang xem ván này';
      if (msg.type === 'endgame') return endGame(s, p, t);
      if (msg.type === 'ready') { // everyone ready: the next hand starts sooner
        if (!t.nextAt) return null;
        if ((t.ready = t.ready || []).indexOf(name) < 0) t.ready.push(name);
        if (t.ready.length >= s.players.length) { if (t.final) finish(s); else deal(s, now); }
        return null;
      }
      if (t.nextAt) return 'Ván đã xong, chờ ván sau';
      if (msg.type === 'sam') {
        if (t.step !== 'sam') return 'Đã quá lúc báo Sâm';
        if (t.sam) return t.sam + ' đã báo Sâm';
        t.sam = name; log(s, '📣 ' + name + ' báo Sâm!'); ev(s, { type: 'sam', who: name });
        beginPlay(s, now); return null;
      }
      if (msg.type === 'nosam') { // everyone says no → start
        if (t.step !== 'sam') return null;
        (t.noSam = t.noSam || []).indexOf(name) < 0 && t.noSam.push(name);
        if (t.noSam.length >= s.players.length) { t.noSam = []; beginPlay(s, now); }
        return null;
      }
      if (t.step !== 'play') return 'Chờ báo Sâm xong';
      if (s.players[t.turn] !== p) return 'Chưa đến lượt bạn';
      if (msg.type === 'pass') {
        if (!t.trick) return 'Bạn đi trước, phải đánh';
        t.passed.push(name); log(s, name + ' bỏ lượt'); ev(s, { type: 'pass', by: name });
        if (t.den && t.den.for === name) t.den = null; // they could not (or did not) go out on that card
        return advance(s, now);
      }
      if (msg.type !== 'play') return 'Nước đi không hợp lệ';
      const cards = (msg.cards || []).filter((c, i, a) => a.indexOf(c) === i);
      if (!cards.length || cards.some(c => p.hand.indexOf(c) < 0)) return 'Chọn bài trên tay';
      const k = kindOf(cards);
      if (!k) return 'Không thành bộ';
      const prev = t.trick && t.trick.kind;
      if (t.trick && !beats(prev, k)) return 'Không chặn được ' + describe(t.trick.kind, t.trick.cards);
      // Sâm broken: someone beats the declarer
      if (t.sam && t.trick && t.trick.by === t.sam && name !== t.sam) {
        commit(s, p, cards, k, now);
        return samFail(s, p, now);
      }
      const nx = s.players[nextAfter(s, t.turn)];
      if (k.kind === 'single' && nx && nx !== p && nx.hand.length === 1) {
        const high = Math.max(...p.hand.map(rv)), theirs = rv(nx.hand[0]);
        if (k.top < high && theirs > k.top) { t.den = { by: name, for: nx.name }; log(s, '⚠️ ' + name + ' did not block ' + nx.name + '’s báo 1 — pays for everyone if ' + nx.name + ' goes out'); ev(s, { type: 'den', by: name, for: nx.name }); }
        else if (t.den && t.den.for === nx.name) t.den = null;
      }
      const chop = t.trick && k.kind === 'quad' && prev.kind === 'single' && prev.top === 12;
      // chặt chồng: a higher tứ quý over a tứ quý that just cut a 2 — the first chopper pays double
      if (t.trick && k.kind === 'quad' && prev.kind === 'quad' && t.chop && t.chop.by === t.trick.by) {
        const first = byName(s, t.chop.by), pay = PAY.chat * 2;
        first.chips -= pay; first.net -= pay; p.chips += pay; p.net += pay;
        log(s, '🪓🪓 ' + name + ' chặt chồng over ' + first.name + '! (+' + pay + ')');
        stat(s, name, 'chop'); ev(s, { type: 'chop', by: name, victim: first.name, pay, stack: true });
        t.chop = { by: name };
      }
      if (chop) {
        const victim = byName(s, t.trick.by);
        victim.chips -= PAY.chat; victim.net -= PAY.chat; p.chips += PAY.chat; p.net += PAY.chat;
        log(s, '🪓 ' + name + ' chặt ' + victim.name + '’s 2 with tứ quý! (+' + PAY.chat + ')');
        stat(s, name, 'chop'); ev(s, { type: 'chop', by: name, victim: victim.name, pay: PAY.chat });
        t.chop = { by: name };
      }
      commit(s, p, cards, k, now);
      if (!p.hand.length) return t.sam && t.sam === name ? samWin(s, p, now) : winHand(s, p, now);
      if (t.den && t.den.for === name && t.den.by !== name) t.den = null; // they played on something else: the duty is over
      return advance(s, now);
    }
    function commit(s, p, cards, k, now) {
      const t = s.sm;
      p.hand = p.hand.filter(c => cards.indexOf(c) < 0); p.played++;
      t.trick = { by: p.name, cards: sortHand(cards), kind: k };
      t.pile.push({ by: p.name, cards: sortHand(cards), kind: k.kind, at: now }); t.lastTrick = null;
      if (t.pile.length > 12) t.pile.shift();
      log(s, p.name + ' plays ' + describe(k, cards));
      ev(s, { type: 'play', by: p.name, cards: sortHand(cards), kind: k.kind, n: k.n, top: k.top });
      if (p.hand.length === 1 && !p.one) { p.one = true; log(s, '☝️ ' + p.name + ' báo 1 — one card left!'); ev(s, { type: 'one', who: p.name }); }
    }
    function advance(s, now) {
      const t = s.sm, cur = t.turn, nxt = nextIn(s, cur);
      const leader = s.players.findIndex(p => p.name === t.trick.by);
      if (nxt < 0 || nxt === leader) { // everyone else passed: the trick goes to whoever played last; they lead again
        log(s, t.trick.by + ' takes the trick'); ev(s, { type: 'trick', by: t.trick.by });
        t.lastTrick = { by: t.trick.by, cards: [].concat(...t.pile.map(x => x.cards)) };
        t.trick = null; t.passed = []; t.pile = []; t.chop = null; t.den = null;
        return setTurn(s, s.players[leader].hand.length ? leader : nextIn(s, leader), now);
      }
      setTurn(s, nxt, now);
    }
    const describe = (k, cards) => { const nm = NAMES[k.kind]; return nm[0] + ' ' + sortHand(cards).map(c => c[0] === 'T' ? '10' : c[0]).join(k.kind === 'straight' ? '-' : ' '); };

    const stat = (s, n, k, v) => { const st = (s.stats = s.stats || {})[n] || (s.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); }; // per-player counts for the club's trophies
    /* ---------- payments ---------- */
    function settle(s, win, now, kindNote) {
      const t = s.sm, rows = [];
      s.players.forEach(p => {
        if (p === win) return;
        const cong = p.played === 0, heo = p.hand.filter(c => c[0] === '2').length;
        const pay = (cong ? PAY.cong : p.hand.length * PAY.card) + heo * PAY.heo;
        p.chips -= pay; p.net -= pay; win.chips += pay; win.net += pay;
        rows.push({ name: p.name, left: sortHand(p.hand), cong, heo, pay });
      });
      return rows;
    }
    function winHand(s, p, now) {
      const t = s.sm;
      if (t.den && t.den.for === p.name && byName(s, t.den.by)) {
        const d = byName(s, t.den.by); let total = 0;
        s.players.forEach(q => { if (q === p) return; const pay = (q.played === 0 ? PAY.cong : q.hand.length * PAY.card) + q.hand.filter(c => c[0] === '2').length * PAY.heo; total += pay; });
        d.chips -= total; d.net -= total; p.chips += total; p.net += total;
        log(s, '💸 ' + d.name + ' đền: pays everyone’s share (' + total + ') for not blocking'); ev(s, { type: 'win', who: p.name, gain: p.net, den: d.name });
        const covered = s.players.filter(q => q !== p && q !== d).map(q => ({ name: q.name, left: sortHand(q.hand), pay: 0, coveredBy: d.name }));
        t.result = { winner: p.name, how: 'out', den: d.name, rows: [{ name: d.name, left: sortHand(d.hand), pay: total, den: true }].concat(covered) };
        return endHand(s, now, p);
      }
      const rows = settle(s, p, now);
      log(s, '🏆 ' + p.name + ' goes out first (+' + p.net + ')');
      ev(s, { type: 'win', who: p.name, gain: p.net });
      t.result = { winner: p.name, how: 'out', rows };
      return endHand(s, now, p);
    }
    function samWin(s, p, now) {
      const t = s.sm; let got = 0;
      s.players.forEach(q => { if (q !== p) { q.chips -= PAY.sam; q.net -= PAY.sam; got += PAY.sam; } });
      p.chips += got; p.net += got;
      log(s, '🎉 ' + p.name + ' made Sâm! (+' + got + ')'); ev(s, { type: 'samwin', who: p.name, gain: got });
      t.result = { winner: p.name, how: 'sam', rows: s.players.filter(q => q !== p).map(q => ({ name: q.name, left: sortHand(q.hand), pay: PAY.sam })) };
      return endHand(s, now, p);
    }
    function samFail(s, blocker, now) {
      const t = s.sm, d = byName(s, t.sam); let paid = 0;
      s.players.forEach(q => { if (q !== d) { q.chips += PAY.sam; q.net += PAY.sam; paid += PAY.sam; } });
      d.chips -= paid; d.net -= paid;
      log(s, '💥 ' + blocker.name + ' breaks ' + d.name + '’s Sâm! ' + d.name + ' pays everyone ' + PAY.sam);
      ev(s, { type: 'samfail', who: d.name, by: blocker.name, pay: paid });
      t.result = { winner: blocker.name, how: 'samfail', loser: d.name, rows: [{ name: d.name, left: sortHand(d.hand), pay: paid }] };
      return endHand(s, now, blocker);
    }
    function instantWin(s, p, why, now) {
      const t = s.sm; let got = 0;
      s.players.forEach(q => { if (q !== p) { q.chips -= PAY.toiTrang; q.net -= PAY.toiTrang; got += PAY.toiTrang; } });
      p.chips += got; p.net += got;
      log(s, '✨ ' + p.name + ' — tới trắng: ' + why + '! (+' + got + ')'); ev(s, { type: 'toitrang', who: p.name, why, gain: got });
      t.result = { winner: p.name, how: 'toitrang', why, hand: sortHand(p.hand), rows: s.players.filter(q => q !== p).map(q => ({ name: q.name, left: sortHand(q.hand), pay: PAY.toiTrang })) };
      return endHand(s, now, p);
    }
    function endHand(s, now, win) {
      const t = s.sm;
      s.players.forEach(p => { stat(s, p.name, 'hands'); const r = t.result && (t.result.rows || []).find(x => x.name === p.name); if (r && r.cong) stat(s, p.name, 'cong'); });
      stat(s, win.name, 'handWins');
      if (t.result && t.result.how === 'sam') stat(s, win.name, 'samWin');
      if (t.result && t.result.how === 'toitrang') stat(s, win.name, 'toiTrang');
      t.lead = s.players.indexOf(win); t.turn = -1; t.deadline = null; t.step = 'done';
      t.nextAt = now + NEXT_MS;
      snapshot(s, t);
      if (opts(s).hands && t.handNo >= opts(s).hands) t.final = true;
      return null;
    }
    function finish(s) {
      const ranked = s.players.slice().sort((a, b) => b.chips - a.chips);
      ranked.forEach((p, i) => { p.place = i + 1; });
      s.phase = 'over'; s.winner = ranked[0].name; s.sm.settle = whoPaysWhom(s.players); s.sm.nextAt = null;
      log(s, '👑 ' + s.winner + ' wins the game with ' + ranked[0].chips + ' chips'); ev(s, { type: 'gameover', winner: s.winner });
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      if (s.phase !== 'play' || !s.sm) return false;
      const t = s.sm;
      if (t.nextAt && now >= t.nextAt) { if (t.final) finish(s); else deal(s, now); return true; }
      if (t.step === 'sam' && t.deadline && now >= t.deadline) { beginPlay(s, now); return true; }
      if (t.step === 'play' && t.deadline && now >= t.deadline) {
        const p = s.players[t.turn], m = choose(s, p);
        act(s, p.name, m, now); log(s, '⏰ ' + p.name + ' ran out of time');
        return true;
      }
      return false;
    }
    const due = s => s.sm && s.phase === 'play' ? [s.sm.deadline, s.sm.nextAt].filter(Boolean) : [];
    const needed = s => {
      if (s.phase !== 'play' || !s.sm) return [];
      if (s.sm.nextAt) return s.players.map(p => p.name).filter(n => (s.sm.ready || []).indexOf(n) < 0);
      if (s.sm.step === 'sam') return s.players.map(p => p.name).filter(n => (s.sm.noSam || []).indexOf(n) < 0);
      return s.sm.step === 'play' && s.sm.turn >= 0 ? [s.players[s.sm.turn].name] : [];
    };
    // every play in a hand (for bots and hints)
    function plays(hand) {
      const out = [], by = {};
      hand.forEach(c => { (by[c[0]] = by[c[0]] || []).push(c); });
      Object.values(by).forEach(g => { for (let k = 1; k <= g.length; k++) out.push(g.slice(0, k)); });
      const rs = Object.keys(by).map(r => ORDER.indexOf(r)).filter(x => x < 12).sort((a, b) => a - b);
      for (let i = 0; i < rs.length; i++) for (let j = i; j < rs.length && rs[j] - rs[i] === j - i; j++) if (j - i >= 2) out.push(rs.slice(i, j + 1).map(x => by[ORDER[x]][0]));
      if (by['2'] && by['3']) { // low straights: (A-)2-3-4…
        const low = (by['A'] ? ['A'] : []).concat(['2']);
        for (let st = 0; st < low.length; st++) { const run = low.slice(st); for (const r of ORDER.slice(0, 11)) { if (!by[r]) break; run.push(r); if (run.length >= 3) out.push(run.map(x => by[x][0])); } }
      }
      return out.map(cs => ({ cards: cs, k: kindOf(cs) })).filter(x => x.k);
    }
    function botMove(s, name) {
      const t = s.sm, p = byName(s, name);
      if (t && p && t.nextAt) return (t.ready || []).indexOf(name) < 0 ? { type: 'ready' } : null;
      if (t && p && t.step === 'sam') return { type: 'nosam' };
      if (!t || !p || t.step !== 'play' || s.players[t.turn] !== p) return null;
      return choose(s, p);
    }
    // the play a sensible player makes: lead whole combos from the bottom; follow with the cheapest beat, no 2 unless needed;
    // with the next player on one card, block with the highest single
    function choose(s, p) {
      const t = s.sm, all = plays(p.hand), nx = s.players[nextAfter(s, t.turn)], block = nx && nx !== p && nx.hand.length === 1;
      if (!t.trick) { // lead: the longest run from the bottom, else the lowest pair/sám, else the lowest single
        const singles = all.filter(x => x.k.kind === 'single').sort((a, b) => a.k.top - b.k.top);
        const cnt = {}; p.hand.forEach(c => { cnt[c[0]] = (cnt[c[0]] || 0) + 1; });
        const keeps = x => x.k.kind !== 'straight' || x.cards.every(c => cnt[c[0]] < 3); // a straight must not split a sám or tứ quý
        // shed the most low cards: lower top first, longer combos count as lower
        const score = x => x.k.top - (x.k.n - 1) * 1.5 + (x.k.top >= 11 ? 6 : 0);
        const combos = all.filter(x => x.k.kind !== 'single' && x.k.kind !== 'quad' && keeps(x)).sort((a, b) => score(a) - score(b));
        const pick = (block ? null : combos[0] && score(combos[0]) <= (singles[0] ? singles[0].k.top + 1 : 99) ? combos[0] : null) || combos.find(x => x.k.top < 11) || (block ? singles[singles.length - 1] : singles[0]) || combos[0] || all[0];
        return { type: 'play', cards: pick.cards };
      }
      const ok = all.filter(x => beats(t.trick.kind, x.k)).sort((a, b) => a.k.top - b.k.top);
      if (block && t.trick.kind.kind === 'single' && ok.length) return { type: 'play', cards: ok[ok.length - 1].cards };
      const cheap = ok.filter(x => x.k.top < 12 || p.hand.length <= 3 || x.k.kind === 'quad');
      return cheap.length ? { type: 'play', cards: cheap[0].cards } : { type: 'pass' };
    }
    function kick(s, name) {
      const p = byName(s, name);
      if (s.phase !== 'play' || !p) return 'Cannot remove';
      log(s, '🚪 ' + name + ' left the table');
      s.players = s.players.filter(q => q !== p);
      if (s.players.length < 2) { finish(s); return null; }
      s.sm.lead = 0; deal(s, Date.now());
      return null;
    }

    function view(s, name, now) {
      now = now || Date.now();
      const t = s.sm || {}, me = name ? byName(s, name) : null, o = opts(s);
      const turnP = t.turn >= 0 ? s.players[t.turn] : null;
      let options = null;
      if (me && t.step === 'sam' && !t.sam) options = { sam: true, said: (t.noSam || []).indexOf(name) >= 0 };
      if (me && turnP === me && t.step === 'play' && !t.nextAt) {
        const playable = plays(me.hand).filter(x => beats(t.trick && t.trick.kind, x.k));
        const ch = choose(s, me), nx = s.players[nextAfter(s, t.turn)];
        options = { lead: !t.trick, canPass: !!t.trick, any: playable.length > 0, hint: ch && ch.type === 'play' ? ch.cards : null,
          block: nx && nx !== me && nx.hand.length === 1 && (!t.trick || t.trick.kind.kind === 'single') ? nx.name : null, high: me.hand.length ? sortHand(me.hand)[me.hand.length - 1] : null };
      }
      return {
        gameId: 'sam', phase: s.phase, game: s.game, me: name || null, host: s.host && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null),
        claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, chips: p.chips, net: p.net, cards: p.hand.length, played: p.played, passed: (t.passed || []).indexOf(p.name) >= 0,
          one: p.hand.length === 1, place: p.place, alive: true, lead: i === t.lead, saidNo: t.step === 'sam' && (t.noSam || []).indexOf(p.name) >= 0 })),
        handNo: t.handNo || 0, hands: o.hands, step: t.step, sam: t.sam || null,
        trick: t.trick ? { by: t.trick.by, cards: t.trick.cards, kind: t.trick.kind.kind, name: NAMES[t.trick.kind.kind] } : null,
        pile: (t.pile || []).map(x => ({ by: x.by, cards: x.cards, kind: x.kind })), lastTrick: t.lastTrick || null,
        turn: turnP ? turnP.name : null, ms: t.deadline ? Math.max(0, t.deadline - now) : null, total: t.step === 'sam' ? SAM_MS : o.turnSec * 1000,
        nextMs: t.nextAt ? Math.max(0, t.nextAt - now) : null, result: t.result || null,
        hand: me ? sortHand(me.hand) : [], options, inGame: !!me, history: t.history || [], settle: t.settle || null, canEnd: !!(me && t.nextAt && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))), handsMax: o.hands, ready: t.ready || [],
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, PAY, NAMES, ORDER, start, again, act, tick, due, needed, botMove, kick, view, kindOf, beats, plays, toiTrang, sortHand, newDeck, deal };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Sam = make(root.Engine);
})(this);
