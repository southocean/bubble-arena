/* Ai Là Gián Điệp: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   Phone: your secret word (hold the envelope to read it, any time), then the round: who is describing (you: Xong), the
   vote (tap a face), the one put out turned over, the Mũ Trắng's guess, the end with every word. Big screen: the rainy
   Saigon café; everyone at the table as a ring of cards, the speaker lit, the votes flying in, the reveal card.
   The shell routes data-act="sp-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const ART = 'art/spy/', AV = '?v=1';
  const img = (n, cls, extra) => '<img class="' + (cls || '') + '" src="' + ART + n + '.webp' + AV + '" alt=""' + (extra || '') + ' draggable="false">';
  const sp = { peek: false, guide: false, board: false, endAsk: 0, sel: null, born: {}, seen: 0, guess: '' };
  const born = key => { const t = sp.born[key] || (sp.born[key] = Date.now()); return Date.now() - t; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const you = (v, n) => (n === v.me ? 'Bạn' : esc(n));
  const ROLEART = { civ: 'civ', spy: 'spy', blank: 'blank' };
  const STEPS = [['desc', 'Tả'], ['vote', 'Bầu'], ['out', 'Lật']];

  /* ---------- pieces ---------- */
  function strip(v) {
    const st = v.stage === 'guess' ? 'out' : v.stage;
    return '<div class="sp-strip"><span class="sp-round">' + (v.stage === 'see' ? 'Nhận từ' : 'Vòng <b>' + v.round + '</b>') + '</span>' +
      (v.stage !== 'see' ? '<span class="sp-steps">' + STEPS.map(x => '<i class="' + (x[0] === st ? 'on' : '') + '">' + x[1] + '</i>').join('') + '</span>' : '') +
      '<button class="pk-guide-btn" data-act="sp-guide">Luật</button></div>';
  }
  // your word: the sealed envelope; hold it (or tap on desktop) to read
  function secret(v, big) {
    const word = v.iAmBlank ? '<b class="sp-w blank">Mũ Trắng</b><small>Bạn không có từ. Nghe mọi người rồi tả cho khớp!</small>' : '<small>Từ của bạn</small><b class="sp-w">' + esc(v.myWord || '') + '</b>';
    return '<div class="sp-secret' + (big ? ' big' : '') + (sp.peek ? ' open' : '') + '" data-act="sp-peek">' +
      '<div class="sp-env">' + img('back') + '<span class="sp-hold">' + (big ? 'Giữ để xem từ' : '🔒 Giữ xem từ') + '</span></div>' +
      '<div class="sp-word">' + (v.iAmBlank ? img('blank', 'sp-wart') : '') + word + '</div></div>';
  }
  const face = (v, n, cls, extra) => '<span class="sp-face' + (cls ? ' ' + cls : '') + '">' + K().av(n, 'md') + '<b>' + you(v, n) + '</b>' + (extra || '') + '</span>';
  function roleCard(v, role, name, cls) {
    return '<div class="sp-rc ' + role + (cls ? ' ' + cls : '') + '">' + img(ROLEART[role]) + '<span>' + v.roleNames[role] + '</span>' + (name ? '<b>' + esc(name) + '</b>' : '') + '</div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    sp.render = ctx.render;
    if (v.phase === 'over') return '<section class="pk-ph sp over">' + endHTML(v, false) + '</section>';
    const me = v.players.find(p => p.name === v.me);
    let h = '<section class="pk-ph sp st-' + v.stage + '">' + strip(v);
    if (!me) h += '<p class="pk-watch">👀 Bạn đang xem ván này</p>';
    else if (!v.meAlive) h += '<p class="sp-dead">Bạn đã bị loại · bạn là <b>' + v.roleNames[v.myRole] + '</b>. Cứ xem tiếp nhé!</p>';
    h += '<div class="sp-body">' + body(v) + '</div>';
    h += '<div class="pk-act">' + actions(v) + '</div>';
    return h + '</section>';
  }
  function body(v) {
    const me = v.players.find(p => p.name === v.me), st = v.stage;
    if (st === 'see') return (me ? secret(v, true) : '') + '<p class="sp-hint">Đừng cho ai thấy! Có người nhận từ hơi khác: đó là <b>gián điệp</b>' + (v.blank ? ', và một người không có từ (<b>Mũ Trắng</b>)' : '') + '.</p>' + seenRow(v);
    let h = me && v.meAlive ? secret(v, false) : '';
    if (st === 'desc') {
      const mine = v.speaker === v.me;
      h += '<div class="sp-now' + (mine ? ' me' : '') + '">' + K().av(v.speaker, 'xl') + '<p>' + (mine ? '<b>Tới lượt bạn!</b> Tả từ của bạn bằng một câu ngắn, nói to lên' : 'Đang tả: <b>' + esc(v.speaker) + '</b>') + '</p></div>' + orderRow(v);
    } else if (st === 'vote') h += voteGrid(v);
    else if (st === 'out' || st === 'guess') h += outHTML(v, false);
    return h;
  }
  function seenRow(v) { return '<div class="sp-seen">' + v.players.map(p => '<span class="' + (p.seen ? 'ok' : '') + '">' + K().av(p.name, 'xs') + '</span>').join('') + '</div>'; }
  function orderRow(v) {
    return '<ol class="sp-order">' + v.order.map((n, i) => { const p = v.players.find(q => q.name === n); return '<li class="' + (n === v.speaker ? 'now' : p && p.spoken ? 'done' : '') + '">' + K().av(n, 'sm') + '<small>' + (p && p.spoken ? '✓' : i + 1) + '</small></li>'; }).join('') + '</ol>';
  }
  function voteGrid(v) {
    const can = v.meAlive, list = v.players.filter(p => p.alive && p.name !== v.me);
    const sel = sp.sel !== null ? sp.sel : v.myVote;
    return '<p class="sp-vq">' + (v.revote ? 'Hoà phiếu! Bầu lại giữa <b>' + v.revote.map(esc).join('</b> và <b>') + '</b>' : 'Ai là gián điệp? Chạm vào một người') + '</p>' +
      '<div class="sp-vgrid n' + Math.min(list.length, 12) + '">' + list.map(p => { const off = v.revote && v.revote.indexOf(p.name) < 0;
        return '<button class="sp-vote' + (sel === p.name ? ' on' : '') + (off ? ' off' : '') + '"' + (can && !off ? ' data-act="sp-vote" data-n="' + esc(p.name) + '"' : ' disabled') + '>' + K().av(p.name, 'lg') + '<b>' + esc(p.name) + '</b>' + (p.voted ? '<i class="sp-vd">✓</i>' : '') + (sel === p.name ? '<em class="sp-pin">🎯</em>' : '') + '</button>'; }).join('') + '</div>' +
      '<p class="sp-vc">' + v.nVoted + '/' + v.nVoters + ' đã bầu</p>';
  }
  function outHTML(v, tv) {
    const o = v.out; if (!o) return '';
    if (!o.name) return '<div class="sp-out none"><p class="sp-big">' + (o.why === 'tie' ? 'Lại hoà phiếu' : 'Không ai bỏ phiếu') + '</p><p>Không ai bị loại. Vòng sau!</p></div>';
    const g = v.guess;
    const board = Object.keys(o.board || {}).sort((a, b) => o.board[b].length - o.board[a].length).map(t => '<span class="sp-bv">' + K().av(t, 'xs') + '<b>' + o.board[t].length + '</b></span>').join('');
    return '<div class="sp-out ' + o.role + (tv ? ' tv' : '') + '" style="--ago:-' + born('out' + v.round + o.name + (tv ? 't' : '')) + 'ms">' +
      '<div class="sp-flip"><div class="sp-fb">' + img('back') + '</div><div class="sp-ff">' + roleCard(v, o.role, null) + '</div></div>' +
      '<p class="sp-big">' + you(v, o.name) + (o.name === v.me ? ' là ' : ' là ') + '<b>' + v.roleNames[o.role] + '</b>' + (o.word ? ' · <q>' + esc(o.word) + '</q>' : '') + '</p>' +
      (board ? '<div class="sp-board">' + board + '</div>' : '') +
      (g && g.who === o.name ? (g.text == null ? (v.stage === 'guess' ? '<p class="sp-gq">🎩 Mũ Trắng đoán từ của Dân thường…</p>' : '<p class="sp-gq">🎩 Hết giờ, không đoán</p>') : '<p class="sp-gq">🎩 Đoán <q>' + esc(g.text) + '</q>: ' + (g.ok ? '<b>Đúng!</b>' : 'sai') + '</p>') : '') + '</div>';
  }
  function actions(v) {
    const A = K(), me = v.players.find(p => p.name === v.me);
    if (!me) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const bar = label => v.ms != null ? A.tbar(end, v.total, label) : '<div class="tbar"></div>';
    const left = '<button class="btn ghost" data-act="sp-board">🕵️ Bàn</button>';
    const row = right => '<div class="pk-btns cols2">' + left + right + '</div>';
    if (v.stage === 'see') {
      const done = v.players.find(p => p.name === v.me).seen, late = v.players.filter(p => !p.seen).length;
      return '<div class="pk-turn">' + bar('Hết giờ: bắt đầu tả') + row(done ? '<button class="btn ghost" disabled>Chờ ' + late + ' người</button>' : '<button class="btn timed" data-act="sp-seen">👀 Đã xem' + A.ring(end, v.total) + '</button>') + '</div>';
    }
    if (v.stage === 'desc') {
      if (v.speaker === v.me) return '<div class="pk-turn">' + bar('Hết giờ: sang người sau') + row('<button class="btn timed" data-act="sp-done">✓ Xong' + A.ring(end, v.total) + '</button>') + '</div>';
      return '<div class="pk-turn">' + bar('Lượt của ' + esc(v.speaker)) + row('<div class="pk-wait-row">' + A.av(v.speaker, 'sm') + '<b>' + esc(v.speaker) + '</b> đang tả</div>') + '</div>';
    }
    if (v.stage === 'vote') {
      if (!v.meAlive) return '<div class="pk-turn">' + bar('Hết giờ: đếm phiếu') + row('<div class="pk-wait-row">Mọi người đang bầu</div>') + '</div>';
      const sel = sp.sel !== null ? sp.sel : v.myVote;
      if (v.myVote !== undefined && sel === v.myVote) return '<div class="pk-turn">' + bar('Hết giờ: đếm phiếu') + row('<button class="btn ghost" data-act="sp-unvote">✓ Đã bầu ' + esc(v.myVote || 'trắng') + '<small>chạm người khác để đổi</small></button>') + '</div>';
      return '<div class="pk-turn">' + bar('Hết giờ: đếm phiếu') + row('<button class="btn' + (sel ? '' : ' ghost') + '" data-act="sp-cast"' + (sel ? '' : ' disabled') + '>' + (sel ? '🎯 Bầu ' + esc(sel) : 'Chọn một người') + '</button>') + '</div>';
    }
    if (v.stage === 'guess') {
      if (v.guess && v.guess.who === v.me) return '<div class="pk-turn">' + bar('Hết giờ: mất lượt đoán') + '<div class="sp-guess"><input id="sp-guess" maxlength="40" placeholder="Từ của Dân thường là…" autocomplete="off" value="' + esc(sp.guess) + '"><button class="btn" data-act="sp-guessgo">Đoán</button></div></div>';
      return '<div class="pk-turn">' + bar('Mũ Trắng đang đoán') + row('<div class="pk-wait-row">🎩 Chờ Mũ Trắng đoán</div>') + '</div>';
    }
    if (v.stage === 'out') {
      const done = v.ready.indexOf(v.me) >= 0, late = v.players.filter(p => v.ready.indexOf(p.name) < 0).map(p => esc(p.name));
      return '<div class="pk-turn">' + bar('Hết giờ: vòng sau tự bắt đầu') + row('<button class="btn timed' + (done ? ' ghost' : '') + '" data-act="sp-next"' + (done ? ' disabled' : '') + '>' +
        (done ? 'Chờ ' + (late.length <= 2 ? late.join(', ') : late.length + ' người') : '▶ Vòng sau') + A.ring(end, v.total) + '</button>') + '</div>';
    }
    return '';
  }

  /* ---------- modals ---------- */
  function phoneModal(v) {
    if (sp.board) return '<div class="modal-bg" data-act="sp-board"><div class="modal sp-modal"><div class="sp-mscroll"><h3>🕵️ Bàn chơi</h3>' + tableList(v) +
      (v.canEnd ? '<button class="btn ghost" data-act="sp-endgame">' + (sp.endAsk ? 'Chạm lần nữa để kết thúc' : 'Kết thúc ván') + '</button>' : '') + '</div><button class="btn ghost sp-close" data-act="sp-board">Đóng</button></div></div>';
    if (sp.guide) return '<div class="modal-bg" data-act="sp-guide"><div class="modal sp-modal"><div class="sp-mscroll"><h3>🕵️ Ai Là Gián Điệp</h3>' + rules() + '</div><button class="btn ghost sp-close" data-act="sp-guide">Đóng</button></div></div>';
    return '';
  }
  function tableList(v) {
    return '<p class="sp-meta">' + v.nSpy + ' gián điệp' + (v.blank ? ' · 1 Mũ Trắng' : '') + ' · ' + v.players.filter(p => p.alive).length + ' người còn lại</p><ul class="sp-list">' +
      v.players.map(p => '<li class="' + (p.alive ? '' : 'out ') + (p.name === v.me ? 'me' : '') + '">' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' + (p.alive ? '' : '<span class="sp-tag ' + p.role + '">' + v.roleNames[p.role] + '</span>') + '</li>').join('') + '</ul>';
  }
  function rules() {
    return '<div class="pk-rules sp-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Ai Là Gián Điệp</b>. 4–12 người. Ai cũng nhận một từ bí mật trên điện thoại. Đa số là <b>Dân thường</b>, cùng một từ (vd. <q>Phở</q>). <b>Gián điệp</b> (1 người; từ 7 người: 2) nhận một từ hơi khác (<q>Bún bò</q>). Không ai biết mình là ai!</p>' +
      '<p><b>Mũ Trắng</b> (tuỳ chọn, từ 6 người): không có từ, phải nghe rồi tả cho khéo.</p>' +
      '<p><b>Tả:</b> lần lượt, mỗi người nói to một câu ngắn về từ của mình. Rõ quá thì gián điệp đoán ra; mơ hồ quá thì bị nghi.</p>' +
      '<p><b>Bầu:</b> ai cũng tả xong thì mọi người bầu người bị nghi nhất. Nhiều phiếu nhất bị loại và bị lật vai. Hoà thì bầu lại giữa những người hoà; hoà nữa thì không ai bị loại.</p>' +
      '<p><b>Mũ Trắng</b> bị loại được đoán từ của Dân thường: đúng thì thắng một mình.</p>' +
      '<p><b>Thắng:</b> Dân thường thắng khi loại hết gián điệp và Mũ Trắng. Gián điệp (cùng Mũ Trắng) thắng khi chỉ còn một Dân thường.</p></div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="sp-tv over">' + bg() + endHTML(v, true) + '</main>';
    const st = v.stage, A = K();
    const clock = label => v.ms != null ? A.tbar((v.receivedAt || Date.now()) + v.ms, v.total, label) : '';
    let mid = '';
    if (st === 'see') mid = '<div class="sp-tmid"><div class="sp-tenv">' + img('back') + '</div><h2>Mọi người xem từ bí mật của mình</h2><p>' + v.nSpy + ' gián điệp' + (v.blank ? ' · 1 Mũ Trắng' : '') + ' đang trà trộn…</p>' + clock('Hết giờ: bắt đầu tả') + '</div>';
    else if (st === 'desc') mid = '<div class="sp-tmid"><div class="sp-tnow">' + K().av(v.speaker, 'xl') + '</div><h2>' + esc(v.speaker) + ' đang tả</h2><p>Một câu ngắn về từ của mình</p>' + clock('Lượt ' + (v.turn + 1) + '/' + v.order.length) + '</div>';
    else if (st === 'vote') mid = '<div class="sp-tmid"><h2>' + (v.revote ? 'Hoà phiếu! Bầu lại' : 'Bỏ phiếu!') + '</h2><p>' + (v.revote ? 'Chỉ giữa ' + v.revote.map(esc).join(' và ') : 'Ai là gián điệp?') + '</p><p class="sp-tvc">' + v.nVoted + ' / ' + v.nVoters + ' đã bầu</p>' + clock('Hết giờ: đếm phiếu') + '</div>';
    else mid = '<div class="sp-tmid">' + outHTML(v, true) + clock(st === 'guess' ? 'Mũ Trắng đoán' : 'Vòng sau') + '</div>';
    return '<main class="sp-tv st-' + st + '">' + bg() + '<div class="sp-thead"><span>' + (st === 'see' ? 'Nhận từ' : 'Vòng <b>' + v.round + '</b>') + '</span></div>' + ring(v) + mid + '</main>';
  }
  // the table: everyone on an ellipse; the speaker glows; the out are turned over
  function ring(v) {
    const n = v.players.length;
    return '<div class="sp-ring">' + v.players.map((p, i) => {
      const a = Math.PI / 2 + (i / n) * Math.PI * 2, se = (c, k) => Math.sign(c) * Math.pow(Math.abs(c), k), x = 50 + se(Math.cos(a), .55) * 45, y = 50 + se(Math.sin(a), .55) * 43; // a rounded rectangle: seats hug the edges, clear of the centre panel
      const cls = (p.name === v.speaker ? ' now' : '') + (!p.alive ? ' out' : '') + (v.stage === 'vote' && p.voted ? ' voted' : '') + (v.stage === 'see' && p.seen ? ' voted' : '') + (v.stage === 'desc' && p.spoken ? ' spoke' : '');
      return '<div class="sp-seat' + cls + '" style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%">' + (p.alive ? K().av(p.name, 'lg') : img(ROLEART[p.role] || 'back', 'sp-dead-art')) + '<b>' + esc(p.name) + '</b>' +
        (!p.alive ? '<small class="sp-tag ' + p.role + '">' + v.roleNames[p.role] + '</small>' : '') + '</div>';
    }).join('') + '</div>';
  }
  const bg = () => '<div class="sp-bg">' + img('bg') + '</div>';

  /* ---------- the end ---------- */
  function endHTML(v, tv) {
    const w = v.winner, art = w === 'civ' ? 'caught' : w === 'spy' ? 'escape' : 'blank';
    const title = w === 'civ' ? 'Dân thường thắng!' : w === 'spy' ? 'Gián điệp thắng!' : w === 'blank' ? 'Mũ Trắng thắng!' : 'Ván kết thúc';
    const sub = v.why === 'host' ? 'Chủ phòng kết thúc sớm' : w === 'civ' ? 'Đã tóm được hết gián điệp' : w === 'spy' ? 'Gián điệp trà trộn tới cùng' : w === 'blank' ? 'Mũ Trắng đoán trúng từ' : '';
    const mine = v.winners.indexOf(v.me) >= 0;
    const order = v.players.slice().sort((a, b) => ({ spy: 0, blank: 1, civ: 2 }[a.role] - { spy: 0, blank: 1, civ: 2 }[b.role]));
    return '<div class="sp-end' + (tv ? ' tv' : '') + ' w-' + w + '" style="--ago:-' + born('end' + v.game + (tv ? 't' : '')) + 'ms">' +
      '<div class="sp-endart">' + img(art) + '</div><div class="sp-endr"><h2 class="sp-stamp">' + title + '</h2><p class="sp-endsub">' + sub + '</p>' +
      (!tv && v.me && v.inGame ? '<p class="sp-mine ' + (mine ? 'won' : '') + '">' + (mine ? '🎉 Bạn thắng!' : 'Bạn thua rồi') + '</p>' : '') +
      (v.pair ? '<div class="sp-pair"><span class="civ"><small>Dân thường</small><b>' + esc(v.pair[0]) + '</b></span><span class="spy"><small>Gián điệp</small><b>' + esc(v.pair[1]) + '</b></span></div>' : '') +
      '<ul class="sp-final">' + order.map((p, i) => '<li class="' + p.role + (p.name === v.me ? ' me' : '') + (p.place === 1 ? ' win' : '') + '" style="--i:' + i + '">' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b><span class="sp-tag ' + p.role + '">' + v.roleNames[p.role] + '</span><em>' + (p.word ? esc(p.word) : 'không có từ') + '</em></li>').join('') + '</ul>' +
      (tv ? '' : '<div class="sp-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div>') + '</div></div>';
  }

  /* ---------- moments ---------- */
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), me = v.me, quiet = !tv && v.tvs;
    evs.forEach(e => {
      if (e.type === 'deal') { if (!quiet) A.sfx('deal', 0.6); }
      else if (e.type === 'round') { if (!quiet) A.sfx('turn', 0.5); if (!tv && e.speaker === me) { A.sfx('yourturn', 0.8); ctx && ctx.buzz && ctx.buzz([60, 40, 60]); } }
      else if (e.type === 'speaker') { if (!tv && e.who === me) { A.sfx('yourturn', 0.8); ctx && ctx.buzz && ctx.buzz([60, 40, 60]); } else if (!quiet) A.sfx('blip', 0.5); }
      else if (e.type === 'spoke') { if (e.skipped && (tv || !quiet)) A.toast('⏰ ' + esc(e.who) + ' hết giờ'); }
      else if (e.type === 'vote') { if (!quiet) A.sfx('gong', 0.5); if (!tv && ctx && ctx.buzz) ctx.buzz([40]); }
      else if (e.type === 'voted') { if (tv) A.sfx('tick', 0.6); }
      else if (e.type === 'tie') { if (!quiet) A.sfx('shout', 0.5); }
      else if (e.type === 'out') {
        if (!e.name) { if (!quiet) A.sfx('skip', 0.5); return; }
        if (!quiet) { A.sfx('thump', 0.6); setTimeout(() => A.sfx('flip', 0.7), 700); }
        setTimeout(() => {
          if (e.role === 'spy') { if (!quiet || e.name === me) A.sfx(e.name === me ? 'skip' : 'win', 0.7); if (tv) CT && CT.confetti(40); }
          else if (e.role === 'blank') { if (!quiet) A.sfx('ghost', 0.5); }
          else { if (!quiet) A.sfx('blocked', 0.5); }
          if (!tv && e.name === me && ctx && ctx.buzz) ctx.buzz([80, 40, 80]);
        }, 1300);
      } else if (e.type === 'guess') { if (!quiet) A.sfx(e.ok ? 'wild' : 'nope', 0.6); }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(me) >= 0;
        if (tv || !quiet || won) { A.sfx(e.winner === 'spy' ? 'honk' : 'win', 0.8); }
        if (tv || won) setTimeout(() => CT && CT.confetti(won || tv ? 110 : 30), 400);
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'sp-guide') { sp.guide = !sp.guide; ctx.render(); return; }
    if (a === 'sp-board') { sp.board = !sp.board; sp.endAsk = 0; ctx.render(); return; }
    if (a === 'sp-endgame') { if (!sp.endAsk) { sp.endAsk = 1; ctx.render(); setTimeout(() => { sp.endAsk = 0; ctx.render(); }, 4000); } else { sp.board = false; ctx.send({ type: 'endgame' }); } return; }
    if (a === 'sp-peek') { if (!holding) { sp.peek = !sp.peek; ctx.render(); } return; } // desktop: a click toggles; phones hold (below)
    if (!v || v.phase !== 'play') return;
    if (a === 'sp-seen') { sp.peek = false; K().sfx('flip', 0.4); ctx.send({ type: 'seen' }); return; }
    if (a === 'sp-next') { K().sfx('knock', 0.4); ctx.send({ type: 'next' }); return; }
    if (a === 'sp-done') { K().sfx('knock', 0.5); ctx.send({ type: 'done' }); return; }
    if (a === 'sp-vote') { sp.sel = el.dataset.n; K().sfx('flip', 0.4); if (v.myVote !== undefined) { K().sfx('chip', 0.6); ctx.send({ type: 'vote', target: sp.sel }); sp.sel = null; } else ctx.render(); return; }
    if (a === 'sp-cast' && sp.sel) { K().sfx('chip', 0.6); ctx.send({ type: 'vote', target: sp.sel }); sp.sel = null; return; }
    if (a === 'sp-unvote') { return; }
    if (a === 'sp-guessgo') { const inp = document.getElementById('sp-guess'), t = inp ? inp.value : sp.guess; if (!t.trim()) { K().toast('Gõ từ bạn đoán'); return; } ctx.send({ type: 'guess', text: t }); }
  }
  // hold the envelope to read your word (let go and it closes)
  let holding = false;
  const down = e => { const t = e.target.closest && e.target.closest('.sp-secret'); if (!t) return; holding = true; sp.peek = true; sp.render && sp.render(); };
  const up = () => { if (!holding) return; setTimeout(() => { holding = false; }, 50); sp.peek = false; sp.render && sp.render(); };
  document.addEventListener('touchstart', down, { passive: true }); document.addEventListener('touchend', up); document.addEventListener('touchcancel', up);
  document.addEventListener('input', e => { if (e.target && e.target.id === 'sp-guess') sp.guess = e.target.value; });

  window.SpyUI = {
    phone, tvHTML, onAct, phoneModal,
    onEvents: (evs, v, ctx, first) => { if (v.stage !== 'vote') sp.sel = null; events(evs, v, ctx, first, false); },
    tvEvents: (evs, v, first) => { const L0 = sp.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); sp.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML: (v, attr) => { const o = v.spOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o); return '<div class="pk-opts">' + R('spies', 'Gián điệp', [[0, 'Tự động'], [1, '1'], [2, '2']]) + R('blank', 'Mũ Trắng', [[0, 'Không'], [1, 'Có (6+)']]) + R('descSec', 'Giờ tả', [[15, '15s'], [20, '20s'], [30, '30s']]) + R('voteSec', 'Giờ bầu', [[30, '30s'], [45, '45s'], [60, '60s']]) + '</div>'; },
    rulesHTML: rules
  };
})();
