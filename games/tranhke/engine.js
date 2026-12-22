/* Tranh Kể — Dixit, Vietnamese style. Pure state machine on the shared room object (state in s.tk).
   Each round one player is the storyteller (Bà kể). They pick a card from their hand and say a clue out loud (typing it
   is optional). Everyone else adds the card from their hand that best fits the clue (with 3 players: two cards each).
   The cards are shuffled and shown; everyone but the storyteller votes for the storyteller's card (never their own).
   Scoring (Dixit 2021): everyone or nobody finds it → storyteller 0, everyone else 2. Otherwise the storyteller and every
   finder 3. Every other player +1 per vote on their card. Hands refill to 6 (3 players: 7). First to the target (30) wins,
   or the game ends when the deck can no longer refill the hands. Every step has a clock that acts for you.
   Browser: window.TranhKe = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const DECK = 84;                       // c1 … c84 (14 sheets × 6 paintings)
    const OUT = [];                        // c76 was chopsticks standing in rice (the offering for the dead); repainted 2 Dec 2026
    const DEFAULTS = { target: 30, tellSec: 90, pickSec: 60, voteSec: 45 };
    const NEXT_MS = 45000;                 // the result: Ready taps itself after this
    const FINAL_MS = 9000;                 // the winning round: a short look at the coins, then the Dragon Gate
    const REVEAL_LEAD = 900;               // after the last painting is handed in: it lands face down on the big screen before the turning starts
    const REVEAL_MS = 600;                 // per card: the big screen turns them over one by one before votes count
    const rnd = n => Math.floor(Math.random() * n);
    function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.tkOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const handSize = s => (s.players.length === 3 ? 7 : 6);
    const perPlayer = s => (s.players.length === 3 ? 2 : 1); // cards each non-storyteller adds
    const stat = (s, n, k, v) => { const st = (s.stats = s.stats || {})[n] || (s.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };

    /* ---------- a game = rounds until someone reaches the target ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 3) return 'Cần ít nhất 3 người';
      if (names.length > 8) return 'Tranh Kể dành cho 3–8 người';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [], net: 0 }));
      const deck = shuffle(Array.from({ length: DECK }, (_, i) => 'c' + (i + 1)).filter(c => OUT.indexOf(c) < 0));
      s.tk = { round: 0, teller: -1, deck, stage: 'tell', card: null, clue: '', played: {}, table: [], votes: {}, deadline: null, revealAt: null,
        nextAt: null, result: null, ready: [], history: [], scores0: {}, used: [], why: null };
      const hs = handSize(s);
      s.players.forEach(p => { p.hand = s.tk.deck.splice(0, hs); });
      log(s, '🎨 Tranh Kể · ' + names.length + ' người');
      newRound(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.tk = null; return E.again(s); }

    function newRound(s, now) {
      const t = s.tk, n = s.players.length;
      t.round++; t.teller = (t.teller + 1) % n;
      t.stage = 'tell'; t.card = null; t.clue = ''; t.played = {}; t.table = []; t.votes = {}; t.result = null; t.ready = []; t.nextAt = null; t.revealAt = null;
      t.deadline = now + opts(s).tellSec * 1000;
      ev(s, { type: 'round', round: t.round, teller: s.players[t.teller].name });
    }
    const teller = s => s.players[s.tk.teller];
    const others = s => s.players.filter(p => p !== teller(s));
    const pickedAll = s => others(s).every(p => (s.tk.played[p.name] || []).length >= perPlayer(s));
    const votedAll = s => others(s).every(p => s.tk.votes[p.name]);

    function act(s, name, msg, now) {
      now = now || Date.now();
      if (s.phase !== 'play' || !s.tk) return 'No game running';
      const t = s.tk, p = byName(s, name);
      if (!p) return 'Bạn đang xem ván này';
      if (msg.type === 'endgame') return endGame(s, p, t);
      if (msg.type === 'ready') {
        if (t.stage !== 'result') return null;
        if (t.ready.indexOf(name) < 0) t.ready.push(name);
        if (t.ready.length >= s.players.length) nextRound(s, now);
        return null;
      }
      if (msg.type === 'tell') {
        if (t.stage !== 'tell') return 'Không phải lúc kể';
        if (teller(s) !== p) return 'Bạn không phải người kể';
        if (p.hand.indexOf(msg.card) < 0) return 'Tranh này không có trong tay bạn';
        t.card = msg.card; t.clue = String(msg.clue || '').replace(/\s+/g, ' ').trim().slice(0, 80);
        p.hand = p.hand.filter(c => c !== msg.card);
        t.played[name] = [msg.card];
        t.stage = 'pick'; t.deadline = now + opts(s).pickSec * 1000;
        log(s, '🗣️ ' + name + (t.clue ? ': “' + t.clue + '”' : ' đã kể'));
        ev(s, { type: 'tell', who: name, clue: t.clue });
        return null;
      }
      if (msg.type === 'pick') {
        if (t.stage !== 'pick') return 'Không phải lúc chọn tranh';
        if (teller(s) === p) return 'Người kể không chọn thêm';
        const mine = t.played[name] || [];
        if (mine.length >= perPlayer(s)) return 'Bạn đã chọn rồi';
        if (p.hand.indexOf(msg.card) < 0) return 'Tranh này không có trong tay bạn';
        p.hand = p.hand.filter(c => c !== msg.card);
        t.played[name] = mine.concat([msg.card]);
        ev(s, { type: 'picked', who: name, n: t.played[name].length });
        if (pickedAll(s)) reveal(s, now);
        return null;
      }
      if (msg.type === 'unpick') { // change your mind while others are still choosing
        if (t.stage !== 'pick') return null;
        const mine = t.played[name] || []; if (!mine.length || teller(s) === p) return null;
        const c = mine.indexOf(msg.card) >= 0 ? msg.card : mine[mine.length - 1]; t.played[name] = mine.filter(x => x !== c); p.hand.push(c);
        ev(s, { type: 'unpicked', who: name });
        return null;
      }
      if (msg.type === 'vote') {
        if (t.stage !== 'vote') return 'Không phải lúc bầu';
        if (teller(s) === p) return 'Người kể không bầu';
        const c = msg.card;
        if (t.table.indexOf(c) < 0) return 'Không có tranh này';
        if (now < revealed(t)) return 'Chờ lật hết tranh'; // every card is face up before any vote counts
        if ((t.played[name] || []).indexOf(c) >= 0) return 'Không bầu tranh của mình';
        const had = !!t.votes[name];
        t.votes[name] = c;
        if (!had) ev(s, { type: 'voted', who: name });
        if (votedAll(s)) score(s, now);
        return null;
      }
      return 'Not a move';
    }

    function reveal(s, now) {
      const t = s.tk;
      t.table = shuffle([].concat.apply([], Object.keys(t.played).map(n => t.played[n])));
      t.stage = 'vote'; t.revealAt = now + REVEAL_LEAD; t.deadline = t.revealAt + t.table.length * REVEAL_MS + opts(s).voteSec * 1000; // the last painting lands face down first
      log(s, '🂠 ' + t.table.length + ' tranh lật lên');
      ev(s, { type: 'reveal', n: t.table.length });
    }
    const revealed = t => (t.revealAt || 0) + Math.max(0, t.table.length - 1) * REVEAL_MS + 700;
    const ownerOf = (s, c) => Object.keys(s.tk.played).find(n => s.tk.played[n].indexOf(c) >= 0) || null;

    function score(s, now) {
      const t = s.tk, tl = teller(s), voters = others(s);
      const finders = voters.filter(p => t.votes[p.name] === t.card).map(p => p.name);
      const all = finders.length === voters.length, none = finders.length === 0;
      const gain = {}; s.players.forEach(p => { gain[p.name] = 0; });
      if (all || none) voters.forEach(p => { gain[p.name] += 2; });
      else { gain[tl.name] += 3; finders.forEach(n => { gain[n] += 3; }); }
      voters.forEach(p => { const c = t.votes[p.name], o = c && ownerOf(s, c); if (o && o !== tl.name) gain[o] += 1; });
      const before = {}; s.players.forEach(p => { before[p.name] = p.chips; p.chips += gain[p.name]; p.net = gain[p.name]; });
      const cards = t.table.map(c => ({ card: c, owner: ownerOf(s, c), votes: voters.filter(p => t.votes[p.name] === c).map(p => p.name) }));
      const kind = all ? 'all' : none ? 'none' : 'some';
      t.result = { teller: tl.name, card: t.card, clue: t.clue, kind, finders, gain, before, cards };
      t.history.push({ round: t.round, teller: tl.name, card: t.card, clue: t.clue, kind, cards, gain: Object.assign({}, gain) });
      if (kind === 'some') stat(s, tl.name, 'perfect');
      finders.forEach(n => stat(s, n, 'found'));
      log(s, kind === 'all' ? '😅 Ai cũng đoán ra' : kind === 'none' ? '🙈 Không ai đoán ra' : '🎯 ' + finders.length + ' người đoán ra');
      ev(s, { type: 'score', teller: tl.name, kind, finders, gain });
      t.stage = 'result'; t.deadline = null; t.ready = [];
      // the end: someone reached the Dragon Gate. The paintings of this round go to the used pile, which is shuffled back
      // in when the deck runs low, so big tables (6 to 8) also play to the target and everyone gets to tell.
      t.used = (t.used || []).concat(t.table);
      const top = Math.max.apply(null, s.players.map(p => p.chips));
      if (top >= opts(s).target) { t.final = true; t.why = 'target'; }
      t.nextAt = now + (t.final ? FINAL_MS : NEXT_MS);
    }
    function nextRound(s, now) {
      const t = s.tk;
      if (t.final) return finish(s);
      const want = s.players.reduce((a, p) => a + Math.max(0, handSize(s) - p.hand.length), 0);
      if (t.deck.length < want && t.used && t.used.length) { t.deck = shuffle(t.deck.concat(t.used)); t.used = []; log(s, '🔀 Xáo lại tranh đã dùng'); ev(s, { type: 'reshuffle' }); }
      s.players.forEach(p => { while (p.hand.length < handSize(s) && t.deck.length) p.hand.push(t.deck.pop()); });
      newRound(s, now);
    }
    function endGame(s, p, t) {
      if (t.stage !== 'result') return 'Kết thúc ván khi xem điểm';
      if (p.name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được';
      t.why = 'host'; finish(s); return null;
    }
    function finish(s) {
      const ranked = s.players.slice().sort((a, b) => b.chips - a.chips);
      let place = 0, last = null;
      ranked.forEach((p, i) => { if (p.chips !== last) { place = i + 1; last = p.chips; } p.place = place; });
      s.phase = 'over'; s.winner = ranked[0].name; s.tk.winners = ranked.filter(p => p.place === 1).map(p => p.name); s.tk.nextAt = null; s.tk.stage = 'end';
      log(s, '🐉 ' + s.tk.winners.join(', ') + ' hoá rồng'); ev(s, { type: 'gameover', winner: s.winner, winners: s.tk.winners.slice() });
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      if (s.phase !== 'play' || !s.tk) return false;
      const t = s.tk;
      if (t.stage === 'result') { if (t.nextAt && now >= t.nextAt) { nextRound(s, now); return true; } return false; }
      if (!t.deadline || now < t.deadline) return false;
      if (t.stage === 'tell') { const p = teller(s); log(s, '⏰ ' + p.name + ' hết giờ, lượt kể chuyển sang người sau'); ev(s, { type: 'skip', who: p.name }); t.round--; newRound(s, now); return true; }
      if (t.stage === 'pick') { others(s).forEach(p => { while (s.tk.stage === 'pick' && (t.played[p.name] || []).length < perPlayer(s)) act(s, p.name, { type: 'pick', card: p.hand[rnd(p.hand.length)] }, now); }); return true; }
      if (t.stage === 'vote') { others(s).forEach(p => { if (s.tk.stage === 'vote' && !t.votes[p.name]) { const ok = t.table.filter(c => (t.played[p.name] || []).indexOf(c) < 0); act(s, p.name, { type: 'vote', card: ok[rnd(ok.length)] }, now); } }); return true; }
      return false;
    }
    const due = s => s.tk && s.phase === 'play' ? [s.tk.deadline, s.tk.nextAt].filter(Boolean) : [];
    const needed = s => {
      if (s.phase !== 'play' || !s.tk) return [];
      const t = s.tk;
      if (t.stage === 'result') return s.players.map(p => p.name).filter(n => t.ready.indexOf(n) < 0);
      if (t.stage === 'tell') return [teller(s).name];
      if (t.stage === 'pick') return others(s).filter(p => (t.played[p.name] || []).length < perPlayer(s)).map(p => p.name);
      if (t.stage === 'vote') return others(s).filter(p => !t.votes[p.name]).map(p => p.name);
      return [];
    };
    const CLUES = ['Đi một ngày đàng, học một sàng khôn', 'Nước chảy đá mòn', 'Giấc mơ trưa hè', 'Quê nhà', 'Mẹ ơi', 'Trăng tròn', 'Một mình', 'Tết đến rồi',
      'Ăn quả nhớ kẻ trồng cây', 'Bình yên', 'Ngày xửa ngày xưa', 'Lạc lối', 'Chờ đợi', 'Bí mật', 'Tuổi thơ', 'Tình bạn', 'Kỳ diệu', 'Chuyến đi cuối cùng'];
    function botMove(s, name) {
      const t = s.tk, p = byName(s, name);
      if (!t || !p || s.phase !== 'play') return null;
      if (t.stage === 'result') return t.ready.indexOf(name) < 0 ? { type: 'ready' } : null;
      if (t.stage === 'tell') return teller(s) === p ? { type: 'tell', card: p.hand[rnd(p.hand.length)], clue: CLUES[rnd(CLUES.length)] } : null;
      if (t.stage === 'pick') return teller(s) !== p && (t.played[name] || []).length < perPlayer(s) ? { type: 'pick', card: p.hand[rnd(p.hand.length)] } : null;
      if (t.stage === 'vote') {
        if (teller(s) === p || t.votes[name] || Date.now() < revealed(t)) return null;
        const ok = t.table.filter(c => (t.played[name] || []).indexOf(c) < 0);
        return { type: 'vote', card: Math.random() < 0.45 && ok.indexOf(t.card) >= 0 ? t.card : ok[rnd(ok.length)] }; // bots find the storyteller's card a bit more often than chance
      }
      return null;
    }
    function kick(s, name) {
      const p = byName(s, name);
      if (s.phase !== 'play' || !p) return 'Cannot remove';
      log(s, '🚪 ' + name + ' rời ván');
      const t = s.tk, wasTeller = teller(s) === p, i = s.players.indexOf(p);
      t.deck = t.deck.concat(p.hand);
      s.players = s.players.filter(q => q !== p);
      if (s.players.length < 3) { finish(s); return null; }
      if (i < t.teller || (i === t.teller && t.stage === 'result')) t.teller = (t.teller - 1 + s.players.length) % s.players.length;
      delete t.votes[name]; t.ready = t.ready.filter(n => n !== name);
      if (t.stage !== 'result' && (wasTeller || t.stage === 'tell')) { // a round without its storyteller starts over with the next one
        Object.keys(t.played).forEach(n => { const q = byName(s, n); if (q) q.hand = q.hand.concat(t.played[n]); });
        t.teller = (t.teller - 1 + s.players.length) % s.players.length;
        newRound(s, Date.now());
        return null;
      }
      if (t.played[name]) { t.table = t.table.filter(c => t.played[name].indexOf(c) < 0); delete t.played[name]; }
      Object.keys(t.votes).forEach(n => { if (t.table.indexOf(t.votes[n]) < 0) delete t.votes[n]; });
      if (t.stage === 'pick' && pickedAll(s)) reveal(s, Date.now());
      else if (t.stage === 'vote' && votedAll(s)) score(s, Date.now());
      else if (t.stage === 'result' && t.ready.length >= s.players.length) nextRound(s, Date.now());
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const t = s.tk || {}, me = name ? byName(s, name) : null, o = opts(s), tl = t.teller >= 0 && s.players[t.teller];
      const st = t.stage, show = st === 'result' || st === 'end';
      const total = st === 'tell' ? o.tellSec * 1000 : st === 'pick' ? o.pickSec * 1000 : st === 'vote' ? (t.table || []).length * REVEAL_MS + o.voteSec * 1000 : t.final ? FINAL_MS : NEXT_MS;
      return {
        gameId: 'tranhke', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, chips: p.chips, net: p.net, place: p.place, alive: true, teller: i === t.teller,
          picked: (t.played && t.played[p.name] || []).length, voted: !!(t.votes && t.votes[p.name]), ready: (t.ready || []).indexOf(p.name) >= 0 })),
        round: t.round || 0, stage: st || null, teller: tl ? tl.name : null, isTeller: !!(me && tl === me), clue: st === 'tell' ? '' : t.clue || '',
        perPlayer: s.players.length === 3 ? 2 : 1, target: o.target, deck: (t.deck || []).length,
        hand: me ? me.hand.slice() : [], mine: me && t.played ? (t.played[me.name] || []).slice() : [], myVote: me && t.votes ? t.votes[me.name] || null : null,
        table: st === 'vote' || show ? (t.table || []).slice() : [], revealMs: t.revealAt ? now - t.revealAt : null, revealEach: REVEAL_MS,
        tellerCard: show || (me && tl === me && t.card) ? t.card : null,
        result: show ? t.result : null, final: !!t.final,
        ms: t.deadline ? Math.max(0, t.deadline - now) : null, total, nextMs: t.nextAt ? Math.max(0, t.nextAt - now) : null, ready: t.ready || [],
        inGame: !!me, canEnd: !!(me && st === 'result' && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        history: t.history || [], why: t.why || null, winners: t.winners || (s.winner ? [s.winner] : []), used: (t.used || []).length,
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, DECK, NEXT_MS, REVEAL_MS, start, again, act, tick, due, needed, botMove, kick, view, ownerOf };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.TranhKe = make(root.Engine);
})(this);
