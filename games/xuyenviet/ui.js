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
  const xv = { guide: false, sel: null, pay: null, zoom: null, tsel: null, keep: null, offerKey: '', ofocus: null, seen: 0, endSel: null, endT: null, endTimers: [], fresh: {}, lit: {}, hurt: {}, float: {}, tixOpen: false, tapAt: null, gl: null, turnWho: null };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const CARD_ART = { do: 'card-do', cam: 'card-cam', vang: 'card-vang', luc: 'card-luc', lam: 'card-lam', tim: 'card-tim', trang: 'card-trang', den: 'card-den', loco: 'card-daumay' };
  // the route colours exactly (the card bands use the same), and a symbol per colour for colour-blind players
  const HEX = { do: '#d8343a', cam: '#f08a24', vang: '#f4c430', luc: '#2e9e55', lam: '#2a6fd6', tim: '#9b4fd0', trang: '#fffaf0', den: '#2a2a2e', xam: '#b3ab9c', loco: '#ffd34d' };
  const SYM = { do: '♥︎', cam: '▲', vang: '★', luc: '♣︎', lam: '◆', tim: '✿', trang: '○', den: '■', loco: '⚙︎' };
  const ORDER = ['do', 'cam', 'vang', 'luc', 'lam', 'tim', 'trang', 'den', 'loco'];
  const MAP = () => X().MAPS[xv.map] || X().MAPS.vn;
  const cn = id => MAP().CITIES[id].name;
  const NB = s => String(s).replace(/ /g, ' ');
  // a ticket's two cities in one order everywhere (offer, panel, list, end, moments): the shorter name first
  const tord = t => (cn(t.a).length > cn(t.b).length ? [t.b, t.a] : [t.a, t.b]);
  const tname = t => tord(t).map(cn).join(' – ');
  const tnameNb = t => tord(t).map(id => NB(cn(id))).join(' – ');
  const rname = r => cn(r.a) + ' – ' + cn(r.b);
  const rnameNb = r => NB(cn(r.a)) + ' – ' + NB(cn(r.b));
  // a log line: city names never split, the points stay with their route
  const NBRE = {};
  const nbLog = m => { const k = MAP().id; if (!(k in NBRE)) { const l = Object.values(MAP().CITIES).map(c => c.name).filter(n => n.indexOf(' ') > 0).sort((a, b) => b.length - a.length); NBRE[k] = l.length ? new RegExp(l.join('|'), 'g') : null; }
    return (NBRE[k] ? m.replace(NBRE[k], NB) : m).replace(/ – /g, '\u00a0– ').replace(/ · /g, '\u00a0· '); };
  const RM = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const colorOf = (v, n) => { const p = v.players.find(q => q.name === n); return (p && p.color) || '#ccc'; };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.xv-svg')) xv.tapAt = { x: e.clientX, y: e.clientY }; }, true);

  /* ---------- the map ---------- */
  // Each map's art. frame: the core box every screen keeps in sight (every city and route; on Việt Nam both Hoàng Sa
  // and Trường Sa). A screen wider or taller than the frame sees more around it, never less (grow: the share of the
  // extra room that goes left / on top). tix: where your tickets sit (empty sea or land, map units; null runs to the
  // screen's edge; at: the edge the panel hangs from). zk: how far a tap zooms in. lbl: label sides and nudges.
  const MART = {};
  const AR = () => MART[MAP().id] || MART.vn;
  const pj = id => (lon, lat) => X().MAPS[id].proj(lat, lon);
  const poly = (P, pts) => pts.map(p => P(p[0], p[1]).join(',')).join(' ');
  const BASES = {};
  const base = () => { const k = MAP().id; return BASES[k] || (BASES[k] = AR().base()); };
  const VN = [[102.14, 22.40], [102.48, 22.77], [102.98, 22.45], [103.32, 22.78], [103.65, 22.62], [103.97, 22.50], [104.35, 22.72], [104.75, 22.82], [105.05, 23.10], [105.32, 23.38], [105.65, 23.18], [106.00, 22.98], [106.45, 22.90], [106.75, 22.85], [106.70, 22.45], [106.75, 22.10], [107.05, 21.85], [107.40, 21.65], [107.97, 21.53],
    [107.75, 21.30], [107.40, 21.05], [107.15, 20.95], [106.80, 20.70], [106.75, 20.35], [106.40, 19.95], [105.95, 19.70], [105.80, 19.25], [105.85, 18.80], [106.10, 18.40], [106.45, 18.05], [106.65, 17.55], [107.00, 17.10], [107.40, 16.75], [107.75, 16.45], [108.25, 16.10], [108.50, 15.70], [108.85, 15.30], [109.05, 14.60], [109.20, 13.90], [109.30, 13.30], [109.45, 12.85], [109.20, 12.20], [109.20, 11.70], [108.95, 11.30], [108.60, 11.10], [108.20, 10.85], [107.60, 10.55], [107.10, 10.35], [106.75, 10.20], [106.60, 9.85], [106.20, 9.40], [105.70, 9.05], [105.30, 8.70], [104.85, 8.58], [104.80, 9.00], [104.85, 9.60], [105.00, 10.00], [104.75, 10.20], [104.48, 10.38],
    [104.60, 10.55], [105.05, 10.90], [105.35, 10.85], [105.85, 10.95], [106.15, 11.05], [106.00, 11.40], [106.20, 11.75], [106.45, 11.95], [106.80, 12.15], [107.35, 12.30], [107.55, 12.70], [107.50, 13.30], [107.45, 13.90], [107.55, 14.40], [107.50, 14.70],
    [107.55, 15.25], [107.25, 15.75], [107.00, 16.10], [106.80, 16.45], [106.55, 16.70], [106.25, 17.05], [105.90, 17.40], [105.65, 17.90], [105.25, 18.30], [104.90, 18.70], [104.45, 19.05], [104.05, 19.30], [104.20, 19.70], [104.65, 19.95], [104.45, 20.30], [104.10, 20.70], [103.60, 20.75], [103.25, 20.85], [102.95, 21.25], [102.85, 21.70], [102.65, 22.00]];
  const COAST = VN.slice(18, 59);   // Móng Cái round the coast to Hà Tiên
  const LAND = [[96, 29], [122, 29], [122, 25.5], [118.5, 24.4], [116.5, 23.2], [115, 22.6], [114.2, 22.35], [113.5, 22.2], [112.5, 21.85], [111.5, 21.55], [110.6, 21.4], [110.35, 20.95], [110.15, 20.3], [109.85, 20.45], [109.75, 21.0], [109.6, 21.55], [109.0, 21.62], [108.5, 21.58]]
    .concat(COAST, [[104.2, 10.55], [103.6, 10.5], [103.45, 10.7], [103.1, 11.2], [102.95, 11.65], [102.6, 12.15], [102.2, 12.25], [101.5, 12.6], [100.95, 12.75], [100.9, 13.45], [100.05, 13.4], [99.95, 12.3], [99.2, 10.4], [99.7, 8.9], [100.4, 7.1], [100.1, 4.5], [96, 4.5]]);
  const HAINAN = [[110.7, 20.15], [111.05, 19.65], [110.55, 18.8], [110.05, 18.4], [109.5, 18.2], [108.7, 18.5], [108.65, 19.2], [109.25, 19.85], [109.95, 20.05]];
  const PHUQUOC = [[103.85, 10.42], [104.08, 10.38], [104.05, 10.05], [103.95, 9.98]];
  const HOANGSA = [[111.2, 16.55], [111.6, 16.45], [111.95, 16.6], [112.3, 16.85], [111.75, 16.95], [111.45, 16.75]];
  const TRUONGSA = [[112.9, 9.9], [113.4, 9.45], [113.9, 9.75], [113.5, 8.95], [114.1, 9.05], [112.6, 9.3]];
  function baseVN() {
    const P = pj('vn');
    const dots = l => l.map((p, i) => { const q = P(p[0], p[1]); return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + (i % 2 ? 1.5 : 2.1) + '"/>'; }).join('');
    const t = (lon, lat, s, cls) => { const q = P(lon, lat); return '<text class="' + cls + '" x="' + q[0] + '" y="' + q[1] + '">' + s + '</text>'; };
    return '<rect class="xv-sea" x="-400" y="-300" width="1160" height="1100"/>' +
      '<polygon class="xv-land" points="' + poly(P, LAND) + '"/><polygon class="xv-land" points="' + poly(P, HAINAN) + '"/>' +
      '<polygon class="xv-vn" points="' + poly(P, VN) + '"/><polygon class="xv-vn isl" points="' + poly(P, PHUQUOC) + '"/>' +
      '<circle class="xv-vn isl" cx="' + P(106.6, 8.7)[0] + '" cy="' + P(106.6, 8.7)[1] + '" r="1.8"/>' +
      '<g class="xv-isl">' + dots(HOANGSA) + dots(TRUONGSA) + '</g>' +
      t(111.75, 17.45, 'Hoàng Sa', 'xv-isn') + t(113.35, 10.3, 'Trường Sa', 'xv-isn') +
      t(111.8, 18.45, 'BIỂN ĐÔNG', 'xv-sean') + t(103.0, 8.75, 'Vịnh Thái Lan', 'xv-seas') +
      t(103.55, 15.6, 'LÀO', 'xv-ctry') + t(103.45, 12.95, 'CAM-PU-CHIA', 'xv-ctry') + t(108.9, 23.15, 'TRUNG QUỐC', 'xv-ctry');
  }
  // where each city's name goes: side (l r t b) and a nudge; a short form where the map is crowded
  const LBL_VN = {
    laocai: { side: 'l' }, hagiang: { side: 't' }, caobang: { side: 'r' }, langson: { side: 'r' },
    dienbien: { side: 'b', dx: -3 }, sonla: { side: 'r', dx: -1, dy: 8 }, thainguyen: { side: 'l', dy: -1 }, hanoi: { side: 't', dy: -1 },
    haiphong: { side: 'r', dy: 1 }, halong: { side: 'r', dy: -2 }, namdinh: { side: 'r', dy: 2 }, ninhbinh: { side: 'l', dx: 1, dy: -5 },
    thanhhoa: { side: 'l', dy: 2 }, vinh: { side: 'l' }, donghoi: { side: 'l' }, hue: { side: 'l', dy: -2 }, danang: { side: 'r', dy: -2 },
    hoian: { side: 'r', dy: 1 }, quangngai: { side: 'r' }, quynhon: { side: 'r' }, kontum: { side: 'l', dy: -2 }, pleiku: { side: 'l', dy: 2 },
    bmt: { side: 'l', s: 'BMT' }, nhatrang: { side: 'r' }, dalat: { side: 'b', dx: -4 }, phanthiet: { side: 'r', dy: 2 },
    vungtau: { side: 'b' }, hcm: { side: 't', dx: 7 }, tayninh: { side: 't', dx: -6 }, cantho: { side: 'b', dx: 3 },
    rachgia: { side: 'l' }, camau: { side: 'l' }, vientiane: { side: 'b', dx: 6 }, phnompenh: { side: 'l' }
  };
  // a wide phone (390×650) is height-bound: the extra width goes on the left, over Lào and Cam-pu-chia, and the tickets
  // sit there; a tall one keeps them over the sea between Hoàng Sa and Trường Sa (the zone with room for more wins)
  MART.vn = { frame: [-10.5, 6, 380, 448], grow: [1, 0.5], tix: [{ x0: 262, x1: null, y0: 218, y1: 388, at: 'top' }, { x0: null, x1: -9, y0: 40, y1: null, at: 'top' }], zk: 2.2, lbl: LBL_VN, base: baseVN };
  /* Europe and the world: simplified coastlines (lon, lat), drawn on the same paper. The land is one big outline per
     continent; seas inside it (the Mediterranean, the Baltic, the Black Sea...) are laid over it */
  // a land outline with its inland seas cut out (even-odd: the sea shows through, the coast is inked)
  const dPath = (P, pts) => 'M' + pts.map(p => P(p[0], p[1]).join(' ')).join('L') + 'Z';
  const holeP = (P, outer, holes, cls) => '<path class="' + (cls || 'xv-vn') + '" fill-rule="evenodd" d="' + dPath(P, outer) + holes.map(h => dPath(P, h)).join('') + '"/>';
  const landP = (P, pts, cls) => '<polygon class="' + (cls || 'xv-vn') + '" points="' + poly(P, pts) + '"/>';
  const txt = (P, lon, lat, s, cls) => { const q = P(lon, lat); return '<text class="' + cls + '" x="' + q[0] + '" y="' + q[1] + '">' + s + '</text>'; };
  const EU_SCAN = [[10.5, 57.5], [11.8, 58], [10.5, 59.4], [9, 58.8], [7.5, 58], [6, 58.1], [5.5, 59], [5, 60], [5, 62], [8.5, 63], [10, 64], [12, 66], [15, 69], [20, 70.5], [28, 71.2], [33, 70], [41, 67.8], [44, 68.5], [55, 68.5], [70, 73], [70, 75]];
  const EU_MAIN = [[70, 75], [70, 0], [-30, 0], [-10, 25], [-9.8, 30.5], [-9.6, 32.2], [-8.5, 33.3], [-6.9, 34], [-6, 35.7], [-5.3, 35.9], [-2.9, 35.3], [-1.5, 35.2], [0, 35.9], [3, 36.8], [5, 36.8], [8.5, 36.9], [9.5, 37.3], [10.2, 37.2], [11.1, 37], [10.5, 36.5], [11.1, 35.2], [10.5, 34.1], [11.5, 33.2], [13, 32.9], [15.2, 32.3], [15.5, 31.5], [19, 30.3], [20, 31], [20.1, 32.2], [23, 32.6], [25, 31.6], [29, 30.9], [30, 31.3], [31, 31.6], [32.3, 31.2], [34.4, 31.4], [34.9, 32.5], [35.5, 33.5], [35.9, 34.5], [35.8, 35.6], [36, 36.8], [34, 36.3], [32, 36.6], [30.5, 36.7], [29.6, 36.2], [28.2, 36.7], [27.4, 37], [27.2, 37.9], [26.9, 39], [26.2, 39.4], [26.4, 40.2], [26, 40.8], [24.3, 40.8], [23.7, 40.2], [22.6, 40.3], [22.9, 39.4], [23.2, 38.4], [24, 37.7], [23.2, 38], [22.8, 37.6], [23, 36.8], [22.5, 36.4], [21.6, 37.3], [21.1, 38.3], [20.7, 38.8], [20, 39.6], [19.3, 40.4], [19.5, 41], [19.4, 41.8], [18.5, 42.4], [17.5, 43], [16, 43.5], [15.1, 44.4], [14.3, 45.3], [13.6, 45], [13.7, 45.6], [13, 45.7], [12.3, 45.3], [12.4, 44.3], [13.6, 43.5], [14.5, 42.2], [15.9, 41.9], [17, 41.2], [18.4, 40.6], [18.5, 40.1], [17, 40.5], [16.6, 39.7], [17.2, 39], [16.6, 38.4], [15.7, 37.9], [16.1, 38], [15.8, 39], [15.7, 40], [15, 40.2], [14, 40.8], [13, 41.2], [12.2, 41.8], [11.2, 42.4], [10.5, 43], [10, 44], [8.8, 44.4], [7.5, 43.8], [6.3, 43.1], [5, 43.4], [4, 43.5], [3.1, 43], [3.2, 41.9], [1, 41.1], [0.5, 40.6], [-0.3, 39.5], [0.2, 38.8], [-0.6, 38.6], [-0.5, 37.6], [-2, 36.8], [-4.5, 36.7], [-5.6, 36], [-6.4, 36.8], [-7.5, 37.1], [-8.8, 37], [-8.8, 38.5], [-9.5, 38.8], [-8.8, 40.5], [-8.9, 42], [-9.3, 43], [-8.3, 43.4], [-7, 43.6], [-5, 43.5], [-3, 43.4], [-1.5, 43.5], [-1.2, 45], [-1.2, 46.2], [-2.2, 47], [-2.5, 47.3], [-4.3, 47.8], [-4.7, 48.4], [-3, 48.8], [-1.6, 48.7], [-1.9, 49.7], [-1.4, 49.7], [-1.2, 49.4], [0.2, 49.7], [1.6, 50.2], [1.6, 50.9], [2.5, 51.1], [3.5, 51.4], [4.2, 52], [4.7, 52.5], [5, 53.2], [6, 53.4], [7, 53.5], [8.5, 53.6], [8.9, 54], [8.6, 54.9], [8.1, 55.5], [8.1, 56.5], [8.5, 57.1], [9.5, 57.1]];
  const BALTIC = [[10.6, 57.2], [10.4, 56.2], [9.8, 55.5], [10, 55], [10, 54.5], [10.8, 54.3], [11, 54], [12.5, 54.4], [14, 53.9], [15, 54.1], [17, 54.7], [18.4, 54.8], [18.6, 54.4], [19.5, 54.4], [20, 54.9], [21.2, 55.2], [21.1, 55.7], [21, 56.2], [21, 57], [22, 57.6], [23.3, 57], [24.2, 57.3], [24.3, 58.2], [23.5, 58.5], [23.5, 59.2], [24, 59.4], [28, 59.5], [28.5, 59.8], [29.5, 60.1], [28, 60.5], [26, 60.4], [24, 60], [22.5, 60], [21.5, 60.7], [21.4, 61.8], [21.5, 63.2], [23.5, 63.8], [25.3, 64.8], [25, 65.6], [22, 65.5], [21.5, 64.5], [20, 63.6], [18.5, 63], [17.3, 62.3], [17.5, 61], [19, 60], [18, 59.3], [16.6, 58.6], [16.5, 57.5], [16, 56.2], [14.5, 56.2], [14.2, 55.4], [12.8, 55.5], [12.5, 56.5], [11.9, 57.6]];
  const BLACKSEA = [[28, 41.6], [29, 41.1], [31, 41.1], [33, 42], [35, 42], [36.5, 41.3], [38, 41], [40, 41], [41.6, 41.6], [41.5, 42.6], [40, 43.4], [38.5, 44.3], [37.5, 44.7], [36.6, 45.2], [35.5, 45.1], [34.9, 44.8], [33.5, 44.5], [32.5, 45.4], [33.5, 46], [31.5, 46.6], [30.7, 46.5], [29.7, 45.5], [28.7, 44.3], [28, 43.3], [27.9, 42.6]];
  const AZOV = [[35.5, 45.3], [36.6, 45.4], [38, 46.7], [39.3, 47.1], [37.5, 47], [35.2, 46.4], [34.9, 45.9]];
  const CASPIAN = [[47, 45], [49, 46.5], [51.5, 47], [53, 46.8], [53, 45.2], [51.3, 44.5], [50.3, 44.4], [51, 43], [52.7, 41.8], [54, 40.8], [53.8, 38.5], [51, 36.8], [49, 37.6], [48.8, 38.8], [49.5, 40.3], [47.6, 42], [47.5, 43], [47, 44.2]];
  // Africa and the Middle East: the same coast, drawn in the neighbours' colour over the main outline
  const EU_AFR = [[36, 36.8], [50, 37], [50, 0], [-30, 0], [-10, 25], [-9.8, 30.5], [-9.6, 32.2], [-8.5, 33.3], [-6.9, 34], [-6, 35.7], [-5.3, 35.9], [-2.9, 35.3], [-1.5, 35.2], [0, 35.9], [3, 36.8], [5, 36.8], [8.5, 36.9], [9.5, 37.3], [10.2, 37.2], [11.1, 37], [10.5, 36.5], [11.1, 35.2], [10.5, 34.1], [11.5, 33.2], [13, 32.9], [15.2, 32.3], [15.5, 31.5], [19, 30.3], [20, 31], [20.1, 32.2], [23, 32.6], [25, 31.6], [29, 30.9], [30, 31.3], [31, 31.6], [32.3, 31.2], [34.4, 31.4], [34.9, 32.5], [35.5, 33.5], [35.9, 34.5], [35.8, 35.6]];
  const GB = [[-5.7, 50.05], [-4, 50.4], [-3, 50.7], [-1, 50.8], [1.4, 51.2], [1.7, 52.6], [0.3, 53.4], [-0.2, 54.2], [-1.2, 54.6], [-1.6, 55.6], [-2.1, 56], [-2.8, 56.3], [-1.8, 57.5], [-3.2, 58.6], [-5, 58.6], [-5.5, 57.5], [-5.6, 56.4], [-4.8, 55.5], [-5, 54.8], [-3.3, 54.9], [-3, 53.9], [-3, 53.3], [-4.6, 53.3], [-4.1, 52.8], [-4.1, 52.3], [-5.3, 51.8], [-4, 51.6], [-3, 51.4], [-4.2, 51.2]];
  const IE = [[-6, 52.2], [-6, 53.3], [-6.2, 54], [-5.5, 54.6], [-6.2, 55.3], [-7.5, 55.2], [-8.4, 54.9], [-8.5, 54.3], [-10, 54.2], [-9.8, 53.4], [-9, 53.2], [-9.9, 52.2], [-9.6, 51.6], [-8.5, 51.6], [-7, 52.1]];
  const ICE = [[-22.5, 63.8], [-24, 64.8], [-22, 65.5], [-24, 66.4], [-16, 66.5], [-13.6, 65.2], [-15, 64.3], [-18.7, 63.4]];
  const EU_ISL = [GB, IE, ICE,
    [[9.4, 43], [9.5, 42.1], [9.2, 41.4], [8.6, 41.7], [8.6, 42.4]], [[9.7, 41.1], [9.8, 40], [9.6, 39.1], [8.4, 38.9], [8.4, 40.6], [8.2, 40.9]],
    [[12.4, 38.1], [15.6, 38.3], [15.1, 37.2], [15.1, 36.7], [14.3, 37], [12.5, 37.6]], [[23.5, 35.6], [26.3, 35.3], [26, 35], [24.7, 34.9], [23.5, 35.2]],
    [[32.3, 35.1], [33, 35.4], [34.6, 35.7], [34, 34.98], [33, 34.6], [32.4, 34.7]], [[2.4, 39.6], [3.1, 39.95], [3.45, 39.7], [3.1, 39.3], [2.7, 39.5]],
    [[11, 55.7], [12.1, 56.1], [12.6, 55.7], [12.2, 55.2], [11.8, 54.95], [11.2, 55.2]], [[9.7, 55.5], [10.5, 55.6], [10.8, 55.3], [10.6, 55], [10, 55.1]],
    [[18.1, 57.3], [18.7, 57.9], [19.1, 57.8], [18.8, 57.1]]];
  function baseEU() {
    const P = pj('eu');
    return '<rect class="xv-sea" x="-600" y="-400" width="1600" height="1300"/>' +
      holeP(P, EU_SCAN.concat(EU_MAIN), [BALTIC, BLACKSEA, AZOV, CASPIAN, W_RED]) + holeP(P, EU_AFR, [W_RED], 'xv-land') +
      EU_ISL.map(l => landP(P, l, 'xv-vn isl')).join('') +
      txt(P, -7.6, 47.2, 'ĐẠI TÂY', 'xv-sean') + txt(P, -7.6, 46.4, 'DƯƠNG', 'xv-sean') + txt(P, 4.6, 57.4, 'BIỂN BẮC', 'xv-sean') + txt(P, 5.6, 39.4, 'ĐỊA TRUNG HẢI', 'xv-sean') +
      txt(P, 34.6, 43.4, 'BIỂN ĐEN', 'xv-sean') + txt(P, 18.5, 33.6, 'CHÂU PHI', 'xv-ctry');
  }
  const LBL_EU = { peterburg: { side: 'r', s: 'Pê-téc-bua' }, lisboa: { side: 'b' }, dublin: { side: 't' }, venezia: { side: 'l' } };
  // tixPx: the band under the frame is only as tall as the ticket panel (fitVB keeps that much room below the cities)
  MART.eu = { frame: [-2, 30, 386, 334], grow: [0.5, 0.35], tfs: 11, efs: 15, tixPx: 66, tix: { x0: null, x1: null, y0: 364, y1: null, at: 'bottom' }, zk: 2.4, lbl: LBL_EU, base: baseEU };

  const W_AM = [[-140, 72], [-140, 76], [-122, 76], [-120, 72], [-125, 71], [-110, 69], [-95, 69], [-90, 68.5], [-82, 66.5], [-80, 63], [-75, 62.5], [-65, 60], [-64, 57], [-61, 56], [-56, 52], [-59, 48], [-66, 45], [-70, 43.5], [-70, 41.7], [-74, 40.5], [-76, 38], [-76, 35], [-78, 34], [-81, 31.5], [-80.2, 27], [-80.4, 25.2], [-81.8, 26], [-82.8, 28], [-84, 30], [-86, 30.4], [-89, 30.2], [-90, 29.2], [-94, 29.6], [-97.2, 27.8], [-97.6, 25], [-97.8, 22], [-96, 19], [-94.5, 18.2], [-91, 19], [-90.4, 21], [-87, 21.5], [-87.6, 18.5], [-88.5, 16], [-84, 15.8], [-83.4, 14], [-83.7, 11], [-82, 9], [-79.5, 9.5], [-77.4, 8.6],
    [-75.5, 10.5], [-72, 12], [-70, 11.5], [-64, 10.6], [-61, 10], [-57, 6], [-52, 4.8], [-50, 1.5], [-48.5, -1], [-44, -2.5], [-39, -3.5], [-35, -5.5], [-35, -9], [-37, -12], [-39, -15], [-39.5, -18.5], [-40.5, -21], [-43, -23], [-48, -25.5], [-48.6, -28.5], [-51, -31], [-53, -34], [-57, -35], [-57.5, -38], [-62, -39], [-65, -41], [-65, -45], [-67.5, -46.5], [-68, -50], [-69, -52], [-68.5, -54.5], [-71.5, -54], [-74.5, -52], [-75.5, -47], [-74, -43], [-73.5, -38], [-72.5, -33], [-71.4, -30], [-71, -25], [-70.3, -18.5], [-75, -15.5], [-77, -12], [-79.5, -7.5], [-81.2, -6], [-80.4, -3.5], [-80, -1], [-80, 1], [-78.8, 1.8], [-77.3, 4], [-77.5, 7], [-78, 8.5], [-80, 7.5], [-81.5, 8.2], [-83.5, 8.5], [-85.7, 10], [-86, 12], [-87.5, 13], [-91.5, 14], [-94, 16], [-96.5, 15.7], [-101, 17.5], [-105.5, 20.3], [-105.3, 23], [-109, 25.8], [-112.5, 29.5], [-114.7, 31.5], [-114, 30], [-110, 24], [-112, 24.8], [-114.5, 28], [-117, 32.5], [-120.5, 34.5], [-122.5, 37.5], [-124, 40.5], [-124.5, 43], [-124, 47], [-124.7, 48.4], [-123, 48.5], [-123.5, 49.5], [-127.5, 50.5], [-130.5, 54], [-133, 57], [-140, 59.5]];
  const W_HUDSON = [[-95, 58.8], [-94, 60.5], [-93, 63], [-90, 64], [-87, 64.5], [-82, 64], [-79, 62.5], [-77.5, 60], [-77, 58], [-76.8, 55.5], [-79, 54], [-79.8, 51.5], [-82.5, 52.8], [-85, 55.2], [-88.5, 56.8], [-92.5, 57.2]];
  const W_GREEN = [[-55, 82], [-30, 83], [-20, 80], [-20, 76], [-60, 76], [-60, 74], [-55, 72], [-52, 68.5], [-53.5, 66], [-50.5, 63], [-48, 61], [-44, 59.8], [-42, 62], [-40, 65], [-35, 66.3], [-24, 70], [-20, 72], [-20, 76]];
  const W_EURAF = [[185, 72], [180, 68], [175, 65], [170, 60], [163, 57], [162, 54], [156.5, 51], [156, 57], [152, 59], [143, 59.3], [137, 54], [141, 52.5], [140, 48], [135, 43.5], [132, 43], [130, 42.3], [129.5, 40.5], [128, 38.5], [129.4, 36], [126.5, 34.5], [126.2, 37], [124.7, 38], [125, 39.6], [121.5, 39], [122, 40.5], [119, 39.2], [117.7, 38.5], [119, 37.2], [122.5, 37], [120, 35], [121, 32], [122, 30.5], [121.5, 28], [119.5, 25.5], [117, 23.5], [114, 22.3], [110.5, 21.2], [110, 20.3], [109.6, 21.6], [108, 21.5], [106.7, 20.4], [105.7, 18.8], [106.7, 17.3], [108.3, 16], [109.2, 13.5], [109.2, 11.6], [107, 10.3], [105, 8.6], [104.8, 10.2], [103, 11.2], [101, 12.7], [100, 13.4], [99.2, 10.4], [100.4, 7.1], [100.3, 6], [101.3, 2.8], [103.5, 1.3], [104.2, 1.4], [103.4, 4], [103.4, 5.5], [102, 6.2], [100.6, 7.5], [99, 8], [98.3, 8.2], [98.5, 12], [97.7, 16.5], [96, 16.3], [94.3, 16], [94.5, 18.5], [92.3, 20.7], [91.8, 22.3], [90.5, 22], [88.5, 21.6], [87, 21.5], [86.9, 20.5], [85, 19.3], [82, 16.5], [80.2, 15.5], [80.3, 13], [79.8, 10.3], [78, 8.2], [77.3, 8.2], [76.3, 9.8], [74.8, 12.8], [73.5, 16], [72.8, 19.2], [72.6, 21.2], [70.3, 20.9], [68.9, 22.4], [67.4, 24], [66.5, 25.4], [61.6, 25.2], [57.3, 25.7], [56.3, 24.5], [59.8, 22.5], [58.5, 20.4], [57.7, 19], [55, 17], [52, 15.9], [48.6, 14], [45, 12.8], [43.4, 12.7], [43.2, 11.6], [44, 10.4], [51.2, 11.8], [51, 10.4], [49, 6], [47.8, 4.2], [46, 2], [43, -0.5], [41, -2], [39.3, -4.6], [39, -6.5], [39.6, -8.3], [40.5, -10.5], [40.6, -15], [37, -17.8], [35, -20], [35.5, -24], [32.9, -26], [32.4, -28.6], [31, -29.9], [27.9, -33], [25.6, -34], [22, -34.2], [20, -34.8], [18.4, -34.2], [18.3, -32.5], [17, -29], [15.3, -27], [14.5, -22.9], [11.8, -17.3], [12.5, -13.5], [13.8, -10.7], [13, -8.5], [12.2, -6], [11, -3.9], [9.3, -0.7], [9.5, 1], [9.8, 3.2], [8.7, 4.5], [6, 4.3], [4.3, 6.4], [1.8, 6.2], [-2, 4.7], [-4.5, 5.2], [-7.5, 4.4], [-10.5, 6.5], [-13.2, 8.4], [-15, 10.9], [-16.8, 12.4], [-17.4, 14.7], [-16.5, 16.2], [-16, 19.5], [-17, 21], [-15.3, 24], [-13.2, 27.5], [-10, 29.5], [-9.8, 30.5], [-9.6, 32.2], [-6.9, 34], [-6, 35.7], [-5.6, 36], [-6.4, 36.8], [-8.8, 37], [-9.5, 38.8], [-8.8, 40.5], [-9.3, 43], [-8.3, 43.4], [-1.5, 43.5], [-1.2, 46.2], [-2.2, 47], [-4.7, 48.4], [-1.9, 49.7], [-1.2, 49.4], [1.6, 50.9], [3.5, 51.4], [5, 53.2], [8.9, 54], [8.1, 56.5], [10.5, 57.5], [11.8, 58], [10.5, 59.4], [7, 58], [5, 59], [5, 62], [10, 64], [15, 69], [25, 71], [30, 70], [40, 68], [44, 68.5], [55, 68.5], [70, 73], [100, 77], [140, 73]];
  const W_MED = [[-5.5, 36.1], [-4.5, 36.7], [-2, 36.8], [-0.5, 37.6], [0.2, 38.8], [-0.3, 39.5], [1, 41.1], [3.2, 41.9], [3.1, 43], [6.3, 43.1], [8.8, 44.4], [10.5, 43], [12.2, 41.8], [15.7, 40], [16.1, 38], [17.2, 39], [18.5, 40.1], [15.9, 41.9], [13.6, 43.5], [12.3, 45.3], [13.7, 45.6], [16, 43.5], [19.4, 41.8], [20.7, 38.8], [22.5, 36.4], [24, 37.7], [22.6, 40.3], [26, 40.8], [26.2, 39.4], [27.4, 37], [30.5, 36.7], [36, 36.8], [35.9, 34.5], [34.4, 31.4], [32.3, 31.2], [29, 30.9], [25, 31.6], [20.1, 32.2], [19, 30.3], [15.2, 32.3], [11.5, 33.2], [10.5, 34.1], [11.1, 37], [9.5, 37.3], [5, 36.8], [0, 35.9], [-2.9, 35.3], [-5.3, 35.9]];
  const W_RED = [[32.6, 29.9], [32.4, 29.2], [33.6, 27.5], [35.5, 24], [37.2, 21], [38.5, 18], [39.6, 15.3], [41.5, 13.5], [43.3, 12.5], [43.4, 12.8], [42.7, 15.5], [41, 19], [39.1, 21.5], [38, 24], [36.5, 26], [35, 28], [34.6, 28], [33.6, 28.2]];
  const W_GULF = [[48, 30], [50.2, 30.1], [51.3, 28], [54.5, 26.7], [56.3, 27.1], [56.4, 26.2], [56.1, 26], [54.5, 24.3], [52, 24], [51.3, 26], [50.3, 25.6], [49.5, 27], [48.5, 28.5]];
  const W_ISL = [
    [[-85, 21.9], [-82, 23.2], [-78.5, 22.5], [-74.2, 20.2], [-77.7, 19.9], [-80, 21.7], [-82.6, 21.6]], [[-74.4, 19.8], [-72.7, 19.9], [-70, 19.7], [-68.4, 18.6], [-71, 18], [-74.3, 18.3]],
    ICE, [[-5.7, 50], [1.4, 51.2], [1.7, 52.7], [-0.2, 54.2], [-1.6, 55.6], [-2, 57.6], [-3.2, 58.6], [-5, 58.6], [-5.6, 56.4], [-4.8, 55.5], [-3, 54], [-4.6, 53.3], [-5.3, 51.8], [-3, 51.4]], [[-6, 52.2], [-6, 54], [-7.5, 55.2], [-10, 54.2], [-9.6, 51.6], [-7, 52.1]],
    [[12.4, 38.1], [15.6, 38.3], [15.1, 36.7], [12.5, 37.6]], [[9.4, 43], [9.8, 40], [9.6, 39.1], [8.4, 38.9], [8.6, 42.4]], [[23.5, 35.6], [26.3, 35.3], [24.7, 34.9]],
    [[130, 31], [131.5, 31.5], [132, 33.8], [135, 33.5], [136.9, 34.3], [139.8, 35], [140.8, 35.7], [141, 38], [142, 39.5], [141.5, 41.4], [140, 40.8], [140, 39], [139, 38], [137, 37], [136, 35.7], [133, 35.5], [131, 34.4], [129.8, 33.2]],
    [[140, 41.5], [141.5, 42.4], [143.3, 42], [145.5, 43.3], [144, 44.1], [141.8, 45.4], [141.4, 43.4], [140, 42.8]], [[142, 46], [143.5, 49], [143, 53.5], [142.5, 54.3], [141.8, 52], [142, 48]],
    [[120.1, 23], [120.9, 22], [121.6, 23.5], [122, 25.1], [121, 25], [120.2, 23.8]], [[108.6, 19], [109.5, 18.2], [110.5, 18.8], [111, 19.7], [110.1, 20.1], [109.2, 20]],
    [[79.8, 8], [80, 9.8], [81.4, 8.5], [81.8, 7.2], [80.6, 5.9], [79.9, 6.7]],
    [[120.6, 18.5], [122.2, 18.5], [122, 16], [124, 13], [121.8, 13.8], [120.6, 14.4], [120, 16.2]], [[122, 7], [122.5, 9.5], [124, 10.5], [125.5, 12], [126.6, 7.3], [126, 6], [125.3, 5.6], [124, 6.4], [122.1, 6.9]],
    [[109, 1.5], [109.6, -1], [110.2, -2.9], [114.5, -4], [116.5, -3], [117.6, 0], [119, 1], [118, 4.8], [119.2, 5.3], [117, 7], [116, 6.3], [114, 4.6], [111.3, 2.2], [110, 1.7]],
    [[95.3, 5.6], [97.5, 5.2], [100.5, 2], [103.7, -1], [106, -3], [105.8, -5.8], [104.5, -5.9], [102, -4], [100.3, -0.8], [98.7, 1.7], [96, 3.8]],
    [[105.2, -6.8], [106, -6], [108.5, -6.3], [111, -6.4], [112.6, -6.9], [114.5, -7.7], [114.4, -8.7], [111, -8.2], [108, -7.8], [106.4, -7.4]],
    [[119.5, -5.5], [120.4, -5.6], [120.3, -2.9], [121.3, -1], [123.3, -0.9], [121, 0.5], [124.9, 1.5], [120, 0.7], [119.6, -0.5], [118.8, -2.7]],
    [[131, -1.3], [134.2, -0.9], [138, -1.7], [141, -2.6], [145.7, -4.8], [147.5, -6], [147.1, -8], [150, -10.4], [146, -8.7], [143.5, -9], [142.5, -9.3], [141, -9.1], [138, -8.3], [137.8, -5.2], [135, -4.4], [132.7, -4], [132, -2.8]],
    [[113.5, -22], [114.2, -26.4], [115, -29.6], [115.6, -33.5], [115, -34.3], [117.9, -35.1], [121, -33.9], [123.5, -33.9], [126, -32.3], [131, -31.5], [134.2, -32.7], [135.8, -34.8], [137.8, -32.6], [138, -35.6], [140.5, -38], [143.5, -38.8], [146.3, -39.1], [149.9, -37.5], [150.7, -34.8], [152.5, -32.2], [153.6, -28.2], [153, -25.3], [150.8, -22.5], [149, -20.5], [146, -18.5], [145.3, -15], [143.6, -14], [142.6, -10.8], [141.5, -12.6], [141.6, -15.5], [140.6, -17.5], [139, -17], [135.6, -15], [136.8, -12.2], [133, -11.3], [130.3, -12.2], [129, -15], [126.8, -13.8], [124.5, -16.5], [122.2, -17.8], [120.5, -19.7], [117, -20.6], [114.6, -21.8]],
    [[144.6, -40.7], [148.3, -40.9], [148, -43.2], [146, -43.6], [145.2, -42.2]],
    [[49.3, -12], [50.5, -15.5], [49.4, -17.5], [47.1, -24.9], [45.2, -25.5], [43.6, -23.5], [44.4, -20], [44, -17], [46.3, -15.7], [47.9, -13.6]],
    [[172.7, -34.5], [174.8, -36.8], [178.5, -37.7], [176.8, -40], [175, -41.6], [173.8, -39.2], [174.6, -36.9]], [[172.7, -40.5], [174.3, -41.7], [172.8, -43.8], [171, -45.9], [168.4, -46.6], [166.5, -45.8], [168.3, -44], [170.5, -43], [172, -41]]];
  const W_ANT = [[-200, -69], [-70, -69], [-60, -64], [-57, -63.2], [-63, -66], [-30, -71], [20, -69.5], [60, -67], [100, -66], [140, -66.5], [170, -71], [200, -72], [200, -95], [-200, -95]];
  function baseWorld() {
    const P = pj('world');
    return '<rect class="xv-sea" x="-600" y="-400" width="1600" height="1300"/>' +
      holeP(P, W_AM, [W_HUDSON]) + landP(P, W_GREEN) + holeP(P, W_EURAF, [BALTIC, W_MED, BLACKSEA, CASPIAN, W_RED, W_GULF]) +
      W_ISL.map(l => landP(P, l, 'xv-vn isl')).join('') + landP(P, W_ANT, 'xv-land') +
      txt(P, -106, -4, 'THÁI BÌNH', 'xv-sean') + txt(P, -106, -8.6, 'DƯƠNG', 'xv-sean') + txt(P, -42, 30, 'ĐẠI TÂY DƯƠNG', 'xv-sean') + txt(P, 76, -16, 'ẤN ĐỘ DƯƠNG', 'xv-sean');
  }
  const LBL_WO = { rio: { side: 'r', s: 'Ri-ô' }, buenosaires: { side: 'r', s: 'Bu-ê-nốt Ai-rét' }, madrid: { side: 't' }, kinshasa: { side: 'b' }, singapore: { side: 'r' }, dubai: { side: 'l' }, novosibirsk: { side: 'b' } };
  MART.world = { frame: [0, 0, 394, 353], grow: [0.5, 0.35], tfs: 11, efs: 15, tixPx: 66, tix: { x0: null, x1: null, y0: 353, y1: null, at: 'bottom' }, zk: 3, lbl: LBL_WO, base: baseWorld };
  // the frame widened or heightened to a box's shape (w / h), never cut
  // (box: the phone's map box in px; a map with tixPx keeps that many px under the frame for the ticket panel)
  function fitVB(asp, art, box) {
    const A = art || AR(), f = A.frame, x = f[0], y = f[1], w = f[2], h = f[3];
    if (!asp || !isFinite(asp)) return f.slice();
    if (box && A.tixPx) {
      const b1 = A.tixPx * w / box.w;
      if (w / (h + b1) >= asp) { const H2 = w / asp; return [x, y - (H2 - h - b1) * A.grow[1], w, H2]; }
      const H = h + A.tixPx * h / Math.max(60, box.h - A.tixPx), W2 = H * asp; return [x - (W2 - w) * A.grow[0], y, W2, H];
    }
    if (asp > w / h) { const W2 = h * asp; return [x - (W2 - w) * A.grow[0], y, W2, h]; }
    const H2 = w / asp; return [x, y - (H2 - h) * A.grow[1], w, H2];
  }
  const padVB = (b, k) => [b[0] - b[2] * k, b[1] - b[3] * k, b[2] * (1 + 2 * k), b[3] * (1 + 2 * k)];
  const boxOf = (sel, fb) => { const el = document.querySelector(sel); return el && el.clientWidth > 40 && el.clientHeight > 40 ? { w: el.clientWidth, h: el.clientHeight } : fb; };
  // fs: the label's size in map units (10.6 phone, 13 big screen, 17 on the end map); a name that would run off the
  // frame is pulled back inside it
  // where a name goes (and its box, for the markers): the size grows past the nominal one when the screen is small
  // side: l r t b, or a corner (tr tl br bl: above / below, running off to one side); tx: a shorter form of the name
  function lbox(c, fs, side, tx) {
    fs = fs || 10.6;
    const F = AR().frame, L0 = AR().lbl[c.id] || { side: c.side }, L = side && side !== L0.side ? { side, s: L0.s } : L0, s0 = L.side, t = tx || L.s || c.name, w = t.length * 0.56 * fs, k = fs / 10.6;
    const sd = s0.length > 1 ? s0[0] : s0, hz = s0.length > 1 ? s0[1] : '';
    let x = c.x + (sd === 'r' ? 6.5 : sd === 'l' ? -6.5 : hz === 'r' ? -2 : hz === 'l' ? 2 : 0) + (L.dx || 0), anc = sd === 'r' || hz === 'r' ? 'start' : sd === 'l' || hz === 'l' ? 'end' : 'middle';
    let y = c.y + (sd === 't' ? -6.2 : sd === 'b' ? 3.5 + 9.3 * k : 3.5 * k) + (L.dy || 0) * k;
    const under = () => { if (sd === 'l' || sd === 'r') y = c.y + fs * 0.75 + 4.8; };
    let left = anc === 'start' ? x : anc === 'end' ? x - w : x - w / 2;
    if (left < F[0] + 2) { x = F[0] + 2; anc = 'start'; under(); } else if (left + w > F[0] + F[2] - 2) { x = F[0] + F[2] - 2; anc = 'end'; under(); }
    left = anc === 'start' ? x : anc === 'end' ? x - w : x - w / 2;
    return { x, y, anc, t, fs, l: left, r: left + w, t0: y - fs * 0.78, b: y + fs * 0.22 };
  }
  // every name on the map placed once per size: its own side first, else the side that overlaps other names and dots
  // least (names grow on a small screen, so the map's hand-placed sides are only the first choice)
  const LPL = {};
  function placeNames(fs) {
    const key = MAP().id + ':' + fs.toFixed(1); if (LPL[key]) return LPL[key];
    const C = MAP().CITIES, ids = Object.keys(C), out = {}, put = [];
    const dots = ids.map(id => ({ id, l: C[id].x - 4, r: C[id].x + 4, t0: C[id].y - 4, b: C[id].y + 4 }));
    const ov = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t0, b.t0));
    // the crowded cities choose first
    const crowd = id => ids.reduce((n, j) => n + (Math.hypot(C[id].x - C[j].x, C[id].y - C[j].y) < fs * 5 ? 1 : 0), 0);
    // a two-word name may shorten ("Thái Nguyên" → "T. Nguyên") when no side is clear
    const abbr = n => { const w2 = n.split(' '); return w2.length > 1 && n.length > 7 ? w2[0][0] + '.' + w2.slice(1).join(' ') : null; };
    ids.slice().sort((a, b) => crowd(b) - crowd(a)).forEach(id => {
      const pref = (AR().lbl[id] || {}).side || C[id].side, sides = [pref].concat(['r', 'l', 't', 'b', 'tr', 'tl', 'br', 'bl'].filter(x => x !== pref));
      let best = null, bs = 1e9;
      const tryAll = (tx, pen) => sides.forEach((sd, i) => { const B = lbox(C[id], fs, sd, tx); let o = i * 0.5 + pen;
        put.forEach(q => { o += ov(B, q) * 2; }); dots.forEach(d => { if (d.id !== id) o += ov(B, d); });
        if (o < bs - 0.01) { bs = o; best = B; } });
      tryAll(null, 0);
      const ab = !(AR().lbl[id] || {}).s && abbr(C[id].name); if (bs > 6 && ab) tryAll(ab, 6);
      out[id] = best; put.push(best);
    });
    return (LPL[key] = out);
  }
  function label(c, fs) {
    const B = placeNames(fs || 10.6)[c.id] || lbox(c, fs);
    return '<text x="' + B.x.toFixed(1) + '" y="' + B.y.toFixed(1) + '" text-anchor="' + B.anc + '" style="font-size:' + B.fs.toFixed(1) + 'px">' + esc(B.t) + '</text>';
  }
  // the label size for a screen: the nominal size in map units, never under floor px on screen (pxu: px per unit)
  const lfs = (nom, pxu, floor) => Math.max(nom, pxu ? floor / pxu : 0);
  // the point of a route farthest from every name and dot (for its marker and its points pill): one of its car slots
  const MKP = {};
  function mkPos(r, fs) {
    const key = MAP().id + ':' + r.id + ':' + fs.toFixed(1); if (MKP[key]) return MKP[key];
    const g = geo(r), C = MAP().CITIES, PN = placeNames(fs), boxes = Object.keys(C).map(id => PN[id]);
    const dRect = (p, b) => Math.hypot(Math.max(b.l - p.x, 0, p.x - b.r), Math.max(b.t0 - p.y, 0, p.y - b.b));
    let best = null, bs = -1;
    const n = g.cars.length, cands = g.cars.map((c, i) => ({ x: c.x, y: c.y, mid: Math.abs(i - (n - 1) / 2) }));
    cands.forEach(p => {
      let d = 1e9; boxes.forEach(b => { d = Math.min(d, dRect(p, b)); }); Object.keys(C).forEach(id => { d = Math.min(d, Math.hypot(p.x - C[id].x, p.y - C[id].y) - 4); });
      const sc = Math.min(d, 12) - p.mid * 0.3; if (sc > bs) { bs = sc; best = [p.x, p.y]; }
    });
    return (MKP[key] = best || g.mid);
  }
  // a route's curve and its car slots, worked out once per map. A route marked wrap runs off one edge of the map and in
  // at the other (the world map's oceans): two straight stubs, each from its city to its own edge, the cars shared out
  const GEO = {};
  function geo(r) {
    const M = MAP(), key = M.id + ':' + r.id; if (GEO[key]) return GEO[key];
    const A = M.CITIES[r.a], B = M.CITIES[r.b], N = 60, off = r.k * 3.4;
    const sample = (ax, ay, cx, cy, bx, by) => { const pts = [], cum = [0]; for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t; pts.push([u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by]); if (i) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); } return { pts, cum, len: cum[N], d: 'M' + ax.toFixed(1) + ' ' + ay.toFixed(1) + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1) }; };
    const seg = (p, q, bend) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, ax = p[0] + nx * off, ay = p[1] + ny * off, bx = q[0] + nx * off, by = q[1] + ny * off; return sample(ax, ay, (ax + bx) / 2 + nx * bend, (ay + by) / 2 + ny * bend, bx, by); };
    let pieces;
    if (r.wrap) {
      const F = AR().frame, per = AR().period || M.W, Lc = A.x < B.x ? A : B, Rc = Lc === A ? B : A;
      const yAt = (p, qx, qy, x) => p.y + (qy - p.y) * (x - p.x) / ((qx - p.x) || 1), e1 = F[0] - 3, e2 = F[0] + F[2] + 3;
      pieces = [seg([Lc.x, Lc.y], [e1, yAt(Lc, Rc.x - per, Rc.y, e1)], 0), seg([Rc.x, Rc.y], [e2, yAt(Rc, Lc.x + per, Lc.y, e2)], 0)];
      pieces.forEach(pc => { pc.edge = 1; });
    } else pieces = [seg([A.x, A.y], [B.x, B.y], r.bend)];
    // the cars: shared between the pieces by length; a margin at each city, a small one at the map's edge
    const tot = pieces.reduce((a, pc) => a + pc.len, 0), cars = [];
    let left = r.len;
    pieces.forEach((pc, pi) => {
      const n = pi === pieces.length - 1 ? left : Math.max(1, Math.min(left - 1, Math.round(r.len * pc.len / tot))); left -= n;
      const at = s2 => { let i = 1; while (i < N && pc.cum[i] < s2) i++; const f = (s2 - pc.cum[i - 1]) / ((pc.cum[i] - pc.cum[i - 1]) || 1); return [pc.pts[i - 1][0] + (pc.pts[i][0] - pc.pts[i - 1][0]) * f, pc.pts[i - 1][1] + (pc.pts[i][1] - pc.pts[i - 1][1]) * f]; };
      pc.at = at;
      const m0 = 5.2, m1 = pc.edge ? 1 : 5.2, slot = (pc.len - m0 - m1) / n, gap = Math.min(1.5, slot * 0.2);
      for (let k = 0; k < n; k++) {
        const s0 = m0 + k * slot + gap / 2, s1 = s0 + slot - gap, p0 = at(s0), p1 = at(s1);
        cars.push({ x: +((p0[0] + p1[0]) / 2).toFixed(2), y: +((p0[1] + p1[1]) / 2).toFixed(2), a: +(Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) * 180 / Math.PI).toFixed(1), w: +(s1 - s0).toFixed(2) });
      }
    });
    const big = pieces.reduce((a, pc) => (pc.len > a.len ? pc : a), pieces[0]);
    return (GEO[key] = { d: pieces.map(pc => pc.d).join(''), cars, mid: big.at(big.len / 2), wrap: !!r.wrap });
  }
  const carRect = (c, h) => '<rect x="' + (-c.w / 2).toFixed(2) + '" y="' + (-h / 2) + '" width="' + c.w + '" height="' + h + '" rx="1" transform="translate(' + c.x + ' ' + c.y + ') rotate(' + c.a + ')"/>';
  // a claimed car's windows: a pale strip down its middle
  const winRect = c => '<rect class="xv-win" x="' + (-c.w * 0.32).toFixed(2) + '" y="-0.9" width="' + (c.w * 0.64).toFixed(2) + '" height="1.8" rx=".5" transform="translate(' + c.x + ' ' + c.y + ') rotate(' + c.a + ')"/>';
  const vbOf = (z, B) => { B = B || xv.vb || AR().frame; return (z ? [z.x - B[2] / 2 / z.k, z.y - B[3] / 2 / z.k, B[2] / z.k, B[3] / z.k] : B).map(n => +n.toFixed(1)).join(' '); };
  const GLIDE = 250;
  const glideAt = now => { const g = xv.gl; if (!g) return null; const k = Math.min(1, (now - g.t0) / GLIDE); if (k >= 1) return null; const e = 1 - Math.pow(1 - k, 3); return g.a.map((n, i) => (n + (g.b[i] - n) * e).toFixed(2)).join(' '); };
  /* o: { tv, pick (routes tappable), zoomable, zoom, vb (the unzoomed frame), hl (a player's map, others dim), bare,
     ring {cityId: kind}, sel, names (labels only for ringed cities), marks {routeId: 1} + mkC (the colour), pxu (px per
     map unit, unzoomed) + floor (the smallest name in px) } */
  function mapSVG(v, o) {
    o = o || {};
    const owner = v.owner || {}, ord = v.order || [], now = Date.now();
    let free = '', taken = '', hit = '';
    MAP().ROUTES.forEach(r => {
      const g = geo(r), who = owner[r.id];
      if (who || o.bare) return;
      const shut = r.twin && owner[r.twin] && ord.length <= 3;
      free += '<g class="xv-rt c-' + r.color + (shut ? ' shut' : '') + (o.sel === r.id ? ' sel' : '') + '" data-r="' + r.id + '">' + (o.sel === r.id ? '<path class="xv-selp" d="' + g.d + '"/><path class="xv-selk" d="' + g.d + '"/>' : '') + g.cars.map(c => carRect(c, 4.4)).join('') + '</g>';
      if (o.pick && !shut) hit += '<path class="xv-hit" d="' + g.d + '" data-act="xv-route" data-r="' + r.id + '"/>';
    });
    // owned routes in the order they were claimed: a new one is always added at the end, so a re-render never
    // rebuilds (and replays) the ones before it
    const seen = {}, ownIds = [];
    (v.hist || []).forEach(h => { if (h.k === 'claim' && owner[h.r] && !seen[h.r]) { seen[h.r] = 1; ownIds.push(h.r); } });
    Object.keys(owner).forEach(id => { if (!seen[id]) ownIds.push(id); });
    ownIds.forEach(id => {
      const r = MAP().RT[id], who = owner[id]; if (!r) return;
      if (o.bare && who !== o.hl) return;
      const g = geo(r), pi = ord.indexOf(who), dim = o.hl && o.hl !== who ? ' xv-dim' : '', f = !o.end && xv.fresh[id];
      const fr = f && now - f.t < f.hide ? ' fresh' : '';
      taken += '<g class="xv-rt own p' + pi + dim + fr + '" data-r="' + id + '" style="--pc:' + colorOf(v, who) + (fr ? ';--hide:' + f.hide + 'ms' : '') + '">' + g.cars.map(c => carRect(c, 7) + winRect(c)).join('') + '</g>';
    });
    const ring = o.ring || {}, ids = Object.keys(MAP().CITIES).filter(id => !o.bare || ring[id]);
    // the dots first, every name above them (a name never hides under a neighbour's dot)
    const cities = ids.map(id => {
      const c = MAP().CITIES[id], k = ring[id];
      return '<g class="xv-city' + (c.abroad ? ' abroad' : '') + (k ? ' ring ' + k : '') + '">' + (k ? '<g class="xv-cring"><circle class="xv-crg" cx="' + c.x + '" cy="' + c.y + '" r="8.2"/><circle class="xv-crd" cx="' + c.x + '" cy="' + c.y + '" r="6"/></g>' : '') +
        (c.abroad ? '<rect x="' + (c.x - 3.2) + '" y="' + (c.y - 3.2) + '" width="6.4" height="6.4" transform="rotate(45 ' + c.x + ' ' + c.y + ')"/>' : '<circle class="xv-dot" cx="' + c.x + '" cy="' + c.y + '" r="3.5"/>') + '</g>';
    }).join('');
    const fs = lfs(o.end && !o.tv ? AR().efs || 17 : o.tv ? AR().tfs || 13 : 10.6, o.pxu, o.floor || 10);
    if (!o.end) xv[o.tv ? 'fsT' : 'fsP'] = fs;
    const names = (o.allNames ? Object.keys(MAP().CITIES) : ids.filter(id => !o.names || ring[id])).map(id => '<g class="xv-city' + (ring[id] ? ' ring ' + ring[id] : '') + '">' + label(MAP().CITIES[id], fs) + '</g>').join('');
    // "you can build here": a disc in the card's colour on the middle of every route that colour pays for (tap: zoom + pick)
    // (grey routes a little smaller and under the routes of the colour itself; each marked route glows under its cars)
    const mkIds = o.marks ? Object.keys(o.marks).sort((a, b) => (MAP().RT[a].color === 'xam' ? 0 : 1) - (MAP().RT[b].color === 'xam' ? 0 : 1)) : [];
    const mkl = mkIds.map(id => '<path class="xv-mkl" d="' + geo(MAP().RT[id]).d + '"/>').join('');
    // each marker sits on its route's point farthest from the names; markers closer than 22 px on screen become one
    // "✚3" disc (tap: the map zooms in there and they spread out). R: 6 units, 7 to 10 px on screen
    const ppx = (o.pxu || 1) * (o.zoom ? o.zoom.k : 1), R = Math.max(7, Math.min(10, 6 * ppx)) / ppx, hitR = Math.max(R, 12 / ppx);
    const groups = [];
    mkIds.forEach(id => { const p = mkPos(MAP().RT[id], fs), g0 = groups.find(q => Math.hypot(q.x - p[0], q.y - p[1]) * ppx < 22);
      if (g0) g0.ids.push(id); else groups.push({ ids: [id], x: p[0], y: p[1] }); });
    // a "✚N" disc sits on whichever car slot of its routes (near the group) its disc covers the fewest names from
    const PNb = Object.values(placeNames(fs)), RD = R * 1.25 * 1.35;
    groups.filter(gp => gp.ids.length > 1).forEach(gp => {
      const cov = (x, y) => PNb.reduce((o, q) => o + Math.max(0, Math.min(x + RD, q.r) - Math.max(x - RD, q.l)) * Math.max(0, Math.min(y + RD, q.b) - Math.max(y - RD, q.t0)), 0);
      let bx = gp.x, by = gp.y, bc = cov(gp.x, gp.y);
      gp.ids.forEach(id => geo(MAP().RT[id]).cars.forEach(c => { const d = Math.hypot(c.x - gp.x, c.y - gp.y) * ppx; if (d > 22) return;
        const k = cov(c.x, c.y) + d * 0.05; if (k < bc - 0.5) { bc = k; bx = c.x; by = c.y; } }));
      gp.x = bx; gp.y = by; });
    const disc = (x, y, R2) => '<circle class="xv-mkh" cx="' + x + '" cy="' + y + '" r="' + (R2 * 1.35).toFixed(2) + '"/><circle class="xv-mkp" cx="' + x + '" cy="' + y + '" r="' + R2.toFixed(2) + '"/><circle class="xv-mkb" cx="' + x + '" cy="' + y + '" r="' + (R2 * 0.72).toFixed(2) + '"/>';
    const mkG = groups.map(gp => { const x = +gp.x.toFixed(1), y = +gp.y.toFixed(1), tap = '<circle class="xv-mkt" cx="' + x + '" cy="' + y + '" r="' + hitR.toFixed(2) + '"/>';
      if (gp.ids.length > 1) { const R2 = R * 1.25; return '<g class="xv-mk many" data-act="xv-mkc" data-x="' + x + '" data-y="' + y + '" data-n="' + gp.ids.length + '" style="--cc:' + HEX[o.mkC] + '">' + tap + disc(x, y, R2) + '<text class="xv-mkn" x="' + x + '" y="' + (y + R2 * 0.36).toFixed(2) + '" style="font-size:' + (R2 * 1.05).toFixed(2) + 'px">✚' + gp.ids.length + '</text></g>'; }
      const id = gp.ids[0];
      return '<g class="xv-mk one" data-act="xv-mk" data-r="' + id + '" style="--cc:' + HEX[o.mkC] + '">' + tap + disc(x, y, R) + '<path class="xv-mkx" d="M' + (x - R * 0.36).toFixed(2) + ' ' + y + 'h' + (R * 0.72).toFixed(2) + 'M' + x + ' ' + (y - R * 0.36).toFixed(2) + 'v' + (R * 0.72).toFixed(2) + '" style="stroke-width:' + (R * 0.2).toFixed(2) + '"/></g>'; });
    // lone markers under the names, the "✚N" discs over them (their count must read)
    const mk = mkG.filter((x, i) => groups[i].ids.length === 1).join(''), mkM = mkG.filter((x, i) => groups[i].ids.length > 1).join('');
    return '<svg class="xv-svg' + (o.tv ? ' tv' : '') + (o.hl ? ' xv-hlm' : '') + (o.names ? ' xv-names' : '') + '" viewBox="' + ((!o.tv && !o.end && o.zoomable && glideAt(now)) || vbOf(o.zoom, o.vb || (o.zoomable ? xv.vb : AR().frame))) + '" preserveAspectRatio="xMidYMid meet"' + (o.pick || o.zoomable ? ' data-act="xv-map"' : '') + '>' +
      (o.bare ? '' : '<g class="xv-base">' + base() + '</g>') + (mkl ? '<g class="xv-mkls">' + mkl + '</g>' : '') + '<g class="xv-routes">' + free + '</g><g class="xv-routes own">' + taken + '</g><g class="xv-cities">' + cities + '</g>' + (hit ? '<g class="xv-hits">' + hit + '</g>' : '') + (mk ? '<g class="xv-mks">' + mk + '</g>' : '') + '<g class="xv-cities xv-names">' + names + '</g>' + (mkM ? '<g class="xv-mks">' + mkM + '</g>' : '') + '</svg>';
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
  // your hand: only the colours you hold, in one fixed order, the count in the corner. No route picked: tap a colour and
  // every route it pays for gets a marker on the map (tap one: the map zooms in and picks it). A route picked: what it
  // costs shows on the cards (tap a colour or Đầu Máy to change how you pay)
  function handHTML(v, st) {
    const h = v.hand || {}, pay = st && st.pay, ops = (st && st.ops) || [], held = ORDER.filter(c => h[c] > 0);
    if (!held.length) return '<div class="xv-hand none"><p>Chưa có thẻ toa · rút ở hàng trên</p></div>';
    return '<div class="xv-hand' + (pay ? ' paying' : xv.hc ? ' picking' : '') + '">' + held.map(c => {
      const n = h[c], use = pay ? (c === 'loco' ? pay.loco : pay.color === c ? pay.n : 0) : 0;
      const can = pay && (c === 'loco' ? ops.filter(p => p.color === pay.color || !p.color || !pay.color).length > 1 : ops.some(p => p.color === c) && pay.color !== c);
      const act = pay ? (can ? 'xv-pay' : '') : v.stage === 'play' && !v.offer ? 'xv-hsel' : '';
      return '<button class="xv-hc c-' + c + (use ? ' use' : '') + (!pay && xv.hc === c ? ' on' : '') + '" data-key="hc-' + c + '" data-k="' + c + '" data-c="' + c + '"' + (act ? ' data-act="' + act + '"' : ' tabindex="-1"') + ' aria-label="' + X().CNAME[c] + ' ' + n + '">' + cardEl(c, '', n) +
        (use ? '<em class="xv-use">−' + use + '</em>' : '') + '</button>';
    }).join('') + '</div>';
  }
  // the routes a colour pays for right now (free for you, enough toa): a double route gets one marker. Đầu Máy: every
  // route you can pay for
  function marksFor(v, c) {
    const out = {};
    MAP().ROUTES.forEach(r => {
      if (r.twin && out[r.twin]) return;
      if (c !== 'loco' && r.color !== c && r.color !== 'xam') return;
      const st = routeState(v, r);
      if (st && st.ops && (c === 'loco' || st.ops.some(p => p.color === c))) out[r.id] = 1;
    });
    return out;
  }
  // the tickets you are choosing: they take the card row's place, side by side
  function offerHTML(v) {
    const k = keepSet(v), f = offerFocus(v);
    return '<div class="xv-offer n' + v.offer.length + (f ? ' focus' : ' cyc') + '">' + v.offer.map((t, i) => '<button class="xv-otk o' + i + (k[t.id] ? ' on' : ' off') + (t.done ? ' done' : '') + (f === t.id ? ' lit' : '') + '" data-act="xv-keep" data-id="' + t.id + '">' +
      '<span><b>' + esc(NB(pair(t)[0])) + '</b><b>' + esc(NB(pair(t)[1])) + '</b></span><i class="xv-chk">' + (k[t.id] ? '✓' : '') + '</i><em>' + t.pts + '</em></button>').join('') + '</div>';
  }
  // your tickets over the sea between Hoàng Sa and Trường Sa (both stay in sight). Up to 4 fit there; past that the
  // 3 that matter most show (a ticket just hurt or done, the one you tapped, then the open ones) and "+N vé" opens
  // the whole list over the map, two columns, until you tap a ticket or Thu gọn
  const pair = t => tord(t).map(cn);
  function tkBtn(t, one) {
    const nm = one ? tord(t).map(shortName) : pair(t);
    const now = Date.now(), fl = xv.float[t.id], fo = fl && now - fl.t < 2600;
    return '<button class="xv-tk' + (t.done ? ' done' : '') + (xv.tsel === t.id ? ' lit' : '') + (now - (xv.hurt[t.id] || 0) < 3500 ? ' hurt' : '') + '" data-act="xv-tk" data-id="' + t.id + '"><span><b>' + esc(NB(nm[0])) + '</b><b>' + esc(NB(nm[1])) + '</b></span><em>' + (t.done ? '✓' : '') + t.pts + '</em>' +
      (fo ? '<i class="xv-tfl ' + fl.kind + '" data-key="fl' + t.id + fl.t + '">' + fl.txt + '</i>' : '') + '</button>';
  }
  // the panel sits in the map's ticket zone (fitted to this screen): as many columns and rows as fit there; past that
  // the ones that matter most show and "+N vé" opens the whole list over the map
  function tixZone() {
    const zs = [].concat(AR().tix).map(z => tixZone1(z)).filter(Boolean);
    return zs.sort((a, b) => b.cap - a.cap || b.area - a.area)[0] || tixZone1(Object.assign({}, [].concat(AR().tix)[0]), true);
  }
  function tixZone1(z, force) {
    const vb = xv.vb || AR().frame, bx = xv.box || { w: 360, h: 400 };
    const fx = u => (u - vb[0]) / vb[2], fy = u => (u - vb[1]) / vb[3];
    const L = z.x0 == null ? 0 : fx(z.x0), R = z.x1 == null ? 1 : fx(z.x1), T = z.y0 == null ? 0 : fy(z.y0), B = z.y1 == null ? 1 : fy(z.y1);
    // 6 px clear of the zone's edges; a ticket is 28 px (two lines) + 2, the panel's padding and title 23 px. One column
    // with room to spare: each ticket on one line (20 px), so more fit
    const w = (R - L) * bx.w - 12, h = (B - T) * bx.h - 12;
    if (!force && (w < 80 || h < 40)) return null;
    const cols = Math.max(1, Math.min(4, Math.floor((w - 8 + 3) / (88 + 3)))), one = cols === 1 && w >= 128, th = one ? 20 : 28;
    const bare = Math.floor((h - 23 + 2) / (th + 2)) < 1, rows = Math.max(1, Math.floor((h - (bare ? 8 : 23) + 2) / (th + 2)));
    const pc = n => (n * 100).toFixed(2) + '%';
    const st = 'left:calc(' + pc(L) + ' + 6px);right:calc(' + pc(1 - R) + ' + 6px);' + (z.at === 'bottom' ? 'bottom:calc(' + pc(1 - B) + ' + 6px)' : 'top:calc(' + pc(T) + ' + 6px)') + ';max-height:' + Math.max(40, Math.floor(h)) + 'px;--cols:' + cols;
    return { st, cap: cols * rows, cols, one, bare, area: w * h };
  }
  function ticketsHTML(v) {
    if (!v.tickets.length) return '';
    const n = v.tickets.length, now = Date.now(), Z = tixZone(), cap = Math.max(2, Z.cap);
    if (n > cap && xv.tixOpen) return '<div class="xv-tix open' + (n > 12 ? ' huge' : '') + '"><div class="xv-tixh"><h4>Vé của bạn · ' + n + '</h4><button class="xv-tixc" data-act="xv-tixopen">Thu gọn ✕</button></div><div class="xv-tixg">' + v.tickets.map(tkBtn).join('') + '</div></div>';
    let list = v.tickets, more = '';
    if (n > cap) {
      const rank = t => (now - (xv.hurt[t.id] || 0) < 3500 || (xv.float[t.id] && now - xv.float[t.id].t < 2600) ? 0 : xv.tsel === t.id ? 1 : t.done ? 3 : 2);
      list = v.tickets.map((t, i) => ({ t, i, k: rank(t) })).sort((a, b) => a.k - b.k || a.i - b.i).slice(0, cap - 1).sort((a, b) => a.i - b.i).map(x => x.t);
      const open = v.tickets.filter(t => !t.done).length;
      more = '<button class="xv-tk xv-more" data-act="xv-tixopen" aria-label="Xem cả ' + n + ' vé, ' + open + ' chưa xong">+' + (n - cap + 1) + ' vé nữa ›</button>';
    }
    return '<div class="xv-tix c' + Z.cols + (Z.one ? ' one' : '') + '" style="' + Z.st + '">' + (Z.bare ? '' : '<h4>Vé của bạn</h4>') + list.map(t => tkBtn(t, Z.one)).join('') + more + '</div>';
  }
  // what is ticked: everything at first (or what the engine already has from this phone, after a reload)
  function keepSet(v) {
    const key = v.offer ? v.offer.map(t => t.id).join(',') : '';
    if (key !== xv.offerKey) { xv.offerKey = key; xv.keep = {}; xv.ofocus = null; (v.offer || []).forEach(t => { xv.keep[t.id] = !v.tsel || v.tsel.indexOf(t.id) >= 0; }); }
    return xv.keep || {};
  }
  const offerFocus = v => (v.offer && xv.ofocus && v.offer.some(t => t.id === xv.ofocus) ? xv.ofocus : null);
  // the players, in turn order: name + score, then thẻ · vé · toa; whose turn glows
  function strip(v) {
    return '<div class="xv-top n' + v.order.length + '">' + v.order.map(n => {
      const p = v.players.find(q => q.name === n) || {}, on = v.turn === n || (v.stage === 'tickets' && p.choosing);
      return '<div class="xv-pc' + (on ? ' on' : '') + (n === v.me ? ' me' : '') + (v.last && v.last.by === n ? ' fin' : '') + '" data-n="' + esc(n) + '" style="--pc:' + p.color + '">' +
        '<span class="xv-pn">' + K().av(n, 'xs') + '<b>' + esc(n) + '</b>' + (v.stage === 'tickets' && !p.choosing ? '<i class="xv-ok">✓</i>' : '<b class="xv-sc">' + p.score + '</b>') + '</span>' +
        '<span class="xv-ps"><span><i class="xv-ic crd"></i>' + p.cards + '</span><span><i class="xv-ic tk"></i>' + p.tickets + '</span><span><i class="xv-ic car"></i>' + p.cars + '</span></span></div>';
    }).join('') + '</div>';
  }
  // what to ring on the map: the ticket you tapped (or the offer), a ticket just finished
  function mapOpts(v, r) {
    const o = { sel: r ? r.id : null, ring: {} };
    if (v.offer) {
      // untouched: the pairs pulse in turn, in step with their cards; tapped: only that ticket's two cities pulse
      const k = keepSet(v), f = offerFocus(v), ft = f && v.offer.find(t => t.id === f);
      v.offer.forEach((t, i) => { if (k[t.id] && t !== ft) o.ring[t.a] = o.ring[t.b] = f ? 'gold still' : 'gold cy o' + i; });
      if (ft && k[ft.id]) o.ring[ft.a] = o.ring[ft.b] = 'gold pick';
    }
    else if (xv.tsel) { const t = v.tickets.find(q => q.id === xv.tsel); if (t) o.ring[t.a] = o.ring[t.b] = t.done ? 'ok pick' : 'gold pick'; }
    Object.keys(xv.lit).forEach(id => { if (Date.now() - xv.lit[id] < 3000) o.ring[id] = 'ok'; });
    Object.keys(xv.hurt).forEach(id => { const t = MAP().TK[id]; if (t && Date.now() - xv.hurt[id] < 3500) o.ring[t.a] = o.ring[t.b] = 'bad'; });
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
  // the map's box on this phone (it follows the bars: 100dvh), measured after each paint; a new shape draws again
  function fitPhone() {
    xv.box = boxOf('.pk-ph.xv .xv-mapbox', xv.box || { w: Math.max(200, (window.innerWidth || 390) - 16), h: Math.max(200, (window.innerHeight || 760) - 400) });
    xv.vb = fitVB(xv.box.w / xv.box.h, null, xv.box);
    if (xv.fitT) return;
    xv.fitT = requestAnimationFrame(() => { xv.fitT = 0; const b = boxOf('.pk-ph.xv .xv-mapbox', null); if (b && (Math.abs(b.w - xv.box.w) > 2 || Math.abs(b.h - xv.box.h) > 2) && xv.render) xv.render(); });
  }
  window.addEventListener('resize', () => { if (document.querySelector('.pk-ph.xv .xv-mapbox') && xv.render) xv.render(); });
  function phone(v, ctx) {
    xv.render = ctx.render; xv.map = v.map || 'vn';
    if (v.phase === 'over') return '<section class="pk-ph xv over">' + endHTML(v, false) + '</section>';
    fitPhone();
    const myTurn = v.turn === v.me && !!v.me && v.stage === 'play';
    if (xv.sel && (!myTurn || v.drew || v.offer || v.owner[xv.sel])) { xv.sel = null; xv.pay = null; }
    if (xv.tsel && !v.tickets.some(t => t.id === xv.tsel)) xv.tsel = null;
    if (xv.hc && (!v.hand || !(v.hand[xv.hc] > 0) || v.offer || v.stage !== 'play')) xv.hc = null;
    const r = xv.sel ? MAP().RT[xv.sel] : null, st = routeState(v, r);
    const mo = mapOpts(v, r); mo.pick = myTurn && !v.drew && !v.offer && !!xv.zoom; mo.zoomable = true; mo.zoom = xv.zoom; mo.vb = xv.vb;
    const marks = xv.hc && !r ? marksFor(v, xv.hc) : null; xv.marks = marks;
    mo.pxu = xv.box.w / xv.vb[2];
    if (marks && Object.keys(marks).length) { mo.marks = marks; mo.mkC = xv.hc; }
    const ctl = xv.zoom ? '<button class="xv-ctl" data-act="xv-zout" aria-label="Thu nhỏ bản đồ">⤢</button>' : '<button class="xv-ctl pk-guide-btn" data-act="xv-guide">Luật</button>';
    let h = '<section class="pk-ph xv st-' + v.stage + (myTurn ? ' myturn' : '') + '">' + strip(v) +
      '<div class="xv-mapbox"><div class="xv-mapin m-' + MAP().id + (xv.zoom ? ' zoomed' : '') + '">' + mapSVG(v, mo) + ticketsHTML(v) + lastPill(v) + '</div></div>' +
      '<div class="xv-rowbar">' + ctl + '<div class="xv-rowwrap' + (v.offer ? ' offering' : '') + '">' + rowHTML(v, false) + (v.offer ? offerHTML(v) : '') + '</div></div>' +
      handHTML(v, st && st.pay ? st : null);
    h += '<div class="pk-act">' + actions(v, r, st) + '</div>';
    handFlip();
    return h + '</section>';
  }
  // FLIP: where each hand tile was before this render; after the paint every tile slides from there, a new colour pops in
  function handFlip() {
    if (RM()) return;
    const was = {}; document.querySelectorAll('.pk-ph.xv .xv-hc[data-k]').forEach(el => { was[el.dataset.k] = el.getBoundingClientRect(); });
    if (!Object.keys(was).length) return;
    requestAnimationFrame(() => document.querySelectorAll('.pk-ph.xv .xv-hc[data-k]').forEach(el => {
      const a = was[el.dataset.k], b = el.getBoundingClientRect();
      if (!a) el.animate([{ transform: 'translateY(10px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.2,1.3,.5,1)' });
      else if (Math.abs(a.left - b.left) > 1) el.animate([{ transform: 'translateX(' + (a.left - b.left) + 'px)' }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.25,.9,.35,1)' });
    }));
  }
  const shortName = id => { const L = AR().lbl[id]; return NB((L && L.s) || cn(id)); };
  const lastPill = v => (v.stage !== 'fin' && v.last ? '<span class="xv-last">🏁 Lượt cuối · còn ' + v.last.left + ' lượt</span>' : '');
  const outLabel = (v, who) => 'Hết giờ: ' + (who && who !== v.me ? esc(who) + ' ' : '') + 'tự rút ' + (v.drew ? 'thêm 1' : '2') + ' thẻ';
  // the bottom bar, always the same height (the map never moves): one line (the clock, the picked route, the last
  // move, or nothing) over one 64 px row (buttons, or the status with the clock above it when waiting)
  function actions(v, r, st) {
    const A = K();
    const end = (v.receivedAt || Date.now()) + (v.ms || 0), timed = v.ms != null;
    const clk = label => A.tbar(end, v.msTotal, label);
    // the line always keeps its words; with a clock the tbar beside it becomes the corner badge (style.css)
    const slot = (inner, cls) => '<div class="xv-line' + (cls ? ' ' + cls : '') + '">' + (inner || '') + '</div>';
    const line = (label, cls, clockLabel) => slot((label ? '<p>' + label + '</p>' : '') + (timed ? clk(clockLabel || label) : ''), cls);
    const mv = () => { const m = lastMove(v); return slot(m ? '<p>' + esc(m) + '</p>' : '', 'mv'); };
    // nothing to tap: the dashed wait slot, the clock as its corner badge
    const wait = (t, label) => (label && timed ? clk(label) : '') + '<div class="pk-btns cols1"><div class="pk-wait-row xv-wait">' + t + '</div></div>';
    const who = n => A.av(n, 'sm') + '<b>' + esc(n) + '</b>';
    const btns = (a, b) => '<div class="pk-btns ' + (b ? 'cols2' : 'cols1') + '">' + a + (b || '') + '</div>';
    // my turn, nothing picked: Rút vé where Bỏ chọn goes, Chiếm dimmed where it goes (the buttons never change places)
    const idle = () => btns(v.tdeckN ? '<button class="btn ghost" data-act="xv-tickets">🎫 Rút vé</button>' : '<button class="btn ghost" disabled>Hết vé</button>', '<button class="btn xv-go" disabled><span>🚂 Chiếm</span><small>chọn một chặng</small></button>');
    if (v.stage === 'fin') return mv() + wait('🏁 Hết ván · đang đếm điểm…');
    if (!v.me || !v.hand) return mv() + wait(v.turn ? who(v.turn) + ' đang đi' : 'Đang xem');
    if (v.offer) {
      const k = keepSet(v), n = v.offer.filter(t => k[t.id]).length, okN = n >= Math.min(v.minKeep, v.offer.length);
      // the clock presses the button you see: it keeps exactly what is ticked (all of them if too few are)
      const out = 'Hết giờ: giữ ' + (okN ? n : v.offer.length) + ' vé' + (okN && n < v.offer.length ? ' đang chọn' : '');
      return line(timed ? out : 'Chạm vé để bỏ · giữ ít nhất ' + v.minKeep, '', out) +
        btns('<button class="btn' + (timed && okN ? ' timed' : '') + '" data-act="xv-keepgo"' + (okN ? '' : ' disabled') + '>✓ Giữ ' + n + ' vé' + (timed && okN ? A.ring(end, v.msTotal) : '') + '</button>');
    }
    if (v.stage === 'tickets') {
      if (v.beatMs != null) return mv() + wait('<span class="xv-allok">' + v.order.map(n => '<span>' + A.av(n, 'sm') + '<i>✓</i></span>').join('') + '</span>Mọi người đã chọn vé');
      const ch = v.players.filter(p => p.choosing).map(p => p.name);
      return (timed ? line('Hết giờ: mỗi người giữ vé đang chọn') : mv()) + wait('Chờ ' + ch.map(n => A.av(n, 'sm')).join('') + ' <b>' + esc(ch.join(', ')) + '</b> chọn vé');
    }
    if (v.turn !== v.me) return mv() + wait(who(v.turn) + ' đang đi', outLabel(v, v.turn));
    if (v.drew) return line(timed ? outLabel(v) : 'Rút thêm 1 thẻ: chạm hàng thẻ') + wait('🃏 Còn 1 thẻ');
    if (r) {
      // the route's name is on Chiếm; the line says what it costs and earns
      const info = r.len + '\u00a0toa · +' + X().PTS[r.len], go = '<button class="btn xv-go" data-act="xv-claim"' + (st.why ? ' disabled' : '') + '><span>🚂 Chiếm</span><small>' + esc(shortName(r.a)) + ' – ' + esc(shortName(r.b)) + '</small></button>';
      return line(st.why ? info + ' · ' + esc(st.why) : info, st.why ? 'warn' : '', outLabel(v)) + btns('<button class="btn ghost" data-act="xv-cancel">✕ Bỏ chọn</button>', go);
    }
    if (xv.hc) {
      const k = xv.marks ? Object.keys(xv.marks).length : 0, nm = xv.hc === 'loco' ? 'Đầu Máy' : X().CNAME[xv.hc];
      return line(timed ? outLabel(v) : k ? 'Chạm dấu ✚ trên bản đồ: ' + k + ' chặng xây được' : 'Chưa đủ thẻ ' + esc(nm) + ' cho chặng nào', k ? '' : 'warn', outLabel(v)) + idle();
    }
    return line(timed ? outLabel(v) : 'Rút 2 thẻ, chạm bản đồ để chọn chặng, hoặc rút vé') + idle();
  }

  /* ---------- rules ---------- */
  function phoneModal() {
    if (xv.guide) return '<div class="modal-bg" data-act="xv-guide"><div class="modal xv-modal"><div class="xv-mscroll"><h3>🚂 Xuyên Việt</h3>' + rules() + '</div><button class="btn ghost xv-close" data-act="xv-guide">Đóng</button></div></div>';
    return '';
  }
  function rules() {
    const pts = [1, 2, 3, 4, 5, 6].map(n => '<span class="xv-rp"><i class="xv-rcars">' + '<b></b>'.repeat(n) + '</i><em>+' + X().PTS[n] + '</em></span>').join('');
    return '<div class="pk-rules xv-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Xuyên Việt</b>. 2–5 người nối đường sắt ' + ({ eu: 'khắp châu Âu', world: 'vòng quanh thế giới' }[MAP().id] || 'khắp Việt Nam (và sang Viêng Chăn, Phnôm Pênh)') + '. Bản đồ: <b>' + MAP().name + '</b>. Mỗi người có 30 đến 45 toa (chủ phòng chọn).</p>' +
      '<p><b>Mỗi lượt làm một việc:</b></p>' +
      '<p>🃏 <b>Rút 2 thẻ toa</b> từ 5 thẻ ngửa hoặc từ chồng úp. Lấy một <b>Đầu Máy</b> ngửa thì chỉ được lấy lá đó. Lá thứ hai không được là Đầu Máy ngửa.</p>' +
      '<p>🚆 <b>Chiếm một chặng</b>: trả đúng số thẻ cùng màu với chặng. Đầu Máy thay được mọi màu. Chặng xám: trả bằng một màu bất kỳ.</p>' +
      '<p>🎫 <b>Rút 3 vé</b>, giữ ít nhất 1. Đầu ván mỗi người được 3 vé, giữ ít nhất 2.</p>' +
      '<p><b>Điểm chặng</b> theo số toa:</p><div class="xv-rrow">' + pts + '</div>' +
      '<p><b>Vé:</b> nối được hai thành phố bằng toa của mình thì cộng điểm vé, không nối được thì trừ. <b>Đường dài nhất</b> (đường toa liền dài nhất): +10.</p>' +
      '<p><b>Chặng đôi:</b> bàn 2–3 người chỉ dùng một bên. Một người không chiếm cả hai bên.</p>' +
      '<p><b>Hết ván:</b> ai còn 2 toa trở xuống sau lượt của mình thì mọi người (cả người đó) đi thêm một lượt cuối.</p>' +
      '<p>3 Đầu Máy cùng ngửa: chia lại cả hàng thẻ.</p>' +
      '<p>✚ <b>Mới chơi?</b> Chạm một màu trên tay: dấu ✚ hiện trên mọi chặng màu đó trả được. Chạm dấu để chọn chặng, rồi bấm Chiếm.</p></div>';
  }

  /* ---------- big screen ---------- */
  function tvPlayers(v) {
    const allOk = v.stage === 'tickets' && v.beatMs != null;
    return '<aside class="xv-tps n' + v.order.length + (allOk ? ' allok' : '') + '">' + v.order.map(n => {
      const p = v.players.find(q => q.name === n) || {}, on = v.turn === n, pct = Math.max(0, Math.min(100, 100 * p.cars / (v.carsStart || 40)));
      return '<div class="xv-tp' + (on ? ' on' : '') + (v.stage === 'tickets' ? (p.choosing ? ' choosing' : ' ready') : '') + '" data-n="' + esc(n) + '" style="--pc:' + p.color + '">' +
        '<div class="xv-tph">' + K().av(n, 'md') + '<b class="xv-tpn">' + esc(n) + '</b>' + (v.stage === 'tickets' ? (p.choosing ? '<em class="wait" title="đang chọn vé">⏳</em>' : '<em class="ok">✓</em>') : '') + '<b class="xv-tsc">' + p.score + '</b></div>' +
        '<div class="xv-tpb"><span class="xv-barl">toa</span><span class="xv-bar"><i style="width:' + pct + '%"></i></span><span class="xv-tpk"><i class="xv-ic crd"></i><b>' + p.cards + '</b><i class="xv-ic tk"></i><b>' + p.tickets + '</b><i class="xv-ic car"></i><b>' + p.cars + '</b></span></div></div>';
    }).join('') + '</aside>';
  }
  function feed(v) {
    const l = v.log.slice(v.ms != null ? -4 : -5).reverse();
    return '<ol class="xv-feed">' + l.map((m, i) => '<li class="' + (i ? '' : 'new') + '">' + esc(nbLog(m.replace(/Buôn Ma Thuột/g, 'BMT'))) + '</li>').join('') + '</ol>';
  }
  function tvHTML(v) {
    xv.map = v.map || 'vn';
    if (v.phase === 'over') return '<main class="xv-tv over">' + endHTML(v, true) + '</main>';
    const tb = boxOf('.xv-tv .xv-tmap', xv.tbox || { w: (window.innerWidth || 1600) * 0.55, h: (window.innerHeight || 900) * 0.92 }); xv.tbox = tb;
    if (!xv.tfitT) xv.tfitT = requestAnimationFrame(() => { xv.tfitT = 0; const b = boxOf('.xv-tv .xv-tmap', null); if (b && (Math.abs(b.w - tb.w) > 2 || Math.abs(b.h - tb.h) > 2) && xv.tvRender) xv.tvRender(); });
    const clock = label => (v.ms != null ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, label) : '');
    const tvb = fitVB(tb.w / tb.h);
    const head = v.stage === 'fin' ? '<div class="xv-tbanner fin">🏁 Hết ván!</div>' : v.stage === 'tickets' ? (v.beatMs != null ? '<div class="xv-tbanner ok">✓ Mọi người đã chọn vé</div>' : '<div class="xv-tbanner">🎫 Mọi người chọn vé</div>') : '<div class="xv-tbanner turn" style="--pc:' + colorOf(v, v.turn) + '">' + K().av(v.turn, 'sm') + '<b>' + esc(v.turn) + '</b> đang đi</div>';
    return '<main class="xv-tv st-' + v.stage + '">' + tvPlayers(v) +
      '<div class="xv-tmap"><div class="xv-mapin tv">' + mapSVG(v, { tv: true, ring: litRing(), vb: tvb, pxu: tb.w / tvb[2], floor: 15 }) + (v.stage !== 'fin' && v.last ? '<div class="xv-tlast">🏁 Lượt cuối · còn ' + v.last.left + ' lượt</div>' : '') + '</div></div>' +
      '<aside class="xv-tright">' + head + clock(v.stage === 'tickets' ? 'Hết giờ: mỗi người giữ vé đang chọn' : outLabel(v, v.turn || '-')) +
      '<h4>Hàng thẻ</h4>' + rowHTML(v, true) + '<div class="xv-tdeck"><span class="xv-tdk">🎫</span><b>' + v.tdeckN + '</b> vé trong chồng</div><h4>Vừa xong</h4>' + feed(v) + '</aside></main>';
  }
  const litRing = () => { const o = {}; Object.keys(xv.lit).forEach(id => { if (Date.now() - xv.lit[id] < 3000) o[id] = 'ok'; }); return o; };

  /* ---------- the end: the scores counted up, each map, the timeline ---------- */
  const medal = (p, last) => (last ? '🌧️' : p === 1 ? '🥇' : p === 2 ? '🥈' : p === 3 ? '🥉' : p);
  // the reveal's timetable (ms from the end screen's first frame): the rows count in from last place up, the winner
  // last; inside a row the routes, then each + ticket, the ⭐, the − tickets last, then the total lands. When the
  // winner's total lands the title is stamped. The sounds (events) and the CSS delays both read this one plan.
  // The phone sums the tickets (agg: one chip for the + tickets, one for the − ones) so a row never wraps; the big screen
  // shows each ticket.
  function endPlan(v, agg) {
    const rows = v.final.rows, n = rows.length, P = {};
    let t = 700;
    for (let k = n - 1; k >= 0; k--) {
      const r = rows[k], okN = r.tickets.filter(x => x.ok).length, badN = r.tickets.filter(x => !x.ok).length, ok = agg ? Math.min(1, okN) : okN, bad = agg ? Math.min(1, badN) : badN;
      if (k === 0 && n > 1) t += 700;                                        // a breath before the winner
      const nc = 1 + ok + (r.bonus ? 1 : 0) + bad, step = Math.round(Math.max(190, Math.min(agg ? 420 : 320, 1500 / nc)));
      const p = { row: t, chips: [], bad: [] }; let c = t + 380;
      for (let i = 0; i < nc; i++) { p.chips.push(c); if (i >= nc - bad) p.bad.push(c); c += step; }
      p.total = c + 100; P[r.name] = p; t = p.total + 600;
    }
    const w = P[rows[0].name];
    return { rows: P, stamp: w.total + 450, done: w.total + 1500 };
  }
  // how late this screen joined the reveal (0 when it watched the game end; a reload or late join lands further on).
  // Worked out once per game, so every render emits the same delays and nothing restarts (NAM-NGU E3).
  function endOff(v) {
    if (!xv.endT || xv.endT.g !== v.game) xv.endT = { g: v.game, off: Math.round(Math.max(0, (v.endAgo || 0) + (Date.now() - (v.receivedAt || Date.now())))) };
    return xv.endT.off;
  }
  function rankHTML(v, tv, P) {
    const f = v.final, lastPlace = f.rows.length > 1 ? Math.max(...f.rows.map(r => r.place)) : 0;
    return '<ol class="xv-rank" data-key="xvrank' + v.game + '" data-keep="xvrank' + v.game + '">' + f.rows.map(r => {
      const p = P.rows[r.name], last = r.place === lastPlace && r.place > 1, win = r.place === 1;
      let ci = 0; const chip = (cls, txt) => '<i class="' + cls + '" style="--d:' + p.chips[ci++] + 'ms">' + txt + '</i>';
      const ok = r.tickets.filter(t => t.ok), bad = r.tickets.filter(t => !t.ok), sum = l => l.reduce((a, t) => a + t.pts, 0);
      const parts = chip('xv-ert', 'Chặng ' + r.route) + (tv ? ok.map(t => chip('xv-et ok', '🎫+' + t.pts)).join('') : ok.length ? chip('xv-et ok', 'Vé +' + sum(ok)) : '') +
        (r.bonus ? chip('xv-el', '⭐+10') : '') + (tv ? bad.map(t => chip('xv-et bad', '🎫−' + t.pts)).join('') : bad.length ? chip('xv-et bad', '−' + sum(bad)) : '');
      return '<li class="xv-er p' + v.order.indexOf(r.name) + (win ? ' win' : '') + (last ? ' lastp' : '') + (r.name === v.me ? ' me' : '') + '" data-act="xv-endsel" data-n="' + esc(r.name) + '" style="--pc:' + r.color + ';--d:' + p.row + 'ms;--ds:' + P.stamp + 'ms">' +
        (win ? '<i class="xv-wrays" aria-hidden="true"></i>' : '') + '<span class="xv-em">' + medal(r.place, last) + '</span>' + K().av(r.name, tv ? 'md' : 'xs') + '<b class="xv-enm">' + esc(r.name) + '</b>' +
        '<span class="xv-eparts">' + parts + '</span><b class="xv-etot" style="--d:' + p.total + 'ms">' + r.total + '</b></li>';
    }).join('') + '</ol>';
  }
  // the key moments: blocks, long routes, finished tickets (now revealed), the last round; "Bạn" on your own phone
  function moments(v, max, tv) {
    const out = [], who = n => '<b>' + (!tv && n === v.me ? 'Bạn' : esc(n)) + '</b>', whom = n => '<b>' + (!tv && n === v.me ? 'bạn' : esc(n)) + '</b>';
    (v.hist || []).forEach(h => {
      if (h.k === 'last') { out.push({ w: 3, h: who(h.who) + ' còn ' + h.cars + ' toa: lượt cuối', who: h.who, ic: '🏁' }); return; }
      const r = MAP().RT[h.r]; if (!r) return;
      const bl = h.blocked || [], vic = bl.map(b => b.who).filter((n, i, a) => a.indexOf(n) === i), cut = bl.filter(b => b.cut);
      if (vic.length) out.push({ w: (cut.length ? 5 : 3) + (vic.length - 1), h: who(h.who) + ' chặn ' + vic.map(whom).join(', ') + ' ở ' + rnameNb(r) + (cut.length === 1 ? ' (đứt vé ' + tnameNb(MAP().TK[cut[0].id]) + ')' : cut.length ? ' (đứt ' + cut.length + ' vé)' : ''), who: h.who, ic: '⛔' });
      if (r.len >= 5) out.push({ w: 4, h: who(h.who) + ' chiếm ' + rnameNb(r) + ' · +' + h.pts, who: h.who, ic: '🚆' });
      (h.done || []).forEach(id => { const t = MAP().TK[id]; if (t && t.pts >= 9) out.push({ w: 2 + t.pts / 10, h: who(h.who) + ' xong vé ' + tnameNb(t) + ' · ' + t.pts, who: h.who, ic: '🎫' }); });
    });
    return out.map((m, i) => Object.assign(m, { i })).sort((a, b) => b.w - a.w).slice(0, max || 9).sort((a, b) => a.i - b.i);
  }
  // the story rolls in item by item: on the big screen while the scores count (it fills the column), on the phone
  // after the stamp
  function timeline(v, max, tv, P) {
    const m = moments(v, max, tv), step = tv ? Math.min(900, Math.round((P.stamp - 400) / Math.max(1, m.length))) : 220, t0 = tv ? 400 : P.stamp + 500;
    return '<ol class="xv-etl">' + (m.length ? m.map((x, i) => '<li style="--pc:' + colorOf(v, x.who) + ';--d:' + (t0 + i * step) + 'ms"><i>' + x.ic + '</i><span>' + x.h + '</span></li>').join('') : '<li class="none" style="--d:' + t0 + 'ms">Một ván êm ả: không ai chặn ai</li>') + '</ol>';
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
    // the column ends with the player's sum, like a receipt: routes, tickets, the longest line, the total
    const sg = n2 => (n2 < 0 ? '−' + -n2 : '+' + n2);
    const fits = true;
    const lg = !fits ? (r.bonus ? '<p class="xv-elg">⭐ Đường dài nhất · ' + r.longest + ' toa · +10</p>' : '<p class="xv-elg dim">Đường dài nhất: ' + r.longest + ' toa</p>') : '<div class="xv-esum"><span>Chặng · ' + r.routes + '</span><b>' + sg(r.route) + '</b><span>Vé · ' + r.tickets.filter(t => t.ok).length + '/' + r.tickets.length + '</span><b class="' + (r.tix < 0 ? 'bad' : 'ok') + '">' + sg(r.tix) + '</b>' +
      '<span>' + (r.bonus ? '⭐ ' : '') + 'Dài nhất · ' + r.longest + '</span><b' + (r.bonus ? ' class="ok"' : ' class="dim"') + '>' + (r.bonus ? '+10' : '0') + '</b><span class="tot">Tổng</span><b class="tot">' + r.total + '</b></div>';
    return '<div class="xv-etk"><h4>Vé của ' + (!n || n !== v.me ? esc(n) : 'bạn') + '</h4>' + (r.tickets.length ? '<ul>' + r.tickets.map(t => '<li class="' + (t.ok ? 'ok' : 'bad') + '"><i>' + (t.ok ? '✓' : '✗') + '</i><span><b>' + esc(NB(pair(t)[0])) + ' –</b><b>' + esc(NB(pair(t)[1])) + '</b></span><em>' + (t.ok ? '+' : '−') + t.pts + '</em></li>').join('') + '</ul>' : '<p class="xv-elg dim">Không có vé</p>') + lg + '</div>';
  }
  function endHTML(v, tv) {
    const f = v.final; if (!f) return '';
    const win = f.rows.filter(r => r.place === 1), w0 = win[0];
    const title = win.length > 1 ? win.map(r => esc(r.name)).join(' & ') + ' hòa!' : esc(w0.name) + ' thắng!';
    const why = { cars: 'Hết toa, hết lượt cuối', stuck: 'Không ai còn nước đi', host: 'Chủ phòng kết thúc sớm', empty: 'Bàn chỉ còn một người' }[f.why] || '';
    const lg = f.longest ? f.rows.filter(r => r.bonus).map(r => esc(r.name)).join(', ') + ' · Đường dài nhất ' + f.longest + '\u00a0toa' : '';
    const P = endPlan(v, !tv), off = endOff(v);
    // "Ai thắng?" while the rows count; the title is stamped when the winner's total lands
    const head = '<div class="xv-ehead" style="--pc:' + w0.color + ';--d:' + P.stamp + 'ms"><span class="xv-etrophy"><i class="xv-rays" aria-hidden="true"></i><b>🏆</b></span><div class="xv-etitle">' +
      '<h2 class="xv-pre">Ai thắng<i>?</i></h2><h2 class="xv-stamp">' + title + '</h2><p><span class="xv-epts">' + w0.total + ' điểm · </span>' + why + '</p></div></div>';
    const wrap = cls => '<div class="xv-end' + cls + '" style="--off:' + off + 'ms;--ds:' + P.stamp + 'ms">';
    if (tv) {
      const cb = boxOf('.xv-end.tv .xv-endc .xv-mapin', { w: (window.innerWidth || 1600) * 0.4, h: (window.innerHeight || 900) * 0.8 }), F0 = AR().frame, epx = Math.min(cb.w / F0[2], cb.h / F0[3]);
      // a still map with every route dimmed, and over it each player's routes and tickets in turn
      const n = v.order.length, layers = mapSVG(v, { tv: true, hl: '-', end: true, pxu: epx, floor: 14 }) + v.order.map((nm, i) => '<div class="xv-cyl p' + i + '">' + mapSVG(v, Object.assign({ tv: true, bare: true }, endMapOpts(v, nm), { allNames: true, pxu: epx, floor: 14 })) + '<span class="xv-cyn" style="--pc:' + colorOf(v, nm) + '">Bản đồ của ' + esc(nm) + '</span></div>').join('');
      return wrap(' tv n' + n + ' m-' + MAP().id) + '<div class="xv-endl">' + head + rankHTML(v, true, P) + (lg ? '<p class="xv-elg xv-late">⭐ ' + lg + '</p>' : '') + '</div>' +
        '<div class="xv-endc"><div class="xv-mapin tv cyc c' + n + '">' + layers + '</div></div>' +
        '<div class="xv-endr"><h4>Những khoảnh khắc</h4>' + timeline(v, 8, true, P) + '</div></div>';
    }
    const sel = xv.endSel && f.rows.some(r => r.name === xv.endSel) ? xv.endSel : (v.me && f.rows.some(r => r.name === v.me) ? v.me : w0.name);
    // the map fills its cell (the frame fitted to the cell's shape, measured after the paint); as many moments as the
    // phone's height has room for
    const eb = boxOf('.pk-ph.xv .xv-emap', xv.ebox || { w: 200, h: 220 }); xv.ebox = eb;
    if (!xv.efitT) xv.efitT = requestAnimationFrame(() => { xv.efitT = 0; const b = boxOf('.pk-ph.xv .xv-emap', null); if (b && (Math.abs(b.w - eb.w) > 2 || Math.abs(b.h - eb.h) > 2) && xv.render) xv.render(); });
    const evb = padVB(fitVB(eb.w / eb.h), 0.03);
    const H = window.innerHeight || 760, nm = v.order.length, mom = H < 700 ? (nm >= 5 ? 2 : 3) : nm <= 2 ? 6 : nm === 3 ? 5 : 4;
    return wrap(H < 700 ? ' tight' : '') + head + rankHTML(v, false, P) + '<style>.xv-rank .xv-er[data-n="' + esc(sel).replace(/"/g, '') + '"]{box-shadow:inset 4px 0 0 var(--pc),inset 0 0 0 2px var(--pc),0 0 12px color-mix(in srgb,var(--pc) 50%,transparent)}</style>' +
      '<div class="xv-emid"><div class="xv-emap"><div class="xv-mapin end">' + mapSVG(v, Object.assign(endMapOpts(v, sel), { vb: evb, pxu: eb.w / evb[2], floor: 10 })) + '<span class="xv-emn" style="--pc:' + colorOf(v, sel) + '">' + esc(sel) + '</span></div></div>' + endTickets(v, sel, f) + '</div>' +
      '<div class="xv-etlw"><h4>Những khoảnh khắc</h4>' + timeline(v, mom, false, P) + '</div>' +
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
    const svg = svgOf(tv), r = MAP().RT[e.r]; if (!svg || !r || !e.pay) return;
    const m = toScreen(svg, geo(r).mid[0], geo(r).mid[1]); if (!m) return;
    const cards = []; for (let i = 0; i < e.pay.n; i++) cards.push(e.pay.color || r.color); for (let i = 0; i < e.pay.loco; i++) cards.push('loco');
    const box = c => (!tv && e.who === v.me ? document.querySelector('.xv-hc[data-c="' + c + '"]') : document.querySelector((tv ? '.xv-tp' : '.xv-pc') + '[data-n="' + CSS.escape(e.who) + '"]'));
    cards.forEach((c, i) => { const el = box(c); if (el) { const a = el.getBoundingClientRect(); const s = Math.min(a.width, tv ? 60 : 40); flyTo(c, { left: a.left + a.width / 2 - s / 2, top: a.top + a.height / 2 - s * 0.36, width: s, height: s * 0.72 }, m, i * 40, tv); } });
  }
  // cars fall onto the route one after another, a shock ring, then the points on the route
  function dropCars(e, v, tv) {
    const svg = svgOf(tv), r = MAP().RT[e.r]; if (!svg || !r) return;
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
    const svg = svgOf(tv), r = MAP().RT[e.r]; if (!svg || !r) return;
    const pp = mkPos(r, (tv ? xv.fsT : xv.fsP) || 10.6), m = toScreen(svg, pp[0], pp[1]); if (!m) return;
    const pill = document.createElement('div'); pill.className = 'xv-pts' + (tv ? ' tv' : '') + (r.len >= 5 ? ' big' : '');
    pill.style.setProperty('--pc', colorOf(v, e.who)); pill.textContent = '+' + e.pts;
    document.body.appendChild(pill);
    // the pill rises from its point: pick the spot near the route whose rising path covers the fewest city names
    const w = pill.offsetWidth, h = pill.offsetHeight, nm = [].slice.call(svg.querySelectorAll('.xv-names text')).map(t => t.getBoundingClientRect());
    const cost = (x, y) => { const l = x - w / 2, r = x + w / 2, t = y - 1.5 * h, b = y - 0.2 * h; let o = 0;
      nm.forEach(q => { o += Math.max(0, Math.min(r, q.right) - Math.max(l, q.left)) * Math.max(0, Math.min(b, q.bottom) - Math.max(t, q.top)); }); return o; };
    let bx = m.x, by = m.y, bc = cost(m.x, m.y);
    [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([dx, dy]) => [0.6, 1.1].forEach(f => {
      const x = m.x + dx * f * w, y = m.y + dy * f * h * 1.4, c = cost(x, y) + f * 4; if (c < bc - 1) { bc = c; bx = x; by = y; } }));
    pill.style.left = bx + 'px'; pill.style.top = by + 'px'; setTimeout(() => pill.remove(), 1900);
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
    xv.map = (v && v.map) || xv.map || 'vn';
    evs.forEach(e => { if (e.type === 'turn' || e.type === 'go') { if (!first && !tv) autoOut(e, v, ctx); xv.turnWho = e.who; } });
    if (first) return false;
    const A = K(), CT = C(), quiet = !tv && v.tvs, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    let claimed = false;
    evs.forEach(e => {
      if (e.type === 'deal') { if (!quiet) A.sfx('deal', 0.6); xv.endTimers.forEach(clearTimeout); xv.endTimers = []; }
      else if (e.type === 'allkept') { if (tv || !quiet) A.sfx('chip', 0.5); }
      else if (e.type === 'fin') { q(() => { if (tv || !quiet) A.sfx('gong', 0.6); }, 300); }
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
        if (!tv && mine && xv.holdZ && ctx) q(() => setTimeout(() => { xv.holdZ = 0; if (xv.zoom) rezoom(ctx, () => { xv.zoom = null; }); }, 900), 700);
        const bl = !tv && (e.blocked || []).find(b => b.who === v.me);
        if (bl) {
          const t = MAP().TK[bl.id];
          q(() => { A.sfx('blocked', 0.8); if (CT && CT.shake) CT.shake(bl.cut ? 2 : 1, true); buzz([120, 60, 120]); 
            xv.hurt[bl.id] = Date.now(); xv.float[bl.id] = { t: Date.now(), kind: 'bad', txt: bl.cut ? '⛔ Hết lối!' : '⛔ ' + esc(e.who) + ' chặn' }; if (xv.render) { xv.render(); setTimeout(() => xv.render && xv.render(), 3600); } }, 1400);
        }
        if (!tv && mine && (e.done || []).filter(Boolean).length) {
          q(() => {
            let top = 0;
            e.done.forEach(id => { const t = MAP().TK[id]; if (!t) return; top = Math.max(top, t.pts); xv.lit[t.a] = xv.lit[t.b] = Date.now(); xv.float[id] = { t: Date.now(), kind: 'ok' + (t.pts >= 12 ? ' big' : ''), txt: '✓ Xong! +' + t.pts }; });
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
      else if (e.type === 'gameover' && v.final) {
        // the reveal's sounds, on endHTML's own timetable: a tick per chip (a thud for −), a knock per total, the
        // fanfare when the winner is stamped; the last place gets a little groan, not the fanfare
        const won = (e.winners || []).indexOf(v.me) >= 0, loud = tv || !quiet, P = endPlan(v, !tv), off = endOff(v), rows = v.final.rows;
        const at = (ms, f) => { if (ms - off >= -50) xv.endTimers.push(setTimeout(f, Math.max(0, ms - off))); };
        const lastP = Math.max(...rows.map(r => r.place));
        rows.forEach(r => {
          const p = P.rows[r.name], mine = r.name === v.me;
          if (loud) p.chips.forEach(c => at(c, () => (p.bad.indexOf(c) >= 0 ? A.sfx('thump', 0.35) : A.sfx('tick', 0.3))));
          at(p.total, () => { if (loud || mine) A.sfx(r.place === 1 ? 'coin' : 'knock', 0.6); if (!tv && mine && rows.length > 1 && r.place === lastP && r.place > 1) A.sfx('blocked', 0.4); });
        });
        at(P.stamp, () => { if (loud || won) { A.sfx('win', 0.8); A.sfx('crackers', 0.5); } if ((tv || won) && CT && CT.confetti) CT.confetti(110); });
      }
    });
    return claimed;
  }

  /* ---------- taps ---------- */
  function zoomTo(x, y, kk) {
    const B = xv.vb || AR().frame, k = kk || AR().zk || 2.2, hw = B[2] / 2 / k, hh = B[3] / 2 / k;
    xv.zoom = { x: Math.max(B[0] + hw, Math.min(B[0] + B[2] - hw, x)), y: Math.max(B[1] + hh, Math.min(B[1] + B[3] - hh, y)), k };
  }
  // the map glides to its new frame (250 ms) instead of snapping. The glide lives in xv.gl, and mapSVG draws its current
  // frame, so a render that lands mid-glide (someone else's move) carries on from where it is: no snap, no blink
  function rezoom(ctx, change) {
    const s0 = document.querySelector('.pk-ph.xv .xv-svg'), from = (s0 && s0.getAttribute('viewBox')) || vbOf(xv.zoom);
    change();
    const to = vbOf(xv.zoom);
    xv.gl = from === to ? null : { a: from.split(' ').map(Number), b: to.split(' ').map(Number), t0: Date.now() };
    ctx.render();
    if (!xv.gl) return;
    const g = xv.gl, step = () => {
      if (xv.gl !== g) return;
      const s = document.querySelector('.pk-ph.xv .xv-svg'), cur = glideAt(Date.now());
      if (!cur) xv.gl = null;
      if (s) s.setAttribute('viewBox', cur || vbOf(xv.zoom));
      if (cur) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // when my turn passes on, the map zooms back out (Hoàng Sa and Trường Sa come back); a zoom made while waiting stays
  function autoOut(e, v, ctx) {
    if (!ctx || !ctx.render || !xv.zoom || xv.turnWho !== v.me || e.who === v.me) return;
    if (xv.holdZ && Date.now() - xv.holdZ < 8000) return;   // my own claim is still playing out: it zooms out when done
    xv.sel = null; xv.pay = null; rezoom(ctx, () => { xv.zoom = null; });
  }
  // the free route nearest a tap (a double's two sides lie side by side: the nearer side wins, not paint order)
  function nearestRoute(v, x, y) {
    const owner = v.owner || {}, n = (v.order || []).length;
    let best = null, bd = 1e9;
    MAP().ROUTES.forEach(r => {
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
  // zoomed out, a tap right on one route (≤ 5 units) with no other route near (≤ 12) picks it at once
  function soleRoute(v, x, y) {
    const owner = v.owner || {}, n = (v.order || []).length, d = [];
    MAP().ROUTES.forEach(r => {
      if (owner[r.id] || (r.twin && owner[r.twin] && n <= 3)) return;
      const c = geo(r).cars; let bd = 1e9;
      for (let i = 0; i < c.length; i++) {
        const p = c[i], q2 = c[i + 1] || p, dx = q2.x - p.x, dy = q2.y - p.y, L = dx * dx + dy * dy;
        const k = L ? Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / L)) : 0;
        bd = Math.min(bd, Math.hypot(x - (p.x + k * dx), y - (p.y + k * dy)), Math.hypot(x - p.x, y - p.y));
      }
      d.push({ id: r.id, d: bd });
    });
    d.sort((a, b) => a.d - b.d);
    return d[0] && d[0].d <= 5 && (!d[1] || d[1].d > 12) ? d[0].id : null;
  }
  function tapPoint(el) {
    const svg = el && el.closest('svg'), m = svg && svg.getScreenCTM(); if (!m || !xv.tapAt) return null;
    const p = svg.createSVGPoint(); p.x = xv.tapAt.x; p.y = xv.tapAt.y; return p.matrixTransform(m.inverse());
  }
  function onAct(a, el, ctx) {
    const v = ctx.view; if (v && v.map) xv.map = v.map;
    if (a === 'xv-guide') { xv.guide = !xv.guide; ctx.render(); return; }
    if (a === 'xv-endsel') { xv.endSel = el.dataset.n; K().sfx('tick', 0.4); ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'xv-tixopen') { xv.tixOpen = !xv.tixOpen; K().sfx('flip', 0.3); ctx.render(); return; }
    if (a === 'xv-tk') { xv.tsel = xv.tsel === el.dataset.id ? null : el.dataset.id; xv.tixOpen = false; K().sfx('tick', 0.4); ctx.render(); return; }
    if (a === 'xv-keep') { // tick or drop it; its two cities pulse; the engine learns the pick (the clock keeps exactly this)
      const k = keepSet(v); k[el.dataset.id] = !k[el.dataset.id]; xv.ofocus = el.dataset.id; K().sfx('flip', 0.3); ctx.render();
      ctx.send({ type: 'tsel', ids: v.offer.filter(t => k[t.id]).map(t => t.id) }); return;
    }
    if (a === 'xv-keepgo') { const k = keepSet(v), ids = v.offer.filter(t => k[t.id]).map(t => t.id); if (ids.length < v.minKeep) return; K().sfx('chip', 0.6); ctx.send({ type: 'keep', ids }); return; }
    if (a === 'xv-zout') { rezoom(ctx, () => { xv.zoom = null; }); return; }
    if (a === 'xv-hsel') { // a colour: its markers on the map (again: off); zoomed in, the map comes back out to show them all
      const c = el.dataset.c; K().sfx('tick', 0.4);
      if (xv.hc === c) { xv.hc = null; ctx.render(); return; }
      xv.hc = c; xv.tsel = null; if (xv.zoom) rezoom(ctx, () => { xv.zoom = null; }); else ctx.render(); return;
    }
    if (a === 'xv-mkc') { // a "✚3" disc: zoom in there (further each time) until its markers stand apart
      K().sfx('tick', 0.4); const x = +el.dataset.x, y = +el.dataset.y, k = xv.zoom ? Math.min(7, xv.zoom.k * 1.8) : AR().zk || 2.2;
      rezoom(ctx, () => zoomTo(x, y, k)); return;
    }
    if (a === 'xv-mk') { // a marker: zoom in on its route and pick it (pay with the colour you tapped); then Chiếm confirms.
      // On the whole map a marker with others close by only zooms in there: the markers spread out, the next tap picks
      const id = el.dataset.r, R = MAP().RT[id]; if (!R) return;
      const g = geo(R), mine = v.turn === v.me && v.stage === 'play' && !v.drew && !v.offer;
      const near = false; K().sfx('blip', 0.5);
      rezoom(ctx, () => {
        zoomTo(g.mid[0], g.mid[1], xv.zoom ? xv.zoom.k : 0); if (!mine || near) return;
        xv.sel = id; xv.tsel = null; const st = routeState(v, R);
        xv.pay = st && st.ops ? (xv.hc === 'loco' ? null : st.ops.filter(p => p.color === xv.hc).sort((p, q) => p.loco - q.loco)[0] || null) : null;
      });
      return;
    }
    if (a === 'xv-map') { // the map's background: zoom in on that spot, or back out
      if (xv.zoom) { rezoom(ctx, () => { xv.zoom = null; }); return; }
      const qq = tapPoint(el); if (!qq) return;
      const id = v.turn === v.me && v.stage === 'play' && !v.drew && !v.offer ? soleRoute(v, qq.x, qq.y) : null;
      if (id) { K().sfx('blip', 0.5); rezoom(ctx, () => { xv.sel = id; xv.pay = null; xv.tsel = null; const g = geo(MAP().RT[id]); zoomTo(g.mid[0], g.mid[1]); }); return; }
      K().sfx('tick', 0.3); rezoom(ctx, () => zoomTo(qq.x, qq.y)); return;
    }
    if (a === 'xv-route') {
      const pt = tapPoint(el), id = (pt && nearestRoute(v, pt.x, pt.y)) || el.dataset.r; if (!MAP().RT[id]) return;
      if (xv.sel === id) { xv.sel = null; xv.pay = null; ctx.render(); return; }
      K().sfx('blip', 0.5);
      rezoom(ctx, () => { xv.sel = id; xv.pay = null; xv.tsel = null; const g = geo(MAP().RT[id]); if (!xv.zoom) zoomTo(g.mid[0], g.mid[1]); });
      return;
    }
    if (a === 'xv-cancel') { rezoom(ctx, () => { xv.sel = null; xv.pay = null; xv.zoom = null; }); return; }
    if (a === 'xv-pay') { // change how you pay: a colour (grey routes), or one more Đầu Máy (round and round)
      const r = MAP().RT[xv.sel], st = routeState(v, r); if (!st || !st.pay) return;
      const c = el.dataset.c, ops = st.ops;
      if (c === 'loco') {
        const same = ops.filter(p => p.color === st.pay.color || !p.color).sort((x, y) => x.loco - y.loco);
        const i = same.findIndex(p => p.loco === st.pay.loco && p.color === st.pay.color); xv.pay = same[(i + 1) % same.length];
      } else xv.pay = ops.filter(p => p.color === c).sort((x, y) => x.loco - y.loco)[0] || xv.pay;
      K().sfx('chip', 0.4); ctx.render(); return;
    }
    if (a === 'xv-claim') {
      const r = MAP().RT[xv.sel], st = routeState(v, r); if (!st || !st.pay) return;
      // the map stays zoomed in on the route until its cars have dropped and the points popped (events zooms out)
      xv.holdZ = Date.now(); ctx.send({ type: 'build', r: r.id, pay: st.pay }); xv.sel = null; xv.pay = null; xv.hc = null; ctx.render(); return;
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
      if (rerender) xv.tvRender = rerender;
      const L0 = xv.seen || 0, fresh = evs.filter(e => e.seq > L0); xv.seen = evs.length ? evs[evs.length - 1].seq : L0;
      if (events(fresh, v, null, first, true) && rerender) rerender();
    },
    lobbyOptsHTML: (v, attr) => { const o = v.xvOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o); return '<div class="pk-opts">' + R('map', 'Bản đồ', [['vn', 'Việt Nam'], ['eu', 'Châu Âu'], ['world', 'Thế giới']]) + R('cars', 'Số toa mỗi người', [[30, '30'], [40, '40'], [45, '45']]) + R('turnSec', 'Mỗi lượt', [[0, 'Tắt'], [45, '45s'], [60, '60s'], [90, '90s']]) + '</div>'; },
    rulesHTML: rules,
    // the recorder's pace per move: a build waits for its whole show (cards fly, cars drop, points pop) before the next move
    recGapFor: (S, m) => (m.type === 'build' ? Math.max(2200, 1600 + ((MAP().RT[m.r] || {}).len || 0) * 160) : ({ draw: 700, keep: 1000, tickets: 1200 })[m.type] || 1200),
    _state: xv, _geo: geo, _endPlan: endPlan
  };
})();
