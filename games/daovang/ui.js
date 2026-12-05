/* Đào Vàng: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   One cave, one path: the cards turned so far lie in a growing path (left to right, row by row), the explorers still inside
   stand on the next slot (they walk into it as each card turns). Treasure cards are carved stone with a gem and the number;
   the ngọc that could not be split stay on the card as a little pile. Hazards that have shown once glow red, on the path and
   in the danger strip (five hazards, the copies taken out of the game marked under each).
   Phone (one screen, no scrolling): Luật, the five caves, your own tent (only you see it) and the react spot on top; the crew
   (each explorer: in the cave with a torch or home in the tent, the ngọc they carry, their face-down choice); the cave with
   the danger strip, the path and the line of the moment; the row: Về trại | Ở lại (the clock rides on Ở lại: at zero you stay).
   The choice: tap one (it lights; you may change it until the last explorer has chosen). Every choice shows as a face-down card
   on the face, all ticked, a drum roll, then they turn over together (torch / tent) on every screen.
   Big screen: the cave painting; the caves and the danger strip on top; the path big in the middle; the crew down the right.
   End: the tents open one by one, last place first, each count ticking up; the winner sits on the chest.
   The shell routes data-act="dv-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const ART = 'art/daovang/', AV = '?v=1';
  const T = () => window.DaoVang || { DONE_MS: 900, DRUM_MS: 800, REVEAL_MS: 3000, FLIP_MS: 1700, HZ1_MS: 2100, LEAVE_MS: 2300, BOOM_MS: 4300, CAMP_MS: 4400, HZ_NAMES: {} };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const img = (n, cls, alt) => '<img class="' + (cls || '') + '" src="' + ART + n + '.webp' + AV + '" alt="' + esc(alt || '') + '" draggable="false">';
  const NK = () => (dv.nonce ? ':' + dv.nonce : ''); // the shot harness redraws a moment from its start (new keys = new elements)
  const dv = { guide: false, render: null, rerender: null, seen: 0, born: {}, armT: 0 };
  const since = (v, ago) => Date.now() - ((v.receivedAt || Date.now()) - (ago || 0));
  // how long ago a moment began, frozen at the first render that drew it: later renders emit the very same delays, so morph
  // leaves the running animations alone (NAM-NGU Part 3)
  const born = (key, v, ago) => { const b = dv.born; if (!(key in b)) { b[key] = Date.now() - since(v, ago); const ks = Object.keys(b); if (ks.length > 80) delete b[ks[0]]; } return Date.now() - b[key]; };
  const delay = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const who = (v, n) => n === v.me ? 'Bạn' : esc(n);
  const hzName = (v, h) => (v.hzNames || T().HZ_NAMES || {})[h] || h;
  const meOf = v => v.players.find(p => p.name === v.me);
  const gemN = (n, cls, key) => '<b class="dv-gn ' + (cls || '') + '">' + img('gem', 'dv-gi') + '<span' + (key ? ' data-key="' + key + '"' : '') + '>' + n + '</span></b>';
  const LAND_MS = 1400; // the gems from a turned treasure card reach the carried numbers
  const landing = v => { const c = v.path[v.path.length - 1]; return v.stage === 'flip' && c && c.k === 't' && c.share && stageEl(v) < LAND_MS ? c.share : 0; };
  // whoever draws a treasure flip books the redraw for when the gems land (the number ticks up then)
  function landAt(v, re) { const sh = landing(v); if (!sh || !re) return; clearTimeout(dv.landT); dv.landT = setTimeout(() => re(), LAND_MS - stageEl(v) + 30); }
  const stageKey = v => v.game + ':' + v.cave + ':' + v.turn + ':' + v.stage;
  const stageEl = v => born(stageKey(v), v, v.stageAgo);
  // the reveal's windows: every pick ticked → the drum roll → the picks turn over together
  const revWin = v => { if (v.stage !== 'reveal') return 'shown'; const el = stageEl(v); return el < T().DONE_MS ? 'done' : el < T().DONE_MS + T().DRUM_MS ? 'drum' : 'shown'; };
  // whoever draws the reveal books the redraws at its window edges (a late join or a reload must not get stuck)
  function arm(v, re) {
    if (!re || v.stage !== 'reveal') return;
    const el = stageEl(v), edges = [T().DONE_MS, T().DONE_MS + T().DRUM_MS + 40].filter(t => t > el);
    clearTimeout(dv.armT); if (edges.length) dv.armT = setTimeout(() => re(), edges[0] - el + 30);
  }

  /* ---------- cards ---------- */
  const back = () => '<span class="dv-bk"><i></i></span>';
  function face(v, c, warn) {
    if (c.k === 't') return '<span class="dv-fc tr"><b class="dv-num">' + c.v + '</b>' + img('gem', 'dv-tgem') + '</span>';
    if (c.k === 'h') return '<span class="dv-fc hz' + (warn ? ' warn' : '') + '">' + img('hz-' + c.hz, '', hzName(v, c.hz)) + '</span>';
    return '<span class="dv-fc rl' + (c.taken ? ' gone' : '') + '">' + img('relic', '', 'Cổ vật') + '<em class="dv-rv">' + (c.rv || v.nextRelic) + '</em>' + (c.taken ? '<span class="dv-rtk">' + K().av(c.taken, 'xs') + '</span>' : '') + '</span>';
  }
  function slot(v, c, i, tv) {
    const last = i === v.path.length - 1, fresh = last && (v.stage === 'flip' || v.stage === 'boom');
    const warn = c.k === 'h' && v.stage !== 'camp' && (v.seen[c.hz] || 0) === 1;
    const hit = v.boom && c.k === 'h' && c.hz === v.boom.hz;
    let fl = '';
    if (fresh) { const el = stageEl(v); fl = el > 900 ? ' style="animation:none"' : ' style="' + delay(-el) + '"'; }
    const left = c.k === 't' && c.left ? '<em class="dv-left" data-key="l' + c.left + '">' + img('gems-small') + '<b>' + c.left + '</b></em>' : '';
    return '<div class="dv-slot k-' + c.k + (fresh ? ' fresh' : '') + (hit ? ' hit' : '') + (warn ? ' warn' : '') + '" data-key="c-' + c.id + NK() + '" data-i="' + i + '">' +
      '<span class="dv-fl' + (fresh ? ' turn' : '') + '"' + fl + '>' + back() + face(v, c, warn) + '</span>' + left + '</div>';
  }
  // the explorers still inside, on the next slot: they walk into it each time a card turns, and run when the cave collapses
  function walker(v) {
    const playing = v.phase === 'play' && v.stage !== 'camp';
    const n = v.stage === 'boom' && v.boom ? v.boom.victims.length : v.nInside;
    if (!playing || !n) return '<div class="dv-slot ghost" data-key="g' + v.path.length + '"></div>';
    const k = 'w' + v.cave + ':' + v.path.length + (v.stage === 'boom' ? 'b' : '') + NK();
    const el = born(k, v, v.stage === 'boom' || v.stage === 'flip' || v.stage === 'enter' ? v.stageAgo : 99999);
    const run = v.stage === 'boom';
    return '<div class="dv-slot walk' + (run ? ' run' : '') + '" data-key="' + k + '"><span class="dv-wk" style="' + (el > 2600 && !run ? 'animation:none' : delay(-el)) + '">' + img('explorer', 'dv-wimg') + '<b>×' + n + '</b></span></div>';
  }
  // the grid that fits the most card into the box (columns × rows), the box shape guessed: wide on the TV, squarer on the phone
  // the box shape is measured from the screen as drawn (rounded, so it never flaps between two grids)
  function boxAspect(tv) {
    const k = tv ? 'asp1' : 'asp0', el = typeof document !== 'undefined' && document.querySelector(tv ? '.dv-tv .dv-pathbox' : '.pk-ph.dv .dv-pathbox');
    if (el) { const r = el.getBoundingClientRect(); if (r.width > 40 && r.height > 40) dv[k] = Math.round(r.width / r.height * 8) / 8; }
    return dv[k] || (tv ? 2.15 : 1.2);
  }
  function grid(n, tv) {
    const A = boxAspect(tv), R = 352 / 480; let best = [n, 1], bw = 0;
    for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), w = Math.min(A / c, R / r); if (w > bw + 1e-6) { bw = w; best = [c, r]; } }
    return best;
  }
  // when the grid changes shape (4×2 → 4×3), the cards glide to their new places (FLIP), they never snap
  function glide(tv, key) {
    const k = tv ? 'gk1' : 'gk0', was = dv[k]; dv[k] = key;
    if (!was || was === key || typeof document === 'undefined' || calm()) return;
    const sel = (tv ? '.dv-tv' : '.pk-ph.dv') + ' .dv-path > .dv-slot[data-key]', old = {};
    document.querySelectorAll(sel).forEach(e => { old[e.dataset.key] = e.getBoundingClientRect(); });
    Promise.resolve().then(() => document.querySelectorAll(sel).forEach(e => {
      const a = old[e.dataset.key], b = e.getBoundingClientRect(); if (!a || !b.width) return;
      const dx = a.left - b.left, dy = a.top - b.top, sc = a.width / b.width;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sc - 1) < 0.01) return;
      e.animate([{ transformOrigin: '0 0', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')' }, { transformOrigin: '0 0', transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.25,.9,.35,1)' });
    }));
  }
  function path(v, tv) {
    const n = v.path.length + 1, g = grid(Math.max(n, tv ? 3 : 4), tv);
    glide(tv, g[0] + 'x' + g[1]);
    const boom = v.stage === 'boom' ? ' boom' : '';
    let rocks = '';
    if (v.stage === 'boom') { const k = 'rk' + v.cave, el = stageEl(v); rocks = '<div class="dv-rocks" data-key="' + k + '" data-keep="' + k + '">' + Array.from({ length: 14 }, (_, j) => '<i style="left:' + ((j * 37) % 100) + '%;--s:' + (0.6 + (j * 13 % 7) / 10) + ';' + delay(700 + (j * 97) % 900 - el) + '"></i>').join('') + '</div>'; }
    return '<div class="dv-pathbox' + boom + '"><div class="dv-path" style="--cols:' + g[0] + ';--rows:' + g[1] + '">' + v.path.map((c, i) => slot(v, c, i, tv)).join('') + walker(v) + '</div>' + rocks + '</div>';
  }

  /* ---------- the danger strip: which hazards have shown once in this cave, and the copies taken out ---------- */
  function danger(v, tv) {
    return '<div class="dv-danger' + (tv ? ' tv' : '') + '">' + v.hz.map(h => {
      const seen = v.seen[h] || 0, out = 3 - v.hzLeft[h], boomed = v.boom && v.boom.hz === h && (v.stage === 'boom' || v.stage === 'camp');
      return '<span class="dv-dz' + (boomed ? ' boom' : seen === 1 ? ' on' : '') + '" title="' + esc(hzName(v, h)) + '">' + img('hz-' + h) + (seen === 1 && !boomed ? '<b>!</b>' : '') +
        '<i class="dv-cp">' + [0, 1, 2].map(k => '<u class="' + (k >= 3 - out ? 'x' : '') + '"></u>').join('') + '</i></span>';
    }).join('') + '</div>';
  }
  function caves(v, tv) {
    return '<div class="dv-caves' + (tv ? ' tv' : '') + '"><span>Hang</span>' + [1, 2, 3, 4, 5].map(c => {
      const log = v.caveLog[c - 1], cur = c === v.cave && v.phase === 'play' && !log;
      return '<i class="' + (cur ? 'cur' : log ? (log.hz ? 'bad' : 'ok') : '') + '">' + (log && log.hz ? img('hz-' + log.hz) : c) + '</i>';
    }).join('') + '</div>';
  }

  /* ---------- the crew ---------- */
  function pickBadge(v, p) {
    if (!p.inCave && v.stage !== 'reveal' && v.stage !== 'leave') return '';
    if (v.stage === 'choose') return p.picked ? '<i class="dv-pk" data-key="ch' + v.turn + '"><span class="dv-pkc">' + back() + '</span><em>✓</em></i>' : '';
    if (v.stage === 'reveal' || v.stage === 'leave') {
      if (!p.pick) return '';
      const el = born('rv' + v.game + ':' + v.cave + ':' + v.turn, v, v.stage === 'reveal' ? v.stageAgo : 99999), D = T().DONE_MS, R = T().DRUM_MS;
      const st = el > D + R + 700 ? 'animation:none' : '--w:' + Math.round(D - el) + 'ms;--t:' + Math.round(D + R - el) + 'ms';
      return '<i class="dv-pk rv ' + p.pick + (el > D + R + 700 ? ' up' : '') + '" data-key="rv' + v.turn + NK() + '" style="' + st + '"><span class="dv-pkc"><span class="dv-pkin">' + back() +
        '<span class="dv-pkf">' + img(p.pick === 'go' ? 'tent' : 'icon-stay') + '</span></span></span>' + (el < D + R ? '<em>✓</em>' : '') + '</i>';
    }
    return '';
  }
  function state(v, p) {
    const lost = v.boom && v.stage === 'boom' ? v.boom.victims.find(x => x.name === p.name) : null;
    if (lost) return '<b class="dv-lost">' + (lost.lost ? '−' + lost.lost : '0') + '</b>';
    if (p.inCave) { const c = p.carry - landing(v); return gemN(c, 'carry', 'c' + c); }
    // a leaver this turn: the turned tent card already says home; the chip says what went into the tent
    const l = v.stage === 'leave' && v.leave && v.leave.leavers.find(x => x.name === p.name);
    if (l) return '<b class="dv-banked">+' + (l.banked + l.relics.reduce((a, x) => a + x, 0)) + '</b>';
    return '<b class="dv-home">' + img('tent') + '</b>';
  }
  function chip(v, p) {
    const out = !p.inCave && !(v.stage === 'boom' && v.boom && v.boom.victims.some(x => x.name === p.name));
    return '<div class="dv-pl' + (p.name === v.me ? ' me' : '') + (out ? ' out' : '') + (p.gone ? ' gone' : '') + '" data-n="' + esc(p.name) + '" data-key="p-' + esc(p.name) + '">' +
      '<span class="dv-av">' + K().av(p.name, 'sm') + '</span><span class="dv-pt"><span class="dv-pn"><em>' + esc(p.name) + '</em>' + (p.relics ? '<i class="dv-rel">' + img('relic') + (p.relics > 1 ? '<b>' + p.relics + '</b>' : '') + '</i>' : '') + '</span>' + state(v, p) + '</span>' +
      pickBadge(v, p) + '</div>';
  }
  function crew(v) {
    const n = v.players.length, cols = n <= 4 ? n : 4;
    return '<div class="dv-crew n' + n + '" style="--cols:' + cols + '">' + v.players.map(p => chip(v, p)).join('') + '</div>';
  }

  /* ---------- the line of the moment ---------- */
  function say(v, tv) {
    const st = v.stage, last = v.path[v.path.length - 1], inside = v.players.filter(p => p.inCave);
    if (st === 'enter') return '<b>Vào hang ' + v.cave + '!</b>' + (v.cave === v.caves ? ' <small>Hang cuối</small>' : '');
    if (st === 'flip' && last) {
      if (last.k === 't') return '<b>' + gemN('+' + last.share) + ' mỗi người</b>' + (last.left ? ' <small>còn ' + last.left + ' trên lá</small>' : '');
      if (last.k === 'r') return '<b class="dv-gold">Cổ vật!</b> <small>Ai về trại một mình thì lấy</small>';
      return '<b class="dv-red">' + hzName(v, last.hz) + '!</b> <small>Gặp lần nữa là sập hang</small>';
    }
    if (st === 'choose') {
      const n = inside.filter(p => p.picked).length;
      if (!tv && v.inCave && v.myPick) return 'Đã chọn · chờ <b>' + (inside.length - n) + '</b>';
      return '<b>' + n + '/' + inside.length + '</b> đã chọn';
    }
    if (st === 'reveal') {
      const w = revWin(v), ps = v.players.filter(p => p.pick), go = ps.filter(p => p.pick === 'go');
      if (w === 'done') return '<b>' + ps.length + '/' + ps.length + '</b> đã chọn';
      if (w === 'drum') return '<b class="dv-gold">Lật!</b>';
      if (!go.length) return '<b>Cả ' + ps.length + ' ở lại!</b>';
      if (go.length === ps.length) return '<b>Cả bọn về trại!</b>';
      return '<b class="dv-teal">' + go.length + ' về trại</b> · <b class="dv-gold">' + (ps.length - go.length) + ' ở lại</b>';
    }
    if (st === 'leave' && v.leave) {
      const l = v.leave, rel = l.relics.length ? ' · <b class="dv-gold">cổ vật +' + l.relics.reduce((a, r) => a + r.v, 0) + '</b>' : '';
      return l.leavers.map(x => '<b>' + who(v, x.name) + '</b> +' + x.banked).join(' · ') + ' <small>vào lều</small>' + rel;
    }
    if (st === 'boom' && v.boom) { const n = v.boom.victims.length; return n ? '<b class="dv-red">' + n + ' người mất ngọc</b>' : '<b class="dv-red">Sập hang</b>'; }
    return '';
  }

  /* ---------- the cave's result (between caves) ---------- */
  function camp(v, tv) {
    const log = v.caveLog[v.caveLog.length - 1]; if (!log) return '';
    const rows = v.players.map(p => {
      const outs = log.outs.filter(o => o.name === p.name), lost = log.lost.find(x => x.name === p.name);
      const got = outs.reduce((a, o) => a + o.banked, 0), rel = outs.reduce((a, o) => a + o.relics.reduce((x, y) => x + y, 0), 0);
      return { p, got, rel, lost: lost ? lost.lost : null, out: outs.length ? outs[0].turn : null };
    }).sort((a, b) => (b.got + b.rel) - (a.got + a.rel) || (a.lost || 0) - (b.lost || 0));
    const el = stageEl(v);
    return '<div class="dv-camp' + (tv ? ' tv' : '') + '"><h4>' + (log.hz ? img('hz-' + log.hz, 'dv-camphz') : img('tent', 'dv-camphz t')) + '<span>Hết hang ' + log.cave + '<small>' +
      (log.hz ? hzName(v, log.hz) + ' làm sập hang' : 'Cả bọn về trại an toàn') + '</small></span></h4><ol>' +
      rows.map((r, i) => '<li class="' + (r.p.name === v.me ? 'me' : '') + (r.lost != null ? ' lost' : '') + '" style="' + delay(300 + i * 120 - el) + '">' + K().av(r.p.name, tv ? 'sm' : 'xs') + '<em>' + esc(r.p.name) + '</em>' +
        (r.lost != null ? '<b class="dv-red">' + (r.lost ? '−' + r.lost : '0') + '</b>' : '<b>' + gemN('+' + r.got) + (r.rel ? '<i class="dv-crel">' + img('relic') + '+' + r.rel + '</i>' : '') + '</b>') + '</li>').join('') + '</ol>' +
      (tv ? '<p>' + (log.cave >= v.caves ? 'Mở lều đếm ngọc…' : 'Hang ' + (log.cave + 1) + ' sắp mở') + '</p>' : '') + '</div>';
  }
  function enter(v, tv) {
    const el = stageEl(v);
    return '<div class="dv-enter' + (tv ? ' tv' : '') + '" data-key="en' + v.cave + NK() + '" style="' + delay(-el) + '"><small>' + (v.cave === v.caves ? 'Hang cuối' : 'Hang') + '</small><b>' + v.cave + '</b><span>/' + v.caves + '</span></div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    dv.render = ctx.render; arm(v, ctx.render); landAt(v, ctx.render);
    if (!dv.asp0 && v.phase === 'play' && !dv.aspT) dv.aspT = setTimeout(() => { dv.aspT = 0; if (dv.render) dv.render(); }, 80); // the first draw measures the cave
    if (v.phase === 'over') return '<section class="pk-ph dv over">' + endHTML(v, false) + '</section>';
    const mid = v.stage === 'camp' ? camp(v, false) : v.stage === 'enter' ? enter(v, false) : '';
    return '<section class="pk-ph dv st-' + v.stage + '">' + top(v) + crew(v) +
      '<div class="dv-cave">' + danger(v, false) + path(v, false) + (mid ? '<div class="dv-plate">' + mid + '</div>' : '') + '<div class="dv-say">' + say(v, false) + sayClock(v) + '</div></div>' +
      '<div class="pk-act">' + actions(v) + '</div></section>';
  }
  // after you pick (the buttons stay, you may change), the clock sits on the status line, not on a dimmed button
  function sayClock(v) {
    if (v.stage !== 'choose' || !v.inCave || !v.myPick || v.ms == null || !v.msTotal) return '';
    return '<span class="dv-sclock">' + K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, 'Hết giờ: ai chưa chọn thì ở lại') + '</span>';
  }
  function top(v) {
    const me = meOf(v);
    const tent = me && v.myTent != null ? '<span class="dv-mytent" id="dv-mytent" title="Lều của bạn (chỉ bạn thấy)">' + img('tent') + '<b data-key="t' + v.myTent + '">' + v.myTent + '</b>' +
      (v.myRelics.length ? '<i>' + img('relic') + v.myRelics.reduce((a, x) => a + x, 0) + '</i>' : '') + '</span>' : '';
    return '<div class="dv-top' + (v.myRelics && v.myRelics.length ? ' rl' : '') + '"><button class="pk-guide-btn dv-guide" data-act="dv-guide">Luật</button>' + caves(v, false) + tent + '<i class="fab-spot dv-fab" aria-hidden="true"></i></div>';
  }
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const tb = v.stage === 'choose' && v.ms != null && v.msTotal ? A.tbar(end, v.msTotal, 'Hết giờ: ai chưa chọn thì ở lại') : '';
    const wait = (t, c) => '<div class="pk-turn">' + (c || '') + '<div class="pk-btns cols1"><div class="pk-wait-row dv-wait">' + t + '</div></div></div>';
    if (me.gone) return '';
    const st = v.stage;
    if (st === 'camp') return wait(v.cave >= v.caves ? 'Hết 5 hang · mở lều' : 'Hang ' + (v.cave + 1) + ' sắp mở');
    if (st === 'boom') return wait(v.boom && v.boom.victims.some(x => x.name === v.me) ? 'Chạy thoát, nhưng rơi hết ngọc' : img('tent', 'dv-wt') + 'May mà về trại rồi');
    if (!me.inCave && st !== 'reveal') return wait(img('tent', 'dv-wt') + 'Bạn đã về trại · ngọc an toàn', tb);
    const live = st === 'choose', mine = v.myPick, timed = live && !mine && v.ms != null && v.msTotal;
    const b = (c, label, icon) => '<button class="btn dv-b ' + c + (mine === c ? ' on' : '') + (timed && c === 'stay' ? ' timed' : '') + '" data-act="dv-pick" data-c="' + c + '"' + (live ? '' : ' disabled') + '>' +
      (timed && c === 'stay' ? A.ring(end, v.msTotal) : '') + img(icon, 'dv-bi') + '<span>' + label + '</span>' + (mine === c ? '<i class="dv-bok">✓</i>' : '') + '</button>';
    return '<div class="pk-turn"><div class="pk-btns cols2">' + b('go', 'Về trại', 'tent') + b('stay', 'Ở lại', 'icon-stay') + '</div></div>';
  }

  /* ---------- big screen ---------- */
  function tvCrew(v) {
    return '<aside class="dv-tcrew n' + v.players.length + '">' + v.players.map(p => {
      const out = !p.inCave && !(v.stage === 'boom' && v.boom && v.boom.victims.some(x => x.name === p.name));
      return '<div class="dv-tp' + (out ? ' out' : '') + (p.gone ? ' gone' : '') + '" data-n="' + esc(p.name) + '" data-key="t-' + esc(p.name) + '"><span class="dv-av">' + K().av(p.name, v.players.length >= 7 ? 'md' : 'lg') + pickBadge(v, p) + '</span>' +
        '<em>' + esc(p.name) + '</em>' + (p.relics ? '<i class="dv-rel">' + img('relic') + (p.relics > 1 ? '<b>' + p.relics + '</b>' : '') + '</i>' : '') + state(v, p) + '</div>';
    }).join('') + '</aside>';
  }
  function tvHTML(v) {
    arm(v, () => { if (dv.rerender) dv.rerender(); }); landAt(v, () => { if (dv.rerender) dv.rerender(); });
    if (!dv.asp1 && v.phase === 'play' && !dv.aspT1) dv.aspT1 = setTimeout(() => { dv.aspT1 = 0; if (dv.rerender) dv.rerender(); }, 80);
    if (v.phase === 'over') return '<main class="dv-tv over"><div class="dv-tbg"></div>' + endHTML(v, true) + '</main>';
    const clock = v.stage === 'choose' && v.ms != null && v.msTotal ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, 'Hết giờ: ai chưa chọn thì ở lại') : '';
    const mid = v.stage === 'camp' ? camp(v, true) : v.stage === 'enter' ? enter(v, true) : '';
    return '<main class="dv-tv st-' + v.stage + '"><div class="dv-tbg"></div>' +
      '<div class="dv-thead">' + caves(v, true) + danger(v, true) + '</div>' +
      '<section class="dv-tmain">' + path(v, true) + (mid ? '<div class="dv-plate tv">' + mid + '</div>' : '') +
      '<div class="dv-tfoot"><div class="dv-say tv">' + say(v, true) + '</div><div class="dv-tclock">' + clock + '</div></div></section>' + tvCrew(v) + '</main>';
  }

  /* ---------- the end: the tents open one by one, the winner sits on the chest ---------- */
  const LEAD = 900, STEP = 850;
  const ranked = v => v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || b.score - a.score);
  // at 7–8 on a phone the least important rows fold into one: the tied group at the bottom, else the last three (never a
  // winner); a tap opens it. The rows on screen set the rhythm of the reveal (one tent a beat, the fold opens as one)
  function folded(v, tv) {
    const ps = ranked(v), n = ps.length;
    if (tv || n < 7 || dv.unfold === 'g' + v.game) return null;
    const last = ps[n - 1]; let k = n - 1; while (k > 1 && ps[k - 1].score === last.score) k--;
    const g = (n - k >= 2 ? ps.slice(k) : ps.slice(n - 3)).filter(p => (v.winners || []).indexOf(p.name) < 0);
    return g.length >= 2 ? g : null;
  }
  const endBeats = (v, tv) => { const f = folded(v, tv); return v.players.length - (f ? f.length - 1 : 0); };
  function foldRow(v, g, d) {
    const lo = Math.min(...g.map(p => p.score)), hi = Math.max(...g.map(p => p.score)), pl = g.map(p => p.place || 0);
    const place = Math.min(...pl) === Math.max(...pl) ? pl[0] : Math.min(...pl) + '–' + Math.max(...pl);
    const pile = hi >= 40 ? 'gems-big' : hi > 0 ? 'gems-small' : '';
    return '<li class="dv-row fold" data-act="dv-fold" style="--d:' + Math.round(d) + 'ms"><span class="dv-medal"><i>' + place + '</i></span>' +
      '<span class="dv-etent"><i class="dv-tclosed">' + img('tent') + '</i><i class="dv-topen">' + (pile ? img(pile) : '<em>0</em>') + '</i></span>' +
      '<span class="dv-fstack">' + g.slice(0, 4).map(p => K().av(p.name, 'xs')).join('') + '</span><b class="dv-rname">▾ ' + g.length + ' người</b>' +
      '<b class="dv-rcnt dv-fcnt">' + (lo === hi ? lo : lo + '–' + hi) + '<small> ngọc</small></b></li>';
  }
  function endHTML(v, tv) {
    const ps = ranked(v), n = ps.length, fold = folded(v, tv), m = endBeats(v, tv);
    const el = born('end' + v.game, v, v.endAgo), stampAt = LEAD + m * STEP + 250, w = v.winners;
    const mine = !tv && v.me && w.indexOf(v.me) >= 0;
    const top = ps[0] || { score: 0, relics: 0 };
    const title = !w.length ? 'Ván dừng' : w.length === 1 ? who(v, w[0]) + ' thắng!' : 'Đồng hạng!';
    const sub = v.why === 'host' ? 'Chủ phòng kết thúc sớm' : top.score + ' ngọc' + (top.relics ? ' · ' + top.relics + ' cổ vật' : '') + (w.length > 1 ? ' mỗi người' : '');
    const shown = fold ? ps.filter(p => fold.indexOf(p) < 0) : ps;
    const rows = shown.map((p, r) => {
      const d = LEAD + (m - 1 - r) * STEP, win = w.indexOf(p.name) >= 0, medal = (p.place || 9) <= 3 ? '<b class="dv-md m' + p.place + '">' + p.place + '</b>' : '<i>' + p.place + '</i>';
      const pile = p.score >= 40 ? 'gems-big' : p.score > 0 ? 'gems-small' : '';
      return '<li class="dv-row' + (win ? ' win' : '') + (p.name === v.me ? ' me' : '') + '" style="--d:' + Math.round(d - el) + 'ms">' +
        '<span class="dv-medal">' + medal + '</span><span class="dv-etent"><i class="dv-tclosed">' + img('tent') + '</i><i class="dv-topen">' + (pile ? img(pile) : '<em>0</em>') + '</i></span>' +
        K().av(p.name, tv ? 'md' : 'sm') + '<b class="dv-rname">' + esc(p.name) + '</b>' + (win ? '<em class="dv-stamp">Thắng</em>' : '') +
        (p.relics ? '<i class="dv-rel">' + img('relic') + '+' + p.relicVals.reduce((a, x) => a + x, 0) + '</i>' : '') +
        '<b class="dv-rcnt" style="--to:' + (p.score || 0) + '"></b></li>';
    }).join('') + (fold ? foldRow(v, fold, LEAD - el) : '');
    // the story: the biggest haul, the worst collapse, the five caves
    const hl = [], tops = k => { const m = Math.max(0, ...ps.map(p => p[k] || 0)); const l = ps.filter(p => (p[k] || 0) === m && m > 0).map(p => esc(p.name)); return l.length && l.length <= 3 ? { l, m } : null; };
    const best = tops('best'), lost = tops('lost');
    if (best) hl.push('<li><span>Mẻ lớn nhất</span><b>' + best.l.join(', ') + '</b><small>' + best.m + ' ngọc một lần về</small></li>');
    if (lost) hl.push('<li class="bad"><span>Mất trắng</span><b>' + lost.l.join(', ') + '</b><small>rơi ' + lost.m + ' ngọc khi sập hang</small></li>');
    const cv = '<div class="dv-ecaves">' + v.caveLog.map(c => '<span class="' + (c.hz ? 'bad' : 'ok') + '"><small>' + c.cave + '</small>' + (c.hz ? img('hz-' + c.hz) : img('tent')) + '</span>').join('') + '</div>';
    const hero = '<div class="dv-hero"><i class="dv-rays" aria-hidden="true"></i>' + img('chest', 'dv-chest') + '<span class="dv-onchest n' + Math.min(3, w.length) + '">' + w.slice(0, 3).map(x => K().av(x, 'lg')).join('') + '</span></div>';
    return '<div class="dv-end' + (tv ? ' tv' : '') + ' n' + n + '" style="--stamp:' + Math.round(stampAt - el) + 'ms">' +
      '<div class="dv-endhead">' + hero + '<div class="dv-titles"><div class="dv-pre"><h2>Mở lều…</h2><p>5 hang · đếm ngọc</p></div><div class="dv-post"><h2>' + title + '</h2><p>' + sub + '</p>' + (!tv && v.me && !mine && meOf(v) && meOf(v).place ? '<p class="dv-mine lost">Bạn về thứ ' + meOf(v).place + '</p>' : '') + '</div></div></div>' +
      '<ol class="dv-rank">' + rows + '</ol><div class="dv-story">' + (hl.length ? '<ul class="dv-hl">' + hl.join('') + '</ul>' : '') + cv + '</div>' +
      (tv ? '' : '<div class="dv-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div>') + '</div>';
  }

  /* ---------- rules + lobby ---------- */
  function rules() {
    return '<div class="pk-rules dv-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Đào Vàng</b>. 3–8 người, 5 hang. Cả nhóm cùng vào hang đào ngọc. Ngọc mang trên người thì chưa chắc; ngọc cất trong <b>lều</b> mới là của bạn.</p>' +
      '<p><b>Mỗi lượt</b> lật một lá trên đường hầm. Lá ngọc chia đều cho những người còn trong hang, dư bao nhiêu để lại trên lá.</p>' +
      '<div class="dv-rex"><span class="dv-rc">' + face({ nextRelic: 5 }, { k: 't', v: 7 }) + '</span><span class="dv-rc">' + face({ nextRelic: 5 }, { k: 'r' }) + '</span>' +
      ['ran', 'nhen', 'sapham'].map(h => '<span class="dv-rc">' + img('hz-' + h) + '</span>').join('') + '</div>' +
      '<p><b>Rồi cả bọn chọn cùng lúc</b>, bí mật: <b class="dv-gold">Ở lại</b> đào tiếp, hay <b class="dv-teal">Về trại</b>. Lật cùng lúc.</p>' +
      '<p><b>Về trại:</b> chia đều số ngọc còn sót trên các lá cho những người cùng về, rồi cất hết vào lều. Về <b>một mình</b> thì ôm luôn <b>cổ vật</b> (3 cái đầu 5 ngọc, sau đó 10).</p>' +
      '<p><b>Hiểm họa:</b> rắn hổ mang, nhện độc, sập hầm, nước ngập, ma trơi. Gặp lần đầu là cảnh báo. Gặp <b class="dv-red">lần thứ hai</b> cùng loại thì sập hang: ai còn trong hang rơi hết ngọc của hang này, và lá đó bị bỏ khỏi bộ bài.</p>' +
      '<p><b>Lều bí mật:</b> chỉ bạn thấy lều mình. Hết 5 hang, mở lều: nhiều ngọc nhất thắng (bằng nhau thì ai nhiều cổ vật hơn).</p></div>';
  }
  function phoneModal() {
    if (dv.guide) return '<div class="modal-bg" data-act="dv-guide"><div class="modal dv-modal"><div class="dv-mscroll"><h3>💎 Đào Vàng</h3>' + rules() + '</div><button class="btn ghost dv-close" data-act="dv-guide">Đóng</button></div></div>';
    return '';
  }
  function lobbyOptsHTML(v, attr) {
    const o = v.dvOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o);
    return '<div class="pk-opts">' + R('chooseSec', 'Giờ chọn', [[0, 'Tắt'], [10, '10s'], [15, '15s'], [20, '20s']]) + '</div>';
  }

  /* ---------- moments ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const q = s => (window.CSS && CSS.escape ? CSS.escape(s) : s);
  const chipOf = (base, tv, n) => document.querySelector(base + (tv ? ' .dv-tp' : ' .dv-pl') + '[data-n="' + q(n) + '"]');
  const cardOf = (base, i) => document.querySelector(base + ' .dv-slot[data-i="' + i + '"]');
  // a gem flies from one element to another (path card → explorer, card → leaver); it removes itself
  function flyGem(from, to, d, opt) {
    if (!from || !to || calm()) return;
    at(d || 0, () => {
      const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(); if (!a.width || !b.width) return;
      const el = document.createElement('div'); el.className = 'dv-fly' + (opt && opt.big ? ' big' : ''); el.innerHTML = img(opt && opt.relic ? 'relic' : 'gem'); document.body.appendChild(el);
      const x0 = a.left + a.width / 2 + (Math.random() - 0.5) * a.width * 0.4, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
      el.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.5)', opacity: 0 }, { opacity: 1, offset: 0.12 },
        { transform: 'translate(' + ((x0 + x1) / 2) + 'px,' + (Math.min(y0, y1) - 50) + 'px) scale(1.1)', offset: 0.5 }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.6)', opacity: 1, offset: 0.92 }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.3)', opacity: 0 }],
        { duration: 760, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' }).onfinish = () => el.remove();
    });
  }
  // gems spill from an explorer and fall away (the collapse)
  function spill(from, n, d) {
    if (!from || calm()) return;
    at(d || 0, () => {
      const a = from.getBoundingClientRect(); if (!a.width) return;
      for (let k = 0; k < n; k++) {
        const el = document.createElement('div'); el.className = 'dv-fly'; el.innerHTML = img('gem'); document.body.appendChild(el);
        const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, dx = (Math.random() - 0.5) * 220, up = 60 + Math.random() * 90;
        el.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.7) rotate(0)', opacity: 1 }, { transform: 'translate(' + (x0 + dx * 0.5) + 'px,' + (y0 - up) + 'px) scale(.9) rotate(' + (dx) + 'deg)', opacity: 1, offset: 0.35 },
          { transform: 'translate(' + (x0 + dx) + 'px,' + (y0 + 260 + Math.random() * 200) + 'px) scale(.6) rotate(' + (dx * 3) + 'deg)', opacity: 0 }], { duration: 1100 + Math.random() * 400, delay: k * 40, easing: 'cubic-bezier(.3,.2,.6,1)', fill: 'forwards' }).onfinish = () => el.remove();
      }
    });
  }
  // a word that pops on a spot (on the card, on an explorer), then goes
  function pop(r, html, cls, ms) {
    if (!r) return; const b = r.getBoundingClientRect ? r.getBoundingClientRect() : r; if (!b.width) return;
    const el = document.createElement('div'); el.className = 'dv-pop ' + (cls || ''); el.innerHTML = html;
    el.style.left = (b.left + b.width / 2) + 'px'; el.style.top = (b.top + b.height / 2) + 'px'; document.body.appendChild(el); at(ms || 1500, () => el.remove());
  }
  // the collapse: the hazard comes at the screen, the cave goes red, the title lands; between the header and the button bar on a phone
  function boomFx(hz, v, tv) {
    const el = document.createElement('div'); el.className = 'dv-boomfx' + (tv ? ' tv' : '');
    if (!tv) { const h = document.querySelector('.ph-head'), a = document.querySelector('.pk-ph.dv .pk-act'); const t = h ? Math.max(0, h.getBoundingClientRect().bottom) : 0, b = a ? Math.max(0, innerHeight - a.getBoundingClientRect().top) : 0; el.style.top = t + 'px'; el.style.bottom = b + 'px'; }
    el.innerHTML = '<i class="dv-bflash"></i><span class="dv-bcard">' + img('hz-' + hz) + '</span><b class="dv-btitle">' + esc(hzName(v, hz)) + '!</b><small class="dv-bsub">Sập hang!</small>';
    document.body.appendChild(el); at(2300, () => el.remove());
  }
  const HZ_SFX = { ran: 'growl', nhen: 'claw', sapham: 'crash', nuoc: 'splash', matroi: 'ghost' };
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, base = tv ? '.dv-tv' : '.pk-ph.dv', buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const loud = tv || !quiet, re = () => { const r = tv ? dv.rerender : dv.render; if (r) r(); };
    evs.forEach(e => {
      if (e.type === 'enter') { if (loud) { A.sfx(e.cave === 1 ? 'start' : 'gong', 0.5); at(500, () => A.sfx('turn', 0.4)); } }
      else if (e.type === 'flip') {
        const c = e.card;
        at(60, () => { if (loud) A.sfx('flip', 0.7); });
        if (c.k === 't') {
          at(560, () => {
            if (loud) A.sfx(c.v >= 11 ? 'chipsWin' : c.share ? 'chips' : 'coin', c.v >= 11 ? 0.6 : 0.5);
            const from = cardOf(base, e.i); if (c.share) v.players.filter(p => p.inCave).forEach((p, k) => { const to = chipOf(base, tv, p.name); for (let j = 0; j < Math.min(3, c.share); j++) flyGem(from, to && (to.querySelector('.dv-gn') || to.querySelector('.dv-av')), k * 50 + j * 90, { big: tv }); });
            if (!tv && c.share && v.inCave) buzz([30]);
          });
        } else if (c.k === 'r') at(500, () => { if (loud) { A.sfx('peek', 0.7); A.sfx('give', 0.4); } pop(cardOf(base, e.i), '✨', 'sparkle', 1200); });
        else at(480, () => { if (loud) { A.sfx(HZ_SFX[c.hz] || 'thump', 0.6); A.sfx('thump', 0.5); } if (CT) { CT.slam(cardOf(base, e.i), 1); if (loud) CT.shake(1, false); } pop(cardOf(base, e.i), 'Cẩn thận!', 'warn', 1500); if (!tv && v.inCave) buzz([60, 40, 60]); });
      }
      else if (e.type === 'choose') { if (!tv && v.inCave) { A.sfx('tick', 0.5); buzz([25]); } }
      else if (e.type === 'picked') { if (tv) A.sfx('blip', 0.35); }
      else if (e.type === 'reveal') {
        const D = T().DONE_MS, R = T().DRUM_MS;
        at(D + 20, re);
        [0, 1, 2, 3].forEach(k => at(D + k * 190, () => { if (loud) A.sfx('knock', 0.35 + k * 0.08); }));
        at(D + R + 60, () => { re(); if (loud) { A.sfx('flip', 0.8); A.sfx('thump', 0.5); } if (!tv && e.picks[v.me]) buzz([40]); });
      }
      else if (e.type === 'leave') {
        const relic = e.relics && e.relics.length;
        at(150, () => {
          e.leavers.forEach((l, k) => {
            const to = chipOf(base, tv, l.name), target = to && to.querySelector('.dv-av');
            e.cards.forEach((c, j) => { for (let x = 0; x < Math.min(3, c.each); x++) flyGem(cardOf(base, c.i), target, k * 60 + j * 70 + x * 80, { big: tv }); });
            (e.relics || []).forEach((r, j) => flyGem(cardOf(base, r.i), target, 300 + j * 200, { relic: true, big: true }));
            at(500 + k * 80, () => pop(to, '+' + (l.banked + l.relics.reduce((a, x) => a + x, 0)), 'gain', 1600));
            if (!tv && l.name === v.me) at(700, () => { const t = document.getElementById('dv-mytent'); if (t) { t.classList.remove('got'); void t.offsetWidth; t.classList.add('got'); } buzz([40, 30, 40]); });
          });
          if (loud || e.leavers.some(l => l.name === v.me)) A.sfx(e.leavers.some(l => l.banked >= 15) ? 'chipsWin' : 'chips', 0.6);
          if (relic) at(450, () => { if (loud || e.leavers[0].name === v.me) { A.sfx('win', 0.5); } pop(cardOf(base, e.relics[0].i), 'Cổ vật +' + e.relics.reduce((a, r) => a + r.v, 0), 'relic', 1800); if (CT && (tv || e.leavers[0].name === v.me)) CT.confetti(40); });
        });
      }
      else if (e.type === 'boom') {
        const hit = !tv && e.victims.some(x => x.name === v.me);
        at(420, () => {
          if (loud || hit) { A.sfx('megaBoom', 0.7); A.sfx(HZ_SFX[e.hz] || 'crash', 0.7); }
          boomFx(e.hz, v, tv);
          if (CT) { CT.slam(cardOf(base, e.i), 3); CT.shake(hit ? 3 : 2, hit); }
          if (hit) buzz([300, 100, 300]);
          e.victims.forEach((x, k) => { if (x.lost) spill(chipOf(base, tv, x.name), Math.min(10, 3 + Math.round(x.lost / 3)), 300 + k * 90); });
        });
        at(1300, () => { if (loud) A.sfx('crash', 0.45); });
      }
      else if (e.type === 'camp') { if (loud) A.sfx('gong', 0.45); }
      else if (e.type === 'gameover') {
        const n = endBeats(v, tv), stampAt = LEAD + n * STEP + 250, won = (e.winners || []).indexOf(v.me) >= 0;
        for (let r = 0; r < n; r++) at(LEAD + r * STEP, () => { if (tv || !quiet) { A.sfx('lift', 0.45); at(200, () => A.sfx(r === n - 1 ? 'chipsWin' : 'chips', 0.5)); } });
        if ((e.winners || []).length) at(stampAt, () => { A.sfx('thump', 0.8); if (CT) CT.slam(base + ' .dv-row.win .dv-stamp', 2); });
        at(stampAt + 250, () => { if (tv || !quiet || won) { A.sfx('win', 0.8); A.sfx('crackers', 0.5); } if (CT && (tv || won)) CT.confetti(120); if (won) buzz([80, 60, 160]); });
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'dv-guide') { dv.guide = !dv.guide; ctx.render(); return; }
    if (a === 'dv-fold') { dv.unfold = 'g' + (v && v.game); K().sfx('lift', 0.4); ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'dv-pick') {
      if (v.stage !== 'choose' || !v.inCave) return;
      const c = el.dataset.c;
      K().sfx(c === 'go' ? 'chip' : 'flick', 0.6);
      el.classList.remove('tap'); void el.offsetWidth; el.classList.add('tap');
      ctx.send({ type: 'pick', c });
    }
  }

  window.DaoVangUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    resetClock: () => { dv.born = {}; dv.nonce = (dv.nonce || 0) + 1; }, // the shot harness: draw the current moment from its start time again
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { dv.rerender = rerender; const L0 = dv.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); dv.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording (record.mjs GEN_AUTO): the bots pick at a human pace, Nam's choice is a real tap
    recGap: 1400,
    recGapFor: (S, m) => (m && m.type === 'pick' ? 650 + Math.round(Math.random() * 700) : 1400),
    recTap: m => { if (!m || m.type !== 'pick') return false; const b = document.querySelector('.pk-ph.dv [data-act=dv-pick][data-c="' + m.c + '"]'); if (!b) return false; b.click(); return true; }
  };
})();
