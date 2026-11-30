/* Tá Lả · Phỏm and Sâm Lốc — phone and big-screen UI, sharing the painted cards, seats, felt, action bar and clock with
   Poker (games/poker/ui.js). The shell routes data-act="tl-…" / "sm-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const PK = () => window.PokerUI;
  const card = (c, o) => PK().card(c, o);
  const esc = s => K().esc(s);
  const fmt = n => (n == null ? '' : Number(n).toLocaleString('vi-VN'));
  const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + fmt(Math.abs(n));
  const place = n => n ? n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th') : '';
  const lab = c => (c[0] === 'T' ? '10' : c[0]) + { s: '♠', h: '♥', d: '♦', c: '♣' }[c[1]];
  const backs = n => '<span class="cg-backs">' + Array.from({ length: Math.min(n, 10) }, (_, i) => '<i style="--i:' + i + '"></i>').join('') + '<b>' + n + '</b></span>';
  const seatPos = (i, n) => { const th = (90 + i * 360 / n) * Math.PI / 180; return { x: 50 + 44 * Math.cos(th), y: 50 + 40 * Math.sin(th) }; };
  function splash(kind, title, sub, tv, size) { PK().splash(kind, { title, sub, tv, size: size || 'big' }); }
  function seatsStrip(v, extra) {
    const A = K();
    return '<div class="pk-seats cg-seats">' + v.players.map(p => '<div class="pk-seat' + (p.name === v.turn ? ' turn' : '') + (p.name === v.me ? ' mine' : '') + (extra.cls ? extra.cls(p) : '') + '">' +
      A.av(p.name, 'sm') + '<span class="ps-n">' + esc(p.name) + '</span><span class="ps-c ' + (p.chips > 0 ? 'up' : p.chips < 0 ? 'down' : '') + '">' + signed(p.chips) + '</span>' +
      (extra.under ? extra.under(p) : '') +
      (p.name === v.turn && v.ms != null ? '<i class="ps-t" style="animation-duration:' + v.total + 'ms;animation-delay:-' + (v.total - v.ms) + 'ms"></i>' : '') + '</div>').join('') + '</div>';
  }
  function waitLine(v, ctx, doing) {
    const A = K();
    if (v.result && v.nextMs != null) return '<p class="pk-status">' + A.icon('timer') + ' Next hand in <b class="secs" data-end="' + (ctx.receivedAt + v.nextMs) + '"></b></p>';
    if (v.turn) return '<div class="pk-status">' + A.av(v.turn, 'sm') + ' <b>' + esc(v.turn) + '</b> ' + (doing || 'is thinking…') + (v.ms != null ? A.tbar(ctx.receivedAt + v.ms, v.total) : '') + '</div>';
    return '';
  }
  function overHTML(v, me, tvMode) {
    const A = K(), ranked = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99));
    return '<div class="pk-over' + (tvMode ? ' tv' : '') + '"><img class="pk-crown" src="art/poker/win.webp?v=1" alt=""><h2>' + A.av(v.winner, 'lg') + '<span>' + (v.winner === me ? 'You win' : esc(v.winner) + ' wins') + ' the game!</span></h2>' +
      '<ol class="pk-rank">' + ranked.map(p => '<li class="' + (p.name === me ? 'mine' : '') + '"><b class="n">' + (['Nhất', 'Nhì', 'Ba', 'Bét', 'Bét'][p.place - 1] || place(p.place)) + '</b>' + A.av(p.name, 'sm') + '<span>' + esc(p.name) + '</span><small class="' + (p.chips > 0 ? 'up' : p.chips < 0 ? 'down' : '') + '">' + signed(p.chips) + '</small></li>').join('') + '</ol>' +
      '<p class="pk-stats">' + v.handNo + ' ván · ' + v.handNo + (v.handNo === 1 ? ' hand' : ' hands') + '</p>' + (tvMode ? '' : '<button class="btn big" data-act="again">' + A.icon('again') + ' Về phòng chờ<small> · back to the waiting room</small></button>') + '</div>';
  }
  function optsRow(v, attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  const lastSeen = {};
  // TV + phone: remember when things happened, so re-renders keep animations continuous
  function fresh(key, ms) { return lastSeen[key] && Date.now() - lastSeen[key] < (ms || 1400); }

  /* =====================================================================
     TÁ LẢ · PHỎM
     ===================================================================== */
  const tl = { sel: null, hand: 0 };
  function tlMat(v, p, big) { // what a player has thrown (in order) and what they ate (gold)
    return '<div class="tl-mat' + (big ? ' big' : '') + '">' + (p.eaten.length ? '<span class="tl-eaten">' + p.eaten.map(c => card(c, { cls: 'xs eat' })).join('') + '</span>' : '') +
      '<span class="tl-disc">' + (p.discards.length ? p.discards.map((c, i) => card(c, { cls: 'xs' + (v.last && v.last.by === p.name && i === p.discards.length - 1 ? ' last' : '') })).join('') : '<i class="tl-none">—</i>') + '</span></div>';
  }
  function tlHand(v) { // my hand grouped as I would lay it: each phỏm boxed, the loose cards (rác) after
    const lay = v.lay || { melds: [], left: v.hand }, o = v.options, throwable = o && o.step === 'discard' ? o.throwable : null;
    const one = c => '<button class="tl-c' + (tl.sel === c ? ' sel' : '') + (v.newCard === c ? ' new' : '') + (v.eaten.indexOf(c) >= 0 ? ' eaten' : '') + (throwable && throwable.indexOf(c) < 0 ? ' locked' : '') + '" data-act="tl-pick" data-c="' + c + '"' + (throwable ? '' : ' tabindex="-1"') + '>' + card(c) + '</button>';
    return '<div class="tl-hand">' + lay.melds.map(m => '<div class="tl-group phom"><small>Phỏm</small><div>' + m.map(one).join('') + '</div></div>').join('') +
      (lay.left.length ? '<div class="tl-group rac"><small>Rác · ' + lay.pts + ' điểm</small><div>' + lay.left.map(one).join('') + '</div></div>' : '') + '</div>';
  }
  function tlPhone(v, ctx) {
    const me = v.me, mine = v.players.find(p => p.name === me), o = v.options, A = K();
    if (v.handNo !== tl.hand) { tl.hand = v.handNo; tl.sel = null; }
    if (tl.sel && v.hand.indexOf(tl.sel) < 0) tl.sel = null;
    if (v.phase === 'over') return '<section class="pk-ph cg">' + overHTML(v, me) + '</section>';
    let h = '<section class="pk-ph cg' + (o ? ' myturn' : '') + '">';
    h += '<div class="pk-info"><span>Hand <b>' + v.handNo + '/' + v.hands + '</b></span><span>Vòng <b>' + v.round + '/4</b></span><span>🂠 <b>' + v.deck + '</b></span><button class="pk-guide-btn" data-act="tl-guide">Rules</button></div>';
    if (!mine) h += '<p class="pk-watch">👀 You’re watching this game — you can join the next one.</p>';
    h += seatsStrip(v, { cls: p => (p.first ? ' first' : ''), under: p => '<span class="ps-l">' + (v.result ? '' : '🂠 ' + p.cards) + (p.eaten.length ? ' · <b class="gold">ăn ' + p.eaten.length + '</b>' : '') + '</span>' });
    // the mats: each player's discards in order (the newest one, the one you could eat, is lifted)
    h += '<div class="pk-felt tl-felt">' + v.players.map(p => '<div class="tl-row' + (v.last && v.last.by === p.name ? ' hot' : '') + '"><span class="tl-who">' + A.av(p.name, 'sm') + '</span>' + tlMat(v, p) + '</div>').join('') +
      (v.result ? tlResult(v, me) : '') + '</div>';
    if (mine && v.hand.length) h += '<div class="tl-mine">' + tlHand(v) + '</div>';
    h += '<p class="pk-feed">' + tlFeed(v) + '</p>';
    h += '<div class="pk-act">' + tlActions(v, ctx) + '</div>';
    return h + '</section>';
  }
  function tlFeed(v) {
    const e = (v.events || []).filter(x => ['discard', 'eat', 'draw', 'deal', 'u', 'show'].indexOf(x.type) >= 0).pop();
    if (!e) return '&nbsp;';
    const who = n => (n === v.me ? 'Bạn' : esc(n));
    return {
      discard: () => '<b>' + who(e.by) + ' đánh ' + lab(e.card) + '</b> <span>throws ' + lab(e.card) + '</span>',
      eat: () => '<b>' + who(e.by) + ' ăn ' + lab(e.card) + (e.chot ? ' — chốt!' : '') + '</b> <span>eats ' + esc(e.from) + '’s card (+' + e.pay + ')</span>',
      draw: () => '<b>' + who(e.by) + ' bốc</b> <span>draws</span>',
      deal: () => '<b>Ván ' + e.hand + '</b> <span>' + esc(e.first) + ' goes first</span>',
      u: () => '<b>' + who(e.who) + ' Ù!</b> <span>every card in phỏm</span>',
      show: () => '<b>Hạ bài</b> <span>everyone lays down</span>'
    }[e.type]();
  }
  function tlActions(v, ctx) {
    const o = v.options, A = K();
    if (v.result && v.nextMs != null && v.me && v.inGame) {
      const done = v.ready.indexOf(v.me) >= 0;
      return '<div class="pk-turn"><div class="pk-btns cols2"><p class="pk-status">' + A.icon('timer') + ' Next hand in <b class="secs" data-end="' + (ctx.receivedAt + v.nextMs) + '"></b></p>' +
        '<button class="btn' + (done ? ' ghost' : '') + '" data-act="tl-ready"' + (done ? ' disabled' : '') + '>' + (done ? 'Chờ…' : 'Sẵn sàng') + ' · ' + v.ready.length + '/' + v.players.length + '<small>' + (done ? 'waiting for the others' : 'ready for the next hand') + '</small></button></div></div>';
    }
    if (!o) return waitLine(v, ctx, v.step === 'draw' ? 'is drawing or eating…' : 'is choosing a card to throw…');
    const end = ctx.receivedAt + v.ms;
    if (o.step === 'draw') return '<div class="pk-turn">' + A.tbar(end, v.total, 'Your turn') + '<div class="pk-btns cols2">' +
      (o.eat ? '<button class="btn pk-check" data-act="tl-eat">Ăn ' + lab(o.eat) + '<small>→ phỏm ' + (o.eatMeld ? o.eatMeld.map(lab).join(' ') : '') + '</small></button>' : '<button class="btn ghost" disabled>Ăn<small>' + (v.last ? lab(v.last.card) + ' makes no phỏm' : 'nothing to eat') + '</small></button>') +
      '<button class="btn" data-act="tl-draw"' + (o.draw ? '' : ' disabled') + '>Bốc<small>Draw from the deck</small></button></div></div>';
    return '<div class="pk-turn">' + A.tbar(end, v.total, tl.sel ? 'Throw ' + lab(tl.sel) + '?' : 'Pick a card to throw') + '<div class="pk-btns cols2">' +
      (o.u ? '<button class="btn tl-u" data-act="tl-u">Ù!<small>Win now</small></button>' : '') +
      '<button class="btn' + (tl.sel ? '' : ' ghost') + '" data-act="tl-throw"' + (tl.sel ? '' : ' disabled') + '>Đánh ' + (tl.sel ? lab(tl.sel) : '') + '<small>Throw</small></button></div></div>';
  }
  const PARTS = { place: 'hạng', an: 'ăn', biAn: 'bị ăn', mom: 'móm', u: 'Ù', den: 'đền' };
  function tlResult(v, me, ctx) {
    const r = v.result, n = r.rows.length, since = lastSeen.tlres ? Date.now() - lastSeen.tlres : 1e9;
    const sentTo = (row, c) => { const x = (row.recv || []).find(s => s.card === c); return x ? ' sent" title="gửi by ' + esc(x.from) : ''; };
    return '<div class="tl-res">' + r.rows.map((x, i) => '<div class="tl-rr' + (x.place === 1 ? ' win' : '') + (x.name === me ? ' mine' : '') + (x.mom ? ' mom' : '') + '" style="--d:' + ((n - 1 - i) * 700 - since) + 'ms">' +
      '<b class="n">' + (x.place ? ['Nhất', 'Nhì', 'Ba', 'Bét'][Math.min(x.place - 1, 3)] : '') + '</b>' + K().av(x.name, 'sm') + '<span class="tl-rn">' + (x.name === me ? 'Bạn' : esc(x.name)) + '</span>' +
      '<span class="tl-rm">' + x.melds.map(m => '<span class="tl-rg">' + m.map(c => card(c, { cls: 'xs' + sentTo(x, c) })).join('') + '</span>').join('') +
      (x.left.length ? '<span class="tl-rg rac"><small>rác</small>' + x.left.map(c => card(c, { cls: 'xs' })).join('') + '</span>' : '') +
'</span>' +
      '<span class="tl-rp">' + (r.u === x.name ? '<b class="gold">Ù!</b>' : x.mom ? '' : x.pts != null ? x.pts + ' điểm' : '') +
      (x.sent && x.sent.length ? '<small>gửi ' + x.sent.map(s => lab(s.card) + ' → ' + esc(s.to)).join(' · ') + '</small>' : '') + '</span>' +
      '<span class="tl-rnet ' + (x.net > 0 ? 'up' : x.net < 0 ? 'down' : '') + '">' + signed(x.net) +
      '<small>' + Object.keys(x.parts || {}).filter(k => x.parts[k]).map(k => PARTS[k] + ' ' + signed(x.parts[k])).join(' · ') + '</small></span>' +
      (x.mom ? '<i class="tl-stamp">MÓM</i>' : '') + '</div>').join('') +
      (r.den ? '<p class="tl-den">💸 ' + esc(r.den) + ' đền làng — fed the card ' + esc(r.u) + ' Ù’d on, pays for everyone</p>' : '') + '</div>';
  }
  function tlGuide() {
    return '<div class="pk-rules"><p><b>Tá Lả · Phỏm.</b> 9 cards each (10 for whoever starts). On your turn <b>eat</b> (ăn) the card the player before you just threw — only if it makes a <b>phỏm</b> with your cards — or <b>draw</b> (bốc), then <b>throw</b> (đánh) one card. Four rounds of throws.</p>' +
      '<p><b>Phỏm</b> = 3+ of a rank (' + ['7s', '7h', '7d'].map(c => card(c, { cls: 'xs' })).join('') + ') or 3+ in a row of one suit (' + ['4h', '5h', '6h'].map(c => card(c, { cls: 'xs' })).join('') + '; A is low, no K-A).</p>' +
      '<p>After round 4 everyone lays down their phỏm and attaches (gửi) cards to others’ phỏm. Lowest points left wins (A=1 … K=13). <b>Móm</b> (no phỏm) comes last. <b>Ù</b>: every card in phỏm — you win at once.</p>' +
      '<p>Chips: an eaten card costs its thrower 1 (the last-round <b>chốt</b> costs 4). Nhì pays the winner 1, ba 2, bét 3, móm 4. Ù: everyone pays 5.</p></div>';
  }
  function tlTV(v) {
    const A = K(), n = v.players.length;
    if (v.phase === 'over') return '<main class="pk-tv over">' + overHTML(v, null, true) + '</main>';
    const seats = v.players.map((p, i) => {
      const s = seatPos(i, n);
      return '<div class="pk-s cg-s' + (p.name === v.turn ? ' turn' : '') + (v.result && v.result.rows.find(r => r.name === p.name && r.place === 1) ? ' win' : '') + '" style="--x:' + s.x.toFixed(1) + '%;--y:' + s.y.toFixed(1) + '%">' +
        '<div class="pk-s-plate">' + A.av(p.name, 'lg') + (p.name === v.turn && v.ms != null ? '<i class="pk-ring" style="animation-duration:' + v.total + 'ms;animation-delay:-' + (v.total - v.ms) + 'ms"></i>' : '') +
        '<div class="pk-s-txt"><b>' + esc(p.name) + (p.first ? ' <small class="first">đi đầu</small>' : '') + '</b><span class="' + (p.chips < 0 ? 'down' : '') + '">' + signed(p.chips) + '</span></div>' + (v.result ? '' : backs(p.cards)) + '</div>' +
        tlMat(v, p, true) + '</div>';
    }).join('');
    return '<main class="pk-tv cg-tv' + (v.result ? ' res' : '') + '"><div class="pk-table"><div class="pk-rim"></div>' + seats +
      '<div class="pk-center cg-center">' +
      (v.result ? tlResult(v, null) : '<div class="tl-deck">' + card(null, { cls: 'sm' }) + '<b>' + v.deck + '</b></div><div class="pk-hinfo">Vòng ' + v.round + '/4 · Hand ' + v.handNo + '/' + v.hands + '</div>' +
        (v.last ? '<div class="tl-last' + (fresh('tlthrow') ? ' slap' : '') + '">' + card(v.last.card) + '<span>' + esc(v.last.by) + ' threw · ' + (v.turn ? esc(v.turn) + ' may eat it' : '') + '</span></div>' : '')) +
      '</div></div><aside class="pk-side"><h3>Log</h3><ol class="pk-log">' + v.log.slice(-10).reverse().map(l => '<li>' + esc(l) + '</li>').join('') + '</ol></aside></main>';
  }
  function tlEvents(evs, v, ctx, first, tvMode) {
    if (first) return;
    const A = K(), me = v.me, quiet = !tvMode && v.tvs;
    evs.forEach(e => {
      const mine = e.by === me || e.who === me;
      if (e.type === 'discard') { lastSeen.tlthrow = Date.now(); if (!quiet || mine) A.sfx('flick', 0.5); }
      else if (e.type === 'draw') { if (!quiet || mine) A.sfx('draw', 0.4); }
      else if (e.type === 'eat') { if (!quiet || mine || e.from === me) A.sfx(e.chot ? 'attack' : 'steal', 0.6); if (e.chot || e.from === me || mine) splash('allin', esc(e.by) + ' ăn ' + (e.chot ? 'chốt!' : lab(e.card)), (e.from === me ? 'you pay ' : esc(e.from) + ' pays ') + e.pay, tvMode, e.chot ? 'big' : 'mid'); }
      else if (e.type === 'u' && e.den === me) { lastSeen.tlres = Date.now() - 1e5; A.sfx('explode', 0.6); splash('bust', 'Bạn đền làng!', 'you fed the card ' + esc(e.who) + ' Ù’d on — −' + e.gain, tvMode, 'big'); if (ctx && ctx.buzz) ctx.buzz([300, 100, 300]); }
      else if (e.type === 'u') { lastSeen.tlres = Date.now() - 1e5; A.sfx('win', 1); splash('win', esc(e.who) + ' Ù!', 'every card in phỏm (+' + e.gain + ')' + (e.den ? ' — ' + esc(e.den) + ' đền làng' : ''), tvMode, 'big'); if (ctx && ctx.buzz) ctx.buzz([200, 80, 200, 80, 400]); }
      else if (e.type === 'show') {
        lastSeen.tlres = Date.now(); A.sfx('draw', 0.5);
        const n = v.players.length;
        setTimeout(() => { A.sfx('win', e.winner === me ? 0.8 : 0.45); splash('win', (e.winner === me ? 'Bạn' : esc(e.winner)) + ' về nhất!', 'hạ bài — lowest points', tvMode, e.winner === me || tvMode ? 'big' : 'mid'); }, (n - 1) * 700 + 300);
        const mom = v.result && v.result.rows.find(r => r.mom);
        if (mom) setTimeout(() => A.sfx('miss', 0.6), 200);
      }
      else if (e.type === 'ucan' && e.who === me) { A.toast('🎉 <b>Ù!</b> Every card fits a phỏm — tap Ù to win'); if (ctx && ctx.buzz) ctx.buzz([100, 50, 100]); }
      else if (e.type === 'gameover') A.sfx('win', 0.9);
    });
  }
  function tlAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'tl-guide') { tl.guide = !tl.guide; ctx.render(); return; }
    if (a === 'tl-ready') { ctx.send({ type: 'ready' }); return; }
    if (!v || !v.options) return;
    if (a === 'tl-pick') { if (v.options.step !== 'discard') return; const c = el.dataset.c; tl.sel = tl.sel === c ? null : c; K().sfx('blip', 0.5); ctx.render(); return; }
    if (a === 'tl-eat') ctx.send({ type: 'eat' });
    else if (a === 'tl-draw') ctx.send({ type: 'draw' });
    else if (a === 'tl-u') ctx.send({ type: 'u' });
    else if (a === 'tl-throw' && tl.sel) { ctx.send({ type: 'discard', card: tl.sel }); tl.sel = null; }
  }
  const TalaUI = {
    phone: tlPhone, tvHTML: v => tlTV(v), onAct: tlAct,
    onEvents: (evs, v, ctx, first) => tlEvents(evs, v, ctx, first, false),
    tvEvents: (evs, v, first) => tlEvents(evs.filter(e => e.seq > (lastSeen.tlSeq || 0)), v, null, first, true) || (lastSeen.tlSeq = evs.length ? evs[evs.length - 1].seq : lastSeen.tlSeq),
    phoneModal: () => tl.guide ? '<div class="modal-bg" data-act="tl-guide"><div class="modal"><h3>Tá Lả · Phỏm — rules</h3>' + tlGuide() + '<button class="btn ghost" data-act="tl-guide">Close</button></div></div>' : '',
    lobbyOptsHTML: (v, attr) => '<div class="pk-opts">' + optsRow(v, attr, 'hands', 'Hands per game', [[4, '4'], [6, '6'], [10, '10']], v.tlOpts || {}) + optsRow(v, attr, 'turnSec', 'Turn clock', [[20, '20s'], [30, '30s'], [45, '45s']], v.tlOpts || {}) + '</div>',
    rulesHTML: tlGuide
  };

  /* =====================================================================
     SÂM LỐC
     ===================================================================== */
  const sm = { sel: [], hand: 0, guide: false };
  const SMK = { single: ['Rác', 'Single'], pair: ['Đôi', 'Pair'], triple: ['Sám', 'Three'], quad: ['Tứ quý', 'Four of a kind'], straight: ['Sảnh', 'Straight'] };
  function smCheck(v) { // what my selection is, and whether it can go on the table now
    const S = window.Sam, k = sm.sel.length ? S.kindOf(sm.sel) : null;
    if (!sm.sel.length) return { ok: false, text: v.options && v.options.lead ? 'You lead — play anything' : v.trick ? 'Beat ' + SMK[v.trick.kind][0] + ' ' + v.trick.cards.map(lab).join(' ') + ' or pass' : '' };
    if (!k) return { ok: false, text: 'Not a play — singles, pairs, sám, tứ quý or a straight of 3+ (A-2-3 yes, K-A-2 no)' };
    const tk = v.trick && window.Sam.kindOf(v.trick.cards);
    if (tk && !S.beats(tk, k)) return { ok: false, text: SMK[k.kind][0] + ' is too low' + (tk.kind !== k.kind ? ' — need ' + SMK[tk.kind][0] + (tk.kind === 'straight' ? ' of ' + tk.n : '') : '') };
    const chop = tk && k.kind === 'quad' && tk.kind === 'single' && tk.top === 12;
    return { ok: true, text: chop ? '🪓 Tứ quý chặt heo!' : SMK[k.kind][0] + ' ' + sm.sel.map(lab).join(' ') + (tk ? ' — beats it' : '') };
  }
  function smTrick(v, big) {
    if (!v.trick) {
      const lt = v.lastTrick, sweep = lt && fresh('smtrick', 1100);
      const ti = lt ? v.players.findIndex(p => p.name === lt.by) : -1, sp = ti >= 0 ? seatPos(ti, v.players.length) : { x: 50, y: 10 };
      return '<div class="sm-trick empty">' + (sweep ? '<div class="sm-sweep' + (big ? ' tv' : '') + '" style="--d:' + (lastSeen.smtrick - Date.now()) + 'ms;--dx:' + (sp.x - 50).toFixed(1) + ';--dy:' + (sp.y - 50).toFixed(1) + '">' + lt.cards.slice(-6).map(c => card(c, { cls: big ? 'sm' : 'xs' })).join('') + '<small>→ ' + esc(lt.by) + '</small></div>' : '') +
        '<span>' + (v.turn ? (v.turn === v.me ? 'You lead' : esc(v.turn) + ' leads') + ' — anything goes' : '') + '</span></div>';
    }
    const pile = v.pile.slice(-4, -1);
    return '<div class="sm-trick' + (big ? ' big' : '') + '">' + (pile.length ? '<div class="sm-pile">' + pile.map((x, i) => '<span class="sm-prev" style="--i:' + i + '">' + x.cards.map(c => card(c, { cls: big ? 'sm' : 'xs' })).join('') + '</span>').join('') + '</div>' : '') +
      '<div class="sm-top' + (fresh('smplay') ? ' slap' : '') + '">' + v.trick.cards.map(c => card(c, { cls: big ? '' : 'sm' })).join('') + '</div>' +
      '<span class="sm-by">' + esc(v.trick.by) + ' · <b>' + v.trick.name[0] + '</b> ' + v.trick.name[1] + '</span></div>';
  }
  function smPhone(v, ctx) {
    const me = v.me, mine = v.players.find(p => p.name === me), o = v.options, A = K();
    if (v.handNo !== sm.hand) { sm.hand = v.handNo; sm.sel = []; }
    sm.sel = sm.sel.filter(c => v.hand.indexOf(c) >= 0);
    if (v.phase === 'over') return '<section class="pk-ph cg">' + overHTML(v, me) + '</section>';
    let h = '<section class="pk-ph cg sm' + (o && !o.sam ? ' myturn' : '') + '">';
    h += '<div class="pk-info"><span>Hand <b>' + v.handNo + '/' + v.hands + '</b></span>' + (v.sam ? '<span class="sm-samtag">📣 ' + esc(v.sam) + ' báo Sâm</span>' : '') + '<button class="pk-guide-btn" data-act="sm-guide">Rules</button></div>';
    if (!mine) h += '<p class="pk-watch">👀 You’re watching this game — you can join the next one.</p>';
    h += seatsStrip(v, { cls: p => (p.passed ? ' folded' : '') + (p.one ? ' one' : ''), under: p => '<span class="ps-l">' + (v.step === 'sam' ? (p.saidNo ? '<b class="up">Không ✓</b>' : '…') : (p.one ? '<b class="down">báo 1!</b>' : '🂠 <b>' + p.cards + '</b>') + (p.passed ? ' · bỏ' : '')) + '</span>' });
    h += '<div class="pk-felt sm-felt">' + smTrick(v) + (v.result ? smResult(v, me) : '') + '</div>';
    if (mine && v.hand.length && !v.result) {
      const chk = o && !o.sam ? smCheck(v) : null;
      h += '<div class="sm-hand">' + v.hand.map((c, i) => '<button class="sm-c' + (sm.sel.indexOf(c) >= 0 ? ' sel' : '') + '" style="--i:' + i + ';--n:' + v.hand.length + '" data-act="sm-pick" data-c="' + c + '">' + card(c) + '</button>').join('') + '</div>' +
        (chk ? '<p class="sm-check ' + (chk.ok ? 'ok' : '') + '">' + chk.text + '</p>' : '');
    }
    h += '<p class="pk-feed">' + smFeed(v) + '</p>';
    h += '<div class="pk-act">' + smActions(v, ctx) + '</div>';
    return h + '</section>';
  }
  function smFeed(v) {
    const e = (v.events || []).filter(x => ['play', 'pass', 'trick', 'chop', 'one', 'sam', 'deal'].indexOf(x.type) >= 0).pop();
    if (!e) return '&nbsp;';
    const who = n => (n === v.me ? 'Bạn' : esc(n));
    return {
      play: () => '<b>' + who(e.by) + ' đánh ' + SMK[e.kind][0] + ' ' + e.cards.map(lab).join(' ') + '</b>',
      pass: () => '<b>' + who(e.by) + ' bỏ lượt</b> <span>passes</span>',
      trick: () => '<b>' + who(e.by) + ' ăn vòng</b> <span>takes the trick and leads</span>',
      chop: () => '<b>' + who(e.by) + ' chặt heo!</b> <span>' + esc(e.victim) + ' pays ' + e.pay + '</span>',
      one: () => '<b>' + who(e.who) + ' báo 1!</b> <span>one card left</span>',
      sam: () => '<b>' + who(e.who) + ' báo Sâm!</b> <span>promises to go out unbeaten</span>',
      deal: () => '<b>Ván ' + e.hand + '</b> <span>' + esc(e.lead) + ' leads</span>'
    }[e.type]();
  }
  function smActions(v, ctx) {
    const o = v.options, A = K();
    if (o && o.sam) return '<div class="pk-turn sm-ask">' + A.tbar(ctx.receivedAt + v.ms, v.total, 'Báo Sâm?') + '<p class="hint">Promise to play out all 10 cards without anyone beating you: +20 from each player — or pay 20 to each if someone does.</p>' +
      '<div class="pk-btns cols2"><button class="btn ghost" data-act="sm-nosam"' + (o.said ? ' disabled' : '') + '>' + (o.said ? 'Waiting for others…' : 'Không · No') + '</button><button class="btn tl-u" data-act="sm-sam">📣 Báo Sâm!</button></div></div>';
    if (!o) return waitLine(v, ctx, v.step === 'sam' ? 'Báo Sâm? Everyone decides…' : 'is thinking…');
    const chk = smCheck(v), end = ctx.receivedAt + v.ms;
    const duty = o.block ? '<p class="sm-duty">☝️ ' + esc(o.block) + ' báo 1 — đánh lá cao nhất (' + lab(o.high) + ')! <small>Play your highest single or a combo, or pay for everyone if they go out</small></p>' : '';
    return duty + '<div class="pk-turn">' + A.tbar(end, v.total, o.lead ? 'You lead' : 'Your turn') + '<div class="pk-btns">' +
      (o.canPass ? '<button class="btn pk-fold" data-act="sm-pass">Bỏ lượt<small>Pass</small></button>' : '<button class="btn ghost" data-act="sm-hint"' + (o.hint ? '' : ' disabled') + '>Gợi ý<small>Hint</small></button>') +
      (o.canPass ? '<button class="btn ghost" data-act="sm-hint"' + (o.hint ? '' : ' disabled') + '>Gợi ý<small>Hint</small></button>' : '') +
      '<button class="btn' + (chk.ok ? ' pk-check' : '') + '" data-act="sm-play"' + (chk.ok ? '' : ' disabled') + '>Đánh<small>Play</small></button></div></div>';
  }
  function smResult(v, me) {
    const r = v.result, how = { out: 'về nhất · goes out first', sam: 'ăn Sâm! · made Sâm', samfail: 'chặn Sâm · broke ' + esc(r.loser || '') + '’s Sâm', toitrang: 'tới trắng — ' + esc(r.why || '') }[r.how];
    const wp = v.players.find(p => p.name === r.winner);
    return '<div class="pk-result"><div class="pr-row win">' + K().av(r.winner, 'sm') + '<span><b>' + (r.winner === me ? 'Bạn' : esc(r.winner)) + '</b> ' + how + (wp && wp.net ? ' <b class="up">' + signed(wp.net) + '</b>' : '') + (r.den ? ' <em>' + esc(r.den) + ' đền — didn’t block báo 1</em>' : '') + '</span></div>' +
      r.rows.map(x => '<div class="pr-row lose">' + K().av(x.name, 'sm') + '<span><b>' + (x.name === me ? 'Bạn' : esc(x.name)) + '</b> ' + (x.coveredBy ? 'pays 0 <em>— ' + esc(x.coveredBy) + ' đền for ' + (x.name === me ? 'you' : 'them') + '</em>' : 'pay' + (x.name === me ? '' : 's') + ' <b class="down">' + x.pay + '</b>' + (x.den ? ' <em>đền: everyone’s share</em>' : '')) +
        (x.cong ? ' <em>cóng</em>' : '') + (x.heo ? ' <em>thối ' + x.heo + ' heo</em>' : '') + (x.name === me ? '' : '<span class="sm-left">' + (x.left || []).map(c => card(c, { cls: 'xs' })).join('') + '</span>') + '</span></div>').join('') +
      (v.nextMs != null && v.receivedAt ? '<p class="pk-status">Next hand in <b class="secs" data-end="' + (v.receivedAt + v.nextMs) + '"></b></p>' : '') + '</div>';
  }
  function smGuide() {
    return '<div class="pk-rules"><p><b>Sâm Lốc.</b> 10 cards each. Ranks: 3 &lt; 4 &lt; … &lt; K &lt; A &lt; <b>2 (heo)</b>; suits do not count. First to play out every card wins.</p>' +
      '<p>Plays: a single (rác), <b>đôi</b> (pair), <b>sám</b> (three), <b>tứ quý</b> (four), or a <b>sảnh</b> — 3+ in a row (' + ['5s', '6h', '7d'].map(c => card(c, { cls: 'xs' })).join('') + '); the 2 only fits low: A-2-3, 2-3-4…, never K-A-2. Beat the table with the same kind and size, higher. Pass and you are out of that trick; when everyone has passed, the last player leads anything.</p>' +
      '<p><b>Tứ quý chặt heo</b>: four of a kind cuts a single 2 (its owner pays 5). <b>Chặt chồng</b>: a higher tứ quý over that tứ quý — the first chopper pays double.</p>' +
      '<p><b>Báo 1</b>: when the player after you has one card left, a single you play must be your highest — if you play lower and they go out on it, you <b>đền</b> (pay everyone’s share).</p>' +
      '<p><b>Báo Sâm</b> before the first card: go out without anyone beating you and everyone pays 20; get beaten and you pay 20 to each. <b>Tới trắng</b> (dealt tứ quý 2, five pairs, a 10-card straight, or all one colour): win at once, 20 each.</p>' +
      '<p>Losers pay 1 per card left, 15 if they never played (<b>cóng</b>), +5 per 2 left (<b>thối heo</b>).</p></div>';
  }
  function smTV(v) {
    const A = K(), n = v.players.length;
    if (v.phase === 'over') return '<main class="pk-tv over">' + overHTML(v, null, true) + '</main>';
    const seats = v.players.map((p, i) => {
      const s = seatPos(i, n);
      return '<div class="pk-s cg-s' + (p.name === v.turn ? ' turn' : '') + (p.passed ? ' folded' : '') + (v.result && v.result.winner === p.name ? ' win' : '') + '" style="--x:' + s.x.toFixed(1) + '%;--y:' + s.y.toFixed(1) + '%">' +
        '<div class="pk-s-plate">' + A.av(p.name, 'lg') + (p.name === v.turn && v.ms != null ? '<i class="pk-ring" style="animation-duration:' + v.total + 'ms;animation-delay:-' + (v.total - v.ms) + 'ms"></i>' : '') +
        '<div class="pk-s-txt"><b>' + esc(p.name) + '</b><span class="' + (p.chips < 0 ? 'down' : '') + '">' + signed(p.chips) + '</span></div>' + backs(p.cards) + '</div>' +
        (p.one ? '<div class="pk-s-act"><span class="pk-last k-allin">Báo 1!</span></div>' : p.passed ? '<div class="pk-s-act"><span class="pk-last k-fold">Bỏ</span></div>' : '') +
        (v.sam === p.name ? '<div class="pk-s-act"><span class="pk-last k-raise">📣 Sâm</span></div>' : '') + '</div>';
    }).join('');
    return '<main class="pk-tv cg-tv"><div class="pk-table"><div class="pk-rim"></div>' + seats +
      '<div class="pk-center cg-center">' + (v.result ? smResult(v, null) : (v.step === 'sam' ? '<div class="sm-askbig">📣 Báo Sâm? <small>anyone may call it before the first card</small></div>' : smTrick(v, true)) +
        '<div class="pk-hinfo">Hand ' + v.handNo + '/' + v.hands + '</div>') +
      '</div></div><aside class="pk-side"><h3>Log</h3><ol class="pk-log">' + v.log.slice(-10).reverse().map(l => '<li>' + esc(l) + '</li>').join('') + '</ol></aside></main>';
  }
  function smEvents(evs, v, ctx, first, tvMode) {
    if (first) return;
    const A = K(), me = v.me, quiet = !tvMode && v.tvs;
    evs.forEach(e => {
      const mine = e.by === me || e.who === me;
      if (e.type === 'play') { lastSeen.smplay = Date.now(); if (!quiet || mine) A.sfx(e.kind === 'quad' ? 'attack' : e.top === 12 ? 'nope' : e.n >= 5 ? 'steal' : 'flick', e.kind === 'quad' ? 0.7 : 0.5); }
      else if (e.type === 'pass') { if (!quiet || mine) A.sfx('miss', 0.3); }
      else if (e.type === 'trick') { lastSeen.smtrick = Date.now(); if (!quiet || mine) A.sfx('give', 0.4); }
      else if (e.type === 'den') { if (e.by === me) { A.sfx('miss', 0.6); A.toast('⚠️ You didn’t block <b>' + esc(e.for) + '</b> — if they go out, you pay for everyone'); } }
      else if (e.type === 'chop' && e.stack) { A.sfx('megaBoom', 0.6); splash('allin', esc(e.by) + ' chặt chồng!!', 'tứ quý over ' + esc(e.victim) + '’s tứ quý — ' + esc(e.victim) + ' pays ×2 (' + e.pay + ')', tvMode, 'big'); if (ctx && ctx.buzz && (e.victim === me || e.by === me)) ctx.buzz([300, 80, 300, 80, 300]); }
      else if (e.type === 'chop') { A.sfx('explode', 0.5); splash('allin', esc(e.by) + ' chặt heo!', 'tứ quý cuts ' + esc(e.victim) + '’s 2 (+' + e.pay + ')', tvMode, 'big'); if (ctx && ctx.buzz && (e.victim === me || e.by === me)) ctx.buzz([200, 80, 200]); }
      else if (e.type === 'one') { A.sfx('fuse', 0.4); A.toast('☝️ <b>' + esc(e.who) + '</b> báo 1 — one card left!'); }
      else if (e.type === 'sam') { A.sfx('megaPlaced', 0.6); splash('allin', esc(e.who) + ' báo Sâm!', 'promises to go out unbeaten', tvMode, 'big'); }
      else if (e.type === 'samwin') { A.sfx('win', 1); splash('win', esc(e.who) + ' ăn Sâm!', '+' + e.gain, tvMode, 'big'); }
      else if (e.type === 'samfail') { A.sfx('explode', 0.6); splash('bust', 'Chặn Sâm!', esc(e.by) + ' beats ' + esc(e.who) + ' — ' + esc(e.who) + ' pays ' + e.pay, tvMode, 'big'); }
      else if (e.type === 'toitrang') { A.sfx('win', 1); splash('win', esc(e.who) + ' tới trắng!', esc(e.why) + ' (+' + e.gain + ')', tvMode, 'big'); }
      else if (e.type === 'win') { A.sfx(e.who === me ? 'win' : 'give', e.who === me ? 0.8 : 0.4); if (e.who === me) splash('win', 'Bạn về nhất!', '+' + e.gain, tvMode, 'mid'); }
      else if (e.type === 'samask' && !tvMode && ctx && ctx.buzz) ctx.buzz([60, 40, 60]);
      else if (e.type === 'gameover') A.sfx('win', 0.9);
    });
  }
  function smAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'sm-guide') { sm.guide = !sm.guide; ctx.render(); return; }
    if (!v || !v.options) return;
    if (a === 'sm-sam') { ctx.send({ type: 'sam' }); return; }
    if (a === 'sm-nosam') { ctx.send({ type: 'nosam' }); return; }
    if (a === 'sm-pick') { const c = el.dataset.c, i = sm.sel.indexOf(c); if (i >= 0) sm.sel.splice(i, 1); else sm.sel.push(c); K().sfx('blip', 0.5); ctx.render(); return; }
    if (a === 'sm-hint' && v.options.hint) { sm.sel = v.options.hint.slice(); ctx.render(); return; }
    if (a === 'sm-pass') { ctx.send({ type: 'pass' }); sm.sel = []; return; }
    if (a === 'sm-play' && sm.sel.length) { ctx.send({ type: 'play', cards: sm.sel.slice() }); sm.sel = []; }
  }
  const SamUI = {
    phone: smPhone, tvHTML: v => smTV(v), onAct: smAct,
    onEvents: (evs, v, ctx, first) => smEvents(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => {
      const fresh = evs.filter(e => e.seq > (lastSeen.smSeq || 0));
      smEvents(fresh, v, null, first, true);
      lastSeen.smSeq = evs.length ? evs[evs.length - 1].seq : lastSeen.smSeq;
      if (!first && rerender && fresh.some(e => e.type === 'trick' || e.type === 'play')) { setTimeout(rerender, 0); setTimeout(rerender, 1200); }
    },
    phoneModal: () => sm.guide ? '<div class="modal-bg" data-act="sm-guide"><div class="modal"><h3>Sâm Lốc — rules</h3>' + smGuide() + '<button class="btn ghost" data-act="sm-guide">Close</button></div></div>' : '',
    lobbyOptsHTML: (v, attr) => '<div class="pk-opts">' + optsRow(v, attr, 'hands', 'Hands per game', [[4, '4'], [6, '6'], [10, '10']], v.smOpts || {}) + optsRow(v, attr, 'turnSec', 'Turn clock', [[20, '20s'], [30, '30s'], [45, '45s']], v.smOpts || {}) + '</div>',
    rulesHTML: smGuide
  };
  window.TalaUI = TalaUI; window.SamUI = SamUI;
})();
