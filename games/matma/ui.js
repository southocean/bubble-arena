/* Mật Mã: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   Phone: your team and role up top; the 5×5 board (the Trùm sees the key as coloured edges); the clue banner; the Trùm
   types a clue + number; teammates tap a card (their faces show on it), then Mở; Dừng after one guess. Before the game:
   Chia đội (swap side, become Trùm, the host starts). Big screen: the 1950s Hà Nội map table, the two team cards with
   agents left, the 25 cards (opened ones turn into the painted agent), the clue banner.
   The shell routes data-act="mm-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const ART = 'art/matma/', AV = '?v=1';
  const img = (n, cls) => '<img class="' + (cls || '') + '" src="' + ART + n + '.webp' + AV + '" alt="" draggable="false">';
  const mm = { guide: false, board: false, endAsk: 0, word: '', n: 1, focus: null, seen: 0, born: {} };
  const born = key => { const t = mm.born[key] || (mm.born[key] = Date.now()); return Date.now() - t; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const TN = { r: 'Đỏ', b: 'Xanh' };
  const artOf = (k, i) => (k === 'r' ? (i % 2 ? 'red2' : 'red1') : k === 'b' ? (i % 2 ? 'blue2' : 'blue1') : k === 'n' ? 'civ' : 'kill');
  const nTxt = n => (n ? '' + n : '∞');

  /* ---------- pieces ---------- */
  function strip(v) {
    const me = v.myTeam, role = me ? (v.iAmBoss ? '👑 Trùm' : 'Đoán') : 'Xem';
    return '<div class="mm-strip">' + (me ? '<span class="mm-me t-' + me + '">Đội ' + TN[me] + ' · ' + role + '</span>' : '<span class="mm-me">👀 Đang xem</span>') +
      (v.left ? '<span class="mm-score"><i class="t-r">' + v.left.r + '</i><i class="t-b">' + v.left.b + '</i></span>' : '') +
      '<button class="pk-guide-btn" data-act="mm-guide">Luật</button></div>';
  }
  // one card of the board; the Trùm sees the key on face-down cards; teammates' picks as faces
  function card(v, c, i, tv) {
    const pick = (v.picks[i] || []), mine = v.myPick === i, can = !tv && v.canGuess && !c.open;
    const cls = 'mm-c' + (c.open ? ' open k-' + c.key : c.key ? ' key k-' + c.key : '') + (mine ? ' mine' : '') + (pick.length ? ' picked' : '') + (c.open && c.by && c.by !== c.key && c.key !== 'n' && c.key !== 'k' ? ' wrong' : '');
    const inner = c.open ? img(artOf(c.key, i), 'mm-art') + '<b class="mm-w">' + esc(c.w) + '</b>' : '<b class="mm-w">' + esc(c.w) + '</b>';
    const faces = pick.length ? '<span class="mm-picks">' + pick.slice(0, 3).map(n => K().av(n, 'xs')).join('') + '</span>' : '';
    return '<button class="' + cls + '"' + (can ? ' data-act="mm-pick" data-i="' + i + '"' : ' tabindex="-1"') + ' style="--d:' + i + '">' + inner + faces + '</button>';
  }
  function grid(v, tv) { return '<div class="mm-grid' + (tv ? ' tv' : '') + (v.iAmBoss && !tv ? ' boss' : '') + '">' + v.board.map((c, i) => card(v, c, i, tv)).join('') + '</div>'; }
  function clueBar(v, big) {
    if (!v.turn) return '';
    const t = v.turn, cl = v.clue;
    if (!cl) return '<div class="mm-clue t-' + t + ' wait' + (big ? ' big' : '') + '">' + K().av(v.boss[t], big ? 'md' : 'sm') + '<p>Trùm đội <b>' + TN[t] + '</b> (' + (v.boss[t] === v.me ? 'bạn' : esc(v.boss[t])) + ') đang nghĩ gợi ý…</p></div>';
    return '<div class="mm-clue t-' + t + (big ? ' big' : '') + '" style="--ago:-' + born('clue' + v.clues.length + (big ? 't' : '')) + 'ms">' + K().av(cl.by, big ? 'md' : 'sm') +
      '<q>' + esc(cl.word) + '</q><b class="mm-n">' + nTxt(cl.n) + '</b><small>' + (v.guessMax ? 'Đã đoán ' + v.guesses + '/' + v.guessMax : 'Đã đoán ' + v.guesses) + '</small></div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    mm.render = ctx.render;
    if (v.phase === 'over') return '<section class="pk-ph mm over">' + endHTML(v, false) + '</section>';
    const ae = document.activeElement; if (ae && ae.id === 'mm-word') { mm.focus = [ae.selectionStart, ae.selectionEnd]; setTimeout(refocus, 0); } else mm.focus = null;
    let h = '<section class="pk-ph mm st-' + v.stage + '">' + strip(v);
    if (v.stage === 'teams') h += teamsHTML(v, false);
    else h += clueBar(v, false) + grid(v, false) + (v.iAmBoss && v.stage === 'clue' && v.turn === v.myTeam ? '<p class="mm-hint">Viền màu là đáp án, chỉ Trùm thấy. Gợi ý cho các thẻ <b class="t-' + v.myTeam + '">' + TN[v.myTeam] + '</b>, tránh thẻ <b class="k">đen</b>.</p>' : '');
    h += '<div class="pk-act">' + actions(v) + '</div>';
    return h + '</section>';
  }
  function refocus() { const el = document.getElementById('mm-word'); if (el && mm.focus) { el.focus(); try { el.setSelectionRange(mm.focus[0], mm.focus[1]); } catch (e) { /* */ } } }
  function teamsHTML(v, tv) {
    const col = t => '<div class="mm-team t-' + t + '"><h3>Đội ' + TN[t] + '</h3><ul>' + v.teams[t].map(n => '<li class="' + (n === v.me ? 'me' : '') + '">' + K().av(n, tv ? 'md' : 'sm') + '<b>' + esc(n) + '</b>' + (v.boss[t] === n ? '<em>👑 Trùm</em>' : '') + '</li>').join('') + '</ul></div>';
    return '<div class="mm-teams' + (tv ? ' tv' : '') + '">' + col('r') + col('b') + '</div>' +
      '<p class="mm-hint">' + (tv ? 'Đổi đội hoặc nhận làm Trùm trên điện thoại. Trùm thấy đáp án và nói gợi ý; đồng đội đoán.' : 'Trùm thấy đáp án và gợi ý bằng một từ. Mỗi đội cần ít nhất 2 người.') + '</p>';
  }
  function actions(v) {
    const A = K(), me = v.players.find(p => p.name === v.me);
    if (!me) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const bar = label => v.ms != null ? A.tbar(end, v.msTotal, label) : '';
    const left = '<button class="btn ghost" data-act="mm-board">🗝️ Bàn</button>';
    const row = right => '<div class="pk-btns cols2">' + left + right + '</div>';
    const wait = t => row('<div class="pk-wait-row">' + t + '</div>');
    if (v.stage === 'teams') {
      const host = v.host === v.me, ok = v.teams.r.length >= 2 && v.teams.b.length >= 2;
      return '<div class="pk-turn">' + bar('Hết giờ: tự bắt đầu') + '<div class="pk-btns cols2"><button class="btn ghost" data-act="mm-swap">⇄ Sang đội ' + TN[v.myTeam === 'r' ? 'b' : 'r'] + '</button>' +
        (v.iAmBoss ? '<button class="btn ghost" disabled>👑 Bạn là Trùm</button>' : '<button class="btn ghost" data-act="mm-boss">👑 Làm Trùm</button>') + '</div>' +
        (host ? '<div class="pk-btns cols2"><button class="btn ghost" data-act="mm-shuffle">🔀 Chia lại</button><button class="btn timed" data-act="mm-go"' + (ok ? '' : ' disabled') + '>' + (ok ? '▶ Bắt đầu' : 'Mỗi đội ≥ 2 người') + (ok && v.ms != null ? A.ring(end, v.msTotal) : '') + '</button></div>' : '<div class="pk-btns"><div class="pk-wait-row">Chờ ' + esc(v.host) + ' bắt đầu</div></div>') + '</div>';
    }
    const t = v.turn, mineTurn = v.myTeam === t;
    if (v.stage === 'clue') {
      if (mineTurn && v.iAmBoss) return '<div class="pk-turn">' + bar('Hết giờ: mất lượt') +
        '<div class="mm-cin"><input id="mm-word" maxlength="20" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" placeholder="Một từ gợi ý" value="' + esc(mm.word) + '">' +
        '<span class="mm-step"><button class="btn ghost" data-act="mm-n" data-d="-1">−</button><b>' + nTxt(mm.n) + '</b><button class="btn ghost" data-act="mm-n" data-d="1">+</button></span>' +
        '<button class="btn" data-act="mm-send">Gửi</button></div></div>';
      return '<div class="pk-turn">' + bar('Hết giờ: đội ' + TN[t] + ' mất lượt') + wait(mineTurn ? 'Trùm đội bạn đang nghĩ…' : 'Đội ' + TN[t] + ' đang chờ gợi ý') + '</div>';
    }
    if (v.stage === 'guess') {
      if (v.canGuess) {
        const sel = v.myPick != null ? v.board[v.myPick] : null;
        // Bàn keeps the left slot; Dừng (after one guess) and Mở share the rest
        return '<div class="pk-turn">' + bar('Hết giờ: đổi lượt') + '<div class="pk-btns cols3">' + left +
          '<button class="btn ghost" data-act="mm-stop"' + (v.guesses ? '' : ' disabled') + '>✋ Dừng</button>' +
          (sel ? '<button class="btn" data-act="mm-open" data-i="' + v.myPick + '">🔓 Mở<small>' + esc(sel.w) + '</small></button>' : '<button class="btn ghost" disabled>Chạm thẻ</button>') + '</div></div>';
      }
      return '<div class="pk-turn">' + bar('Hết giờ: đổi lượt') + wait(mineTurn ? 'Đồng đội đang đoán (Trùm im lặng nhé!)' : 'Đội ' + TN[t] + ' đang đoán') + '</div>';
    }
    return '';
  }

  /* ---------- modals ---------- */
  function phoneModal(v) {
    if (mm.board) return '<div class="modal-bg" data-act="mm-board"><div class="modal mm-modal"><div class="mm-mscroll"><h3>🗝️ Bàn chơi</h3>' + teamsHTML(v, false).replace(/<p class="mm-hint">.*<\/p>/, '') + history(v) +
      (v.canEnd ? '<button class="btn ghost" data-act="mm-endgame">' + (mm.endAsk ? 'Chạm lần nữa để kết thúc' : 'Kết thúc ván') + '</button>' : '') + '</div><button class="btn ghost mm-close" data-act="mm-board">Đóng</button></div></div>';
    if (mm.guide) return '<div class="modal-bg" data-act="mm-guide"><div class="modal mm-modal"><div class="mm-mscroll"><h3>🗝️ Mật Mã</h3>' + rules() + '</div><button class="btn ghost mm-close" data-act="mm-guide">Đóng</button></div></div>';
    return '';
  }
  function history(v) {
    if (!v.clues.length) return '';
    return '<h4 class="mm-h4">Các gợi ý</h4><ul class="mm-hist">' + v.clues.map(c => '<li class="t-' + c.team + '"><q>' + (c.word ? esc(c.word) : '⏰ hết giờ') + '</q>' + (c.word ? '<b>' + nTxt(c.n) + '</b>' : '') +
      '<span>' + c.got.map(i => '<i class="k-' + v.board[i].key + '">' + esc(v.board[i].w) + '</i>').join('') + '</span></li>').join('') + '</ul>';
  }
  function rules() {
    return '<div class="pk-rules mm-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Mật Mã</b>. 4–12 người, hai đội <b class="t-r">Đỏ</b> và <b class="t-b">Xanh</b>. Mỗi đội có một <b>Trùm</b>.</p>' +
      '<p>Trên bàn có 25 từ. Chỉ hai Trùm thấy đáp án: thẻ nào là điệp viên Đỏ, điệp viên Xanh, người qua đường, và một <b>sát thủ</b>.</p>' +
      '<p><b>Gợi ý:</b> tới lượt, Trùm gõ <b>một từ</b> và <b>một con số</b>, vd. <q>Biển · 2</q>: có 2 thẻ của đội mình liên quan tới biển. Không được nói gì thêm!</p>' +
      '<p><b>Đoán:</b> đồng đội bàn với nhau, chạm một thẻ rồi bấm <b>Mở</b>. Đúng điệp viên của đội mình thì đoán tiếp (tối đa số + 1). Sai thì hết lượt. Đoán được một thẻ rồi thì có thể <b>Dừng</b>.</p>' +
      '<p><b>Sát thủ:</b> mở trúng là đội mình thua ngay!</p>' +
      '<p><b>Thắng:</b> đội tìm đủ điệp viên của mình trước. Đội đi trước có 9 điệp viên, đội kia 8.</p></div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="mm-tv over">' + bg() + endHTML(v, true) + '</main>';
    const clock = label => v.ms != null ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, label) : '';
    if (v.stage === 'teams') return '<main class="mm-tv st-teams">' + bg() + '<div class="mm-tset"><h2>🗝️ Mật Mã · Chia đội</h2>' + teamsHTML(v, true) + clock('Hết giờ: tự bắt đầu') + '</div></main>';
    const side = t => '<div class="mm-side t-' + t + (v.turn === t ? ' on' : '') + '"><h3>Đội ' + TN[t] + '</h3><div class="mm-left"><b>' + v.left[t] + '</b><small>còn lại / ' + v.total[t] + '</small></div>' +
      '<div class="mm-pips">' + Array.from({ length: v.total[t] }, (_, k) => '<i class="' + (k < v.total[t] - v.left[t] ? 'got' : '') + '"></i>').join('') + '</div>' +
      '<ul>' + v.teams[t].map(n => '<li>' + K().av(n, 'sm') + '<span>' + esc(n) + '</span>' + (v.boss[t] === n ? '<em>👑</em>' : '') + '</li>').join('') + '</ul></div>';
    return '<main class="mm-tv st-' + v.stage + ' turn-' + v.turn + '">' + bg() + side('r') + '<div class="mm-tmid">' + grid(v, true) + '<div class="mm-tbot">' + clueBar(v, true) + clock(v.stage === 'clue' ? 'Hết giờ: đội ' + TN[v.turn] + ' mất lượt' : 'Hết giờ: đổi lượt') + '</div></div>' + side('b') + '</main>';
  }
  const bg = () => '<div class="mm-bg">' + img('bg') + '</div>';

  /* ---------- the end ---------- */
  function endHTML(v, tv) {
    const w = v.win, kill = v.why === 'kill';
    const title = w ? 'Đội ' + TN[w] + ' thắng!' : 'Ván kết thúc';
    const sub = v.why === 'host' ? 'Chủ phòng kết thúc sớm' : kill ? 'Đội ' + TN[w === 'r' ? 'b' : 'r'] + ' mở trúng sát thủ' : v.why === 'empty' ? 'Đội kia không còn ai' : w ? 'Tìm đủ điệp viên trước' : '';
    const mine = v.winners.indexOf(v.me) >= 0;
    return '<div class="mm-end' + (tv ? ' tv' : '') + (w ? ' w-' + w : '') + '" style="--ago:-' + born('end' + v.game + (tv ? 't' : '')) + 'ms">' +
      '<div class="mm-endart">' + img(kill ? 'kill' : w === 'b' ? 'blue1' : 'red1') + '</div>' +
      '<div class="mm-endr"><h2 class="mm-stamp">' + title + '</h2><p class="mm-endsub">' + sub + '</p>' +
      (!tv && v.inGame && w ? '<p class="mm-mine ' + (mine ? 'won' : '') + '">' + (mine ? '🎉 Đội bạn thắng!' : 'Đội bạn thua rồi') + '</p>' : '') +
      '<div class="mm-grid end">' + v.board.map((c, i) => '<span class="mm-c ' + (c.open ? 'open ' : 'shut ') + 'k-' + c.key + '">' + (c.open ? img(artOf(c.key, i), 'mm-art') : '') + '<b class="mm-w">' + esc(c.w) + '</b></span>').join('') + '</div>' +
      (tv ? '' : '<div class="mm-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div>') + '</div></div>';
  }

  /* ---------- moments ---------- */
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    evs.forEach(e => {
      if (e.type === 'deal') { if (!quiet) A.sfx('deal', 0.6); if (!tv && v.iAmBoss && v.myTeam === e.first) { A.sfx('yourturn', 0.8); buzz([60, 40, 60]); } }
      else if (e.type === 'swap' || e.type === 'boss' || e.type === 'shuffle') { if (tv) A.sfx('blip', 0.5); }
      else if (e.type === 'turn') { if (!quiet) A.sfx('turn', 0.5); if (!tv && v.iAmBoss && v.myTeam === e.team) { A.sfx('yourturn', 0.8); buzz([60, 40, 60]); } if (e.why === 'time' && (tv || !quiet)) A.toast('⏰ Hết giờ, đổi lượt'); }
      else if (e.type === 'clue') { if (!quiet) A.sfx('gong', 0.5); if (!tv && v.myTeam === e.team && !v.iAmBoss) { A.sfx('yourturn', 0.7); buzz([40, 30, 40]); } }
      else if (e.type === 'pick') { if (tv) A.sfx('tick', 0.4); }
      else if (e.type === 'open') {
        if (!quiet) A.sfx('flip', 0.7);
        setTimeout(() => {
          if (e.key === 'k') { A.sfx('thump', 0.9); if (CT && CT.shake && (tv || v.myTeam === e.team)) CT.shake(3, !tv); buzz([200, 60, 200]); }
          else if (e.key === e.team) { if (!quiet) A.sfx('coin', 0.6); }
          else if (e.key === 'n') { if (!quiet) A.sfx('blocked', 0.5); }
          else { if (!quiet) A.sfx('nope', 0.6); if (CT && CT.shake && (tv || v.myTeam === e.team)) CT.shake(1, !tv); }
        }, 450);
      } else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        if (tv || !quiet || won) A.sfx('win', 0.8);
        if (tv || won) setTimeout(() => CT && CT.confetti(110), 500);
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'mm-guide') { mm.guide = !mm.guide; ctx.render(); return; }
    if (a === 'mm-board') { mm.board = !mm.board; mm.endAsk = 0; ctx.render(); return; }
    if (a === 'mm-endgame') { if (!mm.endAsk) { mm.endAsk = 1; ctx.render(); setTimeout(() => { mm.endAsk = 0; ctx.render(); }, 4000); } else { mm.board = false; ctx.send({ type: 'endgame' }); } return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'mm-swap') { K().sfx('flip', 0.4); ctx.send({ type: 'swap' }); return; }
    if (a === 'mm-boss') { K().sfx('chip', 0.5); ctx.send({ type: 'boss' }); return; }
    if (a === 'mm-shuffle') { K().sfx('deal', 0.5); ctx.send({ type: 'shuffle' }); return; }
    if (a === 'mm-go') { ctx.send({ type: 'go' }); return; }
    if (a === 'mm-n') { mm.n = (mm.n + (+el.dataset.d) + 10) % 10; K().sfx('tick', 0.4); ctx.render(); return; }
    if (a === 'mm-send') {
      const inp = document.getElementById('mm-word'), w = (inp ? inp.value : mm.word).trim();
      if (!w) { K().toast('Gõ một từ gợi ý'); return; }
      mm.word = w; K().sfx('chip', 0.6); ctx.send({ type: 'clue', word: w, n: mm.n }); return;
    }
    if (a === 'mm-pick') { K().sfx('flip', 0.3); ctx.send({ type: 'pick', i: +el.dataset.i }); return; }
    if (a === 'mm-open') { ctx.send({ type: 'open', i: +el.dataset.i }); return; }
    if (a === 'mm-stop') { K().sfx('knock', 0.5); ctx.send({ type: 'stop' }); }
  }
  document.addEventListener('input', e => { if (e.target && e.target.id === 'mm-word') mm.word = e.target.value; });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'mm-word') { const b = document.querySelector('[data-act=mm-send]'); if (b) { e.preventDefault(); b.click(); } } });

  window.MatMaUI = {
    phone, tvHTML, onAct, phoneModal,
    onEvents: (evs, v, ctx, first) => { if (evs.some(e => e.type === 'clue' && e.by === v.me)) { mm.word = ''; mm.n = 1; } events(evs, v, ctx, first, false); },
    tvEvents: (evs, v, first) => { const L0 = mm.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); mm.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML: (v, attr) => { const o = v.mmOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o); return '<div class="pk-opts">' + R('clueSec', 'Giờ gợi ý', [[0, 'Không'], [60, '60s'], [90, '90s'], [120, '2 phút']]) + R('guessSec', 'Giờ đoán', [[0, 'Không'], [90, '90s'], [120, '2 phút'], [180, '3 phút']]) + '</div>'; },
    rulesHTML: rules
  };
})();
