/* Bubble Arena chat: one module for every game (docs/CHAT.md).
   Phones: a slim 💬 button docked at the left end of the button row (or a corner chip when there is no row) opens a
   Messenger-style screen over the table. Text, plus dictation: hold the mic and speak (Web Speech API, vi-VN), the words
   land in the box live, release to send. The TV only shows small toasts. The server relays and keeps a short in-memory
   history (no audio, nothing stored, never part of the game state).
   app.js wires it: Chat.player({...}) once, Chat.onMsg(m) for every message, Chat.update(view, mod, gameId) after each
   render; the TV calls Chat.onTV(m). A game's UI module may export chatTheme (see THEME_KEYS). */
(function () {
  'use strict';
  const A = () => window.Arena || {};
  const esc = s => (A().esc ? A().esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const av = (n, c) => (A().av ? A().av(n, c) : '<span class="av ' + (c || '') + '">' + esc(String(n || '?').charAt(0)) + '</span>');
  const MAX = 300, DICT_MAX_MS = 30000;
  const XSVG = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const BUBBLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2c-5 0-9 3.5-9 7.9 0 2.5 1.3 4.7 3.3 6.1l-.7 3.4 3.8-2.1c.8.2 1.7.3 2.6.3 5 0 9-3.5 9-7.8S17 3.2 12 3.2z" fill="currentColor"/><circle cx="8" cy="11.2" r="1.3" fill="var(--ch-fab-dot,#2b0a0f)"/><circle cx="12" cy="11.2" r="1.3" fill="var(--ch-fab-dot,#2b0a0f)"/><circle cx="16" cy="11.2" r="1.3" fill="var(--ch-fab-dot,#2b0a0f)"/></svg>';
  const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  const SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.4 20.4 21 12 3.4 3.6 3.3 10l12.2 2-12.2 2z" fill="currentColor"/></svg>';

  /* ---- looks ----
     A game's UI module may export chatTheme = { bg, accent, mine, mineInk, theirs, theirsInk, overlay }:
       bg: a picture behind the messages (url, drawn under the overlay); accent: the fab, the send button, names;
       mine / theirs: bubble fill; *Ink: their text colour; overlay: a CSS colour or gradient laid over bg so text reads.
     Without one, a game with portrait art (art/<id>/bg-ph.webp) gets it under the dark overlay. */
  const BASE = { bg: '', accent: '#ffc94a', mine: '#e63946', mineInk: '#fff', theirs: '#fff8e7', theirsInk: '#2b0a0f', overlay: 'linear-gradient(rgba(25,6,9,.66), rgba(25,6,9,.9))', page: '#2b0a0f' };
  const BG_PH = ['bangmau', 'baucua', 'bayla', 'cangua', 'chemgio', 'chongoc', 'daovang', 'dongtam', 'duatrau', 'lathinh', 'nhama', 'nhanhmat', 'nothan', 'oanquan', 'tamquoc', 'thoikhoi', 'typhu'];
  // Pháo Nổ's UI lives in app.js, so its look lives here
  const OWN = { phao: { bg: 'art/phao/cover.webp?v=1', bgPos: '30% center', accent: '#ffd166', mine: '#e63946', mineInk: '#fff', theirs: '#fff3d6', theirsInk: '#3a0d10', overlay: 'linear-gradient(rgba(43,8,12,.72), rgba(30,5,8,.9))' } };
  function themeOf(gid, mod, lobby) {
    if (lobby) return BASE;
    const t = Object.assign({}, BASE, BG_PH.indexOf(gid) >= 0 ? { bg: 'art/' + gid + '/bg-ph.webp' } : {}, OWN[gid] || {}, (mod && mod.chatTheme) || {});
    return t;
  }

  /* ---- state ---- */
  let role = null, code = '', send = () => {}, view = null, list = [], open = false, root = null, fab = null, scr = null, tvBox = null;
  let seen = 0, shown = false, themeKey = '', notice = '', noticeTimer = null, draft = '';
  const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
  let micBlocked = false; try { micBlocked = sessionStorage.getItem('ba-chat-mic') === 'no'; } catch (e) { /* private mode */ }
  const me = () => (view && view.me) || null;
  const seenKey = () => 'ba-chat-seen-' + code;
  function loadSeen() { try { seen = +localStorage.getItem(seenKey()) || 0; } catch (e) { seen = 0; } }
  function markSeen() { const last = list.length ? list[list.length - 1].id : 0; if (last > seen) { seen = last; try { localStorage.setItem(seenKey(), String(seen)); } catch (e) { /* */ } } }
  const unread = () => list.filter(x => x.id > seen && x.name !== me()).length;
  const soundOn = () => (A().soundOn ? A().soundOn() : true);
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* */ } };

  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function build() {
    if (root) return;
    root = el('div', 'chat-root'); root.id = 'chat-root';
    fab = el('button', 'chat-fab', '<span class="chat-ico">' + BUBBLE + '</span><b class="chat-badge" hidden></b>');
    fab.hidden = true; fab.type = 'button'; fab.setAttribute('aria-label', 'Chat'); fab.title = 'Chat';
    fab.addEventListener('click', () => setOpen(true));
    scr = el('section', 'chat-scr');
    scr.setAttribute('role', 'dialog'); scr.setAttribute('aria-label', 'Chat');
    scr.innerHTML = '<div class="chat-bg"></div><header class="chat-top"><b class="chat-title">' + BUBBLE + ' Chat</b><span class="chat-who"></span><button class="chat-x" type="button" aria-label="Đóng">' + XSVG + '</button></header>' +
      '<div class="chat-list" aria-live="polite"></div><div class="chat-note" hidden></div>' +
      '<div class="chat-rec" hidden><i class="chat-dot"></i><b class="chat-sec">0:00</b><span class="chat-hint"></span></div>' +
      '<form class="chat-bar" autocomplete="off"><button class="chat-mic" type="button" aria-label="Giữ để nói">' + MIC + '</button>' +
      '<input class="chat-in" type="text" maxlength="' + MAX + '" enterkeyhint="send" placeholder="Nhắn gì đó…" aria-label="Tin nhắn">' +
      '<button class="chat-send" type="submit" aria-label="Gửi">' + SEND + '</button></form>';
    root.appendChild(fab); root.appendChild(scr);
    document.body.appendChild(root);
    scr.querySelector('.chat-x').addEventListener('click', () => setOpen(false));
    const form = scr.querySelector('.chat-bar'), inp = scr.querySelector('.chat-in');
    form.addEventListener('submit', e => { e.preventDefault(); sendText(false); });
    inp.addEventListener('input', () => { draft = inp.value; syncBar(); });
    wireMic(scr.querySelector('.chat-mic'), inp);
    // the keyboard on a phone: keep the screen inside the visible part (iOS does not shrink fixed boxes for it)
    const vv = window.visualViewport;
    if (vv) { const fit = () => { if (!open) return; scr.style.height = Math.round(vv.height) + 'px'; scr.style.top = Math.round(vv.offsetTop) + 'px'; }; vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
    addEventListener('resize', place);
    let sraf = 0; addEventListener('scroll', () => { if (!sraf) sraf = requestAnimationFrame(() => { sraf = 0; place(); }); }, true);
    let raf = 0; new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; place(); }); }).observe(document.getElementById('app') || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    document.addEventListener('keydown', e => { if (open && e.key === 'Escape') setOpen(false); });
  }

  function setOpen(on) {
    if (open === on) return;
    open = on;
    document.body.classList.toggle('chat-open', on);
    if (on) { markSeen(); renderList(true); const vv = window.visualViewport; if (vv) { scr.style.height = Math.round(vv.height) + 'px'; scr.style.top = Math.round(vv.offsetTop) + 'px'; } }
    else { stopDict(false); scr.style.height = ''; scr.style.top = ''; const i = scr.querySelector('.chat-in'); if (i) i.blur(); }
    syncFab(); syncBar();
  }

  /* ---- the button: docked at the left end of the bottom row, or a corner chip ---- */
  function place() {
    if (!fab || !shown) return;
    // the waiting room offers a spot in its "In this room" row (beside the emoji button), clear of Start
    const spot = document.querySelector('.ph-lobby .chat-spot'), sb = spot && spot.getBoundingClientRect();
    if (sb && sb.width) {
      fab.classList.remove('docked'); fab.classList.add('spotted'); fab.style.height = '';
      fab.style.left = Math.round(sb.left + sb.width / 2 - 25) + 'px'; fab.style.top = Math.round(sb.top + sb.height / 2 - 25) + 'px';
      return;
    }
    if (fab.classList.contains('spotted')) { fab.classList.remove('spotted'); fab.style.left = ''; }
    const rows = document.querySelectorAll('.pk-act .btn, .pk-act .pk-wait-row, .pk-act .pk-slot, .actionbar .ab-row > .btn, .again-row > .btn');
    let maxB = 0; const rs = [];
    rows.forEach(e => { const r = e.getBoundingClientRect(); if (r.height > 24 && r.width > 24) { rs.push(r); if (r.bottom > maxB) maxB = r.bottom; } });
    const line = rs.filter(r => r.bottom >= maxB - 6), top = line.length ? Math.min.apply(null, line.map(r => r.top)) : 0;
    if (line.length && maxB > innerHeight * 0.55) {
      const h = Math.max(44, Math.min(72, Math.round(maxB - top)));
      fab.classList.add('docked'); fab.style.top = Math.round(maxB - h) + 'px'; fab.style.height = h + 'px';
    } else { fab.classList.remove('docked'); fab.style.top = ''; fab.style.height = ''; }
  }

  function syncFab() {
    if (!fab) return;
    const n = unread(), b = fab.querySelector('.chat-badge');
    b.hidden = !n || open; b.textContent = n > 9 ? '9+' : String(n);
    fab.classList.toggle('has-new', !!n && !open);
  }

  /* ---- messages ---- */
  function bubbleHTML(m, prev, next) {
    const mine = m.name === me(), first = !prev || prev.name !== m.name || m.id - prev.id > 5 * 60000, last = !next || next.name !== m.name || next.id - m.id > 5 * 60000;
    return '<div class="chat-row' + (mine ? ' mine' : '') + (first ? ' first' : '') + (last ? ' last' : '') + '" data-id="' + m.id + '">' +
      (mine ? '' : '<span class="chat-av">' + (last ? av(m.name, 'sm') : '') + '</span>') +
      '<div class="chat-col">' + (first && !mine ? '<span class="chat-name">' + esc(m.name) + '</span>' : '') +
      '<p class="chat-bub">' + esc(m.text) + (m.mic ? '<i class="chat-micmark" title="Đọc bằng giọng nói">🎤</i>' : '') + '</p></div></div>';
  }
  let drawnIds = '';
  function renderList(force) {
    if (!scr) return;
    const box = scr.querySelector('.chat-list'), ids = list.map(m => m.id).join(',') + '|' + me();
    if (!force && ids === drawnIds) return;
    const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 60, old = drawnIds;
    drawnIds = ids;
    box.innerHTML = list.length ? list.map((m, i) => bubbleHTML(m, list[i - 1], list[i + 1])).join('') :
      '<p class="chat-empty">' + BUBBLE + '<span>Chưa ai nhắn gì</span></p>';
    if (old && list.length) { const lastRow = box.lastElementChild; if (lastRow && old.indexOf(String(list[list.length - 1].id)) < 0) lastRow.classList.add('pop'); }
    if (atEnd || force) box.scrollTop = box.scrollHeight;
  }
  function syncBar() {
    if (!scr) return;
    const can = !!me(), inp = scr.querySelector('.chat-in'), mic = scr.querySelector('.chat-mic'), sendB = scr.querySelector('.chat-send');
    scr.classList.toggle('read-only', !can);
    inp.disabled = !can; inp.placeholder = can ? 'Nhắn gì đó…' : 'Chọn tên để chat';
    mic.hidden = !can || !SR() || micBlocked;
    sendB.disabled = !can || !inp.value.trim();
    const who = scr.querySelector('.chat-who'), on = (view && view.online || []).filter(n => (view.bots || []).indexOf(n) < 0);
    who.innerHTML = on.slice(0, 6).map(n => av(n, 'sm')).join('') + (on.length > 6 ? '<em>+' + (on.length - 6) + '</em>' : '');
  }
  function note(text, ms) {
    const n = scr && scr.querySelector('.chat-note'); if (!n) return;
    n.textContent = text; n.hidden = !text;
    clearTimeout(noticeTimer); if (text) noticeTimer = setTimeout(() => { n.hidden = true; }, ms || 4000);
  }
  let lastSent = 0;
  function sendText(dictated) {
    const inp = scr.querySelector('.chat-in'), text = inp.value.replace(/\s+/g, ' ').trim().slice(0, MAX);
    if (!text || !me()) return;
    if (Date.now() - lastSent < 500) return; // the server's limit too
    lastSent = Date.now();
    send({ type: 'chat', text, mic: dictated ? 1 : 0 });
    inp.value = ''; draft = ''; syncBar();
  }

  /* ---- dictation: hold the mic, speak, release to send; slide off the mic to keep the words in the box ---- */
  let rec = null, recStart = 0, recTimer = null, keep = false, base = '', startX = 0, startY = 0, said = '';
  function wireMic(mic, inp) {
    mic.addEventListener('contextmenu', e => e.preventDefault());
    mic.addEventListener('pointerdown', e => {
      e.preventDefault(); if (rec || !me()) return;
      try { mic.setPointerCapture(e.pointerId); } catch (x) { /* */ }
      startX = e.clientX; startY = e.clientY; startDict(inp);
    });
    mic.addEventListener('pointermove', e => {
      if (!rec) return;
      const away = Math.hypot(e.clientX - startX, e.clientY - startY) > 56;
      if (away !== keep) { keep = away; recUI(); }
    });
    const up = () => { if (rec) stopDict(!keep); };
    mic.addEventListener('pointerup', up); mic.addEventListener('pointercancel', () => { if (rec) { keep = true; stopDict(false); } });
  }
  function startDict(inp) {
    const S = SR(); if (!S) return;
    let r;
    try { r = new S(); } catch (e) { return; }
    r.lang = 'vi-VN'; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1;
    rec = { r, inp, send: false, done: false }; keep = false; said = '';
    base = inp.value.trim() ? inp.value.trim() + ' ' : '';
    r.onresult = ev => {
      let fin = '', mid = '';
      for (let i = 0; i < ev.results.length; i++) { const t = ev.results[i][0].transcript; if (ev.results[i].isFinal) fin += t; else mid += t; }
      said = (fin + mid).replace(/\s+/g, ' ').trim();
      inp.value = (base + said).slice(0, MAX); draft = inp.value; syncBar();
    };
    r.onerror = ev => {
      const err = ev && ev.error;
      if (err === 'not-allowed' || err === 'service-not-allowed' || err === 'audio-capture') {
        micBlocked = true; try { sessionStorage.setItem('ba-chat-mic', 'no'); } catch (e) { /* */ }
        if (rec) rec.send = false;
        note('Không dùng được mic. Bấm 🎤 trên bàn phím nhé.', 6000);
      }
    };
    r.onend = () => finishDict(r);
    recStart = Date.now();
    clearInterval(recTimer); recTimer = setInterval(() => { recUI(); if (Date.now() - recStart > DICT_MAX_MS) stopDict(true); }, 250);
    scr.classList.add('recording'); recUI();
    try { r.start(); } catch (e) { finishDict(r); }
    if (soundOn()) buzz(20);
  }
  function recUI() {
    const box = scr && scr.querySelector('.chat-rec'); if (!box) return;
    box.hidden = !rec;
    if (!rec) return;
    const s = Math.floor((Date.now() - recStart) / 1000);
    box.querySelector('.chat-sec').textContent = '0:' + String(Math.min(30, s)).padStart(2, '0');
    box.querySelector('.chat-hint').textContent = keep ? 'Thả ra để sửa' : 'Thả ra để gửi';
    box.classList.toggle('keep', keep);
  }
  function stopDict(andSend) {
    if (!rec) return;
    rec.send = !!andSend;
    clearInterval(recTimer); recTimer = null;
    try { rec.r.stop(); } catch (e) { finishDict(rec.r); }
    // some browsers never fire onend after a refused start: settle it ourselves
    const r = rec.r; setTimeout(() => finishDict(r), 1500);
  }
  function finishDict(r) {
    if (!rec || rec.r !== r || rec.done) return;
    rec.done = true;
    const go = rec.send && said && !micBlocked;
    clearInterval(recTimer); recTimer = null;
    rec = null; scr.classList.remove('recording'); recUI(); syncBar();
    if (go) sendText(true);
    else { const i = scr.querySelector('.chat-in'); if (i && i.value && open) { try { i.focus(); } catch (e) { /* */ } } }
  }

  /* ---- app.js hooks ---- */
  function add(m) {
    if (!m || !m.id || list.some(x => x.id === m.id)) return false;
    list.push(m); list.sort((a, b) => a.id - b.id); if (list.length > 80) list = list.slice(-80);
    return true;
  }
  const Chat = {
    player(o) { role = 'player'; code = o.code || ''; send = o.send || send; loadSeen(); build(); },
    onMsg(m) {
      if (!m || (m.type !== 'chat' && m.type !== 'chatlog')) return false;
      if (m.type === 'chatlog') { list = []; (m.list || []).forEach(add); }
      else if (add(m.m)) {
        const mine = m.m.name === me();
        if (open) markSeen();
        else if (!mine) { if (A().sfx) A().sfx('chat', 0.6); if (soundOn()) buzz(25); const b = fab && fab.querySelector('.chat-badge'); if (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } }
      }
      renderList(); syncFab();
      return true;
    },
    update(v, mod, gid) {
      view = v; build();
      shown = !!v; // spectators can read (the box asks for a name)
      document.body.classList.toggle('chat-on', shown);
      fab.hidden = !shown;
      const lobby = !v || v.phase === 'lobby', t = themeOf(gid, mod, lobby), key = JSON.stringify(t);
      if (key !== themeKey) {
        themeKey = key;
        [fab, scr].forEach(e => {
          e.style.setProperty('--ch-accent', t.accent); e.style.setProperty('--ch-mine', t.mine); e.style.setProperty('--ch-mine-ink', t.mineInk);
          e.style.setProperty('--ch-theirs', t.theirs); e.style.setProperty('--ch-theirs-ink', t.theirsInk);
        });
        const bg = scr.querySelector('.chat-bg');
        bg.style.background = t.overlay + (t.bg ? ', url("' + t.bg + '") ' + (t.bgPos || 'center') + ' / cover no-repeat' : '') + ', ' + (t.page || BASE.page);
      }
      if (open) markSeen();
      syncFab(); syncBar(); renderList(); place();
    },
    // the big screen: small toasts, bottom left
    onTV(m) {
      if (!m || (m.type !== 'chat' && m.type !== 'chatlog')) return false;
      if (m.type !== 'chat' || !m.m) return true;
      if (!tvBox) { tvBox = el('div', 'chat-tv'); document.body.appendChild(tvBox); }
      const t = el('div', 'chat-toast', av(m.m.name, 'sm') + '<span class="chat-tt"><b>' + esc(m.m.name) + '</b>' + (m.m.mic ? ' 🎤' : '') + ' ' + esc(m.m.text) + '</span>');
      tvBox.appendChild(t);
      while (tvBox.children.length > 3) tvBox.firstChild.remove();
      setTimeout(() => t.classList.add('out'), 7000); setTimeout(() => t.remove(), 7500);
      return true;
    },
    isOpen: () => open,
    close: () => setOpen(false),
    open: () => setOpen(true),
    _list: () => list
  };
  window.Chat = Chat;
})();
