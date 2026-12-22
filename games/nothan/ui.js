/* Nỏ Thần: the phone and the big screen. Vietnamese only (NAM-NGU §1b). A fork of Nội Gián's screens.
   Phone (one screen, no scrolling): the five vòng thành of Cổ Loa along a route on top (size, result, the one that needs
   two Phá) and the Luật pill; the Lạc Tướng and the reject pips; the round table of faces in seat order (you at the
   bottom, the next seat on your right); in the middle whatever the moment is about: the team being picked, the vote, the
   cards to play, the cards turning, the last chance. The bottom row: Vai (hold to see your role and what it knows; the
   button is the same on every phone) in a fixed left slot, the moment's buttons on the right, or a status line.
   The last chance: every Triệu role turns face up on the table, Trọng Thủy aims at one Âu Lạc face (everyone sees the
   crosshair) and Chỉ mặt; then the spotlight, the drum, the card turns.
   Big screen: the building yard, the five rings, the table of faces along the bottom, the moment in a centre plate, the
   log of every team. The end tells the story: every Triệu unmasked one by one, Rùa Vàng and Mỵ Châu marked, each ring
   (who led, who went, who said Không, whose Phá), the last chance, and the highlights.
   The shell routes data-act="nt-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const ART = 'art/nothan/', AV = '?v=1';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const SIDE = { al: 'Âu Lạc', tr: 'Triệu' };
  const ROLE = { rua: 'Rùa Vàng', my: 'Mỵ Châu', quan: 'Quân Âu Lạc', tt: 'Trọng Thủy', gia: 'Rùa Giả', gd: 'Gián Điệp' };
  const SIDE_OF = { rua: 'al', my: 'al', quan: 'al', tt: 'tr', gia: 'tr', gd: 'tr' };
  const ROLE_ART = { rua: 'role-ruavang', my: 'role-mychau', quan: 'role-quan', tt: 'role-trongthuy', gia: 'role-ruagia', gd: 'role-giandiep' };
  const ROLE_FB = { rua: '🐢', my: '🪶', quan: '🛡️', tt: '🤴', gia: '🎭', gd: '🗡️' };
  const nt = { guide: false, hold: false, sel: null, seen: 0, render: null, rerender: null };
  const T = () => window.NoThan || { FLIP_LEAD: 2200, FLIP_STEP: 1150, DONE_MS: 900, SPOT_MS: 1100, DRUM_MS: 2200, TURN_MS: 700 };
  // a painted picture over a painted CSS fallback: when the art arrives it covers the fallback, nothing moves
  const pic = (file, cls, fb) => '<span class="nt-pic ' + (cls || '') + '">' + (fb || '') + '<img src="' + ART + file + '.webp' + AV + '" alt="" draggable="false" onerror="this.remove()"></span>';
  const token = () => pic('token-lactuong', 'nt-tok', '<i class="nt-tokfb"></i>');
  const cardFace = c => pic(c === 'p' ? 'card-pha' : 'card-xay', 'nt-cface ' + (c === 'p' ? 'p' : 'x'), '<span class="nt-cfb"><i></i></span>') + '<em class="nt-clab">' + (c === 'p' ? 'Phá' : 'Xây') + '</em>';
  const cardBack = () => pic('card-back', 'nt-cback', '<span class="nt-cbfb"><i></i></span>');
  const roleArt = r => pic(ROLE_ART[r] || 'role-quan', 'nt-rart ' + (SIDE_OF[r] || 'al') + ' r-' + r, '<span class="nt-rfb"><i>' + (ROLE_FB[r] || '') + '</i></span>');
  const meOf = v => v.players.find(p => p.name === v.me);
  const roleOf = (v, n) => (v.players.find(p => p.name === n) || {}).role || null;
  // ms since a moment began on the server (re-renders keep the same answer, so animations continue, never restart)
  const since = (v, ago) => Date.now() - ((v.receivedAt || Date.now()) - (ago || 0));
  const delay = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const resultAt = n => T().FLIP_LEAD + n * T().FLIP_STEP + 250;
  const turnAt = () => T().SPOT_MS + T().DRUM_MS, hitAt = () => turnAt() + T().TURN_MS;
  // a phase completes on screen before the next one starts: the last ✓ (vote seal, card handed in) shows for DONE ms
  const DONE = () => T().DONE_MS || 900;
  const doneWin = v => (v.stage === 'reveal' && since(v, v.stageAgo) < DONE()) || (v.stage === 'flip' && since(v, v.flipAgo) < DONE());
  // whoever draws the finished panel (a late join, a reload, a missed event) also books the redraw that moves on to the reveal
  const armDone = (v, re) => { if (!re || !doneWin(v)) return; clearTimeout(nt.dwT);
    nt.dwT = setTimeout(() => re(), Math.max(0, DONE() - since(v, v.stage === 'reveal' ? v.stageAgo : v.flipAgo)) + 30); };
  const hunting = v => v.stage === 'hunt' || v.stage === 'strike';
  const short = () => typeof innerHeight !== 'undefined' && innerHeight < 700; // a 650-tall phone folds more
  // the strike: whoever draws it books the redraw at the stamp (status line, a reload mid-strike)
  const armStrike = (v, re) => { if (!re || v.stage !== 'strike') return; const left = hitAt() - since(v, v.stageAgo); if (left <= 0) return;
    clearTimeout(nt.skT); nt.skT = setTimeout(() => re(), left + 40); };
  // the flip: whoever draws it books the redraw at the result stamp (status line, route node, log row)
  const armFlip = (v, re) => { if (!re || v.stage !== 'flip' || !v.cards) return; const left = resultAt(v.cards.length) - since(v, v.flipAgo); if (left <= 0) return;
    clearTimeout(nt.ftT); nt.ftT = setTimeout(() => re(), left + 60); };
  const hunterRole = v => ROLE[roleOf(v, v.hunter)] || ROLE.tt;
  const struck = v => v.stage === 'strike' && since(v, v.stageAgo) >= hitAt();
  const ruaShown = v => struck(v) && !v.hit && v.rua ? v.rua : null; // a miss: the real Rùa Vàng is revealed at the stamp

  /* ---------- who is on the team right now ---------- */
  function teamNow(v) {
    if (v.stage === 'team' || v.stage === 'vote' || v.stage === 'mission') return v.team;
    if (v.stage === 'reveal') return v.last ? v.last.team : [];
    if (v.stage === 'flip') return (v.done[v.mission] || {}).team || [];
    return [];
  }

  /* ---------- the route: five vòng thành, sizes, results; the reject pips ---------- */
  // a finished ring shows its result only once its cards have all turned (while flipping, the node waits for the stamp)
  const shown = (v, i) => { const d = v.done[i]; if (!d) return null; if (v.stage === 'flip' && i === v.mission && since(v, v.flipAgo) < resultAt(d.team.length)) return null; return d; };
  const phaDots = n => n ? '<em class="nt-npha" aria-label="' + n + ' Phá">' + '<i></i>'.repeat(n) + '</em>' : '';
  function node(v, i, tv) {
    const d = v.done[i], cur = v.phase === 'play' && i === v.mission && !hunting(v), size = v.sizes[i];
    const flipping = v.stage === 'flip' && i === v.mission;
    let res = '', dots = '';
    if (d) {
      const k = 'r' + i + (flipping ? 'f' : '');
      const el = flipping ? since(v, v.flipAgo) - resultAt(d.team.length) : 9e9;
      res = '<span class="nt-nres ' + (d.ok ? 'ok' : 'fail') + (el > 1200 ? ' still' : '') + '" data-key="' + k + '" data-keep="' + k + '" style="' + (el > 1200 ? '' : delay(-el)) + '">' + pic(d.ok ? 'seal-built' : 'seal-collapsed', 'nt-seal', '<i class="nt-sealfb">' + (d.ok ? '✓' : '✗') + '</i>') + '</span>';
      if (shown(v, i)) dots = phaDots(d.fails);
    }
    const sub = dots || v.need2[i] ? '<span class="nt-nsub">' + dots + (v.need2[i] ? '<em class="nt-2p">2 Phá</em>' : '') + '</span>' : '';
    return '<div class="nt-node r' + i + (cur ? ' cur' : '') + (v.need2[i] ? ' two' : '') + (d ? ' done' : '') + '">' + pic('ring-empty', 'nt-nbg', '') + '<b>' + size + '</b>' + (tv ? '<i class="nt-nidx">' + (i + 1) + '</i>' : '') + res + sub + '</div>';
  }
  // the phone's route: under each finished ring, the faces that went (the history you deduce from)
  function track(v, tv) {
    let h = '<div class="nt-track' + (tv ? ' tv' : '') + '">';
    for (let i = 0; i < 5; i++) {
      const d = shown(v, i);
      h += (i ? '<i class="nt-road' + (v.done[i - 1] ? ' on' : '') + '"></i>' : '') + '<div class="nt-ncol">' + node(v, i, tv) +
        '</div>';
    }
    return h + '</div>';
  }
  function rejects(v) {
    return '<div class="nt-rej" aria-label="Đéo liên tiếp: ' + v.rejects + ' trên 5"><span>Đéo</span>' + [0, 1, 2, 3, 4].map(k => '<i class="' + (k < v.rejects ? 'on' : '') + '"></i>').join('') + '<b class="nt-skull" title="Đéo lần 5: Triệu thắng">☠</b></div>';
  }
  // the votes of the last proposal that was voted on (shown on the name tags until the next reveal)
  function lastVotes(v) {
    if (v.phase !== 'play' || v.stage === 'vote' || v.stage === 'reveal' || v.stage === 'deal' || hunting(v)) return null;
    const p = v.props.filter(x => x.votes).pop(); return p ? p.votes : null;
  }
  const voteTok = (yes, cls) => pic(yes ? 'token-theo' : 'token-khong', 'nt-vtok ' + (cls || ''), '<span class="nt-vfb ' + (yes ? 'y' : 'n') + '">' + (yes ? '✓' : '✗') + '</span>');
  function nextOf(v, name) {
    const n = v.players.length, i = v.players.findIndex(p => p.name === name);
    for (let k = 1; k <= n; k++) { const p = v.players[(i + k) % n]; if (!p.gone) return p.name; }
    return name;
  }
  function bar(v) {
    if (hunting(v)) { const H = v.hunter;
      return '<div class="nt-bar hunt"><span class="nt-who">' + pic('claw', 'nt-claw', '<i class="nt-bow"></i>') + '<span><small>Cơ hội cuối · ' + hunterRole(v) + '</small><b>' + (H === v.me ? 'Bạn' : esc(H)) + '</b></span></span></div>'; }
    const L = v.stage === 'reveal' && v.last ? v.last.leader : v.leader;
    return '<div class="nt-bar"><span class="nt-who">' + (v.phase === 'play' && L ? token() + '<span><small>Vòng thành ' + (v.mission + 1) + ' · Lạc Tướng</small><b>' + (L === v.me ? 'Bạn' : esc(L)) + '</b></span>' : '') + '</span>' + rejects(v) + '</div>';
  }

  /* ---------- the table: faces in seat order round the citadel plan ---------- */
  // the big screen's seat row keeps clear of rings 1 and 5 (they sit on the painted clearings just above it)
  const ROW = [[4, 18.5], [32.3, 66.3], [80.1, 96]], ROWL = ROW.reduce((a, r) => a + r[1] - r[0], 0);
  function tvX(n, i) { let t = (i + .5) * ROWL / n; for (const r of ROW) { if (t <= r[1] - r[0]) return r[0] + t; t -= r[1] - r[0]; } return 96; }
  const LAY = { 5: [[0, 1], [1, .3], [.5, -1], [-.5, -1], [-1, .3]], 6: [[0, 1], [1, .4], [1, -.55], [0, -1], [-1, -.55], [-1, .4]],
    7: [[0, 1], [1, .4], [1, -.35], [.5, -1], [-.5, -1], [-1, -.35], [-1, .4]], 8: [[0, 1], [1, .42], [1, -.38], [.6, -1], [0, -1], [-.6, -1], [-1, -.38], [-1, .42]],
    9: [[0, 1], [.56, 1], [1, .2], [1, -.55], [.4, -1], [-.4, -1], [-1, -.55], [-1, .2], [-.56, 1]],
    10: [[0, 1], [.56, 1], [1, .2], [1, -.5], [.6, -1], [0, -1], [-.6, -1], [-1, -.5], [-1, .2], [-.56, 1]] };
  function seatPos(v, i, tv) {
    const n = v.players.length, mi = v.players.findIndex(p => p.name === v.me), off = tv || mi < 0 ? 0 : mi;
    if (tv) return { x: tvX(n, i), y: 87 };
    const k = (i - off + n) % n, L = LAY[n] && LAY[n][k]; // you at the bottom; the next seat on your right
    if (L) return { u: (L[0] + 1) / 2, t: (L[1] + 1) / 2 };
    const a = (90 - k * 360 / n) * Math.PI / 180; return { u: .5 + .5 * Math.cos(a), t: .5 + .5 * Math.sin(a) };
  }
  const posCSS = p => p.u != null ? '--u:' + p.u.toFixed(3) + ';--t:' + p.t.toFixed(3) : 'left:' + p.x.toFixed(2) + '%;top:' + p.y.toFixed(2) + '%';
  function seat(v, p, i, tv) {
    const pos = seatPos(v, i, tv), st = v.stage, over = v.phase === 'over', team = teamNow(v), hunt = hunting(v);
    const lead = !over && !hunt && v.leader === p.name, on = team.indexOf(p.name) >= 0;
    const pickable = !tv && !over && st === 'team' && v.leader === v.me && !p.gone;
    const aimable = !tv && st === 'hunt' && v.huntTargets.indexOf(p.name) >= 0;
    const aimed = st === 'hunt' && v.aim === p.name, shot = st === 'strike' && v.shot === p.name;
    let badge = '', tick = '';
    const rv = ruaShown(v) === p.name;
    if (over && p.role) badge = '<span class="nt-side ' + p.side + ' r-' + p.role + '">' + ROLE[p.role] + '</span>';
    else if (rv) badge = '<span class="nt-side al r-rua pop rv" data-key="rv' + esc(p.name) + '" data-keep="rv' + esc(p.name) + '" style="' + (since(v, v.stageAgo) - hitAt() > 700 ? 'animation:none' : delay(hitAt() - since(v, v.stageAgo))) + '">' + ROLE.rua + '</span>';
    else if (hunt && p.role) { const k = 'hb' + p.name, el = since(v, v.stageAgo), d = 300 + v.players.filter((q, j) => q.role && j < i).length * 260;
      badge = '<span class="nt-side tr r-' + p.role + ' pop" data-key="' + esc(k) + '" data-keep="' + esc(k) + '" style="' + (st === 'strike' || el - d > 600 ? 'animation:none' : delay(d - el)) + '">' + ROLE[p.role] + '</span>'; }
    else if (st === 'deal' && p.ready) tick = '<i class="nt-tick">✓</i>';
    else if ((st === 'vote' && p.voted) || (st === 'reveal' && doneWin(v) && !p.gone)) tick = '<i class="nt-tick seal">✓</i>';
    else if (st === 'flip' && on && doneWin(v)) tick = '<i class="nt-tick">✓</i>';
    else if (st === 'mission' && on && p.played) tick = '<i class="nt-tick">✓</i>';
    else if (st === 'reveal' && p.vote !== null && p.vote !== undefined) {
      const k = 'vc' + (v.last ? v.last.idx : 0), el = since(v, v.stageAgo) - DONE();
      badge = '<span class="nt-vchip ' + (p.vote ? 'yes' : 'no') + '" data-key="' + k + '" data-keep="' + k + '" style="' + (el > 1500 ? 'animation:none' : delay(-el)) + '">' + voteTok(p.vote) + '</span>';
    }
    const lv = lastVotes(v), vm = lv && p.name in lv ? voteTok(lv[p.name], 'nt-vm') : '';
    const cls = 'nt-seat' + (lead ? ' lead' : '') + (on ? ' on' : '') + (p.name === v.me ? ' me' : '') + (p.gone ? ' gone' : '') + (pickable || aimable ? ' can' : '') + (aimed ? ' aim' : '') + (shot ? ' shot' : '') +
      ((over || hunt) && p.role ? ' r-' + p.side + ' rr-' + p.role : '') + (over && v.winners.indexOf(p.name) >= 0 ? ' win' : '') + (hunt && !p.role ? ' prey' : '') + (rv ? ' rvseat' : '');
    const act = pickable ? ' data-act="nt-pick" data-n="' + esc(p.name) + '"' : aimable ? ' data-act="nt-aim" data-n="' + esc(p.name) + '"' : '';
    const tag = act ? 'button' : 'div';
    return '<' + tag + ' class="' + cls + '" data-key="s-' + esc(p.name) + '" data-nm="' + esc(p.name) + '" style="' + posCSS(pos) + '"' + act + '>' +
      '<span class="nt-face">' + K().av(p.name, 'lg') + (lead ? token() : '') + (on && !over ? '<i class="nt-flag" aria-hidden="true"></i>' : '') + (aimed ? '<i class="nt-cross" aria-hidden="true"></i>' : '') + (shot ? pic('fx-spotlight', 'nt-fxs', '') : '') + tick + '</span>' +
      '<b class="nt-nm' + (vm ? ' v' : '') + '">' + vm + '<span>' + esc(p.name) + (p.gone ? ' 🚪' : '') + '</span></b>' + badge + '</' + tag + '>';
  }
  // the strike: a spotlight falls on the face Trọng Thủy chose; the rest of the table goes dark
  function light(v, tv) {
    if (v.stage !== 'strike') return '';
    const i = v.players.findIndex(p => p.name === v.shot); if (i < 0) return '';
    const pos = seatPos(v, i, tv), el = since(v, v.stageAgo), k = 'lt' + v.shot;
    return '<div class="nt-sfx' + (v.hit ? ' hit' : ' miss') + '" data-key="' + esc(k) + '" data-keep="' + esc(k) + '" style="--el:' + Math.round(-el) + 'ms;--ht:' + hitAt() + 'ms" aria-hidden="true">' +
      '<i class="nt-light' + (v.hit ? ' hit' : ' miss') + '" style="' + posCSS(pos) + '"></i><i class="nt-wash"></i>' + ruaLight(v, tv) + '</div>';
  }
  function ruaLight(v, tv) {
    if (v.hit || !v.rua) return '';
    const j = v.players.findIndex(p => p.name === v.rua); if (j < 0) return '';
    return '<i class="nt-glight" style="' + posCSS(seatPos(v, j, tv)) + '"></i>';
  }
  // the aim: a line from the hunter's face to the face he is pointing at (everyone sees it)
  function aimLine(v, tv) {
    if (v.stage !== 'hunt' || !v.aim || !v.hunter) return '';
    const a = v.players.findIndex(p => p.name === v.hunter), b = v.players.findIndex(p => p.name === v.aim); if (a < 0 || b < 0) return '';
    fitAim();
    return '<svg class="nt-aimln" data-key="al" data-a="' + esc(v.hunter) + '" data-b="' + esc(v.aim) + '" aria-hidden="true"><line/><circle r="4"/></svg>';
  }
  function fitAim() {
    if (typeof requestAnimationFrame === 'undefined') return;
    requestAnimationFrame(() => document.querySelectorAll('.nt-aimln').forEach(svg => {
      const T0 = svg.parentElement, box = T0.getBoundingClientRect(), q = n => T0.querySelector('.nt-seat[data-nm="' + String(n).replace(/"/g, '\\"') + '"] .nt-face');
      const fa = q(svg.dataset.a), fb = q(svg.dataset.b); if (!fa || !fb) return;
      const c = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top, r.width / 2]; };
      const A = c(fa), B = c(fb), dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      const x1 = A[0] + ux * (A[2] + 4), y1 = A[1] + uy * (A[2] + 4), x2 = B[0] - ux * (B[2] + 10), y2 = B[1] - uy * (B[2] + 10);
      const ln = svg.querySelector('line'), dot = svg.querySelector('circle');
      ln.setAttribute('x1', x1.toFixed(1)); ln.setAttribute('y1', y1.toFixed(1)); ln.setAttribute('x2', x2.toFixed(1)); ln.setAttribute('y2', y2.toFixed(1));
      dot.setAttribute('cx', x2.toFixed(1)); dot.setAttribute('cy', y2.toFixed(1));
    }));
  }
  if (typeof window !== 'undefined') window.addEventListener('resize', () => fitAim());
  function table(v, tv) {
    return '<div class="nt-table' + (tv ? ' tv' : '') + ' n' + v.players.length + (v.stage === 'strike' ? ' strike' : '') + (v.stage === 'hunt' && v.aim ? ' aiming' : '') + '"><div class="nt-map" aria-hidden="true"><i class="nt-spiral"></i></div>' + light(v, tv) + aimLine(v, tv) +
      v.players.map((p, i) => seat(v, p, i, tv)).join('') + (tv ? '' : '<i class="fab-spot" aria-hidden="true"></i>') + '<div class="nt-mid st-' + (v.phase === 'over' ? 'end' : v.stage) + '">' + mid(v, tv) + '</div></div>';
  }

  /* ---------- the middle of the table: what this moment is about ---------- */
  const slots = (v, team, size, ticks) => '<div class="nt-slots">' + Array.from({ length: size }, (_, k) => team[k]
    ? '<span class="nt-slot on">' + K().av(team[k], 'md') + (ticks && ticks(team[k]) ? '<i class="nt-st">✓</i>' : '') + '</span>' : '<span class="nt-slot"></span>').join('') + '</div>';
  function mid(v, tv) {
    const st = v.stage, size = v.sizes[v.mission], L = v.leader, lname = L === v.me ? 'Bạn' : esc(L);
    if (v.phase === 'over') return '';
    if (st === 'deal') {
      const n = v.players.filter(p => p.ready).length;
      return '<div class="nt-dealc">' + cardBack() + '</div><p class="nt-say">' + (tv ? 'Giữ nút <b>Vai</b> trên điện thoại để xem vai' : 'Giữ <b>Vai</b> để xem vai') + '</p>' + (v.players.length >= 9 ? '<p class="nt-sub">' + n + '/' + v.players.length + ' đã xem</p>' : '');
    }
    if (st === 'team') {
      const full = v.team.length === size;
      return '<h4>Vòng thành ' + (v.mission + 1) + '</h4>' + slots(v, v.team, size) +
        '<p class="nt-say">' + (!tv && L === v.me ? (full ? '<b>Đội đủ người</b>' : 'Chọn <b>' + size + '</b> người đi xây') : full ? '<b>' + lname + '</b> đã chọn đủ ' + size + ' người' : '<b>' + lname + '</b> chọn ' + size + ' người') + '</p>' +
        (v.need2[v.mission] ? '<p class="nt-sub warn">Cần 2 thẻ Phá mới sụp</p>' : v.rejects ? '<p class="nt-sub">Đề cử lần ' + (v.rejects + 1) + '/5</p>' : '');
    }
    if (st === 'vote') {
      const cnt = v.players.length >= 9 ? v.nVoted + '/' + v.players.length + ' đã bỏ phiếu' : '', rj = v.rejects ? 'Đề cử lần ' + (v.rejects + 1) + '/5' : '';
      return '<h4>Duyệt đội?</h4>' + slots(v, v.team, size) + (cnt || rj ? '<p class="nt-sub">' + [cnt, rj].filter(Boolean).join(' · ') + '</p>' : '');
    }
    if (st === 'reveal' && doneWin(v)) { const l = v.last || {}, n = v.players.filter(p => !p.gone).length;
      return '<h4>Duyệt đội?</h4>' + slots(v, l.team || [], (l.team || []).length) + (v.players.length >= 9 ? '<p class="nt-sub">' + n + '/' + n + ' đã bỏ phiếu</p>' : ''); }
    if (st === 'flip' && doneWin(v)) { const d = v.done[v.mission] || { team: [] };
      return '<h4>Vòng thành ' + (v.mission + 1) + '</h4>' + slots(v, d.team, d.team.length, () => true) + '<p class="nt-sub">' + d.team.length + '/' + d.team.length + ' đã nộp thẻ</p>'; }
    if (st === 'reveal') {
      const l = v.last || {}, no = v.players.length - l.yes, el = since(v, v.stageAgo) - DONE(), k = 'stp' + l.idx;
      const word = l.ok ? 'Đi xây!' : v.rejects >= 5 ? 'Đéo lần 5' : 'Đéo!';
      return '<div class="nt-stamp ' + (l.ok ? 'ok' : 'no') + (v.rejects >= 5 ? ' five' : '') + '" data-key="' + k + '" data-keep="' + k + '" style="' + (el > 1800 ? 'animation:none' : delay(500 - el)) + '">' + word + (v.rejects >= 5 ? '<small>Triệu thắng</small>' : '') + '</div>' +
        '<p class="nt-tally"><b class="yes">✓ Theo ' + l.yes + '</b><b class="no">✗ Không ' + no + '</b></p>';
    }
    if (st === 'mission') {
      const mine = !tv && v.onTeam && !v.myPlay;
      // Phá looks the same on every phone; for Âu Lạc it just will not lift (a small shake, no words)
      if (mine) return '<div class="nt-choose">' + ['x', 'p'].map(c => '<button class="nt-mcard ' + c + (nt.sel === c ? ' sel' : '') + '" data-act="nt-card" data-c="' + c + '" data-key="mc' + c + '">' + cardFace(c) + '</button>').join('') + '</div>';
      return '<h4>Vòng thành ' + (v.mission + 1) + '</h4>' + slots(v, v.team, size, n => (v.players.find(p => p.name === n) || {}).played) +
        '<p class="nt-sub">' + v.nPlayed + '/' + size + ' đã nộp thẻ</p>';
    }
    if (st === 'flip') {
      const d = v.done[v.mission] || {}, el = since(v, v.flipAgo), n = v.cards.length, k = 'fl' + v.mission;
      const cards = v.cards.map((c, i) => { const t = T().FLIP_LEAD + i * T().FLIP_STEP - el;
        return '<span class="nt-flip ' + c + '" data-key="' + k + i + '" data-keep="' + k + i + '" data-fi="' + i + '"><span class="nt-fin" style="' + (t < -900 ? 'animation:none;transform:rotateY(180deg)' : delay(t)) + '">' +
          '<span class="nt-fside back">' + cardBack() + '</span><span class="nt-fside front">' + cardFace(c) + '</span></span></span>'; }).join('');
      const rt = resultAt(n) - el, word = d.ok ? 'Dựng xong' : 'Sụp đổ';
      return '<div class="nt-flips n' + n + '" style="--ntn:' + n + ';--rt:' + Math.round(rt) + 'ms">' + cards + '</div>' +
        '<div class="nt-stamp res ' + (d.ok ? 'ok' : 'no') + '" data-key="' + k + 'r" data-keep="' + k + 'r" style="' + (rt < -1500 ? 'animation:none;opacity:1' : delay(rt)) + '">' + word + (d.fails ? '<small>' + d.fails + ' Phá' + (v.need2[v.mission] ? ' · cần 2' : '') + '</small>' : '') + '</div>';
    }
    if (st === 'hunt') {
      const H = v.hunter, mine = H === v.me && !tv, el = since(v, v.stageAgo), k = 'hs';
      const tr = (v.trail || []).slice(-5), more = (v.trail || []).length > 5;
      const trail = tr.length ? '<div class="nt-trail">' + (more ? '<i class="nt-tdot">…</i>' : '') + tr.map((n, i) => (i || more ? '<i class="nt-tarw">→</i>' : '') +
        '<span class="nt-tfc' + (i === tr.length - 1 ? (v.aim === n ? ' cur' : ' off') : '') + '">' + K().av(n, 'sm') + '<b>' + esc(n === v.me ? 'bạn' : n) + '</b></span>').join('') + '</div>' : '';
      return (tv ? '<div class="nt-huntc" data-key="' + k + '" data-keep="' + k + '" style="' + (el > 900 ? 'animation:none' : delay(-el)) + '"><i class="nt-rays" aria-hidden="true"></i>' + pic('claw', 'nt-claw hero', '<i class="nt-bow"></i>') + '</div>' : '') +
        '<h4>' + (tv ? 'Cơ hội cuối' : (tr.length ? '' : pic('claw', 'nt-claw hi', '<i class="nt-bow"></i>')) + 'Tìm Rùa Vàng') + '</h4>' + (tv ? '<p class="nt-say"><b>' + esc(H) + '</b> tìm Rùa Vàng</p>' : '') +
        (trail || (mine ? '<p class="nt-say nt-hint">Chạm một mặt để nhắm</p>' : '')) +
        (mine && v.ms != null ? '<p class="nt-sub nt-hzero">' + (v.aim ? 'Hết giờ: chỉ người đang nhắm' : 'Hết giờ: chỉ ngẫu nhiên') + '</p>' : '');
    }
    if (st === 'strike') {
      // the face, then the drum, then the card turns, then the stamp (timed from the server's moment: a reload continues)
      const el = since(v, v.stageAgo), k = 'sk' + v.shot, r = v.shotRole || 'quan', P = T().SPOT_MS;
      return '<div class="nt-strike' + (v.hit ? ' hit' : ' miss') + '" data-key="' + esc(k) + '" data-keep="' + esc(k) + '" style="--el:' + Math.round(-el) + 'ms;--sp:' + P + 'ms;--tn:' + turnAt() + 'ms;--ht:' + hitAt() + 'ms"><i class="nt-sdim" aria-hidden="true"></i>' +
        '<p class="nt-say nt-sline"><b>' + esc(v.hunter === v.me ? 'Bạn' : v.hunter) + '</b> chỉ mặt <b>' + esc(v.shot === v.me ? 'bạn' : v.shot) + '</b></p>' +
        '<div class="nt-sbox"><span class="nt-drum" aria-hidden="true">' + pic('drum', 'nt-drumi', '<i></i>') + '</span>' +
        '<span class="nt-scard"><span class="nt-sin"><span class="nt-fside back">' + cardBack() + '</span><span class="nt-fside front nt-sface">' + (r === 'rua' ? pic('claw', 'nt-sclaw', '') : '') + K().av(v.shot, 'lg') + '<em class="nt-srole r-' + r + '">' + ROLE[r] + '</em></span></span></span></div>' +
        '<div class="nt-stamp sres big ' + (v.hit ? 'no' : 'ok') + '">' + (v.hit ? 'Trúng rồi!' : 'Trượt rồi!') + '<small>' + (v.hit ? 'Triệu cướp nỏ thần' : v.rua ? 'Rùa Vàng: ' + esc(v.rua === v.me ? 'bạn' : v.rua) : 'Âu Lạc giữ được nỏ thần') + '</small></div></div>';
    }
    return '';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    nt.render = ctx.render;
    armDone(v, ctx.render); armStrike(v, ctx.render); armFlip(v, ctx.render); if (v.phase !== 'over') { nt.tlOpen = nt.tlTouched = false; nt.fitKey = null; }
    if (v.phase === 'over') { fitEnd(v, ctx.render); return '<section class="pk-ph nt over">' + endHTML(v, false) + '</section>'; }
    if (v.stage !== 'mission' || v.myPlay) nt.sel = null;
    return '<section class="pk-ph nt st-' + v.stage + '">' +
      '<div class="nt-top">' + track(v, false) + '<button class="pk-guide-btn nt-help" data-act="nt-guide">Luật</button></div>' +
      bar(v) + table(v, false) + hist(v) + '<div class="pk-act">' + actions(v) + '</div></section>';
  }
  // the end folds the turned-down teams only when the page really does not fit: drawn open first, measured, folded if it spills
  function fitEnd(v, re) {
    const key = v.props.length + '|' + v.why + '|' + (typeof innerHeight !== 'undefined' ? innerHeight : 0);
    if (nt.fitKey === key) return; nt.fitKey = key; nt.tlFold = false; nt.tlTight = false;
    if (typeof requestAnimationFrame === 'undefined') return;
    const spills = () => { const e = document.querySelector('.pk-ph.nt.over'); return e && (e.offsetHeight > (parseFloat(getComputedStyle(e).minHeight) || 0) + 1 || document.scrollingElement.scrollHeight > innerHeight + 1); };
    // step 1: fold the turned-down teams; step 2 (still spilling): one highlight fewer
    const step = () => { if (nt.fitKey !== key || !spills()) return false; if (!nt.tlFold) nt.tlFold = true; else if (!nt.tlTight) nt.tlTight = true; else return false; if (re) re(); return true; };
    requestAnimationFrame(() => { if (step()) requestAnimationFrame(step); });
    setTimeout(() => { if (step()) requestAnimationFrame(step); }, 600); // fonts and faces settle
  }
  if (typeof window !== 'undefined') window.addEventListener('resize', () => { if (nt.fitKey && nt.render) { nt.fitKey = null; nt.render(); } });
  // every voted proposal, newest first: Lạc Tướng (coin) → team, ✗ voters, Đéo or ✓/✗ + Phá.
  // Three rows show; when there are more, the earlier rings fold to the team that went (oldest first); the rest scrolls.
  function hist(v) {
    const voted = v.props.filter(p => p.votes), cur = v.phase === 'play' ? v.mission : 5;
    const build = fold => { const out = [];
      for (let m = 0; m <= Math.min(Math.max(cur, ...voted.map(p => p.m)), 4); m++) {
        const ps = voted.filter(p => p.m === m), go = ps.filter(p => p.ok).pop();
        if (m < fold && go) out.push(propRow(v, go, 0, ps.length - 1)); else ps.forEach(p => out.push(propRow(v, p, 0)));
      }
      return out; };
    let fold = hunting(v) ? 5 : 0, rows = build(fold); // the last chance: every ring on one row (the team that went, +N đéo)
    const MAXR = hunting(v) ? (short() ? 3 : 5) : short() ? 3 : 4;
    const lim = hunting(v) || v.phase !== 'play' ? 5 : cur;
    while (rows.length > MAXR && fold < lim) rows = build(++fold);
    return '<ol class="nt-hist r' + Math.max(1, Math.min(MAXR, rows.length)) + '" data-key="nt-hist">' + (rows.length ? rows.reverse().join('') : '<li class="none" aria-hidden="true"></li>') + '</ol>';
  }
  // the bottom row: Vai always in the left slot; the moment's buttons on the right, or a status line (NAM-NGU §D4a)
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clock = lab => v.ms != null && v.msTotal ? A.tbar(end, v.msTotal, lab) : '';
    const say = t => '<p class="pk-status"><i></i><span>' + t + '</span></p>';
    const ring = () => v.ms != null && v.msTotal ? A.ring(end, v.msTotal) : '';
    const hold = '<button class="btn ghost nt-holdbtn' + (nt.hold ? ' on' : '') + '" data-nt-hold="1" aria-label="Giữ để xem vai"><span class="nt-vaiic">' + cardBack() + '</span>Vai</button>';
    const row = (right, top, two) => '<div class="pk-turn">' + (top || '') + '<div class="nt-row' + (two ? ' two' : '') + '">' + hold + right + '</div></div>';
    const st = v.stage, size = v.sizes[v.mission], L = v.leader;
    if (st === 'deal') {
      if (!me.ready) return row('<button class="btn timed" data-act="nt-ready">' + (v.ms != null ? A.ring(end, v.msTotal) : '') + 'Đã xem</button>');
      return row(say('Nhớ vai, đừng để lộ'), clock('Hết giờ: bắt đầu chọn đội'));
    }
    if (st === 'team') {
      if (L === v.me) return row('<button class="btn' + (v.ms != null ? ' timed' : '') + '" data-act="nt-go"' + (v.team.length === size ? '' : ' disabled') + '>' + ring() + 'Chốt đội</button>');
      return row(say(v.team.length === size ? 'Chờ Lạc Tướng chốt đội' : 'Lạc Tướng đang chọn đội'), clock('Hết giờ: đội ngẫu nhiên'));
    }
    if (st === 'vote') {
      if (v.myVote === null) return row('<button class="btn nt-no" data-act="nt-vote" data-y="0">' + voteTok(false, 'nt-btok') + 'Không</button><button class="btn nt-yes' + (v.ms != null ? ' timed' : '') + '" data-act="nt-vote" data-y="1">' + ring() + voteTok(true, 'nt-btok') + 'Theo</button>', '', true);
      return row(say('Đã bỏ <b class="' + (v.myVote ? 'nt-y' : 'nt-n') + '">' + (v.myVote ? 'Theo' : 'Không') + '</b>'), clock('Hết giờ: tính Theo'));
    }
    if (st === 'reveal') { const l = v.last || {}; return row(say(l.ok ? 'Đội ' + (l.team || []).length + ' người đi xây' : v.rejects >= 5 ? 'Hết ván · xem kết quả' : 'Tiếp: <b>' + esc(nextOf(v, l.leader)) + '</b> chọn đội')); }
    if (st === 'mission') {
      if (v.onTeam && !v.myPlay) return row('<button class="btn' + (v.ms != null ? ' timed' : '') + '" data-act="nt-play"' + (nt.sel ? '' : ' disabled') + '>' + ring() + 'Nộp thẻ</button>');
      return row(say(v.onTeam ? 'Đã nộp thẻ' : 'Đội đang xây'), clock('Hết giờ: tự nộp Xây'));
    }
    if (st === 'flip') {
      const d = shown(v, v.mission);
      if (!d) return row(say('Lật thẻ vòng thành ' + (v.mission + 1)));
      const ok = v.done.filter(x => x && x.ok).length, bad = v.done.filter(x => x && !x.ok).length;
      return row(say(ok >= 3 ? 'Ba vòng đứng vững · <b>cơ hội cuối</b>' : bad >= 3 ? 'Hết ván · xem kết quả' : 'Tiếp: <b>' + esc(nextOf(v, v.leader)) + '</b> chọn đội'));
    }
    if (st === 'hunt') {
      if (v.hunter === v.me) return row('<button class="btn timed nt-stab" data-act="nt-stab"' + (v.aim ? '' : ' disabled') + '>' + ring() + '<span class="nt-stabl">🏹 Chỉ mặt</span></button>');
      return row(say(v.mySide === 'tr' ? 'Bàn nhau: ai là Rùa Vàng?' : 'Giữ mặt tỉnh bơ'), clock(v.aim ? 'Hết giờ: chỉ người đang nhắm' : 'Hết giờ: chỉ ngẫu nhiên'));
    }
    if (st === 'strike') return row(say(since(v, v.stageAgo) < hitAt() ? 'Tùng… tùng…' : 'Sắp lật bài cả bàn…'));
    return '';
  }

  /* ---------- the role card (held) and the rules ---------- */
  const LINE = {
    rua: 'Bạn thấy mặt mọi người phe Triệu. Dẫn dắt Âu Lạc, nhưng đừng để Trọng Thủy nhận ra bạn.',
    my: 'Hai người tỏa ánh vàng: một là Rùa Vàng thật, một là Rùa Giả. Bạn không biết ai là ai.',
    quan: 'Dựng ba vòng thành. Đi xây chỉ được nộp <b>Xây</b>.',
    tt: 'Phá ba vòng thành. Nếu Âu Lạc dựng xong, bạn được một lần chỉ mặt Rùa Vàng.',
    gia: 'Bạn đội lốt Rùa Vàng: Mỵ Châu thấy bạn tỏa ánh vàng. Đi xây được <b>Xây</b> hoặc <b>Phá</b>.',
    gd: 'Phá ba vòng thành. Đi xây được chọn <b>Xây</b> hoặc <b>Phá</b>.'
  };
  const KNOW_TITLE = { rua: 'Phe Triệu', my: 'Ánh vàng', tt: 'Đồng bọn', gia: 'Đồng bọn', gd: 'Đồng bọn' };
  function roleCard(v) {
    const r = v.myRole; if (!r) return '';
    const s = SIDE_OF[r], kn = v.knows || [];
    const face = k => '<span class="nt-kf m-' + k.mark + '">' + (k.mark === 'glow' ? '<span class="nt-kav">' + pic('fx-glow', 'nt-fxg', '') + K().av(k.name, 'md') + '</span><b>' + esc(k.name) + '</b>' : K().av(k.name, 'sm') + esc(k.name)) + (k.mark === 'tt' || k.mark === 'gia' ? '<em>' + ROLE[k.mark] + '</em>' : '') + '</span>';
    return '<div class="nt-role ' + s + ' r-' + r + '"><small class="nt-rside">Phe ' + SIDE[s] + '</small><span class="nt-rwrap">' + (r !== 'quan' && r !== 'gd' ? '<i class="nt-rays" aria-hidden="true"></i>' : '') + roleArt(r) + '</span><h2>' + ROLE[r] + '</h2>' +
      '<p>' + LINE[r] + '</p>' +
      (KNOW_TITLE[r] ? '<div class="nt-mates"><small>' + KNOW_TITLE[r] + '</small>' + (kn.length ? kn.map(face).join('') : '<span>Không có</span>') + '</div>' : '') +
      '<em class="nt-rhint">Thả tay là úp lại</em></div>';
  }
  function phoneModal(v) {
    if (nt.hold && v.myRole && v.phase === 'play') return '<div class="modal-bg nt-holdbg"><div class="modal nt-rmodal">' + roleCard(v) + '</div></div>';
    if (nt.guide) return '<div class="modal-bg" data-act="nt-guide"><div class="modal nt-modal"><div class="nt-mscroll"><h3>🐢 Nỏ Thần</h3>' + rules() + '</div><button class="btn ghost nt-close" data-act="nt-guide">Đóng</button></div></div>';
    return '';
  }
  function rules() {
    const EMB = { rua: '🐢', tt: '🏹', my: '👸', gia: '🎭' };
    const rl = (r, t) => '<li><span class="nt-rli">' + EMB[r] + '</span><span><b class="nt-sname ' + SIDE_OF[r] + '">' + ROLE[r] + '</b> ' + t + '</span></li>';
    return '<div class="pk-rules nt-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Nỏ Thần</b>. 5–10 người. Âu Lạc dựng năm <b>vòng thành</b> Cổ Loa, nhưng gián điệp <b class="nt-sname tr">nhà Triệu</b> trà trộn trong thợ xây. Người phe Triệu biết mặt nhau.</p>' +
      '<table class="nt-rt"><tr><th>Người</th><td>5</td><td>6</td><td>7</td><td>8</td><td>9</td><td>10</td></tr><tr><th>Phe Triệu</th><td>2</td><td>2</td><td>3</td><td>3</td><td>3</td><td>4</td></tr></table>' +
      '<p><b>Chọn đội:</b> Lạc Tướng (' + token() + ', đổi theo vòng ghế) chạm mặt chọn người đi xây, rồi <b>Chốt đội</b>.</p>' +
      '<p><b>Duyệt:</b> cả bàn bỏ phiếu <b class="nt-y">Theo</b> hoặc <b class="nt-n">Không</b>, lật cùng lúc. Theo nhiều hơn thì đi xây; không thì Lạc Tướng kế tiếp chọn lại. <b>Đéo</b> 5 lần liền là Triệu thắng.</p>' +
      '<p><b>Xây:</b> người trong đội bí mật nộp <b>Xây</b> hoặc <b>Phá</b>. Âu Lạc chỉ được Xây. Có một Phá là vòng thành sụp (vòng 4 từ 7 người cần 2 Phá).</p>' +
      '<div class="nt-rcards"><span>' + cardFace('x') + '</span><span>' + cardFace('p') + '</span></div>' +
      '<p><b>Vai:</b></p><ul class="nt-rroles">' + rl('rua', 'thấy mặt cả phe Triệu, nhưng phải giấu mình.') + rl('tt', 'thủ lĩnh Triệu, cầm cơ hội cuối.') +
      rl('my', 'thấy hai người tỏa ánh vàng: Rùa Vàng và Rùa Giả, không biết ai là ai.') + rl('gia', 'Triệu đội lốt Rùa Vàng trước mắt Mỵ Châu.') + '</ul>' +
      '<p class="nt-rsmall">Mỵ Châu và Rùa Giả có mặt từ 7 người (đổi trong phòng chờ). Còn lại là Quân Âu Lạc và Gián Điệp.</p>' +
      '<p><b>Thắng:</b> ba vòng sụp là Triệu thắng ngay. Ba vòng đứng vững thì Triệu lật bài, bàn nhau, và <b>Trọng Thủy chỉ mặt một người</b>: trúng Rùa Vàng là Triệu cướp nỏ thần và thắng; trượt là Âu Lạc thắng.</p></div>';
  }

  /* ---------- big screen ---------- */
  const nays = (p, max) => { const l = p.votes ? Object.keys(p.votes).filter(n => !p.votes[n]) : []; max = max || 5;
    return '<span class="nt-nays">' + (l.length ? '<i class="nt-nx">✗</i>' + l.slice(0, max).map(n => K().av(n, 'xs')).join('') + (l.length > max ? '<small>+' + (l.length - max) + '</small>' : '') : '') + '</span>'; };
  // one proposal as a row: a team that went is coloured by its ring's result (✓/✗ and the Phá), a turned-down one says Đéo
  function propRow(v, p, max, rejs) {
    max = max || Math.max(4, 11 - p.team.length);
    const d = p.ok ? shown(v, p.m) : null, cls = p.ok === null ? 'now' : !p.ok ? 'rej' : !d ? 'go' : d.ok ? 'ok' : 'no';
    const res = p.ok === null ? '<em>đang duyệt</em>' : !p.ok ? '<b>Đéo</b>' : !d ? '<b>Đi</b>' : '<b>' + (d.ok ? '✓' : '✗') + (d.fails ? ' ' + d.fails + ' Phá' : '') + '</b>';
    return '<li class="' + cls + '"><span class="nt-lm">' + (p.m + 1) + '</span><span class="nt-ldr">' + K().av(p.leader, 'sm') + token() + '</span><i class="nt-arw" aria-hidden="true">›</i>' +
      '<span class="nt-lteam">' + p.team.map(n => K().av(n, 'sm')).join('') + '</span>' + (rejs ? '<i class="nt-hrej">+' + rejs + ' đéo</i>' : '') + (p.votes ? nays(p, max) : '<span class="nt-nays"></span>') + res + '</li>';
  }
  function tvLog(v) {
    if (hunting(v)) { const rs = [];
      for (let m = 0; m < 5; m++) { const ps = v.props.filter(p => p.m === m && p.votes), go = ps.filter(p => p.ok).pop(); if (go) rs.push(propRow(v, go, 6, ps.length - 1)); }
      return '<aside class="nt-log all"><h3>Nhật ký · 5 vòng</h3><ol>' + rs.reverse().join('') + '</ol></aside>'; }
    const MAX = 3, all = v.props.slice().reverse(), rows = all.slice(0, MAX).map(p => propRow(v, p, 10)).join('');
    const more = all.length > MAX ? '<li class="more">+' + (all.length - MAX) + ' đề cử trước</li>' : '';
    return '<aside class="nt-log"><h3>Nhật ký</h3><ol>' + (rows || '<li class="none">Chưa có đội nào</li>') + more + '</ol></aside>';
  }
  function tvClock(v) {
    const lab = { deal: 'Hết giờ: bắt đầu chọn đội', team: 'Hết giờ: đội ngẫu nhiên', vote: 'Hết giờ: tính Theo', mission: 'Hết giờ: tự nộp Xây', hunt: v.aim ? 'Hết giờ: chỉ người đang nhắm' : 'Hết giờ: chỉ ngẫu nhiên' }[v.stage];
    if (!lab || v.ms == null || !v.msTotal) return '';
    return '<div class="nt-tclock">' + K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, lab) + '</div>';
  }
  const bg = () => '<div class="nt-bg">' + pic('bg', 'nt-bgimg', '<span class="nt-bgfb"></span>') + '</div>';
  const SPOTS = [[25.4, 74.9], [25.4, 12.9], [49.6, 5.7], [73.9, 12.9], [73.2, 74.9]]; // the five clearings painted on bg.webp's rampart
  function tvHTML(v) {
    armDone(v, () => { if (nt.rerender) nt.rerender(); }); armStrike(v, () => { if (nt.rerender) nt.rerender(); }); armFlip(v, () => { if (nt.rerender) nt.rerender(); });
    if (v.phase === 'over') return '<main class="nt-tv over">' + bg() + endHTML(v, true) + '</main>';
    const nodes = [0, 1, 2, 3, 4].map(i => '<div class="nt-spot s' + i + '" style="left:' + SPOTS[i][0] + '%;top:' + SPOTS[i][1] + '%">' + node(v, i, true) + '</div>').join('');
    return '<main class="nt-tv st-' + v.stage + '"><div class="nt-stage nt-table tv n' + v.players.length + (v.stage === 'strike' ? ' strike' : '') + (v.stage === 'hunt' && v.aim ? ' aiming' : '') + '">' + pic('bg', 'nt-mapimg', '<span class="nt-mapfb"></span>') + nodes +
      aimLine(v, true) + '<div class="nt-trej">' + (hunting(v) ? '<div class="nt-rej built"><span>Ba vòng đứng vững</span></div>' : rejects(v)) + '</div>' + tvLog(v) + light(v, true) +
      v.players.map((p, i) => seat(v, p, i, true)).join('') +
      '<div class="nt-mid st-' + v.stage + '">' + mid(v, true) + tvClock(v) + '</div></div></main>';
  }

  /* ---------- the end: the story of the game ---------- */
  function story(v) {
    const role = n => (v.players.find(p => p.name === n) || {}).role;
    const went = {}, fails = {}, pha = {}, nay = {};
    v.done.forEach(d => { if (!d) return; d.team.forEach(n => { went[n] = (went[n] || 0) + 1; if (!d.ok) fails[n] = (fails[n] || 0) + 1; if (d.plays && d.plays[n] === 'p') pha[n] = (pha[n] || 0) + 1; }); });
    v.props.forEach(p => { if (p.votes) Object.keys(p.votes).forEach(n => { if (!p.votes[n]) nay[n] = (nay[n] || 0) + 1; }); });
    const order = n => v.players.findIndex(p => p.name === n);
    const tops = (names, key) => { if (!names.length) return null; const best = names.map(key).sort((a, b) => a < b ? -1 : a > b ? 1 : 0)[0];
      const l = names.filter(n => key(n) === best).sort((a, b) => order(a) - order(b)); return l.length <= 3 ? l : null; };
    const pad = x => String(100 + x);
    const maxOf = o => tops(Object.keys(o).filter(n => o[n] > 0), n => pad(99 - o[n]));
    const spies = v.players.filter(p => p.side === 'tr').map(p => p.name);
    const trusted = maxOf(went), sly = tops(spies, n => pad(fails[n] || 0) + pad(99 - (went[n] || 0))), breaker = maxOf(pha), nayL = maxOf(nay);
    return { trusted, trustedN: trusted ? went[trusted[0]] : 0, trustedTr: trusted ? trusted.filter(n => SIDE_OF[role(n)] === 'tr') : [], sly, slyFails: sly ? fails[sly[0]] || 0 : 0, slyWent: sly ? went[sly[0]] || 0 : 0,
      breaker, breakerN: breaker ? pha[breaker[0]] : 0, nay: nayL, nayN: nayL ? nay[nayL[0]] : 0 };
  }
  // every proposal in order: the turned-down ones (who said ✗) under their ring, then the team that went, its ✗ voters,
  // ✓/✗ and how many Phá (whose, ringed red)
  function timeline(v, tv) {
    const max = tv ? 10 : v.players.length >= 9 ? 4 : 6;
    return '<ol class="nt-tl">' + v.done.map((d, i) => {
      const ps = v.props.filter(x => x.m === i && x.votes);
      const rj = ps.filter(x => !x.ok);
      const rej = !rj.length ? '' : rj.map(p => '<li class="rej"><span class="nt-tln">' + (i + 1) + '</span><span class="nt-tll">' + K().av(p.leader, 'xs') + token() + '</span>' +
        '<span class="nt-tlt">' + p.team.map(n => '<span>' + K().av(n, 'xs') + '</span>').join('') + '</span>' + nays(p, max) + '<b>Đéo</b></li>').join('');
      if (!d) {
        if (ps.length) return rej;
        if (i && !v.done[i - 1] && !v.props.some(x => x.m === i - 1)) return rej;
        let j = i; while (j < 4 && !v.done[j + 1] && !v.props.some(x => x.m === j + 1)) j++;
        return rej + '<li class="none"><span class="nt-tln">' + (i + 1) + '</span><em>' + (j > i ? 'Vòng ' + (i + 1) + '–' + (j + 1) + ' chưa xây' : v.sizes[i] + ' người · chưa xây') + '</em></li>';
      }
      const p = ps.filter(x => x.ok).pop() || { votes: null };
      return rej + '<li class="' + (d.ok ? 'ok' : 'fail') + '"><span class="nt-tln">' + (i + 1) + '</span><span class="nt-tll">' + K().av(d.leader, 'xs') + token() + '</span>' +
        '<span class="nt-tlt">' + d.team.map(n => '<span class="' + (d.plays && d.plays[n] === 'p' ? 'pha' : '') + '">' + K().av(n, 'xs') + '</span>').join('') + '</span>' +
        nays(p, max) + '<b>' + (d.ok ? '✓' : '✗') + (d.fails ? ' ' + d.fails + ' Phá' : '') + '</b></li>';
    }).join('') + '</ol>';
  }
  const TR_ORDER = { gd: 0, gia: 1, tt: 2 }; // the unmasking keeps Trọng Thủy for last
  function endHTML(v, tv) {
    const w = v.win, st = story(v), me = meOf(v), mine = me && v.winners.indexOf(v.me) >= 0;
    const rua = (v.players.find(p => p.role === 'rua') || {}).name, shotNm = v.shot;
    const sub = { three: 'Ba vòng thành đứng vững', fail: 'Ba vòng thành sụp đổ', reject: 'Năm lần Đéo liên tiếp', host: 'Chủ phòng kết thúc sớm', empty: 'Một phe không còn ai',
      miss: hunterRole(v) + ' chỉ nhầm ' + esc(shotNm || ''), hunt: hunterRole(v) + ' tìm ra Rùa Vàng' }[v.why] || '';
    const title = w ? SIDE[w] + ' thắng!' : 'Ván kết thúc';
    const head = '<div class="nt-endhead">' + (w ? '<span class="nt-artwrap"><i class="nt-rays" aria-hidden="true"></i>' + pic(w === 'al' ? 'seal-built' : v.why === 'hunt' ? 'claw' : 'seal-collapsed', 'nt-endemb', '') + '</span>' : '') + '<div><h2 class="nt-endst">' + title + '</h2><p class="nt-endsub">' + sub + '</p>' +
      (!tv && me && w ? '<p class="nt-mine' + (mine ? ' won' : '') + '">' + (mine ? '🎉 Phe bạn thắng!' : 'Phe bạn thua rồi') + '</p>' : '') + '</div>' + (tv ? '' : '<i class="fab-spot end-ok nt-endfab" aria-hidden="true"></i>') + '</div>';
    // the unmasking: every Triệu card turns over one by one (Trọng Thủy last) and the role stamp lands on the face;
    // then the Âu Lạc line with Rùa Vàng (cheered) and Mỵ Châu marked; then the story
    const trs = v.players.filter(p => p.side === 'tr').sort((a, b) => TR_ORDER[a.role] - TR_ORDER[b.role]), UV = 900, STEP = 700, t0 = UV + trs.length * STEP;
    const sides = '<div class="nt-unveil' + (w === 'tr' ? ' win' : '') + '"><h4>Phe Triệu</h4><div class="nt-uvrow">' + trs.map((p, i) =>
      '<span class="nt-uv' + (p.name === v.me ? ' me' : '') + ' r-' + p.role + '" style="--d:' + (UV + i * STEP) + 'ms"><span class="nt-uvc"><span class="nt-uvs back">' + cardBack() + '</span><span class="nt-uvs face">' + K().av(p.name, 'md') + '</span></span>' +
      '<b>' + esc(p.name) + '</b><em class="nt-uvst">' + ROLE[p.role] + '</em></span>').join('') + '</div></div>' +
      '<div class="nt-alline' + (w === 'al' ? ' win' : '') + (v.why === 'miss' && rua ? ' hero' : '') + '"><h4>Phe Âu Lạc</h4>' +
      (v.why === 'miss' && rua ? '<div class="nt-hero' + (rua === v.me ? ' me' : '') + '"><span class="nt-herof"><i class="nt-rays" aria-hidden="true"></i>' + K().av(rua, tv ? 'lg' : 'md') + '</span><span class="nt-herot"><em>Rùa Vàng</em><b>' + esc(rua) + '</b><small>' + esc(v.hunter || '') + ' chỉ nhầm, nỏ thần còn đây</small></span></div>' : '') +
      '<div>' + v.players.filter(p => p.side === 'al' && !(v.why === 'miss' && p.name === rua)).sort((a, b) => (a.role === 'rua' ? -2 : a.role === 'my' ? -1 : 0) - (b.role === 'rua' ? -2 : b.role === 'my' ? -1 : 0)).map(p =>
        '<span class="' + (p.name === v.me ? 'me ' : '') + 'r-' + p.role + (p.name === shotNm ? ' shot' : '') + '">' + K().av(p.name, tv ? 'md' : 'sm') + '<b>' + esc(p.name) + '</b>' + (p.role === 'rua' || p.role === 'my' ? '<em>' + ROLE[p.role] + '</em>' : '') + '</span>').join('') + '</div></div>';
    const hl = [];
    const who = l => l.map(esc).join(', '), each = l => l.length > 1 ? ' mỗi người' : '';
    if (v.hunter && shotNm && !(v.why === 'miss' && !tv)) hl.push('<li class="hunt' + (v.hit ? ' hit' : '') + '"><span>Cơ hội cuối</span><b>' + esc(v.hunter) + ' → ' + esc(shotNm) + '</b><small>' + (v.hit ? 'trúng Rùa Vàng!' : 'trượt · Rùa Vàng: ' + esc(rua || '?')) + '</small></li>');
    else if (rua && !(v.why === 'miss' && !tv)) hl.push('<li class="hunt"><span>Rùa Vàng</span><b>' + esc(rua) + '</b><small>biết hết mà giấu mình</small></li>');
    if (st.trusted) hl.push('<li><span>Được tin nhất</span><b>' + who(st.trusted) + '</b><small>đi xây ' + st.trustedN + ' lần' + each(st.trusted) + (st.trustedTr.length ? ' · ' + (st.trusted.length > 1 ? who(st.trustedTr) + ' ' : '') + 'là Triệu!' : '') + '</small></li>');
    if (st.sly) hl.push('<li class="trx"><span>' + (st.slyFails ? 'Gián điệp kín nhất' : 'Gián điệp lọt lưới') + '</span><b>' + who(st.sly) + '</b><small>' + (st.slyWent ? 'đi xây ' + st.slyWent + ' lần' + (st.slyFails ? ', ' + st.slyFails + ' vòng sụp' : ', không lộ') : 'chưa từng được chọn') + '</small></li>');
    if (st.breaker) hl.push('<li class="trx"><span>Phá nhiều nhất</span><b>' + who(st.breaker) + '</b><small>' + st.breakerN + ' thẻ Phá' + each(st.breaker) + '</small></li>');
    if (st.nay) hl.push('<li><span>Hay nói Không</span><b>' + who(st.nay) + '</b><small>' + st.nayN + ' lần ✗' + each(st.nay) + '</small></li>');
    const hlN = Math.min(hl.length, tv ? 6 : (short() && v.players.length >= 9 ? 2 : 3) - (nt.tlTight ? 1 : 0));
    const hlHTML = '<ul class="nt-hl" style="grid-template-columns:repeat(' + Math.max(1, Math.min(hlN, 3)) + ',minmax(0,1fr))">' + hl.slice(0, hlN).join('') + '</ul>';
    // tight space: the teams that were turned down fold into one row; open, they replace the highlights (phone: a tap; big screen: always folded)
    const nRej0 = v.props.filter(x => x.votes && !x.ok).length, nDone = v.done.filter(Boolean).length;
    const nRej = (tv ? nDone + nRej0 > (v.players.length >= 9 ? 4 : 6) : nt.tlFold) ? nRej0 : 0, open = !tv && nt.tlOpen && nRej > 0;
    const fold = !nRej ? '' : tv ? '<p class="nt-tlmore still">+' + nRej + ' lần Đéo</p>'
      : '<button class="nt-tlmore" data-act="nt-tl" aria-expanded="' + open + '">' + (open ? '▴ Thu gọn' : '▾ ' + nRej + ' lần Đéo') + '</button>';
    const tl = '<section class="nt-endtl"><h4>Năm vòng thành · ✗ ai nói Không</h4>' + timeline(v, tv) + fold + '</section>';
    const wrap = '<div class="nt-end' + (tv ? ' tv' : '') + (w ? ' w-' + w : '') + (!tv && me && w && !mine ? ' lost' : '') + (open ? ' open' : '') + (nRej ? ' fold' : '') + (nt.tlTouched && !tv ? ' calm' : '') + '" style="--t0:' + t0 + 'ms">';
    if (tv) return wrap + '<div class="nt-endl">' + head + sides + '</div><div class="nt-endr">' + tl + hlHTML + '</div></div>';
    return wrap + head + sides + tl + hlHTML + '<div class="nt-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div>';
  }

  /* ---------- moments ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const loud = tv || !quiet, base = tv ? '.nt-tv' : '.pk-ph.nt';
    evs.forEach(e => {
      if (e.type === 'deal') { if (loud) A.sfx('deal', 0.6); }
      else if (e.type === 'lead') { if (loud) A.sfx('turn', 0.5); if (!tv && e.who === v.me) { A.sfx('yourturn', 0.8); buzz([60, 40, 60]); } }
      else if (e.type === 'pick') { if (tv || v.leader === v.me) A.sfx('tick', 0.4); }
      else if (e.type === 'propose') { if (loud) A.sfx('gong', 0.5); buzz([40, 30, 40]); }
      else if (e.type === 'voted') { if (tv) A.sfx('blip', 0.4); }
      else if (e.type === 'reveal') {
        const re0 = tv ? nt.rerender : nt.render; at(DONE() + 20, () => { if (re0) re0(); if (loud) A.sfx('flip', 0.6); });
        at(520 + DONE(), () => {
          const sel = base + ' .nt-stamp';
          if (e.ok) { if (loud) A.sfx('start', 0.6); if (CT) CT.slam(sel, 1); }
          else if (e.rejects >= 5) { A.sfx('thump', 0.9); if (CT) { CT.slam(sel, 3); CT.shake(3, !tv); } buzz([200, 60, 200]); }
          else { if (loud) A.sfx('nope', 0.6); if (CT) { CT.slam(sel, e.rejects >= 4 ? 2 : 1); if (e.rejects >= 4 && (tv || !quiet)) CT.shake(1, false); } }
        });
      }
      else if (e.type === 'mission') { nt.sel = null; if (!tv && e.team.indexOf(v.me) >= 0) { A.sfx('yourturn', 0.8); buzz([60, 40, 60]); } }
      else if (e.type === 'played') { if (tv) A.sfx('chip', 0.4); }
      else if (e.type === 'flip') {
        const re1 = tv ? nt.rerender : nt.render; at(DONE() + 20, () => { if (re1) re1(); if (loud) A.sfx('shuffle', 0.5); });
        e.cards.forEach((c, i) => at(T().FLIP_LEAD + i * T().FLIP_STEP + 260, () => {
          if (loud) A.sfx('flip', 0.7);
          if (c === 'p') { if (loud) A.sfx('thump', 0.8); if (CT) { CT.slam(document.querySelector(base + ' .nt-flip[data-fi="' + i + '"]'), 2); if (tv || !quiet) CT.shake(tv ? 2 : 1, false); } buzz([90]); }
        }));
        at(resultAt(e.cards.length) + 80, () => {
          const re = tv ? nt.rerender : nt.render; if (re) re(); // the route node, its Phá dots, the log row and the status follow the stamp
          if (CT) CT.slam(base + ' .nt-stamp.res', e.ok ? 2 : 3);
          if (e.ok) { if (loud) { A.sfx('coin', 0.7); A.sfx('crackers', 0.5); } }
          else { if (loud) { A.sfx('crash', 0.7); A.sfx('explode', 0.5); } if (CT && (tv || !quiet)) CT.shake(2, false); }
        });
      }
      // the last chance opens: the Triệu turn face up on the table one by one, the hunter's phone calls him
      else if (e.type === 'hunt') {
        if (loud) { A.sfx('gong', 0.6); A.sfx('targeted', 0.6); }
        const n = v.players.filter(p => p.role).length;
        for (let i = 0; i < n; i++) at(300 + i * 260 + 120, () => { if (loud) A.sfx('flip', 0.6); });
        if (!tv && e.hunter === v.me) { at(400, () => A.sfx('yourturn', 0.8)); buzz([80, 40, 80]); }
      }
      else if (e.type === 'aim') { if (tv || v.hunter === v.me || v.mySide === 'tr') A.sfx('tick', 0.5); }
      // the strike: spotlight, a drum that speeds up, the card turns, then the hit (it hurts the turtle) or the miss
      else if (e.type === 'strike') {
        if (loud) A.sfx('steal', 0.7);
        [0, 650, 1180, 1580, 1880, 2080].forEach((t, i) => at(T().SPOT_MS + t, () => { if (loud || e.who === v.me) A.sfx('thump', 0.45 + i * 0.08); }));
        at(turnAt() + 120, () => { if (loud || e.who === v.me) A.sfx('flip', 0.8); });
        at(hitAt() + 60, () => {
          const re2 = tv ? nt.rerender : nt.render; if (re2) re2();
          if (CT) CT.slam(base + ' .nt-stamp.sres', 3);
          if (e.hit) { A.sfx('megaBoom', 0.8); if (CT) CT.shake(3, !tv && e.who === v.me); if (!tv && e.who === v.me) buzz([300, 100, 300]); }
          else { if (loud) { A.sfx('saved', 0.7); A.sfx('crackers', 0.5); } at(350, () => { if (loud) A.sfx('win', 0.7); if (CT) CT.slam(document.querySelector(base + ' .nt-side.rv'), 1); }); if (CT) CT.confetti(tv ? 110 : 70); }
        });
      }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        // the unmasking, card by card (timed like endHTML: 900 ms, then 700 ms a face), then the winners' cheer
        const nTr = v.players.filter(p => p.side === 'tr').length;
        for (let i = 0; i < nTr; i++) at(900 + i * 700 + 280, () => { if (loud) A.sfx('flip', 0.7); });
        for (let i = 0; i < nTr; i++) at(900 + i * 700 + 520, () => { if (loud) A.sfx('thump', 0.55); if (CT) CT.slam(document.querySelectorAll(base + ' .nt-uvst')[i], 1); });
        at(900 + nTr * 700, () => { if (loud || won) A.sfx('win', 0.8); if (tv || won) { if (CT) CT.confetti(110); } });
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'nt-guide') { nt.guide = !nt.guide; ctx.render(); return; }
    if (a === 'nt-tl') { nt.tlOpen = !nt.tlOpen; nt.tlTouched = true; K().sfx('tick', 0.4); ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'nt-ready') { K().sfx('chip', 0.5); ctx.send({ type: 'ready' }); return; }
    if (a === 'nt-pick') { K().sfx('tick', 0.5); ctx.send({ type: 'pick', who: el.dataset.n }); return; }
    if (a === 'nt-go') { ctx.send({ type: 'propose' }); return; }
    if (a === 'nt-vote') { K().sfx(el.dataset.y === '1' ? 'chip' : 'knock', 0.6); ctx.send({ type: 'vote', yes: el.dataset.y === '1' }); return; }
    if (a === 'nt-card') {
      if (el.dataset.c === 'p' && v.mySide !== 'tr') { el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); return; } // Âu Lạc: Phá will not lift, no words
      nt.sel = el.dataset.c; K().sfx('flip', 0.4); ctx.render(); return;
    }
    if (a === 'nt-play') { if (!nt.sel) return; const c = nt.sel; K().sfx('snap', 0.6); ctx.send({ type: 'play', card: c }); return; }
    if (a === 'nt-aim') { K().sfx('tick', 0.5); ctx.send({ type: 'aim', who: el.dataset.n }); return; }
    if (a === 'nt-stab') { if (!v.aim) return; K().sfx('steal', 0.6); ctx.send({ type: 'stab' }); }
  }
  // the role card: shown only while Vai is held (same button on every phone, so a glance gives nothing away)
  (function holdCard() {
    if (typeof document === 'undefined') return;
    document.addEventListener('pointerdown', e => {
      const h = e.target.closest && e.target.closest('[data-nt-hold]'); if (!h) return;
      e.preventDefault(); nt.hold = true; K().sfx('flip', 0.5); if (nt.render) nt.render();
    });
    const off = () => { if (!nt.hold) return; nt.hold = false; if (nt.render) nt.render(); };
    document.addEventListener('pointerup', off); document.addEventListener('pointercancel', off);
    window.addEventListener('blur', off); document.addEventListener('visibilitychange', off);
    document.addEventListener('contextmenu', e => { if (nt.hold || (e.target.closest && e.target.closest('[data-nt-hold]'))) e.preventDefault(); });
  })();

  function lobbyOptsHTML(v, attr) {
    const o = Object.assign({ roles2: 2, talkSec: 0, voteSec: 0 }, v.ntOpts || {}), R = (k, l, list) => C().optsRow(v, attr, k, l, list, o), n = (v.claims || []).length;
    const M = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 }, S = { 5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5] };
    const extra = +o.roles2 === 1 || (+o.roles2 === 2 && n >= 7);
    const line = M[n] ? '<p class="nt-lobline">Bàn ' + n + ' người: <b>' + M[n] + ' Triệu</b> · đội ' + S[n].map((x, i) => i === 3 && n >= 7 ? x + '*' : x).join('–') + (n >= 7 ? ' <small>(* cần 2 Phá)</small>' : '') +
      '<br>Vai: Rùa Vàng, Trọng Thủy' + (extra ? ', Mỵ Châu, Rùa Giả' : '') + '</p>' : '<p class="nt-lobline">Cần 5–10 người</p>';
    return '<div class="pk-opts">' + line + R('roles2', 'Mỵ Châu & Rùa Giả', [[2, 'Tự động'], [1, 'Bật'], [0, 'Tắt']]) + R('talkSec', 'Giờ chọn đội', [[0, 'Tắt'], [60, '60s'], [120, '2 phút']]) + R('voteSec', 'Giờ bỏ phiếu', [[0, 'Tắt'], [30, '30s'], [60, '60s']]) + '</div>';
  }

  window.NoThanUI = {
    phone, tvHTML, onAct, phoneModal,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { nt.rerender = rerender; const L0 = nt.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); nt.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML, rulesHTML: rules,
    // chat/chat.js: Cổ Loa from above; jade mine, rice-paper theirs
    chatTheme: { accent: '#e9c46a', mine: '#2d6a4f', mineInk: '#f1faee', theirs: '#f4ecd8', theirsInk: '#22311f', overlay: 'linear-gradient(rgba(10,26,18,.55), rgba(6,18,12,.9))', page: '#0d1f16' },
    // recordings (test/record.mjs GEN_AUTO): a human pace per move, and Nam's moves as real taps on the phone
    recGapFor: (S, m) => ({ ready: 900, pick: 750, propose: 1700, vote: 700, play: S.nt && S.nt.stage === 'flip' ? 500 : 1400, aim: 4200, stab: 600 })[m.type] || 1600,
    recTap: (m) => {
      const tap = sel => { const e = document.querySelector(sel); if (!e) return false; e.click(); return true; };
      const nm = n => '[data-n="' + String(n).replace(/"/g, '\\"') + '"]';
      if (m.type === 'ready') return tap('[data-act=nt-ready]');
      if (m.type === 'vote') return tap('[data-act=nt-vote][data-y="' + (m.yes ? 1 : 0) + '"]');
      if (m.type === 'pick') return tap('[data-act=nt-pick]' + nm(m.who));
      if (m.type === 'propose') return tap('[data-act=nt-go]');
      if (m.type === 'play') { if (!tap('[data-act=nt-card][data-c="' + m.card + '"]')) return false; setTimeout(() => tap('[data-act=nt-play]'), 900); return true; }
      if (m.type === 'aim') return tap('[data-act=nt-aim]' + nm(m.who));
      if (m.type === 'stab') return tap('[data-act=nt-stab]');
      return false;
    }
  };
})();
