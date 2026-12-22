/* Cướp Quà: the phone and the big screen. Vietnamese here, English in i18n/cuopqua.js.
   wrap: write one hint. turn: tap a box or somebody's present, then the big button. show: whose present it is. End: who takes whose. */
(function () {
  'use strict';
  const K = () => window.Arena, C = () => window.CardTable;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const gq = { guide: false, hint: '', key: '', sel: null, selKey: '', focus: null, seen: 0 };
  const COL = ['#e2574c', '#2f9e77', '#e0a02f', '#4a7fd6', '#b65bc4', '#e07a3f', '#3aa6b9', '#d6568f'];
  const end = v => (v.receivedAt || Date.now()) + (v.ms || 0);
  const box = (i, open) => '<svg class="gq-box" viewBox="0 0 64 64" aria-hidden="true" style="--c:' + COL[i % COL.length] + '">' +
    '<g class="gq-lid"' + (open ? ' transform="rotate(-16 10 26) translate(-2 -9)"' : '') + '><path d="M32 18c-5-13-19-11-15-3 2 4 9 4 15 3zm0 0c5-13 19-11 15-3-2 4-9 4-15 3z" fill="#ffe3a1" stroke="#7a3b12" stroke-width="2"/><rect x="6" y="18" width="52" height="12" rx="3" fill="var(--c)" stroke="#2a0d0d" stroke-width="2"/><rect x="27" y="18" width="10" height="12" fill="#ffe3a1"/></g>' +
    '<rect x="10" y="30" width="44" height="28" rx="3" fill="var(--c)" stroke="#2a0d0d" stroke-width="2"/><rect x="27" y="31" width="10" height="26" fill="#ffe3a1"/></svg>';
  const raw = s => '<span data-raw>' + esc(s) + '</span>';
  const hint = g => g.hint ? '<q data-raw>' + esc(g.hint) + '</q>' : '<q class="none">Quà bí ẩn</q>';
  const NO = { own: 'Quà của bạn', locked: 'Đã khóa', back: 'Vừa bị cướp', swap: 'Đổi chéo', stuck: 'Không được', have: 'Đang giữ' };

  function faces(v, ok) {
    return '<div class="gq-faces">' + v.players.filter(p => !p.gone).map(p => '<span class="gq-face' + (ok(p) ? ' ok' : '') + '">' + K().av(p.name, 'md') + '<b data-raw>' + esc(p.name) + '</b></span>').join('') + '</div>';
  }
  function grid(v, tv) {
    const mine = !tv && v.stage === 'turn' && v.turn === v.me;
    return '<div class="gq-grid n' + (v.gifts.length > 9 ? 'x' : '') + '">' + v.gifts.map(g => {
      const no = mine && g.no, on = mine && gq.sel === g.i, hot = v.stage === 'show' && v.last && v.last.i === g.i;
      const tag = mine && !no ? 'button' : 'div';
      return '<' + tag + ' class="gq-gift' + (g.holder ? ' open' : '') + (no ? ' no' : '') + (on ? ' on' : '') + (hot ? ' hot' : '') + (g.holder && g.holder === v.me && !tv ? ' me' : '') + '"' + (tag === 'button' ? ' data-act="gq-sel" data-i="' + g.i + '"' : '') + '>' +
        '<i class="gq-no">' + (g.i + 1) + '</i>' + (g.locked ? '<i class="gq-lock" title="Không cướp được nữa">🔒</i>' : '') + box(g.i, !!g.holder) + hint(g) +
        (g.holder ? '<span class="gq-by"><small>Quà của</small> ' + raw(g.by) + '</span><span class="gq-hold">' + K().av(g.holder, 'sm') + '<b data-raw>' + esc(g.holder) + '</b></span>'
          : no ? '<small class="gq-why">' + NO[no] + '</small>' : g.own && !tv ? '<small class="gq-why">Quà của bạn</small>' : '') + '</' + tag + '>';
    }).join('') + '</div>';
  }
  function order(v) {
    return '<div class="gq-order">' + v.order.map(n => { const p = v.players.find(x => x.name === n) || {}; return '<span class="' + (v.turn === n ? 'now' : '') + (p.gift != null ? ' done' : '') + '">' + K().av(n, 'sm') + '</span>'; }).join('') + '</div>';
  }
  function show(v) {
    const l = v.last, me = v.me, g = v.gifts[l.i];
    if (l.kind === 'steal') return '<div class="gq-show steal" data-key="s' + l.i + l.who + '"><div class="gq-pair">' + K().av(l.from, 'lg') + '<em>🦝</em>' + K().av(l.who, 'lg') + '</div><h2>' + (l.from === me ? '<b data-raw>' + esc(l.who) + '</b> <span>cướp quà của bạn!</span>' : '<b data-raw>' + esc(l.who) + '</b> <span>cướp quà của</span> <b data-raw>' + esc(l.from) + '</b>') + '</h2>' + hint(g) + '</div>';
    return '<div class="gq-show" data-key="o' + l.i + l.who + '">' + box(l.i, true) + '<h2><b data-raw>' + esc(l.who) + '</b> <span>' + (l.by === me ? 'mở trúng quà của bạn!' : 'mở được quà của') + '</span>' + (l.by === me ? '' : ' <b class="by" data-raw>' + esc(l.by) + '</b>') + '</h2>' + hint(g) + '</div>';
  }
  function endHTML(v, tv) {
    const me = !tv && v.gifts.find(g => g.holder && g.holder === v.me);
    if (!v.gifts.some(g => g.holder)) return '<div class="gq-end"><h2>Không đủ người để đổi quà</h2></div>';
    const to = !tv && v.gifts.find(g => g.by === v.me);
    return '<div class="gq-end">' + (me ? '<div class="gq-mine">' + box(me.i, true) + '<small>Bạn nhận quà của</small><h2 data-raw>' + esc(me.by) + '</h2>' + hint(me) + (to ? '<p><span>Quà của bạn về tay</span> <b data-raw>' + esc(to.holder) + '</b></p>' : '') + '</div>' : '<h2>🎁 Mở quà thôi!</h2>') +
      '<ul class="gq-list">' + v.players.filter(p => p.gift != null).map(p => { const g = v.gifts[p.gift]; return '<li' + (p.name === v.me ? ' class="me"' : '') + '>' + K().av(p.name, 'sm') + '<b data-raw>' + esc(p.name) + '</b><em>nhận quà của</em>' + K().av(g.by, 'sm') + '<b data-raw>' + esc(g.by) + '</b></li>'; }).join('') + '</ul></div>';
  }

  function wrapHTML(v) {
    const ready = faces(v, p => p.ready);
    if (v.myHint != null) return '<div class="gq-wrap">' + box(0) + '<h2>Gói xong!</h2>' + (v.myHint ? '<q data-raw>' + esc(v.myHint) + '</q>' : '') + ready + '</div>';
    if (!v.inGame) return '<div class="gq-wrap"><h2>Mọi người đang gói quà…</h2>' + ready + '</div>';
    return '<div class="gq-wrap">' + box(0) + '<h2>Bạn mang quà gì?</h2><p>Gợi ý một câu. Đừng để lộ nha!</p>' +
      '<div class="gq-in"><input id="gq-hint" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="Ví dụ: Nhỏ mà có võ" value="' + esc(gq.hint) + '"><button class="btn ghost" data-act="gq-dice" aria-label="Gợi ý khác">🎲</button></div>' + ready + '</div>';
  }
  function actions(v) {
    const A = K(), clock = v.ms != null && v.msTotal ? A.ring(end(v), v.msTotal) : '';
    const wait = t => '<div class="pk-turn">' + (v.stage !== 'show' && v.ms != null ? A.tbar(end(v), v.msTotal, '') : '') + '<div class="pk-btns cols1"><div class="pk-wait-row">' + t + '</div></div></div>';
    const btn = (act, t, off) => '<div class="pk-turn"><div class="pk-btns cols1"><button class="btn timed" data-act="' + act + '"' + (off ? ' disabled' : '') + '>' + clock + '<span>' + t + '</span></button></div></div>';
    if (v.stage === 'wrap') return v.inGame && v.myHint == null ? btn('gq-hint', '🎁 Gói xong') : wait('Đợi mọi người gói quà');
    if (v.stage === 'turn' && v.turn === v.me) {
      const g = gq.sel != null && v.gifts[gq.sel];
      return btn('gq-take', !g ? 'Chọn một món' : g.holder ? '🦝 Cướp món này' : '🎁 Mở hộp này', !g);
    }
    if (v.stage === 'turn') return wait('<span class="gq-w">' + A.av(v.turn, 'sm') + '<b data-raw>' + esc(v.turn) + '</b> <span>đang chọn</span></span>');
    return wait('…');
  }
  function phone(v, ctx) {
    const k = v.game + ':' + (v.stage === 'turn' ? v.turn + v.gifts.map(g => g.holder || '-').join() : v.stage);
    if (gq.selKey !== k) { gq.selKey = k; gq.sel = null; }
    if (gq.key !== v.game) { gq.key = v.game; gq.hint = ''; }
    const ae = document.activeElement; if (ae && ae.id === 'gq-hint') { gq.focus = [ae.selectionStart, ae.selectionEnd]; setTimeout(refocus, 0); } else gq.focus = null;
    if (v.phase === 'over') return '<section class="pk-ph gq over">' + endHTML(v) + '<div class="pk-act"><div class="pk-turn">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Về phòng chờ') + '</div></div></section>';
    const mine = v.stage === 'turn' && v.turn === v.me, robbed = mine && v.robbed != null;
    const body = v.stage === 'wrap' ? wrapHTML(v) : order(v) + (v.stage === 'show' ? show(v) : (mine ? '<h2 class="gq-h">' + (robbed ? 'Bị cướp rồi! Chọn món khác' : 'Tới lượt bạn!') + '</h2>' : '') + grid(v));
    return '<section class="pk-ph gq st-' + v.stage + '"><div class="gq-top"><button class="pk-guide-btn" data-act="gq-guide">Luật</button></div><div class="gq-body">' + body + '</div><div class="pk-act">' + actions(v) + '</div></section>';
  }
  function refocus() { const el = document.getElementById('gq-hint'); if (el && gq.focus) { el.focus(); try { el.setSelectionRange(gq.focus[0], gq.focus[1]); } catch (e) { /* */ } } }
  const rules = () => '<div class="pk-rules gq-rules"><p><b>Mỗi người mang một món quà thật</b>, viết một câu gợi ý.</p><p><b>Tới lượt:</b> mở một hộp bí ẩn, hoặc cướp món người khác đã mở. Ai bị cướp thì chọn lại.</p>' +
    '<p><b>Hết ván</b> ai cũng có đúng một món, không ai nhận quà của mình, không có hai người đổi chéo quà cho nhau.</p></div>';
  const phoneModal = () => gq.guide ? '<div class="modal-bg" data-act="gq-guide"><div class="modal"><h3>🎁 Cướp Quà</h3>' + rules() + '<button class="btn ghost" data-act="gq-guide">Đóng</button></div></div>' : '';
  function lobbyOptsHTML(v, attr) {
    const o = v.gqOpts || {}, R = (k, l, list) => C().optsRow(v, attr, k, l, list, o);
    return '<div class="pk-opts">' + R('steals', 'Cướp mỗi món', [[0, 'Không'], [1, '1 lần'], [2, '2 lần']]) + R('turnSec', 'Mỗi lượt', [[30, '30s'], [45, '45s'], [60, '60s']]) +
      R('wrapSec', 'Gói quà', [[60, '60s'], [90, '90s'], [180, '3 phút']]) + '<p class="gq-note">Quà thật thì đừng thêm bot: bot không mang quà.</p></div>';
  }
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="gq-tv over">' + endHTML(v, true) + '</main>';
    const clock = '<div class="gq-tclock">' + (v.stage !== 'show' && v.ms != null ? K().tbar(end(v), v.msTotal, '') : '') + '</div>';
    if (v.stage === 'wrap') return '<main class="gq-tv">' + clock + '<div class="gq-wrap">' + box(0) + '<h2>Mọi người đang gói quà…</h2>' + faces(v, p => p.ready) + '</div></main>';
    return '<main class="gq-tv">' + clock + order(v) + (v.stage === 'show' ? show(v) : '<h2 class="gq-h">' + K().av(v.turn, 'md') + ' <b data-raw>' + esc(v.turn) + '</b> <span>đang chọn</span></h2>' + grid(v, true)) + '</main>';
  }
  function events(evs, v, first, tv) {
    if (first) return;
    const A = K();
    evs.forEach(e => {
      if (e.type === 'wrapped') A.sfx('flick', 0.4);
      else if (e.type === 'deal') A.sfx('shuffle', 0.6);
      else if (e.type === 'open') A.sfx('give', 0.9);
      else if (e.type === 'steal') { A.sfx('steal', 0.9); if (!tv && e.from === v.me && navigator.vibrate) navigator.vibrate([120, 60, 120]); }
      else if (e.type === 'turn' && !tv && e.who === v.me && navigator.vibrate) navigator.vibrate(60);
      else if (e.type === 'gameover') { A.sfx('win', 0.9); if (C().confetti) C().confetti(80); }
    });
  }
  function sendHint(ctx) { const el = document.getElementById('gq-hint'); ctx.send({ type: 'hint', text: (el ? el.value : gq.hint).trim() }); if (el) el.blur(); K().sfx('snap', 0.6); }
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'gq-guide') { gq.guide = !gq.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'gq-dice') { const H = window.CuopQua.HINTS.filter(h => h !== gq.hint); const h = H[Math.floor(Math.random() * H.length)]; gq.hint = window.I18N ? window.I18N.t(h) : h; const i = document.getElementById('gq-hint'); if (i) i.value = gq.hint; K().sfx('tick', 0.4); ctx.render(); return; }
    if (a === 'gq-hint') { sendHint(ctx); return; }
    if (a === 'gq-sel') { gq.sel = +el.dataset.i; K().sfx('tick', 0.4); ctx.render(); return; }
    if (a === 'gq-take' && gq.sel != null) { ctx.send({ type: 'take', i: gq.sel }); }
  }
  document.addEventListener('input', e => { if (e.target && e.target.id === 'gq-hint') gq.hint = e.target.value; });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'gq-hint') { e.preventDefault(); const b = document.querySelector('[data-act=gq-hint]'); if (b) b.click(); } });
  window.CuopQuaUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => events(evs, v, first, false),
    tvEvents: (evs, v, first) => { const L = gq.seen || 0; events(evs.filter(e => e.seq > L), v, first, true); gq.seen = evs.length ? evs[evs.length - 1].seq : L; }
  };
})();
