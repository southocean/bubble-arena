/* Cờ Cá Ngựa — the Vietnamese race-home dice game (Ludo family). Pure state machine on the room (s.cn).
   Board: the square cross, 52 track cells, four stables in the corners, a home column of 6 steps per colour.
   Rules as built (docs/CANGUA.md has the why):
     - two dice, each used on its own (two moves a turn, one horse or two). A die showing 6 (or 1: lobby option "Ra quân",
       default "1 hoặc 6") brings a horse out of the stable onto its start cell.
     - doubles give another roll (at most 3 rolls in one turn).
     - horses run counter-clockwise; no horse jumps over another (own or not): the cells on the way must be empty.
     - landing exactly on an opponent kicks it back to its stable (đá). Your own horse on the landing cell = no move.
     - a horse must stop exactly on its gate (cửa chuồng, the cell before its column; 50 steps from its start).
     - from the gate, roll n → step n of the column; in the column, roll n > your step → step n. The steps on the way must be free.
     - the first player with four horses on steps 3, 4, 5, 6 wins (lobby option Số ngựa: Tự động = 4 for two players, 3 (steps 4–6) for three or four; or 4 / 3 / 2 (steps 5–6)).
   Turn: roll → for each die: (no move: it is lost · one move: it plays itself · more: pick) → the horse runs (an engine beat).
   Browser: window.CaNgua = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { horses: 0, start: 16, turnSec: 20 };             // horses 0 = Tự động: 4 for two players, 3 for three or four
    const OPTS_OK = { horses: [0, 4, 3, 2], start: [16, 6], turnSec: [0, 10, 20, 30] };
    const COLORS = ['red', 'green', 'yellow', 'blue'];
    const CNAME = { red: 'Đỏ', green: 'Xanh lá', yellow: 'Vàng', blue: 'Xanh dương' };
    const TRACK = 52, GATE = 50, HOME = 56;          // rel 0..50 track (50 = gate), 51..56 = steps 1..6
    const STARTS = [0, 13, 26, 39];                   // each colour's start cell on the shared track
    const ROLL_MS = 950;                              // the cup shakes, the die tumbles and lands
    const AUTO_MS = 650;                              // a single legal move plays itself this long after the die lands
    const PASS_MS = 1300;                             // no move: the die stays on screen, "không đi được"
    const STEP_MS = 150, KICK_MS = 1100, LAND_MS = 380, WIN_MS = 2000;
    const MAX_ROLLS = 3, MAX_TURNS = 1600;
    const rnd = n => Math.floor(Math.random() * n);
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.cnOpts || {});
    const horsesFor = (s, n) => +opts(s).horses || (n <= 2 ? 4 : 3);
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const live = s => s.players.filter(p => !p.gone);
    const colorsFor = n => (n === 2 ? [0, 2] : n === 3 ? [0, 1, 2] : [0, 1, 2, 3]);
    const absOf = (ci, p) => (STARTS[ci] + p) % TRACK;          // a track position (0..50) as a shared cell
    const leaves = s => (opts(s).start === 6 ? [6] : [1, 6]);
    const moveMs = m => LAND_MS + Math.max(1, m.steps) * STEP_MS + (m.kick ? KICK_MS : 0);

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Cần ít nhất 2 người';
      if (names.length > 4) return 'Cờ Cá Ngựa dành cho 2–4 người';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      // three players leave one corner empty, and the player whose run ends past the empty start has it a little easier:
      // who sits there is drawn at random (the colours still follow the seats round the table)
      const cis = colorsFor(names.length), off = names.length === 3 ? rnd(3) : 0;
      s.players = names.map((n, i) => ({ name: n, chips: 0, alive: true, place: null, hand: [], ci: cis[(i + off) % names.length], horses: new Array(horsesFor(s, names.length)).fill(-1), gone: false }));
      const st = {}; names.forEach(n => { st[n] = { kicks: 0, kicked: 0, doubles: 0, rolls: 0, out: 0, passes: 0, best: 0 }; });
      s.cn = { turn: rnd(names.length), stage: 'roll', dice: null, used: [false, false], rollAt: null, rolls: 0, moves: [], auto: false, deadline: null, beat: null,
        last: null, turnNo: 0, st, moments: [], win: null, winners: [], why: null, t0: Date.now(), t1: null, prev: null, winDice: null };
      log(s, '🐴 Cờ Cá Ngựa · ' + names.length + ' người');
      ev(s, { type: 'start' });
      startTurn(s, Date.now(), false);
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.cn = null; return E.again(s); }

    const cur = s => s.players[s.cn.turn];
    function startTurn(s, now, more) {
      const t = s.cn, o = opts(s);
      t.prev = more && t.dice ? t.dice.slice() : null;   // after doubles the last pair stays on the table (dimmed) until the new roll
      t.stage = 'roll'; t.dice = null; t.used = [false, false]; t.moves = []; t.auto = false; t.beat = null; t.rollAt = null;
      if (!more) { t.rolls = 0; t.turnNo++; }
      t.deadline = o.turnSec ? now + o.turnSec * 1000 : null;
      ev(s, { type: 'turn', who: cur(s).name, more: !!more });
    }
    function nextPlayer(s, now) {
      const t = s.cn;
      for (let k = 0; k < s.players.length; k++) { t.turn = (t.turn + 1) % s.players.length; if (!s.players[t.turn].gone) break; }
      if (t.turnNo >= MAX_TURNS) { finish(s, null, 'long'); return; }
      startTurn(s, now, false);
    }

    /* ---------- the rules ---------- */
    // who stands on a shared track cell (finished or stabled horses never do)
    function at(s, cell) {
      for (const p of s.players) { if (p.gone) continue; for (let h = 0; h < p.horses.length; h++) { const x = p.horses[h]; if (x >= 0 && x <= GATE && absOf(p.ci, x) === cell) return { who: p.name, h }; } }
      return null;
    }
    // every legal move for `name` with die d: [{ h, from, to, steps, kick: {who, h, from} | null, leave, gate, home }]
    function legal(s, name, d) {
      const p = byName(s, name); if (!p || p.gone) return [];
      const out = [], mine = p.horses;
      const colFree = (a, b) => { for (let k = a; k <= b; k++) if (mine.indexOf(GATE + k) >= 0) return false; return true; }; // steps a..b empty
      let leftOne = false;
      for (let h = 0; h < mine.length; h++) {
        const x = mine[h];
        if (x === -1) {
          if (leftOne || leaves(s).indexOf(d) < 0) continue;            // the stabled horses are alike: offer one
          const o = at(s, absOf(p.ci, 0));
          if (o && o.who === name) continue;
          leftOne = true;
          out.push({ h, from: -1, to: 0, steps: 1, kick: o ? { who: o.who, h: o.h, from: byName(s, o.who).horses[o.h] } : null, leave: true });
        } else if (x < GATE) {
          const to = x + d; if (to > GATE) continue;                     // stop exactly on the gate
          let ok = true; for (let k = x + 1; k < to; k++) if (at(s, absOf(p.ci, k))) { ok = false; break; } // no jumping over anyone
          if (!ok) continue;
          const o = at(s, absOf(p.ci, to));
          if (o && o.who === name) continue;
          out.push({ h, from: x, to, steps: d, kick: o ? { who: o.who, h: o.h, from: byName(s, o.who).horses[o.h] } : null, gate: to === GATE });
        } else {
          const step = x - GATE;                                         // 0 at the gate, 1..6 in the column
          if (d <= step) continue;
          if (!colFree(step + 1, d)) continue;
          out.push({ h, from: x, to: GATE + d, steps: d - step, kick: null, home: true });
        }
      }
      return out;
    }
    // every move for the unused dice: [{ di, d, … }]; doubles offer each move once (on the first unused die)
    function options(s, name) {
      const t = s.cn, out = [], seen = {};
      t.dice.forEach((d, di) => { if (t.used[di]) return; if (seen[d]) return; seen[d] = 1; legal(s, name, d).forEach(m => out.push(Object.assign(m, { di, d }))); });
      return out;
    }
    const done = p => p.horses.every((_, i) => p.horses.indexOf(HOME - i) >= 0); // the top steps (3–6 with four horses) are full
    const homeN = p => p.horses.filter(x => x > GATE).length;
    const progress = p => p.horses.reduce((a, x) => a + (x < 0 ? 0 : x + 1), 0);

    function roll(s, now, forced) {
      const t = s.cn, p = cur(s), dice = [1 + rnd(6), 1 + rnd(6)];
      t.dice = dice; t.prev = null; t.used = [false, false]; t.rolls++; t.rollAt = now; t.forced = !!forced; t.moves = options(s, p.name);
      t.st[p.name].rolls++; if (dice[0] === dice[1]) t.st[p.name].doubles++;
      ev(s, { type: 'roll', who: p.name, dice: dice.slice(), n: t.moves.length, k: t.rolls });
      if (!t.moves.length) {
        t.st[p.name].passes++;
        t.stage = 'beat'; t.deadline = null; t.beat = { k: 'pass', at: now + ROLL_MS + PASS_MS };
        return;
      }
      toMove(s, now + ROLL_MS);
    }
    // a die is waiting: one move plays itself (or every move, after the clock rolled for you); several: the player picks
    function toMove(s, from) {
      const t = s.cn, o = opts(s);
      t.stage = 'move';
      t.hint = best(s, cur(s).name, t.moves);   // the clock's choice, shown as the preselected horse
      t.auto = t.forced || t.moves.length === 1;
      t.deadline = t.auto ? from + AUTO_MS : o.turnSec ? from + o.turnSec * 1000 : null;
    }
    function play(s, now, m) {
      const t = s.cn, p = cur(s);
      p.horses[m.h] = m.to;
      const k = m.kick;
      if (k) {
        const v = byName(s, k.who); v.horses[k.h] = -1;
        t.st[p.name].kicks++; t.st[k.who].kicked++; t.st[p.name].best = Math.max(t.st[p.name].best, k.from + 1);
        t.moments.push({ t: 'kick', who: p.name, vic: k.who, at: k.from, turn: t.turnNo }); if (t.moments.length > 40) t.moments.shift();
        log(s, '💥 ' + p.name + ' đá ngựa ' + k.who + ' về chuồng');
      }
      if (m.leave) t.st[p.name].out++;
      t.last = { who: p.name, ci: p.ci, h: m.h, from: m.from, to: m.to, steps: m.steps, kick: k ? { who: k.who, ci: byName(s, k.who).ci, h: k.h, from: k.from } : null, at: now, seq: s.seq + 1 };
      const won = done(p);
      t.used[m.di] = true;
      ev(s, { type: 'move', who: p.name, ci: p.ci, h: m.h, from: m.from, to: m.to, steps: m.steps, kick: t.last.kick, leave: !!m.leave, home: !!m.home, gate: !!m.gate, d: m.d, di: m.di, won });
      t.stage = 'beat'; t.deadline = null; t.moves = []; t.auto = false;
      t.beat = { k: won ? 'win' : 'move', at: now + moveMs(m) + (won ? WIN_MS : 0), who: p.name };
    }
    function endBeat(s, now) {
      const t = s.cn, b = t.beat; t.beat = null;
      if (b.k === 'win') { finish(s, b.who, 'home'); return; }
      if (b.k === 'move' && t.used.indexOf(false) >= 0) { t.moves = options(s, cur(s).name); if (t.moves.length) { toMove(s, now); return; } }
      if (t.dice && t.dice[0] === t.dice[1] && t.rolls < MAX_ROLLS && !cur(s).gone) { startTurn(s, now, true); return; }
      nextPlayer(s, now);
    }
    function finish(s, win, why) {
      const t = s.cn; t.stage = 'end'; t.deadline = null; t.beat = null; t.win = win; t.why = why; t.t1 = Date.now(); if (why === 'home' && t.dice) t.winDice = t.dice.slice();
      s.phase = 'over'; s.winner = win;
      const ranked = s.players.slice().sort((a, b) => (b.name === win) - (a.name === win) || (a.gone - b.gone) || homeN(b) - homeN(a) || progress(b) - progress(a));
      ranked.forEach((p, i) => { p.place = i + 1; });
      t.winners = win ? [win] : [];
      log(s, win ? '🏆 ' + win + ' về đích' : '🛑 Ván dừng');
      ev(s, { type: 'gameover', winner: win, winners: t.winners.slice(), why });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const t = s.cn, p = byName(s, name);
      if (!t || s.phase !== 'play') return 'Không có ván nào';
      if (!p || p.gone) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được'; finish(s, null, 'host'); return null; }
      if (t.beat) return 'Chờ chút';
      if (cur(s).name !== name) return 'Chưa tới lượt bạn';
      if (msg.type === 'roll') { if (t.stage !== 'roll') return 'Đã gieo rồi'; roll(s, now, false); return null; }
      if (msg.type === 'move') {
        if (t.stage !== 'move') return 'Gieo xúc xắc trước';
        // a move that would play itself may still be tapped (it just goes now)
        const m = t.moves.find(x => x.h === +msg.h && (msg.di == null || t.dice[+msg.di] === x.d && !t.used[+msg.di])) ;
        if (!m) return 'Con ngựa này không đi được';
        play(s, now, m); return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const t = s.cn; if (s.phase !== 'play' || !t) return false;
      if (t.beat) { if (now < t.beat.at) return false; endBeat(s, now); return true; }
      if (!t.deadline || now < t.deadline) return false;
      if (t.stage === 'roll') { roll(s, now, true); return true; }     // time's up: the die is rolled and the best horse runs
      if (t.stage === 'move') { play(s, now, t.moves.indexOf(t.hint) >= 0 ? t.hint : best(s, cur(s).name, t.moves)); return true; }
      return false;
    }
    const due = s => { const t = s.cn; if (s.phase !== 'play' || !t) return []; return t.beat ? [t.beat.at] : t.deadline ? [t.deadline] : []; };
    function needed(s) {
      const t = s.cn; if (!t || s.phase !== 'play' || t.beat) return [];
      if (t.stage === 'roll' || (t.stage === 'move' && !t.auto)) return [cur(s).name];
      return [];
    }
    // how many opponent horses could land on this cell next turn (within 1..6 behind it)
    function danger(s, name, cell) {
      let n = 0;
      for (const q of s.players) {
        if (q.gone || q.name === name) continue;
        for (const x of q.horses) {
          if (x < 0) { if (absOf(q.ci, 0) === cell) n += 0.35; continue; } // a horse leaving the stable lands on its start
          if (x >= GATE) continue;
          for (let d = 1; d <= 6 && x + d <= GATE; d++) if (absOf(q.ci, x + d) === cell) { n += 1; break; }
        }
      }
      return n;
    }
    function score(s, name, m) {
      const p = byName(s, name);
      let x = Math.random() * 4;
      if (m.kick) x += 120 + m.kick.from * 1.2;
      if (m.leave) x += 55;
      if (m.home) x += 60 + (m.to - GATE) * 4;
      if (m.gate) x += 70;
      if (!m.home) {
        const was = m.from >= 0 ? danger(s, name, absOf(p.ci, m.from)) : 0;
        const now = m.to < GATE ? danger(s, name, absOf(p.ci, m.to)) : 0;
        x += (was - now) * 30 * (0.4 + (m.from + 1) / 50);
        x += m.to * 0.5;
      }
      return x;
    }
    function best(s, name, moves) { return moves.map(m => [score(s, name, m), m]).sort((a, b) => b[0] - a[0])[0][1]; }
    function botMove(s, name) {
      const t = s.cn; if (!t || s.phase !== 'play' || t.beat || cur(s).name !== name) return null;
      if (t.stage === 'roll') return { type: 'roll' };
      if (t.stage === 'move' && !t.auto && t.moves.length) { const m = t.moves.indexOf(t.hint) >= 0 ? t.hint : best(s, name, t.moves); return { type: 'move', h: m.h, di: m.di }; }
      return null;
    }
    // a player who leaves: their horses leave the board; the turn moves on; one player left wins
    function kick(s, name) {
      const t = s.cn, p = byName(s, name);
      if (s.phase !== 'play' || !p || !t || p.gone) return 'Cannot remove';
      p.gone = true; p.horses = p.horses.map(() => -1); log(s, '🚪 ' + name + ' rời ván');
      const left = live(s);
      if (left.length < 2) { finish(s, left.length ? left[0].name : null, 'empty'); return null; }
      if (cur(s).name === name) { t.beat = null; nextPlayer(s, Date.now()); }
      else if (t.stage === 'move') { t.moves = options(s, cur(s).name); t.hint = t.moves.length ? best(s, cur(s).name, t.moves) : null; if (!t.moves.length) { t.stage = 'beat'; t.deadline = null; t.beat = { k: 'pass', at: Date.now() + PASS_MS }; } }
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const t = s.cn || { st: {}, moments: [], winners: [] }, me = name ? byName(s, name) : null, o = opts(s), over = s.phase === 'over';
      const c = s.cn && s.players.length ? cur(s) : null, mine = !!(me && c && c.name === me.name);
      return {
        gameId: 'cangua', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, alive: !p.gone, gone: !!p.gone, place: p.place, chips: 0, seat: i, ci: p.ci, color: COLORS[p.ci],
          horses: p.horses.slice(), home: homeN(p), progress: progress(p), st: Object.assign({}, t.st[p.name] || {}) })),
        cur: c ? c.name : null, myTurn: mine && !over, stage: t.stage || null, dice: t.dice ? t.dice.slice() : null, prev: t.prev ? t.prev.slice() : null, used: (t.used || [false, false]).slice(), rolls: t.rolls || 0, turnNo: t.turnNo || 0,
        rollAgo: t.rollAt ? now - t.rollAt : null, auto: !!t.auto,
        moves: mine && t.stage === 'move' ? t.moves.map(m => ({ h: m.h, di: m.di, d: m.d, from: m.from, to: m.to, kick: m.kick ? { who: m.kick.who, h: m.kick.h } : null, leave: !!m.leave, home: !!m.home, gate: !!m.gate })) : [],
        hint: mine && t.stage === 'move' && t.hint ? { h: t.hint.h, di: t.hint.di } : null,
        movable: c && t.stage === 'move' ? t.moves.map(m => m.h).filter((h, i, a) => a.indexOf(h) === i) : [],
        last: t.last ? Object.assign({}, t.last, { ago: now - t.last.at }) : null,
        beat: t.beat ? t.beat.k : null, beatMs: t.beat ? Math.max(0, t.beat.at - now) : null,
        ms: t.deadline ? Math.max(0, t.deadline - now) : null,
        msTotal: t.stage === 'move' && t.auto ? AUTO_MS : o.turnSec * 1000,
        leaves: leaves(s), moments: (t.moments || []).slice(-12),
        win: t.win || null, why: t.why || null, winDice: t.winDice || null, mins: t.t0 ? Math.max(1, Math.round(((t.t1 || now) - t.t0) / 60000)) : 0,
        horsesN: s.players.length ? s.players[0].horses.length : horsesFor(s, E.seatOrder(s).length), winners: (t.winners || []).slice(),
        inGame: !!(me && !me.gone), canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, COLORS, CNAME, TRACK, GATE, HOME, STARTS, ROLL_MS, AUTO_MS, PASS_MS, STEP_MS, KICK_MS, LAND_MS, WIN_MS, MAX_ROLLS,
      absOf, colorsFor, start, again, act, tick, due, needed, botMove, kick, view, _t: { legal, danger, best, done, progress } };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.CaNgua = make(root.Engine);
})(this);
