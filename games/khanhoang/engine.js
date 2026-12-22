/* Khẩn Hoang: settling the Mekong delta. A hex-island resource game for 3–4 (2 for testing). Pure state machine on s.kh.
   Board: 19 tiles (radius-2 hexagon, pointy-top) in the water. Ruộng Lúa ×4 (Lúa), Rừng Tràm ×4 (Gỗ), Bãi Đất Sét ×3 (Đất),
   Đồng Cỏ ×4 (Trâu), Núi Đá ×3 (Đá), Đầm Lầy ×1 (nothing; the Ghe Cướp starts there). Number tokens 2–12 except 7, never
   two 6/8 side by side. 9 Bến on the coast: 4 × 3:1, 5 × 2:1 (one per resource).
   Pieces: Làng (1 điểm, produces 1) on corners, Thị Trấn (2 điểm, produces 2) upgrades a Làng, Kênh on edges.
   Stages: setup (snake: Làng + Kênh twice; the 2nd Làng pays its tiles) → roll → (7: discard → robber → steal) → main
   (build, trade with the bank / a Bến / other players, play one Thẻ Vận May) → next player. Win at the target on your turn.
   Browser: window.KhanHoang = make(window.Engine). Node: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { target: 10, turnSec: 90, friendly: 1 };
    const OPTS_OK = { target: [8, 10, 12], turnSec: [0, 60, 90, 120], friendly: [0, 1] };
    const RES = ['lua', 'go', 'dat', 'trau', 'da'];
    const RN = { lua: 'Lúa', go: 'Gỗ', dat: 'Đất', trau: 'Trâu', da: 'Đá' };
    const TILE = { lua: 'Ruộng Lúa', go: 'Rừng Tràm', dat: 'Bãi Đất Sét', trau: 'Đồng Cỏ', da: 'Núi Đá', dam: 'Đầm Lầy' };
    const COST = { kenh: { go: 1, dat: 1 }, lang: { go: 1, dat: 1, lua: 1, trau: 1 }, town: { lua: 2, da: 3 }, card: { lua: 1, trau: 1, da: 1 } };
    const SUPPLY = { lang: 5, town: 4, kenh: 15 };
    const CARDS = { danquan: 14, diem: 5, daokenh: 2, duocmua: 2, docquyen: 2 };
    const CN = { danquan: 'Dân Quân', diem: 'Điểm', daokenh: 'Đào Kênh', duocmua: 'Được Mùa', docquyen: 'Độc Quyền' };
    const COLORS = ['do', 'xanh', 'trang', 'cam'];
    const BANK = 19, TRADE_MS = 20000, DISCARD_MS = 45000, MAX_TURNS = 600;
    // a step finishes on screen before the next (NAM-NGU §5b): the last discard / the last ✗ shows DONE_MS, the winning build lands WIN_MS
    const DONE_MS = 900, WIN_MS = 1200;
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const opts = s => Object.assign({}, DEFAULTS, s.khOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 40) s.events.shift(); }
    const zero = () => ({ lua: 0, go: 0, dat: 0, trau: 0, da: 0 });
    const sum = h => RES.reduce((t, r) => t + (h[r] || 0), 0);
    const has = (h, c) => RES.every(r => (h[r] || 0) >= (c[r] || 0));
    const pay = (h, c, bank) => RES.forEach(r => { const n = c[r] || 0; h[r] -= n; if (bank) bank[r] += n; });
    const pips = n => (n ? 6 - Math.abs(7 - n) : 0);

    /* ---------- the geometry: 19 hexes, 54 corners, 72 edges, 9 harbours (fixed shape; types and numbers are dealt) ---------- */
    const R3 = Math.sqrt(3);
    const HEX = [], VX = [], ED = [];
    (function build() {
      for (let r = -2; r <= 2; r++) for (let q = -2; q <= 2; q++) { if (Math.abs(q + r) <= 2) HEX.push({ q, r, x: R3 * (q + r / 2), y: 1.5 * r, v: [], e: [], nb: [] }); }
      const vkey = {}, ekey = {};
      HEX.forEach((h, hi) => {
        for (let i = 0; i < 6; i++) {
          const a = (60 * i - 90) * Math.PI / 180, x = h.x + Math.cos(a), y = h.y + Math.sin(a), k = Math.round(x * 100) + ',' + Math.round(y * 100);
          if (vkey[k] == null) { vkey[k] = VX.length; VX.push({ x, y, h: [], n: [], e: [] }); }
          h.v.push(vkey[k]); VX[vkey[k]].h.push(hi);
        }
        for (let i = 0; i < 6; i++) {
          const a = h.v[i], b = h.v[(i + 1) % 6], k = Math.min(a, b) + '-' + Math.max(a, b);
          if (ekey[k] == null) { ekey[k] = ED.length; ED.push({ a: Math.min(a, b), b: Math.max(a, b), h: [] }); VX[a].e.push(ekey[k]); VX[b].e.push(ekey[k]); VX[a].n.push(b); VX[b].n.push(a); }
          h.e.push(ekey[k]); ED[ekey[k]].h.push(hi);
        }
      });
      ED.forEach(e => { if (e.h.length === 2) { HEX[e.h[0]].nb.push(e.h[1]); HEX[e.h[1]].nb.push(e.h[0]); } });
    })();
    // coastal edges in order round the island; a harbour on 9 of the 30 (gaps 3,4,3 …)
    const COAST = ED.map((e, i) => i).filter(i => ED[i].h.length === 1)
      .sort((i, j) => { const m = k => Math.atan2((VX[ED[k].a].y + VX[ED[k].b].y) / 2, (VX[ED[k].a].x + VX[ED[k].b].x) / 2); return m(i) - m(j); });
    const PORT_EDGES = [0, 3, 7, 10, 13, 17, 20, 23, 27].map(k => COAST[k]);

    function deal() {
      const types = shuffle([].concat(Array(4).fill('lua'), Array(4).fill('go'), Array(3).fill('dat'), Array(4).fill('trau'), Array(3).fill('da'), ['dam']));
      const NUMS = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
      let nums;
      for (let tries = 0; tries < 500; tries++) {
        const bag = shuffle(NUMS.slice()); nums = types.map(t => (t === 'dam' ? null : bag.pop()));
        const hot = i => nums[i] === 6 || nums[i] === 8;
        if (!HEX.some((h, i) => hot(i) && h.nb.some(j => hot(j)))) break;
      }
      const pt = shuffle(['any', 'any', 'any', 'any'].concat(RES));
      return { tiles: types.map((t, i) => ({ t, n: nums[i] })), ports: PORT_EDGES.map((e, i) => ({ e, t: pt[i] })), robber: types.indexOf('dam') };
    }

    /* ---------- start ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Cần ít nhất 2 người (chơi hay nhất 3–4)';
      if (names.length > 4) return 'Khẩn Hoang dành cho 3–4 người';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      const off = rnd(names.length), order = names.slice(off).concat(names.slice(0, off)); // who starts is random; turns follow the seats
      s.players = order.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [] }));
      const b = deal(), o = opts(s);
      const k = s.kh = {
        stage: 'setup', order, color: {}, tiles: b.tiles, ports: b.ports, robber: b.robber,
        bld: VX.map(() => null), road: ED.map(() => null),
        hands: {}, dev: {}, army: {}, bank: { lua: BANK, go: BANK, dat: BANK, trau: BANK, da: BANK },
        deck: shuffle([].concat(...Object.keys(CARDS).map(c => Array(CARDS[c]).fill(c)))),
        turn: 0, turnNo: 0, setupStep: 0, setupWant: 'lang', setupV: null, rolled: false, dice: null, rolls: 0,
        playedDev: false, free: 0, after: null, discard: {}, trade: null, offers: 0, botOffered: false, botTrades: 0,
        longest: null, mightiest: null, roadLen: {}, deadline: null, tl: [], target: o.target, why: null, win: null, final: null,
        beat: null, discardWho: [], endAt: null
      };
      order.forEach((n, i) => { k.color[n] = COLORS[i]; k.hands[n] = zero(); k.dev[n] = []; k.army[n] = 0; k.roadLen[n] = 0; });
      log(s, '🌾 Khẩn Hoang · ' + order.length + ' người · ' + order[0] + ' đặt trước');
      ev(s, { type: 'start', order: order.slice() });
      clock(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.kh = null; return E.again(s); }

    /* ---------- helpers on the board ---------- */
    function setupSeat(k) { const n = k.order.length, i = k.setupStep; return i < n ? i : 2 * n - 1 - i; }
    const curName = s => (s.kh.stage === 'setup' ? s.kh.order[setupSeat(s.kh)] : s.kh.order[s.kh.turn]);
    const ownsAt = (k, v) => (k.bld[v] ? k.bld[v].o : null);
    const vFree = (k, v) => !k.bld[v] && VX[v].n.every(x => !k.bld[x]);
    const count = (k, n, what) => (what === 'kenh' ? k.road.filter(o => o === n).length : k.bld.filter(b => b && b.o === n && b.k === what).length);
    const left = (k, n, what) => SUPPLY[what] - count(k, n, what);
    function langOk(k, n, v, setup) {
      if (!vFree(k, v)) return false;
      if (setup) return true;
      return VX[v].e.some(e => k.road[e] === n);
    }
    function kenhOk(k, n, e, setupV) {
      if (k.road[e]) return false;
      const ed = ED[e];
      if (setupV != null) return ed.a === setupV || ed.b === setupV;
      return [ed.a, ed.b].some(x => { const o = ownsAt(k, x); if (o === n) return true; if (o) return false; return VX[x].e.some(f => f !== e && k.road[f] === n); });
    }
    const legalLang = (k, n, setup) => VX.map((_, v) => v).filter(v => langOk(k, n, v, setup));
    const legalKenh = (k, n, setupV) => ED.map((_, e) => e).filter(e => kenhOk(k, n, e, setupV));
    const legalTown = (k, n) => VX.map((_, v) => v).filter(v => k.bld[v] && k.bld[v].o === n && k.bld[v].k === 'lang');
    // trade rates: 4:1, a 3:1 Bến, a 2:1 Bến of that resource
    function rates(k, n) {
      const r = { lua: 4, go: 4, dat: 4, trau: 4, da: 4 };
      k.ports.forEach(p => { const ed = ED[p.e]; if (ownsAt(k, ed.a) === n || ownsAt(k, ed.b) === n) RES.forEach(x => { const w = p.t === 'any' ? 3 : p.t === x ? 2 : 4; if (w < r[x]) r[x] = w; }); });
      return r;
    }
    // the longest chain of Kênh (a rival's Làng/Thị Trấn breaks it)
    function roadLength(k, n) {
      const mine = ED.map((_, e) => e).filter(e => k.road[e] === n);
      let best = 0;
      const walk = (v, used, len) => {
        if (len > best) best = len;
        const o = ownsAt(k, v); if (o && o !== n) return;
        VX[v].e.forEach(e => { if (k.road[e] !== n || used[e]) return; used[e] = 1; walk(ED[e].a === v ? ED[e].b : ED[e].a, used, len + 1); used[e] = 0; });
      };
      mine.forEach(e => { const u = {}; u[e] = 1; walk(ED[e].a, u, 1); walk(ED[e].b, u, 1); });
      return best;
    }
    const devCount = (k, n, c) => k.dev[n].filter(d => d.k === c).length;
    function points(k, n, hidden) {
      let p = 0;
      k.bld.forEach(b => { if (b && b.o === n) p += b.k === 'town' ? 2 : 1; });
      if (k.longest === n) p += 2;
      if (k.mightiest === n) p += 2;
      if (hidden) p += devCount(k, n, 'diem');
      return p;
    }
    function breakdown(k, n) {
      return { lang: count(k, n, 'lang'), town: count(k, n, 'town'), road: k.longest === n ? 2 : 0, army: k.mightiest === n ? 2 : 0, diem: devCount(k, n, 'diem'), total: points(k, n, true), roadLen: k.roadLen[n], armyN: k.army[n] };
    }
    function tl(k, e) { e.turn = k.turnNo; k.tl.push(e); if (k.tl.length > 160) k.tl.shift(); }

    function updateLongest(s) {
      const k = s.kh, prev = k.longest;
      k.order.forEach(n => { k.roadLen[n] = roadLength(k, n); });
      const max = Math.max(...k.order.map(n => k.roadLen[n]));
      if (prev && k.roadLen[prev] >= 5 && k.roadLen[prev] === max) return;
      const top = k.order.filter(n => k.roadLen[n] === max);
      k.longest = max >= 5 && top.length === 1 ? top[0] : null;
      if (k.longest !== prev) { ev(s, { type: 'bonus', k: 'road', who: k.longest, prev, len: max }); tl(k, { t: 'bonus', k: 'road', who: k.longest, prev, len: max }); if (k.longest) log(s, '🛶 ' + k.longest + ': Kênh Dài Nhất (' + max + ')'); }
    }
    function updateArmy(s, n) {
      const k = s.kh, prev = k.mightiest;
      if (k.army[n] >= 3 && n !== prev && (!prev || k.army[n] > k.army[prev])) {
        k.mightiest = n; ev(s, { type: 'bonus', k: 'army', who: n, prev, n: k.army[n] }); tl(k, { t: 'bonus', k: 'army', who: n, prev, n: k.army[n] });
        log(s, '🛡️ ' + n + ': Dân Quân Mạnh Nhất (' + k.army[n] + ')');
      }
    }

    /* ---------- clocks ---------- */
    function clock(s, now) {
      const k = s.kh, o = opts(s);
      if (k.stage === 'discard') k.deadline = o.turnSec ? now + DISCARD_MS : null;
      else k.deadline = o.turnSec ? now + o.turnSec * 1000 : null;
    }

    /* ---------- the flow ---------- */
    function finish(s, win, why) {
      const k = s.kh; k.stage = 'end'; k.deadline = null; k.trade = null; k.beat = null; k.win = win; k.why = why || 'points'; k.endAt = Date.now();
      s.phase = 'over'; s.winner = win;
      const rank = k.order.slice().sort((a, b) => points(k, b, true) - points(k, a, true) || (a === win ? -1 : b === win ? 1 : 0));
      s.players.forEach(p => { p.place = rank.indexOf(p.name) + 1 || rank.length + 1; });
      k.final = {}; k.order.forEach(n => { k.final[n] = breakdown(k, n); });
      log(s, win ? '🏆 ' + win + ' thắng với ' + points(k, win, true) + ' điểm' : '🛑 Ván dừng');
      ev(s, { type: 'gameover', winner: win, why: k.why });
    }
    // reaching the target: the winning piece lands first (WIN_MS beat: drop, ring, the winner's chip glows), then the end
    function checkWin(s, now) {
      const k = s.kh; if (k.stage === 'setup' || k.stage === 'end') return false;
      if (k.beat && k.beat.k === 'win') return true;
      const n = k.order[k.turn];
      if (points(k, n, true) >= k.target) {
        now = now || Date.now();
        k.beat = { k: 'win', at: now + WIN_MS, who: n }; k.deadline = null;
        ev(s, { type: 'winning', who: n, pts: points(k, n, true) });
        return true;
      }
      return false;
    }
    // the last discard lands: every chip ticked for DONE_MS, then the Ghe Cướp moves
    function discardsDone(s, now) {
      const k = s.kh; k.beat = { k: 'discard', at: now + DONE_MS }; k.deadline = null;
      ev(s, { type: 'discarded', who: k.discardWho.slice() });
    }
    function endBeat(s, now) {
      const k = s.kh, b = k.beat; k.beat = null;
      if (b.k === 'discard') { k.stage = 'robber'; clock(s, now); }
      else if (b.k === 'trade') { const t = k.trade; k.trade = null; if (t) ev(s, { type: 'tradeoff', who: t.by, why: 'none' }); }
      else if (b.k === 'win') finish(s, b.who, 'points');
    }
    function nextTurn(s, now) {
      const k = s.kh;
      k.trade = null; k.turn = (k.turn + 1) % k.order.length; k.turnNo++;
      k.stage = 'roll'; k.rolled = false; k.playedDev = false; k.free = 0; k.after = null; k.offers = 0; k.botOffered = false; k.botTrades = 0;
      ev(s, { type: 'turn', who: k.order[k.turn], no: k.turnNo });
      if (k.turnNo > MAX_TURNS) { const lead = k.order.slice().sort((a, b) => points(k, b, true) - points(k, a, true))[0]; finish(s, lead, 'limit'); return; }
      if (checkWin(s, now)) return;
      clock(s, now);
    }
    function setupNext(s, now) {
      const k = s.kh, n = k.order.length;
      k.setupStep++; k.setupWant = 'lang'; k.setupV = null;
      if (k.setupStep >= 2 * n) { k.stage = 'roll'; k.turn = 0; k.turnNo = 1; k.rolled = false; ev(s, { type: 'turn', who: k.order[0], no: 1, first: true }); log(s, '🎲 ' + k.order[0] + ' tung trước'); }
      else ev(s, { type: 'setup', who: curName(s), step: k.setupStep });
      clock(s, now);
    }
    function produce(s, total) {
      const k = s.kh, want = {}, flows = [];
      k.tiles.forEach((t, h) => {
        if (t.n !== total || h === k.robber || t.t === 'dam') return;
        HEX[h].v.forEach(v => { const b = k.bld[v]; if (!b) return; const m = b.k === 'town' ? 2 : 1; flows.push({ h, v, to: b.o, res: t.t, n: m }); });
      });
      flows.forEach(f => { want[f.res] = want[f.res] || {}; want[f.res][f.to] = (want[f.res][f.to] || 0) + f.n; });
      const short = [], gains = {};
      Object.keys(want).forEach(r => {
        const who = Object.keys(want[r]), need = who.reduce((t, n) => t + want[r][n], 0);
        if (need > k.bank[r]) {
          if (who.length !== 1) { short.push(r); return; }
          want[r][who[0]] = k.bank[r];
          let rest = k.bank[r]; flows.forEach(f => { if (f.res === r) { f.n = Math.min(f.n, rest); rest -= f.n; } }); // the flights show what is dealt
        }
        who.forEach(n => { const g = want[r][n]; if (!g) return; k.hands[n][r] += g; k.bank[r] -= g; (gains[n] = gains[n] || {})[r] = g; });
      });
      const blocked = [];
      k.tiles.forEach((t, h) => { if (t.n === total && h === k.robber) HEX[h].v.forEach(v => { if (k.bld[v]) blocked.push({ h, to: k.bld[v].o }); }); });
      return { flows: flows.filter(f => f.n && short.indexOf(f.res) < 0), gains, short, blocked };
    }
    function roll(s, now, forced) {
      const k = s.kh, n = k.order[k.turn];
      const d = forced || [1 + rnd(6), 1 + rnd(6)], total = d[0] + d[1];
      k.dice = d; k.rolled = true; k.rolls++;
      if (total === 7) {
        const need = {};
        k.order.forEach(x => { const c = sum(k.hands[x]); if (c > 7) need[x] = Math.floor(c / 2); });
        k.discard = need; k.discardWho = Object.keys(need);
        ev(s, { type: 'roll', who: n, d, sum: 7, flows: [], gains: {}, need: Object.assign({}, need) });
        log(s, '🎲 ' + n + ' tung 7: Ghe Cướp!');
        tl(k, { t: 'roll', who: n, sum: 7, got: 0 });
        k.after = 'main';
        k.stage = Object.keys(need).length ? 'discard' : 'robber';
        clock(s, now);
        return;
      }
      const p = produce(s, total), got = Object.keys(p.gains).reduce((t, x) => t + sum(p.gains[x]), 0);
      ev(s, { type: 'roll', who: n, d, sum: total, flows: p.flows, gains: p.gains, short: p.short, blocked: p.blocked });
      log(s, '🎲 ' + n + ' tung ' + total + (got ? ' · ' + got + ' lá' : ''));
      tl(k, { t: 'roll', who: n, sum: total, got, gains: p.gains });
      k.stage = 'main'; clock(s, now);
    }
    // the Ghe Cướp lands: who can be robbed there
    function victims(s, h) {
      const k = s.kh, me = k.order[k.turn], o = opts(s), out = [];
      HEX[h].v.forEach(v => { const b = k.bld[v]; if (b && b.o !== me && out.indexOf(b.o) < 0 && sum(k.hands[b.o]) > 0 && !(o.friendly && points(k, b.o, false) <= 2)) out.push(b.o); });
      return out;
    }
    function steal(s, from, now) {
      const k = s.kh, me = k.order[k.turn], bag = [];
      RES.forEach(r => { for (let i = 0; i < k.hands[from][r]; i++) bag.push(r); });
      const r = bag.length ? bag[rnd(bag.length)] : null;
      if (r) { k.hands[from][r]--; k.hands[me][r]++; }
      ev(s, { type: 'steal', who: me, from, res: r });
      tl(k, { t: 'rob', who: me, from, res: r, h: k.robber });
      log(s, '🏴 ' + me + ' cướp 1 lá của ' + from);
      backFromRobber(s, now);
    }
    function backFromRobber(s, now) { const k = s.kh; k.stage = k.after || 'main'; k.after = null; clock(s, now); }
    function placeRobber(s, h, now) {
      const k = s.kh, me = k.order[k.turn], from = k.robber;
      k.robber = h;
      ev(s, { type: 'robber', who: me, h, from });
      const vs = victims(s, h);
      if (!vs.length) { tl(k, { t: 'rob', who: me, from: null, h }); backFromRobber(s, now); return; }
      if (vs.length === 1) { steal(s, vs[0], now); return; }
      k.stage = 'steal'; clock(s, now);
    }

    function build(s, n, what, at, now) {
      const k = s.kh, setup = k.stage === 'setup', free = k.stage === 'roads';
      if (what === 'lang') {
        if (!(at >= 0 && at < VX.length)) return 'Chọn một góc đất';
        if (setup ? k.setupWant !== 'lang' : k.stage !== 'main') return setup ? 'Giờ đào Kênh' : 'Chưa xây được lúc này';
        if (left(k, n, 'lang') <= 0) return 'Hết Làng (tối đa 5)';
        if (!langOk(k, n, at, setup)) return vFree(k, at) ? 'Làng phải nối với Kênh của bạn' : 'Làng phải cách Làng khác ít nhất 2 cạnh';
        if (!setup) { if (!has(k.hands[n], COST.lang)) return 'Chưa đủ: Gỗ + Đất + Lúa + Trâu'; pay(k.hands[n], COST.lang, k.bank); }
        k.bld[at] = { o: n, k: 'lang' };
        let gains = null;
        if (setup) {
          k.setupWant = 'kenh'; k.setupV = at;
          if (k.setupStep >= k.order.length) {
            gains = {}; VX[at].h.forEach(h => { const t = k.tiles[h].t; if (t !== 'dam' && k.bank[t] > 0) { k.hands[n][t]++; k.bank[t]--; gains[t] = (gains[t] || 0) + 1; } });
          }
        }
        ev(s, { type: 'place', who: n, what, at, setup, gains });
        log(s, '🏠 ' + n + ' lập Làng');
        if (!setup) { updateLongest(s); tl(k, { t: 'build', who: n, what }); }
        clock(s, now);
        checkWin(s, now);
        return null;
      }
      if (what === 'kenh') {
        if (!(at >= 0 && at < ED.length)) return 'Chọn một cạnh';
        if (setup ? k.setupWant !== 'kenh' : (k.stage !== 'main' && !free)) return setup ? 'Lập Làng trước' : 'Chưa đào được lúc này';
        if (left(k, n, 'kenh') <= 0) return 'Hết Kênh (tối đa 15)';
        if (!kenhOk(k, n, at, setup ? k.setupV : null)) return setup ? 'Kênh phải chạm Làng vừa lập' : 'Kênh phải nối với Kênh, Làng của bạn';
        if (!setup && !free) { if (!has(k.hands[n], COST.kenh)) return 'Chưa đủ: Gỗ + Đất'; pay(k.hands[n], COST.kenh, k.bank); }
        k.road[at] = n;
        ev(s, { type: 'place', who: n, what, at, setup, free });
        if (setup) { updateLongest(s); setupNext(s, now); return null; }
        updateLongest(s);
        if (free) { k.free--; if (k.free <= 0 || !legalKenh(k, n).length || left(k, n, 'kenh') <= 0) { k.free = 0; k.stage = k.after || 'main'; k.after = null; } }
        clock(s, now);
        checkWin(s, now);
        return null;
      }
      if (what === 'town') {
        if (k.stage !== 'main') return 'Chưa xây được lúc này';
        if (!(at >= 0 && at < VX.length) || !k.bld[at] || k.bld[at].o !== n || k.bld[at].k !== 'lang') return 'Chọn một Làng của bạn';
        if (left(k, n, 'town') <= 0) return 'Hết Thị Trấn (tối đa 4)';
        if (!has(k.hands[n], COST.town)) return 'Chưa đủ: 2 Lúa + 3 Đá';
        pay(k.hands[n], COST.town, k.bank);
        k.bld[at] = { o: n, k: 'town' };
        ev(s, { type: 'place', who: n, what, at });
        log(s, '🏯 ' + n + ' lên Thị Trấn');
        tl(k, { t: 'build', who: n, what });
        clock(s, now);
        checkWin(s, now);
        return null;
      }
      return 'Không xây được';
    }

    function act(s, name, msg, now) {
      now = now || Date.now(); msg = msg || {};
      const k = s.kh;
      if (!k || s.phase !== 'play') return 'Không có ván nào';
      if (!byName(s, name) || k.order.indexOf(name) < 0) return 'Bạn không ở trong ván';
      if (msg.type === 'endgame') {
        if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng (' + hostOf(s) + ') mới kết thúc được';
        const lead = k.order.slice().sort((a, b) => points(k, b, true) - points(k, a, true))[0]; finish(s, lead, 'host'); return null;
      }
      if (k.beat) return 'Chờ chút';
      const me = curName(s), mine = me === name, st = k.stage;
      // replies to a trade offer and discards come from anyone
      if (msg.type === 'answer') {
        const t = k.trade; if (!t || t.by === name) return 'Không có lời mời đổi';
        if (t.resp[name]) return 'Bạn đã trả lời';
        const yes = !!msg.yes;
        if (yes && !has(k.hands[name], t.want)) return 'Bạn không đủ để đổi';
        t.resp[name] = yes ? 'yes' : 'no';
        ev(s, { type: 'answer', who: name, yes });
        closeIfDone(s, now);
        return null;
      }
      if (msg.type === 'discard') {
        if (st !== 'discard' || !k.discard[name]) return 'Bạn không phải bỏ bài';
        const c = {}; let t = 0;
        RES.forEach(r => { c[r] = Math.max(0, Math.floor(+((msg.cards || {})[r]) || 0)); t += c[r]; });
        if (t !== k.discard[name]) return 'Bỏ đúng ' + k.discard[name] + ' lá';
        if (!has(k.hands[name], c)) return 'Bạn không có đủ các lá đó';
        pay(k.hands[name], c, k.bank);
        delete k.discard[name];
        ev(s, { type: 'discard', who: name, n: t, cards: c });
        log(s, '🗑️ ' + name + ' bỏ ' + t + ' lá');
        if (!Object.keys(k.discard).length) discardsDone(s, now);
        return null;
      }
      if (!mine) return st === 'discard' ? 'Chờ mọi người bỏ bài' : 'Chưa tới lượt bạn';

      if (st === 'setup') {
        if (msg.type !== 'build') return k.setupWant === 'lang' ? 'Chọn góc để lập Làng' : 'Chọn cạnh để đào Kênh';
        return build(s, name, msg.what, Math.floor(+msg.at), now);
      }
      if (msg.type === 'play') return playDev(s, name, msg, now);
      if (st === 'roll') {
        if (msg.type !== 'roll') return 'Tung xúc xắc trước';
        roll(s, now); return null;
      }
      if (st === 'discard') return 'Chờ mọi người bỏ bài';
      if (st === 'robber') {
        if (msg.type !== 'robber') return 'Dời Ghe Cướp tới một ô đất';
        const h = Math.floor(+msg.h);
        if (!(h >= 0 && h < HEX.length) || h === k.robber) return 'Chọn một ô khác';
        placeRobber(s, h, now); return null;
      }
      if (st === 'steal') {
        if (msg.type !== 'steal') return 'Chọn người để cướp';
        if (victims(s, k.robber).indexOf(msg.from) < 0) return 'Không cướp được người này';
        steal(s, msg.from, now); return null;
      }
      if (st === 'roads') {
        if (msg.type === 'skip') { k.free = 0; k.stage = k.after || 'main'; k.after = null; clock(s, now); return null; }
        if (msg.type !== 'build' || msg.what !== 'kenh') return 'Đào Kênh miễn phí trước';
        return build(s, name, 'kenh', Math.floor(+msg.at), now);
      }
      if (st !== 'main') return 'Chưa tới lúc';
      // main: an open offer pauses everything but the offer itself
      if (k.trade) {
        if (msg.type === 'cancel') { k.trade = null; ev(s, { type: 'tradeoff', who: name, why: 'cancel' }); clock(s, now); return null; }
        if (msg.type === 'deal') return closeDeal(s, msg.with, now);
        if (msg.type !== 'end') return 'Đang chờ trả lời lời mời đổi';
      }
      if (msg.type === 'build') return build(s, name, msg.what, Math.floor(+msg.at), now);
      if (msg.type === 'buy') {
        if (!k.deck.length) return 'Hết Thẻ Vận May';
        if (!has(k.hands[name], COST.card)) return 'Chưa đủ: Lúa + Trâu + Đá';
        pay(k.hands[name], COST.card, k.bank);
        const c = k.deck.pop(); k.dev[name].push({ k: c, born: k.turnNo });
        ev(s, { type: 'buy', who: name, k: c });
        log(s, '🃏 ' + name + ' mua Thẻ Vận May');
        clock(s, now);
        if (checkWin(s, now)) tl(k, { t: 'vp', who: name }); // the bought card was the winning move
        return null;
      }
      if (msg.type === 'bank') {
        const g = String(msg.give), w = String(msg.get), r = rates(k, name);
        if (RES.indexOf(g) < 0 || RES.indexOf(w) < 0 || g === w) return 'Chọn hai loại khác nhau';
        if (k.hands[name][g] < r[g]) return 'Cần ' + r[g] + ' ' + RN[g];
        if (k.bank[w] <= 0) return 'Kho hết ' + RN[w];
        k.hands[name][g] -= r[g]; k.bank[g] += r[g]; k.hands[name][w]++; k.bank[w]--;
        ev(s, { type: 'bank', who: name, give: g, n: r[g], get: w });
        log(s, '🏦 ' + name + ' đổi ' + r[g] + ' ' + RN[g] + ' lấy 1 ' + RN[w]);
        clock(s, now);
        return null;
      }
      if (msg.type === 'offer') {
        if (k.offers >= 6) return 'Đã mời đổi nhiều lần trong lượt này';
        const g = {}, w = {}; let tg = 0, tw = 0;
        RES.forEach(r => { g[r] = Math.max(0, Math.min(9, Math.floor(+((msg.give || {})[r]) || 0))); w[r] = Math.max(0, Math.min(9, Math.floor(+((msg.want || {})[r]) || 0))); tg += g[r]; tw += w[r]; });
        if (!tg || !tw) return 'Chọn thứ đưa và thứ muốn';
        if (RES.some(r => g[r] && w[r])) return 'Không đổi cùng một loại';
        if (!has(k.hands[name], g)) return 'Bạn không đủ để đưa';
        k.offers++;
        k.trade = { id: k.offers, by: name, give: g, want: w, resp: {}, deadline: now + TRADE_MS };
        ev(s, { type: 'offer', who: name, give: g, want: w });
        log(s, '📣 ' + name + ' mời đổi');
        // nobody can take it at all: it closes at once
        if (!k.order.some(x => x !== name && has(k.hands[x], w))) { k.order.forEach(x => { if (x !== name) k.trade.resp[x] = 'no'; }); closeIfDone(s, now); }
        return null;
      }
      if (msg.type === 'end') {
        if (k.trade) { k.trade = null; ev(s, { type: 'tradeoff', who: name, why: 'cancel' }); }
        nextTurn(s, now); return null;
      }
      return 'Not a move';
    }
    // everyone answered: with a yes the offerer picks; all ✗ stay on the card DONE_MS, then it closes
    function closeIfDone(s, now) {
      const k = s.kh, t = k.trade; if (!t || k.beat) return;
      const others = k.order.filter(x => x !== t.by);
      if (others.some(x => !t.resp[x])) return;
      t.deadline = null;
      if (!others.some(x => t.resp[x] === 'yes')) k.beat = { k: 'trade', at: (now || Date.now()) + DONE_MS };
    }
    function closeDeal(s, w, now) {
      const k = s.kh, t = k.trade;
      if (!t || t.resp[w] !== 'yes') return 'Người này chưa đồng ý';
      if (!has(k.hands[t.by], t.give)) return 'Bạn không còn đủ để đưa';
      if (!has(k.hands[w], t.want)) return w + ' không còn đủ';
      pay(k.hands[t.by], t.give); RES.forEach(r => { k.hands[w][r] += t.give[r]; });
      pay(k.hands[w], t.want); RES.forEach(r => { k.hands[t.by][r] += t.want[r]; });
      ev(s, { type: 'trade', a: t.by, b: w, give: t.give, want: t.want });
      tl(k, { t: 'trade', a: t.by, b: w, give: t.give, want: t.want });
      log(s, '🤝 ' + t.by + ' đổi với ' + w);
      k.trade = null; clock(s, now);
      return null;
    }
    function playDev(s, n, msg, now) {
      const k = s.kh, c = String(msg.k);
      if (k.stage !== 'roll' && k.stage !== 'main') return 'Chưa dùng thẻ được lúc này';
      if (k.trade) return 'Đang chờ trả lời lời mời đổi';
      if (!CN[c] || c === 'diem') return 'Thẻ này không dùng được';
      if (k.playedDev) return 'Mỗi lượt chỉ dùng một thẻ';
      const i = k.dev[n].findIndex(d => d.k === c && d.born !== k.turnNo);
      if (i < 0) return k.dev[n].some(d => d.k === c) ? 'Thẻ mới mua, lượt sau mới dùng được' : 'Bạn không có thẻ này';
      if (c === 'duocmua') {
        const want = [].concat(msg.res || []).map(String).slice(0, 2);
        if (want.length !== 2 || want.some(r => RES.indexOf(r) < 0)) return 'Chọn 2 tài nguyên';
        const need = {}; want.forEach(r => { need[r] = (need[r] || 0) + 1; });
        if (Object.keys(need).some(r => k.bank[r] < need[r])) return 'Kho không đủ';
        k.dev[n].splice(i, 1); k.playedDev = true;
        want.forEach(r => { k.hands[n][r]++; k.bank[r]--; });
        ev(s, { type: 'play', who: n, k: c, res: want });
        log(s, '🌾 ' + n + ' dùng Được Mùa');
        clock(s, now); return null;
      }
      if (c === 'docquyen') {
        const r = String(msg.res); if (RES.indexOf(r) < 0) return 'Chọn một tài nguyên';
        k.dev[n].splice(i, 1); k.playedDev = true;
        let got = 0; const from = {};
        k.order.forEach(x => { if (x === n || !k.hands[x][r]) return; from[x] = k.hands[x][r]; got += k.hands[x][r]; k.hands[n][r] += k.hands[x][r]; k.hands[x][r] = 0; });
        ev(s, { type: 'play', who: n, k: c, res: r, n: got, from });
        tl(k, { t: 'mono', who: n, res: r, n: got });
        log(s, '💰 ' + n + ' Độc Quyền ' + RN[r] + ': ' + got + ' lá');
        clock(s, now); return null;
      }
      if (c === 'daokenh') {
        if (left(k, n, 'kenh') <= 0 || !legalKenh(k, n).length) return 'Không còn chỗ đào Kênh';
        k.dev[n].splice(i, 1); k.playedDev = true;
        k.after = k.stage; k.stage = 'roads'; k.free = Math.min(2, left(k, n, 'kenh'));
        ev(s, { type: 'play', who: n, k: c });
        log(s, '⛏️ ' + n + ' dùng Đào Kênh');
        clock(s, now); return null;
      }
      // Dân Quân: move the Ghe Cướp, steal; counts for the strongest militia
      k.dev[n].splice(i, 1); k.playedDev = true; k.army[n]++;
      ev(s, { type: 'play', who: n, k: c, n: k.army[n] });
      log(s, '🛡️ ' + n + ' dùng Dân Quân');
      updateArmy(s, n);
      if (checkWin(s, now)) return null;
      k.after = k.stage; k.stage = 'robber'; clock(s, now);
      return null;
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const k = s.kh;
      if (s.phase !== 'play' || !k) return false;
      let changed = false;
      if (k.beat) { if (now < k.beat.at) return false; endBeat(s, now); return true; }
      if (k.trade && k.trade.deadline && now >= k.trade.deadline) {
        k.order.forEach(x => { if (x !== k.trade.by && !k.trade.resp[x]) k.trade.resp[x] = 'no'; });
        closeIfDone(s, now); changed = true;
        if (k.beat) return true;
      }
      if (!k.deadline || now < k.deadline) return changed;
      if (k.stage === 'discard') { Object.keys(k.discard).forEach(n => { const m = botMove(s, n); if (m) act(s, n, m, now); }); return true; }
      const n = curName(s);
      if (k.stage === 'main') { log(s, '⏰ ' + n + ' hết giờ'); act(s, n, { type: 'end' }, now); return true; }
      for (let g = 0; g < 4 && s.phase === 'play' && k.deadline && now >= k.deadline && curName(s) === n && k.stage !== 'main'; g++) {
        const m = botMove(s, n); if (!m || act(s, n, m, now)) break;
      }
      if (s.phase === 'play' && k.deadline && now >= k.deadline) clock(s, now);
      return true;
    }
    const due = s => { const k = s.kh; if (s.phase !== 'play' || !k) return []; return k.beat ? [k.beat.at] : [k.deadline, k.trade && k.trade.deadline].filter(Boolean); };
    function needed(s) {
      const k = s.kh; if (!k || s.phase !== 'play') return [];
      if (k.beat) return []; // a beat: nobody owes a move, the clock moves on
      if (k.stage === 'discard') return Object.keys(k.discard);
      if (k.trade) { const w = k.order.filter(x => x !== k.trade.by && !k.trade.resp[x]); return w.length ? w : [k.trade.by]; }
      return [curName(s)];
    }

    // what a corner is worth to a bot: the dice odds of its tiles, new resources, a harbour
    function vValue(k, n, v) {
      const own = {}; k.bld.forEach((b, x) => { if (b && b.o === n) VX[x].h.forEach(h => { own[k.tiles[h].t] = 1; }); });
      let val = 0;
      VX[v].h.forEach(h => { const t = k.tiles[h]; if (t.t === 'dam') return; val += pips(t.n) * (h === k.robber ? 0.3 : 1); if (!own[t.t]) val += 1.2; });
      if (k.ports.some(p => ED[p.e].a === v || ED[p.e].b === v)) val += 0.8;
      return val + Math.random() * 0.3;
    }
    const best = (list, f) => { let b = null, bv = -1e9; list.forEach(x => { const v = f(x); if (v > bv) { bv = v; b = x; } }); return b; };
    function roadScore(k, n, e) {
      const ed = ED[e]; let sc = 0;
      [ed.a, ed.b].forEach(x => {
        if (vFree(k, x)) sc = Math.max(sc, vValue(k, n, x) + 1);
        VX[x].n.forEach(y => { if (vFree(k, y)) sc = Math.max(sc, vValue(k, n, y) * 0.7); });
      });
      return sc + Math.random();
    }
    function botTarget(k, n) {
      if (left(k, n, 'town') > 0 && legalTown(k, n).length) return 'town';
      if (left(k, n, 'lang') > 0 && legalLang(k, n, false).length) return 'lang';
      if (left(k, n, 'kenh') > 0 && legalKenh(k, n).length && left(k, n, 'lang') > 0) return 'kenh';
      if (k.deck.length) return 'card';
      return null;
    }
    const missing = (h, c) => RES.filter(r => (c[r] || 0) > h[r]);
    function botMove(s, name) {
      const k = s.kh; if (!k || s.phase !== 'play' || k.beat) return null;
      const st = k.stage, h = k.hands[name];
      if (!h) return null;
      if (st === 'discard') {
        const need = k.discard[name]; if (!need) return null;
        const c = zero(), hh = Object.assign({}, h);
        for (let i = 0; i < need; i++) { const r = best(RES.filter(x => hh[x] > 0), x => hh[x] + Math.random() * 0.1); hh[r]--; c[r]++; }
        return { type: 'discard', cards: c };
      }
      if (k.trade && k.trade.by !== name) {
        const t = k.trade; if (t.resp[name]) return null;
        const aim = COST[botTarget(k, name) || 'card'] || {};
        const helps = RES.some(r => t.give[r] && h[r] < (aim[r] || 1)), hurts = RES.some(r => t.want[r] && h[r] - t.want[r] < (aim[r] || 0));
        const lead = points(k, t.by, false) >= k.target - 2;
        return { type: 'answer', yes: has(h, t.want) && helps && !hurts && !lead && Math.random() < 0.75 };
      }
      if (curName(s) !== name) return null;
      if (st === 'setup') {
        if (k.setupWant === 'lang') return { type: 'build', what: 'lang', at: best(legalLang(k, name, true), v => vValue(k, name, v)) };
        return { type: 'build', what: 'kenh', at: best(legalKenh(k, name, k.setupV), e => roadScore(k, name, e)) };
      }
      const playable = c => !k.playedDev && !k.trade && k.dev[name].some(d => d.k === c && d.born !== k.turnNo);
      if (st === 'roll') {
        const hurt = HEX[k.robber].v.some(v => k.bld[v] && k.bld[v].o === name);
        if (playable('danquan') && (hurt || k.army[name] >= 2 && k.mightiest !== name)) return { type: 'play', k: 'danquan' };
        return { type: 'roll' };
      }
      if (st === 'robber') {
        const opp = k.order.filter(x => x !== name);
        const hexes = HEX.map((_, i) => i).filter(i => i !== k.robber);
        return { type: 'robber', h: best(hexes, i => {
          let v = 0; HEX[i].v.forEach(x => { const b = k.bld[x]; if (!b) return; if (b.o === name) v -= 20; else if (opp.indexOf(b.o) >= 0) v += (b.k === 'town' ? 2 : 1) * (1 + points(k, b.o, false) / 4) * pips(k.tiles[i].n); });
          return v + Math.random() * 0.5;
        }) };
      }
      if (st === 'steal') return { type: 'steal', from: best(victims(s, k.robber), x => sum(k.hands[x]) + Math.random()) };
      if (st === 'roads') { const l = legalKenh(k, name); return l.length ? { type: 'build', what: 'kenh', at: best(l, e => roadScore(k, name, e)) } : { type: 'skip' }; }
      if (st !== 'main') return null;
      if (k.trade) { // my own offer: take the first who agreed, or give up once everyone answered
        const yes = k.order.filter(x => k.trade.resp[x] === 'yes');
        if (yes.length) return { type: 'deal', with: yes[0] };
        return needed(s).indexOf(name) >= 0 ? { type: 'cancel' } : null;
      }
      const target = botTarget(k, name);
      // cards first
      if (playable('danquan') && HEX[k.robber].v.some(v => k.bld[v] && k.bld[v].o === name)) return { type: 'play', k: 'danquan' };
      if (playable('daokenh') && left(k, name, 'kenh') >= 1 && legalKenh(k, name).length) return { type: 'play', k: 'daokenh' };
      if (playable('duocmua')) {
        const m = []; const c = COST[target || 'lang'];
        RES.forEach(r => { for (let i = h[r]; i < (c[r] || 0); i++) m.push(r); });
        const pick = m.concat(['da', 'lua', 'go']).filter(r => k.bank[r] > 0).slice(0, 2);
        if (pick.length === 2 && (pick[0] !== pick[1] || k.bank[pick[0]] >= 2)) return { type: 'play', k: 'duocmua', res: pick };
      }
      if (playable('docquyen')) { const tot = x => k.order.reduce((t, y) => t + (y === name ? 0 : k.hands[y][x]), 0), r = best(RES, tot); if (tot(r) >= 3) return { type: 'play', k: 'docquyen', res: r }; }
      if (playable('danquan') && Math.random() < 0.3) return { type: 'play', k: 'danquan' };
      // build what we can
      if (has(h, COST.town) && left(k, name, 'town') > 0 && legalTown(k, name).length) return { type: 'build', what: 'town', at: best(legalTown(k, name), v => vValue(k, name, v)) };
      if (has(h, COST.lang) && left(k, name, 'lang') > 0 && legalLang(k, name, false).length) return { type: 'build', what: 'lang', at: best(legalLang(k, name, false), v => vValue(k, name, v)) };
      if (has(h, COST.kenh) && target === 'kenh') return { type: 'build', what: 'kenh', at: best(legalKenh(k, name), e => roadScore(k, name, e)) };
      if (has(h, COST.card) && k.deck.length && (target === 'card' || Math.random() < 0.25)) return { type: 'buy' };
      // trade towards the target: the bank first, then one offer to the table
      if (target && k.botTrades < 4) {
        const c = COST[target], r = rates(k, name), miss = missing(h, c);
        if (miss.length) {
          const spare = RES.filter(x => h[x] - (c[x] || 0) >= r[x] && miss.indexOf(x) < 0);
          const get = miss.find(x => k.bank[x] > 0);
          if (spare.length && get) { k.botTrades++; return { type: 'bank', give: best(spare, x => h[x] - (c[x] || 0)), get }; }
          const extra = RES.filter(x => h[x] - (c[x] || 0) >= 1 && miss.indexOf(x) < 0);
          if (!k.botOffered && extra.length && Math.random() < 0.5) {
            k.botOffered = true;
            const g = zero(), w = zero(); g[best(extra, x => h[x] - (c[x] || 0))] = 1; w[miss[0]] = 1;
            return { type: 'offer', give: g, want: w };
          }
        }
      }
      if (has(h, COST.kenh) && left(k, name, 'kenh') > 0 && legalKenh(k, name).length && sum(h) > 7) return { type: 'build', what: 'kenh', at: best(legalKenh(k, name), e => roadScore(k, name, e)) };
      return { type: 'end' };
    }

    function kick(s, name) {
      const k = s.kh, p = byName(s, name);
      if (s.phase !== 'play' || !p || !k) return 'Cannot remove';
      const wasTurn = curName(s) === name, i = k.order.indexOf(name);
      s.players = s.players.filter(q => q !== p);
      log(s, '🚪 ' + name + ' rời ván');
      if (i < 0) return null;
      delete k.discard[name];
      if (k.beat && k.beat.k === 'win' && k.beat.who === name) k.beat = null;
      if (k.trade) { if (k.trade.by === name) { k.trade = null; if (k.beat && k.beat.k === 'trade') k.beat = null; } else delete k.trade.resp[name]; }
      k.discardWho = k.discardWho.filter(x => x !== name);
      k.order.splice(i, 1);
      if (k.order.length < 2) { finish(s, k.order[0] || null, 'empty'); return null; }
      if (k.stage === 'setup') { k.setupStep = Math.min(k.setupStep, 2 * k.order.length - 1); k.setupWant = 'lang'; k.setupV = null; clock(s, Date.now()); return null; }
      if (i < k.turn) k.turn--;
      if (wasTurn) { k.turn = (k.turn - 1 + k.order.length) % k.order.length; nextTurn(s, Date.now()); }
      else { k.turn = k.turn % k.order.length; if (k.stage === 'discard' && !k.beat && !Object.keys(k.discard).length) discardsDone(s, Date.now()); closeIfDone(s, Date.now()); }
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const k = s.kh, o = opts(s), over = s.phase === 'over';
      if (!k) return { gameId: 'khanhoang', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o, players: [], events: [], log: [], notices: [] };
      const me = name && k.order.indexOf(name) >= 0 ? name : null;
      const cn = over ? null : curName(s), myTurn = !!me && cn === me;
      const st = k.stage;
      const can = {};
      if (myTurn && !k.beat) {
        if (st === 'setup') { if (k.setupWant === 'lang') can.lang = legalLang(k, me, true); else can.kenh = legalKenh(k, me, k.setupV); }
        if (st === 'main' && !k.trade) {
          can.lang = left(k, me, 'lang') > 0 ? legalLang(k, me, false) : [];
          can.kenh = left(k, me, 'kenh') > 0 ? legalKenh(k, me) : [];
          can.town = left(k, me, 'town') > 0 ? legalTown(k, me) : [];
        }
        if (st === 'roads') can.kenh = legalKenh(k, me);
        if (st === 'robber') can.robber = HEX.map((_, i) => i).filter(i => i !== k.robber);
        if (st === 'steal') can.steal = victims(s, k.robber);
      }
      const hand = me ? Object.assign({}, k.hands[me]) : null;
      const afford = me ? { kenh: has(hand, COST.kenh), lang: has(hand, COST.lang), town: has(hand, COST.town), card: has(hand, COST.card) && k.deck.length > 0 } : {};
      const players = k.order.map(n => ({
        name: n, alive: true, place: (byName(s, n) || {}).place || null, chips: 0, color: k.color[n],
        pts: over ? points(k, n, true) : points(k, n, false), cards: sum(k.hands[n]), dev: k.dev[n].length, army: k.army[n], road: k.roadLen[n],
        lang: count(k, n, 'lang'), town: count(k, n, 'town'), kenh: count(k, n, 'kenh'),
        longest: k.longest === n, mightiest: k.mightiest === n, discard: k.discard[n] || 0
      }));
      // events: a stolen card is seen only by the thief and the robbed; a bought card only by its buyer
      const evs = s.events.map(e => (e.type === 'steal' && e.res && name !== e.who && name !== e.from ? Object.assign({}, e, { res: null })
        : e.type === 'buy' && name !== e.who && !over ? Object.assign({}, e, { k: null }) : e));
      const tr = k.trade ? { by: k.trade.by, give: Object.assign({}, k.trade.give), want: Object.assign({}, k.trade.want), resp: Object.assign({}, k.trade.resp), canYes: !!me && me !== k.trade.by && has(k.hands[me], k.trade.want), ms: k.trade.deadline ? Math.max(0, k.trade.deadline - now) : null } : null;
      return {
        gameId: 'khanhoang', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players, order: k.order.slice(), color: Object.assign({}, k.color), target: k.target,
        stage: st, cur: cn, myTurn, turnNo: k.turnNo, setupStep: k.setupStep, setupWant: k.setupWant, setupV: k.setupV, setupRound: k.setupStep < k.order.length ? 1 : 2,
        tiles: k.tiles.map(t => ({ t: t.t, n: t.n })), ports: k.ports.map(p => ({ e: p.e, t: p.t })), robber: k.robber,
        bld: k.bld.map(b => (b ? { o: b.o, k: b.k } : null)), road: k.road.slice(),
        dice: k.dice, rolled: k.rolled, free: k.free, after: k.after,
        hand, afford, rates: me ? rates(k, me) : null, myPts: me ? points(k, me, true) : null,
        dev: me ? k.dev[me].map(d => ({ k: d.k, ok: d.k !== 'diem' && d.born !== k.turnNo && !k.playedDev && (st === 'roll' || st === 'main') && myTurn && !k.trade, fresh: d.born === k.turnNo })) : [],
        playedDev: k.playedDev, deck: k.deck.length, bank: Object.assign({}, k.bank),
        mustDiscard: me ? (k.discard[me] || 0) : 0, discardWait: Object.keys(k.discard), discardWho: st === 'discard' ? k.discardWho.slice() : [],
        beat: k.beat ? k.beat.k : null, beatWho: k.beat && k.beat.who || null, beatMs: k.beat ? Math.max(0, k.beat.at - now) : null,
        endAgo: over && k.endAt ? Math.max(0, now - k.endAt) : null,
        trade: tr, can, longest: k.longest, mightiest: k.mightiest,
        ms: k.deadline ? Math.max(0, k.deadline - now) : null,
        msTotal: st === 'discard' ? DISCARD_MS : o.turnSec * 1000,
        win: k.win, why: k.why, final: over ? k.final : null, tl: over ? k.tl.slice() : [],
        finalDev: over ? (() => { const d = {}; k.order.forEach(n => { d[n] = k.dev[n].map(x => x.k); }); return d; })() : null,
        inGame: !!me, canEnd: !!(me && (me === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: evs, winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, RES, RN, TILE, COST, CN, CARDS, SUPPLY, HEX, VX, ED, COLORS, TRADE_MS, DONE_MS, WIN_MS,
      start, again, act, tick, due, needed, botMove, kick, view,
      _t: { points, roadLength, rates, legalLang, legalKenh, victims, produce, roll, curName } };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.KhanHoang = make(root.Engine);
})(this);
