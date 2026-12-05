/* Nhanh Mắt: the spot-the-match race (genre: Dobble / Spot It!). Pure state machine on the room (s.nm).
   The deck is a projective plane of order 5: 31 symbols, 31 round cards, 6 symbols a card, and any two cards share
   exactly one symbol. Everyone races at once; the server decides by arrival order (the first right tap wins).
   Modes (lobby option `mode`):
     gom  (default) the centre pile is face up, each player has one card. Spot the symbol your card shares with the
          centre card and tap it: you win the centre card, it becomes your card, the next one flips. Most cards when
          the pile runs out wins.
     xa   all cards are dealt, one goes to the centre. Spot the match between your top card and the centre: your card
          goes onto the centre (it is the new centre), your next card shows. First to empty their pile wins.
   Stages: count (3·2·1, everyone sees the first card together) → race ⇄ won (a short engine beat: the card flies,
   nobody can tap) → … → end. A wrong tap freezes you for FREEZE_MS.
   Bots plan a human reaction (1.5–4 s) per card and sometimes tap the wrong symbol. Bot seats (claims "bot:…") and
   players a bot stands in for (s.away) are played by tick() at exactly the planned moment (due() reports it), so the
   Worker's 1.5 s bot polling does not round their reactions; botMove() returns the same planned tap for every other
   driver (the sims, the harness).
   Browser: window.NhanhMat = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    // 31 stickers: the 11 new Nhanh Mắt ones + 20 Lật Hình faces (the five weakest at small size are left out, WISHLIST)
    const SYMS = ['bong', 'co4la', 'duahau', 'ga', 'mattrang', 'mattroi', 'meo', 'ngua', 'o', 'ot', 'vit',
      'aodai', 'banhchung', 'banhmi', 'cachep', 'chuoi', 'denlong', 'dua', 'hoasen', 'kem', 'maivang', 'mangcut', 'nonla',
      'ongsao', 'pho', 'quatgiay', 'rong', 'trau', 'trongdong', 'xemay', 'xichlo'];
    const NAMES = { bong: 'Quả bóng', co4la: 'Cỏ bốn lá', duahau: 'Dưa hấu', ga: 'Con gà', mattrang: 'Mặt trăng', mattroi: 'Mặt trời', meo: 'Con mèo',
      ngua: 'Ngựa gỗ', o: 'Cái ô', ot: 'Quả ớt', vit: 'Vịt vàng', aodai: 'Áo dài', banhchung: 'Bánh chưng', banhmi: 'Bánh mì', cachep: 'Cá chép',
      chuoi: 'Nải chuối', denlong: 'Đèn lồng', dua: 'Trái dừa', hoasen: 'Hoa sen', kem: 'Cây kem', maivang: 'Hoa mai', mangcut: 'Măng cụt',
      nonla: 'Nón lá', ongsao: 'Đèn ông sao', pho: 'Bát phở', quatgiay: 'Quạt giấy', rong: 'Con rồng', trau: 'Con trâu', trongdong: 'Trống đồng',
      xemay: 'Xe máy', xichlo: 'Xích lô' };
    // the projective plane of order q = 5: points (x, y) in Z5², 5 slope points m, one vertical point; lines y = mx + b,
    // x = c, and the line at infinity. Each line is a card, each point a symbol.
    const Q = 5;
    const DECK = (function () {
      const P = (x, y) => x * Q + y, SL = m => Q * Q + m, VERT = Q * Q + Q, cards = [];
      for (let m = 0; m < Q; m++) for (let b = 0; b < Q; b++) { const c = []; for (let x = 0; x < Q; x++) c.push(P(x, (m * x + b) % Q)); c.push(SL(m)); cards.push(c); }
      for (let x = 0; x < Q; x++) { const c = []; for (let y = 0; y < Q; y++) c.push(P(x, y)); c.push(VERT); cards.push(c); }
      const inf = []; for (let m = 0; m < Q; m++) inf.push(SL(m)); inf.push(VERT); cards.push(inf);
      return cards.map(c => c.map(i => SYMS[i]));
    })();
    const shared = (a, b) => DECK[a].filter(k => DECK[b].indexOf(k) >= 0);

    const DEFAULTS = { mode: 'gom' };
    const OPTS_OK = { mode: ['gom', 'xa'] };
    const COUNT_MS = 3000;   // 3 · 2 · 1, then the first card flips for everyone
    const WIN_MS = 800;      // the engine beat after a win: the match glows, the card flies, the next one flips (NAM-NGU §5b)
    const LAST_MS = 1900;    // the winning card of the game lands (and Lá cuối! splashes) before the end screen
    const FREEZE_MS = 1000;  // a wrong tap freezes you
    const BOT_MIN = 1500, BOT_SPAN = 2500, BOT_MISS = 0.12;
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.nmOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const top = (g, n) => { const p = g.piles[n]; return p && p.length ? p[p.length - 1] : null; };
    const score = (g, n) => g.mode === 'gom' ? g.piles[n].length - 1 : g.piles[n].length;
    const auto = (s, n) => /^bot:/.test(String((s.claims || {})[n] || '')) || !!(s.away && s.away[n]);

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Cần ít nhất 2 người';
      if (names.length > 8) return 'Nhanh Mắt dành cho 2–8 người';
      const o = opts(s), now = Date.now();
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [] }));
      const deck = shuffle(DECK.map((_, i) => i)), piles = {};
      let centre;
      if (o.mode === 'xa') { // everyone gets the same number; the odd cards stay under the centre card (out of play)
        centre = deck.pop(); const each = Math.floor(deck.length / names.length);
        names.forEach(n => { piles[n] = deck.splice(0, each); });
        deck.length = 0;
      } else { names.forEach(n => { piles[n] = [deck.pop()]; }); centre = deck.pop(); }
      s.nm = { mode: o.mode, stage: 'count', deck, centre, piles, frozen: {}, round: 0, flipAt: null, stageAt: now, deadline: now + COUNT_MS,
        last: null, wins: [], misses: {}, plan: {}, why: null, winners: [], final: false, dealt: names.reduce((a, n) => (a[n] = piles[n].length, a), {}) };
      names.forEach(n => { s.nm.misses[n] = 0; });
      log(s, '👀 Nhanh Mắt · ' + names.length + ' người · ' + (o.mode === 'xa' ? 'Xả bài' : 'Gom bài'));
      ev(s, { type: 'count' });
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.nm = null; return E.again(s); }

    // a fresh centre card: the race is on; every bot plans its reaction
    function flip(s, now) {
      const g = s.nm;
      g.stage = 'race'; g.round++; g.flipAt = now; g.stageAt = now; g.deadline = null; g.plan = {};
      s.players.forEach(p => plan(s, p.name, now, 1));
      ev(s, { type: 'flip', round: g.round, centre: g.centre });
    }
    // when this player (if a bot) taps, and what: the match, or now and then a wrong symbol of their own card
    function plan(s, n, base, fresh) {
      const g = s.nm, t = top(g, n); if (t === null || g.centre === null) return;
      const miss = Math.random() < (fresh ? BOT_MISS : BOT_MISS * 0.6);
      const k = shared(t, g.centre)[0], wrong = DECK[t].filter(x => x !== k);
      const span = fresh ? BOT_SPAN : 1800, min = fresh ? BOT_MIN : 600;
      g.plan[n] = { at: base + min + Math.round(Math.pow(Math.random(), 1.2) * span), sym: miss ? wrong[rnd(wrong.length)] : k, c: g.centre, t };
    }
    function win(s, n, sym, now) {
      const g = s.nm, t = top(g, n), ms = now - g.flipAt, prev = g.centre;
      let card, gone = false;
      if (g.mode === 'gom') { card = g.centre; g.piles[n].push(card); g.centre = null; gone = !g.deck.length; }
      else { card = g.piles[n].pop(); g.centre = card; gone = !g.piles[n].length; }
      g.last = { who: n, sym, card, from: t, prev, ms, round: g.round };
      g.wins.push({ who: n, sym, ms });
      g.stage = 'won'; g.stageAt = now; g.deadline = now + (gone ? LAST_MS : WIN_MS); g.plan = {}; g.final = gone;
      log(s, '👀 ' + n + ' · ' + NAMES[sym] + ' · ' + (ms / 1000).toFixed(1) + 's');
      ev(s, { type: 'win', who: n, sym, card, from: t, prev, ms, round: g.round, final: gone, score: score(g, n) });
    }
    function afterWin(s, now) {
      const g = s.nm;
      if (g.final) { finish(s, g.mode === 'xa' ? 'empty' : 'pile'); return; }
      if (g.mode === 'gom') g.centre = g.deck.pop();
      flip(s, now);
    }
    function finish(s, why) {
      const g = s.nm, names = s.players.map(p => p.name);
      const key = n => g.mode === 'gom' ? -score(g, n) : score(g, n); // gom: most cards; xả: fewest left
      const ranked = names.slice().sort((a, b) => key(a) - key(b));
      let place = 0, lastK = null;
      ranked.forEach((n, i) => { const k = key(n); if (k !== lastK) { place = i + 1; lastK = k; } byName(s, n).place = place; });
      g.stage = 'end'; g.deadline = null; g.why = why; g.plan = {};
      g.winners = ranked.filter(n => byName(s, n).place === 1);
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, '🏆 ' + g.winners.join(', ') + ' thắng');
      ev(s, { type: 'gameover', winners: g.winners.slice(), why });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.nm, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'Không có ván nào';
      if (!p) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') {
        if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được';
        finish(s, 'host'); return null;
      }
      if (msg.type !== 'tap') return 'Not a move';
      // a race: anything that arrives too late, too early or while frozen is simply dropped (no error toast)
      if (g.stage !== 'race') return null;
      if (msg.c != null && +msg.c !== g.centre) return null;
      if ((g.frozen[name] || 0) > now) return null;
      const t = top(g, name); if (t === null) return null;
      if (msg.t != null && +msg.t !== t) return null;
      const sym = String(msg.sym || '');
      if (DECK[t].indexOf(sym) < 0 && DECK[g.centre].indexOf(sym) < 0) return 'Không có hình này';
      if (sym === shared(t, g.centre)[0]) { win(s, name, sym, now); return null; }
      g.frozen[name] = now + FREEZE_MS; g.misses[name] = (g.misses[name] || 0) + 1;
      plan(s, name, now + FREEZE_MS, 0);
      ev(s, { type: 'miss', who: name, sym, until: now + FREEZE_MS });
      return null;
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const g = s.nm; if (s.phase !== 'play' || !g) return false;
      if (g.stage === 'count' && now >= g.deadline) { flip(s, now); return true; }
      if (g.stage === 'won' && now >= g.deadline) { afterWin(s, now); return true; }
      if (g.stage === 'race') { // bot seats tap at their planned moment
        const due = s.players.map(p => p.name).filter(n => auto(s, n) && g.plan[n] && g.plan[n].at <= now && (g.frozen[n] || 0) <= now)
          .sort((a, b) => g.plan[a].at - g.plan[b].at);
        for (const n of due) { const pl = g.plan[n]; if (!pl || g.stage !== 'race') break; act(s, n, { type: 'tap', sym: pl.sym, c: pl.c, t: pl.t }, now); }
        return due.length > 0;
      }
      return false;
    }
    const due = s => {
      const g = s.nm; if (!g || s.phase !== 'play') return [];
      if (g.stage === 'count' || g.stage === 'won') return [g.deadline];
      if (g.stage === 'race') return s.players.map(p => p.name).filter(n => auto(s, n) && g.plan[n]).map(n => Math.max(g.plan[n].at, g.frozen[n] || 0));
      return [];
    };
    // the race needs everyone (and never waits on a single player, so the room's idle takeover never fires)
    const needed = s => (s.phase === 'play' && s.nm && s.nm.stage === 'race' ? s.players.map(p => p.name) : []);
    function botMove(s, name, now) {
      now = now || Date.now();
      const g = s.nm; if (!g || s.phase !== 'play' || g.stage !== 'race' || !byName(s, name)) return null;
      if ((g.frozen[name] || 0) > now) return null;
      const t = top(g, name); if (t === null) return null;
      let pl = g.plan[name];
      if (!pl || pl.c !== g.centre || pl.t !== t) { plan(s, name, now, 1); pl = g.plan[name]; }
      if (!pl || now < pl.at) return null;
      return { type: 'tap', sym: pl.sym, c: pl.c, t: pl.t };
    }
    function kick(s, name) {
      const g = s.nm, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g) return 'Cannot remove';
      s.players = s.players.filter(q => q !== p); delete g.piles[name]; delete g.plan[name];
      log(s, '🚪 ' + name + ' rời ván');
      if (s.players.length < 2) finish(s, 'empty');
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.nm || { piles: {}, frozen: {}, wins: [], misses: {}, dealt: {} };
      const me = name ? byName(s, name) : null, o = opts(s), st = g.stage;
      const fastest = g.wins && g.wins.length ? g.wins.reduce((a, w) => (w.ms < a.ms ? w : a)) : null;
      return {
        gameId: 'nhanhmat', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        mode: g.mode || o.mode,
        players: s.players.map((p, i) => ({ name: p.name, alive: true, chips: 0, seat: i, place: p.place,
          score: g.piles[p.name] ? score(g, p.name) : 0, top: g.piles[p.name] ? top(g, p.name) : null, dealt: g.dealt[p.name] || 0,
          frozen: Math.max(0, (g.frozen[p.name] || 0) - now), wins: (g.wins || []).filter(w => w.who === p.name).length, misses: g.misses[p.name] || 0 })),
        stage: st || null, round: g.round || 0, centre: g.centre == null ? null : g.centre, deckLeft: g.deck ? g.deck.length : 0,
        // Gom: the next centre card (the top of the face-up pile), so it can start flipping while the won card flies
        next: st === 'won' && g.mode === 'gom' && !g.final && g.deck && g.deck.length ? g.deck[g.deck.length - 1] : null,
        myTop: me && g.piles[me.name] ? top(g, me.name) : null, myFrozen: me ? Math.max(0, (g.frozen[me.name] || 0) - now) : 0,
        last: g.last ? Object.assign({}, g.last) : null, wins: (g.wins || []).slice(), fastest,
        stageAgo: g.stageAt ? now - g.stageAt : 0, ms: g.deadline ? Math.max(0, g.deadline - now) : null,
        countMs: COUNT_MS, winMs: WIN_MS, lastMs: LAST_MS, freezeMs: FREEZE_MS, final: !!g.final,
        why: g.why || null, winners: g.winners || [], symNames: NAMES,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, SYMS, NAMES, DECK, shared, COUNT_MS, WIN_MS, LAST_MS, FREEZE_MS, BOT_MIN, BOT_SPAN,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.NhanhMat = make(root.Engine);
})(this);
