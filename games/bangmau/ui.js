/* Bảng Màu: the phone and the big screen. Vietnamese only.
   Phone (one screen): the seats strip (each player's porcelain pawn, score, ✓), the cue line (who gives cues, the words),
   the whole colour board (tap a region), and under it the zoom lens (9 × 6 squares): tap a square to pick it (a ghost
   pawn), then "Đặt ở F12" (NAM-NGU §5a). The Người Gợi Ý picks one of four colour cards in the lens slot and types the cue
   in the button row. Reveal: the lens centres on the target, the second pawns drop, the frame drops, points pop far → near.
   Big screen: the studio wall, the board big with every pawn, the cue on top, the players down the side.
   The shell routes data-act="bm-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const B = () => window.BangMau;
  const ART = 'art/bangmau/', AV = '?v=1';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const COLS = 30, ROWS = 16, LW = 9, LH = 6;
  const HAT = { nonla: '#d8322a', beret: '#2a3f8f', crown: '#e8b420', sprout: '#4caf50', tiger: '#f08a24', wizard: '#7b3fb0', tophat: '#2a2a2a', bun: '#ec6fa0', bobble: '#4aa8e8', boater: '#b07a3a' };
  const bm = { guide: false, card: null, ghost: null, lens: null, lensKey: '', word: '', born: {}, seen: 0, render: null, rerender: null, autoT: 0, autoKey: '', scoreT: 0, histOpen: false, times: 0 }; // times: cue turns each in this room, 0 = by table size
  const born = key => { const t = bm.born[key] || (bm.born[key] = Date.now()); return Date.now() - t; };
  const since = (v, ago) => Date.now() - ((v.receivedAt || Date.now()) - (ago || 0));
  const colOf = i => i % COLS, rowOf = i => Math.floor(i / COLS);
  const coord = i => 'ABCDEFGHIJKLMNOP'[rowOf(i)] + (colOf(i) + 1);
  const color = i => (B() ? B().COLORS[i] : '#888');
  const dark = i => (B() ? B().darkCell(i) : true);
  const meOf = v => v.players.find(p => p.name === v.me);
  const pOf = (v, n) => v.players.find(p => p.name === n) || {};
  const pawnImg = (pawn, cls) => '<img class="bm-pimg ' + (cls || '') + '" src="' + ART + 'pawn-' + pawn + '.webp' + AV + '" alt="" draggable="false">';
  const isGuess = v => v.stage === 'guess1' || v.stage === 'guess2';
  const isCue = v => v.stage === 'cue1' || v.stage === 'cue2';
  const kOf = v => (v.stage === 'guess2' || v.stage === 'cue2' || v.stage === 'reveal' ? 1 : 0);
  const T = () => B() || { DONE_MS: 900, DROP_MS: 1400, FRAME_AT: 1500, POP_AT: 2500 };
  const short = n => { const s = String(n); return s.length > 6 ? s.slice(0, 5) + '…' : s; };
  const nameOf = (v, n) => (n === v.me ? 'Bạn' : esc(n));
  const delay = ms => 'animation-delay:' + Math.round(ms) + 'ms';

  /* ---------- the moment's timing ---------- */
  // when each scoring pawn pops (ms after the reveal started); the Người Gợi Ý's points land after the last one
  const popAt = (v, idx) => T().POP_AT + idx * ((v.last && v.last.step) || 0);
  const popsEnd = v => popAt(v, v.last ? v.last.pops.length : 0) + 200;
  const shownScore = (v, p) => (v.stage === 'reveal' && since(v, v.stageAgo) < popsEnd(v) ? p.score - (p.gain || 0) : p.score);
  function arm(v, re) { // whoever draws the reveal books the redraw that lands the scores (a reload never gets stuck)
    clearTimeout(bm.scoreT); if (!re || v.stage !== 'reveal') return;
    const left = popsEnd(v) - since(v, v.stageAgo); if (left > 0) bm.scoreT = setTimeout(() => re(), left + 30);
  }

  /* ---------- the board ---------- */
  // the 480 squares never change: built once and frozen (data-keep); everything that moves sits on top, placed in %
  function grid(tap) {
    let h = '<div class="bm-grid" data-key="g' + (tap ? 't' : '') + '" data-keep="g' + (tap ? 't' : '') + '">';
    for (let i = 0; i < COLS * ROWS; i++) h += '<i style="background:' + color(i) + '"' + (tap ? ' data-act="bm-ov" data-i="' + i + '"' : '') + '></i>';
    return h + '</div>';
  }
  const pos = (i, c0, r0, w, h) => 'left:' + ((colOf(i) - c0 + 0.5) / w * 100).toFixed(3) + '%;top:' + ((rowOf(i) - r0 + 0.5) / h * 100).toFixed(3) + '%';
  // the frame: the 3×3 scoring square (solid) and the ring that touches it (dashed), dropped onto the target
  function frame(v, t, c0, r0, w, h, key, drop, still) {
    const st = 'left:' + ((colOf(t) - c0 - 1) / w * 100).toFixed(3) + '%;top:' + ((rowOf(t) - r0 - 1) / h * 100).toFixed(3) + '%;width:' + (3 / w * 100).toFixed(3) + '%;height:' + (3 / h * 100).toFixed(3) + '%';
    const anim = drop == null || still ? 'animation:none' : delay(drop);
    return '<span class="bm-frame' + (drop == null ? ' calm' : '') + '" data-key="' + key + '" data-keep="' + key + '" style="' + st + ';' + anim + '"><i class="bm-ring"></i><i class="bm-tgt"></i></span>';
  }
  // every pawn on the board: (name, k, cell), stacked a little when they share a square
  function pawnList(v) {
    const out = [], cnt = {};
    v.players.forEach(p => { const a = v.pawns[p.name]; if (!a) return; a.forEach((i, k) => { if (i == null) return; const j = cnt[i] = (cnt[i] || 0) + 1; out.push({ n: p.name, pawn: p.pawn, k, i, j }); }); });
    out.forEach(x => { x.of = cnt[x.i]; });
    return out;
  }
  // how a pawn enters: the first pawns drop at the start of cue 2, the second at the reveal, one after another
  function dropStyle(v, x, idx) {
    const k1 = x.k === 0 && v.stage === 'cue2', k2 = x.k === 1 && v.stage === 'reveal';
    if (!k1 && !k2) return 'animation:none';
    const el = since(v, v.stageAgo) - idx * 110 - 150;
    return el > 900 ? 'animation:none' : delay(-el);
  }
  function pawns(v, c0, r0, w, h, small) {
    const list = pawnList(v); let n1 = 0, n2 = 0;
    return list.map(x => {
      const idx = x.k ? n2++ : n1++;
      if (colOf(x.i) < c0 || colOf(x.i) >= c0 + w || rowOf(x.i) < r0 || rowOf(x.i) >= r0 + h) return ''; // only pawns inside the window
      const off = x.of > 1 ? (x.j - (x.of + 1) / 2) * 34 : 0;
      const key = 'pw' + v.round + x.n + x.k + (small ? 's' : '');
      const mine = x.n === v.me, old = (v.stage === 'cue2' || v.stage === 'guess2') && x.k === 0 && !mine;
      let fx = '', fd = 0;
      if (v.stage === 'reveal' && v.last && v.target != null) {
        const el = since(v, v.stageAgo), pts = ((v.last.per || {})[x.n] || [])[x.k];
        if (x.i === v.target) { fx += ' aside'; fd = T().FRAME_AT + 250 - el; }
        const pi = v.last.pops.findIndex(q => q.n === x.n && q.k === x.k);
        if (pts === 3 && pi >= 0) { fx += ' yay'; fd = popAt(v, pi) - el; } else if (!pts && x.k === 1) { fx += ' meh'; fd = T().POP_AT - el; }
      }
      const hid = !small && isGuess(v) && bm.ghost === x.i && !mine;
      return '<span class="bm-pawn' + (mine ? ' me' : '') + (x.k ? ' k2' : '') + (old ? ' old' : '') + (hid ? ' hid' : '') + fx + '" data-key="' + key + '" data-pn="' + esc(x.n) + x.k + '" style="' + pos(x.i, c0, r0, w, h) + ';--off:' + off + '%;--hat:' + HAT[x.pawn] + (fx ? ';--fd:' + Math.round(fd) + 'ms' : '') + '">' +
        '<span class="bm-pin" style="' + dropStyle(v, x, idx) + '"><i class="bm-foot"></i>' + pawnImg(x.pawn) + '</span></span>';
    }).join('');
  }
  // points popping on the pawns (far → near), the bull's-eye last
  const POP_LIFE = 1500; // a badge pops on the square, holds, then flies off to its seat (the seat's gain is the readout)
  function pops(v, c0, r0, w, h) {
    if (v.stage !== 'reveal' || !v.last) return '';
    const el = since(v, v.stageAgo), stack = {};
    return v.last.pops.map((x, idx) => {
      const i = (v.pawns[x.n] || [])[x.k]; if (i == null) return '';
      const j = stack[i] = (stack[i] || 0) + 1; // coincident hits stack upwards
      if (colOf(i) < c0 || colOf(i) >= c0 + w || rowOf(i) < r0 || rowOf(i) >= r0 + h) return '';
      const t = popAt(v, idx) - el; if (t < -POP_LIFE) return '';
      const key = 'pp' + v.round + x.n + x.k + '@' + c0 + '-' + r0 + '-' + w;
      return '<b class="bm-pop p' + x.p + '" data-key="' + key + '" data-keep="' + key + '" data-pp="' + esc(x.n) + x.k + '" style="' + pos(i, c0, r0, w, h) + ';--j:' + (j - 1) + ';--hat:' + HAT[pOf(v, x.n).pawn] + ';' + delay(t) + '"><i class="bm-phd">' + pawnImg(pOf(v, x.n).pawn) + '</i>+' + x.p + '</b>';
    }).join('');
  }
  function answer(v, c0, r0, w, h) {
    if (v.stage !== 'reveal' || v.target == null) return '';
    const t = v.target; if (colOf(t) < c0 || colOf(t) >= c0 + w || rowOf(t) < r0 || rowOf(t) >= r0 + h) return '';
    const el = since(v, v.stageAgo);
    return '<span class="bm-ans" data-key="an' + v.round + '@' + c0 + '-' + r0 + '" style="' + pos(t, c0, r0, w, h) + ';background:' + color(t) + ';' + delay(T().FRAME_AT + 250 - el) + '"></span>';
  }
  const labelsTop = (c0, w, every) => '<div class="bm-ctop" style="--w:' + w + '">' + Array.from({ length: w }, (_, k) => { const c = c0 + k + 1; return '<span>' + (!every || c === 1 || c % every === 0 ? c : '') + '</span>'; }).join('') + '</div>';
  const labelsLeft = (r0, h) => '<div class="bm-rleft" style="--h:' + h + '">' + Array.from({ length: h }, (_, k) => '<span>' + 'ABCDEFGHIJKLMNOP'[r0 + k] + '</span>').join('') + '</div>';

  /* ---------- phone ---------- */
  function lensFor(v) {
    // where the lens looks: the target on a reveal or for the Người Gợi Ý; your first pawn for the second guess; the middle
    const me = v.pawns[v.me] || [], k = kOf(v), key = v.round + ':' + v.stage + ':' + (v.giverMe ? 'g' : '') + (isGuess(v) && me[k] != null ? 'p' : '');
    if (key !== bm.lensKey) {
      bm.lensKey = key;
      let ctr = null;
      if (v.target != null && (v.stage === 'reveal' || v.giverMe)) ctr = v.target;
      else if (isGuess(v) && me[k] != null) ctr = me[k];
      else if (v.stage === 'guess2' || v.stage === 'cue2') ctr = me[0] != null ? me[0] : null;
      if (ctr != null) centre(ctr); else if (!bm.lens || v.stage === 'cue1' || v.stage === 'guess1') bm.lens = { c: 10, r: 5 };
    }
    return bm.lens;
  }
  function centre(i) { bm.lens = { c: Math.max(0, Math.min(COLS - LW, colOf(i) - 4)), r: Math.max(0, Math.min(ROWS - LH, rowOf(i) - 2)) }; }
  function overview(v) {
    const L = bm.lens, k = kOf(v), mine = v.pawns[v.me] || [], el = since(v, v.stageAgo);
    const ghost = bm.ghost != null && isGuess(v) && mine[k] == null ? '<span class="bm-ghost" style="' + pos(bm.ghost, 0, 0, COLS, ROWS) + '"></span>' : '';
    const tgt = v.target != null ? frame(v, v.target, 0, 0, COLS, ROWS, 'ofr' + v.round + (v.stage === 'reveal' ? 'r' : ''), v.stage === 'reveal' ? T().FRAME_AT - el : null, v.stage === 'reveal' && el > T().FRAME_AT + 900) : '';
    const cards = v.giverMe && v.stage === 'cue1' ? v.cards.map((i, n) => '<span class="bm-cdot' + (bm.card === n ? ' on' : '') + '" style="' + pos(i, 0, 0, COLS, ROWS) + '">' + (n + 1) + '</span>').join('') : '';
    const lens = L && v.stage !== 'cue1' && !onTarget(v, L) ? '<span class="bm-lrect" style="left:' + (L.c / COLS * 100) + '%;top:' + (L.r / ROWS * 100) + '%;width:' + (LW / COLS * 100) + '%;height:' + (LH / ROWS * 100) + '%"></span>' : '';
    return '<div class="bm-ov">' + labelsTop(0, COLS, 5) + labelsLeft(0, ROWS) + '<div class="bm-board">' + grid(true) +
      '<div class="bm-over">' + tgt + cards + pawns(v, 0, 0, COLS, ROWS, true) + ghost + lens + '</div></div></div>';
  }
  function lens(v) {
    const L = bm.lens, k = kOf(v), mine = v.pawns[v.me] || [], me = meOf(v);
    const can = isGuess(v) && !v.beat && me && !me.gone && !v.giverMe && mine[k] == null;
    let cells = '';
    for (let r = L.r; r < L.r + LH; r++) for (let c = L.c; c < L.c + LW; c++) {
      const i = r * COLS + c, picked = can && bm.ghost === i, own1 = k === 1 && mine[0] === i && can;
      cells += '<i class="' + (picked ? 'pk' : '') + (own1 ? ' no' : '') + (dark(i) ? ' dk' : '') + '" style="background:' + color(i) + '"' + (can && !own1 ? ' data-act="bm-pick" data-i="' + i + '"' : '') + '></i>';
    }
    const ghost = can && bm.ghost != null && colOf(bm.ghost) >= L.c && colOf(bm.ghost) < L.c + LW && rowOf(bm.ghost) >= L.r && rowOf(bm.ghost) < L.r + LH
      ? '<span class="bm-ghost big" style="' + pos(bm.ghost, L.c, L.r, LW, LH) + '"><i class="bm-gdoll">' + pawnImg(me.pawn) + '</i></span>' : '';
    const st = v.stage, el = since(v, v.stageAgo);
    const fr = v.target != null && colOf(v.target) >= L.c - 2 && colOf(v.target) <= L.c + LW + 1 && rowOf(v.target) >= L.r - 2 && rowOf(v.target) <= L.r + LH + 1
      ? frame(v, v.target, L.c, L.r, LW, LH, 'lfr' + v.round + (st === 'reveal' ? 'r' : '') + L.c + '-' + L.r, st === 'reveal' ? T().FRAME_AT - el : null, st === 'reveal' && el > T().FRAME_AT + 900) : '';
    return '<div class="bm-lens' + (can ? ' can' : '') + (can && bm.ghost == null ? ' hint' : '') + (v.stage === 'cue1' || onTarget(v, L) ? ' ont' : '') + '" data-bm-lens="1">' + labelsTop(L.c, LW) + labelsLeft(L.r, LH) +
      '<div class="bm-lboard"><div class="bm-lgrid">' + cells + '</div><div class="bm-over bm-clip">' + fr + '</div><div class="bm-over">' + pawns(v, L.c, L.r, LW, LH, false) + answer(v, L.c, L.r, LW, LH) + ghost + pops(v, L.c, L.r, LW, LH) + '</div></div></div>';
  }
  const onTarget = (v, L) => v.target != null && colOf(v.target) >= L.c && colOf(v.target) < L.c + LW && rowOf(v.target) >= L.r && rowOf(v.target) < L.r + LH;
  // the Người Gợi Ý's four colour cards (in the lens slot), each with its square's address
  function cards(v) {
    return '<div class="bm-cards">' + v.cards.map((i, n) => '<button class="bm-card' + (bm.card === n ? ' on' : '') + '" data-act="bm-card" data-n="' + n + '" data-key="cd' + v.round + n + '">' +
      '<span class="bm-sw" style="background:' + color(i) + '"><i>' + (n + 1) + '</i></span><b>' + coord(i) + '</b></button>').join('') + '</div>' +
      '<p class="bm-ctip">' + (bm.card != null ? 'Gõ một từ gợi ý' : 'Chọn một thẻ màu · chỉ bạn thấy') + '</p>';
  }
  function thinking(v) {
    return '<div class="bm-think"><img src="' + ART + 'mascot-think.webp' + AV + '" alt="" onerror="this.remove()"><p><b>' + esc(v.giver) + '</b> đang chọn màu và nghĩ gợi ý…</p></div>';
  }
  function seats(v, tv) {
    const st = v.stage, k = st === 'guess2' ? 1 : 0;
    return '<div class="bm-seats n' + v.players.length + (tv ? ' tv' : '') + '">' + v.players.map(p => {
      const giver = p.name === v.giver && v.phase === 'play', done = isGuess(v) && p.placed[k], gain = st === 'reveal' && p.gain && since(v, v.stageAgo) >= popsEnd(v);
      return '<div class="bm-seat' + (p.name === v.me ? ' me' : '') + (giver ? ' giver' : '') + (p.gone ? ' gone' : '') + '" data-key="st-' + esc(p.name) + '">' +
        '<span class="bm-sp">' + pawnImg(p.pawn) + (giver ? '<i class="bm-brush" aria-label="Người gợi ý">🖌️</i>' : '') + (done ? '<i class="bm-tick">✓</i>' : '') +
        (gain ? '<em class="bm-gain" data-key="gn' + v.round + '" data-keep="gn' + v.round + '">+' + p.gain + '</em>' : '') + '</span>' +
        '<small>' + esc(tv ? p.name : short(p.name)) + '</small><b>' + shownScore(v, p) + '</b></div>';
    }).join('') + '</div>';
  }
  function cueLine(v, tv) {
    const c = v.cues, chip = (w, k, auto) => '<span class="bm-word k' + k + '" data-key="w' + v.round + k + '-' + esc(w) + '">' + (auto ? '<i title="Bàn gợi ý thay">⏰</i>' : '') + esc(w) + '</span>';
    const words = c.length ? c.map((w, k) => chip(w, k, v.auto[k])).join('<i class="bm-arr">›</i>') : '<span class="bm-wait">' + (v.giverMe && !tv ? 'Lượt bạn gợi ý' : '…') + '</span>';
    const ans = v.stage === 'reveal' && v.target != null ? '<i class="bm-arr bm-eq" style="' + delay(T().FRAME_AT + 250 - since(v, v.stageAgo)) + '">=</i><span class="bm-answ" data-key="aw' + v.round + '" style="background:' + color(v.target) + ';' + delay(T().FRAME_AT + 250 - since(v, v.stageAgo)) + '"></span>' : '';
    return '<div class="bm-cue' + (tv ? ' tv' : '') + '"><span class="bm-rnd">' + (v.round + 1) + '/' + v.rounds + '</span>' +
      '<span class="bm-giver">' + pawnImg(pOf(v, v.giver).pawn || 'nonla', 'gv') + (tv ? '<b>' + esc(v.giver) + '</b>' : '') + '</span><span class="bm-words">' + words + ans + '</span>' +
      (tv ? '' : '<i class="fab-spot" aria-hidden="true"></i>') + '</div>';
  }
  function low(v) {
    if (v.giverMe && v.stage === 'cue1') return '<div class="bm-low">' + cards(v) + '</div>';
    if (v.stage === 'cue1') return '<div class="bm-low">' + thinking(v) + '</div>';
    return '<div class="bm-low">' + lens(v) + '</div>';
  }
  function phone(v, ctx) {
    bm.times = v.rounds / v.players.length;
    bm.render = ctx.render;
    if (v.phase === 'over') { requestAnimationFrame(() => fitEnd(ctx)); return '<section class="pk-ph bm over">' + endHTML(v, false) + '</section>'; }
    if (!(v.giverMe && v.stage === 'cue1')) bm.card = null;
    const gk = v.round + ':' + v.stage; if (bm.ghostKey !== gk) { bm.ghostKey = gk; bm.ghost = null; bm.word = ''; }
    lensFor(v); arm(v, ctx.render); autoPlace(v, ctx);
    return '<section class="pk-ph bm st-' + v.stage + '">' +
      '<div class="bm-top">' + seats(v, false) + '<button class="pk-guide-btn" data-act="bm-guide">Luật</button></div>' +
      cueLine(v, false) + overview(v) + low(v) + '<div class="pk-act">' + actions(v) + '</div></section>';
  }
  // the end must fit the screen: first drop the mini board, then fold rounds until the list shows whole rows only
  function fitEnd(ctx) {
    if (bm.histOpen) return;
    const ol = document.querySelector('.pk-ph.bm.over .bm-ehist ol'); if (!ol) return;
    if (ol.scrollHeight - ol.clientHeight <= 1) return;
    if (bm.mini) {
      const mb = document.querySelector('.pk-ph.bm.over .bm-emini .bm-board'), over = ol.scrollHeight - ol.clientHeight;
      const hNow = mb ? mb.offsetHeight : 0, want = hNow - over - 6;
      if (mb && want >= 56 && want < hNow) { bm.miniH = want; ctx.render(); return; }
      bm.mini = false; ctx.render(); return;
    }
    const li = ol.querySelector('li'); if (!li) return;
    const rh = li.offsetHeight + 4, fit = Math.max(1, Math.floor((ol.clientHeight + 4) / rh)), now = ol.children.length;
    if (fit >= now) return;
    bm.fitRows = fit; ctx.render();
  }
  // the clock presses "Đặt" for you when a square is picked: the pawn goes where your ghost stands
  function autoPlace(v, ctx) {
    const k = kOf(v), mine = v.pawns[v.me] || [], key = v.round + ':' + v.stage + ':' + bm.ghost;
    if (!(isGuess(v) && !v.beat && bm.ghost != null && mine[k] == null && v.ms != null)) { clearTimeout(bm.autoT); bm.autoKey = ''; return; }
    if (bm.autoKey === key) return;
    bm.autoKey = key; clearTimeout(bm.autoT);
    const end = (v.receivedAt || Date.now()) + v.ms;
    bm.autoT = setTimeout(() => { if (bm.ghost != null) ctx.send({ type: 'place', i: bm.ghost }); }, Math.max(0, end - Date.now() - 600));
  }
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clock = lab => (lab && v.ms != null && v.msTotal && !v.beat ? A.tbar(end, v.msTotal, lab) : '');
    const wait = t => '<div class="pk-wait-row"><span>' + t + '</span></div>';
    const row = (inner, lab) => '<div class="pk-turn">' + clock(lab) + inner + '</div>';
    const st = v.stage, k = kOf(v), mine = v.pawns[v.me] || [];
    const guessing = v.players.filter(p => !p.gone && p.name !== v.giver), left = guessing.filter(p => !p.placed[k]);
    if (v.beat) return row(wait('<b>' + (left.length ? 'Hết giờ!' : 'Đủ quân!') + '</b> ' + (k ? 'Lật khung…' : 'Lật quân…')));
    if (isCue(v)) {
      if (v.giverMe) {
        const ready = k || bm.card != null;
        return row('<div class="bm-cin"><input id="bm-word" maxlength="24" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" placeholder="' + (k ? 'Tối đa hai từ' : 'Không tên màu') + '" value="' + esc(bm.word) + '"' + (ready ? '' : ' disabled') + '>' +
          '<button class="btn" data-act="bm-send"' + (ready ? '' : ' disabled') + '>Gửi</button></div>', 'Hết giờ: bàn gợi ý thay');
      }
      return row(wait(k ? '<b>' + esc(v.giver) + '</b> thêm gợi ý thứ hai' : 'Có gợi ý là tới lượt bạn đoán'), 'Hết giờ: bàn gợi ý thay');
    }
    if (isGuess(v)) {
      if (v.giverMe) return row(wait('Mọi người đặt quân · ' + (guessing.length - left.length) + '/' + guessing.length), 'Hết giờ: lật quân');
      if (mine[k] == null) {
        const g = bm.ghost;
        if (g == null) return row(wait('👆 Chạm vào bảng màu để chọn ô' + (k ? ' thứ hai' : '')), 'Hết giờ: mất quân này');
        return '<div class="pk-turn"><div class="pk-btns cols1"><button class="btn timed bm-placebtn" data-act="bm-place">' + (v.ms != null && v.msTotal ? A.ring(end, v.msTotal) : '') + '<span class="bm-bsw" style="background:' + color(g) + '"></span>Đặt ở ' + coord(g) + '</button></div></div>';
      }
      return row(wait('Đã đặt · chờ ' + (left.length === 1 ? '<b>' + esc(left[0].name) + '</b>' : left.length + ' người')), 'Hết giờ: lật quân');
    }
    if (st === 'reveal') {
      const nx = v.round + 1 < v.rounds, landed = since(v, v.stageAgo) >= popsEnd(v);
      return row(wait(!landed ? 'Khung rơi…' : nx ? 'Lượt sau sắp tới' : 'Hết ván'));
    }
    return '';
  }

  /* ---------- rules ---------- */
  function rules() {
    const sw = (i, t) => '<span class="bm-rsw" style="background:' + color(i) + '"><b>' + t + '</b></span>';
    return '<div class="pk-rules bm-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Bảng Màu</b>. 3–10 người. Bảng có 480 ô màu: ngang là sắc màu, dọc từ nhạt tới đậm, đánh dấu A–P và 1–30.</p>' +
      '<p><b>Người Gợi Ý</b> (đổi theo vòng ghế) bí mật chọn một trong 4 thẻ màu, rồi gõ <b>một từ</b>. Không nói tên màu (đỏ, xanh, vàng…), số hay toạ độ, không lặp gợi ý đã dùng.</p>' +
      '<p>Mọi người đặt quân lên ô mình đoán; quân được lật cùng lúc. Người Gợi Ý thêm gợi ý thứ hai, <b>tối đa hai từ</b> (không dùng “hơn”), rồi mọi người đặt quân thứ hai.</p>' +
      '<p><b>Lật khung:</b> khung 3×3 rơi xuống quanh ô đáp án.</p>' +
      '<div class="bm-rex"><span>' + sw(132, '3') + '<small>đúng ô</small></span><span>' + sw(133, '2') + '<small>trong khung</small></span><span>' + sw(134, '1') + '<small>sát khung</small></span></div>' +
      '<p>Người Gợi Ý được <b>1 điểm</b> cho mỗi quân trong khung (bàn 3 người: 2 điểm), tối đa 9.</p>' +
      '<p><b>Hết ván:</b> ' + (bm.times === 1 ? 'mỗi người gợi ý một lần.' : bm.times === 2 ? 'mỗi người gợi ý hai lần.' : 'mỗi người gợi ý hai lần (3–6 người) hoặc một lần (7–10 người).') + ' Nhiều điểm nhất thắng.</p></div>';
  }
  function phoneModal() {
    if (bm.guide) return '<div class="modal-bg" data-act="bm-guide"><div class="modal bm-modal"><div class="bm-mscroll"><h3>🎨 Bảng Màu</h3>' + rules() + '</div><button class="btn ghost bm-close" data-act="bm-guide">Đóng</button></div></div>';
    return '';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    bm.times = v.rounds / v.players.length;
    arm(v, () => { if (bm.rerender) bm.rerender(); });
    if (v.phase === 'over') return '<main class="bm-tv over">' + bg() + endHTML(v, true) + '</main>';
    const st = v.stage, el = since(v, v.stageAgo), A = K();
    const lab = { cue1: 'Hết giờ: bàn gợi ý thay', cue2: 'Hết giờ: bàn gợi ý thay', guess1: 'Hết giờ: lật quân', guess2: 'Hết giờ: lật quân' }[st];
    const clock = lab && v.ms != null && v.msTotal && !v.beat ? A.tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, lab) : '';
    const allIn = !v.players.some(p => !p.gone && p.name !== v.giver && !p.placed[kOf(v)]);
    const say = v.beat ? (allIn ? 'Đủ quân!' : 'Hết giờ!') : st === 'cue1' ? esc(v.giver) + ' đang chọn màu…' : st === 'cue2' ? esc(v.giver) + ' thêm gợi ý…' : isGuess(v) ? 'Đặt quân trên điện thoại!' : st === 'reveal' ? revealLine(v) : '';
    const mascot = st === 'reveal' ? 'mascot-cheer' : isCue(v) ? 'mascot-think' : 'mascot-clue';
    const fr = v.target != null ? frame(v, v.target, 0, 0, COLS, ROWS, 'tfr' + v.round, st === 'reveal' ? T().FRAME_AT - el : null, st === 'reveal' && el > T().FRAME_AT + 900) : '';
    return '<main class="bm-tv st-' + st + '">' + bg() +
      '<header class="bm-thead"><img class="bm-tmascot" src="' + ART + mascot + '.webp' + AV + '" alt="" onerror="this.remove()">' + cueLine(v, true) + '<div class="bm-tright"><p class="bm-tsay">' + say + '</p><div class="bm-tclock">' + clock + '</div></div></header>' +
      '<div class="bm-tboard"><div class="bm-tbin' + tvZoom(v, true) + '">' + labelsTop(0, COLS) + labelsLeft(0, ROWS) + '<div class="bm-board"><div class="bm-zoom"' + tvZoom(v) + '>' + grid(false) + '<div class="bm-over">' + fr + pawns(v, 0, 0, COLS, ROWS, false) + answer(v, 0, 0, COLS, ROWS) + pops(v, 0, 0, COLS, ROWS) + '</div></div></div></div></div>' +
      '<aside class="bm-tside">' + seats(v, true) + '</aside></main>';
  }
  // the reveal is staged on the TV: the board zooms into the frame while the points pop, then back out
  // ... and briefly (1.7×) onto the first pawns as they drop at cue 2
  function tvZoom(v, lab) {
    const el = since(v, v.stageAgo);
    let c, r, from, dur, zs;
    if (v.stage === 'reveal' && v.target != null && v.last) { c = colOf(v.target); r = rowOf(v.target); from = T().FRAME_AT - 500; dur = popsEnd(v) + 1600 - from; zs = 2.5; }
    else if (v.stage === 'cue2') {
      const at = []; Object.keys(v.pawns).forEach(n => { const i = (v.pawns[n] || [])[0]; if (i != null) at.push(i); }); if (!at.length) return '';
      c = at.reduce((a, i) => a + colOf(i), 0) / at.length; r = at.reduce((a, i) => a + rowOf(i), 0) / at.length; from = 0; dur = 3400; zs = 1.7;
    } else return '';
    if (el > from + dur) return '';
    if (lab) return ' zm" style="--zd:' + dur + 'ms;--zl:' + (from - el) + 'ms'; // the A–P / 1–30 labels fade while zoomed (they no longer line up)
    return ' data-key="zm' + v.round + v.stage + '" style="--zs:' + zs + ';transform-origin:' + ((c + 0.5) / COLS * 100).toFixed(2) + '% ' + ((r + 0.5) / ROWS * 100).toFixed(2) + '%;animation:bmZoom ' + dur + 'ms cubic-bezier(.45,0,.3,1) both;' + delay(from - el) + '"';
  }
  function revealLine(v) {
    if (!v.last) return '';
    const ex = v.last.pops.filter(x => x.p === 3).map(x => x.n);
    return since(v, v.stageAgo) < popsEnd(v) ? '<span class="bm-tplate" style="background:' + color(v.target) + '"></span>Màu thật' : ex.length ? '🎯 ' + ex.map(esc).join(', ') + ' trúng phóc!' : esc(v.giver) + ' gợi ý được +' + v.last.gain;
  }
  const bg = () => '<div class="bm-bg"><img src="' + ART + 'bg.webp' + AV + '" alt="" onerror="this.remove()"></div>';

  /* ---------- the end: the ranking, every round's colour and cue, the highlights ---------- */
  function story(v) {
    const exact = {}, far = { d: -1 }, best = { gain: -1 };
    v.hist.forEach(h => {
      Object.keys(h.per).forEach(n => h.per[n].forEach((p, k) => { if (p === 3) exact[n] = (exact[n] || 0) + 1; const i = h.pawns[n][k]; if (i != null) { const d = B() ? B().dist(i, h.target) : 0; if (d > far.d) Object.assign(far, { d, n, h }); } }));
      if (h.gain > best.gain) Object.assign(best, { gain: h.gain, h });
    });
    const top = Object.keys(exact).sort((a, b) => exact[b] - exact[a]);
    return { eye: top.length ? { n: top[0], x: exact[top[0]] } : null, far: far.d >= 5 ? far : null, best: best.gain > 0 ? best : null };
  }
  function endHTML(v, tv) {
    const ranked = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || b.score - a.score);
    const W = v.winners || [], names = W.map(n => nameOf(v, n)), me = meOf(v), won = W.indexOf(v.me) >= 0;
    const title = (names.length > 1 ? names.slice(0, -1).join(', ') + ' và ' + names[names.length - 1] : names[0] || 'Hết ván') + (names.length ? ' thắng!' : '');
    const sub = v.why === 'host' ? 'Chủ phòng kết thúc sớm' : v.hist.length + ' lượt gợi ý';
    const ago = born('end' + v.game + (tv ? 't' : '')), n = ranked.length, MED = ['🥇', '🥈', '🥉'], tEnd = 500 + n * 240;
    // the ranking rolls in from the bottom up; the winner lands last, then the title stamps
    const rows = ranked.map((p, i) => '<li class="' + (p.name === v.me ? 'me' : '') + (p.place === 1 ? ' first' : '') + '" style="animation-delay:' + (300 + (n - 1 - i) * 240 - ago) + 'ms">' +
      '<span class="bm-med">' + (MED[p.place - 1] || p.place) + '</span>' + pawnImg(p.pawn) + '<b>' + esc(p.name) + '</b><em>' + p.score + '</em></li>').join('');
    const st = story(v), hl = [];
    if (st.eye) hl.push('<li><span>Mắt thần</span><b>' + esc(st.eye.n) + '</b><small>' + st.eye.x + ' lần trúng phóc</small></li>');
    if (st.best) hl.push('<li><span>Gợi ý hay nhất</span><b>' + esc(st.best.h.giver) + '</b><small>“' + esc(st.best.h.cues[0]) + '” · +' + st.best.gain + '</small></li>');
    if (st.far) hl.push('<li class="far"><span>Lạc trôi</span><b>' + esc(st.far.n) + '</b><small>cách ' + st.far.d + ' ô · “' + esc(st.far.h.cues[0]) + '”</small></li>');
    // every round: the colour, the cues, who gave them, who came closest (tight space: the rest folds into one row)
    // the phone shows as many rounds as really fit (measured after drawing, see fitEnd); the rest fold behind one button
    const fk = v.game + ':' + n + ':' + innerHeight; if (!tv && bm.fitKey !== fk) { bm.fitKey = fk; bm.fitRows = 99; bm.mini = n <= 5; bm.miniH = 0; }
    const maxRows = tv ? 8 : bm.fitRows, many = !tv && v.hist.length > maxRows, fold = many && !bm.histOpen;
    const tvCut = tv && v.hist.length > maxRows ? v.hist.length - maxRows + 1 : 0;
    const shown = tv ? v.hist.slice(tvCut) : fold ? v.hist.slice(0, maxRows) : v.hist;
    const list = shown.map(h => {
      const bestN = Object.keys(h.pts).sort((a, b) => h.pts[b] - h.pts[a])[0];
      return '<li><span class="bm-hsw" style="background:' + color(h.target) + '"><b class="' + (dark(h.target) ? 'dk' : '') + '">' + (h.round + 1) + '</b></span>' + pawnImg(pOf(v, h.giver).pawn || 'nonla', 'xs gv') +
        '<span class="bm-hcue">' + h.cues.map(c => '<span>' + esc(c) + '</span>').join(' › ') + '</span>' + (bestN && h.pts[bestN] ? '<em>' + pawnImg(pOf(v, bestN).pawn, 'xs') + '+' + h.pts[bestN] + '</em>' : '<em></em>') + '</li>';
    }).join('');
    const sum = tvCut ? '<li class="bm-hsum">Lượt 1–' + tvCut + ': ' + v.hist.slice(0, tvCut).map(h => esc(h.cues[0])).join(' · ') + '</li>' : '';
    const more = many ? '<div class="bm-hmore"><button data-act="bm-hist" aria-expanded="' + !!bm.histOpen + '">' + (bm.histOpen ? '▴ Thu gọn' : '▾ ' + (v.hist.length - maxRows) + ' lượt nữa') + '</button></div>' : '';
    // the board with every round's square ringed, its number on a tag beside it (the colour stays visible)
    const mini = '<div class="bm-emini"><div class="bm-board"' + (!tv && bm.miniH ? ' style="width:' + Math.round(bm.miniH * 1.875) + 'px;margin:0 auto"' : '') + '>' + grid(false) + '<div class="bm-over">' + v.hist.map(h => '<span class="bm-emk" style="' + pos(h.target, 0, 0, COLS, ROWS) + '"><b>' + (h.round + 1) + '</b></span>').join('') + '</div></div></div>';
    const head = '<div class="bm-ehead"><span class="bm-eart"><i class="bm-rays"></i><img src="' + ART + 'mascot-cheer.webp' + AV + '" alt="" onerror="this.remove()"></span><div class="bm-etx"><h2 class="bm-etitle" style="animation-delay:' + (tEnd - ago) + 'ms">' + title + '</h2><p>' + sub + '</p>' +
