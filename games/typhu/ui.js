/* Tỷ Phú: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   A night street in the old quarter; the board is a trip up Việt Nam, Cà Mau to Sài Gòn.
   Phone (one screen, no scrolling):
     strip  every player: token, name, cash (👑 on the richest, 🚔 in the đồn, grey when phá sản), the turn glows;
     board  the square ring of 32 spaces as big as the phone allows (stretched to the full width, taller than wide on tall
            phones). Streets show their colour band, name and price; once bought, the owner's token and colour, and
            the nhà / khách sạn on it. The hũ (pot) sits on the Cà phê corner.
     centre the moment: whose turn and the dice cup; the street card (rent ladder) while someone decides, where you tap
            the level to buy or build to (pick, then the button confirms, NAM-NGU §5a); the rent hit, the card drawn,
            the đồn, the hũ, a phá sản. The round chip and Luật sit on top.
     row    🎲 Gieo xúc xắc / Bỏ qua + Mua / Thôi + Xây / Thôi + Mua lại / Nộp 50 + Gieo đôi, the clock on the default;
            the dashed wait slot when it is not your turn.
   Big screen: the same board big in the middle of the night street, the players down both sides, the same moments.
   End: the winner's token on rays, the final ranking by net worth (rolls in from the bottom), a chart of every round,
   the highlights (biggest rent, take-overs, the street that earned most, the biggest hũ). data-act="tp-…" lands here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const G = () => window.TyPhu;
  const ART = 'art/typhu/', AV = '?v=1';
  const img = (n, cls, extra) => '<img class="' + (cls || '') + '" src="' + ART + n + '.webp' + AV + '" alt=""' + (extra || '') + ' draggable="false">';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const fmt = n => (n < 0 ? '−' : '') + String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const GC = ['#8d5524', '#4fb6e6', '#e2559a', '#f08a24', '#d7263d', '#f2c218', '#24a159', '#2a5bd7'];
  const tp = { guide: false, seen: 0, born: {}, render: null, rerender: null, sel: null, selKey: '', rollT: 0, ctx: null, endMore: false };
  const T = () => G() || { ROLL_MS: 1000, STEP_MS: 170, LAND_MS: 360, CARD_MS: 2700, BOARD: [], GROUPS: [] };
  // the clock the drawing reads (the shots harness can stop it: window.__tpNow)
  const clock = () => window.__tpNow || Date.now();
  const since = (v, ago) => clock() - ((v.receivedAt || Date.now()) - (ago || 0));
  // how long ago a moment began, frozen at the first render that drew it (later renders emit the same delay)
  const born = (key, v, ago) => { const b = tp.born; if (!(key in b)) { b[key] = Math.max(0, since(v, ago)); const ks = Object.keys(b); if (ks.length > 80) delete b[ks[0]]; } return b[key]; };
  // an ago from the view, moved on by the time since it arrived (redraws between messages see the clock run)
  const live = (v, a) => (a == null ? a : a + clock() - (v.receivedAt || Date.now()));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const meOf = v => v.players.find(p => p.name === v.me);
  const pOf = (v, n) => v.players.find(p => p.name === n) || {};
  const who = (v, n) => (n === v.me ? 'Bạn' : esc(n));
  const tok = (v, n, cls) => { const p = pOf(v, n); return '<span class="tp-tk ' + (cls || '') + '" style="--o:' + (p.color || '#888') + '">' + img('token-' + (p.token || 'xichlo')) + '</span>'; };

  /* ---------- geometry: a 9 × 9 ring, the corners 1.45 × a space ---------- */
  const CF = 1.45, U = 7 + 2 * CF;
  const cs = c => (c === 0 ? 0 : c === 8 ? CF + 7 : CF + c - 1), cw = c => (c === 0 || c === 8 ? CF : 1);
  function cellOf(i) {
    if (i === 0) return [8, 8]; if (i < 8) return [8 - i, 8]; if (i === 8) return [0, 8]; if (i < 16) return [0, 16 - i];
    if (i === 16) return [0, 0]; if (i < 24) return [i - 16, 0]; if (i === 24) return [8, 0]; return [8, i - 24];
  }
  const sideOf = i => (i % 8 === 0 ? 'c' : i < 8 ? 'b' : i < 16 ? 'l' : i < 24 ? 't' : 'r');
  // a space's centre and size, in % of the board
  function box(i) { const [c, r] = cellOf(i); return { x: (cs(c) + cw(c) / 2) / U * 100, y: (cs(r) + cw(r) / 2) / U * 100, w: cw(c) / U * 100, h: cw(r) / U * 100 }; }
  // where the k-th of n tokens on one space stands (fractions of the space), nudged off the band towards the outer edge
  const SPOTS = { 1: [[0, 0]], 2: [[-.2, -.1], [.2, .1]], 3: [[-.24, -.16], [.24, -.16], [0, .2]], 4: [[-.22, -.2], [.22, -.2], [-.22, .2], [.22, .2]],
    5: [[-.28, -.2], [0, -.2], [.28, -.2], [-.15, .2], [.15, .2]], 6: [[-.28, -.2], [0, -.2], [.28, -.2], [-.28, .2], [0, .2], [.28, .2]] };
  function spot(i, k, n) { const b = box(i), o = (SPOTS[Math.min(n, 6)] || SPOTS[1])[Math.min(k, 5)]; return [b.x + o[0] * b.w, b.y + o[1] * b.h]; }

  /* ---------- the board ---------- */
  const B = () => T().BOARD;
  const groupName = g => (T().GROUPS[g] || [])[1] || '';
  const houses = l => (l >= 4 ? '<span class="tp-hs ks">' + img('hotel') + '</span>' : l ? '<span class="tp-hs n' + l + '">' + Array.from({ length: l }, () => img('house')).join('') + '</span>' : '');
  // the space being decided on / just landed on glows
  function hotSpace(v) {
    if (v.dec) return v.dec.pos;
    if (v.note && v.note.pos != null && v.beat) return v.note.pos;
    if ((v.beat === 'move' || v.beat === 'card') && v.last && live(v, v.last.ago) >= 0) return v.last.to;
    return null;
  }
  function space(v, i, hot) {
    const b = B()[i], [c, r] = cellOf(i), sd = sideOf(i), area = 'grid-area:' + (r + 1) + '/' + (c + 1);
    let inner = '', cls = 'tp-sp s-' + sd + ' k-' + b.k + (hot === i ? ' hot' : ''), st = '';
    if (b.k === 'street') {
      const o = v.streets[i], p = o ? pOf(v, o.o) : null;
      if (o) { cls += ' own' + (o.set ? ' set' : ''); st = ';--o:' + p.color; }
      inner = '<i class="tp-band" style="--g:' + GC[b.g] + '"></i><b class="tp-nm">' + esc(b.name) + '</b>' +
        (o ? '<span class="tp-ow">' + houses(o.l) + '<i class="tp-od">' + img('token-' + p.token) + '</i></span>' : '<em class="tp-pr">' + b.price + '</em>');
    } else if (b.k === 'chance' || b.k === 'lixi') {
      inner = img(b.k === 'chance' ? 'card-chance' : 'card-lixi', 'tp-ci') + '<b class="tp-nm">' + b.name + '</b>';
    } else if (b.k === 'tax') {
      inner = img('money', 'tp-ci tp-tax') + '<b class="tp-nm">Thuế</b><em class="tp-pr">' + b.amt + '</em>';
    } else {
      const art = { go: 'corner-go', jail: 'corner-jail', park: 'corner-parking', gojail: 'corner-gotojail' }[b.k];
      inner = img(art, 'tp-cart') + '<b class="tp-cnm">' + (b.k === 'jail' ? 'Đồn' : b.name) + '</b>' +
        (b.k === 'park' ? '<span class="tp-pot' + (v.pot ? '' : ' empty') + '">' + img('pouch') + '<b>' + fmt(v.pot) + '</b></span>' : '') +
        (b.k === 'go' ? '<em class="tp-go">+200</em>' : '');
    }
    return '<div class="' + cls + '" style="' + area + st + '" data-sp="' + i + '">' + inner + '</div>';
  }
  // where each token is drawn: during the roll the mover still stands where it was
  const posOf = (v, p) => (v.last && v.last.who === p.name && live(v, v.last.ago) < 0 ? v.last.from : p.pos);
  function tokens(v) {
    const at = {}; v.players.forEach(p => { if (p.out) return; const i = posOf(v, p); (at[i] = at[i] || []).push(p); });
    let h = '';
    v.players.forEach(p => {
      if (p.out) return;
      const i = posOf(v, p), list = at[i], k = list.indexOf(p), xy = spot(i, k, list.length);
      h += '<span class="tp-tok' + (p.name === v.cur && v.phase === 'play' ? ' turn' : '') + (p.jail && i === 8 ? ' jailed' : '') + '" data-key="tk-' + esc(p.name) + '" data-tk="' + esc(p.name) + '" style="left:' + xy[0].toFixed(2) + '%;top:' + xy[1].toFixed(2) + '%;--o:' + p.color + '">' + img('token-' + p.token) + '</span>';
    });
    return '<div class="tp-toks">' + h + '</div>';
  }
  function board(v, tv) {
    const hot = hotSpace(v);
    let h = '';
    for (let i = 0; i < 32; i++) h += space(v, i, hot);
    return '<div class="tp-board' + (tv ? ' tv' : '') + '">' + h + '<div class="tp-mid">' + mid(v, tv) + '</div>' + tokens(v) + '</div>';
  }

  /* ---------- dice ---------- */
  const PIPS = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  const die = (d, cls, style) => '<span class="tp-die ' + (cls || '') + '"' + (style || '') + '>' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => '<i' + (PIPS[d].indexOf(k) >= 0 ? ' class="on"' : '') + '></i>').join('') + '</span>';
  const rolling = v => v.rollAgo != null && live(v, v.rollAgo) < T().ROLL_MS;
  function diceHTML(v, tv) {
    const ds = v.dice || v.prev;
    if (!ds) return '<span class="tp-dice none"></span>';
    const ro = v.dice && rolling(v), k = 'd' + v.turnNo + '-' + v.dbl + (v.jailRoll ? 'j' : '') + (v.dice ? '' : 'p') + (tv ? 't' : '');
    return '<span class="tp-dice' + (ro ? ' roll' : '') + (!v.dice ? ' prev' : '') + (v.dice && v.dice[0] === v.dice[1] && !ro ? ' dbl' : '') + '" data-key="' + k + '">' +
      ds.map((d, j) => die(d, 'j' + j, ro ? ' style="animation-delay:-' + Math.round(live(v, v.rollAgo)) + 'ms"' : '')).join('') + '</span>';
  }

  /* ---------- the street card (the rent ladder) ---------- */
  const lvIcon = l => (l ? houses(l) : '<span class="tp-hs tp-land">Đất</span>');
  const costAt = (d, l) => (d.k === 'take' ? d.cost : d.k === 'buy' ? d.base + l * d.hc : (l - d.from) * d.hc);
  function streetCard(v, i, o) {
    o = o || {};
    const b = B()[i], d = o.dec, own = v.streets[i], set = own ? own.set : false, mine = !!o.pick;
    const cur = own ? own.l : -1, me = meOf(v) || {};
    const rows = b.rent.map((r, l) => {
      let cls = 'tp-lv l' + l, act = '';
      if (l === cur && !(d && d.k === 'buy')) cls += ' cur';
      if (d && (d.k === 'buy' || d.k === 'build')) {
        const ok = l >= d.min && l <= d.max;
        if (!ok) cls += ' off';
        else if (mine) { const can = (me.cash || 0) >= costAt(d, l); cls += can ? ' can' : ' poor'; if (can) act = ' data-act="tp-lv" data-l="' + l + '"'; }
        if (ok && o.sel === l) cls += ' sel';
      }
      if (o.hitL === l) cls += ' hit';
      return '<li class="' + cls + '"' + act + '><span class="tp-li">' + lvIcon(l) + '</span><b>' + fmt(set ? r * 2 : r) + '</b></li>';
    }).join('');
    const ownTag = own ? '<span class="tp-cown">' + tok(v, own.o, 'xs') + '<b>' + who(v, own.o) + '</b>' + (set ? '<em>×2</em>' : '') + '</span>' : '<span class="tp-cown price">Giá <b>' + b.price + '</b> · nhà <b>' + T().GROUPS[b.g][2] + '</b></span>';
    return '<div class="tp-card' + (o.cls ? ' ' + o.cls : '') + '" style="--g:' + GC[b.g] + '">' + img('card-property', 'tp-cbg') +
      '<div class="tp-cband"><b>' + esc(b.name) + '</b><small>' + groupName(b.g) + '</small></div>' +
      '<div class="tp-cbody">' + ownTag + '<ul class="tp-lad">' + rows + '</ul>' + (o.foot || '') + '</div></div>';
  }

  /* ---------- the centre: the moment ---------- */
  function mid(v, tv) {
    const top = '<div class="tp-mtop"><span class="tp-rnd' + (v.round === v.rounds && !v.unlimited ? ' last' : '') + '"><small>Vòng</small><b>' + v.round + '</b>' + (v.unlimited ? '' : '<em>/' + v.rounds + '</em>') + '</span>' +
      (tv ? '' : '<button class="pk-guide-btn tp-guide" data-act="tp-guide">Luật</button>') + '</div>';
    return top + '<div class="tp-plate">' + plate(v, tv) + '</div><div class="tp-mbot">' + diceHTML(v, tv) + (tv ? '' : '<i class="fab-spot tp-fab" aria-hidden="true"></i>') + '</div>';
  }
  function plate(v, tv) {
    const T2 = tv ? 't' : '', n = v.note, st = v.stage, bt = v.beat;
    // a decision: the street card
    if (st === 'buy' || st === 'build' || st === 'take') {
      const d = v.dec, mine = v.myTurn && !tv;
      if (mine) syncSel(v);
      const sel = mine ? tp.sel : null;
      const foot = d.k === 'take' ? '<p class="tp-cfoot take"><span>Mua lại</span><b>' + fmt(d.cost) + '</b></p>'
        : '<p class="tp-cfoot"><span>' + (d.k === 'buy' ? 'Trả' : 'Xây') + '</span><b>' + fmt(costAt(d, sel != null ? sel : d.min)) + '</b></p>';
      const head = mine ? '' : '<p class="tp-who">' + tok(v, v.cur, 'xs') + '<b>' + esc(v.cur) + '</b>&nbsp;' + (d.k === 'buy' ? 'tính mua' : d.k === 'build' ? 'tính xây' : 'tính mua lại') + '</p>';
      return '<div class="tp-mo tp-dec k-' + d.k + (mine ? ' mine' : '') + '" data-key="dec' + v.turnNo + '-' + d.pos + d.k + T2 + '">' + head +
        streetCard(v, d.pos, { dec: d, pick: mine, sel, hitL: d.k === 'take' ? d.min : null, foot: mine || d.k === 'take' ? foot : '' }) + '</div>';
    }
    if (bt === 'card' || (v.card && !n && (bt === 'after' || bt === 'move' || bt === 'bkside'))) return cardPlate(v, tv);
    if (n && bt) {
      const key = 'n' + n.k + v.turnNo + '-' + (n.pos != null ? n.pos : '') + esc(n.who || '') + T2, el = born(key, v, n.ago);
      const wrap = (cls, h) => '<div class="tp-mo tp-note ' + cls + '" data-key="' + key + '" style="--el:-' + Math.round(el) + 'ms">' + h + '</div>';
      const by = n2 => '<p class="tp-sub">' + tok(v, n2, 'xs') + '<span>' + who(v, n2) + '</span></p>';
      if (n.k === 'rent') {
        const big = n.amt >= 400;
        return wrap('rent' + (big ? ' big' : ''), streetCard(v, n.pos, { hitL: n.lvl, cls: 'sm' }) +
          '<div class="tp-pay">' + img(big ? 'banker-shocked' : 'banker-count', 'tp-bank') + '<p class="tp-flow">' + tok(v, n.who, 'sm') + '<i>➜</i>' + tok(v, n.to, 'sm') + '</p>' +
          '<p class="tp-amt neg">' + fmt(-n.amt) + '</p>' + (n.set ? '<p class="tp-tag">đủ bộ ×2</p>' : '') + (n.sold ? '<p class="tp-tag grey">bán bớt</p>' : '') + '</div>');
      }
      if (n.k === 'buy' || n.k === 'build' || n.k === 'take') {
        const lab = n.k === 'buy' ? 'Đã mua' : n.k === 'take' ? 'Mua lại!' : n.lvl >= 4 ? 'Khách sạn!' : n.free ? 'Xây giúp!' : 'Đã xây';
        return wrap(n.k + (n.set ? ' set' : ''), streetCard(v, n.pos, { hitL: (v.streets[n.pos] || {}).l, cls: 'sm' }) +
          '<div class="tp-pay">' + img('fx-buy', 'tp-stamp') + '<p class="tp-big">' + lab + '</p>' + by(n.who) + (n.cost ? '<p class="tp-amt neg sm">' + fmt(-n.cost) + '</p>' : '') + (n.set ? '<p class="tp-tag">Đủ bộ!</p>' : '') + '</div>');
      }
      if (n.k === 'tax') return wrap('tax', img('money', 'tp-nart') + '<div class="tp-ntx"><p class="tp-big">Thuế</p><p class="tp-amt neg">' + fmt(-n.amt) + '</p><p class="tp-sub">vào hũ cà phê</p></div>');
      if (n.k === 'pot') return wrap('pot' + (n.amt ? '' : ' empty'), img('corner-parking', 'tp-nart') + '<div class="tp-ntx">' + (n.amt ? '<p class="tp-big">Ôm hũ!</p><p class="tp-amt pos">+' + fmt(n.amt) + '</p>' : '<p class="tp-big">Cà phê</p><p class="tp-sub">hũ đang trống</p>') + by(n.who) + '</div>');
      if (n.k === 'jail') return wrap('jail', img('corner-gotojail', 'tp-nart') + '<div class="tp-ntx"><p class="tp-big">Vào đồn!</p>' + by(n.who) + '<p class="tp-sub">' + (n.why === 'dbl' ? 'đổ đôi 3 lần' : n.why === 'card' ? 'CSGT thổi còi' : 'ô Vào đồn') + '</p></div>');
      if (n.k === 'stay') return wrap('stay', img('corner-jail', 'tp-nart') + '<div class="tp-ntx"><p class="tp-big">Chưa ra</p>' + by(n.who) + '<p class="tp-sub">lần ' + (n.tries + 1) + '/3</p></div>');
      if (n.k === 'free') return wrap('free', img('corner-jail', 'tp-nart') + '<div class="tp-ntx"><p class="tp-big">Ra đồn!</p>' + by(n.who) + '<p class="tp-sub">' + (n.how === 'dbl' ? 'ra đôi' : 'nộp ' + fmt(n.amt)) + '</p></div>');
      if (n.k === 'nocash') return wrap('nocash', streetCard(v, n.pos, { cls: 'sm' }) + '<div class="tp-pay">' + img('banker-shocked', 'tp-bank') + '<p class="tp-big">Thiếu tiền</p>' + by(n.who) + '</div>');
      if (n.k === 'bk') return wrap('bk', img('fx-bankrupt', 'tp-nart bk') + '<div class="tp-ntx"><p class="tp-big">Phá sản!</p>' + by(n.who) + (n.to ? '<p class="tp-sub">nợ ' + (n.to === v.me ? 'bạn' : esc(n.to)) + '</p>' : '') + '</div>');
    }
    return idle(v, tv, bt === 'move' && v.dice && !rolling(v));
  }
  // whose turn: their token big; on your turn the dice cup to tap
  function idle(v, tv, run) {
    const c = pOf(v, v.cur), mine = v.myTurn && !tv, canRoll = mine && v.stage === 'roll';
    const ro = rolling(v), T2 = tv ? 't' : '';
    let line;
    if (ro) line = '<b>' + who(v, v.cur) + '</b> đang gieo';
    else if (run) line = (v.dice[0] === v.dice[1] && !v.jailRoll ? '<b class="tp-dbl">Đôi!</b> ' : '') + 'Đi <b>' + (v.dice[0] + v.dice[1]) + '</b> ô';
    else if (v.stage === 'jail') line = mine ? 'Bạn đang ở đồn' : '<b>' + esc(v.cur) + '</b> đang ở đồn';
    else if (v.stage === 'roll' && v.prev) line = '<b class="tp-dbl">Đổ đôi!</b> ' + (mine ? 'Gieo tiếp' : esc(v.cur) + ' gieo tiếp');
    else line = mine ? '<b>Tới lượt bạn</b>' : 'Lượt của <b>' + esc(v.cur) + '</b>';
    const art = v.stage === 'jail' ? img('corner-jail', 'tp-iart') : '<span class="tp-itok" style="--o:' + c.color + '">' + img('token-' + c.token) + '</span>';
    const cup = canRoll ? '<button class="tp-cup live" data-act="tp-roll" aria-label="Gieo xúc xắc">' + img('dice-cup') + '</button>' : ro ? '<span class="tp-cup tp-shk" style="animation-delay:-' + Math.round(live(v, v.rollAgo)) + 'ms">' + img('dice-cup') + '</span>' : '';
    return '<div class="tp-mo tp-idle' + (canRoll ? ' mine' : '') + '" data-key="idle' + v.turnNo + T2 + '">' + (cup || art) + '<p class="tp-line">' + line + '</p></div>';
  }
  // the card drawn: its back flips to the cream face with the text
  function cardPlate(v, tv) {
    const c = v.card, key = 'cd' + v.turnNo + c.id + (tv ? 't' : ''), el = born(key, v, c.ago);
    const good = c.fx === 'money' || c.fx === 'each' ? c.amt > 0 : c.fx === 'house' ? true : c.fx === 'jail' || c.fx === 'repair' ? false : null;
    const amt = c.fx === 'money' ? (c.amt > 0 ? '+' : '') + fmt(c.amt) : c.fx === 'each' ? (c.amt > 0 ? '+' : '−') + fmt(Math.abs(c.amt)) + '<small>' + (c.amt > 0 ? 'từ mỗi người' : 'cho mỗi người') + '</small>' : '';
    return '<div class="tp-mo tp-cardmo" data-key="' + key + '" style="--el:-' + Math.round(el) + 'ms"><div class="tp-flip ' + c.deck + '">' +
      '<div class="tp-fb">' + img(c.deck === 'chance' ? 'card-chance' : 'card-lixi') + '</div>' +
      '<div class="tp-ff"><small>' + (c.deck === 'chance' ? 'Cơ hội' : 'Lì xì') + '</small><p>' + esc(c.text) + '</p>' + (amt ? '<b class="' + (good ? 'pos' : 'neg') + '">' + amt + '</b>' : '') + '</div></div>' +
      '<p class="tp-sub">' + tok(v, c.who, 'xs') + '<span>' + who(v, c.who) + '</span></p></div>';
  }
  // the level picked on the card: the clock's choice first (your tap moves it)
  function syncSel(v) {
    const d = v.dec, key = v.turnNo + ':' + d.k + ':' + d.pos;
    if (tp.selKey !== key) { tp.selKey = key; tp.sel = v.hintL != null && v.hint !== 'pass' ? v.hintL : d.min; }
    const me = meOf(v) || {};
    if (tp.sel < d.min || tp.sel > d.max) tp.sel = d.min;
    while (tp.sel > d.min && costAt(d, tp.sel) > me.cash) tp.sel--;
  }

  /* ---------- the players strip ---------- */
  function strip(v, tv, list) {
    const lead = v.players.filter(p => !p.out).sort((a, b) => b.worth - a.worth)[0];
    list = list || v.players;
    return '<div class="tp-pls' + (tv ? ' tv' : '') + ' n' + list.length + '">' + list.map(p => {
      const turn = v.phase === 'play' && p.name === v.cur;
      const crown = lead && p.name === lead.name && v.turnNo > 1 && !p.out ? '<i class="tp-crown" aria-label="giàu nhất">👑</i>' : '';
      return '<div class="tp-pl' + (turn ? ' turn' : '') + (p.name === v.me ? ' me' : '') + (p.out ? ' out' : '') + '" data-pn="' + esc(p.name) + '" style="--o:' + p.color + '">' +
        '<span class="tp-pt">' + img('token-' + p.token) + (p.jail ? '<i class="tp-jb">🚔</i>' : '') + crown + '</span>' +
        '<span class="tp-pi"><small>' + esc(p.name) + '</small><b>' + (p.out ? 'phá sản' : fmt(p.cash)) + '</b>' +
        (tv && !p.out ? '<em>' + p.streets + ' đất · tài sản ' + fmt(p.worth) + '</em>' : '') + '</span></div>';
    }).join('') + '</div>';
  }

  /* ---------- the row ---------- */
  function actions(v) {
    const A = K(), me = meOf(v);
    const end = (v.receivedAt || Date.now()) + (v.ms || 0), timed = v.ms != null && v.msTotal;
    const ring = on => (on && timed ? A.ring(end, v.msTotal) : '');
    const wait = (n, t) => '<div class="pk-turn">' + (timed ? A.tbar(end, v.msTotal, clockWord(v)) : '') + '<div class="pk-btns cols1"><div class="pk-wait-row tp-wait">' + (n ? tok(v, n, 'sm') : '') + '<span>' + t + '</span></div></div></div>';
    const row2 = (l, r) => '<div class="pk-turn"><div class="pk-btns cols2 tp-row">' + l + r + '</div></div>';
    const btn = (act, label, cls, on, extra) => '<button class="btn' + (on && timed ? ' timed' : '') + (cls ? ' ' + cls : '') + '" data-act="' + act + '"' + (extra || '') + '>' + ring(on) + label + '</button>';
    if (!me || me.out) return v.cur ? wait(v.cur, (me && me.out ? 'Bạn đã phá sản · ' : 'Bạn đang xem · ') + 'lượt của <b>' + esc(v.cur) + '</b>') : '';
    const c = '<b>' + esc(v.cur) + '</b>';
    if (!v.myTurn) {
      const st = v.stage, bt = v.beat;
      const t = st === 'roll' ? c + ' sắp gieo' : st === 'jail' ? c + ' ở đồn' : st === 'buy' ? c + ' đang tính mua' : st === 'build' ? c + ' đang tính xây' : st === 'take' ? c + ' tính mua lại' :
        rolling(v) ? c + ' đang gieo' : bt === 'card' ? c + ' bốc thẻ' : bt === 'rent' ? c + ' trả tiền thuê' : bt === 'jail' ? c + ' vào đồn' : bt === 'bk' || bt === 'bkside' ? 'Phá sản!' : bt === 'after' || bt === 'stay' ? c + ' xong lượt' : c + ' đang đi';
      return wait(v.cur, t);
    }
    const h = v.hint;
    if (v.stage === 'roll') return '<div class="pk-turn"><div class="pk-btns cols1">' + btn('tp-roll', '🎲 ' + (v.prev ? 'Gieo tiếp' : 'Gieo xúc xắc'), 'tp-rollb', true) + '</div></div>';
    if (v.stage === 'jail') return row2(btn('tp-bail', '💸 Nộp 50', 'ghost', h === 'bail', v.canBail ? '' : ' disabled'), btn('tp-jroll', '🎲 Gieo đôi', '', h !== 'bail'));
    if (v.stage === 'buy') return row2(btn('tp-pass', 'Bỏ qua', 'ghost', h === 'pass'), btn('tp-buy', 'Mua', '', h !== 'pass'));
    if (v.stage === 'build') return row2(btn('tp-pass', 'Thôi', 'ghost', h === 'pass'), btn('tp-build', tp.sel >= 4 ? '🏨 Xây' : '🏠 Xây', '', h !== 'pass'));
    if (v.stage === 'take') return row2(btn('tp-pass', 'Thôi', 'ghost', h === 'pass'), btn('tp-take', '⚡ Mua lại', 'tp-takeb', h !== 'pass'));
    const bt = v.beat;
    return wait(v.cur, rolling(v) ? 'Đang gieo…' : bt === 'move' ? 'Đang đi…' : bt === 'card' ? 'Đọc thẻ…' : bt === 'jail' ? 'Vào đồn…' : bt === 'rent' ? 'Trả tiền thuê…' : 'Chờ chút…');
  }
  const clockWord = v => (v.stage === 'roll' ? 'Hết giờ: tự gieo' : v.stage === 'jail' ? 'Hết giờ: tự chọn' : 'Hết giờ: tự quyết');

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    tp.render = ctx.render; tp.ctx = ctx;
    if (v.phase === 'over') { requestAnimationFrame(fitEnd); setTimeout(fitEnd, 500); return '<section class="pk-ph tp-ph over">' + endHTML(v, false) + '</section>'; }
    tp.endMore = false;
    book(v, ctx.render);
    return '<section class="pk-ph tp-ph st-' + (v.beat || v.stage) + (v.myTurn ? ' mine' : '') + '">' + strip(v, false) +
      '<div class="tp-wrap">' + board(v, false) + '</div><div class="pk-act">' + actions(v) + '</div></section>';
  }
  // the dice land and the token sets off by the clock, not by a message: book the redraws
  function book(v, re) {
    clearTimeout(tp.rollT);
    const lag = Date.now() - (v.receivedAt || Date.now()), waits = [];
    if (v.rollAgo != null && v.rollAgo < T().ROLL_MS) waits.push(T().ROLL_MS - v.rollAgo - lag + 30);
    if (v.last && v.last.ago < 0) waits.push(-v.last.ago - lag + 10);
    const w = waits.filter(x => x > 0).sort((a, b) => a - b)[0];
    if (w != null) tp.rollT = setTimeout(() => { if (re) re(); }, w);
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="tp-tv over"><div class="tp-tvbg"></div>' + endHTML(v, true) + '</main>';
    book(v, tp.rerender);
    const ps = v.players, half = Math.ceil(ps.length / 2);
    const clock = v.ms != null && v.msTotal ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, clockWord(v)) : '';
    return '<main class="tp-tv n' + ps.length + '"><div class="tp-tvbg"></div><aside class="tp-tcol l">' + strip(v, true, ps.slice(0, half)) + '</aside>' +
      '<div class="tp-wrap tv">' + board(v, true) + '</div><aside class="tp-tcol r">' + strip(v, true, ps.slice(half)) + '<div class="tp-tclock">' + clock + '</div></aside></main>';
  }

  /* ---------- the end ---------- */
  function chart(v) {
    const H = v.hist || []; if (H.length < 2) return '';
    const ps = v.players, max = Math.max(1, ...H.map(h => Math.max(...ps.map(p => h.w[p.name] || 0)))), W = 300, Ht = 100, n = H.length - 1;
    const line = p => H.map((h, k) => (k ? 'L' : 'M') + (k / n * W).toFixed(1) + ' ' + (Ht - (h.w[p.name] || 0) / max * Ht).toFixed(1)).join(' ');
    const order = ps.slice().sort((a, b) => (b.place || 9) - (a.place || 9));
    return '<div class="tp-chart"><svg viewBox="-4 -6 308 112" preserveAspectRatio="none" aria-hidden="true">' +
      [0.5, 1].map(f => '<line x1="0" x2="300" y1="' + (Ht - f * Ht) + '" y2="' + (Ht - f * Ht) + '" class="g"/>').join('') +
      order.map(p => '<path d="' + line(p) + '" style="stroke:' + p.color + '" class="' + (p.place === 1 ? 'w' : '') + '" pathLength="1"/>').join('') + '</svg>' +
      '<span class="tp-cax"><small>Vòng 0</small><small>Vòng ' + H[H.length - 1].r + '</small></span></div>';
  }
  function endHTML(v, tv) {
    const W = v.win, wp = pOf(v, W), me = meOf(v), el = born('end' + v.game + (tv ? 't' : ''), v, 0);
    const ranked = v.players.slice().sort((a, b) => (a.place || 9) - (b.place || 9));
    const sub = v.why === 'last' ? 'Những người khác đã phá sản' : v.why === 'host' ? 'Chủ phòng kết thúc sớm' : 'Giàu nhất sau ' + v.rounds + '&nbsp;vòng';
    const head = '<div class="tp-endhead"><span class="tp-endart" style="--o:' + (wp.color || '#ffc94a') + '"><i class="tp-rays" aria-hidden="true"></i>' + img('token-' + (wp.token || 'xichlo'), 'tp-endtok') + '</span>' +
      '<div class="tp-endt"><h2><span class="tp-endnm">' + who(v, W) + '</span> là Tỷ&nbsp;Phú!</h2><p>' + sub + '</p>' + (!tv && me && me.place > 1 ? '<p class="tp-mine">Bạn về thứ ' + me.place + '</p>' : '') + '</div>' +
      (tv ? img('banker-welcome', 'tp-endbank') : '<i class="fab-spot end-ok tp-endfab" aria-hidden="true"></i>') + '</div>';
    const MED = ['🥇', '🥈', '🥉'];
    const maxW = Math.max(1, ...ranked.map(p => p.worth || 0));
    // the ranking rolls in from the bottom: the winner last (NAM-NGU §5c)
    const nR = ranked.length, T0 = 450, STEP = 380;
    const rows = '<ol class="tp-final n' + nR + '">' + ranked.map((p, i) => {
      const d = T0 + (nR - 1 - i) * STEP - el;
      return '<li class="' + (p.name === v.me ? 'me' : '') + (p.place === 1 ? ' first' : '') + (p.out ? ' out' : '') + '" style="--o:' + p.color + ';' + dl(d) + '">' +
        '<span class="tp-med">' + (MED[(p.place || 9) - 1] || p.place) + '</span>' + img('token-' + p.token, 'tp-ftok') + '<b class="tp-fnm">' + esc(p.name) + '</b>' +
        '<span class="tp-fbar"><i style="width:' + (p.out ? 0 : Math.max(4, p.worth / maxW * 100)).toFixed(1) + '%;' + dl(d + 150) + '"></i></span>' +
        '<em>' + (p.out ? 'phá sản' : fmt(p.worth)) + '</em></li>';
    }).join('') + '</ol>';
    const hl = [], hlAt = T0 + nR * STEP + 300, B_ = B();
    if (v.big && v.big.amt) hl.push('<li class="hot"><span class="tp-hk">Cú thuê đau nhất</span><span class="tp-hx">' + tok(v, v.big.from, 'xs') + '<b>' + who(v, v.big.from) + '</b>&nbsp;trả <b>' + (v.big.to === v.me ? 'bạn' : esc(v.big.to)) + ',</b>' + esc(B_[v.big.pos].name) + '</span><em class="r">' + fmt(v.big.amt) + '</em></li>');
    const taker = v.players.slice().sort((a, b) => (b.st.takes || 0) - (a.st.takes || 0))[0];
    if (taker && taker.st.takes) hl.push('<li><span class="tp-hk">Vua mua lại</span><span class="tp-hx">' + tok(v, taker.name, 'xs') + '<b>' + who(v, taker.name) + '</b></span><em>' + taker.st.takes + '&nbsp;lần</em></li>');
    if (v.earnTop) hl.push('<li><span class="tp-hk">Đất hái ra tiền</span><span class="tp-hx"><i class="tp-sw" style="--g:' + GC[B_[v.earnTop.pos].g] + '"></i><b>' + esc(B_[v.earnTop.pos].name) + '</b></span><em class="g">' + fmt(v.earnTop.amt) + '</em></li>');
    const pot = (v.pots || []).slice().sort((a, b) => b.amt - a.amt)[0];
    if (pot) hl.push('<li><span class="tp-hk">Hũ cà phê to nhất</span><span class="tp-hx">' + tok(v, pot.who, 'xs') + '<b>' + who(v, pot.who) + '</b></span><em class="g">' + fmt(pot.amt) + '</em></li>');
    if (v.bkOrder && v.bkOrder.length) hl.push('<li class="sad"><span class="tp-hk">Phá sản đầu tiên</span><span class="tp-hx">' + tok(v, v.bkOrder[0], 'xs') + '<b>' + who(v, v.bkOrder[0]) + '</b></span><em>vòng ' + (pOf(v, v.bkOrder[0]).outRound || '?') + '</em></li>');
    const hlHTML = hl.length ? '<ul class="tp-hl" style="' + dl(hlAt - el) + '">' + hl.join('') + (tv ? '' : '<li class="tog off" data-act="tp-endmore"><b>▾</b></li>') + '</ul>' : '';
    const ch = chart(v) ? '<section class="tp-endch" style="' + dl(hlAt - 200 - el) + '"><h4>Tài sản từng vòng</h4>' + chart(v) + '</section>' : '';
    const wrap = '<div class="tp-end' + (tv ? ' tv' : '') + (!tv && tp.endMore ? ' all' : '') + '">';
    if (tv) return wrap + '<div class="tp-endl">' + head + rows + '</div><div class="tp-endr">' + ch + hlHTML + '</div></div>';
    return wrap + head + rows + ch + hlHTML + '<div class="tp-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div>';
  }
  // the chart and the highlights fill the free height; what doesn't fit folds behind a toggle row (NAM-NGU §8)
  function fitEnd() {
    const end = document.querySelector('.pk-ph.tp-ph.over .tp-end'); if (!end) return;
    const back = end.querySelector('.tp-endback'), tog = end.querySelector('.tp-hl li.tog'), ch = end.querySelector('.tp-endch');
    const over = () => back && back.offsetTop + back.offsetHeight > end.clientHeight + 1;
    const lis = [...end.querySelectorAll('.tp-hl li:not(.tog)')]; lis.forEach(li => li.classList.remove('cut'));
    if (ch) ch.classList.remove('cut');
    if (tog) tog.classList.add('off');
    if (tp.endMore) { if (ch) ch.classList.add('cut'); if (tog) { tog.classList.remove('off'); tog.querySelector('b').textContent = '▴ Thu gọn'; } return; }
    let cut = 0;
    const label = () => { if (tog) { tog.classList.remove('off'); tog.querySelector('b').textContent = '▾ ' + cut + ' điểm nhấn nữa'; } };
    for (let i = lis.length - 1; i >= 1 && over(); i--) { lis[i].classList.add('cut'); cut++; label(); }
    if (over() && ch) ch.classList.add('cut');
    for (let i = 0; i < lis.length && over(); i++) if (!lis[i].classList.contains('cut')) { lis[i].classList.add('cut'); cut++; label(); }
  }

  /* ---------- rules + lobby ---------- */
  function rules() {
    return '<div class="pk-rules tp-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Tỷ Phú</b>, 2–6 người. Gieo hai xúc xắc, đi vòng quanh Việt Nam từ Cà Mau tới Sài Gòn, mua đất, xây nhà, thu tiền thuê. Mỗi người có <b>1.500</b>; ai đi sau được thêm <b>100</b> cho mỗi lượt phải chờ.</p>' +
      '<div class="tp-rex">' + ['xichlo', 'vespa', 'nonla', 'pho', 'trau', 'thuyenrong'].map(t => img('token-' + t)).join('') + '</div>' +
      '<p><b>Đất trống:</b> mua hay bỏ qua. Lúc mua có thể xây luôn tới 3 nhà: chạm mức trên thẻ đất, rồi bấm Mua.</p>' +
      '<p><b>Đất của mình:</b> dừng lại là được xây tiếp, lên tới 3 nhà, rồi khách sạn.</p>' +
      '<p><b>Đất người khác:</b> trả tiền thuê theo thẻ đất; chủ có đủ bộ màu thì <b>gấp đôi</b>. Trả xong được <b>mua lại</b> đất đó với giá gấp rưỡi (đất + nhà), chủ không được từ chối. Khách sạn thì không ai mua lại được.</p>' +
      '<p><b>Xuất phát:</b> đi qua nhận 200. <b>Thuế</b> và tiền phạt bỏ vào <b>hũ cà phê</b>; ai dừng ở ô Cà phê thì ôm cả hũ.</p>' +
      '<p><b>Cơ hội</b> và <b>Lì xì:</b> bốc thẻ, làm theo thẻ.</p>' +
      '<p><b>Đồn:</b> dừng ô Vào đồn, đổ đôi 3 lần liền, hay bị thẻ phạt là vào đồn. Muốn ra: nộp 50, hoặc gieo ra đôi; lần thứ ba không ra đôi thì nộp 50 rồi đi. Đổ đôi ngoài đồn được gieo thêm.</p>' +
      '<p><b>Hết tiền:</b> ngân hàng tự bán bớt nhà rồi đất của bạn (nửa giá). Vẫn không đủ là <b>phá sản</b>.</p>' +
      '<p><b>Thắng:</b> hết số vòng, ai giàu nhất (tiền + đất + nhà) là Tỷ Phú. Những người khác phá sản hết thì người còn lại thắng luôn.</p></div>';
  }
  function phoneModal() {
    if (tp.guide) return '<div class="modal-bg" data-act="tp-guide"><div class="modal tp-modal"><div class="tp-mscroll"><h3>🎩 Tỷ Phú</h3>' + rules() + '</div><button class="btn ghost tp-close" data-act="tp-guide">Đóng</button></div></div>';
    return '';
  }
  function lobbyOptsHTML(v, attr) {
    const o = v.tpOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o);
    return '<div class="pk-opts">' + R('rounds', 'Số vòng', [[10, '10'], [15, '15'], [20, '20'], [0, 'Không giới hạn']]) + R('turnSec', 'Mỗi lượt', [[0, 'Tắt'], [15, '15s'], [20, '20s'], [30, '30s']]) + '</div>';
  }

  /* ---------- moments ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  const root = tv => (tv ? '.tp-tv:not(.over) ' : '.pk-ph.tp-ph ');
  const q = (tv, sel) => document.querySelector(root(tv) + sel);
  const cssq = n => (window.CSS && CSS.escape ? CSS.escape(n) : n);
  const chipEl = (tv, n) => q(tv, '.tp-pl[data-pn="' + cssq(n) + '"]');
  const spEl = (tv, i) => q(tv, '.tp-sp[data-sp="' + i + '"]');
  // a word that pops over a spot and drifts up (never blocks taps)
  function pop(el, html, cls, delay) {
    at(delay || 0, () => {
      if (!el || !el.isConnected) return; const r = el.getBoundingClientRect(); if (!r.width) return;
      const d = document.createElement('div'); d.className = 'tp-pop ' + (cls || ''); d.innerHTML = html;
      d.style.left = Math.min(innerWidth - 60, Math.max(60, r.left + r.width / 2)) + 'px'; d.style.top = Math.max(60, r.top + r.height * 0.4) + 'px';
      document.body.appendChild(d); setTimeout(() => d.remove(), 1600);
    });
  }
  // coins fly from one element to another
  function coins(from, to, n, delay, big) {
    at(delay || 0, () => {
      if (!from || !to || !from.isConnected || !to.isConnected) return;
      const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(); if (!a.width || !b.width) return;
      for (let k = 0; k < n; k++) {
        const c = document.createElement('i'); c.className = 'tp-coin' + (big ? ' big' : '');
        const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
        Object.assign(c.style, { left: x0 + 'px', top: y0 + 'px' }); document.body.appendChild(c);
        const mx = (x1 - x0) / 2 + (Math.random() - 0.5) * 60, my = (y1 - y0) / 2 - 50 - Math.random() * 40;
        if (!c.animate) { c.remove(); continue; }
        c.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(calc(-50% + ' + mx + 'px), calc(-50% + ' + my + 'px)) scale(1.1)', opacity: 1, offset: 0.45 },
          { transform: 'translate(calc(-50% + ' + (x1 - x0) + 'px), calc(-50% + ' + (y1 - y0) + 'px)) scale(.7)', opacity: 0.9 }], { duration: 620, delay: k * 70, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'both' });
        setTimeout(() => c.remove(), 620 + k * 70 + 60);
      }
    });
  }
  // a stamp slams onto a space (fx-buy, MUA LẠI!)
  function stamp(tv, i, html, cls, delay) {
    at(delay || 0, () => {
      const el = spEl(tv, i); if (!el) return; const r = el.getBoundingClientRect(); if (!r.width) return;
      const d = document.createElement('div'); d.className = 'tp-stampfx ' + (cls || '') + (tv ? ' tv' : ''); d.innerHTML = html;
      d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top + r.height / 2) + 'px';
      document.body.appendChild(d); setTimeout(() => d.remove(), 1500);
    });
  }
  // the token hops space by space; it is already drawn where it lands
  function hop(tv, e) {
    const el = q(tv, '.tp-tok[data-tk="' + cssq(e.who) + '"]'), bd = q(tv, '.tp-board'); if (!el || !bd || !el.animate) return 0;
    const r = bd.getBoundingClientRect(), x1 = parseFloat(el.style.left), y1 = parseFloat(el.style.top);
    const pts = [];
    if (e.how === 'jail') pts.push(box(e.from));
    else { const n = Math.abs(e.steps), d = e.steps < 0 ? -1 : 1; for (let k = 0; k < n; k++) pts.push(box((e.from + d * k + 32) % 32)); }
    const S = e.how === 'jail' ? 700 : T().STEP_MS, n = pts.length;
    const tr = (x, y, lift) => 'translate(-50%, -50%) translate(' + ((x - x1) / 100 * r.width).toFixed(1) + 'px,' + ((y - y1) / 100 * r.height - lift).toFixed(1) + 'px)';
    const all = pts.concat([{ x: x1, y: y1 }]);
    const kf = [{ transform: tr(all[0].x, all[0].y, 0), offset: 0 }];
    for (let k = 1; k < all.length; k++) {
      const a = all[k - 1], b = all[k];
      kf.push({ transform: tr((a.x + b.x) / 2, (a.y + b.y) / 2, r.width * (e.how === 'jail' ? 0.12 : 0.035)), offset: (k - 0.5) / (all.length - 1) });
      kf.push({ transform: tr(b.x, b.y, 0), offset: k / (all.length - 1) });
    }
    el.animate(kf, { duration: Math.max(1, n) * S + 60, easing: 'linear' });
    el.classList.add('moving'); setTimeout(() => el.classList.remove('moving'), n * S + 80);
    return n * S;
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, loud = tv || !quiet, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const re = () => { const r = tv ? tp.rerender : tp.render; if (r) r(); };
    const lag = Date.now() - (v.receivedAt || Date.now());
    const meIs = n => !tv && n === v.me;
    evs.forEach(e => {
      const mine = meIs(e.who), hear = loud || mine;
      if (e.type === 'start') { if (loud) A.sfx('deal', 0.6); }
      else if (e.type === 'turn') {
        if (mine) { A.sfx(e.more ? 'wild' : 'yourturn', 0.7); buzz([60, 40, 60]); }
        else if (tv && !e.more) A.sfx('turn', 0.35);
      }
      else if (e.type === 'round') {
        if (loud) A.sfx(e.last ? 'gong' : 'tick', e.last ? 0.55 : 0.4);
        at(200, () => pop(q(tv, '.tp-rnd'), e.last ? '<b>Vòng cuối!</b>' : '<b>Vòng ' + e.round + '</b>', e.last ? 'red' : 'gold'));
      }
      else if (e.type === 'roll') {
        if (hear) { A.sfx('rattle', 0.8); at(T().ROLL_MS - 140, () => A.sfx('thump', 0.45)); at(T().ROLL_MS - 50, () => A.sfx('thump', 0.35)); }
        if (mine) buzz([20, 40, 20, 40, 30]);
        if (e.dbl && hear) at(T().ROLL_MS, () => A.sfx('chipsWin', 0.45));
        requestAnimationFrame(re);
      }
      else if (e.type === 'move') {
        // the hop starts when the dice have landed (the engine's move time), after the redraw that puts the token down
        const d = Math.max(0, (v.last && v.last.who === e.who && v.last.ago < 0 ? -v.last.ago : 0) - lag);
        at(d, () => { re(); requestAnimationFrame(() => requestAnimationFrame(() => {
          const dur = hop(tv, e) || 200, n = Math.abs(e.steps) || 1;
          if (hear) for (let k = 0; k < Math.min(n, 12); k++) at((k + 1) * T().STEP_MS, () => A.sfx('tick', 0.45));
          if (e.pass) { const go = spEl(tv, 0); at(dur * ((32 - e.from) % 32) / n, () => { pop(go, '<b>+' + e.salary + '</b>', 'green'); if (hear) A.sfx('coin', 0.7); coins(go, chipEl(tv, e.who), 4, 0); }); }
          at(dur, () => { if (hear) A.sfx('knock', 0.4); });
        })); });
      }
      else if (e.type === 'buy') {
        const sp = spEl(tv, e.pos);
        if (hear) { A.sfx('thump', 0.7); at(120, () => A.sfx('coin', 0.7)); }
        coins(chipEl(tv, e.who), sp, 3, 0);
        stamp(tv, e.pos, img('fx-buy'), 'buy', 250);
        if (e.lvl && hear) for (let k = 0; k < e.lvl; k++) at(500 + k * 160, () => A.sfx('snap', 0.6));
        if (e.set) at(900, () => { pop(sp, '<b>Đủ bộ!</b><small>thuê ×2</small>', 'gold'); if (hear) A.sfx('chipsWin', 0.7); });
        if (mine) buzz([40]);
      }
      else if (e.type === 'build') {
        const sp = spEl(tv, e.pos), ks = e.lvl >= 4, n = Math.max(1, e.lvl - (e.from != null ? e.from : e.lvl - 1));
        if (hear) for (let k = 0; k < n; k++) at(k * 180, () => A.sfx('snap', 0.7));
        if (!e.free) coins(chipEl(tv, e.who), sp, 2 + n, 0);
        at(n * 180, () => { pop(sp, ks ? '<b>Khách sạn!</b>' : '<b>+' + n + ' nhà</b>', 'gold'); if (ks) { if (hear) A.sfx('chipsWin', 0.8); if (CT) CT.slam(root(tv) + '.tp-sp[data-sp="' + e.pos + '"]', 1); } });
        if (mine) buzz(ks ? [40, 30, 80] : [30]);
      }
      else if (e.type === 'rent') {
        const big = e.amt >= 500 || e.bk, mid = e.amt >= 200, hitMe = meIs(e.who), gotMe = meIs(e.to);
        coins(chipEl(tv, e.who), chipEl(tv, e.to), Math.min(10, 2 + Math.round(e.amt / 80)), 150, big);
        at(200, () => {
          pop(chipEl(tv, e.who), '<b>' + fmt(-e.amt) + '</b>', 'red');
          at(500, () => pop(chipEl(tv, e.to), '<b>+' + fmt(e.amt) + '</b>', 'green'));
          if (loud || hitMe || gotMe) { A.sfx(big ? 'pow' : mid ? 'thump' : 'coin', big ? 0.9 : 0.7); at(250, () => A.sfx(big ? 'chips' : 'coin', 0.7)); if (big) at(120, () => A.sfx('crash', 0.55)); }
          if (CT && (big || mid)) CT.shake(big ? 2 : 1, hitMe);
          if (hitMe) buzz(big ? [300, 100, 300] : mid ? [120] : [40]); else if (gotMe) buzz([30, 30, 30]);
        });
      }
      else if (e.type === 'take') {
        const sp = spEl(tv, e.pos), victim = meIs(e.from);
        coins(chipEl(tv, e.who), chipEl(tv, e.from), 6, 100, true);
        stamp(tv, e.pos, '<b>MUA LẠI!</b>', 'take', 200);
        at(300, () => {
          if (loud || mine || victim) { A.sfx('pow', 0.9); at(120, () => A.sfx('crash', 0.6)); at(400, () => A.sfx('chipsWin', 0.5)); }
          if (CT) { CT.shake(2, victim); CT.slam(root(tv) + '.tp-sp[data-sp="' + e.pos + '"]', 2); }
          if (victim) buzz([300, 100, 300]); else if (mine) buzz([80]);
        });
        if (e.set) at(1000, () => pop(sp, '<b>Đủ bộ!</b><small>thuê ×2</small>', 'gold'));
      }
      else if (e.type === 'tax' || (e.type === 'cash' && e.amt < 0) || e.type === 'bail') {
        const amt = e.type === 'bail' ? e.amt : Math.abs(e.amt);
        coins(chipEl(tv, e.who), spEl(tv, 16), 3, 100);
        at(150, () => { pop(chipEl(tv, e.who), '<b>' + fmt(-amt) + '</b>', 'red'); if (hear) A.sfx('coin', 0.6); });
      }
      else if (e.type === 'cash' && e.amt > 0) { at(150, () => { pop(chipEl(tv, e.who), '<b>+' + fmt(e.amt) + '</b>', 'green'); if (hear) A.sfx('coin', 0.8); }); coins(q(tv, '.tp-plate'), chipEl(tv, e.who), 4, 0); }
      else if (e.type === 'each') {
        (e.list || []).forEach((x, k) => {
          const from = e.amt > 0 ? x.who : e.who, to = e.amt > 0 ? e.who : x.who;
          coins(chipEl(tv, from), chipEl(tv, to), 2, 150 + k * 160);
          at(200 + k * 160, () => { pop(chipEl(tv, from), '<b>' + fmt(-x.amt) + '</b>', 'red'); if (hear) A.sfx('coin', 0.5); });
        });
      }
      else if (e.type === 'pot') {
        if (e.amt) { coins(spEl(tv, 16), chipEl(tv, e.who), Math.min(10, 3 + Math.round(e.amt / 60)), 200, true); at(300, () => { pop(chipEl(tv, e.who), '<b>+' + fmt(e.amt) + '</b>', 'green'); if (hear) { A.sfx('chipsWin', 0.8); at(200, () => A.sfx('coin', 0.7)); } if (CT && (tv || mine)) CT.confetti(30); }); if (mine) buzz([40, 30, 40]); }
      }
      else if (e.type === 'card') { if (hear) { A.sfx('deal', 0.5); at(450, () => A.sfx('flip', 0.7)); } }
      else if (e.type === 'jail') {
        at(e.why === 'dbl' ? T().ROLL_MS : 0, () => { re(); requestAnimationFrame(() => requestAnimationFrame(() => hop(tv, { who: e.who, from: e.from, to: 8, how: 'jail', steps: 1 }))); });
        at(250, () => { if (hear) { A.sfx('blocked', 0.7); at(200, () => A.sfx('thump', 0.6)); } if (CT) CT.shake(1, mine); if (mine) buzz([120, 60, 120]); });
      }
      else if (e.type === 'stay') { at(T().ROLL_MS + 80, () => { if (hear) A.sfx('nope', 0.5); }); }
      else if (e.type === 'free') { at(T().ROLL_MS, () => { if (hear) A.sfx(e.how === 'dbl' ? 'wild' : 'coin', 0.6); }); }
      else if (e.type === 'nocash') { if (hear) A.sfx('nope', 0.5); }
      else if (e.type === 'pass') { if (hear) A.sfx('fold', 0.4); }
      else if (e.type === 'bankrupt') {
        const victim = meIs(e.who);
        at(300, () => {
          A.sfx('megaBoom', victim ? 0.9 : 0.6); at(300, () => A.sfx('blocked', 0.6));
          if (CT) CT.shake(3, victim); if (victim) buzz([300, 100, 300, 100, 500]);
          pop(chipEl(tv, e.who), '<b>Phá sản!</b>', 'grey');
        });
      }
      else if (e.type === 'gameover') {
        at(600, () => { A.sfx('win', 0.85); A.sfx('crackers', 0.5); if (CT) CT.confetti(tv ? 140 : 110); buzz([80, 40, 80, 40, 200]); });
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view, A = K();
    if (a === 'tp-guide') { tp.guide = !tp.guide; ctx.render(); return; }
    if (a === 'tp-endmore') { tp.endMore = !tp.endMore; ctx.render(); return; }
    if (!v || v.phase !== 'play' || !v.myTurn) return;
    if (a === 'tp-roll' || a === 'tp-jroll') { if (v.stage !== 'roll' && v.stage !== 'jail') return; A.sfx('rattle', 0.5); ctx.send({ type: 'roll' }); return; }
    if (a === 'tp-bail') { ctx.send({ type: 'bail' }); return; }
    if (a === 'tp-lv') { tp.sel = +el.dataset.l; A.sfx('blip', 0.5); ctx.render(); return; }
    if (a === 'tp-pass') { ctx.send({ type: 'pass' }); return; }
    if (a === 'tp-buy' || a === 'tp-build') { A.sfx('snap', 0.5); ctx.send({ type: a === 'tp-buy' ? 'buy' : 'build', l: tp.sel }); return; }
    if (a === 'tp-take') { A.sfx('snap', 0.5); ctx.send({ type: 'take' }); }
  }

  window.TyPhuUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => { tp.render = ctx.render; events(evs, v, ctx, first, false); },
    tvEvents: (evs, v, first, rerender) => { if (rerender) tp.rerender = rerender; const L0 = tp.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); tp.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    _forget: () => { tp.born = {}; },
    // recording pace (test/record.mjs): the dice need time to land, the token time to run, a card time to read
    recGap: 900,
    recGapFor: (S, m) => (m.type === 'roll' ? 2600 : 1200),
    recTap: m => {
      const b = s => document.querySelector('.pk-ph.tp-ph ' + s);
      const el = m.type === 'roll' ? (b('[data-act=tp-roll]') || b('[data-act=tp-jroll]')) : m.type === 'bail' ? b('[data-act=tp-bail]') : m.type === 'pass' ? b('[data-act=tp-pass]') :
        m.type === 'buy' ? b('[data-act=tp-buy]') : m.type === 'build' ? b('[data-act=tp-build]') : m.type === 'take' ? b('[data-act=tp-take]') : null;
      if (!el) return false;
      if ((m.type === 'buy' || m.type === 'build') && m.l != null) { const lv = b('[data-act=tp-lv][data-l="' + m.l + '"]'); if (lv) lv.click(); setTimeout(() => { const e2 = b('[data-act=tp-' + m.type + ']'); if (e2) e2.click(); }, 500); return true; }
      el.click(); return true;
    },
    _geo: { box, cellOf, spot }
  };
})();
