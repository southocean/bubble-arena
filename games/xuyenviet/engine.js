/* Xuyên Việt: route building with coloured train cards and destination tickets on an original map of Vietnam
   (plus Viêng Chăn and Phnôm Pênh as border cities). Pure state machine on the room (s.xv).
   Stages: tickets (everyone gets 3 vé, keeps at least 2, all at once) → play (one action per turn: rút 2 thẻ toa,
   chiếm 1 chặng, or rút 3 vé and keep at least 1) → end (a player ends a turn with ≤ 2 toa: everyone, them included,
   gets one last turn). Scoring: chặng 1/2/3/4/5/6 → 1/2/4/7/10/15, finished vé +, unfinished −, Đường Dài Nhất +10.
   Double routes: one side only with 2–3 players; never both sides for one player.
   Browser: window.XuyenViet = make(window.Engine). Node: require(...)(E). */
(function (root) {
  'use strict';

  /* ---------- the map: real latitude/longitude, projected; a few crowded cities nudged apart ---------- */
  const LON0 = 102.0, LAT0 = 23.6, KX = 28.8, KY = 30;       // 1° lat = 30 units, 1° lon = 30·cos(16°)
  const W = 360, H = 456;                                       // the map's viewBox
  const proj = (lat, lon) => [+((lon - LON0) * KX).toFixed(1), +((LAT0 - lat) * KY).toFixed(1)];
  // id, name, lat, lon, [nudge x, y], label side (r/l/t/b)
  const CITY_LIST = [
    ['laocai', 'Lào Cai', 22.48, 103.97, [0, 0], 'l'], ['hagiang', 'Hà Giang', 22.82, 104.98, [0, 0], 't'],
    ['caobang', 'Cao Bằng', 22.67, 106.26, [0, 0], 'r'], ['langson', 'Lạng Sơn', 21.85, 106.76, [0, 0], 'r'],
    ['dienbien', 'Điện Biên', 21.39, 103.02, [0, 0], 'b'], ['sonla', 'Sơn La', 21.33, 103.91, [0, 0], 'b'],
    ['thainguyen', 'Thái Nguyên', 21.59, 105.85, [3, -4], 'l'], ['hanoi', 'Hà Nội', 21.03, 105.85, [0, 0], 'l'],
    ['haiphong', 'Hải Phòng', 20.86, 106.68, [1, 3], 'r'], ['halong', 'Hạ Long', 20.95, 107.08, [10, -7], 'r'],
    ['namdinh', 'Nam Định', 20.42, 106.17, [8, 9], 'r'], ['ninhbinh', 'Ninh Bình', 20.25, 105.97, [-6, -2], 'l'],
    ['thanhhoa', 'Thanh Hóa', 19.81, 105.78, [-3, 6], 'l'], ['vinh', 'Vinh', 18.68, 105.68, [0, 0], 'l'],
    ['donghoi', 'Đồng Hới', 17.47, 106.62, [0, 0], 'l'], ['hue', 'Huế', 16.46, 107.59, [0, 0], 'l'],
    ['danang', 'Đà Nẵng', 16.05, 108.20, [-2, -2], 't'], ['hoian', 'Hội An', 15.88, 108.33, [2, 10], 'r'],
    ['quangngai', 'Quảng Ngãi', 15.12, 108.80, [-1, 8], 'r'], ['quynhon', 'Quy Nhơn', 13.78, 109.22, [-3, 0], 'r'],
    ['kontum', 'Kon Tum', 14.35, 108.00, [-5, -5], 'l'], ['pleiku', 'Pleiku', 13.98, 108.00, [1, 3], 'l'],
    ['bmt', 'Buôn Ma Thuột', 12.67, 108.04, [0, 0], 'l'], ['nhatrang', 'Nha Trang', 12.24, 109.19, [-3, 0], 'r'],
    ['dalat', 'Đà Lạt', 11.94, 108.44, [0, 0], 'b'], ['phanthiet', 'Phan Thiết', 10.93, 108.10, [-2, -2], 'r'],
    ['vungtau', 'Vũng Tàu', 10.35, 107.08, [0, 0], 'b'], ['hcm', 'TP.HCM', 10.78, 106.70, [-2, 0], 't'],
    ['tayninh', 'Tây Ninh', 11.31, 106.10, [0, 0], 'l'], ['cantho', 'Cần Thơ', 10.03, 105.78, [0, 0], 'b'],
    ['rachgia', 'Rạch Giá', 10.01, 105.08, [0, 0], 'l'], ['camau', 'Cà Mau', 9.18, 105.15, [0, 0], 'l'],
    ['vientiane', 'Viêng Chăn', 17.97, 102.61, [0, 0], 'b'], ['phnompenh', 'Phnôm Pênh', 11.56, 104.92, [0, 0], 'l']
  ];
  const CITIES = {};
  CITY_LIST.forEach(c => { const p = proj(c[2], c[3]); CITIES[c[0]] = { id: c[0], name: c[1], lat: c[2], lon: c[3], x: +(p[0] + c[4][0]).toFixed(1), y: +(p[1] + c[4][1]).toFixed(1), side: c[5], abroad: c[0] === 'vientiane' || c[0] === 'phnompenh' }; });

  // the colours: 8 card colours, xam = any one colour (grey routes), loco = Đầu Máy (wild)
  const COLORS = ['do', 'cam', 'vang', 'luc', 'lam', 'tim', 'trang', 'den'];
  const CNAME = { do: 'Đỏ', cam: 'Cam', vang: 'Vàng', luc: 'Xanh lá', lam: 'Xanh dương', tim: 'Tím', trang: 'Trắng', den: 'Đen', xam: 'Xám', loco: 'Đầu Máy' };
  // [a, b, length, colour or [colour, colour] for a double route, bend (units; + bulges right of a→b)]
  const ROUTE_LIST = [
    ['laocai', 'hagiang', 2, 'tim'], ['hagiang', 'caobang', 3, 'cam'], ['caobang', 'langson', 2, 'luc'],
    ['laocai', 'sonla', 2, 'xam'], ['laocai', 'dienbien', 2, 'do'], ['dienbien', 'sonla', 2, 'vang'],
    ['sonla', 'hanoi', 3, 'lam'], ['laocai', 'hanoi', 4, 'trang', 6], ['hagiang', 'thainguyen', 3, 'den'],
    ['caobang', 'thainguyen', 2, 'xam'], ['langson', 'hanoi', 2, 'tim'], ['thainguyen', 'hanoi', 1, 'xam'],
    ['langson', 'thainguyen', 1, 'cam'], ['langson', 'halong', 2, 'lam'], ['hanoi', 'haiphong', 2, 'luc'],
    ['haiphong', 'halong', 1, 'xam'], ['hanoi', 'ninhbinh', 2, ['do', 'den']], ['haiphong', 'namdinh', 1, 'xam'],
    ['namdinh', 'ninhbinh', 1, 'xam'], ['hanoi', 'namdinh', 2, 'cam'], ['ninhbinh', 'thanhhoa', 2, ['lam', 'vang']],
    ['namdinh', 'thanhhoa', 2, 'tim'], ['sonla', 'thanhhoa', 4, 'luc', 16], ['dienbien', 'vientiane', 5, 'trang'],
    ['vinh', 'vientiane', 4, 'den'], ['thanhhoa', 'vinh', 2, ['cam', 'trang']], ['vinh', 'donghoi', 3, ['vang', 'tim']],
    ['donghoi', 'hue', 2, ['den', 'lam']], ['hue', 'danang', 1, ['xam', 'xam']], ['danang', 'hoian', 1, 'xam'],
    ['hoian', 'quangngai', 1, 'cam'], ['danang', 'quangngai', 2, ['do', 'trang'], -9], ['quangngai', 'quynhon', 2, ['luc', 'cam']],
    ['quynhon', 'nhatrang', 3, ['den', 'vang']], ['nhatrang', 'phanthiet', 3, ['lam', 'do'], -5], ['phanthiet', 'hcm', 3, ['tim', 'luc']],
    ['hcm', 'vungtau', 1, 'xam'], ['phanthiet', 'vungtau', 2, 'cam'], ['hcm', 'tayninh', 1, 'xam'],
    ['hcm', 'cantho', 2, ['vang', 'den']], ['cantho', 'rachgia', 1, 'xam'], ['cantho', 'camau', 2, 'trang'],
    ['rachgia', 'camau', 2, 'lam'], ['rachgia', 'phnompenh', 3, 'luc'], ['cantho', 'phnompenh', 3, 'tim'],
    ['tayninh', 'phnompenh', 2, 'do'], ['tayninh', 'bmt', 4, 'vang'], ['hcm', 'dalat', 3, 'do'],
    ['phanthiet', 'dalat', 2, 'den'], ['dalat', 'nhatrang', 2, 'vang'], ['dalat', 'bmt', 2, 'xam'],
    ['bmt', 'nhatrang', 2, 'tim'], ['bmt', 'pleiku', 2, 'trang'], ['pleiku', 'kontum', 1, 'xam'],
    ['pleiku', 'quynhon', 2, 'do'], ['kontum', 'quangngai', 2, 'lam'], ['kontum', 'danang', 3, 'vang', 4],
    ['kontum', 'vientiane', 6, 'den', 14], ['phnompenh', 'pleiku', 5, 'cam'], ['donghoi', 'vientiane', 5, 'vang'],
    ['cantho', 'vungtau', 2, 'tim'], ['hue', 'kontum', 3, 'xam', 8], ['sonla', 'vinh', 4, 'xam', 10]
  ];
  const ROUTES = [];   // one entry per side: {id, a, b, len, color, twin (the other side's id) or null, k (offset side), bend}
  ROUTE_LIST.forEach((r, i) => {
    const base = 'r' + (i + 1);
    if (Array.isArray(r[3])) {
      ROUTES.push({ id: base + 'a', a: r[0], b: r[1], len: r[2], color: r[3][0], twin: base + 'b', k: -1, bend: r[4] || 0 });
      ROUTES.push({ id: base + 'b', a: r[0], b: r[1], len: r[2], color: r[3][1], twin: base + 'a', k: 1, bend: r[4] || 0 });
    } else ROUTES.push({ id: base, a: r[0], b: r[1], len: r[2], color: r[3], twin: null, k: 0, bend: r[4] || 0 });
  });
  const RT = {}; ROUTES.forEach(r => { RT[r.id] = r; });
  const PTS = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 10, 6: 15 };

  // the shortest way between two cities (route lengths; cost(r) can close a route with null)
  function dist(a, b, cost) {
    const d = {}, done = {}; Object.keys(CITIES).forEach(c => { d[c] = Infinity; }); d[a] = 0;
    for (;;) {
      let u = null; Object.keys(d).forEach(c => { if (!done[c] && d[c] < Infinity && (u === null || d[c] < d[u])) u = c; });
      if (u === null || u === b) break;
      done[u] = 1;
      ROUTES.forEach(r => {
        if (r.a !== u && r.b !== u) return;
        const w = cost ? cost(r) : r.len; if (w == null) return;
        const v = r.a === u ? r.b : r.a; if (d[u] + w < d[v]) d[v] = d[u] + w;
      });
    }
    return d[b];
  }
  // destination tickets: the points follow the shortest way (long ones a little cheaper per car); three from the brief fixed
  const TICKET_LIST = [
    ['hanoi', 'hcm', 20], ['laocai', 'camau', 22], ['dalat', 'hue', 9], ['hanoi', 'hue'], ['hanoi', 'danang'], ['haiphong', 'nhatrang'],
    ['halong', 'vungtau'], ['caobang', 'vinh'], ['langson', 'ninhbinh'], ['dienbien', 'haiphong'], ['sonla', 'thanhhoa'], ['hagiang', 'halong'],
    ['laocai', 'thainguyen'], ['vientiane', 'hanoi'], ['vientiane', 'danang'], ['vientiane', 'phnompenh'], ['phnompenh', 'hue'], ['phnompenh', 'nhatrang'],
    ['phnompenh', 'camau'], ['cantho', 'dalat'], ['rachgia', 'bmt'], ['camau', 'quynhon'], ['tayninh', 'pleiku'], ['vungtau', 'kontum'],
    ['phanthiet', 'quangngai'], ['nhatrang', 'donghoi'], ['quynhon', 'vinh'], ['hoian', 'hcm'], ['hue', 'cantho'], ['donghoi', 'dalat'],
    ['thanhhoa', 'pleiku'], ['ninhbinh', 'hoian'], ['namdinh', 'bmt'], ['thainguyen', 'donghoi'], ['dienbien', 'vientiane'], ['sonla', 'danang']
  ];
  const TICKETS = TICKET_LIST.map((t, i) => {
    const d = dist(t[0], t[1]);
    return { id: 't' + (i + 1), a: t[0], b: t[1], len: d, pts: t[2] || (d <= 12 ? d : Math.round(12 + (d - 12) * 0.7)) };
  });
  const TK = {}; TICKETS.forEach(t => { TK[t.id] = t; });

  function make(E) {
    const DEFAULTS = { cars: 40, turnSec: 0 };
    const OPTS_OK = { cars: [30, 40, 45], turnSec: [0, 45, 60, 90] };
    const START_MS = 90000;           // the first ticket choice, when the table plays with a clock
    const SEAT_COLORS = ['#ff4fa3', '#22d3ee', '#b6f03c', '#b0703c', '#e9d5ff'];   // outside the route palette: an owned route never reads as a free one
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 40) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.xvOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const cur = s => s.xv.order[s.xv.turn];
    const total = h => COLORS.reduce((a, c) => a + h[c], 0) + h.loco;
    const emptyHand = () => { const h = { loco: 0 }; COLORS.forEach(c => { h[c] = 0; }); return h; };
    const rname = r => CITIES[r.a].name + ' – ' + CITIES[r.b].name;

    /* ---------- the deck ---------- */
    function newDeck() { const d = []; COLORS.forEach(c => { for (let i = 0; i < 12; i++) d.push(c); }); for (let i = 0; i < 14; i++) d.push('loco'); return shuffle(d); }
    function pull(s) {
      const x = s.xv;
      if (!x.deck.length && x.discard.length) { x.deck = shuffle(x.discard); x.discard = []; }
      return x.deck.length ? x.deck.pop() : null;
    }
    // fill the five face-up cards; three Đầu Máy face up → the row is thrown away and dealt again (a few times at most)
    function fillRow(s) {
      const x = s.xv;
      for (let tries = 0; tries < 4; tries++) {
        for (let i = 0; i < 5; i++) if (!x.row[i]) x.row[i] = pull(s);
        const locos = x.row.filter(c => c === 'loco').length, rest = x.deck.length + x.discard.length;
        if (locos < 3 || rest < 3) return;
        const old = x.row.slice(); x.row.forEach(c => { if (c) x.discard.push(c); }); x.row = [null, null, null, null, null];
        log(s, '🔄 3 Đầu Máy lật ngửa: chia lại hàng thẻ'); ev(s, { type: 'reshuffle', old });
      }
    }

    /* ---------- who owns what ---------- */
    const mine = (s, n) => ROUTES.filter(r => s.xv.owner[r.id] === n);
    // can this player claim this side? (free; twin not theirs; with 2–3 players a double route takes one side only)
    function sideOpen(s, n, r) {
      const x = s.xv;
      if (x.owner[r.id]) return 'Chặng này đã có người chiếm';
      if (r.twin && x.owner[r.twin]) {
        if (x.owner[r.twin] === n) return 'Bạn đã chiếm chặng song song';
        if (x.order.length <= 3) return 'Bàn 2–3 người: chặng đôi chỉ dùng một bên';
      }
      return null;
    }
    // every way to pay a route: {color, n, loco}; all Đầu Máy has color null
    function payOptions(h, r) {
      const out = [], seen = {}, cols = r.color === 'xam' ? COLORS : [r.color];
      cols.forEach(c => {
        for (let l = 0; l <= Math.min(h.loco, r.len); l++) {
          const n = r.len - l; if (n > (h[c] || 0)) continue;
          const o = n ? { color: c, n, loco: l } : { color: null, n: 0, loco: l }, k = o.color + ':' + l;
          if (!seen[k]) { seen[k] = 1; out.push(o); }
        }
      });
      return out;
    }
    // the cheapest way: as few Đầu Máy as possible; grey routes use the colour you hold most of
    function bestPay(h, r) {
      const ops = payOptions(h, r); if (!ops.length) return null;
      ops.sort((a, b) => a.loco - b.loco || (h[b.color] || 0) - (h[a.color] || 0));
      return ops[0];
    }
    function connected(s, n, a, b) {
      const adj = {}; mine(s, n).forEach(r => { (adj[r.a] = adj[r.a] || []).push(r.b); (adj[r.b] = adj[r.b] || []).push(r.a); });
      const seen = { [a]: 1 }, q = [a];
      while (q.length) { const u = q.shift(); if (u === b) return true; (adj[u] || []).forEach(v => { if (!seen[v]) { seen[v] = 1; q.push(v); } }); }
      return false;
    }
    // what the rest of a ticket costs this player: own routes free, others' routes closed (extra: pretend claims)
    function need(s, n, t, extra) {
      const x = s.xv, own = id => (extra && extra[id]) || x.owner[id];
      return dist(t.a, t.b, r => {
        const o = own(r.id);
        if (o === n) return 0;
        if (o) return null;
        if (r.twin) { const ot = own(r.twin); if (ot === n || (ot && x.order.length <= 3)) return null; }
        return r.len;
      });
    }
    // the longest unbroken line of a player's routes (each route once)
    function longest(s, n) {
      const es = mine(s, n), adj = {};
      es.forEach((r, i) => { (adj[r.a] = adj[r.a] || []).push(i); (adj[r.b] = adj[r.b] || []).push(i); });
      let best = 0; const used = es.map(() => false);
      function go(u, len) {
        if (len > best) best = len;
        (adj[u] || []).forEach(i => { if (used[i]) return; used[i] = true; go(es[i].a === u ? es[i].b : es[i].a, len + es[i].len); used[i] = false; });
      }
      Object.keys(adj).forEach(u => go(u, 0));
      return best;
    }

    /* ---------- start ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 2) return 'Cần ít nhất 2 người';
      if (names.length > 5) return 'Xuyên Việt dành cho 2–5 người';
      const o = opts(s);
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [] }));
      const x = s.xv = {
        stage: 'tickets', order: names.slice(), turn: rnd(names.length), turnNo: 0, drew: 0, drewRow: [],
        deck: newDeck(), discard: [], row: [null, null, null, null, null], tdeck: shuffle(TICKETS.map(t => t.id)),
        hands: {}, tickets: {}, offer: {}, minKeep: {}, cars: {}, score: {}, color: {}, done: {}, owner: {},
        last: null, passes: 0, hist: [], deadline: o.turnSec ? Date.now() + START_MS : null, final: null, carsStart: o.cars
      };
      names.forEach((n, i) => {
        x.hands[n] = emptyHand(); for (let k = 0; k < 4; k++) x.hands[n][x.deck.pop()]++;
        x.tickets[n] = []; x.offer[n] = x.tdeck.splice(0, 3); x.minKeep[n] = 2;
        x.cars[n] = o.cars; x.score[n] = 0; x.color[n] = SEAT_COLORS[i % SEAT_COLORS.length]; x.done[n] = {};
      });
      fillRow(s);
      log(s, '🚂 Xuyên Việt · ' + names.length + ' người · mỗi người ' + o.cars + ' toa');
      ev(s, { type: 'deal' });
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.xv = null; return E.again(s); }

    /* ---------- turns ---------- */
    const canDraw = s => s.xv.deck.length + s.xv.discard.length > 0 || s.xv.row.some(c => c);
    const canClaimAny = (s, n) => ROUTES.some(r => r.len <= s.xv.cars[n] && !sideOpen(s, n, r) && payOptions(s.xv.hands[n], r).length);
    const canAnything = (s, n) => canDraw(s) || canClaimAny(s, n) || s.xv.tdeck.length > 0;
    function startTurn(s, now) {
      const x = s.xv, o = opts(s);
      x.drew = 0; x.drewRow = []; x.turnNo++;
      x.deadline = o.turnSec ? now + o.turnSec * 1000 : null;
      ev(s, { type: 'turn', who: cur(s), last: x.last ? x.last.left : null });
      // nothing at all to do: the turn passes by itself (a whole table stuck ends the game)
      if (!canAnything(s, cur(s))) {
        x.passes++; log(s, '⏭ ' + cur(s) + ' không còn nước đi');
        if (x.passes >= x.order.length) { finish(s, 'stuck'); return; }
        endTurn(s, now, true);
      }
    }
    function endTurn(s, now, passed) {
      const x = s.xv, n = cur(s);
      if (!passed) x.passes = 0;
      if (x.last) { x.last.left--; if (x.last.left <= 0) { finish(s, 'cars'); return; } }
      else if (x.cars[n] <= 2) {
        x.last = { by: n, left: x.order.length };
        log(s, '🏁 ' + n + ' còn ' + x.cars[n] + ' toa');
        ev(s, { type: 'last', who: n, cars: x.cars[n] });
        x.hist.push({ k: 'last', who: n, turn: x.turnNo, cars: x.cars[n] });
      }
      if (x.passes >= x.order.length) { finish(s, 'stuck'); return; }
      x.turn = (x.turn + 1) % x.order.length;
      startTurn(s, now);
    }

    function drawCard(s, n, from, now) {
      const x = s.xv;
      let c;
      if (from === 'deck') {
        c = pull(s); if (!c) return 'Hết thẻ trong chồng';
      } else {
        const i = Math.floor(+from);
        if (!(i >= 0 && i < 5) || !x.row[i]) return 'Chọn một thẻ ngửa';
        if (x.row[i] === 'loco' && x.drew) return 'Lá thứ hai không được lấy Đầu Máy ngửa';
        c = x.row[i]; x.row[i] = null; fillRow(s);
      }
      x.hands[n][c]++;
      const wild = from !== 'deck' && c === 'loco';
      ev(s, { type: 'draw', who: n, from: from === 'deck' ? 'deck' : +from, c, k: x.drew + 1, wild });
      x.drew++;
      if (from !== 'deck') x.drewRow.push(c);
      if (wild || x.drew >= 2) { log(s, '🃏 ' + drawLine(n, x.drewRow, x.drew)); endTurn(s, now); return null; }
      // nothing left to take as the second card: the turn ends
      if (!x.deck.length && !x.discard.length && !x.row.some(k => k && k !== 'loco')) { log(s, '🃏 ' + drawLine(n, x.drewRow, x.drew)); endTurn(s, now); }
      return null;
    }
    // the feed line for a draw: face-up cards by colour (public), deck cards only counted ("Mít lấy 1 Vàng ngửa, 1 lá úp")
    function drawLine(n, up, total) {
      const down = total - up.length;
      if (!up.length) return n + ' rút ' + down + ' lá úp';
      const same = up.length === 2 && up[0] === up[1];
      const face = same ? '2 ' + CNAME[up[0]] + ' ngửa' : up.length === 1 ? '1 ' + CNAME[up[0]] + ' ngửa' : '2 lá ngửa: ' + up.map(k => CNAME[k]).join(', ');
      return n + ' lấy ' + face + (down ? ', ' + down + ' lá úp' : '');
    }
    function claim(s, n, rid, pay, now) {
      const x = s.xv, r = RT[rid];
      if (!r) return 'Không có chặng này';
      const bad = sideOpen(s, n, r); if (bad) return bad;
      if (x.cars[n] < r.len) return 'Không đủ toa (còn ' + x.cars[n] + ')';
      const h = x.hands[n];
      const p = pay && typeof pay === 'object' ? { color: pay.color || null, n: Math.max(0, Math.floor(+pay.n || 0)), loco: Math.max(0, Math.floor(+pay.loco || 0)) } : bestPay(h, r);
      if (!p) return 'Không đủ thẻ ' + CNAME[r.color];
      if (p.n + p.loco !== r.len) return 'Phải trả đúng ' + r.len + ' thẻ';
      if (p.n && (COLORS.indexOf(p.color) < 0 || (r.color !== 'xam' && p.color !== r.color))) return 'Sai màu thẻ';
      if ((p.n && h[p.color] < p.n) || h.loco < p.loco) return 'Không đủ thẻ';
      if (!p.n) p.color = null;
      if (p.n) { h[p.color] -= p.n; for (let i = 0; i < p.n; i++) x.discard.push(p.color); }
      h.loco -= p.loco; for (let i = 0; i < p.loco; i++) x.discard.push('loco');
      // who loses their cheapest way to finish a ticket because of this claim (worked out before the route changes hands)
      const blocked = [];
      x.order.forEach(o => {
        if (o === n) return;
        x.tickets[o].forEach(id => { if (x.done[o][id]) return; const t = TK[id], before = need(s, o, t), after = need(s, o, t, { [r.id]: n }); if (before < Infinity && after > before) blocked.push({ who: o, id, cut: after === Infinity }); });
      });
      x.owner[r.id] = n; x.cars[n] -= r.len; x.score[n] += PTS[r.len];
      const fin = x.tickets[n].filter(id => !x.done[n][id] && connected(s, n, TK[id].a, TK[id].b));
      fin.forEach(id => { x.done[n][id] = x.turnNo; });
      log(s, '🚆 ' + n + ' chiếm ' + rname(r) + ' · +' + PTS[r.len]);
      ev(s, { type: 'claim', who: n, r: r.id, len: r.len, pts: PTS[r.len], pay: p, blocked: blocked.map(b => ({ who: b.who, id: b.id, cut: b.cut })), done: fin.slice(), cars: x.cars[n] });
      x.hist.push({ k: 'claim', who: n, r: r.id, len: r.len, pts: PTS[r.len], turn: x.turnNo, blocked, done: fin.slice() });
      endTurn(s, now);
      return null;
    }
    function drawTickets(s, n, now) {
      const x = s.xv;
      if (!x.tdeck.length) return 'Hết vé';
      x.offer[n] = x.tdeck.splice(0, 3); x.minKeep[n] = 1;
      const o = opts(s); x.deadline = o.turnSec ? now + o.turnSec * 1000 : null;
      log(s, '🎫 ' + n + ' rút ' + x.offer[n].length + ' vé');
      ev(s, { type: 'tickets', who: n, k: x.offer[n].length });
      return null;
    }
    function keep(s, n, ids, now) {
      const x = s.xv, off = x.offer[n];
      if (!off) return 'Không có vé để chọn';
      ids = (Array.isArray(ids) ? ids : []).filter((id, i, a) => off.indexOf(id) >= 0 && a.indexOf(id) === i);
      if (ids.length < Math.min(x.minKeep[n], off.length)) return 'Giữ ít nhất ' + x.minKeep[n] + ' vé';
      x.tickets[n] = x.tickets[n].concat(ids);
      off.filter(id => ids.indexOf(id) < 0).forEach(id => x.tdeck.push(id)); // the rest go under the pile
      x.offer[n] = null;
      ids.forEach(id => { if (connected(s, n, TK[id].a, TK[id].b)) x.done[n][id] = x.turnNo; });
      ev(s, { type: 'keep', who: n, k: ids.length, of: off.length, stage: x.stage });
      if (x.stage === 'tickets') {
        log(s, '🎫 ' + n + ' giữ ' + ids.length + ' vé');
        if (x.order.every(m => !x.offer[m])) { x.stage = 'play'; log(s, '▶ ' + cur(s) + ' đi trước'); ev(s, { type: 'go', who: cur(s) }); startTurn(s, now); }
        return null;
      }
      log(s, '🎫 ' + n + ' giữ ' + ids.length + '/' + off.length + ' vé');
      endTurn(s, now);
      return null;
    }

    /* ---------- the end ---------- */
    function finish(s, why) {
      const x = s.xv;
      x.stage = 'end'; x.deadline = null; x.why = why;
      const lens = {}; x.order.forEach(n => { lens[n] = longest(s, n); });
      const top = Math.max(0, ...x.order.map(n => lens[n]));
      const rows = x.order.map(n => {
        const ts = x.tickets[n].map(id => { const ok = connected(s, n, TK[id].a, TK[id].b); return { id, a: TK[id].a, b: TK[id].b, pts: TK[id].pts, ok }; });
        const tp = ts.reduce((a, t) => a + (t.ok ? t.pts : -t.pts), 0), bonus = top > 0 && lens[n] === top ? 10 : 0;
        return { name: n, color: x.color[n], route: x.score[n], routes: mine(s, n).length, tickets: ts, tix: tp, longest: lens[n], bonus, total: x.score[n] + tp + bonus, cars: x.cars[n] };
      });
      const won = r => r.tickets.filter(t => t.ok).length;
      const ord = rows.slice().sort((a, b) => b.total - a.total || won(b) - won(a) || b.longest - a.longest);
      ord.forEach((r, i) => { r.place = i && ord[i - 1].total === r.total && won(ord[i - 1]) === won(r) && ord[i - 1].longest === r.longest ? ord[i - 1].place : i + 1; });
      x.final = { rows: ord, longest: top, why };
      s.phase = 'over'; s.winner = ord[0].name;
      s.players.forEach(p => { const r = rows.find(q => q.name === p.name); p.place = r ? r.place : null; });
      log(s, '🏆 ' + ord.filter(r => r.place === 1).map(r => r.name).join(', ') + ' thắng với ' + ord[0].total + ' điểm');
      ev(s, { type: 'gameover', winner: s.winner, winners: ord.filter(r => r.place === 1).map(r => r.name) });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const x = s.xv, p = byName(s, name);
      if (!x || s.phase !== 'play') return 'Không có ván nào';
      if (!p) return 'Bạn không ở trong ván';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Chỉ chủ phòng kết thúc được'; finish(s, 'host'); return null; }
      if (msg.type === 'keep') return keep(s, name, msg.ids, now);
      if (x.stage === 'tickets') return 'Chọn vé trước đã';
      if (cur(s) !== name) return 'Chưa tới lượt bạn';
      if (x.offer[name]) return 'Chọn vé trước đã';
      if (msg.type === 'draw') return drawCard(s, name, msg.from, now);
      if (x.drew) return 'Rút thêm một thẻ nữa';
      if (msg.type === 'build') return claim(s, name, msg.r, msg.pay, now);
      if (msg.type === 'tickets') return drawTickets(s, name, now);
      if (msg.type === 'pass') { if (canAnything(s, name)) return 'Bạn vẫn còn nước đi'; x.passes++; endTurn(s, now, true); return null; }
      return 'Not a move';
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const x = s.xv;
      if (s.phase !== 'play' || !x || !x.deadline || now < x.deadline) return false;
      // the first choice ran out: keep the cheapest ones (the minimum), as a player in a hurry would
      if (x.stage === 'tickets') { x.order.slice().forEach(n => { if (s.xv && x.stage === 'tickets' && x.offer[n]) keep(s, n, x.offer[n].slice().sort((a, b) => TK[a].pts - TK[b].pts).slice(0, x.minKeep[n]), now); }); return true; }
      const n = cur(s);
      if (x.offer[n]) { keep(s, n, pickTickets(s, n), now); return true; }
      log(s, '⏰ ' + n + ' hết giờ: tự rút ' + (x.drew ? 'thêm 1' : '2') + ' thẻ');
      for (let k = 0; k < 2 && s.phase === 'play' && cur(s) === n && x.stage === 'play'; k++) {
        const from = x.deck.length + x.discard.length ? 'deck' : x.row.findIndex(c => c && (c !== 'loco' || !x.drew));
        if (from === -1 || drawCard(s, n, from, now)) { if (s.phase === 'play' && cur(s) === n) endTurn(s, now, true); break; }
      }
      return true;
    }
    const due = s => (s.phase === 'play' && s.xv && s.xv.deadline ? [s.xv.deadline] : []);
    function needed(s) {
      const x = s.xv; if (!x || s.phase !== 'play') return [];
      if (x.stage === 'tickets') return x.order.filter(n => x.offer[n]);
      return [cur(s)];
    }
    // the cheapest tickets to keep (at least the minimum; a bot with room keeps an easy extra one)
    function pickTickets(s, n) {
      const x = s.xv, off = x.offer[n].slice(), c = {};
      off.forEach(id => { c[id] = need(s, n, TK[id]); });
      off.sort((a, b) => c[a] - c[b]);
      let k = Math.min(x.minKeep[n], off.length);
      if (off[k] != null && c[off[k]] <= Math.min(8, x.cars[n] / 3)) k++;
      return off.slice(0, k);
    }
    // the routes a player still wants: the free ones on the cheapest way for each open ticket (value = ticket points)
    function wanted(s, n) {
      const x = s.xv, want = {};
      x.tickets[n].forEach(id => {
        if (x.done[n][id]) return;
        const t = TK[id], d = {}, par = {}, done = {};
        Object.keys(CITIES).forEach(c2 => { d[c2] = Infinity; }); d[t.a] = 0;
        for (;;) {
          let u = null; Object.keys(d).forEach(c2 => { if (!done[c2] && d[c2] < Infinity && (u === null || d[c2] < d[u])) u = c2; });
          if (u === null || u === t.b) break; done[u] = 1;
          ROUTES.forEach(r => {
            if (r.a !== u && r.b !== u) return;
            const o = x.owner[r.id], w = o === n ? 0 : o || sideOpen(s, n, r) ? null : r.len;
            if (w == null) return;
            const v = r.a === u ? r.b : r.a; if (d[u] + w < d[v]) { d[v] = d[u] + w; par[v] = r; }
          });
        }
        if (d[t.b] === Infinity) return;
        for (let v = t.b; v !== t.a && par[v];) { const r = par[v]; if (!x.owner[r.id]) want[r.id] = (want[r.id] || 0) + t.pts; v = r.a === v ? r.b : r.a; }
      });
      return want;
    }
    function botMove(s, name) {
      const x = s.xv; if (!x || s.phase !== 'play') return null;
      if (x.offer[name]) return { type: 'keep', ids: pickTickets(s, name) };
      if (x.stage !== 'play' || cur(s) !== name) return null;
      const h = x.hands[name], want = wanted(s, name);
      const rowPick = () => {
        const need2 = {}; Object.keys(want).forEach(id => { const r = RT[id]; if (r.color !== 'xam') need2[r.color] = (need2[r.color] || 0) + r.len; });
        let best = -1, bs = 0;
        x.row.forEach((c, i) => { if (!c || (c === 'loco' && x.drew)) return; const sc = c === 'loco' ? 5 : (need2[c] || 0); if (sc > bs) { bs = sc; best = i; } });
        if (best >= 0 && (bs >= 3 || Math.random() < 0.3)) return best;
        if (x.deck.length + x.discard.length) return 'deck';
        const any = x.row.findIndex(c => c && (c !== 'loco' || !x.drew)); return any >= 0 ? any : null;
      };
      if (x.drew) { const f = rowPick(); return f == null ? null : { type: 'draw', from: f }; }
      const can = r => r.len <= x.cars[name] && !sideOpen(s, name, r) && bestPay(h, r);
      // claim a wanted route when the cards are there (the longest first)
      const ids = Object.keys(want).filter(id => can(RT[id])).sort((a, b) => RT[b].len - RT[a].len || want[b] - want[a]);
      if (ids.length) return { type: 'build', r: ids[0], pay: bestPay(h, RT[ids[0]]) };
      const open = Object.keys(want).length, any = ROUTES.filter(can).sort((a, b) => b.len - a.len);
      // nothing left to build for: more tickets while there are toa, else spend cards on the longest route
      if (!open && x.tdeck.length && x.cars[name] >= 12 && x.tickets[name].length < 6 && !x.last) return { type: 'tickets' };
      if (any.length && (x.last || total(h) >= 12 || !open || x.cars[name] <= 6 || !canDraw(s))) return { type: 'build', r: any[0].id, pay: bestPay(h, any[0]) };
      if (canDraw(s)) { const f = rowPick(); if (f != null) return { type: 'draw', from: f }; }
      if (any.length) return { type: 'build', r: any[0].id, pay: bestPay(h, any[0]) };
      if (x.tdeck.length) return { type: 'tickets' };
      return { type: 'pass' };
    }
    function kick(s, name) {
      const x = s.xv, p = byName(s, name);
      if (s.phase !== 'play' || !p || !x) return 'Cannot remove';
      const wasCur = x.stage === 'play' && cur(s) === name, i = x.order.indexOf(name);
      s.players = s.players.filter(q => q !== p);
      Object.keys(x.owner).forEach(id => { if (x.owner[id] === name) delete x.owner[id]; });
      const h = x.hands[name]; COLORS.concat('loco').forEach(c => { for (let k = 0; k < h[c]; k++) x.discard.push(c); });
      (x.offer[name] || []).concat(x.tickets[name]).forEach(id => x.tdeck.push(id));
      x.order.splice(i, 1); delete x.offer[name]; delete x.hands[name];
      log(s, '🚪 ' + name + ' rời ván');
      if (x.order.length < 2) { finish(s, 'empty'); return null; }
      if (x.stage === 'tickets') { if (x.order.every(m => !x.offer[m])) { x.stage = 'play'; x.turn = x.turn % x.order.length; startTurn(s, Date.now()); } return null; }
      if (i < x.turn) x.turn--;
      x.turn = x.turn % x.order.length;
      if (wasCur) startTurn(s, Date.now());
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const x = s.xv || null, me = name && x && x.hands[name] ? name : null, over = s.phase === 'over', o = opts(s);
      const tix = n => (x.tickets[n] || []).map(id => Object.assign({}, TK[id], { done: !!x.done[n][id] }));
      // secrets stay secret until the end: someone else's deck draw, whose ticket a claim cut, which tickets were finished
      const evs = s.events.map(e => {
        if (over) return e;
        if (e.type === 'draw' && e.from === 'deck' && e.who !== me) return Object.assign({}, e, { c: null });
        if (e.type === 'claim') return Object.assign({}, e, { blocked: e.blocked.filter(b => b.who === me), done: e.who === me ? e.done : e.done.map(() => null) });
        return e;
      });
      const turn = x && x.stage === 'play' && !over ? cur(s) : null;
      return {
        gameId: 'xuyenviet', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map(p => ({ name: p.name, alive: true, place: p.place, chips: 0,
          color: x ? x.color[p.name] : null, score: x ? x.score[p.name] : 0, cars: x ? x.cars[p.name] : 0,
          cards: x && x.hands[p.name] ? total(x.hands[p.name]) : 0, tickets: x ? (x.tickets[p.name] || []).length : 0, choosing: !!(x && x.offer[p.name]) })),
        order: x ? x.order.slice() : [], stage: x ? x.stage : null, turn, turnNo: x ? x.turnNo : 0, drew: x ? x.drew : 0,
        row: x ? x.row.slice() : [], deckN: x ? x.deck.length : 0, discN: x ? x.discard.length : 0, tdeckN: x ? x.tdeck.length : 0,
        hand: me ? Object.assign({}, x.hands[me]) : null, tickets: me ? tix(me) : [],
        offer: me && x.offer[me] ? x.offer[me].map(id => Object.assign({}, TK[id], { done: connected(s, me, TK[id].a, TK[id].b) })) : null, minKeep: me ? x.minKeep[me] : 0,
        owner: x ? Object.assign({}, x.owner) : {}, last: x && x.last ? Object.assign({}, x.last) : null, carsStart: x ? x.carsStart : o.cars,
        hist: !x ? [] : over ? x.hist.slice() : x.hist.map(h => (h.k === 'claim' ? { k: 'claim', who: h.who, r: h.r, len: h.len, pts: h.pts, turn: h.turn } : h)),
        final: x && over ? x.final : null, why: x ? x.why || null : null,
        ms: x && x.deadline ? Math.max(0, x.deadline - now) : null,
        msTotal: x && x.stage === 'tickets' ? START_MS : o.turnSec * 1000,
        inGame: !!me, canEnd: !!(name && (name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: evs, winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, CITIES, ROUTES, RT, TICKETS, TK, COLORS, CNAME, PTS, W, H, SEAT_COLORS, payOptions, bestPay, dist,
      start, again, act, tick, due, needed, botMove, kick, view, _need: need, _wanted: wanted, _longest: longest };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.XuyenViet = make(root.Engine);
})(this);
