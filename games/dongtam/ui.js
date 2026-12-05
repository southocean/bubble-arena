/* Đồng Tâm: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   A night lake. Nobody talks: the table lays every card onto the lake in rising order, by feel.
   Phone (one screen, no scrolling):
     top    Màn n/N, the sen (lives) and the chuông (calm power), Luật;
     seats  the others: face, name, how many cards they still hold (✓ while touching in / agreeing to the chuông);
     lake   the pile (the top card big, the two before it under it), the lantern spirit (calm, nervous, cheering), the
            cards thrown out this màn (cracks red, chuông gold); the moment plays over it: 3·2·1, the crack and the lower
            cards still held, the chuông vote, the cards it turned up, the màn clearing with lanterns;
     mine   your LOWEST card big: touch it to lay it (the only card worth laying); the rest small beside it;
     row    🔔 Gõ chuông in the fixed left slot (Thôi in the vote), the status or Đồng ý on the right.
   No clock while playing. The AFK net shows as the corner badge only after a long silence.
   Big screen: the lake fills the screen, the pile huge in the middle, the players down both sides with their cards
   face down, the sen / chuông / màn track on top; the same moments, staged bigger.
   End: the màn track rolls in (perfect màn glow like lanterns), then the closest calls, the biggest crack and who laid
   the most cards. The shell routes data-act="dt-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const T = () => window.DongTam || { IDLE_MS: 55000, IDLE_SHOW: 25000 };
  const ART = 'art/dongtam/', AV = '?v=1';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const dt = { guide: false, render: null, rerender: null, seen: 0, born: {}, sent: null, idleT: 0, ctx: null, v: null };
  const since = (v, ago) => Date.now() - ((v.receivedAt || Date.now()) - (ago || 0));
  // how long ago a moment began, frozen at the first render that drew it: later renders emit the same delays (morph
  // leaves the running animation alone)
  const born = (key, v, ago) => { const b = dt.born; if (!(key in b)) { b[key] = Math.max(0, since(v, ago)); const ks = Object.keys(b); if (ks.length > 80) delete b[ks[0]]; } return b[key]; };
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const img = (f, cls) => '<img class="' + (cls || '') + '" src="' + ART + f + '.webp' + AV + '" alt="" draggable="false">';
  const meOf = v => v.players.find(p => p.name === v.me);
  const who = (v, n) => n === v.me ? 'Bạn' : esc(n);

  /* ---------- cards ---------- */
  // a cream rice-paper card with the number printed big (card-front.webp has an empty centre for it)
  const card = (c, cls, extra) => '<span class="dt-card ' + (cls || '') + '"' + (extra || '') + '>' + img('card-front', 'dt-cf') + '<b class="dt-num' + (c >= 100 ? ' w3' : '') + '">' + c + '</b></span>';
  const back = (cls, extra) => '<span class="dt-card dt-back ' + (cls || '') + '"' + (extra || '') + '>' + img('card-back', 'dt-cf') + '</span>';

  /* ---------- top: màn, sen, chuông ---------- */
  function top(v, tv) {
    const slots = Math.max(v.lives, v.peak || v.startLives || 0);
    const brk = v.stage === 'fail' && v.fail && v.fail.lives === v.lives ? v.lives : -1;
    const bel = brk >= 0 ? born('lfb' + v.game + '-' + v.level + '-' + v.pileN + (tv ? 't' : ''), v, v.stageAgo) : 0;
    const lives = Array.from({ length: slots }, (_, i) => i === brk
      ? '<i class="dt-life lost breaking" data-key="lfb' + i + '-' + v.level + '-' + v.pileN + '" style="--bd:' + Math.round(380 - bel) + 'ms">' + img('life') + '</i>'
      : '<i class="dt-life' + (i < v.lives ? '' : ' lost') + '" data-key="lf' + i + (i < v.lives ? 'on' : 'off') + '">' + img('life') + '</i>').join('');
    const calm = v.calm ? Array.from({ length: v.calm }, (_, i) => '<i class="dt-gong" data-key="cg' + i + '">' + img('calm') + '</i>').join('') : '<i class="dt-gong none">' + img('calm') + '</i>';
    return '<div class="dt-top' + (tv ? ' tv' : '') + '"><span class="dt-lvl"><small>Màn</small><b>' + Math.max(1, v.level) + '<em>/' + v.levels + '</em></b></span>' +
      '<span class="dt-res dt-lives n' + slots + '" aria-label="' + v.lives + ' sen">' + lives + '</span><span class="dt-res dt-calms n' + Math.max(1, v.calm) + '" aria-label="' + v.calm + ' chuông">' + calm + '</span>' +
      (tv ? '' : '<button class="pk-guide-btn dt-guide" data-act="dt-guide">Luật</button>') + '</div>';
  }

  /* ---------- seats ---------- */
  function seat(v, p, tv) {
    const st = v.stage, tick = (st === 'sync' || st === 'count') && p.ready;
    const ring = (st === 'vote' || st === 'agreed') && v.calmBy === p.name;
    const f = st === 'fail' && v.fail, culprit = f && f.by === p.name, hit = f && !culprit && f.lower.some(x => x.by === p.name);
    const lit = tv && (st === 'sync' || st === 'count') && p.ready;
    let chip = '';
    if (hit) {
      const i0 = f.lower.findIndex(x => x.by === p.name), k = f.lower.filter(x => x.by === p.name).length;
      const el = born('fl' + v.game + '-' + v.level + '-' + v.pileN + (tv ? 't' : ''), v, v.stageAgo);
      chip = '<i class="dt-chip" data-key="hc-' + esc(p.name) + '-' + v.pileN + '" style="--cd:' + Math.round(600 + i0 * 160 - el) + 'ms">−' + k + '&nbsp;lá</i>';
    }
    const backs = tv ? '<span class="dt-fan n' + Math.min(p.count, 12) + '">' + Array.from({ length: Math.min(p.count, 12) }, (_, i) => back('dtm', ' style="--i:' + i + '"')).join('') + '</span>' : '';
    return '<div class="dt-seat' + (p.count ? '' : ' empty') + (ring ? ' bell' : '') + (culprit ? ' culprit' : '') + (hit ? ' hit' : '') + (lit ? ' lit' : '') + (p.name === v.me ? ' me' : '') + '" data-zone="' + esc(p.name) + '" data-key="st-' + esc(p.name) + '">' +
      '<span class="dt-sav">' + K().av(p.name, tv ? 'md' : 'sm') + (tick ? '<i class="dt-tick">✓</i>' : '') + (ring ? '<i class="dt-sbell">' + img('calm') + '</i>' : '') + (lit ? '<i class="dt-bloom" data-key="bl-' + esc(p.name) + '-' + v.level + '">' + img('life') + '</i>' : '') + '</span>' + chip +
      '<span class="dt-sinfo"><small>' + esc(p.name) + '</small><b>' + (p.count ? '<i class="dt-mback"></i>' + p.count : '<em>hết lá</em>') + '</b></span>' + backs + '</div>';
  }

  /* ---------- the lake: pile, spirit, thrown cards, the moment ---------- */
  function mood(v, tv) {
    if (v.stage === 'clear' || (v.phase === 'over' && v.win)) return 'celebrate';
    if (v.stage === 'fail' || v.stage === 'vote' || (v.phase === 'over' && !v.win)) return 'nervous';
    if (v.stage === 'play') {
      if (v.lives === 1 && v.left > 1) return 'nervous';
      if (!tv && v.myHand.length && v.myHand[0] - v.top <= 3) return 'nervous hot'; // your card is close: the spirit sweats with you
      if (tv && v.hot) return 'nervous hot'; // the big screen: anybody's card is close
    }
    return 'calm';
  }
  const spirit = (v, tv) => { const m = mood(v, tv), f = m.split(' ')[0]; return '<span class="dt-spirit ' + m + '" data-key="sp-' + f + '">' + img('mascot-' + f) + '</span>'; };
  function pile(v, tv) {
    const P = v.pile, n = v.pileN;
    if (!n) return '<div class="dt-pile"><span class="dt-slot"><i>' + img('life', 'dt-slotic') + '</i></span></div>';
    const show = P.slice(-3), base = n - show.length;
    return '<div class="dt-pile">' + show.map((p, i) => {
      const idx = base + i, topCard = idx === n - 1, cracked = !p.ok && topCard && v.stage === 'fail';
      return card(p.c, 'pc d' + (show.length - 1 - i) + (topCard ? ' top' : '') + (cracked ? ' cracked' : ''), ' data-key="pc' + v.level + '-' + idx + '" data-pk="' + idx + '"');
    }).join('') + (v.stage === 'fail' && v.fail ? '<i class="dt-crackon" data-key="ck' + v.level + '-' + n + '" style="--el:' + Math.round(-born('fl' + v.game + '-' + v.level + '-' + n + (tv ? 't' : ''), v, v.stageAgo)) + 'ms">' + img('fx-fail', 'dt-crack') + '</i>' : '') +
      '<span class="dt-by' + (v.stage === 'fail' ? ' bad' : '') + '">' + K().av(P[P.length - 1].by, 'xs') + '</span></div>';
  }
  function outs(v, tv) {
    if (!v.out.length) return '<div class="dt-outs none"></div>';
    const list = v.out.slice().sort((a, b) => a.c - b.c), max = tv ? 8 : 9, more = list.length - max;
    return '<div class="dt-outs"><small>Ra hồ</small>' + list.slice(0, max).map(o => tv ? '<span class="dt-oc" data-key="o' + v.level + '-' + o.c + '">' + card(o.c, 'xs ' + o.why) + '<i class="dt-on">' + esc(o.by) + '</i></span>' : card(o.c, 'xs ' + o.why, ' data-key="o' + v.level + '-' + o.c + '"')).join('') + (more > 0 ? '<em>+' + more + '</em>' : '') + '</div>';
  }
  // the cards a moment turns up (the crack's lower cards, the chuông's lowest cards), with whose they were
  const fanned = (v, list, cls) => '<div class="dt-low n' + Math.min(list.length, 6) + '" style="--n:' + Math.max(2, list.length) + '">' + list.map((x, i) =>
    '<span class="dt-lw" data-i="' + i + '" style="--i:' + i + '">' + card(x.c, 'sm ' + cls) + '<small>' + who(v, x.by) + '</small></span>').join('') + '</div>';
  function moment(v, tv) {
    const st = v.stage, T2 = tv ? 't' : '';
    if (st === 'count') {
      const el = born('cd' + v.game + '-' + v.level + T2, v, v.stageAgo);
      return '<div class="dt-mo dt-count" data-key="cd' + v.level + T2 + '">' + ['3', '2', '1'].map((d, i) => '<b style="' + dl(i * 760 - el) + '">' + d + '</b>').join('') + '</div>';
    }
    if (st === 'sync') {
      return '<div class="dt-mo dt-sync" data-key="sy' + v.level + T2 + '"><h3>Màn ' + v.level + ' · ' + v.level + '&nbsp;lá</h3>' + (v.nextReward ? '<p>Qua màn: +1&nbsp;' + img(v.nextReward === 'life' ? 'life' : 'calm', 'dt-ric') + '</p>' : '') + '<i class="dt-ripple"></i><i class="dt-ripple r2"></i></div>';
    }
    if (st === 'fail' && v.fail) {
      const f = v.fail, el = born('fl' + v.game + '-' + v.level + '-' + v.pileN + T2, v, v.stageAgo);
      return '<div class="dt-mo dt-plate dt-fail" data-key="fl' + v.level + '-' + v.pileN + T2 + '" style="--el:' + Math.round(-el) + 'ms">' +
        '<p class="dt-ftitle"><b>Vỡ nhịp!</b></p><p class="dt-fwho">' + K().av(f.by, 'xs') + '<span><b>' + who(v, f.by) + '</b> đặt&nbsp;' + f.c + '</span></p>' +
        '<p class="dt-fhint">còn lá nhỏ hơn:</p>' + fanned(v, f.lower, 'red') +
        '<p class="dt-fsub">' + (f.lives > 0 ? '−1&nbsp;sen · còn&nbsp;' + f.lives : 'Hết sen!') + '</p></div>';
    }
    if (st === 'vote' || st === 'agreed') {
      const el = born('vt' + v.game + '-' + v.level + '-' + v.pileN + T2, v, v.stageAgo), n = v.players.filter(p => p.voted).length, all = st === 'agreed';
      return '<div class="dt-mo dt-plate dt-vote' + (all ? ' agreed' : '') + '" data-key="vt' + v.level + '-' + v.pileN + T2 + '" style="--el:' + Math.round(-el) + 'ms">' + img('calm', 'dt-bell' + (all ? ' rung' : '')) +
        '<p><b>' + who(v, v.calmBy) + '</b> gõ chuông</p><div class="dt-voters">' + v.players.map(p => '<span class="' + (p.voted ? 'on' : '') + '">' + K().av(p.name, 'xs') + (p.voted ? '<i>✓</i>' : '') + '</span>').join('') + '</div>' +
        '<small>' + (all ? 'Cả bàn đồng ý!' : n + '/' + v.players.length + ' đồng ý') + '</small></div>';
    }
    if (st === 'calm' && v.calmCards) {
      const el = born('cm' + v.game + '-' + v.level + '-' + v.pileN + T2, v, v.stageAgo);
      return '<div class="dt-mo dt-plate dt-calmshow" data-key="cm' + v.level + '-' + v.pileN + T2 + '" style="--el:' + Math.round(-el) + 'ms">' +
        '<p class="dt-ctop">' + img('calm', 'dt-bell rung') + '<b>Chuông vang</b></p>' + fanned(v, v.calmCards, 'gold') + '</div>';
    }
    if (st === 'clear') {
      const el = born('cl' + v.game + '-' + v.level + T2, v, v.stageAgo), pf = v.perfect;
      const rw = v.reward ? '<span class="dt-reward">+1 ' + img(v.reward === 'life' ? 'life' : 'calm') + '<small>' + (v.reward === 'life' ? 'sen' : 'chuông') + '</small></span>' : '';
      return '<div class="dt-mo dt-plate dt-clear' + (pf ? ' perfect' : '') + '" data-key="cl' + v.level + T2 + '" style="--el:' + Math.round(-el) + 'ms">' + img('fx-clear', 'dt-medal') +
        '<p class="dt-ctitle">' + (v.lastLevel ? 'Màn cuối!' : pf ? 'Hoàn hảo!' : 'Qua màn ' + v.level) + '</p>' + rw + '</div>';
    }
    return '';
  }
  // a perfect màn: lanterns rise across the whole lake (and the big screen's world), behind the title
  function lanterns(v, tv, world) {
    if (v.stage !== 'clear' || !v.perfect) return '';
    const el = born('cl' + v.game + '-' + v.level + (tv ? 't' : ''), v, v.stageAgo), n = world ? 22 : tv ? 14 : 11;
    return '<span class="dt-lans' + (world ? ' world' : '') + '" data-key="lan' + v.level + (world ? 'w' : '') + '" style="--el:' + Math.round(-el) + 'ms">' + Array.from({ length: n }, (_, i) =>
      '<i style="--x:' + ((i * 37 + (world ? 11 : 0)) % 100) + '%;--d:' + (i * (world ? 110 : 150)) + 'ms;--s:' + (0.7 + ((i * 13) % 6) / 10) + '"></i>').join('') + '</span>';
  }
  // the big screen in play: a ripple goes out over the lake, slower and slower as the silence grows
  const GAPS = [0, 1.5, 3.2, 5.2, 7.6, 10.4, 13.8, 17.8, 22.4, 27.8, 34, 41, 49];
  function ambient(v) {
    if (v.stage !== 'play' || v.idleAgo == null) return '';
    const el = born('amb' + v.game + '-' + v.level + '-' + v.pileN, v, v.idleAgo);
    return '<span class="dt-amb" data-key="amb' + v.level + '-' + v.pileN + '">' + GAPS.map((t, i) => '<i style="animation-duration:' + (2600 + i * 260) + 'ms;' + dl(t * 1000 - el) + '"></i>').join('') + '</span>';
  }
  const PLATE = { fail: 1, vote: 1, agreed: 1, calm: 1, clear: 1 };
  function lake(v, tv) {
    return '<div class="dt-lake' + (tv ? ' tv' : '') + ' st-' + v.stage + (PLATE[v.stage] ? ' mo' : '') + '">' + (tv ? ambient(v) : '') + lanterns(v, tv, false) + spirit(v, tv) + pile(v, tv) + outs(v, tv) + '<div class="dt-moment">' + moment(v, tv) + '</div></div>';
  }

  /* ---------- mine: the lowest card big, the rest small ---------- */
  function mine(v) {
    const h = v.myHand, st = v.stage;
    if (dt.sent && (h[0] !== dt.sent.c || Date.now() - dt.sent.at > 2500)) dt.sent = null;
    if (!h.length) return '<div class="dt-mine"><span class="dt-big none"><b>Hết lá</b><small>nhìn mặt hồ</small></span><span class="dt-rest"></span><i class="fab-spot dt-fab" aria-hidden="true"></i></div>';
    const me = meOf(v) || {}, canPlay = st === 'play' && !dt.sent, canSync = st === 'sync' && !me.ready;
    const act = canPlay ? ' data-act="dt-play" data-c="' + h[0] + '"' : canSync ? ' data-act="dt-ready"' : '';
    const cls = 'dt-big' + (canPlay ? ' can' : '') + (canSync ? ' sync' : '') + (st === 'sync' && me.ready ? ' ready' : '') + (dt.sent ? ' sent' : '') + (st === 'play' && h[0] - v.top <= 3 ? ' hot' : '');
    const rest = h.slice(1), n = rest.length;
    return '<div class="dt-mine"><button class="' + cls + '"' + act + ' data-key="big-' + v.level + '-' + h[0] + '" aria-label="Lá ' + h[0] + '">' + card(h[0], 'lg') + (canSync ? '<i class="dt-ripple"></i>' : '') + (st === 'sync' && me.ready ? '<i class="dt-tick big">✓</i>' : '') + '</button>' +
      '<span class="dt-rest n' + Math.min(n, 11) + '">' + rest.map(c => card(c, 'dtm', ' data-key="r' + v.level + '-' + c + '"')).join('') + '</span><i class="fab-spot dt-fab" aria-hidden="true"></i></div>';
  }

  /* ---------- the row ---------- */
  function actions(v) {
    const A = K(), me = meOf(v); if (!me) return '';
    const st = v.stage, rcv = v.receivedAt || Date.now();
    const clock = lab => v.ms != null && v.msTotal ? A.tbar(rcv + v.ms, v.msTotal, lab) : '';
    const wait = t => '<p class="pk-status pk-wait-row dt-wait"><i></i><span>' + t + '</span></p>';
    const bell = (on, lab) => '<button class="btn ghost dt-bellbtn" data-act="dt-calm"' + (on ? '' : ' disabled') + '>' + img('calm', 'dt-bic') + (lab || 'Gõ chuông') + '</button>';
    const row = (l, r, top) => '<div class="pk-turn">' + (top || '') + '<div class="pk-btns cols2 dt-row">' + l + r + '</div></div>';
    const waitN = l => l.length === 1 ? esc(l[0]) : l.length + ' người';
    const end = rcv + (v.ms || 0);
    // the vote clock cancels at zero, so it rings the button that does the same: Thôi
    const thoi = (act, y) => '<button class="btn ghost dt-no timed" data-act="' + act + '"' + (y != null ? ' data-y="' + y + '"' : '') + ' aria-label="Thôi · hết giờ: huỷ chuông">' + (v.ms != null && v.msTotal ? A.ring(end, v.msTotal) : '') + '<i class="dt-bic dt-hand" aria-hidden="true">✋</i>Thôi</button>';
    if (st === 'sync') {
      const l = v.players.filter(p => !p.ready).map(p => p.name);
      return row(bell(false), wait(me.ready ? 'Chờ ' + waitN(l) + ' chạm' : 'Chạm lá để vào'), clock('Hết giờ: tự bắt đầu'));
    }
    if (st === 'count') return row(bell(false), wait('Lặng lại…'));
    if (st === 'play') {
      let badge = '';
      if (v.idleAgo != null) { const start = rcv - v.idleAgo, show = start + v.idleShow; if (Date.now() >= show) badge = '<div class="dt-idle">' + A.tbar(start + v.idleMs, v.idleMs - v.idleShow, 'Hết giờ: lá nhỏ nhất tự đi') + '</div>'; }
      return row(bell(v.calm > 0 && v.left > 0 && me.count > 0), wait('Bàn còn ' + v.left + '&nbsp;lá'), badge);
    }
    if (st === 'vote') {
      const lab = clock('Hết giờ: huỷ chuông');
      if (v.calmBy === v.me) return row(thoi('dt-calm'), wait('Lặng chờ…'), lab);
      if (!me.voted) return row(thoi('dt-vote', 0), '<button class="btn dt-yes" data-act="dt-vote" data-y="1">' + img('calm', 'dt-bic') + 'Đồng ý</button>', lab);
      return row(bell(false), wait('Lặng chờ…'), lab);
    }
    if (st === 'agreed') return row(bell(false), wait('Lặng chờ…'));
    if (st === 'fail') return row(bell(false), wait('Lặng lại…'));
    if (st === 'calm') return row(bell(false), wait('Mỗi người bỏ 1&nbsp;lá'));
    if (st === 'clear') return row(bell(false), wait(v.lastLevel ? 'Qua hết ' + v.levels + '&nbsp;màn!' : 'Tiếp: màn ' + (v.level + 1) + ' · ' + (v.level + 1) + '&nbsp;lá'));
    return '';
  }

  /* ---------- phone ---------- */
  // the closest calls fill the free height; the ones that don't fit fold behind a toggle row (▾ N lần sát nút nữa)
  function fitEnd() {
    const end = document.querySelector('.pk-ph.dt.over .dt-end'); if (!end) return;
    const back = end.querySelector('.dt-endback'), tog = end.querySelector('.dt-hl li.tog'), over = () => back && back.offsetTop + back.offsetHeight > end.clientHeight + 1;
    const lis = [...end.querySelectorAll('.dt-hl li.cl')]; lis.forEach(li => li.classList.remove('cut'));
    if (tog) tog.classList.add('off');
    let cut = 0;
    const label = () => { if (tog) tog.querySelector('b').textContent = dt.endMore ? '▴ Xem lại từng màn' : '▾ ' + cut + (cut >= lis.length ? ' lần sát nút' : ' lần sát nút nữa'); };
    if (tog && dt.endMore) { tog.classList.remove('off'); label(); }
    for (let i = lis.length - 1; i >= 0 && over(); i--) {
      lis[i].classList.add('cut'); cut++;
      if (tog && tog.classList.contains('off')) tog.classList.remove('off'); // the toggle takes a row too: keep cutting until both fit
      label();
    }
    // the toggle's own row may have cost one more than needed: give rows back while they fit
    for (let i = lis.length - cut; i < lis.length && cut; i++) {
      lis[i].classList.remove('cut'); cut--;
      if (!cut && tog && !dt.endMore) tog.classList.add('off');
      if (over()) { lis[i].classList.add('cut'); cut++; if (tog) tog.classList.remove('off'); break; }
      label();
    }
    label();
  }
  function phone(v, ctx) {
    dt.render = ctx.render; dt.ctx = ctx; dt.v = v;
    if (v.phase === 'over') { requestAnimationFrame(fitEnd); setTimeout(fitEnd, 400); return '<section class="pk-ph dt over">' + endHTML(v, false) + '</section>'; }
    dt.endMore = false;
    // the AFK badge appears after a long silence: book the redraw that shows it (nothing else would send one)
    clearTimeout(dt.idleT);
    if (v.stage === 'play' && v.idleAgo != null) { const wait = v.idleShow - v.idleAgo - (Date.now() - (v.receivedAt || Date.now())); if (wait > 0) dt.idleT = setTimeout(() => ctx.render(), wait + 40); }
    const others = v.players.filter(p => p.name !== v.me);
    const f = v.stage === 'fail' && v.fail, meBad = f && f.by === v.me ? ' me-culprit' : f && f.lower.some(x => x.by === v.me) ? ' me-hit' : '';
    return '<section class="pk-ph dt st-' + v.stage + meBad + (v.inGame ? '' : ' watch') + '">' + top(v, false) +
      '<div class="dt-seats n' + others.length + '">' + others.map(p => seat(v, p, false)).join('') + '</div>' +
      lake(v, false) + (v.inGame ? mine(v) : '<p class="pk-watch">👀 Bạn đang xem ván này</p>') +
      '<div class="pk-act">' + actions(v) + '</div></section>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="dt-tv over"><div class="dt-tvbg"></div>' + endHTML(v, true) + '</main>';
    const ps = v.players, half = Math.ceil(ps.length / 2), L = ps.slice(0, half), R = ps.slice(half);
    let clock = '';
    if (v.stage === 'sync' || v.stage === 'vote') clock = K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, v.stage === 'sync' ? 'Hết giờ: tự bắt đầu' : 'Hết giờ: huỷ chuông');
    return '<main class="dt-tv st-' + v.stage + ' n' + ps.length + '"><div class="dt-tvbg"></div>' + lanterns(v, true, true) + top(v, true) +
      '<aside class="dt-col l">' + L.map(p => seat(v, p, true)).join('') + '</aside>' + lake(v, true) +
      '<aside class="dt-col r">' + R.map(p => seat(v, p, true)).join('') + '</aside><div class="dt-tclock">' + clock + '</div></main>';
  }

  /* ---------- the end ---------- */
  function endHTML(v, tv) {
    const el = born('end' + v.game + (tv ? 't' : ''), v, 0), win = v.win, host = v.why === 'host';
    const reached = v.track.filter(t => t.ok).length, lc = v.lastCrack;
    const title = win ? 'Đồng Tâm!' : host ? 'Ván dừng' : v.why === 'lives' ? 'Hết sen ở màn ' + v.level : 'Ván dừng ở màn ' + v.level;
    const sub = win ? 'Qua&nbsp;cả&nbsp;' + v.levels + '&nbsp;màn ·&nbsp;còn&nbsp;' + v.lives + '&nbsp;sen'
      : host ? 'Chủ phòng kết thúc sớm'
      : lc ? '<b>' + who(v, lc.by) + '</b> đặt&nbsp;' + lc.c + ' khi <b>' + who(v, lc.lower[0].by) + '</b> còn&nbsp;' + lc.lower[0].c
      : 'Qua ' + reached + '/' + v.levels + '&nbsp;màn';
    const m = win ? 'celebrate' : 'nervous';
    const head = '<div class="dt-endhead"><span class="dt-endart ' + m + '"><i class="dt-rays" aria-hidden="true"></i>' + img('mascot-' + m) + '</span>' +
      '<div class="dt-endt"><h2>' + title + '</h2><p>' + sub + '</p></div>' + (tv ? '' : '<i class="fab-spot end-ok dt-endfab" aria-hidden="true"></i>') + '</div>';
    const T0 = 500, STEP = 260;
    const dots = Array.from({ length: v.levels }, (_, i) => {
      const t = v.track.find(x => x.level === i + 1), cls = !t ? 'todo' : !t.ok ? 'fail' : t.perfect ? 'perfect' : 'ok';
      return '<li class="' + cls + '" style="' + dl(T0 + i * STEP - el) + '"><b>' + (i + 1) + '</b>' + (t && t.ok && t.perfect ? img('fx-clear', 'dt-tlan') : '') + '<small>' + (!t ? '' : !t.ok ? '✗' : t.perfect ? 'hoàn hảo' : t.cracks + '&nbsp;vỡ') + '</small></li>';
    }).join('');
    const hlAt = T0 + v.levels * STEP + 200;
    const hl = [], cls = (v.closest || []).slice(0, tv ? 3 : 6);
    cls.forEach((c, i) => hl.push('<li class="cl' + (i ? ' more' : '') + '"><span class="dt-hk">' + (i ? '' : 'Sát nút nhất') + '</span>' + K().av(c.by, 'sm') +
      '<span class="dt-hx"><b>' + who(v, c.by) + '</b> đặt ' + card(c.c, 'xs') + ' khi <b>' + who(v, c.holder) + '</b> giữ <span class="nw">' + card(c.next, 'xs') + '</span></span><em class="g">cách&nbsp;' + c.margin + '</em></li>'));
    if (!tv && cls.length > 1) hl.push('<li class="tog off" data-act="dt-endmore"><b>▾</b></li>');
    if (v.blunder) { const b = v.blunder; hl.push('<li class="bl' + (b.lower.length > 1 ? ' plus' : '') + '"><span class="dt-hk">Vỡ to nhất</span>' + K().av(b.by, 'sm') +
      '<span class="dt-hx"><b>' + who(v, b.by) + '</b> đặt ' + card(b.c, 'xs red') + ' khi <b>' + who(v, b.lower[0].by) + '</b> còn <span class="nw">' + card(b.lower[0].c, 'xs') + (b.lower.length > 1 ? '<small>+' + (b.lower.length - 1) + '&nbsp;lá</small>' : '') + '</span></span><em class="r">lệch&nbsp;' + b.gap + '</em></li>'); }
    const most = v.players.slice().sort((a, b) => b.played - a.played)[0];
    if (most && most.played) { const tie = v.players.filter(p => p.played === most.played); if (tie.length < v.players.length) hl.push('<li class="mp"><span class="dt-hk">Đặt nhiều nhất</span>' + tie.slice(0, 2).map(p => K().av(p.name, 'sm')).join('') +
      '<span class="dt-hx"><b>' + tie.slice(0, 2).map(p => who(v, p.name)).join(', ') + '</b></span><em>' + most.played + '&nbsp;lá</em></li>'); }
    const body = '<section class="dt-endtr"><h4>Từng màn</h4><ol class="dt-track n' + v.levels + '">' + dots + '</ol></section>' +
      (hl.length ? '<ul class="dt-hl" style="' + dl(hlAt - el) + '">' + hl.join('') + '</ul>' : '');
    const wrap = '<div class="dt-end' + (tv ? ' tv' : '') + (win ? ' win' : ' lose') + (!tv && dt.endMore ? ' all' : '') + '">';
    if (tv) return wrap + '<div class="dt-endl">' + head + '</div><div class="dt-endr">' + body + '</div></div>';
    return wrap + head + body + '<div class="dt-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div>';
  }

  /* ---------- rules + lobby ---------- */
  const LV = run => { const L = (window.DongTam && window.DongTam.LEVELS) || { short: { 2: 8, 3: 6, 4: 6 }, full: { 2: 12, 3: 10, 4: 8 } }; return [2, 3, 4].map(n => L[run][n]).join(' / '); };
  function rules() {
    return '<div class="pk-rules dt-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Đồng Tâm</b>. 2–4 người, cùng một phe. Bài từ <b>1 đến 100</b>. Màn 1 mỗi người 1 lá, màn 2 hai lá, cứ thế tăng dần.</p>' +
      '<p><b>Không ai được nói</b>, không ra hiệu. Cả bàn đặt hết bài xuống mặt hồ theo thứ tự <b>từ nhỏ đến lớn</b>. Không có lượt: thấy đến lúc thì chạm lá nhỏ nhất của mình.</p>' +
      '<div class="dt-rex">' + card(12, 'sm') + card(31, 'sm') + card(58, 'sm') + '</div>' +
      '<p><b>Vào màn:</b> chạm lá của mình để báo sẵn sàng; đủ người thì cả bàn đếm 3 · 2 · 1 rồi lặng im mà chơi.</p>' +
      '<p><b>Vỡ nhịp:</b> đặt một lá khi ai đó còn giữ lá nhỏ hơn là mất 1 ' + img('life', 'dt-ric') + ' sen. Mọi lá nhỏ hơn bị bỏ ra hồ, rồi chơi tiếp.</p>' +
      '<p><b>Gõ chuông</b> ' + img('calm', 'dt-ric') + ': ai cũng đồng ý thì mỗi người bỏ lá nhỏ nhất của mình, ngửa ra cho cả bàn xem.</p>' +
      '<p><b>Thưởng:</b> qua màn 2, 5, 8 được thêm chuông; qua màn 3, 6, 9 thêm sen (tối đa 5 sen, 3 chuông).</p>' +
      '<p><b>Lặng quá lâu</b> (55 giây không ai đặt) thì lá nhỏ nhất trên bàn tự đi. Lá đó luôn đúng, không ai mất sen.</p>' +
      '<p><b>Số màn:</b> Ngắn ' + LV('short') + ' màn, Đủ ' + LV('full') + ' màn (2 / 3 / 4 người).</p>' +
      '<p><b>Thắng:</b> cả bàn qua hết các màn. Hết sen là cả bàn thua.</p><p>Im lặng là luật. Cảm nhịp nhau mà đi!</p></div>';
  }
  function phoneModal() {
    if (dt.guide) return '<div class="modal-bg" data-act="dt-guide"><div class="modal dt-modal"><div class="dt-mscroll"><h3>🤫 Đồng Tâm</h3>' + rules() + '</div><button class="btn ghost dt-close" data-act="dt-guide">Đóng</button></div></div>';
    return '';
  }
  function lobbyOptsHTML(v, attr) {
    const o = v.dtOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o), n = Math.max(2, Math.min(4, (v.claims || []).length || 2));
    const L = window.DongTam ? window.DongTam.levelsFor(o.run, n) : '?';
    return '<div class="pk-opts">' + R('run', 'Số màn', [['short', 'Ngắn'], ['full', 'Đủ']]) +
      '<p class="dt-lobline">Bàn ' + n + ' người: <b>' + L + ' màn</b> · ' + n + ' sen · 1 chuông</p></div>';
  }

  /* ---------- moments ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  const zone = (base, n) => document.querySelector(base + ' [data-zone="' + (window.CSS && CSS.escape ? CSS.escape(n) : n) + '"]');
  // a word that pops over a spot and drifts up (never blocks taps)
  function pop(el, html, cls) {
    if (!el) return; const r = el.getBoundingClientRect(); if (!r.width) return;
    const d = document.createElement('div'); d.className = 'dt-pop ' + (cls || ''); d.innerHTML = html;
    d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = Math.max(50, r.top + r.height * 0.35) + 'px';
    document.body.appendChild(d); setTimeout(() => d.remove(), 1500);
  }
  // the card that was laid flies from where it was (your big card, or that player's seat) onto the lake
  function flyIn(base, from, idx) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = document.querySelector(base + ' .dt-pile .dt-card[data-pk="' + idx + '"]'); if (!el || !from || !el.animate) return;
      const r = el.getBoundingClientRect(); if (!r.width) return;
      const dx = from.left + from.width / 2 - (r.left + r.width / 2), dy = from.top + from.height / 2 - (r.top + r.height / 2), sc = Math.max(0.25, Math.min(1.4, from.width / r.width));
      el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ') rotate(-8deg)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.25,.9,.35,1)' });
      const rip = document.createElement('i'); rip.className = 'dt-splash'; Object.assign(rip.style, { left: (r.left + r.width / 2) + 'px', top: (r.top + r.height / 2) + 'px' });
      setTimeout(() => { document.body.appendChild(rip); setTimeout(() => rip.remove(), 900); }, 430);
    }));
  }
  // where a player's cards are on this screen: your hand (phone), or their seat
  function srcOf(base, v, n, tv) {
    const el = !tv && n === v.me ? (document.querySelector('.pk-ph.dt .dt-rest .dt-card') || document.querySelector('.pk-ph.dt .dt-big')) : zone(base, n);
    return el ? el.getBoundingClientRect() : null;
  }
  function flyOut(base, from, d0) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.querySelectorAll(base + ' .dt-fail .dt-lw').forEach(el => {
        const r = el.getBoundingClientRect(), f = from[+el.dataset.i]; if (!f || !r.width || !el.animate) return;
        const dx = f.left + f.width / 2 - (r.left + r.width / 2), dy = f.top + f.height / 2 - (r.top + r.height / 2);
        el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.45)', opacity: 0 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.55)', opacity: 1, offset: 0.12 }, { transform: 'none', opacity: 1 }],
          { duration: 560, delay: d0 + (+el.dataset.i) * 160, easing: 'cubic-bezier(.3,.9,.35,1)', fill: 'backwards' });
      });
    }));
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, loud = tv || !quiet, base = tv ? '.dt-tv' : '.pk-ph.dt', buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const re = () => { const r = tv ? dt.rerender : dt.render; if (r) r(); };
    evs.forEach(e => {
      if (e.type === 'deal') { if (loud) { A.sfx('shuffle', 0.55); at(450, () => A.sfx('deal', 0.6)); } if (!tv) buzz([30]); }
      else if (e.type === 'ready') { if (tv || e.who === v.me) A.sfx('blip', 0.5); }
      else if (e.type === 'count') { if (loud) [0, 760, 1520].forEach(t => at(t, () => A.sfx('tick', 0.9))); at(2280, () => { if (loud) A.sfx('gong', 0.35); }); }
      else if (e.type === 'play') {
        const mine = !tv && e.who === v.me;
        // the DOM still shows the moment before (phone) or already the new pile (big screen): where did the card come from?
        const src = mine ? document.querySelector('.pk-ph.dt .dt-big') : zone(base, e.who);
        const from = src ? src.getBoundingClientRect() : null;
        dt.sent = null;
        flyIn(base, from, (v.pileN || 1) - 1);
        if (loud || mine) { A.sfx('snap', 0.45); at(380, () => A.sfx('plop', 0.9)); }
        if (e.ok && e.margin != null && e.margin <= 2) at(460, () => { if (loud || mine) A.sfx('ding', 0.7); pop(document.querySelector(base + ' .dt-pile'), '<b>Sát nút!</b><small>cách ' + e.margin + '</small>', 'close'); });
        if (e.auto) at(300, () => pop(document.querySelector(base + ' .dt-pile'), '<small>lặng lâu quá · lá nhỏ nhất tự đi</small>', 'auto'));
        if (mine) buzz([25]);
      }
      else if (e.type === 'fail') {
        const last = e.lives <= 0, lower = e.lower || [];
        // the culprit gets the strongest jolt, the ones who lost cards a lighter one, everyone else a nudge
        const role = tv ? 'tv' : e.who === v.me ? 'culprit' : lower.some(x => x.by === v.me) ? 'hit' : 'other';
        const power = last ? 3 : { culprit: 3, hit: 2, tv: 2, other: 1 }[role];
        const from = lower.map(x => srcOf(base, v, x.by, tv)); // the phone still shows the moment before
        flyOut(base, from, 600);
        at(380, () => {
          A.sfx(last ? 'megaBoom' : 'crash', last || role === 'culprit' ? 0.85 : 0.65); at(80, () => A.sfx('thump', 0.8));
          if (CT) { CT.slam(base + ' .dt-pile .dt-card.top', power); CT.shake(power, !tv && role !== 'other'); }
          buzz(last || role === 'culprit' ? [300, 80, 300] : role === 'hit' ? [140, 60, 140] : [60]);
        });
        lower.forEach((x, i) => at(600 + i * 160, () => { if (loud) A.sfx('flip', 0.5); }));
      }
      else if (e.type === 'calmAsk') { A.sfx('templeBell', loud ? 0.8 : 0.5); if (!tv && e.who !== v.me) buzz([60, 40, 60]); }
      else if (e.type === 'agreed') { A.sfx('templeBell', 0.9); at(250, () => { if (loud) A.sfx('chip', 0.5); }); if (!tv) buzz([30, 30, 30]); }
      else if (e.type === 'vote') { if (tv || e.who === v.me) A.sfx('chip', 0.6); }
      else if (e.type === 'calmNo') {
        if (loud) A.sfx('knock', 0.6);
        if (e.who) pop((!tv && e.who === v.me ? document.querySelector('.pk-ph.dt .dt-no') || document.querySelector('.pk-ph.dt .dt-big') : zone(base, e.who)) || document.querySelector(base + ' .dt-lake'), '<b>Thôi</b>' + (!tv && e.who === v.me ? '' : '<small>' + who(v, e.who) + '</small>'), 'no');
        else if (e.why === 'clock') pop(document.querySelector(base + ' .dt-plate') || document.querySelector(base + ' .dt-lake'), '<b>Hết giờ</b><small>chuông chưa gõ</small>', 'no');
        else if (e.by) pop((!tv && e.by === v.me ? document.querySelector('.pk-ph.dt .dt-no') || document.querySelector('.pk-ph.dt .dt-big') : zone(base, e.by)) || document.querySelector(base + ' .dt-lake'), '<b>Huỷ chuông</b>' + (!tv && e.by === v.me ? '' : '<small>' + who(v, e.by) + '</small>'), 'no');
      }
      else if (e.type === 'calm') { A.sfx('templeBell', 0.7); (e.cards || []).forEach((c, i) => at(350 + i * 220, () => { if (loud) A.sfx('flip', 0.7); })); if (!tv) buzz([40]); }
      else if (e.type === 'clear') {
        if (e.perfect) { A.sfx('lift', 0.7); at(250, () => { A.sfx(e.last ? 'win' : 'chipsWin', 0.75); if (loud) A.sfx('crackers', 0.4); }); if (CT && (tv || e.last)) at(300, () => CT.confetti(e.last ? 110 : 50)); }
        else { A.sfx('coin', 0.7); at(200, () => A.sfx('chips', 0.6)); }
        if (e.reward) at(1100, () => { A.sfx('coin', 0.9); const r = document.querySelector(base + ' .dt-reward'); if (CT && r) CT.slam(r, 1); });
        if (!tv) buzz(e.perfect ? [40, 30, 40, 30, 80] : [40]);
      }
      else if (e.type === 'gameover') {
        const n = v.levels;
        for (let i = 0; i < n; i++) at(500 + i * 260 + 120, () => A.sfx(i < v.track.length ? 'blip' : 'tick', 0.5));
        const hl = 500 + n * 260 + 200;
        if (e.win) at(hl, () => { A.sfx('win', 0.85); A.sfx('crackers', 0.5); if (CT) CT.confetti(130); buzz([80, 40, 80, 40, 200]); });
        else if (e.why !== 'host') at(300, () => A.sfx('blocked', 0.6));
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'dt-guide') { dt.guide = !dt.guide; ctx.render(); return; }
    if (a === 'dt-endmore') { dt.endMore = !dt.endMore; ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'dt-play') {
      const c = +el.dataset.c; if (dt.sent && dt.sent.c === c) return;
      dt.sent = { c, at: Date.now() }; el.classList.add('sent'); // the finger gets its answer at once: the card lifts off
      ctx.send({ type: 'play', c }); return;
    }
    if (a === 'dt-ready') { K().sfx('blip', 0.6); el.classList.add('ready'); ctx.send({ type: 'ready' }); return; }
    if (a === 'dt-calm') { K().sfx('knock', 0.4); ctx.send({ type: 'calm' }); return; }
    if (a === 'dt-vote') { ctx.send({ type: 'vote', yes: el.dataset.y === '1' }); }
  }

  window.DongTamUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { dt.rerender = rerender; const L0 = dt.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); dt.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording (record.mjs GEN_AUTO): every seat plays at its planned moment; Nam's moves are real taps
    _forget: () => { dt.born = {}; },
    recGap: 100, recGapFor: () => 100,
    recTap: m => {
      const q = s => document.querySelector('.pk-ph.dt ' + s);
      const el = m.type === 'play' ? q('[data-act=dt-play]') : m.type === 'ready' ? q('[data-act=dt-ready]') : m.type === 'calm' ? q('[data-act=dt-calm]') : m.type === 'vote' ? q('[data-act=dt-vote][data-y="' + (m.yes ? 1 : 0) + '"]') : null;
      if (!el) return false; el.click(); return true;
    }
  };
})();
