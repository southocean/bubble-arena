/* Câu Chốt: the phone and the big screen. Vietnamese only.
   Look: the prompt is a red lacquer card with gold letters; answers are cream rice-paper cards with a red seal.
   Phone: top bar (round, judge, your score, Rules); then
     pick   you: the prompt with your picks filled in, your 7 cards (tap to pick, 2-blank prompts number them 1 and 2),
            Lock in wears the clock; Swap once a game. Judge: who is still picking.
     judge  the plays as full sentences, anonymous. Judge: tap one, then 👑 Crown this one. Others: watch the judge's finger.
     show   the winning line, crowned, with its author; every other author unmasked; the scores.
   Big screen: the same moments big, the scoreboard on the side.
   The shell routes data-act="cc-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const T = () => window.CauChot;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const cc = { guide: false, sel: [], selKey: '', look: null, render: null, rerender: null, seen: 0 };
  const meOf = v => v.players.find(p => p.name === v.me);
  const who = (v, n) => (n === v.me ? 'You' : esc(n));
  const rkey = v => v.game + ':' + v.round;
  const end = v => (v.receivedAt || Date.now()) + (v.ms || 0);

  // the sentence with the answers dropped into the blanks (gold underline where still empty)
  function sentence(t, cards) {
    let k = 0;
    // mid-sentence a card loses its capital ("A dick pic" → "a dick pic"), unless it is an acronym or a name-like word ("IKEA", "I")
    const low = (c, at) => (at > 0 && /^[A-Z](?:[a-z]|\s)/.test(c) && !/^I\b/.test(c) ? c[0].toLowerCase() + c.slice(1) : c);
    const h = esc(t).replace(/_{2,}/g, (m, at) => (cards && cards[k] != null ? '<mark>' + esc(low(stripDot(cards[k++]), at)) + '</mark>' : '<u class="cc-blank">&nbsp;</u>'));
    return h;
  }
  const stripDot = c => String(c).replace(/[.。]+$/, '');
  const pcard = (v, cards, cls) => '<div class="cc-pcard' + (cls ? ' ' + cls : '') + '"><i class="cc-pseal">句</i><p>' + sentence(v.prompt, cards) + '</p>' +
    (v.n > 1 ? '<em class="cc-pn">Pick ' + v.n + ' cards</em>' : '') + '</div>';

  function top(v) {
    const me = meOf(v);
    return '<div class="cc-top"><span class="cc-round">Round ' + v.round + '</span>' +
      '<span class="cc-judge">' + K().av(v.judge, 'sm') + '<b>' + (v.judge === v.me ? 'You judge' : esc(v.judge) + ' judges') + '</b></span>' +
      (me ? '<span class="cc-score" title="Your points (first to ' + v.target + ')"><i>👑</i><b>' + me.score + '</b><small>/' + v.target + '</small></span>' : '') +
      '<button class="pk-guide-btn" data-act="cc-guide">Rules</button></div>';
  }
  function faces(v, tv) {
    const l = v.players.filter(p => !p.gone && !p.judge);
    return '<div class="cc-faces' + (tv ? ' tv' : '') + '">' + l.map(p => '<span class="cc-face' + (p.done ? ' ok' : '') + '">' + K().av(p.name, tv ? 'lg' : 'md') + '<b>' + esc(p.name) + '</b>' + (p.done ? '<i>✓</i>' : '') + '</span>').join('') + '</div>';
  }
  function board(v, tv) {
    const l = v.players.filter(p => !p.gone).slice().sort((a, b) => b.score - a.score);
    return '<ol class="cc-board' + (tv ? ' tv' : '') + '">' + l.map(p => '<li class="' + (p.name === v.me ? 'me' : '') + (p.judge ? ' j' : '') + '">' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' +
      (p.judge && v.stage !== 'show' ? '<em>judge</em>' : '') + '<span class="cc-pips">' + Array.from({ length: v.target }, (_, i) => '<i class="' + (i < p.score ? 'on' : '') + '"></i>').join('') + '</span><strong>' + p.score + '</strong></li>').join('') + '</ol>';
  }

  /* ---------- pick ---------- */
  function pickHTML(v) {
    const me = meOf(v);
    if (!me) return pcard(v, null) + faces(v);
    if (v.judge === v.me) return '<div class="cc-jwait"><h3>⚖️ You are the judge this round</h3>' + pcard(v, null) + '<p class="cc-sub">Read the card out loud. Waiting for everyone to lock in…</p>' + faces(v) + '</div>';
    if (v.myPlay || v.beat) return '<div class="cc-done">' + pcard(v, v.myPlay, 'filled') + '<p class="cc-sub">✓ Locked in. Waiting for the others…</p>' + faces(v) + '</div>';
    if (cc.selKey !== rkey(v)) { cc.selKey = rkey(v); cc.sel = []; }
    cc.sel = cc.sel.filter(i => i < v.hand.length);
    const picked = cc.sel.map(i => v.hand[i]);
    return '<div class="cc-pick">' + pcard(v, picked, picked.length ? 'filled' : '') +
      '<div class="cc-hand">' + v.hand.map((c, i) => { const k = cc.sel.indexOf(i);
        return '<button class="cc-acard' + (k >= 0 ? ' on' : '') + '" data-act="cc-card" data-i="' + i + '">' + (k >= 0 ? '<i class="cc-num">' + (v.n > 1 ? k + 1 : '✓') + '</i>' : '') + '<span>' + esc(c) + '</span></button>'; }).join('') + '</div>' +
      (!v.swapped ? '<button class="cc-swap" data-act="cc-swap">🔄 Swap my whole hand (once)</button>' : '') + '</div>';
  }

  /* ---------- judge / show ---------- */
  function playsHTML(v, tv) {
    const judgeMe = v.judge === v.me && v.stage === 'judge';
    if (judgeMe && cc.look != null && cc.look >= v.plays.length) cc.look = null;
    const look = judgeMe ? cc.look : v.look;
    return '<div class="cc-plays n' + v.plays.length + (tv ? ' tv' : '') + '">' + v.plays.map(x => {
      const win = v.win && v.win.i === x.i, on = v.stage === 'judge' && look === x.i;
      const tag = judgeMe ? 'button' : 'div';
      return '<' + tag + ' class="cc-play' + (win ? ' win' : '') + (v.win && !win ? ' lose' : '') + (on ? ' on' : '') + (x.mine && !tv ? ' mine' : '') + '"' + (judgeMe ? ' data-act="cc-look" data-i="' + x.i + '"' : '') + '>' +
        (win ? '<i class="cc-crown">👑</i>' : '') + '<p>' + sentence(v.prompt, x.cards) + '</p>' +
        (x.by ? '<span class="cc-by">' + K().av(x.by, 'sm') + '<b>' + who(v, x.by) + '</b>' + (win ? '<em>+1</em>' : '') + (x.auto ? '<small>timed out</small>' : '') + '</span>' : x.mine && !tv ? '<span class="cc-by mine"><b>Yours</b></span>' : '') +
        '</' + tag + '>';
    }).join('') + '</div>';
  }
  function judgeHTML(v, tv) {
    const head = v.stage === 'show'
      ? '<h3 class="cc-h win">👑 ' + (v.win ? who(v, v.win.by) : '') + (v.win && v.win.by === v.me ? ' win the round!' : ' wins the round!') + (v.win && v.win.auto ? ' <small>(the judge ran out of time)</small>' : '') + '</h3>'
      : v.judge === v.me ? '<h3 class="cc-h">Which one is funniest? Tap to choose</h3>' : '<h3 class="cc-h">' + K().av(v.judge, 'sm') + ' ' + esc(v.judge) + ' is judging…</h3>';
    return '<div class="cc-judgev">' + head + '<div class="cc-pq">' + esc(v.prompt).replace(/_{2,}/g, '<u class="cc-blank">&nbsp;</u>') + '</div>' + playsHTML(v, tv) + (v.stage === 'show' && !tv ? board(v) : '') + '</div>';
  }

  /* ---------- end ---------- */
  function endHTML(v, tv) {
    const ranked = v.players.slice().sort((a, b) => b.score - a.score);
    const lines = (v.hist || []).slice().reverse();
    return '<div class="cc-end' + (tv ? ' tv' : '') + '"><div class="cc-trophy">🏆</div><h2>' + (v.winners || []).map(n => who(v, n)).join(', ') + '</h2><p class="cc-sub">Champion' + (v.why === 'host' ? ' (the host ended early)' : '') + '</p>' +
      '<ol class="cc-board">' + ranked.map(p => '<li class="' + (p.name === v.me ? 'me' : '') + '"><span class="cc-place">' + p.place + '</span>' + K().av(p.name, 'sm') + '<b>' + esc(p.name) + '</b><strong>' + p.score + '</strong></li>').join('') + '</ol>' +
      (lines.length ? '<h4 class="cc-lh">Tonight’s winning lines</h4><ul class="cc-lines">' + lines.map(h => '<li><p>' + sentence(h.prompt, h.cards) + '</p><span>' + K().av(h.by, 'sm') + esc(h.by) + ' · judge: ' + esc(h.judge) + '</span></li>').join('') + '</ul>' : '') + '</div>';
  }

  /* ---------- the phone ---------- */
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const clock = lab => v.ms != null && v.msTotal && !v.beat ? A.tbar(end(v), v.msTotal, lab) : '';
    const wait = (t, lab) => '<div class="pk-turn">' + (lab ? clock(lab) : '') + '<div class="pk-btns cols1"><div class="pk-wait-row cc-wait">' + t + '</div></div></div>';
    if (v.stage === 'pick') {
      if (v.judge === v.me) return wait(v.beat ? 'Everyone is in!' : (v.nNeed - v.nIn) + ' still picking', 'Time up: random cards');
      if (v.myPlay || v.beat) return wait(v.beat ? 'Everyone is in!' : 'Waiting for ' + (v.nNeed - v.nIn), 'Time up: random cards');
      const ok = cc.sel.length === v.n;
      return '<div class="pk-turn"><div class="pk-btns cols1"><button class="btn timed cc-go" data-act="cc-play"' + (ok ? '' : ' disabled') + '>' + (v.ms != null ? A.ring(end(v), v.msTotal) : '') +
        (ok ? '🔒 Lock in' : v.n > 1 ? 'Pick ' + v.n + ' cards (' + cc.sel.length + '/' + v.n + ')' : 'Pick a card') + '</button></div></div>';
    }
    if (v.stage === 'judge') {
      if (v.judge !== v.me) return wait('The judge is choosing…', v.look != null ? 'Time up: highlighted answer wins' : 'Time up: random winner');
      return '<div class="pk-turn"><div class="pk-btns cols1"><button class="btn timed cc-go" data-act="cc-crown"' + (cc.look == null ? ' disabled' : '') + '>' + (v.ms != null ? A.ring(end(v), v.msTotal) : '') + '👑 Crown this one</button></div></div>';
    }
    if (v.stage === 'show') return wait(v.players.some(p => p.score >= v.target) ? 'Final ranking coming up…' : 'Next round coming up…');
    return '';
  }
  function phone(v, ctx) {
    cc.render = ctx.render;
    if (v.phase === 'over') return '<section class="pk-ph cc over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn cc-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Back to waiting room') + '</div></div></section>';
    if (v.stage !== 'judge' || v.judge !== v.me) cc.look = null;
    const body = v.stage === 'pick' ? pickHTML(v) : judgeHTML(v, false);
    return '<section class="pk-ph cc st-' + v.stage + '">' + top(v) + '<div class="cc-body">' + body + '</div><div class="pk-act">' + actions(v) + '</div></section>';
  }
  function phoneModal() {
    if (cc.guide) return '<div class="modal-bg" data-act="cc-guide"><div class="modal cc-modal"><div class="cc-mscroll"><h3>🃏 Câu Chốt</h3>' + rules() + '</div><button class="btn ghost" data-act="cc-guide">Close</button></div></div>';
    return '';
  }
  function rules() {
    return '<div class="pk-rules cc-rules">' +
      '<p><b>Câu Chốt</b> (Vietnamese for "the punchline"). 3–10 players. Everyone holds <b>7 answer cards</b>.</p>' +
      '<p><b>Each round</b> one player is the <b>judge</b> and reveals a red <b>prompt card</b> with a blank. Everyone else picks the answer card (paper) that makes it funniest and taps <b>Lock in</b>. Two blanks: pick two cards, in order.</p>' +
      '<p><b>Judging:</b> the answers appear without names. The judge reads each one out loud and crowns the funniest. Its player gets <b>+1 point</b>, then everyone sees who played what.</p>' +
      '<p>Hands refill to 7 and the judge seat moves to the next player. First to the target score wins.</p>' +
      '<p><b>Swap:</b> once a game you may swap your whole hand.</p>' +
      '<p><b>Decks:</b> <i>Family</i> (safe with parents around), <i>After Midnight</i> (adults only) or both. <i>Tiếng Việt</i> plays the Vietnamese decks.</p></div>';
  }
  function lobbyOptsHTML(v, attr) {
    const o = v.ccOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o);
    return '<div class="pk-opts">' + R('deck', 'Deck', [['safe', 'Family'], ['late', 'After Midnight 🔞'], ['both', 'Both'], ['vi', 'Tiếng Việt']]) + R('target', 'Win at', [[5, '5 points'], [7, '7 points'], [10, '10 points']]) +
      R('pickSec', 'Pick time', [[45, '45s'], [75, '75s'], [120, '2 min']]) + R('judgeSec', 'Judge time', [[30, '30s'], [45, '45s'], [60, '60s']]) + '</div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="cc-tv over">' + endHTML(v, true) + '</main>';
    const A = K(), lab = { pick: 'Time up: random cards', judge: v.look != null ? 'Time up: highlighted answer wins' : 'Time up: random winner' }[v.stage];
    const clock = lab && v.ms != null && v.msTotal && !v.beat ? '<div class="cc-tclock">' + A.tbar(end(v), v.msTotal, lab) + '</div>' : '<div class="cc-tclock"></div>';
    let body;
    if (v.stage === 'pick') body = '<div class="cc-tpick"><h2>Round ' + v.round + ' · ' + A.av(v.judge, 'md') + ' ' + esc(v.judge) + ' is the judge</h2>' + pcard(v, null, 'tv') + '<h4>' + (v.beat ? 'Everyone is in!' : 'Who is locked in?') + '</h4>' + faces(v, true) + '</div>';
    else body = judgeHTML(v, true);
    return '<main class="cc-tv st-' + v.stage + '">' + clock + '<div class="cc-tmain">' + body + '</div><aside class="cc-tside"><h4>First to ' + v.target + '</h4>' + board(v, true) + '</aside></main>';
  }

  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K();
    evs.forEach(e => {
      if (e.type === 'played') A.sfx('flick', 0.5);
      else if (e.type === 'judge') A.sfx('shuffle', 0.6);
      else if (e.type === 'crowned') A.sfx(e.who === v.me ? 'win' : 'chip', 0.8);
      else if (e.type === 'round' && !tv && e.judge === v.me && navigator.vibrate) navigator.vibrate([30, 40, 30]);
    });
  }
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'cc-guide') { cc.guide = !cc.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'cc-card') {
      const i = +el.dataset.i, k = cc.sel.indexOf(i);
      if (k >= 0) cc.sel.splice(k, 1); else { if (cc.sel.length >= v.n) cc.sel.shift(); cc.sel.push(i); }
      K().sfx('tick', 0.4); ctx.render(); return;
    }
    if (a === 'cc-play') { if (cc.sel.length !== v.n) return; K().sfx('snap', 0.6); ctx.send({ type: 'play', cards: cc.sel.slice() }); cc.sel = []; return; }
    if (a === 'cc-swap') { if (!confirm((s => window.I18N ? window.I18N.t(s) : s)('Swap all 7 cards? You can only do this once a game.'))) return; cc.sel = []; K().sfx('shuffle', 0.6); ctx.send({ type: 'swap' }); return; }
    if (a === 'cc-look') { cc.look = +el.dataset.i; K().sfx('tick', 0.4); ctx.send({ type: 'look', i: cc.look }); ctx.render(); return; }
    if (a === 'cc-crown') { if (cc.look == null) return; ctx.send({ type: 'crown', i: cc.look }); cc.look = null; return; }
  }

  window.CauChotUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { cc.rerender = rerender; const L0 = cc.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); cc.seen = evs.length ? evs[evs.length - 1].seq : L0; }
  };
})();
