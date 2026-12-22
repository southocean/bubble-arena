/* Unô: the table and the phone, on the shared card table (games/cards/ui.js → window.CardTable).
   Players around the table with their card counts, the deck and the discard pile in the middle with the colour
   in play glowing around it and an arrow ring showing which way play goes. Your hand at the bottom: the cards you
   can play stand up, the rest dim. Tap a card to lift it, tap again (or Play) to play it; a wild asks for a colour.
   English with Vietnamese table talk. The shell routes data-act="un-…" clicks here. */
(function () {
  'use strict';
  const C = () => window.CardTable;
  const K = () => window.Arena;
  const U = () => window.Uno;
  const un = { sel: null, hand: 0, guide: false, wild: null };
  const CN = { r: 'Red', y: 'Yellow', g: 'Green', b: 'Blue' };
  const you = (v, n) => (n === v.me ? 'You' : C().esc(n));
  const colorOf = c => ('rygb'.indexOf(c[0]) >= 0 ? c[0] : null);
  const valOf = c => (colorOf(c) ? c[1] : c[0]);
  const SKIP = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M6 18L18 6" stroke="currentColor" stroke-width="3"/></svg>';
  const REV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h11l-3-3M19 15H8l3 3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function sym(c) {
    const v = valOf(c);
    if (v === 'S') return SKIP;
    if (v === 'R') return REV;
    if (v === 'D') return '+2';
    if (v === 'F') return '+4';
    if (v === 'W') return '';
    return v;
  }
  // one Unô card: colour field, a tilted white oval with the big symbol, small symbols in two corners
  function ucard(c, o) {
    o = o || {};
    const col = colorOf(c) || 'w', v = valOf(c), s = sym(c), wild = col === 'w';
    const small = v === 'W' ? '' : s;
    return '<span class="uc u-' + col + ' uv-' + v + (o.cls ? ' ' + o.cls : '') + (o.chosen ? ' pick-' + o.chosen : '') + '" aria-label="' + (wild ? (v === 'F' ? 'Wild +4' : 'Wild') : CN[col] + ' ' + ({ S: 'Skip', R: 'Reverse', D: '+2' }[v] || v)) + '">' +
      '<i class="uc-c tl">' + small + '</i><span class="uc-oval">' + (wild ? '<i class="uc-quad"><b></b><b></b><b></b><b></b></i>' : '') + '<b class="uc-sym">' + s + '</b></span><i class="uc-c br">' + small + '</i></span>';
  }
  const back = (cls) => '<span class="uc back' + (cls ? ' ' + cls : '') + '"><span class="uc-oval"><b class="uc-logo">UNÔ</b></span></span>';
  const utc = (c, o) => { o = o || {}; return '<span class="ck uk' + (o.cls ? ' ' + o.cls : '') + '" data-k="' + c + '"' + (o.from ? ' data-from="' + C().esc(o.from) + '"' : '') + (o.style ? ' style="' + o.style + '"' : '') + '>' + ucard(c, { chosen: o.chosen }) + '</span>'; };
  const hash = c => { let h = 2166136261; for (const ch of c) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
  // where a card lies on the discard pile: fixed by the card itself, so the pile keeps its shape and every new card
  // just lands on top, a few degrees off like a real throw
  const lie = c => { const h = hash(c); return '--t:' + ((h % 25) - 12) + 'deg;--x:' + (((h >>> 5) % 11) - 5) + 'px;--y:' + (((h >>> 9) % 9) - 4) + 'px'; };
  /* The direction ring: three tapered arcs, each drawn as one filled shape (tail to arrowhead), turning the way play goes.
     The spin is a continuous clock: a re-render picks it up where it was (negative delay), a Reverse turns it round from
     the angle it had reached. dir 1 = the next player sits on the right = counter-clockwise on screen. */
  const SPIN_MS = 16000;
  const spin = { sgn: 0, a0: 0, t0: 0 };
  const angleAt = t => spin.a0 + spin.sgn * (t - spin.t0) * 360 / SPIN_MS;
  function arrowPath(a0, a1) {
    const R0 = 41, W0 = 6.5, HW = 15, HL = 13, N = 26, rad = d => d * Math.PI / 180, pt = (r, a) => (50 + r * Math.cos(rad(a))).toFixed(2) + ' ' + (50 + r * Math.sin(rad(a))).toFixed(2);
    const sg = a1 > a0 ? 1 : -1, end = a1 - sg * HL, out = [], inn = [];
    for (let i = 0; i <= N; i++) { const f = i / N, a = a0 + (end - a0) * f, w = W0 * (0.25 + 0.75 * Math.sin(Math.min(1, f * 1.6) * Math.PI / 2)); out.push(pt(R0 + w / 2, a)); inn.push(pt(R0 - w / 2, a)); }
    return 'M' + out.join('L') + 'L' + pt(R0 + HW / 2, end) + 'L' + pt(R0, a1) + 'L' + pt(R0 - HW / 2, end) + 'L' + inn.reverse().join('L') + 'Z';
  }
  const ARROWS = { cw: [0, 120, 240].map(a => arrowPath(a + 8, a + 92)).join(''), ccw: [0, 120, 240].map(a => arrowPath(a + 92, a + 8)).join('') };
  function dirRing(v) {
    const now = Date.now(), sgn = v.dir < 0 ? 1 : -1;
    if (spin.sgn !== sgn) { const a = spin.sgn ? angleAt(now) : 0; spin.a0 = a % 360; spin.t0 = now; spin.sgn = sgn; }
    // on a phone the wheel stands still and flips over once when a Reverse lands (Nam: the endless turn was jerky and ate the battery)
    if (document.body.classList.contains('phone-body')) return '<div class="un-dir still" aria-hidden="true"><svg data-key="dir' + sgn + '" viewBox="0 0 100 100"><path d="' + (sgn > 0 ? ARROWS.cw : ARROWS.ccw) + '"/></svg></div>';
    const into = (now - spin.t0) % SPIN_MS;
    return '<div class="un-dir" aria-hidden="true"><svg viewBox="0 0 100 100" style="--a0:' + spin.a0.toFixed(1) + 'deg;animation-name:' + (sgn > 0 ? 'unSpinCw' : 'unSpinCcw') + ';animation-delay:-' + Math.round(into) + 'ms">' +
      '<path d="' + (sgn > 0 ? ARROWS.cw : ARROWS.ccw) + '"/></svg></div>';
  }

  /* Nam's own recorded Unô!s (sounds/uno): 7 calls and 3 long drawn-out ones for a catch, a random take each time and
     never the same one twice in a row, so it doesn't get stale. The speech voice below is only the fallback. */
  const TAKES = { call: 7, catch: 3 }, lastTake = {};
  let preloaded = false;
  function preloadVoice() { const A = K(); if (preloaded || !A.preloadClip) return; preloaded = true; Object.keys(TAKES).forEach(k => { for (let i = 1; i <= TAKES[k]; i++) A.preloadClip('sounds/uno/' + k + '-' + i + '.mp3?v=1'); }); }
  let voiceAt = 0;
  function voice(kind) {
    const A = K(), now = Date.now();
    if (now - voiceAt < 1200) return; // one voice at a time: two shouts on top of each other sound creepy
    voiceAt = now; if (!A.clip) return say(kind === 'catch' ? 'Unô! Caught you!' : 'Unô!', 1.2);
    let i; do { i = 1 + Math.floor(Math.random() * TAKES[kind]); } while (TAKES[kind] > 1 && i === lastTake[kind]);
    lastTake[kind] = i; A.clip('sounds/uno/' + kind + '-' + i + '.mp3?v=1', kind === 'catch' ? 1 : 0.9);
  }
  /* The Unô! voice line: the device's own speech voice, pitched up and quick, like someone slapping the table.
     (Muted with the sound toggle; quiet when the browser has no voice.) */
  function say(text, pitch) {
    try {
      if (!window.speechSynthesis || localStorage.getItem('phao-sound') === 'false') return;
      const u = new SpeechSynthesisUtterance(text), vs = speechSynthesis.getVoices();
      const pick = vs.find(x => /^en/i.test(x.lang) && /female|samantha|zira|aria|jenny|google us/i.test(x.name)) || vs.find(x => /^en/i.test(x.lang));
      if (pick) u.voice = pick;
      u.lang = pick ? pick.lang : 'en-US'; u.pitch = pitch || 1.2; u.rate = 1.15; u.volume = 1;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) { /* no voice */ }
  }
  // phones only let a page speak after a tap: the first tap anywhere speaks nothing, which unlocks the voice
  document.addEventListener('pointerdown', function unlockVoice() { try { if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch (e) { /* none */ } document.removeEventListener('pointerdown', unlockVoice); });
  const res = (v, name) => v.result && v.result.rows.find(x => x.name === name);
  function plateOpts(v, p) {
    const r = v.result, o = { count: r ? null : p.cards, ready: !!(r && (v.ready || []).indexOf(p.name) >= 0) };
    if (r) {
      const row = res(v, p.name);
      o.net = p.net;
      if (r.winner === p.name) { o.tag = 'Out!'; o.tagCls = 'win'; o.crown = true; }
      else if (row) { o.tag = row.pts + ' pts'; o.tagCls = row.place === v.players.length ? 'bad' : 'dim'; }
      return o;
    }
    const ow = (v.owe || {})[p.name];
    if (ow) { o.tag = 'Draw ' + ow; o.tagCls = 'bad pulse'; }
    else if (p.uno) { o.tag = 'UNÔ!'; o.tagCls = 'win'; } // called it. One card without this tag = catch them with Unô!
    return o;
  }
  function zone(v, p, pos, mine) {
    const row = res(v, p.name), left = row && !mine && row.left ? row.left : [];
    return '<div class="ct-zone pos-' + pos + '" data-zone="' + C().esc(p.name) + '"><div class="ct-row melds">' + (left.length ? '<span class="ct-meld un-left">' + left.map(c => utc(c, { from: p.name })).join('') + '</span>' : '') + '</div></div>';
  }
  function rows(v) {
    const r = v.result, n = v.players.length;
    return r.rows.map(x => {
      const p = v.players.find(q => q.name === x.name) || { net: x.net, chips: x.total }, win = r.winner === x.name;
      const kind = win ? 'win' : x.place === n ? 'last' : x.place === 2 ? 'p2' : x.place === 3 ? 'p3' : 'lose';
      return { name: x.name, tag: win ? 'Out first' : '' /* the cards left lie face up; the points say the rest */, kind, place: x.place, pts: win ? null : x.pts, ptsLabel: 'pts', net: p.net, total: p.chips, win };
    });
  }
  function mid(v) {
    const A = C();
    if (v.result) return A.resultPanel(v, rows(v), 'uno');
    if (!v.top) return '';
    const col = v.color || 'r';
    // the cards under the top keep the exact place they landed on (no key: they never move); only the new top flies in
    const under = (v.under || []).map(c => '<span class="ck uk under" style="' + lie(c) + '">' + ucard(c, { chosen: null }) + '</span>').join('');
    const top = utc(v.top, { from: v.topBy || null, cls: 'top', style: lie(v.top), chosen: colorOf(v.top) ? null : col });
    const owed = v.me && (v.owe || {})[v.me] > 0;
    const myTurn = owed || (v.options && !v.options.drew && !v.options.pending);
    return '<div class="un-mid col-' + col + '">' + dirRing(v) +
      '<button class="un-deck' + (myTurn ? ' live' : '') + (owed ? ' owed' : '') + '" data-src="deck" data-act="un-draw"' + (myTurn ? '' : ' disabled') + ' aria-label="Draw a card">' + back('d1') + back('d2') + back('d3') + '<small>' + v.deck + '</small></button>' +
      '<div class="un-pile" data-src="pile">' + under + top + '<i class="un-col" title="' + CN[col] + '"></i></div>' +
      (v.pending ? '<b class="un-pend">+' + v.pending + '</b>' : '') + '</div>';
  }
  function tableHTML(v, tv) {
    const A = C(), seats = A.seating(v);
    return A.table(v, 'uno', tv, seats.map(({ p, pos }) => A.plate(v, p, pos, plateOpts(v, p)) + zone(v, p, pos, !tv && p.name === v.me)).join(''), mid(v));
  }
  function phone(v, ctx) {
    const A = C(); A.setPhone(ctx.render); un.render = ctx.render; preloadVoice();
    const me = v.me, mine = v.players.find(p => p.name === me), o = v.options;
    if (v.handNo !== un.hand) { un.hand = v.handNo; un.sel = null; un.wild = null; }
    if (un.sel && v.hand.indexOf(un.sel) < 0) un.sel = null;
    if (!o) un.wild = null;
    if (v.phase === 'over') return '<section class="pk-ph cg">' + A.overHTML(v, me) + '</section>';
    let h = '<section class="pk-ph cg un ct-page' + (o ? ' myturn' : '') + '">' + A.info(v, '', 'un-guide');
    if (!mine) h += '<p class="pk-watch">👀 Watching this game</p>';
    h += tableHTML(v, false);
    if (mine && v.hand.length) {
      const can = o ? o.playable : [];
      h += '<div class="ct-hand un' + (o ? ' live' : '') + '" style="' + A.handVars(v.hand.length, 0, true) + '">' + v.hand.map(c => {
        const ok = can.indexOf(c) >= 0;
        return '<button class="hc uh' + (un.sel === c ? ' sel' : '') + (o ? (ok ? ' ok' : ' no') : '') + '" data-act="un-pick" data-c="' + c + '" data-k="' + c + '" data-from="deck">' + ucard(c) + '</button>';
      }).join('') + '</div>';
    }
    h += '<div class="pk-act">' + actions(v, ctx) + '</div>';
    return A.withMotion(h + '</section>');
  }
  function actions(v, ctx) {
    const o = v.options, A = K(), CT = C(), me = v.me;
    if (v.result && v.nextMs != null && me && v.inGame) return CT.readyBar(v, ctx);
    const mine = v.players.find(p => p.name === me);
    if (!mine || v.result) return CT.waitLine(v, ctx);
    // One Unô! button for everyone, always there and never lit: with one card it is your call, when someone sits on one
    // card without the UNÔ! tag it catches them, otherwise it is a false call (+2). Spotting it is the game.
    const unoBtn = '<button class="btn un-unobtn" data-act="un-uno">Unô!</button>';
    // Unô! always sits in the same left slot; the right side holds whatever this moment needs (consistent places = less to learn)
    const row = (right, n) => '<div class="pk-btns un-row">' + unoBtn + '<div class="un-right" style="--n:' + (n || 1) + '">' + right + '</div></div>';
    const owe = v.owe || {}, owers = Object.keys(owe).filter(n => owe[n] > 0), myOwe = owe[me] || 0;
    const oweBar = label => v.oweMs != null ? A.tbar(ctx.receivedAt + v.oweMs, v.oweTotal, label) : '<div class="tbar"></div>';
    if (myOwe) // owed cards first: one tap per card (the deck lights up too)
      return '<div class="pk-turn">' + oweBar('Draw your cards') + row('<button class="btn pk-check" data-act="un-draw">Draw <small>' + myOwe + ' to go</small></button>') + '</div>';
    if (owers.length || !o) {
      const who = owers.length ? owers[0] : v.turn;
      const wait = who ? '<div class="pk-wait-row">' + A.av(who, 'sm') + '<b>' + CT.esc(who) + '</b>' + (owers.length ? ' draws ' + owe[who] + '…' : ' is thinking…') + '</div>' : '<div class="pk-wait-row"></div>';
      const bar = owers.length ? oweBar(CT.esc(who) + ' draws first') : v.ms != null ? A.tbar(ctx.receivedAt + v.ms, v.total, CT.esc(v.turn)) : '<div class="tbar"></div>';
      return '<div class="pk-turn">' + bar + row(wait) + '</div>';
    }
    const end = ctx.receivedAt + v.ms;
    if (un.wild) {
      return '<div class="pk-turn">' + A.tbar(end, v.total, 'Pick a colour') + row(['r', 'y', 'g', 'b'].map(c => '<button class="btn un-cbtn u-' + c + '" data-act="un-color" data-col="' + c + '" aria-label="' + CN[c] + '"></button>').join(''), 4) + '</div>';
    }
    const sel = un.sel && o.playable.indexOf(un.sel) >= 0;
    if (o.drew) {
      return '<div class="pk-turn">' + A.tbar(end, v.total, 'It fits. Play it?') + row('<button class="btn ghost" data-act="un-keep">Keep</button><button class="btn pk-check" data-act="un-playdrawn">Play it</button>', 2) + '</div>';
    }
    const label = o.pending ? 'Stack or take ' + o.pending : !o.playable.length ? 'Nothing fits: draw' : '';
    return '<div class="pk-turn">' + A.tbar(end, v.total, label) + row(
      '<button class="btn' + (o.playable.length ? ' ghost' : ' pk-check') + '" data-act="un-draw">' + (o.pending ? 'Take ' + o.pending : 'Draw') + '</button>' +
      '<button class="btn' + (sel ? ' pk-check' : ' ghost') + '" data-act="un-play"' + (sel ? '' : ' disabled') + '>Play</button>', 2) + '</div>';
  }
  function guide() {
    const ex = (...cs) => '<span class="rule-ex">' + cs.map(c => '<span class="rule-meld">' + ucard(c, { cls: 'ex' }) + '</span>').join('') + '</span>';
    return '<div class="pk-rules un-rules"><img class="rules-cover" src="art/uno/cover.webp?v=1" alt="" onerror="this.remove()"><p><b>Unô.</b> 2–5 players, 7 cards each. Play one card that matches the top card by <b>colour</b> or by <b>number or symbol</b>. First to empty their hand wins the hand.</p>' + ex('r7a', 'r2a', 'b2a') +
      '<p><b>Skip</b>: the next player misses a turn. <b>Reverse</b>: play changes direction (with two players it works like Skip). <b>+2</b>: the next player draws two and misses their turn.</p>' + ex('gSa', 'gRa', 'gDa') +
      '<p><b>Wild</b> goes on anything and you pick the colour. <b>Wild +4</b>: pick the colour, the next player draws four and misses their turn.</p>' + ex('Wa', 'Fa') +
      '<p>Nothing fits, or you don’t want to play? <b>Draw</b> one. If it fits you may play it straight away.</p>' +
      '<p>Cards you have to take (+2, +4, caught) you draw yourself, one at a time, and they come first: everyone waits until they are drawn.</p>' +
      '<p>Down to one card? Tap <b>Unô!</b>. Forget, and anyone else who taps <b>Unô!</b> before the next player moves catches you: you draw two. The button is always there for everyone and never lights up; tap it with nothing to call or catch and you draw two yourself.</p>' +
      '<p>When someone goes out, everyone else pays them the points left in their hand: numbers count their face value, Skip / Reverse / +2 count 20, wilds 50.</p></div>';
  }
  function tvHTML(v) {
    preloadVoice();
    const A = C();
    if (v.phase === 'over') return '<main class="pk-tv over">' + A.overHTML(v, null, true) + '</main>';
    return A.withMotion('<main class="ct-tv">' + A.info(v, '', '') + tableHTML(v, true) + '</main>');
  }
  function events(evs, v, ctx, first, tvMode) {
    if (first) return;
    const A = K(), CT = C(), me = v.me, quiet = !tvMode && v.tvs;
    evs.forEach((e, k) => {
      const mine = e.by === me || e.who === me;
      if (e.type === 'play') {
        const val = valOf(e.card);
        if (!quiet || mine) { A.sfx('snap', 0.9); if (val === 'F' || val === 'W') setTimeout(() => A.sfx('wild', 0.8), 120); }
        CT.slam && setTimeout(() => CT.slam('.un-pile .ck.top', val === 'F' ? 3 : val === 'D' || val === 'W' ? 2 : 1), 600);
        if (val === 'W' || val === 'F') CT.floatAt(e.by, CN[e.color] + '!', 'note col-' + e.color, 250);
      }
      else if (e.type === 'skip') { if (!quiet || e.who === me) A.sfx('skip', 0.6); CT.shake(1, e.who === me); CT.floatAt(e.who, 'Skipped', 'down big', 200); CT.stickerAt(e.who, 'uno/skipped', 150); }
      else if (e.type === 'reverse') { if (!quiet || mine) A.sfx('reverse', 0.7); CT.floatAt(e.by, '⇄ Reverse', 'note', 200); CT.stickerAt(e.by, 'uno/reverse', 150); }
      else if (e.type === 'draw') {
        const n = Math.min(e.n, 6);
        if (e.who !== me) for (let i = 0; i < n; i++) CT.fly('deck', e.who, back(), 'un-fly', i * 90);
        if (!quiet || mine) A.sfx(e.forced ? 'snap' : 'draw', 0.9);
        if (e.forced && e.who === me && ctx && ctx.buzz) ctx.buzz([30]);
      }
      else if (e.type === 'owe') { // the bigger the hit, the bigger the show: +2 shakes, +4 shakes harder, a stacked +6 or more rocks the table
        const big = e.n >= 6 ? 3 : e.n >= 4 ? 2 : 1;
        CT.floatAt(e.who, '+' + e.n, 'down big' + (big > 1 ? ' huge' : ''), 150);
        if (e.why === 'plus') { if (e.n >= 4) CT.stickerAt(e.who, 'uno/plus4', 200); CT.shake(big, e.who === me); if (!quiet || mine || e.by === me) { A.sfx('thump', 0.6 + big * 0.15); if (big >= 2) setTimeout(() => A.sfx(big >= 3 ? 'megaBoom' : 'explode', big >= 3 ? 0.5 : 0.35), 120); } if (big >= 3) CT.splash('bust', '+' + e.n + '!', you(v, e.who) + ' takes ' + e.n, tvMode, 'big', 'uno/plus4'); }
        if (e.who === me && ctx && ctx.buzz) ctx.buzz(big >= 2 ? [200, 80, 200, 80, 300] : [120, 60, 120]);
      }
      else if (e.type === 'stack') { A.sfx('snap', 0.9); A.sfx('thump', 0.8); CT.floatAt(e.by, 'Stack +' + e.n, 'note' + (e.n >= 6 ? ' huge' : '')); CT.shake(e.n >= 6 ? 2 : 1, false); }
      else if (e.type === 'keep') { CT.floatAt(e.who, 'Keeps it', 'note'); }
      // Unô! happens often: moderate juice (voice, the word over their seat, a nudge), no splash. Catching is the big one.
      else if (e.type === 'uno' && e.late) { // pressed for the same Unô! but someone was quicker: a small moment, no voice
        CT.floatAt(e.by, 'Unô!', 'up late', 120); A.sfx('blip', 0.5);
        if (e.by === me) K().toast(e.kind === 'catch' ? (e.target === me ? CT.esc(e.winner) + ' caught you first' : CT.esc(e.winner) + ' caught ' + CT.esc(e.target) + ' first') : CT.esc(e.target) + ' called it in time');
      }
      else if (e.type === 'uno' && e.ok) { voice('call'); A.sfx('shout', 0.35); CT.floatAt(e.by, 'UNÔ!', 'up big unocall'); CT.stickerAt(e.by, 'uno/uno', 100); CT.shake(1, false); if (e.by === me && ctx && ctx.buzz) ctx.buzz([40]); }
      else if (e.type === 'uno') { A.sfx('nope', 0.8); CT.splash('bust', 'False Unô!', you(v, e.by) + ' had ' + e.cards + ' cards · +2', tvMode, 'mid'); CT.shake(1, e.by === me); }
      else if (e.type === 'catch') { voice('catch'); A.sfx('nope', 0.8); CT.splash('bust', 'Caught!', you(v, e.by) + ' caught ' + you(v, e.who) + ' · +' + e.n, tvMode, 'big', 'uno/caught'); CT.shake(3, e.who === me); if (e.who === me && ctx && ctx.buzz) ctx.buzz([200, 80, 200]); }
      else if (e.type === 'reshuffle') { // the pile under the top card is scooped up and shuffled into a new deck
        for (let i = 0; i < 7; i++) CT.fly('pile', 'deck', back(), 'un-fly', i * 70);
        setTimeout(() => CT.floatAt('deck', 'Reshuffled', 'note'), 500); if (!quiet) { A.sfx('shuffle', 0.7); setTimeout(() => A.sfx('shuffle', 0.6), 350); }
      }
      else if (e.type === 'deal') { if (!quiet) { A.sfx('shuffle', 0.6); setTimeout(() => A.sfx('deal', 0.9), 450); } }
      else if (e.type === 'win') { A.sfx(e.who === me ? 'win' : 'give', e.who === me ? 0.9 : 0.45); CT.confetti(e.who === me ? 100 : 50); CT.splash('win', (e.who === me ? 'You are' : CT.esc(e.who) + ' is') + ' out!', '+' + e.gain, tvMode, e.who === me || tvMode ? 'big' : 'mid'); }
      else if (e.type === 'turn' && e.who === me && !tvMode && ctx && ctx.buzz) ctx.buzz([40]);
      else if (e.type === 'gameover') A.sfx('win', 0.9);
    });
  }
  function onAct(a, el, ctx) {
    const v = ctx.view, CT = C(), P = CT.panel;
    if (a === 'un-guide') { un.guide = !un.guide; ctx.render(); return; }
    if (a === 'un-ready') { ctx.send({ type: 'ready' }); return; }
    if (a === 'un-respanel') { P.hidden = !P.hidden; ctx.render(); return; }
    if (a === 'un-restab') { P.tab = el.dataset.tab; ctx.render(); return; }
    if (a === 'un-endgame') { if (!P.endAsk) { P.endAsk = 1; ctx.render(); setTimeout(() => { P.endAsk = 0; ctx.render(); }, 4000); } else ctx.send({ type: 'endgame' }); return; }
    if (a === 'un-swish') { CT.swishModal(el.dataset.to, el.dataset.amt, 'uno'); return; }
    if (a === 'un-addswish') { CT.addSwish(); return; }
    if (a === 'un-uno') { ctx.send({ type: 'uno' }); return; }
    if (a === 'un-catch') { ctx.send({ type: 'catch' }); return; }
    if (a === 'un-draw' && v && (v.owe || {})[v.me] > 0) { ctx.send({ type: 'draw' }); return; } // owed cards: out of turn too
    const o = v && v.options;
    if (a === 'un-pick') {
      const c = el.dataset.c;
      if (!o) { un.sel = un.sel === c ? null : c; ctx.render(); return; }
      if (o.playable.indexOf(c) < 0) { K().sfx('miss', 0.4); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); return; }
      if (un.sel === c) return play(c, v, ctx);
      un.sel = c; un.wild = null; K().sfx('flip', 0.6); ctx.render(); return;
    }
    if (!o) return;
    if (a === 'un-play' && un.sel) return play(un.sel, v, ctx);
    if (a === 'un-playdrawn' && o.drew) return play(o.drew, v, ctx);
    if (a === 'un-keep') { ctx.send({ type: 'keep' }); return; }
    if (a === 'un-draw') { un.sel = null; un.wild = null; ctx.send({ type: 'draw' }); return; }
    if (a === 'un-color' && un.wild) { const c = un.wild; un.wild = null; un.sel = null; ctx.send({ type: 'play', card: c, color: el.dataset.col }); }
  }
  function play(c, v, ctx) {
    if (!colorOf(c)) { un.wild = c; un.sel = c; ctx.render(); return; }
    un.sel = null;
    ctx.send({ type: 'play', card: c });
  }
  window.UnoUI = {
    phone, tvHTML, onAct, card: ucard,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rr) => { const L = C().lastSeen; if (rr) C().setTV(rr); events(evs.filter(e => e.seq > (L.unSeq || 0)), v, null, first, true); L.unSeq = evs.length ? evs[evs.length - 1].seq : L.unSeq; },
    phoneModal: () => un.guide ? '<div class="modal-bg" data-act="un-guide"><div class="modal"><h3>Unô</h3>' + guide() + '<button class="btn ghost" data-act="un-guide">Close</button></div></div>' : '',
    lobbyOptsHTML: (v, attr) => '<div class="pk-opts">' + C().optsRow(v, attr, 'hands', 'Hands', [[0, 'Until we stop'], [3, '3'], [5, '5'], [8, '8']], v.unOpts || {}) + C().optsRow(v, attr, 'turnSec', 'Per turn', [[15, '15s'], [20, '20s'], [30, '30s']], v.unOpts || {}) +
      C().optsRow(v, attr, 'stack', 'Stack +2 / +4', [[0, 'No'], [1, 'Yes']], v.unOpts || {}) + '</div>',
    rulesHTML: guide
  };
})();
