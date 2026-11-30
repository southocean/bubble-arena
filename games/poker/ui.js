/* Poker — phone and big-screen UI. The shell (app.js) owns the room, the header, the lobby, emoji and sound;
   it hands this module the view and a small context, and routes data-act="pk-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena; // the shell's kit: icon, av, esc, sfx, toast, tbar, ring
  const SUIT = { s: '♠', h: '♥', d: '♦', c: '♣' };
  const RANK = { T: '10' };
  const COURT = { J: 'Bồi', Q: 'Đầm', K: 'Già', A: 'Xì' }; // what the cards are called at a Vietnamese table
  const ACT = { fold: ['Fold', 'Bỏ'], check: ['Check', 'Xem'], call: ['Call', 'Theo'], bet: ['Bet', 'Cược'], raise: ['Raise', 'Tố'], allin: ['All-in', 'Tất tay'], sb: ['Small blind', 'Mù nhỏ'], bb: ['Big blind', 'Mù lớn'] };
  const fmt = n => (n == null ? '' : Number(n).toLocaleString('vi-VN'));
  const esc = s => K().esc(s);

  /* ---------- pieces ---------- */
  function card(c, o) {
    o = o || {};
    const cls = 'pc' + (o.cls ? ' ' + o.cls : '');
    if (!c) return '<div class="' + cls + ' back"><i></i></div>';
    const r = c[0], s = c[1], red = s === 'h' || s === 'd', lab = RANK[r] || r;
    const mid = COURT[r] && r !== 'A'
      ? '<span class="pc-court"><b>' + lab + '</b><small>' + COURT[r] + '</small><i>' + SUIT[s] + '</i></span>'
      : '<span class="pc-pip' + (r === 'A' ? ' ace' : '') + '">' + SUIT[s] + '</span>';
    return '<div class="' + cls + (red ? ' red' : ' blk') + '" data-c="' + c + '"><span class="pc-i"><b>' + lab + '</b><i>' + SUIT[s] + '</i></span>' + mid +
      '<span class="pc-i pc-br"><b>' + lab + '</b><i>' + SUIT[s] + '</i></span></div>';
  }
  // chips in the colours of the Vietnamese polymer notes: 10k ochre, 20k blue, 50k pink, 100k green, 200k brown-orange, 500k teal
  function chipTier(a) { return a < 50 ? 't10' : a < 200 ? 't20' : a < 500 ? 't50' : a < 1000 ? 't100' : a < 5000 ? 't200' : 't500'; }
  function chips(a, o) {
    o = o || {};
    if (!a) return '';
    const n = Math.max(1, Math.min(5, Math.ceil(Math.log10(a + 1) * 1.4)));
    return '<span class="chips ' + (o.cls || '') + '"><span class="chip-stack">' + Array.from({ length: n }, (_, i) => '<i class="chip ' + chipTier(a) + '" style="--k:' + i + '"></i>').join('') + '</span><b>' + fmt(a) + '</b></span>';
  }
  const dealerCoin = () => '<i class="pk-dealer" title="Dealer (người chia)"><span>D</span></i>';
  function lastLabel(l, big) {
    if (!l) return '';
    const t = ACT[l.k] || [l.k, ''];
    return '<span class="pk-last k-' + l.k + '">' + t[0] + (l.a && l.k !== 'fold' && l.k !== 'check' ? ' ' + fmt(l.a) : '') + (big ? '<small>' + t[1] + '</small>' : '') + '</span>';
  }
  const handLabel = nm => nm ? '<b>' + nm[0] + '</b> <span>' + nm[1] + '</span>' : '';
  function board(v, o) {
    o = o || {};
    const win = winFive(v), out = [];
    for (let i = 0; i < 5; i++) {
      const c = v.board[i];
      out.push(c ? card(c, { cls: (win && win.indexOf(c) < 0 ? 'dim' : win ? 'hot' : '') + (o.newFrom != null && i >= o.newFrom ? ' deal' : '') }) : '<div class="pc slot"></div>');
    }
    return '<div class="pk-board">' + out.join('') + '</div>';
  }
  function winFive(v) {
    const r = v.result;
    if (!r || !r.showdown) return null;
    const main = r.pots.find(p => !p.refund);
    return main && main.five ? main.five : null;
  }
  function resultLine(v, me) {
    const r = v.result;
    if (!r) return '';
    const pots = r.pots.filter(p => !p.refund);
    return '<div class="pk-result">' + pots.map((p, i) => '<div class="pr-row">' + p.winners.map(w => K().av(w, 'sm')).join('') +
      '<span><b>' + p.winners.map(esc).join(' & ') + '</b> ' + (p.winners.indexOf(me) >= 0 ? '' : '') + 'win' + (p.winners.length > 1 ? '' : 's') + ' ' + chips(p.amount, { cls: 'sm' }) +
      (pots.length > 1 ? '<small>' + (i ? 'side pot' : 'main pot') + '</small>' : '') + (p.name ? '<em>' + handLabel(p.name) + '</em>' : r.uncontested ? '<em>everyone folded</em>' : '') + '</span></div>').join('') + '</div>';
  }

  /* ---------- phone ---------- */
  const st = { peek: false, raise: null, hand: 0, guide: false };
  function phone(v, ctx) {
    const me = v.me, mine = v.players.find(p => p.name === me), o = v.options, A = K();
    if (v.handNo !== st.hand) { st.hand = v.handNo; st.peek = false; st.raise = null; }
    if (!o) st.raise = null;
    let h = '<section class="pk-ph' + (o ? ' myturn' : '') + '">';
    if (v.phase === 'over') return h + overHTML(v, me) + '</section>';
    h += '<div class="pk-info"><span>Hand <b>' + v.handNo + '</b></span><span>Blinds <b>' + fmt(v.blinds.sb) + ' / ' + fmt(v.blinds.bb) + '</b></span>' +
      '<button class="pk-guide-btn" data-act="pk-guide">Hand ranks</button></div>';
    // the table: everyone in seat order (turn order), then the board and the pot
    h += '<div class="pk-seats">' + v.players.map(p => '<div class="pk-seat' + (p.name === v.turn ? ' turn' : '') + (p.folded ? ' folded' : '') + (!p.alive ? ' out' : '') + (p.allin && p.alive ? ' allin' : '') + (p.name === me ? ' mine' : '') + (v.result && v.result.pots.some(r => !r.refund && r.winners.indexOf(p.name) >= 0) ? ' win' : '') + '">' +
      (p.dealer ? dealerCoin() : '') + A.av(p.name, 'sm') + '<span class="ps-n">' + esc(p.name) + '</span><span class="ps-c">' + (p.alive ? fmt(p.chips) : 'out') + '</span>' +
      (p.bet ? '<span class="ps-b">' + fmt(p.bet) + '</span>' : '') + (p.name === v.turn && v.ms != null ? '<i class="ps-t" style="animation-duration:' + v.total + 'ms;animation-delay:-' + (v.total - v.ms) + 'ms"></i>' : '') +
      (p.hole && p.name !== me ? '<span class="ps-h">' + p.hole.map(c => card(c, { cls: 'xs' })).join('') + '</span>' : '') + '</div>').join('') + '</div>';
    h += '<div class="pk-felt">' + board(v) + '<div class="pk-pot">' + (v.pot ? 'Pot ' + chips(v.pot) : '&nbsp;') + '</div>' + resultLine(v, me) + '</div>';
    // my cards
    if (mine && mine.alive) {
      const folded = mine.folded, hole = mine.hole || [];
      h += '<div class="pk-me' + (folded ? ' folded' : '') + '">' +
        '<button class="pk-hole' + (st.peek || v.result || v.running ? ' up' : '') + '" data-act="pk-peek" aria-label="Show or hide your cards">' +
        (hole.length ? hole.map((c, i) => '<span class="pk-flip" style="--i:' + i + '">' + card(null, { cls: 'lg face-b' }) + card(c, { cls: 'lg face-f' }) + '</span>').join('') : '<span class="pk-wait">Next hand…</span>') + '</button>' +
        '<div class="pk-mine"><span class="pk-stack">' + chips(mine.chips) + '</span>' +
        (folded ? '<span class="pk-st">Folded — watch the hand</span>' : v.mine ? '<span class="pk-st">' + handLabel(v.mine.name) + '</span>' : hole.length && !st.peek ? '<span class="pk-st hint">Tap your cards to peek</span>' : '') + '</div></div>';
    } else if (mine) h += '<div class="pk-busted"><img src="art/emoji/sweat.webp?v=2" alt=""><div><b>Cháy túi!</b><span>Out of chips — ' + place(mine.place) + '. Watch the rest.</span></div></div>';
    // actions
    h += '<div class="pk-act">' + actionsHTML(v, ctx) + '</div>';
    return h + '</section>';
  }
  const place = n => n ? n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th') : '';
  function actionsHTML(v, ctx) {
    const o = v.options, A = K();
    if (!o) {
      if (v.result && v.nextMs != null) return '<p class="pk-status">' + A.icon('timer') + ' Next hand in a moment…</p>';
      if (v.running) return '<p class="pk-status">All-in — the board runs out…</p>';
      if (v.turn) return '<div class="pk-status">' + A.av(v.turn, 'sm') + ' <b>' + esc(v.turn) + '</b> is thinking…' + (v.ms != null ? A.tbar(ctx.receivedAt + v.ms, v.total) : '') + '</div>';
      return '';
    }
    const end = ctx.receivedAt + v.ms;
    if (st.raise != null) {
      const amt = Math.max(o.minTo, Math.min(o.maxTo, st.raise)), allin = amt >= o.maxTo;
      const half = Math.max(o.minTo, Math.min(o.maxTo, o.curBet + Math.round((o.pot + o.toCall) / 2))), pot = Math.max(o.minTo, Math.min(o.maxTo, o.curBet + o.pot + o.toCall));
      return '<div class="pk-raise">' + A.tbar(end, v.total) +
        '<div class="pr-amt"><small>' + (o.curBet ? 'Raise to · Tố lên' : 'Bet · Cược') + '</small><b id="pk-amt-v">' + fmt(amt) + '</b>' + (allin ? '<em>All-in</em>' : '') + '</div>' +
        '<div class="pr-slide"><button class="mini-btn" data-act="pk-step" data-d="-1">−</button><input id="pk-amt" type="range" min="' + o.minTo + '" max="' + o.maxTo + '" step="' + Math.max(1, Math.round(v.blinds.bb / 2)) + '" value="' + amt + '"><button class="mini-btn" data-act="pk-step" data-d="1">+</button></div>' +
        '<div class="pr-pre">' + [['Min', o.minTo], ['½ pot', half], ['Pot', pot], ['All-in', o.maxTo]].map(x => '<button class="btn sm ghost' + (x[1] === amt ? ' on' : '') + '" data-act="pk-set" data-to="' + x[1] + '">' + x[0] + '</button>').join('') + '</div>' +
        '<div class="pr-go"><button class="btn ghost" data-act="pk-raise-x">Back</button><button class="btn" data-act="pk-raise-go">' + (allin ? 'All-in · Tất tay ' : o.curBet ? 'Raise to ' : 'Bet ') + fmt(amt) + '</button></div></div>';
    }
    return '<div class="pk-turn">' + A.tbar(end, v.total, 'Your turn') + '<div class="pk-btns">' +
      '<button class="btn pk-fold" data-act="pk-do" data-t="fold">Fold<small>Bỏ</small></button>' +
      (o.canCheck ? '<button class="btn pk-check" data-act="pk-do" data-t="check">Check<small>Xem</small></button>'
        : '<button class="btn pk-call" data-act="pk-do" data-t="' + (o.toCall >= o.maxTo - o.bet ? 'allin' : 'call') + '">' + (o.toCall >= o.maxTo - o.bet ? 'All-in ' : 'Call ') + fmt(o.toCall) + '<small>' + (o.toCall >= o.maxTo - o.bet ? 'Tất tay' : 'Theo') + '</small></button>') +
      (o.canRaise ? '<button class="btn pk-raise-b" data-act="pk-raise">' + (o.curBet ? 'Raise' : 'Bet') + '<small>' + (o.curBet ? 'Tố' : 'Cược') + '</small></button>' : '') +
      '</div></div>';
  }
  function overHTML(v, me) {
    const A = K(), ranked = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99));
    return '<div class="pk-over"><img class="pk-crown" src="art/emoji/crown.webp?v=2" alt="" onerror="this.remove()"><h2>' + A.av(v.winner, 'lg') + ' <span>' + esc(v.winner) + '</span> takes every chip!</h2>' +
      '<ol class="pk-rank">' + ranked.map(p => '<li class="' + (p.name === me ? 'mine' : '') + '"><b class="n">' + place(p.place) + '</b>' + A.av(p.name, 'sm') + '<span>' + esc(p.name) + '</span></li>').join('') + '</ol>' +
      '<button class="btn big" data-act="again">' + A.icon('again') + ' Back to the waiting room</button></div>';
  }
  function guideHTML() {
    const ex = ['As Ks Qs Js Ts', '9h 8h 7h 6h 5h', '7c 7d 7h 7s Kd', 'Kc Kd Kh 2s 2d', 'Ad 9d 7d 4d 2d', 'Tc 9d 8h 7s 6c', 'Qc Qd Qh 9s 4c', 'Jc Jd 4h 4s Ac', 'Ac Ad 9h 7s 4c', 'Ac Qd 9h 7s 4c'];
    const names = window.Poker.HAND_NAMES.slice().reverse();
    return '<div class="pk-ranks">' + ex.map((e, i) => '<div class="pk-rk"><span class="rk-n">' + (i + 1) + '</span><span class="rk-c">' + e.split(' ').map(c => card(c, { cls: 'xs' })).join('') + '</span>' +
      '<span class="rk-t"><b>' + names[i][0] + '</b><small>' + names[i][1] + '</small></span></div>').join('') + '</div>';
  }
  function phoneModal(v) {
    if (!st.guide) return '';
    return '<div class="modal-bg" data-act="pk-guide"><div class="modal"><h3>Hand ranks · Thứ tự bài</h3><p class="hint">Best on top. Your best 5 of 7 cards count.</p>' + guideHTML() +
      '<button class="btn ghost" data-act="pk-guide">Close</button></div></div>';
  }
  function onAct(a, el, ctx) {
    const v = ctx.view, o = v && v.options;
    if (a === 'pk-peek') { st.peek = !st.peek; K().sfx('flick', 0.4); ctx.render(); return; }
    if (a === 'pk-guide') { st.guide = !st.guide; ctx.render(); return; }
    if (!o) return;
    if (a === 'pk-do') { ctx.send({ type: el.dataset.t }); st.raise = null; return; }
    if (a === 'pk-raise') { st.raise = o.minTo; ctx.render(); return; }
    if (a === 'pk-raise-x') { st.raise = null; ctx.render(); return; }
    if (a === 'pk-set') { st.raise = +el.dataset.to; ctx.render(); return; }
    if (a === 'pk-step') { const step = Math.max(1, v.blinds.bb); st.raise = Math.max(o.minTo, Math.min(o.maxTo, (st.raise || o.minTo) + (+el.dataset.d) * step)); ctx.render(); return; }
    if (a === 'pk-raise-go') { const to = Math.max(o.minTo, Math.min(o.maxTo, st.raise)); ctx.send(to >= o.maxTo ? { type: 'allin' } : { type: 'raise', to }); st.raise = null; }
  }
  // the slider updates the number live (no re-render under the finger)
  document.addEventListener('input', e => {
    if (e.target.id !== 'pk-amt') return;
    st.raise = +e.target.value;
    const lab = document.getElementById('pk-amt-v'); if (lab) lab.textContent = fmt(st.raise);
    const go = document.querySelector('[data-act="pk-raise-go"]'); if (go) go.textContent = (+e.target.value >= +e.target.max ? 'All-in · Tất tay ' : 'Raise to ') + fmt(st.raise);
  });
  // sounds + buzz for what just happened
  function onEvents(evs, v, ctx, first) {
    if (first) return;
    const A = K();
    evs.forEach(e => {
      if (e.type === 'act') A.sfx(e.k === 'fold' ? 'miss' : e.k === 'check' ? 'blip' : e.k === 'allin' ? 'fuse' : 'give', e.k === 'allin' ? 0.3 : 0.5);
      else if (e.type === 'street') A.sfx('draw', 0.5);
      else if (e.type === 'deal') A.sfx('shuffle', 0.4);
      else if (e.type === 'win' && e.winners.indexOf(v.me) >= 0) { A.sfx('win', 0.6); ctx.buzz && ctx.buzz([120, 60, 120]); }
      else if (e.type === 'bust') { if (e.who === v.me) { A.sfx('explode', 0.35); ctx.buzz && ctx.buzz([300, 100, 300]); } A.toast('💸 <b>' + esc(e.who) + '</b> is out of chips — ' + place(e.place)); }
      else if (e.type === 'blinds') A.toast('⏫ Blinds up: <b>' + fmt(e.sb) + ' / ' + fmt(e.bb) + '</b>');
    });
  }

  /* ---------- big screen ---------- */
  const tv = { seen: 0, streetAt: 0, streetFrom: 9, actAt: {}, winAt: 0 };
  function tvEvents(evs, v, first) {
    const A = K(), now = Date.now();
    evs.forEach(e => {
      if (e.seq <= tv.seen) return;
      tv.seen = e.seq;
      if (first) return;
      if (e.type === 'street') { tv.streetAt = now; tv.streetFrom = v.board.length - e.cards.length; A.sfx('draw', 0.6); }
      else if (e.type === 'act') { tv.actAt[e.by] = now; A.sfx(e.k === 'fold' ? 'miss' : e.k === 'check' ? 'blip' : e.k === 'allin' ? 'fuse' : 'give', 0.6); }
      else if (e.type === 'deal') { tv.dealAt = now; tv.streetFrom = 9; A.sfx('shuffle', 0.5); }
      else if (e.type === 'win') { tv.winAt = now; A.sfx('win', 0.5); }
      else if (e.type === 'reveal') A.sfx('peek', 0.5);
      else if (e.type === 'bust') A.sfx('explode', 0.3);
    });
  }
  function tvHTML(v) {
    const A = K(), now = Date.now(), n = v.players.length;
    if (v.phase === 'over') return '<main class="pk-tv over">' + overHTML(v, null).replace('data-act="again"', 'data-admin="again"') + '</main>';
    const seats = v.players.map((p, i) => {
      const th = (90 + i * 360 / n) * Math.PI / 180, x = 50 + 47 * Math.cos(th), y = 50 + 45 * Math.sin(th), bx = 50 + 29 * Math.cos(th), by = 50 + 25 * Math.sin(th);
      const fresh = tv.actAt[p.name] && now - tv.actAt[p.name] < 1600, win = v.result && v.result.pots.some(r => !r.refund && r.winners.indexOf(p.name) >= 0);
      const cards = p.cards ? (p.hole ? p.hole.map(c => card(c, { cls: 'sm' + (winFive(v) && winFive(v).indexOf(c) < 0 ? ' dim' : winFive(v) ? ' hot' : '') })).join('') : card(null, { cls: 'sm' }) + card(null, { cls: 'sm' })) : '';
      return '<div class="pk-s' + (p.name === v.turn ? ' turn' : '') + (p.folded ? ' folded' : '') + (!p.alive ? ' out' : '') + (p.allin ? ' allin' : '') + (win ? ' win' : '') + '" style="--x:' + x.toFixed(1) + '%;--y:' + y.toFixed(1) + '%">' +
        '<div class="pk-s-cards' + (tv.dealAt && now - tv.dealAt < 1200 ? ' deal' : '') + '" style="--i:' + i + '">' + cards + '</div>' +
        '<div class="pk-s-plate">' + A.av(p.name, 'lg') + (p.name === v.turn && v.ms != null ? '<i class="pk-ring" style="animation-duration:' + v.total + 'ms;animation-delay:-' + (v.total - v.ms) + 'ms"></i>' : '') +
        '<div class="pk-s-txt"><b>' + esc(p.name) + '</b><span>' + (p.alive ? fmt(p.chips) : 'Cháy túi · ' + place(p.place)) + '</span></div>' + (p.dealer ? dealerCoin() : '') + '</div>' +
        (p.last && p.alive ? '<div class="pk-s-act' + (fresh ? ' pop' : '') + '">' + lastLabel(p.last, true) + '</div>' : '') +
        (p.shown && p.alive && !p.folded ? '<div class="pk-s-hand">' + handLabel(p.shown.name) + '</div>' : '') +
        '</div>' + (p.bet ? '<div class="pk-bet' + (fresh ? ' slide' : '') + '" style="--x:' + bx.toFixed(1) + '%;--y:' + by.toFixed(1) + '%">' + chips(p.bet) + '</div>' : '');
    }).join('');
    const newFrom = now - tv.streetAt < 1500 ? tv.streetFrom : null;
    return '<main class="pk-tv"><div class="pk-table"><div class="pk-rim"></div>' + seats +
      '<div class="pk-center">' + board(v, { newFrom }) +
      '<div class="pk-pot big' + (v.result && now - tv.winAt < 1500 ? ' won' : '') + '">' + (v.pot ? chips(v.pot) : '') + '</div>' +
      (v.result ? resultLine(v, null) : '<div class="pk-hinfo">Hand ' + v.handNo + ' · Blinds ' + fmt(v.blinds.sb) + ' / ' + fmt(v.blinds.bb) + (v.running ? ' · <b>All-in!</b>' : '') + '</div>') +
      '</div></div>' +
      '<aside class="pk-side"><h3>Hand ranks</h3>' + guideHTML() + '<h3>Log</h3><ol class="pk-log">' + v.log.slice(-8).reverse().map(l => '<li>' + esc(l) + '</li>').join('') + '</ol></aside></main>';
  }

  /* ---------- lobby bits ---------- */
  function lobbyOptsHTML(v, attr) {
    const o = v.pkOpts || {}, row = (label, k, list) => '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[k]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="pkopts" data-arg="' + k + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    return '<div class="pk-opts">' + row('Chips', 'stack', [[500, '500'], [1000, '1.000'], [2000, '2.000'], [5000, '5.000']]) +
      row('Blinds', 'speed', [['fixed', 'Fixed'], ['normal', '×2 every 12 hands'], ['turbo', 'Turbo ×2 / 6']]) +
      row('Turn clock', 'turnSec', [[20, '20s'], [40, '40s'], [60, '60s']]) + '</div>';
  }
  function rulesHTML() {
    return '<div class="pk-rules"><p><b>Texas Hold’em, no limit.</b> Everyone gets 2 cards; 5 shared cards come out in three steps (flop 3, turn 1, river 1). ' +
      'Make the best 5-card hand from your 2 + the 5, or make everyone else fold. Bet, call, raise or fold each round — the last one with chips wins.</p>' + guideHTML() + '</div>';
  }

  window.PokerUI = { phone, phoneModal, onAct, onEvents, tvHTML, tvEvents, lobbyOptsHTML, rulesHTML, guideHTML, card, chips, fmt };
})();
