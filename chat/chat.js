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
  const MAX = 300, DICT_MAX_MS = 60000;
  const PAINT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="7.5" cy="11" r="1.4" fill="currentColor"/><circle cx="10.5" cy="7" r="1.4" fill="currentColor"/><circle cx="15" cy="7.5" r="1.4" fill="currentColor"/></svg>';
  const XSVG = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const BUBBLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2c-5 0-9 3.5-9 7.9 0 2.5 1.3 4.7 3.3 6.1l-.7 3.4 3.8-2.1c.8.2 1.7.3 2.6.3 5 0 9-3.5 9-7.8S17 3.2 12 3.2z" fill="currentColor"/><circle cx="8" cy="11.2" r="1.3" fill="var(--ch-fab-dot,#2b0a0f)"/><circle cx="12" cy="11.2" r="1.3" fill="var(--ch-fab-dot,#2b0a0f)"/><circle cx="16" cy="11.2" r="1.3" fill="var(--ch-fab-dot,#2b0a0f)"/></svg>';
  const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  const SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.4 20.4 21 12 3.4 3.6 3.3 10l12.2 2-12.2 2z" fill="currentColor"/></svg>';

  /* ---- looks ----
     A game's UI module may export chatTheme = { bg, accent, mine, mineInk, theirs, theirsInk, overlay }:
       bg: a picture behind the messages (url, drawn under the overlay); accent: the fab, the send button, names;
       mine / theirs: bubble fill; *Ink: their text colour; overlay: a CSS colour or gradient laid over bg so text reads.
     Without one, a game with portrait art (art/<id>/bg-ph.webp) gets it under the dark overlay. */
  const BASE = { bg: '', accent: '#ffc94a', mine: '#e63946', mineInk: '#fff', theirs: '#fff8e7', theirsInk: '#2b0a0f', overlay: 'linear-gradient(rgba(25,6,9,.74), rgba(25,6,9,.9))', page: '#2b0a0f' };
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
    scr.innerHTML = '<div class="chat-bg"></div><header class="chat-top"><b class="chat-title">' + BUBBLE + '</b><span class="chat-who"></span><button class="chat-paint" type="button" aria-label="Màu chat" title="Màu chat">' + PAINT + '</button><button class="chat-x" type="button" aria-label="Đóng">' + XSVG + '</button></header>' +
      '<div class="chat-skins" hidden>' + SKINS.map(k => '<button type="button" class="chat-sw" data-skin="' + k.id + '" aria-label="' + k.name + '" title="' + k.name + '"><i style="background:' + k.a + '"></i><i style="background:' + k.b + '"></i></button>').join('') + '</div>' +
      '<button class="chat-turn" type="button" hidden>👉 Tới lượt bạn<b class="chat-turn-s"></b></button>' +
      '<div class="chat-list" aria-live="polite"></div><div class="chat-note" hidden></div>' +
      '<div class="chat-rec" hidden><i class="chat-dot"></i><b class="chat-sec">0:00</b><span class="chat-hint"></span><button class="chat-drop" type="button">Hủy</button><button class="chat-edit" type="button" hidden>Sửa</button></div>' +
      // Messenger: the mic sits in the send slot while the box is empty, and turns into Send once there is text
      '<form class="chat-bar" autocomplete="off"><input class="chat-in" type="text" maxlength="' + MAX + '" enterkeyhint="send" placeholder="Nhắn gì đó…" aria-label="Tin nhắn">' +
      '<button class="chat-mic" type="button" aria-label="Nói">' + MIC + '</button>' +
      '<button class="chat-send" type="submit" aria-label="Gửi">' + SEND + '</button></form>';
    root.appendChild(fab); root.appendChild(scr);
    document.body.appendChild(root);
    scr.querySelector('.chat-x').addEventListener('click', () => setOpen(false));
    // your own chat colours: this phone only (localStorage), on top of whatever the game paints
    const skins = scr.querySelector('.chat-skins');
    scr.querySelector('.chat-paint').addEventListener('click', () => { skins.hidden = !skins.hidden; });
    skins.addEventListener('click', e => { const b = e.target.closest('.chat-sw'); if (!b) return; setSkin(b.dataset.skin); skins.hidden = true; });
    setSkin(loadSkin());
    scr.querySelector('.chat-turn').addEventListener('click', () => setOpen(false)); // back to the game; the draft stays in the box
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
    if (on) { markSeen(); renderList(true); turnWas = !!turnNow(); setTimeout(syncTurn, 0); const vv = window.visualViewport; if (vv) { scr.style.height = Math.round(vv.height) + 'px'; scr.style.top = Math.round(vv.offsetTop) + 'px'; } }
    else { stopDict(false); turnWas = false; scr.querySelector('.chat-turn').hidden = true; scr.style.height = ''; scr.style.top = ''; const i = scr.querySelector('.chat-in'); if (i) i.blur(); }
    syncFab(); syncBar();
  }

  /* ---- the button ----
     Docked: the bottom-most button row on screen (a game's fixed .pk-act, Pháo's .actionbar, an end screen's .again-row,
     fixed or in flow) gets its button LINE padded on the left (only that line: a hint above it stays centred), and the
     slim button sits in that padding, at the line's own left edge (so it follows a centred, max-width row on a wide
     phone and stays inside an end-screen panel). FAB_W + GAP is the room it takes: GAP keeps a clock ring (6 px outside
     its button) 8 px clear. No row: a spot the screen offers (.chat-spot: the waiting room, Nhanh Mắt), else the corner. */
  const FAB_W = 44, GAP = 14, PAD = FAB_W + GAP;
  let padded = null;
  const flowKids = e => Array.from(e.children).filter(c => { const s = getComputedStyle(c); if (s.position === 'absolute' || s.position === 'fixed' || s.display === 'none') return false; const r = c.getBoundingClientRect(); return r.height > 4 && r.width > 4; });
  const leaf = e => e.matches('button, .btn, .pk-wait-row, .pk-slot, p') || !e.children.length;
  function lineOf(scope) {
    // descend to the bottom line: while the last in-flow child is a container stacked under its siblings, go into it
    let el = scope;
    for (let k = 0; k < 6; k++) {
      const kids = flowKids(el); if (!kids.length) break;
      const last = kids[kids.length - 1], prev = kids[kids.length - 2];
      if (leaf(last)) break;
      if (prev && last.getBoundingClientRect().top < prev.getBoundingClientRect().bottom - 4) break; // a row of items: this is the line
      el = last;
    }
    return el;
  }
  function unpad() { if (padded) { padded.style.removeProperty('padding-left'); padded.classList.remove('chat-pad'); padded = null; } }
  function scopeNow() {
    let best = null, bestB = -1;
    document.querySelectorAll('.pk-act, .actionbar, .again-row').forEach(e => {
      if (e.classList.contains('again-row') && e.closest('.pk-act, .actionbar')) return;
      if (e.closest('#modal, .chat-root')) return;
      const r = e.getBoundingClientRect();
      if (r.height < 30 || r.width < 120 || r.bottom < 40 || r.top > innerHeight - 30) return;
      if (r.bottom > bestB) { best = e; bestB = r.bottom; }
    });
    return best;
  }
  function place() {
    if (!fab || !shown) { unpad(); return; }
    const spot = document.querySelector('.ph-lobby .chat-spot'), sb = spot && spot.getBoundingClientRect();
    const scope = sb && sb.width ? null : scopeNow();
    if (!scope) {
      unpad();
      const gs = sb && sb.width ? spot : document.querySelector('.pk-on .chat-spot'), gb = gs && gs.getBoundingClientRect();
      fab.classList.remove('docked'); fab.style.height = '';
      if (gb && gb.width) { // the waiting room's "In this room" row, or a free spot a game offers
        fab.classList.add('spotted'); fab.classList.toggle('in-lobby', gs === spot);
        fab.style.left = Math.round(gb.left + gb.width / 2 - 25) + 'px'; fab.style.top = Math.round(gb.top + gb.height / 2 - 25) + 'px';
      } else { fab.classList.remove('spotted', 'in-lobby'); fab.style.left = ''; fab.style.top = ''; }
      return;
    }
    fab.classList.remove('spotted', 'in-lobby');
    const el = lineOf(scope);
    if (padded && padded !== el) unpad();
    // the line's own left padding, read before ours goes on (a re-render wipes ours and we put it back)
    if (!el.classList.contains('chat-pad') || !el.style.paddingLeft) { el.style.removeProperty('padding-left'); el.__chatPad0 = parseFloat(getComputedStyle(el).paddingLeft) || 0; }
    const want = (el.__chatPad0 + PAD) + 'px';
    if (el.style.getPropertyValue('padding-left') !== want) el.style.setProperty('padding-left', want, 'important');
    el.classList.add('chat-pad'); padded = el;
    const r = el.getBoundingClientRect(), kids = flowKids(el);
    let top = r.top + (parseFloat(getComputedStyle(el).paddingTop) || 0), bot = r.bottom - (parseFloat(getComputedStyle(el).paddingBottom) || 0);
    if (kids.length) { bot = Math.max.apply(null, kids.map(c => c.getBoundingClientRect().bottom)); top = Math.min.apply(null, kids.filter(c => c.getBoundingClientRect().bottom >= bot - 6).map(c => c.getBoundingClientRect().top)); }
    const h = Math.max(44, Math.min(72, Math.round(bot - top)));
    fab.classList.add('docked');
    fab.style.left = Math.max(6, Math.round(r.left + el.__chatPad0)) + 'px';
    fab.style.top = Math.round(bot - h) + 'px'; fab.style.height = h + 'px';
  }
  // re-place once things settle: an entrance animation or a slide moves the row after the render that drew it
  let settleRaf = 0; const settle = () => { if (!settleRaf) settleRaf = requestAnimationFrame(() => { settleRaf = 0; place(); }); };
  document.addEventListener('animationend', settle, true); document.addEventListener('transitionend', settle, true);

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
  // Chat colours, chosen per phone. 'game' follows the game's own chat theme.
  const SKINS = [
    { id: 'game', name: 'Theo game', a: '#e63946', b: '#fff8e7' },
    { id: 'blue', name: 'Xanh dương', a: '#0084ff', b: '#3a3b3c' },
    { id: 'pink', name: 'Hồng', a: '#ff4f9a', b: '#ffe3ef' },
    { id: 'green', name: 'Xanh lá', a: '#1db954', b: '#e8f7ee' },
    { id: 'purple', name: 'Tím', a: '#8a5cf6', b: '#efe9ff' },
    { id: 'night', name: 'Đêm', a: '#ffc94a', b: '#2c2c34' },
    { id: 'light', name: 'Sáng', a: '#e63946', b: '#ffffff' }
  ];
  const loadSkin = () => { try { return localStorage.getItem('ba-chat-skin') || 'game'; } catch (e) { return 'game'; } };
  function setSkin(id) {
    if (!SKINS.some(k => k.id === id)) id = 'game';
    try { localStorage.setItem('ba-chat-skin', id); } catch (e) { /* private mode */ }
    if (id === 'game') delete scr.dataset.skin; else scr.dataset.skin = id;
    scr.querySelectorAll('.chat-sw').forEach(b => b.classList.toggle('on', b.dataset.skin === id));
  }
  let drawnIds = '';
  function renderList(force) {
    if (!scr) return;
    const box = scr.querySelector('.chat-list'), ids = list.map(m => m.id).join(',') + '|' + me();
    if (!force && ids === drawnIds) return;
    const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 60, old = drawnIds;
    drawnIds = ids;
    // New lines at the end (the usual case): drop rows trimmed off the top, redraw only the rows whose grouping
    // changed (the old last row, the new first row) and append the new ones. Anything else redraws the whole list.
    const rows = Array.from(box.querySelectorAll('.chat-row')), have = rows.map(r => +r.dataset.id), keep = list.findIndex(m => m.id === have[have.length - 1]);
    const tail = !force && old && old.split('|')[1] === me() && have.length && keep >= 0 && list.length > keep + 1 &&
      list.slice(0, keep + 1).every(m => have.indexOf(m.id) >= 0) && have.indexOf(list[0].id) >= 0;
    if (tail) {
      const row = (i, cls) => { const d = document.createElement('div'); d.innerHTML = bubbleHTML(list[i], list[i - 1], list[i + 1]); const r = d.firstElementChild; if (cls) r.classList.add(cls); return r; };
      let cut = false; rows.forEach(r => { if (!list.some(m => m.id === +r.dataset.id)) { r.remove(); cut = true; } });
      const first = box.querySelector('.chat-row'); if (cut && first) first.replaceWith(row(0));
      const lastOld = box.querySelector('.chat-row[data-id="' + list[keep].id + '"]'); if (lastOld && keep > 0) lastOld.replaceWith(row(keep));
      for (let i = keep + 1; i < list.length; i++) box.appendChild(row(i, i === list.length - 1 ? 'pop' : ''));
    } else {
      box.innerHTML = list.length ? list.map((m, i) => bubbleHTML(m, list[i - 1], list[i + 1])).join('') :
        '<p class="chat-empty">' + BUBBLE + '<span>Chưa ai nhắn gì</span></p>';
      if (old && list.length) { const lastRow = box.lastElementChild; if (lastRow && old.indexOf(String(list[list.length - 1].id)) < 0) lastRow.classList.add('pop'); }
    }
    if (atEnd || force) box.scrollTop = box.scrollHeight;
  }
  function syncBar() {
    if (!scr) return;
    const watching = !!(view && view.watching);
    const can = !!me() && !watching, inp = scr.querySelector('.chat-in'), mic = scr.querySelector('.chat-mic'), sendB = scr.querySelector('.chat-send');
    scr.classList.toggle('read-only', !can);
    inp.disabled = !can; inp.placeholder = can ? 'Nhắn gì đó…' : (watching ? 'Ngồi xuống để chat' : 'Chọn tên để chat');
    const hasText = !!inp.value.trim(), micOK = can && canRec() && !micBlocked;
    mic.hidden = !(micOK && (rec || !hasText)); mic.disabled = !!(rec && rec.phase === 'stt'); // while dictating the box fills up, but the finger is still on the mic
    sendB.hidden = !can || !mic.hidden || !hasText; // no dead, dimmed Send: it appears with the text
    const who = scr.querySelector('.chat-who'), on = (view && view.online || []).filter(n => (view.bots || []).indexOf(n) < 0);
    const whoH = on.slice(0, 6).map(n => av(n, 'sm')).join('') + (on.length > 6 ? '<em>+' + (on.length - 6) + '</em>' : '');
    if (who.__h !== whoH) { who.__h = whoH; who.innerHTML = whoH; } // every game update lands here: touch the avatars only when the people change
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

  /* ---- dictation: tap the mic and talk as long as you like (a pause does not stop it); tap the mic again to send,
     "Sửa" to get the words in the box first, "Hủy" to drop it. The phone records a voice clip (getUserMedia +
     MediaRecorder) and the room server turns it into text with Whisper (server /stt); only the text is kept.
     The browsers' own speech recognition worked once per page on iPhones and then never listened again.
     The page stays silent while recording (Arena.hush) and the mic is let go after each clip.
     ?micdebug lists the steps in the note, for testing on a real phone. ---- */
  let rec = null, recStart = 0, recTimer = null;
  const DBG = /[?&]micdebug/.test(location.search);
  let dbg = [];
  const log = ev => { if (!DBG) return; dbg.push(ev + '@' + ((Date.now() - recStart) / 1000).toFixed(1)); note('🎤 ' + dbg.slice(-8).join(' · '), 60000); };
  const hush = h => { try { A().hush && A().hush(h); } catch (e) { /* */ } };
  const canRec = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  const MIME = () => ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find(t => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) || '';
  function wireMic(mic, inp) {
    mic.addEventListener('contextmenu', e => e.preventDefault());
    mic.addEventListener('click', e => {
      e.preventDefault(); if (!me()) return;
      if (!rec) startRec(inp); else if (rec.phase === 'rec') stopRec('send');
    });
    scr.querySelector('.chat-edit').addEventListener('click', () => stopRec('edit'));
    scr.querySelector('.chat-drop').addEventListener('click', () => stopRec('drop'));
  }
  async function startRec(inp) {
    if (!canRec()) return;
    dbg = []; recStart = Date.now();
    const my = rec = { phase: 'ask', inp, chunks: [], stream: null, mr: null, intent: '' };
    try { inp.blur(); } catch (e) { /* */ }
    if (!DBG) note('');
    hush(true); scr.classList.add('recording'); recUI(); syncBar();
    log('ask');
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) {
      const n = (e && e.name) || 'error'; log('deny:' + n);
      if (n === 'NotAllowedError' || n === 'SecurityError') { micBlocked = true; try { sessionStorage.setItem('ba-chat-mic', 'no'); } catch (x) { /* */ } }
      if (!DBG) note(micBlocked ? 'Không dùng được mic. Bấm 🎤 trên bàn phím nhé.' : 'Mic lỗi (' + n + ')', 6000);
      return endRec(my);
    }
    if (rec !== my) { stream.getTracks().forEach(t => t.stop()); return; }
    my.stream = stream;
    let mr;
    try { const t = MIME(); mr = t ? new MediaRecorder(stream, { mimeType: t }) : new MediaRecorder(stream); }
    catch (e) { log('mr:' + (e && e.name)); if (!DBG) note('Mic lỗi, bấm 🎤 trên bàn phím nhé', 5000); return endRec(my); }
    my.mr = mr;
    mr.ondataavailable = ev => { if (ev.data && ev.data.size) my.chunks.push(ev.data); };
    mr.onstop = () => { log('stop'); afterRec(my); };
    mr.onerror = () => { log('mrerr'); if (!DBG) note('Mic lỗi, thử lại nhé', 4000); endRec(my); };
    mr.start(1000);
    my.phase = 'rec'; recStart = Date.now(); log('rec');
    clearInterval(recTimer); recTimer = setInterval(() => { recUI(); if (rec === my && my.phase === 'rec' && Date.now() - recStart > DICT_MAX_MS) stopRec('send'); }, 250);
    recUI(); syncBar();
    if (soundOn()) buzz(20);
  }
  function stopRec(intent) {
    const my = rec; if (!my) return;
    if (intent === 'drop' || my.phase === 'ask') { my.intent = 'drop'; return endRec(my); }
    if (my.phase !== 'rec') return;
    my.intent = intent; my.phase = 'stt'; my.ms = Date.now() - recStart;
    clearInterval(recTimer); recTimer = null;
    try { my.mr.stop(); } catch (e) { afterRec(my); }
    // let go of the mic once the recorder has its last piece (the orange dot goes, sound comes back)
    setTimeout(() => { my.stream && my.stream.getTracks().forEach(t => t.stop()); }, 300);
    setTimeout(() => { if (rec === my && !my.sent) { log('nostop'); afterRec(my); } }, 2500);
    recUI(); syncBar();
  }
  async function afterRec(my) {
    if (rec !== my || my.done || my.sent) return;
    my.sent = true;
    if (my.ms < 700) { if (!DBG) note('Nói xong rồi bấm 🎤 để gửi', 2500); return endRec(my); }
    const type = (my.mr && my.mr.mimeType) || (my.chunks[0] && my.chunks[0].type) || 'audio/mp4';
    const blob = new Blob(my.chunks, { type });
    log('up:' + Math.round(blob.size / 1000) + 'k');
    let text = '', err = '';
    try {
      const res = await fetch((A().API || 'https://phao-party.hainam2511.workers.dev') + '/stt?room=' + encodeURIComponent(code), { method: 'POST', body: blob, headers: { 'content-type': type } });
      const d = await res.json().catch(() => ({}));
      if (res.status === 429) err = 'slow'; else if (!res.ok) err = 'server'; else text = String(d.text || '').trim();
    } catch (e) { err = 'net'; }
    log(err ? 'err:' + err : 'text:' + text.length);
    if (rec !== my) return;
    const inp = my.inp, intent = my.intent;
    endRec(my);
    if (err) { if (!DBG) note(err === 'slow' ? 'Chậm thôi 😅' : 'Mạng yếu, thử lại nhé', 4000); return; }
    if (!text) { if (!DBG) note('Không nghe thấy gì', 3000); return; }
    const was = inp.value.trim();
    inp.value = ((was ? was + ' ' : '') + text).slice(0, MAX); draft = inp.value; syncBar();
    if (intent === 'send') sendText(true);
    else { try { inp.focus(); } catch (e) { /* */ } }
  }
  function endRec(my) {
    if (!my || my.done) return;
    my.done = true;
    try { if (my.mr && my.mr.state !== 'inactive') { my.mr.onstop = null; my.mr.stop(); } } catch (e) { /* */ }
    if (my.stream) my.stream.getTracks().forEach(t => t.stop());
    if (rec === my) { rec = null; clearInterval(recTimer); recTimer = null; }
    scr.classList.remove('recording'); recUI(); syncBar();
    setTimeout(() => { if (!rec) hush(false); }, 300);
  }
  function recUI() {
    const box = scr && scr.querySelector('.chat-rec'); if (!box) return;
    box.hidden = !rec;
    if (!rec) return;
    const s = rec.phase === 'rec' ? Math.floor((Date.now() - recStart) / 1000) : 0;
    box.querySelector('.chat-sec').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    box.querySelector('.chat-hint').textContent = rec.phase === 'stt' ? 'Đang chép…' : rec.phase === 'ask' ? '…' : 'Bấm 🎤 để gửi';
    box.classList.toggle('busy', rec.phase === 'stt');
    box.querySelector('.chat-edit').hidden = rec.phase !== 'rec';
    box.querySelector('.chat-drop').hidden = rec.phase === 'stt';
  }

  /* ---- your turn while the chat is open: a gold strip under the header (tap: back to the game), with the game's own
     clock seconds (one clock), one buzz when it arrives. The chat never closes by itself, except with an empty box and
     under 5 s left. "Your turn": view.turn is me, or the row holds an enabled button the clock will press. */
  let turnWas = false;
  function turnNow() {
    if (!view || !me() || view.phase === 'lobby') return null;
    const act = document.querySelector('.pk-act, .actionbar'), timed = act && act.querySelector('.btn.timed:not([disabled])');
    if (!(view.phase === 'play' && view.turn === me()) && !timed) return null;
    const c = act && ((timed && timed.querySelector('[data-end]')) || act.querySelector('[data-end]'));
    return { left: c ? Math.max(0, Math.ceil((+c.dataset.end - Date.now()) / 1000)) : null };
  }
  function syncTurn() {
    if (!scr) return;
    const t = open ? turnNow() : null, strip = scr.querySelector('.chat-turn');
    strip.hidden = !t;
    if (t) {
      strip.querySelector('.chat-turn-s').textContent = t.left != null ? t.left + 's' : '';
      strip.classList.toggle('urgent', t.left != null && t.left <= 5);
      if (!turnWas) { buzz([60, 40, 60]); strip.classList.remove('in'); void strip.offsetWidth; strip.classList.add('in'); }
      const inp = scr.querySelector('.chat-in');
      if (t.left != null && t.left < 5 && !inp.value.trim() && !rec) { turnWas = false; setOpen(false); return; }
    }
    turnWas = !!t;
  }
  setInterval(() => { if (open) syncTurn(); }, 250);

  /* ---- app.js hooks ---- */
  function add(m) {
    if (!m || !m.id || list.some(x => x.id === m.id)) return false;
    list.push(m); list.sort((a, b) => a.id - b.id); if (list.length > 30) list = list.slice(-30); // live chat: a short tail keeps each redraw cheap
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
        else if (!mine) {
          // with a TV in the room the room is loud already: only the badge moves, unless the message names you
          const named = me() && m.m.text.toLowerCase().indexOf(me().toLowerCase()) >= 0, quiet = (view && view.watching) || (view && view.tvs > 0 && !named);
          if (!quiet) { if (A().sfx) A().sfx('chat', 0.6); if (soundOn()) buzz(25); }
          const b = fab && fab.querySelector('.chat-badge'); if (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } }
      }
      renderList(); syncFab();
      return true;
    },
    update(v, mod, gid) {
      view = v; build();
      shown = !!v && !v.watching; // chat stays seated-only: hide 💬 for spectators
      document.body.classList.toggle('chat-on', shown);
      fab.hidden = !shown;
      if (!shown) { unpad(); if (open) setOpen(false); return; }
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
      clearTimeout(this._t1); clearTimeout(this._t2); this._t1 = setTimeout(place, 400); this._t2 = setTimeout(place, 1100); // a new row that slides in settles later
      if (open) syncTurn();
    },
    // the big screen: small one-line toasts. Where they go, from the game's chatTheme:
    //   tvDock: a CSS selector for a panel with free space at its bottom (a log, a scoreboard): the toasts sit inside it,
    //           newest at the bottom, as wide as the panel at most. Pháo (not a mod) docks on its play-by-play log.
    //   tvAnchor: a CSS selector; the toasts stack just under that box, from its left edge.
    //   Neither (or not on screen): just under the TV header, on the left.
    onTV(m, mod) {
      if (!m || (m.type !== 'chat' && m.type !== 'chatlog')) return false;
      if (m.type !== 'chat' || !m.m) return true;
      if (!tvBox) tvBox = el('div', 'chat-tv');
      document.body.appendChild(tvBox); // last in the body: above whatever the game stacked
      const th = mod ? (mod.chatTheme || {}) : { tvDock: '.tv-log' }, q = s => s && document.querySelector(s);
      const dock = q(th.tvDock), anc = !dock && q(th.tvAnchor), head = document.querySelector('.tv-head');
      const dr = dock && dock.getBoundingClientRect(), ar = anc ? anc.getBoundingClientRect() : head && head.getBoundingClientRect();
      const gap = Math.round(innerHeight * 0.008), st = tvBox.style;
      tvBox.classList.toggle('docked', !!dr);
      if (dr) {
        st.left = Math.round(dr.left + gap) + 'px'; st.top = 'auto'; st.bottom = Math.round(innerHeight - dr.bottom + gap) + 'px';
        st.maxWidth = Math.round(dr.width - 2 * gap) + 'px';
      } else {
        st.left = (anc ? Math.round(ar.left) : Math.round(innerWidth * 0.016)) + 'px'; st.bottom = 'auto'; st.maxWidth = '';
        st.top = (ar ? Math.round(ar.bottom + gap) : Math.round(innerHeight * 0.1)) + 'px';
      }
      const t = el('div', 'chat-toast', av(m.m.name, 'sm') + '<span class="chat-tt"><b>' + esc(m.m.name) + '</b> ' + esc(m.m.text) + (m.m.mic ? ' 🎤' : '') + '</span>');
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
