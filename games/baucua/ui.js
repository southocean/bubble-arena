/* Bầu Cua Tôm Cá: the phone and the big screen. Vietnamese only (a Tết table game, see NAM-NGU §1b).
   Phone: the purse on top, the porcelain bowl on its plate (it shakes, then lifts on the three dice), the lacquer mat of six
   animals to tap your coins onto, the coin tray, and the action row (🏮 Bảng left, Xong right, the clock above).
   Big screen: the Tết courtyard; the bowl and the mat on the red tablecloth with everyone's bets as little avatars; the
   purses down the side; the last rolls along the bottom. The luck spirits (Ông Địa, Thần Tài, the child with lì xì, the
   sad cat, the carp turning dragon, the lion head) come out for the moments. The shell routes data-act="bc-…" here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const ART = 'art/baucua/', AV = '?v=1';
  const img = (n, cls, extra) => '<img class="' + (cls || '') + '" src="' + ART + n + '.webp' + AV + '" alt=""' + (extra || '') + ' draggable="false">';
  const bc = { chip: 5, round: 0, stage: '', born: {}, seen: 0, board: false, guide: false, endAsk: 0, pop: null };
  const born = key => { const t = bc.born[key] || (bc.born[key] = Date.now()); return Date.now() - t; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const hashS = str => { let h = 7; for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const xu = n => n + ' xu';
  const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n);

  /* ---------- pieces ---------- */
  const coin = (n, cls) => '<span class="bc-coin' + (cls ? ' ' + cls : '') + '">' + img('coin') + '<b>' + n + '</b></span>';
  // one die: a lacquer tile on a little ivory cube, tilted a touch (stable per round + slot so re-renders don't wobble)
  function die(sym, i, v, big) {
    const r = ((hashS(v.round + ':' + i) % 17) - 8);
    return '<span class="bc-die' + (big ? ' big' : '') + '" style="--r:' + r + 'deg;--i:' + i + '">' + img(sym) + '</span>';
  }
  // the bowl on its plate. bet: resting; roll: shaking; show: lifted off the three dice
  function bowl(v, tv) {
    const st = v.stage, lifted = st === 'show' || st === 'end' || v.phase === 'over';
    const key = 'lift' + v.game + ':' + v.round + (tv ? 'tv' : '');
    const dice = lifted && v.dice ? '<span class="bc-dice">' + v.dice.map((d, i) => die(d, i, v, tv)).join('') + '</span>' : '';
    const ago = lifted ? born(key) : 0;
    return '<div class="bc-bowlbox st-' + (lifted ? 'show' : st) + (tv ? ' tv' : '') + '" style="--ago:-' + ago + 'ms">' + img('plate', 'bc-plate') + dice +
      img('bowl', 'bc-bowl') + (st === 'roll' ? '<i class="bc-dust"></i>' : '') + '</div>';
  }
  // who has what on an animal: avatars with their amount (yours first, as a coin stack)
  function stakes(v, k, tv) {
    const list = (v.table[k] || []).slice().sort((a, b) => (b.name === v.me) - (a.name === v.me) || b.amt - a.amt);
    const others = tv ? list : list.filter(x => x.name !== v.me), max = tv ? 6 : 4;
    return '<span class="bc-who">' + others.slice(0, max).map(x => '<span class="bc-st">' + K().av(x.name, 'xs') + (tv ? '<b>' + x.amt + '</b>' : '') + '</span>').join('') +
      (others.length > max ? '<span class="bc-more">+' + (others.length - max) + '</span>' : '') + '</span>';
  }
  function mat(v, tv) {
    const lifted = !!v.dice, hits = k => lifted ? v.dice.filter(d => d === k).length : 0;
    return '<div class="bc-mat' + (tv ? ' tv' : '') + (lifted ? ' lifted' : '') + '">' + v.syms.map((k, i) => {
      const mine = v.myBets[k] || 0, h = hits(k);
      const cls = (h ? ' hit h' + h : lifted ? ' miss' : '') + (mine ? ' mine' : '') + (!tv && v.stage === 'bet' && v.inGame && !v.myDone ? ' live' : '');
      return '<div class="bc-tile' + cls + '" data-sym="' + k + '"' + (!tv && v.stage === 'bet' && v.inGame ? ' data-act="bc-bet"' : '') + ' style="--i:' + i + '">' + img(k, 'bc-art') +
        '<span class="bc-name">' + v.symNames[k] + '</span>' + stakes(v, k, tv) +
        (h ? '<span class="bc-hits" style="animation-delay:' + (700 + i * 90) + 'ms">×' + h + '</span>' : '') +
        (!tv && mine ? '<span class="bc-mine"' + (v.stage === 'bet' && !v.myDone ? ' data-act="bc-unbet" data-sym="' + k + '"' : '') + '>' + coin(mine, 'stack') + (v.stage === 'bet' && !v.myDone ? '<i class="bc-x">✕</i>' : '') + '</span>' : '') +
        '</div>';
    }).join('') + '</div>';
  }
  function history(v, n) {
    const h = (v.history || []).slice(0, n || 6);
    if (!h.length) return '';
    return '<div class="bc-hist">' + h.map((d, j) => '<span class="bc-hrow' + (j ? '' : ' last') + '">' + d.map(k => img(k, 'bc-hd')).join('') + '</span>').join('') + '</div>';
  }
  // the luck spirit for how a round went for you
  function spirit(v, r) {
    const triple = v.dice && v.dice[0] === v.dice[1] && v.dice[1] === v.dice[2];
    if (!r || !r.bet) return triple ? 'carp' : null;
    if (r.net >= 30) return 'thantai';
    if (r.net > 0) return triple ? 'carp' : 'child';
    if (r.net === 0) return 'ongdia';
    return 'cat';
  }
  const LINES = { thantai: 'Thần Tài gõ cửa!', child: 'Lộc về!', carp: 'Cá chép hoá rồng!', ongdia: 'Hoà vốn, Ông Địa cười', cat: 'Xui rồi…' };

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    bc.render = ctx.render; bc.lastV = v;
    if (v.round !== bc.round || v.stage !== bc.stage) { bc.round = v.round; bc.stage = v.stage; }
    if (v.phase === 'over') return '<section class="pk-ph bc over">' + endHTML(v, false) + '</section>';
    const me = v.players.find(p => p.name === v.me);
    if (bc.chip > v.myChips && v.myChips > 0) bc.chip = v.chipSizes.filter(c => c <= v.myChips).pop() || 1;
    let h = '<section class="pk-ph bc st-' + v.stage + '">' + top(v, me);
    if (!me) h += '<p class="pk-watch">👀 Bạn đang xem ván này</p>';
    h += '<div class="bc-scene">' + bowl(v, false) + sideNote(v) + '</div>';
    h += mat(v, false);
    h += me ? lower(v) : '';
    h += '<div class="pk-act">' + actions(v, ctx) + '</div>';
    return h + '</section>';
  }
  function top(v, me) {
    const r = v.result && me ? v.result[me.name] : null;
    return '<div class="bc-top"><span class="bc-round">Ván <b>' + v.round + '</b>' + (v.rounds ? '/' + v.rounds : '') + '</span>' +
      (me ? '<span class="bc-purse" id="bc-purse">' + img('coins', 'bc-pi') + '<b>' + me.chips + '</b><small>xu</small>' + (me.debt ? '<em title="Lì xì đã nhận">🧧' + me.debt + '</em>' : '') +
        (r && r.bet && v.stage === 'show' ? '<i class="bc-net ' + (r.net > 0 ? 'up' : r.net < 0 ? 'dn' : 'z') + '" style="animation-delay:-' + Math.max(0, born('net' + v.round) - 1400) + 'ms">' + signed(r.net) + '</i>' : '') + '</span>' : '') +
      '<button class="pk-guide-btn" data-act="bc-guide">Luật</button></div>';
  }
  // beside the bowl: the last rolls while betting, the spirit when it lifts
  function sideNote(v) {
    if (v.stage === 'show') {
      const r = v.result && v.me ? v.result[v.me] : null, s = spirit(v, r);
      return '<div class="bc-side res">' + (s ? img(s, 'bc-spirit s-' + s, ' style="animation-delay:-' + Math.max(0, born('sp' + v.round) - 1200) + 'ms"') + '<b>' + LINES[s] + '</b>' : '') +
        (r && r.bet ? '<small>' + (r.back ? 'Đặt ' + r.bet + ', về ' + r.back : 'Mất ' + r.bet + ' xu') + '</small>' : '<small>Ván này bạn không đặt</small>') + '</div>';
    }
    if (v.stage === 'roll') return '<div class="bc-side"><b class="bc-shake-t">Lắc, lắc, lắc…</b></div>';
    return '<div class="bc-side">' + (v.history.length ? '<small>Mấy ván trước</small>' + history(v, 3) : '<small>Chạm vào con vật để đặt xu</small>') + '</div>';
  }
  // under the mat: the coin tray while betting
  function lower(v) {
    if (v.stage !== 'bet') return '<div class="bc-tray quiet"></div>';
    const staked = Object.keys(v.myBets).reduce((a, k) => a + v.myBets[k], 0);
    return '<div class="bc-tray"><button class="bc-undo" data-act="bc-unbet"' + (staked && !v.myDone ? '' : ' disabled') + '>↶<small>Hoàn</small></button>' + v.chipSizes.map(c => '<button class="bc-chip' + (bc.chip === c ? ' on' : '') + '" data-act="bc-chip" data-c="' + c + '"' + (c > v.myChips && !(bc.chip === c) ? ' disabled' : '') + ' aria-label="' + c + ' xu">' + coin(c) + '</button>').join('') + '</div>';
  }
  function actions(v) {
    const A = K(), me = v.players.find(p => p.name === v.me);
    if (!me) return '';
    const left = '<button class="btn ghost" data-act="bc-board">🏮 Bảng</button>';
    const row = right => '<div class="pk-btns cols2">' + left + right + '</div>';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const bar = label => v.ms != null ? A.tbar(end, v.total, label) : '<div class="tbar"></div>';
    if (v.stage === 'bet') {
      const staked = Object.keys(v.myBets).reduce((a, k) => a + v.myBets[k], 0);
      const late = v.players.filter(p => !p.done).map(p => p.name).filter(n => n !== v.me);
      if (v.myDone) return '<div class="pk-turn">' + bar('Hết giờ: mở bát') + row('<button class="btn ghost" data-act="bc-undone">' + (late.length ? 'Chờ ' + (late.length <= 2 ? late.map(esc).join(', ') : late.length + ' người') : 'Mở bát…') + '<small>chạm để đặt thêm</small></button>') + '</div>';
      return '<div class="pk-turn">' + bar('Hết giờ: mở bát') + row('<button class="btn timed" data-act="bc-done">' + (staked ? '✓ Xong · ' + staked + ' xu' : 'Ván này không đặt') + (v.ms != null ? A.ring(end, v.total) : '') + '</button>') + '</div>';
    }
    if (v.stage === 'roll') return '<div class="pk-turn"><div class="tbar"></div>' + row('<div class="pk-wait-row">🥣 Đang lắc bát…</div>') + '</div>';
    if (v.stage === 'show') {
      const done = v.ready.indexOf(v.me) >= 0, late = v.players.filter(p => v.ready.indexOf(p.name) < 0).map(p => esc(p.name));
      return '<div class="pk-turn">' + bar(v.final ? 'Hết giờ: xem ai thắng lớn' : 'Hết giờ: ván sau tự bắt đầu') + row('<button class="btn timed' + (done ? ' ghost' : '') + '" data-act="bc-next"' + (done ? ' disabled' : '') + '>' +
        (done ? 'Chờ ' + (late.length <= 2 ? late.join(', ') : late.length + ' người') : v.final ? '🏮 Xem kết quả' : '🎲 Ván sau') + A.ring(end, v.total) + '</button>') + '</div>';
    }
    return '';
  }

  /* ---------- modals ---------- */
  function phoneModal(v) {
    if (bc.board) return '<div class="modal-bg" data-act="bc-board"><div class="modal bc-modal"><div class="bc-mscroll"><h3>🏮 Túi xu</h3>' + board(v) +
      (v.history && v.history.length ? '<h3>Các ván</h3>' + history(v, 12) : '') + (v.canEnd ? '<button class="btn ghost" data-act="bc-endgame">' + (bc.endAsk ? 'Chạm lần nữa để kết thúc' : 'Kết thúc ván') + '</button>' : '') +
      '</div><button class="btn ghost bc-close" data-act="bc-board">Đóng</button></div></div>';
    if (bc.guide) return '<div class="modal-bg" data-act="bc-guide"><div class="modal bc-modal"><div class="bc-mscroll"><h3>🎲 Bầu Cua Tôm Cá</h3>' + rules() + '</div><button class="btn ghost bc-close" data-act="bc-guide">Đóng</button></div></div>';
    return '';
  }
  function board(v, tv) {
    const ranked = v.players.slice().sort((a, b) => b.score - a.score || b.chips - a.chips);
    return '<ol class="bc-board' + (tv ? ' tv' : '') + '">' + ranked.map((p, i) => {
      const r = v.result && v.stage === 'show' ? v.result[p.name] : null;
      return '<li class="' + (p.name === v.me ? 'me' : '') + (i === 0 && p.score > 0 ? ' lead' : '') + (v.stage === 'bet' && p.done ? ' done' : '') + '" data-rn="' + esc(p.name) + '">' + K().av(p.name, tv ? 'sm' : 'xs') + '<b>' + esc(p.name) + '</b>' +
        (v.stage === 'bet' && tv ? '<small class="bc-bst">' + (p.done ? '✓ ' : '') + (p.staked ? p.staked + ' đặt' : p.done ? 'bỏ qua' : '…') + '</small>' : '') +
        (r && r.bet ? '<i class="bc-net ' + (r.net > 0 ? 'up' : r.net < 0 ? 'dn' : 'z') + '">' + signed(r.net) + '</i>' : '') +
        '<em>' + p.chips + (p.debt ? '<small>🧧' + p.debt + '</small>' : '') + '</em></li>';
    }).join('') + '</ol>';
  }
  function rules() {
    return '<div class="pk-rules bc-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Bầu Cua Tôm Cá</b>, trò lắc bát ngày Tết. 2–12 người. Nhà cái là trò chơi, nên ai cũng được chơi. Mỗi người bắt đầu với <b>100 xu</b>.</p>' +
      '<div class="bc-rex">' + ['nai', 'bau', 'ga', 'ca', 'cua', 'tom'].map(k => img(k)).join('') + '</div>' +
      '<p><b>Đặt:</b> chọn đồng xu (1, 5, 10, 25) rồi chạm vào con vật. Đặt bao nhiêu con cũng được. Chạm vào xu trên con vật để lấy lại. Xong thì bấm <b>Xong</b>; ai cũng xong (hoặc hết giờ) thì mở bát.</p>' +
      '<p><b>Mở bát:</b> ba con xúc xắc. Mỗi con ra trùng con bạn đặt thì được trả bằng số xu đã đặt, và giữ lại tiền đặt. Ra 2 con: gấp đôi; ra 3 con: gấp ba. Không ra con nào: mất tiền đặt.</p>' +
      '<p><b>Hết xu?</b> Ông Địa lì xì <b>20 xu</b> đầu ván sau, để không ai phải ngồi xem. Lì xì được tính là nợ khi xếp hạng.</p>' +
      '<p><b>Hết ván</b> (10, 15, 20 ván, hoặc chủ phòng kết thúc): ai nhiều xu nhất (trừ lì xì) thắng lớn.</p></div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="bc-tv over">' + bg() + endHTML(v, true) + '</main>';
    const st = v.stage, A = K();
    const clock = label => v.ms != null ? A.tbar((v.receivedAt || Date.now()) + v.ms, v.total, label) : '';
    const head = '<div class="bc-thead">' + img('lion', 'bc-hlion') + '<span class="bc-tround">Ván <b>' + v.round + '</b>' + (v.rounds ? ' / ' + v.rounds : '') + '</span></div>';
    const msg = st === 'bet' ? 'Đặt cược đi! Chạm vào con vật trên điện thoại' : st === 'roll' ? 'Lắc, lắc, lắc…' : tvLine(v);
    return '<main class="bc-tv st-' + st + '">' + bg() + head +
      '<div class="bc-tcenter"><div class="bc-tbowl">' + bowl(v, true) + '<p class="bc-tmsg">' + msg + '</p>' +
      '<div class="bc-tclock">' + (st === 'bet' ? clock('Hết giờ: mở bát') : st === 'show' ? clock(v.final ? 'Ván cuối' : 'Ván sau') : '') + '</div></div>' + mat(v, true) + '</div>' +
      '<aside class="bc-tside"><h3>Túi xu</h3>' + board(v, true) + '</aside>' +
      '<div class="bc-tfoot">' + (v.history.length ? '<small>Các ván trước</small>' + history(v, 8) : '') + '</div>' + tvSpirits(v) + '</main>';
  }
  // the room's line when the bowl lifts: the biggest winner, or the bank's day
  function tvLine(v) {
    if (!v.result) return '';
    const rs = Object.keys(v.result).map(n => Object.assign({ name: n }, v.result[n])).filter(r => r.bet);
    const triple = v.dice[0] === v.dice[1] && v.dice[1] === v.dice[2];
    if (!rs.length) return triple ? 'Ba con ' + v.symNames[v.dice[0]] + '!' : 'Không ai đặt ván này';
    const best = rs.slice().sort((a, b) => b.net - a.net)[0];
    if (best.net > 0) return (triple ? 'Ba con ' + v.symNames[v.dice[0]] + '! ' : '') + '<b>' + esc(best.name) + '</b> ăn ' + best.net + ' xu';
    return (triple ? 'Ba con ' + v.symNames[v.dice[0]] + '! ' : '') + 'Nhà cái ăn hết!';
  }
  function tvSpirits(v) {
    if (v.stage !== 'show' || !v.result) return '';
    const rs = Object.keys(v.result).map(n => v.result[n]).filter(r => r.bet);
    const triple = v.dice[0] === v.dice[1] && v.dice[1] === v.dice[2];
    const best = rs.reduce((a, r) => Math.max(a, r.net), -1e9);
    const s = triple ? 'carp' : best >= 30 ? 'thantai' : best > 0 ? 'child' : rs.length ? 'cat' : null;
    return s ? '<div class="bc-tspirit s-' + s + '" style="animation-delay:-' + Math.max(0, born('tsp' + v.round) - 1100) + 'ms">' + img(s) + '</div>' : '';
  }
  const bg = () => '<div class="bc-bg">' + img('bg') + '</div>';

  /* ---------- the end ---------- */
  function endHTML(v, tvMode) {
    const ranked = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99));
    const W = v.winners || [], mine = v.players.find(p => p.name === v.me), iWon = W.indexOf(v.me) >= 0;
    const names = W.map(n => n === v.me ? 'Bạn' : esc(n));
    const title = (names.length > 1 ? names.slice(0, -1).join(', ') + ' và ' + names[names.length - 1] : names[0] || 'Ai đó') + ' thắng lớn!';
    const MED = ['🥇', '🥈', '🥉'], last = ranked.length > 2 ? ranked[ranked.length - 1].name : null;
    return '<div class="bc-end' + (tvMode ? ' tv' : '') + '" style="--ago:-' + born('end' + v.game + (tvMode ? 'tv' : '')) + 'ms"><div class="bc-rays"></div>' +
      '<div class="bc-endfig">' + img('thantai', 'bc-endtt') + img('firecracker', 'bc-endfc l') + img('firecracker', 'bc-endfc r') + '</div>' +
      '<h2 class="bc-stamp">' + title + '</h2><p class="bc-endsub">' + (v.why === 'host' ? 'Ván kết thúc sớm' : 'Hết ' + v.round + ' ván') + '</p>' +
      (!tvMode && mine && !iWon ? '<p class="bc-mineline">Bạn về thứ ' + mine.place + ' · ' + mine.score + ' xu' + (mine.debt ? ' (đã trừ ' + mine.debt + ' lì xì)' : '') + '</p>' : '') +
      '<ol class="bc-final">' + ranked.map((p, i) => '<li class="' + (p.name === v.me ? 'me' : '') + (p.place === 1 ? ' first' : '') + '" style="--i:' + i + '"><span>' + (MED[p.place - 1] || p.place) + '</span>' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' +
        (p.name === last && p.score < 100 ? img('cat', 'bc-lastcat') : '') + '<em>' + p.score + '<small>' + (p.debt ? p.chips + ' − 🧧' + p.debt : 'xu') + '</small></em></li>').join('') + '</ol>' +
      (tvMode ? '' : '<div class="bc-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div>') + '</div>';
  }

  /* ---------- moments ---------- */
  // a coin flies from an element to another (the tile to your purse)
  function flyCoin(from, to, delay) {
    setTimeout(() => {
      const a = from && from.getBoundingClientRect(), b = to && to.getBoundingClientRect(); if (!a || !b) return;
      const d = document.createElement('div'); d.className = 'bc-fly'; d.innerHTML = img('coin');
      document.body.appendChild(d);
      const x0 = a.left + a.width / 2 - 14 + (Math.random() - .5) * a.width * .5, y0 = a.top + a.height / 2 - 14, x1 = b.left + 10, y1 = b.top + b.height / 2 - 14;
      d.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.6)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: 'translate(' + ((x0 + x1) / 2) + 'px,' + (Math.min(y0, y1) - 60) + 'px) scale(1.1)', offset: .5 }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.7)', opacity: 1, offset: .9 }, { opacity: 0, transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.4)' }],
        { duration: 820, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' }).onfinish = () => d.remove();
    }, delay || 0);
  }
  // a short-lived pop over the screen (the lì xì from Ông Địa)
  function pop(html, ms) {
    const d = document.createElement('div'); d.className = 'bc-pop'; d.innerHTML = html; document.body.appendChild(d);
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 500); }, ms || 2600);
  }
  function events(evs, v, ctx, first, tvMode) {
    if (first) return;
    const A = K(), CT = C(), me = v.me, quiet = !tvMode && v.tvs;
    evs.forEach(e => {
      if (e.type === 'round') {
        if (!quiet) A.sfx('turn', 0.5);
        if (!tvMode && e.lixi && e.lixi.indexOf(me) >= 0) {
          setTimeout(() => { A.sfx('give', 0.8); pop(img('ongdia', 'bc-pop-og') + img('lixi', 'bc-pop-lx') + '<b>Ông Địa lì xì ' + v.lixiAmt + ' xu</b><small>Lộc đầu năm, chơi tiếp nào!</small>', 2800); }, 300);
          ctx && ctx.buzz && ctx.buzz([40, 30, 40]);
        } else if (tvMode && e.lixi && e.lixi.length) A.toast('🧧 Ông Địa lì xì ' + e.lixi.map(esc).join(', '));
      } else if (e.type === 'bet') { if (tvMode) A.sfx('chip', 0.35); else if (e.who === me) A.sfx('coin', 0.6); }
      else if (e.type === 'unbet') { if (!tvMode && e.who === me) A.sfx('chips', 0.4); }
      else if (e.type === 'roll') {
        if (!quiet) { A.sfx('rattle', 0.8); setTimeout(() => A.sfx('rattle', 0.75), 950); setTimeout(() => A.sfx('rattle', 0.7), 1800); }
        if (!tvMode && ctx && ctx.buzz) ctx.buzz([30, 60, 30, 60, 30, 60, 30]);
      } else if (e.type === 'show') {
        if (!quiet) A.sfx('lift', 0.7);
        if (!quiet) e.dice.forEach((d, i) => setTimeout(() => A.sfx('thump', 0.35), 250 + i * 120));
        if (e.triple && !quiet) setTimeout(() => { A.sfx('crackers', 0.7); CT && CT.shake(1, false); }, 700);
        const r = v.result && me ? v.result[me] : null;
        if (!tvMode && r && r.bet) setTimeout(() => {
          if (r.net > 0) {
            A.sfx(r.net >= 30 ? 'chipsWin' : 'chips', 0.8); if (r.net >= 30) CT && CT.confetti(60);
            const purse = document.getElementById('bc-purse');
            document.querySelectorAll('.bc-mat:not(.tv) .bc-tile.hit.mine').forEach((t, i) => { for (let j = 0; j < 4; j++) flyCoin(t, purse, i * 120 + j * 90); });
            ctx && ctx.buzz && ctx.buzz([50]);
          } else if (r.net < 0) { A.sfx('skip', 0.5); }
        }, 900);
        if (tvMode) setTimeout(() => {
          const anyWin = v.result && Object.keys(v.result).some(n => v.result[n].net > 0);
          A.sfx(anyWin ? 'chipsWin' : 'skip', 0.6); if (anyWin) CT && CT.confetti(e.triple ? 90 : 26);
        }, 1000);
      } else if (e.type === 'gameover') {
        const won = (e.winners || [e.winner]).indexOf(me) >= 0;
        if (tvMode || !quiet || won) { A.sfx('crackers', 0.8); setTimeout(() => A.sfx('gong', 0.6), 500); setTimeout(() => A.sfx('win', 0.8), 1100); }
        if (tvMode || won) setTimeout(() => CT && CT.confetti(120), 600);
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'bc-guide') { bc.guide = !bc.guide; ctx.render(); return; }
    if (a === 'bc-board') { bc.board = !bc.board; bc.endAsk = 0; ctx.render(); return; }
    if (a === 'bc-endgame') { if (!bc.endAsk) { bc.endAsk = 1; ctx.render(); setTimeout(() => { bc.endAsk = 0; ctx.render(); }, 4000); } else { bc.board = false; ctx.send({ type: 'endgame' }); } return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'bc-chip') { bc.chip = +el.dataset.c; K().sfx('coin', 0.4); ctx.render(); return; }
    if (a === 'bc-bet') {
      if (v.stage !== 'bet') return;
      if (v.myChips < 1) { K().sfx('skip', 0.5); K().toast('Hết xu rồi: chờ Ông Địa lì xì ván sau'); return; }
      const amt = Math.min(bc.chip, v.myChips), t = el.closest('.bc-tile');
      if (t) { t.classList.remove('tap'); void t.offsetWidth; t.classList.add('tap'); }
      ctx.send({ type: 'bet', sym: el.dataset.sym, amt }); return;
    }
    if (a === 'bc-unbet') { K().sfx('chips', 0.4); ctx.send(el.dataset.sym ? { type: 'unbet', sym: el.dataset.sym } : { type: 'unbet' }); return; }
    if (a === 'bc-next') { K().sfx('knock', 0.4); ctx.send({ type: 'next' }); return; }
    if (a === 'bc-done') { K().sfx('knock', 0.5); ctx.send({ type: 'done' }); return; }
    if (a === 'bc-undone') { ctx.send({ type: 'undone' }); }
  }

  window.BauCuaUI = {
    phone, tvHTML, onAct, phoneModal,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first) => { const L0 = bc.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); bc.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML: (v, attr) => { const o = v.bcOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o); return '<div class="pk-opts">' + R('rounds', 'Số ván', [[10, '10'], [15, '15'], [20, '20'], [0, 'Không giới hạn']]) + R('betSec', 'Giờ đặt', [[15, '15s'], [20, '20s'], [30, '30s']]) + '</div>'; },
    rulesHTML: rules
  };
})();
