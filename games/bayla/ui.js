/* Bảy Lá: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   Phone (one screen, no scrolling): the round and the goal on top; everyone else as a compact row (their numbers as small
   chips, Xu / ×2 / Phao Cứu, the round's points, the total); the deck in the middle with whose turn it is and the bust odds;
   your own row big at the bottom (seven slots, the seventh shows the +15); then the bottom bar: Dừng (with the clock) and Rút.
   Big screen: every row big round the felt, the deck and the moment in a side column.
   Every flip is a moment: the card rises from the deck, turns over in the middle, flies to its row. Until it lands the row
   shows the state from before (pres()), so nothing spoils it; on a bust it cracks with smoke, on Dừng a pouch closes.
   The shell routes data-act="bl-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const PK = () => window.PokerUI;
  const ART = 'art/bayla/', AV = '?v=1';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const cssq = s => String(s).replace(/["\\]/g, '\\$&');
  const ACTS = { f: 'Đóng Băng', t: 'Lật Ba', s: 'Phao Cứu' };
  const ICON = { f: '❄', t: '🌀', s: '🛟' };
  const IMG = { f: 'card-dongbang', t: 'card-latba', s: 'card-phaocuu' };
  const bl = { guide: false, tgt: null, render: null, rerender: null, seen: 0, landT: 0, landKey: '' };
  const meOf = v => v.players.find(p => p.name === v.me);
  const pOf = (v, n) => v.players.find(p => p.name === n);
  const since = (v, ago) => Date.now() - ((v.receivedAt || Date.now()) - (ago || 0));
  const img = (f, cls) => '<img class="' + (cls || '') + '" src="' + ART + f + '.webp' + AV + '" alt="" draggable="false">';
  const who = (v, n) => n === v.me ? 'Bạn' : esc(n);

  /* ---------- when a flying card lands (ms after its beat began) ---------- */
  const LAND = { flip: 800, deal: 450, bust: 800, saved: 800, seven: 800, freeze: 650, three: 650, give: 650, stay: 450, void: 300 };
  const landAt = b => !b ? 0 : b.kind === 'flip' && b.ms <= 800 ? LAND.deal : (LAND[b.kind] || 0);
  const inFlight = v => !!(v.beat && v.beat.who && (since(v, v.beat.ago) < landAt(v.beat) || (typeof window !== 'undefined' && window.__blHold != null)));
  // the row as it looks right now: the card still in the air is not in it yet (nor what it causes)
  function pres(v, p) {
    if (!inFlight(v) || v.beat.who !== p.name) return p;
    const b = v.beat, c = b.card, q = Object.assign({}, p);
    if (c) { q.nums = p.nums.filter(x => x.id !== c.id); q.mods = p.mods.filter(x => x.id !== c.id); if (p.save && p.save.id === c.id) q.save = null; }
    if (b.kind === 'bust' || b.kind === 'seven') { q.st = 'in'; q.bust = null; q.seven = false; }
    if (b.kind === 'saved') q.save = { id: -1, k: 's', v: 0 };
    if (b.kind === 'freeze') { q.st = 'in'; q.ice = null; }
    if (b.kind === 'give') q.save = null;
    if (b.kind === 'stay') q.st = 'in';
    q.pts = ptsOf(q); q.landing = c ? c.id : null;
    return q;
  }
  function ptsOf(r) {
    if (r.st === 'bust') return 0;
    let x = r.nums.reduce((a, c) => a + c.v, 0);
    if (r.mods.some(c => c.k === 'x')) x *= 2;
    return x + r.mods.filter(c => c.k === 'p').reduce((a, c) => a + c.v, 0) + (r.seven ? 15 : 0);
  }
  // whoever draws the screen while a card is in the air books the redraw for when it lands
  function armLand(v, re) {
    if (!re || !inFlight(v)) return;
    const k = v.beat.kind + (v.beat.card ? v.beat.card.id : '') + v.beat.who; if (bl.landKey === k) return;
    bl.landKey = k; clearTimeout(bl.landT);
    bl.landT = setTimeout(() => re(), Math.max(0, landAt(v.beat) - since(v, v.beat.ago)) + 20);
  }
  // the card that just landed pops (once: the element is kept by its key)
  const popCls = (v, c) => v.beat && v.beat.card && v.beat.card.id === c.id && since(v, v.beat.ago) < landAt(v.beat) + 500 ? ' pop' : '';

  /* ---------- card faces ---------- */
  function face(c) {
    if (!c) return '';
    if (c.k === 'n') return '<span class="bl-face n">' + img('card-frame') + '<b>' + c.v + '</b></span>';
    if (c.k === 'p') return '<span class="bl-face coin">' + img('coin-bonus') + '<b>+' + c.v + '</b></span>';
    if (c.k === 'x') return '<span class="bl-face medal">' + img('medal-x2') + '<b>×2</b></span>';
    return '<span class="bl-face act ' + c.k + '">' + img(IMG[c.k]) + '</span>';
  }
  const back = () => '<span class="bl-face back">' + img('card-back') + '</span>';
  const bustFace = c => '<span class="bl-face bust">' + img('card-bust') + '<b>' + c.v + '</b><i class="bl-smoke" aria-hidden="true"></i></span>';
  // a big card in a slot (my row, the big screen)
  const card = (v, c, extra) => '<span class="bl-card k' + c.k + popCls(v, c) + (extra || '') + '" data-cid="' + c.id + '" data-key="c' + c.id + '" data-keep="c' + c.id + '">' + face(c) + '</span>';
  const bustCard = (v, c) => '<span class="bl-card bust' + popCls(v, c) + '" data-cid="' + c.id + '" data-key="b' + c.id + '" data-keep="b' + c.id + '">' + bustFace(c) + '</span>';
  // a small chip (the compact rows)
  const chip = (v, c, dupe, kept) => '<i class="bl-chip n' + (dupe ? ' dupe' : kept ? ' kept' : '') + popCls(v, c) + '" data-cid="' + c.id + '">' + c.v + '</i>';

  /* ---------- the bust odds ---------- */
  function riskChip(v, p, tv) {
    if (!p || !p.risk || p.st !== 'in') return '';
    if (p.risk.save) return '<span class="bl-risk safe" title="Có Phao Cứu">🛟 an toàn</span>';
    const x = p.risk.pct, lv = x < 12 ? 0 : x < 25 ? 1 : x < 40 ? 2 : 3;
    return '<span class="bl-risk l' + lv + '" title="' + p.risk.dup + '/' + p.risk.size + ' lá làm cháy">🔥 ' + x + '%</span>';
  }

  /* ---------- the moment, in words (mid band / side column) ---------- */
  function say(v, tv) {
    const b = v.beat, st = v.stage;
    if (st === 'turn') return v.cur === v.me && !tv ? '<b class="bl-you">Lượt bạn</b>' : 'Lượt <b>' + esc(v.cur) + '</b>';
    if (st === 'aim' && v.aim) return v.aim.by === v.me && !tv ? '<b class="bl-you">Chọn người</b>' : '<b>' + esc(v.aim.by) + '</b> chọn ai nhận';
    if (st === 'round') return 'Vòng ' + v.round + ' xong';
    if (!b) return '';
    const n = tv ? esc(b.who) : who(v, b.who), by = tv ? esc(b.by) : who(v, b.by), landed = !inFlight(v);
    const three = v.forced.find(f => f.who === b.who);
    if (b.kind === 'bust') return landed ? '<b class="bl-bad">' + n + ' cháy!</b>' : n + ' rút…';
    if (b.kind === 'seven') return landed ? '' : n + ' rút…'; // the splash says it
    if (b.kind === 'saved') return landed ? '<b class="bl-blue">Phao Cứu cứu ' + (b.who === v.me && !tv ? 'bạn' : esc(b.who)) + '!</b>' : n + ' rút…';
    if (b.kind === 'stay') return '<b class="bl-gold">' + n + ' dừng</b>';
    if (b.kind === 'freeze') return '<b class="bl-blue">' + by + ' ❄ ' + n + '</b>';
    if (b.kind === 'three') return '<b class="bl-gold">' + by + ' 🌀 ' + n + '</b>';
    if (b.kind === 'give') return by + ' 🛟 ' + n;
    if (b.kind === 'void') return ACTS[b.card.k] + ' bỏ đi';
    if (b.card && b.ms <= 800) return 'Chia bài';
    if (three) return 'Lật Ba: <b>' + n + '</b> ' + (3 - three.left) + '/3';
    if (b.then && landed) return n + ' rút <b>' + ACTS[b.card.k] + '</b>';
    return landed ? '' : n + ' rút…';
  }
  // the deck trembles as the odds of the next card burning whoever is flipping climb
  const shiver = p => !p || !p.risk || p.st !== 'in' || p.risk.save ? '' : p.risk.pct >= 40 ? ' sh2' : p.risk.pct >= 25 ? ' sh1' : '';
  const deckHTML = (v, cur) => '<span class="bl-deck' + shiver(cur) + '" aria-label="' + v.deckN + ' lá trong bộ">' + back() + '<b>' + v.deckN + '</b></span>';
  // the action card waiting for a target, big in the middle
  const aimCard = v => v.stage === 'aim' && v.aim ? '<span class="bl-aimc" data-key="aim' + v.aim.card.id + '">' + face(v.aim.card) + '</span>' : '';

  /* ---------- compact rows (phone: the others) ---------- */
  // whose row glows: the turn, the chooser, and whoever's card is in the air (the glow stays on through the flip)
  const FLIPPY = { flip: 1, bust: 1, seven: 1, saved: 1 };
  const activeOf = v => v.cur || (v.aim && v.aim.by) || (v.stage === 'beat' && v.beat && FLIPPY[v.beat.kind] && v.beat.ms > 800 ? v.beat.who : null);
  // the duplicate a Phao Cứu just ate (shown cancelled in its slot until the beat ends)
  const savedOf = (v, p) => v.beat && v.beat.kind === 'saved' && v.beat.who === p.name && !inFlight(v) && since(v, v.beat.ago) < v.beat.ms ? v.beat.card : null;
  const okMark = (v, p) => v.stage === 'round' && p.ready ? '<i class="bl-ok" data-key="ok' + v.round + esc(p.name) + '" aria-label="sẵn sàng">✓</i>' : '';
  const ghost = (v, sel) => sel && v.aim ? '<i class="bl-ghost">' + ICON[v.aim.card.k] + '</i>' : '';
  function crow(v, p0, canPick) {
    const p = pres(v, p0), turn = activeOf(v) === p.name, round = v.stage === 'round';
    const pick = canPick && v.aim.targets.indexOf(p.name) >= 0, sel = pick && bl.tgt === p.name;
    const sv = savedOf(v, p), dupV = p.bust ? p.bust.v : null;
    let chips = p.nums.map(c => chip(v, c, c.v === dupV, sv && c.v === sv.v)).join('');
    if (p.bust) chips += '<i class="bl-chip bust' + popCls(v, p.bust) + '" data-cid="' + p.bust.id + '">' + p.bust.v + '</i>';
    if (sv) chips += '<i class="bl-chip saved" data-key="sv' + sv.id + '">' + sv.v + '</i>';
    chips += '<i class="bl-land" aria-hidden="true"></i>';
    const k = p.nums.length + (p.bust ? 1 : 0) + (sv ? 1 : 0), tight = k >= 5;
    const plus = p.mods.filter(c => c.k === 'p').reduce((a, c) => a + c.v, 0), x2 = p.mods.some(c => c.k === 'x');
    // a long row: ×2 / Xu / Phao Cứu shrink into one line over the score so every number stays visible
    const ex = tight ? '' : (x2 ? '<i class="bl-chip x">×2</i>' : '') + (plus ? '<i class="bl-chip p">+' + plus + '</i>' : '') + (p.save ? '<i class="bl-chip s" aria-label="Phao Cứu"></i>' : '');
    const mini = tight && (x2 || plus || p.save) ? '<small class="bl-mx">' + [x2 ? '×2' : '', plus ? '+' + plus : '', p.save ? '🛟' : ''].filter(Boolean).join(' ') + '</small>' : '';
    const num = p.st === 'bust' ? 'Cháy' : p.st === 'frozen' ? '❄ ' + p.pts : p.st === 'seven' ? '🌟 ' + p.pts : p.pts;
    const badge = '<em class="bl-st ' + ({ bust: 'bust', frozen: 'ice', stay: 'bank', seven: 'seven' }[p.st] || 'in') + '">' + mini + '<span>' + num + '</span></em>';
    const tot = round ? totTick(v, p) : '<b class="bl-ctot">' + p.total + '</b>';
    const tag = pick ? 'button' : 'div', act = pick ? ' data-act="bl-tgt" data-n="' + esc(p.name) + '"' : '';
    return '<' + tag + ' class="bl-crow st-' + p.st + (turn ? ' turn' : '') + (pick ? ' can' : '') + (sel ? ' tgt' : '') + (p.gone ? ' gone' : '') + (tight ? ' tight k' + Math.min(k, 8) : '') + '" data-row="' + esc(p.name) + '" data-key="r-' + esc(p.name) + (pick ? '-p' : '') + '"' + act + '>' +
      '<span class="bl-cwho">' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' + okMark(v, p) + '</span><span class="bl-chips">' + chips + '</span><span class="bl-cx">' + ex + ghost(v, sel) + '</span>' + badge + tot +
      (p.st === 'frozen' ? '<i class="bl-frost" aria-hidden="true"></i>' : '') + '</' + tag + '>';
  }
  // the total climbing after a round (kept by its key so it ticks once)
  function totTick(v, p) {
    const h = v.hist[v.hist.length - 1], from = h ? h.before[p.name] || 0 : p.total, gain = h ? h.pts[p.name] || 0 : 0, k = 'tt' + v.round + p.name;
    const el = since(v, v.stageAgo), done = el > 1800;
    return '<b class="bl-ctot tick' + (gain ? ' up' : '') + '" data-key="' + esc(k) + '" data-keep="' + esc(k) + '" style="--from:' + from + ';--to:' + p.total + (done ? ';animation:none;--bln:' + p.total : ';animation-delay:' + Math.round(400 - el) + 'ms') + '">' +
      (gain ? '<small class="bl-gain" style="' + (done ? 'animation:none' : 'animation-delay:' + Math.round(-el) + 'ms') + '">+' + gain + '</small>' : '') + '</b>';
  }

  /* ---------- the big row (my own on the phone; everyone's on the big screen) ---------- */
  function bigRow(v, p0, o) {
    const p = pres(v, p0), mine = !o.tv && !o.opp, turn = activeOf(v) === p.name;
    const pick = o.canPick && v.aim.targets.indexOf(p.name) >= 0, sel = pick && bl.tgt === p.name;
    const sv = savedOf(v, p), dupV = p.bust ? p.bust.v : null;
    const hot = p.st === 'in' && p.nums.length === 6;
    let slots = '';
    for (let i = 0; i < 7; i++) {
      const c = p.nums[i];
      if (c) slots += '<span class="bl-slot' + (c.v === dupV ? ' dupe' : sv && c.v === sv.v ? ' kept' : '') + '">' + card(v, c, c.v === dupV ? ' dupe' : '') + '</span>';
      else if (p.bust && i === p.nums.length) slots += '<span class="bl-slot">' + bustCard(v, p.bust) + '</span>';
      else if (sv && i === p.nums.length) slots += '<span class="bl-slot"><span class="bl-card saved" data-key="sv' + sv.id + '" data-keep="sv' + sv.id + '">' + face(sv) + '<span class="bl-svb">' + img(IMG.s) + '</span><i class="bl-ripple" aria-hidden="true"></i></span></span>';
      else slots += '<span class="bl-slot empty' + (i === p.nums.length ? ' bl-land' : '') + (i === 6 && hot ? ' hot' : '') + '">' + (i === 6 ? '<em>+15</em>' : '') + '</span>';
    }
    const ex = p.mods.map(c => '<span class="bl-mod' + popCls(v, c) + '" data-cid="' + c.id + '" data-key="m' + c.id + '" data-keep="m' + c.id + '">' + face(c) + '</span>').join('') +
      (p.save ? '<span class="bl-mod save" data-key="s' + p.save.id + '">' + face({ k: 's' }) + '</span>' : '') +
      (p.ice ? '<span class="bl-mod ice" data-key="i' + p.ice.id + '">' + face(p.ice) + '</span>' : '') + '<i class="bl-xland" aria-hidden="true"></i>';
    const stTxt = { stay: '💰 Đã dừng', frozen: '❄ Đóng băng', bust: '🔥 Cháy', seven: '🌟 Bảy Lá' }[p.st] || (turn && !mine ? 'Đang rút' : '');
    const round = v.stage === 'round';
    const tot = round ? totTick(v, p) : '<b class="bl-ctot">' + p.total + '</b>';
    const tag = pick ? 'button' : 'div', act = pick ? ' data-act="bl-tgt" data-n="' + esc(p.name) + '"' : '';
    return '<' + tag + ' class="bl-big st-' + p.st + (turn ? ' turn' : '') + (mine ? ' mine' : '') + (pick ? ' can' : '') + (sel ? ' tgt' : '') + (p.gone ? ' gone' : '') + (ex.indexOf('bl-mod') >= 0 ? ' hasx' : '') + '" data-row="' + esc(p.name) + '" data-key="b-' + esc(p.name) + (pick ? '-p' : '') + '"' + act + '>' +
      '<div class="bl-bhead">' + K().av(p.name, o.tv ? 'md' : 'sm') + '<b class="bl-bname">' + (mine ? 'Bạn' : esc(p.name)) + '</b>' + okMark(v, p) + (stTxt ? '<em class="bl-bst st-' + p.st + '">' + stTxt + '</em>' : '') + ghost(v, sel) +
      '<span class="bl-bpts' + (p.st === 'bust' ? ' bust' : '') + '">' + (p.st === 'bust' && p.would ? '<s>' + p.would + '</s>' : '') + p.pts + '</span><span class="bl-btot">' + tot + '</span></div>' +
      '<div class="bl-slots">' + slots + '</div><div class="bl-extras">' + ex + '</div>' +
      (p.st === 'frozen' ? '<i class="bl-frost" aria-hidden="true"></i>' : '') + '</' + tag + '>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    bl.render = ctx.render;
    armLand(v, ctx.render);
    if (v.phase === 'over') return '<section class="pk-ph bl over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn bl-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div></section>';
    const me = meOf(v);
    const canPick = !!(v.stage === 'aim' && v.aim && v.aim.by === v.me);
    if (!canPick || v.aim.targets.indexOf(bl.tgt) < 0) bl.tgt = null;
    // the others in turn order, starting from the seat after you
    const n = v.players.length, mi = Math.max(0, v.players.findIndex(p => p.name === v.me));
    const others = []; for (let k = 1; k <= n; k++) { const p = v.players[(mi + k) % n]; if (p.name !== v.me) others.push(p); }
    const lead = Math.max.apply(null, v.players.map(p => p.total));
    const cur = v.stage === 'turn' ? pOf(v, v.cur) : null;
    return '<section class="pk-ph bl st-' + v.stage + ' n' + n + '">' +
      '<div class="bl-top"><span class="bl-tab">Vòng <b>' + v.round + '</b></span><span class="bl-tab goal">🎯 <b>' + v.goal + '</b></span>' + (lead ? '<span class="bl-tab lead">Dẫn <b>' + lead + '</b></span>' : '') +
      '<button class="pk-guide-btn bl-help" data-act="bl-guide">Luật</button></div>' +
      // two at the table: the other player gets a big row like yours (the middle band would be empty otherwise)
      (others.length === 1 ? '<div class="bl-others c1 opp">' + bigRow(v, others[0], { tv: false, opp: true, canPick }) + '</div>' :
      '<div class="bl-others c' + others.length + '"><div class="bl-chead" aria-hidden="true"><span>vòng này</span><span>tổng</span></div>' + others.map(p => crow(v, p, canPick)).join('') + '</div>') +
      '<div class="bl-mid">' + deckHTML(v, cur) + aimCard(v) + '<span class="bl-say">' + say(v, false) + '</span>' + riskChip(v, cur) + '<i class="fab-spot" aria-hidden="true"></i></div>' +
      (me ? bigRow(v, me, { tv: false, canPick }) : '') +
      '<div class="pk-act">' + actions(v) + '</div></section>';
  }
  const timeoutLabel = p => p ? 'Hết giờ: ' + esc(p.name) + (p.nums.length || p.mods.length ? ' dừng' : ' rút') : '';
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clock = lab => v.ms != null && v.msTotal ? A.tbar(end, v.msTotal, lab) : '';
    const ring = () => v.ms != null && v.msTotal ? A.ring(end, v.msTotal) : '';
    const wait = (t, lab) => '<div class="pk-turn">' + (lab ? clock(lab) : '') + '<div class="pk-btns cols1"><div class="pk-wait-row bl-wait">' + t + '</div></div></div>';
    const st = v.stage;
    if (st === 'turn' && v.cur === v.me) {
      const empty = !me.nums.length && !me.mods.length;
      return '<div class="pk-turn"><div class="pk-btns cols2">' +
        '<button class="btn bl-stay' + (empty ? '' : ' timed') + '" data-act="bl-stay"' + (empty ? ' disabled' : '') + '>' + (empty ? '' : ring()) + img('pouch', 'bl-bic') + 'Dừng</button>' +
        '<button class="btn bl-hit' + (empty ? ' timed' : '') + '" data-act="bl-hit">' + (empty ? ring() : '') + '<span class="bl-bic bk">' + back() + '</span>Rút</button></div></div>';
    }
    if (st === 'aim' && v.aim && v.aim.by === v.me) {
      const k = v.aim.card.k, t = bl.tgt;
      return '<div class="pk-turn"><div class="pk-btns cols1"><button class="btn timed bl-aimgo k' + k + '" data-act="bl-aim"' + (t ? '' : ' disabled') + '>' + ring() + '<span class="bl-bic ac">' + face(v.aim.card) + '</span>' + ACTS[k] + (t ? ' ' + (t === v.me ? 'mình' : esc(t)) : '') + '</button></div></div>';
    }
    if (st === 'round') {
      if (v.allReady) return wait('<span>✓ Đủ cả bàn · chia vòng mới</span>');
      if (!me.ready) return '<div class="pk-turn"><div class="pk-btns cols1"><button class="btn timed bl-next" data-act="bl-ready">' + ring() + 'Vòng sau</button></div></div>';
      const left = v.players.filter(p => !p.ready && !p.gone).map(p => p.name);
      return wait('<span>✓ Chờ ' + (left.length > 2 ? left.length + ' người' : left.map(esc).join(', ')) + '</span>', 'Vòng sau tự bắt đầu sau');
    }
    // the mid band already says whose move it is: the wait slot says what it means for you (the row as drawn: nothing spoils a card still in the air)
    const mp = pres(v, me), out = mp.st !== 'in';
    if (st === 'turn') return wait('<span>' + (out ? 'Chờ vòng sau' : 'Chờ lượt bạn') + '</span>', timeoutLabel(pOf(v, v.cur)));
    if (st === 'aim' && v.aim) return wait('<span>' + (v.aim.targets.indexOf(v.me) >= 0 ? 'Có thể là bạn…' : 'Chờ chút') + '</span>', 'Hết giờ: tự chọn');
    if (v.forced.some(f => f.who === v.me)) return wait('<span>🌀 Bài tự lật, không cần bấm</span>');
    return wait('<span>' + (out ? 'Chờ vòng sau' : 'Chờ lượt bạn') + '</span>');
  }
  /* ---------- rules ---------- */
  function phoneModal(v) {
    if (bl.guide) return '<div class="modal-bg" data-act="bl-guide"><div class="modal bl-modal"><div class="bl-mscroll"><h3>🃏 Bảy Lá</h3>' + rules(v) + '</div><button class="btn ghost bl-close" data-act="bl-guide">Đóng</button></div></div>';
    return '';
  }
  const ex = list => '<div class="bl-rex">' + list.map(c => c.bust ? '<span class="bl-card bust">' + bustFace(c) + '</span>' : '<span class="bl-card k' + c.k + '">' + face(c) + '</span>').join('') + '</div>';
  function rules(v) {
    const goal = (v && v.goal) || 200;
    const N = v => ({ k: 'n', v });
    return '<div class="pk-rules bl-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="">' +
      '<p><b>Bảy Lá</b>. 2–12 người. Tới lượt thì <b>Rút</b> một lá, hoặc <b>Dừng</b> để cất điểm vòng này vào túi.</p>' +
      '<p><b class="bl-bad">Cháy:</b> rút trúng số mình đã có là mất trắng vòng đó (0 điểm).</p>' + ex([N(5), N(9), N(2), { k: 'n', v: 9, bust: 1 }]) +
      '<p><b class="bl-gold">Bảy Lá:</b> đủ 7 số khác nhau là vòng kết thúc ngay, bạn được thêm <b>+15</b>.</p>' +
      '<p>Bộ bài có một lá 0, một lá 1, hai lá 2… mười hai lá 12: số càng to càng dễ trùng. Ô <b>🔥 %</b> giữa bàn là khả năng lá tới làm người đang rút cháy.</p>' +
      '<p><b>Điểm</b> = cộng các số, có <b>×2</b> thì nhân đôi, rồi cộng Xu.</p>' + ex([{ k: 'x' }, { k: 'p', v: 4 }, { k: 'p', v: 10 }]) +
      '<p><b>Lá đặc biệt</b> (người rút được chọn ai nhận):</p>' + ex([{ k: 'f' }, { k: 't' }, { k: 's' }]) +
      '<p><b>Đóng Băng</b>: người đó cất điểm ngay và nghỉ vòng này. <b>Lật Ba</b>: người đó phải lật liền 3 lá. <b>Phao Cứu</b>: giữ lại, cứu bạn khỏi một lần trùng số (mỗi người giữ một cái).</p>' +
      '<p><b>Thắng:</b> hết vòng mà có người đạt ít nhất ' + goal + ' điểm thì ai nhiều điểm nhất thắng. Nếu đồng hạng nhất, cả bàn chơi thêm một vòng.</p></div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    armLand(v, () => { if (bl.rerender) bl.rerender(); });
    if (v.phase === 'over') return '<main class="bl-tv over"><div class="bl-tvbg"></div>' + endHTML(v, true) + '</main>';
    // the layout inside the felt's painted rim (.bl-tvin keeps clear of the rim and the corner lotuses): up to 3 players a row
    // each with the name above the cards; 4–6 a row each with the name beside them (height is what runs out); 7–12 two
    // columns with a slim head above. The rows split the box evenly and each card is sized in CSS from its own row's box
    // (container units), so nothing can spill over the rim whatever the screen.
    const n = v.players.length, cols = n <= 6 ? 1 : 2, rows = Math.ceil(n / cols), inl = n >= 4 && n <= 6;
    const side = cols === 1 ? 21 : 17;
    const cur = v.stage === 'turn' ? pOf(v, v.cur) : null;
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const lab = { turn: timeoutLabel(cur), aim: 'Hết giờ: tự chọn', round: v.allReady ? '' : 'Vòng sau tự bắt đầu sau' }[v.stage];
    // the odds and the clock keep their slots when empty, so the side column never jumps
    const clock = '<div class="bl-tclock">' + (lab && v.ms != null && v.msTotal ? K().tbar(end, v.msTotal, lab) : '') + '</div>';
    return '<main class="bl-tv st-' + v.stage + ' c' + cols + '"><div class="bl-tvbg"></div><div class="bl-tvin" style="--side:' + side + 'vw">' +
      '<div class="bl-tvrows c' + cols + (inl ? ' il' : ' stk') + '" style="--rows:' + rows + '">' + v.players.map(p => bigRow(v, p, { tv: true, canPick: false })).join('') + '</div>' +
      '<aside class="bl-side"><div class="bl-stabs"><span>Vòng <b>' + v.round + '</b></span><span>🎯 <b>' + v.goal + '</b></span></div>' +
      '<div class="bl-sdeck">' + deckHTML(v, cur) + aimCard(v) + '</div><p class="bl-ssay">' + say(v, true) + '</p><div class="bl-srisk">' + (cur ? riskChip(v, cur, true) : '') + '</div>' + clock +
      // the leaders only when the rows are too many to scan (up to 6 the rows already say it)
      (n >= 7 ? '<ol class="bl-slead">' + v.players.slice().sort((a, b) => b.total - a.total).slice(0, 5).map(p => '<li>' + K().av(p.name, 'sm') + '<span>' + esc(p.name) + '</span><b>' + p.total + '</b></li>').join('') + '</ol>' : '') + '</aside></div></main>';
  }

  /* ---------- the end: the last round, then the totals climbing to the goal, last place first, then the stamp ---------- */
  const END = { gain: 500, bars: 1500, step: 450, grow: 900 };
  function story(v) {
    const S = v.stats || {}, names = v.players.map(p => p.name), hl = [];
    const top = (key, min) => { const best = Math.max.apply(null, names.map(n => (S[n] || {})[key] || 0)); if (best < (min || 1)) return null; const l = names.filter(n => (S[n] || {})[key] === best); return l.length <= 3 ? { l, n: best } : null; };
    let best = null; v.hist.forEach(h => names.forEach(n => { if (!best || h.pts[n] > best.pts) best = { n, pts: h.pts[n], round: h.round }; }));
    const sev = top('sevens'), bust = top('busts', 2), sav = top('saves'), fr = top('froze');
    const L = x => x.l.map(esc).join(', '), each = x => x.l.length > 1 ? 'mỗi người ' : '';
    if (best && best.pts) hl.push('<li><span>Vòng đậm nhất</span><b>' + esc(best.n) + '</b><small>' + best.pts + ' điểm ở vòng ' + best.round + '</small></li>');
    if (sev) hl.push('<li class="gold"><span>Bảy Lá</span><b>' + L(sev) + '</b><small>' + each(sev) + sev.n + ' lần đủ bảy số</small></li>');
    if (bust) hl.push('<li class="bad"><span>Vua cháy</span><b>' + L(bust) + '</b><small>' + each(bust) + 'cháy ' + bust.n + ' vòng</small></li>');
    if (sav) hl.push('<li class="blue"><span>Được phao cứu</span><b>' + L(sav) + '</b><small>' + each(sav) + sav.n + ' lần thoát cháy</small></li>');
    if (fr) hl.push('<li class="blue"><span>Tay đóng băng</span><b>' + L(fr) + '</b><small>' + each(fr) + 'đóng băng người khác ' + fr.n + ' lần</small></li>');
    return hl;
  }
  function endHTML(v, tv) {
    const last = v.hist[v.hist.length - 1] || { pts: {}, before: {}, round: v.round };
    const ranked = v.players.slice().sort((a, b) => b.total - a.total || a.seat - b.seat), n = ranked.length;
    const scale = Math.max(v.goal, ranked[0] ? ranked[0].total : 0) * 1.04;
    const el = since(v, v.stageAgo), keep = 'e' + v.game;
    const tW = END.bars + n * END.step + END.grow;
    const d = ms => 'animation-delay:' + Math.round(ms - el) + 'ms';
    const w = v.winner, wp = pOf(v, w);
    const mineWon = w && w === v.me;
    // the story line: how the last round went for the winner
    const wl = w ? last.pts[w] || 0 : 0;
    const line = w ? (last.seven === w ? 'Bảy Lá ở vòng cuối, ' : wl ? '+' + wl + ' ở vòng cuối, ' : '') + 'về đích với ' + wp.total + ' điểm' : 'Chủ phòng kết thúc sớm';
    const head = '<div class="bl-endhead" data-key="' + keep + 'h" data-keep="' + keep + 'h">' +
      '<p class="bl-endround" style="' + d(0) + '">Vòng ' + last.round + ' · vòng cuối</p>' +
      (w ? '<div class="bl-endwin" style="' + d(tW) + '"><span class="bl-endart"><i class="bl-rays"></i>' + img('pouch') + '</span><div><h2>' + (mineWon && !tv ? 'Bạn thắng!' : esc(w) + ' thắng!') + '</h2><p>' + line + '</p></div></div>' : '<h2 class="bl-endwin" style="' + d(0) + '">Ván kết thúc</h2>') + '</div>';
    // reveal order: last place first
    const rows = ranked.map((p, i) => {
      const rev = n - 1 - i, t = END.bars + rev * END.step, gain = last.pts[p.name] || 0, before = last.before[p.name] || 0;
      const segs = v.hist.map(h => { const x = h.pts[p.name] || 0; return x ? '<i class="' + (h === last ? 'last' : '') + '" style="flex:' + x + '"></i>' : (h.busts.indexOf(p.name) >= 0 ? '<i class="z"></i>' : ''); }).join('');
      const k = keep + 'r' + p.name;
      return '<li class="bl-er' + (p.name === w ? ' win' : '') + (p.name === v.me ? ' me' : '') + '" data-key="' + esc(k) + '" data-keep="' + esc(k) + '" style="--t:' + Math.round(t - el) + 'ms;--tw:' + Math.round(tW - el) + 'ms">' +
        '<b class="bl-erk">' + p.place + '</b>' + K().av(p.name, tv ? 'md' : 'sm') + '<span class="bl-ern"><span>' + esc(p.name) + '</span><em class="bl-ergain' + (gain ? '' : ' zero') + '" style="' + d(END.gain + i * 60) + '">' + (gain ? '+' + gain : last.busts.indexOf(p.name) >= 0 ? 'cháy' : '+0') + '</em></span>' +
        '<span class="bl-erbar"><i class="bl-ergoal" style="left:' + (100 * v.goal / scale).toFixed(1) + '%"></i><span class="bl-erfill" style="width:' + (100 * p.total / scale).toFixed(1) + '%;--s0:' + (p.total ? (before / p.total).toFixed(3) : 1) + '">' + segs + '</span></span>' +
        '<b class="bl-ertot" style="--from:' + before + ';--to:' + p.total + '"></b>' + (p.name === w ? '<em class="bl-stamp">Về đích</em>' : '') + '</li>';
    }).join('');
    const hl = story(v), hlMax = tv ? (n > 8 ? 2 : 4) : n <= 4 ? 4 : n <= 7 ? 3 : n <= 8 ? 2 : 1;
    const body = '<ol class="bl-race n' + n + '">' + rows + '</ol>' + (hl.length && hlMax ? '<ul class="bl-hl" data-key="' + keep + 'hl" data-keep="' + keep + 'hl" style="' + d(tW + 400) + '">' + hl.slice(0, hlMax).join('') + '</ul>' : '');
    const wrap = '<div class="bl-end' + (tv ? ' tv' : '') + ' n' + n + (hl.length && hlMax ? '' : ' nohl') + (el > tW + 1500 ? ' calm' : '') + '">';
    return wrap + head + body + '</div>';
  }

  /* ---------- moments ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  const rowEl = (name, tv) => document.querySelector((tv ? '.bl-tv' : '.pk-ph.bl') + ' [data-row="' + cssq(name) + '"]');
  const deckEl = tv => document.querySelector((tv ? '.bl-tv' : '.pk-ph.bl') + ' .bl-deck');
  function landEl(name, c, tv) {
    const r = rowEl(name, tv); if (!r) return null;
    if (c && (c.k === 'n')) return r.querySelector('.bl-land') || r;
    return r.querySelector('.bl-xland, .bl-cx') || r;
  }
  // a card flies: from the deck it rises, turns over big in the middle of the table, then lands in its row
  function fly(c, fromEl, toEl, o) {
    if (!fromEl || !toEl || typeof document === 'undefined') return;
    const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect(); if (!a.width || !b.height) return;
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const W = o.w, H = W * 480 / 352;
    const d = document.createElement('div'); d.className = 'bl-fly' + (o.tv ? ' tv' : '');
    d.style.width = W + 'px'; d.style.height = H + 'px';
    d.innerHTML = '<div class="bl-flyin' + (o.faceUp ? ' up' : '') + '"><span class="bl-fs back">' + back() + '</span><span class="bl-fs front">' + face(c) + '</span></div>';
    document.body.appendChild(d);
    const cx = r => r.left + r.width / 2 - W / 2, cy = r => r.top + r.height / 2 - H / 2;
    const s1 = Math.max(0.3, Math.min(1, (b.height || H) / H)), s0 = Math.max(0.3, a.height / H);
    const T = (x, y, s) => 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
    let k;
    if (o.mid && !calm) {
      const m = o.mid.getBoundingClientRect(), mx = m.left + m.width / 2 - W / 2, my = m.top + m.height / 2 - H / 2;
      // eased per leg (not over the whole flight), so the hold in the middle really holds
      k = [{ transform: T(cx(a), cy(a), s0), offset: 0, easing: 'cubic-bezier(.2,.8,.3,1)' }, { transform: T(mx, my, o.big || 1.5), offset: 0.45, easing: 'linear' }, { transform: T(mx, my - 4, o.big || 1.5), offset: 0.66, easing: 'cubic-bezier(.5,0,.3,1)' }, { transform: T(cx(b), cy(b), s1), offset: 1 }];
    } else k = [{ transform: T(cx(a), cy(a), s0), easing: 'cubic-bezier(.25,.9,.35,1)' }, { transform: T(cx(b), cy(b), s1) }];
    const an = [d.animate(k, { duration: o.ms, easing: 'linear', fill: 'forwards' })];
    an[0].onfinish = () => d.remove();
    if (!o.faceUp) an.push(d.firstChild.animate([{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(0deg)', offset: o.mid ? 0.42 : 0.6 }, { transform: 'rotateY(0deg)' }], { duration: o.ms, easing: 'ease-out', fill: 'forwards' }));
    // the shots harness can hold a flight at a point (window.__blHold = 0…1) so the big turn-over can be judged
    if (window.__blHold != null) an.forEach(x => { x.pause(); x.currentTime = o.ms * window.__blHold; });
  }
  // the pouch closes over a row: Dừng banks the round
  function pouch(name, pts, tv) {
    const r = rowEl(name, tv); if (!r) return;
    const b = (r.querySelector('.bl-bpts, .bl-st') || r).getBoundingClientRect();
    const d = document.createElement('div'); d.className = 'bl-pouch' + (tv ? ' tv' : '');
    d.innerHTML = img('pouch') + '<b>+' + pts + '</b>';
    d.style.left = (b.left + b.width / 2) + 'px'; d.style.top = (b.top + b.height / 2) + 'px';
    document.body.appendChild(d); setTimeout(() => d.remove(), 1500);
  }
  // a label floats up from the row's +15 slot (the seventh card), or the score on a compact row
  function floatOn(name, text, tv) {
    const r = rowEl(name, tv); if (!r) return;
    const b = (r.querySelector('.bl-slot:last-child') || r.querySelector('.bl-st') || r).getBoundingClientRect();
    const d = document.createElement('div'); d.className = 'bl-float' + (tv ? ' tv' : ''); d.textContent = text;
    d.style.left = (b.left + b.width / 2) + 'px'; d.style.top = b.top + 'px';
    document.body.appendChild(d); setTimeout(() => d.remove(), 1700);
  }
  // a burst on a row (frost, water, smoke)
  function burst(name, kind, tv) {
    const r = rowEl(name, tv); if (!r) return;
    const b = r.getBoundingClientRect();
    const d = document.createElement('div'); d.className = 'bl-burst ' + kind;
    Object.assign(d.style, { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px' });
    document.body.appendChild(d); setTimeout(() => d.remove(), 1300);
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const loud = tv || !quiet;
    const W = () => tv ? Math.round(innerHeight * 0.1) : 56;
    evs.forEach(e => {
      const mine = !tv && e.who === v.me, hear = loud || mine;
      if (e.type === 'round') { bl.tgt = null; if (loud) A.sfx('shuffle', 0.5); }
      else if (e.type === 'turn') { if (!tv && e.who === v.me) { A.sfx('yourturn', 0.7); buzz([50, 30, 50]); } }
      else if (e.type === 'aim') { if (!tv && e.by === v.me) { A.sfx('yourturn', 0.7); buzz([50, 30, 50]); } }
      else if (e.type === 'reshuffle') { if (loud) A.sfx('shuffle', 0.6); }
      else if (e.type === 'flip' && e.card) {
        const ms = e.deal ? LAND.deal : LAND.flip, c = e.card;
        setTimeout(() => fly(c, deckEl(tv), landEl(e.who, c, tv), { ms, w: W(), mid: e.deal ? null : document.querySelector((tv ? '.bl-tv .bl-sdeck' : '.pk-ph.bl .bl-mid')), big: tv ? 2.2 : 1.6, tv }), 0);
        if (hear) A.sfx(e.deal ? 'deal' : 'flip', e.deal ? 0.45 : 0.65);
        at(ms, () => {
          if (e.res === 'num') { if (hear) A.sfx('snap', 0.55); }
          else if (e.res === 'mod') { if (hear) A.sfx(c.k === 'x' ? 'wild' : 'coin', 0.7); }
          else if (e.res === 'save') { if (hear) A.sfx('lift', 0.6); }
          else if (e.res === 'action' || e.res === 'held') { if (hear) A.sfx('gong', 0.45); }
          else if (e.res === 'bust') {
            if (hear) { A.sfx('crash', 0.8); A.sfx(mine ? 'megaBoom' : 'explode', mine ? 0.7 : 0.45); }
            burst(e.who, 'smoke', tv);
            if (CT) { CT.slam(document.querySelector((tv ? '.bl-tv' : '.pk-ph.bl') + ' [data-cid="' + c.id + '"]'), 2); if (loud || mine) CT.shake(mine ? 3 : e.lost >= 25 ? 2 : 1, mine); }
            if (mine) buzz([300, 100, 300]);
          }
          else if (e.res === 'saved') { if (hear) { A.sfx('splash', 0.8); A.sfx('saved', 0.6); } burst(e.who, 'water', tv); if (CT && (loud || mine)) CT.shake(1, false); if (mine) buzz([60, 40, 60]); }
          else if (e.res === 'seven') {
            if (hear) { A.sfx('rocket', 0.6); at(500, () => { A.sfx('crackers', 0.7); A.sfx('win', 0.7); }); }
            if (PK() && (loud || mine)) PK().splash('win', { title: 'BẢY LÁ!', sub: '', size: 'big', img: ART + 'fx-seven.webp' + AV, tv });
            floatOn(e.who, '+15', tv);
            if (CT && (loud || mine)) { CT.confetti(tv ? 120 : 80); CT.shake(2, false); }
            buzz([80, 40, 80, 40, 200]);
          }
        });
      }
      else if (e.type === 'stay') { if (hear) { A.sfx('chips', 0.6); at(300, () => A.sfx('coin', 0.6)); } at(80, () => pouch(e.who, e.pts, tv)); }
      else if (e.type === 'freeze' || e.type === 'three' || e.type === 'give') {
        const onMe = !tv && e.who === v.me;
        const from = rowEl(e.by, tv) || deckEl(tv);
        setTimeout(() => fly(e.card, from, rowEl(e.who, tv), { ms: LAND.freeze, w: W(), faceUp: true, tv }), 0);
        if (loud || onMe) A.sfx(e.type === 'give' ? 'give' : 'flick', 0.5);
        at(LAND.freeze, () => {
          if (e.type === 'freeze') { if (loud || onMe) { A.sfx('peek', 0.7); A.sfx('thump', 0.6); } burst(e.who, 'frost', tv); if (CT && (loud || onMe)) CT.shake(onMe ? 2 : 1, onMe); if (onMe) buzz([200, 60, 120]); }
          else if (e.type === 'three') { if (loud || onMe) A.sfx('targeted', 0.7); burst(e.who, 'wind', tv); if (CT && (loud || onMe)) CT.shake(2, onMe); if (onMe) buzz([200, 80, 200]); }
          else { if (loud || onMe) A.sfx('saved', 0.5); burst(e.who, 'water', tv); }
        });
      }
      else if (e.type === 'roundEnd') { if (loud) { A.sfx('chipsWin', 0.6); } }
      else if (e.type === 'gameover') {
        const n = v.players.length, base = tv ? '.bl-tv' : '.pk-ph.bl', won = e.winner === v.me;
        if (loud) at(END.gain, () => A.sfx('coin', 0.6));
        for (let i = 0; i < n; i++) at(END.bars + i * END.step, () => { if (loud) A.sfx('chip', 0.5); });
        const tW = END.bars + n * END.step + END.grow;
        at(tW, () => { if (loud || won) { A.sfx('thump', 0.8); A.sfx('win', 0.8); } if (CT) { CT.slam(document.querySelector(base + ' .bl-er.win .bl-stamp'), 3); if (tv || won || !quiet) CT.confetti(110); } });
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'bl-guide') { bl.guide = !bl.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'bl-hit') { K().sfx('lift', 0.4); ctx.send({ type: 'hit' }); return; }
    if (a === 'bl-stay') { ctx.send({ type: 'stay' }); return; }
    if (a === 'bl-ready') { K().sfx('chip', 0.5); ctx.send({ type: 'ready' }); return; }
    if (a === 'bl-tgt') { bl.tgt = bl.tgt === el.dataset.n ? null : el.dataset.n; K().sfx('tick', 0.5); ctx.render(); return; }
    if (a === 'bl-aim') { if (!bl.tgt) return; const t = bl.tgt; bl.tgt = null; ctx.send({ type: 'aim', who: t }); }
  }
  function lobbyOptsHTML(v, attr) {
    const o = v.blOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o);
    return '<div class="pk-opts">' + R('goal', 'Về đích', [[100, '100'], [150, '150'], [200, '200']]) + R('turnSec', 'Mỗi lượt', [[0, 'Tắt'], [10, '10s'], [15, '15s'], [20, '20s']]) + '</div>';
  }
  // recording (test/record.mjs): Nam's own moves go through the buttons, at a human pace
  function recTap(m) {
    if (m.type === 'aim') { const r = document.querySelector('[data-act="bl-tgt"][data-n="' + cssq(m.who) + '"]'); if (!r) return false; r.click(); setTimeout(() => { const b = document.querySelector('[data-act="bl-aim"]'); if (b) b.click(); }, 700); return true; }
    const b = document.querySelector('[data-act="bl-' + (m.type === 'ready' ? 'ready' : m.type) + '"]'); if (!b) return false; b.click(); return true;
  }
  const recGapFor = (S, m) => ({ hit: 1500, stay: 1500, aim: 1800, ready: 2600 })[m.type] || 1400;

  window.BayLaUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules, recTap, recGapFor, recGap: 1300,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { bl.rerender = rerender; const L0 = bl.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); bl.seen = evs.length ? evs[evs.length - 1].seq : L0; }
  };
})();