'</div>' + (tv ? '' : '<i class="fab-spot end-ok" aria-hidden="true"></i>') + '</div>';
    const wrap = '<div class="bm-end' + (tv ? ' tv' : '') + (bm.histOpen && !tv ? ' open' : '') + (ago > tEnd + 1500 ? ' calm' : '') + '">';
    const hist = '<section class="bm-ehist"><h4>Các lượt gợi ý</h4><ol>' + sum + list + '</ol>' + more + '</section>';
    if (tv) return wrap + '<div class="bm-el">' + head + '<ol class="bm-rank n' + n + '">' + rows + '</ol><ul class="bm-hl">' + hl.join('') + '</ul></div><div class="bm-er">' + mini + hist + '</div></div>';
    return wrap + head + '<ol class="bm-rank n' + n + '">' + rows + '</ol>' + (bm.mini && !bm.histOpen ? mini : '') + hist + '<ul class="bm-hl" style="--hn:' + Math.max(1, hl.length) + '">' + hl.join('') + '</ul><div class="bm-eback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div>';
  }

  /* ---------- moments ---------- */
  const later = (ms, f) => setTimeout(f, Math.max(0, ms));
  function jolt(sel, big) { document.querySelectorAll(sel).forEach(el => { if (el.animate) el.animate([{ transform: 'none' }, { transform: 'translate(0,' + (big ? 7 : 4) + 'px)' }, { transform: 'translate(0,-2px)' }, { transform: 'none' }], { duration: big ? 420 : 300, easing: 'ease-out' }); }); }
  function floatOn(sel, html, cls) {
    const t = document.querySelector(sel); if (!t) return; const r = t.getBoundingClientRect(); if (!r.width) return;
    const d = document.createElement('div'); d.className = 'bm-float ' + (cls || ''); d.innerHTML = html;
    d.style.left = Math.max(70, Math.min(innerWidth - 70, r.left + r.width / 2)) + 'px'; d.style.top = Math.max(80, r.top - 6) + 'px';
    document.body.appendChild(d); setTimeout(() => d.remove(), 1700);
  }
  // a point badge flies from its square to its player's seat
  function flyToSeat(base, x) {
    const b = document.querySelector(base + ' [data-pp="' + CSS.escape(x.n + x.k) + '"]'), st = document.querySelector(base + ' .bm-seat[data-key="st-' + CSS.escape(x.n) + '"] .bm-sp');
    if (!b || !st) return; const r0 = b.getBoundingClientRect(), r1 = st.getBoundingClientRect(); if (!r0.width || !r1.width) return;
    const d = document.createElement('div'); d.className = 'bm-fly p' + x.p; d.textContent = '+' + x.p; d.style.borderColor = getComputedStyle(b).getPropertyValue('--hat');
    d.style.left = (r0.left + r0.width / 2) + 'px'; d.style.top = (r0.top + r0.height / 2) + 'px'; document.body.appendChild(d);
    const dx = r1.left + r1.width / 2 - r0.left - r0.width / 2, dy = r1.top + r1.height / 2 - r0.top - r0.height / 2;
    if (!d.animate) { d.remove(); return; }
    d.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + dx * 0.5 + 'px), calc(-50% + ' + (dy * 0.5 - 40) + 'px)) scale(1.15)', opacity: 1, offset: 0.45 }, { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(.6)', opacity: 0.2 }], { duration: 700, easing: 'cubic-bezier(.5,0,.6,1)' }).onfinish = () => d.remove();
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, loud = tv || !quiet, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const base = tv ? '.bm-tv' : '.pk-ph.bm';
    evs.forEach(e => {
      if (e.type === 'round') { if (loud) A.sfx('turn', 0.5); if (!tv && e.giver === v.me) { A.sfx('yourturn', 0.8); buzz([60, 40, 60]); } }
      else if (e.type === 'cue') {
        if (loud) A.sfx(e.k ? 'blip' : 'gong', 0.5);
        if (!tv && e.by !== v.me) buzz([40]);
        later(60, () => { const w = document.querySelector(base + ' .bm-word.k' + e.k); if (w && w.animate) w.animate([{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 460, easing: 'cubic-bezier(.2,1.4,.5,1)' }); });
      }
      else if (e.type === 'placed') { if (tv) A.sfx('tick', 0.4); }
      else if (e.type === 'allin') { if (loud) A.sfx('blip', 0.5); }
      else if (e.type === 'show1') { for (let i = 0; i < v.players.length - 1; i++) later(150 + i * 110 + 380, () => { if (loud) A.sfx('chip', 0.35); }); }
      else if (e.type === 'reveal') {
        const re = tv ? bm.rerender : bm.render;
        for (let i = 0; i < v.players.length - 1; i++) later(150 + i * 110 + 380, () => { if (loud) A.sfx('chip', 0.35); });
        later(T().FRAME_AT + 380, () => { if (loud) A.sfx('thump', 0.8); jolt(tv ? base + ' .bm-tbin' : base + ' .bm-ov .bm-board, ' + base + ' .bm-lboard', true); buzz([50]); });
        (e.pops || []).forEach((x, idx) => later(T().POP_AT + idx * e.step, () => {
          const mine = x.n === v.me;
          if (x.p === 3) { if (loud || mine) { A.sfx('chipsWin', 0.8); A.sfx('crackers', 0.5); } if (CT && (tv || mine || !quiet)) CT.confetti(mine || tv ? 90 : 30); if (mine) buzz([80, 40, 120]);
            floatOn(base + ' .bm-' + (tv ? 'tboard' : 'lens') + ' [data-pn="' + CSS.escape(x.n + x.k) + '"]', 'Trúng phóc!', 'big'); }
          else if (loud || mine) A.sfx('coin', x.p === 2 ? 0.6 : 0.4);
          later(750, () => flyToSeat(base, x));
        }));
        later(T().POP_AT + (e.pops || []).length * e.step + 230, () => { if (re) re(); if (loud || e.giver === v.me) A.sfx(e.gain ? 'chips' : 'nope', 0.6); });
      }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0, n = v.players.length;
        for (let i = 0; i < n; i++) later(300 + i * 240 + 200, () => { if (loud) A.sfx('snap', 0.5); });
        later(500 + n * 240 + 100, () => { if (loud || won) { A.sfx('win', 0.8); A.sfx('crackers', 0.5); } if (CT && (tv || won)) CT.confetti(120); if (CT) CT.slam(base + ' .bm-etitle', 2); });
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'bm-guide') { bm.guide = !bm.guide; ctx.render(); return; }
    if (a === 'bm-hist') { bm.histOpen = !bm.histOpen; K().sfx('tick', 0.4); ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'bm-ov') {
      if (bm.swiped || v.stage === 'cue1') return;
      const i = +el.dataset.i, k = kOf(v), mine = v.pawns[v.me] || [], me = meOf(v);
      const can = isGuess(v) && !v.beat && me && !me.gone && !v.giverMe && mine[k] == null && !(k === 1 && mine[0] === i);
      centre(i); if (can) { bm.ghost = i; K().sfx('chip', 0.4); } else K().sfx('tick', 0.3);
      ctx.render(); return;
    }
    if (a === 'bm-pick') { if (bm.swiped) return; bm.ghost = +el.dataset.i; K().sfx('chip', 0.4); ctx.render(); return; }
    if (a === 'bm-place') { if (bm.ghost == null) return; const i = bm.ghost; K().sfx('snap', 0.7); clearTimeout(bm.autoT); ctx.send({ type: 'place', i }); return; }
    if (a === 'bm-card') { bm.card = +el.dataset.n; K().sfx('flip', 0.5); ctx.render(); setTimeout(() => { const i = document.getElementById('bm-word'); if (i) i.focus(); }, 30); return; }
    if (a === 'bm-send') {
      const inp = document.getElementById('bm-word'), w = (inp ? inp.value : bm.word).trim(), k = v.stage === 'cue2' ? 1 : 0;
      const err = B() && B().checkCue({ bm: { used: v.used || [] } }, w, k);
      if (err || (!k && bm.card == null)) { K().toast('⚠️ ' + esc(err || 'Chọn một thẻ màu')); K().sfx('nope', 0.5); if (inp && inp.animate) inp.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 260 }); return; }
      K().sfx('gong', 0.5); ctx.send(k ? { type: 'cue', word: window.I18N ? window.I18N.back(w, 'bangmau') : w } : { type: 'cue', card: bm.card, word: window.I18N ? window.I18N.back(w, 'bangmau') : w });
    }
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('input', e => { if (e.target && e.target.id === 'bm-word') bm.word = e.target.value; });
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'bm-word') { const b = document.querySelector('[data-act=bm-send]'); if (b) { e.preventDefault(); b.click(); } } });
    // a swipe on the lens pans it by whole squares (the tap that ends a swipe picks nothing)
    let sw = null;
    document.addEventListener('pointerdown', e => { const l = e.target.closest && e.target.closest('[data-bm-lens]'); const g = l && l.querySelector('.bm-lgrid'); sw = g ? { x: e.clientX, y: e.clientY, cw: g.offsetWidth / LW } : null; });
    document.addEventListener('pointerup', e => {
      if (!sw || !bm.lens) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y, s0 = sw; sw = null;
      if (Math.hypot(dx, dy) < 18) return;
      bm.swiped = true; setTimeout(() => { bm.swiped = false; }, 80);
      bm.lens = { c: Math.max(0, Math.min(COLS - LW, bm.lens.c - Math.round(dx / s0.cw))), r: Math.max(0, Math.min(ROWS - LH, bm.lens.r - Math.round(dy / s0.cw))) };
      if (bm.render) bm.render();
    });
  }

  function lobbyOptsHTML(v, attr) {
    const o = v.bmOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o);
    bm.times = o.turns || 0;
    return '<div class="pk-opts">' + R('turns', 'Mỗi người gợi ý', [[0, 'Tự động'], [1, '1 lần'], [2, '2 lần']]) + R('cueSec', 'Giờ gợi ý', [[0, 'Tắt'], [45, '45s'], [60, '60s'], [90, '90s']]) + R('guessSec', 'Giờ đoán', [[0, 'Tắt'], [30, '30s'], [45, '45s'], [60, '60s']]) + '</div>';
  }

  // recording hooks (test/record.mjs GEN_AUTO): Nam's phone taps like a person
  function recTap(m) {
    const click = sel => { const e = document.querySelector(sel); if (e) e.click(); return !!e; };
    if (m.type === 'place') {
      centre(m.i); if (bm.render) bm.render();
      setTimeout(() => { click('[data-act=bm-pick][data-i="' + m.i + '"]'); }, 600);
      setTimeout(() => { if (!click('[data-act=bm-place]')) window.__fake.act('Nam', m); }, 1500);
      return true;
    }
    if (m.type === 'cue') {
      if (m.card != null) click('[data-act=bm-card][data-n="' + m.card + '"]');
      setTimeout(() => { const i = document.getElementById('bm-word'); if (i) { i.value = m.word; bm.word = m.word; } }, 900);
      setTimeout(() => { if (!click('[data-act=bm-send]')) window.__fake.act('Nam', m); }, 1800);
      return true;
    }
    return false;
  }

  window.BangMauUI = {
    phone, tvHTML, onAct, phoneModal,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { bm.rerender = rerender; const L0 = bm.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); bm.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML, rulesHTML: rules,
    recGap: 1300, recGapFor: (S, m) => (m.type === 'cue' ? 2600 : 700), recTap
  };
})();
