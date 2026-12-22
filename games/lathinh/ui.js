/* Lật Hình: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   One board, the same grid (columns × rows) on every screen, so "the third card on the top row" means the same card
   for everyone. Face-down cards wear the lacquer back; a flipped card turns over in place (a CSS turn, so a re-render
   never replays it) to an ivory face with its sticker. Pairs glow, burst and fly to their owner; misses wobble, stay up
   for a moment, then turn back.
   Phone (one screen, no scrolling): Luật, the turn banner and the react spot on top; the board (as big as the room
   allows); the players strip pinned at the bottom (pairs on each face, the turn ringed, the clock as the corner badge).
   Big screen: the lacquer table, the board in the middle, the players down both sides with their won pairs.
   End: the ranking staged last place first, each count ticking up, then the winner's stamp; the story in two lines.
   The shell routes data-act="lh-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const ART = 'art/lathinh/', AV = '?v=1';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const T = () => window.LatHinh || { PAIR_MS: 1500, MISS_MS: 1700, DEAL_MS: 1600, NAMES: {} };
  const lh = { guide: false, render: null, rerender: null, seen: 0, known: {}, game: null };
  const since = (v, ago) => Date.now() - ((v.receivedAt || Date.now()) - (ago || 0));
  const delay = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  // how long ago a moment began, frozen at the first render that drew it: later renders emit the very same delays, so
  // morph leaves the running animations alone (re-setting a delay on a running animation would shift it)
  const born = (key, v, ago) => { const b = lh.born || (lh.born = {}); if (!(key in b)) { b[key] = since(v, ago); const ks = Object.keys(b); if (ks.length > 60) delete b[ks[0]]; } return b[key]; };
  // each face answers its pair with one beat: a sound from the kit and a little move of its own
  const RX = { xemay: ['honk', 'zoom'], trongdong: ['gong', 'boom'], chuamotcot: ['gong', 'boom'], cachep: ['splash', 'hop'], thuyenthung: ['splash', 'spin'],
    rong: ['roar', 'roar'], trau: ['growl', 'roar'], denlong: ['blip', 'sway'], ongsao: ['blip', 'sway'], quatgiay: ['flick', 'sway'], nonla: ['flick', 'spin'],
    quaithao: ['flick', 'spin'], aodai: ['flick', 'sway'], xichlo: ['rattle', 'zoom'], dua: ['knock', 'hop'], chuoi: ['boing', 'hop'], kem: ['boing', 'boom'],
    mangcut: ['pow', 'boom'], banhchung: ['thump', 'boom'], pho: ['blip', 'hop'], banhmi: ['snap', 'boom'], caphe: ['lift', 'hop'], hoasen: ['blip', 'spin'], maivang: ['blip', 'spin'] };
  const faceImg = (f, alt) => '<img src="' + ART + 'face-' + f + '.webp' + AV + '" alt="' + esc(alt == null ? (T().NAMES[f] || '') : alt) + '" draggable="false">';
  const nameOf = (v, f) => (v.faceNames || T().NAMES)[f] || f;
  const meOf = v => v.players.find(p => p.name === v.me);
  const who = (v, n) => n === v.me ? 'Bạn' : esc(n);
  const nextOf = (v, name) => { const n = v.players.length, i = v.players.findIndex(p => p.name === name);
    for (let k = 1; k <= n; k++) { const p = v.players[(i + k) % n]; if (!p.gone) return p.name; } return name; };
  // what this screen saw face up (a card turning back keeps its picture on the hidden side until it has turned)
  function remember(v) {
    if (lh.game !== v.game) { lh.game = v.game; lh.known = {}; }
    (v.cards || []).forEach((c, i) => { if (c.up) lh.known[i] = c.up; });
  }

  /* ---------- the board ---------- */
  function card(v, c, i, tv) {
    const st = v.stage, last = v.last, inBeat = (st === 'pair' || st === 'miss') && last && (last.i === i || last.j === i);
    if (c.own && !(st === 'pair' && inBeat)) return '<span class="lh-slot" data-key="s' + i + '"></span>';
    const up = !!c.up, f = c.up || lh.known[i];
    const can = !tv && v.myTurn && !up;
    const pend = can && lh.pend && lh.pend.i === i && lh.pend.game === v.game && Date.now() - lh.pend.at < 2500;
    const el = born(st + v.game + ':' + v.flipNo, v, v.stageAgo);
    let cls = 'lh-card' + (up ? ' up' : '') + (can ? ' can' : '') + (pend ? ' press' : '');
    let style = '';
    if (st === 'deal') { cls += ' dealt'; style = ' style="' + delay(i * 22 - el) + '"'; }
    if (inBeat && st === 'pair') { cls += ' pair rx-' + ((RX[c.up] || [])[1] || 'boom') + (v.left === 0 ? ' last' : ''); style = ' style="--el:' + Math.round(-el) + 'ms"'; }
    if (inBeat && st === 'miss') { cls += ' miss'; style = ' style="--el:' + Math.round(-el) + 'ms"'; }
    const lab = up ? nameOf(v, c.up) : 'Lá úp';
    return '<button class="' + cls + '" data-key="c' + i + '" data-i="' + i + '"' + (can ? ' data-act="lh-flip"' : ' tabindex="-1"') + ' aria-label="' + esc(lab) + '"' + style + '>' +
      '<span class="lh-in"><span class="lh-side lh-bk"><img src="' + ART + 'card-back.webp' + AV + '" alt="" draggable="false"></span>' +
      '<span class="lh-side lh-fr">' + (f ? faceImg(f, up ? null : '') : '') + '</span></span>' +
      (up && (v.autoUp || []).indexOf(i) >= 0 ? '<i class="lh-auto">Hết giờ</i>' : '') + '</button>';
  }
  function board(v, tv) {
    remember(v);
    const tense = v.phase === 'play' && v.left > 0 && v.left <= 2 && v.pairsTotal > 2;
    return '<div class="lh-bfill' + (tv ? ' tv' : '') + '" style="--cols:' + v.cols + ';--rows:' + v.rows + '"><div class="lh-bwrap' + (tv ? ' tv' : '') + '"><div class="lh-board' + (tense ? ' tense' : '') + (v.myTurn && !tv ? ' mine' : '') + '" style="--cols:' + v.cols + ';--rows:' + v.rows + '" data-key="b' + v.game + '">' +
      v.cards.map((c, i) => card(v, c, i, tv)).join('') + '</div></div></div>';
  }

  /* ---------- the turn banner ---------- */
  function banner(v, tv) {
    const st = v.stage, t = v.turn, l = v.last || {};
    let big = '', small = '', face = t ? K().av(t, tv ? 'md' : 'sm') : '', cls = '';
    const left = v.left <= 2 && v.pairsTotal > 2 ? (v.left === 1 ? '<b class="lh-hot">Cặp cuối!</b>' : '<b class="lh-hot">Còn 2 cặp cuối</b>') : 'Còn ' + v.left + ' cặp';
    if (st === 'deal') { big = 'Chia bài'; small = v.size + ' lá · ' + v.pairsTotal + ' cặp'; face = '<img class="lh-minib" src="' + ART + 'card-back.webp' + AV + '" alt="">'; }
    else if (st === 'play') {
      if (v.myTurn && !tv) { big = 'Lượt bạn'; small = v.up.length ? 'Lật thêm 1 lá' : v.left <= 2 && v.pairsTotal > 2 ? left : 'Lật 2 lá'; cls = 'me'; }
      else { big = 'Lượt ' + esc(t); small = left; }
    } else if (st === 'pair' && v.left === 0) { big = (l.who === v.me && !tv ? 'Bạn' : esc(l.who)) + ' lật cặp cuối!'; small = '<b class="lh-hot">Cặp cuối!</b> · ' + nameOf(v, l.face); cls = 'pair'; face = K().av(l.who, tv ? 'md' : 'sm'); }
    else if (st === 'pair') { big = (l.who === v.me && !tv ? 'Bạn' : esc(l.who)) + ' được cặp!'; small = l.streak > 1 ? '<b class="lh-hot">Chuỗi ×' + l.streak + '</b> · lật tiếp' : nameOf(v, l.face) + ' · lật tiếp'; cls = 'pair'; face = K().av(l.who, tv ? 'md' : 'sm'); }
    else if (st === 'miss') { big = 'Trượt'; small = 'Tiếp: ' + who(v, nextOf(v, l.who)); cls = 'miss'; face = K().av(l.who, tv ? 'md' : 'sm'); }
    const clock = !tv && st === 'play' && v.ms != null && v.msTotal ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, 'Hết giờ: lật hộ một lá') : '';
    return '<div class="lh-ban ' + cls + '"><span class="lh-banav">' + face + '</span><span class="lh-bantx"><b>' + big + '</b><small>' + small + '</small></span>' + clock + '</div>';
  }

  /* ---------- the players strip (phone) and side panels (big screen) ---------- */
  // during a pair beat the new pair is still in the air: its owner shows the count (and the won faces) from before it
  const held = (v, p) => v.stage === 'pair' && v.last && v.last.who === p.name && lh.landed !== v.game + ':' + v.flipNo;
  const pairsOf = (v, p) => held(v, p) ? Math.max(0, p.pairs - 1) : p.pairs;
  const wonOf = (v, p) => held(v, p) ? p.won.slice(0, -1) : p.won;
  function strip(v) {
    const n = v.players.length;
    return '<div class="lh-strip n' + n + '">' + v.players.map(p => {
      const on = v.turn === p.name;
      return '<span class="lh-pl' + (on ? ' on' : '') + (p.name === v.me ? ' me' : '') + (p.gone ? ' gone' : '') + '" data-n="' + esc(p.name) + '">' +
        '<span class="lh-plav">' + K().av(p.name, 'sm') + '<b class="lh-cnt' + (pairsOf(v, p) ? '' : ' zero') + '">' + pairsOf(v, p) + '</b>' + (p.streak > 1 ? '<i class="lh-fire" data-key="f' + p.streak + '">🔥' + p.streak + '</i>' : '') + '</span>' +
        '<em>' + esc(p.name) + '</em></span>';
    }).join('') + '</div>';
  }
  function panel(v, p) {
    const on = v.turn === p.name;
    return '<div class="lh-tp' + (on ? ' on' : '') + (p.gone ? ' gone' : '') + '" data-n="' + esc(p.name) + '">' +
      '<div class="lh-tphead">' + K().av(p.name, 'md') + '<b class="lh-tpname">' + esc(p.name) + (p.gone ? ' 🚪' : '') + '</b><b class="lh-tpcnt' + (pairsOf(v, p) ? '' : ' zero') + '">' + pairsOf(v, p) + '</b>' +
      (p.streak > 1 ? '<i class="lh-fire" data-key="f' + p.streak + '">🔥' + p.streak + '</i>' : '') + '</div>' +
      '<div class="lh-won">' + wonOf(v, p).map(f => '<span class="lh-mini">' + faceImg(f) + '</span>').join('') + '</div></div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    lh.render = ctx.render;
    if (v.phase === 'over') return '<section class="pk-ph lh over">' + endHTML(v, false) + '</section>';
    return '<section class="pk-ph lh st-' + v.stage + '">' +
      '<div class="lh-top"><i class="fab-spot lh-fab" aria-hidden="true"></i>' + banner(v, false) + '<button class="pk-guide-btn lh-guide" data-act="lh-guide">Luật</button></div>' +
      board(v, false) + '<div class="pk-act">' + actions(v) + '</div></section>';
  }
  function actions(v) {
    return '<div class="pk-turn">' + strip(v) + '</div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="lh-tv over"><div class="lh-tvbg"></div>' + endHTML(v, true) + '</main>';
    const ps = v.players, half = Math.ceil(ps.length / 2), L = ps.slice(0, half), R = ps.slice(half);
    const clock = v.stage === 'play' && v.ms != null && v.msTotal ? '<div class="lh-tclock">' + K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, 'Hết giờ: lật hộ một lá') + '</div>' : '<div class="lh-tclock"></div>';
    return '<main class="lh-tv st-' + v.stage + ' n' + ps.length + '"><div class="lh-tvbg"></div>' +
      '<aside class="lh-col l">' + L.map(p => panel(v, p)).join('') + '</aside>' +
      '<section class="lh-mid">' + '<div class="lh-tvtop">' + banner(v, true) + clock + '</div>' + board(v, true) + '</section>' +
      '<aside class="lh-col r">' + R.map(p => panel(v, p)).join('') + '</aside></main>';
  }

  /* ---------- the end: the ranking, staged ---------- */
  const STEP = 750, LEAD = 500;
  function endHTML(v, tv) {
    const ps = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || b.pairs - a.pairs), n = ps.length;
    const el = born('end' + v.game, v, v.endAgo), stampAt = LEAD + n * STEP + 200, w = v.winners;
    const title = !w.length ? 'Ván dừng' : w.length === 1 ? esc(w[0]) + ' thắng!' : 'Đồng hạng!';
    const sub = !w.length ? (v.why === 'empty' ? 'Mọi người đã rời bàn' : 'Chủ phòng kết thúc sớm') : w.length > 1 ? w.map(esc).join(' · ') + ' · ' + (ps[0].pairs) + ' cặp mỗi người' : ps[0].pairs + ' cặp · ' + v.size + ' lá';
    const mine = !tv && v.me && w.indexOf(v.me) >= 0;
    const rows = ps.map((p, r) => {
      const d = LEAD + (n - 1 - r) * STEP, win = w.indexOf(p.name) >= 0, sa = delay(stampAt - el);
      // a winner's row arrives plain: the gold, the medal and the gold count all land with the stamp
      const medal = win ? '<i class="lh-m0" style="' + sa + '">' + p.place + '</i><span class="lh-m1" style="' + sa + '">🥇</span>' : ['🥇', '🥈', '🥉'][(p.place || 9) - 1] || '<i>' + p.place + '</i>';
      const cap = tv ? 99 : win ? 5 : 7, more = p.won.length - cap;
      const thumbs = p.won.slice(0, cap).map((f, k) => '<span class="lh-mini" style="' + delay(d + 120 + k * 60 - el) + '">' + faceImg(f) + '</span>').join('');
      return '<li class="lh-row' + (win ? ' win' : '') + (p.name === v.me ? ' me' : '') + '" style="' + delay(d - el) + '">' +
        '<span class="lh-medal">' + medal + '</span>' + K().av(p.name, tv ? 'md' : 'sm') + '<span class="lh-rmid"><b class="lh-rname">' + esc(p.name) + '</b>' +
        '<span class="lh-rwon">' + thumbs + (more > 0 ? '<span class="lh-more" style="' + delay(d + 120 + cap * 60 - el) + '">+' + more + '</span>' : '') + '</span></span>' +
        '<b class="lh-rcnt" style="--to:' + p.pairs + ';' + delay(d + 100 - el) + (win ? ',' + Math.round(stampAt - el) + 'ms' : '') + '"></b>' +
        (win ? '<i class="lh-wglow" style="' + sa + '" aria-hidden="true"></i>' : '') +
        (win ? '<em class="lh-stamp" style="' + delay(stampAt - el) + '">Thắng</em>' : '') + '</li>';
    }).join('');
    // the story in two lines: the longest run, the luckiest hand
    const hl = [];
    const best = Math.max(0, ...ps.map(p => p.best)), blind = Math.max(0, ...ps.map(p => p.blind));
    const tops = k => ps.filter(p => p[k] === Math.max(...ps.map(q => q[k]))).map(p => esc(p.name));
    if (best >= 2) { const l = tops('best'); if (l.length <= 3) hl.push('<li><span>Chuỗi dài nhất</span><b>' + l.join(', ') + '</b><small>' + best + ' cặp liền</small></li>'); }
    if (blind >= 1) { const l = tops('blind'); if (l.length <= 3) hl.push('<li><span>Lật hên nhất</span><b>' + l.join(', ') + '</b><small>' + blind + ' cặp lật mò trúng</small></li>'); }
    const flips = ps.reduce((a, p) => a + p.flips, 0);
    if (hl.length < 2 && flips) hl.push('<li><span>Cả bàn</span><b>' + flips + ' lần lật</b><small>' + v.pairsTotal + ' cặp</small></li>');
    return '<div class="lh-end' + (tv ? ' tv' : '') + ' n' + n + '" style="--stamp:' + Math.round(stampAt - el) + 'ms">' +
      '<div class="lh-endhead"><div class="lh-hero" style="' + delay(stampAt - el) + '"><i class="lh-rays" aria-hidden="true"></i><img class="lh-endfx" src="' + ART + 'fx-pair.webp' + AV + '" alt="" style="' + delay(stampAt - el) + '">' +
      (w.length ? w.slice(0, 3).map(n => K().av(n, 'lg')).join('') : '<span class="lh-herocard"><span class="lh-side lh-fr">' + faceImg('nonla', '') + '</span></span>') + '</div><div class="lh-titles"><div class="lh-pre" style="' + delay(stampAt - el) + '"><h2>Đếm cặp…</h2><p>' + v.pairsTotal + ' cặp · ' + v.size + ' lá</p></div>' +
      '<div class="lh-post" style="' + delay(stampAt - el) + '"><h2>' + title + '</h2><p>' + sub + '</p>' + (mine ? '<p class="lh-mine">🎉 Bạn thắng!</p>' : '') + '</div></div>' +
      '</div><ol class="lh-rank">' + rows + '</ol><ul class="lh-hl" style="' + delay(stampAt + 300 - el) + '">' + hl.join('') + '</ul>' +
      (tv ? '' : '<div class="lh-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div>') + '</div>';
  }

  /* ---------- rules + lobby ---------- */
  function rules() {
    const ex = fs => fs.map(f => '<span class="lh-rc"><span class="lh-side lh-fr">' + faceImg(f) + '</span></span>').join('');
    return '<div class="pk-rules lh-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Lật Hình</b>. 1–10 người. Một bàn đầy lá úp, mỗi hình có đúng hai lá.</p>' +
      '<p><b>Đến lượt:</b> chạm lật hai lá. Cả bàn cùng thấy, nên ai cũng nhớ được.</p>' +
      '<div class="lh-rline"><span class="lh-rex ok">' + ex(['pho', 'pho']) + '</span><p><b>Trùng hình:</b> cặp đó là của bạn, lật tiếp. Lật trúng liền nhiều cặp là có <b>chuỗi</b>.</p></div>' +
      '<div class="lh-rline"><span class="lh-rex bad">' + ex(['pho', 'nonla']) + '</span><p><b>Khác hình:</b> hai lá úp lại, tới lượt người kế bên.</p></div>' +
      '<p><b>Đồng hồ:</b> để hết giờ thì bàn lật hộ một lá ngẫu nhiên.</p>' +
      '<p><b>Thắng:</b> hết lá thì ai giữ nhiều cặp nhất thắng. Bằng nhau thì cùng thắng.</p></div>';
  }
  function phoneModal(v) {
    if (lh.guide) return '<div class="modal-bg" data-act="lh-guide"><div class="modal lh-modal"><div class="lh-mscroll"><h3><img class="lh-minib" src="' + ART + 'card-back.webp' + AV + '" alt="">Lật Hình</h3>' + rules() + '</div><button class="btn ghost lh-close" data-act="lh-guide">Đóng</button></div></div>';
    return '';
  }
  function lobbyOptsHTML(v, attr) {
    const o = v.lhOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o), n = (v.claims || []).length;
    const auto = window.LatHinh ? window.LatHinh.autoSize(Math.max(1, n)) : 36, size = +o.size || auto;
    return '<div class="pk-opts"><p class="lh-lobline">Bàn ' + n + ' người: <b>' + size + ' lá</b> · ' + size / 2 + ' cặp</p>' +
      R('size', 'Số lá', [[0, 'Tự động'], [16, '16'], [24, '24'], [36, '36'], [48, '48']]) + R('turnSec', 'Giờ lật', [[10, '10s'], [15, '15s'], [20, '20s']]) + '</div>';
  }

  /* ---------- moments ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  const rectOf = (base, sel) => { const e = document.querySelector(base + ' ' + sel); return e ? e.getBoundingClientRect() : null; };
  // a self-removing overlay picture or word at a spot on screen (never blocks taps)
  function fxAt(r, html, cls, ms) {
    if (!r || !r.width) return null;
    const d = document.createElement('div'); d.className = 'lh-fx ' + (cls || ''); d.innerHTML = html;
    Object.assign(d.style, { left: (r.left + r.width / 2) + 'px', top: (r.top + r.height / 2) + 'px', width: r.width + 'px', height: r.height + 'px' });
    document.body.appendChild(d); setTimeout(() => d.remove(), ms || 1200); return d;
  }
  // the pair flies from the board to its owner's face (strip on the phone, panel on the big screen)
  function fly(base, e, tv, key, re) {
    const to = document.querySelector(base + (tv ? ' .lh-tp' : ' .lh-pl') + '[data-n="' + CSS.escape(e.who) + '"] ' + (tv ? '.lh-tpcnt' : '.lh-plav'));
    if (!to) return; const tr = to.getBoundingClientRect();
    [e.i, e.j].forEach((i, k) => {
      const r = rectOf(base, '.lh-card[data-i="' + i + '"]'); if (!r) return;
      const d = fxAt(r, '<span class="lh-side lh-fr">' + faceImg(e.face, '') + '</span>', 'lh-flyc', 900); if (!d) return;
      const dx = tr.left + tr.width / 2 - (r.left + r.width / 2), dy = tr.top + tr.height / 2 - (r.top + r.height / 2);
      d.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(.25) rotate(' + (k ? 18 : -18) + 'deg)', opacity: 0.6 }],
        { duration: 520, delay: k * 70, easing: 'cubic-bezier(.25,.9,.35,1)', fill: 'forwards' });
    });
    // on arrival: the count goes up (one pop, here) and the face joins the owner's pile
    at(600, () => {
      lh.landed = key; re();
      const c = document.querySelector(base + (tv ? ' .lh-tp' : ' .lh-pl') + '[data-n="' + CSS.escape(e.who) + '"] ' + (tv ? '.lh-tpcnt' : '.lh-plav'));
      if (c && c.animate) c.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(.2,1.4,.5,1)' });
    });
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, base = tv ? '.lh-tv' : '.pk-ph.lh', buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const mine = n => !tv && n === v.me, loud = n => tv || !quiet || mine(n);
    const re = () => { const r = tv ? lh.rerender : lh.render; if (r) r(); };
    evs.forEach(e => {
      if (e.type === 'deal') { if (tv || !quiet) A.sfx('shuffle', 0.6); at(500, () => { if (tv || !quiet) A.sfx('deal', 0.6); }); }
      else if (e.type === 'turn') { if (tv || !quiet) A.sfx('turn', 0.45); if (mine(e.who)) { A.sfx('yourturn', 0.8); buzz([60, 40, 60]); } }
      else if (e.type === 'flip') {
        if (loud(e.who)) A.sfx('flip', 0.75);
        if (v.left <= 2 && v.pairsTotal > 2 && loud(e.who)) A.sfx('thump', 0.35); // the last pairs: a heartbeat under each flip
        if (e.auto && loud(e.who)) A.sfx('tick', 0.6);
      }
      else if (e.type === 'pair') {
        const s = e.streak;
        at(330, () => {
          if (loud(e.who)) { if (s >= 4) { A.sfx('wild', 0.8); A.sfx('crackers', 0.5); } else if (s === 3) A.sfx('wild', 0.75); else if (s === 2) A.sfx('chipsWin', 0.7); else { A.sfx('coin', 0.8); A.sfx('chip', 0.5); } }
          [e.i, e.j].forEach(i => fxAt(rectOf(base, '.lh-card[data-i="' + i + '"]'), '<img src="' + ART + 'fx-pair.webp' + AV + '" alt="">', 'lh-burst' + (s >= 3 ? ' big' : ''), 1300));
          if (s >= 2) { const a = rectOf(base, '.lh-card[data-i="' + e.i + '"]'), b = rectOf(base, '.lh-card[data-i="' + e.j + '"]');
            if (a && b) { const r = { left: (a.left + b.left) / 2, top: (a.top + b.top) / 2, width: a.width, height: a.height }; fxAt(r, '<b>×' + s + '</b>', 'lh-streak s' + Math.min(s, 5), 1300); } }
          if (CT && s >= 3 && (tv || !quiet)) CT.slam(base + ' .lh-board', s >= 5 ? 2 : 1);
          if (mine(e.who)) buzz(s >= 3 ? [40, 30, 40, 30, 80] : [40, 30, 40]);
        });
        const key = v.game + ':' + v.flipNo;
        at(T().PAIR_MS - 560, () => fly(base, e, tv, key, re));
        // the face answers: its own sound and move once the pair has popped; the pair that ends the game slams the table
        const rx = RX[e.face];
        at(780, () => { if (rx && loud(e.who)) A.sfx(rx[0], 0.7); if (e.left === 0 && CT && (tv || !quiet)) { CT.slam(base + ' .lh-board', 2); A.sfx('thump', 0.8); } });
        if (e.left === 0) at(T().PAIR_MS + 60, re);
      }
      else if (e.type === 'miss') {
        at(380, () => { if (loud(e.who)) A.sfx('miss', 0.45); });
        at(T().MISS_MS - 40, () => { if (loud(e.who)) A.sfx('flip', 0.45); });
      }
      else if (e.type === 'gameover') {
        const n = v.players.length, stampAt = LEAD + n * STEP + 200, won = (e.winners || []).indexOf(v.me) >= 0;
        for (let r = 0; r < n; r++) at(LEAD + r * STEP + 100, () => { if (tv || !quiet) A.sfx(r === n - 1 ? 'chipsWin' : 'chips', 0.55); });
        if ((e.winners || []).length) at(stampAt, () => { A.sfx('thump', 0.8); if (CT) CT.slam(base + ' .lh-row.win .lh-stamp', 2); });
        at(stampAt + 250, () => { if (tv || !quiet || won) A.sfx('win', 0.8); if (CT && (tv || won)) CT.confetti(120); if (won) buzz([80, 60, 160]); });
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'lh-guide') { lh.guide = !lh.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'lh-flip') {
      if (!v.myTurn) return;
      const i = +el.dataset.i;
      if (lh.pend && lh.pend.i === i && Date.now() - lh.pend.at < 2500) return;
      // the finger gets an answer at once (the card lifts), but it only turns when the view brings its face
      lh.pend = { i, at: Date.now(), game: v.game }; el.classList.add('press');
      ctx.send({ type: 'flip', i });
    }
  }

  window.LatHinhUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { lh.rerender = rerender; const L0 = lh.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); lh.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording (record.mjs GEN_AUTO): a human pace, a beat to look between turns, and Nam's flips as real taps
    recGapFor: S => { const g = S.lh; if (!g) return 1400; if (g.stage === 'play' && g.up.length === 1) return 1000; if (g.stage === 'pair') return T().PAIR_MS + 700; if (g.stage === 'miss') return T().MISS_MS + 900; return 1400; },
    recTap: m => { if (!m || m.type !== 'flip') return false; const b = document.querySelector('.pk-ph.lh [data-act=lh-flip][data-i="' + m.i + '"]'); if (!b) return false; b.click(); return true; }
  };
})();
