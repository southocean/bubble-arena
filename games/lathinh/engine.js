/* Lật Hình: find the pairs (Memory / Concentration) for 1–10 players. Pure state machine on the room (s.lh).
   A grid of face-down cards (16/24/36/48, by the lobby or by the table size). On your turn you flip two:
     a pair  → it is yours (taken off the board) and you go again;
     a miss  → both stay up for a moment (everyone memorises), flip back, and the turn passes to the next seat.
   Most pairs wins; ties are shared. Every flip is public. A turn clock (turnSec) flips a random card for whoever stalls.
   Stages:
     deal     the cards are dealt onto the table (a short beat, no moves)
     play     the turn player flips (first or second card)
     pair     beat: the pair glows and flies to its owner; then the same player goes again (or the game ends)
     miss     beat: both cards stay up; then they turn back and the next seat plays
     end      the final ranking (phase 'over')
   Engine beats (NAM-NGU §5b): while a beat runs needed() is empty, moves are refused, due() returns the beat's end.
   Browser: window.LatHinh = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const FACES = ['pho', 'banhmi', 'nonla', 'aodai', 'xichlo', 'denlong', 'trau', 'hoasen', 'caphe', 'banhchung', 'chuamotcot', 'xemay',
      'dua', 'rong', 'maivang', 'kem', 'cachep', 'chuoi', 'thuyenthung', 'trongdong', 'quatgiay', 'quaithao', 'mangcut', 'ongsao'];
    const NAMES = { pho: 'Phở', banhmi: 'Bánh mì', nonla: 'Nón lá', aodai: 'Áo dài', xichlo: 'Xích lô', denlong: 'Đèn lồng', trau: 'Con trâu', hoasen: 'Hoa sen',
      caphe: 'Cà phê phin', banhchung: 'Bánh chưng', chuamotcot: 'Chùa Một Cột', xemay: 'Xe máy', dua: 'Trái dừa', rong: 'Con rồng', maivang: 'Mai vàng', kem: 'Kem',
      cachep: 'Cá chép', chuoi: 'Nải chuối', thuyenthung: 'Thuyền thúng', trongdong: 'Trống đồng', quatgiay: 'Quạt giấy', quaithao: 'Nón quai thao', mangcut: 'Măng cụt', ongsao: 'Đèn ông sao' };
    // the grid for each size: the same columns × rows on the phone and the big screen (one board, one story)
    const GRID = { 16: [4, 4], 24: [4, 6], 36: [6, 6], 48: [6, 8] };
    const DEFAULTS = { size: 0, turnSec: 15 };
    const OPTS_OK = { size: [0, 16, 24, 36, 48], turnSec: [10, 15, 20] };
    const DEAL_MS = 1600;   // the cards land on the table
    const PAIR_MS = 1500;   // the second card turns, the pair glows, it flies to its owner
    const MISS_MS = 1700;   // both cards stay up long enough to memorise
    const AUTO_MS = 3000;   // after the clock flipped one for you, the second follows quickly
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.lhOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const live = s => s.players.filter(p => !p.gone);
    // the board size the table gets when the lobby says "Tự động"
    const autoSize = n => n <= 2 ? 24 : n <= 4 ? 36 : 48;
    const sizeFor = (s, n) => opts(s).size || autoSize(n);
    const pairsLeft = g => g.taken.filter(t => t === null).length / 2;

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 1) return 'Cần ít nhất 1 người';
      if (names.length > 10) return 'Lật Hình dành cho 1–10 người';
      const size = sizeFor(s, names.length), now = Date.now();
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(nm => ({ name: nm, chips: 0, pairs: 0, alive: true, place: null, hand: [], streak: 0, best: 0, blind: 0, flips: 0, won: [] }));
      const faces = shuffle(FACES.slice()).slice(0, size / 2);
      s.lh = { stage: 'deal', size, cols: GRID[size][0], rows: GRID[size][1], faces: shuffle(faces.concat(faces)),
        taken: new Array(size).fill(null), seen: new Array(size).fill(0), up: [], turn: rnd(names.length), flipNo: 0,
        hist: [], last: null, stageAt: now, deadline: now + DEAL_MS, auto: false, winners: [], why: null, turns: 0 };
      log(s, '🎴 Lật Hình · ' + names.length + ' người · ' + size + ' lá');
      ev(s, { type: 'deal', size });
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.lh = null; return E.again(s); }

    const turnName = s => s.players[s.lh.turn].name;
    function nextTurn(s) { const g = s.lh; for (let k = 0; k < s.players.length; k++) { g.turn = (g.turn + 1) % s.players.length; if (!s.players[g.turn].gone) return; } }
    function toPlay(s, now, who) {
      const g = s.lh; g.stage = 'play'; g.up = []; g.autoUp = []; g.stageAt = now; g.auto = false;
      g.deadline = now + opts(s).turnSec * 1000;
      if (who) { g.turns++; ev(s, { type: 'turn', who }); }
    }

    // a flip: public to everyone (the card turns face up on every screen)
    function flip(s, i, now, auto) {
      const g = s.lh, p = s.players[g.turn];
      g.up.push(i); g.flipNo++; p.flips++; if (auto) (g.autoUp || (g.autoUp = [])).push(i);
      const fresh = !g.seen[i]; g.seen[i] = g.seen[i] || g.flipNo;
      g.hist.push({ i, f: g.faces[i], at: g.flipNo });
      ev(s, { type: 'flip', who: p.name, i, face: g.faces[i], n: g.up.length, auto: !!auto, fresh });
      if (g.up.length === 1) { g.auto = !!auto; g.stageAt = now; g.deadline = now + (auto ? AUTO_MS : opts(s).turnSec * 1000); return; }
      const [a, b] = g.up;
      if (g.faces[a] === g.faces[b]) {
        // blind luck: neither card had been seen before this turn
        const blind = g.seen[a] === g.flipNo - 1 && g.seen[b] === g.flipNo;
        g.taken[a] = g.taken[b] = p.name; p.pairs++; p.chips = p.pairs; p.streak++; p.best = Math.max(p.best, p.streak); p.won.push(g.faces[a]);
        if (blind) p.blind++;
        g.last = { who: p.name, i: a, j: b, face: g.faces[a], ok: true, streak: p.streak };
        g.stage = 'pair'; g.stageAt = now; g.deadline = now + PAIR_MS;
        log(s, '✨ ' + p.name + ' lật được cặp ' + NAMES[g.faces[a]] + (p.streak > 1 ? ' · chuỗi ' + p.streak : ''));
        ev(s, { type: 'pair', who: p.name, i: a, j: b, face: g.faces[a], streak: p.streak, left: pairsLeft(g), blind, total: p.pairs });
      } else {
        p.streak = 0;
        g.last = { who: p.name, i: a, j: b, ok: false };
        g.stage = 'miss'; g.stageAt = now; g.deadline = now + MISS_MS;
        ev(s, { type: 'miss', who: p.name, i: a, j: b });
      }
    }
    function finish(s, why) {
      const g = s.lh, best = Math.max(0, ...s.players.map(p => p.pairs));
      const ranked = s.players.slice().sort((a, b) => b.pairs - a.pairs);
      let place = 0, last = null;
      ranked.forEach((p, i) => { if (p.pairs !== last) { place = i + 1; last = p.pairs; } p.place = place; });
      g.stage = 'end'; g.deadline = null; g.up = []; g.why = why || 'done'; g.endAt = Date.now();
      g.winners = best > 0 ? s.players.filter(p => p.pairs === best).map(p => p.name) : [];
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, g.winners.length ? '🏆 ' + g.winners.join(', ') + ' thắng' : '🛑 Ván dừng');
      ev(s, { type: 'gameover', winners: g.winners.slice(), why: g.why });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.lh, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'Không có ván nào';
      if (!p || p.gone) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được'; finish(s, 'host'); return null; }
      if (msg.type === 'flip') {
        if (g.stage !== 'play') return 'Chờ chút';
        if (turnName(s) !== name) return 'Chưa tới lượt bạn';
        const i = Math.floor(+msg.i);
        if (!(i >= 0 && i < g.size)) return 'Không có lá này';
        if (g.taken[i] !== null) return 'Lá này đã có chủ';
        if (g.up.indexOf(i) >= 0) return 'Lá này đang ngửa';
        flip(s, i, now, false);
        return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const g = s.lh;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.stage === 'deal') { toPlay(s, now, turnName(s)); return true; }
      if (g.stage === 'play') { // time's up: the table flips a random card for the stalling player
        const free = g.taken.map((t, i) => t === null && g.up.indexOf(i) < 0 ? i : -1).filter(i => i >= 0);
        if (!free.length) return false;
        flip(s, free[rnd(free.length)], now, true); return true;
      }
      if (g.stage === 'pair') { if (!pairsLeft(g)) { finish(s, 'done'); return true; } toPlay(s, now, null); return true; }
      if (g.stage === 'miss') { nextTurn(s); toPlay(s, now, turnName(s)); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.lh && s.lh.deadline ? [s.lh.deadline] : []);
    const needed = s => (s.phase === 'play' && s.lh && s.lh.stage === 'play' && s.players[s.lh.turn] && !s.players[s.lh.turn].gone ? [turnName(s)] : []);

    // a bot remembers what it saw imperfectly: the older a flip, the likelier it has slipped (each bot its own memory span),
    // and even a fresh one is sometimes missed. Rolled per decision, so a bot can blank on a card it knew a moment ago.
    const hashN = t => String(t).split('').reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);
    function memory(s, name) {
      const g = s.lh, span = 10 + hashN(name) % 16, sharp = 0.85 + (hashN(name + '#') % 13) / 100, mem = {}, done = {};
      for (let k = g.hist.length - 1; k >= 0; k--) {
        const h = g.hist[k]; if (g.taken[h.i] !== null || done[h.i]) continue;
        done[h.i] = 1;
        if (Math.random() < sharp * Math.exp(-(g.flipNo - h.at) / span)) mem[h.i] = h.f;
      }
      return mem;
    }
    function botMove(s, name) {
      const g = s.lh;
      if (!g || s.phase !== 'play' || g.stage !== 'play' || turnName(s) !== name) return null;
      const free = g.taken.map((t, i) => t === null && g.up.indexOf(i) < 0 ? i : -1).filter(i => i >= 0);
      if (!free.length) return null;
      const mem = memory(s, name), known = free.filter(i => i in mem), fresh = free.filter(i => !g.seen[i]);
      const pickUnknown = () => { const pool = fresh.length ? fresh : free.filter(i => !(i in mem)); const l = pool.length ? pool : free; return l[rnd(l.length)]; };
      if (!g.up.length) {
        // a pair I remember: take it
        for (const i of known) { if (known.some(k => k !== i && mem[k] === mem[i])) return { type: 'flip', i }; }
        return { type: 'flip', i: pickUnknown() };
      }
      if (free.length === 1) return { type: 'flip', i: free[0] }; // the last two must match
      const f = g.faces[g.up[0]], j = known.find(k => mem[k] === f);
      if (j != null) return { type: 'flip', i: j };
      return { type: 'flip', i: pickUnknown() };
    }
    // a player who leaves keeps their pairs on the results but drops out of the turn order
    function kick(s, name) {
      const g = s.lh, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, '🚪 ' + name + ' rời ván');
      if (!live(s).length) { finish(s, 'empty'); return null; }
      if (s.players[g.turn] === p) {
        const now = Date.now();
        if (g.stage === 'pair' && !pairsLeft(g)) { finish(s, 'done'); return null; }
        if (g.stage === 'deal') { nextTurn(s); return null; }
        g.up = []; nextTurn(s); toPlay(s, now, turnName(s));
      }
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.lh || { taken: [], faces: [], up: [], seen: [], winners: [] }, me = name ? byName(s, name) : null, o = opts(s), st = g.stage, over = s.phase === 'over';
      const showUp = st === 'play' || st === 'pair' || st === 'miss';
      // what each slot shows: null face down, a face id when up; taken slots carry their owner (the face is never sent while down)
      const cards = (g.faces || []).map((f, i) => ({ up: (showUp && g.up.indexOf(i) >= 0) || g.taken[i] ? f : null, own: g.taken[i] || null }));
      const turn = s.lh && s.players.length && !over ? turnName(s) : null;
      return {
        gameId: 'lathinh', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, seat: i, pairs: p.pairs || 0, chips: p.pairs || 0, streak: p.streak || 0, best: p.best || 0, blind: p.blind || 0, flips: p.flips || 0,
          won: (p.won || []).slice(), alive: !p.gone, gone: !!p.gone, place: p.place })),
        stage: st || null, size: g.size || 0, cols: g.cols || 4, rows: g.rows || 4, cards, up: showUp ? g.up.slice() : [], autoUp: showUp ? (g.autoUp || []).slice() : [],
        turn, myTurn: !!(me && turn === me.name && st === 'play'),
        last: g.last ? Object.assign({}, g.last) : null, auto: !!g.auto, left: s.lh ? pairsLeft(g) : 0, pairsTotal: (g.size || 0) / 2,
        flipNo: g.flipNo || 0, turns: g.turns || 0,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null,
        msTotal: st === 'deal' ? DEAL_MS : st === 'pair' ? PAIR_MS : st === 'miss' ? MISS_MS : st === 'play' ? (g.auto ? AUTO_MS : o.turnSec * 1000) : 0,
        stageAgo: g.stageAt ? now - g.stageAt : 0, endAgo: g.endAt ? now - g.endAt : 0,
        beatMs: st === 'pair' || st === 'miss' || st === 'deal' ? Math.max(0, g.deadline - now) : null,
        winners: (g.winners || []).slice(), why: g.why || null, faceNames: NAMES,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, FACES, NAMES, GRID, DEAL_MS, PAIR_MS, MISS_MS, AUTO_MS, autoSize, start, again, act, tick, due, needed, botMove, kick, view, memory };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.LatHinh = make(root.Engine);
})(this);
