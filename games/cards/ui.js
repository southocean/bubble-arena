/* Tá Lả · Phỏm and Sâm Lốc — one card table, laid out like the Vietnamese card apps (players on four sides, each player's
   cards in front of them, the deck or the trick in the middle) but standing up for a phone held in portrait.
   You sit at the bottom; play goes counter-clockwise, so the next player sits on your right and the player before you
   (whose throw you can eat) on your left. Every card on the table carries its id (data-k): between two renders a card
   that moved slides from where it was (a throw, an eat, chuyển bài, hạ, gửi), and a new card flies in from its owner's seat.
   The shell routes data-act="tl-…" / "sm-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const PK = () => window.PokerUI;
  const card = (c, o) => PK().card(c, o);
  const esc = s => K().esc(s);
  const fmt = n => (n == null ? '' : Number(n).toLocaleString('vi-VN'));
  const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + fmt(Math.abs(n));
  const lab = c => (c[0] === 'T' ? '10' : c[0]) + { s: '♠', h: '♥', d: '♦', c: '♣' }[c[1]];
  const PLACE = ['Nhất', 'Nhì', 'Ba', 'Bét', 'Bét'];
  function splash(kind, title, sub, tv, size, img) { PK().splash(kind, { title, sub, tv, size: size || 'big', img: img ? 'art/' + img + '.webp?v=1' : null }); }
  // a painted sticker pops up by a seat (móm, gửi, báo 1, cóng)
  function stickerAt(name, img, delay) {
    setTimeout(() => {
      const r = spotOf(name); if (!r) return;
      const d = document.createElement('div'); d.className = 'ct-sticker'; d.innerHTML = '<img src="art/' + img + '.webp?v=1" alt="">';
      d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top + r.height / 2) + 'px';
      document.body.appendChild(d); setTimeout(() => d.remove(), 2200);
    }, delay || 0);
  }
  const lastSeen = {};

  /* ---------------- motion: cards slide between renders ---------------- */
  function snap() {
    const m = {}, src = {}, leave = {};
    document.querySelectorAll('[data-k]').forEach(el => { const r = el.getBoundingClientRect(); if (r.width) { m[el.dataset.k] = r; if (el.hasAttribute('data-leave')) leave[el.dataset.k] = { r, html: el.outerHTML }; } });
    document.querySelectorAll('[data-src]').forEach(el => { src[el.dataset.src] = el.getBoundingClientRect(); });
    return { m, src, leave };
  }
  const EASE = 'cubic-bezier(.25,.9,.35,1)';
  function flipAfter(old) {
    if (!Object.keys(old.src).length) return; // first draw: nothing to move from
    const seen = {};
    document.querySelectorAll('[data-k]').forEach(el => {
      const k = el.dataset.k, r = el.getBoundingClientRect(); if (!r.width) return;
      seen[k] = 1;
      const o = old.m[k];
      if (o) {
        const dx = o.left - r.left, dy = o.top - r.top, s = o.width / r.width;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1 || Math.abs(s - 1) > 0.03) {
          el.style.zIndex = 30;
          el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')' }, { transform: 'none' }], { duration: 620 * (window.__slowMo || 1), easing: EASE }).onfinish = () => { el.style.zIndex = ''; };
        }
      } else if (el.dataset.from && old.src[el.dataset.from]) {
        const f = old.src[el.dataset.from], dx = f.left + f.width / 2 - (r.left + r.width / 2), dy = f.top + f.height / 2 - (r.top + r.height / 2);
        el.style.zIndex = 30;
        el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.45)', opacity: 0.2 }, { opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1 }], { duration: 660 * (window.__slowMo || 1), easing: EASE }).onfinish = () => { el.style.zIndex = ''; };
      }
    });
    Object.keys(old.leave).forEach(k => { // cards that left the table (a finished trick): fade where they were
      if (seen[k]) return;
      const g = old.leave[k], d = document.createElement('div');
      d.className = 'ct-ghost'; d.innerHTML = g.html;
      Object.assign(d.style, { left: g.r.left + 'px', top: g.r.top + 'px', width: g.r.width + 'px', height: g.r.height + 'px' });
      document.body.appendChild(d);
      d.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-24px) scale(.8)' }], { duration: 650, easing: 'ease-in', fill: 'forwards' }).onfinish = () => d.remove();
    });
  }
  function withMotion(html) { const old = snap(); Promise.resolve().then(() => flipAfter(old)); return html; }
  const q = name => (window.CSS && CSS.escape ? CSS.escape(name) : name);
  function rectOf(name) { const el = document.querySelector('[data-src="' + q(name) + '"]'); return el ? el.getBoundingClientRect() : null; }
  // where a player's things happen: their pile in front of them (falls back to the seat)
  function spotOf(name) {
    const z = document.querySelector('[data-zone="' + q(name) + '"]');
    if (z) { const r = z.getBoundingClientRect(); if (r.width && r.height) return r; }
    return rectOf(name);
  }
  // something flies from one seat (or the deck) to another: a card back for a draw, coins for a payment
  function fly(from, to, html, cls, delay) {
    setTimeout(() => {
      const a = rectOf(from), b = rectOf(to); if (!a || !b) return;
      const d = document.createElement('div'); d.className = 'ct-fly ' + (cls || ''); d.innerHTML = html;
      document.body.appendChild(d);
      const w = d.offsetWidth, h = d.offsetHeight;
      const x0 = a.left + a.width / 2 - w / 2, y0 = a.top + a.height / 2 - h / 2, x1 = b.left + b.width / 2 - w / 2, y1 = b.top + b.height / 2 - h / 2;
      d.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.7)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(1)', opacity: 1, offset: 0.85 }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.6)', opacity: 0 }],
        { duration: 760 * (window.__slowMo || 1), easing: EASE, fill: 'forwards' }).onfinish = () => d.remove();
    }, delay || 0);
  }
  // +4 / −4 floats up from a seat
  function floatAt(name, text, cls, delay) {
    setTimeout(() => {
      const r = spotOf(name); if (!r) return;
      const d = document.createElement('div'); d.className = 'ct-float ' + (cls || ''); d.textContent = text;
      d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top + r.height / 2 - 14) + 'px';
      document.body.appendChild(d); setTimeout(() => d.remove(), 1700);
    }, delay || 0);
  }
  function confetti(n) {
    const box = document.createElement('div'); box.className = 'ct-confetti';
    const cols = ['#ffc94a', '#ff5d73', '#7be495', '#6ec8ff', '#fff8e7', '#c1121f'];
    for (let i = 0; i < (n || 90); i++) {
      const p = document.createElement('i');
      p.style.left = (Math.random() * 100) + '%'; p.style.background = cols[i % cols.length];
      p.style.animationDelay = (Math.random() * 0.6) + 's'; p.style.animationDuration = (1.8 + Math.random() * 1.6) + 's';
      p.style.setProperty('--dx', ((Math.random() - 0.5) * 160).toFixed(0) + 'px'); p.style.setProperty('--r', (Math.random() * 720 - 360).toFixed(0) + 'deg');
      box.appendChild(p);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 4200);
  }
  function pay(from, to, n, big) {
    const coin = '<img src="art/poker/coin.webp?v=1" alt="">';
    for (let i = 0; i < (big ? 4 : 1); i++) fly(from, to, coin, 'coin', i * 110);
    floatAt(from, '−' + n, 'down' + (big ? ' big' : '')); floatAt(to, '+' + n, 'up' + (big ? ' big' : ''), 450);
  }

  /* ---------------- the table ---------------- */
  // seats in turn order from the viewer: the next player on the right, then across, then the left
  const SLOTS = { 1: [], 2: ['top'], 3: ['right', 'left'], 4: ['right', 'top', 'left'], 5: ['right', 'tr', 'tl', 'left'] };
  function seating(v) {
    const n = v.players.length, mi = Math.max(0, v.players.findIndex(p => p.name === v.me)), out = [{ p: v.players[mi], pos: 'bottom' }];
    (SLOTS[n] || []).forEach((pos, k) => out.push({ p: v.players[(mi + k + 1) % n], pos }));
    return out;
  }
  // hand spacing in px: cards overlap just enough to fit the row (a % would resolve against the wrong box in the underline)
  function handVars(n, groups, big) {
    const W = Math.min(window.innerWidth || 390, 560) - 24, hw = Math.min((window.innerWidth || 390) * (big ? 0.17 : 0.155), big ? 68 : 62);
    const step = Math.min(2, (W - n * hw - groups * 12 - (big ? 0 : 46)) / Math.max(1, n - 1));
    return '--hw:' + hw.toFixed(1) + 'px;--step:' + step.toFixed(1) + 'px';
  }
  const tc = (c, o) => { o = o || {}; return '<span class="ck' + (o.cls ? ' ' + o.cls : '') + '" data-k="' + c + '"' + (o.from ? ' data-from="' + esc(o.from) + '"' : '') + (o.leave ? ' data-leave' : '') + '>' + card(c, { cls: 'tc' }) + '</span>'; };
  const ring = v => v.ms != null ? '<svg class="ct-ring" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" pathLength="100" style="animation-duration:' + v.total + 'ms;animation-delay:-' + (v.total - v.ms) + 'ms"/></svg>' : '';
  function plate(v, p, pos, o) {
    const A = K(), turn = p.name === v.turn;
    return '<div class="ct-plate pos-' + pos + (turn ? ' turn' : '') + (o.cls || '') + '" data-src="' + esc(p.name) + '">' +
      '<span class="ct-av">' + A.av(p.name) + (turn ? ring(v) : '') + (o.badge || '') + (o.rain ? '<i class="ct-rain" aria-hidden="true"><b></b><b></b><b></b><b></b></i>' : '') + (o.crown ? '<i class="ct-crown" aria-hidden="true"></i>' : '') + '</span>' +
      '<span class="ct-txt"><b class="ct-name">' + (p.name === v.me ? 'Bạn' : esc(p.name)) + '</b>' + (o.count != null && p.name !== v.me ? '<span class="ct-count"><i></i>' + o.count + '</span>' : '') +
      (o.net != null ? '<span class="ct-net ' + (o.net > 0 ? 'up' : o.net < 0 ? 'down' : '') + '">' + signed(o.net) + '</span>' : '') + '</span>' +
      (o.tag ? '<span class="ct-tag ' + (o.tagCls || '') + '">' + o.tag + '</span>' : '') + (o.ready ? '<i class="ct-ready" title="Sẵn sàng">✓</i>' : '') + '</div>';
  }
  function table(v, game, tv, seatsHTML, midHTML) {
    return '<div class="ct ' + game + ' n' + v.players.length + (tv ? ' tv' : ' ph') + '"><div class="ct-felt"></div>' + seatsHTML + '<div class="ct-mid">' + midHTML + '</div></div>';
  }
  function waitLine(v, ctx) {
    const A = K();
    if (v.turn) return '<div class="ct-wait">' + A.av(v.turn, 'sm') + '<b>' + esc(v.turn) + '</b>' + (v.ms != null ? A.tbar(ctx.receivedAt + v.ms, v.total) : '') + '</div>';
    return '';
  }
  /* After a hand, two results on the table, one after the other:
     1. Ván này: this hand only (place, points, chips won or paid this hand).
     2. Tổng: the overall ranking. The rows start in the order before this hand and slide to the new order, so you see
        who climbed and who fell; then the climbers get a cheer and the fallers a groan.
     Every re-render (someone taps Sẵn sàng…) picks the animation up where it is, so nothing replays. Tabs switch by hand. */
  const panel = { hidden: false, hand: 0, tab: null, reacted: {} };
  const resSeen = {};
  const HAND_MS = 4500, SLIDE_MS = 1100;
  let rerenderPh = null, rerenderTV = null;
  function rerenderSoon(ms) { setTimeout(() => { (rerenderPh || rerenderTV || (() => {}))(); }, ms); }
  function resultPanel(v, rows, game) {
    const key = game + ':' + v.game + ':' + v.handNo;
    if (panel.hand !== key) { panel.hand = key; panel.hidden = false; panel.tab = null; }
    const A = K(), act = game === 'sam' ? 'sm' : 'tl', now = Date.now();
    if (!resSeen[key]) { resSeen[key] = now; rerenderSoon(HAND_MS + 30); }
    const el = now - resSeen[key], tab = panel.tab || (el < HAND_MS ? 'hand' : 'total');
    if (panel.hidden) return '<button class="ct-res-show" data-act="' + act + '-respanel">Kết quả ▴</button>';
    const enter = el < 350 ? '' : ' style="animation:none"';
    let h = '<div class="ct-res"' + enter + '><div class="ct-res-head"><div class="ct-res-tabs">' +
      '<button class="' + (tab === 'hand' ? 'on' : '') + '" data-act="' + act + '-restab" data-tab="hand">Ván ' + v.handNo + '/' + v.hands + '</button>' +
      '<button class="' + (tab === 'total' ? 'on' : '') + '" data-act="' + act + '-restab" data-tab="total">Tổng</button></div>' +
      '<button class="ct-res-hide" data-act="' + act + '-respanel">xem bàn ▾</button></div>';
    if (tab === 'hand') {
      h += '<div class="ct-res-row hand th"><span></span><span></span><span>' + (game === 'sam' ? 'lá' : 'điểm') + '</span><span>ván này</span></div>';
      rows.forEach(r => {
        h += '<div class="ct-res-row hand ' + (r.cls || '') + (r.name === v.me ? ' mine' : '') + '"><span class="ct-res-tag ' + (r.tagCls || '') + '">' + r.tag + '</span>' +
          '<span class="ct-res-who">' + A.av(r.name, 'sm') + '<b>' + (r.name === v.me ? 'Bạn' : esc(r.name)) + '</b></span>' +
          '<span class="ct-res-pts">' + (r.pts == null ? '' : r.pts) + '</span>' +
          '<span class="ct-res-net ' + (r.net > 0 ? 'up' : r.net < 0 ? 'down' : '') + '">' + signed(r.net) + '</span></div>';
      });
    } else {
      // overall ranking now and before this hand (ties keep seat order)
      const order = (key2) => rows.slice().sort((a, b) => key2(b) - key2(a) || v.players.findIndex(p => p.name === a.name) - v.players.findIndex(p => p.name === b.name));
      const after = order(r => r.total), before = order(r => r.total - r.net);
      const elT = el - HAND_MS, sliding = !panel.tab && elT >= 0 && elT < SLIDE_MS + 300;
      h += '<div class="ct-res-row total th"><span>#</span><span></span><span></span><span>tổng</span></div>';
      after.forEach((r, i) => {
        const was = before.findIndex(x => x.name === r.name), move = was - i;
        const st = sliding ? ' style="--from:' + move + ';animation-delay:' + (-elT) + 'ms"' : '';
        h += '<div class="ct-res-row total' + (sliding ? ' slide' : '') + (r.name === v.me ? ' mine' : '') + (move > 0 ? ' climb' : move < 0 ? ' fall' : '') + '"' + st + '>' +
          '<span class="ct-res-rank">' + (i + 1) + '</span>' +
          '<span class="ct-res-who">' + A.av(r.name, 'sm') + '<b>' + (r.name === v.me ? 'Bạn' : esc(r.name)) + '</b></span>' +
          '<span class="ct-res-move">' + (move > 0 ? '▲' + move : move < 0 ? '▼' + (-move) : '') + '</span>' +
          '<span class="ct-res-tot ' + (r.total > 0 ? 'up' : r.total < 0 ? 'down' : '') + '">' + signed(r.total) + '<small class="' + (r.net > 0 ? 'up' : r.net < 0 ? 'down' : '') + '">' + signed(r.net) + '</small></span></div>';
      });
      // react to rank changes once, after the rows have slid
      if (!panel.reacted[key] && elT >= 0 && elT < 4000) {
        panel.reacted[key] = 1;
        setTimeout(() => {
          after.forEach((r, i) => {
            const move = before.findIndex(x => x.name === r.name) - i;
            if (!move) return;
            if (r.name === v.me) splash(move > 0 ? 'win' : 'bust', move > 0 ? 'Bạn lên hạng ' + (i + 1) + '!' : 'Bạn tụt xuống hạng ' + (i + 1), '', false, 'mid');
            floatAt(r.name, move > 0 ? '▲ lên hạng ' + (i + 1) : '▼ tụt hạng ' + (i + 1), move > 0 ? 'up big' : 'down big');
          });
          const me = after.findIndex(r => r.name === v.me), meWas = before.findIndex(r => r.name === v.me);
          K().sfx(me >= 0 && me < meWas ? 'win' : me > meWas ? 'miss' : 'give', 0.6);
        }, Math.max(0, SLIDE_MS + 100 - elT));
      }
    }
    if (v.swap) {
      const left = v.swap.ms != null ? '<b class="secs" data-end="' + (Date.now() + v.swap.ms) + '"></b>' : '';
      h += '<div class="ct-swap">' + (v.swap.by === v.me ? 'Đang chờ ai đổi chỗ với bạn… ' + left
        : '<span><b>' + esc(v.swap.by) + '</b> bét 3 ván, xin đổi chỗ</span><button class="btn sm" data-act="' + act + '-swaptake">Đổi chỗ ' + left + '</button>') + '</div>';
    } else if (v.canSwap) h += '<div class="ct-swap"><span>Bét 3 ván liền</span><button class="btn sm" data-act="' + act + '-swapask">Xin đổi chỗ</button></div>';
    return h + '</div>';
  }
  // between hands: the clock bar says what happens when it runs out; the button just says ready
  function readyBar(v, ctx) {
    const A = K(), done = v.ready.indexOf(v.me) >= 0, act = v.gameId === 'sam' ? 'sm' : 'tl';
    return '<div class="pk-turn">' + A.tbar(ctx.receivedAt + v.nextMs, 60000, 'Ván sau tự bắt đầu sau') + '<div class="pk-btns cols1">' +
      '<button class="btn big' + (done ? ' ghost' : '') + '" data-act="' + act + '-ready"' + (done ? ' disabled' : '') + '>' + (done ? 'Đã sẵn sàng · ' + v.ready.length + '/' + v.players.length : 'Sẵn sàng') + '</button></div></div>';
  }
  function overHTML(v, me, tvMode) {
    const A = K(), ranked = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99));
    return '<div class="pk-over' + (tvMode ? ' tv' : '') + '"><img class="pk-crown" src="art/poker/win.webp?v=1" alt=""><h2>' + A.av(v.winner, 'lg') + '<span>' + (v.winner === me ? 'Bạn thắng!' : esc(v.winner) + ' thắng!') + '</span></h2>' +
      '<ol class="pk-rank">' + ranked.map(p => '<li class="' + (p.name === me ? 'mine' : '') + '"><b class="n">' + (PLACE[p.place - 1] || p.place) + '</b>' + A.av(p.name, 'sm') + '<span>' + esc(p.name) + '</span><small class="' + (p.chips > 0 ? 'up' : p.chips < 0 ? 'down' : '') + '">' + signed(p.chips) + '</small></li>').join('') + '</ol>' +
      '<p class="pk-stats">' + v.handNo + ' ván</p>' + (tvMode ? '' : A.backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ')) + '</div>';
  }
  function optsRow(v, attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  function info(v, extra, guideAct) {
    return '<div class="ct-info"><span>Ván <b>' + v.handNo + '/' + v.hands + '</b></span>' + (extra || '') + (guideAct ? '<button class="pk-guide-btn" data-act="' + guideAct + '">Luật</button>' : '') + '</div>';
  }

  /* =====================================================================
     TÁ LẢ · PHỎM
     ===================================================================== */
  const tl = { sel: null, hand: 0, lay: 0, guide: false };
  function tlRes(v, name) { return v.result && v.result.rows.find(r => r.name === name); }
  // one player's spot on the table: what they ate / laid (top row) and their own pile of throws (bottom row)
  function tlZone(v, p, pos, mine) {
    const eat = v.options && v.options.eat, res = tlRes(v, p.name), from = p.name;
    const isEaten = c => p.eaten.indexOf(c) >= 0, isRecv = c => p.recv.indexOf(c) >= 0, sender = c => (p.recvFrom || {})[c] || from;
    let melds = '';
    if (p.laid) melds = p.laid.map(m => '<span class="ct-meld">' + m.map(c => tc(c, { cls: (isEaten(c) ? 'eaten' : '') + (isRecv(c) ? ' recv' : ''), from: isRecv(c) ? sender(c) : from })).join('') + '</span>').join('');
    else if (p.eaten.length && !mine) melds = '<span class="ct-meld">' + p.eaten.map(c => tc(c, { cls: 'eaten', from })).join('') + '</span>'; // public: the eaten card lies face up
    if (res && !mine && res.left.length) melds += '<span class="ct-meld rac">' + res.left.map(c => tc(c, { from })).join('') + '</span>';
    const disc = p.discards.map((c, i) => {
      const last = v.last && v.last.card === c;
      return tc(c, { cls: last ? (eat === c ? 'last eatable' : 'last') : '', from });
    }).join('');
    const slots = v.result ? 0 : Math.max(0, 4 - p.discards.length);
    return '<div class="ct-zone pos-' + pos + '" data-zone="' + esc(p.name) + '"><div class="ct-row melds">' + melds + '</div><div class="ct-row disc">' + disc + Array.from({ length: slots }, () => '<i class="ct-slot"></i>').join('') + '</div></div>';
  }
  function tlPlateOpts(v, p) {
    const res = tlRes(v, p.name), o = { count: v.result ? null : p.cards, badge: p.first ? '<i class="ct-first" title="đi đầu">1</i>' : '', ready: !!(v.result && v.ready.indexOf(p.name) >= 0) };
    if (res) {
      o.net = res.net;
      if (v.result.u === p.name) { o.tag = 'Ù'; o.tagCls = 'u'; o.crown = true; }
      else if (res.mom && res.place !== 1) { o.tag = 'Móm'; o.tagCls = 'bad'; o.rain = true; }
      else if (res.place) { o.tag = PLACE[res.place - 1] + (res.pts != null ? ' · ' + res.pts : ''); o.tagCls = res.place === 1 ? 'win' : ''; o.crown = res.place === 1; }
      if (v.result.den === p.name) { o.tag = 'Đền'; o.tagCls = 'bad'; }
    } else if (p.laid && !p.laid.length) { o.tag = 'Móm'; o.tagCls = 'bad'; o.rain = true; }
    else if (p.done) { o.tag = 'Đã hạ'; o.tagCls = 'dim'; }
    return o;
  }
  function tlRows(v) {
    const r = v.result, n = v.players.length;
    return r.rows.slice().sort((a, b) => (a.name === r.u ? -1 : b.name === r.u ? 1 : (a.place || 9) - (b.place || 9))).map(x => {
      let tag = x.place ? PLACE[x.place - 1] : 'Thua', cls = x.place === 1 ? 'win' : '';
      if (r.u === x.name) { tag = 'Ù'; cls = 'u'; } else if (x.mom && x.place !== 1) { tag = 'Móm'; cls = 'bad'; } else if (x.place === n && n > 1) cls = 'last';
      if (r.den === x.name) { tag = 'Đền'; cls = 'bad'; }
      return { name: x.name, tag, tagCls: cls, cls: r.u === x.name ? 'u' : x.mom && x.place !== 1 ? 'mom' : '', pts: x.pts, net: x.net, total: x.total };
    });
  }
  function tlTable(v, tv) {
    const seats = seating(v);
    const seatsHTML = seats.map(({ p, pos }) => plate(v, p, pos, tlPlateOpts(v, p)) + tlZone(v, p, pos, !tv && p.name === v.me)).join('');
    const mid = v.result ? resultPanel(v, tlRows(v), 'tala') : '<div class="ct-deck" data-src="deck">' + card(null, { cls: 'tc' }) + '<b>' + v.deck + '</b></div><div class="ct-round">Vòng ' + v.round + '/4</div>';
    return table(v, 'tala', tv, seatsHTML, mid);
  }
  // my hand: one row, phỏm first (a green bar under each), then the loose cards; the eaten card stays in the hand, marked
  function tlHand(v) {
    const o = v.options, step = o && o.step;
    const lay = step === 'ha' && o.lays && o.lays.length ? o.lays[Math.min(tl.lay, o.lays.length - 1)] : (v.lay || { melds: [], left: v.hand, pts: 0 });
    const throwable = step === 'discard' || step === 'gui' ? o.throwable : null, sendable = step === 'gui' && o.gui ? o.gui.map(g => g.card) : [];
    const groups = lay.melds.map(m => ({ cards: m, phom: true })).concat(lay.left.length ? [{ cards: lay.left, phom: false }] : []);
    let h = '<div class="ct-hand' + (throwable ? ' live' : '') + '" style="' + handVars(v.hand.length, Math.max(0, groups.length - 1)) + '">';
    groups.forEach((g, gi) => g.cards.forEach((c, i) => {
      h += '<button class="hc' + (g.phom ? ' phom' : '') + (i === 0 && gi > 0 ? ' gap' : '') + (i === 0 ? ' g0' : '') + (i === g.cards.length - 1 ? ' g1' : '') + (tl.sel === c ? ' sel' : '') + (v.newCard === c ? ' new' : '') +
        (v.eaten.indexOf(c) >= 0 ? ' eaten' : '') + (throwable && throwable.indexOf(c) < 0 ? ' locked' : '') + (sendable.indexOf(c) >= 0 ? ' send' : '') + '" data-act="tl-pick" data-c="' + c + '" data-k="' + c + '" data-from="deck">' + card(c) + '</button>';
    }));
    return h + '<span class="ct-pts">' + lay.pts + '<small>điểm</small></span></div>';
  }
  function tlPhone(v, ctx) {
    rerenderPh = ctx.render;
    const me = v.me, mine = v.players.find(p => p.name === me), o = v.options;
    if (v.handNo !== tl.hand) { tl.hand = v.handNo; tl.sel = null; tl.lay = 0; }
    if (tl.sel && v.hand.indexOf(tl.sel) < 0) tl.sel = null;
    if (!o || o.step !== 'ha') tl.lay = 0;
    if (v.phase === 'over') return '<section class="pk-ph cg">' + overHTML(v, me) + '</section>';
    let h = '<section class="pk-ph cg ct-page' + (o ? ' myturn' : '') + '">' + info(v, '', 'tl-guide');
    if (!mine) h += '<p class="pk-watch">👀 Đang xem ván này</p>';
    h += tlTable(v, false);
    if (mine) h += tlHand(v);
    h += '<div class="pk-act">' + tlActions(v, ctx) + '</div>';
    return withMotion(h + '</section>');
  }
  function tlActions(v, ctx) {
    const o = v.options, A = K();
    if (v.result && v.nextMs != null && v.me && v.inGame) return readyBar(v, ctx);
    if (!o) return waitLine(v, ctx);
    const bar = A.tbar(ctx.receivedAt + v.ms, v.total);
    const uBtn = o.u ? '<button class="btn tl-u" data-act="tl-u">Ù!</button>' : '';
    if (o.step === 'draw') return '<div class="pk-turn">' + bar + '<div class="pk-btns cols2">' +
      '<button class="btn' + (o.eat ? ' pk-check' : ' ghost') + '" data-act="tl-eat"' + (o.eat ? '' : ' disabled') + '>Ăn' + (o.eat ? ' ' + lab(o.eat) : '') + '</button>' +
      '<button class="btn" data-act="tl-draw"' + (o.draw ? '' : ' disabled') + '>Bốc</button></div></div>';
    if (o.step === 'ha') {
      const n = (o.lays || []).length, L = n ? o.lays[Math.min(tl.lay, n - 1)] : null;
      return '<div class="pk-turn">' + bar + '<div class="pk-btns ' + (uBtn ? 'cols3' : 'cols2') + '">' + uBtn +
        '<button class="btn ghost" data-act="tl-lay"' + (n > 1 ? '' : ' disabled') + '>Đổi' + (n > 1 ? ' ' + (tl.lay + 1) + '/' + n : '') + '</button>' +
        '<button class="btn pk-check" data-act="tl-ha">' + (L && L.melds.length ? 'Hạ' : 'Hạ · móm') + '</button></div></div>';
    }
    const g = o.step === 'gui' && tl.sel && o.gui ? o.gui.find(x => x.card === tl.sel) : null;
    return '<div class="pk-turn">' + bar + '<div class="pk-btns ' + (uBtn || o.step === 'gui' ? 'cols2' : 'cols1') + '">' + uBtn +
      (o.step === 'gui' ? '<button class="btn' + (g ? ' pk-check' : ' ghost') + '" data-act="tl-gui"' + (g ? '' : ' disabled') + '>Gửi' + (g ? ' → ' + esc(g.to) : '') + '</button>' : '') +
      '<button class="btn' + (tl.sel ? '' : ' ghost') + '" data-act="tl-throw"' + (tl.sel ? '' : ' disabled') + '>Đánh' + (tl.sel ? ' ' + lab(tl.sel) : '') + '</button></div></div>';
  }
  function tlGuide() {
    return '<div class="pk-rules"><img class="rules-cover" src="art/tala/cover.webp?v=1" alt=""><p><b>Tá Lả · Phỏm.</b> Mỗi người 9 lá, người đi đầu 10 lá và đánh trước. Đến lượt: <b>ăn</b> lá người bên trái vừa đánh (chỉ khi lá đó tạo được phỏm với bài trên tay) hoặc <b>bốc</b>, rồi <b>đánh</b> một lá xuống chồng bài của mình.</p>' +
      '<p><b>Phỏm</b>: 3 lá trở lên cùng số (' + ['7s', '7h', '7d'].map(c => card(c, { cls: 'xs' })).join('') + ') hoặc 3 lá liên tiếp cùng chất (' + ['4h', '5h', '6h'].map(c => card(c, { cls: 'xs' })).join('') + '; A là 1, không có Q-K-A). Hai lá ăn không được nằm chung một phỏm.</p>' +
      '<p><b>Chuyển bài</b>: lá đánh ra xếp theo vòng, lá thứ nhất trước mặt người đi đầu, lá thứ hai trước mặt người kế tiếp… Khi một lá bị ăn, bài được chuyển để chồng bài của mọi người không bao giờ chênh nhau quá một lá; người ăn được đánh thêm một lượt.</p>' +
      '<p>Mỗi người đánh 4 lá. Đến lượt cuối của mình: <b>hạ</b> phỏm (chọn cách hạ, ví dụ 7-8-9 hay 8-9-10 từ 7-8-9-10), <b>gửi</b> lá lẻ vào phỏm đã hạ trên bàn, rồi đánh. Ít điểm nhất về nhất (A=1 … K=13). <b>Móm</b> (không có phỏm) về bét. <b>Ù</b>: cả bài đều là phỏm, thắng ngay.</p>' +
      '<p>Tiền: bị ăn một lá trả 1; bị <b>ăn chốt</b> (lá cuối) trả 4 ngay lập tức. Nhì trả nhất 1, ba 2, bét 3, móm 4. Ù: mỗi người trả 5, hoặc người cho ăn lá ù <b>đền làng</b> trả hết.</p>' +
      '<p>Đã hạ mà có người ăn bài, bạn được đánh thêm một lượt (<b>tái</b>) và gửi thêm. Bét 3 ván liền thì được <b>xin đổi chỗ</b>: ai nhận trước thì đổi.</p></div>';
  }
  function tlTV(v) {
    if (v.phase === 'over') return '<main class="pk-tv over">' + overHTML(v, null, true) + '</main>';
    return withMotion('<main class="ct-tv">' + info(v, '', '') + tlTable(v, true) + '</main>');
  }
  function tlEvents(evs, v, ctx, first, tvMode) {
    if (first) return;
    const A = K(), me = v.me, quiet = !tvMode && v.tvs;
    evs.forEach((e, i) => {
      const mine = e.by === me || e.who === me, later = i * 120;
      if (e.type === 'discard') { if (!quiet || mine) A.sfx('flick', 0.5); }
      else if (e.type === 'draw') { if (!quiet || mine) A.sfx('draw', 0.4); if (e.by !== me) fly('deck', e.by, card(null, { cls: 'tc' }), 'back', later + 30); }
      else if (e.type === 'eat') {
        if (!quiet || mine || e.from === me) A.sfx(e.chot ? 'attack' : 'steal', 0.6);
        if (e.chot) setTimeout(() => pay(e.from, e.by, e.pay, true), later + 350);
        if (e.chot) splash('allin', 'Ăn chốt!', esc(e.from === me ? 'Bạn' : e.from) + ' −' + e.pay, tvMode, 'big', 'tala/chot');
      }
      else if (e.type === 'shift') floatAt(e.to, 'chuyển bài', 'note', later + 250);
      else if (e.type === 'ha') { if (!quiet || mine) A.sfx(e.mom ? 'miss' : 'give', 0.5); floatAt(e.by, e.mom ? 'Móm' : 'Hạ', e.mom ? 'down' : 'note', later + 300); if (e.mom) stickerAt(e.by, 'tala/mom', later + 200); }
      else if (e.type === 'gui') { if (!quiet || mine) A.sfx('give', 0.4); stickerAt(e.by, 'tala/gui', later); }
      else if (e.type === 'u' && e.den === me) { A.sfx('explode', 0.6); splash('bust', 'Đền làng!', '−' + e.gain, tvMode, 'big', 'tala/mom'); if (ctx && ctx.buzz) ctx.buzz([300, 100, 300]); }
      else if (e.type === 'u') { A.sfx('win', 1); confetti(110); setTimeout(() => confetti(70), 900); splash('win', esc(e.who === me ? 'Bạn' : e.who) + ' Ù!', '+' + e.gain + (e.den ? ' · ' + esc(e.den) + ' đền' : ''), tvMode, 'big', 'tala/u'); if (ctx && ctx.buzz) ctx.buzz([200, 80, 200, 80, 400]); }
      else if (e.type === 'show') {
        A.sfx('win', e.winner === me ? 0.8 : 0.45); splash('win', (e.winner === me ? 'Bạn' : esc(e.winner)) + ' về nhất', '', tvMode, e.winner === me || tvMode ? 'big' : 'mid');
        const moms = v.result ? v.result.rows.filter(r => r.mom && r.place !== 1) : [];
        moms.forEach((r, k) => { setTimeout(() => { A.sfx('miss', 0.8); splash('bust', (r.name === me ? 'Bạn' : esc(r.name)) + ' MÓM!', 'không có phỏm nào', tvMode, 'big', 'tala/mom'); }, 2400 + k * 2200); });
      }
      else if (e.type === 'swapask') { A.sfx('blip', 0.6); if (e.by !== me) floatAt(e.by, 'Xin đổi chỗ', 'note'); }
      else if (e.type === 'swap') { A.sfx('give', 0.6); splash('allin', 'Đổi chỗ!', esc(e.a) + ' ⇄ ' + esc(e.b), tvMode, 'mid'); }
      else if (e.type === 'ucan' && e.who === me) { if (ctx && ctx.buzz) ctx.buzz([100, 50, 100]); }
      else if (e.type === 'gameover') A.sfx('win', 0.9);
    });
  }
  function tlAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'tl-guide') { tl.guide = !tl.guide; ctx.render(); return; }
    if (a === 'tl-ready') { ctx.send({ type: 'ready' }); return; }
    if (a === 'tl-respanel') { panel.hidden = !panel.hidden; ctx.render(); return; }
    if (a === 'tl-restab') { panel.tab = el.dataset.tab; ctx.render(); return; }
    if (a === 'tl-swapask') { ctx.send({ type: 'swapask' }); return; }
    if (a === 'tl-swaptake') { ctx.send({ type: 'swaptake' }); return; }
    if (!v || !v.options) return;
    const o = v.options;
    if (a === 'tl-pick') { if (o.step !== 'discard' && o.step !== 'gui') return; const c = el.dataset.c; tl.sel = tl.sel === c ? null : c; K().sfx('blip', 0.5); ctx.render(); return; }
    if (a === 'tl-eat') ctx.send({ type: 'eat' });
    else if (a === 'tl-draw') ctx.send({ type: 'draw' });
    else if (a === 'tl-u') ctx.send({ type: 'u' });
    else if (a === 'tl-lay') { tl.lay = (tl.lay + 1) % Math.max(1, (o.lays || []).length); ctx.render(); }
    else if (a === 'tl-ha') ctx.send({ type: 'ha', i: tl.lay });
    else if (a === 'tl-gui' && tl.sel) { const g = (o.gui || []).find(x => x.card === tl.sel); if (g) { ctx.send({ type: 'gui', card: g.card, to: g.to, mi: g.mi }); tl.sel = null; } }
    else if (a === 'tl-throw' && tl.sel) { ctx.send({ type: 'discard', card: tl.sel }); tl.sel = null; }
  }
  const TalaUI = {
    phone: tlPhone, tvHTML: v => tlTV(v), onAct: tlAct,
    onEvents: (evs, v, ctx, first) => tlEvents(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rr) => { if (rr) rerenderTV = rr; tlEvents(evs.filter(e => e.seq > (lastSeen.tlSeq || 0)), v, null, first, true); lastSeen.tlSeq = evs.length ? evs[evs.length - 1].seq : lastSeen.tlSeq; },
    phoneModal: () => tl.guide ? '<div class="modal-bg" data-act="tl-guide"><div class="modal"><h3>Tá Lả · Phỏm</h3>' + tlGuide() + '<button class="btn ghost" data-act="tl-guide">Đóng</button></div></div>' : '',
    lobbyOptsHTML: (v, attr) => '<div class="pk-opts">' + optsRow(v, attr, 'hands', 'Số ván', [[4, '4'], [6, '6'], [10, '10']], v.tlOpts || {}) + optsRow(v, attr, 'turnSec', 'Mỗi lượt', [[20, '20s'], [30, '30s'], [45, '45s']], v.tlOpts || {}) + '</div>',
    rulesHTML: tlGuide
  };

  /* =====================================================================
     SÂM LỐC
     ===================================================================== */
  const sm = { sel: [], hand: 0, guide: false };
  const SMK = { single: 'Rác', pair: 'Đôi', triple: 'Sám', quad: 'Tứ quý', straight: 'Sảnh' };
  function smCheck(v) { // what my pick is, and whether it can go on the table now (only said when it can't)
    const S = window.Sam;
    if (!sm.sel.length) return { ok: false, text: '' };
    const k = S.kindOf(sm.sel);
    if (!k) return { ok: false, text: 'Không thành bộ' };
    const tk = v.trick && S.kindOf(v.trick.cards);
    if (tk && !S.beats(tk, k)) return { ok: false, text: tk.kind !== k.kind || tk.n !== k.n ? 'Cần ' + SMK[tk.kind] + (tk.kind === 'straight' ? ' ' + tk.n : '') : 'Nhỏ hơn' };
    return { ok: true, text: '' };
  }
  function smRes(v, name) { const r = v.result; return r && r.rows.find(x => x.name === name); }
  function smPlateOpts(v, p) {
    const r = v.result, o = { count: r ? null : p.cards, ready: !!(r && (v.ready || []).indexOf(p.name) >= 0) };
    if (r) {
      const row = smRes(v, p.name);
      o.net = p.net;
      if (r.winner === p.name) { o.tag = { out: 'Về nhất', sam: 'Ăn Sâm', samfail: 'Chặn Sâm', toitrang: 'Tới trắng' }[r.how] || 'Nhất'; o.tagCls = 'win'; }
      else if (row) { if (row.cong) o.rain = true; const t = []; if (row.cong) t.push('Cóng'); if (row.heo) t.push('Thối ' + row.heo + ' heo'); if (row.den) t.push('Đền'); if (r.loser === p.name) t.push('Đền Sâm'); if (t.length) { o.tag = t.join(' · '); o.tagCls = 'bad'; } }
      return o;
    }
    if (v.step === 'sam') { if (p.saidNo) { o.tag = 'Không'; o.tagCls = 'dim'; } }
    else if (p.one) { o.tag = 'Báo 1'; o.tagCls = 'bad pulse'; }
    else if (p.passed) { o.tag = 'Bỏ'; o.tagCls = 'dim'; }
    if (v.sam === p.name) { o.tag = 'Sâm'; o.tagCls = 'win'; }
    if (p.passed) o.cls = ' passed';
    return o;
  }
  function smZone(v, p, pos, mine) {
    const row = smRes(v, p.name);
    const left = row && !mine && row.left ? row.left : [];
    return '<div class="ct-zone pos-' + pos + '" data-zone="' + esc(p.name) + '"><div class="ct-row melds">' + (left.length ? '<span class="ct-meld rac">' + left.map(c => tc(c, { from: p.name })).join('') + '</span>' : '') + '</div></div>';
  }
  function smRows(v) {
    const r = v.result, how = { out: 'Về nhất', sam: 'Ăn Sâm', samfail: 'Chặn Sâm', toitrang: 'Tới trắng' };
    const rows = v.players.map(p => {
      const x = r.rows.find(y => y.name === p.name), win = r.winner === p.name;
      let tag = win ? how[r.how] || 'Nhất' : 'Thua', cls = win ? 'win' : '';
      if (x && x.cong) { tag = 'Cóng'; cls = 'bad'; } else if (x && (x.den || r.loser === p.name)) { tag = 'Đền'; cls = 'bad'; } else if (x && x.heo) { tag = 'Thối heo'; cls = 'bad'; }
      return { name: p.name, tag, tagCls: cls, pts: win ? 0 : x && x.left ? x.left.length : null, net: p.net, total: p.chips, win };
    });
    return rows.sort((a, b) => (b.win - a.win) || (b.net - a.net));
  }
  function smMid(v) {
    const r = v.result;
    if (r && r.how !== 'toitrang') return resultPanel(v, smRows(v), 'sam');
    if (r && r.how === 'toitrang' && r.hand) return '<div class="sm-play top">' + r.hand.map(c => tc(c, { from: r.winner })).join('') + '<span class="sm-by">' + esc(r.winner) + ' · ' + esc(r.why || '') + '</span></div>';
    if (v.step === 'sam' && !r) return '<div class="sm-ask"><b>Báo Sâm?</b></div>';
    if (!v.trick) return v.turn ? '<div class="sm-lead">' + (v.turn === v.me ? 'Bạn' : esc(v.turn)) + ' đi trước</div>' : '';
    const prev = v.pile.slice(-4, -1);
    return prev.map((x, i) => '<div class="sm-play old" style="--i:' + (prev.length - i) + '">' + x.cards.map(c => tc(c, { leave: true })).join('') + '</div>').join('') +
      '<div class="sm-play top">' + v.trick.cards.map(c => tc(c, { from: v.trick.by, leave: true })).join('') + '<span class="sm-by">' + (v.trick.by === v.me ? 'Bạn' : esc(v.trick.by)) + ' · ' + v.trick.name[0] + '</span></div>';
  }
  function smTable(v, tv) {
    const seats = seating(v);
    return table(v, 'sam', tv, seats.map(({ p, pos }) => plate(v, p, pos, smPlateOpts(v, p)) + smZone(v, p, pos, !tv && p.name === v.me)).join(''), smMid(v));
  }
  function smPhone(v, ctx) {
    rerenderPh = ctx.render;
    const me = v.me, mine = v.players.find(p => p.name === me), o = v.options;
    if (v.handNo !== sm.hand) { sm.hand = v.handNo; sm.sel = []; }
    sm.sel = sm.sel.filter(c => v.hand.indexOf(c) >= 0);
    if (v.phase === 'over') return '<section class="pk-ph cg">' + overHTML(v, me) + '</section>';
    let h = '<section class="pk-ph cg sm ct-page' + (o && !o.sam ? ' myturn' : '') + '">' + info(v, '', 'sm-guide');
    if (!mine) h += '<p class="pk-watch">👀 Đang xem ván này</p>';
    h += smTable(v, false);
    if (mine && v.hand.length) {
      const live = o && !o.sam;
      h += '<div class="ct-hand sm' + (live ? ' live' : '') + '" style="' + handVars(v.hand.length, 0, true) + '">' + v.hand.map(c => '<button class="hc' + (sm.sel.indexOf(c) >= 0 ? ' sel' : '') + '" data-act="sm-pick" data-c="' + c + '" data-k="' + c + '">' + card(c) + '</button>').join('') + '</div>';
    }
    h += '<div class="pk-act">' + smActions(v, ctx) + '</div>';
    return withMotion(h + '</section>');
  }
  function smActions(v, ctx) {
    const o = v.options, A = K();
    if (v.result && v.nextMs != null && v.me && v.inGame) return readyBar(v, ctx);
    if (o && o.sam) return '<div class="pk-turn">' + A.tbar(ctx.receivedAt + v.ms, v.total, 'Báo Sâm? +20 / −20 mỗi người') +
      '<div class="pk-btns cols2"><button class="btn ghost" data-act="sm-nosam"' + (o.said ? ' disabled' : '') + '>Không</button><button class="btn tl-u" data-act="sm-sam">Báo Sâm</button></div></div>';
    if (!o) return waitLine(v, ctx);
    const chk = smCheck(v), end = ctx.receivedAt + v.ms;
    const duty = o.block ? '<p class="sm-duty">' + esc(o.block) + ' báo 1: đánh lá cao nhất (' + lab(o.high) + ')</p>' : '';
    return duty + '<div class="pk-turn">' + A.tbar(end, v.total, chk.text) + '<div class="pk-btns cols3">' +
      '<button class="btn pk-fold" data-act="sm-pass"' + (o.canPass ? '' : ' disabled') + '>Bỏ lượt</button>' +
      '<button class="btn ghost" data-act="sm-hint"' + (o.hint ? '' : ' disabled') + '>Gợi ý</button>' +
      '<button class="btn' + (chk.ok ? ' pk-check' : ' ghost') + '" data-act="sm-play"' + (chk.ok ? '' : ' disabled') + '>Đánh</button></div></div>';
  }
  function smGuide() {
    return '<div class="pk-rules"><img class="rules-cover" src="art/sam/cover.webp?v=1" alt=""><p><b>Sâm Lốc.</b> Mỗi người 10 lá. Thứ tự: 3 &lt; 4 &lt; … &lt; K &lt; A &lt; <b>2 (heo)</b>; không tính chất. Đánh theo vòng ngược chiều kim đồng hồ. Ai đánh hết bài trước thì thắng.</p>' +
      '<p>Bộ: rác (lẻ), <b>đôi</b>, <b>sám</b>, <b>tứ quý</b>, <b>sảnh</b> từ 3 lá (' + ['5s', '6h', '7d'].map(c => card(c, { cls: 'xs' })).join('') + '); heo chỉ đứng đầu sảnh: A-2-3, 2-3-4…, không có K-A-2. Chặn bằng bộ cùng loại, cùng số lá, lớn hơn. <b>Bỏ lượt</b> là ra khỏi vòng đó; khi mọi người bỏ, người đánh cuối đi tiếp bất kỳ bộ nào.</p>' +
      '<p><b>Tứ quý chặt heo</b>: chủ heo trả 5. <b>Chặt chồng</b>: tứ quý lớn hơn chặt lại, người chặt trước trả gấp đôi.</p>' +
      '<p><b>Báo 1</b>: khi người sau còn một lá, đánh lẻ thì phải đánh lá cao nhất. Đánh lá nhỏ mà họ về: <b>đền</b> cho cả làng.</p>' +
      '<p><b>Báo Sâm</b> trước lá đầu tiên: về mà không ai chặn được thì mỗi người trả 20; bị chặn thì trả mỗi người 20. <b>Tới trắng</b> (tứ quý heo, 5 đôi, sảnh rồng 10 lá, đồng màu): thắng ngay, mỗi người 20.</p>' +
      '<p>Người thua trả 1 mỗi lá còn lại, 15 nếu chưa đánh lá nào (<b>cóng</b>), thêm 5 mỗi heo còn trên tay (<b>thối heo</b>).</p></div>';
  }
  function smTV(v) {
    if (v.phase === 'over') return '<main class="pk-tv over">' + overHTML(v, null, true) + '</main>';
    return withMotion('<main class="ct-tv">' + info(v, '', '') + smTable(v, true) + '</main>');
  }
  function smEvents(evs, v, ctx, first, tvMode) {
    if (first) return;
    const A = K(), me = v.me, quiet = !tvMode && v.tvs;
    evs.forEach(e => {
      const mine = e.by === me || e.who === me;
      if (e.type === 'play') { if (!quiet || mine) A.sfx(e.kind === 'quad' ? 'attack' : e.top === 12 ? 'nope' : e.n >= 5 ? 'steal' : 'flick', e.kind === 'quad' ? 0.7 : 0.5); }
      else if (e.type === 'pass') { if (!quiet || mine) A.sfx('miss', 0.3); floatAt(e.by, 'Bỏ', 'note'); }
      else if (e.type === 'trick') { if (!quiet || mine) A.sfx('give', 0.4); }
      else if (e.type === 'den') { if (e.by === me) A.sfx('miss', 0.6); floatAt(e.by, 'Không chặn', 'down'); }
      else if (e.type === 'chop') { A.sfx(e.stack ? 'megaBoom' : 'explode', 0.6); splash('allin', e.stack ? 'Chặt chồng!' : 'Chặt heo!', esc(e.victim === me ? 'Bạn' : e.victim) + ' −' + e.pay, tvMode, 'big', 'sam/chat-heo'); setTimeout(() => pay(e.victim, e.by, e.pay, true), 500); if (ctx && ctx.buzz && (e.victim === me || e.by === me)) ctx.buzz([200, 80, 200]); }
      else if (e.type === 'one') { A.sfx('fuse', 0.4); stickerAt(e.who, 'sam/bao-1'); }
      else if (e.type === 'sam') { A.sfx('megaPlaced', 0.6); splash('allin', esc(e.who) + ' báo Sâm!', '', tvMode, 'big', 'sam/bao-sam'); }
      else if (e.type === 'samwin') { A.sfx('win', 1); splash('win', esc(e.who) + ' ăn Sâm!', '+' + e.gain, tvMode, 'big', 'sam/bao-sam'); }
      else if (e.type === 'samfail') { A.sfx('explode', 0.6); splash('bust', 'Chặn Sâm!', esc(e.by) + ' · ' + esc(e.who) + ' −' + e.pay, tvMode, 'big'); }
      else if (e.type === 'toitrang') { A.sfx('win', 1); splash('win', esc(e.who) + ' tới trắng!', esc(e.why) + ' +' + e.gain, tvMode, 'big', 'sam/toi-trang'); }
      else if (e.type === 'win') { A.sfx(e.who === me ? 'win' : 'give', e.who === me ? 0.8 : 0.4); splash('win', (e.who === me ? 'Bạn' : esc(e.who)) + ' về nhất', '+' + e.gain, tvMode, e.who === me || tvMode ? 'big' : 'mid'); (v.result && v.result.rows || []).forEach((r, i) => { if (r.cong) stickerAt(r.name, 'sam/cong', 900 + i * 300); }); }
      else if (e.type === 'samask' && !tvMode && ctx && ctx.buzz) ctx.buzz([60, 40, 60]);
      else if (e.type === 'gameover') A.sfx('win', 0.9);
    });
  }
  function smAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'sm-guide') { sm.guide = !sm.guide; ctx.render(); return; }
    if (a === 'sm-ready') { ctx.send({ type: 'ready' }); return; }
    if (a === 'sm-respanel') { panel.hidden = !panel.hidden; ctx.render(); return; }
    if (a === 'sm-restab') { panel.tab = el.dataset.tab; ctx.render(); return; }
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
    tvEvents: (evs, v, first, rr) => { if (rr) rerenderTV = rr; smEvents(evs.filter(e => e.seq > (lastSeen.smSeq || 0)), v, null, first, true); lastSeen.smSeq = evs.length ? evs[evs.length - 1].seq : lastSeen.smSeq; },
    phoneModal: () => sm.guide ? '<div class="modal-bg" data-act="sm-guide"><div class="modal"><h3>Sâm Lốc</h3>' + smGuide() + '<button class="btn ghost" data-act="sm-guide">Đóng</button></div></div>' : '',
    lobbyOptsHTML: (v, attr) => '<div class="pk-opts">' + optsRow(v, attr, 'hands', 'Số ván', [[4, '4'], [6, '6'], [10, '10']], v.smOpts || {}) + optsRow(v, attr, 'turnSec', 'Mỗi lượt', [[20, '20s'], [30, '30s'], [45, '45s']], v.smOpts || {}) + '</div>',
    rulesHTML: smGuide
  };
  window.TalaUI = TalaUI; window.SamUI = SamUI;
})();
