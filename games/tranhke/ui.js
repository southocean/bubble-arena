/* Tranh Kể: the phone and the big screen. Vietnamese only (a Vietnamese table game, see NAM-NGU §1b).
   Phone: the round strip (who tells, every carp's points), the clue, then the cards of this moment (your hand, or the
   table to vote on, or the result with the coins), and the action row: 🐟 Điểm always on the left, the step's button
   on the right with the clock above it. Big screen: the river with every player's carp swimming up to the Dragon Gate,
   and the round in the middle: Bà kể choosing, the cards going down face down, the reveal one by one, the coins.
   The shell routes data-act="tk-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const ART = 'art/tranhke/', AV = '?v=1';
  const tk = { sel: null, zoom: null, clue: '', board: false, round: 0, stage: '', resAt: {}, tvRes: {}, focus: null, voteSel: null, seen: 0, born: {}, pos: {} };
  // how long ago something first appeared: entrance animations continue from there instead of replaying on a re-render
  const born = key => { const t = tk.born[key] || (tk.born[key] = Date.now()); return Date.now() - t; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const num = c => +String(c).slice(1);
  const you = (v, n) => (n === v.me ? 'Bạn' : esc(n));

  /* ---------- pieces ---------- */
  // one painting; until the art exists, a soft painted placeholder with its number
  function card(c, o) {
    o = o || {};
    const n = num(c), h = (n * 47) % 360;
    return '<span class="tk-card' + (o.cls ? ' ' + o.cls : '') + '" style="--h:' + h + (o.style ? ';' + o.style : '') + '"' + (o.act ? ' data-act="' + o.act + '" data-c="' + c + '"' : '') + (o.k ? ' data-k="' + o.k + '"' : '') + '>' +
      '<img src="' + ART + 'cards/' + c + '.webp' + AV + '" alt=""' + (o.lazy ? ' loading="lazy"' : ' decoding="sync"') + ' draggable="false" onerror="this.parentNode.classList.add(\'noart\');this.remove()"><i class="tk-ph">' + n + '</i>' + (o.extra || '') + '</span>';
  }
  const back = (cls, style) => '<span class="tk-card back' + (cls ? ' ' + cls : '') + '"' + (style ? ' style="' + style + '"' : '') + '><img src="' + ART + 'back.webp' + AV + '" alt="" draggable="false" onerror="this.remove()"></span>';
  const carp = (v, name, cls) => { const i = Math.max(0, v.players.findIndex(p => p.name === name)); return '<img class="tk-carp' + (cls ? ' ' + cls : '') + '" src="' + ART + 'carp-' + (i % 8 + 1) + '.webp' + AV + '" alt="" onerror="this.replaceWith(Object.assign(document.createElement(\'i\'),{className:\'tk-carp emo\',textContent:\'🐟\'}))">'; };
  const coin = name => '<span class="tk-coin" title="' + esc(name) + '">' + K().av(name, 'xs') + '</span>';

  // the strip on top of every phone screen: the round, who tells, every carp with its points
  function strip(v) {
    const ok = landed(v), ranks = v.players.slice().sort((a, b) => chipsOf(v, b, ok) - chipsOf(v, a, ok)), top = chipsOf(v, ranks[0], ok), g = ok && v.stage === 'result' && v.result ? v.result.gain : null;
    return '<div class="tk-strip"><div class="tk-round"><span>Vòng <b>' + v.round + '</b></span>' + steps(v) + '<span class="tk-goal">🐉 ' + v.target + '</span>' +
      '<button class="pk-guide-btn" data-act="tk-guide">Luật</button></div>' +
      '<div class="tk-pond">' + v.players.map(p => '<span class="tk-fish' + (p.teller ? ' teller' : '') + (p.name === v.me ? ' me' : '') + (top > 0 && chipsOf(v, p, ok) === top ? ' lead' : '') + '">' +
        K().av(p.name, 'xs') + '<b>' + chipsOf(v, p, ok) + '</b>' + (g && g[p.name] ? '<em class="tk-sgain" style="animation-delay:-' + born('sg' + v.round + p.name) + 'ms">+' + g[p.name] + '</em>' : '') + (p.teller ? '<i class="tk-fan" title="Bà kể">🪭</i>' : '') + '</span>').join('') + '</div></div>';
  }
  // the result: totals tick and carps swim only once the coins have landed (the engine has already added the points)
  function landed(v) {
    if (v.stage !== 'result' || !v.result) return true;
    const n = v.result.cards.reduce((a, x) => a + Math.min(4, x.votes.length), 0), at = 700 + n * 160, key = 'land' + v.round, ago = born(key);
    if (ago >= at) return true;
    if (!tk[key]) { tk[key] = 1; setTimeout(() => { tk.render && tk.render(); tk.tvRender && tk.tvRender(); }, at - ago + 30); }
    return false;
  }
  const chipsOf = (v, p, ok) => (ok || !v.result || v.result.before[p.name] == null ? p.chips : v.result.before[p.name]);
  const STEPS = [['tell', 'Kể'], ['pick', 'Góp'], ['vote', 'Bầu'], ['result', 'Điểm']];
  function steps(v) {
    const at = STEPS.findIndex(x => x[0] === v.stage);
    return '<span class="tk-steps">' + STEPS.map((x, i) => '<i class="' + (i === at ? 'on' : i < at ? 'done' : '') + '">' + x[1] + '</i>').join('') + '</span>';
  }
  function clueBox(v, big) {
    if (v.stage === 'tell') return '';
    const q = v.clue ? '<q>' + esc(v.clue) + '</q>' : '<span class="tk-say">' + (v.isTeller ? 'Bạn đã kể bằng lời' : 'Nghe ' + esc(v.teller) + ' kể') + '</span>';
    return '<div class="tk-clue' + (big ? ' big' : '') + '"><span class="tk-who">' + K().av(v.teller, big ? 'md' : 'sm') + '<b>' + (v.isTeller ? 'Bạn' : esc(v.teller)) + '</b></span>' + q + '</div>';
  }
  const grid = (cards, n, tv, tall) => {
    if (!tv) return '<div class="tk-grid n' + cols(n) + '">' + cards + '</div>';
    const c = n <= 6 ? n : 4, rows = Math.ceil(n / c); // the big screen: one row up to 6, then 4 + 4; card size driven by height
    return '<div class="tk-grid n' + n + '" style="--tvc:' + c + ';--tvh:' + (rows === 1 ? tall || 40 : 25) + 'vh">' + cards + '</div>';
  };
  const cols = n => (n <= 4 ? 2 : n <= 6 ? 3 : 4);

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    tk.render = ctx.render; tk.lastV = v;
    if (v.round !== tk.round || v.stage !== tk.stage) { // a new step: selections reset
      if (v.round !== tk.round) { tk.clue = ''; tk.fresh = tk.held ? v.hand.filter(c => tk.held.indexOf(c) < 0) : []; }
      tk.round = v.round; tk.stage = v.stage; tk.sel = null; tk.voteSel = null; tk.zoom = null;
    }
    tk.held = v.hand.concat(v.mine || []);
    if (v.phase === 'over') return '<section class="pk-ph tk">' + endHTML(v, false) + '</section>';
    const me = v.players.find(p => p.name === v.me);
    // keep the typed clue (and the caret) through re-renders
    const ae = document.activeElement; if (ae && ae.id === 'tk-clue') { tk.focus = [ae.selectionStart, ae.selectionEnd]; setTimeout(refocus, 0); } else tk.focus = null;
    let h = '<section class="pk-ph tk st-' + v.stage + (v.perPlayer > 1 ? ' two' : '') + '">' + strip(v);
    if (!me) h += '<p class="pk-watch">👀 Bạn đang xem ván này</p>';
    h += body(v, ctx);
    h += '<div class="pk-act">' + actions(v, ctx) + '</div>';
    return h + '</section>';
  }
  function refocus() { const el = document.getElementById('tk-clue'); if (el && tk.focus) { el.focus(); try { el.setSelectionRange(tk.focus[0], tk.focus[1]); } catch (e) { /* */ } } }

  function body(v, ctx) {
    const st = v.stage, me = v.players.find(p => p.name === v.me);
    if (st === 'tell') {
      if (v.isTeller) {
        return '<div class="tk-lead"><b>Bạn là Bà kể</b><span>Chọn một tranh, rồi nói một câu gợi ý</span></div>' +
          handGrid(v, 'tk-pick') +
          '<label class="tk-input"><span>✍️</span><input id="tk-clue" maxlength="80" autocomplete="off" placeholder="Câu gợi ý (tuỳ chọn)" value="' + esc(tk.clue) + '"></label>';
      }
      return '<div class="tk-waitstage">' + '<img class="tk-bakebig" src="' + ART + 'ba-ke.webp' + AV + '" alt="" onerror="this.remove()"><p><b>' + esc(v.teller) + '</b> là Bà kể</p></div>' + (me ? handGrid(v, 'tk-look', 'dim') : '');
    }
    if (st === 'pick') {
      if (v.isTeller) return clueBox(v) + '<div class="tk-mine-one">' + card(v.tellerCard, { cls: 'mine big' }) + '<span class="cap">Tranh của bạn</span></div>' + waiters(v, 'picked');
      if (!me) return clueBox(v) + waiters(v, 'picked');
      const done = v.mine.length >= v.perPlayer;
      return clueBox(v) + (done ? '<div class="tk-mine-one">' + v.mine.map(c => card(c, { cls: 'mine big' })).join('') + '<span class="cap">Đã góp · chờ mọi người</span></div>' + waiters(v, 'picked') : handGrid(v, 'tk-pick') + waiters(v, 'picked'));
    }
    if (st === 'vote') return clueBox(v) + tableGrid(v, ctx) + waiters(v, 'voted');
    if (st === 'result') return resultHTML(v, ctx);
    return '';
  }
  function handGrid(v, act, cls) {
    const given = v.stage === 'pick' ? v.mine : [], hand = v.hand.concat(given), sel = tk.sel; // a given card keeps a slot (gold ring, tap to take back)
    return grid(hand.map(c => given.indexOf(c) >= 0 ? card(c, { act: 'tk-unpick', k: c, cls: 'given', extra: '<b class="tk-back">↶</b>' }) :
      card(c, { act, k: c, cls: (cls || '') + (sel === c ? ' sel' : '') + (fresh(c) ? ' fresh' : ''), extra: (sel === c ? '<b class="tk-zoom" data-act="tk-zoom" data-c="' + c + '">🔍</b>' : '') + (fresh(c) ? '<b class="tk-new" style="animation-delay:-' + born('new' + c) + 'ms">Mới</b>' : '') })).join(''), hand.length);
  }
  const fresh = c => (tk.fresh || []).indexOf(c) >= 0 && (tk.stage === 'tell' || tk.stage === 'pick');
  // the table: numbered paintings, turned over one by one (the same clock as the big screen); your own are marked
  function tableGrid(v, tv) {
    const t0 = (v.receivedAt || Date.now()) - (v.revealMs || 0), each = v.revealEach || 600, sel = tk.voteSel || v.myVote;
    const left = t0 + (v.table.length - 1) * each + 700 - Date.now();
    if (left > 0 && tv !== true && !tk['rv' + v.round]) { tk['rv' + v.round] = 1; setTimeout(() => tk.render && tk.render(), left + 30); }
    return grid(v.table.map((c, i) => {
      const own = v.mine.indexOf(c) >= 0, at = i * each, ago = Date.now() - t0 - at, up = ago >= 700;
      const flip = ago < 700 ? 'animation-delay:' + (-Math.max(0, ago)) + 'ms' + (ago < 0 ? ';animation-delay:' + (-ago) + 'ms' : '') : 'animation:none';
      return '<span class="tk-slot' + (own ? ' own' : '') + (sel === c ? ' sel' : '') + (v.myVote === c ? ' voted' : '') + '"' + (v.myVote === c ? ' style="--va:-' + born('v' + v.round + c) + 'ms"' : '') + ' ' + (own || v.isTeller || !up ? '' : 'data-act="tk-vote" data-c="' + c + '"') + '>' +
        '<span class="tk-flip" style="' + flip + '">' + card(c) + '<b class="tk-no">' + (i + 1) + '</b>' + (own ? '<em class="tk-own">Của bạn</em>' : '') + '</span>' +
        (sel === c && up ? '<b class="tk-zoom" data-act="tk-zoom" data-c="' + c + '">🔍</b>' : '') + '</span>';
    }).join(''), v.table.length, tv);
  }
  // who we are waiting for (the faces), as a quiet row in the table zone
  function waiters(v, key) {
    const list = v.players.filter(p => !p.teller), done = list.filter(p => p[key] >= (key === 'picked' ? v.perPlayer : 1) || p[key] === true);
    return '<div class="tk-waiters">' + list.map(p => { const ok = key === 'picked' ? p.picked >= v.perPlayer : p.voted; return '<span class="' + (ok ? 'ok' : '') + '">' + K().av(p.name, 'sm') + '<i' + (ok ? ' style="animation-delay:-' + born('w' + v.round + key + p.name) + 'ms"' : '') + '>' + (ok ? '✓' : key === 'picked' && p.picked > 0 ? p.picked + '/' + v.perPlayer : '…') + '</i></span>'; }).join('') +
      '<small>' + done.length + '/' + list.length + (key === 'picked' ? ' đã góp tranh' : ' đã bầu') + '</small></div>';
  }

  /* ---------- the result: whose was which, the coins, the points ---------- */
  const KIND = { all: ['Ai cũng đoán ra!', 'Rõ quá: Bà kể 0 điểm, mọi người +2'], none: ['Không ai đoán ra!', 'Khó quá: Bà kể 0 điểm, mọi người +2'], some: ['Bà kể ghi điểm!', 'Bà kể và người đoán đúng +3'] };
  function resultHTML(v, ctx, tvMode) {
    const r = v.result; if (!r) return '';
    const key = v.round + ':' + (tvMode ? 'tv' : 'ph'), seen = tvMode ? tk.tvRes : tk.resAt;
    if (!seen[key]) seen[key] = Date.now();
    const ago = Date.now() - seen[key];
    const list = tvMode ? r.cards : [r.cards.find(x => x.card === r.card)].concat(r.cards.filter(x => x.card !== r.card));
    const cards = list.map((x, i) => {
      const isT = x.card === r.card;
      const coins = x.votes.slice(0, 3).map((n, j) => '<span class="tk-cdrop" style="animation-delay:' + (300 + i * 120 + j * 160 - ago) + 'ms">' + coin(n) + '</span>').join('') +
        (x.votes.length > 3 ? '<span class="tk-cdrop tk-cmore" style="animation-delay:' + (300 + i * 120 + 3 * 160 - ago) + 'ms">+' + (x.votes.length - 3) + '</span>' : '');
      return '<span class="tk-slot res' + (isT ? ' teller' : '') + (x.owner === v.me ? ' own' : '') + '">' + card(x.card) + '<span class="tk-coins">' + coins + '</span>' +
        '<em class="tk-owner">' + (isT ? '🪭 ' : '') + you(v, x.owner) + '</em></span>';
    }).join('');
    const my = v.me && r.gain[v.me] != null ? r.gain[v.me] : null, meT = !tvMode && r.teller === v.me;
    const k = meT ? { some: ['Bạn ghi điểm!', 'Kể hay'], all: ['Rõ quá!', 'Ai cũng đoán ra'], none: ['Khó quá!', 'Không ai đoán ra'] }[r.kind] : tvMode || my == null ? KIND[r.kind] : mine(r, v.me);
    const cls = !meT && !tvMode && my != null && r.kind === 'some' && r.finders.indexOf(v.me) < 0 ? 'miss' : r.kind;
    const won = v.final && landed(v) ? v.players.filter(p => p.chips >= v.target).map(p => you(v, p.name)) : [];
    return (won.length ? '<div class="tk-gatewin" style="animation-delay:-' + born('gw' + v.round + (tvMode ? 'tv' : '')) + 'ms">🐉 ' + won.join(' và ') + ' tới Long Môn!</div>' : '') + '<div class="tk-verdict ' + cls + '"><b>' + k[0] + '</b><small>' + k[1] + '</small>' + (my != null && !tvMode ? '<span class="tk-mygain' + (my ? '' : ' zero') + '" style="animation-delay:' + (1400 - ago) + 'ms">+' + my + '</span>' : '') + '</div>' +
      (tvMode ? '' : clueBox(v)) + (tvMode ? grid(cards, r.cards.length, true, 34) : '<div class="tk-grid tk-res n' + (r.cards.length <= 5 ? r.cards.length : r.cards.length === 6 ? 3 : 4) + '">' + cards + '</div>') + (tvMode ? '' : board(v, true));
  }
  // a guesser's own result: the headline is about me, the subline says where the points came from
  function mine(r, me) {
    const fooled = r.cards.filter(x => x.owner === me && x.card !== r.card).reduce((a, x) => a + x.votes.length, 0);
    const f = fooled ? ' · ' + fooled + ' phiếu vào tranh của bạn' : '';
    if (r.kind === 'all') return ['Ai cũng đoán ra!', 'Bà kể 0, bạn +2' + f];
    if (r.kind === 'none') return ['Không ai đoán ra!', 'Bà kể 0, bạn +2' + f];
    return r.finders.indexOf(me) >= 0 ? ['Bạn đoán đúng!', 'Bà kể và bạn +3' + f] : ['Bạn đoán sai', fooled ? fooled + ' phiếu vào tranh của bạn' : 'Bà kể và người đoán đúng +3'];
  }
  // where my points came from: "+3 đoán đúng · +1 phiếu"
  function why(r, me) {
    const base = r.kind !== 'some' ? 2 : r.finders.indexOf(me) >= 0 ? 3 : 0, fooled = r.cards.filter(x => x.owner === me && x.card !== r.card).reduce((a, x) => a + x.votes.length, 0);
    const parts = [];
    parts.push(base ? (r.kind !== 'some' ? 'Bà kể hụt' : 'Đoán đúng') : 'Đoán sai');
    if (fooled) parts.push(fooled + ' phiếu vào tranh bạn');
    return parts.join(' · ');
  }
  // the standings as a little river: every carp, its points and this round's gain
  function board(v, gains) {
    const r = v.result, ok = landed(v), pts = p => chipsOf(v, p, ok), ranked = v.players.slice().sort((a, b) => pts(b) - pts(a));
    const rank = p => 1 + v.players.filter(q => pts(q) > pts(p)).length;
    const was = p => 1 + v.players.filter(q => (r.before[q.name] || 0) > (r.before[p.name] || 0)).length;
    const mv = p => { if (!gains || !r || !r.before || !ok) return ''; const a = was(p), b = rank(p); return b < a ? '<i class="tk-mv up">▲</i>' : b > a ? '<i class="tk-mv down">▼</i>' : ''; };
    return '<ol class="tk-board">' + ranked.map(p => '<li class="' + (p.name === v.me ? 'me' : '') + '"><span class="tk-rk">' + rank(p) + mv(p) + '</span>' + carp(v, p.name) + '<b>' + esc(p.name) + '</b>' +
      '<span class="tk-bar"><i style="width:' + Math.min(100, pts(p) / v.target * 100).toFixed(1) + '%"></i></span><span class="tk-pts">' + pts(p) + '</span>' +
      (gains && r && ok && r.gain[p.name] ? '<em>+' + r.gain[p.name] + '</em>' : gains && r && ok ? '<em class="z">+0</em>' : gains && r ? '<em class="z"></em>' : '') + '</li>').join('') + '</ol>';
  }

  /* ---------- the action row ---------- */
  function actions(v, ctx) {
    const A = K(), st = v.stage, me = v.players.find(p => p.name === v.me);
    if (!me) return '';
    const left = '<button class="btn ghost" data-act="tk-board">🐟 Điểm</button>';
    const row = right => '<div class="pk-btns cols2">' + left + right + '</div>';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const bar = label => v.ms != null ? A.tbar(end, v.total, label) : '<div class="tbar"></div>';
    const wait = (who, what) => '<div class="pk-wait-row">' + A.av(who, 'sm') + '<b>' + esc(who) + '</b> ' + what + '</div>';
    if (st === 'result') {
      const done = v.ready.indexOf(v.me) >= 0;
      const late = v.players.filter(p => v.ready.indexOf(p.name) < 0).map(p => esc(p.name));
      return '<div class="pk-turn">' + (v.final ? '<div class="tbar"><span>' + gateLine(v) + '</span></div>' : '<div class="tbar"></div>') + row('<button class="btn timed' + (done ? ' ghost' : '') + '" data-act="tk-ready"' + (done ? ' disabled' : '') + '>' +
        (done ? 'Chờ ' + (late.length <= 2 ? late.join(', ') : late.length + ' người') : v.final ? '🐉 Xem ai hoá rồng' : 'Vòng sau') + A.ring((v.receivedAt || Date.now()) + (v.nextMs || 0), v.total || 45000) + '</button>') + '</div>';
    }
    if (st === 'tell') {
      if (!v.isTeller) return '<div class="pk-turn">' + bar('Hết giờ: lượt kể sang người sau') + row(wait(v.teller, 'đang chọn')) + '</div>';
      return '<div class="pk-turn">' + bar('Hết giờ: mất lượt kể') + row('<button class="btn' + (tk.sel ? '' : ' ghost') + '" data-act="tk-tell"' + (tk.sel ? '' : ' disabled') + '>🪭 Kể</button>') + '</div>';
    }
    if (st === 'pick') {
      if (v.isTeller) return '<div class="pk-turn">' + bar('Hết giờ: máy góp hộ người chậm') + row(status('góp tranh')) + '</div>';
      const done = v.mine.length >= v.perPlayer, k = v.perPlayer > 1 ? (v.mine.length ? ' thứ 2' : ' (2 tranh)') : '';
      if (done) return '<div class="pk-turn">' + bar('Hết giờ: máy góp hộ người chậm') + row('<button class="btn ghost" data-act="tk-unpick">↶ Đổi tranh</button>') + '</div>';
      return '<div class="pk-turn">' + bar('Hết giờ: tự góp một tranh') + row('<button class="btn' + (tk.sel ? '' : ' ghost') + '" data-act="tk-give"' + (tk.sel ? '' : ' disabled') + '>Góp tranh' + k + '</button>') + '</div>';
    }
    if (st === 'vote') {
      if (v.isTeller) return '<div class="pk-turn">' + bar('Hết giờ: máy bầu hộ người chậm') + row(status('bầu')) + '</div>';
      const sel = tk.voteSel, i = sel ? v.table.indexOf(sel) + 1 : 0;
      if (v.myVote && (!sel || sel === v.myVote)) return '<div class="pk-turn">' + bar('Hết giờ: máy bầu hộ người chậm') + row('<button class="btn ghost" disabled>✓ Đã bầu số ' + (v.table.indexOf(v.myVote) + 1) + '</button>') + '</div>';
      return '<div class="pk-turn">' + bar('Hết giờ: tự bầu ngẫu nhiên') + row('<button class="btn' + (sel ? '' : ' ghost') + '" data-act="tk-cast"' + (sel ? '' : ' disabled') + '>' + (sel ? '🪙 Bầu số ' + i : 'Chọn một tranh') + '</button>') + '</div>';
    }
    return '';
  }

  const gateLine = v => { const w = v.players.filter(p => p.chips >= v.target).map(p => you(v, p.name)); return (w.length ? w.join(' và ') : 'Có người') + ' tới Long Môn: sắp hoá rồng'; };
  const status = what => '<div class="tk-status">🪭 Bạn là Bà kể<small>chờ mọi người ' + what + '</small></div>';

  /* ---------- modals: the zoom, the board + gallery, the rules ---------- */
  function phoneModal(v) {
    if (tk.zoom) {
      const list = zoomList(v), i = Math.max(0, list.indexOf(tk.zoom));
      return '<div class="modal-bg tk-zoombg" data-act="tk-unzoom"><div class="tk-zoomed">' + card(tk.zoom, { cls: 'huge' }) +
        (list.length > 1 ? '<div class="tk-znav"><button class="btn ghost" data-act="tk-zprev">‹</button><span>' + (i + 1) + '/' + list.length + '</span><button class="btn ghost" data-act="tk-znext">›</button></div>' : '') +
        zoomAct(v) + (v.ms != null ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.total, ZCLOCK[v.stage] || '') : '') + '<button class="tk-x" data-act="tk-unzoom" aria-label="Đóng">✕</button></div></div>';
    }
    if (tk.board) return '<div class="modal-bg" data-act="tk-board"><div class="modal tk-modal"><div class="tk-mscroll"><h3>🐟 Đường lên Long Môn</h3>' + board(v, false) +
      (v.history && v.history.length ? '<h3>Các vòng</h3>' + gallery(v) : '') + (v.canEnd ? '<button class="btn ghost" data-act="tk-endgame">' + (tk.endAsk ? 'Chạm lần nữa để kết thúc' : 'Kết thúc ván') + '</button>' : '') +
      '</div><button class="btn ghost tk-close" data-act="tk-board">Đóng</button></div></div>';
    if (tk.guide) return '<div class="modal-bg" data-act="tk-guide"><div class="modal tk-modal"><div class="tk-mscroll"><h3>🎨 Tranh Kể</h3>' + rules(v && v.target) + '</div><button class="btn ghost tk-close" data-act="tk-guide">Đóng</button></div></div>';
    return '';
  }
  const ZCLOCK = { tell: 'Hết giờ: lượt kể sang người sau', pick: 'Hết giờ: tự góp một tranh', vote: 'Hết giờ: tự bầu ngẫu nhiên' };
  // the one thing you can do with the painting you are looking at
  function zoomAct(v) {
    const c = tk.zoom, me = v.players.find(p => p.name === v.me); if (!me) return '';
    if (v.stage === 'tell' && v.isTeller && v.hand.indexOf(c) >= 0) return '<button class="btn" data-act="tk-zpick">🪭 Chọn tranh này</button>';
    if (v.stage === 'pick' && !v.isTeller && v.mine.length < v.perPlayer && v.hand.indexOf(c) >= 0) return '<button class="btn" data-act="tk-zgive">Góp tranh này</button>';
    if (v.stage === 'vote' && !v.isTeller && v.mine.indexOf(c) < 0 && v.table.indexOf(c) >= 0) return v.myVote === c ? '<button class="btn ghost" disabled>✓ Đã bầu số ' + (v.table.indexOf(c) + 1) + '</button>' : '<button class="btn" data-act="tk-zvote">🪙 Bầu số ' + (v.table.indexOf(c) + 1) + '</button>';
    return '';
  }
  const zoomList = v => (v.stage === 'vote' ? v.table : v.stage === 'result' && v.result ? v.result.cards.map(x => x.card) : v.hand);
  function gallery(v) {
    return '<div class="tk-gallery">' + v.history.map(h => '<div class="tk-gal"><p><b>Vòng ' + h.round + '</b> · ' + esc(h.teller) + (h.clue ? ': <q>' + esc(h.clue) + '</q>' : '') + '</p>' +
      '<div class="tk-galrow">' + h.cards.slice().sort((a, b) => (b.card === h.card) - (a.card === h.card)).map(x => '<span class="tk-gc' + (x.card === h.card ? ' teller' : '') + '">' + card(x.card, { lazy: 1 }) + '<small>' + esc(x.owner) + (x.votes.length ? ' · ' + x.votes.length + '🪙' : '') + '</small></span>').join('') + '</div></div>').join('') + '</div>';
  }
  function rules(target) {
    const T = target || 30;
    return '<div class="pk-rules tk-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Tranh Kể</b> (như Dixit). 3–8 người, mỗi người 6 tranh (3 người: 7 tranh).</p>' +
      '<p><b>Bà kể</b> chọn một tranh trên tay và nói một câu gợi ý: một chữ, một câu ca dao, tục ngữ, lời bài hát, một tiếng kêu… Gõ câu đó lên điện thoại thì cả bàn cùng thấy (không bắt buộc).</p>' +
      '<p>Mọi người <b>góp</b> một tranh của mình hợp với câu gợi ý nhất (3 người: góp hai tranh). Các tranh được xáo và lật lên, rồi mọi người <b>bầu</b> tranh mà mình đoán là của Bà kể (không bầu tranh của mình).</p>' +
      '<p><b>Tính điểm:</b> ai cũng đoán ra, hoặc không ai đoán ra: Bà kể 0, mọi người +2. Còn lại: Bà kể và người đoán đúng +3. Mỗi phiếu bầu vào tranh của bạn: +1.</p>' +
      '<div class="tk-rex">' + ['c6', 'c12', 'c33'].map(c => card(c)).join('') + '</div>' +
      '<p>Mẹo: câu gợi ý đừng rõ quá, cũng đừng khó quá. Cá chép nào tới <b>Long Môn</b> trước (' + T + ' điểm) thì hoá rồng.</p>' +
      '<p><b>Đồng hồ:</b> Bà kể hết giờ thì lượt kể chuyển sang người sau. Góp và bầu hết giờ thì máy làm hộ người chậm. Hết tranh thì xáo lại tranh đã dùng.</p></div>';
  }

  /* ---------- big screen ---------- */
  // the score track: the river in river.webp, from the fisherman's hut (bottom left) round to the Dragon Gate (top right).
  // Points are % of the painting; .tk-river is sized like the cover-fitted painting so they stay on the water.
  const PATH = [[11.5, 63], [13.5, 71], [20, 78], [32, 82], [46, 83], [58, 82], [67, 81], [74, 77.5], [78.5, 72], [90, 61, 'u'], [89, 58], [80, 54], [73, 50.5], [77, 46], [86, 43], [92.5, 39.5], [91, 34], [84, 31], [76, 28.5], [71, 26], [74, 23], [82, 22]];
  function along(f) {
    const segs = []; let L = 0;
    for (let i = 1; i < PATH.length; i++) { const d = Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]); segs.push(d); L += d; }
    let want = Math.max(0, Math.min(1, f)) * L;
    for (let i = 0; i < segs.length; i++) { if (want <= segs[i]) { const k = want / segs[i]; return [PATH[i][0] + (PATH[i + 1][0] - PATH[i][0]) * k, PATH[i][1] + (PATH[i + 1][1] - PATH[i][1]) * k, PATH[i + 1][2] === 'u' && k > 0.08 && k < 0.92]; } want -= segs[i]; }
    return PATH[PATH.length - 1];
  }
  // the river's direction at f (degrees, screen space), for turning the carp upstream
  const dirAt = f => { const a = along(Math.max(0, f - 0.01)), b = along(Math.min(1, f + 0.01)); return Math.atan2((b[1] - a[1]) * 2 / 3, b[0] - a[0]) * 180 / Math.PI; };
  function river(v) {
    // every carp keeps a pill's length of river from the next one: the leader sits on its score, the rest queue behind it
    // along the water (ties line up head to tail); if the queue would run past the start, it shifts upstream
    const ok0 = landed(v), GAP = 0.055, order = v.players.slice().sort((a, b) => chipsOf(v, b, ok0) - chipsOf(v, a, ok0) || a.name.localeCompare(b.name)), F = {};
    let prev = 2; order.forEach(p => { const f = Math.min(1, chipsOf(v, p, ok0) / v.target); prev = Math.min(f, prev - GAP); F[p.name] = prev; });
    const under = Math.min(0, prev); if (under < 0) order.forEach(p => { F[p.name] -= under; });
    return '<div class="tk-river">' + v.players.map(p => {
      const f = Math.min(1, F[p.name]), pt = along(f), d = dirAt(f), x = pt[0], y = pt[1];
      const ok = v.stage === 'result' && p.ready, g = ok0 && v.stage === 'result' && v.result ? v.result.gain[p.name] : null;
      // a carp swims from where it was (kept across re-renders, which rebuild the whole screen)
      const was = tk.pos[p.name]; if (!was || was.x !== x || was.y !== y) tk.pos[p.name] = { x, y, from: was ? [was.x, was.y] : null, at: Date.now() };
      const P = tk.pos[p.name], ago = Date.now() - P.at;
      const swim = P.from && ago < 2400 ? ';--x0:' + P.from[0].toFixed(2) + '%;--y0:' + P.from[1].toFixed(2) + '%;animation:tkSwim 2.2s ' + (-ago) + 'ms cubic-bezier(.25,.9,.35,1) both' : '';
      const leap = ok0 && v.stage === 'result' && v.final && p.chips >= v.target;
      return '<span class="tk-swim' + (p.teller ? ' teller' : '') + (ok ? ' ready' : '') + (pt[2] ? ' under' : '') + (leap ? ' leap' : '') + '" style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%;--rot:' + (d + 90).toFixed(0) + 'deg' + swim + '">' + carp(v, p.name) + '<b>' + esc(p.name) + ' · ' + chipsOf(v, p, ok0) + (ok ? ' ✓' : '') + '</b>' +
        (g != null ? '<em class="tk-plus' + (g ? '' : ' z') + '" style="animation-delay:' + (-born('g' + v.round + p.name)) + 'ms">+' + g + '</em>' : '') + '</span>';
    }).join('') + '</div>';
  }
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="tk-tv over">' + bg() + endHTML(v, true) + '</main>';
    const st = v.stage, A = K();
    let mid = '';
    const clock = label => v.ms != null ? A.tbar((v.receivedAt || Date.now()) + v.ms, v.total, label) : '';
    if (st === 'tell') mid = '<div class="tk-tvtell"><img class="tk-bakebig" src="' + ART + 'ba-ke.webp' + AV + '" alt="" onerror="this.remove()"><h2>Vòng ' + v.round + '</h2><p><b>' + esc(v.teller) + '</b> là Bà kể, đang chọn tranh…</p>' + clock('Hết giờ: lượt kể sang người sau') + '</div>';
    else if (st === 'pick') {
      const down = v.players.reduce((a, p) => a + (p.teller ? 1 : Math.min(p.picked, v.perPlayer)), 0);
      const n = 1 + (v.players.length - 1) * v.perPlayer;
      mid = clueBox(v, true) + grid(Array.from({ length: n }, (_, i) => i < down ? '<span class="tk-slot">' + back('d' + i, 'animation:tkDeal .45s ' + (-born('d' + v.round + ':' + i)) + 'ms cubic-bezier(.2,1.4,.5,1) both') + '</span>' : '<span class="tk-slot empty"><span class="tk-card"></span></span>').join(''), n, true) + waiters(v, 'picked') + clock('Hết giờ: máy góp hộ người chậm');
    } else if (st === 'vote') mid = clueBox(v, true) + tableGrid(Object.assign({}, v, { mine: [], isTeller: true }), true) + waiters(v, 'voted') + clock('Hết giờ: máy bầu hộ người chậm');
    else if (st === 'result') mid = clueBox(v, true) + resultHTML(v, null, true) + (v.nextMs != null ? A.tbar((v.receivedAt || Date.now()) + v.nextMs, v.total || 45000, v.final ? gateLine(v) : 'Vòng sau tự bắt đầu sau') : '');
    return '<main class="tk-tv st-' + st + '">' + bg() + river(v) + '<div class="tk-mid">' + mid + '</div></main>';
  }
  const bg = () => '<div class="tk-bg"><img src="' + ART + 'river.webp' + AV + '" alt="" onerror="this.remove()"></div>';

  /* ---------- the end: the first carp leaps the Dragon Gate ---------- */
  function endHTML(v, tvMode) {
    const ranked = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99)), W = v.winners && v.winners.length ? v.winners : [v.winner];
    const mine = v.players.find(p => p.name === v.me), iWon = W.indexOf(v.me) >= 0;
    const names = W.map(n => n === v.me ? 'Bạn' : esc(n)).sort((a, b) => (b === 'Bạn') - (a === 'Bạn'));
    const title = (names.length > 1 ? names.slice(0, -1).join(', ') + ' và ' + names[names.length - 1] + ' cùng' : names[0]) + ' hoá rồng!';
    const meLine = !tvMode && mine && !iWon ? '<p class="tk-mine">Bạn về thứ ' + mine.place + ' · ' + mine.chips + ' điểm</p>' : '';
    const MED = ['🥇', '🥈', '🥉'];
    return '<div class="tk-end' + (tvMode ? ' tv' : '') + '" style="--ago:-' + born('end' + v.game + (tvMode ? 'tv' : '')) + 'ms"><div class="tk-rays"></div><div class="tk-endl">' +
      '<img class="tk-dragon" src="' + ART + 'dragon.webp' + AV + '" alt="" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'tk-dragon emo\',textContent:\'🐉\'}))">' +
      '<h2 class="tk-stamp">' + title + '</h2><p class="tk-endsub">' + (v.why === 'host' ? 'Ván kết thúc sớm' : 'Cá chép đã vượt Long Môn') + '</p>' + meLine +
      '<ol class="tk-final">' + ranked.map((p, i) => '<li class="' + (p.name === v.me ? 'me' : '') + (p.place === 1 ? ' first' : '') + '" style="--i:' + i + '"><span>' + (MED[p.place - 1] || p.place) + '</span>' + carp(v, p.name) + '<b>' + esc(p.name) + '</b><em>' + p.chips + '</em></li>').join('') + '</ol>' + (tvMode ? '' : '<div class="tk-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div>') + '</div>' +
      (v.history && v.history.length ? '<div class="tk-endr' + (tvMode && v.history.length > 3 ? ' roll" style="--roll:' + v.history.length * 4 + 's' : '') + '"><h3 class="tk-galh">Những câu chuyện của ván này</h3>' + gallery(v) + '</div>' : '') + '</div>';
  }

  /* ---------- sounds and moments ---------- */
  function events(evs, v, ctx, first, tvMode) {
    if (first) return;
    const A = K(), CT = C(), me = v.me, quiet = !tvMode && v.tvs;
    evs.forEach(e => {
      if (e.type === 'round') {
        if (!quiet) A.sfx('turn', 0.6);
        if (e.teller === me && !tvMode) { A.sfx('yourturn', 0.8); ctx && ctx.buzz && ctx.buzz([60, 40, 60]); }
      } else if (e.type === 'tell') { if (!quiet || e.who === me) { A.sfx('flick', 0.7); setTimeout(() => A.sfx('snap', 0.6), 120); } if (!tvMode && e.who !== me && ctx && ctx.buzz) ctx.buzz([40]); }
      else if (e.type === 'picked') { if (tvMode || e.who === me) A.sfx('snap', 0.55); else if (!quiet) A.sfx('tick', 0.6); }
      else if (e.type === 'skip') { if (!quiet || e.who === me) A.sfx('skip', 0.6); if (tvMode || e.who !== me) A.toast('⏰ ' + esc(e.who) + ' hết giờ: lượt kể chuyển sang người sau'); }
      else if (e.type === 'reshuffle') { if (!quiet) A.sfx('shuffle', 0.6); }
      else if (e.type === 'reveal') { // the gong, then each card turns over
        if (!quiet) { A.sfx('shuffle', 0.6); setTimeout(() => A.sfx('gong', 0.5), 350); }
        if (!quiet) for (let i = 0; i < e.n; i++) setTimeout(() => A.sfx('flip', 0.55), 500 + i * (v.revealEach || 600));
        if (!tvMode && ctx && ctx.buzz) ctx.buzz([40]);
      } else if (e.type === 'voted') { if (tvMode || e.who === me) A.sfx('chip', 0.5); else if (!quiet) A.sfx('tick', 0.6); }
      else if (e.type === 'score') {
        const n = (v.result && v.result.cards || []).reduce((a, x) => a + x.votes.length, 0);
        if (!quiet) for (let i = 0; i < n; i++) setTimeout(() => A.sfx('chip', 0.45), 300 + i * 160);
        const at = 500 + n * 160;
        const mine = e.teller === me, gain = e.gain && me ? e.gain[me] : 0;
        setTimeout(() => {
          if (e.kind === 'some') { // the storyteller's perfect round: the big moment of the game
            // the usual Dixit outcome: a medium moment for the room, the big one only on the storyteller's own phone
            if (!quiet || mine) A.sfx('win', mine ? 0.9 : 0.5);
            if (mine) CT && CT.confetti(70); else if (tvMode) CT && CT.confetti(24);
          } else { // too obvious or too obscure: the storyteller gets the grey rain
            if (!quiet || mine) A.sfx('skip', 0.7);
            if (mine) CT && CT.shake(1, true);
          }
          if (!quiet) setTimeout(() => A.sfx('splash', 0.6), 700);
          if (!tvMode && gain && ctx && ctx.buzz) ctx.buzz([50]);
        }, at);
      } else if (e.type === 'gameover') { // the room's moment lives on the TV; a phone with a TV watching only celebrates its own win
        const won = (e.winners || [e.winner]).indexOf(me) >= 0;
        if (tvMode || !quiet || won) { A.sfx('roar', 0.9); setTimeout(() => A.sfx('win', 0.9), 900); }
        if (tvMode || won || !quiet) { CT && CT.confetti(won || tvMode ? 140 : 40); CT && CT.shake(2, false); }
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'tk-guide') { tk.guide = !tk.guide; ctx.render(); return; }
    if (a === 'tk-board') { tk.board = !tk.board; tk.endAsk = 0; ctx.render(); return; }
    if (a === 'tk-endgame') { if (!tk.endAsk) { tk.endAsk = 1; ctx.render(); setTimeout(() => { tk.endAsk = 0; ctx.render(); }, 4000); } else { tk.board = false; ctx.send({ type: 'endgame' }); } return; }
    if (a === 'tk-ready') { ctx.send({ type: 'ready' }); return; }
    if (a === 'tk-zoom') { tk.zoom = el.dataset.c; K().sfx('flip', 0.4); ctx.render(); return; }
    if (a === 'tk-unzoom') { tk.zoom = null; ctx.render(); return; }
    if (a === 'tk-zprev' || a === 'tk-znext') { const l = zoomList(v), i = l.indexOf(tk.zoom); tk.zoom = l[(i + (a === 'tk-znext' ? 1 : -1) + l.length) % l.length]; ctx.render(); return; }
    if (!v) return;
    if (a === 'tk-pick' || a === 'tk-look') { // tap to choose; tap the chosen one again to see it big
      const c = el.dataset.c;
      if (tk.sel === c) { tk.zoom = c; ctx.render(); return; }
      tk.sel = c; K().sfx('flip', 0.5); ctx.render(); return;
    }
    if (a === 'tk-tell' && tk.sel && v.isTeller) { const inp = document.getElementById('tk-clue'); if (inp) tk.clue = inp.value; ctx.send({ type: 'tell', card: tk.sel, clue: tk.clue }); tk.sel = null; return; }
    if (a === 'tk-give' && tk.sel) { const c = tk.sel; tk.sel = null; ctx.send({ type: 'pick', card: c }); return; }
    if (a === 'tk-unpick') { K().sfx('flip', 0.4); ctx.send({ type: 'unpick', card: el.dataset.c }); return; }
    if (a === 'tk-zpick') { tk.sel = tk.zoom; tk.zoom = null; ctx.render(); return; }
    if (a === 'tk-zgive') { const c = tk.zoom; tk.zoom = null; tk.sel = null; ctx.send({ type: 'pick', card: c }); return; }
    if (a === 'tk-zvote') { const c = tk.zoom; tk.zoom = null; tk.voteSel = null; K().sfx('chip', 0.7); ctx.send({ type: 'vote', card: c }); return; }
    if (a === 'tk-vote') { const c = el.dataset.c; if (tk.voteSel === c) { tk.zoom = c; ctx.render(); return; } tk.voteSel = c; K().sfx('flip', 0.5); ctx.render(); return; }
    if (a === 'tk-cast' && tk.voteSel) { const c = tk.voteSel; tk.voteSel = null; K().sfx('chip', 0.7); ctx.send({ type: 'vote', card: c }); }
  }
  // swipe between paintings in the big view
  let sx = null;
  document.addEventListener('touchstart', e => { sx = e.target.closest && e.target.closest('.tk-zoomed') ? e.touches[0].clientX : null; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (sx == null || !tk.zoom || !tk.render) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) < 50) return;
    const v = tk.lastV, l = v ? zoomList(v) : []; if (l.length < 2) return; const i = l.indexOf(tk.zoom); tk.zoom = l[(i + (dx < 0 ? 1 : -1) + l.length) % l.length]; tk.render();
  });
  // the clue box keeps what you type (re-renders rebuild the input)
  document.addEventListener('input', e => { if (e.target && e.target.id === 'tk-clue') tk.clue = e.target.value; });

  window.TranhKeUI = {
    phone, tvHTML, onAct, phoneModal,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rr) => { if (rr) tk.tvRender = rr; const L0 = tk.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); tk.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML: (v, attr) => { const o = v.tkOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o); return '<div class="pk-opts">' + R('target', 'Long Môn', [[10, '10 điểm'], [20, '20 điểm'], [30, '30 điểm']]) + R('tellSec', 'Giờ kể', [[60, '60s'], [90, '90s'], [120, '120s']]) + R('pickSec', 'Giờ góp', [[45, '45s'], [60, '60s'], [90, '90s']]) + R('voteSec', 'Giờ bầu', [[30, '30s'], [45, '45s'], [60, '60s']]) + '</div>'; },
    rulesHTML: rules
  };
})();
