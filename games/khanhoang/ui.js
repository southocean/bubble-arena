/* Khẩn Hoang: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   Phone (one screen): the players (colour, điểm, lá, thẻ, the two bonuses), a line with the dice and what is happening,
   the island (tap a lit corner / edge / tile to place; a ghost shows where, ✓ confirms), my resources (big, countable),
   then the cost card (what I can afford lights up and is tapped to build) and my Thẻ Vận May. Bottom bar: actions only.
   Trading: Đổi opens a sheet over the island (đưa / muốn; Kho for 4:1 or your Bến, Mời for the table). An open offer
   shows on every phone over the island; the others answer Đồng ý / Từ chối, the offerer taps who to trade with.
   Big screen: the island big, pieces in player colours, the dice, resources flying from the tiles to the players,
   the scoreboard with Kênh Dài Nhất / Dân Quân Mạnh Nhất. The end tells the story: winner, points per player, the
   moments (biggest roll, trades, the Ghe Cướp's victims), the final island.
   The shell routes data-act="kh-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const G = () => window.KhanHoang;
  const ART = 'art/khanhoang/', AV = '?v=1';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const RES = ['lua', 'go', 'dat', 'trau', 'da'];
  const RN = { lua: 'Lúa', go: 'Gỗ', dat: 'Đất', trau: 'Trâu', da: 'Đá' };
  const REMO = { lua: '🌾', go: '🪵', dat: '🧱', trau: '🐃', da: '🪨' };
  const TILE = { lua: 'Ruộng Lúa', go: 'Rừng Tràm', dat: 'Bãi Đất Sét', trau: 'Đồng Cỏ', da: 'Núi Đá', dam: 'Đầm Lầy' };
  const CN = { danquan: 'Dân Quân', diem: 'Điểm', daokenh: 'Đào Kênh', duocmua: 'Được Mùa', docquyen: 'Độc Quyền' };
  const CEMO = { danquan: '🛡️', diem: '⭐', daokenh: '⛏️', duocmua: '🧺', docquyen: '💰' };
  const CART = { danquan: 'card-danquan', diem: 'card-diem', daokenh: 'card-daokenh', duocmua: 'card-duocmua', docquyen: 'card-docquyen' };
  const COLN = { do: 'Đỏ', xanh: 'Xanh', trang: 'Trắng', cam: 'Cam' };
  const COST = { kenh: { go: 1, dat: 1 }, lang: { go: 1, dat: 1, lua: 1, trau: 1 }, town: { lua: 2, da: 3 }, card: { lua: 1, trau: 1, da: 1 } };
  const BN = { kenh: 'Kênh', lang: 'Làng', town: 'Thị Trấn', card: 'Thẻ' };
  const R3 = Math.sqrt(3);
  const kh = { guide: false, mode: null, sel: null, card: null, pick: {}, give: {}, want: {}, seen: 0, rollSeq: 0, rollAt: 0, robFrom: null, robAt: 0, render: null, rerender: null, turnKey: '', newAt: {}, hold: {}, tick: {}, tickAt: {} };
  const sumOf = o => RES.reduce((t, r) => t + ((o || {})[r] || 0), 0);

  /* ---------- art: preloaded once; the painted fallback stays until a file arrives (same box, no layout change) ---------- */
  const ok = {}, asked = {};
  let artTimer = 0;
  function art(n) {
    if (ok[n]) return true;
    if (!asked[n]) {
      asked[n] = 1; const im = new Image();
      im.onload = () => { ok[n] = true; clearTimeout(artTimer); artTimer = setTimeout(() => { if (kh.render) kh.render(); if (kh.rerender) kh.rerender(); }, 120); };
      im.src = ART + n + '.webp' + AV;
    }
    return false;
  }
  const src = n => ART + n + '.webp' + AV;
  const resIco = (r, cls) => '<i class="kh-ri r-' + r + (cls ? ' ' + cls : '') + '">' + (art('res-' + r) ? '<img src="' + src('res-' + r) + '" alt="" draggable="false">' : '<b>' + REMO[r] + '</b>') + '</i>';
  const cardFace = (c, cls) => '<i class="kh-cf c-' + c + (cls ? ' ' + cls : '') + '">' + (art(CART[c]) ? '<img src="' + src(CART[c]) + '" alt="" draggable="false">' : '<b>' + CEMO[c] + '</b><em>' + CN[c] + '</em>') + '</i>';
  const costRow = c => '<span class="kh-cost">' + RES.filter(r => c[r]).map(r => Array.from({ length: c[r] }, () => resIco(r, 'xs')).join('')).join('') + '</span>';
  const bundle = o => RES.filter(r => o[r]).map(r => '<span class="kh-bun">' + resIco(r, 'sm') + (o[r] > 1 ? '<b>×' + o[r] + '</b>' : '') + '</span>').join('');
  const colOf = (v, n) => (v.color && v.color[n]) || 'trang';
  const avC = (v, n, sz) => '<span class="kh-avc c-' + colOf(v, n) + '">' + K().av(n, sz || 'sm') + '</span>';
  const who = (v, n) => (n === v.me ? 'Bạn' : esc(n));

  /* ---------- the island (SVG). Unit hex size 1, pointy-top; every corner and edge has a fixed slot so a redraw never shifts nodes ---------- */
  const HEXP = s => Array.from({ length: 6 }, (_, i) => { const a = (60 * i - 90) * Math.PI / 180; return (Math.cos(a) * s).toFixed(3) + ',' + (Math.sin(a) * s).toFixed(3); }).join(' ');
  const PAT = { // painted fallbacks: a base wash plus a quiet motif of the land
    lua: ['#9fcf5a', '#7fb544', '<path d="M2 9q2-5 0-8M6 9q2-5 0-8M10 9q2-5 0-8" stroke="#5f8f2c" stroke-width=".9" fill="none" opacity=".55"/>'],
    go: ['#3f8a4a', '#2f6e3a', '<circle cx="3" cy="4" r="2.2" fill="#2a5e31" opacity=".6"/><circle cx="9" cy="8" r="2.6" fill="#24552b" opacity=".55"/><circle cx="10" cy="2" r="1.6" fill="#2a5e31" opacity=".5"/>'],
    dat: ['#c8714a', '#ad5a37', '<path d="M0 4h12M0 8h12M3 0v4M9 4v4M5 8v4" stroke="#8f4528" stroke-width=".7" opacity=".5"/>'],
    trau: ['#b9d77a', '#a3c662', '<path d="M2 8l1-3 1 3M8 4l1-3 1 3M7 11l1-2 1 2" stroke="#7da23d" stroke-width=".8" fill="none" opacity=".6"/>'],
    da: ['#9aa0a6', '#7c838b', '<path d="M1 10l3-5 3 5zM6 6l3-5 3 5z" fill="#6a7077" opacity=".45"/>'],
    dam: ['#7d9a7e', '#5f7f68', '<path d="M0 3q1.5-1.5 3 0t3 0 3 0 3 0M0 8q1.5-1.5 3 0t3 0 3 0 3 0" stroke="#4d6b57" stroke-width=".8" fill="none" opacity=".55"/>']
  };
  function defs(tag) {
    let d = '<defs><clipPath id="' + tag + 'hc"><polygon points="' + HEXP(1) + '"/></clipPath>';
    Object.keys(PAT).forEach(t => { d += '<pattern id="' + tag + 'p-' + t + '" patternUnits="userSpaceOnUse" width=".42" height=".42" patternTransform="rotate(' + (t === 'dat' ? 0 : 12) + ')"><rect width=".42" height=".42" fill="' + PAT[t][0] + '"/><g transform="scale(.035)">' + PAT[t][2] + '</g></pattern>' +
      '<radialGradient id="' + tag + 'g-' + t + '" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".7" stop-color="' + PAT[t][1] + '" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></radialGradient>'; });
    return d + masks(tag, true) + '</defs>';
  }
  function masks(tag, inner) {
    let d = '';
    ['lang', 'thitran'].forEach(p => { if (art('piece-' + p)) d += '<mask id="' + tag + 'm-' + p + '" maskContentUnits="userSpaceOnUse" style="mask-type:alpha"><image href="' + src('piece-' + p) + '" x="-.34" y="-.34" width=".68" height=".68"/></mask>'; });
    return inner ? d : d ? '<defs>' + d + '</defs>' : '';
  }
  const HOUSE = 'M-.19 .15V-.04L0-.22L.19-.04V.15Z';
  const TOWN = 'M-.29 .17V-.06H-.1V-.2L.05-.33L.2-.2V.17Z';
  function piece(tag, k, col, extra) {
    const p = k === 'town' ? 'thitran' : 'lang';
    if (art('piece-' + p)) {
      const m = ' x="-.34" y="-.34" width=".68" height=".68" mask="url(#' + tag + 'm-' + p + ')"';
      // a dark outline (four nudged copies) so a red Làng still reads on red clay, then the tint, then the painted shading
      const ol = [[-.028, 0], [.028, 0], [0, -.028], [0, .028]].map(d => '<rect' + m + ' class="kh-pol" transform="translate(' + d[0] + ' ' + d[1] + ')"/>').join('');
      return '<g class="kh-pc c-' + col + (extra || '') + '"><rect' + m + ' class="kh-pshadow" transform="translate(.04 .05)"/>' + ol + '<rect' + m + ' class="kh-tint"/><image href="' + src('piece-' + p) + '" x="-.34" y="-.34" width=".68" height=".68" class="kh-shade"/></g>';
    }
    return '<g class="kh-pc c-' + col + (extra || '') + '"><path d="' + (k === 'town' ? TOWN : HOUSE) + '" class="kh-pf"/>' + (k === 'town' ? '<path d="M-.22 .02h.08v.08h-.08zM.07-.1h.06v.08h-.06z" class="kh-win"/>' : '<path d="M-.04 .15V.04H.04V.15" class="kh-win"/>') + '</g>';
  }
  function boat(tag) {
    if (art('ghe-cuop')) return '<image href="' + src('ghe-cuop') + '" x="-.5" y="-.5" width="1" height="1"/>';
    return '<path d="M-.42 .05Q0 .26 .42 .05L.34 .2Q0 .3-.34 .2Z" fill="#2b1d14" stroke="#120a05" stroke-width=".03"/><path d="M-.02 .05V-.4" stroke="#120a05" stroke-width=".04"/><path d="M0-.38Q.3-.2 .02 .02Z" fill="#7a1f1a" stroke="#120a05" stroke-width=".025"/><path d="M-.03-.3Q-.26-.14-.03 .0Z" fill="#a33a2a" stroke="#120a05" stroke-width=".02"/>';
  }
  // the Ghe Cướp parks beside the number (never on it): the token slides left, the boat sits right
  const BOAT_AT = 'translate(.36 .02) scale(.58)', TOK_ROB = 'translate(-.3 .06)';
  const pipsOf = n => (n ? 6 - Math.abs(7 - n) : 0);
  // a harbour: a pill on a jetty, the resource it takes (its icon) and the rate
  const PORT_OFF = .42, PW = .96, PH = .56;
  function portAt(e) {
    const g = G(), ED = g.ED, VX = g.VX, H = g.HEX, ed = ED[e], a = VX[ed.a], b = VX[ed.b], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, hc = H[ed.h[0]], dx = mx - hc.x, dy = my - hc.y, L = Math.hypot(dx, dy);
    return { a, b, x: mx + dx / L * PORT_OFF, y: my + dy / L * PORT_OFF };
  }
  // the view box hugs the shore and the harbours, so the land is as big as the box allows
  const vbCache = {};
  function viewBox(v) {
    const key = (v.ports || []).map(p => p.e).join(',');
    if (vbCache[key]) return vbCache[key];
    let x0 = -4.47, x1 = 4.47, y0 = -4.16, y1 = 4.16;
    (v.ports || []).forEach(p => { const q = portAt(p.e); x0 = Math.min(x0, q.x - PW / 2); x1 = Math.max(x1, q.x + PW / 2); y0 = Math.min(y0, q.y - PH / 2); y1 = Math.max(y1, q.y + PH / 2); });
    const m = .24; // ≥ 8 px of water round the harbours
    return (vbCache[key] = (x0 - m).toFixed(2) + ' ' + (y0 - m).toFixed(2) + ' ' + (x1 - x0 + 2 * m).toFixed(2) + ' ' + (y1 - y0 + 2 * m).toFixed(2));
  }
  // a lit corner / edge: a dark ink ring inside a bright one, breathing, so it reads on pale rice fields and dark forest alike (§8)
  const tgDot = (x, y, k) => '<g class="kh-tgd" transform="translate(' + x.toFixed(3) + ' ' + y.toFixed(3) + ') scale(' + k + ')"><circle r=".2" class="kh-tgo"/><circle r=".2" class="kh-tg"/></g>';
  /* o: { tag, mode: 'v'|'e'|'h'|null, targets: [], sel, ghost: 'lang'|'kenh'|'town'|'robber', tv, mini, vic: [names] } */
  function board(v, o) {
    const g = G(), H = g.HEX, VX = g.VX, ED = g.ED, tag = o.tag || 'kh-';
    const hot = o.hot, f = n => n.toFixed(3);
    let s = '<svg class="kh-board' + (o.tv ? ' tv' : '') + (o.mini ? ' kh-mini' : '') + '" viewBox="' + (o.mini ? '-4.62 -4.32 9.24 8.64' : viewBox(v)) + '" preserveAspectRatio="xMidYMid meet" aria-label="Hòn đảo">' + defs(tag);
    // the shore under the land, then the harbours
    s += '<g class="kh-shore">' + H.map(h => '<polygon points="' + HEXP(1.16) + '" transform="translate(' + f(h.x) + ' ' + f(h.y) + ')"/>').join('') + '</g>';
    if (!o.mini) s += '<g class="kh-ports">' + (v.ports || []).map(p => {
      const e = ED[p.e], q = portAt(p.e), a = q.a, b = q.b;
      const mine = v.me && [e.a, e.b].some(x => v.bld[x] && v.bld[x].o === v.me);
      const body = p.t === 'any' ? '<text x="0" y=".1" class="kh-prate">3:1</text>'
        : (art('res-' + p.t) ? '<image href="' + src('res-' + p.t) + '" x="-.45" y="-.22" width=".44" height=".44"/>' : '<text x="-.23" y=".09" class="kh-pemo">' + REMO[p.t] + '</text>') + '<text x=".2" y=".1" class="kh-prate">2:1</text>';
      return '<g class="kh-port' + (mine ? ' mine' : '') + '"><path d="M' + f(a.x) + ' ' + f(a.y) + 'L' + f(q.x) + ' ' + f(q.y) + 'L' + f(b.x) + ' ' + f(b.y) + '" class="kh-jetty"/>' +
        '<g transform="translate(' + f(q.x) + ' ' + f(q.y) + ')"><rect x="' + (-PW / 2) + '" y="' + (-PH / 2) + '" width="' + PW + '" height="' + PH + '" rx="' + (PH / 2) + '" class="kh-pbadge' + (p.t === 'any' ? ' any' : ' r-' + p.t) + '"/>' + body + '</g></g>';
    }).join('') + '</g>';
    // the tiles (the number slides aside on the Ghe Cướp's tile, or under my ghost boat)
    const shifted = i => i === v.robber || (o.mode === 'h' && o.sel === i);
    s += '<g class="kh-tiles">' + H.map((h, i) => {
      const t = v.tiles[i], n = t.n, red = n === 6 || n === 8, isHot = hot && n === hot && i !== v.robber;
      return '<g class="kh-hex t-' + t.t + (isHot ? ' hot' : '') + (i === v.robber ? ' robbed' : '') + '" data-h="' + i + '" transform="translate(' + f(h.x) + ' ' + f(h.y) + ')">' +
        '<polygon points="' + HEXP(0.985) + '" fill="url(#' + tag + 'p-' + t.t + ')"/>' +
        (art('tile-' + t.t) ? '<image href="' + src('tile-' + t.t) + '" x="-.875" y="-1.005" width="1.75" height="2.01" clip-path="url(#' + tag + 'hc)" preserveAspectRatio="none"/>' : '<polygon points="' + HEXP(0.985) + '" fill="url(#' + tag + 'g-' + t.t + ')"/>') +
        '<polygon points="' + HEXP(0.985) + '" class="kh-hedge"/>' +
        (n && !o.mini ? '<g class="kh-tok' + (red ? ' red' : '') + '" transform="' + (shifted(i) ? TOK_ROB : 'translate(0 .06)') + '"><circle r=".33"/><text y=".1">' + n + '</text>' +
          '<g class="kh-pips">' + Array.from({ length: pipsOf(n) }, (_, k) => '<circle cx="' + ((k - (pipsOf(n) - 1) / 2) * 0.075).toFixed(3) + '" cy=".2" r=".027"/>').join('') + '</g></g>' : '') +
        '</g>';
    }).join('') + '</g>';
    // robber targets lie on the land, under the canals and the houses
    if (o.mode === 'h' && o.targets) s += '<g class="kh-tgts m-h">' + o.targets.map(i => { const h = H[i]; return '<g class="kh-tgh' + (o.sel === i ? ' sel' : '') + '" data-act="kh-tap" data-i="' + i + '" transform="translate(' + f(h.x) + ' ' + f(h.y) + ')"><polygon points="' + HEXP(0.93) + '"/></g>'; }).join('') + '</g>';
    // canals: one slot per edge
    s += '<g class="kh-roads">' + ED.map((e, i) => {
      const o2 = v.road[i]; if (!o2) return '<g data-key="r' + i + '"></g>';
      const a = VX[e.a], b = VX[e.b], k = 0.17, ax = a.x + (b.x - a.x) * k, ay = a.y + (b.y - a.y) * k, bx = b.x - (b.x - a.x) * k, by = b.y - (b.y - a.y) * k;
      return '<g data-key="r' + i + o2 + '" data-pe="' + i + '" class="kh-road c-' + colOf(v, o2) + '"><line x1="' + f(ax) + '" y1="' + f(ay) + '" x2="' + f(bx) + '" y2="' + f(by) + '" class="kh-rl0"/><line x1="' + f(ax) + '" y1="' + f(ay) + '" x2="' + f(bx) + '" y2="' + f(by) + '" class="kh-rl1"/></g>';
    }).join('') + '</g>';
    // the Ghe Cướp
    const rh = H[v.robber];
    s += '<g class="kh-robber" data-key="rob" transform="translate(' + f(rh.x) + ' ' + f(rh.y) + ')"><g class="kh-robin"><g transform="' + BOAT_AT + '"><ellipse rx=".42" ry=".12" cy=".22" class="kh-robsh"/>' + boat(tag) + '</g></g></g>';
    // villages and towns: one slot per corner (a pulsing ring marks who I may rob)
    const vic = o.vic || [], rv = new Set(o.vic ? H[v.robber].v : []);
    s += '<g class="kh-blds">' + VX.map((x, i) => {
      const b = v.bld[i]; if (!b) return '<g data-key="b' + i + '"></g>';
      const isVic = rv.has(i) && vic.indexOf(b.o) >= 0;
      return '<g data-key="b' + i + b.k + b.o + (isVic ? 'v' : '') + '" data-pv="' + i + '" transform="translate(' + f(x.x) + ' ' + f(x.y) + ')">' + (isVic ? '<circle r=".42" class="kh-vring"/>' : '') + piece(tag, b.k, colOf(v, b.o)) + '</g>';
    }).join('') + '</g>';
    // corners and edges I may tap: a small glow inside a big invisible hit area (28 px or more on a phone)
    if ((o.mode === 'v' || o.mode === 'e') && o.targets) {
      s += '<g class="kh-tgts m-' + o.mode + '">' + o.targets.map(i => {
        const sel = o.sel === i ? ' sel' : '';
        if (o.mode === 'v') { const x = VX[i]; return '<g class="kh-tgv' + sel + '" data-act="kh-tap" data-i="' + i + '" transform="translate(' + f(x.x) + ' ' + f(x.y) + ')"><circle r=".42" class="kh-hit"/>' + tgDot(0, 0, .85) + '</g>'; }
        const e = ED[i], a = VX[e.a], b = VX[e.b], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        return '<g class="kh-tge' + sel + '" data-act="kh-tap" data-i="' + i + '"><line x1="' + f(a.x + (b.x - a.x) * .2) + '" y1="' + f(a.y + (b.y - a.y) * .2) + '" x2="' + f(b.x - (b.x - a.x) * .2) + '" y2="' + f(b.y - (b.y - a.y) * .2) + '" class="kh-hit"/><circle cx="' + f(mx) + '" cy="' + f(my) + '" r=".46" class="kh-hit"/>' +
          '<line x1="' + f(a.x) + '" y1="' + f(a.y) + '" x2="' + f(b.x) + '" y2="' + f(b.y) + '" class="kh-tgl0"/><line x1="' + f(a.x) + '" y1="' + f(a.y) + '" x2="' + f(b.x) + '" y2="' + f(b.y) + '" class="kh-tgl"/>' + tgDot(mx, my, .7) + '</g>';
      }).join('') + '</g>';
    }
    if (o.mode && o.sel != null) {
      const col = colOf(v, v.me);
      if (o.mode === 'v') { const x = VX[o.sel]; s += '<g class="kh-ghost" transform="translate(' + f(x.x) + ' ' + f(x.y) + ') scale(1.15)">' + piece(tag, o.ghost === 'town' ? 'town' : 'lang', col) + '</g>'; }
      if (o.mode === 'e') { const e = ED[o.sel], a = VX[e.a], b = VX[e.b]; s += '<g class="kh-ghost kh-road c-' + col + '"><line x1="' + f(a.x) + '" y1="' + f(a.y) + '" x2="' + f(b.x) + '" y2="' + f(b.y) + '" class="kh-rl0"/><line x1="' + f(a.x) + '" y1="' + f(a.y) + '" x2="' + f(b.x) + '" y2="' + f(b.y) + '" class="kh-rl1"/></g>'; }
      if (o.mode === 'h') { const h = H[o.sel]; s += '<g class="kh-ghost" transform="translate(' + f(h.x) + ' ' + f(h.y) + ')"><g transform="' + BOAT_AT + '">' + boat(tag) + '</g></g>'; }
    }
    return s + '</svg>';
  }

  /* ---------- dice ---------- */
  const DOTS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const die = (n, k) => '<i class="kh-die' + (k ? ' d2' : '') + '">' + Array.from({ length: 9 }, (_, i) => '<s' + (DOTS[n] && DOTS[n].indexOf(i) >= 0 ? ' class="on"' : '') + '></s>').join('') + '</i>';
  // keyed by the roll: later re-renders (950 ms, 3.3 s) keep the element, so the tumble never replays
  function dice(v, big) {
    if (!v.dice || !v.rolled) return ''; // no blank dice before the first roll, none left over from the last turn
    const el = Date.now() - kh.rollAt, rolling = kh.rollSeq && el < 900, key = 'dc' + (kh.rollSeq || 0) + (big ? 't' : '');
    const seven = v.dice[0] + v.dice[1] === 7;
    return '<span class="kh-dice' + (rolling ? ' roll' : '') + (seven ? ' seven' : '') + (big ? ' big' : '') + '" data-key="' + key + '" data-keep="' + key + '" style="--ago:-' + Math.min(el, 900) + 'ms">' + die(v.dice[0]) + die(v.dice[1], 1) + '<b>' + (v.dice[0] + v.dice[1]) + '</b></span>';
  }

  /* ---------- the players strip (phone): name + points, then lá / Kênh / Dân Quân (gold = holds the bonus) ---------- */
  function chips(v) {
    return '<div class="kh-top">' + v.players.map(p => {
      const on = v.cur === p.name, must = (v.discardWait || []).indexOf(p.name) >= 0, done = !must && (v.discardWho || []).indexOf(p.name) >= 0;
      const win = v.beat === 'win' && v.beatWho === p.name;
      const stats = must ? '<span class="kh-cst must">bỏ ' + (p.discard || '') + ' lá</span>'
        : done ? '<span class="kh-cst done">✓ đã bỏ</span>'
        : '<span class="kh-cst"><span title="Lá trong tay"><i class="kh-ic cards"></i>' + p.cards + '</span>' +
          '<span class="kh-cb' + (p.longest ? ' won' : '') + '" title="Kênh dài nhất của ' + esc(p.name) + '"><i class="kh-bon road"></i>' + (p.road || 0) + '</span>' +
          '<span class="kh-cb' + (p.mightiest ? ' won' : '') + '" title="Dân Quân đã dùng"><i class="kh-bon army"></i>' + (p.army || 0) + '</span></span>';
      return '<div class="kh-chip c-' + p.color + (on ? ' on' : '') + (must ? ' must' : '') + (done ? ' done' : '') + (win ? ' winning' : '') + (p.name === v.me ? ' me' : '') + '" data-pn="' + esc(p.name) + '">' +
        '<span class="kh-crow"><span class="kh-cav">' + K().av(p.name, 'sm') + '</span><b class="kh-cn">' + esc(p.name) + '</b>' +
        '<b class="kh-cpts">' + (p.name === v.me && v.myPts != null ? v.myPts : p.pts) + '</b></span>' + stats + '</div>';
    }).join('') + '</div>';
  }

  // who the Ghe Cướp could rob on tile h, and who it spares (and why)
  function robInfo(v, h) {
    const g = G(), owners = [];
    g.HEX[h].v.forEach(x => { const b = v.bld[x]; if (b && b.o !== v.cur && owners.indexOf(b.o) < 0) owners.push(b.o); });
    const P = n => v.players.find(p => p.name === n) || {}, friendly = v.opts && +v.opts.friendly === 1;
    const can = [], spared = [];
    owners.forEach(n => { const p = P(n); if (friendly && p.pts <= 2) spared.push({ n, why: 'hiền' }); else if (!p.cards) spared.push({ n, why: 'hết lá' }); else can.push(n); });
    return { can, spared };
  }
  const sparedLine = sp => sp.map(x => esc(x.n) + (x.why === 'hiền' ? ' được tha (Ghe Cướp hiền: ≤2 điểm)' : ' hết lá')).join(' · ');

  /* ---------- what's happening, said once: the line under the players. The bottom bar says what to tap. ---------- */
  function say(v) {
    const c = v.cur, mine = v.myTurn, st = v.stage;
    if (v.mustDiscard) { const n = sumOf(kh.pick); return (c === v.me ? 'Bạn ra 7! Bỏ <b>' : esc(c) + ' ra 7! Bạn bỏ <b>') + v.mustDiscard + '</b> lá' + (n ? ' · đã chọn ' + n : ''); }
    if (st === 'setup') {
      if (!mine) return lastLog(v);
      return 'Đặt đầu ván · <b>' + (v.setupWant === 'lang' ? 'Làng' : 'Kênh') + '</b>' + (v.setupWant === 'lang' && v.setupRound === 2 ? ' thứ hai: nhận tài nguyên quanh nó' : v.setupWant === 'lang' ? ' đầu tiên' : ' cạnh Làng vừa lập');
    }
    if (v.beat === 'win') return '<b>' + who(v, v.beatWho) + '</b> đủ ' + v.target + ' điểm!';
    if (kh.mode === 'trade') return 'Đổi chác · chọn <b>đưa</b> và <b>muốn</b>';
    if (v.trade) {
      const t = v.trade, yes = Object.keys(t.resp || {}).filter(n => t.resp[n] === 'yes');
      if (v.beat === 'trade') return 'Không ai đồng ý đổi';
      if (t.by === v.me) return yes.length ? '<b>' + yes.map(esc).join(', ') + '</b> đồng ý · chạm để đổi' : 'Lời mời của bạn đang chờ';
      return esc(t.by) + ' mời bạn đổi';
    }
    // the 7's discards: the chips say who still drops what; the line says the moment once
    if (st === 'discard') {
      if (v.beat === 'discard') return 'Mọi người đã bỏ bài';
      const mine = (v.events || []).filter(e => e.type === 'discard' && e.who === v.me && (v.discardWho || []).indexOf(v.me) >= 0).pop();
      return mine ? 'Bạn đã bỏ <b>' + mine.n + '</b> lá' : who(v, c) + ' ra 7!';
    }
    if (st === 'robber') {
      const why = isSeven(v) ? 'Ra 7! ' : 'Dân Quân! ';
      if (!mine) return why + esc(c) + ' dời Ghe Cướp';
      if (kh.sel == null) return why + 'Dời <b>Ghe Cướp</b> tới ô khác';
      const r = robInfo(v, kh.sel);
      return (r.can.length ? 'Cướp được: <b>' + r.can.map(esc).join(', ') + '</b>' : 'Ô này không cướp được ai') + (r.spared.length ? ' · ' + sparedLine(r.spared) : '');
    }
    if (st === 'steal') {
      if (!mine) return esc(c) + ' chọn người để cướp';
      const r = robInfo(v, v.robber);
      return 'Cướp 1 lá ngẫu nhiên' + (r.spared.length ? ' · ' + sparedLine(r.spared) : '');
    }
    if (st === 'roads') return mine ? 'Đào Kênh miễn phí · còn <b>' + v.free + '</b>' : lastLog(v);
    if (!mine) return lastLog(v);
    if (st === 'roll') return 'Lượt của bạn';
    if (st === 'main') {
      if (kh.mode === 'lang') return 'Lập <b>Làng</b>: 1 điểm';
      if (kh.mode === 'kenh') return 'Đào <b>Kênh</b>: nối Kênh và Làng của bạn';
      if (kh.mode === 'town') return 'Lên <b>Thị Trấn</b>: 2 điểm, 2 lá mỗi lần ra số';
      if (kh.mode === 'card') return kh.card === 'duocmua' ? '<b>Được Mùa</b>: chọn 2 tài nguyên' : kh.card === 'docquyen' ? '<b>Độc Quyền</b>: chọn 1 loại, mọi người đưa hết' : 'Dùng <b>' + CN[kh.card] + '</b>?';
      if (kh.mode === 'buy') return 'Mua một <b>Thẻ Vận May</b>?';
      return 'Lượt bạn: xây, đổi, dùng thẻ';
    }
    return '';
  }
  // what just happened (the newest line of the log), for when it's someone else's move
  const isSeven = v => !!(v.rolled && v.dice && v.dice[0] + v.dice[1] === 7);
  const lastLog = v => youLine(v, (v.log || []).slice(-1)[0] || '');
  function youLine(v, raw) {
    let line = raw;
    if (/ cướp 1 lá của /.test(line)) { const e = (v.events || []).filter(x => x.type === 'steal').pop(); if (e && e.res) line = line.replace(' 1 lá ', ' 1 ' + RN[e.res] + ' '); }
    if (/ Độc Quyền /.test(line) && v.me) { const e = (v.events || []).filter(x => x.type === 'play' && x.k === 'docquyen').pop(); if (e && e.from && e.from[v.me]) line += ' · lấy ' + e.from[v.me] + ' ' + RN[e.res] + ' của ' + v.me; }
    line = esc(line);
    if (!v.me) return line;
    const m = esc(v.me).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return line.replace(new RegExp('(^|\\s)' + m + '(?=[\\s:·,!]|$)', 'g'), (x, p, off) => p + (/\p{L}/u.test(line.slice(0, off)) ? 'bạn' : 'Bạn'));
  }

  // the board's mode for this phone right now
  function boardMode(v) {
    const can = v.can || {};
    if (!v.myTurn) return {};
    if (v.stage === 'setup') return can.lang ? { mode: 'v', targets: can.lang, ghost: 'lang' } : { mode: 'e', targets: can.kenh || [], ghost: 'kenh' };
    if (v.stage === 'roads') return { mode: 'e', targets: can.kenh || [], ghost: 'kenh' };
    if (v.stage === 'robber') return { mode: 'h', targets: can.robber || [], ghost: 'robber' };
    if (v.stage === 'steal') return { vic: can.steal || [] };
    if (v.stage === 'main' && !v.trade) {
      if (kh.mode === 'lang') return { mode: 'v', targets: can.lang || [], ghost: 'lang' };
      if (kh.mode === 'town') return { mode: 'v', targets: can.town || [], ghost: 'town' };
      if (kh.mode === 'kenh') return { mode: 'e', targets: can.kenh || [], ghost: 'kenh' };
    }
    return {};
  }

  /* ---------- my hand: five resources, big and countable; pickers reuse it.
     Cards still flying in are held back (kh.hold) so the count ticks up when each one lands. ---------- */
  function handRow(v) {
    const picking = v.mustDiscard ? 'discard' : kh.mode === 'card' && (kh.card === 'duocmua' || kh.card === 'docquyen') ? kh.card : null;
    const h = v.hand || {};
    return '<div class="kh-hand' + (picking ? ' pick p-' + picking : '') + '">' + RES.map(r => {
      const n = Math.max(0, (h[r] || 0) - (kh.hold[r] || 0)), p = kh.pick[r] || 0;
      const act = picking === 'discard' ? (n - p > 0 || p ? ' data-act="kh-pick" data-r="' + r + '"' : '') : picking ? ' data-act="kh-pick" data-r="' + r + '"' : '';
      const ck = 'rn' + r + n + ':' + (kh.tick[r] || 0);
      return '<button class="kh-res r-' + r + (n ? '' : ' zero') + (p ? ' picked' : '') + '"' + (act || ' tabindex="-1"') + ' data-res="' + r + '">' + resIco(r) +
        '<b class="kh-rn' + (kh.tick[r] && Date.now() - kh.tickAt[r] < 600 ? ' tick' : '') + '" data-key="' + ck + '" data-keep="' + ck + '">' + n + '</b>' +
        (p ? '<em class="kh-pk">' + (picking === 'discard' ? '−' + p : picking === 'docquyen' ? '✓ gom' : '+' + p) + '</em>' : '<small>' + RN[r] + '</small>') + '</button>';
    }).join('') + '</div>';
  }

  /* ---------- the cost card: what I can afford lights up (tap to build); my Thẻ Vận May next to it ---------- */
  const SN = { danquan: 'Quân', diem: 'Điểm', daokenh: 'Đào', duocmua: 'Mùa', docquyen: 'Độc' };
  // a cost as icons with a count badge, at most two kinds per row
  function costGrid(c) {
    const ks = RES.filter(r => c[r]), rows = ks.length > 2 ? [ks.slice(0, 2), ks.slice(2)] : [ks];
    return '<span class="kh-cost">' + rows.map(row => '<span>' + row.map(r => '<span class="kh-ci">' + resIco(r, 'xs') + (c[r] > 1 ? '<b>' + c[r] + '</b>' : '') + '</span>').join('') + '</span>').join('') + '</span>';
  }
  function toolRow(v) {
    const can = v.can || {}, a = v.afford || {}, live = v.myTurn && !v.beat && v.stage === 'main' && !v.trade && !v.mustDiscard && kh.mode !== 'trade';
    const ready = { kenh: a.kenh && (can.kenh || []).length, lang: a.lang && (can.lang || []).length, town: a.town && (can.town || []).length, card: a.card };
    const tiles = ['kenh', 'lang', 'town', 'card'].map(b => {
      const on = live && ready[b], sel = b === 'card' ? kh.mode === 'buy' : kh.mode === b;
      return '<button class="kh-bt b-' + b + (on ? ' on' : ' off') + (sel ? ' sel' : '') + '"' + (on ? ' data-act="kh-build" data-b="' + b + '"' : ' tabindex="-1"') + '><b>' + BN[b] + '</b>' + costGrid(COST[b]) + '</button>';
    }).join('');
    const groups = {}; (v.dev || []).forEach(d => { const g = groups[d.k] || (groups[d.k] = { n: 0, ok: false, fresh: 0 }); g.n++; if (d.ok) g.ok = true; if (d.fresh) g.fresh++; });
    const ks = Object.keys(groups), cardLive = v.myTurn && !v.beat && (v.stage === 'main' || v.stage === 'roll') && !v.trade && !v.mustDiscard && kh.mode !== 'trade';
    const devs = ks.map(c => { const g = groups[c], sel = kh.mode === 'card' && kh.card === c, ok = g.ok && cardLive;
      return '<button class="kh-dv' + (ok ? ' ok' : '') + (sel ? ' sel' : '') + (c === 'diem' ? ' diem' : '') + '"' + (ok ? ' data-act="kh-card" data-c="' + c + '"' : ' tabindex="-1"') + ' title="' + CN[c] + '"><span class="kh-dvf">' + cardFace(c) + (g.n > 1 ? '<em>×' + g.n + '</em>' : '') + (g.fresh ? '<small>mới</small>' : '') + '</span><i>' + SN[c] + '</i></button>'; }).join('');
    return '<div class="kh-tools"><div class="kh-builds">' + tiles + '</div><div class="kh-devs' + (ks.length ? '' : ' none') + (ks.length > 3 ? ' tight' : '') + '">' + (ks.length ? devs : '<span class="kh-nodev">Thẻ Vận May</span>') + '</div></div>';
  }

  /* ---------- trading ---------- */
  function tradeSheet(v) {
    const h = v.hand || {}, r = v.rates || {}, bank = bankDeal(v);
    const row = (side, label) => '<div class="kh-trow"><span class="kh-tl">' + label + '</span><div class="kh-tres">' + RES.map(x => {
      const n = (kh[side][x] || 0), dis = side === 'give' ? h[x] - n <= 0 && !n : false;
      return '<button class="kh-tc r-' + x + (n ? ' on' : '') + (dis ? ' dim' : '') + '" data-act="kh-t" data-side="' + side + '" data-r="' + x + '"' + (dis ? ' disabled' : '') + '>' + resIco(x) + (n ? '<b>' + n + '</b>' : '') +
        (side === 'give' ? '<small class="kh-rate' + (r[x] < 4 ? ' good' : '') + '">' + r[x] + ':1</small>' : '') + '</button>';
    }).join('') + '</div></div>';
    return '<div class="kh-sheet"><div class="kh-shead"><b>⇄ Đổi chác</b>' + (sumOf(kh.give) || sumOf(kh.want) ? '<button class="kh-clr" data-act="kh-tclear">↺ Xoá</button>' : '') + '</div>' +
      row('give', 'Bạn đưa') + row('want', 'Bạn muốn') +
      '<p class="kh-shint">' + (bank ? '🏦 Kho đổi ngay: ' + bank.n + ' ' + RN[bank.give] + ' → 1 ' + RN[bank.get] : portHint(r)) + '</p></div>';
  }
  function portHint(r) {
    const good = RES.filter(x => r[x] < 4);
    if (!good.length) return 'Kho đổi 4 lấy 1 · Làng cạnh bến được đổi rẻ hơn';
    return 'Kho đổi 4 lấy 1 · bến của bạn: ' + good.map(x => RN[x] + ' ' + r[x] + ':1').join(', ');
  }
  // the sheet's pick is a bank trade: one kind given at your rate, one kind wanted ×1
  function bankDeal(v) {
    const g = RES.filter(x => kh.give[x]), w = RES.filter(x => kh.want[x]);
    if (g.length !== 1 || w.length !== 1 || kh.want[w[0]] !== 1 || !v.rates || kh.give[g[0]] !== v.rates[g[0]]) return null;
    return { give: g[0], get: w[0], n: v.rates[g[0]] };
  }
  const words = o => RES.filter(r => o[r]).map(r => o[r] + ' ' + RN[r]).join(' + ');
  // an offer, written from my seat: what I get, what I give. It carries its own 20 s clock (the only clock on screen while it's open)
  function offerCard(v, tv) {
    const t = v.trade; if (!t) return '';
    const others = v.order.filter(n => n !== t.by), mineOffer = t.by === v.me && !tv;
    const reps = others.map(n => { const r = t.resp[n], pick = mineOffer && r === 'yes';
      return '<' + (pick ? 'button data-act="kh-deal" data-n="' + esc(n) + '"' : 'span') + ' class="kh-rep ' + (r || 'wait') + (pick ? ' pick' : '') + '">' + avC(v, n, tv ? 'md' : 'sm') + '<i>' + (r === 'yes' ? '✓' : r === 'no' ? '✗' : '…') + '</i>' + (tv || pick ? '<b>' + esc(n) + '</b>' : '') + '</' + (pick ? 'button' : 'span') + '>'; }).join('');
    const side = (lab, o) => '<span class="kh-ofs"><small>' + lab + '</small>' + RES.filter(r => o[r]).map(r => '<span class="kh-ofr">' + resIco(r, 'sm') + '<em>' + o[r] + ' ' + RN[r] + '</em></span>').join('') + '</span>';
    const deal = tv ? side(esc(t.by) + ' đưa', t.give) + side('lấy', t.want)
      : mineOffer ? side('Bạn đưa', t.give) + side('Bạn nhận', t.want) : side('Bạn nhận', t.give) + side('Bạn đưa', t.want);
    // the big screen keeps its bar in the card; a phone wears the clock on its button (or the corner badge once answered)
    const clock = tv && t.ms != null ? K().tbar((v.receivedAt || Date.now()) + t.ms, G().TRADE_MS, 'Lời mời hết hạn') : '';
    return '<div class="kh-offer' + (tv ? ' tv' : '') + '" data-key="of' + esc(t.by) + sumOf(t.give) + sumOf(t.want) + '">' +
      (tv ? '<div class="kh-ofh">' + avC(v, t.by, 'md') + '<b>' + esc(t.by) + ' mời đổi</b></div>' : '') +
      '<div class="kh-ofx">' + deal + '</div>' +
      '<div class="kh-reps">' + reps + '</div>' + clock + '</div>';
  }

  /* ---------- phone ---------- */
  function sync(v) {
    const key = v.game + ':' + v.turnNo + ':' + v.stage + ':' + (v.cur || '');
    if (key !== kh.turnKey) {
      const keepTrade = kh.mode === 'trade' && v.myTurn && v.stage === 'main';
      kh.turnKey = key; kh.sel = null; if (!keepTrade) kh.mode = null; kh.card = null;
      if (!v.mustDiscard) kh.pick = {};
    }
    if (!v.myTurn && kh.mode) { kh.mode = null; kh.sel = null; }
    if (v.trade && kh.mode && kh.mode !== 'trade') { kh.mode = null; kh.sel = null; }
    if (v.trade && kh.mode === 'trade') kh.mode = null;
    if (!v.mustDiscard && !(kh.mode === 'card')) kh.pick = {};
    const h = v.hand || {}; RES.forEach(r => { if ((kh.give[r] || 0) > (h[r] || 0)) kh.give[r] = h[r] || 0; });
  }
  function phone(v, ctx) {
    kh.render = ctx.render;
    if (v.phase === 'over') return '<section class="pk-ph kh over">' + endHTML(v, false) + '</section>';
    if (!v.tiles) return '<section class="pk-ph kh"><p class="pk-status"><i></i>Đang chia đảo…</p></section>';
    sync(v);
    kh.target = v.target; // the rules popup names this table's target
    const bm = boardMode(v);
    let h = '<section class="pk-ph kh st-' + v.stage + (v.myTurn ? ' mine' : '') + '">' + chips(v) +
      '<div class="kh-say">' + dice(v, false) + '<p>' + say(v) + '</p><button class="kh-help" data-act="kh-guide" aria-label="Luật chơi">?</button></div>' +
      '<div class="kh-isle">' + board(v, Object.assign({ tag: 'khp-', sel: kh.sel, hot: hotNow(v) }, bm)) +
      // the react button parks in the empty water at the island's bottom-left (app.js placeFab), out of the button row
      '<i class="fab-spot' + (kh.mode === 'trade' || v.trade ? ' up' : '') + '" aria-hidden="true"></i>' + // (top-left while a card covers the bottom)
      (kh.mode === 'trade' ? tradeSheet(v) : '') + (v.trade ? offerCard(v, false) : '') + '</div>' +
      (v.inGame ? handRow(v) + toolRow(v) : '');
    h += '<div class="pk-act">' + actions(v) + '</div>';
    return h + '</section>';
  }
  const hotNow = v => (v.dice && kh.rollSeq && Date.now() - kh.rollAt < 3200 ? v.dice[0] + v.dice[1] : null);

  // the bottom bar: actions only (NAM-NGU §D4a). One clock per screen (§5): the default action wears the ring (Tung xúc xắc,
  // Hết lượt, ✗ Huỷ lời mời, ✗ Từ chối); otherwise the clock is the corner badge (setup, the 7, the Ghe Cướp, waiting).
  // Nothing mine to do: the dashed wait slot .pk-wait-row, same 64 px as a button.
  function actions(v) {
    const A = K(), me = v.players.find(p => p.name === v.me);
    const wait = (n, t) => '<div class="pk-btns cols1"><div class="pk-wait-row kh-wait">' + (n ? avC(v, n, 'sm') : '') + '<span>' + t + '</span></div></div>';
    if (!me) return v.cur ? '<div class="pk-turn">' + wait(v.cur, 'Bạn đang xem · <b>' + esc(v.cur) + '</b> ' + stageWord(v)) + '</div>' : '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const st = v.stage, mine = v.myTurn, t = v.trade;
    const tEnd = t && t.ms != null ? (v.receivedAt || Date.now()) + t.ms : null;
    // the badge (style.css draws A.tbar in the action block as a corner badge; it hides itself when a button wears a ring)
    const bar = () => (t ? (tEnd ? A.tbar(tEnd, G().TRADE_MS, 'Lời mời hết hạn') : '') : v.ms != null ? A.tbar(end, v.msTotal, clockWord(v)) : '');
    const ringOn = () => (t ? (tEnd ? A.ring(tEnd, G().TRADE_MS) : '') : v.ms != null ? A.ring(end, v.msTotal) : '');
    const stat = x => '<p class="pk-status"><i></i>' + x + '</p>';
    // unavailable buttons are hidden, not greyed (NAM-NGU): B() returns '' when dis
    const btns = (list, cols) => { list = list.filter(Boolean); return '<div class="pk-btns cols' + (list.length === 1 ? 1 : (cols || list.length)) + '">' + list.join('') + '</div>'; };
    const B = (act, label, cls, dis, extra) => (dis ? '' : '<button class="btn' + (cls ? ' ' + cls : '') + '" data-act="' + act + '"' + (extra || '') + '>' + label + '</button>');
    const R = (act, label, cls) => '<button class="btn timed' + (cls ? ' ' + cls : '') + '" data-act="' + act + '">' + ringOn() + label + '</button>'; // the clock's own button
    const turn = x => '<div class="pk-turn">' + bar() + x + '</div>';
    // a beat: the step is complete on screen, nobody taps (§5b)
    if (v.beat === 'win') return turn(wait(v.beatWho, '<b>' + who(v, v.beatWho) + '</b> thắng!'));
    if (v.beat === 'discard') return turn(wait(v.cur, v.cur === v.me ? 'Bạn dời Ghe Cướp ngay' : '<b>' + esc(v.cur) + '</b> sắp dời Ghe Cướp'));
    if (v.beat === 'trade') return turn(wait(t && t.by, t && t.by === v.me ? 'Lời mời đóng lại' : '<b>' + esc(t ? t.by : '') + '</b> tiếp tục lượt'));
    if (v.mustDiscard) {
      const n = sumOf(kh.pick), left = v.mustDiscard - n;
      return turn(n ? btns([B('kh-pclear', '↺ Chọn lại', 'ghost'), left ? '' : B('kh-discard', '✓ Bỏ bài')], 2) : stat('Chạm những lá bạn muốn bỏ'));
    }
    if (t) {
      if (t.by === v.me) return turn(btns([tEnd ? R('kh-cancel', '✗ Huỷ lời mời', 'ghost') : B('kh-cancel', '✗ Huỷ lời mời', 'ghost')]));
      if (!t.resp[v.me]) return turn(btns([tEnd ? R('kh-no', '✗ Từ chối', 'ghost') : B('kh-no', '✗ Từ chối', 'ghost')].concat(t.canYes ? [B('kh-yes', '✓ Đồng ý')] : []), 2));
      return turn(wait(t.by, t.resp[v.me] === 'yes' ? 'Bạn đồng ý · chờ <b>' + esc(t.by) + '</b> chọn' : 'Bạn đã từ chối'));
    }
    if (!mine) {
      if (st === 'discard') { const w = v.discardWait || [];
        return turn('<div class="pk-btns cols1"><div class="pk-wait-row kh-wait">' + w.map(n => avC(v, n, 'sm')).join('') + '<span>' + (w.length === 1 ? '<b>' + esc(w[0]) + '</b> đang bỏ bài' : 'Chờ ' + w.length + ' người bỏ bài') + '</span></div></div>'); }
      const c = '<b>' + esc(v.cur) + '</b>';
      const line = st === 'setup' ? c + ' đang đặt ' + (v.setupWant === 'lang' ? 'Làng' : 'Kênh') : st === 'roll' ? c + ' sắp tung xúc xắc' : st === 'robber' || st === 'steal' ? c + ' đang dời Ghe Cướp' : st === 'roads' ? c + ' đang đào Kênh' : c + ' đang xây, đổi chác';
      return turn(wait(v.cur, line));
    }
    const D = (act, label, cls, dis) => '<button class="btn' + (cls ? ' ' + cls : '') + (dis ? ' dis' : '') + '" data-act="' + act + '"' + (dis ? ' disabled' : '') + '>' + label + '</button>';
    const confirm = (label, can) => btns([B('kh-cancelmode', 'Huỷ', 'ghost'), D('kh-ok', label, '', !can)]);
    // a pick on the board (setup, free Kênh, the Ghe Cướp): Huỷ clears the pick, the main slot names what the tap makes final
    const place = label => btns([D('kh-unpick', 'Huỷ', 'ghost', kh.sel == null), D('kh-ok', label, '', kh.sel == null)]);
    if (st === 'setup') return turn(place(v.setupWant === 'lang' ? '✓ Lập Làng' : '✓ Đặt Kênh'));
    if (st === 'roads') return turn(place('✓ Đặt Kênh'));
    if (st === 'robber') return turn(place('✓ Đặt Ghe Cướp'));
    if (st === 'steal') { const vs = v.can.steal || [], P = n => (v.players.find(p => p.name === n) || {});
      return turn(btns(vs.map(n => B('kh-steal', avC(v, n, 'sm') + '<span>' + esc(n) + '</span><small>' + P(n).cards + ' lá</small>', 'kh-vic', false, ' data-n="' + esc(n) + '"')), Math.max(1, vs.length))); }
    if (st === 'roll') {
      if (kh.mode === 'card') return turn(confirm('✓ Dùng ' + CN[kh.card], cardReady()));
      return turn(btns([v.ms != null ? R('kh-roll', '🎲 Tung xúc xắc', 'kh-rollb') : B('kh-roll', '🎲 Tung xúc xắc', 'kh-rollb')]));
    }
    if (st === 'main') {
      if (kh.mode === 'trade') {
        const bank = bankDeal(v), can = sumOf(kh.give) && sumOf(kh.want) && !RES.some(r => kh.give[r] && kh.want[r]);
        return turn(btns([B('kh-tclose', 'Đóng', 'ghost'), bank ? B('kh-bank', '🏦 Đổi kho') : D('kh-offer', '📣 Mời đổi', '', !can)]));
      }
      if (kh.mode === 'lang' || kh.mode === 'kenh' || kh.mode === 'town') return turn(confirm(kh.mode === 'lang' ? '✓ Lập Làng' : kh.mode === 'kenh' ? '✓ Đặt Kênh' : '✓ Lên Thị Trấn', kh.sel != null));
      if (kh.mode === 'buy') return turn(confirm('✓ Mua thẻ', true));
      if (kh.mode === 'card') return turn(confirm('✓ Dùng ' + CN[kh.card], cardReady()));
      return turn(btns([B('kh-trade', '⇄ Đổi', 'ghost'), v.ms != null ? R('kh-end', 'Hết lượt', 'kh-endb') : B('kh-end', 'Hết lượt', 'kh-endb')]));
    }
    return '<div class="pk-turn">' + stat('…') + '</div>';
  }
  const cardReady = () => (kh.card === 'duocmua' ? sumOf(kh.pick) === 2 : kh.card === 'docquyen' ? sumOf(kh.pick) === 1 : true);

  /* ---------- rules ---------- */
  function phoneModal() {
    if (kh.guide) return '<div class="modal-bg" data-act="kh-guide"><div class="modal kh-modal"><div class="kh-mscroll"><h3>🌾 Khẩn Hoang</h3>' + rules() + '</div><button class="btn ghost kh-close" data-act="kh-guide">Đóng</button></div></div>';
    return '';
  }
  // no line breaks inside a name: "miền Tây", "10 điểm", "Ghe Cướp"…
  const nbT = t => t.replace(/(miền|Ghe|Thị|Dân|Quân|Mạnh|Thẻ|Vận|Kênh|Dài|Đào|Được|Độc|Bến|Ruộng|Rừng|Bãi|Đồng|Núi|Đầm|Đất|Ra|\d+) (?=\S)/g, '$1\u00a0');
  const nb = h => h.split(/(<[^>]*>)/).map(x => (x.charAt(0) === '<' ? x : nbT(x))).join('');
  function rules() {
    const line = (b, txt) => '<div class="kh-rcost"><span>' + txt + '</span>' + costRow(COST[b]) + '</div>';
    return '<div class="pk-rules kh-rules"><img class="rules-cover" src="' + src('cover') + '" alt="" onerror="this.remove()">' +
      nb('<p><b>Khẩn Hoang</b>. 3–4 người mở đất miền Tây. Ai đủ <b>' + (kh.target || 10) + ' điểm</b> trước (trong lượt của mình) thắng.</p>') +
      nb('<p><b>Đảo:</b> 19 ô đất. Ruộng Lúa cho <b>Lúa</b>, Rừng Tràm cho <b>Gỗ</b>, Bãi Đất Sét cho <b>Đất</b>, Đồng Cỏ cho <b>Trâu</b>, Núi Đá cho <b>Đá</b>. Đầm Lầy không cho gì.</p>') +
      nb('<p><b>Đặt đầu ván:</b> mỗi người đặt 1 Làng + 1 Kênh, rồi đi ngược lại đặt thêm lần nữa. Làng thứ hai nhận ngay tài nguyên các ô quanh nó. Hai Làng không được đứng sát nhau.</p>') +
      nb('<p><b>Mỗi lượt:</b> tung 2 xúc xắc. Ô nào có số đó cho tài nguyên tới mọi Làng (1 lá) và Thị Trấn (2 lá) quanh ô.</p>') +
      nb('<p><b>Ra 7:</b> ai có hơn 7 lá bỏ một nửa. Người tung dời <b>Ghe Cướp</b> tới một ô (ô đó không cho gì) và cướp 1 lá của người có Làng cạnh ô. <b>Ghe Cướp hiền</b> (nếu bật): không cướp của người có 2 điểm trở xuống.</p>') +
      '<p><b>Xây:</b></p>' + line('kenh', 'Kênh (nối Kênh, Làng của bạn)') + line('lang', 'Làng · 1 điểm') + line('town', 'Thị Trấn (thay Làng) · 2 điểm') + line('card', 'Thẻ Vận May') +
      nb('<p><b>Đổi chác:</b> với kho 4 đổi 1; có Làng ở Bến 3:1 thì 3 đổi 1; Bến 2:1 đổi đúng loại đó 2 lấy 1. Hoặc mời cả bàn: người khác Đồng ý / Từ chối, bạn chọn đổi với ai.</p>') +
      nb('<p><b>Thẻ Vận May</b> (mỗi lượt dùng 1 thẻ, không dùng thẻ vừa mua): <b>Dân Quân</b> dời Ghe Cướp và cướp 1 lá · <b>Điểm</b> +1 điểm, giấu tới cuối · <b>Đào Kênh</b> 2 Kênh miễn phí · <b>Được Mùa</b> lấy 2 lá bất kỳ · <b>Độc Quyền</b> gọi tên một loại, mọi người đưa hết loại đó cho bạn.</p>') +
      nb('<p><b>Thưởng:</b> <b>Kênh Dài Nhất</b> (ít nhất 5 Kênh nối liền) +2 điểm · <b>Dân Quân Mạnh Nhất</b> (dùng ít nhất 3 Dân Quân) +2 điểm.</p>') + '</div>';
  }

  /* ---------- big screen ---------- */
  function scoreRow(v, p) {
    const on = v.cur === p.name, over = v.phase === 'over', must = (v.discardWait || []).indexOf(p.name) >= 0, done = !must && (v.discardWho || []).indexOf(p.name) >= 0;
    const win = v.beat === 'win' && v.beatWho === p.name;
    return '<li class="kh-sr c-' + p.color + (on ? ' on' : '') + (must ? ' must' : '') + (win ? ' winning' : '') + '" data-pn="' + esc(p.name) + '">' +
      '<span class="kh-sav">' + K().av(p.name, 'md') + '</span>' +
      '<span class="kh-sname"><b>' + esc(p.name) + '</b>' + (must ? '<small class="must">phải bỏ ' + p.discard + ' lá</small>' : done ? '<small class="done">✓ đã bỏ</small>' : '') + '</span>' +
      '<span class="kh-sstat"><span>' + p.cards + ' lá</span><span>' + p.dev + ' thẻ</span><span class="kh-sk' + (p.longest ? ' won' : '') + '"><i class="kh-bon road"></i>Kênh ' + (p.road || 0) + '</span><span class="kh-sk' + (p.mightiest ? ' won' : '') + '"><i class="kh-bon army"></i>Quân ' + (p.army || 0) + '</span></span>' +
      '<b class="kh-spts">' + p.pts + (over ? '' : '<small>/' + v.target + '</small>') + '</b></li>';
  }
  function stageWord(v) {
    if (v.beat === 'win') return 'đủ ' + v.target + ' điểm!';
    if (v.beat === 'discard') return 'mọi người đã bỏ bài';
    if (v.beat === 'trade') return 'không ai đồng ý đổi';
    return { setup: v.setupWant === 'lang' ? 'đang lập Làng' : 'đang đào Kênh', roll: 'sắp tung', main: v.trade ? 'đang mời đổi' : 'đang xây, đổi chác', discard: 'ra 7 · chờ bỏ bài', robber: isSeven(v) ? 'ra 7 · dời Ghe Cướp' : 'Dân Quân · dời Ghe Cướp', steal: 'chọn người cướp', roads: 'đào Kênh miễn phí' }[v.stage] || '';
  }
  // what the clock does at zero: one wording on the phone and the big screen
  const clockWord = v => 'Hết giờ: ' + (v.stage !== 'discard' && v.cur && v.cur !== v.me ? esc(v.cur) + ' ' : '') + ({ setup: 'tự đặt', roll: 'tự tung', robber: 'tự dời Ghe Cướp', steal: 'cướp ngẫu nhiên', roads: 'tự đào', discard: 'bỏ ngẫu nhiên', main: 'hết lượt' }[v.stage] || 'tự chơi');
  const roundOf = v => Math.max(1, Math.ceil(v.turnNo / v.order.length));
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="kh-tv over">' + bgHTML() + endHTML(v, true) + '</main>';
    if (!v.tiles) return '<main class="kh-tv">' + bgHTML() + '</main>';
    const clock = v.ms != null && !v.trade ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, clockWord(v)) : '';
    const logs = (v.log || []).slice(-3).reverse().map(l => '<li>' + esc(l) + '</li>').join('');
    const turn = v.stage === 'setup' ? 'Đặt đầu ván · vòng ' + v.setupRound + '/2' : 'Vòng ' + roundOf(v);
    return '<main class="kh-tv st-' + v.stage + '">' + bgHTML() +
      '<div class="kh-tisle">' + board(v, { tag: 'kht-', tv: true, hot: hotNow(v), vic: v.stage === 'steal' ? robInfo(v, v.robber).can : null }) + '</div>' +
      '<aside class="kh-tside' + (v.trade ? ' tight' : '') + '">' +
      '<div class="kh-tdice">' + dice(v, true) + '<div class="kh-tnow">' + avC(v, v.cur, 'md') + '<span><b>' + esc(v.cur) + '</b><small>' + stageWord(v) + '</small></span></div></div>' +
      '<p class="kh-tturn">' + turn + ' · ai đủ ' + v.target + ' điểm thắng</p>' +
      '<ol class="kh-score">' + v.players.map(p => scoreRow(v, p)).join('') + '</ol>' +
      (v.trade ? offerCard(v, true) : '<ul class="kh-tlog">' + logs + '</ul>') + clock +
      '</aside></main>';
  }
  const bgHTML = () => '<div class="kh-bg">' + (art('water-bg') ? '<img src="' + src('water-bg') + '" alt="">' : '') + '</div>';

  /* ---------- the end: the story of the game ---------- */
  function story(v) {
    const tl = v.tl || [], rolls = tl.filter(x => x.t === 'roll'), w = v.win;
    const big = rolls.slice().sort((a, b) => b.got - a.got)[0] || null;
    const trades = tl.filter(x => x.t === 'trade');
    const robs = tl.filter(x => x.t === 'rob' && x.from);
    const vic = {}; robs.forEach(r => { vic[r.from] = (vic[r.from] || 0) + 1; });
    const sevens = rolls.filter(r => r.sum === 7).length;
    const mono = tl.filter(x => x.t === 'mono').sort((a, b) => b.n - a.n)[0] || null;
    const tdeal = {}; trades.forEach(t => { tdeal[t.a] = (tdeal[t.a] || 0) + 1; tdeal[t.b] = (tdeal[t.b] || 0) + 1; });
    const trader = Object.keys(tdeal).sort((a, b) => tdeal[b] - tdeal[a])[0] || null;
    // the winning move: the winner's last thing that scored
    const winMove = w ? tl.slice().reverse().find(x => x.who === w && (x.t === 'build' && (x.what === 'lang' || x.what === 'town') || x.t === 'bonus' || x.t === 'vp')) || null : null;
    // the moments: varied (at most two robberies, two trades), oldest first, the winning move last
    const keep = [], cap = { rob: 2, trade: 2 }, seen = {};
    tl.slice().reverse().forEach(x => {
      if (x === winMove || keep.length >= 5) return;
      const ok = x.t === 'bonus' && x.who || x.t === 'mono' || x.t === 'build' && x.what === 'town' || x.t === 'trade' || x.t === 'rob' && x.from;
      if (!ok) return;
      const k = x.t === 'rob' || x.t === 'trade' ? x.t : null;
      if (k) { seen[k] = (seen[k] || 0) + 1; if (seen[k] > cap[k]) return; }
      keep.push(x);
    });
    const moments = keep.reverse(); if (winMove) moments.push(Object.assign({ win: true }, winMove));
    return { big, trades, robs, vic, sevens, mono, trader, traderN: trader ? tdeal[trader] : 0, moments, rolls: rolls.length, winMove };
  }
  const moveWords = m => (m.t === 'bonus' ? 'giành ' + (m.k === 'road' ? 'Kênh Dài Nhất' : 'Dân Quân Mạnh Nhất') : m.t === 'vp' ? 'rút thẻ Điểm' : m.what === 'town' ? 'lên Thị Trấn' : 'lập Làng');
  function momentHTML(v, m) {
    const t = m.turn ? '<span class="kh-mt">v' + Math.max(1, Math.ceil(m.turn / v.order.length)) + '</span>' : '';
    const li = (cls, n, body) => '<li' + (cls ? ' class="' + cls + '"' : '') + '>' + t + avC(v, n, 'xs') + '<span>' + nb(body) + '</span></li>';
    if (m.win) return li('win', m.who, '<b>' + esc(m.who) + '</b> ' + moveWords(m) + ' · đủ ' + v.target + ' điểm!');
    if (m.t === 'bonus') return li('', m.who, '<b>' + esc(m.who) + '</b> giành ' + (m.k === 'road' ? 'Kênh Dài Nhất (' + m.len + ')' : 'Dân Quân Mạnh Nhất (' + m.n + ')') + (m.prev ? ' của ' + esc(m.prev) : ''));
    if (m.t === 'mono') return li('', m.who, '<b>' + esc(m.who) + '</b> Độc Quyền ' + RN[m.res] + ': gom ' + m.n + ' lá');
    if (m.t === 'build') return li('', m.who, '<b>' + esc(m.who) + '</b> lên Thị Trấn');
    if (m.t === 'trade') return li('', m.a, '<b>' + esc(m.a) + '</b> đổi ' + bundle(m.give) + ' lấy ' + bundle(m.want) + ' với <b>' + esc(m.b) + '</b>');
    if (m.t === 'rob') return li('rob', m.who, '<b>' + esc(m.who) + '</b> cướp <b>' + esc(m.from) + '</b>' + (m.res && (v.me === m.who || v.me === m.from) ? ' (' + RN[m.res] + ')' : ''));
    return '';
  }
  // places: the winner first; the rest by points, equal points share a place
  function places(v) {
    const f = v.final || {}, tot = p => (f[p.name] && f[p.name].total != null ? f[p.name].total : p.pts);
    const rest = v.players.filter(p => p.name !== v.win).sort((a, b) => tot(b) - tot(a));
    const out = v.win ? [{ p: v.players.find(p => p.name === v.win), place: 1 }] : [];
    let last = null, place = out.length;
    rest.forEach((p, i) => { if (last === null || tot(p) !== last) place = out.length ? i + 2 : i + 1; last = tot(p); out.push({ p, place }); });
    return { list: out.filter(x => x.p), tot, tie: rest.some((p, i) => i && tot(p) === tot(rest[i - 1])) };
  }
  const medal = n => '<i class="kh-medal m' + Math.min(n, 4) + '">' + n + '</i>';
  /* the end is a show (NAM-NGU §7): the rows land, then every hidden Điểm card turns over on its row, one by one (last place
     first, the winner last) with a thump, and the total ticks up; then the story rolls in, the highlights pop, the winner
     glows on slow rays. Times are ms after the end began; endHTML and the gameover sounds share this plan. */
  const REV0 = 1000, REV_STEP = 700;
  function revealPlan(v) {
    const f = v.final || {}, steps = []; let at = REV0;
    places(v).list.slice().reverse().forEach(({ p }) => { const d = (f[p.name] || {}).diem || 0; for (let j = 0; j < d; j++) { steps.push({ n: p.name, j, at }); at += REV_STEP; } });
    return { steps, t0: steps.length ? at + 300 : 800 };
  }
  // how far into the show this screen is: measured once per game (later renders send the same value, so nothing restarts; E3)
  function endEl(v, tv) {
    const key = v.game + (tv ? 't' : 'p') + ':' + (v.win || '');
    if (!kh.endEl || kh.endEl.key !== key) kh.endEl = { key, el: v.endAgo == null ? 0 : Math.max(0, Math.round(Date.now() - ((v.receivedAt || Date.now()) - v.endAgo))) };
    return kh.endEl.el;
  }
  const ms = n => Math.round(n) + 'ms';
  function endHTML(v, tv) {
    const w = v.win, st = story(v), f = v.final || {}, plan = revealPlan(v), el = endEl(v, tv);
    const title = w ? (w === v.me ? 'Bạn thắng!' : esc(w) + ' thắng!') : 'Ván kết thúc';
    const sub = v.why === 'host' ? 'Chủ phòng kết thúc sớm' : v.why === 'concede' ? 'Mọi người xin thua' : v.why === 'limit' ? 'Hết số lượt' : v.why === 'empty' ? 'Bàn không còn ai' : (f[w] ? f[w].total + ' điểm sau ' + roundOf(v) + ' vòng' : '');
    const head = '<div class="kh-endhead">' + (w ? '<span class="kh-artwrap"><i class="kh-rays" aria-hidden="true"></i>' + avC(v, w, 'lg') + '</span>' : '') + '<div><h2 class="kh-stamp">' + title + '</h2><p class="kh-endsub">' + sub + '</p></div></div>';
    const pl = places(v);
    // a hidden Điểm card: its back first, then it turns to its face over the row; the total under it ticks once per card
    const vps = (p, d) => { const mine = plan.steps.filter(x => x.n === p.name);
      return '<span class="kh-vps">' + mine.map(x => '<i class="kh-vp" style="--at:' + ms(x.at) + '"><i class="kh-vpb"></i><i class="kh-vpf">' + cardFace('diem') + '</i></i>').join('') + '</span>'; };
    const total = (p, d) => { const t = pl.tot(p); if (!d) return t; const mine = plan.steps.filter(x => x.n === p.name);
      return '<span class="kh-tick">' + Array.from({ length: d + 1 }, (_, j) => '<b class="' + (j ? 'in' : '') + (j < d ? ' out' : '') + '" style="--in:' + ms(j ? mine[j - 1].at + 320 : 0) + ';--out:' + ms(j < d ? mine[j].at + 320 : 0) + '">' + (t - d + j) + '</b>').join('') + '</span>'; };
    const table = '<table class="kh-pts"><thead><tr><th></th><th></th><th>Làng</th><th>Thị Trấn</th><th>Kênh Dài</th><th>Dân Quân</th><th>Điểm thẻ</th><th>Tổng</th></tr></thead><tbody>' +
      pl.list.map(({ p, place }, i) => { const b = f[p.name] || {}, d = b.diem || 0;
        return '<tr class="c-' + p.color + (p.name === w ? ' win' : '') + (p.name === v.me ? ' me' : '') + (d ? ' vp' : '') + '" style="--r:' + i + (d ? ';--hit:' + ms(plan.steps.find(x => x.n === p.name).at) : '') + '"><td class="kh-md">' + medal(place) + '</td><td class="kh-pn"><span>' + avC(v, p.name, 'xs') + '<b>' + esc(p.name) + '</b></span></td>' +
        '<td>' + (b.lang || '·') + '</td><td>' + (b.town ? b.town + '<small> · ' + b.town * 2 + 'đ</small>' : '·') + '</td><td>' + (b.road ? '+2đ' : '·') + '</td><td>' + (b.army ? '+2đ' : '·') + '</td><td class="kh-vpc">' + (d ? vps(p, d) : '·') + '</td><td class="kh-tot">' + total(p, d) + '</td></tr>'; }).join('') + '</tbody></table>' +
      (pl.tie ? '<p class="kh-tie">Bằng điểm thì chung hạng</p>' : '');
    const hl = [];
    if (st.winMove) hl.push('<li class="win"><span>Nước quyết định</span><b>' + esc(w) + ' ' + moveWords(st.winMove) + '</b><small>vòng ' + Math.max(1, Math.ceil(st.winMove.turn / v.order.length)) + ' · đủ ' + v.target + ' điểm</small></li>');
    if (st.big && st.big.got) hl.push('<li><span>Lần tung đậm nhất</span><b>' + esc(st.big.who) + ' tung ' + st.big.sum + '</b><small>cả bàn nhận ' + st.big.got + ' lá</small></li>');
    const vk = Object.keys(st.vic).sort((a, b) => st.vic[b] - st.vic[a]);
    hl.push('<li class="rob"><span>Ghe Cướp</span><b>Ra 7: ' + st.sevens + ' lần</b><small>' + (vk.length ? esc(vk[0]) + ' bị cướp ' + st.vic[vk[0]] + ' lần' : 'không cướp được ai') + '</small></li>');
    if (st.mono && st.mono.n) hl.push('<li><span>Độc Quyền</span><b>' + esc(st.mono.who) + ' gom ' + st.mono.n + ' ' + RN[st.mono.res] + '</b><small>một thẻ, cả bàn khóc</small></li>');
    else if (v.longest) hl.push('<li><span>Kênh Dài Nhất</span><b>' + esc(v.longest) + ' · ' + ((f[v.longest] || {}).roadLen || 0) + ' Kênh</b><small>giữ thưởng +2 điểm</small></li>');
    else hl.push('<li><span>Đổi chác</span><b>' + st.trades.length + ' lần</b><small>' + (st.trader ? esc(st.trader) + ' đổi ' + st.traderN + ' lần' : 'không ai đổi với ai') + '</small></li>');
    const hlHTML = '<ul class="kh-hl">' + nb(hl.slice(0, 4).join('')) + '</ul>';
    const tl = st.moments.length ? '<section class="kh-endtl"><h4>Diễn biến</h4><ol class="kh-mom">' + st.moments.slice(tv ? -6 : -5).map(m => momentHTML(v, m)).join('') + '</ol></section>' : '';
    const isle = '<div class="kh-endisle">' + board(v, { tag: tv ? 'khe-' : 'khm-', mini: !tv, tv }) + '</div>';
    // --el: how far the show already is (negative delays continue it on a reload or a late join); --t0: the story starts
    const wrap = '<div class="kh-end' + (tv ? ' tv' : '') + (!tv && v.me && w && w !== v.me ? ' lost' : '') + '" style="--el:' + ms(el) + ';--t0:' + ms(plan.t0) + '">';
    if (tv) return wrap + '<div class="kh-endl">' + head + table + '</div><div class="kh-endc">' + isle + '</div><div class="kh-endr">' + tl + '</div>' + hlHTML + '</div>';
    return wrap + head + table + hlHTML + '<div class="kh-endmid">' + isle + tl + '</div>' +
      '<div class="kh-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div>';
  }
  const pcIco = (v, k) => '<svg class="kh-thi" viewBox="-.4 -.42 .8 .8">' + masks('kh-h' + k + '-') + piece('kh-h' + k + '-', k, 'trang') + '</svg>';

  /* ---------- moments (self-removing overlays: a re-render never replays them) ---------- */
  function rectOf(sel) { const el = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!el) return null; const r = el.getBoundingClientRect(); return r.width ? r : null; }
  function fly(fromR, toR, html, delay, cls) {
    if (!fromR || !toR) return;
    setTimeout(() => {
      const d = document.createElement('div'); d.className = 'kh-fly' + (cls ? ' ' + cls : ''); d.innerHTML = html; document.body.appendChild(d);
      const w = d.offsetWidth, h = d.offsetHeight;
      const x0 = fromR.left + fromR.width / 2 - w / 2, y0 = fromR.top + fromR.height / 2 - h / 2, x1 = toR.left + toR.width / 2 - w / 2, y1 = toR.top + toR.height / 2 - h / 2;
      d.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.4)', opacity: 0 }, { transform: 'translate(' + x0 + 'px,' + (y0 - 18) + 'px) scale(1.15)', opacity: 1, offset: 0.25 },
        { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.9)', opacity: 1, offset: 0.88 }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.5)', opacity: 0 }],
        { duration: 900, easing: 'cubic-bezier(.25,.9,.35,1)', fill: 'forwards' }).onfinish = () => d.remove();
    }, delay || 0);
  }
  // pos: 'below' (under a chip, never over it) or a list of rects to keep clear of (tried above, below, left, right)
  function label(r, text, cls, delay, pos) {
    if (!r) return;
    setTimeout(() => {
      const d = document.createElement('div'); d.className = 'kh-lab' + (cls ? ' ' + cls : ''); d.innerHTML = text;
      d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top + r.height / 2) + 'px';
      document.body.appendChild(d);
      const w = d.offsetWidth / 2, hh = d.offsetHeight / 2, mx = r.left + r.width / 2, my = r.top + r.height / 2;
      let at = [mx, my];
      if (pos === 'below' || (pos == null && r.chip)) at = [mx, r.bottom + 8 + hh];
      else if (pos === 'above') at = [mx, r.top - 6 - hh];
      else if (Array.isArray(pos)) {
        const hit = (x, y) => pos.some(q => q && x - w < q.right && x + w > q.left && y - hh < q.bottom && y + hh > q.top);
        at = [[mx, r.top - 4 - hh], [mx, r.bottom + 4 + hh], [r.left - 4 - w, my], [r.right + 4 + w, my], [mx, r.top - 30 - hh]].find(c => !hit(c[0], c[1])) || [mx, r.top - 4 - hh];
      }
      // inside the game view: never under the header bar or off the screen (NAM-NGU §8)
      const gv = document.querySelector('.kh-tv:not(.over), .pk-ph.kh'), gr = gv ? gv.getBoundingClientRect() : { top: 0, bottom: innerHeight };
      const cx = Math.min(innerWidth - 8 - w, Math.max(8 + w, at[0])), cy = Math.min(Math.min(innerHeight, gr.bottom) - 8 - hh, Math.max(Math.max(0, gr.top) + 8 + hh, at[1]));
      d.style.left = cx + 'px'; d.style.top = cy + 'px'; setTimeout(() => d.remove(), 1900);
    }, delay || 0);
  }
  function ring(r, cls, delay) {
    if (!r) return;
    setTimeout(() => {
      const d = document.createElement('div'); d.className = 'kh-ring' + (cls ? ' ' + cls : '');
      const s = Math.max(r.width, r.height);
      Object.assign(d.style, { left: (r.left + r.width / 2 - s / 2) + 'px', top: (r.top + r.height / 2 - s / 2) + 'px', width: s + 'px', height: s + 'px' });
      document.body.appendChild(d); setTimeout(() => d.remove(), 1000);
    }, delay || 0);
  }
  const root = tv => (tv ? '.kh-tv:not(.over) ' : '.pk-ph.kh ');
  const seatR = (n, tv, v) => { if (tv) return rectOf('.kh-score [data-pn="' + CSS.escape(n) + '"] .kh-sav'); if (n === v.me) return null; const r = rectOf('.kh-top [data-pn="' + CSS.escape(n) + '"]'); return r && { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height, chip: true }; };
  const handR = r => rectOf('.kh-hand [data-res="' + r + '"]');
  // labels on the table, never on the say row or the dice: the island's middle, or the Ghe Cướp
  const isleR = tv => { const r = rectOf(tv ? '.kh-tisle .kh-board' : '.pk-ph.kh .kh-isle'); if (!r) return null; const c = { left: r.left + r.width / 2 - 1, top: r.top + r.height * .44 - 1, width: 2, height: 2 }; c.right = c.left + 2; c.bottom = c.top + 2; return c; };
  const robR = tv => rectOf(root(tv) + '.kh-robber .kh-robin');
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    evs.forEach(e => {
      if (e.type === 'start') { if (!quiet) A.sfx('deal', 0.6); }
      else if (e.type === 'turn' || e.type === 'setup') {
        if (e.who === v.me && !tv) { A.sfx('yourturn', 0.7); buzz([60, 40, 60]); }
        else if (tv) A.sfx('turn', 0.4);
      }
      else if (e.type === 'roll') {
        kh.rollSeq = e.seq; kh.rollAt = Date.now();
        if (tv && kh.rerender) requestAnimationFrame(() => kh.rerender()); // the big screen drew before this event: redraw so its dice tumble too
        if (tv || !quiet || e.who === v.me) A.sfx('rattle', 0.8);
        setTimeout(() => { if (kh.render && !tv) kh.render(); if (tv && kh.rerender) kh.rerender(); }, 950);
        setTimeout(() => { if (kh.render && !tv) kh.render(); if (tv && kh.rerender) kh.rerender(); }, 3300);
        if (e.sum === 7) {
          setTimeout(() => {
            A.sfx('alter', 0.8); shake(2, false, tv);
            label(rectOf(root(tv) + '.kh-robber'), '7 · Ghe Cướp!', 'seven' + (tv ? ' tv' : ''));
            if (!tv && e.need && e.need[v.me]) buzz([200, 80, 200]); // the say row and the hand say the rest
          }, 900);
          return;
        }
        // my incoming cards are held back and tick into the hand one by one as they land
        if (!tv) (e.flows || []).forEach((f, k) => { if (f.to !== v.me) return; for (let i = 0; i < f.n; i++) holdCard(f.res, 1890 + k * 140 + i * 90); });
        // the tiles with the number glow, then their resources fly to whoever gets them
        setTimeout(() => {
          const got = (e.gains || {})[v.me];
          if (!tv && got) { A.sfx('coin', 0.6); buzz([30]); } else if (tv && (e.flows || []).length) A.sfx('coin', 0.5);
          (e.flows || []).forEach((f, k) => {
            const from = rectOf(root(tv) + '.kh-hex[data-h="' + f.h + '"] .kh-tok') || rectOf(root(tv) + '.kh-hex[data-h="' + f.h + '"]');
            const to = tv ? seatR(f.to, true, v) : f.to === v.me ? handR(f.res) : seatR(f.to, false, v);
            for (let i = 0; i < f.n; i++) fly(from, to, resIco(f.res, 'fly'), 200 + k * 140 + i * 90, tv ? 'tv' : '');
          });
          if ((e.blocked || []).some(b => tv || b.to === v.me)) label(rectOf(root(tv) + '.kh-robber'), 'Ghe chặn!', 'grey' + (tv ? ' tv' : ''), 300, [].map.call(document.querySelectorAll(root(tv) + '.kh-blds .kh-pc'), el => el.getBoundingClientRect()));
          if (!(e.flows || []).length && !tv && e.who === v.me) label(isleR(false), 'Không ai được gì', 'grey', 100);
        }, 900);
      }
      else if (e.type === 'discard') {
        if (tv || e.who === v.me) A.sfx('fold', 0.5);
        // on a phone another player's discard is their chip turning to its green tick (a label under it would land on the say row)
        if (tv || e.who === v.me) label(tv ? seatR(e.who, true, v) : rectOf('.kh-hand'), '−' + e.n + ' lá', 'down' + (tv ? ' tv' : ''));
      }
      else if (e.type === 'robber') {
        kh.robFrom = e.from; kh.robAt = Date.now();
        requestAnimationFrame(() => slideBoat(v, e, tv));
        if (tv || !quiet || e.who === v.me) A.sfx('thump', 0.7);
      }
      else if (e.type === 'steal') {
        const fromR = tv ? seatR(e.from, true, v) : e.from === v.me ? (e.res ? handR(e.res) : rectOf('.kh-hand')) : seatR(e.from, false, v);
        const toR = tv ? seatR(e.who, true, v) : e.who === v.me ? (e.res ? handR(e.res) : rectOf('.kh-hand')) : seatR(e.who, false, v);
        fly(fromR, toR, e.res ? resIco(e.res, 'fly') : '<i class="kh-ri back fly"></i>', e.from === v.me ? 0 : 150, tv ? 'tv' : '');
        if (tv) { A.sfx('steal', 0.7); shake(1, false, true); label(seatR(e.from, true, v), 'Bị cướp!', 'down tv'); }
        else if (e.from === v.me) { // robbed: a red edge, a buzz, "−1 Lúa" on the tile it left, the card flies to the thief's chip
          A.sfx('steal', 0.8); shake(2, true, false); buzz([150, 60, 150]);
          label(e.res ? handR(e.res) : rectOf('.kh-hand'), '−1 ' + (e.res ? RN[e.res] : 'lá'), 'down');
          label(robR(false) || isleR(false), esc(e.who) + ' cướp!', 'down', 500);
        }
        else if (e.who === v.me) { A.sfx('steal', 0.6); if (e.res) { holdCard(e.res, 900); label(handR(e.res), '+1 ' + RN[e.res], 'up', 800); } }
        else if (!quiet) A.sfx('steal', 0.4);
      }
      else if (e.type === 'place') {
        const loudP = tv || !quiet || e.who === v.me;
        if (loudP) A.sfx(e.what === 'kenh' ? 'snap' : 'thump', e.what === 'kenh' ? 0.6 : e.what === 'town' ? 0.8 : 0.55);
        requestAnimationFrame(() => {
          const sel = e.what === 'kenh' ? '[data-pe="' + e.at + '"]' : '[data-pv="' + e.at + '"]';
          const slot = document.querySelector(root(tv) + sel); if (!slot) return;
          const el = slot.querySelector('.kh-pc') || slot; // never the slot: its transform attribute is its place on the island
          el.style.transformBox = 'fill-box'; el.style.transformOrigin = '50% 85%';
          const r = rectOf(slot), col = 'c-' + colOf(v, e.who);
          if (e.what === 'town') growTown(slot, el, e, v, tv, r, loudP);
          else {
            el.animate([{ opacity: 0, transform: 'translateY(-40%) scale(1.6)' }, { opacity: 1, transform: 'translateY(0) scale(1)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 520, easing: 'cubic-bezier(.3,1.6,.5,1)' });
            if (e.what === 'lang') { ring(r, col, 200); if (!e.setup) { label(r, '+1 điểm', 'gold' + (tv ? ' tv' : ''), 300, 'above'); popPts(e.who, tv, v, 450); } }
          }
          if (e.gains) { Object.keys(e.gains).forEach((x, i) => { const to = tv ? seatR(e.who, true, v) : e.who === v.me ? handR(x) : seatR(e.who, false, v); fly(r, to, resIco(x, 'fly'), 400 + i * 120, tv ? 'tv' : ''); }); }
        });
      }
      else if (e.type === 'buy') {
        if (tv || e.who === v.me) A.sfx('flip', 0.6); const r = tv ? seatR(e.who, true, v) : e.who === v.me ? rectOf('.kh-devs') : seatR(e.who, false, v);
        // a hidden Điểm: only its buyer sees it, and for them it is a point won (a gold burst, the score pops)
        if (!tv && e.who === v.me && e.k === 'diem') { label(r, '⭐ +1 điểm', 'gold big', 0, 'above'); burst(r, 'gold', 14); A.sfx('coin', 0.7); popPts(v.me, false, v, 300); }
        else label(r, '+1 thẻ', 'up' + (tv ? ' tv' : ''), 0, tv ? null : 'above');
      }
      else if (e.type === 'play') {
        // the card's name on the table (the Dân Quân by the Ghe Cướp it moves), never on the say row; others' plays say whose
        const r = tv ? seatR(e.who, true, v) : (e.k === 'danquan' && robR(false)) || isleR(false);
        if (tv || !quiet || e.who === v.me) A.sfx(e.k === 'docquyen' ? 'chipsWin' : e.k === 'danquan' ? 'shout' : 'chip', 0.7);
        label(r, (tv || e.who === v.me ? '' : esc(e.who) + ': ') + CN[e.k] + '!', 'gold' + (tv ? ' tv' : ''));
        if (e.k === 'docquyen') {
          Object.keys(e.from || {}).forEach((n, i) => { const fr = tv ? seatR(n, true, v) : n === v.me ? handR(e.res) : seatR(n, false, v); const to = tv ? seatR(e.who, true, v) : e.who === v.me ? handR(e.res) : seatR(e.who, false, v); for (let j = 0; j < Math.min(4, e.from[n]); j++) fly(fr, to, resIco(e.res, 'fly'), 200 + i * 200 + j * 80, tv ? 'tv' : ''); });
          if (!tv && e.from && e.from[v.me]) { buzz([120, 60, 120]); shake(2, true, false); label(handR(e.res), '−' + e.from[v.me] + ' ' + RN[e.res], 'down', 250); } // the say row says the rest
          if (tv) shake(2, false, true);
        }
        if (e.k === 'duocmua' && !tv && e.who === v.me) (e.res || []).forEach((x, i) => label(handR(x), '+1', 'up', 300 + i * 120));
      }
      else if (e.type === 'bank') { if (tv || e.who === v.me) A.sfx('chips', 0.5); if (!tv && e.who === v.me) label(handR(e.get), '+1', 'up'); }
      else if (e.type === 'offer') { if (tv || (!quiet && e.who !== v.me)) A.sfx('blip', 0.6); if (!tv && e.who !== v.me) buzz([40]); }
      else if (e.type === 'answer') { if (tv || v.trade && v.trade.by === v.me) A.sfx(e.yes ? 'chip' : 'knock', 0.5); }
      else if (e.type === 'trade') {
        if (tv || e.a === v.me || e.b === v.me || !quiet) A.sfx('chips', 0.7);
        const ra = tv ? seatR(e.a, true, v) : e.a === v.me ? rectOf('.kh-hand') : seatR(e.a, false, v), rb = tv ? seatR(e.b, true, v) : e.b === v.me ? rectOf('.kh-hand') : seatR(e.b, false, v);
        // each card flies from its own tile (my hand) to the other seat and back, one after another; "Đổi!" once they have landed
        const at = (n, r, base) => (!tv && n === v.me ? handR(r) || base : base);
        let k = 0;
        RES.forEach(r => { for (let j = 0; j < Math.min(3, e.give[r] || 0); j++) { if (!tv && e.b === v.me) holdCard(r, k * 110 + 800); fly(at(e.a, r, ra), at(e.b, r, rb), resIco(r, 'fly'), (k++) * 110, tv ? 'tv' : ''); } });
        RES.forEach(r => { for (let j = 0; j < Math.min(3, e.want[r] || 0); j++) { if (!tv && e.a === v.me) holdCard(r, 160 + k * 110 + 800); fly(at(e.b, r, rb), at(e.a, r, ra), resIco(r, 'fly'), 160 + (k++) * 110, tv ? 'tv' : ''); } });
        label(tv ? seatR(e.b, true, v) : rb, 'Đổi!', 'gold' + (tv ? ' tv' : ''), 1000 + k * 110);
      }
      else if (e.type === 'tradeoff') { /* the card showed every ✗ for the beat and the say row said it: no toast */ }
      else if (e.type === 'bonus' && e.who) {
        A.sfx('crackers', 0.7);
        const r = tv ? seatR(e.who, true, v) : isleR(false);
        label(r, (tv || e.who === v.me ? '' : esc(e.who) + ': ') + (e.k === 'road' ? '🛶 Kênh Dài Nhất!' : '🛡️ Dân Quân Mạnh Nhất!'), 'gold big' + (tv ? ' tv' : ''), 300, tv ? null : [rectOf(root(false) + '.kh-robber .kh-robin')]);
        if (tv || e.who === v.me) setTimeout(() => CT && CT.confetti(40), 300);
        burst(tv ? seatR(e.who, true, v) : rectOf('.kh-top [data-pn="' + CSS.escape(e.who) + '"]'), 'gold', 18, 300); popPts(e.who, tv, v, 500, 2);
      }
      else if (e.type === 'discarded') { if (tv || (v.discardWho || []).indexOf(v.me) >= 0 || v.cur === v.me) A.sfx('chip', 0.5); }
      else if (e.type === 'winning') {
        // the winning build has just dropped (its 'place' event): the target lands on the island, the winner's chip glows
        A.sfx('gong', 0.6); if (!tv && e.who === v.me) buzz([80, 40, 80, 40, 160]);
        label(tv ? isleR(true) : isleR(false), (e.who === v.me && !tv ? 'Bạn' : esc(e.who)) + ' đủ ' + v.target + ' điểm!', 'gold big win' + (tv ? ' tv' : ''), 380);
        setTimeout(() => ring(tv ? seatR(e.who, true, v) : rectOf('.kh-top [data-pn="' + CSS.escape(e.who) + '"]'), 'big c-' + colOf(v, e.who)), 380);
      }
      else if (e.type === 'gameover') {
        // the unveiling, timed like endHTML: each hidden Điểm card turns over its row with a thump, then the winner's cheer
        const won = e.winner === v.me, plan = revealPlan(v), loud = tv || !quiet || won;
        plan.steps.forEach(x => { setTimeout(() => { if (loud) A.sfx('flip', 0.6); }, x.at + 120); setTimeout(() => { if (loud) A.sfx('thump', 0.6); }, x.at + 340); });
        setTimeout(() => { if (loud) A.sfx('win', 0.8); if (tv || won) { if (CT) CT.confetti(120); } }, plan.t0);
      }
    });
  }
  // Làng → Thị Trấn: the old village swells, flashes and gives way; the town grows up out of it, overshoots and settles;
  // a shock ring, a burst of sparks, "Thị Trấn! +1 điểm" on the piece, the score pops (NAM-NGU §8: points are impactful)
  function growTown(slot, el, e, v, tv, r, loud) {
    const g = G(), x = g.VX[e.at], NS = 'http://www.w3.org/2000/svg', blds = slot.parentNode, col = colOf(v, e.who);
    if (blds) {
      const old = document.createElementNS(NS, 'g'); old.setAttribute('transform', 'translate(' + x.x.toFixed(3) + ' ' + x.y.toFixed(3) + ')'); old.setAttribute('class', 'kh-oldlang');
      old.innerHTML = piece(tv ? 'kht-' : 'khp-', 'lang', col); blds.appendChild(old);
      const pc = old.firstElementChild; if (pc) { pc.style.transformBox = 'fill-box'; pc.style.transformOrigin = '50% 85%';
        pc.animate([{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.35)', filter: 'brightness(1.8)', offset: 0.45 }, { transform: 'scale(1.5)', opacity: 0, filter: 'brightness(2.2)' }], { duration: 560, easing: 'ease-in', fill: 'forwards' }); }
      setTimeout(() => old.remove(), 600);
    }
    el.animate([{ transform: 'scale(.35)', opacity: 0 }, { transform: 'scale(.35)', opacity: 0, offset: 0.3 }, { transform: 'scale(1.55)', opacity: 1, filter: 'brightness(1.7)', offset: 0.62 }, { transform: 'scale(.9)', filter: 'brightness(1)', offset: 0.8 }, { transform: 'scale(1.06)', offset: 0.9 }, { transform: 'scale(1)' }],
      { duration: 1100, easing: 'cubic-bezier(.3,1.3,.5,1)' });
    setTimeout(() => { ring(r, 'big c-' + col); burst(r, 'gold', tv ? 16 : 12); if (loud) { K().sfx('coin', 0.7); K().sfx('chipsWin', 0.5); } }, 560);
    setTimeout(() => ring(r, 'big c-' + col), 760);
    label(r, 'Thị Trấn! +1 điểm', 'gold big' + (tv ? ' tv' : ''), 700, 'above');
    popPts(e.who, tv, v, 800);
  }
  // sparks flying out of a point (self-removing, ignores taps)
  function burst(r, cls, n, delay) {
    if (!r || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    setTimeout(() => {
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, big = Math.max(40, Math.min(110, r.width * 1.6));
      for (let i = 0; i < n; i++) {
        const d = document.createElement('i'); d.className = 'kh-spark ' + (cls || ''); d.style.left = cx + 'px'; d.style.top = cy + 'px'; document.body.appendChild(d);
        const a = (i / n) * Math.PI * 2 + Math.random() * .3, L = big * (.7 + Math.random() * .5);
        d.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + (Math.cos(a) * L).toFixed(0) + 'px), calc(-50% + ' + (Math.sin(a) * L).toFixed(0) + 'px)) scale(.3)', opacity: 0 }],
          { duration: 650 + Math.random() * 250, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => d.remove();
      }
    }, delay || 0);
  }
  // the score on the chip (TV: the scoreboard) swells when points land; bigger gains swell more
  function popPts(n, tv, v, delay, k) {
    setTimeout(() => {
      const el = document.querySelector(tv ? '.kh-score [data-pn="' + CSS.escape(n) + '"] .kh-spts' : '.kh-top [data-pn="' + CSS.escape(n) + '"] .kh-cpts'); if (!el) return;
      const s = k > 1 ? 2.1 : 1.7;
      el.animate([{ transform: 'scale(1)' }, { transform: 'scale(' + s + ')', color: '#ffd25a', offset: 0.3 }, { transform: 'scale(1)' }], { duration: 700, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    }, delay || 0);
  }
  // a card still in the air: the hand shows one less until it lands, then the count ticks up (a keyed pop, never replayed)
  function holdCard(r, at) {
    kh.hold[r] = (kh.hold[r] || 0) + 1;
    setTimeout(() => {
      kh.hold[r] = Math.max(0, (kh.hold[r] || 0) - 1); kh.tick[r] = (kh.tick[r] || 0) + 1; kh.tickAt[r] = Date.now();
      if (kh.render) kh.render();
    }, at);
    clearTimeout(kh.holdT); kh.holdT = setTimeout(() => { kh.hold = {}; if (kh.render) kh.render(); }, at + 1500);
    setTimeout(() => { if (kh.render) kh.render(); }, 0);
  }
  // the island shakes (never the whole section: the bottom bar is fixed inside it); a red edge flash when it hits you
  function shake(level, onMe, tv) {
    const el = document.querySelector(tv ? '.kh-tisle' : '.pk-ph.kh .kh-isle');
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (el && !calm) { const a = [0, 4, 8, 12][level], n = 8, k = []; for (let i = 0; i <= n; i++) { const f = 1 - i / n; k.push({ transform: 'translate(' + ((i % 2 ? 1 : -1) * a * f).toFixed(1) + 'px,' + (((i * 7) % 3 - 1) * a * 0.4 * f).toFixed(1) + 'px)' }); } el.animate(k, { duration: 300 + level * 120, easing: 'ease-out' }); }
    if (onMe) { const d = document.createElement('div'); d.className = 'kh-flash'; document.body.appendChild(d); d.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: 1400, easing: 'ease-out' }).onfinish = () => d.remove(); }
  }
  // the Ghe Cướp glides from its old tile to the new one
  function slideBoat(v, e, tv) {
    const g = G(), el = document.querySelector(root(tv) + '.kh-robber .kh-robin'); if (!el || e.from == null) return;
    const a = g.HEX[e.from], b = g.HEX[e.h];
    el.animate([{ transform: 'translate(' + (a.x - b.x) + 'px,' + (a.y - b.y) + 'px) rotate(-8deg)' }, { transform: 'translate(0,-0.3px) rotate(6deg)', offset: 0.8 }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.25,.9,.35,1)' });
    setTimeout(() => ring(rectOf(el), 'rob'), 850);
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view, at = n => el.getAttribute(n);
    if (a === 'kh-guide') { kh.guide = !kh.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    const A = K(), send = m => ctx.send(m);
    // a tap only picks (a ghost on the board; another tap moves it); the named button makes it final (NAM-NGU §5a)
    if (a === 'kh-tap') { const i = +at('data-i'); if (kh.sel !== i) { kh.sel = i; A.sfx('tick', 0.4); ctx.render(); } return; }
    if (a === 'kh-unpick') { kh.sel = null; ctx.render(); return; }
    if (a === 'kh-ok') {
      const bm = boardMode(v);
      if (kh.mode === 'buy') { kh.mode = null; send({ type: 'buy' }); ctx.render(); return; }
      if (kh.mode === 'card') { const c = kh.card, res = []; RES.forEach(r => { for (let i = 0; i < (kh.pick[r] || 0); i++) res.push(r); }); kh.mode = null; kh.card = null; kh.pick = {};
        send(c === 'duocmua' ? { type: 'play', k: c, res } : c === 'docquyen' ? { type: 'play', k: c, res: res[0] } : { type: 'play', k: c }); ctx.render(); return; }
      if (kh.sel == null || bm.targets.indexOf(kh.sel) < 0) return;
      const i = kh.sel; kh.sel = null;
      if (bm.mode === 'h') send({ type: 'robber', h: i });
      else send({ type: 'build', what: bm.ghost === 'town' ? 'town' : bm.mode === 'e' ? 'kenh' : 'lang', at: i });
      kh.mode = null; ctx.render(); return;
    }
    if (a === 'kh-cancelmode') { kh.mode = null; kh.sel = null; kh.card = null; kh.pick = {}; ctx.render(); return; }
    if (a === 'kh-roll') { A.sfx('rattle', 0.5); send({ type: 'roll' }); return; }
    if (a === 'kh-end') { A.sfx('knock', 0.5); kh.mode = null; send({ type: 'end' }); return; }
    if (a === 'kh-build') { const b = at('data-b'); kh.sel = null; kh.card = null; kh.mode = kh.mode === b || (b === 'card' && kh.mode === 'buy') ? null : b === 'card' ? 'buy' : b; A.sfx('tick', 0.4); ctx.render(); return; }
    if (a === 'kh-card') { const c = at('data-c'); kh.sel = null; kh.pick = {}; if (kh.mode === 'card' && kh.card === c) { kh.mode = null; kh.card = null; } else { kh.mode = 'card'; kh.card = c; } A.sfx('flip', 0.4); ctx.render(); return; }
    if (a === 'kh-pick') {
      const r = at('data-r'), h = v.hand || {};
      if (v.mustDiscard) { const n = sumOf(kh.pick); if ((kh.pick[r] || 0) < h[r] && n < v.mustDiscard) kh.pick[r] = (kh.pick[r] || 0) + 1; else if (kh.pick[r]) kh.pick[r]--; }
      else { const max = kh.card === 'duocmua' ? 2 : 1, n = sumOf(kh.pick); if (n < max) kh.pick[r] = (kh.pick[r] || 0) + 1; else if (kh.pick[r]) kh.pick[r]--; else if (max === 1) kh.pick = { [r]: 1 }; else { kh.pick = {}; kh.pick[r] = 1; } }
      A.sfx('tick', 0.4); ctx.render(); return;
    }
    if (a === 'kh-pclear') { kh.pick = {}; ctx.render(); return; }
    if (a === 'kh-discard') { const c = {}; RES.forEach(r => { c[r] = kh.pick[r] || 0; }); kh.pick = {}; send({ type: 'discard', cards: c }); return; }
    if (a === 'kh-steal') { A.sfx('steal', 0.5); send({ type: 'steal', from: at('data-n') }); return; }
    if (a === 'kh-trade') { kh.mode = 'trade'; kh.sel = null; A.sfx('flip', 0.4); ctx.render(); return; }
    if (a === 'kh-tclose') { kh.mode = null; ctx.render(); return; }
    if (a === 'kh-tclear') { kh.give = {}; kh.want = {}; ctx.render(); return; }
    if (a === 'kh-t') {
      const side = at('data-side'), r = at('data-r'), o = kh[side], other = side === 'give' ? kh.want : kh.give, h = v.hand || {};
      if (other[r]) delete other[r];
      const max = side === 'give' ? h[r] || 0 : 9;
      o[r] = (o[r] || 0) + 1; if (o[r] > max) delete o[r];
      A.sfx('tick', 0.4); ctx.render(); return;
    }
    if (a === 'kh-bank') { const b = bankDeal(v); if (!b) return; A.sfx('chips', 0.5); send({ type: 'bank', give: b.give, get: b.get }); kh.give = {}; kh.want = {}; ctx.render(); return; }
    if (a === 'kh-offer') { A.sfx('blip', 0.5); send({ type: 'offer', give: Object.assign({}, kh.give), want: Object.assign({}, kh.want) }); kh.mode = null; ctx.render(); return; }
    if (a === 'kh-cancel') { send({ type: 'cancel' }); return; }
    if (a === 'kh-deal') { A.sfx('chips', 0.6); send({ type: 'deal', with: at('data-n') }); kh.give = {}; kh.want = {}; return; }
    if (a === 'kh-yes') { A.sfx('chip', 0.5); send({ type: 'answer', yes: true }); return; }
    if (a === 'kh-no') { A.sfx('knock', 0.4); send({ type: 'answer', yes: false }); }
  }

  window.KhanHoangUI = {
    recGap: 1100, // recording pace (test/record.mjs): a bot move every 1.1 s
    recGapFor: (S, m) => ({ roll: 1500, answer: 450, end: 550, offer: 1300 })[m.type] || 1100, // the dice need time to land; replies are quick
    phone, tvHTML, onAct, phoneModal,
    onEvents: (evs, v, ctx, first) => { kh.render = ctx.render; events(evs, v, ctx, first, false); },
    tvEvents: (evs, v, first, rerender) => { if (rerender) kh.rerender = rerender; const L0 = kh.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); kh.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML: (v, attr) => { const o = v.khOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o);
      return '<div class="pk-opts">' + R('target', 'Điểm thắng', [[8, '8'], [10, '10'], [12, '12']]) + R('turnSec', 'Mỗi lượt', [[0, 'Không giới hạn'], [60, '60s'], [90, '90s'], [120, '2 phút']]) + R('friendly', 'Ghe Cướp hiền', [[1, 'Có'], [0, 'Không']]) +
        '<p class="kh-optnote">Ghe Cướp hiền: không cướp của người có 2 điểm trở xuống.</p></div>'; },
    rulesHTML: rules
  };
})();
