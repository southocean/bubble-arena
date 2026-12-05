/* Đua Trâu — five lacquered buffaloes race round a village paddy track, carrying whoever climbs on their back; the table
   bets on them. Our own game in the stacking-race betting family. Pure state machine on the room (s.dl).
   Rules as built (docs/DUATRAU.md has the why):
     - 16 spaces. The racers (red, blue, green, yellow, purple) start on spaces 1–3, stacked in the order their setup die
       came out. A leg: every colour's die leaves the tower once, in random order, and moves its buffalo 1–3 spaces,
       carrying everything on its back. A buffalo that lands where others stand goes on top.
     - On your turn you do ONE thing:
         roll   take a die from the tower and roll it (+1 xu at once);
         bet    take the top leg ticket of a colour (5, 3, 2, 2);
         tile   lay your ao sen (+1) or vũng bùn (−1) on an empty space (not space 1, not on or next to another
                player's tile; laying it again moves it). A stack that ends its move there pays you 1 xu, then hops one on
                (+1, on top) or one back (−1, under whoever stands there);
         final  lay one of your five colour cards face down on Về nhất or Về bét (each colour once per game).
     - The last die out scores the leg: a ticket on the leader pays its value, on second pays 1, anything else costs 1.
       Tickets and tiles come back; the tower fills; the next leg starts with the next seat.
     - The race ends the moment a buffalo crosses the finish (passes space 16): the leg is scored, then the final cards,
       in the order they were laid: right ones pay 8, 5, 3, 2, 1, 1…, wrong ones cost 1. Most xu wins (ties share).
     - Coins never go below 0 (a loss you cannot pay is forgiven).
     - Option Trâu điên (off by default): a black and a white buffalo run BACKWARDS from the far end, carrying racers with
       them. A grey die joins the tower (it says which crazy and how far); the leg ends when 5 of the 6 dice are out.
       A crazy that carries racers moves before one that does not; one sitting right on the other moves first.
   Turn clock (Mỗi lượt): at zero the die is rolled for you.
   Browser: window.DuaTrau = make(window.Engine). Node: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { turnSec: 30, crazy: 0 };
    const OPTS_OK = { turnSec: [0, 20, 30, 45], crazy: [0, 1] };
    const COLORS = ['red', 'blue', 'green', 'yellow', 'purple'];
    const CRAZY = ['black', 'white'];
    const CNAME = { red: 'Đỏ', blue: 'Lam', green: 'Lục', yellow: 'Vàng', purple: 'Tím', black: 'Mun', white: 'Bạch' };
    const TILES = [5, 3, 2, 2];
    const FINAL = [8, 5, 3, 2, 1];
    const SPACES = 16, TOP = 22, START = 3, MAX_TURNS = 500, LEG_DICE = 5;
    const ROLL_MS = 1250, STEP_MS = 320, LAND_MS = 500, TILE_MS = 750; // the die rattles out, the stack hops, lands
    const LEG_LEAD = 1400, LEG_STEP = 700, LEG_HOLD = 2300;             // the leg board: podium, then each player's tickets
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.dlOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const live = s => s.players.filter(p => !p.gone);
    const isRacer = c => COLORS.indexOf(c) >= 0;
    const rollMs = e => ROLL_MS + e.path.length * STEP_MS + LAND_MS + (e.tile ? TILE_MS : 0);
    const legMs = L => LEG_LEAD + L.lines.length * LEG_STEP + LEG_HOLD;

    /* ---------- the track ---------- */
    const emptyTrack = () => Array.from({ length: TOP }, () => []);
    function find(track, c) { for (let sp = 0; sp < TOP; sp++) { const i = track[sp].indexOf(c); if (i >= 0) return { sp, i }; } return null; }
    // racers in race order: the furthest space first, the top of a stack ahead of what it stands on
    function order(track) { const out = []; for (let sp = TOP - 1; sp >= 0; sp--) for (let i = track[sp].length - 1; i >= 0; i--) if (isRacer(track[sp][i])) out.push(track[sp][i]); return out; }
    // does crazy c carry a racer (anywhere above it)?
    const carries = (track, c) => { const f = find(track, c); return !!f && track[f.sp].slice(f.i + 1).some(isRacer); };
    // the grey die names a crazy; the one that must move follows the table rules
    function crazyMover(track, named) {
      const b = find(track, 'black'), w = find(track, 'white');
      const bc = carries(track, 'black'), wc = carries(track, 'white');
      if (bc !== wc) return bc ? 'black' : 'white';
      if (b && w && b.sp === w.sp && Math.abs(b.i - w.i) === 1) return b.i > w.i ? 'black' : 'white';
      return named;
    }
    // move c by v: returns what happened (the hop path, the tile, where it ends, under or on top)
    function moveOn(track, spect, c, v) {
      const dir = isRacer(c) ? 1 : -1, f = find(track, c), unit = track[f.sp].splice(f.i);
      const path = [];
      let at = f.sp;
      for (let k = 0; k < v; k++) { const nx = at + dir; if (nx < 1) break; at = nx; path.push(at); }
      let to = at, under = false, tile = null;
      const t = at >= 1 && at <= SPACES ? spect[at] : null;
      if (t && path.length) {
        tile = { sp: at, who: t.who, side: t.side };
        const nx = Math.min(TOP - 1, Math.max(1, at + dir * t.side));
        if (nx !== at) { to = nx; under = t.side < 0; }
      }
      const below = track[to].length;
      if (under) track[to].unshift(...unit); else track[to].push(...unit);
      return { c, v, dir, from: f.sp, path, tile, to, under, unit: unit.slice(), below };
    }

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Cần ít nhất 2 người';
      if (names.length > 8) return 'Đua Trâu dành cho 2–8 người';
      const o = opts(s);
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(nm => ({ name: nm, chips: START, alive: true, place: null, hand: [], gone: false }));
      const track = emptyTrack(), setup = [];
      shuffle(COLORS.slice()).forEach(c => { const v = 1 + rnd(3); track[v].push(c); setup.push({ c, v, sp: v }); });
      if (+o.crazy) shuffle(CRAZY.slice()).forEach(c => { const v = 1 + rnd(3); track[SPACES + 1 - v].push(c); setup.push({ c, v, sp: SPACES + 1 - v }); });
      const coins = {}, st = {}; names.forEach(n => { coins[n] = START; st[n] = { rolls: 0, bets: 0, tiles: 0, finals: 0, tileXu: 0, legXu: 0 }; });
      s.dl = { stage: 'turn', crazy: !!+o.crazy, turn: rnd(names.length), leg: 1, turnNo: 0, track, setup,
        tower: COLORS.concat(+o.crazy ? ['grey'] : []), out: [], tiles: freshTiles(), tickets: {}, spect: {},
        piles: { win: [], lose: [] }, coins, st, ledger: 0, legs: [], startRank: order(track), best: null,
        last: null, beat: null, deadline: null, legNow: null, win: null, winners: [], why: null, reveal: null, before: null, rank: null, t0: Date.now(), t1: null };
      names.forEach(n => { s.dl.tickets[n] = []; });
      log(s, '🐃 Đua Trâu · ' + names.length + ' người' + (+o.crazy ? ' · trâu điên' : ''));
      ev(s, { type: 'start', setup: setup.slice() });
      startTurn(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.dl = null; return E.again(s); }
    const freshTiles = () => { const t = {}; COLORS.forEach(c => { t[c] = TILES.slice(); }); return t; };

    const cur = s => s.players[s.dl.turn];
    function startTurn(s, now) {
      const g = s.dl, o = opts(s);
      g.stage = 'turn'; g.beat = null; g.turnNo++;
      g.deadline = +o.turnSec ? now + o.turnSec * 1000 : null;
      ev(s, { type: 'turn', who: cur(s).name, leg: g.leg });
    }
    function nextTurn(s, now) {
      const g = s.dl;
      for (let k = 0; k < s.players.length; k++) { g.turn = (g.turn + 1) % s.players.length; if (!s.players[g.turn].gone) break; }
      if (g.turnNo >= MAX_TURNS) { finish(s, 'long'); return; }
      startTurn(s, now);
    }
    // coins move through here only, so the ledger always explains the purses (and a loss stops at 0)
    function pay(s, name, d) {
      const g = s.dl, have = g.coins[name] || 0, real = d < 0 ? -Math.min(have, -d) : d;
      g.coins[name] = have + real; g.ledger += real;
      const p = byName(s, name); if (p) p.chips = g.coins[name];
      return real;
    }
    function noteBest(g, b) { if (b.d > 0 && (!g.best || b.d > g.best.d)) g.best = b; }

    /* ---------- moves ---------- */
    // spaces where `name` may lay a tile: 2–16, nobody standing there, no other player's tile on it or next to it
    function tileSpots(s, name) {
      const g = s.dl, out = [];
      for (let sp = 2; sp <= SPACES; sp++) {
        if (g.track[sp].length) continue;
        const near = [sp - 1, sp, sp + 1].some(x => g.spect[x] && g.spect[x].who !== name);
        if (!near) out.push(sp);
      }
      return out;
    }
    const mySpot = (g, name) => { for (const k in g.spect) if (g.spect[k].who === name) return +k; return null; };
    const usedCards = (g, name) => g.piles.win.concat(g.piles.lose).filter(x => x.who === name).map(x => x.c);

    function roll(s, now, forced) {
      const g = s.dl, p = cur(s);
      const die = g.tower.splice(rnd(g.tower.length), 1)[0], v = 1 + rnd(3);
      let named = die, mover = die;
      if (die === 'grey') { named = CRAZY[rnd(2)]; mover = crazyMover(g.track, named); }
      const m = moveOn(g.track, g.spect, mover, v);
      g.out.push({ c: die, v, by: p.name, named, mover });
      pay(s, p.name, 1); g.st[p.name].rolls++;
      if (m.tile) { pay(s, m.tile.who, 1); g.st[m.tile.who].tileXu++; }
      const fin = m.to > SPACES && isRacer(mover);
      const e = Object.assign({ type: 'roll', who: p.name, die, named, forced: !!forced, k: g.out.length, finished: fin }, m);
      log(s, '🎲 ' + p.name + ' gieo: ' + CNAME[mover] + ' ' + (m.dir > 0 ? '+' : '−') + v + (m.tile ? (m.tile.side > 0 ? ' · ao sen' : ' · vũng bùn') : ''));
      ev(s, e);
      g.last = Object.assign({ at: now }, e);
      g.stage = 'beat'; g.deadline = null;
      g.beat = { k: fin ? 'fin' : g.out.length >= LEG_DICE ? 'legend' : 'roll', at: now + rollMs(e) };
    }
    function scoreLeg(s, now) {
      const g = s.dl, rank = order(g.track), lines = [];
      s.players.forEach(p => {
        const t = g.tickets[p.name] || []; if (!t.length) return;
        const items = t.map(x => ({ c: x.c, v: x.v, d: x.c === rank[0] ? x.v : x.c === rank[1] ? 1 : -1 }));
        let sum = 0; items.forEach(it => { it.real = pay(s, p.name, it.d); sum += it.real; if (it.d > 0) noteBest(g, { who: p.name, d: it.d, kind: 'leg', c: it.c, v: it.v, leg: g.leg }); });
        g.st[p.name].legXu += sum;
        lines.push({ who: p.name, items, sum });
      });
      lines.sort((a, b) => a.sum - b.sum); // the losses first, the biggest win last (NAM-NGU §5c)
      const L = { n: g.leg, rank, lines, out: g.out.slice(), at: now };
      g.legs.push(L); g.legNow = L;
      log(s, '🏁 Hết chặng ' + g.leg + ': ' + CNAME[rank[0]] + ' dẫn đầu');
      ev(s, { type: 'leg', n: g.leg, rank: rank.slice(), lines: JSON.parse(JSON.stringify(lines)) });
      return L;
    }
    function newLeg(s) {
      const g = s.dl;
      g.leg++; g.tower = COLORS.concat(g.crazy ? ['grey'] : []); g.out = []; g.tiles = freshTiles(); g.spect = {}; g.legNow = null;
      s.players.forEach(p => { g.tickets[p.name] = []; });
    }
    function endBeat(s, now) {
      const g = s.dl, b = g.beat; g.beat = null;
      if (b.k === 'roll') { nextTurn(s, now); return; }
      if (b.k === 'legend' || b.k === 'fin') {
        const L = scoreLeg(s, now);
        g.stage = 'beat'; g.beat = { k: b.k === 'fin' ? 'lastleg' : 'leg', at: now + legMs(L) };
        return;
      }
      if (b.k === 'leg') { newLeg(s); nextTurn(s, now); return; }
      if (b.k === 'lastleg') { finish(s, 'line'); return; }
    }
    function finish(s, why) {
      const g = s.dl; g.stage = 'end'; g.deadline = null; g.beat = null; g.why = why; g.t1 = Date.now();
      g.before = Object.assign({}, g.coins);
      const rank = order(g.track);
      g.rank = rank;
      const reveal = { win: [], lose: [] };
      if (why === 'line') {
        // the final cards, paid in the order they were laid; the show reveals the wrong ones first, the biggest win last
        ['win', 'lose'].forEach(k => {
          const target = k === 'win' ? rank[0] : rank[rank.length - 1];
          let right = 0;
          const list = g.piles[k].map((x, i) => {
            const ok = x.c === target, d = ok ? (FINAL[right++] || 1) : -1;
            const real = pay(s, x.who, d);
            if (ok) noteBest(g, { who: x.who, d, kind: k, c: x.c, leg: g.leg });
            return { who: x.who, c: x.c, ok, d, real, i };
          });
          reveal[k] = list.filter(x => !x.ok).concat(list.filter(x => x.ok).reverse());
        });
      }
      g.reveal = reveal;
      s.phase = 'over';
      const ranked = s.players.slice().sort((a, b) => (a.gone - b.gone) || g.coins[b.name] - g.coins[a.name]);
      ranked.forEach((p, i) => { const prev = ranked[i - 1]; p.place = prev && g.coins[prev.name] === g.coins[p.name] && !!prev.gone === !!p.gone ? prev.place : i + 1; });
      g.winners = why === 'host' ? [] : s.players.filter(p => p.place === 1).map(p => p.name);
      s.winner = g.winners[0] || null; g.win = s.winner;
      log(s, s.winner ? '🏆 ' + g.winners.join(', ') + ' giàu nhất' : '🛑 Ván dừng');
      ev(s, { type: 'gameover', winners: g.winners.slice(), why, rank: rank.slice() });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.dl, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'Không có ván nào';
      if (!p || p.gone) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được'; finish(s, 'host'); return null; }
      if (g.beat) return 'Chờ chút';
      if (cur(s).name !== name) return 'Chưa tới lượt bạn';
      if (msg.type === 'roll') { roll(s, now, false); return null; }
      if (msg.type === 'bet') {
        const c = msg.c; if (!isRacer(c)) return 'Không có trâu này';
        if (!g.tiles[c].length) return 'Hết vé ' + CNAME[c];
        const v = g.tiles[c].shift(); g.tickets[name].push({ c, v }); g.st[name].bets++;
        log(s, '🎟 ' + name + ' cược chặng ' + CNAME[c] + ' ' + v);
        ev(s, { type: 'bet', who: name, c, v, left: g.tiles[c].length });
        nextTurn(s, now); return null;
      }
      if (msg.type === 'tile') {
        const sp = +msg.sp, side = +msg.side > 0 ? 1 : -1, was = mySpot(g, name);
        if (was === sp && g.spect[sp].side === side) return 'Ô này đã có thẻ của bạn';
        if (was !== sp && tileSpots(s, name).indexOf(sp) < 0) return 'Không đặt được ở ô này';
        if (was != null) delete g.spect[was];
        g.spect[sp] = { who: name, side }; g.st[name].tiles++;
        log(s, (side > 0 ? '🪷 ' : '🟤 ') + name + (side > 0 ? ' đặt ao sen ô ' : ' đặt vũng bùn ô ') + sp);
        ev(s, { type: 'tile', who: name, sp, side, from: was });
        nextTurn(s, now); return null;
      }
      if (msg.type === 'final') {
        const c = msg.c, k = msg.pile === 'lose' ? 'lose' : 'win';
        if (!isRacer(c)) return 'Không có trâu này';
        if (usedCards(g, name).indexOf(c) >= 0) return 'Bạn đã dùng thẻ ' + CNAME[c];
        g.piles[k].push({ who: name, c }); g.st[name].finals++;
        log(s, '🏁 ' + name + ' cược cuối (' + (k === 'win' ? 'về nhất' : 'về bét') + ')');
        ev(s, { type: 'final', who: name, pile: k, n: g.piles[k].length });
        nextTurn(s, now); return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.dl; if (s.phase !== 'play' || !g) return false;
      if (g.beat) { if (now < g.beat.at) return false; endBeat(s, now); return true; }
      if (!g.deadline || now < g.deadline) return false;
      if (g.stage === 'turn') { roll(s, now, true); return true; }
      return false;
    }
    const due = s => { const g = s.dl; if (s.phase !== 'play' || !g) return []; return g.beat ? [g.beat.at] : g.deadline ? [g.deadline] : []; };
    function needed(s) { const g = s.dl; if (!g || s.phase !== 'play' || g.beat) return []; return g.stage === 'turn' ? [cur(s).name] : []; }

    /* ---------- bots: rough odds from quick simulations ---------- */
    function simLeg(track, tower, spect, outN, land) {
      const t = track.map(a => a.slice()), bag = shuffle(tower.slice());
      let n = outN;
      while (bag.length && n < LEG_DICE) {
        const die = bag.pop(), v = 1 + rnd(3);
        const mover = die === 'grey' ? crazyMover(t, CRAZY[rnd(2)]) : die;
        const m = moveOn(t, spect, mover, v); n++;
        if (land && m.path.length) { const k = m.path[m.path.length - 1]; land[k] = (land[k] || 0) + 1; }
        if (m.to > SPACES && isRacer(mover)) return { t, done: true };
      }
      return { t, done: false };
    }
    function odds(s, races) {
      const g = s.dl, N = 120, p1 = {}, p2 = {}, land = {}, win = {}, lose = {};
      COLORS.forEach(c => { p1[c] = p2[c] = win[c] = lose[c] = 0; });
      for (let k = 0; k < N; k++) { const r = order(simLeg(g.track, g.tower, g.spect, g.out.length, land).t); p1[r[0]]++; p2[r[1]]++; }
      COLORS.forEach(c => { p1[c] /= N; p2[c] /= N; });
      Object.keys(land).forEach(k => { land[k] /= N; });
      if (races) {
        const R = 60, base = COLORS.concat(g.crazy ? ['grey'] : []);
        for (let k = 0; k < R; k++) {
          let r = simLeg(g.track, g.tower, g.spect, g.out.length, null), guard = 0;
          while (!r.done && guard++ < 30) r = simLeg(r.t, base, {}, 0, null);
          const o = order(r.t); win[o[0]]++; lose[o[o.length - 1]]++;
        }
        COLORS.forEach(c => { win[c] /= R; lose[c] /= R; });
      }
      return { p1, p2, land, win, lose };
    }
    function choices(s, name) {
      const g = s.dl, far = Math.max(...COLORS.map(c => find(g.track, c).sp)), late = far >= 7 || g.leg >= 3;
      const O = odds(s, late), out = [{ m: { type: 'roll' }, ev: 1 + Math.random() * 0.25 }];
      COLORS.forEach(c => { if (!g.tiles[c].length) return; const v = g.tiles[c][0]; out.push({ m: { type: 'bet', c }, ev: v * O.p1[c] + O.p2[c] - (1 - O.p1[c] - O.p2[c]) }); });
      const spots = tileSpots(s, name), mine = mySpot(g, name);
      if (mine == null || (O.land[mine] || 0) < 0.25) spots.forEach(sp => { const f = O.land[sp] || 0; if (f > 0.3) out.push({ m: { type: 'tile', sp, side: Math.random() < 0.6 ? 1 : -1 }, ev: f * 0.95 }); });
      if (late) {
        const used = usedCards(g, name);
        COLORS.forEach(c => { if (used.indexOf(c) >= 0) return;
          [['win', O.win[c]], ['lose', O.lose[c]]].forEach(([k, p]) => { const pay = (FINAL[g.piles[k].length] || 1) * 0.85; out.push({ m: { type: 'final', c, pile: k }, ev: p * pay - (1 - p) - 0.3 }); }); });
      }
      return out;
    }
    function botMove(s, name) {
      const g = s.dl; if (!g || s.phase !== 'play' || g.beat || cur(s).name !== name) return null;
      if (Math.random() < 0.12) return { type: 'roll' };
      const list = choices(s, name).map(x => Object.assign(x, { r: x.ev + Math.random() * 0.35 })).sort((a, b) => b.r - a.r);
      return list[0].m;
    }
    // a player who leaves: their tile goes, their turns are skipped; one player left ends the race
    function kick(s, name) {
      const g = s.dl, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, '🚪 ' + name + ' rời ván');
      const m = mySpot(g, name); if (m != null) delete g.spect[m];
      if (live(s).length < 2) { finish(s, 'empty'); return null; }
      if (cur(s).name === name && !g.beat) nextTurn(s, Date.now());
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.dl || { track: emptyTrack(), out: [], tower: [], tiles: freshTiles(), tickets: {}, spect: {}, piles: { win: [], lose: [] }, coins: {}, st: {}, legs: [], winners: [] };
      const me = name ? byName(s, name) : null, o = opts(s), over = s.phase === 'over';
      const c = s.dl && s.players.length ? cur(s) : null, mine = !!(me && !me.gone && c && c.name === me.name && !over);
      const pile = k => g.piles[k].map(x => ({ who: x.who, c: over || (me && x.who === me.name) ? x.c : null }));
      return {
        gameId: 'duatrau', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, alive: !p.gone, gone: !!p.gone, place: p.place, chips: g.coins[p.name] || 0, coins: g.coins[p.name] || 0, seat: i,
          tickets: (g.tickets[p.name] || []).map(t => ({ c: t.c, v: t.v })), spot: s.dl ? mySpot(g, p.name) : null, st: Object.assign({}, g.st[p.name] || {}),
          before: g.before ? g.before[p.name] : null })),
        cur: c ? c.name : null, myTurn: mine && !g.beat, stage: g.stage || null, leg: g.leg || 1, turnNo: g.turnNo || 0, crazy: !!g.crazy,
        track: g.track.map(a => a.slice()), tower: g.tower.slice(), out: g.out.map(x => Object.assign({}, x)), legDice: LEG_DICE,
        tiles: Object.assign({}, ...COLORS.map(k => ({ [k]: g.tiles[k].slice() }))),
        spect: Object.keys(g.spect).map(k => ({ sp: +k, who: g.spect[k].who, side: g.spect[k].side })),
        piles: { win: pile('win'), lose: pile('lose') },
        myCards: me && s.dl ? COLORS.map(k => { const w = g.piles.win.find(x => x.who === me.name && x.c === k), l = g.piles.lose.find(x => x.who === me.name && x.c === k); return { c: k, pile: w ? 'win' : l ? 'lose' : null }; }) : [],
        tileOk: mine && !g.beat ? tileSpots(s, me.name) : [], mySpot: me && s.dl ? mySpot(g, me.name) : null,
        rank: s.dl ? order(g.track) : COLORS.slice(), startRank: (g.startRank || []).slice(), setup: (g.setup || []).slice(),
        last: g.last ? Object.assign({}, g.last, { ago: now - g.last.at }) : null,
        legNow: g.legNow ? Object.assign({}, g.legNow, { ago: now - g.legNow.at }) : null,
        legs: (g.legs || []).map(L => ({ n: L.n, rank: L.rank.slice(), lines: L.lines })),
        beat: g.beat ? g.beat.k : null, beatMs: g.beat ? Math.max(0, g.beat.at - now) : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: o.turnSec * 1000,
        reveal: over ? g.reveal : null, finalRank: over ? (g.rank || []).slice() : null, best: g.best || null,
        win: g.win || null, why: g.why || null, winners: (g.winners || []).slice(), mins: g.t0 ? Math.max(1, Math.round(((g.t1 || now) - g.t0) / 60000)) : 0,
        inGame: !!(me && !me.gone), canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, COLORS, CRAZY, CNAME, TILES, FINAL, SPACES, START, LEG_DICE, ROLL_MS, STEP_MS, LAND_MS, TILE_MS, LEG_LEAD, LEG_STEP, LEG_HOLD,
      rollMs, legMs, start, again, act, tick, due, needed, botMove, kick, view,
      _t: { order, find, moveOn, crazyMover, tileSpots, odds, choices, simLeg, emptyTrack } };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.DuaTrau = make(root.Engine);
})(this);
