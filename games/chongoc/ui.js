/* Chợ Ngọc: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   A lantern-lit night jewel market. One screen, no scrolling.
   Phone:
     top     Phiên n/N, your purse (secret: only you see it), Luật;
     seats   the other merchants: face, name, how many gems they hide, their scrolls; the người rao wears the gavel; in an
             auction their bid (once around: the amount or "bỏ"; sealed: ✓ while hidden, the amount when the envelopes open);
     stage   the auction card (1–2 gems in its window, the type in its medallion: ↻ Một vòng / ✉ Giá kín) with the merchant
             mascot peeking (welcome, scheming, SOLD!); beside it what the moment is about: the bids, the chips to set
             your bid (−1 +1 +5 +10), the envelopes opening (lowest first), the sale stamp, your gems to lay face up;
             under it the three mission scrolls;
     chart   the market and the value chart in one: a row per gem, the gems face up laid left to right, the column they
             reach glowing with its price (0 2 5 9 14 20 along the top), and how many of that gem you hide;
     row     Bỏ in the fixed left slot (it wears the clock: at zero you pass), Trả N on the right (the bid is on the
             button); the wait slot when it is not your move; Bày lên chợ after you buy (pick, then confirm).
   Big screen: the auction stage on the left (big card, mascot, bids), the market chart in the middle, the merchants down
   the right, the scrolls under the chart.
   End: the sell-off. Every stash is turned over and sold colour by colour, the cheapest colour first and the dearest
   last (§5c); the totals tick; then the medals, the richest merchant, the best buy, the worst overpay and the gem that
   soared. The shell routes data-act="cq-…" clicks here. */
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
    const sold = v.stage === 'sold' || v.stage === 'reveal' || v.stage === 'market';
    return '<div class="cq-cardwrap" data-zone="__bank"><div class="cq-card n' + L.gems.length + (sold ? ' sold' : '') + '" data-key="cd' + L.no + (tv ? 't' : '') + '" style="' + (el > 1200 ? 'animation:none' : dl(-el)) + '">' +
      img('card-auction', 'cq-cardimg') + '<span class="cq-win">' + L.gems.map((c, i) => gem(c, 'lot i' + i, ' style="' + (el > 1600 ? 'animation:none' : dl(500 + i * 220 - el)) + '"')).join('') + '</span>' +
      '<span class="cq-medal ' + L.t + '"><b>' + TYPE_IC[L.t] + '</b></span>' + gavel(v) + '</div>' + mascot(v) + '</div>';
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
      const n = v.market[c], fresh = last && last.c === c, ghost = pickC === c && n < v.top;
      const k = ghost ? n + 1 : n;
      const cells = v.chart.map((x, i) => {
        if (i === 0) return '<span class="cq-cell z"></span>';
        if (i <= n) { const nw = fresh && i === last.to; const key = 'mg' + c + i;
          const el = nw ? born('mk' + v.game + '-' + last.no + c + (tv ? 't' : ''), v, v.stageAgo) : 9e9;
          return '<span class="cq-cell on">' + gem(c, nw ? 'drop' : '', ' data-key="' + key + '"' + (nw && el < 1400 ? ' style="' + dl(250 - el) + '"' : '')) + '</span>'; }
        if (ghost && i === n + 1) return '<span class="cq-cell ghost">' + gem(c, 'gh') + '</span>';
        return '<span class="cq-cell"></span>';
      }).join('');
      const val = v.chart[k], pop = fresh ? ' pop' : '';
      const vel = fresh ? born('vp' + v.game + '-' + last.no + (tv ? 't' : ''), v, v.stageAgo) : 9e9;
      return '<div class="cq-crow' + (lot.indexOf(c) >= 0 ? ' lot' : '') + (fresh ? ' fresh' : '') + (ghost ? ' ghosting' : '') + '" data-row="' + c + '">' + gem(c, 'cq-cic') +
        '<span class="cq-cells">' + cells + '<i class="cq-hl' + (fresh ? ' slow' : '') + '" style="--k:' + k + '"></i></span>' +
        '<b class="cq-cv' + pop + '" data-key="cv' + c + val + '"' + (fresh && vel < 1600 ? ' style="' + dl(700 - vel) + '"' : '') + '>' + val + '</b>' +
        (mine ? '<span class="cq-cm' + (mine[c] ? '' : ' none') + '">' + (mine[c] ? '×' + mine[c] : '·') + '</span>' : '') + '</div>';
    }).join('');
    return '<div class="cq-chart' + (tv ? ' tv' : '') + '">' + head + rows + '</div>';
  }

  /* ---------- mission scrolls ---------- */
  const anyGem = (cls) => '<i class="cq-any ' + (cls || '') + '"></i>';
  function scrollFace(m) {
    let g = '', note = '';
    if (m.kind === 'pair') g = gem(m.need[0]) + gem(m.need[0]);
    else if (m.kind === 'trio3') g = m.need.map(c => gem(c)).join('');
    else if (m.kind === 'three') { g = anyGem() + anyGem() + anyGem(); note = 'cùng màu'; }
    else if (m.kind === 'five') g = ['ruby', 'sapphire', 'emerald', 'amethyst', 'topaz'].map(c => gem(c, 'sm')).join('');
    else if (m.kind === 'twopair') { g = anyGem('a') + anyGem('a') + '<i class="cq-gap"></i>' + anyGem('b') + anyGem('b'); note = '2 đôi'; }
    return '<span class="cq-sg k-' + m.kind + '">' + g + '</span>' + (note ? '<small>' + note + '</small>' : '');
  }
  function scrolls(v, tv) {
    return '<div class="cq-miss' + (tv ? ' tv' : '') + '">' + v.missions.map(m => '<span class="cq-scroll' + (m.by ? ' got' : '') + '" data-key="sc' + m.id + (m.by ? 'g' : '') + '" data-sc="' + m.id + '">' + img('scroll', 'cq-scimg') +
      '<span class="cq-scin">' + scrollFace(m) + '</span><b class="cq-bonus">+' + m.bonus + '</b>' + (m.by ? '<span class="cq-scby">' + K().av(m.by, 'xs') + '</span>' : '') + '</span>').join('') + '</div>';
  }

  /* ---------- seats ---------- */
  function seatState(v, p) {
    const st = v.stage;
    if (st === 'turn' || (st === 'sold' && v.sale && !v.sale.bids)) {
      const mv = (st === 'sold' ? v.sale.moves : v.moves).filter(m => m.who === p.name).pop();
      if (mv) return mv.amt == null ? '<em class="cq-bst pass">bỏ</em>' : '<em class="cq-bst amt">' + mv.amt + '</em>';
      if (st === 'turn' && v.turn === p.name) return '<em class="cq-bst think">…</em>';
      return '';
    }
    if (st === 'bid') return p.bid ? '<em class="cq-bst env">✓</em>' : '';
    if (st === 'sold' && v.sale && v.sale.bids) {
      const el = since(v, v.stageAgo), ord = openOrder(v), i = ord.indexOf(p.name);
      if (el < v.doneMs + openStep(v) * (i + 0.6)) return '<em class="cq-bst env">✓</em>';
      return '<em class="cq-bst amt' + (v.sale.who === p.name ? ' win' : '') + '">' + (v.sale.bids[p.name] || 0) + '</em>';
    }
    return '';
  }
  function seat(v, p, tv) {
    const auc = v.auctioneer === p.name && v.phase === 'play', turn = v.stage === 'turn' && v.turn === p.name, win = v.sale && v.sale.who === p.name && (v.stage === 'sold' || v.stage === 'reveal' || v.stage === 'market');
    const scrollsN = p.missions.length;
    return '<div class="cq-seat' + (auc ? ' auc' : '') + (turn ? ' turn' : '') + (win ? ' win' : '') + (p.gone ? ' gone' : '') + (p.name === v.me ? ' me' : '') + '" data-zone="' + esc(p.name) + '" data-key="st-' + esc(p.name) + '">' +
      '<span class="cq-sav">' + K().av(p.name, tv ? 'md' : 'sm') + (auc ? '<i class="cq-sgav">' + img('fx-gavel') + '</i>' : '') + seatState(v, p) + '</span>' +
      '<span class="cq-sinfo"><small>' + esc(p.name) + (p.gone ? ' 🚪' : '') + '</small><b><i class="cq-hid"></i>' + p.gems + (scrollsN ? '<i class="cq-sscr">' + img('scroll') + (scrollsN > 1 ? scrollsN : '') + '</i>' : '') + '</b></span>' +
      (tv && p.name === v.me ? '' : '') + '</div>';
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
      return '<span class="cq-rung' + cls + (n === v.auctioneer ? ' auc' : '') + '">' + K().av(n, 'xs') + '<b>' + (mv ? (mv.amt == null ? 'bỏ' : mv.amt) : live && v.turn === n ? '…' : '') + '</b></span>'; }).join('') + '</div>';
  }
  function side(v, tv) {
    const st = v.stage, L = v.lot, me = meOf(v), A = v.auctioneer;
    const title = L ? '<p class="cq-type ' + L.t + '"><b>' + TYPE_IC[L.t] + ' ' + v.types[L.t] + '</b><span>' + K().av(A, 'xs') + who(v, A) + ' rao</span></p>' : '';
    let mid = '';
    if (st === 'show') mid = '<p class="cq-say big">' + (L.gems.length > 1 ? 'Hai viên!' : 'Một viên') + '</p><p class="cq-sub">' + (L.t === 'sealed' ? 'Ai cũng trả kín một lần' : 'Mỗi người trả một lần, ' + (A === v.me ? 'bạn' : esc(A)) + ' nói cuối') + '</p>';
    else if (st === 'turn') {
      const mine = !tv && v.turn === v.me;
      mid = '<p class="cq-high">' + (v.high ? '<small>Cao nhất</small><b>' + v.high.amt + '</b>' + coin() + '<span>' + who(v, v.high.who) + '</span>' : '<small>Chưa ai trả</small>') + '</p>' + (mine ? chips(v) : ladder(v, v.moves, true));
    } else if (st === 'bid') {
      const mine = !tv && me && v.myBid === null;
      mid = mine ? '<p class="cq-sub">Trả kín: không ai thấy giá của bạn</p>' + chips(v)
        : '<div class="cq-envs">' + v.players.map(p => '<span class="cq-env' + (p.bid ? ' in' : '') + '">' + K().av(p.name, 'xs') + '<i>' + (p.bid ? '✉' : '') + '</i></span>').join('') + '</div><p class="cq-sub">' + v.nBid + '/' + v.players.length + ' đã trả' + (!tv && v.myBid !== null ? ' · bạn trả ' + v.myBid : '') + '</p>';
    } else if (st === 'sold' && v.sale) {
      const s = v.sale, el = since(v, v.stageAgo);
      if (s.bids && el < v.doneMs) mid = '<div class="cq-envs">' + v.players.map(p => '<span class="cq-env in">' + K().av(p.name, 'xs') + '<i>✉</i></span>').join('') + '</div><p class="cq-sub">' + v.players.length + '/' + v.players.length + ' đã trả</p>';
      else {
        const k = 'stp' + s.no, sel = el - soldAt(v);
        const opened = s.bids ? '<div class="cq-opened">' + openOrder(v).map((n, i) => { const t = v.doneMs + i * openStep(v) - el;
          return '<span class="cq-op' + (n === s.who ? ' win' : '') + '" style="' + (t < -500 ? 'animation:none' : dl(t)) + '">' + K().av(n, 'xs') + '<b>' + (s.bids[n] || 0) + '</b></span>'; }).join('') + '</div>' : ladder(v, s.moves, false);
        mid = opened + '<p class="cq-stamp" data-key="' + k + '" data-keep="' + k + '" style="' + (sel > 1200 ? 'animation:none' : dl(-sel)) + '"><b>' + (s.free ? 'Lấy không!' : 'Bán!') + '</b><span>' + K().av(s.who, 'xs') + who(v, s.who) + (s.price ? ' · ' + s.price + ' xu' : '') + '</span>' +
          (s.price ? '<small>' + (s.to ? '→ ' + who(v, s.to) : '→ chợ') + '</small>' : '') + '</p>';
      }
    } else if (st === 'reveal' && v.sale) {
      if (!tv && v.sale.who === v.me) {
        const h = v.myHand || {};
        mid = '<p class="cq-sub">Chọn một viên bày lên chợ</p><div class="cq-picks">' + v.gemKeys.filter(c => h[c]).map(c =>
          '<button class="cq-pickg' + (cq.pick === c ? ' on' : '') + '" data-act="cq-pick" data-c="' + c + '"' + (v.market[c] >= v.top ? ' disabled' : '') + '>' + gem(c) + '<b>×' + h[c] + '</b><small>' + v.chart[v.market[c]] + '→' + v.chart[Math.min(v.top, v.market[c] + 1)] + '</small></button>').join('') + '</div>';
      } else mid = '<p class="cq-say">' + K().av(v.sale.who, 'xs') + '<b>' + who(v, v.sale.who) + '</b></p><p class="cq-sub">chọn một viên bày lên chợ</p>';
    } else if (st === 'market' && v.last) {
      const l = v.last, el = born('mt' + v.game + '-' + l.no + (tv ? 't' : ''), v, v.stageAgo);
      mid = '<p class="cq-laid" style="' + (el > 1200 ? 'animation:none' : dl(-el)) + '">' + gem(l.c) + '<span><b>' + v.gemNames[l.c] + '</b><em>' + v.chart[l.from] + ' → ' + v.chart[l.to] + ' xu</em></span></p><p class="cq-sub">' + who(v, l.who) + ' bày lên chợ</p>';
    }
    return '<div class="cq-side' + (tv ? ' tv' : '') + '">' + title + '<div class="cq-mid st-' + st + '">' + mid + '</div>' + (tv ? '' : scrolls(v, false)) + '</div>';
  }

  /* ---------- the row ---------- */
  function actions(v) {
    const A = K(), me = meOf(v); if (!me || me.gone) return '';
    const st = v.stage, rcv = v.receivedAt || Date.now(), end = rcv + (v.ms || 0);
    const timed = v.ms != null && v.msTotal;
    const clock = lab => timed ? A.tbar(end, v.msTotal, lab) : '';
    const wait = t => '<p class="pk-status pk-wait-row cq-wait"><i></i><span>' + t + '</span></p>';
    const pass = (on, ring) => '<button class="btn ghost cq-pass' + (ring ? ' timed' : '') + '" data-act="cq-pass"' + (on ? '' : ' disabled') + '>' + (ring ? A.ring(end, v.msTotal) : '') + 'Bỏ</button>';
    const slot = '<span class="pk-slot"></span>';
    const row = (l, r, top) => '<div class="pk-turn">' + (top || '') + '<div class="pk-btns cols2 cq-row">' + l + r + '</div></div>';
    const bidBtn = ic => { const d = draftFor(v); return '<button class="btn cq-bid" data-act="cq-bid"' + (d.can ? '' : ' disabled') + '><span class="cq-bic">' + ic + '</span>Trả <b>' + d.amt + '</b></button>'; };
    const waitN = l => l.length === 1 ? esc(l[0]) : l.length + ' người';
    if (st === 'show') return row(pass(false), wait('Phiên ' + v.cardNo + ': ' + who(v, v.auctioneer) + ' rao'));
    if (st === 'turn') {
      if (v.turn === v.me) return row(pass(true, timed), bidBtn('🔨'));
      return row(pass(false), wait('<b>' + esc(v.turn) + '</b> đang trả giá'), clock('Hết giờ: ' + esc(v.turn) + ' bỏ'));
    }
    if (st === 'bid') {
      if (v.myBid === null) return row(pass(true, timed), bidBtn('✉'));
      return row(pass(false), wait('Đã trả kín · chờ ' + waitN(v.players.filter(p => !p.bid && !p.gone).map(p => p.name))), clock('Hết giờ: mở phong bì'));
    }
    if (st === 'sold' && v.sale) return row(pass(false), wait(v.sale.free ? who(v, v.sale.who) + ' lấy không' : who(v, v.sale.who) + ' mua · ' + v.sale.price + ' xu'));
    if (st === 'reveal' && v.sale) {
      if (v.sale.who === v.me) return row(slot, '<button class="btn cq-lay" data-act="cq-lay"' + (cq.pick ? '' : ' disabled') + '>' + (cq.pick ? gem(cq.pick, 'cq-bgem') : '💎 ') + 'Bày lên chợ</button>', clock('Hết giờ: tự bày'));
      return row(slot, wait('<b>' + esc(v.sale.who) + '</b> chọn ngọc bày'), clock('Hết giờ: tự bày'));
    }
    if (st === 'market' && v.last) return row(slot, wait(v.cardNo >= v.cards || v.gemKeys.some(c => v.market[c] >= v.top) ? 'Chợ sắp tan' : 'Phiên ' + (v.cardNo + 1) + ' sắp mở'));
    return '';
  }

  /* ---------- phone ---------- */
  function top(v) {
    return '<div class="cq-top"><span class="cq-no"><small>Phiên</small><b>' + Math.max(1, v.cardNo) + '<em>/' + v.cards + '</em></b></span>' +
      (v.inGame ? '<span class="cq-purse" data-zone="' + esc(v.me) + '" title="Chỉ bạn thấy">' + coin() + '<b data-key="pu' + v.myCoins + '">' + v.myCoins + '</b><small>xu</small><i class="cq-lock" aria-label="kín">🔒</i></span>' : '') +
      '<i class="fab-spot cq-fabspot" aria-hidden="true"></i><button class="pk-guide-btn cq-guide" data-act="cq-guide">Luật</button></div>';
  }
  function phone(v, ctx) {
    cq.render = ctx.render; cq.ctx = ctx; cq.v = v;
    if (v.phase === 'over') return '<section class="pk-ph cq over">' + endHTML(v, false) + '</section>';
    if (v.stage !== 'reveal' || !v.sale || v.sale.who !== v.me || !(v.myHand || {})[cq.pick]) cq.pick = null;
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
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="cq-tv over"><div class="cq-tvbg"></div>' + endHTML(v, true) + '</main>';
    clearTimeout(cq.tbt);
    if (v.stage === 'sold' && v.sale) { const el = since(v, v.stageAgo), ts = [v.sale.bids ? v.doneMs : 0, soldAt(v)].map(t => t - el).filter(t => t > 0);
      if (ts.length) cq.tbt = setTimeout(() => { if (cq.rerender) cq.rerender(); }, Math.min(...ts) + 30); }
    const lab = { bid: 'Hết giờ: mở phong bì', turn: 'Hết giờ: ' + esc(v.turn || '') + ' bỏ', reveal: 'Hết giờ: tự bày' }[v.stage];
    const clock = lab && v.ms != null && v.msTotal ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, lab) : '';
    return '<main class="cq-tv st-' + v.stage + '"><div class="cq-tvbg"></div>' +
      '<section class="cq-tstage"><p class="cq-tno">Phiên <b>' + Math.max(1, v.cardNo) + '</b>/' + v.cards + '</p>' + card(v, true) + side(v, true) + '<div class="cq-tclock">' + clock + '</div></section>' +
      '<section class="cq-tmid">' + chart(v, true) + scrolls(v, true) + '</section>' +
      '<aside class="cq-tcol"><h3>Thương lái</h3>' + v.players.map(p => seat(v, p, true)).join('') + '</aside></main>';
  }

  /* ---------- the end: the sell-off ---------- */
  function story(v) {
    const end = c => v.chart[v.market[c]];
    const start = c => v.chart[(v.startMarket || {})[c] || 0];
    const sold = v.sales.filter(s => s.price > 0 || true).map(s => Object.assign({}, s, { worth: s.gems.reduce((a, c) => a + end(c), 0) }));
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
    const sub = { top: 'Một màu đủ 5 viên trên chợ', deck: 'Hết phiên, chợ tan', bag: 'Hết ngọc trong túi', host: 'Chủ phòng đóng chợ sớm', empty: 'Chợ vắng người' }[v.why] || '';
    const head = '<div class="cq-endhead"><span class="cq-endart"><i class="cq-rays" aria-hidden="true"></i>' + img('merchant-sold') + '</span>' +
      '<div class="cq-endt"><h2>' + (v.why === 'host' ? 'Chợ đóng sớm' : title) + '</h2><p>' + sub + '</p></div>' + (tv ? '' : '<i class="fab-spot end-ok cq-endfab" aria-hidden="true"></i>') + '</div>';
    const hcols = order.map((c, k) => '<span class="cq-shc" style="' + dl(T0 + k * STEP - el) + '">' + gem(c) + '<b>' + val(c) + '</b></span>').join('');
    const MED = ['🥇', '🥈', '🥉'];
    const rows = v.players.map(p => {
      const h = p.hand || {}; let run = p.coins || 0;
      const tots = ['<i class="cq-tot" style="' + totAnim(0, T0, -el) + '">' + run + '</i>'];
      const cells = order.map((c, k) => { const n = h[c] || 0, add = n * val(c); run += add; const t = T0 + k * STEP;
        tots.push('<i class="cq-tot' + (k === order.length - 1 ? ' last' : '') + '" style="' + totAnim(t + 350, k === order.length - 1 ? null : t + STEP + 350, -el) + '">' + run + '</i>');
        return '<span class="cq-sc' + (n ? '' : ' none') + (add ? ' add' : '') + '" style="' + dl(t - el) + '">' + (n ? '<i>×' + n + '</i><b>' + (add ? '+' + add : '0') + '</b>' : '·') + '</span>'; }).join('');
      return '<div class="cq-srow' + (p.name === v.me ? ' me' : '') + (W.indexOf(p.name) >= 0 ? ' first' : '') + '" style="--rk:' + dlv(RANK - el) + '"><span class="cq-sn">' + K().av(p.name, tv ? 'sm' : 'xs') + '<b>' + esc(p.name) + '</b></span>' +
        '<span class="cq-scn">' + (p.coins || 0) + '</span>' + cells + '<span class="cq-st">' + tots.join('') + '</span><span class="cq-pl" style="' + dl(RANK - el) + '">' + (MED[p.place - 1] || p.place) + '</span></div>';
    }).join('');
    const sell = '<section class="cq-sell"><div class="cq-srow head"><span class="cq-sn"></span><span class="cq-scn">' + coin() + '</span>' + hcols + '<span class="cq-st">Tổng</span><span class="cq-pl"></span></div>' + rows + '</section>';
    const hl = [];
    const gemsOf = s => s.gems.map(c => gem(c, 'cq-hg')).join('');
    if (st.best) hl.push('<li class="good"><span class="cq-hk">Món hời nhất</span>' + K().av(st.best.who, 'xs') + '<span class="cq-hx"><b>' + esc(st.best.who) + '</b> mua ' + gemsOf(st.best) + ' giá ' + st.best.price + '</span><em>đáng ' + st.best.worth + '</em></li>');
    if (st.over) hl.push('<li class="bad"><span class="cq-hk">Hớ nặng nhất</span>' + K().av(st.over.who, 'xs') + '<span class="cq-hx"><b>' + esc(st.over.who) + '</b> mua ' + gemsOf(st.over) + ' giá ' + st.over.price + '</span><em>chỉ đáng ' + st.over.worth + '</em></li>');
    if (st.soar) hl.push('<li class="soar"><span class="cq-hk">Ngọc lên giá</span>' + gem(st.soar, 'cq-hg big') + '<span class="cq-hx"><b>' + v.gemNames[st.soar] + '</b> ' + v.market[st.soar] + ' viên trên chợ</span><em>' + st.soarFrom + ' → ' + st.soarTo + '</em></li>');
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
    const chartEx = '<div class="cq-rchart"><span><small>Trên chợ</small>' + [0, 1, 2, 3, 4, 5].map(n => '<b>' + n + '</b>').join('') + '</span><span><small>Giá</small>' + [0, 2, 5, 9, 14, 20].map(n => '<b>' + n + '</b>').join('') + '</span></div>';
    return '<div class="pk-rules cq-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Chợ Ngọc</b>. 3–5 thương lái. Năm loại ngọc, mỗi loại 6 viên. Ai cũng giữ kín vài viên ngọc và <b>20 xu</b> (cũng kín).</p>' +
      '<div class="cq-rgems">' + ['ruby', 'sapphire', 'emerald', 'amethyst', 'topaz'].map(c => gem(c)).join('') + '</div>' +
      '<p><b>Giá ngọc:</b> màu nào càng nhiều viên bày trên chợ thì càng đắt khi chợ tan. Bảng giá chung cho mọi màu:</p>' + chartEx +
      '<p><b>Mỗi phiên</b> một người rao (theo vòng ghế) lật thẻ có 1–2 viên:</p>' +
      '<p><b>↻ Một vòng:</b> từ người bên trái người rao, mỗi người trả cao hơn hoặc bỏ, một lần; người rao nói cuối. Người mua trả xu cho người rao (người rao tự mua thì trả cho chợ).</p>' +
      '<p><b>✉ Giá kín:</b> ai cũng trả kín một lần, mở cùng lúc. Cao nhất mua, trả cho chợ. Bằng nhau thì người rao, rồi theo vòng.</p>' +
      '<p>Không ai trả: người rao lấy không.</p>' +
      '<p><b>Bày ngọc:</b> người mua lấy ngọc, rồi chọn <b>một viên của mình</b> bày lên chợ: màu đó lên giá một nấc. Bày màu mình giữ nhiều thì giàu, nhưng cả bàn sẽ đoán ra.</p>' +
      '<p><b>Cuộn giấy:</b> ai đầu tiên giữ đủ bộ ngọc trên cuộn được thưởng xu ngay.</p>' +
      '<p><b>Chợ tan</b> khi hết thẻ (ai cũng rao bằng nhau) hoặc một màu đủ 5 viên trên chợ. Mọi viên ngọc được bán theo bảng giá. Xu nhiều nhất thắng.</p></div>';
  }
  function phoneModal() {
    if (cq.guide) return '<div class="modal-bg" data-act="cq-guide"><div class="modal cq-modal"><div class="cq-mscroll"><h3>💍 Chợ Ngọc</h3>' + rules() + '</div><button class="btn ghost cq-close" data-act="cq-guide">Đóng</button></div></div>';
    return '';
  }
  function lobbyOptsHTML(v, attr) {
    const o = v.cqOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o), n = (v.claims || []).length;
    const laps = { 3: 4, 4: 3, 5: 3 }[n];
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
  // something flies from one spot to another (coins to the seller, gems to the buyer, a scroll to its claimer)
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
          A.sfx('thump', 0.9); at(90, () => A.sfx(e.free ? 'knock' : 'chipsWin', 0.6));
          if (CT) { CT.slam(base + ' .cq-card', big ? 2 : 1); if (big && (tv || !quiet)) CT.shake(1, false); }
          buzz(mine ? [80, 40, 80] : [40]);
          const card = document.querySelector(base + ' .cq-cardwrap'), buyer = z(e.who), seller = e.to ? z(e.to) : card;
          if (e.price) { const n = Math.min(10, Math.max(2, Math.ceil(e.price / 2))); for (let i = 0; i < n; i++) fly(buyer, seller, img('coin-gold'), 'coin', 250 + i * 70); at(600, () => { if (loud || e.to === v.me || mine) A.sfx('coin', 0.7); }); }
          e.gems.forEach((c, i) => fly(card, buyer, gem(c), 'gemf', 700 + i * 160));
          if (mine) at(900, () => A.sfx('lift', 0.6));
          (e.claimed || []).forEach((m, i) => at(1300 + i * v.scrollMs, () => {
            const sc = document.querySelector(base + ' [data-sc="' + m.id + '"]');
            fly(sc, buyer, img('scroll'), 'scrollf', 0, tv ? 90 : 56); A.sfx('give', 0.7); at(500, () => A.sfx('coin', 0.8));
            at(650, () => pop(buyer, '<b>+' + m.bonus + '</b><small>cuộn giấy</small>', 'bonus')); if (!tv && e.who === v.me && CT) at(700, () => CT.confetti(40));
          }));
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
        if (e.to >= 5) at(900, () => { A.sfx('crackers', 0.6); if (CT) CT.confetti(tv ? 80 : 30); });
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
    if (a === 'cq-pick') { cq.pick = cq.pick === el.dataset.c ? null : el.dataset.c; K().sfx('tick', 0.5); ctx.render(); return; }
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
