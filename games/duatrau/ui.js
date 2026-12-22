/* Đua Trâu: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   Phone (one screen, no scrolling): the purses strip on top (whose turn glows); the track as a ring of 16 dirt spaces
   round the paddy (6 along the bottom and top, 2 up each side; start bottom-left, the finish line under space 16), the
   buffalo stacks standing on it; inside the ring the dice tower, the dice already out this leg (with what they rolled)
   and the five leg-ticket stacks (who holds which as faces); under the ring your purse, your tickets this leg, your five
   final cards and the two final piles. The bottom row: 🎲 Gieo in the left slot (wears the clock: at zero it rolls), the
   right side confirms what you picked (NAM-NGU §5a): tap a ticket stack → Cược chặng; tap an empty space → Ao sen / Bùn
   lầy; tap a final card → Về nhất / Về bét. Nothing picked: a dashed hint.
   Big screen: the painted race course, the same stacks on the painted oval, the tower and the ticket stacks in the paddy,
   the purses along the bottom.
   The roll is the show: the tower shakes, the die tumbles out, the stack hops space by space, a landing on others
   thumps, a tile bounces it on or back (and pays its owner). The leg board reveals the tickets, losses first. The end:
   the trophy, the finish order, the final cards turning one by one (wrong first, the 8 last), the purses, the highlights.
   The shell routes data-act="dl-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const G = () => window.DuaTrau;
  const ART = 'art/duatrau/', AV = '?v=1';
  const COLORS = ['red', 'blue', 'green', 'yellow', 'purple'], CRAZY = ['black', 'white'];
  const CNAME = { red: 'Đỏ', blue: 'Lam', green: 'Lục', yellow: 'Vàng', purple: 'Tím', black: 'Mun', white: 'Bạch' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const img = (n, cls) => '<img class="' + (cls || '') + '" src="' + ART + n + '.webp' + AV + '" alt="" draggable="false">';
  const dl = { pick: null, key: '', guide: false, seen: 0, born: {}, render: null, rerender: null, hopT: 0, armT: 0 };
  const born = key => { const t = dl.born[key] || (dl.born[key] = Date.now()); return Date.now() - t; };
  const T = () => G() || { ROLL_MS: 1250, STEP_MS: 320, LAND_MS: 500, TILE_MS: 750, LEG_LEAD: 1400, LEG_STEP: 700, LEG_HOLD: 2300 };
  const meOf = v => v.players.find(p => p.name === v.me);
  const pOf = (v, n) => v.players.find(p => p.name === n);
  const who = (v, n) => (n === v.me ? 'Bạn' : esc(n));
  const since = (v, ago) => Date.now() - ((v.receivedAt || Date.now()) - (ago || 0));
  const delay = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const pips = n => '<i class="dl-pips p' + n + '">' + '<i></i>'.repeat(n) + '</i>';

  /* ---------- geometry ---------- */
  // the phone ring: [col, row] in a 6 × 4 grid, counter-clockwise from the bottom-left; the finished stack stands on the line
  const CELL = [null, [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [5, 2], [5, 1], [5, 0], [4, 0], [3, 0], [2, 0], [1, 0], [0, 0], [0, 1], [0, 2]];
  const FIN = [0, 2.36];
  // the big screen: 17 slots round the painted oval (the 17th, between 16 and 1, is the finish)
  const tvXY = sp => { const slot = sp > 16 ? 16 : sp - 1, a = (140 - slot * 360 / 17) * Math.PI / 180; return [50 + 43 * Math.cos(a), 53.6 + 33 * Math.sin(a)]; };
  // a stack on the big screen never climbs over the next space: the step up is capped by the room to the space above
  // (and the screen top); where that room is too tight (the sides of the oval) the stack fans inward instead
  const TVW = 14.5, TVH = TVW * 0.676;
  function tvStack(sp, n) {
    sp = Math.min(sp, 17);
    const A = innerWidth / Math.max(1, innerHeight), xy = tvXY(sp); let room = xy[1] - 0.6 * TVH - 0.5;
    for (let j = 1; j <= 16; j++) { if (j === sp) continue; const o = tvXY(j); if (o[1] < xy[1] && Math.abs(o[0] - xy[0]) * A < 14.75) room = Math.min(room, xy[1] - 0.6 * TVH - (o[1] + 5) - 0.6); }
    if (n < 2) return { sx: 0, sy: 0.4 * TVH };
    const sy = Math.min(0.4 * TVH, Math.max(0, room) / (n - 1));
    return { sx: sy < 0.25 * TVH ? (xy[0] > 50 ? -1 : 1) * 3.4 : 0, sy };
  }
  // a TV piece: its box offset (vh) from the space's centre
  const tvOff = (sp, k, n) => { const s = tvStack(sp, n); return [-TVW / 2 + k * s.sx, -0.6 * TVH - k * s.sy, s]; };
  const tvStyle = (sp, k, n) => { const xy = tvXY(sp), o = tvOff(sp, k, n); return '--x:' + xy[0].toFixed(2) + ';--y:' + xy[1].toFixed(2) + ';--k:' + k + ';left:calc(' + xy[0].toFixed(2) + '% + ' + o[0].toFixed(2) + 'vh);top:calc(' + xy[1].toFixed(2) + '% + ' + o[1].toFixed(2) + 'vh)'; };
  const flipAt = sp => sp >= 9; // the top row and the left side run leftwards (a crazy runs the other way, and faces left already)
  // what the track looks like right now: while the die is still tumbling, the moving unit stands where it came from
  function shownTrack(v) {
    const t = v.track.map(a => a.slice()), L = v.last;
    if (L && L.type === 'roll' && v.phase === 'play' && since(v, L.ago) < T().ROLL_MS) { t[L.to] = t[L.to].filter(c => L.unit.indexOf(c) < 0); t[L.from] = t[L.from].concat(L.unit); }
    return t;
  }
  const rolling = v => !!(v.last && v.last.type === 'roll' && v.phase === 'play' && since(v, v.last.ago) < T().ROLL_MS);
  function placeOf(t, c) {
    for (let sp = 0; sp < t.length; sp++) { const i = t[sp].indexOf(c); if (i >= 0) { if (sp > 16) { const fin = [].concat(...t.slice(17)); return { sp, k: fin.indexOf(c), n: fin.length }; } return { sp, k: i, n: t[sp].length }; } }
    return null;
  }

  /* ---------- pieces ---------- */
  // the race order on a track: furthest space first, top of a stack first (the crazies never rank)
  function rankOf(t) {
    const out = [];
    for (let sp = t.length - 1; sp >= 0; sp--) for (let i = t[sp].length - 1; i >= 0; i--) if (COLORS.indexOf(t[sp][i]) >= 0) out.push(t[sp][i]);
    return out;
  }
  function piecesHTML(v, t, tv) {
    const all = COLORS.concat(v.crazy ? CRAZY : []), badge = '';
    return '<div class="dl-pieces">' + all.map(c => {
      const f = placeOf(t, c);
      if (!f) return '<i class="dl-b off" data-key="b-' + c + '"></i>';
      let style;
      if (tv) style = tvStyle(f.sp, f.k, f.n);
      else { const cr = f.sp > 16 ? FIN : CELL[f.sp]; style = '--c:' + cr[0] + ';--r:' + cr[1] + ';--k:' + f.k + ';--n1:' + Math.max(1, f.n - 1); }
      return '<i class="dl-b c-' + c + (flipAt(f.sp) ? ' flip' : '') + (CRAZY.indexOf(c) >= 0 ? ' crazy' : '') + '" data-key="b-' + c + '" data-c="' + c + '" style="' + style + '"><b></b>' + badge + '</i>';
    }).join('') + badgesHTML(v, tv) + '</div>';
  }
  // when the moving stack lands (the hop, plus the tile's extra jump)
  const landAt = L => T().ROLL_MS + L.path.length * T().STEP_MS + (L.tile && L.to !== L.path[L.path.length - 1] ? 650 : 0);
  // the gold 1 and silver 2 in one layer above every piece: on the top piece of a stack they sit on its back, on a
  // covered piece at the stack's side edge; until the landing they keep the old ranks (the flying unit's badge waits)
  function badgesHTML(v, tv) {
    if (v.phase !== 'play') return '';
    const L = v.last; let t = v.track, fly = [];
    if (L && L.type === 'roll') {
      const el = since(v, L.ago);
      if (el < landAt(L)) { t = v.track.map(a => a.slice()); t[L.to] = t[L.to].filter(c => L.unit.indexOf(c) < 0); t[L.from] = t[L.from].concat(L.unit); if (el >= T().ROLL_MS) fly = L.unit; }
    }
    const rk = rankOf(t);
    return [0, 1].map(i => {
      const c = rk[i], f = c && fly.indexOf(c) < 0 ? placeOf(t, c) : null;
      if (!f) return '<i class="dl-rk off" data-key="rk' + (i + 1) + '"></i>';
      let style;
      if (tv) {
        // on the top piece: centred on its back; on a covered piece: on the strip that still shows (the fanned side, else the tail edge)
        const xy = tvXY(f.sp), o = tvOff(f.sp, f.k, f.n), s = o[2], top = f.k === f.n - 1;
        const dx = top ? o[0] + TVW / 2 - 1.8 : s.sx < 0 ? o[0] + TVW - 3.5 : s.sx > 0 ? o[0] - 0.1 : o[0] - 1;
        const dy = top ? o[1] - 1.8 : s.sx ? o[1] - 1 : o[1] + TVH - s.sy / 2 - 1.8;
        style = 'left:calc(' + xy[0].toFixed(2) + '% + ' + dx.toFixed(2) + 'vh);top:calc(' + xy[1].toFixed(2) + '% + ' + dy.toFixed(2) + 'vh)';
      }
      else { const cr = f.sp > 16 ? FIN : CELL[f.sp]; style = '--c:' + cr[0] + ';--r:' + cr[1] + ';--k:' + f.k + ';--n1:' + Math.max(1, f.n - 1); }
      return '<i class="dl-rk r' + (i + 1) + (f.k < f.n - 1 ? ' side' : '') + '" data-key="rk' + (i + 1) + '" style="' + style + '">' + (i + 1) + '</i>';
    }).join('');
  }
  // the same placement in px (for the hop): mirrors the CSS of .dl-b
  function geo(root, tv) {
    const r = root.getBoundingClientRect();
    if (tv) { const pw = innerHeight * 0.145, ph = pw * 0.676; return { tv, W: r.width, H: r.height, pw, ph, st: ph * 0.4 }; }
    const cw = r.width / 6, ch = r.height / 4, pw = Math.min(cw - 2, ch * 0.9), ph = pw * 0.676;
    return { tv, W: r.width, H: r.height, cw, ch, pw, ph };
  }
  function px(g, sp, k, n) {
    if (g.tv) { const xy = tvXY(sp), o = tvOff(sp, k, n), vh = innerHeight / 100; return [xy[0] / 100 * g.W + o[0] * vh, xy[1] / 100 * g.H + o[1] * vh]; }
    const cr = sp > 16 ? FIN : CELL[sp], st = Math.min(g.ph * 0.8, (g.ch - g.ph - 30) / Math.max(1, n - 1));
    return [(cr[0] + 0.5) * g.cw - g.pw / 2, (cr[1] + 1) * g.ch - 5 - g.ph - k * st];
  }

  /* ---------- the ring (phone) ---------- */
  function cells(v, tv) {
    const mine = !tv && v.myTurn, ok = mine ? v.tileOk : [], sp0 = v.mySpot, pick = dl.pick && dl.pick.k === 'cell' ? dl.pick.sp : null;
    let h = '';
    for (let sp = 1; sp <= 16; sp++) {
      const s = v.spect.find(x => x.sp === sp), can = mine && (ok.indexOf(sp) >= 0 || sp === sp0);
      const pos = tv ? (() => { const xy = tvXY(sp); return 'left:' + xy[0].toFixed(2) + '%;top:' + xy[1].toFixed(2) + '%'; })() : 'grid-column:' + (CELL[sp][0] + 1) + ';grid-row:' + (CELL[sp][1] + 1);
      const tile = s ? tileHTML(v, s, tv) : '';
      const ghost = pick === sp ? '<span class="dl-ghost"><i>' + img('spectator-plus') + '</i><i>' + img('spectator-minus') + '</i></span>' : '';
      const tag = can ? 'button' : 'div';
      h += '<' + tag + ' class="dl-cell' + (can ? ' can' : '') + (pick === sp ? ' pick' : '') + (sp === 1 ? ' start' : '') + '" data-sp="' + sp + '" style="' + pos + '"' + (can ? ' data-act="dl-cell" aria-label="Ô ' + sp + '"' : '') + '>' +
        '<em class="dl-num">' + sp + '</em>' + tile + ghost + '</' + tag + '>';
    }
    return h;
  }
  function tileHTML(v, s, tv) {
    const k = 'ts' + s.sp + s.who + s.side + v.leg, ago = born(k);
    return '<span class="dl-tile ' + (s.side > 0 ? 'plus' : 'minus') + (ago > 700 ? ' still' : '') + '" data-key="' + k + '" style="' + delay(-ago) + '">' + img(s.side > 0 ? 'spectator-plus' : 'spectator-minus') + K().av(s.who, 'xs') + '</span>';
  }
  function tower(v, tv) {
    const L = v.last, ro = rolling(v), k = 'tw' + (L ? L.seq : 0);
    return '<span class="dl-tower' + (ro ? ' shake' : '') + '" data-key="' + k + '" style="' + (ro ? delay(-since(v, L.ago)) : '') + '">' + img('tower') + '</span>';
  }
  function dieFace(o) {
    if (o.c === 'grey') return '<span class="dl-dface">' + img('die-grey') + '<i class="dl-dval g-' + o.named + '">←' + o.v + '</i></span>';
    return '<span class="dl-dface">' + img('die-' + o.c) + '<i class="dl-dval">' + o.v + '</i></span>';
  }
  function tray(v, tv) {
    const n = v.legDice || 5, L = v.last, el = L && L.type === 'roll' ? since(v, L.ago) : 9e9;
    let h = '<div class="dl-tray">';
    for (let i = 0; i < n; i++) {
      const o = v.out[i];
      if (!o) { h += '<span class="dl-die none"></span>'; continue; }
      const fresh = L && L.type === 'roll' && i === v.out.length - 1 && el < T().ROLL_MS + 400, k = 'd' + v.leg + '-' + i;
      h += '<span class="dl-die' + (fresh ? ' out' : '') + '" data-key="' + k + (fresh ? 'f' : '') + '" style="--i:' + i + ';' + (fresh ? delay(-el) : '') + '">' + dieFace(o) + '</span>';
    }
    return h + '</div>';
  }
  function bets(v, tv) {
    const mine = !tv && v.myTurn, pick = dl.pick && dl.pick.k === 'bet' ? dl.pick.c : null;
    return '<div class="dl-bets">' + COLORS.map(c => {
      const left = v.tiles[c] || [], top = left[0], can = mine && left.length > 0;
      const holders = []; v.players.forEach(p => p.tickets.forEach(t => { if (t.c === c) holders.push(p.name); }));
      const tag = can ? 'button' : 'div';
      return '<' + tag + ' class="dl-bet c-' + c + (can ? ' can' : '') + (pick === c ? ' pick' : '') + (left.length ? '' : ' gone') + ' d' + left.length + '"' + (can ? ' data-act="dl-bet" data-c="' + c + '" aria-label="Vé ' + CNAME[c] + ' ' + top + '"' : '') + '>' +
        '<span class="dl-ticket">' + img('bet-' + c) + '<b>' + (top || '') + '</b></span>' +
        '<span class="dl-hold">' + holders.slice(-4).map(n => K().av(n, 'xs')).join('') + '</span></' + tag + '>';
    }).join('') + '</div>';
  }
  function legBoard(v, tv) {
    const L = v.legNow; if (!L || (v.beat !== 'leg' && v.beat !== 'lastleg')) return '';
    const el = since(v, L.ago), k = 'lg' + L.n + (tv ? 't' : '');
    const pod = '<div class="dl-lpod">' + [0, 1].map(i => '<span class="dl-lp p' + i + '"><i class="dl-lb c-' + L.rank[i] + '"><b></b></i><em>' + (i ? 'Nhì' : 'Nhất') + '</em></span>').join('') + '</div>';
    const rows = L.lines.length ? L.lines.map((ln, i) => {
      const t = T().LEG_LEAD + i * T().LEG_STEP - el;
      return '<li class="' + (ln.who === v.me ? 'me' : '') + (ln.sum > 0 ? ' up' : ln.sum < 0 ? ' down' : '') + '" style="' + (t < -600 ? 'animation:none' : delay(t)) + '">' + K().av(ln.who, 'sm') + '<span class="dl-ln">' + esc(ln.who) + '</span>' +
        '<span class="dl-lt">' + ln.items.map(it => '<span class="dl-mt c-' + it.c + (it.d > 0 ? ' win' : ' lose') + '">' + img('bet-' + it.c) + '<b>' + it.v + '</b><em>' + (it.d > 0 ? '+' + it.d : it.real ? '−' + Math.abs(it.real) : '0') + '</em></span>').join('') + '</span>' +
        '<b class="dl-ls">' + (ln.sum > 0 ? '+' + ln.sum : ln.sum < 0 ? '−' + Math.abs(ln.sum) : '0') + '</b></li>';
    }).join('') : '<li class="none" style="' + delay(T().LEG_LEAD - el) + '">Không ai cược chặng này</li>';
    return '<div class="dl-leg' + (tv ? ' tv' : '') + '" data-key="' + k + '" data-keep="' + k + '" style="' + (el > 600 ? 'animation:none' : delay(-el)) + '"><h4>Hết chặng ' + L.n + '</h4>' + pod + '<ol class="dl-lrows n' + L.lines.length + '">' + rows + '</ol></div>';
  }
  function ring(v) {
    const t = shownTrack(v);
    return '<div class="dl-ring">' + '<div class="dl-cells">' + cells(v, false) + '</div><i class="dl-finish" aria-hidden="true"></i>' +
      '<div class="dl-mid"><div class="dl-trow">' + tower(v) + '<div class="dl-trayw"><small>Chặng <b>' + v.leg + '</b><span class="dl-piles"><i class="dl-pile win">🏆<b>' + v.piles.win.length + '</b></i><i class="dl-pile lose">🐢<b>' + v.piles.lose.length + '</b></i></span></small>' + tray(v) + '</div></div>' + bets(v) + '</div>' +
      piecesHTML(v, t, false) + legBoard(v, false) + '</div>';
  }

  /* ---------- the strip and your row ---------- */
  // while the leg board plays, a purse holds back the lines not yet revealed (each ticks when its coins land)
  const LINE_AT = i => T().LEG_LEAD + i * T().LEG_STEP + 120;
  function coinsShown(v, p) {
    const L = v.legNow; if (!L || (v.beat !== 'leg' && v.beat !== 'lastleg')) return p.coins;
    const el = since(v, L.ago); let c = p.coins;
    L.lines.forEach((ln, i) => { if (ln.who === p.name && LINE_AT(i) > el) c -= ln.sum; });
    return c;
  }
  function strip(v) {
    const n = v.players.length;
    return '<div class="dl-top n' + n + (n > 5 ? ' many' : '') + '">' + v.players.map(p => {
      const turn = v.phase === 'play' && p.name === v.cur;
      return '<div class="dl-pl' + (turn ? ' turn' : '') + (p.name === v.me ? ' me' : '') + (p.gone ? ' gone' : '') + '" data-pn="' + esc(p.name) + '">' + K().av(p.name, 'sm') +
        '<span class="dl-plt"><small>' + esc(p.name) + '</small><b class="dl-coin">' + coinsShown(v, p) + '</b></span></div>';
    }).join('') + '<button class="pk-guide-btn dl-guide" data-act="dl-guide">Luật</button></div>';
  }
  const miniTix = l => l.map(t => '<span class="dl-mt c-' + t.c + '">' + img('bet-' + t.c) + '<b>' + t.v + '</b></span>').join('');
  function meRow(v) {
    const me = meOf(v); if (!me || me.gone) return '<div class="dl-me watch"><span>Bạn đang xem · lượt của <b>' + esc(v.cur || '') + '</b></span><i class="fab-spot" aria-hidden="true"></i></div>';
    const mine = v.myTurn, pick = dl.pick && dl.pick.k === 'card' ? dl.pick.c : null;
    const cards = v.myCards.map(x => { const can = mine && !x.pile, tag = can ? 'button' : 'span';
      return '<' + tag + ' class="dl-card c-' + x.c + (x.pile ? ' used ' + x.pile : '') + (can ? ' can' : '') + (pick === x.c ? ' pick' : '') + '"' + (can ? ' data-act="dl-card" data-c="' + x.c + '" aria-label="Thẻ ' + CNAME[x.c] + '"' : '') + '><i class="dl-cb c-' + x.c + '"><b></b></i>' + (x.pile ? '<em>' + (x.pile === 'win' ? '🏆' : '🐢') + '</em>' : '') + '</' + tag + '>'; }).join('');
    return '<div class="dl-me"><span class="dl-mytix n' + me.tickets.length + '">' + (me.tickets.length ? miniTix(me.tickets) : '<small>Chưa&nbsp;có&nbsp;vé</small>') + '</span>' +
      '<span class="dl-flag" aria-hidden="true">🏁</span><span class="dl-cards">' + cards + '</span><i class="fab-spot dl-fab" aria-hidden="true"></i></div>';
  }

  /* ---------- phone ---------- */
  function sync(v) {
    const key = v.turnNo + ':' + v.myTurn + ':' + v.leg;
    if (key !== dl.key) { dl.key = key; dl.pick = null; }
    const p = dl.pick;
    if (p && (!v.myTurn || (p.k === 'bet' && !(v.tiles[p.c] || []).length) || (p.k === 'cell' && v.tileOk.indexOf(p.sp) < 0 && p.sp !== v.mySpot) || (p.k === 'card' && v.myCards.some(x => x.c === p.c && x.pile)))) dl.pick = null;
    // the leg board: redraw as each line lands, so the purses tick up one by one (a reload mid-board too)
    const L = v.legNow;
    if (L && (v.beat === 'leg' || v.beat === 'lastleg')) {
      const el = since(v, L.ago), next = L.lines.map((_, i) => LINE_AT(i)).find(t => t > el);
      clearTimeout(dl.legT); if (next != null) dl.legT = setTimeout(() => { if (dl.render) dl.render(); if (dl.rerender) dl.rerender(); }, next - el + 30);
    }
    // the die lands: redraw once, so the stack leaves its old space (a reload mid-roll too)
    const LR = v.last; if (LR && LR.type === 'roll' && v.phase === 'play') { const el = since(v, LR.ago), la = landAt(LR); clearTimeout(dl.landT); if (el < la) dl.landT = setTimeout(() => { if (dl.render) dl.render(); if (dl.rerender) dl.rerender(); }, la - el + 20); }
    if (rolling(v)) { clearTimeout(dl.armT); dl.armT = setTimeout(() => { if (dl.render) dl.render(); if (dl.rerender) dl.rerender(); }, T().ROLL_MS - since(v, v.last.ago) + 20); }
  }
  function phone(v, ctx) {
    dl.render = ctx.render;
    if (v.phase === 'over') return '<section class="pk-ph dl over">' + endHTML(v, false) + '</section>';
    sync(v);
    return '<section class="pk-ph dl st-' + (v.beat || v.stage) + (v.myTurn ? ' mine' : '') + '">' + strip(v) + ring(v) + meRow(v) + '<div class="pk-act">' + actions(v) + '</div></section>';
  }
  function actions(v) {
    const A = K(), me = meOf(v);
    const end = (v.receivedAt || Date.now()) + (v.ms || 0), clocked = v.ms != null && v.msTotal;
    const badge = clocked ? A.tbar(end, v.msTotal, 'Hết giờ: tự gieo') : '';
    const wait = t => '<div class="pk-wait-row dl-wait"><span>' + t + '</span></div>';
    const row = (cls, inner, top) => '<div class="pk-turn">' + (top || '') + '<div class="pk-btns dl-row ' + cls + '">' + inner + '</div></div>';
    if (!me || me.gone) return v.cur ? row('one', wait('Lượt của <b>' + esc(v.cur) + '</b>'), badge) : '';
    // the clock ring always sits on Gieo: at zero the clock rolls, whatever is picked
    const gieo = (on, ring) => '<button class="btn dl-gieo' + (on && ring !== false && clocked ? ' timed' : '') + '" data-act="dl-roll"' + (on ? '' : ' disabled') + '>' + (on && ring !== false && clocked ? A.ring(end, v.msTotal) : '') + '🎲 Gieo</button>';
    const go = (cls, data, label, off, ring) => '<button class="btn dl-go' + (cls ? ' ' + cls : '') + (ring && clocked ? ' timed' : '') + '" data-act="dl-go"' + data + (off ? ' disabled' : '') + '>' + (ring && clocked ? A.ring(end, v.msTotal) : '') + label + '</button>';
    if (v.beat === 'leg' || v.beat === 'lastleg') return row('two', gieo(false) + wait(v.beat === 'lastleg' ? 'Về đích! Đang chia xu…' : 'Đang chia xu…'));
    if (!v.myTurn) {
      const c = '<b>' + who(v, v.cur) + '</b>';
      return row('two', gieo(false) + wait(v.beat === 'roll' || v.beat === 'fin' || v.beat === 'legend' ? '🎲 ' + c + ' gieo' : c + ' đang chọn'), badge);
    }
    const p = dl.pick;
    // the hint only on your very first turn (nothing done yet); after that the slot just says it's your go
    const fresh = v.leg === 1 && !(me.st && me.st.rolls) && !me.tickets.length && !v.spect.some(x => x.who === v.me) && !v.myCards.some(x => x.pile);
    if (!p) return row('two', gieo(true) + wait(fresh ? 'hoặc chọn vé · ô · thẻ' : 'Lượt của bạn'));
    if (p.k === 'bet') return row('two', gieo(true) + go('', '', 'Cược chặng', false, false), badge);
    if (p.k === 'cell') {
      const s = v.spect.find(x => x.sp === p.sp && x.who === v.me);
      const offP = !!(s && s.side > 0), offM = !!(s && s.side < 0);
      return row('three', gieo(true) + go('plus', ' data-side="1"', '🪷 Ao sen', offP, false) + go('minus', ' data-side="-1"', '🟤 Bùn lầy', offM, false), badge);
    }
    return row('three', gieo(true) + go('', ' data-pile="win"', '🏆 Về nhất', false, false) + go('lose', ' data-pile="lose"', '🐢 Về bét', false, false), badge);
  }

  /* ---------- rules ---------- */
  function phoneModal(v) {
    if (dl.guide) return '<div class="modal-bg" data-act="dl-guide"><div class="modal dl-modal"><div class="dl-mscroll"><h3>🐃 Đua Trâu</h3>' + rules(v) + '</div><button class="btn ghost dl-close" data-act="dl-guide">Đóng</button></div></div>';
    return '';
  }
  function rules(v) {
    const crazy = v && v.phase !== 'lobby' ? v.crazy : null;
    return '<div class="pk-rules dl-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Đua Trâu</b>, 2–8 người. Năm chú trâu chạy vòng quanh ruộng. Không ai điều khiển trâu nào: bạn chỉ <b>đặt cược</b>. Ai nhiều xu nhất khi có trâu về đích thì thắng. Mỗi người bắt đầu với 3 xu.</p>' +
      '<div class="dl-rex">' + COLORS.map(c => '<i class="dl-rb c-' + c + '"><b></b></i>').join('') + '</div>' +
      '<p><b>Cõng nhau:</b> trâu đáp xuống ô có trâu khác thì đứng <b>lên lưng</b>. Trâu chạy thì cõng theo cả chồng trên lưng nó. Trâu trên cùng là trâu dẫn.</p>' +
      '<p><b>Chặng:</b> mỗi chặng, xúc xắc của mỗi màu ra khỏi tháp đúng một lần, thứ tự ngẫu nhiên, đi 1–3 ô. Xúc xắc cuối ra là hết chặng.</p>' +
      '<p><b>Tới lượt, làm MỘT việc:</b></p>' +
      '<ul><li>🎲 <b>Gieo</b>: lấy một xúc xắc từ tháp. Được <b>1 xu</b> ngay.</li>' +
      '<li><b>Cược chặng</b>: chạm một chồng vé, lấy vé trên cùng (5, 3, 2, 2). Hết chặng: trâu đó dẫn đầu thì được số trên vé, đứng nhì được 1, còn lại mất 1.</li>' +
      '<li>🪷 <b>Ao sen / Bùn lầy</b>: chạm một ô trống (không phải ô 1, không sát thẻ người khác). Trâu dừng ở đó: bạn được 1 xu; ao sen đẩy cả chồng lên 1 ô (đứng trên), bùn lầy kéo lùi 1 ô (chui xuống dưới). Đặt lại là dời thẻ.</li>' +
      '<li>🏁 <b>Cược cuối</b>: chạm một thẻ màu của bạn, úp vào <b>Về nhất</b> hoặc <b>Về bét</b> cả cuộc đua. Mỗi màu dùng một lần.</li></ul>' +
      '<p><b>Về đích:</b> trâu đầu tiên chạy qua ô 16 là hết đua. Tính chặng cuối, rồi lật thẻ cược cuối, tính theo thứ tự úp: đúng được <b>8, 5, 3, 2, 1</b>… (ai úp sớm ăn nhiều), sai mất 1. Xu không xuống dưới 0.</p>' +
      (crazy === false ? '' : '<p><b>Trâu điên</b> (tuỳ chọn): trâu Mun và trâu Bạch chạy <b>ngược</b> từ cuối đường, cõng theo trâu đua trên lưng. Thêm một xúc xắc xám; năm trong sáu xúc xắc ra là hết chặng.</p>') +
      '<p><b>Đồng hồ:</b> hết giờ thì tự gieo cho bạn.</p></div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="dl-tv over">' + bg() + endHTML(v, true) + '</main>';
    sync(v);
    const t = shownTrack(v), c = v.cur;
    const clock = v.ms != null && v.msTotal ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, 'Hết giờ: tự gieo') : '';
    const pile = k => '<div class="dl-tpile ' + k + '"><h5>' + (k === 'win' ? '🏆 Về nhất' : '🐢 Về bét') + '</h5><span>' + (v.piles[k].length ? v.piles[k].map(x => '<i class="dl-fd">' + K().av(x.who, 'xs') + '</i>').join('') : '<small>trống</small>') + '</span></div>';
    const players = '<div class="dl-tpl n' + v.players.length + '">' + v.players.map(p => '<div class="dl-tp' + (p.name === c ? ' turn' : '') + (p.gone ? ' gone' : '') + '" data-pn="' + esc(p.name) + '">' + K().av(p.name, 'md') +
      '<span class="dl-tpt"><b>' + esc(p.name) + '</b><span><i class="dl-coinic"></i><em>' + coinsShown(v, p) + '</em></span></span><span class="dl-tptix">' + miniTix(p.tickets) + '</span></div>').join('') + '</div>';
    return '<main class="dl-tv st-' + (v.beat || v.stage) + '">' + bg() + '<div class="dl-tstage">' + cells(v, true) + '<i class="dl-tfin" style="left:' + tvXY(17)[0] + '%;top:' + tvXY(17)[1] + '%"></i>' +
      '<div class="dl-tmid"><div class="dl-trow">' + tower(v, true) + '<div class="dl-trayw"><small>Chặng <b>' + v.leg + '</b></small>' + tray(v, true) + '</div></div>' +
      '<div class="dl-tbets">' + pile('win') + bets(v, true) + pile('lose') + '</div>' +
      '<p class="dl-say">' + tvSay(v) + '</p><div class="dl-tclock">' + clock + '</div>' + players + '</div>' +
      piecesHTML(v, t, true) + legBoard(v, true) + '</div></main>';
  }
  function tvSay(v) {
    const L = v.last, nm = n => '<b>' + esc(n) + '</b>';
    if (v.beat === 'lastleg') return 'Về đích! Tính chặng cuối';
    if (v.beat === 'leg') return 'Hết chặng ' + v.leg;
    if (L && L.type === 'roll' && v.beat) {
      const mover = L.mover || L.c, top = L.unit[L.unit.length - 1];
      const line = nm(L.who) + ' gieo: trâu ' + CNAME[mover] + (L.dir > 0 ? ' chạy ' : ' lùi ') + L.v + ' ô' + (L.tile ? (L.tile.side > 0 ? ' · ao sen!' : ' · bùn lầy!') : '');
      const ts = L.tile ? (L.tile.side > 0 ? '🪷 Ao sen · ' : '🟤 Bùn lầy · ') : '';
      const moment = L.finished ? '🏁 Trâu ' + CNAME[top] + ' về đích!' : L.under ? ts + 'Trâu ' + CNAME[mover] + ' chui xuống!' : L.below > 0 ? ts + 'Trâu ' + CNAME[(v.track[L.to] || [])[0] || mover] + ' cõng ' + (L.below + L.unit.length) + ' tầng!' : L.tile ? ts + 'Trâu ' + CNAME[mover] + (L.tile.side > 0 ? ' lên 1 ô' : ' lùi 1 ô') : '';
      if (!moment) return line;
      const landAt = T().ROLL_MS + L.path.length * T().STEP_MS + (L.tile ? 650 : 0);
      return '<span class="dl-sayg" data-key="say' + L.seq + '" style="--md:' + Math.round(landAt - since(v, L.ago)) + 'ms"><span class="dl-pre">' + line + '</span><span class="dl-moment">' + moment + '</span></span>';
    }
    return 'Lượt của ' + nm(v.cur || '');
  }
  const bg = () => '<div class="dl-bg">' + img('bg') + '</div>';

  /* ---------- the end ---------- */
  function story(v) {
    const fr = v.finalRank || v.rank, W = fr[0], snaps = [v.startRank].concat(v.legs.slice(0, -1).map(L => L.rank));
    let upset = null;
    if (W && v.why === 'line') {
      let worst = -1, at = 0; snaps.forEach((r, i) => { const x = r.indexOf(W); if (x > worst) { worst = x; at = i; } });
      if (worst >= 2) upset = { c: W, place: worst + 1, leg: at, line: 'Thứ ' + (worst + 1) + ' → Nhất' };
      else {
        let best = null; v.legs.forEach((L, i) => { const prev = i ? v.legs[i - 1].rank : v.startRank, lead = L.rank[0], j = prev.indexOf(lead); if (j >= 2 && (!best || j > best.j)) best = { j, c: lead, n: L.n }; });
        if (best) upset = { c: best.c, line: 'Chặng ' + best.n + ': thứ ' + (best.j + 1) + ' → nhất' };
        else upset = { c: W, line: 'Dẫn gần hết đường', calm: true };
      }
    }
    const rolls = Math.max(0, ...v.players.map(p => p.st.rolls || 0));
    const roller = rolls ? v.players.filter(p => (p.st.rolls || 0) === rolls).map(p => p.name) : [];
    let legWin = null; v.legs.forEach(L => (L.lines || []).forEach(ln => { if (ln.sum > 0 && (!legWin || ln.sum > legWin.sum)) legWin = { who: ln.who, sum: ln.sum, n: L.n }; }));
    return { upset, best: v.best, rolls, roller: roller.length <= 3 ? roller : null, legWin };
  }
  function endHTML(v, tv) {
    const ws = v.winners, me = meOf(v), iWon = ws.indexOf(v.me) >= 0, fr = v.finalRank || v.rank;
    const ago = born('end' + v.game + (tv ? 't' : ''));
    const R = v.reveal || { win: [], lose: [] }, cards = R.win.concat(R.lose), STEP = cards.length ? Math.min(650, 5200 / cards.length) : 0, UV = 1300;
    const t0 = UV + cards.length * STEP + 300;
    const wp = ws.length ? pOf(v, ws[0]) : null;
    const title = !ws.length ? 'Ván dừng' : ws.length > 1 ? 'Hoà! ' + ws.map(n => who(v, n)).join(', ') : '<span class="dl-endnm">' + who(v, ws[0]) + '</span>&nbsp;thắng!';
    // while the cards turn, the head names only the buffalo; the winner, the coins and your place stamp in after the last card
    const pre = v.why === 'line' ? 'Trâu ' + CNAME[fr[0]] + ' về&nbsp;nhất!' : '';
    const sub = v.why === 'line' ? 'Trâu&nbsp;' + CNAME[fr[0]] + ' về&nbsp;nhất&nbsp;· ' + v.legs.length + '&nbsp;chặng' : { host: 'Chủ phòng kết thúc sớm', empty: 'Những người khác đã rời đua', long: 'Đua quá lâu, dừng lại' }[v.why] || '';
    const head = '<div class="dl-endhead"><span class="dl-endart"><i class="dl-rays" aria-hidden="true"></i>' + img('trophy', 'dl-troph') + '</span>' +
      '<div class="dl-endtt"><h2 class="dl-endst">' + (pre ? '<span class="dl-pre">' + pre + '</span>' : '') + '<span class="dl-ttl">' + title + '</span></h2><p class="dl-endsub dl-late">' + sub + '</p>' +
      (!tv && me && ws.length && !iWon ? '<p class="dl-mine dl-late">Bạn về thứ ' + me.place + '</p>' : '') + '</div>' + (tv ? '' : '<i class="fab-spot end-ok dl-endfab" aria-hidden="true"></i>') + '</div>';
    const podium = '<div class="dl-pod">' + fr.map((c, i) => '<span class="dl-podi p' + i + '"><i class="dl-rb c-' + c + (i ? '' : ' first') + '"><b></b></i><em>' + (i + 1) + '</em></span>').join('') + '</div>';
    // the race told in leg leaders: one buffalo per chặng
    const timeline = v.legs.length ? '<div class="dl-tl"><small>Dẫn đầu<br>từng chặng</small><span class="dl-tlr">' + v.legs.map((L, i) => '<span class="dl-tli' + (i === v.legs.length - 1 ? ' last' : '') + '" style="--j:' + i + '"><i class="dl-rb c-' + L.rank[0] + '"><b></b></i><em>' + L.n + '</em></span>').join('') + '</span></div>' : '';
    let idx = 0;
    const pileRow = (k, list) => {
      const target = k === 'win' ? fr[0] : fr[fr.length - 1];
      // a long pile on the phone folds its wrong cards into one chip under the row's head ("✗ 3 · −3"); the right ones stay full size
      const nNo = list.filter(x => !x.ok).length, fold = !tv && list.length >= 5 && nNo > 0, shown = fold ? list.length - nNo : list.length;
      const lost = list.filter(x => !x.ok && x.real).length; // a purse at 0 pays nothing
      let lastNo = 0;
      const items = list.map(x => {
        const i = idx++, d = UV + i * STEP;
        if (fold && !x.ok) { lastNo = d; return ''; }
        return '<span class="dl-rc ' + (x.ok ? 'ok' : 'no') + (x.who === v.me ? ' me' : '') + (x.d >= 8 ? ' big' : '') + '" data-i="' + i + '" style="--d:' + Math.round(d) + 'ms">' + K().av(x.who, 'xs') + '<span class="dl-rcc"><i class="dl-rcb"></i><i class="dl-rcf c-' + x.c + '"><b></b></i></span><em>' + (x.ok ? '+' + x.d : x.real ? '−1' : '0') + '</em></span>';
      }).join('');
      const chip = fold ? '<em class="dl-rx" style="--d:' + Math.round(lastNo) + 'ms">✗&nbsp;' + nNo + ' ·&nbsp;' + (lost ? '−' + lost : '0') + '</em>' : '';
      return '<div class="dl-rv ' + k + '"><span class="dl-rvh' + (fold ? ' fold' : '') + '">' + (k === 'win' ? '🏆' : '🐢') + '<i class="dl-rb sm c-' + target + '"><b></b></i>' + chip + '</span><span class="dl-rvl' + (fold ? ' fold' : '') + ' k' + Math.min(shown, 9) + '">' + (list.length ? items : '<small>Không ai cược</small>') + '</span></div>';
    };
    const reveal = v.why === 'line' ? '<div class="dl-rvs">' + pileRow('win', R.win) + pileRow('lose', R.lose) + '</div>' : '';
    const ranked = v.players.slice().sort((a, b) => (a.place || 9) - (b.place || 9));
    const MED = ['🥇', '🥈', '🥉'];
    // while the cards turn, the ranking rows already hold their place: dim, in seat order, "?" for the place and the coins;
    // each row is replaced in place by the real one as the ranking stamps in
    const ghosts = '<ol class="dl-final dl-ghosts n' + v.players.length + '" aria-hidden="true">' + v.players.map((p, i) => '<li style="--i:' + i + '"><span class="dl-med q">?</span>' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b><span class="dl-fc">?</span></li>').join('') + '</ol>';
    const rows = '<div class="dl-fwrap">' + ghosts + '<ol class="dl-final n' + ranked.length + '">' + ranked.map((p, i) => { const d = p.before != null ? p.coins - p.before : 0;
      return '<li class="' + (p.name === v.me ? 'me' : '') + (p.place === 1 && ws.length ? ' first' : '') + '" style="--i:' + i + '"><span class="dl-med' + (p.place && p.place <= 3 ? ' m' + p.place : '') + '">' + (p.place || '') + '</span>' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' +
        (d ? '<em class="dl-fd ' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? '+' : '−') + Math.abs(d) + '</em>' : '') + '<span class="dl-fc"><i class="dl-coinic"></i>' + p.coins + '</span></li>'; }).join('') + '</ol></div>';
    const st = story(v), hl = [];
    if (st.upset) hl.push('<li class="' + (st.upset.calm ? '' : 'hot') + '"><span>' + (st.upset.calm ? 'Trâu bền bỉ' : 'Bất ngờ nhất') + '</span><b><i class="dl-rb sm c-' + st.upset.c + '"><b></b></i>Trâu ' + CNAME[st.upset.c] + '</b><small>' + st.upset.line + '</small></li>');
    if (st.best) hl.push('<li class="gold"><span>Cú cược đẹp nhất</span><b>' + esc(st.best.who) + ' +' + st.best.d + '</b><small>' + (st.best.kind === 'leg' ? 'vé ' + CNAME[st.best.c] + ' ' + st.best.v + ', chặng ' + st.best.leg : 'trâu ' + CNAME[st.best.c] + (st.best.kind === 'win' ? ' về nhất' : ' về bét')) + '</small></li>');
    if (st.legWin) hl.push('<li><span>Ăn đậm nhất chặng</span><b>' + esc(st.legWin.who) + ' +' + st.legWin.sum + '</b><small>chặng ' + st.legWin.n + '</small></li>');
    else if (st.roller) hl.push('<li><span>Tay gieo cừ nhất</span><b>' + st.roller.map(esc).join(', ') + '</b><small>' + st.rolls + ' lần gieo</small></li>');
    const hlHTML = hl.length ? '<ul class="dl-hl n' + hl.length + '">' + hl.join('') + '</ul>' : '';
    const wrap = '<div class="dl-end' + (tv ? ' tv' : '') + (!tv && me && ws.length && !iWon ? ' lost' : '') + ' n' + v.players.length + '" style="--ago:-' + ago + 'ms;--t0:' + t0 + 'ms">';
    if (tv) return wrap + '<div class="dl-endl">' + head + rows + '</div><div class="dl-endr">' + podium + timeline + reveal + hlHTML + '</div></div>';
    return wrap + head + podium + timeline + reveal + rows + hlHTML + '<div class="dl-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div>';
  }

  /* ---------- moments ---------- */
  const root = tv => (tv ? '.dl-tv:not(.over) ' : '.pk-ph.dl ');
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  // a coin (or a few) flies from an element to a player's purse
  function flyTo(fromEl, toEl, html, cls, delayMs, n) {
    for (let j = 0; j < (n || 1); j++) at((delayMs || 0) + j * 90, () => {
      const a = fromEl && fromEl.getBoundingClientRect ? fromEl.getBoundingClientRect() : fromEl, b = toEl && toEl.getBoundingClientRect(); if (!a || !b || !b.width) return;
      const d = document.createElement('div'); d.className = 'dl-fly ' + (cls || ''); d.innerHTML = html; document.body.appendChild(d);
      const x0 = a.left + a.width / 2 + (Math.random() - .5) * 14, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
      d.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) translate(-50%,-50%) scale(.6)', opacity: 0 }, { opacity: 1, offset: .12 },
        { transform: 'translate(' + ((x0 + x1) / 2) + 'px,' + (Math.min(y0, y1) - 50) + 'px) translate(-50%,-50%) scale(1.1)', offset: .5 },
        { transform: 'translate(' + x1 + 'px,' + y1 + 'px) translate(-50%,-50%) scale(.8)', opacity: 1, offset: .9 }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) translate(-50%,-50%) scale(.4)', opacity: 0 }],
        { duration: 760, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' }).onfinish = () => d.remove();
    });
  }
  const purse = (tv, n) => document.querySelector(root(tv) + '[data-pn="' + (window.CSS && CSS.escape ? CSS.escape(n) : n) + '"]');
  // a short word by an element (a pill), removes itself. It tries above, below, then inward and outward, and takes the first
  // side whose box hits no buffalo and no ticket (else the side that covers least); `alts` (elements) are tried first
  function label(els, html, cls, delayMs, alts) {
    at(delayMs || 0, () => {
      // one element, or a whole stack (its pieces): the pill keeps clear of the union
      const list = (Array.isArray(els) ? els : [els]).filter(x => x && x.getBoundingClientRect), el = list[list.length - 1];
      const rs = list.map(x => x.getBoundingClientRect()).filter(q => q.width); if (!rs.length) return;
      const r = { left: Math.min(...rs.map(q => q.left)), right: Math.max(...rs.map(q => q.right)), top: Math.min(...rs.map(q => q.top)), bottom: Math.max(...rs.map(q => q.bottom)) }; r.width = r.right - r.left; r.height = r.bottom - r.top;
      const d = document.createElement('div'); d.className = 'dl-lbl ' + (cls || '') + (el.closest && el.closest('.dl-tv') ? ' tv' : ''); d.innerHTML = html;
      d.style.top = '0px'; d.style.left = '0px';
      document.body.appendChild(d);
      const box = el.closest && (el.closest('.dl-ring') || el.closest('.pk-ph.dl') || el.closest('.dl-tv')), b = box ? box.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
      const w = d.offsetWidth, h = d.offsetHeight, hw = w / 2 + 6, hh = h / 2 + 4, clamp = (x, a, z) => Math.max(a, Math.min(z, x));
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, inw = cx < (b.left + b.right) / 2 ? 1 : -1, side = r.width / 2 + w / 2 + 2;
      const cands = (alts || []).filter(Boolean).map(a => { const q = a.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; })
        .concat([[cx, r.top - h / 2], [cx, r.bottom + h / 2 + 10], [cx + inw * side, cy], [cx - inw * side, cy]]);
      const scope = (box && box.closest('.pk-ph.dl, .dl-tv')) || document;
      const obs = [...scope.querySelectorAll('.dl-b:not(.off), .dl-bet, .dl-rk:not(.off), [data-pn]')].map(o => o.getBoundingClientRect()).filter(q => q.width)
        .map(q => ({ l: q.left + 3, r: q.right - 3, t: q.top + 3, b: q.bottom - 3 }));
      let best = null;
      for (const c of cands) {
        const x = clamp(c[0], b.left + hw, b.right - hw), y = clamp(c[1], b.top + hh + 10, b.bottom - hh);
        const L = x - w / 2, R = x + w / 2, T0 = y - h / 2 - 10, B = y + h / 2;
        const hit = obs.reduce((s, o) => s + Math.max(0, Math.min(R, o.r) - Math.max(L, o.l)) * Math.max(0, Math.min(B, o.b) - Math.max(T0, o.t)), 0);
        if (!best || hit < best.hit) best = { x, y, hit };
        if (!hit) break;
      }
      d.style.left = best.x + 'px'; d.style.top = best.y + 'px';
      setTimeout(() => d.remove(), 1500);
    });
  }
  const COIN = '<i class="dl-coinic"></i>';
  // the stack hops along its path (the pieces are drawn at the end already; keyframes are offsets from there)
  function hop(tv, e, v) {
    const rt = document.querySelector(tv ? '.dl-tv:not(.over) .dl-tstage' : '.pk-ph.dl .dl-ring'); if (!rt) return 0;
    const g = geo(rt, tv), t = v.track, S = T().STEP_MS;
    const baseAt = sp => { if (sp === e.to) return e.under ? 0 : e.below; return (t[sp] || []).filter(c => e.unit.indexOf(c) < 0).length; };
    const nAt = (sp, b) => sp === e.to ? (t[sp] || []).length : b + e.unit.length;
    const from0 = (t[e.from] || []).filter(c => e.unit.indexOf(c) < 0).length;
    const pts = [{ sp: e.from, b: from0 }].concat(e.path.map(sp => ({ sp, b: sp === e.to ? baseAt(sp) : baseAt(sp) })));
    const tileTo = e.tile && e.to !== e.path[e.path.length - 1];
    if (tileTo) pts.push({ sp: e.to, b: baseAt(e.to), tile: 1 });
    const lift = g.tv ? g.ph * 0.9 : g.ph * 0.8;
    const dur = e.path.length * S + (tileTo ? 650 : 0);
    let land = 0;
    e.unit.forEach((c, j) => {
      const el = document.querySelector((tv ? '.dl-tv:not(.over) ' : '.pk-ph.dl ') + '.dl-b[data-c="' + c + '"]'); if (!el || !el.animate) return;
      const endP = (() => { const n = nAt(e.to, baseAt(e.to)); return px(g, e.to, baseAt(e.to) + j, n); })();
      const P = q => { const n = nAt(q.sp, q.b); const p = px(g, q.sp, q.b + j, n); return [p[0] - endP[0], p[1] - endP[1]]; };
      const tr = (q, up) => 'translate(' + q[0].toFixed(1) + 'px,' + (q[1] - (up || 0)).toFixed(1) + 'px)';
      const kf = [{ transform: tr(P(pts[0])), offset: 0 }];
      let tm = 0;
      for (let i = 1; i < pts.length; i++) {
        const a = P(pts[i - 1]), b = P(pts[i]), segT = pts[i].tile ? 650 : S, hold = pts[i].tile ? 220 : 0;
        if (hold) kf.push({ transform: tr(a), offset: (tm + hold) / dur });
        kf.push({ transform: tr([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], pts[i].tile ? lift * 1.3 : lift), offset: (tm + hold + (segT - hold) / 2) / dur });
        tm += segT; kf.push({ transform: tr(b), offset: Math.min(1, tm / dur) });
      }
      el.animate(kf, { duration: dur, easing: 'linear' });
      el.style.zIndex = 50; setTimeout(() => { el.style.zIndex = ''; }, dur + 30);
    });
    // a unit that slides UNDER a stack lifts the buffaloes standing there
    if (e.under) (t[e.to] || []).filter(c => e.unit.indexOf(c) < 0).forEach((c, j) => {
      const el = document.querySelector((tv ? '.dl-tv:not(.over) ' : '.pk-ph.dl ') + '.dl-b[data-c="' + c + '"]'); if (!el) return;
      const n = (t[e.to] || []).length, a = px(g, e.to, j, n - e.unit.length), b = px(g, e.to, j + e.unit.length, n);
      el.animate([{ transform: 'translate(' + (a[0] - b[0]) + 'px,' + (a[1] - b[1]) + 'px)' }, { transform: 'translate(' + (a[0] - b[0]) + 'px,' + (a[1] - b[1]) + 'px)', offset: (dur - 300) / dur }, { transform: 'none' }], { duration: dur, easing: 'ease-out' });
    });
    land = dur;
    return land;
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const loud = tv || !quiet, base = root(tv);
    const q = s => document.querySelector(base + s);
    evs.forEach(e => {
      const mine = e.who === v.me;
      if (e.type === 'start') { if (loud) A.sfx('deal', 0.6); }
      else if (e.type === 'turn') { if (!tv && mine) { A.sfx('yourturn', 0.7); buzz([60, 40, 60]); } else if (tv) A.sfx('turn', 0.3); }
      else if (e.type === 'roll') {
        const R = T().ROLL_MS, S = T().STEP_MS, ago = v.last && v.last.seq === e.seq ? Math.max(0, since(v, v.last.ago)) : 0;
        if (loud || mine) { A.sfx('rattle', 0.75); at(R - 380 - ago, () => A.sfx('thump', 0.4)); }
        if (mine) buzz([20, 40, 20, 40, 30]);
        at(R - 350 - ago, () => { const tw = q('.dl-tower'); flyTo(tw, purse(tv, e.who), COIN, 'coin', 0); if (loud || mine) A.sfx('coin', 0.45); });
        at(R - ago, () => {
          const re = tv ? dl.rerender : dl.render; if (re) re();
          const dur = hop(tv, e, v);
          // the big screen's moment line stamps in exactly when the hop lands (re-timed to the hop, which may start late)
          if (tv && dur) { const sg = q('.dl-sayg'), now = document.timeline && document.timeline.currentTime; if (sg && sg.getAnimations && now != null) sg.getAnimations({ subtree: true }).forEach(an => { try { an.startTime = now + dur - (an.effect.getTiming().delay || 0); } catch (_) {} }); }
          const hops = e.path.length;
          if (e.die === 'grey' && (loud || mine)) A.sfx('moo', 0.6);
          for (let i = 0; i < hops; i++) at((i + 1) * S - 60, () => { if (loud || mine) A.sfx(i === hops - 1 ? 'knock' : 'tick', i === hops - 1 ? 0.5 : 0.35); });
          const landT = hops * S;
          if (e.tile) {
            at(landT, () => {
              const cell = q('.dl-cell[data-sp="' + e.tile.sp + '"]');
              if (cell && cell.animate) cell.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.3,1.6,.5,1)' });
              if (loud || mine || e.tile.who === v.me) A.sfx(e.tile.side > 0 ? 'boing' : 'splat', 0.7);
              flyTo(cell, purse(tv, e.tile.who), COIN, 'coin', 120);
              if (e.tile.who === v.me && !tv) buzz([40]);
            });
          }
          at(dur, () => {
            if (e.below > 0 || e.under) {
              if (loud || mine) A.sfx('thump', 0.8);
              const els = (v.track[e.to] || []).map(c => q('.dl-b[data-c="' + c + '"] b')).filter(Boolean);
              els.forEach(el => el.animate([{ transform: el.parentNode.classList.contains('flip') ? 'scale(-1.15,.8)' : 'scale(1.15,.8)' }, { transform: el.parentNode.classList.contains('flip') ? 'scaleX(-1)' : 'none' }], { duration: 300, easing: 'cubic-bezier(.3,1.6,.5,1)' }));
              const st = v.track[e.to] || [], top = q('.dl-b[data-c="' + st[st.length - 1] + '"]'), ts = e.tile ? (e.tile.side > 0 ? '🪷 Ao sen · ' : '🟤 Bùn lầy · ') : '';
              const stackEls = st.map(c => q('.dl-b[data-c="' + c + '"]')).filter(Boolean);
              if (top && !tv) label(stackEls, ts + (e.under ? 'chui xuống!' : 'Cõng ' + (e.below + e.unit.length) + ' tầng'), e.tile ? (e.tile.side > 0 ? 'plus' : 'minus') : 'stack', 80);
              if (CT && (tv || !quiet) && (e.below + e.unit.length >= 4)) CT.shake(1, false);
            } else if (e.tile && !tv && !e.finished) {
              // the tile told on the buffalo that took it: one pill on the landed top piece
              const st = v.track[e.to] || [], top = q('.dl-b[data-c="' + st[st.length - 1] + '"]');
              if (top) label(st.map(c => q('.dl-b[data-c="' + c + '"]')).filter(Boolean), e.tile.side > 0 ? '🪷 Ao sen · lên 1 ô' : '🟤 Bùn lầy · lùi 1 ô', e.tile.side > 0 ? 'plus' : 'minus', 80);
            }
            if (e.finished) {
              const top = q('.dl-b[data-c="' + e.unit[e.unit.length - 1] + '"]');
              if (!tv) label(e.unit.map(c => q('.dl-b[data-c="' + c + '"]')).filter(Boolean), '🏁 Về đích!', 'fin', 80, [q('.dl-cell[data-sp="2"]') && q('.dl-cell[data-sp="3"]') ? (() => { const a = q('.dl-cell[data-sp="2"]').getBoundingClientRect(), z = q('.dl-cell[data-sp="3"]').getBoundingClientRect(); return { getBoundingClientRect: () => ({ left: a.left, top: a.top, width: z.right - a.left, height: a.height }) }; })() : null, q('.dl-cell[data-sp="3"]')]);
              if (loud) { A.sfx('moo', 0.8); at(250, () => A.sfx('crackers', 0.8)); at(550, () => A.sfx('win', 0.6)); }
              if (CT && (tv || !quiet)) { CT.shake(2, false); CT.confetti(tv ? 120 : 70); }
            }
          });
        });
      }
      else if (e.type === 'bet') {
        const tile = q('.dl-bet.c-' + e.c), to = (!tv && mine && q('.dl-mytix')) || purse(tv, e.who);
        const tk = tile && tile.querySelector('.dl-ticket'); if (tk && tk.animate) tk.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.2) rotate(-6deg)' }, { transform: 'scale(1)' }], { duration: 360, easing: 'cubic-bezier(.3,1.6,.5,1)' });
        flyTo(tile, to, '<span class="dl-mt c-' + e.c + '">' + img('bet-' + e.c) + '<b>' + e.v + '</b></span>', 'tix', 0);
        if (loud || mine) A.sfx('chip', 0.6);
        label(to, 'Vé ' + CNAME[e.c] + ' ' + e.v, 'note', 500);
      }
      else if (e.type === 'tile') {
        const cell = q('.dl-cell[data-sp="' + e.sp + '"]'), from = purse(tv, e.who);
        flyTo(from, cell, img(e.side > 0 ? 'spectator-plus' : 'spectator-minus'), 'tile', 0);
        if (loud || mine) A.sfx(e.side > 0 ? 'boing' : 'splat', 0.45);
      }
      else if (e.type === 'final') {
        const from = purse(tv, e.who), to = q(tv ? '.dl-tpile.' + e.pile : '.dl-pile.' + e.pile);
        flyTo(from, to, '<i class="dl-fdc"></i>', 'card', 0);
        if (loud || mine) A.sfx('flip', 0.6);
        label(from, '🏁 Cược cuối', 'note', 200);
      }
      else if (e.type === 'leg') {
        const L = T();
        if (loud) A.sfx('gong', 0.5);
        e.lines.forEach((ln, i) => at(L.LEG_LEAD + i * L.LEG_STEP + 120, () => {
          const re2 = tv ? dl.rerender : dl.render; if (re2) re2();
          const to = purse(tv, ln.who), row = document.querySelectorAll(base + '.dl-lrows li')[i];
          const cn = to && to.querySelector('.dl-coin, em'); if (cn && cn.animate && ln.sum) cn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.6)', color: ln.sum > 0 ? '#7be495' : '#ff8b7a', offset: .4 }, { transform: 'scale(1)' }], { duration: 560, delay: 600, easing: 'ease-out' });
          if (ln.sum > 0) { flyTo(row || to, to, COIN, 'coin', 0, Math.min(6, ln.sum)); if (loud || ln.who === v.me) A.sfx(ln.sum >= 5 ? 'chipsWin' : 'coin', 0.6); }
          else if (ln.sum < 0) { if (loud || ln.who === v.me) A.sfx('nope', 0.45); label(to, '−' + Math.abs(ln.sum), 'down'); }
          if (ln.who === v.me && !tv) buzz(ln.sum > 0 ? [40, 30, 40] : [80]);
        }));
        const re = tv ? dl.rerender : dl.render; at(L.LEG_LEAD + e.lines.length * L.LEG_STEP + 200, () => { if (re) re(); });
      }
      else if (e.type === 'gameover') {
        if (e.why !== 'line') { if (loud) A.sfx('gong', 0.6); return; }
        const R = v.reveal || { win: [], lose: [] }, cards = R.win.concat(R.lose), STEP = cards.length ? Math.min(650, 5200 / cards.length) : 0, UV = 1300;
        at(300, () => { if (loud) A.sfx('win', 0.5); });
        cards.forEach((x, i) => at(UV + i * STEP + 250, () => { if (loud || x.who === v.me) A.sfx(x.ok ? (x.d >= 5 ? 'chipsWin' : 'coin') : 'nope', x.ok ? 0.6 : 0.4); if (x.ok && x.d >= 8 && CT) CT.slam(document.querySelector((tv ? '.dl-tv ' : '.pk-ph.dl ') + '.dl-rc[data-i="' + i + '"]'), 2); }));
        const won = (e.winners || []).indexOf(v.me) >= 0;
        at(UV + cards.length * STEP + 600, () => { if (loud || won) A.sfx('crackers', 0.7); if (CT && (tv || won)) CT.confetti(120); });
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view, A = K();
    if (a === 'dl-guide') { dl.guide = !dl.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play' || !v.myTurn) return;
    const same = p => dl.pick && Object.keys(p).every(k => dl.pick[k] === p[k]);
    const pick = p => { dl.pick = same(p) ? null : p; A.sfx('blip', 0.45); ctx.render(); };
    if (a === 'dl-roll') { dl.pick = null; A.sfx('rattle', 0.5); ctx.send({ type: 'roll' }); return; }
    if (a === 'dl-bet') { pick({ k: 'bet', c: el.dataset.c }); return; }
    if (a === 'dl-cell') { pick({ k: 'cell', sp: +el.dataset.sp }); return; }
    if (a === 'dl-card') { pick({ k: 'card', c: el.dataset.c }); return; }
    if (a === 'dl-go') {
      const p = dl.pick; if (!p) return; dl.pick = null;
      if (p.k === 'bet') ctx.send({ type: 'bet', c: p.c });
      else if (p.k === 'cell') ctx.send({ type: 'tile', sp: p.sp, side: +el.dataset.side });
      else ctx.send({ type: 'final', c: p.c, pile: el.dataset.pile });
      A.sfx('snap', 0.5);
    }
  }

  function lobbyOptsHTML(v, attr) {
    const o = v.dlOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o);
    return '<div class="pk-opts">' + R('turnSec', 'Mỗi lượt', [[0, 'Tắt'], [20, '20s'], [30, '30s'], [45, '45s']]) + R('crazy', 'Trâu điên', [[0, 'Tắt'], [1, 'Bật']]) + '</div>';
  }

  window.DuaTrauUI = {
    // recording pace (test/record.mjs): a roll needs the die and the hops; a bet is quick
    recGap: 1300,
    recGapFor: (S, m) => (m.type === 'roll' ? 2600 : 1400),
    // Nam's own moves in the phone recording go through real taps: pick, then confirm
    recTap: m => {
      const qs = s => document.querySelector('.pk-ph.dl ' + s);
      if (m.type === 'roll') { const b = qs('[data-act=dl-roll]'); if (!b) return false; b.click(); return true; }
      const t = m.type === 'bet' ? qs('[data-act=dl-bet][data-c="' + m.c + '"]') : m.type === 'tile' ? qs('[data-act=dl-cell][data-sp="' + m.sp + '"]') : qs('[data-act=dl-card][data-c="' + m.c + '"]');
      if (!t) return false; t.click();
      setTimeout(() => { const sel = m.type === 'tile' ? '[data-act=dl-go][data-side="' + m.side + '"]' : m.type === 'final' ? '[data-act=dl-go][data-pile="' + m.pile + '"]' : '[data-act=dl-go]'; const b = qs(sel); if (b) b.click(); else window.__fake.act('Nam', m); }, 800);
      return true;
    },
    phone, tvHTML, onAct, phoneModal,
    onEvents: (evs, v, ctx, first) => { dl.render = ctx.render; events(evs, v, ctx, first, false); },
    tvEvents: (evs, v, first, rerender) => { if (rerender) dl.rerender = rerender; const L0 = dl.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); dl.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML, rulesHTML: () => rules(null)
  };
})();
