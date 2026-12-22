/* Tranh Kể: the phone and the big screen. Vietnamese only (a Vietnamese table game, see NAM-NGU §1b).
   Phone: the round strip (who tells, every carp's points), the clue, then the cards of this moment (your hand, or the
   table to vote on, or the result with the coins), and the action row: 🐟 Điểm always on the left, the step's button
   on the right with the clock above it. Big screen: the river with every player's carp swimming up to the Dragon Gate,
   and the round in the middle: Bà kể choosing, the cards going down face down, the reveal one by one, the coins.
   The shell routes data-act="tk-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const ART = 'art/tranhke/', AV = '?v=3';
  const tk = { sel: null, zoom: null, clue: '', board: false, round: 0, stage: '', resAt: {}, tvRes: {}, focus: null, voteSel: null, seen: 0, born: {}, pos: {}, fish: {}, slot: {}, intro: {}, pp: {} };
  // how long ago something first appeared: entrance animations continue from there instead of replaying on a re-render
  const born = key => { const t = tk.born[key] || (tk.born[key] = Date.now()); return Date.now() - t; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const num = c => +String(c).slice(1);
  const you = (v, n) => (n === v.me ? 'Bạn' : esc(n));

  /* ---------- pieces ---------- */
  // one painting; until the art exists, a soft painted placeholder with its number
  function card(c, o) {
    o = o || {};
    const n = num(c), h = (n * 47) % 360;
    return '<span class="tk-card' + (o.cls ? ' ' + o.cls : '') + '" style="--h:' + h + (o.style ? ';' + o.style : '') + '"' + (o.act ? ' data-act="' + o.act + '" data-c="' + c + '"' : '') + (o.k ? ' data-k="' + o.k + '"' : '') + '>' +
      '<img src="' + ART + 'cards/' + c + '.webp' + AV + '" alt=""' + (o.lazy ? ' loading="lazy"' : ' decoding="sync"') + ' draggable="false" onerror="this.parentNode.classList.add(\'noart\');this.remove()"><i class="tk-ph">' + n + '</i>' + (o.extra || '') + '</span>';
  }
  const back = (cls, style) => '<span class="tk-card back' + (cls ? ' ' + cls : '') + '"' + (style ? ' style="' + style + '"' : '') + '><img src="' + ART + 'back.webp' + AV + '" alt="" draggable="false" onerror="this.remove()"></span>';
  const carp = (v, name, cls) => { const i = Math.max(0, v.players.findIndex(p => p.name === name)); return '<img class="tk-carp' + (cls ? ' ' + cls : '') + '" src="' + ART + 'carp-' + (i % 8 + 1) + '.webp' + AV + '" alt="" onerror="this.replaceWith(Object.assign(document.createElement(\'i\'),{className:\'tk-carp emo\',textContent:\'🐟\'}))">'; };
  const koiSide = (v, name) => ART + 'koi-' + (Math.max(0, v.players.findIndex(p => p.name === name)) % 8 + 1) + '.webp' + AV; // round 10b: painted ornate koi, for the film
  const carpSide = (v, name) => ART + 'carp-side-' + (Math.max(0, v.players.findIndex(p => p.name === name)) % 8 + 1) + '.webp' + AV; // round 10: side view (head right, back up), for the rig
  const carpSrc = (v, name) => ART + 'carp-' + (Math.max(0, v.players.findIndex(p => p.name === name)) % 8 + 1) + '.webp' + AV;
  const hashS = str => { let h = 7; for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const coin = name => '<span class="tk-coin" title="' + esc(name) + '">' + K().av(name, 'xs') + '</span>';

  // the strip on top of every phone screen: the round, who tells, every carp with its points
  function strip(v) {
    const ok = landed(v), ranks = v.players.slice().sort((a, b) => chipsOf(v, b, ok) - chipsOf(v, a, ok)), top = chipsOf(v, ranks[0], ok), g = ok && v.stage === 'result' && v.result ? v.result.gain : null;
    return '<div class="tk-strip"><div class="tk-round"><span>Vòng <b>' + v.round + '</b></span>' + steps(v) + '<span class="tk-goal"><img src="' + ART + 'mini-dragon.webp' + AV + '" alt="">' + v.target + '</span>' +
      '<button class="pk-guide-btn" data-act="tk-guide">Luật</button></div>' +
      '<div class="tk-pond">' + v.players.map(p => '<span class="tk-fish' + (p.teller ? ' teller' : '') + (p.name === v.me ? ' me' : '') + (top > 0 && chipsOf(v, p, ok) === top ? ' lead' : '') + '">' +
        K().av(p.name, 'xs') + '<b>' + chipsOf(v, p, ok) + '</b>' + (g && g[p.name] ? '<em class="tk-sgain" style="animation-delay:-' + born('sg' + v.round + p.name) + 'ms">+' + g[p.name] + '</em>' : '') + (p.teller ? '<i class="tk-fan" title="Bà kể">🪭</i>' : '') + '</span>').join('') + '</div>' + mini(v, ok) + '</div>';
  }
  /* round 9: the phone's own little river. Every carp on one line from the hut to the Dragon Gate; yours is bigger and
     swims there when your points land, hops when you have done your part (góp, bầu, sẵn sàng), and flips while you wait. */
  function mini(v, ok) {
    const me = v.me, t = v.target || 30, done = v.stage === 'pick' ? (v.mine || []).length >= v.perPlayer && !v.isTeller : v.stage === 'vote' ? !!v.myVote : v.stage === 'result' ? v.ready.indexOf(me) >= 0 : false;
    const lane = {}; const fs = v.players.map(p => ({ n: p.name, f: Math.min(1, chipsOf(v, p, ok) / t) })).sort((a, b) => a.f - b.f || a.n.localeCompare(b.n));
    fs.forEach((x, i) => { lane[x.n] = fs.slice(0, i).filter(y => Math.abs(y.f - x.f) < 0.06).length % 3; });
    // round 10: one clock for every loop, so a re-render (a new card, a vote) never restarts the swim; side sprites stay upright
    const clk = (d, k) => -((Date.now() + k * 397) % d);
    if (fs.some(x => x.f > .5)) preloadFilm('ph', v); // the film is near: fetch its painting and dragon now
    return '<div class="tk-mini" aria-hidden="true"><i class="tk-mwave" style="--ph:' + clk(9000, 0) + 'ms"></i>' +
      '<img class="tk-mgate" src="' + ART + 'mini-dragon.webp' + AV + '" alt="" style="animation-delay:' + clk(4200, 0) + 'ms"">' + fs.map((x, i) => {
      const P = tk.pp[x.n]; if (!P || P.f !== x.f) tk.pp[x.n] = { f: x.f, from: P ? P.f : x.f, at: Date.now() };
      const Q = tk.pp[x.n], ago = Date.now() - Q.at, mine = x.n === me;
      const swim = Q.from !== Q.f && ago < 2600 ? ';--f0:' + Q.from.toFixed(3) + ';animation:tkMini 2.4s ' + (-ago) + 'ms cubic-bezier(.45,.05,.35,1) both' : '';
      const hop = mine && done ? '<i class="tk-mhop" style="animation-delay:-' + born('hop' + v.round + v.stage) + 'ms"></i>' : '';
      const k = v.players.findIndex(p => p.name === x.n);
      return '<span class="tk-mf l' + lane[x.n] + (mine ? ' me' : '') + (mine && done ? ' done' : '') + '" style="--f:' + x.f.toFixed(3) + swim + '">' +
        '<img src="' + carpSide(v, x.n) + '" alt="" style="animation-delay:' + clk(mine && done ? 3000 : 3600, k) + 'ms">' + hop + '</span>';
    }).join('') + '</div>';
  }
  // the result: totals tick and carps swim only once the coins have landed (the engine has already added the points)
  function landed(v) {
    if (v.stage !== 'result' || !v.result) return true;
    const n = v.result.cards.reduce((a, x) => a + Math.min(4, x.votes.length), 0), at = 700 + n * 160, key = 'land' + v.round, ago = born(key);
    if (ago >= at) return true;
    if (!tk[key]) { tk[key] = 1; setTimeout(() => { tk.render && tk.render(); tk.tvRender && tk.tvRender(); }, at - ago + 30); }
    return false;
  }
  const chipsOf = (v, p, ok) => (ok || !v.result || v.result.before[p.name] == null ? p.chips : v.result.before[p.name]);
  const STEPS = [['tell', 'Kể'], ['pick', 'Góp'], ['vote', 'Bầu'], ['result', 'Điểm']];
  function steps(v) {
    const at = STEPS.findIndex(x => x[0] === v.stage);
    return '<span class="tk-steps">' + STEPS.map((x, i) => '<i class="' + (i === at ? 'on' : i < at ? 'done' : '') + '">' + x[1] + '</i>').join('') + '</span>';
  }
  function clueBox(v, big) {
    if (v.stage === 'tell') return '';
    const q = v.clue ? '<q>' + esc(v.clue) + '</q>' : '<span class="tk-say">' + (v.isTeller ? 'Bạn đã kể bằng lời' : 'Nghe ' + esc(v.teller) + ' kể') + '</span>';
    return '<div class="tk-clue' + (big ? ' big' : '') + '"><span class="tk-who">' + K().av(v.teller, big ? 'md' : 'sm') + '<b>' + (v.isTeller ? 'Bạn' : esc(v.teller)) + '</b></span>' + q + '</div>';
  }
  const grid = (cards, n, tv, tall) => {
    if (!tv) return '<div class="tk-grid n' + cols(n) + '">' + cards + '</div>';
    const c = n <= 6 ? n : 4, rows = Math.ceil(n / c); // the big screen: one row up to 6, then 4 + 4 (smaller, so two rows and their names stay clear of the river's tags)
    return '<div class="tk-grid n' + n + '" style="--tvc:' + c + ';--tvh:' + (rows === 1 ? tall || 40 : 20) + 'vh">' + cards + '</div>';
  };
  const cols = n => (n <= 4 ? 2 : n <= 6 ? 3 : 4);

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    tk.render = ctx.render; tk.lastV = v;
    if (v.round !== tk.round || v.stage !== tk.stage) { // a new step: selections reset
      if (v.round !== tk.round) { tk.clue = ''; tk.fresh = tk.held ? v.hand.filter(c => tk.held.indexOf(c) < 0) : []; }
      tk.round = v.round; tk.stage = v.stage; tk.sel = null; tk.voteSel = null; tk.zoom = null;
    }
    tk.held = v.hand.concat(v.mine || []);
    if (v.phase === 'over' && v.why !== 'host' && !cutDone('cut' + v.game + 'ph', CUTP, () => tk.render && tk.render())) return '<section class="pk-ph tk">' + cutPhone(v) + '</section>';
    if (v.phase === 'over') return '<section class="pk-ph tk">' + endHTML(v, false) + '</section>';
    const me = v.players.find(p => p.name === v.me);
    // keep the typed clue (and the caret) through re-renders
    const ae = document.activeElement; if (ae && ae.id === 'tk-clue') { tk.focus = [ae.selectionStart, ae.selectionEnd]; setTimeout(refocus, 0); } else tk.focus = null;
    let h = '<section class="pk-ph tk st-' + v.stage + (v.perPlayer > 1 ? ' two' : '') + '">' + strip(v);
    if (!me) h += '<p class="pk-watch">👀 Bạn đang xem ván này</p>';
    h += body(v, ctx);
    h += '<div class="pk-act">' + actions(v, ctx) + '</div>';
    return h + '</section>';
  }
  function refocus() { const el = document.getElementById('tk-clue'); if (el && tk.focus) { el.focus(); try { el.setSelectionRange(tk.focus[0], tk.focus[1]); } catch (e) { /* */ } } kbFit(); }
  // the phone keyboard covers the bottom of the screen: while typing, the clue box rides on top of it
  function kbFit() {
    const box = document.querySelector('.tk-input'), inp = document.getElementById('tk-clue'); if (!box) return;
    const vv = window.visualViewport, on = !!inp && document.activeElement === inp, kb = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0, up = on && kb > 80;
    box.classList.toggle('kb', up); box.style.bottom = up ? kb + 'px' : '';
    document.body.classList.toggle('tk-typing', on);
    if (on && !up) setTimeout(() => { if (document.activeElement === inp) box.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 350); // no visualViewport: at least scroll it into view
  }
  if (window.visualViewport) { visualViewport.addEventListener('resize', kbFit); visualViewport.addEventListener('scroll', kbFit); }
  document.addEventListener('focusin', e => { if (e.target && e.target.id === 'tk-clue') setTimeout(kbFit, 60); });
  document.addEventListener('focusout', e => { if (e.target && e.target.id === 'tk-clue') setTimeout(kbFit, 60); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'tk-clue') { const b = document.querySelector('.tk-insend:not([disabled])'); if (b) { e.preventDefault(); b.click(); } } });

  function body(v, ctx) {
    const st = v.stage, me = v.players.find(p => p.name === v.me);
    if (st === 'tell') {
      if (v.isTeller) {
        return '<div class="tk-lead"><b>Bạn là Bà kể</b><span>Chọn một tranh, rồi nói một câu gợi ý</span></div>' +
          handGrid(v, 'tk-pick') +
          '<label class="tk-input"><span>✍️</span><input id="tk-clue" maxlength="80" autocomplete="off" enterkeyhint="send" placeholder="Câu gợi ý" value="' + esc(tk.clue) + '">' +
          (tk.sel ? '<span class="tk-inc">' + card(tk.sel) + '</span>' : '') + '<button class="tk-insend" data-act="tk-tell"' + (tk.sel ? '' : ' disabled') + ' aria-label="Kể">🪭</button></label>';
      }
      return '<div class="tk-waitstage">' + '<img class="tk-bakebig" src="' + ART + 'ba-ke.webp' + AV + '" alt="" onerror="this.remove()"><p><b>' + esc(v.teller) + '</b> là Bà kể</p></div>' + (me ? handGrid(v, 'tk-look', 'dim') : '');
    }
    if (st === 'pick') {
      if (v.isTeller) return clueBox(v) + '<div class="tk-mine-one">' + card(v.tellerCard, { cls: 'mine big' }) + '<span class="cap">Tranh của bạn</span></div>' + waiters(v, 'picked');
      if (!me) return clueBox(v) + waiters(v, 'picked');
      const done = v.mine.length >= v.perPlayer;
      return clueBox(v) + (done ? '<div class="tk-mine-one">' + v.mine.map(c => card(c, { cls: 'mine big' })).join('') + '<span class="cap">Đã góp · chờ mọi người</span></div>' + waiters(v, 'picked') : handGrid(v, 'tk-pick') + waiters(v, 'picked'));
    }
    if (st === 'vote') return clueBox(v) + tableGrid(v, ctx) + waiters(v, 'voted');
    if (st === 'result') return resultHTML(v, ctx);
    return '';
  }
  function handGrid(v, act, cls) {
    const given = v.stage === 'pick' ? v.mine : [], hand = v.hand.concat(given), sel = tk.sel; // a given card keeps a slot (gold ring, tap to take back)
    return grid(hand.map(c => given.indexOf(c) >= 0 ? card(c, { act: 'tk-unpick', k: c, cls: 'given', extra: '<b class="tk-back">↶</b>' }) :
      card(c, { act, k: c, cls: (cls || '') + (sel === c ? ' sel' : '') + (fresh(c) ? ' fresh' : ''), extra: (sel === c ? '<b class="tk-zoom" data-act="tk-zoom" data-c="' + c + '">🔍</b>' : '') + (fresh(c) ? '<b class="tk-new" style="animation-delay:-' + born('new' + c) + 'ms">Mới</b>' : '') })).join(''), hand.length);
  }
  const fresh = c => (tk.fresh || []).indexOf(c) >= 0 && (tk.stage === 'tell' || tk.stage === 'pick');
  // the table: numbered paintings, turned over one by one (the same clock as the big screen); your own are marked
  function tableGrid(v, tv) {
    const t0 = (v.receivedAt || Date.now()) - (v.revealMs || 0), each = v.revealEach || 600, sel = tk.voteSel || v.myVote;
    const left = t0 + (v.table.length - 1) * each + 700 - Date.now();
    if (left > 0 && tv !== true && !tk['rv' + v.round]) { tk['rv' + v.round] = 1; setTimeout(() => tk.render && tk.render(), left + 30); }
    return grid(v.table.map((c, i) => {
      const at = i * each, ago = Date.now() - t0 - at, up = ago >= 700; // round 12: your own painting looks like any other (phones get shown around)
      const flip = ago < 700 ? 'animation-delay:' + (-Math.max(0, ago)) + 'ms' + (ago < 0 ? ';animation-delay:' + (-ago) + 'ms' : '') : 'animation:none';
      return '<span class="tk-slot' + (sel === c ? ' sel' : '') + (v.myVote === c ? ' voted' : '') + '"' + (v.myVote === c ? ' style="--va:-' + born('v' + v.round + c) + 'ms"' : '') + ' ' + (v.isTeller || !up ? '' : 'data-act="tk-vote" data-c="' + c + '"') + '>' +
        '<span class="tk-flip" style="' + flip + '">' + card(c) + '<b class="tk-no">' + (i + 1) + '</b></span>' +
        (sel === c && up ? '<b class="tk-zoom" data-act="tk-zoom" data-c="' + c + '">🔍</b>' : '') + '</span>';
    }).join(''), v.table.length, tv);
  }
  // who we are waiting for (the faces), as a quiet row in the table zone
  function waiters(v, key) {
    const list = v.players.filter(p => !p.teller), done = list.filter(p => p[key] >= (key === 'picked' ? v.perPlayer : 1) || p[key] === true);
    return '<div class="tk-waiters">' + list.map(p => { const ok = key === 'picked' ? p.picked >= v.perPlayer : p.voted; return '<span class="' + (ok ? 'ok' : '') + '">' + K().av(p.name, 'sm') + '<i' + (ok ? ' style="animation-delay:-' + born('w' + v.round + key + p.name) + 'ms"' : '') + '>' + (ok ? '✓' : key === 'picked' && p.picked > 0 ? p.picked + '/' + v.perPlayer : '…') + '</i></span>'; }).join('') +
      '<small>' + done.length + '/' + list.length + (key === 'picked' ? ' đã góp tranh' : ' đã bầu') + '</small></div>';
  }

  /* ---------- the result: whose was which, the coins, the points ---------- */
  const KIND = { all: ['Ai cũng đoán ra!', 'Rõ quá: Bà kể 0 điểm, mọi người +2'], none: ['Không ai đoán ra!', 'Khó quá: Bà kể 0 điểm, mọi người +2'], some: ['Bà kể ghi điểm!', 'Bà kể và người đoán đúng +3'] };
  function resultHTML(v, ctx, tvMode) {
    const r = v.result; if (!r) return '';
    const key = v.round + ':' + (tvMode ? 'tv' : 'ph'), seen = tvMode ? tk.tvRes : tk.resAt;
    if (!seen[key]) seen[key] = Date.now();
    const ago = Date.now() - seen[key];
    const list = tvMode ? r.cards : [r.cards.find(x => x.card === r.card)].concat(r.cards.filter(x => x.card !== r.card));
    const cards = list.map((x, i) => {
      const isT = x.card === r.card;
      const coins = x.votes.slice(0, 3).map((n, j) => '<span class="tk-cdrop" style="animation-delay:' + (300 + i * 120 + j * 160 - ago) + 'ms">' + coin(n) + '</span>').join('') +
        (x.votes.length > 3 ? '<span class="tk-cdrop tk-cmore" style="animation-delay:' + (300 + i * 120 + 3 * 160 - ago) + 'ms">+' + (x.votes.length - 3) + '</span>' : '');
      return '<span class="tk-slot res' + (isT ? ' teller' : '') + (x.owner === v.me ? ' own' : '') + '">' + card(x.card) + '<span class="tk-coins">' + coins + '</span>' +
        '<em class="tk-owner">' + (isT ? '🪭 ' : '') + you(v, x.owner) + '</em></span>';
    }).join('');
    const my = v.me && r.gain[v.me] != null ? r.gain[v.me] : null, meT = !tvMode && r.teller === v.me;
    const k = meT ? { some: ['Bạn ghi điểm!', 'Kể hay'], all: ['Rõ quá!', 'Ai cũng đoán ra'], none: ['Khó quá!', 'Không ai đoán ra'] }[r.kind] : tvMode || my == null ? KIND[r.kind] : mine(r, v.me);
    const cls = !meT && !tvMode && my != null && r.kind === 'some' && r.finders.indexOf(v.me) < 0 ? 'miss' : r.kind;
    const won = v.final && landed(v) ? v.players.filter(p => p.chips >= v.target).map(p => you(v, p.name)) : [];
    return (won.length ? '<div class="tk-gatewin" style="animation-delay:-' + born('gw' + v.round + (tvMode ? 'tv' : '')) + 'ms">🐉 ' + andList(won) + ' tới Long Môn!</div>' : '') + '<div class="tk-verdict ' + cls + '"><b>' + k[0] + '</b><small>' + k[1] + '</small>' + (my != null && !tvMode ? '<span class="tk-mygain' + (my ? '' : ' zero') + '" style="animation-delay:' + (1400 - ago) + 'ms">+' + my + '</span>' : '') + '</div>' +
      (tvMode ? '' : clueBox(v)) + (tvMode ? grid(cards, r.cards.length, true, 34) : '<div class="tk-grid tk-res n' + (r.cards.length <= 5 ? r.cards.length : r.cards.length === 6 ? 3 : 4) + '">' + cards + '</div>') + (tvMode ? '' : board(v, true));
  }
  // a guesser's own result: the headline is about me, the subline says where the points came from
  function mine(r, me) {
    const fooled = r.cards.filter(x => x.owner === me && x.card !== r.card).reduce((a, x) => a + x.votes.length, 0);
    const f = fooled ? ' · ' + fooled + ' phiếu vào tranh của bạn' : '';
    if (r.kind === 'all') return ['Ai cũng đoán ra!', 'Bà kể 0, bạn +2' + f];
    if (r.kind === 'none') return ['Không ai đoán ra!', 'Bà kể 0, bạn +2' + f];
    return r.finders.indexOf(me) >= 0 ? ['Bạn đoán đúng!', 'Bà kể và bạn +3' + f] : ['Bạn đoán sai', fooled ? fooled + ' phiếu vào tranh của bạn' : 'Bà kể và người đoán đúng +3'];
  }
  // where my points came from: "+3 đoán đúng · +1 phiếu"
  function why(r, me) {
    const base = r.kind !== 'some' ? 2 : r.finders.indexOf(me) >= 0 ? 3 : 0, fooled = r.cards.filter(x => x.owner === me && x.card !== r.card).reduce((a, x) => a + x.votes.length, 0);
    const parts = [];
    parts.push(base ? (r.kind !== 'some' ? 'Bà kể hụt' : 'Đoán đúng') : 'Đoán sai');
    if (fooled) parts.push(fooled + ' phiếu vào tranh bạn');
    return parts.join(' · ');
  }
  // the standings as a little river: every carp, its points and this round's gain
  function board(v, gains) {
    const r = v.result, ok = landed(v), pts = p => chipsOf(v, p, ok), ranked = v.players.slice().sort((a, b) => pts(b) - pts(a));
    const rank = p => 1 + v.players.filter(q => pts(q) > pts(p)).length;
    const was = p => 1 + v.players.filter(q => (r.before[q.name] || 0) > (r.before[p.name] || 0)).length;
    const mv = p => { if (!gains || !r || !r.before || !ok) return ''; const a = was(p), b = rank(p); return b < a ? '<i class="tk-mv up">▲</i>' : b > a ? '<i class="tk-mv down">▼</i>' : ''; };
    return '<ol class="tk-board">' + ranked.map(p => '<li class="' + (p.name === v.me ? 'me' : '') + '"><span class="tk-rk">' + rank(p) + mv(p) + '</span>' + carp(v, p.name) + '<b>' + esc(p.name) + '</b>' +
      '<span class="tk-bar"><i style="width:' + Math.min(100, pts(p) / v.target * 100).toFixed(1) + '%"></i></span><span class="tk-pts">' + pts(p) + '</span>' +
      (gains && r && ok && r.gain[p.name] ? '<em>+' + r.gain[p.name] + '</em>' : gains && r && ok ? '<em class="z">+0</em>' : gains && r ? '<em class="z"></em>' : '') + '</li>').join('') + '</ol>';
  }

  /* ---------- the action row ---------- */
  function actions(v, ctx) {
    const A = K(), st = v.stage, me = v.players.find(p => p.name === v.me);
    if (!me) return '';
    const left = '<button class="btn ghost" data-act="tk-board">🐟 Điểm</button>';
    const row = right => '<div class="pk-btns cols2">' + left + right + '</div>';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const bar = label => v.ms != null ? A.tbar(end, v.total, label) : '<div class="tbar"></div>';
    const wait = (who, what) => '<div class="pk-wait-row">' + A.av(who, 'sm') + '<b>' + esc(who) + '</b> ' + what + '</div>';
    if (st === 'result') {
      const done = v.ready.indexOf(v.me) >= 0;
      const late = v.players.filter(p => v.ready.indexOf(p.name) < 0).map(p => esc(p.name));
      return '<div class="pk-turn">' + (v.final ? '<div class="tbar"><span>' + gateLine(v) + '</span></div>' : '<div class="tbar"></div>') + row('<button class="btn timed' + (done ? ' ghost' : '') + '" data-act="tk-ready"' + (done ? ' disabled' : '') + '>' +
        (done ? 'Chờ ' + (late.length <= 2 ? late.join(', ') : late.length + ' người') : v.final ? '🐉 Xem ai hoá rồng' : 'Vòng sau') + A.ring((v.receivedAt || Date.now()) + (v.nextMs || 0), v.total || 45000) + '</button>') + '</div>';
    }
    if (st === 'tell') {
      if (!v.isTeller) return '<div class="pk-turn">' + bar('Hết giờ: lượt kể sang người sau') + row(wait(v.teller, 'đang chọn')) + '</div>';
      return '<div class="pk-turn">' + bar('Hết giờ: mất lượt kể') + row('<button class="btn' + (tk.sel ? '' : ' ghost') + '" data-act="tk-tell"' + (tk.sel ? '' : ' disabled') + '>🪭 Kể</button>') + '</div>';
    }
    if (st === 'pick') {
      if (v.isTeller) return '<div class="pk-turn">' + bar('Hết giờ: máy góp hộ người chậm') + row(status('góp tranh')) + '</div>';
      const done = v.mine.length >= v.perPlayer, k = v.perPlayer > 1 ? (v.mine.length ? ' thứ 2' : ' (2 tranh)') : '';
      if (done) return '<div class="pk-turn">' + bar('Hết giờ: máy góp hộ người chậm') + row('<button class="btn ghost" data-act="tk-unpick">↶ Đổi tranh</button>') + '</div>';
      return '<div class="pk-turn">' + bar('Hết giờ: tự góp một tranh') + row('<button class="btn' + (tk.sel ? '' : ' ghost') + '" data-act="tk-give"' + (tk.sel ? '' : ' disabled') + '>Góp tranh' + k + '</button>') + '</div>';
    }
    if (st === 'vote') {
      if (v.isTeller) return '<div class="pk-turn">' + bar('Hết giờ: máy bầu hộ người chậm') + row(status('bầu')) + '</div>';
      const sel = tk.voteSel, i = sel ? v.table.indexOf(sel) + 1 : 0;
      if (v.myVote && (!sel || sel === v.myVote)) return '<div class="pk-turn">' + bar('Hết giờ: máy bầu hộ người chậm') + row('<button class="btn ghost" disabled>✓ Đã bầu số ' + (v.table.indexOf(v.myVote) + 1) + '</button>') + '</div>';
      return '<div class="pk-turn">' + bar('Hết giờ: tự bầu ngẫu nhiên') + row('<button class="btn' + (sel ? '' : ' ghost') + '" data-act="tk-cast"' + (sel ? '' : ' disabled') + '>' + (sel ? '🪙 Bầu số ' + i : 'Chọn một tranh') + '</button>') + '</div>';
    }
    return '';
  }

  const andList = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' và ' + a[a.length - 1];
  const gateLine = v => { const top = Math.max(...v.players.map(p => p.chips)), w = v.players.filter(p => p.chips >= v.target && p.chips === top).map(p => you(v, p.name)); /* as finish(): only the highest score wins */ return (w.length ? andList(w) : 'Có người') + ' tới Long Môn: sắp hoá rồng'; };
  const status = what => '<div class="tk-status">🪭 Bạn là Bà kể<small>chờ mọi người ' + what + '</small></div>';

  /* ---------- modals: the zoom, the board + gallery, the rules ---------- */
  function phoneModal(v) {
    if (tk.zoom) {
      const list = zoomList(v), i = Math.max(0, list.indexOf(tk.zoom));
      const ks = [-2, -1, 0, 1, 2].filter(k => list[i + k]); // a strip of the paintings: swipe slides them all (like Pháo Nổ's zoomed card)
      return '<div class="modal-bg tk-zoombg" data-act="tk-unzoom"><div class="tk-zoomed"><div class="tk-zstage" data-act="tk-znop"><div class="tk-zhand">' +
        ks.map(k => '<div class="tk-zs" data-k="' + k + '" style="' + zPose(k + (tk.zp || 0)) + '">' + card(list[i + k], { cls: 'huge' }) + '</div>').join('') + '</div></div>' +
        (list.length > 1 ? '<div class="tk-zdots">' + list.map((c, j) => '<button class="tk-zdot' + (j === i ? ' on' : '') + '" data-act="tk-zdot" data-i="' + j + '" aria-label="Tranh ' + (j + 1) + '"></button>').join('') + '</div>' : '') +
        zoomAct(v) + (v.ms != null ? K().tbar((v.receivedAt || Date.now()) + v.ms, v.total, ZCLOCK[v.stage] || '') : '') + '<button class="tk-x" data-act="tk-unzoom" aria-label="Đóng">✕</button></div></div>';
    }
    if (tk.board) return '<div class="modal-bg" data-act="tk-board"><div class="modal tk-modal"><div class="tk-mscroll"><h3>🐟 Đường lên Long Môn</h3>' + board(v, false) +
      (v.history && v.history.length ? '<h3>Các vòng</h3>' + gallery(v) : '') + (v.canEnd ? '<button class="btn ghost" data-act="tk-endgame">' + (tk.endAsk ? 'Chạm lần nữa để kết thúc' : 'Kết thúc ván') + '</button>' : '') +
      '</div><button class="btn ghost tk-close" data-act="tk-board">Đóng</button></div></div>';
    if (tk.guide) return '<div class="modal-bg" data-act="tk-guide"><div class="modal tk-modal"><div class="tk-mscroll"><h3>🎨 Tranh Kể</h3>' + rules(v && v.target) + '</div><button class="btn ghost tk-close" data-act="tk-guide">Đóng</button></div></div>';
    return '';
  }
  const ZCLOCK = { tell: 'Hết giờ: lượt kể sang người sau', pick: 'Hết giờ: tự góp một tranh', vote: 'Hết giờ: tự bầu ngẫu nhiên' };
  // the one thing you can do with the painting you are looking at
  function zoomAct(v) {
    const c = tk.zoom, me = v.players.find(p => p.name === v.me); if (!me) return '';
    if (v.stage === 'tell' && v.isTeller && v.hand.indexOf(c) >= 0) return '<button class="btn" data-act="tk-zpick">🪭 Chọn tranh này</button>';
    if (v.stage === 'pick' && !v.isTeller && v.mine.length < v.perPlayer && v.hand.indexOf(c) >= 0) return '<button class="btn" data-act="tk-zgive">Góp tranh này</button>';
    if (v.stage === 'vote' && !v.isTeller && v.table.indexOf(c) >= 0) return v.myVote === c ? '<button class="btn ghost" disabled>✓ Đã bầu số ' + (v.table.indexOf(c) + 1) + '</button>' : '<button class="btn" data-act="tk-zvote">🪙 Bầu số ' + (v.table.indexOf(c) + 1) + '</button>';
    return '';
  }
  const zoomList = v => (v.stage === 'vote' ? v.table : v.stage === 'result' && v.result ? v.result.cards.map(x => x.card) : v.hand);
  function gallery(v) {
    return '<div class="tk-gallery">' + v.history.map(h => '<div class="tk-gal"><p><b>Vòng ' + h.round + '</b> · ' + esc(h.teller) + (h.clue ? ': <q>' + esc(h.clue) + '</q>' : '') + '</p>' +
      '<div class="tk-galrow">' + h.cards.map(x => { const g = h.gain ? h.gain[x.owner] : null; // round 10: the name on one line, the round's points (and coins on the card) on the next
        return '<span class="tk-gc' + (x.card === h.card ? ' teller' : '') + '">' + card(x.card, { lazy: 1 }) + '<small class="nm">' + (x.card === h.card ? '🪭 ' : '') + esc(x.owner) + '</small>' +
          '<small class="pt">' + (g != null ? '<b class="' + (g ? 'up' : 'z') + '">+' + g + '</b>' : '') + (x.votes.length ? '<i>' + x.votes.length + '🪙</i>' : '') + '</small></span>'; }).join('') + '</div></div>').join('') + '</div>';
  }
  function rules(target) {
    const T = target || 30;
    return '<div class="pk-rules tk-rules"><img class="rules-cover" src="' + ART + 'cover.webp' + AV + '" alt="" onerror="this.remove()">' +
      '<p><b>Tranh Kể</b> (như Dixit). 3–8 người, mỗi người 6 tranh (3 người: 7 tranh).</p>' +
      '<p><b>Bà kể</b> chọn một tranh trên tay và nói một câu gợi ý: một chữ, một câu ca dao, tục ngữ, lời bài hát, một tiếng kêu… Gõ câu đó lên điện thoại thì cả bàn cùng thấy (không bắt buộc).</p>' +
      '<p>Mọi người <b>góp</b> một tranh của mình hợp với câu gợi ý nhất (3 người: góp hai tranh). Các tranh được xáo và lật lên, rồi mọi người <b>bầu</b> tranh mà mình đoán là của Bà kể (Bà kể không bầu; không ai bầu tranh của mình).</p>' +
      '<p><b>Tính điểm:</b> ai cũng đoán ra, hoặc không ai đoán ra: Bà kể 0, người bầu +2. Còn lại: Bà kể và người đoán đúng +3. Mỗi phiếu vào tranh bạn góp: +1.</p>' +
      '<div class="tk-rex">' + ['c6', 'c12', 'c33'].map(c => card(c)).join('') + '</div>' +
      '<p>Mẹo: câu gợi ý đừng rõ quá, cũng đừng khó quá. Khi có cá chép tới <b>Long Môn</b> (' + T + ' điểm) thì hết ván, ai cao điểm nhất hoá rồng.</p>' +
      '<p><b>Đồng hồ:</b> Bà kể hết giờ thì lượt kể chuyển sang người sau. Góp và bầu hết giờ thì máy làm hộ người chậm. Hết tranh thì xáo lại tranh đã dùng.</p></div>';
  }

  /* ---------- big screen ---------- */
  // the score track: the river in river.webp, from the fisherman's hut (bottom left) round to the Dragon Gate (top right).
  // Points are % of the painting; .tk-river is sized like the cover-fitted painting so they stay on the water.
  const PATH = [[11.5, 63], [13.5, 71], [20, 78], [32, 82], [46, 83], [58, 82], [67, 81], [74, 77.5], [78.5, 72], [90, 61, 'u'], [89, 58], [80, 54], [73, 50.5], [77, 46], [86, 43], [92.5, 39.5], [91, 34], [84, 31], [76, 28.5], [71, 26], [74, 23], [82, 22]];
  function along(f) {
    const segs = []; let L = 0;
    for (let i = 1; i < PATH.length; i++) { const d = Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]); segs.push(d); L += d; }
    let want = Math.max(0, Math.min(1, f)) * L;
    for (let i = 0; i < segs.length; i++) { if (want <= segs[i]) { const k = want / segs[i]; return [PATH[i][0] + (PATH[i + 1][0] - PATH[i][0]) * k, PATH[i][1] + (PATH[i + 1][1] - PATH[i][1]) * k, PATH[i + 1][2] === 'u' && k > 0.08 && k < 0.92]; } want -= segs[i]; }
    return PATH[PATH.length - 1];
  }
  // the river's direction at f (degrees, screen space), for turning the carp upstream
  const dirAt = f => { const a = along(Math.max(0, f - 0.01)), b = along(Math.min(1, f + 0.01)); return Math.atan2((b[1] - a[1]) * 2 / 3, b[0] - a[0]) * 180 / Math.PI; };
  /* round 10: the carp RIG. Each carp is a little canvas: the side-view carp (head right, back up) is drawn in thin
     vertical strips along a spine, and every strip is moved by the rig, so the body really bends: a travelling wave
     that grows towards the tail when it swims, a slow breath when idle, an arch in the air. Gravity is respected: the
     belly always points down. A carp only turns AROUND (left/right, through a squash), it never rolls over, and its
     nose only tilts up or down (a little when swimming, a lot in a leap). States:
       idle   - floats half under the surface, slow tail, a gentle bob
       swim   - follows the river (the PATH is only where it goes, its body stays level), quick tail, a wake
       dive   - slips under: the part below the surface fades and turns blue-green, then it comes back up
       leap   - crouch, launch nose-up, arch at the top, nose-down entry, splash (a string of them on a long swim)
       ready  - jumps straight up, turns round at the top, lands facing the other way
       intro  - from its start spot: straight up, down into the water, gone, and up again at the same spot
     The name plates are a separate layer above the bridge. The water line is fixed in the world, so a leaping carp
     comes fully out of the water and a resting one sits half in it. */
  const BRIDGE = { l: 73.854, t: 60.078, w: 18.698, h: 13.52 }; // bridge.webp: the bridge cut out of river.webp, laid over the carp
  function lanePt(f, lane) {
    const p = along(f), a = along(Math.max(0, f - 0.01)), b = along(Math.min(1, f + 0.01));
    const dx = (b[0] - a[0]) * 3, dy = (b[1] - a[1]) * 2, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, k = lane * 0.075; // the painting is 3 wide, 2 high: 0.075 = 2.5% of its width
    return [p[0] + nx * k / 3 * 100, p[1] + ny * k / 2 * 100, dx / L, dy / L];
  }
  const ease = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const SUB = .34; // how much of a resting carp is under the water line
  const levelPitch = (dx, dy) => Math.max(-22, Math.min(22, Math.atan2(-dy, Math.abs(dx) || 1e-6) * 180 / Math.PI)); // the river's slope, tamed: a carp tilts, never stands on its tail
  /* where the carp is and how its rig is posed at `now`. hop = % of the screen height above the water. */
  function fishAt(F, now) {
    const base = { hop: 0, pitch: 0, bend: 0, amp: .045, per: 1.7, sub: SUB, alpha: 1, air: false, moving: false, face: null, splash: 0 };
    if (F.intro) {
      const I = F.intro, s = F.p1 ? [F.p1[0], F.p1[1], 1, 0] : lanePt(F.to, F.l1), d = now - I.at, P = Object.assign(base, { x: s[0], y: s[1], face: Math.sign(s[2]) || 1 });
      if (d < 0) return Object.assign(P, { pitch: Math.sin(now / 1100 + F.ph) * 3, bob: Math.sin(now / 650 + F.ph) * .18 });
      if (d < 140) { const q = d / 140; return Object.assign(P, { hop: -.35 * Math.sin(Math.PI * q), bend: -.28 * Math.sin(Math.PI * q), amp: .02, per: .4, pitch: 8 * q }); } // crouch
      if (d < 1040) { const q = (d - 140) / 900; return Object.assign(P, { hop: Math.sin(Math.PI * q) * 8.5, pitch: lerp(72, -78, ease(q)), bend: .62 * Math.sin(Math.PI * q), amp: .025, per: .32, sub: q < .06 ? lerp(SUB, 0, q / .06) : 0, air: q > .04, moving: true }); }
      if (d < 1240) { const q = (d - 1040) / 200; return Object.assign(P, { pitch: -78, sub: lerp(0, 1.5, q), alpha: 1 - q, amp: .05, per: .35, moving: true }); } // in, and gone
      if (d < 1950) return Object.assign(P, { alpha: 0, sub: 1.5 });
      if (d < 2500) { const q = (d - 1950) / 550; return Object.assign(P, { pitch: 14 * (1 - q), sub: lerp(1.5, SUB, ease(q)), alpha: Math.min(1, q * 1.6), amp: .06, per: .5, moving: true }); } // up again
      F.intro = null;
    }
    const u = F.dur ? Math.max(0, Math.min(1, (now - F.t0) / F.dur)) : 1, moving = u < 1 && Math.abs(F.to - F.from) > 1e-4;
    const e = ease(u), f = lerp(F.from, F.to, e), lane = lerp(F.l0, F.l1, e), p = lanePt(f, lane);
    if (F.p1 && !moving) { p[0] = F.p1[0]; p[1] = F.p1[1]; }
    else {
      if (F.p0) { const w = sm(0, .3, u); p[0] = lerp(F.p0[0], p[0], w); p[1] = lerp(F.p0[1], p[1], w); } // from where it was
      if (F.p1) { const w = sm(.7, 1, u); p[0] = lerp(p[0], F.p1[0], w); p[1] = lerp(p[1], F.p1[1], w); } // into its place in the circle
    }
    const P = Object.assign(base, { f, x: p[0], y: p[1] });
    if (moving) {
      const dir = F.to >= F.from ? 1 : -1; P.face = Math.sign(p[2] * dir) || null; P.moving = true;
      P.pitch = levelPitch(p[2] * dir, p[3] * dir); P.amp = .09; P.per = .46;
      if (F.mode === 'dive') { const k = sm(.1, .22, u) * (1 - sm(.78, .9, u)); P.sub = lerp(SUB, 1.3, k); P.pitch += (u < .5 ? -14 : 14) * Math.sin(Math.PI * k); P.amp = .07; P.per = .55; }
      if (F.mode === 'leapdive') { // one leap over the first stretch, then under the water to the end
        const uj = F.uj || .2;
        if (u > .03 && u < uj) { const c = (u - .03) / (uj - .03); P.hop = Math.sin(Math.PI * c) * 4.2; P.pitch = lerp(55, -60, ease(c)); P.bend = .5 * Math.sin(Math.PI * c); P.sub = c < .08 || c > .92 ? SUB * .6 : 0; P.air = P.hop > .5; P.amp = .025; P.per = .3; }
        else if (u >= uj) { const k = sm(uj, uj + .1, u) * (1 - sm(.8, .9, u)); P.sub = lerp(SUB, 1.3, k); P.amp = .07; P.per = .55; }
      }
      if (F.mode === 'jump' && u > .1 && u < .9) {
        const k = (u - .1) / .8 * F.hops, q = k % 1;
        if (q < .12) { const c = q / .12; P.hop = -.3 * Math.sin(Math.PI * c); P.bend = -.25 * Math.sin(Math.PI * c); P.pitch = lerp(P.pitch, 30, c); }
        else { const c = (q - .12) / .88; P.hop = Math.sin(Math.PI * c) * 4.6; P.pitch = lerp(58, -62, ease(c)); P.bend = .55 * Math.sin(Math.PI * c); P.sub = c < .08 || c > .92 ? SUB * (1 - Math.sin(Math.PI * Math.min(c, 1 - c) / .16)) : 0; P.air = P.hop > .5; P.amp = .025; P.per = .3; }
      }
      return P;
    }
    P.bob = Math.sin(now / 650 + F.ph) * .18; P.pitch = Math.sin(now / 1300 + F.ph) * 4;
    if (F.ready || (F.readyEnd && now < F.readyEnd)) { // a jump straight up, turning round at the top (a jump under way finishes)
      const T = 2600, t = now + F.ph * 300, n = Math.floor(t / T), c = (t % T) / 950;
      P.face = (F.face0 || 1) * (n % 2 ? -1 : 1);
      if (c < 1) {
        if (c < .14) { const q = c / .14; P.hop = -.3 * Math.sin(Math.PI * q); P.bend = -.25 * Math.sin(Math.PI * q); }
        else { const q = (c - .14) / .86; P.hop = Math.sin(Math.PI * q) * 4.2; P.pitch = lerp(62, -62, ease(q)); P.bend = .5 * Math.sin(Math.PI * q); P.sub = q < .08 || q > .92 ? SUB * .5 : 0; P.air = P.hop > .4; P.amp = .02; P.per = .3; if (q > .5) P.face = -P.face; }
      }
    }
    return P;
  }
  /* where each carp sits: carp with the same score share a little circle of water around that score's spot on the
     river (overlapping a little is fine); their names stack in one plate beside the circle, the score said once.
     WATER: a 150 x 100 map of the painting (1 = water), so no carp ever rests on a rock or the bank. */
  const WATER = '0000000001080400000001fffffffffffffbdc00000000070000000000003ffffc7ff711f00000000200000000000000000ffff01ff8012000000008200300000000000003ec700e180000f0000000e80180000000000001c0000f80000040000000180000000000000001000203c00000000000000a0000000000000000000004c000010000000004000000000000000000000a00000000000000000000000000000000000000000000000000000800000000000070bffc000800000000000000801c00000000007f3ffc100c00000000000007c40038000000007fffd7e00000000000000003fc002000000000fdff0780200000000000001dfe2d0000000001f0801fc0000000000000000fffc01fe7000000c00017000000000010010003ff7fffee000004000006000000000000001201ff3fdffe00000020001e0000080003300000d1c3ffc1ff800007e00010000008900108000053c37e003f80001f80000020000db00000002459e0076003e00073c0002004001fb80018004ff83203cc00fe03e780000e0040ff3000180039e30200380000172c00000000412930001c001001c00003000001e0000000000601000000084a0080080000000060000000200200000000106b80500fe2000000002000003c47fb200000335880120066000000002000007fc3e820100023eac000000400000000200007ffe068005c002001000000000000000100000fff80000000000000000000000000000300000fff800000000000000000000000000000000003ffc008000000000000000000000000000000007ff9f80000000000000000000000000000000007ffff00000000000000000000000000000000001ffff00000000000000000000000000000000003faff00000000000000000000000000000000003affc00000000000000000000000000000000001fff80000000000000000000000000000000000fffe00000000000000000000000000000000007fff00000000000000000000000000000000001fffc0000000000000000000000000000000001fffc0000000000000000000000000000000000fffc0000000000000000000000000000000000fffc0000000000000000000000000000000000fff80000000000000000000000000000000001ffe00000000000000000000000000000000003ffc00000000000000000000000000000000033ff8000000000000000000000000000000002dfff000000000000000000000000000000003ffffc00000000000000000000000000000001fff0100000000000000000000000000000001bffc0000000000000000000000000000000007fff0000000000000000000000000000000001ffff0000000000000000000000000000000001ffff0000000000001000000000000000000001ffff80007000000086000000000000000000001fffe100200000019c0000000000000000000003fff80000000001fc00000000000000000000033fff000000000ff000000000000000000000801fff000000001fe0000000000000000000000007fff00000007fc0000000000000000000000003fffe000000ff80000000000000000000000000fffe0000007f800000000000000000000000003dff800000ff0000000000000000000000000000ffc00001ff00000000000000000000000000087fc00001ff80000000000000000000000000001fc000007f8000000000000000000000000000010000000fc0000000000000000000000000000000000007e0000000000000000000000000000000000007f8000000000000000000000000000000000003fc00000000000000000000000d800000000003ffc0000000000000000000001fc00000000003fd30000000000000000000001fe00000000003ff3f000000000000000000003ff00000000000fc78080000000000000000003fe000000000007f00070000000000000100001fc00000000001fd0000f80000000000000004bff000000000007fc003fffc00000000020007ffe000000000003f0001ffffc000000000003fffe000000000003f80001ffffff880000000ffffe000000000007f80000fffffffff3e0003ffffc00000000001ff8000027fffffffff704dfffc000000000007ff80000ffffffffffffffffff80000000000ffffe0000cfffffffffffffffffe0000000000dffe080017fffffffffffffffffc0000000001c9e00c000fffffffffffffffffec000000000240e000013fffffffffffffffffc00000000f00003800073fffffffffffffffffc00000000800001c030ff7fffffffdfffffff20000000008000002203bfffffffff0ffffffc00000000000000000e03ffcffffffc11cfff8000000000002000000081bc01ffffff130cfc000000000000000000008000007fffff400430000000000000000000000000003fffff800070000000000000000000000300001ffff88000000000000000000000000018000001ff8600000000000000000000000000000000007f0400000000000000000000000000000000002790000000000000000000000000000000000001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000';
  const isWater = (x, y) => { if (y < 20 || x < 0 || x >= 100 || y >= 100) return false; const gx = Math.floor(x * 1.5), gy = Math.floor(y), hx = WATER.charCodeAt(gy * 38 + (gx >> 2)); const n = parseInt(String.fromCharCode(hx), 16); return !!(n & (8 >> (gx & 3))); };
  const wet = (x, y) => isWater(x, y) && isWater(x - 1.6, y) && isWater(x + 1.6, y) && isWater(x, y + 1.2); // the whole body in the water
  function wetNear(x, y) { // the nearest water to (x, y), searched on rings
    if (wet(x, y)) return [x, y];
    for (let r = .8; r < 9; r += .8) for (let a = 0; a < 24; a++) { const t = a / 24 * Math.PI * 2, q = [x + Math.cos(t) * r, y + Math.sin(t) * r * 1.5]; if (wet(q[0], q[1])) return q; }
    return [x, y];
  }
  function riverTargets(v) {
    const ok0 = landed(v), T = {}, by = {};
    v.players.forEach(p => { const c = chipsOf(v, p, ok0), f = Math.min(1, c / v.target); (by[c] = by[c] || { c, f, names: [] }).names.push(p.name); });
    tk.groups = Object.values(by).sort((a, b) => a.c - b.c).map(g => {
      g.names.sort((a, b) => a.localeCompare(b));
      const k = g.names.length, c0 = lanePt(g.f, 0), mid = wetNear(c0[0], c0[1]), r = k < 2 ? 0 : k < 4 ? 2.2 : 2.9, a0 = (hashS('g' + g.c) % 360) * Math.PI / 180, taken = [];
      g.x = mid[0]; g.y = mid[1]; g.at = {};
      g.names.forEach((n, i) => {
        let best = null;
        for (let tries = 0; tries < 48 && !best; tries++) { // its slot on the ring; if that is a rock, slide round (and in) until it is water
          const rr = r * [1, .7, 1.25, .45][Math.floor(tries / 12)], t = a0 + (i / Math.max(1, k)) * Math.PI * 2 + (tries % 12) * Math.PI / 6;
          const q = [g.x + Math.cos(t) * rr, g.y + Math.sin(t) * rr * 1.5];
          if (wet(q[0], q[1]) && (g.f < .95 || q[1] >= g.y) && taken.every(o => Math.hypot(o[0] - q[0], (o[1] - q[1]) / 1.5) > rr * .55)) best = q;
        }
        best = best || [g.x, g.y]; taken.push(best); g.at[n] = best;
        T[n] = { f: g.f, lane: 0, pool: best };
      });
      return g;
    });
    return T;
  }
  // name plates in rows of two, an odd one alone on the side nearest the score (1 then 2, not a tall column)
  function rows(list, up) { const out = [], odd = list.length % 2; if (odd) out.push([list[0]]); for (let i = odd; i < list.length; i += 2) out.push(list.slice(i, i + 2)); if (up) out.reverse(); return out.map(r => '<span class="tk-gr">' + r.join('') + '</span>').join(''); }
  function river(v) {
    if (tk.fishGame !== v.game) { tk.fish = {}; tk.slot = {}; tk.fishGame = v.game; }
    const ok0 = landed(v), now = Date.now(), T = riverTargets(v);
    const fresh = v.round === 1 && v.stage === 'tell' && v.players.every(p => !p.chips) && !tk.intro[v.game];
    v.players.forEach((p, i) => {
      const t = T[p.name]; let F = tk.fish[p.name];
      if (!F) {
        const s0 = lanePt(t.f, t.lane);
        F = tk.fish[p.name] = { from: t.f, to: t.f, l0: t.lane, l1: t.lane, p1: t.pool, p0: null, t0: 0, dur: 0, ph: (hashS(p.name) % 100) / 16, face: t.pool ? 1 : Math.sign(s0[2]) || 1, wph: 0 };
        if (fresh) F.intro = { at: now + 1500 + i * 380 };
      } else if (Math.abs(t.f - F.to) > 1e-6 || t.lane !== F.l1 || String(t.pool) !== String(F.p1)) {
        const c = fishAt(F, now), cf = c.f == null ? F.to : c.f;
        F.p0 = [c.x, c.y]; F.p1 = t.pool;
        F.from = cf; F.l0 = F.l0 + (F.l1 - F.l0) * Math.min(1, F.dur ? (now - F.t0) / F.dur : 1); F.to = t.f; F.l1 = t.lane; F.t0 = now; F.intro = null;
        const d = Math.abs(t.f - cf); F.dur = Math.min(6500, 1700 + d * 12000);
        const h = hashS(p.name + ':' + v.round), pts = Math.round(d * (v.target || 30)), q = t.pool || [0, 0];
        const bridged = q[0] > BRIDGE.l - 2 && q[0] < BRIDGE.l + BRIDGE.w + 2 && q[1] > BRIDGE.t - 2 && q[1] < BRIDGE.t + BRIDGE.h + 2;
        // round 12: under the water reads best. A leap never covers more than 1-2 points: a short move (not ending under the
        // bridge) may be one leap; a long one may open with a leap over its first point or two, then slips under for the rest
        F.mode = pts <= 2 ? (!bridged && h % 2 ? 'jump' : 'dive') : h % 3 === 0 ? 'leapdive' : 'dive'; F.hops = 1; F.uj = pts > 2 ? Math.max(.12, Math.min(.3, 1.5 / pts)) : 0;
      }
      const rd = v.stage === 'result' && p.ready; if (rd && !F.ready) { F.face0 = F.face >= 0 ? 1 : -1; F.readyEnd = 0; }
      if (!rd && F.ready) { const c = ((now + F.ph * 300) % 2600) / 950; F.readyEnd = c < 1 ? now + (1 - c) * 950 + 20 : 0; } // a new round: a fish mid-jump lands first
      F.ready = rd;
    });
    if (fresh) tk.intro[v.game] = 1;
    startFish(); tk.tagsDirty = true;
    const see = !!tk.bridgeSee; // the bridge keeps its state across a re-render (a fresh <img> must not flash in at full strength)
    return '<div class="tk-river">' + v.players.map(p => {
      const F = tk.fish[p.name], c = fishAt(F, now);
      return '<span class="tk-swim" data-fish="' + esc(p.name) + '" data-src="' + carpSide(v, p.name) + '" data-old="' + carpSrc(v, p.name) + '" style="left:' + c.x.toFixed(2) + '%;top:' + c.y.toFixed(2) + '%"><canvas class="tk-rig"></canvas><i class="tk-shade"></i></span>';
    }).join('') + '<img class="tk-bridge' + (see ? ' see' : '') + '" src="' + ART + 'bridge.webp' + AV + '" alt="" style="left:' + BRIDGE.l + '%;top:' + BRIDGE.t + '%;width:' + BRIDGE.w + '%" onerror="this.remove()"><i class="tk-dim"></i>' +
      (tk.groups || []).filter(g => g.c > 0).map(g => { // one stack of names per score: the score once, then each name
        const below = g.y < 82, P = n => v.players.find(q => q.name === n) || {};
        return '<span class="tk-tag grp' + (below ? '' : ' up') + '" style="left:' + g.x.toFixed(2) + '%;top:' + g.y.toFixed(2) + '%"><span class="tk-gl"><em class="tk-gsc">' + g.c + '</em>' +
          rows(g.names.map(n => { const p = P(n), ok = v.stage === 'result' && p.ready, gn = ok0 && v.stage === 'result' && v.result ? v.result.gain[n] : null;
            return '<b class="tk-plate' + (p.teller ? ' teller' : '') + (ok ? ' ready' : '') + '"' + (ok ? ' style="--ra:' + (-born('r' + v.round + n)) + 'ms"' : '') + '>' + (p.teller ? '<i title="Bà kể">🪭</i>' : '') + esc(n) +
              (gn != null ? '<em class="tk-gain' + (gn ? '' : ' z') + '" style="animation-delay:' + (-born('g' + v.round + n)) + 'ms">+' + gn + '</em>' : '') + '</b>'; }), !below) + '</span></span>';
      }).join('') + '</div>';
  }
  /* the sprites: a side-view carp (head right, back up) per player. Until it has loaded, the old top-down carp turned
     on its side stands in. Each becomes an offscreen canvas the strips are cut from. */
  const RIGS = {};
  function rigSprite(src, old) {
    const R = RIGS[src] || (RIGS[src] = { img: null, old: null, cv: null, ok: false });
    if (R.ok) return R.cv;
    if (!R.img) { R.img = new Image(); R.img.onload = () => { R.cv = sideCanvas(R.img, false); R.ok = true; }; R.img.onerror = () => { R.dead = true; }; R.img.src = src; }
    if (!R.old) { R.old = new Image(); R.old.onload = () => { if (!R.ok) R.cv = sideCanvas(R.old, true); }; R.old.src = old; }
    return R.cv;
  }
  function sideCanvas(img, turn) {
    const w = turn ? img.naturalHeight : img.naturalWidth, h = turn ? img.naturalWidth : img.naturalHeight, c = document.createElement('canvas');
    c.width = w; c.height = h; const x = c.getContext('2d');
    if (turn) { x.translate(w, 0); x.rotate(Math.PI / 2); } // the old carp swims up with its back on the left: a quarter turn clockwise puts its head right, back up
    x.drawImage(img, 0, 0); return c;
  }
  const STRIPS = 22;
  function drawRig(cv, spr, c, F, hopPx) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
    if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
    if (!spr || c.alpha <= 0.01) return;
    const L = W * .74, h = L * spr.height / spr.width, cx = W / 2, cy = H / 2, sw = spr.width / STRIPS, dw = L / STRIPS;
    x.globalAlpha = c.alpha;
    x.translate(cx, cy); x.scale(Math.abs(F.face) < .12 ? .12 * Math.sign(F.face || 1) : F.face, 1 - .12 * (1 - Math.abs(F.face))); x.rotate(-c.pitch * Math.PI / 180);
    for (let i = 0; i < STRIPS; i++) {
      const u = (i + .5) / STRIPS, tail = Math.pow(1 - u, 1.6), k = (u - .52) * 2;
      const dy = (c.amp * Math.sin(u * 5.2 - F.wph) * tail + c.bend * k * k * .5 - c.bend * .12) * h;
      x.drawImage(spr, i * sw, 0, sw + .6, spr.height, -L / 2 + i * dw, -h / 2 + dy, dw + .8, h);
    }
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
    // the water: below the line the carp is faint and blue-green. The line stays put in the world when the carp leaps.
    if (c.sub > 0) {
      const wl = cy + hopPx * dpr + h / 2 - c.sub * h;
      if (wl < H) {
        x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(28, 92, 112, .55)'; x.fillRect(0, wl, W, H - wl);
        x.globalCompositeOperation = 'destination-out'; const g = x.createLinearGradient(0, wl - 2 * dpr, 0, wl + 6 * dpr); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = g; x.fillRect(0, wl - 2 * dpr, W, H);
        x.globalCompositeOperation = 'source-over';
        if (c.sub < 1.1 && wl > 0) { x.strokeStyle = 'rgba(235, 250, 255, ' + (.55 * c.alpha).toFixed(2) + ')'; x.lineWidth = 1.4 * dpr; x.beginPath(); x.ellipse(cx, wl, L * .46, 2.4 * dpr, 0, 0, Math.PI * 2); x.stroke(); }
      }
    }
  }
  // round 13: score tags never sit on each other. After a render, each tag (in score order) keeps its spot if it is clear,
  // else takes the nearest clear one: down or up first (the side away from its fish), then sideways
  function layoutTags(box) {
    const gl = [...box.querySelectorAll('.tk-tag.grp > .tk-gl')]; if (!gl.length) return;
    const off = e => [parseFloat(e.style.getPropertyValue('--nx')) || 0, parseFloat(e.style.getPropertyValue('--ny')) || 0]; // measured where it would be un-nudged (no reset, no flicker)
    const R = gl.map(e => { const r = e.getBoundingClientRect(), o = off(e); return { left: r.left - o[0], right: r.right - o[0], top: r.top - o[1], bottom: r.bottom - o[1] }; }), placed = [...document.querySelectorAll('.tk-tv .tk-mid')].map(e => e.getBoundingClientRect()), pad = 3, // the panel counts as taken too
      hit = (r, dx, dy) => placed.some(o => r.left + dx < o.right + pad && r.right + dx > o.left - pad && r.top + dy < o.bottom + pad && r.bottom + dy > o.top - pad);
    gl.forEach((e, i) => {
      const r = R[i], up = e.parentNode.classList.contains('up'), dirs = up ? [[0, -1], [0, 1], [1, 0], [-1, 0]] : [[0, 1], [0, -1], [1, 0], [-1, 0]];
      let d = [0, 0];
      if (hit(r, 0, 0)) { outer: for (let m = 6; m <= 160; m += 6) for (const q of dirs) if (!hit(r, q[0] * m, q[1] * m)) { d = [q[0] * m, q[1] * m]; break outer; } }
      const o = off(e); if (o[0] !== d[0] || o[1] !== d[1]) { e.style.setProperty('--nx', d[0] + 'px'); e.style.setProperty('--ny', d[1] + 'px'); }
      placed.push({ left: r.left + d[0], right: r.right + d[0], top: r.top + d[1], bottom: r.bottom + d[1] });
    });
  }
  function startFish() {
    if (tk.raf || typeof requestAnimationFrame === 'undefined') return;
    let last = Date.now();
    const phone = document.body.classList.contains('phone-body'); // a phone's carp hold still between swims (battery): then this only looks in 4 times a second
    const tick = () => {
      let rest = phone; tk.raf = 1;
      const next = () => { if (rest) tk.raf = setTimeout(() => requestAnimationFrame(tick), 250); else tk.raf = requestAnimationFrame(tick); };
      if (tk.tagsDirty || Date.now() - (tk.tagsAt || 0) > 600) { const b = document.querySelector('.tk-river'); if (b) { tk.tagsDirty = false; tk.tagsAt = Date.now(); layoutTags(b); } } // again now and then: the panel may still be growing in
      const els = document.querySelectorAll('.tk-swim[data-fish]'); if (!els.length) { next(); return; }
      const now = Date.now(), dt = Math.min(.1, (now - last) / 1000), box = els[0].parentNode, Hb = box.clientHeight || 1; last = now; let see = false;
      els.forEach(el => {
        const F = tk.fish[el.dataset.fish]; if (!F) return;
        const c = fishAt(F, now), cv = el.firstChild, tag = box.querySelector('.tk-tag[data-tag="' + CSS.escape(el.dataset.fish) + '"]');
        const want = c.face || (F.face >= 0 ? 1 : -1); // a fish at rest finishes its turn: never left edge-on
        F.face += Math.max(-dt * 7, Math.min(dt * 7, want - F.face)); // turning round takes ~0.3 s (a squash through edge-on)
        const still = phone && !F.intro && !c.moving && !c.air && F.face === want;
        if (still) { c.bob = 0; c.pitch = 0; } else { rest = false; F.wph = (F.wph || 0) + dt * 2 * Math.PI / c.per; }
        const hopPx = c.hop * Hb / 100, y = c.y + (c.bob || 0);
        el.style.left = c.x.toFixed(2) + '%'; el.style.top = y.toFixed(2) + '%';
        cv.style.translate = '0 ' + (-hopPx).toFixed(1) + 'px';
        el.style.setProperty('--sh', c.air ? (1 - Math.min(.7, c.hop / 12)).toFixed(2) : 1);
        el.classList.toggle('moving', !!c.moving && !c.air && c.sub < .9); el.classList.toggle('air', !!c.air); el.classList.toggle('under', c.sub >= .9 || c.alpha < .5);
        drawRig(cv, rigSprite(el.dataset.src, el.dataset.old), c, F, hopPx);
        if (tag) { tag.style.left = c.x.toFixed(2) + '%'; tag.style.top = y.toFixed(2) + '%'; tag.style.opacity = Math.max(.0, c.alpha).toFixed(2); }
        const inAir = !!c.air;
        if (F.wasAir && !inAir) splash(box, c.x, c.y); F.wasAir = inAir;
        const under = c.sub >= .9; if (F.wasUnder !== undefined && F.wasUnder !== under && c.alpha > .3) splash(box, c.x, c.y, 1); F.wasUnder = under;
        if (c.x > BRIDGE.l - 1 && c.x < BRIDGE.l + BRIDGE.w + 1 && c.y > BRIDGE.t && c.y < BRIDGE.t + BRIDGE.h + 2 && c.alpha > .05) see = true; // a carp under the bridge: the bridge shows (see-through) over it
      });
      tk.bridgeSee = see;
      const b = box.querySelector('.tk-bridge'); if (b) b.classList.toggle('see', see);
      next();
    };
    tk.raf = requestAnimationFrame(tick);
  }
  function splash(box, x, y, small) {
    const s = document.createElement('i'); s.className = 'tk-splash' + (small ? ' sm' : ''); s.style.left = x.toFixed(2) + '%'; s.style.top = y.toFixed(2) + '%';
    s.innerHTML = '<b></b><b></b><b></b><b></b><b></b>'; box.appendChild(s); setTimeout(() => s.remove(), 900);
    if (!small && Date.now() - (tk.splashAt || 0) > 250) { tk.splashAt = Date.now(); try { K().sfx('splash', 0.18); } catch (e) { /* */ } }
  }
  /* ---------- round 10: the Dragon Gate, as a film ----------
     One canvas, one clock (born(key)), so a re-render never restarts it; the canvas itself is kept across renders.
     Shots: the camera pushes in on the painted waterfall · the carp leaps out of the pool · it climbs the falls, nose up,
     its body waving against the current · it bursts over the lip · it arcs over, shaking, light pouring in ·
     flash · a dragon (a spine rig: strips turned along a rippling spine) rises and hangs over the gate · the title · then the scores.
     The TV uses the wide painting, the phones the tall one; both run the same timeline. */
  // the beats (ms), in one place so the cut can be tightened without hunting
  const BT = { leap0: 650, leap1: 1250, climb1: 3800, over1: 4150, change1: 4700, flash0: 4550, flashPk: 4730, flash1: 5500, drag0: 4670, end: 8500 };
  const CUT = BT.end, CUTP = BT.end;
  const FILM = {
    tv: { img: 'fall-wide.webp', fx: .505, top: .245, base: .855, fw: .17, gate: .15, fishL: .1, z0: 1.05, z1: 1.75, z2: 2.15 },
    ph: { img: 'fall-tall.webp', fx: .5, top: .225, base: .83, fw: .32, gate: .14, fishL: .2, z0: 1.0, z1: 1.35, z2: 1.6 }
  };
  const fimg = src => { tk.imgs = tk.imgs || {}; let im = tk.imgs[src]; if (!im) { im = tk.imgs[src] = new Image(); im.src = src; } return im.complete && im.naturalWidth ? im : null; };
  const rnd1 = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }; // stateless particles: same seed, same path
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => cl((t - a) / (b - a), 0, 1);
  const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, eout = x => 1 - Math.pow(1 - x, 3);
  const crossers = v => { const W = (v.winners && v.winners.length ? v.winners : [v.winner]).slice(), t = v.target || 30;
    v.players.filter(p => W.indexOf(p.name) < 0 && p.chips >= t).sort((a, b) => b.chips - a.chips).forEach(p => W.push(p.name)); return W.slice(0, 3); };
  function cutFilm(v, mode) {
    const W = crossers(v), key = 'cut' + v.game + mode;
    born(key); tk.film = { key, mode, v, W };
    startFilm();
    const ago = born(key), name = andList(W.map(n => mode === 'ph' && n === v.me ? 'Bạn' : esc(n)));
    return '<div class="tk-film ' + mode + '" data-key="' + key + '"></div><h2 class="tk-cutname" style="--ago:' + (-ago) + 'ms">' + name + ' hoá rồng!</h2>';
  }
  function preloadFilm(mode, v) { fimg(ART + FILM[mode].img + AV); fimg(ART + 'dragon-side.webp' + AV); if (v && v.players) v.players.forEach(p => fimg(koiSide(v, p.name))); }
  const ZOOM = 1500; // the big screen first flies up the river into the waterfall, then the film takes over
  function cutTV(v) { const key = 'cut' + v.game + 'tv'; born(key); return '<main class="tk-tv cut tkzoom" style="--ago:' + (-born(key)) + 'ms"><div class="tk-cam">' + bg() + river(v) + '</div>' + cutFilm(v, 'tv') + '</main>'; }
  function cutPhone(v) { return '<div class="tk-cutp">' + cutFilm(v, 'ph') + '</div>'; }
  // a streaky water texture, made once
  function streaks() {
    if (tk.streak) return tk.streak;
    const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');
    for (let i = 0; i < 260; i++) {
      const x = rnd1(i) * 256, y = rnd1(i + 900) * 512, l = 30 + rnd1(i + 77) * 150, w = .6 + rnd1(i + 5) * 2.4, a = .12 + rnd1(i + 33) * .5;
      const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,' + a + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x, y, w, l); if (y + l > 512) g.fillRect(x, y - 512, w, l);
    }
    return (tk.streak = c);
  }
  function startFilm() {
    if (tk.filmRaf || typeof requestAnimationFrame === 'undefined') return;
    const tick = () => {
      const host = document.querySelector('.tk-film'); const F = tk.film;
      if (!host || !F) { tk.filmRaf = null; return; }
      tk.filmRaf = requestAnimationFrame(tick);
      let cv = tk.filmCv;
      if (!cv || cv.dataset.key !== F.key) { cv = tk.filmCv = document.createElement('canvas'); cv.dataset.key = F.key; }
      if (cv.parentNode !== host) host.appendChild(cv); // the same canvas survives every re-render: no flash, no restart
      const dpr = Math.min(2, window.devicePixelRatio || 1), Wc = host.clientWidth, Hc = host.clientHeight;
      if (cv.width !== Math.round(Wc * dpr) || cv.height !== Math.round(Hc * dpr)) { cv.width = Math.round(Wc * dpr); cv.height = Math.round(Hc * dpr); }
      const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFilm(g, Wc, Hc, F, Math.max(0, born(F.key) - (F.mode === 'tv' ? ZOOM : 0)));
    };
    tk.filmRaf = requestAnimationFrame(tick);
  }
  function filmSfx(F, id, at, t, name, vol) { if (t <= 0) return; tk.filmFx = tk.filmFx || {}; const k = F.key + id; if (t >= at && t < at + 600 && !tk.filmFx[k]) { tk.filmFx[k] = 1; try { K().sfx(name, vol); } catch (e) { /* */ } } else if (t >= at) tk.filmFx[k] = 1; }
  // a sprite (head right) laid along a bending spine. Every strip is turned to follow the spine, so the body bends
  // like a body (constant thickness) instead of shearing. bend(s): the spine's turn, s = 0 at the head … 1 at the tail.
  function ribbon(g, spr, L, bend) {
    const iw = spr.naturalWidth, ih = spr.naturalHeight, H = L * ih / iw, N = Math.max(32, Math.min(110, Math.round(L / 4))), ds = L / N, sw = iw / N;
    let x = L / 2, y = 0, a = 0, my = 0; const pts = [], gap = [];
    for (let k = 0; k <= N; k++) { pts.push(x, y); my += y; const s = k / N, da = bend(s) * ds / L; gap.push(Math.abs(da) * H * .55); a += da; x -= Math.cos(a) * ds; y -= Math.sin(a) * ds; }
    my /= N + 1; // keep the body centred: the head yaws a little as the tail swings, as a real one does
    // the strips go onto their own layer first, so a glow or shadow is cast once by the whole body, not per strip (no seams)
    const m = g.getTransform(), k0 = Math.min(3, Math.hypot(m.a, m.b) || 1), PW = L * 1.3, PH = H * 1.9;
    const oc = tk.ribC || (tk.ribC = document.createElement('canvas')), cw = Math.ceil(PW * k0), ch = Math.ceil(PH * k0);
    if (oc.width < cw || oc.height < ch) { oc.width = Math.max(oc.width, cw); oc.height = Math.max(oc.height, ch); }
    const o = oc.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, cw, ch); o.setTransform(k0, 0, 0, k0, PW / 2 * k0, PH / 2 * k0);
    for (let k = N - 1; k >= 0; k--) { // tail first, so the head lies on top
      const px = pts[2 * k], py = pts[2 * k + 1], qx = pts[2 * k + 2], qy = pts[2 * k + 3];
      o.save(); o.translate((px + qx) / 2, (py + qy) / 2 - my); o.rotate(Math.atan2(py - qy, px - qx));
      const e = .35 + gap[k]; // widen by the gap that opens on the outside of the bend, so nothing shows through
      o.drawImage(spr, iw - (k + 1) * sw, 0, sw, ih, -ds / 2 - e, -H / 2, ds + 2 * e, H); o.restore();
    }
    g.drawImage(oc, 0, 0, cw, ch, -PW / 2, -PH / 2, PW, PH);
  }
  const smooth = (a, b, x) => { const u = cl((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  // the koi: head and shoulders stay rigid, the wave grows down the body into the veil tail
  const koiBend = (t, beat, per, i) => s => beat * 1.5 * smooth(.32, .8, s) * Math.sin(Math.PI * 2 * s * .9 - t / per - i * 1.7);
  // the dragon: a slow wave runs from the neck to the tail; the head stays still and looks where it flies
  const dragBend = (t, i) => s => 2.7 * smooth(.12, .3, s) * Math.sin(Math.PI * 2 * s / .62 - t / 330 - i * 2.1);
  function drawFilm(g, Wc, Hc, F, t) {
    const P = FILM[F.mode], B = BT, img = fimg(ART + P.img + AV), n = F.W.length;
    g.fillStyle = '#0d1b26'; g.fillRect(0, 0, Wc, Hc);
    if (!img) return;
    const iw = img.naturalWidth, ih = img.naturalHeight, c0 = Math.max(Wc / iw, Hc / ih);
    // the beats
    const pushIn = eio(seg(t, 0, 1500)), leap = seg(t, B.leap0, B.leap1), climb = seg(t, B.leap1, B.climb1), over = seg(t, B.climb1, B.over1), hang = seg(t, B.over1, B.change1), drag = seg(t, B.drag0, B.end);
    // where the koi is (image coords), its heading (rad; -PI/2 = nose up), its size, how hard its tail beats
    const struggle = u => u - .02 * Math.sin(u * Math.PI * 6) * Math.sin(u * Math.PI);
    const fxo = -P.fw * .5 * (1 - eout(seg(t, 0, B.leap1)));
    let fy, fa, fs = 1, beat = 1, per = 210;
    const under = t < B.leap0, show = t < B.flashPk + 60;
    if (under) { fy = P.base + .04; fa = -.18 * seg(t, B.leap0 - 400, B.leap0); per = 200; } // under the pool, swimming for the falls
    else if (t < B.climb1) { // one unbroken motion: out of the pool and straight up the falls, fastest at the start, slowing against the current
      const c = seg(t, B.leap0, B.climb1), u = struggle(1 - Math.pow(1 - c, 1.6));
      fy = (P.base + .04) - (P.base + .04 - P.top) * u; fa = -.18 - (Math.PI / 2 - .18) * eout(seg(t, B.leap0, B.leap0 + 450)) + .07 * Math.sin(t / 300) * seg(t, B.leap0 + 400, B.leap0 + 900); beat = 1.35; per = t < B.leap1 ? 115 : 135; }
    else if (t < B.over1) { const u = eout(over); fy = P.top - (P.top - P.gate - .03) * u; fa = -Math.PI / 2 + (Math.PI / 2 - .35) * u; beat = 1.1; per = 150; }
    else { const u = hang; fy = P.gate + .03 - .025 * eout(u); fa = -.35 + .3 * eio(u); fs = 1 + .18 * eio(u); beat = 1.1 + .9 * u; per = 150 - 70 * u; }
    // the camera: push in on the fall, follow the climb, ease back for the dragon
    const z = t < B.leap1 ? P.z0 + (P.z1 - P.z0) * pushIn : t < B.climb1 ? P.z1 + (P.z2 - P.z1) * eio(climb) : t < B.drag0 ? P.z2 + (P.z1 - P.z2) * eio(seg(t, B.climb1, B.drag0)) : P.z1 + (P.z0 - P.z1) * eio(drag);
    const focY = t < B.leap1 ? .55 + (P.base - .06 - .55) * pushIn + (fy + .03 - (.55 + (P.base - .06 - .55) * pushIn)) * eio(seg(t, B.leap0, B.leap1)) : t < B.drag0 ? cl(fy + (t < B.climb1 ? .03 : .06), 0, 1) : P.gate + .14 * (1 - eio(seg(t, B.drag0, B.drag0 + 1500))) + .06;
    const S = c0 * z; let ox = Wc / 2 - P.fx * iw * S, oy = Hc / 2 - focY * ih * S;
    ox = cl(ox, Wc - iw * S, 0); oy = cl(oy, Hc - ih * S, 0);
    // the shake builds while it changes
    const shk = t > B.over1 && t < B.drag0 + 250 ? Math.pow(hang, 2) * (1 - seg(t, B.drag0, B.drag0 + 250)) * Math.min(Wc, Hc) * .011 : 0;
    const sx = shk * (rnd1(Math.floor(t / 33)) - .5) * 2, sy = shk * (rnd1(Math.floor(t / 33) + 7) - .5) * 2;
    const X = u => ox + u * iw * S + sx, Y = u => oy + u * ih * S + sy;
    g.drawImage(img, ox + sx, oy + sy, iw * S, ih * S);
    // the falls move: streaks pour down the column, faded at its edges
    const fx0 = X(P.fx - P.fw / 2), fx1 = X(P.fx + P.fw / 2), fyT = Y(P.top), fyB = Y(P.base), fwPx = fx1 - fx0;
    const lay = tk.fallLay || (tk.fallLay = document.createElement('canvas')); lay.width = Math.max(2, Math.ceil(fwPx)); lay.height = Math.max(2, Math.ceil(fyB - fyT)); const lg = lay.getContext('2d');
    const st = streaks(), sc = fwPx / 256, off = (t * .55 * sc) % (512 * sc);
    for (let yy = -512 * sc + off; yy < lay.height; yy += 512 * sc) lg.drawImage(st, 0, yy, fwPx, 512 * sc);
    lg.globalCompositeOperation = 'destination-in'; const eg = lg.createLinearGradient(0, 0, lay.width, 0); eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(.18, '#000'); eg.addColorStop(.82, '#000'); eg.addColorStop(1, 'rgba(0,0,0,0)'); lg.fillStyle = eg; lg.fillRect(0, 0, lay.width, lay.height); lg.globalCompositeOperation = 'source-over';
    g.save(); g.globalAlpha = .55; g.globalCompositeOperation = 'screen'; g.drawImage(lay, fx0, fyT); g.restore();
    const fishPx = P.fishL * iw * S;
    const drawKoi = (i, alpha) => {
      const spr = fimg(koiSide(F.v, F.W[i])); if (!spr) return null;
      const dx = (i - (n - 1) / 2) * P.fw * .42 + fxo, cx = X(P.fx + dx), cy = Y(fy + (i % 2) * .012);
      g.save(); g.translate(cx, cy); g.rotate(fa); g.scale(fs, fs * (under ? .85 : 1)); g.globalAlpha = alpha;
      if (t > B.over1) { g.shadowColor = 'rgba(255,220,120,' + (.9 * hang) + ')'; g.shadowBlur = 30 * hang; } else if (!under) { g.shadowColor = 'rgba(10,40,60,.35)'; g.shadowBlur = fishPx * .06; }
      ribbon(g, spr, fishPx, koiBend(t, beat, per, i));
      g.shadowBlur = 0;
      if (t > B.over1) { g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { g.globalAlpha = cl(eio(hang) * 1.5 - k * .4, 0, 1); ribbon(g, spr, fishPx, koiBend(t, beat, per, i)); } } // it burns brighter and brighter
      g.restore(); return [cx, cy];
    };
    // foam and mist at the foot of the falls, spray along it (stateless: each particle is a function of time)
    const mist = () => {
      g.save(); g.globalCompositeOperation = 'screen';
      for (let i = 0; i < 46; i++) {
        const life = 1400 + rnd1(i) * 1600, ph = ((t + rnd1(i + 3) * life) % life) / life, a = Math.sin(ph * Math.PI);
        const px = X(P.fx + (rnd1(i + 11) - .5) * P.fw * 1.5 + (rnd1(i + 12) - .5) * .05 * ph), py = Y(P.base - .01 - ph * (.05 + rnd1(i + 9) * .07)), r = (8 + rnd1(i + 4) * 26) * S / c0 * (.6 + ph) * (F.mode === 'ph' ? 1.4 : 1);
        const rg = g.createRadialGradient(px, py, 0, px, py, r); rg.addColorStop(0, 'rgba(255,255,255,' + (.28 * a) + ')'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(px - r, py - r, r * 2, r * 2);
      }
      for (let i = 0; i < 60; i++) {
        const life = 500 + rnd1(i + 50) * 500, ph = ((t + rnd1(i + 51) * life) % life) / life, side = rnd1(i + 52) < .5 ? -1 : 1;
        const px = X(P.fx + side * (P.fw * (.35 + rnd1(i + 53) * .2) + ph * .03)), py = Y(P.top + rnd1(i + 54) * (P.base - P.top) + ph * .04);
        g.fillStyle = 'rgba(235,250,255,' + (.7 * (1 - ph)) + ')'; g.beginPath(); g.arc(px, py, 1 + rnd1(i + 55) * 2.2, 0, 7); g.fill();
      }
      g.restore();
    };
    if (under) { // under the pool before the jump: dim, squashed by the water, a wake on the surface
      F.W.forEach((nm, i) => {
        const c = drawKoi(i, .5); if (!c) return;
        g.save(); g.strokeStyle = 'rgba(235,250,255,.55)'; g.lineWidth = 1.5;
        for (let k = 0; k < 3; k++) { const q = ((t + k * 300) % 900) / 900; g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(c[0] - fishPx * (.2 + q * .5), c[1] - fishPx * .14, fishPx * (.12 + q * .35), fishPx * (.03 + q * .07), 0, 0, 7); g.stroke(); }
        g.restore();
      });
    }
    mist();
    // the light behind the gate, growing through the change
    const glow = t < B.over1 ? seg(t, B.climb1 - 500, B.over1) * .45 : t < B.drag0 ? .45 + .55 * hang : 1 - .6 * seg(t, B.drag0, B.drag0 + 2000);
    if (glow > 0) {
      const gx = X(P.fx), gy = Y(P.gate - .04), R = Math.max(Wc, Hc) * (.25 + .5 * glow);
      g.save(); g.globalCompositeOperation = 'lighter';
      const rg = g.createRadialGradient(gx, gy, 0, gx, gy, R); rg.addColorStop(0, 'rgba(255,236,170,' + (.75 * glow) + ')'); rg.addColorStop(.4, 'rgba(255,200,90,' + (.25 * glow) + ')'); rg.addColorStop(1, 'rgba(255,180,60,0)');
      g.fillStyle = rg; g.fillRect(0, 0, Wc, Hc);
      if (t > B.over1 - 250) { // god rays, turning slowly
        const ra = seg(t, B.over1 - 250, B.change1) * (1 - seg(t, B.drag0 + 900, B.drag0 + 2500));
        g.translate(gx, gy); g.rotate(t / 4000);
        for (let k = 0; k < 14; k++) { g.rotate(Math.PI * 2 / 14); const lg2 = g.createLinearGradient(0, 0, R * 1.6, 0); lg2.addColorStop(0, 'rgba(255,240,190,' + (.32 * ra) + ')'); lg2.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = lg2; g.beginPath(); g.moveTo(0, 0); g.lineTo(R * 1.6, -R * .09); g.lineTo(R * 1.6, R * .09); g.closePath(); g.fill(); }
      }
      g.restore();
    }
    // the koi in the air and on the falls
    if (show && !under) F.W.forEach((nm, i) => {
      const c = drawKoi(i, 1); if (!c) return; const [cx, cy] = c;
      const climbing = t > B.leap1 && t < B.climb1;
      if (climbing || (t > B.leap0 && t < B.leap1 + 150)) for (let k = 0; k < 16; k++) { // water peeling off it
        const life = 420, q = ((t + k * 61) % life) / life, ang = (rnd1(k + i * 30 + Math.floor((t + k * 61) / life) * 7) - .5) * 2.4 + Math.PI / 2;
        const d = q * fishPx * .9, px = cx + Math.cos(ang) * d * .8, py = cy + fishPx * .3 + Math.sin(ang) * d * .5 + q * q * fishPx * .6;
        g.fillStyle = 'rgba(230,248,255,' + (.85 * (1 - q)) + ')'; g.beginPath(); g.arc(px, py, (1.5 + 2 * (1 - q)) * (F.mode === 'ph' ? 1.3 : 1), 0, 7); g.fill();
      }
    });
    // a splash where it leaves the pool, and where it clears the lip
    [[B.leap0 + 60, P.base + .01], [B.climb1 + 40, P.top]].forEach(([at, yy], j) => {
      const q = seg(t, at, at + 900); if (q <= 0 || q >= 1) return;
      for (let k = 0; k < 26; k++) {
        const ang = -Math.PI * (.1 + .8 * rnd1(k + j * 40)), sp = (.4 + rnd1(k + j * 40 + 1) * .9) * fishPx * 1.6;
        const px = X(P.fx) + Math.cos(ang) * sp * q, py = Y(yy) + Math.sin(ang) * sp * q + q * q * fishPx * 1.4;
        g.fillStyle = 'rgba(240,252,255,' + (1 - q) + ')'; g.beginPath(); g.arc(px, py, 2 + 3 * (1 - q), 0, 7); g.fill();
      }
    });
    filmSfx(F, 'a', B.leap0 + 60, t, 'splash', .5); filmSfx(F, 'b', B.climb1 + 40, t, 'splash', .5); filmSfx(F, 'c', B.over1, t, 'gong', .5); filmSfx(F, 'd', B.drag0 + 60, t, 'roar', .6);
    // sparks drawn into the koi while it changes
    if (t > B.over1 && t < B.flashPk + 100) { g.save(); g.globalCompositeOperation = 'lighter'; const cx = X(P.fx), cy = Y(fy);
      for (let k = 0; k < 44; k++) { const life = 600, q = ((t + rnd1(k) * life) % life) / life, ang = rnd1(k + 9) * 7, r = (1 - eio(q)) * Math.max(Wc, Hc) * .42;
        g.fillStyle = 'rgba(255,' + (200 + rnd1(k + 3) * 55 | 0) + ',120,' + q * hang + ')'; g.beginPath(); g.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 1.5 + 2.5 * q, 0, 7); g.fill(); }
      g.restore(); }
    // the dragon: rises out of the flash in an S, then hangs over the gate, its body rippling neck to tail
    const dspr = fimg(ART + 'dragon-side.webp' + AV);
    if (dspr && t > B.drag0) {
      const L00 = Math.min(Wc * (F.mode === 'ph' ? .86 : .62), Hc * 1.6) * (n > 1 ? .72 : 1), grow = eout(seg(t, B.drag0, B.drag0 + 700));
      F.W.slice().reverse().forEach((nm, ri) => { // drawn back to front: the leader (first) last, on top
        const i = n - 1 - ri, L0 = L00 * (i ? .82 : 1), L = L0 * (.35 + .65 * grow);
        const off = n > 1 ? [0, -1, 1][i] : 0, at = tt => { // where it is at time tt: the leader in the middle, high; the others either side, lower
          const k1 = eio(seg(tt, B.drag0 + i * 160, B.drag0 + 2000 + i * 160)), hx = Wc / 2 + off * Wc * (F.mode === 'ph' ? .12 : .2), hy = Hc * (n > 1 && i ? .46 : .3) + Math.abs(off) * Hc * .02, sx0 = X(P.fx), sy0 = Y(P.gate);
          return [sx0 + (hx - sx0) * k1 + Math.sin(k1 * Math.PI * 1.5) * Wc * (F.mode === 'ph' ? .06 : .13) * (1 - k1 * .6),
                  sy0 + (hy - sy0) * k1 - Math.sin(k1 * Math.PI) * Hc * .08 + Math.sin(tt / 700 + i) * Hc * .014];
        };
        const [px, py] = at(t), [qx, qy] = at(t - 120), vx = px - qx, vy = py - qy;
        const pxc = cl(px, Math.min(Wc / 2, L * .5), Math.max(Wc / 2, Wc - L * .5)); // keep it on the screen
        const face = vx < -1.5 && t < B.drag0 + 1500 ? -1 : 1, tilt = cl(Math.atan2(vy, Math.abs(vx) + Wc * .03) * .6, -.35, .35); // pitch with the flight; a hover bob barely tips it
        g.save(); g.translate(pxc, py); g.scale(face, 1); g.rotate(tilt);
        g.globalAlpha = seg(t, B.drag0, B.drag0 + 250);
        g.shadowColor = 'rgba(255,200,80,.75)'; g.shadowBlur = 22;
        ribbon(g, dspr, L, dragBend(t, i));
        g.restore();
        // a trail of embers from its tail
        g.save(); g.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 26; k++) { const life = 900, q = ((t + k * 37) % life) / life, bx = pxc - face * L * .48 - face * q * L * .2 + (rnd1(k) - .5) * 20, by = py + (rnd1(k + 4) - .5) * L * .12 + q * 30;
          g.fillStyle = 'rgba(255,' + (170 + rnd1(k + 2) * 80 | 0) + ',60,' + (.8 * (1 - q) * seg(t, B.drag0, B.drag0 + 250)) + ')'; g.beginPath(); g.arc(bx, by, 1.2 + 2.6 * (1 - q), 0, 7); g.fill(); }
        g.restore();
      });
    }
    // the flash at the moment of change
    const fl = t > B.flash0 && t < B.flash1 ? (t < B.flashPk ? seg(t, B.flash0, B.flashPk) : 1 - seg(t, B.flashPk, B.flash1)) : 0;
    if (fl > 0) { g.fillStyle = 'rgba(255,250,230,' + fl + ')'; g.fillRect(0, 0, Wc, Hc); }
    // a cinema frame: letterbox bars and a vignette
    const bar = eio(seg(t, 0, 500)) * (1 - eio(seg(t, B.end - 600, B.end))) * Hc * (F.mode === 'ph' ? .06 : .085);
    const vg = g.createRadialGradient(Wc / 2, Hc / 2, Math.min(Wc, Hc) * .35, Wc / 2, Hc / 2, Math.max(Wc, Hc) * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = vg; g.fillRect(0, 0, Wc, Hc);
    g.fillStyle = '#000'; g.fillRect(0, 0, Wc, bar); g.fillRect(0, Hc - bar, Wc, bar);
    // fade in from black (quickly: something is already moving), fade out to the scores
    const fade = (F.mode === 'tv' ? 0 : 1 - seg(t, 0, 350)) + seg(t, B.end - 450, B.end); // the big screen fades in from the zoom instead
    if (fade > 0) { g.fillStyle = 'rgba(8,12,18,' + Math.min(1, fade) + ')'; g.fillRect(0, 0, Wc, Hc); }
  }
  function cutDone(key, len, rr) {
    const left = len - born(key); if (left <= 0) return true;
    if (!tk['cd' + key]) { tk['cd' + key] = 1; setTimeout(() => { if (rr) rr(); }, left + 40); }
    return false;
  }
  function tvHTML(v) {
    if (v.players && v.players.some(p => (p.chips || 0) / (v.target || 30) > .5)) preloadFilm('tv', v);
    if (v.phase === 'over' && v.why !== 'host' && !cutDone('cut' + v.game + 'tv', CUT + ZOOM, () => tk.tvRender && tk.tvRender())) return cutTV(v);
    if (v.phase === 'over') return '<main class="tk-tv over">' + bg() + endHTML(v, true) + '</main>';
    const st = v.stage, A = K();
    let mid = '';
    const clock = label => v.ms != null ? A.tbar((v.receivedAt || Date.now()) + v.ms, v.total, label) : '';
    if (st === 'tell') mid = '<div class="tk-tvtell"><img class="tk-bakebig" src="' + ART + 'ba-ke.webp' + AV + '" alt="" onerror="this.remove()"><h2>Vòng ' + v.round + '</h2><p><b>' + esc(v.teller) + '</b> là Bà kể, đang chọn tranh…</p>' + clock('Hết giờ: lượt kể sang người sau') + '</div>';
    else if (st === 'pick') {
      const down = v.players.reduce((a, p) => a + (p.teller ? 1 : Math.min(p.picked, v.perPlayer)), 0);
      const n = 1 + (v.players.length - 1) * v.perPlayer;
      mid = clueBox(v, true) + grid(Array.from({ length: n }, (_, i) => i < down ? '<span class="tk-slot">' + back('d' + i, 'animation:tkDeal .45s ' + (-born('d' + v.round + ':' + i)) + 'ms cubic-bezier(.2,1.4,.5,1) both') + '</span>' : '<span class="tk-slot empty"><span class="tk-card"></span></span>').join(''), n, true) + waiters(v, 'picked') + clock('Hết giờ: máy góp hộ người chậm');
    } else if (st === 'vote' && (v.receivedAt || Date.now()) - (v.revealMs || 0) > Date.now()) { // the lead before the turning: every painting face down, the last one landing
      const n = v.table.length, wait = (v.receivedAt || Date.now()) - (v.revealMs || 0) - Date.now();
      if (!tk['lead' + v.round]) { tk['lead' + v.round] = 1; setTimeout(() => { tk.tvRender && tk.tvRender(); tk.render && tk.render(); }, wait + 30); }
      mid = clueBox(v, true) + grid(Array.from({ length: n }, (_, i) => '<span class="tk-slot">' + back('d' + i, 'animation:tkDeal .45s ' + (-born('d' + v.round + ':' + i)) + 'ms cubic-bezier(.2,1.4,.5,1) both') + '</span>').join(''), n, true) + waiters(Object.assign({}, v, { players: v.players.map(p => Object.assign({}, p, { picked: v.perPlayer })) }), 'picked') + clock('Hết giờ: máy bầu hộ người chậm');
    } else if (st === 'vote') mid = clueBox(v, true) + tableGrid(Object.assign({}, v, { mine: [], isTeller: true }), true) + waiters(v, 'voted') + clock('Hết giờ: máy bầu hộ người chậm');
    else if (st === 'result') mid = clueBox(v, true) + resultHTML(v, null, true) + (v.nextMs != null ? A.tbar((v.receivedAt || Date.now()) + v.nextMs, v.total || 45000, v.final ? gateLine(v) : 'Vòng sau tự bắt đầu sau') : '');
    return '<main class="tk-tv st-' + st + '">' + bg() + river(v) + '<div class="tk-mid">' + mid + '</div></main>';
  }
  const bg = () => '<div class="tk-bg"><img src="' + ART + 'river.webp' + AV + '" alt="" onerror="this.remove()"></div>';

  /* ---------- the end: the first carp leaps the Dragon Gate ---------- */
  function endHTML(v, tvMode) {
    const ranked = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99)), W = crossers(v);
    const mine = v.players.find(p => p.name === v.me), iWon = W.indexOf(v.me) >= 0;
    const names = W.map(n => n === v.me ? 'Bạn' : esc(n)).sort((a, b) => (b === 'Bạn') - (a === 'Bạn'));
    const title = (names.length > 1 ? names.slice(0, -1).join(', ') + ' và ' + names[names.length - 1] + ' cùng' : names[0]) + ' hoá rồng!';
    const meLine = !tvMode && mine && !iWon ? '<p class="tk-mine">Bạn về thứ ' + mine.place + ' · ' + mine.chips + ' điểm</p>' : '';
    const MED = ['🥇', '🥈', '🥉'];
    return '<div class="tk-end' + (tvMode ? ' tv' : '') + '" style="--ago:-' + born('end' + v.game + (tvMode ? 'tv' : '')) + 'ms"><div class="tk-rays"></div><div class="tk-endl">' +
      '<img class="tk-dragon" src="' + ART + 'dragon.webp' + AV + '" alt="" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'tk-dragon emo\',textContent:\'🐉\'}))">' +
      '<h2 class="tk-stamp">' + title + '</h2><p class="tk-endsub">' + (v.why === 'host' ? 'Ván kết thúc sớm' : 'Cá chép đã vượt Long Môn') + '</p>' + meLine +
      '<ol class="tk-final">' + ranked.map((p, i) => '<li class="' + (p.name === v.me ? 'me' : '') + (p.place === 1 ? ' first' : '') + '" style="--i:' + i + '"><span>' + (MED[p.place - 1] || p.place) + '</span>' + carp(v, p.name) + '<b>' + esc(p.name) + '</b><em>' + p.chips + '</em></li>').join('') + '</ol>' + (tvMode ? '' : '<div class="tk-endback">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div>') + '</div>' +
      (v.history && v.history.length ? '<div class="tk-endr' + (tvMode && v.history.length > 3 ? ' roll" style="--roll:' + v.history.length * 4 + 's' : '') + '"><h3 class="tk-galh">Những câu chuyện của ván này</h3>' + gallery(v) + '</div>' : '') + '</div>';
  }

  /* ---------- sounds and moments ---------- */
  function events(evs, v, ctx, first, tvMode) {
    if (first) return;
    const A = K(), CT = C(), me = v.me, quiet = !tvMode && v.tvs;
    evs.forEach(e => {
      if (e.type === 'round') {
        if (!quiet) A.sfx('turn', 0.6);
        if (e.teller === me && !tvMode) { A.sfx('yourturn', 0.8); ctx && ctx.buzz && ctx.buzz([60, 40, 60]); }
      } else if (e.type === 'tell') { if (!quiet || e.who === me) { A.sfx('flick', 0.7); setTimeout(() => A.sfx('snap', 0.6), 120); } if (!tvMode && e.who !== me && ctx && ctx.buzz) ctx.buzz([40]); }
      else if (e.type === 'picked') { if (tvMode || e.who === me) A.sfx('snap', 0.55); else if (!quiet) A.sfx('tick', 0.6); }
      else if (e.type === 'skip') { if (!quiet || e.who === me) A.sfx('skip', 0.6); if (tvMode || e.who !== me) A.toast('⏰ ' + esc(e.who) + ' hết giờ: lượt kể chuyển sang người sau'); }
      else if (e.type === 'reshuffle') { if (!quiet) A.sfx('shuffle', 0.6); }
      else if (e.type === 'reveal') { // the gong, then each card turns over
        const lead = Math.max(0, -(v.revealMs || 0)); // the last painting lands first
        if (!quiet) { setTimeout(() => A.sfx('shuffle', 0.6), lead); setTimeout(() => A.sfx('gong', 0.5), lead + 350); }
        if (!quiet) for (let i = 0; i < e.n; i++) setTimeout(() => A.sfx('flip', 0.55), lead + 500 + i * (v.revealEach || 600));
        if (!tvMode && ctx && ctx.buzz) ctx.buzz([40]);
      } else if (e.type === 'voted') { if (tvMode || e.who === me) A.sfx('chip', 0.5); else if (!quiet) A.sfx('tick', 0.6); }
      else if (e.type === 'score') {
        const n = (v.result && v.result.cards || []).reduce((a, x) => a + x.votes.length, 0);
        if (!quiet) for (let i = 0; i < n; i++) setTimeout(() => A.sfx('chip', 0.45), 300 + i * 160);
        const at = 500 + n * 160;
        const mine = e.teller === me, gain = e.gain && me ? e.gain[me] : 0;
        setTimeout(() => {
          if (e.kind === 'some') { // the storyteller's perfect round: the big moment of the game
            // the usual Dixit outcome: a medium moment for the room, the big one only on the storyteller's own phone
            if (!quiet || mine) A.sfx('win', mine ? 0.9 : 0.5);
            if (mine) CT && CT.confetti(70); else if (tvMode) CT && CT.confetti(24);
          } else { // too obvious or too obscure: the storyteller gets the grey rain
            if (!quiet || mine) A.sfx('skip', 0.7);
            if (mine) CT && CT.shake(1, true);
          }
          if (!quiet) setTimeout(() => A.sfx('splash', 0.6), 700);
          if (!tvMode && gain && ctx && ctx.buzz) ctx.buzz([50]);
        }, at);
      } else if (e.type === 'gameover') { // the room's moment lives on the TV; a phone with a TV watching only celebrates its own win
        const won = (e.winners || [e.winner]).indexOf(me) >= 0;
        const d0 = tvMode ? 4300 : 3300; // the dragon appears in the cutscene
        if (tvMode || !quiet || won) { A.sfx('splash', 0.5); setTimeout(() => A.sfx('rocket', 0.3), d0 - 900); setTimeout(() => { A.sfx('roar', 0.9); CT && CT.shake(2, false); }, d0); setTimeout(() => A.sfx('win', 0.9), d0 + 900); }
        if (tvMode || won || !quiet) setTimeout(() => { CT && CT.confetti(won || tvMode ? 140 : 40); }, d0 + 300);
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'tk-guide') { tk.guide = !tk.guide; ctx.render(); return; }
    if (a === 'tk-board') { tk.board = !tk.board; tk.endAsk = 0; ctx.render(); return; }
    if (a === 'tk-endgame') { if (!tk.endAsk) { tk.endAsk = 1; ctx.render(); setTimeout(() => { tk.endAsk = 0; ctx.render(); }, 4000); } else { tk.board = false; ctx.send({ type: 'endgame' }); } return; }
    if (a === 'tk-ready') { ctx.send({ type: 'ready' }); return; }
    if (a === 'tk-zoom') { tk.zoom = el.dataset.c; K().sfx('flip', 0.4); ctx.render(); return; }
    if (a === 'tk-unzoom') { tk.zoom = null; ctx.render(); return; }
    if (a === 'tk-zdot') { const L = zLimits(), d = +el.dataset.i - L.i; if (Math.abs(d) === 1) zStep(d); else if (d && L.l[+el.dataset.i]) { tk.zoom = L.l[+el.dataset.i]; tk.zp = 0; K().sfx('flip', 0.35); ctx.render(); } return; }
    if (a === 'tk-znop') return;
    if (!v) return;
    if (a === 'tk-pick' || a === 'tk-look') { // tap to choose; tap the chosen one again to see it big
      const c = el.dataset.c;
      if (tk.sel === c) { tk.zoom = c; ctx.render(); return; }
      tk.sel = c; K().sfx('flip', 0.5); ctx.render(); return;
    }
    if (a === 'tk-tell' && tk.sel && v.isTeller) { const inp = document.getElementById('tk-clue'); if (inp) tk.clue = inp.value; ctx.send({ type: 'tell', card: tk.sel, clue: tk.clue }); tk.sel = null; return; }
    if (a === 'tk-give' && tk.sel) { const c = tk.sel; tk.sel = null; ctx.send({ type: 'pick', card: c }); return; }
    if (a === 'tk-unpick') { K().sfx('flip', 0.4); ctx.send({ type: 'unpick', card: el.dataset.c }); return; }
    if (a === 'tk-zpick') { tk.sel = tk.zoom; tk.zoom = null; ctx.render(); return; }
    if (a === 'tk-zgive') { const c = tk.zoom; tk.zoom = null; tk.sel = null; ctx.send({ type: 'pick', card: c }); return; }
    const ownVote = c => { if ((v.mine || []).indexOf(c) < 0) return false; K().sfx('skip', 0.5); K().toast('Không bầu tranh của mình được'); return true; };
    if (a === 'tk-zvote') { if (ownVote(tk.zoom)) return; const c = tk.zoom; tk.zoom = null; tk.voteSel = null; K().sfx('chip', 0.7); ctx.send({ type: 'vote', card: c }); return; }
    if (a === 'tk-vote') { const c = el.dataset.c; if (tk.voteSel === c) { tk.zoom = c; ctx.render(); return; } tk.voteSel = c; K().sfx('flip', 0.5); ctx.render(); return; }
    if (a === 'tk-cast' && tk.voteSel) { if (ownVote(tk.voteSel)) return; const c = tk.voteSel; tk.voteSel = null; K().sfx('chip', 0.7); ctx.send({ type: 'vote', card: c }); }
  }
  /* swipe between paintings in the big view: a strip of the real paintings. tk.zp is how far it has slid (-1 = the next
     painting is in the middle). Every painting's pose comes from its distance to the middle, so a drag slides them all at
     once; letting go glides on (with the finger's speed) and only then does the zoomed painting change. Down puts it away. */
  function zPose(o) {
    const a = Math.abs(o), sg = o < 0 ? -1 : 1, m = Math.min(a, 1), x = Math.max(0, a - 1);
    const tx = sg * (m * 70 + x * 50), ty = 10 * Math.pow(m, 1.5) + x * 3, rot = sg * (m * 9 + x * 6), sc = 1 - 0.16 * m;
    return 'transform:translate(' + tx.toFixed(2) + '%,' + ty.toFixed(2) + '%) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ');' +
      'filter:brightness(' + (1 - 0.5 * m).toFixed(3) + ');opacity:' + (a > 1 ? Math.max(0, 2 - a) : 1).toFixed(3) + ';z-index:' + Math.round(100 - a * 20);
  }
  function zLayout(p) { tk.zp = p; document.querySelectorAll('.tk-zs').forEach(el => { el.style.cssText = zPose(+el.dataset.k + p); }); }
  function zLimits() { const l = tk.lastV ? zoomList(tk.lastV) : [], i = l.indexOf(tk.zoom); return { l, i, min: i < l.length - 1 ? -1 : 0, max: i > 0 ? 1 : 0 }; }
  let zAnim = null, zDrag = null;
  function zGlide(to, ms, done) {
    if (zAnim) cancelAnimationFrame(zAnim.raf);
    const from = tk.zp || 0, t0 = performance.now(), A = zAnim = { raf: 0 };
    const f = t => { if (zAnim !== A) return; const k = Math.min(1, (t - t0) / ms); zLayout(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) A.raf = requestAnimationFrame(f); else { zAnim = null; done && done(); } };
    A.raf = requestAnimationFrame(f);
  }
  function zSettle(target) {
    const L = zLimits(); target = Math.max(L.min, Math.min(L.max, target));
    zGlide(target, Math.max(160, Math.min(340, Math.abs(target - (tk.zp || 0)) * 340)), () => {
      if (target && tk.zoom) { const n = L.l[L.i - target]; if (n) { tk.zoom = n; K().sfx('flip', 0.35); } }
      tk.zp = 0; tk.render && tk.render();
    });
  }
  function zStep(d) { const L = zLimits(); if (L.l[L.i + d]) zSettle(-d); else zGlide(-d * .12, 120, () => zGlide(0, 200)); }
  tk.zBusy = () => !!(zAnim || (zDrag && zDrag.axis)); // a re-render must not rebuild the strip under a moving finger
  document.addEventListener('pointerdown', e => {
    const st = e.target.closest && e.target.closest('.tk-zstage'); if (!st || !tk.zoom) return;
    if (zAnim) { cancelAnimationFrame(zAnim.raf); zAnim = null; }
    const slot = e.target.closest('.tk-zs');
    zDrag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, p0: tk.zp || 0, axis: null, step: st.offsetWidth * .7, slot: slot ? +slot.dataset.k : null, v: 0, lx: e.clientX, lt: performance.now() };
  });
  document.addEventListener('pointermove', e => {
    const d = zDrag; if (!d || e.pointerId !== d.id) return;
    d.dx = e.clientX - d.x0; d.dy = e.clientY - d.y0;
    if (!d.axis && Math.hypot(d.dx, d.dy) > 8) d.axis = d.dy > Math.abs(d.dx) ? 'y' : 'x';
    const t = performance.now(); if (t > d.lt) { d.v = .7 * d.v + .3 * (e.clientX - d.lx) / (t - d.lt); d.lx = e.clientX; d.lt = t; }
    if (d.axis === 'x') { const L = zLimits(); let p = d.p0 + d.dx / d.step; if (p > L.max) p = L.max + (p - L.max) * .25; else if (p < L.min) p = L.min + (p - L.min) * .25; zLayout(p); }
    else if (d.axis === 'y') { const c = document.querySelector('.tk-zs[data-k="0"]'); if (c) c.style.transform = 'translateY(' + Math.max(0, d.dy) + 'px) scale(' + Math.max(.6, 1 - Math.max(0, d.dy) / 900) + ')'; }
  });
  function zDrop(e) {
    const d = zDrag; if (!d || e.pointerId !== d.id) return; zDrag = null;
    if (d.axis === 'y') { if (d.dy > 70) { tk.zoom = null; tk.zp = 0; tk.render && tk.render(); return; } zLayout(tk.zp || 0); return; }
    if (d.axis === 'x') { zSettle(Math.round(Math.max(-1, Math.min(1, (tk.zp || 0) + d.v * 180 / d.step)))); return; }
    if (d.slot) zSettle(-Math.sign(d.slot)); // a tap on a neighbour: slide to it
  }
  document.addEventListener('pointerup', zDrop);
  document.addEventListener('pointercancel', zDrop);
  // the clue box keeps what you type (re-renders rebuild the input)
  document.addEventListener('input', e => { if (e.target && e.target.id === 'tk-clue') tk.clue = e.target.value; });

  window.TranhKeUI = {
    phone, tvHTML, onAct, phoneModal, _fish: () => tk.fish,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rr) => { if (rr) tk.tvRender = rr; const L0 = tk.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); tk.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML: (v, attr) => { const o = v.tkOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o); return '<div class="pk-opts">' + R('target', 'Long Môn', [[10, '10 điểm'], [20, '20 điểm'], [30, '30 điểm']]) + R('tellSec', 'Giờ kể', [[60, '60s'], [90, '90s'], [120, '120s']]) + R('pickSec', 'Giờ góp', [[45, '45s'], [60, '60s'], [90, '90s']]) + R('voteSec', 'Giờ bầu', [[30, '30s'], [45, '45s'], [60, '60s']]) + '</div>'; },
    rulesHTML: rules
  };
})();
