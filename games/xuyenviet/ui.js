/* Xuyên Việt: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   Phone (one screen): the players in turn order on top (name + score, then thẻ · vé · toa); the map of Vietnam, with your
   tickets over the sea east of the coast; under the map the card row (the deck + 5 face up: drawing is the most common
   move, so it sits by the thumb), and your hand by colour. While you choose tickets the offer takes the card row's place.
   Touch the thing: tap a card (or the deck) to draw, tap a route to pick it (its cost shows on your hand; tap a colour or
   Đầu Máy to change how you pay), tap a ticket to ring its two cities. The bar holds Rút vé / Chiếm / Bỏ chọn / Giữ vé
   only; waiting, the line above the status says what the last player did. Tapping the map zooms in (a 250 ms glide).
   Big screen: the players down the left, the map as tall as the screen in the middle, the card row and the feed right.
   Juice, one moment at a time (a queue): the paid cards fly to the route, the cars drop in, then the points, then a block
   toast / a finished ticket / the last-round banner. The end: scores counted up, each player's map and tickets, the
   moments (who blocked whom). The shell routes data-act="xv-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const X = () => window.XuyenViet;
  const ART = 'art/xuyenviet/', AV = '?v=1';
  const xv = { guide: false, sel: null, pay: null, zoom: null, tsel: null, keep: null, offerKey: '', seen: 0, endSel: null, fresh: {}, lit: {}, hurt: {}, float: {}, tixOpen: false, tapAt: null };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const CARD_ART = { do: 'card-do', cam: 'card-cam', vang: 'card-vang', luc: 'card-luc', lam: 'card-lam', tim: 'card-tim', trang: 'card-trang', den: 'card-den', loco: 'card-daumay' };
  // the route colours exactly (the card bands use the same), and a symbol per colour for colour-blind players
  const HEX = { do: '#d8343a', cam: '#f08a24', vang: '#f4c430', luc: '#2e9e55', lam: '#2a6fd6', tim: '#9b4fd0', trang: '#fffaf0', den: '#2a2a2e', xam: '#b3ab9c', loco: '#ffd34d' };
  const SYM = { do: '♥︎', cam: '▲', vang: '★', luc: '♣︎', lam: '◆', tim: '✿', trang: '○', den: '■', loco: '⚙︎' };
  const ORDER = ['do', 'cam', 'vang', 'luc', 'lam', 'tim', 'trang', 'den', 'loco'];
  const cn = id => X().CITIES[id].name;
  const NB = s => String(s).replace(/ /g, ' ');
  const tname = t => cn(t.a) + ' – ' + cn(t.b);
  const tnameNb = t => NB(cn(t.a)) + ' – ' + NB(cn(t.b));
  const rname = r => cn(r.a) + ' – ' + cn(r.b);
  const rnameNb = r => NB(cn(r.a)) + ' – ' + NB(cn(r.b));
  // a log line: city names never split, the points stay with their route
  let NBRE = null;
  const nbLog = m => { if (!NBRE) { const l = Object.values(X().CITIES).map(c => c.name).filter(n => n.indexOf(' ') > 0).sort((a, b) => b.length - a.length); NBRE = l.length ? new RegExp(l.join('|'), 'g') : null; }
    return (NBRE ? m.replace(NBRE, NB) : m).replace(/ – /g, '\u00a0– ').replace(/ · /g, '\u00a0· '); };
  const RM = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const colorOf = (v, n) => { const p = v.players.find(q => q.name === n); return (p && p.color) || '#ccc'; };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.xv-svg')) xv.tapAt = { x: e.clientX, y: e.clientY }; }, true);

  /* ---------- the map ---------- */
  // the board's frame: every route, both Hoàng Sa and Trường Sa, nothing else
  const VB = [-10.5, 6, 380, 448];
  const P = (lon, lat) => [+((lon - 102) * 28.8).toFixed(1), +((23.6 - lat) * 30).toFixed(1)];
  const VN = [[102.14, 22.40], [102.48, 22.77], [102.98, 22.45], [103.32, 22.78], [103.65, 22.62], [103.97, 22.50], [104.35, 22.72], [104.75, 22.82], [105.05, 23.10], [105.32, 23.38], [105.65, 23.18], [106.00, 22.98], [106.45, 22.90], [106.75, 22.85], [106.70, 22.45], [106.75, 22.10], [107.05, 21.85], [107.40, 21.65], [107.97, 21.53],
    [107.75, 21.30], [107.40, 21.05], [107.15, 20.95], [106.80, 20.70], [106.75, 20.35], [106.40, 19.95], [105.95, 19.70], [105.80, 19.25], [105.85, 18.80], [106.10, 18.40], [106.45, 18.05], [106.65, 17.55], [107.00, 17.10], [107.40, 16.75], [107.75, 16.45], [108.25, 16.10], [108.50, 15.70], [108.85, 15.30], [109.05, 14.60], [109.20, 13.90], [109.30, 13.30], [109.45, 12.85], [109.20, 12.20], [109.20, 11.70], [108.95, 11.30], [108.60, 11.10], [108.20, 10.85], [107.60, 10.55], [107.10, 10.35], [106.75, 10.20], [106.60, 9.85], [106.20, 9.40], [105.70, 9.05], [105.30, 8.70], [104.85, 8.58], [104.80, 9.00], [104.85, 9.60], [105.00, 10.00], [104.75, 10.20], [104.48, 10.38],
    [104.60, 10.55], [105.05, 10.90], [105.35, 10.85], [105.85, 10.95], [106.15, 11.05], [106.00, 11.40], [106.20, 11.75], [106.45, 11.95], [106.80, 12.15], [107.35, 12.30], [107.55, 12.70], [107.50, 13.30], [107.45, 13.90], [107.55, 14.40], [107.50, 14.70],
    [107.55, 15.25], [107.25, 15.75], [107.00, 16.10], [106.80, 16.45], [106.55, 16.70], [106.25, 17.05], [105.90, 17.40], [105.65, 17.90], [105.25, 18.30], [104.90, 18.70], [104.45, 19.05], [104.05, 19.30], [104.20, 19.70], [104.65, 19.95], [104.45, 20.30], [104.10, 20.70], [103.60, 20.75], [103.25, 20.85], [102.95, 21.25], [102.85, 21.70], [102.65, 22.00]];
  const COAST = VN.slice(18, 59);   // Móng Cái round the coast to Hà Tiên
  const LAND = [[101.5, 24.2], [115, 24.2], [115, 22.6], [114.2, 22.35], [113.5, 22.2], [112.5, 21.85], [111.5, 21.55], [110.6, 21.4], [110.35, 20.95], [110.15, 20.3], [109.85, 20.45], [109.75, 21.0], [109.6, 21.55], [109.0, 21.62], [108.5, 21.58]]
    .concat(COAST, [[104.2, 10.55], [103.6, 10.5], [103.45, 10.7], [103.1, 11.2], [102.95, 11.65], [102.6, 12.15], [102.2, 12.25], [101.5, 12.6]]);
  const HAINAN = [[110.7, 20.15], [111.05, 19.65], [110.55, 18.8], [110.05, 18.4], [109.5, 18.2], [108.7, 18.5], [108.65, 19.2], [109.25, 19.85], [109.95, 20.05]];
  const PHUQUOC = [[103.85, 10.42], [104.08, 10.38], [104.05, 10.05], [103.95, 9.98]];
  const HOANGSA = [[111.2, 16.55], [111.6, 16.45], [111.95, 16.6], [112.3, 16.85], [111.75, 16.95], [111.45, 16.75]];
  const TRUONGSA = [[112.9, 9.9], [113.4, 9.45], [113.9, 9.75], [113.5, 8.95], [114.1, 9.05], [112.6, 9.3]];
  const poly = pts => pts.map(p => P(p[0], p[1]).join(',')).join(' ');
  let BASE = null;
  function base() {
    if (BASE) return BASE;
    const dots = l => l.map((p, i) => { const q = P(p[0], p[1]); return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + (i % 2 ? 1.5 : 2.1) + '"/>'; }).join('');
    const t = (lon, lat, s, cls) => { const q = P(lon, lat); return '<text class="' + cls + '" x="' + q[0] + '" y="' + q[1] + '">' + s + '</text>'; };
    BASE = '<rect class="xv-sea" x="-60" y="-40" width="480" height="540"/>' +
      '<polygon class="xv-land" points="' + poly(LAND) + '"/><polygon class="xv-land" points="' + poly(HAINAN) + '"/>' +
      '<polygon class="xv-vn" points="' + poly(VN) + '"/><polygon class="xv-vn isl" points="' + poly(PHUQUOC) + '"/>' +
      '<circle class="xv-vn isl" cx="' + P(106.6, 8.7)[0] + '" cy="' + P(106.6, 8.7)[1] + '" r="1.8"/>' +
      '<g class="xv-isl">' + dots(HOANGSA) + dots(TRUONGSA) + '</g>' +
      t(111.75, 17.45, 'Hoàng Sa', 'xv-isn') + t(113.35, 10.3, 'Trường Sa', 'xv-isn') +
      t(111.8, 18.45, 'BIỂN ĐÔNG', 'xv-sean') + t(103.0, 8.75, 'Vịnh Thái Lan', 'xv-seas') +
      t(103.55, 15.6, 'LÀO', 'xv-ctry') + t(103.45, 12.95, 'CAM-PU-CHIA', 'xv-ctry') + t(108.9, 23.15, 'TRUNG QUỐC', 'xv-ctry');
    return BASE;
  }
  // where each city's name goes: side (l r t b) and a nudge; a short form where the map is crowded
  const LBL = {
    laocai: { side: 'l' }, hagiang: { side: 't' }, caobang: { side: 'r' }, langson: { side: 'r' },
    dienbien: { side: 'b', dx: -3 }, sonla: { side: 'r', dx: -1, dy: 8 }, thainguyen: { side: 'l', dy: -1 }, hanoi: { side: 't', dy: -1 },
    haiphong: { side: 'r', dy: 1 }, halong: { side: 'r', dy: -2 }, namdinh: { side: 'r', dy: 2 }, ninhbinh: { side: 'l', dx: 1, dy: -5 },
    thanhhoa: { side: 'l', dy: 2 }, vinh: { side: 'l' }, donghoi: { side: 'l' }, hue: { side: 'l', dy: -2 }, danang: { side: 'r', dy: -2 },
    hoian: { side: 'r', dy: 1 }, quangngai: { side: 'r' }, quynhon: { side: 'r' }, kontum: { side: 'l', dy: -2 }, pleiku: { side: 'l', dy: 2 },
    bmt: { side: 'l', s: 'BMT' }, nhatrang: { side: 'r' }, dalat: { side: 'b', dx: -4 }, phanthiet: { side: 'r', dy: 2 },
    vungtau: { side: 'b' }, hcm: { side: 't', dx: 7 }, tayninh: { side: 't', dx: -6 }, cantho: { side: 'b', dx: 3 },
    rachgia: { side: 'l' }, camau: { side: 'l' }, vientiane: { side: 'b', dx: 6 }, phnompenh: { side: 'l' }
  };
  // fs: the label's size in map units (10.6 phone, 11.5 big screen, 17 on the end map); a name that would run off the
  // frame is pulled back inside it
  function label(c, fs) {
    const L = LBL[c.id] || { side: c.side }, sd = L.side, t = L.s || c.name, w = t.length * 0.56 * (fs || 10.6);
    let x = c.x + (sd === 'r' ? 6.5 : sd === 'l' ? -6.5 : 0) + (L.dx || 0), anc = sd === 'r' ? 'start' : sd === 'l' ? 'end' : 'middle';
    let y = c.y + (sd === 't' ? -6.2 : sd === 'b' ? 12.8 : 3.5) + (L.dy || 0), left = anc === 'start' ? x : anc === 'end' ? x - w : x - w / 2;
    const under = () => { if (sd === 'l' || sd === 'r') y = c.y + (fs || 10.6) * 0.75 + 4.8; };
    if (left < VB[0] + 2) { x = VB[0] + 2; anc = 'start'; under(); } else if (left + w > VB[0] + VB[2] - 2) { x = VB[0] + VB[2] - 2; anc = 'end'; under(); }
    return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + anc + '">' + esc(t) + '</text>';
  }
  // a route's curve and its car slots, worked out once
  const GEO = {};
  function geo(r) {
    if (GEO[r.id]) return GEO[r.id];
    const A = X().CITIES[r.a], B = X().CITIES[r.b];
    const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, off = r.k * 3.4;
    const ax = A.x + nx * off, ay = A.y + ny * off, bx = B.x + nx * off, by = B.y + ny * off;
    const cx = (ax + bx) / 2 + nx * r.bend, cy = (ay + by) / 2 + ny * r.bend;
    const N = 60, pts = [], cum = [0];
    for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t; pts.push([u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by]); if (i) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
    const len = cum[N], at = s => { let i = 1; while (i < N && cum[i] < s) i++; const f = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; };
    const m = 5.2, slot = (len - 2 * m) / r.len, gap = Math.min(1.5, slot * 0.2), cars = [];
    for (let k = 0; k < r.len; k++) {
      const s0 = m + k * slot + gap / 2, s1 = s0 + slot - gap, p0 = at(s0), p1 = at(s1);
      cars.push({ x: +((p0[0] + p1[0]) / 2).toFixed(2), y: +((p0[1] + p1[1]) / 2).toFixed(2), a: +(Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) * 180 / Math.PI).toFixed(1), w: +(s1 - s0).toFixed(2) });
    }
    return (GEO[r.id] = { d: 'M' + ax.toFixed(1) + ' ' + ay.toFixed(1) + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1), cars, mid: at(len / 2) });
  }
  const carRect = (c, h) => '<rect x="' + (-c.w / 2).toFixed(2) + '" y="' + (-h / 2) + '" width="' + c.w + '" height="' + h + '" rx="1" transform="translate(' + c.x + ' ' + c.y + ') rotate(' + c.a + ')"/>';
  // a claimed car's windows: a pale strip down its middle
  const winRect = c => '<rect class="xv-win" x="' + (-c.w * 0.32).toFixed(2) + '" y="-0.9" width="' + (c.w * 0.64).toFixed(2) + '" height="1.8" rx=".5" transform="translate(' + c.x + ' ' + c.y + ') rotate(' + c.a + ')"/>';
  const vbOf = z => (z ? [z.x - VB[2] / 2 / z.k, z.y - VB[3] / 2 / z.k, VB[2] / z.k, VB[3] / z.k] : VB).map(n => +n.toFixed(1)).join(' ');
  /* o: { tv, pick (routes tappable), zoomable, zoom, hl (a player's map, others dim), bare, ring {cityId: kind}, sel, names (labels only for ringed cities) } */
  function mapSVG(v, o) {
    o = o || {};
    const owner = v.owner || {}, ord = v.order || [], now = Date.now();
    let free = '', taken = '', hit = '';
    X().ROUTES.forEach(r => {
      const g = geo(r), who = owner[r.id];
      if (who || o.bare) return;
      const shut = r.twin && owner[r.twin] && ord.length <= 3;
      free += '<g class="xv-rt c-' + r.color + (shut ? ' shut' : '') + (o.sel === r.id ? ' sel' : '') + '" data-r="' + r.id + '">' + (o.sel === r.id ? '<path class="xv-selp" d="' + g.d + '"/>' : '') + g.cars.map(c => carRect(c, 4.4)).join('') + '</g>';
      if (o.pick && !shut) hit += '<path class="xv-hit" d="' + g.d + '" data-act="xv-route" data-r="' + r.id + '"/>';
    });
    // owned routes in the order they were claimed: a new one is always added at the end, so a re-render never
    // rebuilds (and replays) the ones before it
    const seen = {}, ownIds = [];
    (v.hist || []).forEach(h => { if (h.k === 'claim' && owner[h.r] && !seen[h.r]) { seen[h.r] = 1; ownIds.push(h.r); } });
    Object.keys(owner).forEach(id => { if (!seen[id]) ownIds.push(id); });
    ownIds.forEach(id => {
      const r = X().RT[id], who = owner[id]; if (!r) return;
      if (o.bare && who !== o.hl) return;
      const g = geo(r), pi = ord.indexOf(who), dim = o.hl && o.hl !== who ? ' xv-dim' : '', f = !o.end && xv.fresh[id];
      const fr = f && now - f.t < f.hide ? ' fresh' : '';
      taken += '<g class="xv-rt own p' + pi + dim + fr + '" data-r="' + id + '" style="--pc:' + colorOf(v, who) + (fr ? ';--hide:' + f.hide + 'ms' : '') + '">' + g.cars.map(c => carRect(c, 7) + winRect(c)).join('') + '</g>';
    });
    const ring = o.ring || {}, ids = Object.keys(X().CITIES).filter(id => !o.bare || ring[id]);
    // the dots first, every name above them (a name never hides under a neighbour's dot)
    const cities = ids.map(id => {
      const c = X().CITIES[id], k = ring[id];
      return '<g class="xv-city' + (c.abroad ? ' abroad' : '') + (k ? ' ring ' + k : '') + '">' + (k ? '<circle class="xv-cring" cx="' + c.x + '" cy="' + c.y + '" r="7.5"/>' : '') +
        (c.abroad ? '<rect x="' + (c.x - 3.2) + '" y="' + (c.y - 3.2) + '" width="6.4" height="6.4" transform="rotate(45 ' + c.x + ' ' + c.y + ')"/>' : '<circle cx="' + c.x + '" cy="' + c.y + '" r="3.5"/>') + '</g>';
    }).join('') + (o.allNames ? Object.keys(X().CITIES) : ids.filter(id => !o.names || ring[id])).map(id => '<g class="xv-city' + (ring[id] ? ' ring ' + ring[id] : '') + '">' + label(X().CITIES[id], o.end && !o.tv ? 17 : o.tv ? 11.5 : 10.6) + '</g>').join('');
    return '<svg class="xv-svg' + (o.tv ? ' tv' : '') + (o.hl ? ' xv-hlm' : '') + (o.names ? ' xv-names' : '') + '" viewBox="' + vbOf(o.zoom) + '" preserveAspectRatio="xMidYMid meet"' + (o.pick || o.zoomable ? ' data-act="xv-map"' : '') + '>' +
      (o.bare ? '' : '<g class="xv-base">' + base() + '</g>') + '<g class="xv-routes">' + free + '</g><g class="xv-routes own">' + taken + '</g><g class="xv-cities">' + cities + '</g>' + (hit ? '<g class="xv-hits">' + hit + '</g>' : '') + '</svg>';
  }

  /* ---------- cards ---------- */
  // a card: the painted art, a band in the route's exact colour with its symbol; the count in the corner
  function cardEl(c, cls, n) {
    const img = '<img src="' + ART + (c ? CARD_ART[c] : 'card-back') + '.webp' + AV + '" alt="" draggable="false" onerror="this.remove()">';
    return '<span class="xv-card c-' + (c || 'back') + ' ' + (cls || '') + '"' + (c ? ' style="--cc:' + HEX[c] + '"' : '') + '>' + img +
      (c ? '<i class="xv-band"><b>' + SYM[c] + '</b></i>' : '') + (n != null ? '<b class="xv-cnt">' + n + '</b>' : '') + '</span>';
  }
  // the deck + the five face-up cards (tap to draw on your turn); on the phone a strip just above the hand
  function rowHTML(v, tv) {
    const mine = !tv && v.turn === v.me && v.me && !v.offer && !xv.sel && v.stage === 'play';
    const deckN = v.deckN;
    const deck = '<button class="xv-slot deck"' + (mine && (v.deckN || v.discN) ? ' data-act="xv-draw" data-from="deck"' : ' tabindex="-1"') + ' aria-label="Chồng bài">' + cardEl(null, 'tile') +
      '<b class="xv-dn">' + (deckN || (v.discN ? '↻' : 0)) + '</b></button>';
    return '<div class="xv-row' + (tv ? ' tv' : '') + (mine ? ' live' : '') + '">' + deck + v.row.map((c, i) => {
      const can = mine && c && !(c === 'loco' && v.drew);
      return '<button class="xv-slot' + (c ? '' : ' empty') + (mine && c === 'loco' && v.drew ? ' no' : '') + '" data-i="' + i + '"' + (can ? ' data-act="xv-draw" data-from="' + i + '"' : ' tabindex="-1"') + '>' + (c ? cardEl(c, 'tile') : '') + '</button>';
    }).join('') + '</div>';
  }
  // what the selected route costs: {pay, need (cards short), why (not allowed)}
  function routeState(v, r) {
    if (!r || !v.hand) return null;
    const o = v.owner, n = v.order.length;
    if (o[r.id]) return { why: 'Đã có người chiếm' };
    if (r.twin && o[r.twin] === v.me) return { why: 'Bạn đã chiếm chặng song song' };
    if (r.twin && o[r.twin] && n <= 3) return { why: 'Bàn 2–3 người: chặng đôi chỉ một bên' };
    const me = v.players.find(p => p.name === v.me);
    if (me && me.cars < r.len) return { why: 'Chỉ còn ' + me.cars + ' toa' };
    const ops = X().payOptions(v.hand, r);
    if (!ops.length) {
      const h = v.hand, best = r.color === 'xam' ? X().COLORS.reduce((a, c) => Math.max(a, h[c]), 0) : h[r.color];
      return { why: 'Thiếu ' + (r.len - best - h.loco) + ' thẻ ' + (r.color === 'xam' ? 'cùng màu' : X().CNAME[r.color]) };
    }
    let pay = xv.pay && ops.find(p => p.color === xv.pay.color && p.loco === xv.pay.loco);
    if (!pay) pay = X().bestPay(v.hand, r);
    return { pay, ops };
  }
  // your hand by colour: the count in the corner; with a route picked, what it costs shows on the cards (tap to change)
  function handHTML(v, st) {
    const h = v.hand || {}, pay = st && st.pay, ops = (st && st.ops) || [];
    return '<div class="xv-hand' + (pay ? ' paying' : '') + '">' + ORDER.map(c => {
      const n = h[c] || 0, use = pay ? (c === 'loco' ? pay.loco : pay.color === c ? pay.n : 0) : 0;
      const can = pay && (c === 'loco' ? ops.filter(p => p.color === pay.color || !p.color || !pay.color).length > 1 : ops.some(p => p.color === c) && pay.color !== c);
      return '<button class="xv-hc c-' + c + (n ? '' : ' zero') + (use ? ' use' : '') + '" data-c="' + c + '"' + (can ? ' data-act="xv-pay"' : ' tabindex="-1"') + ' aria-label="' + X().CNAME[c] + ' ' + n + '">' + cardEl(c, '', n) +
        (use ? '<em class="xv-use">−' + use + '</em>' : '') + '</button>';
    }).join('') + '</div>';
  }
  // the tickets you are choosing: they take the card row's place, side by side
  function offerHTML(v) {
    const k = keepSet(v);
    return '<div class="xv-offer n' + v.offer.length + '">' + v.offer.map(t => '<button class="xv-otk' + (k[t.id] ? ' on' : ' off') + (t.done ? ' done' : '') + '" data-act="xv-keep" data-id="' + t.id + '">' +
      '<span><b>' + esc(NB(pair(t)[0])) + '</b><b>' + esc(NB(pair(t)[1])) + '</b></span><i class="xv-chk">' + (k[t.id] ? '✓' : '') + '</i><em>' + t.pts + '</em></button>').join('') + '</div>';
  }
  // your tickets over the sea between Hoàng Sa and Trường Sa (both stay in sight). Up to 4 fit there; past that the
  // 3 that matter most show (a ticket just hurt or done, the one you tapped, then the open ones) and "+N vé" opens
  // the whole list over the map, two columns, until you tap a ticket or Thu gọn
  const pair = t => { const a = cn(t.a), b = cn(t.b); return a.length > b.length ? [b, a] : [a, b]; };
  function tkBtn(t) {
    const nm = pair(t);
    const now = Date.now(), fl = xv.float[t.id], fo = fl && now - fl.t < 2600;
    return '<button class="xv-tk' + (t.done ? ' done' : '') + (xv.tsel === t.id ? ' lit' : '') + (now - (xv.hurt[t.id] || 0) < 3500 ? ' hurt' : '') + '" data-act="xv-tk" data-id="' + t.id + '"><span><b>' + esc(NB(nm[0])) + '</b><b>' + esc(NB(nm[1])) + '</b></span><em>' + (t.done ? '✓' : '') + t.pts + '</em>' +
      (fo ? '<i class="xv-tfl ' + fl.kind + '" data-key="fl' + t.id + fl.t + '">' + fl.txt + '</i>' : '') + '</button>';
  }
  function ticketsHTML(v) {
    if (!v.tickets.length) return '';
    const n = v.tickets.length, now = Date.now();
    if (n > 4 && xv.tixOpen) return '<div class="xv-tix open' + (n > 12 ? ' huge' : '') + '"><div class="xv-tixh"><h4>Vé của bạn · ' + n + '</h4><button class="xv-tixc" data-act="xv-tixopen">Thu gọn ✕</button></div><div class="xv-tixg">' + v.tickets.map(tkBtn).join('') + '</div></div>';
    let list = v.tickets, more = '';
    if (n > 4) {
      const rank = t => (now - (xv.hurt[t.id] || 0) < 3500 || (xv.float[t.id] && now - xv.float[t.id].t < 2600) ? 0 : xv.tsel === t.id ? 1 : t.done ? 3 : 2);
      list = v.tickets.map((t, i) => ({ t, i, k: rank(t) })).sort((a, b) => a.k - b.k || a.i - b.i).slice(0, 3).sort((a, b) => a.i - b.i).map(x => x.t);
      const open = v.tickets.filter(t => !t.done).length;
      more = '<button class="xv-tk xv-more" data-act="xv-tixopen" aria-label="Xem cả ' + n + ' vé, ' + open + ' chưa xong">+' + (n - 3) + ' vé nữa ›</button>';
    }
    return '<div class="xv-tix"><h4>Vé của bạn</h4>' + list.map(tkBtn).join('') + more + '</div>';
  }
  function keepSet(v) {
    const key = v.offer ? v.offer.map(t => t.id).join(',') : '';
    if (key !== xv.offerKey) { xv.offerKey = key; xv.keep = {}; (v.offer || []).forEach(t => { xv.keep[t.id] = true; }); }
    return xv.keep || {};
  }
  // the players, in turn order: name + score, then thẻ · vé · toa; whose turn glows
  function strip(v) {
    return '<div class="xv-top n' + v.order.length + '">' + v.order.map(n => {
      const p = v.players.find(q => q.name === n) || {}, on = v.turn === n || (v.stage === 'tickets' && p.choosing);
      return '<div class="xv-pc' + (on ? ' on' : '') + (n === v.me ? ' me' : '') + (v.last && v.last.by === n ? ' fin' : '') + '" data-n="' + esc(n) + '" style="--pc:' + p.color + '">' +
        '<span class="xv-pn">' + K().av(n, 'xs') + '<b>' + esc(n) + '</b><b class="xv-sc">' + p.score + '</b></span>' +
        '<span class="xv-ps"><span><i class="xv-ic crd"></i>' + p.cards + '</span><span><i class="xv-ic tk"></i>' + p.tickets + '</span><span><i class="xv-ic car"></i>' + p.cars + '</span></span></div>';
    }).join('') + '</div>';
  }
  // what to ring on the map: the ticket you tapped (or the offer), a ticket just finished
  function mapOpts(v, r) {
    const o = { sel: r ? r.id : null, ring: {} };
    if (v.offer) { const k = keepSet(v); v.offer.forEach(t => { if (k[t.id]) { o.ring[t.a] = 'gold'; o.ring[t.b] = 'gold'; } }); }
    else if (xv.tsel) { const t = v.tickets.find(q => q.id === xv.tsel); if (t) o.ring[t.a] = o.ring[t.b] = t.done ? 'ok pick' : 'gold pick'; }
    Object.keys(xv.lit).forEach(id => { if (Date.now() - xv.lit[id] < 3000) o.ring[id] = 'ok'; });
    Object.keys(xv.hurt).forEach(id => { const t = X().TK[id]; if (t && Date.now() - xv.hurt[id] < 3500) o.ring[t.a] = o.ring[t.b] = 'bad'; });
    return o;
  }
  // the last move, in the feed's words ("Bạn …" for your own)
  function lastMove(v) {
    const skip = /^(🚂|▶|🏆)/;
    for (let i = v.log.length - 1; i >= 0; i--) {
      const m = v.log[i]; if (skip.test(m)) continue;
      let t = m.replace(/^\S+\s/, '');
      if (v.me && t.indexOf(v.me + ' ') === 0) t = 'Bạn ' + t.slice(v.me.length + 1);
      return nbLog(t);
    }
    return '';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    xv.render = ctx.render;
    if (v.phase === 'over') return '<section class="pk-ph xv over">' + endHTML(v, false) + '</section>';
    const myTurn = v.turn === v.me && !!v.me && v.stage === 'play';
    if (xv.sel && (!myTurn || v.drew || v.offer || v.owner[xv.sel])) { xv.sel = null; xv.pay = null; }
    if (v.tickets.length <= 4) xv.tixOpen = false;
    if (xv.tsel && !v.tickets.some(t => t.id === xv.tsel)) xv.tsel = null;
    const r = xv.sel ? X().RT[xv.sel] : null, st = routeState(v, r);
    const mo = mapOpts(v, r); mo.pick = myTurn && !v.drew && !v.offer && !!xv.zoom; mo.zoomable = true; mo.zoom = xv.zoom;
    const ctl = xv.zoom ? '<button class="xv-ctl" data-act="xv-zout" aria-label="Thu nhỏ bản đồ">⤢</button>' : '<button class="xv-ctl" data-act="xv-guide" aria-label="Luật chơi">?</button>';
    let h = '<section class="pk-ph xv st-' + v.stage + (myTurn ? ' myturn' : '') + '">' + strip(v) +
      '<div class="xv-mapbox"><div class="xv-mapin' + (xv.zoom ? ' zoomed' : '') + '">' + mapSVG(v, mo) + ticketsHTML(v) + lastPill(v) + '</div></div>' +
      '<div class="xv-rowbar">' + ctl + '<div class="xv-rowwrap' + (v.offer ? ' offering' : '') + '">' + rowHTML(v, false) + (v.offer ? offerHTML(v) : '') + '</div></div>' +
      handHTML(v, st && st.pay ? st : null);
    h += '<div class="pk-act">' + actions(v, r, st) + '</div>';
    return h + '</section>';
  }
  const lastPill = v => (v.last ? '<span class="xv-last">🏁 Lượt cuối · còn ' + v.last.left + ' lượt</span>' : '');
  const outLabel = (v, who) => 'Hết giờ: ' + (who && who !== v.me ? esc(who) + ' ' : '') + 'tự rút ' + (v.drew ? 'thêm 1' : '2') + ' thẻ';
  // the bottom bar, always the same height (the map never moves): one line (the clock, the picked route, the last
  // move, or nothing) over one 64 px row (buttons, or the status with the clock above it when waiting)
  function actions(v, r, st) {
    const A = K();
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clk = label => A.tbar(end, v.msTotal, label);
    const slot = (inner, cls) => '<div class="xv-line' + (cls ? ' ' + cls : '') + '">' + (inner || '') + '</div>';
    const line = (label, cls) => slot(v.ms != null ? clk(label) : '<p>' + label + '</p>', cls);
    const mv = () => { const m = lastMove(v); return slot(m ? '<p>' + esc(m) + '</p>' : '', 'mv'); };
    const clockOnly = label => slot(v.ms != null ? clk(label) : '');
    const say = (t, label) => '<div class="xv-say">' + (label && v.ms != null ? clk(label) : '') + '<p class="pk-status"><i></i>' + t + '</p></div>';
    const btns = (a, b) => '<div class="pk-btns ' + (b ? 'cols2' : 'cols1') + '">' + a + (b || '') + '</div>';
    if (!v.me || !v.hand) return mv() + say('Đang xem');
    if (v.offer) {
      const k = keepSet(v), n = v.offer.filter(t => k[t.id]).length;
      return line(v.ms != null ? (v.stage === 'tickets' ? 'Hết giờ: giữ 2 vé dễ nhất' : 'Hết giờ: giữ vé dễ nhất') : 'Chạm vé để bỏ · giữ ít nhất ' + v.minKeep) +
        btns('<button class="btn" data-act="xv-keepgo"' + (n >= v.minKeep ? '' : ' disabled') + '>✓ Giữ ' + n + ' vé</button>');
    }
    if (v.stage === 'tickets') {
      const wait = v.players.filter(p => p.choosing).map(p => p.name);
      return clockOnly('Hết giờ: mỗi người giữ 2 vé dễ nhất') + say('Chờ ' + esc(wait.join(', ')) + ' chọn vé');
    }
    if (v.turn !== v.me) return mv() + say(esc(v.turn) + ' đang đi', outLabel(v, v.turn));
    if (v.drew) return clockOnly(outLabel(v)) + say('Rút thêm 1 thẻ: chạm hàng thẻ');
    if (r) {
      const info = esc(rnameNb(r)) + ' · ' + r.len + '\u00a0toa · +' + X().PTS[r.len];
      if (st.why) return line(info + ' · ' + esc(st.why), 'warn') + btns('<button class="btn ghost" data-act="xv-cancel">✕ Bỏ chọn</button>');
      return line(info) + btns('<button class="btn ghost" data-act="xv-cancel">✕ Bỏ chọn</button>', '<button class="btn" data-act="xv-claim">🚂 Chiếm</button>');
    }
    return line(v.ms != null ? outLabel(v) : 'Rút 2 thẻ, chạm bản đồ để chọn chặng, hoặc rút vé') + (v.tdeckN ? btns('<button class="btn ghost" data-act="xv-tickets">🎫 Rút vé</button>') : say('Hết vé để rút'));
  }

  /* ---------- rules ---------- */
  function phoneModal() {
    if (xv.guide) return '<div class="modal-bg" data-act="xv-guide"><div class="modal xv-modal"><div class="xv-mscroll"><h3>🚂 Xuyên Việt</h3>' + rules() + '</div><button class="btn ghost xv-close" data-act="xv-guide">Đóng</button></div></div>';
    return '';
  }
  function rules() {
    const pts = [1, 2, 3, 4, 5, 6].map(n => '<span class="xv-rp"><i class="xv-rcars">' + '<b></b>'.repeat(n) + '</i><em>+' + X().PTS[n] + '</em></span>').join('');
    return '<div class="pk-rules xv-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Xuyên Việt</b>. 2–5 người nối đường sắt khắp Việt Nam (và sang Viêng Chăn, Phnôm Pênh). Mỗi người có 30 đến 45 toa (chủ phòng chọn).</p>' +
      '<p><b>Mỗi lượt làm một việc:</b></p>' +
      '<p>🃏 <b>Rút 2 thẻ toa</b> từ 5 thẻ ngửa hoặc từ chồng úp. Lấy một <b>Đầu Máy</b> ngửa thì chỉ được lấy lá đó. Lá thứ hai không được là Đầu Máy ngửa.</p>' +
      '<p>🚆 <b>Chiếm một chặng</b>: trả đúng số thẻ cùng màu với chặng. Đầu Máy thay được mọi màu. Chặng xám: trả bằng một màu bất kỳ.</p>' +
      '<p>🎫 <b>Rút 3 vé</b>, giữ ít nhất 1. Đầu ván mỗi người được 3 vé, giữ ít nhất 2.</p>' +
      '<p><b>Điểm chặng</b> theo số toa:</p><div class="xv-rrow">' + pts + '</div>' +
      '<p><b>Vé:</b> nối được hai thành phố bằng toa của mình thì cộng điểm vé, không nối được thì trừ. <b>Đường dài nhất</b> (đường toa liền dài nhất): +10.</p>' +
      '<p><b>Chặng đôi:</b> bàn 2–3 người chỉ dùng một bên. Một người không chiếm cả hai bên.</p>' +
      '<p><b>Hết ván:</b> ai còn 2 toa trở xuống sau lượt của mình thì mọi người (cả người đó) đi thêm một lượt cuối.</p>' +
      '<p>3 Đầu Máy cùng ngửa: chia lại cả hàng thẻ.</p></div>';
  }

  /* ---------- big screen ---------- */
  function tvPlayers(v) {
    return '<aside class="xv-tps">' + v.order.map(n => {
      const p = v.players.find(q => q.name === n) || {}, on = v.turn === n, pct = Math.max(0, Math.min(100, 100 * p.cars / (v.carsStart || 40)));
      return '<div class="xv-tp' + (on ? ' on' : '') + (v.stage === 'tickets' ? (p.choosing ? ' choosing' : ' ready') : '') + '" data-n="' + esc(n) + '" style="--pc:' + p.color + '">' +
        '<div class="xv-tph">' + K().av(n, 'md') + '<b class="xv-tpn">' + esc(n) + '</b>' + (on ? '<em>đang đi</em>' : v.stage === 'tickets' ? (p.choosing ? '<em class="wait">chọn vé…</em>' : '<em class="ok">✓</em>') : '') + '<b class="xv-tsc">' + p.score + '</b></div>' +
        '<div class="xv-tpb"><span class="xv-barl">toa</span><span class="xv-bar"><i style="width:' + pct + '%"></i></span><span class="xv-tpk"><i class="xv-ic crd"></i><b>' + p.cards + '</b><i class="xv-ic tk"></i><b>' + p.tickets + '</b><i class="xv-ic car"></i><b>' + p.cars + '</b></span></div></div>';
    }).join('') + '</aside>';
  }
  function feed(v) {
    const l = v.log.slice(v.ms != null ? -4 : -5).reverse();
    return '<ol class="xv-feed">' + l.map((m, i) => '<li class="' + (i ? '' : 'new') + '">' + esc(nbLog(m.replace(/Buôn Ma Thuột/g, 'BMT'))) + '</li>').join('') + '</ol>';
  }
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="xv-tv over">' + endHTML(v, true) + '</main>';
    const clock = label => (v.ms != null ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, label) : '');
    const head = v.stage === 'tickets' ? '<div class="xv-tbanner">🎫 Mọi người chọn vé</div>' : '<div class="xv-tbanner turn" style="--pc:' + colorOf(v, v.turn) + '">' + K().av(v.turn, 'sm') + '<b>' + esc(v.turn) + '</b> đang đi</div>';
    return '<main class="xv-tv st-' + v.stage + '">' + tvPlayers(v) +
      '<div class="xv-tmap"><div class="xv-mapin tv">' + mapSVG(v, { tv: true, ring: litRing() }) + (v.last ? '<div class="xv-tlast">🏁 Lượt cuối · còn ' + v.last.left + ' lượt</div>' : '') + '</div></div>' +
      '<aside class="xv-tright">' + head + clock(v.stage === 'tickets' ? 'Hết giờ: mỗi người giữ 2 vé dễ nhất' : outLabel(v, v.turn || '-')) +
      '<h4>Hàng thẻ</h4>' + rowHTML(v, true) + '<div class="xv-tdeck"><span class="xv-tdk">🎫</span><b>' + v.tdeckN + '</b> vé trong chồng</div><h4>Vừa xong</h4>' + feed(v) + '</aside></main>';
  }
  const litRing = () => { const o = {}; Object.keys(xv.lit).forEach(id => { if (Date.now() - xv.lit[id] < 3000) o[id] = 'ok'; }); return o; };

  /* ---------- the end: the scores counted up, each map, the timeline ---------- */
  const medal = (p, last) => (last ? '🌧️' : p === 1 ? '🥇' : p === 2 ? '🥈' : p === 3 ? '🥉' : p);
  function rankHTML(v, tv) {
    const f = v.final, lastPlace = f.rows.length > 1 ? Math.max(...f.rows.map(r => r.place)) : 0;
    return '<ol class="xv-rank" data-key="xvrank' + v.game + '" data-keep="xvrank' + v.game + '">' + f.rows.map((r, i) => {
      const d0 = 300 + i * 250, dT = d0 + 700, last = r.place === lastPlace && r.place > 1;
      const tk = r.tickets.map((t, k) => '<i class="xv-et ' + (t.ok ? 'ok' : 'bad') + '" style="--d:' + (dT + k * 420) + 'ms">' + (t.ok ? '+' : '−') + t.pts + '</i>').join('');
      const dL = dT + r.tickets.length * 420 + 150, dS = dL + 450;
      return '<li class="xv-er p' + v.order.indexOf(r.name) + (r.place === 1 ? ' win' : '') + (last ? ' lastp' : '') + (r.name === v.me ? ' me' : '') + '" data-act="xv-endsel" data-n="' + esc(r.name) + '" style="--pc:' + r.color + ';--d:' + d0 + 'ms">' +
        '<span class="xv-em">' + medal(r.place, last) + '</span>' + K().av(r.name, tv ? 'md' : 'xs') + '<b class="xv-enm">' + esc(r.name) + '</b>' +
        '<span class="xv-eparts"><i class="xv-ert" style="--d:' + (d0 + 350) + 'ms">Chặng ' + r.route + '</i>' + tk +
        (r.bonus ? '<i class="xv-el" style="--d:' + dL + 'ms">⭐+10</i>' : '') + '</span>' +
        '<b class="xv-etot" style="--d:' + dS + 'ms">' + r.total + '</b></li>';
    }).join('') + '</ol>';
  }
  // the key moments: blocks, long routes, finished tickets (now revealed), the last round; "Bạn" on your own phone
  function moments(v, max, tv) {
    const out = [], who = n => '<b>' + (!tv && n === v.me ? 'Bạn' : esc(n)) + '</b>', whom = n => '<b>' + (!tv && n === v.me ? 'bạn' : esc(n)) + '</b>';
    (v.hist || []).forEach(h => {
      if (h.k === 'last') { out.push({ w: 3, h: who(h.who) + ' còn ' + h.cars + ' toa: lượt cuối', who: h.who, ic: '🏁' }); return; }
      const r = X().RT[h.r]; if (!r) return;
      (h.blocked || []).forEach(b => out.push({ w: b.cut ? 5 : 3, h: who(h.who) + ' chặn ' + whom(b.who) + ' ở ' + rnameNb(r) + (b.cut ? ' (đứt vé ' + tnameNb(X().TK[b.id]) + ')' : ''), who: h.who, ic: '⛔' }));
      if (r.len >= 5) out.push({ w: 4, h: who(h.who) + ' chiếm ' + rnameNb(r) + ' · +' + h.pts, who: h.who, ic: '🚆' });
      (h.done || []).forEach(id => { const t = X().TK[id]; if (t && t.pts >= 9) out.push({ w: 2 + t.pts / 10, h: who(h.who) + ' xong vé ' + tnameNb(t) + ' · ' + t.pts, who: h.who, ic: '🎫' }); });
    });
    return out.map((m, i) => Object.assign(m, { i })).sort((a, b) => b.w - a.w).slice(0, max || 9).sort((a, b) => a.i - b.i);
  }
  function timeline(v, max, tv) {
    const m = moments(v, max, tv);
    return '<ol class="xv-etl">' + (m.length ? m.map(x => '<li style="--pc:' + colorOf(v, x.who) + '"><i>' + x.ic + '</i><span>' + x.h + '</span></li>').join('') : '<li class="none">Một ván êm ả: không ai chặn ai</li>') + '</ol>';
  }
  // one player's map: their routes bright, their ticket cities ringed and named (green = done, red = not)
  function endMapOpts(v, n) {
    const r = v.final.rows.find(q => q.name === n), o = { hl: n, ring: {}, end: true, names: true };
    if (r) r.tickets.forEach(t => { [t.a, t.b].forEach(c => { o.ring[c] = o.ring[c] === 'ok' ? 'ok' : (t.ok ? 'ok' : 'bad'); }); });
    return o;
  }
  // the selected player's tickets with their names, and the longest line
  function endTickets(v, n, f) {
    const r = f.rows.find(q => q.name === n); if (!r) return '';
    const lg = r.bonus ? '<p class="xv-elg">⭐ Đường dài nhất · ' + r.longest + ' toa · +10</p>' : '<p class="xv-elg dim">Đường dài nhất: ' + r.longest + ' toa</p>';
    return '<div class="xv-etk"><h4>Vé của ' + (!n || n !== v.me ? esc(n) : 'bạn') + '</h4>' + (r.tickets.length ? '<ul>' + r.tickets.map(t => '<li class="' + (t.ok ? 'ok' : 'bad') + '"><i>' + (t.ok ? '✓' : '✗') + '</i><span><b>' + esc(NB(pair(t)[0])) + ' –</b><b>' + esc(NB(pair(t)[1])) + '</b></span><em>' + (t.ok ? '+' : '−') + t.pts + '</em></li>').join('') + '</ul>' : '<p class="xv-elg dim">Không có vé</p>') + lg + '</div>';
  }
  function endHTML(v, tv) {
    const f = v.final; if (!f) return '';
    const win = f.rows.filter(r => r.place === 1), w0 = win[0];
    const title = win.length > 1 ? win.map(r => esc(r.name)).join(' & ') + ' hòa!' : esc(w0.name) + ' thắng!';
    const why = { cars: 'Hết toa, hết lượt cuối', stuck: 'Không ai còn nước đi', host: 'Chủ phòng kết thúc sớm', empty: 'Bàn chỉ còn một người' }[f.why] || '';
    const lg = f.longest ? f.rows.filter(r => r.bonus).map(r => esc(r.name)).join(', ') + ' · Đường dài nhất ' + f.longest + '\u00a0toa' : '';
    const head = '<div class="xv-ehead" style="--pc:' + w0.color + '"><span class="xv-etrophy">🏆</span><div><h2 class="xv-stamp">' + title + '</h2><p>' + w0.total + ' điểm · ' + why + '</p></div></div>';
    if (tv) {
      // a still map with every route dimmed, and over it each player's routes and tickets in turn
      const n = v.order.length, layers = mapSVG(v, { tv: true, hl: '-', end: true }) + v.order.map((nm, i) => '<div class="xv-cyl p' + i + '">' + mapSVG(v, Object.assign({ tv: true, bare: true }, endMapOpts(v, nm), { allNames: true })) + '<span class="xv-cyn" style="--pc:' + colorOf(v, nm) + '">Bản đồ của ' + esc(nm) + '</span></div>').join('');
      return '<div class="xv-end tv">' + '<div class="xv-endl">' + head + rankHTML(v, true) + (lg ? '<p class="xv-elg">⭐ ' + lg + '</p>' : '') + '</div>' +
        '<div class="xv-endc"><div class="xv-mapin tv cyc c' + n + '">' + layers + '</div></div>' +
        '<div class="xv-endr"><h4>Những khoảnh khắc</h4>' + timeline(v, 9, true) + '</div></div>';
    }
    const sel = xv.endSel && f.rows.some(r => r.name === xv.endSel) ? xv.endSel : (v.me && f.rows.some(r => r.name === v.me) ? v.me : w0.name);
    return '<div class="xv-end">' + head + rankHTML(v, false) + '<style>.xv-rank .xv-er[data-n="' + esc(sel).replace(/"/g, '') + '"]{box-shadow:inset 4px 0 0 var(--pc),inset 0 0 0 2px var(--pc),0 0 12px color-mix(in srgb,var(--pc) 50%,transparent)}</style>' +
      '<div class="xv-emid"><div class="xv-emap"><div class="xv-mapin end">' + mapSVG(v, endMapOpts(v, sel)) + '<span class="xv-emn" style="--pc:' + colorOf(v, sel) + '">' + esc(sel) + '</span></div></div>' + endTickets(v, sel, f) + '</div>' +
      '<div class="xv-etlw"><h4>Những khoảnh khắc</h4>' + timeline(v, v.order.length <= 2 ? 6 : v.order.length === 3 ? 4 : 3, false) + '</div>' +
      '<div class="xv-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div>';
  }

  /* ---------- moments (self-removing overlays: a re-render never replays them) ---------- */
  // one big moment at a time: each waits for the one before it
  let qAt = 0;
  function q(fn, ms) { const now = Date.now(), at = Math.max(now, qAt); qAt = at + ms; if (at <= now) fn(); else setTimeout(fn, at - now); return at - now; }
  const FLY = 480;
  function svgOf(tv) { return document.querySelector(tv ? '.xv-tv .xv-svg' : '.pk-ph.xv .xv-svg'); }
  function toScreen(svg, x, y) { const m = svg.getScreenCTM(); if (!m) return null; const p = svg.createSVGPoint(); p.x = x; p.y = y; const q2 = p.matrixTransform(m); return { x: q2.x, y: q2.y, k: m.a }; }
  // a card flies from one box to a point (or another box)
  function flyTo(c, a, b, delay, tv) {
    if (RM()) return;
    const d = document.createElement('div'); d.className = 'xv-fly' + (tv ? ' tv' : ''); d.innerHTML = cardEl(c || null, 'tile');
    Object.assign(d.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
    document.body.appendChild(d);
    const dx = b.x - (a.left + a.width / 2), dy = b.y - (a.top + a.height / 2);
    const an = d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 30) + 'px) scale(1.1) rotate(-6deg)', opacity: 1, offset: 0.5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.45)', opacity: 0 }],
      { duration: 560, delay: delay || 0, easing: 'cubic-bezier(.25,.9,.35,1)', fill: 'both' });
    an.onfinish = () => d.remove(); setTimeout(() => d.remove(), 1600 + (delay || 0));
  }
  const center = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  // the paid cards fly from the hand (or the player's box) to the middle of the route
  function payFly(e, v, tv) {
    const svg = svgOf(tv), r = X().RT[e.r]; if (!svg || !r || !e.pay) return;
    const m = toScreen(svg, geo(r).mid[0], geo(r).mid[1]); if (!m) return;
    const cards = []; for (let i = 0; i < e.pay.n; i++) cards.push(e.pay.color || r.color); for (let i = 0; i < e.pay.loco; i++) cards.push('loco');
    const box = c => (!tv && e.who === v.me ? document.querySelector('.xv-hc[data-c="' + c + '"]') : document.querySelector((tv ? '.xv-tp' : '.xv-pc') + '[data-n="' + CSS.escape(e.who) + '"]'));
    cards.forEach((c, i) => { const el = box(c); if (el) { const a = el.getBoundingClientRect(); const s = Math.min(a.width, tv ? 60 : 40); flyTo(c, { left: a.left + a.width / 2 - s / 2, top: a.top + a.height / 2 - s * 0.36, width: s, height: s * 0.72 }, m, i * 40, tv); } });
  }
  // cars fall onto the route one after another, a shock ring, then the points on the route
  function dropCars(e, v, tv) {
    const svg = svgOf(tv), r = X().RT[e.r]; if (!svg || !r) return;
    const g = geo(r), col = colorOf(v, e.who);
    g.cars.forEach((c, i) => {
      const p = toScreen(svg, c.x, c.y); if (!p) return;
      const d = document.createElement('div'); d.className = 'xv-drop';
      Object.assign(d.style, { left: p.x + 'px', top: p.y + 'px', width: (c.w * p.k) + 'px', height: (7 * p.k) + 'px', background: col, animationDelay: (i * 90) + 'ms' });
      d.style.setProperty('--a', c.a + 'deg');
      document.body.appendChild(d); setTimeout(() => d.remove(), 560 + g.cars.length * 90);
    });
    const m = toScreen(svg, g.mid[0], g.mid[1]); if (!m) return;
    const ring = document.createElement('div'); ring.className = 'xv-shock'; ring.style.left = m.x + 'px'; ring.style.top = m.y + 'px'; ring.style.setProperty('--pc', col);
    ring.style.animationDelay = (g.cars.length * 90) + 'ms'; document.body.appendChild(ring); setTimeout(() => ring.remove(), 1000 + g.cars.length * 90);
  }
  function ptsPill(e, v, tv) {
    const svg = svgOf(tv), r = X().RT[e.r]; if (!svg || !r) return;
    const g = geo(r), m = toScreen(svg, g.mid[0], g.mid[1]); if (!m) return;
    const pill = document.createElement('div'); pill.className = 'xv-pts' + (tv ? ' tv' : '') + (r.len >= 5 ? ' big' : '');
    pill.style.left = m.x + 'px'; pill.style.top = m.y + 'px'; pill.style.setProperty('--pc', colorOf(v, e.who)); pill.textContent = '+' + e.pts;
    document.body.appendChild(pill); setTimeout(() => pill.remove(), 1900);
  }
  // a card flies from the row (or the deck) to where it went
  function flyCard(e, v, tv) {
    const from = document.querySelector((tv ? '.xv-tv ' : '.pk-ph.xv ') + (e.from === 'deck' ? '.xv-slot.deck' : '.xv-slot[data-i="' + e.from + '"]'));
    const to = !tv && e.who === v.me ? document.querySelector('.xv-hc[data-c="' + e.c + '"]') : document.querySelector((tv ? '.xv-tp' : '.xv-pc') + '[data-n="' + CSS.escape(e.who) + '"]');
    if (!from || !to) return;
    flyTo(e.c || null, from.getBoundingClientRect(), center(to), 0, tv);
  }
  // three Đầu Máy face up: the old row slides away to the discard, new cards come off the deck one by one
  function redeal(e, tv) {
    if (RM()) return;
    const root = tv ? '.xv-tv ' : '.pk-ph.xv ', deck = document.querySelector(root + '.xv-slot.deck');
    (e.old || []).forEach((c, i) => {
      const s = document.querySelector(root + '.xv-slot[data-i="' + i + '"]'); if (!s || !c) return;
      const a = s.getBoundingClientRect(), d = document.createElement('div'); d.className = 'xv-fly' + (tv ? ' tv' : ''); d.innerHTML = cardEl(c, 'tile');
      Object.assign(d.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' }); document.body.appendChild(d);
      d.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-14px) rotate(' + (i % 2 ? 8 : -8) + 'deg)', opacity: 1, offset: 0.3 }, { transform: 'translateY(40px) rotate(' + (i % 2 ? 20 : -20) + 'deg) scale(.6)', opacity: 0 }],
        { duration: 520, delay: i * 70, easing: 'ease-in', fill: 'both' }).onfinish = () => d.remove();
      setTimeout(() => d.remove(), 1400);
      if (deck) {
        const b = deck.getBoundingClientRect(), n = document.createElement('div'); n.className = 'xv-fly' + (tv ? ' tv' : ''); n.innerHTML = cardEl(null, 'tile');
        Object.assign(n.style, { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px' }); document.body.appendChild(n);
        n.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px)', opacity: 1, offset: 0.85 }, { transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px)', opacity: 0 }],
          { duration: 420, delay: 600 + i * 110, easing: 'cubic-bezier(.25,.9,.35,1)', fill: 'both' }).onfinish = () => n.remove();
        setTimeout(() => n.remove(), 1800);
      }
    });
    // the new cards stay hidden under the old ones until their own deal lands
    document.querySelectorAll(root + '.xv-slot[data-i] .xv-card').forEach((c, i) => c.animate([{ opacity: 0 }, { opacity: 0, offset: 0.99 }, { opacity: 1 }], { duration: 600 + i * 110 + 380, fill: 'none' }));
  }
  function banner(text, tv, cls) {
    const d = document.createElement('div'); d.className = 'xv-banner' + (tv ? ' tv' : '') + (cls ? ' ' + cls : ''); d.innerHTML = K().paint ? K().paint(text) : text;
    document.body.appendChild(d); setTimeout(() => d.remove(), 2400);
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return false;
    const A = K(), CT = C(), quiet = !tv && v.tvs, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    let claimed = false;
    evs.forEach(e => {
      if (e.type === 'deal') { if (!quiet) A.sfx('deal', 0.6); }
      else if (e.type === 'go' || e.type === 'turn') {
        if (!tv && e.who === v.me) { A.sfx('yourturn', 0.7); buzz([50, 30, 50]); }
        else if (tv) A.sfx('turn', 0.35);
      } else if (e.type === 'draw') {
        if (tv || !quiet || e.who === v.me) A.sfx('deal', e.wild ? 0.7 : 0.45);
        setTimeout(() => flyCard(e, v, tv), 40);
        if (e.wild && (tv || e.who === v.me)) A.sfx('wild', 0.5);
      } else if (e.type === 'claim') {
        claimed = true;
        const big = e.len >= 5, mine = e.who === v.me, loud = tv || !quiet || mine, len = e.len;
        const dropMs = len * 90 + 460, wait = Math.max(0, qAt - Date.now());
        // the route itself stays hidden until its cars have landed (set before this render: no blink)
        xv.fresh[e.r] = { t: Date.now(), hide: wait + FLY + dropMs };
        q(() => { payFly(e, v, tv); if (loud) A.sfx('chip', 0.5); }, FLY);
        q(() => { dropCars(e, v, tv); if (loud) { A.sfx('rattle', 0.5 + len * 0.06); setTimeout(() => A.sfx(big ? 'honk' : 'thump', big ? 0.8 : 0.5), len * 90 + 120); } if (big && CT && CT.shake && (tv || mine)) setTimeout(() => CT.shake(len >= 6 ? 2 : 1, false), len * 90); }, dropMs);
        q(() => ptsPill(e, v, tv), 800);
        const bl = !tv && (e.blocked || []).find(b => b.who === v.me);
        if (bl) {
          const t = X().TK[bl.id];
          q(() => { A.sfx('blocked', 0.8); if (CT && CT.shake) CT.shake(bl.cut ? 2 : 1, true); buzz([120, 60, 120]); 
            xv.hurt[bl.id] = Date.now(); xv.float[bl.id] = { t: Date.now(), kind: 'bad', txt: bl.cut ? '⛔ Hết lối!' : '⛔ ' + esc(e.who) + ' chặn' }; if (xv.render) { xv.render(); setTimeout(() => xv.render && xv.render(), 3600); } }, 1400);
        }
        if (!tv && mine && (e.done || []).filter(Boolean).length) {
          q(() => {
            let top = 0;
            e.done.forEach(id => { const t = X().TK[id]; if (!t) return; top = Math.max(top, t.pts); xv.lit[t.a] = xv.lit[t.b] = Date.now(); xv.float[id] = { t: Date.now(), kind: 'ok' + (t.pts >= 12 ? ' big' : ''), txt: '✓ Xong! +' + t.pts }; });
            // a long ticket (12+) gets the burst and the fanfare; a short one just the chip and the float
            if (top >= 12) { A.sfx('chipsWin', 0.6 + Math.min(0.4, (top - 12) / 20)); buzz([40, 40, 40, 40, 160]); if (CT && CT.confetti) CT.confetti(Math.min(120, 30 + top * 4)); }
            else { A.sfx('chip', 0.6); buzz([40, 40, 80]); }
            if (xv.render) { xv.render(); setTimeout(() => xv.render && xv.render(), 3100); }
          }, 1600);
        }
        if (!tv && xv.render) setTimeout(() => xv.render(), Math.max(0, qAt - Date.now()) + 50);
      } else if (e.type === 'tickets') { if (tv || !quiet || e.who === v.me) A.sfx('flip', 0.5); if (tv) q(() => A.toast('🎫 ' + esc(e.who) + ' rút vé'), 300); }
      else if (e.type === 'reshuffle') { if (tv || !quiet) A.sfx('shuffle', 0.5); q(() => redeal(e, tv), 1300); }
      else if (e.type === 'last') { q(() => { if (tv || !quiet) A.sfx('gong', 0.8); banner('🏁 Lượt cuối!<small>' + esc(e.who) + ' còn ' + e.cars + ' toa</small>', tv); }, 2400); }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        if (tv || !quiet || won) A.sfx('win', 0.8);
        if (tv || won) setTimeout(() => CT && CT.confetti(110), 3500);
        // the last place gets a little groan, not the fanfare
        const rows = v.final && v.final.rows, me = rows && rows.find(r => r.name === v.me), lastP = rows && Math.max(...rows.map(r => r.place));
        if (!tv && me && rows.length > 1 && me.place === lastP && me.place > 1) setTimeout(() => A.sfx('blocked', 0.4), 2800);
      }
    });
    return claimed;
  }

  /* ---------- taps ---------- */
  function zoomTo(x, y) { xv.zoom = { x: Math.max(70, Math.min(290, x)), y: Math.max(95, Math.min(360, y)), k: 2.2 }; }
  // the map glides to its new frame (250 ms) instead of snapping
  function glide(from) {
    const svg = document.querySelector('.pk-ph.xv .xv-svg'); if (!svg || !from) return;
    const to = svg.getAttribute('viewBox'); if (to === from) return;
    const a = from.split(' ').map(Number), b = to.split(' ').map(Number), t0 = performance.now();
    const step = now => {
      const s = document.querySelector('.pk-ph.xv .xv-svg'); if (!s) return;
      const k = Math.min(1, (now - t0) / 250), e = 1 - Math.pow(1 - k, 3);
      s.setAttribute('viewBox', k < 1 ? a.map((n, i) => (n + (b[i] - n) * e).toFixed(2)).join(' ') : s.getAttribute('data-vb') || to);
      if (k < 1) requestAnimationFrame(step);
    };
    svg.setAttribute('viewBox', from); requestAnimationFrame(step);
  }
  function rezoom(ctx, change) {
    const from = vbOf(xv.zoom); change(); ctx.render();
    const s = document.querySelector('.pk-ph.xv .xv-svg'); if (s) s.setAttribute('data-vb', vbOf(xv.zoom));
    glide(from);
  }
  // the free route nearest a tap (a double's two sides lie side by side: the nearer side wins, not paint order)
  function nearestRoute(v, x, y) {
    const owner = v.owner || {}, n = (v.order || []).length;
    let best = null, bd = 1e9;
    X().ROUTES.forEach(r => {
      if (owner[r.id] || (r.twin && owner[r.twin] && n <= 3)) return;
      const c = geo(r).cars;
      for (let i = 0; i < c.length; i++) {
        const p = c[i], q = c[i + 1] || p, dx = q.x - p.x, dy = q.y - p.y, L = dx * dx + dy * dy;
        const k = L ? Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / L)) : 0;
        const d = Math.hypot(x - (p.x + k * dx), y - (p.y + k * dy));
        if (d < bd) { bd = d; best = r.id; }
      }
    });
    return bd <= 12 ? best : null;
  }
  function tapPoint(el) {
    const svg = el && el.closest('svg'), m = svg && svg.getScreenCTM(); if (!m || !xv.tapAt) return null;
    const p = svg.createSVGPoint(); p.x = xv.tapAt.x; p.y = xv.tapAt.y; return p.matrixTransform(m.inverse());
  }
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'xv-guide') { xv.guide = !xv.guide; ctx.render(); return; }
    if (a === 'xv-endsel') { xv.endSel = el.dataset.n; K().sfx('tick', 0.4); ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'xv-tixopen') { xv.tixOpen = !xv.tixOpen; K().sfx('flip', 0.3); ctx.render(); return; }
    if (a === 'xv-tk') { xv.tsel = xv.tsel === el.dataset.id ? null : el.dataset.id; xv.tixOpen = false; K().sfx('tick', 0.4); ctx.render(); return; }
    if (a === 'xv-keep') { keepSet(v); xv.keep[el.dataset.id] = !xv.keep[el.dataset.id]; K().sfx('flip', 0.3); ctx.render(); return; }
    if (a === 'xv-keepgo') { const k = keepSet(v), ids = v.offer.filter(t => k[t.id]).map(t => t.id); if (ids.length < v.minKeep) return; K().sfx('chip', 0.6); ctx.send({ type: 'keep', ids }); return; }
    if (a === 'xv-zout') { rezoom(ctx, () => { xv.zoom = null; }); return; }
    if (a === 'xv-map') { // the map's background: zoom in on that spot, or back out
      if (xv.zoom) { rezoom(ctx, () => { xv.zoom = null; }); return; }
      const qq = tapPoint(el); if (!qq) return;
      K().sfx('tick', 0.3); rezoom(ctx, () => zoomTo(qq.x, qq.y)); return;
    }
    if (a === 'xv-route') {
      const pt = tapPoint(el), id = (pt && nearestRoute(v, pt.x, pt.y)) || el.dataset.r; if (!X().RT[id]) return;
      if (xv.sel === id) { xv.sel = null; xv.pay = null; ctx.render(); return; }
      K().sfx('blip', 0.5);
      rezoom(ctx, () => { xv.sel = id; xv.pay = null; xv.tsel = null; const g = geo(X().RT[id]); if (!xv.zoom) zoomTo(g.mid[0], g.mid[1]); });
      return;
    }
    if (a === 'xv-cancel') { rezoom(ctx, () => { xv.sel = null; xv.pay = null; xv.zoom = null; }); return; }
    if (a === 'xv-pay') { // change how you pay: a colour (grey routes), or one more Đầu Máy (round and round)
      const r = X().RT[xv.sel], st = routeState(v, r); if (!st || !st.pay) return;
      const c = el.dataset.c, ops = st.ops;
      if (c === 'loco') {
        const same = ops.filter(p => p.color === st.pay.color || !p.color).sort((x, y) => x.loco - y.loco);
        const i = same.findIndex(p => p.loco === st.pay.loco && p.color === st.pay.color); xv.pay = same[(i + 1) % same.length];
      } else xv.pay = ops.filter(p => p.color === c).sort((x, y) => x.loco - y.loco)[0] || xv.pay;
      K().sfx('chip', 0.4); ctx.render(); return;
    }
    if (a === 'xv-claim') {
      const r = X().RT[xv.sel], st = routeState(v, r); if (!st || !st.pay) return;
      ctx.send({ type: 'build', r: r.id, pay: st.pay }); rezoom(ctx, () => { xv.sel = null; xv.pay = null; xv.zoom = null; }); return;
    }
    if (a === 'xv-draw') { const f = el.dataset.from; ctx.send({ type: 'draw', from: f === 'deck' ? 'deck' : +f }); return; }
    if (a === 'xv-tickets') { K().sfx('flip', 0.5); xv.sel = null; ctx.send({ type: 'tickets' }); }
  }

  window.XuyenVietUI = {
    phone, tvHTML, onAct, phoneModal,
    onEvents: (evs, v, ctx, first) => { events(evs, v, ctx, first, false); },
    // the shell draws the big screen first, then hands over the events: a claim marks its route hidden and redraws at
    // once, in the same task, so the route never shows before its cars drop
    tvEvents: (evs, v, first, rerender) => {
      const L0 = xv.seen || 0, fresh = evs.filter(e => e.seq > L0); xv.seen = evs.length ? evs[evs.length - 1].seq : L0;
      if (events(fresh, v, null, first, true) && rerender) rerender();
    },
    lobbyOptsHTML: (v, attr) => { const o = v.xvOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o); return '<div class="pk-opts">' + R('cars', 'Số toa mỗi người', [[30, '30'], [40, '40'], [45, '45']]) + R('turnSec', 'Mỗi lượt', [[0, 'Không giờ'], [45, '45s'], [60, '60s'], [90, '90s']]) + '</div>'; },
    rulesHTML: rules,
    // the recorder's pace per move: a build waits for its whole show (cards fly, cars drop, points pop) before the next move
    recGapFor: (S, m) => (m.type === 'build' ? Math.max(2200, 1600 + ((X().RT[m.r] || {}).len || 0) * 160) : ({ draw: 700, keep: 1000, tickets: 1200 })[m.type] || 1200),
    _state: xv, _geo: geo
  };
})();
