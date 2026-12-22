/* Poker — phone and big-screen UI. The shell (app.js) owns the room, the header, the lobby, emoji and sound;
   it hands this module the view and a small context, and routes data-act="pk-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena; // the shell's kit: icon, av, esc, sfx, toast, tbar, ring
  const SUIT = { s: '♠', h: '♥', d: '♦', c: '♣' };
  const RANK = { T: '10' };
  const COURT = { J: 'Bồi', Q: 'Đầm', K: 'Già', A: 'Xì' }; // what the cards are called at a Vietnamese table
  const ACT = { fold: ['Fold', 'Bỏ'], check: ['Check', 'Xem'], call: ['Call', 'Theo'], bet: ['Bet', 'Cược'], raise: ['Raise', 'Tố'], allin: ['All-in', 'Tất tay'], sb: ['Small blind', 'Mù nhỏ'], bb: ['Big blind', 'Mù lớn'] };
  // one line for the feed: "Erik tố lên 60 · raises to 60"
  const SAY = { fold: (n) => [n + ' bỏ', 'folds'], check: (n) => [n + ' xem', 'checks'], call: (n, a) => [n + ' theo ' + fmt(a), 'calls ' + fmt(a)], bet: (n, a) => [n + ' cược ' + fmt(a), 'bets ' + fmt(a)],
    raise: (n, a) => [n + ' tố lên ' + fmt(a), 'raises to ' + fmt(a)], allin: (n, a) => [n + ' tất tay ' + fmt(a) + '!', 'all-in for ' + fmt(a)] };
  const EN = !!(window.I18N && window.I18N.en); // hands and calls carry both names: each language shows its own once
  const say = (en, vi, a) => (EN ? en + (a || '') + '<small>' + vi + '</small>' : vi + (a || ''));
  const ART = 'art/poker/', AV = '?v=1';
  const fmt = n => (n == null ? '' : Number(n).toLocaleString('vi-VN'));
  const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + fmt(Math.abs(n));
  const esc = s => K().esc(s);
  const place = n => n ? n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th') : '';

  /* ---------- pieces ---------- */
  function card(c, o) {
    o = o || {};
    const cls = 'pc' + (o.cls ? ' ' + o.cls : '');
    if (!c) return '<div class="' + cls + ' back"><i></i></div>';
    const r = c[0], s = c[1], red = s === 'h' || s === 'd', lab = RANK[r] || r;
    // painted art (art/poker): Già / Đầm / Bồi portraits for the court cards, the lotus / mai / bamboo suit emblems for the rest
    const mid = COURT[r] && r !== 'A'
      ? '<span class="pc-court"><img src="' + ART + 'court-' + r + '-' + (red ? 'r' : 'b') + '.webp' + AV + '" alt="" draggable="false"><small><i class="pc-cs">' + SUIT[s] + '</i>' + COURT[r] + '</small></span>'
      : '<span class="pc-pip' + (r === 'A' ? ' ace' : '') + '"><img src="' + ART + 'ace-' + s + '.webp' + AV + '" alt="" draggable="false"></span>';
    return '<div class="' + cls + (red ? ' red' : ' blk') + (COURT[r] && r !== 'A' ? ' court' : '') + '" data-c="' + c + '"><span class="pc-i"><b>' + lab + '</b><i>' + SUIT[s] + '</i></span>' + mid +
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
  const dealerCoin = () => '<i class="pk-dealer" title="Dealer (người chia)"><img src="' + ART + 'coin.webp' + AV + '" alt="Dealer"></i>';
  function lastLabel(l, big) {
    if (!l) return '';
    const t = ACT[l.k] || [l.k, ''];
    return '<span class="pk-last k-' + l.k + '">' + (EN ? t[0] : t[1] || t[0]) + (l.a && l.k !== 'fold' && l.k !== 'check' ? ' ' + fmt(l.a) : '') + (big && EN ? '<small>' + t[1] + '</small>' : '') + '</span>';
  }
  const handLabel = nm => nm ? (EN ? '<b>' + nm[1] + '</b>' : '<b>' + nm[0] + '</b>') : '';
  function board(v, o) {
    o = o || {};
    const win = winFive(v), out = [];
    for (let i = 0; i < 5; i++) {
      const c = v.board[i];
      out.push(c ? card(c, { cls: (win && win.indexOf(c) < 0 ? 'dim' : win ? 'hot' : '') + (o.newFrom != null && i >= o.newFrom ? ' deal' : '') + (o.slow && i === 4 && o.newFrom === 4 ? ' slow' : '') }) : '<div class="pc slot"></div>');
    }
    return '<div class="pk-board">' + out.join('') + '</div>';
  }
  function winFive(v) {
    const r = v.result;
    if (!r || !r.showdown) return null;
    const main = r.pots.find(p => !p.refund);
    return main && main.five ? main.five : null;
  }
  // Who won what, with which hand — then every other hand that was shown, then chips that just went back (uncalled)
  function resultLine(v, me, o) {
    const r = v.result;
    if (!r) return '';
    o = o || {};
    const pots = r.pots.filter(p => !p.refund), refunds = r.pots.filter(p => p.refund), winners = new Set([].concat(...pots.map(p => p.winners)));
    let h = '<div class="pk-result">' + pots.map((p, i) => '<div class="pr-row win">' + p.winners.map(w => K().av(w, 'sm')).join('') +
      '<span><b>' + p.winners.map(w => w === me ? 'You' : esc(w)).join(' & ') + '</b> win' + (p.winners.length > 1 || p.winners[0] === me ? '' : 's') + ' ' + chips(p.amount, { cls: 'sm' }) +
      (pots.length > 1 ? '<small>' + (i ? 'side pot' : 'main pot') + '</small>' : '') + (p.name ? '<em>' + handLabel(p.name) + '</em>' : r.uncontested ? '<em>everyone else folded</em>' : '') + '</span></div>').join('');
    if (o.losers !== false && r.showdown) h += v.players.filter(p => p.shown && !winners.has(p.name) && !p.folded).map(p => '<div class="pr-row lose">' + K().av(p.name, 'sm') +
      '<span><b>' + (p.name === me ? 'You' : esc(p.name)) + '</b> had <em>' + handLabel(p.shown.name) + '</em></span></div>').join('');
    h += refunds.map(p => '<div class="pr-row refund"><span>↩️ ' + fmt(p.amount) + ' nobody called goes back to <b>' + (p.winners[0] === me ? 'you' : esc(p.winners[0])) + '</b></span></div>').join('');
    return h + '</div>';
  }
  // the last thing that happened, in table words: what each player did, a new street, who won
  function feedLine(v) {
    const evs = (v.events || []).filter(e => e.type === 'act' || e.type === 'street' || e.type === 'deal' || e.type === 'win' || e.type === 'blinds');
    const e = evs[evs.length - 1];
    if (!e) return '';
    let vi, en;
    if (e.type === 'act') {
      const f = SAY[e.k] || (n => [n, e.k]); [vi, en] = f(e.by === v.me ? 'Bạn' : e.by, e.a);
      en = e.by === v.me ? 'You ' + ({ fold: 'fold', check: 'check', call: 'call ' + fmt(e.a), bet: 'bet ' + fmt(e.a), raise: 'raise to ' + fmt(e.a), allin: 'go all-in for ' + fmt(e.a) }[e.k] || e.k) : e.by + ' ' + en;
    }
    else if (e.type === 'street') { vi = { flop: 'Ra 3 lá', turn: 'Lá thứ tư', river: 'Lá cuối' }[e.street]; en = { flop: 'The flop', turn: 'The turn', river: 'The river' }[e.street]; }
    else if (e.type === 'deal') { vi = 'Ván ' + e.hand; en = e.dealer + ' deals'; }
    else if (e.type === 'win') { vi = e.winners.map(w => w === v.me ? 'Bạn' : w).join(' & ') + ' ăn ' + fmt(e.amount); en = e.uncontested ? 'everyone else folded' : 'at the showdown'; }
    else { vi = 'Tăng mù ' + fmt(e.sb) + ' / ' + fmt(e.bb); en = 'blinds up'; }
    return '<p class="pk-feed" data-k="' + e.seq + '"><b>' + esc(vi) + '</b>' + (EN || e.type === 'win' ? ' <span>' + esc(en) + '</span>' : '') + '</p>';
  }

  /* ---------- big moments: one splash for both screens, sized by what is at stake ---------- */
  let splashFree = 0;
  function splash(kind, o) {
    const now = Date.now(), at = Math.max(now, splashFree), dur = o.size === 'big' ? 2600 : 1900;
    splashFree = at + dur - 500; // the next one starts as this one fades
    if (at > now) { setTimeout(() => showSplash(kind, o, dur), at - now); return; }
    showSplash(kind, o, dur);
  }
  function showSplash(kind, o, dur) {
    const el = document.createElement('div');
    el.className = 'pk-splash ' + kind + ' ' + (o.size || 'mid') + (o.tv ? ' tv' : '');
    el.innerHTML = '<img src="' + (o.img || ART + (kind === 'allin' ? 'allin' : kind === 'bust' ? 'bust' : 'win') + '.webp' + AV) + '" alt=""><div class="sp-cap"><b>' + o.title + '</b>' + (o.sub ? '<span>' + o.sub + '</span>' : '') + '</div>';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), dur);
  }
  // how big is this pot, in big blinds
  const weight = (amount, v) => amount / Math.max(1, (v.blinds && v.blinds.bb) || 20);

  /* ---------- phone ---------- */
  const st = { peek: false, raise: null, hand: 0, guide: false, boardLen: 0, dealAt: 0, newFrom: null, turnEnd: 0, warned: 0, gain: null };
  function phone(v, ctx) {
    const me = v.me, mine = v.players.find(p => p.name === me), o = v.options, A = K(), now = Date.now();
    if (v.handNo !== st.hand) {
      st.hand = v.handNo; st.peek = false; st.raise = null; st.boardLen = 0;
      // dealt face down, then they turn over by themselves after a moment (tap first to flip them yourself)
      clearTimeout(st.flipT); st.flipped = false;
      const h = v.handNo;
      if (mine && mine.hole) st.flipT = setTimeout(() => { if (st.hand === h && !st.peek && !st.flipped) { st.peek = true; K().sfx('flip', 0.7); ctx.render(); } }, 1500);
    }
    if (v.board.length > st.boardLen) { st.newFrom = st.boardLen; st.dealAt = now; }
    st.boardLen = v.board.length;
    if (!o) st.raise = null;
    st.turnEnd = o && v.ms != null ? ctx.receivedAt + v.ms : 0;
    let h = '<section class="pk-ph' + (o ? ' myturn' : '') + (v.result ? ' res' : '') + '">';
    if (v.phase === 'over') return h + overHTML(v, me) + '</section>';
    h += '<div class="pk-info"><span>Hand <b>' + v.handNo + '</b></span><span>Blinds <b>' + fmt(v.blinds.sb) + ' / ' + fmt(v.blinds.bb) + '</b></span>' +
      '<button class="pk-guide-btn" data-act="pk-guide">Hand ranks</button></div>';
    if (!mine) h += '<p class="pk-watch">👀 You’re watching this game — you can join the next one.</p>';
    // the table: everyone in seat order (turn order) with what they did last, then the board and the pot
    h += '<div class="pk-seats">' + v.players.map(p => {
      const won = v.result && v.result.pots.some(r => !r.refund && r.winners.indexOf(p.name) >= 0);
      return '<div class="pk-seat' + (p.name === v.turn ? ' turn' : '') + (p.folded ? ' folded' : '') + (!p.alive ? ' out' : '') + (p.allin ? ' allin' : '') + (p.name === me ? ' mine' : '') + (won ? ' win' : '') + '">' +
        (p.dealer ? dealerCoin() : '') + A.av(p.name, 'sm') + '<span class="ps-n">' + esc(p.name) + '</span><span class="ps-c">' + (p.alive ? fmt(p.chips) : 'out · ' + place(p.place)) + '</span>' +
        (v.result && p.net ? '<span class="ps-net ' + (p.net > 0 ? 'up' : 'down') + '">' + signed(p.net) + '</span>' : p.last && p.alive && p.name !== me ? '<span class="ps-l">' + lastLabel(p.last) + '</span>' : '') +
        (p.name === v.turn && v.ms != null ? '<i class="ps-t" style="animation-duration:' + v.total + 'ms;animation-delay:-' + (v.total - v.ms) + 'ms"></i>' : '') +
        (p.hole && p.name !== me ? '<span class="ps-h">' + p.hole.map(c => card(c, { cls: 'xs' })).join('') + '</span>' : '') + '</div>';
    }).join('') + '</div>';
    const newFrom = now - st.dealAt < 1600 ? st.newFrom : null;
    h += '<div class="pk-felt">' + board(v, { newFrom, slow: v.running }) + '<div class="pk-pot">' + (v.pot ? 'Pot ' + chips(v.pot) : '&nbsp;') + '</div>' + resultLine(v, me) + '</div>';
    // my bust card first (above the fold), then my cards: kept on screen through the result, even when they knocked me out
    const hole = mine && mine.hole || [];
    if (mine && !mine.alive) {
      const by = mine.bustBy && v.players.find(p => p.name === mine.bustBy);
      h += '<div class="pk-busted"><img src="' + ART + 'bust.webp' + AV + '" alt=""><div><b>Cháy túi!</b><span>Out of chips — ' + place(mine.place) +
        (by ? ', knocked out by <b>' + esc(by.name) + '</b>' + (by.shown && mine.shown ? ' (' + by.shown.name[0] + ' beat your ' + mine.shown.name[0] + ')' : '') : '') + '. Watch the rest.</span></div></div>';
    }
    if (mine && (mine.alive || (v.result && hole.length))) {
      const folded = mine.folded;
      let status = '';
      if (v.result && mine.net != null) status = '<span class="pk-net ' + (mine.net > 0 ? 'up' : mine.net < 0 ? 'down' : '') + '">' + (mine.net ? signed(mine.net) : '±0') + ' <small>this hand</small></span>';
      if (mine.allin && !v.result) status += '<span class="pk-st allin">All-in · ' + fmt(mine.total) + ' in the pot</span>';
      if (folded) status += '<span class="pk-st">Folded — watch the hand</span>';
      else if (v.mine) status += '<span class="pk-st">' + handLabel(v.mine.name) + '</span>';
      else if (hole.length && !st.peek) status += '<span class="pk-st hint">Tap your cards to peek</span>';
      h += '<div class="pk-me' + (folded ? ' folded' : '') + '">' +
        '<button class="pk-hole' + (st.peek || v.result || v.running ? ' up' : '') + '" data-act="pk-peek" aria-label="Show or hide your cards">' +
        (hole.length ? hole.map((c, i) => '<span class="pk-flip" style="--i:' + i + '">' + card(null, { cls: 'lg face-b' }) + card(c, { cls: 'lg face-f' + (winFive(v) ? (winFive(v).indexOf(c) >= 0 ? ' hot' : ' dim') : '') }) + '</span>').join('') : '<span class="pk-wait">Next hand…</span>') + '</button>' +
        '<div class="pk-mine"><span class="pk-stack">' + (mine.chips ? chips(mine.chips) : '<b class="zero">0</b>') + '</span>' + status + '</div></div>';
    }
    h += feedLine(v);
    h += '<div class="pk-act">' + actionsHTML(v, ctx) + '</div>';
    return h + '</section>';
  }
  function actionsHTML(v, ctx) {
    const o = v.options, A = K();
    if (!o) {
      if (v.result && v.nextMs != null) {
        // Next hand: tap to be ready (it taps itself when the clock runs out); the hand starts once everyone is ready
        const meP = v.players.find(p => p.name === v.me), seatedN = v.players.filter(p => p.alive), ready = v.ready || [];
        const wait = seatedN.filter(p => ready.indexOf(p.name) < 0), secs = '<b class="secs" data-end="' + (ctx.receivedAt + v.nextMs) + '">' + Math.max(1, Math.ceil(v.nextMs / 1000)) + 's</b>';
        const lab = v.final ? 'See results' : 'Next hand';
        // a button the clock will press for you shows that clock as a ring round itself (same as Pháo Nổ's DRAW)
        const ring = A.ring(ctx.receivedAt + v.nextMs, v.nextTotal || 7000);
        if (!meP || !meP.alive) return '<p class="pk-status">' + A.icon('timer') + ' ' + lab + ' in ' + secs + '</p>';
        if (ready.indexOf(v.me) < 0) return '<div class="pk-btns cols1"><button class="btn timed" data-act="pk-next">' + lab + ring + '</button></div>';
        return '<div class="pk-btns cols1"><div class="pk-wait-row">Waiting for ' + wait.map(p => A.av(p.name, 'sm')).join('') + '</div></div>';
      }
      if (v.running) return '<p class="pk-status allin">🔥 All-in — the board runs out…</p>';
      // someone else's turn: the clock and the button row keep their places, the row just says who is thinking
      if (v.turn) return '<div class="pk-turn">' + (v.ms != null ? A.tbar(ctx.receivedAt + v.ms, v.total, esc(v.turn)) : '<div class="tbar"></div>') + '<div class="pk-btns cols1"><div class="pk-wait-row">' + A.av(v.turn, 'sm') + '<b>' + esc(v.turn) + '</b> is thinking…</div></div></div>';
      return '';
    }
    const end = ctx.receivedAt + v.ms;
    if (st.raise != null) {
      const amt = Math.max(o.minTo, Math.min(o.maxTo, st.raise)), allin = amt >= o.maxTo;
      const half = Math.max(o.minTo, Math.min(o.maxTo, o.curBet + Math.round((o.pot + o.toCall) / 2))), pot = Math.max(o.minTo, Math.min(o.maxTo, o.curBet + o.pot + o.toCall));
      return '<div class="pk-raise"><div class="pr-box">' +
        '<div class="pr-amt"><small>' + (o.curBet ? 'Raise to · Tố lên' : 'Bet · Cược') + '</small><b id="pk-amt-v">' + fmt(amt) + '</b>' + (allin ? '<em>All-in</em>' : '') + '</div>' +
        '<div class="pr-slide"><button class="mini-btn pr-step" data-act="pk-step" data-d="-1" aria-label="Less">−</button><input id="pk-amt" type="range" min="' + o.minTo + '" max="' + o.maxTo + '" step="' + Math.max(1, Math.round(v.blinds.bb / 2)) + '" value="' + amt + '"><button class="mini-btn pr-step" data-act="pk-step" data-d="1" aria-label="More">+</button></div>' +
        '<div class="pr-pre">' + [['Min', o.minTo], ['½ pot', half], ['Pot', pot], ['All-in', o.maxTo]].map(x => '<button class="btn sm ghost' + (x[1] === amt ? ' on' : '') + '" data-act="pk-set" data-to="' + x[1] + '">' + x[0] + '</button>').join('') + '</div>' +
        '</div>' + A.tbar(end, v.total) + '<div class="pr-go"><button class="btn ghost" data-act="pk-raise-x">Back</button><button class="btn" data-act="pk-raise-go">' + (allin ? 'All-in · Tất tay ' : o.curBet ? 'Raise to ' : 'Bet ') + fmt(amt) + '</button></div></div>';
    }
    return '<div class="pk-turn">' + A.tbar(end, v.total, 'Your turn') + '<div class="pk-btns">' +
      '<button class="btn pk-fold" data-act="pk-do" data-t="fold">' + say('Fold', 'Bỏ') + '</button>' +
      (o.canCheck ? '<button class="btn pk-check" data-act="pk-do" data-t="check">' + say('Check', 'Xem') + '</button>'
        : '<button class="btn pk-call" data-act="pk-do" data-t="' + (o.toCall >= o.maxTo - o.bet ? 'allin' : 'call') + '">' + (o.toCall >= o.maxTo - o.bet ? say('All-in', 'Tất tay', ' ' + fmt(o.toCall)) : say('Call', 'Theo', ' ' + fmt(o.toCall))) + '</button>') +
      (o.canRaise ? '<button class="btn pk-raise-b" data-act="pk-raise">' + (o.curBet ? say('Raise', 'Tố') : say('Bet', 'Cược')) + '</button>' : '') +
      '</div></div>';
  }
  // what a raise costs from my stack, and what is left after it
  const costLine = (amt, o) => { const add = amt - o.bet, left = o.maxTo - amt; return '<b>+' + fmt(add) + ' · ' + (left ? 'còn ' + fmt(left) : 'hết sạch') + '</b><small>from your stack · ' + (left ? 'left after' : 'nothing left') + '</small>'; };
  function overHTML(v, me, tvMode) {
    const A = K(), ranked = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99)), s = v.stats || {};
    const busts = (s.busts || []).slice().sort((a, b) => a.place - b.place);
    return '<div class="pk-over' + (tvMode ? ' tv' : '') + '"><img class="pk-crown" src="' + ART + 'win.webp' + AV + '" alt=""><h2><span>' + (v.winner === me ? 'You take' : esc(v.winner) + ' takes') + ' every chip!</span></h2>' +
      '<ol class="pk-rank">' + ranked.map(p => { const b = busts.find(x => x.who === p.name); return '<li class="' + (p.name === me ? 'mine' : '') + '"><b class="n">' + place(p.place) + '</b>' + A.av(p.name, 'sm') + '<span>' + esc(p.name) + '</span>' +
        '<small>' + (p.place === 1 ? fmt(p.chips) + ' chips' : b ? 'out in hand ' + b.hand + (b.by ? ' · by ' + esc(b.by) : '') : '') + '</small></li>'; }).join('') + '</ol>' +
      '<p class="pk-stats">' + v.handNo + (v.handNo === 1 ? ' hand' : ' hands') + (s.biggest ? ' · biggest pot ' + fmt(s.biggest) + ' (' + esc(s.biggestBy) + ')' : '') + '</p>' +
      (tvMode ? '' : A.backBtn(v, v.receivedAt || Date.now(), true)) + '</div>';
  }
  function guideHTML() {
    const ex = ['As Ks Qs Js Ts', '9h 8h 7h 6h 5h', '7c 7d 7h 7s', 'Kc Kd Kh 2s 2d', 'Ad 9d 7d 4d 2d', 'Tc 9d 8h 7s 6c', 'Qc Qd Qh', 'Jc Jd 4h 4s', 'Ac Ad', 'Ac']; // only the cards that make the hand
    const names = window.Poker.HAND_NAMES.slice().reverse();
    return '<div class="pk-ranks">' + ex.map((e, i) => '<div class="pk-rk"><span class="rk-n">' + (i + 1) + '</span><span class="rk-c">' + e.split(' ').map(c => card(c, { cls: 'xs' })).join('') + '</span>' +
      '<span class="rk-t"><b>' + names[i][EN ? 1 : 0] + '</b>' + '</span></div>').join('') + '</div>';
  }
  function phoneModal(v) {
    if (!st.guide) return '';
    return '<div class="modal-bg" data-act="pk-guide"><div class="modal"><h3>Hand ranks · Thứ tự bài</h3><p class="hint">Best on top. Your best 5 of 7 cards count; when two hands are the same kind, the higher ranks win (Đôi K beats Đôi Q).</p>' + guideHTML() +
      '<button class="btn ghost" data-act="pk-guide">Close</button></div></div>';
  }
  function onAct(a, el, ctx) {
    const v = ctx.view, o = v && v.options;
    if (a === 'pk-next') { ctx.send({ type: 'next' }); return; }
    if (a === 'pk-peek') { st.peek = !st.peek; st.flipped = true; K().sfx('flip', 0.8); ctx.render(); return; }
    if (a === 'pk-guide') { st.guide = !st.guide; ctx.render(); return; }
    if (!o) return;
    if (a === 'pk-do') { ctx.send({ type: el.dataset.t }); st.raise = null; return; }
    if (a === 'pk-raise') { st.raise = o.minTo; ctx.render(); return; }
    if (a === 'pk-raise-x') { st.raise = null; ctx.render(); return; }
    if (a === 'pk-set') { st.raise = +el.dataset.to; ctx.render(); return; }
    if (a === 'pk-step') { const step = Math.max(1, v.blinds.bb); st.raise = Math.max(o.minTo, Math.min(o.maxTo, (st.raise || o.minTo) + (+el.dataset.d) * step)); ctx.render(); return; }
    if (a === 'pk-raise-go') { const to = Math.max(o.minTo, Math.min(o.maxTo, st.raise)); ctx.send(to >= o.maxTo ? { type: 'allin' } : { type: 'raise', to }); st.raise = null; }
  }
  let lastCtx = null;
  // the slider updates the numbers live (no re-render under the finger)
  document.addEventListener('input', e => {
    if (e.target.id !== 'pk-amt') return;
    st.raise = +e.target.value;
    const o = lastCtx && lastCtx.view && lastCtx.view.options;
    const lab = document.getElementById('pk-amt-v'); if (lab) lab.textContent = fmt(st.raise);

    const go = document.querySelector('[data-act="pk-raise-go"]'); if (go) go.textContent = (+e.target.value >= +e.target.max ? 'All-in · Tất tay ' : o && o.curBet ? 'Raise to ' : 'Bet ') + fmt(st.raise);
    const am = document.querySelector('.pr-amt'), em = am && am.querySelector('em'), full = +e.target.value >= +e.target.max;
    if (am && full && !em) am.insertAdjacentHTML('beforeend', '<em>All-in</em>'); else if (em && !full) em.remove();
    document.querySelectorAll('[data-act="pk-set"]').forEach(b => b.classList.toggle('on', +b.dataset.to === st.raise));
  });
  // the clock: ticks in the last 10 s of my turn, a buzz at 5 s, before the game folds for me
  setInterval(() => {
    if (!st.turnEnd) return;
    const left = Math.ceil((st.turnEnd - Date.now()) / 1000);
    if (left <= 10 && left > 0 && left !== st.warned) { st.warned = left; K().sfx('tick', 0.9); if (left === 5 && lastCtx && lastCtx.buzz) lastCtx.buzz([80, 60, 80]); }
  }, 250);
  // sounds, buzzes and splashes for what just happened. With a big screen in the room the phones stay quiet except for my own moments.
  function onEvents(evs, v, ctx, first) {
    lastCtx = ctx;
    if (first) return;
    const A = K(), tvOn = !!v.tvs, me = v.me;
    evs.forEach(e => {
      const mineE = e.by === me || e.who === me || (e.winners && e.winners.indexOf(me) >= 0);
      if (e.type === 'act') {
        if (e.k === 'allin') { if (window.CardTable) window.CardTable.shake(2, false); if (!tvOn || mineE) { A.sfx('chipsWin', 0.8); A.sfx('attack', 0.5); splash('allin', { title: (e.by === me ? 'Bạn' : esc(e.by)) + ' tất tay!', sub: 'All-in · +' + fmt(e.add), size: mineE ? 'big' : 'mid' }); } }
        else if (!tvOn || mineE) A.sfx(e.k === 'fold' ? 'fold' : e.k === 'check' ? 'knock' : 'chips', 0.9);
      } else if (e.type === 'street') { if (!tvOn) A.sfx(e.cards && e.cards.length > 1 ? 'deal' : 'snap', 0.9); }
      else if (e.type === 'deal') { if (!tvOn) { A.sfx('shuffle', 0.6); setTimeout(() => A.sfx('deal', 0.9), 450); } }
      else if (e.type === 'win') {
        const big = weight(e.amount, v) >= 25;
        if (big && window.CardTable) window.CardTable.shake(2, false);
        if (mineE) { A.sfx('chipsWin', 1); if (big) A.sfx('win', 0.8); ctx.buzz && ctx.buzz(big ? [150, 60, 150, 60, 300] : [100, 50, 100]); if (big || e.showdown) splash('win', { title: 'Bạn ăn ' + fmt(e.got && e.got[me] || e.amount) + '!', sub: 'You win the pot', size: big ? 'big' : 'mid' }); }
        else if (!tvOn) { A.sfx('chipsWin', big ? 0.8 : 0.55); if (big) splash('win', { title: e.winners.map(esc).join(' & ') + ' ăn ' + fmt(e.amount), size: 'mid' }); }
      }
      else if (e.type === 'bust') {
        if (window.CardTable) window.CardTable.shake(e.who === me ? 3 : 1, e.who === me);
        if (e.who === me) { A.sfx('explode', 0.45); ctx.buzz && ctx.buzz([300, 100, 300]); splash('bust', { title: 'Cháy túi!', sub: 'Out in ' + place(e.place) + (e.by ? ' — by ' + esc(e.by) : ''), size: 'big' }); }
        else setTimeout(() => A.toast('💸 <b>' + esc(e.who) + '</b> is out of chips — ' + place(e.place) + (e.by ? ' (by ' + esc(e.by) + ')' : '')), 1800);
      }
      else if (e.type === 'blinds') A.toast('⏫ Blinds up: <b>' + fmt(e.sb) + ' / ' + fmt(e.bb) + '</b>');
      else if (e.type === 'gameover') { A.sfx('win', 0.9); ctx.buzz && ctx.buzz([200, 80, 200, 80, 400]); }
    });
  }

  /* ---------- big screen ---------- */
  // flights: bets slide into the pot when a street ends; the pot slides to the winner(s) — all keyed to their start time,
  // so a re-render mid-flight carries on from where it was
  const tv = { seen: 0, streetAt: 0, streetFrom: 9, actAt: {}, winAt: 0, flights: [], gains: {}, last: null };
  const seatPos = (i, n, r) => { const th = (90 + i * 360 / n) * Math.PI / 180; return { x: 50 + r[0] * Math.cos(th), y: 50 + r[1] * Math.sin(th) }; };
  const SEAT_R = [47, 45], BET_R = [29, 25], POT = { x: 50, y: 52 };
  function tvEvents(evs, v, first, rerender) {
    const A = K(), now = Date.now(), prev = tv.last, n = v.players.length;
    evs.forEach(e => {
      if (e.seq <= tv.seen) return;
      tv.seen = e.seq;
      if (first) return;
      if (e.type === 'street') {
        tv.streetAt = now; tv.streetFrom = v.board.length - e.cards.length; A.sfx(e.cards.length > 1 ? 'deal' : 'snap', 1);
        if (prev) prev.players.forEach((p, i) => { if (p.bet) tv.flights.push({ from: seatPos(i, n, BET_R), to: POT, amount: p.bet, t: now + i * 60 }); });
      }
      else if (e.type === 'act') {
        tv.actAt[e.by] = now;
        if (e.k === 'allin') { A.sfx('chipsWin', 0.9); A.sfx('attack', 0.6); splash('allin', { title: esc(e.by) + ' tất tay!', sub: 'All-in · +' + fmt(e.add), size: 'big', tv: true }); }
        else A.sfx(e.k === 'fold' ? 'fold' : e.k === 'check' ? 'knock' : 'chips', 1);
      }
      else if (e.type === 'deal') { tv.dealAt = now; tv.streetFrom = 9; tv.gains = {}; A.sfx('shuffle', 0.7); setTimeout(() => A.sfx('deal', 1), 450); }
      else if (e.type === 'win') {
        tv.winAt = now;
        const big = weight(e.amount, v) >= 25;
        A.sfx('chipsWin', 1); if (big) A.sfx('win', 0.7);
        // any bets still out in front (an uncontested win mid-street) go in first, then the pot travels to each winner
        if (prev) prev.players.forEach((p, i) => { if (p.bet) tv.flights.push({ from: seatPos(i, n, BET_R), to: POT, amount: p.bet, t: now }); });
        v.players.forEach((p, i) => { if (p.net > 0) { tv.flights.push({ from: POT, to: seatPos(i, n, SEAT_R), amount: p.net, t: now + 500 }); tv.gains[p.name] = { amount: p.net, t: now + 1000 }; } });
        if (big) splash('win', { title: e.winners.map(esc).join(' & ') + ' ăn ' + fmt(e.amount) + '!', sub: e.showdown ? 'at the showdown' : 'everyone else folded', size: 'big', tv: true });
      }
      else if (e.type === 'reveal') A.sfx('peek', 0.6);
      else if (e.type === 'bust') { A.sfx('explode', 0.4); splash('bust', { title: esc(e.who) + ' cháy túi!', sub: 'Out in ' + place(e.place) + (e.by ? ' — by ' + esc(e.by) : ''), size: 'mid', tv: true }); }
      else if (e.type === 'gameover') A.sfx('win', 1);
    });
    if (tv.flights.length && rerender) { [700, 1300, 1800].forEach(ms => setTimeout(rerender, ms)); }
  }
  function tvHTML(v) {
    const A = K(), now = Date.now(), n = v.players.length;
    tv.last = v;
    if (v.phase === 'over') return '<main class="pk-tv over">' + overHTML(v, null, true) + '</main>';
    const five = winFive(v);
    const seats = v.players.map((p, i) => {
      const s = seatPos(i, n, SEAT_R), b = seatPos(i, n, BET_R);
      const fresh = tv.actAt[p.name] && now - tv.actAt[p.name] < 1600, win = v.result && v.result.pots.some(r => !r.refund && r.winners.indexOf(p.name) >= 0);
      const cards = p.cards ? (p.hole ? p.hole.map(c => card(c, { cls: 'sm' + (five ? (five.indexOf(c) < 0 ? ' dim' : ' hot') : '') })).join('') : card(null, { cls: 'sm' }) + card(null, { cls: 'sm' })) : '';
      const g = tv.gains[p.name];
      return '<div class="pk-s' + (p.name === v.turn ? ' turn' : '') + (p.folded ? ' folded' : '') + (!p.alive ? ' out' : '') + (p.allin ? ' allin' : '') + (win ? ' win' : '') + '" style="--x:' + s.x.toFixed(1) + '%;--y:' + s.y.toFixed(1) + '%">' +
        '<div class="pk-s-cards' + (tv.dealAt && now - tv.dealAt < 1200 ? ' deal' : '') + '" style="--i:' + i + '">' + cards + '</div>' +
        '<div class="pk-s-plate">' + A.av(p.name, 'lg') + (p.name === v.turn && v.ms != null ? '<i class="pk-ring" style="animation-duration:' + v.total + 'ms;animation-delay:-' + (v.total - v.ms) + 'ms"></i>' : '') +
        '<div class="pk-s-txt"><b>' + esc(p.name) + '</b><span>' + (p.alive ? fmt(p.chips) : 'Cháy túi · ' + place(p.place)) + '</span></div>' + (p.dealer ? dealerCoin() : '') + '</div>' +
        (g && now - g.t < 3500 ? '<div class="pk-gain" style="--d:' + (g.t - now) + 'ms">+' + fmt(g.amount) + '</div>' : '') +
        (p.last && p.alive && !(v.result && p.net) ? '<div class="pk-s-act' + (fresh ? ' pop' : '') + '">' + lastLabel(p.last, true) + '</div>' : '') +
        (v.result && p.net < 0 ? '<div class="pk-s-act"><span class="pk-last k-fold">' + signed(p.net) + '</span></div>' : '') +
        (p.shown && p.alive && !p.folded ? '<div class="pk-s-hand">' + handLabel(p.shown.name) + '</div>' : '') +
        '</div>' + (p.bet ? '<div class="pk-bet' + (fresh ? ' slide' : '') + '" style="--x:' + b.x.toFixed(1) + '%;--y:' + b.y.toFixed(1) + '%">' + chips(p.bet) + '</div>' : '');
    }).join('');
    tv.flights = tv.flights.filter(f => now - f.t < 900);
    const flights = tv.flights.map(f => '<div class="pk-fly" style="--x0:' + f.from.x.toFixed(1) + '%;--y0:' + f.from.y.toFixed(1) + '%;--x1:' + f.to.x.toFixed(1) + '%;--y1:' + f.to.y.toFixed(1) + '%;--d:' + (f.t - now) + 'ms">' + chips(f.amount) + '</div>').join('');
    const newFrom = now - tv.streetAt < 1500 ? tv.streetFrom : null;
    return '<main class="pk-tv"><div class="pk-table"><div class="pk-rim"></div>' + seats + flights +
      '<div class="pk-center">' + board(v, { newFrom, slow: v.running }) +
      '<div class="pk-pot big' + (v.result && now - tv.winAt < 1500 ? ' won' : '') + '">' + (v.pot ? chips(v.pot) : '') + '</div>' +
      (v.result ? resultLine(v, null) : '<div class="pk-hinfo">Hand ' + v.handNo + ' · Blinds ' + fmt(v.blinds.sb) + ' / ' + fmt(v.blinds.bb) + (v.running ? ' · <b>🔥 All-in!</b>' : '') + '</div>') +
      '</div></div>' +
      '<aside class="pk-side"><h3>Log</h3><ol class="pk-log">' + v.log.slice(-7).reverse().map(l => '<li>' + esc(l) + '</li>').join('') + '</ol></aside></main>';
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

  window.PokerUI = { phone, phoneModal, onAct, onEvents, tvHTML, tvEvents, lobbyOptsHTML, rulesHTML, guideHTML, card, chips, fmt, splash };
})();
