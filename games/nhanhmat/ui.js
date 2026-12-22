/* Nhanh Mắt: the phone and the big screen. Vietnamese only (NAM-NGU §1b).
   Phone (one screen, no scrolling, no button row: the card IS the button):
     top    the mode and the pile left, the moment in a few words, Luật;
     table  the centre card with the other players down both sides (avatar, name, cards; ✗ while frozen);
     mine   your card, as big as the room allows; tap the symbol it shares with the centre card.
   The tap answers at once on the phone (a pop on the symbol; a wrong one shakes and freezes you), the server decides
   who was first. The win: the match glows on both cards, the centre card flies to the winner (Gom) or the winner's card
   flies onto the centre (Xả), a sparkle, +1, the reaction time.
   Big screen: the café table; the centre card huge in the middle (the pile under it), everyone down both sides with
   their own card, so the room can shout. The end: the ranking rolls in, the race strip (who won each card), the
   fastest eyes, the longest streak, the most frozen. Card geometry: 4 packed layouts of 6 circles in the plain centre
   of card.webp, turned and mirrored per card, each symbol at its own angle, all from a hash of the card id (stable).
   The shell routes data-act="nm-…" clicks here; symbol taps are caught on pointerdown (faster than click). */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const NM = () => window.NhanhMat;
  const AV = '?v=1';
  const OWN = { bong: 1, co4la: 1, duahau: 1, ga: 1, mattrang: 1, mattroi: 1, meo: 1, ngua: 1, o: 1, ot: 1, vit: 1 };
  const symSrc = k => (OWN[k] ? 'art/nhanhmat/sym-' : 'art/lathinh/face-') + k + '.webp' + AV;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const nm = { guide: false, born: {}, seen: 0, render: null, rerender: null, ctx: null, v: null, tap: null, frT: 0 };
  const born = key => { const t = nm.born[key] || (nm.born[key] = Date.now()); return Date.now() - t; };
  // ms since a moment began on the server (re-renders keep the same answer: animations continue, never restart)
  const since = (v, ago) => Date.now() - ((v.receivedAt || Date.now()) - (ago || 0));
  const hashS = str => { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const meOf = v => v.players.find(p => p.name === v.me);
  const shared = (a, b) => (a == null || b == null || !NM()) ? null : NM().shared(a, b)[0];
  const dl = el => 'animation-delay:' + Math.round(-el) + 'ms'; // a moment el ms old (negative el: it starts later)
  const secs = ms => (ms / 1000).toFixed(1).replace('.', ',') + 's';

  /* ---------- the card: 6 stickers packed in the ivory disc ---------- */
  // circles (x, y, r) in card radii, reaching r .86 (just into the cloud ring), the smallest r .235 (QA: the smallest picture
  // must read at 160 px); found by a packing search (scratch pack.js: grow the small ones, push apart), then turned per card
  const LAYOUTS = [
    [[0.432, -0.219, 0.372], [0.214, 0.471, 0.343], [-0.169, -0.535, 0.299], [-0.4, 0.439, 0.267], [-0.592, -0.178, 0.242], [-0.141, 0.003, 0.235]],
    [[0.301, -0.396, 0.359], [0.373, 0.329, 0.359], [-0.252, 0.516, 0.286], [-0.407, -0.434, 0.257], [-0.155, -0.001, 0.235], [-0.611, 0.131, 0.235]],
    [[-0.229, -0.394, 0.401], [0.56, 0.095, 0.292], [0.19, 0.544, 0.284], [0.426, -0.436, 0.25], [-0.34, 0.516, 0.242], [-0.613, 0.12, 0.235]],
    [[-0.399, 0.362, 0.321], [-0.456, -0.284, 0.32], [0.224, 0.5, 0.312], [0.57, 0.002, 0.29], [0.285, -0.497, 0.254], [0.04, -0.02, 0.235]]
  ];
  const geoCache = {};
  function geo(id) {
    if (geoCache[id]) return geoCache[id];
    let h = hashS('nm-card-' + id);
    const next = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; h = (h ^ (h >>> 16)) >>> 0; return h / 4294967296; };
    const L = LAYOUTS[Math.floor(next() * LAYOUTS.length)], th = next() * Math.PI * 2, flip = next() < 0.5 ? -1 : 1;
    const syms = NM().DECK[id].slice();
    for (let i = syms.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [syms[i], syms[j]] = [syms[j], syms[i]]; }
    // trâu (dark and fine-lined) reads worst small: it never takes one of the two smallest slots
    const ti = syms.indexOf('trau'); if (ti >= 4) { const j = ti - 4; [syms[ti], syms[j]] = [syms[j], syms[ti]]; }
    const out = syms.map((k, i) => { const c = L[i], x = c[0] * flip, y = c[1];
      return { k, x: x * Math.cos(th) - y * Math.sin(th), y: x * Math.sin(th) + y * Math.cos(th), r: c[2], rot: Math.round(next() * 360 - 180) }; });
    return (geoCache[id] = out);
  }
  // one card. o: { cls, key, hit (the symbol to glow), tap (tappable), miss (the symbol tapped wrong), style }
  function card(id, o) {
    o = o || {};
    if (id == null) return '';
    const s = geo(id).map(g => '<span class="nm-s' + (o.hit === g.k ? ' hit' : '') + (o.miss === g.k ? ' miss' : '') + '"' + (o.tap ? ' data-nm-sym="' + g.k + '"' : '') +
      ' style="left:' + (50 + g.x * 50).toFixed(2) + '%;top:' + (50 + g.y * 50).toFixed(2) + '%;width:' + (g.r * 104).toFixed(2) + '%;--r:' + g.rot + 'deg"><img src="' + symSrc(g.k) + '" alt="" draggable="false"></span>').join('');
    return '<div class="nm-card ' + (o.cls || '') + '"' + (o.key ? ' data-key="' + o.key + '"' : '') + ' data-card="' + id + '"' + (o.style ? ' style="' + o.style + '"' : '') + '>' +
      '<img class="nm-face" src="art/nhanhmat/card.webp' + AV + '" alt="" draggable="false">' + s + '</div>';
  }
  const back = (cls, key, bare) => '<div class="nm-card nm-back ' + (cls || '') + '"' + (key ? ' data-key="' + key + '"' : '') + '>' + (bare ? '' : '<i class="nm-eye">👀</i>') + '</div>';
  const FLIP = 420; // the centre card's flip-up (nmFlipIn)

  /* ---------- seats round the centre card (the others; you are the big card) ---------- */
  function sides(v, tv) {
    const others = tv ? v.players.slice() : v.players.filter(p => p.name !== v.me);
    const nL = Math.ceil(others.length / 2);
    return { L: others.slice(0, nL), R: others.slice(nL), all: others };
  }
  // where a seat is, seen from the centre card (for the card's flight): side, and the row's offset
  function seatDir(v, name, tv) {
    const sd = sides(v, tv);
    let i = sd.L.findIndex(p => p.name === name); if (i >= 0) return { x: -1, y: (i - (sd.L.length - 1) / 2) };
    i = sd.R.findIndex(p => p.name === name); if (i >= 0) return { x: 1, y: (i - (sd.R.length - 1) / 2) };
    return { x: 0, y: 0, me: 1 };
  }
  // a count: cards won (Gom), or cards left in your pile (Xả: a little stack in front, so it never reads as a score)
  const cnt = (v, n) => (v.mode === 'xa' ? '<i class="nm-pile" aria-hidden="true"></i>' : '') + n;
  function seat(v, p, tv) {
    const fr = v.stage === 'race' && p.frozen > 0, won = (v.stage === 'won' || v.final) && v.last && v.last.who === p.name;
    const lead = v.phase === 'play' && v.mode === 'gom' && p.score > 0 && v.players.every(q => q.score <= p.score);
    return '<div class="nm-seat' + (fr ? ' frozen' : '') + (won ? ' won' : '') + (lead ? ' lead' : '') + '" data-zone="' + esc(p.name) + '" data-key="st-' + esc(p.name) + '">' +
      '<span class="nm-sav">' + K().av(p.name, tv ? 'md' : 'sm') + (fr ? '<i class="nm-ice">✗</i>' : '') + '</span>' +
      '<span class="nm-sinfo"><small>' + esc(p.name) + '</small><b>' + cnt(v, p.score) + '</b></span>' +
      (tv && p.top != null ? '<span class="nm-smini">' + mini(v, p, won) + '</span>' : '') + '</div>';
  }
  // the TV seat's own card (class nm-mini: the shell's .mini is a dimmed close button). Face down during 3·2·1, like the
  // phones; when the seat wins a Gom card, its old card stays until the flight lands and the won card appears on it
  function mini(v, p, won) {
    if (v.stage === 'count') return back('nm-mini', 'tb-' + p.name + v.game, true);
    const L = v.last, hit = won && v.mode === 'gom' && v.stage === 'won' ? L.sym : null;
    if (!(hit && L.from != null && L.from !== p.top)) return card(p.top, { cls: 'nm-mini', key: 'tm-' + p.top, hit });
    const el = Math.round(since(v, v.stageAgo));
    return card(L.from, { cls: 'nm-mini', key: 'tm-' + L.from }) + card(p.top, { cls: 'nm-mini nm-arrive' + (v.final ? ' fin' : ''), key: 'tm-' + p.top, hit, style: dl(el) });
  }

  /* ---------- the centre: the count, the card in play, the card in flight ---------- */
  function centre(v, tv) {
    const st = v.stage, L = v.last, T = tv ? 't' : '';
    let h = '';
    // the face-up pile under the centre card (Gom): its thickness is the cards left
    if (v.mode === 'gom') { const n = Math.min(5, Math.ceil(v.deckLeft / 5));
      h += '<div class="nm-deck">' + Array.from({ length: n }, (_, i) => '<i style="--i:' + (i + 1) + '"></i>').join('') + '</div>'; }
    if (st === 'count') {
      const el = since(v, v.stageAgo), k = 'cd' + v.game + T;
      return h + back('nm-ccard', 'cb' + v.game, true) + '<div class="nm-count" data-key="' + k + '" data-keep="' + k + '">' + ['3', '2', '1'].map((d, i) => '<b style="animation-delay:' + Math.round(i * 1000 - el) + 'ms">' + d + '</b>').join('') + '</div>';
    }
    if (st === 'race' && v.centre != null) {
      // born() is the flip's start; after a win it was set during the beat (the card began flipping as the won card left)
      const k = 'cc-' + v.centre + '-' + v.round + T, el = born(k);
      return h + card(v.centre, { cls: 'nm-ccard' + (el > 700 ? '' : ' in'), key: k, tap: !tv && v.inGame, style: el > 700 ? '' : dl(el) });
    }
    if (st === 'won' && L) {
      const el = Math.round(since(v, v.stageAgo)), k = 'fw-' + L.round + T, d = seatDir(v, L.who, tv), mine = !tv && L.who === v.me, fin = v.final;
      // one symbol glows, the same on every card you see: on the phone after someone else's win, the one YOUR card shares
      // with the card that was up (what you missed); otherwise the winning match
      const look = !tv && !mine && v.myTop != null ? shared(v.myTop, L.prev) : L.sym;
      const fly = '--dx:' + (mine ? 0 : d.x) + ';--dy:' + (mine ? 0 : d.y) + ';' + dl(el); // the seat's side and row (CSS turns it into the distance)
      const splash = fin ? '<div class="nm-last" data-key="ls' + L.round + T + '" data-keep="ls' + L.round + T + '" style="' + dl(el) + '"><i></i><b>Lá cuối!</b></div>' : '';
      if (v.mode === 'gom') { // the centre card glows on its match, then flies to the winner (down into your hand when it is you)
        let nx = ''; // the next card starts flipping up as the won one leaves, so the race resumes the moment the beat ends
        if (v.next != null) { const k2 = 'cc-' + v.next + '-' + (L.round + 1) + T, fs = v.winMs - FLIP - el;
          if (el >= 0 && !nm.born[k2]) nm.born[k2] = Date.now() + fs; // remembered once the beat has really begun
          nx = card(v.next, { cls: 'nm-ccard in', key: k2, style: dl(nm.born[k2] ? born(k2) : -fs) }); }
        return h + nx + card(L.card, { cls: 'nm-ccard nm-out' + (mine ? ' me' : '') + (fin ? ' fin' : ''), key: k, hit: look, style: fly }) + splash;
      }
      // Xả: the old centre stays under, glowing; the winner's card flies onto it from their seat (up from your hand)
      return h + card(L.prev, { cls: 'nm-ccard nm-under', key: 'cp-' + L.prev + T, hit: look }) +
        card(L.card, { cls: 'nm-ccard nm-land' + (mine ? ' me' : ''), key: k, hit: look === L.sym ? L.sym : null, style: fly }) + splash;
    }
    return h;
  }

  /* ---------- phone ---------- */
  // the phone end: Về phòng / Ván nữa sit at the bottom; the highlights show as many as fit above them (last ones go first)
  function fitEnd() {
    const sec = document.querySelector('.pk-ph.nm.over'), end = sec && sec.querySelector('.nm-end'); if (!end) return;
    // layout boxes only (offsetTop/Height ignore the roll-in transforms, which would read as overflow)
    const back = end.querySelector('.nm-endback'), over = () => back && back.offsetTop + back.offsetHeight > end.clientHeight + 1;
    const rows = [...end.querySelectorAll('.nm-final li, .nm-hl li')], lis = [...end.querySelectorAll('.nm-hl li')];
    rows.forEach(li => { li.style.minHeight = ''; li.classList.remove('cut'); });
    // the order they go: Thắng liền first, then Mắt nhanh nhất; Khựng nhiều nhất (the room's favourite) stays longest
    const order = lis.filter(li => li.classList.contains('streak')).concat(lis.filter(li => li.classList.contains('fast')), lis.filter(li => li.classList.contains('cold')));
    for (let i = 0; i < order.length && over(); i++) order[i].classList.add('cut');
    // room to spare (a tall phone): the rows grow, up to 22 px each, instead of an empty band above the buttons
    const pr = back && back.previousElementSibling, free = pr ? back.offsetTop - (pr.offsetTop + pr.offsetHeight) - 12 : 0, // Về phòng sits at the bottom (margin-top: auto): the band is above it
      shown = rows.filter(li => !li.classList.contains('cut'));
    if (free > 4 && shown.length) { const g = Math.min(22, Math.floor(free / shown.length)), hs = shown.map(li => li.offsetHeight); shown.forEach((li, i) => { li.style.minHeight = (hs[i] + g) + 'px'; }); }
  }
  function phone(v, ctx) {
    nm.render = ctx.render; nm.ctx = ctx; nm.v = v;
    if (v.phase === 'over') { // fit the highlights now, and again once faces and fonts have loaded
      requestAnimationFrame(fitEnd); setTimeout(fitEnd, 400);
      return '<section class="pk-ph nm over">' + endHTML(v, false) + '</section>';
    }
    const me = meOf(v), sd = sides(v, false), st = v.stage, L = v.last;
    const top = '<div class="nm-top"><span class="nm-mode">' + (v.mode === 'xa' ? '<b>Xả bài</b><small>hết bài trước thắng</small>' : '<b>Gom bài</b><small>còn ' + v.deckLeft + ' lá</small>') + '</span>' +
      '<span class="nm-say">' + say(v) + '</span><button class="pk-guide-btn" data-act="nm-guide">Luật</button></div>';
    const table = '<div class="nm-table n' + sd.all.length + '"><div class="nm-side l">' + sd.L.map(p => seat(v, p)).join('') + '</div>' +
      '<div class="nm-mid">' + centre(v, false) + '</div><div class="nm-side r">' + sd.R.map(p => seat(v, p)).join('') + '</div></div>';
    let mine;
    if (me) {
      const fr = st === 'race' && v.myFrozen > 0, wonMe = st === 'won' && L && L.who === v.me;
      let body;
      if (st === 'count') body = back('nm-my', 'mb' + v.game);
      else if (v.myTop == null) body = '<div class="nm-card nm-empty"><b>Hết bài!</b></div>';
      else {
        // after someone else's win, your card shows where its match was (what you missed, the same symbol that glows on the
        // centre card); your own Gom win glows on the card you won; after your own Xả win your next card is plain
        const hit = st === 'won' && L ? (wonMe ? (v.mode === 'gom' ? L.sym : null) : shared(v.myTop, L.prev)) : null;
        const k = 'my-' + v.myTop, el = wonMe ? Math.round(since(v, v.stageAgo)) : 0;
        const cls = 'nm-my' + (fr ? ' frozen' : '') + (wonMe ? (v.mode === 'gom' ? ' nm-catch' : ' nm-next') : '') + (st === 'won' && !wonMe ? ' nm-missed' : '');
        body = card(v.myTop, { cls, key: k, hit, tap: st === 'race', miss: fr && nm.tap ? nm.tap.miss : null, style: wonMe ? dl(el) : '' });
        // Gom: your old card glows on the match and sinks away as the won card drops in over it (never an empty table)
        if (wonMe && v.mode === 'gom' && L.from != null && L.from !== v.myTop) body = card(L.from, { cls: 'nm-my nm-gone', key: 'mg-' + L.round, hit: L.sym, style: dl(el) }) + body;
        if (fr) { const k2 = 'fz' + Math.round(((v.receivedAt || 0) + v.myFrozen) / 50); body += '<div class="nm-freeze" data-key="' + k2 + '" data-keep="' + k2 + '" style="--fz:' + v.freezeMs + 'ms;animation-delay:-' + (v.freezeMs - v.myFrozen) + 'ms"><b>Khựng!</b><i></i></div>'; }
      }
      mine = '<div class="nm-mine"><div class="nm-me"><span class="nm-meav">' + K().av(v.me, 'sm') + '</span><span><small>Bạn</small><b>' + cnt(v, me.score) + '</b></span></div>' +
        '<div class="nm-mycard">' + body + '</div><i class="fab-spot" aria-hidden="true"></i><i class="chat-spot" aria-hidden="true"></i></div>'; // chat/chat.js parks its button on .chat-spot (no button row here)
    } else mine = '<p class="pk-watch">👀 Bạn đang xem ván này</p>';
    // the redraw a freeze running out needs (nothing else would send one)
    clearTimeout(nm.frT);
    const fz = Math.max(v.myFrozen || 0, ...v.players.map(p => p.frozen || 0));
    if (st === 'race' && fz > 0) nm.frT = setTimeout(() => ctx.render(), fz - Math.max(0, Date.now() - (v.receivedAt || Date.now())) + 30);
    return '<section class="pk-ph nm play st-' + st + (me ? '' : ' watch') + '">' + top + table + mine + '</section>';
  }
  // the status line: one short sentence about this moment
  function say(v) {
    const L = v.last;
    if (v.stage === 'count') return 'Chuẩn bị…';
    // your own win: the +1 pop carries your time, so the line just says it was you
    if (v.stage === 'won' && L) return v.final ? (L.who === v.me ? '<b class="g">Bạn</b>' : '<b>' + esc(L.who) + '</b>') + (v.mode === 'xa' ? ' xả lá cuối' : ' lấy lá cuối') : L.who === v.me ? '<b class="g">Bạn nhanh nhất!</b>' : '<b>' + esc(L.who) + '</b> · ' + secs(L.ms);
    if (v.stage === 'race') return 'Tìm hình giống!'; // a freeze says Khựng! on your card, once
    return '';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    const bg = '<div class="nm-tvbg"></div>';
    if (v.phase === 'over') return '<main class="nm-tv over">' + bg + endHTML(v, true) + '</main>';
    const sd = sides(v, true), L = v.last;
    const msg = v.stage === 'count' ? 'Chuẩn bị nhìn!' : v.stage === 'won' && L ? '<b>' + esc(L.who) + '</b> nhanh mắt! <small>' + secs(L.ms) + ' · ' + esc(v.symNames[L.sym]) + '</small>'
      : ''; // no standing line during the race (§6): the room knows what to do
    return '<main class="nm-tv st-' + v.stage + ' n' + v.players.length + '">' + bg +
      '<div class="nm-tvside l">' + sd.L.map(p => seat(v, p, true)).join('') + '</div>' +
      '<div class="nm-tvmid"><div class="nm-tvtop"><span class="nm-mode"><b>' + (v.mode === 'xa' ? 'Xả bài' : 'Gom bài') + '</b><small>' + (v.mode === 'xa' ? 'hết bài trước thắng' : 'còn ' + v.deckLeft + ' lá · gom nhiều nhất thắng') + '</small></span></div>' +
      '<div class="nm-tvcard">' + centre(v, true) + '</div><p class="nm-tvmsg' + (msg ? '' : ' off') + '">' + msg + '</p></div>' +
      '<div class="nm-tvside r">' + sd.R.map(p => seat(v, p, true)).join('') + '</div></main>';
  }

  /* ---------- the end ---------- */
  function story(v) {
    const W = v.wins || [], out = { streak: null, frozen: null, fastest: v.fastest };
    let run = 0, best = 0, who = null;
    W.forEach((w, i) => { run = i && W[i - 1].who === w.who ? run + 1 : 1; if (run > best) { best = run; who = w.who; } });
    if (best >= 3) out.streak = { who, n: best };
    const mf = v.players.slice().sort((a, b) => b.misses - a.misses)[0];
    if (mf && mf.misses >= 2) out.frozen = { who: mf.name, n: mf.misses };
    return out;
  }
  function endHTML(v, tv) {
    const ranked = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || (v.mode === 'xa' ? a.score - b.score : b.score - a.score));
    const W = v.winners || [], me = meOf(v), iWon = W.indexOf(v.me) >= 0, st = story(v);
    const names = W.map(n => n === v.me && !tv ? 'Bạn' : esc(n));
    const title = (names.length > 1 ? names.slice(0, -1).join(', ') + ' và ' + names[names.length - 1] + ' hoà!' : (names[0] || 'Ai đó') + ' thắng!');
    const w0 = ranked[0];
    const sub = v.why === 'host' ? 'Chủ phòng kết thúc sớm' : v.mode === 'xa' ? (v.why === 'empty' && w0 && w0.score === 0 ? 'Xả hết bài trước' : 'Cả bàn rời đi') : 'Gom ' + (w0 ? w0.score : 0) + ' lá';
    const n = ranked.length, STEP = 380, T0 = 600, end = T0 + n * STEP; // the rows roll in last place first
    const rows = ranked.map((p, i) => '<li class="' + (p.name === v.me ? 'me' : '') + (p.place === 1 ? ' first' : '') + '" style="--d:' + (T0 + (n - 1 - i) * STEP) + 'ms">' +
      '<span class="nm-rk">' + (['🥇', '🥈', '🥉'][p.place - 1] || p.place) + '</span>' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' +
      '<em>' + p.score + '<small>' + (p.score === 1 && window.I18N && window.I18N.en ? (v.mode === 'xa' ? 'card left' : 'card') : v.mode === 'xa' ? 'lá còn' : 'lá') + '</small></em></li>').join('');
    const W2 = v.wins || [];
    const strip = W2.length ? '<section class="nm-race"><h4>' + (v.mode === 'xa' ? 'Ai xả từng lá' : 'Từng lá về tay ai') + '</h4><div class="nm-dots">' + W2.map((w, i) => '<span style="--d:' + (end + i * 45) + 'ms">' + K().av(w.who, 'xs') + '</span>').join('') + '</div></section>' : '';
    const hl = [];
    if (st.fastest) hl.push('<li class="fast"><img src="' + symSrc(st.fastest.sym) + '" alt=""><span>Mắt nhanh nhất <b>' + esc(st.fastest.who) + '</b></span><small>' + secs(st.fastest.ms) + ' · ' + esc(v.symNames[st.fastest.sym]) + '</small></li>');
    if (st.streak) hl.push('<li class="streak"><i>🔥</i><span>Thắng liền <b>' + esc(st.streak.who) + '</b></span><small>' + st.streak.n + ' lá liên tiếp</small></li>');
    if (st.frozen) hl.push('<li class="cold"><i>🥶</i><span>Khựng nhiều nhất <b>' + esc(st.frozen.who) + '</b></span><small>' + st.frozen.n + ' lần chạm sai</small></li>');
    // every winner's face (a tie shows them side by side, up to three), the crown over the group
    const faces = (W.length ? W : w0 ? [w0.name] : []).slice(0, 3);
    const head = '<div class="nm-endhead"><span class="nm-endart f' + faces.length + '"><i class="nm-rays" aria-hidden="true"></i><span class="nm-faces">' + faces.map(f => K().av(f, 'lg')).join('') + '</span><i class="nm-crown">👑</i></span>' +
      '<div class="nm-endt"><h2 class="nm-stamp">' + title + '</h2><p class="nm-endsub">' + sub + (!tv && me && !iWon ? ' · bạn về thứ ' + me.place : '') + '</p></div>' +
      (tv ? '' : '<i class="fab-spot end-ok" aria-hidden="true"></i>') + '</div>'; // the react button parks in this free corner
    const body = '<ol class="nm-final">' + rows + '</ol>' + strip + (hl.length ? '<ul class="nm-hl" style="--d:' + (end + W2.length * 45 + 200) + 'ms">' + hl.join('') + '</ul>' : '');
    const wrap = '<div class="nm-end' + (tv ? ' tv' : '') + ' n' + n + '" style="--ago:-' + born('end' + v.game + (tv ? 't' : '')) + 'ms;--t:' + (end - STEP + 250) + 'ms">'; // the crown drops as the winner's row lands
    if (tv) return wrap + '<div class="nm-endl">' + head + '<ol class="nm-final">' + rows + '</ol></div><div class="nm-endr">' + strip + (hl.length ? '<ul class="nm-hl" style="--d:' + (end + W2.length * 45 + 200) + 'ms">' + hl.join('') + '</ul>' : '') + '</div></div>';
    return wrap + head + body + '<div class="nm-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div>';
  }

  /* ---------- rules ---------- */
  function rules() {
    const ex = NM() ? (() => { const a = 3, b = 17, k = shared(a, b); return '<div class="nm-rex">' + card(a, { cls: 'ex', hit: k }) + card(b, { cls: 'ex', hit: k }) + '</div>'; })() : '';
    return '<div class="pk-rules nm-rules"><img class="rules-cover" src="art/nhanhmat/cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Nhanh Mắt</b>: 31 lá bài tròn, mỗi lá 6 hình. <b>Hai lá bất kỳ luôn có đúng một hình giống nhau</b>. 2–8 người, ai cũng chơi cùng lúc.</p>' + ex +
      '<p><b>Chơi:</b> thấy hình giống nhau giữa lá của bạn và lá giữa bàn thì <b>chạm vào hình đó</b>. Ai chạm đúng trước thắng lượt. Hình có thể to nhỏ, xoay ngang dọc: vẫn là nó!</p>' +
      '<p><b>Chạm sai:</b> khựng 1 giây, không chạm được gì.</p>' +
      '<p><b>Gom bài:</b> thắng lượt thì lá giữa bàn về tay bạn và thành lá mới của bạn, lá tiếp theo lật lên. Hết chồng bài, ai gom nhiều nhất thắng.</p>' +
      '<p><b>Xả bài:</b> chia đều bài cho mọi người, lá lẻ để ngoài. Thắng lượt thì lá của bạn bay vào giữa bàn. Ai hết bài trước thắng.</p>' +
      '<p>Hét to tên hình khi chạm cho vui!</p></div>';
  }
  function phoneModal() {
    if (nm.guide) return '<div class="modal-bg" data-act="nm-guide"><div class="modal nm-modal"><div class="nm-mscroll"><h3>👀 Nhanh Mắt</h3>' + rules() + '</div><button class="btn ghost nm-close" data-act="nm-guide">Đóng</button></div></div>';
    return '';
  }
  function lobbyOptsHTML(v, attr) {
    const o = v.nmOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o);
    return '<div class="pk-opts">' + R('mode', 'Kiểu chơi', [['gom', 'Gom bài'], ['xa', 'Xả bài']]) +
      '<p class="nm-lobline">' + (o.mode === 'xa' ? 'Chia đều bài, ai hết bài trước thắng.' : 'Lá giữa bàn về tay người nhanh mắt nhất; gom nhiều nhất thắng.') + '</p></div>';
  }

  /* ---------- moments ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  // a sparkle burst on a symbol (Lật Hình's painted pair burst) and a gold ring
  function burst(el, big) {
    if (!el) return; const r = el.getBoundingClientRect(); if (!r.width) return;
    const d = document.createElement('div'); d.className = 'nm-burst' + (big ? ' big' : '');
    d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top + r.height / 2) + 'px'; d.style.setProperty('--sz', Math.round(Math.max(r.width, r.height) * (big ? 2.2 : 1.7)) + 'px');
    d.innerHTML = '<img src="art/lathinh/fx-pair.webp' + AV + '" alt=""><i></i>';
    document.body.appendChild(d); setTimeout(() => d.remove(), 950);
  }
  // lift: sit above the element (so the glowing symbol under it stays visible)
  function pop(el, html, cls, lift) {
    if (!el) return; const r = el.getBoundingClientRect(); if (!r.width) return;
    const d = document.createElement('div'); d.className = 'nm-pop ' + (cls || ''); d.innerHTML = html;
    d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = Math.max(40, lift ? r.top - 18 : r.top + r.height / 2) + 'px';
    document.body.appendChild(d); setTimeout(() => d.remove(), 1400);
  }
  function jolt(el) { if (el && el.animate) el.animate([{ transform: 'none' }, { transform: 'translateX(-9px) rotate(-2deg)' }, { transform: 'translateX(8px) rotate(1.6deg)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); }
  const symIn = (scope, k) => scope && ([...scope.querySelectorAll('.nm-s')].find(s => { const i = s.querySelector('img'); return i && i.getAttribute('src').indexOf('-' + k + '.webp') >= 0; }) || null);
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, loud = tv || !quiet, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const base = tv ? '.nm-tv' : '.pk-ph.nm';
    const zone = n => document.querySelector(base + ' [data-zone="' + (window.CSS && CSS.escape ? CSS.escape(n) : n) + '"]');
    evs.forEach(e => {
      if (e.type === 'count') { if (loud) { A.sfx('shuffle', 0.6); [0, 1000, 2000].forEach(t => at(t, () => A.sfx('blip', 0.7))); } }
      else if (e.type === 'flip') { nm.tap = null; if (loud || e.round === 1) A.sfx(e.round === 1 ? 'yourturn' : 'flip', e.round === 1 ? 0.7 : 0.8); }
      else if (e.type === 'miss') {
        if (!tv && e.who === v.me) { A.sfx('nope', 0.8); buzz([120, 50, 120]); jolt(document.querySelector('.pk-ph.nm .nm-mycard')); }
        else if (tv) A.sfx('boing', 0.35);
        jolt(zone(e.who));
      }
      else if (e.type === 'win') {
        const mine = !tv && e.who === v.me;
        // the DOM still shows the race: the match bursts where it is, on the centre card and on the winner's card
        const cEl = symIn(document.querySelector(base + ' .nm-ccard'), e.sym);
        const myEl = mine ? symIn(document.querySelector('.pk-ph.nm .nm-mycard .nm-card'), e.sym) : null;
        burst(cEl, tv || mine); if (myEl) burst(myEl, true);
        if (mine) {
          A.sfx('ding', 0.9); at(90, () => A.sfx('coin', 0.8)); at(180, () => A.sfx(e.final ? 'crackers' : 'chipsWin', 0.7)); buzz([60]);
          pop(myEl || cEl, '<b>' + (v.mode === 'xa' ? '−1' : '+1') + '</b><small>' + secs(e.ms) + '</small>', 'me', true);
          if (e.ms < 1500) at(250, () => pop(document.querySelector('.pk-ph.nm .nm-mid'), '<b>Thần nhãn!</b>', 'wow'));
        } else {
          if (loud) { A.sfx('snap', 0.8); at(110, () => A.sfx('coin', 0.5)); }
          else A.sfx('fold', 0.45); // you were beaten to it: a soft whoosh even when the big screen has the show
          at(680, () => pop(zone(e.who), '<b>' + (v.mode === 'xa' ? '−1' : '+1') + '</b>', 'seat')); // as the card lands on their seat
          if (tv && e.ms < 1500) pop(document.querySelector('.nm-tvcard'), '<b>Thần nhãn!</b>', 'wow tv');
        }
        // the last card (ladder 2–3): Lá cuối! stamps over the table, a slam, a ding and a gong, a handful of confetti
        if (e.final) {
          at(220, () => { if (CT) { CT.slam(base + ' .nm-last b', 3); if (CT.shake) CT.shake(2); } if (loud || mine) A.sfx('ding', 0.8); buzz([40, 30, 90]); });
          at(520, () => { if (loud || mine) A.sfx('gong', 0.6); if (CT && (tv || mine)) CT.confetti(60); });
        }
        // the redraw when the beat ends, even if the next state is late
        const re = tv ? nm.rerender : nm.render; if (re) at((e.final ? v.lastMs : v.winMs) + 60, re);
      }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0, n = v.players.length;
        for (let i = 0; i < n; i++) at(600 + i * 380, () => { if (loud) A.sfx(i === n - 1 ? 'thump' : 'tick', i === n - 1 ? 0.8 : 0.6); });
        at(600 + n * 380, () => { if (loud || won) A.sfx('win', 0.85); if ((tv || won) && CT) CT.confetti(120); if (CT) CT.slam(base + ' .nm-stamp', 2); });
        if (!tv && won) buzz([80, 40, 80, 40, 200]);
      }
    });
  }

  /* ---------- taps ---------- */
  // symbol taps: on pointerdown (no click delay), answered on the phone at once; the server decides who was first
  function tapSym(el) {
    const v = nm.v, ctx = nm.ctx;
    if (!v || !ctx || v.phase !== 'play' || v.stage !== 'race' || v.myTop == null) return false;
    const age = Date.now() - (v.receivedAt || Date.now());
    if (v.myFrozen - age > 0) return false;
    if (nm.tap && nm.tap.c === v.centre && nm.tap.t === v.myTop && (nm.tap.ok || Date.now() - nm.tap.at < v.freezeMs)) return false;
    const k = el.dataset.nmSym, ok = k === shared(v.myTop, v.centre);
    el.classList.remove('tap', 'bad'); void el.offsetWidth; el.classList.add(ok ? 'tap' : 'bad');
    nm.tap = { c: v.centre, t: v.myTop, ok, miss: ok ? null : k, at: Date.now() };
    if (ok) K().sfx('blip', 0.6);
    ctx.send({ type: 'tap', sym: k, c: v.centre, t: v.myTop });
    return true;
  }
  (function hook() {
    if (typeof document === 'undefined') return;
    document.addEventListener('pointerdown', e => {
      const el = e.target.closest && e.target.closest('.pk-ph.nm [data-nm-sym]'); if (!el) return;
      e.preventDefault(); tapSym(el);
    });
  })();
  // every sticker and the card face load once, up front: a card that flips up must show all six at once
  (function preload() {
    if (typeof Image === 'undefined') return;
    const go = () => { if (!NM()) return; NM().SYMS.concat(['card']).forEach(k => { const i = new Image(); i.decoding = 'async'; i.src = k === 'card' ? 'art/nhanhmat/card.webp' + AV : symSrc(k); (nm.pre = nm.pre || []).push(i); }); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  })();
  function onAct(a, el, ctx) {
    if (a === 'nm-guide') { nm.guide = !nm.guide; ctx.render(); }
  }

  window.NhanhMatUI = {
    phone, tvHTML, onAct, phoneModal,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { nm.rerender = rerender; const L0 = nm.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); nm.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML, rulesHTML: rules,
    // the recording (record.mjs GEN_AUTO): bots tap the moment their planned reaction comes; Nam taps the real symbol
    recGap: 100, recGapFor: () => 100,
    recTap: m => { const el = document.querySelector('.pk-ph.nm .nm-mycard [data-nm-sym="' + m.sym + '"]'); if (!el) return false; return tapSym(el); }
  };
})();
