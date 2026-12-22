/* Cướp Quà: a real-life gift swap (white elephant / Yankee swap). Everyone brings one real present. Pure state machine on the room (s.gq).
     wrap   everyone writes one sneaky hint about the present they brought. Clock wrapSec: at zero the missing hints stay blank.
     turn   in a random order: open a wrapped box, or steal a present somebody already opened. Whoever is robbed goes next.
     show   a short beat: whose present was in the box, or who robbed whom.
   Ends when everyone holds one present. Three promises, checked before every single move (can()):
     1. everyone ends with exactly one present;  2. never your own;  3. no straight swap (A has B's while B has A's).
   A move is only allowed if the rest of the table can still be finished within those rules, so nobody gets stuck at the end.
   Browser: window.CuopQua = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';
  function make(E) {
    const DEFAULTS = { steals: 1, wrapSec: 90, turnSec: 45 };
    const OPTS_OK = { steals: [0, 1, 2], wrapSec: [60, 90, 180], turnSec: [30, 45, 60] };
    const OPEN_MS = 5200, STEAL_MS = 3800, GONE_MS = 1500, MIN = 3, MAX = 16, HINT = 40;
    const HINTS = ['Nhỏ mà có võ', 'Lắc thử là biết', 'Mẹ sẽ thích', 'Dùng được mỗi ngày', 'Ăn được nha', 'Hơi vô tri', 'Để trong bếp', 'Mềm mềm', 'Đắt hơn bạn nghĩ', 'Không ai cần, ai cũng muốn'];

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.gqOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));

    /* ---------- the three promises ---------- */
    // own[i] = who brought gift i, has[name] = the gift they hold. May `n` hold gift `i`, given what the others hold?
    const pairOk = (names, own, has, n, i) => {
      if (own[i] === n) return false;
      const h = has[own[i]]; return h == null || own[h] !== n;
    };
    // finishes the table: returns { name: gift } for everyone, or null when it can't be done
    function solve(names, own, has) {
      const out = Object.assign({}, has), taken = new Set(Object.values(out).filter(x => x != null));
      (function clean() { names.forEach(n => { if (out[n] == null) delete out[n]; }); })();
      function step() {
        let best = null;
        for (const n of names) {
          if (out[n] != null) continue;
          const c = own.map((_, i) => i).filter(i => !taken.has(i) && pairOk(names, own, out, n, i));
          if (!c.length) return false;
          if (!best || c.length < best.c.length) best = { n, c };
        }
        if (!best) return true;
        for (const i of shuffle(best.c)) {
          out[best.n] = i; taken.add(i);
          if (step()) return true;
          delete out[best.n]; taken.delete(i);
        }
        return false;
      }
      return step() ? out : null;
    }
    const table = s => ({ names: s.players.map(p => p.name), own: s.gq.gifts.map(g => g.by), has: Object.assign({}, s.gq.has) });
    // why the player on turn may not take gift i ('' = they may)
    function why(s, name, i) {
      const g = s.gq, x = g.gifts[i]; if (!x) return 'none';
      if (x.by === name) return 'own';
      const holder = x.holder;
      if (holder === name) return 'have';
      if (holder && x.stolen >= opts(s).steals) return 'locked';
      if (holder && g.robbed === i) return 'back';
      const t = table(s); if (holder) delete t.has[holder];
      if (!pairOk(t.names, t.own, t.has, name, i)) return 'swap';
      t.has[name] = i;
      return solve(t.names, t.own, t.has) ? '' : 'stuck';
    }
    const boxes = (s, name) => s.gq.gifts.map((_, i) => i).filter(i => !s.gq.gifts[i].holder && !why(s, name, i));
    const loot = (s, name) => s.gq.gifts.map((_, i) => i).filter(i => s.gq.gifts[i].holder && !why(s, name, i));

    /* ---------- the game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < MIN) return 'Cần ít nhất 3 người, mỗi người một món quà';
      if (names.length > MAX) return 'Tối đa 16 người';
      const now = Date.now();
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(nm => ({ name: nm, chips: 0, alive: true, place: null }));
      s.gq = { stage: 'wrap', hints: {}, gifts: [], has: {}, order: [], cur: null, robbed: null, last: null, stageAt: now, deadline: now + opts(s).wrapSec * 1000, why: null };
      log(s, '🎁 ' + names.length + ' món quà');
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.gq = null; return E.again(s); }

    function deal(s, now) {
      const g = s.gq;
      g.gifts = shuffle(s.players.map(p => ({ by: p.name, hint: g.hints[p.name] || '', holder: null, stolen: 0 })));
      g.has = {}; g.order = shuffle(s.players.map(p => p.name));
      ev(s, { type: 'deal' });
      turn(s, g.order[0], now, null);
    }
    function turn(s, name, now, robbed) {
      const g = s.gq;
      g.stage = 'turn'; g.cur = name; g.robbed = robbed; g.stageAt = now; g.last = null;
      g.deadline = now + (byName(s, name).gone ? GONE_MS : opts(s).turnSec * 1000);
      ev(s, { type: 'turn', who: name });
    }
    function take(s, name, i, now) {
      const g = s.gq, x = g.gifts[i], from = x.holder;
      if (from) { delete g.has[from]; x.stolen++; log(s, '🦝 ' + name + ' cướp quà của ' + from); }
      else log(s, '🎁 ' + name + ' mở hộp ' + (i + 1) + ': quà của ' + x.by);
      x.holder = name; g.has[name] = i;
      g.last = { kind: from ? 'steal' : 'open', who: name, i, from: from || null, by: x.by };
      g.stage = 'show'; g.stageAt = now; g.deadline = now + (from ? STEAL_MS : OPEN_MS);
      ev(s, Object.assign({ type: g.last.kind }, g.last, { kind: undefined }));
    }
    function afterShow(s, now) {
      const g = s.gq, l = g.last;
      if (l && l.from) return turn(s, l.from, now, l.i);
      const nx = g.order.find(n => g.has[n] == null);
      if (nx) turn(s, nx, now, null); else finish(s, null);
    }
    function finish(s, reason) {
      const g = s.gq;
      if (!g.gifts.length) g.gifts = shuffle(s.players.map(p => ({ by: p.name, hint: g.hints[p.name] || '', holder: null, stolen: 0 })));
      const t = table(s), all = s.players.length >= MIN ? solve(t.names, t.own, t.has) : null; // stopped early: the rest is dealt out by the same rules
      if (all) { g.has = all; Object.keys(all).forEach(n => { g.gifts[all[n]].holder = n; }); }
      g.stage = 'end'; g.deadline = null; g.why = reason; g.stageAt = Date.now(); g.cur = null;
      s.phase = 'over'; s.winner = null;
      ev(s, { type: 'gameover', why: reason });
    }
    const wrapped = s => s.players.every(p => p.gone || s.gq.hints[p.name] != null);

    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.gq, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'Chưa có ván nào';
      if (!p || p.gone) return 'Bạn không ở trong ván này';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng mới kết thúc được'; finish(s, 'host'); return null; }
      if (msg.type === 'hint') {
        if (g.stage !== 'wrap') return 'Hết giờ gói quà rồi';
        g.hints[name] = String(msg.text || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, HINT);
        ev(s, { type: 'wrapped', who: name });
        if (wrapped(s)) deal(s, now);
        return null;
      }
      if (msg.type === 'take') {
        if (g.stage !== 'turn') return 'Đợi chút';
        if (g.cur !== name) return 'Chưa tới lượt bạn';
        const i = Number(msg.i); if (!Number.isInteger(i) || i < 0 || i >= g.gifts.length) return 'Chọn một món';
        if (why(s, name, i)) return 'Bạn không lấy món này được';
        take(s, name, i, now); return null;
      }
      return 'Unknown move';
    }
    function tick(s, now) {
      now = now || Date.now();
      const g = s.gq; if (!g || s.phase !== 'play' || !g.deadline || now < g.deadline) return false;
      if (g.stage === 'wrap') { deal(s, now); return true; }
      if (g.stage === 'turn') { const b = boxes(s, g.cur); take(s, g.cur, b[rnd(b.length)], now); return true; } // a wrapped box always fits: the table can be finished
      if (g.stage === 'show') { afterShow(s, now); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.gq && s.gq.deadline ? [s.gq.deadline] : []);
    function needed(s) {
      const g = s.gq; if (!g || s.phase !== 'play') return [];
      if (g.stage === 'wrap') return s.players.filter(p => !p.gone && g.hints[p.name] == null).map(p => p.name);
      return g.stage === 'turn' && !byName(s, g.cur).gone ? [g.cur] : [];
    }
    function botMove(s, name) {
      const g = s.gq; if (needed(s).indexOf(name) < 0) return null;
      if (g.stage === 'wrap') return { type: 'hint', text: /^bot/.test(String((s.claims || {})[name] || '')) ? HINTS[rnd(HINTS.length)] : '' }; // someone away leaves theirs blank
      const l = loot(s, name), b = boxes(s, name);
      return { type: 'take', i: l.length && Math.random() < 0.35 ? l[rnd(l.length)] : b[rnd(b.length)] };
    }
    // leaves while wrapping: the present never joins. Later: the present is on the table, so they stay in and boxes open by themselves
    function kick(s, name) {
      const g = s.gq, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      const now = Date.now();
      log(s, '🚪 ' + name + ' đã rời bàn');
      if (g.stage === 'wrap') {
        s.players = s.players.filter(q => q !== p); delete g.hints[name];
        if (s.players.length < MIN) finish(s, 'empty'); else if (wrapped(s)) deal(s, now);
        return null;
      }
      p.gone = true; p.alive = false;
      if (s.players.every(q => q.gone)) { finish(s, 'empty'); return null; }
      if (g.stage === 'turn' && g.cur === name) g.deadline = now + GONE_MS;
      return null;
    }

    function view(s, name, now) {
      now = now || Date.now();
      const g = s.gq || { hints: {}, gifts: [], has: {}, order: [] }, o = opts(s), me = name ? byName(s, name) : null, over = s.phase === 'over';
      const mine = !!me && g.stage === 'turn' && g.cur === me.name;
      return {
        gameId: 'cuopqua', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, chips: 0, gone: !!p.gone, alive: !p.gone, place: null, seat: i, ready: g.hints[p.name] != null, gift: g.has[p.name] == null ? null : g.has[p.name] })),
        stage: g.stage || null, turn: (g.stage === 'turn' && g.cur) || null, robbed: g.robbed == null ? null : g.robbed, last: g.last ? Object.assign({}, g.last) : null, order: g.order.slice(),
        gifts: g.gifts.map((x, i) => ({ i, hint: x.hint, holder: x.holder, by: x.holder ? x.by : null, own: !!me && x.by === me.name,
          locked: !!x.holder && x.stolen >= o.steals, no: mine ? why(s, me.name, i) : null })),
        myHint: me && g.hints[me.name] != null ? g.hints[me.name] : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: { wrap: o.wrapSec * 1000, turn: o.turnSec * 1000, show: OPEN_MS }[g.stage] || 0,
        stageAgo: g.stageAt ? now - g.stageAt : 0, why: g.why || null, inGame: !!me,
        canEnd: !!(me && !over && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: null, awards: null, notices: []
      };
    }
    return { DEFAULTS, OPTS_OK, HINTS, HINT, MIN, MAX, solve, why, boxes, loot, start, again, act, tick, due, needed, botMove, kick, view };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.CuopQua = make(root.Engine);
})(this);
