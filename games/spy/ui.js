/* Ai Là Gián Điệp: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   Phone: your secret word (hold the envelope to read it, any time), then the round: who is describing (you: Xong), the
   vote (tap a face), the one put out turned over (role only, never the word), the last guess, the end with every word.
   The table (everyone, in speaking order: 🎙️ on the speaker, ✓ on who has spoken, ✗ on who is out) is the phone's main
   view; there is no separate Bàn screen. Big screen: the rainy
   Saigon café; everyone at the table as a ring of cards, the speaker lit, the votes flying in, the reveal card.
   The shell routes data-act="sp-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const ART = 'art/spy/', AV = '?v=1';
  const img = (n, cls, extra) => '<img class="' + (cls || '') + '" src="' + ART + n + '.webp' + AV + '" alt=""' + (extra || '') + ' draggable="false">';
  const sp = { peek: false, guide: false, endAsk: 0, sel: null, born: {}, seen: 0, guess: '' };
  const born = key => { const t = sp.born[key] || (sp.born[key] = Date.now()); return Date.now() - t; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const you = (v, n) => (n === v.me ? 'Bạn' : esc(n));
  const ROLEART = { civ: 'civ', spy: 'spy', blank: 'blank' };
  const STEPS = [['desc', 'Tả'], ['vote', 'Bầu'], ['out', 'Lật']];
  const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="#2a1d05"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7" fill="none" stroke="#2a1d05" stroke-width="2.2" stroke-linecap="round"/></svg>'; // the speaker's badge
  const packIcon = id => { const W = window.SpyWords, k = W && W.byId[id]; return k ? k.icon : '🎲'; };
  // the red X over someone put out: two hand-drawn strokes (drawn once, when they go out)
  const xMark = cls => '<svg class="sp-x' + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 100" aria-hidden="true"><path d="M18 20 L82 84"/><path d="M83 18 L17 82"/></svg>';
  // "Đã bầu", stamped once on a seat (the stamp remembers when it first landed, so a re-render never replays it)
  function votedStamp(v, name, tv) { const ago = born('vs' + v.round + (v.revote ? 'r' : '') + name + (tv ? 't' : '')); return '<i class="sp-stampv' + (tv ? ' tv' : '') + '" style="animation-delay:-' + ago + 'ms">Đã bầu</i>'; }

  /* ---------- pieces ---------- */
  function strip(v) {
    const st = v.stage === 'guess' ? 'out' : v.stage;
    return '<div class="sp-strip"><span class="sp-round">' + (v.stage === 'see' ? 'Nhận từ' : 'Vòng <b>' + v.round + '</b>') + '</span>' +
      (v.stage !== 'see' ? '<span class="sp-steps">' + STEPS.map(x => '<i class="' + (x[0] === st ? 'on' : '') + '">' + x[1] + '</i>').join('') + '</span>' : '') +
      (v.theme ? '<span class="sp-theme">' + packIcon(v.pack) + ' ' + esc(v.theme) + '</span>' : '') + '<button class="pk-guide-btn" data-act="sp-guide">Luật</button></div>';
  }
  // your word: the sealed envelope; hold it (or tap on desktop) to read
  function secret(v, big) {
    const word = v.iAmBlank ? '<b class="sp-w blank">Mũ Trắng</b><small>Bạn không có từ. Nghe mọi người rồi tả cho khớp!</small>' : (v.know ? '<em class="sp-iam ' + (v.iAmSpy ? 'spy' : 'civ') + '">' + (v.iAmSpy ? 'Bạn là gián điệp!' : 'Bạn là Dân thường') + '</em>' : '') + (v.hint ? '<small>Từ của mọi người thuộc chủ đề</small><b class="sp-w">' + esc(v.hint) + '</b><small>Bạn không biết từ. Nghe rồi tả cho khớp!</small>' : '<small>Từ của bạn</small><b class="sp-w">' + esc(v.myWord || '') + '</b>');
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
    if (st === 'see') return (me ? secret(v, true) : '') + '<p class="sp-hint">Đừng cho ai thấy! ' + (v.topicOnly ? '<b>Gián điệp</b> không có từ, chỉ biết chủ đề' : v.know ? 'Gián điệp nhận từ hơi khác, và biết mình là <b>gián điệp</b>' : 'Có người nhận từ hơi khác mà không biết: đó là <b>gián điệp</b>') + (v.blank ? (v.topicOnly ? ', và <b>Mũ Trắng</b> cũng không có từ' : ', và một người không có từ (<b>Mũ Trắng</b>)') : '') + '.</p>' + seenRow(v);
    let h = me && v.meAlive ? secret(v, false) : '';
    if (st === 'desc') {
      const mine = v.speaker === v.me;
      h += '<p class="sp-head' + (mine ? ' me' : '') + '">' + (mine ? '🎙️ <b>Tới lượt bạn!</b> Tả từ của bạn bằng một câu ngắn' : '🎙️ <b>' + esc(v.speaker) + '</b> đang tả · ' + v.players.filter(p => p.spoken).length + '/' + v.order.length + ' đã tả') + '</p>' + table(v);
    } else if (st === 'vote') h += voteGrid(v);
    else if (st === 'out' || st === 'guess') h += outHTML(v, false);
    return h;
  }
  function seenRow(v) { return '<div class="sp-seen">' + v.players.map(p => '<span class="' + (p.seen ? 'ok' : '') + '">' + K().av(p.name, 'xs') + '</span>').join('') + '</div>'; }
  // the table: everyone alive in this round's speaking order, then who is out (with the X and their role)
  function table(v) {
    const outs = v.players.filter(p => !p.alive), list = v.order.map(n => v.players.find(p => p.name === n)).filter(Boolean).concat(outs);
    return '<ol class="sp-table n' + Math.min(list.length, 12) + '">' + list.map(p => {
      const i = v.order.indexOf(p.name), now = p.name === v.speaker, done = p.alive && p.spoken;
      const st = !p.alive ? '<span class="sp-tag ' + p.role + '">' + v.roleNames[p.role] + '</span>' : now ? '<span class="sp-st now">Đang tả</span>' : done ? '<span class="sp-st done">✓ Đã tả</span>' : '<span class="sp-st">Thứ ' + (i + 1) + '</span>';
      return '<li data-key="t-' + esc(p.name) + '" class="sp-seatp' + (now ? ' now' : '') + (done ? ' done' : '') + (!p.alive ? ' out' : '') + (p.name === v.me ? ' me' : '') + '">' +
        '<span class="sp-avw">' + K().av(p.name, 'md') + (now ? '<i class="sp-mic">' + MIC + '</i>' : done ? '<i class="sp-ok">✓</i>' : '') + (!p.alive ? xMark() : '') + '</span><b>' + you(v, p.name) + '</b>' + st + '</li>';
    }).join('') + '</ol>';
  }
  function voteGrid(v) {
    const can = v.meAlive, list = v.players.filter(p => p.alive && p.name !== v.me);
    const sel = sp.sel !== null ? sp.sel : v.myVote;
    return '<p class="sp-vq">' + (v.revote ? 'Hoà phiếu! Bầu lại giữa <b>' + v.revote.map(esc).join('</b> và <b>') + '</b>' : 'Ai là gián điệp? Chạm vào một người') + '</p>' +
      '<div class="sp-vgrid n' + Math.min(list.length, 12) + '">' + list.map(p => { const off = v.revote && v.revote.indexOf(p.name) < 0;
        return '<button data-key="v-' + esc(p.name) + '" class="sp-vote' + (sel === p.name ? ' on' : '') + (off ? ' off' : '') + '"' + (can && !off ? ' data-act="sp-vote" data-n="' + esc(p.name) + '"' : ' disabled') + '>' + K().av(p.name, 'lg') + '<b>' + esc(p.name) + '</b>' + (p.voted ? votedStamp(v, p.name) : '') + (sel === p.name ? '<em class="sp-pin">🎯</em>' : '') + '</button>'; }).join('') +
        v.players.filter(p => !p.alive).map(p => '<div data-key="vo-' + esc(p.name) + '" class="sp-vote gone"><span class="sp-avw">' + K().av(p.name, 'lg') + xMark() + '</span><b>' + esc(p.name) + '</b><span class="sp-tag ' + p.role + '">' + v.roleNames[p.role] + '</span></div>').join('') + '</div>' +
      '<p class="sp-vc">' + v.nVoted + '/' + v.nVoters + ' đã bầu</p>';
  }
  function outHTML(v, tv) {
    const o = v.out; if (!o) return '';
    if (!o.name) return '<div class="sp-out none"><p class="sp-big">' + (o.why === 'tie' ? 'Lại hoà phiếu' : 'Không ai bỏ phiếu') + '</p><p>Không ai bị loại. Vòng sau!</p></div>';
    const g = v.guess, gIcon = o.role === 'spy' ? '🕵️' : '🎩';
    const board = Object.keys(o.board || {}).sort((a, b) => o.board[b].length - o.board[a].length).map(t => '<span class="sp-bv">' + K().av(t, 'xs') + '<b>' + o.board[t].length + '</b></span>').join('');
    return '<div class="sp-out ' + o.role + (tv ? ' tv' : '') + '" style="--ago:-' + born('out' + v.round + o.name + (tv ? 't' : '')) + 'ms">' +
      '<div class="sp-flip"><div class="sp-fb">' + img('back') + '</div><div class="sp-ff">' + roleCard(v, o.role, null) + '</div><i class="sp-stamp-out">' + (o.role === 'civ' ? 'Oan rồi!' : 'Bắt được!') + '</i></div>' +
      '<p class="sp-big">' + you(v, o.name) + ' là <b>' + v.roleNames[o.role] + '</b></p>' +
      (board ? '<div class="sp-board">' + board + '</div>' : '') +
      (g && g.who === o.name ? (g.text == null ? (v.stage === 'guess' ? '<p class="sp-gq">' + gIcon + ' ' + (o.name === v.me ? 'Cơ hội cuối: đoán từ của Dân thường!' : you(v, o.name) + ' được đoán từ của Dân thường…') + '</p>' : '<p class="sp-gq">' + gIcon + ' Hết giờ, không đoán</p>') : '<p class="sp-gq">' + gIcon + ' Đoán <q>' + esc(g.text) + '</q>: ' + (g.ok ? '<b>Đúng!</b>' : '<b class="no">Sai!</b>') + '</p>') : '') + '</div>';
  }
  function actions(v) {
    const A = K(), me = v.players.find(p => p.name === v.me);
    if (!me) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const bar = label => v.ms != null ? A.tbar(end, v.total, label) : ''; // no clock (the default): no bar at all
    const row = one => '<div class="pk-btns">' + one + '</div>'; // the table is on screen already: one wide button
    const say = t => '<p class="pk-status"><i></i>' + t + '</p>'; // status: plain text, never a button
    if (v.stage === 'see') {
      const done = v.players.find(p => p.name === v.me).seen, late = v.players.filter(p => !p.seen).length;
      return '<div class="pk-turn">' + bar('Hết giờ: bắt đầu tả') + (done ? say('Chờ ' + late + ' người xem từ') : row('<button class="btn timed" data-act="sp-seen">👀 Đã xem' + '</button>')) + '</div>';
    }
    if (v.stage === 'desc') {
      if (v.speaker === v.me) return '<div class="pk-turn">' + bar('Hết giờ: sang người sau') + row('<button class="btn timed" data-act="sp-done">✓ Xong' + '</button>') + '</div>';
      return '<div class="pk-turn">' + bar('Lượt của ' + esc(v.speaker)) + say(A.av(v.speaker, 'sm') + '<b>' + esc(v.speaker) + '</b> đang tả') + '</div>';
    }
    if (v.stage === 'vote') {
      if (!v.meAlive) return '<div class="pk-turn">' + bar('Hết giờ: đếm phiếu') + say('Mọi người đang bầu') + '</div>';
      const sel = sp.sel !== null ? sp.sel : v.myVote;
      // voted: a status line, not a button (tap another face to change); nothing picked yet: say so, no dead button
      if (v.myVote !== undefined && sel === v.myVote) return '<div class="pk-turn">' + bar('Hết giờ: đếm phiếu') + '<p class="pk-status"><i></i>✓ Đã bầu ' + esc(v.myVote || 'trắng') + ' · chạm người khác để đổi</p></div>';
      if (!sel) return '<div class="pk-turn">' + bar('Hết giờ: đếm phiếu') + '<p class="pk-status"><i></i>Chạm vào một người để bầu</p></div>';
      return '<div class="pk-turn">' + bar('Hết giờ: đếm phiếu') + row('<button class="btn" data-act="sp-cast">🎯 Bầu ' + esc(sel) + '</button>') + '</div>';
    }
    if (v.stage === 'guess') {
      if (v.guess && v.guess.who === v.me) return '<div class="pk-turn">' + bar('Hết giờ: mất lượt đoán') + '<div class="sp-guess"><input id="sp-guess" maxlength="40" placeholder="Từ của Dân thường là…" autocomplete="off" value="' + esc(sp.guess) + '"><button class="btn" data-act="sp-guessgo">Đoán</button></div></div>';
      return '<div class="pk-turn">' + bar('Đang đoán') + say(A.av(v.guess ? v.guess.who : '', 'sm') + '<b>' + esc(v.guess ? v.guess.who : '') + '</b> đang đoán từ') + '</div>';
    }
    if (v.stage === 'out') {
      const done = v.ready.indexOf(v.me) >= 0, late = v.players.filter(p => v.ready.indexOf(p.name) < 0).map(p => esc(p.name));
      return '<div class="pk-turn">' + bar(v.last ? '' : 'Hết giờ: vòng sau tự bắt đầu') + (done ? say('Chờ ' + (late.length <= 2 ? late.join(', ') : late.length + ' người')) : row('<button class="btn timed" data-act="sp-next">' + (v.last ? 'Xem kết quả' : '▶ Vòng sau') + '</button>')) + '</div>';
    }
    return '';
  }

  // the word pack: the most important setting, so it comes first, as tiles
  function packs(cur, attr) {
    const W = window.SpyWords; if (!W) return '';
    const tile = (id, icon, name) => '<button class="sp-pack' + (cur === id ? ' on' : '') + '" ' + attr + '="gopts" data-arg="pack|' + id + '"><i>' + icon + '</i><b>' + name + '</b></button>';
    return '<div class="sp-packs"><span>Chủ đề</span><div class="sp-pgrid">' + tile('all', '🎲', 'Trộn (bí mật)') + W.PACKS.map(k => tile(k.id, k.icon, k.name)).join('') + '</div></div>';
  }

  /* ---------- modals ---------- */
  function phoneModal(v) {
    if (sp.guide) return '<div class="modal-bg" data-act="sp-guide"><div class="modal sp-modal"><div class="sp-mscroll"><h3>🕵️ Ai Là Gián Điệp</h3>' + rules() +
      (v.canEnd && v.phase === 'play' ? '<button class="btn ghost sp-endbtn" data-act="sp-endgame">' + (sp.endAsk ? 'Chạm lần nữa để kết thúc' : 'Kết thúc ván (chủ phòng)') + '</button>' : '') + '</div><button class="btn ghost sp-close" data-act="sp-guide">Đóng</button></div></div>';
    return '';
  }
  function rules() {
    return '<div class="pk-rules sp-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Ai Là Gián Điệp</b>. 4–12 người. <b>Dân thường</b> cùng nhận một từ bí mật (vd. <q>Phở</q>). <b>Gián điệp</b> (1 người; từ 7 người: 2) chỉ được biết chủ đề (<q>Đồ ăn</q>) và phải giả vờ. Chủ phòng có thể đổi: gián điệp nhận một từ gần giống (<q>Bún bò</q>).</p>' +
      '<p><b>Mũ Trắng</b> (tuỳ chọn, từ 6 người): không có từ. Vòng đầu tả ở nửa sau để còn nghe trước.</p>' +
      '<p><b>Tả:</b> lần lượt, mỗi người nói to một câu ngắn về từ của mình. Rõ quá thì gián điệp đoán ra; mơ hồ quá thì bị nghi. Gián điệp chỉ biết chủ đề thì không phải mở màn vòng đầu.</p>' +
      '<p><b>Chủ đề:</b> chủ phòng chọn một chủ đề (Con vật, Đồ ăn…). Cả bàn biết chủ đề. <q>Trộn</q> thì chỉ gián điệp được cho biết.</p>' +
      '<p><b>Bầu:</b> ai cũng tả xong thì mọi người bầu người bị nghi nhất. Nhiều phiếu nhất bị loại và bị lật <b>vai</b>, không lật từ: cả ván dùng một từ. Hoà thì bầu lại giữa những người hoà; hoà nữa thì không ai bị loại.</p>' +
      '<p><b>Cơ hội cuối:</b> gián điệp bị bắt được đoán từ của Dân thường (chủ phòng có thể tắt): đúng thì phe gián điệp thắng luôn. Mũ Trắng bị loại cũng được đoán: đúng thì thắng một mình.</p>' +
      '<p><b>Thắng:</b> Dân thường thắng khi loại hết gián điệp và Mũ Trắng. Gián điệp (cùng Mũ Trắng) thắng khi chỉ còn một Dân thường.</p></div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="sp-tv over">' + bg() + endHTML(v, true) + '</main>';
    const st = v.stage, A = K();
    const clock = label => v.ms != null ? A.tbar((v.receivedAt || Date.now()) + v.ms, v.total, label) : '';
    let mid = '';
    if (st === 'see') mid = '<div class="sp-tmid"><div class="sp-tenv">' + img('back') + '</div><h2>Mọi người xem từ bí mật của mình</h2><p>' + v.nSpy + ' gián điệp' + (v.blank ? ' · 1 Mũ Trắng' : '') + ' đang trà trộn…</p>' + clock('Hết giờ: bắt đầu tả') + '</div>';
    else if (st === 'desc') mid = '<div class="sp-tmid"><div class="sp-tnow"><span class="sp-avw">' + K().av(v.speaker, 'xl') + '<i class="sp-mic big">' + MIC + '</i></span></div><h2>' + esc(v.speaker) + ' đang tả</h2><p>Một câu ngắn về từ của mình</p>' + clock('Lượt ' + (v.turn + 1) + '/' + v.order.length) + '</div>';
    else if (st === 'vote') mid = '<div class="sp-tmid"><h2>' + (v.revote ? 'Hoà phiếu! Bầu lại' : 'Bỏ phiếu!') + '</h2><p>' + (v.revote ? 'Chỉ giữa ' + v.revote.map(esc).join(' và ') : 'Ai là gián điệp?') + '</p><p class="sp-tvc">' + v.nVoted + ' / ' + v.nVoters + ' đã bầu</p>' + clock('Hết giờ: đếm phiếu') + '</div>';
    else mid = '<div class="sp-tmid">' + outHTML(v, true) + clock(st === 'guess' ? 'Đang đoán từ' : 'Vòng sau') + '</div>';
    return '<main class="sp-tv st-' + st + '">' + bg() + '<div class="sp-thead"><span>' + (st === 'see' ? 'Nhận từ' : 'Vòng <b>' + v.round + '</b>') + '</span>' + (v.theme ? '<span class="sp-ttheme">' + packIcon(v.pack) + ' ' + esc(v.theme) + '</span>' : '') + '</div>' + ring(v) + mid + '</main>';
  }
  // the table: everyone on a rounded rectangle; 🎙️ on the speaker, ✓ on who has spoken, "Đã bầu" stamps in the vote;
  // after the vote an arrow flies from every voter to their pick, and the one put out gets the red X
  const seatXY = (i, n) => { const a = Math.PI / 2 + (i / n) * Math.PI * 2, se = (c, k) => Math.sign(c) * Math.pow(Math.abs(c), k); return { x: 50 + se(Math.cos(a), .55) * 45, y: 50 + se(Math.sin(a), .55) * 43 }; };
  function ring(v) {
    const n = v.players.length, o = (v.stage === 'out' || v.stage === 'guess') && v.out ? v.out : null, cnt = {};
    if (o && o.board) Object.keys(o.board).forEach(t => { cnt[t] = o.board[t].length; });
    const ago = o ? born('arr' + v.round + (o.name || '-')) : 0;
    return '<div class="sp-ring">' + (o ? arrows(v, o, ago) : '') + v.players.map((p, i) => {
      const q = seatXY(i, n), isOut = o && o.name === p.name;
      const cls = (p.name === v.speaker ? ' now' : '') + (!p.alive ? ' out' : '') + (isOut ? ' justout' : '') + (v.stage === 'see' && p.seen ? ' voted' : '') + (v.stage === 'desc' && p.spoken ? ' spoke' : '');
      const badge = p.name === v.speaker ? '<i class="sp-mic">' + MIC + '</i>' : v.stage === 'desc' && p.spoken && p.alive ? '<i class="sp-ok">✓</i>' : '';
      const face = p.alive ? K().av(p.name, 'lg') : img(ROLEART[p.role] || 'back', 'sp-dead-art');
      return '<div data-key="s-' + esc(p.name) + '" class="sp-seat' + cls + '" style="left:' + q.x.toFixed(1) + '%;top:' + q.y.toFixed(1) + '%">' +
        (cnt[p.name] ? '<em class="sp-vcnt" style="animation-delay:' + (1300 - ago) + 'ms">' + cnt[p.name] + '</em>' : '') +
        '<span class="sp-avw">' + face + badge + (!p.alive ? xMark(isOut ? 'late' : '') : '') + '</span>' +
        (v.stage === 'vote' && p.alive && p.voted ? votedStamp(v, p.name, true) : '') + '<b>' + esc(p.name) + '</b>' +
        (!p.alive ? '<small class="sp-tag ' + p.role + '">' + v.roleNames[p.role] + '</small>' : '') + '</div>';
    }).join('') + '</div>';
  }
  // one tapered gold arrow per vote (the Ma Sói ribbon), drawn in a 184x100 box = the ring's shape on a 16:9 screen
  function arrows(v, o, ago) {
    const idx = nm => v.players.findIndex(p => p.name === nm), n = v.players.length, X = x => x * 1.84, list = [];
    Object.keys(o.board || {}).forEach(t => o.board[t].forEach(a => { if (idx(a) >= 0 && idx(t) >= 0) list.push([a, t]); }));
    return '<svg class="sp-vlines" viewBox="0 0 184 100" preserveAspectRatio="none">' + list.map(([a, t], k) => {
      const p = seatXY(idx(a), n), q = seatXY(idx(t), n), x1 = X(p.x), y1 = p.y, x2 = X(q.x), y2 = q.y;
      const L0 = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / L0, ny = (x2 - x1) / L0;
      const cx = (x1 + x2) / 2 + (92 - (x1 + x2) / 2) * 0.3 + nx * 7, cy = (y1 + y2) / 2 + (50 - (y1 + y2) / 2) * 0.3 + ny * 7;
      const ux = (x2 - x1) / L0, uy = (y2 - y1) / L0, sx = x1 + ux * 6, sy = y1 + uy * 6;
      const tl = Math.hypot(x2 - cx, y2 - cy) || 1, ex = x2 - (x2 - cx) / tl * 10, ey = y2 - (y2 - cy) / tl * 10;
      const pt = u => ({ x: (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * cx + u * u * ex, y: (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cy + u * u * ey });
      const tan = u => { const dx = 2 * (1 - u) * (cx - sx) + 2 * u * (ex - cx), dy = 2 * (1 - u) * (cy - sy) + 2 * u * (ey - cy), l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l }; };
      const N = 18, side = [[], []];
      for (let j = 0; j <= N; j++) { const u = j / N, c = pt(u), tt = tan(u), hw = 0.28 + 0.42 * u; side[0].push([c.x - tt.y * hw, c.y + tt.x * hw]); side[1].push([c.x + tt.y * hw, c.y - tt.x * hw]); }
      const te = tan(1), HW = 2.1, HL = 3.6, nk = { x: ex - te.x * 0.4, y: ey - te.y * 0.4 }, f = z => z[0].toFixed(2) + ' ' + z[1].toFixed(2);
      const outline = 'M' + side[0].map(f).join('L') + 'L' + f([nk.x - te.y * HW, nk.y + te.x * HW]) + 'L' + f([ex + te.x * HL, ey + te.y * HL]) + 'L' + f([nk.x + te.y * HW, nk.y - te.x * HW]) + 'L' + side[1].slice().reverse().map(f).join('L') + 'Z';
      const reveal = 'M' + f([sx, sy]) + 'Q' + f([cx, cy]) + ' ' + f([ex + te.x * HL, ey + te.y * HL]), mid = 'spv' + k;
      return '<g class="sp-varr" style="--d:' + (k * 160 - ago) + 'ms"><mask id="' + mid + '" maskUnits="userSpaceOnUse" x="0" y="0" width="184" height="100"><path class="grow" pathLength="100" d="' + reveal + '"/></mask><path class="arrow" d="' + outline + '" mask="url(#' + mid + ')"/></g>';
    }).join('') + '</svg>';
  }
  const bg = () => '<div class="sp-bg">' + img('bg') + '</div>';

  /* ---------- the end ---------- */
  function endHTML(v, tv) {
    const w = v.winner, art = w === 'civ' ? 'caught' : w === 'spy' ? 'escape' : 'blank';
    const title = w === 'civ' ? 'Dân thường thắng!' : w === 'spy' ? 'Gián điệp thắng!' : w === 'blank' ? 'Mũ Trắng thắng!' : 'Ván kết thúc';
    const sub = v.why === 'host' ? 'Chủ phòng kết thúc sớm' : w === 'civ' ? 'Đã tóm được hết gián điệp' : w === 'spy' ? (v.why === 'guess' ? 'Gián điệp bị bắt nhưng đoán trúng từ!' : 'Gián điệp trà trộn tới cùng') : w === 'blank' ? 'Mũ Trắng đoán trúng từ' : '';
    const mine = v.winners.indexOf(v.me) >= 0;
    const order = v.players.slice().sort((a, b) => ({ spy: 0, blank: 1, civ: 2 }[a.role] - { spy: 0, blank: 1, civ: 2 }[b.role]));
    return '<div class="sp-end' + (tv ? ' tv' : '') + ' w-' + w + '" style="--ago:-' + born('end' + v.game + (tv ? 't' : '')) + 'ms">' +
      '<div class="sp-endart">' + img(art) + '</div><div class="sp-endr"><h2 class="sp-stamp">' + title + '</h2><p class="sp-endsub">' + sub + '</p>' +
      (!tv && v.me && v.inGame ? '<p class="sp-mine ' + (mine ? 'won' : '') + '">' + (mine ? '🎉 Bạn thắng!' : 'Bạn thua rồi') + '</p>' : '') +
      (v.pair ? '<div class="sp-pair"><span class="civ"><small>Dân thường</small><b>' + esc(v.pair[0]) + '</b></span><span class="spy"><small>Gián điệp</small><b>' + (v.topicOnly ? 'Chủ đề: ' + esc(v.theme || '') : esc(v.pair[1])) + '</b></span></div>' : '') +
      '<ul class="sp-final">' + order.map((p, i) => '<li class="' + p.role + (p.name === v.me ? ' me' : '') + (p.place === 1 ? ' win' : '') + '" style="--i:' + i + '">' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b><span class="sp-tag ' + p.role + '">' + v.roleNames[p.role] + '</span><em>' + (p.word ? esc(p.word) : p.role === 'spy' && v.theme ? 'chủ đề ' + esc(v.theme) : 'không có từ') + '</em></li>').join('') + '</ul>' +
      (tv ? '' : '<div class="sp-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div>') + '</div></div>';
  }

  /* ---------- moments ---------- */
  // effects that play once, on their own trigger: an overlay that removes itself, and a Web Animations shake (no class
  // on a rendered element, so a re-render can never replay or cut it)
  function flash(kind, delay) {
    setTimeout(() => {
      const f = document.createElement('div'); f.className = 'sp-flash ' + kind; document.body.appendChild(f); setTimeout(() => f.remove(), 1400);
      const el = document.querySelector('.sp-tv, .pk-ph.sp .sp-body'); if (el && el.animate) el.animate([{ transform: 'none' }, { transform: 'translate(-10px, 4px) rotate(-.6deg)' }, { transform: 'translate(9px, -5px) rotate(.5deg)' }, { transform: 'translate(-6px, 3px)' }, { transform: 'translate(4px, -2px)' }, { transform: 'none' }], { duration: kind === 'civ' ? 380 : 560, easing: 'ease-out' });
    }, delay || 0);
  }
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
        flash(e.role, 1150);
        setTimeout(() => {
          if (e.role === 'spy') { if (!quiet || e.name === me) A.sfx(e.name === me ? 'skip' : 'win', 0.7); if (tv) CT && CT.confetti(40); }
          else if (e.role === 'blank') { if (!quiet) A.sfx('ghost', 0.5); }
          else { if (!quiet) A.sfx('blocked', 0.5); }
          if (!tv && e.name === me && ctx && ctx.buzz) ctx.buzz([80, 40, 80]);
        }, 1300);
      } else if (e.type === 'guess') { if (!quiet) A.sfx(e.ok ? 'wild' : 'nope', 0.6); if (e.ok) flash('spy', 0); }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(me) >= 0;
        if (tv || !quiet || won) { A.sfx(e.winner === 'spy' ? 'honk' : 'win', 0.8); }
        flash('win', 250);
        if (tv || won) { setTimeout(() => CT && CT.confetti(won || tv ? 120 : 30), 400); setTimeout(() => CT && CT.confetti(tv ? 90 : 50), 1300); }
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'sp-guide') { sp.guide = !sp.guide; ctx.render(); return; }
    if (a === 'sp-endgame') { if (!sp.endAsk) { sp.endAsk = 1; ctx.render(); setTimeout(() => { sp.endAsk = 0; ctx.render(); }, 4000); } else { sp.guide = false; ctx.send({ type: 'endgame' }); } return; }
    if (a === 'sp-peek') { if (!holding) { sp.peek = !sp.peek; ctx.render(); } return; } // desktop: a click toggles; phones hold (below)
    if (!v || v.phase !== 'play') return;
    if (a === 'sp-seen') { sp.peek = false; K().sfx('flip', 0.4); ctx.send({ type: 'seen' }); return; }
    if (a === 'sp-next') { K().sfx('knock', 0.4); ctx.send({ type: 'next' }); return; }
    if (a === 'sp-done') { K().sfx('knock', 0.5); ctx.send({ type: 'done' }); return; }
    if (a === 'sp-vote') { sp.sel = el.dataset.n; K().sfx('flip', 0.4); if (v.myVote !== undefined) { K().sfx('chip', 0.6); ctx.send({ type: 'vote', target: sp.sel }); sp.sel = null; } else ctx.render(); return; }
    if (a === 'sp-cast' && sp.sel) { K().sfx('chip', 0.6); ctx.send({ type: 'vote', target: sp.sel }); sp.sel = null; return; }
    if (a === 'sp-unvote') { return; }
    if (a === 'sp-guessgo') { const inp = document.getElementById('sp-guess'), t = inp ? inp.value : sp.guess; if (!t.trim()) { K().toast('Gõ từ bạn đoán'); return; } ctx.send({ type: 'guess', text: window.I18N ? window.I18N.back(t, 'spy') : t }); }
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
    lobbyOptsHTML: (v, attr) => { const o = Object.assign({ pack: 'all', spyGuess: 1, clue: 'topic', know: 1 }, v.spOpts || {}), R = (k, l, list) => C().optsRow(v, attr, k, l, list, o); return '<div class="pk-opts">' + packs(o.pack, attr) + R('clue', 'Gián điệp nhận', [['topic', 'Chỉ chủ đề'], ['word', 'Từ gần giống']]) + (o.clue === 'word' ? R('know', 'Gián điệp', [[1, 'Biết vai mình'], [0, 'Không biết']]) : '') + R('spyGuess', 'Gián điệp bị bắt', [[1, 'Được đoán từ'], [0, 'Thua luôn']]) + R('spies', 'Số gián điệp', [[0, 'Tự động'], [1, '1'], [2, '2']]) + R('blank', 'Mũ Trắng', [[0, 'Không'], [1, 'Có (6+)']]) + R('descSec', 'Giờ tả', [[0, 'Thong thả'], [30, '30s'], [60, '60s']]) + R('voteSec', 'Giờ bầu', [[0, 'Thong thả'], [45, '45s'], [90, '90s']]) + '</div>'; },
    rulesHTML: rules
  };
})();
