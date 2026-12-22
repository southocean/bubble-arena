/* Ô Ăn Quan: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   Phone (one screen): the opponent on top (mascot, name, score, the pile of what they ate), the carved board across the
   full width, turned so YOUR five squares are the bottom row, and you at the bottom. Picking a move is two steps
   (NAM-NGU §5a): tap one of your glowing squares (where each way drops its last stone is dashed: blue left, gold right),
   then ⬅ Rải or Rải ➡ in the thumb zone. With a clock, the clock's square is picked when the turn starts and the button
   it would press wears the ring; tapping another square tells the clock to sow that one instead.
   A sow is replayed from the engine's timed steps (the board you see is the board at this moment of the sow, so a reload
   mid-sow continues at the right stone): the hand moves pit to pit dropping a pebble with a tick, long chains speed up,
   captures fly to the capturer's pile, and a quan taken is the big moment (burst, ĂN QUAN!, shake).
   Big screen: the same board big with the two kids and their piles above and below it.
   The shell routes data-act="oq-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const G = () => window.OAnQuan;
  const ART = 'art/oanquan/', AV = '?v=1';
  const img = (n, cls, extra) => '<img class="' + (cls || '') + '" src="' + ART + n + '.webp' + AV + '" alt=""' + (extra || '') + ' draggable="false">';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const oq = { more: false, sel: null, key: '', guide: false, seen: 0, born: {}, render: null, rerender: null, tmr: {}, arm: {}, fx: {}, moodT: {} };
  const born = key => { const t = oq.born[key] || (oq.born[key] = Date.now()); return Date.now() - t; };
  const FLY = 520;                               // a captured handful takes this long to reach the pile
  const KID = ['boy', 'girl'];                   // seat 0 is the boy (indigo), seat 1 the girl (red), on every screen
  const kid = (v, seat) => KID[seat];
  const QIMG = { 11: 'quan-1', 5: 'quan-2' };    // the basalt quan sits in the left half-moon, the red one in the right
  const isQ = i => i === 5 || i === 11;
  const owner = i => (i >= 0 && i < 5 ? 0 : i > 5 && i < 11 ? 1 : -1);
  const wrap = i => ((i % 12) + 12) % 12;
  const meOf = v => v.players.find(p => p.name === v.me);
  const pOf = (v, seat) => v.players.find(p => p.seat === seat) || { name: '', seat, cap: { d: 0, q: 0 }, debt: 0, st: {} };
  // the win odds beside the score; during a sow they stay as they were, so they never give away how it ends
  function oddsOf(v, name) { if (v.odds && !v.beat) oq.odds = { g: v.game, o: v.odds }; const x = oq.odds && oq.odds.g === v.game && oq.odds.o[name]; return x == null || x === false ? null : Math.max(1, Math.min(99, Math.round(x * 100))); }
  const who = (v, n) => (n === v.me ? 'Bạn' : esc(n));
  const since = (v, ago) => Date.now() - ((v.receivedAt || Date.now()) - (ago || 0));
  const hash = (a, b) => { let h = (a * 73856093) ^ (b * 19349663); h = Math.imul(h ^ (h >>> 13), 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

  /* ---------- geometry: fractions of board.webp (1400 × 537), measured from the cut ---------- */
  const COLS = [0.229, 0.366, 0.501, 0.636, 0.774], PW = 0.127, PH = 0.352, ROWB = 0.678, ROWT = 0.283;
  // display slot k: 0..4 the bottom row left → right, 5 the right half-moon, 6..10 the top row right → left, 11 the left half-moon
  const POS = (() => { const a = [];
    for (let k = 0; k < 5; k++) a[k] = { x: COLS[k], y: ROWB, w: PW, h: PH };
    a[5] = { x: 0.902, y: 0.5, w: 0.1, h: 0.6 };
    for (let k = 6; k < 11; k++) a[k] = { x: COLS[10 - k], y: ROWT, w: PW, h: PH };
    a[11] = { x: 0.098, y: 0.5, w: 0.1, h: 0.6 };
    return a; })();
  // The board art is drawn in five horizontal strips: the top and bottom frame and the middle band (the gold scrolls on the
  // side edges) keep their shape (H0 = the art's natural height at this width); the two bands between stretch to the
  // height the board is given (taller on the phone; on the TV nothing stretches). yAt maps an art fraction to CSS.
  const H0 = '(100cqw * 537 / 1400)';
  const BANDS = [[0, .19, 0], [.19, .42, 1], [.42, .58, 0], [.58, .81, 1], [.81, 1, 0]];   // [from, to, stretches]
  const FIX = BANDS.reduce((a, b) => a + (b[2] ? 0 : b[1] - b[0]), 0), STR = BANDS.reduce((a, b) => a + (b[2] ? b[1] - b[0] : 0), 0);
  const S1 = '((100cqh - ' + H0 + ' * ' + FIX.toFixed(2) + ') / ' + STR.toFixed(2) + ')';   // CSS height of one unit of stretched art
  const yIn = y => BANDS.filter(b => y > b[0]).map(b => { const len = (Math.min(y, b[1]) - b[0]).toFixed(4); return b[2] ? S1 + ' * ' + len : H0 + ' * ' + len; }).join(' + ') || '0px';
  const yAt = y => 'calc(' + yIn(y) + ')';
  // the strips: each shows its rows of the art, the stretched ones scaled to fit
  const artHTML = () => '<i class="oq-bimg" aria-hidden="true">' + BANDS.map((b, k) => {
    const h = '(' + yIn(b[1]) + ') - (' + (b[0] ? yIn(b[0]) : '0px') + ')';
    const unit = b[2] ? S1 : H0;   // the art scaled so one art-height unit = unit
    return '<b style="top:calc(' + (b[0] ? yIn(b[0]) : '0px') + ');height:calc(' + h + ' + 1px);background-size:100% calc(' + unit + ');background-position:0 calc(' + unit + ' * ' + (-b[0]).toFixed(4) + ')"></b>';
  }).join('') + '</i>';
  const box = P => 'left:' + ((P.x - P.w / 2) * 100).toFixed(2) + '%;top:' + yAt(P.y - P.h / 2) + ';width:' + (P.w * 100).toFixed(2) + '%;height:calc((' + yIn(P.y + P.h / 2) + ') - (' + yIn(P.y - P.h / 2) + '))';
  const offOf = (v, tv) => (!tv && v.mySeat === 1 ? 6 : 0);
  const posOf = (i, off) => POS[(i + off) % 12];
  // pebble slots inside a square pit and round the quan stone in a half-moon (x, y as fractions of the pit box)
  const SQ = [[.28, .2], [.72, .3], [.3, .5], [.7, .6], [.3, .8], [.72, .84], [.5, .12], [.5, .4], [.5, .68]];
  // half-moon slots as [y, dx]: dx leans toward the flat side (x = .5 + dx on the left half-moon, .5 - dx on the right),
  // above and below the quan stone (74cqw, in the middle), away from the curved rim and the narrow tips
  const HM = [[.27, .06], [.73, .06], [.2, -.1], [.8, -.1], [.19, .22], [.81, .22], [.13, .08], [.87, .08], [.31, .3]];
  const SHOW = 9, BADGE = 10;                      // at most 9 pebbles drawn; past that a count badge

  /* ---------- the board at this moment: the engine's final board, or mid-sow the steps replayed on the board before ---------- */
  const inBeat = v => v.last && v.beat && v.phase === 'play';
  function frame(v) {
    const fin = { d: v.d, q: v.q, cap: [0, 1].map(s => Object.assign({}, pOf(v, s).cap)), hand: null, idx: -1, step: null, el: 0, live: false };
    const L = v.last; if (!inBeat(v) || !L) return fin;
    const el = since(v, L.ago); if (el >= L.dur) return Object.assign(fin, { idx: L.steps.length - 1, el });
    const d = L.before.d.slice(), q = L.before.q.slice(), cap = L.before.cap.map(c => ({ d: c.d, q: c.q }));
    let hand = null, idx = -1, inHand = 0;
    L.steps.forEach((x, i) => {
      if (x.k === 'cap' || x.k === 'sweep') { if (el >= x.t + FLY) { const to = x.k === 'cap' ? L.seat : x.to; cap[to].d += x.k === 'cap' ? x.d : x.n; if (x.q) cap[to].q += x.q; } }
      if (x.k === 'fill' && el >= x.t + 380) d[x.p] = 1;
      if (x.t > el) return;
      idx = i;
      if (x.k === 'pick') { inHand = d[x.p]; d[x.p] = 0; hand = { p: x.p, n: inHand, k: 'pick' }; }
      else if (x.k === 'drop') { d[x.p]++; inHand--; hand = { p: x.p, n: inHand, k: 'drop' }; }
      else if (x.k === 'cap') { d[x.p] = 0; q[x.p] = 0; hand = { p: x.p, n: 0, k: 'cap' }; }
      else if (x.k === 'stop') hand = { p: x.p, n: 0, k: 'stop', why: x.why };
      else if (x.k === 'sweep') d[x.p] = 0;
      else if (x.k === 'fill') cap[x.from].d--;
    });
    return { d, q, cap, hand: L.kind === 'sow' ? hand : null, idx, step: idx >= 0 ? L.steps[idx] : null, el, live: true };
  }
  function scoreOf(v, f, seat) {
    const L = v.last, pending = f.live && L.kind === 'fill' ? L.steps.filter(x => x.from !== L.seat && x.t > f.el).length : 0;
    return f.cap[seat].d + 10 * f.cap[seat].q - (pOf(v, seat).debt || 0) + (pOf(v, 1 - seat).debt || 0) + (L && L.seat === seat ? pending : -pending);
  }
  // book the next redraw at the next step of the sow (the steps never need the server)
  function schedule(v, f, tv) {
    const k = tv ? 't' : 'p'; clearTimeout(oq.tmr[k]);
    const L = v.last; if (!f.live || !L) return;
    const next = L.steps.find(x => x.t > f.el), extra = L.steps.filter(x => (x.k === 'cap' || x.k === 'sweep') && x.t + FLY > f.el).map(x => x.t + FLY);
    const at = Math.min(next ? next.t : Infinity, extra.length ? Math.min(...extra) : Infinity, L.dur);
    const re = tv ? oq.rerender : oq.render;
    if (re && isFinite(at)) oq.tmr[k] = setTimeout(() => re(), Math.max(10, at - f.el + 8));
  }

  /* ---------- pits ---------- */
  function pebbles(i, n, isq, newest, P) {
    const show = Math.min(n, SHOW), side = P && P.x < .5 ? 1 : -1;
    let h = '';
    for (let j = 0; j < show; j++) {
      const s = isq ? [.5 + side * HM[j][1], HM[j][0]] : SQ[j], wob = isq ? .4 : 1;
      const jx = (hash(i, j) - .5) * .1 * wob, jy = (hash(j, i + 7) - .5) * .08 * wob, r = Math.round(hash(i + 3, j) * 360), k = 1 + Math.floor(hash(i * 5 + 1, j * 3 + 2) * 4);
      h += img('dan-' + k, 'oq-st' + (newest && j === show - 1 ? ' new' : ''), ' data-key="s' + i + '-' + j + (newest && j === show - 1 ? '-' + newest : '') + '" style="left:' + ((s[0] + jx) * 100).toFixed(1) + '%;top:' + ((s[1] + jy) * 100).toFixed(1) + '%;--r:' + r + 'deg"');
    }
    return h;
  }
  // where a sow from sel drops its last stone (null past a full lap)
  const landOf = (f, sel, dir) => (f.d[sel] <= 11 ? wrap(sel + dir * f.d[sel]) : null);
  function board(v, f, tv) {
    const off = offOf(v, tv), L = v.last, mine = !tv && v.myTurn && !v.beat;
    const sel = mine && oq.sel != null && v.legal.indexOf(oq.sel) >= 0 ? oq.sel : null;
    const ll = sel != null ? landOf(f, sel, -1) : null, lr = sel != null ? landOf(f, sel, 1) : null;
    const step = f.step, hot = f.hand ? f.hand.p : null;
    let h = '<div class="oq-board' + (tv ? ' tv' : '') + '" data-off="' + off + '">' + artHTML();
    for (let i = 0; i < 12; i++) {
      const P = posOf(i, off), q = isQ(i), n = f.d[i], can = mine && v.legal.indexOf(i) >= 0;
      const newest = step && step.k === 'drop' && step.p === i && f.live ? (L.seq + '-' + f.idx) : (step && step.k === 'fill' && step.p === i ? L.seq + '-f' : '');
      const cls = 'oq-pit' + (q ? ' q' : '') + (can ? ' can' : '') + (sel === i ? ' sel' : '') + (hot === i ? ' hot' : '') + (step && step.k === 'cap' && step.p === i ? ' caught' : '') +
        (ll === i ? ' land-l' : '') + (lr === i ? ' land-r' : '') + (!q && owner(i) === (tv ? -9 : v.mySeat) ? ' mine' : '');
      const tag = can ? 'button' : 'div';
      h += '<' + tag + ' class="' + cls + '" data-key="p' + i + '" data-p="' + i + '" style="' + box(P) + '"' +
        (can ? ' data-act="oq-pit" aria-label="Ô ' + (i % 6 + 1) + ', ' + n + ' dân"' : '') + '>' +
        (q && f.q[i] ? img(QIMG[i], 'oq-qs') : '') + pebbles(i, n, q, newest, P) +
        (n >= BADGE ? '<b class="oq-n">' + n + '</b>' : '') +
        '</' + tag + '>';
    }
    // the hand over the pit being sown, the stones it still holds
    if (f.hand) {
      const P = posOf(f.hand.p, off), k = f.hand.k;
      h += '<span class="oq-hand ' + k + '" data-key="hand' + L.seq + '" style="left:' + (P.x * 100).toFixed(2) + '%;top:' + yAt(P.y - P.h * 0.18) + '">' + img('hand', 'oq-himg') + (f.hand.n > 0 ? '<b>' + f.hand.n + '</b>' : '') + '</span>';
      if (k === 'stop') { const word = { quan: 'Ô quan', empty2: 'Hai ô trống', non: 'Quan non', done: '', cap: '' }[f.hand.why] || '';
        if (word) h += '<span class="oq-stop' + (P.x < .2 ? ' lft' : P.x > .8 ? ' rgt' : '') + '" data-key="st' + L.seq + '" style="left:' + (P.x * 100).toFixed(2) + '%;top:' + yAt(P.y) + '">' + word + '</span>'; }
    }
    return h + '</div>';
  }

  /* ---------- the players: mascot, name, score, the pile of what they ate ---------- */
  function mood(v, seat, f) {
    if (v.phase === 'over') return v.win == null ? 'happy' : v.win === seat ? 'happy' : 'sad';
    const L = v.last;
    if (L && L.kind === 'sow') {
      const el = since(v, L.ago), cap = L.steps.find(x => x.k === 'cap'), firstCap = cap ? cap.t : L.dur;
      if (L.seat === seat && el < firstCap && inBeat(v)) return 'eager';   // the hand is sowing: lean in
      if (L.haul && el >= firstCap && el < L.dur + 2600) return L.seat === seat ? 'happy' : L.quans.length ? 'sad' : 'think';
    }
    if (L && L.kind === 'fill' && L.seat === seat && since(v, L.ago) < L.dur) return 'sad';
    return 'think';
  }
  function pile(v, f, seat, tv) {
    const c = f.cap[seat], n = Math.min(c.d, tv ? 40 : 20);
    let h = '<div class="oq-pile" data-seat="' + seat + '">';
    for (let j = 0; j < c.q; j++) h += img(['quan-1', 'quan-2'][quanImgOf(v, seat, j)], 'oq-pq');
    h += '<span class="oq-heap">';
    // a heap: each row a pebble narrower than the one under it, a little jumbled
    const per = tv ? 8 : 6;
    let row = 0, inRow = 0, rowN = Math.min(per, Math.max(2, Math.ceil(Math.sqrt(2 * n))));   // a few pebbles make a small heap
    for (let j = 0; j < n; j++) {
      if (inRow >= rowN) { row++; inRow = 0; rowN = Math.max(2, rowN - 1); }
      const span = (rowN - 1) / (per - 1), x = rowN > 1 ? inRow / (rowN - 1) : .5, k = 1 + Math.floor(hash(seat * 31 + j, 5) * 4);
      h += img('dan-' + k, 'oq-ps', ' style="left:' + (2 + (1 - span) * 40 + x * span * 80 + hash(j, 3) * 3).toFixed(1) + '%;bottom:' + (4 + row * 19 + hash(j, seat) * 5).toFixed(1) + '%;--r:' + Math.round(hash(j, 9) * 360) + 'deg"');
      inRow++;
    }
    return h + '</span></div>';
  }
  // which quan stone (basalt / red) each captured quan is, in the order they were taken
  function quanImgOf(v, seat, j) { const l = (v.quans || []).filter(x => x.seat === seat); const x = l[j]; return x ? (x.pit === 11 ? 0 : 1) : j % 2; }
  function strip(v, f, seat, top, tv, extra) {
    const p = pOf(v, seat), turn = v.phase === 'play' && v.curSeat === seat, me = p.name === v.me;
    const sc = scoreOf(v, f, seat), md = mood(v, seat, f);
    return '<div class="oq-pl s' + seat + (top ? ' top' : ' bot') + (turn ? ' turn' : '') + (me ? ' me' : '') + (p.gone ? ' gone' : '') + '" data-seat="' + seat + '">' +
      '<span class="oq-masc m-' + md + '" data-key="m' + seat + '">' + ['think', 'happy', 'sad'].map(m => img(kid(v, seat, tv) + '-' + m, 'oq-mi ' + m)).join('') + '</span>' +
      '<div class="oq-plt"><b class="oq-nm">' + esc(p.name) + (p.gone ? ' 🚪' : '') + '</b><span class="oq-sc"><b>' + sc + '</b>' + (v.phase === 'play' && oddsOf(v, p.name) != null ? '<i class="oq-win">thắng ' + oddsOf(v, p.name) + '%</i>' : '') + (p.debt && !(v.beat === 'fill' && v.curSeat === seat) ? '<small><em>vay ' + p.debt + '</em></small>' : '') + '</span></div>' +
      pile(v, f, seat, tv) + (extra || '') +
      (!tv && top ? '<button class="pk-guide-btn oq-guide" data-act="oq-guide">Luật</button>' : '') + (!tv && !top ? '<i class="fab-spot oq-fab" aria-hidden="true"></i>' : '') + '</div>';
  }

  /* ---------- phone ---------- */
  function sync(v) {
    const key = v.game + ':' + v.turnNo + ':' + v.stage + ':' + (v.beat || '');
    const pre = v.myTurn && v.hint && v.ms != null && v.msTotal ? v.hint.pit : null;   // the clock's square, when there is a clock
    if (key !== oq.key) { oq.key = key; oq.sel = pre; }
    if (oq.sel != null && v.legal.indexOf(oq.sel) < 0) oq.sel = pre;
  }
  function phone(v, ctx) {
    oq.render = ctx.render;
    if (v.phase === 'over') return '<section class="pk-ph oq over">' + endHTML(v, false) + '</section>';
    sync(v);
    const f = frame(v), me = v.mySeat == null ? 0 : v.mySeat;
    schedule(v, f, false); fxSteps(v, f, false, ctx);
    return '<section class="pk-ph oq' + (v.myTurn && !v.beat ? ' mine' : '') + '">' + strip(v, f, 1 - me, true, false) +
      '<div class="oq-bwrap">' + board(v, f, false) + '</div>' + strip(v, f, me, false, false) +
      '<div class="pk-act">' + actions(v) + '</div></section>';
  }
  function actions(v) {
    const A = K(), me = meOf(v), end = (v.receivedAt || Date.now()) + (v.ms || 0), timed = v.ms != null && v.msTotal;
    const clock = timed ? A.tbar(end, v.msTotal, 'Hết giờ: tự rải') : '';
    const wait = (t, ck) => '<div class="pk-turn">' + (ck ? clock : '') + '<div class="pk-btns cols1"><div class="pk-wait-row oq-wait"><span>' + t + '</span></div></div></div>';
    const c = '<b>' + esc(v.cur || '') + '</b>';
    if (v.beat === 'end') return wait((v.last.why === 'nofill' ? 'Hết dân để rải' : v.last.why === 'long' ? 'Ván quá dài' : 'Hết quan, tàn dân') + ' · <b>thu quân</b>');
    if (!me || me.gone) return wait('Bạn đang xem · lượt của ' + c, !v.beat);
    if (v.beat === 'fill') return wait((v.myTurn ? '<b>Bạn</b>' : c) + ' hết dân');
    if (v.beat === 'sow') return wait((v.last && v.last.who === v.me ? '<b>Bạn</b>' : '<b>' + esc(v.last ? v.last.who : v.cur) + '</b>') + ' đang rải');
    if (!v.myTurn) return wait(c + ' đang tính', true);
    // your turn: tap a square on the board, then sow it with ⬅ Rải or Rải ➡ (dimmed until a square is picked);
    // the button the clock would press wears the ring
    const sel = oq.sel, ringDir = timed && v.hint && sel != null && v.hint.pit === sel ? v.hint.dir : null;
    const b = dir => { const ring = ringDir === dir;
      return '<button class="btn oq-go ' + (dir < 0 ? 'l' : 'r') + (ring ? ' timed' : '') + '" data-act="oq-go" data-dir="' + dir + '" data-key="go' + dir + '"' + (sel == null ? ' disabled' : '') + ' aria-label="Rải ' + (dir < 0 ? 'sang trái' : 'sang phải') + '">' +
        (ring ? A.ring(end, v.msTotal) : '') + (dir < 0 ? '<i>⬅</i><span>Rải</span>' : '<span>Rải</span><i>➡</i>') + '</button>'; };
    return '<div class="pk-turn">' + (timed && ringDir == null ? clock : '') + '<div class="pk-btns cols2">' + b(-1) + b(1) + '</div></div>';
  }

  /* ---------- rules ---------- */
  function phoneModal(v) {
    if (oq.guide) return '<div class="modal-bg" data-act="oq-guide"><div class="modal oq-modal"><div class="oq-mscroll"><h3>🪨 Ô Ăn Quan</h3>' + rules(v) + '</div><button class="btn ghost oq-close" data-act="oq-guide">Đóng</button></div></div>';
    return '';
  }
  function rules(v) {
    const non = v && v.opts ? v.opts.quanNon : 0;
    return '<div class="pk-rules oq-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Ô Ăn Quan</b>, 2 người. Mười ô dân, mỗi ô 5 viên sỏi; hai ô quan hình bán nguyệt ở hai đầu, mỗi ô một viên quan. Năm ô gần bạn là của bạn.</p>' +
      '<div class="oq-rex">' + img('dan-1') + img('dan-2') + img('dan-3') + img('dan-4') + '<span>= 1</span>' + img('quan-1', 'big') + img('quan-2', 'big') + '<span>= 10</span></div>' +
      '<p><b>Rải:</b> chạm một ô của bạn còn sỏi (ô viền xanh và ô viền vàng là nơi viên cuối rơi), rồi bấm <b>⬅&nbsp;Rải</b> hoặc <b>Rải&nbsp;➡</b>. Bốc hết sỏi trong ô, rải mỗi ô một viên theo chiều đó (rải cả vào ô quan).</p>' +
      '<p><b>Rải xong, nhìn ô kế tiếp:</b></p><ul>' +
      '<li>Ô dân có sỏi: bốc lên rải tiếp.</li>' +
      '<li>Ô quan còn sỏi: <b>mất lượt</b> (không được bốc ô quan).</li>' +
      '<li>Một ô trống, sau nó là ô có sỏi: <b>ăn</b> hết ô đó. Sau ô vừa ăn lại là một ô trống rồi một ô có sỏi: ăn tiếp (ăn chuỗi).</li>' +
      '<li>Hai ô trống liền nhau: hết lượt.</li></ul>' +
      '<p><b>Ăn quan:</b> ô quan cũng ăn được như thế, cả viên quan lẫn dân trong ô.' + (non ? ' Bàn này chơi <b>quan non</b>: ô quan còn quan mà dưới 5 dân thì chưa được ăn.' : '') + '</p>' +
      '<p><b>Hết dân:</b> tới lượt mà năm ô của bạn trống trơn thì lấy 5 dân đã ăn, rải mỗi ô một viên. Không đủ thì vay đối thủ, cuối ván trả lại.</p>' +
      '<p><b>Hết quan, tàn dân:</b> khi cả hai ô quan đều trống thì ván kết thúc; sỏi còn bên nào thuộc về bên đó. Quan tính 10, dân tính 1. Nhiều điểm hơn thì thắng.</p></div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="oq-tv over">' + bg() + endHTML(v, true) + '</main>';
    const f = frame(v); schedule(v, f, true); fxSteps(v, f, true, null);
    const clock = v.ms != null && v.msTotal && !v.beat ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.msTotal, 'Hết giờ: tự rải') : '';
    const say = v.beat === 'end' ? (v.last.why === 'nofill' ? 'Hết dân để rải · thu quân' : v.last.why === 'long' ? 'Ván quá dài · thu quân' : 'Hết quan, tàn dân · thu quân') : v.beat === 'fill' ? '<b>' + esc(v.cur) + '</b> hết dân · rải lại quân' : v.beat === 'sow' ? '<b>' + esc(v.last.who) + '</b> đang rải' : '<b>' + esc(v.cur || '') + '</b> đang tính';
    const seat = v.beat === 'sow' && v.last ? v.last.seat : v.curSeat;
    const turn = '<div class="oq-tturn"><p>' + say + '</p>' + clock + '</div>';
    return '<main class="oq-tv">' + bg() + strip(v, f, 1, true, true, seat === 1 ? turn : '') + '<div class="oq-tboard">' + board(v, f, true) + '</div>' + strip(v, f, 0, false, true, seat === 0 ? turn : '') + '</main>';
  }
  const bg = () => '<div class="oq-bg">' + img('bg') + '</div>';

  /* ---------- the end ---------- */
  function endHTML(v, tv) {
    const ago = born('end' + v.game + (tv ? 't' : '')), W = v.win, wp = W != null ? pOf(v, W) : null, me = meOf(v);
    const sc = v.final || [pOf(v, 0).score, pOf(v, 1).score];
    const order = W == null ? [0, 1] : [W, 1 - W];
    const title = W == null ? 'Hoà!' : '<span class="oq-endnm">' + who(v, wp.name) + '</span>&nbsp;thắng!';
    const sub = { quan: 'Hết quan, tàn dân', host: 'Chủ phòng kết thúc sớm', concede: 'Đối thủ xin thua', empty: 'Đối thủ đã rời bàn', nofill: 'Hết dân để rải', long: 'Ván quá dài, dừng lại' }[v.why] || '';
    const head = '<div class="oq-endhead">' + '<span class="oq-endart"><i class="oq-rays" aria-hidden="true"></i>' + img(kid(v, W == null ? 0 : W, tv) + '-happy', 'oq-endk') + (W == null ? img(kid(v, 1, tv) + '-happy', 'oq-endk two') : '') + '</span>' +
      (tv ? '' : '<i class="fab-spot end-ok oq-endfab" aria-hidden="true"></i>') +
      '<div class="oq-endtt"><h2 class="oq-endst"><span class="oq-endt">' + title + '</span></h2>' + (sub ? '<p class="oq-endsub">' + sub + '</p>' : '') +
      (!tv && me && W != null && me.seat !== W ? '<p class="oq-mine">Lần sau gỡ nhé!</p>' : '') + '</div></div>';
    // the score, as dân + quan (− what was borrowed), counted up
    const rows = '<ol class="oq-final">' + order.map((s, i) => { const p = pOf(v, s), c = p.cap, lend = (pOf(v, 1 - s).debt || 0) - (p.debt || 0);
      return '<li class="s' + s + (W === s ? ' first' : '') + (p.name === v.me ? ' me' : '') + '" style="--i:' + i + '">' + img(kid(v, s, tv) + '-' + (W == null || W === s ? 'happy' : 'sad'), 'oq-fk') +
        '<b class="oq-fn">' + esc(p.name) + '</b><span class="oq-fsum"><span class="oq-fd">' + img('dan-' + (1 + s * 2)) + c.d + '</span><i>+</i><span class="oq-fq">' +
        (c.q ? Array.from({ length: c.q }, (_, j) => img(['quan-1', 'quan-2'][quanImgOf(v, s, j)])).join('') + '<em>×' + c.q + '</em>' : img('quan-1', 'none') + '<em class="none">×0</em>') + '</span>' +
        (lend ? '<i>' + (lend > 0 ? '+' : '−') + '</i><span class="oq-fl">' + Math.abs(lend) + '<small>' + (lend > 0 ? 'cho vay' : 'vay') + '</small></span>' : '') +
        '<i>=</i><b class="oq-ft" style="--oqn:' + sc[s] + '"></b></span></li>'; }).join('') + '</ol>';
    // the story: the biggest haul, the longest chain, who took which quan
    const hl = [], hs = v.hauls || [];
    const big = hs.slice().sort((a, b) => b.pts - a.pts || a.turn - b.turn)[0];
    if (big) hl.push('<li class="hot"><span>Mẻ lớn nhất</span><b>' + esc(big.who) + ' · ' + big.pts + ' điểm</b><small>' + big.d + ' dân' + (big.q ? ' + ' + big.q + ' quan' : '') + ' trong một lượt</small></li>');
    const ch = [0, 1].map(s => ({ s, n: pOf(v, s).st.chain || 0 })).sort((a, b) => b.n - a.n)[0];
    if (ch && ch.n >= 2) hl.push('<li><span>Chuỗi dài nhất</span><b>' + esc(pOf(v, ch.s).name) + ' · ' + ch.n + ' ô</b><small>ăn liền một mạch</small></li>');
    else if (ch && ch.n === 1) hl.push('<li><span>Chuỗi dài nhất</span><b>' + ch.n + ' ô</b><small>chưa ai ăn chuỗi</small></li>');
    [11, 5].forEach(pit => { const x = (v.quans || []).find(y => y.pit === pit);
      hl.push('<li class="qn' + (x ? '' : ' none') + '">' + img(QIMG[pit], 'oq-hq') + '<span>' + (pit === 11 ? 'Quan đen' : 'Quan đỏ') + '</span>' +
        (x ? '<b>' + esc(x.who) + ' ăn</b><small>lượt ' + x.turn + (x.with ? ' · kèm ' + x.with + ' dân' : '') + '</small>' : '<b>Không ai ăn</b><small>còn trên bàn</small>') + '</li>'); });
    // the game in two more cards (shown where there is room)
    const fills = [0, 1].map(s => ({ p: pOf(v, s), n: pOf(v, s).st.fills || 0, b: pOf(v, s).st.borrowed || 0 })).filter(x => x.n);
    hl.push('<li class="xtra"><span>Ván đấu</span><b>' + (v.turnNo || 0) + ' lượt</b><small>' + (v.mins ? 'chơi ' + v.mins + ' phút' : 'chưa tới một phút') + '</small></li>');
    if (v.why === 'nofill') { const e = pOf(v, v.curSeat != null ? v.curSeat : 0), o = pOf(v, 1 - e.seat);   // the moment the game stopped
      // the moment that ended it takes the chain card's place; the chain card folds into the extras
      const ci = hl.findIndex(x => x.indexOf('Chuỗi dài nhất') >= 0);
      if (ci >= 0) hl[ci] = hl[ci].replace('<li>', '<li class="xtra">');
      hl.splice(ci >= 0 ? ci : 1, 0, '<li class="hot2"><span>Hết dân để rải</span><b>' + esc(o.name) + ' không đủ dân cho vay</b><small>' + esc(e.name) + ' hết dân, ván dừng</small></li>'); }
    else hl.push('<li class="xtra"><span>Hết dân, rải lại</span>' + (fills.length ? '<b>' + fills.map(x => esc(x.p.name) + ' ' + x.n + ' lần').join(' · ') + '</b><small>' + (fills.some(x => x.b) ? fills.filter(x => x.b).map(x => esc(x.p.name) + ' vay ' + x.b + ' dân').join(' · ') : 'không ai phải vay') + '</small>' : '<b>Không ai</b><small>dân chưa lần nào cạn</small>') + '</li>');
    const swept = v.swept && (v.swept[0] || v.swept[1]) ? '<p class="oq-swept">Thu quân: ' + [0, 1].filter(s => v.swept[s]).map(s => esc(pOf(v, s).name) + ' +' + v.swept[s]).join(' · ') + '</p>' : '';
    const nx = hl.filter(x => x.indexOf('class="xtra"') >= 0).length;
    const hlHTML = '<ul class="oq-hl' + (oq.more ? ' open' : '') + '">' + hl.join('') + (nx && !tv ? '<li class="oq-morel"><button class="btn ghost sm" data-act="oq-more">' + (oq.more ? '▴ Thu gọn' : '▾ ' + nx + ' nữa') + '</button></li>' : '') + '</ul>';
    const wrap = '<div class="oq-end' + (tv ? ' tv' : '') + (!tv && me && W != null && me.seat !== W ? ' lost' : '') + '" style="--ago:-' + ago + 'ms">';
    if (tv) return wrap + '<div class="oq-endl">' + head + rows + swept + '</div><div class="oq-endr">' + hlHTML + '</div></div>';
    return wrap + head + rows + swept + hlHTML + '<div class="oq-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div>';
  }

  /* ---------- moments ---------- */
  const root = tv => (tv ? '.oq-tv:not(.over) ' : '.pk-ph.oq ');
  const pitEl = (tv, i) => document.querySelector(root(tv) + '.oq-pit[data-p="' + i + '"]');
  const pileEl = (tv, seat) => document.querySelector(root(tv) + '.oq-pile[data-seat="' + seat + '"]');
  // stones fly from one element to another (self-removing; nothing replays on a redraw)
  // a pebble's size in a pit box (as .oq-st: clamp(32cqw, 24cqh, 44cqw))
  const pebOf = r => Math.max(r.width * .32, Math.min(r.height * .24, r.width * .44));
  function fly(from, to, n, ms, cls, imgs, toPit) {
    if (!from || !to || !document.body.animate) return;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), sz = Math.max(10, Math.min(40, pebOf(toPit ? b : a)));
    for (let j = 0; j < Math.min(n, 6); j++) {
      const e = document.createElement('div'); e.className = 'oq-fly ' + (cls || '');
      e.innerHTML = (imgs && imgs[j]) || img('dan-' + (1 + (j % 4)));
      e.style.width = e.style.height = (cls === 'quan' ? sz * 2.2 : sz) + 'px';
      const x0 = a.left + a.width / 2 + (hash(j, 1) - .5) * a.width * .4, y0 = a.top + a.height / 2 + (hash(1, j) - .5) * a.height * .3;
      const x1 = b.left + b.width * (.3 + hash(j, 4) * .4), y1 = b.top + b.height / 2;
      e.style.left = x0 + 'px'; e.style.top = y0 + 'px'; document.body.appendChild(e);
      const mx = (x1 - x0) / 2, my = Math.min(y0, y1) - y0 - 60;
      e.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: 'translate(calc(-50% + ' + mx + 'px), calc(-50% + ' + my + 'px)) scale(1.25)', offset: .45 }, { transform: 'translate(calc(-50% + ' + (x1 - x0) + 'px), calc(-50% + ' + (y1 - y0) + 'px)) scale(.8)' }],
        { duration: ms, delay: j * 45, easing: 'cubic-bezier(.25,.9,.35,1)', fill: 'both' });
      setTimeout(() => e.remove(), ms + j * 45 + 30);
    }
  }
  function stampAt(el, html, cls, ms, half) {   // half: keep a box this wide (half-width, px) 8px inside the screen
    if (!el) return; const r = el.getBoundingClientRect(), d = document.createElement('div');
    let x = r.left + r.width / 2; if (half) x = Math.max(8 + half, Math.min(window.innerWidth - 8 - half, x));
    d.className = 'oq-fx ' + (cls || ''); d.innerHTML = html; d.style.left = x + 'px'; d.style.top = (r.top + r.height / 2) + 'px';
    document.body.appendChild(d); setTimeout(() => d.remove(), ms || 1400);
  }
  // the steps of a sow, as they are reached: sounds, flights, the quan moment (only for a sow seen live: a reload is silent)
  function fxSteps(v, f, tv, ctx) {
    const k = tv ? 't' : 'p', L = v.last;
    if (!L || !inBeat(v)) return;
    const st = oq.fx[k] || (oq.fx[k] = {});
    if (st.seq !== L.seq) { st.seq = L.seq; st.idx = oq.arm[k] === L.seq ? -1 : f.idx; }
    if (oq.arm[k] !== L.seq || f.idx <= st.idx) return;
    const from = st.idx + 1, to = f.idx; st.idx = f.idx;
    const quiet = !tv && v.tvs, mine = L.seat === v.mySeat, loud = tv || !quiet || mine;
    const A = K(), CT = C(), buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    requestAnimationFrame(() => {
      for (let i = from; i <= to; i++) {
        const x = L.steps[i]; if (!x) continue;
        if (x.k === 'pick') { if (loud) A.sfx('chip', 0.45); }
        else if (x.k === 'drop') { if (loud) A.sfx('tick', 0.32); }
        else if (x.k === 'stop') { if (loud) A.sfx(x.why === 'quan' || x.why === 'non' ? 'knock' : 'blip', 0.35); }
        else if (x.k === 'cap') {
          const pe = pitEl(tv, x.p), pl = pileEl(tv, L.seat);
          const imgs = x.q ? [img(QIMG[x.p])] : null;
          fly(pe, pl, x.q ? 1 : Math.max(1, x.d), FLY, x.q ? 'quan' : '', imgs);
          if (x.q && x.d) setTimeout(() => fly(pe, pl, x.d, FLY, ''), 80);
          if (x.q) { // ĂN QUAN: the burst, the stamp, the table jumps (rare: twice a game)
            stampAt(pe, img('fx-capture', 'oq-burst'), 'oq-qburst' + (tv ? ' tv' : ''), 1300, tv ? 0 : 85);
            const victim = !tv && !mine && v.mySeat != null && !!meOf(v);   // your quan was taken: MẤT QUAN!, the red edge, a long buzz
            stampAt(document.querySelector(root(tv) + '.oq-board') || pe, victim ? '<b>MẤT QUAN!</b>' : '<b>ĂN QUAN!</b>', 'oq-qword' + (tv ? ' tv' : '') + (victim ? ' lost' : ''), 1600);
            if (loud) { A.sfx('thump', 0.9); A.sfx('explode', 0.55); if (!victim) setTimeout(() => A.sfx('crackers', 0.6), 380); setTimeout(() => A.sfx(victim ? 'gong' : 'coin', 0.7), FLY); }
            if (CT && (loud || victim)) CT.shake(2, victim);
            if (victim) buzz([300, 100, 300]);
            if (mine) { buzz([80, 40, 160]); if (CT) setTimeout(() => CT.confetti(tv ? 90 : 50), 300); }
          } else {
            stampAt(pe, '<b>+' + x.d + '</b>', 'oq-plus' + (tv ? ' tv' : ''), 1100);
            if (loud) { A.sfx('coin', 0.55); if (x.d >= 5) setTimeout(() => A.sfx('chips', 0.5), 120); }
            if (mine) buzz([40]);
          }
        }
        else if (x.k === 'fill') {
          if (i === 0) { const el = pileEl(tv, L.seat), hold = Math.max(1200, L.dur - x.t);
            if (el) stampAt(el, '<b style="--hold:' + hold + 'ms">' + (L.borrowed ? 'Vay ' + L.borrowed + ' dân' : 'Rải lại quân') + '</b>', 'oq-lbl hold' + (tv ? ' tv' : ''), hold + 50); }
          fly(pileEl(tv, x.from), pitEl(tv, x.p), 1, 380, '', null, true); if (loud) setTimeout(() => A.sfx('tick', 0.4), 360);
        }
        else if (x.k === 'sweep') { fly(pitEl(tv, x.p), pileEl(tv, x.to), x.n, FLY, ''); if (loud) A.sfx('chips', 0.35); }
      }
    });
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), quiet = !tv && v.tvs, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); }, k = tv ? 't' : 'p';
    const re = tv ? oq.rerender : oq.render;
    evs.forEach(e => {
      if (e.type === 'start') { if (tv || !quiet) A.sfx('deal', 0.6); }
      else if (e.type === 'turn') {
        if (!tv && e.who === v.me) { A.sfx('yourturn', 0.7); buzz([60, 40, 60]); }
        else if (tv) A.sfx('turn', 0.3);
      }
      else if (e.type === 'sow' || e.type === 'fill' || e.type === 'sweep') {
        oq.arm[k] = e.seq; if (oq.fx[k] && oq.fx[k].seq === e.seq) oq.fx[k].idx = -1;
        if (e.type === 'sweep' && (tv || !quiet)) A.sfx('gong', 0.5);
        if (re) requestAnimationFrame(() => re());
      }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0 && e.winner;
        if (tv || !quiet || won) setTimeout(() => A.sfx(e.winner ? 'win' : 'gong', 0.8), 500);
        if ((tv || won) && C()) setTimeout(() => C().confetti(110), 700);
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view, A = K();
    if (a === 'oq-guide') { oq.guide = !oq.guide; ctx.render(); return; }
    if (a === 'oq-more') { oq.more = !oq.more; ctx.render(); return; }
    if (!v || v.phase !== 'play' || !v.myTurn || v.beat) return;
    if (a === 'oq-pit') {
      const p = +el.dataset.p; if (v.legal.indexOf(p) < 0) return;
      if (oq.sel !== p) { oq.sel = p; A.sfx('blip', 0.45); ctx.send({ type: 'aim', pit: p }); ctx.render(); }
      return;
    }
    if (a === 'oq-go') { if (oq.sel == null) return; const p = oq.sel, dir = +el.dataset.dir; oq.sel = null; A.sfx('chip', 0.5); ctx.send({ type: 'sow', pit: p, dir }); }
  }

  function lobbyOptsHTML(v, attr) {
    const o = v.oqOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o), cl = v.claims || [], n = cl.length;
    const seated = v.me && cl.indexOf(v.me) >= 0;
    // the table holds two: someone without a seat watches (the shell refuses a third claim, as for every capped game)
    const line = n < 2 ? 'Cần đúng 2 người: mời thêm một người hoặc thêm bot'
      : !seated ? 'Bàn đủ 2 người · bạn xem ván này'
      : '<b>' + esc(cl[0]) + '</b> và <b>' + esc(cl[1]) + '</b> chơi · ai vào sau thì xem';
    return '<div class="pk-opts"><p class="oq-lobline' + (n >= 2 && !seated ? ' watch' : '') + '">' + line + '</p>' +
      R('quanNon', 'Quan non', [[0, 'Tắt'], [1, 'Bật (dưới 5 dân)']]) + R('turnSec', 'Mỗi lượt', [[0, 'Tắt'], [20, '20s'], [30, '30s'], [45, '45s']]) + '</div>';
  }

  window.OAnQuanUI = {
    // recording pace (test/record.mjs): a short think between moves; the sow itself is an engine beat
    recGap: 900,
    recGapFor: () => 900,
    // Nam's own moves in the phone recording go through real taps: the square, then the arrow
    recTap: (m) => {
      const q = s => document.querySelector(s);
      if (m.type !== 'sow') return false;
      const sq = q('.pk-ph.oq .oq-pit.can[data-p="' + m.pit + '"]'); if (!sq) return false;
      if (!sq.classList.contains('sel')) sq.click();
      setTimeout(() => { const a = q('.oq-go[data-dir="' + m.dir + '"]:not([disabled])'); if (a) a.click(); else window.__fake.act('Nam', m); }, 750);
      return true;
    },
    phone, tvHTML, onAct, phoneModal,
    onEvents: (evs, v, ctx, first) => { oq.render = ctx.render; events(evs, v, ctx, first, false); },
    tvEvents: (evs, v, first, rerender) => { if (rerender) oq.rerender = rerender; const L0 = oq.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); oq.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML, rulesHTML: () => rules(null),
    _geo: { POS, posOf }
  };
})();
