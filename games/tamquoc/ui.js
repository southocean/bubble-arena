/* Tam Quốc: the phone and the big screen. Vietnamese only (NAM-NGU §1b). Built on Giang Hồ's proven table.
   Phone: my general, máu (jade hearts) and role card (hold it to peek) on top; the table as a ring of seats (me at the
   bottom, the next player on my right), each with the general's portrait, máu, cards in hand (a card back + the count),
   gear (mini card faces: the weapon with its range, horses ±1, Giáp), a Sấm Sét sitting in front of its player, and the
   distance from me (the only round badge); the pile in the middle; my hand as one row of cards.
   Tap a card, the seats it can hit light up; tap a seat to aim (the hint names its general and skill), then the bar confirms.
   When I am attacked, the answer (Né / Chịu đòn) is the bar with a short clock. Every card travels.
   Skills fire with a golden swirl and the skill's name on the seat; kills, role reveals and the lightning get the big show.
   Big screen: the same ring, big, with each general's name and skill under the seat; the clock on top; a log ribbon.
   The shell routes data-act="tq-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const CT = () => window.CardTable;
  const G = () => window.TamQuoc;
  const ART = 'art/tamquoc/', AV = '?v=1';
  const SWIRL = ['quanvu', 'trieuvan', 'luubi', 'huchu'];
  const tq = { swq: {}, inc: {}, incD: {}, incIds: [], incT: 0, sel: null, tgt: null, what: null, look: null, drop: [], guide: false, peek: false, seen: 0, pre: 0, born: {}, hold: {}, render: null, rerender: null, from: null, held: {}, brk: {}, cap: {}, endFit: {}, blind: {}, blindN: {} };
  // one redraw for either screen (the TV's own re-render comes from app.js through tvEvents)
  const redraw = tv => { if (tv) { if (tq.rerender) tq.rerender(); } else if (tq.render) tq.render(); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  // cards still flying (a draw, the +3 reward, a steal): the hand and the counts leave them out until each one lands
  const side = tv => (tv ? 't' : 'p');
  const incN = (tv, n) => (tq.inc[side(tv) + ':' + n] || 0);
  const incDeck = tv => (tq.incD[side(tv)] || 0);
  function incAdd(v, name, n, tv, fromDeck) {
    if (!n) return;
    const k = side(tv) + ':' + name; tq.inc[k] = (tq.inc[k] || 0) + n;
    if (fromDeck) tq.incD[side(tv)] = incDeck(tv) + n;
    if (!tv && name === v.me && v.hand) { const free = v.hand.filter(c => tq.incIds.indexOf(c.id) < 0).slice(-n); tq.incIds = tq.incIds.concat(free.map(c => c.id)); }
    tq.incT = Date.now() + 9000;
  }
  function incLand(tv, name, fromDeck, me) {
    const k = side(tv) + ':' + name;
    if (tq.inc[k] > 0) tq.inc[k]--;
    if (fromDeck && incDeck(tv) > 0) tq.incD[side(tv)]--;
    if (!tv && name === me && tq.incIds.length) tq.incIds.shift();
    redraw(tv);
  }
  const incCheck = () => { if (tq.incT && Date.now() > tq.incT) { tq.inc = {}; tq.incD = {}; tq.incIds = []; tq.incT = 0; } };
  const miss = () => (window.__tqMiss = window.__tqMiss || {});
  // a painted picture with its fallback underneath (the art drops in later without moving anything); no file: the fallback only
  function pic(file, emo, cls) {
    const src = file ? ART + file + '.webp' + AV : null;
    return '<span class="tq-pic ' + (cls || '') + '"><i class="tq-emo" aria-hidden="true">' + emo + '</i>' +
      (!src || (miss()[src] || 0) >= 2 ? '' : '<img src="' + src + '" alt="" draggable="false" onerror="TamQuocUI._miss(this)">') + '</span>';
  }
  const fcls = t => (t === 'lienno' ? ' lnn' : ''); // Liên Nỏ: the weapon art mirrored and tinted (its own crossbow look)
  const bicon = t => '<span class="tq-bi">' + pic(cardFile(t), CARD_EMO[t], 'face' + fcls(t)) + '</span>'; // a painted card face as a button icon
  const back = cls => pic('card-back', '', 'back ' + (cls || '')); // the fallback is the painted red back itself
  const HERO_FILE = { quanvu: 'quan', trieuvan: 'trieu', giacat: 'quansu', taothao: 'baochua', truongphi: 'ho', tonthuong: 'cung', luubi: 'songkiem', huchu: 'chuy' };
  const nb = t => String(t).replace(/ (\S+)$/, ' $1'); // the last two words stay together
  const ROLE_EMO = { mc: '👑', hp: '🛡️', pd: '🔥', md: '🎭' };
  const ROLE_FILE = { mc: 'lord', hp: 'loyal', pd: 'rebel', md: 'spy' };
  const ROLE_GOAL = { mc: 'Sống sót, diệt hết Phản Tặc và Nội Gián.', hp: 'Bảo vệ Chúa Công, diệt hết Phản Tặc và Nội Gián.', pd: 'Hạ Chúa Công.', md: 'Đứng cuối cùng: hạ mọi người, Chúa Công sau chót.' };
  const CARD_EMO = { sat: '⚔️', ne: '💨', dao: '🍑', ruou: '🍶', muaten: '🏹', samset: '⚡', trom: '🤏', pha: '💥', quyetdau: '🤺',
    lienno: '🎯', cung: '🏹', giap: '🦺' };
  const CARD_FILE = { sat: 'card-sat', ne: 'card-ne', dao: 'card-dao', ruou: 'card-ruou', muaten: 'card-barbarians', samset: 'card-lightning', quyetdau: 'card-duel',
    lienno: 'card-weapon', cung: 'card-weapon', giap: 'card-armor' };
  const KIND = t => (['sat', 'muaten', 'quyetdau', 'samset'].indexOf(t) >= 0 ? 'atk' : ['ne', 'dao', 'ruou'].indexOf(t) >= 0 ? 'def' : ['trom', 'pha'].indexOf(t) >= 0 ? 'trick' : 'gear');
  const SLOTS = ['w', 'giap'];
  const cardFile = t => CARD_FILE[t] || null;
  const cname = t => G().CARDS[t].name;
  const heroOf = id => (id && G().HEROES[id]) || G().PLAIN;
  const heroPic = (id, cls) => id ? pic('general-' + HERO_FILE[id], '🎎', 'hero ' + (cls || '')) : '<span class="tq-pic hero none ' + (cls || '') + '"><i class="tq-emo">🎎</i></span>';
  const rolePic = (r, cls) => pic('role-' + ROLE_FILE[r], ROLE_EMO[r], 'role ' + (cls || ''));
  const roleChip = r => r ? '<em class="tq-rc r-' + r + '">' + G().ROLE[r] + '</em>' : '';
  // máu: a row of jade hearts (hp.webp, drawn by the CSS); a lost one is the same heart greyed
  const hearts = (hp, max) => '<span class="tq-hearts" aria-label="' + hp + ' trên ' + max + ' máu">' + Array.from({ length: max }, (_, i) => '<i class="' + (i < hp ? 'on' : 'off') + '"></i>').join('') + '</span>';
  const seatOf = (v, n) => (v.seatsV || []).find(x => x.name === n) || null;
  const who = (v, n) => (n === v.me ? 'Bạn' : esc(n));
  const whoL = (v, n) => (n === v.me ? 'bạn' : esc(n));
  const face = (v, n, cls) => { const x = seatOf(v, n); return x && x.hero ? heroPic(x.hero, cls) : '<span class="tq-pic hero none ' + (cls || '') + '">' + K().av(n) + '</span>'; };
  const heroLine = (v, n) => { const x = seatOf(v, n), h = heroOf(x && x.hero); return esc(h.name) + ': ' + esc(h.short); };

  /* ---------- a card ---------- */
  function card(t, o) {
    o = o || {};
    const c = G().CARDS[t], tag = o.act ? 'button' : 'span';
    const pill = t === 'lienno' ? '<b class="tq-rng inf" title="Sát không giới hạn">∞</b>' : c.range ? '<b class="tq-rng">' + c.range + '</b>' : '';
    return '<' + tag + ' class="tq-card k-' + KIND(t) + ' t-' + t + (o.cls ? ' ' + o.cls : '') + '"' + (o.act ? ' data-act="' + o.act + '" data-id="' + o.id + '"' : '') + (o.key ? ' data-key="' + o.key + '"' : '') + (o.style ? ' style="' + o.style + '"' : '') + '>' +
      pic(cardFile(t), CARD_EMO[t], 'face' + fcls(t)) + pill + '<b class="tq-cn">' + esc(c.name) + '</b>' + (o.mark || '') + '</' + tag + '>';
  }
  // gear in front of a seat: mini card faces; the weapon carries its range big (Liên Nỏ: ∞, Sát without limit), Giáp a shield;
  // a Sấm Sét waiting in front of its player sits last, crackling
  const eqIcons = (eq, name, tv, judge) => {
    const b = name && tq.brk[side(tv) + ':' + name], ghost = b && b.until > Date.now() ? b : null;
    return SLOTS.filter(k => eq[k] || (ghost && ghost.slot === k)).map(k => { const t = eq[k] || ghost.t, gone = !eq[k];
      return '<span class="tq-eq k-' + k + (gone ? ' tq-brk' : '') + '" data-k="' + k + '" data-key="e' + k + t + (gone ? 'x' : '') + '" title="' + esc(cname(t)) + '">' + pic(cardFile(t), CARD_EMO[t], 'eqi' + fcls(t)) +
        (k === 'giap' ? '' : t === 'lienno' ? '<b class="inf">∞</b>' : '<b>' + G().CARDS[t].range + '</b>') + (gone ? '<i class="tq-crack" aria-hidden="true"></i>' : '') + '</span>'; }).join('') +
      (judge ? '<span class="tq-eq k-judge" data-k="judge" data-key="j' + judge + '" title="Sấm Sét">' + pic('card-lightning', '⚡', 'eqi') + '</span>' : '');
  };
  const handCount = n => '<span class="tq-cnt" title="Lá trên tay"><i class="tq-cb"></i><b>' + n + '</b></span>';

  /* ---------- what the selected card can do ---------- */
  function targets(v, t) {
    const me = seatOf(v, v.me), out = [];
    if (!me || !t) return out;
    v.seatsV.forEach(x => {
      if (!x.alive || x.name === v.me) return;
      const n = x.cards + SLOTS.filter(k => x.eq[k]).length;
      if (t === 'sat' && v.canSat && x.inRange) out.push(x.name);
      else if (t === 'trom' && x.near && n) out.push(x.name);
      else if (t === 'pha' && n) out.push(x.name);
      else if (t === 'quyetdau') out.push(x.name);
      else if (t === 'dao' && v.myHero === 'luubi' && x.hp < x.max) out.push(x.name);
    });
    return out;
  }
  function playable(v, c) {
    const me = seatOf(v, v.me), t = c.t, def = G().CARDS[t];
    if (!me || !v.myTurn || v.sub !== 'play') return false;
    if (t === 'ne') return false;
    if (t === 'dao') return me.hp < me.max || targets(v, 'dao').length > 0;
    if (t === 'ruou') return !v.drank;
    if (t === 'samset') return !me.judge;
    if (def.eq && def.eq !== 'w') return !me.eq[def.eq];
    if (def.aim) return targets(v, t).length > 0;
    return true;
  }
  const needsTarget = (v, t) => !!G().CARDS[t].aim || (t === 'dao' && v.myHero === 'luubi' && seatOf(v, v.me).hp >= seatOf(v, v.me).max);
  const selCard = v => (tq.sel != null ? v.hand.find(c => c.id === tq.sel) || null : null);
  const canGuess = (v, x) => v.inGame && !v.myAlive && v.stage === 'play' && v.phase === 'play' && x.alive && x.name !== v.me && x.name !== v.mc;

  /* ---------- the ring ---------- */
  const shortScr = () => (typeof window !== 'undefined' ? window.innerHeight || 800 : 800) < 700;
  const guessing = v => !!(v.inGame && !v.myAlive && v.phase === 'play' && v.stage === 'play');
  // short seats (portrait, name, one row of hearts and gear; the count on the portrait) when the full ones would not fit
  function cmpOf(v, tv) { const n = v.order.length; return !tv && v.stage === 'play' && (n >= 7 || shortScr() || (n >= 6 && guessing(v))); }
  const TV5 = [90, 15, -62, -118, 165]; // the big screen at 5: the top pair closer together, clear of the side seats
  function seatPos(v, i, tv, pick) {
    const n = v.order.length, mi = Math.max(0, v.order.indexOf(v.me)), k = (i - (tv ? 0 : mi) + n) % n;
    const a = (tv && n === 5 ? TV5[k] : 90 + (tv && n === 4 ? 45 : 0) - k * 360 / n) * Math.PI / 180, rx = tv ? (n >= 7 ? 40 : n === 4 ? 46 : 41) : n >= 7 ? 35 : 36, ry = tv ? (n === 4 ? 40 : n === 5 ? 34 : 35) : pick ? 32 : n === 4 ? 33.5 : 35;
    const lift = !tv && !pick && k === 0 && shortScr() ? 3.2 : 0; // the short felt: my seat clear of its bottom edge
    return { x: 50 + rx * Math.cos(a), y: 50 + ry * Math.sin(a) - lift };
  }
  function seatHTML(v, x, i, tv, aim, pick) {
    const p = seatPos(v, i, tv, pick), pd = v.pend, me = x.name === v.me;
    const waiting = pd && pd.wait.indexOf(x.name) >= 0, turn = v.stage === 'play' && v.phase === 'play' && v.turn === x.name;
    const can = !tv && aim.indexOf(x.name) >= 0, guess = !tv && canGuess(v, x);
    const tap = !tv && v.stage === 'play' && v.phase === 'play' && !me && (x.alive || can);
    const cls = 'tq-seat' + (x.alive ? '' : ' dead') + (me ? ' me' : '') + (turn ? ' turn' : '') + (waiting ? ' wait' : '') + (can ? ' aim' : '') + (tq.tgt === x.name && !tv ? ' tgt' : '') +
      (guess ? ' gs' : '') + (!tv && tq.look === x.name ? ' look' : '') + (v.stage === 'pick' && x.picked ? ' picked' : '');
    // the distance only while aiming (or on the seat I tapped): the rest of the time it is noise
    const dist = !tv && x.dist != null && (aim.length || tq.look === x.name) ? '<b class="tq-dist' + (x.inRange ? ' in' : '') + '" title="Cách ' + x.dist + '">' + x.dist + '</b>' : '';
    // the role tag (square, never round): Chúa Công always; the rest once they fall (or on the big screen at the end)
    const role = x.role && x.alive && (tv || !me) && v.stage === 'play' ? '<i class="tq-srole r-' + x.role + '" title="' + G().ROLE[x.role] + '">' + ROLE_EMO[x.role] + '</i>' : '';
    const res = pd && pd.res && pd.res[x.name] ? '<i class="tq-ans ' + pd.res[x.name] + '">' + (pd.res[x.name] === 'ok' ? '💨' : '💔') + '</i>' : ''; // the number itself plays once, on the seat
    const wine = x.wine && x.alive ? '<i class="tq-wine" title="Đã uống Rượu">' + pic('card-ruou', '🍶', 'wn') + '</i>' : '';
    const gs = !tv && v.myGuess && v.myGuess[x.name] && x.alive ? '<em class="tq-gtag tq-gin r-' + v.myGuess[x.name] + '">' + G().ROLE[v.myGuess[x.name]] + '?</em>' : guess ? '<em class="tq-gtag tq-gin none">Đoán?</em>' : ''; // on the portrait (inside the seat)
    const pk = tv && v.stage === 'pick' && x.picked ? '<i class="tq-pk">✓ đã chọn</i>' : '';
    const name = me ? 'Bạn' : esc(x.name), compact = cmpOf(v, tv), hts = !tv && me ? '' : hearts(x.hp, x.max); // my máu is in my strip on top
    // small tables: the general's name under the player's (the big screen has the full line)
    const gen = !tv && !me && x.alive && v.stage === 'play' && v.order.length <= 6 ? '<span class="tq-sgen">' + esc(heroOf(x.hero).name) + '</span>' : '';
    const cnt = Math.max(0, x.cards - incN(tv, x.name));
    let body;
    if (v.stage === 'pick') body = '<span class="tq-sname">' + name + '</span>' + pk;
    else if (!x.alive) body = '<span class="tq-sname">' + name + '</span><span class="tq-smeta gone">' + (me && !tv ? '' : roleChip(x.role)) + '</span><span class="tq-sdied">💀 lượt ' + (x.diedAt || '?') + '</span>';
    // 7–8 on the phone: the card count rides on the portrait, the hearts and the gear share one row (the seats stay short)
    else if (compact) { const row = me ? '' : hts + eqIcons(x.eq, x.name, tv, x.judge); body = '<span class="tq-sname">' + name + '</span>' + gen + (row ? '<span class="tq-srow">' + row + '</span>' : ''); }
    else body = '<span class="tq-sname">' + name + '</span>' + gen + hts + ('<span class="tq-smeta">' + handCount(cnt) + eqIcons(x.eq, x.name, tv, x.judge) + '</span>') +
      (tv ? '<span class="tq-shero"><b>' + esc(heroOf(x.hero).name) + '</b><span class="tq-ssk">' + esc(nb(heroOf(x.hero).short)) + '</span></span>' : ''); // the skill on its own line
    const port = v.stage === 'pick' && (!tv || !x.picked) ? '<span class="tq-pic hero none' + (x.picked ? ' ok' : '') + '"><i class="tq-emo">' + (x.picked ? '✓' : '?') + '</i></span>' : face(v, x.name);
    return '<div class="' + cls + '" data-n="' + esc(x.name) + '" style="left:' + p.x.toFixed(2) + '%;top:' + p.y.toFixed(2) + '%"' + (tap || guess ? ' data-act="tq-seat" data-name="' + esc(x.name) + '" role="button"' : '') + '>' +
      '<span class="tq-sport">' + port + role + dist + res + wine + (compact && x.alive && v.stage === 'play' ? '<b class="tq-ccnt" title="Lá trên tay">' + cnt + '</b>' + (me && !tv ? '<span class="tq-meq">' + eqIcons(x.eq, x.name, tv, x.judge) + '</span>' : '') : '') + (x.alive ? '' : '<i class="tq-x" aria-hidden="true"></i>') + gs + '</span>' +
      body + '</div>';
  }
  // the attack lines of the move being answered: drawn once (keyed by the move), stopping at the portraits' edges
  function lines(v, tv) {
    const pd = v.pend; if (!pd || v.stage !== 'play') return '<svg class="tq-lines" data-key="ln0" aria-hidden="true"></svg>';
    const idx = n => v.order.indexOf(n), W = tv ? 1530 : 370, H = tv ? 680 : 400, R = tv ? 80 : 30;
    const dy = tv ? (v.order.length >= 6 ? 0 : -10) : -5.5, at = i => { const p = seatPos(v, i, tv); return { x: p.x, y: p.y + dy }; };
    const from = at(idx(pd.kind === 'duel' ? pd.a : pd.from));
    const tos = pd.kind === 'duel' ? [pd.b] : pd.all;
    const cut = (a, b) => { const dx = (b.x - a.x) * W / 100, dy = (b.y - a.y) * H / 100, L = Math.hypot(dx, dy) || 1, f = Math.min(0.4, R / L); return { x1: a.x + (b.x - a.x) * f, y1: a.y + (b.y - a.y) * f, x2: b.x - (b.x - a.x) * f, y2: b.y - (b.y - a.y) * f }; };
    return '<svg class="tq-lines k-' + pd.kind + '" viewBox="0 0 100 100" preserveAspectRatio="none" data-key="ln' + pd.id + '" aria-hidden="true">' +
      tos.map(n => { const c = cut(from, at(idx(n))); return '<line x1="' + c.x1.toFixed(1) + '" y1="' + c.y1.toFixed(1) + '" x2="' + c.x2.toFixed(1) + '" y2="' + c.y2.toFixed(1) + '" class="' + (!pd.done && (pd.kind === 'duel' || pd.wait.indexOf(n) >= 0) ? 'on' : 'done') + '"/>'; }).join('') + '</svg>';
  }
  /* ---------- the table: a played card lands near its player, on the line to its target; the answers on the line back ---------- */
  const GEO = tv => { const el = document.querySelector(root(tv) + '.tq-ring'), r = el && el.getBoundingClientRect(); return r && r.width > 50 ? { W: Math.round(r.width / 10) * 10, H: Math.round(r.height / 10) * 10 } : tv ? { W: 1530, H: 680 } : { W: 370, H: 400 }; };
  const MID = { x: 50, y: 50 };
  // the phone's table shrinks with the ring (390×650 with both browser bars: the ring is an oval): piles, played cards, clearances
  const scaleOf = (g, tv) => (tv ? 1 : Math.max(0.72, Math.min(1, g.H / 400)));
  function seatPt(v, n, tv) { const p = seatPos(v, Math.max(0, v.order.indexOf(n)), tv), dy = tv ? (v.order.length >= 6 ? 0 : -10) : -5.5; return { x: p.x, y: p.y + dy }; }
  // from a seat toward b, just clear of the seat (its portrait above the point, its name, hearts and gear below), at most halfway
  function toward(a, b, tv, D) {
    const g = GEO(tv), dx = (b.x - a.x) * g.W / 100, dy = (b.y - a.y) * g.H / 100, L = Math.hypot(dx, dy) || 1, ux = Math.abs(dx / L), uy = dy / L;
    const k = tv ? g.H / 680 : scaleOf(g), hx = tv ? g.W * 0.08 + 50 * k : 39 + 20 * k, hy = tv ? (uy > 0 ? 200 : 66) * k + 70 * k : (uy > 0 ? 79 : 27) + 29 * k;
    const d = D != null ? D : Math.min(ux > 0.01 ? hx / ux : 1e9, Math.abs(uy) > 0.01 ? hy / Math.abs(uy) : 1e9), f = Math.min(a === MID ? 0.42 : 0.5, d / L);
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  }
  // a card for everyone sits just above the deck and the discard, leaning toward its player (the gap between the top seats)
  const areaPt = (from, tv, g) => (tv ? toward(MID, from, true, g.W * 0.13) : { x: 50 + (from.x - 50) * 0.3, y: 50 - 62 * scaleOf(g) * 100 / g.H }); // TV: beside the piles (its caption rides above them)
  // the discard pile's centre, in ring percent (where a card for everyone waits)
  function discPt(tv) { const ring_ = q(tv, '.tq-ring'), d = q(tv, '.tq-disc'), r = R(ring_), b = R(d); return r && b && r.width > 50 ? { x: (b.left + b.width / 2 - r.left) * 100 / r.width, y: (b.top + b.height / 2 - r.top) * 100 / r.height } : null; }
  const pendCards = pd => (pd && pd.cardId ? [{ id: pd.cardId, t: pd.card, by: pd.from, atk: true }].concat(pd.ans || []) : []);
  // where each card of a move sits: the attack on its line (a card for everyone beside the middle, on its player's side)
  function spots(p, cards, v, tv) {
    const S = n => seatPt(v, n, tv), seen = {}, g = GEO(tv);
    const out = cards.map(c => {
      let pt;
      let fixed = false;
      if (c.atk) { pt = p.kind === 'sat' ? toward(S(p.from), S(p.all[0]), tv) : p.kind === 'duel' ? toward(S(p.a || p.from), S(p.b || p.all[0]), tv) : discPt(tv); fixed = !!pt && p.kind === 'muaten'; if (!pt) pt = areaPt(S(p.from), tv, g); }
      else pt = p.kind === 'duel' ? toward(S(c.by), S(c.by === (p.a || p.from) ? (p.b || p.all[0]) : (p.a || p.from)), tv) : toward(S(c.by), S(p.from), tv); // a dodge lies on the line back to the attacker
      const k = seen[c.by + (c.atk ? 'a' : '')] = (seen[c.by + (c.atk ? 'a' : '')] || 0) + 1, o = Math.min(k - 1, 5); // a duel's Sát stack up a little
      return { id: c.id, t: c.t, by: c.by, atk: !!c.atk, fixed, x: pt.x + (fixed ? 0 : o * (tv ? 0.7 : 2.2)), y: pt.y - (fixed ? 0 : o * (tv ? 0.9 : 1.6)) };
    });
    // two players close together: the answer is laid onto the attack, a little toward its own player (both stay readable)
    const atk = out[0];
    if (atk && atk.atk && (p.kind === 'sat' || p.kind === 'duel')) {
      const A_ = S(p.kind === 'duel' ? (p.a || p.from) : p.from), B_ = S(p.kind === 'duel' ? (p.b || p.all[0]) : p.all[0]);
      const lx = (B_.x - A_.x) * g.W / 100, ly = (B_.y - A_.y) * g.H / 100, L = Math.hypot(lx, ly) || 1, ux = lx / L, uy = ly / L, sep = tv ? 120 * g.H / 680 : 30;
      const crowd = out.slice(1).some(r => Math.hypot((r.x - atk.x) * g.W / 100, (r.y - atk.y) * g.H / 100) < sep * 1.6);
      if (crowd) {
        const mx = (atk.x + out.slice(1).reduce((m, r) => m + r.x, 0) / (out.length - 1)) / 2, my = (atk.y + out.slice(1).reduce((m, r) => m + r.y, 0) / (out.length - 1)) / 2;
        // the pair moves off the line a little, away from the middle (the felt between two neighbours is free there)
        let nx = -uy, ny = ux; if (nx * (mx - 50) * g.W + ny * (my - 50) * g.H < 0) { nx = -nx; ny = -ny; }
        const out_ = tv ? 26 : 12, jog = tv ? 10 : 5;
        const put = (r, k) => { r.x = mx + (k * ux * sep / 2 + nx * (out_ - k * jog)) * 100 / g.W; r.y = my + (k * uy * sep / 2 + ny * (out_ - k * jog)) * 100 / g.H; };
        put(atk, -1); out.slice(1).forEach((r, i) => { put(r, 1); r.x += Math.min(i, 5) * (tv ? 0.7 : 2.2); r.y -= Math.min(i, 5) * (tv ? 0.9 : 1.6); });
      }
    }
    return declash(out, p, tv, g);
  }
  // measured from the screen as drawn (the seats never move): push each card out of whatever it overlaps, the shortest way
  function declash(out, p, tv, g) {
    const ringEl = typeof document !== 'undefined' && document.querySelector(root(tv) + '.tq-ring');
    const R0 = ringEl && ringEl.getBoundingClientRect();
    // not on screen yet (the first draw after a join or a reload): placed by the plan, measured again right after
    if (!R0 || R0.width < 50) { if ((tq.blindN[side(tv)] || 0) < 3) tq.blind[side(tv)] = 1; return out; }
    tq.blindN[side(tv)] = 0;
    const m = tv ? 8 : 4, box = el => { const r = el.getBoundingClientRect(); return { l: r.left - R0.left, t: r.top - R0.top, r: r.right - R0.left, b: r.bottom - R0.top }; };
    const obs = [];
    // a seat is everything drawn for it (its gear row is wider than the seat box)
    ringEl.querySelectorAll(':scope > .tq-seat').forEach(el => { const u = box(el); u.w = 4; el.querySelectorAll('.tq-sport, .tq-sname, .tq-sgen, .tq-hearts, .tq-smeta > *, .tq-srow > *, .tq-shero, .tq-srole, .tq-dist').forEach(k => { const b = box(k); if (b.r - b.l < 1) return; u.l = Math.min(u.l, b.l); u.t = Math.min(u.t, b.t); u.r = Math.max(u.r, b.r); u.b = Math.max(u.b, b.b); }); obs.push(u); });
    const pl = ringEl.querySelector('.tq-piles');
    if (pl) {
      const b = box(pl), cx = (b.l + b.r) / 2, cwid = tv ? R0.width * 0.3 : Math.min(R0.width - 40, 190), chgt = tv ? R0.height * 0.13 : 24;
      obs.push(b); // the caption hangs under the piles on the phone, above them on the big screen
      obs.push(tv ? { l: cx - cwid / 2, r: cx + cwid / 2, t: b.t - chgt - 10, b: b.t } : { l: cx - cwid / 2, r: cx + cwid / 2, t: b.b, b: b.b + chgt + 6 });
    }
    const cl = ringEl.querySelector('.tq-center .tq-cline'); if (cl) { const b = box(cl); if (b.r - b.l > 1) obs.push(b); } // the caption as drawn now (it may be wider)
    // the felt as painted (an oval; a rounded rectangle on a short screen): all four corners of a card inside it
    const fw = R0.width, fh = R0.height, shortF = shortScr(), FL = 6, FT = 8, FR = fw - 6, FB = fh - 8, frx = shortF ? 0.32 * (FR - FL) : (FR - FL) / 2, fry = shortF ? 0.24 * (FB - FT) : (FB - FT) / 2;
    const inPt = (px, py) => { if (px < FL || px > FR || py < FT || py > FB) return false; const dx = Math.max(FL + frx - px, 0, px - (FR - frx)), dy = Math.max(FT + fry - py, 0, py - (FB - fry)); return (dx / frx) * (dx / frx) + (dy / fry) * (dy / fry) <= 1; };
    const inFelt = (X, Y) => inPt(X - cw / 2, Y - ch / 2) && inPt(X + cw / 2, Y - ch / 2) && inPt(X - cw / 2, Y + ch / 2) && inPt(X + cw / 2, Y + ch / 2);
    const cw = p.cw || (tv ? (window.innerHeight || 900) * 0.13 : 40 * scaleOf(g, tv)), ch = cw * 1.45, placed = [], area = p.kind === 'muaten';
    out.forEach(c => {
      let x = c.x * R0.width / 100, y = c.y * R0.height / 100;
      if (c.fixed) { placed.push({ l: x - cw / 2, r: x + cw / 2, t: y - ch / 2, b: y + ch / 2 }); return; } // the card for everyone stays on the pile
      const x0 = x, y0 = y, all = obs.concat(placed), inR = (X, Y) => (tv ? X - cw / 2 - m >= 0 && X + cw / 2 + m <= R0.width && Y - ch / 2 - m >= 0 && Y + ch / 2 + m <= R0.height : inFelt(X, Y));
      const hitAt = (X, Y) => all.find(o => X - cw / 2 - m < o.r && X + cw / 2 + m > o.l && Y - ch / 2 - m < o.b && Y + ch / 2 + m > o.t);
      for (let it = 0; it < 18; it++) {
        const l = x - cw / 2 - m, r = x + cw / 2 + m, t = y - ch / 2 - m, b = y + ch / 2 + m;
        const hit = hitAt(x, y); if (!hit) break;
        const dl = r - hit.l, dr = hit.r - l, dt = b - hit.t, db = hit.b - t, mn = Math.min(dl, dr, dt, db);
        if (mn === dl) x -= dl; else if (mn === dr) x += dr; else if (mn === dt) y -= dt; else y += db;
        x = Math.max(cw / 2 + m, Math.min(R0.width - cw / 2 - m, x)); y = Math.max(ch / 2 + m, Math.min(R0.height - ch / 2 - m, y));
      }
      // still covering something (squeezed between two things): the nearest free spot around where it wanted to be
      // (the big screen's cards are large: the search runs across the whole ring; nowhere free, the least covered spot, a seat counting most)
      if (hitAt(x, y)) {
        const lim = Math.max(R0.width, R0.height), st = tv ? 12 : 6, cost = (X, Y) => all.reduce((s_, o) => { const w = Math.max(0, Math.min(X + cw / 2 + m, o.r) - Math.max(X - cw / 2 - m, o.l)), h = Math.max(0, Math.min(Y + ch / 2 + m, o.b) - Math.max(Y - ch / 2 - m, o.t)); return s_ + w * h * (o.w || 1); }, 0);
        let best = null, low = null;
        for (let rr = st; rr <= lim && !best; rr += st) for (let a = 0; a < 24 && !best; a++) { const X = x0 + rr * Math.cos(a * Math.PI / 12), Y = y0 + rr * Math.sin(a * Math.PI / 12); if (!inR(X, Y)) continue; if (!hitAt(X, Y)) best = [X, Y]; else if (rr <= lim / 3) { const c_ = cost(X, Y) + rr * 2; if (!low || c_ < low[2]) low = [X, Y, c_]; } }
        const here = cost(x, y);
        if (best) { x = best[0]; y = best[1]; } else if (low && low[2] < here) { x = low[0]; y = low[1]; }
      }
      // the phone: a resting card stays on the painted felt (walked toward the middle until it is)
      if (!tv) for (let it = 0; it < 40 && !inFelt(x, y); it++) { x += (R0.width / 2 - x) * 0.08; y += (R0.height / 2 - y) * 0.08; }
      c.x = x * 100 / R0.width; c.y = y * 100 / R0.height;
      // the cards of a move keep apart (an answer may lie half over the attack it answers, never hide it)
      const k_ = area ? 0 : 0.28; placed.push({ l: x - cw * (0.5 - k_), r: x + cw * (0.5 - k_), t: y - ch * (0.5 - k_), b: y + ch * (0.5 - k_) });
    });
    return out;
  }
  const spotOf = (v, tv, id) => { const pd = v.pend; if (!pd || !pd.cardId) return null; return spots(pd, pendCards(pd), v, tv).find(x => x.id === id) || null; };
  function tableHTML(v, tv) {
    const pd = v.pend;
    const inner = pd && pd.cardId && v.stage === 'play' ? spots(pd, pendCards(pd), v, tv).map(c => '<span class="tq-tc' + (c.atk ? ' atk' : '') + '" data-key="tc' + c.id + '" style="left:' + c.x.toFixed(2) + '%;top:' + c.y.toFixed(2) + '%">' + card(c.t, { cls: 'sm' }) + '</span>').join('') : '';
    return '<div class="tq-table" aria-hidden="true">' + inner + '</div>';
  }
  // the discard pile shows its newest card that is not still on the table or in the air (held until its flight lands)
  const heldK = (tv, id) => side(tv) + ':' + id;
  function hold(tv, ids, ms) { const until = Date.now() + (ms || 5000); (ids || []).forEach(id => { if (id != null) tq.held[heldK(tv, id)] = until; }); setTimeout(() => redraw(tv), (ms || 5000) + 30); }
  function release(tv, ids) { let any = false; (ids || []).forEach(id => { if (tq.held[heldK(tv, id)]) { delete tq.held[heldK(tv, id)]; any = true; } }); if (any) redraw(tv); }
  function discShown(v, tv) {
    const on = {}, now = Date.now(); pendCards(v.pend).forEach(c => { on[c.id] = 1; });
    const tail = v.discTail || [];
    for (let i = tail.length - 1; i >= 0; i--) { const c = tail[i]; if (on[c.id] || (tq.held[heldK(tv, c.id)] || 0) > now) continue; return c; }
    return null;
  }
  const tOf = (v, id) => { const c = (v.discTail || []).find(x => x.id === id); return c ? c.t : null; };
  const PEND_TXT = { sat: 'Sát', muaten: 'bắn Mưa Tên', duel: 'thách đấu' };
  // how far a step that needs everyone has got ("3/4 đã đáp", "5/5 đã chọn")
  const answered = pd => (pd.all.length - pd.wait.length) + '/' + pd.all.length + ' đã đáp';
  const pickCount = v => v.seatsV.filter(x => x.picked).length + '/' + v.seatsV.length;
  function pileLine(v, p) {
    const a = who(v, p.by), c = esc(cname(p.t));
    const t = p.to ? whoL(v, p.to) : '';
    const play = { sat: a + ' Sát ' + t, muaten: a + ' bắn Mưa Tên', trom: a + ' trộm 1 lá của ' + t, pha: a + ' ra Phá với ' + t, quyetdau: a + ' thách ' + t + ' Quyết Đấu',
      ruou: a + ' uống Rượu', dao: p.to && p.to !== p.by ? a + ' cho ' + t + ' ăn Đào' : a + ' ăn Đào' }[p.t] || (G().CARDS[p.t].eq ? a + ' trang bị ' + c : a + ' dùng ' + c);
    return { play: play, dodge: a + ' né', sat: a + ' ra Sát', discard: a + ' bỏ bớt bài', save: a + (p.t === 'dao' ? ' ăn Đào, thoát chết' : ' uống Rượu, thoát chết'), armor: 'Giáp của ' + whoL(v, p.by) + ' vỡ', strike: 'Sét đánh trúng ' + whoL(v, p.by),
      dead: 'Bài của ' + whoL(v, p.by) + ' rơi xuống', penalty: 'Chúa Công ' + a + ' mất hết bài', replace: a + ' thay vũ khí', break: a + ' phá ' + c + (p.to ? ' của ' + whoL(v, p.to) : '') }[p.how] || a + ' · ' + c;
  }
  function centerHTML(v, tv) {
    const pd = v.pend, shown = discShown(v, tv);
    let cap;
    if (v.stage === 'pick') cap = '<b class="tq-ccap">' + (v.pickDone ? 'Vào trận!' : 'Chọn tướng') + '</b><span class="tq-csub">👑 Chúa Công: ' + who(v, v.mc) + '</span>';
    else if (pd) {
      const tgt = pd.kind === 'duel' ? pd.b : pd.kind === 'sat' ? pd.all[0] : null;
      cap = '<b class="tq-ccap' + (pd.done ? '' : ' hot') + '">' + who(v, pd.from) + ' ' + PEND_TXT[pd.kind] + (tgt ? ' ' + whoL(v, tgt) : '') + (pd.kind === 'sat' && pd.dmg > 1 && !pd.done && (tv || !v.myResp) ? ' <i class="tq-dmg">−' + pd.dmg + '</i>' : '') + (!tv && pd.kind === 'duel' && !pd.done ? ' · lượt ' + ((pd.rounds || 0) + 1) : '') + '</b>' +
        (!tv ? '' : pd.kind === 'duel' ? '<span class="tq-csub">' + (pd.done && pd.loser ? who(v, pd.loser) + ' thua sau ' + pd.rounds + ' lượt Sát' : who(v, pd.cur) + ' phải ra Sát' + (pd.rounds ? ' · đã ' + pd.rounds + ' lượt' : '')) + '</span>'
          : pd.kind !== 'sat' ? '<span class="tq-csub">' + answered(pd) + '</span>' : pd.need > 1 && !pd.done ? '<span class="tq-csub">phải ra 2 Né</span>' : '');
    } else if (tq.cap[side(tv)] && tq.cap[side(tv)].until > Date.now()) cap = '<b class="tq-ccap hot">' + tq.cap[side(tv)].html + '</b>';
    else if (v.phase === 'over') cap = '<b class="tq-ccap">Ván kết thúc</b>';
    else if (v.sub === 'discard' && !tv && v.turn === v.me) cap = '';
    else if (v.sub === 'discard' && seatOf(v, v.turn)) { const x = seatOf(v, v.turn), k = Math.max(0, x.cards - x.hp); cap = '<b class="tq-ccap">' + who(v, v.turn) + ' bỏ bớt ' + (k || '') + ' lá</b>'; }
    else if (v.pile && v.pile.by && shown && v.pile.id === shown.id && v.pile.turn === v.turnNo) cap = '<span class="tq-csub">' + pileLine(v, v.pile) + '</span>';
    else cap = '<span class="tq-csub">Lượt ' + v.turnNo + '</span>';
    // the discard pile is keyed by the card it shows: it is touched only when that card changes (cards on the table are not on it yet)
    const piles = v.stage === 'play' || v.phase === 'over' ? '<div class="tq-piles"><span class="tq-deck">' + back() + '<b>' + (v.deck + incDeck(tv)) + '</b></span>' +
      (shown ? '<span class="tq-disc" data-key="d' + shown.id + '">' + card(shown.t, { cls: 'sm' }) + '</span>' : '<span class="tq-disc empty" data-key="d0"></span>') + '</div>' : '';
    return '<div class="tq-center' + (pd && !pd.done ? ' hot' : '') + (pd ? ' pend' : '') + '">' + piles + (cap ? '<div class="tq-cline">' + cap + '</div>' : '') + '</div>';
  }
  function ring(v, tv, pick) {
    const sel = selCard(v);
    let aim = [];
    if (!tv && v.myTurn && v.sub === 'play' && sel) aim = targets(v, sel.t);
    return '<div class="tq-ring' + (tv ? ' tv' : '') + (pick ? ' pick' : '') + (cmpOf(v, tv) ? ' cmp' : '') + (!tv && guessing(v) ? ' gm' : '') + ' n' + v.order.length + '"' + (tv ? '' : ' style="--s:' + scaleOf(GEO(false)).toFixed(2) + '"') + '>' + '<div class="tq-felt"></div>' + lines(v, tv) + tableHTML(v, tv) + centerHTML(v, tv) +
      v.seatsV.map((x, i) => seatHTML(v, x, i, tv, aim, pick)).join('') + '</div>';
  }

  /* ---------- phone ---------- */
  function meStrip(v) {
    const me = seatOf(v, v.me); if (!me) return '';
    const h = heroOf(v.myHero), r = v.myRole, open = r === 'mc' || !me.alive;
    const info = me.alive ? '<b>' + esc(h.name) + hearts(me.hp, me.max) + '</b><small>' + (h.sk ? '<em class="tq-skn">' + esc(h.sk) + '</em> ' : '') + esc(h.txt) + '</small>'
      : '<b>' + esc(h.name) + '<em class="tq-gone">💀 Tử trận</em></b><small>Lượt ' + (me.diedAt || '?') + (me.killedBy ? ' · bởi ' + esc(me.killedBy) : '') + '</small>';
    return '<div class="tq-me' + (me.alive ? '' : ' dead') + '">' + face(v, v.me, 'mepic') + '<div class="tq-mei">' + info + '</div>' +
      '<button class="tq-rolecard' + (open ? ' open r-' + r : '') + '"' + (open ? '' : ' data-tqpeek="1"') + ' aria-label="Vai của bạn">' + (open ? rolePic(r, 'rc') + '<b>' + G().ROLE[r] + '</b>' : back('rc') + '<b>Vai của bạn</b>') + '</button>' +
      '<button class="tq-help" data-act="tq-guide">Luật</button></div>';
  }
  function peekPanel(v) {
    if (!tq.peek || !v.myRole) return '';
    return '<div class="tq-peekp r-' + v.myRole + '">' + rolePic(v.myRole, 'big') + '<div><small>Vai của bạn</small><b>' + G().ROLE[v.myRole] + '</b><p>' + ROLE_GOAL[v.myRole] + '</p></div></div>';
  }
  function handHTML(v) {
    const meSeat = seatOf(v, v.me);
    if (meSeat && !meSeat.alive) {
      const live = v.seatsV.filter(x => canGuess(v, x)), n = live.filter(x => v.myGuess && v.myGuess[x.name]).length;
      return '<div class="tq-hand none gsm">' + (v.phase === 'play' && live.length ? '<p><b>Đoán vai</b> người còn sống: chạm một ghế để đổi.</p><p class="tq-gscore">Đã đoán ' + n + '/' + live.length + ' · chấm điểm cuối ván</p>' : '<p>Bạn đã tử trận. Xem tiếp ván đấu.</p>') + '</div>';
    }
    const sel = selCard(v);
    // Trộm / Phá on a seat with gear: the hand row turns into what can be taken
    if (sel && tq.tgt && (sel.t === 'trom' || sel.t === 'pha')) {
      const x = seatOf(v, tq.tgt);
      if (x && SLOTS.some(k => x.eq[k])) {
        const tiles = (x.cards ? ['<button class="tq-take' + (tq.what === 'hand' ? ' on' : '') + '" data-act="tq-take" data-what="hand">' + back() + '<b>Trên tay · ' + x.cards + '</b></button>'] : [])
          .concat(SLOTS.filter(k => x.eq[k]).map(k => '<button class="tq-take' + (tq.what === k ? ' on' : '') + '" data-act="tq-take" data-what="' + k + '">' + card(x.eq[k], { cls: 'sm' }) + '</button>'));
        return '<div class="tq-hand pick"><div class="tq-takes">' + tiles.join('') + '</div></div>';
      }
    }
    const hand = v.hand.filter(c => tq.incIds.indexOf(c.id) < 0);
    const n = hand.length, room = 294, W = n >= 7 ? 40 : 46, ov = n > 1 ? Math.min(14, (room - n * W) / (n - 1)) : 0;
    const resp = v.myResp, drop = v.mustDrop > 0;
    const cards = hand.map((c, i) => {
      let cls = '', act = 'tq-card', mark = '';
      if (resp) { cls = resp.types.indexOf(c.t) >= 0 ? 'ok' : 'dim'; if (tq.drop.indexOf(c.id) >= 0) cls += ' sel'; }
      else if (drop) { if (tq.drop.indexOf(c.id) >= 0) { cls = 'drop'; mark = '<i class="tq-dropx">✕</i>'; } }
      else if (v.myTurn && v.sub === 'play') { cls = playable(v, c) ? 'ok' : 'dim'; if (tq.sel === c.id) cls += ' sel'; }
      else { cls = 'idle'; act = 'tq-look'; if (tq.sel === c.id) cls += ' sel'; }
      if (ov < 0 && i < n - 1) cls += ' nar';
      if (tq.drop.indexOf(c.id) >= 0 || tq.sel === c.id) cls += ' up';
      return card(c.t, { act, id: c.id, key: 'c' + c.id, cls, mark, style: '--cw:' + W + 'px;--vis:' + Math.max(28, Math.floor(W + ov)) + 'px' + (i ? ';margin-left:' + ov.toFixed(1) + 'px' : '') });
    }).join('');
    return '<div class="tq-hand' + (!resp && !(v.myTurn) ? ' rest' : '') + (drop ? ' dropping' : '') + '">' + (n ? cards : '<p class="tq-empty">Hết bài</p>') + '</div>';
  }
  function selLine(v) {
    let t = '';
    const sel = selCard(v);
    const lk = !sel && tq.look && tq.look !== v.me ? seatOf(v, tq.look) : null;
    // a tapped seat: its general and skill, in every state (no card picked)
    if (lk) { const h = heroOf(lk.hero); t = '<b>' + esc(lk.name) + '</b> · ' + esc(h.name) + (h.sk ? ' · <em class="tq-skn">' + esc(h.sk) + '</em> ' + esc(h.short) : ''); } // the distance is the badge on the seat
    else if (!v.myAlive) t = '';
    else if (v.myResp) { const r = v.myResp, why = respWhy(v, !r.ids); t = (!r.ids ? '<span class="bad">Không có lá để đáp trả</span>' : '') + (why ? (r.ids ? '' : ' · ') + why : ''); }
    else if (v.mustDrop) t = 'Bài nhiều hơn máu: chạm lá để bỏ'; // the button counts
    else if (sel && tq.tgt && (sel.t === 'trom' || sel.t === 'pha') && !tq.what) t = '<b>' + (sel.t === 'trom' ? 'Trộm' : 'Phá') + ' lá nào của ' + esc(tq.tgt) + '?</b>';
    else if (sel && tq.tgt && sel.t === 'dao') t = '<b>Cho ' + esc(tq.tgt) + ' Đào</b> · ' + esc(tq.tgt) + ' hồi 1 máu, bạn rút 1 lá';
    else if (sel && tq.tgt && sel.t === 'sat' && v.wine) t = '<b>' + esc(tq.tgt) + '</b> · ' + heroLine(v, tq.tgt) + ' · <span class="hot">🍶 −' + (v.myHero === 'huchu' ? 3 : 2) + '</span>';
    else if (sel && tq.tgt && (sel.t === 'trom' || sel.t === 'pha')) { const x = seatOf(v, tq.tgt), w = tq.what; t = '<b>' + (sel.t === 'trom' ? 'Trộm' : 'Phá') + ' ' + (w && w !== 'hand' && x.eq[w] ? esc(cname(x.eq[w])) + ' của ' + esc(tq.tgt) : '1 lá trên tay ' + esc(tq.tgt)) + '</b>' + (sel.t === 'trom' ? ' · lá đó về tay bạn' : ' · lá đó bị bỏ'); }
    else if (sel && tq.tgt) t = '<b>' + esc(tq.tgt) + '</b> · ' + heroLine(v, tq.tgt);
    else if (sel) {
      const def = G().CARDS[sel.t], aim = needsTarget(v, sel.t);
      t = '<b>' + esc(def.name) + '</b> · ' + (v.myTurn && v.sub === 'play' && playable(v, sel) && aim ? (sel.t === 'sat' ? 'chạm người trong tầm ' + v.myRange : 'chạm một người sáng') : esc(def.txt));
      if (v.myTurn && sel.t === 'sat' && !v.canSat) t = '<b>Sát</b> · <span class="bad">lượt này đã Sát rồi</span>';
      if (v.myTurn && sel.t === 'ruou' && v.drank) t = '<b>Rượu</b> · <span class="bad">lượt này đã uống rồi</span>';
      if (v.myTurn && sel.t === 'samset' && !playable(v, sel)) t = '<b>Sấm Sét</b> · <span class="bad">trước mặt bạn đã có một lá</span>';
    } else if (v.myTurn) t = v.wine ? '<span class="hot">🍶 Sát kế tiếp +1 sát thương</span> · tầm <b>' + v.myRange + '</b>' : 'Chạm một lá để chọn · tầm Sát <b>' + v.myRange + '</b>' + (v.canSat ? '' : ' · đã Sát');
    else t = 'Chạm một ghế để xem tướng';
    const x = v.myAlive && v.myTurn && v.sub === 'play' && !v.mustDrop && !v.myResp && sel ? '<button class="tq-selx" data-act="tq-cancel" aria-label="Bỏ chọn">✕</button>' : '';
    return '<p class="tq-sel' + (x ? ' x' : '') + (!t && !x ? ' empty' : '') + '"><span>' + t + '</span>' + x + '</p>';
  }
  // why this answer costs what it costs (the hint line while I am hit)
  function respWhy(v, none) {
    const pd = v.pend; if (!pd) return '';
    const from = seatOf(v, pd.kind === 'duel' ? (pd.a === v.me ? pd.b : pd.a) : pd.from), fh = heroOf(from && from.hero);
    const swap = v.myHero === 'trieuvan' ? ' · <em class="tq-skn">Long Thương</em>: ' + (pd.kind === 'duel' ? 'Né dùng làm Sát' : 'Sát dùng làm Né') : '';
    if (pd.kind === 'sat') {
      const why = [];
      if (pd.need > 1) why.push('<b>' + esc(fh.name) + '</b>: phải 2 Né');
      if (pd.dmg > 1) why.push('<b>' + [pd.huchu ? 'Hứa Chử' : '', pd.wine ? 'Rượu' : ''].filter(Boolean).join(' + ') + '</b>: <span class="bad">−' + pd.dmg + '</span>');
      return (why.join(' · ') || (none ? '' : 'Né, hoặc mất 1 máu')) + (none ? '' : swap);
    }
    if (none) return '';
    if (pd.kind === 'muaten') return '<b>Mưa Tên</b>: Né, hoặc mất 1 máu' + swap;
    if (pd.kind === 'duel') return '<b>Quyết Đấu</b>: ra Sát, hoặc mất 1 máu' + swap; // the caption counts the rounds
    return '';
  }
  // what a one-on-one Sát came to (the bar, while its cards rest on the table)
  const mini = (v, n) => face(v, n, 'tq-wmini');
  function satResult(v, pd) {
    const n = pd.all[0], r = pd.res && pd.res[n], l = pd.lost && pd.lost[n], wn = n === v.me ? 'Bạn' : esc(n);
    if (r === 'ok') return '<span class="tq-ok">💨</span>' + wn + ' né được';
    const x = seatOf(v, n); if (x && !x.alive) return mini(v, pd.from) + 'Lượt của ' + who(v, pd.from); // the fall has its own plate
    if (!l) return wn + ' trúng đòn';
    if (l.saved) return '<span class="tq-good">❤</span>' + wn + ' thoát chết';
    if (!l.n) return '<span class="tq-ok">🛡️</span>Giáp đỡ trọn cho ' + (n === v.me ? 'bạn' : esc(n));
    return wn + ' mất ' + l.n + ' máu' + (l.armor ? ' · Giáp đỡ 1' : ''); // the number itself is on the seat
  }
  // whose clock it is while someone else answers
  function clockWho(pd) {
    const w = pd.wait.length === 1 ? esc(pd.wait[0]) + ' ' : pd.wait.length === 2 ? esc(pd.wait[0]) + ', ' + esc(pd.wait[1]) + ' ' : 'ai chưa đáp ';
    return 'Hết giờ: ' + w + (pd.kind === 'duel' ? 'chịu thua' : 'chịu đòn');
  }
  // the bar: one 64px row in every state. The clock rides on the button it will press (.btn.timed + ring); while I wait
  // it is the badge on the wait slot (style.css draws A.tbar as that badge). Hết lượt keeps the left slot all turn long.
  function actions(v) {
    const A = K(), me = seatOf(v, v.me);
    const end = (v.receivedAt || Date.now()) + (v.ms || 0), on = v.ms != null && !!v.msTotal;
    const bar = label => (on ? A.tbar(end, v.msTotal, label) : '');
    const T = () => (on ? ' timed' : ''), ring = () => (on ? A.ring(end, v.msTotal) : '');
    const say = t => '<div class="pk-btns cols1"><div class="pk-wait-row tq-wait">' + t + '</div></div>';
    const row = btns => '<div class="pk-btns cols' + btns.length + '">' + btns.join('') + '</div>';
    const wrap = (label, inner) => '<div class="pk-turn">' + bar(label) + inner + '</div>';
    const mini = n => face(v, n, 'tq-wmini'), nm = n => '<b>' + esc(n) + '</b>';
    if (!me) return wrap('Hết giờ: qua lượt', say(v.stage === 'pick' ? (v.pickDone ? pickCount(v) + ' đã chọn' : 'Mọi người đang chọn tướng') : v.turn ? mini(v.turn) + nm(v.turn) + ' đang ra chiêu' : 'Đang xem'));
    if (v.stage === 'pick') {
      const left = v.seatsV.filter(x => !x.picked && x.name !== v.me).map(x => esc(x.name));
      if (v.pickDone) return wrap('', say('<span class="tq-ok">✓</span>' + pickCount(v) + ' đã chọn'));
      return v.myPicked ? wrap('Hết giờ: chọn hộ người còn lại', say(left.length ? 'Chờ ' + left.join(', ') + ' chọn tướng' : 'Bắt đầu…')) : wrap('Hết giờ: tự chọn', say('Chạm một tướng để chọn'));
    }
    const pd = v.pend;
    if (v.myResp) {
      const r = v.myResp, k = pd.kind;
      const no = '<button class="btn ghost tq-no' + T() + '" data-act="tq-resp" data-no="1">' + (k === 'duel' ? '💔 Chịu thua' : '💔 Chịu đòn') + ring() + '</button>';
      // Long Thương: the card that goes is the other one, and the button shows it
      const uses = r.ids ? v.hand.filter(c => r.ids.indexOf(c.id) >= 0).map(c => c.t) : [], dodge = k === 'sat' || k === 'muaten';
      const ic = dodge ? (uses.indexOf('sat') >= 0 ? bicon('sat') : '💨 ') : (uses.indexOf('ne') >= 0 ? bicon('ne') : '⚔️ ');
      const yes = r.ids ? '<button class="btn" data-act="tq-resp">' + ic + (dodge ? (r.k > 1 ? 'Ra ' + r.k + ' Né' : 'Né') : 'Ra Sát') + '</button>' : '';
      return wrap(k === 'duel' ? 'Hết giờ: chịu thua' : 'Hết giờ: chịu đòn', row(yes ? [no, yes] : [no, '<div class="pk-slot tq-slot"></div>']));
    }
    if (pd && pd.done) return wrap('', say(pd.kind === 'sat' ? satResult(v, pd) : '<span class="tq-ok">✓</span>' + (pd.kind === 'duel' ? (pd.loser ? (pd.loser === v.me ? 'Bạn' : esc(pd.loser)) + ' thua Quyết Đấu' : 'Quyết Đấu xong') : answered(pd))));
    if (pd) return wrap(clockWho(pd), say(pd.wait.length === 1 ? mini(pd.wait[0]) + nm(pd.wait[0]) + (pd.kind === 'duel' ? ' đang ra Sát…' : ' đang né…') : 'Mọi người đang đáp trả · ' + answered(pd)));
    if (!v.myAlive || v.turn !== v.me) return wrap(v.sub === 'discard' ? 'Hết giờ: tự bỏ lá' : 'Hết giờ: qua lượt', say(v.turn ? mini(v.turn) + nm(v.turn) + (v.sub === 'discard' ? ' đang bỏ bớt bài' : ' đang ra chiêu') : 'Đang xem'));
    if (v.mustDrop) return wrap('Hết giờ: tự bỏ lá', row(['<button class="btn tq-red' + T() + '" data-act="tq-drop"' + (tq.drop.length === v.mustDrop ? '' : ' disabled') + '>Bỏ ' + tq.drop.length + '/' + v.mustDrop + ' lá' + ring() + '</button>', '<div class="pk-slot tq-slot"></div>']));
    // my turn: Hết lượt (wearing the clock) is always the left slot; the right is the move being made, or an empty slot
    const endB = '<button class="btn tq-red tq-endt' + T() + '" data-act="tq-end">⏭️ Hết lượt' + ring() + '</button>';
    const sel = selCard(v);
    let right = '';
    if (sel && tq.tgt) {
      const steal = sel.t === 'trom' || sel.t === 'pha', ok = !steal || !!tq.what;
      const t = esc(tq.tgt), x = seatOf(v, tq.tgt), what = tq.what && tq.what !== 'hand' && x && x.eq[tq.what] ? esc(cname(x.eq[tq.what])) : tq.what === 'hand' ? '1 lá của ' + t : '';
      const lbl = { sat: 'Sát', trom: 'Trộm', pha: 'Phá', quyetdau: 'Đấu', dao: 'Cho Đào' }[sel.t] || 'Dùng'; // the lit seat already says who
      right = '<button class="btn" data-act="tq-go"' + (ok ? '' : ' disabled') + '>' + bicon(sel.t) + lbl + '</button>';
    } else if (sel && playable(v, sel) && !needsTarget(v, sel.t)) right = '<button class="btn" data-act="tq-use">' + bicon(sel.t) + ({ ruou: 'Uống', dao: 'Ăn Đào', samset: 'Đặt', muaten: 'Bắn' }[sel.t] || (G().CARDS[sel.t].eq ? 'Trang bị' : 'Dùng')) + '</button>';
    return wrap('Hết giờ: tự hết lượt', '<div class="pk-btns cols2 tq-row">' + endB + (right || '<div class="pk-slot tq-slot"></div>') + '</div>');
  }
  function pickHTML(v) {
    const offer = v.offer || [], mc = v.myRole === 'mc', show = mc || tq.peek, one = offer.length === 1;
    const tile = id => { const h = G().HEROES[id], on = v.myHero === id, hp = h.hp + G().bonus(v.order.length, v.myRole), tag = one ? 'div' : 'button';
      return '<' + tag + ' class="tq-hero' + (on && !one ? ' on' : v.myHero && !on ? ' off' : '') + (one ? ' given' : '') + '"' + (one ? '' : ' data-act="tq-pick" data-hero="' + id + '"') + '>' + heroPic(id, 'big') +
        '<b>' + esc(h.name) + '</b>' + hearts(hp, hp) + '<small><em class="tq-skn">' + esc(h.sk) + '</em> ' + esc(h.txt) + '</small>' + (on && !one ? '<i class="tq-tick">✓</i>' : '') + '</' + tag + '>'; };
    // who has picked: one row of faces (the react button keeps its corner)
    const row = '<div class="tq-pickrow"><p>' + (v.pickDone ? 'Vào trận!' : 'Đã chọn ' + pickCount(v)) + ' · 👑 Chúa Công: <b>' + who(v, v.mc) + '</b></p><div class="tq-pkfaces">' +
      v.seatsV.map(x => '<span class="tq-pkf' + (x.picked ? ' ok' : '') + (x.name === v.me ? ' me' : '') + '">' + K().av(x.name) + (x.picked ? '<i>✓</i>' : '') + '<b>' + who(v, x.name) + '</b></span>').join('') + '</div></div>';
    return '<div class="tq-pickh"><h3>' + (one ? 'Tướng của bạn' : 'Chọn tướng') + '</h3><button class="tq-help" data-act="tq-guide">Luật</button></div>' +
      '<div class="tq-heroes' + (offer.length === 1 ? ' one' : '') + '">' + offer.map(tile).join('') + '</div>' +
      '<div class="tq-myrole' + (show ? ' r-' + v.myRole : '') + '"' + (mc ? '' : ' data-tqpeek="1"') + '>' + (show ? rolePic(v.myRole, 'mid') : back('role mid')) +
      '<div><small>Vai của bạn</small>' + (show ? '<b>' + G().ROLE[v.myRole] + '</b><p>' + ROLE_GOAL[v.myRole] + (mc ? ' Ai cũng biết bạn là Chúa Công.' : '') + '</p>' : '<b>Giữ lá bài để xem</b><p>Thả tay là úp lại. Đừng cho ai thấy.</p>') + '</div></div>' +
      row;
  }
  // after the end is drawn (before the screen paints): while it is taller than its panel, fold one more step and draw again
  function fitEnd(v) {
    const e = document.querySelector('.pk-ph.tq.over .tq-end'); if (!e || e.classList.contains('open')) return;
    const L = tq.endFit[v.game] || 0;
    if (e.scrollHeight > e.clientHeight + 1 && L < 10) { tq.endFit[v.game] = L + 1; if (tq.render) tq.render(); }
  }
  // the table was laid out before the ring existed: draw once more now that the seats can be measured
  function reMeasure(tv) { const k = side(tv); if (!tq.blind[k]) return; tq.blind[k] = 0; tq.blindN[k] = (tq.blindN[k] || 0) + 1; redraw(tv); }
  function phone(v, ctx) {
    tq.render = ctx.render; incCheck();
    if (v.myResp && v.pend && tq.lookP !== v.pend.id) { tq.look = null; tq.lookP = v.pend.id; } // hit: the hint line gives the reason
    if (v.phase === 'over' && typeof queueMicrotask === 'function') queueMicrotask(() => fitEnd(v));
    if (typeof queueMicrotask === 'function') queueMicrotask(reMeasure.bind(null, false));
    const now = Date.now(), hold = tq.hold[v.game] || 0;
    if (v.phase === 'over' && now >= hold) return '<section class="pk-ph tq over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn tq-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div></section>';
    if (v.phase === 'over') setTimeout(() => tq.render && tq.render(), hold - now + 30);
    if (!v.seatsV) return '<section class="pk-ph tq"></section>';
    // drop selections that no longer make sense
    if (tq.sel != null && !v.hand.some(c => c.id === tq.sel)) { tq.sel = null; tq.tgt = null; tq.what = null; }
    const sel = selCard(v);
    if (tq.tgt && !(sel && v.myTurn && v.sub === 'play' && targets(v, sel.t).indexOf(tq.tgt) >= 0)) { tq.tgt = null; tq.what = null; }
    if (tq.look && !seatOf(v, tq.look)) tq.look = null;
    tq.drop = tq.drop.filter(id => v.hand.some(c => c.id === id));
    if (!v.mustDrop && !v.myResp) tq.drop = [];
    if (v.stage === 'pick') return '<section class="pk-ph tq st-pick">' + pickHTML(v) + '<div class="pk-act">' + actions(v) + '</div></section>';
    const hit = v.myResp ? ' under' : '';
    return '<section class="pk-ph tq st-play' + (v.myTurn ? ' myturn' : '') + hit + (v.me ? '' : ' watch') + '">' + meStrip(v) + '<div class="tq-ringbox">' + ring(v, false) + peekPanel(v) + '</div>' + (v.me ? selLine(v) + handHTML(v) : '') +
      '<div class="pk-act">' + (v.phase === 'over' ? '<div class="pk-turn"><div class="pk-btns cols1"><div class="pk-wait-row tq-wait">Ván kết thúc…</div></div></div>' : actions(v)) + '</div></section>';
  }

  /* ---------- rules ---------- */
  function rules() {
    const C = G().CARDS, H = G().HEROES, R = G().ROLES;
    const row = t => '<div class="tq-rrow">' + card(t, { cls: 'sm' }) + '<p><b>' + esc(C[t].name) + '</b> <small>×' + C[t].n + '</small><br>' + esc(C[t].txt) + '</p></div>';
    const cnt = (n, r) => R[n].filter(x => x === r).length || '–';
    const table = '<table class="tq-rtab"><tr><th>Người</th>' + ['mc', 'hp', 'pd', 'md'].map(r => '<th class="r-' + r + '">' + G().ROLE[r] + '</th>').join('') + '</tr>' +
      [4, 5, 6, 7, 8].map(n => '<tr><td>' + n + '</td>' + ['mc', 'hp', 'pd', 'md'].map(r => '<td>' + cnt(n, r) + '</td>').join('') + '</tr>').join('') + '</table>';
    return '<div class="pk-rules tq-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Tam Quốc</b>. 4–8 người. Mỗi người là một vị tướng với một kỹ năng riêng, và giữ một <b>vai bí mật</b>; chỉ <b>Chúa Công</b> lộ mặt từ đầu.</p>' +
      '<div class="tq-rroles">' + ['mc', 'hp', 'pd', 'md'].map(r => '<div class="tq-rrole r-' + r + '">' + rolePic(r, 'sm') + '<p><b>' + G().ROLE[r] + '</b><br>' + ROLE_GOAL[r] + '</p></div>').join('') + '</div>' +
      '<h4>Số vai</h4>' + table + '<p>Chúa Công đi trước và có thêm máu: +2 ở bàn 4 và 6, +1 ở bàn 7–8 (bàn 5 thì không). Nội Gián +1 máu ở bàn 6 và 8, +3 ở bàn 7. Bàn 8 có hai Nội Gián: chỉ người còn đứng cuối thắng.</p>' +
      '<h4>Một lượt</h4><p>Rút 2 lá, rồi đánh bao nhiêu lá tùy ý, nhưng <b>chỉ 1 Sát</b> mỗi lượt. Chạm lá, chạm người, rồi bấm nút. <b>Hết lượt</b>: bài trên tay nhiều hơn số máu thì bỏ bớt.</p>' +
      '<h4>Khoảng cách</h4><p>Đếm ghế quanh bàn (chỉ người còn sống), đường ngắn hơn. Tay không Sát tới 1; Cung tới 3. Khi bạn chọn lá để đánh, mỗi ghế hiện khoảng cách; số vàng là trong tầm.</p>' +
      '<h4>Bị đánh</h4><p>Điện thoại người bị đánh hiện <b>Né</b> / <b>Chịu đòn</b>, 10 giây. Hết máu mà còn Đào (hoặc Rượu) thì tự ăn để sống.</p>' +
      '<h4>Tử trận</h4><p>Lộ vai. Ai hạ một Phản Tặc được rút 3 lá. Chúa Công giết nhầm Trung Thần thì mất hết bài và trang bị. Người đã tử trận đoán vai người còn sống; cuối ván chấm điểm.</p>' +
      '<h4>Thắng</h4><p>Chúa Công và Trung Thần: khi mọi Phản Tặc và Nội Gián tử trận. Phản Tặc: khi Chúa Công tử trận. Nội Gián: chỉ khi là người cuối cùng còn đứng.</p>' +
      '<h4>Tướng</h4><p>Mỗi người chọn 1 trong 2 tướng được chia; không ai trùng ai. Từ 5 người, ai chỉ được chia 1 tướng thì nhận luôn tướng đó. Chạm một ghế để xem tướng và kỹ năng của người đó.</p>' +
      Object.keys(H).map(id => '<div class="tq-rrow">' + heroPic(id, 'sm') + '<p><b>' + esc(H[id].name) + '</b> <small>' + H[id].hp + ' máu</small><br><em class="tq-skn">' + esc(H[id].sk) + '</em> ' + esc(H[id].txt) + '</p></div>').join('') +
      '<h4>Các lá bài · ' + G().DECK_N + ' lá</h4>' + ['sat', 'ne', 'dao', 'ruou', 'muaten', 'quyetdau', 'samset', 'trom', 'pha'].map(row).join('') +
      '<h4>Trang bị · để ngửa trước mặt</h4><p>Một vũ khí một lúc (lá mới thay lá cũ) và một bộ Giáp.</p>' + ['lienno', 'cung', 'giap'].map(row).join('') + '</div>';
  }
  function phoneModal() {
    if (tq.guide) return '<div class="modal-bg" data-act="tq-guide"><div class="modal tq-modal"><div class="tq-mscroll"><h3>⚔️ Tam Quốc</h3>' + rules() + '</div><button class="btn ghost tq-close" data-act="tq-guide">Đóng</button></div></div>';
    return '';
  }

  /* ---------- big screen ---------- */
  function ribbon(v) {
    // newest first: when the line is too long, it is the oldest entry that fades out at the right
    const l = []; (v.log || []).slice().reverse().forEach(t => { if (l.length < 3 && l.indexOf(t) < 0) l.push(t); }); // an older repeat of the same line is left out
    return '<div class="tq-ribbon">' + l.map((t, i) => '<span class="' + (i === 0 ? 'new' : '') + '">' + esc(t) + '</span>').join('') + '</div>';
  }
  function tvHTML(v) {
    incCheck();
    const now = Date.now(), hold = tq.hold[v.game] || 0;
    if (v.phase === 'over' && now >= hold) return '<main class="tq-tv over">' + tvBg() + endHTML(v, true) + '</main>';
    if (v.phase === 'over') setTimeout(() => redraw(true), hold - now + 30);
    preHold(v, true);
    if (!v.seatsV) return '<main class="tq-tv">' + tvBg() + '</main>';
    const label = v.pend ? clockWho(v.pend) : v.stage === 'pick' ? 'Hết giờ: chọn hộ' : v.sub === 'discard' ? 'Hết giờ: tự bỏ lá' : 'Hết giờ: qua lượt';
    const clock = v.ms != null && v.msTotal ? K().tbar((v.receivedAt || now) + v.ms, v.msTotal, label) : '';
    return '<main class="tq-tv st-' + v.stage + '">' + tvBg() + '<div class="tq-tvtop">' + clock + '</div><div class="tq-tvring">' + ring(v, true) + '</div><div class="tq-tvbot">' + ribbon(v) + '</div></main>';
  }
  const tvBg = () => '<div class="tq-bg">' + pic('bg', '', 'bgimg') + '</div>';

  /* ---------- the end: the story of the game ---------- */
  function story(v) {
    const st = v.stats || [];
    const top = st.slice().sort((a, b) => b.dealt - a.dealt)[0];
    const dodge = st.slice().sort((a, b) => b.dodges - a.dodges)[0];
    const winnersAlive = st.filter(x => x.alive && v.winners.indexOf(x.name) >= 0);
    const last = winnersAlive.slice().sort((a, b) => a.minHp - b.minHp || b.low - a.low)[0] || null;
    const seer = st.filter(x => x.guessOk).sort((a, b) => b.guessOk - a.guessOk)[0] || null;
    return { top: top && top.dealt ? top : null, dodge: dodge && dodge.dodges ? dodge : null, last, seer };
  }
  // the small stories under the big ones: the heaviest beating, the escapes, the duels, Chúa Công's worst moment
  function moments(v, tv) {
    const st = v.stats || [], out = [], li = (ic, t) => '<li>' + ic + '<span>' + t + '</span></li>';
    (v.strikes || []).slice(0, 1).forEach(x => out.push(li(card('samset', { cls: 'xs' }), '<b>' + who(v, x.who) + '</b> bị sét đánh ở lượt ' + x.turn)));
    const sk = st.filter(x => x.hero && x.skills >= 3).sort((a, b) => b.skills - a.skills)[0];
    if (sk) out.push(li(heroPic(sk.hero, 'xs'), '<b>' + who(v, sk.name) + '</b> tung <em class="tq-skn">' + esc(heroOf(sk.hero).sk) + '</em> ' + sk.skills + ' lần'));
    const hurt = st.slice().sort((a, b) => b.taken - a.taken)[0];
    if (hurt && hurt.taken >= 3) out.push(li(card('sat', { cls: 'xs' }), '<b>' + who(v, hurt.name) + '</b> mất ' + hurt.taken + ' máu, nhiều nhất bàn'));
    st.filter(x => x.saves).sort((a, b) => b.saves - a.saves).slice(0, 2).forEach(x => out.push(li(card('dao', { cls: 'xs' }), '<b>' + who(v, x.name) + '</b> thoát chết ' + (x.saves > 1 ? x.saves + ' lần' : 'trong gang tấc'))));
    st.filter(x => x.duels).sort((a, b) => b.duels - a.duels).slice(0, 1).forEach(x => out.push(li(card('quyetdau', { cls: 'xs' }), '<b>' + who(v, x.name) + '</b> thắng ' + x.duels + ' trận Quyết Đấu')));
    st.filter(x => x.armor).slice(0, 1).forEach(x => out.push(li(card('giap', { cls: 'xs' }), 'Giáp đỡ cho <b>' + whoL(v, x.name) + '</b> một nhát')));
    const mc = st.find(x => x.role === 'mc');
    if (mc && mc.alive && mc.minHp < mc.max) out.push(li(rolePic('mc', 'xs'), 'Chúa Công <b>' + who(v, mc.name) + '</b> từng chỉ còn ' + mc.minHp + ' máu'));
    const dodge = st.slice().sort((a, b) => b.dodges - a.dodges)[0];
    const hlDodge = !st.some(x => x.guessOk); // the highlights already name the best guard when nobody guessed right
    if (!hlDodge && dodge && dodge.dodges >= 2) out.push(li(card('ne', { cls: 'xs' }), '<b>' + who(v, dodge.name) + '</b> né ' + dodge.dodges + ' đòn'));
    // only as many as the phone has room for (the kills list and the cast come first)
    return out.slice(0, 4); // the phone folds what has no room (endHTML)
  }
  // the unmasking: the roles nobody knew yet (the living, not Chúa Công) turn over one by one, Phản Tặc first, Trung Thần and
  // Nội Gián last (bad news last, NAM-NGU §5c); then the story rolls in. One timeline, shared by the render and the sounds.
  const END = { STAMP: 0, FLIP0: 900 };
  const RANK = { hp: 0, pd: 1, md: 2 };
  const hiddenCast = v => (v.stats || []).filter(x => x.alive && x.role !== 'mc').sort((a, b) => RANK[a.role] - RANK[b.role]);
  const endStep = n => (n ? Math.min(700, Math.round(2600 / n)) : 0); // a card a beat, the whole unmasking under ~3.5 s
  const endT0 = v => { const n = hiddenCast(v).length; return END.FLIP0 + n * endStep(n) + (n ? 350 : 0); };
  // the kills roll in after the unmasking, then the highlights pop, then the moments (the same offsets drive the sounds)
  const endKillAt = (v, r) => endT0(v) + 250 + r * 160;
  const endHlAt = (v, h) => endKillAt(v, Math.min((v.kills || []).length, 6)) + 150 + h * 150;
  // ms since this end screen began: live, from the moment the last blow has played out (tq.hold); after a reload, from the
  // server's end time, so a late phone shows it settled instead of replaying
  function endEl(v, tv) {
    const key = 'end' + v.game + (tv ? 't' : ''), now = Date.now();
    if (!tq.born[key]) {
      const endAt = v.endAgo != null ? (v.receivedAt || now) - v.endAgo : now;
      tq.born[key] = tq.hold[v.game] ? Math.min(now, tq.hold[v.game]) : Math.min(now, endAt + 3500);
    }
    return Math.max(0, now - tq.born[key]);
  }
  function endHTML(v, tv) {
    const w = v.win, st = story(v), mine = v.winners.indexOf(v.me) >= 0, lost = !tv && v.inGame && w && !mine;
    const title = w === 'md' ? 'Nội Gián một mình đứng cuối!' : w ? (w === 'mc' && !v.seatsV.some(x => x.role === 'hp') ? G().ROLE.mc : G().TEAM[w]) + ' thắng!' : 'Ván kết thúc';
    const mcKill = (v.kills || []).find(k => k.role === 'mc');
    const sub = v.why === 'host' ? 'Chủ phòng kết thúc sớm' : v.why === 'empty' ? 'Không đủ người' : w === 'mc' ? 'Phản Tặc và Nội Gián đã tử trận hết' : w === 'md' ? 'Hạ cả thiên hạ, Chúa Công sau chót' : mcKill ? 'Thiên hạ đổi chủ sau ' + (v.turnNo || mcKill.turn) + ' lượt' : ''; // who and when: the "Ai hạ ai" list
    const el = endEl(v, tv), t0 = endT0(v);
    // losing has a mood: grey rain on the title strip only (never over the text below), once the roles are out
    const rain = lost && el < t0 + 6000 ? '<div class="tq-rain" aria-hidden="true">' + Array.from({ length: 22 }, (_, i) => '<i style="left:' + ((i * 37) % 100) + '%;animation-delay:calc(' + (t0 + ((i * 53) % 17) * 100) + 'ms - var(--el))"></i>').join('') + '</div>' : '';
    const art = w ? '<span class="tq-artwrap"><i class="tq-rays" aria-hidden="true"></i>' + rolePic(w, 'end') + '</span>' : '';
    const head = '<div class="tq-endhead">' + (w === 'md' ? '<div class="tq-mdsplash" aria-hidden="true">' + rolePic('md', 'splash') + '</div>' : '') + rain + art + '<div><h2 class="tq-stamp">' + title + '</h2><p class="tq-endsub">' + sub + '</p>' +
      (!tv && v.inGame && w ? '<p class="tq-mine' + (mine ? ' won' : '') + '">' + (mine ? '🎉 Bạn thắng!' : 'Bạn thua rồi… vai của bạn: ' + G().ROLE[v.myRole]) + '</p>' : '') + '</div></div>';
    const stats = v.stats || [], hid = hiddenCast(v), n = hid.length, step = endStep(n);
    const diedAt = nm => (v.kills.find(k => k.who === nm) || {}).turn || '?';
    const winr = nm => v.winners.indexOf(nm) >= 0;
    // the unmasking, the centre of the screen: every role nobody knew turns from its back to the face, the stamp slams on
    const uw = tv ? (n <= 3 ? 14 : n === 4 ? 13 : 10.5) + 'vh' : (n <= 3 ? ((window.innerHeight || 760) >= 740 ? 78 : 66) : n === 4 ? 60 : n === 5 ? 54 : 48) + 'px';
    const cards = hid.map((x, i) => '<span class="tq-uv r-' + x.role + (winr(x.name) ? ' win' : '') + (x.name === v.me ? ' me' : '') + '" style="--d:' + (END.FLIP0 + i * step) + 'ms">' +
      '<span class="tq-uvc"><span class="tq-uvs back">' + back('uvb') + '</span><span class="tq-uvs face">' + face(v, x.name, 'uvf') + '</span><em class="tq-uvst r-' + x.role + '">' + G().ROLE[x.role] + '</em></span>' +
      '<b>' + who(v, x.name) + '</b></span>').join('');
    // the ones everyone already knew (Chúa Công, the fallen): one line under the cards
    const known = stats.filter(x => hid.indexOf(x) < 0).map(x => '<span class="' + (x.alive ? '' : 'dead') + (winr(x.name) ? ' win' : '') + '">' + face(v, x.name, 'kn') + '<b>' + who(v, x.name) + '</b>' + roleChip(x.role) + '</span>').join('');
    const unveil = '<section class="tq-unveil' + (n ? '' : ' none') + '" style="--uw:' + uw + '"><h4>' + (n ? 'Lật mặt' : 'Vai của mọi người') + '</h4>' + (n ? '<div class="tq-uvrow">' + cards + '</div>' : '') + '<div class="tq-known">' + known + '</div></section>';
    const hl = [];
    if (st.top) hl.push('<li><span>Ra đòn nhiều nhất</span><b>' + who(v, st.top.name) + '</b><small>' + st.top.dealt + ' máu · ' + st.top.kills + ' mạng</small></li>');
    if (st.last) hl.push('<li class="gold"><span>' + (st.last.minHp <= 1 ? 'Trụ đến cùng' : 'Đứng vững') + '</span><b>' + who(v, st.last.name) + '</b><small>' + (st.last.minHp <= 1 ? 'từng chỉ còn 1 máu' : 'còn ' + st.last.hp + ' máu') + '</small></li>');
    if (st.seer) hl.push('<li><span>Đoán vai giỏi nhất</span><b>' + who(v, st.seer.name) + '</b><small>đúng ' + st.seer.guessOk + '/' + st.seer.guessN + '</small></li>');
    else if (st.dodge) hl.push('<li><span>Né giỏi nhất</span><b>' + who(v, st.dodge.name) + '</b><small>' + st.dodge.dodges + ' lần né</small></li>');
    const kills = (v.kills || []), moms = moments(v, tv).slice(0, tv ? Math.max(1, 5 - kills.length) : 4); // the big screen's right column holds ~6 rows
    // the phone fits one screen (390×650 at worst): the last kills always show; earlier kills and the moments that have no
    // room fold behind one ▾ row, and opened, they take the place of the unmasking and the highlights (NAM-NGU fold)
    let showK = kills.length, inlineM = moms.length;
    const L = tv ? 0 : tq.endFit[v.game] || 0;
    if (L >= 1 && moms.length) inlineM = 0;
    showK = Math.max(Math.min(1, kills.length), kills.length - Math.max(0, L - (moms.length ? 1 : 0)));
    const fold = inlineM < moms.length || showK < kills.length;
    const open = !tv && fold && tq.endOpen === v.game;
    const firstK = kills.length - showK;
    const tl = '<section class="tq-endtl"><h4>Ai hạ ai</h4><ol>' + (kills.length ? kills.map((k, i) => '<li class="r-' + k.role + (i < firstK ? ' fk' : '') + '" style="--r:' + Math.max(0, i - (open ? 0 : firstK)) + '"><span class="tq-tlk">💀 lượt ' + k.turn + '</span>' + (k.by ? '<b>' + who(v, k.by) + '</b> hạ ' : '') + '<b>' + who(v, k.who) + '</b>' + roleChip(k.role) + '</li>').join('') : '<li class="none">Không ai tử trận</li>') + '</ol></section>';
    const momsH = moms.length ? '<section class="tq-moms' + (inlineM < moms.length ? ' fm' : '') + '"><h4>Khoảnh khắc</h4><ul>' + moms.join('') + '</ul></section>' : '';
    const parts = (firstK > 0 ? [firstK + ' lượt hạ trước'] : []).concat(inlineM < moms.length ? [moms.length + ' khoảnh khắc'] : []);
    const more = fold && parts.length ? '<button class="tq-endmore" data-act="tq-endmore" aria-expanded="' + open + '">' + (open ? '▴ Thu gọn' : '▾ ' + parts.join(' · ')) + '</button>' : '';
    // frozen once drawn (data-keep): every delay counts from the start of the end (--el), so a re-render never replays it
    // past the last fold step (8 at the table): the known roles lose their faces, so they wrap onto fewer lines
    const tight = !tv && L > (moms.length ? 1 : 0) + Math.max(0, kills.length - 1);
    const wrap = '<div class="tq-end' + (tv ? ' tv' : '') + (tight ? ' tight' : '') + (w ? ' w-' + w : '') + (lost ? ' lost' : '') + (open ? ' open' : '') + (tq.endTouched === v.game && !tv ? ' calm' : '') + '" data-keep="end' + v.game + (open ? 'o' : '') + 'f' + L + (tq.endTouched === v.game ? 'c' : '') + '" style="--el:' + el + 'ms;--t0:' + t0 + 'ms;--ago:-' + el + 'ms;--kt:' + (endKillAt(v, 0) - t0) + 'ms;--ht:' + (endHlAt(v, 0) - t0) + 'ms">';
    if (tv) return wrap + '<div class="tq-endtop">' + head + '</div><div class="tq-endcols"><div class="tq-endc">' + unveil + '<ul class="tq-hl">' + hl.join('') + '</ul></div><div class="tq-endr">' + tl + momsH + '</div></div></div>';
    return wrap + head + unveil + '<ul class="tq-hl">' + hl.join('') + '</ul>' + tl + momsH + more + '</div>';
  }

  /* ---------- moments: self-removing overlays on the thing they are about (a re-render never replays them) ---------- */
  const root = tv => (tv ? '.tq-tv ' : '.pk-ph.tq ');
  const q = (tv, sel) => document.querySelector(root(tv) + sel);
  const cssName = n => (window.CSS && CSS.escape ? CSS.escape(n) : n);
  const seatEl = (name, tv) => q(tv, '.tq-seat[data-n="' + cssName(name) + '"]');
  const portEl = (name, tv) => { const s = seatEl(name, tv); return s ? s.querySelector('.tq-sport') || s : null; };
  const R = el => (el ? el.getBoundingClientRect() : null);
  function fxAt(name, tv, cls, html, ms) {
    const el = portEl(name, tv); if (!el) return;
    const r = el.getBoundingClientRect();
    const d = document.createElement('div'); d.className = 'tq-fx ' + cls + (tv ? ' tv' : '');
    d.style.cssText = 'left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + r.height / 2) + 'px;--s:' + r.width + 'px';
    if (/\bpill\b/.test(cls)) { const rg = R(q(tv, '.tq-ring')); if (rg && r.top - rg.top < (tv ? 120 : 44)) d.classList.add('below'); }
    d.innerHTML = html; document.body.appendChild(d); setTimeout(() => d.remove(), ms || 1500);
    clampIn(d);
  }
  // keep an overlay at least 8px inside the viewport (measured once, before its animation moves it)
  function clampIn(d) {
    const b = d.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight; let dx = 0, dy = 0;
    if (b.left < 8) dx = 8 - b.left; else if (b.right > W - 8) dx = W - 8 - b.right;
    if (b.top < 8) dy = 8 - b.top; else if (b.bottom > H - 8) dy = H - 8 - b.bottom;
    if (dx) d.style.left = (parseFloat(d.style.left) + dx) + 'px';
    if (dy) d.style.top = (parseFloat(d.style.top) + dy) + 'px';
  }
  // a card (or a card back) travelling from one place to another; onland runs when it arrives
  function flyR(ra, rb, tv, html, o) {
    o = o || {};
    if (!ra || !rb) return;
    const go = () => {
      const d = document.createElement('div'); d.className = 'tq-fly' + (tv ? ' tv' : '') + (o.cls ? ' ' + o.cls : ''); d.innerHTML = html; document.body.appendChild(d);
      const x0 = ra.left + ra.width / 2, y0 = ra.top + ra.height / 2, x1 = rb.left + rb.width / 2, y1 = rb.top + rb.height / 2, s0 = o.s0 || 0.8, s1 = o.s1 || 1;
      const an = d.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) translate(-50%,-50%) scale(' + s0 + ')', opacity: 0 }, { opacity: 1, offset: 0.12 },
        { transform: 'translate(' + x1 + 'px,' + y1 + 'px) translate(-50%,-50%) scale(' + s1 + ')', opacity: 1 }], { duration: o.dur || 480, easing: 'cubic-bezier(.3,.8,.35,1)', fill: 'forwards' });
      an.onfinish = () => { d.remove(); if (o.onland) o.onland(); };
    };
    if (o.delay) setTimeout(go, o.delay); else go();
  }
  // the deck deals n cards to a seat (or my hand) one by one: the deck count drops and the hand count rises as each lands
  // the deck deals n cards one by one; the render already holds them back (incAdd), each landing lets one in
  function dealTo(v, who_, n, tv, delay) {
    if (!n) return;
    incAdd(v, who_, n, tv, true);
    const mine = !tv && who_ === v.me;
    for (let i = 0; i < n; i++) setTimeout(() => {
      const deck = q(tv, '.tq-deck'), dest = mine ? q(false, '.tq-hand') : portEl(who_, tv);
      if (!deck || !dest) { incLand(tv, who_, true, v.me); return; }
      const cs = mine ? dest.querySelectorAll('.tq-card') : [], last = cs.length ? R(cs[cs.length - 1]) : null, hr = R(dest);
      let tgt = !mine ? hr : last ? { left: last.left + 23, top: last.top, width: last.width, height: last.height } : hr; // lands just right of my last card
      if (mine && last && hr) { const lim = hr.right - 58 - last.width / 2; if (tgt.left + tgt.width / 2 > lim) tgt = Object.assign({}, tgt, { left: lim - tgt.width / 2 }); } // never into the react button's gutter
      flyR(R(deck), tgt, tv, back('flyback'), { dur: 460, s0: 0.9, s1: mine ? 1 : 0.6, onland: () => incLand(tv, who_, true, v.me) });
    }, (delay || 0) + i * 160);
  }
  function bigMoment(tv, html, cls, ms) {
    const box = q(tv, '.tq-ring'); if (!box) return;
    const r = box.getBoundingClientRect();
    const d = document.createElement('div'); d.className = 'tq-moment ' + (cls || '') + (tv ? ' tv' : '');
    d.style.cssText = 'left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + r.height / 2) + 'px';
    if (!tv) d.style.maxWidth = Math.max(240, r.width - 16) + 'px'; // the phone's banners stay inside the ring
    d.innerHTML = html; document.body.appendChild(d);
    // the caption steps aside while a moment plays (it would repeat it, under it)
    const cl = 'tq-mom' + (tv ? 't' : 'p'); document.body.classList.add(cl); tq.momN = (tq.momN || 0) + 1;
    setTimeout(() => { d.remove(); if (--tq.momN <= 0) { tq.momN = 0; document.body.classList.remove('tq-momt', 'tq-momp'); } }, ms || 2400);
    clampIn(d);
  }
  // a white flash over the whole screen (the lightning)
  function flash(tv) {
    const d = document.createElement('div'); d.className = 'tq-flash' + (tv ? ' tv' : ''); d.setAttribute('aria-hidden', 'true');
    document.body.appendChild(d); setTimeout(() => d.remove(), 700);
  }
  // a grey rain over the table, once (a sad moment)
  function rainFx(tv, ms) {
    const box = q(tv, tv ? '.tq-tvring' : '.tq-ringbox'); if (!box) return;
    const r = box.getBoundingClientRect(), d = document.createElement('div'); d.className = 'tq-rain fx'; d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    d.innerHTML = Array.from({ length: 24 }, (_, i) => '<i style="left:' + ((i * 37) % 100) + '%;animation-delay:' + (((i * 53) % 17) / 20).toFixed(2) + 's"></i>').join('');
    document.body.appendChild(d); setTimeout(() => d.remove(), ms || 3000);
  }
  // which discard-pile cards an event keeps in the air (so the pile never shows a card before it lands)
  function holdsOf(e) {
    if (e.type === 'sweep') return (e.cards || []).map(c => c.id);
    if (e.type === 'play') return ['sat', 'muaten', 'quyetdau'].indexOf(e.card) >= 0 ? [] : [e.id];
    if (e.type === 'judge' && e.hit) return [e.id];
    if (e.type === 'armor' || e.type === 'save') return [e.id];
    if (e.type === 'break') return [e.id];
    if (e.type === 'equip') return [e.oldId];
    if (e.type === 'discard') return e.ids || [];
    return [];
  }
  function preHold(v, tv) {
    const evs = v.events || [], L = tv ? tq.pre : 0;
    if (!tv || !evs.length) return;
    if (!tq.rerender) { tq.pre = evs[evs.length - 1].seq; return; } // first sight of the room: nothing is in the air
    evs.forEach(e => { if (e.seq > L) hold(tv, holdsOf(e), 5000); });
    tq.pre = Math.max(L, evs[evs.length - 1].seq);
  }
  // a card that flies to a spot on the table, rests there, then goes on to the discard pile (one element, one animation)
  function flyVia(ra, mid, rb, tv, html, o) {
    o = o || {};
    if (!ra || !mid || !rb) { if (o.onland) o.onland(); return; }
    const go = () => {
      const d = document.createElement('div'); d.className = 'tq-fly' + (tv ? ' tv' : ''); d.innerHTML = html; document.body.appendChild(d);
      const c = r => (r.left + r.width / 2) + 'px,' + (r.top + r.height / 2) + 'px', T = (o.dur || 460) + (o.rest || 650) + 420, a = (o.dur || 460) / T, b = a + (o.rest || 650) / T;
      // each leg eases on its own (an easing over the whole run ate most of the rest: the card barely stopped)
      const an = d.animate([{ transform: 'translate(' + c(ra) + ') translate(-50%,-50%) scale(.8)', opacity: 0, easing: 'cubic-bezier(.3,.8,.35,1)' },
        { transform: 'translate(' + c(mid) + ') translate(-50%,-50%) scale(1)', opacity: 1, offset: a, easing: 'linear' }, { transform: 'translate(' + c(mid) + ') translate(-50%,-50%) scale(1)', opacity: 1, offset: b, easing: 'cubic-bezier(.5,0,.5,1)' },
        { transform: 'translate(' + c(rb) + ') translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: T, fill: 'forwards' });
      if (o.atMid) setTimeout(o.atMid, o.dur || 460);
      an.onfinish = () => { d.remove(); if (o.onland) o.onland(); };
    };
    if (o.delay) setTimeout(go, o.delay); else go();
  }
  const spotRect = (tv, pt) => { const r = R(q(tv, '.tq-ring')); return r && pt ? { left: r.left + r.width * pt.x / 100 - 1, top: r.top + r.height * pt.y / 100 - 1, width: 2, height: 2 } : null; };
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    evs.forEach(e => hold(tv, holdsOf(e), 5000));
    const A = K(), C = CT(), me = v.me, quiet = !tv && v.tvs, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const mine = e => [e.by, e.to, e.who, e.from, e.loser, e.winner].indexOf(me) >= 0 || (e.type === 'play' && v.pend && v.pend.all.indexOf(me) >= 0);
    // with a big screen in the room, a phone that is not in the move only gets a small nudge (the TV carries the show)
    const big = e => tv || !quiet || mine(e);
    const shake = (lvl, onMe) => { if (C && C.shake) C.shake(lvl, onMe); };
    const sm = e => (big(e) ? '' : ' small');
    const fromRect = by => (!tv && by === me && tq.from && Date.now() - tq.from.t < 4000 ? tq.from.r : R(portEl(by, tv)));
    let t = 0;
    const fin = evs.some(x => x.type === 'gameover'), skilled = {};
    evs.forEach(e => {
      const at = t, later = (f, d) => { setTimeout(f, at + (d || 0)); };
      if (e.type === 'start' || e.type === 'deal') { if (big(e)) A.sfx('deal', 0.6); }
      else if (e.type === 'picked') { if (tv) A.sfx('blip', 0.4); }
      else if (e.type === 'turn') { if (!tv && e.who === me) { A.sfx('yourturn', 0.8); buzz([60, 40, 60]); } else if (tv) A.sfx('turn', 0.4); }
      else if (e.type === 'draw') { dealTo(v, e.who, e.n, tv, at); if (big(e)) later(() => A.sfx('draw', 0.4)); t += 160 * e.n + 200; }
      else if (e.type === 'play') {
        // the card flies from the player's hand (my own: from where it sat in my hand) to the pile
        const ra = fromRect(e.by), sp = spotOf(v, tv, e.id), S = n => seatPt(v, n, tv);
        if (sp) later(() => { flyR(ra, spotRect(tv, sp), tv, card(e.card, { cls: 'sm' }), { dur: 440 }); if (big(e)) A.sfx(e.card === 'sat' ? 'flick' : 'snap', 0.7); });
        else {
          const pt = declash([e.to && e.to !== e.by ? toward(S(e.by), S(e.to), tv) : toward(S(e.by), MID, tv)], { kind: e.card, cw: tv ? (window.innerHeight || 900) * 0.1 : 44 }, tv, GEO(tv))[0]; // it rests clear of the seats, the piles and the caption
          later(() => { flyVia(ra, spotRect(tv, pt), R(q(tv, '.tq-disc')), tv, card(e.card, { cls: 'sm' }), { dur: 440, rest: e.card === 'pha' ? 900 : 650, onland: () => release(tv, [e.id]) }); if (big(e)) A.sfx('snap', 0.7); });
        }
        t += 460;
        const at2 = t, then = f => setTimeout(f, at2);
        const heavy = e.card === 'sat' && v.pend && v.pend.cardId === e.id && v.pend.dmg > 1;
        if (e.card === 'sat') then(() => { fxAt(e.to, tv, 'slash' + (heavy ? ' heavy' : '') + sm(e), '<i class="tq-slash"></i>', 900); if (big(e)) A.sfx(heavy ? 'claw' : 'attack', 0.55); if (!tv && e.to === me) { buzz([80, 40, 80]); A.sfx('targeted', 0.7); } });
        else if (e.card === 'muaten') then(() => { fxAt(e.by, tv, 'ripple muaten' + sm(e), '<i></i><i></i><i></i>', 1400); if (big(e)) { bigMoment(tv, pic('card-barbarians', '🏹', 'aoeart') + '<b>Mưa Tên!</b><small>' + who(v, e.by) + ' bắn cả bàn</small>', 'aoe', 1500); A.sfx('crackers', 0.6); shake(2, false); } if (!tv && e.by !== me) buzz([120, 50, 120]); });
        else if (e.card === 'ruou') then(() => { fxAt(e.by, tv, 'wine pill' + sm(e), pic('card-ruou', '🍶', 'wn') + '<em>Rượu!</em>', 1300); if (big(e)) A.sfx('lift', 0.6); });
        else if (e.card === 'quyetdau') then(() => { fxAt(e.by, tv, 'duel' + sm(e), bicon('quyetdau'), 1300); fxAt(e.to, tv, 'duel' + sm(e), bicon('quyetdau'), 1300); if (big(e)) { bigMoment(tv, '<div class="tq-vs">' + face(v, e.by, 'mom') + '<i>' + card('quyetdau', { cls: 'sm' }) + '</i>' + face(v, e.to, 'mom') + '</div><b>Quyết Đấu!</b><small>' + who(v, e.by) + ' thách ' + whoL(v, e.to) + '</small>', 'duel', 1800); A.sfx('claw', 0.6); shake(2, false); } if (!tv && e.to === me) buzz([60, 30, 60]); });
        else if (e.card === 'dao') { if (big(e)) then(() => A.sfx('lift', 0.5)); }
      } else if (e.type === 'hit') {
        later(() => {
          // the ladder: −1 a hit, −2 a heavy hit (Rượu, Hứa Chử), −3 the lightning
          fxAt(e.to, tv, 'hit' + (e.n > 1 ? ' big' : '') + sm(e), '<b>−' + e.n + '</b>', 1400);
          if (big(e)) A.sfx(e.n >= 3 ? 'megaBoom' : e.n === 2 ? 'explode' : 'pow', 0.7);
          if (!tv && e.to === me) { shake(e.n >= 2 ? 3 : 2, true); buzz(e.n >= 2 ? [300, 80, 200] : [200, 60, 120]); } else if (tv || e.n >= 2) shake(e.n >= 2 ? 2 : 1, false);
        }); t += 250;
      } else if (e.type === 'dodge') {
        later(() => { (e.ids || [e.id]).forEach((id, i) => { const sp = spotOf(v, tv, id); flyR(i ? R(portEl(e.who, tv)) : fromRect(e.who), sp ? spotRect(tv, sp) : R(q(tv, '.tq-disc')), tv, card((e.cards || [e.card])[i], { cls: 'sm' }), { dur: 420, delay: i * 140 }); });
          if (!skilled[e.who]) fxAt(e.who, tv, 'dodge pill' + sm(e), '<em>💨 Né!</em>', 1200); if (big(e)) A.sfx('knock', 0.6); }); t += 160;
      } else if (e.type === 'duelhit') { later(() => { (e.cards || ['sat']).forEach((c, i) => { const sp = spotOf(v, tv, (e.ids || [])[i]); flyR(i ? R(portEl(e.who, tv)) : fromRect(e.who), sp ? spotRect(tv, sp) : R(q(tv, '.tq-disc')), tv, card(c, { cls: 'sm' }), { dur: 420, delay: i * 140 }); }); fxAt(e.who, tv, 'dodge duelhit pill' + sm(e), '<em>⚔️ Sát!</em>', 1000); if (big(e)) A.sfx('snap', 0.7); }); t += 160; }
      else if (e.type === 'sweep') {
        const sp = spots(e.pend, e.cards || [], v, tv), ids = sp.map(c => c.id), disc = R(q(tv, '.tq-disc'));
        if (!disc || !sp.length) release(tv, ids);
        else sp.forEach((c, i) => flyR(spotRect(tv, c), disc, tv, card(c.t, { cls: 'sm' }), { dur: 380, delay: i * 70, s0: 1, s1: 1, onland: i === sp.length - 1 ? () => release(tv, ids) : null }));
        if (big(e)) A.sfx('fold', 0.35);
      }
      else if (e.type === 'duelend') { later(() => { fxAt(e.winner, tv, 'win pill' + sm(e), '<em>Thắng!</em>', 1300); }); }
      else if (e.type === 'heal') { later(() => { fxAt(e.who, tv, 'heal' + sm(e), '<b>+' + e.n + '</b>', 1300); if (big(e)) A.sfx('coin', 0.5); }); }
      else if (e.type === 'save') {
        // level 2: a golden splash behind the portrait, the heart pops back in, shake 2 (the card itself went to the pile)
        later(() => { fxAt(e.who, tv, 'save lvl2 pill', '<i class="tq-ssplash"></i><i class="tq-heartpop"></i><em>' + (e.how === 'ruou' ? '🍶' : '🍑') + (e.hp > 0 ? ' Thoát chết!' : '') + '</em>', 1900);
          if (big(e)) { A.sfx('saved', 0.8); shake(2, !tv && e.who === me); } if (!tv && e.who === me) buzz([40, 30, 40, 30, 120]); }); t += 700; }
      else if (e.type === 'death') {
        later(() => {
          fxAt(e.who, tv, 'death' + sm(e), pic('fx-death', '💀', 'deathfx'), 2200);
          // level 2, a kill: the table dims, the fallen general's big card, the role stamp slams on, shake 2
          // level 3, Chúa Công's fall or the kill that ends the game: the splash behind it, megaBoom, then the end screen
          const top = e.role === 'mc' || fin, mcT = e.role === 'mc';
          if (big(e) || top) bigMoment(tv, (top ? pic('fx-death', '', 'splash') : '') + '<span class="tq-dpair">' + face(v, e.who, 'mom') + rolePic(e.role, 'mom badge') + '</span><div><b>' + (mcT ? 'Chúa Công tử trận!' : who(v, e.who) + ' tử trận') + '</b><small>' +
            (mcT ? who(v, e.who) : 'là <em class="tq-rc r-' + e.role + '">' + G().ROLE[e.role] + '</em>') + (e.by ? ' · bởi ' + whoL(v, e.by) : '') + '</small></div>', 'death r-' + e.role + (top ? ' final' : ''), top ? 2800 : 2600);
          if (big(e) || top) { A.sfx(top ? 'megaBoom' : 'explode', 0.7); shake(top ? 3 : 2, !tv && e.who === me); if (top) flash(tv); }
          if (!tv && e.who === me) buzz([300, 100, 300]);
        }, 300); t += 2900; // what comes next (the reward, the penalty, the end) waits for the banner to go
      } else if (e.type === 'equip') {
        const ra = fromRect(e.who), slot = G().CARDS[e.card].eq;
        later(() => {
          const s = seatEl(e.who, tv), dest = s && (s.querySelector('.tq-eq[data-k="' + slot + '"]') || s.querySelector('.tq-sport'));
          let ghost = null;
          if (dest && dest.classList.contains('tq-eq')) {
            dest.animate([{ opacity: 0 }, { opacity: 0, offset: 0.99 }, { opacity: 1 }], { duration: 480 });
            if (e.old) { const r = R(dest); ghost = document.createElement('div'); ghost.className = 'tq-eqold' + (tv ? ' tv' : ''); ghost.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px'; ghost.innerHTML = pic(cardFile(e.old), CARD_EMO[e.old], 'eqi'); document.body.appendChild(ghost); }
          }
          flyR(ra, R(dest), tv, card(e.card, { cls: 'sm' }), { dur: 480, s1: 0.45, onland: () => {
            if (ghost) { const g = ghost; g.classList.add('off'); setTimeout(() => g.remove(), 520); }
            release(tv, [e.oldId]);
            if (dest) dest.animate([{ transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.3,1.6,.5,1)' }); } });
          if (big(e)) A.sfx('chip', 0.6);
        }); t += 480;
      }
      else if (e.type === 'steal') {
        incAdd(v, e.by, 1, tv, false);
        tq.cap[side(tv)] = { html: who(v, e.by) + ' trộm ' + (e.card && !tv && (e.from === me || e.by === me) ? esc(cname(e.card)) + ' ' : '1 lá ') + 'của ' + whoL(v, e.from), until: Date.now() + at + 1800 }; setTimeout(() => redraw(tv), at + 1830);
        later(() => {
          const dest = !tv && e.by === me ? R(q(false, '.tq-hand')) : R(portEl(e.by, tv));
          const src = !tv && e.from === me ? R(q(false, '.tq-hand')) : R(portEl(e.from, tv));
          flyR(src, dest, tv, e.card ? card(e.card, { cls: 'sm' }) : back('flyback'), { dur: 560, onland: () => incLand(tv, e.by, false, me) });
          fxAt(e.from, tv, 'nudge pill' + sm(e), '<em>' + (e.card && !tv && e.from === me ? '−' + esc(cname(e.card)) : '−1 lá') + '</em>', 1400);
          if (big(e)) A.sfx('steal', 0.6); if (!tv && e.from === me) { buzz([60]); shake(1, true); }
        }); t += 300;
      } else if (e.type === 'break') {
        const slot = e.what && e.what !== 'hand' ? e.what : null;
        tq.cap[side(tv)] = { html: who(v, e.by) + ' phá ' + (e.card ? esc(cname(e.card)) + ' ' : '1 lá ') + 'của ' + whoL(v, e.from), until: Date.now() + at + 2200 }; setTimeout(() => redraw(tv), at + 2230);
        later(() => { fxAt(e.from, tv, 'brkburst' + sm(e), '<b>💥</b>', 1100); if (!tv && e.from === me) { shake(2, true); buzz([90, 40, 90]); } else if (tv) shake(1, false); }, 560);
        if (slot) { tq.brk[side(tv) + ':' + e.from] = { slot, t: e.card, until: Date.now() + at + 1500 }; setTimeout(() => redraw(tv), at + 1530); }
        later(() => { if (!slot) fxAt(e.from, tv, 'shatter' + sm(e), card(e.card, { cls: 'sm' }), 1300); if (big(e)) A.sfx('crash', 0.45); if (!tv && e.from === me) { buzz([60]); shake(1, true); } }, 60);
        setTimeout(() => release(tv, [e.id]), at + 1500); t += 300;
      } else if (e.type === 'discard') {
        const n = e.n;
        const ids = e.ids || [];
        later(() => { const src = !tv && e.who === me ? R(q(false, '.tq-hand')) : R(portEl(e.who, tv)), disc = R(q(tv, '.tq-disc'));
          if (!disc) { release(tv, ids); return; }
          for (let i = 0; i < n; i++) { const t_ = tOf(v, ids[i]); flyR(src, disc, tv, t_ ? card(t_, { cls: 'sm' }) : back('flyback'), { dur: 420, delay: i * 120, onland: () => release(tv, [ids[i]]) }); }
          if (big(e)) A.sfx('fold', 0.4); });
      }
      else if (e.type === 'skill') {
        // a skill fires: the golden swirl and its name on the general (a nudge; the big screen also names the general)
        // the swirl only for a skill that changed the outcome (Uy Chấn forcing 2 Né, Long Thương, Nhân Tâm, Cuồng Lực's −2);
        // the steady ones (Thần Toán's draw, Mưu Bá, Gầm Thét, Thần Tiễn) get a small float. Never two swirls at once: queued.
        const H = heroOf(e.sk), heavy = e.sk === 'huchu', swirl = SWIRL.indexOf(e.sk) >= 0; skilled[e.who] = 1;
        if (swirl) {
          const k = side(tv), start = Date.now() + at, wait = Math.max(0, (tq.swq[k] || 0) - start); tq.swq[k] = start + wait + 1450;
          later(() => { fxAt(e.who, tv, 'skill' + sm(e), pic('fx-skill', '✨', 'skfx') + '<em>' + esc(H.sk) + '</em>' + (tv ? '<small>' + esc(H.name) + '</small>' : ''), 1500);
            if (big(e)) A.sfx(heavy ? 'roar' : 'ding', heavy ? 0.45 : 0.5); }, wait);
        } else later(() => { fxAt(e.who, tv, 'skf pill' + sm(e), '<em>✨ ' + esc(H.sk) + '</em>', 1300); if (big(e)) A.sfx('blip', 0.35); });
      } else if (e.type === 'judgeset') {
        later(() => { const s_ = seatEl(e.who, tv), dest = s_ && (s_.querySelector('.tq-eq[data-k="judge"]') || s_.querySelector('.tq-sport'));
          if (dest && dest.classList.contains('tq-eq')) dest.animate([{ opacity: 0 }, { opacity: 0, offset: 0.99 }, { opacity: 1 }], { duration: 480 });
          flyR(fromRect(e.who), R(dest), tv, card('samset', { cls: 'sm' }), { dur: 480, s1: 0.45 }); if (big(e)) A.sfx('fuse', 0.5); }); t += 480;
      } else if (e.type === 'judge') {
        if (e.hit) {
          // rare and it hurts: the bolt over the whole table, a white flash, the victim's seat burns
          later(() => { bigMoment(tv, pic('card-lightning', '⚡', 'boltart') + '<b>Sét đánh!</b><small>' + who(v, e.who) + ' mất 3 máu</small>', 'bolt', 1700); flash(tv); fxAt(e.who, tv, 'boltfx', '<i></i>', 1000);
            A.sfx('megaBoom', 0.7); shake(3, !tv && e.who === me); if (!tv && e.who === me) buzz([300, 100, 300]); });
          t += 1700;
        } else {
          // the bolt itself moves on (the lightning face, not a card back); its chip shows on the next seat only when it lands
          later(() => { const a = R(portEl(e.who, tv)), s_ = seatEl(e.to, tv), chip = s_ && s_.querySelector('.tq-eq[data-k="judge"]'), b = R(chip || portEl(e.to, tv));
            fxAt(e.who, tv, 'nudge pill' + sm(e), '<em>⚡ Thoát sét</em>', 1300);
            if (chip) chip.animate([{ opacity: 0 }, { opacity: 0, offset: 0.98 }, { opacity: 1 }], { duration: 260 + 640 });
            flyR(a, b, tv, '<i class="tq-boltfly">' + pic('card-lightning', '⚡', 'eqi') + '</i>', { dur: 640, delay: 260, s0: 0.7, s1: 0.5, onland: () => { if (chip) chip.animate([{ transform: 'scale(1.7)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.3,1.6,.5,1)' }); } });
            if (big(e)) A.sfx('fuse', 0.4); });
          t += 900;
        }
      } else if (e.type === 'armor') {
        tq.brk[side(tv) + ':' + e.who] = { slot: 'giap', t: 'giap', until: Date.now() + at + 1300 }; setTimeout(() => redraw(tv), at + 1330);
        later(() => { fxAt(e.who, tv, 'armorfx pill' + sm(e), pic('card-armor', '🦺', 'arm') + '<em>Giáp đỡ!</em>', 1300); if (big(e)) A.sfx('blocked', 0.6); if (!tv && e.who === me) buzz([60, 30, 60]); }); t += 300;
      }
      else if (e.type === 'reward') { later(() => { fxAt(e.who, tv, 'reward pill' + sm(e), '<em>+' + e.n + ' lá</em>', 1400); if (big(e)) A.sfx('give', 0.6); }); dealTo(v, e.who, e.n, tv, at + 200); t += 160 * e.n + 400; }
      else if (e.type === 'penalty') { later(() => { fxAt(e.who, tv, 'penalty pill', '<em>Mất hết bài</em>', 1800); bigMoment(tv, rolePic('mc', 'mom') + '<div><b>Giết nhầm Trung&nbsp;Thần!</b><small>Chúa Công ' + who(v, e.who) + ' mất hết bài và trang bị</small></div>', 'death penalty r-mc', 2600); A.sfx('miss', 0.8); rainFx(tv, 3000); shake(2, !tv && e.who === me); }); t += 2400; }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(me) >= 0, lost = !tv && v.inGame && !won && e.win, loud = tv || !quiet;
        const lead = t + 400, hid = hiddenCast(v), t0 = endT0(v);
        tq.hold[v.game] = Date.now() + lead; // the last blow plays out on the table, then the end screen
        tq.born['end' + v.game + (tv ? 't' : '')] = tq.hold[v.game]; // the reveal's clock starts with the screen
        setTimeout(() => { if (loud || won || lost) A.sfx('thump', 0.6); }, lead + 120);
        const step = endStep(hid.length), base = tv ? '.tq-tv' : '.pk-ph.tq', on = loud || won || lost;
        hid.forEach((x, i) => {
          setTimeout(() => { if (on) A.sfx('flip', 0.7); }, lead + END.FLIP0 + i * step + 200);
          setTimeout(() => { if (on) A.sfx('thump', 0.6); if (C && C.slam) C.slam(document.querySelectorAll(base + ' .tq-uvst')[i], x.role === 'md' ? 2 : 1); if (on && i === hid.length - 1 && (x.role === 'md' || x.role === 'pd')) setTimeout(() => A.sfx('gong', 0.45), 140); }, lead + END.FLIP0 + i * step + 480);
        });
        (v.kills || []).slice(0, 6).forEach((k, r) => setTimeout(() => { if (on) A.sfx('knock', 0.35); }, lead + endKillAt(v, r) + 80));
        setTimeout(() => { if (on) A.sfx('chip', 0.5); }, lead + endHlAt(v, 0) + 100);
        setTimeout(() => {
          if (lost) { A.sfx('miss', 0.8); return; }
          if (loud || won) A.sfx('win', 0.8);
          if ((tv || won) && C && C.confetti) C.confetti(110);
        }, lead + t0);
      }
    });
  }

  /* ---------- taps ---------- */
  function send(ctx, m) { ctx.send(m); }
  const GUESS = [null, 'hp', 'pd', 'md'];
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'tq-guide') { tq.guide = !tq.guide; ctx.render(); return; }
    if (a === 'tq-endmore' && v) { tq.endOpen = tq.endOpen === v.game ? null : v.game; tq.endTouched = v.game; K().sfx('tick', 0.4); ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    const A = K();
    if (a === 'tq-pick') { A.sfx('flip', 0.6); send(ctx, { type: 'pick', hero: el.dataset.hero }); return; }
    if (a === 'tq-look') { const id = +el.dataset.id; tq.sel = tq.sel === id ? null : id; tq.look = null; A.sfx('flip', 0.3); ctx.render(); return; }
    if (a === 'tq-card') {
      const id = +el.dataset.id, c = v.hand.find(x => x.id === id); if (!c) return;
      tq.from = { r: el.getBoundingClientRect(), t: Date.now() };
      if (v.myResp) {
        if (v.myResp.types.indexOf(c.t) < 0) return;
        if (v.myResp.k === 1) { A.sfx('knock', 0.5); send(ctx, { type: 'resp', ids: [id] }); return; }
        const i = tq.drop.indexOf(id); if (i >= 0) tq.drop.splice(i, 1); else tq.drop.push(id);
        if (tq.drop.length === v.myResp.k) { send(ctx, { type: 'resp', ids: tq.drop.slice() }); tq.drop = []; }
        ctx.render(); return;
      }
      if (v.mustDrop) {
        const i = tq.drop.indexOf(id), lim = v.mustDrop;
        if (i >= 0) tq.drop.splice(i, 1); else if (tq.drop.length < lim) tq.drop.push(id);
        A.sfx('flip', 0.3); ctx.render(); return;
      }
      if (!v.myTurn || v.sub !== 'play') return;
      tq.sel = tq.sel === id ? null : id; tq.tgt = null; tq.what = null; tq.look = null; A.sfx('flip', 0.3); ctx.render(); return;
    }
    if (a === 'tq-use') { const c = selCard(v); if (c) useCard(v, c, ctx); return; }
    if (a === 'tq-seat') {
      const n = el.dataset.name, x = seatOf(v, n); if (!x) return;
      if (canGuess(v, x)) { const cur = (v.myGuess || {})[n] || null, next = GUESS[(GUESS.indexOf(cur) + 1) % GUESS.length]; A.sfx('flip', 0.4); send(ctx, { type: 'guess', who: n, role: next }); return; }
      const c = selCard(v);
      if (c && v.myTurn && v.sub === 'play' && targets(v, c.t).indexOf(n) >= 0) {
        if (tq.tgt === n && !(c.t === 'trom' || c.t === 'pha')) { fire(v, c, ctx); return; }
        tq.tgt = n; tq.what = null; tq.look = null;
        if ((c.t === 'trom' || c.t === 'pha') && !SLOTS.some(k => x.eq[k])) tq.what = 'hand';
        A.sfx('flip', 0.4); ctx.render(); return;
      }
      tq.look = tq.look === n ? null : n; ctx.render(); return;
    }
    if (a === 'tq-take') { tq.what = el.dataset.what; A.sfx('flip', 0.3); ctx.render(); return; }
    if (a === 'tq-go') { const c = selCard(v); if (c && tq.tgt) fire(v, c, ctx); return; }
    if (a === 'tq-cancel') { tq.tgt = null; tq.what = null; tq.sel = null; tq.drop = []; ctx.render(); return; }
    if (a === 'tq-resp') {
      if (el.dataset.no) { A.sfx('thump', 0.4); send(ctx, { type: 'resp', ids: [] }); return; }
      if (v.myResp && v.myResp.ids) { A.sfx('knock', 0.5); const c = v.hand.find(x => x.id === v.myResp.ids[0]), ce = c && document.querySelector('.pk-ph.tq .tq-card[data-id="' + c.id + '"]'); if (ce) tq.from = { r: ce.getBoundingClientRect(), t: Date.now() }; send(ctx, { type: 'resp', ids: v.myResp.ids }); }
      return;
    }
    if (a === 'tq-end') { A.sfx('knock', 0.4); tq.sel = null; tq.tgt = null; send(ctx, { type: 'end' }); return; }
    if (a === 'tq-drop') { if (tq.drop.length !== v.mustDrop) return; A.sfx('fold', 0.5); send(ctx, { type: 'discard', ids: tq.drop.slice() }); tq.drop = []; return; }

  }
  function fire(v, c, ctx) {
    const m = { type: 'play', id: c.id, to: tq.tgt };
    if (c.t === 'trom' || c.t === 'pha') m.what = tq.what || 'hand';
    const ce = document.querySelector('.pk-ph.tq .tq-card[data-id="' + c.id + '"]'); if (ce) tq.from = { r: ce.getBoundingClientRect(), t: Date.now() };
    K().sfx(c.t === 'sat' ? 'flick' : 'snap', 0.6);
    ctx.send(m); tq.sel = null; tq.tgt = null; tq.what = null; ctx.render();
  }
  function useCard(v, c, ctx) {
    const def = G().CARDS[c.t];
    const ce = document.querySelector('.pk-ph.tq .tq-card[data-id="' + c.id + '"]'); if (ce) tq.from = { r: ce.getBoundingClientRect(), t: Date.now() };
    K().sfx(def.eq ? 'chip' : 'snap', 0.6);
    ctx.send({ type: 'play', id: c.id }); tq.sel = null; tq.tgt = null; ctx.render();
  }
  // hold the role card to peek (let go and it hides)
  (function holdRole() {
    if (typeof document === 'undefined') return;
    document.addEventListener('pointerdown', e => { const h = e.target.closest && e.target.closest('[data-tqpeek]'); if (!h) return; e.preventDefault(); tq.peek = true; K().sfx('flip', 0.5); if (tq.render) tq.render(); });
    const off = () => { if (!tq.peek) return; tq.peek = false; if (tq.render) tq.render(); };
    document.addEventListener('pointerup', off); document.addEventListener('pointercancel', off);
    window.addEventListener('blur', off); document.addEventListener('visibilitychange', off);
    document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('[data-tqpeek]')) e.preventDefault(); });
  })();

  // ---- recording driver hooks (test/record.mjs GEN_AUTO) ----
  // how long the moves' animations need: mirrors the event chain in events() plus the tail of the last flight/banner
  let recSeq = -1;
  // step: when the next animation in the chain may start (the same offsets events() uses); tail: how long the last one stays up
  function recStep(e) {
    switch (e.type) {
      case 'draw': return 160 * (e.n || 1) + 200;
      case 'reward': return 160 * (e.n || 1) + 400;
      case 'death': return 300 + 2900; // the banner has to go before anything else moves
      case 'judge': return e.hit ? 1700 : 900;
      case 'judgeset': return 480;
      case 'armor': return 300;
      case 'penalty': return 2400;
      case 'save': return 700;
      case 'steal': case 'equip': return 460;
      case 'sweep': return 120 + 70 * ((e.cards || []).length || 1);
      case 'play': return e.card === 'quyetdau' ? 1800 : 250; // the duel moment reads before the first answer
      case 'deal': case 'picked': case 'start': return 1200;
      default: return 120;
    }
  }
  function recTail(e) {
    return ({ draw: 460, reward: 660, steal: 520, hit: 900, dodge: 700, duelhit: 700, heal: 700, save: 900, play: 700, discard: 420, skill: 1100, judge: 1600, armor: 1000, sweep: 380, break: 1500 })[e.type] || 0;
  }
  function recGapFor(S, m) {
    const base = ({ resp: 900, end: 600, pick: 900, discard: 900 })[m.type] || 1250;
    const evs = (S.events || []).filter(e => e.seq > recSeq), list = recSeq < 0 ? evs.slice(-3) : evs;
    if (evs.length) recSeq = evs[evs.length - 1].seq;
    const need = list.reduce((a, e) => a + recStep(e), 0) + list.reduce((a, e) => Math.max(a, recTail(e)), 0) + 200;
    return Math.min(6000, Math.max(base, need));
  }
  // drive Nam's move through the real buttons: one tap per step, each on the freshly rendered phone
  function recTap(m, S) {
    const P = '.pk-ph.tq ', el = sel => document.querySelector(P + sel);
    const cardSel = id => '[data-act="tq-card"][data-id="' + id + '"]', seatSel = n => '[data-act="tq-seat"][data-name="' + String(n).replace(/"/g, '\\"') + '"]';
    let steps = null;
    if (m.type === 'pick') steps = ['[data-act="tq-pick"][data-hero="' + m.hero + '"]'];
    else if (m.type === 'end') steps = ['[data-act="tq-end"]'];
    else if (m.type === 'discard') steps = m.ids.map(cardSel).concat('[data-act="tq-drop"]');
    else if (m.type === 'resp') steps = m.ids.length ? m.ids.map(cardSel) : ['[data-act="tq-resp"][data-no="1"]'];
    else if (m.type === 'play') {
      steps = [cardSel(m.id)];
      if (m.to) { steps.push(seatSel(m.to)); if (m.what) steps.push('[data-act="tq-take"][data-what="' + m.what + '"]'); steps.push('[data-act="tq-go"]'); }
      else steps.push('[data-act="tq-use"]');
    }
    if (!steps || !el(steps[0])) return false; // not on screen (a card still in flight): the driver acts through the engine
    const seq0 = S.seq;
    let i = 0;
    const next = () => {
      const F = window.__fake;
      if (F && F.S.seq !== seq0) return; // the move already went through
      const b = el(steps[i]);
      if (!b || b.disabled) { if (F) F.act('Nam', m); return; } // the screen disagrees with the move: fall back, never stall
      b.click(); i++;
      if (i < steps.length) setTimeout(next, 280);
    };
    next();
    return true;
  }

  window.TamQuocUI = {
    phone, tvHTML, onAct, phoneModal, recGapFor, recTap, recGap: 1000, // Nam's own taps: GEN_AUTO waits recGap + 600 after each (a 4-tap play needs ~0.9 s)
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    // the watermark moves before the events run: a redraw from inside them re-enters here with nothing new
    tvEvents: (evs, v, first, rerender) => { if (rerender) tq.rerender = rerender; const L0 = tq.seen || 0, news = evs.filter(e => e.seq > L0); tq.seen = evs.length ? evs[evs.length - 1].seq : L0; if (first) tq.pre = tq.seen; events(news, v, null, first, true); if (news.length && !first) Promise.resolve().then(() => redraw(true)); else Promise.resolve().then(() => reMeasure(true)); },
    lobbyOptsHTML: (v, attr) => { const o = v.tqOpts || {}, Rw = (k, l, list) => CT().optsRow(v, attr, k, l, list, o); return '<div class="pk-opts">' + Rw('turnSec', 'Mỗi lượt', [[0, 'Tắt'], [30, '30s'], [45, '45s'], [60, '60s']]) + '</div>'; },
    rulesHTML: rules,
    // chat/chat.js: the sunset camp; war-banner red mine, silk theirs
    chatTheme: { accent: '#f4a259', mine: '#8c1c13', mineInk: '#ffe9c7', theirs: '#fdf0d5', theirsInk: '#3a1a0c', overlay: 'linear-gradient(rgba(38,14,22,.5), rgba(20,8,12,.9))' },
    // a picture that fails is retried once (a hiccup must not hide the art for the whole session); the second failure keeps the fallback
    _miss: img => { const m = miss(), k = img.getAttribute('src').replace(/&r=1$/, ''); m[k] = (m[k] || 0) + 1; if (m[k] < 2) setTimeout(() => { if (img.isConnected) img.src = k + '&r=1'; }, 700); else img.remove(); },
    _peek: on => { tq.peek = !!on; if (tq.render) tq.render(); }, // test harness: hold the role card
    // test harness: draw the end screen again as if it began ms ago (shots of the reveal mid-way)
    _endAt: ms => { Object.keys(tq.born).forEach(k => { if (k.indexOf('end') === 0) tq.born[k] = Date.now() - (ms || 0); }); document.querySelectorAll('.tq-end').forEach(e => e.remove()); redraw(false); redraw(true); }
  };
})();
