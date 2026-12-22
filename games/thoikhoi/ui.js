/* Thôi Khỏi: the phone and the big screen. Vietnamese only.
   Phone (one screen): the others along the top in turn order (avatar, xu, live score, their runs as little cards with the
   scoring card ringed); the sedge mat in the middle with the deck and the one face-up card carrying its pile of xu; your
   runs big at the bottom with your xu and live score; the row: Thôi khỏi (wears the turn clock) and Lấy.
   The xu fly: one from your purse to the card when you say Thôi khỏi, the whole pile to whoever takes the card. Mèo Khỏi
   shows up only for the moments (a broke purse, a fat pile taken, a painful card, the second lap, the end).
   Big screen: the same mat, seats along the top and bottom edges in table order, the card and its pile big in the middle.
   The end: last place first, each row's runs fold into their scoring cards, the xu come off, the winner's stamp.
   The shell routes data-act="tx-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const ART = 'art/thoikhoi/', AV = '?v=1';
  const src = n => ART + n + '.webp' + AV;
  const img = (n, cls, extra) => '<img class="' + (cls || '') + '" src="' + src(n) + '" alt="" draggable="false"' + (extra || '') + '>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const tx = { guide: false, born: {}, seen: 0, render: null, rerender: null, lapCard: null };
  const born = key => { const t = tx.born[key] || (tx.born[key] = Date.now()); return Date.now() - t; };
  const meOf = v => v.players.find(p => p.name === v.me);
  const coin = (cls) => img('chip', 'tx-coin' + (cls ? ' ' + cls : ''));
  const sgn = n => (n < 0 ? '−' + Math.abs(n) : String(n));
  const q = name => (window.CSS && CSS.escape ? CSS.escape(name) : name);

  /* ---------- cards ---------- */
  // one number card: the painted frame with a big numeral (terracotta for the high, dangerous ones; indigo for the low)
  function card(n, sz, cls, attrs) {
    return '<span class="tx-card ' + sz + (n >= 20 ? ' hi' : ' lo') + (cls ? ' ' + cls : '') + '" data-k="c' + n + '"' + (attrs || '') + '>' +
      (sz === 'xs' ? '' : img('card-frame', 'tx-cf')) + '<b>' + n + '</b></span>';
  }
  // runs of consecutive numbers: the lowest (the one that scores) in front and ringed, the rest tucked behind it
  // a run that the card on the mat would extend glows green as a whole (it wants this card)
  function runsHTML(runs, sz, v, sty, cls) {
    const t = v && v.stage === 'turn' ? v.card : null;
    return '<span class="tx-runs ' + sz + (cls ? ' ' + cls : '') + '"' + (sty ? ' style="' + sty + '"' : '') + '>' + runs.map(r => '<span class="tx-run' + (t != null && (r.indexOf(t - 1) >= 0 || r.indexOf(t + 1) >= 0) ? ' nb' : '') + '">' + r.map((c, i) =>
      card(c, sz, i ? 'ns' : 'sc', ' style="--z:' + (r.length - i) + '"')).join('') + '</span>').join('') + '</span>';
  }
  // the little runs on a phone seat (two seats a row): tucked cards step wide enough to read their right-aligned number;
  // a hand too long for one line at that step wraps (roomy tables) or steps down to its minimum (6 others)
  function seatRuns(p, v, roomy) {
    const cw = roomy ? 22 : 18, gap = 5, max = roomy ? 19 : 15, min = roomy ? 16 : 12;
    const W = Math.min(innerWidth || 390, 520), avail = (W - 16 - 6) / 2 - 18;
    const k = p.cards.length, r = p.runs.length;
    let st = k > r ? (avail - r * cw - (r - 1) * gap) / (k - r) : max;
    st = Math.max(min, Math.min(max, st));
    return runsHTML(p.runs, 'xs', v, '--st:' + st.toFixed(1) + 'px', roomy ? 'wrap' : '');
  }
  // the pot on the card: a few coins, then the heap, growing with the pile; the count on a brass tag
  function pile(pot, tv) {
    if (!pot) return '';
    let h = '<span class="tx-pile" style="--tp:' + Math.min(pot, 24) + '">';
    if (pot < 4) for (let i = 0; i < pot; i++) h += img('chip', 'tx-pc', ' style="--i:' + i + '"');
    else h += img('chip-pile', 'tx-heap');
    return h + '<b class="tx-pot">' + pot + '</b></span>';
  }
  // the deck (cards left) and the face-up card with its pile; during the take beat an empty place
  function mat(v, tv) {
    const deck = '<div class="tx-deck" data-src="deck">' + (v.deckLeft ? img('card-back', 'tx-cb') + (v.deckLeft > 1 ? img('card-back', 'tx-cb b2') : '') : '<span class="tx-cbe"></span>') +
      '<b><small>Còn</small>' + v.deckLeft + '</b></div>';
    const me = meOf(v), c = v.card;
    let peek = '';
    if (!tv) {
      const d = v.myTurn && c != null && me && window.ThoiKhoi ? ThoiKhoi.cost(me.cards, c) - v.pot : null;
      peek = d == null ? '<span class="tx-peek off"></span>' : '<span class="tx-peek' + (d <= 0 ? ' good' : '') + '">Lấy thì<b>' + (d > 0 ? '+' : '') + sgn(d) + '</b>điểm</span>';
    }
    const slot = '<div class="tx-slot">' + (c != null ? card(c, 'big', '', ' data-from="deck"') + pile(v.pot, tv) : '<span class="tx-empty"></span>') + '</div>';
    return '<div class="tx-mat' + (tv ? ' tv' : '') + '">' + deck + '<div class="tx-mid">' + slot + peek + '</div>' + (tv ? '' : '<i class="fab-spot" aria-hidden="true"></i>') + '</div>';
  }

  /* ---------- seats ---------- */
  function seat(v, p, tv, roomy) {
    const flag = p.turn && tv ? '<i class="tx-think">đang nghĩ</i>' : '';
    return '<div class="tx-seat' + (p.turn ? ' turn' : '') + (p.chips === 0 ? ' broke' : '') + (p.name === v.me ? ' me' : '') + '" data-src="' + esc(p.name) + '" data-key="s-' + esc(p.name) + '">' +
      '<div class="tx-sh">' + K().av(p.name, tv ? 'md' : 'sm') + '<b class="tx-nm">' + esc(p.name) + '</b>' + flag +
      '<span class="tx-purse" data-purse="' + esc(p.name) + '">' + coin() + '<b>' + p.chips + '</b></span>' +
      '<span class="tx-sc"><b>' + sgn(p.score) + '</b><small>điểm</small></span></div>' +
      '<div class="tx-sr">' + (p.cards.length ? (tv ? runsHTML(p.runs, 'sm', v) : seatRuns(p, v, roomy)) : '<span class="tx-none">chưa lấy lá nào</span>') + '</div></div>';
  }
  // the others in turn order, starting with the player after you
  function others(v) {
    const i = v.players.findIndex(p => p.name === v.me);
    if (i < 0) return v.players.slice();
    return v.players.slice(i + 1).concat(v.players.slice(0, i));
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    tx.render = ctx.render;
    if (v.phase === 'over') return '<section class="pk-ph tx over">' + endHTML(v, false) + '</section>';
    const me = meOf(v), os = others(v), roomy = os.length <= 4;
    let h = '<section class="pk-ph tx st-' + v.stage + '">' +
      '<div class="tx-top"><span class="tx-hint">Ít điểm nhất thắng</span><button class="pk-guide-btn" data-act="tx-guide">Luật</button></div>' +
      '<div class="tx-seats c' + os.length + (roomy ? ' roomy' : '') + '">' + os.map(p => seat(v, p, false, roomy)).join('') + '</div>' + mat(v, false);
    if (me) h += mine(v, me);
    else h += '<p class="pk-watch">👀 Bạn đang xem ván này</p>';
    h += '<div class="pk-act">' + actions(v) + '</div></section>';
    return C().withMotion(h);
  }
  function mine(v, me) {
    const u = me.runs.reduce((a, r) => a + 1 + 0.58 * (r.length - 1), 0), gaps = Math.max(0, me.runs.length - 1) * 7;
    return '<div class="tx-me' + (v.myTurn ? ' turn' : '') + (me.chips === 0 ? ' broke' : '') + '" data-src="' + esc(me.name) + '">' +
      '<div class="tx-mstat"><span class="tx-mlab">Bài của bạn</span><span class="tx-purse big" data-purse="' + esc(me.name) + '">' + coin() + '<b>' + me.chips + '</b><small>xu</small></span>' +
      '<span class="tx-msc"><b>' + sgn(me.score) + '</b><small>điểm</small></span></div>' +
      '<div class="tx-hand">' + (me.cards.length ? runsHTML(me.runs, 'md', v, '--u:' + u.toFixed(2) + ';--g:' + gaps + 'px') : '<span class="tx-none big">Chưa có lá nào</span>') + '</div></div>';
  }
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    if (v.stage === 'turn' && v.myTurn) {
      const broke = me.chips < 1, ring = v.ms != null ? A.ring(end, v.total) : '';
      return '<div class="pk-turn"><div class="pk-btns tx-btns">' +
        '<button class="btn tx-pass' + (broke ? '' : ' timed') + '" data-act="tx-pass"' + (broke ? ' disabled' : '') + '>' + (broke ? '' : ring) + coin('b') + 'Thôi khỏi</button>' +
        '<button class="btn tx-take' + (broke ? ' timed' : '') + '" data-act="tx-take">' + (broke ? ring : '') + '<i class="tx-hand-ic">✋</i>Lấy</button></div></div>';
    }
    const p = v.players.find(x => x.turn);
    if (v.stage === 'turn' && p) {
      return '<div class="pk-turn">' + (v.ms != null ? A.tbar(end, v.total, 'Hết giờ: ' + esc(p.name) + (p.chips ? ' thôi khỏi' : ' phải lấy')) : '') +
        '<div class="pk-btns tx-btns one"><div class="pk-wait-row">' + A.av(p.name, 'sm') + '<span><b>' + esc(p.name) + '</b> đang nghĩ…</span></div></div></div>';
    }
    const l = v.last;
    const say = l ? '<b>' + (l.who === v.me ? 'Bạn' : esc(l.who)) + '</b> lấy ' + l.card + (l.pot ? ' cùng ' + l.pot + ' xu' : '') : 'Lật lá tiếp…';
    return '<div class="pk-turn"><div class="pk-btns tx-btns one"><div class="pk-wait-row"><span>' + say + '</span></div></div></div>';
  }

  /* ---------- rules ---------- */
  function phoneModal(v) {
    if (tx.guide) return '<div class="modal-bg" data-act="tx-guide"><div class="modal tx-modal"><div class="tx-mscroll"><h3>🪙 Thôi Khỏi</h3>' + rules() + '</div><button class="btn ghost tx-close" data-act="tx-guide">Đóng</button></div></div>';
    return '';
  }
  function rules() {
    const ex = r => '<span class="tx-rex">' + runsHTML([r], 'md', null) + '</span>';
    return '<div class="pk-rules tx-rules"><img class="rules-cover" src="' + src('cover') + '" alt="" onerror="this.remove()">' +
      '<p><b>Thôi Khỏi</b>. 3–7 người. Bộ bài số <b>3 đến 35</b>, rút ra 9 lá úp không ai biết. Mỗi người có <b>11 xu</b> (6 người: 9 xu, 7 người: 7 xu).</p>' +
      '<p>Giữa bàn lật một lá. Tới lượt bạn chọn một trong hai:</p>' +
      '<p><b>' + coin('r') + 'Thôi khỏi:</b> đặt 1 xu lên lá bài, lượt qua người kế tiếp. Lá càng bị né, đống xu càng to.</p>' +
      '<p><b>✋ Lấy:</b> ôm lá bài cùng hết xu trên đó, rồi lật lá mới và chọn tiếp. Hết xu thì <b>phải lấy</b>.</p>' +
      '<p><b>Tính điểm:</b> mỗi lá là điểm bằng số của nó, nhưng <b>dây số liền nhau chỉ tính lá nhỏ nhất</b>. Mỗi xu còn lại trừ 1 điểm.</p>' +
      '<div class="tx-rexs">' + ex([27, 28, 29, 30]) + '<span class="tx-req">= 27 điểm</span></div>' +
      '<p><b>Hết bài:</b> ai <b>ít điểm nhất thắng</b>. Hoà điểm thì ai nhiều xu hơn thắng. Bằng cả điểm lẫn xu thì đồng hạng.</p>' +
      '<p class="tx-rcat">' + img('cat-nghi', 'tx-rcimg') + '<span>Lá to mà có cả đống xu thì sao? Lá nằm sát dây của bạn thì lấy sớm, kẻo người khác cướp.</span></p></div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="tx-tv over"><div class="tx-tbg"></div>' + endHTML(v, true) + '</main>';
    const n = v.players.length, top = Math.ceil(n / 2), A = K();
    const row = (list, cls) => '<div class="tx-trow ' + cls + ' n' + list.length + '">' + list.map(p => seat(v, p, true)).join('') + '</div>';
    const p = v.players.find(x => x.turn);
    const clock = v.stage === 'turn' && v.ms != null && p ? A.tbar((v.receivedAt || Date.now()) + v.ms, v.total, 'Hết giờ: ' + esc(p.name) + (p.chips ? ' thôi khỏi' : ' phải lấy')) : '<div class="tbar"></div>';
    return C().withMotion('<main class="tx-tv st-' + v.stage + '"><div class="tx-tbg"></div>' + row(v.players.slice(0, top), 'top') +
      '<div class="tx-tcen">' + mat(v, true) + '<div class="tx-tclock">' + clock + '</div></div>' +
      row(v.players.slice(top).reverse(), 'bot') + '</main>');
  }

  /* ---------- the end ---------- */
  function story(v) {
    const hl = [], T = v.takes || [];
    const fat = T.slice().sort((a, b) => b.pot - a.pot)[0];
    if (fat && fat.pot >= 3) hl.push(['Ăn đậm nhất', esc(fat.who), 'lấy ' + fat.card + ' cùng ' + fat.pot + ' xu']);
    const ouch = T.slice().sort((a, b) => (b.cost - b.pot) - (a.cost - a.pot))[0];
    if (ouch && ouch.cost - ouch.pot >= 15) hl.push(['Đau nhất', esc(ouch.who), 'ôm ' + ouch.card + (ouch.pot ? ' chỉ với ' + ouch.pot + ' xu' : ' trơn') + (ouch.forced ? ' vì hết xu' : '')]);
    let best = null; v.players.forEach(p => p.runs.forEach(r => { if (r.length >= 3 && (!best || r.length > best.r.length)) best = { p, r }; }));
    if (best) hl.push(['Dây dài nhất', esc(best.p.name), best.r[0] + '–' + best.r[best.r.length - 1] + ', chỉ tính ' + best.r[0]]);
    const stub = v.players.slice().sort((a, b) => b.passes - a.passes)[0];
    if (stub && stub.passes >= 5) hl.push(["Lì nhất", esc(stub.name), "thôi khỏi " + stub.passes + ' lần']);
    return hl.slice(0, 3);
  }
  // after the end screen lands: if the page is taller than the screen, fold the extras (decided once per game)
  // (checked again over the first 1.5 s: fonts and pictures can still be landing; "it fits" is final only after that)
  function fitEnd(key, n) {
    n = n || 0;
    const el = document.querySelector('.pk-ph.tx.over'), se = document.scrollingElement;
    if (!el || (tx.fold && tx.fold.key === key && !tx.fold.trying)) return;
    if (se.scrollHeight > innerHeight + 1) { tx.fold = { key, open: false }; if (tx.render) tx.render(); return; }
    if (n < 4) { tx.fold = { key, skip: true, trying: true }; setTimeout(() => fitEnd(key, n + 1), [0, 150, 400, 800, 1500][n + 1] || 400); }
    else tx.fold = { key, skip: true };
  }
  function endHTML(v, tv) {
    const ranked = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || a.score - b.score);
    const N = ranked.length, BASE = 700, STEP = 900, t0 = BASE + N * STEP;
    const W = v.winners || [], me = meOf(v), iWon = W.indexOf(v.me) >= 0;
    const names = W.map(n => n === v.me && !tv ? 'Bạn' : esc(n));
    const title = (names.length > 1 ? names.slice(0, -1).join(', ') + ' và ' + names[names.length - 1] : names[0] || 'Ai đó') + ' thắng!';
    const sub = v.why === 'host' ? 'Chủ phòng kết thúc sớm · ít điểm nhất thắng' : v.why === 'empty' ? 'Bàn vắng người · ít điểm nhất thắng' : 'Ít điểm nhất thắng';
    const ago = born('end' + v.game + (tv ? 'tv' : ''));
    const rows = ranked.map((p, i) => {
      const d = BASE + (N - 1 - i) * STEP, win = W.indexOf(p.name) >= 0;
      return '<li class="tx-er' + (win ? ' win' : '') + (p.name === v.me ? ' me' : '') + (i === N - 1 && N > 2 ? ' last' : '') + '" style="--d:' + d + 'ms">' +
        '<span class="tx-pl">' + p.place + '</span>' + K().av(p.name, tv ? 'md' : 'sm') + '<b class="tx-en">' + esc(p.name) + '</b>' +
        '<span class="tx-ecards">' + (p.cards.length ? runsHTML(p.runs, tv ? 'sm' : 'xs', null) : '<span class="tx-none">không lá nào</span>') + '</span>' +
        (i === N - 1 && N > 2 ? img('cat-nghi', 'tx-lastcat') : '') +
        '<span class="tx-ech">' + (p.chips ? coin() + '−' + p.chips : '') + '</span>' +
        '<em class="tx-etot">' + sgn(p.score) + '</em>' + (win ? '<span class="tx-stamp">Thắng</span>' : '') + '</li>';
    }).join('');
    const S = story(v), hl = S.map(x => '<li><span>' + x[0] + '</span><b>' + x[1] + '</b><small>' + x[2] + '</small></li>').join('');
    const out = v.out && v.out.length ? '<div class="tx-out"><span>9 lá bị rút ra</span><span class="tx-outc">' + v.out.map(c => card(c, 'xs', 'gone', ' data-k="o' + c + '"')).join('') + '</span></div>' : '';
    // the phone folds the extras (highlights + the removed cards) into one toggle row, only when they don't fit (fitEnd)
    const key = 'g' + v.game + ':' + N, fold = !tv && tx.fold && tx.fold.key === key && !tx.fold.skip ? tx.fold : null, decided = tx.fold && tx.fold.key === key;
    const what = (S.length ? S.length + ' điểm nổi bật' : '') + (S.length && out ? ' · ' : '') + (out ? '9 lá rút ra' : '');
    const tog = fold && what ? '<button class="tx-fold" data-act="tx-fold">' + (fold.open ? '▴ Thu gọn' : '▾ ' + what) + '</button>' : '';
    const head = '<div class="tx-ehead"><span class="tx-ecat"><i class="tx-rays"></i>' + img('cat-giau', 'tx-ecimg') + '</span><div><h2 class="tx-etitle">' + title + '</h2><p class="tx-esub">' + sub + '</p>' +
      (!tv && me ? '<p class="tx-emine' + (iWon ? ' won' : '') + '">' + (iWon ? '🎉 Bạn ít điểm nhất!' : 'Bạn về thứ ' + me.place + ' · ' + sgn(me.score) + ' điểm') + '</p>' : '') + '</div></div>';
    const extras = tv ? '<div class="tx-eside">' + (hl ? '<ul class="tx-hl">' + hl + '</ul>' : '') + out + '</div>' : (hl ? '<ul class="tx-hl">' + hl + '</ul>' : '') + out;
    const body = !fold || !what ? '<ol class="tx-erows">' + rows + '</ol>' + extras
      : '<ol class="tx-erows">' + rows + '</ol>' + tog + (fold.open ? extras : '');
    if (!tv && !decided) requestAnimationFrame(() => requestAnimationFrame(() => fitEnd(key)));
    return '<div class="tx-end n' + N + (tv ? ' tv' : '') + (fold ? ' folded' + (fold.open ? ' open' : '') : '') + '" style="--ago:-' + ago + 'ms;--t0:' + t0 + 'ms">' + head + body +
      (tv ? '' : '<div class="tx-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div>') + '</div>';
  }

  /* ---------- moments ---------- */
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const purse = (name, tv) => document.querySelector((tv ? '.tx-tv ' : '.pk-ph.tx ') + '[data-purse="' + q(name) + '"]');
  const seatEl = (name, tv) => document.querySelector((tv ? '.tx-tv ' : '.pk-ph.tx ') + '[data-src="' + q(name) + '"]');
  const slotEl = tv => document.querySelector((tv ? '.tx-tv ' : '.pk-ph.tx ') + '.tx-slot');
  const center = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  // coins fly from one place to another (rects taken now, so a redraw in between can't move the start)
  function flyCoins(fromEl, toEl, n, opt) {
    if (!fromEl || !toEl) return;
    opt = opt || {};
    const a = center(fromEl.getBoundingClientRect()), toR = () => center(toEl.isConnected ? toEl.getBoundingClientRect() : (opt.fallback && opt.fallback() || toEl).getBoundingClientRect());
    const size = opt.size || 26;
    for (let i = 0; i < n; i++) setTimeout(() => {
      const b = toR(), d = document.createElement('div'); d.className = 'tx-fly'; d.style.width = d.style.height = size + 'px'; d.innerHTML = img('chip');
      document.body.appendChild(d);
      const jx = (Math.random() - 0.5) * 22, jy = (Math.random() - 0.5) * 14, x0 = a.x - size / 2 + jx, y0 = a.y - size / 2 + jy, x1 = b.x - size / 2, y1 = b.y - size / 2;
      const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 40 - Math.random() * 30;
      d.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.7) rotate(0)', opacity: 0 }, { opacity: 1, offset: 0.12 },
        { transform: 'translate(' + mx + 'px,' + my + 'px) scale(1.15) rotate(200deg)', offset: 0.5 },
        { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.85) rotate(360deg)', opacity: 1, offset: 0.92 }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.5)', opacity: 0 }],
        { duration: opt.dur || 640, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' }).onfinish = () => { d.remove(); if (opt.land) opt.land(i); };
    }, (opt.delay || 0) + i * (opt.step || 70));
  }
  // a dark label pill on the thing it names ("khỏi" on the seat's runs, "lấy 27" on the card just taken);
  // el may be a function, resolved when the pill appears (after the redraw has put the card in its new place)
  function label(el0, text, cls, delay) {
    if (!el0) return;
    setTimeout(() => {
      const el = typeof el0 === 'function' ? el0() : el0;
      if (!el || !el.isConnected) return;
      const anims = el.getAnimations ? el.getAnimations().map(a => a.finished.catch(() => 0)) : [];
      Promise.all(anims).then(() => {
        if (!el.isConnected) return;
        const r = el.getBoundingClientRect(), d = document.createElement('div'); d.className = 'tx-lab ' + (cls || ''); d.textContent = text;
        document.body.appendChild(d);
        const w = d.offsetWidth, h = d.offsetHeight, run = el.closest && el.closest('.tx-run');
        let x = r.left + r.width / 2, y = r.top + r.height / 2;
        if (cls === 'take' && r.height >= 40) y = r.top + 3; // a big card: straddling its top edge, over the frame, above the number
        else if (cls === 'take' && run) { const R = run.getBoundingClientRect(); x = R.right + 4 + w / 2; } // a little seat card: beside its run, never on the header
        d.style.left = Math.max(w / 2 + 8, Math.min(innerWidth - w / 2 - 8, x)) + 'px';
        d.style.top = Math.max(h / 2 + 8, Math.min(innerHeight - h / 2 - 8, y)) + 'px';
        setTimeout(() => d.remove(), 1500);
      });
    }, delay || 0);
  }
  // Mèo Khỏi pops in for a moment by a place, says one line, and leaves
  function catPop(pose, el, text, opt) {
    if (!el) return;
    opt = opt || {};
    setTimeout(() => {
      if (!el.isConnected) return;
      const r = el.getBoundingClientRect(), d = document.createElement('div'); d.className = 'tx-catpop' + (opt.big ? ' big' : '') + (opt.cls ? ' ' + opt.cls : '');
      d.innerHTML = img(pose) + (text ? '<b>' + text + '</b>' : '');
      const W = innerWidth, s = opt.tv ? innerHeight * (opt.big ? 0.25 : 0.18) : opt.big ? 150 : 104;
      let x = r.left + r.width / 2 + (opt.dx || 0), y = r.top + r.height / 2 + (opt.dy || 0);
      const blk = !opt.tv && el.classList.contains('tx-seat') && el.closest('.tx-seats');
      if (blk) y = blk.getBoundingClientRect().bottom + s * 0.5; // phone: under the seats block, below that seat
      else if (el.classList.contains('tx-seat')) { // big screen: just off the seat, toward the middle, never on it
        const vx = W / 2 - x, vy = innerHeight / 2 - y, L = Math.hypot(vx, vy) || 1, push = r.height / 2 + s * 0.8;
        x += vx / L * push; y += vy / L * push;
      }
      const clampXY = () => { x = Math.max(s / 2 + 8, Math.min(W - s / 2 - 8, x)); y = Math.max(s / 2 + 60, Math.min(innerHeight - s / 2 - 100, y)); };
      clampXY();
      const sc = opt.tv ? '.tx-tv ' : '.pk-ph.tx ', dk = document.querySelector(sc + '.tx-deck'), sl = document.querySelector(sc + '.tx-slot');
      const avoid = [dk, sl].filter(Boolean).map(e => e.getBoundingClientRect());
      const hit = () => avoid.some(a => x + s * 0.45 > a.left && x - s * 0.45 < a.right && y + s * 0.62 > a.top && y - s * 0.55 < a.bottom);
      if (!opt.free && avoid.length === 2 && hit()) {
        const [D, L] = avoid, x0 = x, y0 = y;
        for (const nx of [(L.right + W) / 2, D.left / 2]) { x = nx; y = y0; clampXY(); if (!hit()) break; y = L.top + L.height / 2; clampXY(); if (!hit()) break; x = x0; y = y0; }
      }
      d.style.left = x + 'px'; d.style.top = y + 'px';
      document.body.appendChild(d); setTimeout(() => d.remove(), opt.ms || 1900);
    }, opt.delay || 0);
  }
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  // where the cat appears for a player: by their seat; for you (phone) beside the card, so it never covers your purse
  const catSpot = (name, me, tv) => (!tv && name === me ? slotEl(tv) : seatEl(name, tv));
  const catDx = (name, me, tv) => (!tv && name === me ? 100 : 0);
  const catOpt = (name, me, tv, o) => Object.assign({ dx: catDx(name, me, tv), tv, free: !tv && name === me }, o);
  // a taken card in its new home (your hand or their seat), once the redraw has put it there
  const cardIn = (name, c, tv) => () => { const s = seatEl(name, tv); return s && (s.querySelector('[data-k="c' + c + '"]') || s); };
  // the score change of a take floats up off the score: green when it went down (or held), terracotta when it went up
  function scorePop(name, d, tv) {
    const s = seatEl(name, tv), el = s && s.querySelector('.tx-msc, .tx-sc');
    if (!el || !el.isConnected) return;
    const r = el.getBoundingClientRect(), b = document.createElement('div');
    b.className = 'tx-delta' + (d <= 0 ? ' good' : ' bad'); b.textContent = (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d);
    b.style.left = (r.left + r.width / 2) + 'px'; b.style.top = (r.bottom + (tv ? r.height * 0.3 : 4)) + 'px'; // fully under the plate (CSS anchors its top)
    document.body.appendChild(b); setTimeout(() => b.remove(), 1600);
    if (window.CardTable) CardTable.slam(el, 1);
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, loud = tv || !quiet, me = v.me;
    const buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    evs.forEach(e => {
      if (e.type === 'flip') {
        if (loud) A.sfx(e.first ? 'deal' : 'flip', 0.6);
        if (!tv && e.by === me) at(350, () => { A.sfx('yourturn', 0.7); buzz([50, 30, 50]); });
      } else if (e.type === 'pass') {
        const from = purse(e.who, tv), to = slotEl(tv), mine = e.who === me;
        flyCoins(from, to, 1, { dur: 560, land: () => { if (loud || mine) A.sfx('coin', 0.55); const s = slotEl(tv); if (s && CT) CT.slam(s.querySelector('.tx-pile') || s, 1); } });
        if (mine) A.sfx('chip', 0.5);
        label(() => { const s = seatEl(e.who, tv); return s && (s.querySelector('.tx-runs') || s.querySelector('.tx-sr, .tx-hand') || s); }, e.auto ? 'hết giờ · khỏi' : 'khỏi', 'pass');
        if (e.chips === 0) { // the purse is empty: from now on this player must take
          at(450, () => { if (loud || mine) A.sfx('skip', 0.5); });
          catPop('cat-chaytui', catSpot(e.who, me, tv), mine ? 'Bạn cháy túi!' : 'Cháy túi!', catOpt(e.who, me, tv, { delay: 420 }));
          if (mine) buzz([80, 40, 80]);
        }
        // the second full lap round the table: the pile is getting serious
        if (e.around && e.pot >= 2 * v.players.length && tx.lapCard !== v.game + ':' + e.card) {
          tx.lapCard = v.game + ':' + e.card;
          catPop('cat-khoi', slotEl(tv), 'Vòng ' + Math.round(e.pot / v.players.length) + '!', { delay: 650, dx: tv ? innerHeight * 0.3 : 95, dy: -10, tv, free: !tv });
          if (loud) at(650, () => A.sfx('boing', 0.35));
        }
        if (!tv && v.myTurn && !mine) at(500, () => { A.sfx('yourturn', 0.6); buzz([50, 30, 50]); });
      } else if (e.type === 'take') {
        const mine = e.who === me, to = purse(e.who, tv) || seatEl(e.who, tv), from = slotEl(tv);
        const n = Math.min(e.pot, 16);
        if (n) flyCoins(from, to, n, { delay: 120, step: n > 8 ? 45 : 70, dur: 620, land: i => { if ((loud || mine) && i % 3 === 0) A.sfx('coin', 0.4); }, fallback: () => seatEl(e.who, tv) });
        if (loud || mine) A.sfx(e.pot >= 6 ? 'chipsWin' : e.pot ? 'chips' : 'snap', 0.7);
        label(cardIn(e.who, e.card, tv), 'lấy ' + e.card, 'take', 620);
        at(700, () => scorePop(e.who, e.cost - e.pot, tv));
        if (e.cost <= 0) at(640, () => { // the card joined a run (or bridged two): the run flashes green
          const c = cardIn(e.who, e.card, tv)(), run = c && c.closest && c.closest('.tx-run');
          if (run) { run.classList.remove('joined'); void run.offsetWidth; run.classList.add('joined'); }
        });
        const ouch = e.cost - e.pot;
        const painful = ouch >= 18 || (e.forced && ouch >= 12);
        if (e.pot >= 8 && ouch <= 5) { // a fat pile that paid for the card: the cat hugs it, coins everywhere
          catPop('cat-lay', catSpot(e.who, me, tv), mine ? 'Bạn ăn đậm!' : 'Ăn đậm!', catOpt(e.who, me, tv, { delay: 500, big: e.pot >= 14 }));
          if (mine || tv) at(700, () => CT && CT.confetti(e.pot >= 14 ? 70 : 30));
          if (mine) buzz([40, 30, 40, 30, 90]);
        } else if (painful) { // a painful card: the cat sweats
          catPop('cat-hoang', catSpot(e.who, me, tv), e.forced ? 'Hết xu, phải ôm!' : 'Ôm ' + e.card + '!', catOpt(e.who, me, tv, { delay: 500 }));
          at(450, () => { if (loud || mine) A.sfx('thump', 0.7); if (CT && (tv || !quiet || mine)) CT.shake(1, mine); });
          if (mine) buzz([200, 60, 120]);
        } else if (e.pot >= 8) { // a fat pile on a costly card: no party, the cat weighs it up
          catPop('cat-nghi', catSpot(e.who, me, tv), e.pot + ' xu, mà +' + ouch + ' điểm', catOpt(e.who, me, tv, { delay: 500 }));
        } else if (e.cost < 0 && (loud || mine)) at(500, () => A.sfx('wild', 0.4)); // a card that bridges two runs: points go down
      } else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(me) >= 0, n = v.players.length;
        for (let i = 0; i < n; i++) at(700 + i * 900, () => { if (loud) A.sfx('flip', 0.55); });
        for (let i = 0; i < n; i++) at(700 + i * 900 + 650, () => { if (loud) A.sfx('coin', 0.45); });
        at(700 + n * 900 + 150, () => {
          if (loud || won) { A.sfx('thump', 0.7); A.sfx('win', 0.8); }
          const st = document.querySelector((tv ? '.tx-tv' : '.pk-ph.tx') + ' .tx-stamp'); if (st && CT) CT.slam(st, 2);
          if (tv || won) CT && CT.confetti(110);
        });
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'tx-guide') { tx.guide = !tx.guide; ctx.render(); return; }
    if (a === 'tx-fold') { if (tx.fold) tx.fold.open = !tx.fold.open; ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'tx-pass') { if (!v.myTurn || v.myChips < 1) return; ctx.send({ type: 'pass' }); return; }
    if (a === 'tx-take') { if (!v.myTurn) return; K().sfx('knock', 0.4); ctx.send({ type: 'take' }); }
  }
  function lobbyOptsHTML(v, attr) {
    const o = v.txOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o), n = (v.claims || []).length;
    const chips = n >= 3 && n <= 7 ? (n <= 5 ? 11 : n === 6 ? 9 : 7) : null;
    return '<div class="pk-opts">' + '<p class="tx-lobline">' + (chips ? 'Bàn ' + n + ' người: <b>' + chips + ' xu</b> mỗi người' : 'Cần 3–7 người') + '</p>' +
      R('turnSec', 'Mỗi lượt', [[8, '8s'], [12, '12s'], [20, '20s']]) + '</div>';
  }

  window.ThoiKhoiUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { tx.rerender = rerender; const L0 = tx.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); tx.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording (record.mjs GEN_AUTO): human-ish pace; a take waits out its beat; Nam's moves are real taps
    recGap: 1500,
    recGapFor: (S, m) => (m.type === 'take' ? 2400 : 1300),
    recTap: m => { const b = document.querySelector('[data-act=tx-' + (m.type === 'take' ? 'take' : 'pass') + ']'); if (!b || b.disabled) return false; b.click(); return true; }
  };
})();
