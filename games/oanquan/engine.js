/* Ô Ăn Quan — the Vietnamese folk stone-sowing game, for exactly two. Pure state machine on the room (s.oq).
   The ring of 12 pits, counter-clockwise as seat 0 sees it (seat 0 sits at the bottom):
     0..4   seat 0's five dân squares, left to right        5   the right quan half-moon
     6..10  seat 1's five dân squares (right to left for 0)  11  the left quan half-moon
   dir +1 = counter-clockwise = "right" for whoever sits at the bottom of their own phone (both seats see +1 as →).
   Rules as built (docs/OANQUAN.md has the why):
     - start: 5 dân in each square, one quan (worth 10) alone in each half-moon; no dân in the quan pits.
     - a turn: pick one of your non-empty squares and a direction; sow one stone per pit (quan pits included).
     - after the last stone, look at the next pit:
         a non-empty dân square → pick it all up and sow on;
         a non-empty quan pit → the turn ends (you can't pick up from a quan pit);
         an empty pit (dân or quan) then a pit with stones → capture that pit; then while the pattern repeats
         (empty, full) capture again (ăn chuỗi);
         two empty pits in a row → the turn ends.
     - quan non (lobby option, off by default): a quan pit still holding its quan with fewer than 5 dân can't be captured.
     - empty side: if your five squares are all empty when your turn starts, you put one dân from your captures in each;
       short of dân, you borrow the rest from your opponent's captures (paid back at the end).
     - the game ends when both quan pits are empty (hết quan, tàn dân): the dân left on each side go to its owner.
       A quan is worth 10, a dân 1. Most points wins.
   Every sow is applied at once and recorded as timed steps (pick / drop / cap / stop); the UI replays them during an
   engine beat, so a reload mid-animation picks up at the right stone.
   Browser: window.OAnQuan = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { quanNon: 0, turnSec: 30 };
    const OPTS_OK = { quanNon: [0, 1], turnSec: [0, 20, 30, 45] };
    const N = 12, QUAN = [5, 11], QV = 10, START_D = 5, NON = 5;
    // the timing of a sow (ms): one steady pace from the first stone to the last, however long the chain (Nam, 22 Dec 2026: never
    // rush it), with a clear pause when the hand picks up again, so every step can be followed by eye
    const PICK_MS = 600, REPICK_MS = 700, DROP_MS = 340, CAP_MS = 1100, QCAP_MS = 2000, STOP_MS = 700, END_MS = 700;
    const FILL_STEP = 260, FILL_LEAD = 500, SWEEP_STEP = 170, SWEEP_LEAD = 600, SWEEP_HOLD = 1400;
    const MAX_TURNS = 400, MAX_PICKS = 300;
    const rnd = n => Math.floor(Math.random() * n);
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.oqOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const isQ = i => i === 5 || i === 11;
    const owner = i => (i >= 0 && i < 5 ? 0 : i > 5 && i < 11 ? 1 : -1);
    const side = seat => (seat ? [6, 7, 8, 9, 10] : [0, 1, 2, 3, 4]);
    const wrap = i => ((i % N) + N) % N;
    const pts = c => c.d + QV * c.q;

    /* ---------- the rules: one sow, simulated on copies (used by the engine, the bots and the tests) ---------- */
    // b = { d: [12], q: [12] }; returns { d, q, steps, capD, capQ, caps, quans, why, dur }
    function sow(b, pit, dir, o) {
      const d = b.d.slice(), q = b.q.slice(), steps = [];
      let t = 0, capD = 0, capQ = 0, caps = 0, why = 'empty2', picks = 0;
      const quans = [];
      const empty = i => !d[i] && !q[i];
      let p = pit, hand = d[p]; d[p] = 0;
      steps.push({ k: 'pick', p, n: hand, t }); t += PICK_MS;
      for (;;) {
        while (hand > 0) { p = wrap(p + dir); d[p]++; hand--; steps.push({ k: 'drop', p, t: Math.round(t) }); t += DROP_MS; }
        const n = wrap(p + dir);
        if (isQ(n) && !empty(n)) { why = 'quan'; steps.push({ k: 'stop', p: n, why, t: Math.round(t) }); t += STOP_MS; break; }
        if (!isQ(n) && d[n] > 0) {
          if (++picks > MAX_PICKS) { why = 'cap'; steps.push({ k: 'stop', p: n, why, t: Math.round(t) }); t += STOP_MS; break; }
          p = n; hand = d[p]; d[p] = 0; steps.push({ k: 'pick', p, n: hand, t: Math.round(t) }); t += REPICK_MS; continue;
        }
        // n is empty: capture the pit after it while the pattern (empty, full) repeats
        let gap = n;
        for (;;) {
          const m = wrap(gap + dir);
          if (empty(m)) { why = caps ? 'done' : 'empty2'; steps.push({ k: 'stop', p: m, why, t: Math.round(t) }); t += STOP_MS; break; }
          if (o && o.quanNon && isQ(m) && q[m] && d[m] < NON) { why = 'non'; steps.push({ k: 'stop', p: m, why, t: Math.round(t) }); t += STOP_MS; break; }
          const cd = d[m], cq = q[m];
          d[m] = 0; q[m] = 0; capD += cd; capQ += cq; caps++;
          if (cq) quans.push(m);
          steps.push({ k: 'cap', p: m, d: cd, q: cq, gap, t: Math.round(t) }); t += cq ? QCAP_MS : CAP_MS;
          const nx = wrap(m + dir);
          if (!empty(nx)) { why = 'done'; break; }
          gap = nx;
        }
        break;
      }
      return { d, q, steps, capD, capQ, caps, quans, why, dur: Math.round(t + END_MS) };
    }
    const legal = (s, seat) => side(seat).filter(i => s.oq.d[i] > 0);
    const board = t => ({ d: t.d, q: t.q });
    const sideEmpty = (b, seat) => side(seat).every(i => !b.d[i]);
    const quansGone = b => QUAN.every(i => !b.d[i] && !b.q[i]);

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Ô Ăn Quan cần đúng 2 người';
      if (names.length > 2) return 'Ô Ăn Quan chỉ dành cho 2 người';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map((n, i) => ({ name: n, chips: 0, alive: true, place: null, hand: [], seat: i, gone: false }));
      const d = new Array(N).fill(START_D), q = new Array(N).fill(0);
      QUAN.forEach(i => { d[i] = 0; q[i] = 1; });
      const st = [0, 1].map(() => ({ best: 0, bestD: 0, bestQ: 0, chain: 0, caps: 0, turns: 0, fills: 0, borrowed: 0 }));
      s.oq = { d, q, cap: [{ d: 0, q: 0 }, { d: 0, q: 0 }], debt: [0, 0], turn: rnd(2), stage: 'move', deadline: null, hint: null, aim: null, beat: null,
        last: null, turnNo: 0, st, quans: [], hauls: [], win: null, winners: [], why: null, t0: Date.now(), t1: null, swept: null, final: null };
      log(s, '🪨 Ô Ăn Quan · ' + names.join(' – '));
      ev(s, { type: 'start' });
      startTurn(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.oq = null; return E.again(s); }

    const cur = s => s.players[s.oq.turn];
    const snap = t => ({ d: t.d.slice(), q: t.q.slice(), cap: t.cap.map(c => ({ d: c.d, q: c.q })) });
    function startTurn(s, now) {
      const t = s.oq, me = t.turn;
      t.aim = null; t.hint = null; t.turnNo++;
      if (sideEmpty(t, me)) {
        const opp = 1 - me, own = Math.min(5, t.cap[me].d), need = 5 - own;
        if (t.cap[opp].d < need) { sweep(s, now, 'nofill'); return; }
        const before = snap(t);
        t.cap[me].d -= own; t.cap[opp].d -= need; t.debt[me] += need;
        const steps = side(me).map((p, k) => ({ k: 'fill', p, from: k < own ? me : opp, t: FILL_LEAD + k * FILL_STEP }));
        side(me).forEach(p => { t.d[p] = 1; });
        t.st[me].fills++; t.st[me].borrowed += need;
        const dur = FILL_LEAD + 5 * FILL_STEP + 500;
        t.last = { kind: 'fill', seat: me, who: cur(s).name, before, steps, dur, at: now, borrowed: need, seq: s.seq + 1 };
        t.stage = 'beat'; t.deadline = null; t.beat = { k: 'fill', at: now + dur };
        log(s, '🫳 ' + cur(s).name + ' rải lại quân' + (need ? ' (vay ' + need + ')' : ''));
        ev(s, { type: 'fill', who: cur(s).name, seat: me, borrowed: need, own });
        return;
      }
      toMove(s, now);
    }
    function toMove(s, now) {
      const t = s.oq, o = opts(s);
      t.stage = 'move'; t.beat = null;
      t.hint = best(s, t.turn, 0);
      t.deadline = o.turnSec ? now + o.turnSec * 1000 : null;
      ev(s, { type: 'turn', who: cur(s).name, seat: t.turn });
    }

    function play(s, now, pit, dir) {
      const t = s.oq, me = t.turn, p = cur(s), before = snap(t);
      const r = sow(board(t), pit, dir, opts(s));
      t.d = r.d; t.q = r.q; t.cap[me].d += r.capD; t.cap[me].q += r.capQ;
      const haul = r.capD + QV * r.capQ, st = t.st[me];
      st.turns++; st.caps += r.caps; st.chain = Math.max(st.chain, r.caps);
      if (haul > st.best) { st.best = haul; st.bestD = r.capD; st.bestQ = r.capQ; }
      if (haul) { t.hauls.push({ seat: me, who: p.name, pts: haul, d: r.capD, q: r.capQ, caps: r.caps, turn: t.turnNo }); if (t.hauls.length > 80) t.hauls.shift(); }
      r.quans.forEach(qp => t.quans.push({ pit: qp, seat: me, who: p.name, turn: t.turnNo, with: (r.steps.find(x => x.k === 'cap' && x.p === qp) || {}).d || 0 }));
      t.last = { kind: 'sow', seat: me, who: p.name, pit, dir, n: before.d[pit], before, steps: r.steps, dur: r.dur, at: now, haul, capD: r.capD, capQ: r.capQ, caps: r.caps, quans: r.quans.slice(), why: r.why, seq: s.seq + 1 };
      t.stage = 'beat'; t.deadline = null; t.aim = null; t.hint = null;
      t.beat = { k: 'sow', at: now + r.dur };
      log(s, '🪨 ' + p.name + ' rải' + (dir > 0 ? ' →' : ' ←') + (haul ? ' · ăn ' + haul : '') + (r.quans.length ? ' · ĂN QUAN' : ''));
      ev(s, { type: 'sow', who: p.name, seat: me, pit, dir, haul, caps: r.caps, quans: r.quans.slice(), dur: r.dur });
    }
    // hết quan, tàn dân: the dân left on each side go to its owner, then the end
    function sweep(s, now, why) {
      const t = s.oq, before = snap(t), steps = [];
      let k = 0;
      [0, 1].forEach(seat => side(seat).forEach(p => { if (t.d[p]) { steps.push({ k: 'sweep', p, n: t.d[p], to: seat, t: SWEEP_LEAD + k++ * SWEEP_STEP }); t.cap[seat].d += t.d[p]; t.d[p] = 0; } }));
      // a quan pit that still holds stones when the game is cut short (nofill / long) stays on the board: nobody's
      const dur = SWEEP_LEAD + k * SWEEP_STEP + SWEEP_HOLD;
      t.swept = [0, 1].map(seat => steps.filter(x => x.to === seat).reduce((a, x) => a + x.n, 0));
      t.last = { kind: 'sweep', seat: t.turn, who: cur(s).name, before, steps, dur, at: now, why, seq: s.seq + 1 };
      t.stage = 'beat'; t.deadline = null; t.aim = null; t.hint = null; t.beat = { k: 'end', at: now + dur, why };
      log(s, why === 'nofill' ? '🏁 Hết dân để rải: thu quân' : why === 'long' ? '🏁 Ván quá dài: thu quân' : '🏁 Hết quan, tàn dân: thu quân');
      ev(s, { type: 'sweep', why, swept: t.swept.slice() });
    }
    const score = (t, seat) => pts(t.cap[seat]) - t.debt[seat] + t.debt[1 - seat];
    function finish(s, why) {
      const t = s.oq; t.stage = 'end'; t.deadline = null; t.beat = null; t.why = why; t.t1 = Date.now();
      s.phase = 'over';
      const sc = [score(t, 0), score(t, 1)];
      let win = null;
      if (why === 'empty') { const left = s.players.find(p => !p.gone); win = left ? left.seat : null; }
      else if (sc[0] !== sc[1]) win = sc[0] > sc[1] ? 0 : 1;
      t.win = win; t.final = sc;
      s.players.forEach(p => { p.place = win == null ? 1 : p.seat === win ? 1 : 2; p.chips = sc[p.seat]; });
      t.winners = win == null ? s.players.map(p => p.name) : [s.players[win].name];
      s.winner = win == null ? null : s.players[win].name;
      log(s, win == null ? '🤝 Hoà ' + sc[0] + ' – ' + sc[1] : '🏆 ' + s.winner + ' thắng ' + sc[win] + ' – ' + sc[1 - win]);
      ev(s, { type: 'gameover', winner: s.winner, winners: t.winners.slice(), why, score: sc });
    }
    function endBeat(s, now) {
      const t = s.oq, b = t.beat; t.beat = null;
      if (b.k === 'end') { finish(s, b.why === 'long' ? 'long' : b.why === 'nofill' ? 'nofill' : 'quan'); return; }
      if (b.k === 'fill') { toMove(s, now); return; }
      // after a sow: hết quan → sweep; else the other seat plays
      if (quansGone(t)) { sweep(s, now, 'quan'); return; }
      if (t.turnNo >= MAX_TURNS) { sweep(s, now, 'long'); return; }
      t.turn = 1 - t.turn;
      startTurn(s, now);
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const t = s.oq, p = byName(s, name);
      if (!t || s.phase !== 'play') return 'Không có ván nào';
      if (!p || p.gone) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') {
        if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được';
        finish(s, 'host'); return null;
      }
      if (msg.type !== 'sow' && msg.type !== 'aim') return 'Not a move';
      if (t.beat || t.stage !== 'move') return 'Chờ chút';
      if (cur(s).name !== name) return 'Chưa tới lượt bạn';
      const pit = +msg.pit;
      if (isNaN(pit) || owner(pit) !== p.seat) return 'Chọn một ô của bạn';
      if (!t.d[pit]) return 'Ô này trống';
      if (msg.type === 'aim') { // the square you are looking at: the clock will sow it (in the better direction unless you said)
        const dir = msg.dir === 1 || msg.dir === -1 ? msg.dir : bestDir(s, p.seat, pit);
        t.aim = { pit, dir }; return null;
      }
      if (msg.dir !== 1 && msg.dir !== -1) return 'Chọn chiều rải';
      play(s, now, pit, msg.dir); return null;
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const t = s.oq; if (s.phase !== 'play' || !t) return false;
      if (t.beat) { if (now < t.beat.at) return false; endBeat(s, now); return true; }
      if (t.stage === 'move' && t.deadline && now >= t.deadline) { const m = t.aim || t.hint || best(s, t.turn, 0); play(s, now, m.pit, m.dir); return true; }
      return false;
    }
    const due = s => { const t = s.oq; if (s.phase !== 'play' || !t) return []; return t.beat ? [t.beat.at] : t.deadline ? [t.deadline] : []; };
    function needed(s) { const t = s.oq; if (!t || s.phase !== 'play' || t.beat || t.stage !== 'move') return []; return [cur(s).name]; }

    // what a move is worth to `seat`: what it captures, minus the opponent's best reply (one ply); at the very end the
    // stones left on each side count for that side
    function replyMax(b, seat, o) {
      let bb = b;
      if (sideEmpty(b, seat)) { bb = { d: b.d.slice(), q: b.q.slice() }; side(seat).forEach(i => { bb.d[i] = 1; }); }
      let m = 0;
      for (const p of side(seat)) { if (!bb.d[p]) continue; for (const dir of [1, -1]) { const r = sow(bb, p, dir, o), g = r.capD + QV * r.capQ; if (g > m) m = g; } }
      return m;
    }
    function evalMove(s, seat, pit, dir) {
      const o = opts(s), r = sow(board(s.oq), pit, dir, o), after = { d: r.d, q: r.q };
      let v = r.capD + QV * r.capQ;
      if (quansGone(after)) v += side(seat).reduce((a, i) => a + after.d[i], 0) - side(1 - seat).reduce((a, i) => a + after.d[i], 0);
      else v -= 0.85 * replyMax(after, 1 - seat, o);
      if (sideEmpty(after, seat)) v -= 1.2; // an empty side costs captures (or a loan) next turn
      return v;
    }
    function bestDir(s, seat, pit) { return evalMove(s, seat, pit, 1) >= evalMove(s, seat, pit, -1) ? 1 : -1; }
    // noise: a bot sometimes misjudges (a beatable table companion); the clock's hint (noise 0) is the plain best move
    function best(s, seat, noise) {
      const list = [];
      for (const p of legal(s, seat)) for (const dir of [1, -1]) list.push({ pit: p, dir, v: evalMove(s, seat, p, dir) + (noise ? Math.random() * noise : 0) });
      list.sort((a, b) => b.v - a.v);
      if (noise && list.length > 1 && Math.random() < 0.12) return { pit: list[1].pit, dir: list[1].dir };
      return list.length ? { pit: list[0].pit, dir: list[0].dir } : null;
    }
    function botMove(s, name) {
      const t = s.oq, p = byName(s, name);
      if (!t || !p || s.phase !== 'play' || t.beat || t.stage !== 'move' || cur(s).name !== name) return null;
      const m = best(s, p.seat, 3); return m ? { type: 'sow', pit: m.pit, dir: m.dir } : null;
    }
    // a player who leaves: the other one wins (the board is two-handed)
    function kick(s, name) {
      const t = s.oq, p = byName(s, name);
      if (s.phase !== 'play' || !p || !t || p.gone) return 'Cannot remove';
      p.gone = true; log(s, '🚪 ' + name + ' rời ván');
      finish(s, 'empty'); return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const t = s.oq || { d: [], q: [], cap: [{ d: 0, q: 0 }, { d: 0, q: 0 }], debt: [0, 0], st: [{}, {}], quans: [], hauls: [], winners: [] };
      const me = name ? byName(s, name) : null, o = opts(s), over = s.phase === 'over';
      const c = s.oq && s.players.length ? cur(s) : null, mine = !!(me && c && c.name === me.name && !over);
      const hint = mine && t.stage === 'move' && !t.beat ? (t.aim || t.hint) : null;
      return {
        gameId: 'oanquan', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map(p => ({ name: p.name, alive: !p.gone, gone: !!p.gone, place: p.place, chips: p.chips, seat: p.seat,
          cap: Object.assign({}, t.cap[p.seat]), debt: t.debt[p.seat] || 0, score: s.oq ? score(t, p.seat) : 0, st: Object.assign({}, t.st[p.seat]) })),
        mySeat: me ? me.seat : null, cur: c ? c.name : null, curSeat: c ? c.seat : null, myTurn: mine, stage: t.stage || null,
        d: (t.d || []).slice(), q: (t.q || []).slice(),
        hint: hint ? { pit: hint.pit, dir: hint.dir } : null, aimed: !!(mine && t.aim),
        legal: mine && t.stage === 'move' && !t.beat ? legal(s, me.seat) : [],
        last: t.last ? Object.assign({}, t.last, { ago: now - t.last.at }) : null,
        beat: t.beat ? t.beat.k : null, beatMs: t.beat ? Math.max(0, t.beat.at - now) : null,
        ms: t.deadline ? Math.max(0, t.deadline - now) : null, msTotal: o.turnSec * 1000,
        turnNo: t.turnNo || 0, quans: (t.quans || []).map(x => Object.assign({}, x)), hauls: (t.hauls || []).slice(-40),
        swept: t.swept ? t.swept.slice() : null, final: t.final ? t.final.slice() : null,
        win: t.win == null ? null : t.win, why: t.why || null, winners: (t.winners || []).slice(),
        mins: t.t0 ? Math.max(1, Math.round(((t.t1 || now) - t.t0) / 60000)) : 0,
        inGame: !!(me && !me.gone), canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, N, QUAN, QV, NON, PICK_MS, DROP_MS, CAP_MS, QCAP_MS, FILL_STEP, FILL_LEAD, SWEEP_STEP, SWEEP_LEAD,
      owner, side, isQ, start, again, act, tick, due, needed, botMove, kick, view, _t: { sow, legal, best, evalMove, score, quansGone, sideEmpty } };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.OAnQuan = make(root.Engine);
})(this);
