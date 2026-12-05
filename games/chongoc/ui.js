/* Chợ Ngọc: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   A lantern-lit night jewel market. One screen, no scrolling.
   Phone:
     top     Phiên n/N, your purse (secret: only you see it), Luật;
     seats   the other merchants: face, name, how many gems they hide; the người rao wears the gavel (the bids live on
             the ladder beside the card, never twice);
     stage   the auction card (1–2 gems in its window, the type in its medallion: ↻ Một vòng / ✉ Giá kín) with the merchant
             mascot peeking (welcome, scheming, SOLD!); beside it what the moment is about: the bids, the chips to set
             your bid (−1 +1 +5 +10), the envelopes opening (lowest first), the sale stamp, your gems to lay face up;
     chart   the market and the value chart in one: a row per gem, the gems face up laid left to right, the column they
             reach glowing with its price (0 2 5 10 16 along the top; a colour one gem from the close pulses "chốt"), and how many of that gem you hide;
     row     Bỏ in the fixed left slot (it wears the clock: at zero you pass), Trả N on the right (the bid is on the
             button); the wait slot when it is not your move; Bày lên chợ after you buy (pick, then confirm).
   Big screen: the auction stage on the left (big card, mascot, bids), the market chart in the middle, the merchants down
   the right; the sale stamp lands big over the card.
   End: the sell-off. Every stash is turned over and sold colour by colour, the cheapest colour first and the dearest
   last (§5c); the totals tick; only then the winner's title, the rays and the medals, and the rows slide into rank
   order; then the best buy, the worst overpay and the gem that soared. The shell routes data-act="cq-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const ART = 'art/chongoc/', AV = '?v=1';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const cq = { guide: false, render: null, rerender: null, seen: 0, born: {}, draft: null, pick: null, ctx: null, v: null };
  const since = (v, ago) => Date.now() - ((v.receivedAt || Date.now()) - (ago || 0));
  // how long ago a moment began, frozen at the first render that drew it (later renders emit the same delay: morph leaves
  // the running animation alone)
  const born = (key, v, ago) => { const b = cq.born; if (!(key in b)) { b[key] = Math.max(0, since(v, ago)); const ks = Object.keys(b); if (ks.length > 120) delete b[ks[0]]; } return b[key]; };
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const img = (f, cls) => '<img class="' + (cls || '') + '" src="' + ART + f + '.webp' + AV + '" alt="" draggable="false">';
  const gem = (c, cls, extra) => '<img class="cq-gem g-' + c + ' ' + (cls || '') + '" src="' + ART + 'gem-' + c + '.webp' + AV + '" alt=""' + (extra || '') + ' draggable="false">';
  const coin = cls => img('coin-gold', 'cq-coin ' + (cls || ''));
  const meOf = v => v.players.find(p => p.name === v.me);
  const who = (v, n) => n === v.me ? 'Bạn' : esc(n);
  const TYPE_IC = { round: '↻', sealed: '✉' };
  const zoneSel = n => '[data-zone="' + (window.CSS && CSS.escape ? CSS.escape(n) : n) + '"]';

  /* ---------- the mascot: welcome (a new lot), scheming (bids), SOLD! (the hammer) ---------- */
  function mood(v) {
    if (v.stage === 'sold' && soldAt(v) <= since(v, v.stageAgo)) return 'sold';
    if (v.stage === 'bid' || v.stage === 'turn' || v.stage === 'sold' || v.stage === 'reveal') return 'scheme';
    return 'welcome';
  }
  const mascot = (v, cls) => { const m = mood(v); return '<span class="cq-mascot ' + m + ' ' + (cls || '') + '" data-key="ms-' + m + '">' + img('merchant-' + m) + '</span>'; };
  // the hammer falls after the envelopes (sealed: the last ✓ shows, then they open one by one)
  const soldAt = v => !v.sale ? 0 : v.sale.bids ? v.doneMs + v.openMs : 0;

  /* ---------- the auction card ---------- */
  function card(v, tv) {
    const L = v.lot; if (!L) return '';
    const el = born('card' + v.game + '-' + L.no + (tv ? 't' : ''), v, v.stage === 'show' ? v.stageAgo : 9e9);
    const hammered = v.stage === 'sold' && v.sale && since(v, v.stageAgo) >= soldAt(v), gone = v.stage === 'reveal' || v.stage === 'market';
    return '<div class="cq-cardwrap" data-zone="__bank"><div class="cq-card n' + L.gems.length + (hammered ? ' sold' : '') + (gone ? ' gone' : '') + '" data-key="cd' + L.no + (tv ? 't' : '') + '" style="' + (el > 1200 ? 'animation:none' : dl(-el)) + '">' +
      (gone ? img('card-back', 'cq-cardimg') : img('card-auction', 'cq-cardimg') + '<span class="cq-win">' + L.gems.map((c, i) => gem(c, 'lot i' + i, ' style="' + (el > 1600 ? 'animation:none' : dl(500 + i * 220 - el)) + '"')).join('') + '</span>' +
      '<span class="cq-medal ' + L.t + '"><b>' + TYPE_IC[L.t] + '</b></span>') + gavel(v) + (tv ? bigStamp(v) : '') + '</div>' + mascot(v) + '</div>';
  }
  function gavel(v) {
    if (v.stage !== 'sold' || !v.sale) return '';
    const el = since(v, v.stageAgo) - soldAt(v); if (el < 0) return '';
    const k = 'gv' + v.sale.no;
    return '<span class="cq-gavel" data-key="' + k + '" data-keep="' + k + '" style="' + (el > 900 ? 'animation:none;opacity:0' : dl(-el)) + '">' + img('fx-gavel') + '</span>';
  }

  /* ---------- the market + value chart ---------- */
  function chart(v, tv) {
    const lot = v.lot && (v.stage === 'show' || v.stage === 'bid' || v.stage === 'turn' || v.stage === 'sold') ? v.lot.gems : [];
    const last = v.stage === 'market' && v.last ? v.last : null, mine = v.myHand;
    const pickC = !tv && v.stage === 'reveal' && v.sale && v.sale.who === v.me ? cq.pick : null;
    const head = '<div class="cq-crow head"><span class="cq-cic"></span><span class="cq-cells">' + v.chart.map((x, k) => '<b class="cq-ch k' + k + '">' + x + '</b>').join('') + '</span><span class="cq-cv">xu</span>' + (mine ? '<span class="cq-cm">Bạn</span>' : '') + '</div>';
    const rows = v.gemKeys.map(c => {
      const n = v.market[c], fresh = last && last.c === c, ghost = pickC === c && n < v.top, hot = n === v.top - 1 && v.phase === 'play';
      const k = ghost ? n + 1 : n;
      const cells = v.chart.map((x, i) => {
        if (i === 0) return '<span class="cq-cell z"></span>';
        if (i <= n) { const nw = fresh && i === last.to; const key = 'mg' + c + i;
          const el = nw ? born('mk' + v.game + '-' + last.no + c + (tv ? 't' : ''), v, v.stageAgo) : 9e9;
          return '<span class="cq-cell on">' + gem(c, nw ? 'drop' : '', ' data-key="' + key + '"' + (nw && el < 1400 ? ' style="' + dl(250 - el) + '"' : '')) + '</span>'; }
        if (ghost && i === n + 1) return '<span class="cq-cell ghost' + (i === v.top ? ' close' : '') + '">' + gem(c, 'gh') + '</span>';
        if (hot && i === v.top) return '<span class="cq-cell hot"><small>chốt</small></span>';
        return '<span class="cq-cell"></span>';
      }).join('');
      const val = v.chart[k], pop = fresh ? ' pop' : '', valTxt = ghost ? '<small>' + v.chart[n] + '→</small>' + val : val;
      const vel = fresh ? born('vp' + v.game + '-' + last.no + (tv ? 't' : ''), v, v.stageAgo) : 9e9;
      return '<div class="cq-crow' + (lot.indexOf(c) >= 0 ? ' lot' : '') + (fresh ? ' fresh' : '') + (ghost ? ' ghosting' + (n + 1 === v.top ? ' closing' : '') : '') + (hot ? ' hot' : '') + '" data-row="' + c + '">' + gem(c, 'cq-cic') +
        '<span class="cq-cells">' + cells + '<i class="cq-hl' + (fresh ? ' slow' : '') + '" style="--k:' + k + '"></i></span>' +
        '<b class="cq-cv' + pop + '" data-key="cv' + c + val + '"' + (fresh && vel < 1600 ? ' style="' + dl(700 - vel) + '"' : '') + '>' + valTxt + '</b>' +
        (mine ? '<span class="cq-cm' + (mine[c] ? '' : ' none') + '">' + (mine[c] ? '×' + mine[c] : '·') + '</span>' : '') + '</div>';
    }).join('');
    return '<div class="cq-chart' + (tv ? ' tv' : '') + '">' + head + rows + '</div>';
  }

  /* ---------- seats ---------- */
  function seat(v, p, tv) {
    const auc = v.auctioneer === p.name && v.phase === 'play', turn = v.stage === 'turn' && v.turn === p.name, win = v.sale && v.sale.who === p.name && ((v.stage === 'sold' && hammered(v)) || v.stage === 'reveal' || v.stage === 'market');
    return '<div class="cq-seat' + (auc ? ' auc' : '') + (turn ? ' turn' : '') + (win ? ' win' : '') + (p.gone ? ' gone' : '') + (p.name === v.me ? ' me' : '') + '" data-zone="' + esc(p.name) + '" data-key="st-' + esc(p.name) + '">' +
      '<span class="cq-sav">' + K().av(p.name, tv ? 'md' : 'sm') + (auc ? '<i class="cq-sgav">' + img('fx-gavel') + '</i>' : '') + '</span>' +
      '<span class="cq-sinfo"><small>' + esc(p.name) + (p.gone ? ' 🚪' : '') + '</small><b><i class="cq-hid"></i>' + p.gems + '</b></span></div>';
  }

  /* ---------- the side of the stage: what this moment is about ---------- */
  const openOrder = v => { const b = v.sale.bids, ns = v.players.map(p => p.name); return ns.slice().sort((a, c) => (b[a] || 0) - (b[c] || 0) || (a === v.sale.who) - (c === v.sale.who)); };
  const openStep = v => v.openMs / Math.max(1, v.players.length);
  function draftFor(v) {
    const key = v.game + '-' + (v.lot ? v.lot.no : 0) + v.stage, lo = v.stage === 'turn' ? (v.high ? v.high.amt : 0) + 1 : 1, hi = v.myCoins || 0;
    if (!cq.draft || cq.draft.k !== key) cq.draft = { k: key, amt: Math.min(hi, Math.max(lo, v.stage === 'turn' ? lo : Math.min(hi, 3))) };
    cq.draft.amt = Math.max(Math.min(lo, hi), Math.min(hi, cq.draft.amt));
    return { amt: cq.draft.amt, lo, hi, can: hi >= lo };
  }
  function chips(v) {
    const d = draftFor(v);
    if (!d.can) return '<p class="cq-say">Không đủ xu để trả</p>';
    return '<div class="cq-chips">' + [[-1, '−1'], [1, '+1'], [5, '+5'], [10, '+10']].map(x => {
      const to = d.amt + x[0], off = to < d.lo || to > d.hi;
      return '<button class="cq-chip' + (x[0] < 0 ? ' minus' : '') + '" data-act="cq-step" data-d="' + x[0] + '"' + (off ? ' disabled' : '') + '>' + x[1] + '</button>';
    }).join('') + '</div>';
  }
  function ladder(v, moves, live) {
    return '<div class="cq-ladder">' + v.order.map(n => { const mv = moves.filter(m => m.who === n).pop();
      const cls = mv ? (mv.amt == null ? ' pass' : ' bid') : live && v.turn === n ? ' now' : '';
      const sells = mv && mv.amt == null && n === v.auctioneer && moves.some(m => m.amt != null);
      return '<span class="cq-rung' + cls + (sells ? ' sells' : '') + (n === v.auctioneer ? ' auc' : '') + '"><span class="cq-rav">' + K().av(n, 'xs') + '</span><b>' + (mv ? (mv.amt == null ? (sells ? 'bán' : 'bỏ') : mv.amt) : live && v.turn === n ? '…' : '') + '</b></span>'; }).join('') + '</div>';
  }
  function side(v, tv) {
    const st = v.stage, L = v.lot, me = meOf(v), A = v.auctioneer;
    const title = L ? '<p class="cq-type ' + L.t + '"><b>' + TYPE_IC[L.t] + ' ' + v.types[L.t] + '</b><span>' + K().av(A, 'xs') + who(v, A) + ' rao</span></p>' : '';
    let mid = '';
    if (st === 'show') mid = '<p class="cq-say big">' + (L.gems.length > 1 ? 'Hai viên!' : 'Một viên') + '</p><p class="cq-sub">' + (L.t === 'sealed' ? 'Ai cũng trả kín một lần' : 'Mỗi người trả một lần, ' + (A === v.me ? 'bạn' : esc(A)) + ' nói cuối') + '</p>';
    else if (st === 'turn') {
      const mine = !tv && v.turn === v.me;
      mid = '<p class="cq-high">' + (v.high ? '<small>Cao nhất</small><b>' + v.high.amt + '</b>' + coin() + '<span>' + who(v, v.high.who) + '</span>' : '<small>Chưa ai trả</small>') + '</p>' + (mine ? chips(v) : '') + ladder(v, v.moves, true);
    } else if (st === 'bid') {
      const mine = !tv && me && v.myBid === null;
      const firstSealed = !v.sales.some(x => x.t === 'sealed');
      mid = mine ? (firstSealed ? '<p class="cq-sub">Không ai thấy giá của bạn</p>' : '') + chips(v)
        : '<div class="cq-envs">' + v.players.map(p => '<span class="cq-env' + (p.bid ? ' in' : '') + '">' + K().av(p.name, 'xs') + '<i>' + (p.bid ? '✉' : '') + '</i></span>').join('') + '</div><p class="cq-sub">' + v.nBid + '/' + v.players.length + ' đã trả</p>';
    } else if (st === 'sold' && v.sale) {
      const s = v.sale, el = since(v, v.stageAgo);
      if (s.bids && el < v.doneMs) mid = '<div class="cq-envs">' + v.players.map(p => '<span class="cq-env in">' + K().av(p.name, 'xs') + '<i>✉</i></span>').join('') + '</div><p class="cq-sub">' + v.players.length + '/' + v.players.length + ' đã trả</p>';
      else {
        const k = 'stp' + s.no, sel = el - soldAt(v);
        const hit = el >= soldAt(v), tie = tieOf(s);
        const oo = s.bids ? openOrder(v) : [];
        const opened = s.bids ? '<div class="cq-opened">' + v.players.map(p => { const n = p.name, t = v.doneMs + oo.indexOf(n) * openStep(v) - el, w = n === s.who && hit, done = t < -500;
          return '<span class="cq-op' + (w ? ' win' : '') + '">' + K().av(n, 'xs') + '<span class="cq-opv"><i style="' + (done ? 'animation:none;opacity:0' : dl(t)) + '">✉</i><b style="' + (done ? 'animation:none' : dl(t)) + '">' + (s.bids[n] || 0) + '</b></span></span>'; }).join('') + '</div>' : ladder(v, s.moves, false);
        mid = opened + (tv ? '' : '<p class="cq-stamp" data-key="' + k + '" data-keep="' + k + '" style="' + (sel > 1200 ? 'animation:none' : dl(-sel)) + '"><b>' + (s.free ? 'Lấy không!' : 'Bán!') + '</b><span>' + K().av(s.who, 'xs') + who(v, s.who) + (s.price ? ' · ' + s.price + ' xu' : '') + (tie ? ' · hoà, ' + (s.who === s.by ? 'rao' : 'gần rao') : '') + '</span>' +
          (s.price ? '<small>' + (s.to ? '→ ' + who(v, s.to) : '→ chợ') + '</small>' : '') + '</p>');
      }
    } else if (st === 'reveal' && v.sale) {
      if (!tv && v.sale.who === v.me) {
        const h = v.myHand || {};
        mid = '<p class="cq-sub">Chọn một viên bày lên chợ</p><div class="cq-picks">' + v.gemKeys.filter(c => h[c]).map(c =>
          '<button class="cq-pickg' + (cq.pick === c ? ' on' : '') + (v.market[c] === v.top - 1 ? ' hot' : '') + '" data-act="cq-pick" data-c="' + c + '"' + (v.market[c] >= v.top ? ' disabled' : '') + '>' + gem(c) + gainTag(v, h, c) + (v.market[c] === v.top - 1 ? '<i class="cq-chot">chốt</i>' : '') + '</button>').join('') + '</div>';
      } else mid = '<p class="cq-say">' + K().av(v.sale.who, 'xs') + '<b>' + who(v, v.sale.who) + '</b></p><p class="cq-sub">chọn một viên bày lên chợ</p>';
    } else if (st === 'market' && v.last) {
      const l = v.last, el = born('mt' + v.game + '-' + l.no + (tv ? 't' : ''), v, v.stageAgo);
      const shut = v.market[l.c] >= v.top;
      mid = (shut && !tv ? '<p class="cq-stamp close" style="' + (el > 1200 ? 'animation:none' : dl(700 - el)) + '"><b>Chốt chợ!</b><span>đủ ' + v.top + ' viên</span></p>' : '') + '<p class="cq-laid" style="' + (el > 1200 ? 'animation:none' : dl(-el)) + '">' + gem(l.c) + '<span><b>' + v.gemNames[l.c] + '</b><em>' + v.chart[l.from] + ' → ' + v.chart[l.to] + ' xu</em></span></p><p class="cq-sub">' + who(v, l.who) + ' bày lên chợ</p>';
    }
    return '<div class="cq-side' + (tv ? ' tv' : '') + '">' + title + '<div class="cq-mid st-' + st + '">' + mid + '</div></div>';
  }
  // laying c lifts the rest of your c gems by one chart step: that is what it earns you
  // laying c: the rest of your c gems climb to the next price, the one you lay is gone: the net change of your stash
  const gain = (v, h, c) => { const n = h[c] || 0, m = v.market[c]; return (n - 1) * v.chart[Math.min(v.top, m + 1)] - n * v.chart[m]; };
  const gainTag = (v, h, c) => { const g = gain(v, h, c); return '<b class="cq-gain' + (g > 0 ? '' : g < 0 ? ' neg' : ' zero') + '">' + (g > 0 ? '+' : g < 0 ? '−' : '±') + Math.abs(g) + '<small> xu</small></b>'; };
  // sealed: until the hammer falls the screen must not tell who bought (no glow, no new gem count, no coins moved)
  const hammered = v => !(v.stage === 'sold' && v.sale && since(v, v.stageAgo) < soldAt(v));
  function veil(v) {
    if (hammered(v)) return v;
    const s = v.sale, w = Object.assign({}, v), n = s.gems.length;
    w.players = v.players.map(p => p.name === s.who ? Object.assign({}, p, { gems: p.gems - n }) : p);
    if (v.myHand && s.who === v.me) { w.myHand = Object.assign({}, v.myHand); s.gems.forEach(c => { w.myHand[c]--; }); }
    if (v.myCoins != null) w.myCoins = v.myCoins + (s.who === v.me ? s.price : 0) - (s.to === v.me ? s.price : 0);
    if (w.myHand) w.myWorth = v.gemKeys.reduce((a, c) => a + (w.myHand[c] || 0) * v.chart[v.market[c]], 0);
    return w;
  }
  const tieOf = s => s.bids && s.price > 0 && Object.keys(s.bids).filter(n => s.bids[n] === s.price).length > 1;
  // the big screen: the sale stamp lands over the card when the hammer falls
  function bigStamp(v) {
    if (v.stage === 'market' && v.last && v.market[v.last.c] >= v.top) {
      const l = v.last, el = born('mt' + v.game + '-' + l.no + 't', v, v.stageAgo);
      return '<span class="cq-bigstamp close" data-key="bsc' + l.no + '" style="' + (el > 1900 ? 'animation:none' : dl(700 - el)) + '"><b>Chốt chợ!</b><span>' + gem(l.c) + v.gemNames[l.c] + ' đủ ' + v.top + ' viên</span><em>' + K().av(l.who, 'xs') + esc(l.who) + ' · ' + v.chart[l.from] + ' → ' + v.chart[l.to] + ' xu</em></span>';
    }
    if (v.stage !== 'sold' || !v.sale) return '';
    const s = v.sale, sel = since(v, v.stageAgo) - soldAt(v); if (sel < 0) return '';
    const k = 'bst' + s.no;
    return '<span class="cq-bigstamp" data-key="' + k + '" data-keep="' + k + '" style="' + (sel > 1200 ? 'animation:none' : dl(-sel)) + '"><b>' + (s.free ? 'Lấy không!' : 'Bán!') + '</b><span>' + K().av(s.who, 'xs') + esc(s.who) + '</span>' +
      (s.price ? '<em>' + s.price + ' xu ' + (s.to ? '→ ' + esc(s.to) : '→ chợ') + (tieOf(s) ? ' · hoà, ' + (s.who === s.by ? 'rao' : 'gần rao') : '') + '</em>' : '') + '</span>';
  }

  /* ---------- the row ---------- */
  function actions(v) {
    const A = K(), me = meOf(v); if (!me || me.gone) return '';
    const st = v.stage, rcv = v.receivedAt || Date.now(), end = rcv + (v.ms || 0);
    const timed = v.ms != null && v.msTotal;
    const clock = lab => timed ? A.tbar(end, v.msTotal, lab) : '';
    const wait = t => '<p class="pk-status pk-wait-row cq-wait"><i></i><span>' + t + '</span></p>';
    const pass = (on, ring, lab) => '<button class="btn ghost cq-pass' + (ring ? ' timed' : '') + '" data-act="cq-pass"' + (on ? '' : ' disabled') + '>' + (ring ? A.ring(end, v.msTotal) : '') + '<span>' + (lab || 'Bỏ') + '</span></button>';
    const slot = '<div class="pk-slot cq-slot"></div>';
    const row = (l, r, top) => '<div class="pk-turn">' + (top || '') + '<div class="pk-btns cols2 cq-row">' + l + r + '</div></div>';
    const bidBtn = ic => { const d = draftFor(v); return '<button class="btn cq-bid" data-act="cq-bid"' + (d.can ? '' : ' disabled') + '><span class="cq-bl"><span class="cq-bic">' + ic + '</span>Trả <b>' + d.amt + '</b></span></button>'; };
    // the wait slot only says what nothing else on the screen says
    if (st === 'show') return row(pass(false), wait(v.lot && v.lot.t === 'sealed' ? 'Chuẩn bị phong bì' : (v.order[0] === v.me ? '<b>Bạn</b> trả trước' : '<b>' + esc(v.order[0]) + '</b> trả trước')));
    if (st === 'turn') {
      if (v.turn === v.me) {
        // the người rao answers last: passing sells the lot at the high bid
        const sellIt = v.me === v.auctioneer && v.high, d = draftFor(v);
        return row(pass(true, timed, sellIt ? 'Bán <b>' + v.high.amt + '</b>' : ''), d.can ? bidBtn('🔨') : wait(v.high ? 'Cao nhất <b>' + v.high.amt + '</b>' : 'Hết xu'));
      }
      const mine = v.moves.filter(m => m.who === v.me).pop(), ahead = v.order.indexOf(v.me) - v.order.indexOf(v.turn);
      const left = v.order.length - v.order.indexOf(v.turn);
      const t = v.high && v.high.who === v.me ? 'Đang dẫn · còn ' + left + ' người' : mine ? (mine.amt == null ? 'Bạn đã bỏ' : 'Bạn đã trả <b>' + mine.amt + '</b>') : v.me === v.auctioneer ? 'Bạn nói cuối' : ahead === 1 ? 'Tới bạn sau người này' : 'Còn ' + ahead + ' người tới bạn';
      return row(pass(false), wait(t), clock('Hết giờ: ' + esc(v.turn) + ' bỏ'));
    }
    if (st === 'bid') {
      if (v.myBid === null) return row(pass(true, timed), draftFor(v).can ? bidBtn('✉') : wait('Hết xu'));
      return row(pass(false), wait('Bạn đã trả kín <b>' + v.myBid + '</b>'), clock('Hết giờ: mở phong bì'));
    }
    if (st === 'sold' && v.sale) {
      const s = v.sale;
      if (since(v, v.stageAgo) < soldAt(v)) return row(pass(false), wait('Mở phong bì…'));
      return row(pass(false), wait(s.who === v.me ? 'Bạn sắp bày một viên' : s.to === v.me && s.price ? 'Bạn nhận <b>' + s.price + '</b> xu' : '<b>' + esc(s.who) + '</b> sắp bày một viên'));
    }
    if (st === 'reveal' && v.sale) {
      if (v.sale.who === v.me) {
        // the gem the clock would lay is picked already; the button wears the clock
        const closes = cq.pick && v.market[cq.pick] === v.top - 1;
        return row(slot, '<button class="btn cq-lay' + (timed ? ' timed' : '') + (closes ? ' close' : '') + '" data-act="cq-lay"' + (cq.pick ? '' : ' disabled') + '>' + (timed ? A.ring(end, v.msTotal) : '') + '<span class="cq-bl">' + (closes ? '🔔 Chốt chợ' : (cq.pick ? gem(cq.pick, 'cq-bgem') : '💎') + 'Bày lên chợ') + '</span></button>');
      }
      return row(slot, wait('Màu nào sẽ lên giá?'), clock('Hết giờ: tự bày'));
    }
    if (st === 'market' && v.last) {
      const l = v.last, h = v.myHand || {}, up = (h[l.c] || 0) * (v.chart[l.to] - v.chart[l.from]);
      const closing = v.cardNo >= v.cards || v.gemKeys.some(c => v.market[c] >= v.top);
      const shut = v.gemKeys.some(c => v.market[c] >= v.top), near = v.gemKeys.some(c => v.market[c] === v.top - 1);
      const g = up && l.who !== v.me ? '<b>+' + up + '</b> xu · ' : '';
      return row(pass(false), wait(shut ? g + 'Bán hết ngọc…' : closing ? (g ? g + 'chợ tan' : 'Phiên cuối xong · chợ tan') : near ? (g ? g + 'còn 1 viên là chốt' : 'Chợ sắp tan: một màu còn 1 viên') : g ? 'Ngọc của bạn ' + g.replace(/ · $/, '') : 'Phiên ' + (v.cardNo + 1) + ' sắp mở'));
    }
    return '';
  }

  /* ---------- phone ---------- */
  function top(v) {
    return '<div class="cq-top"><span class="cq-no"><small>Phiên</small><b>' + Math.max(1, v.cardNo) + '<em>/' + v.cards + '</em></b></span>' +
      (v.inGame ? '<span class="cq-purse" data-zone="' + esc(v.me) + '" title="Chỉ bạn thấy">' + coin() + '<b data-key="pu' + v.myCoins + '">' + v.myCoins + '</b><i class="cq-lock" aria-label="kín">🔒</i></span>' +
        '<span class="cq-worth" title="Ngọc của bạn theo giá hôm nay">💎<span><small>giá</small><b data-key="wo' + v.myWorth + '">' + (v.myWorth || 0) + '</b></span></span>' : '') +
      '<i class="fab-spot cq-fabspot" aria-hidden="true"></i><button class="pk-guide-btn cq-guide" data-act="cq-guide">Luật</button></div>';
  }
  function phone(v0, ctx) {
    cq.render = ctx.render; cq.ctx = ctx; cq.v = v0; const v = v0.phase === 'play' ? veil(v0) : v0;
    if (v.phase === 'over') return '<section class="pk-ph cq over">' + endHTML(v, false) + '</section>';
    if (v.stage !== 'reveal' || !v.sale || v.sale.who !== v.me) { cq.pick = null; cq.pickNo = null; }
    else if (cq.pickNo !== v.sale.no || !(v.myHand || {})[cq.pick]) { cq.pick = v.autoLay || null; cq.pickNo = v.sale.no; }
    // the sealed DONE beat and the hammer change the screen with no message: book those redraws
    clearTimeout(cq.bt);
    if (v.stage === 'sold' && v.sale) { const el = since(v, v.stageAgo), ts = [v.sale.bids ? v.doneMs : 0, soldAt(v)].map(t => t - el).filter(t => t > 0);
      if (ts.length) cq.bt = setTimeout(() => ctx.render(), Math.min(...ts) + 30); }
    const others = v.players.filter(p => p.name !== v.me);
    return '<section class="pk-ph cq st-' + v.stage + (v.inGame ? '' : ' watch') + '">' + top(v) +
      '<div class="cq-seats n' + others.length + '">' + others.map(p => seat(v, p, false)).join('') + '</div>' +
      '<div class="cq-stage">' + card(v, false) + side(v, false) + '</div>' + chart(v, false) +
      (v.inGame ? '' : '<p class="pk-watch">👀 Bạn đang xem phiên chợ</p>') +
      '<div class="pk-act">' + actions(v) + '</div></section>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v0) {
    const v = v0.phase === 'play' ? veil(v0) : v0;
    if (v.phase === 'over') return '<main class="cq-tv over"><div class="cq-tvbg"></div>' + endHTML(v, true) + '</main>';
    clearTimeout(cq.tbt);
    if (v.stage === 'sold' && v.sale) { const el = since(v, v.stageAgo), ts = [v.sale.bids ? v.doneMs : 0, soldAt(v)].map(t => t - el).filter(t => t > 0);
      if (ts.length) cq.tbt = setTimeout(() => { if (cq.rerender) cq.rerender(); }, Math.min(...ts) + 30); }
    const lab = { bid: 'Hết giờ: mở phong bì', turn: 'Hết giờ: ' + esc(v.turn || '') + ' bỏ', reveal: 'Hết giờ: tự bày' }[v.stage];
    const clock = lab && v.ms != null && v.msTotal ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, lab) : '';
    return '<main class="cq-tv st-' + v.stage + '"><div class="cq-tvbg"></div>' +
      '<section class="cq-tstage"><p class="cq-tno">Phiên <b>' + Math.max(1, v.cardNo) + '</b>/' + v.cards + '</p>' + card(v, true) + side(v, true) + '<div class="cq-tclock">' + clock + '</div></section>' +
      '<section class="cq-tmid">' + chart(v, true) + '</section>' +
      '<aside class="cq-tcol"><h3>Thương lái</h3>' + v.players.map(p => seat(v, p, true)).join('') + '</aside></main>';
  }

  /* ---------- the end: the sell-off ---------- */
  function story(v) {
    const end = c => v.chart[v.market[c]];
    const start = c => v.chart[(v.startMarket || {})[c] || 0];
    // the buyer laid one gem face up right after: if it was one of this lot's colours it isn't theirs to sell (tag it "bày")
    const sold = v.sales.map(s => { const r = v.reveals.find(x => x.no === s.no && x.who === s.who), laid = r && s.gems.indexOf(r.c) >= 0 ? r.c : null;
      const kept = s.gems.slice(); if (laid) kept.splice(kept.indexOf(laid), 1);
      return Object.assign({}, s, { laid, worth: kept.reduce((a, c) => a + end(c), 0) }); });
    const buys = sold.filter(s => s.worth - s.price > 0).sort((a, b) => (b.worth - b.price) - (a.worth - a.price));
    const overs = sold.filter(s => s.price - s.worth > 0).sort((a, b) => (b.price - b.worth) - (a.price - a.worth));
    const soar = v.gemKeys.slice().sort((a, b) => (end(b) - start(b)) - (end(a) - start(a)) || end(b) - end(a))[0];
    return { best: buys[0] || null, over: overs[0] || null, soar, soarFrom: start(soar), soarTo: end(soar) };
  }
  function endHTML(v, tv) {
    const el = born('end' + v.game + (tv ? 't' : ''), v, 0), W = v.winners || [], st = story(v);
    // the sell-off order: the cheapest colour first, the dearest last (§5c)
    const order = v.gemKeys.slice().sort((a, b) => v.chart[v.market[a]] - v.chart[v.market[b]] || v.market[a] - v.market[b]);
    const T0 = 900, STEP = 850, RANK = T0 + order.length * STEP + 250, HL = RANK + 600;
    const val = c => v.chart[v.market[c]];
    const names = W.map(n => who(v, n));
    const title = (names.length > 1 ? names.slice(0, -1).join(', ') + ' và ' + names[names.length - 1] : names[0] || 'Chợ') + (v.why === 'host' ? '' : ' giàu nhất chợ!');
    const topC = v.gemKeys.find(c => v.market[c] >= v.top);
    const sub = { top: 'Chốt chợ: ' + (topC ? v.gemNames[topC] : 'một màu') + ' <span class="cq-nw">đủ ' + v.top + ' viên</span>', deck: 'Hết phiên, chợ tan', bag: 'Hết ngọc trong túi', host: 'Chủ phòng đóng chợ sớm', empty: 'Chợ vắng người' }[v.why] || '';
    // the head says only that the market closed; the winner's title and the rays land after the last colour (§5c)
    const host = v.why === 'host';
    const head = '<div class="cq-endhead"><span class="cq-endart"><i class="cq-rays" style="' + dl(RANK - el) + '" aria-hidden="true"></i>' + '<span class="cq-art0" style="' + dl(RANK - el) + '">' + img('merchant-scheme') + '</span><span class="cq-art1" style="' + dl(RANK - el) + '">' + img('merchant-sold') + '</span></span>' +
      '<div class="cq-endt"><h2><span class="cq-t0" style="' + dl(RANK - el) + '">' + (host ? 'Chợ đóng sớm' : 'Chợ tan') + '</span><span class="cq-t1" style="' + dl(RANK - el) + '">' + (host ? 'Chợ đóng sớm' : title) + '</span></h2><p>' + sub + '</p></div>' +
      (tv ? '' : '<i class="fab-spot end-ok cq-endfab" aria-hidden="true"></i>') + '</div>';
    // after the medals the rows slide into rank order (seat order until then: nobody is ranked before the last colour)
    const ranked = v.players.slice().sort((a, b) => (a.place || 9) - (b.place || 9) || a.seat - b.seat).map(p => p.name);
    const hcols = order.map((c, k) => '<span class="cq-shc" style="' + dl(T0 + k * STEP - el) + '">' + gem(c) + '<b>' + val(c) + '</b></span>').join('');
    const MED = ['🥇', '🥈', '🥉'];
    const rows = v.players.map(p => {
      const h = p.hand || {}; let run = p.coins || 0;
      const tots = ['<i class="cq-tot" style="' + totAnim(0, T0, -el) + '">' + run + '</i>'];
      const cells = order.map((c, k) => { const n = h[c] || 0, add = n * val(c); run += add; const t = T0 + k * STEP;
        tots.push('<i class="cq-tot' + (k === order.length - 1 ? ' last' : '') + '" style="' + totAnim(t + 350, k === order.length - 1 ? null : t + STEP + 350, -el) + '">' + run + '</i>');
        return '<span class="cq-sc' + (n ? '' : ' none') + (add ? ' add' : '') + '" style="' + dl(t - el) + '">' + (n ? '<i>×' + n + '</i><b>' + (add ? '+' + add : '0') + '</b>' : '·') + '</span>'; }).join('');
      const d = ranked.indexOf(p.name) - v.players.indexOf(p);
      return '<div class="cq-srow' + (p.name === v.me ? ' me' : '') + (W.indexOf(p.name) >= 0 ? ' first' : '') + '" style="--rk:' + dlv(RANK - el) + ';--d:' + d + ';--rs:' + dlv(RANK + 500 - el) + '"><span class="cq-sn">' + K().av(p.name, tv ? 'sm' : 'xs') + '<b>' + esc(p.name) + '</b></span>' +
        '<span class="cq-scn">' + (p.coins || 0) + '</span>' + cells + '<span class="cq-st">' + tots.join('') + '</span><span class="cq-pl" style="' + dl(RANK - el) + '">' + (MED[p.place - 1] || p.place) + '</span></div>';
    }).join('');
    const sell = '<section class="cq-sell"><div class="cq-srow head"><span class="cq-sn"></span><span class="cq-scn">' + coin() + '</span>' + hcols + '<span class="cq-st">Tổng</span><span class="cq-pl"></span></div>' + rows + '</section>';
    const hl = [];
    const gemsOf = s => { let used = false; return s.gems.map(c => { const l = !used && c === s.laid; if (l) used = true; return l ? '<span class="cq-hlaid">' + gem(c, 'cq-hg') + '<i>bày</i></span>' : gem(c, 'cq-hg'); }).join(''); };
    if (st.best) hl.push('<li class="good"><span class="cq-hk">Món hời nhất</span>' + K().av(st.best.who, 'xs') + '<span class="cq-hx"><b>' + esc(st.best.who) + '</b> mua ' + gemsOf(st.best) + ' giá ' + st.best.price + '</span><em>đáng ' + st.best.worth + '</em></li>');
    if (st.over) hl.push('<li class="bad"><span class="cq-hk">Hớ nặng nhất</span>' + K().av(st.over.who, 'xs') + '<span class="cq-hx"><b>' + esc(st.over.who) + '</b> mua ' + gemsOf(st.over) + ' giá ' + st.over.price + '</span><em>chỉ đáng ' + st.over.worth + '</em></li>');
    const closer = v.why === 'top' && topC ? v.reveals.filter(r => r.c === topC).pop() : null;
    if (closer) hl.push('<li class="soar close"><span class="cq-hk">Chốt chợ</span>' + K().av(closer.who, 'xs') + '<span class="cq-hx"><b>' + esc(closer.who) + '</b> chốt chợ · ' + gem(topC, 'cq-hg') + '</span><em>' + v.chart[v.top - 1] + ' → ' + v.chart[v.top] + '</em></li>');
    else if (st.soar) hl.push('<li class="soar"><span class="cq-hk">Ngọc lên giá</span>' + gem(st.soar, 'cq-hg big') + '<span class="cq-hx"><b>' + v.gemNames[st.soar] + '</b> ' + v.market[st.soar] + ' viên trên chợ</span><em>' + st.soarFrom + ' → ' + st.soarTo + '</em></li>');
    const hlHTML = hl.length ? '<ul class="cq-hls" style="' + dl(HL - el) + '">' + hl.join('') + '</ul>' : '';
    const wrap = '<div class="cq-end' + (tv ? ' tv' : '') + '">';
    if (tv) return wrap + '<div class="cq-endl">' + head + '</div><div class="cq-endr">' + sell + hlHTML + '</div></div>';
    return wrap + head + sell + hlHTML + '<div class="cq-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div>';
  }
  const dlv = ms => Math.round(ms) + 'ms';
  // a running total shows from its colour's moment until the next colour's
  function totAnim(from, to, off) {
    return 'animation:cqTotIn .25s ease-out ' + Math.round(from + off) + 'ms both' + (to != null ? ', cqTotOut .15s linear ' + Math.round(to + off) + 'ms forwards' : '');
  }

  /* ---------- rules + lobby ---------- */
  function rules() {
    const chartEx = '<div class="cq-rchart"><span><small>Trên chợ</small>' + [0, 1, 2, 3, 4].map(n => '<b>' + n + '</b>').join('') + '</span><span><small>Giá</small>' + [0, 2, 5, 10, 16].map(n => '<b>' + n + '</b>').join('') + '</span></div>';
    return '<div class="pk-rules cq-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Chợ Ngọc</b>. 3–5 thương lái. Năm loại ngọc, mỗi loại 6 viên. Ai cũng giữ kín vài viên ngọc và <b>20 xu</b> (cũng kín).</p>' +
      '<div class="cq-rgems">' + ['ruby', 'sapphire', 'emerald', 'amethyst', 'topaz'].map(c => gem(c)).join('') + '</div>' +
      '<p><b>Giá ngọc:</b> màu nào càng nhiều viên bày trên chợ thì càng đắt khi chợ tan. Bảng giá chung cho mọi màu:</p>' + chartEx +
      '<p><b>Mỗi phiên</b> một người rao (theo vòng ghế) lật thẻ có 1–2 viên:</p>' +
      '<p><b>↻ Một vòng:</b> từ người bên trái người rao, mỗi người trả cao hơn hoặc bỏ, một lần; người rao nói cuối. Người mua trả xu cho người rao (người rao tự mua thì trả cho chợ).</p>' +
      '<p><b>✉ Giá kín:</b> ai cũng trả kín một lần, mở cùng lúc. Cao nhất mua, trả cho chợ. Bằng nhau thì người rao, rồi theo vòng.</p>' +
      '<p>Không ai trả: người rao lấy không.</p>' +
      '<p><b>Bày ngọc:</b> người mua lấy ngọc, rồi chọn <b>một viên của mình</b> bày lên chợ: màu đó lên giá một nấc. Bày màu mình giữ nhiều thì giàu, nhưng cả bàn sẽ đoán ra.</p>' +
      '<p><b>Người rao nói cuối</b> trong Một vòng: bỏ là <b>bán</b> cho người trả cao nhất và nhận xu.</p>' +
      '<p><b>Chốt chợ:</b> màu nào đủ <b>4 viên</b> trên chợ thì chợ tan ngay. Không thì chợ tan khi hết thẻ (ai cũng rao bằng nhau). Mọi viên ngọc được bán theo bảng giá. Ai nhiều xu nhất thắng.</p></div>';
  }
  function phoneModal() {
    if (cq.guide) return '<div class="modal-bg" data-act="cq-guide"><div class="modal cq-modal"><div class="cq-mscroll"><h3>💍 Chợ Ngọc</h3>' + rules() + '</div><button class="btn ghost cq-close" data-act="cq-guide">Đóng</button></div></div>';
    return '';
  }
  function lobbyOptsHTML(v, attr) {
    const o = v.cqOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o), n = (v.claims || []).length;
    const laps = { 3: 4, 4: 3, 5: 2 }[n];
    return '<div class="pk-opts">' + R('bidSec', 'Giờ trả giá', [[15, '15s'], [25, '25s'], [0, 'Tắt']]) +
      '<p class="cq-lobline">' + (laps ? 'Bàn ' + n + ' người: <b>' + n * laps + ' phiên</b> · mỗi người rao ' + laps + ' lần · ' + ({ 3: 3, 4: 3, 5: 2 }[n]) + ' viên kín' : 'Cần 3–5 người') + '</p></div>';
  }

  /* ---------- moments ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  function pop(el, html, cls) {
    if (!el) return; const r = el.getBoundingClientRect(); if (!r.width) return;
    const d = document.createElement('div'); d.className = 'cq-pop ' + (cls || ''); d.innerHTML = html;
    d.style.left = Math.max(40, Math.min(innerWidth - 40, r.left + r.width / 2)) + 'px'; d.style.top = Math.max(50, r.top + r.height * 0.3) + 'px';
    document.body.appendChild(d); setTimeout(() => d.remove(), 1500);
  }
  // something flies from one spot to another (coins to the seller, gems to the buyer, a gem into the market)
  function fly(from, to, html, cls, delay, size) {
    at(delay || 0, () => {
      const a = from && from.getBoundingClientRect(), b = to && to.getBoundingClientRect(); if (!a || !b || !a.width || !b.width) return;
      const d = document.createElement('div'); d.className = 'cq-fly ' + (cls || ''); d.innerHTML = html; if (size) { d.style.width = size + 'px'; d.style.height = size + 'px'; }
      document.body.appendChild(d);
      const w = d.offsetWidth, h = d.offsetHeight, j = (Math.random() - 0.5) * Math.min(40, a.width * 0.4);
      const x0 = a.left + a.width / 2 - w / 2 + j, y0 = a.top + a.height / 2 - h / 2, x1 = b.left + b.width / 2 - w / 2, y1 = b.top + b.height / 2 - h / 2;
      d.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.6)', opacity: 0 }, { opacity: 1, offset: 0.12 }, { transform: 'translate(' + ((x0 + x1) / 2) + 'px,' + (Math.min(y0, y1) - 50) + 'px) scale(1.1)', offset: 0.5 },
        { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.8)', opacity: 1, offset: 0.9 }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.4)', opacity: 0 }],
      { duration: 760, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' }).onfinish = () => d.remove();
    });
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, loud = tv || !quiet, base = tv ? '.cq-tv' : '.pk-ph.cq', buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const z = n => document.querySelector(base + ' ' + zoneSel(n));
    const re = () => { const r = tv ? cq.rerender : cq.render; if (r) r(); };
    evs.forEach(e => {
      if (e.type === 'lot') { if (loud) { A.sfx('flip', 0.7); at(500, () => A.sfx('ding', 0.45)); } if (!tv && e.by === v.me) buzz([30]); }
      else if (e.type === 'turn') { if (!tv && e.who === v.me) { A.sfx('yourturn', 0.8); buzz([60, 40, 60]); } }
      else if (e.type === 'bidopen') { if (!tv) { A.sfx('yourturn', 0.7); buzz([50, 30, 50]); } else A.sfx('peek', 0.6); }
      else if (e.type === 'raise') { if (loud || e.who === v.me) A.sfx('chips', 0.6); at(60, () => pop(z(e.who), '<b>' + e.amt + '</b>', 'raise')); }
      else if (e.type === 'passed') { if (loud || e.who === v.me) A.sfx('knock', 0.45); at(60, () => pop(z(e.who), '<small>bỏ</small>', 'pass')); }
      else if (e.type === 'sealed') { if (tv || e.who === v.me) A.sfx('blip', 0.5); }
      else if (e.type === 'sold') {
        const t0 = (e.done || 0), opens = e.bids ? Object.keys(e.bids).length : 0, step = e.bids ? v.openMs / Math.max(1, opens) : 0, tG = t0 + (e.bids ? v.openMs : 0);
        if (e.bids) { at(t0 + 20, re); for (let i = 0; i < opens; i++) at(t0 + i * step + 60, () => { if (loud) A.sfx('flip', 0.55); }); }
        at(tG + 20, re);
        at(tG + 120, () => {
          // the gavel slams: heavier for a big price, and a red edge for the merchant who paid (or a cheer when it is yours)
          const big = e.price >= 12, mine = !tv && e.who === v.me;
          A.sfx('gavel', 0.9); at(140, () => A.sfx(e.free ? 'knock' : 'chipsWin', 0.6));
          if (CT) { CT.slam(base + ' .cq-card', big ? 2 : 1); if (big && (tv || !quiet)) CT.shake(1, false); }
          buzz(mine ? [80, 40, 80] : [40]);
          const card = document.querySelector(base + ' .cq-cardwrap'), buyer = z(e.who), seller = e.to ? z(e.to) : card;
          if (e.price) { const n = Math.min(10, Math.max(2, Math.ceil(e.price / 2))); for (let i = 0; i < n; i++) fly(buyer, seller, img('coin-gold'), 'coin', 250 + i * 70); at(600, () => { if (loud || e.to === v.me || mine) A.sfx('coin', 0.7); }); }
          e.gems.forEach((c, i) => fly(card, buyer, gem(c), 'gemf', 700 + i * 160));
          if (mine) at(900, () => A.sfx('lift', 0.6));
        });
      }
      else if (e.type === 'pick') { if (!tv && e.who === v.me) { A.sfx('yourturn', 0.8); buzz([60, 40, 60]); } }
      else if (e.type === 'market') {
        // the gem goes face up: it flies from the merchant into the next cell of its row, the glow slides a column, the price pops
        const row = document.querySelector(base + ' .cq-crow[data-row="' + e.c + '"]');
        at(30, () => { const cell = row && row.querySelectorAll('.cq-cell')[e.to]; fly(z(e.who), cell, gem(e.c), 'gemf', 0); });
        if (loud || e.who === v.me) { A.sfx('snap', 0.7); at(450, () => A.sfx('ding', 0.6)); }
        const jump = v.chart[e.to] - v.chart[e.from];
        at(750, () => { if (loud) A.sfx(e.to >= 4 ? 'chipsWin' : 'coin', 0.6); if (CT && row) CT.slam(row.querySelector('.cq-cv'), e.to >= 4 ? 2 : 1); if (row) pop(row.querySelector('.cq-cv'), '<b>+' + jump + '</b>', 'up'); });
        // chốt chợ: a colour reaches the top and the market shuts on the spot
        if (e.to >= v.top) at(900, () => { A.sfx('gong', 0.8); at(250, () => A.sfx('crackers', 0.6)); if (CT) { CT.confetti(tv ? 80 : 30); CT.shake(1, false); } buzz([80, 40, 160]); });
        if (!tv && (v.myHand || {})[e.c] && e.who !== v.me) at(800, () => buzz([30]));
      }
      else if (e.type === 'gameover') {
        if (e.why === 'host') return;
        const T0 = 900, STEP = 850, n = v.gemKeys.length;
        for (let k = 0; k < n; k++) at(T0 + k * STEP + 100, () => A.sfx(k === n - 1 ? 'chipsWin' : 'coin', 0.55 + k * 0.06));
        const won = (e.winners || []).indexOf(v.me) >= 0;
        at(T0 + n * STEP + 300, () => { if (tv || won || loud) { A.sfx('win', 0.85); A.sfx('crackers', 0.45); } if (CT && (tv || won)) CT.confetti(120); if (won) buzz([80, 40, 80, 40, 200]); });
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'cq-guide') { cq.guide = !cq.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'cq-step') { const d = draftFor(v); cq.draft.amt = Math.max(d.lo, Math.min(d.hi, d.amt + (+el.dataset.d))); K().sfx('chip', 0.35); ctx.render(); return; }
    if (a === 'cq-bid') { const d = draftFor(v); if (!d.can) return; K().sfx(v.stage === 'bid' ? 'peek' : 'chips', 0.6); ctx.send({ type: 'bid', amt: d.amt }); return; }
    if (a === 'cq-pass') { K().sfx('knock', 0.4); ctx.send({ type: 'pass' }); return; }
    if (a === 'cq-pick') { cq.pick = el.dataset.c; K().sfx('tick', 0.5); ctx.render(); return; }
    if (a === 'cq-lay') { if (!cq.pick) return; const c = cq.pick; cq.pick = null; K().sfx('snap', 0.6); ctx.send({ type: 'lay', c }); }
  }

  window.ChoNgocUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { cq.rerender = rerender; const L0 = cq.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); cq.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    _forget: () => { cq.born = {}; },
    // the recording (record.mjs GEN_AUTO): bots at a human pace; Nam's moves are real taps (chips, then the button)
    recGap: 1500,
    recGapFor: (S, m) => (m.type === 'lay' ? 1800 : 1300),
    recTap: m => {
      const q = s => document.querySelector('.pk-ph.cq ' + s);
      if (m.type === 'pass') { const b = q('[data-act=cq-pass]'); if (!b) return false; b.click(); return true; }
      if (m.type === 'bid') { const v = cq.v; if (!v || !q('[data-act=cq-bid]')) return false; draftFor(v); cq.draft.amt = m.amt; if (cq.render) cq.render(); setTimeout(() => { const b = q('[data-act=cq-bid]'); if (b) b.click(); }, 500); return true; }
      if (m.type === 'lay') { const g = q('[data-act=cq-pick][data-c="' + m.c + '"]'); if (!g) return false; g.click(); setTimeout(() => { const b = q('[data-act=cq-lay]'); if (b) b.click(); }, 800); return true; }
      return false;
    }
  };
})();
