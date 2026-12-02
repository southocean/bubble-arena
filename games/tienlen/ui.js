/* Tiến Lên Miền Nam: the table and the phone, on the shared card table (games/cards/ui.js → window.CardTable).
   Same look as Sâm: players on four sides, the trick in the middle, your 13 cards in one row at the bottom.
   Everything the player reads is Vietnamese. The shell routes data-act="tn-…" clicks here. */
(function () {
  'use strict';
  const C = () => window.CardTable;
  const K = () => window.Arena;
  const T = () => window.TienLen;
  const tn = { sel: [], hand: 0, guide: false };
  const KIND = { single: 'Rác', pair: 'Đôi', triple: 'Sám', quad: 'Tứ quý', straight: 'Sảnh', pairs: 'Đôi thông' };
  const PLACE = ['Nhất', 'Nhì', 'Ba', 'Bét'];
  const you = (v, n) => (n === v.me ? 'Bạn' : C().esc(n));

  function check(v) { // what my pick is, and whether it can go on the table now (only said when it can't)
    if (!tn.sel.length) return { ok: false, text: v.options && v.options.must ? 'Ván đầu: đánh ' + C().lab(v.options.must) : '' };
    const k = T().kindOf(tn.sel);
    if (!k) return { ok: false, text: 'Không thành bộ' };
    if (v.options && v.options.must && tn.sel.indexOf(v.options.must) < 0) return { ok: false, text: 'Phải có ' + C().lab(v.options.must) };
    const tk = v.trick && T().kindOf(v.trick.cards);
    if (tk && !T().beats(tk, k)) return { ok: false, text: tk.kind !== k.kind || tk.n !== k.n ? 'Cần ' + KIND[tk.kind] + (tk.kind === 'straight' ? ' ' + tk.n + ' lá' : tk.kind === 'pairs' ? ' ' + tk.n / 2 + ' đôi' : '') : 'Nhỏ hơn' };
    return { ok: true, text: '' };
  }
  const res = (v, name) => v.result && v.result.rows.find(x => x.name === name);
  function plateOpts(v, p) {
    const r = v.result, o = { count: r ? null : p.cards, ready: !!(r && (v.ready || []).indexOf(p.name) >= 0) };
    if (r) {
      const row = res(v, p.name);
      o.net = p.net;
      if (r.winner === p.name) { o.tag = r.how === 'toitrang' ? 'Tới trắng' : 'Về nhất'; o.tagCls = 'win'; }
      else if (row) {
        const t = [];
        if (row.cong) { t.push('Cóng'); o.rain = true; } else if (row.heo) t.push('Về heo · bét'); else if (r.how !== 'toitrang') t.push(PLACE[row.place - 1]);
        if (row.thoi) t.push('Thối ' + row.thoi);
        if (t.length) { o.tag = t.join(' · '); o.tagCls = row.cong || row.thoi || row.place === v.players.length ? 'bad' : 'dim'; }
      }
      return o;
    }
    if (p.heoOut) { o.tag = 'Về heo · bét'; o.tagCls = 'bad'; o.count = null; }
    else if (p.out) { o.tag = 'Về ' + PLACE[p.out - 1].toLowerCase(); o.tagCls = 'win'; o.count = null; }
    else if (p.cards === 1) { o.tag = 'Báo 1'; o.tagCls = 'bad pulse'; }
    else if (p.passed) { o.tag = 'Bỏ'; o.tagCls = 'dim'; o.cls = ' passed'; }
    return o;
  }
  function zone(v, p, pos, mine) {
    const row = res(v, p.name), left = row && !mine && row.left && v.result.how !== 'toitrang' ? row.left : [];
    return '<div class="ct-zone pos-' + pos + '" data-zone="' + C().esc(p.name) + '"><div class="ct-row melds">' + (left.length ? '<span class="ct-meld rac' + (left.length > 7 ? ' many' : '') + '">' + left.map(c => C().tc(c, { from: p.name })).join('') + '</span>' : '') + '</div></div>';
  }
  function rows(v) {
    const r = v.result;
    return r.rows.map(x => {
      const p = v.players.find(q => q.name === x.name) || { net: x.net, chips: x.total }, win = r.winner === x.name;
      let tag = win ? (r.how === 'toitrang' ? 'Tới trắng · ' + (r.why || '') : 'Về nhất') : PLACE[x.place - 1];
      let kind = win ? 'win' : x.place === 2 ? 'p2' : x.place === 3 && v.players.length > 3 ? 'p3' : 'last';
      if (x.cong) { tag = 'Cóng'; kind = 'mom'; }
      if (x.heo) { tag = 'Về bằng heo · bét'; kind = 'last'; }
      if (x.thoi) tag += ' · thối ' + x.thoi;
      if (r.how === 'toitrang' && !win) { tag = 'Thua'; kind = 'lose'; }
      return { name: x.name, tag, kind, place: x.place, pts: win || !x.left || !x.left.length || r.how === 'toitrang' ? null : x.left.length, ptsLabel: 'lá', net: p.net, total: p.chips, win };
    });
  }
  function mid(v) {
    const r = v.result, A = C();
    if (r && r.how === 'toitrang' && r.hand && (Date.now() - (tn.ttAt || 0) < 3500 || tn.ttHand !== v.handNo)) {
      if (tn.ttHand !== v.handNo) { tn.ttHand = v.handNo; tn.ttAt = Date.now(); setTimeout(() => (tn.render || (() => {}))(), 3600); }
      return '<div class="sm-play top tn-wide">' + r.hand.map(c => A.tc(c, { from: r.winner })).join('') + '<span class="sm-by">' + you(v, r.winner) + ' · ' + A.esc(r.why || '') + '</span></div>';
    }
    if (r) return A.resultPanel(v, rows(v), 'tienlen');
    if (!v.trick) {
      if (!v.turn) return '';
      return '<div class="sm-lead">' + you(v, v.turn) + ' đi trước' + (v.must ? ' · phải có ' + A.lab(v.must) : '') + '</div>';
    }
    const prev = v.pile.slice(-4, -1);
    return prev.map((x, i) => '<div class="sm-play old" style="--i:' + (prev.length - i) + '">' + x.cards.map(c => A.tc(c, { leave: true })).join('') + '</div>').join('') +
      '<div class="sm-play top' + (v.trick.cards.length > 6 ? ' tn-wide' : '') + '">' + v.trick.cards.map(c => A.tc(c, { from: v.trick.by, leave: true })).join('') +
      '<span class="sm-by">' + you(v, v.trick.by) + (v.trick.kind === 'single' ? '' : ' · ' + KIND[v.trick.kind]) + '</span></div>';
  }
  function tableHTML(v, tv) {
    const A = C(), seats = A.seating(v);
    return A.table(v, 'sam tienlen', tv, seats.map(({ p, pos }) => A.plate(v, p, pos, plateOpts(v, p)) + zone(v, p, pos, !tv && p.name === v.me)).join(''), mid(v));
  }
  function phone(v, ctx) {
    const A = C(); A.setPhone(ctx.render); tn.render = ctx.render;
    const me = v.me, mine = v.players.find(p => p.name === me), o = v.options;
    if (v.handNo !== tn.hand) { tn.hand = v.handNo; tn.sel = []; }
    tn.sel = tn.sel.filter(c => v.hand.indexOf(c) >= 0);
    if (v.phase === 'over') return '<section class="pk-ph cg">' + A.overHTML(v, me) + '</section>';
    let h = '<section class="pk-ph cg sm tn ct-page' + (o ? ' myturn' : '') + '">' + A.info(v, '', 'tn-guide');
    if (!mine) h += '<p class="pk-watch">👀 Đang xem ván này</p>';
    h += tableHTML(v, false);
    if (mine && v.hand.length) {
      h += '<div class="ct-hand sm tn' + (o ? ' live' : '') + '" style="' + A.handVars(v.hand.length, 0, true) + '">' + v.hand.map(c => '<button class="hc' + (tn.sel.indexOf(c) >= 0 ? ' sel' : '') + (o && o.must === c ? ' must' : '') + '" data-act="tn-pick" data-c="' + c + '" data-k="' + c + '">' + A.card(c) + '</button>').join('') + '</div>';
    }
    h += '<div class="pk-act">' + actions(v, ctx) + '</div>';
    return A.withMotion(h + '</section>');
  }
  function actions(v, ctx) {
    const o = v.options, A = K(), CT = C();
    if (v.result && v.nextMs != null && v.me && v.inGame) return CT.readyBar(v, ctx);
    if (!o) return CT.waitLine(v, ctx);
    const chk = check(v), end = ctx.receivedAt + v.ms;
    return '<div class="pk-turn">' + A.tbar(end, v.total, chk.text || (o.lead ? 'Bạn đi trước' : '')) + '<div class="pk-btns cols3">' +
      '<button class="btn pk-fold" data-act="tn-pass"' + (o.canPass ? '' : ' disabled') + '>Bỏ lượt</button>' +
      '<button class="btn ghost" data-act="tn-hint"' + (o.hint ? '' : ' disabled') + '>Gợi ý</button>' +
      '<button class="btn' + (chk.ok ? ' pk-check' : ' ghost') + '" data-act="tn-play"' + (chk.ok ? '' : ' disabled') + '>Đánh</button></div></div>';
  }
  function guide() {
    const ex = C().exRow;
    return '<div class="pk-rules"><img class="rules-cover" src="art/tienlen/cover.webp?v=1" alt="" onerror="this.remove()"><p><b>Tiến Lên Miền Nam.</b> 2–4 người, mỗi người 13 lá. Thứ tự: 3 &lt; 4 &lt; … &lt; K &lt; A &lt; <b>2 (heo)</b>. Cùng số thì so chất: ♠ &lt; ♣ &lt; ♦ &lt; ♥. Đánh ngược chiều kim đồng hồ; ai hết bài trước về nhất, người còn lại đánh tiếp để phân nhì, ba, bét.</p>' +
      '<p>Bộ: rác, <b>đôi</b>, <b>sám</b>, <b>tứ quý</b>, <b>sảnh</b> từ 3 lá liền nhau (không có heo), <b>đôi thông</b> từ 3 đôi liền nhau. Chặn bằng bộ cùng loại, cùng số lá, lớn hơn. <b>Bỏ lượt</b> là ra khỏi vòng đó; khi mọi người bỏ, người đánh cuối đi tiếp. Trên tay không có bộ nào chặn được (vd. bàn có đôi mà bạn còn 1 lá) thì tự động bỏ lượt.</p>' + ex(['8s', '8h'], ['5s', '6h', '7d'], ['9c', '9d', 'Ts', 'Th', 'Js', 'Jd']) +
      '<p><b>Chặt</b>: 3 đôi thông chặt một heo; tứ quý chặt heo, đôi heo, 3 đôi thông; 4 đôi thông chặt tất cả. Bị chặt heo trả ngay: heo đen 1, heo đỏ 2; chặt hàng 3. <b>Chặt chồng</b>: người bị chặt sau cùng trả hết.</p>' +
      '<p>Ván đầu, ai có lá nhỏ nhất (3♠) đi trước và phải đánh lá đó. Ván sau người về nhất đi trước.</p><p><b>Không về bằng heo</b>: đánh lá cuối mà có heo thì vẫn hết bài, nhưng bị xử <b>bét</b>; những người còn lại đánh tiếp để phân nhất, nhì, ba.</p>' +
      '<p>Cuối ván: bét trả nhất 2, ba trả nhì 1. Chưa đánh lá nào khi có người về: <b>cóng</b>, trả 4. Bét còn heo hay tứ quý trên tay: <b>thối</b>, trả thêm. <b>Tới trắng</b> (tứ quý heo, sảnh rồng, 6 đôi, 5 đôi thông): thắng ngay, mỗi người trả 4.</p></div>';
  }
  function tvHTML(v) {
    const A = C();
    if (v.phase === 'over') return '<main class="pk-tv over">' + A.overHTML(v, null, true) + '</main>';
    return A.withMotion('<main class="ct-tv">' + A.info(v, '', '') + tableHTML(v, true) + '</main>');
  }
  function events(evs, v, ctx, first, tvMode) {
    if (first) return;
    const A = K(), CT = C(), me = v.me, quiet = !tvMode && v.tvs;
    evs.forEach(e => {
      const mine = e.by === me || e.who === me;
      if (e.type === 'play') { if (!quiet || mine) { A.sfx(e.n > 1 ? 'deal' : 'snap', 0.9); if (Math.floor(e.top / 4) === 12) setTimeout(() => A.sfx('thump', 0.7), 120); } if (Math.floor(e.top / 4) === 12) setTimeout(() => CT.slam('.sm-play.top', 2), 620); }
      else if (e.type === 'pass') { if (!quiet || mine) A.sfx('knock', 0.6); CT.floatAt(e.by, e.auto ? 'Bỏ · không chặn được' : 'Bỏ', 'note'); }
      else if (e.type === 'heoOut') { A.sfx('give', 0.6); CT.floatAt(e.who, 'Về bằng heo · bét', 'note big'); CT.stickerAt(e.who, 'tienlen/thoi-heo', 300); }
      else if (e.type === 'trick') { if (!quiet || mine) A.sfx('fold', 0.6); }
      else if (e.type === 'chop') { A.sfx(e.stack ? 'megaBoom' : 'explode', 0.6); CT.shake(e.stack ? 3 : 2, e.victim === me); setTimeout(() => CT.slam('.sm-play.top', 3), 620); CT.splash('allin', e.stack ? 'Chặt chồng!' : 'Chặt!', you(v, e.victim) + ' −' + e.pay, tvMode, 'big', 'tienlen/chat'); setTimeout(() => CT.pay(e.victim, e.by, e.pay, true), 500); if (ctx && ctx.buzz && (e.victim === me || e.by === me)) ctx.buzz([200, 80, 200]); }
      else if (e.type === 'out') { A.sfx(e.place === 1 ? 'win' : 'give', 0.6); CT.floatAt(e.who, 'Về ' + PLACE[e.place - 1].toLowerCase(), 'up big'); if (e.place === 1) CT.splash('win', you(v, e.who) + ' về nhất', '', tvMode, e.who === me || tvMode ? 'big' : 'mid', 'tienlen/ve-nhat'); }
      else if (e.type === 'toitrang') { A.sfx('win', 1); CT.shake(2, false); CT.confetti(90); CT.splash('win', you(v, e.who) + ' tới trắng!', CT.esc(e.why) + ' +' + e.gain, tvMode, 'big', 'tienlen/toi-trang'); }
      else if (e.type === 'win') { (v.result && v.result.rows || []).forEach((r, i) => { if (r.cong) CT.stickerAt(r.name, 'tienlen/cong', 900 + i * 300); else if (r.thoi) CT.stickerAt(r.name, 'tienlen/thoi-heo', 900 + i * 300); }); }
      else if (e.type === 'turn' && e.who === me && !tvMode && ctx && ctx.buzz) ctx.buzz([40]);
      else if (e.type === 'gameover') A.sfx('win', 0.9);
    });
  }
  function onAct(a, el, ctx) {
    const v = ctx.view, CT = C(), P = CT.panel;
    if (a === 'tn-guide') { tn.guide = !tn.guide; ctx.render(); return; }
    if (a === 'tn-ready') { ctx.send({ type: 'ready' }); return; }
    if (a === 'tn-respanel') { P.hidden = !P.hidden; ctx.render(); return; }
    if (a === 'tn-restab') { P.tab = el.dataset.tab; ctx.render(); return; }
    if (a === 'tn-endgame') { if (!P.endAsk) { P.endAsk = 1; ctx.render(); setTimeout(() => { P.endAsk = 0; ctx.render(); }, 4000); } else ctx.send({ type: 'endgame' }); return; }
    if (a === 'tn-swish') { CT.swishModal(el.dataset.to, el.dataset.amt, 'tienlen'); return; }
    if (a === 'tn-addswish') { CT.addSwish(); return; }
    if (!v || !v.options) { if (a === 'tn-pick') { const c = el.dataset.c, i = tn.sel.indexOf(c); if (i >= 0) tn.sel.splice(i, 1); else tn.sel.push(c); ctx.render(); } return; }
    if (a === 'tn-pick') { const c = el.dataset.c, i = tn.sel.indexOf(c); if (i >= 0) tn.sel.splice(i, 1); else tn.sel.push(c); K().sfx('blip', 0.5); ctx.render(); return; }
    if (a === 'tn-hint' && v.options.hint) { tn.sel = v.options.hint.slice(); ctx.render(); return; }
    if (a === 'tn-pass') { ctx.send({ type: 'pass' }); tn.sel = []; return; }
    if (a === 'tn-play' && tn.sel.length) { ctx.send({ type: 'play', cards: tn.sel.slice() }); tn.sel = []; }
  }
  window.TienLenUI = {
    phone, tvHTML, onAct,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rr) => { const L = C().lastSeen; if (rr) C().setTV(rr); events(evs.filter(e => e.seq > (L.tnSeq || 0)), v, null, first, true); L.tnSeq = evs.length ? evs[evs.length - 1].seq : L.tnSeq; },
    phoneModal: () => tn.guide ? '<div class="modal-bg" data-act="tn-guide"><div class="modal"><h3>Tiến Lên</h3>' + guide() + '<button class="btn ghost" data-act="tn-guide">Đóng</button></div></div>' : '',
    lobbyOptsHTML: (v, attr) => '<div class="pk-opts">' + C().optsRow(v, attr, 'hands', 'Số ván', [[0, 'Đến khi dừng'], [4, '4'], [6, '6'], [10, '10']], v.tnOpts || {}) + C().optsRow(v, attr, 'turnSec', 'Mỗi lượt', [[20, '20s'], [30, '30s'], [45, '45s']], v.tnOpts || {}) + '</div>',
    rulesHTML: guide
  };
})();
