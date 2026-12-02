/* Tiến Lên Miền Nam — game engine. Pure state machine on the shared room object.
   13 cards each, 2–4 players. Ranks 3 < 4 < … < K < A < 2 (heo); suits ♠ < ♣ < ♦ < ♥ break ties.
   Plays: single, đôi (pair), sám (three), sảnh (3+ in a row, no 2), đôi thông (3+ consecutive pairs, no 2), tứ quý.
   Beat a play with the same kind and size, higher top card. Chặt: 3 đôi thông cut a single 2 or a lower 3 đôi thông;
   tứ quý cuts a 2, a pair of 2s, 3 đôi thông or a lower tứ quý; 4 đôi thông cut all of those and a lower 4 đôi thông.
   Pass and you sit out the rest of that round. The first hand starts with whoever holds 3♠, and that play must use it;
   after that the last winner leads. When someone goes out, the rest play on for nhì, ba, bét.
   Về bằng heo: going out on a play that holds a 2 is allowed, but you're ranked bét for the hand (the rest play on).
   Bỏ lượt tự động: when nothing in your hand can beat the play on the table, you pass by yourself.
   Pay: bét pays nhất 2, ba pays nhì 1; cóng (never played) pays 4; thối (bét still holding 2s or bombs) pays more;
   chặt is paid on the spot; tới trắng (dealt a winning hand) takes 4 from each. No fixed number of hands: the host
   ends the game between hands. Browser: window.TienLen = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const ORDER = '3456789TJQKA2', SUITS = 'scdh';
    const DEFAULTS = { hands: 0, turnSec: 30 };
    const NEXT_MS = 60000; // the next hand starts when everyone taps Sẵn sàng; this is only the fallback
    const PAY = { place: { 2: [[1, 0, 2]], 3: [[2, 0, 2]], 4: [[3, 0, 2], [2, 1, 1]] }, cong: 4, toiTrang: 4, heoBlack: 1, heoRed: 2, bomb: 3 };
    const rnd = n => Math.floor(Math.random() * n);
    function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    const newDeck = () => shuffle([].concat(...SUITS.split('').map(su => ORDER.split('').map(r => r + su))));
    const rv = c => ORDER.indexOf(c[0]);             // 0 = 3 … 12 = 2
    const cv = c => rv(c) * 4 + SUITS.indexOf(c[1]); // a card's strength, suit included
    const sortHand = h => h.slice().sort((a, b) => cv(a) - cv(b));
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.tnOpts || {});
    const NAMES = { single: ['Rác', 'Single'], pair: ['Đôi', 'Pair'], triple: ['Sám', 'Three'], straight: ['Sảnh', 'Straight'], pairs: ['Đôi thông', 'Pair run'], quad: ['Tứ quý', 'Four of a kind'] };
    const lab = c => (c[0] === 'T' ? '10' : c[0]) + { s: '♠', c: '♣', d: '♦', h: '♥' }[c[1]];
    const stat = (s, n, k, v) => { const st = (s.stats = s.stats || {})[n] || (s.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const part = (p, k, n) => { p.parts[k] = (p.parts[k] || 0) + n; p.net += n; p.chips += n; };

    /* ---------- plays ---------- */
    function kindOf(cards) {
      if (!cards || !cards.length) return null;
      const cs = sortHand(cards), r = cs.map(rv), n = cs.length, top = cv(cs[n - 1]);
      const same = r.every(x => x === r[0]);
      if (n === 1) return { kind: 'single', n, top };
      if (same && n === 2) return { kind: 'pair', n, top };
      if (same && n === 3) return { kind: 'triple', n, top };
      if (same && n === 4) return { kind: 'quad', n, top };
      if (n >= 3 && r[n - 1] < 12 && r.every((x, i) => !i || x === r[i - 1] + 1)) return { kind: 'straight', n, top };
      if (n >= 6 && n % 2 === 0 && r[n - 1] < 12) {
        let ok = true;
        for (let i = 0; i < n; i += 2) { if (r[i] !== r[i + 1] || (i && r[i] !== r[i - 2] + 1)) { ok = false; break; } }
        if (ok) return { kind: 'pairs', n, top, runs: n / 2 };
      }
      return null;
    }
    const isHeo = k => k.kind === 'single' && Math.floor(k.top / 4) === 12;
    const isHeoPair = k => k.kind === 'pair' && Math.floor(k.top / 4) === 12;
    // can play b on top of a? (a = the play on the table, or null when leading)
    function beats(a, b) {
      if (!a) return true;
      if (b.kind === a.kind && b.n === a.n) return b.top > a.top;
      const p3 = b.kind === 'pairs' && b.runs === 3, p4 = b.kind === 'pairs' && b.runs >= 4;
      if (isHeo(a)) return p3 || b.kind === 'quad' || p4;
      if (isHeoPair(a)) return b.kind === 'quad' || p4;
      if (a.kind === 'pairs' && a.runs === 3) return b.kind === 'quad' || p4;
      if (a.kind === 'quad') return p4;
      return false;
    }
    // is this a chặt (a cut, paid on the spot), and what does the cut player pay?
    function chopValue(a, b, cards) {
      if (!a || (b.kind === a.kind && b.n === a.n && !(a.kind === 'pairs' || a.kind === 'quad'))) return 0;
      if (b.kind !== 'quad' && b.kind !== 'pairs') return 0;
      if (isHeo(a) || isHeoPair(a)) return cards.reduce((x, c) => x + (c[1] === 'h' || c[1] === 'd' ? PAY.heoRed : PAY.heoBlack), 0);
      if (a.kind === 'pairs' || a.kind === 'quad') return PAY.bomb;
      return 0;
    }
    function toiTrang(hand) {
      const cnt = {}; hand.forEach(c => { cnt[c[0]] = (cnt[c[0]] || 0) + 1; });
      if (cnt['2'] === 4) return 'Tứ quý heo';
      if (ORDER.slice(0, 12).split('').every(r => cnt[r])) return 'Sảnh rồng';
      if (Object.values(cnt).reduce((a, k) => a + Math.floor(k / 2), 0) >= 6) return '6 đôi';
      // 5 đôi thông
      let run = 0, best = 0; for (const r of ORDER.slice(0, 12)) { if ((cnt[r] || 0) >= 2) { run++; best = Math.max(best, run); } else run = 0; }
      if (best >= 5) return '5 đôi thông';
      return null;
    }

    /* every play in a hand (bots and hints) */
    function plays(hand) {
      const out = [], by = {};
      sortHand(hand).forEach(c => { (by[c[0]] = by[c[0]] || []).push(c); });
      Object.values(by).forEach(g => {
        g.forEach(c => out.push([c]));
        for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) out.push([g[i], g[j]]);
        if (g.length >= 3) { out.push(g.slice(0, 3)); if (g.length === 4) { out.push(g.slice(1, 4)); out.push(g.slice()); } }
      });
      const rs = Object.keys(by).map(r => ORDER.indexOf(r)).filter(x => x < 12).sort((a, b) => a - b);
      for (let i = 0; i < rs.length; i++) for (let j = i; j < rs.length && rs[j] - rs[i] === j - i; j++) {
        if (j - i >= 2) { out.push(rs.slice(i, j + 1).map(x => by[ORDER[x]][0])); out.push(rs.slice(i, j + 1).map(x => by[ORDER[x]][by[ORDER[x]].length - 1])); }
      }
      const pr = rs.filter(x => by[ORDER[x]].length >= 2);
      for (let i = 0; i < pr.length; i++) for (let j = i; j < pr.length && pr[j] - pr[i] === j - i; j++) {
        if (j - i >= 2) out.push([].concat(...pr.slice(i, j + 1).map(x => by[ORDER[x]].slice(-2))));
      }
      const seen = {};
      return out.map(cs => ({ cards: sortHand(cs), k: kindOf(cs) })).filter(x => x.k && !seen[x.cards.join()] && (seen[x.cards.join()] = 1));
    }

    /* the end-of-game helpers shared with Tá Lả and Sâm */
    function snapshot(s, t) { (t.history = t.history || []).push({ hand: t.handNo, chips: Object.fromEntries(s.players.map(p => [p.name, p.chips])) }); }
    function whoPaysWhom(players) {
      const pos = players.filter(p => p.chips > 0).map(p => ({ name: p.name, left: p.chips })).sort((a, b) => b.left - a.left);
      const neg = players.filter(p => p.chips < 0).map(p => ({ name: p.name, left: -p.chips })).sort((a, b) => b.left - a.left);
      const out = [];
      for (const d of neg) for (const c of pos) { if (!d.left) break; if (!c.left) continue; const a = Math.min(d.left, c.left); d.left -= a; c.left -= a; out.push({ from: d.name, to: c.name, amount: a }); }
      return out;
    }
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));

    /* ---------- a game = several hands ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Cần ít nhất 2 người';
      if (names.length > 4) return 'Tiến Lên chơi 2–4 người';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [], played: 0, out: 0, net: 0, parts: {} }));
      s.tn = { history: [{ hand: 0, chips: Object.fromEntries(names.map(n => [n, 0])) }], handNo: 0, lead: -1, turn: -1, trick: null, passed: [], pile: [], deadline: null, nextAt: null, result: null, ready: [] };
      log(s, '🃏 Tiến Lên! ' + names.length + ' người');
      deal(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.tn = null; return E.again(s); }

    function deal(s, now) {
      const t = s.tn, n = s.players.length, deck = newDeck();
      t.handNo++; t.nextAt = null; t.result = null; t.trick = null; t.passed = []; t.pile = []; t.lastTrick = null; t.ready = []; t.finished = []; t.chop = null; t.heoOut = [];
      s.players.forEach(p => { p.hand = []; p.played = 0; p.out = 0; p.net = 0; p.parts = {}; p.heoOut = false; });
      for (let r = 0; r < 13; r++) s.players.forEach(p => p.hand.push(deck.pop()));
      s.players.forEach(p => { p.hand = sortHand(p.hand); });
      t.first3 = t.handNo === 1; // the first hand: whoever holds the lowest card (3♠ with four players) leads and must play it
      if (t.first3) {
        const low = s.players.map(p => p.hand[0]).sort((a, b) => cv(a) - cv(b))[0];
        t.lead = s.players.findIndex(p => p.hand.indexOf(low) >= 0); t.mustCard = low;
      } else t.mustCard = null;
      log(s, '🂠 Ván ' + t.handNo + ' — ' + s.players[t.lead].name + ' đi trước');
      ev(s, { type: 'deal', hand: t.handNo, lead: s.players[t.lead].name });
      const tt = s.players.find(p => toiTrang(p.hand));
      if (tt) return instantWin(s, tt, toiTrang(tt.hand), now);
      setTurn(s, t.lead, now);
    }
    function setTurn(s, i, now) {
      const t = s.tn;
      t.turn = i; t.deadline = i >= 0 ? now + opts(s).turnSec * 1000 : null;
      if (i < 0) return;
      const p = s.players[i];
      if (t.trick && !canBeat(p.hand, t.trick.kind)) { // nothing in hand beats it (e.g. a pair on the table, one card left): pass for them
        t.passed.push(p.name); log(s, p.name + ' bỏ lượt (không chặn được)'); ev(s, { type: 'pass', by: p.name, auto: true });
        return advance(s, now);
      }
      ev(s, { type: 'turn', who: p.name, lead: !t.trick });
    }
    const canBeat = (hand, kind) => plays(hand).some(x => beats(kind, x.k));
    const inHand = p => p.hand.length > 0 && !p.cong; // a cóng player sits out once someone has gone out
    function nextIn(s, from) { // next player still holding cards and still in this round
      const t = s.tn, n = s.players.length;
      for (let k = 1; k <= n; k++) { const i = (from + k) % n, p = s.players[i]; if (inHand(p) && t.passed.indexOf(p.name) < 0) return i; }
      return -1;
    }
    function nextHolder(s, from) { const n = s.players.length; for (let k = 0; k < n; k++) { const i = (from + k) % n; if (inHand(s.players[i])) return i; } return -1; }

    function act(s, name, msg, now) {
      now = now || Date.now();
      if (s.phase !== 'play' || !s.tn) return 'No game running';
      const t = s.tn, p = byName(s, name);
      if (!p) return 'Bạn đang xem ván này';
      if (msg.type === 'endgame') return endGame(s, p, t);
      if (msg.type === 'ready') { if (!t.nextAt) return null; if (t.ready.indexOf(name) < 0) t.ready.push(name); if (t.ready.length >= s.players.length) deal(s, now); return null; }
      if (t.nextAt) return 'Ván đã xong, chờ ván sau';
      if (s.players[t.turn] !== p) return 'Chưa đến lượt bạn';
      if (msg.type === 'pass') {
        if (!t.trick) return 'Bạn đi trước, phải đánh';
        t.passed.push(name); log(s, name + ' bỏ lượt'); ev(s, { type: 'pass', by: name });
        return advance(s, now);
      }
      if (msg.type !== 'play') return 'Nước đi không hợp lệ';
      const cards = (msg.cards || []).filter((c, i, a) => a.indexOf(c) === i);
      if (!cards.length || cards.some(c => p.hand.indexOf(c) < 0)) return 'Chọn bài trên tay';
      const k = kindOf(cards);
      if (!k) return 'Không thành bộ';
      if (t.mustCard && cards.indexOf(t.mustCard) < 0) return 'Ván đầu phải đánh ' + lab(t.mustCard);
      const prev = t.trick && t.trick.kind;
      if (t.trick && !beats(prev, k)) return 'Không chặn được';
      const chop = t.trick ? chopValue(prev, k, t.trick.cards) : 0;
      if (chop) {
        // chặt chồng: cutting a cut moves the whole bill to the player who cut first
        const victim = byName(s, t.trick.by), total = chop + (t.chop ? t.chop.amount : 0);
        part(victim, 'chat', -total); part(p, 'chat', total); stat(s, name, 'chop');
        log(s, '🪓 ' + name + ' chặt ' + victim.name + ' (+' + total + ')');
        ev(s, { type: 'chop', by: name, victim: victim.name, pay: total, stack: !!t.chop });
        t.chop = { by: name, amount: total };
      } else t.chop = null;
      t.mustCard = null;
      p.hand = p.hand.filter(c => cards.indexOf(c) < 0); p.played++;
      t.trick = { by: name, cards: sortHand(cards), kind: k };
      t.pile.push({ by: name, cards: sortHand(cards), kind: k.kind }); if (t.pile.length > 12) t.pile.shift();
      t.lastTrick = null;
      log(s, name + ' đánh ' + NAMES[k.kind][0] + ' ' + sortHand(cards).map(lab).join(' '));
      ev(s, { type: 'play', by: name, cards: sortHand(cards), kind: k.kind, n: k.n, top: k.top });
      if (!p.hand.length && cards.some(c => c[0] === '2')) {
        // về bằng heo: out of the hand, but ranked bét (placed in endHandNow, after everyone still playing)
        p.heoOut = true; (t.heoOut = t.heoOut || []).unshift(name); stat(s, name, 'heoOut');
        log(s, '🐷 ' + name + ' về bằng heo — xử bét'); ev(s, { type: 'heoOut', who: name });
        const left = s.players.filter(inHand);
        if (left.length <= 1 || left.every(q => q.cong)) return endHandNow(s, now);
      } else if (!p.hand.length) {
        t.finished.push(name); p.out = t.finished.length;
        log(s, '🏁 ' + name + ' về ' + ['nhất', 'nhì', 'ba', 'bét'][p.out - 1]); ev(s, { type: 'out', who: name, place: p.out });
        const left = s.players.filter(inHand);
        // the first to go out ends the hand for anyone who never played (cóng)
        if (p.out === 1) s.players.forEach(q => { if (q !== p && !q.played) q.cong = true; });
        if (left.length <= 1 || left.every(q => q.cong)) return endHandNow(s, now);
      }
      return advance(s, now);
    }
    function advance(s, now) {
      const t = s.tn, cur = t.turn, nxt = nextIn(s, cur);
      const leaderIdx = s.players.findIndex(p => p.name === t.trick.by);
      if (nxt < 0 || nxt === leaderIdx) { // everyone else passed: the last player leads a new round (or the next one, if they went out)
        log(s, t.trick.by + ' thắng vòng'); ev(s, { type: 'trick', by: t.trick.by });
        t.lastTrick = { by: t.trick.by, cards: [].concat(...t.pile.map(x => x.cards)) };
        t.trick = null; t.passed = []; t.pile = []; t.chop = null;
        return setTurn(s, nextHolder(s, leaderIdx), now);
      }
      setTurn(s, nxt, now);
    }

    /* ---------- end of a hand ---------- */
    function endHandNow(s, now) {
      const t = s.tn, n = s.players.length;
      // places: who went out, in order; then the rest by fewest cards (cóng last)
      const rest = s.players.filter(p => !p.out && !p.heoOut).sort((a, b) => (a.cong ? 1 : 0) - (b.cong ? 1 : 0) || a.hand.length - b.hand.length);
      rest.forEach(p => { t.finished.push(p.name); p.out = t.finished.length; });
      (t.heoOut || []).forEach(nm => { const p = byName(s, nm); t.finished.push(nm); p.out = t.finished.length; }); // về bằng heo: bét (the latest one lowest)
      const ranked = t.finished.map(nm => byName(s, nm)), win = ranked[0];
      const rows = ranked.map(p => ({ name: p.name, place: p.out, left: sortHand(p.hand), cong: !!p.cong, thoi: 0, heo: !!p.heoOut }));
      // nhất ăn bét, nhì ăn ba (with 4 players)
      (PAY.place[n] || []).forEach(([from, to, amt]) => {
        const a = ranked[from], b = ranked[to];
        if (!a || !b || a === b || a.cong) return;
        part(a, 'hang', -amt); part(b, 'hang', amt);
      });
      ranked.forEach(p => { if (p.cong) { part(p, 'cong', -PAY.cong); part(win, 'cong', PAY.cong); stat(s, p.name, 'cong'); } });
      // thối: the last player still holding 2s or bombs pays the winner for them
      const last = ranked[ranked.length - 1];
      if (last && last !== win) {
        let thoi = last.hand.filter(c => c[0] === '2').reduce((x, c) => x + (c[1] === 'h' || c[1] === 'd' ? PAY.heoRed : PAY.heoBlack), 0);
        const cnt = {}; last.hand.forEach(c => { cnt[c[0]] = (cnt[c[0]] || 0) + 1; });
        thoi += Object.values(cnt).filter(k => k === 4).length * PAY.bomb;
        if (thoi) { part(last, 'thoi', -thoi); part(win, 'thoi', thoi); rows[rows.length - 1].thoi = thoi; }
      }
      rows.forEach(r => { const p = byName(s, r.name); r.net = p.net; r.total = p.chips; });
      t.result = { winner: win.name, how: 'out', rows };
      ev(s, { type: 'win', who: win.name, gain: win.net });
      return endHand(s, now, win);
    }
    function instantWin(s, p, why, now) {
      const t = s.tn;
      s.players.forEach(q => { if (q !== p) { part(q, 'toiTrang', -PAY.toiTrang); part(p, 'toiTrang', PAY.toiTrang); } });
      stat(s, p.name, 'toiTrang');
      t.result = { winner: p.name, how: 'toitrang', why, hand: sortHand(p.hand), rows: [p].concat(s.players.filter(q => q !== p)).map((q, i) => ({ name: q.name, place: i + 1, left: sortHand(q.hand), net: q.net, total: q.chips })) };
      log(s, '✨ ' + p.name + ' tới trắng: ' + why); ev(s, { type: 'toitrang', who: p.name, why, gain: p.net });
      return endHand(s, now, p);
    }
    function endHand(s, now, win) {
      const t = s.tn;
      s.players.forEach(p => stat(s, p.name, 'hands')); stat(s, win.name, 'handWins');
      t.lead = s.players.indexOf(win); t.turn = -1; t.deadline = null;
      t.nextAt = now + NEXT_MS;
      snapshot(s, t);
      s.players.forEach(p => { p.cong = false; });
      if (opts(s).hands && t.handNo >= opts(s).hands) finish(s);
      return null;
    }
    function endGame(s, p, t) {
      if (!t.nextAt) return 'Chỉ kết thúc được giữa hai ván';
      if (p.name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') kết thúc được';
      finish(s); return null;
    }
    function finish(s) {
      const ranked = s.players.slice().sort((a, b) => b.chips - a.chips);
      ranked.forEach((p, i) => { p.place = i + 1; });
      s.phase = 'over'; s.winner = ranked[0].name; s.tn.nextAt = null; s.tn.settle = whoPaysWhom(s.players);
      log(s, '👑 ' + s.winner + ' thắng'); ev(s, { type: 'gameover', winner: s.winner });
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      if (s.phase !== 'play' || !s.tn) return false;
      const t = s.tn;
      if (t.nextAt && now >= t.nextAt) { deal(s, now); return true; }
      if (!t.nextAt && t.deadline && now >= t.deadline) {
        const p = s.players[t.turn];
        act(s, p.name, choose(s, p), now); log(s, '⏰ ' + p.name + ' hết giờ');
        return true;
      }
      return false;
    }
    const due = s => s.tn && s.phase === 'play' ? [s.tn.deadline, s.tn.nextAt].filter(Boolean) : [];
    const needed = s => {
      if (s.phase !== 'play' || !s.tn) return [];
      if (s.tn.nextAt) return s.players.map(p => p.name).filter(n => s.tn.ready.indexOf(n) < 0);
      return s.tn.turn >= 0 ? [s.players[s.tn.turn].name] : [];
    };
    function botMove(s, name) {
      const t = s.tn, p = byName(s, name);
      if (t && p && t.nextAt) return t.ready.indexOf(name) < 0 ? { type: 'ready' } : null;
      if (!t || !p || s.players[t.turn] !== p) return null;
      return choose(s, p);
    }
    // a sensible player: lead the lowest combo that sheds the most cheap cards; follow with the cheapest beat, keep 2s and bombs
    function choose(s, p) {
      const t = s.tn, all = plays(p.hand).filter(x => !t.mustCard || x.cards.indexOf(t.mustCard) >= 0);
      if (!t.trick) {
        const score = x => Math.floor(x.k.top / 4) - (x.k.n - 1) * 1.6 + (Math.floor(x.k.top / 4) >= 11 ? 8 : 0) + (x.k.kind === 'quad' || x.k.kind === 'pairs' ? 20 : 0);
        const keep = all.filter(x => !(x.cards.length === p.hand.length && x.cards.some(c => c[0] === '2'))); // về bằng heo only if nothing else
        const pick = (keep.length ? keep : all).slice().sort((a, b) => score(a) - score(b))[0] || all[0];
        return { type: 'play', cards: pick.cards };
      }
      const heoOut = x => x.cards.length === p.hand.length && x.cards.some(c => c[0] === '2'); // would go out on a 2 = bét
      const ok = all.filter(x => beats(t.trick.kind, x.k) && !heoOut(x)).sort((a, b) => a.k.top - b.k.top);
      const heoOnTable = isHeo(t.trick.kind) || isHeoPair(t.trick.kind);
      const cheap = ok.filter(x => heoOnTable || (Math.floor(x.k.top / 4) < 12 && x.k.kind !== 'quad' && x.k.kind !== 'pairs') || p.hand.length <= 4);
      return cheap.length ? { type: 'play', cards: cheap[0].cards } : { type: 'pass' };
    }
    function kick(s, name) {
      const p = byName(s, name);
      if (s.phase !== 'play' || !p) return 'Cannot remove';
      log(s, '🚪 ' + name + ' rời bàn');
      s.players = s.players.filter(q => q !== p);
      if (s.players.length < 2) { finish(s); return null; }
      s.tn.lead = 0; s.tn.handNo = Math.max(1, s.tn.handNo); deal(s, Date.now());
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const t = s.tn || {}, me = name ? byName(s, name) : null, o = opts(s);
      const turnP = t.turn >= 0 ? s.players[t.turn] : null;
      let options = null;
      if (me && turnP === me && !t.nextAt) {
        const ch = choose(s, me);
        options = { lead: !t.trick, canPass: !!t.trick, hint: ch && ch.type === 'play' ? ch.cards : null, must: t.mustCard || null };
      }
      return {
        gameId: 'tienlen', phase: s.phase, game: s.game, me: name || null, host: hostOf(s),
        claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, chips: p.chips, net: p.net, cards: p.hand.length, passed: (t.passed || []).indexOf(p.name) >= 0,
          out: p.out || 0, heoOut: !!p.heoOut, place: p.place, alive: true, lead: i === t.lead })),
        handNo: t.handNo || 0, hands: o.hands,
        trick: t.trick ? { by: t.trick.by, cards: t.trick.cards, kind: t.trick.kind.kind, name: NAMES[t.trick.kind.kind] } : null,
        must: t.mustCard || null, pile: (t.pile || []).map(x => ({ by: x.by, cards: x.cards, kind: x.kind })), lastTrick: t.lastTrick || null,
        turn: turnP ? turnP.name : null, ms: t.deadline ? Math.max(0, t.deadline - now) : null, total: o.turnSec * 1000,
        nextMs: t.nextAt ? Math.max(0, t.nextAt - now) : null, result: t.result || null, ready: t.ready || [],
        hand: me ? sortHand(me.hand) : [], options, inGame: !!me,
        history: t.history || [], settle: t.settle || null, canEnd: !!(me && t.nextAt && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))), handsMax: o.hands,
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, PAY, NAMES, ORDER, start, again, act, tick, due, needed, botMove, kick, view, kindOf, beats, plays, toiTrang, sortHand, newDeck, deal, cv };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.TienLen = make(root.Engine);
})(this);
