/* Nội Gián: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   Phone (one screen, no scrolling): the five phi vụ along a route on top (size, result, the one that needs two Phá), the
   Chỉ Huy and the reject pips; the round war-room table of faces in seat order (you at the bottom, the next seat on your
   right); in the middle of the table whatever the moment is about: the team being picked, the vote, the cards to play,
   the cards turning over, the Mật Thư. You lead → tap faces to pick the team. The bottom row: Vai (hold to see your side;
   it is the same on every phone) in a fixed left slot, the moment's buttons on the right, or a status line.
   Big screen: the war-room map, the route with the five phi vụ, the table of faces (Chỉ Huy token, team marks, votes),
   the cards turning over big, and the log of every team so far. The end tells the story: every side revealed, each phi vụ
   (who led, who went, the votes, how many Phá and whose), and the highlights.
   The shell routes data-act="ng-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const ART = 'art/noigian/', AV = '?v=1';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const SIDE = { nq: 'Nghĩa Quân', ng: 'Nội Gián' };
  const ng = { guide: false, hold: false, sel: null, tgt: null, seen: 0, render: null, rerender: null };
  const T = () => window.NoiGian || { FLIP_LEAD: 1300, FLIP_STEP: 1150 };
  // a painted picture over a painted CSS fallback: when the art arrives it covers the fallback, nothing moves
  const pic = (file, cls, fb) => '<span class="ng-pic ' + (cls || '') + '">' + (fb || '') + '<img src="' + ART + file + '.webp' + AV + '" alt="" draggable="false" onerror="this.remove()"></span>';
  const token = () => pic('token-chihuy', 'ng-tok', '<i class="ng-tokfb">★</i>');
  const cardFace = c => pic(c === 'p' ? 'card-pha' : 'card-thanh', 'ng-cface ' + (c === 'p' ? 'p' : 't'), '<span class="ng-cfb"><i>' + (c === 'p' ? '🔥' : '🏯') + '</i></span>') + '<em class="ng-clab">' + (c === 'p' ? 'Phá' : 'Thành') + '</em>';
  const cardBack = () => pic('card-back', 'ng-cback', '<span class="ng-cbfb"><i>🏮</i></span>');
  const roleArt = r => pic(r === 'ng' ? 'role-noigian' : 'role-nghiaquan', 'ng-rart ' + r, '<span class="ng-rfb"><i>' + (r === 'ng' ? '🗡️' : '⚔️') + '</i></span>');
  const letterArt = cls => pic('mattu', 'ng-letter ' + (cls || ''), '<span class="ng-lfb"><i></i></span>');
  const meOf = v => v.players.find(p => p.name === v.me);
  // ms since a moment began on the server (re-renders keep the same answer, so animations continue, never restart)
  const since = (v, ago) => Date.now() - ((v.receivedAt || Date.now()) - (ago || 0));
  const delay = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const resultAt = n => T().FLIP_LEAD + n * T().FLIP_STEP + 250;
  // a phase completes on screen before the next one starts: the last ✓ (vote seal, card handed in) shows for DONE ms
  const DONE = () => T().DONE_MS || 900;
  const doneWin = v => (v.stage === 'reveal' && since(v, v.stageAgo) < DONE()) || (v.stage === 'flip' && since(v, v.flipAgo) < DONE());
  // whoever draws the finished panel (a late join, a reload, a missed event) also books the redraw that moves on to the reveal
  const armDone = (v, re) => { if (!re || !doneWin(v)) return; clearTimeout(ng.dwT);
    ng.dwT = setTimeout(() => re(), Math.max(0, DONE() - since(v, v.stage === 'reveal' ? v.stageAgo : v.flipAgo)) + 30); };

  /* ---------- who is on the team right now ---------- */
  function teamNow(v) {
    if (v.stage === 'team' || v.stage === 'vote' || v.stage === 'mission') return v.team;
    if (v.stage === 'reveal') return v.last ? v.last.team : [];
    if (v.stage === 'flip') return (v.done[v.mission] || {}).team || [];
    return [];
  }

  /* ---------- the route: five phi vụ, sizes, results; the reject pips ---------- */
  // a finished phi vụ shows its result only once its cards have all turned (while flipping, the node waits for the stamp)
  const shown = (v, i) => { const d = v.done[i]; if (!d) return null; if (v.stage === 'flip' && i === v.mission && since(v, v.flipAgo) < resultAt(d.team.length)) return null; return d; };
  const phaDots = n => n ? '<em class="ng-npha" aria-label="' + n + ' Phá">' + '<i></i>'.repeat(n) + '</em>' : '';
  function node(v, i, tv) {
    const d = v.done[i], cur = v.phase === 'play' && i === v.mission, size = v.sizes[i];
    const flipping = v.stage === 'flip' && i === v.mission;
    let res = '', dots = '';
    if (d) {
      const k = 'r' + i + (flipping ? 'f' : '');
      const el = flipping ? since(v, v.flipAgo) - resultAt(d.team.length) : 9e9;
      res = '<span class="ng-nres ' + (d.ok ? 'ok' : 'fail') + (el > 1200 ? ' still' : '') + '" data-key="' + k + '" data-keep="' + k + '" style="' + (el > 1200 ? '' : delay(-el)) + '">' + pic(d.ok ? 'seal-ok' : 'seal-fail', 'ng-seal', '<i class="ng-sealfb">' + (d.ok ? '✓' : '✗') + '</i>') + '</span>';
      if (shown(v, i)) dots = phaDots(d.fails);
    }
    const sub = dots || v.need2[i] ? '<span class="ng-nsub">' + dots + (v.need2[i] ? '<em class="ng-2p">2 Phá</em>' : '') + '</span>' : '';
    return '<div class="ng-node' + (cur ? ' cur' : '') + (v.need2[i] ? ' two' : '') + (d ? ' done' : '') + '"><b>' + size + '</b>' + res + sub + '</div>';
  }
  // the phone's route: under each finished phi vụ, the faces that went (the history you deduce from)
  function track(v, tv) {
    let h = '<div class="ng-track' + (tv ? ' tv' : '') + '">';
    for (let i = 0; i < 5; i++) {
      const d = shown(v, i);
      h += (i ? '<i class="ng-road' + (v.done[i - 1] ? ' on' : '') + '"></i>' : '') + '<div class="ng-ncol">' + node(v, i, tv) +
        (tv ? '' : '<span class="ng-nteam n' + (d ? d.team.length : 0) + '">' + (d ? d.team.map(n => K().av(n, 'xs')).join('') : '') + '</span>') + '</div>';
    }
    return h + '</div>';
  }
  function rejects(v) {
    return '<div class="ng-rej" aria-label="Đéo liên tiếp: ' + v.rejects + ' trên 5"><span>Đéo</span>' + [0, 1, 2, 3, 4].map(k => '<i class="' + (k < v.rejects ? 'on' : '') + '"></i>').join('') + '<b class="ng-skull" title="Đéo lần 5: Nội Gián thắng">☠</b></div>';
  }
  // the votes of the last proposal that was voted on (shown on the name tags until the next reveal)
  function lastVotes(v) {
    if (v.phase !== 'play' || v.stage === 'vote' || v.stage === 'reveal' || v.stage === 'deal') return null;
    const p = v.props.filter(x => x.votes).pop(); return p ? p.votes : null;
  }
  const voteTok = (yes, cls) => pic(yes ? 'token-theo' : 'token-khong', 'ng-vtok ' + (cls || ''), '<span class="ng-vfb ' + (yes ? 'y' : 'n') + '">' + (yes ? '✓' : '✗') + '</span>');
  function nextOf(v, name) {
    const n = v.players.length, i = v.players.findIndex(p => p.name === name);
    for (let k = 1; k <= n; k++) { const p = v.players[(i + k) % n]; if (!p.gone) return p.name; }
    return name;
  }
  function bar(v) {
    const L = v.stage === 'reveal' && v.last ? v.last.leader : v.leader;
    return '<div class="ng-bar"><span class="ng-who">' + (v.phase === 'play' && L ? token() + '<span><small>Phi vụ ' + (v.mission + 1) + ' · Chỉ Huy</small><b>' + (L === v.me ? 'Bạn' : esc(L)) + '</b></span>' : '') + '</span>' + rejects(v) + '</div>';
  }

  /* ---------- the table: faces in seat order round a war-room map ---------- */
  function seatPos(v, i, tv) {
    const n = v.players.length, mi = v.players.findIndex(p => p.name === v.me), off = tv || mi < 0 ? 0 : mi;
    if (tv) { // the big screen: one row along the bottom edge of the map, in seat order
      const st = Math.min(13, 92 / n); return { x: 50 + (i - (n - 1) / 2) * st, y: 87 };
    }
    const k = (i - off + n) % n, a = (90 - k * 360 / n) * Math.PI / 180; // you at the bottom; the next seat on your right
    return { x: 50 + 40 * Math.cos(a), y: 50 + 39 * Math.sin(a) };
  }
  function seat(v, p, i, tv) {
    const pos = seatPos(v, i, tv), st = v.stage, over = v.phase === 'over', team = teamNow(v);
    const lead = !over && v.leader === p.name, on = team.indexOf(p.name) >= 0;
    const pickable = !tv && !over && st === 'team' && v.leader === v.me && !p.gone;
    const tgtable = !tv && !over && st === 'letter' && v.letterTargets.indexOf(p.name) >= 0;
    const sel = tgtable && ng.tgt === p.name, readNow = st === 'letter' && v.letterRead === p.name;
    let badge = '', tick = '';
    if (over && p.role) badge = '<span class="ng-side ' + p.role + '">' + SIDE[p.role] + '</span>';
    else if (st === 'deal' && p.ready) tick = '<i class="ng-tick">✓</i>';
    else if ((st === 'vote' && p.voted) || (st === 'reveal' && doneWin(v) && !p.gone)) tick = '<i class="ng-tick seal">✓</i>';
    else if (st === 'flip' && on && doneWin(v)) tick = '<i class="ng-tick">✓</i>';
    else if (st === 'mission' && on && p.played) tick = '<i class="ng-tick">✓</i>';
    else if (st === 'reveal' && p.vote !== null && p.vote !== undefined) {
      const k = 'vc' + (v.last ? v.last.idx : 0), el = since(v, v.stageAgo) - DONE();
      badge = '<span class="ng-vchip ' + (p.vote ? 'yes' : 'no') + '" data-key="' + k + '" data-keep="' + k + '" style="' + (el > 1500 ? 'animation:none' : delay(-el)) + '">' + voteTok(p.vote) + '</span>';
    }
    const lv = lastVotes(v), vm = lv && p.name in lv ? voteTok(lv[p.name], 'ng-vm') : '';
    const cls = 'ng-seat' + (lead ? ' lead' : '') + (on ? ' on' : '') + (p.name === v.me ? ' me' : '') + (p.gone ? ' gone' : '') + (pickable || tgtable ? ' can' : '') + (sel || readNow ? ' tgt' : '') +
      (over && p.role ? ' r-' + p.role : '') + (over && v.winners.indexOf(p.name) >= 0 ? ' win' : '');
    const act = pickable ? ' data-act="ng-pick" data-n="' + esc(p.name) + '"' : tgtable ? ' data-act="ng-tgt" data-n="' + esc(p.name) + '"' : '';
    const tag = act ? 'button' : 'div';
    return '<' + tag + ' class="' + cls + '" data-key="s-' + esc(p.name) + '" data-nm="' + esc(p.name) + '" style="left:' + pos.x.toFixed(2) + '%;top:' + pos.y.toFixed(2) + '%"' + act + '>' +
      '<span class="ng-face">' + K().av(p.name, 'lg') + (lead ? token() : '') + (on && !over ? '<i class="ng-flag" aria-hidden="true"></i>' : '') + (p.read && !over ? pic('mattu', 'ng-readm', '<i>✉</i>') : '') + tick + '</span>' +
      '<b class="ng-nm' + (vm ? ' v' : '') + '">' + vm + '<span>' + esc(p.name) + (p.gone ? ' 🚪' : '') + '</span></b>' + badge + '</' + tag + '>';
  }
  function table(v, tv) {
    return '<div class="ng-table' + (tv ? ' tv' : '') + ' n' + v.players.length + '"><div class="ng-map" aria-hidden="true"></div>' +
      v.players.map((p, i) => seat(v, p, i, tv)).join('') + (tv ? '' : '<i class="fab-spot" aria-hidden="true"></i>') + '<div class="ng-mid st-' + (v.phase === 'over' ? 'end' : v.stage) + '">' + mid(v, tv) + '</div></div>';
  }

  /* ---------- the middle of the table: what this moment is about ---------- */
  const slots = (v, team, size, ticks) => '<div class="ng-slots">' + Array.from({ length: size }, (_, k) => team[k]
    ? '<span class="ng-slot on">' + K().av(team[k], 'md') + (ticks && ticks(team[k]) ? '<i class="ng-st">✓</i>' : '') + '</span>' : '<span class="ng-slot"></span>').join('') + '</div>';
  function mid(v, tv) {
    const st = v.stage, size = v.sizes[v.mission], L = v.leader, lname = L === v.me ? 'Bạn' : esc(L);
    if (v.phase === 'over') return '';
    if (st === 'deal') {
      const n = v.players.filter(p => p.ready).length;
      return '<div class="ng-dealc">' + cardBack() + '</div><p class="ng-say">' + (tv ? 'Giữ nút <b>Vai</b> trên điện thoại để xem phe' : 'Giữ <b>Vai</b> để xem phe') + '</p><p class="ng-sub">' + n + '/' + v.players.length + ' đã xem</p>';
    }
    if (st === 'team') {
      const full = v.team.length === size;
      return '<h4>Phi vụ ' + (v.mission + 1) + '</h4>' + slots(v, v.team, size) +
        '<p class="ng-say">' + (L === v.me && !tv ? (full ? '<b>Đội đủ người</b>' : 'Chọn <b>' + size + '</b> người đi phi vụ') : full ? '<b>' + lname + '</b> đã chọn đủ ' + size + ' người' : '<b>' + lname + '</b> chọn ' + size + ' người') + '</p>' +
        (v.need2[v.mission] ? '<p class="ng-sub warn">Cần 2 thẻ Phá mới thất bại</p>' : v.rejects ? '<p class="ng-sub">Đề cử lần ' + (v.rejects + 1) + '/5</p>' : '');
    }
    if (st === 'vote') {
      return '<h4>Duyệt đội?</h4>' + slots(v, v.team, size) + '<p class="ng-sub">' + v.nVoted + '/' + v.players.length + ' đã bỏ phiếu' + (v.rejects ? ' · đề cử lần ' + (v.rejects + 1) + '/5' : '') + '</p>';
    }
    if (st === 'reveal' && doneWin(v)) { const l = v.last || {}, n = v.players.filter(p => !p.gone).length;
      return '<h4>Duyệt đội?</h4>' + slots(v, l.team || [], (l.team || []).length) + '<p class="ng-sub">' + n + '/' + n + ' đã bỏ phiếu</p>'; }
    if (st === 'flip' && doneWin(v)) { const d = v.done[v.mission] || { team: [] };
      return '<h4>Phi vụ ' + (v.mission + 1) + '</h4>' + slots(v, d.team, d.team.length, () => true) + '<p class="ng-sub">' + d.team.length + '/' + d.team.length + ' đã nộp thẻ</p>'; }
    if (st === 'reveal') {
      const l = v.last || {}, no = v.players.length - l.yes, el = since(v, v.stageAgo) - DONE(), k = 'stp' + l.idx;
      const word = l.ok ? 'Lên đường!' : v.rejects >= 5 ? 'Đéo lần 5' : 'Đéo!';
      return '<div class="ng-stamp ' + (l.ok ? 'ok' : 'no') + (v.rejects >= 5 ? ' five' : '') + '" data-key="' + k + '" data-keep="' + k + '" style="' + (el > 1800 ? 'animation:none' : delay(500 - el)) + '">' + word + (v.rejects >= 5 ? '<small>Nội Gián thắng</small>' : '') + '</div>' +
        '<p class="ng-tally"><b class="yes">✓ Theo ' + l.yes + '</b><b class="no">✗ Không ' + no + '</b></p>';
    }
    if (st === 'mission') {
      const mine = !tv && v.onTeam && !v.myPlay;
      // Phá looks the same on every phone; for Nghĩa Quân it just will not lift (a small shake, no words)
      if (mine) return '<div class="ng-choose">' + ['t', 'p'].map(c => '<button class="ng-mcard ' + c + (ng.sel === c ? ' sel' : '') + '" data-act="ng-card" data-c="' + c + '" data-key="mc' + c + '">' + cardFace(c) + '</button>').join('') + '</div>';
      return '<h4>Phi vụ ' + (v.mission + 1) + '</h4>' + slots(v, v.team, size, n => (v.players.find(p => p.name === n) || {}).played) +
        '<p class="ng-sub">' + v.nPlayed + '/' + size + ' đã nộp thẻ</p>';
    }
    if (st === 'flip') {
      const d = v.done[v.mission] || {}, el = since(v, v.flipAgo), n = v.cards.length, k = 'fl' + v.mission;
      const cards = v.cards.map((c, i) => { const t = T().FLIP_LEAD + i * T().FLIP_STEP - el;
        return '<span class="ng-flip ' + c + '" data-key="' + k + i + '" data-keep="' + k + i + '" data-fi="' + i + '"><span class="ng-fin" style="' + (t < -900 ? 'animation:none;transform:rotateY(180deg)' : delay(t)) + '">' +
          '<span class="ng-fside back">' + cardBack() + '</span><span class="ng-fside front">' + cardFace(c) + '</span></span></span>'; }).join('');
      const rt = resultAt(n) - el, word = d.ok ? 'Thành công' : 'Thất bại';
      return '<div class="ng-flips n' + n + '" style="--n:' + n + ';--rt:' + Math.round(rt) + 'ms">' + cards + '</div>' +
        '<div class="ng-stamp res ' + (d.ok ? 'ok' : 'no') + '" data-key="' + k + 'r" data-keep="' + k + 'r" style="' + (rt < -1500 ? 'animation:none;opacity:1' : delay(rt)) + '">' + word + (d.fails ? '<small>' + d.fails + ' Phá' + (v.need2[v.mission] ? ' · cần 2' : '') + '</small>' : '') + '</div>';
    }
    if (st === 'letter') {
      const by = v.letterBy, mineL = by === v.me && !tv;
      if (!v.letterRead) return letterArt() + '<p class="ng-say">' + (mineL ? 'Mật Thư: chọn một người để đọc phe' : '<b>' + esc(by) + '</b> nhận Mật Thư') + '</p>' + (mineL && ng.tgt ? '<p class="ng-sub">Đọc <b>' + esc(ng.tgt) + '</b>?</p>' : '');
      const el = since(v, v.stageAgo), k = 'lt' + v.letterRead;
      if (mineL && v.letterSide) return '<div class="ng-lread ' + v.letterSide + '" data-key="' + k + '" data-keep="' + k + '" style="' + (el > 1500 ? 'animation:none' : delay(-el)) + '">' + roleArt(v.letterSide) +
        '<p><b>' + esc(v.letterRead) + '</b> là <b class="ng-sname ' + v.letterSide + '">' + SIDE[v.letterSide] + '</b></p><small>Chỉ bạn thấy</small></div>';
      return letterArt('open') + '<p class="ng-say"><b>' + (by === v.me ? 'Bạn' : esc(by)) + '</b> đã đọc thư về <b>' + (v.letterRead === v.me ? 'bạn' : esc(v.letterRead)) + '</b></p>';
    }
    return '';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    ng.render = ctx.render;
    armDone(v, ctx.render); if (v.phase !== "over") ng.tlOpen = ng.tlTouched = false;
    if (v.phase === 'over') return '<section class="pk-ph ng over">' + endHTML(v, false) + '</section>';
    if (v.stage !== 'mission' || v.myPlay) ng.sel = null;
    if (v.stage !== 'letter' || v.letterRead || v.letterTargets.indexOf(ng.tgt) < 0) ng.tgt = null;
    return '<section class="pk-ph ng st-' + v.stage + '">' +
      '<div class="ng-top">' + track(v, false) + '<button class="ng-help" data-act="ng-guide" aria-label="Luật chơi">?</button></div>' +
      bar(v) + table(v, false) + hist(v) + '<div class="pk-act">' + actions(v) + '</div></section>';
  }
  // every voted proposal, newest first: Chỉ Huy (coin) → team, ✗ voters, Bác or ✓/✗ + Phá; the Mật Thư in between.
  // Three rows show; when there are more, the earlier phi vụ fold to the team that went (oldest first); the rest scrolls.
  function hist(v) {
    const voted = v.props.filter(p => p.votes), cur = v.phase === 'play' ? v.mission : 5;
    const build = fold => { const out = [];
      for (let m = 0; m <= Math.min(cur, 4); m++) {
        v.letters.filter(l => l.m === m).forEach(l => out.push(letterRow(v, l)));
        const ps = voted.filter(p => p.m === m), go = ps.filter(p => p.ok).pop();
        if (m < fold && go) out.push(propRow(v, go, 5, ps.length - 1)); else ps.forEach(p => out.push(propRow(v, p, 5)));
      }
      return out; };
    let fold = 0, rows = build(0);
    while (rows.length > 3 && fold < cur) rows = build(++fold);
    return '<ol class="ng-hist" data-key="ng-hist">' + (rows.length ? rows.reverse().join('') : '<li class="none">Phiếu bầu từng đội hiện ở đây</li>') + '</ol>';
  }
  const letterRow = (v, l) => '<li class="lt"><span class="ng-lm">✉</span>' + K().av(l.by, 'sm') + '<span>' + (l.by === v.me ? 'Bạn' : esc(l.by)) + '</span><i class="ng-arrow">→</i>' + K().av(l.who, 'sm') + '<span>' + (l.who === v.me ? 'bạn' : esc(l.who)) + '</span><b>Mật Thư</b></li>';
  // the bottom row: Vai always in the left slot; the moment's buttons on the right, or a status line (NAM-NGU §D4a)
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clock = lab => v.ms != null && v.msTotal ? A.tbar(end, v.msTotal, lab) : '';
    const say = t => '<p class="pk-status"><i></i><span>' + t + '</span></p>';
    const hold = '<button class="btn ghost ng-holdbtn' + (ng.hold ? ' on' : '') + '" data-ng-hold="1" aria-label="Giữ để xem phe"><span class="ng-vaiic">' + cardBack() + '</span>Vai</button>';
    const row = (right, top, two) => '<div class="pk-turn">' + (top || '') + '<div class="ng-row' + (two ? ' two' : '') + '">' + hold + right + '</div></div>';
    const st = v.stage, size = v.sizes[v.mission], L = v.leader;
    const waitN = l => l.length === 1 ? esc(l[0]) : l.length + ' người', waitK = l => l.length === 1 ? esc(l[0]) : String(l.length);
    if (st === 'deal') {
      if (!me.ready) return row('<button class="btn timed" data-act="ng-ready">' + (v.ms != null ? A.ring(end, v.msTotal) : '') + 'Đã xem</button>');
      return row(say('Chờ ' + waitN(v.players.filter(p => !p.ready && !p.gone).map(p => p.name)) + ' xem phe'), clock('Hết giờ: bắt đầu chọn đội'));
    }
    if (st === 'team') {
      if (L === v.me) return row('<button class="btn" data-act="ng-go"' + (v.team.length === size ? '' : ' disabled') + '>Chốt đội</button>', clock('Hết giờ: đội ngẫu nhiên'));
      return row(say('<b>' + esc(L) + '</b> đang chọn đội'), clock('Hết giờ: đội ngẫu nhiên'));
    }
    if (st === 'vote') {
      if (v.myVote === null) return row('<button class="btn ng-no" data-act="ng-vote" data-y="0">' + voteTok(false, 'ng-btok') + 'Không</button><button class="btn ng-yes" data-act="ng-vote" data-y="1">' + voteTok(true, 'ng-btok') + 'Theo</button>', clock('Hết giờ: tính Theo'), true);
      const left = v.players.filter(p => !p.voted && !p.gone).map(p => p.name);
      return row(say('Đã bỏ <b class="' + (v.myVote ? 'ng-y' : 'ng-n') + '">' + (v.myVote ? 'Theo' : 'Không') + '</b> · chờ ' + waitK(left)), clock('Hết giờ: tính Theo'));
    }
    if (st === 'reveal') { const l = v.last || {}; return row(say(l.ok ? 'Đội ' + (l.team || []).length + ' người nộp thẻ' : v.rejects >= 5 ? 'Hết ván · xem kết quả' : 'Tiếp: <b>' + esc(nextOf(v, l.leader)) + '</b> chọn đội')); }
    if (st === 'mission') {
      if (v.onTeam && !v.myPlay) return row('<button class="btn" data-act="ng-play"' + (ng.sel ? '' : ' disabled') + '>Nộp thẻ</button>', clock('Hết giờ: tự nộp Thành'));
      const left = v.team.filter(n => !(v.players.find(p => p.name === n) || {}).played);
      return row(say((v.onTeam ? 'Đã nộp · chờ ' : 'Đội đang làm · chờ ') + waitK(left)), clock('Hết giờ: tự nộp Thành'));
    }
    if (st === 'flip') {
      const d = shown(v, v.mission);
      if (!d) return row(say('Lật thẻ phi vụ ' + (v.mission + 1)));
      const ok = v.done.filter(x => x && x.ok).length, bad = v.done.filter(x => x && !x.ok).length, nx = nextOf(v, v.leader);
      const letter = v.opts && v.opts.letter && (v.mission === 1 || v.mission === 2);
      return row(say(ok >= 3 || bad >= 3 ? 'Hết ván · xem kết quả' : letter ? 'Tiếp: <b>' + esc(nx) + '</b> nhận Mật Thư' : 'Tiếp: <b>' + esc(nx) + '</b> chọn đội'));
    }
    if (st === 'letter') {
      if (v.letterBy === v.me && !v.letterRead) return row('<button class="btn" data-act="ng-read"' + (ng.tgt ? '' : ' disabled') + '>Mở thư</button>', clock('Hết giờ: đọc ngẫu nhiên'));
      if (!v.letterRead) return row(say(esc(v.letterBy) + ' chọn người đọc'), clock('Hết giờ: đọc ngẫu nhiên'));
      return row(say('Phi vụ ' + (v.mission + 1) + ' sắp bắt đầu'));
    }
    return '';
  }

  /* ---------- the role card (held) and the rules ---------- */
  function roleCard(v) {
    const r = v.myRole; if (!r) return '';
    const mine = v.letters.filter(l => l.by === v.me && l.side);
    return '<div class="ng-role ' + r + '">' + roleArt(r) + '<h2>' + SIDE[r] + '</h2>' +
      '<p>' + (r === 'ng' ? 'Phá ba phi vụ. Khi đi phi vụ, bạn được chọn <b>Thành</b> hoặc <b>Phá</b>.' : 'Làm ba phi vụ thành công. Đi phi vụ chỉ được chọn <b>Thành</b>.') + '</p>' +
      (r === 'ng' ? '<div class="ng-mates"><small>Đồng bọn</small>' + (v.mates.length ? v.mates.map(n => '<span>' + K().av(n, 'sm') + esc(n) + '</span>').join('') : '<span>Không có</span>') + '</div>' : '') +
      (mine.length ? '<div class="ng-mates letters"><small>Mật Thư</small>' + mine.map(l => '<span>' + K().av(l.who, 'sm') + esc(l.who) + ' · <b class="ng-sname ' + l.side + '">' + SIDE[l.side] + '</b></span>').join('') + '</div>' : '') +
      '<em class="ng-rhint">Thả tay là úp lại</em></div>';
  }
  function phoneModal(v) {
    if (ng.hold && v.myRole && v.phase === 'play') return '<div class="modal-bg ng-holdbg"><div class="modal ng-rmodal">' + roleCard(v) + '</div></div>';
    if (ng.guide) return '<div class="modal-bg" data-act="ng-guide"><div class="modal ng-modal"><div class="ng-mscroll"><h3>🏮 Nội Gián</h3>' + rules() + '</div><button class="btn ghost ng-close" data-act="ng-guide">Đóng</button></div></div>';
    return '';
  }
  function rules() {
    return '<div class="pk-rules ng-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Nội Gián</b>. 5–10 người. Nghĩa quân lên kế hoạch năm <b>phi vụ</b> đánh quan phủ, nhưng trong hàng ngũ có <b class="ng-sname ng">nội gián</b>. Nội gián biết mặt nhau; nghĩa quân thì không biết ai.</p>' +
      '<table class="ng-rt"><tr><th>Người</th><td>5</td><td>6</td><td>7</td><td>8</td><td>9</td><td>10</td></tr><tr><th>Nội gián</th><td>2</td><td>2</td><td>3</td><td>3</td><td>3</td><td>4</td></tr></table>' +
      '<p><b>Chọn đội:</b> Chỉ Huy (' + token() + ', đổi theo vòng ghế) chạm mặt để chọn người đi phi vụ, rồi <b>Chốt đội</b>.</p>' +
      '<p><b>Duyệt:</b> cả bàn bỏ phiếu <b class="ng-y">Theo</b> hoặc <b class="ng-n">Không</b>, lật cùng lúc. Theo nhiều hơn thì đội lên đường; không thì Chỉ Huy kế tiếp chọn lại. <b>Đéo</b> 5 lần liên tiếp là nội gián thắng.</p>' +
      '<p><b>Phi vụ:</b> người trong đội bí mật nộp thẻ <b>Thành</b> hoặc <b>Phá</b>. Nghĩa quân chỉ được nộp Thành. Thẻ được xáo rồi lật từng lá: có một Phá là phi vụ thất bại (phi vụ 4 từ 7 người cần 2 Phá).</p>' +
      '<div class="ng-rcards"><span>' + cardFace('t') + '</span><span>' + cardFace('p') + '</span></div>' +
      '<p><b>Mật Thư:</b> sau phi vụ 2 và 3, Chỉ Huy kế tiếp nhận một mật thư và đọc phe của một người khác. Chỉ người đọc thấy; cả bàn biết ai bị đọc. Không ai bị đọc hai lần.</p>' +
      '<p><b>Thắng:</b> ba phi vụ thành công là Nghĩa Quân thắng; ba phi vụ thất bại là Nội Gián thắng.</p></div>';
  }

  /* ---------- big screen ---------- */
  // the Không voters of a proposal, as small faces (the history the table argues about)
  const nays = (p, max) => { const l = p.votes ? Object.keys(p.votes).filter(n => !p.votes[n]) : []; max = max || 5;
    return '<span class="ng-nays">' + (l.length ? '<i class="ng-nx">✗</i>' + l.slice(0, max).map(n => K().av(n, 'xs')).join('') + (l.length > max ? '<small>+' + (l.length - max) + '</small>' : '') : '') + '</span>'; };
  // one proposal as a row: a team that went is coloured by its phi vụ's result (✓/✗ and the Phá), a turned-down one says Bác
  function propRow(v, p, max, rejs) {
    const d = p.ok ? shown(v, p.m) : null, cls = p.ok === null ? 'now' : !p.ok ? 'rej' : !d ? 'go' : d.ok ? 'ok' : 'no';
    const res = p.ok === null ? '<em>đang duyệt</em>' : !p.ok ? '<b>Đéo</b>' : !d ? '<b>Đi</b>' : '<b>' + (d.ok ? '✓' : '✗') + (d.fails ? ' ' + d.fails + ' Phá' : '') + '</b>';
    return '<li class="' + cls + '"><span class="ng-lm">' + (p.m + 1) + '</span><span class="ng-ldr">' + K().av(p.leader, 'sm') + token() + '</span>' +
      '<span class="ng-lteam">' + p.team.map(n => K().av(n, 'sm')).join('') + '</span>' + (rejs ? '<i class="ng-hrej">+' + rejs + ' đéo</i>' : '') + (p.votes ? nays(p, max) : '<span class="ng-nays"></span>') + res + '</li>';
  }
  function tvLog(v) {
    const MAX = 3, all = v.props.slice().reverse(), rows = all.slice(0, MAX).map(p => propRow(v, p, 10)).join('');
    const more = all.length > MAX ? '<li class="more">+' + (all.length - MAX) + ' đề cử trước</li>' : '';
    const lets = v.letters.map(l => '<li class="lt">' + pic('mattu', 'ng-lmini', '<i>✉</i>') + K().av(l.by, 'sm') + '<span>' + esc(l.by) + '</span><i class="ng-arrow">→</i>' + K().av(l.who, 'sm') + '<span>' + esc(l.who) + '</span></li>').join('');
    return '<aside class="ng-log"><h3>Nhật ký</h3><ol>' + (rows || '<li class="none">Chưa có đội nào</li>') + more + '</ol></aside>' + (lets ? '<aside class="ng-tlets"><h3>Mật Thư</h3><ol>' + lets + '</ol></aside>' : '');
  }
  function tvClock(v) {
    const lab = { deal: 'Hết giờ: bắt đầu chọn đội', team: 'Hết giờ: đội ngẫu nhiên', vote: 'Hết giờ: tính Theo', mission: 'Hết giờ: tự nộp Thành', letter: 'Hết giờ: đọc ngẫu nhiên' }[v.stage];
    if (!lab || v.ms == null || !v.msTotal || (v.stage === 'letter' && v.letterRead)) return '';
    return '<div class="ng-tclock">' + K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, lab) + '</div>';
  }
  const bg = () => '<div class="ng-bg">' + pic('table-wood', 'ng-bgimg', '') + '</div>';
  const SPOTS = [[16, 53], [31, 47], [47, 52], [64, 50], [78, 44]]; // the five clearings on map-bg.webp
  function tvHTML(v) {
    armDone(v, () => { if (ng.rerender) ng.rerender(); });
    if (v.phase === 'over') return '<main class="ng-tv over">' + bg() + endHTML(v, true) + '</main>';
    const nodes = [0, 1, 2, 3, 4].map(i => '<div class="ng-spot" style="left:' + SPOTS[i][0] + '%;top:' + SPOTS[i][1] + '%">' + node(v, i, true) + '</div>').join('');
    return '<main class="ng-tv st-' + v.stage + '"><div class="ng-stage ng-table tv n' + v.players.length + '">' + pic('map-bg', 'ng-mapimg', '<span class="ng-mapfb"></span>') + nodes +
      '<div class="ng-trej">' + rejects(v) + '</div>' + tvLog(v) +
      v.players.map((p, i) => seat(v, p, i, true)).join('') +
      '<div class="ng-mid st-' + v.stage + '">' + mid(v, true) + tvClock(v) + '</div></div></main>';
  }

  /* ---------- the end: the story of the game ---------- */
  function story(v) {
    const role = n => (v.players.find(p => p.name === n) || {}).role;
    const went = {}, fails = {}, pha = {}, nay = {};
    v.done.forEach(d => { if (!d) return; d.team.forEach(n => { went[n] = (went[n] || 0) + 1; if (!d.ok) fails[n] = (fails[n] || 0) + 1; if (d.plays && d.plays[n] === 'p') pha[n] = (pha[n] || 0) + 1; }); });
    v.props.forEach(p => { if (p.votes) Object.keys(p.votes).forEach(n => { if (!p.votes[n]) nay[n] = (nay[n] || 0) + 1; }); });
    // everyone sharing the top score (in seat order); a tie of more than three says nothing, so the line is dropped
    const order = n => v.players.findIndex(p => p.name === n);
    const tops = (names, key) => { if (!names.length) return null; const best = names.map(key).sort((a, b) => a < b ? -1 : a > b ? 1 : 0)[0];
      const l = names.filter(n => key(n) === best).sort((a, b) => order(a) - order(b)); return l.length <= 3 ? l : null; };
    const pad = x => String(100 + x);
    const maxOf = o => tops(Object.keys(o).filter(n => o[n] > 0), n => pad(99 - o[n]));
    const moles = v.players.filter(p => p.role === 'ng').map(p => p.name);
    const trusted = maxOf(went), sly = tops(moles, n => pad(fails[n] || 0) + pad(99 - (went[n] || 0))), breaker = maxOf(pha), nayL = maxOf(nay);
    return { trusted, trustedN: trusted ? went[trusted[0]] : 0, trustedNg: trusted ? trusted.filter(n => role(n) === 'ng') : [], sly, slyFails: sly ? fails[sly[0]] || 0 : 0, slyWent: sly ? went[sly[0]] || 0 : 0,
      breaker, breakerN: breaker ? pha[breaker[0]] : 0, nay: nayL, nayN: nayL ? nay[nayL[0]] : 0 };
  }
  // every proposal in order: the turned-down ones (who said ✗) under their phi vụ, then the team that went, its ✗ voters,
  // ✓/✗ and how many Phá (whose, ringed red)
  function timeline(v, tv) {
    const max = 10;
    return '<ol class="ng-tl">' + v.done.map((d, i) => {
      const ps = v.props.filter(x => x.m === i && x.votes);
      const rj = ps.filter(x => !x.ok);
      const rej = !rj.length ? '' : rj.map(p => '<li class="rej"><span class="ng-tln">' + (i + 1) + '</span><span class="ng-tll">' + K().av(p.leader, 'xs') + token() + '</span>' +
        '<span class="ng-tlt">' + p.team.map(n => '<span>' + K().av(n, 'xs') + '</span>').join('') + '</span>' + nays(p, max) + '<b>Đéo</b></li>').join('');
      if (!d) { // the phi vụ that never happened fold into one line
        if (ps.length) return rej; // turned down five times: its Bác rows say it all
        if (i && !v.done[i - 1] && !v.props.some(x => x.m === i - 1)) return rej;
        let j = i; while (j < 4 && !v.done[j + 1] && !v.props.some(x => x.m === j + 1)) j++;
        return rej + '<li class="none"><span class="ng-tln">' + (i + 1) + '</span><em>' + (j > i ? 'Phi vụ ' + (i + 1) + '–' + (j + 1) + ' không diễn ra' : v.sizes[i] + ' người · không diễn ra') + '</em></li>';
      }
      const p = ps.filter(x => x.ok).pop() || { votes: null };
      return rej + '<li class="' + (d.ok ? 'ok' : 'fail') + '"><span class="ng-tln">' + (i + 1) + '</span><span class="ng-tll">' + K().av(d.leader, 'xs') + token() + '</span>' +
        '<span class="ng-tlt">' + d.team.map(n => '<span class="' + (d.plays && d.plays[n] === 'p' ? 'pha' : '') + '">' + K().av(n, 'xs') + '</span>').join('') + '</span>' +
        nays(p, max) + '<b>' + (d.ok ? '✓' : '✗') + (d.fails ? ' ' + d.fails + ' Phá' : '') + '</b></li>';
    }).join('') + '</ol>';
  }
  function endHTML(v, tv) {
    const w = v.win, st = story(v), me = meOf(v), mine = me && v.winners.indexOf(v.me) >= 0;
    const sub = { three: 'Ba phi vụ thành công', fail: 'Ba phi vụ thất bại', reject: 'Năm lần Đéo liên tiếp', host: 'Chủ phòng kết thúc sớm', empty: 'Một phe không còn ai' }[v.why] || '';
    const title = w ? SIDE[w] + ' thắng!' : 'Ván kết thúc';
    const head = '<div class="ng-endhead">' + (w ? '<span class="ng-artwrap"><i class="ng-rays" aria-hidden="true"></i>' + roleArt(w) + '</span>' : '') + '<div><h2 class="ng-endst">' + title + '</h2><p class="ng-endsub">' + sub + '</p>' +
      (!tv && me && w ? '<p class="ng-mine' + (mine ? ' won' : '') + '">' + (mine ? '🎉 Phe bạn thắng!' : 'Phe bạn thua rồi') + '</p>' : '') + '</div></div>';
    // the unmasking: every nội gián's card turns over one by one and the stamp lands on the face; then the loyal side, then the story
    const moles = v.players.filter(p => p.role === 'ng'), UV = 900, STEP = 700, t0 = UV + moles.length * STEP;
    const sides = '<div class="ng-unveil' + (w === 'ng' ? ' win' : '') + '"><h4>Nội gián là</h4><div class="ng-uvrow">' + moles.map((p, i) =>
      '<span class="ng-uv' + (p.name === v.me ? ' me' : '') + '" style="--d:' + (UV + i * STEP) + 'ms"><span class="ng-uvc"><span class="ng-uvs back">' + cardBack() + '</span><span class="ng-uvs face">' + K().av(p.name, 'md') + '</span></span>' +
      '<b>' + esc(p.name) + '</b><em class="ng-uvst">Nội gián</em></span>').join('') + '</div></div>' +
      '<div class="ng-nqline' + (w === 'nq' ? ' win' : '') + '"><h4>Nghĩa Quân</h4><div>' + v.players.filter(p => p.role === 'nq').map(p => '<span class="' + (p.name === v.me ? 'me' : '') + '">' + K().av(p.name, tv ? 'md' : 'sm') + '<b>' + esc(p.name) + '</b></span>').join('') + '</div></div>';
    const hl = [];
    const who = l => l.map(esc).join(', '), each = l => l.length > 1 ? ' mỗi người' : '';
    if (st.trusted) hl.push('<li><span>Được tin nhất</span><b>' + who(st.trusted) + '</b><small>đi ' + st.trustedN + ' phi vụ' + each(st.trusted) + (st.trustedNg.length ? ' · ' + (st.trusted.length > 1 ? who(st.trustedNg) + ' ' : '') + 'là nội gián!' : '') + '</small></li>');
    if (st.sly) hl.push('<li class="ngx"><span>' + (st.slyFails ? 'Nội gián kín nhất' : 'Nội gián lọt lưới') + '</span><b>' + who(st.sly) + '</b><small>' + (st.slyWent ? 'đi ' + st.slyWent + ' phi vụ' + (st.slyFails ? ', ' + st.slyFails + ' thất bại' : ', không lộ') : 'chưa từng được chọn') + '</small></li>');
    if (st.breaker) hl.push('<li class="ngx"><span>Phá nhiều nhất</span><b>' + who(st.breaker) + '</b><small>' + st.breakerN + ' thẻ Phá' + each(st.breaker) + '</small></li>');
    if (st.nay) hl.push('<li><span>Hay nói Không</span><b>' + who(st.nay) + '</b><small>' + st.nayN + ' lần ✗' + each(st.nay) + '</small></li>');
    const lets = v.letters.map(l => '<li class="lt"><span>Mật Thư</span><b>' + esc(l.by) + ' → ' + esc(l.who) + '</b><small class="ng-sname ' + l.side + '">' + esc(l.who) + ' là ' + SIDE[l.side] + '</small></li>');
    const hlHTML = '<ul class="ng-hl">' + hl.slice(0, 4).concat(lets).join('') + '</ul>';
    // tight space: the teams that were turned down fold into one row; open, they replace the highlights (phone: a tap; big screen: always folded)
    const nRej0 = v.props.filter(x => x.votes && !x.ok).length, nDone = v.done.filter(Boolean).length;
    const nRej = nDone + nRej0 > (v.players.length >= 9 ? 4 : 6) ? nRej0 : 0, open = !tv && ng.tlOpen && nRej > 0; // fold only when the list would not fit
    const fold = !nRej ? '' : tv ? '<p class="ng-tlmore still">+' + nRej + ' lần Đéo</p>'
      : '<button class="ng-tlmore" data-act="ng-tl" aria-expanded="' + open + '">' + (open ? '▴ Thu gọn' : '▾ ' + nRej + ' lần Đéo') + '</button>';
    const tl = '<section class="ng-endtl"><h4>Năm phi vụ · ✗ ai nói Không</h4>' + timeline(v, tv) + fold + '</section>';
    const wrap = '<div class="ng-end' + (tv ? ' tv' : '') + (w ? ' w-' + w : '') + (!tv && me && w && !mine ? ' lost' : '') + (open ? ' open' : '') + (nRej ? ' fold' : '') + (ng.tlTouched && !tv ? ' calm' : '') + '" style="--t0:' + t0 + 'ms">';
    if (tv) return wrap + '<div class="ng-endl">' + head + sides + '</div><div class="ng-endr">' + tl + hlHTML + '</div></div>';
    return wrap + head + sides + tl + hlHTML + '<div class="ng-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div>';
  }

  /* ---------- moments ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const loud = tv || !quiet;
    evs.forEach(e => {
      if (e.type === 'deal') { if (loud) A.sfx('deal', 0.6); }
      else if (e.type === 'lead') { ng.tgt = null; if (loud) A.sfx('turn', 0.5); if (!tv && e.who === v.me) { A.sfx('yourturn', 0.8); buzz([60, 40, 60]); } }
      else if (e.type === 'pick') { if (tv || v.leader === v.me) A.sfx('tick', 0.4); }
      else if (e.type === 'propose') { if (loud) A.sfx('gong', 0.5); buzz([40, 30, 40]); }
      else if (e.type === 'voted') { if (tv) A.sfx('blip', 0.4); }
      else if (e.type === 'reveal') {
        const re0 = tv ? ng.rerender : ng.render; at(DONE() + 20, () => { if (re0) re0(); if (loud) A.sfx('flip', 0.6); });
        at(520 + DONE(), () => {
          const sel = (tv ? '.ng-tv' : '.pk-ph.ng') + ' .ng-stamp';
          if (e.ok) { if (loud) A.sfx('start', 0.6); if (CT) CT.slam(sel, 1); }
          else if (e.rejects >= 5) { A.sfx('thump', 0.9); if (CT) { CT.slam(sel, 3); CT.shake(3, !tv); } buzz([200, 60, 200]); }
          else { if (loud) A.sfx('nope', 0.6); if (CT) { CT.slam(sel, e.rejects >= 4 ? 2 : 1); if (e.rejects >= 4 && (tv || !quiet)) CT.shake(1, false); } }
        });
      }
      else if (e.type === 'mission') { ng.sel = null; if (!tv && e.team.indexOf(v.me) >= 0) { A.sfx('yourturn', 0.8); buzz([60, 40, 60]); } }
      else if (e.type === 'played') { if (tv) A.sfx('chip', 0.4); }
      else if (e.type === 'flip') {
        const re1 = tv ? ng.rerender : ng.render; at(DONE() + 20, () => { if (re1) re1(); if (loud) A.sfx('shuffle', 0.5); });
        const base = tv ? '.ng-tv' : '.pk-ph.ng';
        e.cards.forEach((c, i) => at(T().FLIP_LEAD + i * T().FLIP_STEP + 260, () => {
          if (loud) A.sfx('flip', 0.7);
          if (c === 'p') { if (loud) A.sfx('thump', 0.8); if (CT) { CT.slam(document.querySelector(base + ' .ng-flip[data-fi="' + i + '"]'), 2); if (tv || !quiet) CT.shake(tv ? 2 : 1, false); } buzz([90]); }
        }));
        at(resultAt(e.cards.length) + 80, () => {
          const re = tv ? ng.rerender : ng.render; if (re) re(); // the route node, its Phá dots, the log row and the status follow the stamp
          if (CT) CT.slam(base + ' .ng-stamp.res', e.ok ? 2 : 3);
          if (e.ok) { if (loud) { A.sfx('coin', 0.7); A.sfx('crackers', 0.5); } }
          else { if (loud) A.sfx('explode', 0.6); if (CT && (tv || !quiet)) CT.shake(2, false); }
        });
      }
      else if (e.type === 'letter') { if (loud) A.sfx('gong', 0.4); if (!tv && e.who === v.me) { A.sfx('yourturn', 0.8); buzz([60, 40, 60]); } }
      else if (e.type === 'read') { if (loud || e.by === v.me) A.sfx('peek', 0.7); if (!tv && e.by === v.me) buzz([40]); }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        // the unmasking, card by card (timed like endHTML: 900 ms, then 700 ms a face), then the winners' cheer
        const nMole = v.players.filter(p => p.role === 'ng').length, base = tv ? '.ng-tv' : '.pk-ph.ng';
        for (let i = 0; i < nMole; i++) at(900 + i * 700 + 280, () => { if (loud) A.sfx('flip', 0.7); });
        for (let i = 0; i < nMole; i++) at(900 + i * 700 + 520, () => { if (loud) A.sfx('thump', 0.55); if (CT) CT.slam(document.querySelectorAll(base + ' .ng-uvst')[i], 1); });
        at(900 + nMole * 700, () => { if (loud || won) A.sfx('win', 0.8); if (tv || won) { if (CT) CT.confetti(110); } });
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'ng-guide') { ng.guide = !ng.guide; ctx.render(); return; }
    if (a === 'ng-tl') { ng.tlOpen = !ng.tlOpen; ng.tlTouched = true; K().sfx('tick', 0.4); ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'ng-ready') { K().sfx('chip', 0.5); ctx.send({ type: 'ready' }); return; }
    if (a === 'ng-pick') { K().sfx('tick', 0.5); ctx.send({ type: 'pick', who: el.dataset.n }); return; }
    if (a === 'ng-go') { ctx.send({ type: 'propose' }); return; }
    if (a === 'ng-vote') { K().sfx(el.dataset.y === '1' ? 'chip' : 'knock', 0.6); ctx.send({ type: 'vote', yes: el.dataset.y === '1' }); return; }
    if (a === 'ng-card') {
      if (el.dataset.c === 'p' && v.myRole !== 'ng') { el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); return; } // Nghĩa Quân: Phá will not lift, no words
      ng.sel = el.dataset.c; K().sfx('flip', 0.4); ctx.render(); return;
    }
    if (a === 'ng-play') { if (!ng.sel) return; const c = ng.sel; K().sfx('snap', 0.6); ctx.send({ type: 'play', card: c }); return; }
    if (a === 'ng-tgt') { ng.tgt = ng.tgt === el.dataset.n ? null : el.dataset.n; K().sfx('tick', 0.5); ctx.render(); return; }
    if (a === 'ng-read') { if (!ng.tgt) return; const t = ng.tgt; ng.tgt = null; K().sfx('peek', 0.6); ctx.send({ type: 'read', who: t }); }
  }
  // the role card: shown only while Vai is held (same on every phone, so a glance gives nothing away)
  (function holdCard() {
    if (typeof document === 'undefined') return;
    document.addEventListener('pointerdown', e => {
      const h = e.target.closest && e.target.closest('[data-ng-hold]'); if (!h) return;
      e.preventDefault(); ng.hold = true; K().sfx('flip', 0.5); if (ng.render) ng.render();
    });
    const off = () => { if (!ng.hold) return; ng.hold = false; if (ng.render) ng.render(); };
    document.addEventListener('pointerup', off); document.addEventListener('pointercancel', off);
    window.addEventListener('blur', off); document.addEventListener('visibilitychange', off);
    document.addEventListener('contextmenu', e => { if (ng.hold || (e.target.closest && e.target.closest('[data-ng-hold]'))) e.preventDefault(); });
  })();

  function lobbyOptsHTML(v, attr) {
    const o = v.ngOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o), n = (v.claims || []).length;
    const M = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 }, S = { 5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5] };
    const line = M[n] ? '<p class="ng-lobline">Bàn ' + n + ' người: <b>' + M[n] + ' nội gián</b> · đội ' + S[n].map((x, i) => i === 3 && n >= 7 ? x + '*' : x).join('–') + (n >= 7 ? ' <small>(* cần 2 Phá)</small>' : '') + '</p>' : '<p class="ng-lobline">Cần 5–10 người</p>';
    return '<div class="pk-opts">' + line + R('letter', 'Mật Thư', [[1, 'Bật'], [0, 'Tắt']]) + R('talkSec', 'Giờ chọn đội', [[0, 'Tắt'], [60, '60s'], [120, '2 phút']]) + R('voteSec', 'Giờ bỏ phiếu', [[0, 'Tắt'], [30, '30s'], [60, '60s']]) + '</div>';
  }

  window.NoiGianUI = {
    phone, tvHTML, onAct, phoneModal,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { ng.rerender = rerender; const L0 = ng.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); ng.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML, rulesHTML: rules,
    // chat/chat.js: the rebels' map under lamplight; lacquer-red mine, parchment theirs
    chatTheme: { bg: 'art/noigian/map-bg.webp', accent: '#f0c060', mine: '#9b2226', mineInk: '#fff3dc', theirs: '#f3e3c3', theirsInk: '#3b1d0e', overlay: 'linear-gradient(rgba(42,20,8,.62), rgba(26,11,4,.92))', page: '#2a1408' }
  };
})();
