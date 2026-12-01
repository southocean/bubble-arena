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
  const tilt = c => { let h = 2166136261; for (const ch of c) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return (h % 31) - 15; };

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
    if (p.open) { o.tag = 'No Unô!'; o.tagCls = 'bad pulse'; }
    else if (p.uno) { o.tag = 'UNÔ!'; o.tagCls = 'win pulse'; }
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
      return { name: x.name, tag: win ? 'Out first' : x.left.length + (x.left.length === 1 ? ' card' : ' cards'), kind, place: x.place, pts: win ? null : x.pts, ptsLabel: 'pts', net: p.net, total: p.chips, win };
    });
  }
  function mid(v) {
    const A = C();
    if (v.result) return A.resultPanel(v, rows(v), 'uno');
    if (!v.top) return '';
    const col = v.color || 'r';
    const under = (v.under || []).map((c, i) => utc(c, { cls: 'under', style: '--t:' + tilt(c) + 'deg;--i:' + i })).join('');
    const top = utc(v.top, { from: v.topBy || null, cls: 'top', style: '--t:' + (tilt(v.top) / 3).toFixed(1) + 'deg', chosen: colorOf(v.top) ? null : col });
    const myTurn = v.options && !v.options.drew && !v.options.pending;
    return '<div class="un-mid col-' + col + '">' +
      '<div class="un-dir ' + (v.dir < 0 ? 'cw' : 'ccw') + '" aria-hidden="true"><svg viewBox="0 0 100 100"><defs><marker id="unArr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M1 1L9 5L1 9z" /></marker></defs>' +
        '<path d="M26 18A40 40 0 0 1 74 18" marker-end="url(#unArr)" /><path d="M74 82A40 40 0 0 1 26 82" marker-end="url(#unArr)" /><path d="M11.8 62A40 40 0 0 1 11.8 38" marker-end="url(#unArr)" /><path d="M88.2 38A40 40 0 0 1 88.2 62" marker-end="url(#unArr)" /></svg></div>' +
      '<button class="un-deck' + (myTurn ? ' live' : '') + '" data-src="deck" data-act="un-draw"' + (myTurn ? '' : ' disabled') + ' aria-label="Draw a card">' + back('d1') + back('d2') + back('d3') + '<small>' + v.deck + '</small></button>' +
      '<div class="un-pile">' + under + top + '<i class="un-col" title="' + CN[col] + '"></i></div>' +
      (v.pending ? '<b class="un-pend">+' + v.pending + '</b>' : '') + '</div>';
  }
  function tableHTML(v, tv) {
    const A = C(), seats = A.seating(v);
    return A.table(v, 'uno', tv, seats.map(({ p, pos }) => A.plate(v, p, pos, plateOpts(v, p)) + zone(v, p, pos, !tv && p.name === v.me)).join(''), mid(v));
  }
  function phone(v, ctx) {
    const A = C(); A.setPhone(ctx.render); un.render = ctx.render;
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
    // out of turn: somebody forgot to call Unô (catch them), or it's you (call it before they do)
    if (!o && mine && v.unoOpen) {
      const self = v.unoOpen === me;
      return '<div class="pk-turn">' + (v.ms != null ? A.tbar(ctx.receivedAt + v.ms, v.total, CT.esc(v.turn)) : '<div class="tbar"></div>') + '<div class="pk-btns cols1">' +
        (self ? '<button class="btn big un-unobtn" data-act="un-uno">Unô! <small>quick, before they catch you</small></button>'
          : '<button class="btn big un-catch" data-act="un-catch">Catch ' + CT.esc(v.unoOpen) + '! <small>+2 for them</small></button>') + '</div></div>';
    }
    if (!o) return CT.waitLine(v, ctx);
    const end = ctx.receivedAt + v.ms;
    if (un.wild) {
      return '<div class="pk-turn">' + A.tbar(end, v.total, 'Pick a colour') + '<div class="pk-btns cols4 un-colors">' +
        ['r', 'y', 'g', 'b'].map(c => '<button class="btn un-cbtn u-' + c + '" data-act="un-color" data-col="' + c + '" aria-label="' + CN[c] + '"></button>').join('') + '</div></div>';
    }
    const two = v.hand.length === 2, catchBtn = v.unoOpen && v.unoOpen !== me ? '<button class="btn un-catch" data-act="un-catch">Catch ' + CT.esc(v.unoOpen) + '!</button>' : '';
    const unoBtn = catchBtn || '<button class="btn un-unobtn' + (v.said ? ' said' : two ? ' pulse' : ' ghost') + '" data-act="un-uno"' + (two && !v.said ? '' : ' disabled') + '>' + (v.said ? 'Unô! ✓' : 'Unô!') + '</button>';
    const sel = un.sel && o.playable.indexOf(un.sel) >= 0;
    if (o.drew) {
      return '<div class="pk-turn">' + A.tbar(end, v.total, 'It fits. Play it?') + '<div class="pk-btns cols3">' +
        '<button class="btn ghost" data-act="un-keep">Keep</button>' + unoBtn + '<button class="btn pk-check" data-act="un-playdrawn">Play it</button></div></div>';
    }
    const label = o.pending ? 'Stack or draw ' + o.pending : !o.playable.length ? 'Nothing fits: draw' : '';
    return '<div class="pk-turn">' + A.tbar(end, v.total, label) + '<div class="pk-btns cols3">' +
      '<button class="btn' + (o.playable.length ? ' ghost' : ' pk-check') + '" data-act="un-draw">' + (o.pending ? 'Draw ' + o.pending : 'Draw') + '</button>' + unoBtn +
      '<button class="btn' + (sel ? ' pk-check' : ' ghost') + '" data-act="un-play"' + (sel ? '' : ' disabled') + '>Play</button></div></div>';
  }
  function guide() {
    const ex = (...cs) => '<span class="rule-ex">' + cs.map(c => '<span class="rule-meld">' + ucard(c, { cls: 'ex' }) + '</span>').join('') + '</span>';
    return '<div class="pk-rules un-rules"><img class="rules-cover" src="art/uno/cover.webp?v=1" alt="" onerror="this.remove()"><p><b>Unô.</b> 2–5 players, 7 cards each. Play one card that matches the top card by <b>colour</b> or by <b>number or symbol</b>. First to empty their hand wins the hand.</p>' + ex('r7a', 'r2a', 'b2a') +
      '<p><b>Skip</b>: the next player misses a turn. <b>Reverse</b>: play changes direction (with two players it works like Skip). <b>+2</b>: the next player draws two and misses their turn.</p>' + ex('gSa', 'gRa', 'gDa') +
      '<p><b>Wild</b> goes on anything and you pick the colour. <b>Wild +4</b>: pick the colour, the next player draws four and misses their turn.</p>' + ex('Wa', 'Fa') +
      '<p>Nothing fits, or you don’t want to play? <b>Draw</b> one. If it fits you may play it straight away.</p>' +
      '<p>Down to one card? Tap <b>Unô!</b> as you play your second-last card. Forget, and anyone who taps <b>Catch</b> before the next player moves makes you draw two.</p>' +
      '<p>When someone goes out, everyone else pays them the points left in their hand: numbers count their face value, Skip / Reverse / +2 count 20, wilds 50.</p></div>';
  }
  function tvHTML(v) {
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
        if (!quiet || mine) { A.sfx('snap', 0.9); if (val === 'F' || val === 'W') setTimeout(() => A.sfx('wild', 0.8), 120); if (val === 'D' || val === 'F') setTimeout(() => A.sfx('thump', 0.7), 200); }
        if (val === 'W' || val === 'F') CT.floatAt(e.by, CN[e.color] + '!', 'note col-' + e.color, 250);
      }
      else if (e.type === 'skip') { if (!quiet || e.who === me) A.sfx('skip', 0.6); CT.floatAt(e.who, 'Skipped', 'down big', 200); CT.stickerAt(e.who, 'uno/skipped', 150); }
      else if (e.type === 'reverse') { if (!quiet || mine) A.sfx('reverse', 0.7); CT.floatAt(e.by, '⇄ Reverse', 'note', 200); CT.stickerAt(e.by, 'uno/reverse', 150); }
      else if (e.type === 'draw') {
        const n = Math.min(e.n, 6);
        if (e.who !== me) for (let i = 0; i < n; i++) CT.fly('deck', e.who, back(), 'un-fly', i * 90);
        if (e.forced) { CT.floatAt(e.who, '+' + e.n, 'down big', 300); if (e.n >= 4) CT.stickerAt(e.who, 'uno/plus4', 250); if (!quiet || mine) { A.sfx('deal', 0.9); A.sfx('thump', 0.6); } if (e.who === me && ctx && ctx.buzz) ctx.buzz([120, 60, 120]); }
        else if (!quiet || mine) A.sfx('draw', 0.9);
      }
      else if (e.type === 'stack') { A.sfx('snap', 0.9); A.sfx('thump', 0.8); CT.floatAt(e.by, 'Stack +' + e.n, 'note'); }
      else if (e.type === 'keep') { CT.floatAt(e.who, 'Keeps it', 'note'); }
      else if (e.type === 'uno') { A.sfx('shout', 0.9); CT.floatAt(e.by, 'UNÔ!', 'up big unocall'); CT.stickerAt(e.by, 'uno/uno', 100); }
      else if (e.type === 'catch') { A.sfx('nope', 0.8); setTimeout(() => A.sfx('deal', 0.9), 250); CT.splash('bust', 'Caught!', you(v, e.by) + ' caught ' + you(v, e.who) + ' · +' + e.n, tvMode, 'mid', 'uno/caught'); if (e.who === me && ctx && ctx.buzz) ctx.buzz([200, 80, 200]); }
      else if (e.type === 'reshuffle') { CT.floatAt('deck', 'Reshuffled', 'note'); if (!quiet) A.sfx('shuffle', 0.6); }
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
    if (a === 'un-color' && un.wild) { const c = un.wild; un.wild = null; un.sel = null; ctx.send({ type: 'play', card: c, color: el.dataset.col, uno: v.hand.length === 2 && v.said }); }
  }
  function play(c, v, ctx) {
    if (!colorOf(c)) { un.wild = c; un.sel = c; ctx.render(); return; }
    un.sel = null;
    ctx.send({ type: 'play', card: c, uno: v.hand.length === 2 && v.said });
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
