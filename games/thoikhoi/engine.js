/* Thôi Khỏi: a card nobody wants, and a pile of coins that grows on it. Pure state machine on the room (s.tx).
   Our own game in the genre of No Thanks!: the cards 3–35, nine taken out unseen; 11 xu each at 3–5 players, 9 at 6, 7 at 7.
   One card lies face up in the middle with the pot on it. On your turn: Thôi khỏi (pay 1 xu onto the card, the turn moves
   on) or Lấy (take the card and every xu on it; you then turn the next card and decide again). No xu left: you must take.
   Runs of consecutive numbers score only their lowest card; every xu is −1; the lowest score wins.
   Stages:
     turn   someone decides; the turn clock (turnSec) pays Thôi khỏi for them (or takes, when they are broke)
     took   an engine beat (TAKE_MS): the card and its xu fly to the taker, then the next card turns over
     fin    the last card was taken: a beat (FIN_MS) so the take lands, then the end
   Chip counts are open (docs/THOIKHOI.md says why). Browser: window.ThoiKhoi = make(window.Engine). Node: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { turnSec: 12 };
    const OPTS_OK = { turnSec: [8, 12, 20] };
    const LOW = 3, HIGH = 35, OUT = 9;
    const CHIPS = n => (n <= 5 ? 11 : n === 6 ? 9 : 7);
    const TAKE_MS = 1400, FIN_MS = 1700;
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.txOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));

    /* ---------- scoring ---------- */
    // the cards split into runs of consecutive numbers (ascending); each run scores its lowest card
    function runs(cards) {
      const c = cards.slice().sort((a, b) => a - b), out = [];
      c.forEach(x => { const r = out[out.length - 1]; if (r && x === r[r.length - 1] + 1) r.push(x); else out.push([x]); });
      return out;
    }
    const points = cards => runs(cards).reduce((a, r) => a + r[0], 0);
    const score = p => points(p.cards) - p.chips;
    // what taking card c would add to your card points (a card next to a run costs little or nothing)
    const cost = (cards, c) => points(cards.concat([c])) - points(cards);

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 3) return 'Cần ít nhất 3 người';
      if (names.length > 7) return 'Thôi Khỏi dành cho 3–7 người';
      const n = names.length, chips = CHIPS(n), now = Date.now();
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(nm => ({ name: nm, chips, cards: [], alive: true, place: null, hand: [], passes: 0 }));
      const deck = shuffle(Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i));
      const out = deck.splice(0, OUT).sort((a, b) => a - b);
      s.tx = { stage: 'turn', n, start: chips, deck, out, card: deck.shift(), pot: 0, turn: names.indexOf(s.txLoser) >= 0 ? names.indexOf(s.txLoser) : rnd(n), passRun: 0, // last game's last place starts (catch-up); the first game is random
        deadline: now + opts(s).turnSec * 1000, stageAt: now, takes: [], left: [], winners: [], last: null };
      log(s, '🪙 Thôi Khỏi · ' + n + ' người · ' + chips + ' xu mỗi người');
      ev(s, { type: 'flip', card: s.tx.card, by: s.players[s.tx.turn].name, first: true });
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.tx = null; return E.again(s); }

    const cur = s => s.players[s.tx.turn];
    function nextTurn(s) { s.tx.turn = (s.tx.turn + 1) % s.players.length; }
    function newClock(s, now) { s.tx.deadline = now + opts(s).turnSec * 1000; s.tx.stageAt = now; }

    function pass(s, p, now, auto) {
      const g = s.tx;
      p.chips--; p.passes++; g.pot++; g.passRun++;
      const around = g.passRun % s.players.length === 0; // the card went all the way round the table
      ev(s, { type: 'pass', who: p.name, pot: g.pot, chips: p.chips, card: g.card, auto: !!auto, around });
      nextTurn(s); newClock(s, now);
    }
    function take(s, p, now, auto) {
      const g = s.tx, c = g.card, pot = g.pot, forced = p.chips === 0;
      const before = points(p.cards);
      p.cards.push(c); p.cards.sort((a, b) => a - b); p.chips += pot;
      const t = { who: p.name, card: c, pot, forced, cost: points(p.cards) - before };
      g.takes.push(t); g.last = t;
      log(s, '🃏 ' + p.name + ' lấy ' + c + (pot ? ' cùng ' + pot + ' xu' : ''));
      g.card = null; g.pot = 0; g.passRun = 0; g.stageAt = now;
      g.stage = g.deck.length ? 'took' : 'fin'; g.deadline = now + (g.deck.length ? TAKE_MS : FIN_MS);
      ev(s, Object.assign({ type: 'take', auto: !!auto, chips: p.chips, last: !g.deck.length }, t));
    }
    function flip(s, now) {
      const g = s.tx;
      g.card = g.deck.shift(); g.pot = 0; g.stage = 'turn'; newClock(s, now);
      ev(s, { type: 'flip', card: g.card, by: cur(s).name });
    }
    function finish(s, why) {
      const g = s.tx;
      g.stage = 'end'; g.deadline = null; g.why = why || null; s.phase = 'over';
      // lowest score first; a tie goes to whoever kept more xu; still tied → the place is shared
      const ranked = s.players.slice().sort((a, b) => score(a) - score(b) || b.chips - a.chips);
      let place = 0, prev = null;
      ranked.forEach((p, i) => { const k = score(p) + ':' + p.chips; if (k !== prev) { place = i + 1; prev = k; } p.place = place; });
      g.winners = ranked.filter(p => p.place === 1).map(p => p.name);
      s.txLoser = ranked.length ? ranked[ranked.length - 1].name : null; // starts the next game in this room
      s.winner = g.winners[0] || null;
      log(s, '🏆 ' + g.winners.join(', ') + ' thắng');
      ev(s, { type: 'gameover', winners: g.winners.slice(), why: why || null });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.tx, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'Không có ván nào';
      if (!p) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') {
        if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được';
        finish(s, 'host'); return null;
      }
      if (msg.type !== 'pass' && msg.type !== 'take') return 'Not a move';
      if (g.stage !== 'turn') return 'Chờ lá tiếp theo';
      if (cur(s) !== p) return 'Chưa tới lượt bạn';
      if (msg.type === 'pass') { if (p.chips < 1) return 'Hết xu rồi, phải lấy'; pass(s, p, now); return null; }
      take(s, p, now); return null;
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const g = s.tx;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.stage === 'turn') { const p = cur(s); if (p.chips > 0) pass(s, p, now, true); else take(s, p, now, true); return true; }
      if (g.stage === 'took') { flip(s, now); return true; }
      if (g.stage === 'fin') { finish(s, 'deck'); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.tx && s.tx.deadline ? [s.tx.deadline] : []);
    const needed = s => (s.phase === 'play' && s.tx && s.tx.stage === 'turn' ? [cur(s).name] : []);
    // a sensible bot: what the card would really cost (runs!) against the pot, more willing as its purse empties;
    // it takes a card that sits next to its own run before a rival does, and milks one lap when nobody else wants it
    function botMove(s, name) {
      const g = s.tx, p = byName(s, name);
      if (!g || !p || s.phase !== 'play' || g.stage !== 'turn' || cur(s) !== p) return null;
      if (p.chips < 1) return { type: 'take' };
      const c = g.card, net = cost(p.cards, c) - g.pot;
      if (net <= 0) return { type: 'take' };
      const others = s.players.filter(q => q !== p);
      const near = q => q.cards.indexOf(c - 1) >= 0 || q.cards.indexOf(c + 1) >= 0;
      const rival = others.some(near), mine = near(p);
      if (mine) {
        if (!rival && p.chips >= 4 && g.pot < 4 && Math.random() < 0.7) return { type: 'pass' };
        return { type: 'take' };
      }
      const broke = others.some(q => q.chips === 0); // a broke player down the line will be forced to take it
      const T = (p.chips <= 1 ? 15 : p.chips <= 3 ? 10 : p.chips <= 6 ? 6 : 3) + (c <= 12 ? (13 - c) / 1.5 : 0) + (rival ? 4 : 0) - (broke ? 3 : 0) + (Math.random() * 4 - 2);
      return { type: net <= T ? 'take' : 'pass' };
    }
    function kick(s, name) {
      const g = s.tx, p = byName(s, name);
      if (s.phase !== 'play' || !g || !p) return 'Cannot remove';
      const i = s.players.indexOf(p), wasTurn = g.stage === 'turn' && i === g.turn;
      g.left.push({ name: p.name, chips: p.chips, cards: p.cards.slice() });
      s.players.splice(i, 1);
      log(s, '🚪 ' + name + ' rời ván');
      if (s.players.length < 2) { finish(s, 'empty'); return null; }
      if (i < g.turn) g.turn--;
      if (g.turn >= s.players.length) g.turn = 0;
      if (wasTurn) newClock(s, Date.now());
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.tx || { deck: [], out: [], takes: [], winners: [] };
      const me = name ? byName(s, name) : null, o = opts(s), over = s.phase === 'over';
      const total = g.stage === 'turn' ? o.turnSec * 1000 : g.stage === 'took' ? TAKE_MS : g.stage === 'fin' ? FIN_MS : 0;
      return {
        gameId: 'thoikhoi', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, chips: p.chips, cards: p.cards.slice(), runs: runs(p.cards), points: points(p.cards), score: score(p),
          place: p.place, alive: true, seat: i, passes: p.passes, turn: g.stage === 'turn' && i === g.turn })),
        stage: g.stage || null, card: g.card == null ? null : g.card, pot: g.pot || 0, turn: s.tx && s.players[g.turn] ? s.players[g.turn].name : null,
        deckLeft: (g.deck || []).length, start: g.start || 0, n: g.n || s.players.length,
        myTurn: !!(me && g.stage === 'turn' && s.players[g.turn] === me), myChips: me ? me.chips : 0,
        last: g.last ? Object.assign({}, g.last) : null, takes: (g.takes || []).map(t => Object.assign({}, t)),
        out: over ? (g.out || []).slice() : [], why: g.why || null, winners: (g.winners || []).slice(),
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, total, stageAgo: g.stageAt ? now - g.stageAt : 0,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, LOW, HIGH, OUT, CHIPS, TAKE_MS, FIN_MS, runs, points, cost,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.ThoiKhoi = make(root.Engine);
})(this);
