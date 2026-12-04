/* Giang Hồ: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   Phone: my hero, máu and role card (hold it to peek) on top; the table as a ring of seats (me at the bottom, the next
   player on my right), each with portrait, máu, cards in hand (a card back + the count), gear (mini card faces, the weapon
   with its range) and the distance from me (the only round badge); the pile in the middle; my hand as one row of cards.
   Tap a card, the seats it can hit light up; tap a seat to aim (the hint names its hero), then the bar confirms.
   When I am attacked, the answer (Đỡ / Chịu đòn) is the bar with a short clock. Every card travels: plays fly to the
   pile, draws fly from the deck one by one, gear flies to its slot.
   Big screen: the same ring, big, with each hero's name and power under the seat; the clock on top; a log ribbon at the
   bottom left (clear of the host controls). The end tells the story: every role, the kills in order, the best moments.
   The shell routes data-act="gh-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const CT = () => window.CardTable;
  const G = () => window.GiangHo;
  const ART = 'art/giangho/', AV = '?v=1';
  const gh = { inc: {}, incD: {}, incIds: [], incT: 0, sel: null, tgt: null, what: null, look: null, drop: [], monk: false, guide: false, peek: false, seen: 0, born: {}, hold: {}, render: null, from: null };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const born = key => { const t = gh.born[key] || (gh.born[key] = Date.now()); return Date.now() - t; };
  // cards still flying (a draw, the +3 reward, a steal): the hand and the counts leave them out until each one lands
  const side = tv => (tv ? 't' : 'p');
  const incN = (tv, n) => (gh.inc[side(tv) + ':' + n] || 0);
  const incDeck = tv => (gh.incD[side(tv)] || 0);
  function incAdd(v, name, n, tv, fromDeck) {
    if (!n) return;
    const k = side(tv) + ':' + name; gh.inc[k] = (gh.inc[k] || 0) + n;
    if (fromDeck) gh.incD[side(tv)] = incDeck(tv) + n;
    if (!tv && name === v.me && v.hand) { const free = v.hand.filter(c => gh.incIds.indexOf(c.id) < 0).slice(-n); gh.incIds = gh.incIds.concat(free.map(c => c.id)); }
    gh.incT = Date.now() + 9000;
  }
  function incLand(tv, name, fromDeck, me) {
    const k = side(tv) + ':' + name;
    if (gh.inc[k] > 0) gh.inc[k]--;
    if (fromDeck && incDeck(tv) > 0) gh.incD[side(tv)]--;
    if (!tv && name === me && gh.incIds.length) gh.incIds.shift();
    if (tv) window.dispatchEvent(new Event('resize')); else if (gh.render) gh.render();
  }
  const incCheck = () => { if (gh.incT && Date.now() > gh.incT) { gh.inc = {}; gh.incD = {}; gh.incIds = []; gh.incT = 0; } };
  const miss = () => (window.__ghMiss = window.__ghMiss || {});
  // a painted picture with its fallback underneath (the art drops in later without moving anything)
  function pic(file, emo, cls) {
    const src = ART + file + '.webp' + AV;
    return '<span class="gh-pic ' + (cls || '') + '"><i class="gh-emo" aria-hidden="true">' + emo + '</i>' +
      ((miss()[src] || 0) >= 2 ? '' : '<img src="' + src + '" alt="" draggable="false" onerror="GiangHoUI._miss(this)">') + '</span>';
  }
  const bicon = t => '<span class="gh-bi">' + pic(cardFile(t), '', 'face') + '</span>'; // a painted card face as a button icon
  const back = cls => pic('card-back', '', 'back ' + (cls || '')); // the fallback is the painted red back itself
  const HERO_EMO = { kiemkhach: '🗡️', nuhiep: '🌸', hoathuong: '📿', thany: '🌿', cungthu: '🏹', daotac: '🥷', tuuquy: '🍶', vosu: '👊' };
  const SHORT = { kiemkhach: 'Chém tùy ý', nuhiep: 'Chém thay Đỡ', hoathuong: 'Bỏ 2 lá hồi 1 máu', thany: 'Rượu cho người khác', cungthu: 'Tầm đánh +1', daotac: 'Móc bài đầu lượt', tuuquy: 'Rượu hồi 2 máu', vosu: 'Quyết Đấu: đối thủ ra 2 Chém' };
  const nb = t => String(t).replace(/ (\S+)$/, '\u00a0$1'); // the last two words stay together
  const ROLE_EMO = { mc: '👑', hp: '🛡️', pd: '🗡️', md: '😈' };
  const ROLE_GOAL = { mc: 'Sống sót, hạ hết Phản Đồ và Ma Đầu.', hp: 'Bảo vệ Minh Chủ, hạ hết Phản Đồ và Ma Đầu.', pd: 'Hạ Minh Chủ.', md: 'Đứng cuối cùng: hạ mọi người, Minh Chủ sau chót.' };
  const CARD_EMO = { chem: '⚔️', do: '🛡️', ruou: '🍶', amkhi: '✴️', loanchien: '🌪️', trom: '🤏', pha: '💣', quyetdau: '🤺', tiecruou: '🍻', tinhbao: '📜',
    doandao: '🔪', kiem: '🗡️', thuong: '🔱', cung: '🏹', no: '🎯', nguao: '🐎', khinhcong: '🪶' };
  const KIND = t => (['chem', 'amkhi', 'loanchien', 'quyetdau'].indexOf(t) >= 0 ? 'atk' : ['do', 'ruou', 'tiecruou'].indexOf(t) >= 0 ? 'def' : ['trom', 'pha', 'tinhbao'].indexOf(t) >= 0 ? 'trick' : 'gear');
  const SLOTS = ['w', 'nguao', 'khinhcong'];
  const cardFile = t => (G().CARDS[t].eq ? 'eq-' : 'card-') + t;
  const cname = t => G().CARDS[t].name;
  const heroOf = id => (id && G().HEROES[id]) || G().PLAIN;
  const heroPic = (id, cls) => id ? pic('hero-' + id, HERO_EMO[id] || '🥋', 'hero ' + (cls || '')) : '<span class="gh-pic hero none ' + (cls || '') + '"><i class="gh-emo">🥋</i></span>';
  const rolePic = (r, cls) => pic('role-' + (r === 'mc' ? 'minhchu' : r === 'hp' ? 'hophap' : r === 'pd' ? 'phando' : 'madau'), ROLE_EMO[r], 'role ' + (cls || ''));
  const roleChip = r => r ? '<em class="gh-rc r-' + r + '">' + G().ROLE[r] + '</em>' : '';
  const hearts = (hp, max) => '<span class="gh-hearts" aria-label="' + hp + ' trên ' + max + ' máu">' + Array.from({ length: max }, (_, i) => '<i class="' + (i < hp ? 'on' : 'off') + '">♥</i>').join('') + '</span>';
  const seatOf = (v, n) => (v.seatsV || []).find(x => x.name === n) || null;
  const who = (v, n) => (n === v.me ? 'Bạn' : esc(n));
  const whoL = (v, n) => (n === v.me ? 'bạn' : esc(n));
  // a seat's face: the hero portrait, or (heroes off) the player's own avatar in the same frame
  const face = (v, n, cls) => { const x = seatOf(v, n); return x && x.hero ? heroPic(x.hero, cls) : '<span class="gh-pic hero none ' + (cls || '') + '">' + K().av(n) + '</span>'; };
  const heroLine = (v, n) => { const x = seatOf(v, n), h = heroOf(x && x.hero); return esc(h.name) + ': ' + esc(x && x.hero ? SHORT[x.hero] : 'không tuyệt kỹ'); };

  /* ---------- a card ---------- */
  function card(t, o) {
    o = o || {};
    const c = G().CARDS[t], tag = o.act ? 'button' : 'span';
    return '<' + tag + ' class="gh-card k-' + KIND(t) + ' t-' + t + (o.cls ? ' ' + o.cls : '') + '"' + (o.act ? ' data-act="' + o.act + '" data-id="' + o.id + '"' : '') + (o.style ? ' style="' + o.style + '"' : '') + '>' +
      pic(cardFile(t), CARD_EMO[t], 'face') + (c.range ? '<b class="gh-rng">' + c.range + '</b>' : '') + '<b class="gh-cn">' + esc(c.name) + '</b>' + (o.mark || '') + '</' + tag + '>';
  }
  // gear in front of a seat: mini card faces; the weapon carries its range big, the mounts their ±1
  const MOUNT = { nguao: '+1', khinhcong: '−1' };
  const eqIcons = eq => SLOTS.filter(k => eq[k]).map(k => '<span class="gh-eq k-' + k + '" data-k="' + k + '" title="' + esc(cname(eq[k])) + '">' + pic(cardFile(eq[k]), CARD_EMO[eq[k]], 'eqi') +
    '<b>' + (k === 'w' ? G().CARDS[eq[k]].range : MOUNT[k]) + '</b></span>').join('');
  const handCount = n => '<span class="gh-cnt" title="Lá trên tay"><i class="gh-cb"></i><b>' + n + '</b></span>';

  /* ---------- what the selected card can do ---------- */
  function targets(v, t) {
    const me = seatOf(v, v.me), out = [];
    if (!me || !t) return out;
    v.seatsV.forEach(x => {
      if (!x.alive || x.name === v.me) return;
      const n = x.cards + SLOTS.filter(k => x.eq[k]).length;
      if (t === 'chem' && v.canChem && x.inRange) out.push(x.name);
      else if (t === 'trom' && x.near && n) out.push(x.name);
      else if (t === 'pha' && n) out.push(x.name);
      else if (t === 'quyetdau') out.push(x.name);
      else if (t === 'ruou' && v.myHero === 'thany' && x.hp < x.max) out.push(x.name);
    });
    return out;
  }
  function playable(v, c) {
    const me = seatOf(v, v.me), t = c.t, def = G().CARDS[t];
    if (!me || !v.myTurn || v.sub !== 'play') return false;
    if (t === 'do') return false;
    if (t === 'ruou') return me.hp < me.max || targets(v, 'ruou').length > 0;
    if (def.eq && def.eq !== 'w') return !me.eq[def.eq];
    if (def.aim) return targets(v, t).length > 0;
    return true;
  }
  const needsTarget = (v, t) => !!G().CARDS[t].aim || (t === 'ruou' && v.myHero === 'thany' && seatOf(v, v.me).hp >= seatOf(v, v.me).max);
  const selCard = v => (gh.sel != null ? v.hand.find(c => c.id === gh.sel) || null : null);
  const canGuess = (v, x) => v.inGame && !v.myAlive && v.stage === 'play' && v.phase === 'play' && x.alive && x.name !== v.me && x.name !== v.mc;

  /* ---------- the ring ---------- */
  function seatPos(v, i, tv, pick) {
    const n = v.order.length, mi = Math.max(0, v.order.indexOf(v.me)), k = (i - (tv ? 0 : mi) + n) % n;
    const a = (90 - k * 360 / n) * Math.PI / 180, rx = tv ? 41 : 36, ry = tv ? 35 : pick ? 32 : v.inGame && !v.myAlive && v.phase === 'play' ? 31 : 35; // guessing seats are a line taller
    return { x: 50 + rx * Math.cos(a), y: 50 + ry * Math.sin(a) };
  }
  function seatHTML(v, x, i, tv, aim, pick) {
    const p = seatPos(v, i, tv, pick), pd = v.pend, me = x.name === v.me;
    const waiting = pd && pd.wait.indexOf(x.name) >= 0, turn = v.stage === 'play' && v.phase === 'play' && v.turn === x.name;
    const can = !tv && aim.indexOf(x.name) >= 0, guess = !tv && canGuess(v, x);
    const tap = !tv && v.stage === 'play' && v.phase === 'play' && !me && (x.alive || can);
    const cls = 'gh-seat' + (x.alive ? '' : ' dead') + (me ? ' me' : '') + (turn ? ' turn' : '') + (waiting ? ' wait' : '') + (can ? ' aim' : '') + (gh.tgt === x.name && !tv ? ' tgt' : '') +
      (guess ? ' gs' : '') + (!tv && gh.look === x.name ? ' look' : '') + (v.stage === 'pick' && x.picked ? ' picked' : '');
    const dist = !tv && x.dist != null ? '<b class="gh-dist' + (x.inRange ? ' in' : '') + '" title="Cách ' + x.dist + '">' + x.dist + '</b>' : '';
    // the role tag (square, never round): Minh Chủ always; the rest once they fall (or on the big screen at the end)
    const role = x.role && x.alive && (tv || !me) && v.stage === 'play' ? '<i class="gh-srole r-' + x.role + '" title="' + G().ROLE[x.role] + '">' + ROLE_EMO[x.role] + '</i>' : '';
    const res = pd && pd.res && pd.res[x.name] ? '<i class="gh-ans ' + pd.res[x.name] + '">' + (pd.res[x.name] === 'ok' ? '🛡️' : '−1') + '</i>' : '';
    const gs = !tv && v.myGuess && v.myGuess[x.name] && x.alive ? '<em class="gh-gtag r-' + v.myGuess[x.name] + '">' + G().ROLE[v.myGuess[x.name]] + '?</em>' : guess ? '<em class="gh-gtag none">Đoán?</em>' : '';
    const pk = tv && v.stage === 'pick' && x.picked ? '<i class="gh-pk">✓ đã chọn</i>' : '';
    const name = me ? 'Bạn' : esc(x.name);
    let body;
    if (v.stage === 'pick') body = '<span class="gh-sname">' + name + '</span>' + pk;
    else if (!x.alive) body = '<span class="gh-sname">' + name + '</span><span class="gh-smeta gone">' + roleChip(x.role) + '</span><span class="gh-sdied">💀 lượt ' + (x.diedAt || '?') + '</span>';
    else body = '<span class="gh-sname">' + name + '</span>' + hearts(x.hp, x.max) + ('<span class="gh-smeta">' + handCount(Math.max(0, x.cards - incN(tv, x.name))) + eqIcons(x.eq) + '</span>' + (gs ? '<span class="gh-gline">' + gs + '</span>' : '')) +
      (tv ? '<span class="gh-shero"><b>' + esc(heroOf(x.hero).name) + '</b> ' + esc(nb(x.hero ? SHORT[x.hero] : 'không tuyệt kỹ')) + '</span>' : '');
    const port = v.stage === 'pick' && (!tv || !x.picked) ? '<span class="gh-pic hero none' + (x.picked ? ' ok' : '') + '"><i class="gh-emo">' + (x.picked ? '✓' : '?') + '</i></span>' : face(v, x.name);
    return '<div class="' + cls + '" data-n="' + esc(x.name) + '" style="left:' + p.x.toFixed(2) + '%;top:' + p.y.toFixed(2) + '%"' + (tap || guess ? ' data-act="gh-seat" data-name="' + esc(x.name) + '" role="button"' : '') + '>' +
      '<span class="gh-sport">' + port + role + dist + res + (x.alive ? '' : '<i class="gh-x" aria-hidden="true"></i>') + '</span>' +
      body + '</div>';
  }
  // the attack lines of the move being answered: drawn once (keyed by the move), stopping at the portraits' edges
  function lines(v, tv) {
    const pd = v.pend; if (!pd) return '';
    const idx = n => v.order.indexOf(n), W = tv ? 1530 : 370, H = tv ? 680 : 400, R = tv ? 80 : 30;
    const dy = tv ? (v.order.length >= 6 ? 0 : -10) : -5.5, at = i => { const p = seatPos(v, i, tv); return { x: p.x, y: p.y + dy }; };
    const from = at(idx(pd.kind === 'duel' ? pd.a : pd.from));
    const tos = pd.kind === 'duel' ? [pd.b] : pd.all;
    const cut = (a, b) => { const dx = (b.x - a.x) * W / 100, dy = (b.y - a.y) * H / 100, L = Math.hypot(dx, dy) || 1, f = Math.min(0.4, R / L); return { x1: a.x + (b.x - a.x) * f, y1: a.y + (b.y - a.y) * f, x2: b.x - (b.x - a.x) * f, y2: b.y - (b.y - a.y) * f }; };
    return '<svg class="gh-lines k-' + pd.kind + '" viewBox="0 0 100 100" preserveAspectRatio="none" data-key="ln' + pd.id + '" aria-hidden="true">' +
      tos.map(n => { const c = cut(from, at(idx(n))); return '<line x1="' + c.x1.toFixed(1) + '" y1="' + c.y1.toFixed(1) + '" x2="' + c.x2.toFixed(1) + '" y2="' + c.y2.toFixed(1) + '" class="' + (pd.kind === 'duel' || pd.wait.indexOf(n) >= 0 ? 'on' : 'done') + '"/>'; }).join('') + '</svg>';
  }
  const PEND_TXT = { chem: 'chém', amkhi: 'phóng Ám Khí', loan: 'gây Loạn Chiến', duel: 'thách đấu' };
  function pileLine(v, p) {
    const a = who(v, p.by), c = esc(cname(p.t));
    const t = p.to ? whoL(v, p.to) : '';
    const play = { chem: a + ' chém ' + t, amkhi: a + ' phóng Ám Khí', loanchien: a + ' gây Loạn Chiến', trom: a + ' trộm 1 lá của ' + t, pha: a + ' ra Phá với ' + t, quyetdau: a + ' thách ' + t + ' Quyết Đấu',
      tiecruou: a + ' mở Tiệc Rượu', tinhbao: a + ' dùng Tình Báo', ruou: p.to && p.to !== p.by ? a + ' cho ' + t + ' uống Rượu Thuốc' : a + ' uống Rượu Thuốc' }[p.t] || (G().CARDS[p.t].eq ? a + ' trang bị ' + c : a + ' dùng ' + c);
    return { play: play, dodge: a + ' đỡ', chem: a + ' ra Chém', discard: a + ' bỏ bớt bài', save: a + (p.t === 'ruou' ? ' uống Rượu Thuốc' : ' thiền, thoát chết'),
      monk: a + ' thiền', dead: 'Bài của ' + whoL(v, p.by) + ' rơi xuống', penalty: 'Minh Chủ ' + a + ' mất hết bài', replace: a + ' thay vũ khí', break: a + ' phá ' + c + (p.to ? ' của ' + whoL(v, p.to) : '') }[p.how] || a + ' · ' + c;
  }
  function centerHTML(v, tv) {
    const pd = v.pend;
    let cap;
    if (v.stage === 'pick') cap = '<b class="gh-ccap">Chọn nhân vật</b><span class="gh-csub">👑 Minh Chủ: ' + who(v, v.mc) + '</span>';
    else if (pd) {
      const tgt = pd.kind === 'duel' ? pd.b : pd.kind === 'chem' ? pd.all[0] : null;
      cap = '<b class="gh-ccap hot">' + who(v, pd.from) + ' ' + PEND_TXT[pd.kind] + (tgt ? ' ' + whoL(v, tgt) : '') + '</b>' +
        (pd.kind === 'duel' ? '<span class="gh-csub">' + who(v, pd.cur) + ' phải ra ' + (pd.need || 1) + ' Chém' + (pd.rounds ? ' · đã ' + pd.rounds + ' lượt' : '') + '</span>'
          : pd.kind !== 'chem' ? '<span class="gh-csub">Còn ' + pd.wait.length + ' người chưa ' + (pd.kind === 'loan' ? 'ra Chém' : 'đỡ') + '</span>' : '');
    } else if (v.phase === 'over') cap = '<b class="gh-ccap">Ván kết thúc</b>';
    else if (v.sub === 'discard' && !tv && v.turn === v.me) cap = '';
    else if (v.sub === 'discard' && seatOf(v, v.turn)) { const x = seatOf(v, v.turn), k = Math.max(0, x.cards - x.hp); cap = '<b class="gh-ccap">' + who(v, v.turn) + ' bỏ bớt ' + (k || '') + ' lá</b>'; }
    else if (v.pile && v.pile.by) cap = '<span class="gh-csub">' + pileLine(v, v.pile) + '</span>';
    else cap = '<span class="gh-csub">Lượt ' + v.turnNo + '</span>';
    // while a move is being answered its card stays on top of the pile (the Đỡ cards slide in under it)
    const top = pd ? pd.card : v.discTop, key = pd ? 'pc' + pd.id : 'dt' + v.discTop + (v.pile ? v.pile.how + v.pile.by : '') + (v.last ? v.last.turn + v.last.by : '');
    const piles = v.stage === 'play' || v.phase === 'over' ? '<div class="gh-piles"><span class="gh-deck">' + back() + '<b>' + (v.deck + incDeck(tv)) + '</b></span>' +
      (top ? '<span class="gh-disc" data-key="' + esc(key) + '">' + card(top, { cls: 'sm' }) + '</span>' : '<span class="gh-disc empty"></span>') + '</div>' : '';
    return '<div class="gh-center' + (pd ? ' hot' : '') + '">' + piles + (cap ? '<div class="gh-cline">' + cap + '</div>' : '') + '</div>';
  }
  function ring(v, tv, pick) {
    const sel = selCard(v);
    let aim = [];
    if (!tv && v.myTurn && v.sub === 'play' && sel && !gh.monk) aim = targets(v, sel.t);
    if (!tv && v.myTurn && v.sub === 'draw') aim = v.seatsV.filter(x => x.alive && x.name !== v.me && x.cards).map(x => x.name);
    return '<div class="gh-ring' + (tv ? ' tv' : '') + (pick ? ' pick' : '') + ' n' + v.order.length + '">' + '<div class="gh-felt"></div>' + lines(v, tv) + centerHTML(v, tv) +
      v.seatsV.map((x, i) => seatHTML(v, x, i, tv, aim, pick)).join('') + '</div>';
  }

  /* ---------- phone ---------- */
  function meStrip(v) {
    const me = seatOf(v, v.me); if (!me) return '';
    const h = heroOf(v.myHero), r = v.myRole, open = r === 'mc' || !me.alive;
    const info = me.alive ? '<b>' + esc(h.name) + hearts(me.hp, me.max) + '</b><small>' + esc(h.txt) + '</small>'
      : '<b>' + esc(h.name) + '<em class="gh-gone">💀 Đã gục</em></b><small>Lượt ' + (me.diedAt || '?') + (me.killedBy ? ' · bởi ' + esc(me.killedBy) : '') + '</small>';
    return '<div class="gh-me' + (me.alive ? '' : ' dead') + '">' + face(v, v.me, 'mepic') + '<div class="gh-mei">' + info + '</div>' +
      '<button class="gh-rolecard' + (open ? ' open r-' + r : '') + '"' + (open ? '' : ' data-ghpeek="1"') + ' aria-label="Vai của bạn">' + (open ? rolePic(r, 'rc') + '<b>' + G().ROLE[r] + '</b>' : back('rc') + '<b>Vai của bạn</b>') + '</button>' +
      '<button class="gh-help" data-act="gh-guide" aria-label="Luật chơi">?</button></div>';
  }
  function peekPanel(v) {
    if (!gh.peek || !v.myRole) return '';
    return '<div class="gh-peekp r-' + v.myRole + '">' + rolePic(v.myRole, 'big') + '<div><small>Vai của bạn</small><b>' + G().ROLE[v.myRole] + '</b><p>' + ROLE_GOAL[v.myRole] + '</p></div></div>';
  }
  function handHTML(v) {
    const meSeat = seatOf(v, v.me);
    if (meSeat && !meSeat.alive) {
      const live = v.seatsV.filter(x => canGuess(v, x)), n = live.filter(x => v.myGuess && v.myGuess[x.name]).length;
      return '<div class="gh-hand none">' + (v.phase === 'play' && live.length ? '<p><b>Đoán vai</b> người còn sống: chạm một ghế để đổi.</p><p class="gh-gscore">Đã đoán ' + n + '/' + live.length + ' · chấm điểm cuối ván</p>' : '<p>Bạn đã gục. Xem tiếp ván đấu.</p>') + '</div>';
    }
    const sel = selCard(v);
    // Trộm / Phá on a seat with gear: the hand row turns into what can be taken
    if (sel && gh.tgt && (sel.t === 'trom' || sel.t === 'pha')) {
      const x = seatOf(v, gh.tgt);
      if (x && SLOTS.some(k => x.eq[k])) {
        const tiles = (x.cards ? ['<button class="gh-take' + (gh.what === 'hand' ? ' on' : '') + '" data-act="gh-take" data-what="hand">' + back() + '<b>Trên tay · ' + x.cards + '</b></button>'] : [])
          .concat(SLOTS.filter(k => x.eq[k]).map(k => '<button class="gh-take' + (gh.what === k ? ' on' : '') + '" data-act="gh-take" data-what="' + k + '">' + card(x.eq[k], { cls: 'sm' }) + '</button>'));
        return '<div class="gh-hand pick"><div class="gh-takes">' + tiles.join('') + '</div></div>';
      }
    }
    const hand = v.hand.filter(c => gh.incIds.indexOf(c.id) < 0);
    const n = hand.length, room = 294, W = 46, ov = n > 1 ? Math.min(14, (room - n * W) / (n - 1)) : 0;
    const resp = v.myResp, drop = v.mustDrop > 0;
    const cards = hand.map((c, i) => {
      let cls = '', act = 'gh-card', mark = '';
      if (resp) { cls = resp.types.indexOf(c.t) >= 0 ? 'ok' : 'dim'; if (gh.drop.indexOf(c.id) >= 0) cls += ' sel'; }
      else if (drop || gh.monk) { if (gh.drop.indexOf(c.id) >= 0) { cls = 'drop'; mark = '<i class="gh-dropx">' + (gh.monk ? '📿' : '✕') + '</i>'; } }
      else if (v.myTurn && v.sub === 'play') { cls = playable(v, c) ? 'ok' : 'dim'; if (gh.sel === c.id) cls += ' sel'; }
      else { cls = 'idle'; act = 'gh-look'; if (gh.sel === c.id) cls += ' sel'; }
      if (ov < 0 && i < n - 1) cls += ' nar';
      if (gh.drop.indexOf(c.id) >= 0 || gh.sel === c.id) cls += ' up';
      return card(c.t, { act, id: c.id, cls, mark, style: '--cw:' + W + 'px;--vis:' + Math.max(28, Math.floor(W + ov)) + 'px' + (i ? ';margin-left:' + ov.toFixed(1) + 'px' : '') });
    }).join('');
    return '<div class="gh-hand' + (!resp && !(v.myTurn) ? ' rest' : '') + '">' + (n ? cards : '<p class="gh-empty">Hết bài</p>') + '</div>';
  }
  function selLine(v) {
    let t = '';
    const sel = selCard(v);
    if (!v.myAlive) t = '';
    else if (v.myResp) { const r = v.myResp, k = v.pend && v.pend.kind; t = !r.ids ? '<span class="bad">Không có lá để đáp trả</span>' : ''; }
    else if (v.mustDrop) t = 'Bỏ <b>' + v.mustDrop + ' lá</b> cho bằng số máu · đã chọn ' + gh.drop.length;
    else if (gh.monk) t = '📿 Chọn <b>2 lá</b> để thiền, hồi 1 máu · ' + gh.drop.length + '/2';
    else if (v.myTurn && v.sub === 'draw') t = '🥷 Chạm một người để móc 1 lá, hoặc rút từ nọc';
    else if (sel && gh.tgt && (sel.t === 'trom' || sel.t === 'pha') && !gh.what) t = '<b>' + (sel.t === 'trom' ? 'Trộm' : 'Phá') + ' lá nào của ' + esc(gh.tgt) + '?</b>';
    else if (sel && gh.tgt && sel.t === 'ruou') t = '<b>Cho ' + esc(gh.tgt) + ' Rượu Thuốc</b> · ' + esc(gh.tgt) + ' hồi 1 máu, bạn rút 1 lá';
    else if (sel && gh.tgt && (sel.t === 'trom' || sel.t === 'pha')) { const x = seatOf(v, gh.tgt), w = gh.what; t = '<b>' + (sel.t === 'trom' ? 'Trộm' : 'Phá') + ' ' + (w && w !== 'hand' && x.eq[w] ? esc(cname(x.eq[w])) + ' của ' + esc(gh.tgt) : '1 lá trên tay ' + esc(gh.tgt)) + '</b>' + (sel.t === 'trom' ? ' · lá đó về tay bạn' : ' · lá đó bị bỏ'); }
    else if (sel && gh.tgt) t = '<b>' + esc(cname(sel.t)) + ' ' + esc(gh.tgt) + '</b> · ' + heroLine(v, gh.tgt);
    else if (sel) {
      const def = G().CARDS[sel.t], aim = needsTarget(v, sel.t);
      t = '<b>' + esc(def.name) + '</b> · ' + (v.myTurn && v.sub === 'play' && playable(v, sel) && aim ? (sel.t === 'chem' ? 'chạm người trong tầm ' + v.myRange : 'chạm một người sáng') : esc(def.txt));
      if (v.myTurn && sel.t === 'chem' && !v.canChem) t = '<b>Chém</b> · <span class="bad">lượt này đã chém rồi</span>';
    } else if (gh.look && seatOf(v, gh.look)) { const x = seatOf(v, gh.look); t = '<b>' + esc(x.name) + '</b> · ' + heroLine(v, x.name) + (x.dist != null ? ' · cách ' + x.dist : ''); }
    else if (v.myTurn) t = 'Chạm một lá để chọn · tầm đánh <b>' + v.myRange + '</b>' + (v.canChem ? '' : ' · đã chém');
    else t = 'Tầm đánh của bạn: <b>' + (v.myRange || 1) + '</b>';
    const x = v.myAlive && v.myTurn && v.sub === 'play' && !v.mustDrop && !v.myResp && (sel || gh.monk) ? '<button class="gh-selx" data-act="gh-cancel" aria-label="Bỏ chọn">✕</button>' : '';
    return '<p class="gh-sel' + (x ? ' x' : '') + '"><span>' + t + '</span>' + x + '</p>';
  }
  // whose clock it is while someone else answers
  function clockWho(pd) {
    const w = pd.wait.length === 1 ? esc(pd.wait[0]) + ' ' : pd.wait.length === 2 ? esc(pd.wait[0]) + ', ' + esc(pd.wait[1]) + ' ' : 'ai chưa đáp ';
    return 'Hết giờ: ' + w + (pd.kind === 'duel' ? 'chịu thua' : 'chịu đòn');
  }
  // the bar: always a clock line (or its empty twin) and one row of the same height, so nothing jumps between states
  function actions(v) {
    const A = K(), me = seatOf(v, v.me);
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const bar = label => (v.ms != null && v.msTotal ? A.tbar(end, v.msTotal, label) : '<div class="tbar gh-tbph"></div>');
    const say = t => '<p class="pk-status"><i></i>' + t + '</p>';
    const row = btns => '<div class="pk-btns cols' + btns.length + '">' + btns.join('') + '</div>';
    const wrap = (label, inner) => '<div class="pk-turn">' + bar(label) + inner + '</div>';
    const mini = n => face(v, n, 'mini');
    if (!me) return wrap('Hết giờ: qua lượt', say(v.stage === 'pick' ? 'Mọi người đang chọn nhân vật' : v.turn ? mini(v.turn) + esc(v.turn) + ' đang ra chiêu' : 'Đang xem'));
    if (v.stage === 'pick') {
      const left = v.seatsV.filter(x => !x.picked && x.name !== v.me).map(x => esc(x.name));
      return v.myPicked ? wrap('Hết giờ: chọn hộ người còn lại', say(left.length ? 'Chờ ' + left.join(', ') : 'Bắt đầu…')) : wrap('Hết giờ: tự chọn', say('Chạm một nhân vật để chọn'));
    }
    const pd = v.pend;
    if (v.myResp) {
      const r = v.myResp, k = pd.kind;
      const no = '<button class="btn ghost gh-no" data-act="gh-resp" data-no="1">' + (k === 'duel' ? '💔 Chịu thua' : '💔 Chịu đòn') + '</button>';
      const yes = r.ids ? '<button class="btn" data-act="gh-resp">' + (k === 'chem' || k === 'amkhi' ? '🛡️ Đỡ' : '⚔️ Ra ' + (r.k > 1 ? r.k + ' ' : '') + 'Chém') + '</button>' : '';
      return wrap(k === 'duel' ? 'Hết giờ: chịu thua' : 'Hết giờ: chịu đòn', row(yes ? [no, yes] : [no]));
    }
    if (pd) return wrap(clockWho(pd), say(pd.wait.length === 1 ? mini(pd.wait[0]) + esc(pd.wait[0]) + (pd.kind === 'duel' || pd.kind === 'loan' ? ' đang ra Chém…' : ' đang đỡ…') : 'Mọi người đang đáp trả… (' + pd.wait.length + ')'));
    if (!v.myAlive || v.turn !== v.me) return wrap(v.sub === 'discard' ? 'Hết giờ: tự bỏ lá' : 'Hết giờ: qua lượt', say(v.turn ? mini(v.turn) + esc(v.turn) + (v.sub === 'discard' ? ' đang bỏ bớt bài' : ' đang ra chiêu') : 'Đang xem'));
    if (v.sub === 'draw') return wrap('Hết giờ: tự hết lượt', row(['<button class="btn" data-act="gh-deck"><span class="gh-bi">' + back() + '</span>Rút từ nọc</button>']));
    if (v.mustDrop) return wrap('Hết giờ: tự bỏ lá', row(['<button class="btn gh-red" data-act="gh-drop"' + (gh.drop.length === v.mustDrop ? '' : ' disabled') + '>Bỏ ' + v.mustDrop + ' lá</button>']));
    if (gh.monk) return wrap('Hết giờ: tự hết lượt', row(['<button class="btn" data-act="gh-monkgo"' + (gh.drop.length === 2 ? '' : ' disabled') + '>📿 Thiền</button>']));
    const sel = selCard(v);
    if (sel && gh.tgt) {
      const steal = sel.t === 'trom' || sel.t === 'pha', ok = !steal || !!gh.what;
      const t = esc(gh.tgt), x = seatOf(v, gh.tgt), what = gh.what && gh.what !== 'hand' && x && x.eq[gh.what] ? esc(cname(x.eq[gh.what])) : gh.what === 'hand' ? '1 lá của ' + t : '';
      const lbl = { chem: 'Chém ' + t, trom: what ? 'Trộm ' + what : 'Trộm của ' + t, pha: what ? 'Phá ' + what : 'Phá của ' + t, quyetdau: 'Đấu với ' + t, ruou: 'Cho ' + t + ' Rượu Thuốc' }[sel.t] || t;
      return wrap('Hết giờ: tự hết lượt', row(['<button class="btn" data-act="gh-go"' + (ok ? '' : ' disabled') + '>' + bicon(sel.t) + lbl + '</button>']));
    }
    const endB = '<button class="btn gh-red" data-act="gh-end">⏭️ Hết lượt</button>';
    let use = '';
    if (sel && playable(v, sel) && !needsTarget(v, sel.t)) use = '<button class="btn" data-act="gh-use">' + bicon(sel.t) + (G().CARDS[sel.t].eq ? 'Trang bị' : 'Dùng') + '</button>';
    else if (!sel && v.myHero === 'hoathuong' && me.hp < me.max && v.hand.length >= 2) use = '<button class="btn ghost" data-act="gh-monk">📿 Thiền</button>';
    return wrap('Hết giờ: tự hết lượt', row(use ? [endB, use] : [endB]));
  }
  function pickHTML(v) {
    const offer = v.offer || [], mc = v.myRole === 'mc', show = mc || gh.peek;
    const tile = id => { const h = G().HEROES[id], on = v.myHero === id, hp = h.hp + (mc ? 1 : 0);
      return '<button class="gh-hero' + (on ? ' on' : v.myHero ? ' off' : '') + '" data-act="gh-pick" data-hero="' + id + '">' + heroPic(id, 'big') +
        '<b>' + esc(h.name) + '</b>' + hearts(hp, hp) + '<small>' + esc(h.txt) + '</small>' + (on ? '<i class="gh-tick">✓</i>' : '') + '</button>'; };
    return '<div class="gh-pickh"><h3>Chọn nhân vật</h3><button class="gh-help" data-act="gh-guide" aria-label="Luật chơi">?</button></div>' +
      '<div class="gh-heroes' + (offer.length === 1 ? ' one' : '') + '">' + offer.map(tile).join('') + '</div>' +
      '<div class="gh-myrole' + (show ? ' r-' + v.myRole : '') + '"' + (mc ? '' : ' data-ghpeek="1"') + '>' + (show ? rolePic(v.myRole, 'mid') : back('role mid')) +
      '<div><small>Vai của bạn</small>' + (show ? '<b>' + G().ROLE[v.myRole] + '</b><p>' + ROLE_GOAL[v.myRole] + (mc ? ' Ai cũng biết bạn là Minh Chủ.' : '') + '</p>' : '<b>Giữ lá bài để xem</b><p>Thả tay là úp lại. Đừng cho ai thấy.</p>') + '</div></div>' +
      '<div class="gh-pickring">' + ring(v, false, true) + '</div>';
  }
  function phone(v, ctx) {
    gh.render = ctx.render; incCheck();
    const now = Date.now(), hold = gh.hold[v.game] || 0;
    if (v.phase === 'over' && now >= hold) return '<section class="pk-ph gh over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn gh-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div></section>';
    if (v.phase === 'over') setTimeout(() => gh.render && gh.render(), hold - now + 30);
    if (!v.seatsV) return '<section class="pk-ph gh"></section>';
    // drop selections that no longer make sense
    if (gh.sel != null && !v.hand.some(c => c.id === gh.sel)) { gh.sel = null; gh.tgt = null; gh.what = null; }
    const sel = selCard(v);
    if (gh.tgt && !(sel && v.myTurn && v.sub === 'play' && targets(v, sel.t).indexOf(gh.tgt) >= 0)) { gh.tgt = null; gh.what = null; }
    if (gh.look && !seatOf(v, gh.look)) gh.look = null;
    gh.drop = gh.drop.filter(id => v.hand.some(c => c.id === id));
    if (!v.mustDrop && !gh.monk && !v.myResp) gh.drop = [];
    if (gh.monk && !(v.myTurn && v.sub === 'play')) gh.monk = false;
    if (v.stage === 'pick') return '<section class="pk-ph gh st-pick">' + pickHTML(v) + '<div class="pk-act">' + actions(v) + '</div></section>';
    const hit = v.myResp ? ' under' : '';
    return '<section class="pk-ph gh st-play' + (v.myTurn ? ' myturn' : '') + hit + (v.me ? '' : ' watch') + '">' + meStrip(v) + '<div class="gh-ringbox">' + ring(v, false) + peekPanel(v) + '</div>' + (v.me ? selLine(v) + handHTML(v) : '') +
      '<div class="pk-act">' + (v.phase === 'over' ? '<div class="pk-turn"><div class="tbar gh-tbph"></div><p class="pk-status"><i></i>Ván kết thúc…</p></div>' : actions(v)) + '</div></section>';
  }

  /* ---------- rules ---------- */
  function rules() {
    const C = G().CARDS, H = G().HEROES, R = G().ROLES;
    const row = t => '<div class="gh-rrow">' + card(t, { cls: 'sm' }) + '<p><b>' + esc(C[t].name) + '</b> <small>×' + C[t].n + '</small><br>' + esc(C[t].txt) + '</p></div>';
    const cnt = (n, r) => R[n].filter(x => x === r).length || '–';
    const table = '<table class="gh-rtab"><tr><th>Người</th>' + ['mc', 'hp', 'pd', 'md'].map(r => '<th class="r-' + r + '">' + G().ROLE[r] + '</th>').join('') + '</tr>' +
      [4, 5, 6, 7].map(n => '<tr><td>' + n + '</td>' + ['mc', 'hp', 'pd', 'md'].map(r => '<td>' + cnt(n, r) + '</td>').join('') + '</tr>').join('') + '</table>';
    return '<div class="pk-rules gh-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Giang Hồ</b>. 4–7 người. Mỗi người một <b>vai bí mật</b>; chỉ <b>Minh Chủ</b> lộ mặt từ đầu.</p>' +
      '<div class="gh-rroles">' + ['mc', 'hp', 'pd', 'md'].map(r => '<div class="gh-rrole r-' + r + '">' + rolePic(r, 'sm') + '<p><b>' + G().ROLE[r] + '</b><br>' + ROLE_GOAL[r] + '</p></div>').join('') + '</div>' +
      '<h4>Số vai</h4>' + table + '<p>Minh Chủ có thêm 1 máu và đi trước.</p>' +
      '<h4>Một lượt</h4><p>Rút 2 lá, rồi đánh bao nhiêu lá tùy ý, nhưng <b>chỉ 1 Chém</b> mỗi lượt. Chạm lá, chạm người, rồi bấm nút để ra đòn. <b>Hết lượt</b>: bài trên tay nhiều hơn số máu thì bỏ bớt.</p>' +
      '<h4>Khoảng cách</h4><p>Đếm ghế quanh bàn (chỉ người còn sống), đường ngắn hơn. Tay không đánh tới 1; vũ khí đánh xa hơn. <b>Ngựa Ô</b>: người khác thấy bạn xa thêm 1. <b>Khinh Công</b>: bạn thấy người khác gần thêm 1. Mỗi ghế trên bàn ghi khoảng cách từ bạn.</p>' +
      '<h4>Bị đánh</h4><p>Điện thoại của người bị đánh hiện <b>Đỡ</b> / <b>Chịu đòn</b> với đồng hồ 10 giây. Hết máu mà còn Rượu Thuốc thì tự uống để sống.</p>' +
      '<h4>Gục ngã</h4><p>Lộ vai. Ai hạ một Phản Đồ được rút 3 lá. Minh Chủ hạ nhầm Hộ Pháp thì mất hết bài và trang bị. Người đã gục đoán vai những người còn sống; cuối ván chấm điểm.</p>' +
      '<h4>Thắng</h4><p>Minh Chủ và Hộ Pháp: khi mọi Phản Đồ và Ma Đầu gục. Phản Đồ: khi Minh Chủ gục. Ma Đầu: chỉ khi là người cuối cùng còn đứng.</p>' +
      '<h4>Các lá bài · 80 lá</h4>' + ['chem', 'do', 'ruou', 'amkhi', 'loanchien', 'trom', 'pha', 'quyetdau', 'tiecruou', 'tinhbao'].map(row).join('') +
      '<h4>Trang bị · để ngửa trước mặt</h4><p>Một vũ khí một lúc (lá mới thay lá cũ), mỗi loại thú cưỡi một lá.</p>' + ['doandao', 'kiem', 'thuong', 'cung', 'no', 'nguao', 'khinhcong'].map(row).join('') +
      '<h4>Nhân vật</h4><p>Mỗi người chọn 1 trong 2 nhân vật được chia; không ai trùng ai. Bàn 5 người trở lên chỉ đủ cho vài người được chọn, số còn lại nhận 1 nhân vật.</p>' +
      Object.keys(H).map(id => '<div class="gh-rrow">' + heroPic(id, 'sm') + '<p><b>' + esc(H[id].name) + '</b> <small>' + H[id].hp + ' máu</small><br>' + esc(H[id].txt) + '</p></div>').join('') + '</div>';
  }
  function phoneModal() {
    if (gh.guide) return '<div class="modal-bg" data-act="gh-guide"><div class="modal gh-modal"><div class="gh-mscroll"><h3>⚔️ Giang Hồ</h3>' + rules() + '</div><button class="btn ghost gh-close" data-act="gh-guide">Đóng</button></div></div>';
    return '';
  }

  /* ---------- big screen ---------- */
  function ribbon(v) {
    // newest first: when the line is too long, it is the oldest entry that fades out at the right
    const l = (v.log || []).slice(-3).reverse();
    return '<div class="gh-ribbon">' + l.map((t, i) => '<span class="' + (i === 0 ? 'new' : '') + '">' + esc(t) + '</span>').join('') + '</div>';
  }
  function tvHTML(v) {
    incCheck();
    const now = Date.now(), hold = gh.hold[v.game] || 0;
    if (v.phase === 'over' && now >= hold) return '<main class="gh-tv over">' + tvBg() + endHTML(v, true) + '</main>';
    if (v.phase === 'over') setTimeout(() => window.dispatchEvent(new Event('resize')), hold - now + 30);
    if (!v.seatsV) return '<main class="gh-tv">' + tvBg() + '</main>';
    const label = v.pend ? clockWho(v.pend) : v.stage === 'pick' ? 'Hết giờ: chọn hộ' : v.sub === 'discard' ? 'Hết giờ: tự bỏ lá' : 'Hết giờ: qua lượt';
    const clock = v.ms != null && v.msTotal ? K().tbar((v.receivedAt || now) + v.ms, v.msTotal, label) : '';
    return '<main class="gh-tv st-' + v.stage + '">' + tvBg() + '<div class="gh-tvtop">' + clock + '</div><div class="gh-tvring">' + ring(v, true) + '</div><div class="gh-tvbot">' + ribbon(v) + '</div></main>';
  }
  const tvBg = () => '<div class="gh-bg">' + pic('table-bg', '', 'bgimg') + '</div>';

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
  // the small stories under the big ones: the heaviest beating, the escapes, the duels, Minh Chủ's worst moment
  function moments(v, tv) {
    const st = v.stats || [], out = [], li = (ic, t) => '<li>' + ic + '<span>' + t + '</span></li>';
    const hurt = st.slice().sort((a, b) => b.taken - a.taken)[0];
    if (hurt && hurt.taken >= 2) out.push(li(card('chem', { cls: 'xs' }), '<b>' + who(v, hurt.name) + '</b> chịu ' + hurt.taken + ' nhát, nhiều nhất bàn'));
    st.filter(x => x.saves).sort((a, b) => b.saves - a.saves).slice(0, 2).forEach(x => out.push(li(card('ruou', { cls: 'xs' }), '<b>' + who(v, x.name) + '</b> thoát chết ' + (x.saves > 1 ? x.saves + ' lần' : 'trong gang tấc'))));
    st.filter(x => x.duels).sort((a, b) => b.duels - a.duels).slice(0, 1).forEach(x => out.push(li(card('quyetdau', { cls: 'xs' }), '<b>' + who(v, x.name) + '</b> thắng ' + x.duels + ' trận Quyết Đấu')));
    const mc = st.find(x => x.role === 'mc');
    if (mc && mc.alive && mc.minHp < mc.max) out.push(li(rolePic('mc', 'xs'), 'Minh Chủ <b>' + who(v, mc.name) + '</b> từng chỉ còn ' + mc.minHp + ' máu'));
    const dodge = st.slice().sort((a, b) => b.dodges - a.dodges)[0];
    const hlDodge = !st.some(x => x.guessOk); // the highlights already name the best guard when nobody guessed right
    if (!hlDodge && dodge && dodge.dodges >= 2) out.push(li(card('do', { cls: 'xs' }), '<b>' + who(v, dodge.name) + '</b> đỡ ' + dodge.dodges + ' đòn'));
    // only as many as the phone has room for (the kills list and the cast come first)
    const room = tv ? 4 : Math.min(3, 7 - (v.kills || []).length - Math.ceil(st.length / 2));
    return out.slice(0, Math.max(0, room));
  }
  function endHTML(v, tv) {
    const w = v.win, st = story(v), mine = v.winners.indexOf(v.me) >= 0, lost = !tv && v.inGame && w && !mine;
    const title = w === 'md' ? 'Ma Đầu một mình đứng cuối!' : w ? G().TEAM[w] + ' thắng!' : 'Ván kết thúc';
    const mcKill = (v.kills || []).find(k => k.role === 'mc');
    const sub = v.why === 'host' ? 'Chủ phòng kết thúc sớm' : v.why === 'empty' ? 'Không đủ người' : w === 'mc' ? 'Phản Đồ và Ma Đầu đã gục hết' : w === 'md' ? 'Hạ cả giang hồ, Minh Chủ sau chót' : mcKill ? 'Minh Chủ ' + esc(mcKill.who) + ' gục ở lượt ' + mcKill.turn + (mcKill.by ? ' dưới tay ' + esc(mcKill.by) : '') : '';
    const head = '<div class="gh-endhead">' + (w === 'md' ? '<div class="gh-mdsplash" aria-hidden="true">' + rolePic('md', 'splash') + '</div>' : '') + (w ? rolePic(w, 'end') : '') + '<div><h2 class="gh-stamp">' + title + '</h2><p class="gh-endsub">' + sub + '</p>' +
      (!tv && v.inGame && w ? '<p class="gh-mine' + (mine ? ' won' : '') + '">' + (mine ? '🎉 Bạn thắng!' : 'Bạn thua rồi… vai của bạn: ' + G().ROLE[v.myRole]) + '</p>' : '') + '</div></div>';
    const stats = v.stats || [];
    const diedAt = n => (v.kills.find(k => k.who === n) || {}).turn || '?';
    const cast = '<div class="gh-cast">' + stats.map(x => '<div class="gh-ci r-' + x.role + (x.alive ? '' : ' dead') + (v.winners.indexOf(x.name) >= 0 ? ' win' : '') + '">' + face(v, x.name, 'ci') +
      '<span class="gh-cin"><b>' + who(v, x.name) + '</b>' + roleChip(x.role) + '</span><span class="gh-cis">' + (x.alive ? hearts(x.hp, x.max) : '<i class="gh-ded">💀 lượt ' + diedAt(x.name) + '</i>') +
      (x.guessN ? '<i class="gh-gok">🎯 ' + x.guessOk + '/' + x.guessN + '</i>' : '') + '</span></div>').join('') + '</div>';
    const hl = [];
    if (st.top) hl.push('<li><span>Ra đòn nhiều nhất</span><b>' + who(v, st.top.name) + '</b><small>' + st.top.dealt + ' máu · ' + st.top.kills + ' mạng</small></li>');
    if (st.last) hl.push('<li class="gold"><span>' + (st.last.minHp <= 1 ? 'Trụ đến cùng' : 'Đứng vững') + '</span><b>' + who(v, st.last.name) + '</b><small>' + (st.last.minHp <= 1 ? 'từng chỉ còn 1 máu' : 'còn ' + st.last.hp + ' máu') + '</small></li>');
    if (st.seer) hl.push('<li><span>Đoán vai giỏi nhất</span><b>' + who(v, st.seer.name) + '</b><small>đúng ' + st.seer.guessOk + '/' + st.seer.guessN + '</small></li>');
    else if (st.dodge) hl.push('<li><span>Đỡ giỏi nhất</span><b>' + who(v, st.dodge.name) + '</b><small>' + st.dodge.dodges + ' lần đỡ</small></li>');
    const kills = (v.kills || []);
    const tl = '<section class="gh-endtl"><h4>Ai hạ ai</h4><ol>' + (kills.length ? kills.map(k => '<li class="r-' + k.role + '"><span class="gh-tlk">💀 lượt ' + k.turn + '</span>' + (k.by ? '<b>' + who(v, k.by) + '</b> hạ ' : '') + '<b>' + who(v, k.who) + '</b>' + roleChip(k.role) + '</li>').join('') : '<li class="none">Không ai gục</li>') + '</ol></section>';
    const ago = born('end' + v.game + (tv ? 't' : ''));
    const wrap = '<div class="gh-end' + (tv ? ' tv' : '') + (w ? ' w-' + w : '') + (lost ? ' lost' : '') + '" style="--ago:-' + ago + 'ms">';
    // losing has a mood (grey rain, once); a Ma Đầu solo win gets its own splash
    const rain = lost && ago < 6000 ? '<div class="gh-rain" aria-hidden="true">' + Array.from({ length: 28 }, (_, i) => '<i style="left:' + ((i * 37) % 100) + '%;animation-delay:' + (((i * 53) % 17) / 10 - ago / 1000).toFixed(2) + 's"></i>').join('') + '</div>' : '';
    const splash = '';
    const moms = moments(v, tv), momsH = moms.length ? '<section class="gh-moms"><h4>Khoảnh khắc</h4><ul>' + moms.join('') + '</ul></section>' : '';
    if (tv) return wrap + splash + '<div class="gh-endtop">' + head + '</div><div class="gh-endcols"><ul class="gh-hl">' + hl.join('') + '</ul><div class="gh-endc">' + cast + momsH + '</div><div class="gh-endr">' + tl + '</div></div></div>';
    return wrap + rain + head + cast + '<ul class="gh-hl">' + hl.join('') + '</ul>' + tl + momsH + '</div>';
  }

  /* ---------- moments: self-removing overlays on the thing they are about (a re-render never replays them) ---------- */
  const root = tv => (tv ? '.gh-tv ' : '.pk-ph.gh ');
  const q = (tv, sel) => document.querySelector(root(tv) + sel);
  const cssName = n => (window.CSS && CSS.escape ? CSS.escape(n) : n);
  const seatEl = (name, tv) => q(tv, '.gh-seat[data-n="' + cssName(name) + '"]');
  const portEl = (name, tv) => { const s = seatEl(name, tv); return s ? s.querySelector('.gh-sport') || s : null; };
  const R = el => (el ? el.getBoundingClientRect() : null);
  function fxAt(name, tv, cls, html, ms) {
    const el = portEl(name, tv); if (!el) return;
    const r = el.getBoundingClientRect();
    const d = document.createElement('div'); d.className = 'gh-fx ' + cls + (tv ? ' tv' : '');
    d.style.cssText = 'left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + r.height / 2) + 'px;--s:' + r.width + 'px';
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
      const d = document.createElement('div'); d.className = 'gh-fly' + (tv ? ' tv' : '') + (o.cls ? ' ' + o.cls : ''); d.innerHTML = html; document.body.appendChild(d);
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
      const deck = q(tv, '.gh-deck'), dest = mine ? q(false, '.gh-hand') : portEl(who_, tv);
      if (!deck || !dest) { incLand(tv, who_, true, v.me); return; }
      const cs = mine ? dest.querySelectorAll('.gh-card') : [], last = cs.length ? R(cs[cs.length - 1]) : null, hr = R(dest);
      const tgt = !mine ? hr : last ? { left: last.left + 23, top: last.top, width: last.width, height: last.height } : hr; // lands just right of my last card
      flyR(R(deck), tgt, tv, back('flyback'), { dur: 460, s0: 0.9, s1: mine ? 1 : 0.6, onland: () => incLand(tv, who_, true, v.me) });
    }, (delay || 0) + i * 160);
  }
  function bigMoment(tv, html, cls, ms) {
    const box = q(tv, '.gh-ring'); if (!box) return;
    const r = box.getBoundingClientRect();
    const d = document.createElement('div'); d.className = 'gh-moment ' + (cls || '') + (tv ? ' tv' : '');
    d.style.cssText = 'left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + r.height / 2) + 'px';
    d.innerHTML = html; document.body.appendChild(d); setTimeout(() => d.remove(), ms || 2400);
    clampIn(d);
  }
  // a grey rain over the table, once (a sad moment)
  function rainFx(tv, ms) {
    const box = q(tv, tv ? '.gh-tvring' : '.gh-ringbox'); if (!box) return;
    const r = box.getBoundingClientRect(), d = document.createElement('div'); d.className = 'gh-rain fx'; d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    d.innerHTML = Array.from({ length: 24 }, (_, i) => '<i style="left:' + ((i * 37) % 100) + '%;animation-delay:' + (((i * 53) % 17) / 20).toFixed(2) + 's"></i>').join('');
    document.body.appendChild(d); setTimeout(() => d.remove(), ms || 3000);
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), C = CT(), me = v.me, quiet = !tv && v.tvs, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const mine = e => [e.by, e.to, e.who, e.from, e.loser, e.winner].indexOf(me) >= 0 || (e.type === 'play' && v.pend && v.pend.all.indexOf(me) >= 0);
    // with a big screen in the room, a phone that is not in the move only gets a small nudge (the TV carries the show)
    const big = e => tv || !quiet || mine(e);
    const shake = (lvl, onMe) => { if (C && C.shake) C.shake(lvl, onMe); };
    const sm = e => (big(e) ? '' : ' small');
    const fromRect = by => (!tv && by === me && gh.from && Date.now() - gh.from.t < 4000 ? gh.from.r : R(portEl(by, tv)));
    let t = 0;
    evs.forEach(e => {
      const at = t, later = (f, d) => { setTimeout(f, at + (d || 0)); };
      if (e.type === 'start' || e.type === 'deal') { if (big(e)) A.sfx('deal', 0.6); }
      else if (e.type === 'picked') { if (tv) A.sfx('blip', 0.4); }
      else if (e.type === 'turn') { if (!tv && e.who === me) { A.sfx('yourturn', 0.8); buzz([60, 40, 60]); } else if (tv) A.sfx('turn', 0.4); }
      else if (e.type === 'draw') { dealTo(v, e.who, e.n, tv, at); if (big(e)) later(() => A.sfx('draw', 0.4)); t += 160 * e.n + 200; }
      else if (e.type === 'play') {
        // the card flies from the player's hand (my own: from where it sat in my hand) to the pile
        const ra = fromRect(e.by);
        later(() => { flyR(ra, R(q(tv, '.gh-disc')), tv, card(e.card, { cls: 'sm' }), { dur: 460 }); if (big(e)) A.sfx(e.card === 'chem' ? 'flick' : 'snap', 0.7); });
        t += 460;
        const at2 = t, then = f => setTimeout(f, at2);
        if (e.card === 'chem') then(() => { fxAt(e.to, tv, 'slash' + sm(e), '<i class="gh-slash"></i>', 900); if (big(e)) A.sfx('attack', 0.5); if (!tv && e.to === me) { buzz([80, 40, 80]); A.sfx('targeted', 0.7); } });
        else if (e.card === 'amkhi' || e.card === 'loanchien') then(() => { fxAt(e.by, tv, 'ripple ' + e.card + sm(e), '<i></i><i></i><i></i>', 1400); if (big(e)) { bigMoment(tv, '<b>' + (e.card === 'amkhi' ? '✴️ Ám Khí!' : '🌪️ Loạn Chiến!') + '</b><small>' + who(v, e.by) + '</small>', 'aoe', 1500); A.sfx(e.card === 'amkhi' ? 'crackers' : 'shout', 0.6); shake(2, false); } if (!tv && e.by !== me) buzz([120, 50, 120]); });
        else if (e.card === 'quyetdau') then(() => { fxAt(e.by, tv, 'duel' + sm(e), bicon('quyetdau'), 1300); fxAt(e.to, tv, 'duel' + sm(e), bicon('quyetdau'), 1300); if (big(e)) { bigMoment(tv, '<div class="gh-vs">' + face(v, e.by, 'mom') + '<i>' + card('quyetdau', { cls: 'sm' }) + '</i>' + face(v, e.to, 'mom') + '</div><b>Quyết Đấu!</b><small>' + who(v, e.by) + ' thách ' + whoL(v, e.to) + '</small>', 'duel', 1800); A.sfx('claw', 0.6); shake(2, false); } if (!tv && e.to === me) buzz([60, 30, 60]); });
        else if (e.card === 'ruou' || e.card === 'tiecruou') { if (big(e)) then(() => A.sfx('lift', 0.5)); }
        else if (e.card === 'tinhbao') { if (big(e)) then(() => A.sfx('peek', 0.5)); }
      } else if (e.type === 'hit') {
        later(() => {
          fxAt(e.to, tv, 'hit' + sm(e), '<b>−' + e.n + '</b>', 1400);
          if (big(e)) A.sfx('pow', 0.7);
          if (!tv && e.to === me) { shake(2, true); buzz([200, 60, 120]); } else if (tv) shake(1, false);
        }); t += 250;
      } else if (e.type === 'dodge') {
        later(() => { flyR(R(portEl(e.who, tv)), R(q(tv, '.gh-disc')), tv, card(e.card, { cls: 'sm' }), { dur: 420, s1: 0.8, cls: 'under' }); fxAt(e.who, tv, 'dodge' + sm(e), '<b>' + (e.card === 'do' ? '🛡️' : '⚔️') + '</b><em>' + (e.kind === 'loan' ? 'Chém!' : 'Đỡ!') + '</em>', 1200); if (big(e)) A.sfx('knock', 0.6); }); t += 160;
      } else if (e.type === 'duelhit') { later(() => { (e.cards || ['chem']).forEach((c, i) => flyR(R(portEl(e.who, tv)), R(q(tv, '.gh-disc')), tv, card(c, { cls: 'sm' }), { dur: 420, delay: i * 140, s1: 0.8 })); fxAt(e.who, tv, 'dodge duelhit' + sm(e), '<b>⚔️</b><em>Chém!</em>', 1000); if (big(e)) A.sfx('snap', 0.7); }); t += 160; }
      else if (e.type === 'duelend') { later(() => { fxAt(e.winner, tv, 'win' + sm(e), '<em>Thắng!</em>', 1300); }); }
      else if (e.type === 'heal') { later(() => { fxAt(e.who, tv, 'heal' + sm(e), '<b>+' + e.n + '</b>', 1300); if (big(e)) A.sfx('coin', 0.5); }); }
      else if (e.type === 'save') { later(() => { fxAt(e.who, tv, 'save', '<b>' + (e.how === 'ruou' ? card('ruou', { cls: 'sm' }) : heroPic('hoathuong', 'mom')) + '</b><em>Thoát chết!</em>', 1800); if (big(e)) A.sfx('saved', 0.7); if (!tv && e.who === me) buzz([40, 30, 40]); }); t += 500; }
      else if (e.type === 'death') {
        later(() => {
          fxAt(e.who, tv, 'death' + sm(e), '<i class="gh-skull">💀</i>', 2200);
          if (big(e) || e.role === 'mc') bigMoment(tv, rolePic(e.role, 'mom') + '<div><b>' + who(v, e.who) + ' gục ngã</b><small>' + G().ROLE[e.role] + (e.by ? ' · bởi ' + whoL(v, e.by) : '') + '</small></div>', 'death r-' + e.role, 2600);
          if (big(e)) { A.sfx(e.role === 'mc' ? 'explode' : 'crash', 0.7); shake(e.role === 'mc' ? 3 : 2, !tv && e.who === me); }
          if (!tv && e.who === me) buzz([300, 100, 300]);
        }, 300); t += 2900; // what comes next (the reward, the penalty, the end) waits for the banner to go
      } else if (e.type === 'equip') {
        const ra = fromRect(e.who), slot = G().CARDS[e.card].eq;
        later(() => {
          const s = seatEl(e.who, tv), dest = s && (s.querySelector('.gh-eq[data-k="' + slot + '"]') || s.querySelector('.gh-sport'));
          if (dest && dest.classList.contains('gh-eq')) dest.animate([{ opacity: 0 }, { opacity: 0, offset: 0.99 }, { opacity: 1 }], { duration: 480 });
          flyR(ra, R(dest), tv, card(e.card, { cls: 'sm' }), { dur: 480, s1: 0.45, onland: () => { if (dest) dest.animate([{ transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.3,1.6,.5,1)' }); } });
          if (big(e)) A.sfx('chip', 0.6);
        }); t += 480;
      }
      else if (e.type === 'steal') {
        incAdd(v, e.by, 1, tv, false);
        later(() => {
          const dest = !tv && e.by === me ? R(q(false, '.gh-hand')) : R(portEl(e.by, tv));
          const src = !tv && e.from === me ? R(q(false, '.gh-hand')) : R(portEl(e.from, tv));
          flyR(src, dest, tv, e.card ? card(e.card, { cls: 'sm' }) : back('flyback'), { dur: 560, onland: () => incLand(tv, e.by, false, me) });
          fxAt(e.from, tv, 'nudge' + sm(e), '<em>' + (e.card && !tv && e.from === me ? '−' + esc(cname(e.card)) : '−1 lá') + '</em>', 1400);
          if (big(e)) A.sfx('steal', 0.6); if (!tv && e.from === me) { buzz([60]); shake(1, true); }
        }); t += 300;
      } else if (e.type === 'break') {
        later(() => { flyR(R(portEl(e.from, tv)), R(q(tv, '.gh-disc')), tv, card(e.card, { cls: 'sm' }), { dur: 520 }); fxAt(e.from, tv, 'break' + sm(e), '💥', 900); if (big(e)) A.sfx('explode', 0.35); if (!tv && e.from === me) { buzz([60]); shake(1, true); } }); t += 300;
      } else if (e.type === 'monk' || e.type === 'discard') {
        const n = e.type === 'monk' ? 2 : e.n;
        later(() => { for (let i = 0; i < n; i++) flyR(R(portEl(e.who, tv)), R(q(tv, '.gh-disc')), tv, back('flyback'), { dur: 420, delay: i * 120, s1: 0.8 }); if (big(e)) A.sfx('fold', 0.4); });
      }
      else if (e.type === 'reward') { later(() => { fxAt(e.who, tv, 'reward' + sm(e), '<em>+' + e.n + ' lá</em>', 1400); if (big(e)) A.sfx('give', 0.6); }); dealTo(v, e.who, e.n, tv, at + 200); t += 160 * e.n + 400; }
      else if (e.type === 'penalty') { later(() => { fxAt(e.who, tv, 'penalty', '<em>Mất hết bài</em>', 1800); bigMoment(tv, rolePic('mc', 'mom') + '<div><b>Minh Chủ hạ nhầm Hộ Pháp!</b><small>' + who(v, e.who) + ' mất hết bài và trang bị</small></div>', 'death penalty r-mc', 2600); A.sfx('miss', 0.8); rainFx(tv, 3000); shake(2, !tv && e.who === me); }); t += 2400; }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(me) >= 0, lost = !tv && v.inGame && !won && e.win;
        gh.hold[v.game] = Date.now() + t + 400; // the last blow plays out on the table, then the end screen
        setTimeout(() => {
          if (lost) { A.sfx('miss', 0.8); return; }
          if (tv || !quiet || won) A.sfx('win', 0.8);
          if ((tv || won) && C && C.confetti) C.confetti(110);
        }, t + 500);
      }
    });
  }

  /* ---------- taps ---------- */
  function send(ctx, m) { ctx.send(m); }
  const GUESS = [null, 'hp', 'pd', 'md'];
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'gh-guide') { gh.guide = !gh.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    const A = K();
    if (a === 'gh-pick') { A.sfx('flip', 0.6); send(ctx, { type: 'pick', hero: el.dataset.hero }); return; }
    if (a === 'gh-look') { const id = +el.dataset.id; gh.sel = gh.sel === id ? null : id; gh.look = null; A.sfx('flip', 0.3); ctx.render(); return; }
    if (a === 'gh-card') {
      const id = +el.dataset.id, c = v.hand.find(x => x.id === id); if (!c) return;
      gh.from = { r: el.getBoundingClientRect(), t: Date.now() };
      if (v.myResp) {
        if (v.myResp.types.indexOf(c.t) < 0) return;
        if (v.myResp.k === 1) { A.sfx('knock', 0.5); send(ctx, { type: 'resp', ids: [id] }); return; }
        const i = gh.drop.indexOf(id); if (i >= 0) gh.drop.splice(i, 1); else gh.drop.push(id);
        if (gh.drop.length === v.myResp.k) { send(ctx, { type: 'resp', ids: gh.drop.slice() }); gh.drop = []; }
        ctx.render(); return;
      }
      if (v.mustDrop || gh.monk) {
        const i = gh.drop.indexOf(id), lim = gh.monk ? 2 : v.mustDrop;
        if (i >= 0) gh.drop.splice(i, 1); else if (gh.drop.length < lim) gh.drop.push(id);
        A.sfx('flip', 0.3); ctx.render(); return;
      }
      if (!v.myTurn || v.sub !== 'play') return;
      gh.sel = gh.sel === id ? null : id; gh.tgt = null; gh.what = null; gh.look = null; A.sfx('flip', 0.3); ctx.render(); return;
    }
    if (a === 'gh-use') { const c = selCard(v); if (c) useCard(v, c, ctx); return; }
    if (a === 'gh-seat') {
      const n = el.dataset.name, x = seatOf(v, n); if (!x) return;
      if (canGuess(v, x)) { const cur = (v.myGuess || {})[n] || null, next = GUESS[(GUESS.indexOf(cur) + 1) % GUESS.length]; A.sfx('flip', 0.4); send(ctx, { type: 'guess', who: n, role: next }); return; }
      if (v.myTurn && v.sub === 'draw' && x.alive && x.cards) { A.sfx('steal', 0.5); send(ctx, { type: 'drawfrom', from: n }); return; }
      const c = selCard(v);
      if (c && v.myTurn && v.sub === 'play' && targets(v, c.t).indexOf(n) >= 0) {
        if (gh.tgt === n && !(c.t === 'trom' || c.t === 'pha')) { fire(v, c, ctx); return; }
        gh.tgt = n; gh.what = null; gh.look = null;
        if ((c.t === 'trom' || c.t === 'pha') && !SLOTS.some(k => x.eq[k])) gh.what = 'hand';
        A.sfx('flip', 0.4); ctx.render(); return;
      }
      gh.look = gh.look === n ? null : n; ctx.render(); return;
    }
    if (a === 'gh-take') { gh.what = el.dataset.what; A.sfx('flip', 0.3); ctx.render(); return; }
    if (a === 'gh-go') { const c = selCard(v); if (c && gh.tgt) fire(v, c, ctx); return; }
    if (a === 'gh-cancel') { gh.tgt = null; gh.what = null; gh.sel = null; gh.monk = false; gh.drop = []; ctx.render(); return; }
    if (a === 'gh-resp') {
      if (el.dataset.no) { A.sfx('thump', 0.4); send(ctx, { type: 'resp', ids: [] }); return; }
      if (v.myResp && v.myResp.ids) { A.sfx('knock', 0.5); const c = v.hand.find(x => x.id === v.myResp.ids[0]), ce = c && document.querySelector('.pk-ph.gh .gh-card[data-id="' + c.id + '"]'); if (ce) gh.from = { r: ce.getBoundingClientRect(), t: Date.now() }; send(ctx, { type: 'resp', ids: v.myResp.ids }); }
      return;
    }
    if (a === 'gh-deck') { A.sfx('draw', 0.5); send(ctx, { type: 'drawfrom', from: null }); return; }
    if (a === 'gh-end') { A.sfx('knock', 0.4); gh.sel = null; gh.tgt = null; gh.monk = false; send(ctx, { type: 'end' }); return; }
    if (a === 'gh-drop') { if (gh.drop.length !== v.mustDrop) return; A.sfx('fold', 0.5); send(ctx, { type: 'discard', ids: gh.drop.slice() }); gh.drop = []; return; }
    if (a === 'gh-monk') { gh.monk = true; gh.drop = []; gh.sel = null; gh.tgt = null; ctx.render(); return; }
    if (a === 'gh-monkgo') { if (gh.drop.length !== 2) return; send(ctx, { type: 'monk', ids: gh.drop.slice() }); gh.monk = false; gh.drop = []; ctx.render(); }
  }
  function fire(v, c, ctx) {
    const m = { type: 'play', id: c.id, to: gh.tgt };
    if (c.t === 'trom' || c.t === 'pha') m.what = gh.what || 'hand';
    const ce = document.querySelector('.pk-ph.gh .gh-card[data-id="' + c.id + '"]'); if (ce) gh.from = { r: ce.getBoundingClientRect(), t: Date.now() };
    K().sfx(c.t === 'chem' ? 'flick' : 'snap', 0.6);
    ctx.send(m); gh.sel = null; gh.tgt = null; gh.what = null; ctx.render();
  }
  function useCard(v, c, ctx) {
    const def = G().CARDS[c.t];
    const ce = document.querySelector('.pk-ph.gh .gh-card[data-id="' + c.id + '"]'); if (ce) gh.from = { r: ce.getBoundingClientRect(), t: Date.now() };
    K().sfx(def.eq ? 'chip' : 'snap', 0.6);
    ctx.send({ type: 'play', id: c.id }); gh.sel = null; gh.tgt = null; ctx.render();
  }
  // hold the role card to peek (let go and it hides)
  (function holdRole() {
    if (typeof document === 'undefined') return;
    document.addEventListener('pointerdown', e => { const h = e.target.closest && e.target.closest('[data-ghpeek]'); if (!h) return; e.preventDefault(); gh.peek = true; K().sfx('flip', 0.5); if (gh.render) gh.render(); });
    const off = () => { if (!gh.peek) return; gh.peek = false; if (gh.render) gh.render(); };
    document.addEventListener('pointerup', off); document.addEventListener('pointercancel', off);
    window.addEventListener('blur', off); document.addEventListener('visibilitychange', off);
    document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('[data-ghpeek]')) e.preventDefault(); });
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
      case 'penalty': return 2400;
      case 'save': return 500;
      case 'steal': case 'equip': return 460;
      case 'play': return e.card === 'quyetdau' ? 1800 : 250; // the duel moment reads before the first answer
      case 'deal': case 'picked': case 'start': return 1200;
      default: return 120;
    }
  }
  function recTail(e) {
    return ({ draw: 460, reward: 660, steal: 520, hit: 900, dodge: 700, duelhit: 700, heal: 700, save: 900, play: 700, discard: 420, monk: 600 })[e.type] || 0;
  }
  function recGapFor(S, m) {
    const base = ({ resp: 900, end: 600, pick: 900, discard: 900, drawfrom: 900 })[m.type] || 1250;
    const evs = (S.events || []).filter(e => e.seq > recSeq), list = recSeq < 0 ? evs.slice(-3) : evs;
    if (evs.length) recSeq = evs[evs.length - 1].seq;
    const need = list.reduce((a, e) => a + recStep(e), 0) + list.reduce((a, e) => Math.max(a, recTail(e)), 0) + 200;
    return Math.min(6000, Math.max(base, need));
  }
  // drive Nam's move through the real buttons: one tap per step, each on the freshly rendered phone
  function recTap(m, S) {
    const P = '.pk-ph.gh ', el = sel => document.querySelector(P + sel);
    const cardSel = id => '[data-act="gh-card"][data-id="' + id + '"]', seatSel = n => '[data-act="gh-seat"][data-name="' + String(n).replace(/"/g, '\\"') + '"]';
    let steps = null;
    if (m.type === 'pick') steps = ['[data-act="gh-pick"][data-hero="' + m.hero + '"]'];
    else if (m.type === 'drawfrom') steps = [m.from ? seatSel(m.from) : '[data-act="gh-deck"]'];
    else if (m.type === 'end') steps = ['[data-act="gh-end"]'];
    else if (m.type === 'discard') steps = m.ids.map(cardSel).concat('[data-act="gh-drop"]');
    else if (m.type === 'monk') steps = ['[data-act="gh-monk"]'].concat(m.ids.map(cardSel), '[data-act="gh-monkgo"]');
    else if (m.type === 'resp') steps = m.ids.length ? m.ids.map(cardSel) : ['[data-act="gh-resp"][data-no="1"]'];
    else if (m.type === 'play') {
      steps = [cardSel(m.id)];
      if (m.to) { steps.push(seatSel(m.to)); if (m.what) steps.push('[data-act="gh-take"][data-what="' + m.what + '"]'); steps.push('[data-act="gh-go"]'); }
      else steps.push('[data-act="gh-use"]');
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

  window.GiangHoUI = {
    phone, tvHTML, onAct, phoneModal, recGapFor, recTap, recGap: 1000, // Nam's own taps: GEN_AUTO waits recGap + 600 after each (a 4-tap play needs ~0.9 s)
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first) => { const L0 = gh.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); gh.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML: (v, attr) => { const o = v.ghOpts || {}, Rw = (k, l, list) => CT().optsRow(v, attr, k, l, list, o); return '<div class="pk-opts">' + Rw('turnSec', 'Mỗi lượt', [[0, 'Không'], [30, '30s'], [45, '45s'], [60, '60s']]) + Rw('heroes', 'Nhân vật', [[1, 'Có'], [0, 'Không']]) + '</div>'; },
    rulesHTML: rules,
    // a picture that fails is retried once (a hiccup must not hide the art for the whole session); the second failure keeps the fallback
    _miss: img => { const m = miss(), k = img.getAttribute('src').replace(/&r=1$/, ''); m[k] = (m[k] || 0) + 1; if (m[k] < 2) setTimeout(() => { if (img.isConnected) img.src = k + '&r=1'; }, 700); else img.remove(); },
    _peek: on => { gh.peek = !!on; if (gh.render) gh.render(); } // test harness: hold the role card
  };
})();
