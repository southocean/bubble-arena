/* Bầu Cua Tôm Cá — the Tết dice game. Pure state machine on the shared room object (state in s.bc).
   The game is the bank, so everyone plays. Six animals, three dice. A round: bets (everyone taps Xong, or the clock) →
   the bowl shakes → the bowl lifts → pay-out: for each animal you bet on, every die showing it pays your stake once and you
   keep the stake; no die = the stake goes to the bank. Broke at the start of a round → a lì xì of 20 xu from Ông Địa
   (a debt on the final board) so nobody sits out. Ends after the set rounds (or the host ends it); ranking by xu − lì xì.
   Browser: window.BauCua = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const SYMS = ['nai', 'bau', 'ga', 'ca', 'cua', 'tom'];
    const NAMES = { nai: 'Nai', bau: 'Bầu', ga: 'Gà', ca: 'Cá', cua: 'Cua', tom: 'Tôm' };
    const DEFAULTS = { rounds: 10, betSec: 20, start: 100 };
    const ROLL_MS = 2600;                  // the bowl shakes
    const SHOW_MS = 7000;
    const MIN_SHOW_MS = 3000;              // everyone tapped Ván sau: still let the coins land
    const showEnd = t => (t.cutAt ? Math.min(t.cutAt, t.showAt + SHOW_MS) : t.showAt + SHOW_MS);                  // the bowl is lifted: dice, pay-out, then the next round
    const LIXI = 20;                       // Ông Địa's red envelope for the broke
    const CHIPS = [1, 5, 10, 25];
    const rnd = n => Math.floor(Math.random() * n);
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.bcOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const stat = (s, n, k, v) => { const st = (s.stats = s.stats || {})[n] || (s.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const staked = (t, n) => SYMS.reduce((a, k) => a + ((t.bets[n] || {})[k] || 0), 0);
    const score = p => p.chips - (p.debt || 0);

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Cần ít nhất 2 người';
      if (names.length > 12) return 'Bầu Cua dành cho 2–12 người';
      const o = opts(s);
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: o.start, debt: 0, alive: true, place: null, hand: [], net: 0 }));
      s.bc = { round: 0, stage: 'bet', bets: {}, done: [], dice: null, deadline: null, rollAt: null, showAt: null, result: null, history: [], why: null, lixi: [] };
      log(s, '🎲 Bầu Cua · ' + names.length + ' người');
      newRound(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.bc = null; return E.again(s); }

    function newRound(s, now) {
      const t = s.bc;
      t.round++; t.stage = 'bet'; t.bets = {}; t.done = []; t.dice = null; t.result = null; t.rollAt = null; t.showAt = null; t.lixi = [];
      s.players.forEach(p => { if (p.chips < 1) { p.chips += LIXI; p.debt = (p.debt || 0) + LIXI; t.lixi.push(p.name); stat(s, p.name, 'lixi'); log(s, '🧧 ' + p.name + ' nhận lì xì ' + LIXI + ' xu'); } });
      t.deadline = now + opts(s).betSec * 1000;
      ev(s, { type: 'round', round: t.round, lixi: t.lixi.slice() });
    }
    const allDone = s => s.players.every(p => s.bc.done.indexOf(p.name) >= 0);

    function act(s, name, msg, now) {
      now = now || Date.now();
      const t = s.bc, p = byName(s, name);
      if (!t || s.phase !== 'play') return 'Không có ván nào';
      if (!p) return 'Bạn không ở trong ván';
      if (msg.type === 'endgame') {
        if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được';
        if (t.stage === 'roll') return 'Chờ mở bát đã';
        if (t.stage === 'bet') refundAll(s);
        t.why = 'host'; finish(s); return null;
      }
      if (msg.type === 'next') { // the result is up: Ván sau (everyone ready → the next round right away, once the pay-out has shown)
        if (t.stage !== 'show') return null;
        if (t.ready.indexOf(name) < 0) t.ready.push(name);
        if (s.players.every(q => t.ready.indexOf(q.name) >= 0)) t.cutAt = Math.max(now, t.showAt + MIN_SHOW_MS);
        return null;
      }
      if (t.stage !== 'bet') return 'Đã hết giờ đặt';
      if (msg.type === 'bet') {
        const k = msg.sym, a = Math.floor(+msg.amt || 0);
        if (SYMS.indexOf(k) < 0) return 'Chọn một con';
        if (a <= 0) return 'Chọn số xu';
        if (a > p.chips) return 'Không đủ xu';
        const b = t.bets[name] || (t.bets[name] = {});
        b[k] = (b[k] || 0) + a; p.chips -= a;
        t.done = t.done.filter(n => n !== name);
        ev(s, { type: 'bet', who: name, sym: k, amt: a });
        return null;
      }
      if (msg.type === 'unbet') { // take back from one animal (all of it unless amt), or everything (no sym)
        const b = t.bets[name] || {};
        const keys = msg.sym ? [msg.sym] : SYMS.slice();
        let back = 0;
        keys.forEach(k => { const have = b[k] || 0; if (!have) return; const a = msg.sym && msg.amt ? Math.min(have, Math.floor(+msg.amt)) : have; b[k] = have - a; if (!b[k]) delete b[k]; back += a; });
        if (!back) return 'Chưa đặt gì';
        p.chips += back; t.done = t.done.filter(n => n !== name);
        ev(s, { type: 'unbet', who: name, sym: msg.sym || null, amt: back });
        return null;
      }
      if (msg.type === 'done') {
        if (t.done.indexOf(name) >= 0) return null;
        t.done.push(name);
        if (allDone(s)) roll(s, now);
        return null;
      }
      if (msg.type === 'undone') { t.done = t.done.filter(n => n !== name); return null; }
      return 'Not a move';
    }
    function refundAll(s) { const t = s.bc; Object.keys(t.bets).forEach(n => { const p = byName(s, n); if (p) p.chips += staked(t, n); }); t.bets = {}; }

    function roll(s, now) {
      const t = s.bc;
      t.stage = 'roll'; t.deadline = null; t.rollAt = now;
      t.dice = [SYMS[rnd(6)], SYMS[rnd(6)], SYMS[rnd(6)]];
      ev(s, { type: 'roll' });
    }
    function show(s, now) {
      const t = s.bc, d = t.dice, res = {};
      s.players.forEach(p => {
        const b = t.bets[p.name] || {}, bet = staked(t, p.name);
        let back = 0;
        SYMS.forEach(k => { if (!b[k]) return; const hits = d.filter(x => x === k).length; if (hits) back += b[k] * (hits + 1); });
        p.chips += back; p.net = back - bet;
        res[p.name] = { bet, back, net: back - bet };
        if (bet) { stat(s, p.name, 'bets'); if (back > bet) stat(s, p.name, 'wins'); if (back - bet >= 30) stat(s, p.name, 'big'); }
      });
      const triple = d[0] === d[1] && d[1] === d[2];
      t.stage = 'show'; t.showAt = now; t.result = res; t.ready = []; t.cutAt = null;
      t.history.unshift(d.slice()); if (t.history.length > 12) t.history.pop();
      log(s, '🎲 ' + d.map(k => NAMES[k]).join(' · ') + (triple ? ' · ba con giống nhau!' : ''));
      ev(s, { type: 'show', dice: d.slice(), triple });
      if (opts(s).rounds && t.round >= opts(s).rounds) t.final = true;
    }
    function finish(s) {
      const ranked = s.players.slice().sort((a, b) => score(b) - score(a));
      let place = 0, last = null;
      ranked.forEach((p, i) => { const sc = score(p); if (sc !== last) { place = i + 1; last = sc; } p.place = place; });
      s.phase = 'over'; s.winner = ranked[0].name; s.bc.winners = ranked.filter(p => p.place === 1).map(p => p.name); s.bc.stage = 'end'; s.bc.deadline = null;
      log(s, '🏮 ' + s.winner + ' thắng lớn'); ev(s, { type: 'gameover', winner: s.winner, winners: s.bc.winners.slice() });
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      if (s.phase !== 'play' || !s.bc) return false;
      const t = s.bc;
      if (t.stage === 'bet' && t.deadline && now >= t.deadline) { roll(s, now); return true; }
      if (t.stage === 'roll' && now >= t.rollAt + ROLL_MS) { show(s, now); return true; }
      if (t.stage === 'show' && now >= showEnd(t)) { if (t.final) finish(s); else newRound(s, now); return true; }
      return false;
    }
    const due = s => {
      const t = s.bc; if (!t || s.phase !== 'play') return [];
      return [t.stage === 'bet' ? t.deadline : null, t.stage === 'roll' ? t.rollAt + ROLL_MS : null, t.stage === 'show' ? showEnd(t) : null].filter(Boolean);
    };
    const needed = s => (s.phase !== 'play' || !s.bc ? [] : s.bc.stage === 'bet' ? s.players.filter(p => s.bc.done.indexOf(p.name) < 0).map(p => p.name) : s.bc.stage === 'show' ? s.players.filter(p => s.bc.ready.indexOf(p.name) < 0).map(p => p.name) : []);
    function botMove(s, name) {
      const t = s.bc, p = byName(s, name);
      if (t && p && s.phase === 'play' && t.stage === 'show') return t.ready.indexOf(name) < 0 ? { type: 'next' } : null;
      if (!t || !p || s.phase !== 'play' || t.stage !== 'bet' || t.done.indexOf(name) >= 0) return null;
      const b = t.bets[name] || {}, n = Object.keys(b).length;
      if (n < 1 + (hashN(name + t.round) % 3) && p.chips > 0) {
        const want = SYMS.filter(k => !b[k]), k = want[rnd(want.length)];
        const a = Math.min(p.chips, [1, 5, 5, 10, 10, 25][rnd(6)]);
        return { type: 'bet', sym: k, amt: a };
      }
      return { type: 'done' };
    }
    const hashN = t => String(t).split('').reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);
    function kick(s, name) {
      const p = byName(s, name);
      if (s.phase !== 'play' || !p) return 'Cannot remove';
      const t = s.bc;
      if (t.stage === 'bet') { p.chips += staked(t, name); delete t.bets[name]; }
      t.done = t.done.filter(n => n !== name);
      s.players = s.players.filter(q => q !== p);
      log(s, '🚪 ' + name + ' rời ván');
      if (s.players.length < 1) { s.players.push(p); finish(s); return null; }
      if (t.stage === 'bet' && allDone(s)) roll(s, Date.now());
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const t = s.bc || {}, me = name ? byName(s, name) : null, o = opts(s), st = t.stage;
      const lifted = st === 'show' || st === 'end';
      const table = {}; SYMS.forEach(k => { table[k] = []; });
      Object.keys(t.bets || {}).forEach(n => SYMS.forEach(k => { const a = t.bets[n][k]; if (a) table[k].push({ name: n, amt: a }); }));
      return {
        gameId: 'baucua', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map(p => ({ name: p.name, chips: p.chips, debt: p.debt || 0, score: score(p), net: p.net, place: p.place, alive: true,
          done: (t.done || []).indexOf(p.name) >= 0, staked: t.bets ? staked(t, p.name) : 0 })),
        syms: SYMS, symNames: NAMES, chipSizes: CHIPS, lixiAmt: LIXI,
        round: t.round || 0, rounds: o.rounds, stage: st || null, final: !!t.final,
        table, myBets: me && t.bets ? Object.assign({}, t.bets[me.name] || {}) : {}, myChips: me ? me.chips : 0, myDone: !!(me && (t.done || []).indexOf(me.name) >= 0),
        dice: lifted ? (t.dice || []).slice() : null, result: lifted ? t.result : null, history: (t.history || []).slice(), lixi: (t.lixi || []).slice(),
        ms: st === 'bet' && t.deadline ? Math.max(0, t.deadline - now) : st === 'roll' ? Math.max(0, t.rollAt + ROLL_MS - now) : st === 'show' ? Math.max(0, t.showAt + SHOW_MS - now) : null, ready: (st === 'show' && t.ready) ? t.ready.slice() : [],
        total: st === 'bet' ? o.betSec * 1000 : st === 'roll' ? ROLL_MS : SHOW_MS, rollMs: ROLL_MS, showMs: SHOW_MS,
        rollEl: st === 'roll' ? now - t.rollAt : null, showEl: lifted && t.showAt ? now - t.showAt : null,
        inGame: !!me, canEnd: !!(me && st !== 'roll' && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        why: t.why || null, winners: t.winners || (s.winner ? [s.winner] : []),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, SYMS, NAMES, CHIPS, ROLL_MS, SHOW_MS, LIXI, start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.BauCua = make(root.Engine);
})(this);
