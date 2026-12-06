/* Cờ Cá Ngựa: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   Phone (one screen): the players strip (horse colour, name, horses home), the dice bar (the cup you tap, two dice, what is
   happening), the square cross board as big as the phone allows (turned so your stable sits bottom-left), and one button
   slot: 🎲 Gieo / the move (Ra quân, Đi 5, Đá!, Vào chuồng) wearing the clock, or the dashed wait slot.
   Picking a horse is two steps (NAM-NGU §5a): tap a glowing horse → its ghost shows where it lands → the button makes it go
   (tapping the ghost or the horse again also goes). With two moves for the same die value, tap a die to switch.
   Big screen: the same board big (never turned), the players down the side, the dice big, the moment's line.
   Horses hop cell by cell along the track (WAAPI from the move event); a kick slams ĐÁ! on the cell, a dust puff, the shake,
   and the kicked horse spins back to its stable. The shell routes data-act="cn-…" here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const G = () => window.CaNgua;
  const ART = 'art/cangua/', AV = '?v=1';
  const img = (n, cls, extra) => '<img class="' + (cls || '') + '" src="' + ART + n + '.webp' + AV + '" alt=""' + (extra || '') + ' draggable="false">';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const COLORS = ['red', 'green', 'yellow', 'blue'];
  const HEX = { red: '#d8352c', green: '#2c9a55', yellow: '#efb31d', blue: '#2f6bd0' };
  const LIGHT = { red: '#ffd9d3', green: '#d6f3df', yellow: '#fff1c4', blue: '#d8e5ff' };
  const cn = { sel: null, userSel: false, di: null, key: '', guide: false, seen: 0, born: {}, render: null, rerender: null, rollT: 0 };
  const born = key => { const t = cn.born[key] || (cn.born[key] = Date.now()); return Date.now() - t; };
  const T = () => G() || { ROLL_MS: 950, STEP_MS: 150, KICK_MS: 1100, LAND_MS: 380, STARTS: [0, 13, 26, 39] };
  const meOf = v => v.players.find(p => p.name === v.me);
  const pOf = (v, n) => v.players.find(p => p.name === n);
  const who = (v, n) => (n === v.me ? 'Bạn' : esc(n));

  /* ---------- geometry: a 15 × 15 grid, cells in units, centres at +0.5 ---------- */
  // the shared track, drawn clockwise from colour 0's start; mirrored below so the horses run counter-clockwise
  const TRACK = (() => {
    const t = [];
    for (let c = 1; c <= 5; c++) t.push([c, 6]);
    for (let r = 5; r >= 0; r--) t.push([6, r]);
    t.push([7, 0]);
    for (let r = 0; r <= 5; r++) t.push([8, r]);
    for (let c = 9; c <= 14; c++) t.push([c, 6]);
    t.push([14, 7]);
    for (let c = 14; c >= 9; c--) t.push([c, 8]);
    for (let r = 9; r <= 14; r++) t.push([8, r]);
    t.push([7, 14]);
    for (let r = 14; r >= 9; r--) t.push([6, r]);
    for (let c = 5; c >= 0; c--) t.push([c, 8]);
    t.push([0, 7]); t.push([0, 6]);
    return t;
  })();
  // each colour's home column, steps 1..6 (6 touches the centre)
  const COL = [
    [1, 2, 3, 4, 5, 6].map(k => [k, 7]),
    [1, 2, 3, 4, 5, 6].map(k => [7, k]),
    [1, 2, 3, 4, 5, 6].map(k => [14 - k, 7]),
    [1, 2, 3, 4, 5, 6].map(k => [7, 14 - k])
  ];
  const YARD = [[0, 0], [9, 0], [9, 9], [0, 9]]; // before the mirror: colour 0 top-left … clockwise
  const SLOTS = [[1.35, 1.35], [4.65, 1.35], [1.35, 4.65], [4.65, 4.65]];
  // the mirror (counter-clockwise run) and the turn (your stable bottom-left on your phone)
  const ROT = [2, 3, 0, 1]; // quarter turns clockwise that bring each colour's (mirrored) yard to the bottom-left
  function xf(x, y, rot) { x = 15 - x; for (let k = 0; k < rot; k++) { const nx = 15 - y; y = x; x = nx; } return [x, y]; }
  const cellXY = (c, r, rot) => xf(c + 0.5, r + 0.5, rot);
  // where horse h of colour ci stands at position p (-1 stable, 0..50 track, 51..56 steps 1..6)
  function posXY(ci, p, h, rot) {
    if (p < 0) { const y = YARD[ci], s = SLOTS[h % 4]; return xf(y[0] + s[0], y[1] + s[1], rot); }
    if (p <= 50) { const c = TRACK[(T().STARTS[ci] + p) % 52]; return cellXY(c[0], c[1], rot); }
    const c = COL[ci][p - 51]; return cellXY(c[0], c[1], rot);
  }
  // every point a horse passes through from → to (for the hop animation)
  function pathXY(ci, from, to, h, rot) {
    const pts = [posXY(ci, from, h, rot)];
    if (from < 0) { pts.push(posXY(ci, 0, h, rot)); return pts; }
    for (let p = from + 1; p <= to; p++) pts.push(posXY(ci, p, h, rot));
    return pts;
  }
  const rotOf = (v, tv) => { if (tv) return 0; const me = meOf(v); return me && !me.gone ? ROT[me.ci] : 0; };
  const pct = n => (n / 15 * 100).toFixed(3) + '%';

  /* ---------- the board (SVG) ---------- */
  function boardSVG(v, rot) {
    const used = {}; v.players.forEach(p => { if (!p.gone) used[p.ci] = p; });
    let s = '<svg class="cn-svg" viewBox="0 0 15 15" aria-hidden="true">';
    s += '<defs><radialGradient id="cnPaper" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#fbf1d8"/><stop offset="1" stop-color="#ead6a8"/></radialGradient></defs>';
    s += '<rect x=".08" y=".08" width="14.84" height="14.84" rx=".55" fill="url(#cnPaper)" stroke="#5a3418" stroke-width=".16"/>';
    // the yards (stables)
    YARD.forEach((o, ci) => {
      const a = xf(o[0], o[1], rot), b = xf(o[0] + 6, o[1] + 6, rot), x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), col = COLORS[ci], on = !!used[ci];
      const turn = v.cur && used[ci] && used[ci].name === v.cur && v.phase === 'play';
      s += '<g class="cn-yard' + (on ? '' : ' off') + (turn ? ' turn' : '') + '"><rect x="' + (x + .28) + '" y="' + (y + .28) + '" width="5.44" height="5.44" rx=".7" fill="' + HEX[col] + '"/>' +
        '<rect x="' + (x + .78) + '" y="' + (y + .78) + '" width="4.44" height="4.44" rx=".55" fill="' + LIGHT[col] + '" opacity=".92"/>';
      SLOTS.slice(0, used[ci] ? used[ci].horses.length : (v.horsesN || 4)).forEach(sl => { const c = xf(o[0] + sl[0], o[1] + sl[1], rot); s += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r=".6" fill="' + HEX[col] + '" opacity=".28"/><circle cx="' + c[0] + '" cy="' + c[1] + '" r=".6" fill="none" stroke="' + HEX[col] + '" stroke-width=".07"/>'; });
      s += '</g>';
    });
    // the track cells
    TRACK.forEach((c, i) => {
      const p = cellXY(c[0], c[1], rot), si = T().STARTS.indexOf(i), gi = T().STARTS.findIndex(st => (st + 50) % 52 === i);
      const fill = si >= 0 ? HEX[COLORS[si]] : '#fffaf0';
      s += '<rect x="' + (p[0] - .47) + '" y="' + (p[1] - .47) + '" width=".94" height=".94" rx=".14" fill="' + fill + '" stroke="#7a5230" stroke-width=".05"' + (si >= 0 && !used[si] ? ' opacity=".55"' : '') + '/>';
      if (si >= 0) s += '<text x="' + p[0] + '" y="' + (p[1] + .2) + '" class="cn-st">★</text>';
      if (gi >= 0) s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r=".2" fill="' + HEX[COLORS[gi]] + '"/>';
    });
    // the home columns with their numbered steps (the Vietnamese 1–6)
    COL.forEach((cells, ci) => cells.forEach((c, k) => {
      const p = cellXY(c[0], c[1], rot), col = COLORS[ci];
      s += '<rect x="' + (p[0] - .47) + '" y="' + (p[1] - .47) + '" width=".94" height=".94" rx=".14" fill="' + (used[ci] ? HEX[col] : LIGHT[col]) + '" stroke="#7a5230" stroke-width=".05"/>' +
        '<text x="' + p[0] + '" y="' + (p[1] + .17) + '" class="cn-n' + (used[ci] ? '' : ' off') + '">' + (k + 1) + '</text>';
    }));
    // the centre: four corner diamonds and the lotus medallion
    const cc = xf(7.5, 7.5, 0);
    [[6, 6], [8, 6], [6, 8], [8, 8]].forEach(c => { const p = cellXY(c[0], c[1], rot); s += '<rect x="' + (p[0] - .47) + '" y="' + (p[1] - .47) + '" width=".94" height=".94" rx=".14" fill="#7a3a17"/>'; });
    s += '<circle cx="' + cc[0] + '" cy="' + cc[1] + '" r=".44" fill="#c0392b" stroke="#ffd36b" stroke-width=".08"/><text x="' + cc[0] + '" y="' + (cc[1] + .17) + '" class="cn-lotus">✿</text>';
    return s + '</svg>';
  }
  // the stable pictures sit in the middle of each yard; the horses wait round them
  function stables(v, rot) {
    const used = {}; v.players.forEach(p => { if (!p.gone) used[p.ci] = 1; });
    return YARD.map((o, ci) => { const c = xf(o[0] + 3, o[1] + 3, rot);
      return '<span class="cn-stable' + (used[ci] ? '' : ' off') + '" style="left:' + pct(c[0]) + ';top:' + pct(c[1]) + '">' + img('stable-' + COLORS[ci]) + '</span>'; }).join('');
  }

  /* ---------- horses ---------- */
  function picks(v) { // my moves for the active die (the die picked, or the first one with a move)
    if (!v.myTurn || v.stage !== 'move' || rolling(v)) return [];
    const vals = v.dice || [];
    let di = cn.di;
    const has = d => d != null && !v.used[d] && v.moves.some(m => m.d === vals[d]);
    if (!has(di)) di = [0, 1].find(has); cn.di = di;
    return di == null ? [] : v.moves.filter(m => m.d === vals[di]);
  }
  const rolling = v => v.rollAgo != null && v.rollAgo < T().ROLL_MS && (v.stage === 'move' || v.beat === 'pass');
  function horses(v, rot, tv) {
    const mv = tv ? [] : picks(v), sel = !tv && cn.sel != null ? mv.find(m => m.h === cn.sel) : null;
    let h = '';
    v.players.forEach(p => {
      if (p.gone) return;
      p.horses.forEach((x, i) => {
        const xy = posXY(p.ci, x, i, rot), m = mv.find(q => q.h === i) && p.name === v.me ? mv.find(q => q.h === i) : null;
        const isSel = sel && sel.h === i && p.name === v.me, hot = !tv && !!m;
        const auto = !tv && v.myTurn && v.auto && hot;
        const cls = 'cn-h c-' + p.color + (x < 0 ? ' in' : x > 50 ? ' col' : '') + (hot ? ' can' : '') + (isSel ? ' sel' : '') + (auto ? ' auto' : '') +
          (sel && sel.kick && sel.kick.who === p.name && sel.kick.h === i ? ' prey' : '') + (v.phase === 'play' && p.name === v.cur && !hot && v.movable.indexOf(i) >= 0 && v.stage === 'move' && !rolling(v) ? ' can-o' : '');
        const tag = hot ? 'button' : 'span';
        h += '<' + tag + ' class="' + cls + '" data-key="h' + p.ci + '-' + i + '" data-hk="' + p.ci + '-' + i + '" style="left:' + pct(xy[0]) + ';top:' + pct(xy[1]) + ';z-index:' + (10 + Math.round(xy[1] * 4)) + '"' +
          (hot ? ' data-act="cn-h" data-h="' + i + '" aria-label="Ngựa ' + (i + 1) + '"' : '') + '><i class="cn-hb"></i>' + img('horse-' + p.color, 'cn-hi') + '</' + tag + '>';
      });
    });
    // the ghost: where the picked horse lands, the cells on the way
    if (sel) {
      const me = meOf(v), pts = pathXY(me.ci, sel.from, sel.to, sel.h, rot), end = pts[pts.length - 1];
      pts.slice(1, -1).forEach((q, k) => { const pp = sel.from < 0 ? -1 : sel.from + 1 + k; if (pp >= 0 && pp <= 50 && T().STARTS.indexOf((T().STARTS[me.ci] + pp) % 52) >= 0) return; h += '<i class="cn-dot" style="left:' + pct(q[0]) + ';top:' + pct(q[1]) + '"></i>'; });
      h += '<button class="cn-ghost c-' + me.color + (sel.kick ? ' kick' : '') + '" data-act="cn-go" data-key="gh' + sel.h + '-' + sel.to + '" style="left:' + pct(end[0]) + ';top:' + pct(end[1]) + ';z-index:' + (9 + Math.round(end[1] * 4)) + '" aria-label="Đi tới đây">' +
        '<i class="cn-hb"></i>' + img('horse-' + me.color, 'cn-hi') + '</button>';
    }
    return h;
  }
  function board(v, tv) {
    const rot = rotOf(v, tv);
    return '<div class="cn-board' + (tv ? ' tv' : '') + '" data-rot="' + rot + '">' + boardSVG(v, rot) + stables(v, rot) + horses(v, rot, tv) + '</div>';
  }

  /* ---------- dice ---------- */
  function diceHTML(v, tv) {
    const ro = rolling(v), k = 'r' + v.turnNo + '-' + v.rolls + (tv ? 't' : '');
    if (!v.dice && v.prev) return '<span class="cn-dice prev">' + v.prev.map(d => '<span class="cn-die">' + img('die-' + d) + '</span>').join('') + '</span>';
    if (!v.dice) return '<span class="cn-dice empty"><i class="cn-die none"></i><i class="cn-die none"></i></span>';
    const mv = !tv ? picks(v) : [], act = cn.di;
    return '<span class="cn-dice' + (ro ? ' roll' : '') + (v.dice[0] === v.dice[1] ? ' dbl' : '') + '" data-key="' + k + '">' + v.dice.map((d, i) => {
      const used = v.used[i] && v.stage !== 'roll', pickable = !tv && v.myTurn && v.stage === 'move' && !ro && !v.used[i] && v.dice[0] !== v.dice[1] && v.moves.some(m => m.d === d) && v.moves.some(m => m.d !== d);
      const el = ro ? v.rollAgo : 9999;
      const style = ro ? ' style="animation-delay:-' + el + 'ms"' : '';
      const cls = 'cn-die' + (used ? ' used' : '') + (pickable && act === i ? ' on' : '') + (pickable ? ' pick' : '');
      return (pickable ? '<button class="' + cls + '" data-act="cn-die" data-di="' + i + '"' + style + ' aria-label="Dùng ' + d + '">' : '<span class="' + cls + '"' + style + '>') + img('die-' + d) + (pickable ? '</button>' : '</span>');
    }).join('') + '</span>';
  }
  // the line under the dice. Phone: only what the button slot does not already say (whose turn, waits and passes live
  // there); the TV: the moment, the player's name is already the panel's title
  function say(v, tv) {
    const c = v.cur, ro = rolling(v), nm = '<b>' + who(v, c) + '</b>';
    if (v.beat === 'move' && v.last && v.last.kick) return '<b>' + who(v, v.last.who) + '</b> đá ngựa <b>' + (v.last.kick.who === v.me ? 'bạn' : esc(v.last.kick.who)) + '</b>!';
    if (!tv) {
      if (v.myTurn && v.stage === 'roll' && !ro) return v.rolls > 0 ? '<b>Đổ đôi!</b> Gieo tiếp' : '<b>Tới lượt bạn</b>';
      if (v.myTurn && v.stage === 'move' && !ro && v.dice) { const left = v.dice.filter((d, i) => !v.used[i]); return left.length === 2 ? 'Đi <b>' + left[0] + '</b> và <b>' + left[1] + '</b>' : left.length ? 'Còn <b>' + left[0] + '</b>' : ''; }
      return '';
    }
    if (v.beat === 'win') return nm + ' về đích!';
    if (ro) return 'Đang gieo…';
    if (v.beat === 'pass') return 'Không ngựa nào đi được';
    if (v.stage === 'roll') return v.rolls > 0 ? '<b>Đổ đôi!</b> Gieo tiếp' : 'Chờ gieo';
    if (v.stage === 'move') return v.auto ? 'Ngựa tự đi' : 'Đang chọn ngựa';
    if (v.beat === 'move') return 'Ngựa đang chạy';
    return '';
  }
  function diceBar(v) {
    const canRoll = v.myTurn && v.stage === 'roll' && !v.beat, k = 'cup' + v.turnNo + '-' + v.rolls;
    return '<div class="cn-bar"><button class="cn-cup' + (canRoll ? ' live' : '') + (rolling(v) ? ' shake' : '') + '" data-act="cn-roll"' + (canRoll ? '' : ' disabled') + ' data-key="' + k + '" aria-label="Gieo xúc xắc"' +
      (rolling(v) ? ' style="animation-delay:-' + v.rollAgo + 'ms"' : '') + '>' + img('dice-cup', 'cn-cupi') + '</button>' + diceHTML(v, false) + '<p class="cn-say">' + say(v) + '</p><button class="pk-guide-btn cn-guide" data-act="cn-guide">Luật</button></div>';
  }

  /* ---------- the players strip ---------- */
  function strip(v, tv) {
    return '<div class="cn-strip' + (tv ? ' tv' : '') + ' n' + v.players.length + '">' + v.players.map(p => {
      const turn = v.phase === 'play' && p.name === v.cur;
      const pips = p.horses.map(x => '<i class="' + (x > 50 ? 'home' : x >= 0 ? 'run' : '') + '"></i>').join('');
      return '<div class="cn-pl c-' + p.color + (turn ? ' turn' : '') + (p.name === v.me ? ' me' : '') + (p.gone ? ' gone' : '') + '" data-pn="' + esc(p.name) + '">' +
        '<span class="cn-plh">' + img('horse-' + p.color) + '</span><span class="cn-plt"><b>' + esc(p.name) + (p.gone ? ' 🚪' : '') + '</b><span class="cn-pips">' + pips + '</span></span>' +
        (tv ? '<em class="cn-plk" title="Đá">🦵' + (p.st.kicks || 0) + '</em>' : '') + '</div>';
    }).join('') + (tv ? '' : '<i class="fab-spot cn-fab" aria-hidden="true"></i>') + '</div>';
  }

  /* ---------- phone ---------- */
  function sync(v) {
    const key = v.turnNo + ':' + v.rolls + ':' + (v.used || []).join() + ':' + v.stage;
    if (key !== cn.key) { cn.key = key; cn.sel = null; cn.userSel = false; cn.di = null; cn.hinted = false; }
    // the clock's choice is picked for you once the dice land (the button wears the clock); tap another horse to change it
    if (!cn.hinted && v.hint && !rolling(v)) { cn.hinted = true; cn.di = v.hint.di; cn.sel = v.hint.h; cn.userSel = false; }
    if (cn.sel != null && !picks(v).some(m => m.h === cn.sel)) { cn.sel = null; cn.userSel = false; }
    // the dice land: redraw once so the glow and the ghost appear (the roll itself never needs the server)
    if (rolling(v)) { clearTimeout(cn.rollT); cn.rollT = setTimeout(() => { if (cn.render) cn.render(); if (cn.rerender) cn.rerender(); }, T().ROLL_MS - v.rollAgo + 30); }
  }
  function phone(v, ctx) {
    cn.render = ctx.render;
    try {
      if (v.phase === 'over') return '<section class="pk-ph cn over">' + endHTML(v, false) + '</section>';
      sync(v);
      return '<section class="pk-ph cn st-' + (v.beat || v.stage) + (v.myTurn ? ' mine' : '') + '">' + strip(v, false) + diceBar(v) +
        '<div class="cn-wrap">' + board(v, false) + '</div>' +
        '<div class="pk-act">' + actions(v) + '</div></section>';
    } catch (e) {
      // a view this screen did not expect must never leave the phone blank (the sounds come from the events and would
      // play on): show the board unturned and the watch line
      if (window.console) console.error('cangua phone', e);
      let bd = ''; try { bd = '<div class="cn-wrap">' + board(Object.assign({}, v, { me: null, myTurn: false, moves: [] }), false) + '</div>'; } catch (e2) { /* the line alone */ }
      return '<section class="pk-ph cn">' + bd + '<div class="pk-act"><div class="pk-turn"><div class="pk-btns cols1"><div class="pk-wait-row cn-wait"><span>Đang xem</span></div></div></div></div></section>';
    }
  }
  // one slot: the moment's action wearing the clock, or the wait slot (NAM-NGU §5, §D4a)
  function actions(v) {
    const A = K(), me = meOf(v);
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const wait = (n, t) => '<div class="pk-turn">' + (v.ms != null && v.msTotal ? A.tbar(end, v.msTotal, clockWord(v)) : '') + '<div class="pk-btns cols1"><div class="pk-wait-row cn-wait">' + (n ? '<span class="cn-wh c-' + (pOf(v, n) || {}).color + '">' + img('horse-' + (pOf(v, n) || {}).color) + '</span>' : '') + '<span>' + t + '</span></div></div></div>';
    if (!me || me.gone) return v.cur ? wait(v.cur, 'Bạn đang xem · lượt của <b>' + esc(v.cur) + '</b>') : wait(null, 'Bạn đang xem');
    const ring = () => (v.ms != null && v.msTotal ? A.ring(end, v.msTotal) : '');
    const btn = (act, label, cls, dis) => '<div class="pk-turn"><div class="pk-btns cols1"><button class="btn' + (v.ms != null && !dis ? ' timed' : '') + (cls ? ' ' + cls : '') + '" data-act="' + act + '"' + (dis ? ' disabled' : '') + '>' + (dis ? '' : ring()) + label + '</button></div></div>';
    if (v.beat === 'win') return wait(v.last && v.last.who, '<b>' + who(v, v.last && v.last.who) + '</b> về đích!');
    if (!v.myTurn) {
      const c = '<b>' + esc(v.cur) + '</b>';
      return wait(v.cur, rolling(v) ? c + ' đang gieo' : v.stage === 'move' ? c + ' đang chọn ngựa' : v.beat === 'move' ? c + ' đang đi' : v.beat === 'pass' ? c + ' không đi được' : c + ' sắp gieo');
    }
    if (v.stage === 'roll') return btn('cn-roll', 'Gieo xúc xắc', 'cn-rollb');
    if (v.stage === 'move' && !rolling(v)) {
      const mv = picks(v), m = cn.sel != null ? mv.find(x => x.h === cn.sel) : v.auto ? mv[0] : null;
      if (!m) return '<div class="pk-turn">' + (v.ms != null ? A.tbar(end, v.msTotal, clockWord(v)) : '') + '<div class="pk-btns cols1"><button class="btn cn-gob" disabled>Chọn ngựa</button></div></div>';
      return btn('cn-go', moveWord(m), 'cn-gob' + (m.kick ? ' kick' : ''));
    }
    return wait(v.cur, v.beat === 'pass' ? 'Không ngựa nào đi được' : rolling(v) ? 'Đang gieo…' : 'Ngựa đang chạy');
  }
  const moveWord = m => m.kick ? '💥 Đá!' : m.leave ? '🐴 Ra quân' : m.home ? '🏠 Lên bậc ' + (m.to - 50) : m.gate ? '🐴 Tới cửa chuồng' : '🐴 Đi ' + (m.to - m.from);
  const clockWord = v => (v.stage === 'roll' ? 'Hết giờ: tự gieo và đi' : 'Hết giờ: tự đi');

  /* ---------- rules ---------- */
  function phoneModal(v) {
    if (cn.guide) return '<div class="modal-bg" data-act="cn-guide"><div class="modal cn-modal"><div class="cn-mscroll"><h3>🐴 Cờ Cá Ngựa</h3>' + rules(v) + '</div><button class="btn ghost cn-close" data-act="cn-guide">Đóng</button></div></div>';
    return '';
  }
  // the rules follow the table: how many horses, which steps win (no table yet: the Tự động rule)
  const WORD = { 4: 'bốn', 3: 'ba', 2: 'hai' };
  const rows = n => [3, 4, 5, 6].slice(4 - n).join(', ');
  function rules(v) {
    const n = v && v.phase !== 'lobby' && v.horsesN ? v.horsesN : 0;
    const count = n ? 'Mỗi người ' + WORD[n] + ' chú ngựa trong chuồng.' : 'Mỗi người có ngựa trong chuồng: 2 người mỗi người bốn con, 3–4 người mỗi người ba con (Số ngựa: Tự động).';
    const win = n ? '<b>' + WORD[n].charAt(0).toUpperCase() + WORD[n].slice(1) + ' ngựa</b> đứng ở bậc ' + rows(n) + '.' : 'mọi ngựa lên đến các bậc trên cùng: bốn ngựa ở bậc 3–6, ba ngựa ở bậc 4–6, hai ngựa ở bậc 5–6.';
    return '<div class="pk-rules cn-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Cờ Cá Ngựa</b>, 2–4 người. ' + count + ' Ai đưa đủ ngựa lên chuồng đích trước thì thắng.</p>' +
      '<div class="cn-rex">' + COLORS.map(c => img('horse-' + c)).join('') + '</div>' +
      '<p><b>Gieo:</b> chạm cốc xúc xắc. Hai con xúc xắc, mỗi con đi riêng: một ngựa đi cả hai, hoặc hai ngựa mỗi con một.</p>' +
      '<div class="cn-rex dice">' + img('die-6') + img('die-1') + '</div>' +
      '<p><b>Ra quân:</b> xúc xắc ra <b>6</b> (hoặc <b>1</b>, tuỳ bàn) thì một ngựa ra ô xuất phát ★. <b>Đổ đôi</b> được gieo thêm, tối đa ba lần.</p>' +
      '<p><b>Đá:</b> đi đúng vào ô có ngựa đối thủ là đá nó về chuồng. Không được nhảy qua đầu ngựa nào, cũng không đứng chung ô với ngựa mình.</p>' +
      '<p><b>Về chuồng:</b> chạy hết một vòng, dừng <b>đúng</b> ở cửa chuồng (chấm màu). Từ cửa, xúc xắc ra mấy thì lên bậc đó; trên bậc chỉ đi lên, đúng số bậc muốn tới, không nhảy qua ngựa mình.</p>' +
      '<p><b>Thắng:</b> ' + win + '</p>' +
      '<p><b>Chọn ngựa:</b> ngựa nào đi được thì sáng lên. Nước của đồng hồ được chọn sẵn; chạm ngựa khác để đổi, xem bóng nó đáp ở đâu, rồi bấm nút (hoặc chạm lại con ngựa đó). Chỉ một nước đi thì ngựa tự đi.</p></div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="cn-tv over">' + bg() + endHTML(v, true) + '</main>';
    sync(v);
    const clock = v.ms != null && v.msTotal ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, clockWord(v)) : '';
    const c = pOf(v, v.cur) || {};
    return '<main class="cn-tv">' + bg() + '<div class="cn-tboard">' + board(v, true) + '</div>' +
      '<aside class="cn-tside">' + strip(v, true) +
      '<div class="cn-tdice c-' + c.color + '"><div class="cn-tnow">' + img('horse-' + (c.color || 'red'), 'cn-tnh') + '<span><small>Lượt của</small><b>' + esc(v.cur || '') + '</b></span></div>' +
      '<div class="cn-tdrow"><span class="cn-cup tv' + (rolling(v) ? ' shake' : '') + '" data-key="tcup' + v.turnNo + '-' + v.rolls + '"' + (rolling(v) ? ' style="animation-delay:-' + v.rollAgo + 'ms"' : '') + '>' + img('dice-cup', 'cn-cupi') + '</span>' + diceHTML(v, true) + '</div>' +
      '<p class="cn-say tv">' + say(v, true) + '</p><div class="cn-tclock">' + clock + '</div></div></aside></main>';
  }
  const bg = () => '<div class="cn-bg">' + img('bg') + '</div>';

  /* ---------- the end ---------- */
  function story(v) {
    const ps = v.players, top = key => { const best = Math.max(0, ...ps.map(p => p.st[key] || 0)); if (!best) return null; const l = ps.filter(p => (p.st[key] || 0) === best); return l.length <= 2 ? { names: l.map(p => p.name), n: best } : null; };
    const big = (v.moments || []).filter(m => m.t === 'kick').sort((a, b) => b.at - a.at)[0] || null;
    return { kicker: top('kicks'), kicked: top('kicked'), dbl: top('doubles'), big };
  }
  function endHTML(v, tv) {
    const W = v.winners[0], wp = W ? pOf(v, W) : null, me = meOf(v), iWon = W && W === v.me;
    const ranked = v.players.slice().sort((a, b) => (a.place || 9) - (b.place || 9));
    const ago = born('end' + v.game + (tv ? 't' : ''));
    const sub = { home: v.players.length && pOf(v, W) ? (pOf(v, W).horses.length === 4 ? 'Bốn' : pOf(v, W).horses.length === 3 ? 'Ba' : 'Hai') + ' ngựa đã lên chuồng' : '', host: 'Chủ phòng kết thúc sớm', empty: 'Những người khác đã rời bàn', long: 'Ván quá dài, dừng lại' }[v.why] || '';
    const head = '<div class="cn-endhead">' + (wp ? '<span class="cn-endart c-' + wp.color + '"><i class="cn-rays" aria-hidden="true"></i>' + img('horse-' + wp.color, 'cn-endh') + '</span>' : '') +
      (tv ? '' : '<i class="fab-spot end-ok cn-endfab" aria-hidden="true"></i>') + '<div class="cn-endtt"><h2 class="cn-endst">' + (W ? '<span class="cn-endnm">' + who(v, W) + '</span>&nbsp;về đích!' : 'Ván kết thúc') + '</h2><p class="cn-endsub">' + sub + '</p>' +
      (!tv && me && W && !iWon ? '<p class="cn-mine">Bạn về thứ ' + me.place + '</p>' : '') + '</div></div>';
    const MED = ['🥇', '🥈', '🥉', '4'];
    const rows = '<ol class="cn-final">' + ranked.map((p, i) => '<li class="c-' + p.color + (p.name === v.me ? ' me' : '') + (p.place === 1 && W ? ' first' : '') + '" style="--i:' + i + '">' +
      '<span class="cn-med">' + (MED[(p.place || 4) - 1] || p.place) + '</span>' + img('horse-' + p.color, 'cn-fh') + '<b>' + esc(p.name) + '</b>' +
      '<span class="cn-fpips">' + p.horses.slice().sort((a, b) => b - a).map(x => '<i class="' + (x > 50 ? 'home' : x >= 0 ? 'run' : '') + '"></i>').join('') + '</span>' +
      '<em>🦵 ' + (p.st.kicks || 0) + '</em></li>').join('') + '</ol>';
    const st = story(v), hl = [], nm = l => l.map(n => esc(n)).join(', ');
    if (st.kicker) hl.push('<li><span>Vua đá</span><b>' + nm(st.kicker.names) + '</b><small>' + st.kicker.n + ' cú đá</small></li>');
    if (st.big) hl.push('<li class="hot"><span>Cú đá đau nhất</span><b>' + esc(st.big.who) + ' → ' + esc(st.big.vic) + '</b><small>ngựa đã chạy ' + (st.big.at + 1) + ' ô</small></li>');
    if (st.kicked) hl.push('<li class="sad"><span>Bị đá nhiều nhất</span><b>' + nm(st.kicked.names) + '</b><small>' + st.kicked.n + ' lần về chuồng</small></li>');
    if (st.dbl) hl.push('<li><span>Tay đổ đôi</span><b>' + nm(st.dbl.names) + '</b><small>' + st.dbl.n + ' lần đôi</small></li>');
    // the story always has something: the winning roll, who chased hardest, how long it took
    const second = ranked.find(p => p.place === 2), N = v.horsesN || (wp ? wp.horses.length : 4);
    const rollLi = v.winDice ? '<li class="roll"><span>Cú gieo cuối</span><b class="cn-hdice">' + img('die-' + v.winDice[0]) + img('die-' + v.winDice[1]) + '</b><small>' + who(v, W) + ' lên chuồng</small></li>' : '';
    const chaseLi = second && W ? '<li><span>Bám đuổi</span><b>' + esc(second.name) + '</b><small>' + (second.home ? second.home + '/' + N + ' ngựa đã lên chuồng' : 'chưa có ngựa nào lên chuồng') + '</small></li>' : '';
    const lenLi = v.turnNo ? '<li><span>Ván đấu</span><b>' + v.turnNo + ' lượt</b><small>khoảng ' + (v.mins || 1) + ' phút</small></li>' : '';
    const fill = [rollLi, chaseLi, lenLi].filter(Boolean);
    while (hl.length < 4 && fill.length) hl.push(fill.shift());
    // a full table has no room for the final board: what is left (the last roll, the length) becomes one extra row
    // (phone, tall screens) or fills the left column under the ranking (TV)
    const rest = fill.filter(x => x !== chaseLi);
    const xtra = rest.length && (v.players.length >= 4 || tv) ? '<div class="cn-xtra">' + (v.winDice ? '<span class="cn-xd">' + img('die-' + v.winDice[0]) + img('die-' + v.winDice[1]) + '</span><span><small>Cú gieo cuối</small><b>' + who(v, W) + ' lên chuồng</b></span>' : '') +
      (v.turnNo ? '<span class="cn-xl"><small>Ván đấu</small><b>' + v.turnNo + ' lượt · ' + (v.mins || 1) + ' phút</b></span>' : '') + '</div>' : '';
    const hlHTML = hl.length ? '<ul class="cn-hl">' + hl.join('') + '</ul>' : '';
    const full = v.players.length >= 4;
    const wrap = '<div class="cn-end' + (tv ? ' tv' : full ? ' full' : '') + (!tv && me && W && !iWon ? ' lost' : '') + '" style="--ago:-' + ago + 'ms">';
    if (tv) return wrap + '<div class="cn-endl">' + head + rows + xtra + '</div><div class="cn-endr">' + board(v, true) + hlHTML + '</div></div>';
    return wrap + head + rows + hlHTML + xtra + (full ? '' : '<div class="cn-endboard">' + board(v, false) + '</div>') + '<div class="cn-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div>';
  }

  /* ---------- moments ---------- */
  const root = tv => (tv ? '.cn-tv:not(.over) ' : '.pk-ph.cn ');
  const horseEl = (tv, ci, h) => document.querySelector(root(tv) + '.cn-h[data-hk="' + ci + '-' + h + '"]');
  // the horse hops along its path: keyframes as offsets from where it now stands (it is drawn at the end already)
  function hop(tv, e, v) {
    const el = horseEl(tv, e.ci, e.h), bd = document.querySelector(root(tv) + '.cn-board'); if (!el || !bd || !el.animate) return;
    const rot = +bd.dataset.rot || 0, u = bd.getBoundingClientRect().width / 15;
    const pts = pathXY(e.ci, e.from, e.to, e.h, rot), end = pts[pts.length - 1], n = pts.length - 1, S = T().STEP_MS;
    const tr = (q, lift) => 'translate(-50%, -50%) translate(' + ((q[0] - end[0]) * u).toFixed(1) + 'px,' + ((q[1] - end[1]) * u - lift).toFixed(1) + 'px)';
    const kf = [{ transform: tr(pts[0], 0), offset: 0 }];
    for (let i = 1; i <= n; i++) { kf.push({ transform: tr([(pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2], u * (e.from < 0 ? 1.4 : .55)), offset: (i - .5) / n }); kf.push({ transform: tr(pts[i], 0), offset: i / n }); }
    el.animate(kf, { duration: Math.max(1, n) * S + 120, easing: 'linear' });
    el.style.zIndex = 300;
    setTimeout(() => { el.style.zIndex = ''; if (cn.render && !tv) cn.render(); }, n * S + 200);
    return n * S + 120;
  }
  // the kicked horse holds its cell until the hit, then spins back to its stable
  function flyHome(tv, k, at) {
    const el = horseEl(tv, k.ci, k.h), bd = document.querySelector(root(tv) + '.cn-board'); if (!el || !bd || !el.animate) return;
    const rot = +bd.dataset.rot || 0, u = bd.getBoundingClientRect().width / 15;
    const a = posXY(k.ci, k.from, k.h, rot), b = posXY(k.ci, -1, k.h, rot);
    const off = q => 'translate(-50%, -50%) translate(' + ((q[0] - b[0]) * u).toFixed(1) + 'px,' + ((q[1] - b[1]) * u).toFixed(1) + 'px)';
    const mid = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 3];
    const D = 900;
    el.animate([{ transform: off(a) }, { transform: off(a), offset: at / (at + D) }, { transform: off(mid) + ' rotate(380deg) scale(1.25)', offset: (at + D * .5) / (at + D) }, { transform: off(b) + ' rotate(720deg)' }],
      { duration: at + D, easing: 'cubic-bezier(.3,.1,.3,1)' });
  }
  // a one-off overlay at a board point (ĐÁ!, a puff, Ra quân): removes itself, so a re-render never replays it
  function stampAt(tv, xy, html, cls, ms, delay) {
    setTimeout(() => {
      const bd = document.querySelector(root(tv) + '.cn-board'); if (!bd) return;
      const r = bd.getBoundingClientRect(), d = document.createElement('div');
      d.className = 'cn-fx ' + (cls || '') + (tv ? ' tv' : ''); d.innerHTML = html;
      d.style.left = (r.left + xy[0] / 15 * r.width) + 'px'; d.style.top = (r.top + xy[1] / 15 * r.height) + 'px';
      document.body.appendChild(d); setTimeout(() => d.remove(), ms || 1400);
    }, delay || 0);
  }
  function puff(tv, xy, delay) {
    let h = '<i class="cn-puffc"></i>'; for (let i = 0; i < 8; i++) h += '<i class="cn-star" style="--a:' + (i * 45 + 10) + 'deg"></i>';
    stampAt(tv, xy, h, 'cn-puff', 900, delay);
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const loud = tv || !quiet;
    evs.forEach(e => {
      if (e.type === 'start') { if (loud) A.sfx('deal', 0.6); }
      else if (e.type === 'turn') {
        if (!tv && e.who === v.me) { A.sfx(e.more ? 'wild' : 'yourturn', 0.7); buzz([60, 40, 60]); }
        else if (tv && !e.more) A.sfx('turn', 0.35);
        if (e.more && (tv || e.who === v.me)) setTimeout(() => { const el = document.querySelector(tv ? '.cn-tdice' : '.cn-bar'); if (el) stampAt(tv, [7.5, 7.5], '<b>ĐÔI!</b><small>Gieo tiếp</small>', 'cn-dbl', 1300); }, 50);
      }
      else if (e.type === 'roll') {
        if (loud || e.who === v.me) { A.sfx('rattle', 0.8); setTimeout(() => A.sfx('thump', 0.45), T().ROLL_MS - 120); setTimeout(() => A.sfx('thump', 0.35), T().ROLL_MS - 40); }
        if (!tv && e.who === v.me) buzz([20, 40, 20, 40, 30]);
        const re = tv ? cn.rerender : cn.render; requestAnimationFrame(() => { if (re) re(); });
        if (e.dice[0] === e.dice[1] && (loud || e.who === v.me)) setTimeout(() => A.sfx('chipsWin', 0.5), T().ROLL_MS);
        if (!e.n && (loud || e.who === v.me)) setTimeout(() => A.sfx('nope', 0.35), T().ROLL_MS + 150);
      }
      else if (e.type === 'move') {
        const mine = e.who === v.me, hitMe = e.kick && e.kick.who === v.me;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const bd = document.querySelector(root(tv) + '.cn-board'); const rot = bd ? +bd.dataset.rot || 0 : 0;
          const dur = hop(tv, e, v) || 300, land = posXY(e.ci, e.to, e.h, rot);
          for (let i = 0; i < Math.max(1, e.steps); i++) setTimeout(() => { if (loud || mine) A.sfx('tick', 0.5); }, (i + 1) * T().STEP_MS);
          setTimeout(() => { if (loud || mine) A.sfx(e.home ? 'coin' : 'knock', e.home ? 0.6 : 0.35); }, dur - 40);
          if (e.leave) { stampAt(tv, land, '<b>Ra quân!</b>', 'cn-lbl', 1300, dur - 60); if (loud || mine) A.sfx('flick', 0.6); }
          if (e.home) stampAt(tv, land, '<b>Bậc ' + (e.to - 50) + '</b>', 'cn-lbl gold', 1300, dur);
          if (e.gate && !e.kick) stampAt(tv, land, '<b>Cửa chuồng</b>', 'cn-lbl', 1300, dur);
          if (e.kick) {
            flyHome(tv, e.kick, dur);
            const far = e.kick.from >= 30;
            setTimeout(() => {
              puff(tv, land, 0);
              stampAt(tv, land, '<b>ĐÁ!</b>', 'cn-kickst' + (far ? ' big' : ''), 1300);
              if (loud || mine || hitMe) { A.sfx('kick', 0.9); A.sfx('pow', hitMe ? 0.9 : 0.6); setTimeout(() => A.sfx(far ? 'crash' : 'boing', 0.6), 260); setTimeout(() => A.sfx('neigh', 0.7), 420); }
              if (CT) CT.shake(hitMe ? 3 : far ? 2 : 1, hitMe);
              if (hitMe) buzz([300, 100, 300]); else if (mine) buzz([80]);
              if (mine && !tv) setTimeout(() => A.sfx('chipsWin', 0.4), 500);
            }, dur - 30);
          }
          if (e.won) setTimeout(() => { if (loud || mine) { A.sfx('neigh', 0.8); A.sfx('crackers', 0.8); setTimeout(() => A.sfx('win', 0.8), 400); } if (CT) CT.confetti(tv || mine ? 120 : 50); }, dur + 100);
        }));
      }
      else if (e.type === 'gameover') { if ((tv || !quiet) && e.why !== 'home') A.sfx('gong', 0.6); }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view, A = K();
    if (a === 'cn-guide') { cn.guide = !cn.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play' || !v.myTurn) return;
    if (a === 'cn-roll') { if (v.stage !== 'roll' || v.beat) return; A.sfx('rattle', 0.6); ctx.send({ type: 'roll' }); return; }
    if (a === 'cn-die') { cn.di = +el.dataset.di; cn.sel = null; cn.userSel = false; const pm = picks(v); if (pm.length) cn.sel = (pm.find(m => v.hint && m.h === v.hint.h) || pm[0]).h; A.sfx('tick', 0.5); ctx.render(); return; }
    if (a === 'cn-h') {
      const h = +el.dataset.h, mv = picks(v);
      if (cn.sel === h && cn.userSel) { go(v, ctx); return; }   // the horse you picked, tapped again: go
      if (!mv.some(m => m.h === h)) return;
      cn.sel = h; cn.userSel = true; A.sfx('blip', 0.5); ctx.render(); return;
    }
    if (a === 'cn-go') go(v, ctx);
  }
  function go(v, ctx) {
    const mv = picks(v), m = cn.sel != null ? mv.find(x => x.h === cn.sel) : v.auto ? mv[0] : null; if (!m) return;
    cn.sel = null; cn.userSel = false; K().sfx('snap', 0.5); ctx.send({ type: 'move', h: m.h, di: m.di });
  }

  function lobbyOptsHTML(v, attr) {
    const o = v.cnOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o);
    return '<div class="pk-opts">' + R('horses', 'Số ngựa', [[0, 'Tự động'], [4, '4'], [3, '3'], [2, '2 (ván nhanh)']]) + R('start', 'Ra quân', [[16, '1 hoặc 6'], [6, 'Chỉ 6']]) + R('turnSec', 'Mỗi lượt', [[0, 'Tắt'], [10, '10s'], [20, '20s'], [30, '30s']]) + '</div>';
  }

  window.CaNguaUI = {
    // recording pace (test/record.mjs): the dice need time to land, a horse needs time to run
    recGap: 900,
    recGapFor: (S, m) => (m.type === 'roll' ? 1500 : 900),
    // Nam's own moves in the phone recording go through real taps: the cup, then the horse, then the button
    recTap: (m, S) => {
      const q = s => document.querySelector(s);
      if (m.type === 'roll') { const b = q('.pk-ph.cn .cn-cup.live') || q('[data-act=cn-roll]'); if (!b) return false; b.click(); return true; }
      if (m.type === 'move') {
        const t = S.cn.moves.find(x => x.h === m.h && x.di === m.di) || {}, d = q('.pk-ph.cn [data-act=cn-die][data-di="' + m.di + '"]');
        if (d && !d.classList.contains('on')) d.click();
        setTimeout(() => { const h = q('.pk-ph.cn .cn-h.can[data-h="' + m.h + '"]'); if (!h) { window.__fake.act('Nam', m); return; } h.click(); setTimeout(() => { const g = q('.pk-ph.cn [data-act=cn-go].btn') || q('.pk-ph.cn .cn-ghost'); if (g) g.click(); else window.__fake.act('Nam', m); }, 650); }, d ? 350 : 0);
        return !!t;
      }
      return false;
    },
    phone, tvHTML, onAct, phoneModal,
    onEvents: (evs, v, ctx, first) => { cn.render = ctx.render; events(evs, v, ctx, first, false); },
    tvEvents: (evs, v, first, rerender) => { if (rerender) cn.rerender = rerender; const L0 = cn.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); cn.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML, rulesHTML: () => rules(null),
    _geo: { TRACK, COL, posXY, pathXY, xf }
  };
})();
