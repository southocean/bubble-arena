/* Mật Mã: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   Phone: both teams up top (agents left, who is in, the Trùm crowned, your team marked); the clue banner; the 5×5 board
   (the Trùm sees the key as coloured edges); every clue so far in a row under it. Guessers tap a card to pin it: the
   whole team sees whose pins sit where, and the card you tapped last is your pick. Lật thẻ (bottom) opens your pick;
   anyone on the team can flip. Dừng after one guess. Before the game: Chia đội (swap side, become Trùm, the host starts).
   Big screen: the 1950s Hà Nội map table, the two team dossiers (agents left, Trùm, crew, that team's clues), the 25
   cards (opened ones turn into the painted agent), the clue banner. The end tells the story: every clue and what it
   found, the best clue, the sharpest guesser, the final board.
   The shell routes data-act="mm-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const ART = 'art/matma/', AV = '?v=1';
  const img = (n, cls) => '<img class="' + (cls || '') + '" src="' + ART + n + '.webp' + AV + '" alt="" draggable="false">';
  const mm = { guide: false, word: '', n: 1, focus: null, seen: 0, born: {}, sel: null };
  const born = key => { const t = mm.born[key] || (mm.born[key] = Date.now()); return Date.now() - t; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const TN = { r: 'Đỏ', b: 'Xanh' };
  const other = t => (t === 'r' ? 'b' : 'r');
  const artOf = (k, i) => (k === 'r' ? (i % 2 ? 'red2' : 'red1') : k === 'b' ? (i % 2 ? 'blue2' : 'blue1') : k === 'n' ? 'civ' : 'kill');
  const nTxt = n => (n ? '' + n : '∞');
  const found = (v, t) => (v.total ? v.total[t] - v.left[t] : 0);

  /* ---------- pieces ---------- */
  // one team: agents left, the crew (Trùm first, crowned), your team marked; the team on turn glows
  function teamChip(v, t) {
    const crew = v.teams[t].slice().sort((a, b) => (v.boss[t] === b) - (v.boss[t] === a));
    const avs = crew.map(n => '<span class="mm-av' + (v.boss[t] === n ? ' boss' : '') + (n === v.me ? ' me' : '') + '" title="' + esc(n) + (v.boss[t] === n ? ' · Trùm' : '') + '">' + K().av(n, 'sm') + (v.boss[t] === n ? '<i class="mm-crown" aria-hidden="true"></i>' : '') + '</span>').join('');
    return '<div class="mm-tm t-' + t + (v.turn === t ? ' on' : '') + (v.myTeam === t ? ' mine' : '') + '">' +
      '<span class="mm-tml">' + TN[t] + (v.myTeam === t ? '<em>' + (v.iAmBoss ? 'Bạn là Trùm' : 'Đội bạn') + '</em>' : '') + '</span>' +
      '<span class="mm-tmr">' + (v.left ? '<b class="mm-tmn">' + v.left[t] + '</b>' : '') + '<span class="mm-avs">' + avs + '</span></span></div>';
  }
  const teamBar = v => '<div class="mm-tbar">' + teamChip(v, 'r') + teamChip(v, 'b') + '<button class="mm-help" data-act="mm-guide" aria-label="Luật chơi">?</button></div>';

  // one card of the board; the Trùm sees the key on face-down cards; pins show as the teammates' faces
  function card(v, c, i, tv) {
    const pins = v.picks[i] || [], mine = v.myPicks.indexOf(i) >= 0, sel = !tv && mm.sel === i, can = !tv && v.canGuess && !c.open;
    const cls = 'mm-c' + (c.open ? ' open k-' + c.key : c.key ? ' key k-' + c.key : '') + (sel ? ' sel' : '') + (mine ? ' mine' : '') + (pins.length && !c.open ? ' picked' : '');
    const inner = c.open ? img(artOf(c.key, i), 'mm-art') + '<b class="mm-w">' + esc(c.w) + '</b>' : '<b class="mm-w">' + esc(c.w) + '</b>';
    const faces = pins.length && !c.open ? '<span class="mm-picks">' + pins.slice(0, 4).map(n => K().av(n, 'xs')).join('') + (pins.length > 4 ? '<em>+' + (pins.length - 4) + '</em>' : '') + '</span>' : '';
    return '<button class="' + cls + '" data-ix="' + i + '"' + (can ? ' data-act="mm-pick" data-i="' + i + '"' : ' tabindex="-1"') + '>' + inner + faces + '</button>';
  }
  function grid(v, tv) { return '<div class="mm-grid' + (tv ? ' tv' : '') + (v.iAmBoss && !tv ? ' boss' : '') + '">' + v.board.map((c, i) => card(v, c, i, tv)).join('') + '</div>'; }

  // the guesses on this clue as pips: filled = used (n + 1 at most)
  const pips = v => v.guessMax ? '<span class="mm-gp" aria-label="Đã đoán ' + v.guesses + ' trên ' + v.guessMax + '">' + Array.from({ length: v.guessMax }, (_, k) => '<i class="' + (k < v.guesses ? 'on' : '') + '"></i>').join('') + '</span>' : (v.guesses ? '<span class="mm-gp n">' + v.guesses + '</span>' : '');
  function clueBar(v, big) {
    if (!v.turn) return '';
    const t = v.turn, cl = v.clue;
    if (!cl) return '<div class="mm-clue t-' + t + ' wait' + (big ? ' big' : '') + '">' + K().av(v.boss[t], big ? 'md' : 'sm') + '<p>Trùm <b>' + TN[t] + '</b> ' + (v.boss[t] === v.me ? '(bạn)' : esc(v.boss[t])) + ' đang nghĩ gợi ý…</p></div>';
    return '<div class="mm-clue t-' + t + (big ? ' big' : '') + '" style="--ago:-' + born('clue' + v.clues.length + (big ? 't' : '')) + 'ms">' + K().av(cl.by, big ? 'md' : 'sm') +
      '<q>' + esc(cl.word) + '</q><b class="mm-n">' + nTxt(cl.n) + '</b>' + pips(v) + '</div>';
  }
  // every clue so far (the one being guessed sits in the banner): the word, the number, what it opened
  const dots = (v, c) => c.got.map(i => '<i class="k-' + v.board[i].key + '" title="' + esc(v.board[i].w) + '"></i>').join('');
  function clueLog(v) {
    const past = v.clues.filter((c, k) => !(v.stage === 'guess' && k === v.clues.length - 1)).reverse();
    const col = t => { const l = past.filter(c => c.team === t);
      return '<div class="mm-lcol t-' + t + '"><h4>Gợi ý ' + TN[t] + '</h4><ol>' + (l.length ? l.map(c => '<li><q>' + (c.word ? esc(c.word) : '⏰ hết giờ') + '</q>' + (c.word ? '<b>' + nTxt(c.n) + '</b>' : '') + '<span class="mm-dots">' + dots(v, c) + '</span></li>').join('') : '<li class="none">Chưa có</li>') + '</ol></div>'; };
    return '<div class="mm-log" aria-label="Các gợi ý">' + col(v.first || 'r') + col(other(v.first || 'r')) + '</div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    mm.render = ctx.render;
    const wk = v.game + ':' + v.turn + ':' + (v.clues || []).length; // a half-typed clue belongs to this turn only
    if (wk !== mm.wkey) { mm.wkey = wk; mm.word = ''; mm.n = 1; }
    if (v.phase === 'over') return '<section class="pk-ph mm over">' + endHTML(v, false) + '</section>';
    if (mm.sel != null && (!v.canGuess || !v.board[mm.sel] || v.board[mm.sel].open)) mm.sel = null;
    const ae = document.activeElement; if (ae && ae.id === 'mm-word') { mm.focus = [ae.selectionStart, ae.selectionEnd]; setTimeout(refocus, 0); } else mm.focus = null;
    let h = '<section class="pk-ph mm st-' + v.stage + '">';
    if (v.stage === 'teams') h += '<div class="mm-tbar solo"><h3>🗝️ Chia đội</h3><button class="mm-help" data-act="mm-guide" aria-label="Luật chơi">?</button></div>' + teamsHTML(v, false);
    else h += teamBar(v) + clueBar(v, false) + grid(v, false) + clueLog(v) +
      (v.iAmBoss && v.stage === 'clue' && v.turn === v.myTeam ? '<p class="mm-hint">Viền màu là đáp án, chỉ Trùm thấy. Gợi ý cho thẻ <b class="t-' + v.myTeam + '">' + TN[v.myTeam] + '</b>, tránh thẻ <b class="k">đen</b>.</p>' : '');
    h += '<div class="pk-act">' + actions(v) + '</div>';
    return h + '</section>';
  }
  function refocus() { const el = document.getElementById('mm-word'); if (el && mm.focus) { el.focus(); try { el.setSelectionRange(mm.focus[0], mm.focus[1]); } catch (e) { /* */ } } }
  function teamsHTML(v, tv) {
    const col = t => '<div class="mm-team t-' + t + '"><h3>Đội ' + TN[t] + '</h3><ul>' + v.teams[t].map(n => '<li class="' + (n === v.me ? 'me' : '') + '">' + K().av(n, tv ? 'md' : 'sm') + '<b>' + esc(n) + '</b>' + (v.boss[t] === n ? '<em>👑 Trùm</em>' : '') + '</li>').join('') + '</ul></div>';
    const ok = v.teams.r.length >= 2 && v.teams.b.length >= 2;
    const say = tv ? 'Đổi đội hoặc nhận làm Trùm trên điện thoại. Trùm thấy đáp án và gợi ý; đồng đội đoán.'
      : !ok ? 'Mỗi đội cần ít nhất 2 người.' : 'Trùm thấy đáp án và gợi ý bằng một từ; đồng đội đoán.';
    return '<div class="mm-teams' + (tv ? ' tv' : '') + '">' + col('r') + col('b') + '</div><p class="mm-hint">' + say + '</p>';
  }
  // the bottom bar holds actions only: no status in a button, no info button (NAM-NGU §D4a)
  function actions(v) {
    const A = K(), me = v.players.find(p => p.name === v.me);
    if (!me) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const bar = label => v.ms != null ? A.tbar(end, v.msTotal, label) : '';
    const say = t => '<p class="pk-status"><i></i>' + t + '</p>';
    if (v.stage === 'teams') {
      const host = v.host === v.me, ok = v.teams.r.length >= 2 && v.teams.b.length >= 2;
      return '<div class="pk-turn">' + bar('Hết giờ: tự bắt đầu') +
        '<div class="pk-btns cols2"><button class="btn ghost" data-act="mm-swap">⇄ Đổi đội</button>' + (v.iAmBoss ? '' : '<button class="btn ghost" data-act="mm-boss">👑 Làm Trùm</button>') + '</div>' +
        (host ? '<div class="pk-btns cols2"><button class="btn ghost" data-act="mm-shuffle">🔀 Chia lại</button><button class="btn timed" data-act="mm-go"' + (ok ? '' : ' disabled') + '>▶ Bắt đầu</button></div>' : say('Chờ ' + esc(v.host) + ' bắt đầu')) + '</div>';
    }
    const t = v.turn, mineTurn = v.myTeam === t;
    if (v.stage === 'clue') {
      if (mineTurn && v.iAmBoss) return '<div class="pk-turn">' + bar('Hết giờ: mất lượt') +
        '<div class="mm-cin"><input id="mm-word" maxlength="20" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" placeholder="Một từ gợi ý" value="' + esc(mm.word) + '">' +
        '<span class="mm-step"><button class="btn ghost" data-act="mm-n" data-d="-1" aria-label="Bớt">−</button><b>' + nTxt(mm.n) + '</b><button class="btn ghost" data-act="mm-n" data-d="1" aria-label="Thêm">+</button></span>' +
        '<button class="btn" data-act="mm-send">Gửi</button></div></div>';
      return '<div class="pk-turn">' + bar('Hết giờ: đội ' + TN[t] + ' mất lượt') + say(mineTurn ? 'Trùm đội bạn đang nghĩ gợi ý' : 'Trùm ' + TN[t] + ' đang nghĩ gợi ý') + '</div>';
    }
    if (v.stage === 'guess') {
      if (v.canGuess) return '<div class="pk-turn">' + bar('Hết giờ: đổi lượt') + '<div class="pk-btns cols2 mm-gbtns">' +
        '<button class="btn ghost" data-act="mm-stop"' + (v.guesses ? '' : ' disabled') + '>Dừng</button>' +
        '<button class="btn" data-act="mm-flip"' + (mm.sel != null ? '' : ' disabled') + '>Lật thẻ</button></div></div>';
      return '<div class="pk-turn">' + bar('Hết giờ: đổi lượt') + say(mineTurn ? 'Đồng đội đang đoán · Trùm im lặng nhé' : 'Đội ' + TN[t] + ' đang đoán') + '</div>';
    }
    return '';
  }

  // the word packs: pick one or more (mixing topics makes clues jump between them); tiles, no counts
  function packs(cur, attr) {
    const W = window.MatmaWords; if (!W || !W.PACKS) return '';
    const on = String(cur || 'classic').split(',');
    return '<div class="sp-packs"><span>Bộ từ <small>· chọn một hoặc nhiều bộ, trộn càng nhiều gợi ý càng hay</small></span><div class="sp-pgrid">' +
      W.PACKS.map(k => '<button class="sp-pack' + (on.indexOf(k.id) >= 0 ? ' on' : '') + '" ' + attr + '="gopts" data-arg="pack|' + k.id + '" aria-pressed="' + (on.indexOf(k.id) >= 0) + '"><i>' + k.icon + '</i><b>' + esc(k.name) + '</b></button>').join('') + '</div></div>';
  }

  /* ---------- modals ---------- */
  function phoneModal() {
    if (mm.guide) return '<div class="modal-bg" data-act="mm-guide"><div class="modal mm-modal"><div class="mm-mscroll"><h3>🗝️ Mật Mã</h3>' + rules() + '</div><button class="btn ghost mm-close" data-act="mm-guide">Đóng</button></div></div>';
    return '';
  }
  function rules() {
    return '<div class="pk-rules mm-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Mật Mã</b>. 4–12 người, hai đội <b class="t-r">Đỏ</b> và <b class="t-b">Xanh</b>. Mỗi đội có một <b>Trùm</b>.</p>' +
      '<p>Trên bàn có 25 từ. Chỉ hai Trùm thấy đáp án: thẻ nào là điệp viên Đỏ, điệp viên Xanh, người qua đường, và một <b>sát thủ</b>.</p>' +
      '<p><b>Gợi ý:</b> tới lượt, Trùm gõ <b>một từ</b> và <b>một con số</b>, vd. <q>Biển · 2</q>: có 2 thẻ của đội mình liên quan tới biển. Không được nói gì thêm!</p>' +
      '<p><b>Đoán:</b> chạm thẻ để ghim, cả đội thấy ai ghim thẻ nào. Bàn với nhau, rồi bất kỳ ai bấm <b>Lật thẻ</b> để mở thẻ mình chọn. Đúng điệp viên đội mình thì đoán tiếp (tối đa số + 1). Sai thì hết lượt. Đoán được một thẻ rồi thì có thể <b>Dừng</b>.</p>' +
      '<p><b>Sát thủ:</b> mở trúng là đội mình thua ngay!</p>' +
      '<p><b>Thắng:</b> đội tìm đủ điệp viên của mình trước. Đội đi trước có 9 điệp viên, đội kia 8.</p></div>';
  }

  /* ---------- big screen ---------- */
  // a team's dossier: name band, agents left as card pips, the Trùm, the crew, the team's own clues (newest first)
  function dossier(v, t) {
    const on = v.turn === t, now = on ? (v.stage === 'clue' ? 'Đang gợi ý' : 'Đang đoán') : '';
    const crew = v.teams[t].filter(n => n !== v.boss[t]);
    const mine = v.clues.filter(c => c.team === t).reverse().slice(0, 6);
    return '<aside class="mm-side t-' + t + (on ? ' on' : '') + '">' +
      '<header><h3>Đội ' + TN[t] + '</h3>' + (now ? '<em>' + now + '</em>' : '') + '</header>' +
      '<div class="mm-sscore"><b>' + v.left[t] + '</b><small>điệp viên<br>còn ẩn</small></div>' +
      '<div class="mm-pips">' + Array.from({ length: v.total[t] }, (_, k) => '<i class="' + (k < found(v, t) ? 'got' : '') + '"></i>').join('') + '</div>' +
      '<div class="mm-sboss">' + K().av(v.boss[t], 'md') + '<span><small>Trùm</small><b>' + esc(v.boss[t]) + '</b></span><i class="mm-crown" aria-hidden="true"></i></div>' +
      '<ul class="mm-crew">' + crew.map(n => '<li>' + K().av(n, 'sm') + '<span>' + esc(n) + '</span></li>').join('') + '</ul>' +
      '<ol class="mm-slog">' + (mine.length ? mine.map(c => '<li><q>' + (c.word ? esc(c.word) : '⏰ hết giờ') + '</q>' + (c.word ? '<b>' + nTxt(c.n) + '</b>' : '') + '<span class="mm-dots">' + dots(v, c) + '</span></li>').join('') : '<li class="none">Chưa có gợi ý</li>') + '</ol>' +
      '</aside>';
  }
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="mm-tv over">' + bg() + endHTML(v, true) + '</main>';
    const clock = label => v.ms != null ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, label) : '';
    if (v.stage === 'teams') return '<main class="mm-tv st-teams">' + bg() + '<div class="mm-tset"><h2>🗝️ Mật Mã · Chia đội</h2>' + teamsHTML(v, true) + clock('Hết giờ: tự bắt đầu') + '</div></main>';
    return '<main class="mm-tv st-' + v.stage + ' turn-' + v.turn + '">' + bg() + dossier(v, 'r') + '<div class="mm-tmid">' + grid(v, true) + '<div class="mm-tbot">' + clueBar(v, true) + clock(v.stage === 'clue' ? 'Hết giờ: đội ' + TN[v.turn] + ' mất lượt' : 'Hết giờ: đổi lượt') + '</div></div>' + dossier(v, 'b') + '</main>';
  }
  const bg = () => '<div class="mm-bg">' + img('bg') + '</div>';

  /* ---------- the end: the story of the game ---------- */
  function story(v) {
    const own = c => c.got.filter(i => v.board[i].key === c.team).length;
    const best = v.clues.filter(c => c.word && own(c)).sort((a, b) => own(b) - own(a) || (b.n || 9) - (a.n || 9))[0] || null;
    const hits = {}; v.clues.forEach(c => c.got.forEach((i, k) => { const w = (c.who || [])[k] || v.board[i].who; if (w && v.board[i].key === c.team) hits[w] = (hits[w] || 0) + 1; }));
    const top = Object.keys(hits).sort((a, b) => hits[b] - hits[a])[0] || null;
    const killAt = v.board.findIndex(c => c.open && c.key === 'k');
    return { best, bestN: best ? own(best) : 0, top, topN: top ? hits[top] : 0, kill: killAt >= 0 ? { w: v.board[killAt].w, who: v.board[killAt].who } : null };
  }
  function timeline(v) {
    return '<ol class="mm-tl">' + v.clues.map((c, k) => '<li class="t-' + c.team + '"><span class="mm-tlk">' + (k + 1) + '</span>' + K().av(c.by || v.boss[c.team], 'xs') +
      '<q>' + (c.word ? esc(c.word) : '⏰ hết giờ') + '</q>' + (c.word ? '<b>' + nTxt(c.n) + '</b>' : '') +
      '<span class="mm-tlg">' + (c.got.length ? c.got.map(i => '<i class="k-' + v.board[i].key + '">' + esc(v.board[i].w) + '</i>').join('') : '<i class="none">không lật thẻ nào</i>') + '</span></li>').join('') + '</ol>';
  }
  function endHTML(v, tv) {
    const w = v.win, kill = v.why === 'kill', st = story(v);
    const title = w ? 'Đội ' + TN[w] + ' thắng!' : 'Ván kết thúc';
    const sub = v.why === 'host' ? 'Chủ phòng kết thúc sớm' : kill ? 'Đội ' + TN[other(w)] + ' lật trúng sát thủ' : v.why === 'empty' ? 'Đội kia không còn ai' : w ? 'Tìm đủ điệp viên trước' : '';
    const mine = v.winners.indexOf(v.me) >= 0;
    const score = t => '<div class="mm-es t-' + t + (w === t ? ' win' : '') + '"><span>' + TN[t] + '</span><b>' + found(v, t) + '<small>/' + v.total[t] + '</small></b></div>';
    const hl = [];
    if (st.best) hl.push('<li><span>Gợi ý hay nhất</span><b class="t-' + st.best.team + '">“' + esc(st.best.word) + '” · ' + nTxt(st.best.n) + '</b><small>' + esc(st.best.by || '') + ' · trúng ' + st.bestN + '</small></li>');
    if (st.top) hl.push('<li><span>Đoán trúng nhiều nhất</span><b>' + esc(st.top) + '</b><small>' + st.topN + ' điệp viên</small></li>');
    if (st.kill) hl.push('<li class="kill"><span>Sát thủ</span><b>“' + esc(st.kill.w) + '”</b><small>' + (st.kill.who ? esc(st.kill.who) + ' lật' : '') + '</small></li>');
    const turns = w ? v.clues.filter(c => c.team === w).length : v.clues.length;
    hl.push('<li><span>Số lượt' + (w ? ' của ' + TN[w] : '') + '</span><b>' + turns + '</b><small>gợi ý để thắng</small></li>');
    const head = '<div class="mm-endhead"><div class="mm-endart">' + img(kill ? 'kill' : w === 'b' ? 'blue1' : 'red1') + '</div><div><h2 class="mm-stamp">' + title + '</h2><p class="mm-endsub">' + sub + '</p>' +
      (!tv && v.inGame && w ? '<p class="mm-mine ' + (mine ? 'won' : '') + '">' + (mine ? '🎉 Đội bạn thắng!' : 'Đội bạn thua rồi') + '</p>' : '') + '</div></div>';
    const board = '<div class="mm-grid end">' + v.board.map((c, i) => '<span class="mm-c ' + (c.open ? 'open ' : 'shut ') + 'k-' + c.key + '">' + (c.open ? img(artOf(c.key, i), 'mm-art') : '') + '<b class="mm-w">' + esc(c.w) + '</b></span>').join('') + '</div>';
    const scores = v.total ? '<div class="mm-escore">' + score(v.first || 'r') + '<i>vs</i>' + score(other(v.first || 'r')) + '</div>' : '';
    const hlHTML = '<ul class="mm-hl">' + hl.join('') + '</ul>';
    const tl = v.clues.length ? '<section class="mm-endtl"><h4>Các gợi ý</h4>' + timeline(v) + '</section>' : '';
    const wrap = '<div class="mm-end' + (tv ? ' tv' : '') + (w ? ' w-' + w : '') + '" style="--ago:-' + born('end' + v.game + (tv ? 't' : '')) + 'ms">';
    if (tv) return wrap + '<div class="mm-endl">' + head + scores + hlHTML + '</div><div class="mm-endc">' + board + '</div><div class="mm-endrt">' + tl + '</div></div>';
    return wrap + head + scores + hlHTML + tl + '<section class="mm-endb"><h4>Bàn cuối</h4>' + board + '</section>' +
      '<div class="mm-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div>';
  }

  /* ---------- moments ---------- */
  // what a flipped card meant, said on the card and over the board, once (self-removing overlays: no re-render replays them)
  function flipFx(e, v, tv) {
    const kind = e.key === 'k' ? 'kill' : e.key === e.team ? 'ok' : e.key === 'n' ? 'miss' : 'foe';
    const el = document.querySelector((tv ? '.mm-grid.tv' : '.pk-ph.mm .mm-grid') + ' .mm-c[data-ix="' + e.i + '"]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    const say = { ok: ['✓', 'Chuẩn!'], miss: ['–', 'Hụt'], foe: ['✗', TN[e.key] + '!'], kill: ['💀', 'Sát thủ!'] }[kind];
    const fx = document.createElement('div');
    fx.className = 'mm-fx ' + kind + (tv ? ' tv' : '') + ' t-' + (kind === 'foe' ? e.key : e.team);
    fx.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    fx.innerHTML = '<i class="mm-fxring"></i><i class="mm-fxring two"></i><span class="mm-fxin"><b class="mm-fxst">' + K().paint(say[0]) + '</b><em>' + esc(say[1]) + '</em></span>';
    document.body.appendChild(fx); setTimeout(() => fx.remove(), kind === 'kill' ? 2400 : 1900);
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    evs.forEach(e => {
      if (e.type === 'deal') { if (!quiet) A.sfx('deal', 0.6); if (!tv && v.iAmBoss && v.myTeam === e.first) { A.sfx('yourturn', 0.8); buzz([60, 40, 60]); } }
      else if (e.type === 'swap' || e.type === 'boss' || e.type === 'shuffle') { if (tv) A.sfx('blip', 0.5); }
      else if (e.type === 'turn') { mm.sel = null; if (!quiet) A.sfx('turn', 0.5); if (!tv && v.iAmBoss && v.myTeam === e.team) { A.sfx('yourturn', 0.8); buzz([60, 40, 60]); } if (e.why === 'time' && (tv || !quiet)) A.toast('⏰ Hết giờ, đổi lượt'); }
      else if (e.type === 'clue') { if (!quiet) A.sfx('gong', 0.5); if (!tv && v.myTeam === e.team && !v.iAmBoss) { A.sfx('yourturn', 0.7); buzz([40, 30, 40]); } }
      else if (e.type === 'pick') { if (tv || (v.myTeam === v.turn && e.who !== v.me)) A.sfx('tick', 0.4); }
      else if (e.type === 'open') {
        if (mm.sel === e.i) mm.sel = null;
        if (!quiet) A.sfx('flip', 0.7);
        const ours = !tv && v.myTeam === e.team;
        setTimeout(() => {
          if (tv || !quiet || ours) flipFx(e, v, tv);
          if (e.key === 'k') { A.sfx('thump', 0.9); if (CT && CT.shake && (tv || ours)) CT.shake(3, !tv); buzz([200, 60, 200]); }
          else if (e.key === e.team) { if (!quiet || ours) A.sfx('coin', 0.6); if (ours) buzz([30]); }
          else if (e.key === 'n') { if (!quiet || ours) A.sfx('blocked', 0.5); }
          else { if (!quiet || ours) A.sfx('nope', 0.6); if (CT && CT.shake && (tv || ours)) CT.shake(1, !tv); if (ours) buzz([80, 40, 80]); }
        }, 420);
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
    if (!v || v.phase !== 'play') return;
    if (a === 'mm-swap') { K().sfx('flip', 0.4); ctx.send({ type: 'swap' }); return; }
    if (a === 'mm-boss') { K().sfx('chip', 0.5); ctx.send({ type: 'boss' }); return; }
    if (a === 'mm-shuffle') { K().sfx('deal', 0.5); ctx.send({ type: 'shuffle' }); return; }
    if (a === 'mm-go') { ctx.send({ type: 'go' }); return; }
    if (a === 'mm-n') { mm.n = (mm.n + (+el.dataset.d) + 10) % 10; K().sfx('tick', 0.4); ctx.render(); return; }
    if (a === 'mm-send') {
      const inp = document.getElementById('mm-word'), w = (inp ? inp.value : mm.word).trim();
      if (!w) { K().toast('Gõ một từ gợi ý'); return; }
      mm.word = w; K().sfx('chip', 0.6); ctx.send({ type: 'clue', word: window.I18N ? window.I18N.back(w, 'matma') : w, n: mm.n }); return;
    }
    // tap a card: pin it and make it your pick; tap your pick again: unpin it; tap another of your pins: pick it
    if (a === 'mm-pick') {
      const i = +el.dataset.i, pinned = v.myPicks.indexOf(i) >= 0;
      K().sfx('flip', 0.3);
      if (pinned && mm.sel === i) { mm.sel = null; ctx.send({ type: 'pick', i }); }
      else { mm.sel = i; if (!pinned) ctx.send({ type: 'pick', i }); }
      ctx.render(); return;
    }
    if (a === 'mm-flip') { if (mm.sel == null) return; const i = mm.sel; mm.sel = null; ctx.send({ type: 'open', i }); ctx.render(); return; }
    if (a === 'mm-stop') { K().sfx('knock', 0.5); ctx.send({ type: 'stop' }); }
  }
  document.addEventListener('input', e => { if (e.target && e.target.id === 'mm-word') mm.word = e.target.value; });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'mm-word') { const b = document.querySelector('[data-act=mm-send]'); if (b) { e.preventDefault(); b.click(); } } });

  window.MatMaUI = {
    phone, tvHTML, onAct, phoneModal,
    onEvents: (evs, v, ctx, first) => { if (evs.some(e => e.type === 'clue' && e.by === v.me)) { mm.word = ''; mm.n = 1; } events(evs, v, ctx, first, false); },
    tvEvents: (evs, v, first) => { const L0 = mm.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); mm.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML: (v, attr) => { const o = v.mmOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o); return '<div class="pk-opts">' + packs(o.packs, attr) + R('clueSec', 'Giờ gợi ý', [[0, 'Không'], [60, '60s'], [90, '90s'], [120, '2 phút']]) + R('guessSec', 'Giờ đoán', [[0, 'Không'], [90, '90s'], [120, '2 phút'], [180, '3 phút']]) + '</div>'; },
    rulesHTML: rules
  };
})();
